# Módulo 21: Proyecto final: `reparto-ms` en producción y prueba de caos

**Vienes de:** [Módulo 20: Event Sourcing y CQRS](/curso/spring-microservices/20).

`reparto-ms` funciona en tu máquina con todas sus puertas abiertas y todas sus piezas encendidas. Producción no garantiza ninguna de las dos cosas.

**Objetivo:** dejar una sola entrada, recorrer el sistema entero con un script y apagar piezas a propósito sin perder ni cobrar dos veces un pedido.

## Aprende construyendo

### Tema 1: Dónde estamos: todas las puertas abiertas · Experto · 15 min

#### Explicación

Cada línea `ports:` de `compose.yaml` publica un servicio en tu máquina. Sirvió para aprender: podías llamar a cada pieza por separado.

En un servidor, esas puertas permiten saltarse el gateway y su límite de peticiones, o entrar directo a una base de datos con la clave que está escrita en el archivo.

#### Ejemplos

```animacion
ms21-puertas
```

**Archivo — `puertos.py`**

```python
# qué puertos quedan abiertos en tu máquina, según la configuración que Docker va a usar
import json, sys
for nombre, s in sorted(json.load(sys.stdin)["services"].items()):
    for p in s.get("ports", []):
        print(f'{p.get("host_ip", "0.0.0.0")}:{p["published"]}  {nombre}')
```

```bash
docker compose config --format json | python3 puertos.py
```

```salida
0.0.0.0:9000  auth-service
0.0.0.0:8082  conductores-service
0.0.0.0:8085  connect
0.0.0.0:8761  eureka-server
0.0.0.0:8080  gateway
0.0.0.0:16686  jaeger
0.0.0.0:4318  jaeger
0.0.0.0:9092  kafka
0.0.0.0:8083  notificaciones-service
0.0.0.0:8084  pagos-service
0.0.0.0:8099  pasarela
0.0.0.0:8081  pedidos-service
0.0.0.0:5434  postgres-conductores
0.0.0.0:5435  postgres-pagos
0.0.0.0:5433  postgres-pedidos
0.0.0.0:9090  prometheus
0.0.0.0:6379  redis
```

`docker compose config` muestra la configuración final sin encender nada. `0.0.0.0` significa «desde cualquier red».

#### Comprueba que funciona

Diecisiete líneas, todas con `0.0.0.0`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos: todas las puertas abiertas», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** ejecuta el comando en la carpeta donde está `compose.yaml`.

---

### Tema 2: Una sola puerta · Experto · 40 min

#### Explicación

Un segundo archivo se **superpone** al primero. `!reset` quita los puertos y `!override` los sustituye. `127.0.0.1` los deja visibles solo desde tu máquina.

Quedan dos entradas para clientes (gateway e identidad) y dos paneles para quien opera.

Cerrar puertos rompe el monitoreo: Prometheus entraba por tu máquina. Ahora debe usar la red interna.

#### Ejemplos

```animacion
ms21-una
```

```mermaid
flowchart LR
  c[cliente] -->|8080| g[gateway]
  c -->|9000 token| a[auth-service]
  g --> p[pedidos]
  g --> d[conductores]
  p --> pg[pagos]
  p --> k[(Kafka)] --> n[notificaciones]
```

**Archivo — `compose.prod.yaml`**

<details>
<summary>Red de seguridad: ver código completo (47 líneas)</summary>

