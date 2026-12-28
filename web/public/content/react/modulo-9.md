# Módulo 9: Rendimiento, testing y proyecto

**Objetivo:** medir antes de optimizar, probar lo que ve el usuario y juntar el curso en una tienda comprobada.

**Vienes de:** [Módulo 8: Datos del servidor con React Query](/curso/react/8).

**Sigues con:** el final del curso. Este es su proyecto.

## Punto de partida

```bash
mkdir -p ~/labs/react/aurora/m09 && cd ~/labs/react/aurora/m09
```

Cada capítulo es un proyecto pequeño y completo. Las versiones van fijadas para que veas lo mismo que aquí.

`m09/package.json`

```json
{
  "name": "tienda-react",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build"
  },
  "dependencies": {
    "react": "19.3.1",
    "react-dom": "19.3.1",
    "@reduxjs/toolkit": "2.17.0",
    "react-redux": "9.3.3",
    "react-router": "8.5.5",
    "@tanstack/react-query": "5.108.10"
  },
  "devDependencies": {
    "vite": "8.4.6",
    "@vitejs/plugin-react": "6.4.0",
    "tsx": "4.23.16",
    "jsdom": "31.3.0",
    "global-jsdom": "31.0.0",
    "@testing-library/react": "16.3.3",
    "@testing-library/dom": "10.4.1",
    "@testing-library/user-event": "14.6.15",
    "vitest": "5.1.2"
  }
}
```

`m09/vite.config.js`

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Activa el plugin oficial de React para transformar JSX y soportar recarga rápida.
export default defineConfig({ plugins: [react()] });
```

`m09/tsconfig.json`

```json
{
  "compilerOptions": { "jsx": "react-jsx", "allowJs": true },
  "include": ["src", "probar"]
}
```

`m09/index.html`

```html
<!doctype html>
<html lang="es">
  <head><meta charset="UTF-8" /><title>Tienda Aurora</title></head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

`m09/src/main.jsx`

```jsx
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

// Crea la raíz de React sobre #root y renderiza la tienda completa.
createRoot(document.getElementById('root')).render(<App />);
```

Los archivos de `probar/` montan tus componentes en un navegador simulado (**jsdom**) e imprimen lo que se ve. Así compruebas sin mirar a ojo. `tsx` los ejecuta con Node y `tsconfig.json` le dice cómo leer JSX.

`m09/probar/entorno.js`

```js
import 'global-jsdom/register';          // crea window y document
// Testing Library busca sus ajustes en self: debe ser el mismo objeto global
Object.defineProperty(globalThis, 'self', { value: globalThis, configurable: true });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
```

```bash
npm install --no-fund --no-audit > /dev/null 2>&1 && echo "dependencias instaladas"
```

```salida
dependencias instaladas
```

## Aprende construyendo

### Tema 1: Rendimiento y re-renders · Experto · 45 min

#### Explicación

Cuando un componente cambia de estado, React vuelve a ejecutarlo **a él y a sus hijos**. Eso suele ser barato: no optimices sin medir (la pestaña *Profiler* de React DevTools).

`memo` salta el render de un hijo si sus props son **las mismas**. Una función o un objeto creado en el render es nuevo cada vez y lo anula.

`useCallback` conserva la función y `useMemo` el resultado de un cálculo caro.

React Compiler puede hacer esto por ti en proyectos que lo activen.

#### Ejemplos

```animacion
rx09-memo
```

**Ejemplo 1 · Contar renders**

`m09/src/Renders.jsx`

```jsx
import { memo, useCallback, useState } from 'react';

export const cuenta = { n: 0 };
function Fila() { cuenta.n++; return <li>fila</li>; }
const FilaMemo = memo(Fila);

export function Panel({ modo }) {
  const [clics, setClics] = useState(0);
  // Mantiene la referencia de la función entre renders para que memo pueda omitir el repintado.
  const estable = useCallback(() => {}, []);
  return (
    <>
      <button onClick={() => setClics(c => c + 1)}>{clics}</button>
      <ul>
        {modo === 'sin memo' && <Fila alElegir={estable} />}
        {/* Una función literal nueva en cada render cambia la prop y anula el efecto de memo */}
        {modo === 'memo con función nueva' && <FilaMemo alElegir={() => {}} />}
        {modo === 'memo + useCallback' && <FilaMemo alElegir={estable} />}
      </ul>
    </>
  );
}
```

