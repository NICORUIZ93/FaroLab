# Módulo 4: Datos: volúmenes, bind mounts y tmpfs

**Objetivo:** guardar datos que sobrevivan a los contenedores. Crear y usar **volúmenes** nombrados, correr PostgreSQL 18 sin perder la base al borrar el contenedor, editar archivos en vivo con **bind mounts**, usar memoria temporal con **tmpfs** y respaldar y restaurar un volumen.

**Vienes de:** [Módulo 3: Capas, caché, `.dockerignore` y multi-stage](/curso/docker/3).

**Sigues con:** [Módulo 5: Redes: bridge, DNS interno y puertos](/curso/docker/5).

Trabajas en `~/labs/docker/aurora`. Cada salida es la que dio Docker Engine 29.10 al ejecutar el ejemplo.

## Aprende construyendo

### Tema 1: Por qué se pierden los datos y qué es un volumen · Fundamentos · 35 min

#### Explicación

En el capítulo 0 viste que lo que escribe un contenedor vive en su **capa escribible**, y que esa capa se borra con el contenedor. Para una página de prueba da igual; para la base de datos de la tienda sería una catástrofe: actualizar la imagen de PostgreSQL significa borrar el contenedor viejo y crear uno nuevo.

La solución es guardar los datos **fuera** del contenedor y conectarlos a una carpeta de adentro. Docker ofrece tres formas de hacerlo (los **montajes**):

| Tipo | Dónde viven los datos | Para qué se usa |
|---|---|---|
| **Volumen** | En un área que administra Docker (`/var/lib/docker/volumes/…`) | Bases de datos y cualquier dato de la aplicación |
| **Bind mount** | En una carpeta tuya, la que elijas | Desarrollo: editar código o configuración en vivo (tema 3) |
| **tmpfs** | En la memoria RAM, nunca en disco | Archivos temporales o sensibles que no deben persistir (tema 4) |

Un **volumen** se crea con `docker volume create nombre` (o solo, la primera vez que lo usas) y se conecta con **`-v nombre:/ruta/adentro`**. Lo que el contenedor escribe en `/ruta/adentro` va a parar al volumen. El volumen **no se borra** con `docker rm`: hay que borrarlo a propósito con `docker volume rm`. Un mismo volumen se puede conectar a varios contenedores, uno detrás de otro o a la vez.

Por qué funciona: el montaje reemplaza esa carpeta del contenedor por la del volumen, por encima de las capas de la imagen. Las escrituras ahí no tocan la capa escribible.

#### Ejemplos

```animacion
dk04-volumen
```

