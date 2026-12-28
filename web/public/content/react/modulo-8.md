# Módulo 8: Datos del servidor con React Query

**Objetivo:** pedir, guardar en caché y actualizar datos del servidor sin escribir efectos a mano.

**Vienes de:** [Módulo 7: Context API y hooks propios](/curso/react/7).

**Sigues con:** [Módulo 9: Rendimiento, testing y proyecto](/curso/react/9).

## Punto de partida

```bash
mkdir -p ~/labs/react/aurora/m08 && cd ~/labs/react/aurora/m08
```

Cada capítulo es un proyecto pequeño y completo. Las versiones van fijadas para que veas lo mismo que aquí.

`m08/package.json`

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
    "@testing-library/user-event": "14.6.15"
  }
}
```

`m08/vite.config.js`

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Configura Vite con el plugin de React para compilar JSX en desarrollo y producción.
export default defineConfig({ plugins: [react()] });
```

`m08/tsconfig.json`

```json
{
  "compilerOptions": { "jsx": "react-jsx", "allowJs": true },
  "include": ["src", "probar"]
}
```

`m08/index.html`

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

`m08/src/main.jsx`

```jsx
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

// Monta App sobre #root como punto de arranque de la aplicación.
createRoot(document.getElementById('root')).render(<App />);
```

Los archivos de `probar/` montan tus componentes en un navegador simulado (**jsdom**) e imprimen lo que se ve. Así compruebas sin mirar a ojo. `tsx` los ejecuta con Node y `tsconfig.json` le dice cómo leer JSX.

`m08/probar/entorno.js`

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

### Tema 1: useQuery y sus estados · Integración · 40 min

#### Explicación

Los datos del servidor no son tuyos: cambian sin avisar. **TanStack Query** los guarda en una caché y sabe cuándo volver a pedirlos.

`useQuery` recibe una **clave** y una función que devuelve una promesa. Entrega `isPending`, `error` y `data`.

Dos componentes con la misma clave comparten una sola petición.

La función debe **lanzar** un error si la respuesta no es correcta; `fetch` no lo hace solo.

#### Ejemplos

```animacion
rx08-query
```

**Ejemplo 1 · Lista y resumen**

`m08/api.mjs`

```js
import { createServer } from 'node:http';

const pedidos = [{ id: 1, cliente: 'Ana' }, { id: 2, cliente: 'Luis' }];
let gets = 0;

createServer((req, res) => {
  const responder = (estado, cuerpo) => {
    res.writeHead(estado, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*',
                            'Access-Control-Allow-Headers': 'Content-Type' });
    res.end(JSON.stringify(cuerpo));
  };
  // Responde al preflight CORS para que el navegador permita POST con Content-Type JSON desde Vite.
  if (req.method === 'OPTIONS') return responder(204);
  // Expone el contador para comprobar que React Query deduplica consultas con la misma queryKey.
  if (req.url === '/contador') return responder(200, { gets });
  if (req.method === 'GET') { gets++; return responder(200, pedidos); }
  let texto = '';
  req.on('data', d => (texto += d));
  req.on('end', () => {
    const { cliente } = JSON.parse(texto);
    if (!cliente) return responder(400, { error: 'falta cliente' });
    pedidos.push({ id: pedidos.length + 1, cliente });
    responder(201, pedidos.at(-1));
  });
}).listen(4000);
```

`m08/src/datos.js`

```js
export const API = 'http://localhost:4000';

export async function pedir(ruta, opciones) {
  const r = await fetch(API + ruta, opciones);
  // fetch no rechaza en errores HTTP 4xx/5xx; lanzar aquí activa el estado de error de React Query.
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}
```

`m08/src/Pedidos.jsx`

```jsx
import { useQuery } from '@tanstack/react-query';
import { pedir } from './datos.js';

// Compartir queryKey hace que Lista y Resumen reutilicen caché y disparen una sola petición GET.
const usePedidos = () => useQuery({ queryKey: ['pedidos'], queryFn: () => pedir('/pedidos') });

export function Lista() {
  const { data, error, isPending } = usePedidos();
  if (isPending) return <p>Cargando…</p>;
  if (error) return <p role="alert">{error.message}</p>;
  return <ul>{data.map(p => <li key={p.id}>{p.cliente}</li>)}</ul>;
}

export function Resumen() {
  const { data } = usePedidos();
  // data-testid fija un selector estable para comprobar el conteo en la prueba.
  return <p data-testid="resumen">{data ? `${data.length} pedidos` : ''}</p>;
}
```

