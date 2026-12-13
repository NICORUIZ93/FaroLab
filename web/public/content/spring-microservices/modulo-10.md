# Módulo 10: Consistencia distribuida: Transactional Outbox, CDC e idempotencia

**Objetivo:** eliminar las escrituras duales entre PostgreSQL y Kafka en `pedidos-service` usando el patrón Transactional Outbox, capturar cambios de forma segura con Debezium CDC sin llenar el disco WAL y garantizar cero cobros duplicados en `pagos-service` mediante idempotencia transaccional.

## Aprende construyendo

### Tema 1: Transactional Outbox en pedidos-service: atomicidad local sin 2PC · Experto · 55 min

#### Explicación

Cuando un servicio guarda un pedido en PostgreSQL y acto seguido llama a `kafkaTemplate.send(...)`, realiza una **escritura dual** (*dual write*). Si el broker de Kafka falla justo después del `COMMIT` en PostgreSQL, el pedido queda guardado pero `pagos-service` jamás recibe el evento.

En microservicios evitamos transacciones distribuidas **2PC/XA** porque bloquean recursos entre sistemas y reducen la disponibilidad. En su lugar aplicamos **Transactional Outbox**: dentro de la **misma transacción ACID local**, insertamos el pedido en `pedidos` y el evento en la tabla `outbox_events`. O se guardan ambos, o no se guarda ninguno.

#### Ejemplos

**Qué vas a lograr visualmente en este módulo:**

![Evidencia de consistencia distribuida: tabla outbox_events, slot Debezium saludable e idempotencia en pagos-service](./figures/ms10-outbox-cdc-idempotencia.png)

**Recorrido interactivo — del fallo por escritura dual a atomicidad local con Outbox:**

```animacion
ms10-outbox
```

**Entiende cada pieza antes de programar (por qué existe y qué se rompe si falta):**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| Tabla `outbox_events` en la misma transacción | Garantiza atomicidad local sin 2PC/XA | Un fallo de Kafka tras el `COMMIT` deja pedidos huérfanos sin evento |
| `max_slot_wal_keep_size` en PostgreSQL | Pone un techo al crecimiento del WAL si Debezium se cae | Un conector detenido llena el disco y tumba la base de datos |
| Tabla `eventos_procesados` con `PRIMARY KEY (event_id)` | Bloquea el reprocesamiento ante entregas duplicadas de Kafka | Un rebalanceo de consumidores provoca cobros dobles al cliente |

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Svc["pedidos-service (@Transactional)"] -->|"1 solo COMMIT"| DB[(PostgreSQL: pedidos + outbox_events)]
  DB -->|"CDC / Publisher"| Kafka["Kafka: Pedido.events"]
```

**Archivo — `pedidos-service/src/main/java/com/aurora/pedidos/CrearPedidoOutboxService.java`**

```java
package com.aurora.pedidos;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CrearPedidoOutboxService {

    private final PedidoRepository pedidoRepo;
    private final OutboxEventRepository outboxRepo;
    private final JsonSerializer serializer;

    public CrearPedidoOutboxService(
            PedidoRepository pedidoRepo,
            OutboxEventRepository outboxRepo,
            JsonSerializer serializer) {
        this.pedidoRepo = pedidoRepo;
        this.outboxRepo = outboxRepo;
        this.serializer = serializer;
    }

    @Transactional
    public Pedido crear(CrearPedidoCmd cmd) {
        Pedido pedido = pedidoRepo.save(Pedido.nuevo(cmd));
        outboxRepo.save(OutboxEvent.de(
            "Pedido",
            pedido.getId().toString(),
            "PedidoCreado",
            serializer.toJson(pedido)
        ));
        return pedido;
    }
}
```

```bash
docker compose exec -T postgres psql -U pedidos -d pedidos \
  -c "SELECT id, aggregate_type, event_type FROM outbox_events LIMIT 1;"
```

```salida
id        | aggregate_type | event_type
----------+----------------+--------------
a9f1-42bc | Pedido         | PedidoCreado
```

#### Comprueba que funciona

1. Crea un pedido invocando `CrearPedidoOutboxService.crear(...)` y consulta `pedidos` y `outbox_events`. **Debes ver:** ambos registros creados en la misma transacción.
2. Verifica que `CrearPedidoOutboxService` no llama a `KafkaTemplate` directamente dentro del método `@Transactional`.
3. **Si no ves eso:** comprueba que la anotación `@Transactional` está sobre un método `public` invocado desde otro bean de Spring.

---

### Tema 2: Debezium CDC Outbox Router y protección del disco WAL · Experto · 50 min

#### Explicación

En lugar de consultar `outbox_events` con `SELECT` cada segundo (*polling*), **Debezium CDC** (*Change Data Capture*) lee directamente el **WAL** (*Write-Ahead Log*) de PostgreSQL mediante replicación lógica y publica cada fila en Kafka con latencia de milisegundos.

El transformador **`Outbox EventRouter`** toma `aggregate_type`, `aggregate_id` y `payload` para enrutar el mensaje al tópico limpio `Pedido.events` usando `aggregate_id` como clave de partición. En operación debes fijar **`max_slot_wal_keep_size`** en PostgreSQL y alertar por *lag* de replicación para evitar que un conector caído llene el disco del servidor.

#### Ejemplos

**Recorrido interactivo — del disco WAL desbordado al conector Debezium protegido:**

```animacion
ms10-debezium-wal
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  PG[(PostgreSQL WAL)] -->|"Replication Slot"| Deb["Debezium Outbox EventRouter"]
  Deb -->|"Key = aggregate_id"| Top["Kafka: Pedido.events"]
