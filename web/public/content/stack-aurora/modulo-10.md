# Módulo 10: Frontend con React

**Sigues con:** [Módulo 11: Móvil con Flutter](/curso/stack-aurora/11).

Toca la cara web de Aurora. **React** construye la interfaz a partir de componentes: funciones que reciben datos y devuelven lo que debe verse.

Para ver el resultado sin navegador, aquí se convierte a HTML en la terminal. Para aprender React con navegador, eventos y formularios, sigue el [curso de React](/curso/react/0).

**Necesitas:** el [Módulo 1](/curso/stack-aurora/1).

**Al terminar este módulo podrás:**
- Escribir componentes que dependen de sus datos.
- Manejar estado compartido con Redux Toolkit.
- Mostrar datos de una API, incluidos la carga, el vacío y el error.

## Punto de partida

```bash
mkdir -p ~/labs/stack-aurora/aurora/m10 && cd ~/labs/stack-aurora/aurora/m10
```

Cada capítulo es un proyecto pequeño y completo. Crea los archivos con su contenido. Las versiones van fijadas para que veas lo mismo que aquí.

`aurora/package.json`

```json
{
  "name": "aurora-m10",
  "private": true,
  "type": "module",
  "dependencies": {
    "react": "19.3.1",
    "react-dom": "19.3.1",
    "@reduxjs/toolkit": "2.17.0",
    "express": "5.3.0"
  },
  "devDependencies": {
    "typescript": "5.9.3",
    "tsx": "4.23.16",
    "@types/node": "22.20.5",
    "@types/react": "19.3.4",
    "@types/react-dom": "19.3.0",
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
    ],
    "jsx": "react-jsx"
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
@reduxjs/toolkit@2.17.0
@types/express@5.0.6
@types/node@22.20.5
@types/react-dom@19.3.0
@types/react@19.3.4
express@5.3.0
react-dom@19.3.1
react@19.3.1
tsx@4.23.16
typescript@5.9.3
```

## Aprende construyendo

### Tema 1: Componentes · Experto · 45 min

#### Explicación

Un **componente** es una función que devuelve **JSX**, una escritura parecida a HTML dentro de TypeScript. Las **props** son sus datos de entrada.

Las llaves `{}` insertan valores, y con una condición se decide qué mostrar. Si cambian las props, cambia lo que se pinta: no se toca el documento a mano.

React escapa el texto insertado, así que un nombre con etiquetas se muestra como texto y no se ejecuta.

#### Ejemplos

```animacion
sav10-componentes
```

`aurora/src/Tarjeta.tsx`

```tsx
export type Pedido = { id: number; cliente: string; total: number; estado: 'nuevo' | 'pagado' };

export function Tarjeta({ pedido }: { pedido: Pedido }) {
  return (
    <article>
      <h2>Pedido {pedido.id}</h2>
      <p>{pedido.cliente}: ${pedido.total.toLocaleString('es-CO')}</p>
      {pedido.estado === 'pagado' ? <strong>Pagado</strong> : <button>Pagar</button>}
    </article>
  );
}
```

`aurora/src/ver.tsx`

```tsx
import { renderToStaticMarkup } from 'react-dom/server';
import { Tarjeta } from './Tarjeta.tsx';

const html = (nodo: React.ReactElement) => renderToStaticMarkup(nodo).replaceAll('><', '>\n<');

console.log(html(<Tarjeta pedido={{ id: 1, cliente: 'Ana', total: 45000, estado: 'nuevo' }} />));
console.log(html(<Tarjeta pedido={{ id: 2, cliente: '<img src=x onerror=alert(1)>', total: 30000, estado: 'pagado' }} />));
```

```bash
npx tsx src/ver.tsx
```

```salida
<article>
<h2>Pedido 1</h2>
<p>Ana: $45.000</p>
<button>Pagar</button>
</article>
<article>
<h2>Pedido 2</h2>
<p>&lt;img src=x onerror=alert(1)&gt;: $30.000</p>
<strong>Pagado</strong>
</article>
```