`m08/probar/consulta.jsx`

```jsx
import './entorno.js';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Lista, Resumen } from '../src/Pedidos.jsx';
import { pedir } from '../src/datos.js';

// QueryClient aislado en la prueba para medir las peticiones GET reales contra la API.
const cliente = new QueryClient();
const { container } = render(<QueryClientProvider client={cliente}><Lista /><Resumen /></QueryClientProvider>);
console.log('antes:', container.querySelector('p').textContent);
await screen.findByRole('list');
console.log('lista:', screen.getAllByRole('listitem').map(li => li.textContent).join(', '),
            '| resumen:', screen.getByTestId('resumen').textContent);
console.log('peticiones GET:', (await pedir('/contador')).gets);
process.exit(0);
```

```bash
node api.mjs > /dev/null 2>&1 &
API=$!
sleep 1
npx tsx probar/consulta.jsx
kill $API
```

```salida
antes: Cargando…
lista: Ana, Luis | resumen: 2 pedidos
peticiones GET: 1
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 2 min:** dale a `Resumen` otra clave, `['resumen']`. El contador de peticiones sube a 2.

**Si no ves eso:** el `QueryClient` se crea fuera de los componentes, una sola vez.

### Tema 2: Caché, revalidación y mutaciones · Experto · 50 min

#### Explicación

`staleTime` es cuánto tiempo un dato se considera fresco. Por defecto es `0`: se revalida al montar o al volver a la ventana, mostrando mientras lo guardado.

`useMutation` hace cambios (POST, PUT, DELETE). Al terminar bien, `invalidateQueries` marca la lista como vieja y React Query **la vuelve a pedir**.

Si la mutación falla, la lista no se toca y `error` explica por qué.

#### Ejemplos

```animacion
rx08-mutacion
```

**Ejemplo 1 · Crear un pedido**

`m08/src/Nuevo.jsx`

```jsx
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { pedir } from './datos.js';

export function Nuevo({ nombre }) {
  const cliente = useQueryClient();
  const crear = useMutation({
    mutationFn: () => pedir('/pedidos', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cliente: nombre }),
    }),
    // Invalida ['pedidos'] al tener éxito para marcar la caché como vieja y volver a pedir la lista.
    onSuccess: () => cliente.invalidateQueries({ queryKey: ['pedidos'] }),
  });
  return (
    <>
      {/* Deshabilita el botón durante la mutación para evitar envíos duplicados */}
      <button disabled={crear.isPending} onClick={() => crear.mutate()}>Crear {nombre}</button>
      {crear.error && <p role="alert">{crear.error.message}</p>}
    </>
  );
}
```

`m08/src/App.jsx`

```jsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Lista } from './Pedidos.jsx';
import { Nuevo } from './Nuevo.jsx';

// QueryClient se instancia fuera de App para que la caché no se reinicie en cada render.
const cliente = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={cliente}>
      <Lista />
      <Nuevo nombre="Eva" />
    </QueryClientProvider>
  );
}
```

`m08/probar/mutacion.jsx`

```jsx
import './entorno.js';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Lista } from '../src/Pedidos.jsx';
import { Nuevo } from '../src/Nuevo.jsx';

