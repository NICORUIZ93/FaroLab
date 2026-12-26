import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const RX07_CONTEXT: LiveCodeConfig = {
  title: 'Del proveedor al nieto',
  steps: [
    {
      caption: 'El nieto lee sin recibir props.',
      files: [f('Tema.jsx', 'const { tema } = useContext(TemaContext);')],
      active: 'Tema.jsx',
      output: { cmd: 'npx tsx probar/tema.jsx', lines: ['inicial: claro', 'tras el clic: oscuro'] },
    },
  ],
};

export const RX07_HOOKS: LiveCodeConfig = {
  title: 'La misma lógica, estados separados',
  steps: [
    {
      caption: 'Cada uso tiene su valor.',
      files: [f('useInterruptor.js', 'const a = useInterruptor(); const b = useInterruptor();')],
      active: 'useInterruptor.js',
      output: { cmd: 'npx tsx probar/hook.jsx', lines: ['a: true | b: false'] },
    },
    {
      caption: 'Recuerda entre visitas.',
      files: [f('useGuardado.js', 'localStorage.setItem(clave, JSON.stringify(valor))')],
      active: 'useGuardado.js',
      output: { cmd: 'npx tsx probar/hook.jsx', lines: ['al volver: 3'] },
    },
  ],
};
