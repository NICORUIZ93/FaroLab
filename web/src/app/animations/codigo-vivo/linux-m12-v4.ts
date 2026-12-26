import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LXV12_CAPAS: LiveCodeConfig = {
  title: 'Saber qué protege tu sistema',
  steps: [
    {
      caption: 'El kernel lista sus módulos.',
      files: [f('mac.sh', 'cat /sys/kernel/security/lsm')],
      active: 'mac.sh',
      output: { cmd: 'bash mac.sh', lines: ['capability'] },
    },
  ],
};

export const LXV12_PERFIL: LiveCodeConfig = {
  title: 'Ver si hay herramientas',
  steps: [
    {
      caption: 'Sin ellas no hay perfiles que gestionar.',
      files: [f('aa.sh', 'command -v aa-status')],
      active: 'aa.sh',
      output: { cmd: 'bash aa.sh', lines: ['aa-status no está: instala apparmor y apparmor-utils en una máquina virtual'] },
    },
  ],
};

export const LXV12_403: LiveCodeConfig = {
  title: 'Primero descartar permisos',
  steps: [
    {
      caption: 'Revisar cada carpeta de la ruta.',
      files: [f('ruta.sh', 'namei -l /srv/web/index.html')],
      active: 'ruta.sh',
      output: { cmd: 'bash ruta.sh', lines: ['f: /srv/web/index.html'] },
    },
  ],
};
