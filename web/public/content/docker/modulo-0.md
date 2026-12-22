# Módulo 0: Qué es un contenedor, instalación y tu primer `docker run`

**Objetivo:** entender qué problema resuelve Docker, instalarlo, comprobar que funciona y encender tus primeros contenedores: uno que imprime un mensaje, uno con el que conversas por terminal y un servidor web que abres en el navegador.

Todo el curso está probado con **Docker Engine 29.10** y **Docker Compose v5.8**. Todo el curso trabaja en una sola carpeta, `~/labs/docker/aurora`, donde irás armando la pila de la **Tienda Aurora** (una tienda en línea de ejemplo): una API, su base de datos y un servidor web. Cada salida que ves aquí es la que dio la terminal al ejecutar el ejemplo.

**Sigues con:** [Módulo 1: Ciclo de vida: `ps`, `logs`, `exec`, `inspect`, `stop` y `rm`](/curso/docker/1).

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#term)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este curso se trabaja en la **terminal** con sus comandos; los archivos de configuración (`.yaml`, `.json`) se editan en VS Code. Lo que debes instalar está más abajo en este módulo.

## Aprende construyendo

### Tema 1: Qué es Docker: imagen, contenedor y motor · Fundamentos · 30 min

#### Explicación

Imagina que hiciste una aplicación en tu computador con Node 26 y PostgreSQL 18. Se la pasas a un compañero que tiene Node 20 y PostgreSQL 15, y no arranca. En el servidor hay otras versiones y tampoco. Ese es el famoso «en mi máquina sí funciona». **Docker** resuelve ese problema: empaqueta tu aplicación **junto con todo lo que necesita para correr** (el sistema base, las librerías, el lenguaje en la versión exacta) en un paquete que funciona igual en cualquier computador que tenga Docker.

Tres palabras que vas a usar en todo el curso:

- **Imagen:** el paquete. Es una plantilla de solo lectura con los archivos de un sistema mínimo más tu aplicación. Piensa en ella como la receta congelada o el molde. Ejemplos: `alpine:3.25` (un Linux de 8 MB), `nginx:1.30-alpine` (un servidor web).
- **Contenedor:** un proceso vivo que arranca **a partir de una imagen**. De una misma imagen puedes encender diez contenedores; cada uno tiene su propio espacio de archivos, su propia red y sus propios procesos, aislados de los demás y de tu computador.
- **Motor de Docker (daemon `dockerd`):** el programa que corre de fondo en tu máquina y hace el trabajo: descarga imágenes, crea contenedores y los vigila. Tú no le hablas directamente: usas el **cliente** `docker`, el comando de terminal, que le envía tus órdenes al motor.

**¿Y una máquina virtual?** Una máquina virtual (VirtualBox, VMware) simula un computador completo con su propio sistema operativo entero: pesa gigas y tarda en arrancar. Un contenedor **no trae su propio núcleo** (kernel): usa el núcleo de Linux de la máquina que lo ejecuta y solo aísla los procesos. Por eso arranca en milisegundos y pesa megas. En Windows y macOS, Docker Desktop crea por dentro una máquina virtual Linux pequeña y ahí corren tus contenedores; tú no lo notas.

Por qué funciona: Linux tiene dos herramientas del núcleo que Docker aprovecha. Los **namespaces** hacen que un proceso solo vea sus propios archivos, procesos y red; los **cgroups** limitan cuánta memoria y CPU puede gastar. Un contenedor es, literalmente, un proceso normal de Linux encerrado con esas dos herramientas. Lo verás por dentro en el capítulo 17.

#### Ejemplos

```animacion
dk00-imagen-contenedor
```