`m09/probar/renders.jsx`

```jsx
import './entorno.js';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Panel, cuenta } from '../src/Renders.jsx';

const usuario = userEvent.setup();
// Reinicia el contador y desmonta cada modo con cleanup para comparar renders en igualdad de condiciones.
for (const modo of ['sin memo', 'memo con función nueva', 'memo + useCallback']) {
  cuenta.n = 0;
  render(<Panel modo={modo} />);
  for (let i = 0; i < 3; i++) await usuario.click(screen.getByRole('button'));
  console.log(`${modo}: ${cuenta.n} renders`);
  cleanup();
}
```

```bash
npx tsx probar/renders.jsx
```

```salida
sin memo: 4 renders
memo con función nueva: 4 renders
memo + useCallback: 1 renders
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: uno inicial más tres clics.
2. Explica por qué la función nueva anula a `memo`.

**Si no ves eso:** este contador es para aprender; en una aplicación usa el Profiler.

### Tema 2: Testing de componentes · Experto · 45 min

#### Explicación

**Vitest** ejecuta las pruebas y **Testing Library** maneja tus componentes como lo haría una persona: por rol, etiqueta y texto.

No pruebes el estado interno ni nombres de funciones. Si refactorizas y la pantalla hace lo mismo, la prueba debe seguir pasando.

Cada prueba es independiente: prepara, actúa y comprueba. Haz fallar una a propósito para saber que detecta errores.

#### Ejemplos

```animacion
rx09-pruebas
```

**Ejemplo 1 · Dos pruebas y una rotura**

`m09/vitest.config.js`

```js
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// globals: true hace que Testing Library limpie la pantalla entre pruebas
export default defineConfig({ plugins: [react()], test: { environment: 'jsdom', globals: true, include: ['pruebas/**/*.test.jsx'] } });
```

`m09/src/Contador.jsx`

```jsx
import { useState } from 'react';

export function Contador() {
  const [n, setN] = useState(0);
  return (
    <>
      {/* <output> expone el rol status para verificar el valor visible sin depender del estado interno */}
      <output>{n}</output>
      <button onClick={() => setN(n + 1)}>Sumar</button>
    </>
  );
}
```

`m09/pruebas/contador.test.jsx`

```jsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Contador } from '../src/Contador.jsx';

// Comprueba el contrato visible por rol y nombre accesible para sobrevivir a refactorizaciones internas.
test('empieza en cero', () => {
  render(<Contador />);
  expect(screen.getByRole('status').textContent).toBe('0');
});

test('suma uno por clic', async () => {
  render(<Contador />);
  await userEvent.setup().click(screen.getByRole('button', { name: 'Sumar' }));
  expect(screen.getByRole('status').textContent).toBe('1');
});
```

```bash
npx vitest run 2>&1 | grep -E 'Tests ' | sed 's/^ *//'
sed -i.bak 's/setN(n + 1)/setN(n + 2)/' src/Contador.jsx
npx vitest run 2>&1 | grep -E 'Tests |Expected|Received' | sed 's/^ *//'
mv src/Contador.jsx.bak src/Contador.jsx
```

```salida
Tests  2 passed (2)
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
Expected: "1"
Received: "2"
Tests  1 failed | 1 passed (2)
```

#### Comprueba que funciona

1. Ejecuta el bloque: primero pasan las dos, luego una falla y se restaura el archivo.
2. Escribe una tercera prueba para tres clics seguidos.

**Si no ves eso:** lanza `npx vitest run` sin filtros para leer el informe completo.

### Tema 3: Proyecto final · Experto · 75 min

#### Explicación

La tienda junta el curso: catálogo pedido al servidor (React Query), carrito global (Redux), dos pantallas (Router) y pedido enviado con una mutación.

Requisitos: se ve la carga y el error, el total se calcula, no se puede pedir un carrito vacío y el carrito se vacía solo si el servidor acepta.

Las pruebas simulan `fetch`, así no necesitan servidor y pueden forzar un fallo.

#### Ejemplos

```animacion
rx09-proyecto
```

**Paso 1 · Datos y carrito**

`m09/src/api.js`

```js
export async function pedir(ruta, opciones) {
  const r = await fetch(ruta, opciones);
  // Convierte respuestas HTTP de error en excepciones para activar la rama error de React Query.
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}
```

`m09/src/carrito.js`

```js
import { configureStore, createSlice } from '@reduxjs/toolkit';

