# Módulo 6: Pasarelas de pago (AuroraPay)

**Sigues con:** [Módulo 7: Pruebas automáticas](/curso/stack-aurora/7).

**AuroraPay** es una pasarela ficticia: no se mueve dinero real. Las tres técnicas sí son las que usa cualquier cobro serio.

**Necesitas:** el [Módulo 1](/curso/stack-aurora/1).

**Al terminar este módulo podrás:**
- Evitar cobros duplicados aunque el cliente repita la petición.
- Comprobar que un aviso viene de la pasarela y no fue alterado.
- Encontrar diferencias entre tus registros y los suyos.

## Punto de partida

```bash
mkdir -p ~/labs/stack-aurora/aurora/m06 && cd ~/labs/stack-aurora/aurora/m06
```

Cada capítulo es un proyecto pequeño y completo. Crea los archivos con su contenido. Las versiones van fijadas para que veas lo mismo que aquí.

`aurora/package.json`

```json
{
  "name": "aurora-m06",
  "private": true,
  "type": "module",
  "dependencies": {
    "express": "5.3.0"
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
tsx@4.23.16
typescript@5.9.3
```

## Aprende construyendo

### Tema 1: Idempotencia: nunca cobrar dos veces · Integración · 50 min

#### Explicación

![Flujo seguro de pasarela de pagos AuroraPay con clave de idempotencia y webhook firmado con HMAC](/content/figures/sw-editorial/sa-m6-pagos-idempotencia.svg)

Si la red corta la respuesta, el cliente no sabe si cobraste y **reintenta**. Sin defensa, paga dos veces.

El cliente genera una **clave de idempotencia** por cada intento de compra y la repite en los reintentos. El servidor, ante una clave conocida, devuelve el resultado anterior sin volver a cobrar.

Dos detalles: la clave se reserva **antes** de esperar a la pasarela, y la misma clave con otro monto se rechaza.

#### Ejemplos

```animacion
sav06-idempotencia
```

`aurora/src/app.ts`

```ts
import express from 'express';

export const app = express();
app.use(express.json());

export const cobros: { id: string; pedidoId: number; monto: number }[] = [];
// En producción: una colección con índice único sobre la clave, no un Map en memoria.
const vistas = new Map<string, { huella: string; respuesta: Promise<object> }>();

async function cobrarEnPasarela(pedidoId: number, monto: number) {
  await new Promise((r) => setTimeout(r, 200)); // la pasarela tarda
  const cobro = { id: `AP-${cobros.length + 1}`, pedidoId, monto };
  cobros.push(cobro);
  return cobro;
}

app.post('/cobros', async (req, res) => {
  const clave = req.header('Idempotency-Key');
  if (!clave) return void res.status(400).json({ error: 'falta Idempotency-Key' });
  const huella = JSON.stringify([req.body.pedidoId, req.body.monto]);
  const previa = vistas.get(clave);
  if (previa) {
    if (previa.huella !== huella) return void res.status(422).json({ error: 'clave usada con otros datos' });
    return void res.status(200).json(await previa.respuesta);
  }
  // Se reserva la clave ANTES de esperar, para que un doble clic no se cuele.
  const respuesta = cobrarEnPasarela(req.body.pedidoId, req.body.monto);
  vistas.set(clave, { huella, respuesta });
  res.status(201).json(await respuesta);
});

app.get('/cobros', (_req, res) => void res.json({ total: cobros.length }));
```

`aurora/src/server.ts`

```ts
import { app } from './app.ts';
app.listen(3000);
```

Repite el cobro, cambia el monto y simula un **doble clic** (dos peticiones a la vez):

```bash
cobrar() { curl -s -w '  -> %{http_code}\n' -X POST localhost:3000/cobros -H 'Content-Type: application/json' -H "Idempotency-Key: $1" -d "{\"pedidoId\":7,\"monto\":$2}"; }
node --import tsx src/server.ts > servidor.log 2>&1 &
SERVIDOR=$!
sleep 2
cobrar abc 45000
cobrar abc 45000
cobrar abc 99000
cobrar doble-clic 30000 > a.txt & A=$!
cobrar doble-clic 30000 > b.txt & B=$!
wait $A $B
sort a.txt b.txt
curl -s localhost:3000/cobros; echo
kill $SERVIDOR; wait $SERVIDOR 2>/dev/null
```

```salida
{"id":"AP-1","pedidoId":7,"monto":45000}  -> 201
{"id":"AP-1","pedidoId":7,"monto":45000}  -> 200
{"error":"clave usada con otros datos"}  -> 422
{"id":"AP-2","pedidoId":7,"monto":30000}  -> 200
{"id":"AP-2","pedidoId":7,"monto":30000}  -> 201
{"total":2}
```

