# Módulo 3: Escenarios parecidos a usuarios reales

**Objetivo:** hacer que la prueba se comporte como la gente: iniciar sesión, encadenar pasos, mezclar tipos de usuario, usar datos distintos y detectar cuándo los números mienten.

**Para practicar:** la carpeta `~/labs/carga` del capítulo 2, con `Tienda.java`, `compose.yaml` y la carpeta `pruebas`. Todos los comandos se ejecutan desde ahí.

**Vienes de:** [Módulo 2: Tipos de prueba](/curso/pruebas-carga/2).

## Aprende construyendo

### Tema 1: Iniciar sesión y usar el token · Aplicación · 25 min

#### Explicación

![Flujo realista de usuario virtual con correlación de token JWT, pausa humana y validación](/content/figures/sw-editorial/pc-m3-correlacion-flujo.svg)

Casi ninguna aplicación real deja comprar sin identificarse. La prueba tiene que hacer lo mismo que el navegador: entrar, guardar lo que le devuelven y enviarlo en los pedidos siguientes.

Ese papelito que demuestra quién eres se llama **token**. Se envía en una cabecera llamada `Authorization`, con la palabra `Bearer` delante.

Si cada vuelta vuelve a iniciar sesión, estarás probando sobre todo el inicio de sesión. Aquí cada usuario virtual entra **una vez** y guarda su token en la variable `token`.

Los nombres de usuario salen de un archivo. `SharedArray` lo carga una sola vez y todos los usuarios virtuales lo comparten, sin gastar memoria de más.

#### Ejemplos

```animacion
pc03-token
```

**Ejemplo 1 · La tienda aprende a identificar**

Pega estas líneas en `Tienda.java`, antes de `s.start();`. Añaden `/login`, `/pedidos` y `/buscar`:

```java
        var pedidos = new ConcurrentHashMap<String, String>();
        var numero = new java.util.concurrent.atomic.AtomicInteger();
        s.createContext("/login", h -> {
            var usuario = new String(h.getRequestBody().readAllBytes()).replaceAll(".*\"usuario\":\"(\\w+)\".*", "$1");
            responde(h, "{\"token\":\"t-" + usuario + "\"}");
        });
        s.createContext("/pedidos", h -> {
            var token = h.getRequestHeaders().getFirst("Authorization");
            if (token == null || !token.startsWith("Bearer t-")) { estado(h, 401); return; }
            if (h.getRequestMethod().equals("POST")) {
                var id = String.valueOf(numero.incrementAndGet());
                pedidos.put(id, token);
                responde(h, "{\"id\":" + id + "}");
            } else {
                var id = h.getRequestURI().getPath().substring("/pedidos/".length());
                if (!token.equals(pedidos.get(id))) { estado(h, 404); return; }
                responde(h, "{\"id\":" + id + ",\"estado\":\"CREADO\"}");
            }
        });
        var guardadas = ConcurrentHashMap.<String>newKeySet();
        s.createContext("/buscar", h -> {
            var q = h.getRequestURI().getQuery();
            if (!guardadas.contains(q)) {             // primera vez: hay que calcular
                cupos.acquireUninterruptibly();
                try { Thread.sleep(100); }
                catch (InterruptedException e) { }
                finally { cupos.release(); }
                guardadas.add(q);
            }
            responde(h, "[\"caja\"]");
        });
```

Y este método justo **antes** de la línea `static void responde(`. Sirve para contestar con un código de error:

```java
    static void estado(HttpExchange h, int codigo) throws java.io.IOException {
        h.sendResponseHeaders(codigo, -1);
        h.close();
    }
```

**Ejemplo 2 · Los datos y el recorrido**

Guarda la lista como `pruebas/usuarios.json`:

```json
[{"usuario":"ana"},{"usuario":"beto"},{"usuario":"caro"},{"usuario":"dani"}]
```

Y la prueba como `pruebas/recorrido.js`:

<details>
<summary>Red de seguridad: ver código completo (49 líneas)</summary>

