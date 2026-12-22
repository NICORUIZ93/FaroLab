# Módulo 6: Compose básico: la API y PostgreSQL con un solo comando

**Objetivo:** dejar atrás los `docker run` larguísimos y describir toda la pila de la Tienda Aurora (API, base de datos, red y volumen) en un archivo `compose.yaml`; manejarla con `docker compose up`, `ps`, `logs`, `exec` y `down`; arrancar los servicios en el orden correcto con `depends_on` y un `healthcheck`, y configurarla con `.env` y archivos override.

**Vienes de:** [Módulo 5: Redes: bridge, DNS interno y puertos](/curso/docker/5).

**Sigues con:** [Módulo 7: Compose avanzado: salud, secretos, perfiles y `watch`](/curso/docker/7).

Trabajas en `~/labs/docker/aurora/tienda`. Cada salida es la que dio Docker Engine 29.10 con **Docker Compose v5.8** al ejecutar el ejemplo.

## Aprende construyendo

### Tema 1: Tu primer `compose.yaml` · Fundamentos · 45 min

#### Explicación

En los capítulos 4 y 5 armaste la base con un `docker run` de cinco opciones, una red a mano y un volumen a mano. Para levantar la tienda completa tendrías que escribir y recordar media docena de comandos en el orden exacto. **Docker Compose** resuelve eso: describes **qué** quieres en un archivo YAML y Compose se encarga de **cómo** crearlo.

El archivo se llama **`compose.yaml`** y tiene tres secciones principales:

- **`services`**: cada servicio es un contenedor (o varios iguales). Sus claves equivalen a las opciones de `docker run`: `image`, `build` (construir desde una carpeta con `Dockerfile`), `ports` (`-p`), `environment` (`-e`), `volumes` (`-v`), `depends_on`.
- **`volumes`**: los volúmenes nombrados que usan los servicios.
- **`networks`**: redes propias. Si no declaras ninguna, Compose crea **una red por proyecto** (`NOMBRE_default`) y conecta todos los servicios: se encuentran por **el nombre del servicio** (`db`, `api`) gracias al DNS interno del capítulo 5.

El **proyecto** toma el nombre de la carpeta (aquí, `tienda`). Compose antepone ese nombre a todo lo que crea: contenedores `tienda-api-1`, red `tienda_default`, volumen `tienda_datos-db`. Así dos proyectos no chocan.

**YAML en dos líneas:** la sangría (con espacios, nunca tabuladores) define qué está dentro de qué; `clave: valor` es un dato y `- elemento` es un elemento de una lista.

`docker compose up -d` crea todo lo que falte (red, volumen, imágenes, contenedores) y lo arranca en segundo plano. Si lo ejecutas otra vez, solo cambia lo que cambió en el archivo.

#### Ejemplos

```animacion
dk06-compose
```

