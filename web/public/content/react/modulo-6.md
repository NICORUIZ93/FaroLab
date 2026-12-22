# Módulo 6: Enrutamiento y formularios

**Vienes de:** [Módulo 5: Estado global con Redux Toolkit](/curso/react/5).

**Sigues con:** [Módulo 7: Context API y hooks propios](/curso/react/7).

Una app tiene **varias pantallas**: catálogo, detalle de producto, carrito. Como React no trae enrutador, usas **React Router** para mapear URLs a componentes y leer parámetros de la URL. Y para capturar datos del usuario, manejas **formularios controlados**.

**Necesitas:** componentes y estado de los módulos anteriores.

**Al terminar podrás:**
- Definir rutas con React Router.
- Leer parámetros de la URL.
- Manejar un formulario controlado.

## Aprende construyendo

### Tema 1: React Router · Integración · 30 min

#### Explicación

React Router mapea cada URL a un componente. Envuelves la app en `<BrowserRouter>` y declaras las rutas con `<Routes>` y `<Route path="..." element={<Componente/>} />`. Para navegar sin recargar la página usas `<Link to="/carrito">`, que cambia la URL y pinta el componente de esa ruta. Es lo que convierte una sola página en una app de varias pantallas (una SPA).

#### Ejemplos

```mermaid
flowchart LR
  U["URL /productos/42"] --> R["<Routes>"]
  R --> C["<Route path='/productos/:id'>"]
  C --> D["<Detalle/>"]
```

```jsx
<BrowserRouter>
  <Routes>
    <Route path="/" element={<Catalogo />} />
    <Route path="/productos/:id" element={<Detalle />} />
    <Route path="/carrito" element={<Carrito />} />
  </Routes>
</BrowserRouter>
```

```salida
/ -> Catalogo    /productos/42 -> Detalle    /carrito -> Carrito
```

#### Comprueba que funciona

Cada URL pinta su componente sin recargar la página: React Router intercepta la navegación y cambia solo lo que corresponde. El `:id` en `/productos/:id` es un **parámetro**: coincide con cualquier valor en esa posición, que leerás en el siguiente tema.

### Tema 2: Parámetros de ruta · Integración · 30 min

#### Explicación

Una ruta como `/productos/:id` captura la parte variable de la URL. React Router la resuelve y te la da con el hook `useParams()`: en `/productos/42`, `useParams().id` es `'42'`. Con ese id, el componente de detalle pide ese producto al backend (con el `useEffect` del Módulo 4). Si la URL no coincide con ninguna ruta, no hay match.

#### Ejemplos

```mermaid
flowchart LR
  P["patrón /productos/:id"] --> M["matchPath contra /productos/42"]
  M --> R["params: { id: '42' }"]
```

```js
matchPath('/productos/:id', '/productos/42');  // -> { params: { id: '42' } }
matchPath('/productos/:id', '/carrito');       // -> null (no coincide)
```

```salida
M6 match /productos/:id con /productos/42 -> {"id":"42"}
M6 match con /carrito -> null
```

#### Comprueba que funciona

El patrón `/productos/:id` extrajo `id: "42"` de la URL `/productos/42`, y con `/carrito` devolvió `null` porque no coincide. En un componente usarías `useParams()` en vez de `matchPath`, pero la resolución es la misma: la URL lleva el dato (el id) que el componente necesita para cargar su contenido.

### Tema 3: Formularios controlados · Integración · 30 min

#### Explicación

En un formulario **controlado**, el valor del input lo manda el estado de React, no el DOM: `value={texto}` lo fija y `onChange={e => setTexto(e.target.value)}` lo actualiza en cada tecla. Así el estado siempre refleja lo que ve el usuario, y puedes validar, deshabilitar el botón o transformar el texto en vivo. Es el patrón de formularios de React.

#### Ejemplos

```mermaid
flowchart LR
  I["input value={texto}"] --> C["onChange -> setTexto"]
  C --> S["estado = lo que se ve"]
  S --> I
```

```jsx
const [email, setEmail] = useState('');
<input value={email} onChange={e => setEmail(e.target.value)} />
<button disabled={!email.includes('@')}>Enviar</button>
```

```salida
email "ana" -> botón deshabilitado; email "ana@x.com" -> botón habilitado
```

![Captura real (tema 3): el formulario controlado — con «ana» el botón Enviar sale deshabilitado; con «ana@x.com» sale habilitado.](./figures/m06-tema3.png)

El botón se habilita solo cuando el email es válido: el estado controla tanto el input como el botón.


#### Comprueba que funciona

El input y el estado van siempre sincronizados: el botón se habilita solo cuando el email contiene `@`, porque la validación lee el estado en cada render. Controlar el formulario desde el estado es lo que te deja validar en vivo y reaccionar a lo que el usuario escribe, tecla a tecla.

## Qué sigue

En el **Módulo 7** cierras el curso: optimizas re-renders, pruebas un componente y armas la **tienda completa** juntando todo lo aprendido.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: re6-router
pregunta: ¿Qué librería añade rutas y navegación a una app React?
texto: React Router
texto: react-router
pista: React no trae router de fábrica.
paso: React es solo UI, sin enrutador propio.
paso: React Router mapea URLs a componentes.
```

```practica
id: re6-controlado
pregunta: En un formulario controlado, el valor del input lo manda...
opciones:
- El DOM por su cuenta
- [x] El estado de React (value + onChange)
- El servidor
- La URL
pista: El estado es la fuente de verdad del campo.
paso: value fija el valor desde el estado.
paso: onChange actualiza el estado en cada tecla, manteniéndolos sincronizados.
```