```javascript
import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { SharedArray } from 'k6/data';

const usuarios = new SharedArray('usuarios', () => JSON.parse(open('./usuarios.json')));
const BASE = 'http://tienda:8080';

export const options = {
  scenarios: {
    miran:   { executor: 'constant-vus', vus: 16, duration: '20s', exec: 'mirar' },
    compran: { executor: 'constant-vus', vus: 4, duration: '20s', exec: 'comprar' },
  },
  summaryTrendStats: ['med', 'p(95)', 'max'],
  thresholds: {
    checks: ['rate>0.99'],                          // las comprobaciones también mandan
    'http_req_duration{scenario:miran}': ['p(95)<300'],
    'http_req_duration{scenario:compran}': ['p(95)<300'],
  },
};

let token;                                          // uno por usuario virtual

function entrar() {
  const u = usuarios[(__VU - 1) % usuarios.length];
  const r = http.post(`${BASE}/login`, JSON.stringify(u));
  check(r, { 'entra': (x) => x.status === 200 });
  token = r.json('token');
}

export function mirar() {
  check(http.get(`${BASE}/productos`), { 've productos': (x) => x.status === 200 });
  sleep(1 + Math.random() * 2);                     // entre 1 y 3 s
}

export function comprar() {
  if (!token) entrar();
  const cabeceras = { headers: { Authorization: __ENV.TOKEN_MALO ? 'Bearer viejo' : `Bearer ${token}` } };

  group('comprar', () => {
    const creado = http.post(`${BASE}/pedidos`, '{}', cabeceras);
    if (!check(creado, { 'pedido creado': (x) => x.status === 200 })) return;
    sleep(1);
    const id = creado.json('id');                   // correlación
    const visto = http.get(`${BASE}/pedidos/${id}`,
      { ...cabeceras, tags: { name: 'GET /pedidos/:id' } });
    check(visto, { 've su pedido': (x) => x.json('estado') === 'CREADO' });
  });
  sleep(1);
}
```

</details>

**Ejemplo 3 · Enciende la tienda y pide un token**

```bash
unset CUPOS
docker compose up -d --force-recreate --wait tienda
curl -s -d '{"usuario":"ana"}' localhost:8080/login; echo
```

```salida
{"token":"t-ana"}
```

#### Comprueba que funciona

Debe aparecer el token con el nombre que enviaste.

**Si no ves eso:** `docker compose logs tienda` indica la línea con el error. Lo más frecuente es haber pegado el método `estado` dentro de `main`.

---

### Tema 2: Encadenar pasos (correlación) · Aplicación · 20 min

#### Explicación

Al crear un pedido, el servidor inventa su número. La prueba no puede saberlo de antemano: tiene que leerlo de la respuesta y usarlo en el paso siguiente.

A eso se le llama **correlación**. Si escribes un número fijo, como `/pedidos/1`, todos consultan el mismo pedido y la mayoría recibe un error.

`group` junta los pasos de una misma acción. La etiqueta `name: 'GET /pedidos/:id'` hace que mil direcciones distintas cuenten como una sola en los resultados.

#### Ejemplos

```animacion
pc03-correlacion
```

**Ejemplo 1 · El recorrido completo**

```bash
docker compose run --rm k6 run --quiet /pruebas/recorrido.js
```

```salida
✓ 'rate>0.99' rate=100.00%
✓ ve productos
✓ entra
✓ pedido creado
✓ ve su pedido
http_req_failed................: 0.00% 0 out of 254
http_reqs......................: 254   11.199486/s
```

Las cuatro comprobaciones salen en verde: cada usuario vio **su** pedido, y no el de otro.

#### Comprueba que funciona

Los cuatro nombres deben salir con `✓` y los errores en 0 %.

**Si no ves eso:** un `404` en `ve su pedido` significa que el número o el token no corresponden. Revisa que usas `creado.json('id')`.

---

### Tema 3: Mezclar tipos de usuario · Integración · 20 min

#### Explicación

No todos hacen lo mismo. En una tienda muchos miran y pocos compran. Si los veinte usuarios compran, pruebas una tienda que no existe.

Con dos **escenarios** a la vez, cada grupo tiene su función (`exec`): 16 usuarios ejecutan `mirar` y 4 ejecutan `comprar`. Es la proporción 80 y 20.