![Captura real: docker compose up -d --build crea la red tienda_default, el volumen y los contenedores db y api, y curl /productos responde desde PostgreSQL](./figures/m06-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `services:` | Describe cada contenedor con sus opciones | No hay nada que levantar |
| Nombre del servicio (`db`) | Es también su nombre en la red del proyecto | La API no sabría a qué host conectarse |
| `volumes:` de primer nivel | Declara el volumen que usa la base | `service "db" refers to undefined volume datos-db` |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La API ahora lee de PostgreSQL**

La API usa **`pg`**, la librería estándar de PostgreSQL para Node. `pg` lee la conexión de las variables `PGHOST`, `PGUSER`, `PGPASSWORD` y `PGDATABASE`, así que el código no tiene ni una dirección escrita.

`tienda/api/package.json`

```json
{
  "name": "aurora-api",
  "version": "3.0.0",
  "private": true,
  "type": "module",
  "dependencies": {
    "pg": "8.23.1"
  }
}
```

`tienda/api/server.mjs`

```js
// API de la Tienda Aurora con PostgreSQL: los datos viven en la base, no en el código
import http from 'node:http';
import pg from 'pg';

// Pool de conexiones: lee PGHOST, PGUSER, PGPASSWORD y PGDATABASE del entorno
const pool = new pg.Pool();
const PORT = Number(process.env.PORT ?? 3000);

// Al arrancar comprobamos la base: si no responde, salimos con error en vez de quedar a medias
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
  console.log(`${req.method} ${req.url}`);
  try {
    if (req.url === '/salud') {
      await pool.query('SELECT 1'); // sano = la base responde
      return enviar(res, 200, { estado: 'ok' });
    }
    if (req.url === '/productos') {
      const { rows } = await pool.query('SELECT id, nombre, precio FROM productos ORDER BY id');
      return enviar(res, 200, rows);
    }
    enviar(res, 404, { error: 'No existe' });
  } catch (error) {
    console.error(error.message);
    enviar(res, 503, { error: 'Base de datos no disponible' });
  }
});

server.listen(PORT, '0.0.0.0', () => console.log(`API escuchando en el puerto ${PORT}`));

// docker compose stop/down envía SIGTERM: cerramos el servidor y las conexiones a la base
process.on('SIGTERM', () => {
  console.log('SIGTERM recibido: cerrando');
  server.close(() => pool.end().then(() => process.exit(0)));
});
```

`tienda/api/Dockerfile`

```dockerfile
FROM node:26-alpine
ENV NODE_ENV=production
WORKDIR /app
# Dependencias primero (caché, capítulo 3); --omit=dev: solo las de producción
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY server.mjs .
EXPOSE 3000
CMD ["node", "server.mjs"]
```

`tienda/api/.dockerignore`

```text
node_modules
.env
```

`tienda/db/init.sql`

```sql
-- La imagen de PostgreSQL ejecuta los .sql de /docker-entrypoint-initdb.d
-- SOLO la primera vez, cuando el volumen está vacío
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

Genera el lockfile de la API como en el capítulo 3:

```bash
cd ~/labs/docker/aurora/tienda/api
docker run --rm -v "$PWD":/app -w /app node:26-alpine npm install --package-lock-only --no-audit --no-fund --update-notifier=false > /dev/null
ls
```

```salida
Dockerfile
package-lock.json
package.json
server.mjs
```

**Ejemplo 2 · El archivo `compose.yaml`**

`tienda/compose.yaml`

```yaml
# Pila de la Tienda Aurora: el nombre del proyecto sale de la carpeta (tienda)
services:
  db:
    image: postgres:18-alpine
    environment:
      POSTGRES_DB: tienda
      POSTGRES_PASSWORD: aurora-dev   # solo para el laboratorio; en el capítulo 7 será un secreto
    volumes:
      - datos-db:/var/lib/postgresql   # volumen nombrado: los datos sobreviven a down
      - ./db/init.sql:/docker-entrypoint-initdb.d/init.sql:ro   # bind mount: tabla inicial
    healthcheck:                       # tema 3: cuándo la base está lista de verdad
      test: ["CMD-SHELL", "pg_isready -h localhost -U postgres -d tienda"]
      interval: 2s
      timeout: 3s
      retries: 15

  api:
    build: ./api                       # construye con api/Dockerfile
    image: aurora/api:3.0              # nombre de la imagen construida
    environment:
      PGHOST: db                       # el nombre del servicio es su nombre en la red
      PGUSER: postgres
      PGPASSWORD: aurora-dev
      PGDATABASE: tienda
    ports:
      - "3000:3000"
    depends_on:
      db:
        condition: service_healthy     # tema 3: espera a que la base esté sana

volumes:
  datos-db:
```

```bash
cd ~/labs/docker/aurora/tienda
docker compose up -d --build 2>&1 | grep -E 'Network|Volume|Container'
```

```salida
 Volume tienda_datos-db Creating 
 Network tienda_default Creating 
 Volume tienda_datos-db Created 
 Network tienda_default Created 
 Container tienda-db-1 Creating 
 Container tienda-db-1 Created 
 Container tienda-api-1 Creating 
 Container tienda-api-1 Created 
 Container tienda-db-1 Starting 
 Container tienda-db-1 Started 
 Container tienda-db-1 Waiting 
 Container tienda-db-1 Healthy 
 Container tienda-api-1 Starting 
 Container tienda-api-1 Started 
```

`--build` construye la imagen de la API antes de arrancar. En orden: la red del proyecto, el volumen, la base, la espera hasta que la base está **sana** (`Healthy`) y la API. Tu terminal muestra lo mismo con animación; aquí filtramos las líneas con `grep`.

**Ejemplo 3 · Probar la pila**

```bash
docker compose ps --format 'table {{.Service}}\t{{.Status}}\t{{.Ports}}'
curl -s http://localhost:3000/productos
curl -s http://localhost:3000/salud
```

```salida
SERVICE   STATUS                   PORTS
api       Up 1 second              0.0.0.0:3000->3000/tcp
db        Up 4 seconds (healthy)   5432/tcp
[{"id":1,"nombre":"Café de Huila 500 g","precio":18900},{"id":2,"nombre":"Panela orgánica 1 kg","precio":6500},{"id":3,"nombre":"Arepas de maíz x10","precio":9800}]
{"estado":"ok"}
```

Los productos ya no están escritos en el código: salieron de PostgreSQL, que la API encontró con el nombre `db`.

#### Comprueba que funciona

1. Ejecuta `docker compose up -d --build` y abre `http://localhost:3000/productos` en el navegador.
2. Ejecuta `docker network ls` y `docker volume ls`: busca `tienda_default` y `tienda_datos-db`, creados por Compose.
3. **Rompe y comprueba · 2 min:** predice qué pasa con un error de sangría. En `compose.yaml`, quita dos espacios delante de `image: postgres:18-alpine` y ejecuta `docker compose config`. Verás `yaml: line 5: mapping values are not allowed in this context` (el número es la línea del problema) y no se levanta nada. Restaura la sangría.

**Si no ves eso:** si `docker compose` dice `unknown command`, tienes la versión vieja (`docker-compose`, con guion). Actualiza Docker Desktop o instala el paquete `docker-compose-plugin` en Linux.

---

### Tema 2: Los comandos de todos los días · Fundamentos · 35 min

#### Explicación

Todos los comandos de Compose se ejecutan **desde la carpeta del `compose.yaml`** (o con `-f ruta/compose.yaml`) y actúan sobre los servicios del proyecto:

| Comando | Qué hace |
|---|---|
| `docker compose up -d` | Crea y arranca lo que falte; recrea lo que cambió en el archivo |
| `docker compose ps` | Lista los contenedores del proyecto (`-a`: también los detenidos) |
| `docker compose logs -f api` | Registros de un servicio (o de todos), en vivo con `-f` |
| `docker compose exec db psql …` | Ejecuta un comando dentro del contenedor de un servicio |
| `docker compose stop` / `start` | Detiene o arranca sin borrar nada |
| `docker compose restart api` | Reinicia un servicio |
| `docker compose down` | Detiene y **borra** contenedores y red. Los volúmenes **se quedan** |
| `docker compose down -v` | Igual, pero borra también los volúmenes: **se pierde la base** |
| `docker compose config` | Muestra el archivo final, ya validado, con las variables resueltas |

A diferencia de `docker exec`, `docker compose exec` usa el **nombre del servicio** (`db`), no el del contenedor (`tienda-db-1`).

#### Ejemplos

```animacion
dk06-comandos
```

![Captura real: después de docker compose down y up, los productos insertados siguen en la base porque down no borra el volumen](./figures/m06-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `compose exec SERVICIO` | Entra al servicio sin saber el nombre del contenedor | Tendrías que buscar `tienda-db-1` a mano |
| `down` sin `-v` | Limpia contenedores y red, conserva los datos | — |
| `down -v` | Empezar de cero, incluida la base | Si lo usas por costumbre, pierdes los datos |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Registros y `exec`**

```bash
docker compose logs api
docker compose exec db psql -U postgres -d tienda -c "INSERT INTO productos (nombre, precio) VALUES ('Bocadillo veleño', 4200)"
curl -s http://localhost:3000/productos
```

```salida
api-1  | Conectada a la base tienda en db
api-1  | API escuchando en el puerto 3000
api-1  | GET /productos
api-1  | GET /salud
INSERT 0 1
[{"id":1,"nombre":"Café de Huila 500 g","precio":18900},{"id":2,"nombre":"Panela orgánica 1 kg","precio":6500},{"id":3,"nombre":"Arepas de maíz x10","precio":9800},{"id":4,"nombre":"Bocadillo veleño","precio":4200}]
```

Los registros llegan con el nombre del servicio delante (`api-1 |`). Con `exec` agregamos un producto directamente en la base, y la API lo muestra en la siguiente petición.

**Ejemplo 2 · `down` conserva el volumen**

```bash
docker compose down 2>&1 | grep -E 'Container|Network'
docker volume ls --filter name=tienda --format '{{.Name}}'
docker compose up -d 2>&1 | grep -c Started
curl -s http://localhost:3000/productos | grep -o 'Bocadillo veleño'
```

```salida
 Container tienda-api-1 Stopping 
 Container tienda-api-1 Stopped 
 Container tienda-api-1 Removing 
 Container tienda-api-1 Removed 
 Container tienda-db-1 Stopping 
 Container tienda-db-1 Stopped 
 Container tienda-db-1 Removing 
 Container tienda-db-1 Removed 
 Network tienda_default Removing 
 Network tienda_default Removed 
tienda_datos-db
2
Bocadillo veleño
```

`down` borró los contenedores y la red, pero el volumen `tienda_datos-db` siguió ahí; al volver a subir, el bocadillo seguía en la base. (`grep -c` cuenta las líneas: se arrancaron dos contenedores.)

**Ejemplo 3 · `down -v` empieza de cero**

```bash
docker compose down -v 2>&1 | grep -E 'Volume'
docker compose up -d 2>&1 | grep -c Started
curl -s http://localhost:3000/productos | grep -c 'Bocadillo' || true
docker compose exec db psql -U postgres -d tienda -tAc 'SELECT count(*) FROM productos'
```

```salida
 Volume tienda_datos-db Removing 
 Volume tienda_datos-db Removed 
2
0
3
```

Con `-v` se borró el volumen: la base se creó otra vez desde `init.sql` y el bocadillo desapareció (quedan los 3 productos iniciales). `|| true` evita que el `grep` sin resultados se tome como error.

#### Comprueba que funciona

1. Sigue los registros en vivo con `docker compose logs -f api` y, desde otra terminal, recarga `http://localhost:3000/productos`: cada recarga aparece al instante. Sal con Ctrl+C.
2. Ejecuta `docker compose stop` y `docker compose ps -a`: los contenedores siguen existiendo, detenidos.
3. **Rompe y comprueba · 2 min:** predice qué pasa si usas el nombre del contenedor con `compose exec`. Ejecuta `docker compose exec tienda-db-1 psql -U postgres`. Responde `service "tienda-db-1" is not running` (para Compose, ese servicio no existe). Usa `db`.

**Si no ves eso:** si `docker compose` responde `no configuration file provided: not found`, no estás en la carpeta `tienda`: entra con `cd ~/labs/docker/aurora/tienda`.

---

### Tema 3: Orden de arranque: `depends_on` y `healthcheck` · Fundamentos · 40 min

#### Explicación

`depends_on: [db]` solo garantiza que el **contenedor** de la base arranque antes que el de la API. No espera a que PostgreSQL esté **listo para recibir conexiones**, y la primera vez PostgreSQL tarda unos segundos en crear la base. Resultado: la API arranca, intenta conectarse, recibe `ECONNREFUSED` y se cae. Es el error más común de Compose.

La solución tiene dos partes:

1. Un **`healthcheck`** en la base: un comando que Docker ejecuta cada cierto tiempo **dentro** del contenedor. Si termina con código 0, el contenedor está `healthy` (sano); si no, sigue `starting` y, tras varios fallos, `unhealthy`. Opciones: `test` (el comando), `interval` (cada cuánto), `timeout` (cuánto esperar cada intento), `retries` (fallos seguidos antes de declararlo `unhealthy`) y `start_period` (tiempo de gracia al arrancar).
2. **`depends_on` con `condition: service_healthy`** en la API: Compose no arranca la API hasta que la base está `healthy`.

Un detalle de PostgreSQL que rompe muchos healthchecks: la primera vez, la imagen arranca un servidor **temporal** solo por socket local para crear la base, lo apaga y arranca el definitivo. `pg_isready` a secas (por socket) puede decir «listo» durante esa fase temporal. Con **`-h localhost`** la prueba va por TCP, que solo responde en el servidor definitivo.

Otras condiciones: `service_started` (lo mismo que `depends_on` simple) y `service_completed_successfully` (esperar a que un contenedor **termine** bien, útil para migraciones).

#### Ejemplos

```animacion
dk06-healthcheck
```

![Captura real: sin healthcheck la API sale con «No hay base de datos: connect ECONNREFUSED»; con service_healthy espera a que db esté Healthy y arranca bien](./figures/m06-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `healthcheck` en `db` | Docker sabe cuándo PostgreSQL acepta conexiones | Nadie distingue «contenedor encendido» de «base lista» |
| `condition: service_healthy` | La API espera a la base sana | La API arranca antes y sale con `ECONNREFUSED` |
| `pg_isready -h localhost` | Prueba por TCP, solo responde el servidor definitivo | El healthcheck da «sano» durante la inicialización temporal |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Sin healthcheck, la API se cae**

`tienda/compose.sin-espera.yaml`

```yaml
# ✘ depends_on simple: la API arranca apenas EXISTE el contenedor de la base
services:
  db:
    image: postgres:18-alpine
    environment:
      POSTGRES_DB: tienda
      POSTGRES_PASSWORD: aurora-dev
    volumes:
      - datos-sin-espera:/var/lib/postgresql
      - ./db/init.sql:/docker-entrypoint-initdb.d/init.sql:ro
  api:
    image: aurora/api:3.0
    environment:
      PGHOST: db
      PGUSER: postgres
      PGPASSWORD: aurora-dev
      PGDATABASE: tienda
    depends_on:
      - db

volumes:
  datos-sin-espera:
```

`-p sin-espera` le da otro nombre de proyecto, para no tocar la pila de `compose.yaml`.

```bash
docker compose -p sin-espera -f compose.sin-espera.yaml up -d 2>&1 | grep -c Started
sleep 4
docker compose -p sin-espera -f compose.sin-espera.yaml ps -a --format '{{.Service}} · {{.Status}}'
docker compose -p sin-espera -f compose.sin-espera.yaml logs api
docker compose -p sin-espera -f compose.sin-espera.yaml down -v 2>&1 | grep -c Removed
```

```salida
2
api · Exited (1) 5 seconds ago
db · Up 5 seconds
api-1  | No hay base de datos: connect ECONNREFUSED 172.19.0.2:5432
4
```

La API intentó conectarse mientras PostgreSQL todavía creaba la base: `ECONNREFUSED` y `Exited (1)`.

**Ejemplo 2 · Con healthcheck, espera y funciona**

Es el `compose.yaml` del tema 1. Bajamos con `-v` para que la base tenga que inicializarse otra vez, como en el ejemplo 1.

```bash
docker compose down -v 2>&1 | grep -c Removed
docker compose up -d 2>&1 | grep -E 'Healthy|api-1 Started'
docker compose ps --format '{{.Service}} · {{.Status}}'
docker compose logs api
```

```salida
4
 Container tienda-db-1 Healthy 
 Container tienda-api-1 Started 
api · Up 1 second
db · Up 4 seconds (healthy)
api-1  | Conectada a la base tienda en db
api-1  | API escuchando en el puerto 3000
```

Compose esperó a que `db` estuviera `Healthy` y solo entonces arrancó la API, que se conectó a la primera.

**Ejemplo 3 · El estado de salud por dentro**

`docker inspect` guarda los últimos resultados del healthcheck.

```bash
docker inspect tienda-db-1 --format 'Salud: {{.State.Health.Status}} · Fallos seguidos: {{.State.Health.FailingStreak}}'
docker inspect tienda-db-1 --format '{{(index .State.Health.Log 0).Output}}'
```

```salida
Salud: healthy · Fallos seguidos: 0
localhost:5432 - accepting connections
```

El primer registro guardado es la salida de `pg_isready` en uno de los primeros chequeos.

#### Comprueba que funciona

1. Ejecuta el ejemplo 2 y confirma que en `docker compose ps` la base dice `(healthy)`.
2. Repite el ejemplo 1 y compara los registros de la API con los del ejemplo 2.
3. **Rompe y comprueba · 2 min:** predice qué pasa si el healthcheck nunca pasa. En `compose.yaml` agrega `-p 5433` al `test` (`pg_isready -h localhost -p 5433 -U postgres -d tienda`: un puerto donde PostgreSQL no escucha) y ejecuta `docker compose down -v` y `docker compose up -d`. Tras unos 30 segundos (15 intentos cada 2 s), Compose termina con `dependency failed to start: container tienda-db-1 is unhealthy` y la API nunca arranca. Quita el `-p 5433`. (Ojo: `pg_isready` solo comprueba que el servidor acepta conexiones; aunque le des una base que no existe, responde que está listo.)

**Si no ves eso:** si la API arranca bien también en el ejemplo 1, tu máquina inicializó PostgreSQL más rápido de lo que tardó la API en conectarse. Repite el ejemplo: **sin** healthcheck el resultado depende de la suerte; **con** él, nunca.

---

### Tema 4: Variables, `.env` y archivos override · Fundamentos · 40 min

#### Explicación

El `compose.yaml` del tema 1 tiene la contraseña repetida dos veces y escrita a mano. Compose permite **variables** dentro del archivo:

- **`${VARIABLE}`**: se reemplaza por el valor de esa variable.
- **`${VARIABLE:-valor}`**: usa `valor` si la variable no existe o está vacía.
- **`${VARIABLE:?mensaje}`**: si no existe, Compose se detiene con ese mensaje. Para lo obligatorio.

¿De dónde salen los valores? Por orden de prioridad: de tu terminal (`export` o `VAR=valor docker compose up`) y del archivo **`.env`** que está junto al `compose.yaml`, que Compose lee solo. El `.env` **no se sube a git** (va en `.gitignore`): cada persona y cada servidor tiene el suyo. Al repositorio se sube un **`.env.example`** con los nombres y valores de ejemplo.

No confundas: `.env` sirve para **escribir el `compose.yaml`**; `env_file: archivo.env` dentro de un servicio pasa variables **al contenedor**.

**Archivos override.** Si junto a `compose.yaml` existe **`compose.override.yaml`**, Compose lo lee automáticamente y **combina** los dos: las claves del override se suman o reemplazan a las del principal. Se usa para lo que solo aplica en tu máquina (puertos extra, montar el código en vivo). Con **`-f base.yaml -f produccion.yaml`** eliges explícitamente qué archivos combinar. **`docker compose config`** muestra el resultado final: es la herramienta para saber qué se va a ejecutar de verdad.

#### Ejemplos

```animacion
dk06-variables
```

![Captura real: docker compose config muestra la contraseña tomada del .env y el puerto 5432 agregado por compose.override.yaml](./figures/m06-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `${DB_PASSWORD:?…}` | La contraseña sale del entorno y es obligatoria | Contraseña escrita en el archivo que va a git |
| `.env` | Cada máquina tiene sus valores sin tocar el `compose.yaml` | Habría que editar el archivo en cada servidor |
| `compose.override.yaml` | Ajustes locales que se combinan solos | Mezclar cosas de desarrollo con la configuración base |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Variables con valor por defecto y obligatorias**

Cambia en `compose.yaml` las dos contraseñas y el puerto publicado:

`tienda/compose.yaml`

```yaml
# Pila de la Tienda Aurora con variables: los valores salen del .env o de la terminal
services:
  db:
    image: postgres:18-alpine
    environment:
      POSTGRES_DB: tienda
      # :? detiene Compose con este mensaje si la variable no existe
      POSTGRES_PASSWORD: ${DB_PASSWORD:?Falta DB_PASSWORD en el archivo .env}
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
    image: aurora/api:3.0
    environment:
      PGHOST: db
      PGUSER: postgres
      PGPASSWORD: ${DB_PASSWORD:?Falta DB_PASSWORD en el archivo .env}
      PGDATABASE: tienda
    ports:
      # :- usa 3000 si API_PORT no está definida
      - "${API_PORT:-3000}:3000"
    depends_on:
      db:
        condition: service_healthy

volumes:
  datos-db:
```

```bash
docker compose config 2>&1 | head -n 1
```

```salida
error while interpolating services.api.environment.PGPASSWORD: required variable DB_PASSWORD is missing a value: Falta DB_PASSWORD en el archivo .env
```

Sin `.env` ni variable en la terminal, Compose se detiene antes de crear nada y te dice qué falta.

**Ejemplo 2 · El archivo `.env`**

`tienda/.env`

```bash
# Valores de esta máquina: este archivo NO se sube a git
DB_PASSWORD=aurora-dev
API_PORT=3001
```

`tienda/.env.example`

```bash
# Copia este archivo como .env y pon tus valores
DB_PASSWORD=cambia-esta-clave
API_PORT=3000
```

```bash
docker compose config | grep -E 'POSTGRES_PASSWORD|PGPASSWORD|published'
docker compose up -d 2>&1 | grep -E 'api-1 +(Recreated|Started)'
curl -s http://localhost:3001/salud
```

```salida
      PGPASSWORD: aurora-dev
        published: "3001"
      POSTGRES_PASSWORD: aurora-dev
 Container tienda-api-1 Recreated 
 Container tienda-api-1 Started 
{"estado":"ok"}
```

`config` muestra los valores ya reemplazados. Como cambió el puerto, `up -d` **recreó** solo la API, y ahora responde en el 3001.

**Ejemplo 3 · Un override solo para tu máquina**

En desarrollo quieres abrir la base desde tu editor de SQL, pero solo desde tu computador (capítulo 5).

`tienda/compose.override.yaml`

```yaml
# Solo para desarrollo: Compose lo combina con compose.yaml automáticamente
services:
  db:
    ports:
      - "127.0.0.1:5432:5432"   # la base, solo para tu computador
```

```bash
docker compose config | grep -E 'host_ip|published: "5432"'
docker compose -f compose.yaml config --format json | grep -c '"published": "5432"' || true
docker compose up -d 2>&1 | grep -E 'db-1 +(Recreated|Started)'
docker compose port db 5432
```

```salida
        host_ip: 127.0.0.1
        published: "5432"
0
 Container tienda-db-1 Recreated 
 Container tienda-db-1 Started 
127.0.0.1:5432
```

Con el override (combinado solo), la base publica el 5432 en `127.0.0.1`. Pidiendo **solo** `-f compose.yaml`, ese puerto no existe: así es como se excluye lo de desarrollo en un servidor.

#### Comprueba que funciona

1. Crea `.env` con tu contraseña y ejecuta `docker compose config`: debe mostrarla en `POSTGRES_PASSWORD` y `PGPASSWORD`.
2. Cambia `API_PORT` en `.env`, ejecuta `docker compose up -d` y comprueba que solo se recrea la API.
3. **Rompe y comprueba · 2 min:** predice cuál gana entre la terminal y el `.env`. Ejecuta `API_PORT=3005 docker compose config | grep published`. Sale `3005`: la variable de la terminal tiene prioridad sobre el `.env`. Útil para probar algo sin editar archivos.

**Si no ves eso:** si `config` no toma tu `.env`, revisa que esté en la **misma carpeta** que `compose.yaml` y que se llame exactamente `.env` (en Windows, el Explorador puede ocultar que se llama `.env.txt`).

**Para ir más allá:** [Docker Compose](https://docs.docker.com/compose/) · [Referencia del archivo Compose](https://docs.docker.com/reference/compose-file/) · [Variables en Compose](https://docs.docker.com/compose/how-tos/environment-variables/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: dk6-composeup
pregunta: ¿Qué comando levanta todos los servicios definidos en un docker-compose.yml?
texto: docker compose up
texto: docker-compose up
pista: "Up" = arriba.
paso: compose describe varios servicios en un archivo.
paso: docker compose up los arranca todos juntos.
```

```practica
id: dk6-dependson
pregunta: En Compose, ¿qué controla que un servicio arranque después de otro?
texto: depends_on
pista: "Depende de".
paso: Algunos servicios necesitan que otros estén listos (BD antes que la API).
paso: depends_on declara ese orden de arranque.
```
