# Módulo 8: Observabilidad distribuida: métricas, trazas y logs

**Objetivo:** saber qué pasa dentro de `reparto-ms` sin adivinar: seguir una petición por `gateway`, `pedidos-service` y `conductores-service` con trazas, medir errores y tiempos con Prometheus, contar datos del negocio, escribir logs JSON y disparar una alerta.

**Para practicar:** el proyecto `reparto-ms` como quedó en el capítulo 7, con Docker encendido, `curl` y `python3`. Cada servicio corre en su propia terminal; al cambiar su código lo detienes con Ctrl+C y lo vuelves a arrancar.

**Vienes de:** [Módulo 7: Seguridad en microservicios: JWT, JWKS, BOLA y mTLS](/curso/spring-microservices/7).

**Sigues con:** [Módulo 9: Patrón Transactional Outbox y Debezium CDC](/curso/spring-microservices/9).

## Aprende construyendo

### Tema 1: Dónde estamos · Integración · 20 min

#### Explicación

En un solo programa basta abrir un archivo de registro (*log*) para seguir una petición. En `reparto-ms`, asignar un conductor pasa por `gateway`, `pedidos-service` y `conductores-service`, cada uno en su terminal y con su propio registro.

La **observabilidad** es poder contestar qué está pasando mirando lo que el sistema emite. Usa tres señales: **trazas** (el recorrido de una petición y cuánto tardó cada paso), **métricas** (números sumados en el tiempo) y **logs** (el detalle de cada hecho).

```mermaid
flowchart LR
    cli["curl"] --> gw["gateway :8080"]
    gw --> ped["pedidos-service :8081"]
    ped --> con["conductores-service :8082"]
    gw -.-> jae["Jaeger :16686 (nuevo)"]
    ped -.-> jae
    con -.-> jae
    pro["Prometheus :9090 (nuevo)"] -.->|"lee métricas"| ped
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class jae,pro nuevo
```

#### Ejemplos

```animacion
ms08-donde-estamos
```

**Ejemplo 1 · Volver a conectar la puerta de entrada**

En el capítulo 6 `pedidos-service` dejó de registrarse en Eureka, así que el `gateway` ya no lo encuentra. En `pedidos-service/build.gradle.kts` agrega:

```kotlin
implementation("org.springframework.cloud:spring-cloud-starter-netflix-eureka-client")
```

Al final de su `application.yml`:

```yaml
eureka:
  client:
    service-url:
      defaultZone: http://localhost:8761/eureka
```

Además, la ruta `/movil` del `gateway` no envía el token que los servicios exigen desde el capítulo 7. Reemplaza el controlador:

`gateway/src/main/java/co/reparto/gateway/movil/MovilController.java`

```java
package co.reparto.gateway.movil;

import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/movil")
public class MovilController {

    record Pedido(long id, String estado, Long conductorId) {
    }

    record Conductor(String nombre) {
    }

    record PedidoMovil(long pedido, String estado, String conductor) {
    }

    private final WebClient pedidos;
    private final WebClient conductores;

    public MovilController(WebClient.Builder builder) {
        this.pedidos = builder.baseUrl("http://pedidos-service").build();
        this.conductores = builder.baseUrl("http://conductores-service").build();
    }

    @GetMapping("/pedidos/{id}")
    public Mono<PedidoMovil> pedido(@PathVariable long id,
            @RequestHeader(HttpHeaders.AUTHORIZATION) String token) {
        return pedidos.get().uri("/pedidos/{id}", id).header(HttpHeaders.AUTHORIZATION, token).retrieve().bodyToMono(Pedido.class)
                .flatMap(pedido -> pedido.conductorId() == null
                        ? Mono.just(new PedidoMovil(pedido.id(), pedido.estado(), null))
                        : conductores.get().uri("/conductores/{id}", pedido.conductorId())
                                .header(HttpHeaders.AUTHORIZATION, token).retrieve()
                                .bodyToMono(Conductor.class)
                                .map(conductor -> new PedidoMovil(pedido.id(), pedido.estado(), conductor.nombre())));
    }
}
```

**Ejemplo 2 · Una petición, tres registros sueltos**

Arranca todo, en este orden, y espera a que cada uno diga `Started`:

```bash
docker compose up -d
./gradlew :auth-service:bootRun          # terminal 1
./gradlew :eureka-server:bootRun         # terminal 2
./gradlew :conductores-service:bootRun   # terminal 3
./gradlew :pedidos-service:bootRun       # terminal 4
./gradlew :gateway:bootRun               # terminal 5
```

En otra terminal pide el token (dura 5 minutos; si recibes 401, repite el bloque):

```bash
token() {
  curl -s -u "$1:clave-$1" -d grant_type=client_credentials -d "scope=$2" localhost:9000/oauth2/token |
    python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])'
}
ANA=$(token ana 'pedidos:read pedidos:write')
```

