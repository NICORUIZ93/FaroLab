import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SQLX05_INNER: LiveCodeConfig = {
  title: 'Reconstruir una factura',
  steps: [
    {
      caption: 'Cuatro tablas, una factura.',
      files: [f('factura.sql', 'JOIN clientes c ON c.id = p.cliente_id', 'JOIN items_pedido i ON i.pedido_id = p.id', 'JOIN productos pr ON pr.id = i.producto_id')],
      active: 'factura.sql',
      output: { cmd: 'sqlite3 -box aurora.db < factura.sql', lines: ['│ Ana     │ Teclado  │ 1        │ 9000     │', '│ Ana     │ Mouse    │ 2        │ 8000     │'] },
    },
  ],
};

export const SQLX05_LEFT: LiveCodeConfig = {
  title: 'Los que no aparecen',
  steps: [
    {
      caption: 'Cliente sin pedidos.',
      files: [f('left.sql', 'LEFT JOIN pedidos p ON p.cliente_id = c.id', 'WHERE p.id IS NULL')],
      active: 'left.sql',
      output: { cmd: 'sqlite3 -box aurora.db < left.sql', lines: ['│ sin_pedidos │', '│ Mateo       │'] },
    },
    {
      caption: 'WHERE frente a ON.',
      files: [f('left.sql', "ON p.cliente_id = c.id AND p.estado = 'PAGADO'")],
      active: 'left.sql',
      output: { cmd: 'sqlite3 -box aurora.db < left.sql', lines: ['│ con_where │ 2        │', '│ con_on    │ 4        │'] },
    },
  ],
};

export const SQLX05_FANOUT: LiveCodeConfig = {
  title: 'Sumas infladas',
  steps: [
    {
      caption: 'El envío se cuenta dos veces.',
      files: [f('fanout.sql', 'SUM(e.envio) ... JOIN items_pedido')],
      active: 'fanout.sql',
      output: { cmd: 'sqlite3 -box aurora.db < fanout.sql', lines: ['│ inflado  │ 2000  │'] },
    },
    {
      caption: 'Agregando antes, bien.',
      files: [f('fanout.sql', '(SELECT pedido_id, SUM(...) GROUP BY pedido_id)')],
      active: 'fanout.sql',
      output: { cmd: 'sqlite3 -box aurora.db < fanout.sql', lines: ['│ correcto │ 1000  │'] },
    },
  ],
};
