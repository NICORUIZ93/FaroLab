import { LiveCodeConfig } from './codigo-vivo-model';

export const MS10_OUTBOX: LiveCodeConfig = {
  title: 'Transactional Outbox en reparto-ms: eliminar escrituras duales',
  steps: [
    {
      caption: 'Error típico: guardar en PostgreSQL y publicar directo en Kafka (dual write) deja pedidos sin evento si Kafka falla.',
      files: [{
        name: 'PedidoServiceMalo.java',
        code: '// MAL: si Kafka cae tras el commit, pagos-service nunca recibe el evento\n@Transactional\npublic PedidoEntidad crear(String cliente, int valorCentavos) {\n    PedidoEntidad p = pedidoRepo.save(new PedidoEntidad(cliente, valorCentavos));\n    kafkaTemplate.send("Pedido.events", p.getId().toString(), p);\n    return p;\n}',
      }],
      active: 'PedidoServiceMalo.java',
      output: {
        cmd: 'Fallo parcial en producción',
        lines: [
          'PostgreSQL: pedido 1 COMMITTED',
          '✘ KafkaException: Broker not available -> evento perdido para siempre',
        ],
      },
    },
    {
      caption: 'Solución: insertar PedidoEntidad + OutboxEvent dentro de la MISMA transacción local (@Transactional) sin 2PC/XA.',
      files: [{
        name: 'CrearPedidoOutboxService.java',
        code: '@Transactional\npublic PedidoEntidad crearConOutbox(String cliente, int valorCentavos) {\n    PedidoEntidad guardado = pedidoRepo.save(new PedidoEntidad(cliente, valorCentavos));\n    String json = "{\\"pedidoId\\":" + guardado.getId() + ",\\"cliente\\":\\"" + cliente + "\\",\\"valorCentavos\\":" + valorCentavos + "}";\n    outboxRepo.save(OutboxEvent.de("Pedido", guardado.getId().toString(), "PedidoCreado", json));\n    return guardado;\n}',
      }],
      active: 'CrearPedidoOutboxService.java',
      output: {
        cmd: 'curl -s http://localhost:8082/outbox',
        lines: [
          '[{"aggregateId":"1","aggregateType":"Pedido","eventType":"PedidoCreado","payload":"{\\"pedidoId\\":1,\\"cliente\\":\\"Ana Gómez\\",\\"valorCentavos\\":18000}"}]',
        ],
      },
    },
  ],
};

export const MS10_DEBEZIUM_WAL: LiveCodeConfig = {
  title: 'Debezium CDC Outbox Router y protección del disco WAL en PostgreSQL',
  steps: [
    {
      caption: 'Error típico: dejar un slot de replicación abandonado en PostgreSQL hace crecer el WAL hasta llenar el disco.',
      files: [{
        name: 'postgres-alerta.sql',
        code: '-- MAL: conector caído días enteros sin límite de WAL\nSELECT slot_name, active, pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) AS lag\nFROM pg_replication_slots;',
      }],
      active: 'postgres-alerta.sql',
      output: {
        cmd: 'Diagnóstico en PostgreSQL',
        lines: [
          'debezium_pedidos | active=false | lag=48 GB',
          '✘ PANIC: could not write to file pg_wal: No space left on device',
        ],
      },
    },
    {
      caption: 'Solución: configurar Outbox EventRouter en Debezium + max_slot_wal_keep_size = 2GB en PostgreSQL.',
      files: [{
        name: 'debezium-outbox-connector.json',
        code: '{\n  "connector.class": "io.debezium.connector.postgresql.PostgresConnector",\n  "database.dbname": "reparto_pedidos",\n  "table.include.list": "public.outbox_events",\n  "transforms": "outbox",\n  "transforms.outbox.type": "io.debezium.transforms.outbox.EventRouter",\n  "transforms.outbox.route.topic.replacement": "${routedByValue}.events"\n}',
      }],
      active: 'debezium-outbox-connector.json',
      output: {
        cmd: 'PostgreSQL + Debezium saludable',
        lines: [
          'max_slot_wal_keep_size = 2GB (disco protegido)',
          'Evento enrutado automáticamente -> tópico Pedido.events',
        ],
      },
    },
  ],
};

export const MS10_IDEMPOTENCIA: LiveCodeConfig = {
  title: 'Idempotencia real en pagos-service (reparto-ms): cero cobros dobles',
  steps: [
    {
      caption: 'Error típico: asumir que Kafka entrega cada evento una sola vez provoca cobros duplicados tras un rebalanceo.',
      files: [{
        name: 'PagoConsumerMalo.java',
        code: '// MAL: si el consumer cae antes del commit de offset, cobra dos veces\n@KafkaListener(topics = "Pedido.events")\npublic void alCrearPedido(PedidoCreadoEvent ev) {\n    pasarela.cobrar(ev.pedidoId(), ev.valorCentavos());\n}',
      }],
      active: 'PagoConsumerMalo.java',
      output: {
        cmd: 'Reentrega del mismo eventId=evt-9001',
        lines: [
          'Cobro #1: pedido 1 -> 18000 centavos OK',
          '✘ Cobro #2: pedido 1 -> 18000 centavos DUPLICADO',
        ],
      },
    },
    {
      caption: 'Solución en caliente: registrar eventId con PRIMARY KEY y descartar cualquier reentrega sin incrementar totalCobros.',
      files: [{
        name: 'PagoIdempotenteService.java',
        code: 'public Map<String, Object> procesarCobroIdempotente(String eventId, long pedidoId, int valorCentavos) {\n    boolean nuevo = eventosProcesados.add(eventId); // en SQL: INSERT ... ON CONFLICT DO NOTHING\n    if (!nuevo) {\n        return Map.of("eventId", eventId, "procesado", false, "motivo", "DUPLICADO_IGNORADO", "totalCobros", totalCobros.get());\n    }\n    return Map.of("eventId", eventId, "procesado", true, "pedidoId", pedidoId, "totalCobros", totalCobros.incrementAndGet());\n}',
      }],
      active: 'PagoIdempotenteService.java',
      output: {
        cmd: 'curl POST /pagos/eventos (enviado 2 veces con eventId=evt-9001)',
        lines: [
          '1ra vez: {"procesado":true,"pedidoId":1,"totalCobros":1,"eventId":"evt-9001"}',
          '2da vez: {"procesado":false,"motivo":"DUPLICADO_IGNORADO","totalCobros":1,"eventId":"evt-9001"}',
        ],
      },
    },
  ],
};
