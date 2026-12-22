# Módulo 5: Maquetación de componentes

**Objetivo:** acomodar el contenido de tus componentes con CSS: medir cajas con el modelo de caja, poner elementos en fila o en columna con Flexbox, armar cuadrículas con CSS Grid, adaptar la página al celular con unidades y media queries, y reutilizar valores con variables CSS.

**Vienes de:** [Módulo 4: Componentes Standalone](/curso/angular/4).

**Sigues con:** [Módulo 6: Plantillas y Data Binding](/curso/angular/6).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

Cada ejemplo trae el código completo de cada archivo que cambia: cópialo en tu proyecto `mi-primera-app` (capítulo 0), guarda y tu página debe verse como el resultado. El resultado muestra el contenido; el texto de abajo dice cómo queda acomodado, porque eso lo decide el CSS.

## Aprende construyendo

### Tema 1: Modelo de caja (box model) · Básico · 20 min

#### Explicación

En CSS cada elemento es una caja de cuatro capas, de adentro hacia afuera: el **contenido** (content), el **relleno** (padding), el **borde** (border) y el **margen** (margin). El padding separa el contenido del borde; el margin separa la caja de sus vecinas. Ojo: `width` mide solo el contenido, así que el padding y el borde se suman al ancho total.

#### Ejemplos

```animacion
a05-modelo-caja
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `width` | Fija el ancho del contenido | Sin él, la caja ocupa todo el ancho disponible |
| `padding` y `border` | Dan aire y marco a la caja; por defecto se suman al ancho | Con `content-box`, una caja de 200 px termina midiendo 240 px |
| `box-sizing: border-box` | Mete padding y borde dentro del ancho declarado | Los cálculos de ancho no cuadran y las columnas se desbordan |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Cuánto mide de verdad una caja**

Una caja de 200 px de ancho con relleno y borde. En este capítulo todo va en `App`, con este `app.ts`.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-root',
  styleUrl: './app.css',
  // Este capítulo solo cambia app.html y app.css; la clase queda igual
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<div class="caja">Pan de bono</div>
```

`src/app/app.css`

```css
.caja {
  /* width mide solo el contenido: el ancho total es 200 + 2×16 de padding + 2×4 de borde = 240px */
  width: 200px;
  padding: 16px;
  border: 4px solid tan;
}
```

```resultado
<div class="caja">Pan de bono</div>
```

En el navegador la caja mide 240 px de ancho: 200 de contenido, 16 + 16 de padding y 4 + 4 de borde. Compruébalo en F12 → Elements pasando el mouse por la caja.

**Ejemplo 2 · box-sizing: border-box**

La misma caja, con una línea más. `app.html` queda igual que en el ejemplo 1.

`src/app/app.css`

```css
.caja {
  width: 200px;
  padding: 16px;
  border: 4px solid tan;
  /* border-box: el padding y el borde caben dentro de los 200px */
  box-sizing: border-box;
}
```

```resultado
<div class="caja">Pan de bono</div>
```

Ahora la caja mide 200 px en total y el contenido se encoge a 160. Con `border-box`, `width` incluye el padding y el borde.

**Ejemplo 3 · El margen entre dos cajas**

Dos cajas, cada una con `margin: 24px`.

`src/app/app.html`

```html
<div class="caja">Pan de bono</div>
<div class="caja">Almojábana</div>
```

`src/app/app.css`

```css
.caja {
  width: 200px;
  padding: 16px;
  border: 4px solid tan;
  /* margin es espacio por fuera del borde; no cambia el tamaño de la caja */
  margin: 24px;
}
```

```resultado
<div class="caja">Pan de bono</div>
<div class="caja">Almojábana</div>
```

Entre las dos cajas quedan 24 px, no 48: cuando una caja va encima de otra, sus márgenes de arriba y abajo se juntan y gana el mayor.

#### Comprueba que funciona

1. Copia los tres archivos del ejemplo 1 y guarda. Abre F12 → Elements y pasa el mouse por `<div class="caja">`. Debes ver: un ancho de `240` px (200 de contenido, 32 de padding y 8 de borde).
2. Agrega `box-sizing: border-box;` como en el ejemplo 2, guarda y repite. Debes ver: un ancho de `200` px.
3. Copia el ejemplo 3 y guarda. Debes ver: «Pan de bono» y «Almojábana» en dos cajas, una encima de la otra, separadas por 24 px (el mismo espacio que queda arriba de la primera), no por 48.

4. **Rompe y comprueba · 2 min:** en el ejemplo 2 escribe `box-sizing: borderbox;` (sin guion) y guarda. Debes ver: en F12, la caja vuelve a medir `240` px. El navegador descarta en silencio una propiedad con valor inválido; no sale ningún error. Corrige a `border-box` y vuelve a `200`.

