# Módulo 18: gRPC y Protocol Buffers sobre HTTP/2

**Objetivo:** construir en `reparto-api` un servicio de cálculo de tarifas con **gRPC**: un contrato `.proto`, una llamada normal (unaria) y una que devuelve varias respuestas (streaming), errores con códigos de estado, un cliente real escrito en otro lenguaje (Python) y pruebas automáticas sin abrir puertos.

**Punto de partida:** este capítulo empieza un proyecto nuevo desde cero (tema 1), así que no necesitas los capítulos anteriores. Necesitas JDK 25 (capítulo 0, tema 1), `curl` y Python 3 con `pip` (para el cliente del tema 4).

**Para practicar:** un proyecto nuevo `reparto-api` (mismo nombre y paquete `co.reparto.api`) dentro de una carpeta de trabajo vacía, por ejemplo `~/labs/spring-boot/aurora`.

**Vienes de:** [Módulo 17: Server-Sent Events (SSE) con `SseEmitter`](/curso/spring-boot/17).

**Sigues con:** [Módulo 19: Web Services SOAP y WSDL con Spring-WS](/curso/spring-boot/19).

## Aprende construyendo

### Tema 1: Dónde estamos: un proyecto nuevo · Básico · 10 min

#### Explicación

REST con JSON es perfecto para navegadores y APIs públicas. Pero cuando dos servicios internos se hablan miles de veces por segundo, cada mensaje JSON repite los nombres de los campos en texto, y leerlo cuesta CPU. **gRPC** resuelve eso: los mensajes viajan en un formato binario compacto (**Protocol Buffers**, o *protobuf*) sobre **HTTP/2**, y el contrato se escribe una sola vez en un archivo `.proto` del que se generan las clases de cada lenguaje.

**Para qué sirve:** en Reparto, el servicio de tarifas lo consultan otros servicios internos (pedidos, facturación) muy seguido. Con gRPC todos comparten el mismo contrato, y un cliente en Python o en Go lo usa igual que uno en Java.

**Cómo se hace:** vas a generar un proyecto con la dependencia `spring-grpc-server`. **No** le agregas la dependencia web: un servicio gRPC no necesita Tomcat, trae su propio servidor (Netty) en el puerto 9090.

**Por qué funciona:** el generador oficial (`start.spring.io`) devuelve el proyecto Gradle completo, y el plugin de protobuf ya viene configurado para compilar los `.proto` que pongas en `src/main/proto`.

#### Ejemplos

```animacion
sb17-grpc-donde
```

**Ejemplo 1 · Generar el proyecto**

```bash
curl -s https://start.spring.io/starter.zip -d type=gradle-project-kotlin -d language=java -d bootVersion=4.2.0 -d javaVersion=25 -d groupId=co.reparto -d artifactId=reparto-api -d name=reparto-api -d packageName=co.reparto.api -d dependencies=spring-grpc-server -o reparto-api.zip
unzip -q reparto-api.zip -d reparto-api
cd reparto-api
find . -type f -not -path './gradle/*' | sort
```

```salida
./.gitattributes
./.gitignore
./HELP.md
./build.gradle.kts
./gradlew
./gradlew.bat
./settings.gradle.kts
./src/main/java/co/reparto/api/RepartoApiApplication.java
./src/main/resources/application.properties
./src/test/java/co/reparto/api/RepartoApiApplicationTests.java
```

**Ejemplo 2 · Las dependencias y el plugin que se generaron**

```bash
grep -E 'protobuf|grpc' build.gradle.kts
```

```salida
import com.google.protobuf.gradle.id
	id("com.google.protobuf") version "0.9.6"
	implementation("org.springframework.boot:spring-boot-starter-grpc-server")
	testImplementation("org.springframework.boot:spring-boot-starter-grpc-server-test")
protobuf {
		id("grpc")
```

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `com.google.protobuf` (plugin) | Convierte cada `.proto` en clases Java al compilar | No existen `TarifaRequest` ni `TarifaServiceGrpc` |
| `spring-boot-starter-grpc-server` | Servidor gRPC (puerto 9090) y registro automático de tus servicios | Tu servicio nunca se publica |
| `spring-boot-starter-grpc-server-test` | Herramientas de prueba sin red (tema 5) | No puedes escribir las pruebas del tema 5 |

