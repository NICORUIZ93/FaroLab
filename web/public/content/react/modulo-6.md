# Módulo 6: Enrutamiento y formularios

**Objetivo:** varias pantallas con su dirección propia, y formularios que validan antes de enviar.

**Vienes de:** [Módulo 5: Estado global con Redux Toolkit](/curso/react/5).

**Sigues con:** [Módulo 7: Context API y hooks propios](/curso/react/7).

## Punto de partida

```bash
mkdir -p ~/labs/react/aurora/m06 && cd ~/labs/react/aurora/m06
```

Cada capítulo es un proyecto pequeño y completo. Las versiones van fijadas para que veas lo mismo que aquí.

`m06/package.json`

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
    "react-router": "8.5.5"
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

`m06/vite.config.js`

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Activa soporte de JSX y recarga rápida de React en Vite.
export default defineConfig({ plugins: [react()] });
```

`m06/tsconfig.json`

```json
{
  "compilerOptions": { "jsx": "react-jsx", "allowJs": true },
  "include": ["src", "probar"]
}
```

`m06/index.html`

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

`m06/src/main.jsx`

```jsx
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

// Monta App en #root para que React controle la navegación y los formularios.
createRoot(document.getElementById('root')).render(<App />);
```

Los archivos de `probar/` montan tus componentes en un navegador simulado (**jsdom**) e imprimen lo que se ve. Así compruebas sin mirar a ojo. `tsx` los ejecuta con Node y `tsconfig.json` le dice cómo leer JSX.

`m06/probar/entorno.js`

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

### Tema 1: React Router · Integración · 40 min

#### Explicación

En una **SPA** la página no se recarga: el código cambia lo que se ve según la dirección.

`BrowserRouter` observa la URL, `Routes` elige la `Route` que coincide y `Link` navega sin recargar. `path="*"` recoge lo desconocido.

Al publicar, el servidor debe devolver `index.html` para cualquier ruta, o recargar `/productos` dará 404.

#### Ejemplos

```animacion
rx06-rutas
```

**Ejemplo 1 · Tres pantallas**

`m06/src/Rutas.jsx`

```jsx
import { Routes, Route, Link } from 'react-router';

const Inicio = () => <h1>Inicio</h1>;
const Productos = () => <h1>Catálogo</h1>;

// Link actualiza el historial sin recargar la página para conservar el estado de la SPA.
export function Rutas() {
  return (
    <>
      <nav><Link to="/">Inicio</Link> <Link to="/productos">Productos</Link></nav>
      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/productos" element={<Productos />} />
        {/* La ruta comodín captura URLs desconocidas y evita una pantalla en blanco */}
        <Route path="*" element={<h1>No existe</h1>} />
      </Routes>
    </>
  );
}
```

En las pruebas se usa `MemoryRouter`, que guarda la dirección en memoria.

`m06/probar/rutas.jsx`

```jsx
import './entorno.js';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { Rutas } from '../src/Rutas.jsx';

// MemoryRouter evita depender de window.location y permite probar cualquier URL inicial en jsdom.
const abrir = url => render(<MemoryRouter initialEntries={[url]}><Rutas /></MemoryRouter>);
const titulo = () => screen.getByRole('heading').textContent;

// cleanup limpia el DOM entre URLs para que getByRole('heading') evalúe solo la pantalla actual.
for (const url of ['/', '/productos', '/nada']) { abrir(url); console.log(url, '->', titulo()); cleanup(); }
abrir('/');
await userEvent.setup().click(screen.getByRole('link', { name: 'Productos' }));
console.log('clic en Productos ->', titulo());
```

```bash
npx tsx probar/rutas.jsx
```

```salida
/ -> Inicio
/productos -> Catálogo
/nada -> No existe
clic en Productos -> Catálogo
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Cambia `Link` por `<a href>` en el navegador: la página entera se recarga y se pierde el estado.

**Si no ves eso:** sin un router alrededor, `Link` lanza un error.

### Tema 2: Parámetros de ruta · Integración · 35 min

#### Explicación

`/productos/:id` declara un hueco. `useParams` entrega su valor, **siempre como texto**.

El usuario puede escribir cualquier cosa en la barra: si no hay nada con ese id, muestra un mensaje.

`useSearchParams` lee lo que va tras `?`, útil para filtros que deben poder compartirse.

#### Ejemplos

```animacion
rx06-params
```

**Ejemplo 1 · Detalle de un producto**

`m06/src/Detalle.jsx`

```jsx
import { useParams } from 'react-router';

const PRODUCTOS = { 42: 'Teclado', 43: 'Mouse' };

export function Detalle() {
  // useParams entrega siempre texto; el guard evita mostrar una vista rota si el id no existe.
  const { id } = useParams();
  const nombre = PRODUCTOS[id];
  if (!nombre) return <p>No existe el producto {id}</p>;
  return <p>{nombre} ({typeof id})</p>;
}
```

`m06/probar/detalle.jsx`

