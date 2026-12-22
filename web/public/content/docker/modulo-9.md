# Módulo 9: Depuración y recursos: memoria, CPU, registros y eventos

**Objetivo:** controlar cuánta memoria y CPU puede gastar cada contenedor, reconocer cuándo el núcleo mató a uno por falta de memoria (`OOMKilled`, código 137), medir el consumo en vivo con `docker stats`, evitar que los registros llenen el disco con la rotación de logs y reconstruir qué pasó con `docker events` e `inspect`.

**Vienes de:** [Módulo 8: Registros: etiquetas, digests y `push`](/curso/docker/8).

**Sigues con:** [Módulo 10: Seguridad I: sin root, capabilities y solo lectura](/curso/docker/10).

Trabajas en `~/labs/docker/aurora`. Cada salida es la que dio Docker Engine 29.10 al ejecutar el ejemplo; los números de memoria y CPU de tu máquina serán otros.

## Aprende construyendo

### Tema 1: Límites de memoria y `OOMKilled` · Intermedio · 40 min

#### Explicación

Sin límites, un contenedor puede usar **toda** la memoria de la máquina. Si la API tiene una fuga de memoria (guarda datos que nunca suelta), no solo se cae ella: arrastra a la base de datos y a todo lo demás que corre en ese servidor.

Docker limita la memoria con los **cgroups** del núcleo de Linux (capítulo 0):

- **`--memory 256m`** (o `mem_limit` / `deploy.resources.limits.memory` en Compose): el máximo de RAM que puede usar el contenedor.
- **`--memory-swap`**: RAM **más** swap (memoria en disco). Si lo pones igual a `--memory`, el contenedor no puede usar swap: más predecible.

Cuando el contenedor intenta pasar su límite, el núcleo ejecuta el **OOM killer** (*Out Of Memory*): mata el proceso con **SIGKILL**. El contenedor termina con **código 137** (128 + 9, el número de SIGKILL) y `docker inspect` marca **`State.OOMKilled: true`**. Ese par (137 + `OOMKilled`) es la firma de un contenedor que se quedó sin memoria; un 137 **sin** `OOMKilled` significa que alguien lo mató (por ejemplo, `docker stop` después de los 10 segundos, capítulo 2).

En Node.js hay un detalle: el motor V8 no conoce el límite del contenedor y por defecto reserva según la memoria de la **máquina**. Con **`--max-old-space-size`** (en MB) le dices cuánto usar como máximo, y así falla con un error claro de JavaScript en vez de que el núcleo lo mate sin aviso.

#### Ejemplos

```animacion
dk09-memoria
```

