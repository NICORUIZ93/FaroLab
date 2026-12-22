# Módulo 1: Componentes y JSX

**Vienes de:** [Módulo 0: Orientación e instalación](/curso/react/0).

**Sigues con:** [Módulo 2: Estado con useState y eventos](/curso/react/2).

Todo en React es un **componente**: una función que recibe datos y devuelve lo que se pinta. Aquí escribes tus primeros componentes con **JSX**, les pasas datos con **props** y los compones unos dentro de otros.

**Necesitas:** el proyecto Vite del [Módulo 0](/curso/react/0).

**Al terminar podrás:**
- Escribir un componente que devuelve JSX.
- Pasarle datos con props.
- Componer componentes para armar una pantalla.

## Aprende construyendo

### Tema 1: JSX y el primer componente · Fundamentos · 30 min

#### Explicación

Un componente es una función con nombre en mayúscula que devuelve **JSX**: marcado tipo HTML dentro de JavaScript. `<h3>Hola</h3>` no es una cadena, es JSX que React convierte en elementos reales. Dentro de JSX, lo que va entre llaves `{}` es JavaScript: `{producto.nombre}` inserta el valor. El atributo de clase se escribe `className` (no `class`), porque `class` es palabra reservada de JavaScript.

#### Ejemplos

```mermaid
flowchart LR
  F["función TarjetaProducto()"] --> J["devuelve JSX"]
  J --> H["React lo pinta como HTML"]
```

```jsx
function TarjetaProducto() {
  return (
    <div className="card">
      <h3>Plan Pro</h3>
      <p>$30000</p>
    </div>
  );
}
```

```salida
<div class="card"><h3>Plan Pro</h3><p>$30000</p></div>
```

![Captura real (tema 1): el componente TarjetaProducto renderizado — una tarjeta con «Plan Pro» y «$30000».](./figures/m01-tema1.png)

El JSX se convirtió en DOM real: así se ve la tarjeta que describe el componente.


#### Comprueba que funciona

El componente produjo exactamente ese HTML. Fíjate que escribiste `className` en JSX y salió `class` en el HTML: React hace esa traducción. Un componente siempre devuelve **un** elemento raíz (aquí el `div`); si necesitas varios sin envolver, usas un fragmento `<>...</>`.

### Tema 2: Props · Fundamentos · 30 min

#### Explicación

Un componente fijo sirve de poco. Las **props** son los datos que le pasas desde fuera, como los atributos de una etiqueta: `<TarjetaProducto p={producto} />`. Dentro, el componente los recibe como parámetro y los usa en el JSX. Las props son de **solo lectura**: el componente no las modifica; si algo cambia, vendrá del estado (Módulo 2).

#### Ejemplos

```mermaid
flowchart LR
  P["props: p = {nombre, precio}"] --> C["TarjetaProducto({ p })"]
  C --> H["HTML con los datos"]
```

```jsx
function TarjetaProducto({ p }) {
  return (
    <div className="card">
      <h3>{p.nombre}</h3>
      <p>${p.precio}</p>
    </div>
  );
}
// uso: <TarjetaProducto p={{ nombre: 'Plan Pro', precio: 30000 }} />
```

```salida
<div class="card"><h3>Plan Pro</h3><p>$30000</p></div>
```

#### Comprueba que funciona

El mismo componente ahora sirve para cualquier producto: le pasas otras props y pinta otros datos, con la misma estructura. Esa es la reutilización de React: un componente, muchos datos. Como las props son de solo lectura, el componente es predecible: para las mismas props, siempre el mismo HTML.

### Tema 3: Componer componentes · Fundamentos · 30 min

#### Explicación

Las pantallas se arman **componiendo**: un componente usa otros dentro de su JSX, como etiquetas. Una `Catalogo` que pinta varias `TarjetaProducto`. Así divides una UI grande en piezas pequeñas, cada una con una responsabilidad, fáciles de entender y reutilizar.

#### Ejemplos

```mermaid
flowchart TD
  CAT["Catalogo"] --> T1["TarjetaProducto (Pro)"]
  CAT --> T2["TarjetaProducto (Básico)"]
```

```jsx
function Catalogo() {
  return (
    <section>
      <TarjetaProducto p={{ nombre: 'Plan Pro', precio: 30000 }} />
      <TarjetaProducto p={{ nombre: 'Plan Básico', precio: 12000 }} />
    </section>
  );
}
```

```salida
<section><div class="card"><h3>Plan Pro</h3><p>$30000</p></div><div class="card"><h3>Plan Básico</h3><p>$12000</p></div></section>
```

![Captura real (tema 3): el componente Catalogo renderizado — dos TarjetaProducto («Plan Pro · $30000» y «Plan Básico · $12000»).](./figures/m01-tema3.png)

Catalogo compone dos TarjetaProducto: cada dato produce su propia tarjeta.


#### Comprueba que funciona

`Catalogo` pintó dos `TarjetaProducto`, cada una con sus props. El árbol de componentes resultante es el que React mantiene y actualiza. Componer piezas pequeñas es lo que hace manejable una app grande: cambias `TarjetaProducto` una vez y cambia en todos lados.

## Qué sigue

En el **Módulo 2** tus componentes cobran vida con **estado**: datos que cambian al interactuar y repintan la pantalla, con el hook `useState`.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: re1-props
pregunta: Las props que recibe un componente son...
opciones:
- Modificables dentro del componente
- [x] De solo lectura: el componente no las cambia
- Variables globales
- Estado interno
pista: Si algo cambia, viene del estado, no de las props.
paso: Un componente usa sus props para pintar.
paso: No las modifica; son de solo lectura y predecibles.
```

```practica
id: re1-classname
pregunta: En JSX, para poner una clase CSS se escribe el atributo...
texto: className
pista: class es palabra reservada en JavaScript.
paso: No se puede usar class directamente en JSX.
paso: Se usa className, que React traduce a class en el HTML.
```
