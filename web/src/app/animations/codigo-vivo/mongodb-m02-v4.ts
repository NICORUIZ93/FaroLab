import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const MDB02_INCRUSTAR: LiveCodeConfig = {
  title: 'La línea conserva su precio',
  steps: [
    {
      caption: 'El catálogo sube y el pedido no cambia.',
      files: [f('incrustar.js', 'lineas: [{ sku: "A1", precio: 2000, cant: 2 }]')],
      active: 'incrustar.js',
      output: { cmd: 'bash correr.sh incrustar.js', lines: ['precio en catálogo: 2500', 'precio en el pedido: 2000'] },
    },
  ],
};

export const MDB02_REFERENCIA: LiveCodeConfig = {
  title: 'Unir por _id',
  steps: [
    {
      caption: '$lookup trae el cliente actual.',
      files: [f('referencia.js', '{ $lookup: { from: "clientes", localField: "clienteId", foreignField: "_id", as: "cliente" } }')],
      active: 'referencia.js',
      output: { cmd: 'bash correr.sh referencia.js', lines: ['P-001 lo pidió Ana María'] },
    },
    {
      caption: 'Si se borra el cliente, la lista queda vacía.',
      files: [f('referencia.js', 'db.clientes.deleteOne({ _id: "C1" })')],
      active: 'referencia.js',
      output: { cmd: 'bash correr.sh referencia.js', lines: ['tras borrar el cliente: 0'] },
    },
  ],
};

export const MDB02_LIMITE: LiveCodeConfig = {
  title: 'El límite de 16 MB y $slice',
  steps: [
    {
      caption: 'Un documento demasiado grande se rechaza.',
      files: [f('limite.js', 'db.log.insertOne({ datos: "x".repeat(17 * 1024 * 1024) })')],
      active: 'limite.js',
      output: { cmd: 'bash correr.sh limite.js', lines: ['rechazado: más de 16 MB'] },
    },
    {
      caption: '$slice conserva solo los tres últimos.',
      files: [f('limite.js', '$push: { ultimos: { $each: [i], $slice: -3 } }')],
      active: 'limite.js',
      output: { cmd: 'bash correr.sh limite.js', lines: ['últimos: [3,4,5]'] },
    },
  ],
};
