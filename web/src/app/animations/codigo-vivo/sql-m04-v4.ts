import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SQLX04_NORMALIZAR: LiveCodeConfig = {
  title: 'Un dato, un solo sitio',
  steps: [
    {
      caption: 'Repetido, se contradice.',
      files: [f('ancha.sql', "UPDATE ventas SET email = 'ana@nuevo.com'", 'WHERE rowid = 1;')],
      active: 'ancha.sql',
      output: { cmd: 'sqlite3 -box ancha.db < ancha.sql', lines: ['│ Ana     │ 2             │'] },
    },
    {
      caption: 'Separado, se cambia una vez.',
      files: [f('ancha.sql', "UPDATE clientes SET email = 'ana@nuevo.com'", 'WHERE id = 1;')],
      active: 'ancha.sql',
      output: { cmd: 'sqlite3 -box ancha.db < ancha.sql', lines: ['│ emails_de_ana_normalizado │', '│ HOLA10 │ 1          │ 1        │'] },
    },
  ],
};

export const SQLX04_FK: LiveCodeConfig = {
  title: 'Sin huérfanos',
  steps: [
    {
      caption: 'Apagadas, entra cualquier cosa.',
      files: [f('fk.sql', 'PRAGMA foreign_keys = OFF;')],
      active: 'fk.sql',
      output: { cmd: 'sqlite3 -box aurora.db < fk.sql', lines: ['│ huerfanos │', '│ HOLA10 │ 1          │ 1        │'] },
    },
    {
      caption: 'Encendidas, se rechaza.',
      files: [f('fk.sql', 'PRAGMA foreign_keys = ON;')],
      active: 'fk.sql',
      output: { cmd: 'sqlite3 -box aurora.db < fk.sql', lines: ['Runtime error near line 7: FOREIGN KEY constraint failed (19)'] },
    },
  ],
};

export const SQLX04_REGLAS: LiveCodeConfig = {
  title: 'La base dice que no',
  steps: [
    {
      caption: 'Cantidad inválida.',
      files: [f('reglas.sql', 'CHECK (cantidad > 0)')],
      active: 'reglas.sql',
      output: { cmd: 'sqlite3 -box aurora.db < reglas.sql', lines: ['Runtime error near line 9: CHECK constraint failed: cantidad > 0 (19)'] },
    },
    {
      caption: 'Pareja repetida.',
      files: [f('reglas.sql', 'UNIQUE (cupon, cliente_id)')],
      active: 'reglas.sql',
      output: { cmd: 'sqlite3 -box aurora.db < reglas.sql', lines: ['Runtime error near line 8: UNIQUE constraint failed: cupones_usados.cupon, cupones_usados.cliente_id (19)'] },
    },
  ],
};