```yaml
# Encima de compose.yaml:  export COMPOSE_FILE=compose.yaml:compose.prod.yaml
x-interno: &interno
  ports: !reset []          # sin puerta hacia tu máquina
  restart: unless-stopped   # si el proceso muere, Docker lo levanta

services:
  postgres-pedidos: *interno
  postgres-pagos: *interno
  postgres-conductores: *interno
  kafka: *interno
  connect:
    <<: *interno
    depends_on: {crear-topicos: {condition: service_completed_successfully}}
  redis: *interno
  eureka-server: *interno
  conductores-service: *interno
  pedidos-service:
    <<: *interno
    depends_on: {crear-topicos: {condition: service_completed_successfully}}
  pagos-service: *interno
  notificaciones-service:
    <<: *interno
    depends_on: {crear-topicos: {condition: service_completed_successfully}}
  pasarela: *interno

  # Las dos únicas puertas de los clientes, y solo desde esta máquina
  gateway:
    ports: !override ['127.0.0.1:8080:8080']
    restart: unless-stopped
  auth-service:
    ports: !override ['127.0.0.1:9000:9000']
    restart: unless-stopped

  # Paneles para quien opera, no para clientes
  prometheus:
    ports: !override ['127.0.0.1:9090:9090']
    volumes:   # sin puertos abiertos, se raspa por la red interna
      - './prometheus.prod.yml:/etc/prometheus/prometheus.yml:ro'
  jaeger:
    ports: !override ['127.0.0.1:16686:16686']

  # El canal "pedidos" nace con sus 3 particiones ANTES de que alguien lo escuche
  crear-topicos:
    image: 'apache/kafka:4.1.1'
    command: ['/opt/kafka/bin/kafka-topics.sh', '--bootstrap-server', 'kafka:19092',
              '--create', '--if-not-exists', '--topic', 'pedidos', '--partitions', '3']
    depends_on: {kafka: {condition: service_healthy}}
```

</details>

**Archivo — `prometheus.prod.yml`**

```yaml
global:
  scrape_interval: 5s      # cada cuánto pide las métricas (en producción, 15-60 s)
  evaluation_interval: 5s

rule_files:
  - /etc/prometheus/alertas.yml

scrape_configs:
  - job_name: gateway
    metrics_path: /actuator/prometheus
    static_configs:
      - targets: ['gateway:8080']
  - job_name: pedidos-service
    metrics_path: /actuator/prometheus
    static_configs:
      - targets: ['pedidos-service:8081']
  - job_name: conductores-service
    metrics_path: /actuator/prometheus
    static_configs:
      - targets: ['conductores-service:8082']
```

El gateway solo dejaba **leer** conductores. En `gateway/src/main/resources/application.yml`, añade dentro de `routes`:

```yaml
            - id: conductores-alta
              uri: lb://conductores-service
              predicates:
                - Path=/api/conductores
                - Method=POST
              filters:
                - StripPrefix=1
```

**Archivo — `sesion.sh`**

```bash
# se carga con:  . ./sesion.sh
export COMPOSE_FILE=compose.yaml:compose.prod.yaml
ANA=$(curl -s -u ana:clave-ana -d grant_type=client_credentials -d 'scope=pedidos:read pedidos:write' localhost:9000/oauth2/token |
  python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])')
# Todo entra por el gateway; la pausa respeta su límite de 1 petición por segundo
api() { sleep 1.1; curl -s -H "Authorization: Bearer $ANA" -H 'Content-Type: application/json' -w ' -> %{http_code}\n' "$@"; }
G=localhost:8080/api
conductor() { api -d "{\"nombre\":\"$1\",\"placa\":\"$2\"}" $G/conductores; }
pedido() { api -d "{\"cliente\":\"Ana\",\"direccion\":\"Calle 80 # 15-20\",\"valor\":$1}" $G/pedidos; }
confirmar() { api -X PUT $G/pedidos/$1/confirmacion/$2; }
db() { docker compose exec -T postgres-$1 psql -U $1 -d $1 -c "$2"; }
# espera a que el gateway vuelva a llegar a pedidos-service
esperar() { until [ "$(sleep 2; curl -s -o /dev/null -w '%{http_code}' -H "Authorization: Bearer $ANA" $G/pedidos)" = 200 ]; do :; done; }
```

```bash
./gradlew bootJar
export COMPOSE_FILE=compose.yaml:compose.prod.yaml
docker compose down -v
docker compose up -d --build --wait
. ./sesion.sh
docker compose config --format json | python3 puertos.py
```