const cliente = new QueryClient();
render(<QueryClientProvider client={cliente}><Lista /><Nuevo nombre="Eva" /><Nuevo nombre="" /></QueryClientProvider>);
const usuario = userEvent.setup();
const nombres = () => screen.getAllByRole('listitem').map(li => li.textContent).join(', ');
await screen.findByRole('list');
console.log('al abrir:', nombres());
await usuario.click(screen.getByRole('button', { name: 'Crear Eva' }));
// waitFor espera la revalidación automática disparada por invalidateQueries tras el POST.
await waitFor(() => { if (!nombres().includes('Eva')) throw new Error('aún no'); });
console.log('tras crear:', nombres());
// El nombre vacío fuerza un 400 para comprobar que el error se expone con rol accesible alert.
await usuario.click(screen.getByRole('button', { name: 'Crear' }));
console.log('sin cliente:', (await screen.findByRole('alert')).textContent);
process.exit(0);
```

```bash
node api.mjs > /dev/null 2>&1 &
API=$!
sleep 1
npx tsx probar/mutacion.jsx
kill $API
npm run -s build > /dev/null && echo "compila"
```

```salida
al abrir: Ana, Luis
tras crear: Ana, Luis, Eva
sin cliente: HTTP 400
compila
```

#### Comprueba que funciona

1. Ejecuta el ejemplo. Para verlo en el navegador: `node api.mjs` en una terminal y `npm run dev` en otra.
2. **Rompe y comprueba · 2 min:** borra `onSuccess`. El pedido se crea en el servidor, pero la lista no cambia y la prueba termina con error.

**Si no ves eso:** si el puerto 4000 quedó ocupado, cierra el `node api.mjs` anterior.

### Tema 3: WebSocket en tiempo real · Experto · 45 min

#### Explicación

Con `fetch` el cliente **pregunta** y el servidor responde. Un **WebSocket** deja una conexión abierta por la que el servidor **envía cuando quiera**: precios, chat, avisos. En React la conexión se abre dentro de un efecto y se **cierra en su limpieza**; si no, cada montaje deja una conexión viva.

En producción hay que prever la reconexión (las redes se caen) y autenticar la conexión. Si solo el servidor envía, *Server-Sent Events* es una opción más simple.

#### Ejemplos

```animacion
rx-websocket
```

**Preparación** (carpeta propia, no toca tus capítulos)

```bash
mkdir -p ~/labs/react/aurora/extra/websocket/src && cd ~/labs/react/aurora/extra/websocket
npm init -y && npm pkg set type=module
npm i react@19.3.1 react-dom@19.3.1
npm i -D vite@8.4.6 @vitejs/plugin-react@6.4.0 vitest@5.1.2 jsdom@31.3.0 @testing-library/react@16.3.3 @testing-library/dom@10.4.1
npm i -D ws@8.23.4
```

`vite.config.js`

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ plugins: [react()] });
```

`src/Precio.jsx`

```jsx
import { useEffect, useState } from 'react';

export function Precio({ url }) {
  const [precio, setPrecio] = useState(null);
  useEffect(() => {
    const canal = new WebSocket(url);
    canal.onmessage = (e) => setPrecio(JSON.parse(e.data).precio);
    return () => canal.close();   // al salir se cierra la conexión
  }, [url]);
  return <p>Precio: {precio ?? 'esperando'}</p>;
}
```

`src/precio.test.jsx`

```jsx
// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { test, expect } from 'vitest';
import { WebSocketServer, WebSocket as Cliente } from 'ws';
import { Precio } from './Precio';

test('recibe precios sin preguntar', async () => {
  globalThis.WebSocket = Cliente;
  const servidor = new WebSocketServer({ port: 3002 });
  servidor.on('connection', (c) => c.send(JSON.stringify({ precio: 1200 })));
  const vista = render(<Precio url="ws://localhost:3002" />);
  expect(await screen.findByText('Precio: 1200')).toBeTruthy();
  vista.unmount();
  servidor.close();
});
```

```bash
npx vitest run
```

```salida
Test Files  1 passed (1)
     Tests  1 passed (1)
```

#### Comprueba que funciona

1. La prueba levanta un servidor real en el puerto 3002, y el componente muestra «Precio: 1200».
2. **Rompe y comprueba · 3 min:** cambia `JSON.parse(e.data).precio` por `e.data.precio`: el mensaje llega como texto, no aparece el precio y la prueba falla.

**Si no ves eso:** revisa que el puerto 3002 esté libre.

## Autoevaluación del capítulo

```practica
id: rx8-invalidar
pregunta: Tras crear un pedido, ¿cómo haces que la lista se vuelva a pedir?
opciones:
- [x] invalidateQueries con la clave de la lista
- Recargar la página
- Cambiar staleTime a infinito
solucion: Marca la caché como vieja.
paso: La mutación cambió el servidor.
paso: Se invalida la consulta afectada.
```

```practica
id: rx8-clave
pregunta: Dos componentes usan la misma queryKey a la vez. ¿Cuántas peticiones salen?
texto: 1
paso: La caché se comparte por clave.
paso: Respuesta: 1.
```

## Qué sigue

En el [módulo 9](/curso/react/9) mides el rendimiento, escribes pruebas y armas la tienda completa.
