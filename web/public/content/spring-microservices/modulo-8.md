# Módulo 8: Observabilidad distribuida: métricas, trazas y logs

**Objetivo:** diagnosticar latencias y fallos a través de `gateway-service`, `pedidos-service` y `conductores-service` en **`reparto-ms`** con **Spring Boot 4.2** y **Java 25**, uniendo trazas distribuidas OpenTelemetry (`traceparent` W3C), métricas RED y de negocio con cardinalidad acotada, y logs ECS JSON con alertas basadas en SLO.

**Vienes de:** [Módulo 7: Seguridad en microservicios: JWT, JWKS, BOLA y mTLS](/curso/spring-microservices/7).

**Sigues con:** [Módulo 9: Patrón Transactional Outbox y Debezium CDC](/curso/spring-microservices/9).

## Aprende construyendo

### Tema 1: Dónde estamos · Integración · 15 min

#### Explicación

En un monolito basta abrir un archivo de logs para seguir una petición. En `reparto-ms`, crear y asignar un pedido salta desde `gateway-service` hacia `pedidos-service`, luego a `conductores-service` y a PostgreSQL. Sin correlación, cada servicio reporta «50 ms» mientras el usuario espera casi 3 segundos.

La **observabilidad** une tres señales complementarias: **trazas** (qué camino siguió una petición y dónde tardó), **métricas** (tendencias agregadas de tráfico, errores y percentiles) y **logs estructurados** (el detalle exacto de lo que ocurrió en un error concreto, enlazado al `traceId`).

#### Ejemplos

**Recorrido interactivo — del diagnóstico ciego a los 3 pilares en `reparto-ms`:**

```animacion
ms08-donde-estamos
```

**Entiende cada pilar antes de instrumentar:**

| Pilar | Pregunta que responde | Herramienta en Spring Boot 4.2 |
|---|---|---|
| **Trazas** | ¿En qué salto se perdieron 2 segundos? | Micrometer Tracing + OpenTelemetry (`traceparent` W3C) |
| **Métricas** | ¿Sube la tasa de 5xx o el p99 ahora mismo? | Micrometer + Actuator + Prometheus |
| **Logs JSON** | ¿Qué excepción exacta ocurrió en esa traza? | `logging.structured.format.console: ecs` |

```bash
./gradlew test
```

```salida
> Task :test

ObservabilidadTest > registraMetricaConCardinalidadAcotadaYExponeActuator() PASSED

BUILD SUCCESSFUL in 6s
```

#### Comprueba que funciona

1. Confirma que `pedidos-service/build.gradle.kts` incluye `spring-boot-starter-actuator` y `spring-boot-starter-actuator-test`. **Debes ver:** `BUILD SUCCESSFUL`.
2. Revisa que `spring.application.name` está definido en cada servicio (`pedidos-service`, `conductores-service`) porque etiqueta todas sus métricas y logs.
3. **Si no ves eso:** agrega `spring.application.name: pedidos-service` en `application.yml`.

---

### Tema 2: Trazas distribuidas con Micrometer Tracing y `traceparent` W3C · Integración · 30 min

#### Explicación

**Micrometer Tracing** con el puente de **OpenTelemetry** asigna un único **`traceId`** global a la petición y un **`spanId`** distinto a cada tramo local. Cuando `pedidos-service` llama a `conductores-service`, Spring Boot inyecta automáticamente la cabecera estándar del W3C **`traceparent`** siempre que construyas tu cliente HTTP con **`RestClient.Builder` inyectado**.

Si instancias `RestClient.create(...)` manualmente, te saltas la instrumentación de Spring y `conductores-service` genera un `traceId` nuevo, partiendo la traza en dos pedazos desconectados.

#### Ejemplos

**Recorrido interactivo — por qué usar `RestClient.Builder` y `traceparent` W3C:**

```animacion
ms08-tracing
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  GW["gateway-service (traceId=64f1c, span=1)"] -->|"header: traceparent"| Ped["pedidos-service (traceId=64f1c, span=2)"]
  Ped -->|"header: traceparent"| Cond["conductores-service (traceId=64f1c, span=3)"]
```

**Archivo — `pedidos-service/src/main/resources/application-observabilidad.yml`**

```yaml
management:
  tracing:
    sampling:
      probability: 1.0
  otlp:
    tracing:
      endpoint: http://localhost:4318/v1/traces

logging:
  pattern:
    level: "%5p [${spring.application.name:},%X{traceId:-},%X{spanId:-}]"
```

