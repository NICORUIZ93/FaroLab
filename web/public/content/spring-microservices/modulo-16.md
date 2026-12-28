# Módulo 16: FinOps: memoria, pruebas de carga y costo de las trazas

**Objetivo:** medir cuánto consume `reparto-ms`, ponerle a `pedidos-service` un límite de memoria que aguante 1.000 usuarios a la vez y guardar solo las trazas que sirven.

**Vienes de:** [Módulo 15: Fitness Functions en CI con ArchUnit](/curso/spring-microservices/15).

**Sigues con:** [Módulo 17: Anti-patrones y migración incremental con Strangler Fig](/curso/spring-microservices/17).

## Aprende construyendo

### Tema 1: Dónde estamos · Experto · 15 min

#### Explicación

**FinOps** es decidir cuánto gastar en servidores mirando mediciones. En la nube se paga la memoria y la CPU que reservas, la uses o no.

Antes de cambiar nada se mide. `docker stats` muestra la memoria que ocupa cada contenedor ahora mismo. La columna del límite dice lo mismo en todos: la memoria entera de la máquina, o sea que ninguno tiene límite.

#### Ejemplos

```animacion
ms16-finops-inicio
```

```bash
docker compose up -d --wait
sleep 45
docker stats --no-stream --format 'table {{.Name}}	{{.MemUsage}}' | sort
```

```salida
NAME                                  MEM USAGE / LIMIT
reparto-ms-auth-service-1             152.4MiB / 7.835GiB
reparto-ms-conductores-service-1      310.2MiB / 7.835GiB
reparto-ms-connect-1                  953.6MiB / 7.835GiB
reparto-ms-eureka-server-1            226.1MiB / 7.835GiB
reparto-ms-gateway-1                  254.6MiB / 7.835GiB
reparto-ms-jaeger-1                   10.66MiB / 7.835GiB
reparto-ms-kafka-1                    332.5MiB / 7.835GiB
reparto-ms-notificaciones-service-1   175.7MiB / 7.835GiB
reparto-ms-pagos-service-1            176.2MiB / 7.835GiB
reparto-ms-pasarela-1                 12.36MiB / 7.835GiB
reparto-ms-pedidos-service-1          373.7MiB / 7.835GiB
reparto-ms-postgres-conductores-1     53.63MiB / 7.835GiB
reparto-ms-postgres-pagos-1           52.16MiB / 7.835GiB
reparto-ms-postgres-pedidos-1         60.34MiB / 7.835GiB
reparto-ms-prometheus-1               38.66MiB / 7.835GiB
reparto-ms-redis-1                    5.707MiB / 7.835GiB
```

En total son unos 3,1 GiB en reposo, en una máquina de 8 GiB. Tus cifras serán distintas.

#### Comprueba que funciona

1. Salen 16 contenedores. `registrar-conector` no aparece porque ya terminó.
2. El límite de cada línea es la memoria de tu máquina o de Docker.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** con menos de 16 líneas, mira `docker compose ps -a` y los logs del que haya salido. En Docker Desktop asigna al menos 6 GB de memoria.

---

### Tema 2: Cuánto heap se reserva la JVM · Experto · 20 min

#### Explicación

El **heap** es la memoria donde Java guarda los objetos. Si no le dices nada, la JVM se permite llegar a un cuarto de la memoria que ve. Sin límite, ve la máquina entera: casi 2 GiB por servicio, y aquí hay varios.

Con un límite en el contenedor, la JVM calcula ese cuarto sobre el límite. `-XX:MaxRAMPercentage` cambia la proporción. Además, en contenedores pequeños elige sola un recolector de basura más simple, `SerialGC`.

#### Ejemplos

```animacion
ms16-finops-heap
```

**Archivo — `memoria.sh`**

```bash
# heap que usa pedidos-service ahora y el techo que la JVM se ha puesto
curl -s localhost:8081/actuator/prometheus | awk '
  /^jvm_memory_used_bytes\{area="heap"/ { u += $NF }
  /^jvm_memory_max_bytes\{area="heap"/  { if ($NF > 0) m += $NF }
  END { printf "heap usado %.0f MiB de %.0f MiB\n", u/1048576, m/1048576 }'
docker stats --no-stream --format '{{.Name}} {{.MemUsage}}' | grep pedidos-service
```