**Ejemplo 3 · Comprobar que compila**

```bash
./gradlew -q compileJava && echo "compila bien"
```

```salida
compila bien
```

#### Comprueba que funciona

1. Lista los archivos. Debes ver: `./src/main/java/co/reparto/api/RepartoApiApplication.java`.
2. Mira las dependencias. Debes ver: `spring-boot-starter-grpc-server` y el plugin `com.google.protobuf`.
3. Compila. Debes ver: `compila bien`.

**Si no ves eso:** `unzip: command not found` → instala `unzip`. Gradle se queja de la versión de Java → `java -version` debe decir 25; si no, apunta `JAVA_HOME` al JDK 25. No aparece el plugin protobuf → generaste con otra dependencia; repite con `dependencies=spring-grpc-server`.

### Tema 2: El contrato `tarifa.proto` y las clases generadas · Intermedio · 20 min

#### Explicación

El `.proto` es el contrato: dice qué mensajes existen, qué campos tienen y qué llamadas ofrece el servicio. Cada campo lleva un **número** (`= 1`, `= 2`); ese número, y no el nombre, es lo que viaja por la red.

**Para qué sirve:** es la única fuente de verdad. El servidor y todos los clientes se generan del mismo archivo, así que no pueden desacordarse sobre qué campos hay.

**Cómo se hace:** un `message` por cada entrada y salida, y un `service` con un `rpc` por cada llamada. Una llamada normal es `rpc Calcular(TarifaRequest) returns (TarifaResponse)`. Si la respuesta es una secuencia de mensajes, se escribe `returns (stream Tramo)`.

**Por qué funciona:** al compilar, el plugin lee `src/main/proto/tarifa.proto` y genera clases Java: los mensajes (`TarifaRequest`, `TarifaResponse`, `Tramo`) y la base del servicio (`TarifaServiceGrpc.TarifaServiceImplBase`), que implementarás en el tema 3.

#### Ejemplos

```animacion
sb19-grpc
```

**Ejemplo 1 · El contrato**

`reparto-api/src/main/proto/tarifa.proto`

```protobuf
syntax = "proto3";

package co.reparto.grpc;

option java_multiple_files = true;
option java_package = "co.reparto.grpc";

message TarifaRequest {
  double distancia_km = 1;
  double peso_kg = 2;
}

message TarifaResponse {
  double valor_cop = 1;
}

message Tramo {
  int32 km = 1;
  double acumulado_cop = 2;
}

service TarifaService {
  // Una pregunta, una respuesta.
  rpc Calcular(TarifaRequest) returns (TarifaResponse);
  // Una pregunta, varias respuestas: el acumulado kilómetro a kilómetro.
  rpc Desglosar(TarifaRequest) returns (stream Tramo);
}
```

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `syntax = "proto3"` | Elige la versión del lenguaje | El compilador asume la versión antigua y se queja |
| `java_package` y `java_multiple_files` | Paquete de las clases y una clase por mensaje | Todo queda dentro de una clase gigante `Tarifa` |
| `distancia_km = 1` | El **número** del campo: lo que viaja por la red | Sin número no compila; cambiarlo rompe a los clientes viejos |
| `returns (stream Tramo)` | La respuesta es una secuencia de mensajes | Solo se podría devolver un mensaje |

**Ejemplo 2 · Generar las clases y verlas**

```bash
./gradlew -q generateProto
find build/generated/sources/proto -name '*.java' | sed 's|.*/co/reparto|co/reparto|' | sort
```

```salida
co/reparto/grpc/Tarifa.java
co/reparto/grpc/TarifaRequest.java
co/reparto/grpc/TarifaRequestOrBuilder.java
co/reparto/grpc/TarifaResponse.java
co/reparto/grpc/TarifaResponseOrBuilder.java
co/reparto/grpc/TarifaServiceGrpc.java
co/reparto/grpc/Tramo.java
co/reparto/grpc/TramoOrBuilder.java
```

Los nombres de los campos pasaron de `distancia_km` a `getDistanciaKm()`: protobuf convierte la notación con guion bajo a la de Java.

