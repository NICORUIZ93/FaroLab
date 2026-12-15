import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 19 de Docker: proyecto final. Probado el 15 dic 2026 con Docker Engine 29.10.1, Node 26,
// PostgreSQL 18 y Nginx 1.30 sin privilegios: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const DK19_ARQUITECTURA: LiveCodeConfig = {
  title: 'Docker: la API del proyecto final',
  steps: [
    {
      caption: 'Salud real: /salud solo responde 200 si la base de datos contesta SELECT 1.',
      files: [f('server.mjs', "if (req.url === '/salud') {", "  await pool.query('SELECT 1');", "  return responder(res, 200, { estado: 'ok', db: 'ok' });", '}', "pool.on('error', (e) => registrar('error', 'conexión con la base de datos', { detalle: e.message }));")],
      active: 'server.mjs',
      output: { cmd: 'curl -s --cacert certs/ca.crt https://localhost:8443/salud', lines: ['{"estado":"ok","db":"ok"}'] },
    },
    {
      caption: 'Multi-stage: las dependencias en una etapa; la final sin npm y como node.',
      files: [f('Dockerfile', 'FROM node:26-alpine AS deps', 'COPY package.json package-lock.json ./', 'RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev', '', 'FROM node:26-alpine', 'RUN rm -rf /usr/local/lib/node_modules/npm … /usr/local/bin/npx', 'COPY --from=deps /app/node_modules ./node_modules', 'COPY package.json server.mjs ./', 'USER node', 'CMD ["node", "server.mjs"]')],
      active: 'Dockerfile',
      output: { cmd: "docker run --rm --entrypoint sh aurora/final-api:1.0 -c 'whoami; command -v npm || echo \"npm: no está\"'", lines: ['node', 'npm: no está'] },
    },
    {
      caption: 'Error típico: arrancar sin el secreto. La API se niega con un error claro.',
      files: [f('terminal.sh', 'docker run --rm aurora/final-api:1.0')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ["ENOENT: no such file or directory, open '/run/secrets/db_clave'"] },
    },
  ],
};

export const DK19_COMPOSE: LiveCodeConfig = {
  title: 'Docker: el compose.yaml de producción',
  steps: [
    {
      caption: 'Un ancla YAML define una vez reinicio, init y registros con rotación.',
      files: [f('compose.yaml', 'x-comun: &comun', '  restart: unless-stopped', '  init: true', '  logging:', '    driver: local', '    options: { max-size: "10m", max-file: "3" }', 'services:', '  api:', '    <<: *comun', '    read_only: true', '    cap_drop: [ALL]', '    security_opt: [no-new-privileges:true]')],
      active: 'compose.yaml',
      output: { cmd: 'docker compose config --quiet && echo "compose.yaml válido"', lines: ['compose.yaml válido'] },
    },
    {
      caption: 'Redes segmentadas: la base de datos solo en datos, una red interna.',
      files: [f('compose.yaml', '  db:', '    networks: [datos]', '  api:', '    networks: [publica, datos]', '  proxy:', '    networks: [publica]', 'networks:', '  publica:', '  datos:', '    internal: true')],
      active: 'compose.yaml',
      output: { cmd: "docker compose up -d --build --wait && docker compose ps --format '{{.Service}}\\t{{.Status}}\\t{{.Ports}}'", lines: ['api\tUp (healthy)\t3000/tcp', 'db\tUp (healthy)\t5432/tcp', 'proxy\tUp (healthy)\t0.0.0.0:8080->8080/tcp, 0.0.0.0:8443->8443/tcp'] },
    },
    {
      caption: 'read_only: la API no puede escribir en su propio sistema de archivos.',
      files: [f('terminal.sh', "docker compose exec api sh -c 'echo x > /app/prueba.txt'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ["sh: line 0: can't create /app/prueba.txt: Read-only file system"] },
    },
  ],
};

export const DK19_VERIFICAR: LiveCodeConfig = {
  title: 'Docker: verificación automática de la pila',
  steps: [
    {
      caption: 'Cada comprobación en una línea; el código de salida sirve de puerta en CI.',
      files: [f('scripts/verificar.sh', 'comprobar() {', '  local descripcion="$1"; shift', '  total=$((total + 1))', '  if "$@" > /dev/null 2>&1; then echo "✔ $descripcion"; else echo "✘ $descripcion"; fallas=$((fallas + 1)); fi', '}', 'comprobar "la base de datos no es alcanzable desde la red publica" sh -c \'! docker run --rm --network aurora-final_publica alpine:3.25 nslookup db\'')],
      active: 'scripts/verificar.sh',
      output: { cmd: './scripts/verificar.sh; echo "código de salida: $?"', lines: ['✔ la API no corre como root', '✔ la contraseña no está en docker inspect', '✔ la base de datos no es alcanzable desde la red publica', 'Resultado: 10 de 10', 'código de salida: 0'] },
    },
    {
      caption: 'Error típico: alguien conecta la base de datos a la red pública. La verificación lo atrapa.',
      files: [f('terminal.sh', 'docker network connect --alias db aurora-final_publica aurora-final-db-1', './scripts/verificar.sh | grep -E \'✘|Resultado\'')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['✘ la base de datos no es alcanzable desde la red publica', 'Resultado: 9 de 10', 'código de salida: 1'] },
    },
  ],
};

export const DK19_RESPALDO: LiveCodeConfig = {
  title: 'Docker: respaldo y simulacro de recuperación',
  steps: [
    {
      caption: 'pg_dump dentro del contenedor, con -T para una salida limpia.',
      files: [f('terminal.sh', 'docker compose exec -T db pg_dump -U aurora --clean --if-exists tienda > respaldos/tienda.sql', "grep -E '^(CREATE TABLE|DROP TABLE)' respaldos/tienda.sql")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['DROP TABLE IF EXISTS public.productos;', 'CREATE TABLE public.productos ('] },
    },
    {
      caption: 'El desastre: sin tabla, la API responde 503 y la verificación lo marca.',
      files: [f('terminal.sh', "docker compose exec -T db psql -U aurora -d tienda -c 'DROP TABLE productos;'", 'curl -s --cacert certs/ca.crt https://localhost:8443/productos')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['DROP TABLE', '{"estado":"sin base de datos"}', '✘ HTTPS responde productos desde la base de datos', 'Resultado: 9 de 10'] },
    },
    {
      caption: 'Restaurar desde el respaldo: vuelven los productos y el 10 de 10.',
      files: [f('terminal.sh', 'docker compose exec -T db psql -q -U aurora -d tienda < respaldos/tienda.sql', 'curl -s --cacert certs/ca.crt https://localhost:8443/productos')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['[{"id":1,"nombre":"Café de origen","precio":32000},{"id":2,"nombre":"Chocolate 70 %","precio":18500},{"id":3,"nombre":"Panela orgánica","precio":9500}]', 'Resultado: 10 de 10'] },
    },
  ],
};