Registra un conductor, crea un pedido, asígnalo y consúltalo desde la ruta móvil. Espera medio minuto tras arrancar para que Eureka conozca a todos. Los ids de estas salidas son los de bases vacías: para empezar así, ejecuta antes `docker compose down -v` (borra los datos de práctica).

```bash
curl -s -X POST localhost:8082/conductores -H 'Content-Type: application/json' -H "Authorization: Bearer $ANA" -d '{"nombre":"Carlos Ruiz","placa":"ABC123"}'
```

```salida
$ curl -s -X POST localhost:8080/api/pedidos -H "Authorization: Bearer $ANA" -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","conductorId":null,"conductor":null}

$ curl -s -X PUT localhost:8080/api/pedidos/1/conductor/1 -H "Authorization: Bearer $ANA"
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1,"conductor":"Carlos Ruiz"}

$ curl -s localhost:8080/movil/pedidos/1 -H "Authorization: Bearer $ANA"
{"pedido":1,"estado":"ASIGNADO","conductor":"Carlos Ruiz"}
```

Ahora busca la asignación en las terminales. Estas son las líneas, recortadas y ordenadas por hora:

```salida
$ # líneas de las terminales del gateway, pedidos-service y conductores-service
22:04:46.673 INFO [gateway] POST /pedidos -> 201 en 614 ms
22:04:47.050 INFO [pedidos-service] Consultando el conductor 1
22:04:47.060 INFO [conductores-service] Conductor 1 consultado en la instancia del puerto 8082
22:04:47.092 INFO [pedidos-service] Pedido 1 asignado a Carlos Ruiz
22:04:47.104 INFO [gateway] PUT /pedidos/1/conductor/1 -> 200 en 306 ms
```

Nada dice qué líneas son de la misma petición. Con mil peticiones a la vez, sería imposible emparejarlas.

#### Comprueba que funciona

1. Ejecuta los tres `curl`. Debes ver: el pedido creado, luego `ASIGNADO` y la respuesta corta de `/movil`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el `gateway` responde 503, todavía no conoce al servicio: espera 30 segundos. Si responde 429, el límite de peticiones del capítulo 2 está actuando: espera unos segundos.

### Tema 2: Trazas distribuidas con Micrometer Tracing y `traceparent` W3C · Integración · 40 min

#### Explicación

**Qué es:** una **traza** es el recorrido completo de una petición. Cada paso dentro de ella (recibir, llamar a otro servicio) es un **span**, con su duración. Todos comparten un mismo identificador, el `traceId`.

Para que ese identificador pase de un servicio a otro, quien llama agrega la cabecera HTTP `traceparent`, un estándar del W3C (el consorcio de la web). **Micrometer Tracing** la pone y la lee por ti; **OpenTelemetry** envía los spans a **Jaeger**, que los guarda y los muestra.

#### Ejemplos

```animacion
ms08-tracing
```

**Ejemplo 1 · Encender las trazas**

En los `build.gradle.kts` de `gateway`, `pedidos-service` y `conductores-service` agrega:

```kotlin
implementation("org.springframework.boot:spring-boot-starter-opentelemetry")
```

En el `application.yml` de los tres, dentro de `management:` (créala si no está):

```yaml
management:
  observations:
    enable:
      spring.security: false   # sin esto, cada petición trae 5 spans internos de seguridad
  tracing:
    sampling:
      probability: 1.0
  opentelemetry:
    tracing:
      export:
        otlp:
          endpoint: http://localhost:4318/v1/traces
  otlp:
    metrics:
      export:
        enabled: false
```

`probability: 1.0` guarda todas las peticiones; en producción se guarda una fracción, por ejemplo `0.1`. El bloque `otlp.metrics` apaga un envío de métricas que aquí no vas a usar.

En `compose.yaml`, dentro de `services:`:

```yaml
  jaeger:
    image: 'jaegertracing/jaeger:2.11.0'
    ports:
      - '16686:16686'   # interfaz web y API de consulta
      - '4318:4318'     # aquí envían las trazas los servicios (OTLP)
```

Para ver las trazas en la terminal, guarda este archivo en la raíz de `reparto-ms` (también puedes abrir `http://localhost:16686` en el navegador):

`trazas.py`