```bash
grep -E "traceId|sampling" pedidos-service/src/main/resources/application-observabilidad.yml
```

```salida
INFO [pedidos-service,64f1c9a0b3e14d28a91c0e4f7b2a1d88,9a2b1c4d5e6f7a8b] Asignando conductor al pedido 101
INFO [conductores-service,64f1c9a0b3e14d28a91c0e4f7b2a1d88,4d5e6f7a8b9c0d1e] Conductor Carlos disponible en 14ms
```

#### Comprueba que funciona

1. Arranca `pedidos-service` y `conductores-service` con el perfil `observabilidad` y lanza una petición que cruce ambos. **Debes ver:** exactamente el mismo `traceId` en los dos logs, con distinto `spanId`.
2. En producción reduce `sampling.probability` (por ejemplo `0.1` o usa *tail sampling* en el Collector) para no disparar costes de almacenamiento.
3. **Si no ves eso:** verifica que tu bean `RestClient` se construye desde `RestClient.Builder` inyectado por Spring.

---

### Tema 3: Métricas RED con Micrometer y Prometheus (`/actuator/prometheus`) · Integración · 30 min

#### Explicación

Un promedio de latencia de «85 ms» puede esconder que el 1 % de tus clientes espera más de 4 segundos para crear un pedido. Para medir la salud real de cualquier microservicio usamos el **método RED**: **R**ate (peticiones por segundo), **E**rrors (tasa de `5xx`) y **D**uration (percentiles **p95** y **p99**).

Al activar `percentiles-histogram` en `http.server.requests` y exponer `/actuator/prometheus`, Spring Boot publica los *buckets* acumulativos que Prometheus usa con `histogram_quantile(0.99, ...)` para calcular percentiles reales agregables entre varias réplicas.

#### Ejemplos

**Recorrido interactivo — por qué el promedio engaña y cómo exponer histogramas RED:**

```animacion
ms08-red-metrics
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Svc["pedidos-service /actuator/prometheus"] -->|"scrape cada 15s"| Prom["Prometheus (buckets)"]
  Prom --> Graf["Panel RED: Rate, Errors %, Duration p95/p99"]
```

**Archivo — configuración RED en `application.yml`**

```yaml
spring:
  application:
    name: pedidos-service

management:
  endpoints:
    web:
      exposure:
        # Expone solo health y prometheus evitando filtrar env o heapdump al exterior
        include: health,prometheus
  metrics:
    tags:
      application: ${spring.application.name}
    distribution:
      percentiles-histogram:
        # Emite buckets para calcular p95/p99 de latencia en Prometheus con histogram_quantile
        http.server.requests: true
```

```bash
curl -s http://localhost:8082/actuator/prometheus | grep http_server_requests_seconds_bucket | head -n 3
```

```salida
http_server_requests_seconds_bucket{application="pedidos-service",le="0.1"} 412.0
http_server_requests_seconds_bucket{application="pedidos-service",le="0.5"} 428.0
http_server_requests_seconds_bucket{application="pedidos-service",le="+Inf"} 430.0
```

#### Comprueba que funciona

1. Envía varias peticiones a `pedidos-service` y consulta `/actuator/prometheus`. **Debes ver:** series `http_server_requests_seconds_bucket` etiquetadas con `application="pedidos-service"`.
2. Confirma que `exposure.include` lista solo `health,prometheus` (nunca `*` hacia redes externas).
3. **Si no ves eso:** revisa que agregaste `io.micrometer:micrometer-registry-prometheus` en `build.gradle.kts`.

---

### Tema 4: Métricas de negocio con `MeterRegistry` y cardinalidad acotada · Integración · 30 min

#### Explicación

Además de las métricas técnicas HTTP, necesitas saber cuántos pedidos se crean por zona en `reparto-ms`. Con **`MeterRegistry`** de Micrometer registras contadores de negocio (`reparto.pedidos.creados`) en pocas líneas.

La regla de oro en Prometheus es **acotar siempre la cardinalidad de los tags**: cada combinación única de etiquetas crea una serie temporal en memoria. Si pones `pedidoId`, `email` o un parámetro libre del usuario como tag, generarás millones de series y tumbarás Prometheus por falta de RAM. Por eso normalizamos la zona contra una lista cerrada (`NORTE`, `CENTRO`, `SUR` u `OTRA`).

#### Ejemplos

**Recorrido interactivo — proteger Prometheus acotando los tags de negocio:**

```animacion
ms08-metricas-negocio
```

