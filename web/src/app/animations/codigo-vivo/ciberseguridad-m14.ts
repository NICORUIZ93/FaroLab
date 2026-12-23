import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 14 de Ciberseguridad (Blue Team): Lynis, SSH, nftables y mTLS. Salidas de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CIBER14_LYNIS: LiveCodeConfig = {
  title: 'Lynis: medir la línea base y priorizar',
  steps: [
    {
      caption: 'Error típico: auditar sin ser administrador. Lynis se salta pruebas y la medida queda incompleta.',
      files: [f('terminal', 'docker compose exec -T -u devops servidor \\', '  lynis audit system --quick --no-colors')],
      active: 'terminal',
      output: { cmd: "grep -i 'non-privileged'", lines: ['#   NON-PRIVILEGED SCAN MODE', 'Skipped tests due to non-privileged mode'] },
    },
    {
      caption: 'Como administrador se revisa todo. Un servidor recién instalado apenas pasa de la mitad.',
      files: [f('terminal', 'docker compose exec -T servidor \\', '  lynis audit system --quick --no-colors > informes/antes.txt')],
      active: 'terminal',
      output: { cmd: "grep 'Hardening index' informes/antes.txt", lines: ['Hardening index : 57 [###########         ]'] },
    },
    {
      caption: 'Las sugerencias se agrupan por área: SSH concentra más que ninguna, así que se corrige primero.',
      files: [f('terminal', "grep '^suggestion' informes/antes.dat \\", '  | cut -d= -f2 | cut -d- -f1 \\', '  | sort | uniq -c | sort -rn | head -3')],
      active: 'terminal',
      output: { cmd: 'sugerencias por área', lines: ['9 SSH', '7 AUTH', '5 DEB'] },
    },
  ],
};

export const CIBER14_SSH: LiveCodeConfig = {
  title: 'SSH: de contraseñas a solo llaves, sin quedarte afuera',
  steps: [
    {
      caption: 'Punto de partida: al rechazarte, el servidor anuncia que también acepta contraseñas (password).',
      files: [f('terminal', 'ssh -o BatchMode=yes devops@servidor id')],
      active: 'terminal',
      output: { cmd: 'ssh devops@servidor', lines: ['Permission denied (publickey,password).'] },
    },
    {
      caption: 'Primero la llave y la prueba de que entra. Cerrar antes de probar es como la gente se queda fuera.',
      files: [f('terminal', "ssh-keygen -q -t ed25519 -f ~/.ssh/id_ed25519", '# instala la parte pública en authorized_keys')],
      active: 'terminal',
      output: { cmd: 'ssh devops@servidor', lines: ['entré como devops en servidor'] },
    },
    {
      caption: 'Un valor mal escrito: sshd -t lo detecta antes de recargar, con el servicio todavía funcionando.',
      files: [f('10-aurora.conf', 'PasswordAuthentication no', 'PermitRootLogin quizas')],
      active: '10-aurora.conf',
      output: { cmd: "sshd -t -o 'PermitRootLogin quizas'", lines: ['command-line line 0: unsupported option "quizas".'] },
    },
    {
      caption: 'Configuración correcta y recargada: password ya no se ofrece. No queda nada que adivinar.',
      files: [f('10-aurora.conf', 'PasswordAuthentication no', 'KbdInteractiveAuthentication no', 'PermitRootLogin no', 'AllowUsers devops', 'MaxAuthTries 3')],
      active: '10-aurora.conf',
      output: { cmd: 'ssh sin llave', lines: ['devops@servidor: Permission denied (publickey).'] },
    },
  ],
};

export const CIBER14_FIREWALL: LiveCodeConfig = {
  title: 'nftables: denegar por defecto y abrir lo justo',
  steps: [
    {
      caption: 'Sin firewall, un servicio web olvidado en el 8080 responde a toda la red.',
      files: [f('terminal', 'curl -s -m 3 http://servidor:8080/')],
      active: 'terminal',
      output: { cmd: 'curl desde el cliente', lines: ['8080 -> HTTP 200'] },
    },
    {
      caption: 'policy drop: lo que no tiene una excepción explícita se descarta, aunque el servicio siga encendido.',
      files: [f('aurora.nft', 'chain entrada {', '  type filter hook input priority filter; policy drop;', '  iif "lo" accept', '  ct state established,related accept', '  tcp dport 22 ct state new limit rate 10/minute burst 10 packets accept', '  tcp dport 8443 accept', '}')],
      active: 'aurora.nft',
      output: { cmd: 'nft -f /conf/aurora.nft', lines: ['8080 -> sin respuesta (curl código 28)', '22 -> SSH sigue abierto'] },
    },
  ],
};

export const CIBER14_MTLS: LiveCodeConfig = {
  title: 'Zero Trust con mTLS: identidad y permiso en cada petición',
  steps: [
    {
      caption: 'Certificado opcional: TLS deja pasar a un desconocido y el programa falla al buscar una identidad que no llegó.',
      files: [f('interno.py', 'tls.verify_mode = ssl.CERT_OPTIONAL')],
      active: 'interno.py',
      output: { cmd: 'curl -sS sin certificado', lines: ['curl: (52) Empty reply from server'] },
    },
    {
      caption: 'Certificado obligatorio: estar en la red interna no basta, sin identidad no hay conexión.',
      files: [f('interno.py', 'tls.verify_mode = ssl.CERT_REQUIRED')],
      active: 'interno.py',
      output: { cmd: 'curl sin certificado', lines: ['sin certificado: conexión rechazada'] },
    },
    {
      caption: 'Identidad no es permiso: «reportes» se reconoce, pero solo «nomina» puede leer /nomina.',
      files: [f('interno.py', 'PERMISOS = {', '    "/nomina": {"nomina"},', '    "/salud": {"nomina", "reportes"},', '}', '', 'permitido = quien in PERMISOS.get(self.path, set())')],
      active: 'interno.py',
      output: { cmd: 'curl con cada certificado', lines: ['{"identidad": "reportes", "ruta": "/nomina", "permitido": false}', '{"identidad": "nomina", "ruta": "/nomina", "permitido": true}'] },
    },
  ],
};