```python
import json, sys, urllib.request

# Pregunta a Jaeger por las últimas trazas del gateway y las pinta como árbol
url = "http://localhost:16686/api/traces?service=gateway&limit=20"
trazas = json.load(urllib.request.urlopen(url))["data"]

for t in sorted(trazas, key=lambda t: min(s["startTime"] for s in t["spans"])):
    spans = {s["spanID"]: s for s in t["spans"]}
    hijos = {}
    for s in sorted(t["spans"], key=lambda s: s["startTime"]):
        padre = next((r["spanID"] for r in s["references"] if r["spanID"] in spans), None)
        hijos.setdefault(padre, []).append(s)

    def pintar(s, nivel):
        servicio = t["processes"][s["processID"]]["serviceName"]
        print("  " * nivel + f"{servicio}: {s['operationName']} ({s['duration'] / 1000:.0f} ms)")
        for h in hijos.get(s["spanID"], []):
            pintar(h, nivel + 1)

    for raiz in hijos.get(None, []):
        # Solo las trazas que empiezan con una petición entrante (fuera Redis y Eureka)
        entrante = {"key": "span.kind", "type": "string", "value": "server"} in raiz["tags"]
        if entrante and "/actuator" not in raiz["operationName"]:
            print("traza", t["traceID"])
            pintar(raiz, 1)
```

Ejecuta `docker compose up -d`, reinicia los tres servicios, repite las peticiones y agrega la consulta `localhost:8080/api/pedidos/1`.

**Ejemplo 2 · La traza se corta**

La asignación sale completa, pero la consulta del pedido no llega hasta `conductores-service`:

```salida
$ python3 trazas.py
traza 5c002b10f5247450272580d790e26638
  gateway: http put (357 ms)
    gateway: evalsha (1 ms)
    gateway: HTTP PUT (349 ms)
      pedidos-service: http put /pedidos/{id}/conductor/{conductorId} (343 ms)
        pedidos-service: http get (49 ms)
          conductores-service: http get /conductores/{id} (36 ms)
traza b06867e1689044055207ef77ce16643b
  gateway: http get (41 ms)
    gateway: evalsha (1 ms)
    gateway: HTTP GET (35 ms)
      pedidos-service: http get /pedidos/{id} (29 ms)
```

En la terminal de `conductores-service`, la segunda consulta tiene otro `traceId` (el número entre corchetes):

```salida
$ grep 'consultado en la instancia' # en la terminal de conductores-service
INFO [conductores-service] [b0f3568dd2007bb2e79521efd23feced-967f88f083fc4134] Conductor 1 consultado en la instancia del puerto 8082
INFO [conductores-service] [04230c6cdc99399d792d624ba61ee850-45f81ad459f44d95] Conductor 1 consultado en la instancia del puerto 8082
```

Es el mismo problema del token en el capítulo 7: el método `nombre` llama desde **otro hilo**, y la traza vive en el hilo original.

**Ejemplo 3 · Llevar la traza al otro hilo**

En `ConductoresRemotos.java`, cambia el método `nombre`:

```java
    @TimeLimiter(name = "conductores")
    @CircuitBreaker(name = "conductores", fallbackMethod = "nombreNoDisponible")
    public CompletableFuture<String> nombre(long id) {
        // El token y la traza viven en el hilo de la petición; hay que pasarlos al hilo nuevo
        Executor conTraza = ContextSnapshotFactory.builder().build().captureAll()
                .wrapExecutor(ForkJoinPool.commonPool());
        return CompletableFuture.supplyAsync(() -> conductores.buscar(id).nombre(),
                new DelegatingSecurityContextExecutor(conTraza));
    }
```

Agrega los imports `io.micrometer.context.ContextSnapshotFactory` y `java.util.concurrent.Executor`. `captureAll()` toma una foto de lo que hay en el hilo actual y `wrapExecutor` la coloca en el hilo nuevo. Reinicia y consulta otra vez:

```salida
$ python3 trazas.py
traza dfaa4932dc1a765dfcec9f70e920e596
  gateway: http get (47 ms)
    gateway: evalsha (1 ms)
    gateway: HTTP GET (38 ms)
      pedidos-service: http get /pedidos/{id} (31 ms)
        pedidos-service: http get (12 ms)
          conductores-service: http get /conductores/{id} (7 ms)
```

Las duraciones indican dónde se va el tiempo: cada línea incluye a las que tiene debajo.

#### Comprueba que funciona

1. Consulta un pedido asignado y ejecuta `python3 trazas.py`. Debes ver: una traza que empieza en `gateway` y termina en `conductores-service: http get /conductores/{id}`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Trazas distribuidas con Micrometer Tracing y `traceparent` W3C», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `trazas.py` no imprime nada, espera 10 segundos: los spans se envían en grupos. Si dice `Connection refused`, falta el contenedor de Jaeger.

### Tema 3: Métricas RED con Micrometer y Prometheus (`/actuator/prometheus`) · Integración · 40 min

#### Explicación

**Qué es:** una **métrica** es un número que se acumula, como el cuentakilómetros. El método **RED** vigila tres en cada servicio: *Rate* (cuántas peticiones), *Errors* (cuántas fallan) y *Duration* (cuánto tardan).

