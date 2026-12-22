# Módulo 16: Producción: reinicios, apagado ordenado, logs, secretos y el motor

**Objetivo:** dejar tus contenedores listos para un servidor real: que se levanten solos tras una falla o un reinicio, que se apaguen sin cortar peticiones, que sus registros no llenen el disco y se puedan consultar, que las contraseñas no queden a la vista en `docker inspect`, y que el propio motor de Docker esté configurado para producción (`daemon.json`, `live-restore`, modo *rootless*).

**Vienes de:** [Módulo 15: Proxy inverso con Nginx, balanceo de carga y TLS](/curso/docker/15).

**Sigues con:** [Módulo 17: Docker por dentro: namespaces, cgroups, overlayfs, OCI y containerd](/curso/docker/17).

Trabajas en `~/labs/docker/aurora/produccion`, con una API pequeña que creas aquí mismo. Cada salida es la que dio Docker Engine 29.10 al ejecutar el ejemplo.

## Aprende construyendo

### Tema 1: Políticas de reinicio y apagado ordenado · Intermedio · 45 min

#### Explicación

**Reinicios.** Con `--restart` (o `restart:` en Compose) el motor vuelve a arrancar un contenedor cuando su proceso termina:

| Política | Cuándo reinicia |
|---|---|
| `no` (por defecto) | Nunca |
| `on-failure[:N]` | Solo si sale con error (código distinto de 0), hasta N veces |
| `always` | Siempre; también al arrancar el motor, aunque lo hubieras detenido a mano |
| `unless-stopped` | Siempre, salvo que lo detuvieras tú con `docker stop` |

Para servicios de producción, `unless-stopped` es la opción habitual. Entre intentos, Docker espera cada vez el doble (100 ms, 200 ms, 400 ms…) para no martillar un servicio que falla en bucle. Ojo: Docker **no** reinicia un contenedor por estar `unhealthy`; el healthcheck informa, pero quien actúa es un orquestador (Kubernetes) o una herramienta aparte.

**Apagado ordenado.** `docker stop` envía la señal **`SIGTERM`** al proceso principal (PID 1) y espera 10 segundos; si sigue vivo, lo mata con **`SIGKILL`** (código 137). Dos problemas comunes:

1. Un proceso como PID 1 **no tiene manejadores de señales por defecto**: Node, Python o Java como PID 1 ignoran `SIGTERM` salvo que el código la atienda. Resultado: cada `docker stop` tarda 10 segundos y termina matando el proceso a la fuerza, cortando las peticiones en curso.
2. La solución: atender `SIGTERM` en el código (dejar de aceptar conexiones, terminar las que hay, salir con 0), o usar **`--init`** (`init: true` en Compose), que pone como PID 1 un pequeño proceso (`tini`) que reenvía las señales correctamente.

`stop_grace_period` cambia los 10 segundos de espera cuando la aplicación necesita más para cerrar.

#### Ejemplos

```animacion
dk16-reinicios
```