![Captura real: docker version responde con el cliente y el motor (Server), ambos en 29.10.1](./figures/m00-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Cliente `docker` | Es el comando con el que le das órdenes al motor | No tienes cómo pedir nada: `command not found` |
| Motor `dockerd` | Descarga imágenes y crea y vigila contenedores | `Cannot connect to the Docker daemon`: el cliente no tiene a quién hablarle |
| Imagen | Es el molde con todo lo que la aplicación necesita | No hay de dónde arrancar un contenedor |

Más ejemplos, de a un escalón:

**Ejemplo 1 · ¿Quién responde?**

`docker version` muestra dos bloques: **Client** (el comando que escribiste) y **Server** (el motor). Si ves los dos, el cliente sí logró hablar con el motor.

```bash
docker version --format 'Cliente: {{.Client.Version}} · Motor: {{.Server.Version}}'
```

```salida
Cliente: 29.10.1 · Motor: 29.10.1
```

`--format` filtra la respuesta con una plantilla: `{{.Client.Version}}` saca solo ese dato. Sin `--format` verías el informe completo, con el bloque `containerd` y `runc`, las dos piezas que por debajo del motor arrancan los contenedores.

**Ejemplo 2 · Lo que el motor tiene guardado**

`docker info` describe el estado del motor. Con `--format` pedimos cuántos contenedores existen y cuántas imágenes hay descargadas.

```bash
docker info --format 'Contenedores: {{.Containers}} · Imágenes: {{.Images}} · Sistema: {{.OperatingSystem}}'
```

```salida
Contenedores: 0 · Imágenes: 15 · Sistema: Ubuntu 24.04.5 LTS
```

Los números de tu máquina serán otros: dependen de lo que hayas descargado antes. Lo importante es que responde.

**Ejemplo 3 · Una imagen, dos contenedores**

De la imagen `alpine:3.25` arrancamos dos contenedores. Cada uno escribe su **nombre de máquina** (`hostname`): son distintos porque cada contenedor tiene su propio espacio aislado. `--rm` borra el contenedor apenas termina.

```bash
docker run --rm alpine:3.25 hostname
docker run --rm alpine:3.25 hostname
```

```salida
444bce1d6b48
088a305f349e
```

Los dos nombres son identificadores aleatorios que Docker le da a cada contenedor. Misma imagen, dos procesos distintos.

#### Comprueba que funciona

1. Ejecuta `docker version`. Debes ver un bloque **Client** y otro **Server**. Si solo aparece Client y al final dice `Cannot connect to the Docker daemon at unix:///var/run/docker.sock. Is the docker daemon running?`, el motor está apagado: abre Docker Desktop (Windows y macOS) o enciéndelo con `sudo systemctl start docker` (Linux).
2. Ejecuta dos veces `docker run --rm alpine:3.25 hostname` y comprueba que salen dos nombres distintos.
3. **Rompe y comprueba · 2 min:** predice qué pasa si le pides una imagen que no existe. Ejecuta `docker run --rm alpine:9.99 hostname`. Verás `Unable to find image 'alpine:9.99' locally` y luego un `Error response from daemon`: el motor buscó en tu caché, fue al registro, no encontró esa etiqueta y no pudo crear nada. Vuelve a `alpine:3.25` y funciona otra vez.

**Si no ves eso:** si `docker` responde `permission denied while trying to connect to the docker API` en Linux, tu usuario no está en el grupo `docker`. Ejecuta `sudo usermod -aG docker $USER`, cierra la sesión y vuelve a entrar.

---

### Tema 2: Instalar Docker y el primer `hello-world` · Fundamentos · 30 min

#### Explicación

Docker se instala distinto según tu sistema, pero el resultado es el mismo: el cliente `docker` y un motor encendido.

| Sistema | Qué instalar | Cómo |
|---|---|---|
| Windows 10/11 | Docker Desktop (usa WSL 2) | `winget install -e --id Docker.DockerDesktop`, reinicia y ábrelo una vez |
| macOS (Intel o Apple Silicon) | Docker Desktop | `brew install --cask docker`, luego ábrelo desde Aplicaciones una vez |
| Ubuntu / Debian | Docker Engine | El script oficial: `curl -fsSL https://get.docker.com \| sh`, después `sudo usermod -aG docker $USER` y vuelve a iniciar sesión |

Docker Desktop trae todo junto: motor, cliente, Compose (capítulo 6) y Buildx (capítulo 12). En Linux, el script oficial instala lo mismo como paquetes del sistema.

**Qué pasa cuando escribes `docker run hello-world`:**

1. El cliente le pide al motor que ejecute la imagen `hello-world`.
2. El motor la busca en tu máquina. La primera vez no está, así que la **descarga** (*pull*) de **Docker Hub**, el registro público de imágenes.
3. El motor **crea** un contenedor a partir de la imagen y lo **arranca**.
4. El programa de adentro imprime su mensaje; el motor lo transmite al cliente y el cliente a tu terminal. El programa termina y el contenedor se detiene.

La segunda vez el paso 2 no ocurre: la imagen ya quedó guardada en tu máquina (la **caché de imágenes**).

#### Ejemplos

```animacion
dk00-hello-world
```

![Captura real: docker run hello-world descarga la imagen la primera vez y muestra «Hello from Docker!»](./figures/m00-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `docker run` | Crea un contenedor a partir de una imagen y lo arranca | Tendrías que hacer `pull`, `create` y `start` por separado |
| Docker Hub | Registro público de donde salen las imágenes oficiales | Sin internet ni registro, la primera descarga falla |
| Caché local de imágenes | Guarda lo descargado para no bajarlo otra vez | Cada `run` volvería a descargar todo |

Más ejemplos, de a un escalón:

**Ejemplo 1 · El primer contenedor de tu vida**

Crea la carpeta del curso y ejecuta la imagen de prueba oficial.

```bash
mkdir -p ~/labs/docker/aurora && cd ~/labs/docker/aurora
docker run hello-world
```

```salida
Unable to find image 'hello-world:latest' locally
latest: Pulling from library/hello-world
4f55086f7dd0: Pulling fs layer
4f55086f7dd0: Download complete
4f55086f7dd0: Pull complete
d5e71e642bf5: Download complete
Digest: sha256:8c1bdbe92e92a6c632bd8ece95b3547a40c7607df1e44fd91f649a030a4abdd1
Status: Downloaded newer image for hello-world:latest

Hello from Docker!
This message shows that your installation appears to be working correctly.

To generate this message, Docker took the following steps:
 1. The Docker client contacted the Docker daemon.
 2. The Docker daemon pulled the "hello-world" image from the Docker Hub.
    (amd64)
 3. The Docker daemon created a new container from that image which runs the
    executable that produces the output you are currently reading.
 4. The Docker daemon streamed that output to the Docker client, which sent it
    to your terminal.

To try something more ambitious, you can run an Ubuntu container with:
 $ docker run -it ubuntu bash

Share images, automate workflows, and more with a free Docker ID:
 https://hub.docker.com/

For more examples and ideas, visit:
 https://docs.docker.com/get-started/
```

Lee el mensaje: describe con sus palabras los cuatro pasos de arriba. Las tres primeras líneas (`Unable to find image…`, `Pulling from…`, `Status: Downloaded…`) solo salen la primera vez.

**Ejemplo 2 · La segunda vez ya no descarga**

```bash
docker run hello-world | head -n 2
```

```salida

Hello from Docker!
```

Sin líneas de descarga: la imagen salió de la caché. `| head -n 2` corta la salida a sus dos primeras líneas para no repetir todo el mensaje.

**Ejemplo 3 · Lo que quedó en tu máquina**

`docker images` lista las imágenes descargadas; `docker ps -a` lista los contenedores, **también los detenidos** (`-a` = *all*). Como ejecutamos `hello-world` dos veces sin `--rm`, quedaron dos contenedores detenidos.

```bash
docker images hello-world --format '{{.Repository}}:{{.Tag}}'
docker ps -a --filter ancestor=hello-world --format '{{.Image}} · {{.Status}}'
```

```salida
hello-world:latest
hello-world · Exited (0) Less than a second ago
hello-world · Exited (0) Less than a second ago
```

`Exited (0)` significa que el programa terminó bien (código de salida 0). Los contenedores detenidos no gastan CPU, pero sí un poco de disco. Bórralos:

```bash
docker container prune -f
docker ps -a --filter ancestor=hello-world --format '{{.Image}} · {{.Status}}'
```

```salida
Deleted Containers:
50652e2a611b823f33c78066e762b19b55ff88fda56c66990f564f35f4420aa7
6a868f6fa36fe0be23bb7ac5923b766c72a846f499b6a4e2a075abcf6d847de0

Total reclaimed space: 8.192kB
```

`prune` borra **todos** los contenedores detenidos, lista sus identificadores y dice cuánto espacio liberó. El segundo comando ya no imprime nada: no queda ningún contenedor de `hello-world`.

#### Comprueba que funciona

1. Ejecuta `docker run hello-world` y busca la línea `Hello from Docker!`.
2. Ejecútalo otra vez y confirma que ya no aparecen las líneas de descarga.
3. **Rompe y comprueba · 2 min:** predice qué dice Docker si escribes mal el nombre de la imagen. Ejecuta `docker run helo-world`. Verás `Unable to find image 'helo-world:latest' locally` y después un `Error response from daemon` que dice que no la encontró (`not found`): el motor buscó en Docker Hub una imagen con ese nombre y no existe. Corrige el nombre y vuelve a funcionar.

**Si no ves eso:** en Windows, si Docker Desktop dice que WSL 2 no está instalado, abre PowerShell como administrador, ejecuta `wsl --install`, reinicia y abre Docker Desktop otra vez.

---

### Tema 3: Tu primer contenedor interactivo · Fundamentos · 35 min

#### Explicación

`hello-world` imprime y se apaga. Ahora vamos a **entrar** a un contenedor y usarlo como si fuera un Linux recién instalado. Para eso `docker run` necesita dos banderas:

- **`-i` (interactivo):** mantiene abierta la entrada del contenedor para que reciba lo que escribes.
- **`-t` (terminal):** le asigna una terminal, para que veas el prompt y los colores.

Se usan juntas como `-it`. El último argumento es el programa que se ejecuta adentro: con `sh` abres la consola de Alpine.

Regla de oro de los contenedores: **un contenedor vive mientras vive su proceso principal**. Si escribes `exit`, la consola `sh` termina y el contenedor se detiene. Todo lo que creaste adentro (archivos, paquetes instalados) se queda en **ese** contenedor detenido; si lo borras, desaparece. Un contenedor nuevo de la misma imagen arranca limpio. Por eso los datos importantes nunca se guardan dentro del contenedor (capítulo 4).

Por qué funciona así: la imagen es de solo lectura. Al crear un contenedor, Docker le pone encima una **capa escribible** propia. Lo que escribes va a esa capa; la imagen original no cambia nunca.

#### Ejemplos

```animacion
dk00-interactivo
```

![Captura real: dentro de alpine:3.25 el prompt cambia a «/ #», ps muestra solo dos procesos y exit devuelve a tu terminal](./figures/m00-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `-i` | Envía lo que escribes al proceso del contenedor | El contenedor no recibe tus comandos y `sh` termina enseguida |
| `-t` | Le da una terminal: prompt, colores, teclas | No ves el prompt `/ #` y la consola se siente rota |
| `--rm` | Borra el contenedor cuando termina | Se acumulan contenedores detenidos |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Entrar a Alpine**

```text
docker run -it --rm alpine:3.25 sh
```

Tu prompt cambia a `/ #`: ya estás **dentro** del contenedor, como usuario `root` de ese Linux mínimo. Escribe estos comandos uno por uno:

```text
cat /etc/alpine-release
ps
whoami
exit
```

Esto vio la terminal (la captura de arriba es esta misma sesión):

```salida
/ # cat /etc/alpine-release
3.25.0
/ # ps
PID   USER     TIME  COMMAND
    1 root      0:00 sh
    8 root      0:00 ps
/ # whoami
root
/ # exit
```

Fíjate en `ps`: solo hay **dos** procesos, y `sh` tiene el **PID 1**. Tu computador tiene cientos de procesos, pero el contenedor solo ve los suyos: eso es el aislamiento de los namespaces. Al escribir `exit`, el PID 1 termina y con él el contenedor.

**Ejemplo 2 · Un comando sin entrar**

No siempre necesitas la consola: puedes pasar el comando directamente. Aquí `-it` sobra porque no vas a escribir nada.

```bash
docker run --rm alpine:3.25 sh -c 'echo "Hola desde $(hostname)"; ls / | head -n 5'
```

```salida
Hola desde 0ac140e407dd
bin
dev
etc
home
lib
```

`sh -c '…'` ejecuta varios comandos en una sola línea dentro del contenedor.

**Ejemplo 3 · Lo que escribes no sobrevive a un contenedor nuevo**

Creamos un archivo en un contenedor y lo buscamos en otro de la misma imagen.

```bash
docker run --rm alpine:3.25 sh -c 'echo secreto > /nota.txt; cat /nota.txt'
docker run --rm alpine:3.25 cat /nota.txt
```

```salida
secreto
cat: can't open '/nota.txt': No such file or directory
```

El primer contenedor sí ve su archivo; el segundo arranca limpio desde la imagen y la nota no existe. Esto no es un error: es justo lo que hace a los contenedores predecibles.

#### Comprueba que funciona

1. Entra con `docker run -it --rm alpine:3.25 sh`, ejecuta `ps` y comprueba que `sh` tiene el PID 1.
2. Sal con `exit` y ejecuta `docker ps -a --filter ancestor=alpine:3.25`: la lista sale vacía porque `--rm` borró el contenedor.
3. **Rompe y comprueba · 2 min:** predice qué pasa sin `-it`. Ejecuta `docker run --rm alpine:3.25 sh`. Vuelves a tu terminal al instante: sin `-i`, `sh` no tiene de dónde leer comandos, termina y el contenedor se apaga. Agrega `-it` de nuevo y la consola se queda esperando.

**Si no ves eso:** en Git Bash de Windows, `-it` puede fallar con `the input device is not a TTY`. Antepón `winpty` (`winpty docker run -it --rm alpine:3.25 sh`) o usa PowerShell.

---

### Tema 4: Un servidor web en un contenedor: `-d` y `-p` · Fundamentos · 40 min

#### Explicación

Los contenedores de verdad casi nunca son consolas: son **servidores** que corren por horas. Para eso hay dos banderas nuevas:

- **`-d` (*detached*, en segundo plano):** el contenedor arranca y te devuelve la terminal de inmediato. Docker imprime el identificador del contenedor.
- **`-p 8080:80` (publicar un puerto):** el contenedor tiene su propia red aislada, así que su puerto 80 no es tu puerto 80. `-p PUERTO_TU_MÁQUINA:PUERTO_CONTENEDOR` abre un túnel: lo que llega al 8080 de tu máquina entra al 80 del contenedor. **Izquierda = tu máquina, derecha = contenedor.**

Y **`--name web`** le da un nombre fijo, para no tener que copiar el identificador en cada comando.

Para administrarlo: `docker ps` lista los contenedores **encendidos**, `docker logs web` muestra lo que el servidor imprimió, `docker stop web` lo apaga con cortesía (le pide terminar y espera hasta 10 s) y `docker rm web` lo borra.

#### Ejemplos

```animacion
dk00-servidor
```

![Captura real: la página de bienvenida de Nginx servida desde el contenedor «web» en http://localhost:8080](./figures/m00-tema4-ej1.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `-d` | Deja el servidor corriendo y te devuelve la terminal | La terminal queda ocupada con los registros de Nginx |
| `-p 8080:80` | Conecta el 8080 de tu máquina con el 80 del contenedor | El navegador no llega: `Connection refused` |
| `--name web` | Nombre fijo para `logs`, `stop` y `rm` | Docker inventa un nombre al azar y tienes que buscarlo |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Nginx en segundo plano**

`nginx:1.30-alpine` es la imagen oficial del servidor web Nginx, versión estable 1.30, sobre Alpine.

```bash
docker run -d --name web -p 8080:80 nginx:1.30-alpine
docker ps --filter name=web --format 'table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}'
```

```salida
825a16e85cbfbb20ece44003601705987db2bb938a38a3a25c304ee879f889ac
NAMES     IMAGE               STATUS        PORTS
web       nginx:1.30-alpine   Up 1 second   0.0.0.0:8080->80/tcp
```

La primera línea larga es el identificador completo del contenedor. `0.0.0.0:8080->80/tcp` confirma el túnel: cualquier dirección de tu máquina en el 8080 llega al 80 del contenedor. Abre `http://localhost:8080` en el navegador: verás la página de la captura.

**Ejemplo 2 · Pedirle la página desde la terminal**

`curl` hace la misma petición que el navegador. `-s` quita la barra de progreso y `-i` muestra también las cabeceras.

```bash
curl -si http://localhost:8080 | head -n 2
curl -s http://localhost:8080 | grep '<h1>'
```

```salida
HTTP/1.1 200 OK
Server: nginx/1.30.9
<h1>Welcome to nginx!</h1>
```

`200 OK` significa que el servidor respondió bien, y `Server: nginx/1.30.9` dice quién respondió: el Nginx de adentro del contenedor.

**Ejemplo 3 · Leer lo que pasó y apagar**

Cada petición queda en el registro de Nginx. `docker logs` lo muestra; `--tail 2` deja solo las dos últimas líneas.

```bash
docker logs --tail 2 web
docker stop web
docker ps -a --filter name=web --format '{{.Names}} · {{.Status}}'
docker rm web
```

```salida
172.17.0.1 - - [15/Dec/2026:01:52:36 +0000] "GET / HTTP/1.1" 200 896 "-" "curl/8.5.0" "-"
172.17.0.1 - - [15/Dec/2026:01:52:36 +0000] "GET / HTTP/1.1" 200 896 "-" "curl/8.5.0" "-"
web
web · Exited (0) Less than a second ago
web
```

Las dos líneas `GET / HTTP/1.1" 200` son tus dos `curl`. Después de `stop`, el contenedor sigue existiendo pero detenido (`Exited`); `rm` lo borra y Docker responde con su nombre.

#### Comprueba que funciona

1. Arranca Nginx con `docker run -d --name web -p 8080:80 nginx:1.30-alpine` y abre `http://localhost:8080`: debe salir «Welcome to nginx!».
2. Ejecuta `docker logs web` después de recargar la página: aparece una línea `GET /` por cada recarga.
3. **Rompe y comprueba · 2 min:** predice qué pasa si inviertes el puerto. Borra el contenedor (`docker rm -f web`) y arráncalo con `-p 80:8080`. Ahora `curl http://localhost:8080` responde `Connection refused` (o `Couldn't connect to server`): publicaste el 80 de tu máquina hacia un 8080 del contenedor donde nadie escucha. Bórralo y vuelve a `-p 8080:80`.

**Si no ves eso:** si `docker run` dice `Bind for 0.0.0.0:8080 failed: port is already allocated`, otro programa ya usa tu 8080. Usa otro puerto a la izquierda (`-p 8081:80`) y abre `http://localhost:8081`. Si dice `Conflict. The container name "/web" is already in use`, ya existe un contenedor llamado `web`: bórralo con `docker rm -f web`.

**Para ir más allá:** [Docker Docs: Get started](https://docs.docker.com/get-started/) · [Instalar Docker Engine](https://docs.docker.com/engine/install/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: dk0-contenedor
pregunta: ¿Qué empaqueta un contenedor?
opciones:
- Un sistema operativo completo con su propio kernel
- [x] La aplicación y todas sus dependencias, compartiendo el kernel del host
- Solo el código fuente
- Una máquina virtual
pista: Es más ligero que una máquina virtual.
paso: Una VM lleva su propio sistema operativo completo.
paso: Un contenedor comparte el kernel del host y solo empaqueta app + dependencias.
```

```practica
id: dk0-run
pregunta: ¿Qué comando crea y arranca un contenedor a partir de una imagen?
texto: docker run
pista: "Run" = correr.
paso: La imagen es la plantilla; el contenedor es su instancia en ejecución.
paso: docker run <imagen> crea y arranca esa instancia.
```
