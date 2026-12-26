import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LXV07_CONFIG: LiveCodeConfig = {
  title: 'Un alias y una llave',
  steps: [
    {
      caption: 'Entrar con el alias.',
      files: [f('ssh.sh', 'ssh aurora-local whoami')],
      active: 'ssh.sh',
      output: { cmd: 'bash ssh.sh', lines: ['conectado como root'] },
    },
    {
      caption: 'Validar antes de reiniciar.',
      files: [f('ssh.sh', 'sshd -t -f sshd_prueba.conf')],
      active: 'ssh.sh',
      output: { cmd: 'bash ssh.sh', lines: ['/tmp/mal.conf: line 1: Bad configuration option: PasswrdAuthentication'] },
    },
  ],
};

export const LXV07_RSYNC: LiveCodeConfig = {
  title: 'La segunda vez casi no copia',
  steps: [
    {
      caption: 'Primera copia y repetición.',
      files: [f('rsync.sh', 'rsync -ai --exclude=secreto.env datos/ aurora-local:/tmp/copia/')],
      active: 'rsync.sh',
      output: { cmd: 'bash rsync.sh', lines: ['productos.csv', 'sin cambios: 0'] },
    },
  ],
};

export const LXV07_TUNEL: LiveCodeConfig = {
  title: 'Llegar a un puerto privado',
  steps: [
    {
      caption: 'El puerto 9000 lleva al 8080.',
      files: [f('tunel.sh', 'ssh -f -N -L 9000:127.0.0.1:8080 aurora-local')],
      active: 'tunel.sh',
      output: { cmd: 'bash tunel.sh', lines: ['por el túnel: 1,Teclado,Tecnologia,90,12', 'túnel cerrado'] },
    },
  ],
};
