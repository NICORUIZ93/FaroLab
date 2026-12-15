import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 9 de Docker: memoria, CPU, registros y eventos. Probado el 15 dic 2026 con Docker Engine
// 29.10.1 (cgroups), node:26-alpine, alpine:3.25 y nginx:1.30-alpine: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });
const RUN_FUGA = 'docker run --name fuga --memory 64m --memory-swap 64m -v "$PWD/recursos":/app -w /app node:26-alpine \\';

export const DK09_MEMORIA: LiveCodeConfig = {
  title: 'Docker: --memory, OOMKilled y el código 137',
  steps: [
    {
      caption: 'Error típico: una fuga sin límite de Node. El núcleo mata el proceso sin mensaje: código 137 y OOMKilled true.',
      files: [f('terminal.sh', RUN_FUGA, '  node fuga.mjs | tail -n 2', "docker inspect fuga --format 'Código: {{.State.ExitCode}} · OOMKilled: {{.State.OOMKilled}}'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Retenidos: 40 MB', 'Retenidos: 50 MB', 'Código: 137 · OOMKilled: true'] },
    },
    {
      caption: 'Con --max-old-space-size, Node llega a su tope antes que el contenedor y deja escrita la causa.',
      files: [f('terminal.sh', RUN_FUGA, "  node --max-old-space-size=40 fuga.mjs 2>&1 | grep -E 'Retenidos|FATAL' | tail -n 2")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Retenidos: 30 MB', 'FATAL ERROR: Ineffective mark-compacts near heap limit Allocation failed - JavaScript heap out of memory', 'Código: 139 · OOMKilled: false'] },
    },
    {
      caption: 'En Compose, el límite va en deploy.resources.limits.',
      files: [f('compose.yaml', 'services:', '  fuga:', '    image: node:26-alpine', '    deploy:', '      resources:', '        limits:', '          memory: 64m', '          cpus: "0.5"', '    memswap_limit: 64m')],
      active: 'compose.yaml',
      output: { cmd: 'docker compose up -d && docker wait recursos-fuga-1', lines: ['137', 'OOMKilled: true · Memoria máxima: 67108864 bytes'] },
    },
  ],
};

export const DK09_CPU: LiveCodeConfig = {
  title: 'Docker: --cpus y docker stats',
  steps: [
    {
      caption: 'Error típico: un bucle infinito sin límite acapara un núcleo entero.',
      files: [f('terminal.sh', '# ✘ Sin --cpus', "docker run -d --name sin-limite alpine:3.25 sh -c 'while :; do :; done'", "docker stats --no-stream --format '{{.Name}}: {{.CPUPerc}}' sin-limite")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['sin-limite: 99.55%'] },
    },
    {
      caption: 'Con --cpus 0.5 el mismo bucle no pasa del 50 %, y docker update lo cambia en caliente.',
      files: [f('terminal.sh', "docker run -d --name con-limite --cpus 0.5 alpine:3.25 sh -c 'while :; do :; done'", "docker stats --no-stream --format '{{.Name}}: {{.CPUPerc}}' con-limite", 'docker update --cpus 0.2 con-limite')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['con-limite: 51.71%', '(tras docker update) con-limite: 19.77%'] },
    },
    {
      caption: 'stats también muestra la memoria frente al límite y los procesos.',
      files: [f('terminal.sh', 'docker run -d --name medido --memory 128m nginx:1.30-alpine', "docker stats --no-stream --format 'table {{.Name}}\\t{{.MemUsage}}\\t{{.MemPerc}}\\t{{.PIDs}}' medido")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['NAME      MEM USAGE / LIMIT   MEM %     PIDS', 'medido    4.512MiB / 128MiB   3.52%     3'] },
    },
  ],
};

export const DK09_REGISTROS: LiveCodeConfig = {
  title: 'Docker: rotación de registros con max-size y max-file',
  steps: [
    {
      caption: 'Error típico: json-file sin opciones no tiene límite. Se guarda todo hasta llenar el disco.',
      files: [f('terminal.sh', "docker run --name sin-rotar alpine:3.25 sh -c 'for i in $(seq 1 2000); do echo \"pedido $i procesado\"; done'", 'docker logs sin-rotar | wc -l', "docker inspect sin-rotar --format '{{json .HostConfig.LogConfig}}'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['2000', '{"Type":"json-file","Config":{}}'] },
    },
    {
      caption: 'Con max-size y max-file se conserva solo lo último.',
      files: [f('terminal.sh', 'docker run --name rotado --log-opt max-size=10k --log-opt max-file=2 alpine:3.25 \\', "  sh -c 'for i in $(seq 1 2000); do echo \"pedido $i procesado\"; done'", 'echo "Quedan $(docker logs rotado | wc -l) de 2000 líneas"', 'docker logs rotado | head -n 1')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Quedan 129 de 2000 líneas', 'pedido 1872 procesado'] },
    },
    {
      caption: 'En Compose la política queda escrita junto al servicio.',
      files: [f('compose.registros.yaml', 'services:', '  web:', '    image: nginx:1.30-alpine', '    logging:', '      driver: json-file', '      options:', '        max-size: "10m"', '        max-file: "5"')],
      active: 'compose.registros.yaml',
      output: { cmd: "docker inspect recursos-web-1 --format '{{json .HostConfig.LogConfig}}'", lines: ['{"Type":"json-file","Config":{"max-file":"5","max-size":"10m"}}'] },
    },
  ],
};

export const DK09_EVENTOS: LiveCodeConfig = {
  title: 'Docker: events e inspect para reconstruir una caída',
  steps: [
    {
      caption: 'Error típico: un evento mal escrito no da error, solo una lista vacía que parece «no pasó nada».',
      files: [f('terminal.sh', '# ✘ explotar no es un evento de Docker', 'docker events --since 1m --until 0s --filter event=explotar', 'echo "código: $?"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['código: 0'] },
    },
    {
      caption: 'La secuencia de la caída: create, start, el oom del núcleo y die.',
      files: [f('terminal.sh', 'docker run -d --name caido --memory 64m --memory-swap 64m … node fuga.mjs', "docker events --since 10s --until 0s --filter container=caido --format '{{.Action}}'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['create', 'start', 'oom', 'die'] },
    },
    {
      caption: 'inspect guarda la última muerte: código, OOMKilled y cuándo arrancó y terminó.',
      files: [f('terminal.sh', "docker inspect caido --format 'Código: {{.State.ExitCode}} · OOMKilled: {{.State.OOMKilled}}'", "docker inspect caido --format 'Arrancó: {{.State.StartedAt}}' | cut -c 1-29", "docker inspect caido --format 'Terminó: {{.State.FinishedAt}}' | cut -c 1-29")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Código: 137 · OOMKilled: true', 'Arrancó: 2026-12-15T03:13:05', 'Terminó: 2026-12-15T03:13:06'] },
    },
  ],
};
