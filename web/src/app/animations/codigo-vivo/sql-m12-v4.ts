import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SQLX12_INYECCION: LiveCodeConfig = {
  title: 'El mismo texto, dos resultados',
  steps: [
    {
      caption: 'Concatenado: devuelve todo.',
      files: [f('inyeccion.py', 'f"... WHERE nombre = \'{entrada}\'"')],
      active: 'inyeccion.py',
      output: { cmd: 'python3 inyeccion.py', lines: ['concatenada: 6 filas'] },
    },
    {
      caption: 'Parametrizado: no devuelve nada.',
      files: [f('inyeccion.py', 'db.execute("... WHERE nombre = ?", (entrada,))')],
      active: 'inyeccion.py',
      output: { cmd: 'python3 inyeccion.py', lines: ['parametrizada: 0 filas'] },
    },
  ],
};

export const SQLX12_BACKUP: LiveCodeConfig = {
  title: 'Copiar, borrar y recuperar',
  steps: [
    {
      caption: 'La copia conserva las 6 filas.',
      files: [f('restaurar.sh', 'sqlite3 aurora.db ".backup copia.db"', 'sqlite3 copia.db "PRAGMA integrity_check;"')],
      active: 'restaurar.sh',
      output: { cmd: 'bash restaurar.sh', lines: ['integridad: ok', 'restaurados: 6'] },
    },
  ],
};

export const SQLX12_EXPAND: LiveCodeConfig = {
  title: 'Cambiar pesos a la columna nueva',
  steps: [
    {
      caption: 'Expandir y rellenar.',
      files: [f('migrar.sql', 'ALTER TABLE productos ADD COLUMN precio_pesos REAL;', 'UPDATE productos SET precio_pesos = ...')],
      active: 'migrar.sql',
      output: { cmd: 'sqlite3 -box aurora.db < migrar.sql', lines: ['│ pendientes │', '│ 0          │'] },
    },
    {
      caption: 'Contraer al final.',
      files: [f('migrar.sql', 'ALTER TABLE productos', 'DROP COLUMN precio_centavos;')],
      active: 'migrar.sql',
      output: { cmd: 'sqlite3 -box aurora.db < migrar.sql', lines: ['│  sku   │ precio_pesos │'] },
    },
  ],
};
