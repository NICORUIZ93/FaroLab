# Módulo 17: Anti-patrones y migración incremental con Strangler Fig

**Objetivo:** reconocer un monolito distribuido y sacar los conductores de un sistema viejo a `conductores-service` sin parar de atender: copiar los datos, desviar el tráfico poco a poco y cortar.

**Vienes de:** [Módulo 16: FinOps: memoria, pruebas de carga y costo de las trazas](/curso/spring-microservices/16).

**Sigues con:** [Módulo 18: Integración de pasarela de pago en `pagos-service`](/curso/spring-microservices/18).

## Aprende construyendo

### Tema 1: Dónde estamos: ¿son servicios de verdad? · Experto · 20 min

#### Explicación

Un **monolito distribuido** es un sistema partido en varios programas que siguen sin poder vivir por separado. Las señales típicas: dos servicios leen la misma base de datos, uno no puede desplegarse sin los otros, o la caída de uno tumba todo.

Las tres se comprueban con comandos, no con opiniones. Conviene hacerlo antes de partir nada más.

#### Ejemplos

```animacion
ms17-anti
```

```bash
# Borra los datos de práctica anteriores y arranca limpio
docker compose down -v
docker compose up -d --wait
sleep 30

# Token de ana y una función corta para llamar con él
ANA=$(curl -s -u ana:clave-ana -d grant_type=client_credentials -d 'scope=pedidos:read pedidos:write' localhost:9000/oauth2/token |
  python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])')
pide() { curl -s -H "Authorization: Bearer $ANA" -H 'Content-Type: application/json' -w ' -> %{http_code}\n' "$@"; }

# 1. ¿Cada servicio tiene su base?
grep -o 'jdbc:postgresql://[^ ]*' compose.yaml
```

```salida
jdbc:postgresql://postgres-conductores:5432/conductores
jdbc:postgresql://postgres-pedidos:5432/pedidos
jdbc:postgresql://postgres-pagos:5432/pagos
```

```bash
# 2. ¿Qué pasa si cae conductores?
docker compose stop conductores-service
pide -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}' localhost:8081/pedidos
pide -X PUT localhost:8081/pedidos/1/confirmacion/1
docker compose start conductores-service
```

```salida
{"id":1,...,"estado":"CREADO",...} -> 201
{"detail":"conductores-service no responde; intenta de nuevo en unos segundos","status":503,...} -> 503
```

Se pueden seguir creando pedidos; solo falla lo que de verdad necesita un conductor.

```bash
# 3. ¿Se despliega solo?
antes=$(docker inspect -f '{{.State.StartedAt}}' reparto-ms-pedidos-service-1)
docker compose up -d --force-recreate --no-deps --wait conductores-service
despues=$(docker inspect -f '{{.State.StartedAt}}' reparto-ms-pedidos-service-1)
[ "$antes" = "$despues" ] && echo "pedidos reiniciado: no" || echo "pedidos reiniciado: si"
```

```salida
pedidos reiniciado: no
```

#### Comprueba que funciona

1. Tres URL de base distintas.
2. `201` al crear y `503` al confirmar.
3. `pedidos reiniciado: no`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos: ¿son servicios de verdad?», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si dos servicios apuntan a la misma base, ese es el primer arreglo: cada uno con la suya, y lo que necesite del otro, por API o por eventos.

---

### Tema 2: El sistema viejo y la fachada · Experto · 25 min

#### Explicación

**Strangler Fig** (higuera estranguladora) es migrar por partes: delante del sistema viejo se pone una **fachada** que recibe todas las peticiones y decide quién atiende cada una. Al principio, todas van al viejo.

Para practicar, hace de monolito una copia de `conductores-service` con su propia base y fuera de Eureka. En tu trabajo ese lugar lo ocupa la aplicación antigua. La fachada es otro contenedor de la imagen del gateway, con otra configuración.

#### Ejemplos

```animacion
ms17-fachada
```

```mermaid
flowchart LR
  c[cliente] --> f[fachada :8088]
  f -->|lecturas y altas| m[monolito]
  f -.->|después| n[conductores-service]
  m --> dbm[(base vieja)]
  n --> dbn[(base nueva)]
```

**Archivo — `compose.strangler.yaml`**

<details>
<summary>Red de seguridad: ver código completo (48 líneas)</summary>

