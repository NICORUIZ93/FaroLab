# Módulo 19: Proyecto final master: la Tienda Aurora en producción

**Objetivo:** construir de principio a fin la pila completa de la Tienda Aurora tal como la pondrías en un servidor real, integrando lo esencial del curso: una API en Node con PostgreSQL, imagen multi-stage sin `root` y sin npm, HTTPS con Nginx sin privilegios, **redes segmentadas** (la base de datos no es alcanzable desde el proxy), secretos, healthchecks, límites, registros con rotación, contenedores de solo lectura, una **verificación automática** de todo lo anterior, y un simulacro de **respaldo y recuperación**.

**Vienes de:** [Módulo 18: Diagnóstico avanzado y mantenimiento](/curso/docker/18).

Este capítulo es autónomo: trabajas en `~/labs/docker/aurora/final` y todos los archivos están completos aquí. Solo necesitas Docker, `curl` y conexión a internet para descargar las imágenes. Cada salida es la que dio Docker Engine 29.10 al ejecutar el ejemplo.

## Aprende construyendo

### Tema 1: La arquitectura y la API · Experto · 50 min

#### Explicación

La pila final tiene tres servicios y dos redes:

```text
 Internet ──► proxy (Nginx sin root, HTTPS 8443, HTTP 8080 → redirige)
                 │  red "publica"
                 ▼
              api (Node 26, sin root, solo lectura)
                 │  red "datos" (internal: sin salida a internet)
                 ▼
              db (PostgreSQL 18, volumen persistente)
```

- Solo el **proxy** publica puertos. La **API** está en las dos redes: recibe del proxy y le habla a la base de datos. La **base de datos** está solo en `datos`, una red **interna** (`internal: true`): no tiene salida a internet y el proxy ni siquiera puede resolver su nombre. Si alguien compromete el proxy, la base de datos no está a su alcance.
- La API lee la contraseña de la base de datos de un **secreto** (`/run/secrets/db_clave`, capítulo 16), responde `/salud` comprobando la base de datos de verdad (`SELECT 1`), y cierra ordenadamente con `SIGTERM`.
- La imagen de la API es **multi-stage**: una etapa instala las dependencias con `npm ci`, y la final copia solo `node_modules` y el código, **sin npm** (capítulo 14) y con el usuario `node`.

#### Ejemplos

```animacion
dk19-arquitectura
```