#### Comprueba que funciona

1. Crea el `.proto` y genera. Debes ver en la lista: `co/reparto/grpc/TarifaServiceGrpc.java` y `co/reparto/grpc/TarifaRequest.java`.
2. Rompe y comprueba: cambia `peso_kg = 2` por `peso_kg = 1` (el mismo número que `distancia_km`) y corre `./gradlew -q generateProto`. Debes ver: `Field number 1 has already been used`. Devuélvelo a `= 2` (el tema 6 lo repite con más detalle).

**Si no ves eso:** no aparece nada en `build/generated` → el `.proto` no está en `src/main/proto/` (la carpeta tiene ese nombre exacto). `Expected ";"` → falta un punto y coma en el `.proto`.

### Tema 3: El servicio: llamada normal, streaming y códigos de estado · Avanzado · 25 min

#### Explicación

Con el contrato generado, falta quién lo implemente. Se hereda de `TarifaServiceImplBase`, se marca con `@Service` y Spring lo publica solo en el puerto 9090: no hay que registrar nada.

**Para qué sirve:** `calcular` responde una vez. `desglosar` responde varias veces por la misma conexión: el cliente va viendo el acumulado kilómetro a kilómetro sin esperar al final. Si los datos son malos, el servicio responde con un **código de estado** (`INVALID_ARGUMENT`), no con un texto suelto.

**Cómo se hace:** cada método recibe la petición y un `StreamObserver` por donde responder: `onNext(...)` envía un mensaje, `onCompleted()` cierra, `onError(...)` termina con un error. Un streaming es simplemente llamar `onNext` varias veces antes de `onCompleted`.

**Por qué funciona:** `Status.INVALID_ARGUMENT` es uno de los códigos estándar de gRPC (equivale a un 400 de HTTP) y viaja en el protocolo; todo cliente, en cualquier lenguaje, lo entiende.

#### Ejemplos

```animacion
sb17-grpc-servidor
```

**Ejemplo 1 · El servicio**

`reparto-api/src/main/java/co/reparto/api/TarifaGrpcService.java`

```java
package co.reparto.api;

import co.reparto.grpc.TarifaRequest;
import co.reparto.grpc.TarifaResponse;
import co.reparto.grpc.TarifaServiceGrpc;
import co.reparto.grpc.Tramo;
import io.grpc.Status;
import io.grpc.stub.StreamObserver;
import org.springframework.stereotype.Service;

@Service
public class TarifaGrpcService extends TarifaServiceGrpc.TarifaServiceImplBase {

	static final double BASE_COP = 4000;
	static final double POR_KM_COP = 1200;
	static final double POR_KG_COP = 300;

	static double valor(double km, double kg) {
		return BASE_COP + POR_KM_COP * km + POR_KG_COP * kg;
	}

	private static boolean invalida(TarifaRequest r) {
		return r.getDistanciaKm() <= 0 || r.getPesoKg() < 0;
	}

	@Override
	public void calcular(TarifaRequest request, StreamObserver<TarifaResponse> respuesta) {
		if (invalida(request)) {
			respuesta.onError(Status.INVALID_ARGUMENT
					.withDescription("distancia_km debe ser mayor que 0 y peso_kg no puede ser negativo")
					.asRuntimeException());
			return;
		}
		respuesta.onNext(TarifaResponse.newBuilder().setValorCop(valor(request.getDistanciaKm(), request.getPesoKg())).build());
		respuesta.onCompleted();
	}

	@Override
	public void desglosar(TarifaRequest request, StreamObserver<Tramo> respuesta) {
		if (invalida(request)) {
			respuesta.onError(Status.INVALID_ARGUMENT
					.withDescription("distancia_km debe ser mayor que 0 y peso_kg no puede ser negativo")
					.asRuntimeException());
			return;
		}
		int kilometros = (int) Math.ceil(request.getDistanciaKm());
		for (int km = 1; km <= kilometros; km++) {
			respuesta.onNext(Tramo.newBuilder().setKm(km).setAcumuladoCop(valor(km, request.getPesoKg())).build());
		}
		respuesta.onCompleted();
	}
}
```

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `@Service` + `extends ...ImplBase` | Spring lo detecta y lo publica en gRPC | El servidor arranca pero no conoce `TarifaService` |
| `StreamObserver` | El canal por donde se responde | No hay forma de contestar |
| `onNext` varias veces + `onCompleted` | Streaming: varias respuestas y cierre | Sin `onCompleted` el cliente espera para siempre |
| `Status.INVALID_ARGUMENT` | Error estándar con descripción | Un `RuntimeException` suelto llega al cliente como `UNKNOWN`, sin explicación |

