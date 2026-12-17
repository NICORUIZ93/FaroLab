import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 3 de Linux: permisos rwx/octal (chmod), identidad (id/umask) y symlinks (ln -s) para despliegue blue-green.
// Proyecto ~/labs/linux/aurora-sys del curso.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LX03_PERMISOS: LiveCodeConfig = {
  title: 'Linux: proteger un secreto con chmod (600 en vez de 777)',
  steps: [
    {
      caption: 'Error típico: `chmod 777` "para que funcione rápido". 777 = lectura/escritura/ejecución para TODOS; cualquier usuario del sistema lee el token.',
      files: [f('terminal.sh', 'echo "TOKEN_DEMO=aurora_123" > datos/secreto.env', 'chmod 777 datos/secreto.env', 'ls -l datos/secreto.env')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['-rwxrwxrwx 1 aurora aurora 23 dic 17 13:40 datos/secreto.env'] },
    },
    {
      caption: '`chmod 600` deja lectura/escritura solo al dueño (rw-) y nada para grupo ni otros: mínimo privilegio para un secreto.',
      files: [f('08_permisos_seguros.sh', '#!/usr/bin/env bash', 'set -euo pipefail', 'echo "TOKEN_DEMO=aurora_123" > datos/secreto.env', 'chmod 600 datos/secreto.env', 'ls -l datos/secreto.env')],
      active: '08_permisos_seguros.sh',
      output: { cmd: 'bash scripts/08_permisos_seguros.sh', lines: ['-rw------- 1 aurora aurora 23 dic 17 13:40 datos/secreto.env'] },
    },
  ],
};

export const LX03_IDENTIDAD: LiveCodeConfig = {
  title: 'Linux: quién eres (id) y qué permisos nacen por defecto (umask)',
  steps: [
    {
      caption: 'Error típico: usar `sudo` para todo. Trabajar siempre como root es un riesgo: un comando mal escrito afecta todo el sistema.',
      files: [f('terminal.sh', 'sudo rm -rf /ruta/que/creia/mia')],
      active: 'terminal.sh',
      output: { cmd: 'sudo rm -rf …', lines: ['(root no pregunta: borra lo que le digas, dentro o fuera de tu carpeta)'] },
    },
    {
      caption: '`id` muestra tu usuario, grupo y grupos; `umask` muestra qué permisos se le quitan a cada archivo nuevo (0022 = los demás no escriben).',
      files: [f('09_identidad.sh', '#!/usr/bin/env bash', 'set -euo pipefail', 'id', 'umask')],
      active: '09_identidad.sh',
      output: { cmd: 'bash scripts/09_identidad.sh', lines: ['uid=1000(aurora) gid=1000(aurora) groups=1000(aurora),27(sudo),999(docker)', '0022'] },
    },
  ],
};

export const LX03_SYMLINK: LiveCodeConfig = {
  title: 'Linux: despliegue blue-green atómico con un enlace simbólico (ln -s)',
  steps: [
    {
      caption: 'Error típico: copiar toda la versión nueva encima de la que sirve. La copia tarda y, a mitad, los usuarios ven una versión a medio escribir.',
      files: [f('terminal.sh', '# Sobrescribir en caliente: lento y no atómico', 'cp -r releases/v2/* current/')],
      active: 'terminal.sh',
      output: { cmd: 'cp -r releases/v2/* current/', lines: ['(durante la copia, "current" queda mezclando v1 y v2)'] },
    },
    {
      caption: '`ln -sfn` reapunta el enlace `current` de una versión a otra en un solo paso instantáneo: el cambio es atómico, sin estado intermedio.',
      files: [f('10_symlink_deploy.sh', '#!/usr/bin/env bash', 'set -euo pipefail', 'mkdir -p releases/v1 releases/v2', 'echo "v1.0" > releases/v1/version.txt', 'echo "v2.0" > releases/v2/version.txt', 'ln -sfn releases/v1 current', 'ln -sfn releases/v2 current', 'echo "Activo: $(cat current/version.txt) -> $(readlink current)"')],
      active: '10_symlink_deploy.sh',
      output: { cmd: 'bash scripts/10_symlink_deploy.sh', lines: ['Activo: v2.0 -> releases/v2'] },
    },
  ],
};