![Captura real: la imagen aurora/final-api se construye en dos etapas, no contiene npm, corre como node y su healthcheck usa la propia API](./figures/m19-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `/salud` con `SELECT 1` | La API solo está sana si llega a la base de datos | Un healthcheck verde con la base de datos caída |
| `pool.on('error')` | Una caída de la base de datos no tumba la API | El proceso termina con un error no atendido (capítulo 7) |
| Etapa `deps` + final sin npm | Imagen pequeña y sin herramientas que no se usan | 22 vulnerabilidades de npm en producción (capítulo 14) |
| Secreto leído de archivo | La contraseña no está en el entorno | La contraseña aparece en `docker inspect` |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La base de datos inicial**

`final/db/init.sql`

```sql
-- Se ejecuta solo la primera vez, cuando el volumen de datos está vacío
CREATE TABLE productos (
  id      SERIAL PRIMARY KEY,
  nombre  TEXT    NOT NULL,
  precio  INTEGER NOT NULL CHECK (precio > 0)
);

INSERT INTO productos (nombre, precio) VALUES
  ('Café de origen', 32000),
  ('Chocolate 70 %', 18500),
  ('Panela orgánica', 9500);
```

**Ejemplo 2 · La API**

`final/api/package.json`

```json
{
  "name": "aurora-final-api",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "dependencies": {
    "pg": "8.23.1"
  }
}
```

`final/api/server.mjs`

```javascript
import http from 'node:http';
import { readFileSync } from 'node:fs';
import pg from 'pg';

const registrar = (nivel, msg, extra = {}) =>
  console.log(JSON.stringify({ hora: new Date().toISOString(), nivel, msg, ...extra }));

// La contraseña llega como secreto, nunca como variable de entorno
const pool = new pg.Pool({
  host: process.env.DB_HOST ?? 'db',
  user: 'aurora',
  database: 'tienda',
  password: readFileSync('/run/secrets/db_clave', 'utf8').trim(),
  max: 5,
});
// Sin esto, una caída de la base de datos tumba el proceso
pool.on('error', (e) => registrar('error', 'conexión con la base de datos', { detalle: e.message }));

const responder = (res, codigo, cuerpo) => {
  res.writeHead(codigo, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(cuerpo) + '\n');
};

const servidor = http.createServer(async (req, res) => {
  try {
    if (req.url === '/salud') {
      await pool.query('SELECT 1');
      return responder(res, 200, { estado: 'ok', db: 'ok' });
    }
    if (req.url === '/productos') {
      const { rows } = await pool.query('SELECT id, nombre, precio FROM productos ORDER BY id');
      return responder(res, 200, rows);
    }
    responder(res, 404, { error: 'no existe' });
  } catch (e) {
    registrar('error', 'petición fallida', { ruta: req.url, detalle: e.message });
    responder(res, 503, { estado: 'sin base de datos' });
  }
});

servidor.listen(3000, '0.0.0.0', () => registrar('info', 'aurora-api escuchando', { puerto: 3000 }));

// Cierre ordenado: dejar de aceptar conexiones, cerrar el pool y salir con 0
process.on('SIGTERM', () => {
  registrar('info', 'SIGTERM recibido, cerrando');
  servidor.close(() => pool.end().then(() => process.exit(0)));
});
```

`final/api/.dockerignore`

```text
node_modules
```

`final/api/Dockerfile`

```dockerfile
# Etapa 1: dependencias de producción, con caché de npm (capítulo 12)
FROM node:26-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev --no-audit --no-fund

# Etapa 2: solo Node, las dependencias y el código; sin npm
FROM node:26-alpine
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
           /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json server.mjs ./
USER node
EXPOSE 3000
# El healthcheck usa la propia API: sano solo si llega a la base de datos
HEALTHCHECK --interval=5s --timeout=3s --start-period=10s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/salud').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]
CMD ["node", "server.mjs"]
```

**Ejemplo 3 · Construir y revisar la imagen**

```bash
cd ~/labs/docker/aurora/final/api
docker run --rm -v "$PWD":/app -w /app -u "$(id -u):$(id -g)" -e HOME=/tmp node:26-alpine npm install --package-lock-only --no-audit --no-fund > /dev/null 2>&1
docker build -q -t aurora/final-api:1.0 . > /dev/null && echo "imagen lista"
docker run --rm --entrypoint sh aurora/final-api:1.0 -c 'whoami; command -v npm || echo "npm: no está"; ls node_modules | grep -c ""'
docker inspect aurora/final-api:1.0 --format '{{.Config.User}} · {{json .Config.Healthcheck.Test}}' | cut -c 1-60
```

```salida
imagen lista
node
npm: no está
14
node · ["CMD","node","-e","fetch('http://127.0.0.1:3000/sal
```

La imagen corre como `node`, no trae npm, y lleva solo los paquetes de producción que `pg` necesita.

#### Comprueba que funciona

1. Revisa que `package-lock.json` se creó junto a `package.json`.
2. Mira el tamaño con `docker images aurora/final-api:1.0` y compáralo con `node:26-alpine`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si la API no encuentra el secreto. Ejecuta `docker run --rm aurora/final-api:1.0`: termina de inmediato con `ENOENT: no such file or directory, open '/run/secrets/db_clave'`. La API se niega a arrancar sin su contraseña, que es lo correcto: un error claro al arrancar es mucho mejor que fallar después.

**Si no ves eso:** si `npm install --package-lock-only` no crea el archivo, revisa que estás en la carpeta `api` y que `package.json` es JSON válido.

---

### Tema 2: El `compose.yaml` de producción · Experto · 55 min

#### Explicación

El archivo Compose reúne todas las decisiones de producción del curso. Cada línea tiene un porqué:

| Decisión | Dónde | Capítulo |
|---|---|---|
| Redes `publica` y `datos` (`internal: true`) | `networks:` | 5 y 19 |
| `depends_on` con `condition: service_healthy` | `api`, `proxy` | 7 |
| Secreto `db_clave` | `db`, `api` | 16 |
| Volumen con nombre para los datos | `db` | 4 |
| `read_only: true` y `tmpfs` donde hace falta escribir | `api`, `proxy` | 10 |
| `cap_drop: [ALL]` y `no-new-privileges` | `api`, `proxy` | 10 |
| `mem_limit`, `cpus`, `pids_limit` | todos | 9 y 17 |
| `restart: unless-stopped`, `init: true` | todos | 16 |
| Registros `local` con rotación | todos (con un ancla YAML) | 16 |
| Nginx sin privilegios con TLS y redirección | `proxy` | 15 |

Un **ancla de YAML** (`x-comun: &comun` y luego `<<: *comun`) define una vez la configuración repetida y la reusa en cada servicio. Los campos que empiezan por `x-` Compose los ignora: sirven justo para esto.

La contraseña vive en `secrets/db_clave.txt`. El archivo tiene permiso `644` para que el usuario `node` del contenedor pueda leerlo, y la **carpeta** `secrets/` tiene `700`: en tu máquina solo tu usuario puede entrar en ella.

#### Ejemplos

```animacion
dk19-compose
```

![Captura real: docker compose up --wait deja db, api y proxy healthy, y el proxy es el único servicio con puertos publicados](./figures/m19-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `internal: true` en `datos` | La base de datos no tiene ruta hacia internet | Un contenedor comprometido podría sacar datos |
| `condition: service_healthy` | Cada servicio arranca cuando el anterior está sano | La API arranca antes que la base de datos y falla |
| `read_only` + `tmpfs` | Nada se puede escribir fuera de las carpetas temporales | Un atacante puede dejar archivos en el contenedor |
| `x-comun` con ancla | Una sola definición de lo repetido | Copias que se desincronizan entre servicios |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Secreto y certificados**

```bash
cd ~/labs/docker/aurora/final
mkdir -p secrets certs && chmod 700 secrets certs
printf 'aurora-%s' "$(date +%s)-clave-final" > secrets/db_clave.txt && chmod 644 secrets/db_clave.txt
ossl="docker run --rm -v $PWD/certs:/certs -w /certs -u $(id -u):$(id -g) alpine/openssl:3.5.10"
$ossl req -x509 -newkey rsa:3072 -nodes -days 365 -keyout ca.key -out ca.crt -subj "/CN=Aurora CA final" 2>/dev/null
$ossl req -newkey rsa:2048 -nodes -keyout aurora.key -out aurora.csr -subj "/CN=localhost" 2>/dev/null
printf 'subjectAltName=DNS:localhost,DNS:aurora.localhost\n' > certs/san.ext
$ossl x509 -req -in aurora.csr -CA ca.crt -CAkey ca.key -CAcreateserial -days 90 -extfile san.ext -out aurora.crt 2>/dev/null
chmod 644 certs/aurora.key
ls secrets certs | tr '\n' ' '; echo
```

```salida
certs: aurora.crt aurora.csr aurora.key ca.crt ca.key ca.srl san.ext  secrets: db_clave.txt 
```

**Ejemplo 2 · La configuración de Nginx y el archivo Compose**

`final/proxy/default.conf`

```nginx
server_tokens off;
limit_req_zone $binary_remote_addr zone=por_ip:10m rate=10r/s;
limit_req_status 429;

upstream api {
    server api:3000;
}

# HTTP: una ruta interna para el healthcheck y todo lo demás a HTTPS
server {
    listen 8080;
    location = /salud-proxy {
        access_log off;
        return 200 "ok\n";
    }
    location / {
        return 301 https://$host:8443$request_uri;
    }
}

server {
    listen 8443 ssl;
    http2 on;
    server_name localhost aurora.localhost;

    ssl_certificate     /etc/nginx/certs/aurora.crt;
    ssl_certificate_key /etc/nginx/certs/aurora.key;
    ssl_protocols       TLSv1.2 TLSv1.3;

    add_header Strict-Transport-Security "max-age=31536000" always;
    add_header X-Content-Type-Options    "nosniff" always;
    add_header X-Frame-Options           "DENY" always;

    gzip on;
    gzip_types application/json;

    location / {
        limit_req zone=por_ip burst=20 nodelay;
        proxy_pass http://api;
        proxy_connect_timeout 2s;
        proxy_set_header Host              $host;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

`final/compose.yaml`

```yaml
name: aurora-final

# Configuración común: reinicio, init y registros con rotación
x-comun: &comun
  restart: unless-stopped
  init: true
  logging:
    driver: local
    options:
      max-size: "10m"
      max-file: "3"

services:
  db:
    <<: *comun
    image: postgres:18-alpine
    environment:
      POSTGRES_USER: aurora
      POSTGRES_DB: tienda
      POSTGRES_PASSWORD_FILE: /run/secrets/db_clave
    secrets:
      - db_clave
    volumes:
      - datos-db:/var/lib/postgresql
      - ./db/init.sql:/docker-entrypoint-initdb.d/init.sql:ro
    networks:
      - datos
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U aurora -d tienda"]
      interval: 3s
      timeout: 3s
      retries: 20
    mem_limit: 512m
    cpus: 1.0

  api:
    <<: *comun
    build: ./api
    image: aurora/final-api:1.0
    secrets:
      - db_clave
    networks:
      - publica
      - datos
    depends_on:
      db:
        condition: service_healthy
    read_only: true
    cap_drop:
      - ALL
    security_opt:
      - no-new-privileges:true
    mem_limit: 256m
    cpus: 0.5
    pids_limit: 100

  proxy:
    <<: *comun
    image: nginxinc/nginx-unprivileged:1.30-alpine
    ports:
      - "8080:8080"
      - "8443:8443"
    volumes:
      - ./proxy/default.conf:/etc/nginx/conf.d/default.conf:ro
      - ./certs/aurora.crt:/etc/nginx/certs/aurora.crt:ro
      - ./certs/aurora.key:/etc/nginx/certs/aurora.key:ro
    networks:
      - publica
    depends_on:
      api:
        condition: service_healthy
    read_only: true
    tmpfs:
      - /tmp
    cap_drop:
      - ALL
    security_opt:
      - no-new-privileges:true
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://127.0.0.1:8080/salud-proxy"]
      interval: 5s
      timeout: 3s
      retries: 5
    mem_limit: 64m
    cpus: 0.5

networks:
  publica:
  datos:
    # Sin salida a internet y sin contacto con la red publica
    internal: true

volumes:
  datos-db:

secrets:
  db_clave:
    file: ./secrets/db_clave.txt
```

El healthcheck del proxy pide `/salud-proxy` por HTTP dentro del contenedor: una ruta que responde el propio Nginx, para comprobar que atiende sin depender de la API ni del certificado. Todo lo demás del puerto 8080 se redirige a HTTPS.

**Ejemplo 3 · Levantar la pila**

```bash
cd ~/labs/docker/aurora/final
docker compose config --quiet && echo "compose.yaml válido"
docker compose up -d --build --wait > /dev/null 2>&1; echo "código: $?"
docker compose ps --format '{{.Service}}\t{{.Status}}\t{{.Ports}}' | sed -E 's/Up [^(]*/Up /; s/\[::\]:[0-9]+->[0-9]+\/tcp, ?//g; s/, $//'
```

```salida
compose.yaml válido
código: 0
api	Up (healthy)	3000/tcp
db	Up (healthy)	5432/tcp
proxy	Up (healthy)	0.0.0.0:8080->8080/tcp, 0.0.0.0:8443->8443/tcp
```

Los tres servicios `healthy`, arrancados en orden (base de datos → API → proxy), y solo el proxy con puertos publicados.

#### Comprueba que funciona

1. Ejecuta `docker compose config` (sin `--quiet`) y busca cómo Compose expandió el ancla `*comun` dentro de cada servicio.
2. Ejecuta `curl --cacert certs/ca.crt https://localhost:8443/productos`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si la API escribe en disco. Ejecuta `docker compose exec api sh -c 'echo x > /app/prueba.txt'`: falla con `Read-only file system`. El contenedor de la API no puede modificarse en marcha, ni por un error ni por un atacante.

**Si no ves eso:** si `up --wait` falla con `dependency failed to start` y la API `unhealthy`, mira `docker compose logs api`: un `password authentication failed` indica que la base de datos se creó antes con otra contraseña en el volumen; bórralo con `docker compose down -v` (pierdes los datos de prueba) y vuelve a levantar.

---

### Tema 3: Verificación automática de la pila · Experto · 45 min

#### Explicación

En producción no se confía en «parece que funciona»: se **comprueba**, con un script que cualquiera puede correr (y que en CI corre en cada despliegue, capítulo 14). La verificación cubre tres frentes:

1. **Funcional:** HTTPS responde con datos que vienen de la base de datos; HTTP redirige a HTTPS.
2. **Seguridad:** la API corre sin `root` y en solo lectura; la contraseña no aparece en `docker inspect`; la base de datos **no** es alcanzable desde la red pública; las cabeceras de seguridad están presentes.
3. **Operación:** los registros usan el controlador `local`; los límites de memoria están aplicados.

Cada comprobación imprime `✔` o `✘`, y el script termina con código 0 solo si todas pasan: una sola falla vuelve rojo el despliegue.

#### Ejemplos

```animacion
dk19-verificar
```

![Captura real: scripts/verificar.sh recorre las comprobaciones funcionales, de seguridad y de operación, todas en verde, y termina con 10 de 10](./figures/m19-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Una función `comprobar` | Cada prueba se escribe en una línea, con su descripción | Un script largo y difícil de leer |
| Contador de fallas y código de salida | El script sirve de puerta en CI | Un problema pasa inadvertido porque el script «terminó» |
| Pruebas de seguridad, no solo funcionales | Una regresión en la segmentación o en los permisos se detecta | La red `datos` se abre por error y nadie lo nota |

Más ejemplos, de a un escalón:

**Ejemplo 1 · El script de verificación**

`final/scripts/verificar.sh`

```bash
#!/bin/bash
# Verifica la pila completa de la Tienda Aurora. Código 0 solo si todo pasa.
cd "$(dirname "$0")/.."
fallas=0; total=0

comprobar() {
  local descripcion="$1"; shift
  total=$((total + 1))
  if "$@" > /dev/null 2>&1; then echo "✔ $descripcion"; else echo "✘ $descripcion"; fallas=$((fallas + 1)); fi
}

echo "— Funcional"
comprobar "HTTPS responde productos desde la base de datos" sh -c 'curl -sf --cacert certs/ca.crt https://localhost:8443/productos | grep -q "Café de origen"'
comprobar "HTTP redirige a HTTPS con 301" sh -c '[ "$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8080/productos)" = 301 ]'
comprobar "/salud confirma la base de datos" sh -c 'curl -sf --cacert certs/ca.crt https://localhost:8443/salud | grep -q "\"db\":\"ok\""'

echo "— Seguridad"
comprobar "la API no corre como root" sh -c '[ "$(docker compose exec -T api id -u)" != 0 ]'
comprobar "la API es de solo lectura" sh -c '! docker compose exec -T api sh -c "echo x > /app/x"'
comprobar "la contraseña no está en docker inspect" sh -c '! docker inspect aurora-final-db-1 aurora-final-api-1 | grep -qF "$(cat secrets/db_clave.txt)"'
comprobar "la base de datos no es alcanzable desde la red publica" sh -c '! docker run --rm --network aurora-final_publica alpine:3.25 nslookup db'
comprobar "cabeceras HSTS y nosniff presentes" sh -c 'curl -sI --cacert certs/ca.crt https://localhost:8443/ | grep -qi strict-transport-security && curl -sI --cacert certs/ca.crt https://localhost:8443/ | grep -qi "x-content-type-options: nosniff"'

echo "— Operación"
comprobar "registros con el controlador local" sh -c '[ "$(docker inspect aurora-final-api-1 --format "{{.HostConfig.LogConfig.Type}}")" = local ]'
comprobar "límite de memoria de la API: 256 MiB" sh -c '[ "$(docker inspect aurora-final-api-1 --format "{{.HostConfig.Memory}}")" = 268435456 ]'

echo "Resultado: $((total - fallas)) de $total"
[ "$fallas" -eq 0 ]
```

**Ejemplo 2 · Ejecutarlo**

```bash
cd ~/labs/docker/aurora/final
chmod +x scripts/verificar.sh
./scripts/verificar.sh; echo "código de salida: $?"
```

```salida
— Funcional
✔ HTTPS responde productos desde la base de datos
✔ HTTP redirige a HTTPS con 301
✔ /salud confirma la base de datos
— Seguridad
✔ la API no corre como root
✔ la API es de solo lectura
✔ la contraseña no está en docker inspect
✔ la base de datos no es alcanzable desde la red publica
✔ cabeceras HSTS y nosniff presentes
— Operación
✔ registros con el controlador local
✔ límite de memoria de la API: 256 MiB
Resultado: 10 de 10
código de salida: 0
```

**Ejemplo 3 · La verificación detecta una regresión**

Simulamos un error de configuración: alguien conecta la base de datos a la red pública «para probar algo», con su nombre de servicio `db` (`--alias db`), como haría Compose si se agregara `publica` a sus redes.

```bash
docker network connect --alias db aurora-final_publica aurora-final-db-1
./scripts/verificar.sh | grep -E '✘|Resultado'; echo "código de salida: ${PIPESTATUS[0]}"
docker network disconnect aurora-final_publica aurora-final-db-1
./scripts/verificar.sh | tail -n 1
```

```salida
✘ la base de datos no es alcanzable desde la red publica
Resultado: 9 de 10
código de salida: 1
Resultado: 10 de 10
```

La verificación lo atrapó al instante y el código de salida 1 frenaría un despliegue en CI. Al deshacer el cambio, vuelve a 10 de 10.

#### Comprueba que funciona

1. Ejecuta la verificación completa y confirma 10 de 10.
2. Agrega una comprobación propia: que `/productos` devuelva exactamente 3 productos (`grep -o '"id"' | wc -l`).
3. **Rompe y comprueba · 2 min:** predice qué comprobación falla si detienes la base de datos. Ejecuta `docker compose stop db` y la verificación: fallan las dos comprobaciones que dependen de la base de datos (la API responde 503), pero la API sigue viva gracias a `pool.on('error')`. Levanta la base con `docker compose start db` y espera a que todo vuelva a `healthy`.

**Si no ves eso:** si la comprobación de `nslookup db` falla en verde cuando debería… revisa que el nombre de la red sea `aurora-final_publica` (`docker network ls`): Compose antepone el nombre del proyecto.

---

### Tema 4: Respaldo, recuperación y cierre del proyecto · Experto · 40 min

#### Explicación

Un servicio en producción sin **respaldo probado** no tiene respaldo. La regla: respaldar con regularidad y **ensayar la recuperación** (un simulacro), porque un respaldo que nunca se restauró puede estar vacío o corrupto.

Para PostgreSQL, el respaldo lógico es **`pg_dump`**: produce un archivo SQL con la estructura y los datos, consistente aunque la base esté recibiendo escrituras. Se ejecuta **dentro** del contenedor de la base de datos (`docker compose exec -T db pg_dump …`) y la salida se guarda en tu máquina; `-T` desactiva la terminal interactiva para que la salida sea limpia. La recuperación es pasar ese archivo a `psql`.

El simulacro de este tema:

1. Respaldar.
2. Provocar un desastre (borrar la tabla de productos).
3. Comprobar que la verificación lo detecta.
4. Restaurar desde el respaldo.
5. Verificar que todo volvió.

En un servidor, el respaldo se programa (`cron` o un temporizador de systemd), se copia **fuera de la máquina** (otro servidor o almacenamiento en la nube) y se conserva por días o semanas.

#### Ejemplos

```animacion
dk19-respaldo
```

![Captura real: pg_dump genera el respaldo, tras borrar la tabla la API responde 503 y la verificación falla, y al restaurar vuelven los tres productos y 10 de 10](./figures/m19-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `pg_dump` dentro del contenedor | Usa la versión exacta de PostgreSQL del servidor | Un cliente de otra versión puede fallar o producir un respaldo incompatible |
| `exec -T` | Salida limpia, sin caracteres de terminal | El archivo de respaldo sale con basura y no se restaura |
| Simulacro de recuperación | Demuestra que el respaldo sirve | Descubrir en pleno desastre que el respaldo está vacío |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Respaldar**

```bash
cd ~/labs/docker/aurora/final
mkdir -p respaldos
docker compose exec -T db pg_dump -U aurora --clean --if-exists tienda > respaldos/tienda.sql
grep -c 'Café de origen\|Chocolate\|Panela' respaldos/tienda.sql
grep -E '^(CREATE TABLE|DROP TABLE)' respaldos/tienda.sql
```

```salida
3
DROP TABLE IF EXISTS public.productos;
CREATE TABLE public.productos (
```

`--clean --if-exists` agrega los `DROP` necesarios para que restaurar sobre una base existente deje exactamente el estado respaldado.

**Ejemplo 2 · El desastre**

```bash
docker compose exec -T db psql -U aurora -d tienda -c 'DROP TABLE productos;'
curl -s --cacert certs/ca.crt https://localhost:8443/productos
./scripts/verificar.sh | grep -E '✘|Resultado'
```

```salida
DROP TABLE
{"estado":"sin base de datos"}
✘ HTTPS responde productos desde la base de datos
Resultado: 9 de 10
```

La API sigue viva y responde un `503` claro; la verificación marca exactamente qué se rompió.

**Ejemplo 3 · Recuperar y verificar**

```bash
docker compose exec -T db psql -q -U aurora -d tienda < respaldos/tienda.sql > /dev/null
curl -s --cacert certs/ca.crt https://localhost:8443/productos
./scripts/verificar.sh | tail -n 1
docker compose down > /dev/null 2>&1
docker volume ls --format '{{.Name}}' | grep aurora-final
```

```salida
[{"id":1,"nombre":"Café de origen","precio":32000},{"id":2,"nombre":"Chocolate 70 %","precio":18500},{"id":3,"nombre":"Panela orgánica","precio":9500}]
Resultado: 10 de 10
aurora-final_datos-db
```

Los tres productos volvieron y la verificación da 10 de 10. Al final, `docker compose down` detiene la pila **conservando** el volumen de datos: la próxima vez que la levantes, los datos siguen ahí. (`down -v` lo borraría.)

#### Comprueba que funciona

1. Repite el simulacro completo y mide cuánto tardas en recuperar: ese es tu **tiempo de recuperación** real.
2. Levanta de nuevo la pila con `docker compose up -d --wait` y confirma que los productos siguen sin haber restaurado nada: el volumen los conservó.
3. **Rompe y comprueba · 2 min:** predice qué pasa si respaldas sin `-T`. Ejecuta `docker compose exec db pg_dump -U aurora tienda | head -c 300 | od -c | head -n 3`: si tu terminal es interactiva, Compose asigna una pseudo terminal y pueden aparecer retornos de carro (`\r`) que no están en el respaldo limpio. Usa siempre `-T` en scripts.

**Si no ves eso:** si la restauración dice `relation "productos" already exists`, el respaldo se hizo sin `--clean --if-exists`; repítelo con esas opciones.

**Cierre del curso.** Con esta pila tienes, funcionando y verificado, lo que una empresa espera de alguien que domina Docker: imágenes pequeñas y seguras, una red segmentada, HTTPS, secretos, límites, registros, verificación automática y un procedimiento de respaldo probado. El paso natural siguiente es llevar estas mismas ideas a un orquestador (**Kubernetes**), donde los servicios, las redes, los secretos y los healthchecks tienen sus propios objetos.

**Para ir más allá:** [Compose en producción](https://docs.docker.com/compose/how-tos/production/) · [pg_dump](https://www.postgresql.org/docs/current/app-pgdump.html) · [Redes internas](https://docs.docker.com/reference/compose-file/networks/#internal) · [Lista de verificación de seguridad de Docker (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Docker_Security_Cheat_Sheet.html)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: dk19-final
pregunta: Para desplegar la Tienda Aurora (varios servicios) de forma reproducible en un host, ¿qué usas?
opciones:
- docker run a mano para cada uno
- [x] Un docker-compose.yml que define todos los servicios, redes y volúmenes
- Copiar archivos por FTP
- Un solo contenedor gigante
pista: Un archivo describe todo el conjunto.
paso: Lanzar cada servicio a mano es frágil y no reproducible.
paso: compose define el sistema completo y lo levanta igual en cualquier host.
```

```practica
id: dk19-prod
pregunta: En producción, un buen contenedor de la Tienda Aurora NO debería...
opciones:
- Tener healthcheck
- [x] Correr como root con el sistema de archivos escribible y secretos en variables a la vista
- Tener límites de memoria
- Atender SIGTERM
pista: Junta varios antipatrones vistos en seguridad.
paso: root, escritura libre y secretos expuestos amplían el daño de una brecha.
paso: Lo correcto es usuario sin privilegios, solo lectura y secretos montados.
```