![Captura real: el contenedor con --memory 64m termina con código 137 y docker inspect muestra OOMKilled true](./figures/m09-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `--memory` | Pone techo a la RAM del contenedor | Una fuga se come la memoria de todo el servidor |
| `--memory-swap` igual a `--memory` | Sin swap: falla rápido y claro | El contenedor se arrastra lentísimo usando disco como memoria |
| `State.OOMKilled` | Confirma que el núcleo lo mató por memoria | Confundes una falta de memoria con un error de tu código |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Un programa que se come la memoria**

Este programa de Node reserva 1 MB tras otro sin soltarlos, como una fuga real.

`recursos/fuga.mjs`

```js
// Simula una fuga de memoria: guarda arreglos de ~1 MB y nunca los suelta
const retenidos = [];
let mb = 0;
setInterval(() => {
  // 131072 números ocupan cerca de 1 MB en la memoria de JavaScript (el heap de V8)
  for (let i = 0; i < 10; i++) retenidos.push(new Array(131072).fill(mb + i));
  mb += 10;
  console.log(`Retenidos: ${mb} MB`);
}, 100);
```

`-v` monta el archivo (capítulo 4) para no construir una imagen solo para esto.

```bash
cd ~/labs/docker/aurora
docker run --name fuga --memory 64m --memory-swap 64m -v "$PWD/recursos":/app -w /app node:26-alpine node fuga.mjs | tail -n 2
docker inspect fuga --format 'Código: {{.State.ExitCode}} · OOMKilled: {{.State.OOMKilled}}'
docker rm fuga
```

```salida
Retenidos: 40 MB
Retenidos: 50 MB
Código: 137 · OOMKilled: true
fuga
```

El programa llegó cerca del límite y desapareció sin mensaje de error: lo mató el núcleo. `inspect` lo confirma con 137 y `OOMKilled: true`.

**Ejemplo 2 · Con el límite de Node, el error es claro**

`--max-old-space-size=40` le dice a V8 que no use más de 40 MB para los objetos. Llega a su tope **antes** que el contenedor, y Node falla con su propio mensaje.

```bash
docker run --name fuga --memory 64m --memory-swap 64m -v "$PWD/recursos":/app -w /app node:26-alpine node --max-old-space-size=40 fuga.mjs 2>&1 | grep -E 'Retenidos|FATAL' | tail -n 2
docker inspect fuga --format 'Código: {{.State.ExitCode}} · OOMKilled: {{.State.OOMKilled}}'
docker rm fuga
```

```salida
Retenidos: 30 MB
FATAL ERROR: Ineffective mark-compacts near heap limit Allocation failed - JavaScript heap out of memory
Código: 139 · OOMKilled: false
fuga
```

Ahora la causa queda escrita: `JavaScript heap out of memory`, y `OOMKilled: false` (el código 139 es cómo terminó el proceso de Node tras su error fatal), porque lo detuvo Node antes de que interviniera el núcleo. Con ese mensaje en los registros sabes de inmediato que es una fuga de tu código, no un problema del servidor. El límite del contenedor sigue ahí como red de seguridad.

**Ejemplo 3 · Límites en Compose**

`recursos/compose.yaml`

```yaml
# Límites de recursos por servicio: la base no puede quedarse sin memoria por culpa de la API
services:
  fuga:
    image: node:26-alpine
    working_dir: /app
    command: ["node", "fuga.mjs"]
    volumes:
      - ./:/app
    deploy:
      resources:
        limits:
          memory: 64m      # techo de RAM
          cpus: "0.5"      # medio núcleo (tema 2)
    memswap_limit: 64m     # sin swap
```

```bash
cd ~/labs/docker/aurora/recursos
docker compose up -d 2>&1 | grep -c Started
docker wait recursos-fuga-1
docker inspect recursos-fuga-1 --format 'OOMKilled: {{.State.OOMKilled}} · Memoria máxima: {{.HostConfig.Memory}} bytes'
docker compose down 2>&1 | grep -c Removed
```

```salida
1
137
OOMKilled: true · Memoria máxima: 67108864 bytes
2
```

`docker wait` espera a que el contenedor termine e imprime su código de salida: otra vez 137. `deploy.resources.limits` es la forma estándar de Compose; `67108864` bytes son exactamente 64 MiB.

#### Comprueba que funciona

1. Ejecuta el ejemplo 1 y confirma `Código: 137 · OOMKilled: true`.
2. Sube el límite a `--memory 128m --memory-swap 128m` y fíjate en que el programa llega más lejos antes de morir.
3. **Rompe y comprueba · 2 min:** predice qué pasa con un límite absurdo. Ejecuta `docker run --rm --memory 4m alpine:3.25 true`. Docker se niega: `Minimum memory limit allowed is 6MB`. El motor protege contra límites con los que nada podría arrancar.

**Si no ves eso:** si en Docker Desktop el contenedor llega a muchos más MB de los que pusiste, revisa que escribiste `64m` (con `m`): un número sin unidad son **bytes**.

---

### Tema 2: Límites de CPU y `docker stats` · Intermedio · 30 min

#### Explicación

La CPU se reparte de otra manera: un contenedor que la usa al 100 % no se «mata», solo **se frena**. Las opciones:

- **`--cpus 0.5`**: como máximo medio núcleo (el 50 % de una CPU), aunque la máquina tenga ocho. Es la opción recomendada.
- **`--cpu-shares`**: un peso relativo, que solo importa cuando hay competencia por la CPU.
- **`--cpuset-cpus 0,1`**: fija el contenedor a esos núcleos concretos.

**`docker stats`** muestra en vivo, por contenedor: CPU, memoria usada sobre el límite, red y disco. Con **`--no-stream`** imprime una sola medición y termina (útil en scripts), y con **`--format`** eliges las columnas.

Un detalle de lectura: en `stats`, `100%` es **un núcleo completo**. Un contenedor sin límite que usa dos núcleos marca `200%`.

#### Ejemplos

```animacion
dk09-cpu
```

![Captura real: docker stats muestra el contenedor sin límite cerca del 100 % de CPU y el limitado con --cpus 0.5 cerca del 50 %](./figures/m09-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `--cpus` | Techo de CPU por contenedor | Un bucle infinito acapara la CPU y frena a todos |
| `docker stats --no-stream` | Una medición para leer o guardar | `stats` normal se queda en pantalla hasta Ctrl+C |
| Columna `MEM USAGE / LIMIT` | Muestra el consumo frente al límite | No ves si un contenedor está a punto del OOM |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Dos bucles infinitos, uno con límite**

`while :; do :; done` es un bucle vacío que usa todo el núcleo que le den.

```bash
docker run -d --name sin-limite alpine:3.25 sh -c 'while :; do :; done'
docker run -d --name con-limite --cpus 0.5 alpine:3.25 sh -c 'while :; do :; done'
sleep 5
docker stats --no-stream --format 'table {{.Name}}\t{{.CPUPerc}}' sin-limite con-limite
```

```salida
c47e257dee103a38d0750bc2b402947db49cee7aa04b4bbdf314b77591035671
6ea58698d69ca4b3b939d561f5a0c02686e1a201083dd375b797ee9f1e83953c
NAME         CPU %
sin-limite   99.00%
con-limite   51.75%
```

El de `--cpus 0.5` no pasa del 50 % aunque quiera más.

**Ejemplo 2 · Cambiar el límite en caliente**

`docker update` cambia los límites de un contenedor que ya está corriendo, sin reiniciarlo.

```bash
docker update --cpus 0.2 con-limite > /dev/null
sleep 5
docker stats --no-stream --format '{{.Name}}: {{.CPUPerc}}' con-limite
docker rm -f sin-limite con-limite > /dev/null
```

```salida
con-limite: 19.86%
```

**Ejemplo 3 · Memoria frente al límite**

```bash
docker run -d --name medido --memory 128m nginx:1.30-alpine > /dev/null
sleep 2
docker stats --no-stream --format 'table {{.Name}}\t{{.MemUsage}}\t{{.MemPerc}}\t{{.PIDs}}' medido
docker rm -f medido > /dev/null
```

```salida
NAME      MEM USAGE / LIMIT   MEM %     PIDS
medido    3.387MiB / 128MiB   2.65%     3
```

Nginx usa unos pocos MiB de sus 128: tiene margen. La columna `PIDS` cuenta los procesos del contenedor (el maestro y los trabajadores de Nginx).

#### Comprueba que funciona

1. Ejecuta `docker stats` (sin `--no-stream`) con los dos bucles del ejemplo 1 y mira cómo se actualiza cada segundo. Sal con Ctrl+C.
2. Agrega `--cpus 1.5` a un contenedor nuevo con dos bucles (`sh -c 'while :; do :; done & while :; do :; done'`) y comprueba que marca cerca del 150 % (si tu máquina tiene dos núcleos o más).
3. **Rompe y comprueba · 2 min:** predice qué pasa si pides más CPU de la que hay. Ejecuta `docker run --rm --cpus 64 alpine:3.25 true` (o un número mayor que los núcleos de tu máquina). Responde `range of CPUs is from 0.01 to N.00, as there are only N CPUs available`, con el número de tu equipo.

**Si no ves eso:** si `docker stats` no muestra columnas de memoria en Linux, tu sistema no tiene activo el controlador de memoria de cgroups: en Docker Desktop siempre viene activo.

---

### Tema 3: Registros: drivers y rotación · Intermedio · 35 min

#### Explicación

Todo lo que un contenedor escribe en pantalla lo guarda el **driver de registros** (*logging driver*). El de siempre, **`json-file`**, escribe un archivo JSON por contenedor en el disco del motor. Y aquí hay una trampa clásica: **por defecto no tiene límite de tamaño**. Una API que registra cada petición puede llenar el disco del servidor en semanas, y con el disco lleno se caen todos los contenedores.

La solución es la **rotación**: cuando el archivo llega a `max-size`, se cierra y se empieza otro; solo se guardan `max-file` archivos, y el más viejo se borra.

- Por contenedor: `--log-opt max-size=10m --log-opt max-file=3`.
- En Compose: la clave `logging:` de cada servicio.
- Para toda la máquina: en **`daemon.json`**, la configuración del motor (capítulo 16), con `"log-opts"`.

Docker también trae el driver **`local`**: guarda en un formato comprimido y **rota por defecto** (20 MB × 5 archivos), y `docker logs` sigue funcionando. Otros drivers (`syslog`, `journald`, `fluentd`, `awslogs`, `gcplogs`) envían los registros a sistemas centralizados.

`docker logs` tiene filtros útiles: `--since 10m`, `--until`, `--tail N` y `-t` para ver la hora de cada línea.

#### Ejemplos

```animacion
dk09-registros
```

![Captura real: con max-size=10k y max-file=2, de 2000 líneas escritas docker logs conserva solo las últimas 133](./figures/m09-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `max-size` | Corta el archivo de registro al llegar al tamaño | Un solo archivo crece hasta llenar el disco |
| `max-file` | Cuántos archivos viejos conservar | La rotación sin límite de archivos también llena el disco |
| `logging:` en Compose | Deja la política escrita junto al servicio | Cada servidor depende de que alguien se acuerde de configurarlo |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Sin rotación se guarda todo**

```bash
docker run --name sin-rotar alpine:3.25 sh -c 'for i in $(seq 1 2000); do echo "pedido $i procesado"; done' > /dev/null
docker logs sin-rotar | wc -l
docker inspect sin-rotar --format '{{json .HostConfig.LogConfig}}'
docker rm sin-rotar
```

```salida
2000
{"Type":"json-file","Config":{}}
sin-rotar
```

Las 2000 líneas, con `json-file` y `Config` vacío: sin límite.

**Ejemplo 2 · Con rotación se conserva lo último**

```bash
docker run --name rotado --log-opt max-size=10k --log-opt max-file=2 alpine:3.25 sh -c 'for i in $(seq 1 2000); do echo "pedido $i procesado"; done' > /dev/null
echo "Quedan $(docker logs rotado | wc -l) de 2000 líneas"
docker logs rotado | head -n 1
docker rm rotado
```

```salida
Quedan 133 de 2000 líneas
pedido 1868 procesado
rotado
```

De 2000 líneas quedaron las últimas: lo que cabe en 2 archivos de 10 KB. La primera conservada es de las finales. En producción usarías valores como `max-size=10m` y `max-file=5`.

**Ejemplo 3 · La política en Compose y los filtros de `docker logs`**

`recursos/compose.registros.yaml`

```yaml
# Rotación de registros declarada junto al servicio
services:
  web:
    image: nginx:1.30-alpine
    ports:
      - "8085:80"
    logging:
      driver: json-file
      options:
        max-size: "10m"   # cada archivo hasta 10 MB
        max-file: "5"     # conserva 5 archivos: máximo 50 MB por contenedor
```

```bash
cd ~/labs/docker/aurora/recursos
docker compose -f compose.registros.yaml up -d 2>&1 | grep -c Started
sleep 1
curl -s -o /dev/null http://localhost:8085/
docker inspect recursos-web-1 --format '{{json .HostConfig.LogConfig}}'
docker compose -f compose.registros.yaml logs -t --since 1m web | grep 'GET /' | cut -c 1-60
docker compose -f compose.registros.yaml down 2>&1 | grep -c Removed
```

```salida
1
{"Type":"json-file","Config":{"max-file":"5","max-size":"10m"}}
web-1  | 2026-12-15T03:21:08.612914350Z 172.19.0.1 - - [15/D
2
```

`-t` antepone la hora exacta de cada línea, y `--since 1m` deja solo el último minuto.

#### Comprueba que funciona

1. Ejecuta los ejemplos 1 y 2 y compara cuántas líneas quedan.
2. Prueba el driver `local`: `docker run --name local-log --log-driver local alpine:3.25 sh -c 'seq 1 5'` y luego `docker logs local-log`: funciona igual. Bórralo después.
3. **Rompe y comprueba · 2 min:** predice qué pasa si el driver no guarda nada. Ejecuta `docker run --name mudo --log-driver none alpine:3.25 echo hola` y luego `docker logs mudo`. Responde que el driver `none` no permite leer registros (`configured logging driver does not support reading`). Bórralo con `docker rm mudo`.

**Si no ves eso:** si `max-size` parece no hacer efecto, recuerda que solo aplica a contenedores **nuevos**: los existentes conservan la configuración con la que se crearon.

---

### Tema 4: `docker events` e `inspect`: reconstruir qué pasó · Intermedio · 30 min

#### Explicación

Cuando algo falla a las 3 a. m., a las 8 a. m. el contenedor ya se reinició y los síntomas desaparecieron. Dos herramientas te dejan reconstruir la historia:

- **`docker events`**: el registro de **todo** lo que hace el motor: contenedores que se crean, arrancan, mueren (`die`), se quedan sin memoria (`oom`), cambian de salud (`health_status`), imágenes que se descargan, redes y volúmenes que se crean. Sin opciones se queda escuchando en vivo; con **`--since`** y **`--until`** consultas un periodo pasado. Con **`--filter`** acotas por contenedor, tipo o evento.
- **`docker inspect`** sobre el contenedor: el **estado** guarda la última muerte: `ExitCode`, `OOMKilled`, `Error`, `StartedAt`, `FinishedAt`, `RestartCount` y los últimos resultados del healthcheck (capítulo 7).

El motor guarda los eventos en memoria por un tiempo limitado (los últimos 256 por defecto). Para tener historia de verdad, envíalos a tu sistema de monitoreo (capítulo 16).

Método de diagnóstico de un contenedor que se reinicia: 1) `docker ps -a` para ver el estado y los reinicios; 2) `docker inspect` para el código y la causa; 3) `docker logs --tail 50` para el último mensaje; 4) `docker events --since` para la secuencia.