**Ejemplo 2 · Arrancar y ver qué publica**

```bash
nohup ./gradlew -q bootRun > ../app.log 2>&1 &
until grep -q "gRPC Server started" ../app.log; do sleep 2; done
grep -o "Registered gRPC service: .*\|gRPC Server started, listening on address: .*" ../app.log
```

```salida
Registered gRPC service: co.reparto.grpc.TarifaService
Registered gRPC service: grpc.reflection.v1.ServerReflection
Registered gRPC service: grpc.health.v1.Health
gRPC Server started, listening on address: [/0.0.0.0:9090], port: 9090
```

Además de tu servicio, Spring publicó `ServerReflection` (para que herramientas descubran el contrato) y `Health` (para saber si está vivo).

#### Comprueba que funciona

1. Arranca con `./gradlew bootRun`. Debes ver: `gRPC Server started, listening on address: [/0.0.0.0:9090], port: 9090`.
2. Debes ver también: `Registered gRPC service: co.reparto.grpc.TarifaService`.
3. Rompe y comprueba: quita `@Service` de la clase y arranca otra vez. Debes ver: no aparece ni una línea `Registered gRPC service` ni `gRPC Server started`. Sin ningún servicio, Spring ni siquiera levanta el servidor, y el puerto 9090 queda cerrado. Devuélvelo.

**Si no ves eso:** `Address already in use: 9090` → otra copia sigue corriendo; ciérrala con `pkill -f RepartoApiApplication` (o Ctrl+C en su terminal). Falla con `cannot find symbol TarifaServiceGrpc` → no se generaron las clases; repite el tema 2.

### Tema 4: Prueba en caliente con un cliente de otro lenguaje · Intermedio · 25 min

#### Explicación

Con el servidor corriendo, se prueba como lo haría otro servicio: con un cliente real. Para demostrar que el contrato no depende de Java, el cliente es de **Python**, generado desde el **mismo** `tarifa.proto`.

**Para qué sirve:** comprueba el servicio de punta a punta (red, serialización, errores), no solo el método Java suelto.

**Cómo se hace:** se instalan `grpcio` y `grpcio-tools`; el segundo trae el compilador que genera el código del cliente a partir del `.proto`. Luego un script de 10 líneas llama a `Calcular` y `Desglosar`.

**Por qué funciona:** protobuf es neutral: el mismo archivo genera clases en Java, Python, Go, etc., y todas hablan el mismo formato binario.

#### Ejemplos

```animacion
sb17-grpc-streaming
```

**Ejemplo 1 · Generar el cliente Python desde el mismo contrato**

La instalación va en silencio; si tu sistema pide un entorno virtual (`externally-managed-environment`), crea uno con `python3 -m venv venv` y actívalo, o agrega `--break-system-packages`.

```bash
pip install -q --break-system-packages grpcio grpcio-tools > /dev/null 2>&1
mkdir -p cliente
python3 -m grpc_tools.protoc -I src/main/proto --python_out=cliente --grpc_python_out=cliente tarifa.proto
ls cliente
```

```salida
tarifa_pb2.py
tarifa_pb2_grpc.py
```

**Ejemplo 2 · El cliente**

`reparto-api/cliente/cliente.py`

```python
# Cliente en Python generado desde el MISMO tarifa.proto que usa el servidor Java.
import sys, grpc, tarifa_pb2, tarifa_pb2_grpc

canal = grpc.insecure_channel("localhost:9090")
stub = tarifa_pb2_grpc.TarifaServiceStub(canal)
km, kg = float(sys.argv[1]), float(sys.argv[2])
pedido = tarifa_pb2.TarifaRequest(distancia_km=km, peso_kg=kg)
try:
    print("unario:", stub.Calcular(pedido, timeout=3).valor_cop)
    for tramo in stub.Desglosar(pedido, timeout=3):
        print("tramo", tramo.km, tramo.acumulado_cop)
except grpc.RpcError as e:
    print("error", e.code().name, "-", e.details())
```