**Archivo — `pedidos-service/src/main/java/co/reparto/pedidos/MetricasPedidosService.java`**

```java
package co.reparto.pedidos;

import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import java.util.Set;
import org.springframework.stereotype.Service;

@Service
public class MetricasPedidosService {

    // Lista blanca cerrada para impedir explosión de cardinalidad en series de Prometheus
    private static final Set<String> ZONAS_PERMITIDAS = Set.of("NORTE", "CENTRO", "SUR");
    private final MeterRegistry registry;

    public MetricasPedidosService(MeterRegistry registry) {
        this.registry = registry;
    }

    public void registrarPedidoCreado(String zona) {
        // Cualquier valor libre o malicioso colapsa en "OTRA" para proteger la RAM del scraper
        String zonaSegura = ZONAS_PERMITIDAS.contains(zona) ? zona : "OTRA";
        Counter.builder("reparto.pedidos.creados")
                .description("Total de pedidos creados agrupados por zona acotada")
                .tag("zona", zonaSegura)
                .register(registry)
                .increment();
    }
}
```

**Prueba real — `pedidos-service/src/test/java/co/reparto/pedidos/ObservabilidadTest.java`**

```java
package co.reparto.pedidos;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import io.micrometer.core.instrument.MeterRegistry;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class ObservabilidadTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private MeterRegistry registry;

    @Test
    void registraMetricaConCardinalidadAcotadaYExponeActuator() throws Exception {
        mockMvc.perform(post("/pedidos?zona=NORTE")).andExpect(status().isOk());
        // Simula entrada libre no permitida para validar colapso al bucket seguro "OTRA"
        mockMvc.perform(post("/pedidos?zona=ZONA-LIBRE-9999")).andExpect(status().isOk());

        double norte = registry.get("reparto.pedidos.creados").tag("zona", "NORTE").counter().count();
        double otra = registry.get("reparto.pedidos.creados").tag("zona", "OTRA").counter().count();

        assertThat(norte).isEqualTo(1.0);
        assertThat(otra).isEqualTo(1.0);

        // Confirma que la métrica ya es visible en Actuator para scrape de Prometheus
        mockMvc.perform(get("/actuator/metrics/reparto.pedidos.creados"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("reparto.pedidos.creados"));
    }
}
```

```bash
# Prueba en caliente — Terminal 1: arranca pedidos-service real en :8082
./gradlew :pedidos-service:bootRun

# Terminal 2: crea 2 pedidos en vivo (zona válida + zona libre) y consulta la métrica real
curl -s -X POST "http://localhost:8082/pedidos?zona=NORTE"
curl -s -X POST "http://localhost:8082/pedidos?zona=ZONA-LIBRE-9999"
curl -s http://localhost:8082/actuator/metrics/reparto.pedidos.creados
```

```salida
{"zona":"NORTE","estado":"CREADO"}
{"zona":"ZONA-LIBRE-9999","estado":"CREADO"}
{"availableTags":[{"tag":"zona","values":["OTRA","NORTE"]},{"tag":"application","values":["pedidos-service"]}],"description":"Total de pedidos creados agrupados por zona acotada","measurements":[{"statistic":"COUNT","value":2.0}],"name":"reparto.pedidos.creados"}
```

#### Comprueba que funciona

1. Ejecuta `ObservabilidadTest`. **Debes ver:** `ZONA-LIBRE-9999` se agrupa bajo `zona="OTRA"` y `/actuator/metrics/reparto.pedidos.creados` responde `200 OK`.
2. Verifica que nunca pasarías `pedidoId`, `clienteId` ni URLs con IDs dinámicos como tag de Micrometer.
3. **Si no ves eso:** revisa que `management.endpoints.web.exposure.include` contiene `metrics` en tu `application.yml` de pruebas.

---

### Tema 5: Logs JSON estructurados (ECS) y alertas basadas en SLO · Integración · 25 min

#### Explicación

Cuando corren varias réplicas de `pedidos-service`, leer texto plano con `grep` no escala. Spring Boot incluye soporte nativo para **logs estructurados JSON en formato ECS** con una sola propiedad: cada evento sale como un objeto JSON con `@timestamp`, `log.level`, `service.name` y `trace.id` listo para Loki u OpenSearch.

Respecto a alertas de guardia, evita notificar por picos breves de CPU que no impactan al usuario (**fatiga de alertas**). Dispara alertas únicamente por **síntomas de SLO**: cuando la tasa de errores `5xx` supera el `1 %` durante 5 minutos o la latencia **p99** cruza `500 ms`.

