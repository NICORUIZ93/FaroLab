import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SQLX08_PLAN: LiveCodeConfig = {
  title: 'De leer todo a ir directo',
  steps: [
    {
      caption: 'Antes: recorre la tabla.',
      files: [f('plan.sql', 'SELECT COUNT(*) FROM eventos', 'WHERE cliente_id = 42;')],
      active: 'plan.sql',
      output: { cmd: 'sqlite3 -box aurora.db < plan.sql', lines: ['`--SCAN eventos'] },
    },
    {
      caption: 'Después: busca en el índice.',
      files: [f('plan.sql', 'CREATE INDEX ix_eventos_cliente', 'ON eventos (cliente_id);')],
      active: 'plan.sql',
      output: { cmd: 'sqlite3 -box aurora.db < plan.sql', lines: ['`--SEARCH eventos USING COVERING INDEX ix_eventos_cliente (cliente_id=?)'] },
    },
  ],
};

export const SQLX08_COMPUESTO: LiveCodeConfig = {
  title: 'Cuándo se usa el índice',
  steps: [
    {
      caption: 'Prefijo correcto.',
      files: [f('compuesto.sql', "WHERE cliente_id = 42 AND fecha >= '2026-06-01'")],
      active: 'compuesto.sql',
      output: { cmd: 'sqlite3 -box aurora.db < compuesto.sql', lines: ['`--SEARCH eventos USING INDEX ix_cliente_fecha (cliente_id=? AND fecha>?)'] },
    },
    {
      caption: 'Una función lo anula.',
      files: [f('compuesto.sql', "WHERE substr(fecha, 1, 7) = '2026-06'")],
      active: 'compuesto.sql',
      output: { cmd: 'sqlite3 -box aurora.db < compuesto.sql', lines: ['`--SCAN eventos'] },
    },
  ],
};

export const SQLX08_COVERING: LiveCodeConfig = {
  title: 'Con y sin ir a la tabla',
  steps: [
    {
      caption: 'Pide una columna de más.',
      files: [f('covering.sql', 'SELECT fecha, monto ...')],
      active: 'covering.sql',
      output: { cmd: 'sqlite3 -box aurora.db < covering.sql', lines: ['`--SEARCH eventos USING INDEX ix_cliente_fecha (cliente_id=?)'] },
    },
    {
      caption: 'El índice lo tiene todo.',
      files: [f('covering.sql', 'CREATE INDEX ix_cubre', 'ON eventos (cliente_id, fecha, monto);')],
      active: 'covering.sql',
      output: { cmd: 'sqlite3 -box aurora.db < covering.sql', lines: ['`--SEARCH eventos USING COVERING INDEX ix_cubre (cliente_id=?)'] },
    },
  ],
};
