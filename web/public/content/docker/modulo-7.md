# Módulo 7: Compose avanzado: salud, secretos, perfiles y `watch`

**Objetivo:** llevar la pila de la Tienda Aurora a nivel profesional: que la API declare su propio estado de salud y se reinicie sola, que la contraseña de la base viaje como **secreto** y no como variable, que las herramientas auxiliares (Adminer, respaldos) solo se enciendan cuando las pides con **perfiles**, y que tus cambios de código lleguen al contenedor solos con **Compose Watch**.

**Vienes de:** [Módulo 6: Compose básico: la API y PostgreSQL con un solo comando](/curso/docker/6).

**Sigues con:** [Módulo 8: Registros: etiquetas, digests y `push`](/curso/docker/8).

Trabajas en `~/labs/docker/aurora/tienda`, la carpeta del capítulo 6. Aquí tienes todos los archivos completos, así que puedes empezar con la carpeta vacía. Cada salida es la que dio Docker Engine 29.10 con Docker Compose v5.8 al ejecutar el ejemplo.

## Aprende construyendo

### Tema 1: El healthcheck de tu propia API y el reinicio automático · Intermedio · 45 min

#### Explicación

En el capítulo 6 la base tenía `healthcheck`, pero la API no. Que el proceso de la API esté corriendo no significa que funcione: puede estar viva pero sin poder hablar con la base. Un **healthcheck** propio responde a la pregunta «¿puedo atender pedidos ahora mismo?».

Se puede declarar en dos lugares:

- **`HEALTHCHECK` en el `Dockerfile`**: viaja con la imagen; cualquiera que la use (Compose, `docker run`, un orquestador) lo hereda.
- **`healthcheck:` en `compose.yaml`**: lo define o lo reemplaza para esa pila.

La forma habitual en una API es una ruta **`/salud`** que comprueba sus dependencias (aquí, `SELECT 1` en la base) y responde 200 si todo va bien o 503 si no. El healthcheck la llama desde **dentro** del contenedor con `wget` (que viene en las imágenes Alpine) y falla si la respuesta no es 2xx.

Ojo con lo que hace Docker con la salud: un contenedor `unhealthy` **no se reinicia solo** con Docker y Compose (los orquestadores como Kubernetes sí reaccionan). Lo que sí reinicia es la política **`restart:`** del capítulo 1, cuando el proceso **termina**. Por eso se combinan: `restart: unless-stopped` para las caídas del proceso, y el estado de salud para que `depends_on` espere y para que tú (o tu monitoreo, capítulo 9) veas el problema.

#### Ejemplos

```animacion
dk07-salud-api
```

