-- Un pedido tiene como mucho una reserva y un conductor, como mucho un pedido
CREATE TABLE reservas (
    pedido_id    bigint PRIMARY KEY,
    conductor_id bigint NOT NULL UNIQUE REFERENCES conductores(id),
    creada_en    timestamptz NOT NULL DEFAULT now()
);
