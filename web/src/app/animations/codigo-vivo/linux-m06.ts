import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 6 de Linux: puertos en escucha (ss/lsof), depurar APIs con curl y DNS local (/etc/hosts).
// Proyecto ~/labs/linux/aurora-sys del curso.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LX06_PUERTOS: LiveCodeConfig = {
  title: 'Linux: ver qué proceso ocupa un puerto con ss',
  steps: [
    {
      caption: 'Error típico: la API no arranca y solo dice "address already in use". No sabes quién tiene tomado el puerto 8080.',
      files: [f('terminal.sh', 'java -jar aurora-api.jar')],
      active: 'terminal.sh',
      output: { cmd: 'java -jar aurora-api.jar', lines: ['Web server failed to start. Port 8080 was already in use.'] },
    },
    {
      caption: '`ss -tulpn` lista puertos TCP/UDP en escucha con el proceso dueño: ahí ves qué PID ocupa el 8080 para cerrarlo.',
      files: [f('14_puertos_red.sh', '#!/usr/bin/env bash', 'set -euo pipefail', 'ss -tulpn | head -n 4')],
      active: '14_puertos_red.sh',
      output: {
        cmd: 'bash scripts/14_puertos_red.sh',
        lines: [
          'Netid State  Local Address:Port   Process',
          'tcp   LISTEN 0.0.0.0:8080         users:(("java",pid=28144,fd=12))',
          'tcp   LISTEN 127.0.0.1:5432        users:(("postgres",pid=1133,fd=7))',
        ],
      },
    },
  ],
};

export const LX06_CURL: LiveCodeConfig = {
  title: 'Linux: depurar una API con curl (estado, cabeceras y tiempos)',
  steps: [
    {
      caption: 'Error típico: `curl` a secas muestra solo el cuerpo. Si algo falla no ves el código de estado ni las cabeceras.',
      files: [f('terminal.sh', 'curl -s http://localhost:8080/health')],
      active: 'terminal.sh',
      output: { cmd: 'curl -s http://localhost:8080/health', lines: ['{"status":"UP"}'] },
    },
    {
      caption: '`-i` añade la línea de estado y las cabeceras: confirmas el 200 y el tipo de contenido.',
      files: [f('terminal.sh', 'curl -i http://localhost:8080/health')],
      active: 'terminal.sh',
      output: {
        cmd: 'curl -i http://localhost:8080/health',
        lines: ['HTTP/1.1 200 ', 'Content-Type: application/json', '', '{"status":"UP"}'],
      },
    },
    {
      caption: '`-w` mide tiempos: cuánto tardó el DNS y cuánto el total. Útil para cazar lentitud sin descargar el cuerpo (`-o /dev/null`).',
      files: [f('terminal.sh', 'curl -so /dev/null -w "code=%{http_code} dns=%{time_namelookup}s total=%{time_total}s\\n" http://localhost:8080/health')],
      active: 'terminal.sh',
      output: { cmd: 'curl -w …', lines: ['code=200 dns=0.001s total=0.014s'] },
    },
  ],
};

export const LX06_DNS: LiveCodeConfig = {
  title: 'Linux: cuando un nombre no resuelve, revisa /etc/hosts',
  steps: [
    {
      caption: 'Error típico: el cliente no conecta porque el nombre `aurora-api` no resuelve a ninguna IP.',
      files: [f('terminal.sh', 'curl http://aurora-api/health')],
      active: 'terminal.sh',
      output: { cmd: 'curl http://aurora-api/health', lines: ['curl: (6) Could not resolve host: aurora-api'] },
    },
    {
      caption: 'En desarrollo, un nombre local se define en `/etc/hosts`. Aquí revisas lo que ya está mapeado a 127.0.0.1.',
      files: [f('15_dns_local.sh', '#!/usr/bin/env bash', 'set -euo pipefail', 'grep -E "localhost|127\\.0\\.0\\.1" /etc/hosts | head -n 3')],
      active: '15_dns_local.sh',
      output: { cmd: 'bash scripts/15_dns_local.sh', lines: ['127.0.0.1 localhost', '127.0.0.1 aurora-api'] },
    },
  ],
};
