# Módulo 9: Observabilidad

**Sigues con:** [Módulo 10: Frontend con React](/curso/stack-aurora/10).

En producción no puedes pausar el programa para mirar. **Observabilidad** es poder responder "¿qué pasó?" con lo que el sistema va dejando: **logs** (hechos), **métricas** (números) y **trazas** (el recorrido de una petición).

**Necesitas:** el [Módulo 4](/curso/stack-aurora/4).

**Al terminar este módulo podrás:**
- Escribir logs que una máquina pueda filtrar, sin filtrar claves.
- Exponer métricas en el formato de Prometheus.
- Seguir una petición a través de dos servicios.

## Punto de partida

```bash
mkdir -p ~/labs/stack-aurora/aurora/m09 && cd ~/labs/stack-aurora/aurora/m09
```

Cada capítulo es un proyecto pequeño y completo. Crea los archivos con su contenido. Las versiones van fijadas para que veas lo mismo que aquí.

`aurora/package.json`

```json
{
  "name": "aurora-m09",
  "private": true,
  "type": "module",
  "dependencies": {
    "express": "5.3.0",
    "pino": "10.4.0",
    "prom-client": "15.1.3"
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
npm ls --depth=0 2>/dev/null | grep -oE "[@a-z./-]+@[0-9.]+$"
```

```salida
v22
@types/express@5.0.6
@types/node@22.20.5
express@5.3.0
pino@10.4.0
prom-client@15.1.3
tsx@4.23.16
typescript@5.9.3
```

## Aprende construyendo

### Tema 1: Logs estructurados · Experto · 45 min

#### Explicación

![Los tres pilares de observabilidad en producción: logs JSON, métricas RED y trazas distribuidas](/content/figures/sw-editorial/sa-m9-observabilidad-pilares.svg)

Un `console.log` es texto libre: difícil de buscar entre millones de líneas. Un **log estructurado** es un objeto JSON por línea, con campos que se filtran.

El **nivel** indica gravedad (`debug`, `info`, `warn`, `error`). El nivel configurado oculta lo que esté por debajo.

Los logs se guardan y se copian mucho: nunca escribas claves ni tokens. `redact` los tapa aunque alguien los pase por error.

#### Ejemplos

```animacion
sav09-logs
```

`aurora/src/log.ts`

```ts
import pino from 'pino';

export const log = pino({
  level: process.env.LOG_LEVEL ?? 'info',
  base: { servicio: 'pedidos' }, // campos que acompañan a cada línea
  timestamp: false,              // solo para que tu salida sea igual a la de aquí
  redact: ['usuario.clave', '*.token'],
});
```

`aurora/src/demo.ts`

```ts
import { log } from './log.ts';

log.debug('detalle que solo interesa al depurar');
log.info({ pedidoId: 7, total: 45000 }, 'pedido creado');
log.warn({ pedidoId: 8, intento: 3 }, 'pasarela lenta');
log.error({ usuario: { id: 'u1', clave: 'hunter2' } }, 'login fallido');
```

```bash
npx tsx src/demo.ts
```

```salida
{"level":30,"servicio":"pedidos","pedidoId":7,"total":45000,"msg":"pedido creado"}
{"level":40,"servicio":"pedidos","pedidoId":8,"intento":3,"msg":"pasarela lenta"}
{"level":50,"servicio":"pedidos","usuario":{"id":"u1","clave":"[Redacted]"},"msg":"login fallido"}
```

Cambia el nivel sin tocar el código y cuenta las líneas:

```bash
LOG_LEVEL=debug npx tsx src/demo.ts | wc -l
LOG_LEVEL=error npx tsx src/demo.ts | wc -l
```

```salida
4
1
```

#### Comprueba que funciona

Los niveles se ven como números: 30 es `info`, 40 `warn`, 50 `error`. Con `debug` salen 4 líneas y con `error`, 1.
### Tema 2: Métricas · Experto · 45 min

#### Explicación