```bash
bash memoria.sh
```

```salida
heap usado 120 MiB de 2006 MiB
reparto-ms-pedidos-service-1 386.8MiB / 7.835GiB
```

Ahora con un límite. Este archivo se suma al `compose.yaml` sin modificarlo:

**Archivo — `compose.finops.yaml`**

```yaml
services:
  pedidos-service:
    mem_limit: 768m
    environment:
      JAVA_TOOL_OPTIONS: ""
```

```bash
docker compose -f compose.yaml -f compose.finops.yaml up -d --wait pedidos-service
sleep 30
bash memoria.sh
```

```salida
heap usado 102 MiB de 186 MiB
reparto-ms-pedidos-service-1 347.6MiB / 768MiB
```

Cambia la línea a `JAVA_TOOL_OPTIONS: "-XX:MaxRAMPercentage=60"` y repite:

```bash
docker compose -f compose.yaml -f compose.finops.yaml up -d --wait pedidos-service
sleep 30
bash memoria.sh
```

```salida
heap usado 103 MiB de 447 MiB
reparto-ms-pedidos-service-1 332.4MiB / 768MiB
```

En reposo parece sobrado: usa menos de la mitad del límite. El tema 4 muestra por qué eso engaña.

#### Comprueba que funciona

1. El máximo pasa de unos 2.000 MiB a unos 186 y luego a unos 447.
2. El contenedor muestra `/ 768MiB`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Cuánto heap se reserva la JVM», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el máximo no cambia, comprueba que usaste los dos `-f`. Sin el segundo archivo no hay límite.

---

### Tema 3: Prueba de carga: 1.000 usuarios a la vez · Experto · 30 min

#### Explicación

Una **prueba de carga** simula muchos usuarios y mide tiempos y fallos. **k6** es una herramienta para eso: el guion se escribe en JavaScript. El objetivo se fija antes de medir: menos del 1 % de fallos y el 95 % de las respuestas en menos de 500 ms (eso es el **p95**).

Aquí k6 corre en un contenedor dentro de la red de Compose, así que no hay que instalar nada.

#### Ejemplos

```animacion
ms16-finops-carga
```

Deja el sistema sin límite (`docker compose up -d --wait`) y crea 300 pedidos para que la lista pese como en un día real:

**Archivo — `pedidos.sh`**

```bash
# crea 300 pedidos para que la lista tenga un tamaño parecido al de un día de trabajo
ANA=$(curl -s -u ana:clave-ana -d grant_type=client_credentials -d 'scope=pedidos:read pedidos:write' localhost:9000/oauth2/token |
  python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])')
seq 300 | xargs -P10 -I{} curl -s -o /dev/null -w '%{http_code}\n' -H "Authorization: Bearer $ANA" -H 'Content-Type: application/json' \
  -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}' localhost:8081/pedidos | sort | uniq -c
```

```bash
bash pedidos.sh
```

```salida
    300 201
```

**Archivo — `carga.js`**

```javascript
import http from 'k6/http';
import encoding from 'k6/encoding';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '20s', target: 1000 },   // sube hasta 1.000 usuarios
    { duration: '40s', target: 1000 },   // los mantiene
    { duration: '10s', target: 0 },      // y baja
  ],
  // El objetivo, escrito antes de medir
  thresholds: { http_req_failed: ['rate<0.01'], http_req_duration: ['p(95)<500'] },
};

export function setup() {
  // ana / clave-ana: el usuario de práctica del curso
  const r = http.post('http://auth-service:9000/oauth2/token',
    { grant_type: 'client_credentials', scope: 'pedidos:read' },
    { headers: { Authorization: 'Basic ' + encoding.b64encode('ana:clave-ana') } });
  return { token: r.json('access_token') };
}

export default function (datos) {
  const r = http.get(__ENV.URL, { headers: { Authorization: `Bearer ${datos.token}` } });
  check(r, { 'responde 200': (x) => x.status === 200 });
  sleep(1);   // cada usuario espera un segundo antes de volver a pedir
}
```

**Archivo — `carga.sh`**

```bash
# bash carga.sh http://pedidos-service:8081/pedidos
docker run --rm -i --network reparto-ms_default -e URL="$1" grafana/k6:2.4.0 run --quiet - < carga.js
```

