# Módulo 18: gRPC y Protocol Buffers sobre HTTP/2

**Objetivo:** construir un servicio binario de cálculo de tarifas de alto rendimiento para `reparto-api` usando **gRPC** y **Protocol Buffers (`.proto`)** sobre **HTTP/2**, implementando llamadas unarias, *Server Streaming*, códigos de estado `Status` semánticos y pruebas en memoria con `InProcessServerBuilder`.

## Aprende construyendo

### Tema 1: Dónde estamos · Experto · 15 min

#### Explicación

REST con JSON es ideal para navegadores y APIs públicas, pero cuando dos servicios internos intercambian miles de cotizaciones por segundo, serializar y parsear claves de texto repetidas en cada mensaje consume CPU y aumenta la latencia p99.

**gRPC** resuelve esto con **Protocol Buffers** (formato binario compacto generado desde un único archivo `.proto`) sobre **HTTP/2** multiplexado. En este capítulo configuramos el plugin `com.google.protobuf` en Gradle 9 sobre **Java 25** y verificamos el servicio de principio a fin con JUnit 5.

#### Ejemplos

**Recorrido interactivo — por qué gRPC supera a JSON en tráfico interno de alto volumen:**

```animacion
sb17-grpc-donde
```

**Entiende cada pieza del stack gRPC:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `com.google.protobuf` (plugin Gradle) | Invoca `protoc` y `protoc-gen-grpc-java` para generar clases Java desde `.proto` | No existen `TarifaRequest`, `TarifaResponse` ni `TarifaServiceGrpc` |
| `io.grpc:grpc-protobuf` + `grpc-stub` | Aportan el canal HTTP/2, `StreamObserver` y los stubs cliente/servidor | Las clases generadas no compilan |
| `io.grpc:grpc-inprocess` (test) | Levanta servidor y cliente gRPC en memoria sin abrir puertos TCP | Tus pruebas en CI chocan por puertos ocupados (`BindException`) |

**Archivo — `build.gradle.kts` (verificado con Java 25 y gRPC 1.86.0)**

```kotlin
import com.google.protobuf.gradle.id

plugins {
    java
    // Invoca protoc para generar DTOs y stubs Java desde .proto
    id("com.google.protobuf") version "0.9.5"
}

val grpcVersion = "1.86.0"
val protobufVersion = "4.30.2"

dependencies {
    implementation("io.grpc:grpc-protobuf:$grpcVersion")
    implementation("io.grpc:grpc-stub:$grpcVersion")
    implementation("com.google.protobuf:protobuf-java:$protobufVersion")
    // Provee @Generated requerido al compilar código generado por protoc
    compileOnly("org.apache.tomcat:annotations-api:6.0.53")

    // Permite probar servidor y cliente en memoria sin abrir puertos TCP
    testImplementation("io.grpc:grpc-inprocess:$grpcVersion")
    testImplementation("io.grpc:grpc-testing:$grpcVersion")
}
```

```bash
./gradlew generateProto
```