```salida
127.0.0.1:9000  auth-service
127.0.0.1:8080  gateway
127.0.0.1:16686  jaeger
127.0.0.1:9090  prometheus
```

**El fallo que apareció al probar.** Sin `crear-topicos`, `notificaciones-service` empezaba a escuchar cuando `pedidos` tenía 1 partición; luego pasaba a 3. Algunos avisos esperaban hasta que el consumidor refrescaba su información, unos 5 minutos por defecto.

#### Comprueba que funciona

Cuatro líneas, todas con `127.0.0.1`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Una sola puerta», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `!reset` da error, actualiza Docker Compose: necesitas la versión 2.24 o posterior.

---

### Tema 3: El recorrido completo, en un script · Experto · 20 min

#### Explicación

Comprobar a mano ocho cosas después de cada cambio no se sostiene. `verificar.sh` entra solo por las puertas públicas y se detiene en el primer fallo.

Comprueba que lo cerrado siga cerrado y sigue un pedido por saga, historia, vista, Kafka y entrega.

#### Ejemplos

```animacion
ms21-recorrido
```

**Archivo — `verificar.sh`**

```bash
#!/usr/bin/env bash
# Recorre el sistema entero entrando solo por las puertas públicas. Sale con error al primer fallo.
cd "$(dirname "$0")" || exit 1
. ./sesion.sh
ok() { echo "✓ $1"; }
falla() { echo "✗ $1"; echo "  respuesta: $2"; exit 1; }
tiene() { case "$2" in *"$3"*) ok "$1" ;; *) falla "$1" "$2" ;; esac; }
id_de() { python3 -c 'import sys,json; print(json.loads(sys.stdin.read().rsplit(" -> ",1)[0])["id"])'; }

esperar
for puerto in 8081 8082 8084 5433 9092 8761; do
  curl -s -m 2 localhost:$puerto >/dev/null; [ $? = 7 ] || falla "el puerto $puerto debería estar cerrado" "responde"
done
ok "puertos internos cerrados"
tiene "sin token no se entra" "$(curl -s -o /dev/null -w '%{http_code}' $G/pedidos)" 401

C=$(conductor Ana "A$RANDOM"); tiene "alta de conductor" "$C" "-> 201"
P=$(pedido 18000);            tiene "pedido creado" "$P" "-> 201"
N=$(echo "$P" | id_de)
tiene "saga: reserva y cobro" "$(confirmar $N "$(echo "$C" | id_de)")" '"estado":"ASIGNADO"'
tiene "historia completa" "$(api $G/pedidos/$N/historia)" '"hecho":"Confirmado"'
tiene "vista del tablero" "$(sleep 2; api $G/pedidos/resumen)" '"estado":"ASIGNADO"'
for i in $(seq 30); do
  AVISO=$(docker compose logs notificaciones-service | grep -o "recibimos tu pedido $N ") && break; sleep 1
done
tiene "outbox → Kafka → aviso" "${AVISO:-no llegó en 30 s}" "pedido $N"
tiene "entrega" "$(api -X PUT $G/pedidos/$N/entrega)" '"estado":"ENTREGADO"'
tiene "Prometheus ve los servicios" "$(curl -s 'localhost:9090/api/v1/query?query=sum(up)' | grep -o '"3"')" 3
echo "TODO EN ORDEN"
```

```bash
bash verificar.sh
```

```salida
✓ puertos internos cerrados
✓ sin token no se entra
✓ alta de conductor
✓ pedido creado
✓ saga: reserva y cobro
✓ historia completa
✓ vista del tablero
✓ outbox → Kafka → aviso
✓ entrega
✓ Prometheus ve los servicios
TODO EN ORDEN
```

#### Comprueba que funciona

Diez marcas `✓` y `TODO EN ORDEN`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El recorrido completo, en un script», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** la línea `✗` dice qué paso falló y muestra lo que respondió.

---

### Tema 4: Caos: apagar piezas a propósito · Experto · 35 min

#### Explicación