**Micrometer** cuenta dentro del servicio y publica el resultado en `/actuator/prometheus`. **Prometheus** visita esa dirección cada pocos segundos y guarda la historia. Las preguntas se hacen en su lenguaje, **PromQL**.

Para los tiempos se usa el **p95**: el 95 % de las peticiones tardó eso o menos. Un promedio esconde a los pocos usuarios que esperan mucho.

#### Ejemplos

```animacion
ms08-red-metrics
```

**Ejemplo 1 · Publicar las métricas**

En los tres `build.gradle.kts`:

```kotlin
runtimeOnly("io.micrometer:micrometer-registry-prometheus")
```

En los tres `application.yml`, dentro de `management:`, agrega `metrics` y expón `prometheus` (deja las demás entradas de `include` que ya tengas):

```yaml
management:
  metrics:
    distribution:
      percentiles-histogram:
        http.server.requests: true   # publica los "cubos" con los que se calcula el p95
  endpoints:
    web:
      exposure:
        include: health,circuitbreakers,circuitbreakerevents,retries,retryevents,prometheus
```

En `PedidosSecurityConfig` y `ConductoresSecurityConfig`, permite que Prometheus lea sin token. En producción protege esa ruta por red, porque revela cómo se usa el sistema.

```java
.requestMatchers("/actuator/health/**", "/actuator/prometheus").permitAll()
```

**Ejemplo 2 · Prometheus**

Crea `prometheus.yml` en la raíz. Por ahora sin las dos líneas de `rule_files`, que llegan en el tema 5:

```yaml
global:
  scrape_interval: 5s      # cada cuánto pide las métricas (en producción, 15-60 s)
  evaluation_interval: 5s

scrape_configs:
  - job_name: gateway
    metrics_path: /actuator/prometheus
    static_configs:
      - targets: ['host.docker.internal:8080']
  - job_name: pedidos-service
    metrics_path: /actuator/prometheus
    static_configs:
      - targets: ['host.docker.internal:8081']
  - job_name: conductores-service
    metrics_path: /actuator/prometheus
    static_configs:
      - targets: ['host.docker.internal:8082']
```

En `compose.yaml`, dentro de `services:`:

```yaml
  prometheus:
    image: 'prom/prometheus:v3.17.0'
    volumes:
      - './prometheus.yml:/etc/prometheus/prometheus.yml:ro'
    extra_hosts:
      - 'host.docker.internal:host-gateway'   # para que el contenedor alcance tus servicios
    ports:
      - '9090:9090'
```

Ejecuta `docker compose up -d`, reinicia los tres servicios y genera tráfico: 200 consultas y una a un pedido que no existe.

```bash
for i in $(seq 1 200); do curl -s -o /dev/null -H "Authorization: Bearer $ANA" localhost:8081/pedidos/1; done
curl -s -o /dev/null -H "Authorization: Bearer $ANA" localhost:8081/pedidos/999
```

```salida
$ curl -s localhost:8081/actuator/prometheus | grep '^http_server_requests_seconds_count' | grep pedidos
http_server_requests_seconds_count{error="none",exception="none",method="GET",outcome="CLIENT_ERROR",status="404",uri="/pedidos/{id}"} 1
http_server_requests_seconds_count{error="none",exception="none",method="GET",outcome="SUCCESS",status="200",uri="/pedidos/{id}"} 201
http_server_requests_seconds_count{error="none",exception="none",method="POST",outcome="SUCCESS",status="201",uri="/pedidos"} 1
http_server_requests_seconds_count{error="none",exception="none",method="PUT",outcome="SUCCESS",status="200",uri="/pedidos/{id}/conductor/{conductorId}"} 1
```

Mira la etiqueta `uri`: dice `/pedidos/{id}`, no `/pedidos/999`. Así mil pedidos distintos no crean mil métricas.

**Ejemplo 3 · Preguntarle a Prometheus**

Espera 15 segundos. La respuesta llega en JSON; aquí aparece cada serie con su valor:

```salida
$ curl -s localhost:9090/api/v1/query --data-urlencode 'query=up'
{'instance': 'host.docker.internal:8081', 'job': 'pedidos-service'} 1.0
{'instance': 'host.docker.internal:8082', 'job': 'conductores-service'} 1.0
{'instance': 'host.docker.internal:8080', 'job': 'gateway'} 1.0

$ curl -s localhost:9090/api/v1/query --data-urlencode 'query=sum by (job, uri, status) (increase(http_server_requests_seconds_count{job="pedidos-service", uri=~"/pedidos.*"}[5m]))'
{'job': 'pedidos-service', 'status': '201', 'uri': '/pedidos'} 0.0
{'job': 'pedidos-service', 'status': '200', 'uri': '/pedidos/{id}/conductor/{conductorId}'} 0.0
{'job': 'pedidos-service', 'status': '200', 'uri': '/pedidos/{id}'} 202.42
{'job': 'pedidos-service', 'status': '404', 'uri': '/pedidos/{id}'} 0.0

$ curl -s localhost:9090/api/v1/query --data-urlencode 'query=histogram_quantile(0.95, sum by (le, uri) (rate(http_server_requests_seconds_bucket{job="pedidos-service", uri="/pedidos/{id}"}[5m])))'
{'uri': '/pedidos/{id}'} 0.0216
```