```jsx
import './entorno.js';
import { render, cleanup } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router';
import { Detalle } from '../src/Detalle.jsx';

for (const url of ['/productos/42', '/productos/99']) {
  const { container } = render(
    <MemoryRouter initialEntries={[url]}>
      {/* Route declara el patrón :id para que useParams extraiga el segmento dinámico */}
      <Routes><Route path="/productos/:id" element={<Detalle />} /></Routes>
    </MemoryRouter>);
  console.log(url, '->', container.textContent);
  cleanup();
}
```

```bash
npx tsx probar/detalle.jsx
```

```salida
/productos/42 -> Teclado (string)
/productos/99 -> No existe el producto 99
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Agrega el producto 44 y pruébalo.

**Si no ves eso:** el nombre tras `:` debe ser igual al que sacas de `useParams`.

### Tema 3: Formularios controlados · Experto · 45 min

#### Explicación

En un campo **controlado**, su `value` viene del estado y `onChange` lo actualiza. El estado manda.

Los errores se **calculan** a partir de los valores; no se guardan aparte.

Muéstralos tras el primer intento de envío y enlázalos con `aria-describedby` para lectores de pantalla.

La validación del navegador se puede saltar: el **servidor** valida siempre.

#### Ejemplos

```animacion
rx06-formulario
```

**Ejemplo 1 · Un pedido**

`m06/src/Pedido.jsx`

```jsx
import { useState } from 'react';

function validar({ nombre, unidades }) {
  const errores = {};
  if (!nombre.trim()) errores.nombre = 'Escribe tu nombre';
  if (!(Number(unidades) >= 1)) errores.unidades = 'Mínimo 1 unidad';
  return errores;
}

export function Pedido({ alEnviar }) {
  const [valores, setValores] = useState({ nombre: '', unidades: '0' });
  const [intentado, setIntentado] = useState(false);
  // Los errores se derivan de valores en cada render para no desincronizar dos estados.
  const errores = validar(valores);
  const campo = (nombre, etiqueta, tipo = 'text') => (
    <label>
      {etiqueta}
      <input type={tipo} value={valores[nombre]} aria-describedby={`error-${nombre}`}
             onChange={e => setValores(v => ({ ...v, [nombre]: e.target.value }))} />
      {/* Enlazado con aria-describedby para que el lector de pantalla anuncie el error tras intentar enviar */}
      <span id={`error-${nombre}`} className="error">{intentado && errores[nombre]}</span>
    </label>
  );
  function enviar(e) {
    e.preventDefault();
    setIntentado(true);
    if (Object.keys(errores).length === 0) alEnviar({ ...valores, unidades: Number(valores.unidades) });
  }
  return (
    <form onSubmit={enviar} noValidate>
      {campo('nombre', 'Nombre')}
      {campo('unidades', 'Unidades', 'number')}
      <button>Pedir</button>
    </form>
  );
}
```

`m06/src/App.jsx`

```jsx
import { BrowserRouter } from 'react-router';
import { Rutas } from './Rutas.jsx';
import { Pedido } from './Pedido.jsx';

// BrowserRouter debe envolver la UI que usa Route o Link para compartir el contexto de navegación.
export default function App() {
  return (
    <BrowserRouter>
      <Rutas />
      <Pedido alEnviar={pedido => console.log(pedido)} />
    </BrowserRouter>
  );
}
```

`m06/probar/formulario.jsx`

```jsx
import './entorno.js';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Pedido } from '../src/Pedido.jsx';

const { container } = render(<Pedido alEnviar={p => console.log('enviado:', JSON.stringify(p))} />);
const usuario = userEvent.setup();
// Simula primero un envío vacío para comprobar que los errores aparecen solo tras intentar enviar.
await usuario.click(screen.getByRole('button'));
console.log('vacío:', [...container.querySelectorAll('.error')].map(e => e.textContent).join(' | '));
await usuario.type(screen.getByRole('textbox'), 'Ana');
// type="number" tiene rol accesible spinbutton y se convierte a Number al entregar el pedido.
await usuario.clear(screen.getByRole('spinbutton'));
await usuario.type(screen.getByRole('spinbutton'), '3');
await usuario.click(screen.getByRole('button'));
```

```bash
npx tsx probar/formulario.jsx
npm run -s build > /dev/null && echo "compila"
```

```salida
vacío: Escribe tu nombre | Mínimo 1 unidad
enviado: {"nombre":"Ana","unidades":3}
compila
```

#### Comprueba que funciona

1. Ejecuta el ejemplo y luego `npm run dev`; el pedido sale en la consola del navegador.
2. **Rompe y comprueba · 2 min:** quita el `onChange`. Ya no se puede escribir en el campo.

**Si no ves eso:** un `input type="number"` entrega texto; por eso se usa `Number`.

## Autoevaluación del capítulo

```practica
id: rx6-param
pregunta: ¿De qué tipo es el id que devuelve useParams?
texto: string
paso: Viene de la URL.
paso: Todo en la URL es texto.
```

```practica
id: rx6-controlado
pregunta: ¿Qué es un campo controlado?
opciones:
- [x] Su valor viene del estado y onChange lo actualiza
- Uno que el navegador valida solo
- Uno de solo lectura
solucion: El estado es la fuente del valor.
paso: value sale del estado.
paso: onChange guarda cada tecla.
```

## Qué sigue

En el [módulo 7](/curso/react/7) compartes valores sin Redux y reutilizas lógica.
