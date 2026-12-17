import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 10 de Linux: cron (+ flock), systemd timers y rotación de backups fechados.
// Proyecto ~/labs/linux/aurora-sys del curso.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LX10_CRON: LiveCodeConfig = {
  title: 'Linux: cron sin solapamientos con flock',
  steps: [
    {
      caption: 'Error típico: dos tareas de respaldo que tardan más de lo previsto se solapan y corrompen el mismo archivo. Cron no evita que se pisen.',
      files: [f('crontab', '# El backup de las 02:30 aún corre cuando arranca el siguiente', '30 2 * * * /srv/aurora/scripts/backup.sh')],
      active: 'crontab',
      output: { cmd: 'grep CRON /var/log/syslog', lines: ['(dos backup.sh corriendo a la vez sobre el mismo .tar.gz)'] },
    },
    {
      caption: '`flock -n` toma un candado: si una corrida anterior sigue viva, la nueva no arranca. Rutas absolutas porque cron casi no tiene PATH.',
      files: [f('crontab', '# minuto hora dia_mes mes dia_sem comando', '30 2 * * * /usr/bin/flock -n /tmp/aurora-backup.lock /srv/aurora/scripts/backup.sh >> /var/log/aurora-backup.log 2>&1')],
      active: 'crontab',
      output: { cmd: 'crontab -l', lines: ['30 2 * * * /usr/bin/flock -n /tmp/aurora-backup.lock /srv/aurora/scripts/backup.sh >> /var/log/aurora-backup.log 2>&1'] },
    },
  ],
};

export const LX10_TIMER: LiveCodeConfig = {
  title: 'Linux: systemd timer, la alternativa observable a cron',
  steps: [
    {
      caption: 'Limitación de cron: es silencioso. Si no se ejecutó, te enteras tarde; no hay un "cuándo corre la próxima vez" fácil de ver.',
      files: [f('terminal.sh', 'crontab -l | grep backup')],
      active: 'terminal.sh',
      output: { cmd: 'crontab -l | grep backup', lines: ['(la línea existe, pero no sabes si corrió ni cuándo vuelve)'] },
    },
    {
      caption: 'El `.timer` dispara el backup; `systemctl list-timers` muestra la próxima corrida y la última, y queda registrado en el journal.',
      files: [f('aurora-backup.timer', '[Unit]', 'Description=Backup diario de Tienda Aurora', '', '[Timer]', 'OnCalendar=*-*-* 02:30:00', 'RandomizedDelaySec=5m', 'Persistent=true', '', '[Install]', 'WantedBy=timers.target')],
      active: 'aurora-backup.timer',
      output: {
        cmd: 'systemctl list-timers aurora-backup',
        lines: [
          'NEXT                        LEFT       LAST  UNIT                 ACTIVATES',
          'Fri 2026-12-18 02:32:00 -05 12h left   n/a   aurora-backup.timer  aurora-backup.service',
        ],
      },
    },
  ],
};

export const LX10_RETENCION: LiveCodeConfig = {
  title: 'Linux: backups fechados con retención de 7 días',
  steps: [
    {
      caption: 'Error típico: siempre el mismo nombre de archivo. Cada backup pisa al anterior: no hay historial para volver a ayer.',
      files: [f('terminal.sh', 'tar -czf backups/aurora.tar.gz datos logs  # mismo nombre siempre')],
      active: 'terminal.sh',
      output: { cmd: 'ls backups/', lines: ['aurora.tar.gz  (solo queda el último; ayer se perdió)'] },
    },
    {
      caption: 'El nombre lleva fecha y hora (`date +%Y%m%d-%H%M%S`), así cada backup es único y conservas el historial.',
      files: [f('21_backup_fechado.sh', '#!/usr/bin/env bash', 'set -euo pipefail', 'mkdir -p backups', 'fecha=$(date +%Y%m%d-%H%M%S)', 'destino="backups/aurora-$fecha.tar.gz"', 'tar -czf "$destino" datos logs', 'ls -1 "$destino"')],
      active: '21_backup_fechado.sh',
      output: { cmd: 'bash scripts/21_backup_fechado.sh', lines: ['backups/aurora-20261217-135907.tar.gz'] },
    },
    {
      caption: 'Para no llenar el disco, `find -mtime +7 -delete` borra los backups de más de 7 días. Retención simple y automática.',
      files: [f('terminal.sh', 'find backups -name "aurora-*.tar.gz" -mtime +7 -delete', 'ls -1 backups/ | wc -l')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['7'] },
    },
  ],
};
