# Módulo 17: Protocolos empresariales e IA: gRPC, SOAP/WSDL y Ollama

**Objetivo:** integrar `reparto-api` con sistemas que van más allá de REST y GraphQL en **Spring Boot 4.2** y **Java 25**: llamadas binarias de baja latencia con **gRPC/Protobuf**, contratos XML corporativos con **SOAP/WSDL (Spring-WS)** (y aislamiento de legados EJB), e inferencia local con **Ollama** protegida con timeouts, tipado Jackson 3 y fallback determinista probado con JUnit 5.

## Aprende construyendo

### Tema 1: Dónde estamos · Experto · 15 min

#### Explicación

En una empresa real tu backend nunca vive en una burbuja 100 % REST. Cuando `reparto-api` necesita cotizar miles de tarifas por segundo contra un motor interno, JSON por texto desperdicia CPU; cuando un banco o ERP exige un contrato **WSDL/XSD**, REST no es negociable; y cuando incorporas un **LLM local** con Ollama, el riesgo es bloquear tus hilos HTTP esperando inferencia lenta.

La clave de arquitectura es mantener tu dominio (`co.reparto.api.pedido`) limpio y aislar cada protocolo en su propio paquete adaptador (`grpc`, `soap`, `ia`).

#### Ejemplos

**Recorrido interactivo — cuándo usar cada protocolo y cómo aislarlo:**

```animacion
sb19-prot-donde
```

**Entiende qué problema resuelve cada protocolo:**

| Protocolo | Formato / Transporte | Cuándo elegirlo en producción |
|---|---|---|
| **gRPC + Protobuf** | Binario sobre HTTP/2 | Tráfico interno de alta frecuencia entre microservicios con contrato estricto |
| **SOAP + WSDL (Spring-WS)** | XML tipado (XSD/JAXB) | Integraciones con bancos, aseguradoras, aduanas o ERPs corporativos |
| **Ollama local (`RestClient`)** | HTTP + JSON estructurado | Enriquecer texto libre (direcciones, resúmenes) con costo `\$0` y privacidad |

```bash
./gradlew test
```

```salida
> Task :test

AsistenteDireccionServiceTest > normalizaDireccionDesdeJsonEstructuradoDeOllama() PASSED
AsistenteDireccionServiceTest > devuelveFallbackDeterministaCuandoOllamaNoEstaDisponible() PASSED

BUILD SUCCESSFUL in 3s
```

#### Comprueba que funciona

1. Revisa que `build.gradle.kts` incluye `spring-boot-starter-webmvc`, `spring-boot-starter-restclient` y `spring-boot-starter-jackson`. **Debes ver:** `BUILD SUCCESSFUL` al ejecutar `./gradlew test`.
2. Identifica qué integraciones de tu equipo pertenecen a tráfico interno (gRPC), contratos corporativos (SOAP) o asistencia con IA (Ollama).
3. **Si no ves eso:** revisa que usas Java 25 y Spring Boot 4.2.0.

---

### Tema 2: gRPC y Protocol Buffers sobre HTTP/2 · Experto · 35 min

#### Explicación

**gRPC** utiliza **Protocol Buffers (`.proto`)** como contrato único de datos y servicios. Gradle compila `tarifa.proto` y genera automáticamente las clases inmutables (`TarifaRequest`, `TarifaResponse`) y los stubs de cliente y servidor. Como viaja en binario sobre **HTTP/2** multiplexado, reduce tamaño de carga y latencia frente a JSON.

La regla más importante de Protobuf es que el cable binario **no** envía los nombres de los campos, sino sus números (**tags** `1, 2, 3`). Nunca cambies el tipo de un tag publicado ni lo reutilices.

#### Ejemplos

**Recorrido interactivo — por qué los tags `.proto` son sagrados:**

```animacion
sb19-grpc
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Proto["tarifa.proto (contrato único)"] --> Gen["Gradle genera stubs Java"]
  Gen --> Cli["Cliente gRPC"] -->|"Protobuf binario HTTP/2"| Srv["TarifaService :9090"]
```

**Archivo — `src/main/proto/tarifa.proto`**

```protobuf
syntax = "proto3";
package co.reparto.grpc;

option java_multiple_files = true;

service TarifaService {
  rpc Calcular (TarifaRequest) returns (TarifaResponse);
}

message TarifaRequest {
  string origen = 1;
  string destino = 2;
  int32 peso_gramos = 3;
}

message TarifaResponse {
  int32 valor_centavos = 1;
}
```

```bash
grpcurl -plaintext -d '{"origen":"Norte","destino":"Centro","peso_gramos":1200}' \
  localhost:9090 co.reparto.grpc.TarifaService/Calcular
```

