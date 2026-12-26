import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LXV03_CHMOD: LiveCodeConfig = {
  title: 'De letras a números',
  steps: [
    {
      caption: 'Proteger un secreto.',
      files: [f('permisos.sh', 'chmod 600 datos/secreto.env')],
      active: 'permisos.sh',
      output: { cmd: 'bash permisos.sh', lines: ['-rw------- 600 datos/secreto.env'] },
    },
  ],
};

export const LXV03_USUARIO: LiveCodeConfig = {
  title: 'Otro usuario no puede leer',
  steps: [
    {
      caption: 'El secreto queda cerrado.',
      files: [f('usuario.sh', 'runuser -u ana -- cat /srv/aurora/clave')],
      active: 'usuario.sh',
      output: { cmd: 'bash usuario.sh', lines: ['cat: /srv/aurora/clave: Permission denied'] },
    },
    {
      caption: 'Se abre a su grupo.',
      files: [f('usuario.sh', 'chgrp ventas /srv/aurora/clave', 'chmod 640 /srv/aurora/clave')],
      active: 'usuario.sh',
      output: { cmd: 'bash usuario.sh', lines: ['clave=123'] },
    },
  ],
};

export const LXV03_ENLACE: LiveCodeConfig = {
  title: 'Cambiar de versión y volver',
  steps: [
    {
      caption: 'Publicar v2.',
      files: [f('deploy.sh', 'ln -sfn releases/v2 current')],
      active: 'deploy.sh',
      output: { cmd: 'bash deploy.sh', lines: ['v2.0 -> releases/v2'] },
    },
  ],
};
