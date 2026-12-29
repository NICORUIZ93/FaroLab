# Módulo 4: Microservicios y sistemas distribuidos

**Sigues con:** [Módulo 5: Eventos y tiempo real](/curso/stack-aurora/5).

Aurora se divide en servicios por **dominio** (usuarios, pedidos). Cada uno es un programa aparte, con sus propios datos. Ganas independencia y heredas un problema nuevo: la red falla.

**Necesitas:** el [Módulo 1](/curso/stack-aurora/1).

**Al terminar este módulo podrás:**
- Comunicar dos servicios y sobrevivir a que uno caiga.
- Reintentar y limitar llamadas sin empeorar la avería.
- Aislar tu código del formato de un proveedor externo.

## Punto de partida

```bash
mkdir -p ~/labs/stack-aurora/aurora/m04 && cd ~/labs/stack-aurora/aurora/m04
```

Cada capítulo es un proyecto pequeño y completo. Crea los archivos con su contenido. Las versiones van fijadas para que veas lo mismo que aquí.

`aurora/package.json`

```json
{
  "name": "aurora-m04",
  "private": true,
  "type": "module",
  "dependencies": {
    "express": "5.3.0",
    "axios": "1.23.0",
    "axios-retry": "4.5.0",
    "p-map": "7.1.2"
  },
  "devDependencies": {
    "typescript": "5.9.3",
    "tsx": "4.23.16",
    "@types/node": "22.20.5",
    "@types/express": "5.0.6"
  }
}
```

`aurora/tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2023",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "skipLibCheck": true,
    "noEmit": true,
    "allowImportingTsExtensions": true,
    "types": [
      "node"
    ]
  },
  "include": [
    "src"
  ]
}
```

Instala y comprueba las versiones:

```bash
npm install --no-fund --no-audit > /dev/null 2>&1
node -v | cut -d. -f1
npm ls --depth=0 2>/dev/null | grep -oE "[@a-z/-]+@[0-9.]+$"
```

```salida
v22
@types/express@5.0.6
@types/node@22.20.5
axios-retry@4.5.0
axios@1.23.0
express@5.3.0
p-map@7.1.2
tsx@4.23.16
typescript@5.9.3
```

## Aprende construyendo

### Tema 1: Diseño por dominio y comunicación entre servicios · Integración · 50 min

#### Explicación

![Comunicación resiliente entre microservicios con API Gateway, timeouts, circuit breaker y propagación de contexto](/content/figures/sw-editorial/sa-m4-microservicios-resiliencia.svg)

Un servicio es **dueño** de sus datos: pedidos no lee la base de usuarios, le pregunta por HTTP. Así usuarios puede cambiar su base sin romper a nadie.

Pedidos guarda solo `usuarioId` y pide el nombre cuando lo necesita. Siempre con **tiempo límite**: sin él, un servicio lento deja colgado al que lo llama.

Si usuarios no responde, pedidos entrega lo que sabe y avisa. Eso es **degradar** en lugar de caer.

#### Ejemplos

```animacion
sav04-dominios
```

`aurora/src/usuarios.ts`

```ts
import express from 'express';

const app = express();
const usuarios: Record<string, { id: string; nombre: string }> = { u1: { id: 'u1', nombre: 'Ana' } };
let fallos = 0;

app.get('/usuarios/:id', (req, res) => {
  const u = usuarios[req.params.id];
  if (!u) return void res.status(404).json({ error: 'usuario no existe' });
  res.json(u);
});

// Falla dos veces de cada tres, como un servicio saturado.
app.get('/inestable', (_req, res) => {
  if (++fallos % 3 !== 0) return void res.status(503).json({ error: 'saturado' });
  res.json({ ok: true, intento: fallos });
});

app.listen(3001, () => console.log('usuarios en 3001'));
```

`aurora/src/pedidos.ts`

```ts
import express from 'express';
import axios from 'axios';

const app = express();
const pedidos = [{ id: 1, usuarioId: 'u1', total: 45000 }];
const usuarios = axios.create({ baseURL: process.env.USUARIOS_URL ?? 'http://localhost:3001', timeout: 1000 });

app.get('/pedidos/:id', async (req, res) => {
  const pedido = pedidos.find((p) => p.id === Number(req.params.id));
  if (!pedido) return void res.status(404).json({ error: 'pedido no encontrado' });
  try {
    const { data } = await usuarios.get(`/usuarios/${pedido.usuarioId}`);
    res.json({ ...pedido, cliente: data.nombre });
  } catch {
    res.status(200).json({ ...pedido, cliente: null, aviso: 'usuarios no disponible' });
  }
});

app.listen(3000, () => console.log('pedidos en 3000'));
```

