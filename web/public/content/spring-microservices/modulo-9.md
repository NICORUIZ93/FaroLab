# Módulo 9: Patrón Transactional Outbox y Debezium CDC

**Objetivo:** que ningún evento de `pedidos-service` se pierda: guardar el pedido y su aviso en la misma transacción de PostgreSQL, y dejar que Debezium lo publique en Kafka.

**Para practicar:** el proyecto `reparto-ms` como quedó en el capítulo 8, con Docker encendido, `curl` y `python3`. Cada servicio corre en su propia terminal; al cambiar su código lo detienes con Ctrl+C y lo vuelves a arrancar.

**Si un aviso tarda:** justo después de levantar todo desde cero, notificaciones puede demorar hasta 5 minutos en mostrar los primeros avisos, porque empezó a escuchar antes de que el tópico tuviera todas sus particiones. No se pierden; el capítulo 21 lo corrige.

**Vienes de:** [Módulo 8: Observabilidad distribuida: métricas, trazas y logs](/curso/spring-microservices/8).

**Sigues con:** [Módulo 10: Consumidores idempotentes y deduplicación transaccional](/curso/spring-microservices/10).

## Aprende construyendo

### Tema 1: Dónde estamos · Experto · 20 min

#### Explicación

Desde el capítulo 3, `pedidos-service` guarda el pedido en PostgreSQL y, después de confirmar, publica `PedidoCreado` en Kafka. Son dos escrituras en dos sistemas distintos: una **escritura dual** (*dual write*). Si la segunda falla, la primera ya no se puede deshacer.

El pedido queda guardado y `notificaciones-service` nunca se entera. Nadie recibe un error.

#### Ejemplos

```animacion
ms09-donde-estamos
```

**Ejemplo 1 · Apaga Kafka y crea un pedido**

Levanta los contenedores y, en tres terminales, los tres servicios (si Eureka no está arrancado verás avisos de conexión; aquí no importan):

```bash
docker compose up -d
./gradlew :auth-service:bootRun              # terminal 1
./gradlew :pedidos-service:bootRun           # terminal 2
./gradlew :notificaciones-service:bootRun    # terminal 3
```

Pide el token (dura 5 minutos; si recibes 401, repite el bloque):

```bash
token() {
  curl -s -u "$1:clave-$1" -d grant_type=client_credentials -d "scope=$2" localhost:9000/oauth2/token |
    python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])'
}
ANA=$(token ana 'pedidos:read pedidos:write')
```

Crea un pedido con Kafka encendido, apágalo con `docker compose stop kafka` y crea otro. Ten paciencia con el segundo:

```salida
$ curl -s -X POST localhost:8081/pedidos -H "Authorization: Bearer $ANA" -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}' -w ' -> %{http_code} en %{time_total}s\n'
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","conductorId":null,"conductor":null} -> 201 en 0.554641s

$ curl -s -X POST localhost:8081/pedidos -H "Authorization: Bearer $ANA" -H 'Content-Type: application/json' -d '{"cliente":"Luis Peña","direccion":"Calle 80 # 15-20","valor":18000}' -w ' -> %{http_code} en %{time_total}s\n'
{"id":2,"cliente":"Luis Peña","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","conductorId":null,"conductor":null} -> 201 en 120.021760s
```

Tardó dos minutos en responder y respondió **201**: «creado». En la terminal de `pedidos-service` está lo que pasó con el evento (mensaje recortado):

```salida
$ ./gradlew :pedidos-service:bootRun
ERROR [pedidos-service] Exception thrown when sending a message with key='2' and payload='PedidoCreado[version=2, pedidoId=2, cliente=Luis Peña, direccion=Calle 80 # 15-20, valor=18000]' to topic pedidos:
ERROR [pedidos-service] TransactionSynchronization.afterCompletion threw exception
```

Enciende Kafka con `docker compose start kafka`. El pedido de Luis está en la base, pero su aviso no llegará nunca:

```salida
$ docker compose exec -T postgres-pedidos psql -U pedidos -d pedidos -c "SELECT id, cliente, estado FROM pedidos ORDER BY id"
 id |  cliente  | estado
----+-----------+--------
  1 | Ana Gómez | CREADO
  2 | Luis Peña | CREADO
(2 rows)
```

#### Comprueba que funciona

