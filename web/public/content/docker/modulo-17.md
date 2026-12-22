# Módulo 17: Docker por dentro: namespaces, cgroups, overlayfs, OCI y containerd

**Objetivo:** entender qué es de verdad un contenedor, viéndolo con tus propios ojos: un proceso normal de Linux al que el núcleo le da una **vista aislada** (namespaces), un **techo de recursos** (cgroups) y un **sistema de archivos por capas** (overlayfs); empaquetado en un formato estándar (**OCI**) y arrancado por una cadena de programas (**dockerd → containerd → runc**). Con esto, cualquier comportamiento raro de Docker deja de ser magia.

**Vienes de:** [Módulo 16: Producción: reinicios, apagado ordenado, logs, secretos y el motor](/curso/docker/16).

**Sigues con:** [Módulo 18: Diagnóstico avanzado y mantenimiento](/curso/docker/18).

Trabajas en `~/labs/docker/aurora/dentro`. Todo se inspecciona **desde contenedores**, así que funciona igual en Linux y en Docker Desktop (Mac o Windows, donde Docker corre dentro de una máquina virtual Linux). Cada salida es la que dio Docker Engine 29.10 (containerd 2.4, runc 1.5) al ejecutar el ejemplo.

## Aprende construyendo

### Tema 1: Namespaces: la vista aislada de un proceso · Experto · 40 min

#### Explicación

Un contenedor **no es una máquina virtual**: no tiene su propio núcleo. Es un proceso del sistema al que el núcleo de Linux le da **namespaces** (espacios de nombres): cada uno aísla una cosa que el proceso puede ver.

| Namespace | Qué aísla | Lo que ves dentro del contenedor |
|---|---|---|
| `pid` | Los números de proceso | Tu programa es el PID 1 y no ves los procesos del sistema |
| `net` | Interfaces, IP, puertos | Su propia IP y su propio `localhost` |
| `mnt` | Los puntos de montaje | Su propio sistema de archivos raíz |
| `uts` | El nombre de la máquina | `hostname` es el ID del contenedor |
| `ipc` | Memoria compartida entre procesos | Solo la suya |
| `user` | Los usuarios | (Opcional) `root` dentro puede ser un usuario normal fuera |
| `cgroup` | La vista de los cgroups | Solo sus propios límites (tema 2) |

Cada namespace tiene un número (un *inode*) que se ve en `/proc/<pid>/ns/`. Dos procesos con el mismo número **comparten** ese namespace.

Docker permite **compartir** namespaces a propósito: `--pid=host` usa el de la máquina (herramientas de diagnóstico), y `--network container:<nombre>` usa la red de otro contenedor. Este último es exactamente cómo funciona un **Pod de Kubernetes**: varios contenedores que comparten la red y se hablan por `localhost`.

#### Ejemplos

```animacion
dk17-namespaces
```

