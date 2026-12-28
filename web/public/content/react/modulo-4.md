# Módulo 4: Efectos y datos de la API

**Objetivo:** sincronizar un componente con algo de fuera (título, temporizador, servidor) y manejar carga, error y respuestas tardías.

**Vienes de:** [Módulo 3: Listas, condicionales y keys](/curso/react/3).

**Sigues con:** [Módulo 5: Estado global con Redux Toolkit](/curso/react/5).

## Punto de partida

```bash
mkdir -p ~/labs/react/aurora/m04 && cd ~/labs/react/aurora/m04
```

Cada capítulo es un proyecto pequeño y completo. Las versiones van fijadas para que veas lo mismo que aquí.

`m04/package.json`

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
    "react-dom": "19.3.1"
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

`m04/vite.config.js`

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Permite a Vite transformar JSX y servir el proyecto con recarga rápida.
export default defineConfig({ plugins: [react()] });
```

`m04/tsconfig.json`

```json
{
  "compilerOptions": { "jsx": "react-jsx", "allowJs": true },
  "include": ["src", "probar"]
}
```

`m04/index.html`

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

`m04/src/main.jsx`

```jsx
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

// Arranca React en el nodo #root definido en index.html.
createRoot(document.getElementById('root')).render(<App />);
```

Los archivos de `probar/` montan tus componentes en un navegador simulado (**jsdom**) e imprimen lo que se ve. Así compruebas sin mirar a ojo. `tsx` los ejecuta con Node y `tsconfig.json` le dice cómo leer JSX.

`m04/probar/entorno.js`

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

### Tema 1: useEffect · Integración · 40 min

#### Explicación

Pintar debe ser **puro**: mismos datos, mismo resultado, sin tocar nada de fuera. Lo externo va en un **efecto**, que corre **después** de pintar.

El arreglo de dependencias dice cuándo repetirlo: `[x]` cuando cambie `x`, `[]` solo al montar. Sin arreglo, tras cada render.

La función que devuelve el efecto **limpia** antes de repetirlo y al desmontar: cancela temporizadores y suscripciones.

En desarrollo, `StrictMode` monta dos veces para delatar limpiezas olvidadas. No todo necesita un efecto: lo calculable se calcula y lo que provoca un clic va en el evento.

#### Ejemplos

```animacion
rx04-efecto
```

**Ejemplo 1 · El orden de los efectos**

`m04/src/Sala.jsx`

```jsx
import { useEffect } from 'react';

export function Sala({ sala }) {
  console.log('pintando', sala);
  // Sincroniza una conexión externa tras pintar y se repite solo cuando cambia sala.
  useEffect(() => {
    console.log('conectar', sala);
    // La limpieza cierra la sala previa antes de reconectar y al desmontar el componente.
    return () => console.log('desconectar', sala);
  }, [sala]);
  return <h2>{sala}</h2>;
}
```

`m04/probar/efecto.jsx`

```jsx
import './entorno.js';
import { render } from '@testing-library/react';
import { Sala } from '../src/Sala.jsx';

// rerender y unmount permiten comprobar el orden: primero pinta, luego limpia el efecto previo y conecta.
const { rerender, unmount } = render(<Sala sala="ventas" />);
console.log('--- cambia la sala');
rerender(<Sala sala="soporte" />);
console.log('--- se quita');
unmount();
```

```bash
npx tsx probar/efecto.jsx
```

```salida
pintando ventas
conectar ventas
--- cambia la sala
pintando soporte
desconectar ventas
conectar soporte
--- se quita
desconectar soporte
```

#### Comprueba que funciona

1. Ejecuta el ejemplo y sigue el orden.
2. **Rompe y comprueba · 2 min:** cambia `[sala]` por `[]`. Al cambiar de sala ya no se reconecta.

**Si no ves eso:** «pintando» aparece también al cambiar; el efecto corre después.

### Tema 2: Consumir la API con fetch · Integración · 40 min

#### Explicación

Un efecto no puede ser `async`, porque debe devolver la limpieza o nada. Se escribe la función dentro o se usa `.then`.

`fetch` **no falla** con un 404 o 500: hay que mirar `respuesta.ok`.

Si el `fetch` va en el cuerpo del componente, cada respuesta provoca un render, que vuelve a pedir: un bucle sin fin.

#### Ejemplos

```animacion
rx04-fetch
```

**Ejemplo 1 · Un servidor pequeño y una lista**

`api.mjs` hace de backend. La cabecera `Access-Control-Allow-Origin` permite que el navegador lo llame desde otro puerto (**CORS**).

`m04/api.mjs`

```js
import { createServer } from 'node:http';