#### Comprueba que funciona

El mismo componente produce dos resultados. El texto peligroso aparece con `&lt;` en lugar de `<`.

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Componentes», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 2: Estado con Redux Toolkit · Experto · 45 min

#### Explicación

Cuando varias pantallas comparten datos (el carrito), conviene guardarlos en un solo **store**. Nadie lo modifica directamente: se **despacha** una acción y un **reducer** calcula el estado siguiente.

Redux Toolkit deja escribir como si mutaras; por debajo, Immer crea una copia. Así React sabe qué cambió comparando referencias.

Un **selector** calcula datos derivados, como el total, sin guardarlos dos veces.

#### Ejemplos

```animacion
sav10-redux
```

`aurora/src/carrito.ts`

```ts
import { configureStore, createSlice, createSelector, type PayloadAction } from '@reduxjs/toolkit';

type Linea = { sku: string; precio: number; cantidad: number };

const carrito = createSlice({
  name: 'carrito',
  initialState: [] as Linea[],
  reducers: {
    agregar(lineas, { payload }: PayloadAction<Omit<Linea, 'cantidad'>>) {
      const existente = lineas.find((l) => l.sku === payload.sku);
      if (existente) existente.cantidad += 1; // Immer convierte esto en una copia
      else lineas.push({ ...payload, cantidad: 1 });
    },
    quitar(lineas, { payload }: PayloadAction<string>) {
      return lineas.filter((l) => l.sku !== payload);
    },
  },
});

export const { agregar, quitar } = carrito.actions;
export const crearStore = () => configureStore({ reducer: { carrito: carrito.reducer } });
type Estado = ReturnType<ReturnType<typeof crearStore>['getState']>;
export const totalCarrito = createSelector([(s: Estado) => s.carrito], (lineas) =>
  lineas.reduce((t, l) => t + l.precio * l.cantidad, 0),
);
```

`aurora/src/usar-carrito.ts`

```ts
import { agregar, quitar, crearStore, totalCarrito } from './carrito.ts';

const store = crearStore();
const ver = (accion: string) => {
  const s = store.getState();
  console.log(accion.padEnd(14), s.carrito.map((l) => `${l.sku}x${l.cantidad}`).join(' ') || '(vacío)', '| total', totalCarrito(s));
};

const antes = store.getState().carrito;
store.dispatch(agregar({ sku: 'TEC-01', precio: 45000 })); ver('agregar TEC');
store.dispatch(agregar({ sku: 'TEC-01', precio: 45000 })); ver('agregar TEC');
store.dispatch(agregar({ sku: 'MOU-02', precio: 30000 })); ver('agregar MOU');
store.dispatch(quitar('TEC-01')); ver('quitar TEC');
console.log('el estado anterior quedó intacto:', antes.length === 0);
```

```bash
npx tsx src/usar-carrito.ts
```

```salida
agregar TEC    TEC-01x1 | total 45000
agregar TEC    TEC-01x2 | total 90000
agregar MOU    TEC-01x2 MOU-02x1 | total 120000
quitar TEC     MOU-02x1 | total 30000
el estado anterior quedó intacto: true
```

#### Comprueba que funciona

El total pasa por 45000, 90000, 120000 y 30000, sin que ningún código lo guarde.

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Estado con Redux Toolkit», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 3: Consumir la API · Experto · 40 min

#### Explicación

Pedir datos tarda y puede fallar. La interfaz tiene cuatro situaciones: **cargando**, **error**, **vacío** y **con datos**. Olvidar una deja la pantalla en blanco.

Ojo: `fetch` no lanza error ante un `404`; hay que mirar `r.ok`.

En una lista, cada elemento lleva una `key` estable para que React sepa cuál es cuál. En el navegador, `cargar` se llama desde un efecto o desde RTK Query.

#### Ejemplos

```animacion
sav10-api
```