Levanta los dos, consulta un pedido, apaga usuarios y vuelve a consultar:

```bash
node --import tsx src/usuarios.ts > usuarios.log 2>&1 &
USU=$!
node --import tsx src/pedidos.ts > pedidos.log 2>&1 &
PED=$!
sleep 2
curl -s localhost:3000/pedidos/1; echo
kill $USU; wait $USU 2>/dev/null
echo "-- usuarios apagado --"
curl -s localhost:3000/pedidos/1; echo
kill $PED; wait $PED 2>/dev/null
```

```salida
{"id":1,"usuarioId":"u1","total":45000,"cliente":"Ana"}
-- usuarios apagado --
{"id":1,"usuarioId":"u1","total":45000,"cliente":null,"aviso":"usuarios no disponible"}
```

#### Comprueba que funciona

La primera respuesta trae `"cliente":"Ana"`; la segunda, `null` y un aviso, pero sigue siendo una respuesta correcta.
### Tema 2: Resiliencia: reintentos y concurrencia · Integración · 45 min

#### Explicación

Muchos fallos duran un instante. **Reintentar** los esconde, pero con reglas: pocas veces y esperando cada vez más, para no rematar a un servicio saturado.

Solo se reintentan solas las operaciones **idempotentes** (repetirlas no cambia el resultado), como `GET`. `axios-retry` respeta eso por defecto y no repite un `POST`.

`p-map` procesa una lista sin lanzar todo a la vez: `concurrency` fija cuántas van en paralelo.

#### Ejemplos

```animacion
sav04-reintentos
```

`aurora/src/reintentos.ts`

```ts
import axios from 'axios';
import axiosRetry from 'axios-retry';
import pMap from 'p-map';

const api = axios.create({ baseURL: 'http://localhost:3001', timeout: 1000 });
axiosRetry(api, {
  retries: 3,
  retryDelay: (n) => n * 100, // 100 ms, 200 ms, 300 ms
  onRetry: (n, error) => console.log(`reintento ${n} tras ${error.response?.status}`),
});

const { data } = await api.get('/inestable');
console.log('respondió en el intento', data.intento);

let enVuelo = 0;
let maximo = 0;
await pMap(
  Array.from({ length: 10 }, (_, i) => i),
  async () => {
    maximo = Math.max(maximo, ++enVuelo);
    await new Promise((r) => setTimeout(r, 50));
    enVuelo--;
  },
  { concurrency: 3 },
);
console.log('10 tareas, máximo a la vez:', maximo);
```

```bash
node --import tsx src/usuarios.ts > servidor.log 2>&1 &
SERVIDOR=$!
sleep 2
npx tsx src/reintentos.ts
kill $SERVIDOR; wait $SERVIDOR 2>/dev/null
```

```salida
reintento 1 tras 503
reintento 2 tras 503
respondió en el intento 3
10 tareas, máximo a la vez: 3
```

#### Comprueba que funciona

Verás dos reintentos y éxito al tercero. Pon `retries: 1` y repite: la petición termina en error 503. Arranca siempre de cero el servidor, porque cuenta los fallos.
### Tema 3: Capa anticorrupción (ACL) · Integración · 40 min

#### Explicación

Un proveedor usa sus propios nombres (`amt`, `st: 'APR'`). Si se esparcen por tu código, cada cambio suyo te obliga a tocar todo.

Una **capa anticorrupción** es un único traductor entre su formato y el tuyo. También es una aduana: comprueba moneda, monto y estado, y lanza un error claro ante lo que no conoce.

No adivines: un estado nuevo tratado como aprobado regala mercancía.

#### Ejemplos

```animacion
sav04-acl
```

`aurora/src/acl.ts`