#### Ejemplos

**Recorrido interactivo — activar logs ECS y diseñar alertas por SLO:**

```animacion
ms08-logs-slo
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  App["pedidos-service (ECS JSON)"] --> Col["Recolector de logs (Loki)"]
  Prom["Prometheus SLO (5xx > 1% o p99 > 500ms)"] --> Alert["Alerta accionable con trace.id"]
```

**Archivo — activar formato ECS en `application.yml`**

```yaml
logging:
  structured:
    format:
      console: ecs
```

```bash
curl -s -X POST "http://localhost:8082/pedidos?zona=NORTE" >/dev/null
```

```salida
{"@timestamp":"2026-12-13T09:50:01Z","log.level":"INFO","service.name":"pedidos-service","trace.id":"64f1c9a0b3e14d28a91c0e4f7b2a1d88","message":"Pedido 101 creado"}
```

#### Comprueba que funciona

1. Inicia `pedidos-service` con `logging.structured.format.console: ecs`. **Debes ver:** cada línea impresa como JSON válido.
2. Verifica que tus logs nunca imprimen tokens `Bearer`, contraseñas ni datos personales innecesarios.
3. **Si no ves eso:** revisa que la propiedad está exactamente bajo `logging.structured.format.console`.

---

### Tema 6: El error más común: `RestClient.create()` y tags sin límite en métricas · Integración · 20 min

#### Explicación

Dos descuidos frecuentes arruinan la observabilidad justo cuando más la necesitas. El primero es crear clientes HTTP con `RestClient.create(...)` en vez de inyectar `RestClient.Builder`: la petición funciona, pero el `traceparent` desaparece y pierdes la visibilidad entre `pedidos-service` y `conductores-service`.

El segundo error es exponer `management.endpoints.web.exposure.include: "*"` (lo cual publica `/actuator/env` y `/actuator/heapdump` con secretos en memoria) o aceptar valores sin límite como tag en `Counter.builder(...)`, disparando la RAM de Prometheus.

#### Ejemplos

**Recorrido interactivo — blindar Actuator y proteger la cardinalidad con pruebas:**

```animacion
ms08-error-cardinalidad
```

```bash
./gradlew test
```

```salida
> Task :test

ObservabilidadTest > registraMetricaConCardinalidadAcotadaYExponeActuator() PASSED

BUILD SUCCESSFUL in 6s
```

#### Comprueba que funciona

1. Ejecuta `./gradlew test` y confirma `ObservabilidadTest` en verde. **Debes ver:** `BUILD SUCCESSFUL`.
2. Revisa que `include` en Actuator lista explícitamente solo los endpoints necesarios (`health,prometheus` en producción).
3. **Si no ves eso:** revisa tus archivos `application*.yml` buscando cualquier `include: "*"` heredado de desarrollo.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si en `MetricasPedidosService.registrarPedidoCreado(String zona)` reemplazas `zonaSegura` por `zona` directamente sin el filtro `ZONAS_PERMITIDAS` y ejecutas `./gradlew test`, ¿qué pasará con `ObservabilidadTest`?
2. **Comprueba:** `registry.get("reparto.pedidos.creados").tag("zona", "OTRA")` fallará con `MeterNotFoundException` porque se creó una serie libre `zona="ZONA-LIBRE-9999"` sin control; restaura la lista cerrada `ZONAS_PERMITIDAS`.

**Para ir más allá:** consulta la guía oficial de [Spring Boot Observability](https://docs.spring.io/spring-boot/reference/actuator/observability.html) y [Structured Logging](https://docs.spring.io/spring-boot/reference/features/logging.html#features.logging.structured).


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ms8-traza
pregunta: Para seguir UNA petición que cruza varios servicios en los logs, ¿qué se propaga?
opciones:
- La contraseña
- [x] Un identificador de traza (trace-id) que viaja en cada llamada
- El nombre del servidor
- La versión de Java
pista: Un id común en todos los logs de esa petición.
paso: Cada servicio loguea por su lado.
paso: El trace-id compartido permite reconstruir el recorrido completo.
```

```practica
id: ms8-tres
pregunta: Las tres señales de la observabilidad son...
opciones:
- CPU, RAM, disco
- [x] Logs, métricas y trazas
- GET, POST, DELETE
- Dev, test, prod
pista: Qué pasó, cuánto, y el recorrido.
paso: Logs cuentan eventos; métricas agregan números.
paso: Las trazas muestran el recorrido de una petición entre servicios.
```
