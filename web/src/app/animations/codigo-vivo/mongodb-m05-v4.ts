import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const MDB05_INDICE: LiveCodeConfig = {
  title: 'El mismo filtro, con y sin índice',
  steps: [
    {
      caption: 'Sin índice lee los 50.000.',
      files: [f('simple.js', 'plan("sin índice", consulta())')],
      active: 'simple.js',
      output: { cmd: 'bash correr.sh simple.js', lines: ['sin índice | COLLSCAN | claves: 0 | documentos: 50000 | devueltos: 100'] },
    },
    {
      caption: 'Con índice lee solo los 100 suyos.',
      files: [f('simple.js', 'db.pedidos.createIndex({ cliente: 1 })')],
      active: 'simple.js',
      output: { cmd: 'bash correr.sh simple.js', lines: ['con índice | IXSCAN > FETCH | claves: 100 | documentos: 100 | devueltos: 100'] },
    },
  ],
};

export const MDB05_ESR: LiveCodeConfig = {
  title: 'Orden ESR',
  steps: [
    {
      caption: 'El rango antes del orden obliga a ordenar.',
      files: [f('compuesto.js', '{ cliente: 1, total: 1, fecha: 1 }')],
      active: 'compuesto.js',
      output: { cmd: 'bash correr.sh compuesto.js', lines: ['E-R-S | IXSCAN > SORT > FETCH | claves: 50 | documentos: 50 | devueltos: 50'] },
    },
    {
      caption: 'Con ESR no hay SORT.',
      files: [f('compuesto.js', '{ cliente: 1, fecha: 1, total: 1 }')],
      active: 'compuesto.js',
      output: { cmd: 'bash correr.sh compuesto.js', lines: ['E-S-R | IXSCAN > FETCH'] },
    },
  ],
};

export const MDB05_REGLAS: LiveCodeConfig = {
  title: 'Único, parcial y cubierta',
  steps: [
    {
      caption: 'El segundo correo igual se rechaza.',
      files: [f('reglas.js', 'createIndex({ correo: 1 }, { unique: true })')],
      active: 'reglas.js',
      output: { cmd: 'bash correr.sh reglas.js', lines: ['repetido rechazado: 11000'] },
    },
    {
      caption: 'Consulta cubierta: cero documentos leídos.',
      files: [f('reglas.js', '.find({ cliente: "c7" }, { _id: 0, cliente: 1 })')],
      active: 'reglas.js',
      output: { cmd: 'bash correr.sh reglas.js', lines: ['cubierta | IXSCAN > PROJECTION_COVERED | claves: 100 | documentos: 0 | devueltos: 100'] },
    },
  ],
};