Una **prueba de caos** provoca un fallo conocido y comprueba una promesa. Aquí la promesa es: ningún pedido se pierde ni se cobra dos veces.

- Sin **pagos**, el pedido queda pendiente y se reintenta.
- Sin **Kafka**, el aviso espera en el outbox.
- Sin **conductores**, hay un `503` claro.
- Si **pedidos** muere, Docker lo levanta.

#### Ejemplos

```animacion
ms21-caos
```

**Archivo — `caos.sh`**

<details>
<summary>Red de seguridad: ver código completo (49 líneas)</summary>

```bash
#!/usr/bin/env bash
# Apaga piezas a propósito y comprueba que ningún pedido se pierde ni se cobra dos veces.
cd "$(dirname "$0")" || exit 1
. ./sesion.sh
id_de() { python3 -c 'import sys,json; print(json.loads(sys.stdin.read().rsplit(" -> ",1)[0])["id"])'; }
nuevo() { pedido 18000 | id_de; }
resumido() { python3 -c 'import sys,json; c,_,s=sys.stdin.read().strip().rpartition(" -> "); d=json.loads(c); print(s, d.get("estado") or d.get("detail"))'; }
apaga()   { docker compose stop "$1" >/dev/null 2>&1; echo "✗ $1 apagado"; }
prende()  { docker compose up -d --wait "$1" >/dev/null 2>&1; echo "✓ $1 encendido"; }
esperar
for n in Beto Caro Dani; do conductor $n "$n-$RANDOM" >/dev/null; done
libres() { api $G/conductores | sed 's/ -> .*//' |
  python3 -c 'import sys,json; print(*[c["id"] for c in json.load(sys.stdin)])'; }
read -r -a IDS <<< "$(libres)"
T=${#IDS[@]}   # bash de macOS (3.2) no admite índices negativos
UNO=${IDS[T-3]} DOS=${IDS[T-2]} TRES=${IDS[T-1]}

echo "--- 1. Se cae pagos"
N=$(nuevo); apaga pagos-service
echo "confirmar: $(confirmar $N $UNO | resumido)"
prende pagos-service
echo "reintento: $(confirmar $N $UNO | resumido)"
echo "cobros del pedido: $(docker compose exec -T postgres-pagos psql -U pagos -d pagos -tAc "select count(*) from pagos where pedido_id=$N")"

echo "--- 2. Se cae Kafka"
apaga kafka
P=$(pedido 18000); N=$(echo "$P" | id_de)
echo "crear: $(echo "$P" | resumido)"
prende kafka
for i in $(seq 60); do
  docker compose logs notificaciones-service | grep -q "recibimos tu pedido $N " && break; sleep 2
done
docker compose logs notificaciones-service | grep -o "recibimos tu pedido $N " || echo "el aviso NO llegó"

echo "--- 3. Se cae conductores"
N=$(nuevo); apaga conductores-service
echo "confirmar: $(confirmar $N $DOS | resumido)"
prende conductores-service; sleep 12   # el cortacircuitos y el registro se recuperan
echo "reintento: $(confirmar $N $DOS | resumido)"

echo "--- 4. El proceso de pedidos muere"
ID=$(docker compose ps -q pedidos-service)
reinicios() { docker inspect -f '{{.RestartCount}}' $ID; }
ANTES=$(reinicios); INICIO=$SECONDS
docker compose exec pedidos-service kill 1
until [ "$(reinicios)" -gt "$ANTES" ]; do sleep 1; done
echo "Docker lo reinició (reinicios: $ANTES -> $(reinicios))"
esperar; echo "respondió tras $((SECONDS - INICIO)) s, sin tocar nada"
N=$(nuevo); echo "confirmar: $(confirmar $N $TRES | resumido)"
```

</details>

```bash
bash caos.sh
```

