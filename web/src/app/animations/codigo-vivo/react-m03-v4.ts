import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const RX03_CONDICIONAL: LiveCodeConfig = {
  title: 'El cero que se cuela',
  steps: [
    {
      caption: 'Con && y cero aparece un 0.',
      files: [f('Aviso.jsx', '{cantidad && <b>hay productos</b>}')],
      active: 'Aviso.jsx',
      output: { cmd: 'npx tsx probar/condicional.jsx', lines: ['mal: <div>0</div>'] },
    },
    {
      caption: 'Comparando, no.',
      files: [f('Aviso.jsx', '{cantidad > 0 && <b>hay productos</b>}')],
      active: 'Aviso.jsx',
      output: { cmd: 'npx tsx probar/condicional.jsx', lines: ['bien: <div></div>'] },
    },
  ],
};

export const RX03_LISTA: LiveCodeConfig = {
  title: 'De datos a filas',
  steps: [
    {
      caption: 'Todos los productos.',
      files: [f('Catalogo.jsx', 'visibles.map(p => <li key={p.id}>...</li>)')],
      active: 'Catalogo.jsx',
      output: { cmd: 'npx tsx probar/lista.jsx', lines: ['Teclado, Mouse, Monitor | total 160'] },
    },
    {
      caption: 'Filtrar y el vacío.',
      files: [f('Catalogo.jsx', 'if (visibles.length === 0) return <p>Sin resultados</p>')],
      active: 'Catalogo.jsx',
      output: { cmd: 'npx tsx probar/lista.jsx', lines: ['filtro "mo": Mouse, Monitor | total 130', 'filtro "xyz": Sin resultados'] },
    },
  ],
};

export const RX03_KEY: LiveCodeConfig = {
  title: 'La nota se queda en la fila',
  steps: [
    {
      caption: 'Con índice, la nota cambia de dueño.',
      files: [f('Notas.jsx', 'key={i}')],
      active: 'Notas.jsx',
      output: { cmd: 'npx tsx probar/keys.jsx', lines: ['con índice: Mouse = "frágil"'] },
    },
    {
      caption: 'Con id, sigue a su producto.',
      files: [f('Notas.jsx', 'key={p.id}')],
      active: 'Notas.jsx',
      output: { cmd: 'npx tsx probar/keys.jsx', lines: ['con id: Teclado = "frágil"'] },
    },
  ],
};