Primero por el gateway:

```bash
bash carga.sh http://gateway:8080/api/pedidos
```

```salida
  http_req_duration ✓ p(95)=30.65ms
  http_req_failed   ✗ rate=99.86%
```

Es rápido porque casi todo se rechaza con `429`: el limitador del capítulo 7 deja pasar una petición por segundo y por dirección IP, y toda la carga sale de una sola. Para medir el servicio se le llama directo:

```bash
bash carga.sh http://pedidos-service:8081/pedidos
```

```salida
  http_req_duration ✗ p(95)=1.73s
  http_req_failed   ✓ rate=0.00%
```

Repítelo: la JVM ya está caliente y baja a `p(95)=737.66ms`, pero sigue fuera del objetivo. Ahora pide un solo pedido:

```bash
bash carga.sh http://pedidos-service:8081/pedidos/1
```

```salida
  http_req_duration ✓ p(95)=69.82ms
  http_req_failed   ✓ rate=0.00%
```

Con los mismos usuarios, un pedido cumple y la lista no. `GET /pedidos` devuelve los 300 pedidos en cada llamada, sin paginar. Ahí está el primer cuello de botella.

#### Comprueba que funciona

1. k6 termina con código 99 cuando no se cumple un objetivo.
2. El pedido individual es claramente más rápido que la lista. Las cifras exactas dependen de tu máquina: aquí k6 compite por 2 núcleos con el sistema.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Prueba de carga: 1.000 usuarios a la vez», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** un `lookup pedidos-service: no such host` indica que tu red se llama distinto; míralo con `docker network ls` y corrige `carga.sh`.

---

### Tema 4: El límite se decide con la carga, no en reposo · Experto · 25 min

#### Explicación

Si el proceso pide más memoria de la que permite el contenedor, Linux lo mata. Se llama **OOM kill** y el contenedor termina con código 137. No hay excepción de Java ni mensaje en el log.

El heap es solo una parte. Cada hilo, las clases y los búferes viven fuera de él, y con 1.000 usuarios hay muchos más hilos trabajando. Por eso el límite debe salir del pico medido bajo carga, con margen.

#### Ejemplos

```animacion
ms16-finops-limite
```

Con `mem_limit: 768m` y `MaxRAMPercentage=60`, lanza la carga dos veces seguidas y mira si sigue vivo:

```bash
docker compose -f compose.yaml -f compose.finops.yaml up -d --wait pedidos-service
bash carga.sh http://pedidos-service:8081/pedidos
bash carga.sh http://pedidos-service:8081/pedidos
docker inspect -f 'OOMKilled={{.State.OOMKilled}}' reparto-ms-pedidos-service-1
```

```salida
  http_req_failed   ✗ rate=34.45%     (segunda pasada)
OOMKilled=true
```

La primera pasada terminó sin fallos. En la segunda, el contenedor llegó a 754 MiB y Linux lo mató.

Sube el límite y deja más sitio fuera del heap:

**Archivo — `compose.finops.yaml`**

```yaml
services:
  pedidos-service:
    mem_limit: 1g
    environment:
      JAVA_TOOL_OPTIONS: "-XX:MaxRAMPercentage=50"
```

```bash
docker compose -f compose.yaml -f compose.finops.yaml up -d --wait pedidos-service
bash carga.sh http://pedidos-service:8081/pedidos
bash carga.sh http://pedidos-service:8081/pedidos
docker inspect -f 'OOMKilled={{.State.OOMKilled}}' reparto-ms-pedidos-service-1
```

```salida
  http_req_failed   ✓ rate=0.00%      (segunda pasada)
OOMKilled=false
```

El pico fue de 803 MiB: queda un 20 % libre. Un límite demasiado bajo ni siquiera deja arrancar:

```bash
# con mem_limit: 300m y JAVA_TOOL_OPTIONS vacío
docker compose -f compose.yaml -f compose.finops.yaml up -d pedidos-service
sleep 75
docker inspect -f 'OOMKilled={{.State.OOMKilled}} exit={{.State.ExitCode}}' reparto-ms-pedidos-service-1
```

```salida
OOMKilled=true exit=137
```