```salida
--- 1. Se cae pagos
✗ pagos-service apagado
confirmar: 202 PENDIENTE_PAGO
✓ pagos-service encendido
reintento: 200 ASIGNADO
cobros del pedido: 1
--- 2. Se cae Kafka
✗ kafka apagado
crear: 201 CREADO
✓ kafka encendido
recibimos tu pedido 3 
--- 3. Se cae conductores
✗ conductores-service apagado
confirmar: 503 conductores-service no responde; intenta de nuevo en unos segundos
✓ conductores-service encendido
reintento: 200 ASIGNADO
--- 4. El proceso de pedidos muere
Docker lo reinició (reinicios: 0 -> 1)
respondió tras 19 s, sin tocar nada
confirmar: 200 ASIGNADO
```

`kill 1` termina el proceso desde dentro. No uses `docker compose kill` para esto: Docker lo considera una parada tuya y no reinicia.

#### Comprueba que funciona

Un solo cobro, el aviso tras encender Kafka y el reinicio de `0 -> 1`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Caos: apagar piezas a propósito», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** en un equipo lento, sube las esperas; mira `docker compose ps` para ver qué no está `healthy`.

---

### Tema 5: Auditoría final y lo que aún falta · Experto · 20 min

#### Explicación

Antes de enseñar el proyecto, ejecuta todas las pruebas y escribe también lo que **no** resuelve. Saberlo dice más que una lista de tecnologías.

Este despliegue es de una sola máquina. No es producción todavía.

#### Ejemplos

```animacion
ms21-auditoria
```

```bash
docker compose down -v
./gradlew test --rerun-tasks
```

```salida
...
FronteraTest > soloElAclHablaConElExterior PASSED
ArquitecturaTest > sinCiclosEntrePaquetes PASSED
...
BUILD SUCCESSFUL in 4m 33s
```

| Falta | Riesgo | Primer paso |
|---|---|---|
| Claves escritas en los archivos | Quien lea el repositorio entra | Secretos fuera del código |
| Sin HTTPS en la entrada | Se puede leer el token | Proxy con certificado |
| Un solo Kafka y un PostgreSQL por servicio | Si el disco muere, se pierde | Réplicas y copias probadas |
| `/actuator/prometheus` visible en el 8080 | Enseña tus métricas | Puerto de gestión aparte |
| Nombre y dirección en la historia | No se pueden borrar | Guardarlos aparte |

#### Comprueba que funciona

`BUILD SUCCESSFUL`: 32 pruebas, ninguna fallida.

**Rompe y comprueba · 2 min:** detén Docker y ejecuta `./gradlew test --rerun-tasks`: las pruebas que usan base de datos fallan porque no pueden crear su contenedor. Enciende Docker y repite para volver a las 32 en verde. Sin `--rerun-tasks`, Gradle reutiliza el resultado anterior y no notarías el fallo.

**Si no ves eso:** las pruebas con base de datos necesitan Docker encendido.

---

## Autoevaluación del capítulo

```practica
id: ms20-chaos
pregunta: Una "prueba de caos" (chaos testing) consiste en...
opciones:
- Escribir código desordenado
- [x] Inyectar fallos a propósito (matar un servicio, cortar la red) para verificar que el sistema resiste
- Borrar la base de datos
- Desplegar sin pruebas
pista: Romper a propósito para aprender antes de que pase en serio.
paso: Un sistema puede parecer resiliente sin haberlo comprobado.
paso: El caos inyecta fallos controlados para validar la resiliencia real.
```

```practica
id: ms20-resumen
pregunta: Tras todo el curso, ¿qué hace que reparto-ms sea resiliente ante la caída de un servicio dependiente?
opciones:
- Tener más CPU
- [x] La suma de timeouts, circuit breakers, reintentos y comunicación asíncrona donde aplica
- Un solo servicio grande
- No tener pruebas
pista: Varias técnicas combinadas, no una sola.
paso: Ninguna técnica sola basta ante fallos distribuidos.
paso: Timeouts, cortacircuitos, reintentos y eventos juntos dan la resiliencia.
```

## Qué sigue

Terminaste el curso. Para medir cuánta carga aguanta un sistema como este, continúa con pruebas de rendimiento.
