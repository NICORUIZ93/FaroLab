import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 13 de Ciberseguridad. Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CIBER13_SURICATA: LiveCodeConfig = {
  title: 'Suricata: de una regla rota a una que acierta y calla',
  steps: [
    {
      caption: 'Regla mal escrita: suricata -T la rechaza antes de ponerla a vigilar.',
      files: [f('aurora.rules', 'alert tcp any any -> $HOME_NET any (msg:"…"; flags:S;', '  detection_filter:track by_src, count 30, seconds 10;', '  threshold:type limit, track by_src, count 1, seconds 60;)')],
      active: 'aurora.rules',
      output: { cmd: 'suricata -T -S aurora.rules', lines: ['E: "detection_filter" and "threshold"', '   are not allowed in the same rule'] },
    },
    {
      caption: 'Regla perezosa: busca .env en cualquier parte y acusa a quien leía un artículo del blog.',
      files: [f('perezosa.rules', 'alert tcp any any -> $HOME_NET any (', '  msg:"AURORA regla perezosa"; content:".env";)')],
      active: 'perezosa.rules',
      output: { cmd: 'bash alertas.sh', lines: ['1 10.77.13.30 | T1595.003 | AURORA regla perezosa'] },
    },
    {
      caption: 'Regla precisa: compara solo la dirección pedida y exige que termine ahí. Solo salta quien exploraba.',
      files: [f('aurora.rules', 'alert http any any -> $HOME_NET any (', '  msg:"AURORA solicitud de archivo .env";', '  http.uri; content:"/.env"; endswith;)')],
      active: 'aurora.rules',
      output: { cmd: 'bash alertas.sh', lines: ['1 10.77.13.66 | T1595.003 | AURORA solicitud de archivo .env'] },
    },
  ],
};

export const CIBER13_WAZUH: LiveCodeConfig = {
  title: 'Wazuh: hechos sueltos que juntos cuentan una historia',
  steps: [
    {
      caption: 'Un fallo aislado: se decodifica, se anota con nivel 5 y no se despierta a nadie.',
      files: [f('auth.log', 'Invalid user admin from 10.77.13.66 port 58192')],
      active: 'auth.log',
      output: { cmd: 'wazuh-logtest', lines: ['id: \'5710\'  level: \'5\'', 'mitre.id: \'T1110.001\''] },
    },
    {
      caption: 'Con cinco fallos y una entrada, el umbral no se cumple: el acceso parece normal.',
      files: [f('historia.py', 'for i in range(5): …  # usuario inexistente', 'linea(12, "Accepted publickey for devops …")')],
      active: 'historia.py',
      output: { cmd: 'python3 siem.py', lines: ['nivel  3 | 5715 | sshd: authentication success.'] },
    },
    {
      caption: 'Con nueve, Wazuh correlaciona: muchos fallos y luego un acceso desde la misma IP. Nivel 12.',
      files: [f('historia.py', 'for i in range(9): …  # usuario inexistente', 'linea(12, "Accepted publickey for devops …")')],
      active: 'historia.py',
      output: { cmd: 'python3 siem.py', lines: ['nivel 10 | 5712 | brute force … Non existent user.', 'nivel 12 | 40112 | failures followed by a success.'] },
    },
  ],
};

export const CIBER13_SIGMA: LiveCodeConfig = {
  title: 'Sigma: una detección, varios SIEM y una prueba',
  steps: [
    {
      caption: 'Sin la exclusión, la revisión autorizada de la oficina también sale como sospechosa.',
      files: [f('archivos_sensibles.yml', 'detection:', '  archivos:', '    uri|endswith: [\'/.env\', \'/backup.zip\', \'/config.php\']', '  condition: archivos')],
      active: 'archivos_sensibles.yml',
      output: { cmd: 'probar.py access.log', lines: ['10.77.13.66 GET /.env -> 404', '10.77.13.30 GET /backup.zip -> 404'] },
    },
    {
      caption: 'Con una exclusión con nombre, de ocho peticiones queda solo la que importa.',
      files: [f('archivos_sensibles.yml', '  revision_interna:', '    ip: 10.77.13.30', '  condition: archivos and not revision_interna')],
      active: 'archivos_sensibles.yml',
      output: { cmd: 'probar.py access.log', lines: ['8 peticiones, 1 detectadas', '10.77.13.66 GET /.env -> 404'] },
    },
    {
      caption: 'La misma regla se traduce al idioma de cada SIEM.',
      files: [f('terminal', 'sigma convert -t splunk --without-pipeline \\', '  reglas/archivos_sensibles.yml')],
      active: 'terminal',
      output: { cmd: 'consulta para Splunk', lines: ['(uri IN ("*/.env", "*/backup.zip",', '  "*/config.php")) NOT ip="10.77.13.30"'] },
    },
  ],
};

export const CIBER13_FAIL2BAN: LiveCodeConfig = {
  title: 'Fail2ban: bloquear sin dejarte fuera a ti',
  steps: [
    {
      caption: 'Sin lista de excepciones, unos despistes de la oficina la dejan fuera.',
      files: [f('aurora.local', '[DEFAULT]', 'ignoreip = 127.0.0.1/8')],
      active: 'aurora.local',
      output: { cmd: 'fail2ban-client get sshd banip', lines: ['10.77.13.30'] },
    },
    {
      caption: 'Con la excepción escrita primero: los dos fallan igual, solo el externo queda fuera.',
      files: [f('aurora.local', '[DEFAULT]', 'ignoreip = 127.0.0.1/8 10.77.13.30', '[sshd]', 'maxretry = 4', 'findtime = 10m', 'bantime = 1h')],
      active: 'aurora.local',
      output: { cmd: 'curl desde cada equipo', lines: ['oficina -> HTTP 200', 'externo -> HTTP 000'] },
    },
    {
      caption: 'Toda respuesta automática debe poder deshacerse y dejar constancia.',
      files: [f('terminal', 'fail2ban-client set sshd unbanip 10.77.13.66')],
      active: 'terminal',
      output: { cmd: 'fail2ban.log', lines: ['Ban 10.77.13.66', 'Unban 10.77.13.66'] },
    },
  ],
};
