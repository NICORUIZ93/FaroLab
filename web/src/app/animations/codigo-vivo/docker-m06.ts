import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 6 de Docker: Compose básico. Probado el 15 dic 2026 con Docker Engine 29.10.1,
// Docker Compose v5.8.1, postgres:18-alpine y node:26-alpine con pg 8.23.1: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

const DB = [
  '  db:',
  '    image: postgres:18-alpine',
  '    environment:',
  '      POSTGRES_DB: tienda',
  '      POSTGRES_PASSWORD: aurora-dev',
  '    volumes:',
  '      - datos-db:/var/lib/postgresql',
  '      - ./db/init.sql:/docker-entrypoint-initdb.d/init.sql:ro',
];
const HEALTH = [
  '    healthcheck:',
  '      test: ["CMD-SHELL", "pg_isready -h localhost -U postgres -d tienda"]',
  '      interval: 2s',
  '      timeout: 3s',
  '      retries: 15',
];
const API = [
  '  api:',
  '    build: ./api',
  '    image: aurora/api:3.0',
  '    environment:',
  '      PGHOST: db',
  '      PGUSER: postgres',
  '      PGPASSWORD: aurora-dev',
  '      PGDATABASE: tienda',
  '    ports:',
  '      - "3000:3000"',
];
const COMPOSE = f('compose.yaml', 'services:', ...DB, ...HEALTH, '', ...API, '    depends_on:', '      db:', '        condition: service_healthy', '', 'volumes:', '  datos-db:');

export const DK06_COMPOSE: LiveCodeConfig = {
  title: 'Docker Compose: la API y PostgreSQL en un compose.yaml',
  steps: [
    {
      caption: 'Error típico: usar un volumen sin declararlo en la sección volumes de primer nivel.',
      files: [f('compose.yaml', 'services:', ...DB, '', '# ✘ Falta la sección volumes: con datos-db')],
      active: 'compose.yaml',
      output: { cmd: 'docker compose config', lines: ['service "db" refers to undefined volume datos-db: invalid compose project'] },
    },
    {
      caption: 'El archivo completo: dos servicios que se encuentran por su nombre en la red del proyecto.',
      files: [COMPOSE],
      active: 'compose.yaml',
      output: {
        cmd: 'docker compose up -d --build',
        lines: [' Network tienda_default Created', ' Volume tienda_datos-db Created', ' Container tienda-db-1 Started', ' Container tienda-db-1 Healthy', ' Container tienda-api-1 Started'],
      },
    },
    {
      caption: 'La API lee los productos de PostgreSQL usando PGHOST=db.',
      files: [COMPOSE, f('terminal.sh', 'curl -s http://localhost:3000/productos')],
      active: 'terminal.sh',
      output: { cmd: 'curl -s http://localhost:3000/productos', lines: ['[{"id":1,"nombre":"Café de Huila 500 g","precio":18900},{"id":2,"nombre":"Panela orgánica 1 kg","precio":6500},{"id":3,"nombre":"Arepas de maíz x10","precio":9800}]'] },
    },
  ],
};

