# Módulo 12: BuildKit: caché, secretos, multiplataforma y `bake`

**Objetivo:** sacarle todo a **BuildKit**, el motor de construcción de Docker: reutilizar la caché de `npm` entre construcciones con montajes de caché, usar un token solo durante la construcción sin que quede en la imagen, construir una misma imagen para Intel/AMD (`amd64`) y para ARM (`arm64`, como los Mac con Apple Silicon y los servidores Graviton), y describir todas tus construcciones en un archivo con `docker buildx bake`.

**Vienes de:** [Módulo 11: Seguridad II: vulnerabilidades, SBOM, Hadolint y firma](/curso/docker/11).

**Sigues con:** [Módulo 13: Imágenes reales: Java/Spring Boot, Angular y Python](/curso/docker/13).

Trabajas en `~/labs/docker/aurora/buildkit`; todos los archivos están completos aquí. Cada salida es la que dio Docker Engine 29.10 con **Buildx 0.39** y **BuildKit 0.35** al ejecutar el ejemplo; los tiempos de tu máquina serán otros.

## Aprende construyendo

### Tema 1: Montajes de caché: `RUN --mount=type=cache` · Intermedio · 40 min

#### Explicación

En el capítulo 3 ordenaste el `Dockerfile` para que `npm ci` saliera de la caché de capas mientras `package.json` no cambiara. Pero cuando **sí** cambia (agregas una dependencia), la capa se rehace **desde cero**: `npm` vuelve a descargar todos los paquetes de internet, aunque 99 de 100 sean los mismos de la vez anterior.

Un **montaje de caché** resuelve eso. Con

```dockerfile
RUN --mount=type=cache,target=/root/.npm npm ci
```

BuildKit monta en `/root/.npm` (donde `npm` guarda lo que descarga) una carpeta que **sobrevive entre construcciones** y que **no entra en la imagen**. La próxima vez, `npm` encuentra ahí los paquetes y solo descarga los nuevos. Lo mismo sirve para `pip` (`/root/.cache/pip`), `apk` (`/var/cache/apk`), Maven (`/root/.m2`) o Gradle (`/root/.gradle`).

Docker Engine 23 o más nuevo (y Docker Desktop) ya trae BuildKit con todas estas funciones. En motores más viejos se activaban poniendo como primera línea del `Dockerfile` **`# syntax=docker/dockerfile:1`**, que descarga de Docker Hub la versión más reciente del lenguaje de Dockerfile; con Docker 29 no hace falta.

Diferencia clave con el capítulo 3: la caché de **capas** se pierde entera cuando cambia el paso; la caché de un **montaje** se conserva y se va completando.

#### Ejemplos

```animacion
dk12-cache-mount
```

