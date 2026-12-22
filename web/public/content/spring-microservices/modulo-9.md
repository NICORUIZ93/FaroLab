# Módulo 9: Patrón Transactional Outbox y Debezium CDC

**Objetivo:** eliminar las escrituras duales entre PostgreSQL y Kafka en `pedidos-service` (`reparto-ms`) con **Spring Boot 4.2** y **Java 25**, guardando el pedido y su evento en una sola transacción local (**Transactional Outbox**), probándolo **en caliente** con `./gradlew bootRun` + `curl`, y publicando cambios desde el WAL de PostgreSQL con **Debezium CDC** sin desbordar el disco.

**Vienes de:** [Módulo 8: Observabilidad distribuida: métricas, trazas y logs](/curso/spring-microservices/8).

**Sigues con:** [Módulo 10: Consumidores idempotentes y deduplicación transaccional](/curso/spring-microservices/10).

## Aprende construyendo

### Tema 1: Dónde estamos · Experto · 15 min

#### Explicación

En el capítulo 3 publicaste eventos con `KafkaTemplate`. Pero cuando un método guarda en PostgreSQL y enseguida llama a `kafkaTemplate.send(...)`, hace una **escritura dual** (*dual write*) sobre dos sistemas independientes. Si PostgreSQL confirma el `COMMIT` y un milisegundo después la red hacia Kafka parpadea, el pedido existe en la base pero ningún otro servicio se enterará jamás.

Tampoco usamos transacciones distribuidas **2PC/XA** porque acoplan la disponibilidad de todos los nodos. La solución estándar en producción es el patrón **Transactional Outbox**.

#### Ejemplos

**Recorrido interactivo — del fallo silencioso por escritura dual a atomicidad local:**

```animacion
ms10-outbox
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Tabla `outbox_events` en el mismo esquema | Comparte la transacción ACID local con la tabla `pedidos` | Un corte de Kafka tras el `COMMIT` deja pedidos huérfanos sin evento |
| `@Transactional` sin llamadas de red | Hace el commit en milisegundos sin depender de brokers externos | Si Kafka está lento, retienes conexiones SQL agotando HikariCP |
| `max_slot_wal_keep_size` en PostgreSQL | Limita cuánto disco puede retener un slot CDC detenido | Un conector Debezium caído llena el disco y apaga PostgreSQL |

```bash
./gradlew compileJava
```

```salida
> Task :compileJava
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Revisa que `pedidos-service/build.gradle.kts` incluye `spring-boot-starter-webmvc`, `spring-boot-starter-data-jpa` y el driver SQL.
2. Verifica que tus métodos `@Transactional` de escritura no realizan llamadas HTTP ni `kafkaTemplate.send(...)` bloqueantes dentro de la transacción.
3. **Si no ves eso:** extrae cualquier envío directo al broker y prepárate para persistir en `outbox_events`.

---

### Tema 2: Diseñar la tabla y entidad `OutboxEvent` en `pedidos-service` · Experto · 25 min

#### Explicación

La tabla `outbox_events` guarda cuatro metadatos universales que tanto un publicador propio como el `EventRouter` de Debezium entienden de forma estándar: `id` (UUID único del evento para idempotencia aguas abajo), `aggregate_type` (`"Pedido"`), `aggregate_id` (`"1"`, usado como clave de partición en Kafka para preservar el orden por pedido), `event_type` (`"PedidoCreado"`) y `payload` (el JSON del evento).

#### Ejemplos

**Recorrido interactivo — estructura de `OutboxEvent` junto a `PedidoEntidad`:**

```animacion
ms10-outbox
```

**Archivos — `PedidoEntidad.java` y `OutboxEvent.java` (`co.reparto.pedidos.domain`)**

```java
package co.reparto.pedidos.domain;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "pedidos")
public class PedidoEntidad {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String cliente;
    private int valorCentavos;
    private String estado;

    protected PedidoEntidad() {
    }

    public PedidoEntidad(String cliente, int valorCentavos) {
        this.cliente = cliente;
        this.valorCentavos = valorCentavos;
        // Nace en CREADO y se persiste junto al evento Outbox en una sola transacción local
        this.estado = "CREADO";
    }

    public Long getId() { return id; }
    public String getCliente() { return cliente; }
    public int getValorCentavos() { return valorCentavos; }
    public String getEstado() { return estado; }
}
```

```java
package co.reparto.pedidos.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "outbox_events")
public class OutboxEvent {

    @Id
    private String id;
    private String aggregateType;
    private String aggregateId;
    private String eventType;

    @Column(length = 2000)
    private String payload;
    private Instant creadoEn;

    protected OutboxEvent() {
    }

    public static OutboxEvent de(String aggregateType, String aggregateId, String eventType, String payload) {
        OutboxEvent ev = new OutboxEvent();
        // UUID único propagado como clave de deduplicación hacia consumidores idempotentes
        ev.id = UUID.randomUUID().toString();
        ev.aggregateType = aggregateType;
        ev.aggregateId = aggregateId;
        ev.eventType = eventType;
        ev.payload = payload;
        // Marca temporal para auditar retraso de publicación o limpieza periódica
        ev.creadoEn = Instant.now();
        return ev;
    }

    public String getId() { return id; }
    public String getAggregateType() { return aggregateType; }
    public String getAggregateId() { return aggregateId; }
    public String getEventType() { return eventType; }
    public String getPayload() { return payload; }
}
```

