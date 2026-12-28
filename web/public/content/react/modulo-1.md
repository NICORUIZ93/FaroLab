# Módulo 1: Componentes y JSX

**Objetivo:** escribir JSX sin sorpresas, pasar datos con **props** y armar pantallas juntando componentes.

**Vienes de:** [Módulo 0: Orientación e instalación](/curso/react/0).

**Sigues con:** [Módulo 2: Estado y eventos](/curso/react/2).

## Punto de partida

```bash
mkdir -p ~/labs/react/aurora/m01 && cd ~/labs/react/aurora/m01
```

Cada capítulo es un proyecto pequeño y completo. Las versiones van fijadas para que veas lo mismo que aquí.

`m01/package.json`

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

`m01/vite.config.js`

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Habilita la transformación de JSX y Fast Refresh al servir o empaquetar con Vite.
export default defineConfig({ plugins: [react()] });
```

`m01/tsconfig.json`

```json
{
  "compilerOptions": { "jsx": "react-jsx", "allowJs": true },
  "include": ["src", "probar"]
}
```

`m01/index.html`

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

`m01/src/main.jsx`

```jsx
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

// Monta la raíz de React en #root para que App controle todo lo que se dibuja en la página.
createRoot(document.getElementById('root')).render(<App />);
```

Los archivos de `probar/` montan tus componentes en un navegador simulado (**jsdom**) e imprimen lo que se ve. Así compruebas sin mirar a ojo. `tsx` los ejecuta con Node y `tsconfig.json` le dice cómo leer JSX.

`m01/probar/entorno.js`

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

### Tema 1: JSX y el primer componente · Fundamentos · 35 min

#### Explicación

**JSX** es marcado escrito dentro de JavaScript. Vite lo convierte en llamadas que describen elementos.

Reglas: un componente devuelve **un** elemento raíz (puede ser el fragmento `<>...</>`), las llaves `{}` meten una expresión, `class` se escribe `className` y toda etiqueta se cierra.

React **escapa** el texto que pones entre llaves: un `<script>` escrito por un usuario se muestra, no se ejecuta.

#### Ejemplos

```animacion
rx01-jsx
```

**Ejemplo 1 · Expresiones y escape**

`m01/src/Encabezado.jsx`

```jsx
export function Encabezado() {
  const precio = 30;
  const unidades = 3;
  const comentario = '<script>alert(1)</script>';   // llega de un usuario
  return (
    <>
      <h1 className="titulo">Aurora</h1>
      <p>Total: {precio * unidades}</p>
      <small>{comentario}</small>
    </>
  );
}
```

`m01/probar/jsx.jsx`

```jsx
// El entorno jsdom debe registrarse antes de render para simular el DOM en Node.
import './entorno.js';
import { render } from '@testing-library/react';
import { Encabezado } from '../src/Encabezado.jsx';

const { container } = render(<Encabezado />);
// Recorre cada nodo hermano del fragmento para comprobar el escape XSS del <script>.
for (const nodo of container.children) console.log(nodo.outerHTML);
```

```bash
npx tsx probar/jsx.jsx
```

```salida
<h1 class="titulo">Aurora</h1>
<p>Total: 90</p>
<small>&lt;script&gt;alert(1)&lt;/script&gt;</small>
```

![Captura real (Node 22 + tsx + Testing Library): renderizado JSX y escape automático de Encabezado.jsx](./figures/m01-tema1-terminal.png)

#### Comprueba que funciona

1. Ejecuta el ejemplo: `className` salió como `class`.
2. **Rompe y comprueba · 2 min:** quita `<>` y `</>`. Vite dice que hay elementos sin raíz común.

**Si no ves eso:** un comentario dentro de JSX se escribe `{/* así */}`.

### Tema 2: Props · Fundamentos · 35 min

#### Explicación

Las **props** son los datos que un componente recibe de quien lo usa. Llegan como un objeto y se suelen desestructurar.

Son de **solo lectura**: si un componente modificara lo que recibe, el dueño del dato no se enteraría.

Los textos van entre comillas; números, booleanos y objetos, entre llaves. Puedes dar un valor por defecto al desestructurar.

#### Ejemplos

```animacion
rx01-props
```

**Ejemplo 1 · Una tarjeta reutilizable**

`m01/src/TarjetaProducto.jsx`

```jsx
// Valor por defecto al desestructurar para que agotado sea opcional sin mutar props.
export function TarjetaProducto({ nombre, precio, agotado = false }) {
  return (
    <article>
      {/* && evita añadir texto cuando agotado es false, manteniendo la salida limpia */}
      {nombre} · ${precio}{agotado && ' · agotado'}
    </article>
  );
}
```

`m01/probar/props.jsx`

```jsx
import './entorno.js';
import { render } from '@testing-library/react';
import { TarjetaProducto } from '../src/TarjetaProducto.jsx';

