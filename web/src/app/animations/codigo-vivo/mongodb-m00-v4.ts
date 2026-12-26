import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const MDB00_DOCUMENTO: LiveCodeConfig = {
  title: 'Guardar crea la colección',
  steps: [
    {
      caption: 'No hubo CREATE TABLE: insertar basta.',
      files: [f('primero.js', 'db.pedidos.insertOne({ _id: "P-001", cliente: "Ana", ... })')],
      active: 'primero.js',
      output: { cmd: 'bash correr.sh primero.js', lines: ['P-001 Ana | líneas: 1'] },
    },
  ],
};

export const MDB00_TIPOS: LiveCodeConfig = {
  title: 'Tipos que JSON no tiene',
  steps: [
    {
      caption: 'El _id generado guarda el momento de creación.',
      files: [f('tipos.js', 'db.clientes.insertOne({ nombre: "Ana", alta: new Date() })')],
      active: 'tipos.js',
      output: { cmd: 'bash correr.sh tipos.js', lines: ['_id: ObjectId'] },
    },
  ],
};
