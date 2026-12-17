import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 5 de Linux: respaldos con tar + huella SHA-256 y verificación/restauración del respaldo.
// Proyecto ~/labs/linux/aurora-sys del curso.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LX05_TAR: LiveCodeConfig = {
  title: 'Linux: respaldo con tar y huella SHA-256 para detectar corrupción',
  steps: [
    {
      caption: 'Error típico: empaquetar sin dejar una huella. Si el archivo se corrompe al copiarlo a otro disco, no hay forma de enterarse.',
      files: [f('terminal.sh', 'tar -czf backups/aurora.tar.gz datos logs', 'ls -1 backups/')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['aurora.tar.gz', '(sin .sha256: no puedes verificar integridad luego)'] },
    },
    {
      caption: '`tar -czf` comprime; `sha256sum` guarda la huella y `-c` la verifica. "OK" significa que el respaldo está íntegro.',
      files: [f('13_backup_checksum.sh', '#!/usr/bin/env bash', 'set -euo pipefail', 'mkdir -p backups', 'tar -czf backups/aurora.tar.gz datos logs', 'sha256sum backups/aurora.tar.gz > backups/aurora.tar.gz.sha256', 'sha256sum -c backups/aurora.tar.gz.sha256')],
      active: '13_backup_checksum.sh',
      output: { cmd: 'bash scripts/13_backup_checksum.sh', lines: ['backups/aurora.tar.gz: OK'] },
    },
  ],
};

export const LX05_RESTORE: LiveCodeConfig = {
  title: 'Linux: mirar y restaurar un respaldo tar sin pisar lo actual',
  steps: [
    {
      caption: 'Antes de restaurar, `tar -tzf` lista el contenido sin extraer nada: confirmas qué hay dentro.',
      files: [f('terminal.sh', 'tar -tzf backups/aurora.tar.gz')],
      active: 'terminal.sh',
      output: { cmd: 'tar -tzf backups/aurora.tar.gz', lines: ['datos/', 'datos/productos.csv', 'logs/', 'logs/aurora.log'] },
    },
    {
      caption: 'Extraer a una carpeta nueva con `-C` (no encima de lo actual) y comparar con `diff`: "sin diferencias" confirma que el respaldo sirve.',
      files: [f('terminal.sh', 'mkdir -p restore', 'tar -xzf backups/aurora.tar.gz -C restore', 'diff datos/productos.csv restore/datos/productos.csv && echo "Respaldo íntegro: sin diferencias"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Respaldo íntegro: sin diferencias'] },
    },
  ],
};