**Ejemplo 3 · Llamar al servidor**

```bash
cd cliente
python3 cliente.py 5 2
python3 cliente.py 2.5 1
python3 cliente.py -1 2
cd ..
```

```salida
unario: 10600.0
tramo 1 5800.0
tramo 2 7000.0
tramo 3 8200.0
tramo 4 9400.0
tramo 5 10600.0
unario: 7300.0
tramo 1 5500.0
tramo 2 6700.0
tramo 3 7900.0
error INVALID_ARGUMENT - distancia_km debe ser mayor que 0 y peso_kg no puede ser negativo
```

Mira cada caso: con `5 km` y `2 kg` el valor es `4000 + 1200·5 + 300·2 = 10600`, y el streaming muestra el acumulado en cada kilómetro. Con `2.5 km` el servicio redondea hacia arriba y devuelve 3 tramos. Con `-1` el servidor responde `INVALID_ARGUMENT` con su descripción, no un error genérico.

**Ejemplo 4 · Rompe: el servidor caído**

```bash
pkill -f '[R]epartoApiApplication'; sleep 3
cd cliente; python3 cliente.py 5 2; cd ..
```

```salida
error UNAVAILABLE - failed to connect to all addresses; last error: UNKNOWN: ipv4:127.0.0.1:9090: Failed to connect to remote host: Connection refused
```

#### Comprueba que funciona

1. Con el servidor corriendo, ejecuta `python3 cliente.py 5 2`. Debes ver: `unario: 10600.0` y cinco líneas `tramo`.
2. Ejecuta `python3 cliente.py -1 2`. Debes ver: `error INVALID_ARGUMENT`.
3. Rompe y comprueba: detén el servidor y repite. Debes ver: `error UNAVAILABLE`.

**Si no ves eso:** `ModuleNotFoundError: No module named 'grpc'` → no se instaló `grpcio` (usa un entorno virtual y vuelve a instalar). `No module named 'tarifa_pb2'` → ejecuta el script desde dentro de la carpeta `cliente`. `UNAVAILABLE` con el servidor corriendo → puerto distinto o el servidor aún no terminó de arrancar.

### Tema 5: Pruebas automáticas sin abrir puertos · Intermedio · 20 min

#### Explicación

Las pruebas de CI no deben depender de un puerto libre ni de dos procesos coordinados. Spring trae un transporte de pruebas **en memoria**: el cliente y el servidor se hablan dentro de la misma JVM, sin red.

**Para qué sirve:** son rápidas, no chocan con otras pruebas ni con otro servidor y comprueban lo mismo: el contrato, el streaming y los códigos de error.

**Cómo se hace:** `@SpringBootTest` arranca la aplicación y `@AutoConfigureTestGrpcTransport` cambia el transporte a memoria. Se inyecta un `GrpcChannelFactory` para crear el canal y con él un *stub* bloqueante, que se usa como un método normal.

**Por qué funciona:** el stub llama exactamente el mismo código del servidor; solo cambia por dónde viajan los bytes.

#### Ejemplos

```animacion
sb17-grpc-testing
```

**Ejemplo 1 · Tres pruebas**

`reparto-api/src/test/java/co/reparto/api/TarifaGrpcTests.java`

