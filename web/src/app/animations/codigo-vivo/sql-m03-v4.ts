import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SQLX03_CONTEO: LiveCodeConfig = {
  title: 'Contar no es siempre lo mismo',
  steps: [
    {
      caption: 'Filas frente a valores.',
      files: [f('agregados.sql', 'COUNT(*), COUNT(descuento_pct)')],
      active: 'agregados.sql',
      output: { cmd: 'sqlite3 -box aurora.db < agregados.sql', lines: ['│ 6     │ 3             │'] },
    },
  ],
};

export const SQLX03_GRUPOS: LiveCodeConfig = {
  title: 'Una fila por grupo',
  steps: [
    {
      caption: 'Por categoría.',
      files: [f('grupos.sql', 'GROUP BY categoria')],
      active: 'grupos.sql',
      output: { cmd: 'sqlite3 -box aurora.db < grupos.sql', lines: ['│ Periféricos │ 42       │', '│ Accesorios  │ 2         │ 8        │'] },
    },
    {
      caption: 'Por mes.',
      files: [f('grupos.sql', "GROUP BY strftime('%Y-%m', fecha)")],
      active: 'grupos.sql',
      output: { cmd: 'sqlite3 -box aurora.db < grupos.sql', lines: ['│ 2026-02 │ 2       │'] },
    },
  ],
};

export const SQLX03_HAVING: LiveCodeConfig = {
  title: 'Antes o después de agrupar',
  steps: [
    {
      caption: 'HAVING filtra grupos.',
      files: [f('having.sql', 'HAVING SUM(stock) > 5')],
      active: 'having.sql',
      output: { cmd: 'sqlite3 -box aurora.db < having.sql', lines: ['│ Periféricos │ 42       │', '│ Accesorios  │ 8        │'] },
    },
    {
      caption: 'WHERE en una agregación falla.',
      files: [f('having.sql', 'WHERE SUM(stock) > 5')],
      active: 'having.sql',
      output: { cmd: 'sqlite3 -box aurora.db < having.sql', lines: ['Parse error near line 7: misuse of aggregate: SUM()'] },
    },
  ],
};
