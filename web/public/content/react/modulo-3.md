# Módulo 3: Listas, condicionales y keys

**Vienes de:** [Módulo 2: Estado con useState y eventos](/curso/react/2).

**Sigues con:** [Módulo 4: Efectos y datos de la API](/curso/react/4).

Casi toda UI muestra **listas** (productos, pedidos) y decide **qué mostrar** según los datos (un mensaje si está vacío, un spinner si carga). Aquí renderizas colecciones con `map`, usas renderizado condicional y entiendes por qué cada elemento necesita una `key`.

**Necesitas:** componentes y estado de los módulos anteriores.

**Al terminar podrás:**
- Mostrar u ocultar contenido con renderizado condicional.
- Renderizar una lista con `map`.
- Usar `key` estable en cada elemento.

## Aprende construyendo

### Tema 1: Renderizado condicional · Aplicación · 30 min

#### Explicación

En JSX decides qué pintar con JavaScript normal: un `if` antes del `return`, el operador ternario `cond ? A : B` dentro del JSX, o `cond && <X/>` para pintar algo solo si se cumple la condición. Así muestras un mensaje de "vacío", un estado de carga o contenido distinto según los datos.

#### Ejemplos

```mermaid
flowchart LR
  I["items.length === 0 ?"] -->|sí| V["<p>Sin productos</p>"]
  I -->|no| L["<ul>...</ul>"]
```

```jsx
function Lista({ items }) {
  if (items.length === 0) return <p>Sin productos</p>;
  return <ul>{/* ...lista... */}</ul>;
}
```

```salida
<p>Sin productos</p>
```

![Captura real (tema 1): la Lista con items vacío muestra «Sin productos»; con datos muestra la lista.](./figures/m03-tema1.png)

El renderizado condicional elige qué pintar según los datos: nunca una pantalla ambigua.


#### Comprueba que funciona

Con la lista vacía, el componente devolvió el mensaje `Sin productos` en vez de una lista vacía y confusa. Manejar el estado "vacío" (y luego el de carga y el de error, en el Módulo 4) es lo que distingue una UI pulida de una a medias.

### Tema 2: Listas con map · Aplicación · 30 min

#### Explicación

Para pintar una colección, transformas el arreglo de datos en un arreglo de elementos JSX con `map`: cada dato se convierte en un `<li>`. React pinta ese arreglo de elementos en orden. Es el patrón universal para tablas, listas y galerías.

#### Ejemplos

```mermaid
flowchart LR
  D["[{id,nombre}, ...]"] --> M["items.map(i => <li>)"]
  M --> U["<ul> con un li por dato"]
```

```jsx
function Lista({ items }) {
  return (
    <ul>
      {items.map(i => <li key={i.id}>{i.nombre}</li>)}
    </ul>
  );
}
// items = [{id:1,nombre:'A'}, {id:2,nombre:'B'}]
```

```salida
<ul><li>A</li><li>B</li></ul>
```

![Captura real (tema 2): la Lista renderizada — cada dato del arreglo se convirtió en un elemento de lista (A, B).](./figures/m03-tema2.png)

map transformó los dos datos en dos <li>: la lista se deriva del arreglo.


#### Comprueba que funciona

Los dos datos se convirtieron en dos `<li>`. Cambiar los datos (agregar, quitar, reordenar) repinta la lista sola, porque React la deriva del arreglo. No construyes `<li>` a mano: describes la transformación de datos a elementos.

### Tema 3: La importancia de key · Aplicación · 30 min

#### Explicación

Cada elemento de una lista necesita una prop `key` **única y estable** (el `id` del dato, no su posición). React la usa para saber qué elemento es cuál entre renders: así, al insertar o reordenar, mueve el elemento correcto en vez de repintar todo. Usar el **índice** como key causa bugs cuando la lista cambia de orden o se insertan elementos al principio.

#### Ejemplos

```mermaid
flowchart LR
  K["key = i.id (estable)"] --> OK["React identifica cada li ✔"]
  IDX["key = índice"] --> BUG["al reordenar, React se confunde ✘"]
```

```jsx
// correcto: key estable por id
{items.map(i => <li key={i.id}>{i.nombre}</li>)}
// problemático: key por índice
{items.map((i, idx) => <li key={idx}>{i.nombre}</li>)}
```

```salida
con key={i.id}: al insertar al inicio, React mueve y conserva el resto
con key={idx}:  al insertar al inicio, React repinta/confunde los elementos
```

#### Comprueba que funciona

Con `key={i.id}` React mantiene la identidad de cada elemento aunque la lista cambie de orden; con el índice, insertar al inicio corre todas las keys y React puede mostrar datos en el sitio equivocado. La regla es simple: usa siempre un id estable del dato como key.

## Qué sigue

En el **Módulo 4** traes datos **reales** del backend: el hook `useEffect`, el patrón cargando/error/datos y cómo consumir la API que construiste en los cursos de backend.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: re3-map
pregunta: Para pintar una lista de datos como elementos, ¿qué método del arreglo usas en JSX?
texto: map
texto: map()
pista: Transforma cada dato en un elemento JSX.
paso: Se recorre el arreglo transformando cada dato.
paso: items.map(i => <li>...</li>) produce un elemento por dato.
```

```practica
id: re3-key
pregunta: Cada elemento de una lista necesita una prop key que sea...
opciones:
- El índice del arreglo
- [x] Un identificador único y estable del dato (como su id)
- Siempre 0
- Un color
pista: El índice da problemas al reordenar o insertar.
paso: React usa key para identificar cada elemento entre renders.
paso: Debe ser estable (el id del dato), no el índice.
```
