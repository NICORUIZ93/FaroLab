# Módulo 2: Estado y eventos

**Objetivo:** que la pantalla **recuerde** cosas y cambie cuando el usuario actúa.

**Vienes de:** [Módulo 1: Componentes y JSX](/curso/react/1).

**Sigues con:** [Módulo 3: Listas, condicionales y keys](/curso/react/3).

## Punto de partida

```bash
mkdir -p ~/labs/react/aurora/m02 && cd ~/labs/react/aurora/m02
```

Cada capítulo es un proyecto pequeño y completo. Las versiones van fijadas para que veas lo mismo que aquí.

`m02/package.json`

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

`m02/vite.config.js`

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Registra el plugin de React para compilar JSX y conservar estado durante la recarga en caliente.
export default defineConfig({ plugins: [react()] });
```

`m02/tsconfig.json`

```json
{
  "compilerOptions": { "jsx": "react-jsx", "allowJs": true },
  "include": ["src", "probar"]
}
```

`m02/index.html`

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

`m02/src/main.jsx`

```jsx
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

// Crea el punto de montaje de React sobre #root y renderiza la aplicación raíz.
createRoot(document.getElementById('root')).render(<App />);
```

Los archivos de `probar/` montan tus componentes en un navegador simulado (**jsdom**) e imprimen lo que se ve. Así compruebas sin mirar a ojo. `tsx` los ejecuta con Node y `tsconfig.json` le dice cómo leer JSX.

`m02/probar/entorno.js`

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

### Tema 1: useState · Aplicación · 40 min

#### Explicación

Una variable normal se pierde cada vez que React vuelve a ejecutar el componente, y cambiarla no repinta nada.

`useState(inicial)` devuelve **el valor** y **una función para cambiarlo**. Al llamarla, React ejecuta de nuevo el componente con el valor nuevo.

Cada render ve una **foto** fija del estado. Si el nuevo valor depende del anterior, pasa una función: `setN(n => n + 1)`.

Los *hooks* (`use...`) se llaman arriba del componente, nunca dentro de un `if` o un bucle.

#### Ejemplos

```animacion
rx02-estado
```

**Ejemplo 1 · Un contador y la foto del estado**

`m02/src/Contador.jsx`

```jsx
import { useState } from 'react';

export function Contador() {
  const [n, setN] = useState(0);
  const conFoto = () => { setN(n + 1); setN(n + 1); setN(n + 1); };          // las tres ven el mismo n
  const conFuncion = () => { for (let i = 0; i < 3; i++) setN(v => v + 1); }; // cada una ve la anterior
  return (
    <>
      <output>{n}</output>
      <button onClick={() => setN(v => v + 1)}>Sumar</button>
      <button onClick={conFoto}>+3 con foto</button>
      <button onClick={conFuncion}>+3 con función</button>
    </>
  );
}
```

`m02/probar/contador.jsx`

```jsx
import './entorno.js';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Contador } from '../src/Contador.jsx';

render(<Contador />);
// userEvent simula interacciones reales del usuario en vez de eventos sintéticos aislados.
const usuario = userEvent.setup();
// <output> expone el rol accesible status, evitando acoplar la prueba a etiquetas internas.
const valor = () => screen.getByRole('status').textContent;
const pulsar = nombre => usuario.click(screen.getByRole('button', { name: nombre }));

console.log('inicio:', valor());
await pulsar('Sumar');
console.log('tras 1 clic:', valor());
await pulsar('+3 con foto');
console.log('+3 con foto:', valor());
await pulsar('+3 con función');
console.log('+3 con función:', valor());
```

```bash
npx tsx probar/contador.jsx
```

```salida
inicio: 0
tras 1 clic: 1
+3 con foto: 2
+3 con función: 5
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: `+3 con foto` solo sumó uno.
2. **Rompe y comprueba · 2 min:** cambia `useState(0)` por `let n = 0` y `setN` por `n++`. El número no se mueve.

**Si no ves eso:** `<output>` tiene el rol `status`, por eso la prueba lo encuentra así.

### Tema 2: Eventos · Aplicación · 35 min

