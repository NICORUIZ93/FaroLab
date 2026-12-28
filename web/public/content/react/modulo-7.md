# Módulo 7: Context API y hooks propios

**Objetivo:** compartir un valor con todo un subárbol sin pasarlo por props, y sacar lógica repetida a hooks tuyos.

**Vienes de:** [Módulo 6: Enrutamiento y formularios](/curso/react/6).

**Sigues con:** [Módulo 8: Datos del servidor con React Query](/curso/react/8).

## Punto de partida

```bash
mkdir -p ~/labs/react/aurora/m07 && cd ~/labs/react/aurora/m07
```

Cada capítulo es un proyecto pequeño y completo. Las versiones van fijadas para que veas lo mismo que aquí.

`m07/package.json`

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

`m07/vite.config.js`

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Habilita la compilación de JSX y Fast Refresh en Vite.
export default defineConfig({ plugins: [react()] });
```

`m07/tsconfig.json`

```json
{
  "compilerOptions": { "jsx": "react-jsx", "allowJs": true },
  "include": ["src", "probar"]
}
```

`m07/index.html`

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

`m07/src/main.jsx`

```jsx
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

// Conecta el árbol principal de React al elemento #root.
createRoot(document.getElementById('root')).render(<App />);
```

Los archivos de `probar/` montan tus componentes en un navegador simulado (**jsdom**) e imprimen lo que se ve. Así compruebas sin mirar a ojo. `tsx` los ejecuta con Node y `tsconfig.json` le dice cómo leer JSX.

`m07/probar/entorno.js`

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

### Tema 1: Context API · Integración · 40 min

#### Explicación

**Context** hace que un valor esté disponible para todos los descendientes de un **proveedor**, sin pasar props por cada nivel.

Se crea con `createContext`, se publica con `<MiContexto value={...}>` y se lee con `useContext`.

Todos los que leen el contexto se repintan cuando cambia el valor. Úsalo para cosas que cambian poco: tema, usuario, idioma. Para estado complejo y muy activo, Redux.

#### Ejemplos

```animacion
rx07-context
```

**Ejemplo 1 · Tema claro y oscuro**

`m07/src/Tema.jsx`

```jsx
import { createContext, useContext, useState } from 'react';

const TemaContext = createContext(null);

export function TemaProvider({ children }) {
  const [tema, setTema] = useState('claro');
  const alternar = () => setTema(t => (t === 'claro' ? 'oscuro' : 'claro'));
  return <TemaContext value={{ tema, alternar }}>{children}</TemaContext>;
}

export function useTema() {
  const valor = useContext(TemaContext);
  if (!valor) throw new Error('useTema necesita un TemaProvider');
  return valor;
}

function Boton() {
  const { tema, alternar } = useTema();
  return <button onClick={alternar}>{tema}</button>;
}
export const Barra = () => <nav><Boton /></nav>;      // no recibe ni pasa el tema
```

`m07/src/App.jsx`

```jsx
// Punto de entrada para npm run dev: envuelve la barra con el proveedor de tema
import { TemaProvider, Barra } from './Tema.jsx';

export default function App() {
  return (
    <TemaProvider>
      <Barra />
    </TemaProvider>
  );
}
```

`m07/probar/tema.jsx`

```jsx
import './entorno.js';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TemaProvider, Barra } from '../src/Tema.jsx';

render(<TemaProvider><Barra /></TemaProvider>);
const boton = screen.getByRole('button');
console.log('inicial:', boton.textContent);
await userEvent.setup().click(boton);
console.log('tras el clic:', boton.textContent);

console.error = () => {};                       // React también registra el error
try {
  render(<Barra />);
} catch (e) {
  console.log('sin proveedor:', e.message);
}
```

```bash
npx tsx probar/tema.jsx
```

```salida
inicial: claro
tras el clic: oscuro
sin proveedor: useTema necesita un TemaProvider
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 2 min:** quita el `if` de `useTema`. El error sin proveedor pasa a ser un confuso fallo al desestructurar `null`.

**Si no ves eso:** desde React 19 el contexto se usa como etiqueta, sin `.Provider`.

### Tema 2: Hooks propios · Experto · 40 min

#### Explicación

Un **hook propio** es una función cuyo nombre empieza por `use` y que llama a otros hooks. Sirve para reutilizar **lógica con estado**, no marcado.

Cada componente que lo usa tiene **su propio estado**: no se comparte. Para compartir, está Context o Redux.

Cumple las reglas de los hooks: se llama arriba y siempre en el mismo orden.

#### Ejemplos

```animacion
rx07-hooks
```

**Ejemplo 1 · Interruptor y valor recordado**

`m07/src/hooks.js`

```js
import { useCallback, useEffect, useState } from 'react';

export function useInterruptor(inicial = false) {
  const [activo, setActivo] = useState(inicial);
  const alternar = useCallback(() => setActivo(a => !a), []);
  return [activo, alternar];
}

export function useGuardado(clave, inicial) {
  const [valor, setValor] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(clave)) ?? inicial;
    } catch {
      return inicial;                       // dato dañado o almacenamiento bloqueado
    }
  });
  useEffect(() => {
    try { localStorage.setItem(clave, JSON.stringify(valor)); } catch { /* sin guardar */ }
  }, [clave, valor]);
  return [valor, setValor];
}
```

`m07/probar/hook.jsx`

```jsx
import './entorno.js';
import { renderHook, act } from '@testing-library/react';
import { useInterruptor, useGuardado } from '../src/hooks.js';

// jsdom necesita una dirección para tener localStorage
const datos = new Map();
globalThis.localStorage = { getItem: k => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, v) };

const { result } = renderHook(() => ({ a: useInterruptor(), b: useInterruptor() }));
act(() => result.current.a[1]());
console.log('a:', result.current.a[0], '| b:', result.current.b[0]);

const primera = renderHook(() => useGuardado('unidades', 1));
act(() => primera.result.current[1](3));
primera.unmount();
console.log('al volver:', renderHook(() => useGuardado('unidades', 1)).result.current[0]);

datos.set('unidades', '{roto');
console.log('con dato dañado:', renderHook(() => useGuardado('unidades', 1)).result.current[0]);
```

```bash
npx tsx probar/hook.jsx
```

```salida
a: true | b: false
al volver: 3
con dato dañado: 1
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Escribe `useContador(inicial)` que devuelva el valor, `sumar` y `reiniciar`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Hooks propios», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `renderHook` monta un componente invisible que solo llama a tu hook.

## Autoevaluación del capítulo

```practica
id: rx7-compartido
pregunta: Dos componentes usan el mismo hook propio. ¿Comparten el estado? Responde sí o no.
texto: no
paso: Cada llamada crea su estado.
paso: Respuesta: no.
```

```practica
id: rx7-context
pregunta: ¿Para qué encaja mejor Context?
opciones:
- [x] Tema o usuario que cambian poco
- El texto de cada tecla de un formulario
- Sustituir toda petición al servidor
solucion: Todos los lectores se repintan al cambiar.
paso: El valor llega a muchos componentes.
paso: Si cambia a menudo, repinta demasiado.
```

## Qué sigue

En el [módulo 8](/curso/react/8) dejas de programar a mano la carga de datos.
