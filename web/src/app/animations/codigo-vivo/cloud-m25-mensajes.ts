import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CL25_GRAPHQL: LiveCodeConfig = {
  title: 'El cliente elige los campos',
  steps: [
    {
      caption: 'Pide solo el total.',
      files: [f('consulta', '{ pedido(id: "1") { total } }')],
      active: 'consulta',
      output: { cmd: 'bash gql.sh', lines: ['{"data":{"pedido":{"total":50000}}}'] },
    },
    {
      caption: 'La misma dirección devuelve más campos si se piden.',
      files: [f('consulta', '{ pedido(id: "1") { cliente total } }')],
      active: 'consulta',
      output: { cmd: 'bash gql.sh', lines: ['{"data":{"pedido":{"cliente":"ana","total":50000}}}'] },
    },
  ],
};

export const CL25_DIARIO: LiveCodeConfig = {
  title: 'Leer no gasta los eventos',
  steps: [
    {
      caption: 'Facturación lee y confirma su posición.',
      files: [f('leer.py', 'consumidor.commit()')],
      active: 'leer.py',
      output: { cmd: 'python leer.py $KAFKA facturacion', lines: ['facturacion p1 creado -> pagado -> enviado', 'facturacion p2 creado', 'facturacion leyó 4'] },
    },
    {
      caption: 'Otro grupo llega después y lee toda la historia.',
      files: [f('leer.py', 'auto_offset_reset="earliest"')],
      active: 'leer.py',
      output: { cmd: 'python leer.py $KAFKA auditoria', lines: ['auditoria p1 creado -> pagado -> enviado', 'auditoria p2 creado', 'auditoria leyó 4'] },
    },
  ],
};

export const CL25_COLA: LiveCodeConfig = {
  title: 'Sin confirmar, vuelve a la cola',
  steps: [
    {
      caption: 'El trabajador muere antes de confirmar.',
      files: [f('trabajar.py', 'os._exit(1)')],
      active: 'trabajar.py',
      output: { cmd: 'python trabajar.py $COLA caer', lines: ['enviando a ana', 'me caí antes de confirmar'] },
    },
    {
      caption: 'El mensaje se entrega otra vez, marcado.',
      files: [f('trabajar.py', 'canal.basic_ack(metodo.delivery_tag)')],
      active: 'trabajar.py',
      output: { cmd: 'python trabajar.py $COLA', lines: ['enviando a ana (otra vez)', 'enviando a luis', 'enviando a marta'] },
    },
  ],
};