// Pasar agotado sin valor equivale a true; el fragmento evita un contenedor HTML extra.
const { container } = render(
  <>
    <TarjetaProducto nombre="Teclado" precio={30} />
    <TarjetaProducto nombre="Monitor" precio={100} agotado />
  </>);
for (const nodo of container.children) console.log(nodo.textContent);
```

```bash
npx tsx probar/props.jsx
```

```salida
Teclado · $30
Monitor · $100 · agotado
```

#### Comprueba que funciona

1. Ejecuta el ejemplo. El primero no dice «agotado» porque vale `false` por defecto.
2. **Rompe y comprueba · 2 min:** escribe `precio="30"` y suma en el componente `{precio + 1}`: verás `301`, texto pegado.

**Si no ves eso:** `agotado` sin valor equivale a `agotado={true}`.

### Tema 3: Componer componentes · Aplicación · 40 min

#### Explicación

Una pantalla es un árbol de componentes. Cada uno hace una cosa.

La prop especial **`children`** contiene lo que escribes entre la etiqueta de apertura y la de cierre. Sirve para cajas genéricas como un panel.

Parte un componente cuando un trozo se repite o cuando ya cuesta leerlo.

#### Ejemplos

```animacion
rx01-componer
```

**Ejemplo 1 · Un panel con tarjetas**

`m01/src/Panel.jsx`

```jsx
// children permite reutilizar el contenedor con cualquier contenido sin acoplarlo a TarjetaProducto.
export function Panel({ titulo, children }) {
  return (
    <section>
      <h2>{titulo}</h2>
      {children}
    </section>
  );
}
```

`m01/src/App.jsx`

```jsx
import { Panel } from './Panel.jsx';
import { TarjetaProducto } from './TarjetaProducto.jsx';

// Compone la pantalla pasando las tarjetas como children para separar estructura y contenido.
export default function App() {
  return (
    <Panel titulo="Catálogo">
      <TarjetaProducto nombre="Teclado" precio={30} />
      <TarjetaProducto nombre="Monitor" precio={100} agotado />
    </Panel>
  );
}
```

`m01/probar/componer.jsx`

```jsx
// Inicializa jsdom y renderiza App para inspeccionar el árbol HTML resultante de la composición.
import './entorno.js';
import { render } from '@testing-library/react';
import App from '../src/App.jsx';

const { container } = render(<App />);
console.log(container.innerHTML.replaceAll('><', '>\n<'));
```

```bash
npx tsx probar/componer.jsx
npm run -s build > /dev/null && echo "compila"
```

```salida
<section>
<h2>Catálogo</h2>
<article>Teclado · $30</article>
<article>Monitor · $100 · agotado</article>
</section>
compila
```

#### Comprueba que funciona

1. Ejecuta el ejemplo y después `npm run dev` para verlo en el navegador.
2. Añade una tercera tarjeta sin tocar `Panel.jsx`.

**Si no ves eso:** si el panel sale vacío, falta `{children}`.

## Autoevaluación del capítulo

```practica
id: rx1-lectura
pregunta: ¿Puede un componente reasignar el valor de una prop para que cambie en el padre? Responde sí o no.
texto: no
paso: Las props son de solo lectura.
paso: Respuesta: no.
```

```practica
id: rx1-children
pregunta: ¿Qué prop contiene lo escrito entre la etiqueta de apertura y la de cierre?
texto: children
paso: React la rellena sola.
paso: Respuesta: children.
```

## Qué sigue

En el [módulo 2](/curso/react/2) la pantalla responde a los clics.