1. Repite la prueba y mira la terminal de `notificaciones-service`. Debes ver: `Aviso a Ana Gómez` y ningún aviso para Luis.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el segundo pedido respondió al instante, Kafka seguía encendido. Si no aparece ningún aviso, `notificaciones-service` no está arrancado.

### Tema 2: Diseñar la tabla y entidad `OutboxEvent` en `pedidos-service` · Experto · 25 min

#### Explicación

El patrón **Transactional Outbox** (bandeja de salida) cambia el segundo destino: en vez de enviar a Kafka, anotas el evento en una tabla de **la misma base** que el pedido. Guardar en dos tablas sí cabe en una sola transacción. Otro proceso lleva después esas filas a Kafka.

Cada fila dice de qué habla (`aggregate_type`), cuál (`aggregate_id`, que será la clave en Kafka para conservar el orden de cada pedido), qué pasó (`event_type`) y los datos (`payload`). El `id` permite reconocer un evento repetido.

#### Ejemplos

```animacion
ms09-tabla
```

**Ejemplo 1 · La migración, la entidad y el repositorio**

`pedidos-service/src/main/resources/db/migration/V4__outbox.sql`

```sql
-- Los eventos se guardan en la misma base que los pedidos, en la misma transacción
CREATE TABLE outbox_events (
    id             uuid         PRIMARY KEY,
    aggregate_type varchar(50)  NOT NULL,   -- de qué cosa habla: Pedido
    aggregate_id   varchar(50)  NOT NULL,   -- cuál: el id del pedido (será la clave en Kafka)
    event_type     varchar(50)  NOT NULL,   -- qué pasó: pedidoCreado, pedidoEntregado
    payload        text         NOT NULL,   -- el evento en JSON
    created_at     timestamptz  NOT NULL DEFAULT now()
);
```

`pedidos-service/src/main/java/co/reparto/pedidos/evento/OutboxEvent.java`

<details>
<summary>Red de seguridad: ver código completo (45 líneas)</summary>

```java
package co.reparto.pedidos.evento;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

/** Un evento pendiente de publicar, guardado como una fila más. */
@Entity
@Table(name = "outbox_events")
public class OutboxEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "aggregate_type")
    private String aggregateType;

    @Column(name = "aggregate_id")
    private String aggregateId;

    @Column(name = "event_type")
    private String eventType;

    private String payload;

    @Column(name = "created_at")
    private Instant createdAt;

    protected OutboxEvent() {
    }

    public OutboxEvent(String aggregateType, String aggregateId, String eventType, String payload) {
        this.aggregateType = aggregateType;
        this.aggregateId = aggregateId;
        this.eventType = eventType;
        this.payload = payload;
        this.createdAt = Instant.now();
    }
}
```

</details>

`pedidos-service/src/main/java/co/reparto/pedidos/evento/OutboxRepository.java`

```java
package co.reparto.pedidos.evento;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OutboxRepository extends JpaRepository<OutboxEvent, UUID> {
}
```

Reinicia `pedidos-service`: Flyway crea la tabla. Compruébalo:

```salida
$ docker compose exec -T postgres-pedidos psql -U pedidos -d pedidos -c "\d outbox_events"
                        Table "public.outbox_events"
     Column     |           Type           | Collation | Nullable | Default
----------------+--------------------------+-----------+----------+---------
 id             | uuid                     |           | not null |
 aggregate_type | character varying(50)    |           | not null |
 aggregate_id   | character varying(50)    |           | not null |
 event_type     | character varying(50)    |           | not null |
 payload        | text                     |           | not null |
 created_at     | timestamp with time zone |           | not null | now()
Indexes:
    "outbox_events_pkey" PRIMARY KEY, btree (id)
```

#### Comprueba que funciona

1. Ejecuta el `psql` anterior. Debes ver: las seis columnas y la clave primaria.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Diseñar la tabla y entidad `OutboxEvent` en `pedidos-service`», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si dice `Did not find any relation`, la migración no corrió: revisa que el archivo se llame `V4__outbox.sql`, con dos guiones bajos.

### Tema 3: Atomicidad local con `@Transactional` en `PedidoService` · Experto · 25 min

#### Explicación

`PedidoService.crear` ya es `@Transactional` y ya publica el evento interno `PedidoCreado`. Un `@EventListener` corre en el acto, en el mismo hilo: lo que guarde entra en la **misma transacción**. Si algo falla, PostgreSQL revierte el pedido y el evento juntos.

