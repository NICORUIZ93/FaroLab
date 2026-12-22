import { LiveCodeConfig } from './codigo-vivo-model';

export const MS20_EVENT_SOURCING: LiveCodeConfig = {
  title: 'Event Sourcing: el estado es la suma de los eventos',
  steps: [
    {
      caption: 'Error típico: guardar solo el estado actual y sobrescribirlo. Cuando algo sale mal no hay historia: no sabes cómo llegó el pedido a ese estado.',
      files: [{
        name: 'PedidoRepo.java',
        code: '// MAL: UPDATE destructivo, se pierde el pasado\nUPDATE pedidos SET estado = \'ENVIADO\' WHERE id = \'P-100\';\n// ¿cuándo se pagó? ¿quién lo envió? no queda rastro',
      }],
      active: 'PedidoRepo.java',
      output: {
        cmd: 'tras varios cambios',
        lines: ['✘ solo queda el último estado; la historia se perdió'],
      },
    },
    {
      caption: 'Solución: guardar los EVENTOS (hechos del pasado) en un log append-only. El estado se reconstruye plegando los eventos uno a uno.',
      files: [{
        name: 'Es.java',
        code: 'sealed interface Evento permits PedidoCreado, PedidoPagado, PedidoEnviado {}\nrecord PedidoCreado(String id, long monto) implements Evento {}\nrecord PedidoPagado(String id) implements Evento {}\nrecord PedidoEnviado(String id, String guia) implements Evento {}\n\nPedido estado = null;\nfor (Evento e : log) estado = aplicar(estado, e); // plegar',
      }],
      active: 'Es.java',
      output: {
        cmd: 'log = [Creado, Pagado, Enviado]',
        lines: [
          'Estado reconstruido: Pedido[id=P-100, monto=45000, estado=ENVIADO, guia=GUIA-7788]',
          'Eventos en el log:   3',
        ],
      },
    },
  ],
};

export const MS20_CQRS: LiveCodeConfig = {
  title: 'CQRS: separar el modelo de escritura del de lectura',
  steps: [
    {
      caption: 'Problema: el mismo modelo sirve mal para escribir (validar comandos) y para leer (consultas rápidas de pantallas distintas). Se vuelve un monstruo.',
      files: [{
        name: 'Pedido.java',
        code: '// un solo modelo para TODO: comandos, reglas, y cada consulta\n// de la UI -> se llena de getters y vistas que no encajan',
      }],
      active: 'Pedido.java',
      output: {
        cmd: 'crece el sistema',
        lines: ['✘ el modelo único mezcla reglas de negocio con formas de lectura'],
      },
    },
    {
      caption: 'Solución (CQRS): el lado de ESCRITURA produce eventos; una PROYECCIÓN construye una vista de lectura a medida (p. ej. seguimiento) a partir de esos mismos eventos.',
      files: [{
        name: 'Es.java',
        code: '// read model: vista de seguimiento, derivada del log\nMap<String,String> vistaSeguimiento = new LinkedHashMap<>();\nfor (Evento e : log)\n  if (e instanceof PedidoEnviado s)\n    vistaSeguimiento.put(s.id(), s.guia());',
      }],
      active: 'Es.java',
      output: {
        cmd: 'proyectar la vista de lectura',
        lines: ['Vista de seguimiento (read model): {P-100=GUIA-7788}'],
      },
    },
  ],
};