```bash
./gradlew compileJava
```

```salida
> Task :compileJava
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Compila ambas entidades en el paquete `co.reparto.pedidos.domain`. **Debes ver:** `BUILD SUCCESSFUL`.
2. Observa que `id` en `OutboxEvent` es un `UUID` generado al instanciar el evento: ese identificador viajará hasta los consumidores para evitar procesamientos duplicados.
3. **Si no ves eso:** revisa que ambas clases tienen constructor protegido vacío (`protected OutboxEvent() {}`) exigido por JPA.

---

### Tema 3: Atomicidad local con `@Transactional` en `CrearPedidoOutboxService` · Experto · 25 min

#### Explicación

El servicio de aplicación abre una única transacción de base de datos, guarda `PedidoEntidad` para obtener su `id` autogenerado, construye el `OutboxEvent` con ese mismo `aggregateId` y lo inserta en `outbox_events`. Si cualquiera de las dos inserciones lanza excepción, PostgreSQL hace `ROLLBACK` de ambas: es físicamente imposible que exista un pedido sin su fila de evento o un evento de un pedido que falló.

#### Ejemplos

**Recorrido interactivo — un solo `COMMIT` atómico para negocio y evento:**

```animacion
ms10-outbox
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Svc["crearConOutbox (@Transactional)"] -->|"1 solo COMMIT ACID"| DB[("PostgreSQL: pedidos + outbox_events")]
  DB -->|"WAL / CDC"| Kafka["Kafka: Pedido.events"]
```

**Archivo — servicio y controlador (`PatronesLiveService.java` / `OutboxController.java`)**

```java
@Transactional
public PedidoEntidad crearConOutbox(String cliente, int valorCentavos) {
    // Ambas escrituras comparten conexión SQL: si falla outboxRepo, se revierte el pedido
    PedidoEntidad guardado = pedidoRepo.save(new PedidoEntidad(cliente, valorCentavos));
    String json = "{\"pedidoId\":" + guardado.getId()
            + ",\"cliente\":\"" + cliente
            + "\",\"valorCentavos\":" + valorCentavos + "}";
    outboxRepo.save(OutboxEvent.de("Pedido", guardado.getId().toString(), "PedidoCreado", json));
    return guardado;
}
```

```bash
./gradlew compileJava
```

```salida
> Task :compileJava
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Confirma que `crearConOutbox` es un método `public` anotado con `@Transactional` e invocado desde el controlador REST.
2. Verifica que `aggregateId` guarda `guardado.getId().toString()` después de `pedidoRepo.save(...)`.
3. **Si no ves eso:** recuerda que en generación `IDENTITY`, el `id` se asigna al ejecutar `save`.

---

### Tema 4: Prueba en caliente: `./gradlew bootRun` + `POST /pedidos` y verificación de `/outbox` · Experto · 25 min

#### Explicación

Probemos la atomicidad **en caliente**: arrancamos el microservicio real con `./gradlew bootRun`, creamos un pedido con `curl -X POST /pedidos` desde otra terminal y consultamos inmediatamente `GET /outbox` (o la tabla SQL `outbox_events`) para comprobar con nuestros propios ojos que la fila del evento nació en el mismo instante que el pedido.

#### Ejemplos

**Recorrido interactivo — crear pedido en vivo y verificar la fila Outbox generada:**

```animacion
ms10-outbox
```

```bash
# Terminal 1: arranca el servicio real
./gradlew bootRun

# Terminal 2: crea un pedido real y consulta la tabla outbox en vivo
curl -s -X POST http://localhost:8080/pedidos \
  -H "Content-Type: application/json" \
  -d '{"cliente":"Ana Gómez","valorCentavos":18000}'

curl -s http://localhost:8080/outbox
```

```salida
=== POST /pedidos ===
{"cliente":"Ana Gómez","valorCentavos":18000,"estado":"CREADO","id":1}

=== GET /outbox (evento persistido en la misma transacción) ===
[{"aggregateId":"1","aggregateType":"Pedido","eventType":"PedidoCreado","id":"b07f8ac3-46b4-47d4-87d6-4ad6980a8da6","payload":"{\"pedidoId\":1,\"cliente\":\"Ana Gómez\",\"valorCentavos\":18000}"}]
```

#### Comprueba que funciona

1. Arranca `./gradlew bootRun` y ejecuta los dos `curl` en otra terminal. **Debes ver:** el pedido con `"id": 1` y el evento en `/outbox` con `"aggregateId": "1"` y un UUID único.
2. Verifica que el sistema responde en milisegundos incluso si Kafka está apagado en ese momento, porque la escritura local ya quedó asegurada en disco.
3. **Si no ves eso:** revisa los logs de arranque de Hibernate/Flyway para confirmar que la tabla `outbox_events` existe.

