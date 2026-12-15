import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 7 de Docker: Compose avanzado. Probado el 15 dic 2026 con Docker Engine 29.10.1,
// Docker Compose v5.8.1, postgres:18-alpine, adminer:5 (5.5.1) y node:26-alpine: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const DK07_SALUD_API: LiveCodeConfig = {
  title: 'Docker Compose: el healthcheck de la API',
  steps: [
    {
      caption: 'Error típico: sin manejador de errores del Pool, cuando la base se cae el proceso de la API muere y queda reiniciándose.',
      files: [f('server.mjs', 'const pool = new pg.Pool({ password });', "// ✘ Falta pool.on('error', …)")],
      active: 'server.mjs',
      output: { cmd: 'docker compose stop db && docker compose ps -a', lines: ['api · Restarting (1) 1 second ago', 'db · Exited (0) 16 seconds ago'] },
    },
    {
      caption: 'Con el manejador y el HEALTHCHECK, la API sigue viva pero se declara unhealthy: /salud responde 503.',
      files: [
        f('server.mjs', 'const pool = new pg.Pool({ password });', "pool.on('error', (error) => console.error(`Conexión con la base perdida: ${error.message}`));"),
        f('Dockerfile', 'HEALTHCHECK --interval=5s --timeout=3s --start-period=10s --retries=3 \\', '  CMD wget -qO /dev/null http://localhost:3000/salud || exit 1'),
      ],
      active: 'Dockerfile',
      output: { cmd: 'docker compose stop db && docker compose ps -a', lines: ['api · Up 29 seconds (unhealthy)', 'db · Exited (0) 16 seconds ago', '{"error":"Base de datos no disponible"} (HTTP 503)'] },
    },
    {
      caption: 'Al volver la base, la API se recupera sola y vuelve a healthy.',
      files: [f('terminal.sh', 'docker compose start db', 'sleep 12', "docker compose ps --format '{{.Service}} · {{.Status}}'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: [' Container tienda-db-1 Started', 'api · Up 42 seconds (healthy)', 'db · Up 12 seconds (healthy)'] },
    },
  ],
};

export const DK07_SECRETOS: LiveCodeConfig = {
  title: 'Docker Compose: la contraseña como secreto',
  steps: [
    {
      caption: 'Error típico: la contraseña en environment. Cualquiera con acceso a Docker la lee con inspect.',
      files: [f('compose.yaml', '  api:', '    environment:', '      # ✘ Visible en docker inspect y docker compose config', '      PGPASSWORD: aurora-dev')],
      active: 'compose.yaml',
      output: { cmd: 'docker inspect tienda-api-1 … | grep PASSWORD', lines: ['PGPASSWORD=aurora-dev'] },
    },
    {
      caption: 'Con secrets, el archivo se monta en /run/secrets y la variable _FILE solo dice dónde está.',
      files: [f('compose.yaml', '  api:', '    environment:', '      PGPASSWORD_FILE: /run/secrets/db_password', '    secrets: [db_password]', '', 'secrets:', '  db_password:', '    file: ./secretos/db_password.txt')],
      active: 'compose.yaml',
      output: { cmd: 'docker inspect … | grep PASSWORD && docker compose exec api ls -l /run/secrets', lines: ['PGPASSWORD_FILE=/run/secrets/db_password', 'total 4', '-rw-r--r--    1 root     root            20 Dec 15 02:49 db_password'] },
    },
    {
      caption: 'Un servicio que no pide el secreto no lo recibe: la API no encuentra el archivo y termina.',
      files: [f('compose.yaml', '  api:', '    environment:', '      PGPASSWORD_FILE: /run/secrets/db_password', '    # ✘ Falta secrets: [db_password]')],
      active: 'compose.yaml',
      output: { cmd: 'docker compose logs api', lines: ["api-1  | Error: ENOENT: no such file or directory, open '/run/secrets/db_password'"] },
    },
  ],
};

export const DK07_PERFILES: LiveCodeConfig = {
  title: 'Docker Compose: perfiles y tareas con run --rm',
  steps: [
    {
      caption: 'Un servicio con profiles no arranca con up -d a secas: Adminer ni aparece.',
      files: [f('compose.yaml', '  adminer:', '    image: adminer:5', '    profiles: [herramientas]', '    ports:', '      - "127.0.0.1:8081:8080"')],
      active: 'compose.yaml',
      output: { cmd: "docker compose up -d && docker compose ps --format '{{.Service}}'", lines: ['api', 'db'] },
    },
    {
      caption: 'Con --profile herramientas se enciende, publicado solo para tu computador.',
      files: [f('terminal.sh', 'docker compose --profile herramientas up -d', "docker compose --profile herramientas ps --format '{{.Service}} · {{.Ports}}'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: [' Container tienda-adminer-1 Started', 'adminer · 127.0.0.1:8081->8080/tcp', 'api · 0.0.0.0:3000->3000/tcp', 'db · 5432/tcp'] },
    },
    {
      caption: 'run --rm ejecuta la tarea de respaldo, muestra el archivo y borra el contenedor.',
      files: [f('terminal.sh', 'docker compose run --rm respaldo', "grep -c 'COPY public.productos' respaldos/tienda-*.sql")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['-rw-r--r--    1 root     root          2227 Dec 15 02:49 tienda-2026-12-15.sql', '1'] },
    },
  ],
};

export const DK07_WATCH: LiveCodeConfig = {
  title: 'Docker Compose Watch: el código llega solo al contenedor',
  steps: [
    {
      caption: 'Error típico: action: sync en un servidor que no recarga solo. El archivo llega, pero la API sigue con el código viejo.',
      files: [f('compose.override.yaml', 'services:', '  api:', '    develop:', '      watch:', '        - path: ./api/server.mjs', '          target: /app/server.mjs', '          # ✘ Copia, pero nadie reinicia a Node', '          action: sync')],
      active: 'compose.override.yaml',
      output: { cmd: 'curl -s http://localhost:3000/', lines: ['{"tienda":"Tienda Aurora"}'] },
    },
    {
      caption: 'Con sync+restart, al guardar server.mjs watch lo copia y reinicia la API.',
      files: [f('compose.override.yaml', 'services:', '  api:', '    develop:', '      watch:', '        - path: ./api/server.mjs', '          target: /app/server.mjs', '          action: sync+restart', '        - path: ./api/package.json', '          action: rebuild')],
      active: 'compose.override.yaml',
      output: { cmd: 'docker compose watch (tras editar server.mjs)', lines: ['Syncing service "api" after 1 changes were detected', ' Container tienda-api-1 Restarting', '{"tienda":"Tienda Aurora: envío gratis hoy"}'] },
    },
    {
      caption: 'Al detener watch, el contenedor conserva lo copiado. --force-recreate lo vuelve a crear desde la imagen.',
      files: [f('terminal.sh', 'mv api/server.mjs.bak api/server.mjs', 'docker compose up -d --force-recreate api', 'curl -s http://localhost:3000/')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: [' Container tienda-api-1 Recreated', ' Container tienda-api-1 Started', '{"tienda":"Tienda Aurora"}'] },
    },
  ],
};
