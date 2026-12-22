# Módulo 1: Ciclo de vida: `ps`, `logs`, `exec`, `inspect`, `stop` y `rm`

**Objetivo:** manejar un contenedor durante toda su vida: crearlo, arrancarlo, mirar qué hace por dentro, copiarle archivos, apagarlo, reiniciarlo solo cuando se cae y limpiarlo sin dejar basura.

**Vienes de:** [Módulo 0: Qué es un contenedor, instalación y tu primer `docker run`](/curso/docker/0).

**Sigues con:** [Módulo 2: Tu primer Dockerfile desde cero](/curso/docker/2).

Trabajas en `~/labs/docker/aurora`, la carpeta del curso (capítulo 0). Cada salida es la que dio Docker Engine 29.10 al ejecutar el ejemplo; los identificadores y las horas de tu máquina serán otros.

## Aprende construyendo

### Tema 1: Los estados de un contenedor · Fundamentos · 35 min

#### Explicación

En el capítulo 0, `docker run` hizo todo de una vez. En realidad son varios pasos, y cada uno deja al contenedor en un **estado** distinto:

| Estado | Qué significa | Cómo se llega |
|---|---|---|
| `Created` | Existe (tiene nombre, capa escribible y configuración) pero su proceso nunca arrancó | `docker create` |
| `Up` (running) | Su proceso principal está corriendo | `docker start` (o `docker run`) |
| `Exited (N)` | Su proceso terminó; `N` es el **código de salida**: 0 = bien, otro número = error | El proceso acabó, o `docker stop` |
| Borrado | Ya no existe; su capa escribible se perdió | `docker rm` |

`docker run` = `docker create` + `docker start` (y un `pull` antes si hace falta). Separarlos sirve cuando quieres preparar el contenedor ahora y arrancarlo después.

Un contenedor detenido **no se pierde**: conserva su nombre, su configuración y los archivos que escribió. `docker start` lo vuelve a arrancar con todo eso. Solo `docker rm` lo borra de verdad.

¿Cómo apaga Docker un contenedor? `docker stop` le envía al proceso principal la señal **SIGTERM** («termina, por favor»), le da 10 segundos para cerrar ordenado y, si no terminó, le manda **SIGKILL** (lo mata sin aviso). `docker kill` manda SIGKILL de una. Por eso `stop` es lo normal: deja que un servidor termine las peticiones en curso.

#### Ejemplos

```animacion
dk01-estados
```

