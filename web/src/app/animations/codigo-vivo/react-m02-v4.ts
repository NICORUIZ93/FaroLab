import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const RX02_ESTADO: LiveCodeConfig = {
  title: 'Cambiar y repintar',
  steps: [
    {
      caption: 'Un clic, un render nuevo.',
      files: [f('Contador.jsx', 'setN(n => n + 1)')],
      active: 'Contador.jsx',
      output: { cmd: 'npx tsx probar/contador.jsx', lines: ['inicio: 0', 'tras 1 clic: 1'] },
    },
    {
      caption: 'Tres llamadas con la misma foto suman uno.',
      files: [f('Contador.jsx', 'setN(n + 1); setN(n + 1); setN(n + 1);')],
      active: 'Contador.jsx',
      output: { cmd: 'npx tsx probar/contador.jsx', lines: ['+3 con foto: 2', '+3 con función: 5'] },
    },
  ],
};

export const RX02_EVENTOS: LiveCodeConfig = {
  title: 'El aviso sube',
  steps: [
    {
      caption: 'El hijo llama a la función del padre.',
      files: [f('Buscador.jsx', 'onChange={e => alCambiar(e.target.value)}')],
      active: 'Buscador.jsx',
      output: { cmd: 'npx tsx probar/eventos.jsx', lines: ['buscando: tecla', 'envíos: 1'] },
    },
  ],
};

export const RX02_INMUTABLE: LiveCodeConfig = {
  title: 'Otro arreglo, otro render',
  steps: [
    {
      caption: 'Mutar no repinta.',
      files: [f('Carrito.jsx', 'items.push(nombre); setItems(items);')],
      active: 'Carrito.jsx',
      output: { cmd: 'npx tsx probar/carrito.jsx', lines: ['con push: 0 productos'] },
    },
    {
      caption: 'Copiar sí.',
      files: [f('Carrito.jsx', 'setItems(actual => [...actual, nombre])')],
      active: 'Carrito.jsx',
      output: { cmd: 'npx tsx probar/carrito.jsx', lines: ['con copia: 2 productos', 'sin Mouse: Teclado'] },
    },
  ],
};