`up 1` significa que Prometheus alcanza al servicio. El p95 está en segundos: unos 22 milisegundos. `increase` calcula cuánto creció un contador, por eso da decimales, y muestra `0.0` en las series que nacieron con su único valor.

#### Comprueba que funciona

1. Abre `curl -s localhost:8081/actuator/prometheus | grep http_server`. Debes ver: líneas con `uri`, `status` y un número.
2. Pregunta `up`. Debes ver: tres series con valor `1`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Métricas RED con Micrometer y Prometheus (`/actuator/prometheus`)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `up` vale 0, Prometheus no llega a tu equipo: revisa `extra_hosts` y que el cortafuegos permita Docker. Si la ruta responde 401, falta el `permitAll`.

### Tema 4: Métricas de negocio con `MeterRegistry` y cardinalidad acotada · Integración · 30 min

#### Explicación

Las métricas técnicas dicen que todo responde. No dicen si se están creando pedidos. Para eso cuentas tú, con `MeterRegistry`, el objeto de Micrometer donde viven los contadores.

Una **etiqueta** divide el contador en grupos, y cada combinación de valores es una **serie** que ocupa memoria. La **cardinalidad** es cuántas series hay. Una etiqueta sirve si sus valores son pocos y los decides tú, como el tipo de vía; nunca si los escribe el usuario.

#### Ejemplos

```animacion
ms08-metricas-negocio
```

**Ejemplo 1 · Contar pedidos por tipo de vía**

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidosMetricas.java`

```java
package co.reparto.pedidos.pedido;

import co.reparto.pedidos.evento.PedidoCreado;
import io.micrometer.core.instrument.MeterRegistry;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

/** Métricas de negocio: cuántos pedidos se crean y por qué tipo de vía. */
@Component
public class PedidosMetricas {

    private final MeterRegistry registro;

    public PedidosMetricas(MeterRegistry registro) {
        this.registro = registro;
    }

    // Solo cuenta si la transacción se confirmó: un pedido que se revierte no existe
    @TransactionalEventListener
    public void alCrear(PedidoCreado evento) {
        registro.counter("reparto.pedidos.creados", "via", via(evento.direccion())).increment();
    }

    // La etiqueta solo puede tomar cuatro valores, escriba lo que escriba el cliente
    static String via(String direccion) {
        String d = direccion.strip().toLowerCase();
        if (d.startsWith("calle") || d.startsWith("cll")) return "calle";
        if (d.startsWith("carrera") || d.startsWith("cra")) return "carrera";
        if (d.startsWith("avenida") || d.startsWith("av")) return "avenida";
        return "otra";
    }
}
```

`@TransactionalEventListener` escucha el evento `PedidoCreado` del capítulo 3, sin tocar `PedidoService`. Reinicia `pedidos-service` y crea seis pedidos (en una base recién creada o no, el contador empieza en cero al arrancar):

```salida
$ for d in 'Calle 80 # 15-20' 'Cra 7 # 45-10' 'Carrera 15 # 93-41' 'Av. Boyacá # 12-30' 'Transversal 23 # 5-11' 'Calle 13 # 68-25'; do
  curl -s -o /dev/null -w "%{http_code} $d\n" -X POST localhost:8081/pedidos -H "Authorization: Bearer $ANA" -H 'Content-Type: application/json' -d "{\"cliente\":\"Ana Gómez\",\"direccion\":\"$d\",\"valor\":18000}"
done
201 Calle 80 # 15-20
201 Cra 7 # 45-10
201 Carrera 15 # 93-41
201 Av. Boyacá # 12-30
201 Transversal 23 # 5-11
201 Calle 13 # 68-25

