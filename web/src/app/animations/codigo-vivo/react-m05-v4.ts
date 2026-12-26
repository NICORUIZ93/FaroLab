import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const RX05_STORE: LiveCodeConfig = {
  title: 'Un almacén, un slice',
  steps: [
    {
      caption: 'El carrito empieza vacío.',
      files: [f('carrito.js', 'createSlice({ name: "carrito", initialState: { items: [] } })')],
      active: 'carrito.js',
      output: { cmd: 'npx tsx probar/store.jsx', lines: ['inicio: {"carrito":{"items":[]}}'] },
    },
  ],
};

export const RX05_ACCIONES: LiveCodeConfig = {
  title: 'Despachar y obtener otro estado',
  steps: [
    {
      caption: 'La acción es un objeto.',
      files: [f('acciones.jsx', 'store.dispatch(agregado(teclado))')],
      active: 'acciones.jsx',
      output: { cmd: 'npx tsx probar/acciones.jsx', lines: ['carrito/agregado', 'unidades: 2 | total: 60'] },
    },
    {
      caption: 'El estado anterior no cambia.',
      files: [f('acciones.jsx', 'antes === store.getState()')],
      active: 'acciones.jsx',
      output: { cmd: 'npx tsx probar/acciones.jsx', lines: ['antes sigue con 1 | es otro objeto: true'] },
    },
  ],
};

export const RX05_COMPONENTES: LiveCodeConfig = {
  title: 'Uno escribe, otro lee',
  steps: [
    {
      caption: 'El botón despacha.',
      files: [f('Tienda.jsx', 'dispatch(agregado(p))')],
      active: 'Tienda.jsx',
      output: { cmd: 'npx tsx probar/tienda.jsx', lines: ['antes: Total $0', 'tras 2 clics: Total $60'] },
    },
  ],
};
