# Módulo 19: Protocolos empresariales e IA: gRPC, SOAP/WSDL y Ollama

**Objetivo:** dominar las integraciones más allá de REST y GraphQL dentro de Spring Boot: llamadas binarias de alto rendimiento con **gRPC y Protocol Buffers**, contratos XML corporativos con **SOAP/WSDL (Spring-WS)** e integración segura con modelos de lenguaje locales (**Ollama**) junto con una guía clara sobre sistemas legados **EJB/Jakarta EE**.

## Aprende construyendo

### Tema 1: gRPC y Protocol Buffers sobre HTTP/2 · Experto · 50 min

#### Explicación

Cuando dos microservicios internos intercambian miles de llamadas por segundo (como calcular tarifas de entrega), serializar texto JSON resulta costoso. **gRPC** transmite mensajes binarios compactos definidos en un archivo de contrato **`.proto`** (**Protocol Buffers**) sobre **HTTP/2** multiplexado.

Regla crítica de evolución en Protobuf: los números de campo (*tags* `1, 2, 3`) identifican cada dato en el cable binario. **Nunca reutilices ni cambies el tipo de un tag existente**; si retiras un campo, márcalo como `reserved` para no corromper clientes antiguos.

#### Ejemplos

**Qué vas a lograr visualmente en este módulo:**

![Evidencia de integraciones multi-protocolo en Spring Boot: gRPC HTTP/2, WSDL SOAP y respuesta JSON de Ollama local](./figures/sb19-grpc-soap-ollama.png)

**Recorrido interactivo — por qué los tags `.proto` son sagrados y cómo exponer gRPC:**

```animacion
sb19-grpc
```

**Entiende cada pieza antes de programar (por qué existe y qué se rompe si falta):**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| Tags inmutables (`reserved`) en `.proto` | Identifican cada campo binario en el cable HTTP/2 | Reutilizar un tag corrompe la deserialización de clientes viejos |
| Contrato XSD/WSDL + JAXB en Spring-WS | Valida y escapa XML tipado automáticamente en SOAP | Concatenar XML a mano falla ante `&`/`<` y abre inyección XML |
| Timeout + `format: "json"` con Ollama | Acota la latencia de inferencia y exige salida estructurada | Un modelo lento agota el pool de hilos de Spring Boot |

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

1. Compila el contrato `.proto` con `./gradlew generateProto` y verifica que Gradle genera `TarifaRequest`, `TarifaResponse` y `TarifaServiceGrpc`.
2. Invoca el servicio con `grpcurl` sobre `localhost:9090`. **Debes ver:** `{"valorCentavos": 14500}`.
3. **Si no ves eso:** revisa que activaste el plugin `com.google.protobuf` en `build.gradle.kts` y la reflexión gRPC en perfil local.

---

### Tema 2: Web Services SOAP y WSDL con Spring-WS (entornos corporativos) · Experto · 45 min

#### Explicación

Aunque hoy predomina REST, bancos, aseguradoras y entidades públicas siguen integrando mediante **SOAP** sobre XML con contratos formales **WSDL/XSD**. Con **`spring-boot-starter-web-services` (Spring-WS)** defines el contrato en XSD y expones endpoints tipados con `@Endpoint` y `@PayloadRoot`, evitando concatenar XML a mano.

*Nota sobre legado **EJB / Jakarta EE** (JNDI / WildFly):* en aplicaciones empresariales antiguas verás servicios expuestos vía EJB; hoy en proyectos nuevos no se inicia con EJB, pero cuando debes integrarte con un sistema legado EJB lo envuelves detrás de un adaptador HTTP o cola de mensajería para mantener limpio tu dominio Spring Boot.

#### Ejemplos

**Recorrido interactivo — evitar XML frágil usando `@Endpoint` y contrato WSDL:**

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

1. Consulta `http://localhost:8080/ws/guias.wsdl` con `curl`. **Debes ver:** el documento XML `<wsdl:definitions>` generado a partir de tu XSD.
2. Envía una petición `ConsultarGuiaRequest` con un carácter `&` escapado (`&amp;`) y verifica que JAXB lo deserializa sin error.
3. **Si no ves eso:** revisa que `MessageDispatcherServlet` esté mapeado a `/ws/*` y el `targetNamespace` coincida letra por letra con `NAMESPACE`.

---

### Tema 3: Integración con modelos LLM locales (Ollama) mediante RestClient · Experto · 45 min

#### Explicación

Integrar inteligencia artificial en un backend Spring Boot no requiere pagar APIs externas para aprender ni probar: **Ollama** corre modelos locales (`llama3.2`, `qwen2.5`) en `http://localhost:11434` con costo `$0` y privacidad total.

Trata siempre a un LLM como un **servicio externo lento y no determinista**: configura `RestClient` con timeouts explícitos, solicita salida estructurada (`format: "json"`), valida la respuesta con DTOs tipados y define un *fallback* determinista si el modelo tarda o no está disponible.

#### Ejemplos

**Recorrido interactivo — consumir Ollama local con timeout y salida JSON estructurada:**

```animacion
sb19-ollama
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  API["reparto-api (RestClient + timeout)"] -->|"POST /api/generate (format: json)"| Oll["Ollama local :11434"]
  Oll -->|"JSON validado"| Val["Normalización de dirección"]
```

**Archivo — `src/main/java/co/reparto/api/ia/AsistenteDireccionService.java`**

```java
package co.reparto.api.ia;

import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class AsistenteDireccionService {

    private final RestClient ollamaClient;

    public AsistenteDireccionService(RestClient.Builder builder) {
        this.ollamaClient = builder.baseUrl("http://localhost:11434").build();
    }

    public record OllamaRequest(String model, String prompt, boolean stream, String format) {}
    public record OllamaResponse(String response) {}

    public String normalizarDireccion(String textoLibre) {
        OllamaResponse res = ollamaClient.post()
            .uri("/api/generate")
            .body(new OllamaRequest(
                "llama3.2",
                "Devuelve JSON con via, numero, ciudad y valido para: " + textoLibre,
                false,
                "json"
            ))
            .retrieve()
            .body(OllamaResponse.class);
        return res != null ? res.response() : "{\"valido\":false}";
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

1. Inicia Ollama en local (`ollama run llama3.2`) y ejecuta el `curl` contra `http://localhost:11434/api/generate`. **Debes ver:** un objeto JSON válido sin texto adicional alrededor.
2. Verifica que tu `RestClient` tiene timeout de lectura configurado para que una inferencia lenta no bloquee tu API.
3. **Si no ves eso:** confirma que el demonio de Ollama escucha en el puerto `11434` (`curl http://localhost:11434/api/tags`).

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si en `tarifa.proto` cambias el tag `int32 peso_gramos = 3;` por `string peso_gramos = 3;` sin cambiar el número de tag mientras un cliente antiguo sigue enviando enteros, ¿qué ocurrirá al deserializar?
2. **Comprueba:** Protobuf rechaza la trama con `Wire type mismatch` porque el cable binario depende del número de tag y su tipo; confirma por qué en producción siempre se agrega un tag nuevo (`4`) y se marca el antiguo como `reserved 3;`.
