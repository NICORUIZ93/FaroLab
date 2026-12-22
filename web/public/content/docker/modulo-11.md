# Módulo 11: Seguridad II: vulnerabilidades, SBOM, Hadolint y firma

**Objetivo:** cuidar la **cadena de suministro** de tus imágenes: revisar el `Dockerfile` con **Hadolint**, encontrar vulnerabilidades conocidas (CVE) con **Trivy** y corregirlas, frenar una imagen insegura antes de publicarla, generar el inventario de todo lo que trae una imagen (**SBOM**) con **Syft** y **firmar** la imagen con **Cosign** para que nadie pueda reemplazarla sin que lo notes.

**Vienes de:** [Módulo 10: Seguridad I: sin root, capabilities y solo lectura](/curso/docker/10).

**Sigues con:** [Módulo 12: BuildKit: caché, secretos, multiplataforma y `bake`](/curso/docker/12).

Trabajas en `~/labs/docker/aurora/cadena`; todos los archivos están completos aquí. Las herramientas corren como contenedores, así que no instalas nada. Cada salida es la que dio Docker Engine 29.10 al ejecutar el ejemplo. **Ojo:** las bases de vulnerabilidades se actualizan a diario, así que los CVE y sus números que veas tú pueden ser otros; lo que importa es el método.

## Aprende construyendo

### Tema 1: Revisar el Dockerfile con Hadolint · Intermedio · 30 min

#### Explicación

Antes de construir, conviene revisar el `Dockerfile` igual que revisas tu código con un *linter*. **Hadolint** es el linter estándar de Dockerfiles: lee el archivo y avisa de las malas prácticas con un código y una explicación. Algunos que verás seguido:

| Código | Qué detecta |
|---|---|
| `DL3007` | Usar `:latest`: la imagen base puede cambiar sin aviso |
| `DL3018` | `apk add` sin versión fija del paquete |
| `DL3019` | `apk add` sin `--no-cache`: deja el índice de paquetes en la imagen |
| `DL3025` | `CMD` o `ENTRYPOINT` en forma shell en vez de exec (capítulo 2) |
| `DL3002` | El último `USER` es `root` (capítulo 10) |

Hadolint termina con **código 1** cuando encuentra problemas, así que en integración continua (capítulo 14) detiene el proceso. Puedes ignorar una regla concreta con `--ignore DL3018` cuando tengas una razón, o en el propio `Dockerfile` con un comentario `# hadolint ignore=DL3018` encima de la línea.

#### Ejemplos

```animacion
dk11-hadolint
```

