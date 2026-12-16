import { LiveCodeConfig } from './codigo-vivo-model';

export const CIBER10_SUDO: LiveCodeConfig = {
  title: 'Sudo: reglas que llevan a root',
  steps: [
    {
      caption: 'NOPASSWD ALL da root directo; NOPASSWD sobre find o less también, porque esos binarios abren una shell.',
      files: [{ name: 'sudoers.lab', code: 'www-data ALL=(ALL) NOPASSWD: /usr/bin/find\noperador ALL=(ALL) NOPASSWD: /usr/bin/less\ndeploy ALL=(ALL) NOPASSWD: ALL' }],
      active: 'sudoers.lab',
      output: { cmd: 'python3 audita_sudo.py', lines: ['[ALTO] www-data: NOPASSWD find -> ese binario ejecuta comandos como root', '[CRITICO] deploy: NOPASSWD ALL -> root directo', 'riesgos de escalada: 3'] },
    },
    {
      caption: 'Sin reglas NOPASSWD, todo exige contraseña: un usuario robado ya no llega solo a root.',
      files: [{ name: 'sudoers.lab', code: 'root ALL=(ALL:ALL) ALL\n%admin ALL=(ALL) ALL\ncontador ALL=(ALL) /usr/bin/systemctl' }],
      active: 'sudoers.lab',
      output: { cmd: 'python3 audita_sudo.py', lines: ['riesgos de escalada: 0'] },
    },
  ],
};

export const CIBER10_PERMISOS: LiveCodeConfig = {
  title: 'SUID, permisos y cron: escaladas silenciosas',
  steps: [
    {
      caption: 'Un SUID inesperado y un .env escribible por todos son dos caminos de escalada que un chmod revela.',
      files: [{ name: 'preparar', code: 'chmod 4755 sistema/bin/respaldo   # SUID\nchmod 0666 sistema/config.env     # escribible por todos' }],
      active: 'preparar',
      output: { cmd: 'python3 audita_perms.py', lines: ['[SUID] sistema/bin/respaldo -> SUID inesperado, posible escalada', '[ESCRIBIBLE] sistema/config.env -> lo puede modificar cualquiera', 'hallazgos: 2'] },
    },
    {
      caption: 'Al quitar el SUID, cerrar el .env y dejar el script de cron solo para su dueño, los auditores quedan en cero.',
      files: [{ name: 'endurecer', code: 'chmod 0755 sistema/bin/respaldo\nchmod 0600 sistema/config.env\nchmod 0700 sistema/bin/tarea.sh' }],
      active: 'endurecer',
      output: { cmd: 'python3 audita_perms.py ; python3 audita_cron.py', lines: ['hallazgos: 0', 'tareas cron peligrosas: 0'] },
    },
  ],
};

export const CIBER10_INFORME: LiveCodeConfig = {
  title: 'Informe de escalada ordenado por severidad',
  steps: [
    {
      caption: 'El informe deja arriba los caminos a root directo (sudo y cron) y resume cuántos críticos hay.',
      files: [{ name: 'informe.py', code: 'sorted(hallazgos, key=lambda x: ORDEN[x["severidad"]])' }],
      active: 'informe.py',
      output: { cmd: 'python3 informe.py', lines: ['CRITICO  | sudo  | deploy NOPASSWD ALL', 'CRITICO  | cron  | root ejecuta script 0777', 'total: 4 hallazgos, 2 críticos'] },
    },
    {
      caption: 'Con todo corregido, el informe queda vacío: llegar aquí es el objetivo de la fase.',
      files: [{ name: 'informe.py', code: 'informe([])  # sin hallazgos' }],
      active: 'informe.py',
      output: { cmd: 'python3 -c "from informe import informe; informe([])"', lines: ['total: 0 hallazgos, 0 críticos'] },
    },
  ],
};
