# Módulo 3: Capas, caché, `.dockerignore` y multi-stage

**Objetivo:** entender de qué está hecha una imagen (capas), ordenar el `Dockerfile` para que la caché te ahorre minutos en cada construcción, dejar fuera del contexto lo que no debe entrar con `.dockerignore` y separar la compilación de la ejecución con builds **multi-stage** para publicar imágenes pequeñas.

**Vienes de:** [Módulo 2: Tu primer Dockerfile desde cero](/curso/docker/2).

**Sigues con:** [Módulo 4: Datos: volúmenes, bind mounts y tmpfs](/curso/docker/4).

Trabajas en `~/labs/docker/aurora`. En este capítulo la API de la Tienda Aurora pasa a **TypeScript** (la carpeta `api-ts/`): ahora hay que instalar dependencias y compilar, que es justo donde las capas y la caché importan. Cada salida es la que dio Docker Engine 29.10 al ejecutar el ejemplo.

## Aprende construyendo

### Tema 1: Las capas de una imagen y `docker history` · Fundamentos · 35 min

#### Explicación

Una imagen no es un solo archivo grande: es una **pila de capas**. Cada instrucción del `Dockerfile` que cambia archivos (`RUN`, `COPY`, `ADD`) produce una capa nueva con **solo las diferencias** frente a la anterior. Las instrucciones que solo cambian configuración (`ENV`, `CMD`, `EXPOSE`, `WORKDIR`, `LABEL`) quedan registradas en el historial pero pesan 0 bytes.

Tres consecuencias prácticas:

1. **Las capas se comparten.** Si diez imágenes parten de `node:26-alpine`, esas capas base se guardan y se descargan **una sola vez**.
2. **Las capas son de solo lectura.** Borrar un archivo en un `RUN` posterior no lo saca de la capa donde se creó: solo agrega una marca de «borrado» encima. **La imagen no se achica.** Para que un archivo temporal no pese, hay que crearlo y borrarlo **en el mismo `RUN`**.
3. **Todo lo que pasa por una capa queda en la imagen**, incluso si después se borra. Si copiaste una clave por error y la borraste en el paso siguiente, sigue dentro, al alcance de cualquiera que descargue la imagen.

`docker history imagen` lista las capas de arriba (la última instrucción) a abajo (la base), con el tamaño de cada una.

#### Ejemplos

```animacion
dk03-capas
```

