# Módulo 2: Tu primer Dockerfile desde cero

**Objetivo:** escribir tus propias imágenes con un `Dockerfile`: entender cada instrucción (`FROM`, `RUN`, `WORKDIR`, `COPY`, `ENV`, `ARG`, `LABEL`, `EXPOSE`, `CMD`, `ENTRYPOINT`), empaquetar la API de la Tienda Aurora y hacer que se apague bien con `docker stop`.

**Vienes de:** [Módulo 1: Ciclo de vida: `ps`, `logs`, `exec`, `inspect`, `stop` y `rm`](/curso/docker/1).

**Sigues con:** [Módulo 3: Capas, caché, `.dockerignore` y multi-stage](/curso/docker/3).

Trabajas en `~/labs/docker/aurora`. Las rutas de los archivos son desde esa carpeta (por ejemplo, `api/server.mjs` es `~/labs/docker/aurora/api/server.mjs`). Cada salida es la que dio Docker Engine 29.10 al ejecutar el ejemplo.

## Aprende construyendo

### Tema 1: Qué es un Dockerfile y tu primera imagen · Fundamentos · 35 min

#### Explicación

Hasta ahora usaste imágenes que hizo otra persona (`alpine`, `nginx`). Para empaquetar **tu** aplicación necesitas tu propia imagen, y la receta para construirla es un archivo de texto llamado **`Dockerfile`** (así, sin extensión). Cada línea es una **instrucción** en mayúsculas seguida de sus argumentos:

- **`FROM imagen:etiqueta`**: la imagen base de la que partes. Siempre es la primera instrucción. Tu imagen hereda todo lo que esa base trae.
- **`RUN comando`**: ejecuta un comando **mientras se construye** la imagen (instalar paquetes, crear archivos). Lo que ese comando deja en disco queda guardado en la imagen.
- **`CMD ["programa", "argumento"]`**: el comando que se ejecutará **cuando alguien arranque un contenedor** de la imagen. No corre durante la construcción.

La diferencia entre `RUN` y `CMD` es la más importante del capítulo: `RUN` trabaja una sola vez al construir; `CMD` trabaja cada vez que se enciende un contenedor.

Para construir usas **`docker build -t nombre:etiqueta carpeta`**. La carpeta (casi siempre `.`, la actual) es el **contexto de construcción**: los archivos que Docker le entrega al constructor (BuildKit) y que el `Dockerfile` puede copiar. `-t` le pone nombre y etiqueta a la imagen resultante. Por convención el nombre lleva un prefijo con tu organización: `aurora/saludo:1.0`.

Por qué funciona: cada instrucción que cambia archivos produce una **capa**, una foto de los cambios de ese paso. La imagen final es la pila de capas de la base más las tuyas. Lo verás a fondo en el capítulo 3.

#### Ejemplos

```animacion
dk02-primera-imagen
```