#### Comprueba que funciona

1. Mientras corre la carga, `docker stats` en otra terminal muestra cuánto sube la memoria.
2. Con 1 GiB termina con `OOMKilled=false`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El límite se decide con la carga, no en reposo», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** en una máquina con más núcleos el pico cambia. Mide el tuyo y deja al menos un 20 % por encima. En Kubernetes esa cifra va en `resources.limits.memory`.

---

### Tema 5: Guardar solo las trazas que sirven · Experto · 30 min

#### Explicación

Cada petición deja una **traza**, y guardarlas todas cuesta disco y, en servicios de pago, dinero. Casi todas son iguales: peticiones rápidas que salieron bien.

El **tail sampling** decide al final. Los servicios envían todo a un **OpenTelemetry Collector**, que espera a que la traza termine y guarda los errores, las lentas y una pequeña muestra del resto. Solo esas llegan a Jaeger.

#### Ejemplos

```animacion
ms16-finops-tail
```

```mermaid
flowchart LR
  s[servicios] -->|todas las trazas| c[collector]
  c -->|errores, lentas y 5 %| j[Jaeger]
```

**Archivo — `otel-collector.yaml`**

```yaml
receivers:
  otlp:
    protocols:
      http:
        endpoint: 0.0.0.0:4318

processors:
  tail_sampling:
    decision_wait: 10s        # espera a que la traza termine antes de decidir
    policies:
      - name: errores
        type: status_code
        status_code: { status_codes: [ERROR] }
      - name: lentas
        type: latency
        latency: { threshold_ms: 1000 }
      - name: muestra-del-resto
        type: probabilistic
        probabilistic: { sampling_percentage: 5 }

exporters:
  otlp_http:
    endpoint: http://jaeger:4318

service:
  pipelines:
    traces:
      receivers: [otlp]
      processors: [tail_sampling]
      exporters: [otlp_http]
```

**Archivo — `compose.trazas.yaml`**

```yaml
x-al-collector: &al-collector
  MANAGEMENT_OPENTELEMETRY_TRACING_EXPORT_OTLP_ENDPOINT: http://otel-collector:4318/v1/traces

services:
  otel-collector:
    image: otel/opentelemetry-collector-contrib:0.167.0
    command: ['--config=/etc/otel.yaml']
    volumes:
      - ./otel-collector.yaml:/etc/otel.yaml:ro
  gateway:
    environment: *al-collector
  pedidos-service:
    environment: *al-collector
  conductores-service:
    environment: *al-collector
  pasarela:
    environment:
      DEMORA: '2'
      LENTAS: '3'
```

La pasarela tarda 2 segundos en sus tres primeras respuestas: así hay peticiones lentas. Este script genera el tráfico y este otro cuenta lo guardado:

**Archivo — `trafico.sh`**

```bash
# 200 consultas sanas, 3 confirmaciones lentas y 5 peticiones que fallan
ANA=$(curl -s -u ana:clave-ana -d grant_type=client_credentials -d 'scope=pedidos:read pedidos:write' localhost:9000/oauth2/token |
  python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])')
pide() { curl -s -H "Authorization: Bearer $ANA" -H 'Content-Type: application/json' "$@"; }
id() { python3 -c 'import sys,json;print(json.load(sys.stdin)["id"])'; }
crea() { pide -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}' localhost:8081/pedidos | id; }

C=$(pide -d '{"nombre":"Carlos Ruiz","placa":"T'$RANDOM'"}' localhost:8082/conductores | id)
P=$(crea)

echo "sanas:";  for i in $(seq 200); do pide -o /dev/null -w '%{http_code}\n' localhost:8081/pedidos/$P; done | sort | uniq -c
echo "lentas:"; for i in 1 2 3; do
  L=$(crea)
  pide -o /dev/null -w '%{http_code} en %{time_total} s\n' -X PUT localhost:8081/pedidos/$L/confirmacion/$C
  pide -o /dev/null -X PUT localhost:8081/pedidos/$L/entrega      # libera al conductor
  sleep 2
done
docker compose stop conductores-service >/dev/null 2>&1
E=$(crea)
echo "con error:"; for i in $(seq 5); do pide -o /dev/null -w '%{http_code}\n' -X PUT localhost:8081/pedidos/$E/confirmacion/$C; done | sort | uniq -c
docker compose start conductores-service >/dev/null 2>&1
```

