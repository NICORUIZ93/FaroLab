# Módulo 5: Eventos y tiempo real

**Sigues con:** [Módulo 6: Pasarelas de pago](/curso/stack-aurora/6).

Cuando un pedido se paga hay que facturar, enviar y avisar. Si pedidos llama a cada servicio, queda atado a todos. Con **eventos** solo anuncia lo que pasó.

**Necesitas:** Docker y el [Módulo 4](/curso/stack-aurora/4).

**Al terminar este módulo podrás:**
- Separar quien produce un hecho de quienes reaccionan.
- Publicar y consumir eventos en Kafka.
- Enviar cambios al cliente en vivo con WebSockets.

## Punto de partida

```bash
mkdir -p ~/labs/stack-aurora/aurora/m05 && cd ~/labs/stack-aurora/aurora/m05
```

Cada capítulo es un proyecto pequeño y completo. Crea los archivos con su contenido. Las versiones van fijadas para que veas lo mismo que aquí.

`aurora/package.json`

```json
{
  "name": "aurora-m05",
  "private": true,
  "type": "module",
  "dependencies": {
    "kafkajs": "2.2.4",
    "socket.io": "4.8.4",
    "socket.io-client": "4.8.4"
  },
  "devDependencies": {
    "typescript": "5.9.3",
    "tsx": "4.23.16",
    "@types/node": "22.20.5"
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
@types/node@22.20.5
kafkajs@2.2.4
socket.io-client@4.8.4
socket.io@4.8.4
tsx@4.23.16
typescript@5.9.3
```

## Aprende construyendo

### Tema 1: Arquitectura orientada a eventos · Integración · 45 min

#### Explicación

![Flujo de mensajería asíncrona con backoff exponencial y Dead Letter Queue DLQ](/content/figures/sw-editorial/sa-m5-eventos-dlq.svg)

Un **evento** es un hecho ya ocurrido, nombrado en pasado: `pedido.pagado`. Quien lo publica no sabe quién escucha.

Añadir un consumidor nuevo no toca al productor. Ese es el beneficio. El precio es que ya no ves la secuencia completa en un solo sitio.

`EventEmitter` enseña la idea **dentro de un proceso**: si el programa muere, el evento se pierde. Entre servicios se usa un intermediario que lo guarda, como Kafka.

#### Ejemplos

```animacion
sav05-eventos
```

`aurora/src/bus.ts`

```ts
import { EventEmitter } from 'node:events';

const bus = new EventEmitter();
type PedidoPagado = { pedidoId: number; total: number };

// Cada consumidor se apunta por su cuenta. El productor no los conoce.
bus.on('pedido.pagado', (e: PedidoPagado) => console.log('facturación: factura del pedido', e.pedidoId));
bus.on('pedido.pagado', (e: PedidoPagado) => console.log('envíos: preparar pedido', e.pedidoId));

console.log('pedidos: publico pedido.pagado');
bus.emit('pedido.pagado', { pedidoId: 7, total: 45000 });
console.log('oyentes:', bus.listenerCount('pedido.pagado'));
```

```bash
npx tsx src/bus.ts
```

```salida
pedidos: publico pedido.pagado
facturación: factura del pedido 7
envíos: preparar pedido 7
oyentes: 2
```

#### Comprueba que funciona

Reaccionan dos consumidores. Añade un tercer `bus.on` para "avisos": funciona sin tocar la línea del `emit`.
### Tema 2: Kafka: topics y grupos de consumidores · Integración · 45 min

#### Explicación

**Kafka** guarda los eventos en un **topic**, dividido en **particiones**. El orden se garantiza dentro de una partición, y los mensajes con la misma clave caen en la misma.

Un **grupo de consumidores** se reparte el trabajo: cada evento lo procesa un solo miembro. Grupos distintos reciben **todos** los eventos, cada uno a su ritmo.

Aquí usamos Redpanda, que habla el mismo protocolo que Kafka y arranca más rápido.

#### Ejemplos

```animacion
sav05-kafka
```

Arranca el intermediario y espera a que responda:

