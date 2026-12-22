# Módulo 10: Seguridad I: sin root, capabilities y solo lectura

**Objetivo:** endurecer los contenedores de la Tienda Aurora como en una auditoría real: que no corran como `root`, que solo tengan los privilegios de Linux (capabilities) que de verdad usan, que su sistema de archivos sea de solo lectura y que no puedan ganar privilegios nuevos; y entender por qué montar el socket de Docker en un contenedor equivale a darle el control de la máquina.

**Vienes de:** [Módulo 9: Depuración y recursos: memoria, CPU, registros y eventos](/curso/docker/9).

**Sigues con:** [Módulo 11: Seguridad II: vulnerabilidades, SBOM, Hadolint y firma](/curso/docker/11).

Trabajas en `~/labs/docker/aurora/seguridad`; todos los archivos están completos aquí, así que puedes empezar con la carpeta vacía. Cada salida es la que dio Docker Engine 29.10 al ejecutar el ejemplo.

## Aprende construyendo

### Tema 1: No correr como `root` · Intermedio · 40 min

#### Explicación

Por defecto, el proceso de un contenedor corre como **`root`** (usuario 0). Es el `root` **del contenedor**, aislado por los namespaces, pero sigue siendo el mismo usuario 0 del núcleo de tu máquina. Si alguien encuentra una falla en tu aplicación (o en el núcleo, o en Docker) y logra salir del contenedor, sale como `root`. Además, un `root` dentro puede modificar cualquier archivo del contenedor: instalar herramientas, cambiar binarios, leer todo.

La regla de oro es **correr como un usuario sin privilegios**:

- **`USER nombre`** en el `Dockerfile`: desde esa línea, los `RUN` y el proceso del contenedor usan ese usuario. Las imágenes oficiales de Node traen ya el usuario **`node`** (uid 1000); en otras imágenes lo creas con `adduser` (Alpine) o `useradd` (Debian).
- **`COPY --chown=node:node`**: los archivos copiados quedan a nombre de ese usuario, si la aplicación necesita escribirlos.
- **`docker run --user 1000:1000`**: cambia el usuario al arrancar, sin tocar la imagen.

¿Y los puertos bajos? En Linux, normalmente solo `root` puede escuchar en puertos menores que 1024. Docker relaja esa regla dentro de cada contenedor (pone `net.ipv4.ip_unprivileged_port_start=0`), así que en Docker un usuario normal sí puede abrir el 80. Pero en otros entornos (Podman sin privilegios, Kubernetes con políticas estrictas) no siempre es así, por eso la convención es que la aplicación escuche en un puerto alto, como 3000 u 8080, y el 80 o el 443 lo ponga `-p` o el proxy.

#### Ejemplos

```animacion
dk10-sin-root
```

