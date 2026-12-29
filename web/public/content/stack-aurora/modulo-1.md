# Módulo 1: Backend con Node.js + TypeScript

**Sigues con:** [Módulo 2: Persistencia NoSQL (MongoDB)](/curso/stack-aurora/2).

Vas a construir el servicio de pedidos de Aurora: un programa que se queda escuchando, recibe peticiones HTTP y responde JSON. Lo levantas, lo consultas con `curl` y ves cada respuesta.

**Necesitas:** Node.js 22 y `curl` (ver el [Módulo 0](/curso/stack-aurora/0)). En Windows usa la terminal **Git Bash**, para que los comandos se escriban igual que aquí.

**Al terminar este módulo podrás:**
- Levantar un servidor Express escrito en TypeScript.
- Rechazar datos inválidos antes de usarlos.
- Responder todos los errores con la misma forma, desde un solo lugar.

## Punto de partida

```bash
mkdir -p ~/labs/stack-aurora/aurora/m01 && cd ~/labs/stack-aurora/aurora/m01
```

Cada capítulo es un proyecto pequeño y completo. Crea los archivos con su contenido. Las versiones van fijadas para que veas lo mismo que aquí.

`aurora/package.json`

```json
{
  "name": "aurora-m01",
  "private": true,
  "type": "module",
  "dependencies": {
    "express": "5.3.0",
    "express-validator": "7.3.2"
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
express-validator@7.3.2
express@5.3.0
tsx@4.23.16
typescript@5.9.3
```

## Aprende construyendo

### Tema 1: Tu primer servicio en Node.js + TypeScript · Fundamentos · 45 min

#### Explicación

![Arquitectura del Event Loop de Node.js: pila síncrona, microtasks, fases de E/S y Worker Threads](/content/figures/sw-editorial/sa-m1-event-loop-node.svg)

**Node.js** ejecuta JavaScript fuera del navegador. **TypeScript** es JavaScript con tipos: avisa de errores antes de ejecutar. **Express** es la librería que recibe peticiones HTTP.

Una **ruta** une un método y una dirección (`GET /pedidos`) con una función. Esa función lee la petición (`req`) y contesta (`res`).

El código va en dos archivos: `app.ts` define las rutas y `server.ts` abre el puerto. Separarlos permite probar la aplicación sin abrirlo.

#### Ejemplos

```animacion
sav01-servicio
```

`aurora/src/app.ts`

```ts
import express from 'express';

export const app = express();
app.use(express.json()); // lee cuerpos JSON y los deja en req.body

export type Pedido = { id: number; cliente: string; total: number };
export const pedidos: Pedido[] = [{ id: 1, cliente: 'Ana', total: 45000 }];

app.get('/pedidos', (_req, res) => {
  res.json(pedidos);
});

app.get('/pedidos/:id', (req, res) => {
  const pedido = pedidos.find((p) => p.id === Number(req.params.id));
  if (!pedido) return void res.status(404).json({ error: 'pedido no encontrado' });
  res.json(pedido);
});
```

`aurora/src/server.ts`

```ts
import { app } from './app.ts';

app.listen(3000, () => console.log('pedidos escuchando en el puerto 3000'));
```

Arranca el servidor en segundo plano (`&`), haz tres peticiones y apágalo. `$!` guarda el identificador del proceso que acabas de lanzar.

```bash
node --import tsx src/server.ts > servidor.log 2>&1 &
SERVIDOR=$!
sleep 2
cat servidor.log
curl -s localhost:3000/pedidos; echo
curl -s localhost:3000/pedidos/1; echo
curl -s -w '  -> %{http_code}\n' localhost:3000/pedidos/9
kill $SERVIDOR; wait $SERVIDOR 2>/dev/null
```

```salida
pedidos escuchando en el puerto 3000
[{"id":1,"cliente":"Ana","total":45000}]
{"id":1,"cliente":"Ana","total":45000}
{"error":"pedido no encontrado"}  -> 404
```

#### Comprueba que funciona

La lista y el pedido 1 responden JSON; el 9 responde `404`. Si ves `EADDRINUSE`, otro programa ocupa el puerto 3000: ciérralo o cambia el número en `server.ts`.
### Tema 2: Validación de contratos HTTP · Fundamentos · 40 min

#### Explicación

