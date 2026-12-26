import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SQLX06_NOTIN: LiveCodeConfig = {
  title: 'NOT IN y un NULL',
  steps: [
    {
      caption: 'NOT IN se queda vacío.',
      files: [f('exists.sql', 'NOT IN (SELECT ciudad FROM clientes)')],
      active: 'exists.sql',
      output: { cmd: 'sqlite3 -box aurora.db < exists.sql', lines: ['│ con_not_in     │ 0            │'] },
    },
    {
      caption: 'NOT EXISTS acierta.',
      files: [f('exists.sql', 'NOT EXISTS (SELECT 1 FROM clientes c', '            WHERE c.ciudad = d.ciudad)')],
      active: 'exists.sql',
      output: { cmd: 'sqlite3 -box aurora.db < exists.sql', lines: ['│ con_not_exists │ 1            │'] },
    },
  ],
};

export const SQLX06_CTE: LiveCodeConfig = {
  title: 'Paso a paso',
  steps: [
    {
      caption: 'Dos pasos con nombre.',
      files: [f('cte.sql', 'WITH por_pedido AS (...),', '     por_cliente AS (...)')],
      active: 'cte.sql',
      output: { cmd: 'sqlite3 -box aurora.db < cte.sql', lines: ['│ Ana    │ 270500  │', '│ Sofía  │ 134000  │'] },
    },
  ],
};

export const SQLX06_RECURSIVA: LiveCodeConfig = {
  title: 'La consulta que se llama a sí misma',
  steps: [
    {
      caption: 'Bajar por el árbol.',
      files: [f('recursiva.sql', 'SELECT c.id, c.nombre, a.nivel + 1', 'FROM categorias c JOIN arbol a ON c.padre_id = a.id')],
      active: 'recursiva.sql',
      output: { cmd: 'sqlite3 -box aurora.db < recursiva.sql', lines: ['│ Teclados    │ 2     │'] },
    },
    {
      caption: 'Los meses sin ventas también salen.',
      files: [f('recursiva.sql', "SELECT date(mes, '+1 month') FROM meses", "WHERE mes < '2026-04-01'")],
      active: 'recursiva.sql',
      output: { cmd: 'sqlite3 -box aurora.db < recursiva.sql', lines: ['│ 2026-04 │ 0       │'] },
    },
  ],
};
