import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const JLOG15_NIVELES: LiveCodeConfig = {
  title: 'El mismo programa, otra configuración',
  steps: [
    {
      caption: 'Con INFO no sale debug.',
      files: [f('logback.xml', '<root level="${NIVEL:-INFO}">')],
      active: 'logback.xml',
      output: { cmd: 'java -cp "lib/*:." Niveles.java', lines: ['INFO  pedidos - servicio arrancado puerto=8080', 'ERROR pedidos - stock agotado sku=A1'] },
    },
    {
      caption: 'Con DEBUG, sí. Sin recompilar.',
      files: [f('logback.xml', 'NIVEL=DEBUG')],
      active: 'logback.xml',
      output: { cmd: 'NIVEL=DEBUG java -cp "lib/*:." Niveles.java', lines: ['DEBUG pedidos - carrito=[A1, A2]'] },
    },
  ],
};

export const JLOG15_MDC: LiveCodeConfig = {
  title: 'El contexto que se queda pegado',
  steps: [
    {
      caption: 'Sin limpiar, el id se hereda.',
      files: [f('Contexto.java', 'MDC.put("pedidoId", id);')],
      active: 'Contexto.java',
      output: { cmd: 'java -cp "lib/*:." Contexto.java', lines: ['INFO  [P-1] tarea sin pedido'] },
    },
    {
      caption: 'Con try se limpia solo.',
      files: [f('Contexto.java', 'try (var c = MDC.putCloseable("pedidoId", id))')],
      active: 'Contexto.java',
      output: { cmd: 'java -cp "lib/*:." Contexto.java', lines: ['INFO  [-] tarea sin pedido'] },
    },
  ],
};

export const JLOG15_ARCHIVO: LiveCodeConfig = {
  title: 'Del error al archivo',
  steps: [
    {
      caption: 'La excepción va al final.',
      files: [f('Archivo.java', 'log.error("cobro fallido pedido={}", "P-9", e);')],
      active: 'Archivo.java',
      output: { cmd: 'grep -A1 "cobro fallido" logs/app.log', lines: ['java.lang.IllegalStateException: banco caído'] },
    },
    {
      caption: 'La tarjeta se enmascara.',
      files: [f('Archivo.java', 'enmascarar(tarjeta)')],
      active: 'Archivo.java',
      output: { cmd: 'grep "tarjeta" logs/app.log', lines: ['INFO  cobrando tarjeta=**** 1111'] },
    },
  ],
};
