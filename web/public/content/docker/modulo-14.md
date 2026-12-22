# Módulo 14: CI/CD con GitHub Actions: probar, escanear y publicar imágenes

**Objetivo:** que cada `git push` construya tu imagen, la pruebe, la escanee y, si todo pasa, la publique sola en **GitHub Container Registry** (`ghcr.io`) con etiquetas automáticas: la rama, el commit y la versión. Es lo que en una empresa se llama **CI/CD**: integración continua (*CI*: cada cambio se construye y se prueba) y entrega continua (*CD*: lo que pasa las pruebas queda listo para desplegar).

**Vienes de:** [Módulo 13: Imágenes reales: Java/Spring Boot, Angular y Python](/curso/docker/13).

**Sigues con:** [Módulo 15: Proxy inverso con Nginx, balanceo de carga y TLS](/curso/docker/15).

Trabajas en `~/labs/docker/aurora/ci`, con una API pequeña que creas aquí mismo. Necesitas `git` y `curl` además de Docker.

**Cómo está verificado este capítulo:** los flujos de GitHub Actions corren en los servidores de GitHub, así que aquí no se muestra la ejecución de GitHub. Lo que sí se ejecutó de verdad: cada archivo de flujo pasó por **actionlint** (el revisor de flujos de GitHub Actions, que conoce las entradas de cada acción) y cada **script** que el flujo llama se ejecutó en local con Docker Engine 29.10. Ese es el método profesional: la lógica vive en scripts que corren igual en tu máquina y en CI.

## Aprende construyendo

### Tema 1: El primer flujo: construir y probar en cada push · Intermedio · 40 min

#### Explicación

**GitHub Actions** ejecuta **flujos de trabajo** (*workflows*): archivos YAML dentro de `.github/workflows/` en tu repositorio. Cada flujo tiene:

- **`on`**: qué lo dispara. `push` (alguien sube commits) y `pull_request` (alguien propone cambios) son los más comunes.
- **`jobs`**: trabajos que corren en una máquina virtual nueva de GitHub (`runs-on: ubuntu-latest`, que ya trae Docker).
- **`steps`**: pasos en orden. Un paso es un comando (`run:`) o una **acción** reutilizable (`uses:`), como `actions/checkout@v7`, que descarga tu código en la máquina.

Si un paso termina con un código distinto de 0, el trabajo falla y GitHub marca el commit con una ✘ roja; una *pull request* con CI en rojo no se debería fusionar.

La buena práctica: la lógica de la prueba vive en un **script de tu repositorio** (`scripts/prueba-humo.sh`), y el flujo solo lo llama. Así lo ejecutas igual en tu máquina antes de subir, y si algo falla en CI, lo reproduces en local en segundos. Una **prueba de humo** (*smoke test*) es la comprobación mínima: la imagen se construye, arranca y responde.

#### Ejemplos

```animacion
dk14-ci
```