Una **métrica** es un número que se mide en el tiempo. Un **contador** solo sube (peticiones); un **histograma** reparte duraciones en rangos (cuántas tardaron menos de 0,1 s).

**Prometheus** visita cada cierto tiempo la ruta `/metrics` y guarda lo que lee. Sobre eso se dibujan gráficas y se ponen alarmas.

No uses como etiqueta valores sin límite (ids, correos): cada valor crea una serie nueva.

#### Ejemplos

```animacion
sav09-metricas
```

`aurora/src/metricas.ts`

```ts
import express from 'express';
import { Counter, Histogram, Registry } from 'prom-client';

const registro = new Registry();
const peticiones = new Counter({ name: 'http_peticiones_total', help: 'Peticiones atendidas', labelNames: ['ruta', 'codigo'], registers: [registro] });
const duracion = new Histogram({ name: 'http_duracion_segundos', help: 'Duración', buckets: [0.1, 0.5, 1], registers: [registro] });

const app = express();
app.use((req, res, next) => {
  const fin = duracion.startTimer();
  res.on('finish', () => {
    // La plantilla de la ruta, no la URL: si no, habría una serie por cada id.
    peticiones.inc({ ruta: req.route?.path ?? 'desconocida', codigo: res.statusCode });
    fin();
  });
  next();
});
app.get('/pedidos/:id', async (req, res) => {
  if (req.params.id === '3') await new Promise((r) => setTimeout(r, 300));
  res.status(req.params.id === '9' ? 404 : 200).json({ id: req.params.id });
});
app.get('/metrics', async (_req, res) => {
  res.type(registro.contentType).send(await registro.metrics());
});
app.listen(3000);
```

```bash
node --import tsx src/metricas.ts > servidor.log 2>&1 &
SERVIDOR=$!
sleep 2
for id in 1 2 3 9; do curl -s localhost:3000/pedidos/$id > /dev/null; done
curl -s localhost:3000/metrics | grep -E '^http_(peticiones_total|duracion_segundos_(bucket|count))'
kill $SERVIDOR; wait $SERVIDOR 2>/dev/null
```

```salida
http_peticiones_total{ruta="/pedidos/:id",codigo="200"} 3
http_peticiones_total{ruta="/pedidos/:id",codigo="404"} 1
http_duracion_segundos_bucket{le="0.1"} 3
http_duracion_segundos_bucket{le="0.5"} 4
http_duracion_segundos_bucket{le="1"} 4
http_duracion_segundos_bucket{le="+Inf"} 4
http_duracion_segundos_count 4
```

#### Comprueba que funciona

Cuatro peticiones: tres en `200` y una en `404`. El rango `le="0.1"` cuenta 3 y el de `0.5` cuenta 4: la que falta tardó entre ambos (la del id 3).
### Tema 3: Trazas correlacionadas · Experto · 40 min

#### Explicación

Una compra toca varios servicios, y sus logs se mezclan con los de miles de compras más. Un **identificador de petición** (`x-request-id`) las separa.

El primer servicio lo crea, cada uno lo anota en sus logs y lo **reenvía** al siguiente. `AsyncLocalStorage` lo guarda durante la petición sin pasarlo de función en función.

**OpenTelemetry** estandariza esto y además mide cuánto tardó cada tramo.

#### Ejemplos

```animacion
sav09-trazas
```

`aurora/src/traza.ts`

```ts
import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import express from 'express';

const contexto = new AsyncLocalStorage<string>();
const anotar = (servicio: string, msg: string) =>
  console.log(JSON.stringify({ servicio, req: contexto.getStore(), msg }));

function crear(servicio: string) {
  const app = express();
  app.use((req, res, next) => {
    const id = req.header('x-request-id') ?? randomUUID();
    res.setHeader('x-request-id', id);
    contexto.run(id, next); // todo lo que venga después "ve" este id
  });
  return app;
}

const pagos = crear('pagos');
pagos.get('/cobrar', (_req, res) => { anotar('pagos', 'cobro aprobado'); res.json({ ok: true }); });

const pedidos = crear('pedidos');
pedidos.get('/comprar', async (_req, res) => {
  anotar('pedidos', 'pedido recibido');
  // Se reenvía el mismo id al siguiente servicio.
  await fetch('http://localhost:3002/cobrar', { headers: { 'x-request-id': contexto.getStore()! } });
  anotar('pedidos', 'pedido confirmado');
  res.json({ ok: true });
});

pagos.listen(3002);
pedidos.listen(3000);
```

