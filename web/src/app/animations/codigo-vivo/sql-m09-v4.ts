import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SQLX09_ACID: LiveCodeConfig = {
  title: 'Un fallo a mitad no deja restos',
  steps: [
    {
      caption: 'La compra falla y no queda nada.',
      files: [f('compra.sql', '.bail on', 'BEGIN;', 'UPDATE productos SET stock = stock - 1 ...')],
      active: 'compra.sql',
      output: { cmd: 'sqlite3 -box aurora.db < compra.sql', lines: ['Runtime error near line 7: CHECK constraint failed: stock (19)', '│ stock_despues │', '│ 12            │'] },
    },
  ],
};

export const SQLX09_AISLAMIENTO: LiveCodeConfig = {
  title: 'La misma consulta, dos respuestas',
  steps: [
    {
      caption: 'Read Committed ve el cambio.',
      files: [f('leer.sql', 'BEGIN ISOLATION LEVEL READ COMMITTED;')],
      active: 'leer.sql',
      output: { cmd: 'bash aislamiento.sh', lines: ['antes|100', 'despues|150'] },
    },
    {
      caption: 'Repeatable Read mantiene la foto.',
      files: [f('leer.sql', 'BEGIN ISOLATION LEVEL REPEATABLE READ;')],
      active: 'leer.sql',
      output: { cmd: 'bash aislamiento.sh', lines: ['antes|100', 'despues|100'] },
    },
  ],
};

export const SQLX09_BLOQUEOS: LiveCodeConfig = {
  title: 'Dos compradores, una unidad',
  steps: [
    {
      caption: 'FOR UPDATE: el segundo espera y ve 0.',
      files: [f('comprar.sql', 'SELECT stock FROM inventario', 'WHERE id = 1 FOR UPDATE;')],
      active: 'comprar.sql',
      output: { cmd: 'bash carrera.sh', lines: ['comprado por ana', 'sin stock para luis'] },
    },
    {
      caption: 'Orden contrario: deadlock.',
      files: [f('deadlock.sh', 'UPDATE id=1 ... id=2', 'UPDATE id=2 ... id=1')],
      active: 'deadlock.sh',
      output: { cmd: 'bash deadlock.sh', lines: ['deadlock detected'] },
    },
  ],
};
