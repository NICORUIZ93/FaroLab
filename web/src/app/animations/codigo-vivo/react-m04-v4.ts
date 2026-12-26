import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const RX04_EFECTO: LiveCodeConfig = {
  title: 'Montar, cambiar, limpiar',
  steps: [
    {
      caption: 'Primero pinta, luego el efecto.',
      files: [f('Sala.jsx', 'useEffect(() => { ...; return () => ... }, [sala])')],
      active: 'Sala.jsx',
      output: { cmd: 'npx tsx probar/efecto.jsx', lines: ['pintando ventas', 'conectar ventas'] },
    },
    {
      caption: 'Al cambiar, limpia lo anterior.',
      files: [f('efecto.jsx', 'rerender(<Sala sala="soporte" />)')],
      active: 'efecto.jsx',
      output: { cmd: 'npx tsx probar/efecto.jsx', lines: ['desconectar ventas', 'conectar soporte', 'desconectar soporte'] },
    },
  ],
};

export const RX04_FETCH: LiveCodeConfig = {
  title: 'Del servidor a la lista',
  steps: [
    {
      caption: 'El servidor responde.',
      files: [f('Pedidos.jsx', 'fetch(`${API}/pedidos`)')],
      active: 'Pedidos.jsx',
      output: { cmd: 'npx tsx probar/pedidos.jsx', lines: ['antes: Cargando…', 'después: Ana 90, Luis 40'] },
    },
  ],
};

export const RX04_CARRERA: LiveCodeConfig = {
  title: 'Gana la última petición',
  steps: [
    {
      caption: 'El error se muestra.',
      files: [f('Lista.jsx', 'if (!r.ok) throw new Error(`HTTP ${r.status}`)')],
      active: 'Lista.jsx',
      output: { cmd: 'npx tsx probar/estados.jsx', lines: ['roto: Error: HTTP 500'] },
    },
    {
      caption: 'La respuesta vieja se descarta.',
      files: [f('Lista.jsx', 'return () => control.abort();')],
      active: 'Lista.jsx',
      output: { cmd: 'npx tsx probar/estados.jsx', lines: ['tras cambiar de lento a rapido: rapido'] },
    },
  ],
};
