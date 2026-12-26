import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const RX01_JSX: LiveCodeConfig = {
  title: 'Lo que sale de las llaves',
  steps: [
    {
      caption: 'La expresión se calcula.',
      files: [f('Encabezado.jsx', '<p>Total: {precio * unidades}</p>')],
      active: 'Encabezado.jsx',
      output: { cmd: 'npx tsx probar/jsx.jsx', lines: ['<p>Total: 90</p>'] },
    },
    {
      caption: 'El texto peligroso se muestra como texto.',
      files: [f('Encabezado.jsx', '<small>{comentario}</small>')],
      active: 'Encabezado.jsx',
      output: { cmd: 'npx tsx probar/jsx.jsx', lines: ['<small>&lt;script&gt;alert(1)&lt;/script&gt;</small>'] },
    },
  ],
};

export const RX01_PROPS: LiveCodeConfig = {
  title: 'El mismo molde, otros datos',
  steps: [
    {
      caption: 'Cada uso pasa lo suyo.',
      files: [f('TarjetaProducto.jsx', 'function TarjetaProducto({ nombre, precio, agotado = false })')],
      active: 'TarjetaProducto.jsx',
      output: { cmd: 'npx tsx probar/props.jsx', lines: ['Teclado · $30', 'Monitor · $100 · agotado'] },
    },
  ],
};

export const RX01_COMPONER: LiveCodeConfig = {
  title: 'Cajas dentro de cajas',
  steps: [
    {
      caption: 'El panel envuelve lo que reciba.',
      files: [f('Panel.jsx', '<section><h2>{titulo}</h2>{children}</section>')],
      active: 'Panel.jsx',
      output: { cmd: 'npx tsx probar/componer.jsx', lines: ['<h2>Catálogo</h2>', '<article>Teclado · $30</article>'] },
    },
  ],
};
