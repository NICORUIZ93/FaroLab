# Módulo 7: Pruebas automáticas

**Sigues con:** [Módulo 8: Contenedores y despliegue](/curso/stack-aurora/8).

Hasta aquí comprobaste todo a mano con `curl`. Eso no escala: tras cada cambio habría que repetirlo. Una **prueba automática** es código que comprueba tu código.

**Necesitas:** el [Módulo 1](/curso/stack-aurora/1). Pruebas de rendimiento: [curso de pruebas de carga](/curso/pruebas-carga/0).

**Al terminar este módulo podrás:**
- Probar una función sola y una ruta completa.
- Provocar un error y ver cómo la prueba lo atrapa.
- Medir qué líneas quedaron sin probar.

## Punto de partida

```bash
mkdir -p ~/labs/stack-aurora/aurora/m07 && cd ~/labs/stack-aurora/aurora/m07
```

Cada capítulo es un proyecto pequeño y completo. Crea los archivos con su contenido. Las versiones van fijadas para que veas lo mismo que aquí.

`aurora/package.json`

```json
{
  "name": "aurora-m07",
  "private": true,
  "type": "module",
  "dependencies": {
    "express": "5.3.0",
    "supertest": "7.3.2"
  },
  "devDependencies": {
    "typescript": "5.9.3",
    "tsx": "4.23.16",
    "@types/node": "22.20.5",
    "@types/express": "5.0.6",
    "@types/supertest": "7.2.1"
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
    "src",
    "pruebas"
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
@types/supertest@7.2.1
express@5.3.0
supertest@7.3.2
tsx@4.23.16
typescript@5.9.3
```

## Aprende construyendo

### Tema 1: Pruebas unitarias · Integración · 45 min

#### Explicación

![Estrategia de pruebas automáticas en Node.js: node:test unitarias, contratos HTTP y mocks deterministas](/content/figures/sw-editorial/sa-m7-pruebas-node.svg)

Una prueba **unitaria** ejercita una función sola, sin red ni base de datos. Es rápida y señala el fallo con precisión.

Cada prueba sigue tres pasos: preparar datos, ejecutar y **afirmar** (`assert`) lo esperado. Prueba el caso normal, los límites y los errores.

Usamos `node:test`, que ya viene con Node. En otros proyectos verás Jest o Vitest: la idea es la misma.

#### Ejemplos

```animacion
sav07-unitarias
```

`aurora/src/total.ts`

```ts
export type Item = { precio: number; cantidad: number };

export function total(items: Item[], descuentoPct = 0) {
  if (descuentoPct < 0 || descuentoPct > 100) throw new RangeError('descuento fuera de rango');
  const bruto = items.reduce((s, i) => s + i.precio * i.cantidad, 0);
  return Math.round((bruto * (100 - descuentoPct)) / 100);
}
```

`aurora/pruebas/total.test.ts`

```ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { total } from '../src/total.ts';

test('suma precio por cantidad', () => {
  assert.equal(total([{ precio: 45000, cantidad: 2 }, { precio: 30000, cantidad: 1 }]), 120000);
});

test('aplica el descuento', () => {
  assert.equal(total([{ precio: 100000, cantidad: 1 }], 15), 85000);
});

test('rechaza descuentos imposibles', () => {
  assert.throws(() => total([], 150), RangeError);
});
```

```bash
npx tsx --test --test-reporter=spec pruebas/total.test.ts 2>&1 | grep -vE 'duration_ms|^$' | sed -E 's/ \([0-9.]+ms\)//'
```

```salida
✔ suma precio por cantidad
✔ aplica el descuento
✔ rechaza descuentos imposibles
ℹ tests 3
ℹ suites 0
ℹ pass 3
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

#### Comprueba que funciona

Terminan en `pass 3` y `fail 0`.
### Tema 2: Pruebas de integración · Integración · 45 min

#### Explicación

Una prueba de **integración** comprueba que las piezas funcionan juntas: ruta, lectura del JSON, validación y cálculo.

**Supertest** envía peticiones a tu `app` sin abrir un puerto fijo. Por eso en el Módulo 1 se separó `app` de `server`.

Comprueba el código de estado y el cuerpo. No dependas de datos que dejó otra prueba: cada una debe poder correr sola.

#### Ejemplos

```animacion
sav07-integracion
```

`aurora/src/app.ts`

```ts
import express from 'express';
import { total } from './total.ts';

export const app = express();
app.use(express.json());

app.post('/cotizar', (req, res) => {
  const { items, descuento } = req.body ?? {};
  if (!Array.isArray(items) || items.length === 0) return void res.status(400).json({ error: 'items es obligatorio' });
  try {
    res.json({ total: total(items, descuento) });
  } catch (e) {
    res.status(400).json({ error: (e as Error).message });
  }
});
```

`aurora/pruebas/api.test.ts`

```ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { app } from '../src/app.ts';

test('cotiza un pedido válido', async () => {
  const r = await request(app).post('/cotizar').send({ items: [{ precio: 45000, cantidad: 2 }] });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { total: 90000 });
});

test('responde 400 sin items', async () => {
  const r = await request(app).post('/cotizar').send({});
  assert.equal(r.status, 400);
});

test('responde 400 con un descuento imposible', async () => {
  const r = await request(app).post('/cotizar').send({ items: [{ precio: 1, cantidad: 1 }], descuento: 200 });
  assert.equal(r.status, 400);
});
```

```bash
npx tsx --test --test-reporter=spec pruebas/api.test.ts 2>&1 | grep -vE 'duration_ms|^$' | sed -E 's/ \([0-9.]+ms\)//'
```

```salida
✔ cotiza un pedido válido
✔ responde 400 sin items
✔ responde 400 con un descuento imposible
ℹ tests 3
ℹ suites 0
ℹ pass 3
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