`PedidoService` no cambia. Desaparece `PublicadorKafka`, que era quien escribía en el segundo sistema.

#### Ejemplos

```animacion
ms09-atomicidad
```

**Ejemplo 1 · Guardar el evento en vez de enviarlo**

`pedidos-service/src/main/java/co/reparto/pedidos/evento/RegistroOutbox.java`

```java
package co.reparto.pedidos.evento;

import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

/** Escribe cada evento en outbox_events, dentro de la transacción que lo produjo. */
@Component
public class RegistroOutbox {

    private final OutboxRepository outbox;
    private final JsonMapper json;

    public RegistroOutbox(OutboxRepository outbox, JsonMapper json) {
        this.outbox = outbox;
        this.json = json;
    }

    // @EventListener corre en el acto, en el mismo hilo y la misma transacción
    @EventListener
    public void alCrear(PedidoCreado evento) {
        guardar(evento.pedidoId(), "pedidoCreado", evento);
    }

    @EventListener
    public void alEntregar(PedidoEntregado evento) {
        guardar(evento.pedidoId(), "pedidoEntregado", evento);
    }

    private void guardar(long pedidoId, String tipo, Object evento) {
        outbox.save(new OutboxEvent("Pedido", String.valueOf(pedidoId), tipo, json.writeValueAsString(evento)));
    }
}
```

Borra `PublicadorKafka.java`, y en `application.yml` quita el bloque `producer:` de `spring.kafka`, que ya no se usa.

**Ejemplo 2 · Provoca un fallo a mitad**

Agrega al final del método `guardar`, después de `outbox.save(...)`:

```java
        throw new IllegalStateException("Fallo simulado");
```

Reinicia `pedidos-service`, crea un pedido y cuenta las filas:

```salida
$ curl -s -X POST localhost:8081/pedidos -H "Authorization: Bearer $ANA" -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}' -w ' -> %{http_code} en %{time_total}s\n'
{"timestamp":"2026-12-25T03:55:38.287Z","status":500,"error":"Internal Server Error","path":"/pedidos"} -> 500 en 0.424597s

$ docker compose exec -T postgres-pedidos psql -U pedidos -d pedidos -c "SELECT (SELECT count(*) FROM pedidos) AS pedidos, (SELECT count(*) FROM outbox_events) AS eventos"
 pedidos | eventos
---------+---------
       0 |       0
(1 row)
```

Ninguna de las dos quedó. Quita la línea, reinicia y repite:

```salida
$ curl -s -X POST localhost:8081/pedidos -H "Authorization: Bearer $ANA" -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}' -w ' -> %{http_code} en %{time_total}s\n'
{"id":2,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","conductorId":null,"conductor":null} -> 201 en 0.248774s

$ docker compose exec -T postgres-pedidos psql -U pedidos -d pedidos -c "SELECT (SELECT count(*) FROM pedidos) AS pedidos, (SELECT count(*) FROM outbox_events) AS eventos"
 pedidos | eventos
---------+---------
       1 |       1
(1 row)
```

El pedido tiene `id` 2: PostgreSQL no devuelve a la secuencia los números de una transacción revertida.

#### Comprueba que funciona

1. Con el fallo puesto, las dos cuentas dan 0; sin él, las dos dan 1.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Atomicidad local con `@Transactional` en `PedidoService`», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si queda un pedido sin evento, el listener usa `@TransactionalEventListener`, que corre **después** de confirmar: debe ser `@EventListener`.

### Tema 4: Prueba en caliente: `bootRun` y la tabla `outbox_events` con Kafka apagado · Experto · 20 min

#### Explicación

Repite la prueba del tema 1. Ahora crear un pedido no habla con Kafka, así que su caída no debería notarse: ni demora, ni evento perdido. El evento espera en la tabla hasta que alguien lo publique.

#### Ejemplos

```animacion
ms09-prueba
```

**Ejemplo 1 · Kafka apagado**

Ejecuta `docker compose stop kafka` y crea un pedido:

