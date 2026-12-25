-- Los pagos que ya existen se cobraron bien
ALTER TABLE pagos ADD COLUMN estado text NOT NULL DEFAULT 'APROBADO';
-- Desde ahora un pago nace sin confirmar
ALTER TABLE pagos ALTER COLUMN estado SET DEFAULT 'PENDIENTE';
