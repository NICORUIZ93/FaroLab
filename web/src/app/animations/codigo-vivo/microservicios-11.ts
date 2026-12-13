import { LiveCodeConfig } from './codigo-vivo-model';

export const MS11_SAGAS: LiveCodeConfig = {
  title: 'Sagas y compensaciones: revertir stock cuando falla el cobro',
  steps: [
    {
      caption: 'Error típico: reservar stock y cobrar en pasos separados sin compensación deja inventario bloqueado si el pago falla.',
      files: [{
        name: 'SagaIncompleta.java',
        code: '// MAL: si cobrar() lanza excepción, el stock reservado queda colgado\nstockClient.reservar(pedido.sku(), pedido.cantidad());\npagoClient.cobrar(pedido.id(), pedido.total());',
      }],
      active: 'SagaIncompleta.java',
      output: {
        cmd: 'Fallo en pasarela de pagos',
        lines: [
          'catalogo-service: stock -2 unidades (RESERVADO)',
          '✘ pagos-service: Tarjeta rechazada -> stock nunca se liberó',
        ],
      },
    },
    {
      caption: 'Solución: máquina de estados explícita en PedidoSagaOrquestador que dispara liberarStock() idempotente al fallar el pago.',
      files: [{
        name: 'PedidoSagaOrquestador.java',
        code: 'public EstadoSaga ejecutar(Pedido pedido) {\n    stockClient.reservar(pedido.id(), pedido.sku());\n    try {\n        pagoClient.cobrar(pedido.id(), pedido.total());\n        return EstadoSaga.COMPLETADA;\n    } catch (PagoRechazadoException ex) {\n        stockClient.liberarReserva(pedido.id(), pedido.sku()); // compensación\n        return EstadoSaga.COMPENSADA;\n    }\n}',
      }],
      active: 'PedidoSagaOrquestador.java',
      output: {
        cmd: 'Traza de compensación Saga',
        lines: [
          'RESERVANDO_STOCK -> COBRANDO -> PAGO_RECHAZADO -> LIBERANDO_STOCK',
          'Estado final: COMPENSADA (inventario restaurado)',
        ],
      },
    },
  ],
};

export const MS11_EXPAND_CONTRACT: LiveCodeConfig = {
  title: 'Expand & Contract: evolucionar contratos JSON sin romper clientes',
  steps: [
    {
      caption: 'Error típico: renombrar monto a precioCentavos en un solo despliegue rompe todos los consumidores antiguos al instante.',
      files: [{
        name: 'PedidoEventRoto.java',
        code: '// MAL: cambio destructivo (breaking change) en producción\npublic record PedidoCreadoEvent(Long id, int precioCentavos) {}\n// Los consumidores viejos leen "monto" y reciben null/0',
      }],
      active: 'PedidoEventRoto.java',
      output: {
        cmd: 'Despliegue sin compatibilidad hacia atrás',
        lines: ['✘ NullPointerException en facturacion-service: campo "monto" ausente'],
      },
    },
    {
      caption: 'Solución: Fase Expand (publicar ambos campos), migrar consumidores y solo al final Fase Contract (retirar el viejo).',
      files: [{
        name: 'PedidoCreadoEvent.java',
        code: '// FASE EXPAND: ambos campos conviven durante la transición\npublic record PedidoCreadoEvent(\n    Long id,\n    @Deprecated int monto,\n    int precioCentavos\n) {}',
      }],
      active: 'PedidoCreadoEvent.java',
      output: {
        cmd: 'Despliegue con cero caídas',
        lines: [
          'Consumidores v1 leen "monto" -> OK',
          'Consumidores v2 leen "precioCentavos" -> OK (luego se retira monto)',
        ],
      },
    },
  ],
};

export const MS11_DLT_REPLAY: LiveCodeConfig = {
  title: 'Reproceso seguro (Replay) desde DLT sin duplicar efectos',
  steps: [
    {
      caption: 'Error típico: reenviar mensajes de la Dead Letter Topic (DLT) antes de desplegar la corrección del bug los devuelve a la DLT.',
      files: [{
        name: 'Terminal',
        code: '# MAL: redrive con el mismo bug aún desplegado en producción\n$ ./scripts/redrive-dlt.sh pagos.dlt pagos.events',
      }],
      active: 'Terminal',
      output: {
        cmd: 'Bucle infinito de fallos',
        lines: [
          '✘ 120 mensajes reenviados -> 120 fallan otra vez con el mismo bug',
          '✘ Log inundado y alertas disparadas nuevamente',
        ],
      },
    },
    {
      caption: 'Solución: 1) desplegar el fix, 2) confirmar idempotencia por eventId, 3) probar 1 mensaje canario y 4) lanzar el replay controlado.',
      files: [{
        name: 'runbook-replay-dlt.sh',
        code: '# 1. Confirmar versión corregida desplegada\ncurl -fsS http://localhost:8083/actuator/info\n# 2. Reprocesar lote controlado (consumidor filtra por eventId)\n./scripts/redrive-dlt.sh --from pagos.dlt --to pagos.events --limit 10',
      }],
      active: 'runbook-replay-dlt.sh',
      output: {
        cmd: 'Replay controlado',
        lines: [
          '10/10 mensajes procesados sin duplicar cobros',
          'pagos.dlt lag = 0',
        ],
      },
    },
  ],
};
