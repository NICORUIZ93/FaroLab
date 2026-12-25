ALTER TABLE pagos ADD CONSTRAINT un_cobro_por_pedido UNIQUE (pedido_id);