---

### Tema 5: Debezium CDC Outbox EventRouter sobre el WAL de PostgreSQL · Experto · 25 min

#### Explicación

Con los eventos seguros en `outbox_events`, ¿cómo llegan a Kafka? En lugar de hacer `SELECT` cada segundo contra la tabla (*polling*), **Debezium CDC** (*Change Data Capture*) se conecta al **WAL** (*Write-Ahead Log*) de PostgreSQL mediante un *replication slot* lógico y transforma cada `INSERT` en un mensaje de Kafka en milisegundos.

El SMT **`io.debezium.transforms.outbox.EventRouter`** lee `aggregate_type` (`Pedido`) para enrutar automáticamente al tópico `Pedido.events` y usa `aggregate_id` (`1`) como clave de partición en Kafka.

#### Ejemplos

**Recorrido interactivo — configurar el conector Debezium Outbox Router:**

```animacion
ms10-debezium-wal
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  PG[("PostgreSQL WAL")] -->|"Replication Slot"| Deb["Debezium Outbox EventRouter"]
  Deb -->|"Key = aggregate_id"| Top["Kafka: Pedido.events"]
```

**Archivo — `debezium-outbox-connector.json`**

```json
{
  "name": "reparto-pedidos-outbox",
  "config": {
    "connector.class": "io.debezium.connector.postgresql.PostgresConnector",
    "database.hostname": "pedidos-db",
    "database.port": "5432",
    "database.user": "pedidos",
    "database.dbname": "reparto_pedidos",
    "slot.name": "debezium_pedidos",
    "table.include.list": "public.outbox_events",
    "transforms": "outbox",
    "transforms.outbox.type": "io.debezium.transforms.outbox.EventRouter",
    "transforms.outbox.route.topic.replacement": "${routedByValue}.events"
  }
}
```

```bash
docker compose exec -T pedidos-db psql -U pedidos -d reparto_pedidos \
  -c "SELECT slot_name, active, pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) AS lag FROM pg_replication_slots;"
```

```salida
slot_name        | active | lag
-----------------+--------+------
debezium_pedidos | t      | 64 kB
```

#### Comprueba que funciona

1. Con PostgreSQL (`wal_level=logical`) y Kafka Connect arriba, consulta `pg_replication_slots`. **Debes ver:** `active = t` y un `lag` de pocos kilobytes.
2. Observa que `table.include.list` apunta exclusivamente a `public.outbox_events` (nunca a las tablas privadas internas del dominio).
3. **Si no ves eso:** revisa que el usuario SQL tiene permiso `REPLICATION` en PostgreSQL.

---

### Tema 6: El error más común: disco lleno por un slot WAL huérfano · Experto · 20 min

#### Explicación

El incidente más peligroso con CDC en PostgreSQL ocurre cuando alguien apaga o borra el conector de Debezium pero deja el **slot de replicación creado en PostgreSQL** (`active = f`). PostgreSQL cree que el consumidor volverá pronto y **no recicla los archivos `pg_wal`**, llenando el 100 % del disco hasta tumbar la base con `PANIC: No space left on device`.

En producción configura siempre `max_slot_wal_keep_size = 2GB` en `postgresql.conf` y crea una alerta en Prometheus cuando `active = false` o el lag supere `500 MB`.

#### Ejemplos

**Recorrido interactivo — proteger PostgreSQL con `max_slot_wal_keep_size`:**

```animacion
ms10-debezium-wal
```

```bash
docker compose exec -T pedidos-db psql -U pedidos -d reparto_pedidos -c "SHOW max_slot_wal_keep_size;"
```

```salida
 max_slot_wal_keep_size
------------------------
 2GB
```

#### Comprueba que funciona

1. Verifica el parámetro `max_slot_wal_keep_size` en tu contenedor o instancia PostgreSQL. **Debes ver:** un techo finito (`2GB`), nunca `-1` (ilimitado) en producción.
2. Si retiras definitivamente un conector Debezium, elimina su slot con `SELECT pg_drop_replication_slot('debezium_pedidos');`.
3. **Si no ves eso:** pásalo en el comando de arranque de Postgres (`postgres -c wal_level=logical -c max_slot_wal_keep_size=2GB`).

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si en `crearConOutbox(...)` lanzas un `throw new IllegalStateException("Fallo simulado");` justo después de `pedidoRepo.save(...)` y antes de `outboxRepo.save(...)`, y llamas `POST /pedidos` en vivo, ¿quedará guardado el pedido huérfano en la tabla `pedidos`?
2. **Comprueba:** PostgreSQL revierte toda la transacción (`0` filas en `pedidos` y `0` en `outbox_events`); quita la excepción simulada y comprueba que vuelven a guardarse juntos.

**Para ir más allá:** consulta la documentación oficial de [Debezium Outbox Event Router](https://debezium.io/documentation/reference/stable/transformations/outbox-event-router.html).


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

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