```bash
docker rm -f aurora-kafka > /dev/null 2>&1
docker run -d --name aurora-kafka -p 9092:9092 redpandadata/redpanda:v26.3.1 redpanda start --mode dev-container --smp 1 --advertise-kafka-addr localhost:9092 > /dev/null
until docker exec aurora-kafka rpk cluster health 2>/dev/null | grep -q "Healthy:.*true"; do sleep 1; done
echo "broker listo"
```

```salida
broker listo
```

`aurora/src/kafka.ts`

```ts
import { Kafka, logLevel } from 'kafkajs';
export const kafka = new Kafka({ clientId: 'aurora', brokers: ['localhost:9092'], logLevel: logLevel.NOTHING });
```

`aurora/src/producir.ts`

```ts
import { kafka } from './kafka.ts';

const admin = kafka.admin();
await admin.connect();
await admin.createTopics({ topics: [{ topic: 'pedidos', numPartitions: 2 }], waitForLeaders: true });
await admin.disconnect();

const productor = kafka.producer();
await productor.connect();
// Misma clave (el pedido) -> misma partición -> se conserva el orden.
await productor.send({ topic: 'pedidos', messages: [
  { key: '7', value: 'creado' }, { key: '8', value: 'creado' },
  { key: '7', value: 'pagado' }, { key: '7', value: 'enviado' },
] });
console.log('4 eventos publicados');
await productor.disconnect();
```

`aurora/src/consumir.ts`

```ts
import { kafka } from './kafka.ts';

const grupo = process.argv[2];
const consumidor = kafka.consumer({ groupId: grupo });
await consumidor.connect();
await consumidor.subscribe({ topic: 'pedidos', fromBeginning: true });

const recibidos: { key: string; valor: string; particion: number }[] = [];
await consumidor.run({
  eachMessage: async ({ partition, message }) => {
    recibidos.push({ key: String(message.key), valor: String(message.value), particion: partition });
  },
});
await new Promise((r) => setTimeout(r, 6000));
console.log(`${grupo}: ${recibidos.length} eventos`);
const del7 = recibidos.filter((m) => m.key === '7');
if (del7.length) console.log('  pedido 7:', del7.map((m) => m.valor).join(' -> '), '| particiones usadas:', new Set(del7.map((m) => m.particion)).size);
await consumidor.disconnect();
```

```bash
npx tsx src/producir.ts
npx tsx src/consumir.ts facturacion
npx tsx src/consumir.ts envios
```

```salida
4 eventos publicados
facturacion: 4 eventos
  pedido 7: creado -> pagado -> enviado | particiones usadas: 1
envios: 4 eventos
  pedido 7: creado -> pagado -> enviado | particiones usadas: 1
```

Vuelve a ejecutar un grupo que ya leyó. Kafka recuerda por dónde iba (**offset**):

```bash
npx tsx src/consumir.ts envios
docker rm -f aurora-kafka
```

```salida
envios: 0 eventos
aurora-kafka
```

#### Comprueba que funciona

Los dos grupos reciben 4 eventos. La segunda vez `envios` recibe **0**: ya los había confirmado. Cada consumidor tarda unos segundos porque espera 6 antes de informar.
### Tema 3: Tiempo real con WebSockets · Integración · 40 min

#### Explicación

Con HTTP el cliente pregunta y el servidor contesta. Para seguir un pedido tendría que preguntar una y otra vez.

Un **WebSocket** deja la conexión abierta, así que el servidor **empuja** el cambio cuando ocurre. **Socket.IO** añade reconexión automática y **salas**: grupos de conexiones a los que se envía un mensaje.

Antes de dejar entrar a alguien en una sala, comprueba con su token que el pedido es suyo.

#### Ejemplos

```animacion
sav05-websocket
```

Este ejemplo levanta el servidor y dos clientes en el mismo archivo para verlo de una vez. En una aplicación real el cliente vive en el navegador.

`aurora/src/vivo.ts`

```ts
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { io } from 'socket.io-client';

const http = createServer();
const servidor = new Server(http);

servidor.on('connection', (socket) => {
  socket.on('seguir', (pedidoId: number) => socket.join(`pedido:${pedidoId}`));
});
await new Promise<void>((r) => http.listen(3000, r));

const conectar = (nombre: string, pedidoId: number) =>
  new Promise<void>((listo) => {
    const cliente = io('http://localhost:3000', { transports: ['websocket'] });
    cliente.on('estado', (estado: string) => console.log(`${nombre} recibe: ${estado}`));
    cliente.on('connect', () => { cliente.emit('seguir', pedidoId); listo(); });
  });

await conectar('Ana', 7);
await conectar('Luis', 8);
await new Promise((r) => setTimeout(r, 200));

for (const estado of ['pagado', 'en camino', 'entregado']) {
  servidor.to('pedido:7').emit('estado', estado); // solo quienes siguen el 7
  await new Promise((r) => setTimeout(r, 100));
}
console.log('conectados:', servidor.engine.clientsCount);
process.exit(0);
```

