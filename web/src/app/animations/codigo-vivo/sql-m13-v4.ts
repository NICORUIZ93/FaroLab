import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SQLX13_ESTRELLA: LiveCodeConfig = {
  title: 'Cargar la estrella y cuadrarla',
  steps: [
    {
      caption: 'Los totales cuadran.',
      files: [f('estrella.sql', 'SELECT SUM(monto) FROM hechos_ventas;')],
      active: 'estrella.sql',
      output: { cmd: 'sqlite3 -box aurora.db < estrella.sql', lines: ['│ origen   │ 404500 │', '│ estrella │ 404500 │'] },
    },
    {
      caption: 'Misma forma para cada pregunta.',
      files: [f('tablero.sql', 'SUM(h.monto) ... JOIN dim ... GROUP BY')],
      active: 'tablero.sql',
      output: { cmd: 'sqlite3 -box aurora.db < tablero.sql', lines: ['│ 2026 │ 1   │ Periféricos │ 17000  │ 1       │'] },
    },
  ],
};