Las pausas también cambian: `1 + Math.random() * 2` da entre 1 y 3 segundos. Con pausas idénticas, todos pedirían al mismo tiempo en oleadas que la realidad no tiene.

Las proporciones de verdad no se inventan: salen de las estadísticas de uso de tu aplicación.

#### Ejemplos

```animacion
pc03-mezcla
```

**Ejemplo 1 · Cada grupo con su propia meta**

El umbral `http_req_duration{scenario:compran}` mira solo los pedidos de quienes compran. En la salida del recorrido aparecen los dos grupos:

```salida
{ scenario:compran }.........: med=2.1ms  p(95)=17.9ms  max=83.92ms
{ scenario:miran }...........: med=1.69ms p(95)=87.71ms max=103.1ms
```

Así un problema en la compra no queda escondido entre miles de visitas rápidas.

#### Comprueba que funciona

Debes ver dos renglones, uno por escenario, cada uno con su umbral.

**Si no ves eso:** el nombre dentro de `{scenario:...}` debe ser igual al del bloque `scenarios`.

---

### Tema 4: La prueba que miente por no comprobar · Integración · 20 min

#### Explicación

Un error suele ser **rápido**: el servidor rechaza sin hacer ningún trabajo. Si solo miras tiempos, una aplicación que rechaza todo parece excelente.

Vas a repetir la prueba enviando a propósito un token que no sirve, con la variable `TOKEN_MALO`.

#### Ejemplos

```animacion
pc03-sin-check
```

**Ejemplo 1 · Más rápida y completamente rota**

```bash
docker compose run --rm -e TOKEN_MALO=1 k6 run --quiet /pruebas/recorrido.js
```

```salida
✗ 'rate>0.99' rate=68.00%
✓ 'p(95)<300' p(95)=3.98ms
✗ pedido creado
  ↳  0% — ✓ 0 / ✗ 80
http_req_failed................: 32.00% 80 out of 250
```

El tiempo no empeoró: la mediana de compra pasó de 2,1 a 1,5 ms y su umbral sale en verde. No se creó **ni un solo pedido**.

Lo detecta el umbral sobre `checks`. Comprueba siempre que la respuesta sea la correcta, no solo que llegue.

#### Comprueba que funciona

El umbral de `checks` debe salir con `✗` aunque los de tiempo estén en verde.

**Si no ves eso:** la variable va antes de la palabra `k6`.

---

### Tema 5: La prueba que miente por repetir datos · Máster · 25 min

#### Explicación

Muchas aplicaciones guardan una respuesta ya calculada para no repetir el trabajo. Esa memoria se llama **caché**.

Si tu prueba pide siempre lo mismo, solo la primera vez se calcula. Todo lo demás sale de la caché y mides una aplicación que casi no trabaja.

`/buscar` funciona así: una búsqueda nueva cuesta 100 milisegundos y ocupa uno de los 4 cupos; una repetida responde al instante.

#### Ejemplos

```animacion
pc03-cache
```

**Ejemplo 1 · La prueba que busca siempre `caja`**

Guarda esto como `pruebas/buscar.js`:

