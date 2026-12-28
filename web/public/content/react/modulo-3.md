# Módulo 3: Listas, condicionales y keys

**Objetivo:** pintar colecciones, mostrar u ocultar partes y evitar el error clásico de las **keys**.

**Vienes de:** [Módulo 2: Estado y eventos](/curso/react/2).

**Sigues con:** [Módulo 4: Efectos y datos de la API](/curso/react/4).

## Punto de partida

```bash
mkdir -p ~/labs/react/aurora/m03 && cd ~/labs/react/aurora/m03
```

Cada capítulo es un proyecto pequeño y completo. Las versiones van fijadas para que veas lo mismo que aquí.

`m03/package.json`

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

`m03/vite.config.js`

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Configura Vite con el plugin de React para compilar JSX y recargar módulos sin perder estado.
export default defineConfig({ plugins: [react()] });
```

`m03/tsconfig.json`

```json
{
  "compilerOptions": { "jsx": "react-jsx", "allowJs": true },
  "include": ["src", "probar"]
}
```

`m03/index.html`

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

`m03/src/main.jsx`

```jsx
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

// Vincula el árbol de React al contenedor #root del HTML inicial.
createRoot(document.getElementById('root')).render(<App />);
```

Los archivos de `probar/` montan tus componentes en un navegador simulado (**jsdom**) e imprimen lo que se ve. Así compruebas sin mirar a ojo. `tsx` los ejecuta con Node y `tsconfig.json` le dice cómo leer JSX.

`m03/probar/entorno.js`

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

### Tema 1: Renderizado condicional · Aplicación · 30 min

#### Explicación

Dentro de JSX no cabe un `if`, pero sí expresiones: `condición ? a : b` elige entre dos y `condición && a` muestra o nada.

`false`, `null` y `undefined` no pintan. El número **`0` sí**: `{cantidad && <p/>}` deja un 0 suelto.

Para casos largos, usa `if` con `return` antes del JSX.

#### Ejemplos

```animacion
rx03-condicional
```

**Ejemplo 1 · Dos formas de escribir lo mismo**

`m03/src/Aviso.jsx`

```jsx
// Comparar cantidad > 0 produce un booleano; así se evita que React pinte el número 0 en pantalla.
export const Mal = ({ cantidad }) => <div>{cantidad && <b>hay productos</b>}</div>;
export const Bien = ({ cantidad }) => <div>{cantidad > 0 && <b>hay productos</b>}</div>;

// El retorno temprano con if simplifica el caso vacío antes de elegir singular o plural.
export function Estado({ cantidad }) {
  if (cantidad === 0) return <p>Carrito vacío</p>;
  return <p>{cantidad === 1 ? '1 producto' : `${cantidad} productos`}</p>;
}
```

`m03/probar/condicional.jsx`

```jsx
import './entorno.js';
import { render } from '@testing-library/react';
import { Mal, Bien, Estado } from '../src/Aviso.jsx';

// Cada render crea su propio contenedor para comparar el HTML real de cada patrón condicional.
const html = nodo => render(nodo).container.innerHTML;
console.log('mal:', html(<Mal cantidad={0} />));
console.log('bien:', html(<Bien cantidad={0} />));
for (const n of [0, 1, 4]) console.log(n, '->', html(<Estado cantidad={n} />));
```

```bash
npx tsx probar/condicional.jsx
```

```salida
mal: <div>0</div>
bien: <div></div>
0 -> <p>Carrito vacío</p>
1 -> <p>1 producto</p>
4 -> <p>4 productos</p>
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Añade el caso de más de 10 productos con otro `if`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Renderizado condicional», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** cada llamada a `render` crea un contenedor nuevo.

### Tema 2: Listas con map · Aplicación · 35 min

#### Explicación

Una lista se pinta convirtiendo datos en elementos con `map`. No se usa `for` dentro del JSX.

