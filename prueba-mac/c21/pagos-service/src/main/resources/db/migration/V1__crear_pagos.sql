CREATE TABLE pagos (
    id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    pedido_id bigint      NOT NULL,
    valor     int         NOT NULL,
    cobrado_en timestamptz NOT NULL DEFAULT now()
);
