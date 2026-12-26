import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const MDB04_GRUPO: LiveCodeConfig = {
  title: 'De pedidos a gasto por cliente',
  steps: [
    {
      caption: 'Solo los pagados, agrupados por cliente.',
      files: [f('gasto.js', '{ $match: { estado: "PAGADO" } }', '{ $group: { _id: "$cliente", gasto: { $sum: "$total" } } }')],
      active: 'gasto.js',
      output: { cmd: 'bash correr.sh gasto.js', lines: ['ana 11000 en 2', 'eva 3500 en 1', 'luis 2000 en 1'] },
    },
  ],
};

export const MDB04_UNWIND: LiveCodeConfig = {
  title: 'Por producto y por ciudad',
  steps: [
    {
      caption: '$unwind abre las líneas.',
      files: [f('productos.js', '{ $unwind: "$lineas" }')],
      active: 'productos.js',
      output: { cmd: 'bash correr.sh productos.js', lines: ['pan 16', 'cafe 4'] },
    },
    {
      caption: '$lookup añade la ciudad.',
      files: [f('productos.js', '{ $lookup: { from: "clientes", ... } }')],
      active: 'productos.js',
      output: { cmd: 'bash correr.sh productos.js', lines: ['Bogotá 3'] },
    },
  ],
};

export const MDB04_INFORME: LiveCodeConfig = {
  title: 'Un tablero en una consulta',
  steps: [
    {
      caption: 'Meses y mayor pedido en una sola pasada.',
      files: [f('informe.js', '{ $facet: { porMes: [...], mayor: [...] } }')],
      active: 'informe.js',
      output: { cmd: 'bash correr.sh informe.js', lines: ['2026-01 2', '2026-02 2', 'mayor pedido: 1 6000'] },
    },
  ],
};
