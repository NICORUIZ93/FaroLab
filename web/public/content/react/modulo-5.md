# Módulo 5: Estado global con Redux Toolkit

**Vienes de:** [Módulo 4: Efectos y datos de la API](/curso/react/4).

**Sigues con:** [Módulo 6: Enrutamiento y formularios](/curso/react/6).

`useState` sirve para el estado de **un** componente. Pero el carrito, el usuario logueado o el tema lo comparten **muchas** pantallas, y pasarlo por props de padre a hijo a nieto se vuelve insostenible. **Redux Toolkit** centraliza ese estado en un **store** único al que cualquier componente accede.

**Necesitas:** entender el estado inmutable del [Módulo 2](/curso/react/2).

**Al terminar podrás:**
- Crear un store con un slice.
- Definir acciones y reducers.
- Leer y despachar acciones desde cualquier componente.

## Aprende construyendo

### Tema 1: El store y los slices · Integración · 40 min

#### Explicación

El **store** guarda todo el estado global. Lo divides en **slices**, uno por dominio (carrito, usuario). Un slice declara su estado inicial y sus **reducers** (cómo cambia ante cada acción). Redux Toolkit usa Immer por dentro: dentro de un reducer **puedes** escribir `state.items.push(x)` y Immer lo convierte en una actualización inmutable, sin romper la regla del Módulo 2.

#### Ejemplos

```mermaid
flowchart LR
  SL["createSlice(carrito)"] --> ST["configureStore"]
  ST --> C["componentes leen y despachan"]
```

```js
const carrito = createSlice({
  name: 'carrito',
  initialState: { items: [], total: 0 },
  reducers: {
    agregar: (s, a) => { s.items.push(a.payload); s.total += a.payload.precio; },
    vaciar:  (s) => { s.items = []; s.total = 0; },
  },
});
const store = configureStore({ reducer: carrito.reducer });
```

```salida
store creado con estado inicial {"items":[],"total":0}
```

#### Comprueba que funciona

El store arrancó con el carrito vacío. El slice define en un solo sitio la forma del estado y las maneras de cambiarlo; `configureStore` lo monta con buenas prácticas de fábrica (Redux DevTools, comprobaciones de inmutabilidad). Toda la app leerá y cambiará el carrito a través de él.

### Tema 2: Acciones y reducers · Integración · 40 min

#### Explicación

No cambias el store a mano: **despachas** una acción (`store.dispatch(agregar(producto))`) y el reducer correspondiente produce el nuevo estado. Cada cambio es una acción con nombre, así que puedes rastrear la historia completa de lo que pasó (Redux DevTools muestra cada acción). Es la misma inmutabilidad del Módulo 2, pero centralizada y auditable.

#### Ejemplos

```mermaid
flowchart LR
  D["dispatch(agregar(Pro))"] --> R["reducer agregar"]
  R --> S["nuevo estado: items + total"]
  V["dispatch(vaciar())"] --> R2["reducer vaciar"]
```

```js
store.dispatch(carrito.actions.agregar({ nombre: 'Pro', precio: 30000 }));
store.dispatch(carrito.actions.agregar({ nombre: 'Soporte', precio: 15000 }));
// ...luego
store.dispatch(carrito.actions.vaciar());
```

```salida
M5 tras agregar 2: {"items":[{"nombre":"Pro","precio":30000},{"nombre":"Soporte","precio":15000}],"total":45000}
M5 tras vaciar:    {"items":[],"total":0}
```

#### Comprueba que funciona

Tras despachar `agregar` dos veces, el total subió a `45000`; tras `vaciar`, volvió a `0` con la lista vacía. El estado solo cambió a través de acciones, nunca a mano: por eso cada cambio queda registrado y es reproducible, lo que hace el estado global predecible en una app grande.

### Tema 3: Leer y despachar desde componentes · Integración · 40 min

#### Explicación

En los componentes usas dos hooks de `react-redux`: `useSelector` lee una parte del estado (`const total = useSelector(s => s.total)`) y repinta cuando esa parte cambia; `useDispatch` da la función para despachar acciones. Así un botón "Agregar" en una pantalla y el contador del carrito en otra comparten el mismo estado sin pasarse props.

#### Ejemplos

```mermaid
flowchart LR
  B["botón: dispatch(agregar)"] --> ST["store"]
  ST --> H["header: useSelector(total)"]
  H --> UI["ambos ven el mismo total"]
```

```jsx
function Header() {
  const total = useSelector(s => s.total);
  return <span>Carrito: ${total}</span>;
}
function BotonAgregar({ p }) {
  const dispatch = useDispatch();
  return <button onClick={() => dispatch(agregar(p))}>Agregar</button>;
}
```

```salida
tras agregar Pro (30000): el Header muestra "Carrito: $30000" sin props entre ambos
```

#### Comprueba que funciona

El botón de una pantalla y el header de otra comparten el total sin pasarse datos por props: `useSelector` repinta el header cuando el store cambia. Esa comunicación sin "prop drilling" es la razón de ser del estado global; para estado que no se comparte, sigues usando `useState`.

## Qué sigue

En el **Módulo 6** haces una app de **varias pantallas** con React Router (rutas y parámetros de URL) y manejas **formularios** controlados.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: re5-store
pregunta: ¿Cuándo conviene estado GLOBAL (Redux) en vez de useState local?
opciones:
- Siempre
- [x] Cuando muchos componentes lejanos comparten el mismo estado (carrito, usuario)
- Para el estado de un solo componente
- Nunca
pista: Global solo si de verdad se comparte.
paso: useState sirve para el estado propio de un componente.
paso: Redux evita pasar props por muchos niveles cuando el estado es compartido.
```

```practica
id: re5-nomutar
pregunta: En un reducer de Redux Toolkit, el estado se cambia...
opciones:
- Reasignando variables globales
- [x] Describiendo el cambio (Immer permite escribir como si mutaras, pero produce un estado nuevo)
- Con document.getElementById
- Sin reducers
pista: Nunca se muta el estado anterior de verdad.
paso: Redux exige inmutabilidad para detectar cambios.
paso: Toolkit usa Immer: escribes "mutando" y genera un estado nuevo.
```
