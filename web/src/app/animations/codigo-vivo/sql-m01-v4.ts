import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SQLX01_PARENTESIS: LiveCodeConfig = {
  title: 'Los paréntesis cambian el resultado',
  steps: [
    {
      caption: 'Sin paréntesis entran de más.',
      files: [f('filtros.sql', "WHERE categoria = 'Periféricos'", "   OR categoria = 'Accesorios' AND stock > 0")],
      active: 'filtros.sql',
      output: { cmd: 'sqlite3 -box aurora.db < filtros.sql', lines: ['│     sin_parentesis      │', '│ Teclado, Mouse, Soporte │'] },
    },
    {
      caption: 'Con paréntesis, la intención.',
      files: [f('filtros.sql', "WHERE (categoria = 'Periféricos'", "   OR categoria = 'Accesorios') AND precio_centavos < 5000")],
      active: 'filtros.sql',
      output: { cmd: 'sqlite3 -box aurora.db < filtros.sql', lines: ['│ con_parentesis │', '│ Teclado, Mouse, Soporte │'] },
    },
  ],
};

export const SQLX01_ORDEN: LiveCodeConfig = {
  title: 'Páginas estables',
  steps: [
    {
      caption: 'La segunda página.',
      files: [f('orden.sql', 'ORDER BY precio_centavos DESC, id', 'LIMIT 2 OFFSET 2;')],
      active: 'orden.sql',
      output: { cmd: 'sqlite3 -box aurora.db < orden.sql', lines: ['│ Teclado │ 9000            │', '│ Mouse   │ 4000            │'] },
    },
    {
      caption: 'Continuar desde el último visto.',
      files: [f('orden.sql', 'WHERE precio_centavos < 65000')],
      active: 'orden.sql',
      output: { cmd: 'sqlite3 -box aurora.db < orden.sql', lines: ['│ Teclado │ 9000            │', '│ Mouse   │ 4000            │'] },
    },
  ],
};

export const SQLX01_DISTINCT: LiveCodeConfig = {
  title: 'Sin repetidos',
  steps: [
    {
      caption: 'Cada categoría una vez.',
      files: [f('distintos.sql', 'SELECT DISTINCT categoria FROM productos', 'ORDER BY categoria;')],
      active: 'distintos.sql',
      output: { cmd: 'sqlite3 -box aurora.db < distintos.sql', lines: ['│ Accesorios  │', '│ Periféricos │'] },
    },
  ],
};