```yaml
services:
  # La base del sistema viejo. wal_level=logical permite copiar sus cambios
  postgres-monolito:
    image: postgres:17-alpine
    command: ['postgres', '-c', 'wal_level=logical']
    environment:
      POSTGRES_DB: monolito
      POSTGRES_USER: conductores
      POSTGRES_PASSWORD: conductores
    healthcheck:
      test: ['CMD', 'pg_isready', '-U', 'conductores', '-d', 'monolito']
      interval: 5s
      retries: 40

  # Hace de monolito: el mismo código de conductores, pero con la base vieja y fuera de Eureka
  monolito:
    image: reparto/conductores-service:0.0.1
    environment:
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres-monolito:5432/monolito
      EUREKA_CLIENT_ENABLED: 'false'
      SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_JWK_SET_URI: http://auth-service:9000/oauth2/jwks
    healthcheck:
      test: ['CMD', 'nc', '-z', 'localhost', '8082']
      interval: 5s
      retries: 40
    depends_on:
      postgres-monolito:
        condition: service_healthy

  # La puerta por la que entran los clientes: decide quién atiende cada petición
  fachada:
    image: reparto/gateway:0.0.1
    ports:
      - '8088:8080'
    volumes:
      - ./fachada.yml:/fachada.yml:ro
    environment:
      SPRING_CONFIG_LOCATION: file:/fachada.yml
      PESO_NUEVO: ${PESO_NUEVO:-0}
      PESO_VIEJO: ${PESO_VIEJO:-100}
      DUENO_ESCRITURA: ${DUENO_ESCRITURA:-http://monolito:8082}
    healthcheck:
      test: ['CMD', 'nc', '-z', 'localhost', '8080']
      interval: 5s
      retries: 40
    depends_on:
      monolito:
        condition: service_healthy
```

</details>

**Archivo — `fachada.yml`**

```yaml
spring:
  application:
    name: fachada
  cloud:
    gateway:
      server:
        webflux:
          routes:
            # Lecturas repartidas: las dos rutas comparten el grupo "lectura"
            - id: lectura-nuevo
              uri: http://conductores-service:8082
              predicates:
                - Path=/conductores/**
                - Method=GET
                - Weight=lectura, ${PESO_NUEVO}
              filters:
                - AddResponseHeader=X-Atendido-Por, nuevo
            - id: lectura-monolito
              uri: http://monolito:8082
              predicates:
                - Path=/conductores/**
                - Method=GET
                - Weight=lectura, ${PESO_VIEJO}
              filters:
                - AddResponseHeader=X-Atendido-Por, monolito
            # Escrituras: un solo destino, nunca repartidas
            - id: escritura
              uri: ${DUENO_ESCRITURA}
              predicates:
                - Path=/conductores/**
                - Method=POST
server:
  port: 8080
eureka:
  client:
    enabled: false
management:
  tracing:
    enabled: false
```

**Archivo — `contar.sh`**

```bash
# hace 100 lecturas por la fachada y cuenta quién respondió cada una
ANA=$(curl -s -u ana:clave-ana -d grant_type=client_credentials -d 'scope=pedidos:read pedidos:write' localhost:9000/oauth2/token |
  python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])')
for i in $(seq 100); do
  curl -s -D - -o /dev/null -H "Authorization: Bearer $ANA" localhost:8088/conductores | grep -iE '^HTTP|^x-atendido' | tr -d '\r' | tr '\n' ' '; echo
done | sort | uniq -c
```

**Archivo — `comparar.sh`**

```bash
# las dos bases deben dar la misma línea: cuántos conductores y una huella de su contenido
for db in "postgres-monolito monolito" "postgres-conductores conductores"; do
  set -- $db
  printf '%-22s ' $1
  docker compose -f compose.yaml -f compose.strangler.yaml exec -T $1 psql -U conductores -d $2 -tAc \
    "select count(*) || ' filas, huella ' || coalesce(left(md5(string_agg(id||nombre||placa, ',' order by id)), 12), '-') from conductores"
done
```

Arranca y da de alta cinco conductores a través de la fachada:

```bash
DC="docker compose -f compose.yaml -f compose.strangler.yaml"
$DC up -d --wait

for n in 1 2 3 4 5; do
  pide -d "{\"nombre\":\"Conductor $n\",\"placa\":\"LEG00$n\"}" localhost:8088/conductores
done
```

```salida
{"id":1,"nombre":"Conductor 1","placa":"LEG001"} -> 201
...
{"id":5,"nombre":"Conductor 5","placa":"LEG005"} -> 201
```

```bash
bash contar.sh
bash comparar.sh
```

```salida
    100 HTTP/1.1 200 OK X-Atendido-Por: monolito
postgres-monolito      5 filas, huella 78f81b0adefa
postgres-conductores   0 filas, huella -
```

#### Comprueba que funciona