![Captura real: docker history muestra que la capa del RUN que borra el archivo pesa 4,1 kB, mientras la capa que lo creó sigue pesando 52,4 MB](./figures/m03-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Una capa por instrucción que cambia archivos | Permite reutilizar y compartir pasos | Cada imagen se guardaría y descargaría completa |
| Crear y borrar en el mismo `RUN` | Lo temporal nunca queda guardado en una capa | La imagen arrastra para siempre archivos que ya «borraste» |
| `docker history` | Muestra qué paso pesa cuánto | No sabes por qué tu imagen mide lo que mide |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Borrar en otro `RUN` no achica**

`dd` crea un archivo de 50 MiB lleno de ceros, como un instalador descargado que después ya no se necesita.

`capas/Dockerfile.mal`

```dockerfile
FROM alpine:3.25
# ✘ El archivo de 50 MiB queda guardado en la capa de este RUN...
RUN dd if=/dev/zero of=/instalador.bin bs=1M count=50 2>/dev/null
# ✘ ...y este borrado solo agrega una capa encima que lo oculta
RUN rm /instalador.bin
```

`capas/Dockerfile.bien`

```dockerfile
FROM alpine:3.25
# Crear, usar y borrar en el MISMO RUN: el archivo nunca queda en una capa
RUN dd if=/dev/zero of=/instalador.bin bs=1M count=50 2>/dev/null && rm /instalador.bin
```

`-f` le dice a `docker build` qué archivo usar cuando no se llama `Dockerfile`.

```bash
cd ~/labs/docker/aurora/capas
docker build -q -f Dockerfile.mal -t aurora/capas:mal .
docker build -q -f Dockerfile.bien -t aurora/capas:bien .
docker images aurora/capas --format '{{.Tag}} · {{.Size}}'
```

```salida
sha256:fa7575fd90b4bf260bef76369a372414a4fd823019a1c387a2e115e764a85f3d
sha256:2b4b8f0048611a4e4951fcdbe3f51962a906530dfc21368bd8d589da7574f678
bien · 13MB
mal · 65.5MB
```

Mismo resultado visible (no hay `/instalador.bin` en ninguna de las dos), pero la imagen `mal` carga con los 50 MiB del archivo borrado.

**Ejemplo 2 · Ver las capas**

`--format` deja solo el tamaño y la instrucción que creó cada capa; `cut` recorta las líneas largas.

```bash
docker history aurora/capas:mal --format '{{.Size}}\t{{.CreatedBy}}' | cut -c 1-70
```

```salida
4.1kB	RUN /bin/sh -c rm /instalador.bin # buildkit
52.4MB	RUN /bin/sh -c dd if=/dev/zero of=/instalado…
0B	CMD ["/bin/sh"]
9.12MB	ADD alpine-minirootfs-3.25.0-x86_64.tar.gz /…
```

De arriba abajo: el `rm` pesa apenas **4,1 kB** (solo la marca de borrado), el `dd` pesa **52,4 MB** y lo de abajo es Alpine. La capa del `dd` sigue ahí aunque el archivo ya no se vea.

**Ejemplo 3 · Lo borrado sigue dentro de la imagen**

`docker save` exporta la imagen con todas sus capas en un `.tar`. Buscamos el archivo «borrado» dentro de las capas.

```bash
docker save aurora/capas:mal -o capas-mal.tar
mkdir -p exportada && tar -xf capas-mal.tar -C exportada
for capa in exportada/blobs/sha256/*; do tar -tf "$capa" 2>/dev/null | grep -H --label="$(basename "$capa" | cut -c 1-12)" instalador; done
```

```salida
4d2f7c52e6fb:.wh.instalador.bin
edcefca3ccdf:instalador.bin
```

Hay dos capas que nombran el archivo: la del `dd`, que lo contiene entero, y la del `rm`, que tiene la marca de borrado (`.wh.` = *whiteout*). Cualquiera que descargue la imagen puede sacar el archivo de la primera. Si en vez de ceros fuera una clave, estaría filtrada.

#### Comprueba que funciona

1. Construye las dos variantes y compara sus tamaños con `docker images aurora/capas`: `mal` debe pesar unos 50 MB más que `bien`.
2. Ejecuta `docker history aurora/capas:bien` y comprueba que hay una sola capa tuya y que pesa apenas 4,1 kB: el archivo de 50 MiB nunca quedó guardado.
3. **Rompe y comprueba · 2 min:** predice cuánto pesa la imagen si agregas `RUN rm -rf /bin/busybox` al final de `Dockerfile.bien`. Construye con la etiqueta `rota`: el tamaño **no baja** (las capas de abajo no cambian) y además el contenedor ya no puede ejecutar `sh` ni `ls`, que viven en ese archivo: `docker run --rm aurora/capas:rota ls` responde `exec: "ls": executable file not found in $PATH`. Quita la línea.

**Si no ves eso:** si `tar -tf` no encuentra nada en el ejemplo 3, revisa que `docker save` terminó y que `exportada/blobs/sha256/` tiene archivos: `ls exportada/blobs/sha256 | head`.

---

### Tema 2: La caché de construcción y el orden de las instrucciones · Fundamentos · 45 min

#### Explicación

Al construir, BuildKit revisa cada instrucción en orden. Si la instrucción **y todo lo que usa** es igual que en una construcción anterior, reutiliza la capa guardada (`CACHED`) en vez de ejecutarla. Para `COPY`, «igual» significa que **el contenido** de los archivos copiados no cambió. La regla de oro: **en cuanto un paso cambia, todos los pasos de abajo se vuelven a ejecutar**, aunque ellos no hayan cambiado.

Por eso el orden importa. Una aplicación de Node tiene dos tipos de archivos:

- `package.json` y `package-lock.json`: las dependencias. Cambian poco.
- `src/`: tu código. Cambia en cada commit.

Si haces `COPY . .` y después `npm ci`, cada cambio en tu código invalida el `COPY` y obliga a reinstalar **todas** las dependencias. Si primero copias solo los archivos de dependencias, instalas, y **después** copias el código, un cambio de código reutiliza la instalación de la caché.

Dos herramientas de Node que usaremos:

- **`package-lock.json`**: fija la versión exacta de cada dependencia (y de las dependencias de tus dependencias). Garantiza que la imagen instale lo mismo hoy que dentro de seis meses.
- **`npm ci`**: instala exactamente lo del `package-lock.json`, desde cero, y falla si no coincide con `package.json`. Es el comando correcto para imágenes e integración continua; `npm install` puede cambiar el lockfile.

Para generar el `package-lock.json` no necesitas Node instalado: lo hace un contenedor de `node:26-alpine` que ve tu carpeta con `-v "$PWD":/app` (montar tu carpeta adentro; lo explicamos a fondo en el capítulo 4).

#### Ejemplos

```animacion
dk03-cache
```

![Captura real: con el Dockerfile ordenado, un cambio en src/server.ts deja CACHED la instalación de dependencias y solo recompila](./figures/m03-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `COPY package*.json ./` antes del código | La instalación solo depende de esos dos archivos | Cada cambio de código reinstala todas las dependencias |
| `npm ci` | Instala exactamente lo del lockfile | Versiones distintas entre construcciones |
| `package-lock.json` | Fija cada versión | El `COPY` falla con `"/package-lock.json": not found` y no hay construcción |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La API en TypeScript**

`api-ts/package.json`

```json
{
  "name": "aurora-api",
  "version": "2.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "build": "tsc",
    "start": "node dist/server.js"
  },
  "devDependencies": {
    "@types/node": "26.6.12",
    "typescript": "7.0.2"
  }
}
```

`api-ts/tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "es2024",
    "module": "nodenext",
    "rootDir": "src",
    "outDir": "dist",
    "strict": true,
    "types": ["node"]
  }
}
```

`api-ts/src/server.ts`

```ts
// API de la Tienda Aurora en TypeScript: tsc la compila a dist/server.js
import http from 'node:http';

/** Un producto del catálogo. */
interface Producto {
  id: number;
  nombre: string;
  precio: number;
}

const PORT = Number(process.env.PORT ?? 3000);
const TIENDA = process.env.TIENDA ?? 'Tienda Aurora';

const productos: Producto[] = [
  { id: 1, nombre: 'Café de Huila 500 g', precio: 18900 },
  { id: 2, nombre: 'Panela orgánica 1 kg', precio: 6500 },
  { id: 3, nombre: 'Arepas de maíz x10', precio: 9800 },
];

/** Responde un objeto como JSON con el código HTTP indicado. */
function enviar(res: http.ServerResponse, codigo: number, datos: unknown): void {
  res.writeHead(codigo, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(datos) + '\n');
}

const server = http.createServer((req, res) => {
  console.log(`${req.method} ${req.url}`);
  if (req.url === '/') return enviar(res, 200, { tienda: TIENDA, version: '2.0.0' });
  if (req.url === '/salud') return enviar(res, 200, { estado: 'ok' });
  if (req.url === '/productos') return enviar(res, 200, productos);
  enviar(res, 404, { error: 'No existe' });
});

// 0.0.0.0 para recibir el tráfico del túnel -p (capítulo 2)
server.listen(PORT, '0.0.0.0', () => console.log(`${TIENDA} escuchando en el puerto ${PORT}`));

// Apagado ordenado con docker stop (capítulo 2, tema 4)
process.on('SIGTERM', () => {
  console.log('SIGTERM recibido: cerrando');
  server.close(() => process.exit(0));
});
```

Genera el `package-lock.json` con un contenedor de Node que trabaja sobre tu carpeta (`--package-lock-only` resuelve las versiones sin descargar `node_modules`):

```bash
cd ~/labs/docker/aurora/api-ts
docker run --rm -v "$PWD":/app -w /app node:26-alpine npm install --package-lock-only --no-audit --no-fund --update-notifier=false
ls
```

```salida

up to date in 2s
package-lock.json
package.json
src
tsconfig.json
```

**Ejemplo 2 · El orden equivocado**

`api-ts/Dockerfile.lento`

```dockerfile
FROM node:26-alpine
WORKDIR /app
# ✘ Copia TODO primero: cualquier cambio en src/ invalida este paso y los siguientes
COPY . .
RUN npm ci
RUN npm run build
CMD ["node", "dist/server.js"]
```

Construimos una vez, cambiamos una línea del código y construimos otra vez. El `grep` deja solo las líneas que dicen qué paso se ejecutó y cuál salió de la caché.

```bash
docker build --progress=plain -f Dockerfile.lento -t aurora/api:lento . > /dev/null 2>&1
sed -i.bak 's/Tienda Aurora/Tienda Aurora Bogotá/' src/server.ts
docker build --progress=plain -f Dockerfile.lento -t aurora/api:lento . 2>&1 | grep -E '^#[0-9]+ (\[[0-9]/[0-9]\]|CACHED)'
mv src/server.ts.bak src/server.ts
```

```salida
#4 [1/5] FROM docker.io/library/node:26-alpine@sha256:f89b88364d56f24ba0ebeb0c2bd52211d236f5cd5d18207d3b2dd069ae7a185e
#6 [2/5] WORKDIR /app
#6 CACHED
#7 [3/5] COPY . .
#8 [4/5] RUN npm ci
#9 [5/5] RUN npm run build
```

Cambiamos **una palabra** del código y `npm ci` se ejecutó entero otra vez: el `COPY . .` cambió, y con él todo lo de abajo. (`sed -i.bak` edita el archivo y guarda una copia `.bak`; el `mv` final deja el código como estaba.)

**Ejemplo 3 · El orden correcto**

`api-ts/Dockerfile`

```dockerfile
FROM node:26-alpine
WORKDIR /app
# 1) Solo los archivos de dependencias: cambian poco, así que esta capa casi siempre sale de la caché
COPY package.json package-lock.json ./
# 2) npm ci instala exactamente lo del lockfile
RUN npm ci --no-audit --no-fund
# 3) El código va después: cambiarlo no invalida la instalación de arriba
COPY tsconfig.json ./
COPY src ./src
RUN npm run build
CMD ["node", "dist/server.js"]
```

```bash
docker build --progress=plain -t aurora/api:2.0 . > /dev/null 2>&1
sed -i.bak 's/Tienda Aurora/Tienda Aurora Bogotá/' src/server.ts
docker build --progress=plain -t aurora/api:2.0 . 2>&1 | grep -E '^#[0-9]+ (\[[0-9]/[0-9]\]|CACHED)'
mv src/server.ts.bak src/server.ts
```

```salida
#4 [1/7] FROM docker.io/library/node:26-alpine@sha256:f89b88364d56f24ba0ebeb0c2bd52211d236f5cd5d18207d3b2dd069ae7a185e
#6 [2/7] WORKDIR /app
#6 CACHED
#7 [3/7] COPY package.json package-lock.json ./
#7 CACHED
#8 [4/7] RUN npm ci --no-audit --no-fund
#8 CACHED
#9 [5/7] COPY tsconfig.json ./
#9 CACHED
#10 [6/7] COPY src ./src
#11 [7/7] RUN npm run build
```

Ahora el mismo cambio deja **`CACHED`** la copia de dependencias y el `npm ci`; solo se repiten la copia del código y la compilación. En un proyecto real, con cientos de dependencias, esa es la diferencia entre esperar segundos y esperar minutos en cada construcción.

#### Comprueba que funciona

1. Construye `aurora/api:2.0`, arráncala con `docker run -d --name aurora-api2 -p 3000:3000 aurora/api:2.0` y pide `curl -s http://localhost:3000/`: debe responder `"version":"2.0.0"`. Bórrala con `docker rm -f aurora-api2`.
2. Repite el ejemplo 3 y comprueba que las líneas `[3/7] COPY package.json…` y `[4/7] RUN npm ci` salen seguidas de `CACHED`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si cambias una dependencia. Cambia `"@types/node": "26.6.12"` por `"26.6.11"` en `package.json` y construye **sin** regenerar el lockfile. `npm ci` falla con `` `npm ci` can only install packages when your package.json and package-lock.json … are in sync ``: el lockfile protege la reproducibilidad. Vuelve a `26.6.12`.

**Si no ves eso:** si el ejemplo 1 tarda o falla con un error de red, tu contenedor no tiene internet: revisa la conexión y la configuración de proxy de Docker Desktop (Settings → Resources → Proxies).

---

### Tema 3: El contexto de construcción y `.dockerignore` · Fundamentos · 35 min

#### Explicación

Al ejecutar `docker build .`, lo primero que pasa es que el cliente le **envía la carpeta completa** (el contexto) al constructor. Todo lo que está en el contexto puede terminar en la imagen con un `COPY . .`, y todo lo que está en el contexto cuenta para la caché. Eso trae tres problemas:

- **Lentitud:** si tu carpeta tiene `node_modules` (cientos de MB), cada construcción los envía aunque el `Dockerfile` no los use.
- **Fugas:** un `COPY . .` copia también `.env` con contraseñas, la carpeta `.git` con todo el historial y las llaves que olvidaste ahí.
- **Caché inútil:** si `COPY . .` incluye archivos que cambian siempre (registros, `dist/` local), la caché se invalida sin razón.

**`.dockerignore`** es un archivo en la raíz del contexto, con la misma sintaxis que `.gitignore`: cada línea es un patrón de archivos que **no** se envían al constructor. Lo que ignoras, para el `Dockerfile` simplemente no existe.

Una lista base para Node: `node_modules`, `dist`, `.git`, `.env`, `*.log`, `Dockerfile*` y `.dockerignore`.

#### Ejemplos

```animacion
dk03-dockerignore
```

![Captura real: sin .dockerignore la imagen contiene el .env con la contraseña; con .dockerignore el archivo no existe dentro y el contexto enviado baja de 33 MB a unos bytes](./figures/m03-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `node_modules` en `.dockerignore` | No envía dependencias locales: la imagen instala las suyas | Contexto de decenas de MB en cada build y módulos de otro sistema operativo dentro |
| `.env` en `.dockerignore` | Las contraseñas locales nunca llegan al constructor | `COPY . .` las mete en la imagen |
| `.git` en `.dockerignore` | El historial del repositorio no es parte de la aplicación | Imagen más pesada y con todo tu historial dentro |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Lo que se cuela sin `.dockerignore`**

Simulamos una carpeta de trabajo normal: dependencias instaladas localmente y un `.env` con una contraseña de pruebas.

`api-ts/.env`

```bash
# Contraseña local de pruebas: NUNCA debe terminar en una imagen
DB_PASSWORD=aurora-local-123
```

`api-ts/Dockerfile.todo`

```dockerfile
FROM node:26-alpine
WORKDIR /app
# ✘ Copia todo el contexto, sin filtro
COPY . .
CMD ["node", "dist/server.js"]
```

```bash
cd ~/labs/docker/aurora/api-ts
docker run --rm -v "$PWD":/app -w /app node:26-alpine npm ci --no-audit --no-fund --update-notifier=false > /dev/null
du -sh node_modules
docker build --progress=plain -f Dockerfile.todo -t aurora/api:todo . 2>&1 | grep 'transferring context'
docker run --rm aurora/api:todo cat .env
```

```salida
34M	node_modules
#3 transferring context: 2B done
#5 transferring context: 33.23MB 0.4s done
# Contraseña local de pruebas: NUNCA debe terminar en una imagen
DB_PASSWORD=aurora-local-123
```

El constructor recibió unos 33 MB (casi todo `node_modules`) y la contraseña quedó dentro de la imagen: cualquiera que la descargue la lee con un `cat`.

**Ejemplo 2 · El mismo build con `.dockerignore`**

`api-ts/.dockerignore`

```text
# Dependencias y compilados locales: la imagen genera los suyos
node_modules
dist
# Secretos y datos locales
.env
*.log
# Historial del repositorio y archivos de construcción
.git
Dockerfile*
.dockerignore
```

```bash
docker build --progress=plain -f Dockerfile.todo -t aurora/api:todo . 2>&1 | grep 'transferring context'
docker run --rm aurora/api:todo cat .env
docker run --rm aurora/api:todo ls -a
```

```salida
#3 transferring context: 249B done
#5 transferring context: 160B 0.1s done
cat: can't open '.env': No such file or directory
.
..
package-lock.json
package.json
src
tsconfig.json
```

El contexto bajó a unos pocos bytes y el `.env` ya no existe dentro: para el constructor, esos archivos nunca estuvieron. Solo entraron el código y los archivos de configuración.

**Ejemplo 3 · El build ordenado también se beneficia**

Con `.dockerignore`, el `Dockerfile` bueno del tema 2 construye igual, pero sin enviar `node_modules` locales.

```bash
docker build --progress=plain -t aurora/api:2.0 . 2>&1 | grep 'transferring context'
docker run --rm aurora/api:2.0 ls
```

```salida
#3 transferring context: 249B done
#5 transferring context: 160B done
dist
node_modules
package-lock.json
package.json
src
tsconfig.json
```

Dentro de la imagen, `node_modules` y `dist` son los que generaron `npm ci` y `tsc` **en Linux**, no los de tu computador (que en macOS o Windows pueden traer binarios incompatibles, como el compilador nativo de TypeScript 7).

#### Comprueba que funciona

1. Crea `.dockerignore` y confirma que `docker run --rm aurora/api:todo cat .env` responde `No such file or directory`.
2. Compara la línea `transferring context` antes y después del `.dockerignore`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si ignoras algo que el `Dockerfile` necesita. Agrega `src` al `.dockerignore` y construye `aurora/api:2.0`. Falla en `COPY src ./src` con `"/src": not found`: el directorio no llegó al contexto. Quita esa línea.

**Si no ves eso:** el `.dockerignore` debe estar en la raíz del **contexto** (la carpeta que le pasas a `docker build`, aquí `api-ts/`), no al lado de otro `Dockerfile` ni en tu carpeta personal.

---

### Tema 4: Builds multi-stage: compilar en grande, publicar en pequeño · Intermedio · 45 min

#### Explicación

La imagen `aurora/api:2.0` funciona, pero lleva adentro cosas que en producción no sirven: TypeScript, los tipos de Node, el código fuente `.ts`. Solo hacen falta para **compilar**. Para **ejecutar** basta Node y `dist/`.

Un **build multi-stage** usa varios `FROM` en el mismo `Dockerfile`. Cada `FROM` empieza una **etapa** nueva y limpia; le pones nombre con `AS`:

```dockerfile
FROM node:26-alpine AS build    # etapa 1: herramientas de compilación
FROM node:26-alpine AS runtime  # etapa 2: solo lo necesario para correr
COPY --from=build /app/dist ./dist
```

`COPY --from=build` copia archivos **de otra etapa** en vez del contexto. La imagen final es **solo la última etapa**: todo lo que quedó en `build` (compilador, código fuente, caché de npm) se descarta. Ventajas:

- **Más pequeña:** se descarga y arranca más rápido.
- **Más segura:** menos programas dentro = menos vulnerabilidades y menos herramientas para un atacante.
- **Un solo `Dockerfile`:** no necesitas scripts externos que compilen antes de construir.

Para las dependencias de producción, la etapa final instala solo las `dependencies` con `npm ci --omit=dev`. Nuestra API no tiene ninguna (solo `devDependencies`), así que basta con copiar `dist/` y `package.json`.

`docker build --target build` construye solo hasta una etapa: útil para correr las pruebas en la etapa de compilación.

#### Ejemplos

```animacion
dk03-multistage
```

![Captura real: docker images muestra aurora/api:2.0 de un solo paso frente a aurora/api:2.1 multi-stage, más pequeña, y la API respondiendo igual](./figures/m03-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `FROM … AS build` | Etapa con todo lo necesario para compilar | No tendrías dónde compilar sin ensuciar la imagen final |
| `COPY --from=build` | Trae solo el resultado de la compilación | `Cannot find module '/app/dist/server.js'` al arrancar |
| Última etapa mínima | Es lo único que se publica | Compilador y fuentes viajan a producción |

Más ejemplos, de a un escalón:

**Ejemplo 1 · El Dockerfile multi-stage**

`api-ts/Dockerfile.multi`

```dockerfile
# ---------- Etapa 1: compilar ----------
FROM node:26-alpine AS build
WORKDIR /app
# Dependencias primero (caché, tema 2), incluidas las de desarrollo: TypeScript hace falta aquí
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ---------- Etapa 2: ejecutar ----------
FROM node:26-alpine AS runtime
# Le dice a Node y a las librerías que corren en producción
ENV NODE_ENV=production
WORKDIR /app
# Solo el package.json (type: module) y el JavaScript compilado; nada de TypeScript ni fuentes
COPY package.json ./
COPY --from=build /app/dist ./dist
EXPOSE 3000
CMD ["node", "dist/server.js"]
```

```bash
cd ~/labs/docker/aurora/api-ts
docker build -q -f Dockerfile.multi -t aurora/api:2.1 .
docker images aurora/api --format '{{.Tag}} · {{.Size}}' | grep -E '^2\.[01] '
```

```salida
sha256:1a4d8ef46cc668d5cccb45be1c36938344b0f51f385722b084b9d3658bace3e5
2.1 · 252MB
2.0 · 323MB
```

La versión multi-stage pesa unos 70 MB menos con la misma API adentro (la mayor parte de lo que queda es Node y Alpine, que necesita para correr).

**Ejemplo 2 · Qué quedó adentro de cada una**

```bash
docker run --rm aurora/api:2.0 sh -c 'ls; du -sh node_modules'
docker run --rm aurora/api:2.1 sh -c 'ls; ls node_modules 2>&1'
```

```salida
dist
node_modules
package-lock.json
package.json
src
tsconfig.json
33.5M	node_modules
dist
package.json
ls: node_modules: No such file or directory
```

En la `2.1` no hay `src/`, ni `tsconfig.json`, ni `node_modules`: solo lo que necesita para correr.

**Ejemplo 3 · Prueba en caliente de la imagen final**

```bash
docker run -d --name aurora-api21 -p 3000:3000 aurora/api:2.1
sleep 1
curl -s http://localhost:3000/
curl -s http://localhost:3000/productos
docker stop aurora-api21 >/dev/null
docker logs aurora-api21
docker rm aurora-api21
```

```salida
377daca0f1f28d64cf4ab058e248b5f5bfb18f1727550c0425d3d3f33e2eec61
{"tienda":"Tienda Aurora","version":"2.0.0"}
[{"id":1,"nombre":"Café de Huila 500 g","precio":18900},{"id":2,"nombre":"Panela orgánica 1 kg","precio":6500},{"id":3,"nombre":"Arepas de maíz x10","precio":9800}]
Tienda Aurora escuchando en el puerto 3000
GET /
GET /productos
SIGTERM recibido: cerrando
aurora-api21
```

Misma respuesta y mismo apagado ordenado con SIGTERM, con 70 MB menos.

#### Comprueba que funciona

1. Construye `aurora/api:2.1` y compara su tamaño con `2.0` en `docker images aurora/api`.
2. Arráncala y abre `http://localhost:3000/productos` en el navegador.
3. **Rompe y comprueba · 2 min:** predice qué pasa si la etapa final no copia el compilado. Comenta la línea `COPY --from=build /app/dist ./dist` (pon `#` delante), construye con la etiqueta `rota` y arráncala con `docker run --rm aurora/api:rota`. Termina enseguida con `Error: Cannot find module '/app/dist/server.js'`: la etapa final empieza vacía y solo tiene lo que copias explícitamente. Quita el `#`.

**Si no ves eso:** si `docker build` dice `failed to compute cache key: … "/app/dist": not found`, la etapa `build` no generó `dist/`: revisa que `npm run build` funcione y que `outDir` en `tsconfig.json` sea `dist`.

**Para ir más allá:** [Builds multi-stage](https://docs.docker.com/build/building/multi-stage/) · [Caché de construcción](https://docs.docker.com/build/cache/) · [Contexto y .dockerignore](https://docs.docker.com/build/concepts/context/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: dk3-cache
pregunta: ¿Por qué conviene copiar primero los archivos de dependencias y después el código en un Dockerfile?
opciones:
- Por orden alfabético
- [x] Para aprovechar la caché de capas: si el código cambia pero las dependencias no, no se reinstalan
- Para reducir la seguridad
- Es indiferente
pista: Docker cachea cada capa y reusa las que no cambiaron.
paso: Cada instrucción crea una capa cacheable.
paso: Si las dependencias van antes y no cambian, su capa se reutiliza aunque cambie el código.
```

```practica
id: dk3-multistage
pregunta: ¿Para qué sirve un build multi-stage?
opciones:
- Para correr varios contenedores
- [x] Para compilar en una etapa pesada y copiar solo el resultado a una imagen final pequeña
- Para usar más memoria
- Para cifrar la imagen
pista: Las herramientas de build no viajan a la imagen final.
paso: Compilar necesita JDK/compiladores pesados.
paso: Multi-stage deja esas herramientas en una etapa y copia solo el binario a la imagen final ligera.
```
