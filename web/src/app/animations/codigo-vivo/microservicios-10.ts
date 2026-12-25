import { LiveCodeConfig } from './codigo-vivo-model';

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