```bash
npx tsx src/vivo.ts
```

```salida
Ana recibe: pagado
Ana recibe: en camino
Ana recibe: entregado
conectados: 2
```

```bash
npx tsc --noEmit && echo "tipos: sin errores"
```

```salida
tipos: sin errores
```

#### Comprueba que funciona

Luis sigue el pedido 8 y no recibe nada, aunque está conectado. Este ejemplo no comprueba identidades: antes de publicarlo, valida el token del [Módulo 3](/curso/stack-aurora/3) en la conexión.

**Rompe y comprueba · 2 min:** publica un evento con un `pedidoId` distinto al que escucha Luis y observa su conexión. Confirmarás que el filtro aísla el mensaje y Luis no recibe notificaciones ajenas; restaura el `pedidoId` original para verificar la entrega.

### Tema 4: `EventEmitter` y `AbortController`: cancelación asíncrona y fugas de listeners · Integración · 40 min

#### Explicación

En sistemas reactivos de Node.js, registrar listeners con `.on()` sin retirarlos provoca **fugas de memoria** (`MaxListenersExceededWarning`). Usar `.once()` para eventos de un solo disparo limpia el listener automáticamente, y combinar operaciones asíncronas con **`AbortSignal.timeout(ms)`** garantiza que ninguna promesa o petición externa quede colgada para siempre.

#### Ejemplos

```animacion
sa5-abort-events
```

Crea `cancelacion.mjs` para comprobar la limpieza automática con `once` y la cancelación por tiempo límite:

```javascript
import { EventEmitter } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';

const bus = new EventEmitter();
bus.once('pedido.creado', id => console.log('Evento recibido una sola vez:', id));
bus.emit('pedido.creado', 'PED-901');
bus.emit('pedido.creado', 'PED-902');
console.log('Listeners restantes tras once:', bus.listenerCount('pedido.creado'));

try {
  await delay(200, 'nunca-llega', { signal: AbortSignal.timeout(40) });
} catch (err) {
  console.log('Cancelación por timeout:', err.name);
}
```

```bash
node cancelacion.mjs
```

```salida
Evento recibido una sola vez: PED-901
Listeners restantes tras once: 0
Cancelación por timeout: AbortError
```

#### Comprueba que funciona

1. Ejecuta `node cancelacion.mjs` y comprueba que `PED-902` no se procesa y el contador queda en `0`.
2. **Rompe y comprueba:** cambia `AbortSignal.timeout(40)` a `AbortSignal.timeout(500)`. La promesa se resolverá con `'nunca-llega'` sin entrar al `catch`.
3. **Si no ves eso:** confirma que importas `setTimeout` desde `node:timers/promises` (la versión global con callback no acepta `{ signal }`).

## Autoevaluación del capítulo

```practica
id: sa5-evento
pregunta: Al publicar el evento pedido.pagado, reaccionan facturación y notificaciones. ¿Cuántas reacciones dispara un solo emit?
respuesta: 2
tolerancia: 0
pista: Dos consumidores suscritos.
paso: El productor emite una vez, sin saber quién escucha.
paso: Los dos consumidores suscritos reaccionan: 2 reacciones.
```

```practica
id: sa5-websocket
pregunta: Para seguir un pedido en vivo (EN_CAMINO, ENTREGADO) sin que el cliente pregunte cada segundo, usas...
texto: WebSocket
texto: WebSockets
pista: Canal abierto que el servidor empuja.
paso: Preguntar por HTTP cada segundo es ineficiente.
paso: Un WebSocket mantiene el canal y el servidor empuja los estados.
```

## Qué sigue

En el [Módulo 6](/curso/stack-aurora/6) llega el dinero: cobros que nunca se repiten, avisos firmados y conciliación.
