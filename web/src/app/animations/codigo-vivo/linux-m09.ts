import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 9 de Linux: servicios systemd (.service, systemctl) y journalctl para investigar incidentes.
// Servicio de ejemplo aurora-api del curso.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LX09_SERVICE: LiveCodeConfig = {
  title: 'Linux: convertir un programa en servicio systemd que se reinicia solo',
  steps: [
    {
      caption: 'Error típico: arrancar la API a mano con `node ... &`. Muere cuando cierras la sesión y no vuelve sola si se cae.',
      files: [f('terminal.sh', 'node /srv/aurora/server.mjs &', 'exit  # cierras SSH...')],
      active: 'terminal.sh',
      output: { cmd: 'node server.mjs &', lines: ['[1] 40912', '(al cerrar la sesión el proceso recibe SIGHUP y la API queda caída)'] },
    },
    {
      caption: 'Con la unidad `.service` (Restart=on-failure), `systemctl enable --now` la arranca y la deja encendida tras reinicios y caídas.',
      files: [f('aurora-api.service', '[Unit]', 'Description=Tienda Aurora API', 'After=network-online.target', '', '[Service]', 'ExecStart=/usr/bin/node /srv/aurora/server.mjs', 'Restart=on-failure', 'RestartSec=5', 'NoNewPrivileges=true', 'ProtectSystem=strict', '', '[Install]', 'WantedBy=multi-user.target')],
      active: 'aurora-api.service',
      output: {
        cmd: 'sudo systemctl enable --now aurora-api && systemctl status aurora-api',
        lines: [
          '● aurora-api.service - Tienda Aurora API',
          '     Loaded: loaded (/etc/systemd/system/aurora-api.service; enabled)',
          '     Active: active (running) since Thu 2026-12-17 13:55:01; 2s ago',
          '   Main PID: 41022 (node)',
        ],
      },
    },
  ],
};

export const LX09_JOURNAL: LiveCodeConfig = {
  title: 'Linux: investigar un incidente con journalctl',
  steps: [
    {
      caption: 'Error típico: buscar el fallo a mano entre archivos de log sueltos. Con systemd los logs están centralizados, no en /var/log/*.log dispersos.',
      files: [f('terminal.sh', 'ls /var/log | grep aurora')],
      active: 'terminal.sh',
      output: { cmd: 'ls /var/log | grep aurora', lines: ['(nada: un servicio systemd escribe al journal, no a un archivo suelto)'] },
    },
    {
      caption: '`journalctl -u aurora-api -p err` filtra por servicio y prioridad error; `--since` acota el tiempo. El incidente aparece al instante.',
      files: [f('terminal.sh', 'journalctl -u aurora-api -p err --since "1 hour ago"')],
      active: 'terminal.sh',
      output: {
        cmd: 'journalctl -u aurora-api -p err --since "1 hour ago"',
        lines: [
          'dic 17 13:40:05 aurora-prod node[41022]: ERROR conexión a PostgreSQL rechazada (puerto 5432)',
          'dic 17 13:40:10 aurora-prod systemd[1]: aurora-api.service: Main process exited, status=1',
          'dic 17 13:40:15 aurora-prod systemd[1]: aurora-api.service: Scheduled restart (Restart=on-failure)',
        ],
      },
    },
  ],
};
