import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LXV10_CRON: LiveCodeConfig = {
  title: 'Cron y el candado',
  steps: [
    {
      caption: 'La tarea deja su rastro.',
      files: [f('cron.sh', '* * * * * cd /tmp && env > cron-env.txt')],
      active: 'cron.sh',
      output: { cmd: 'bash cron.sh', lines: ['SHELL=/bin/sh'] },
    },
    {
      caption: 'El segundo no entra.',
      files: [f('cron.sh', 'flock -n /tmp/tarea.lock sleep 2 &', 'flock -n /tmp/tarea.lock echo hola')],
      active: 'cron.sh',
      output: { cmd: 'bash cron.sh', lines: ['ocupado: no se solapa'] },
    },
  ],
};

export const LXV10_TIMER: LiveCodeConfig = {
  title: 'Programar y disparar',
  steps: [
    {
      caption: 'Próxima ejecución.',
      files: [f('timer.sh', "systemd-analyze calendar '*-*-* 02:30:00'")],
      active: 'timer.sh',
      output: { cmd: 'bash timer.sh', lines: ['Normalized form: *-*-* 02:30:00'] },
    },
    {
      caption: 'Probar sin esperar.',
      files: [f('timer.sh', 'systemctl start aurora-backup.service', 'journalctl -u aurora-backup')],
      active: 'timer.sh',
      output: { cmd: 'bash timer.sh', lines: ['backup: backups/aurora-FECHA.tar.gz'] },
    },
  ],
};

export const LXV10_RETENCION: LiveCodeConfig = {
  title: 'Quedan siete',
  steps: [
    {
      caption: 'De diez a siete.',
      files: [f('retencion.sh', 'ls -1t backups/*.tar.gz | tail -n +8 | xargs -r rm')],
      active: 'retencion.sh',
      output: { cmd: 'bash retencion.sh', lines: ['quedan: 7'] },
    },
  ],
};