```bash
node --import tsx src/traza.ts > servidor.log 2>&1 &
SERVIDOR=$!
sleep 2
curl -s -H 'x-request-id: compra-001' localhost:3000/comprar > /dev/null
curl -s localhost:3000/comprar > /dev/null
grep compra-001 servidor.log
echo "líneas en total: $(wc -l < servidor.log | tr -d ' ')"
kill $SERVIDOR; wait $SERVIDOR 2>/dev/null
```

```salida
{"servicio":"pedidos","req":"compra-001","msg":"pedido recibido"}
{"servicio":"pagos","req":"compra-001","msg":"cobro aprobado"}
{"servicio":"pedidos","req":"compra-001","msg":"pedido confirmado"}
líneas en total: 6
```

```bash
npx tsc --noEmit && echo "tipos: sin errores"
```

```salida
tipos: sin errores
```

#### Comprueba que funciona

Con `compra-001` salen 3 líneas de 6: las otras 3 son de la segunda compra, que recibió un id al azar.

**Rompe y comprueba · 2 min:** repite la compra sin la cabecera (`curl -s localhost:3000/comprar`) y filtra el log por `compra-001`: siguen saliendo solo las 3 líneas de antes. Las de la nueva compra llevan un id al azar y ya no puedes unirlas con lo que el cliente vio; por eso el id debe viajar desde quien llama.

### Tema 4: Perfilado en producción: *event loop lag* (`monitorEventLoopDelay`) y memoria · Experto · 45 min

#### Explicación

En un servicio Node.js en producción, la CPU puede parecer baja mientras las peticiones tardan segundos porque un bloque síncrono frena el Event Loop o el recolector de basura (GC) pausa el proceso por una fuga de memoria. El módulo nativo `node:perf_hooks` expone `monitorEventLoopDelay` para medir el retraso p99 del bucle de eventos en milisegundos, y `process.memoryUsage()` reporta `heapUsed` y `rss`.

Monitorizar ambos indicadores en Prometheus permite alertar cuando el `p99` supera los 50 ms o cuando `heapUsed` crece en diente de sierra sin bajar tras el GC.

#### Ejemplos

```animacion
sa9-event-loop-lag
```

Crea `diagnostico.mjs` para medir el retraso real provocado por un bloqueo breve de 65 ms:

```javascript
import { monitorEventLoopDelay } from 'node:perf_hooks';

const h = monitorEventLoopDelay({ resolution: 10 });
h.enable();

await new Promise(r => setTimeout(r, 15));
const fin = performance.now() + 65;
while (performance.now() < fin) {}

await new Promise(r => setTimeout(r, 25));
h.disable();

const mem = process.memoryUsage();
console.log('Event loop p99 (ms):', (h.percentile(99) / 1e6).toFixed(1));
console.log('Heap usado (MB):', (mem.heapUsed / 1024 / 1024).toFixed(2));
console.log('RSS total (MB):', (mem.rss / 1024 / 1024).toFixed(2));
```

```bash
node diagnostico.mjs
```

```salida
Event loop p99 (ms): 68.6
Heap usado (MB): 3.90
RSS total (MB): 46.67
```

#### Comprueba que funciona

1. Ejecuta `node diagnostico.mjs` y comprueba que `Event loop p99` refleja los ~65–70 ms del bloqueo.
2. **Rompe y comprueba:** comenta el bucle `while` y vuelve a ejecutar. El `p99` caerá por debajo de `15 ms`, confirmando que el bucle era la causa del retraso.
3. **Si no ves eso:** asegúrate de dividir `h.percentile(99)` entre `1e6` (nanosegundos a milisegundos) y llamar a `h.enable()` antes del tramo medido.

