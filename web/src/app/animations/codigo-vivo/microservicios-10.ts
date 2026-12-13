import { LiveCodeConfig } from './codigo-vivo-model';

export const MS10_OUTBOX: LiveCodeConfig = {
  title: 'Transactional Outbox: eliminar escrituras duales entre PostgreSQL y Kafka',
  steps: [
    {
      caption: 'Error típico: guardar en PostgreSQL y publicar directo en Kafka (dual write) deja pedidos sin evento si Kafka falla.',
      files: [{
        name: 'PedidoServiceMalo.java',
        code: '// MAL: si Kafka cae tras el commit, pagos-service nunca se entera\n@Transactional\npublic Pedido crear(CrearPedidoCmd cmd) {\n    Pedido p = pedidoRepo.save(Pedido.nuevo(cmd));\n    kafkaTemplate.send("pedidos.creados", p.getId().toString(), p);\n    return p;\n}',
      }],
      active: 'PedidoServiceMalo.java',
      output: {
        cmd: 'Fallo parcial en producción',
        lines: [
          'PostgreSQL: pedido 501 COMMITTED',
          '✘ KafkaException: Broker not available -> evento perdido para siempre',
        ],
      },
    },
    {
      caption: 'Solución: insertar pedido + fila en outbox_events dentro de la MISMA transacción local (sin 2PC/XA).',
      files: [{
        name: 'CrearPedidoOutboxService.java',
        code: '@Transactional\npublic Pedido crear(CrearPedidoCmd cmd) {\n    Pedido p = pedidoRepo.save(Pedido.nuevo(cmd));\n    outboxRepo.save(OutboxEvent.de(\n        "Pedido", p.getId().toString(), "PedidoCreado", toJson(p)));\n    return p; // commit atómico: o se guardan ambos o ninguno\n}',
      }],
      active: 'CrearPedidoOutboxService.java',
      output: {
        cmd: 'SELECT id, aggregate_type, event_type FROM outbox_events;',
        lines: ['a9f1-42bc | Pedido | PedidoCreado  (atomicidad local garantizada)'],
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
      caption: 'Solución: configurar Outbox Event Router en Debezium + max_slot_wal_keep_size y monitoreo de lag en PostgreSQL.',
      files: [{
        name: 'debezium-outbox-connector.json',
        code: '{\n  "connector.class": "io.debezium.connector.postgresql.PostgresConnector",\n  "table.include.list": "public.outbox_events",\n  "transforms": "outbox",\n  "transforms.outbox.type": "io.debezium.transforms.outbox.EventRouter",\n  "transforms.outbox.route.topic.replacement": "${routedByValue}.events"\n}',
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
  title: 'Idempotencia real en pagos-service: entrega at-least-once sin cobros dobles',
  steps: [
    {
      caption: 'Error típico: asumir que Kafka entrega cada evento una sola vez provoca cobros duplicados ante un rebalanceo.',
      files: [{
        name: 'PagoConsumerMalo.java',
        code: '// MAL: si el consumer cae antes del commit de offset, cobra dos veces\n@KafkaListener(topics = "Pedido.events")\npublic void alCrearPedido(PedidoCreadoEvent ev) {\n    pasarela.cobrar(ev.pedidoId(), ev.monto());\n}',
      }],
      active: 'PagoConsumerMalo.java',
      output: {
        cmd: 'Reentrega de Kafka tras rebalanceo',
        lines: [
          'Cobro #1: pedido 501 -> $48.500 OK',
          '✘ Cobro #2: pedido 501 -> $48.500 DUPLICADO',
        ],
      },
    },
    {
      caption: 'Solución: registrar event_id con PRIMARY KEY en eventos_procesados dentro de la misma transacción del pago.',
      files: [{
        name: 'PagoIdempotenteConsumer.java',
        code: '@Transactional\n@KafkaListener(topics = "Pedido.events")\npublic void alCrearPedido(PedidoCreadoEvent ev) {\n    int insertado = eventosProcesados.insertarSiNoExiste(ev.eventId());\n    if (insertado == 0) return; // duplicado ignorado de forma segura\n    pagoRepo.save(Pago.iniciar(ev.pedidoId(), ev.monto()));\n}',
      }],
      active: 'PagoIdempotenteConsumer.java',
      output: {
        cmd: 'Reentrega del mismo eventId=a9f1-42bc',
        lines: [
          'INSERT ... ON CONFLICT DO NOTHING -> 0 filas afectadas',
          'OK: evento duplicado ignorado, 0 cobros dobles',
        ],
      },
    },
  ],
};
