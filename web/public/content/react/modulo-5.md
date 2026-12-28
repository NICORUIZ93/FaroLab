# Módulo 5: Estado global con Redux Toolkit

**Objetivo:** compartir estado entre componentes lejanos con **un solo almacén** y cambios que se pueden probar.

**Vienes de:** [Módulo 4: Efectos y datos de la API](/curso/react/4).

**Sigues con:** [Módulo 6: Enrutamiento y formularios](/curso/react/6).

## Punto de partida

```bash
mkdir -p ~/labs/react/aurora/m05 && cd ~/labs/react/aurora/m05
```

Cada capítulo es un proyecto pequeño y completo. Las versiones van fijadas para que veas lo mismo que aquí.

`m05/package.json`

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
    "react-redux": "9.3.3"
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

`m05/vite.config.js`

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Integra el plugin de React en Vite para procesar JSX durante desarrollo y compilación.
export default defineConfig({ plugins: [react()] });
```

`m05/tsconfig.json`

```json
{
  "compilerOptions": { "jsx": "react-jsx", "allowJs": true },
  "include": ["src", "probar"]
}
```

`m05/index.html`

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

`m05/src/main.jsx`

```jsx
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

// Inicializa la raíz de React sobre #root para renderizar la tienda.
createRoot(document.getElementById('root')).render(<App />);
```

Los archivos de `probar/` montan tus componentes en un navegador simulado (**jsdom**) e imprimen lo que se ve. Así compruebas sin mirar a ojo. `tsx` los ejecuta con Node y `tsconfig.json` le dice cómo leer JSX.

`m05/probar/entorno.js`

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

### Tema 1: El store y los slices · Integración · 40 min

#### Explicación

Cuando muchas partes lejanas usan el mismo dato, pasarlo por props nivel a nivel cansa. **Redux** lo guarda en un **store** central.

Un **slice** es un trozo del store: su nombre, su estado inicial y sus **reducers**, funciones que dicen cómo cambia.

`configureStore` junta los slices. Lo que usa un solo componente sigue siendo `useState`.

#### Ejemplos

```animacion
rx05-store
```

**Ejemplo 1 · El primer slice**

`m05/src/carrito.js`

```js
import { configureStore, createSlice } from '@reduxjs/toolkit';

const carrito = createSlice({
  name: 'carrito',
  initialState: { items: [] },
  reducers: {
    agregado(estado, accion) {
      const linea = estado.items.find(i => i.id === accion.payload.id);
      if (linea) linea.unidades += 1;                            // parece mutar: ver tema 2
      else estado.items.push({ ...accion.payload, unidades: 1 });
    },
    vaciado(estado) { estado.items = []; },
  },
});

export const { agregado, vaciado } = carrito.actions;
export const total = s => s.carrito.items.reduce((t, i) => t + i.precio * i.unidades, 0);   // selector
export const crearStore = () => configureStore({ reducer: { carrito: carrito.reducer } });
```

`m05/probar/store.jsx`

```jsx
import { crearStore } from '../src/carrito.js';

// Instancia el store sin montar UI para confirmar la forma inicial del slice carrito.
console.log('inicio:', JSON.stringify(crearStore().getState()));
```

```bash
npx tsx probar/store.jsx
```

```salida
inicio: {"carrito":{"items":[]}}
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Di qué datos de tu aplicación son globales y cuáles de un solo componente.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El store y los slices», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** la clave `carrito` del estado viene de `reducer: { carrito: ... }`.

### Tema 2: Acciones y reducers · Integración · 45 min

#### Explicación

No se cambia el store directamente: se **despacha una acción**, un objeto con `type` y `payload`. El reducer calcula el estado nuevo.

El estado sigue siendo inmutable. Dentro de `createSlice` puedes **escribir como si mutaras** porque la librería Immer crea una copia. Fuera del reducer, no.

Un **selector** lee o calcula desde el estado. El total no se guarda: se calcula.

#### Ejemplos

```animacion
rx05-acciones
```

**Ejemplo 1 · Probar el reducer sin pantalla**

`m05/probar/acciones.jsx`

