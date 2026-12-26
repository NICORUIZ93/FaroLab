import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SAV10_COMPONENTES: LiveCodeConfig = {
  title: 'Los datos deciden lo que se ve',
  steps: [
    {
      caption: 'Un pedido nuevo muestra el botón de pagar.',
      files: [f('src/Tarjeta.tsx', "{pedido.estado === 'pagado' ? <strong>Pagado</strong> : <button>Pagar</button>}")],
      active: 'src/Tarjeta.tsx',
      output: { cmd: 'npx tsx src/ver.tsx', lines: ['<p>Ana: $45.000</p>', '<button>Pagar</button>'] },
    },
    {
      caption: 'El texto con etiquetas llega escapado.',
      files: [f('src/ver.tsx', "cliente: '<img src=x onerror=alert(1)>'")],
      active: 'src/ver.tsx',
      output: { cmd: 'npx tsx src/ver.tsx', lines: ['<p>&lt;img src=x onerror=alert(1)&gt;: $30.000</p>', '<strong>Pagado</strong>'] },
    },
  ],
};

export const SAV10_REDUX: LiveCodeConfig = {
  title: 'Acción, reducer, estado nuevo',
  steps: [
    {
      caption: 'Agregar el mismo producto sube la cantidad.',
      files: [f('src/carrito.ts', 'if (existente) existente.cantidad += 1;')],
      active: 'src/carrito.ts',
      output: { cmd: 'npx tsx src/usar-carrito.ts', lines: ['agregar TEC    TEC-01x2 | total 90000'] },
    },
    {
      caption: 'Quitar devuelve una lista nueva y el estado viejo no se toca.',
      files: [f('src/carrito.ts', 'return lineas.filter((l) => l.sku !== payload);')],
      active: 'src/carrito.ts',
      output: { cmd: 'npx tsx src/usar-carrito.ts', lines: ['quitar TEC     MOU-02x1 | total 30000', 'el estado anterior quedó intacto: true'] },
    },
  ],
};

export const SAV10_API: LiveCodeConfig = {
  title: 'Las cuatro situaciones',
  steps: [
    {
      caption: 'Mientras llegan los datos se avisa.',
      files: [f('src/Lista.tsx', "if (estado.tipo === 'cargando') return <p>Cargando…</p>;")],
      active: 'src/Lista.tsx',
      output: { cmd: 'npx tsx src/consumir.tsx', lines: ['<p>Cargando…</p>'] },
    },
    {
      caption: 'Una lista vacía no es un error.',
      files: [f('src/Lista.tsx', 'if (estado.pedidos.length === 0) return <p>No hay pedidos todavía.</p>;')],
      active: 'src/Lista.tsx',
      output: { cmd: 'npx tsx src/consumir.tsx', lines: ['<p>No hay pedidos todavía.</p>'] },
    },
    {
      caption: 'Un 404 y un servidor caído dan mensajes distintos.',
      files: [f('src/Lista.tsx', "if (!r.ok) return { tipo: 'error', ... };")],
      active: 'src/Lista.tsx',
      output: { cmd: 'npx tsx src/consumir.tsx', lines: ['<p role="alert">el servidor respondió 404</p>', '<p role="alert">no hay conexión con el servidor</p>'] },
    },
  ],
};