```javascript
import http from 'k6/http';

export const options = {
  vus: 20,
  duration: '15s',
  summaryTrendStats: ['med', 'p(95)', 'max'],
  thresholds: { http_req_duration: ['p(95)<300'] },
};

export default function () {
  const q = __ENV.VARIADO ? `${__VU}-${__ITER}` : 'caja';
  http.get(`http://tienda:8080/buscar?q=${q}`, { tags: { name: 'GET /buscar' } });
}
```

```bash
docker compose up -d --force-recreate --wait tienda
docker compose run --rm k6 run --quiet /pruebas/buscar.js
```

```salida
✓ 'p(95)<300' p(95)=4.48ms
http_reqs......................: 186180 12411.261637/s
```

**Ejemplo 2 · La misma prueba con búsquedas distintas**

```bash
docker compose up -d --force-recreate --wait tienda
docker compose run --rm -e VARIADO=1 k6 run --quiet /pruebas/buscar.js
docker compose down
```

```salida
✗ 'p(95)<300' p(95)=506.74ms
http_reqs......................: 612   39.607285/s
```

La tienda es la misma. Con un solo dato parece atender 12.411 pedidos por segundo; con datos distintos, 39. Son unas 300 veces de diferencia.

La verdad suele estar en medio: usa datos con una variedad parecida a la real, donde algunas búsquedas se repiten mucho y otras casi nunca.

#### Comprueba que funciona

La primera prueba pasa y la segunda no, sin cambiar nada de la tienda.

**Si no ves eso:** vuelve a crear la tienda antes de cada prueba; si no, la caché conserva las búsquedas de la anterior.

**Rompe y comprueba · 2 min:** repite la prueba que lee `pruebas/usuarios.json` sin reiniciar la tienda ni variar las búsquedas. Verás un resultado engañosamente bueno por efecto de la caché; reinicia la tienda antes de comparar dos pruebas.

### Tema 6: Carga sobre WebSocket y gRPC: conexiones persistentes · Integración · 40 min

#### Explicación

En HTTP tradicional cada petición abre o reutiliza una solicitud corta; en **WebSocket** y **gRPC** (sobre HTTP/2) los clientes mantienen conexiones persistentes y envían muchos mensajes bidireccionales por el mismo canal. Aquí no basta medir peticiones por segundo: importan también las **conexiones simultáneas abiertas**, la memoria por socket y el tiempo de ida y vuelta (*round-trip*) de cada mensaje.

En k6 se prueban con `k6/ws` y `k6/net/grpc`; en este laboratorio medimos con Node.js 22, primero 20 conexiones WebSocket simultáneas (sin instalar nada) y después 200 llamadas gRPC sobre una sola conexión.

#### Ejemplos

```animacion
pc3-ws-grpc
```

`ws-carga.mjs`

```javascript
import http from 'node:http';
import crypto from 'node:crypto';

const sockets = new Set();
const srv = http.createServer();
srv.on('upgrade', (req, socket) => {
  sockets.add(socket);
  const key = req.headers['sec-websocket-key'];
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
  socket.on('data', (buf) => {
    const len = buf[1] & 127;
    const mask = buf.subarray(2, 6);
    const data = Buffer.alloc(len);
    for (let i = 0; i < len; i++) data[i] = buf[6 + i] ^ mask[i % 4];
    socket.write(Buffer.concat([Buffer.from([0x81, data.length]), data]));
  });
});

await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const port = srv.address().port;
const tiempos = [];
const clientes = 20;

await Promise.all(Array.from({ length: clientes }, (_, i) => new Promise((resolve, reject) => {
  const t0 = performance.now();
  const ws = new WebSocket(`ws://127.0.0.1:${port}`);
  ws.onopen = () => ws.send(`ping-${i}`);
  ws.onmessage = () => { tiempos.push(performance.now() - t0); ws.close(); resolve(); };
  ws.onerror = reject;
})));

tiempos.sort((a, b) => a - b);
const p95 = tiempos[Math.floor(tiempos.length * 0.95) - 1].toFixed(1);
console.log(`WebSocket OK: ${tiempos.length}/${clientes} conexiones, p95=${p95}ms`);
for (const s of sockets) s.destroy();
srv.close();
```

```bash
node ws-carga.mjs
```

```salida
WebSocket OK: 20/20 conexiones, p95=10.8ms
```

Ahora lo mismo con **gRPC**. Aquí las 200 llamadas viajan por una sola conexión HTTP/2, y cada una tiene un plazo máximo (*deadline*) de 1 segundo.

```bash
mkdir grpc-carga && cd grpc-carga
npm init -y
npm install @grpc/grpc-js @grpc/proto-loader
```

`eco.proto` es el contrato: qué método existe y qué datos recibe y devuelve.

```protobuf
syntax = "proto3";
package eco;

service Eco {
  rpc Saludar (Mensaje) returns (Mensaje);
}

message Mensaje {
  string texto = 1;
}
```

`grpc-carga.mjs`

```javascript
import grpc from '@grpc/grpc-js';
import protoLoader from '@grpc/proto-loader';

