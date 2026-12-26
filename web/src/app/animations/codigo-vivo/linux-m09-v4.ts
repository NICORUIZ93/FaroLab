import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LXV09_SERVICIO: LiveCodeConfig = {
  title: 'Arrancar, matar y ver que vuelve',
  steps: [
    {
      caption: 'Activo.',
      files: [f('servicio.sh', 'systemctl is-active aurora-api')],
      active: 'servicio.sh',
      output: { cmd: 'bash servicio.sh', lines: ['estado: active / arranque: enabled'] },
    },
    {
      caption: 'Se recupera solo.',
      files: [f('servicio.sh', 'kill -9 "$PID"')],
      active: 'servicio.sh',
      output: { cmd: 'bash servicio.sh', lines: ['PID nuevo: systemd lo reinició (active)'] },
    },
  ],
};

export const LXV09_JOURNAL: LiveCodeConfig = {
  title: 'Buscar en el registro',
  steps: [
    {
      caption: 'Peticiones del servicio.',
      files: [f('journal.sh', 'journalctl -u aurora-api | grep GET')],
      active: 'journal.sh',
      output: { cmd: 'bash journal.sh', lines: ['"GET /nada HTTP/1.1" 404'] },
    },
    {
      caption: 'Solo errores.',
      files: [f('journal.sh', 'journalctl -t aurora -p err')],
      active: 'journal.sh',
      output: { cmd: 'bash journal.sh', lines: ['pago rechazado pedido 1001'] },
    },
  ],
};

export const LXV09_LIMITES: LiveCodeConfig = {
  title: 'El límite se cumple',
  steps: [
    {
      caption: 'Pide 200 MB con tope de 50.',
      files: [f('limites.sh', 'systemd-run --wait -p MemoryMax=50M ...')],
      active: 'limites.sh',
      output: { cmd: 'bash limites.sh', lines: ['ExecMainStatus=9'] },
    },
  ],
};
