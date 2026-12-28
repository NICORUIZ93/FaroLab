# Módulo 0: Orientación e instalación

**Objetivo:** instalar lo necesario, ver tu primera pantalla en React y entender la idea central de la librería.

**Sigues con:** [Módulo 1: Componentes y JSX](/curso/react/1).

**Antes de empezar:** conviene manejar variables, funciones, objetos y arreglos de JavaScript.

## Punto de partida

**Instala Node.js desde cero** (versión 22 LTS o superior)

- **Windows:** descarga el instalador `.msi` desde la web de Node.js y usa PowerShell o WSL.
- **macOS:** `brew install node`, o el instalador `.pkg` de la web.
- **Linux:** instala `nvm` y ejecuta `nvm install 22`.

Comprueba con `node --version`. Si prefieres la plantilla oficial, `npm create vite@latest` crea un proyecto parecido; aquí lo escribes a mano para saber qué hace cada archivo.

```bash
mkdir -p ~/labs/react/aurora/m00 && cd ~/labs/react/aurora/m00
```

Cada capítulo es un proyecto pequeño y completo. Las versiones van fijadas para que veas lo mismo que aquí.

`m00/package.json`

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

`m00/vite.config.js`

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Activa el plugin oficial de React para transformar JSX y habilitar recarga rápida en desarrollo.
export default defineConfig({ plugins: [react()] });
```

`m00/tsconfig.json`

```json
{
  "compilerOptions": { "jsx": "react-jsx", "allowJs": true },
  "include": ["src", "probar"]
}
```

`m00/index.html`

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

`m00/src/main.jsx`

```jsx
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

// Crea la raíz de React sobre #root y delega el pintado inicial al componente App.
createRoot(document.getElementById('root')).render(<App />);
```

Los archivos de `probar/` montan tus componentes en un navegador simulado (**jsdom**) e imprimen lo que se ve. Así compruebas sin mirar a ojo. `tsx` los ejecuta con Node y `tsconfig.json` le dice cómo leer JSX.

`m00/probar/entorno.js`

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

### Tema 1: Tu primer proyecto · Fundamentos · 30 min

#### Explicación

**React** es una librería de JavaScript para construir interfaces con **componentes**: funciones que devuelven lo que se debe pintar.

**Vite** es la herramienta que sirve el proyecto mientras programas y lo empaqueta para publicarlo.

El camino es corto: `index.html` tiene un hueco `#root`, `main.jsx` monta React en él y `App.jsx` dice qué se ve.

#### Ejemplos

```animacion
rx00-arranque
```

**Ejemplo 1 · La primera pantalla**

`m00/src/App.jsx`

```jsx
// Exportación por defecto que espera main.jsx; describe la vista inicial sin manipular el DOM.
export default function App() {
  return <h1>Tienda Aurora</h1>;
}
```

`m00/probar/inicio.jsx`

```jsx
// Carga primero el entorno jsdom para que exista document antes de llamar a render.
import './entorno.js';
import { render } from '@testing-library/react';
import App from '../src/App.jsx';

const { container } = render(<App />);
console.log(container.innerHTML);
```

```bash
npx tsx probar/inicio.jsx
npm run -s build > /dev/null && echo "compila"
```

```salida
<h1>Tienda Aurora</h1>
compila
```

#### Comprueba que funciona

1. Ejecuta `npm run dev`, abre la dirección que muestra (suele ser `http://localhost:5173`) y verás el título. Se detiene con `Ctrl+C`.
2. **Rompe y comprueba · 2 min:** borra `</h1>` y vuelve a ejecutar la prueba. El error señala el archivo y la línea.

**Si no ves eso:** comprueba que estás en la carpeta del capítulo y que `npm install` terminó.

### Tema 2: La interfaz es una función de los datos · Fundamentos · 30 min

#### Explicación

En React no buscas un elemento para cambiarlo. Describes cómo se ve la pantalla **para unos datos**, y React hace los cambios en el DOM.

Mismos datos, misma pantalla. Otros datos, otra pantalla.

React cubre la interfaz. Las rutas, el estado compartido y la caché del servidor son librerías aparte que verás en este curso.

#### Ejemplos

```animacion
rx00-datos
```

**Ejemplo 1 · Una vista, dos datos**

`m00/src/Carrito.jsx`

```jsx
// La vista se deriva directamente de la prop cantidad: al cambiar el dato, React actualiza el párrafo.
export function Carrito({ cantidad }) {
  return <p>Carrito: {cantidad} productos</p>;
}
```

`m00/probar/datos.jsx`

```jsx
import './entorno.js';
import { render } from '@testing-library/react';
import { Carrito } from '../src/Carrito.jsx';

const { container, rerender } = render(<Carrito cantidad={0} />);
console.log(container.innerHTML);
// rerender actualiza el mismo montaje con props nuevas para comprobar que React recalcula la vista.
rerender(<Carrito cantidad={3} />);
console.log(container.innerHTML);
```

```bash
npx tsx probar/datos.jsx
```

```salida
<p>Carrito: 0 productos</p>
<p>Carrito: 3 productos</p>
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: hay dos líneas distintas y un solo componente.
2. Explica quién cambió el DOM: React, al recibir datos nuevos.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «La interfaz es una función de los datos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** el nombre del componente va con mayúscula; `<carrito />` se trata como etiqueta HTML.

## Autoevaluación del capítulo

```practica
id: rx0-libreria
pregunta: ¿Qué incluye React por sí mismo?
opciones:
- [x] Componentes para construir la interfaz
- Un enrutador completo
- Una base de datos
solucion: Rutas y datos del servidor se añaden con otras librerías.
paso: React es una librería de interfaz.
paso: Lo demás se elige aparte.
```

```practica
id: rx0-funcion
pregunta: Si los datos cambian, ¿debes buscar el elemento del DOM y editarlo? Responde sí o no.
texto: no
paso: Describes la vista para los datos nuevos.
paso: Respuesta: no, React actualiza el DOM.
```

## Qué sigue

En el [módulo 1](/curso/react/1) escribes JSX y pasas datos a tus componentes.

**Para ir más allá:** [Aprende React](https://react.dev/learn) · [Guía de Vite](https://vite.dev/guide/)