![Captura real: la imagen aurora/api-segura responde whoami node y no puede escribir en /etc, mientras la versión sin USER corre como root](./figures/m10-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `USER node` | El proceso corre con un usuario sin privilegios | Una falla en la aplicación le da al atacante un `root` |
| `COPY --chown` | Los archivos que la aplicación debe escribir son suyos | `EACCES: permission denied` al escribir |
| Puerto alto (3000, 8080) | Funciona sin privilegios en cualquier entorno, no solo en Docker | En Podman o Kubernetes estrictos, `EACCES` al abrir el puerto 80 |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La API y dos Dockerfiles**

`seguridad/server.mjs`

```js
// API mínima para probar el endurecimiento: responde quién la ejecuta
import http from 'node:http';
import os from 'node:os';

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
  // os.userInfo() dice con qué usuario corre el proceso
  res.end(JSON.stringify({ tienda: 'Tienda Aurora', usuario: os.userInfo().username, uid: process.getuid() }) + '\n');
});

// 3000: un puerto alto que un usuario sin privilegios puede abrir
server.listen(3000, '0.0.0.0', () => console.log('API escuchando en el puerto 3000'));
process.on('SIGTERM', () => server.close(() => process.exit(0)));
```

`seguridad/Dockerfile.root`

```dockerfile
# ✘ Sin USER: el proceso corre como root
FROM node:26-alpine
WORKDIR /app
COPY server.mjs .
CMD ["node", "server.mjs"]
```

`seguridad/Dockerfile`

```dockerfile
FROM node:26-alpine
WORKDIR /app
# Los archivos son de node, pero solo para leerlos: la aplicación no necesita escribirlos
COPY --chown=node:node server.mjs .
# Desde aquí todo corre como node (uid 1000), el usuario sin privilegios que trae la imagen
USER node
EXPOSE 3000
CMD ["node", "server.mjs"]
```

```bash
mkdir -p ~/labs/docker/aurora/seguridad && cd ~/labs/docker/aurora/seguridad
docker build -q -f Dockerfile.root -t aurora/api-root:1.0 .
docker build -q -t aurora/api-segura:1.0 .
docker run --rm aurora/api-root:1.0 whoami
docker run --rm aurora/api-segura:1.0 whoami
```

```salida
sha256:b3c0c0aeeada5888ae090d139cc4df1b85cd144d44422ca8ac92069f73129587
sha256:f976850a8970dca5cb1ef5ebb9dd05857bf5c6ed257639bc51a78c1c6e5be15b
root
node
```

**Ejemplo 2 · Qué puede hacer cada uno**

```bash
docker run --rm aurora/api-root:1.0 sh -c 'echo "127.0.0.1 banco.com" >> /etc/hosts && echo "root: modificó /etc/hosts"'
docker run --rm aurora/api-segura:1.0 sh -c 'echo "127.0.0.1 banco.com" >> /etc/hosts' || true
docker run --rm aurora/api-segura:1.0 ls -l /app/server.mjs
```

```salida
root: modificó /etc/hosts
sh: line 0: can't create /etc/hosts: Permission denied
-rw-r--r--    1 node     node           658 Dec 15 03:57 /app/server.mjs
```

Como `root`, cualquiera que controle el proceso puede redirigir dominios, instalar herramientas o cambiar binarios. Como `node`, el sistema se lo impide.

**Ejemplo 3 · Probar la API en caliente**

```bash
docker run -d --name api-segura -p 3000:3000 aurora/api-segura:1.0
sleep 1
curl -s http://localhost:3000/
docker top api-segura -o user,pid,args
docker rm -f api-segura
```

```salida
c455f62cd88d91783c7bd534ed05e9c8061e9570af91eeb876f9231a33fa4988
{"tienda":"Tienda Aurora","usuario":"node","uid":1000}
USER                PID                 COMMAND
ubuntu              8888                node server.mjs
api-segura
```

La API responde igual, y `docker top` muestra el proceso con el usuario que en **tu máquina** tiene el uid 1000 (aquí se llama `ubuntu`; en la tuya puede ser tu propio usuario o solo el número): no es `root` ni dentro ni fuera.

#### Comprueba que funciona

1. Construye las dos imágenes y compara `whoami` en cada una.
2. Ejecuta `docker image inspect aurora/api-segura:1.0 --format '{{.Config.User}}'`: debe decir `node`. Es la forma rápida de auditar una imagen ajena.
3. **Rompe y comprueba · 2 min:** predice si el `USER` de la imagen es definitivo. Ejecuta `docker run --rm --user 0 aurora/api-segura:1.0 whoami`. Responde `root`: quien arranca el contenedor puede cambiar el usuario. Por eso una auditoría revisa también cómo se ejecuta (`docker inspect` del contenedor, el `compose.yaml` o el manifiesto de Kubernetes), no solo el `Dockerfile`.

**Si no ves eso:** si `--user nombre` responde `unable to find user`, la imagen no tiene ese usuario en su `/etc/passwd` (`alpine:3.25` no trae `node`): usa el número (`--user 1000:1000`) o crea el usuario en el `Dockerfile`.

---

### Tema 2: Capabilities: solo los privilegios que usas · Intermedio · 40 min

#### Explicación

En Linux, el poder de `root` no es una sola cosa: está partido en unas cuarenta **capabilities** (capacidades), cada una un privilegio concreto: `CAP_CHOWN` (cambiar el dueño de archivos), `CAP_NET_BIND_SERVICE` (abrir puertos menores que 1024), `CAP_NET_RAW` (paquetes de red crudos, como los de `ping`), `CAP_SYS_ADMIN` (casi todo lo demás), etc.

Docker ya le quita a cada contenedor las más peligrosas y le deja unas catorce por defecto. Lo profesional es **quitarlas todas** y devolver solo las que la aplicación necesita:

- **`--cap-drop ALL`**: ninguna capability.
- **`--cap-add NOMBRE`**: devuelve una concreta.
- En Compose: `cap_drop: [ALL]` y `cap_add: [...]`.

¿Cómo sabes cuáles necesita? Lo práctico: quitar todas, arrancar y leer el error. Nginx, por ejemplo, arranca como `root` y luego cambia a su usuario `nginx`: para eso necesita `CHOWN`, `SETUID` y `SETGID`. No necesita `NET_BIND_SERVICE` para el puerto 80, porque Docker ya permite los puertos bajos dentro del contenedor (tema 1). Mejor aún es usar imágenes diseñadas para no necesitar ninguna: **`nginxinc/nginx-unprivileged`** corre como usuario normal en el puerto 8080 y funciona con `--cap-drop ALL`.

Las capabilities efectivas de un proceso se ven en `/proc/1/status`, en la línea `CapEff`: un número en hexadecimal donde cada bit es una capability. `0000000000000000` = ninguna.

#### Ejemplos

```animacion
dk10-capabilities
```

![Captura real: nginx:1.30-alpine con --cap-drop ALL falla con chown Operation not permitted, mientras nginx-unprivileged arranca y responde 200 sin ninguna capability](./figures/m10-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `--cap-drop ALL` | Ningún privilegio de `root` sobra en el contenedor | Una falla puede usar capacidades que tu aplicación nunca necesitó |
| `--cap-add` mínimo | Devuelve solo lo imprescindible | Con todas quitadas, programas como Nginx no arrancan |
| Imagen sin privilegios | No necesita ninguna capability | Tienes que mantener una lista de excepciones |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Las capabilities por defecto y sin ninguna**

```bash
docker run --rm alpine:3.25 grep CapEff /proc/1/status
docker run --rm --cap-drop ALL alpine:3.25 grep CapEff /proc/1/status
docker run --rm --cap-drop ALL alpine:3.25 chown nobody /etc/hosts || true
```

```salida
CapEff:	00000000a80425fb
CapEff:	0000000000000000
chown: /etc/hosts: Operation not permitted
```

Incluso siendo `root` dentro del contenedor, sin `CAP_CHOWN` no puede cambiar el dueño de un archivo: `Operation not permitted`.

**Ejemplo 2 · Nginx: quitar todo, devolver lo justo**

```bash
docker run --rm --cap-drop ALL nginx:1.30-alpine 2>&1 | grep emerg | head -n 1
docker run -d --name web-justo --cap-drop ALL --cap-add CHOWN --cap-add SETUID --cap-add SETGID -p 8081:80 nginx:1.30-alpine
sleep 1
curl -s -o /dev/null -w 'Con 3 capabilities: HTTP %{http_code}\n' http://localhost:8081/
docker rm -f web-justo
```

```salida
2026/12/15 04:09:44 [emerg] 1#1: chown("/var/cache/nginx/client_temp", 101) failed (1: Operation not permitted)
e114768e2d28f115706ed7086b1c2c117caac3f7092c4566b8ed505b65570b88
Con 3 capabilities: HTTP 200
web-justo
```

**Ejemplo 3 · Una imagen que no necesita ninguna**

`nginxinc/nginx-unprivileged` es la variante oficial de Nginx que corre como usuario normal y escucha en el 8080.

```bash
docker run -d --name web-sin-privilegios --cap-drop ALL -p 8082:8080 nginxinc/nginx-unprivileged:1.30-alpine
sleep 1
curl -s -o /dev/null -w 'Sin capabilities: HTTP %{http_code}\n' http://localhost:8082/
docker exec web-sin-privilegios sh -c 'whoami; grep CapEff /proc/1/status'
docker rm -f web-sin-privilegios
```

```salida
e1b4e14f657bd74bf4c512c61f5cad6ae48af5d6ec83346db075f4442cdcf019
Sin capabilities: HTTP 200
nginx
CapEff:	0000000000000000
web-sin-privilegios
```

Corre como `nginx`, con `CapEff` en cero, y sirve igual. Es la forma recomendada en producción.

#### Comprueba que funciona

1. Ejecuta el ejemplo 2 y confirma que con las tres capabilities Nginx responde 200.
2. Arranca la API del tema 1 con `--cap-drop ALL` (`docker run -d --name api-caps --cap-drop ALL -p 3000:3000 aurora/api-segura:1.0`) y pide `curl -s http://localhost:3000/`: funciona sin ninguna capability, porque corre como `node` en el 3000. Bórrala después.
3. **Rompe y comprueba · 2 min:** predice qué pasa si devuelves solo `CHOWN`. Ejecuta `docker run --rm --cap-drop ALL --cap-add CHOWN nginx:1.30-alpine`. Ahora pasa el `chown` pero falla el siguiente paso: `setgid(101) failed (1: Operation not permitted)`, porque Nginx no puede cambiar a su grupo sin `SETGID`. El proceso maestro sigue vivo, pero sus trabajadores no pueden arrancar: el sitio no responde. Así se descubre, error por error, la lista mínima. Detenlo con Ctrl+C.

**Si no ves eso:** si `--cap-add` responde `unknown capability`, revisa el nombre: se escribe sin el prefijo `CAP_` (`NET_BIND_SERVICE`, no `CAP_NET_BIND_SERVICE`), aunque Docker acepta las dos formas en versiones recientes.

---

### Tema 3: Sistema de archivos de solo lectura · Intermedio · 35 min

#### Explicación

Un atacante que entra a un contenedor suele intentar **escribir**: bajar una herramienta, modificar un script, dejar una puerta trasera. Si el sistema de archivos del contenedor es de **solo lectura**, nada de eso funciona.

- **`--read-only`**: la capa escribible del contenedor se monta de solo lectura. La aplicación tiene que vivir con lo que trae la imagen.
- **`--tmpfs /ruta`** (capítulo 4): las pocas carpetas donde la aplicación **sí** necesita escribir (temporales, caché, el archivo con su número de proceso) van en memoria, que además se borra al detener el contenedor.
- **Volúmenes** para los datos que deben persistir (capítulo 4).
- En Compose: `read_only: true` y `tmpfs: [...]`.

El método es el mismo de las capabilities: activar `--read-only`, arrancar, leer el error (`Read-only file system`) y darle un `tmpfs` solo a esa carpeta.

#### Ejemplos

```animacion
dk10-solo-lectura
```

![Captura real: Nginx con --read-only falla al crear /var/cache/nginx; con tmpfs para /var/cache/nginx y /run responde 200 y un intento de escribir en /usr/share/nginx/html es rechazado](./figures/m10-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `--read-only` | Nadie puede modificar los archivos del contenedor | Un atacante deja herramientas o cambia tu código |
| `--tmpfs` justo donde hace falta | La aplicación escribe solo en carpetas temporales en memoria | La aplicación no arranca: `Read-only file system` |
| `read_only` en Compose | La regla queda escrita junto al servicio | Depende de que alguien se acuerde de la bandera |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Nginx de solo lectura: el error**

```bash
docker run --rm --read-only nginx:1.30-alpine 2>&1 | grep emerg | head -n 1
```

```salida
2026/12/15 04:09:50 [emerg] 1#1: mkdir() "/var/cache/nginx/client_temp" failed (30: Read-only file system)
```

Nginx necesita escribir en `/var/cache/nginx` (archivos temporales) y en `/run` (su número de proceso).

**Ejemplo 2 · Solo lectura con dos tmpfs**

```bash
docker run -d --name web-ro --read-only --tmpfs /var/cache/nginx --tmpfs /run -p 8083:80 nginx:1.30-alpine
sleep 1
curl -s -o /dev/null -w 'Solo lectura: HTTP %{http_code}\n' http://localhost:8083/
docker exec web-ro sh -c 'echo hackeado > /usr/share/nginx/html/index.html' || true
docker exec web-ro sh -c 'echo temporal > /run/prueba.txt && cat /run/prueba.txt'
docker rm -f web-ro
```

```salida
b0510680cdacb47327b32eecae81fbe3d36ba5cb7c67c7fd18ec959e934c52a1
Solo lectura: HTTP 200
sh: can't create /usr/share/nginx/html/index.html: Read-only file system
temporal
web-ro
```

La página no se puede alterar; solo las dos carpetas en memoria aceptan escritura.

**Ejemplo 3 · Todo junto en Compose**

La API del tema 1 con los tres candados: usuario sin privilegios (lo trae la imagen), ninguna capability y solo lectura.

`seguridad/compose.yaml`

```yaml
# La API de la Tienda Aurora endurecida
services:
  api:
    build: .
    image: aurora/api-segura:1.0
    ports:
      - "3000:3000"
    read_only: true              # capa del contenedor de solo lectura
    tmpfs:
      - /tmp                     # el único lugar donde puede escribir, en memoria
    cap_drop: [ALL]              # ningún privilegio de root
    security_opt:
      - no-new-privileges:true   # tema 4: no puede ganar privilegios después de arrancar
```

```bash
cd ~/labs/docker/aurora/seguridad
docker compose up -d 2>&1 | grep -c Started
sleep 1
curl -s http://localhost:3000/
docker inspect seguridad-api-1 --format 'Solo lectura: {{.HostConfig.ReadonlyRootfs}} · Capabilities quitadas: {{.HostConfig.CapDrop}} · Opciones: {{.HostConfig.SecurityOpt}}'
docker compose down 2>&1 | grep -c Removed
```

```salida
1
{"tienda":"Tienda Aurora","usuario":"node","uid":1000}
Solo lectura: true · Capabilities quitadas: [ALL] · Opciones: [no-new-privileges:true]
2
```

#### Comprueba que funciona

1. Ejecuta el ejemplo 2 y confirma que la página no se deja modificar.
2. Levanta el `compose.yaml` del ejemplo 3 y entra con `docker compose exec api sh`: intenta `touch /app/x` (falla) y `touch /tmp/x` (funciona).
3. **Rompe y comprueba · 2 min:** predice qué pasa si quitas el `tmpfs` de `/run` en el ejemplo 2. Arranca con `--read-only --tmpfs /var/cache/nginx` solamente y mira `docker logs`. Nginx falla con `open() "/run/nginx.pid" failed (30: Read-only file system)`. Devuélvele el `tmpfs` de `/run`.

**Si no ves eso:** si tu aplicación de Node falla con `EROFS: read-only file system`, busca en el mensaje la ruta que intenta escribir y dale un `tmpfs` o un volumen solo a esa carpeta.

---

### Tema 4: `no-new-privileges`, el socket de Docker y `--privileged` · Intermedio · 40 min

#### Explicación

Quedan tres temas que se ven en cualquier auditoría:

**1. `no-new-privileges`.** En Linux, un programa con el bit **setuid** se ejecuta con los permisos de su dueño, no de quien lo lanza: así `passwd` puede cambiar tu contraseña aunque tú no seas `root`. Si una imagen trae por error un binario setuid de `root`, un usuario sin privilegios puede convertirse en `root` con él. **`--security-opt no-new-privileges`** prohíbe que cualquier proceso del contenedor gane privilegios después de arrancar: el setuid deja de tener efecto.

**2. Nunca montar `/var/run/docker.sock`.** El socket es la puerta de entrada al motor de Docker. Un contenedor con `-v /var/run/docker.sock:/var/run/docker.sock` puede pedirle al motor **cualquier cosa**: ver y detener todos los contenedores, leer sus variables (contraseñas incluidas) y crear un contenedor con todo el disco de la máquina montado. Montar el socket equivale a darle `root` de tu máquina. Solo lo usan herramientas que de verdad administran Docker (y conviene ponerles un proxy que filtre qué pueden pedir).

**3. Nunca `--privileged` para «arreglar» un error.** `--privileged` devuelve **todas** las capabilities, quita los filtros de seguridad y le da acceso a todos los dispositivos de la máquina. Casi siempre el error se resolvía con una capability concreta o un montaje.

#### Ejemplos

```animacion
dk10-privilegios
```

![Captura real: con el socket de Docker montado, un contenedor lista los contenedores de la máquina y lee la contraseña de otro contenedor](./figures/m10-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `no-new-privileges` | Un binario setuid no puede convertir al usuario en `root` | Una imagen descuidada deja una escalera a `root` |
| No montar `docker.sock` | El contenedor no puede controlar el motor | Un contenedor comprometido controla toda la máquina |
| No usar `--privileged` | Los demás candados siguen activos | Todos los candados de este capítulo desaparecen de golpe |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Un binario setuid olvidado**

Esta imagen tiene un error a propósito: una copia de `node` con el bit setuid de `root`.

`seguridad/Dockerfile.setuid`

```dockerfile
FROM node:26-alpine
# ✘ Error a propósito: una copia de node con el bit setuid de root (chmod u+s)
RUN cp /usr/local/bin/node /usr/local/bin/node-root && chmod u+s /usr/local/bin/node-root
USER node
```

`process.geteuid()` devuelve el **uid efectivo**: con qué permisos corre el proceso de verdad.

```bash
cd ~/labs/docker/aurora/seguridad
docker build -q -f Dockerfile.setuid -t aurora/setuid:prueba .
docker run --rm aurora/setuid:prueba sh -c 'echo "usuario: $(id -u)"; node-root -e "console.log(\"node-root corre con uid efectivo\", process.geteuid())"'
docker run --rm --security-opt no-new-privileges aurora/setuid:prueba sh -c 'echo "usuario: $(id -u)"; node-root -e "console.log(\"node-root corre con uid efectivo\", process.geteuid())"'
```

```salida
sha256:39c235de3faa19a1975b999fd7e99305ad395bca3c42675b159095b8f2fd03cd
usuario: 1000
node-root corre con uid efectivo 0
usuario: 1000
node-root corre con uid efectivo 1000
```

Sin la opción, el usuario 1000 se volvió `root` (uid efectivo 0) solo con ejecutar ese binario. Con `no-new-privileges`, el setuid no tiene efecto.

**Ejemplo 2 · Lo que ve un contenedor con el socket**

Arrancamos una «base» con su contraseña en una variable y, aparte, un contenedor con el socket montado. `docker:29-cli` es la imagen oficial con el cliente `docker`.

```bash
docker run -d --name base-privada -e POSTGRES_PASSWORD=clave-super-secreta alpine:3.25 sleep 300
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock docker:29-cli docker ps --format '{{.Names}}'
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock docker:29-cli docker inspect base-privada --format '{{range .Config.Env}}{{println .}}{{end}}' | grep PASSWORD
docker rm -f base-privada
```

```salida
e1ff5e2d3894e86e7123d7c58fa55aba749d2165e5804a86916a1dcabe82157a
blissful_lalande
base-privada
POSTGRES_PASSWORD=clave-super-secreta
base-privada
```

Desde dentro de un contenedor, con el socket, se listan los contenedores de la máquina y se lee la contraseña de otro. El mismo acceso permitiría detenerlos o crear uno con todo el disco de la máquina montado.

**Ejemplo 3 · `--privileged` desarma todo**

```bash
docker run --rm --cap-drop ALL alpine:3.25 grep CapEff /proc/1/status
docker run --rm --privileged alpine:3.25 grep CapEff /proc/1/status
docker run --rm --privileged alpine:3.25 sh -c 'ls /dev | wc -l'
docker run --rm alpine:3.25 sh -c 'ls /dev | wc -l'
```

```salida
CapEff:	0000000000000000
CapEff:	000001fffeffffff
111
14
```

Con `--privileged` el contenedor tiene **todas** las capabilities (todos los bits en 1) y ve muchos más dispositivos de la máquina que un contenedor normal.

#### Comprueba que funciona

1. Ejecuta el ejemplo 1 y compara el uid efectivo con y sin `no-new-privileges`.
2. Busca binarios setuid en una imagen con `docker run --rm --user root aurora/setuid:prueba find / -perm -4000 -type f 2>/dev/null`: aparece `/usr/local/bin/node-root`. Haz la misma búsqueda en `aurora/api-segura:1.0`: no aparece nada de tu código.
3. **Rompe y comprueba · 2 min:** predice si `no-new-privileges` estorba a una aplicación normal. Levanta el `compose.yaml` del tema 3 (que ya lo tiene) y pide `curl -s http://localhost:3000/`: responde igual. Una aplicación bien hecha no necesita ganar privilegios, así que esta opción no cuesta nada. Bájalo con `docker compose down`.

**Si no ves eso:** si `docker:29-cli` dice `permission denied` al usar el socket, tu usuario no está en el grupo `docker` (Linux): el contenedor hereda los permisos del archivo del socket.

**Para ir más allá:** [Seguridad del motor de Docker](https://docs.docker.com/engine/security/) · [Capabilities de Linux](https://man7.org/linux/man-pages/man7/capabilities.7.html) · [CIS Docker Benchmark](https://www.cisecurity.org/benchmark/docker)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: dk10-root
pregunta: ¿Por qué conviene que el proceso del contenedor NO corra como root?
opciones:
- Para ir más rápido
- [x] Porque si lo comprometen, limita el daño que el atacante puede hacer
- Porque root no existe en contenedores
- Para usar menos disco
pista: Mínimo privilegio.
paso: root dentro del contenedor tiene amplios permisos.
paso: Con un usuario sin privilegios (USER), una brecha hace menos daño.
```

```practica
id: dk10-readonly
pregunta: Montar el sistema de archivos del contenedor como solo lectura ayuda a...
opciones:
- Acelerar la red
- [x] Reducir la superficie de ataque: un intruso no puede escribir ni modificar binarios
- Guardar más datos
- Compilar más rápido
pista: Si no se puede escribir, cuesta más alterar el contenedor.
paso: Un contenedor comprometido con escritura puede plantar binarios.
paso: Solo lectura (más tmpfs para lo necesario) se lo impide.
```
