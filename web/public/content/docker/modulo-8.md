# Módulo 8: Registros: etiquetas, digests y `push`

**Objetivo:** publicar tus imágenes para que otras máquinas las descarguen: entender el nombre completo de una imagen, etiquetar versiones con criterio, subir y bajar imágenes de un **registro** propio, fijar una imagen por su **digest** inmutable e iniciar sesión en registros con autenticación, como Docker Hub y GitHub Container Registry.

**Vienes de:** [Módulo 7: Compose avanzado: salud, secretos, perfiles y `watch`](/curso/docker/7).

**Sigues con:** [Módulo 9: Depuración y recursos: memoria, CPU, registros y eventos](/curso/docker/9).

Trabajas en `~/labs/docker/aurora/registro`. Los ejemplos usan un registro que corre en tu máquina (`localhost:5000`), así que no necesitas cuenta en ningún servicio; al final verás los mismos comandos para Docker Hub y GHCR. Cada salida es la que dio Docker Engine 29.10 al ejecutar el ejemplo.

## Aprende construyendo

### Tema 1: El nombre completo de una imagen y las etiquetas · Fundamentos · 35 min

#### Explicación

Hasta ahora escribiste nombres cortos como `nginx:1.30-alpine` o `aurora/api:2.1`. El nombre **completo** de una imagen tiene cuatro partes:

```text
registro/espacio/repositorio:etiqueta
docker.io/library/nginx:1.30-alpine
ghcr.io/nicoruiz93/aurora-api:2.1.0
```

- **Registro** (*registry*): el servidor que guarda las imágenes. Si no escribes ninguno, Docker usa **`docker.io`** (Docker Hub).
- **Espacio** (*namespace*): el usuario u organización dueña. Las imágenes oficiales de Docker Hub usan `library`, que se puede omitir: `nginx` es `docker.io/library/nginx`.
- **Repositorio**: el nombre de la imagen; agrupa todas sus versiones.
- **Etiqueta** (*tag*): la versión. Si no escribes ninguna, Docker usa **`latest`**, que no significa «la más nueva»: es solo una etiqueta más, la que se usa cuando no pones otra.

**`docker tag ORIGEN DESTINO`** no copia nada: crea **otro nombre** para la misma imagen (mismo `IMAGE ID`). Con eso se publican varias etiquetas de una misma construcción, la convención **SemVer** (versión semántica: `MAYOR.MENOR.PARCHE`):

- `2.1.0`: versión exacta, nunca se mueve.
- `2.1` y `2`: se mueven a la última versión compatible de esa línea.
- `latest`: la última estable, si decides publicarla.

En producción se despliega siempre con la etiqueta exacta (o mejor, con el digest del tema 3), nunca con `latest`.

#### Ejemplos

```animacion
dk08-nombres
```

