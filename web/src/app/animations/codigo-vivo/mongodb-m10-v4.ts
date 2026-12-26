import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const MDB10_CAIDA: LiveCodeConfig = {
  title: 'El conjunto elige otro primario',
  steps: [
    {
      caption: 'Un primario y dos secundarios.',
      files: [f('estado.js', 'rs.status().members')],
      active: 'estado.js',
      output: { cmd: 'bash correr.sh estado.js', lines: ['PRIMARY, SECONDARY, SECONDARY'] },
    },
    {
      caption: 'Cae m1 y se sigue escribiendo.',
      files: [f('escribir.js', 'writeConcern: { w: "majority" }')],
      active: 'escribir.js',
      output: { cmd: 'NODO=m2 bash correr.sh escribir.js', lines: ['nuevo primario distinto de m1: true', 'guardados: 2'] },
    },
  ],
};

export const MDB10_SHARD: LiveCodeConfig = {
  title: 'Dos shards, una sola colección',
  steps: [
    {
      caption: 'Los documentos se reparten.',
      files: [f('repartir.js', 'sh.shardCollection("tienda.envios",', '  { guia: "hashed" })')],
      active: 'repartir.js',
      output: { cmd: 'mongosh --quiet --file /lab/repartir.js', lines: ['total por mongos: 1000'] },
    },
    {
      caption: 'La clave decide cuántos responden.',
      files: [f('repartir.js', 'find({ guia: "G-7" })')],
      active: 'repartir.js',
      output: { cmd: 'mongosh --quiet --file /lab/repartir.js', lines: ['por guia: 1 shard', 'por ciudad: 2 shards'] },
    },
  ],
};

export const MDB10_PROYECTO: LiveCodeConfig = {
  title: 'Requisitos comprobados',
  steps: [
    {
      caption: 'Compras válidas y rechazadas.',
      files: [f('comprar.js', 'sesion.withTransaction(() => { ... })')],
      active: 'comprar.js',
      output: { cmd: 'bash correr.sh comprar.js', lines: ['r3 Eva: sin stock', 'r1 Ana: repetida'] },
    },
    {
      caption: 'La prueba sigue en verde sin m1.',
      files: [f('verificar.js', 'revisar("stock sin negativos", ...)')],
      active: 'verificar.js',
      output: { cmd: 'NODO=m2 bash correr.sh verificar.js', lines: ['OK stock sin negativos', 'OK sin compras repetidas'] },
    },
  ],
};
