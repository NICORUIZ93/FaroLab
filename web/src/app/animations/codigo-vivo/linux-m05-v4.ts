import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LXV05_TAR: LiveCodeConfig = {
  title: 'Crear, comprobar y restaurar',
  steps: [
    {
      caption: 'La huella coincide.',
      files: [f('backup.sh', 'sha256sum -c aurora.tar.gz.sha256')],
      active: 'backup.sh',
      output: { cmd: 'bash backup.sh', lines: ['aurora.tar.gz: OK'] },
    },
    {
      caption: 'Restaurado e idéntico.',
      files: [f('backup.sh', 'diff -r datos /tmp/prueba/datos')],
      active: 'backup.sh',
      output: { cmd: 'bash backup.sh', lines: ['restauración idéntica'] },
    },
  ],
};

export const LXV05_APT: LiveCodeConfig = {
  title: 'Mirar antes de instalar',
  steps: [
    {
      caption: 'Simular no cambia nada.',
      files: [f('paquetes.sh', 'apt-get install -s tree')],
      active: 'paquetes.sh',
      output: { cmd: 'bash paquetes.sh', lines: ['Inst tree'] },
    },
  ],
};

export const LXV05_DISCO: LiveCodeConfig = {
  title: 'Montar un disco de práctica',
  steps: [
    {
      caption: 'Aparece con su tamaño.',
      files: [f('disco.sh', 'mount -o loop disco.img /mnt/datos')],
      active: 'disco.sh',
      output: { cmd: 'bash disco.sh', lines: ['/mnt/datos ext4'] },
    },
  ],
};