```salida
> Task :extractIncludeProto
> Task :extractProto
> Task :generateProto
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Configura `build.gradle.kts` y ejecuta `./gradlew generateProto`. **Debes ver:** `BUILD SUCCESSFUL` y las clases generadas en `build/generated/sources/proto/main/`.
2. En macOS Apple Silicon (ARM64), si el plugin de Maven Central falla por binario x86_64, instala el generador nativo con `brew install protoc-gen-grpc-java` y apunta `path = "/opt/homebrew/bin/protoc-gen-grpc-java"` en el bloque `protobuf`.
3. **Si no ves eso:** verifica que tu archivo `.proto` está exactamente en `src/main/proto/`.

---

### Tema 2: Diseñar el contrato `tarifa.proto` y generar stubs con Gradle · Experto · 25 min

#### Explicación

En gRPC el desarrollo es estrictamente **contract-first**: primero diseñas el archivo `.proto`, que define los mensajes (`message`) y las operaciones remotas (`service`). Cada campo lleva un **número de tag** (`= 1`, `= 2`, `= 3`) que es lo único que viaja por el cable binario.

Declarar `option java_multiple_files = true;` le indica a `protoc` que genere un archivo `.java` separado por cada mensaje (`TarifaRequest.java`, `TarifaResponse.java`) en lugar de meter todo dentro de una clase contenedora gigante.

#### Ejemplos

**Recorrido interactivo — diseño limpio de `tarifa.proto` con RPC unario y streaming:**

```animacion
sb19-grpc
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Proto["src/main/proto/tarifa.proto"] -->|"./gradlew generateProto"| Gen["TarifaRequest + TarifaServiceGrpc"]
  Gen --> Srv["TarifaGrpcService (servidor)"]
  Gen --> Stub["TarifaServiceBlockingStub (cliente)"]
```

**Archivo — `src/main/proto/tarifa.proto`**

```protobuf
syntax = "proto3";

package co.reparto.grpc;

option java_multiple_files = true;
option java_package = "co.reparto.grpc";

service TarifaService {
  rpc Calcular (TarifaRequest) returns (TarifaResponse);
  rpc SeguirTarifas (ZonaRequest) returns (stream TarifaResponse);
}

message TarifaRequest {
  string origen = 1;
  string destino = 2;
  int32 peso_gramos = 3;
}

message ZonaRequest {
  string zona = 1;
}

message TarifaResponse {
  int32 valor_centavos = 1;
  string detalle = 2;
}
```

```bash
./gradlew generateProto compileJava
```

```salida
> Task :generateProto
> Task :compileJava
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Ejecuta `./gradlew generateProto compileJava` y comprueba que Gradle genera `TarifaRequest`, `ZonaRequest`, `TarifaResponse` y `TarifaServiceGrpc`. **Debes ver:** `BUILD SUCCESSFUL`.
2. Observa la palabra clave `stream` en `returns (stream TarifaResponse)`: habilita *Server Streaming* nativo sobre HTTP/2.
3. **Si no ves eso:** revisa que `syntax = "proto3";` está en la primera línea del archivo.

---

### Tema 3: Implementar el servicio gRPC unario con `StreamObserver` y `Status` · Experto · 25 min

#### Explicación

Para implementar el servicio extiendes la clase base generada `TarifaServiceGrpc.TarifaServiceImplBase` y sobrescribes `calcular(...)`. En lugar de retornar un valor con `return`, entregas la respuesta a través del callback **`StreamObserver<TarifaResponse>`**: llamas a `onNext(respuesta)` y luego a `onCompleted()`.

Cuando llegan datos inválidos (`peso_gramos <= 0`), nunca lances una excepción Java cruda (el cliente vería un `Status.UNKNOWN` genérico). En su lugar llamas a `responseObserver.onError(Status.INVALID_ARGUMENT.withDescription(...).asRuntimeException())`, el equivalente exacto en gRPC a un HTTP `400 Bad Request`.

#### Ejemplos

**Recorrido interactivo — responder con `Status.INVALID_ARGUMENT` y `StreamObserver`:**

```animacion
sb17-grpc-servidor
```

**Archivo — `src/main/java/co/reparto/grpc/TarifaGrpcService.java`**

