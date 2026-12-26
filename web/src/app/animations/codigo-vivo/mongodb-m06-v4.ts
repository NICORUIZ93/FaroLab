import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const MDB06_ATOMICO: LiveCodeConfig = {
  title: 'La condición viaja con la escritura',
  steps: [
    {
      caption: 'Diez compradores, tres unidades.',
      files: [f('atomico.js', 'updateOne({ _id: "A1", stock: { $gt: 0 } }, { $inc: { stock: -1 } })')],
      active: 'atomico.js',
      output: { cmd: 'bash correr.sh atomico.js', lines: ['ventas logradas: 3 | stock final: 0'] },
    },
  ],
};

export const MDB06_TRANSACCION: LiveCodeConfig = {
  title: 'Todo o nada',
  steps: [
    {
      caption: 'La transferencia válida mueve las dos cuentas.',
      files: [f('transferir.js', 'sesion.withTransaction(() => { ... })')],
      active: 'transferir.js',
      output: { cmd: 'bash correr.sh transferir.js', lines: ['transferir 30: ana 70 | luis 30'] },
    },
    {
      caption: 'Sin saldo, no cambia ninguna.',
      files: [f('transferir.js', 'throw new Error("saldo insuficiente")')],
      active: 'transferir.js',
      output: { cmd: 'bash correr.sh transferir.js', lines: ['transferir 500: saldo insuficiente', 'quedan: ana 70 | luis 30'] },
    },
  ],
};

export const MDB06_CONFLICTO: LiveCodeConfig = {
  title: 'Lo que se ve desde fuera',
  steps: [
    {
      caption: 'Antes del commit, fuera sigue el valor viejo.',
      files: [f('aislamiento.js', 'uno.startTransaction()')],
      active: 'aislamiento.js',
      output: { cmd: 'bash correr.sh aislamiento.js', lines: ['dentro: 50 | fuera: 100'] },
    },
    {
      caption: 'La segunda transacción choca.',
      files: [f('aislamiento.js', 'dos.startTransaction()')],
      active: 'aislamiento.js',
      output: { cmd: 'bash correr.sh aislamiento.js', lines: ['conflicto: WriteConflict', 'después del commit, fuera: 50'] },
    },
  ],
};