$ curl -s localhost:8081/actuator/prometheus | grep reparto_pedidos
# HELP reparto_pedidos_creados_total  
# TYPE reparto_pedidos_creados_total counter
reparto_pedidos_creados_total{via="avenida"} 1.0
reparto_pedidos_creados_total{via="calle"} 2.0
reparto_pedidos_creados_total{via="carrera"} 2.0
reparto_pedidos_creados_total{via="otra"} 1.0
```

Micrometer cambia los puntos por guiones bajos y agrega `_total`. «Transversal» no está en la lista y cae en `otra`.

#### Comprueba que funciona

1. Crea pedidos con direcciones distintas y filtra `reparto_pedidos`. Debes ver: como máximo cuatro series.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Métricas de negocio con `MeterRegistry` y cardinalidad acotada», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si no aparece la métrica, todavía no se creó ningún pedido desde que arrancó, o `PedidosMetricas` no está dentro de `co.reparto.pedidos`.

### Tema 5: Logs JSON estructurados (ECS) y alertas basadas en SLO · Integración · 40 min

#### Explicación

Un log de texto se lee bien, pero cuesta buscar en él. Un **log estructurado** es un objeto JSON con campos fijos; **ECS** (*Elastic Common Schema*) es un convenio de nombres para esos campos. Spring Boot lo trae incluido.

Un **SLO** es un objetivo de calidad, por ejemplo «el 99,9 % de las peticiones no falla». El 0,1 % restante es tu **presupuesto de error**. Alertas cuando lo gastas demasiado rápido, no por cada error suelto.

#### Ejemplos

```animacion
ms08-logs-slo
```

**Ejemplo 1 · Logs en JSON**

En los tres `application.yml`, al inicio:

```yaml
logging:
  structured:
    format:
      console: ecs   # cada línea de log pasa a ser un objeto JSON
    ecs:
      service:
        version: '1.0.0'
```

Reinicia, asigna un conductor y mira la línea de `pedidos-service`, aquí con formato para leerla:

```salida
$ grep 'asignado a' # en la terminal de pedidos-service, formateado con python3 -m json.tool
{
    "@timestamp": "2026-12-25T03:14:53.485645492Z",
    "log": {
        "level": "INFO",
        "logger": "co.reparto.pedidos.pedido.PedidoService"
    },
    "process": {
        "pid": 13533,
        "thread": {
            "name": "http-nio-8081-exec-1"
        }
    },
    "service": {
        "name": "pedidos-service",
        "version": "1.0.0"
    },
    "message": "Pedido 1 asignado a Carlos Ruiz",
    "traceId": "d41c17ba6b3b382df6894c63618d19eb",
    "spanId": "f125e73fcf9f4fca",
    "ecs": {
        "version": "8.11"
    }
}
```

El `traceId` es el mismo de la traza de Jaeger: desde un error saltas a todo su recorrido.

**Ejemplo 2 · La regla de alerta**

Quemar el presupuesto 14,4 veces más rápido de lo permitido lo agota en unos dos días. Ese factor, tomado de la práctica de SRE de Google, da un límite de 1,44 % de errores. Crea `alertas.yml` en la raíz:

`alertas.yml`

```yaml
groups:
  - name: reparto-slo
    rules:
      # SLO: el 99,9 % de las peticiones a pedidos no fallan por culpa del servidor.
      # Quemar el presupuesto 14,4 veces más rápido = más del 1,44 % de errores.
      - alert: PedidosQuemaPresupuesto
        expr: |
          sum(rate(http_server_requests_seconds_count{job="pedidos-service", uri=~"/pedidos.*", status=~"5.."}[1m]))
          /
          sum(rate(http_server_requests_seconds_count{job="pedidos-service", uri=~"/pedidos.*"}[1m]))
          > (14.4 * 0.001)
        for: 30s        # tiene que seguir así 30 s; un pico suelto no despierta a nadie
        labels:
          severity: page
        annotations:
          summary: "pedidos-service está fallando {{ $value | humanizePercentage }} de las peticiones"
```

La ventana de un minuto y la espera de 30 segundos son para verlo ahora; en producción se usan ventanas de una hora y de cinco minutos a la vez.

Agrega a `prometheus.yml`, antes de `scrape_configs:`:

```yaml
rule_files:
  - /etc/prometheus/alertas.yml
```

Y en el servicio `prometheus` de `compose.yaml`, dentro de `volumes:`:

```yaml
      - './alertas.yml:/etc/prometheus/alertas.yml:ro'
```

Ejecuta `docker compose up -d --force-recreate prometheus`.

**Ejemplo 3 · Provocar la alerta**

Detén `conductores-service` con Ctrl+C y genera asignaciones y consultas durante minuto y medio:

```salida
$ for i in $(seq 1 45); do
  curl -s -o /dev/null -w "%{http_code}\n" -X PUT localhost:8081/pedidos/1/conductor/1 -H "Authorization: Bearer $ANA"
  curl -s -o /dev/null -w "%{http_code}\n" localhost:8081/pedidos/1 -H "Authorization: Bearer $ANA"
  sleep 2
done | sort | uniq -c
     45 200
     45 503