**Archivo — `contar.sh`**

```bash
# cuántas trazas de pedidos-service hay en Jaeger, y de qué tipo
curl -s 'localhost:16686/api/traces?service=pedidos-service&limit=2000&lookback=1h' | python3 -c '
import sys, json
trazas = json.load(sys.stdin)["data"]
def con_error(t): return any((g["key"], str(g["value"])) in (("otel.status_code", "ERROR"), ("error", "True")) for s in t["spans"] for g in s["tags"])
error = [t for t in trazas if con_error(t)]
lentas = [t for t in trazas if t not in error and max(s["duration"] for s in t["spans"]) > 1_000_000]
print("total", len(trazas), "| con error", len(error), "| lentas", len(lentas), "| resto", len(trazas) - len(error) - len(lentas))'
```

Primero cambia `sampling_percentage` a `100`, para ver cuántas trazas hay en total:

```bash
docker compose -f compose.yaml -f compose.trazas.yaml up -d --wait
docker compose -f compose.yaml -f compose.trazas.yaml restart otel-collector jaeger pasarela
sleep 30; bash trafico.sh; sleep 25; bash contar.sh
```

```salida
total 239 | con error 5 | lentas 3 | resto 231
```

Vuelve a `5` y repite los tres comandos:

```bash
bash contar.sh
```

```salida
total 20 | con error 5 | lentas 3 | resto 12
```

Se guardan los 5 errores, las 3 lentas y unas 12 del resto: de 239 trazas quedan 20.

#### Comprueba que funciona

1. Los errores y las lentas son los mismos con `100` y con `5`.
2. El resto baja a cerca de un 5 %; el número exacto cambia en cada prueba.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Guardar solo las trazas que sirven», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** con `total 0`, espera unos segundos más y revisa `docker compose logs otel-collector`: debe decir `Everything is ready`.

---

### Tema 6: El error más común: muestrear en la aplicación · Experto · 15 min

#### Explicación

Para ahorrar, alguien baja en los servicios `management.tracing.sampling.probability` a `0.1`. Esa decisión se toma al empezar la petición, cuando nadie sabe si va a fallar. El 90 % de las trazas no sale del servicio y el collector no puede rescatar lo que nunca recibió.

Con tail sampling, los servicios envían todo (`1.0`) y solo el collector descarta.

#### Ejemplos

```animacion
ms16-finops-error
```

Añade esta línea dentro de `x-al-collector` en `compose.trazas.yaml`:

```yaml
  MANAGEMENT_TRACING_SAMPLING_PROBABILITY: "0.1"
```

```bash
docker compose -f compose.yaml -f compose.trazas.yaml up -d --wait
# tres veces: restart jaeger; bash trafico.sh; sleep 25; bash contar.sh
```

```salida
total 2 | con error 1 | lentas 0 | resto 1
total 1 | con error 0 | lentas 0 | resto 1
total 1 | con error 1 | lentas 0 | resto 0
```

Cada vez hubo 5 errores y 3 peticiones lentas. Se conservaron como mucho 1 error y ninguna lenta.

#### Comprueba que funciona

1. Al quitar la línea y repetir, vuelven los 5 errores y las 3 lentas.
2. Al terminar, `docker compose -f compose.yaml -f compose.trazas.yaml down` apaga todo.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El error más común: muestrear en la aplicación», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** comprueba la variable con `docker compose exec pedidos-service env | grep PROBABILITY`.

---

### Tema 7: El arreglo: paginar la lista · Experto · 25 min

#### Explicación

En el tema 3 quedó un cuello de botella: `GET /pedidos` devuelve **todos** los pedidos en cada llamada. Más memoria no lo arregla; devolver menos, sí.

**Paginar** es entregar por tandas. La respuesta sigue siendo una lista, así que quien ya la usaba no se rompe; solo recibe 20 elementos si no pide otra cosa. El tope de 100 impide que alguien lo pida todo de golpe.

Se deja para el final porque los temas anteriores usan la lista pesada para forzar el sistema.

#### Ejemplos

```animacion
ms16-finops-pagina
```