#### Comprueba que funciona

Los dos del doble clic muestran el mismo `AP-2` (uno `201` y otro `200`) y el total es `2`, no `3`. Mueve `vistas.set` después del `await` y repite: aparecerán dos cobros.
### Tema 2: Webhooks firmados · Integración · 45 min

#### Explicación

Un **webhook** es una petición que la pasarela hace a **tu** servidor para avisarte del resultado. Cualquiera en internet puede imitarla.

Por eso viene firmada con **HMAC**: un resumen del cuerpo calculado con un secreto que solo ustedes dos conocen. Tú lo recalculas y comparas.

La hora va dentro de la firma, para rechazar avisos viejos reenviados. Se firma el texto **exacto** recibido: en Express se obtiene con `express.raw`.

#### Ejemplos

```animacion
sav06-webhook
```

`aurora/src/firma.ts`

```ts
import { createHmac, timingSafeEqual } from 'node:crypto';

export const firmar = (cuerpo: string, secreto: string, t: number) =>
  `t=${t},v1=${createHmac('sha256', secreto).update(`${t}.${cuerpo}`).digest('hex')}`;

export function verificar(cuerpo: string, firma: string, secreto: string, ahora = Date.now()) {
  const m = /^t=(\d+),v1=([0-9a-f]{64})$/.exec(firma);
  if (!m) return 'firma mal formada';
  if (Math.abs(ahora - Number(m[1])) > 5 * 60_000) return 'aviso demasiado viejo';
  const esperada = Buffer.from(firmar(cuerpo, secreto, Number(m[1])));
  const recibida = Buffer.from(firma);
  // Comparación en tiempo constante: no delata cuántos caracteres acertaste.
  return esperada.length === recibida.length && timingSafeEqual(esperada, recibida) ? 'ok' : 'firma no coincide';
}
```

`aurora/src/probar-firma.ts`

```ts
import { firmar, verificar } from './firma.ts';

const secreto = 'secreto-compartido-solo-de-prueba';
const cuerpo = '{"evento":"cobro.aprobado","id":"AP-1","monto":45000}';
const firma = firmar(cuerpo, secreto, Date.now());

console.log('original:   ', verificar(cuerpo, firma, secreto));
console.log('alterado:   ', verificar(cuerpo.replace('45000', '1'), firma, secreto));
console.log('otro secreto:', verificar(cuerpo, firma, 'adivinado'));
console.log('reenviado una hora después:', verificar(cuerpo, firma, secreto, Date.now() + 3_600_000));
```

```bash
npx tsx src/probar-firma.ts
```

```salida
original:    ok
alterado:    firma no coincide
otro secreto: firma no coincide
reenviado una hora después: aviso demasiado viejo
```

#### Comprueba que funciona

Solo el primero da `ok`. En producción guarda además el id del evento procesado: la pasarela puede reenviar el mismo aviso dentro de los cinco minutos.
### Tema 3: Conciliación · Integración · 40 min

#### Explicación

Aun con todo lo anterior, tus registros y los de la pasarela pueden separarse: un aviso perdido o un error tuyo.

**Conciliar** es comparar ambos reportes, por identificador y monto, de forma periódica. Hay cuatro resultados: cuadran, monto distinto, solo tuyos y solo de la pasarela.

El último es el más urgente: al cliente le cobraron y tu sistema no lo sabe. Las diferencias se revisan, no se corrigen a ciegas.

#### Ejemplos

```animacion
sav06-conciliacion
```

`aurora/src/conciliar.ts`

```ts
type Cobro = { id: string; monto: number };

export function conciliar(nuestros: Cobro[], pasarela: Cobro[]) {
  const suyos = new Map(pasarela.map((c) => [c.id, c.monto]));
  const nuestrosIds = new Set(nuestros.map((c) => c.id));
  return {
    cuadran: nuestros.filter((c) => suyos.get(c.id) === c.monto).map((c) => c.id),
    montoDistinto: nuestros.filter((c) => suyos.has(c.id) && suyos.get(c.id) !== c.monto).map((c) => c.id),
    soloNuestros: nuestros.filter((c) => !suyos.has(c.id)).map((c) => c.id),
    soloPasarela: pasarela.filter((c) => !nuestrosIds.has(c.id)).map((c) => c.id),
  };
}

const nuestros = [{ id: 'AP-1', monto: 45000 }, { id: 'AP-2', monto: 30000 }, { id: 'AP-3', monto: 700000 }];
const reporte = [{ id: 'AP-1', monto: 45000 }, { id: 'AP-2', monto: 3000 }, { id: 'AP-4', monto: 12000 }];
for (const [grupo, ids] of Object.entries(conciliar(nuestros, reporte))) console.log(`${grupo}: ${ids.join(', ')}`);
```

