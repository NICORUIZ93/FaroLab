-- Los eventos se guardan en la misma base que los pedidos, en la misma transacción
CREATE TABLE outbox_events (
    id             uuid         PRIMARY KEY,
    aggregate_type varchar(50)  NOT NULL,   -- de qué cosa habla: Pedido
    aggregate_id   varchar(50)  NOT NULL,   -- cuál: el id del pedido (será la clave en Kafka)
    event_type     varchar(50)  NOT NULL,   -- qué pasó: pedidoCreado, pedidoEntregado
    payload        text         NOT NULL,   -- el evento en JSON
    created_at     timestamptz  NOT NULL DEFAULT now()
);
