# Módulo 4: Efectos y datos de la API

**Vienes de:** [Módulo 3: Listas, condicionales y keys](/curso/react/3).

**Sigues con:** [Módulo 5: Estado global con Redux Toolkit](/curso/react/5).

Una app real muestra datos del **backend**. Traerlos es un **efecto secundario** (algo que pasa fuera del render), y para eso está el hook `useEffect`. Aquí cargas los pedidos de la API, guardas la respuesta en el estado y manejas los tres momentos: cargando, error y datos.

**Necesitas:** estado (Módulo 2) y un backend que sirva pedidos (los cursos de Node o Spring).

**Al terminar podrás:**
- Ejecutar efectos con `useEffect`.
- Consumir una API con `fetch` y guardar la respuesta en estado.
- Manejar los estados de carga y error.

## Aprende construyendo

### Tema 1: useEffect · Integración · 40 min

#### Explicación

El cuerpo de un componente debe ser puro: solo calcular el JSX. Cualquier **efecto** —pedir datos, suscribirse, un temporizador— va dentro de `useEffect(fn, deps)`, que React ejecuta **después** del render. El arreglo de dependencias `deps` controla cuándo se repite: `[]` lo ejecuta una sola vez (al montar), `[id]` lo repite cuando `id` cambia. Sin ese control, un `fetch` en el cuerpo se dispararía en cada render, en bucle.

#### Ejemplos

```mermaid
flowchart LR
  R["render"] --> E["useEffect(fn, [])"]
  E --> F["fetch tras montar"]
  F --> S["setState -> repinta con datos"]
```

```jsx
useEffect(() => {
  fetch('/pedidos')
    .then(r => r.json())
    .then(setPedidos);
}, []); // [] = una sola vez, al montar
```

```salida
efecto ejecutado 1 vez al montar (deps vacías) -> setPedidos con la respuesta
```

#### Comprueba que funciona

El efecto corrió una sola vez tras el primer render, hizo el `fetch` y guardó la respuesta en el estado, lo que repintó el componente con los datos. Si hubieras puesto el `fetch` en el cuerpo del componente, se repetiría en cada render; `useEffect` con `[]` lo acota a una vez.

### Tema 2: Consumir la API con fetch · Integración · 40 min

#### Explicación

Una vez que los datos llegan y están en el estado, los renderizas con el `map` del Módulo 3. El flujo completo: estado inicial vacío → `useEffect` hace el `fetch` → `setPedidos` guarda la respuesta → React repinta mostrando la lista. Es el mismo backend de pedidos de los cursos de Node y Spring, consumido desde el navegador.

#### Ejemplos

```mermaid
flowchart LR
  API["GET /pedidos (backend)"] --> E["useEffect + fetch"]
  E --> ST["estado: pedidos[]"]
  ST --> L["map -> <li> por pedido"]
```

```jsx
function Pedidos() {
  const [pedidos, setPedidos] = useState([]);
  useEffect(() => { fetch('/pedidos').then(r => r.json()).then(setPedidos); }, []);
  return <ul>{pedidos.map(p => <li key={p.id}>{p.id} · {p.cliente}</li>)}</ul>;
}
```

```salida
M4 tras cargar: <ul><li>P-1 · Ana</li><li>P-2 · Luis</li></ul>
```

#### Comprueba que funciona

Tras cargar, los pedidos del backend se renderizaron como una lista con su `key`. El componente empezó vacío y, cuando el efecto trajo los datos, React repintó con la lista real. Ese ciclo estado-vacío → efecto → datos → repinta es el patrón de datos de toda app React.

### Tema 3: Estados de carga y error · Integración · 40 min

#### Explicación

Una petición puede tardar o fallar, así que una UI seria maneja **tres** estados: `cargando` (muestra un indicador), `error` (muestra un mensaje) y `datos` (muestra la lista). Guardas los tres en estado y eliges qué pintar con el renderizado condicional del Módulo 3. Nunca dejes la pantalla en blanco mientras llega la respuesta.

#### Ejemplos

```mermaid
flowchart TD
  C{"estado"}
  C -->|cargando| L["'Cargando...'"]
  C -->|error| E["'Error al cargar'"]
  C -->|datos| D["lista de pedidos"]
```

```jsx
if (cargando) return <p>Cargando...</p>;
if (error)    return <p>Error al cargar</p>;
return <ul>{pedidos.map(p => <li key={p.id}>{p.cliente}</li>)}</ul>;
```

```salida
cargando -> "Cargando..."   error -> "Error al cargar"   ok -> lista
```

![Captura real (tema 3): los tres estados de la UI renderizados — «Cargando...», «Error al cargar» y la lista de pedidos (Ana, Luis).](./figures/m04-tema3.png)

Según el estado, el componente pinta el indicador, el error o la lista: nunca una pantalla en blanco.


#### Comprueba que funciona

Según el estado, el componente muestra el indicador, el mensaje de error o la lista: nunca una pantalla vacía ni un error silencioso. Manejar los tres casos es lo que separa un prototipo de una app que la gente puede usar cuando la red va lenta o falla.

## Qué sigue

En el **Módulo 5** sacas el estado del componente: cuando muchas pantallas comparten datos (un carrito, el usuario), **Redux Toolkit** los centraliza en un store.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: re4-useeffect
pregunta: ¿Qué hook ejecuta efectos secundarios (como pedir datos) después del render?
texto: useEffect
pista: Recibe una función y un arreglo de dependencias.
paso: El cuerpo del componente debe ser puro.
paso: useEffect corre el efecto (fetch) tras el render.
```

```practica
id: re4-deps
pregunta: Un useEffect con arreglo de dependencias vacío [ ] se ejecuta...
opciones:
- En cada render
- [x] Una sola vez, al montar el componente
- Nunca
- Solo al desmontar
pista: Sin dependencias que cambien, no se repite.
paso: El arreglo de dependencias controla cuándo se repite.
paso: Vacío significa una vez, al montar.
```
