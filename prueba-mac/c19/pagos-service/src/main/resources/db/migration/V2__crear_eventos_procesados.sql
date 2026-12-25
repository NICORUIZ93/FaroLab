CREATE TABLE eventos_procesados (
    event_id     uuid        PRIMARY KEY,
    procesado_en timestamptz NOT NULL DEFAULT now()
);