Cada elemento necesita una prop **`key`**: un identificador **único entre hermanos** y **estable** en el tiempo, normalmente el `id` de la base de datos.

Lo que se puede calcular a partir del estado, como un filtro o un total, **no** se guarda en otro estado: se calcula al pintar.

#### Ejemplos

```animacion
rx03-lista
```

**Ejemplo 1 · Catálogo con filtro**

`m03/src/Catalogo.jsx`

```jsx
const PRODUCTOS = [
  { id: 'p1', nombre: 'Teclado', precio: 30 },
  { id: 'p2', nombre: 'Mouse', precio: 30 },
  { id: 'p3', nombre: 'Monitor', precio: 100 },
];

export function Catalogo({ filtro = '' }) {
  const visibles = PRODUCTOS.filter(p => p.nombre.toLowerCase().includes(filtro));   // calculado, no es estado
  if (visibles.length === 0) return <p>Sin resultados</p>;
  return (
    <>
      <ul>{visibles.map(p => <li key={p.id}>{p.nombre}</li>)}</ul>
      <p>total {visibles.reduce((s, p) => s + p.precio, 0)}</p>
    </>
  );
}
```

`m03/src/App.jsx`

```jsx
import { Catalogo } from './Catalogo.jsx';

// Punto de entrada para npm run dev: renderiza Catalogo con su filtro por defecto.
export default function App() {
  return <Catalogo />;
}
```

`m03/probar/lista.jsx`

```jsx
import './entorno.js';
import { render } from '@testing-library/react';
import { Catalogo } from '../src/Catalogo.jsx';

// Prueba vacío, coincidencia parcial y sin resultados para verificar el filtrado derivado sin estado extra.
for (const filtro of ['', 'mo', 'xyz']) {
  const { container } = render(<Catalogo filtro={filtro} />);
  const nombres = [...container.querySelectorAll('li')].map(li => li.textContent).join(', ');
  const texto = container.querySelector('p').textContent;
  console.log(`${filtro ? `filtro "${filtro}": ` : ''}${nombres ? `${nombres} | ` : ''}${texto}`);
}
```

```bash
npx tsx probar/lista.jsx
```

```salida
Teclado, Mouse, Monitor | total 160
filtro "mo": Mouse, Monitor | total 130
filtro "xyz": Sin resultados
```

#### Comprueba que funciona

1. Ejecuta el ejemplo y abre `npm run dev`.
2. **Rompe y comprueba · 2 min:** quita `key={p.id}` y vuelve a probar: React avisa que cada hijo necesita una `key`.

**Si no ves eso:** el aviso sale en la consola del navegador o en la terminal, no en la pantalla.

### Tema 3: La importancia de key · Integración · 45 min

#### Explicación

React usa la `key` para saber **qué fila es cuál** entre un render y el siguiente. Con ella decide qué conservar, mover o borrar.

Si la key es el **índice**, al insertar al principio las posiciones se corren: React reutiliza la fila 0 para otro dato y lo que el usuario escribió queda en el producto equivocado.

El índice solo sirve para listas que nunca se reordenan, insertan ni borran.

Cambiar la key de un componente a propósito lo **reinicia** desde cero.

#### Ejemplos

```animacion
rx03-key
```

**Ejemplo 1 · Insertar al principio**

`m03/src/Notas.jsx`

```jsx
import { useState } from 'react';

// Permite alternar entre índice e id en key para observar cómo React asocia el input del DOM a cada fila.
export function Notas({ porIndice }) {
  const [items, setItems] = useState([{ id: 'p1', nombre: 'Teclado' }]);
  return (
    <>
      <button onClick={() => setItems(a => [{ id: 'p2', nombre: 'Mouse' }, ...a])}>Agregar arriba</button>
      {/* Con key={i}, insertar al principio desplaza los datos y deja el texto en el producto equivocado */}
      {items.map((p, i) => (
        <label key={porIndice ? i : p.id}>
          {p.nombre} <input aria-label={p.nombre} />
        </label>
      ))}
    </>
  );
}
```