```salida
$ curl -s -X POST localhost:8081/pedidos -H "Authorization: Bearer $ANA" -H 'Content-Type: application/json' -d '{"cliente":"Luis Peña","direccion":"Calle 80 # 15-20","valor":18000}' -w ' -> %{http_code} en %{time_total}s\n'
{"id":3,"cliente":"Luis Peña","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","conductorId":null,"conductor":null} -> 201 en 0.015527s

$ docker compose exec -T postgres-pedidos psql -U pedidos -d pedidos -c "SELECT aggregate_type, aggregate_id, event_type, payload FROM outbox_events ORDER BY created_at"
 aggregate_type | aggregate_id |  event_type  |                                            payload
----------------+--------------+--------------+-----------------------------------------------------------------------------------------------
 Pedido         | 2            | pedidoCreado | {"version":2,"pedidoId":2,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}
 Pedido         | 3            | pedidoCreado | {"version":2,"pedidoId":3,"cliente":"Luis Peña","direccion":"Calle 80 # 15-20","valor":18000}
(2 rows)
```

Respondió en milisegundos, no en dos minutos, y el evento está guardado. Los avisos todavía no llegan a nadie: falta quien publique. Enciende Kafka con `docker compose start kafka`.

#### Comprueba que funciona

1. Con Kafka apagado, crea un pedido y consulta `outbox_events`. Debes ver: respuesta inmediata y una fila nueva.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Prueba en caliente: `bootRun` y la tabla `outbox_events` con Kafka apagado», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si tarda, `PublicadorKafka` sigue en el proyecto.

### Tema 5: Debezium CDC Outbox EventRouter sobre el WAL de PostgreSQL · Experto · 45 min

#### Explicación

**Debezium** hace **CDC** (*Change Data Capture*): lee el **WAL** (*Write-Ahead Log*), el diario donde PostgreSQL anota cada cambio antes de aplicarlo. Así ve cada fila nueva sin consultar la tabla una y otra vez.

Debezium corre dentro de **Kafka Connect**, un programa que conecta Kafka con otros sistemas. PostgreSQL recuerda hasta dónde leyó con un **slot de replicación**. El **EventRouter** convierte cada fila en el mensaje que tus consumidores ya esperan.

```mermaid
flowchart LR
    ped["pedidos-service"] -->|"1 transacción"| pg[("PostgreSQL: pedidos + outbox_events")]
    pg -->|"WAL"| deb["Kafka Connect + Debezium (nuevo)"]
    deb -->|"topic pedidos"| kaf["Kafka"]
    kaf --> no["notificaciones-service"]
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class deb nuevo
```

#### Ejemplos

```animacion
ms09-debezium
```

**Ejemplo 1 · Preparar PostgreSQL, Kafka y Connect**

En `compose.yaml`, PostgreSQL necesita `wal_level=logical`:

```yaml
  postgres-pedidos:
    image: 'postgres:17-alpine'
    # logical: el WAL guarda lo suficiente para reconstruir cada fila insertada
    command: ['postgres', '-c', 'wal_level=logical']
    environment:
      - 'POSTGRES_DB=pedidos'
      - 'POSTGRES_USER=pedidos'
      - 'POSTGRES_PASSWORD=pedidos'
    ports:
      - '5433:5432'
```

Reemplaza el servicio `kafka` y agrega `connect`:

```yaml
  kafka:
    image: 'apache/kafka:4.1.1'
    ports:
      - '9092:9092'
    environment:
      # Dos puertas: localhost:9092 para tus servicios y kafka:19092 para otros contenedores
      KAFKA_NODE_ID: 1
      KAFKA_PROCESS_ROLES: broker,controller
      KAFKA_LISTENERS: HOST://:9092,INTERNO://:19092,CONTROLLER://:9093
      KAFKA_ADVERTISED_LISTENERS: HOST://localhost:9092,INTERNO://kafka:19092
      KAFKA_LISTENER_SECURITY_PROTOCOL_MAP: HOST:PLAINTEXT,INTERNO:PLAINTEXT,CONTROLLER:PLAINTEXT
      KAFKA_INTER_BROKER_LISTENER_NAME: INTERNO
      KAFKA_CONTROLLER_LISTENER_NAMES: CONTROLLER
      KAFKA_CONTROLLER_QUORUM_VOTERS: 1@localhost:9093
      KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 1
      KAFKA_TRANSACTION_STATE_LOG_REPLICATION_FACTOR: 1
      KAFKA_TRANSACTION_STATE_LOG_MIN_ISR: 1
  connect:
    # Kafka Connect con los conectores de Debezium ya instalados
    image: 'quay.io/debezium/connect:3.3.1.Final'
    depends_on: [kafka, postgres-pedidos]
    ports:
      - '8085:8083'     # API REST para crear y consultar conectores
    environment:
      BOOTSTRAP_SERVERS: kafka:19092
      GROUP_ID: reparto-connect
      CONFIG_STORAGE_TOPIC: connect-configs
      OFFSET_STORAGE_TOPIC: connect-offsets
      STATUS_STORAGE_TOPIC: connect-status
```