#### Explicación

Los eventos se escriben en camelCase (`onClick`, `onChange`, `onSubmit`) y reciben **una función**, no el resultado de llamarla.

`onClick={borrar}` la guarda para el clic. `onClick={borrar()}` la ejecuta **al pintar**.

Un hijo avisa al padre llamando a una función que recibió como prop. Los datos bajan y los avisos suben.

#### Ejemplos

```animacion
rx02-eventos
```

**Ejemplo 1 · Un buscador que avisa**

`m02/src/Buscador.jsx`

```jsx
import { useState } from 'react';

function Caja({ alCambiar }) {
  return <input aria-label="Buscar" onChange={e => alCambiar(e.target.value)} />;
}

export function Buscador() {
  const [texto, setTexto] = useState('');
  const [envios, setEnvios] = useState(0);
  function enviar(evento) {
    evento.preventDefault();          // sin esto el navegador recarga la página
    setEnvios(e => e + 1);
  }
  return (
    <form onSubmit={enviar}>
      <Caja alCambiar={setTexto} />
      <p>buscando: {texto}</p>
      <p>envíos: {envios}</p>
    </form>
  );
}
```

`m02/probar/eventos.jsx`

```jsx
import './entorno.js';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Buscador } from '../src/Buscador.jsx';

const { container } = render(<Buscador />);
// Selecciona por etiqueta accesible y envía {Enter} para verificar que preventDefault evita recargar.
await userEvent.setup().type(screen.getByLabelText('Buscar'), 'tecla{Enter}');
for (const p of container.querySelectorAll('p')) console.log(p.textContent);
```

```bash
npx tsx probar/eventos.jsx
```

```salida
buscando: tecla
envíos: 1
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Explica qué haría el navegador sin `preventDefault`: recargar y perder el estado.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Eventos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `{Enter}` dentro del texto simula la tecla.

### Tema 3: Actualización inmutable · Integración · 40 min

#### Explicación

React compara el estado nuevo con el viejo por **referencia**. Si modificas el mismo arreglo y lo vuelves a pasar, cree que nada cambió.

Crea uno nuevo: `[...lista, nuevo]` para añadir, `filter` para quitar, `map` para cambiar un elemento, `{ ...objeto, campo }` para un objeto.

No uses `push`, `splice` ni asignes propiedades sobre el estado.

#### Ejemplos

```animacion
rx02-inmutable
```

**Ejemplo 1 · Carrito que muta frente a carrito que copia**

`m02/src/Carrito.jsx`

```jsx
import { useState } from 'react';

export function Carrito() {
  const [items, setItems] = useState([]);
  const mal = () => { items.push('Teclado'); setItems(items); };                 // mismo arreglo
  const agregar = nombre => setItems(actual => [...actual, nombre]);             // arreglo nuevo
  const quitar = nombre => setItems(actual => actual.filter(i => i !== nombre));
  return (
    <>
      <p>{items.length} productos</p>
      <ul>{items.map(i => <li key={i}>{i}</li>)}</ul>
      <button onClick={mal}>Mal</button>
      <button onClick={() => agregar('Mouse')}>Mouse</button>
      <button onClick={() => quitar('Mouse')}>Quitar mouse</button>
    </>
  );
}
```

`m02/src/App.jsx`

```jsx
import { Carrito } from './Carrito.jsx';

// Punto de entrada para Vite: aísla Carrito como vista principal del capítulo.
export default function App() {
  return <Carrito />;
}
```

`m02/probar/carrito.jsx`

```jsx
import './entorno.js';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../src/App.jsx';

const { container } = render(<App />);
const usuario = userEvent.setup();
const pulsar = nombre => usuario.click(screen.getByRole('button', { name: nombre }));
const cuenta = () => container.querySelector('p').textContent;