```java
package co.reparto.grpc;

import io.grpc.Status;
import io.grpc.stub.StreamObserver;

public class TarifaGrpcService extends TarifaServiceGrpc.TarifaServiceImplBase {

    @Override
    public void calcular(TarifaRequest request, StreamObserver<TarifaResponse> responseObserver) {
        // Valida el contrato antes de calcular para no devolver tarifas absurdas
        if (request.getPesoGramos() <= 0) {
            // Usa Status gRPC explícito (equivalente a 400) en lugar de RuntimeException genérica
            responseObserver.onError(Status.INVALID_ARGUMENT
                    .withDescription("peso_gramos debe ser mayor a 0")
                    .asRuntimeException());
            // Corta la ejecución para no emitir onNext ni onCompleted tras un error
            return;
        }
        int base = request.getOrigen().equalsIgnoreCase(request.getDestino()) ? 8_000 : 12_000;
        int recargoPeso = (request.getPesoGramos() / 500) * 1_250;
        TarifaResponse respuesta = TarifaResponse.newBuilder()
                .setValorCentavos(base + recargoPeso)
                .setDetalle(request.getOrigen() + " -> " + request.getDestino())
                .build();
        responseObserver.onNext(respuesta);
        responseObserver.onCompleted();
    }

    @Override
    public void seguirTarifas(ZonaRequest request, StreamObserver<TarifaResponse> responseObserver) {
        int[] tarifas = { 12_000, 13_500, 15_000 };
        for (int i = 0; i < tarifas.length; i++) {
            responseObserver.onNext(TarifaResponse.newBuilder()
                    .setValorCentavos(tarifas[i])
                    .setDetalle("Franja " + (i + 1) + " en zona " + request.getZona())
                    .build());
        }
        // Cierra el stream al terminar todas las franjas para no colgar al cliente
        responseObserver.onCompleted();
    }
}
```

```bash
./gradlew test --tests "*calculaTarifaUnariaPorProtobuf"
```

```salida
> Task :test

TarifaGrpcServiceTest > calculaTarifaUnariaPorProtobuf() PASSED

BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Ejecuta `calculaTarifaUnariaPorProtobuf()`. **Debes ver:** `valorCentavos = 14500` para `Norte -> Centro` con `1200` gramos.
2. Verifica que después de `responseObserver.onError(...)` siempre escribes `return;` para no ejecutar `onNext` sobre un stream ya cerrado.
3. **Si no ves eso:** revisa que el método sobrescrito se llama `calcular` en minúscula (el generador Java convierte `Calcular` a *camelCase*).

---

### Tema 4: Server Streaming en gRPC sobre HTTP/2 · Experto · 20 min

#### Explicación

A diferencia de una llamada unaria (1 petición -> 1 respuesta), en **Server Streaming** el cliente envía una sola petición (`ZonaRequest`) y el servidor emite múltiples mensajes `TarifaResponse` secuenciales por el mismo canal HTTP/2 invocando `responseObserver.onNext(...)` varias veces antes de cerrar con `onCompleted()`.

En el cliente bloqueante (`TarifaServiceBlockingStub`), el método `seguirTarifas(...)` devuelve un `Iterator<TarifaResponse>` que recibe cada trama en orden apenas sale del servidor, ideal para cotizaciones por franja horaria o resultados paginados en tiempo real.

#### Ejemplos

**Recorrido interactivo — emitir múltiples respuestas y cerrar siempre con `onCompleted()`:**

```animacion
sb17-grpc-streaming
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Cli["Cliente gRPC"] -->|"ZonaRequest(NORTE)"| Srv["TarifaGrpcService"]
  Srv -->|"onNext(12000) -> onNext(13500) -> onNext(15000) -> onCompleted()"| Cli
```

```bash
./gradlew test --tests "*transmiteMultiplesTarifasPorServerStreaming"
```

```salida
> Task :test

TarifaGrpcServiceTest > transmiteMultiplesTarifasPorServerStreaming() PASSED

BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Ejecuta `transmiteMultiplesTarifasPorServerStreaming()`. **Debes ver:** la lista `[12000, 13500, 15000]` recibida en orden exacto.
2. Comprueba que `onCompleted()` se invoca fuera del bucle `for` una única vez al finalizar.
3. **Si no ves eso:** si el test se queda colgado, revisa que no olvidaste `responseObserver.onCompleted()`.

---