Ejecuta `docker compose up -d`. La primera vez descarga la imagen de Debezium (unos 700 MB) y tarda cerca de un minuto en estar lista.

**Ejemplo 2 · Crear el conector**

Guarda este archivo en la raíz de `reparto-ms`:

`pedidos-outbox.json`

```json
{
  "name": "pedidos-outbox",
  "config": {
    "connector.class": "io.debezium.connector.postgresql.PostgresConnector",
    "plugin.name": "pgoutput",
    "database.hostname": "postgres-pedidos",
    "database.port": "5432",
    "database.user": "pedidos",
    "database.password": "pedidos",
    "database.dbname": "pedidos",
    "topic.prefix": "reparto",
    "slot.name": "debezium_pedidos",
    "publication.autocreate.mode": "filtered",
    "table.include.list": "public.outbox_events",
    "tombstones.on.delete": "false",

    "transforms": "outbox",
    "transforms.outbox.type": "io.debezium.transforms.outbox.EventRouter",
    "transforms.outbox.route.by.field": "aggregate_type",
    "transforms.outbox.route.topic.replacement": "pedidos",
    "transforms.outbox.table.field.event.key": "aggregate_id",
    "transforms.outbox.table.fields.additional.placement": "event_type:header:__TypeId__",
    "transforms.outbox.table.expand.json.payload": "true",

    "key.converter": "org.apache.kafka.connect.storage.StringConverter",
    "value.converter": "org.apache.kafka.connect.json.JsonConverter",
    "value.converter.schemas.enable": "false",
    "header.converter": "org.apache.kafka.connect.storage.StringConverter"
  }
}
```

| Opción | Para qué |
|---|---|
| `table.include.list` | Solo mira la tabla outbox |
| `route.topic.replacement` | Publica en el tópico `pedidos` |
| `table.field.event.key` | La clave del mensaje es el id del pedido |
| `additional.placement` | Pone `event_type` en la cabecera `__TypeId__`, que `notificaciones-service` usa para elegir la clase |
| `expand.json.payload` | Envía el JSON como objeto, no como texto |

Con `auth-service`, `pedidos-service` y `notificaciones-service` arrancados, crea un pedido, registra el conector y mira su estado:

```salida
$ curl -s -X POST localhost:8085/connectors -H 'Content-Type: application/json' -d @pedidos-outbox.json -o /dev/null -w '%{http_code}\n'
201

$ curl -s localhost:8085/connectors/pedidos-outbox/status
{"name":"pedidos-outbox","connector":{"state":"RUNNING","worker_id":"172.19.0.8:8083","version":"3.3.1.Final"},"tasks":[{"id":0,"state":"RUNNING","worker_id":"172.19.0.8:8083","version":"3.3.1.Final"}],"type":"source"}

$ grep Aviso /tmp/ms/c8-notificaciones-service.log
Aviso a Ana Gómez: recibimos tu pedido 1 para Calle 80 # 15-20

$ docker compose exec -T postgres-pedidos psql -U pedidos -d pedidos -c "SELECT slot_name, active, wal_status, pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) AS atraso FROM pg_replication_slots"
    slot_name     | active | wal_status |  atraso
------------------+--------+------------+-----------
 debezium_pedidos | t      | reserved   | 152 bytes
(1 row)
```

El aviso llegó aunque el pedido se creó **antes** que el conector: al arrancar por primera vez, Debezium lee las filas que ya estaban.

```salida
$ curl -s -X POST localhost:8081/pedidos -H "Authorization: Bearer $ANA" -H 'Content-Type: application/json' -d '{"cliente":"Luis Peña","direccion":"Calle 80 # 15-20","valor":18000}' -w ' -> %{http_code} en %{time_total}s\n'
{"id":2,"cliente":"Luis Peña","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","conductorId":null,"conductor":null} -> 201 en 0.016554s

$ docker compose exec -T kafka /opt/kafka/bin/kafka-console-consumer.sh --bootstrap-server kafka:19092 --topic pedidos --from-beginning --timeout-ms 8000 --property print.key=true --property print.headers=true 2>/dev/null
id:7afcf610-4e0b-432e-9c01-c7a62cfe0612,__TypeId__:pedidoCreado	2	{"version":2,"pedidoId":2,"cliente":"Luis Peña","direccion":"Calle 80 # 15-20","valor":18000}
id:5b18e821-b2ad-4a62-a964-22ecc73f0ce2,__TypeId__:pedidoCreado	1	{"version":2,"pedidoId":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}
```