const carrito = createSlice({
  name: 'carrito',
  initialState: [],
  reducers: {
    // createSlice usa Immer internamente: permite escribir cambios directos que producen una copia inmutable.
    agregado(estado, { payload }) {
      const linea = estado.find(i => i.id === payload.id);
      if (linea) linea.unidades += 1;
      else estado.push({ ...payload, unidades: 1 });
    },
    // Devuelve un arreglo nuevo vacío para reemplazar el estado sin mutar la referencia previa.
    vaciado: () => [],
  },
});
export const { agregado, vaciado } = carrito.actions;
export const crearStore = () => configureStore({ reducer: { carrito: carrito.reducer } });
```

**Paso 2 · Las dos pantallas**

`m09/src/Tienda.jsx`

```jsx
import { useMutation, useQuery } from '@tanstack/react-query';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Route, Routes } from 'react-router';
import { pedir } from './api.js';
import { agregado, vaciado } from './carrito.js';

function Catalogo() {
  const dispatch = useDispatch();
  const { data, error, isPending } = useQuery({ queryKey: ['productos'], queryFn: () => pedir('/productos.json') });
  if (isPending) return <p>Cargando…</p>;
  if (error) return <p role="alert">No se pudo cargar: {error.message}</p>;
  return (
    <ul>
      {data.map(p => (
        <li key={p.id}>{p.nombre} ${p.precio} <button onClick={() => dispatch(agregado(p))}>Agregar {p.nombre}</button></li>
      ))}
    </ul>
  );
}

function Carrito() {
  const items = useSelector(s => s.carrito);
  const dispatch = useDispatch();
  // Deriva el total del carrito para no desincronizar un valor duplicado en el store.
  const total = items.reduce((t, i) => t + i.precio * i.unidades, 0);
  const pedido = useMutation({
    mutationFn: () => pedir('/pedidos', { method: 'POST', body: JSON.stringify(items) }),
    // Solo vacía en onSuccess: si el servidor falla, el usuario conserva su carrito.
    onSuccess: () => dispatch(vaciado()),
  });
  return (
    <>
      <p data-testid="total">Total ${total}</p>
      <button disabled={items.length === 0 || pedido.isPending} onClick={() => pedido.mutate()}>Confirmar pedido</button>
      {pedido.isSuccess && <p role="status">Pedido recibido</p>}
      {pedido.error && <p role="alert">No se envió: {pedido.error.message}</p>}
    </>
  );
}

export function Tienda() {
  return (
    <>
      <nav><Link to="/">Catálogo</Link> <Link to="/carrito">Carrito</Link></nav>
      <Routes>
        <Route path="/" element={<Catalogo />} />
        <Route path="/carrito" element={<Carrito />} />
      </Routes>
    </>
  );
}
```

`m09/src/App.jsx`

```jsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router';
import { crearStore } from './carrito.js';
import { Tienda } from './Tienda.jsx';

// Se crean fuera de App para conservar el carrito y la caché de consultas entre renders.
const store = crearStore();
const consultas = new QueryClient();

export default function App() {
  return (
    <Provider store={store}>
      <QueryClientProvider client={consultas}>
        <BrowserRouter><Tienda /></BrowserRouter>
      </QueryClientProvider>
    </Provider>
  );
}
```

`public/productos.json` es el catálogo que sirve Vite. El envío a `/pedidos` necesita un backend: sin él, la pantalla muestra el error, que también es un requisito.

`m09/public/productos.json`

```json
[{ "id": "p1", "nombre": "Teclado", "precio": 30 }, { "id": "p2", "nombre": "Mouse", "precio": 20 }]
```

**Paso 3 · Pruebas de aceptación**

`m09/pruebas/tienda.test.jsx`

```jsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router';
import { crearStore } from '../src/carrito.js';
import { Tienda } from '../src/Tienda.jsx';

