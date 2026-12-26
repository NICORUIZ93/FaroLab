import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const MDB07_VALIDADOR: LiveCodeConfig = {
  title: 'La puerta de la colección',
  steps: [
    {
      caption: 'Un pedido correcto entra.',
      files: [f('crear.js', 'db.createCollection("pedidos", { validator })')],
      active: 'crear.js',
      output: { cmd: 'bash correr.sh crear.js', lines: ['pedido correcto: insertado'] },
    },
    {
      caption: 'Uno sin cliente no entra.',
      files: [f('crear.js', 'required: ["cliente", "total", "estado"]')],
      active: 'crear.js',
      output: { cmd: 'bash correr.sh crear.js', lines: ['sin cliente: rechazado 121'] },
    },
  ],
};

export const MDB07_DETALLE: LiveCodeConfig = {
  title: 'El error señala el campo',
  steps: [
    {
      caption: 'El detalle nombra el campo.',
      files: [f('detalle.js', 'e.errInfo.details.schemaRulesNotSatisfied')],
      active: 'detalle.js',
      output: { cmd: 'bash correr.sh detalle.js', lines: ['falla: total (minimum)'] },
    },
    {
      caption: 'Actualizar también se valida.',
      files: [f('detalle.js', 'updateOne({ cliente: "Ana" }, { $set: { total: Int32(-5) } })')],
      active: 'detalle.js',
      output: { cmd: 'bash correr.sh detalle.js', lines: ['actualizar: rechazado 121 | total sigue en 90'] },
    },
  ],
};

export const MDB07_MIGRAR: LiveCodeConfig = {
  title: 'Endurecer sin romper',
  steps: [
    {
      caption: 'Los antiguos siguen ahí.',
      files: [f('migrar.js', 'db.clientes.find({ $nor: [regla] })')],
      active: 'migrar.js',
      output: { cmd: 'bash correr.sh migrar.js', lines: ['no cumplen: 2'] },
    },
    {
      caption: 'Tras corregirlos, se exige a todos.',
      files: [f('migrar.js', 'validationLevel: "strict"')],
      active: 'migrar.js',
      output: { cmd: 'bash correr.sh migrar.js', lines: ['no cumplen tras migrar: 0', 'nuevo sin correo: rechazado 121'] },
    },
  ],
};