```jsx
import { crearStore, agregado, vaciado, total } from '../src/carrito.js';

const teclado = { id: 'p1', nombre: 'Teclado', precio: 30 };
// Crea un store nuevo para probar reducers y selectores de forma aislada y determinista.
const store = crearStore();
console.log(agregado(teclado).type);
store.dispatch(agregado(teclado));
const antes = store.getState();
store.dispatch(agregado(teclado));
console.log('unidades:', store.getState().carrito.items[0].unidades, '| total:', total(store.getState()));
console.log('antes sigue con', antes.carrito.items[0].unidades, '| es otro objeto:', antes !== store.getState());
// Comprueba que Immer congela el estado fuera del reducer para impedir mutaciones accidentales.
try {
  antes.carrito.items.push(teclado);
} catch (e) {
  console.log('mutar fuera:', e.constructor.name);
}
store.dispatch(vaciado());
console.log('vaciado:', total(store.getState()));
```

```bash
npx tsx probar/acciones.jsx
```

```salida
carrito/agregado
unidades: 2 | total: 60
antes sigue con 1 | es otro objeto: true
mutar fuera: TypeError
vaciado: 0
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: mutar fuera del reducer lanza `TypeError`, porque el estado está congelado.
2. Añade una acción `quitado(id)` con `filter`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Acciones y reducers», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** cada prueba usa `crearStore()` para empezar limpia.

### Tema 3: Leer y despachar desde componentes · Integración · 45 min

#### Explicación

`<Provider store={store}>` pone el store al alcance de todo el árbol.

`useSelector` lee y **vuelve a pintar** solo cuando lo leído cambia. `useDispatch` entrega la función para despachar.

Dos componentes sin relación ven el mismo dato sin pasar props.

#### Ejemplos

```animacion
rx05-componentes
```

**Ejemplo 1 · Botón y resumen separados**

`m05/src/App.jsx`

```jsx
import { Provider, useDispatch, useSelector } from 'react-redux';
import { agregado, vaciado, total, crearStore } from './carrito.js';

// El store vive fuera de App para conservar el estado entre renders en lugar de recrearlo.
const store = crearStore();

function Producto() {
  const dispatch = useDispatch();
  return <button onClick={() => dispatch(agregado({ id: 'p1', nombre: 'Teclado', precio: 30 }))}>Agregar teclado</button>;
}

function Resumen() {
  const valor = useSelector(total);
  const dispatch = useDispatch();
  return <><p>Total ${valor}</p><button onClick={() => dispatch(vaciado())}>Vaciar</button></>;
}

// Provider expone el store a todo el árbol para que Producto y Resumen se comuniquen sin props.
export default function App() {
  return <Provider store={store}><Producto /><Resumen /></Provider>;
}
```

`m05/probar/tienda.jsx`

```jsx
import './entorno.js';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../src/App.jsx';

// Verifica el flujo completo desde el DOM: agregar en Producto debe actualizar Resumen vía store.
const { container } = render(<App />);
const usuario = userEvent.setup();
const resumen = () => container.querySelector('p').textContent;
const boton = nombre => screen.getByRole('button', { name: nombre });

console.log('antes:', resumen());
await usuario.click(boton('Agregar teclado'));
await usuario.click(boton('Agregar teclado'));
console.log('tras 2 clics:', resumen());
await usuario.click(boton('Vaciar'));
console.log('tras vaciar:', resumen());
```

```bash
npx tsx probar/tienda.jsx
npm run -s build > /dev/null && echo "compila"
```

```salida
antes: Total $0
tras 2 clics: Total $60
tras vaciar: Total $0
compila
```

#### Comprueba que funciona

1. Ejecuta el ejemplo y después `npm run dev`.
2. **Rompe y comprueba · 2 min:** quita el `Provider`. El error dice que falta el contexto de react-redux.

**Si no ves eso:** el store se crea fuera de `App` para que no se reinicie en cada render.

## Autoevaluación del capítulo

```practica
id: rx5-mutar
pregunta: ¿Dónde puedes escribir estado.items.push(x) con Redux Toolkit?
opciones:
- [x] Solo dentro de un reducer de createSlice
- En cualquier componente
- En un selector
solucion: Ahí Immer crea la copia.
paso: Immer envuelve los reducers.
paso: Fuera el estado está congelado.
```

```practica
id: rx5-total
pregunta: ¿Conviene guardar en el store el total del carrito? Responde sí o no.
texto: no
paso: Se puede calcular con un selector.
paso: Respuesta: no, se desincronizaría.
```

## Qué sigue

En el [módulo 6](/curso/react/6) la tienda tiene varias pantallas.