// Demuestra por qué mutar el mismo arreglo no dispara un nuevo render en React.
await pulsar('Mal');
console.log('con push:', cuenta());
// La copia crea otra referencia, repinta y revela el elemento fantasma acumulado.
await pulsar('Mouse');
console.log('con copia:', cuenta());
await pulsar('Quitar mouse');
console.log('sin Mouse:', [...container.querySelectorAll('li')].map(li => li.textContent).join(', '));
```

```bash
npx tsx probar/carrito.jsx
```

```salida
con push: 0 productos
con copia: 2 productos
sin Mouse: Teclado
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: tras «Mal» la pantalla dice 0, pero el arreglo ya tenía un elemento que aparece con la siguiente copia.
2. Escribe `renombrar(viejo, nuevo)` con `map`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Actualización inmutable», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** ese «elemento fantasma» es justo el error que causa mutar el estado.

### Tema 4: useReducer · Integración · 40 min

#### Explicación

`useReducer` es `useState` para estado con **varias formas de cambiar**. En vez de repartir la lógica por los botones, la juntas en una función **reductora**: recibe el estado actual y una **acción** (un objeto que dice qué pasó) y devuelve el estado nuevo, sin modificar el anterior.

Ventajas: la reductora es una función pura que se prueba sin pantalla, y el componente solo **despacha** intenciones. Es la misma idea que usa Redux.

#### Ejemplos

```animacion
rx-usereducer
```

**Preparación** (carpeta propia, no toca tus capítulos)

```bash
mkdir -p ~/labs/react/aurora/extra/usereducer/src && cd ~/labs/react/aurora/extra/usereducer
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

`src/carrito.js`

```js
export function carrito(estado, accion) {
  switch (accion.tipo) {
    case 'agregar':
      return { ...estado, [accion.id]: (estado[accion.id] ?? 0) + 1 };
    case 'quitar': {
      const { [accion.id]: _, ...resto } = estado;
      return resto;
    }
    case 'vaciar':
      return {};
    default:
      throw new Error('Acción desconocida: ' + accion.tipo);
  }
}
```

`src/Carrito.jsx`

```jsx
import { useReducer } from 'react';
import { carrito } from './carrito';

export function Carrito() {
  const [estado, despachar] = useReducer(carrito, {});
  const total = Object.values(estado).reduce((a, b) => a + b, 0);
  return (
    <>
      <p>Unidades: {total}</p>
      <button onClick={() => despachar({ tipo: 'agregar', id: 'caja' })}>Caja</button>
      <button onClick={() => despachar({ tipo: 'vaciar' })}>Vaciar</button>
    </>
  );
}
```

`src/carrito.test.jsx`

```jsx
// @vitest-environment jsdom
import { render, screen, fireEvent } from '@testing-library/react';
import { test, expect } from 'vitest';
import { Carrito } from './Carrito';

test('suma y vacía', () => {
  render(<Carrito />);
  fireEvent.click(screen.getByText('Caja'));
  fireEvent.click(screen.getByText('Caja'));
  expect(screen.getByText('Unidades: 2')).toBeTruthy();
  fireEvent.click(screen.getByText('Vaciar'));
  expect(screen.getByText('Unidades: 0')).toBeTruthy();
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

1. La prueba agrega dos cajas, lee «Unidades: 2», vacía y lee «Unidades: 0».
2. **Rompe y comprueba · 3 min:** en el caso `vaciar` devuelve `estado` en lugar de `{}`: el contador no baja y la prueba falla.

**Si no ves eso:** la reductora debe **devolver** un objeto nuevo; si mutas el anterior, React no repinta.

## Autoevaluación del capítulo

```practica
id: rx2-foto
pregunta: n vale 0 y en un clic llamas tres veces a setN(n + 1). ¿Cuánto queda?
texto: 1
paso: Las tres llamadas leen la misma foto, 0.
paso: Las tres piden 1.
```

```practica
id: rx2-inmutable
pregunta: ¿Cómo añades un elemento a un arreglo en el estado?
opciones:
- [x] setItems([...items, x])
- items.push(x)
- items[items.length] = x
solucion: React necesita un arreglo nuevo.
paso: Mutar conserva la referencia.
paso: Copiar crea otra.
```

## Qué sigue

En el [módulo 3](/curso/react/3) pintas listas completas y entiendes las keys.