```salida
{
  "valorCentavos": 14500
}
```

#### Comprueba que funciona

1. Compila el contrato `.proto` con `./gradlew generateProto` y verifica que se generan `TarifaRequest`, `TarifaResponse` y `TarifaServiceGrpc`.
2. Invoca el endpoint con `grpcurl` sobre `localhost:9090`. **Debes ver:** `{"valorCentavos": 14500}`.
3. **Si no ves eso:** revisa que `option java_multiple_files = true;` está declarado y que el servidor gRPC tiene reflexión habilitada en perfil local.

---

### Tema 3: Web Services SOAP y WSDL con Spring-WS (y legado EJB) · Experto · 35 min

#### Explicación

En sectores regulados (banca, salud, logística aduanera) el estándar de intercambio sigue siendo **SOAP** sobre XML con un esquema **XSD** y su descriptor **WSDL**. Con **`spring-boot-starter-web-services` (Spring-WS)** diseñas primero el contrato XSD (*contract-first*) y expones endpoints con `@Endpoint` y `@PayloadRoot`, dejando que JAXB escape y valide el XML de forma segura.

*Nota sobre legado **EJB / Jakarta EE** (JNDI / WildFly):* en proyectos nuevos no se arranca con EJB; si debes consumir un servicio EJB antiguo, encapsúlalo detrás de un adaptador HTTP o cola de mensajería para no contaminar tu aplicación Spring Boot.

#### Ejemplos

**Recorrido interactivo — evitar XML concatenado a mano con Spring-WS:**

```animacion
sb19-soap
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Ent["Sistema Bancario / ERP"] -->|"SOAP Envelope XML"| WS["Spring-WS @Endpoint (/ws)"]
  WS -->|"JAXB tipado + XSD"| Dom["Servicio de Guías"]
```

**Archivo — `src/main/java/co/reparto/api/soap/GuiaSoapEndpoint.java`**

```java
package co.reparto.api.soap;

import org.springframework.ws.server.endpoint.annotation.Endpoint;
import org.springframework.ws.server.endpoint.annotation.PayloadRoot;
import org.springframework.ws.server.endpoint.annotation.RequestPayload;
import org.springframework.ws.server.endpoint.annotation.ResponsePayload;

@Endpoint
public class GuiaSoapEndpoint {

    private static final String NAMESPACE = "http://reparto.co/soap/guias";

    @PayloadRoot(namespace = NAMESPACE, localPart = "ConsultarGuiaRequest")
    @ResponsePayload
    public ConsultarGuiaResponse consultar(@RequestPayload ConsultarGuiaRequest request) {
        return new ConsultarGuiaResponse(request.getNumeroGuia(), "EN_RUTA");
    }
}
```

```bash
curl -s http://localhost:8080/ws/guias.wsdl | head -n 2
```

```salida
<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<wsdl:definitions targetNamespace="http://reparto.co/soap/guias">
```

#### Comprueba que funciona

1. Consulta `http://localhost:8080/ws/guias.wsdl`. **Debes ver:** la cabecera `<wsdl:definitions targetNamespace="http://reparto.co/soap/guias">`.
2. Envía un texto con `&amp;` dentro de `ConsultarGuiaRequest` y verifica que JAXB lo deserializa sin romper el XML.
3. **Si no ves eso:** revisa que `MessageDispatcherServlet` está mapeado a `/ws/*` y el `NAMESPACE` coincide exactamente con el `targetNamespace` del XSD.

---

### Tema 4: Integración con modelos LLM locales (Ollama) mediante `RestClient` · Experto · 35 min

#### Explicación

**Ollama** ejecuta modelos de lenguaje locales (`llama3.2`, `qwen2.5`) en `http://localhost:11434` sin costos de API ni fuga de datos de clientes hacia terceros. En `reparto-api` podemos usarlo para normalizar direcciones escritas a mano (`"cll 80 # 15 20 bogota"` -> JSON estructurado).

Trata siempre a un LLM como un **servicio externo lento y no determinista**: configura `SimpleClientHttpRequestFactory` con `connectTimeout` (2 s) y `readTimeout` (8 s), solicita `"format": "json"` en `/api/generate` y deserializa la salida con **Jackson 3** (`tools.jackson.databind.ObjectMapper` en Spring Boot 4.2) hacia un `record` tipado (`DireccionNormalizada`).

#### Ejemplos

**Recorrido interactivo — consumir Ollama con timeouts y JSON estructurado:**

```animacion
sb19-ollama
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  API["AsistenteDireccionService (timeout 8s)"] -->|"POST /api/generate (format: json)"| Oll["Ollama :11434"]
  Oll -->|"JSON -> DireccionNormalizada"| Val["Pedido con dirección limpia"]
```