### Tema 5: Pruebas en caliente (`:9090`) y regresión con `InProcessServerBuilder` · Experto · 25 min

#### Explicación

Probar servicios gRPC abriendo puertos TCP reales (`9090`) hace las pruebas lentas y frágiles en CI. El paquete `io.grpc:grpc-inprocess` permite levantar un servidor y canal gRPC completos **en memoria** usando un nombre único (`InProcessServerBuilder.generateName()`), ejercitando toda la serialización Protobuf y los códigos `Status` en milisegundos.

#### Ejemplos

**Recorrido interactivo — suite completa en memoria con `InProcessServerBuilder`:**

```animacion
sb17-grpc-testing
```

**Archivo — `src/test/java/co/reparto/grpc/TarifaGrpcServiceTest.java`**

```java
package co.reparto.grpc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.grpc.ManagedChannel;
import io.grpc.Server;
import io.grpc.Status;
import io.grpc.StatusRuntimeException;
import io.grpc.inprocess.InProcessChannelBuilder;
import io.grpc.inprocess.InProcessServerBuilder;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class TarifaGrpcServiceTest {

    private Server server;
    private ManagedChannel channel;
    private TarifaServiceGrpc.TarifaServiceBlockingStub stub;

    @BeforeEach
    void iniciarServidorInProcess() throws Exception {
        String nombre = InProcessServerBuilder.generateName();
        server = InProcessServerBuilder.forName(nombre)
                // Ejecuta llamadas en el mismo hilo del test para pruebas deterministas
                .directExecutor()
                .addService(new TarifaGrpcService())
                .build()
                .start();
        channel = InProcessChannelBuilder.forName(nombre)
                .directExecutor()
                .build();
        stub = TarifaServiceGrpc.newBlockingStub(channel);
    }

    @AfterEach
    void detenerServidor() {
        // Libera canal y servidor en memoria al terminar cada caso
        channel.shutdownNow();
        server.shutdownNow();
    }

    @Test
    void calculaTarifaUnariaPorProtobuf() {
        TarifaResponse resp = stub.calcular(TarifaRequest.newBuilder()
                .setOrigen("Norte")
                .setDestino("Centro")
                .setPesoGramos(1200)
                .build());

        assertThat(resp.getValorCentavos()).isEqualTo(14_500);
        assertThat(resp.getDetalle()).isEqualTo("Norte -> Centro");
    }

    @Test
    void rechazaPesoInvalidoConInvalidArgument() {
        TarifaRequest invalida = TarifaRequest.newBuilder()
                .setOrigen("Norte")
                .setDestino("Centro")
                .setPesoGramos(0)
                .build();

        // Verifica que el error viaje tipado como INVALID_ARGUMENT y no UNKNOWN
        assertThatThrownBy(() -> stub.calcular(invalida))
                .isInstanceOf(StatusRuntimeException.class)
                .extracting(ex -> ((StatusRuntimeException) ex).getStatus().getCode())
                .isEqualTo(Status.Code.INVALID_ARGUMENT);
    }

    @Test
    void transmiteMultiplesTarifasPorServerStreaming() {
        List<Integer> valores = new ArrayList<>();
        // Consume el Iterator del Server Streaming y valida el orden de emisión
        stub.seguirTarifas(ZonaRequest.newBuilder().setZona("NORTE").build())
                .forEachRemaining(r -> valores.add(r.getValorCentavos()));

        assertThat(valores).containsExactly(12_000, 13_500, 15_000);
    }
}
```

```bash
# Prueba en caliente (Terminal 1: servidor gRPC real escuchando en :9090)
./gradlew run

# Terminal 2: invoca el servicio binario en vivo con grpcurl
grpcurl -plaintext -d '{"origen":"Norte","destino":"Centro","peso_gramos":1200}' \
  localhost:9090 co.reparto.grpc.TarifaService/Calcular

# Regresión automatizada en memoria
./gradlew test
```