La primera columna son las cabeceras (recortadas aquí), luego la clave y el mensaje.

**Ejemplo 3 · Kafka se cae y Connect se atasca**

Apaga Kafka, crea el pedido de Marta, enciéndelo y espera un minuto y medio:

```salida
$ curl -s -X POST localhost:8081/pedidos -H "Authorization: Bearer $ANA" -H 'Content-Type: application/json' -d '{"cliente":"Marta Díaz","direccion":"Calle 80 # 15-20","valor":18000}' -w ' -> %{http_code} en %{time_total}s\n'
{"id":2,"cliente":"Marta Díaz","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","conductorId":null,"conductor":null} -> 201 en 0.016882s

$ curl -s -m5 localhost:8085/connectors/pedidos-outbox/status
{"name":"pedidos-outbox","connector":{"state":"RUNNING","worker_id":"172.19.0.8:8083","version":"3.3.1.Final"},"tasks":[{"id":0,"state":"RUNNING","worker_id":"172.19.0.8:8083","version":"3.3.1.Final"}],"type":"source"}

$ grep -o 'Aviso a.*' /tmp/ms/c8-notificaciones-service.log
Aviso a Ana Gómez: recibimos tu pedido 1 para Calle 80 # 15-20
```

El conector dice `RUNNING` y Marta no llega. En esta prueba, con un solo Connect, la tarea no logró detenerse bien al caerse Kafka y quedó sin avanzar. Reiniciar Connect la destrabó, unos 35 segundos después:

```bash
docker compose restart connect
```

```salida
$ grep -o 'Aviso a.*' /tmp/ms/c8-notificaciones-service.log
Aviso a Ana Gómez: recibimos tu pedido 1 para Calle 80 # 15-20
Aviso a Marta Díaz: recibimos tu pedido 2 para Calle 80 # 15-20
Aviso a Ana Gómez: recibimos tu pedido 1 para Calle 80 # 15-20
```

Marta llegó: el evento nunca se perdió. Y Ana llegó **otra vez**, porque Debezium no alcanzó a anotar que ya lo había enviado. Outbox garantiza **al menos una vez**, no exactamente una: el capítulo 10 resuelve los repetidos. En producción, vigila el atraso del slot, no solo el estado.

#### Comprueba que funciona

1. Crea un pedido con todo arrancado. Debes ver: su aviso en `notificaciones-service` en pocos segundos y el slot con `active = t`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Debezium CDC Outbox EventRouter sobre el WAL de PostgreSQL», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el estado muestra `FAILED`, el campo `trace` dice la causa. `wal_level` distinto de `logical` se corrige recreando el contenedor con `docker compose up -d`. Si el estado es `RUNNING` y no llega nada, reinicia `connect`.

### Tema 6: El error más común: disco lleno por un slot WAL huérfano · Experto · 25 min

#### Explicación

PostgreSQL no borra el WAL que un slot todavía no ha leído. Si quitas el conector y olvidas el slot, el diario crece sin parar hasta llenar el disco, y la base deja de aceptar escrituras.

`max_slot_wal_keep_size` pone un tope: al pasarlo, PostgreSQL sacrifica el slot y salva el disco. Debezium tendrá que empezar de nuevo, y los eventos que no leyó del WAL hay que reenviarlos desde la tabla.

#### Ejemplos

```animacion
ms09-slot
```

**Ejemplo 1 · Dejar un slot huérfano**

Borra el conector y mira el slot unos segundos después:

```salida
$ curl -s -X DELETE localhost:8085/connectors/pedidos-outbox -w '%{http_code}\n'
204

$ docker compose exec -T postgres-pedidos psql -U pedidos -d pedidos -c "SELECT slot_name, active, wal_status, pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) AS atraso FROM pg_replication_slots"
    slot_name     | active | wal_status |  atraso
------------------+--------+------------+-----------
 debezium_pedidos | f      | reserved   | 904 bytes
(1 row)
```