```

La mitad falla: asignar sin conductores responde 503. La otra mitad responde 200, porque consultar usa el `fallback`:

```salida
$ curl -s localhost:8081/pedidos/1 -H "Authorization: Bearer $ANA"
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1,"conductor":"(no disponible)"}
```

```salida
$ curl -s localhost:9090/api/v1/alerts
firing PedidosQuemaPresupuesto - pedidos-service está fallando 50% de las peticiones
```

La respuesta real es JSON; arriba van su estado, nombre y resumen. El log explica la causa, con su `traceId` (se quitó el bloque `process`):

```salida
$ grep -m1 'nombre del conductor' # en la terminal de pedidos-service
{"@timestamp":"2026-12-25T03:18:34.698500287Z","log":{"level":"WARN","logger":"co.reparto.pedidos.conductor.ConductoresRemotos"},"service":{"name":"pedidos-service","version":"1.0.0"},"message":"Fallback: nombre del conductor 1 no disponible: io.github.resilience4j.circuitbreaker.CallNotPermittedException: CircuitBreaker 'conductores' is OPEN and does not permit further calls","traceId":"bfcb7543f283e36f6272c6cf2387e373","spanId":"ea0e927fbe609647","ecs":{"version":"8.11"}}
```

Arranca de nuevo `conductores-service`: la consulta vuelve a traer `Carlos Ruiz` cuando el circuito se cierra.

#### Comprueba que funciona

1. Con `conductores-service` detenido, repite el `for` y consulta `localhost:9090/alerts` en el navegador. Debes ver: `PedidosQuemaPresupuesto` en `PENDING` y después en `FIRING`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Logs JSON estructurados (ECS) y alertas basadas en SLO», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si la alerta no existe, Prometheus no cargó la regla: mira `docker compose logs prometheus`. Si no llega a `FIRING`, el tráfico paró antes de los 30 segundos. Si consultar responde 500, el `fallbackMethod` de `nombre` debe estar en `@CircuitBreaker`.

### Tema 6: El error más común: `RestClient.create()` y tags sin límite en métricas · Integración · 30 min

#### Explicación

Spring mide y rastrea los clientes HTTP que **él** arma. Si creas uno a mano con `RestClient.create()` o `WebClient.builder()`, funciona, pero no envía `traceparent`: la traza se corta sin ningún error.

El segundo error es poner en una etiqueta un dato libre, como el nombre del cliente. Cada persona nueva crea una serie que Prometheus guarda, hasta quedarse sin memoria.

#### Ejemplos

```animacion
ms08-error-cardinalidad
```

**Ejemplo 1 · Un cliente hecho a mano**

Cambia por un momento el método `buscar` de `ConductoresRemotos` para que use su propio cliente:

```java
    public Conductor buscar(long id) {
        // MAL: un cliente fabricado a mano no conoce la observación de Spring
        String token = ((JwtAuthenticationToken) SecurityContextHolder.getContext().getAuthentication())
                .getToken().getTokenValue();
        return RestClient.create("http://localhost:8082").get().uri("/conductores/{id}", id)
                .headers(h -> h.setBearerAuth(token))
                .retrieve().body(Conductor.class);
    }
```

Asigna otra vez y mira la traza y los dos `traceId`:

```salida
$ python3 trazas.py
traza 60d9683ffef2ceff0e41536d9e42d417
  gateway: http put (390 ms)
    gateway: evalsha (2 ms)
    gateway: HTTP PUT (383 ms)
      pedidos-service: http put /pedidos/{id}/conductor/{conductorId} (377 ms)

$ grep 'asignado a|consultado' # solo los campos service.name, message y traceId
"name":"pedidos-service"  "message":"Pedido 1 asignado a Carlos Ruiz"  "traceId":"60d9683ffef2ceff0e41536d9e42d417"
"name":"conductores-service"  "message":"Conductor 1 consultado en la instancia del puerto 8082"  "traceId":"23927cb0682a3abe5b378cdfedd918e0"
```

La asignación respondió bien y aun así la traza quedó incompleta. Devuelve `buscar` a como estaba, con la interfaz `ConductoresClient`.

**Ejemplo 2 · El mismo error que ya estaba en el gateway**

La ruta `/movil` usa un `WebClient.builder()` creado a mano. Su traza solo tiene el `gateway`:

```salida
$ python3 trazas.py
traza 94565e8442c59225dec826faca080b0a
  gateway: http get /movil/pedidos/{id} (191 ms)
```

Entrégale el registro de observación en `ClientesConfig`:

`gateway/src/main/java/co/reparto/gateway/movil/ClientesConfig.java`

```java
package co.reparto.gateway.movil;

import io.micrometer.observation.ObservationRegistry;
import org.springframework.cloud.client.loadbalancer.LoadBalanced;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.reactive.function.client.WebClient;

@Configuration
public class ClientesConfig {

