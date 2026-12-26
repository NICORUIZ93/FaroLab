import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const RX00_ARRANQUE: LiveCodeConfig = {
  title: 'Del archivo a la pantalla',
  steps: [
    {
      caption: 'App dice qué se ve.',
      files: [f('App.jsx', 'export default function App() {', '  return <h1>Tienda Aurora</h1>;', '}')],
      active: 'App.jsx',
      output: { cmd: 'npx tsx probar/inicio.jsx', lines: ['<h1>Tienda Aurora</h1>'] },
    },
    {
      caption: 'El proyecto compila.',
      files: [f('main.jsx', 'createRoot(...).render(<App />)')],
      active: 'main.jsx',
      output: { cmd: 'npm run -s build', lines: ['compila'] },
    },
  ],
};

export const RX00_DATOS: LiveCodeConfig = {
  title: 'Cambian los datos, cambia la vista',
  steps: [
    {
      caption: 'Con cero productos.',
      files: [f('Carrito.jsx', '<p>Carrito: {cantidad} productos</p>')],
      active: 'Carrito.jsx',
      output: { cmd: 'npx tsx probar/datos.jsx', lines: ['<p>Carrito: 0 productos</p>'] },
    },
    {
      caption: 'Con tres productos.',
      files: [f('datos.jsx', 'rerender(<Carrito cantidad={3} />)')],
      active: 'datos.jsx',
      output: { cmd: 'npx tsx probar/datos.jsx', lines: ['<p>Carrito: 3 productos</p>'] },
    },
  ],
};
