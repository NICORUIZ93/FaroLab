import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SAV06_IDEMPOTENCIA: LiveCodeConfig = {
  title: 'La misma clave no cobra dos veces',
  steps: [
    {
      caption: 'Primera vez: se cobra y responde 201.',
      files: [f('src/app.ts', 'vistas.set(clave, { huella, respuesta });')],
      active: 'src/app.ts',
      output: { cmd: 'cobrar abc 45000', lines: ['{"id":"AP-1","pedidoId":7,"monto":45000}  -> 201'] },
    },
    {
      caption: 'El reintento devuelve el mismo cobro, sin crear otro.',
      files: [f('src/app.ts', 'return void res.status(200).json(await previa.respuesta);')],
      active: 'src/app.ts',
      output: { cmd: 'cobrar abc 45000', lines: ['{"id":"AP-1","pedidoId":7,"monto":45000}  -> 200'] },
    },
    {
      caption: 'Reusar la clave con otro monto es un error.',
      files: [f('src/app.ts', 'if (previa.huella !== huella) return void res.status(422)...')],
      active: 'src/app.ts',
      output: { cmd: 'cobrar abc 99000', lines: ['{"error":"clave usada con otros datos"}  -> 422'] },
    },
  ],
};

export const SAV06_WEBHOOK: LiveCodeConfig = {
  title: 'Cuatro avisos, uno válido',
  steps: [
    {
      caption: 'El aviso original coincide con la firma.',
      files: [f('src/firma.ts', "createHmac('sha256', secreto).update(`${t}.${cuerpo}`)")],
      active: 'src/firma.ts',
      output: { cmd: 'npx tsx src/probar-firma.ts', lines: ['original:    ok'] },
    },
    {
      caption: 'Cambiar el monto o usar otro secreto rompe la firma.',
      files: [f('src/firma.ts', 'timingSafeEqual(esperada, recibida)')],
      active: 'src/firma.ts',
      output: { cmd: 'npx tsx src/probar-firma.ts', lines: ['alterado:    firma no coincide', 'otro secreto: firma no coincide'] },
    },
    {
      caption: 'Un aviso auténtico pero viejo también se rechaza.',
      files: [f('src/firma.ts', 'if (Math.abs(ahora - Number(m[1])) > 5 * 60_000) ...')],
      active: 'src/firma.ts',
      output: { cmd: 'npx tsx src/probar-firma.ts', lines: ['reenviado una hora después: aviso demasiado viejo'] },
    },
  ],
};

export const SAV06_CONCILIACION: LiveCodeConfig = {
  title: 'Cuatro cajones',
  steps: [
    {
      caption: 'Coinciden identificador y monto.',
      files: [f('src/conciliar.ts', 'suyos.get(c.id) === c.monto')],
      active: 'src/conciliar.ts',
      output: { cmd: 'npx tsx src/conciliar.ts', lines: ['cuadran: AP-1'] },
    },
    {
      caption: 'Las otras tres listas son trabajo pendiente.',
      files: [f('src/conciliar.ts', 'montoDistinto, soloNuestros, soloPasarela')],
      active: 'src/conciliar.ts',
      output: { cmd: 'npx tsx src/conciliar.ts', lines: ['montoDistinto: AP-2', 'soloNuestros: AP-3', 'soloPasarela: AP-4'] },
    },
  ],
};