```

**Archivo — `debezium-outbox-connector.json`**

```json
{
  "name": "pedidos-outbox-connector",
  "config": {
    "connector.class": "io.debezium.connector.postgresql.PostgresConnector",
    "database.hostname": "postgres",
    "database.port": "5432",
    "database.user": "pedidos",
    "database.dbname": "pedidos",
    "slot.name": "debezium_pedidos",
    "table.include.list": "public.outbox_events",
    "transforms": "outbox",
    "transforms.outbox.type": "io.debezium.transforms.outbox.EventRouter",
    "transforms.outbox.route.topic.replacement": "${routedByValue}.events"
  }
}
```

```bash
docker compose exec -T postgres psql -U pedidos -d pedidos \
  -c "SELECT slot_name, active, pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) AS lag FROM pg_replication_slots;"
```

```salida
slot_name        | active | lag
-----------------+--------+------
debezium_pedidos | t      | 64 kB
```

#### Comprueba que funciona

1. Consulta `pg_replication_slots` con Debezium corriendo. **Debes ver:** `active = t` y un `lag` pequeño (kilobytes).
2. Confirma que `wal_level = logical` y `max_slot_wal_keep_size = 2GB` están activos en tu configuración de PostgreSQL.
3. **Si no ves eso:** revisa los logs de Kafka Connect para confirmar que el usuario de base de datos tiene el rol `REPLICATION`.

---

### Tema 3: El mito del exactly-once e idempotencia real en pagos-service · Experto · 50 min

#### Explicación

En redes distribuidas ningún broker garantiza procesamiento *exactly-once* de extremo a extremo contra efectos externos (bases de datos o pasarelas de pago): si el consumidor procesa un evento y cae justo antes de confirmar el *offset*, Kafka lo entregará otra vez (**at-least-once**).

La fórmula real en producción es **entrega *at-least-once* + consumidor idempotente**. En `pagos-service` guardamos el `event_id` en una tabla `eventos_procesados` con `PRIMARY KEY` dentro de la misma transacción del cobro usando `INSERT ... ON CONFLICT DO NOTHING`: si devuelve `0` filas insertadas, el evento ya se procesó y se ignora sin cobrar dos veces.

#### Ejemplos

**Recorrido interactivo — evitar cobros dobles con deduplicación transaccional:**

```animacion
ms10-idempotencia
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Ev["Evento Kafka (eventId=a9f1)"] --> Cons["pagos-service (@Transactional)"]
  Cons -->|"ON CONFLICT DO NOTHING"| Dedup{"¿Filas insertadas = 1?"}
  Dedup -->|"Sí"| Cob["Registrar pago"]
  Dedup -->|"No (0)"| Skip["Ignorar duplicado"]
```

**Archivo — `pagos-service/src/main/java/com/aurora/pagos/PagoIdempotenteConsumer.java`**

```java
package com.aurora.pagos;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class PagoIdempotenteConsumer {

    private final EventosProcesadosRepository eventosProcesados;
    private final PagoRepository pagoRepo;

    public PagoIdempotenteConsumer(
            EventosProcesadosRepository eventosProcesados,
            PagoRepository pagoRepo) {
        this.eventosProcesados = eventosProcesados;
        this.pagoRepo = pagoRepo;
    }

    @Transactional
    @KafkaListener(topics = "Pedido.events", groupId = "pagos-service")
    public void alCrearPedido(PedidoCreadoEvent ev) {
        int insertado = eventosProcesados.insertarSiNoExiste(ev.eventId());
        if (insertado == 0) {
            return;
        }
        pagoRepo.save(Pago.iniciar(ev.pedidoId(), ev.monto()));
    }
}
```

```bash
./gradlew :pagos-service:test --tests "*PagoIdempotente*"
```

```salida
PagoIdempotenteTest > ignoraEventoDuplicadoSinCrearSegundoPago() PASSED
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Entrega dos veces el mismo `PedidoCreadoEvent` (idéntico `eventId`) al consumidor. **Debes ver:** exactamente 1 fila en `pagos` y 1 fila en `eventos_procesados`.
2. Confirma que `insertarSiNoExiste` y `pagoRepo.save(...)` comparten la misma transacción `@Transactional`.
3. **Si no ves eso:** revisa que la columna `event_id` en `eventos_procesados` tenga restricción `PRIMARY KEY` o `UNIQUE`.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si quitas el `if (insertado == 0) return;` y envías el mismo `PedidoCreadoEvent` dos veces en el test, ¿cuántas filas aparecerán en la tabla `pagos`?
2. **Comprueba:** ejecuta la prueba tras el cambio, observa cómo se duplica el pago (2 filas), y restaura la guarda de idempotencia para volver a verde.