**Si no ves eso:** la caja ocupa todo el ancho de la página → el CSS no se aplica: revisa que `app.ts` tenga `styleUrl: './app.css'` y que la clase en el HTML diga `caja`, igual que en el CSS. En el paso 2 sigue en 240 → la línea quedó fuera de las llaves de `.caja`.

### Tema 2: Flexbox: display: flex y flex-direction · Básico · 20 min

#### Explicación

**Flexbox** acomoda elementos en una sola dirección: en fila o en columna. Se activa en el **contenedor** con `display: flex`, y sus **hijos directos** pasan a acomodarse uno al lado del otro. `flex-direction` elige la dirección (`row`, fila; `column`, columna) y `gap` deja un espacio fijo entre ellos.

#### Ejemplos

```animacion
a05-flexbox
```

![Captura real: con display: flex en .vitrina, los tres productos quedan en una fila con 12 px entre ellos](./figures/m05-vitrina-flex.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `display: flex` en el contenedor | Convierte a sus hijos directos en elementos flexibles | Los hijos quedan uno debajo del otro, como bloques normales |
| `flex-direction` | Elige la dirección: fila o columna | No habría forma de apilar sin quitar flex |
| `gap` | Separa los hijos sin márgenes | Habría que poner márgenes y quitar el del último |


Más ejemplos, de a un escalón:

**Ejemplo 1 · La vitrina en fila**

Tres productos dentro de un contenedor flex. `app.ts` es el del tema 1.

`src/app/app.html`

```html
<!-- Contenedor: sus hijos directos son los que se acomodan con flex -->
<div class="vitrina">
  <div class="producto">Pan de bono</div>
  <div class="producto">Almojábana</div>
  <div class="producto">Mantecada</div>
</div>
```

`src/app/app.css`

```css
.vitrina {
  /* flex pone los hijos en fila */
  display: flex;
  /* gap separa los hijos sin usar margin */
  gap: 12px;
}

.producto {
  padding: 8px;
  border: 2px solid tan;
}
```

```resultado
<div class="vitrina">
  <div class="producto">Pan de bono</div>
  <div class="producto">Almojábana</div>
  <div class="producto">Mantecada</div>
</div>
```

Los tres quedan en una fila, a la misma altura, separados 12 px. Cada uno mide lo que necesita su texto. Sin `display: flex`, cada `div` ocuparía todo el ancho y quedarían uno debajo del otro.

**Ejemplo 2 · En columna**

Una línea más en `.vitrina`. `app.html` queda igual que en el ejemplo 1.

`src/app/app.css`

```css
.vitrina {
  display: flex;
  /* column cambia la dirección: los hijos quedan uno debajo del otro */
  flex-direction: column;
  gap: 12px;
}

.producto {
  padding: 8px;
  border: 2px solid tan;
}
```

```resultado
<div class="vitrina">
  <div class="producto">Pan de bono</div>
  <div class="producto">Almojábana</div>
  <div class="producto">Mantecada</div>
</div>
```

Ahora van uno debajo del otro, con 12 px entre cada uno: `gap` funciona en las dos direcciones.

**Ejemplo 3 · Que bajen cuando no caben**

Cada producto pide 150 px y la ventana mide 400 px. `app.html` queda igual que en el ejemplo 1.

`src/app/app.css`

```css
.vitrina {
  display: flex;
  /* wrap deja que los productos bajen a otra línea si no caben */
  flex-wrap: wrap;
  gap: 12px;
}

.producto {
  /* Ancho fijo para ver cuándo deja de caber uno más */
  width: 150px;
  padding: 8px;
  border: 2px solid tan;
}
```

```resultado
<div class="vitrina">
  <div class="producto">Pan de bono</div>
  <div class="producto">Almojábana</div>
  <div class="producto">Mantecada</div>
</div>
```

Dos productos quedan arriba y la Mantecada baja a una segunda fila; los tres conservan su ancho (170 px con relleno y borde). Sin `flex-wrap: wrap`, los tres se aprietan en una fila de 120 px cada uno.

#### Comprueba que funciona

1. Copia el `app.html` y el `app.css` del ejemplo 1 y guarda. Debes ver: «Pan de bono», «Almojábana» y «Mantecada» en una sola fila, cada uno con su borde.
2. Agrega `flex-direction: column;` como en el ejemplo 2. Debes ver: los tres uno debajo del otro, separados por el mismo espacio.
3. Copia el CSS del ejemplo 3, abre F12, toca el ícono de celular (Ctrl + Shift + M) y escribe 400 en el ancho. Debes ver: dos productos arriba y la Mantecada sola en una segunda fila.

4. **Rompe y comprueba · 2 min:** en el ejemplo 1 pasa `display: flex;` de `.vitrina` a `.producto` y guarda. Debes ver: los tres productos uno debajo del otro (en el navegador quedaron a 8, 46 y 84 px del borde superior, en vez de los tres a 8 px). `display: flex` organiza a los hijos del elemento que lo tiene, no al elemento mismo. Devuélvelo a `.vitrina` y vuelven a la fila.

**Si no ves eso:** los tres salen uno debajo del otro en el paso 1 → `display: flex` quedó en `.producto` y no en `.vitrina`; va en el contenedor. En el paso 3 los tres siguen en una fila → falta `flex-wrap: wrap` o la ventana es más ancha que 400 px.

### Tema 3: Flexbox: justify-content y align-items · Básico · 20 min

#### Explicación

`justify-content` reparte los hijos a lo largo del **eje principal**: en una fila, de izquierda a derecha. `align-items` los alinea en el **eje cruzado**: en una fila, de arriba abajo. Para ver el efecto de `align-items`, el contenedor necesita ser más alto que sus hijos.

#### Ejemplos

```animacion
a05-flex-alinear
```

![Captura real: el título centrado a lo ancho y a lo alto dentro de la franja crema de 200 px](./figures/m05-portada-centrada.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `justify-content` | Reparte o centra en el eje principal (horizontal en una fila) | El contenido queda pegado a la izquierda |
| `align-items` | Centra o alinea en el eje cruzado (vertical en una fila) | El contenido queda pegado arriba |
| `height` del contenedor | Da espacio vertical en el cual centrar | Sin altura, no hay espacio sobrante y el centrado vertical no se nota |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Centrar algo en el medio exacto**

Un título en una franja de 200 px de alto. `app.ts` es el del tema 1.

`src/app/app.html`

```html
<!-- La portada centra su único hijo, el título -->
<div class="portada">
  <h1>Panadería La Espiga</h1>
</div>
```

`src/app/app.css`

```css
.portada {
  display: flex;
  /* justify-content centra en el eje principal (horizontal en fila) */
  justify-content: center;
  /* align-items centra en el eje cruzado (vertical) */
  align-items: center;
  /* Sin altura no habría espacio vertical que centrar */
  height: 200px;
  background: cornsilk;
}
```

```resultado
<div class="portada">
  <h1>Panadería La Espiga</h1>
</div>
```

El título queda en el centro de la franja crema, a lo ancho (`justify-content`) y a lo alto (`align-items`).

**Ejemplo 2 · Nombre a un lado, menú al otro**

Un encabezado con dos hijos.

`src/app/app.html`

```html
<!-- Dos hijos: la marca a la izquierda y el menú a la derecha -->
<header class="encabezado">
  <strong>La Espiga</strong>
  <nav>Inicio · Productos · Pedidos</nav>
</header>
```

`src/app/app.css`

```css
.encabezado {
  display: flex;
  /* space-between empuja el primer hijo al inicio y el último al final */
  justify-content: space-between;
  align-items: center;
}
```

```resultado
<header class="encabezado">
  <strong>La Espiga</strong>
  <nav>Inicio · Productos · Pedidos</nav>
</header>
```

El nombre queda pegado a la izquierda y el menú pegado a la derecha. `space-between` pone todo el espacio libre entre los hijos.

#### Comprueba que funciona

1. Copia el ejemplo 1 y guarda. Debes ver: «Panadería La Espiga» en el centro de una franja crema, tanto a lo ancho como a lo alto.
2. Copia el ejemplo 2 y guarda. Debes ver: «La Espiga» pegado a la izquierda y «Inicio · Productos · Pedidos» pegado a la derecha, en la misma línea.

3. **Rompe y comprueba · 2 min:** en el ejemplo 1 borra `height: 200px;` y guarda. Debes ver: la franja crema se encoge a la altura del título (en el navegador, 80 px en vez de 200): `align-items: center` sigue ahí, pero ya no hay espacio que repartir. Devuelve la altura y el título queda otra vez en el medio.

**Si no ves eso:** en el paso 1 el título queda centrado a lo ancho pero pegado arriba → falta `height: 200px` (sin altura extra no hay dónde centrar) o `align-items: center`. En el paso 2 el menú sale debajo del nombre → la clase del `<header>` no coincide con `.encabezado`.

### Tema 4: CSS Grid · Básico · 20 min

#### Explicación

**CSS Grid** acomoda elementos en filas y columnas a la vez, como una cuadrícula. Se activa con `display: grid`, y `grid-template-columns` dice cuántas columnas hay y cuánto mide cada una. La unidad **fr** reparte el espacio libre: `1fr 1fr` son dos columnas iguales; `2fr 1fr`, una el doble de ancha que la otra.

#### Ejemplos

```animacion
a05-grid
```

![Captura real: tres columnas iguales con grid; «Roscón» pasa solo a la segunda fila](./figures/m05-catalogo-grid.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `display: grid` | Organiza a los hijos en filas y columnas a la vez | Los productos quedan apilados uno sobre otro |
| `grid-template-columns` | Define cuántas columnas hay y cuánto mide cada una | Sin columnas definidas, todo cae en una sola |
| `repeat(auto-fill, minmax(150px, 1fr))` | Pone tantas columnas como quepan, sin media queries | Con un número fijo, en un celular las columnas quedan demasiado angostas |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El catálogo de la panadería**

Cuatro productos en tres columnas. `app.ts` es el del tema 1.

`src/app/app.html`

```html
<!-- Cuatro productos para ver cómo el cuarto pasa a la siguiente fila -->
<div class="catalogo">
  <div class="producto">Pan de bono</div>
  <div class="producto">Almojábana</div>
  <div class="producto">Mantecada</div>
  <div class="producto">Roscón</div>
</div>
```

`src/app/app.css`

```css
.catalogo {
  /* grid organiza en filas y columnas a la vez */
  display: grid;
  /* Tres columnas iguales; 1fr es una fracción del espacio libre */
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.producto {
  padding: 8px;
  border: 2px solid tan;
}
```

```resultado
<div class="catalogo">
  <div class="producto">Pan de bono</div>
  <div class="producto">Almojábana</div>
  <div class="producto">Mantecada</div>
  <div class="producto">Roscón</div>
</div>
```

Tres columnas iguales de 320 px; el Roscón baja solo a la segunda fila, en la primera columna. `repeat(3, 1fr)` es lo mismo que `1fr 1fr 1fr`.

**Ejemplo 2 · Tantas columnas como quepan**

Solo cambia la línea de columnas. `app.html` queda igual que en el ejemplo 1.

`src/app/app.css`

```css
.catalogo {
  display: grid;
  /* Tantas columnas como quepan, cada una de mínimo 150px; se adapta sola al ancho */
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 12px;
}

.producto {
  padding: 8px;
  border: 2px solid tan;
}
```

```resultado
<div class="catalogo">
  <div class="producto">Pan de bono</div>
  <div class="producto">Almojábana</div>
  <div class="producto">Mantecada</div>
  <div class="producto">Roscón</div>
</div>
```

`minmax(150px, 1fr)` pide columnas de al menos 150 px; `auto-fill`, tantas como quepan. En la ventana de 1000 px caben seis columnas de 154 px (los cuatro productos quedan en una fila); a 400 px, solo dos.

#### Comprueba que funciona

1. Copia el ejemplo 1 y guarda. Debes ver: «Pan de bono», «Almojábana» y «Mantecada» en una fila de tres columnas iguales, y «Roscón» solo debajo, en la primera columna.
2. Cambia la línea de columnas por la del ejemplo 2 y guarda. Debes ver: en una ventana ancha, los cuatro productos en una sola fila. Con F12 en modo celular a 400 px, solo dos por fila.

3. **Rompe y comprueba · 2 min:** en el ejemplo 1 pasa `display: grid;` y `grid-template-columns` de `.catalogo` a `.producto` y guarda. Debes ver: los cuatro productos en una sola columna. Igual que flex, grid organiza a los hijos del contenedor; ponerlo en cada producto no los acomoda entre sí. Devuélvelo a `.catalogo` y vuelven las tres columnas.

**Si no ves eso:** salen los cuatro uno debajo del otro → falta `display: grid` en `.catalogo` o la clase del `div` está mal escrita. En el paso 2 nada cambia → escribiste `auto-fill` o `minmax` con un error; cópialos tal cual, con la coma dentro de `minmax(150px, 1fr)`.

### Tema 5: Unidades: px, %, rem y vw · Básico · 15 min

#### Explicación

Una **unidad** dice en qué se mide un tamaño. `px` (píxeles) es fijo. `%` es relativo al contenedor: `50%` es la mitad de su ancho. `rem` es relativo al tamaño de letra de la página, 16 px por defecto: `1.5rem` son 24 px. `vw` es relativo a la ventana: `1vw` es el 1 % de su ancho.

#### Ejemplos

```animacion
a05-unidades
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `px` | Medida fija | No se adapta al tamaño de la pantalla ni del contenedor |
| `%` | Relativo al ancho del contenedor padre | Un elemento dentro de una columna se desbordaría si se midiera por la ventana |
| `rem` y `vw` | `rem` sigue el tamaño de letra raíz; `vw`, el ancho de la ventana | Habría que recalcular tamaños a mano para cada pantalla |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un aviso de media página**

`app.ts` es el del tema 1.

`src/app/app.html`

```html
<div class="aviso">Envío gratis desde 50.000</div>
```

`src/app/app.css`

```css
.aviso {
  /* Porcentaje: relativo al ancho del contenedor padre */
  width: 50%;
  /* rem: relativo al tamaño de letra raíz (normalmente 16px) */
  font-size: 1.5rem;
  background: cornsilk;
}
```

```resultado
<div class="aviso">Envío gratis desde 50.000</div>
```

La página tiene 984 px de ancho útil y el aviso mide 492: la mitad. Su letra mide 24 px (1,5 × 16).

**Ejemplo 2 · % contra vw**

Dos cajas dentro de una columna de 400 px: una mide `50%` y la otra `50vw`.

`src/app/app.html`

```html
<div class="columna">
  <!-- Mide la mitad de la columna… -->
  <div class="porcentaje">50%</div>
  <!-- …y esta la mitad de la ventana, aunque se salga de la columna -->
  <div class="ventana">50vw</div>
</div>
```

`src/app/app.css`

```css
.columna {
  width: 400px;
  border: 2px solid tan;
}

.porcentaje {
  /* 50 % de los 400px de .columna = 200px */
  width: 50%;
  background: cornsilk;
}

.ventana {
  /* vw = 1 % del ancho de la ventana; ignora al contenedor */
  width: 50vw;
  background: lightblue;
}
```

```resultado
<div class="columna">
  <div class="porcentaje">50%</div>
  <div class="ventana">50vw</div>
</div>
```

La de `50%` mide 200 px, la mitad de la columna. La de `50vw` mide 500 px, la mitad de la ventana, y se sale de la columna. `%` se ajusta al contenedor; `vw`, no.

#### Comprueba que funciona

1. Copia el ejemplo 1 y guarda. Abre F12 → Elements y pasa el mouse por el aviso. Debes ver: que ocupa la mitad del ancho de la página (en el ejemplo, `492` de 984 px) y la letra más grande que la normal.
2. Copia el ejemplo 2 y guarda. Pasa el mouse por cada caja. Debes ver: la de «50%» con `200` px y la de «50vw» más ancha, saliéndose del borde de la columna.

3. **Rompe y comprueba · 2 min:** en el ejemplo 2 cambia `50vw` por `50%` en `.ventana` y guarda. Debes ver: las dos cajas miden lo mismo, `200` px. Ahora las dos se miden contra la columna de 400 px y ninguna contra la ventana. Vuelve a `50vw` y la segunda se ensancha otra vez.

**Si no ves eso:** el aviso ocupa todo el ancho → el `%` quedó pegado a otra cosa o falta; debe ser `width: 50%;`. En el paso 2 las dos cajas miden igual → la segunda dice `50%` en vez de `50vw`.

### Tema 6: Media queries (diseño responsive) · Intermedio · 20 min

#### Explicación

Una **media query** (`@media`) aplica reglas solo cuando la pantalla cumple una condición, como `max-width: 600px`: «600 px de ancho o menos». Con ellas se hace el **diseño responsive**, una misma página que se acomoda al celular y al computador. Dentro del CSS de un componente funcionan igual que en cualquier otro CSS.

#### Ejemplos

```animacion
a05-media-queries
```

![Captura real a 1000 px de ancho: el catálogo en tres columnas](./figures/m05-media-ancho.png)

![Captura real a 400 px de ancho: la media query deja una sola columna](./figures/m05-media-celular.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `@media (max-width: 600px)` | Aplica reglas solo en pantallas de 600 px o menos | La página se vería igual en el celular y en el computador |
| Regla dentro de la media query | Reemplaza la regla general solo en esa condición | No habría forma de cambiar las columnas según el tamaño |
| Vista de celular de F12 (Ctrl + Shift + M) | Permite probar otros anchos sin otro dispositivo | Habría que abrir la página en un teléfono para comprobar |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Una columna en el celular**

El catálogo del tema 4, ejemplo 1, con una media query al final. `app.html` es el de ese ejemplo:

`src/app/app.html`

```html
<div class="catalogo">
  <div class="producto">Pan de bono</div>
  <div class="producto">Almojábana</div>
  <div class="producto">Mantecada</div>
  <div class="producto">Roscón</div>
</div>
```

`src/app/app.css`

```css
.catalogo {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.producto {
  padding: 8px;
  border: 2px solid tan;
}

/* Media query: estas reglas solo aplican en pantallas de hasta 600px */
@media (max-width: 600px) {
  .catalogo {
    /* En celular, una sola columna */
    grid-template-columns: 1fr;
  }
}
```

```resultado
<div class="catalogo">
  <div class="producto">Pan de bono</div>
  <div class="producto">Almojábana</div>
  <div class="producto">Mantecada</div>
  <div class="producto">Roscón</div>
</div>
```

A 1000 px de ancho hay tres columnas; a 400 px, una sola. Para probarlo, abre F12, toca el ícono de celular (Ctrl + Shift + M) y escribe 400 en el ancho.

**Ejemplo 2 · Primero el celular**

Lo mismo, escrito al revés: una columna por defecto y tres cuando hay espacio.

`src/app/app.css`

```css
.catalogo {
  display: grid;
  /* Mobile first: el estilo base es el de celular… */
  grid-template-columns: 1fr;
  gap: 12px;
}

.producto {
  padding: 8px;
  border: 2px solid tan;
}

/* …y la media query agrega columnas cuando hay espacio */
@media (min-width: 601px) {
  .catalogo {
    grid-template-columns: repeat(3, 1fr);
  }
}
```

```resultado
<div class="catalogo">
  <div class="producto">Pan de bono</div>
  <div class="producto">Almojábana</div>
  <div class="producto">Mantecada</div>
  <div class="producto">Roscón</div>
</div>
```

Se ve igual que el ejemplo 1: tres columnas a 601 px o más, una a 600 px o menos. Así se escribe pensando primero en el celular («mobile first»).

#### Comprueba que funciona

1. Copia el CSS del ejemplo 1 (con el HTML del catálogo) y guarda, con la ventana ancha. Debes ver: tres columnas.
2. Abre F12, toca el ícono de celular (Ctrl + Shift + M) y escribe 400 en el ancho. Debes ver: una sola columna, con los cuatro productos uno debajo del otro.
3. Copia el CSS del ejemplo 2 y repite los pasos 1 y 2. Debes ver: lo mismo, tres columnas en ventana ancha y una a 400 px.

4. **Rompe y comprueba · 2 min:** en el ejemplo 1 cambia `max-width` por `min-width` y guarda, con la ventana ancha. Debes ver: una sola columna en la pantalla ancha (en el navegador, a 1000 px, quedó 1 columna en vez de 3): la regla ahora se aplica de 600 px para arriba. Vuelve a `max-width` y regresan las tres.

**Si no ves eso:** a 400 px siguen las tres columnas → la media query quedó con un error (falta una llave de cierre o el paréntesis de `(max-width: 600px)`); revisa que cada `{` tenga su `}`. Sigue igual → el modo celular no está activo: el ícono debe verse azul.

### Tema 7: Variables CSS (custom properties) · Intermedio · 15 min

#### Explicación

Una **variable CSS** (custom property) es un nombre que empieza con dos guiones, como `--color-marca`, y guarda un valor. `var(--color-marca)` lo lee. Las variables pasan de padres a hijos y atraviesan la encapsulación de Angular: un componente padre puede cambiar el color de un hijo sin tocar el CSS del hijo.

#### Ejemplos

```animacion
a05-variables
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `--color-marca` en `:root` | Guarda un valor en un solo lugar para toda la página | Cambiar el color de la marca exige editar cada regla |
| `var(--color-marca)` | Lee el valor guardado | El color se repetiría escrito a mano |
| Valor de respaldo (`var(--x, gray)`) | Se usa si la variable no existe | El estilo se pierde y queda el color por defecto |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un color de marca para toda la aplicación**

La variable se define en el CSS global y `App` la lee. `app.ts` es el del tema 1.

`src/styles.css`

```css
/* :root es el elemento raíz: la variable queda disponible en toda la página */
:root {
  /* Variable CSS (propiedad personalizada): empieza con -- */
  --color-marca: saddlebrown;
}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
```

`src/app/app.css`

```css
h1 {
  /* var() lee la variable; cambiar el color de marca exige editar una sola línea */
  color: var(--color-marca);
}
```

```resultado
<h1>Panadería La Espiga</h1>
```

El título sale café (`saddlebrown`). `:root` es la raíz de la página: lo que se define ahí lo pueden leer todos los componentes. Cambia el valor en `styles.css` y cambia en todos.

**Ejemplo 2 · Un valor de respaldo**

`styles.css` queda igual que en el ejemplo 1; se agrega un párrafo que usa una variable que nadie definió.

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<p>Pan fresco todos los días</p>
```

`src/app/app.css`

```css
h1 {
  color: var(--color-marca);
}

p {
  /* Si la variable no existe, usa el valor de respaldo (gray) */
  color: var(--color-texto, gray);
}
```

```resultado
<h1>Panadería La Espiga</h1>
<p>Pan fresco todos los días</p>
```

`--color-texto` no existe, así que se usa lo que va después de la coma: el párrafo sale gris. El respaldo evita que el estilo se pierda si alguien olvida definir la variable.

**Ejemplo 3 · El padre le cambia el color a un hijo**

La tarjeta del capítulo 4 lee `--color-marca` con respaldo café; `App` la cambia a verde en una sola tarjeta. Quita lo que agregaste a `styles.css` en el ejemplo 1. `app.ts` es el del capítulo 4, tema 5, ejemplo 1 (importa `TarjetaProducto`):

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { TarjetaProducto } from './tarjeta-producto/tarjeta-producto';

@Component({
  // Para usar <app-tarjeta-producto> en app.html, la tarjeta va en imports
  imports: [TarjetaProducto],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
```


`src/app/tarjeta-producto/tarjeta-producto.html`

```html
<h2>Pan de bono</h2>
<p>Precio: 2500</p>
```

`src/app/tarjeta-producto/tarjeta-producto.css`

```css
h2 {
  /* Las variables CSS sí atraviesan la encapsulación de componentes */
  color: var(--color-marca, saddlebrown);
}
```

`src/app/app.html`

```html
<app-tarjeta-producto />
<app-tarjeta-producto class="verde" />
```

`src/app/app.css`

```css
.verde {
  /* Redefinir la variable en un contenedor cambia el color solo dentro de él */
  --color-marca: green;
}
```

```resultado
<h2>Pan de bono</h2>
<p>Precio: 2500</p>
<h2>Pan de bono</h2>
<p>Precio: 2500</p>
```

El primer «Pan de bono» sale café y el segundo verde. La regla `.verde` es de `App`, pero la variable baja hasta el `h2` de la tarjeta: las variables atraviesan la encapsulación.

#### Comprueba que funciona

1. Copia el `styles.css`, el `app.html` y el `app.css` del ejemplo 1 y guarda. Debes ver: «Panadería La Espiga» en café. Cambia `saddlebrown` por otro color en `styles.css` y el título cambia.
2. Copia el ejemplo 2. Debes ver: el título café y «Pan fresco todos los días» en gris, por el respaldo.
3. Copia el ejemplo 3. Debes ver: dos «Pan de bono»: el primero café y el segundo verde.

4. **Rompe y comprueba · 2 min:** en el `app.css` del ejemplo 1 escribe `var(color-marca)`, sin los dos guiones, y guarda. Debes ver: el título en negro (en el navegador, `rgb(0, 0, 0)` en vez de `rgb(139, 69, 19)`, que es `saddlebrown`). Sin `--`, el navegador no lo reconoce como variable y descarta la regla sin avisar. Devuelve los guiones y vuelve el café.

**Si no ves eso:** el título sale negro en el paso 1 → el nombre de la variable no coincide; deben ser dos guiones y el mismo nombre en `:root` y en `var()`. En el paso 3 los dos salen verdes → olvidaste quitar la variable de `styles.css` o pusiste la clase `verde` en las dos etiquetas.

### Tema 8: El error más común · Básico · 15 min

#### Explicación

Darle borde, ancho o padding al `:host` sin `display: block`. Las etiquetas de los componentes, como `<app-tarjeta-producto>`, son **inline** por defecto: se comportan como un pedazo de texto, igual que un `<span>`. Por eso el navegador ignora `width` y parte el borde en pedazos.

#### Ejemplos

```animacion
a05-host-inline
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `display` de un componente | Las etiquetas de componentes son `inline` por defecto | `width`, `padding` y borde se comportan como en un texto |
| `display: block` en `:host` | Hace que la tarjeta sea una caja completa | El borde se parte en pedazos y el ancho se ignora |
| `getComputedStyle(…).display` | Dice en la consola qué `display` tiene de verdad el elemento | Habría que adivinar por qué el borde se ve raro |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El error: borde y ancho sin display: block**

La tarjeta del capítulo 4 con borde, relleno y 200 px de ancho en su `:host`. `app.ts` es el del capítulo 4, tema 5, ejemplo 1:

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { TarjetaProducto } from './tarjeta-producto/tarjeta-producto';

@Component({
  // Para usar <app-tarjeta-producto> en app.html, la tarjeta va en imports
  imports: [TarjetaProducto],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
```


`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<app-tarjeta-producto />
```

`src/app/tarjeta-producto/tarjeta-producto.html`

```html
<h2>Pan de bono</h2>
<p>Precio: 2500</p>
```

`src/app/tarjeta-producto/tarjeta-producto.css`

```css
/* Sin display, la etiqueta del componente es inline y el ancho no se aplica */
:host {
  border: 2px solid tan;
  padding: 8px;
  width: 200px;
}
```

```salida
Consola del navegador (F12):
> getComputedStyle(document.querySelector('app-tarjeta-producto')).display
< 'inline'
> document.querySelector('app-tarjeta-producto').getClientRects().length
< 3
```

```resultado
<h1>Panadería La Espiga</h1>
<h2>Pan de bono</h2>
<p>Precio: 2500</p>
```

No sale ningún error en la terminal: el problema se ve. La etiqueta es `inline`, el borde se parte en 3 pedazos y la tarjeta ocupa todo el ancho (984 px), no 200.

**Ejemplo 2 · El arreglo**

Una línea al comienzo del `:host`. Los demás archivos quedan igual que en el ejemplo 1.

`src/app/tarjeta-producto/tarjeta-producto.css`

```css
:host {
  /* display: block hace que width, padding y borde funcionen como en un div */
  display: block;
  border: 2px solid tan;
  padding: 8px;
  width: 200px;
}
```

```resultado
<h1>Panadería La Espiga</h1>
<h2>Pan de bono</h2>
<p>Precio: 2500</p>
```

Ahora es una sola caja: el borde rodea toda la tarjeta y mide 220 px (200 de contenido, 8 + 8 de relleno y 2 + 2 de borde).

**Ejemplo 3 · Por qué a veces no se nota**

La tarjeta sin `display: block` (el CSS del ejemplo 1), pero dentro de un contenedor flex.

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<!-- La tarjeta queda dentro de un contenedor flex -->
<div class="fila">
  <app-tarjeta-producto />
</div>
```

`src/app/app.css`

```css
.fila {
  /* Como hijo de flex, la tarjeta respeta su ancho aunque no tenga display: block */
  display: flex;
}
```

```resultado
<h1>Panadería La Espiga</h1>
<div class="fila">
  <h2>Pan de bono</h2>
  <p>Precio: 2500</p>
</div>
```

Dentro de un `display: flex` (o `grid`), cada hijo pasa a ser una caja: la tarjeta mide 220 px aunque falte `display: block`. Si la mueves a otra página sin flex, el error aparece. Por eso escribe `display: block` en el `:host` de todo componente al que le des borde, ancho o margen.

#### Comprueba que funciona

1. Copia los archivos del ejemplo 1 y guarda. En la consola (F12) escribe `getComputedStyle(document.querySelector('app-tarjeta-producto')).display`. Debes ver: `'inline'`, y en la página un borde partido, no una caja de 200 px.
2. Agrega `display: block;` como en el ejemplo 2 y guarda. Debes ver: un solo borde que rodea título y precio; al repetir el comando de la consola, ya no dice `'inline'`.
3. Quita `display: block` y pon la tarjeta dentro de `.fila` como en el ejemplo 3. Debes ver: una sola caja otra vez, aunque falte `display: block`.

**Si no ves eso:** la consola responde `null` o un error al leer → la etiqueta no está en la página o se llama distinto; revisa `<app-tarjeta-producto />` en `app.html`. Nada cambia en el paso 2 → `tarjeta-producto.css` no se guardó.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng5-rem
pregunta: Si el tamaño de letra base es 16px, ¿a cuántos px equivale 1.5rem?
respuesta: 24
tolerancia: 0
pista: rem multiplica por el tamaño base de la página.
paso: 1rem es 16px.
paso: 1.5 por 16 da 24px.
```

```practica
id: ng5-boxmodel
pregunta: En el modelo de caja, ¿qué mide la propiedad width por sí sola?
opciones:
- El contenido más el padding más el borde
- [x] Solo el contenido
- El margen exterior
- Toda la ventana
pista: El padding y el borde se SUMAN aparte al ancho total.
paso: width mide únicamente la capa de contenido.
paso: El padding y el borde se agregan por fuera de ese ancho.
```

```practica
id: ng5-grid-fr
pregunta: Con grid-template-columns: 2fr 1fr, ¿cuántas veces más ancha es la primera columna que la segunda?
respuesta: 2
tolerancia: 0
pista: fr reparte el espacio libre en proporción a sus números.
paso: 2fr toma dos partes y 1fr toma una parte.
paso: La primera columna es 2 veces la segunda.
```
