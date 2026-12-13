import { LiveCodeConfig } from './codigo-vivo-model';

export const MS11_SAGAS: LiveCodeConfig = {
  title: 'Sagas en reparto-ms: liberar al conductor reservado cuando falla el cobro',
  steps: [
    {
      caption: 'Error típico: reservar un conductor en conductores-service y cobrar después sin compensación deja al conductor bloqueado si la tarjeta falla.',
      files: [{
        name: 'SagaIncompleta.java',
        code: '// MAL: si cobrar() lanza excepción, el conductor cond-8 queda ocupado para siempre\nconductoresClient.reservar(pedido.id(), conductorId);\npagosClient.cobrar(pedido.id(), pedido.valorCentavos());',
      }],
      active: 'SagaIncompleta.java',
      output: {
        cmd: 'Fallo en pasarela de pagos',
        lines: [
          'conductores-service: cond-8 marcado RESERVADO',
          '✘ pagos-service: Pago rechazado -> cond-8 nunca volvió a estar disponible',
        ],
      },
    },
    {
      caption: 'Solución en caliente: PedidoSagaOrquestador ejecuta la acción compensatoria liberarConductor() cuando el pago es rechazado.',
      files: [{
        name: 'PedidoSagaOrquestador.java',
        code: 'conductoresReservados.add(conductorId);\nif (valorCentavos > 500_000) {\n    conductoresReservados.remove(conductorId); // acción compensatoria\n    return Map.of("pedidoId", pedidoId, "estadoSaga", "COMPENSADA",\n            "conductorReservado", false, "motivo", "Pago rechazado: conductor liberado automáticamente");\n}\nreturn Map.of("pedidoId", pedidoId, "estadoSaga", "COMPLETADA", "conductorReservado", true);',
      }],
      active: 'PedidoSagaOrquestador.java',
      output: {
        cmd: 'curl POST /sagas/pedidos (18000 vs 999000 centavos)',
        lines: [
          '18000  -> {"pedidoId":101,"estadoSaga":"COMPLETADA","conductorReservado":true}',
          '999000 -> {"estadoSaga":"COMPENSADA","pedidoId":102,"conductorReservado":false}',
        ],
      },
    },
  ],
};

export const MS11_EXPAND_CONTRACT: LiveCodeConfig = {
  title: 'Expand & Contract en reparto-ms: evolucionar contratos sin caídas',
  steps: [
    {
      caption: 'Error típico: renombrar monto a valorCentavos en un solo despliegue rompe todos los consumidores antiguos al instante.',
      files: [{
        name: 'PedidoEventRoto.java',
        code: '// MAL: cambio destructivo (breaking change) en producción\npublic record PedidoCreadoEvent(Long pedidoId, int valorCentavos) {}\n// Los consumidores v1 buscan "monto" y fallan',
      }],
      active: 'PedidoEventRoto.java',
      output: {
        cmd: 'Despliegue sin compatibilidad hacia atrás',
        lines: ['✘ Error en facturacion-service: campo "monto" ausente'],
      },
    },
    {
      caption: 'Solución en caliente: Fase Expand publica ambos campos (monto y valorCentavos) hasta que todos los consumidores migran a v2.',
      files: [{
        name: 'PedidoCreadoEvent.java',
        code: '@JsonIgnoreProperties(ignoreUnknown = true)\npublic record PedidoCreadoEvent(\n    Long pedidoId,\n    @Deprecated int monto,\n    int valorCentavos\n) {}',
      }],
      active: 'PedidoCreadoEvent.java',
      output: {
        cmd: 'curl -s http://localhost:8082/pedidos/expand/101',
        lines: ['{"monto":18000,"pedidoId":101,"valorCentavos":18000}'],
      },
    },
  ],
};

export const MS11_DLT_REPLAY: LiveCodeConfig = {
  title: 'Reproceso seguro (Replay) desde DLT en reparto-ms',
  steps: [
    {
      caption: 'Error típico: reenviar mensajes de la Dead Letter Topic (DLT) antes de desplegar la corrección del bug los devuelve a la DLT.',
      files: [{
        name: 'Terminal',
        code: '# MAL: redrive con el mismo bug aún activo en producción\n$ ./scripts/redrive-dlt.sh pagos.dlt Pedido.events',
      }],
      active: 'Terminal',
      output: {
        cmd: 'Bucle infinito de fallos',
        lines: ['✘ 120 mensajes reenviados -> 120 fallan otra vez con la misma excepción'],
      },
    },
    {
      caption: 'Solución: 1) desplegar el fix, 2) verificar deduplicación por eventId, 3) probar lote canario (--limit 10) y 4) vaciar DLT.',
      files: [{
        name: 'runbook-replay-dlt.sh',
        code: 'curl -fsS http://localhost:8083/actuator/health >/dev/null\n./scripts/redrive-dlt.sh --from pagos.dlt --to Pedido.events --limit 10',
      }],
      active: 'runbook-replay-dlt.sh',
      output: {
        cmd: 'Replay canario verificado',
        lines: ['10/10 mensajes reprocesados sin cobros duplicados | pagos.dlt lag = 0'],
      },
    },
  ],
};