El **contrato** de una ruta dice qué datos acepta. Los tipos de TypeScript desaparecen al ejecutar, así que no protegen de lo que envíe un cliente.

**express-validator** revisa el cuerpo antes de llegar a tu código. Cada regla nombra un campo y su condición. Si alguna falla, se responde `400` con la lista de problemas y la ruta no se ejecuta.

`validarPedido` es un grupo de **middlewares**: funciones que corren en orden antes de la ruta.

#### Ejemplos

```animacion
sav01-validacion
```

`aurora/src/validar.ts`

```ts
import { body, validationResult } from 'express-validator';
import type { RequestHandler } from 'express';

const reglas = [
  body('cliente').isString().bail().trim().notEmpty().withMessage('es obligatorio'),
  body('total').isInt({ min: 1 }).withMessage('debe ser un entero mayor que 0'),
];

const responder: RequestHandler = (req, res, next) => {
  const errores = validationResult(req);
  if (errores.isEmpty()) return next();
  res.status(400).json({ errores: errores.array().map((e) => ({ campo: e.type === 'field' ? e.path : '', mensaje: e.msg })) });
};

export const validarPedido: RequestHandler[] = [...reglas, responder];
```

`app.ts` añade la ruta `POST` y usa las reglas. Reemplaza el archivo:

`aurora/src/app.ts`

```ts
import express from 'express';
import { validarPedido } from './validar.ts';

export const app = express();
app.use(express.json()); // lee cuerpos JSON y los deja en req.body

export type Pedido = { id: number; cliente: string; total: number };
export const pedidos: Pedido[] = [{ id: 1, cliente: 'Ana', total: 45000 }];

app.get('/pedidos', (_req, res) => {
  res.json(pedidos);
});

app.get('/pedidos/:id', (req, res) => {
  const pedido = pedidos.find((p) => p.id === Number(req.params.id));
  if (!pedido) return void res.status(404).json({ error: 'pedido no encontrado' });
  res.json(pedido);
});

app.post('/pedidos', ...validarPedido, (req, res) => {
  const nuevo: Pedido = { id: pedidos.length + 1, cliente: req.body.cliente, total: req.body.total };
  pedidos.push(nuevo);
  res.status(201).json(nuevo);
});
```

```bash
node --import tsx src/server.ts > servidor.log 2>&1 &
SERVIDOR=$!
sleep 2
curl -s -w '  -> %{http_code}\n' -X POST localhost:3000/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Luis","total":30000}'
curl -s -w '  -> %{http_code}\n' -X POST localhost:3000/pedidos -H 'Content-Type: application/json' -d '{"cliente":"","total":-5}' | sed 's/},{/},\n {/g'
curl -s localhost:3000/pedidos; echo
kill $SERVIDOR; wait $SERVIDOR 2>/dev/null
```

```salida
{"id":2,"cliente":"Luis","total":30000}  -> 201
{"errores":[{"campo":"cliente","mensaje":"es obligatorio"},
 {"campo":"total","mensaje":"debe ser un entero mayor que 0"}]}  -> 400
[{"id":1,"cliente":"Ana","total":45000},{"id":2,"cliente":"Luis","total":30000}]
```

#### Comprueba que funciona

El pedido válido responde `201` y aparece en la lista. El inválido responde `400`, nombra los dos campos y **no** aparece en la lista.
### Tema 3: Manejo centralizado de errores · Fundamentos · 40 min

#### Explicación

Si cada ruta arma sus errores, cada una responde distinto. La solución es **lanzar** el error y atenderlo en un solo middleware con cuatro parámetros, puesto al final.

`AppError` lleva el código HTTP de los errores previstos. Cualquier otro error es un fallo tuyo: se anota en el servidor y al cliente se le responde `500` sin detalles, porque esos detalles ayudan a un atacante.

Express 5 también captura los errores de funciones `async`.

#### Ejemplos

```animacion
sav01-errores
```

`aurora/src/errores.ts`

```ts
import type { ErrorRequestHandler } from 'express';

export class AppError extends Error {
  status: number;
  constructor(status: number, mensaje: string) {
    super(mensaje);
    this.status = status;
  }
}

export const manejarErrores: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) return void res.status(err.status).json({ error: err.message });
  if (err.type === 'entity.parse.failed') return void res.status(400).json({ error: 'JSON mal escrito' });
  console.error('ERROR NO PREVISTO:', err.message); // el detalle queda en el servidor
  res.status(500).json({ error: 'error interno' });
};
```

