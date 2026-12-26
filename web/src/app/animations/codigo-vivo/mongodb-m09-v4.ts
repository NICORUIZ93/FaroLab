import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const MDB09_USUARIOS: LiveCodeConfig = {
  title: 'Primero identifícate',
  steps: [
    {
      caption: 'Sin credenciales no se lee nada.',
      files: [f('anonimo.js', 'db.pedidos.find().toArray()')],
      active: 'anonimo.js',
      output: { cmd: 'mongosh tienda --file anonimo.js', lines: ['anónimo: Unauthorized'] },
    },
    {
      caption: 'La aplicación lee lo suyo.',
      files: [f('crear.js', 'roles: [{ role: "readWrite", db: "tienda" }]')],
      active: 'crear.js',
      output: { cmd: 'bash correr.sh app usar.js', lines: ['app lee 2 pedidos', 'otra base: Unauthorized'] },
    },
  ],
};

export const MDB09_ROL: LiveCodeConfig = {
  title: 'Solo leer, y solo aquí',
  steps: [
    {
      caption: 'Lee la vista sin datos privados.',
      files: [f('analista.js', 'db.pedidos_publicos.find()')],
      active: 'analista.js',
      output: { cmd: 'bash correr.sh analista analista.js', lines: ['ve: {"total":90},{"total":40}'] },
    },
    {
      caption: 'Lo demás se rechaza.',
      files: [f('analista.js', 'db.pedidos.insertOne({ total: 1 })')],
      active: 'analista.js',
      output: { cmd: 'bash correr.sh analista analista.js', lines: ['escribir: Unauthorized', 'colección original: Unauthorized'] },
    },
  ],
};

export const MDB09_ROTAR: LiveCodeConfig = {
  title: 'La clave vieja deja de servir',
  steps: [
    {
      caption: 'Se cambia la clave.',
      files: [f('rotar.js', 'updateUser("app", { pwd: "nueva-lab" })')],
      active: 'rotar.js',
      output: { cmd: 'bash correr.sh app usar.js', lines: ['MongoServerError: Authentication failed.'] },
    },
    {
      caption: 'Con la nueva entra.',
      files: [f('usar.js', 'CLAVE=nueva-lab')],
      active: 'usar.js',
      output: { cmd: 'CLAVE=nueva-lab bash correr.sh app usar.js', lines: ['app lee 2 pedidos'] },
    },
  ],
};