#### Ejemplos

```animacion
dk09-eventos
```

![Captura real: docker events muestra la secuencia create, start, oom y die del contenedor que se quedó sin memoria](./figures/m09-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `docker events --since/--until` | Consulta lo que pasó en un periodo | Solo ves el presente, no la secuencia |
| `--filter event=oom` | Va directo al tipo de evento que buscas | Buscas a mano entre cientos de eventos |
| `State.FinishedAt` y `ExitCode` | Cuándo y cómo murió la última vez | No sabes si el reinicio fue a las 3 a. m. ni por qué |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La secuencia de una muerte por memoria**

```bash
cd ~/labs/docker/aurora
docker run -d --name caido --memory 64m --memory-swap 64m -v "$PWD/recursos":/app -w /app node:26-alpine node fuga.mjs > /dev/null
sleep 4
docker events --since 10s --until 0s --filter container=caido --format '{{.Action}}'
```

```salida
create
start
oom
die
```

`create`, `start`, el `oom` del núcleo y la muerte (`die`). `--since 10s` mira solo los últimos 10 segundos: si repites el ejemplo, con `--since 1m` también verías el `destroy` del contenedor anterior con el mismo nombre. En vivo, sin `--until`, verías aparecer cada línea en el momento.

**Ejemplo 2 · Solo los `oom` y `die` de todo el motor**

`--filter` se puede repetir; `.Actor.Attributes` trae datos del evento, como el nombre del contenedor y el código de salida.

```bash
docker events --since 1m --until 0s --filter event=oom --filter event=die --format '{{.Action}} · {{.Actor.Attributes.name}} · código {{.Actor.Attributes.exitCode}}' | tail -n 2
```

```salida
oom · caido · código <no value>
die · caido · código 137
```

Sin `tail` verías también los `die` de todo lo que terminó en el último minuto en el motor; las dos últimas líneas son las de `caido`. El evento `oom` no trae código (`<no value>`): lo pone `die`. Juntos cuentan la historia completa.

**Ejemplo 3 · El estado guardado en `inspect`**

```bash
docker inspect caido --format 'Estado: {{.State.Status}} · Código: {{.State.ExitCode}} · OOMKilled: {{.State.OOMKilled}} · Reinicios: {{.RestartCount}}'
docker inspect caido --format 'Arrancó: {{.State.StartedAt}}' | cut -c 1-29
docker inspect caido --format 'Terminó: {{.State.FinishedAt}}' | cut -c 1-29
docker rm caido
```

```salida
Estado: exited · Código: 137 · OOMKilled: true · Reinicios: 0
Arrancó: 2026-12-15T03:21:09
Terminó: 2026-12-15T03:21:09
caido
```

Con las horas de arranque y fin sabes cuánto duró vivo: aquí, menos de un segundo, la marca de un problema inmediato y no de una fuga lenta.

#### Comprueba que funciona

1. Abre `docker events` en vivo en una terminal y, en otra, ejecuta `docker run --rm alpine:3.25 true`: verás `create`, `attach`, `start`, `die` y `destroy`.
2. Con el contenedor `caido`, sigue el método de cuatro pasos de la explicación y escribe en una frase qué le pasó.
3. **Rompe y comprueba · 2 min:** predice qué devuelve `events` con un evento que no existe. Ejecuta `docker events --since 1m --until 0s --filter event=explotar`. No hay error: termina sin imprimir nada, igual que si no hubiera pasado nada. Un filtro mal escrito pasa inadvertido, así que si `events` no devuelve lo que esperas, revisa primero que el nombre del evento exista (`oom`, `die`, `start`, `health_status`…).

**Si no ves eso:** si `docker events` con `--since` no devuelve nada, el periodo es muy corto o el motor ya descartó esos eventos: amplía `--since` (por ejemplo, `--since 10m`).

**Para ir más allá:** [Límites de recursos](https://docs.docker.com/engine/containers/resource_constraints/) · [Drivers de registros](https://docs.docker.com/engine/logging/configure/) · [docker events](https://docs.docker.com/reference/cli/docker/system/events/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: dk9-limite
pregunta: Para evitar que un contenedor consuma toda la memoria del host, ¿qué haces?
opciones:
- Nada, Docker lo hace solo
- [x] Ponerle un límite con --memory (y CPU con --cpus)
- Reiniciarlo seguido
- Quitarle la red
pista: Sin límite, un contenedor puede ahogar a los demás.
paso: Por defecto un contenedor puede usar todo el host.
paso: --memory y --cpus acotan sus recursos.
```

```practica
id: dk9-stats
pregunta: ¿Qué comando muestra el uso de CPU y memoria de los contenedores en vivo?
texto: docker stats
pista: "Stats" = estadísticas.
paso: Para dimensionar hay que ver el consumo real.
paso: docker stats lo muestra en tiempo real.
```
