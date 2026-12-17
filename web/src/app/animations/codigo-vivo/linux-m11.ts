import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 11 de Linux: firewall (ufw), auditoría de permisos y diagnóstico profundo (dmesg/OOM).
// Proyecto ~/labs/linux/aurora-sys del curso.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LX11_FIREWALL: LiveCodeConfig = {
  title: 'Linux: firewall con ufw sin dejarte fuera del servidor',
  steps: [
    {
      caption: 'Error clásico y grave: activar el firewall con "denegar todo" ANTES de permitir SSH. Pierdes tu propia conexión al servidor remoto.',
      files: [f('terminal.sh', 'sudo ufw default deny incoming', 'sudo ufw enable   # ¡todavía no permití SSH!')],
      active: 'terminal.sh',
      output: { cmd: 'sudo ufw enable', lines: ['Firewall is active and enabled on system startup', 'Connection to 203.0.113.10 closed.', '(te quedaste fuera: SSH bloqueado)'] },
    },
    {
      caption: 'El orden correcto: permitir OpenSSH (y 80/443) ANTES de `enable`. `status verbose` confirma la política de denegar entrada por defecto.',
      files: [f('terminal.sh', 'sudo ufw default deny incoming', 'sudo ufw default allow outgoing', 'sudo ufw allow OpenSSH', 'sudo ufw allow 80/tcp && sudo ufw allow 443/tcp', 'sudo ufw enable', 'sudo ufw status verbose')],
      active: 'terminal.sh',
      output: {
        cmd: 'sudo ufw status verbose',
        lines: [
          'Status: active',
          'Default: deny (incoming), allow (outgoing)',
          'To                         Action      From',
          'OpenSSH                    ALLOW IN    Anywhere',
          '80/tcp                     ALLOW IN    Anywhere',
          '443/tcp                    ALLOW IN    Anywhere',
        ],
      },
    },
  ],
};

export const LX11_AUDITORIA: LiveCodeConfig = {
  title: 'Linux: auditar permisos débiles de secretos con find -perm',
  steps: [
    {
      caption: 'Error típico: un `.env` quedó con permisos abiertos (grupo/otros pueden leerlo) y nadie lo nota a simple vista.',
      files: [f('terminal.sh', 'ls -l datos/secreto.env')],
      active: 'terminal.sh',
      output: { cmd: 'ls -l datos/secreto.env', lines: ['-rw-rw-r-- 1 aurora aurora 23 dic 17 datos/secreto.env   (grupo y otros leen)'] },
    },
    {
      caption: '`find -perm /077` encuentra cualquier secreto con permisos para grupo u otros; si no hay ninguno, la auditoría pasa en verde.',
      files: [f('22_auditoria_permisos.sh', '#!/usr/bin/env bash', 'set -euo pipefail', 'malos=$(find datos -name "*.env" -perm /077 2>/dev/null || true)', 'if [[ -n "$malos" ]]; then', '  echo "ALERTA permisos inseguros en: $malos" >&2', '  exit 1', 'fi', 'echo "Permisos de secretos auditados: OK (sin acceso a grupo/otros)"')],
      active: '22_auditoria_permisos.sh',
      output: { cmd: 'bash scripts/22_auditoria_permisos.sh', lines: ['Permisos de secretos auditados: OK (sin acceso a grupo/otros)'] },
    },
  ],
};

export const LX11_DIAGNOSTICO: LiveCodeConfig = {
  title: 'Linux: por qué murió un proceso (dmesg y el OOM killer)',
  steps: [
    {
      caption: 'Síntoma: la API desaparece sin dejar error en sus logs. El proceso no falló "por dentro": algo externo lo mató.',
      files: [f('terminal.sh', 'systemctl status aurora-api | grep Active')],
      active: 'terminal.sh',
      output: { cmd: 'systemctl status aurora-api', lines: ['     Active: failed (Result: oom-kill) since Thu 2026-12-17 13:42:10'] },
    },
    {
      caption: '`dmesg` muestra los mensajes del kernel: aquí el OOM killer liberó memoria matando el proceso. La causa real era falta de RAM.',
      files: [f('terminal.sh', 'sudo dmesg -T | grep -i -E "out of memory|killed process"')],
      active: 'terminal.sh',
      output: {
        cmd: 'sudo dmesg -T | grep -iE "out of memory|killed process"',
        lines: [
          '[Thu Dec 17 13:42:10 2026] Out of memory: Killed process 41022 (node) total-vm:2210984kB',
        ],
      },
    },
  ],
};