![Captura real: docker build --progress=plain muestra cada paso de la construcción de aurora/saludo:1.0 y docker run imprime el saludo](./figures/m02-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `FROM` | Da el sistema base sobre el que construyes | `docker build` falla: el Dockerfile debe empezar con `FROM` |
| `RUN` | Prepara la imagen una sola vez, al construir | Tendrías que preparar cada contenedor a mano al arrancarlo |
| `CMD` | Dice qué ejecutar al arrancar un contenedor | El contenedor hereda el comando de la base (en Alpine, `/bin/sh`) |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Una imagen que saluda**

`saludo/Dockerfile`

```dockerfile
# Partimos de Alpine 3.25: un Linux de 8 MB con versión fija
FROM alpine:3.25
# RUN se ejecuta al construir: el archivo queda guardado dentro de la imagen
RUN echo "Bienvenido a la Tienda Aurora" > /saludo.txt
# CMD se ejecuta cada vez que arranca un contenedor de esta imagen
CMD ["cat", "/saludo.txt"]
```

`--progress=plain` hace que el constructor escriba cada paso como texto, para que veas qué hace (sin esa bandera, en tu terminal verás una animación más compacta).

```bash
cd ~/labs/docker/aurora/saludo
docker build --progress=plain -t aurora/saludo:1.0 .
```

```salida
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Dockerfile
#1 transferring dockerfile: 344B done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/alpine:3.25
#2 DONE 0.0s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.0s

#4 [1/2] FROM docker.io/library/alpine:3.25@sha256:69447917796609cfd4bc55d0e4989e311549510ca3c5ee4eb768e25dce5f78bc
#4 resolve docker.io/library/alpine:3.25@sha256:69447917796609cfd4bc55d0e4989e311549510ca3c5ee4eb768e25dce5f78bc 0.0s done
#4 DONE 0.0s

#5 [2/2] RUN echo "Bienvenido a la Tienda Aurora" > /saludo.txt
#5 CACHED

#6 exporting to image
#6 exporting layers done
#6 exporting manifest sha256:5d7a2b041b7b96c2ca42f348ffd974f2c176435851cda51e902d62e68361cd74 done
#6 exporting config sha256:4cea38c5ef317dad6a8285d6e8e72a9326d40ef1ef13607dd8b0b8f2f2f36832 done
#6 exporting attestation manifest sha256:3521220319eaa0c4ba002e93297fca967fc5f6c2df6a9c5264115d2fe65bc205 done
#6 exporting manifest list sha256:f80f3cf6b047e754a47de636798e6029994170ca730795fb0e2b0853702ffd63 done
#6 naming to docker.io/aurora/saludo:1.0 done
#6 unpacking to docker.io/aurora/saludo:1.0 done
#6 DONE 0.0s
```

Lee los pasos: `#1` carga el `Dockerfile`, `#4 [1/2] FROM` toma Alpine, `#5 [2/2] RUN` ejecuta tu `echo` y `#6` empaqueta el resultado y lo **nombra** `aurora/saludo:1.0`.

**Ejemplo 2 · Usar tu imagen**

```bash
docker run --rm aurora/saludo:1.0
docker images aurora/saludo --format '{{.Repository}}:{{.Tag}} · {{.Size}}'
```

```salida
Bienvenido a la Tienda Aurora
aurora/saludo:1.0 · 13MB
```

Tu imagen ya aparece junto a las descargadas, con su nombre y su tamaño (casi todo es Alpine).

**Ejemplo 3 · `CMD` se puede cambiar al arrancar**

Lo que escribes después del nombre de la imagen **reemplaza** el `CMD`. El archivo creado con `RUN` sigue ahí.

```bash
docker run --rm aurora/saludo:1.0 ls -l /saludo.txt
docker run --rm aurora/saludo:1.0 wc -c /saludo.txt
```

```salida
-rw-r--r--    1 root     root            30 Dec 15 02:11 /saludo.txt
30 /saludo.txt
```

El archivo existe en todos los contenedores de la imagen porque se creó al construir, no al arrancar (compáralo con el tema 3 del capítulo 0, donde la nota se perdía).

#### Comprueba que funciona

1. Construye con `docker build -t aurora/saludo:1.0 .` dentro de `saludo` y ejecuta `docker run --rm aurora/saludo:1.0`: debe imprimir `Bienvenido a la Tienda Aurora`.
2. Cambia el texto del `echo`, construye otra vez con la etiqueta `1.1` y comprueba que `docker images aurora/saludo` muestra las dos versiones.
3. **Rompe y comprueba · 2 min:** predice qué pasa si escribes mal una instrucción. Cambia `RUN` por `RNU` y construye. Verás `dockerfile parse error on line 4: unknown instruction: RNU (did you mean ENV?)` y no se crea ninguna imagen. Corrígelo y vuelve a construir.

**Si no ves eso:** si `docker build` dice `failed to read dockerfile: open Dockerfile: no such file or directory`, no estás en la carpeta del `Dockerfile` o el archivo tiene extensión (`Dockerfile.txt`). Revisa con `ls` y renómbralo.

---

### Tema 2: Contenerizar la API de la Tienda Aurora · Fundamentos · 45 min

#### Explicación

Ahora empaquetamos una aplicación de verdad: la API de la Tienda Aurora, un servidor HTTP de Node.js que responde en JSON. Usa solo módulos que trae Node, así que no hay que instalar paquetes (eso llega en el capítulo 3). Tres instrucciones nuevas:

- **`WORKDIR /app`**: crea la carpeta `/app` dentro de la imagen y la deja como carpeta actual para las instrucciones siguientes y para el contenedor. Es como un `cd` que además crea la carpeta.
- **`COPY origen destino`**: copia archivos **del contexto de construcción** (tu carpeta) a la imagen. `COPY server.mjs .` deja `server.mjs` en `/app`.
- **`EXPOSE 3000`**: documenta en qué puerto escucha la aplicación. **No publica nada**: sigues necesitando `-p` al arrancar. Sirve para quien lee el `Dockerfile` y para herramientas como `docker ps`.

Un detalle que rompe a casi todos la primera vez: dentro del contenedor, el servidor debe escuchar en **`0.0.0.0`** (todas las interfaces de red del contenedor) y no en `127.0.0.1`. El `127.0.0.1` de un contenedor es **su propio** loopback: el túnel de `-p` entra por la interfaz de red del contenedor, no por su loopback, así que un servidor atado a `127.0.0.1` nunca recibe esas peticiones.

La base será **`node:26-alpine`**: Node.js 26 (versión LTS) sobre Alpine.

#### Ejemplos

```animacion
dk02-api-aurora
```

![Captura real: curl a http://localhost:3000/productos responde la lista de productos de la Tienda Aurora desde el contenedor aurora-api](./figures/m02-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `WORKDIR /app` | Da una carpeta fija y limpia para la aplicación | Los archivos caen en `/`, mezclados con el sistema |
| `COPY server.mjs .` | Mete tu código en la imagen | `Cannot find module '/app/server.mjs'` al arrancar |
| `listen(PORT, '0.0.0.0')` | Acepta conexiones que llegan por la red del contenedor | `curl` recibe `Connection reset by peer`: el túnel no alcanza el loopback del contenedor |

Más ejemplos, de a un escalón:

**Ejemplo 1 · El código de la API**

`api/server.mjs`

```js
// API mínima de la Tienda Aurora: solo módulos de Node, sin dependencias
import http from 'node:http';

// La configuración llega por variables de entorno (tema 3); estos son los valores por defecto
const PORT = Number(process.env.PORT ?? 3000);
const TIENDA = process.env.TIENDA ?? 'Tienda Aurora';

const productos = [
  { id: 1, nombre: 'Café de Huila 500 g', precio: 18900 },
  { id: 2, nombre: 'Panela orgánica 1 kg', precio: 6500 },
  { id: 3, nombre: 'Arepas de maíz x10', precio: 9800 },
];

/** Responde un objeto como JSON con el código HTTP indicado. */
function enviar(res, codigo, datos) {
  res.writeHead(codigo, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(datos) + '\n');
}

const server = http.createServer((req, res) => {
  // Cada petición queda en la salida estándar: así la ves con docker logs
  console.log(`${req.method} ${req.url}`);
  if (req.url === '/') return enviar(res, 200, { tienda: TIENDA, version: process.env.VERSION ?? 'dev' });
  if (req.url === '/salud') return enviar(res, 200, { estado: 'ok' });
  if (req.url === '/productos') return enviar(res, 200, productos);
  enviar(res, 404, { error: 'No existe' });
});

// 0.0.0.0: escucha en todas las interfaces del contenedor, no solo en su loopback
server.listen(PORT, '0.0.0.0', () => console.log(`${TIENDA} escuchando en el puerto ${PORT}`));

// docker stop envía SIGTERM: cerramos el servidor en orden y salimos con código 0 (tema 4)
process.on('SIGTERM', () => {
  console.log('SIGTERM recibido: cerrando');
  server.close(() => process.exit(0));
});
```

**Ejemplo 2 · El Dockerfile de la API**

`api/Dockerfile`

```dockerfile
# Node.js 26 (LTS) sobre Alpine, con versión fija
FROM node:26-alpine
# Carpeta de trabajo de la aplicación dentro de la imagen
WORKDIR /app
# Copia el código desde el contexto de construcción (la carpeta api/)
COPY server.mjs .
# Documenta el puerto de la API; publicarlo sigue siendo trabajo de -p
EXPOSE 3000
# Forma exec (arreglo JSON): node es el proceso principal del contenedor
CMD ["node", "server.mjs"]
```

`-q` (*quiet*) hace que `docker build` solo imprima el identificador de la imagen.

```bash
cd ~/labs/docker/aurora/api
docker build -q -t aurora/api:1.0 .
docker run -d --name aurora-api -p 3000:3000 aurora/api:1.0
docker ps --filter name=aurora-api --format '{{.Names}} · {{.Status}} · {{.Ports}}'
```

```salida
sha256:c050f361748e075ba781a00bc52352537a356dc2afb945e1e54ade5b80cebfb4
207d73e2c0bbca27038008760f18d8095c0593897291f568afd114ac3cbdfc45
aurora-api · Up 1 second · 0.0.0.0:3000->3000/tcp
```

**Ejemplo 3 · Probar la API en caliente**

```bash
curl -s http://localhost:3000/
curl -s http://localhost:3000/productos
curl -si http://localhost:3000/no-existe | head -n 1
docker logs aurora-api
```

```salida
{"tienda":"Tienda Aurora","version":"dev"}
[{"id":1,"nombre":"Café de Huila 500 g","precio":18900},{"id":2,"nombre":"Panela orgánica 1 kg","precio":6500},{"id":3,"nombre":"Arepas de maíz x10","precio":9800}]
HTTP/1.1 404 Not Found
Tienda Aurora escuchando en el puerto 3000
GET /
GET /productos
GET /no-existe
```

La API responde desde el contenedor, y `docker logs` muestra el mensaje de arranque y cada petición que hiciste. Abre también `http://localhost:3000/productos` en el navegador.

#### Comprueba que funciona

1. Construye `aurora/api:1.0`, arráncalo con `-p 3000:3000` y pide `curl -s http://localhost:3000/salud`: debe responder `{"estado":"ok"}`.
2. Ejecuta `docker exec aurora-api ls /app` y confirma que adentro solo está `server.mjs`: `COPY` metió exactamente lo que pediste.
3. **Rompe y comprueba · 2 min:** predice qué pasa si el servidor escucha solo en el loopback. En `server.mjs` cambia `'0.0.0.0'` por `'127.0.0.1'`, reconstruye con la etiqueta `roto` (`docker build -q -t aurora/api:roto .`), bórrale el contenedor (`docker rm -f aurora-api`) y arráncalo con esa imagen. `curl http://localhost:3000/` responde `curl: (56) Recv failure: Connection reset by peer`, aunque `docker logs` diga que está escuchando. Vuelve a `'0.0.0.0'`, reconstruye `1.0` y arranca de nuevo.

**Si no ves eso:** si el contenedor aparece `Exited (1)` al instante, mira `docker logs aurora-api`: un `SyntaxError` en `server.mjs` detiene Node antes de escuchar.

---

### Tema 3: Configurar la imagen: `ENV`, `ARG`, `LABEL` y `EXPOSE` · Fundamentos · 40 min

#### Explicación

Una misma imagen debe servir en tu computador, en pruebas y en producción. Lo que cambia entre esos lugares (puertos, nombres, direcciones de la base de datos) no se escribe en el código: llega por **variables de entorno**. Docker tiene dos mecanismos que se parecen pero trabajan en momentos distintos:

- **`ENV NOMBRE=valor`**: define una variable de entorno **dentro de la imagen**. Existe al construir (para los `RUN` siguientes) y **en cada contenedor**. Se puede reemplazar al arrancar con **`docker run -e NOMBRE=otro`**.
- **`ARG NOMBRE=valor`**: una variable que solo existe **mientras se construye**. Se cambia con **`docker build --build-arg NOMBRE=otro`**. No llega al contenedor, salvo que la copies a un `ENV`.

Y una tercera instrucción para documentar:

- **`LABEL clave="valor"`**: metadatos de la imagen (versión, autor, repositorio de origen). No cambian el comportamiento; los leen personas y herramientas con `docker inspect`. Las claves estándar empiezan por `org.opencontainers.image.` (el estándar OCI).

**Nunca** pongas contraseñas o tokens en `ENV` ni en `ARG`: quedan guardados en la imagen y cualquiera que la descargue los lee con `docker inspect` o `docker history`. Los secretos llegan al arrancar (capítulo 7) o al construir con montajes de secretos (capítulo 12).

#### Ejemplos

```animacion
dk02-env-arg
```

![Captura real: la misma imagen aurora/api:1.1 responde con TIENDA distinta según -e, y docker inspect muestra la versión 1.1 tomada del ARG](./figures/m02-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ENV` | Da valores por defecto que el contenedor puede cambiar con `-e` | Tendrías que construir una imagen distinta por cada entorno |
| `ARG` | Parametriza la construcción (versión, base) | La versión quedaría fija en el Dockerfile y habría que editarlo |
| `LABEL` | Documenta la imagen de forma que las herramientas la lean | Nadie sabe de qué código ni de qué versión salió la imagen |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Versión al construir, tienda al arrancar**

`api/Dockerfile`

```dockerfile
FROM node:26-alpine
# ARG: solo existe al construir; se cambia con --build-arg VERSION=...
ARG VERSION=dev
# ENV: llega a cada contenedor; copiamos el ARG para que la API conozca su versión
ENV VERSION=${VERSION} \
    TIENDA="Tienda Aurora" \
    PORT=3000
# Metadatos estándar OCI: los leen docker inspect y los registros de imágenes
LABEL org.opencontainers.image.title="aurora-api" \
      org.opencontainers.image.version="${VERSION}" \
      org.opencontainers.image.description="API de productos de la Tienda Aurora"
WORKDIR /app
COPY server.mjs .
# EXPOSE usa la variable: si cambias PORT al construir, la documentación sigue correcta
EXPOSE ${PORT}
CMD ["node", "server.mjs"]
```

```bash
cd ~/labs/docker/aurora/api
docker build -q --build-arg VERSION=1.1 -t aurora/api:1.1 .
docker rm -f aurora-api >/dev/null 2>&1 || true
docker run -d --name aurora-api -p 3000:3000 aurora/api:1.1
curl -s http://localhost:3000/
```

```salida
sha256:194429e19b41da1a493b3bdb51fa5e52c8413f4cd2ffb78fdfd08e3bfb53a39e
ec8d9b9525473c3156879cb08627f3ea935ab53ca8000e3cba9bc8efb5b50eed
{"tienda":"Tienda Aurora","version":"1.1"}
```

La versión `1.1` entró por `--build-arg`, pasó a `ENV` y la API la lee de `process.env.VERSION`.

**Ejemplo 2 · La misma imagen, otra configuración**

`-e` reemplaza un `ENV` solo para ese contenedor. Arrancamos un segundo contenedor de la **misma** imagen como sucursal, en otro puerto.

```bash
docker run -d --name aurora-api-medellin -e TIENDA="Aurora Medellín" -e PORT=4000 -p 4000:4000 aurora/api:1.1
curl -s http://localhost:4000/
docker logs aurora-api-medellin
```

```salida
053f0c4cc3abc4534150f1f13b9a0bb089f047cc3d9e50c7abe3af28faeeea99
{"tienda":"Aurora Medellín","version":"1.1"}
Aurora Medellín escuchando en el puerto 4000
GET /
```

Ninguna línea de código cambió: solo la configuración. Fíjate en que `-p` también cambia a `4000:4000`, porque ahora la API escucha en el 4000 dentro del contenedor.

**Ejemplo 3 · Leer variables y etiquetas**

```bash
docker inspect aurora/api:1.1 --format '{{range .Config.Env}}{{println .}}{{end}}' | grep -E 'VERSION|TIENDA|PORT'
docker inspect aurora/api:1.1 --format '{{index .Config.Labels "org.opencontainers.image.version"}}'
docker exec aurora-api-medellin printenv TIENDA
docker rm -f aurora-api-medellin
```

```salida
NODE_VERSION=26.15.0
VERSION=1.1
TIENDA=Tienda Aurora
PORT=3000
1.1
Aurora Medellín
aurora-api-medellin
```

`inspect` sobre la **imagen** muestra los valores por defecto; `printenv` dentro del **contenedor** muestra el valor que le diste con `-e`. La etiqueta OCI quedó con la versión del `ARG`.

#### Comprueba que funciona

1. Construye con `--build-arg VERSION=1.1` y comprueba que `curl -s http://localhost:3000/` responde `"version":"1.1"`.
2. Arranca la sucursal con `-e TIENDA="Aurora Medellín"` y confirma que su respuesta cambia sin reconstruir.
3. **Rompe y comprueba · 2 min:** predice si un `ARG` llega al contenedor. Construye una imagen `aurora/api:prueba` donde borras la línea `ENV VERSION=${VERSION} \` (deja `TIENDA` y `PORT` en su propio `ENV`) y pide `docker run --rm aurora/api:prueba printenv VERSION`. No imprime nada y termina con código 1: el `ARG` murió al terminar la construcción. Vuelve a poner la línea.

**Si no ves eso:** si la sucursal no responde en el 4000, revisa que diste los dos valores: `-e PORT=4000` (donde escucha la API adentro) y `-p 4000:4000` (el túnel). Si solo cambias uno, el túnel apunta a un puerto donde nadie escucha.

---

### Tema 4: `CMD`, `ENTRYPOINT` y el proceso PID 1 · Fundamentos · 40 min

#### Explicación

**Forma exec contra forma shell.** `CMD` se puede escribir de dos maneras:

- **Exec:** `CMD ["node", "server.mjs"]`. Docker ejecuta `node` directamente; `node` es el **PID 1** del contenedor.
- **Shell:** `CMD node server.mjs`. Docker ejecuta `/bin/sh -c "node server.mjs"`. Según la imagen, `sh` puede quedarse como PID 1 y `node` como proceso hijo.

¿Por qué importa quién es el PID 1? Porque `docker stop` le manda **SIGTERM** al PID 1, y solo a él. Si el PID 1 es `sh`, el aviso no le llega a `node`: Docker espera los 10 segundos y lo mata con **SIGKILL** (código de salida **137** = 128 + 9, el número de SIGKILL). Tu servidor no alcanza a cerrar conexiones ni a terminar lo que estaba haciendo.

Hay una segunda trampa: en Linux, el PID 1 **ignora las señales para las que no instaló un manejador**. Por eso `server.mjs` tiene `process.on('SIGTERM', …)`. Sin ese manejador, aunque uses la forma exec, `docker stop` también tarda 10 segundos y termina en 137. Si tu programa no maneja señales y no puedes cambiarlo, arráncalo con **`docker run --init`**: Docker pone un pequeño proceso `init` (tini) como PID 1, que reenvía las señales a tu programa.

**`ENTRYPOINT`** fija el programa principal; `CMD` pasa a ser sus **argumentos por defecto**. Lo que escribes en `docker run imagen …` reemplaza al `CMD`, pero no al `ENTRYPOINT`. Sirve para imágenes que se usan como un comando: `ENTRYPOINT ["node", "server.mjs"]` más `CMD ["--modo", "normal"]`.

Regla práctica: usa siempre la forma exec, maneja SIGTERM en tu aplicación y usa `ENTRYPOINT` cuando la imagen es una herramienta con argumentos.

#### Ejemplos

```animacion
dk02-pid1
```

![Captura real: docker stop de la imagen con forma shell tarda 10 s y termina en 137; con forma exec y manejador de SIGTERM se apaga en una fracción de segundo con código 0](./figures/m02-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Forma exec `["node", …]` | Hace que tu programa sea el PID 1 y reciba SIGTERM | Con `sh` de PID 1 el aviso se pierde: 10 s de espera y código 137 |
| `process.on('SIGTERM')` | El PID 1 ignora las señales sin manejador | `docker stop` siempre llega al SIGKILL |
| `ENTRYPOINT` | Fija el programa y deja `CMD` como argumentos | `docker run imagen --opcion` reemplazaría el programa entero |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Forma shell en una imagen Debian**

`node:26-slim` es Node sobre Debian, cuyo `sh` (dash) no se reemplaza por el último comando. Con la forma shell y dos comandos, `sh` queda como PID 1.

`api/Dockerfile.shell`

```dockerfile
FROM node:26-slim
WORKDIR /app
COPY server.mjs .
# ✘ Forma shell: Docker ejecuta /bin/sh -c "...", y sh queda como PID 1
CMD echo "Arrancando la API" && node server.mjs
```

`date +%s` imprime los segundos actuales; restamos para medir cuánto tarda `docker stop`.

```bash
cd ~/labs/docker/aurora/api
docker build -q -f Dockerfile.shell -t aurora/api:shell .
docker run -d --name api-shell aurora/api:shell
sleep 1
docker top api-shell -o pid,args
inicio=$(date +%s); docker stop api-shell >/dev/null; echo "docker stop tardó $(( $(date +%s) - inicio )) s"
docker inspect api-shell --format 'Código de salida: {{.State.ExitCode}}'
docker rm api-shell
```

```salida
sha256:f78c0115bb4f012ddec16b742a6fba40f0b349851dee4c4e1a1b7a6498f40ca6
943b414c320a64678b6220124f356b483571408355661c11af3a25ef761eac5c
PID                 COMMAND
3123                /bin/sh -c echo "Arrancando la API" && node server.mjs
3140                node server.mjs
docker stop tardó 10 s
Código de salida: 137
api-shell
```

`docker top` lo confirma: el primero de la lista es `/bin/sh -c …` y `node` es su hijo. El SIGTERM le llegó a `sh`, que lo ignoró; a los 10 s, SIGKILL y código 137. En los registros tampoco aparece `SIGTERM recibido`.

**Ejemplo 2 · Forma exec: apagado inmediato**

Usamos la imagen `aurora/api:1.1` del tema 3, que tiene `CMD ["node", "server.mjs"]`.

```bash
docker rm -f aurora-api >/dev/null 2>&1 || true
docker run -d --name aurora-api -p 3000:3000 aurora/api:1.1
sleep 1
inicio=$(date +%s); docker stop aurora-api >/dev/null; echo "docker stop tardó $(( $(date +%s) - inicio )) s"
docker inspect aurora-api --format 'Código de salida: {{.State.ExitCode}}'
docker logs aurora-api | tail -n 1
```

```salida
d05db2ac591ffff96656a95e2705d158bfd49214fb44fa27f74193c0afc82276
docker stop tardó 0 s
Código de salida: 0
SIGTERM recibido: cerrando
```

Menos de un segundo, código 0 y el mensaje de nuestro manejador: `node` recibió el SIGTERM y cerró en orden.

**Ejemplo 3 · `ENTRYPOINT` con argumentos por defecto**

Una imagen que funciona como comando: imprime el precio de un producto en pesos. `ENTRYPOINT` fija el programa; `CMD` da el producto por defecto.

`precio/precio.mjs`

```js
// Herramienta de línea de comandos: node precio.mjs <id>
const precios = { 1: 18900, 2: 6500, 3: 9800 };
const id = process.argv[2];
const valor = precios[id];
if (!valor) {
  console.error(`No hay producto con id ${id}`);
  process.exit(2); // código distinto de 0: algo salió mal
}
console.log(`Producto ${id}: $${valor.toLocaleString('es-CO')}`);
```

`precio/Dockerfile`

```dockerfile
FROM node:26-alpine
WORKDIR /app
COPY precio.mjs .
# ENTRYPOINT: el programa fijo; lo que pongas en docker run se le suma como argumento
ENTRYPOINT ["node", "precio.mjs"]
# CMD: el argumento por defecto si no das ninguno
CMD ["1"]
```

```bash
cd ~/labs/docker/aurora/precio
docker build -q -t aurora/precio:1.0 .
docker run --rm aurora/precio:1.0
docker run --rm aurora/precio:1.0 3
docker run --rm aurora/precio:1.0 9; echo "código: $?"
```

```salida
sha256:d124c11deed6f6d8ed23d8b9bb2088935ed58b1174f0423164d1fa3b399a3293
Producto 1: $18.900
Producto 3: $9.800
No hay producto con id 9
código: 2
```

Sin argumentos se usa el `CMD` (`1`); con `3`, ese argumento reemplaza al `CMD` pero el programa sigue siendo `node precio.mjs`. El código de salida del contenedor (`2`) llega hasta tu terminal en `$?`.

#### Comprueba que funciona

1. Ejecuta el ejemplo 1 y el 2 y compara: forma shell, unos 10 s y código 137; forma exec, 0 s y código 0.
2. Ejecuta `docker run --rm aurora/precio:1.0 2` y comprueba que imprime el precio de la panela.
3. **Rompe y comprueba · 2 min:** predice qué pasa sin el manejador de SIGTERM. Copia `server.mjs` a `server-sin-senal.mjs`, borra en la copia el bloque `process.on('SIGTERM', …)`, construye una imagen que use esa copia (`COPY server-sin-senal.mjs server.mjs`) con la etiqueta `aurora/api:sin-senal` y mide su `docker stop` como en el ejemplo 2. Tarda 10 s y termina en 137, aunque el `CMD` esté en forma exec: el PID 1 ignora lo que no maneja. Arráncala ahora con `docker run --init` y mide otra vez: el `init` de Docker reenvía la señal y `node` termina enseguida, con código 143 (128 + 15, el número de SIGTERM: murió por la señal, como corresponde a un programa sin manejador).

**Si no ves eso:** si `docker stop` tarda 10 s también en el ejemplo 2, revisa que la imagen sea `aurora/api:1.1` (con el manejador) y no la de la prueba sin señal.

**Para ir más allá:** [Referencia del Dockerfile](https://docs.docker.com/reference/dockerfile/) · [Buenas prácticas para escribir Dockerfiles](https://docs.docker.com/build/building/best-practices/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: dk2-from
pregunta: ¿Qué instrucción del Dockerfile define la imagen base de la que se parte?
texto: FROM
pista: Es casi siempre la primera línea.
paso: Toda imagen parte de otra.
paso: FROM declara esa imagen base.
```

```practica
id: dk2-cmd
pregunta: ¿Qué instrucción define el comando que se ejecuta al arrancar el contenedor?
texto: CMD
pista: El comando por defecto del contenedor.
paso: COPY lleva archivos; RUN ejecuta en build.
paso: CMD indica qué corre cuando el contenedor arranca.
```
