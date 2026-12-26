import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SQLX11_JSON: LiveCodeConfig = {
  title: 'Leer e indexar dentro del JSON',
  steps: [
    {
      caption: 'Cada fila trae sus claves.',
      files: [f('json.sql', "json_extract(datos, '$.switch')")],
      active: 'json.sql',
      output: { cmd: 'sqlite3 -box aurora.db < json.sql', lines: ['│ Teclado  │ rojo   │          │'] },
    },
    {
      caption: 'Índice sobre la expresión.',
      files: [f('json.sql', 'CREATE INDEX ix_switch ON fichas', "(json_extract(datos, '$.switch'));")],
      active: 'json.sql',
      output: { cmd: 'sqlite3 -box aurora.db < json.sql', lines: ['`--SEARCH fichas USING INDEX ix_switch (<expr>=?)'] },
    },
  ],
};

export const SQLX11_FTS: LiveCodeConfig = {
  title: 'Buscar sin tildes y por prefijo',
  steps: [
    {
      caption: 'Sin tilde y con prefijo.',
      files: [f('buscar.sql', "WHERE docs MATCH 'raton'", "WHERE docs MATCH 'inalamb*'")],
      active: 'buscar.sql',
      output: { cmd: 'sqlite3 -box aurora.db < buscar.sql', lines: ['│ Ratón inalámbrico │'] },
    },
  ],
};

export const SQLX11_PART: LiveCodeConfig = {
  title: 'Solo se lee un año',
  steps: [
    {
      caption: 'La poda deja una partición.',
      files: [f('particiones.sql', 'EXPLAIN (COSTS OFF)', "SELECT * FROM ventas WHERE fecha >= '2026-01-01';")],
      active: 'particiones.sql',
      output: { cmd: 'docker exec -i pg psql -U postgres -q < particiones.sql', lines: [' ventas_2026 |     2'] },
    },
    {
      caption: 'Archivar es separar.',
      files: [f('particiones.sql', 'ALTER TABLE ventas', 'DETACH PARTITION ventas_2025;')],
      active: 'particiones.sql',
      output: { cmd: 'docker exec -i pg psql -U postgres -q < particiones.sql', lines: [' quedan '] },
    },
  ],
};