**Archivo — `src/main/java/co/reparto/api/ia/AsistenteDireccionService.java`**

```java
package co.reparto.api.ia;

import java.time.Duration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

@Service
public class AsistenteDireccionService {

    private final RestClient ollamaClient;
    private final ObjectMapper objectMapper;

    public AsistenteDireccionService(
            RestClient.Builder builder,
            ObjectMapper objectMapper,
            @Value("${reparto.ollama.url:http://localhost:11434}") String baseUrl) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(2));
        factory.setReadTimeout(Duration.ofSeconds(8));
        this.ollamaClient = builder
                .baseUrl(baseUrl)
                .requestFactory(factory)
                .build();
        this.objectMapper = objectMapper;
    }

    public record OllamaRequest(String model, String prompt, boolean stream, String format) {
    }

    public record OllamaResponse(String response) {
    }

    public record DireccionNormalizada(String via, String numero, String ciudad, boolean valido) {
    }

    public DireccionNormalizada normalizarDireccion(String textoLibre) {
        try {
            OllamaResponse res = ollamaClient.post()
                    .uri("/api/generate")
                    .body(new OllamaRequest(
                            "llama3.2",
                            "Devuelve JSON con via, numero, ciudad y valido para: " + textoLibre,
                            false,
                            "json"))
                    .retrieve()
                    .body(OllamaResponse.class);
            if (res == null || res.response() == null || res.response().isBlank()) {
                return fallback(textoLibre);
            }
            return objectMapper.readValue(res.response(), DireccionNormalizada.class);
        } catch (RestClientException | JacksonException ex) {
            return fallback(textoLibre);
        }
    }

    private DireccionNormalizada fallback(String textoLibre) {
        return new DireccionNormalizada(textoLibre, "SIN_NORMALIZAR", "DESCONOCIDA", false);
    }
}
```

```bash
curl -s http://localhost:11434/api/generate -d '{"model":"llama3.2","prompt":"Normaliza Calle 80 15-20 Bogota en JSON","stream":false,"format":"json"}'
```

```salida
{"via":"Calle 80","numero":"15-20","ciudad":"Bogotá","valido":true}
```

#### Comprueba que funciona

1. Observa la firma de captura `catch (RestClientException | JacksonException ex)`: en **Spring Boot 4.2 (Jackson 3)**, `tools.jackson.core.JacksonException` es una excepción *unchecked* hermana de `RestClientException`.
2. Comprueba que `baseUrl` es inyectable vía `@Value("${reparto.ollama.url:...}")` para apuntar a un servidor local en pruebas.
3. **Si no ves eso:** confirma que Ollama está corriendo (`curl http://localhost:11434/api/tags`) si lo pruebas manualmente.

---

### Tema 5: Fallback determinista y pruebas sin levantar Ollama · Experto · 30 min

#### Explicación

Tu pipeline de CI en GitHub Actions no tiene una GPU con `llama3.2` cargada, y en producción Ollama puede reiniciarse durante un despliegue. Si la caída del asistente de IA tumba la creación de pedidos, tienes un acoplamiento fatal.

La solución profesional es probar `AsistenteDireccionService` con el **`HttpServer`** embebido del JDK (`com.sun.net.httpserver.HttpServer`): un test simula una respuesta real `200 OK` en JSON y el segundo apunta a un puerto cerrado para verificar que el **fallback determinista** devuelve `valido = false` y conserva la dirección original sin lanzar 500.

#### Ejemplos

**Recorrido interactivo — probar tanto el éxito JSON como el fallback en 3 segundos:**

```animacion
sb19-ollama-fallback
```

**Archivo — `src/test/java/co/reparto/api/ia/AsistenteDireccionServiceTest.java`**

