# Módulo 8: Observabilidad distribuida: métricas, trazas y logs

**Objetivo:** diagnosticar latencias y fallos a través de múltiples microservicios de `aurora-spring-ms` combinando los tres pilares: trazas distribuidas OpenTelemetry (`traceparent` W3C), métricas RED con Micrometer/Prometheus y logs JSON correlacionados con alertas basadas en SLO.

## Aprende construyendo

### Tema 1: Trazas distribuidas con Micrometer Tracing y OpenTelemetry (traceparent W3C) · Integración · 50 min

#### Explicación

En un monolito basta leer un archivo de logs; en microservicios una sola compra cruza `gateway-service`, `pedidos-service`, `catalogo-service` y PostgreSQL. Sin trazas distribuidas, cada equipo ve su servicio en «50 ms» mientras el cliente sufre 2,8 segundos de espera entre saltos.

**OpenTelemetry** junto con **Micrometer Tracing** resuelve esto asignando un único **`traceId`** a toda la petición y un **`spanId`** a cada operación interna. Spring Boot propaga este contexto automáticamente mediante la cabecera estándar W3C **`traceparent`** siempre que construyas tus clientes HTTP con `RestClient.Builder` inyectado.

#### Ejemplos

**Qué vas a lograr visualmente en este módulo:**

![Evidencia de observabilidad distribuida: traceparent W3C, logs JSON correlacionados y buckets Prometheus](./figures/ms08-observabilidad-red-otel.png)

**Recorrido interactivo — del error típico con `RestClient.create()` a trazas correlacionadas:**

```animacion
ms08-tracing
```

**Entiende cada pieza antes de programar (por qué existe y qué se rompe si falta):**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `RestClient.Builder` inyectado por Spring | Incluye el interceptor que añade la cabecera W3C `traceparent` | `RestClient.create()` genera un `traceId` nuevo y rompe la cadena |
| `%X{traceId:-},%X{spanId:-}` en logs | Permite saltar de una línea de error al grafo completo de la traza | Los logs de cada servicio quedan aislados sin correlación |
| `sampling.probability` por entorno | 100 % (`1.0`) en local/dev; muestreo controlado en producción | Guardar 100 % de trazas a 50.000 req/s dispara el coste de disco |

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  GW["gateway (traceId=64f1c, span=1)"] -->|"header: traceparent"| Ped["pedidos (traceId=64f1c, span=2)"]
  Ped -->|"header: traceparent"| Cat["catalogo (traceId=64f1c, span=3)"]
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
cat ~/labs/spring-microservices/aurora-spring-ms/pedidos-service/src/main/resources/application-observabilidad.yml
```

```salida
INFO [pedidos-service,64f1c9a0b3e14d28a91c0e4f7b2a1d88,9a2b1c4d5e6f7a8b] Consultando CAF-001
INFO [catalogo-service,64f1c9a0b3e14d28a91c0e4f7b2a1d88,4d5e6f7a8b9c0d1e] Producto encontrado en 14ms
```

#### Comprueba que funciona

1. Arranca `pedidos-service` y `catalogo-service` con el perfil `observabilidad` y ejecuta `GET http://localhost:8082/api/v1/pedidos/101`. **Debes ver:** exactamente el mismo `traceId` en los logs de ambos servicios.
2. Verifica que el `spanId` cambia en cada servicio porque representa el tramo local dentro de la misma traza.
3. **Si no ves eso:** confirma que tu cliente HTTP usa `RestClient.Builder` inyectado y que agregaste `micrometer-tracing-bridge-otel`.

---

### Tema 2: Métricas RED con Micrometer y Prometheus (/actuator/prometheus) · Integración · 45 min

#### Explicación

Un promedio de latencia de «85 ms» puede ocultar que 1 de cada 100 clientes espera más de 4 segundos en el checkout. Para medir la salud real de un microservicio usamos el **método RED**: **R**ate (peticiones por segundo), **E**rrors (tasa de respuestas `5xx`) y **D**uration (percentiles **p95** y **p99**).

Añadiendo `micrometer-registry-prometheus` y habilitando `percentiles-histogram`, Spring Boot expone los *buckets* de latencia en `/actuator/prometheus` para que Prometheus calcule percentiles reales con `histogram_quantile`.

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

**Archivo — configuración de métricas RED en `application.yml`**

```yaml
management:
  endpoints:
    web:
      exposure:
        include: health,prometheus
  metrics:
    tags:
      application: ${spring.application.name}
    distribution:
      percentiles-histogram:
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

1. Consulta `http://localhost:8082/actuator/prometheus` después de enviar 5 peticiones HTTP. **Debes ver:** series `http_server_requests_seconds_bucket` etiquetadas con `application="pedidos-service"`.
2. Confirma que no expones `env`, `heapdump` ni `beans` en `/actuator` hacia internet.
3. **Si no ves eso:** revisa que incluiste la dependencia `io.micrometer:micrometer-registry-prometheus` en `build.gradle.kts`.

---

### Tema 3: Logs JSON estructurados y alertas basadas en SLO sin fatiga · Integración · 45 min

#### Explicación

Los logs en texto libre son difíciles de filtrar cuando corren diez réplicas en paralelo. Spring Boot soporta **logging estructurado en JSON (formato ECS)** de forma nativa con una sola propiedad, entregando campos indexables (`service.name`, `trace.id`, `log.level`) listos para Loki o OpenSearch.

Para alertas nocturnas evita despertar al equipo por picos breves de CPU que no afectan a nadie (**fatiga de alertas**). Dispara avisos únicamente ante **síntomas de SLO**: cuando la tasa de errores `5xx` supera el presupuesto (por ejemplo `> 1 %` durante 5 minutos) o el percentil **p99** cruza tu umbral de latencia.

#### Ejemplos

**Recorrido interactivo — de alertas ruidosas por CPU a logs ECS y SLO reales:**

```animacion
ms08-logs-slo
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  App["pedidos-service (ECS JSON)"] --> Col["Recolector de logs (Loki)"]
  Prom["Prometheus SLO (5xx > 1% o p99 > 500ms)"] --> Alert["Alerta accionable con trace.id"]
```

**Archivo — activar logs ECS JSON en `application.yml`**

```yaml
logging:
  structured:
    format:
      console: ecs
```

```bash
curl -s http://localhost:8082/api/v1/pedidos/101 >/dev/null
```

```salida
{"@timestamp":"2026-12-13T05:00:01Z","log.level":"INFO","service.name":"pedidos-service","trace.id":"64f1c9a0b3e14d28a91c0e4f7b2a1d88","message":"Pedido 101 consultado"}
```

#### Comprueba que funciona

1. Inicia `pedidos-service` con `logging.structured.format.console: ecs`. **Debes ver:** cada línea de consola como un objeto JSON válido con `service.name` y `trace.id`.
2. Verifica que ningún log imprime cabeceras `Authorization`, contraseñas ni datos sensibles del cliente.
3. **Si no ves eso:** revisa la indentación YAML bajo `logging.structured.format.console`.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si reemplazas `builder.baseUrl(...)` por `RestClient.create("http://localhost:8081")` en `pedidos-service`, ¿seguirán compartiendo el mismo `traceId` los logs de `pedidos-service` y `catalogo-service`?
2. **Comprueba:** haz el cambio, lanza una petición y observa cómo aparecen dos `trace.id` distintos; luego vuelve a `RestClient.Builder` inyectado para restaurar la traza unificada.
