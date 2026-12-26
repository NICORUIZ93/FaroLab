import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SQLX02_NULL: LiveCodeConfig = {
  title: '= NULL no encuentra nada',
  steps: [
    {
      caption: 'Cero filas frente a tres.',
      files: [f('nulos.sql', 'WHERE descuento_pct = NULL', 'WHERE descuento_pct IS NULL')],
      active: 'nulos.sql',
      output: { cmd: 'sqlite3 -box aurora.db < nulos.sql', lines: ['│ con_igual │', '│ Cable HDMI │ 0     │ agotado    │'] },
    },
    {
      caption: 'COALESCE pone un valor.',
      files: [f('nulos.sql', 'COALESCE(descuento_pct, 0)')],
      active: 'nulos.sql',
      output: { cmd: 'sqlite3 -box aurora.db < nulos.sql', lines: ['│ Mouse   │ 4000            │       │ 4000  │'] },
    },
  ],
};

export const SQLX02_CASE: LiveCodeConfig = {
  title: 'La primera condición gana',
  steps: [
    {
      caption: 'Etiqueta por existencias.',
      files: [f('case.sql', "CASE WHEN stock = 0 THEN 'agotado'", "     WHEN stock < 6 THEN 'pocas'", "     ELSE 'disponible' END")],
      active: 'case.sql',
      output: { cmd: 'sqlite3 -box aurora.db < case.sql', lines: ['│ Cable HDMI │ 0     │ agotado    │', '│ Portátil   │ 3     │ pocas      │'] },
    },
  ],
};

export const SQLX02_FUNCIONES: LiveCodeConfig = {
  title: 'Transformar al leer',
  steps: [
    {
      caption: 'División entera y real.',
      files: [f('funciones.sql', 'SELECT 9050 / 100, 9050 / 100.0;')],
      active: 'funciones.sql',
      output: { cmd: 'sqlite3 -box aurora.db < funciones.sql', lines: ['│ 90     │ 90.5 │'] },
    },
    {
      caption: 'Fechas calculadas.',
      files: [f('funciones.sql', "date(fecha, '+30 days')")],
      active: 'funciones.sql',
      output: { cmd: 'sqlite3 -box aurora.db < funciones.sql', lines: ['│ 1  │ 2026-01 │ 2026-02-14 │'] },
    },
  ],
};