```java
package co.reparto.api.ia;

import static org.assertj.core.api.Assertions.assertThat;

import com.sun.net.httpserver.HttpServer;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Test;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.ObjectMapper;

class AsistenteDireccionServiceTest {

    @Test
    void normalizaDireccionDesdeJsonEstructuradoDeOllama() throws Exception {
        HttpServer servidorFake = HttpServer.create(new InetSocketAddress(0), 0);
        servidorFake.createContext("/api/generate", exchange -> {
            String payload = "{\"response\":\"{\\\"via\\\":\\\"Calle 80\\\",\\\"numero\\\":\\\"15-20\\\",\\\"ciudad\\\":\\\"Bogotá\\\",\\\"valido\\\":true}\"}";
            byte[] bytes = payload.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, bytes.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(bytes);
            }
        });
        servidorFake.start();

        try {
            String url = "http://localhost:" + servidorFake.getAddress().getPort();
            AsistenteDireccionService servicio = new AsistenteDireccionService(
                    RestClient.builder(), new ObjectMapper(), url);

            var resultado = servicio.normalizarDireccion("cll 80 # 15 20 bogota");

            assertThat(resultado.valido()).isTrue();
            assertThat(resultado.via()).isEqualTo("Calle 80");
            assertThat(resultado.numero()).isEqualTo("15-20");
            assertThat(resultado.ciudad()).isEqualTo("Bogotá");
        } finally {
            servidorFake.stop(0);
        }
    }

    @Test
    void devuelveFallbackDeterministaCuandoOllamaNoEstaDisponible() {
        AsistenteDireccionService servicio = new AsistenteDireccionService(
                RestClient.builder(), new ObjectMapper(), "http://127.0.0.1:1");

        var resultado = servicio.normalizarDireccion("Carrera 7 # 72-10");

        assertThat(resultado.valido()).isFalse();
        assertThat(resultado.via()).isEqualTo("Carrera 7 # 72-10");
        assertThat(resultado.numero()).isEqualTo("SIN_NORMALIZAR");
    }
}
```

```bash
./gradlew test --tests co.reparto.api.ia.AsistenteDireccionServiceTest
```

```salida
> Task :test

AsistenteDireccionServiceTest > normalizaDireccionDesdeJsonEstructuradoDeOllama() PASSED
AsistenteDireccionServiceTest > devuelveFallbackDeterministaCuandoOllamaNoEstaDisponible() PASSED

BUILD SUCCESSFUL in 3s
```

#### Comprueba que funciona

1. Ejecuta `./gradlew test` sin tener Ollama instalado. **Debes ver:** las 2 pruebas en verde en ~3 segundos.
2. Verifica que `servidorFake.stop(0)` está en un bloque `finally` para liberar el puerto aunque falle una aserción.
3. **Si no ves eso:** revisa que importas `tools.jackson.databind.ObjectMapper` (Jackson 3 de Spring Boot 4.2).

---

### Tema 6: El error más común: reutilizar tags en `.proto` o llamar a un LLM sin timeout · Experto · 25 min

#### Explicación

En integraciones multi-protocolo dos errores causan caídas silenciosas difíciles de depurar. El primero es cambiar el tipo o reutilizar un número de tag en `tarifa.proto` (`int32 peso_gramos = 3;` -> `string peso_gramos = 3;`): los clientes antiguos siguen enviando enteros en el tag `#3` y el servidor falla con `Wire type mismatch`. La regla de evolución es siempre declarar `reserved 3;` y crear un campo nuevo con tag `#4`.

El segundo error es llamar a un modelo LLM sin `readTimeout` ni fallback: bajo carga, 200 peticiones esperando 60 segundos saturan todos los hilos de Tomcat y tumban incluso los endpoints REST que no usan IA.

#### Ejemplos

**Recorrido interactivo — evolucionar `.proto` con `reserved` sin romper clientes:**

```animacion
sb19-prot-errores
```

```bash
./gradlew test
```

```salida
> Task :test

AsistenteDireccionServiceTest > normalizaDireccionDesdeJsonEstructuradoDeOllama() PASSED
AsistenteDireccionServiceTest > devuelveFallbackDeterministaCuandoOllamaNoEstaDisponible() PASSED

BUILD SUCCESSFUL in 3s
```

#### Comprueba que funciona

1. Revisa `tarifa.proto`: si retiras un campo, declara siempre `reserved <tag>;` y `reserved "<nombre>";`.
2. Revisa `AsistenteDireccionService`: confirma que `connectTimeout`, `readTimeout` y el bloque `catch (RestClientException | JacksonException)` protegen tu API.
3. **Si no ves eso:** ejecuta `AsistenteDireccionServiceTest` y confirma que `devuelveFallbackDeterministaCuandoOllamaNoEstaDisponible()` sigue en verde.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si en `AsistenteDireccionService.normalizarDireccion` quitas el bloque `try/catch` y ejecutas `./gradlew test`, ¿qué prueba fallará y con qué excepción?
2. **Comprueba:** `devuelveFallbackDeterministaCuandoOllamaNoEstaDisponible()` fallará con `ResourceAccessException: Connection refused`; restaura el `try/catch` para mantener tu API resiliente.

**Para ir más allá:** consulta la documentación oficial de [Protocol Buffers Language Guide](https://protobuf.dev/programming-guides/proto3/), [Spring Web Services](https://docs.spring.io/spring-ws/docs/current/reference/html/) y [Ollama API](https://github.com/ollama/ollama/blob/main/docs/api.md).
