import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SAV07_UNITARIAS: LiveCodeConfig = {
  title: 'Afirmar lo esperado',
  steps: [
    {
      caption: 'La prueba fija el resultado correcto.',
      files: [f('pruebas/total.test.ts', 'assert.equal(total([...]), 120000);')],
      active: 'pruebas/total.test.ts',
      output: { cmd: 'npx tsx --test pruebas/total.test.ts', lines: ['✔ suma precio por cantidad'] },
    },
    {
      caption: 'También se prueba que lo inválido falle.',
      files: [f('pruebas/total.test.ts', 'assert.throws(() => total([], 150), RangeError);')],
      active: 'pruebas/total.test.ts',
      output: { cmd: 'npx tsx --test pruebas/total.test.ts', lines: ['✔ rechaza descuentos imposibles', 'ℹ pass 3'] },
    },
  ],
};

export const SAV07_INTEGRACION: LiveCodeConfig = {
  title: 'La petición entra por la puerta real',
  steps: [
    {
      caption: 'Supertest llama a la ruta y la prueba mira estado y cuerpo.',
      files: [f('pruebas/api.test.ts', "const r = await request(app).post('/cotizar').send({ ... });", 'assert.equal(r.status, 200);')],
      active: 'pruebas/api.test.ts',
      output: { cmd: 'npx tsx --test pruebas/api.test.ts', lines: ['✔ cotiza un pedido válido'] },
    },
    {
      caption: 'Los errores también tienen contrato.',
      files: [f('pruebas/api.test.ts', 'assert.equal(r.status, 400);')],
      active: 'pruebas/api.test.ts',
      output: { cmd: 'npx tsx --test pruebas/api.test.ts', lines: ['✔ responde 400 sin items', '✔ responde 400 con un descuento imposible'] },
    },
  ],
};

export const SAV07_REGRESION: LiveCodeConfig = {
  title: 'Romper a propósito',
  steps: [
    {
      caption: 'Alguien "optimiza" y borra el descuento.',
      files: [f('src/total.ts', 'return Math.round(bruto);')],
      active: 'src/total.ts',
      output: { cmd: 'npx tsx --test pruebas/*.test.ts', lines: ['✖ aplica el descuento', 'ℹ fail 1'] },
    },
    {
      caption: 'El código de salida avisa al CI.',
      files: [f('src/total.ts', 'return Math.round((bruto * (100 - descuentoPct)) / 100);')],
      active: 'src/total.ts',
      output: { cmd: 'echo $?', lines: ['código de salida: 1'] },
    },
  ],
};