1. Las 100 lecturas dicen `X-Atendido-Por: monolito`.
2. La base nueva tiene 0 filas.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El sistema viejo y la fachada», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** un `404` en el puerto 8088 significa que la fachada no leyó su archivo: revisa la línea `volumes` y `SPRING_CONFIG_LOCATION`.

---

### Tema 3: Copiar los datos sin tocar el monolito · Experto · 30 min

#### Explicación

El servicio nuevo no puede atender con la base vacía. **CDC** (captura de cambios) lee el registro interno de la base vieja y repite cada alta, cambio o borrado en la nueva. El monolito sigue siendo el único que escribe.

Son dos conectores: Debezium, que ya usas desde el capítulo 9, publica los cambios en Kafka; el conector JDBC los escribe en la base nueva.

#### Ejemplos

```animacion
ms17-cdc
```

**Archivo — `legado-origen.json`**

```json
{
  "name": "legado-origen",
  "config": {
    "connector.class": "io.debezium.connector.postgresql.PostgresConnector",
    "plugin.name": "pgoutput",
    "database.hostname": "postgres-monolito",
    "database.port": "5432",
    "database.user": "conductores",
    "database.password": "conductores",
    "database.dbname": "monolito",
    "topic.prefix": "legado",
    "slot.name": "debezium_legado",
    "publication.name": "dbz_legado",
    "publication.autocreate.mode": "filtered",
    "table.include.list": "public.conductores",
    "key.converter": "org.apache.kafka.connect.json.JsonConverter",
    "value.converter": "org.apache.kafka.connect.json.JsonConverter"
  }
}
```

**Archivo — `legado-destino.json`**

```json
{
  "name": "legado-destino",
  "config": {
    "connector.class": "io.debezium.connector.jdbc.JdbcSinkConnector",
    "connection.url": "jdbc:postgresql://postgres-conductores:5432/conductores",
    "connection.username": "conductores",
    "connection.password": "conductores",
    "topics": "legado.public.conductores",
    "collection.name.format": "conductores",
    "insert.mode": "upsert",
    "primary.key.mode": "record_key",
    "primary.key.fields": "id",
    "delete.enabled": "true",
    "key.converter": "org.apache.kafka.connect.json.JsonConverter",
    "value.converter": "org.apache.kafka.connect.json.JsonConverter"
  }
}
```

**Archivo — `estado.sh`**

```bash
# estado de un conector: bash estado.sh legado-destino
curl -s localhost:8085/connectors/$1/status | python3 -c '
import sys, json
d = json.load(sys.stdin)
print(d["name"], "conector", d["connector"]["state"], "| tarea", d["tasks"][0]["state"])'
```

```bash
for f in legado-origen legado-destino; do
  curl -s -o /dev/null -w "$f %{http_code}\n" -X POST -H 'Content-Type: application/json' -d @$f.json localhost:8085/connectors
done
sleep 45
bash estado.sh legado-destino
bash comparar.sh
```

```salida
legado-origen 201
legado-destino 201
legado-destino conector RUNNING | tarea RUNNING
postgres-monolito      5 filas, huella 78f81b0adefa
postgres-conductores   0 filas, huella -
```

Dice `RUNNING` y no ha copiado nada. El motivo está en el log:

```bash
$DC logs connect | grep -m1 -oE 'ERROR: cannot insert a non-DEFAULT value into column "id"'
```

```salida
ERROR: cannot insert a non-DEFAULT value into column "id"
```

La tabla nueva tiene `id generated always`: solo PostgreSQL puede poner el número. Hay que permitir que venga de fuera y reiniciar la tarea:

```bash
docker compose exec -T postgres-conductores psql -U conductores -d conductores -c 'ALTER TABLE conductores ALTER COLUMN id SET GENERATED BY DEFAULT'
curl -s -w 'reinicio %{http_code}\n' -X POST localhost:8085/connectors/legado-destino/tasks/0/restart
sleep 10
bash comparar.sh
```

```salida
ALTER TABLE
reinicio 204
postgres-monolito      5 filas, huella 78f81b0adefa
postgres-conductores   5 filas, huella 78f81b0adefa
```

#### Comprueba que funciona

1. Las dos bases dan el mismo número de filas y la misma huella.
2. Un alta nueva por la fachada aparece en las dos al repetir `bash comparar.sh`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Copiar los datos sin tocar el monolito», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** no te fíes del estado del conector: compara los datos. Si siguen distintos, mira `$DC logs connect`.

---

### Tema 4: Desviar lecturas poco a poco, y volver · Experto · 20 min