![Captura real: dentro del contenedor ps muestra solo el PID 1 y ps, el namespace pid es distinto al de la máquina, y un contenedor con --network container:web lee nginx en localhost](./figures/m17-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Namespace `pid` | El contenedor no ve ni puede señalar procesos ajenos | Un `kill` dentro podría tocar procesos del servidor |
| Namespace `net` | Cada contenedor tiene su red y sus puertos | Dos contenedores no podrían usar el mismo puerto 80 |
| `--network container:x` | Contenedores que comparten `localhost` | Un ayudante (*sidecar*) tendría que ir por la red |

Más ejemplos, de a un escalón:

**Ejemplo 1 · El contenedor solo se ve a sí mismo**

```bash
mkdir -p ~/labs/docker/aurora/dentro && cd ~/labs/docker/aurora/dentro
docker run --rm --hostname aurora-caja alpine:3.25 sh -c 'ps; echo "hostname: $(hostname)"'
```

```salida
PID   USER     TIME  COMMAND
    1 root      0:00 sh -c ps; echo "hostname: $(hostname)"
    7 root      0:00 ps
hostname: aurora-caja
```

Dos procesos en todo el «sistema»: el `sh` como PID 1 y el `ps`. El nombre de la máquina es el que le dimos.

**Ejemplo 2 · Comparar namespaces con la máquina**

`readlink /proc/self/ns/pid` muestra el número del namespace `pid` del proceso que lo ejecuta. Con `--pid=host` el contenedor usa el de la máquina.

```bash
docker run --rm alpine:3.25 readlink /proc/self/ns/pid
docker run --rm --pid=host alpine:3.25 readlink /proc/self/ns/pid
docker run --rm --pid=host alpine:3.25 sh -c '[ "$(ps | wc -l)" -gt 10 ] && echo "con --pid=host: más de 10 procesos visibles"'
```

```salida
pid:[4026532266]
pid:[4026531836]
con --pid=host: más de 10 procesos visibles
```

Números distintos: namespaces distintos. Con `--pid=host` el contenedor ve todos los procesos de la máquina (o de la máquina virtual de Docker Desktop). Por eso `--pid=host` es una opción de diagnóstico, no para aplicaciones.

**Ejemplo 3 · Compartir la red como un Pod**

Un contenedor auxiliar entra en el namespace de red de un Nginx y lo consulta por `localhost`.

```bash
docker rm -f aurora-web > /dev/null 2>&1 || true
docker run -d --name aurora-web nginx:1.30-alpine > /dev/null
sleep 1
docker run --rm --network container:aurora-web alpine:3.25 sh -c 'wget -qO- localhost | grep -o "<title>.*</title>"'
docker run --rm alpine:3.25 sh -c 'wget -qO- -T 2 localhost 2>&1 | tail -n 1'
docker rm -f aurora-web > /dev/null
```

```salida
<title>Welcome to nginx!</title>
wget: can't connect to remote host (127.0.0.1): Connection refused
```

Con la red compartida, `localhost` es el Nginx. Sin compartirla, `localhost` es el propio contenedor, donde no escucha nadie.

#### Comprueba que funciona

1. Ejecuta `docker run --rm alpine:3.25 ls -l /proc/self/ns` y cuenta los namespaces del proceso.
2. Ejecuta `docker run --rm --network host alpine:3.25 ip addr | grep -c inet` y compáralo con el mismo comando sin `--network host`: con la red de la máquina ves todas sus interfaces.
3. **Rompe y comprueba · 2 min:** predice qué pasa si dos contenedores normales quieren hablarse por `localhost`. Arranca `aurora-web` otra vez y, desde otro contenedor **sin** `--network container:`, pide `wget -qO- localhost`: `Connection refused`. Para eso existen las redes de Docker (capítulo 5) o el namespace compartido.

**Si no ves eso:** si `ps` dentro del contenedor muestra muchos procesos, revisa que no hayas usado `--pid=host`.

---

### Tema 2: cgroups: el techo de recursos · Experto · 40 min

#### Explicación

Los namespaces deciden **qué ve** un proceso; los **cgroups** (*control groups*) deciden **cuánto puede usar**: memoria, CPU, número de procesos, disco. Cada opción de recursos de `docker run` (capítulo 9) se convierte en **un número escrito en un archivo** del sistema de cgroups, que el núcleo hace cumplir:

| Opción de Docker | cgroup v2 (`/sys/fs/cgroup/…`) | cgroup v1 (`/sys/fs/cgroup/…`) |
|---|---|---|
| `--memory 256m` | `memory.max` | `memory/memory.limit_in_bytes` |
| `--cpus 0.5` | `cpu.max` (cuota y periodo) | `cpu/cpu.cfs_quota_us` y `cpu.cfs_period_us` |
| `--pids-limit 20` | `pids.max` | `pids/pids.max` |

Hay dos versiones: **cgroup v2** (la actual: Docker Desktop, Ubuntu 22.04+, Debian 11+) y **cgroup v1** (sistemas más viejos). `docker info` dice cuál usa tu motor. Las cifras son las mismas; cambian los nombres de los archivos, y el script de este tema lee el que corresponda.

`--cpus 0.5` significa: en cada **periodo** de 100 000 microsegundos (100 ms), el contenedor puede usar como máximo **50 000** de CPU. `--pids-limit` pone un techo al número de procesos: la defensa contra una *fork bomb* (un programa que se copia sin fin hasta tumbar la máquina).

#### Ejemplos

```animacion
dk17-cgroups
```

![Captura real: el script lee del cgroup del contenedor 268435456 bytes de memoria, una cuota de CPU de 50000 sobre 100000 y un máximo de 20 procesos](./figures/m17-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `--memory` → `memory.max` | El núcleo no deja pasar del techo (y mata con 137) | Un contenedor se come la RAM de todos |
| `--cpus` → cuota/periodo | Reparto justo de la CPU | Un bucle infinito acapara todos los núcleos |
| `--pids-limit` → `pids.max` | Un techo de procesos | Una *fork bomb* tumba el servidor |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Qué versión de cgroups usa tu motor**

```bash
cd ~/labs/docker/aurora/dentro
docker info --format 'cgroup v{{.CgroupVersion}} · controlador: {{.CgroupDriver}}'
```

```salida
cgroup v1 · controlador: cgroupfs
```

**Ejemplo 2 · Los límites, escritos en archivos**

`dentro/cgroups.sh`

```bash
#!/bin/sh
# Lee los límites del contenedor desde el sistema de cgroups (v2 o v1)
if [ -f /sys/fs/cgroup/memory.max ]; then
  echo "cgroup v2"
  echo "memoria (bytes): $(cat /sys/fs/cgroup/memory.max)"
  echo "cpu (cuota periodo): $(cat /sys/fs/cgroup/cpu.max)"
  echo "procesos: $(cat /sys/fs/cgroup/pids.max)"
else
  echo "cgroup v1"
  echo "memoria (bytes): $(cat /sys/fs/cgroup/memory/memory.limit_in_bytes)"
  echo "cpu (cuota periodo): $(cat /sys/fs/cgroup/cpu/cpu.cfs_quota_us) $(cat /sys/fs/cgroup/cpu/cpu.cfs_period_us)"
  echo "procesos: $(cat /sys/fs/cgroup/pids/pids.max)"
fi
```

```bash
docker run --rm --memory 256m --cpus 0.5 --pids-limit 20 -v "$PWD/cgroups.sh":/cgroups.sh:ro alpine:3.25 sh /cgroups.sh
```

```salida
cgroup v1
memoria (bytes): 268435456
cpu (cuota periodo): 50000 100000
procesos: 20
```

`268435456` bytes son exactamente 256 MiB (256 × 1024 × 1024), y `50000 100000` es medio núcleo. Docker no hace nada más que escribir esos números: el núcleo los hace cumplir.

**Ejemplo 3 · El techo de procesos frena una ráfaga de procesos**

Un contenedor con un máximo de 10 procesos intenta lanzar 20 en segundo plano.

```bash
docker run --rm --pids-limit 10 alpine:3.25 sh -c 'for i in $(seq 20); do sleep 30 & done; echo "lancé los 20"'; echo "código de salida: $?"
```

```salida
sh: line 0: can't fork: Resource temporarily unavailable
código de salida: 2
```

Al llegar al techo, el núcleo niega crear más procesos (`can't fork`) y el script falla. La máquina ni se entera.

#### Comprueba que funciona

1. Ejecuta el script del ejemplo 2 sin ninguna opción de recursos: verás `max` (v2) o un número enorme (v1), que significa «sin límite».
2. Arranca `docker run -d --name cpu --cpus 0.5 alpine:3.25 sh -c 'while :; do :; done'` y mira `docker stats --no-stream cpu`: el uso se queda alrededor del 50 %. Bórralo después.
3. **Rompe y comprueba · 2 min:** predice qué pasa si pides más memoria de la que permite el límite. Ejecuta `docker run --rm --memory 64m alpine:3.25 sh -c 'cat /dev/zero | head -c 200m | tail > /dev/null'; echo $?`: el núcleo mata el proceso por pasar del techo (`Killed`) y el código es 137.

**Si no ves eso:** si el script dice `No such file or directory`, tu sistema usa una distribución de archivos distinta; ejecuta `docker run --rm alpine:3.25 ls /sys/fs/cgroup` para ver qué hay.

---

### Tema 3: Imágenes por capas y overlayfs: copiar al escribir · Experto · 40 min

#### Explicación

Una imagen es una pila de **capas de solo lectura** (capítulo 3). Cuando arrancas un contenedor, Docker pone encima una **capa de escritura**, vacía y propia de ese contenedor, y une todo con **overlayfs**, un sistema de archivos del núcleo que muestra varias carpetas como una sola:

- **`lowerdir`**: las capas de la imagen, de solo lectura, compartidas por todos los contenedores de esa imagen.
- **`upperdir`**: la capa de escritura del contenedor.
- **`merged`**: la vista unida, que es lo que el contenedor ve como `/`.

Reglas de **copiar al escribir** (*copy-on-write*):

- **Leer** un archivo de la imagen no copia nada.
- **Modificar** un archivo de la imagen lo copia primero a `upperdir` y se modifica esa copia; el original queda intacto en la imagen.
- **Borrar** un archivo de la imagen crea en `upperdir` una marca de borrado (*whiteout*) que lo oculta.

Por eso cien contenedores de la misma imagen no ocupan cien veces la imagen, y por eso **borrar en una capa posterior del `Dockerfile` no reduce el tamaño** (el archivo sigue en la capa de abajo; capítulo 3). `docker diff` muestra la capa de escritura: `A` (agregado), `C` (cambiado), `D` (borrado).

Con el almacén de imágenes de **containerd** (Docker Engine 29 y Docker Desktop reciente), las capas las gestiona el *snapshotter* `overlayfs` de containerd.

#### Ejemplos

```animacion
dk17-overlay
```

![Captura real: la raíz del contenedor es un montaje overlay con lowerdir del snapshotter de containerd, y docker diff muestra A, C y D tras crear, modificar y borrar archivos](./figures/m17-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Capas de solo lectura compartidas | Cien contenedores comparten una sola copia de la imagen | Cada contenedor ocuparía la imagen entera |
| Capa de escritura por contenedor | Los cambios de uno no afectan a otros | Un contenedor podría romper la imagen de todos |
| Whiteout al borrar | El archivo se oculta sin tocar la imagen | Borrar dentro modificaría la imagen original |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La raíz del contenedor es un overlay**

```bash
cd ~/labs/docker/aurora/dentro
docker info --format 'almacenamiento: {{.Driver}}'
docker run --rm alpine:3.25 sh -c "grep ' / ' /proc/mounts" | grep -o '^overlay / overlay\|lowerdir=[^:]*\|io.containerd.snapshotter.v1.overlayfs' | sort -u | cut -c 1-70
```

```salida
almacenamiento: overlayfs
io.containerd.snapshotter.v1.overlayfs
lowerdir=/var/lib/docker/containerd/daemon/io.containerd.snapshotter.v
overlay / overlay
```

**Ejemplo 2 · Copiar al escribir con `docker diff`**

Dentro del contenedor creamos un archivo, modificamos uno de la imagen y borramos otro.

```bash
docker rm -f aurora-capas > /dev/null 2>&1 || true
docker run -d --name aurora-capas alpine:3.25 sh -c 'echo "pedido 1001" > /tmp/pedido.txt; echo "# Aurora" >> /etc/profile; rm /etc/motd; sleep 300' > /dev/null
sleep 1
docker diff aurora-capas
```

```salida
C /tmp
A /tmp/pedido.txt
C /etc
C /etc/profile
D /etc/motd
```

`A` el archivo nuevo, `C` las carpetas tocadas y `/etc/profile` modificado (copiado a la capa de escritura), `D` el archivo borrado (el *whiteout*).

**Ejemplo 3 · La imagen no se enteró**

```bash
docker run --rm alpine:3.25 sh -c 'ls /etc/motd; tail -n 1 /etc/profile'
docker rm -f aurora-capas > /dev/null
```

```salida
/etc/motd
unset script
```

Un contenedor nuevo de la misma imagen tiene `/etc/motd` y `/etc/profile` originales: los cambios vivían solo en la capa de escritura de `aurora-capas`, y se fueron con él.

#### Comprueba que funciona

1. Ejecuta los ejemplos y relaciona cada línea de `docker diff` con un comando del contenedor.
2. Ejecuta `docker container ls -s` con `aurora-capas` en marcha: la columna `SIZE` es la capa de escritura (pocos bytes), y entre paréntesis, el tamaño virtual con la imagen.
3. **Rompe y comprueba · 2 min:** predice si borrar un archivo grande en una capa posterior achica la imagen. Construye una imagen con `RUN dd if=/dev/zero of=/grande bs=1M count=20` y luego `RUN rm /grande`, y mira `docker history`: la capa del `dd` sigue pesando `21MB` aunque el archivo ya no exista. Solo un `RUN` que crea y borra en el mismo paso (o una etapa multi-stage) evita ese peso.

**Si no ves eso:** si `docker info` dice `overlay2` en vez de `overlayfs`, tu motor usa el almacén de imágenes clásico (no el de containerd); el mecanismo es el mismo y las rutas cambian a `/var/lib/docker/overlay2`.

---

### Tema 4: OCI, containerd y runc: quién arranca tu contenedor · Experto · 40 min

#### Explicación

**OCI** (*Open Container Initiative*) define dos estándares que hacen que las imágenes y los contenedores no dependan de Docker:

- **Image spec**: una imagen es un **índice** (lista de plataformas), un **manifiesto** por plataforma (lista de capas), un **config** (JSON con `Cmd`, `Env`, usuario…) y las **capas** (archivos `.tar` comprimidos). Todo se identifica por su **digest** `sha256`. Cualquier herramienta que entienda OCI (Docker, Podman, Kubernetes, containerd) puede usar la misma imagen.
- **Runtime spec**: cómo arrancar un contenedor a partir de una carpeta y un `config.json` con namespaces, cgroups y montajes.

La cadena que ejecuta un `docker run`:

1. **`docker`** (el CLI) le habla a **`dockerd`** por la API.
2. **`dockerd`** le pide a **`containerd`** que cree el contenedor (containerd gestiona imágenes, capas y ciclo de vida; Kubernetes lo usa directamente, sin `dockerd`).
3. **`containerd`** lanza un **`containerd-shim`** por contenedor, que llama a **`runc`**.
4. **`runc`** crea los namespaces y cgroups (temas 1 y 2), monta el overlay (tema 3), ejecuta tu proceso **y se va**. El *shim* se queda vigilando el proceso, por eso puedes reiniciar `dockerd` sin matar contenedores (`live-restore`, capítulo 16).

#### Ejemplos

```animacion
dk17-oci
```

![Captura real: docker save produce una imagen OCI con index.json y blobs, el manifiesto de linux/amd64 lista su config y su capa, y en los procesos de la máquina aparecen dockerd, containerd y un containerd-shim por contenedor](./figures/m17-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Formato OCI | Una imagen sirve en Docker, Podman y Kubernetes | Cada herramienta tendría su formato |
| Digest `sha256` | El contenido se identifica por su huella | Una etiqueta podría apuntar a algo distinto sin que lo notes |
| `containerd-shim` | El contenedor no depende de que `dockerd` siga vivo | Reiniciar el motor mataría todos los contenedores |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Los componentes del motor**

```bash
cd ~/labs/docker/aurora/dentro
docker version --format '{{range .Server.Components}}{{.Name}} {{.Version}}{{"\n"}}{{end}}'
docker info --format 'runtime por defecto: {{.DefaultRuntime}}'
```

```salida
Engine 29.10.1
containerd v2.4.2
runc 1.5.3
docker-init 0.19.0

runtime por defecto: runc
```

`docker-init` es `tini`, el PID 1 que pone `--init` (capítulo 16).

**Ejemplo 2 · Una imagen OCI por dentro**

`docker save` exporta la imagen en formato OCI. La recorremos con un script de Python: del índice al manifiesto de `linux/amd64`, y de ahí a su config y sus capas.

`dentro/explorar_oci.py`

```python
import json
import sys
from pathlib import Path

raiz = Path(sys.argv[1])


def blob(digest):
    """Lee un blob por su digest: blobs/sha256/<hash>."""
    return json.loads((raiz / "blobs" / "sha256" / digest.split(":")[1]).read_text())


indice = json.loads((raiz / "index.json").read_text())
lista = blob(indice["manifests"][0]["digest"])  # el índice de plataformas de la imagen
print("plataformas:", ", ".join(
    f'{m["platform"]["os"]}/{m["platform"]["architecture"]}' + (f'/{m["platform"]["variant"]}' if "variant" in m["platform"] else "")
    for m in lista["manifests"] if m["platform"]["os"] != "unknown"))

amd64 = next(m for m in lista["manifests"] if m["platform"]["architecture"] == "amd64")
manifiesto = blob(amd64["digest"])
print("config:", manifiesto["config"]["mediaType"])
for capa in manifiesto["layers"]:
    print("capa:", capa["mediaType"], f'{capa["size"] / 1024 / 1024:.1f} MB')

config = blob(manifiesto["config"]["digest"])
print("Cmd:", config["config"]["Cmd"])
```

```bash
rm -rf oci && mkdir oci
docker save alpine:3.25 -o alpine.tar && tar -xf alpine.tar -C oci && rm alpine.tar
ls oci
docker run --rm -v "$PWD":/trabajo -w /trabajo python:3.14-slim python explorar_oci.py oci
```

```salida
blobs
index.json
manifest.json
oci-layout
plataformas: linux/amd64, linux/arm/v6, linux/arm/v7, linux/arm64/v8, linux/386, linux/ppc64le, linux/riscv64, linux/s390x
config: application/vnd.oci.image.config.v1+json
capa: application/vnd.oci.image.layer.v1.tar+gzip 3.7 MB
Cmd: ['/bin/sh']
```

La etiqueta `alpine:3.25` apunta a un índice con una imagen por plataforma (capítulo 12). La de `amd64` es un config JSON más **una sola capa** comprimida: todo Alpine en menos de 4 MB.

**Ejemplo 3 · La cadena de procesos en marcha**

Con `--pid=host` (tema 1) vemos los procesos de la máquina mientras corren dos contenedores.

```bash
docker run -d --name aurora-uno alpine:3.25 sleep 300 > /dev/null
docker run -d --name aurora-dos alpine:3.25 sleep 300 > /dev/null
docker run --rm --pid=host alpine:3.25 sh -c 'ps -o comm | grep -E "^(dockerd|containerd|containerd-shim)$" | sort | uniq -c'
docker rm -f aurora-uno aurora-dos > /dev/null
```

```salida
      1 containerd
      3 containerd-shim
      1 dockerd
```

Un `dockerd`, un `containerd` y un `containerd-shim` por cada contenedor en marcha (los dos `sleep` y el propio `ps`). `runc` no aparece: ya terminó su trabajo.

#### Comprueba que funciona

1. Ejecuta el ejemplo 2 con `nginx:1.30-alpine` en vez de `alpine:3.25`: verás varias capas en lugar de una.
2. Compara el digest del manifiesto de `amd64` con `docker buildx imagetools inspect alpine:3.25` (necesita internet): es el mismo.
3. **Rompe y comprueba · 2 min:** predice qué pasa si un blob cambia aunque sea un byte. Ejecuta `sha256sum oci/blobs/sha256/* | head -n 2`: cada huella coincide con el nombre del archivo. Copia uno, agrégale un byte (`cp oci/blobs/sha256/<uno> /tmp/b && echo x >> /tmp/b && sha256sum /tmp/b`): la huella es otra por completo. Como las imágenes se piden y se verifican por digest, `docker pull` descarta cualquier blob cuya huella no coincida: una capa alterada en el camino nunca se ejecuta.

**Si no ves eso:** si el script dice `KeyError: 'platform'`, guardaste una imagen de una sola plataforma (sin índice de plataformas): construida en local, por ejemplo. Prueba con una imagen descargada de Docker Hub.

**Para ir más allá:** [Namespaces (man7)](https://man7.org/linux/man-pages/man7/namespaces.7.html) · [cgroups v2](https://docs.kernel.org/admin-guide/cgroup-v2.html) · [OverlayFS](https://docs.kernel.org/filesystems/overlayfs.html) · [OCI image spec](https://github.com/opencontainers/image-spec) · [containerd](https://containerd.io/docs/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: dk17-namespaces
pregunta: ¿Qué tecnología del kernel AÍSLA lo que un contenedor "ve" (procesos, red, montajes)?
texto: namespaces
pista: "Espacios de nombres" del kernel Linux.
paso: Los contenedores comparten el kernel pero deben verse aislados.
paso: Los namespaces aíslan su vista de procesos, red y sistema de archivos.
```

```practica
id: dk17-cgroups
pregunta: ¿Qué tecnología del kernel LIMITA los recursos (CPU, memoria) de un contenedor?
texto: cgroups
pista: "Control groups".
paso: Aislar la vista no limita el consumo.
paso: Los cgroups imponen cuánta CPU y memoria puede usar.
```
