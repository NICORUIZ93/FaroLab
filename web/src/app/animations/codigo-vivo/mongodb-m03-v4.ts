import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const MDB03_OPERADORES: LiveCodeConfig = {
  title: 'Filtros con operadores',
  steps: [
    {
      caption: 'Rango y ciudad a la vez.',
      files: [f('operadores.js', '{ total: { $gte: 25000 }, ciudad: "Cali" }')],
      active: 'operadores.js',
      output: { cmd: 'bash correr.sh operadores.js', lines: ['caros en Cali: 2'] },
    },
  ],
};

export const MDB03_LISTAS: LiveCodeConfig = {
  title: 'La misma línea, o líneas distintas',
  steps: [
    {
      caption: 'Sin $elemMatch se mezclan las líneas.',
      files: [f('listas.js', '{ "lineas.sku": "B1", "lineas.cant": 3 }', '{ lineas: { $elemMatch: { sku: "B1", cant: 3 } } }')],
      active: 'listas.js',
      output: { cmd: 'bash correr.sh listas.js', lines: ['B1 y cant 3 en cualquier línea: 10', 'B1 con cant 3 en la misma línea: 0'] },
    },
  ],
};

export const MDB03_PAGINAS: LiveCodeConfig = {
  title: 'Dos formas de pasar de página',
  steps: [
    {
      caption: 'Saltando y continuando desde la última clave.',
      files: [f('paginas.js', '.skip(3).limit(3)', 'find({ _id: { $lt: 28 } })')],
      active: 'paginas.js',
      output: { cmd: 'bash correr.sh paginas.js', lines: ['página 2 con skip: 27,26,25', 'página 2 por clave: 27,26,25'] },
    },
  ],
};