![Captura real: scripts/prueba-humo.sh construye aurora/ci, la arranca, consulta /productos y termina con prueba de humo superada; actionlint revisa ci.yml sin errores](./figures/m14-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `on: [push, pull_request]` | Cada cambio propuesto o subido se prueba | Los errores se descubren en producción |
| `actions/checkout@v7` | Pone tu código en la máquina de GitHub | El `docker build` no encuentra el `Dockerfile` |
| `scripts/prueba-humo.sh` | La misma prueba corre en tu máquina y en CI | «En CI falla y en mi máquina no» sin forma de reproducirlo |
| `set -eu` en el script | Cualquier comando que falle detiene la prueba con error | El script sigue y termina en 0 aunque algo falló |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La API y su Dockerfile**

`ci/server.mjs`

```javascript
import http from 'node:http';

const productos = [{ id: 1, nombre: 'Café de origen', precio: 32000 }];

http
  .createServer((req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (req.url === '/salud') return res.end(JSON.stringify({ estado: 'ok' }));
    if (req.url === '/productos') return res.end(JSON.stringify(productos));
    res.statusCode = 404;
    res.end(JSON.stringify({ error: 'no existe' }));
  })
  .listen(3000, () => console.log('aurora-ci escuchando en 3000'));
```

`ci/Dockerfile`

```dockerfile
FROM node:26-alpine
WORKDIR /app
COPY server.mjs .
USER node
EXPOSE 3000
CMD ["node", "server.mjs"]
```

`ci/.dockerignore`

```text
.git
.github
scripts
```

**Ejemplo 2 · La prueba de humo como script**

`ci/scripts/prueba-humo.sh`

```bash
#!/bin/sh
# Construye la imagen, la arranca y comprueba que responde. Código 0 = todo bien.
set -eu
IMAGEN="${1:-aurora/ci:prueba}"

docker build -q -t "$IMAGEN" . > /dev/null
docker rm -f aurora-ci-humo > /dev/null 2>&1 || true
docker run -d --name aurora-ci-humo -p 3999:3000 "$IMAGEN" > /dev/null
# Pase lo que pase, al salir se borra el contenedor de prueba
trap 'docker rm -f aurora-ci-humo > /dev/null' EXIT

# Espera hasta 20 s a que la API responda
for _ in $(seq 20); do curl -sf localhost:3999/salud > /dev/null && break; sleep 1; done

respuesta=$(curl -sf localhost:3999/productos)
echo "respuesta: $respuesta"
echo "$respuesta" | grep -q '"nombre"' || { echo "✘ /productos no devolvió productos"; exit 1; }
echo "✔ prueba de humo superada"
```

Creamos el repositorio Git (los flujos viven en un repositorio) y ejecutamos la prueba en local.

```bash
cd ~/labs/docker/aurora/ci
git init -q -b main
chmod +x scripts/prueba-humo.sh
./scripts/prueba-humo.sh; echo "código de salida: $?"
```

```salida
respuesta: [{"id":1,"nombre":"Café de origen","precio":32000}]
✔ prueba de humo superada
código de salida: 0
```

**Ejemplo 3 · El flujo que la ejecuta en GitHub**

`ci/.github/workflows/ci.yml`

```yaml
name: ci

on:
  push:
    branches: [main]
  pull_request:

jobs:
  prueba:
    runs-on: ubuntu-latest
    steps:
      # Descarga el código del commit que disparó el flujo
      - uses: actions/checkout@v7
      # La misma prueba que corres en tu máquina
      - name: Prueba de humo de la imagen
        run: ./scripts/prueba-humo.sh aurora/ci:${{ github.sha }}
```

actionlint revisa el flujo antes de subirlo: sintaxis, expresiones `${{ }}` y entradas de cada acción. Corre en un contenedor; sin errores no imprime nada.

```bash
docker run --rm -v "$PWD":/repo -w /repo rhysd/actionlint:1.7.12 -color=false; echo "actionlint: código $?"
```

```salida
actionlint: código 0
```

Para usarlo en GitHub: crea un repositorio, súbelo con `git add -A && git commit -m "CI" && git push`, y mira la pestaña **Actions**: verás el trabajo `prueba` con cada paso y su registro.

#### Comprueba que funciona

1. Ejecuta `./scripts/prueba-humo.sh` y confirma que termina con código 0 y sin contenedores sobrantes (`docker ps -a --filter name=aurora-ci-humo`).
2. Ejecuta actionlint y confirma el código 0.
3. **Rompe y comprueba · 2 min:** predice qué pasa si la API cambia su respuesta. En `server.mjs` cambia `nombre:` por `titulo:` y ejecuta la prueba. Imprime `✘ /productos no devolvió productos` y termina con código 1: en GitHub, el commit quedaría en rojo. Vuelve a `nombre:`.

**Si no ves eso:** si el script dice `Permission denied`, te faltó `chmod +x scripts/prueba-humo.sh`; en GitHub el permiso de ejecución se guarda en Git, así que haz el `chmod` antes del commit.

---

### Tema 2: Publicar en GHCR con etiquetas automáticas · Experto · 45 min

#### Explicación

Cuando la prueba pasa en `main`, la imagen se **publica** en un registro (capítulo 8). **GitHub Container Registry** (`ghcr.io/<usuario>/<imagen>`) viene incluido con GitHub y el flujo se autentica con **`GITHUB_TOKEN`**, un token temporal que GitHub crea en cada ejecución: no guardas ninguna contraseña.

Las acciones oficiales de Docker hacen el trabajo:

| Acción | Qué hace |
|---|---|
| `docker/setup-buildx-action@v4` | Prepara BuildKit (capítulo 12) en la máquina de GitHub |
| `docker/login-action@v4` | Inicia sesión en el registro |
| `docker/metadata-action@v6` | Calcula las etiquetas y las *labels* OCI a partir del evento de Git |
| `docker/build-push-action@v7` | Construye y sube la imagen |

`metadata-action` convierte el evento en etiquetas según las reglas que le das. Por ejemplo, `type=ref,event=branch` produce el nombre de la rama (`main`), `type=sha` produce `sha-` más los primeros 7 caracteres del commit (`sha-3f2a9c1`), y `type=ref,event=pr` produce `pr-` más el número de la *pull request*. La etiqueta `sha-…` es la que se usa para desplegar: identifica exactamente qué commit corre en producción.

Dos reglas de seguridad:

- **`permissions:`** limita lo que puede hacer el `GITHUB_TOKEN`: `contents: read` (leer el código) y `packages: write` (publicar en GHCR), nada más.
- En una ***pull request*** no se publica (`push: ${{ github.event_name != 'pull_request' }}`): una propuesta de cambio de un desconocido no debe poder subir imágenes.

#### Ejemplos

```animacion
dk14-publicar
```

![Captura real: la imagen se publica en el registro local con las etiquetas main y sha- del commit, y actionlint detecta una entrada mal escrita de build-push-action](./figures/m14-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `permissions: packages: write` | El token puede publicar en GHCR, y nada más | `denied: permission_denied` al subir, o un token con más poder del necesario |
| `secrets.GITHUB_TOKEN` | Credencial temporal creada por GitHub | Tendrías que guardar una contraseña personal como secreto |
| `type=sha` | Cada imagen apunta a un commit exacto | No sabes qué código corre en producción |
| `push: … != 'pull_request'` | Las propuestas se prueban pero no se publican | Cualquier *pull request* podría subir imágenes |

Más ejemplos, de a un escalón:

**Ejemplo 1 · El flujo de publicación**

`ci/.github/workflows/publicar.yml`

```yaml
name: publicar

on:
  push:
    branches: [main]
  pull_request:

# El token de esta ejecución solo puede leer el código y publicar paquetes
permissions:
  contents: read
  packages: write

jobs:
  imagen:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7

      - name: Prueba de humo
        run: ./scripts/prueba-humo.sh aurora/ci:${{ github.sha }}

      - uses: docker/setup-buildx-action@v4

      - name: Iniciar sesión en GHCR
        if: github.event_name != 'pull_request'
        uses: docker/login-action@v4
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Calcular etiquetas
        id: meta
        uses: docker/metadata-action@v6
        with:
          images: ghcr.io/${{ github.repository_owner }}/aurora-ci
          tags: |
            type=ref,event=branch
            type=ref,event=pr
            type=sha

      - name: Construir y publicar
        uses: docker/build-push-action@v7
        with:
          context: .
          push: ${{ github.event_name != 'pull_request' }}
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
```

```bash
cd ~/labs/docker/aurora/ci
docker run --rm -v "$PWD":/repo -w /repo rhysd/actionlint:1.7.12 -color=false; echo "actionlint: código $?"
```

```salida
actionlint: código 0
```

**Ejemplo 2 · Las mismas etiquetas, practicadas en local**

Hacemos un commit y publicamos en un registro local (capítulo 8) con las mismas dos etiquetas que calcularía `metadata-action` para un `push` a `main`: la rama y `sha-` con 7 caracteres del commit.

```bash
git add -A
git -c user.name="Aurora CI" -c user.email="ci@aurora.test" commit -qm "API con CI"
sha=$(git rev-parse --short=7 HEAD)
docker rm -f aurora-registro > /dev/null 2>&1 || true
docker run -d --name aurora-registro -p 127.0.0.1:5000:5000 registry:3 > /dev/null
sleep 2
for etiqueta in main "sha-$sha"; do docker tag aurora/ci:prueba "localhost:5000/aurora-ci:$etiqueta"; docker push -q "localhost:5000/aurora-ci:$etiqueta" > /dev/null; done
curl -s localhost:5000/v2/aurora-ci/tags/list
```

```salida
{"name":"aurora-ci","tags":["main","sha-a690080"]}
```

Dos etiquetas para la misma imagen: `main` se mueve con cada push; `sha-…` queda fija para siempre.

**Ejemplo 3 · actionlint atrapa una entrada mal escrita**

Un error de tipeo en una entrada de una acción no rompe el YAML: GitHub lo ignoraría con solo una advertencia y la imagen **no se publicaría**. actionlint lo detecta antes de subir.

```bash
sed 's/          push: \$/          pushh: $/' .github/workflows/publicar.yml > /tmp/publicar-roto.yml
mkdir -p /tmp/repo-roto/.github/workflows && cp /tmp/publicar-roto.yml /tmp/repo-roto/.github/workflows/ && git -C /tmp/repo-roto init -q
docker run --rm -v /tmp/repo-roto:/repo -w /repo rhysd/actionlint:1.7.12 -color=false | grep '^\.github' | cut -c 1-95
rm -rf /tmp/repo-roto /tmp/publicar-roto.yml
```

```salida
.github/workflows/publicar-roto.yml:46:11: input "pushh" is not defined in action "docker/build
```

#### Comprueba que funciona

1. Ejecuta los ejemplos 1 y 2 y confirma las dos etiquetas en el registro local.
2. Si tienes cuenta de GitHub, sube el repositorio y, cuando el flujo termine, busca la imagen en **Packages** de tu perfil (`ghcr.io/<tu-usuario>/aurora-ci`).
3. **Rompe y comprueba · 2 min:** predice qué pasa si le quitas al token el permiso de publicar. Borra la línea `packages: write` y vuelve a pasar actionlint: no se queja, porque el YAML es válido. El fallo aparecería en GitHub, en el paso «Construir y publicar», con un error de permisos (`denied`) al subir la imagen. Hay errores que solo detecta la ejecución real: por eso los permisos se escriben siempre de forma explícita. Restaura la línea.

**Si no ves eso:** si la imagen ya está en GHCR pero no la ves en tu repositorio, ábrela en **Packages** y en **Package settings** conéctala al repositorio; para descargarla sin iniciar sesión, cambia su visibilidad a pública.

---

### Tema 3: La puerta de seguridad: escanear en CI y caché entre ejecuciones · Experto · 45 min

#### Explicación

En el capítulo 11 escaneaste imágenes a mano con **Trivy**. En CI se vuelve una **puerta** (*quality gate*): si la imagen tiene vulnerabilidades graves con corrección disponible, el flujo falla **antes** de publicar. `--exit-code 1` hace que Trivy termine en 1 cuando encuentra algo; `--ignore-unfixed` ignora lo que todavía no tiene corrección (no puedes hacer nada al respecto hoy).

En este tema la puerta encuentra algo real: la imagen `node:26-alpine` trae **npm** instalado globalmente, y npm incluye sus propias dependencias (como la librería `tar`) con vulnerabilidades. Tu API no usa npm para correr, así que la solución profesional es **quitarlo de la imagen final**: menos software, menos superficie de ataque.

Para que CI sea rápido, la caché de BuildKit (capítulo 12) se guarda entre ejecuciones con **`cache-from: type=gha` y `cache-to: type=gha,mode=max`**, que usan el almacenamiento de caché de GitHub Actions. Sin eso, cada ejecución empieza desde cero en una máquina nueva.

#### Ejemplos

```animacion
dk14-escaneo
```

![Captura real: la puerta de Trivy encuentra 22 vulnerabilidades HIGH en el npm incluido en node:26-alpine y termina con código 1; tras quitar npm la imagen pasa con código 0](./figures/m14-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `--exit-code 1` | Convierte el escaneo en una puerta que frena el flujo | Trivy informa, pero la imagen vulnerable se publica igual |
| `--ignore-unfixed` | Solo bloquea lo que ya tiene corrección | El flujo queda bloqueado por algo que nadie puede arreglar hoy |
| Quitar npm de la imagen final | La API no lo necesita para correr | Vulnerabilidades de herramientas que nunca usas |
| `cache-from/to: type=gha` | La caché sobrevive entre ejecuciones de CI | Cada ejecución reconstruye todo |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La puerta como script**

`ci/scripts/escanear.sh`

```bash
#!/bin/sh
# Escanea la imagen con Trivy: código 1 si hay vulnerabilidades HIGH o CRITICAL con corrección.
set -eu
IMAGEN="$1"
docker save "$IMAGEN" -o /tmp/imagen-ci.tar
# El volumen aurora-trivy-cache guarda la base de datos de Trivy entre escaneos
docker run --rm -v /tmp/imagen-ci.tar:/imagen.tar:ro -v aurora-trivy-cache:/root/.cache \
  aquasec/trivy:0.77.0 image --quiet --input /imagen.tar \
  --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1
```

```bash
cd ~/labs/docker/aurora/ci
chmod +x scripts/escanear.sh
./scripts/escanear.sh aurora/ci:prueba > /tmp/escaneo.txt 2>&1; echo "código de salida: $?"
grep -E '^Total' /tmp/escaneo.txt
grep -oE '│ [a-z-]+ \(package.json\)' /tmp/escaneo.txt | sort -u
```

```salida
código de salida: 1
Total: 22 (HIGH: 22, CRITICAL: 0)
│ tar (package.json)
```

La puerta se cierra: 22 vulnerabilidades HIGH, todas en la librería `tar` (un `package.json` de Node: es una dependencia del npm incluido en la imagen base, no de tu API).

**Ejemplo 2 · Quitar lo que no se usa**

`ci/Dockerfile`

```dockerfile
FROM node:26-alpine
# La API no usa npm ni corepack para correr: fuera de la imagen final
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
           /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack
WORKDIR /app
COPY server.mjs .
USER node
EXPOSE 3000
CMD ["node", "server.mjs"]
```

```bash
./scripts/prueba-humo.sh > /dev/null && echo "prueba de humo: ok"
./scripts/escanear.sh aurora/ci:prueba > /tmp/escaneo.txt 2>&1; echo "código de salida: $?"
grep -E '^Total|alpine' /tmp/escaneo.txt | cut -c 1-90
```

```salida
prueba de humo: ok
código de salida: 0
│ /imagen.tar (alpine 3.25.0) │ alpine │        0        │    -    │
```

La API sigue funcionando y la puerta se abre: cero vulnerabilidades corregibles.

**Ejemplo 3 · La puerta y la caché en el flujo**

`ci/.github/workflows/publicar.yml`

```yaml
name: publicar

on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read
  packages: write

jobs:
  imagen:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7

      - name: Prueba de humo
        run: ./scripts/prueba-humo.sh aurora/ci:prueba

      # Si hay vulnerabilidades graves corregibles, el flujo se detiene aquí
      - name: Puerta de seguridad (Trivy)
        run: ./scripts/escanear.sh aurora/ci:prueba

      - uses: docker/setup-buildx-action@v4

      - name: Iniciar sesión en GHCR
        if: github.event_name != 'pull_request'
        uses: docker/login-action@v4
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Calcular etiquetas
        id: meta
        uses: docker/metadata-action@v6
        with:
          images: ghcr.io/${{ github.repository_owner }}/aurora-ci
          tags: |
            type=ref,event=branch
            type=ref,event=pr
            type=sha

      - name: Construir y publicar
        uses: docker/build-push-action@v7
        with:
          context: .
          push: ${{ github.event_name != 'pull_request' }}
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
          # La caché de BuildKit se guarda entre ejecuciones de GitHub Actions
          cache-from: type=gha
          cache-to: type=gha,mode=max
```

```bash
docker run --rm -v "$PWD":/repo -w /repo rhysd/actionlint:1.7.12 -color=false; echo "actionlint: código $?"
```

```salida
actionlint: código 0
```

#### Comprueba que funciona

1. Ejecuta los ejemplos 1 y 2 y compara el código de salida de la puerta antes y después de quitar npm.
2. Confirma que sin npm la API sigue respondiendo: `./scripts/prueba-humo.sh`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si quitas `--ignore-unfixed` del script. Bórralo y vuelve a escanear la imagen sin npm. Si alguna vulnerabilidad aún no tiene corrección, la puerta se cierra por algo que hoy no puedes arreglar; si ves código 0, es que hoy no hay ninguna así (cambia cada día). Restaura la opción.

**Si no ves eso:** si los números de vulnerabilidades no coinciden con los de esta página, es normal: la base de datos de Trivy se actualiza a diario. Lo que debe coincidir es el comportamiento: código 1 con npm, código 0 sin él.

---

### Tema 4: Versiones con etiquetas de Git y publicación multiplataforma · Experto · 40 min

#### Explicación

Para publicar una **versión** (1.0.0, 1.1.0…) el estándar es crear una **etiqueta de Git** (`git tag v1.0.0`) y subirla (`git push origin v1.0.0`). El flujo se dispara con `on: push: tags: ['v*']` y `metadata-action` con `type=semver` produce las etiquetas de versión:

- `type=semver,pattern={{version}}` → `1.0.0`
- `type=semver,pattern={{major}}.{{minor}}` → `1.0` (se mueve a la última `1.0.x`)

Además, la versión se publica para **`linux/amd64` y `linux/arm64`** (capítulo 12) con `platforms:` y `docker/setup-qemu-action@v4`, que instala la emulación en la máquina de GitHub.

Dos buenas prácticas finales:

- **`concurrency`**: si subes dos commits seguidos, cancela la ejecución vieja de la misma rama en vez de correr las dos.
- **Revisar los flujos con actionlint antes de subirlos**: un error de nombre en una expresión (`github.ref_nme` en vez de `github.ref_name`) no falla en GitHub; se reemplaza por texto vacío y produce etiquetas o mensajes equivocados.

#### Ejemplos

```animacion
dk14-release
```

![Captura real: tras git tag v1.0.0 la imagen queda en el registro local con las etiquetas 1.0.0 y 1.0, y actionlint detecta github.ref_nme](./figures/m14-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `tags: ['v*']` | Publicar una versión es crear una etiqueta de Git | Las versiones se publican a mano y sin rastro |
| `type=semver` | Etiquetas `1.0.0` y `1.0` sacadas de `v1.0.0` | Hay que escribir las etiquetas a mano en cada versión |
| `platforms` + `setup-qemu-action` | La versión corre en Intel/AMD y en ARM | En un Mac con Apple Silicon o un servidor ARM: `exec format error` |
| `concurrency` | Una sola ejecución por rama a la vez | Ejecuciones viejas siguen gastando minutos y pueden publicar después que las nuevas |

Más ejemplos, de a un escalón:

**Ejemplo 1 · El flujo de versiones**

`ci/.github/workflows/version.yml`

```yaml
name: version

on:
  push:
    tags: ["v*"]

permissions:
  contents: read
  packages: write

# Una ejecución por referencia: la vieja se cancela si llega una nueva
concurrency:
  group: version-${{ github.ref }}
  cancel-in-progress: true

jobs:
  publicar:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7

      - name: Prueba de humo
        run: ./scripts/prueba-humo.sh aurora/ci:prueba

      - name: Puerta de seguridad (Trivy)
        run: ./scripts/escanear.sh aurora/ci:prueba

      # Emulación para construir la variante arm64
      - uses: docker/setup-qemu-action@v4
      - uses: docker/setup-buildx-action@v4

      - uses: docker/login-action@v4
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - id: meta
        uses: docker/metadata-action@v6
        with:
          images: ghcr.io/${{ github.repository_owner }}/aurora-ci
          tags: |
            type=semver,pattern={{version}}
            type=semver,pattern={{major}}.{{minor}}

      - uses: docker/build-push-action@v7
        with:
          context: .
          platforms: linux/amd64,linux/arm64
          push: true
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
          cache-from: type=gha
          cache-to: type=gha,mode=max

      - name: Resumen
        run: echo "Publicada la versión ${{ github.ref_name }}" >> "$GITHUB_STEP_SUMMARY"
```

```bash
cd ~/labs/docker/aurora/ci
docker run --rm -v "$PWD":/repo -w /repo rhysd/actionlint:1.7.12 -color=false; echo "actionlint: código $?"
```

```salida
actionlint: código 0
```

`$GITHUB_STEP_SUMMARY` es un archivo que GitHub muestra como resumen en la página de la ejecución.

**Ejemplo 2 · La versión, practicada en local**

Creamos la etiqueta de Git, sacamos de ella las dos etiquetas de imagen igual que `type=semver`, y publicamos en el registro local del tema 2. En local construimos solo para la arquitectura de tu máquina: la etapa final tiene un `RUN` (el que quita npm), y construirlo para la otra arquitectura necesita emulación (capítulo 12). En GitHub la instala `setup-qemu-action`; Docker Desktop ya la trae, así que ahí también puedes agregar `--platform linux/amd64,linux/arm64`.

```bash
git add -A
git -c user.name="Aurora CI" -c user.email="ci@aurora.test" commit -qm "Puerta de seguridad y versiones"
git tag v1.0.0
version=$(git describe --tags)
version=${version#v}
echo "versión: $version y ${version%.*}"
docker build -q -t "localhost:5000/aurora-ci:$version" -t "localhost:5000/aurora-ci:${version%.*}" . > /dev/null
docker push -q "localhost:5000/aurora-ci:$version" > /dev/null && docker push -q "localhost:5000/aurora-ci:${version%.*}" > /dev/null
curl -s localhost:5000/v2/aurora-ci/tags/list; echo
docker rm -f aurora-registro > /dev/null
```

```salida
versión: 1.0.0 y 1.0
{"name":"aurora-ci","tags":["1.0","1.0.0","main","sha-04ace63"]}
```

`${version%.*}` quita la última parte (`1.0.0` → `1.0`). En el registro quedan cuatro etiquetas: las de rama y commit del tema 2 y las dos de versión.

**Ejemplo 3 · actionlint atrapa una expresión mal escrita**

```bash
mkdir -p /tmp/repo-roto/.github/workflows && git -C /tmp/repo-roto init -q
sed 's/github.ref_name/github.ref_nme/' .github/workflows/version.yml > /tmp/repo-roto/.github/workflows/version.yml
docker run --rm -v /tmp/repo-roto:/repo -w /repo rhysd/actionlint:1.7.12 -color=false | grep '^\.github' | cut -c 1-70
rm -rf /tmp/repo-roto
```

```salida
.github/workflows/version.yml:57:46: property "ref_nme" is not defined
```

#### Comprueba que funciona

1. Ejecuta los ejemplos 1 y 2 y confirma en el registro local las etiquetas `1.0.0` y `1.0`.
2. Crea `v1.0.1` (con un cambio y un commit) y repite el ejemplo 2: `1.0` ahora apunta a la `1.0.1`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si la etiqueta de Git no sigue el formato de versión. Crea `git tag version-final` y ejecuta `git tag --list 'v*'`: solo aparece `v1.0.0`. Ese mismo patrón `v*` es el de `on: push: tags`, así que subir `version-final` no dispararía el flujo; y aunque lo hiciera, `type=semver` no produciría etiquetas, porque no es una versión semántica. Bórrala con `git tag -d version-final`.

**Si no ves eso:** si `git describe --tags` responde `v1.0.0-1-g3f2a9c1`, hiciste un commit después de la etiqueta: la etiqueta de versión debe apuntar exactamente al commit que publicas.

**Para ir más allá:** [GitHub Actions](https://docs.github.com/actions) · [Publicar imágenes con Actions](https://docs.docker.com/build/ci/github-actions/) · [metadata-action](https://github.com/docker/metadata-action) · [actionlint](https://github.com/rhysd/actionlint)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: dk14-ci
pregunta: En un pipeline de CI para imágenes, ¿qué orden tiene sentido?
opciones:
- Publicar, luego probar
- [x] Probar y escanear la imagen, y solo si pasa, publicarla al registro
- Publicar sin probar
- Solo publicar
pista: No publiques algo que no pasó las pruebas.
paso: Primero se construye, se prueba y se escanea.
paso: Solo una imagen que pasa todo se publica (push) al registro.
```

```practica
id: dk14-secret-ci
pregunta: Las credenciales para hacer push al registro en CI deben ir...
opciones:
- Escritas en el YAML del pipeline
- [x] En los "secrets" del CI, nunca en texto plano en el repositorio
- En la imagen
- En un comentario
pista: Nunca en el repo a la vista.
paso: Una credencial en el YAML queda en el historial de Git para todos.
paso: Los secrets del CI la inyectan sin exponerla.
```