En `app.ts` la ruta del pedido ahora lanza el error, y al final se registran el `404` general y el manejador:

`aurora/src/app.ts`

```ts
import express from 'express';
import { validarPedido } from './validar.ts';
import { AppError, manejarErrores } from './errores.ts';

export const app = express();
app.use(express.json()); // lee cuerpos JSON y los deja en req.body

export type Pedido = { id: number; cliente: string; total: number };
export const pedidos: Pedido[] = [{ id: 1, cliente: 'Ana', total: 45000 }];

app.get('/pedidos', (_req, res) => {
  res.json(pedidos);
});

app.get('/pedidos/:id', (req, res) => {
  const pedido = pedidos.find((p) => p.id === Number(req.params.id));
  if (!pedido) throw new AppError(404, 'pedido no encontrado');
  res.json(pedido);
});

app.post('/pedidos', ...validarPedido, (req, res) => {
  const nuevo: Pedido = { id: pedidos.length + 1, cliente: req.body.cliente, total: req.body.total };
  pedidos.push(nuevo);
  res.status(201).json(nuevo);
});

app.get('/reporte', async () => {
  throw new Error('la base de datos no responde'); // fallo simulado
});

app.use((req, _res, next) => next(new AppError(404, `no existe ${req.method} ${req.path}`)));
app.use(manejarErrores); // siempre al final
```

```bash
node --import tsx src/server.ts > servidor.log 2>&1 &
SERVIDOR=$!
sleep 2
curl -s -w '  -> %{http_code}\n' localhost:3000/pedidos/9
curl -s -w '  -> %{http_code}\n' localhost:3000/nada
curl -s -w '  -> %{http_code}\n' -X POST localhost:3000/pedidos -H 'Content-Type: application/json' -d '{mal'
curl -s -w '  -> %{http_code}\n' localhost:3000/reporte
grep NO.PREVISTO servidor.log
kill $SERVIDOR; wait $SERVIDOR 2>/dev/null
```

```salida
{"error":"pedido no encontrado"}  -> 404
{"error":"no existe GET /nada"}  -> 404
{"error":"JSON mal escrito"}  -> 400
{"error":"error interno"}  -> 500
ERROR NO PREVISTO: la base de datos no responde
```

Por último, pide a TypeScript que revise todo el proyecto:

```bash
npx tsc --noEmit && echo "tipos: sin errores"
```

```salida
tipos: sin errores
```

#### Comprueba que funciona

Los cuatro errores tienen la forma `{"error": ...}` y el texto "la base de datos no responde" solo aparece en `servidor.log`, nunca en la respuesta.

**Rompe y comprueba · 2 min:** comenta temporalmente el middleware central de errores en `aurora/src/app.ts` y dispara la ruta que falla. Verás el stack trace completo filtrándose en la respuesta HTTP en lugar de `{"error": ...}`; restáuralo para volver a ocultarlo.

### Tema 4: Documentar y validar contratos HTTP con OpenAPI · Fundamentos · 40 min

#### Explicación

Cuando el equipo de React o Flutter consume tu API leyendo solo correos o mensajes de chat, cualquier cambio de campo rompe la app. **OpenAPI 3.1** describe rutas, parámetros, cuerpos JSON y códigos de respuesta en un único documento legible por máquinas (`/openapi.json`).

A partir de ese contrato puedes generar documentación interactiva (Swagger UI), clientes tipados y validaciones automáticas antes de desplegar.

#### Ejemplos

```animacion
sa1-openapi
```

`openapi-lab.mjs`