![Captura real: docker stop tarda 10 s y termina con 137 sin manejar SIGTERM, y un segundo o menos con código 0 cuando la API cierra ordenadamente](./figures/m16-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `restart: unless-stopped` | El servicio vuelve solo tras una falla o un reinicio del servidor | Tras un corte de luz, nada arranca |
| `process.on('SIGTERM')` | La API cierra ordenadamente cuando se le pide | `docker stop` espera 10 s y la mata con 137 |
| `init: true` | Un PID 1 que sí reenvía señales | Procesos que ignoran `SIGTERM` y procesos zombis |
| `stop_grace_period` | Tiempo para terminar las peticiones en curso | Peticiones largas cortadas a la mitad |

Más ejemplos, de a un escalón:

**Ejemplo 1 · `on-failure` con un máximo de intentos**

Un contenedor que siempre falla, con `on-failure:3`.

```bash
mkdir -p ~/labs/docker/aurora/produccion && cd ~/labs/docker/aurora/produccion
docker rm -f aurora-falla > /dev/null 2>&1 || true
docker run -d --name aurora-falla --restart on-failure:3 alpine:3.25 sh -c 'echo "arranque fallido"; exit 1' > /dev/null
sleep 6
docker inspect aurora-falla --format 'reinicios: {{.RestartCount}} · estado: {{.State.Status}} · código: {{.State.ExitCode}}'
docker logs aurora-falla | wc -l
docker rm aurora-falla > /dev/null
```

```salida
reinicios: 3 · estado: exited · código: 1
4
```

Cuatro ejecuciones (la original y tres reinicios), y luego Docker se rinde: el contenedor queda `exited`.

**Ejemplo 2 · El problema del PID 1**

`produccion/api/server.mjs`

```javascript
import http from 'node:http';

const servidor = http.createServer((req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify({ estado: 'ok' }));
});
servidor.listen(3000, () => console.log('aurora-api escuchando en 3000'));
```

`produccion/api/Dockerfile`

```dockerfile
FROM node:26-alpine
WORKDIR /app
COPY server.mjs .
USER node
EXPOSE 3000
CMD ["node", "server.mjs"]
```

Medimos cuánto tarda `docker stop` y con qué código termina.

```bash
cd ~/labs/docker/aurora/produccion/api
docker build -q -t aurora/prod-api:1.0 . > /dev/null
docker run -d --name aurora-prod aurora/prod-api:1.0 > /dev/null
sleep 1
inicio=$(date +%s); docker stop aurora-prod > /dev/null; echo "docker stop tardó $(( $(date +%s) - inicio )) s"
docker inspect aurora-prod --format 'código de salida: {{.State.ExitCode}}'
docker rm aurora-prod > /dev/null
```

```salida
docker stop tardó 10 s
código de salida: 137
```

Unos 10 segundos y código **137**: Node ignoró `SIGTERM` y el motor lo mató con `SIGKILL`.

**Ejemplo 3 · Cierre ordenado**

`produccion/api/server.mjs`

```javascript
import http from 'node:http';

const servidor = http.createServer((req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify({ estado: 'ok' }));
});
servidor.listen(3000, () => console.log('aurora-api escuchando en 3000'));

// docker stop envía SIGTERM: dejar de aceptar conexiones, terminar las abiertas y salir con 0
process.on('SIGTERM', () => {
  console.log('SIGTERM recibido: cerrando ordenadamente');
  servidor.close(() => {
    console.log('conexiones cerradas, adiós');
    process.exit(0);
  });
});
```

```bash
docker build -q -t aurora/prod-api:1.1 . > /dev/null
docker run -d --name aurora-prod aurora/prod-api:1.1 > /dev/null
sleep 1
inicio=$(date +%s); docker stop aurora-prod > /dev/null; echo "docker stop tardó $(( $(date +%s) - inicio )) s"
docker inspect aurora-prod --format 'código de salida: {{.State.ExitCode}}'
docker logs aurora-prod
docker rm aurora-prod > /dev/null
```

```salida
docker stop tardó 1 s
código de salida: 0
aurora-api escuchando en 3000
SIGTERM recibido: cerrando ordenadamente
conexiones cerradas, adiós
```

Un segundo o menos (`date +%s` cuenta segundos enteros), código 0 y un registro que cuenta lo que pasó.

#### Comprueba que funciona

1. Con la imagen 1.0 (sin manejador), prueba `docker run -d --init --name prueba aurora/prod-api:1.0` y mide `docker stop`: con `tini` como PID 1 tarda menos de un segundo, aunque el código de salida es 143 (128 + 15, la señal `SIGTERM`), porque Node no cerró por su cuenta.
2. Corre un contenedor con `--restart unless-stopped`, detenlo con `docker stop` y confirma con `docker ps -a` que no vuelve solo.
3. **Rompe y comprueba · 2 min:** predice qué pasa si la aplicación tarda más que el periodo de gracia. Arranca la 1.1 con `--stop-timeout 1` y cambia el código para que el cierre espere 5 segundos (`setTimeout(() => process.exit(0), 5000)`). `docker stop` tarda 1 segundo y el código es 137: el motor no esperó. En Compose se corrige con `stop_grace_period: 10s`.

**Si no ves eso:** si `docker stop` tarda 10 segundos aunque agregaste el manejador, revisa que el `CMD` sea en forma exec (`["node", "server.mjs"]`): en forma shell (`CMD node server.mjs`) el PID 1 es `sh`, que no reenvía la señal a Node.

---

### Tema 2: Registros en producción: controladores, rotación y formato JSON · Experto · 40 min

#### Explicación

Todo lo que el proceso escribe en la salida estándar lo recoge un **controlador de registros** (*logging driver*) del motor. Los más usados:

| Controlador | Para qué |
|---|---|
| `json-file` (por defecto) | Un archivo JSON por contenedor. **Sin rotación por defecto**: crece hasta llenar el disco |
| `local` | Formato comprimido y con rotación incluida (por defecto 5 archivos de 20 MB). Recomendado para servidores |
| `syslog`, `journald`, `fluentd`, `gelf`, `awslogs`… | Envían los registros a un sistema central |

Se elige por contenedor (`--log-driver`, `--log-opt`, o `logging:` en Compose) o para todo el motor en `daemon.json` (tema 4). `max-size` y `max-file` fijan la rotación.

En producción, además, la aplicación debería escribir **registros estructurados**: una línea JSON por evento (`{"nivel":"error","msg":"…"}`), en lugar de texto libre. Así se pueden filtrar por campo, en tu terminal con `grep` y en un sistema central con consultas.

#### Ejemplos

```animacion
dk16-logs
```

![Captura real: el contenedor usa el controlador local con rotación de 1 MB y 3 archivos, y docker logs filtra los eventos de nivel error del registro JSON](./figures/m16-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `driver: local` | Formato compacto con rotación incluida | Con `json-file` sin opciones, el disco se llena con el tiempo |
| `max-size` / `max-file` | Tope de espacio por contenedor | Un bucle de errores escribe gigas de registros |
| Registros en JSON | Cada evento se filtra por nivel, ruta o usuario | Hay que adivinar con expresiones regulares sobre texto libre |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Una API con registros estructurados**

`produccion/registros/server.mjs`

```javascript
import http from 'node:http';

// Una línea JSON por evento: fácil de filtrar en docker logs y en un sistema central
const registrar = (nivel, msg, extra = {}) =>
  console.log(JSON.stringify({ hora: new Date().toISOString(), nivel, msg, ...extra }));

http
  .createServer((req, res) => {
    if (req.url === '/falla') {
      registrar('error', 'pago rechazado', { ruta: req.url, codigo: 502 });
      res.statusCode = 502;
      return res.end('fallo\n');
    }
    registrar('info', 'petición atendida', { ruta: req.url });
    res.end('ok\n');
  })
  .listen(3000, () => registrar('info', 'aurora-registros escuchando', { puerto: 3000 }));
```

`produccion/registros/Dockerfile`

```dockerfile
FROM node:26-alpine
WORKDIR /app
COPY server.mjs .
USER node
EXPOSE 3000
CMD ["node", "server.mjs"]
```

`produccion/registros/compose.yaml`

```yaml
name: aurora-registros

services:
  api:
    build: .
    ports:
      - "3100:3000"
    restart: unless-stopped
    init: true
    logging:
      # Formato local con rotación: como máximo 3 archivos de 1 MB
      driver: local
      options:
        max-size: "1m"
        max-file: "3"
```

```bash
cd ~/labs/docker/aurora/produccion/registros
docker compose up -d --build > /dev/null 2>&1
sleep 2
docker inspect aurora-registros-api-1 --format 'controlador: {{.HostConfig.LogConfig.Type}} {{json .HostConfig.LogConfig.Config}}'
```

```salida
controlador: local {"max-file":"3","max-size":"1m"}
```

**Ejemplo 2 · Filtrar por campo**

```bash
for ruta in / /productos /falla / /falla; do curl -s -o /dev/null localhost:3100$ruta; done
docker compose logs --no-log-prefix api | grep '"nivel":"error"' | sed -E 's/"hora":"[^"]*",//'
docker compose logs --no-log-prefix api | grep -c '"nivel":"info"'
```

```salida
{"nivel":"error","msg":"pago rechazado","ruta":"/falla","codigo":502}
{"nivel":"error","msg":"pago rechazado","ruta":"/falla","codigo":502}
4
```

Dos errores con su ruta y su código, y cuatro eventos informativos (el arranque y tres peticiones). Con texto libre, encontrar «los errores del pago» sería una búsqueda frágil; con JSON es un campo.

**Ejemplo 3 · Desde cuándo y con marca de tiempo**

```bash
docker compose logs --no-log-prefix --since 1m --timestamps api | tail -n 1 | sed -E 's/^[0-9T:.-]+Z/<marca del motor>/; s/"hora":"[^"]*",//'
docker compose down > /dev/null 2>&1
```

```salida
<marca del motor> {"nivel":"error","msg":"pago rechazado","ruta":"/falla","codigo":502}
```

`--timestamps` agrega la hora en que el motor recibió la línea; `--since` limita la ventana (útil en un incidente: «lo de los últimos 10 minutos»).

#### Comprueba que funciona

1. Ejecuta los tres ejemplos y confirma el controlador `local` con sus opciones.
2. Lanza 2000 peticiones a `/falla` (`for i in $(seq 2000); do curl -s -o /dev/null localhost:3100/falla; done`) y comprueba con `docker compose logs api | wc -l` que el registro sigue disponible.
3. **Rompe y comprueba · 2 min:** predice qué pasa con un controlador que no guarda nada en la máquina. Cambia `driver: local` por `driver: none`, recrea el servicio y ejecuta `docker compose logs api`: avisa `Can't retrieve logs` con el motivo `configured logging driver does not support reading`. Por eso con `syslog` o `fluentd` hay que consultar el sistema central, no `docker logs`. Vuelve a `local`.

**Si no ves eso:** si `docker inspect` muestra `json-file`, el contenedor se creó antes de cambiar `logging:`; las opciones de registros solo se aplican al crear el contenedor: `docker compose up -d --force-recreate`.

---

### Tema 3: Secretos y configuración: fuera de las variables de entorno · Experto · 40 min

#### Explicación

Pasar una contraseña por **variable de entorno** (`-e POSTGRES_PASSWORD=…`) es cómodo pero la deja expuesta: aparece en `docker inspect`, la hereda cada proceso que corre en el contenedor (también un `docker exec`) y suele terminar en registros de errores.

Compose tiene **secretos**: archivos que se montan dentro del contenedor en **`/run/secrets/<nombre>`**, sin aparecer en `docker inspect` ni en el entorno. Muchas imágenes oficiales aceptan la convención **`_FILE`**: en lugar de `POSTGRES_PASSWORD` con el valor, `POSTGRES_PASSWORD_FILE=/run/secrets/db_clave` con la **ruta** al archivo.

Reglas prácticas:

- La **configuración** que no es secreta (puertos, nombres, niveles de registro) va en variables de entorno o en un archivo `.env`.
- Los **secretos** (contraseñas, tokens, claves) van en archivos montados como secretos, con permisos restringidos en tu máquina (`chmod 600`), y **nunca** en Git (`.gitignore`).
- En Kubernetes, el equivalente son los objetos `Secret`; en la nube, los gestores de secretos (AWS Secrets Manager, Google Secret Manager, Azure Key Vault).

#### Ejemplos

```animacion
dk16-secretos
```

![Captura real: docker inspect muestra POSTGRES_PASSWORD en texto plano en la versión con variable de entorno, mientras la versión con secreto solo muestra la ruta /run/secrets/db_clave](./figures/m16-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `secrets:` en Compose | El valor llega como archivo, no como variable | La contraseña queda en `docker inspect` |
| `POSTGRES_PASSWORD_FILE` | La imagen lee el secreto desde el archivo | Habría que pasar el valor en el entorno |
| `chmod 600` y `.gitignore` | Solo tú lees el archivo y no viaja al repositorio | La contraseña termina en GitHub |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La fuga: contraseña por variable de entorno**

```bash
cd ~/labs/docker/aurora/produccion
docker rm -f aurora-db-env > /dev/null 2>&1 || true
docker run -d --name aurora-db-env -e POSTGRES_PASSWORD=clave-super-secreta postgres:18-alpine > /dev/null
docker inspect aurora-db-env --format '{{range .Config.Env}}{{println .}}{{end}}' | grep PASSWORD
docker exec aurora-db-env env | grep PASSWORD
docker rm -f aurora-db-env > /dev/null
```

```salida
POSTGRES_PASSWORD=clave-super-secreta
POSTGRES_PASSWORD=clave-super-secreta
```

Cualquiera con acceso a `docker inspect`, o cualquier proceso dentro del contenedor, lee la contraseña.

**Ejemplo 2 · La misma base con un secreto**

`produccion/secretos/compose.yaml`

```yaml
name: aurora-secretos

services:
  db:
    image: postgres:18-alpine
    environment:
      # La imagen lee la contraseña desde este archivo
      POSTGRES_PASSWORD_FILE: /run/secrets/db_clave
    secrets:
      - db_clave
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 2s
      retries: 15

secrets:
  db_clave:
    # El archivo vive en tu máquina, fuera de Git
    file: ./db_clave.txt
```

`produccion/secretos/.gitignore`

```text
db_clave.txt
```

```bash
cd ~/labs/docker/aurora/produccion/secretos
printf 'clave-super-secreta' > db_clave.txt && chmod 600 db_clave.txt
docker compose up -d --wait > /dev/null 2>&1
docker inspect aurora-secretos-db-1 --format '{{range .Config.Env}}{{println .}}{{end}}' | grep PASSWORD
docker compose exec db ls -l /run/secrets/ | tail -n 1 | awk '{print $1, $NF}'
```

```salida
POSTGRES_PASSWORD_FILE=/run/secrets/db_clave
-rw------- db_clave
```

`docker inspect` solo muestra la **ruta**; el valor está en un archivo dentro del contenedor.

**Ejemplo 3 · La contraseña funciona**

```bash
docker run --rm --network aurora-secretos_default -e PGPASSWORD="$(cat db_clave.txt)" postgres:18-alpine psql -h db -U postgres -tAc "select 'conectado con la clave del secreto'"
docker run --rm --network aurora-secretos_default -e PGPASSWORD=otra-clave postgres:18-alpine psql -h db -U postgres -tAc "select 1" 2>&1 | tail -n 1
docker compose down > /dev/null 2>&1
```

```salida
conectado con la clave del secreto
psql: error: connection to server at "db" (172.19.0.2), port 5432 failed: FATAL:  password authentication failed for user "postgres"
```

Con la clave del secreto entra; con otra, PostgreSQL la rechaza. Nos conectamos desde **otro** contenedor en la red del proyecto, como lo haría tu API: dentro del propio contenedor de la base, las conexiones locales no piden contraseña.

#### Comprueba que funciona

1. Ejecuta los ejemplos 1 y 2 y compara qué muestra `docker inspect` en cada caso.
2. Ejecuta `git init -q && git status --short` en `secretos/`: `db_clave.txt` no aparece, porque está en `.gitignore`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si el archivo del secreto no existe. Renómbralo a `db_clave.bak` y ejecuta `docker compose up -d`: el contenedor no se crea y el motor responde `invalid mount config for type "bind": bind source path does not exist`, con la ruta de `db_clave.txt`. Los secretos de Compose se montan como archivos, así que sin archivo no hay arranque. Devuélvele el nombre.

**Si no ves eso:** si PostgreSQL arranca con otra contraseña después de cambiar el secreto, es porque la clave se fija **solo la primera vez**, al crear la base en el volumen. Para cambiarla, usa `ALTER USER postgres PASSWORD '…'` o borra el volumen (perdiendo los datos).

---

### Tema 4: El motor en producción: `daemon.json`, `live-restore` y modo rootless · Experto · 35 min

#### Explicación

El motor de Docker (`dockerd`) se configura en **`/etc/docker/daemon.json`** (en Docker Desktop: **Settings → Docker Engine**, que edita ese mismo JSON). Las opciones que casi todo servidor de producción debería tener:

```text
{
  "log-driver": "local",
  "log-opts": { "max-size": "10m", "max-file": "3" },
  "live-restore": true
}
```

- **`log-driver` y `log-opts`**: el controlador y la rotación por defecto para **todos** los contenedores nuevos (tema 2), para que ninguno llene el disco porque alguien olvidó `logging:`.
- **`live-restore`**: los contenedores **siguen corriendo** mientras el motor se reinicia (por ejemplo, al actualizar Docker). Sin esta opción, reiniciar `dockerd` detiene todos los contenedores.

Después de editar el archivo se reinicia el motor (en Linux con `sudo systemctl restart docker`; en Docker Desktop, con el botón **Apply & restart**). `docker info` muestra la configuración que quedó activa.

**Modo rootless.** Por defecto `dockerd` corre como `root`, y quien controla el motor controla la máquina (capítulo 10). En **modo rootless**, el motor completo corre con tu usuario normal: una falla que escape de un contenedor solo obtiene los permisos de ese usuario. Se instala con `dockerd-rootless-setuptool.sh install` (paquete `docker-ce-rootless-extras`) y tiene limitaciones: no puede publicar puertos por debajo del 1024 sin configuración extra, y algunas opciones de red y almacenamiento no están disponibles. `docker info` lo muestra en `SecurityOptions` con `name=rootless`.

Este tema muestra la verificación con `docker info` en un motor configurado con el `daemon.json` de arriba; reiniciar el motor de tu máquina es un paso que haces tú con el comando de tu sistema.

#### Ejemplos

```animacion
dk16-daemon
```

![Captura real: docker info muestra el controlador local por defecto, live-restore activado y las opciones de seguridad del motor, y un contenedor nuevo hereda la rotación del daemon.json](./figures/m16-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `log-driver` en `daemon.json` | Todos los contenedores nuevos rotan sus registros | Un contenedor sin `logging:` llena el disco |
| `live-restore` | Actualizar Docker no tumba los servicios | Cada reinicio del motor es una caída |
| Modo rootless | El motor no tiene privilegios de `root` | Escapar de un contenedor da `root` en la máquina |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Qué configuración tiene el motor**

```bash
docker info --format 'controlador por defecto: {{.LoggingDriver}}'
docker info --format 'live-restore: {{.LiveRestoreEnabled}}'
docker info --format 'seguridad: {{join .SecurityOptions ", "}}'
```

```salida
controlador por defecto: local
live-restore: true
seguridad: name=seccomp,profile=builtin
```

`live-restore` activo y el controlador `local` por defecto. En las opciones de seguridad está el perfil **seccomp** (el filtro de llamadas al sistema del capítulo 10); como el motor corre como `root`, no aparece `name=rootless`.

**Ejemplo 2 · Un contenedor nuevo hereda la configuración**

Sin ninguna opción de registros en el `docker run`, el contenedor toma las del `daemon.json`.

```bash
docker run -d --name aurora-hereda alpine:3.25 sleep 60 > /dev/null
docker inspect aurora-hereda --format '{{.HostConfig.LogConfig.Type}} {{json .HostConfig.LogConfig.Config}}'
docker rm -f aurora-hereda > /dev/null
```

```salida
local {"max-file":"3","max-size":"10m"}
```

**Ejemplo 3 · Revisar el archivo antes de reiniciar el motor**

Un JSON mal escrito en `daemon.json` impide que el motor arranque, y en un servidor eso es una caída total. Antes de reiniciar, valida el archivo; aquí con Python dentro de un contenedor (también sirve `dockerd --validate --config-file /etc/docker/daemon.json` en el servidor).

`produccion/daemon.json`

```json
{
  "log-driver": "local",
  "log-opts": { "max-size": "10m", "max-file": "3" },
  "live-restore": true
}
```

```bash
cd ~/labs/docker/aurora/produccion
docker run --rm -v "$PWD/daemon.json":/daemon.json:ro python:3.14-slim python -m json.tool /daemon.json > /dev/null && echo "daemon.json: JSON válido"
printf '{ "live-restore": true, }\n' > roto.json
docker run --rm -v "$PWD/roto.json":/roto.json:ro python:3.14-slim python -m json.tool /roto.json 2>&1 | tail -n 1
rm roto.json
```

```salida
daemon.json: JSON válido
Illegal trailing comma before end of object: line 1 column 23 (char 22)
```

La coma sobrante de `roto.json` habría dejado el servidor sin Docker. Con el archivo validado, en Linux: `sudo cp daemon.json /etc/docker/daemon.json && sudo systemctl restart docker`.

#### Comprueba que funciona

1. En tu máquina, ejecuta los tres `docker info` del ejemplo 1 y anota qué tiene tu motor hoy.
2. Si usas Docker Desktop, abre **Settings → Docker Engine** y compara ese JSON con el `daemon.json` del ejemplo 3.
3. **Rompe y comprueba · 2 min:** predice qué pasa con `live-restore`. En un servidor Linux de pruebas con `live-restore: true`, arranca `docker run -d --name vive alpine:3.25 sleep 600`, reinicia el motor con `sudo systemctl restart docker` y ejecuta `docker ps`: `vive` sigue corriendo. Repite con `live-restore: false`: el contenedor queda detenido.

**Si no ves eso:** si tras editar `daemon.json` el motor no arranca, en Linux mira `sudo journalctl -u docker -n 20`: el error del JSON aparece ahí. Si una opción también se pasa por línea de comandos (`dockerd --log-driver …` en el servicio), el motor se niega a arrancar por configuración duplicada.

**Para ir más allá:** [Políticas de reinicio](https://docs.docker.com/engine/containers/start-containers-automatically/) · [Controladores de registros](https://docs.docker.com/engine/logging/configure/) · [Secretos en Compose](https://docs.docker.com/compose/how-tos/use-secrets/) · [Modo rootless](https://docs.docker.com/engine/security/rootless/) · [live-restore](https://docs.docker.com/engine/daemon/live-restore/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: dk16-restart
pregunta: ¿Qué política hace que un contenedor vuelva a arrancar solo si se cae o si reinicia el host?
texto: restart
pista: Por ejemplo restart: unless-stopped o always.
paso: Sin política, un contenedor caído se queda caído.
paso: Una política de restart lo vuelve a levantar automáticamente.
```

```practica
id: dk16-sigterm
pregunta: Para un apagado ordenado, el contenedor debe atender la señal...
texto: SIGTERM
pista: Docker la envía antes de forzar SIGKILL.
paso: Al parar, Docker envía SIGTERM y espera.
paso: La app debe cerrar conexiones al recibir SIGTERM antes del SIGKILL forzado.
```
