import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 16 de Docker: producción. Probado el 15 dic 2026 con Docker Engine 29.10.1 y PostgreSQL 18:
// salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

const servidor = [
  "import http from 'node:http';",
  'const servidor = http.createServer((req, res) => res.end(\'{"estado":"ok"}\'));',
  "servidor.listen(3000, () => console.log('aurora-api escuchando en 3000'));",
];

export const DK16_REINICIOS: LiveCodeConfig = {
  title: 'Docker: reinicios y apagado ordenado',
  steps: [
    {
      caption: 'on-failure:3: tres reinicios y Docker se rinde.',
      files: [f('terminal.sh', "docker run -d --name aurora-falla --restart on-failure:3 alpine:3.25 sh -c 'exit 1'", 'sleep 6', "docker inspect aurora-falla --format 'reinicios: {{.RestartCount}} · estado: {{.State.Status}} · código: {{.State.ExitCode}}'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['reinicios: 3 · estado: exited · código: 1'] },
    },
    {
      caption: 'Error típico: Node como PID 1 ignora SIGTERM. docker stop espera 10 s y lo mata con 137.',
      files: [f('server.mjs', ...servidor)],
      active: 'server.mjs',
      output: { cmd: 'docker stop aurora-prod', lines: ['docker stop tardó 10 s', 'código de salida: 137'] },
    },
    {
      caption: 'Con un manejador de SIGTERM la API cierra ordenadamente y sale con 0.',
      files: [f('server.mjs', ...servidor, "process.on('SIGTERM', () => {", "  console.log('SIGTERM recibido: cerrando ordenadamente');", '  servidor.close(() => {', "    console.log('conexiones cerradas, adiós');", '    process.exit(0);', '  });', '});')],
      active: 'server.mjs',
      output: { cmd: 'docker stop aurora-prod && docker logs aurora-prod', lines: ['docker stop tardó 0 s', 'código de salida: 0', 'SIGTERM recibido: cerrando ordenadamente', 'conexiones cerradas, adiós'] },
    },
  ],
};

export const DK16_LOGS: LiveCodeConfig = {
  title: 'Docker: registros con rotación y en formato JSON',
  steps: [
    {
      caption: 'El controlador local con rotación: como máximo 3 archivos de 1 MB.',
      files: [f('compose.yaml', 'services:', '  api:', '    build: .', '    restart: unless-stopped', '    init: true', '    logging:', '      driver: local', '      options:', '        max-size: "1m"', '        max-file: "3"')],
      active: 'compose.yaml',
      output: { cmd: "docker inspect aurora-registros-api-1 --format '{{.HostConfig.LogConfig.Type}} {{json .HostConfig.LogConfig.Config}}'", lines: ['controlador: local {"max-file":"3","max-size":"1m"}'] },
    },
    {
      caption: 'Una línea JSON por evento: filtrar los errores es buscar un campo.',
      files: [f('server.mjs', 'const registrar = (nivel, msg, extra = {}) =>', '  console.log(JSON.stringify({ hora: new Date().toISOString(), nivel, msg, ...extra }));', "registrar('error', 'pago rechazado', { ruta: req.url, codigo: 502 });")],
      active: 'server.mjs',
      output: { cmd: 'docker compose logs --no-log-prefix api | grep \'"nivel":"error"\'', lines: ['{"nivel":"error","msg":"pago rechazado","ruta":"/falla","codigo":502}', '{"nivel":"error","msg":"pago rechazado","ruta":"/falla","codigo":502}'] },
    },
    {
      caption: 'Error típico: driver none (o un sistema central) y luego intentar docker logs.',
      files: [f('compose.yaml', '    logging:', '      driver: none')],
      active: 'compose.yaml',
      output: { cmd: 'docker compose logs api', lines: ['… Can\'t retrieve logs for "aurora-registros-api-1": Error response from daemon: configured logging driver does not support reading'] },
    },
  ],
};

export const DK16_SECRETOS: LiveCodeConfig = {
  title: 'Docker: secretos en lugar de variables de entorno',
  steps: [
    {
      caption: 'Error típico: la contraseña por -e queda en docker inspect y en cada proceso.',
      files: [f('terminal.sh', 'docker run -d --name aurora-db-env -e POSTGRES_PASSWORD=clave-super-secreta postgres:18-alpine', "docker inspect aurora-db-env --format '{{range .Config.Env}}{{println .}}{{end}}' | grep PASSWORD", 'docker exec aurora-db-env env | grep PASSWORD')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['POSTGRES_PASSWORD=clave-super-secreta', 'POSTGRES_PASSWORD=clave-super-secreta'] },
    },
    {
      caption: 'Con secrets: y _FILE, inspect solo muestra la ruta; el valor está en un archivo.',
      files: [f('compose.yaml', 'services:', '  db:', '    image: postgres:18-alpine', '    environment:', '      POSTGRES_PASSWORD_FILE: /run/secrets/db_clave', '    secrets:', '      - db_clave', 'secrets:', '  db_clave:', '    file: ./db_clave.txt')],
      active: 'compose.yaml',
      output: { cmd: 'docker inspect aurora-secretos-db-1 … | grep PASSWORD', lines: ['POSTGRES_PASSWORD_FILE=/run/secrets/db_clave', '-rw------- db_clave'] },
    },
    {
      caption: 'La clave del secreto funciona; otra, no.',
      files: [f('terminal.sh', 'docker run --rm --network aurora-secretos_default -e PGPASSWORD="$(cat db_clave.txt)" postgres:18-alpine psql -h db -U postgres -tAc "select \'conectado con la clave del secreto\'"', 'docker run --rm --network aurora-secretos_default -e PGPASSWORD=otra-clave postgres:18-alpine psql -h db -U postgres -tAc "select 1"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['conectado con la clave del secreto', 'psql: error: connection to server at "db" (172.19.0.2), port 5432 failed: FATAL:  password authentication failed for user "postgres"'] },
    },
  ],
};

export const DK16_DAEMON: LiveCodeConfig = {
  title: 'Docker: el motor configurado para producción',
  steps: [
    {
      caption: 'daemon.json: registros con rotación para todos y live-restore.',
      files: [f('daemon.json', '{', '  "log-driver": "local",', '  "log-opts": { "max-size": "10m", "max-file": "3" },', '  "live-restore": true', '}')],
      active: 'daemon.json',
      output: { cmd: 'docker info --format …', lines: ['controlador por defecto: local', 'live-restore: true', 'seguridad: name=seccomp,profile=builtin'] },
    },
    {
      caption: 'Un contenedor sin opciones hereda la rotación del motor.',
      files: [f('terminal.sh', 'docker run -d --name aurora-hereda alpine:3.25 sleep 60', "docker inspect aurora-hereda --format '{{.HostConfig.LogConfig.Type}} {{json .HostConfig.LogConfig.Config}}'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['local {"max-file":"3","max-size":"10m"}'] },
    },
    {
      caption: 'Error típico: una coma sobrante en daemon.json deja el servidor sin Docker. Valídalo antes.',
      files: [f('roto.json', '{ "live-restore": true, }')],
      active: 'roto.json',
      output: { cmd: 'python -m json.tool roto.json', lines: ['Illegal trailing comma before end of object: line 1 column 23 (char 22)'] },
    },
  ],
};
