# Módulo 10: Frontend con React

**Vienes de:** [Módulo 9: Observabilidad](/curso/stack-aurora/9).

**Sigues con:** [Módulo 11: App móvil con Flutter](/curso/stack-aurora/11).

Todo el backend está listo: servicios, pagos, pruebas, despliegue. Ahora construyes la cara visible: la **interfaz web** con **React**, que consume esos servicios. Aprendes las tres piezas de cualquier app React: **componentes** (la UI como funciones que devuelven HTML), **estado** (los datos que cambian y repintan la pantalla) y las **llamadas a la API** (traer datos del backend y mostrarlos).

**Necesitas:** el servicio de pedidos del [Módulo 4](/curso/stack-aurora/4) como fuente de datos. Renderizamos los componentes a HTML con `react-dom/server` para ver su salida real, y manejamos el estado con Redux Toolkit.

**Al terminar podrás:**
- Escribir componentes que reciben datos por props y devuelven HTML.
- Manejar el estado de la app con Redux Toolkit.
- Consumir un servicio del backend y renderizar la lista.

## Aprende construyendo

### Tema 1: Componentes · Experto · 45 min

#### Explicación

Un **componente** de React es una función que recibe datos (**props**) y devuelve la interfaz. React se encarga de convertir eso en el HTML real del navegador y de repintarlo cuando los datos cambian. Piensas la pantalla como piezas reutilizables: una `TarjetaPedido` que, dada un pedido, siempre pinta la misma estructura. Aquí la renderizamos a HTML para ver exactamente qué produce.

#### Ejemplos

Un componente que pinta una tarjeta a partir de un pedido:

```mermaid
flowchart LR
  P["props: pedido {id, cliente, total}"] --> C["TarjetaPedido"]
  C --> H["HTML: div.tarjeta con h3 y p"]
```

```tsx
function TarjetaPedido({ pedido }) {
  return (
    <div className="tarjeta">
      <h3>{pedido.id}</h3>
      <p>Cliente: {pedido.cliente} — ${pedido.total}</p>
    </div>
  );
}
```

```salida
<div class="tarjeta"><h3>P-001</h3><p>Cliente: Ana — $45000</p></div>
```

#### Comprueba que funciona

El componente convirtió las props `{ id: 'P-001', cliente: 'Ana', total: 45000 }` en HTML con un `h3` y un `p`. Cambia las props y el HTML cambia, siempre con la misma estructura: eso es la reutilización que da React. En el navegador, React además lo repinta solo cuando el pedido cambia.

### Tema 2: Estado con Redux Toolkit · Experto · 45 min

#### Explicación

Los componentes necesitan **estado**: datos que cambian (un carrito, el usuario logueado) y que, al cambiar, repintan la UI. Para estado que comparten muchas pantallas, **Redux Toolkit** lo centraliza en un *store*. Defines un `slice` con su estado inicial y **reducers** (funciones que describen cómo cambia el estado ante una acción). Nunca mutas el estado a mano: despachas una acción (`agregar`, `vaciar`) y el reducer produce el nuevo estado.

#### Ejemplos

Un carrito con acciones de agregar y vaciar:

```mermaid
flowchart LR
  A["dispatch(agregar)"] --> R["reducer"]
  R --> S["nuevo estado: items + total"]
  V["dispatch(vaciar)"] --> R
```

```ts
const carrito = createSlice({
  name: 'carrito',
  initialState: { items: [], total: 0 },
  reducers: {
    agregar: (s, a) => { s.items.push(a.payload); s.total += a.payload.precio; },
    vaciar: (s) => { s.items = []; s.total = 0; },
  },
});
```

```salida
tras agregar 2: {"items":[{"nombre":"Plan Pro","precio":30000},{"nombre":"Soporte","precio":15000}],"total":45000}
tras vaciar:    {"items":[],"total":0}
```

#### Comprueba que funciona

Tras despachar `agregar` dos veces el total subió a `45000`; tras `vaciar` volvió a `0` con la lista vacía. El estado solo cambió a través de las acciones, nunca a mano: por eso puedes rastrear cada cambio (y la herramienta de Redux te deja ver la historia completa de acciones al depurar).

### Tema 3: Consumir la API · Experto · 40 min

#### Explicación

La UI cobra sentido con datos reales del backend. El componente pide los pedidos al servicio del Módulo 4 (con `fetch`), guarda la respuesta en el estado y **renderiza la lista**. El patrón: traes los datos, los pones en el estado, y React pinta un elemento por cada uno. Aquí mostramos el render de la lista; en el navegador, el `fetch` se dispara al montar el componente y el estado repinta la pantalla cuando llegan los datos.

#### Ejemplos

Una lista que pinta un `li` por cada pedido recibido:

```mermaid
flowchart LR
  API["GET /pedidos (Módulo 4)"] --> E["estado: pedidos[]"]
  E --> L["Lista mapea a <li>"]
  L --> UI["ul con un li por pedido"]
```

```tsx
function Lista({ pedidos }) {
  return (
    <ul>
      {pedidos.map(p => <li key={p.id}>{p.id} · {p.cliente}</li>)}
    </ul>
  );
}
```

```salida
<ul><li>P-001 · Ana</li><li>P-002 · Luis</li></ul>
```

#### Comprueba que funciona

Dos pedidos del backend se convirtieron en dos `li`. La `key` por `id` le permite a React repintar solo lo que cambia cuando la lista crece o se reordena. Con esto cierras el circuito: el backend sirve los datos, React los muestra.

## Qué sigue

En el **Módulo 11** llevas la app al **móvil** con Flutter: la misma idea (componentes, estado, consumo de API) con arquitectura limpia, para publicar en Android e iOS.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: sa10-props
pregunta: En React, un componente recibe sus datos de entrada mediante...
texto: props
pista: De solo lectura, vienen del padre.
paso: El componente pinta según lo que recibe.
paso: Esos datos de entrada son las props.
```

```practica
id: sa10-redux
pregunta: Tras agregar dos productos (30000 y 15000) al carrito en Redux, el total es...
respuesta: 45000
tolerancia: 0
pista: Lo viste ejecutado.
paso: El reducer suma el precio de cada producto agregado.
paso: 30000 + 15000 = 45000.
```