```javascript
import http from 'node:http';

const spec = {
  openapi: '3.1.0',
  info: { title: 'Aurora Pedidos API', version: '1.0.0' },
  paths: {
    '/pedidos': {
      post: {
        summary: 'Crear pedido',
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['cliente', 'total'] } } } },
        responses: { '201': { description: 'Creado' }, '400': { description: 'Contrato invalido' } },
      },
    },
  },
};

function validarContraSpec(cuerpo) {
  const req = spec.paths['/pedidos'].post.requestBody.content['application/json'].schema.required;
  return req.filter((k) => !(k in cuerpo));
}

const srv = http.createServer((req, res) => {
  if (req.url === '/openapi.json') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(spec));
  }
  res.writeHead(404).end();
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const port = srv.address().port;
const doc = await (await fetch(`http://127.0.0.1:${port}/openapi.json`)).json();
console.log('Spec:', doc.openapi, doc.info.title);
console.log('Valido faltan:', validarContraSpec({ cliente: 'Ana', total: 45 }));
console.log('Invalido faltan:', validarContraSpec({ cliente: 'Ana' }));
srv.close();
```

```bash
node openapi-lab.mjs
```

```salida
Spec: 3.1.0 Aurora Pedidos API
Valido faltan: []
Invalido faltan: [ 'total' ]
```

#### Comprueba que funciona

1. Ejecuta `node openapi-lab.mjs` y confirma que sirve `/openapi.json` y detecta `total` como campo faltante.
2. **Rompe y comprueba · 2 min:** añade `'moneda'` al arreglo `required` del esquema y repite `node openapi-lab.mjs`. Incluso `{ cliente: 'Ana', total: 45 }` pasará a reportar `[ 'moneda' ]`.

**Si no ves eso:** usa Node.js 22 (que incluye `fetch` global) y guarda el archivo con extensión `.mjs` para habilitar `import`.

### Tema 5: Módulos ESM, `fs/promises`, `path` y `--env-file` nativo · Fundamentos · 35 min

#### Explicación

En Node.js 22 moderno no hace falta instalar librerías externas para leer archivos de forma asíncrona, construir rutas portables ni cargar variables de entorno. Los módulos **ESM** (`.mjs` o `"type": "module"`) usan `import` estándar con el prefijo `node:` (`node:fs/promises`, `node:path`), `import.meta.dirname` resuelve la carpeta del archivo sin `__dirname` y el flag `--env-file=.env` inyecta variables antes de arrancar.

Usar el prefijo `node:` evita colisiones con paquetes npm y deja explícito que la API proviene del núcleo del runtime.

#### Ejemplos

```animacion
sa1-esm-fs
```

Crea `.env` y `config.mjs` en una carpeta vacía:

```text
PORT=4100
SERVICE_NAME=aurora-orders
```

```javascript
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const port = Number(process.env.PORT ?? 3000);
const service = process.env.SERVICE_NAME ?? 'desconocido';
const outFile = path.join(import.meta.dirname, 'estado.json');

