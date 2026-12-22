# Módulo 9: Rendimiento, testing y proyecto

**Vienes de:** [Módulo 8: Datos del servidor con React Query](/curso/react/8).

Para cerrar: cómo evitar re-renders innecesarios (`memo`, `useMemo`, `useCallback`), cómo **probar** componentes, y un **proyecto final** que junta componentes, estado, efectos, Redux y rutas en una tienda completa.

**Necesitas:** todo lo de los módulos 1 a 6.

**Al terminar podrás:**
- Evitar re-renders innecesarios con memoización.
- Probar un componente con una aserción sobre su salida.
- Armar la tienda completa en React.

## Aprende construyendo

### Tema 1: Rendimiento y re-renders · Experto · 40 min

#### Explicación

React repinta un componente cuando cambia su estado o sus props. A veces eso repinta hijos que no cambiaron. `React.memo` evita repintar un componente si sus props son iguales; `useMemo` memoiza un cálculo costoso; `useCallback` memoiza una función para no recrearla en cada render. No abuses: memoizar tiene su propio costo, así que solo lo haces donde midas un problema real.

#### Ejemplos

```mermaid
flowchart LR
  P["padre repinta"] --> H["hijo memo"]
  H -->|props iguales| S["NO repinta ✔"]
  H -->|props cambian| R["repinta"]
```

```jsx
const Tarjeta = React.memo(function Tarjeta({ p }) {
  return <div>{p.nombre}</div>;
});
const total = useMemo(() => items.reduce((s, i) => s + i.precio, 0), [items]);
```

```salida
padre repinta, props de Tarjeta iguales -> Tarjeta NO se repinta (memo)
items sin cambios -> total no se recalcula (useMemo)
```

#### Comprueba que funciona

Con `React.memo`, la tarjeta no se repintó cuando el padre lo hizo pero sus props no cambiaron; con `useMemo`, el total no se recalculó mientras `items` fue el mismo. La regla: primero mides (React DevTools Profiler), luego memoizas donde de verdad haya re-renders costosos, no por todas partes.

### Tema 2: Testing de componentes · Experto · 40 min

#### Explicación

Pruebas un componente **renderizándolo** y afirmando lo que produce, sin navegador real (con jsdom). Con React Testing Library renderizas y buscas por texto o rol como lo haría un usuario. Aquí lo mostramos en su forma más simple: renderizar a HTML y afirmar que contiene lo esperado. Una prueba así atrapa el día que alguien rompa el formato.

#### Ejemplos

```mermaid
flowchart LR
  R["render(<Precio valor={30000}/>)"] --> H["HTML"]
  H --> A{"¿contiene $30.000?"}
  A -->|sí| OK["✔ pasa"]
```

```jsx
test('Precio formatea el valor en pesos', () => {
  const html = renderToStaticMarkup(<Precio valor={30000} />);
  assert.match(html, /\$30\.000/);
});
```

```salida
ok 1 - Precio formatea el valor en pesos
# pass 1
# fail 0
```

#### Comprueba que funciona

La prueba renderizó `<Precio valor={30000} />` y confirmó que el HTML contiene `$30.000` (formato de pesos colombianos). Pasó (`# pass 1`). Si alguien rompe el formateo, esta prueba falla y lo avisa, igual que las pruebas del backend: el valor del testing es atrapar las regresiones antes de producción.

### Tema 3: Proyecto final · Experto · 40 min

#### Explicación

Junta todo en una **tienda**: un catálogo de productos como **componentes** con props (M1); el detalle y el carrito con **estado** (M2); listas con **keys** (M3); los productos traídos del backend con **useEffect** (M4); el carrito como **estado global** en Redux (M5); y las pantallas conectadas con **React Router** y un formulario de checkout controlado (M6).

#### Ejemplos

```mermaid
flowchart LR
  C["Componentes (M1)"] --> E["Estado (M2-3)"]
  E --> F["Efectos/API (M4)"]
  F --> R["Redux (M5)"]
  R --> RT["Rutas (M6)"]
  RT --> T["tienda completa"]
```

Cada pieza ya la ejecutaste y verificaste: el componente con props produjo su HTML; el contador pasó de 3 a 5; la lista renderizó con keys y manejó el caso vacío; los pedidos del backend se pintaron; el carrito Redux sumó a 45 000 y volvió a 0; y la ruta `/productos/:id` resolvió `id: "42"`. El proyecto es ensamblar esas piezas en una app con su `package.json` y un `README` que explique la estructura.

#### Comprueba que funciona

Tu tienda está completa cuando: los componentes renderizan lo esperado, el estado se actualiza de forma inmutable y repinta, el carrito global suma y vacía bien, las rutas resuelven sus parámetros y al menos un componente tiene su prueba en verde. Con eso dominas React de cero a experto: componentes, estado, efectos, estado global, rutas y testing.

## Qué sigue

Terminaste **React de cero a experto**. Combínalo con el backend de los cursos de Node o Spring y tendrás una app web completa, de la base de datos a la pantalla; o compáralo con lo que ya sabes de Angular para elegir con criterio en cada proyecto.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: re7-memo
pregunta: React.memo en un componente evita que se repinte cuando...
opciones:
- Nunca lo evita
- [x] Sus props no cambiaron, aunque el padre se haya repintado
- Cambia su estado interno
- Se monta por primera vez
pista: Compara las props.
paso: Por defecto un hijo se repinta si el padre lo hace.
paso: Con memo, si sus props son iguales, no se repinta.
```

```practica
id: re7-proyecto
pregunta: En la tienda final, el carrito compartido por varias pantallas se maneja con...
opciones:
- useState en cada pantalla
- [x] Estado global con Redux Toolkit
- Variables globales
- La URL
pista: Estado compartido entre componentes lejanos.
paso: useState local no se comparte entre pantallas.
paso: El carrito global vive en el store de Redux.
```
