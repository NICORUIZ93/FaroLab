import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SQLX00_TABLA: LiveCodeConfig = {
  title: 'Crear la tabla y ver sus reglas',
  steps: [
    {
      caption: 'La tabla queda creada.',
      files: [f('crear.sql', 'CREATE TABLE productos (', '  id INTEGER PRIMARY KEY,', '  sku TEXT NOT NULL UNIQUE', ');')],
      active: 'crear.sql',
      output: { cmd: 'sqlite3 -box aurora.db < crear.sql', lines: ['│ sku             │ TEXT    │ 1           │'] },
    },
  ],
};

export const SQLX00_INSERT: LiveCodeConfig = {
  title: 'Las reglas protegen los datos',
  steps: [
    {
      caption: 'Entran tres productos.',
      files: [f('insertar.sql', 'INSERT INTO productos (sku, nombre, precio_centavos)', "VALUES ('TEC-01', 'Teclado', 9000);")],
      active: 'insertar.sql',
      output: { cmd: 'sqlite3 -box aurora.db < insertar.sql', lines: ['│ TEC-01 │ Teclado │ 90.0   │ 12    │'] },
    },
    {
      caption: 'Un código repetido se rechaza.',
      files: [f('insertar.sql', "INSERT ... VALUES ('TEC-01', 'Otro', 1);")],
      active: 'insertar.sql',
      output: { cmd: 'sqlite3 -box aurora.db < insertar.sql', lines: ['Runtime error near line 8: UNIQUE constraint failed: productos.sku (19)'] },
    },
  ],
};

export const SQLX00_UPDATE: LiveCodeConfig = {
  title: 'Cambiar lo justo',
  steps: [
    {
      caption: 'Solo cambia una fila.',
      files: [f('cambiar.sql', 'UPDATE productos SET stock = stock - 1', "WHERE sku = 'TEC-01';")],
      active: 'cambiar.sql',
      output: { cmd: 'sqlite3 -box aurora.db < cambiar.sql', lines: ['│ filas_cambiadas │', '│ 1               │'] },
    },
    {
      caption: 'El borrado sin WHERE se deshace.',
      files: [f('cambiar.sql', 'BEGIN;', 'DELETE FROM productos;', 'ROLLBACK;')],
      active: 'cambiar.sql',
      output: { cmd: 'sqlite3 -box aurora.db < cambiar.sql', lines: ['│ dentro_de_la_transaccion │', '│ despues_del_rollback │'] },
    },
  ],
};
