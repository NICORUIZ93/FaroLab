# Módulo 18: Diagnóstico avanzado y mantenimiento

**Objetivo:** resolver con método los problemas que de verdad aparecen en producción: un contenedor que no arranca (y qué significa cada código de salida), una API que «está corriendo» pero no responde, dos servicios que no se encuentran por la red, un disco que se llena; y mantener los servicios al día con actualizaciones y vuelta atrás (*rollback*) sin sustos.

**Vienes de:** [Módulo 17: Docker por dentro: namespaces, cgroups, overlayfs, OCI y containerd](/curso/docker/17).

**Sigues con:** [Módulo 19: Proyecto final master: la Tienda Aurora en producción](/curso/docker/19).

Trabajas en `~/labs/docker/aurora/diagnostico`, con todo lo necesario creado aquí. Cada salida es la que dio Docker Engine 29.10 al ejecutar el ejemplo; cada problema se provoca a propósito para verlo y arreglarlo.

## Aprende construyendo

### Tema 1: Un contenedor que no arranca: leer el código de salida · Intermedio · 40 min

#### Explicación

Cuando un contenedor termina, deja un **código de salida**. Es la primera pista, y casi siempre basta para saber por dónde buscar:

| Código | Quién lo produce | Qué significa | Dónde mirar |
|---|---|---|---|
| `0` | Tu proceso | Terminó bien (si debía seguir corriendo, su `CMD` termina solo) | El `CMD` |
| `1` (u otro bajo) | Tu proceso | Error de la aplicación | `docker logs` |
| `125` | `docker run` | El comando `docker` está mal (opción inexistente, imagen mal escrita) | El propio mensaje |
| `126` | runc | El comando existe pero **no se puede ejecutar** (sin permiso, es una carpeta) | `chmod +x`, el `CMD` |
| `127` | runc | El comando **no existe** en la imagen | El `CMD`, el `PATH`, la imagen base |
| `137` | El núcleo | Muerto con `SIGKILL`: por memoria (`OOMKilled=true`) o por `docker stop` que no esperó | Límites de memoria, manejo de `SIGTERM` |
| `143` | Tu proceso | Terminó por `SIGTERM` sin atenderla (capítulo 16) | El manejo de señales |

Los códigos por encima de 128 son **128 + número de señal**: 137 = 128 + 9 (`SIGKILL`), 143 = 128 + 15 (`SIGTERM`).

`docker inspect` guarda el estado completo: `State.ExitCode`, `State.Error` (el motivo cuando el motor ni siquiera pudo arrancar el proceso) y `State.OOMKilled` (si lo mató el límite de memoria). Para un contenedor que se reinicia en bucle, `RestartCount` y `docker logs --tail` del último intento.

#### Ejemplos

```animacion
dk18-codigos
```