```java
package co.reparto.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.ArrayList;
import java.util.List;

import co.reparto.grpc.TarifaRequest;
import co.reparto.grpc.TarifaServiceGrpc;
import co.reparto.grpc.Tramo;
import io.grpc.Status;
import io.grpc.StatusRuntimeException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.grpc.test.autoconfigure.AutoConfigureTestGrpcTransport;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.grpc.client.GrpcChannelFactory;

@SpringBootTest
@AutoConfigureTestGrpcTransport
class TarifaGrpcTests {

	@Autowired
	GrpcChannelFactory canales;

	private TarifaServiceGrpc.TarifaServiceBlockingStub cliente() {
		return TarifaServiceGrpc.newBlockingStub(canales.createChannel("tarifa-prueba"));
	}

	@Test
	void calculaLaTarifa() {
		var respuesta = cliente().calcular(TarifaRequest.newBuilder().setDistanciaKm(5).setPesoKg(2).build());
		assertThat(respuesta.getValorCop()).isEqualTo(10600.0);
	}

	@Test
	void desglosaKilometroAKilometro() {
		List<Tramo> tramos = new ArrayList<>();
		cliente().desglosar(TarifaRequest.newBuilder().setDistanciaKm(3).setPesoKg(0).build()).forEachRemaining(tramos::add);
		assertThat(tramos).extracting(Tramo::getKm).containsExactly(1, 2, 3);
		assertThat(tramos.getLast().getAcumuladoCop()).isEqualTo(7600.0);
	}

	@Test
	void rechazaUnaDistanciaNegativa() {
		assertThatThrownBy(() -> cliente().calcular(TarifaRequest.newBuilder().setDistanciaKm(-1).build()))
				.isInstanceOfSatisfying(StatusRuntimeException.class,
						e -> assertThat(e.getStatus().getCode()).isEqualTo(Status.Code.INVALID_ARGUMENT));
	}
}
```

**Ejemplo 2 · Correrlas**

La aplicación no tiene que estar corriendo: la prueba levanta la suya en memoria.

```bash
./gradlew -q test > ../test.log 2>&1 && echo "las pruebas pasan"
grep -o 'tests="[0-9]*" skipped="[0-9]*" failures="[0-9]*"' build/test-results/test/TEST-co.reparto.api.TarifaGrpcTests.xml
```

```salida
las pruebas pasan
tests="3" skipped="0" failures="0"
```

**Ejemplo 3 · Una prueba que falla de verdad**

Se cambia el valor esperado, se corre y se deja todo como estaba:

```bash
sed -i 's/isEqualTo(10600.0)/isEqualTo(9999.0)/' src/test/java/co/reparto/api/TarifaGrpcTests.java
./gradlew -q test > ../test.log 2>&1 || echo "la prueba falla"
grep -m1 -o "[0-9] tests completed, [0-9] failed" ../test.log
sed -i 's/isEqualTo(9999.0)/isEqualTo(10600.0)/' src/test/java/co/reparto/api/TarifaGrpcTests.java
./gradlew -q test > ../test.log 2>&1 && echo "las pruebas pasan otra vez"
```

```salida
la prueba falla
4 tests completed, 1 failed
las pruebas pasan otra vez
```

#### Comprueba que funciona

1. Crea la clase de pruebas y corre `./gradlew test`. Debes ver: `BUILD SUCCESSFUL`.
2. Mira el reporte. Debes ver: `tests="3"` y `failures="0"`.
3. Rompe y comprueba: cambia `10600.0` por otro valor y corre. Debes ver: `1 failed`.

**Si no ves eso:** `package org.springframework.boot.grpc.test.autoconfigure does not exist` → falta `spring-boot-starter-grpc-server-test` (tema 1). Cuidado al buscar ejemplos en internet: la anotación `@AutoConfigureInProcessTransport` y su paquete `org.springframework.grpc.test` son de versiones anteriores y no existen en Spring Boot 4.2.

### Tema 6: Evolucionar el contrato sin romper a nadie · Avanzado · 25 min

#### Explicación

El contrato se publica y otros equipos lo usan: cambiarlo mal rompe sus clientes sin que se enteren hasta producción. Protobuf tiene dos reglas: **nunca reutilizar el número de un campo** y **agregar un campo nuevo con un número nuevo es seguro**.

**Para qué sirve conocerlas:** el error más común es «corregir» un campo cambiándole el número o poniéndole el de otro. El compilador atrapa el caso más burdo (dos campos con el mismo número), pero no el más peligroso: cambiar el número de un campo ya publicado.

**Cómo se hace:** probamos las dos cosas. Primero reutilizar un número (el compilador lo detiene). Luego agregamos un campo nuevo `moneda = 2` a la respuesta, reiniciamos el servidor y comprobamos que el cliente Python **que ya teníamos, sin regenerarlo**, sigue funcionando.