![Captura real: Hadolint marca DL3007, DL3018, DL3019 y DL3025 en el Dockerfile descuidado y no marca nada en el corregido](./figures/m11-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Hadolint | Revisa el `Dockerfile` antes de construir | Las malas prácticas llegan a producción sin que nadie las vea |
| Código de salida 1 | Detiene el proceso en CI | El aviso se imprime, pero nada lo frena |
| `# hadolint ignore=` | Excepción documentada junto a la línea | Para callar una regla tendrías que apagarla para todo el archivo |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Un Dockerfile descuidado**

`cadena/Dockerfile.descuidado`

```dockerfile
# ✘ Cuatro malas prácticas que Hadolint conoce
FROM node:latest
RUN apk add curl
WORKDIR /app
COPY server.mjs .
CMD node server.mjs
```

`hadolint -` lee el `Dockerfile` por la entrada estándar; `--no-color` quita los códigos de color.

```bash
mkdir -p ~/labs/docker/aurora/cadena && cd ~/labs/docker/aurora/cadena
docker run --rm -i hadolint/hadolint:v2.16.1-alpine hadolint --no-color - < Dockerfile.descuidado; echo "código de salida: $?"
```

```salida
-:2 DL3007 warning: Using latest is prone to errors if the image will ever update. Pin the version explicitly to a release tag
-:3 DL3018 warning: Pin versions in apk add. Instead of `apk add <package>` use `apk add <package>=<version>`
-:3 DL3019 info: Use the `--no-cache` switch to avoid the need to use `--update` and remove `/var/cache/apk/*` when done installing packages
-:6 DL3025 warning: Use arguments JSON notation for CMD and ENTRYPOINT arguments
código de salida: 1
```

**Ejemplo 2 · El Dockerfile corregido**

`cadena/server.mjs`

```js
// Página mínima de la Tienda Aurora para revisar, escanear y firmar
import http from 'node:http';

http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Tienda Aurora\n');
}).listen(3000, '0.0.0.0', () => console.log('escuchando en el puerto 3000'));
```

`cadena/Dockerfile`

```dockerfile
# Versión fija de la base (DL3007)
FROM node:26-alpine
WORKDIR /app
COPY --chown=node:node server.mjs .
# Usuario sin privilegios (DL3002, capítulo 10): el uid 1000 es el usuario node de la imagen.
# Con número (DL3066), Kubernetes puede comprobar que no es root sin leer /etc/passwd
USER 1000
EXPOSE 3000
# Forma exec (DL3025, capítulo 2)
CMD ["node", "server.mjs"]
```

```bash
docker run --rm -i hadolint/hadolint:v2.16.1-alpine hadolint --no-color - < Dockerfile; echo "código de salida: $?"
```

```salida
código de salida: 0
```

Sin avisos y código 0: este `Dockerfile` pasaría el control de calidad.

**Ejemplo 3 · Una excepción con su razón**

Si de verdad necesitas `curl` y no quieres fijar su versión, lo documentas en la línea:

`cadena/Dockerfile.excepcion`

```dockerfile
FROM node:26-alpine
# curl solo se usa en el healthcheck; aceptamos la versión que trae Alpine 3.25
# hadolint ignore=DL3018
RUN apk add --no-cache curl
USER 1000
CMD ["node", "--version"]
```

```bash
docker run --rm -i hadolint/hadolint:v2.16.1-alpine hadolint --no-color - < Dockerfile.excepcion; echo "código de salida: $?"
```

```salida
código de salida: 0
```

La regla queda apagada solo para esa línea, con la razón escrita al lado.

#### Comprueba que funciona

1. Ejecuta Hadolint sobre los tres archivos y compara los avisos.
2. Agrega `USER root` al final de `Dockerfile` y vuelve a revisarlo: aparece `DL3002`. Quítalo.
3. **Rompe y comprueba · 2 min:** predice qué pasa si escribes mal una instrucción. Cambia `WORKDIR` por `WORKDR` en `Dockerfile` y ejecuta Hadolint. Responde con un error de sintaxis (`unexpected 'W'` o similar, con la línea) y código 1: Hadolint no puede ni leer el archivo. Corrígelo.

**Si no ves eso:** en Windows PowerShell, `< Dockerfile` no funciona como en bash: usa `Get-Content Dockerfile | docker run --rm -i hadolint/hadolint:v2.16.1-alpine hadolint -`.

---

### Tema 2: Encontrar y corregir vulnerabilidades con Trivy · Intermedio · 45 min

#### Explicación

Tu imagen trae mucho más que tu código: el sistema base (Alpine), sus librerías y las dependencias de tu lenguaje. Cada tanto se descubre una falla de seguridad en alguno de esos paquetes y se publica con un identificador **CVE** (*Common Vulnerabilities and Exposures*), por ejemplo `CVE-2026-140044`, con una **severidad**: `LOW`, `MEDIUM`, `HIGH` o `CRITICAL`.

**Trivy** (de Aqua Security, código abierto) compara los paquetes de tu imagen con las bases de CVE y te dice: qué paquete, qué versión tienes instalada, qué falla tiene y en qué versión está corregida (`Fixed Version`).

Para escanear una imagen local sin darle a Trivy acceso al socket de Docker (capítulo 10), la exportas con `docker save` a un archivo `.tar` y se la pasas con `--input`. La primera vez Trivy descarga su base de datos de vulnerabilidades (unos segundos); el volumen `trivy-cache` la guarda para la próxima.

¿Cómo se corrige? Casi siempre:

1. **Actualizar la base**: una etiqueta más nueva (`nginx:1.30-alpine` publicada esta semana trae los parches).
2. **Actualizar los paquetes del sistema** al construir: `RUN apk upgrade --no-cache`.
3. Si es una dependencia de tu lenguaje, subir su versión en `package.json`.

Las que no tienen corrección todavía (`Fixed Version` vacío) se vigilan; con **`--ignore-unfixed`** las ocultas para concentrarte en lo que sí puedes arreglar hoy.

#### Ejemplos

```animacion
dk11-trivy
```

![Captura real: Trivy encuentra vulnerabilidades HIGH corregibles en aurora/web:1.0 y ninguna en aurora/web:1.1 después de apk upgrade](./figures/m11-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `docker save` + `--input` | Escanea la imagen local sin darle el socket a Trivy | Tendrías que montar `docker.sock` (capítulo 10) |
| `--severity HIGH,CRITICAL` | Te concentra en lo grave | Cientos de `LOW` tapan lo importante |
| `apk upgrade --no-cache` | Instala las versiones corregidas al construir | La imagen arrastra CVE que ya tienen arreglo |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Escanear una imagen web**

`cadena/web/index.html`

```html
<!-- Página de la Tienda Aurora que vamos a escanear y firmar -->
<meta charset="utf-8">
<h1>Tienda Aurora</h1>
```

`cadena/web/Dockerfile`

```dockerfile
FROM nginx:1.30-alpine
COPY index.html /usr/share/nginx/html/index.html
```

`--severity` filtra por gravedad y `--no-progress` quita la barra de avance. `grep` deja la línea del total y las filas de la tabla con un CVE.

```bash
cd ~/labs/docker/aurora/cadena/web
docker build -q -t aurora/web:1.0 .
docker save aurora/web:1.0 -o web-1.0.tar
docker run --rm -v "$PWD":/trabajo -v trivy-cache:/root/.cache aquasec/trivy:0.77.0 image --input /trabajo/web-1.0.tar --severity HIGH,CRITICAL --no-progress --quiet 2>&1 | grep -E 'Total|CVE-|│ /trabajo'
```

```salida
sha256:92f8ca49865b06fcb197e3bc0f9a761bf9d6b7540d2c137504f009520a1e21bb
│ /trabajo/web-1.0.tar (alpine 3.24.4) │ alpine │        3        │    -    │
Total: 3 (HIGH: 3, CRITICAL: 0)
│ busybox       │ CVE-2026-140044 │ HIGH     │ fixed  │ 1.37.0-r31        │ 1.37.0-r32    │ busybox: BusyBox: Information disclosure via unconfigured │
```

Cada fila dice el paquete, el CVE, la severidad, la versión instalada y la versión que lo corrige.

**Ejemplo 2 · Corregir actualizando los paquetes**

`cadena/web/Dockerfile`

```dockerfile
FROM nginx:1.30-alpine
# Instala las versiones corregidas de los paquetes del sistema al construir
RUN apk upgrade --no-cache
COPY index.html /usr/share/nginx/html/index.html
```

```bash
docker build -q -t aurora/web:1.1 .
docker save aurora/web:1.1 -o web-1.1.tar
docker run --rm -v "$PWD":/trabajo -v trivy-cache:/root/.cache aquasec/trivy:0.77.0 image --input /trabajo/web-1.1.tar --severity HIGH,CRITICAL --no-progress --quiet 2>&1 | grep -E 'Total|│ /trabajo'
```

```salida
sha256:38876d38f7d0078634d6aeaebed3baba65c2e80cd744342268baed31656367d5
│ /trabajo/web-1.1.tar (alpine 3.24.4) │ alpine │        0        │    -    │
```

Sin línea `Total` y con un `0` en el resumen: cero vulnerabilidades graves, porque `apk upgrade` instaló las versiones que las corrigen.

**Ejemplo 3 · Una puerta de calidad**

`--exit-code 1` hace que Trivy termine con error si encuentra algo de esa severidad: así un proceso de integración continua se detiene antes de publicar. `--ignore-unfixed` no cuenta lo que todavía no tiene arreglo.

```bash
docker run --rm -v "$PWD":/trabajo -v trivy-cache:/root/.cache aquasec/trivy:0.77.0 image --input /trabajo/web-1.0.tar --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 --no-progress --quiet > /dev/null 2>&1; echo "1.0 → código $?"
docker run --rm -v "$PWD":/trabajo -v trivy-cache:/root/.cache aquasec/trivy:0.77.0 image --input /trabajo/web-1.1.tar --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 --no-progress --quiet > /dev/null 2>&1; echo "1.1 → código $?"
```

```salida
1.0 → código 1
1.1 → código 0
```

En el capítulo 14, GitHub Actions usará exactamente este código para frenar una imagen insegura.

#### Comprueba que funciona

1. Escanea `aurora/web:1.0` sin `--severity` y cuenta cuántas hay de cada nivel en la línea `Total`.
2. Escanea también tu `aurora/api-segura:1.0` del capítulo 10 (o construye `cadena/Dockerfile` y escanéalo): Trivy revisa también los paquetes de Node que trae la imagen.
3. **Rompe y comprueba · 2 min:** predice qué pasa si escaneas una imagen vieja. Construye el `Dockerfile` de `web` cambiando la base a `nginx:1.29-alpine` y escanéala sin `--severity`: al verificar este capítulo salieron 284 (71 `HIGH` y 1 `CRITICAL`), contra 0 de la 1.30 actualizada. Las imágenes envejecen: hay que reconstruirlas aunque tu código no cambie.

**Si no ves eso:** si Trivy tarda mucho la primera vez o falla descargando su base (`failed to download vulnerability DB`), revisa tu conexión: la base se baja de `ghcr.io`. Las siguientes corridas usan la copia del volumen `trivy-cache`.

---

### Tema 3: SBOM: el inventario de tu imagen · Intermedio · 30 min

#### Explicación

Cuando sale una vulnerabilidad famosa (como pasó con Log4Shell en 2021), la primera pregunta de cualquier empresa es: **¿dónde la tenemos?** Responderla escaneando cientos de imágenes a mano es lento. Por eso se genera para cada imagen un **SBOM** (*Software Bill of Materials*, lista de materiales de software): un archivo con **todos** los paquetes que trae, con nombre, versión, licencia y origen.

Hay dos formatos estándar: **SPDX** (de la Linux Foundation) y **CycloneDX** (de OWASP). Las dos herramientas más usadas para generarlos son **Syft** (de Anchore) y Trivy. Con un SBOM guardado puedes:

- Buscar un paquete en todas tus imágenes sin volver a abrirlas.
- Escanear vulnerabilidades **del SBOM** más adelante, cuando salgan CVE nuevos, sin la imagen.
- Cumplir requisitos de clientes y normas, que cada vez más piden el SBOM junto con el software.

#### Ejemplos

```animacion
dk11-sbom
```

![Captura real: Syft lista los paquetes de aurora/web:1.1 y genera sbom.spdx.json con decenas de paquetes en formato SPDX 2.3](./figures/m11-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| SBOM por imagen | Inventario de todo lo que trae | Ante un CVE nuevo no sabes qué imágenes afecta |
| Formato estándar (SPDX o CycloneDX) | Lo leen todas las herramientas | Cada herramienta inventa su propio formato |
| Escanear el SBOM | Revisa CVE nuevos sin volver a bajar la imagen | Tienes que guardar y reescanear cada imagen |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La lista de paquetes**

`docker-archive:` le dice a Syft que lea una imagen exportada con `docker save`. `--user` hace que los archivos que crea Syft sean tuyos.

```bash
cd ~/labs/docker/aurora/cadena/web
docker run --rm --user "$(id -u):$(id -g)" -v "$PWD":/trabajo -w /trabajo anchore/syft:v1.57.2 docker-archive:web-1.1.tar -q | head -n 6
docker run --rm --user "$(id -u):$(id -g)" -v "$PWD":/trabajo -w /trabajo anchore/syft:v1.57.2 docker-archive:web-1.1.tar -q | grep -c apk
```

```salida
NAME                       VERSION           TYPE  
alpine-baselayout          3.7.2-r1          apk   
alpine-baselayout-data     3.7.2-r1          apk   
alpine-keys                2.6-r0            apk   
alpine-release             3.24.4-r0         apk   
aom-libs                   3.14.1-r0         apk   
71
```

Cada paquete del sistema con su versión y su tipo (`apk` son los paquetes de Alpine).

**Ejemplo 2 · El SBOM en SPDX**

```bash
docker run --rm --user "$(id -u):$(id -g)" -v "$PWD":/trabajo -w /trabajo anchore/syft:v1.57.2 docker-archive:web-1.1.tar -o spdx-json=sbom.spdx.json -q
grep -o '"spdxVersion": *"[^"]*"' sbom.spdx.json
grep -o '"name": *"busybox"' sbom.spdx.json | head -n 1
```

```salida
"spdxVersion":"SPDX-2.3"
"name":"busybox"
```

`sbom.spdx.json` es el inventario completo en el formato estándar SPDX 2.3. Guárdalo junto a la imagen (en el capítulo 12 verás cómo adjuntarlo a la imagen en el registro).

**Ejemplo 3 · Escanear un SBOM**

Trivy acepta un SBOM en vez de la imagen. Generamos el de la versión **1.0** (la que tenía vulnerabilidades) en **CycloneDX**, el formato que Trivy lee completo desde Syft (del SPDX de Syft no reconoce el sistema operativo y no lo escanea).

```bash
docker run --rm --user "$(id -u):$(id -g)" -v "$PWD":/trabajo -w /trabajo anchore/syft:v1.57.2 docker-archive:web-1.0.tar -o cyclonedx-json=sbom-1.0.cdx.json -q
grep -o '"bomFormat": *"[^"]*"' sbom-1.0.cdx.json
docker run --rm -v "$PWD":/trabajo -v trivy-cache:/root/.cache aquasec/trivy:0.77.0 sbom /trabajo/sbom-1.0.cdx.json --severity HIGH,CRITICAL --no-progress --quiet 2>&1 | grep -E 'Total|│ /trabajo'
```

```salida
"bomFormat":"CycloneDX"
│ /trabajo/sbom-1.0.cdx.json (alpine 3.24.4) │ alpine │        1        │
Total: 1 (HIGH: 1, CRITICAL: 0)
```

Trivy encontró la vulnerabilidad de `busybox` solo con el archivo de texto, sin la imagen. (Cuenta 1 y no 3 porque el SBOM agrupa los tres paquetes que vienen del mismo `busybox`.) El día que salga un CVE nuevo, repites esto con tus SBOM guardados.

#### Comprueba que funciona

1. Abre `sbom.spdx.json` en tu editor y busca `"licenseConcluded"` o `"licenseDeclared"`: el SBOM también dice la licencia de cada paquete.
2. Genera el SBOM de `aurora/web:1.1` en CycloneDX y escanéalo como en el ejemplo 3: el resumen dice `0`.
3. **Rompe y comprueba · 2 min:** predice qué hace Syft con un archivo que no es una imagen. Ejecuta Syft sobre `docker-archive:index.html`. Falla con `could not determine source: … docker-archive: unable to provide image from tarball`: necesita el `.tar` que produce `docker save`.

**Si no ves eso:** si Syft no puede escribir `sbom.spdx.json` (`permission denied`), revisa que pasaste `--user "$(id -u):$(id -g)"` y que la carpeta es tuya.

---

### Tema 4: Firmar imágenes con Cosign · Experto · 45 min

#### Explicación

En el capítulo 8 viste que alguien con acceso al registro puede reemplazar una etiqueta. El digest te protege si lo conoces, pero ¿cómo sabe un servidor que la imagen que va a desplegar **la construiste tú** y no un atacante? Con una **firma digital**.

**Cosign** (del proyecto Sigstore, de la Linux Foundation) firma imágenes de contenedor:

1. **`cosign generate-key-pair`** crea un par de llaves: la **privada** (`cosign.key`, protegida con contraseña, que guardas tú o tu sistema de CI como secreto) y la **pública** (`cosign.pub`, que puedes repartir).
2. **`cosign sign --key cosign.key IMAGEN@DIGEST`** firma ese digest exacto y sube la firma al mismo registro, junto a la imagen.
3. **`cosign verify --key cosign.pub IMAGEN`** comprueba que la imagen tiene una firma válida de esa llave. Si alguien cambió la imagen, el digest es otro y la firma no le sirve.

Los orquestadores (Kubernetes con políticas como Kyverno) pueden negarse a desplegar imágenes sin una firma válida.

Sigstore también registra cada firma en un registro público de transparencia (Rekor). En este laboratorio, con un registro local, lo desactivamos con `--tlog-upload=false` al firmar e `--insecure-ignore-tlog` al verificar; con imágenes públicas reales se deja activado. `--allow-http-registry` permite el registro local sin HTTPS.

#### Ejemplos

```animacion
dk11-cosign
```

![Captura real: cosign verify acepta la imagen firmada con «The signatures were verified against the specified public key» y rechaza la imagen reemplazada con «no signatures found»](./figures/m11-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Llave privada con contraseña | Solo quien la tiene puede firmar | Cualquiera podría publicar «tus» imágenes |
| Firmar el digest, no la etiqueta | La firma vale para un contenido exacto | Una etiqueta reescrita pasaría la verificación |
| `cosign verify` antes de desplegar | Rechaza lo que no firmaste | Un servidor despliega una imagen reemplazada sin saberlo |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Registro local, imagen y llaves**

Reutilizamos el registro del capítulo 8. `COSIGN_PASSWORD` le da a Cosign la contraseña de la llave sin preguntarla; en tu máquina, Cosign te la pide.

```bash
cd ~/labs/docker/aurora/cadena
docker rm -f aurora-registro > /dev/null 2>&1 || true
docker run -d --name aurora-registro -p 127.0.0.1:5000:5000 registry:3
sleep 2
docker tag aurora/web:1.1 localhost:5000/aurora/web:1.1
docker push localhost:5000/aurora/web:1.1 | tail -n 1
docker run --rm --user "$(id -u):$(id -g)" -v "$PWD":/trabajo -w /trabajo -e COSIGN_PASSWORD=clave-de-prueba ghcr.io/sigstore/cosign/cosign:v2.6.6 generate-key-pair
ls cosign.*
```

```salida
903728a5425d59956671b8988636c5669cd82550519ed83e0cc39ce542ae7eaf
1.1: digest: sha256:38876d38f7d0078634d6aeaebed3baba65c2e80cd744342268baed31656367d5 size: 856
Private key written to cosign.key
Public key written to cosign.pub
cosign.key
cosign.pub
```

`push` imprime el digest de lo que subió: eso es lo que vamos a firmar.

**Ejemplo 2 · Firmar y verificar**

Guardamos el nombre con digest en una variable. `--network host` deja que Cosign, dentro de su contenedor, llegue al `localhost:5000` de tu máquina.

```bash
imagen=localhost:5000/aurora/web@$(docker inspect localhost:5000/aurora/web:1.1 --format '{{range .RepoDigests}}{{println .}}{{end}}' | grep localhost | cut -d@ -f2)
echo "$imagen"
docker run --rm --network host --user "$(id -u):$(id -g)" -v "$PWD":/trabajo -w /trabajo -e COSIGN_PASSWORD=clave-de-prueba ghcr.io/sigstore/cosign/cosign:v2.6.6 sign --yes --key cosign.key --tlog-upload=false --allow-http-registry "$imagen" 2>&1 | grep Pushing
docker run --rm --network host -v "$PWD":/trabajo -w /trabajo ghcr.io/sigstore/cosign/cosign:v2.6.6 verify --key cosign.pub --insecure-ignore-tlog --allow-http-registry "$imagen" 2>&1 | grep -E 'Verification|verified against'
```

```salida
localhost:5000/aurora/web@sha256:38876d38f7d0078634d6aeaebed3baba65c2e80cd744342268baed31656367d5
Pushing signature to: localhost:5000/aurora/web
Verification for localhost:5000/aurora/web@sha256:38876d38f7d0078634d6aeaebed3baba65c2e80cd744342268baed31656367d5 --
  - The signatures were verified against the specified public key
```

La firma quedó en el registro, al lado de la imagen, y `verify` confirma que la hizo la dueña de `cosign.key`.

**Ejemplo 3 · Una imagen reemplazada no pasa**

Un atacante sube otra imagen con la misma etiqueta `1.1`. Verificamos la etiqueta, que ahora apunta a otro digest.

```bash
docker run --rm --network host -v "$PWD":/trabajo -w /trabajo ghcr.io/sigstore/cosign/cosign:v2.6.6 verify --key cosign.pub --insecure-ignore-tlog --allow-http-registry localhost:5000/aurora/web:1.1 2>&1 | grep -E 'Verification|verified against'
printf 'FROM nginx:1.30-alpine\nRUN echo "<h1>Tienda falsa</h1>" > /usr/share/nginx/html/index.html\n' > Dockerfile.ataque
docker build -q -f Dockerfile.ataque -t localhost:5000/aurora/web:1.1 . > /dev/null
docker push -q localhost:5000/aurora/web:1.1
docker run --rm --network host -v "$PWD":/trabajo -w /trabajo ghcr.io/sigstore/cosign/cosign:v2.6.6 verify --key cosign.pub --insecure-ignore-tlog --allow-http-registry localhost:5000/aurora/web:1.1 2>&1 | grep -E '^Error|no signatures'
docker rm -f aurora-registro > /dev/null
```

```salida
Verification for localhost:5000/aurora/web:1.1 --
  - The signatures were verified against the specified public key
localhost:5000/aurora/web:1.1
Error: no signatures found
error during command execution: no signatures found
```

Antes del reemplazo, la etiqueta pasa la verificación. Después, `no signatures found`: el contenido nuevo no tiene firma de tu llave, y un servidor que verifica antes de desplegar lo rechaza.

#### Comprueba que funciona

1. Firma la imagen y verifícala con `cosign.pub`.
2. Mira la firma en el registro: `curl -s http://localhost:5000/v2/aurora/web/tags/list` muestra, además de `1.1`, una etiqueta `sha256-….sig`, que es donde Cosign guarda la firma.
3. **Rompe y comprueba · 2 min:** predice qué pasa si verificas con otra llave. Genera un segundo par en otra carpeta (`mkdir otra && cd otra`, y el mismo `generate-key-pair`) y verifica la imagen firmada con `otra/cosign.pub`. Falla con `no matching signatures: invalid signature when validating ASN.1 encoded signature`: la firma solo la valida la llave pública del par que la hizo.

**Si no ves eso:** si `sign` dice `permission denied` al abrir `cosign.key`, la llave la creó otro usuario: vuelve a generarla con `--user "$(id -u):$(id -g)"` o ajusta el dueño con `chown`. Nunca subas `cosign.key` a git.

**Para ir más allá:** [Hadolint](https://github.com/hadolint/hadolint) · [Trivy](https://trivy.dev/) · [Syft](https://github.com/anchore/syft) · [Sigstore Cosign](https://docs.sigstore.dev/cosign/signing/overview/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: dk11-scan
pregunta: Escanear una imagen (p. ej. con Trivy/docker scout) sirve para...
opciones:
- Hacerla más pequeña
- [x] Detectar vulnerabilidades conocidas (CVE) en sus paquetes antes de desplegar
- Cambiar su tag
- Acelerar el build
pista: Busca CVE conocidas en lo que la imagen incluye.
paso: Las imágenes base traen paquetes con posibles vulnerabilidades.
paso: El escaneo las detecta por CVE antes de llevarlas a producción.
```

```practica
id: dk11-sbom
pregunta: ¿Qué es un SBOM (Software Bill of Materials)?
opciones:
- Un backup
- [x] Un inventario de todo lo que contiene la imagen (paquetes y versiones)
- Un firewall
- Un registro de imágenes
pista: "Lista de materiales" del software.
paso: Para auditar y responder a una CVE hay que saber qué contiene la imagen.
paso: El SBOM lista cada componente y su versión.
```