En `PedidoController.java`, sustituye el método `listar`:

```java
    @GetMapping
    public List<PedidoRespuesta> listar(@AuthenticationPrincipal Jwt jwt,
            @RequestParam(defaultValue = "0") @Min(0) int pagina,
            // Con tope: nadie puede pedir un millón de filas de una vez
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int tamano) {
        return servicio.listar(jwt.getSubject(), PageRequest.of(pagina, tamano, Sort.by("id")));
    }
```

En `PedidoService.java` y `PedidoRepository.java`:

```java
    public List<PedidoRespuesta> listar(String duenio, Pageable pagina) {
        return repositorio.findByDuenio(duenio, pagina).stream()
                .map(PedidoRespuesta::desde)
                .toList();
    }

    // en el repositorio
    List<Pedido> findByDuenio(String duenio, Pageable pagina);
```

En `PedidosSecurityTest.java`, la comprobación pasa a ser:

```java
        verify(servicio).listar("luis",
                org.springframework.data.domain.PageRequest.of(0, 20, org.springframework.data.domain.Sort.by("id")));
```

Los `import` que faltan son `Min` y `Max` (de `jakarta.validation.constraints`), `PageRequest`, `Pageable` y `Sort` (de `org.springframework.data.domain`) y `RequestParam`.

```bash
./gradlew bootJar
docker compose up -d --build --wait
. pedidos.sh
for u in "" "?pagina=14" "?tamano=1000"; do
  curl -s -o /dev/null -H "Authorization: Bearer $ANA" -w "$u -> %{http_code}, %{size_download} bytes\n" "localhost:8081/pedidos$u"
done
```

```salida
    300 201
 -> 200, 2632 bytes
?pagina=14 -> 200, 2661 bytes
?tamano=1000 -> 400, 66 bytes
```

Ahora la misma prueba de 1.000 usuarios del tema 3, tres veces seguidas con cada versión (`bash carga.sh http://pedidos-service:8081/pedidos`):

| Corrida | p95 sin paginar | p95 paginando | Datos sin paginar | Datos paginando |
|---|---|---|---|---|
| 1 (JVM fría) | 2,12 s | 1,08 s | 1,1 GB | 117 MB |
| 2 | 1,06 s | 41 ms | 1,6 GB | 160 MB |
| 3 | 328 ms | 52 ms | 2,0 GB | 160 MB |

Sin paginar solo cumple el objetivo a la tercera. Paginando cumple desde la segunda.

#### Comprueba que funciona

`?tamano=1000` responde `400`, y la segunda corrida de k6 cumple `p(95)<500`.

**Si no ves eso:** usa `. pedidos.sh` (con el punto): así `$ANA` queda definida en tu terminal.

---

**Rompe y comprueba (2 min):**

1. **Predice:** con `threshold_ms: 5000`, ¿se guardarán las tres peticiones lentas de 2 segundos?
2. **Comprueba:** ya no cuentan como lentas; solo pueden entrar por la muestra del 5 %. Vuelve a `1000`.

**Para ir más allá:** [tail sampling del OpenTelemetry Collector](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/tailsamplingprocessor) y [documentación de k6](https://grafana.com/docs/k6/latest/).

## Autoevaluación del capítulo

```practica
id: ms16-rightsizing
pregunta: El "right-sizing" en FinOps consiste en...
opciones:
- Comprar los servidores más grandes
- [x] Ajustar los recursos (CPU/memoria) de cada servicio a lo que realmente necesita, para no pagar de más
- Apagar todo de noche
- Usar una sola instancia
pista: Ni corto ni sobrado: lo justo.
paso: Sobredimensionar desperdicia dinero; quedarse corto degrada el servicio.
paso: El right-sizing mide el uso real y ajusta los recursos a esa medida.
```

```practica
id: ms16-tailsampling
pregunta: El "tail sampling" de trazas guarda...
opciones:
- Todas las trazas
- [x] Sobre todo las trazas interesantes (lentas o con error), para no almacenar ni pagar por todo
- Solo la primera traza del día
- Ninguna
pista: Decide qué guardar según cómo TERMINÓ la traza.
paso: Guardar el 100% de las trazas es caro.
paso: El tail sampling conserva las relevantes (errores, lentas) y descarta el ruido.
```