const DATOS = { '/pedidos': [{ id: 1, cliente: 'Ana', total: 90 }, { id: 2, cliente: 'Luis', total: 40 }] };

createServer((req, res) => {
  const cuerpo = DATOS[req.url];
  const espera = req.url === '/lento' ? 300 : 20;       // para provocar respuestas fuera de orden
  setTimeout(() => {
    res.writeHead(req.url === '/roto' ? 500 : 200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify(cuerpo ?? [{ id: 9, cliente: req.url.slice(1), total: 0 }]));
  }, espera);
}).listen(4000);
```

`m04/src/Pedidos.jsx`

```jsx
import { useEffect, useState } from 'react';

export const API = 'http://localhost:4000';

export function Pedidos() {
  const [pedidos, setPedidos] = useState(null);
  // Dependencias [] para lanzar fetch una sola vez al montar y evitar un bucle en cada render.
  useEffect(() => {
    fetch(`${API}/pedidos`).then(r => r.json()).then(setPedidos);
  }, []);
  // null distingue «aún cargando» de una lista vacía devuelta por el servidor.
  if (!pedidos) return <p>Cargando…</p>;
  return <ul>{pedidos.map(p => <li key={p.id}>{p.cliente} {p.total}</li>)}</ul>;
}
```

`m04/src/App.jsx`

```jsx
// Punto de entrada para npm run dev: monta la lista de pedidos
import { Pedidos } from './Pedidos.jsx';

export default function App() {
  return <Pedidos />;
}
```

`m04/probar/pedidos.jsx`

```jsx
import './entorno.js';
import { render, screen } from '@testing-library/react';
import { Pedidos } from '../src/Pedidos.jsx';

const { container } = render(<Pedidos />);
console.log('antes:', container.textContent);
await screen.findByRole('list');                    // espera a que aparezca
console.log('después:', screen.getAllByRole('listitem').map(li => li.textContent).join(', '));
process.exit(0);
```

```bash
node api.mjs > /dev/null 2>&1 &
API=$!
sleep 1
npx tsx probar/pedidos.jsx
kill $API
```

```salida
antes: Cargando…
después: Ana 90, Luis 40
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Para verlo en el navegador, deja `node api.mjs` en una terminal y `npm run dev` en otra, con `App` devolviendo `<Pedidos />`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Consumir la API con fetch», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el puerto 4000 está ocupado, cambia el número en `api.mjs` y en `API`.

### Tema 3: Estados de carga y error · Experto · 50 min

#### Explicación

Una pantalla real tiene tres estados: **cargando**, **error** y **datos**. Falta uno y el usuario ve una página en blanco.

Las respuestas pueden llegar en otro orden. Si cambias de búsqueda y la anterior tarda más, **pisa** a la nueva.

`AbortController` cancela la petición vieja en la limpieza del efecto. Así gana siempre la última.

En proyectos reales una librería de datos (módulo 8) hace esto por ti.

#### Ejemplos

```animacion
rx04-carrera
```

**Ejemplo 1 · Tres estados y sin carreras**

`m04/src/Lista.jsx`

```jsx
import { useEffect, useState } from 'react';
import { API } from './Pedidos.jsx';

export function Lista({ ruta }) {
  const [estado, setEstado] = useState({ cargando: true });
  useEffect(() => {
    const control = new AbortController();
    setEstado({ cargando: true });
    fetch(`${API}/${ruta}`, { signal: control.signal })
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(datos => setEstado({ datos }))
      .catch(e => { if (e.name !== 'AbortError') setEstado({ error: e.message }); });
    return () => control.abort();                 // cancela la petición anterior
  }, [ruta]);

  if (estado.cargando) return <p>Cargando…</p>;
  if (estado.error) return <p role="alert">Error: {estado.error}</p>;
  return <p>{estado.datos[0].cliente}</p>;
}
```

`m04/probar/estados.jsx`

