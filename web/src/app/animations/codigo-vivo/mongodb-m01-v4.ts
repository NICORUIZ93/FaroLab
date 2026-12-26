import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const MDB01_LEER: LiveCodeConfig = {
  title: 'Insertar y filtrar',
  steps: [
    {
      caption: 'insertMany responde cuántos guardó.',
      files: [f('crear.js', 'db.pedidos.insertMany([...])')],
      active: 'crear.js',
      output: { cmd: 'bash correr.sh crear.js', lines: ['guardados: 3'] },
    },
    {
      caption: 'El filtro deja solo los pagados.',
      files: [f('leer.js', 'db.pedidos.find({ estado: "PAGADO" })')],
      active: 'leer.js',
      output: { cmd: 'bash correr.sh leer.js', lines: ['P-001 45000', 'P-003 120000'] },
    },
  ],
};

export const MDB01_ACTUALIZAR: LiveCodeConfig = {
  title: 'Encontrado no es lo mismo que modificado',
  steps: [
    {
      caption: 'La segunda vez encuentra, pero no cambia.',
      files: [f('actualizar.js', 'db.pedidos.updateOne(filtro, { $set: { estado: "PAGADO" } })')],
      active: 'actualizar.js',
      output: { cmd: 'bash correr.sh actualizar.js', lines: ['1ª: encontrados 1 modificados 1', '2ª: encontrados 1 modificados 0'] },
    },
  ],
};

export const MDB01_BORRAR: LiveCodeConfig = {
  title: 'Contar antes de borrar',
  steps: [
    {
      caption: 'El mismo filtro, primero para contar.',
      files: [f('borrar.js', 'const filtro = { estado: "CREADO" };', 'db.pedidos.countDocuments(filtro)')],
      active: 'borrar.js',
      output: { cmd: 'bash correr.sh borrar.js', lines: ['van a borrarse: 1', 'borrados: 1', 'quedan: 3'] },
    },
  ],
};