#### Explicación

Con los datos copiados se prueban las **lecturas**: primero una parte pequeña. El predicado `Weight` reparte entre las rutas que comparten el nombre de grupo, aquí `lectura`, según su peso.

El reparto es al azar, así que con 10 y 90 no salen exactamente 10 de cada 100. Volver atrás es arrancar la fachada con los pesos de antes: no se compila nada.

#### Ejemplos

```animacion
ms17-pesos
```

```bash
PESO_NUEVO=10 PESO_VIEJO=90 $DC up -d --wait fachada
bash contar.sh
```

```salida
     90 HTTP/1.1 200 OK X-Atendido-Por: monolito
     10 HTTP/1.1 200 OK X-Atendido-Por: nuevo
```

Para volver atrás, sin las variables, se aplican los valores por defecto (0 y 100):

```bash
$DC up -d --wait fachada
bash contar.sh
```

```salida
    100 HTTP/1.1 200 OK X-Atendido-Por: monolito
```

En una migración real subirías por escalones (10, 50, 100) mirando errores y p95 en cada uno.

#### Comprueba que funciona

1. Con 10 y 90, el servicio nuevo atiende alrededor de 10 de cada 100.
2. Tras volver, ninguno.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Desviar lecturas poco a poco, y volver», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si ves errores `503` en las del nuevo, comprueba que `conductores-service` esté `healthy`.

---

### Tema 5: El corte: cambiar quién escribe · Experto · 25 min

#### Explicación

Las escrituras no se reparten: **un solo sistema escribe en cada momento**. Si los dos aceptan altas, cada base tiene datos que la otra no, y no hay forma automática de juntarlas.

El corte tiene un orden. Se detienen las altas unos segundos, se confirma que las bases coinciden, se apaga la copia, se ajusta el contador de `id` de la base nueva y por último se cambia el destino. El contador importa: las filas copiadas no lo movieron.

#### Ejemplos

```animacion
ms17-corte
```

**Archivo — `corte.sh`**

```bash
# corte: el servicio nuevo pasa a ser el único que escribe. Hazlo sin altas entrando.
set -e
DC="docker compose -f compose.yaml -f compose.strangler.yaml"
[ "$(bash comparar.sh | awk '{print $2, $5}' | uniq | wc -l)" -eq 1 ] || { echo 'las bases no coinciden: no se corta'; exit 1; }
# 1. se apaga la copia, para que la base vieja no pueda pisar a la nueva
for c in legado-origen legado-destino; do curl -s -X DELETE localhost:8085/connectors/$c; done
$DC exec -T postgres-monolito psql -U conductores -d monolito -tAc "select pg_drop_replication_slot('debezium_legado')" >/dev/null
# 2. el contador de id de la base nueva se pone después del último copiado
docker compose exec -T postgres-conductores psql -U conductores -d conductores -tAc \
  "select 'siguiente id: ' || setval(pg_get_serial_sequence('conductores','id'), max(id)) + 1 from conductores"
# 3. lecturas y escrituras, al servicio nuevo
DUENO_ESCRITURA=http://conductores-service:8082 PESO_NUEVO=100 PESO_VIEJO=0 $DC up -d --wait fachada >/dev/null 2>&1
echo 'corte hecho'
```

```bash
bash corte.sh
```

```salida
siguiente id: 6
corte hecho
```

```bash
pide -d '{"nombre":"Conductor 6","placa":"LEG006"}' localhost:8088/conductores
bash comparar.sh
```

```salida
{"id":6,"nombre":"Conductor 6","placa":"LEG006"} -> 201
postgres-monolito      5 filas, huella 78f81b0adefa
postgres-conductores   6 filas, huella 5ed528a88f7b
```

El alta 6 solo existe en la base nueva. Desde aquí, volver al monolito perdería datos: para poder regresar habría que copiar en sentido contrario antes del corte.

#### Comprueba que funciona

1. El alta responde `201` con `id` 6.
2. La base vieja se queda en 5 filas.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El corte: cambiar quién escribe», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** un `500` con `duplicate key` en los logs de `conductores-service` indica que no se ajustó el contador. Ejecuta la línea del `setval` del script.

---

### Tema 6: El error más común: grupos Weight distintos · Experto · 10 min

#### Explicación

`Weight` necesita un nombre de grupo, y el reparto se calcula **dentro de cada grupo**. Si las dos rutas no lo comparten, cada una es la única de su grupo y se lleva el 100 % del suyo.

No hay ningún error al arrancar. Todo el tráfico va a la primera ruta del archivo, aunque su peso sea 10.