![Captura real: docker ps -a muestra el mismo contenedor «aurora-web» pasando por Created, Up y Exited (0)](./figures/m01-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `docker create` | Prepara el contenedor sin arrancarlo | Nada se rompe: `run` lo hace por ti, pero no puedes revisarlo antes de encenderlo |
| `docker ps -a` | `ps` solo muestra los encendidos; `-a` muestra todos | Los contenedores detenidos parecen haber desaparecido |
| Código de salida | Dice si el proceso terminó bien (0) o con error | No sabes si un contenedor `Exited` falló o simplemente acabó |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Crear sin arrancar**

```bash
cd ~/labs/docker/aurora
# create prepara el contenedor pero no lo arranca
docker create --name aurora-web -p 8080:80 nginx:1.30-alpine
docker ps -a --filter name=aurora-web --format '{{.Names}} · {{.Status}}'
```

```salida
3cbb83e49e307586e14f97e839c87c1303156c0424045379665340d3a93d31d4
aurora-web · Created
```

`docker create` devuelve el identificador del contenedor nuevo. Su estado es `Created`: existe, pero Nginx no está corriendo y el puerto 8080 todavía no responde.

**Ejemplo 2 · Arrancar, detener y volver a arrancar**

```bash
docker start aurora-web
docker ps -a --filter name=aurora-web --format '{{.Names}} · {{.Status}}'
# stop manda SIGTERM y espera a que Nginx cierre ordenado
docker stop aurora-web
docker ps -a --filter name=aurora-web --format '{{.Names}} · {{.Status}}'
docker start aurora-web
docker ps --filter name=aurora-web --format '{{.Names}} · {{.Status}}'
```

```salida
aurora-web
aurora-web · Up Less than a second
aurora-web
aurora-web · Exited (0) Less than a second ago
aurora-web
aurora-web · Up Less than a second
```

`start` y `stop` responden con el nombre del contenedor. Después del `stop`, el contenedor sigue en la lista (`Exited (0)`); el segundo `start` lo vuelve a encender, con el mismo nombre y el mismo puerto.

**Ejemplo 3 · Un contenedor que termina con error**

`sh -c 'exit 3'` es un programa que termina enseguida con el código 3. `docker inspect` lee el código exacto.

```bash
docker run --name falla alpine:3.25 sh -c 'echo "algo salió mal"; exit 3'
docker ps -a --filter name=falla --format '{{.Names}} · {{.Status}}'
docker inspect falla --format 'Código de salida: {{.State.ExitCode}}'
docker rm falla
```

```salida
algo salió mal
falla · Exited (3) Less than a second ago
Código de salida: 3
falla
```

`Exited (3)`: el contenedor no «se cayó» por culpa de Docker; su programa terminó con error. Ese número es lo primero que miras cuando algo no arranca.

#### Comprueba que funciona

1. Ejecuta el ejemplo 2 completo y comprueba que el estado pasa de `Up` a `Exited (0)` y otra vez a `Up`.
2. Con `aurora-web` encendido, abre `http://localhost:8080`: responde Nginx. Haz `docker stop aurora-web` y recarga: el navegador ya no llega.
3. **Rompe y comprueba · 2 min:** predice qué pasa si intentas borrar un contenedor encendido. Ejecuta `docker rm aurora-web` con el contenedor en `Up`. Verás `cannot remove container "aurora-web": container is running: stop the container before removing or force remove`. Docker te protege de borrar algo vivo: deténlo primero o usa `docker rm -f` si de verdad quieres matarlo y borrarlo.

**Si no ves eso:** si `docker create` dice `Conflict. The container name "/aurora-web" is already in use`, quedó uno de antes: bórralo con `docker rm -f aurora-web` y repite.

---

### Tema 2: Mirar adentro: `logs`, `exec`, `top` e `inspect` · Fundamentos · 40 min

#### Explicación

Un contenedor en segundo plano no se ve. Estas cuatro herramientas te dejan saber qué hace:

- **`docker logs`**: todo lo que el proceso principal escribió en su salida estándar y de error. Por eso las imágenes oficiales envían sus registros a la pantalla y no a archivos. Opciones útiles: `--tail N` (últimas N líneas), `-f` (seguir en vivo, como `tail -f`; sales con Ctrl+C), `--since 5m` (solo los últimos 5 minutos) y `-t` (con la hora de cada línea).
- **`docker exec`**: ejecuta un comando **adicional** dentro de un contenedor que ya está corriendo. `docker exec aurora-web ls /etc/nginx` lista una carpeta; `docker exec -it aurora-web sh` abre una consola adentro. Al salir de esa consola el contenedor **sigue vivo**, porque su proceso principal es Nginx, no tu `sh`.
- **`docker top`**: los procesos que corren dentro del contenedor, vistos desde tu máquina.
- **`docker inspect`**: toda la configuración y el estado en JSON: IP, puertos, variables de entorno, montajes, comando, fecha de arranque. Con `--format` sacas un dato puntual usando plantillas de Go: `{{.State.Status}}`, `{{.NetworkSettings.Networks.bridge.IPAddress}}`, `{{json .Config.Env}}`.

Diferencia clave: `docker run` crea un contenedor **nuevo**; `docker exec` entra a uno **existente**.

#### Ejemplos

```animacion
dk01-mirar-adentro
```

![Captura real: docker exec abre una consola dentro de aurora-web y ps muestra el proceso maestro de Nginx con PID 1 y sus trabajadores](./figures/m01-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `docker logs` | Muestra lo que el proceso imprimió | Depuras a ciegas: no ves el error con el que se cayó |
| `docker exec` | Corre un comando dentro de un contenedor vivo | Tendrías que crear otro contenedor, que no ve los archivos del primero |
| `inspect --format` | Saca un dato exacto de la configuración | Buscas a ojo en cientos de líneas de JSON |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Los registros de Nginx**

Arrancamos Nginx limpio, le hacemos dos peticiones (una a una página que no existe) y leemos el registro.

```bash
docker rm -f aurora-web >/dev/null 2>&1 || true
docker run -d --name aurora-web -p 8080:80 nginx:1.30-alpine
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8080/
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8080/no-existe
docker logs --tail 3 aurora-web
```

```salida
d2bd39cef90418d0e561fc86c85cfe60e649f3d2fa92d2187dcb0e5b572cc030
200
404
172.17.0.1 - - [15/Dec/2026:02:31:51 +0000] "GET / HTTP/1.1" 200 896 "-" "curl/8.5.0" "-"
2026/12/15 02:31:51 [error] 21#21: *2 open() "/usr/share/nginx/html/no-existe" failed (2: No such file or directory), client: 172.17.0.1, server: localhost, request: "GET /no-existe HTTP/1.1", host: "localhost:8080"
172.17.0.1 - - [15/Dec/2026:02:31:51 +0000] "GET /no-existe HTTP/1.1" 404 153 "-" "curl/8.5.0" "-"
```

`-w '%{http_code}'` hace que `curl` imprima solo el código HTTP. En el registro aparecen las dos peticiones con su código, y la línea `[error]` cuenta que Nginx no encontró el archivo `no-existe`. Ese registro llegó a `docker logs` porque la imagen oficial manda sus registros a la pantalla.

**Ejemplo 2 · Ejecutar comandos dentro**

```bash
docker exec aurora-web nginx -v
docker exec aurora-web ls /usr/share/nginx/html
docker exec aurora-web sh -c 'echo "<h1>Tienda Aurora</h1>" > /usr/share/nginx/html/index.html'
curl -s http://localhost:8080/
```

```salida
nginx version: nginx/1.30.9
50x.html
index.html
<h1>Tienda Aurora</h1>
```

Con `exec` cambiamos la página de bienvenida por la nuestra, en caliente, sin reiniciar nada. Ojo: ese cambio vive en la capa escribible de **este** contenedor; si lo borras, se pierde. En el capítulo 2 lo meterás en una imagen propia, que es la forma correcta.

**Ejemplo 3 · Procesos y datos de configuración**

```bash
docker top aurora-web -o pid,comm
docker inspect aurora-web --format 'Estado: {{.State.Status}} · Inicio: {{.State.StartedAt}}'
docker inspect aurora-web --format 'Comando: {{json .Config.Cmd}} · Puertos: {{json .HostConfig.PortBindings}}'
```

```salida
PID                 COMMAND
26494               nginx
26539               nginx
26540               nginx
Estado: running · Inicio: 2026-12-15T02:31:49.386053677Z
Comando: ["nginx","-g","daemon off;"] · Puertos: {"80/tcp":[{"HostIp":"","HostPort":"8080"}]}
```

`docker top` muestra el proceso maestro de Nginx y sus trabajadores, con los números de proceso **de tu máquina** (adentro, el maestro es el PID 1). `inspect` confirma el comando que arrancó (`nginx -g daemon off;`, el que trae la imagen) y el puerto publicado.

#### Comprueba que funciona

1. Recarga `http://localhost:8080` en el navegador tres veces y ejecuta `docker logs --tail 3 aurora-web`: deben salir tres líneas `GET /`.
2. Abre una consola adentro con `docker exec -it aurora-web sh`, ejecuta `ps` y sal con `exit`. Luego `docker ps --filter name=aurora-web`: el contenedor sigue `Up`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si haces `exec` en un contenedor detenido. Ejecuta `docker stop aurora-web` y luego `docker exec aurora-web ls`. Verás `Error response from daemon: container … is not running`: `exec` necesita un proceso principal vivo donde meterse. Arráncalo con `docker start aurora-web` y vuelve a funcionar.

**Si no ves eso:** si `docker exec -it aurora-web bash` dice `exec: "bash": executable file not found in $PATH`, esa imagen no trae `bash` (las imágenes Alpine solo traen `sh`). Usa `sh`.

---

### Tema 3: Copiar archivos y ver qué cambió: `cp` y `diff` · Fundamentos · 30 min

#### Explicación

A veces necesitas sacar un archivo de un contenedor (un registro, un reporte) o meterle uno (una configuración de prueba). **`docker cp`** copia en las dos direcciones, como `cp` pero con el nombre del contenedor delante de la ruta:

- De tu máquina al contenedor: `docker cp archivo.txt aurora-web:/ruta/adentro/`
- Del contenedor a tu máquina: `docker cp aurora-web:/ruta/adentro/archivo.txt .`

Funciona aunque el contenedor esté detenido, porque solo toca su capa escribible.

**`docker diff`** lista qué archivos cambiaron en la capa escribible frente a la imagen: `A` = agregado, `C` = cambiado, `D` = borrado. Es la forma rápida de saber qué tocó alguien a mano dentro de un contenedor, o qué escribe un programa en disco.

Por qué importa: cada cambio que ves en `docker diff` se pierde al borrar el contenedor. Si el cambio es configuración, va en la imagen (capítulo 2); si son datos, van en un volumen (capítulo 4).

#### Ejemplos

```animacion
dk01-cp-diff
```

![Captura real: docker diff aurora-web marca con C la página index.html cambiada y con A la configuración copiada](./figures/m01-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `docker cp` hacia adentro | Mete un archivo sin reconstruir la imagen | Tendrías que pegar el contenido con `exec` y `echo` |
| `docker cp` hacia afuera | Saca reportes y configuraciones para revisarlos | El archivo se pierde al borrar el contenedor |
| `docker diff` | Muestra lo que cambió frente a la imagen | No sabes qué perderás al borrar el contenedor |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Meter una página nueva**

Creamos una página en tu carpeta y la copiamos al contenedor.

`ofertas.html`

```html
<!-- Página de prueba: la copiamos al contenedor con docker cp -->
<!-- meta charset: sin ella el navegador muestra «CafÃ©» en vez de «Café» -->
<meta charset="utf-8">
<h1>Ofertas de la semana</h1>
<p>Café de Huila 500 g: $18.900</p>
```

```bash
docker rm -f aurora-web >/dev/null 2>&1 || true
docker run -d --name aurora-web -p 8080:80 nginx:1.30-alpine
docker cp ofertas.html aurora-web:/usr/share/nginx/html/
curl -s http://localhost:8080/ofertas.html
```

```salida
6cb87455c4526603063f1c2f5ea51397b593e8bbebf057e47201cf088f31c434
<!-- Página de prueba: la copiamos al contenedor con docker cp -->
<!-- meta charset: sin ella el navegador muestra «CafÃ©» en vez de «Café» -->
<meta charset="utf-8">
<h1>Ofertas de la semana</h1>
<p>Café de Huila 500 g: $18.900</p>
```

En un script `docker cp` no imprime nada si todo salió bien; en tu terminal además verás `Successfully copied …` con los bytes copiados. Nginx sirve el archivo de inmediato: lee la carpeta en cada petición.

**Ejemplo 2 · Sacar la configuración de Nginx**

```bash
docker cp aurora-web:/etc/nginx/conf.d/default.conf ./nginx-default.conf
grep -m 2 -E '^\s+(listen|root)' nginx-default.conf
```

```salida
    listen       80;
        root   /usr/share/nginx/html;
```

Ahora tienes la configuración real de la imagen en tu carpeta: dice que Nginx escucha en el puerto 80 y sirve `/usr/share/nginx/html`. La usarás como punto de partida en el capítulo 15.

**Ejemplo 3 · Qué cambió dentro**

```bash
docker exec aurora-web sh -c 'echo "<h1>Tienda Aurora</h1>" > /usr/share/nginx/html/index.html'
docker diff aurora-web | grep html
```

```salida
C /usr/share/nginx/html
C /usr/share/nginx/html/index.html
A /usr/share/nginx/html/ofertas.html
```

`C` sobre la carpeta `html` (algo cambió adentro), `C` sobre `index.html` (lo cambiamos con `exec`) y `A` sobre `ofertas.html` (la agregamos con `cp`). Todo eso desaparece con `docker rm`.

#### Comprueba que funciona

1. Copia `ofertas.html` y ábrela en `http://localhost:8080/ofertas.html`.
2. Ejecuta `docker diff aurora-web` y encuentra la línea `A /usr/share/nginx/html/ofertas.html`.
3. **Rompe y comprueba · 2 min:** predice si la página sobrevive a un contenedor nuevo. Ejecuta `docker rm -f aurora-web`, vuelve a crearlo con el mismo `docker run -d --name aurora-web -p 8080:80 nginx:1.30-alpine` y pide `curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8080/ofertas.html`. Responde `404`: el contenedor nuevo arrancó limpio desde la imagen. Por eso los cambios a mano no sirven para producción.

**Si no ves eso:** si `docker cp` dice `Could not find the file … in container`, revisa la ruta de adentro con `docker exec aurora-web ls /ruta`: debe ser absoluta y existir.

---

### Tema 4: Reinicio automático y limpieza · Fundamentos · 35 min

#### Explicación

Un servidor de verdad no puede quedarse apagado porque su programa se cayó una vez a las 3 a. m. La bandera **`--restart`** le dice al motor qué hacer cuando el proceso principal termina:

| Política | Qué hace |
|---|---|
| `no` (por defecto) | Nada: el contenedor queda `Exited` |
| `on-failure[:N]` | Lo reinicia solo si terminó con error (código distinto de 0), hasta N veces |
| `always` | Lo reinicia siempre; también al reiniciar el motor de Docker o el computador |
| `unless-stopped` | Como `always`, pero no lo revive si tú lo detuviste con `docker stop` |

Para servidores se usa `unless-stopped`: sobrevive a fallas y reinicios de la máquina, pero respeta cuando tú lo apagas a propósito. Docker espera cada vez un poco más entre reintentos (100 ms, 200 ms, 400 ms…) para no saturar la máquina con un programa que falla en bucle.

**Limpieza.** Contenedores detenidos, imágenes viejas y caché de compilación se acumulan y llenan el disco. Las herramientas:

- `docker rm -f NOMBRE`: detiene y borra uno.
- `docker container prune -f`: borra **todos** los contenedores detenidos.
- `docker image prune -f`: borra las imágenes «colgantes» (sin etiqueta, sobras de compilaciones).
- `docker system df`: cuánto espacio usa cada cosa. Lo verás a fondo en el capítulo 18.

#### Ejemplos

```animacion
dk01-reinicio
```

![Captura real: un contenedor con --restart on-failure:3 se reinicia tres veces y queda Exited (1) con RestartCount 3](./figures/m01-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `--restart unless-stopped` | Revive el servidor cuando se cae o se reinicia la máquina | Tras un corte de luz el sitio queda caído hasta que alguien lo arranque |
| `on-failure:3` | Reintenta un número limitado de veces | Un programa roto se reiniciaría para siempre |
| `prune` | Borra en bloque lo que ya no se usa | El disco se llena de contenedores e imágenes viejos |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Un programa que falla y se reintenta**

El contenedor imprime la hora y termina con error. Con `on-failure:3` el motor lo reintenta tres veces.

```bash
docker run -d --name inestable --restart on-failure:3 alpine:3.25 sh -c 'echo "arranco $(date +%T)"; exit 1'
sleep 4
docker logs inestable
docker inspect inestable --format 'Reinicios: {{.RestartCount}} · Estado: {{.State.Status}} · Código: {{.State.ExitCode}}'
docker rm -f inestable
```

```salida
a50c100e73a88507609918c091de6c302cdd34edad0765ae540c24fde2641a01
arranco 02:31:53
arranco 02:31:54
arranco 02:31:54
arranco 02:31:54
Reinicios: 3 · Estado: exited · Código: 1
inestable
```

Cuatro arranques: el original y tres reintentos, todos en un par de segundos. Después el motor se rinde y lo deja `exited` con código 1. Si el programa siguiera fallando sin límite, el motor iría espaciando cada vez más los reintentos.

**Ejemplo 2 · `unless-stopped` respeta tu `stop`**

Matamos el proceso maestro de Nginx desde adentro para simular una caída; luego lo detenemos nosotros.

```bash
docker rm -f aurora-web >/dev/null 2>&1 || true
docker run -d --name aurora-web --restart unless-stopped -p 8080:80 nginx:1.30-alpine
# Simula una caída: termina el proceso principal (PID 1) del contenedor
docker exec aurora-web kill 1
sleep 2
docker inspect aurora-web --format 'Tras la caída → Reinicios: {{.RestartCount}} · Estado: {{.State.Status}}'
docker stop aurora-web
sleep 2
docker inspect aurora-web --format 'Tras docker stop → Estado: {{.State.Status}}'
```

```salida
f9ae0ecb4cac42dde47ff6bbd4bf59c738de56cfcbaf386bebde7db7f7e38a10
Tras la caída → Reinicios: 1 · Estado: running
aurora-web
Tras docker stop → Estado: exited
```

Tras la caída, el motor lo levantó solo (1 reinicio, `running`). Tras tu `docker stop`, lo respetó y lo dejó `exited`.

**Ejemplo 3 · Limpiar**

```bash
docker run --name temporal-1 alpine:3.25 true
docker run --name temporal-2 alpine:3.25 true
docker ps -a --filter name=temporal --format '{{.Names}} · {{.Status}}'
docker container prune -f
docker ps -a --filter name=temporal --format '{{.Names}} · {{.Status}}'
```

```salida
temporal-2 · Exited (0) Less than a second ago
temporal-1 · Exited (0) Less than a second ago
Deleted Containers:
7eb7a931685fb64538698f7e81ce47a6bc2bb1789084b59eed8b88447f60d640
6b62ed839d4e8777e5deb57d2f7284823e27f507947539b72b198fa4ba9461c7
f9ae0ecb4cac42dde47ff6bbd4bf59c738de56cfcbaf386bebde7db7f7e38a10

Total reclaimed space: 57.34kB
```

`true` es un programa que no hace nada y termina bien. `prune` borró los dos `temporal` y también a `aurora-web`, que estaba detenido: **prune borra todo lo detenido**, sin preguntar cuál. En una máquina compartida, revisa antes con `docker ps -a`.

#### Comprueba que funciona

1. Ejecuta el ejemplo 1 y confirma `Reinicios: 3` en `inspect`.
2. Ejecuta el ejemplo 2 y comprueba que, después de `kill 1`, `curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8080` vuelve a responder `200` sin que hagas nada.
3. **Rompe y comprueba · 2 min:** predice qué hace la política por defecto. Repite el ejemplo 2 **sin** `--restart unless-stopped` y, tras `kill 1`, mira el estado con `docker ps -a --filter name=aurora-web`: queda `Exited` y el sitio cae. Bórralo con `docker rm -f aurora-web`.

**Si no ves eso:** si `RestartCount` se queda en 0 en el ejemplo 1, espera unos segundos más antes del `inspect`: los reintentos llegan cada vez más espaciados.

**Para ir más allá:** [Referencia de la CLI de Docker](https://docs.docker.com/reference/cli/docker/) · [Políticas de reinicio](https://docs.docker.com/engine/containers/start-containers-automatically/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: dk1-logs
pregunta: ¿Qué comando muestra la salida (stdout) de un contenedor para depurarlo?
texto: docker logs
pista: Como leer la "bitácora" del contenedor.
paso: El contenedor escribe en su salida estándar.
paso: docker logs <contenedor> la muestra.
```

```practica
id: dk1-exec
pregunta: Para abrir una shell DENTRO de un contenedor en ejecución, ¿qué comando usas?
texto: docker exec
pista: Ejecuta un comando dentro del contenedor vivo.
paso: docker run crea uno nuevo; aquí el contenedor ya corre.
paso: docker exec -it <c> bash entra a una shell dentro de él.
```