`m03/probar/keys.jsx`

```jsx
import './entorno.js';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Notas } from '../src/Notas.jsx';

const usuario = userEvent.setup();
for (const porIndice of [true, false]) {
  render(<Notas porIndice={porIndice} />);
  await usuario.type(screen.getByLabelText('Teclado'), 'frágil');
  await usuario.click(screen.getByRole('button'));
  // Busca el input que conserva el texto escrito para demostrar qué fila reutilizó React.
  const conNota = screen.getAllByRole('textbox').find(i => i.value);
  console.log(`${porIndice ? 'con índice' : 'con id'}: ${conNota.parentElement.textContent.trim()} = "${conNota.value}"`);
  // Desmonta el árbol antes de la siguiente iteración para que las consultas no se mezclen.
  cleanup();
}
```

```bash
npx tsx probar/keys.jsx
```

```salida
con índice: Mouse = "frágil"
con id: Teclado = "frágil"
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: el mismo código, dos resultados.
2. Explica por qué `Math.random()` como key es peor: cambia en cada render y React recrea todas las filas.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «La importancia de key», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `aria-label` se actualiza, pero el texto escrito vive en el elemento que React conservó.

### Tema 4: Estilos con CSS Modules · Integración · 35 min

#### Explicación

En una hoja CSS normal todas las clases son **globales**: dos componentes que usen `.tarjeta` se pisan. Un **CSS Module** es un archivo `*.module.css` que importas como objeto: cada clase recibe un nombre único, así que el estilo queda encerrado en su componente.

Para estilos que dependen de los datos se arma la lista de clases en JavaScript. Las otras opciones habituales son el atributo `style` (valores calculados, como un ancho) y Tailwind (clases de utilidad).

#### Ejemplos

```animacion
rx-estilos
```

**Preparación** (carpeta propia, no toca tus capítulos)

```bash
mkdir -p ~/labs/react/aurora/extra/estilos/src && cd ~/labs/react/aurora/extra/estilos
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

`src/Tarjeta.module.css`

```css
.tarjeta { border: 1px solid #ccc; padding: 12px; }
.agotado { opacity: 0.5; }
```

`src/Etiqueta.jsx`

```jsx
import css from './Tarjeta.module.css';

export function Etiqueta({ nombre, stock }) {
  const clase = stock > 0 ? css.tarjeta : `${css.tarjeta} ${css.agotado}`;
  return <p className={clase}>{nombre}</p>;
}
```

`src/estilos.test.jsx`

```jsx
// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { test, expect } from 'vitest';
import { Etiqueta } from './Etiqueta';

test('marca el agotado', () => {
  const { container } = render(<Etiqueta nombre="Caja" stock={0} />);
  console.log(container.innerHTML);
  expect(container.innerHTML).toContain('agotado');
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

1. La prueba pasa e imprime el HTML: verás dos clases con un sufijo distinto en cada proyecto.
2. **Rompe y comprueba · 3 min:** en `Etiqueta.jsx` cambia `stock > 0` por `stock >= 0`: con stock 0 ya no se marca agotado y la prueba falla.

**Si no ves eso:** el archivo debe terminar en `.module.css`; con `.css` a secas `css.tarjeta` es `undefined`.

## Autoevaluación del capítulo

```practica
id: rx3-cero
pregunta: ¿Qué pinta {0 && <p>hola</p>}?
texto: 0
paso: && devuelve el primer valor falso.
paso: React sí pinta los números.
```

```practica
id: rx3-key
pregunta: Una lista permite borrar filas. ¿Qué usas como key?
opciones:
- [x] El id del dato
- El índice
- Un número aleatorio
solucion: Debe identificar el dato, no la posición.
paso: Borrar corre las posiciones.
paso: El id no cambia.
```

## Qué sigue

En el [módulo 4](/curso/react/4) los datos llegan de un servidor.