#### Comprueba que funciona

Tres pruebas verdes. No hace falta arrancar ningún servidor ni usar `curl`.
### Tema 3: Regresiones y cobertura · Integración · 40 min

#### Explicación

Una **regresión** es algo que funcionaba y un cambio rompió. Las pruebas la detectan antes que el cliente: si fallan, el proceso termina con código distinto de `0` y el sistema de integración continua detiene el despliegue.

La **cobertura** dice qué líneas se ejecutaron al probar. Sirve para hallar lo que nadie prueba. Un 100 % no demuestra que las afirmaciones sean buenas.

#### Ejemplos

```animacion
sav07-regresion
```

Rompe el descuento a propósito, ejecuta todo y repara:

```bash
cp src/total.ts total.bak
sed -i.tmp 's|(bruto \* (100 - descuentoPct)) / 100|bruto|' src/total.ts
npx tsx --test --test-reporter=spec 'pruebas/*.test.ts' > informe.txt 2>&1
echo "código de salida: $?"
grep -E '✖ aplica|^ℹ (pass|fail)' informe.txt | sed -E 's/ \([0-9.]+ms\)//' | sort -u
mv total.bak src/total.ts; rm -f src/total.ts.tmp
```

```salida
código de salida: 1
ℹ fail 1
ℹ pass 5
✖ aplica el descuento
```

Con el código reparado, mide la cobertura:

```bash
npx tsx --test --experimental-test-coverage 'pruebas/*.test.ts' 2>&1 | grep -E 'file +\||total\.ts|app\.ts|all files'
```

```salida
# file           | line % | branch % | funcs % | uncovered lines
#  app.ts        | 100.00 |    85.71 |  100.00 | 
#  total.ts      |  85.71 |   100.00 |  100.00 | 1
# all files      |  98.25 |    95.45 |  100.00 |
```

```bash
npx tsc --noEmit && echo "tipos: sin errores"
```

```salida
tipos: sin errores
```

#### Comprueba que funciona

Con el error, salida `1` y una prueba en rojo. Reparado, vuelve a verde. En la tabla, `app.ts` tiene el 85 % de sus **ramas**: hay un camino que ninguna prueba recorre (enviar la petición sin cuerpo). La línea 1 de `total.ts` es solo la declaración del tipo, que desaparece al traducir a JavaScript: no hay nada que probar ahí.

**Rompe y comprueba · 2 min:** rompe intencionalmente el cálculo en `aurora/src/total.ts` y ejecuta las pruebas de `aurora/pruebas/total.test.ts`. El comando saldrá con código distinto de `0` y la prueba en rojo; restaura la fórmula y vuelve a correrlo para verlo en verde.

### Tema 4: Pruebas nativas con `node:test`, `mock.fn` y temporizadores simulados · Integración · 40 min

#### Explicación

Node.js 22 trae un corredor de pruebas completo (`node:test`) con **dobles de prueba (`t.mock.fn()`)** y **reloj simulado (`t.mock.timers`)**, sin instalar Jest ni Mocha. Simular el reloj te permite verificar recordatorios, expiraciones de tokens o reintentos de 5 minutos en menos de un milisegundo y con resultados 100 % deterministas en CI.

#### Ejemplos

```animacion
sa7-node-test-mocks
```

Crea `recordatorio.test.mjs` y ejecútalo con `node --test`:

```javascript
import test from 'node:test';
import assert from 'node:assert/strict';

test('dispara el recordatorio a los 5 minutos sin esperar tiempo real', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const enviar = t.mock.fn();

  setTimeout(() => enviar('PED-77'), 5 * 60 * 1000);
  assert.equal(enviar.mock.callCount(), 0);

  t.mock.timers.tick(5 * 60 * 1000);
  assert.equal(enviar.mock.callCount(), 1);
  assert.deepEqual(enviar.mock.calls[0].arguments, ['PED-77']);
});
```

```bash
node --test recordatorio.test.mjs
```

```salida
ok 1 - dispara el recordatorio a los 5 minutos sin esperar tiempo real
# tests 1
# pass 1
# fail 0
```

#### Comprueba que funciona

1. Ejecuta `node --test recordatorio.test.mjs` y observa que el test de 5 minutos termina en milisegundos con `# pass 1`.
2. **Rompe y comprueba:** cambia `t.mock.timers.tick(5 * 60 * 1000)` a `t.mock.timers.tick(4 * 60 * 1000)`. La aserción fallará con `0 !== 1`, demostrando que el temporizador aún no vencía.
3. **Si no ves eso:** verifica que el nombre del archivo termine en `.test.mjs` y que pases `{ apis: ['setTimeout'] }` a `t.mock.timers.enable`.

## Autoevaluación del capítulo

```practica
id: sa7-unit
pregunta: Una prueba que ejercita una función pura y aislada (como el cálculo del total) es una prueba...
opciones:
- [x] Unitaria
- De integración
- De carga
pista: Una sola pieza, sin red.
paso: Se llama a la función directamente y se afirma el resultado.
paso: Eso es una prueba unitaria.
```

```practica
id: sa7-regresion
pregunta: Alguien borra el descuento del cálculo. La prueba espera 85000 pero recibe 100000. ¿Qué pasa?
opciones:
- La prueba pasa porque el programa no se cayó
- [x] Falla y señala la regresión antes de llegar a producción
- La prueba se corrige sola
pista: Compara lo esperado con lo recibido.
paso: assert.equal compara 100000 con 85000 y no coinciden.
paso: El proceso termina con código distinto de 0 y el CI detiene el despliegue.
```

## Qué sigue

En el [Módulo 8](/curso/stack-aurora/8) empaquetas el servicio en un contenedor para que corra igual en cualquier máquina.