```ts
// Capa anticorrupción: el único archivo que conoce el formato del proveedor.
export type PagoProveedor = { txn_id: string; amt: string; cur: string; st: 'APR' | 'DEC' | 'PND' };
export type Pago = { id: string; montoCop: number; estado: 'aprobado' | 'rechazado' | 'pendiente' };

const estados = { APR: 'aprobado', DEC: 'rechazado', PND: 'pendiente' } as const;

export function traducir(p: PagoProveedor): Pago {
  if (p.cur !== 'COP') throw new Error(`moneda no soportada: ${p.cur}`);
  const monto = Number(p.amt);
  if (!Number.isInteger(monto) || monto <= 0) throw new Error(`monto inválido: ${p.amt}`);
  const estado = estados[p.st];
  if (!estado) throw new Error(`estado desconocido: ${p.st}`);
  return { id: p.txn_id, montoCop: monto, estado };
}
```

`aurora/src/usar-acl.ts`

```ts
import { traducir } from './acl.ts';

console.log(JSON.stringify(traducir({ txn_id: 'AP-9', amt: '45000', cur: 'COP', st: 'APR' })));
for (const malo of [{ st: 'REV' }, { amt: '45,000' }]) {
  try {
    traducir({ txn_id: 'AP-10', amt: '45000', cur: 'COP', st: 'APR', ...(malo as object) });
  } catch (e) {
    console.log('error:', (e as Error).message);
  }
}
```

```bash
npx tsx src/usar-acl.ts
```

```salida
{"id":"AP-9","montoCop":45000,"estado":"aprobado"}
error: estado desconocido: REV
error: monto inválido: 45,000
```

```bash
npx tsc --noEmit && echo "tipos: sin errores"
```

```salida
tipos: sin errores
```

#### Comprueba que funciona

Un pago traducido y dos errores. Si mañana el proveedor cambia `amt` por `amount`, solo editas `acl.ts`.

**Rompe y comprueba · 2 min:** cambia temporalmente el nombre del campo `amt` en la respuesta simulada del proveedor (sin actualizar `aurora/src/acl.ts`) y ejecuta el script. El traductor debe rechazar el payload con error en vez de dejar pasar un monto inválido; luego restáuralo.

### Tema 4: Concurrencia real: `worker_threads`, `child_process` y `cluster` · Integración · 45 min

#### Explicación

Aunque la entrada/salida de Node.js es asíncrona y no bloqueante, cualquier tarea intensiva de CPU (compresión, criptografía pesada, generación de PDFs o cálculos numéricos) satura el único hilo principal. Para aprovechar varios núcleos sin congelar tu API HTTP dispones de tres herramientas nativas:

- **`worker_threads`:** hilos secundarios dentro del mismo proceso con memoria aislada (y `SharedArrayBuffer` opcional) para cálculo paralelo de CPU.
- **`child_process`:** lanza binarios externos (como `ffmpeg` o `pg_dump`) en procesos independientes del sistema operativo.
- **`cluster`:** levanta varias copias de tu servidor HTTP compartiendo el mismo puerto TCP entre núcleos.

#### Ejemplos

```animacion
sa4-worker-threads
```

Crea `worker.mjs` y `main.mjs` para calcular números primos en paralelo en dos hilos separados:

```javascript
// worker.mjs
import { parentPort, workerData } from 'node:worker_threads';

function contarPrimos(limite) {
  let total = 0;
  for (let n = 2; n <= limite; n++) {
    let primo = true;
    for (let d = 2; d * d <= n; d++) {
      if (n % d === 0) { primo = false; break; }
    }
    if (primo) total++;
  }
  return total;
}

parentPort.postMessage({ limite: workerData.limite, primos: contarPrimos(workerData.limite) });
```

```javascript
// main.mjs
import { Worker } from 'node:worker_threads';

function ejecutarEnWorker(limite) {
  return new Promise((resolve, reject) => {
    const w = new Worker(new URL('./worker.mjs', import.meta.url), { workerData: { limite } });
    w.once('message', resolve);
    w.once('error', reject);
  });
}

const resultados = await Promise.all([ejecutarEnWorker(50000), ejecutarEnWorker(80000)]);
for (const r of resultados) {
  console.log(`Primos hasta ${r.limite}: ${r.primos}`);
}
```

```bash
node main.mjs
```

```salida
Primos hasta 50000: 5133
Primos hasta 80000: 7837
```

#### Comprueba que funciona