await writeFile(outFile, JSON.stringify({ service, port, ok: true }, null, 2));
const raw = await readFile(outFile, 'utf8');
console.log('Archivo guardado en:', path.basename(outFile));
console.log(raw);
```

```bash
node --env-file=.env config.mjs
```

```salida
Archivo guardado en: estado.json
{
  "service": "aurora-orders",
  "port": 4100,
  "ok": true
}
```

#### Comprueba que funciona

1. Ejecuta `node --env-file=.env config.mjs` y confirma que `estado.json` aparece en la carpeta con `"port": 4100`.
2. **Rompe y comprueba:** ejecuta `node config.mjs` sin el flag `--env-file=.env`. Verás `"service": "desconocido"` y `"port": 3000` porque Node no lee `.env` automáticamente salvo que se le indique.
3. **Si no ves eso:** comprueba con `node -v` que usas Node 20.11+ o Node 22 (donde `import.meta.dirname` y `--env-file` son nativos).

### Tema 6: Event Loop y `libuv`: microtareas, macrotareas y bloqueo del hilo · Aplicación · 40 min

#### Explicación

Node.js ejecuta tu JavaScript en **un solo hilo principal** coordinado por el **Event Loop** de `libuv`. Cada vez que termina una fase de código síncrono, vacía primero las colas de microtareas (`process.nextTick` y `Promise.then`) y después pasa a las fases de macrotareas (`check` con `setImmediate` y `timers` con `setTimeout`).

Si ejecutas un cálculo pesado síncrono (un bucle largo, un JSON gigante o una expresión regular costosa), el Event Loop queda congelado y **todas** las peticiones concurrentes de ese proceso esperan hasta que termine.

#### Ejemplos

```animacion
sa1-event-loop
```

Crea `loop.mjs` para observar el orden determinista de fases dentro de un callback del Event Loop:

```javascript
setTimeout(() => {
  console.log('1. Síncrono inicio');
  setTimeout(() => console.log('6. Timer: setTimeout(0)'), 0);
  setImmediate(() => console.log('5. Check: setImmediate'));
  Promise.resolve().then(() => console.log('4. Microtarea: Promise.then'));
  process.nextTick(() => console.log('3. Microtarea prioritaria: nextTick'));
  console.log('2. Síncrono fin');
}, 0);
```

```bash
node loop.mjs
```

```salida
1. Síncrono inicio
2. Síncrono fin
3. Microtarea prioritaria: nextTick
4. Microtarea: Promise.then
5. Check: setImmediate
6. Timer: setTimeout(0)
```

#### Comprueba que funciona

1. Ejecuta `node loop.mjs` varias veces y verifica que el orden del 1 al 6 es siempre idéntico.
2. **Rompe y comprueba:** crea `bloqueo.mjs` con un `setTimeout(..., 10)` seguido de `const fin = performance.now() + 120; while (performance.now() < fin) {}` y ejecútalo. El temporizador de 10 ms disparará a los ~120 ms porque el bucle bloqueó el hilo.
3. **Si no ves eso:** asegúrate de no quitar el `setTimeout` envolvente en `loop.mjs`; en el nivel superior de un módulo ESM el archivo corre dentro de una promesa y `Promise.then` puede vaciarse antes que `nextTick`.

### Tema 7: Buffers, Streams y `stream.pipeline` con contrapresión (*backpressure*) · Aplicación · 40 min

#### Explicación

Leer un archivo de 2 GB con `readFile` lo carga completo en RAM y puede tumbar el contenedor por falta de memoria (OOM). Los **Streams** procesan los datos por fragmentos (`Buffer`) de tamaño acotado (`highWaterMark`), y `pipeline` de `node:stream/promises` conecta origen, transformación y destino gestionando automáticamente la **contrapresión** (*backpressure*) y cerrando descriptores si ocurre un error.

#### Ejemplos

```animacion
sa1-streams-pipeline
```

Crea `streams.mjs` para transformar 5.000 líneas CSV en bloques de 4 KB sin cargar el archivo completo en memoria:

```javascript
import { createReadStream, createWriteStream } from 'node:fs';
import { writeFile, stat } from 'node:fs/promises';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const lineas = Array.from({ length: 5000 }, (_, i) => `pedido-${i + 1},ok`).join('\n') + '\n';
await writeFile('entrada.csv', lineas);

let procesadas = 0;
const aMayusculas = new Transform({
  transform(chunk, _enc, cb) {
    procesadas += chunk.toString('utf8').split('\n').length - 1;
    cb(null, Buffer.from(chunk.toString('utf8').toUpperCase(), 'utf8'));
  },
});

await pipeline(
  createReadStream('entrada.csv', { highWaterMark: 4096 }),
  aMayusculas,
  createWriteStream('salida.csv'),
);

const info = await stat('salida.csv');
console.log('Líneas transformadas:', procesadas);
console.log('Tamaño salida.csv:', info.size, 'bytes');
```

```bash
node streams.mjs
```

```salida
Líneas transformadas: 5000
Tamaño salida.csv: 73893 bytes
```

#### Comprueba que funciona

1. Ejecuta `node streams.mjs` y comprueba con `head -n 3 salida.csv` que las líneas quedaron en mayúsculas (`PEDIDO-1,OK`).
2. **Rompe y comprueba:** cambia `createReadStream('entrada.csv')` por `createReadStream('no-existe.csv')`. `pipeline` rechazará la promesa con `ENOENT` y cerrará `salida.csv` sin dejar fugas de descriptores.
3. **Si no ves eso:** revisa que importas `pipeline` desde `node:stream/promises` y no desde `node:stream` (que espera callback en lugar de promesa).

## Autoevaluación del capítulo

```practica
id: sa1-express
pregunta: ¿Qué framework de Node se usa para el servidor HTTP tipado?
texto: Express
pista: El más popular de Node.
paso: Node trae un servidor HTTP básico y verboso.
paso: Express simplifica rutas, middleware y respuestas.
```

```practica
id: sa1-validacion
pregunta: Si una petición de creación llega con datos inválidos, el servidor debe responder con el código...
respuesta: 400
tolerancia: 0
pista: "Bad Request".
paso: Datos inválidos no deben procesarse ni guardarse.
paso: El servidor responde 400 (petición incorrecta).
```

## Qué sigue

En el [Módulo 2](/curso/stack-aurora/2) los pedidos dejan de vivir en memoria (se pierden al apagar) y pasan a MongoDB.