```bash
npx tsx src/conciliar.ts
```

```salida
cuadran: AP-1
montoDistinto: AP-2
soloNuestros: AP-3
soloPasarela: AP-4
```

```bash
npx tsc --noEmit && echo "tipos: sin errores"
```

```salida
tipos: sin errores
```

#### Comprueba que funciona

Un identificador en cada grupo. Los montos son enteros en pesos: nunca guardes dinero con decimales de coma flotante.

**Rompe y comprueba · 2 min:** cambia un solo carácter de la firma antes de ejecutar `aurora/src/probar-firma.ts`. La verificación debe rechazar el mensaje alterado (evitando webhooks falsificados); vuelve a poner la firma válida para verlo aprobar.

### Tema 4: Reintentos con *backoff* exponencial y cola de fallos (DLQ) en Node.js · Integración · 40 min

#### Explicación

Reintentar inmediatamente en bucle contra una pasarela saturada empeora la caída (*retry storm*). El patrón profesional aplica **espera exponencial** (`base * 2^(intento-1)`) entre intentos y, si se agotan los reintentos sin éxito, deriva el mensaje a una **cola de mensajes fallidos (DLQ)** con el motivo y el número de intentos para inspeccionarlo y reprocesarlo después sin perder ningún cobro.

#### Ejemplos

```animacion
sa6-backoff-dlq
```

Crea `backoff-dlq.mjs` para ver una operación que se recupera en el tercer intento y otra que termina aislada en la DLQ:

```javascript
import { setTimeout as delay } from 'node:timers/promises';

const dlq = [];

async function conReintentos(tarea, maxIntentos = 3, baseMs = 15) {
  for (let intento = 1; intento <= maxIntentos; intento++) {
    try {
      return await tarea(intento);
    } catch (err) {
      if (intento === maxIntentos) {
        dlq.push({ error: err.message, intentos: intento });
        return null;
      }
      const espera = baseMs * 2 ** (intento - 1);
      console.log(`Intento ${intento} falló (${err.message}); reintento en ${espera} ms`);
      await delay(espera);
    }
  }
}

const ok = await conReintentos(async n => {
  if (n < 3) throw new Error('503 Pasarela ocupada');
  return 'COBRO-OK';
});
console.log('Resultado operación recuperada:', ok);

await conReintentos(async () => {
  throw new Error('402 Tarjeta rechazada');
});
console.log('Mensajes en DLQ:', JSON.stringify(dlq));
```

```bash
node backoff-dlq.mjs
```

```salida
Intento 1 falló (503 Pasarela ocupada); reintento en 15 ms
Intento 2 falló (503 Pasarela ocupada); reintento en 30 ms
Resultado operación recuperada: COBRO-OK
Intento 1 falló (402 Tarjeta rechazada); reintento en 15 ms
Intento 2 falló (402 Tarjeta rechazada); reintento en 30 ms
Mensajes en DLQ: [{"error":"402 Tarjeta rechazada","intentos":3}]
```

#### Comprueba que funciona

1. Ejecuta `node backoff-dlq.mjs` y comprueba que la espera se duplica (`15 ms` → `30 ms`) y el fallo permanente queda registrado en `dlq`.
2. **Rompe y comprueba:** cambia `maxIntentos` a `2` en la primera llamada. La pasarela que solo responde en el intento 3 dejará de recuperarse y acabará en la DLQ.
3. **Si no ves eso:** revisa que la función pasada a `conReintentos` sea `async` o devuelva una promesa para que `await` capture sus rechazos.

## Autoevaluación del capítulo

```practica
id: sa6-idem
pregunta: Con una clave de idempotencia, si el usuario da doble clic en Pagar, ¿cuántos cobros reales se crean?
respuesta: 1
tolerancia: 0
pista: Lo viste ejecutado al repetir el cobro con la misma clave de idempotencia.
paso: El primer intento cobra y guarda el resultado por la clave.
paso: El segundo con la misma clave devuelve el guardado: 1 cobro.
```

```practica
id: sa6-webhook
pregunta: Un webhook con la firma HMAC alterada en un solo carácter, ¿se acepta?
opciones:
- Sí
- [x] No, se rechaza porque la firma no coincide
- Solo si trae un id
- Depende del monto
pista: Sin el secreto, la firma no cuadra.
paso: Se recalcula la firma del cuerpo y se compara.
paso: Una firma alterada no coincide y el webhook se rechaza.
```

## Qué sigue

En el [Módulo 7](/curso/stack-aurora/7) conviertes estas comprobaciones manuales en pruebas que corren solas.