![Captura real: al agregar una dependencia, el build sin montaje vuelve a descargar todos los paquetes y el build con montaje reutiliza los que ya tenía](./figures/m12-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `--mount=type=cache` | La carpeta de descargas sobrevive entre construcciones | Cada cambio de dependencias descarga todo otra vez |
| `target=/root/.npm` | Es donde `npm` guarda su caché | El montaje queda en una carpeta que nadie usa |
| BuildKit (Docker 23+) | Es el motor que entiende `--mount` | El constructor antiguo dice que no conoce la opción |

Más ejemplos, de a un escalón:

**Ejemplo 1 · El proyecto y dos Dockerfiles**

`buildkit/package.json`

```json
{
  "name": "aurora-buildkit",
  "version": "1.0.0",
  "private": true,
  "dependencies": {
    "pg": "8.23.1"
  }
}
```

`buildkit/Dockerfile.sin-cache`

```dockerfile
FROM node:26-alpine
WORKDIR /app
COPY package.json package-lock.json ./
# ✘ Sin montaje: si package.json cambia, npm descarga todo desde cero
RUN npm ci --no-audit --no-fund
```

`buildkit/Dockerfile`

```dockerfile
FROM node:26-alpine
WORKDIR /app
COPY package.json package-lock.json ./
# La caché de npm sobrevive entre construcciones y no entra en la imagen
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
```

Generamos el lockfile como en el capítulo 3 y construimos las dos versiones una primera vez.

```bash
mkdir -p ~/labs/docker/aurora/buildkit && cd ~/labs/docker/aurora/buildkit
docker run --rm -v "$PWD":/app -w /app node:26-alpine npm install --package-lock-only --no-audit --no-fund --update-notifier=false > /dev/null
docker build -q -f Dockerfile.sin-cache -t aurora/bk:sin-cache . > /dev/null
docker build -q -t aurora/bk:con-cache . > /dev/null
echo "primera construcción lista"
```

```salida
primera construcción lista
```

**Ejemplo 2 · Agregar una dependencia**

Agregamos `zod` (una librería de validación) y regeneramos el lockfile. `npm ci --loglevel=http` muestra cada descarga como una línea `GET 200`: las contamos.

```bash
python3 -c "import json; p = json.load(open('package.json')); p['dependencies']['zod'] = '4.6.7'; json.dump(p, open('package.json', 'w'), indent=2)"
docker run --rm -v "$PWD":/app -w /app node:26-alpine npm install --package-lock-only --no-audit --no-fund --update-notifier=false > /dev/null
sed -i.bak 's/npm ci --no-audit --no-fund/npm ci --no-audit --no-fund --loglevel=http/' Dockerfile.sin-cache Dockerfile && rm Dockerfile.sin-cache.bak Dockerfile.bak
docker build --progress=plain --no-cache -f Dockerfile.sin-cache -t aurora/bk:sin-cache . 2>&1 | grep -c 'GET 200'
docker build --progress=plain -t aurora/bk:con-cache . 2>&1 | grep -c 'GET 200'
```

```salida
16
1
```

Sin montaje, `npm` descargó todos los paquetes otra vez. Con el montaje, solo lo que faltaba en su caché: la librería nueva (los demás salieron del montaje sin tocar la red). En un proyecto real con cientos de dependencias, eso son minutos por construcción. (`--no-cache` en el primero simula lo que pasa al cambiar `package.json`: la capa se rehace entera.)

**Ejemplo 3 · El montaje no entra en la imagen**

```bash
docker run --rm aurora/bk:con-cache sh -c 'ls /root/.npm 2>&1 | head -n 1'
docker history aurora/bk:con-cache --format '{{.Size}}\t{{.CreatedBy}}' | grep 'npm ci' | cut -c 1-80
```

```salida
ls: /root/.npm: No such file or directory
12.3MB	RUN /bin/sh -c npm ci --no-audit --no-fund -…
```

La caché de `npm` no existe dentro de la imagen: solo vivió durante el `RUN`. La capa pesa lo que pesan los `node_modules`, nada más.

#### Comprueba que funciona

1. Ejecuta el ejemplo 2 y compara cuántas descargas hizo cada versión.
2. Ejecuta `docker buildx du --filter type=exec.cachemount`: cada fila es un montaje de caché, con su tamaño y cuándo se usó por última vez.
3. **Rompe y comprueba · 2 min:** predice qué pasa si te equivocas de carpeta. Cambia el `target` a `/tmp/npm-cache`, agrega a `package.json` un campo `"description": "a"` y construye contando descargas como en el ejemplo 2; cambia la descripción a `"b"` y construye otra vez. Las dos construcciones cuentan 16 descargas: `npm` sigue guardando en `/root/.npm` y el montaje queda en una carpeta que nadie usa. Con `/root/.npm` la segunda cuenta 0. Ojo: `--no-cache` también ignora los montajes de caché (por eso en el ejemplo 2 solo lo usamos en la versión sin montaje). Deja todo como estaba.

**Si no ves eso:** si `docker build` dice `the --mount option requires BuildKit`, estás usando el constructor antiguo: con Docker Desktop o Docker Engine 23+ BuildKit viene activado; en versiones viejas, `DOCKER_BUILDKIT=1 docker build …`.

---

### Tema 2: Secretos al construir: `RUN --mount=type=secret` · Intermedio · 35 min

#### Explicación

A veces la construcción necesita una credencial: un token para un registro privado de `npm`, una clave para descargar un modelo, acceso a un repositorio privado. El error clásico es pasarla con `ARG` (o `ENV`): queda escrita en la **historia de la imagen** (`docker history` la muestra) y cualquiera que descargue la imagen la lee.

BuildKit tiene **montajes de secretos**:

```dockerfile
RUN --mount=type=secret,id=npm_token,env=NPM_TOKEN npm ci
```

El secreto existe **solo durante ese `RUN`** (como variable de entorno `NPM_TOKEN`, o como archivo en `/run/secrets/npm_token` si no pones `env`). No queda en ninguna capa ni en la historia. Al construir se lo pasas con:

```bash
docker build --secret id=npm_token,src=token.txt .     # desde un archivo
docker build --secret id=npm_token,env=NPM_TOKEN .     # desde una variable de tu terminal
```

En el capítulo 14, GitHub Actions pasará así los secretos del repositorio.

#### Ejemplos

```animacion
dk12-secretos
```

![Captura real: docker history muestra el token del ARG en texto plano, mientras la imagen con --mount=type=secret no deja rastro](./figures/m12-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `--mount=type=secret` | El secreto solo existe durante ese `RUN` | Con `ARG`, el token queda en la historia de la imagen |
| `id=` | Une el `Dockerfile` con lo que pasas en `--secret` | BuildKit no sabe qué secreto montar |
| `--secret … src=` o `env=` | Entrega el valor al constructor sin escribirlo en el `Dockerfile` | El token terminaría escrito en un archivo del repositorio |

Más ejemplos, de a un escalón:

**Ejemplo 1 · El error: el token por `ARG`**

`buildkit/Dockerfile.arg`

```dockerfile
FROM alpine:3.25
# ✘ ARG: el valor queda guardado en la historia de la imagen
ARG TOKEN
RUN echo "usando el token para descargar algo privado: ${TOKEN:0:4}…" > /descarga.log
```

```bash
cd ~/labs/docker/aurora/buildkit
docker build -q -f Dockerfile.arg --build-arg TOKEN=tok-aurora-12345 -t aurora/bk:arg . > /dev/null
docker history aurora/bk:arg --no-trunc --format '{{.CreatedBy}}' | grep -o 'TOKEN=[^ ]*'
```

```salida
TOKEN=tok-aurora-12345
TOKEN=tok-aurora-12345
```

El token completo está en la historia. Cualquiera con la imagen lo lee.

**Ejemplo 2 · Con un montaje de secreto**

`buildkit/token.txt`

```text
tok-aurora-12345
```

`buildkit/Dockerfile.secreto`

```dockerfile
FROM alpine:3.25
# El secreto existe solo durante este RUN, como variable TOKEN; no queda en ninguna capa
RUN --mount=type=secret,id=token,env=TOKEN \
    echo "usando el token para descargar algo privado: $(echo "$TOKEN" | cut -c 1-4)…" > /descarga.log
```

```bash
docker build -q -f Dockerfile.secreto --secret id=token,src=token.txt -t aurora/bk:secreto . > /dev/null
docker history aurora/bk:secreto --no-trunc --format '{{.CreatedBy}}' | grep -c 'tok-aurora' || true
docker run --rm aurora/bk:secreto cat /descarga.log
```

```salida
0
usando el token para descargar algo privado: tok-…
```

El `RUN` pudo usar el token (escribió sus primeros cuatro caracteres en el registro), pero la historia no lo contiene: `grep -c` cuenta cero apariciones.

**Ejemplo 3 · El secreto desde una variable de tu terminal**

En integración continua los secretos llegan como variables de entorno, no como archivos.

```bash
export TOKEN_CI=tok-desde-ci-678
docker build -q -f Dockerfile.secreto --secret id=token,env=TOKEN_CI -t aurora/bk:secreto-ci . > /dev/null
docker run --rm aurora/bk:secreto-ci cat /descarga.log
```

```salida
usando el token para descargar algo privado: tok-…
```

#### Comprueba que funciona

1. Ejecuta los ejemplos 1 y 2 y compara qué muestra `docker history` en cada imagen.
2. Agrega `token.txt` a tu `.gitignore` y a tu `.dockerignore`: el secreto nunca debe viajar en el contexto ni en el repositorio.
3. **Rompe y comprueba · 2 min:** predice qué pasa si olvidas pasar el secreto. Construye `Dockerfile.secreto` sin `--secret` y con `--no-cache`. No falla: el montaje queda vacío y el registro dice solo `usando el token para descargar algo privado: …`. (Sin `--no-cache` sale de la caché con el token de antes: el valor del secreto no forma parte de la clave de caché, así que cambiar el token no rehace el paso.) Para que falte ruidosamente, agrega `required=true` al montaje (`--mount=type=secret,id=token,env=TOKEN,required=true`) y construye otra vez sin `--secret`: ahora falla con `secret token: not found`.

**Si no ves eso:** si `env=` no funciona, tu motor es anterior a Docker 23: actualízalo, agrega `# syntax=docker/dockerfile:1` como primera línea del `Dockerfile`, o usa el archivo `/run/secrets/token` en vez de `env=`.

---

### Tema 3: Imágenes multiplataforma: `amd64` y `arm64` · Experto · 45 min

#### Explicación

Un programa compilado para un procesador Intel/AMD (**`linux/amd64`**) no corre en un procesador ARM (**`linux/arm64`**: los Mac con Apple Silicon, las Raspberry Pi, los servidores AWS Graviton) y viceversa. Una **imagen multiplataforma** es una **lista de manifiestos** (*manifest list*): un solo nombre (`aurora/api:3.0`) que apunta a una imagen por arquitectura. Cada máquina, al hacer `pull`, recibe la de su procesador sin hacer nada.

Con **`docker buildx build --platform linux/amd64,linux/arm64`** BuildKit construye las dos. Hay dos formas de lograrlo:

- **Emulación (QEMU):** BuildKit ejecuta los `RUN` de `arm64` en un emulador. Funciona para todo, pero es lento (10 veces o más). Docker Desktop la trae activada.
- **Compilación cruzada:** la etapa que compila corre en **tu** arquitectura (`FROM --platform=$BUILDPLATFORM`) y produce el resultado para la arquitectura de destino (`$TARGETPLATFORM`, `$TARGETARCH`). La etapa final solo copia (sin `RUN`), así que no necesita emular nada. Es rápida y es la técnica de los proyectos profesionales.

BuildKit llena solas estas variables si las declaras con `ARG`: `BUILDPLATFORM` (donde construyes), `TARGETPLATFORM` y `TARGETARCH` (para dónde).

Para guardar una imagen multiplataforma en tu máquina, el motor debe usar el **almacén de imágenes de containerd** (activado por defecto desde Docker Engine 29 y en Docker Desktop reciente). Para repartirla, se sube a un registro.

#### Ejemplos

```animacion
dk12-multiplataforma
```

![Captura real: docker buildx imagetools inspect muestra la lista de manifiestos de aurora/multi:1.0 con una imagen linux/amd64 y otra linux/arm64](./figures/m12-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `--platform linux/amd64,linux/arm64` | Construye una imagen por arquitectura con un solo nombre | En un Mac con Apple Silicon o un servidor ARM: `exec format error` |
| `FROM --platform=$BUILDPLATFORM` | La compilación corre nativa, sin emulación | Cada `RUN` de `arm64` se emula y tarda muchísimo |
| `ARG TARGETARCH` | Dice para qué arquitectura compilar | El binario sale siempre para la arquitectura de tu máquina |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Un Dockerfile con compilación cruzada**

`buildkit/multi/Dockerfile`

```dockerfile
# Etapa de compilación: corre en la arquitectura de TU máquina (sin emulación)
FROM --platform=$BUILDPLATFORM alpine:3.25 AS build
# BuildKit llena estas variables por cada plataforma de destino
ARG BUILDPLATFORM TARGETPLATFORM TARGETARCH
RUN echo "construida en $BUILDPLATFORM para $TARGETPLATFORM ($TARGETARCH)" > /arquitectura.txt

# Etapa final: una por arquitectura de destino; solo copia, no ejecuta nada
FROM alpine:3.25
COPY --from=build /arquitectura.txt /arquitectura.txt
CMD ["cat", "/arquitectura.txt"]
```

```bash
cd ~/labs/docker/aurora/buildkit/multi
docker buildx build --platform linux/amd64,linux/arm64 -t aurora/multi:1.0 . 2>&1 | grep -E 'naming to|exporting manifest list'
docker run --rm aurora/multi:1.0
```

```salida
#11 exporting manifest list sha256:e059d697d937dc77488881594a4320c042be66a64fbceb70ac7155e135fa8715
#11 exporting manifest list sha256:e059d697d937dc77488881594a4320c042be66a64fbceb70ac7155e135fa8715 done
#11 naming to docker.io/aurora/multi:1.0 done
construida en linux/amd64 para linux/amd64 (amd64)
```

Una sola construcción produjo las dos imágenes bajo el mismo nombre. Tu máquina ejecuta la de su propia arquitectura.

**Ejemplo 2 · La lista de manifiestos en un registro**

Subimos la imagen al registro local (capítulo 8) e inspeccionamos lo que quedó publicado.

```bash
docker rm -f aurora-registro > /dev/null 2>&1 || true
docker run -d --name aurora-registro -p 127.0.0.1:5000:5000 registry:3
sleep 2
docker tag aurora/multi:1.0 localhost:5000/aurora/multi:1.0
docker push -q --platform linux/amd64,linux/arm64 localhost:5000/aurora/multi:1.0 2>/dev/null || docker push -q localhost:5000/aurora/multi:1.0
docker buildx imagetools inspect localhost:5000/aurora/multi:1.0 | grep -E 'MediaType|Platform'
```

```salida
0ce05c06065b2331113266c36cddc9e4b8efaace10df2b212bc3d9216c34f1fa
localhost:5000/aurora/multi:1.0
MediaType: application/vnd.oci.image.index.v1+json
  MediaType:   application/vnd.oci.image.manifest.v1+json
  Platform:    linux/amd64
  MediaType:   application/vnd.oci.image.manifest.v1+json
  Platform:    linux/arm64
  MediaType:   application/vnd.oci.image.manifest.v1+json
  Platform:    unknown/unknown
  MediaType:   application/vnd.oci.image.manifest.v1+json
  Platform:    unknown/unknown
```

Un **índice** (`image.index`) con dos manifiestos, uno por plataforma. Un servidor ARM que haga `pull` de este nombre recibe la de `arm64`. (Las entradas `unknown/unknown` son las atestaciones de procedencia que BuildKit adjunta: tema 4.)

**Ejemplo 3 · Ejecutar la otra arquitectura**

`--platform` en `docker run` elige qué variante ejecutar.

```bash
docker run --rm --platform linux/amd64 localhost:5000/aurora/multi:1.0
docker run --rm --platform linux/arm64 localhost:5000/aurora/multi:1.0 2>&1 | tail -n 1
```

```salida
construida en linux/amd64 para linux/amd64 (amd64)
exec /bin/cat: exec format error
```

La variante `amd64` corre. La `arm64`, en una máquina Intel/AMD **sin** emulación, falla con `exec format error`: es exactamente lo que le pasaría a una imagen solo-Intel en un Mac con Apple Silicon. En Docker Desktop, que trae emulación, las dos corren (la emulada, más lenta).

#### Comprueba que funciona

1. Construye la imagen multiplataforma y confirma con `imagetools inspect` las dos plataformas.
2. Mira tu arquitectura con `docker version --format '{{.Server.Arch}}'` y compárala con la línea que imprime `docker run --rm aurora/multi:1.0`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si la etapa final ejecuta algo. Agrega `RUN apk --version` después del `COPY` de la etapa final y construye las dos plataformas. En una máquina sin emulación falla en la etapa `linux/arm64` con `exec /bin/sh: exec format error`; en Docker Desktop funciona, pero emulado. Por eso la etapa final solo copia. Quita la línea.

**Si no ves eso:** si `docker buildx build --platform …` dice `Multi-platform build is not supported for the docker driver`, tu motor no usa el almacén de containerd: en Docker Desktop actívalo en Settings → General → «Use containerd for pulling and storing images».

---

### Tema 4: `docker buildx bake`, caché exportada y atestaciones · Experto · 40 min

#### Explicación

Cuando tu proyecto tiene varias imágenes (la API, el proxy, una herramienta), los comandos `docker build` se vuelven largos y se repiten en scripts y en CI. **`docker buildx bake`** los reemplaza por un archivo declarativo, **`docker-bake.hcl`**, con un bloque `target` por imagen (contexto, `Dockerfile`, etiquetas, plataformas, argumentos) y grupos de targets. `docker buildx bake` construye el grupo `default`, en paralelo cuando puede; `--print` muestra lo que haría sin construir.

Dos funciones más que se usan mucho en CI:

- **Caché exportada:** en una máquina de CI nueva no hay caché local. Con `--cache-to type=local,dest=carpeta` (o `type=registry`, o `type=gha` en GitHub Actions) guardas la caché de BuildKit afuera, y con `--cache-from` la recuperas en la siguiente corrida. `mode=max` guarda la caché de **todas** las etapas, no solo de la final.
- **Atestaciones:** BuildKit puede adjuntar a la imagen su **SBOM** (`--sbom=true`, capítulo 11) y su **procedencia** (`--provenance=true`: de qué código, con qué comando y en qué máquina se construyó). Viajan con la imagen al registro.

#### Ejemplos

```animacion
dk12-bake
```

![Captura real: docker buildx bake --print resuelve los dos targets del grupo default con sus etiquetas, y la construcción con caché importada marca CACHED cada paso](./figures/m12-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `docker-bake.hcl` | Todas las construcciones del proyecto en un archivo | Comandos largos repetidos en scripts y en CI |
| `--cache-to` / `--cache-from` | La caché viaja entre máquinas y corridas de CI | Cada corrida de CI construye todo desde cero |
| `--sbom` / `--provenance` | El SBOM y el origen viajan pegados a la imagen | El inventario queda en un archivo aparte que se pierde |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Un archivo para todas las construcciones**

`buildkit/docker-bake.hcl`

```hcl
# Construcciones de la Tienda Aurora: docker buildx bake construye el grupo "default"
variable "VERSION" {
  default = "1.0"   # se cambia con: VERSION=1.1 docker buildx bake
}

group "default" {
  targets = ["api", "multi"]
}

target "api" {
  context    = "."
  dockerfile = "Dockerfile"
  tags       = ["aurora/bk:${VERSION}"]
}

target "multi" {
  context   = "multi"
  tags      = ["aurora/multi:${VERSION}"]
  platforms = ["linux/amd64", "linux/arm64"]
}
```

`--print` muestra la configuración resuelta en JSON, sin construir; `grep` deja los nombres y las etiquetas.

```bash
cd ~/labs/docker/aurora/buildkit
docker buildx bake --print 2>/dev/null | grep -E '"(api|multi)": \{|aurora/'
VERSION=1.1 docker buildx bake --print 2>/dev/null | grep -E 'aurora/'
```

```salida
    "api": {
        "aurora/bk:1.0"
    "multi": {
        "aurora/multi:1.0"
        "aurora/bk:1.1"
        "aurora/multi:1.1"
```

Con `VERSION=1.1` las etiquetas cambian solas: así el CI pone la versión sin editar el archivo.

**Ejemplo 2 · Construir todo y exportar la caché**

```bash
docker buildx bake --set '*.cache-to=type=local,dest=.cache-buildkit,mode=max' 2>&1 | grep -E 'naming to'
ls .cache-buildkit
docker builder prune -af > /dev/null
docker buildx bake --progress=plain --set '*.cache-from=type=local,src=.cache-buildkit' api 2>&1 | grep -E 'importing cache|CACHED' | head -n 3
```

```salida
#20 naming to docker.io/aurora/multi:1.0 done
#21 naming to docker.io/aurora/bk:1.0 done
blobs
cache.lock
index.json
ingest
ingest-locks
oci-layout
#7 importing cache manifest from local:4364428610758358427
#8 CACHED
#9 CACHED
```

Las dos imágenes se construyeron con un solo comando y la caché quedó en `.cache-buildkit`. Después borramos toda la caché local con `docker builder prune -af` (como una máquina de CI recién creada) y construimos `api` importando esa carpeta: BuildKit no ejecutó nada, cada paso salió `CACHED`. En CI, esa carpeta se guarda entre corridas.

**Ejemplo 3 · Atestaciones: SBOM y procedencia pegados a la imagen**

Construimos la imagen `multi` con SBOM y procedencia, la subimos al registro del tema 3 y miramos lo que BuildKit adjuntó.

```bash
cd ~/labs/docker/aurora/buildkit/multi
docker buildx build --platform linux/amd64 --sbom=true --provenance=mode=max -t localhost:5000/aurora/multi:1.0-atestada --push . 2>&1 | grep -E 'exporting attestation|pushing manifest' | head -n 3
docker buildx imagetools inspect localhost:5000/aurora/multi:1.0-atestada --format '{{json .SBOM.SPDX.spdxVersion}}'
docker buildx imagetools inspect localhost:5000/aurora/multi:1.0-atestada --format '{{json .Provenance.SLSA.buildDefinition.buildType}}'
docker rm -f aurora-registro > /dev/null
```

```salida
#10 exporting attestation manifest sha256:e51158448d422718897ee0a649d4b5f07177d5e8284492e59490270c1a308438
#10 exporting attestation manifest sha256:e51158448d422718897ee0a649d4b5f07177d5e8284492e59490270c1a308438 done
#10 pushing manifest for localhost:5000/aurora/multi:1.0-atestada@sha256:ca11256f226ef7a112691c4702d11b33d80cc164e6a9e8df342ec64732c9f524 0.0s done
"SPDX-2.3"
"https://github.com/moby/buildkit/blob/master/docs/attestations/slsa-definitions.md"
```

El registro tiene, junto a la imagen, su SBOM en SPDX y su procedencia en el formato **SLSA** (un estándar de la industria para describir cómo se construyó un artefacto). Quien descargue la imagen puede auditar ambos.

#### Comprueba que funciona

1. Ejecuta `docker buildx bake --print` y relaciona cada campo del JSON con el archivo `docker-bake.hcl`.
2. Construye solo un target: `docker buildx bake api`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si el grupo nombra un target que no existe. Cambia `targets = ["api", "multi"]` por `["api", "mlti"]` y ejecuta `docker buildx bake --print`. Falla con `failed to find target mlti`. Corrígelo.

**Si no ves eso:** si `--cache-to type=local` dice que el exportador no está soportado con el driver `docker`, tu motor no usa el almacén de containerd; crea un constructor dedicado con `docker buildx create --use --name aurora` y repite.

**Para ir más allá:** [BuildKit](https://docs.docker.com/build/buildkit/) · [Montajes de caché y secretos](https://docs.docker.com/build/building/secrets/) · [Construcción multiplataforma](https://docs.docker.com/build/building/multi-platform/) · [Bake](https://docs.docker.com/build/bake/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: dk12-buildkit
pregunta: BuildKit mejora el build de imágenes porque...
opciones:
- Hace la imagen más grande
- [x] Paraleliza etapas, cachea mejor y permite secretos de build sin filtrarlos a capas
- Elimina el Dockerfile
- Cifra el contenedor
pista: Es el motor de build moderno de Docker.
paso: El builder antiguo era secuencial y filtraba secretos en capas.
paso: BuildKit paraleliza, cachea mejor y maneja secretos de build de forma segura.
```

```practica
id: dk12-multiplataforma
pregunta: ¿Para qué sirve construir una imagen multiplataforma (amd64 y arm64)?
opciones:
- Para que pese menos
- [x] Para que la misma imagen corra tanto en servidores x86 como en equipos ARM (p. ej. Mac M o Orange Pi)
- Para cifrarla
- Para acelerar la red
pista: Distintas CPU necesitan distinto binario.
paso: Un binario amd64 no corre en ARM y viceversa.
paso: Una imagen multiplataforma incluye ambas y cada host usa la suya.
```
