import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const RX09_MEMO: LiveCodeConfig = {
  title: 'Cuántas veces se pinta',
  steps: [
    {
      caption: 'Sin memo, siempre.',
      files: [f('Lenta.jsx', '<Fila alElegir={() => {}} />')],
      active: 'Lenta.jsx',
      output: { cmd: 'npx tsx probar/renders.jsx', lines: ['sin memo: 4 renders'] },
    },
    {
      caption: 'Con memo y función estable, una.',
      files: [f('Lenta.jsx', 'const elegir = useCallback(() => {}, []);')],
      active: 'Lenta.jsx',
      output: { cmd: 'npx tsx probar/renders.jsx', lines: ['memo con función nueva: 4 renders', 'memo + useCallback: 1 renders'] },
    },
  ],
};

export const RX09_PRUEBAS: LiveCodeConfig = {
  title: 'Verde y rojo',
  steps: [
    {
      caption: 'Las pruebas pasan.',
      files: [f('contador.test.jsx', 'expect(screen.getByRole("status").textContent).toBe("1");')],
      active: 'contador.test.jsx',
      output: { cmd: 'npx vitest run', lines: ['Tests  2 passed (2)'] },
    },
    {
      caption: 'Un error se detecta.',
      files: [f('Contador.jsx', 'setN(n + 2)')],
      active: 'Contador.jsx',
      output: { cmd: 'npx vitest run', lines: ['Tests  1 failed | 1 passed (2)'] },
    },
  ],
};

export const RX09_PROYECTO: LiveCodeConfig = {
  title: 'Requisitos comprobados',
  steps: [
    {
      caption: 'Flujo completo.',
      files: [f('tienda.test.jsx', 'await usuario.click(boton("Confirmar pedido"));')],
      active: 'tienda.test.jsx',
      output: { cmd: 'npx vitest run --reporter=verbose', lines: ['✓ pruebas/tienda.test.jsx > compra: agrega, confirma y vacía el carrito'] },
    },
    {
      caption: 'Si el servidor falla, nada se pierde.',
      files: [f('tienda.test.jsx', 'fetch responde 500')],
      active: 'tienda.test.jsx',
      output: { cmd: 'npx vitest run --reporter=verbose', lines: ['✓ pruebas/tienda.test.jsx > si el servidor falla, conserva el carrito'] },
    },
  ],
};