**Por qué funciona:** el cliente viejo no conoce el campo 2 y simplemente lo ignora; el que usa es el campo 1, que no cambió.

#### Ejemplos

```animacion
sb19-prot-errores
```

**Ejemplo 1 · Reutilizar un número**

```bash
sed -i 's/double peso_kg = 2;/double peso_kg = 1;/' src/main/proto/tarifa.proto
./gradlew -q generateProto 2>&1 | grep -o 'Field number 1 has already been used.*Next available field number is [0-9]*'
sed -i 's/double peso_kg = 1;/double peso_kg = 2;/' src/main/proto/tarifa.proto
./gradlew -q generateProto && echo "contrato restaurado"
```

```salida
Field number 1 has already been used in "co.reparto.grpc.TarifaRequest" by field "distancia_km". Next available field number is 2
contrato restaurado
```

**Ejemplo 2 · Agregar un campo nuevo**

Se agrega `moneda = 2` a la respuesta y el servicio la rellena:

```bash
sed -i 's/  double valor_cop = 1;/  double valor_cop = 1;\n  string moneda = 2;/' src/main/proto/tarifa.proto
sed -i 's/setValorCop(valor(request.getDistanciaKm(), request.getPesoKg()))/setValorCop(valor(request.getDistanciaKm(), request.getPesoKg())).setMoneda("COP")/' src/main/java/co/reparto/api/TarifaGrpcService.java
grep -c 'setMoneda("COP")' src/main/java/co/reparto/api/TarifaGrpcService.java
nohup ./gradlew -q bootRun > ../app.log 2>&1 &
until grep -q "gRPC Server started" ../app.log; do sleep 2; done; echo "servidor nuevo arriba"
cd cliente; python3 cliente.py 5 2 | grep unario; cd ..
```

```salida
1
servidor nuevo arriba
unario: 10600.0
```

El cliente Python no se regeneró y sigue recibiendo el mismo valor. Quien quiera la moneda solo regenera su cliente y recibe `moneda`.

```bash
pkill -f '[R]epartoApiApplication'; sleep 2; echo "servidor detenido"
```

```salida
servidor detenido
```

#### Comprueba que funciona

1. Reutiliza el número 1 en `peso_kg` y genera. Debes ver: `Field number 1 has already been used`, con el número siguiente disponible.
2. Agrega `string moneda = 2;` a `TarifaResponse`, reinicia el servidor y llama con el cliente viejo. Debes ver: `unario: 10600.0` sin errores.
3. Rompe y comprueba: en vez de agregar un campo, cambia `valor_cop = 1` por `valor_cop = 3` y regenera **solo el servidor**. El cliente viejo llama sin errores pero lee `unario: 0.0` (no verás ninguna alarma): por eso un número publicado no se cambia nunca.

**Si no ves eso:** el cliente viejo falla tras el cambio → regeneraste su código con otro `.proto`; usa el mismo archivo que usaste al principio. Si necesitas quitar un campo, no reutilices su número: márcalo como `reserved 2;` dentro del `message`.

**Para ir más allá:** [Introducción a gRPC](https://grpc.io/docs/what-is-grpc/introduction/) · [Guía del lenguaje Protocol Buffers 3](https://protobuf.dev/programming-guides/proto3/) · [Spring gRPC](https://docs.spring.io/spring-grpc/reference/index.html)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: sb18-grpc
pregunta: gRPC usa para su contrato y serialización...
opciones:
- XML
- [x] Protocol Buffers (un formato binario definido en archivos .proto)
- CSV
- HTML
pista: Binario y tipado, sobre HTTP/2.
paso: El contrato se define en un .proto.
paso: Protocol Buffers serializa en binario, más compacto que JSON.
```

```practica
id: sb18-http2
pregunta: gRPC se apoya en HTTP/2 principalmente para...
opciones:
- Mostrar páginas web
- [x] Multiplexar varias llamadas y usar streaming eficiente sobre una conexión
- Cifrar contraseñas
- Guardar cookies
pista: HTTP/2 permite varios flujos en una conexión.
paso: HTTP/1 abre una conexión por petición.
paso: HTTP/2 multiplexa y habilita streaming, ideal para gRPC.
```