![Captura real: dos contenedores efímeros escriben pedidos en el volumen aurora-datos y un tercero los lee todos](./figures/m04-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `docker volume create` | Crea un espacio de datos que no depende de ningún contenedor | Los datos viven en la capa escribible y mueren con el contenedor |
| `-v nombre:/ruta` | Conecta el volumen a una carpeta del contenedor | El programa escribe en su capa escribible, no en el volumen |
| `docker volume rm` | Borra los datos cuando ya no los quieres | Los volúmenes huérfanos ocupan disco para siempre |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Sin volumen, los datos mueren**

```bash
docker run --name temporal alpine:3.25 sh -c 'echo "pedido 1" >> /datos.txt'
docker rm temporal
docker run --rm alpine:3.25 cat /datos.txt
```

```salida
temporal
cat: can't open '/datos.txt': No such file or directory
```

El pedido se escribió en la capa escribible de `temporal`, y `docker rm` se la llevó.

**Ejemplo 2 · Con volumen, los datos quedan**

Tres contenedores distintos, todos con `--rm` (se borran al terminar), comparten el volumen `aurora-datos`.

```bash
docker volume create aurora-datos
docker run --rm -v aurora-datos:/datos alpine:3.25 sh -c 'echo "pedido 1: café" >> /datos/pedidos.txt'
docker run --rm -v aurora-datos:/datos alpine:3.25 sh -c 'echo "pedido 2: panela" >> /datos/pedidos.txt'
docker run --rm -v aurora-datos:/datos alpine:3.25 cat /datos/pedidos.txt
```

```salida
aurora-datos
pedido 1: café
pedido 2: panela
```

Ningún contenedor sobrevivió, pero los dos pedidos sí: viven en el volumen.

**Ejemplo 3 · Inspeccionar y borrar volúmenes**

```bash
docker volume ls --filter name=aurora
docker volume inspect aurora-datos --format 'Driver: {{.Driver}} · Carpeta en el motor: {{.Mountpoint}}'
docker volume rm aurora-datos
docker volume ls --filter name=aurora
```

```salida
DRIVER    VOLUME NAME
local     aurora-datos
Driver: local · Carpeta en el motor: /var/lib/docker/volumes/aurora-datos/_data
aurora-datos
DRIVER    VOLUME NAME
```

`Mountpoint` es la carpeta donde el motor guarda el volumen. En Linux está en tu disco; en Windows y macOS está dentro de la máquina virtual de Docker Desktop, así que no la busques en tu Finder: usa contenedores para leerla, como en el ejemplo 2. Después de `volume rm`, los pedidos desaparecen de verdad.

#### Comprueba que funciona

1. Repite el ejemplo 2 y agrega un tercer pedido; luego léelos todos con otro contenedor.
2. Ejecuta `docker volume ls` y encuentra `aurora-datos` en la lista.
3. **Rompe y comprueba · 2 min:** predice qué pasa si escribes mal el nombre del volumen al leer. Ejecuta `docker run --rm -v aurora-dato:/datos alpine:3.25 cat /datos/pedidos.txt` (sin la `s`). Verás `No such file or directory`, y `docker volume ls` mostrará un volumen nuevo, vacío, llamado `aurora-dato`: `-v` crea el volumen si no existe, sin avisar. Bórralo con `docker volume rm aurora-dato`.

**Si no ves eso:** si `docker volume rm` responde `volume is in use`, algún contenedor (aunque esté detenido) todavía lo tiene conectado: búscalo con `docker ps -a --filter volume=aurora-datos` y bórralo primero.

---

### Tema 2: PostgreSQL 18 con un volumen · Fundamentos · 45 min

#### Explicación

La imagen oficial de **PostgreSQL** es el caso típico de volumen: el servidor guarda la base en una carpeta, y esa carpeta debe ser un volumen. La imagen se configura con variables de entorno:

- **`POSTGRES_PASSWORD`** (obligatoria): contraseña del usuario administrador `postgres`. Para el laboratorio usamos una de prueba; en el capítulo 7 la pasarás como secreto.
- **`POSTGRES_DB`**: crea una base con ese nombre al iniciar por primera vez.

La primera vez que arranca con un volumen vacío, la imagen **inicializa** la base (crea archivos, usuario y base). Las siguientes veces encuentra los datos y los usa tal cual, sin volver a inicializar.

**Cuidado con la versión 18.** Hasta PostgreSQL 17 se montaba el volumen en `/var/lib/postgresql/data`. Desde la 18, la imagen guarda los datos en `/var/lib/postgresql/18/docker` y el volumen va en **`/var/lib/postgresql`** (un nivel arriba), para que una futura actualización a la 19 pueda convivir en el mismo volumen. Si copias un tutorial viejo con `/data`, el contenedor no arranca (lo verás en el «Rompe y comprueba»).

Para saber si el servidor ya acepta conexiones usamos **`pg_isready`**, una herramienta que viene en la imagen. Y para hablarle a la base usamos **`psql`**, el cliente de PostgreSQL, con `docker exec`.

#### Ejemplos

```animacion
dk04-postgres
```

![Captura real: después de borrar el contenedor aurora-db, uno nuevo con el mismo volumen sigue mostrando los tres productos](./figures/m04-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `-v aurora-pg:/var/lib/postgresql` | Guarda la base fuera del contenedor | Borrar o actualizar el contenedor borra la base |
| `POSTGRES_PASSWORD` | La imagen exige una contraseña para el administrador | El contenedor termina con `Database is uninitialized and superuser password is not specified` |
| `pg_isready` | Espera a que el servidor acepte conexiones | `psql` falla si lo llamas mientras PostgreSQL todavía arranca |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Arrancar PostgreSQL con su volumen**

`until … do … done` repite `pg_isready` cada segundo hasta que responde que acepta conexiones.

```bash
docker volume create aurora-pg
docker run -d --name aurora-db -e POSTGRES_PASSWORD=aurora-dev -e POSTGRES_DB=tienda -v aurora-pg:/var/lib/postgresql postgres:18-alpine
until docker exec aurora-db pg_isready -U postgres -d tienda > /dev/null; do sleep 1; done
docker exec aurora-db pg_isready -U postgres -d tienda
docker exec aurora-db psql -U postgres -d tienda -tAc 'SELECT version()' | cut -c 1-40
```

```salida
aurora-pg
5007fc7669557811162bd80a8a93475afb8dbf584442b67fa21e494d9072c2fe
/run/postgresql:5432 - accepting connections
PostgreSQL 18.7 on x86_64-pc-linux-musl,
```

`-tAc` le pide a `psql` solo el resultado, sin encabezados ni bordes (`-t` sin títulos, `-A` sin alinear, `-c` ejecuta la consulta).

**Ejemplo 2 · Guardar los productos**

`docker exec -i` le pasa al contenedor lo que llega por la entrada estándar: aquí, el SQL del archivo.

`db/productos.sql`

```sql
-- Catálogo de la Tienda Aurora: precios en pesos colombianos
CREATE TABLE productos (
  id     SERIAL PRIMARY KEY,
  nombre TEXT    NOT NULL,
  precio INTEGER NOT NULL CHECK (precio > 0)
);

INSERT INTO productos (nombre, precio) VALUES
  ('Café de Huila 500 g', 18900),
  ('Panela orgánica 1 kg', 6500),
  ('Arepas de maíz x10', 9800);
```

```bash
cd ~/labs/docker/aurora
docker exec -i aurora-db psql -U postgres -d tienda < db/productos.sql
docker exec aurora-db psql -U postgres -d tienda -c 'SELECT id, nombre, precio FROM productos ORDER BY id'
```

```salida
CREATE TABLE
INSERT 0 3
 id |        nombre        | precio 
----+----------------------+--------
  1 | Café de Huila 500 g  |  18900
  2 | Panela orgánica 1 kg |   6500
  3 | Arepas de maíz x10   |   9800
(3 rows)
```

**Ejemplo 3 · Borrar el contenedor, conservar la base**

Simulamos una actualización: borramos el contenedor y creamos otro con la misma imagen y el mismo volumen.

```bash
docker rm -f aurora-db
docker run -d --name aurora-db -e POSTGRES_PASSWORD=aurora-dev -e POSTGRES_DB=tienda -v aurora-pg:/var/lib/postgresql postgres:18-alpine
until docker exec aurora-db pg_isready -U postgres -d tienda > /dev/null; do sleep 1; done
docker exec aurora-db psql -U postgres -d tienda -tAc 'SELECT count(*) FROM productos'
docker logs aurora-db 2>&1 | grep -E 'Skipping initialization|ready to accept' | head -n 2
```

```salida
aurora-db
686dec390bfb4f181e74728f81feccdb71a4393d47cbe44dc29cd4bde6530665
3
PostgreSQL Database directory appears to contain a database; Skipping initialization
2026-12-15 02:32:10.332 UTC [1] LOG:  database system is ready to accept connections
```

Los tres productos siguen ahí. El registro lo confirma: `Skipping initialization` (encontró datos y no volvió a crear la base).

#### Comprueba que funciona

1. Inserta un cuarto producto con `docker exec aurora-db psql -U postgres -d tienda -c "INSERT INTO productos (nombre, precio) VALUES ('Bocadillo veleño', 4200)"`, borra el contenedor, créalo de nuevo y cuenta: deben ser 4.
2. Ejecuta `docker volume inspect aurora-pg` y confirma que el volumen existe aunque borres el contenedor.
3. **Rompe y comprueba · 2 min:** predice qué pasa con la ruta de los tutoriales viejos. Arranca un contenedor de prueba con `docker run -d --name db-vieja -e POSTGRES_PASSWORD=x -v db-vieja:/var/lib/postgresql/data postgres:18-alpine` y mira `docker logs db-vieja`. Empieza con `Error: in 18+, these Docker images are configured to store database data in a format which is compatible with "pg_ctlcluster"` y el contenedor queda `Exited (1)`. Bórralo con `docker rm -f db-vieja && docker volume rm db-vieja`.

**Si no ves eso:** si `until` no termina nunca, mira `docker logs aurora-db`: el error más común es olvidar `POSTGRES_PASSWORD`, y el contenedor se detiene enseguida.

---

### Tema 3: Bind mounts: tu carpeta dentro del contenedor · Fundamentos · 35 min

#### Explicación

Un **bind mount** conecta una carpeta **de tu computador** con una carpeta del contenedor. No es una copia: es la misma carpeta vista desde dos lados. Si editas un archivo en tu editor, el contenedor ve el cambio al instante, sin reconstruir la imagen ni reiniciar nada. Es la herramienta de desarrollo por excelencia.

La sintaxis corta es la misma `-v`, pero con una **ruta absoluta** a la izquierda: `-v "$PWD/sitio":/usr/share/nginx/html`. `$PWD` es tu carpeta actual (en PowerShell, `${PWD}`). Si a la izquierda pones un nombre sin `/`, Docker entiende un volumen, no una carpeta.

Existe una sintaxis larga, más explícita y recomendada en scripts: **`--mount type=bind,source=…,target=…,readonly`**. Diferencia importante: si la carpeta de origen no existe, `-v` la crea vacía en silencio, mientras que `--mount` falla y te avisa.

**`:ro` (solo lectura)** impide que el contenedor modifique tus archivos. Úsalo siempre que el contenedor solo necesite leer, como un servidor web que sirve tus páginas: si alguien compromete el contenedor, no puede tocar tu código.

Los bind mounts dependen de la estructura de carpetas de **tu** máquina, así que no se usan en producción para la aplicación: ahí el código va dentro de la imagen (capítulo 2) y los datos en volúmenes.

#### Ejemplos

```animacion
dk04-bind
```

![Captura real: la página servida por Nginx cambia en cuanto se edita sitio/index.html en el computador, sin reiniciar el contenedor](./figures/m04-tema3-ej1.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Ruta absoluta (`"$PWD/sitio"`) | Le dice a Docker que es una carpeta tuya y no un volumen | `sitio:/…` crea un volumen llamado `sitio`, vacío |
| `:ro` | El contenedor solo puede leer tus archivos | Un proceso del contenedor podría borrar o cambiar tu código |
| `--mount` | Sintaxis explícita que falla si la carpeta no existe | `-v` crea una carpeta vacía y el error se nota tarde |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Editar en vivo**

`sitio/index.html`

```html
<!-- Página de la Tienda Aurora servida desde un bind mount -->
<!-- meta charset: sin ella el navegador muestra «cafÃ©» en vez de «café» -->
<meta charset="utf-8">
<h1>Tienda Aurora</h1>
<p>Ofertas de la semana: café de Huila a $18.900</p>
```

```bash
cd ~/labs/docker/aurora
docker run -d --name aurora-web -p 8080:80 -v "$PWD/sitio":/usr/share/nginx/html:ro nginx:1.30-alpine
sleep 1
curl -s http://localhost:8080/
sed -i.bak 's/\$18.900/$17.500/' sitio/index.html && rm sitio/index.html.bak
curl -s http://localhost:8080/
```

```salida
efa70b6519dd91853ca8a3cd60f7c9c6e3c645408daed29478196e165bc3eb65
<!-- Página de la Tienda Aurora servida desde un bind mount -->
<!-- meta charset: sin ella el navegador muestra «cafÃ©» en vez de «café» -->
<meta charset="utf-8">
<h1>Tienda Aurora</h1>
<p>Ofertas de la semana: café de Huila a $18.900</p>
<!-- Página de la Tienda Aurora servida desde un bind mount -->
<!-- meta charset: sin ella el navegador muestra «cafÃ©» en vez de «café» -->
<meta charset="utf-8">
<h1>Tienda Aurora</h1>
<p>Ofertas de la semana: café de Huila a $17.500</p>
```

Cambiaste el archivo en **tu** carpeta y Nginx sirvió la versión nueva en la siguiente petición. Haz lo mismo desde tu editor y recarga `http://localhost:8080`.

**Ejemplo 2 · `:ro` protege tus archivos**

```bash
docker exec aurora-web sh -c 'echo hackeado > /usr/share/nginx/html/index.html'
docker inspect aurora-web --format '{{range .Mounts}}{{.Type}} {{.Source}} -> {{.Destination}} (escritura: {{.RW}}){{end}}'
```

```salida
sh: can't create /usr/share/nginx/html/index.html: Read-only file system
bind /root/labs/docker/aurora/sitio -> /usr/share/nginx/html (escritura: false)
```

El contenedor no puede escribir en tu carpeta: `Read-only file system`. `inspect` confirma el montaje: tipo `bind`, tu carpeta, la ruta de adentro y `escritura: false`.

**Ejemplo 3 · `--mount` falla donde `-v` se calla**

```bash
docker rm -f aurora-web
docker run -d --name web-mount -p 8081:80 --mount type=bind,source="$PWD/sitio-que-no-existe",target=/usr/share/nginx/html,readonly nginx:1.30-alpine
ls -d sitio-que-no-existe
```

```salida
aurora-web
docker: Error response from daemon: invalid mount config for type "bind": bind source path does not exist: /root/labs/docker/aurora/sitio-que-no-existe

Run 'docker run --help' for more information
ls: cannot access 'sitio-que-no-existe': No such file or directory
```

Con `--mount`, Docker se niega a arrancar porque la carpeta no existe, y no crea nada. Con `-v`, la habría creado vacía y Nginx habría servido un `403 Forbidden` difícil de entender.

#### Comprueba que funciona

1. Arranca `aurora-web` con el bind mount, abre `http://localhost:8080` y cambia el texto de `sitio/index.html` desde tu editor: al recargar, el navegador muestra el cambio.
2. Crea un archivo nuevo, `sitio/contacto.html`, y ábrelo en `http://localhost:8080/contacto.html` sin tocar el contenedor.
3. **Rompe y comprueba · 2 min:** predice qué pasa si olvidas la ruta absoluta. Borra el contenedor y arráncalo con `-v sitio:/usr/share/nginx/html:ro` (sin `$PWD/`). `curl -s http://localhost:8080/` muestra la página de **bienvenida de Nginx**, no la tuya, y `docker volume ls` tiene un volumen nuevo llamado `sitio`: Docker entendió un volumen y lo llenó con lo que traía la imagen en esa carpeta. Bórralo todo con `docker rm -f aurora-web && docker volume rm sitio`.

**Si no ves eso:** en Windows, ejecuta los comandos desde WSL o PowerShell y usa `${PWD}`; en `cmd` es `%cd%`. Si Docker Desktop pregunta si compartir la carpeta, acepta.

---

### Tema 4: tmpfs, respaldo y restauración de un volumen · Intermedio · 40 min

#### Explicación

**tmpfs** es un montaje que vive **en la memoria RAM**: rápido, y su contenido desaparece al detener el contenedor, sin tocar nunca el disco. Sirve para:

- Archivos temporales de alto movimiento (caché, sesiones de prueba).
- Datos sensibles que no deben quedar escritos en ningún disco.
- Contenedores con sistema de archivos de solo lectura (`--read-only`, capítulo 10) que aun así necesitan escribir en `/tmp`.

Se agrega con **`--tmpfs /ruta`**, con opciones como `--tmpfs /tmp:size=16m` para limitar cuánta memoria usa.

**Respaldar un volumen.** Un volumen no es un archivo que puedas copiar con el Finder. La técnica estándar es un contenedor de un solo uso que monta **el volumen** y **una carpeta tuya** (bind mount), y empaqueta lo primero en lo segundo con `tar`. Restaurar es lo mismo al revés, sobre un volumen nuevo.

Para bases de datos hay un detalle: copiar los archivos de un PostgreSQL **encendido** puede dar una copia inconsistente (a medio escribir). Lo seguro es detener el contenedor antes del `tar`, o mejor aún, usar la herramienta de la propia base: **`pg_dump`**, que saca un respaldo consistente en SQL con la base encendida.

#### Ejemplos

```animacion
dk04-respaldo
```

![Captura real: el respaldo pg_dump de la tienda restaurado en un volumen nuevo devuelve los mismos tres productos](./figures/m04-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `--tmpfs /tmp` | Escritura en memoria que nunca toca el disco | Datos temporales o sensibles quedan escritos en la capa del contenedor |
| Contenedor con `tar` | Un volumen solo se lee bien desde un contenedor | No tienes cómo sacar los datos del volumen a un archivo |
| `pg_dump` | Respaldo consistente con la base encendida | Un `tar` de una base en uso puede restaurarse corrupta |

Más ejemplos, de a un escalón:

**Ejemplo 1 · tmpfs vive en la memoria**

`df` muestra el sistema de archivos de cada carpeta: `/tmp` aparece como `tmpfs` con el tamaño que pediste.

```bash
docker run --rm --tmpfs /tmp:size=16m alpine:3.25 sh -c 'df -h /tmp; echo "sesión temporal" > /tmp/sesion.txt; cat /tmp/sesion.txt'
```

```salida
Filesystem                Size      Used Available Use% Mounted on
tmpfs                    16.0M         0     16.0M   0% /tmp
sesión temporal
```

**Ejemplo 2 · Respaldar y restaurar un volumen con `tar`**

Respaldamos `aurora-pg` en `respaldos/aurora-pg.tar.gz` (tu carpeta) con la base **detenida**, y lo restauramos en un volumen nuevo, `aurora-pg-copia`.

```bash
cd ~/labs/docker/aurora
mkdir -p respaldos
docker stop aurora-db > /dev/null
docker run --rm -v aurora-pg:/origen:ro -v "$PWD/respaldos":/respaldo alpine:3.25 tar -czf /respaldo/aurora-pg.tar.gz -C /origen .
docker start aurora-db > /dev/null
ls -lh respaldos | awk 'NR > 1 {print $5, $9}'
docker volume create aurora-pg-copia > /dev/null
docker run --rm -v aurora-pg-copia:/destino -v "$PWD/respaldos":/respaldo:ro alpine:3.25 tar -xzf /respaldo/aurora-pg.tar.gz -C /destino
docker run -d --name aurora-db-copia -e POSTGRES_PASSWORD=aurora-dev -v aurora-pg-copia:/var/lib/postgresql postgres:18-alpine > /dev/null
until docker exec aurora-db-copia pg_isready -U postgres -d tienda > /dev/null; do sleep 1; done
docker exec aurora-db-copia psql -U postgres -d tienda -tAc 'SELECT nombre FROM productos ORDER BY id'
docker rm -f aurora-db-copia > /dev/null && docker volume rm aurora-pg-copia
```

```salida
6.7M aurora-pg.tar.gz
Café de Huila 500 g
Panela orgánica 1 kg
Arepas de maíz x10
aurora-pg-copia
```

El contenedor nuevo arrancó con la copia y encontró la tabla con sus tres productos.

**Ejemplo 3 · Respaldo consistente con `pg_dump`**

`pg_dump` corre **dentro** del contenedor de la base, que sigue encendida, y su salida llega por la tubería a un archivo tuyo. Restauramos en una base nueva, `tienda_prueba`, del mismo servidor.

```bash
until docker exec aurora-db pg_isready -U postgres -d tienda > /dev/null; do sleep 1; done
docker exec aurora-db pg_dump -U postgres -d tienda > respaldos/tienda.sql
grep -E '^(CREATE TABLE|COPY)' respaldos/tienda.sql
docker exec aurora-db createdb -U postgres tienda_prueba
docker exec -i aurora-db psql -q -U postgres -d tienda_prueba < respaldos/tienda.sql > /dev/null
docker exec aurora-db psql -U postgres -d tienda_prueba -tAc 'SELECT count(*) FROM productos'
```

```salida
CREATE TABLE public.productos (
COPY public.productos (id, nombre, precio) FROM stdin;
3
```

`pg_dump` escribió la tabla y sus datos con `COPY`, el formato rápido de carga de PostgreSQL. Al restaurar en `tienda_prueba` salen los mismos 3 productos. El respaldo es texto SQL: lo puedes guardar en git o en otro servidor, y restaurarlo en cualquier PostgreSQL compatible.

#### Comprueba que funciona

1. Ejecuta el ejemplo 1 y confirma que `/tmp` es `tmpfs` de 16 MB.
2. Haz el respaldo con `pg_dump` y abre `respaldos/tienda.sql` en tu editor: busca la tabla `productos` y sus datos.
3. **Rompe y comprueba · 2 min:** predice qué pasa si llenas el tmpfs. Ejecuta `docker run --rm --tmpfs /tmp:size=1m alpine:3.25 dd if=/dev/zero of=/tmp/lleno bs=1M count=5`. Falla con `No space left on device`: el límite de `size` protege la memoria de tu máquina. Sube `count` a 1 y funciona.

**Si no ves eso:** si `tar` dice `Permission denied` al escribir en `respaldos`, en Linux crea la carpeta tú (`mkdir -p respaldos`) antes de ejecutar el contenedor, para que tenga tus permisos.

**Para ir más allá:** [Volúmenes](https://docs.docker.com/engine/storage/volumes/) · [Bind mounts](https://docs.docker.com/engine/storage/bind-mounts/) · [Imagen oficial de PostgreSQL](https://hub.docker.com/_/postgres)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: dk4-volumen
pregunta: Si borras un contenedor, ¿cómo evitas perder sus datos (p. ej. la base de datos)?
opciones:
- Guardándolos dentro de la imagen
- [x] Usando un volumen, que vive fuera del ciclo de vida del contenedor
- No se puede
- Reiniciando el contenedor
pista: El contenedor es efímero; el volumen persiste.
paso: El sistema de archivos del contenedor muere con él.
paso: Un volumen guarda los datos aparte y sobrevive a docker rm.
```

```practica
id: dk4-bind
pregunta: Un bind mount sirve sobre todo para...
opciones:
- Cifrar datos
- [x] Mapear una carpeta del host dentro del contenedor (útil en desarrollo)
- Acelerar la red
- Reducir la imagen
pista: Comparte una carpeta tuya con el contenedor.
paso: Un volumen gestionado lo maneja Docker.
paso: Un bind mount mapea una ruta concreta del host, ideal para editar código en vivo.
```