`aurora/src/Lista.tsx`

```tsx
import { Tarjeta, type Pedido } from './Tarjeta.tsx';

export type Estado = { tipo: 'cargando' } | { tipo: 'error'; mensaje: string } | { tipo: 'listo'; pedidos: Pedido[] };

export async function cargar(url: string): Promise<Estado> {
  try {
    const r = await fetch(url);
    if (!r.ok) return { tipo: 'error', mensaje: `el servidor respondió ${r.status}` };
    return { tipo: 'listo', pedidos: (await r.json()) as Pedido[] };
  } catch {
    return { tipo: 'error', mensaje: 'no hay conexión con el servidor' };
  }
}

export function Lista({ estado }: { estado: Estado }) {
  if (estado.tipo === 'cargando') return <p>Cargando…</p>;
  if (estado.tipo === 'error') return <p role="alert">{estado.mensaje}</p>;
  if (estado.pedidos.length === 0) return <p>No hay pedidos todavía.</p>;
  return (
    <ul>
      {estado.pedidos.map((p) => (
        <li key={p.id}><Tarjeta pedido={p} /></li>
      ))}
    </ul>
  );
}
```

`aurora/src/consumir.tsx`

```tsx
import express from 'express';
import { renderToStaticMarkup } from 'react-dom/server';
import { Lista, cargar, type Estado } from './Lista.tsx';

const app = express();
app.get('/pedidos', (_req, res) => void res.json([{ id: 1, cliente: 'Ana', total: 45000, estado: 'pagado' }]));
app.get('/vacio', (_req, res) => void res.json([]));
const servidor = app.listen(3000);

const mostrar = (e: Estado) => console.log(renderToStaticMarkup(<Lista estado={e} />));
mostrar({ tipo: 'cargando' });
for (const url of ['http://localhost:3000/pedidos', 'http://localhost:3000/vacio', 'http://localhost:3000/nada', 'http://localhost:3999/']) {
  mostrar(await cargar(url));
}
servidor.close();
```

```bash
npx tsx src/consumir.tsx
```

```salida
<p>Cargando…</p>
<ul><li><article><h2>Pedido 1</h2><p>Ana: $45.000</p><strong>Pagado</strong></article></li></ul>
<p>No hay pedidos todavía.</p>
<p role="alert">el servidor respondió 404</p>
<p role="alert">no hay conexión con el servidor</p>
```

```bash
npx tsc --noEmit && echo "tipos: sin errores"
```

```salida
tipos: sin errores
```

#### Comprueba que funciona

Cinco líneas, una por situación. Quita la comprobación de `r.ok` y repite: el `404` acabará anunciado como "no hay conexión", un mensaje falso.

**Rompe y comprueba · 2 min:** quita la comprobación de `r.ok` al consumir `/pedidos` y repite la prueba del `404`. El error HTTP terminará mostrándose como un fallo de red engañoso («no hay conexión»); vuelve a restaurar `if (!r.ok)` para distinguir ambos casos.

## Autoevaluación del capítulo

```practica
id: sa10-props
pregunta: En React, un componente recibe sus datos de entrada mediante...
texto: props
pista: De solo lectura, vienen del padre.
paso: El componente pinta según lo que recibe.
paso: Esos datos de entrada son las props.
```

```practica
id: sa10-redux
pregunta: En `usar-carrito.ts`, tras agregar `TEC-01` (45000) dos veces y `MOU-02` (30000) al carrito en Redux, el total es...
respuesta: 120000
tolerancia: 0
pista: Lo viste ejecutado en la salida de `npx tsx src/usar-carrito.ts`.
paso: El reducer suma el precio de cada producto agregado: 45000 + 45000 = 90000.
paso: Al agregar MOU-02 (30000), el total queda en 90000 + 30000 = 120000.
```

## Qué sigue

En el [Módulo 11](/curso/stack-aurora/11) la misma API se consume desde una aplicación móvil con Flutter.