#### Ejemplos

```animacion
ms17-error
```

En `fachada.yml`, cambia solo en la primera ruta `Weight=lectura` por `Weight=lectura-nuevo`:

```bash
PESO_NUEVO=10 PESO_VIEJO=90 $DC up -d --wait --force-recreate fachada
bash contar.sh
```

```salida
    100 HTTP/1.1 200 OK X-Atendido-Por: nuevo
```

Pediste un 10 % y el servicio nuevo recibió todo.

#### Comprueba que funciona

1. Al devolver el nombre `lectura` y repetir con `--force-recreate`, vuelve a ser cerca del 10 %.
2. Para terminar: `$DC down -v`.

**Rompe y comprueba · 2 min:** cambia el destino `lectura` en `fachada.yml`, recrea la fachada con `--force-recreate` y ejecuta `contar.sh`. Verás desplazarse el porcentaje de tráfico hacia el otro backend; vuelve a dejar `lectura`.

**Si no ves eso:** recuerda `--force-recreate`: cambiar el archivo montado no reinicia el contenedor.

---

**Para ir más allá:** [Strangler Fig Application, de Martin Fowler](https://martinfowler.com/bliki/StranglerFigApplication.html).

### Tema 7: Canary y blue-green: publicar sin riesgo · Experto · 40 min

#### Explicación

Reemplazar de golpe la versión vieja expone a todos a un error. En **canary** la nueva recibe un porcentaje pequeño y se aumenta si las métricas están bien. En **blue-green** hay dos entornos completos y el tráfico cambia de uno a otro de una vez, con vuelta atrás inmediata.

Las dos versiones conviven: la base de datos y los eventos deben servir a ambas (expand & contract). Aquí la puerta es nginx con pesos; un gateway o un service mesh hacen lo mismo.

#### Ejemplos

```animacion
msx-canary
```

**Preparación**

```bash
mkdir -p ~/ms-extra/canary && cd ~/ms-extra/canary
mkdir -p conf
```

`compose.yaml`

```yaml
services:
  azul:
    image: hashicorp/http-echo:1.0
    command: ["-text=v1"]
  verde:
    image: hashicorp/http-echo:1.0
    command: ["-text=v2"]
  puerta:
    image: nginx:1.30-alpine
    ports: ["8090:80"]
    volumes: ["./conf:/etc/nginx/conf.d:ro"]
    depends_on: [azul, verde]
```

`conf/default.conf`

```nginx
upstream app {
    server azul:5678 weight=9;
    server verde:5678 weight=1;
}
server {
    listen 80;
    location / { proxy_pass http://app; }
}
```

```bash
docker compose up -d
sleep 3
contar(){ for i in $(seq 100); do curl -s localhost:8090; done | sort | uniq -c; }
contar
sed 's/azul:5678 weight=9;/azul:5678 down;/' conf/default.conf > tmp && cat tmp > conf/default.conf
docker compose exec -T puerta nginx -s reload
sleep 2
contar
```

```salida
     90 v1
     10 v2
...
    100 v2
```

Al terminar: `docker compose down`.

#### Comprueba que funciona

1. El reparto es exacto 90/10 y luego todo va a `v2`.
2. **Rompe y comprueba · 3 min:** pon `weight=0` en `verde` y recarga: nginx responde `invalid parameter` y **sigue con la configuración anterior**.

**Si no ves eso:** si salen 100 `v1`, comprueba con `docker compose ps` que `verde` está arriba: nginx lo saca solo cuando falla.

## Autoevaluación del capítulo

```practica
id: ms17-strangler
pregunta: El patrón Strangler Fig migra un monolito a microservicios...
opciones:
- Reescribiendo todo de una vez
- [x] Reemplazando funcionalidad poco a poco, mientras el monolito sigue vivo, hasta "estrangularlo"
- Apagando el monolito el primer día
- Sin tocar el monolito nunca
pista: Como la higuera que envuelve al árbol hasta reemplazarlo.
paso: Reescribir todo de golpe es arriesgadísimo.
paso: Strangler desvía funciones una a una a servicios nuevos, hasta retirar el monolito.
```

```practica
id: ms17-incremental
pregunta: La ventaja principal de una migración incremental es...
opciones:
- Que es más barata siempre
- [x] Reducir el riesgo: cada paso es pequeño, reversible y verificable en producción
- Que no necesita pruebas
- Que evita el API Gateway
pista: Pasos chicos, riesgo chico.
paso: Un cambio enorme de una vez es difícil de revertir si falla.
paso: Incremental permite avanzar, verificar y volver atrás por partes.
```
