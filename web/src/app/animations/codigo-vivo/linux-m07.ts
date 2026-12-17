import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 7 de Linux: SSH profesional (llaves Ed25519 + ~/.ssh/config), rsync incremental y túneles SSH.
// Proyecto ~/labs/linux/aurora-sys del curso; servidor de ejemplo aurora-prod.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LX07_SSHCONFIG: LiveCodeConfig = {
  title: 'Linux: entrar por SSH con llave Ed25519 y un alias en ~/.ssh/config',
  steps: [
    {
      caption: 'Error típico: entrar con contraseña y la IP cruda. Es inseguro y tienes que recordar IP, usuario y teclear la clave cada vez.',
      files: [f('terminal.sh', 'ssh deploy@203.0.113.10')],
      active: 'terminal.sh',
      output: { cmd: 'ssh deploy@203.0.113.10', lines: ["deploy@203.0.113.10's password:", 'Permission denied (publickey,password).'] },
    },
    {
      caption: '`ssh-keygen -t ed25519` crea un par de llaves moderno. La pública se copia al servidor; la privada nunca sale de tu máquina.',
      files: [f('terminal.sh', 'ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519_aurora -C "deploy@aurora"')],
      active: 'terminal.sh',
      output: { cmd: 'ssh-keygen -t ed25519 …', lines: ['Your identification has been saved in /home/aurora/.ssh/id_ed25519_aurora', 'The key fingerprint is:', 'SHA256:7Qk…aurora  deploy@aurora'] },
    },
    {
      caption: 'Con el bloque Host en `~/.ssh/config`, conectas por alias: `ssh aurora-prod` ya sabe IP, usuario y llave.',
      files: [f('~/.ssh/config', 'Host aurora-prod', '  HostName 203.0.113.10', '  User deploy', '  IdentityFile ~/.ssh/id_ed25519_aurora', '  IdentitiesOnly yes', '  ServerAliveInterval 60')],
      active: '~/.ssh/config',
      output: { cmd: 'ssh aurora-prod', lines: ['Welcome to Ubuntu 24.04.3 LTS', 'deploy@aurora-prod:~$'] },
    },
  ],
};

export const LX07_RSYNC: LiveCodeConfig = {
  title: 'Linux: sincronizar solo lo que cambió con rsync',
  steps: [
    {
      caption: 'Error típico: `cp -r` recopia TODO cada vez, aunque solo cambió un archivo. Lento y gasta ancho de banda en un servidor remoto.',
      files: [f('terminal.sh', 'cp -r datos/ backups/sync_datos/')],
      active: 'terminal.sh',
      output: { cmd: 'cp -r datos/ backups/sync_datos/', lines: ['(copia los 4 archivos completos otra vez, cambien o no)'] },
    },
    {
      caption: '`rsync -av` transfiere solo las diferencias y `--exclude` deja fuera el secreto. La segunda corrida casi no mueve datos.',
      files: [f('16_rsync_incremental.sh', '#!/usr/bin/env bash', 'set -euo pipefail', 'mkdir -p backups/sync_datos', "rsync -av --exclude='secreto.env' datos/ backups/sync_datos/", 'ls -1 backups/sync_datos/')],
      active: '16_rsync_incremental.sh',
      output: {
        cmd: 'bash scripts/16_rsync_incremental.sh',
        lines: ['sending incremental file list', 'productos.csv', '', 'sent 1.24K bytes  received 35 bytes  2.55K bytes/sec', 'total size is 1.18K  speedup is 0.93', 'productos.csv'],
      },
    },
  ],
};

export const LX07_TUNEL: LiveCodeConfig = {
  title: 'Linux: llegar a una base de datos privada con un túnel SSH',
  steps: [
    {
      caption: 'Error típico: conectarte directo al PostgreSQL del servidor. El puerto 5432 no está expuesto a internet (y así debe ser): conexión rechazada.',
      files: [f('terminal.sh', 'psql -h 203.0.113.10 -p 5432 -U aurora')],
      active: 'terminal.sh',
      output: { cmd: 'psql -h 203.0.113.10 …', lines: ['psql: error: connection to server at "203.0.113.10", port 5432 failed: Connection refused'] },
    },
    {
      caption: '`ssh -L` abre un túnel: tu puerto local 5433 sale cifrado por SSH hasta el 5432 del servidor. Conectas a localhost y llegas a la base privada.',
      files: [f('terminal.sh', 'ssh -fN -L 5433:localhost:5432 aurora-prod', 'psql -h localhost -p 5433 -U aurora -c "select version();"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['PostgreSQL 17.2 on x86_64-pc-linux-gnu', '(1 row)'] },
    },
  ],
};
