import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SQLX07_OVER: LiveCodeConfig = {
  title: 'El total junto a cada fila',
  steps: [
    {
      caption: 'Cada fila ve su grupo.',
      files: [f('ventana.sql', 'SUM(stock) OVER (PARTITION BY categoria)')],
      active: 'ventana.sql',
      output: { cmd: 'sqlite3 -box aurora.db < ventana.sql', lines: ['│ Mouse      │ Periféricos │ 30    │ 42              │ 51.7      │', '│ Teclado    │ Periféricos │ 12    │ 42              │ 20.7      │'] },
    },
  ],
};

export const SQLX07_RANK: LiveCodeConfig = {
  title: 'Qué pasa con los empates',
  steps: [
    {
      caption: 'Tres numeraciones.',
      files: [f('ranking.sql', 'ROW_NUMBER() / RANK() / DENSE_RANK()')],
      active: 'ranking.sql',
      output: { cmd: 'sqlite3 -box aurora.db < ranking.sql', lines: ['│ Beto     │ 90    │ 2          │ 1    │ 1          │', '│ Caro     │ 80    │ 3          │ 3    │ 2          │'] },
    },
    {
      caption: 'El mejor de cada equipo.',
      files: [f('ranking.sql', 'WHERE puesto = 1')],
      active: 'ranking.sql',
      output: { cmd: 'sqlite3 -box aurora.db < ranking.sql', lines: ['│ norte  │ Ana      │ 90    │', '│ sur    │ Caro     │ 80    │'] },
    },
  ],
};

export const SQLX07_LAG: LiveCodeConfig = {
  title: 'Comparar con el mes anterior',
  steps: [
    {
      caption: 'Acumulado y variación.',
      files: [f('acumulado.sql', 'SUM(total) OVER (ORDER BY mes ROWS UNBOUNDED PRECEDING)', 'total - LAG(total) OVER (ORDER BY mes)')],
      active: 'acumulado.sql',
      output: { cmd: 'sqlite3 -box aurora.db < acumulado.sql', lines: ['│ 2026-01 │ 17000  │ 17000     │           │', '│ 2026-02 │ 387500 │ 404500    │ 370500    │'] },
    },
  ],
};