    @Bean
    // Permite resolver lb://servicio usando Eureka antes de disparar la llamada reactiva
    @LoadBalanced
    WebClient.Builder webClientBuilder(ObservationRegistry observaciones) {
        // Sin el registro, las llamadas de este cliente no llevan la cabecera traceparent
        return WebClient.builder().observationRegistry(observaciones);
    }
}
```

Reinicia el `gateway` y repite:

```salida
$ python3 trazas.py
traza (nueva)
  gateway: http get /movil/pedidos/{id} (246 ms)
    gateway: http get (77 ms)
      pedidos-service: http get /pedidos/{id} (42 ms)
        pedidos-service: http get (19 ms)
          conductores-service: http get /conductores/{id} (10 ms)
    gateway: http get (44 ms)
      conductores-service: http get /conductores/{id} (9 ms)
```

**Ejemplo 3 · Una etiqueta por cliente, y la prueba que lo impide**

Cambia el contador de `PedidosMetricas` y crea cinco pedidos con clientes distintos:

```java
registro.counter("reparto.pedidos.creados", "via", via(evento.direccion()),
        "cliente", evento.cliente()).increment();   // MAL: un valor distinto por persona
```

```salida
$ curl -s localhost:8081/actuator/prometheus | grep '^reparto_pedidos'
reparto_pedidos_creados_total{cliente="Ana Gómez",via="calle"} 1.0
reparto_pedidos_creados_total{cliente="Jorge Rey",via="calle"} 1.0
reparto_pedidos_creados_total{cliente="Luis Peña",via="calle"} 1.0
reparto_pedidos_creados_total{cliente="Marta Díaz",via="calle"} 1.0
reparto_pedidos_creados_total{cliente="Sara Gil",via="calle"} 1.0
```

Cinco clientes, cinco series. Esta prueba lo detecta sin arrancar nada:

`pedidos-service/src/test/java/co/reparto/pedidos/pedido/PedidosMetricasTest.java`

```java
package co.reparto.pedidos.pedido;

import static org.assertj.core.api.Assertions.assertThat;

import co.reparto.pedidos.evento.PedidoCreado;
import io.micrometer.core.instrument.simple.SimpleMeterRegistry;
import org.junit.jupiter.api.Test;

class PedidosMetricasTest {

    private final SimpleMeterRegistry registro = new SimpleMeterRegistry();
    private final PedidosMetricas metricas = new PedidosMetricas(registro);

    @Test
    void milClientesDistintosNoCreanMilSeries() {
        for (int i = 0; i < 1000; i++) {
            metricas.alCrear(new PedidoCreado(i, "Cliente " + i, "Calle " + i, 18000));
        }

        assertThat(registro.getMeters()).hasSize(1);
    }
}
```

```bash
./gradlew :pedidos-service:test --tests '*PedidosMetricasTest'
```

```salida
$ ./gradlew :pedidos-service:test --tests '*PedidosMetricasTest'
> Task :pedidos-service:test FAILED
PedidosMetricasTest > milClientesDistintosNoCreanMilSeries() FAILED
BUILD FAILED in 2s
```

Quita la etiqueta `cliente` y ejecuta todas las pruebas:

```salida
$ ./gradlew :pedidos-service:test
PedidosMetricasTest > milClientesDistintosNoCreanMilSeries() PASSED
PedidosServiceApplicationTests > contextLoads() PASSED
PedidosSecurityTest > elDuenioSaleDelTokenNoDeUnaCabecera() PASSED
PedidosSecurityTest > conSoloLecturaNoPuedeCrear() PASSED
PedidosSecurityTest > sinTokenResponde401() PASSED
TokenRelayConfigTest > copiaElTokenEnLaLlamadaSaliente() PASSED
BUILD SUCCESSFUL in 16s
```

#### Comprueba que funciona

1. Ejecuta las pruebas. Debes ver: seis líneas `PASSED`.
2. Pide `/movil/pedidos/1` y ejecuta `trazas.py`. Debes ver: spans de `pedidos-service` y `conductores-service` bajo el `gateway`.

**Rompe y comprueba · 2 min:** apaga `conductores-service`, solicita `/movil/pedidos/1` y revisa `trazas.py`. Verás el span roto en el punto exacto de la llamada saliente; vuelve a encenderlo para ver la traza completa.

**Si no ves eso:** si la prueba de métricas sigue en rojo, la etiqueta `cliente` no se guardó. Si la traza de `/movil` sigue sola, el `gateway` no se reinició.

**Para ir más allá:** la documentación de [observabilidad de Spring Boot](https://docs.spring.io/spring-boot/reference/actuator/observability.html) y de [alertas por SLO del libro de SRE](https://sre.google/workbook/alerting-on-slos/).

## Autoevaluación del capítulo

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