`active = f`: nadie lo lee. Escribe 100 000 filas y mira cuánto WAL retiene:

```salida
$ docker compose exec -T postgres-pedidos psql -U pedidos -d pedidos -c "CREATE TABLE relleno AS SELECT g, repeat('x', 1000) AS dato FROM generate_series(1, 100000) g"
SELECT 100000

$ docker compose exec -T postgres-pedidos psql -U pedidos -d pedidos -c "SELECT slot_name, active, wal_status, pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) AS atraso FROM pg_replication_slots"
    slot_name     | active | wal_status | atraso
------------------+--------+------------+--------
 debezium_pedidos | f      | reserved   | 102 MB
(1 row)
```

**Ejemplo 2 · Ponerle tope**

Usa 32 MB para verlo ahora; en producción se elige según tu disco, por ejemplo varios GB.

```salida
$ docker compose exec -T postgres-pedidos psql -U pedidos -d pedidos -c "ALTER SYSTEM SET max_slot_wal_keep_size = '32MB'"
ALTER SYSTEM

$ docker compose exec -T postgres-pedidos psql -U pedidos -d pedidos -c "SELECT pg_reload_conf()"
 pg_reload_conf
----------------
 t
(1 row)

$ docker compose exec -T postgres-pedidos psql -U pedidos -d pedidos -c "INSERT INTO relleno SELECT * FROM relleno"
INSERT 0 100000

$ docker compose exec -T postgres-pedidos psql -U pedidos -d pedidos -c "CHECKPOINT"
CHECKPOINT

$ docker compose exec -T postgres-pedidos psql -U pedidos -d pedidos -c "SELECT slot_name, active, wal_status, pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) AS atraso FROM pg_replication_slots"
    slot_name     | active | wal_status | atraso
------------------+--------+------------+--------
 debezium_pedidos | f      | lost       |
(1 row)
```

`wal_status = lost`: PostgreSQL ya borró lo que el slot necesitaba. Un slot perdido no se recupera; se elimina:

```salida
$ docker compose exec -T postgres-pedidos psql -U pedidos -d pedidos -c "SELECT pg_drop_replication_slot('debezium_pedidos')"
 pg_drop_replication_slot
--------------------------
(1 row)

$ docker compose exec -T postgres-pedidos psql -U pedidos -d pedidos -c "DROP TABLE relleno"
DROP TABLE

$ docker compose exec -T postgres-pedidos psql -U pedidos -d pedidos -c "ALTER SYSTEM RESET max_slot_wal_keep_size"
ALTER SYSTEM
```

Vuelve a registrar el conector con el `curl` del tema 5.

#### Comprueba que funciona

1. Tras borrar el conector, consulta `pg_replication_slots`. Debes ver: `active = f`, y después de eliminar el slot, ninguna fila.

**Rompe y comprueba · 2 min:** detén el conector de Debezium y consulta `pg_replication_slots`. Comprobarás que el slot pasa a `active = f` y retiene WAL hasta eliminarlo o reconectar el conector.

**Si no ves eso:** si sigue `active = t`, Connect aún no lo soltó: espera unos segundos o reinicia `connect`. No borres un slot activo.

**Para ir más allá:** la documentación del [Outbox Event Router de Debezium](https://debezium.io/documentation/reference/stable/transformations/outbox-event-router.html) y de [slots de replicación en PostgreSQL](https://www.postgresql.org/docs/current/warm-standby.html).

## Autoevaluación del capítulo

```practica
id: ms9-outbox
pregunta: El patrón Transactional Outbox resuelve...
opciones:
- La lentitud de la base de datos
- [x] Guardar el cambio y publicar el evento de forma atómica, sin perder uno de los dos
- La autenticación
- El balanceo de carga
pista: Escribir en la BD y publicar en el bus son dos sistemas distintos.
paso: Si guardas en BD y luego el bus falla, el evento se pierde.
paso: Outbox escribe el evento en la MISMA transacción de la BD, y un proceso lo publica después.
```

```practica
id: ms9-cdc
pregunta: ¿Qué hace Debezium (CDC, Change Data Capture)?
opciones:
- Cifra la base de datos
- [x] Lee el log de cambios de la base de datos y los publica como eventos
- Borra datos viejos
- Balancea peticiones
pista: "Captura de cambios de datos".
paso: Cada cambio queda en el log de transacciones de la BD.
paso: CDC lo lee y lo convierte en eventos para otros servicios.
```