```jsx
import './entorno.js';
import { render, screen, cleanup } from '@testing-library/react';
import { act } from 'react';
import { Lista } from '../src/Lista.jsx';

// el AbortController de Node, para que su fetch lo entienda
globalThis.AbortController = (await import('node:util')).transferableAbortController().constructor;

render(<Lista ruta="roto" />);
console.log('roto:', (await screen.findByRole('alert')).textContent);
cleanup();

const { container, rerender } = render(<Lista ruta="lento" />);
rerender(<Lista ruta="rapido" />);
await act(() => new Promise(r => setTimeout(r, 600)));      // da tiempo a las dos
console.log('tras cambiar de lento a rapido:', container.textContent);
process.exit(0);
```

```bash
node api.mjs > /dev/null 2>&1 &
API=$!
sleep 1
npx tsx probar/estados.jsx
kill $API
```

```salida
roto: Error: HTTP 500
tras cambiar de lento a rapido: rapido
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 2 min:** borra `return () => control.abort();`. La segunda línea termina en `lento`: la respuesta vieja ganó.

**Si no ves eso:** la línea de `AbortController` en la prueba es por jsdom; en el navegador no hace falta.

### Tema 4: useRef · Experto · 35 min

#### Explicación

`useRef` guarda una caja `{ current }` que **sobrevive entre renders** y que, al cambiar, **no repinta**. Sirve para dos cosas: apuntar a un elemento real del DOM (para enfocarlo, medirlo o reproducir un vídeo) y recordar datos que no se ven, como el id de un temporizador.

Regla: si el dato debe verse en pantalla, es estado; si no, puede ser una referencia. No leas ni escribas `current` mientras se pinta: hazlo en efectos o manejadores.

#### Ejemplos

```animacion
rx-useref
```

**Preparación** (carpeta propia, no toca tus capítulos)

```bash
mkdir -p ~/labs/react/aurora/extra/useref/src && cd ~/labs/react/aurora/extra/useref
npm init -y && npm pkg set type=module
npm i react@19.3.1 react-dom@19.3.1
npm i -D vite@8.4.6 @vitejs/plugin-react@6.4.0 vitest@5.1.2 jsdom@31.3.0 @testing-library/react@16.3.3 @testing-library/dom@10.4.1
```

`vite.config.js`

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ plugins: [react()] });
```

`src/Buscador.jsx`

```jsx
import { useEffect, useRef, useState } from 'react';

export function Buscador() {
  const caja = useRef(null);      // apunta al <input> real
  const teclas = useRef(0);       // se conserva y no repinta
  const [texto, setTexto] = useState('');

  useEffect(() => caja.current.focus(), []);

  return (
    <>
      <input ref={caja} aria-label="buscar" value={texto}
        onChange={(e) => { teclas.current += 1; setTexto(e.target.value); }} />
      <button onClick={() => alert(teclas.current)}>Teclas</button>
    </>
  );
}
```

`src/buscador.test.jsx`

```jsx
// @vitest-environment jsdom
import { render, screen, fireEvent } from '@testing-library/react';
import { test, expect, vi } from 'vitest';
import { Buscador } from './Buscador';

test('toma el foco y cuenta', () => {
  window.alert = vi.fn();
  render(<Buscador />);
  const caja = screen.getByLabelText('buscar');
  expect(document.activeElement).toBe(caja);
  fireEvent.change(caja, { target: { value: 'ca' } });
  fireEvent.click(screen.getByText('Teclas'));
  expect(window.alert).toHaveBeenCalledWith(1);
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

1. La prueba confirma que el campo nace enfocado y que se contó un cambio.
2. **Rompe y comprueba · 3 min:** borra la línea del `useEffect`: el campo ya no toma el foco y la prueba falla.

**Si no ves eso:** el elemento debe tener `ref={caja}`; antes de montarse, `caja.current` es `null`.

## Autoevaluación del capítulo

```practica
id: rx4-deps
pregunta: ¿Cuándo corre un efecto con dependencias []?
opciones:
- [x] Solo al montar el componente
- En cada render
- Nunca
solucion: No hay ningún valor que pueda cambiar.
paso: Se ejecuta tras el primer render.
paso: No se repite por cambios.
```

```practica
id: rx4-ok
pregunta: ¿fetch lanza error por sí solo ante un 500? Responde sí o no.
texto: no
paso: Solo falla si no hay respuesta.
paso: Respuesta: no, revisa respuesta.ok.
```

## Qué sigue

En el [módulo 5](/curso/react/5) varios componentes comparten el mismo estado.
