import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 18 de Docker: diagnóstico y mantenimiento. Probado el 15 dic 2026 con Docker Engine 29.10.1:
// cada falla se provocó a propósito; salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

const inspeccion = 'docker inspect "$c" --format "{{.Name}} · código {{.State.ExitCode}} · OOM {{.State.OOMKilled}} · {{.State.Error}}"';

export const DK18_CODIGOS: LiveCodeConfig = {
  title: 'Docker: leer el código de salida',
  steps: [
    {
      caption: '127: el comando no existe en la imagen. El proceso ni arrancó (estado created).',
      files: [f('terminal.sh', 'docker run --name falla-127 alpine:3.25 servidor-aurora', 'c=falla-127; ' + inspeccion)],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['/falla-127 · código 127 · OOM false · exec: "servidor-aurora": executable file not found in $PATH'] },
    },
    {
      caption: '126: existe pero no se puede ejecutar. 137 con OOM true: lo mató el límite de memoria.',
      files: [f('terminal.sh', 'docker run --name falla-126 alpine:3.25 /etc/hosts', "docker run --name falla-137 --memory 32m alpine:3.25 sh -c 'cat /dev/zero | head -c 100m | tail'")],
      active: 'terminal.sh',
      output: { cmd: 'for c in falla-126 falla-137; do … done', lines: ['/falla-126 · código 126 · OOM false · exec: "/etc/hosts": permission denied', '/falla-137 · código 137 · OOM true · '] },
    },
    {
      caption: '1: el motor arrancó bien; el error es de la aplicación y está en docker logs.',
      files: [f('terminal.sh', "docker run --name falla-1 alpine:3.25 sh -c 'echo \"ERROR: no se pudo conectar a la base de datos\" >&2; exit 1'", 'docker logs falla-1')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['ERROR: no se pudo conectar a la base de datos'] },
    },
  ],
};

export const DK18_RED: LiveCodeConfig = {
  title: 'Docker: «está corriendo pero no responde»',
  steps: [
    {
      caption: 'Error típico: la API escucha en 127.0.0.1. Up y publicada, pero la conexión se cae.',
      files: [f('server.mjs', "const HOST = process.env.HOST ?? '127.0.0.1';", "http.createServer((req, res) => res.end('{\"estado\":\"ok\"}\\n')).listen(3000, HOST);")],
      active: 'server.mjs',
      output: { cmd: 'curl -sS localhost:8090', lines: ['curl: (56) Recv failure: Connection reset by peer'] },
    },
    {
      caption: 'Un contenedor de herramientas en su red lo revela: escucha en 127.0.0.1:3000.',
      files: [f('terminal.sh', 'docker run --rm --network container:aurora-diag alpine:3.25 netstat -tln | grep 3000')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['tcp        0      0 127.0.0.1:3000          0.0.0.0:*               LISTEN'] },
    },
    {
      caption: 'Con HOST=0.0.0.0 responde. Y entre redes distintas, los nombres no resuelven.',
      files: [f('terminal.sh', 'docker run -d --name aurora-diag -p 8090:3000 -e HOST=0.0.0.0 aurora/diag-api:1.0', 'curl -s localhost:8090', "docker run --rm --network red-cliente alpine:3.25 nslookup aurora-api-red")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['{"estado":"ok"}', 'no resuelve aurora-api-red'] },
    },
  ],
};

export const DK18_DISCO: LiveCodeConfig = {
  title: 'Docker: medir y limpiar con filtros',
  steps: [
    {
      caption: 'Medir primero: cuatro tipos de objetos ocupan disco.',
      files: [f('terminal.sh', "docker system df --format '{{.Type}}'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Images', 'Containers', 'Local Volumes', 'Build Cache'] },
    },
    {
      caption: 'Lo temporal se marca con una label al construir.',
      files: [f('Dockerfile', 'FROM alpine:3.25', 'ARG VARIANTE', 'ARG TEMPORAL=false', 'LABEL aurora.tmp=$TEMPORAL', 'RUN echo "variante $VARIANTE" > /variante.txt')],
      active: 'Dockerfile',
      output: { cmd: "docker images --filter label=aurora.tmp=true --format '{{.Tag}}'", lines: ['a', 'b'] },
    },
    {
      caption: 'prune con --filter label: se van las temporales y queda la estable.',
      files: [f('terminal.sh', 'docker image prune -af --filter label=aurora.tmp=true', "docker images aurora/prueba --format '{{.Tag}}'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['untagged: aurora/prueba:a', 'untagged: aurora/prueba:b', 'estable'] },
    },
  ],
};

export const DK18_ROLLBACK: LiveCodeConfig = {
  title: 'Docker: actualizar y volver atrás',
  steps: [
    {
      caption: 'La versión sale de una variable; la 1.0 queda healthy.',
      files: [f('compose.yaml', 'services:', '  web:', '    image: aurora/tienda:${VERSION:-1.0}', '    ports:', '      - "8095:80"', '  cache:', '    image: redis:8-alpine')],
      active: 'compose.yaml',
      output: { cmd: 'docker compose up -d --wait && curl -s localhost:8095', lines: ['Tienda Aurora versión 1.0', 'web\taurora/tienda:1.0\tUp (healthy)'] },
    },
    {
      caption: 'Error típico: una versión rota. --wait la detecta y solo se recreó web.',
      files: [f('terminal.sh', 'VERSION=2.0 docker compose up -d --wait; echo "código del despliegue: $?"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['código del despliegue: 1', 'Container aurora-tienda-cache-1 Running', 'Container aurora-tienda-web-1 Recreated', 'container aurora-tienda-web-1 is unhealthy'] },
    },
    {
      caption: 'Vuelta atrás: la 1.0 otra vez, healthy en segundos.',
      files: [f('terminal.sh', 'VERSION=1.0 docker compose up -d --wait; echo "código del despliegue: $?"', 'curl -s localhost:8095')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['código del despliegue: 0', 'Tienda Aurora versión 1.0'] },
    },
  ],
};
