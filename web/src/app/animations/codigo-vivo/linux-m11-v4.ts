import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LXV11_FIREWALL: LiveCodeConfig = {
  title: 'Cerrar todo menos lo necesario',
  steps: [
    {
      caption: 'Solo SSH y HTTPS.',
      files: [f('firewall.sh', 'ufw default deny incoming', 'ufw allow 22/tcp', 'ufw allow 443/tcp')],
      active: 'firewall.sh',
      output: { cmd: 'bash firewall.sh', lines: ['Default: deny (incoming), allow (outgoing), deny (routed)', '22/tcp                     ALLOW IN    Anywhere                  ', '443/tcp                    ALLOW IN    Anywhere                  '] },
    },
  ],
};

export const LXV11_AUDITORIA: LiveCodeConfig = {
  title: 'Fallar y luego pasar',
  steps: [
    {
      caption: 'Detecta el secreto abierto.',
      files: [f('auditoria.sh', 'find datos -name "*.env" -perm /077')],
      active: 'auditoria.sh',
      output: { cmd: 'bash auditoria.sh', lines: ['ALERTA permisos inseguros: datos/secreto.env'] },
    },
    {
      caption: 'Corregido.',
      files: [f('auditoria.sh', 'chmod 600 datos/secreto.env')],
      active: 'auditoria.sh',
      output: { cmd: 'bash auditoria.sh', lines: ['auditoría OK'] },
    },
  ],
};

export const LXV11_STRACE: LiveCodeConfig = {
  title: 'Ver qué archivo falta',
  steps: [
    {
      caption: 'El programa no dice cuál.',
      files: [f('traza.sh', 'strace -e trace=openat ./app.sh')],
      active: 'traza.sh',
      output: { cmd: 'bash traza.sh', lines: ['openat(AT_FDCWD, "/etc/aurora.conf", O_RDONLY) = -1 ENOENT (No such file or directory)'] },
    },
  ],
};