![Captura real: cuatro contenedores fallidos con códigos 127, 126, 137 con OOMKilled true y 1 con su registro de error, leídos con docker inspect](./figures/m18-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `State.ExitCode` | Clasifica el fallo en segundos | Se busca a ciegas en los registros |
| `State.Error` | El motivo cuando el proceso ni arrancó | `docker logs` sale vacío y no hay pista |
| `State.OOMKilled` | Distingue «sin memoria» de «lo detuvieron» | Se confunde un problema de memoria con uno de señales |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Provocar cuatro fallas distintas**

Creamos cuatro contenedores que fallan por razones diferentes (sin `--rm`, para poder inspeccionarlos después).

```bash
mkdir -p ~/labs/docker/aurora/diagnostico && cd ~/labs/docker/aurora/diagnostico
docker rm -f falla-127 falla-126 falla-137 falla-1 > /dev/null 2>&1 || true
docker run --name falla-127 alpine:3.25 servidor-aurora > /dev/null 2>&1
docker run --name falla-126 alpine:3.25 /etc/hosts > /dev/null 2>&1
docker run --name falla-137 --memory 32m alpine:3.25 sh -c 'cat /dev/zero | head -c 100m | tail' > /dev/null 2>&1
docker run --name falla-1 alpine:3.25 sh -c 'echo "ERROR: no se pudo conectar a la base de datos" >&2; exit 1' > /dev/null 2>&1
docker ps -a --filter name=falla- --format '{{.Names}}\t{{.State}}' | sort
```

```salida
falla-1	exited
falla-126	created
falla-127	created
falla-137	exited
```

Dos quedaron `exited` (el proceso arrancó y terminó) y dos quedaron `created`: el motor creó el contenedor pero **su proceso nunca llegó a arrancar**. Esa diferencia ya dice dónde buscar.

**Ejemplo 2 · El diagnóstico con `docker inspect`**

Un solo formato que muestra código, error del motor y si fue por memoria.

```bash
for c in falla-127 falla-126 falla-137 falla-1; do docker inspect "$c" --format "{{.Name}} · código {{.State.ExitCode}} · OOM {{.State.OOMKilled}} · {{.State.Error}}" | sed -E 's/failed to create task.*error during container init: //'; done
docker logs falla-1
```

```salida
/falla-127 · código 127 · OOM false · exec: "servidor-aurora": executable file not found in $PATH
/falla-126 · código 126 · OOM false · exec: "/etc/hosts": permission denied
/falla-137 · código 137 · OOM true · 
/falla-1 · código 1 · OOM false · 
ERROR: no se pudo conectar a la base de datos
```

- `falla-127`: el motor dice exactamente qué no encontró (`servidor-aurora` en el `$PATH`).
- `falla-126`: el archivo existe, pero no es ejecutable.
- `falla-137`: `OOM true`, se quedó sin memoria; la solución es subir el límite o arreglar el consumo, no tocar el código de señales.
- `falla-1`: el motor arrancó bien el proceso; el error es de la aplicación y está en sus registros.

**Ejemplo 3 · El error de `docker` mismo: 125**

```bash
docker run --rm --memoria 1g alpine:3.25 true 2>&1 | head -n 1; echo "código: ${PIPESTATUS[0]}"
docker rm falla-127 falla-126 falla-137 falla-1 > /dev/null
```

```salida
unknown flag: --memoria
código: 125
```

El 125 nunca llegó a crear un contenedor: la opción `--memoria` no existe (es `--memory`).

#### Comprueba que funciona

1. Ejecuta los ejemplos y relaciona cada código con su fila de la tabla.
2. Crea un contenedor que termine con 0 aunque debería seguir corriendo (`docker run -d --name corto alpine:3.25 echo hola`) y explica con la tabla por qué aparece `Exited (0)`.
3. **Rompe y comprueba · 2 min:** predice el código de un script sin permiso de ejecución. Crea `inicio.sh` con `echo hola`, construye una imagen que haga `COPY inicio.sh /` y `CMD ["/inicio.sh"]` sin `chmod +x`, y ejecútala: código 126 y `permission denied` en `State.Error`. Agrega `RUN chmod +x /inicio.sh` (o `COPY --chmod=755`) y vuelve a probar.

**Si no ves eso:** si `falla-137` sale con `OOM false`, tu sistema puede tener el intercambio (*swap*) activado y el proceso tardó más en llegar al límite; agrega `--memory-swap 32m` para que el límite incluya el intercambio.

---

### Tema 2: «Está corriendo pero no responde»: depurar la red · Experto · 45 min

#### Explicación

El contenedor dice `Up`, el puerto está publicado, y aun así `curl` falla. Hay un orden para buscar, de afuera hacia adentro:

1. **¿El proceso escucha en el puerto correcto y en la interfaz correcta?** El error más común: la aplicación escucha en **`127.0.0.1`** dentro del contenedor. Eso es el `localhost` del contenedor (su propio namespace de red, capítulo 17), donde no llega el tráfico que entra por el puerto publicado. Debe escuchar en **`0.0.0.0`** (todas las interfaces). Se ve con `netstat -tln` dentro del contenedor.
2. **¿El puerto publicado apunta al puerto interno correcto?** `-p 8080:3000` exige que la aplicación escuche en el 3000 *dentro*. `docker port` lo muestra.
3. **Entre contenedores: ¿están en la misma red?** El DNS interno solo resuelve nombres de contenedores **de la misma red definida por el usuario** (capítulo 5). Se comprueba con `nslookup` desde un contenedor de herramientas.

Para mirar desde dentro sin instalar nada en la imagen, se lanza un **contenedor de herramientas en el namespace de red del contenedor problemático**: `docker run --rm --network container:<nombre> alpine:3.25 …` (capítulo 17). La imagen de producción no necesita traer `curl` ni `netstat`.

#### Ejemplos

```animacion
dk18-red
```

![Captura real: netstat muestra la API escuchando en 127.0.0.1:3000, curl desde fuera falla con conexión reiniciada, y tras escuchar en 0.0.0.0 responde; nslookup falla entre redes distintas](./figures/m18-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Escuchar en `0.0.0.0` | Acepta el tráfico que entra por el puerto publicado | `Up` pero ninguna conexión desde fuera |
| `netstat -tln` en el namespace del contenedor | Muestra en qué IP y puerto escucha de verdad | Se adivina en vez de mirar |
| Misma red definida por el usuario | El DNS interno resuelve los nombres | `bad address` o `can't resolve` entre servicios |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Una API que escucha donde no debe**

`diagnostico/api/server.mjs`

```javascript
import http from 'node:http';

// ✘ 127.0.0.1: solo acepta conexiones desde dentro del propio contenedor
const HOST = process.env.HOST ?? '127.0.0.1';

http
  .createServer((req, res) => res.end('{"estado":"ok"}\n'))
  .listen(3000, HOST, () => console.log(`escuchando en ${HOST}:3000`));
```

`diagnostico/api/Dockerfile`

```dockerfile
FROM node:26-alpine
WORKDIR /app
COPY server.mjs .
USER node
EXPOSE 3000
CMD ["node", "server.mjs"]
```

```bash
cd ~/labs/docker/aurora/diagnostico/api
docker build -q -t aurora/diag-api:1.0 . > /dev/null
docker rm -f aurora-diag > /dev/null 2>&1 || true
docker run -d --name aurora-diag -p 8090:3000 aurora/diag-api:1.0 > /dev/null
sleep 1
docker ps --filter name=aurora-diag --format '{{.Names}}: {{.Status}}' | sed -E 's/Up .*/Up/'
curl -sS localhost:8090 2>&1 | tail -n 1
```

```salida
aurora-diag: Up
curl: (56) Recv failure: Connection reset by peer
```

`Up`, puerto publicado… y la conexión se cae.

**Ejemplo 2 · Mirar desde dentro, sin tocar la imagen**

Un contenedor de herramientas en el namespace de red de `aurora-diag`.

```bash
docker port aurora-diag
docker run --rm --network container:aurora-diag alpine:3.25 netstat -tln 2>/dev/null | grep 3000
docker run --rm --network container:aurora-diag alpine:3.25 wget -qO- localhost:3000
```

```salida
3000/tcp -> 0.0.0.0:8090
tcp        0      0 127.0.0.1:3000          0.0.0.0:*               LISTEN      
{"estado":"ok"}
```

El puerto publicado apunta bien al 3000, y desde dentro la API responde. Pero escucha en `127.0.0.1:3000`: solo para conexiones que nacen dentro del contenedor. La corrección es una variable de entorno, sin reconstruir:

```bash
docker rm -f aurora-diag > /dev/null
docker run -d --name aurora-diag -p 8090:3000 -e HOST=0.0.0.0 aurora/diag-api:1.0 > /dev/null
sleep 1
docker run --rm --network container:aurora-diag alpine:3.25 netstat -tln 2>/dev/null | grep 3000
curl -s localhost:8090
docker rm -f aurora-diag > /dev/null
```

```salida
tcp        0      0 0.0.0.0:3000            0.0.0.0:*               LISTEN      
{"estado":"ok"}
```

**Ejemplo 3 · Dos servicios que no se encuentran**

La API está en una red y el cliente en otra.

```bash
docker network create red-api > /dev/null; docker network create red-cliente > /dev/null
docker run -d --name aurora-api-red --network red-api -e HOST=0.0.0.0 aurora/diag-api:1.0 > /dev/null
sleep 1
docker run --rm --network red-cliente alpine:3.25 sh -c 'nslookup aurora-api-red > /dev/null 2>&1 && echo "resuelve" || echo "no resuelve aurora-api-red"'
docker network connect red-cliente aurora-api-red
docker run --rm --network red-cliente alpine:3.25 wget -qO- aurora-api-red:3000
docker rm -f aurora-api-red > /dev/null; docker network rm red-api red-cliente > /dev/null
```

```salida
no resuelve aurora-api-red
{"estado":"ok"}
```

`docker network connect` agrega la API a la red del cliente (un contenedor puede estar en varias redes, capítulo 5) y el nombre resuelve.

#### Comprueba que funciona

1. Ejecuta los tres ejemplos y anota, para cada uno, el comando que reveló el problema.
2. Con la API escuchando en `0.0.0.0`, publica `-p 8090:4000` (puerto interno equivocado) y diagnostícalo con `docker port` y `netstat`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si usas la red por defecto (`bridge`). Arranca dos contenedores sin `--network` y prueba `nslookup` del nombre de uno desde el otro: no resuelve, porque la red `bridge` por defecto no tiene DNS de nombres. Solo las redes que creas tú (o las de Compose) lo tienen.

**Si no ves eso:** si `netstat` no muestra nada con `grep 3000`, el proceso ni siquiera abrió el puerto: mira `docker logs` (puede haber fallado al arrancar o escuchar en otro puerto).

---

### Tema 3: El disco se llena: medir y limpiar con filtros · Experto · 35 min

#### Explicación

Docker acumula: imágenes viejas, contenedores detenidos, volúmenes huérfanos y, sobre todo, **caché de construcción**. En un servidor de CI, el disco se llena en semanas. Primero se **mide**, luego se limpia **con filtros**, nunca a ciegas.

- **`docker system df`** resume cuánto ocupa cada tipo y cuánto es **recuperable** (*reclaimable*); con `-v`, el detalle por objeto.
- Cada tipo tiene su `prune`: `docker container prune`, `docker image prune` (solo imágenes *colgadas*, sin etiqueta; con `-a`, todas las que ningún contenedor usa), `docker volume prune` (solo volúmenes **anónimos** sin usar; con `-a`, también los con nombre), `docker builder prune` (caché de BuildKit).
- **`--filter`** limita qué se borra: `until=24h` (más viejo que 24 horas) y `label=…` (con una etiqueta). Marcar con **labels** lo temporal (`aurora.tmp=true`) permite limpiar solo eso.

**Peligro:** `docker system prune -a --volumes` borra también **volúmenes con nombre sin usar**, es decir, **datos** de una base de datos que justo estaba detenida. En producción, los volúmenes se limpian a mano, uno por uno, después de comprobar qué contienen.

#### Ejemplos

```animacion
dk18-disco
```

![Captura real: docker system df mide el espacio por tipo, y docker image prune con el filtro label=aurora.tmp=true borra solo las imágenes temporales y deja la etiquetada como estable](./figures/m18-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `docker system df` | Medir antes de borrar | Se limpia sin saber qué ocupa espacio |
| `--filter label=` | Borrar solo lo marcado como temporal | Un `prune -a` se lleva imágenes que necesitabas |
| `--filter until=` | Conservar lo reciente | Se borra la caché de la construcción de hace un minuto |
| Volúmenes a mano | Los datos no se borran por accidente | `--volumes` borra la base de datos detenida |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Medir**

```bash
cd ~/labs/docker/aurora/diagnostico
docker system df --format '{{.Type}}'
```

```salida
Images
Containers
Local Volumes
Build Cache
```

Los cuatro tipos que ocupan disco. En tu máquina, `docker system df` sin `--format` muestra además el tamaño y lo recuperable de cada uno.

**Ejemplo 2 · Marcar lo temporal con labels**

Construimos tres imágenes: dos temporales (con la label `aurora.tmp=true`) y una estable.

`diagnostico/tmp/Dockerfile`

```dockerfile
FROM alpine:3.25
ARG VARIANTE
# La label se decide al construir: temporal o estable
ARG TEMPORAL=false
LABEL aurora.tmp=$TEMPORAL
RUN echo "variante $VARIANTE" > /variante.txt
```

```bash
cd ~/labs/docker/aurora/diagnostico/tmp
docker build -q --build-arg VARIANTE=a --build-arg TEMPORAL=true -t aurora/prueba:a . > /dev/null
docker build -q --build-arg VARIANTE=b --build-arg TEMPORAL=true -t aurora/prueba:b . > /dev/null
docker build -q --build-arg VARIANTE=estable -t aurora/prueba:estable . > /dev/null
docker images aurora/prueba --format '{{.Tag}}' | sort
docker images --filter label=aurora.tmp=true --format '{{.Tag}}' | sort
```

```salida
a
b
estable
a
b
```

**Ejemplo 3 · Limpiar solo lo temporal**

```bash
docker image prune -af --filter label=aurora.tmp=true | grep '^untagged:' | sort
docker images aurora/prueba --format '{{.Tag}}'
docker builder prune -f --filter until=1h > /dev/null && echo "caché de construcción de más de 1 h: borrada"
docker rmi aurora/prueba:estable > /dev/null
```

```salida
untagged: aurora/prueba:a
untagged: aurora/prueba:b
estable
caché de construcción de más de 1 h: borrada
```

Se borraron las dos temporales y sobrevivió la estable. `builder prune --filter until=1h` solo borra caché de construcción de hace más de una hora: lo de hoy se conserva para las próximas construcciones.

#### Comprueba que funciona

1. En tu máquina, ejecuta `docker system df` y luego `docker system df -v | head -n 20`: identifica la imagen más grande.
2. Ejecuta `docker volume ls -f dangling=true`: son volúmenes que ningún contenedor usa. Antes de borrar uno, mira su contenido con `docker run --rm -v <volumen>:/v alpine:3.25 ls /v`.
3. **Rompe y comprueba · 2 min:** predice qué borra `docker volume prune` con un volumen con nombre sin usar. Crea `docker volume create datos-importantes` y ejecuta `docker volume prune -f`: no lo borra (desde Docker 23 solo borra anónimos). Con `docker volume prune -af` sí lo borra. Por eso `-a` con volúmenes es una decisión, no una rutina.

**Si no ves eso:** si `docker image prune` no borra una imagen que esperabas, es porque un contenedor (aunque esté detenido) la usa: bórralo primero o revisa con `docker ps -a --filter ancestor=<imagen>`.

---

### Tema 4: Actualizar sin sustos: versiones fijas, recreación y vuelta atrás · Experto · 40 min

#### Explicación

Actualizar un servicio en producción tiene tres riesgos: no saber qué versión corre, tumbar todo para cambiar una pieza, y no poder volver atrás si la nueva falla. Las prácticas que los eliminan:

- **Versiones explícitas**, nunca `latest`: la etiqueta de la imagen sale de una variable (`image: aurora/tienda:${VERSION:-1.0}`) y se cambia al desplegar. Para la máxima garantía, se fija también el **digest** (`imagen:1.0@sha256:…`): la etiqueta podría moverse, el digest no.
- **`docker compose up -d`** recrea **solo** los servicios cuya configuración o imagen cambió; los demás siguen corriendo (`Running`).
- **`--wait`** espera a que los servicios queden `healthy` (capítulo 7): si la versión nueva no pasa su healthcheck, el despliegue termina con error y lo sabes al instante.
- **Vuelta atrás** (*rollback*): desplegar de nuevo la versión anterior, que sigue en la máquina y en el registro.

#### Ejemplos

```animacion
dk18-rollback
```

![Captura real: VERSION=2.0 recrea solo la web, la 2.0 no pasa su healthcheck y compose up --wait falla, y la vuelta a la 1.0 deja el servicio healthy de nuevo](./figures/m18-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `${VERSION:-1.0}` | La versión se elige al desplegar | Hay que editar el archivo en cada despliegue |
| `up -d` recrea solo lo cambiado | Una actualización no reinicia toda la pila | Caída de servicios que no cambiaron |
| `--wait` + healthcheck | Una versión rota se detecta en el despliegue | La versión rota queda en producción sin que nadie lo note |
| Conservar la versión anterior | Volver atrás toma segundos | Hay que reconstruir con prisa en medio del incidente |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Dos versiones y una pila con versión variable**

`diagnostico/tienda/Dockerfile`

```dockerfile
FROM nginx:1.30-alpine
ARG VERSION
RUN echo "Tienda Aurora versión $VERSION" > /usr/share/nginx/html/index.html
# La 2.0 trae un error: su healthcheck pide una página que no existe.
# ENV (no solo ARG): el healthcheck corre con el contenedor en marcha, donde los ARG ya no existen
ARG SALUD=/index.html
ENV SALUD=$SALUD
HEALTHCHECK --interval=2s --timeout=2s --retries=3 \
  CMD wget -qO- "http://127.0.0.1$SALUD" > /dev/null || exit 1
```

`diagnostico/tienda/compose.yaml`

```yaml
name: aurora-tienda

services:
  web:
    image: aurora/tienda:${VERSION:-1.0}
    ports:
      - "8095:80"

  cache:
    image: redis:8-alpine
```

```bash
cd ~/labs/docker/aurora/diagnostico/tienda
docker build -q --build-arg VERSION=1.0 -t aurora/tienda:1.0 . > /dev/null
docker build -q --build-arg VERSION=2.0 --build-arg SALUD=/salud -t aurora/tienda:2.0 . > /dev/null
docker compose up -d --wait > /dev/null 2>&1
curl -s localhost:8095
docker compose ps --format '{{.Service}}\t{{.Image}}\t{{.Status}}' | sed -E 's/Up [^(]*/Up /'
```

```salida
Tienda Aurora versión 1.0
cache	redis:8-alpine	Up 
web	aurora/tienda:1.0	Up (healthy)
```

**Ejemplo 2 · Actualizar a la 2.0**

```bash
VERSION=2.0 docker compose up -d --wait > /tmp/despliegue.txt 2>&1; echo "código del despliegue: $?"
grep -E 'cache-1 Running|web-1 Recreated|unhealthy' /tmp/despliegue.txt | sed -E 's/^ *//; s/ +[0-9.]+s$//' | sort -u
docker compose ps --format '{{.Service}}\t{{.Image}}\t{{.Status}}' | sed -E 's/Up [^(]*/Up /'
```

```salida
código del despliegue: 1
Container aurora-tienda-cache-1 Running 
Container aurora-tienda-web-1 Recreated 
container aurora-tienda-web-1 is unhealthy
cache	redis:8-alpine	Up 
web	aurora/tienda:2.0	Up (unhealthy)
```

Compose recreó **solo** `web` (`cache` siguió `Running`). La 2.0 no pasó su healthcheck, `--wait` terminó con error y `docker compose ps` lo confirma: `unhealthy`.

**Ejemplo 3 · Volver atrás**

```bash
VERSION=1.0 docker compose up -d --wait > /dev/null 2>&1; echo "código del despliegue: $?"
curl -s localhost:8095
docker compose ps --format '{{.Service}}\t{{.Image}}\t{{.Status}}' | sed -E 's/Up [^(]*/Up /'
docker compose down > /dev/null 2>&1
```

```salida
código del despliegue: 0
Tienda Aurora versión 1.0
cache	redis:8-alpine	Up 
web	aurora/tienda:1.0	Up (healthy)
```

En segundos vuelve la 1.0, `healthy`. La 2.0 queda en la máquina para investigar su error con calma.

#### Comprueba que funciona

1. Ejecuta los tres ejemplos y anota cuánto tardó la vuelta atrás.
2. Ejecuta `docker compose up -d` dos veces seguidas sin cambiar nada: la segunda vez todo queda `Running`, nada se recrea.
3. **Rompe y comprueba · 2 min:** predice qué pasa sin `--wait`. Despliega la 2.0 con `VERSION=2.0 docker compose up -d; echo $?`: el código es 0 aunque la versión está rota, porque Compose solo comprobó que el contenedor arrancó. A los pocos segundos `docker compose ps` dice `unhealthy`. Vuelve a la 1.0.

**Si no ves eso:** si `curl` sigue mostrando la 2.0 después de volver atrás, el navegador o un proxy guardó la página en caché; con `curl` no pasa. Si `docker compose ps` muestra la imagen `aurora/tienda:2.0`, revisa que exportaste `VERSION=1.0` en el mismo comando.

**Para ir más allá:** [Códigos de salida de docker run](https://docs.docker.com/engine/containers/run/#exit-status) · [Redes: solución de problemas](https://docs.docker.com/engine/network/) · [Limpiar objetos sin usar](https://docs.docker.com/engine/manage-resources/pruning/) · [compose up](https://docs.docker.com/reference/cli/docker/compose/up/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: dk18-prune
pregunta: ¿Qué comando libera espacio borrando contenedores parados, imágenes sin usar y redes huérfanas?
texto: docker system prune
pista: "Prune" = podar.
paso: Con el tiempo se acumulan recursos sin usar que ocupan disco.
paso: docker system prune los elimina y libera espacio.
```

```practica
id: dk18-inspect
pregunta: Para ver la configuración detallada (red, montajes, variables) de un contenedor, ¿qué comando usas?
texto: docker inspect
pista: Devuelve un JSON con todo el detalle.
paso: logs muestra la salida; aquí quieres la configuración.
paso: docker inspect <c> entrega el JSON completo de su estado y config.
```