1. Ejecuta `node main.mjs` y verifica ambos conteos exactos (`5133` y `7837`).
2. **Rompe y comprueba:** lanza un `throw new Error('fallo en worker')` al inicio de `worker.mjs` y vuelve a ejecutar. El manejador `w.once('error', reject)` capturará el error sin dejar la promesa colgada indefinidamente.
3. **Si no ves eso:** verifica que `worker.mjs` y `main.mjs` estén en la misma carpeta y que la ruta use `new URL('./worker.mjs', import.meta.url)`.

### Tema 5: Servidores HTTP nativos (`node:http`) y arquitectura de alto rendimiento · Integración · 40 min

#### Explicación

Express y Fastify construyen sus rutas sobre el mismo motor `node:http`. Entender cómo trabaja `node:http` directamente —flujo de `req` como *Readable stream*, enrutamiento en tiempo constante `O(1)` con `Map`, y corte temprano cuando el cuerpo excede un límite de bytes (`413 Payload Too Large`)— te permite diagnosticar cuellos de botella y elegir Fastify cuando necesitas máxima velocidad con validación por esquema JSON.

#### Ejemplos

```animacion
sa4-http-nativo
```

Crea `server.mjs` con enrutado `Map` y protección contra cuerpos mayores a 1 KB:

```javascript
import http from 'node:http';

const MAX_BYTES = 1024;
const rutas = new Map([
  ['GET /salud', (_req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', runtime: process.version }));
  }],
  ['POST /eco', (req, res) => {
    let bytes = 0;
    const chunks = [];
    req.on('data', chunk => {
      bytes += chunk.length;
      if (bytes > MAX_BYTES) {
        res.writeHead(413, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ error: 'Payload Too Large' }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (res.writableEnded) return;
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ bytes, recibido: Buffer.concat(chunks).toString('utf8') }));
    });
  }],
]);

const server = http.createServer((req, res) => {
  const handler = rutas.get(`${req.method} ${req.url}`);
  if (!handler) {
    res.writeHead(404, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not Found' }));
    return;
  }
  handler(req, res);
});

server.listen(0, '127.0.0.1', async () => {
  const { port } = server.address();
  const r1 = await fetch(`http://127.0.0.1:${port}/salud`);
  console.log('GET /salud ->', r1.status, await r1.text());
  const r2 = await fetch(`http://127.0.0.1:${port}/eco`, { method: 'POST', body: 'hola-aurora' });
  console.log('POST /eco ->', r2.status, await r2.text());
  const r3 = await fetch(`http://127.0.0.1:${port}/eco`, { method: 'POST', body: 'x'.repeat(2048) });
  console.log('POST >1KB ->', r3.status, await r3.text());
  server.close();
});
```

```bash
node server.mjs
```

```salida
GET /salud -> 200 {"status":"ok","runtime":"v22.24.0"}
POST /eco -> 200 {"bytes":11,"recibido":"hola-aurora"}
POST >1KB -> 413 {"error":"Payload Too Large"}
```

#### Comprueba que funciona

1. Ejecuta `node server.mjs` y verifica que el servidor responde `200` al cuerpo pequeño y `413` al de 2.048 bytes.
2. **Rompe y comprueba:** añade una petición `GET /no-existe` al final del callback `listen`. Recibirás `404 {"error":"Not Found"}` sin lanzar excepciones no controladas.
3. **Si no ves eso:** revisa que `server.listen(0, '127.0.0.1')` tenga permiso para enlazar en loopback local.

## Autoevaluación del capítulo

```practica
id: sa4-acl
pregunta: El proveedor envía st 'REV', un estado que tu traductor no conoce. ¿Qué debe hacer la capa anticorrupción?
opciones:
- Tratarlo como aprobado
- [x] Rechazarlo con un error claro, sin adivinar qué significa
- Ignorarlo y seguir como si nada
pista: Con dinero no se supone.
paso: La capa anticorrupción solo deja pasar lo que entiende.
paso: Un estado desconocido produce un error que alguien revisa.
```

```practica
id: sa4-concurrencia
pregunta: Al procesar 6 llamadas con p-map y concurrency: 2, ¿cuántas corren como máximo a la vez?
respuesta: 2
tolerancia: 0
pista: El límite de concurrencia lo marca el número.
paso: p-map lanza tareas pero no más del límite simultáneas.
paso: Con concurrency 2, nunca hay más de 2 a la vez.
```

## Qué sigue

En el [Módulo 5](/curso/stack-aurora/5) los servicios dejan de llamarse uno a uno y pasan a publicar **eventos**.