export const DK06_COMANDOS: LiveCodeConfig = {
  title: 'Docker Compose: logs, exec, down y down -v',
  steps: [
    {
      caption: 'Error típico: usar el nombre del contenedor con compose exec. Compose espera el nombre del servicio.',
      files: [f('terminal.sh', '# ✘ tienda-db-1 es el contenedor; el servicio es db', 'docker compose exec tienda-db-1 psql -U postgres')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['service "tienda-db-1" is not running'] },
    },
    {
      caption: 'down borra contenedores y red pero conserva el volumen: el producto agregado sigue ahí.',
      files: [f('terminal.sh', "docker compose exec db psql -U postgres -d tienda -c \"INSERT INTO productos (nombre, precio) VALUES ('Bocadillo veleño', 4200)\"", 'docker compose down', 'docker compose up -d', "curl -s http://localhost:3000/productos | grep -o 'Bocadillo veleño'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['INSERT 0 1', ' Network tienda_default Removed', 'Bocadillo veleño'] },
    },
    {
      caption: 'down -v borra también el volumen: la base vuelve a crearse desde init.sql con 3 productos.',
      files: [f('terminal.sh', 'docker compose down -v', 'docker compose up -d', "docker compose exec db psql -U postgres -d tienda -tAc 'SELECT count(*) FROM productos'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: [' Volume tienda_datos-db Removed', '3'] },
    },
  ],
};

export const DK06_HEALTHCHECK: LiveCodeConfig = {
  title: 'Docker Compose: depends_on con service_healthy',
  steps: [
    {
      caption: 'Error típico: depends_on simple. La API arranca mientras PostgreSQL todavía crea la base y se cae.',
      files: [f('compose.sin-espera.yaml', 'services:', ...DB.map(l => l.replace('datos-db', 'datos-sin-espera')), '  api:', '    image: aurora/api:3.0', '    # ✘ Solo espera a que EXISTA el contenedor de la base', '    depends_on:', '      - db')],
      active: 'compose.sin-espera.yaml',
      output: { cmd: 'docker compose -p sin-espera … logs api', lines: ['api-1  | No hay base de datos: connect ECONNREFUSED 172.19.0.2:5432', 'api · Exited (1) 5 seconds ago'] },
    },
    {
      caption: 'healthcheck en la base y condition: service_healthy en la API: Compose espera a que db esté Healthy.',
      files: [COMPOSE],
      active: 'compose.yaml',
      output: { cmd: 'docker compose up -d', lines: [' Container tienda-db-1 Healthy', ' Container tienda-api-1 Started', 'api-1  | Conectada a la base tienda en db', 'api-1  | API escuchando en el puerto 3000'] },
    },
    {
      caption: 'Si el healthcheck nunca pasa, la API no arranca y Compose dice por qué.',
      files: [f('compose.yaml', '    healthcheck:', '      # ✘ Nadie escucha en el 5433', '      test: ["CMD-SHELL", "pg_isready -h localhost -p 5433 -U postgres -d tienda"]')],
      active: 'compose.yaml',
      output: { cmd: 'docker compose up -d', lines: [' Container tienda-db-1 Error dependency db failed to start', 'dependency failed to start: container tienda-db-1 is unhealthy'] },
    },
  ],
};

export const DK06_VARIABLES: LiveCodeConfig = {
  title: 'Docker Compose: variables, .env y compose.override.yaml',
  steps: [
    {
      caption: 'Error típico: una variable obligatoria (:?) sin valor. Compose se detiene antes de crear nada.',
      files: [f('compose.yaml', '      POSTGRES_PASSWORD: ${DB_PASSWORD:?Falta DB_PASSWORD en el archivo .env}', '    ports:', '      - "${API_PORT:-3000}:3000"')],
      active: 'compose.yaml',
      output: { cmd: 'docker compose config', lines: ['error while interpolating services.api.environment.PGPASSWORD: required variable DB_PASSWORD is missing a value: Falta DB_PASSWORD en el archivo .env'] },
    },
    {
      caption: 'El .env junto al compose.yaml da los valores; config muestra el resultado final.',
      files: [f('.env', '# Valores de esta máquina: no se sube a git', 'DB_PASSWORD=aurora-dev', 'API_PORT=3001')],
      active: '.env',
      output: { cmd: "docker compose config | grep -E 'PASSWORD|published'", lines: ['      PGPASSWORD: aurora-dev', '        published: "3001"', '      POSTGRES_PASSWORD: aurora-dev'] },
    },
    {
      caption: 'compose.override.yaml se combina solo: publica la base, únicamente para tu computador.',
      files: [f('compose.override.yaml', '# Solo para desarrollo', 'services:', '  db:', '    ports:', '      - "127.0.0.1:5432:5432"')],
      active: 'compose.override.yaml',
      output: { cmd: 'docker compose up -d && docker compose port db 5432', lines: [' Container tienda-db-1 Recreated', ' Container tienda-db-1 Started', '127.0.0.1:5432'] },
    },
  ],
};