![Captura real: docker images muestra aurora/web con las etiquetas 1.0.0, 1.0, 1 y latest apuntando al mismo IMAGE ID](./figures/m08-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Registro en el nombre | Dice a qué servidor subir o de cuál bajar | Sin él, `push` intenta subir a Docker Hub |
| Etiqueta exacta (`1.0.0`) | Identifica una versión que no cambia | Con `latest`, dos despliegues pueden bajar versiones distintas |
| `docker tag` | Da varios nombres a la misma imagen sin copiarla | Habría que reconstruir para cada etiqueta |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La imagen que vamos a publicar**

`registro/index.html`

```html
<!-- Página de la Tienda Aurora empaquetada en la imagen aurora/web -->
<meta charset="utf-8">
<h1>Tienda Aurora</h1>
<p>Versión 1.0.0</p>
```

`registro/Dockerfile`

```dockerfile
FROM nginx:1.30-alpine
# La página va dentro de la imagen: cualquiera que la descargue ve lo mismo
COPY index.html /usr/share/nginx/html/index.html
```

```bash
cd ~/labs/docker/aurora/registro
docker build -q -t aurora/web:1.0.0 .
docker image inspect aurora/web:1.0.0 --format 'Nombre completo: {{index .RepoTags 0}}'
docker pull -q nginx:1.30-alpine
```

```salida
sha256:d5415ea0b4d7cb9be5f71f7118a285420f3bb8ead9495172ab42a37902fa0e7e
Nombre completo: aurora/web:1.0.0
docker.io/library/nginx:1.30-alpine
```

`docker pull` muestra el nombre completo de lo que bajó: `nginx` era en realidad `docker.io/library/nginx`, con el registro y el espacio por defecto.

**Ejemplo 2 · Varias etiquetas, una sola imagen**

```bash
docker tag aurora/web:1.0.0 aurora/web:1.0
docker tag aurora/web:1.0.0 aurora/web:1
docker tag aurora/web:1.0.0 aurora/web:latest
docker images aurora/web --format 'table {{.Repository}}\t{{.Tag}}\t{{.ID}}'
```

```salida
REPOSITORY   TAG       IMAGE ID
aurora/web   1         d5415ea0b4d7
aurora/web   1.0       d5415ea0b4d7
aurora/web   1.0.0     d5415ea0b4d7
aurora/web   latest    d5415ea0b4d7
```

Cuatro etiquetas, un solo `IMAGE ID`: no ocupó más espacio.

**Ejemplo 3 · Borrar una etiqueta no borra la imagen**

`docker rmi` sobre una etiqueta solo quita ese nombre (`Untagged`). La imagen se borra cuando no le queda ninguno.

```bash
docker rmi aurora/web:latest
docker images aurora/web --format '{{.Tag}}' | sort
```

```salida
Untagged: aurora/web:latest
1
1.0
1.0.0
```

#### Comprueba que funciona

1. Construye `aurora/web:1.0.0`, agrégale las etiquetas `1.0` y `1`, y confirma en `docker images aurora/web` que comparten `IMAGE ID`.
2. Ejecuta `docker run --rm aurora/web:1 cat /usr/share/nginx/html/index.html` y confirma que es tu página.
3. **Rompe y comprueba · 2 min:** predice qué pasa si escribes el nombre con mayúsculas. Ejecuta `docker tag aurora/web:1.0.0 Aurora/Web:1.0.0`. Falla con `invalid reference format: repository name (Web) must be lowercase`: los nombres de repositorio van en minúsculas (las etiquetas sí aceptan mayúsculas).

**Si no ves eso:** si `docker rmi` dice `image is being used by stopped container`, un contenedor detenido usa esa imagen: bórralo antes o usa `docker rmi -f`.

---

### Tema 2: Un registro propio: `push` y `pull` · Intermedio · 40 min

#### Explicación

Un registro es un servidor HTTP que guarda imágenes y habla la **API de distribución de OCI** (el estándar abierto de imágenes de contenedor). Docker Hub, GitHub Container Registry, Amazon ECR, Google Artifact Registry y Harbor hablan todos el mismo idioma. La imagen oficial **`registry:3`** es la implementación de referencia: un registro completo en un contenedor, perfecto para aprender y para redes internas.

- **`docker push NOMBRE:ETIQUETA`** sube la imagen al registro que aparece en su nombre. Sube **capa por capa**, y solo las que el registro no tiene todavía.
- **`docker pull NOMBRE:ETIQUETA`** la baja; igual, solo las capas que falten.

Para subir a `localhost:5000`, la imagen debe **llamarse** `localhost:5000/aurora/web:1.0.0`: se le pone ese nombre con `docker tag`. Docker permite hablar con `localhost` por HTTP sin cifrar; cualquier otro registro debe usar HTTPS.

La API del registro se puede consultar con `curl`: `/v2/_catalog` lista los repositorios y `/v2/REPO/tags/list` las etiquetas de uno.

#### Ejemplos

```animacion
dk08-registro
```

![Captura real: docker push sube aurora/web al registro local y la API /v2/_catalog lista el repositorio aurora/web](./figures/m08-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `registry:3` con volumen | Guarda las imágenes y sobrevive a reinicios | Al borrar el contenedor se pierden todas las imágenes subidas |
| Nombre con `localhost:5000/` | `push` sube al registro que dice el nombre | Sin prefijo, `push` intenta Docker Hub y falla por permisos |
| `/v2/_catalog` | Confirma qué hay en el registro | No sabes si el `push` llegó de verdad |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Encender el registro**

```bash
docker run -d --name aurora-registro -p 127.0.0.1:5000:5000 -v registro-datos:/var/lib/registry registry:3
sleep 2
curl -s http://localhost:5000/v2/_catalog
```

```salida
0400ae588fc8fd4dde94da4ce729da1379bc970acda3f16ff6b7a0e0941d4b58
{"repositories":[]}
```

El registro está vacío: lista de repositorios vacía.

**Ejemplo 2 · Subir la imagen**

```bash
docker tag aurora/web:1.0.0 localhost:5000/aurora/web:1.0.0
docker tag aurora/web:1.0.0 localhost:5000/aurora/web:1
docker push -q localhost:5000/aurora/web:1.0.0
docker push -q localhost:5000/aurora/web:1
curl -s http://localhost:5000/v2/_catalog
curl -s http://localhost:5000/v2/aurora/web/tags/list
```

```salida
localhost:5000/aurora/web:1.0.0
localhost:5000/aurora/web:1
{"repositories":["aurora/web"]}
{"name":"aurora/web","tags":["1","1.0.0"]}
```

`-q` deja solo el nombre de lo que se subió (sin `-q` verías el progreso de cada capa). El registro ya conoce el repositorio `aurora/web` con sus dos etiquetas.

**Ejemplo 3 · Bajarla como lo haría otra máquina**

Borramos de tu máquina todas las copias locales de la imagen y la bajamos del registro.

```bash
docker rmi aurora/web:1.0.0 aurora/web:1.0 aurora/web:1 localhost:5000/aurora/web:1.0.0 localhost:5000/aurora/web:1 > /dev/null
docker images aurora/web --format '{{.Tag}}' | wc -l
docker pull -q localhost:5000/aurora/web:1.0.0
docker run --rm localhost:5000/aurora/web:1.0.0 grep Versión /usr/share/nginx/html/index.html
```

```salida
0
localhost:5000/aurora/web:1.0.0
<p>Versión 1.0.0</p>
```

La imagen volvió desde el registro con tu página adentro. Así es como un servidor de producción recibe lo que construiste.

#### Comprueba que funciona

1. Sube la etiqueta `1.0` también y confirma en `/v2/aurora/web/tags/list` que aparecen tres.
2. Borra el contenedor del registro (`docker rm -f aurora-registro`), vuelve a crearlo con el mismo volumen y confirma con `/v2/_catalog` que las imágenes siguen ahí.
3. **Rompe y comprueba · 2 min:** predice qué pasa si subes sin el prefijo del registro. Ejecuta `docker push aurora/web:1.0.0` (después de etiquetarla otra vez con `docker tag localhost:5000/aurora/web:1.0.0 aurora/web:1.0.0`). Docker intenta subir a `docker.io/aurora/web` y falla con `push access denied, repository does not exist or may require authorization`: ese espacio de Docker Hub no es tuyo.

**Si no ves eso:** si `push` dice `connection refused`, el registro no está corriendo o el puerto no es el 5000: revisa `docker ps --filter name=aurora-registro`.

---

### Tema 3: Digests: la huella inmutable de una imagen · Intermedio · 35 min

#### Explicación

Las etiquetas son **móviles**: quien tiene permiso puede subir otra imagen con la misma etiqueta y `1.0.0` pasa a ser otra cosa. Alguien puede hacerlo por error, o un atacante que obtuvo acceso al registro.

El **digest** es la huella criptográfica (SHA-256) del **manifiesto** de la imagen, el documento que lista sus capas y su configuración. Si cambia un solo byte de cualquier capa, cambia el digest. Por eso un digest identifica **exactamente un contenido** y nunca se mueve. Se escribe con `@`:

```text
localhost:5000/aurora/web@sha256:3f1a…
```

Usos:

- **Desplegar con digest** (`imagen@sha256:…`): garantiza que producción ejecuta exactamente lo que probaste.
- **Fijar las imágenes base**: `FROM node:26-alpine@sha256:…` impide que tu build cambie solo porque la base publicó un parche. Herramientas como Renovate o Dependabot actualizan esos digests por ti con un pull request.

`docker push` imprime el digest al terminar, y `docker inspect --format '{{index .RepoDigests 0}}'` lo muestra para una imagen descargada.

#### Ejemplos

```animacion
dk08-digest
```

![Captura real: después de volver a subir 1.0.0 con otra página, la etiqueta cambió de digest, pero el pull por el digest anterior sigue entregando la versión original](./figures/m08-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Digest `sha256:…` | Identifica un contenido exacto, no un nombre | Una etiqueta reescrita cambia lo que despliegas sin avisar |
| `imagen@sha256:…` | Pide ese contenido y no otro | `pull` trae lo que la etiqueta señale hoy |
| `FROM …@sha256:…` | Builds reproducibles | La base puede cambiar entre dos construcciones iguales |

Más ejemplos, de a un escalón:

**Ejemplo 1 · El digest de lo que subiste**

```bash
docker inspect localhost:5000/aurora/web:1.0.0 --format '{{index .RepoDigests 0}}'
digest_v1=$(docker inspect localhost:5000/aurora/web:1.0.0 --format '{{index .RepoDigests 0}}' | cut -d@ -f2)
echo "$digest_v1"
```

```salida
localhost:5000/aurora/web@sha256:d5415ea0b4d7cb9be5f71f7118a285420f3bb8ead9495172ab42a37902fa0e7e
sha256:d5415ea0b4d7cb9be5f71f7118a285420f3bb8ead9495172ab42a37902fa0e7e
```

**Ejemplo 2 · Alguien reescribe la etiqueta**

Construimos otra página y la subimos **con la misma etiqueta** `1.0.0`.

```bash
sed -i.bak 's/Versión 1.0.0/Versión 1.0.0 (cambiada a escondidas)/' index.html && rm index.html.bak
docker build -q -t localhost:5000/aurora/web:1.0.0 .
docker push -q localhost:5000/aurora/web:1.0.0
docker inspect localhost:5000/aurora/web:1.0.0 --format '{{index .RepoDigests 0}}' | cut -d@ -f2
docker run --rm localhost:5000/aurora/web:1.0.0 grep Versión /usr/share/nginx/html/index.html
```

```salida
sha256:ea5e8cec472d14dccdb11a4d35cf8a54fbadc131b7f5d27e694f822a3552d3e7
localhost:5000/aurora/web:1.0.0
sha256:ea5e8cec472d14dccdb11a4d35cf8a54fbadc131b7f5d27e694f822a3552d3e7
<p>Versión 1.0.0 (cambiada a escondidas)</p>
```

Misma etiqueta, otro digest y otro contenido. Quien despliegue `1.0.0` mañana recibe la versión cambiada.

**Ejemplo 3 · El digest no se mueve**

Borramos la copia local (el `grep -c` confirma que no queda ninguna imagen `aurora/web` en tu máquina) y pedimos la imagen **por el digest original**.

```bash
docker rmi localhost:5000/aurora/web:1.0.0 > /dev/null
docker images --format '{{.Repository}}:{{.Tag}}' | grep -c 'aurora/web' || true
docker pull -q "localhost:5000/aurora/web@$digest_v1"
docker run --rm "localhost:5000/aurora/web@$digest_v1" grep Versión /usr/share/nginx/html/index.html
sed -i.bak 's/ (cambiada a escondidas)//' index.html && rm index.html.bak
```

```salida
0
localhost:5000/aurora/web@sha256:d5415ea0b4d7cb9be5f71f7118a285420f3bb8ead9495172ab42a37902fa0e7e
<p>Versión 1.0.0</p>
```

Por digest, el registro entrega el contenido original aunque la etiqueta ya apunte a otra cosa: así se despliega con garantías.

#### Comprueba que funciona

1. Ejecuta `docker image inspect nginx:1.30-alpine --format '{{index .RepoDigests 0}}'` y copia el digest de tu base.
2. Cambia el `FROM` de `registro/Dockerfile` a `FROM nginx:1.30-alpine@sha256:…` con ese digest y construye: funciona igual, pero ahora la base está fijada.
3. **Rompe y comprueba · 2 min:** predice qué pasa si pides un digest que no existe. Cambia el último carácter del digest en `docker pull localhost:5000/aurora/web@sha256:…`. Falla con `… not found`: ningún contenido tiene esa huella. Un digest no se puede «parecer» a otro.

**Si no ves eso:** si `RepoDigests` sale vacío (`[]`), esa imagen nunca se subió ni se bajó de un registro: solo existe en tu máquina. Haz `push` y vuelve a consultarlo.

---

### Tema 4: Registros con autenticación: `docker login`, Docker Hub y GHCR · Intermedio · 40 min

#### Explicación

Un registro público para leer (como Docker Hub para las imágenes oficiales) igual exige **autenticación para escribir**. Y los registros privados la exigen también para leer. El flujo es siempre el mismo:

1. **`docker login REGISTRO`**: pide usuario y contraseña (o un **token**), los verifica contra el registro y los guarda en `~/.docker/config.json` (o en el llavero del sistema si tienes un *credential helper*, que es lo recomendado).
2. `docker push` / `docker pull` usan esas credenciales automáticamente.
3. **`docker logout REGISTRO`** las borra.

Para no escribir la contraseña en la terminal (queda en el historial), usa **`--password-stdin`**: la contraseña llega por la entrada estándar, por ejemplo desde un archivo o desde una variable de tu sistema de CI.

Usa siempre **tokens** en vez de tu contraseña: se crean con permisos limitados (solo escribir paquetes, por ejemplo) y se revocan sin cambiar tu contraseña.

Vamos a encender un registro con usuario y contraseña (autenticación básica con un archivo `htpasswd`) para practicar el flujo completo de verdad. Los comandos para Docker Hub y GHCR son idénticos, cambiando el nombre del registro.

#### Ejemplos

```animacion
dk08-login
```

![Captura real: push sin login responde no basic auth credentials; después de docker login con --password-stdin el push funciona](./figures/m08-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `docker login` | Guarda credenciales para ese registro | `push` responde `no basic auth credentials` |
| `--password-stdin` | La contraseña no queda en el historial | Tu token queda en `~/.bash_history` |
| Token con permisos limitados | Si se filtra, se revoca sin tocar tu cuenta | Una fuga expone tu contraseña real |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Un registro con usuario y contraseña**

`htpasswd` (de la imagen de Apache) genera el archivo de usuarios con la contraseña cifrada con bcrypt (`-B`).

```bash
cd ~/labs/docker/aurora/registro
mkdir -p auth
docker run --rm httpd:2.4-alpine htpasswd -Bbn aurora clave-de-prueba > auth/htpasswd
cut -c 1-20 auth/htpasswd
docker run -d --name registro-privado -p 127.0.0.1:5001:5000 -v "$PWD/auth":/auth:ro -e REGISTRY_AUTH=htpasswd -e REGISTRY_AUTH_HTPASSWD_REALM="Registro Aurora" -e REGISTRY_AUTH_HTPASSWD_PATH=/auth/htpasswd registry:3
sleep 2
curl -s -o /dev/null -w 'Sin credenciales: HTTP %{http_code}\n' http://localhost:5001/v2/_catalog
```

```salida
aurora:$2y$05$QIY1CK

ebcd639b6db73d2fbb2013000c7ef983006fa72e93e77e9fe7f2778ee54dc6fa
Sin credenciales: HTTP 401
```

El archivo guarda `aurora:$2y$…`: el usuario y la contraseña **cifrada**, nunca en texto plano. Sin credenciales, el registro responde **401** (no autorizado).

**Ejemplo 2 · Sin login no se sube; con login sí**

```bash
docker build -q -t localhost:5001/aurora/web:1.0.0 . > /dev/null
docker push localhost:5001/aurora/web:1.0.0 2>&1 | tail -n 1
printf 'clave-de-prueba' | docker login localhost:5001 -u aurora --password-stdin
docker push -q localhost:5001/aurora/web:1.0.0
curl -s -u aurora:clave-de-prueba http://localhost:5001/v2/_catalog
docker logout localhost:5001
```

```salida
push access denied, repository does not exist or may require authorization: authorization failed: no basic auth credentials

WARNING! Your credentials are stored unencrypted in '/root/.docker/config.json'.
Configure a credential helper to remove this warning. See
https://docs.docker.com/go/credential-store/

Login Succeeded
localhost:5001/aurora/web:1.0.0
{"repositories":["aurora/web"]}
Removing login credentials for localhost:5001
```

Sin credenciales, `no basic auth credentials`; después de `login`, el `push` pasa. `curl -u` usa las mismas credenciales para la API. El aviso sobre credenciales «sin cifrar» aparece cuando no tienes un *credential helper*: Docker Desktop configura el llavero de tu sistema y no lo verás.

**Ejemplo 3 · Docker Hub y GitHub Container Registry**

Son los mismos comandos con otro registro. No se ejecutan aquí porque requieren tu cuenta; sustituye `TU_USUARIO`.

```text
# Docker Hub (registro docker.io; el nombre no necesita prefijo)
#   Token: Docker Hub → Account settings → Personal access tokens → Read & Write
cat token-dockerhub.txt | docker login -u TU_USUARIO --password-stdin
docker tag aurora/web:1.0.0 TU_USUARIO/aurora-web:1.0.0
docker push TU_USUARIO/aurora-web:1.0.0

# GitHub Container Registry (registro ghcr.io; el usuario va en minúsculas)
#   Token: GitHub → Settings → Developer settings → Personal access tokens → write:packages
cat token-github.txt | docker login ghcr.io -u TU_USUARIO --password-stdin
docker tag aurora/web:1.0.0 ghcr.io/TU_USUARIO/aurora-web:1.0.0
docker push ghcr.io/TU_USUARIO/aurora-web:1.0.0
```

Lo único que cambia es el registro en el nombre y en `docker login`. En el capítulo 14, GitHub Actions hará este `login` y este `push` por ti con un token temporal.

```bash
docker rm -f registro-privado aurora-registro > /dev/null
docker volume rm registro-datos
```

```salida
registro-datos
```

#### Comprueba que funciona

1. Ejecuta el ejemplo 2 y confirma `Login Succeeded` y el catálogo con `aurora/web`.
2. Después del `logout`, intenta `docker pull localhost:5001/aurora/web:1.0.0`: falla, porque este registro exige credenciales también para leer.
3. **Rompe y comprueba · 2 min:** predice qué pasa con una contraseña equivocada. Ejecuta `printf 'otra' | docker login localhost:5001 -u aurora --password-stdin`. Responde con un error `401 Unauthorized` y no guarda nada. Usa la correcta.

**Si no ves eso:** si `docker login` en Docker Hub falla con `unauthorized: incorrect username or password` aunque la contraseña sea correcta, probablemente tienes verificación en dos pasos: necesitas un token, no la contraseña.

**Para ir más allá:** [Registro de Docker (distribution)](https://distribution.github.io/distribution/) · [GitHub Container Registry](https://docs.github.com/es/packages/working-with-a-github-packages-registry/working-with-the-container-registry) · [docker login](https://docs.docker.com/reference/cli/docker/login/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: dk8-tag
pregunta: En docker push miapp:1.2.0, ¿qué es 1.2.0?
opciones:
- El puerto
- [x] La etiqueta (tag) de la imagen, normalmente su versión
- El id del contenedor
- La red
pista: imagen:etiqueta.
paso: Una imagen puede tener varias etiquetas.
paso: El tag suele indicar la versión (1.2.0, latest).
```

```practica
id: dk8-digest
pregunta: ¿Qué ventaja da referenciar una imagen por su digest (sha256:...) en vez de por tag?
opciones:
- Es más corto
- [x] Es inmutable: siempre apunta exactamente al mismo contenido, aunque muevan el tag
- Ocupa menos
- Permite editarla
pista: Un tag como latest puede cambiar de contenido.
paso: Alguien puede re-publicar otra imagen con el mismo tag.
paso: El digest identifica el contenido exacto, sin ambigüedad.
```
