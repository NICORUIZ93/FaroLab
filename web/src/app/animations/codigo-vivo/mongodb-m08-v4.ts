import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const MDB08_WATCH: LiveCodeConfig = {
  title: 'Cada escritura, un evento',
  steps: [
    {
      caption: 'Insertar produce un evento.',
      files: [f('observar.js', 'const flujo = db.pedidos.watch()')],
      active: 'observar.js',
      output: { cmd: 'bash correr.sh observar.js', lines: ['insert | Ana | 90'] },
    },
    {
      caption: 'Actualizar solo cuenta lo que cambió.',
      files: [f('observar.js', 'updateOne(..., { $set: { estado: "pagado" } })')],
      active: 'observar.js',
      output: { cmd: 'bash correr.sh observar.js', lines: ['update | {"estado":"pagado"}', 'delete | sin documento'] },
    },
  ],
};

export const MDB08_FILTRO: LiveCodeConfig = {
  title: 'Solo lo que importa',
  steps: [
    {
      caption: 'Solo pasan los pagos.',
      files: [f('filtrar.js', '$match: { "updateDescription.updatedFields.estado": "pagado" }')],
      active: 'filtrar.js',
      output: { cmd: 'bash correr.sh filtrar.js', lines: ['pagado: pedido 2 de Luis'] },
    },
  ],
};

export const MDB08_TOKEN: LiveCodeConfig = {
  title: 'Volver donde quedaste',
  steps: [
    {
      caption: 'Se guarda el token.',
      files: [f('reanudar.js', 'db.marcas.updateOne(..., { token: e._id })')],
      active: 'reanudar.js',
      output: { cmd: 'bash correr.sh reanudar.js', lines: ['procesado: A'] },
    },
    {
      caption: 'Al volver, llegan los perdidos.',
      files: [f('reanudar.js', 'db.envios.watch([], { resumeAfter: token })')],
      active: 'reanudar.js',
      output: { cmd: 'bash correr.sh reanudar.js', lines: ['recuperado: B', 'recuperado: C'] },
    },
  ],
};
