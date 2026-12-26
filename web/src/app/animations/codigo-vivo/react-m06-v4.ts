import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const RX06_RUTAS: LiveCodeConfig = {
  title: 'La URL decide la pantalla',
  steps: [
    {
      caption: 'Cada ruta, su pantalla.',
      files: [f('Rutas.jsx', '<Route path="/productos" element={<Productos />} />')],
      active: 'Rutas.jsx',
      output: { cmd: 'npx tsx probar/rutas.jsx', lines: ['/ -> Inicio', '/nada -> No existe'] },
    },
    {
      caption: 'El enlace navega sin recargar.',
      files: [f('Rutas.jsx', '<Link to="/productos">Productos</Link>')],
      active: 'Rutas.jsx',
      output: { cmd: 'npx tsx probar/rutas.jsx', lines: ['clic en Productos -> Catálogo'] },
    },
  ],
};

export const RX06_PARAMS: LiveCodeConfig = {
  title: 'El id viene en la dirección',
  steps: [
    {
      caption: 'Se lee y se busca.',
      files: [f('Detalle.jsx', 'const { id } = useParams();')],
      active: 'Detalle.jsx',
      output: { cmd: 'npx tsx probar/detalle.jsx', lines: ['/productos/42 -> Teclado (string)', '/productos/99 -> No existe el producto 99'] },
    },
  ],
};

export const RX06_FORMULARIO: LiveCodeConfig = {
  title: 'Validar antes de enviar',
  steps: [
    {
      caption: 'Vacío: se explica qué falta.',
      files: [f('Pedido.jsx', 'const errores = validar(valores);')],
      active: 'Pedido.jsx',
      output: { cmd: 'npx tsx probar/formulario.jsx', lines: ['vacío: Escribe tu nombre | Mínimo 1 unidad'] },
    },
    {
      caption: 'Correcto: se envía.',
      files: [f('Pedido.jsx', 'alEnviar({ ...valores, unidades: Number(valores.unidades) })')],
      active: 'Pedido.jsx',
      output: { cmd: 'npx tsx probar/formulario.jsx', lines: ['enviado: {"nombre":"Ana","unidades":3}'] },
    },
  ],
};
