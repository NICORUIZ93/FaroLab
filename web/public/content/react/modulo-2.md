# Módulo 2: Estado con useState y eventos

**Vienes de:** [Módulo 1: Componentes y JSX](/curso/react/1).

**Sigues con:** [Módulo 3: Listas, condicionales y keys](/curso/react/3).

Las props vienen de fuera y no cambian. El **estado** son los datos que viven dentro del componente y **cambian** al interactuar: un contador, un campo de texto, un carrito. Cuando el estado cambia, React **repinta** el componente. Aquí lo manejas con el hook `useState` y respondes a eventos.

**Necesitas:** componentes del [Módulo 1](/curso/react/1).

**Al terminar podrás:**
- Guardar estado en un componente con `useState`.
- Responder a eventos como `onClick`.
- Actualizar el estado de forma inmutable.

## Aprende construyendo

### Tema 1: useState · Aplicación · 30 min

#### Explicación

`useState` es un **hook**: una función que da memoria al componente. `const [n, setN] = useState(3)` devuelve dos cosas: el valor actual (`n`) y una función para cambiarlo (`setN`). No reasignas `n` a mano (`n = 4` no repinta); llamas a `setN`, y React vuelve a ejecutar el componente con el nuevo valor y actualiza la pantalla.

#### Ejemplos

```mermaid
flowchart LR
  U["useState(3)"] --> V["[n=3, setN]"]
  V --> R["render: Clics: 3"]
```

```jsx
import { useState } from 'react';
function Contador() {
  const [n] = useState(3);
  return <button>Clics: {n}</button>;
}
```

```salida
<button>Clics: 3</button>
```

![Captura real (tema 1): el botón del Contador renderizado mostrando «Clics: 3», el valor inicial del estado.](./figures/m02-tema1.png)

El valor inicial del estado (3) ya aparece en pantalla en el primer render.


#### Comprueba que funciona

El render inicial mostró `Clics: 3`, el valor con que inicializamos el estado. Ese `3` vive en el componente entre renders: si lo cambiamos con `setN`, React repinta mostrando el nuevo número. A diferencia de una variable normal, el estado **sobrevive** a los re-renders.

### Tema 2: Eventos · Aplicación · 30 min

#### Explicación

Respondes a interacciones con manejadores de evento en JSX: `onClick`, `onChange`, `onSubmit`. Les pasas una función (no la llamas): `onClick={() => setN(n + 1)}`. Al hacer clic, React ejecuta esa función, que actualiza el estado, lo que dispara un nuevo render con el valor actualizado.

#### Ejemplos

```mermaid
flowchart LR
  C["clic"] --> H["onClick: setN(n+1)"]
  H --> S["estado 3 -> 4 -> 5"]
  S --> R["repinta"]
```

```jsx
function Contador() {
  const [n, setN] = useState(3);
  return <button onClick={() => setN(n + 1)}>Clics: {n}</button>;
}
// el usuario hace clic dos veces
```

```salida
M2 tras 2 clics: Clics: 5
```

![Captura real (tema 2): el mismo Contador al inicio («Clics: 3») y tras dos clics («Clics: 5»).](./figures/m02-tema2.png)

Cada clic llama a setN y React repinta el botón con el nuevo número.


#### Comprueba que funciona

Partiendo de `3`, dos clics dejaron el contador en `5`: cada `setN(n + 1)` incrementó el estado y repintó el botón. No tocamos el DOM a mano ni leímos el texto del botón; solo cambiamos el estado y React actualizó la pantalla. Esa es la diferencia con manipular el DOM directamente.

### Tema 3: Actualización inmutable · Aplicación · 30 min

#### Explicación

Con objetos y arreglos, **no** los mutas: creas uno nuevo. Para agregar a una lista no haces `lista.push(x)` y `setLista(lista)` (misma referencia, React no detecta el cambio), sino `setLista([...lista, x])` (arreglo nuevo). React compara referencias para decidir si repinta; por eso el estado se actualiza siempre creando valores nuevos, no modificando los existentes.

#### Ejemplos

```mermaid
flowchart LR
  A["setLista([...lista, x])"] --> N["arreglo NUEVO"]
  N --> R["React detecta el cambio y repinta"]
  B["lista.push(x)"] --> M["misma referencia"]
  M --> X["React NO repinta ✘"]
```

```jsx
const [items, setItems] = useState(['A']);
// correcto: nuevo arreglo
setItems([...items, 'B']);   // -> ['A', 'B']
```

```salida
antes: ['A']   después de setItems([...items,'B']): ['A','B'] (repinta)
con items.push('B'): misma referencia -> no repinta
```

#### Comprueba que funciona

Crear un arreglo nuevo con el *spread* `[...items, 'B']` produjo `['A','B']` y React repintó; mutar con `push` habría dejado la misma referencia y la pantalla no se actualizaría. Esta regla de inmutabilidad es la base del estado en React y la misma que usarás con Redux en el Módulo 5.

## Qué sigue

En el **Módulo 3** renderizas **colecciones**: listas con `map`, mostrar u ocultar con condicionales, y por qué cada elemento necesita una `key`.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: re2-usestate
pregunta: ¿Qué hook da memoria (estado) a un componente de función?
texto: useState
pista: Devuelve el valor y una función para cambiarlo.
paso: Una variable normal no sobrevive al re-render.
paso: useState guarda el estado y da el setter para actualizarlo.
```

```practica
id: re2-setter
pregunta: Para cambiar el estado y que React repinte, ¿qué NO debes hacer?
opciones:
- Llamar al setter, como setN(n + 1)
- [x] Reasignar la variable directamente (n = n + 1)
- Usar el valor en el JSX
- Inicializar con useState
pista: Reasignar a mano no avisa a React.
paso: n = n + 1 cambia la variable pero no repinta.
paso: Hay que llamar al setter (setN) para que React reconstruya.
```