```salida
=== En caliente (grpcurl -> localhost:9090) ===
{"valorCentavos": 14500, "detalle": "Norte -> Centro"}

=== Suite de regresión (./gradlew test) ===
TarifaGrpcServiceTest > rechazaPesoInvalidoConInvalidArgument() PASSED
TarifaGrpcServiceTest > transmiteMultiplesTarifasPorServerStreaming() PASSED
TarifaGrpcServiceTest > calculaTarifaUnariaPorProtobuf() PASSED

BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Ejecuta `./gradlew test`. **Debes ver:** las 3 pruebas de `TarifaGrpcServiceTest` en verde (`BUILD SUCCESSFUL`).
2. Observa `@AfterEach` cerrando `channel` y `server` con `shutdownNow()` para no dejar recursos colgados entre pruebas.
3. **Si no ves eso:** revisa que la versión de `io.grpc:grpc-*` coincide con la del generador `protoc-gen-grpc-java`.

---

### Tema 6: El error más común: reutilizar tags en `.proto` y romper clientes · Experto · 15 min

#### Explicación

En Protobuf el número de tag (`= 3`) identifica el campo y su tipo de cable (*wire type*). Si mañana cambias `int32 peso_gramos = 3;` por `string peso_gramos = 3;`, los clientes que aún no se actualizan seguirán enviando un entero en el tag `#3` y el servidor fallará con `InvalidProtocolBufferException: Wire type mismatch`.

La regla innegociable de evolución es marcar cualquier tag retirado como `reserved 3;` y `reserved "peso_gramos";`, y crear el nuevo campo en un tag libre (`int64 peso_miligramos = 4;`).

#### Ejemplos

**Recorrido interactivo — evolucionar `.proto` con `reserved` sin romper producción:**

```animacion
sb19-prot-errores
```

```bash
# Prueba en caliente (Terminal 1: servidor gRPC real escuchando en :9090)
./gradlew run

# Terminal 2: invoca el servicio binario en vivo con grpcurl
grpcurl -plaintext -d '{"origen":"Norte","destino":"Centro","peso_gramos":1200}' \
  localhost:9090 co.reparto.grpc.TarifaService/Calcular

# Regresión automatizada en memoria
./gradlew test
```

```salida
=== En caliente (grpcurl -> localhost:9090) ===
{"valorCentavos": 14500, "detalle": "Norte -> Centro"}

=== Suite de regresión (./gradlew test) ===
TarifaGrpcServiceTest > rechazaPesoInvalidoConInvalidArgument() PASSED
TarifaGrpcServiceTest > transmiteMultiplesTarifasPorServerStreaming() PASSED
TarifaGrpcServiceTest > calculaTarifaUnariaPorProtobuf() PASSED

BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Comprueba que en `tarifa.proto` ningún número de tag se reutiliza al eliminar o reemplazar un campo.
2. Verifica que tus servicios siempre responden `Status.INVALID_ARGUMENT` ante entradas inválidas en lugar de lanzar excepciones sin mapear.
3. **Si no ves eso:** revisa el bloque `if (request.getPesoGramos() <= 0)` en `TarifaGrpcService`.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si en `TarifaGrpcService.calcular(...)` reemplazas `responseObserver.onError(Status.INVALID_ARGUMENT...)` por `throw new IllegalArgumentException("Peso inválido");` y ejecutas `./gradlew test`, ¿qué código de estado recibirá `rechazaPesoInvalidoConInvalidArgument()`?
2. **Comprueba:** fallará porque recibió `Status.Code.UNKNOWN` en lugar de `INVALID_ARGUMENT`; restaura `responseObserver.onError(...)` y vuelve a ver verde.

**Para ir más allá:** consulta la guía oficial de [Protocol Buffers (proto3)](https://protobuf.dev/programming-guides/proto3/) y [gRPC Java](https://grpc.io/docs/languages/java/).