### Tema 5: Cierre limpio (*graceful shutdown*) con `SIGTERM`, drenado y *readiness* · Experto · 40 min

#### Explicación

Cuando Kubernetes o Docker reemplazan un contenedor envían la señal POSIX `SIGTERM` antes de matarlo con `SIGKILL`. Si tu proceso Node.js ignora `SIGTERM` o hace `process.exit(0)` de inmediato, corta a mitad las peticiones en vuelo y devuelve errores `502` al usuario.

Un cierre limpio profesional sigue tres pasos: (1) cambia el endpoint `/ready` a `503` para que el balanceador deje de enviar tráfico nuevo, (2) llama a `server.close()` para drenar las peticiones activas, y (3) cierra pools de base de datos y sale con código `0`.

#### Ejemplos

```animacion
sa9-graceful-shutdown
```

Crea `shutdown.mjs` y observa cómo una petición en vuelo de 60 ms termina con `200` después de recibir `SIGTERM`:

```javascript
import http from 'node:http';

let listo = true;
const server = http.createServer((req, res) => {
  if (req.url === '/ready') {
    res.writeHead(listo ? 200 : 503, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ready: listo }));
    return;
  }
  setTimeout(() => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true }));
  }, 60);
});

process.once('SIGTERM', () => {
  console.log('Señal SIGTERM recibida: /ready=503 y drenando peticiones...');
  listo = false;
  server.close(() => console.log('Conexiones drenadas. Salida limpia (code 0).'));
});

server.listen(0, '127.0.0.1', async () => {
  const { port } = server.address();
  const r0 = await fetch(`http://127.0.0.1:${port}/ready`);
  console.log('Antes de SIGTERM /ready ->', r0.status, await r0.text());
  const enVuelo = fetch(`http://127.0.0.1:${port}/trabajo`).then(r => r.status);
  setTimeout(() => process.emit('SIGTERM', 'SIGTERM'), 15);
  console.log('Petición en vuelo completada con status:', await enVuelo);
});
```

```bash
node shutdown.mjs
```

```salida
Antes de SIGTERM /ready -> 200 {"ready":true}
Señal SIGTERM recibida: /ready=503 y drenando peticiones...
Petición en vuelo completada con status: 200
Conexiones drenadas. Salida limpia (code 0).
```

#### Comprueba que funciona

1. Ejecuta `node shutdown.mjs` y comprueba que `Petición en vuelo completada con status: 200` aparece antes del mensaje de cierre final.
2. **Rompe y comprueba:** sustituye `server.close(...)` por `process.exit(0)` dentro del manejador de `SIGTERM`. El proceso morirá al instante sin responder a `/trabajo`.
3. **Si no ves eso:** mantén el retardo de 15 ms antes de emitir `SIGTERM` para dar tiempo a que la conexión TCP de `/trabajo` entre al servidor antes de cerrar el socket de escucha.

## Autoevaluación del capítulo

```practica
id: sa9-log
pregunta: Un log estructurado (pino) se emite como...
opciones:
- Texto plano suelto
- [x] Un objeto JSON con campos (servicio, nivel), fácil de buscar y filtrar
- Una imagen
- Un número
pista: Campos nombrados, no texto libre.
paso: El texto plano no se puede filtrar por campo.
paso: El JSON estructurado permite buscar por servicio y nivel.
```

```practica
id: sa9-reqid
pregunta: Para seguir UNA petición a través de gateway, pedidos y pagos en los logs, se propaga un...
texto: request-id
texto: reqId
texto: correlation-id
texto: x-request-id
texto: trace-id
pista: Un id de correlación compartido.
paso: Cada servicio loguea por su lado.
paso: El request-id común une los logs de esa misma petición.
```

## Qué sigue

En el [Módulo 10](/curso/stack-aurora/10) construyes la cara visible: la interfaz web con React.
