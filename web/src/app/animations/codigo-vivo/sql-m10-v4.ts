import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SQLX10_VISTA: LiveCodeConfig = {
  title: 'La vista oculta columnas',
  steps: [
    {
      caption: 'Solo lo público.',
      files: [f('vista.sql', 'CREATE VIEW catalogo AS', 'SELECT sku, nombre, ... FROM productos;')],
      active: 'vista.sql',
      output: { cmd: 'sqlite3 -box aurora.db < vista.sql', lines: ['│ TEC-01 │ Teclado    │ 90.0   │ disponible │'] },
    },
  ],
};

export const SQLX10_TRIGGER: LiveCodeConfig = {
  title: 'Cada cambio deja rastro',
  steps: [
    {
      caption: 'El trigger anota el precio.',
      files: [f('trigger.sql', 'CREATE TRIGGER audita_precio', 'AFTER UPDATE OF precio_centavos ON productos ...')],
      active: 'trigger.sql',
      output: { cmd: 'sqlite3 -box aurora.db < trigger.sql', lines: ['│ TEC-01 │ 9000  │ 9900    │'] },
    },
  ],
};

export const SQLX10_PROC: LiveCodeConfig = {
  title: 'Una venta atómica en la base',
  steps: [
    {
      caption: 'La función calcula.',
      files: [f('rutinas.sql', 'SELECT con_iva(10000);')],
      active: 'rutinas.sql',
      output: { cmd: 'docker exec -i pg psql -U postgres -q < rutinas.sql', lines: [' 11900'] },
    },
    {
      caption: 'El procedimiento descuenta o rechaza.',
      files: [f('rutinas.sql', 'CALL vender(1, 2);', 'CALL vender(1, 50);')],
      active: 'rutinas.sql',
      output: { cmd: 'docker exec -i pg psql -U postgres -q < rutinas.sql', lines: ['ERROR:  stock insuficiente'] },
    },
  ],
};