const { eco } = grpc.loadPackageDefinition(protoLoader.loadSync('eco.proto'));

const srv = new grpc.Server();
srv.addService(eco.Eco.service, {
  Saludar: (llamada, responder) => responder(null, { texto: llamada.request.texto }),
});
const port = await new Promise((ok, mal) =>
  srv.bindAsync('127.0.0.1:0', grpc.ServerCredentials.createInsecure(), (e, p) => (e ? mal(e) : ok(p))));

// Un solo cliente = una sola conexión HTTP/2 para todas las llamadas
const cliente = new eco.Eco(`127.0.0.1:${port}`, grpc.credentials.createInsecure());
const total = 200;
const tiempos = [];
let errores = 0;

await Promise.all(Array.from({ length: total }, (_, i) => new Promise((fin) => {
  const t0 = performance.now();
  const limite = { deadline: Date.now() + 1000 };
  cliente.Saludar({ texto: `ping-${i}` }, limite, (error) => {
    if (error) errores++;
    else tiempos.push(performance.now() - t0);
    fin();
  });
})));

tiempos.sort((a, b) => a - b);
const p95 = tiempos.length ? tiempos[Math.ceil(tiempos.length * 0.95) - 1].toFixed(1) : '-';
console.log(`gRPC: ${tiempos.length}/${total} llamadas correctas, ${errores} errores, p95=${p95}ms`);
cliente.close();
srv.forceShutdown();
```

```bash
node grpc-carga.mjs
```

```salida
gRPC: 200/200 llamadas correctas, 0 errores, p95=121.3ms
```

Tu `p95` será distinto porque depende de tu máquina. Para ver fallar la prueba, haz que el servidor responda tarde: cambia la línea de `Saludar` por `setTimeout(() => responder(null, { texto: llamada.request.texto }), 1500),`. La respuesta llega después del plazo y verás `0/200 llamadas correctas, 200 errores`.

#### Comprueba que funciona

1. Ejecuta `node ws-carga.mjs` y verifica `20/20 conexiones` con su `p95`.
2. **Rompe y comprueba · 2 min:** sube `clientes` a `100` y añade un retraso `setTimeout(..., 50)` antes de `socket.write` en el servidor. Verás subir `p95` por encima de `50ms`, reflejando la latencia por mensaje en conexiones simultáneas.

**Si no ves eso:** usa Node.js 22 (que trae `WebSocket` global); para gRPC en k6 se carga el archivo `.proto` con `client.load` y se invoca el método RPC midiendo igual `p95` y tasa de errores.

## Autoevaluación del capítulo

```practica
id: pc03-correlacion
pregunta: ¿Por qué la prueba debe leer el id del pedido de la respuesta?
opciones:
- Para ir más rápido
- [x] Porque el servidor lo genera y cambia en cada ejecución
- Porque k6 no admite números
- Para ahorrar memoria
pista: Quién decide el número.
paso: El número no existe hasta que se crea el pedido.
paso: Se toma de la respuesta y se usa en el paso siguiente.
```

```practica
id: pc03-rapido
pregunta: Tras un cambio, los tiempos bajan a la mitad y las comprobaciones fallan en un 40 %. ¿Qué haces?
opciones:
- Celebrar la mejora
- [x] Revisar las respuestas, porque los errores suelen ser rápidos
- Subir el umbral de tiempo
- Quitar las comprobaciones
pista: Rechazar cuesta poco.
paso: Una respuesta de error casi no hace trabajo.
paso: Primero se corrige lo que falla y después se miden tiempos.
```

```practica
id: pc03-cache
pregunta: Tu prueba consulta siempre el producto número 1 y todo sale excelente. ¿Qué riesgo hay?
opciones:
- [x] Que mida la caché y no el trabajo real de la aplicación
- Que el producto se gaste
- Que k6 se bloquee
- Ninguno
pista: La segunda vez puede no calcularse.
paso: La respuesta repetida sale de memoria.
paso: Con productos variados el tiempo puede ser muy distinto.
```

## Qué sigue

Continúa con [Módulo 4: JMeter](/curso/pruebas-carga/4), que repite estas ideas con otra herramienta muy usada.