const PRODUCTOS = [{ id: 'p1', nombre: 'Teclado', precio: 30 }, { id: 'p2', nombre: 'Mouse', precio: 20 }];

function abrir(estadoPedido) {
  // Simular fetch permite probar éxito y error 500 sin depender de un backend real.
  globalThis.fetch = vi.fn(async ruta => ruta === '/pedidos'
    ? new Response('{}', { status: estadoPedido })
    : new Response(JSON.stringify(PRODUCTOS)));
  render(
    <Provider store={crearStore()}>
      {/* retry: false evita demoras por reintentos al verificar errores HTTP en la prueba */}
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter><Tienda /></MemoryRouter>
      </QueryClientProvider>
    </Provider>);
  return userEvent.setup();
}
const boton = nombre => screen.getByRole('button', { name: nombre });
const ir = (usuario, nombre) => usuario.click(screen.getByRole('link', { name: nombre }));

async function llenar(usuario) {
  await usuario.click(await screen.findByRole('button', { name: 'Agregar Teclado' }));
  await usuario.click(boton('Agregar Teclado'));
  await usuario.click(boton('Agregar Mouse'));
  await ir(usuario, 'Carrito');
}

test('compra: agrega, confirma y vacía el carrito', async () => {
  const usuario = abrir(201);
  await llenar(usuario);
  expect(screen.getByTestId('total').textContent).toBe('Total $80');
  await usuario.click(boton('Confirmar pedido'));
  await screen.findByRole('status');
  expect(screen.getByTestId('total').textContent).toBe('Total $0');
});

test('si el servidor falla, conserva el carrito', async () => {
  const usuario = abrir(500);
  await llenar(usuario);
  await usuario.click(boton('Confirmar pedido'));
  expect((await screen.findByRole('alert')).textContent).toBe('No se envió: HTTP 500');
  expect(screen.getByTestId('total').textContent).toBe('Total $80');
});

test('no deja pedir un carrito vacío', async () => {
  const usuario = abrir(201);
  await ir(usuario, 'Carrito');
  expect(boton('Confirmar pedido').disabled).toBe(true);
});
```

```bash
npx vitest run pruebas/tienda --reporter=verbose 2>&1 | grep -E '✓|✗|×|Tests ' | sed -E 's/ +[0-9]+ ?ms$//; s/^ *//'
npm run -s build > /dev/null && echo "compila"
```

```salida
✓ pruebas/tienda.test.jsx > compra: agrega, confirma y vacía el carrito
✓ pruebas/tienda.test.jsx > si el servidor falla, conserva el carrito
✓ pruebas/tienda.test.jsx > no deja pedir un carrito vacío
Tests  3 passed (3)
compila
```

#### Comprueba que funciona

1. Ejecuta el bloque: tres pruebas en verde y la compilación.
2. **Rompe y comprueba · 3 min:** mueve `dispatch(vaciado())` a `onSettled`. La prueba del servidor caído falla: el carrito se perdió.
3. Entrega tu versión con una mejora y su prueba: quitar una unidad o recordar el carrito con `localStorage`.

**Si no ves eso:** ejecuta `npx vitest run` sin filtros para leer el detalle.

## Autoevaluación del capítulo

```practica
id: rx9-memo
pregunta: ¿Sirve memo si en cada render pasas una función nueva como prop? Responde sí o no.
texto: no
paso: La prop cambia de referencia.
paso: Respuesta: no.
```

```practica
id: rx9-prueba
pregunta: ¿Qué debe comprobar una prueba de componente?
opciones:
- [x] Lo que el usuario ve y puede hacer
- El nombre de las variables internas
- El número de líneas
solucion: Así sobrevive a los cambios internos.
paso: El usuario no ve el estado interno.
paso: Ve texto, roles y botones.
```

## Qué sigue

Terminaste React. Mantén las pruebas en verde mientras amplías la tienda, y vuelve a [el inicio del curso](/curso/react/0) cuando necesites repasar.

**Para ir más allá:** [Aprende React](https://react.dev/learn) · [Vitest](https://vitest.dev/) · [Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