![Captura real: con la base detenida, docker compose ps muestra la API como unhealthy y la base Exited; al arrancar la base, la API vuelve a healthy](./figures/m07-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Ruta `/salud` que consulta la base | La salud refleja si la API puede trabajar de verdad | La API aparece sana aunque no tenga base |
| `HEALTHCHECK` en el `Dockerfile` | Cualquiera que use la imagen hereda el chequeo | Cada pila tendría que repetirlo |
| `restart: unless-stopped` | Revive la API si el proceso se cae | Una caída de madrugada deja la tienda fuera hasta que alguien la vea |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La API completa**

Además de `/salud`, la API ahora lee la contraseña de un **archivo** si existe `PGPASSWORD_FILE` (lo usaremos en el tema 2).

`tienda/api/server.mjs`

```js
// API de la Tienda Aurora: PostgreSQL, ruta de salud y contraseña desde archivo (secreto)
import http from 'node:http';
import { readFileSync } from 'node:fs';
import pg from 'pg';

// Si hay PGPASSWORD_FILE (secreto de Compose), la contraseña se lee de ese archivo
const password = process.env.PGPASSWORD_FILE
  ? readFileSync(process.env.PGPASSWORD_FILE, 'utf8').trim()
  : process.env.PGPASSWORD;
const pool = new pg.Pool({ password });
// Sin este manejador, si la base se cae, el error de una conexión inactiva tumba todo el proceso
pool.on('error', (error) => console.error(`Conexión con la base perdida: ${error.message}`));
const PORT = Number(process.env.PORT ?? 3000);
const MENSAJE = process.env.MENSAJE ?? 'Tienda Aurora';

try {
  await pool.query('SELECT 1');
} catch (error) {
  console.error(`No hay base de datos: ${error.message}`);
  process.exit(1);
}
console.log(`Conectada a la base ${process.env.PGDATABASE} en ${process.env.PGHOST}`);

/** Responde un objeto como JSON con el código HTTP indicado. */
function enviar(res, codigo, datos) {
  res.writeHead(codigo, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(datos) + '\n');
}

const server = http.createServer(async (req, res) => {
  // /salud se llama cada pocos segundos: no la registramos para no llenar los logs
  if (req.url !== '/salud') console.log(`${req.method} ${req.url}`);
  try {
    if (req.url === '/') return enviar(res, 200, { tienda: MENSAJE });
    if (req.url === '/salud') {
      await pool.query('SELECT 1');
      return enviar(res, 200, { estado: 'ok' });
    }
    if (req.url === '/productos') {
      const { rows } = await pool.query('SELECT id, nombre, precio FROM productos ORDER BY id');
      return enviar(res, 200, rows);
    }
    enviar(res, 404, { error: 'No existe' });
  } catch (error) {
    // 503: el servicio existe pero ahora mismo no puede atender (la base no responde)
    enviar(res, 503, { error: 'Base de datos no disponible' });
  }
});

server.listen(PORT, '0.0.0.0', () => console.log(`API escuchando en el puerto ${PORT}`));

process.on('SIGTERM', () => {
  console.log('SIGTERM recibido: cerrando');
  server.close(() => pool.end().then(() => process.exit(0)));
});
```

`tienda/api/package.json`

```json
{
  "name": "aurora-api",
  "version": "3.1.0",
  "private": true,
  "type": "module",
  "dependencies": {
    "pg": "8.23.1"
  }
}
```

`tienda/api/Dockerfile`

```dockerfile
FROM node:26-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY server.mjs .
EXPOSE 3000
# La imagen declara su propia salud: wget falla si /salud no responde 2xx
HEALTHCHECK --interval=5s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO /dev/null http://localhost:3000/salud || exit 1
CMD ["node", "server.mjs"]
```

`tienda/api/.dockerignore`

```text
node_modules
.env
```

`tienda/db/init.sql`

```sql
-- Se ejecuta solo la primera vez, con el volumen vacío
CREATE TABLE productos (
  id     SERIAL PRIMARY KEY,
  nombre TEXT    NOT NULL,
  precio INTEGER NOT NULL CHECK (precio > 0)
);

INSERT INTO productos (nombre, precio) VALUES
  ('Café de Huila 500 g', 18900),
  ('Panela orgánica 1 kg', 6500),
  ('Arepas de maíz x10', 9800);
```

`tienda/compose.yaml`

```yaml
# Pila de la Tienda Aurora (capítulo 7, tema 1)
services:
  db:
    image: postgres:18-alpine
    restart: unless-stopped
    environment:
      POSTGRES_DB: tienda
      POSTGRES_PASSWORD: aurora-dev
    volumes:
      - datos-db:/var/lib/postgresql
      - ./db/init.sql:/docker-entrypoint-initdb.d/init.sql:ro
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -h localhost -U postgres -d tienda"]
      interval: 2s
      timeout: 3s
      retries: 15

  api:
    build: ./api
    image: aurora/api:3.1
    restart: unless-stopped            # revive la API si el proceso termina
    environment:
      PGHOST: db
      PGUSER: postgres
      PGPASSWORD: aurora-dev
      PGDATABASE: tienda
    ports:
      - "3000:3000"
    depends_on:
      db:
        condition: service_healthy

volumes:
  datos-db:
```

```bash
cd ~/labs/docker/aurora/tienda
rm -f .env compose.override.yaml
docker compose down -v > /dev/null 2>&1
cd api && docker run --rm -v "$PWD":/app -w /app node:26-alpine npm install --package-lock-only --no-audit --no-fund --update-notifier=false > /dev/null && cd ..
docker compose up -d --build 2>&1 | grep -E 'Healthy|api-1 Started'
sleep 12
docker compose ps --format '{{.Service}} · {{.Status}}'
```

```salida
 Container tienda-db-1 Healthy 
 Container tienda-api-1 Started 
api · Up 13 seconds (healthy)
db · Up 16 seconds (healthy)
```

Borramos el `.env` y el override del capítulo 6 para partir de cero. A los pocos segundos, la API también aparece `(healthy)`: su `HEALTHCHECK` ya llamó a `/salud` y respondió bien.

**Ejemplo 2 · La API se entera cuando la base cae**

```bash
docker compose stop db 2>&1 | grep Stopped
sleep 16
docker compose ps -a --format '{{.Service}} · {{.Status}}'
curl -s -w ' (HTTP %{http_code})\n' http://localhost:3000/salud
docker inspect tienda-api-1 --format 'Fallos seguidos: {{.State.Health.FailingStreak}}'
```

```salida
 Container tienda-db-1 Stopped 
api · Up 30 seconds (unhealthy)
db · Exited (0) 16 seconds ago
{"error":"Base de datos no disponible"}
 (HTTP 503)
Fallos seguidos: 3
```

El proceso de la API sigue `Up` (no se cayó), pero su estado es `unhealthy`: `/salud` responde 503 y el healthcheck ya acumuló varios fallos seguidos. Docker no la reinicia por eso; te lo muestra.

**Ejemplo 3 · Se recupera sola**

```bash
docker compose start db 2>&1 | grep Started
sleep 12
docker compose ps --format '{{.Service}} · {{.Status}}'
curl -s http://localhost:3000/salud
```

```salida
 Container tienda-db-1 Started 
api · Up 42 seconds (healthy)
db · Up 12 seconds (healthy)
{"estado":"ok"}
```

En cuanto la base volvió, `/salud` respondió bien y la API pasó a `healthy` sin que la tocaras: el `Pool` de `pg` abre conexiones nuevas cuando las necesita.

#### Comprueba que funciona

1. Ejecuta `docker inspect tienda-api-1 --format '{{json .Config.Healthcheck}}'` y reconoce el `wget` del `Dockerfile`.
2. Detén la base y mira cómo la API pasa de `healthy` a `unhealthy` con `docker compose ps` cada pocos segundos.
3. **Rompe y comprueba · 2 min:** predice qué hace `restart: unless-stopped` si el proceso de la API muere. Ejecuta `docker compose exec api kill 1` y, dos segundos después, `docker inspect tienda-api-1 --format '{{.RestartCount}}'`. Sale `1`: la API se cayó y Docker la levantó sola. Compáralo con el ejemplo 2, donde estaba viva pero enferma y nadie la reinició.

**Si no ves eso:** si la API se queda en `(health: starting)`, espera a que pase el `start-period` (10 s). Si queda `unhealthy` desde el principio, prueba la ruta a mano: `docker compose exec api wget -qO- http://localhost:3000/salud`.

---

### Tema 2: Secretos en Compose · Intermedio · 40 min

#### Explicación

Hasta ahora la contraseña viajaba en `environment:`. Las variables de entorno son **fáciles de filtrar**: aparecen en `docker inspect`, en `docker compose config`, en los registros de muchos programas cuando fallan, y las hereda cualquier proceso hijo.

Compose ofrece **`secrets`**: cada secreto se monta como un **archivo** en `/run/secrets/NOMBRE` dentro de los contenedores que lo piden, y no aparece en `docker inspect`. Se declaran en dos niveles:

```yaml
secrets:                       # nivel superior: de dónde sale el secreto
  db_password:
    file: ./secretos/db_password.txt
services:
  db:
    secrets: [db_password]     # en el servicio: quién lo recibe
```

Y la aplicación debe leer el **archivo**. Por convención, las imágenes aceptan variables terminadas en **`_FILE`**: la de PostgreSQL entiende `POSTGRES_PASSWORD_FILE=/run/secrets/db_password`, y nuestra API ya entiende `PGPASSWORD_FILE` (tema 1).

El archivo del secreto vive en tu máquina y **no se sube a git**: la carpeta `secretos/` va en `.gitignore`. En producción, ese archivo lo pone tu herramienta de despliegue o un gestor de secretos.

#### Ejemplos

```animacion
dk07-secretos
```

![Captura real: con environment la contraseña aparece en docker inspect; con secrets, inspect no la muestra y el archivo solo existe en /run/secrets dentro del contenedor](./figures/m07-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `secrets:` de nivel superior | Dice de qué archivo sale cada secreto | `service "db" refers to undefined secret db_password` |
| `secrets: [db_password]` en el servicio | Monta el secreto solo donde hace falta | El contenedor no tiene `/run/secrets/db_password` |
| Variable `…_FILE` | La aplicación lee la contraseña del archivo | La aplicación sigue esperando la contraseña en texto plano |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Lo que se ve con `environment`**

```bash
docker inspect tienda-api-1 --format '{{range .Config.Env}}{{println .}}{{end}}' | grep PASSWORD
```

```salida
PGPASSWORD=aurora-dev
```

Cualquiera con acceso a Docker en esa máquina lee la contraseña.

**Ejemplo 2 · La pila con secretos**

`tienda/secretos/db_password.txt`

```text
aurora-secreto-2026
```

`tienda/compose.yaml`

```yaml
# Pila de la Tienda Aurora con la contraseña como secreto
services:
  db:
    image: postgres:18-alpine
    restart: unless-stopped
    environment:
      POSTGRES_DB: tienda
      POSTGRES_PASSWORD_FILE: /run/secrets/db_password   # la imagen lee la contraseña del archivo
    secrets: [db_password]
    volumes:
      - datos-db:/var/lib/postgresql
      - ./db/init.sql:/docker-entrypoint-initdb.d/init.sql:ro
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -h localhost -U postgres -d tienda"]
      interval: 2s
      timeout: 3s
      retries: 15

  api:
    build: ./api
    image: aurora/api:3.1
    restart: unless-stopped
    environment:
      PGHOST: db
      PGUSER: postgres
      PGPASSWORD_FILE: /run/secrets/db_password          # la API también lee el archivo
      PGDATABASE: tienda
    secrets: [db_password]
    ports:
      - "3000:3000"
    depends_on:
      db:
        condition: service_healthy

secrets:
  db_password:
    file: ./secretos/db_password.txt    # este archivo NO se sube a git

volumes:
  datos-db:
```

La contraseña de PostgreSQL se fija **solo la primera vez** (volumen vacío), así que bajamos con `-v` para que la base se cree con la nueva.

```bash
docker compose down -v > /dev/null 2>&1
docker compose up -d 2>&1 | grep -E 'Healthy|api-1 Started'
sleep 1
curl -s http://localhost:3000/productos | head -c 60; echo
docker inspect tienda-api-1 --format '{{range .Config.Env}}{{println .}}{{end}}' | grep PASSWORD
docker compose exec api ls -l /run/secrets
```

```salida
 Container tienda-db-1 Healthy 
 Container tienda-api-1 Started 
[{"id":1,"nombre":"Café de Huila 500 g","precio":18900},{"i
PGPASSWORD_FILE=/run/secrets/db_password
total 4
-rw-r--r--    1 root     root            20 Dec 15 02:53 db_password
```

La API funciona, `inspect` solo muestra **dónde** está el secreto, no su valor, y el archivo existe únicamente dentro del contenedor.

**Ejemplo 3 · Que no termine en git**

`tienda/.gitignore`

```text
# Secretos y valores locales: nunca al repositorio
secretos/
.env
```

```bash
git init -q 2>/dev/null; git add -A && git status --short | grep -E 'secretos|gitignore'
git check-ignore -v secretos/db_password.txt
```

```salida
A  .gitignore
.gitignore:2:secretos/	secretos/db_password.txt
```

`git status` incluye `.gitignore` pero no `secretos/`, y `check-ignore` dice qué regla lo excluye.

#### Comprueba que funciona

1. Levanta la pila con secretos y confirma con `docker compose exec db cat /run/secrets/db_password` que el contenedor de la base sí lo recibe.
2. Ejecuta `docker compose config` y busca la contraseña: no aparece, solo la ruta del archivo.
3. **Rompe y comprueba · 2 min:** predice qué pasa si un servicio no pide el secreto. Quita `secrets: [db_password]` del servicio `api` y ejecuta `docker compose up -d`. La API termina enseguida: `docker compose logs api` muestra `ENOENT: no such file or directory, open '/run/secrets/db_password'`. Los secretos solo se montan donde se piden. Vuelve a ponerlo.

**Si no ves eso:** si la base queda `unhealthy` después de cambiar la contraseña, el volumen viejo conserva la anterior: baja con `docker compose down -v` (borra los datos de prueba) y sube otra vez.

---

### Tema 3: Perfiles y tareas de un solo uso · Intermedio · 35 min

#### Explicación

Una pila real tiene servicios que **no** deben arrancar siempre: un panel para administrar la base, un servicio de correo de prueba, un respaldo. Compose los marca con **`profiles:`**. Un servicio con perfil solo se enciende cuando activas ese perfil:

- `docker compose --profile herramientas up -d`
- o la variable `COMPOSE_PROFILES=herramientas`

Los servicios **sin** `profiles` arrancan siempre.

Para tareas que corren una vez y terminan (respaldos, migraciones, cargas de datos), está **`docker compose run --rm SERVICIO`**: crea un contenedor de ese servicio, ejecuta su comando, muestra la salida y lo borra. Con `run`, el perfil del servicio se activa solo.

Usaremos **Adminer** (`adminer:5`), una página web para ver y editar bases de datos, en el perfil `herramientas`, y un servicio `respaldo` con `pg_dump` en el perfil `tareas`.

#### Ejemplos

```animacion
dk07-perfiles
```

![Captura real: Adminer en http://localhost:8081 mostrando la tabla productos de la base tienda](./figures/m07-tema3-ej1.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `profiles: [herramientas]` | Adminer solo existe cuando lo pides | Un panel de administración queda abierto siempre |
| `docker compose run --rm` | Ejecuta una tarea y borra el contenedor | Se acumulan contenedores de tareas terminadas |
| `--profile` | Enciende los servicios de ese perfil | `up -d` los ignora |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Adminer y el respaldo en perfiles**

Agrega estos dos servicios dentro de `services:` en `compose.yaml` (debajo de `api`):

`tienda/compose.yaml`

```yaml
# Pila de la Tienda Aurora con secretos y perfiles
services:
  db:
    image: postgres:18-alpine
    restart: unless-stopped
    environment:
      POSTGRES_DB: tienda
      POSTGRES_PASSWORD_FILE: /run/secrets/db_password
    secrets: [db_password]
    volumes:
      - datos-db:/var/lib/postgresql
      - ./db/init.sql:/docker-entrypoint-initdb.d/init.sql:ro
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -h localhost -U postgres -d tienda"]
      interval: 2s
      timeout: 3s
      retries: 15

  api:
    build: ./api
    image: aurora/api:3.1
    restart: unless-stopped
    environment:
      PGHOST: db
      PGUSER: postgres
      PGPASSWORD_FILE: /run/secrets/db_password
      PGDATABASE: tienda
    secrets: [db_password]
    ports:
      - "3000:3000"
    depends_on:
      db:
        condition: service_healthy

  adminer:
    image: adminer:5
    profiles: [herramientas]            # solo con --profile herramientas
    # La imagen escucha en [::] (IPv6); 0.0.0.0 funciona también en equipos sin IPv6
    command: ["php", "-S", "0.0.0.0:8080", "-t", "/var/www/html"]
    environment:
      ADMINER_DEFAULT_SERVER: db        # el formulario ya trae el servidor
    ports:
      - "127.0.0.1:8081:8080"           # solo para tu computador
    depends_on:
      db:
        condition: service_healthy

  respaldo:
    image: postgres:18-alpine
    profiles: [tareas]                  # tarea de un solo uso: docker compose run --rm respaldo
    environment:
      PGHOST: db
      PGUSER: postgres
      PGDATABASE: tienda
    secrets: [db_password]
    volumes:
      - ./respaldos:/respaldos
    # $$ escribe un $ literal: lo interpreta el sh del contenedor, no Compose
    entrypoint: ["sh", "-c", "PGPASSWORD=$$(cat /run/secrets/db_password) pg_dump > /respaldos/tienda-$$(date +%F).sql && ls -l /respaldos"]
    depends_on:
      db:
        condition: service_healthy

secrets:
  db_password:
    file: ./secretos/db_password.txt

volumes:
  datos-db:
```

```bash
docker compose up -d 2>&1 | grep -c adminer || true
docker compose ps --format '{{.Service}}'
docker compose --profile herramientas up -d 2>&1 | grep -E 'adminer-1 +Started'
docker compose --profile herramientas ps --format '{{.Service}} · {{.Ports}}'
```

```salida
0
api
db
 Container tienda-adminer-1 Started 
adminer · 127.0.0.1:8081->8080/tcp
api · 0.0.0.0:3000->3000/tcp
db · 5432/tcp
```

Con `up -d` a secas, Adminer ni aparece. Con el perfil, se enciende en `127.0.0.1:8081`. Ábrelo, entra con el sistema PostgreSQL, usuario `postgres`, la contraseña del secreto y la base `tienda`.

**Ejemplo 2 · Una tarea de un solo uso**

```bash
mkdir -p respaldos
docker compose run --rm respaldo 2>/dev/null | grep tienda-
docker compose ps -a --format '{{.Service}}'
grep -c 'COPY public.productos' respaldos/tienda-*.sql
```

```salida
-rw-r--r--    1 root     root          2227 Dec 15 02:53 tienda-2026-12-15.sql
adminer
api
db
1
```

`run --rm` activó el perfil `tareas`, ejecutó `pg_dump`, mostró el archivo creado y borró el contenedor: en `ps -a` no queda rastro del respaldo, solo su archivo.

**Ejemplo 3 · Apagar con perfiles**

`down` sin el perfil no ve los servicios de ese perfil: hay que nombrarlo también al apagar.

```bash
docker compose --profile herramientas stop adminer 2>&1 | grep Stopped
docker compose --profile herramientas rm -f adminer 2>&1 | grep Removed
docker compose ps -a --format '{{.Service}}'
```

```salida
 Container tienda-adminer-1 Stopped 
 Container tienda-adminer-1 Removed 
api
db
```

#### Comprueba que funciona

1. Enciende Adminer con el perfil, abre `http://localhost:8081` y lista los productos.
2. Ejecuta el respaldo dos veces y comprueba que el archivo `respaldos/tienda-FECHA.sql` se reemplaza (uno por día).
3. **Rompe y comprueba · 2 min:** predice qué hace `COMPOSE_PROFILES`. Ejecuta `COMPOSE_PROFILES=herramientas docker compose ps -a --format '{{.Service}}'` con Adminer apagado y luego `COMPOSE_PROFILES=herramientas docker compose up -d`: Adminer se enciende sin escribir `--profile`. Útil para dejarlo activo en el `.env` de tu máquina (`COMPOSE_PROFILES=herramientas`). Apágalo otra vez.

**Si no ves eso:** si Adminer dice que no puede conectarse, revisa que el servidor sea `db` (el nombre del servicio) y que uses la contraseña de `secretos/db_password.txt`.

---

### Tema 4: Compose Watch: el código llega solo al contenedor · Intermedio · 40 min

#### Explicación

Mientras desarrollas, reconstruir la imagen con cada cambio es lento. El capítulo 4 mostró los bind mounts; **Compose Watch** es la alternativa moderna, pensada para Compose: vigila tus archivos y, según la regla, hace una de estas **acciones**:

| Acción | Qué hace | Para qué |
|---|---|---|
| `sync` | Copia el archivo cambiado al contenedor | Código que el programa recarga solo (servidores con recarga en caliente) |
| `sync+restart` | Copia el archivo y reinicia el contenedor | Código de un servidor que no recarga solo, como nuestra API |
| `rebuild` | Reconstruye la imagen y recrea el contenedor | Cambios de dependencias (`package.json`, `package-lock.json`) |
| `restart` | Solo reinicia el contenedor | Archivos de configuración montados |

Las reglas van en **`develop.watch`** del servicio, cada una con `path` (qué vigilar en tu máquina), `action` y, para `sync`, `target` (dónde copiar dentro del contenedor). Se arranca con **`docker compose watch`** (o `docker compose up --watch`), que se queda en primer plano mostrando cada sincronización.

Ventajas frente a un bind mount: funciona igual en Windows, macOS y Linux sin problemas de permisos, solo copia lo que cambia y puede reconstruir cuando hace falta.

#### Ejemplos

```animacion
dk07-watch
```

![Captura real: tras editar server.mjs, el registro de docker compose watch muestra la sincronización y el reinicio, y curl / responde con el mensaje nuevo](./figures/m07-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `action: sync+restart` | Copia el código y reinicia la API | El contenedor sigue con el código viejo |
| `action: rebuild` en `package.json` | Las dependencias nuevas necesitan `npm ci` | Un `sync` copiaría el `package.json` pero no instalaría nada |
| `build:` en el servicio | `rebuild` necesita saber cómo construir | `watch` no puede reconstruir una imagen descargada |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Las reglas de `watch`**

Agrega `develop` al servicio `api` en un override de desarrollo (Compose lo combina solo, capítulo 6):

`tienda/compose.override.yaml`

```yaml
# Solo para desarrollo: el código de la API llega solo al contenedor
services:
  api:
    develop:
      watch:
        # Cambia el código → se copia y se reinicia la API (no recarga sola)
        - path: ./api/server.mjs
          target: /app/server.mjs
          action: sync+restart
        # Cambian las dependencias → hay que reconstruir la imagen
        - path: ./api/package.json
          action: rebuild
```

`&` deja `watch` corriendo en segundo plano en esta misma terminal; `$!` es su número de proceso, que guardamos para detenerlo al final. En tu día a día, déjalo en primer plano en otra terminal.

```bash
docker compose watch > watch.log 2>&1 & pid_watch=$!
sleep 5
curl -s http://localhost:3000/
```

```salida
{"tienda":"Tienda Aurora"}
```

**Ejemplo 2 · Editar y ver el cambio**

```bash
sed -i.bak "s/'Tienda Aurora'/'Tienda Aurora: envío gratis hoy'/" api/server.mjs
sleep 6
curl -s http://localhost:3000/
grep -E 'Syncing|Restarting' watch.log | head -n 2
```

```salida
{"tienda":"Tienda Aurora: envío gratis hoy"}
Syncing service "api" after 1 changes were detected
 Container tienda-api-1 Restarting 
```

Guardaste el archivo y, sin reconstruir nada, la API ya responde con el mensaje nuevo. El registro de `watch` muestra qué copió y que reinició el servicio.

**Ejemplo 3 · Detener `watch`**

```bash
kill $pid_watch
mv api/server.mjs.bak api/server.mjs
docker compose up -d --force-recreate api 2>&1 | grep -E 'api-1 +(Recreated|Started)'
sleep 2
curl -s http://localhost:3000/
```

```salida
 Container tienda-api-1 Recreated 
 Container tienda-api-1 Started 
{"tienda":"Tienda Aurora"}
```

Al detener `watch`, el contenedor sigue corriendo con el último código **copiado**, aunque la imagen no lo tenga. Restauramos el archivo y, como la imagen no cambió, `up -d` a secas no haría nada: `--force-recreate api` crea un contenedor nuevo desde la imagen, y la API vuelve al mensaje original.

#### Comprueba que funciona

1. Arranca `docker compose watch` en otra terminal, cambia el mensaje en `api/server.mjs` y pide `curl -s http://localhost:3000/`.
2. Mira la terminal de `watch` y encuentra la línea de sincronización del archivo.
3. **Rompe y comprueba · 2 min:** predice qué pasa si la regla dice `sync` (sin `restart`). Cambia `action: sync+restart` por `action: sync`, arranca `watch` y edita el mensaje. `curl` sigue mostrando el mensaje viejo: el archivo nuevo ya está dentro (`docker compose exec api grep envío server.mjs` lo encuentra), pero Node cargó el código al arrancar y nadie lo reinició. Vuelve a `sync+restart`.

**Si no ves eso:** si `watch` responde `none of the selected services is configured for watch`, el override no se combinó: revisa que se llame `compose.override.yaml` y esté junto a `compose.yaml`, con `docker compose config | grep -A3 develop`.

**Para ir más allá:** [Healthchecks en Compose](https://docs.docker.com/reference/compose-file/services/#healthcheck) · [Secretos en Compose](https://docs.docker.com/compose/how-tos/use-secrets/) · [Perfiles](https://docs.docker.com/compose/how-tos/profiles/) · [Compose Watch](https://docs.docker.com/compose/how-tos/file-watch/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: dk7-health
pregunta: ¿Para qué sirve un healthcheck en Compose?
opciones:
- Para cifrar el servicio
- [x] Para que Docker sepa si el contenedor está realmente listo/sano, no solo "arrancado"
- Para abrir puertos
- Para reducir la imagen
pista: Arrancado no es lo mismo que listo.
paso: Un proceso puede estar vivo pero aún no listo para recibir tráfico.
paso: El healthcheck comprueba su salud real con un comando periódico.
```

```practica
id: dk7-secrets
pregunta: ¿Por qué usar "secrets" de Compose en vez de poner contraseñas en variables de entorno a la vista?
opciones:
- Porque es más rápido
- [x] Para no exponer el secreto en el inspect ni en el archivo, montándolo de forma más segura
- Porque las variables no funcionan
- Para usar menos memoria
pista: Las variables de entorno se ven fácil con inspect.
paso: Una contraseña en environment queda visible en inspect y logs.
paso: Un secret se monta de forma más controlada, sin exponerse igual.
```
