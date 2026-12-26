import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SQLX15_TABLERO: LiveCodeConfig = {
  title: 'Del detalle al tablero',
  steps: [
    {
      caption: 'Participación por categoría.',
      files: [f('tablero.sql', 'SUM(ingresos) OVER ()')],
      active: 'tablero.sql',
      output: { cmd: 'sqlite3 -box aurora.db < tablero.sql', lines: ['│ Equipos     │ 1        │ 250000   │ 61.8 │'] },
    },
    {
      caption: 'La comprobación cuadra.',
      files: [f('tablero.sql', 'SELECT SUM(ingresos) ...')],
      active: 'tablero.sql',
      output: { cmd: 'sqlite3 -box aurora.db < tablero.sql', lines: ['│ cuadra  │'] },
    },
  ],
};

export const SQLX15_RFM: LiveCodeConfig = {
  title: 'Quién compra, cuánto y hace cuánto',
  steps: [
    {
      caption: 'Todos los clientes aparecen.',
      files: [f('rfm.sql', 'FROM clientes c', 'LEFT JOIN ventas_pagadas v ...')],
      active: 'rfm.sql',
      output: { cmd: 'sqlite3 -box aurora.db < rfm.sql', lines: ['│ Ana    │ 26            │ 2          │ 270500 │ recurrente  │', '│ Luis   │               │ 0          │ 0      │ sin compras │'] },
    },
  ],
};

export const SQLX15_AUDITORIA: LiveCodeConfig = {
  title: 'Integridad y plan de ejecución',
  steps: [
    {
      caption: 'Antes y después del índice.',
      files: [f('auditoria.sql', 'CREATE INDEX ix_pedidos_cliente', 'ON pedidos (cliente_id, estado);')],
      active: 'auditoria.sql',
      output: { cmd: 'sqlite3 -box aurora.db < auditoria.sql', lines: ['`--SCAN pedidos', '`--SEARCH pedidos USING COVERING INDEX ix_pedidos_cliente (cliente_id=? AND estado=?)'] },
    },
    {
      caption: 'La integridad está en orden.',
      files: [f('auditoria.sql', 'PRAGMA integrity_check;')],
      active: 'auditoria.sql',
      output: { cmd: 'sqlite3 -box aurora.db < auditoria.sql', lines: ['│ ok              │'] },
    },
  ],
};
