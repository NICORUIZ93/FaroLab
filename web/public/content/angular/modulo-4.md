# Módulo 4: Componentes Standalone

**Objetivo:** crear componentes con `@Component`, decidir dónde va su HTML y su CSS, usarlos unos dentro de otros con `imports`, entender por qué el CSS de un componente no toca a los demás y leer el error NG8001.

**Vienes de:** [Módulo 3: Angular CLI y estructura del workspace standalone](/curso/angular/3).

**Sigues con:** [Módulo 5: Maquetación de componentes](/curso/angular/5).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

Cada ejemplo trae el código completo de cada archivo que cambia: cópialo en tu proyecto `mi-primera-app` (capítulo 0), guarda y tu página debe verse como el resultado.

## Aprende construyendo

### Tema 1: @Component · Básico · 15 min

#### Explicación

Un **componente** (component) es una pieza de la página con su propio HTML, su propio CSS y su propia lógica. Se escribe como una clase de TypeScript con el **decorador** `@Component` encima: un objeto con los datos que Angular necesita para dibujarla. La página principal es el componente `App`, en `src/app/app.ts`. En Angular 22 todos los componentes son standalone por defecto: cada uno dice qué usa (capítulo 3).

#### Ejemplos

```animacion
a04-component
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `@Component({ … })` | Convierte la clase en algo que Angular sabe dibujar | La clase es TypeScript normal y Angular no la reconoce como componente |
| `templateUrl` o `template` | Dice qué HTML dibuja el componente | Sin plantilla, el build falla con `NG2001` |
| `export class` | Permite importar el componente desde otros archivos | Ningún otro componente podría usarlo |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Tu primera página propia**

Reemplazas la página de bienvenida por un título. `app.ts` queda como lo creó `ng new`.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({ // Archivo que genera ng new: el decorador une la clase con su plantilla y sus estilos
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('mi-primera-app'); // title es un signal; en este capítulo se reemplaza por una propiedad simple
}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
```

```salida
$ ng build
▲ [WARNING] NG8113: All imports are unused [plugin angular-compiler]

    src/app/app.ts:5:2:
      5 │   imports: [RouterOutlet],
        ╵   ~~~~~~~
```

```resultado
<h1>Panadería La Espiga</h1>
```

La página funciona; el aviso (WARNING) solo dice que `App` importa `RouterOutlet` y su HTML ya no lo usa.

**Ejemplo 2 · App limpio, sin el aviso**

Quitas lo que sobra de `app.ts`. `app.html` queda igual que en el ejemplo 1.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';

@Component({
  imports: [], // Sin imports: la plantilla de este capítulo solo usa HTML normal
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html', // La plantilla vive en un archivo aparte (app.html)
})
export class App {}
```

```resultado
<h1>Panadería La Espiga</h1>
```

`ng build` ya no muestra avisos. Este `app.ts` es el punto de partida de todo el capítulo: `imports` es lo que usa su HTML (tema 5), `selector` su etiqueta (tema 4), `styleUrl` y `templateUrl` dónde están su CSS y su HTML (temas 2 y 3).

#### Comprueba que funciona

1. Deja `src/app/app.html` como en el ejemplo 1, guarda y ejecuta `ng build`. Debes ver: `▲ [WARNING] NG8113: All imports are unused`, y en `localhost:4200`, solo «Panadería La Espiga».
2. Cambia `src/app/app.ts` por el del ejemplo 2, guarda y ejecuta `ng build` otra vez. Debes ver: ya no aparece ningún `WARNING`, y la página sigue con «Panadería La Espiga».

3. **Rompe y comprueba · 2 min:** en `app.ts` borra la línea `templateUrl: './app.html',` y ejecuta `ng build`. Debes ver: `✘ [ERROR] NG2001: @Component is missing a template.`, que pide agregar `template` o `templateUrl`. Vuelve a poner la línea y el build termina bien.

**Si no ves eso:** la página sigue mostrando «Hello, mi-primera-app» → cambiaste otro archivo o no guardaste `app.html`; abre `src/app/app.html` y guarda con Ctrl + S. `ng build` dice que no encuentra el proyecto → la terminal está fuera de `mi-primera-app`; entra con `cd`.

### Tema 2: template y templateUrl · Básico · 15 min

#### Explicación

El HTML de un componente se llama su **plantilla** (template). Puede vivir en un archivo aparte, indicado con `templateUrl`, o dentro del mismo `.ts`, escrito entre comillas invertidas en `template`. Dentro de la plantilla, `{{ nombre }}` muestra el valor de un dato de la clase; el capítulo 6 lo explica a fondo.

#### Ejemplos

```animacion
a04-template
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `templateUrl` | Pone el HTML en un archivo aparte, cómodo para plantillas largas | Todo el HTML tendría que ir dentro de un texto en el `.ts` |
| `template` | Pone el HTML dentro del `.ts`, útil para plantillas cortas | Habría un archivo `.html` extra para dos líneas |
| `{{ nombre }}` | Muestra en el HTML un dato de la clase | El texto quedaría fijo y no cambiaría con los datos |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un dato de la clase en el HTML**

El nombre de la panadería pasa a la clase y el HTML lo muestra.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  nombre = 'Panadería La Espiga'; // Propiedad pública: la plantilla la muestra con {{ nombre }}
}
```

`src/app/app.html`

```html
<h1>{{ nombre }}</h1>
```

```resultado
<h1>Panadería La Espiga</h1>
```

Se ve igual que antes, pero el texto sale de la clase: cambia `nombre` y cambia la página.

**Ejemplo 2 · La plantilla dentro del .ts**

El mismo componente con `template` en vez de `templateUrl`, y un párrafo más.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-root',
  styleUrl: './app.css',
  template: ` // template en línea: el HTML va dentro del mismo archivo, útil para plantillas cortas
    <h1>{{ nombre }}</h1>
    <p>Pan fresco todos los días</p>
  `,
})
export class App {
  nombre = 'Panadería La Espiga'; // La plantilla en línea lee esta propiedad igual que un archivo .html
}
```

```resultado
<h1>Panadería La Espiga</h1>
<p>Pan fresco todos los días</p>
```

`app.html` ya no se usa: puedes borrarlo. Usa `template` o `templateUrl`, nunca los dos: con ambos, Angular dibujó el de `templateUrl` y no dio ningún aviso.

**Ejemplo 3 · Generar un componente con la plantilla adentro**

`ng g c` con dos opciones crea el componente sin `.html` ni `.css`.

```salida
$ ng g c aviso --inline-template --inline-style
CREATE src/app/aviso/aviso.spec.ts (525 bytes)
CREATE src/app/aviso/aviso.ts (192 bytes)
```

`src/app/aviso/aviso.ts`

```ts
import { Component } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-aviso',
  // Generado con --inline-style y --inline-template: estilos y plantilla en el .ts
  styles: ``,
  template: ` <p>aviso works!</p> `,
})
export class Aviso {}
```

Así lo deja la CLI: el HTML va en `template` y el CSS (vacío) en `styles`. En el tema 5 lo pondrás en la página.

#### Comprueba que funciona

1. Copia el `app.ts` y el `app.html` del ejemplo 1, guarda y cambia el texto de `nombre` por otro. Debes ver: el título de la página cambia al texto nuevo: sale de la clase.
2. Deja `nombre` como estaba, copia el `app.ts` del ejemplo 2 y guarda. Debes ver: «Panadería La Espiga» y debajo «Pan fresco todos los días».
3. Ejecuta `ng g c aviso --inline-template --inline-style`. Debes ver: solo dos líneas `CREATE`: `aviso.spec.ts` y `aviso.ts`.

4. **Rompe y comprueba · 2 min:** en el `app.ts` del ejemplo 1 agrega, además de `templateUrl`, la línea `template: '<h1>Hola</h1>',` y guarda. Debes ver: la página sigue mostrando lo de `app.html` y no aparece ningún aviso; Angular no te advierte que escribiste las dos. Deja solo una de las dos opciones.

**Si no ves eso:** la página muestra literalmente `{{ nombre }}` en vez del texto → escribiste mal las llaves o el nombre; deben ser dos llaves a cada lado y el mismo nombre de la clase. En el paso 2 no aparece el párrafo → dejaste `templateUrl` además de `template`; con los dos, Angular usa el archivo: borra `templateUrl`.

### Tema 3: styles y styleUrl · Básico · 15 min

#### Explicación

El CSS de un componente va en el archivo que indica `styleUrl` o dentro del `.ts`, en `styles`, entre comillas invertidas. Ese CSS solo afecta al HTML de ese componente (tema 6). Los estilos para toda la aplicación, como la letra de todo el sitio, van en `src/styles.css`.

#### Ejemplos

```animacion
a04-styles
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `styleUrl` | Conecta un archivo CSS solo para este componente | Los estilos tendrían que ir en `styles.css` y afectarían a toda la página |
| `styles` | Pone el CSS dentro del `.ts` | Habría un archivo aparte para pocas reglas |
| `src/styles.css` | Estilos globales para toda la app | No habría un lugar para la letra o los colores generales |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Color para el título**

`app.ts` es el del tema 1, ejemplo 2 (con `styleUrl: './app.css'`).

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<p>Pan fresco todos los días</p>
```

`src/app/app.css`

```css
/* Estilo del componente: solo afecta los h1 de la plantilla de App */
h1 {
  color: brown;
}
```

```resultado
<h1>Panadería La Espiga</h1>
<p>Pan fresco todos los días</p>
```

En tu página el título sale café (`brown`) y el párrafo sigue negro: la regla solo nombra `h1`.

**Ejemplo 2 · El CSS dentro del .ts**

El mismo color, escrito en `styles`. `app.html` queda igual que en el ejemplo 1 y `app.css` ya no se usa.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-root',
  styles: ` // styles en línea: mismo efecto que app.css, pero dentro del .ts
    h1 {
      color: brown;
    }
  `,
  templateUrl: './app.html', // Se puede mezclar: estilos en línea y plantilla en archivo
})
export class App {}
```

```resultado
<h1>Panadería La Espiga</h1>
<p>Pan fresco todos los días</p>
```

El título sigue café. `styles` sirve para CSS corto; si crece, vuelve a `styleUrl`.

**Ejemplo 3 · CSS para toda la aplicación**

Con los archivos del ejemplo 1, cambias la letra de todo el sitio desde `src/styles.css`.

`src/styles.css`

```css
/* styles.css es global: afecta a toda la página, no a un solo componente */
body {
  font-family: sans-serif;
}
```

```resultado
<h1>Panadería La Espiga</h1>
<p>Pan fresco todos los días</p>
```

Todo el texto pasa a una letra sin remates (`sans-serif`), en todos los componentes. El título sigue café, porque eso lo dice `app.css`.

#### Comprueba que funciona

1. Copia el `app.html` y el `app.css` del ejemplo 1 y guarda. Debes ver: «Panadería La Espiga» en café y «Pan fresco todos los días» en negro.
2. Cambia `app.ts` por el del ejemplo 2 (con `styles`) y guarda. Debes ver: el título sigue café.
3. Vuelve al `app.ts` con `styleUrl` y pon el `body` del ejemplo 3 en `src/styles.css`. Debes ver: todo el texto cambia a una letra sin remates y el título sigue café.

4. **Rompe y comprueba · 2 min:** en `app.ts` cambia `styleUrl: './app.css'` por `styleUrl: './app.scss'` (un archivo que no existe) y ejecuta `ng build`. Debes ver: `✘ [ERROR] NG2008: Could not find stylesheet file './app.scss'.` Vuelve a `./app.css` y el build termina bien.

**Si no ves eso:** el título no se pone café → el `app.ts` no tiene `styleUrl: './app.css'` o la regla quedó en `src/styles.css` con un error de escritura; revisa que diga `color: brown;`. La letra no cambia en el paso 3 → pusiste la regla en `app.css`; la de `body` va en `src/styles.css`.

### Tema 4: selector · Básico · 10 min

#### Explicación

El **selector** es el nombre de la etiqueta del componente: donde Angular encuentra esa etiqueta, dibuja el componente. `ng generate component` lo arma con el prefijo `app-` y el nombre que le diste. La clase lleva el mismo nombre sin guiones y con mayúscula al inicio de cada palabra.

#### Ejemplos

```animacion
a04-selector
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `selector` | Es el nombre de la etiqueta con que se usa el componente | No habría forma de ponerlo en una plantilla |
| Prefijo `app-` | Evita chocar con etiquetas reales de HTML | Un nombre como `header` se confundiría con la etiqueta del navegador |
| Una etiqueta por uso | Cada `<app-tarjeta-producto />` crea una tarjeta independiente | Habría que copiar el HTML de la tarjeta cada vez |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Crear la tarjeta de producto**

En una terminal nueva (deja `npm start` corriendo), generas el componente.

```salida
$ ng g c tarjeta-producto
CREATE src/app/tarjeta-producto/tarjeta-producto.css (0 bytes)
CREATE src/app/tarjeta-producto/tarjeta-producto.spec.ts (596 bytes)
CREATE src/app/tarjeta-producto/tarjeta-producto.ts (224 bytes)
CREATE src/app/tarjeta-producto/tarjeta-producto.html (31 bytes)
```

`src/app/tarjeta-producto/tarjeta-producto.ts`

```ts
import { Component } from '@angular/core';

@Component({
  imports: [],
  // Selector con prefijo app-: evita chocar con etiquetas HTML reales
  selector: 'app-tarjeta-producto',
  styleUrl: './tarjeta-producto.css',
  templateUrl: './tarjeta-producto.html',
})
// Clase vacía por ahora: solo dibuja su plantilla
export class TarjetaProducto {}
```

`src/app/tarjeta-producto/tarjeta-producto.html`

```html
<p>tarjeta-producto works!</p>
```

Selector `app-tarjeta-producto`, clase `TarjetaProducto`: los dos salen del nombre que escribiste.

**Ejemplo 2 · La etiqueta, dos veces**

`App` usa la tarjeta (el `import` y `imports` se explican en el tema 5).

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { TarjetaProducto } from './tarjeta-producto/tarjeta-producto'; // Importar la clase del componente hijo

@Component({ // En imports (línea siguiente) va TarjetaProducto para poder usar <app-tarjeta-producto>
  imports: [TarjetaProducto],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1> <!-- Cada <app-tarjeta-producto> de abajo crea una tarjeta independiente -->
<app-tarjeta-producto />
<app-tarjeta-producto />
```

```resultado
<h1>Panadería La Espiga</h1>
<p>tarjeta-producto works!</p>
<p>tarjeta-producto works!</p>
```

Cada vez que escribes la etiqueta, Angular dibuja otra copia del componente.

**Ejemplo 3 · Otro selector, otra etiqueta**

Le cambias el selector a la tarjeta y usas la etiqueta nueva. `app.ts` queda igual que en el ejemplo 2.

`src/app/tarjeta-producto/tarjeta-producto.ts`

```ts
import { Component } from '@angular/core';

@Component({
  imports: [],
  // Se cambió el selector: ahora la etiqueta es <app-producto>
  selector: 'app-producto',
  styleUrl: './tarjeta-producto.css',
  templateUrl: './tarjeta-producto.html',
})
export class TarjetaProducto {}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<app-producto /> <!-- Las plantillas deben usar la etiqueta nueva -->
<app-producto />
```

```resultado
<h1>Panadería La Espiga</h1>
<p>tarjeta-producto works!</p>
<p>tarjeta-producto works!</p>
```

La etiqueta es lo que diga `selector`. Si cambias uno y no el otro, sale el error NG8001 (tema 8). Vuelve a dejar `app-tarjeta-producto` en los dos para seguir.

#### Comprueba que funciona

1. En una terminal nueva, ejecuta `ng g c tarjeta-producto`. Debes ver: cuatro líneas `CREATE src/app/tarjeta-producto/…`, y en `tarjeta-producto.ts`, `selector: 'app-tarjeta-producto'` y `export class TarjetaProducto {}`.
2. Copia el `app.ts` y el `app.html` del ejemplo 2 y guarda. Debes ver: «tarjeta-producto works!» dos veces.
3. Cambia el selector a `'app-producto'` y la etiqueta en `app.html`, como en el ejemplo 3. Debes ver: otra vez «tarjeta-producto works!» dos veces.

4. **Rompe y comprueba · 2 min:** en `tarjeta-producto.ts` cambia el selector a `'app-producto'`, pero deja `app.html` con `<app-tarjeta-producto />`, y ejecuta `ng build`. Debes ver: `✘ [ERROR] NG8001: 'app-tarjeta-producto' is not a known element:`. Al cambiar el selector hay que cambiar también cada etiqueta que lo usa. Devuelve el selector y el error desaparece.

**Si no ves eso:** la terminal muestra `NG8001` en el paso 3 → cambiaste el selector y no la etiqueta, o al revés; los dos deben decir lo mismo. La tarjeta sale una sola vez → escribiste la etiqueta una sola vez en `app.html`.

### Tema 5: imports · Básico · 20 min

#### Explicación

Para usar un componente dentro de otro, el que lo usa necesita dos cosas en su `.ts`: importar la clase con `import { … } from '…';` y agregarla a la lista `imports` de `@Component`. Después se escribe la etiqueta en su HTML. Así trabaja un **componente standalone**: cada uno declara lo que usa, sin un archivo central que los registre.

#### Ejemplos

```animacion
a04-imports
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `import { … } from './…'` | Trae la clase desde su archivo (TypeScript) | El compilador no encuentra la clase: `TS2307` o `TS2304` |
| `imports: [ … ]` del componente | Autoriza a la plantilla a usar esos componentes | La etiqueta no se reconoce: `NG8001` |
| Aviso `NG8113` | Señala imports que la plantilla no usa | Se cargaría código que nadie usa |


Más ejemplos, de a un escalón:

**Ejemplo 1 · La tarjeta dentro de App**

La tarjeta tal como la generó el tema 4 (selector `app-tarjeta-producto`).

Si en el ejemplo 3 del tema 4 la dejaste con el selector `app-producto`, devuélvela a como la generó la CLI:

`src/app/tarjeta-producto/tarjeta-producto.ts`

```ts
import { Component } from '@angular/core';

@Component({
  imports: [],
  // El selector original: es el que usan las plantillas de aquí en adelante
  selector: 'app-tarjeta-producto',
  styleUrl: './tarjeta-producto.css',
  templateUrl: './tarjeta-producto.html',
})
export class TarjetaProducto {}
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { TarjetaProducto } from './tarjeta-producto/tarjeta-producto';

@Component({ // El import no cambia: se importa la clase, no el selector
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

```resultado
<h1>Panadería La Espiga</h1>
<p>tarjeta-producto works!</p>
```

Línea 2: el `import` trae la clase desde su archivo (la ruta va sin `.ts`). Línea 5: `imports` le dice a Angular que el HTML de `App` puede usarla.

**Ejemplo 2 · Importar sin usar**

Agregas el `Aviso` del tema 2, con su texto y color, pero aún no escribes su etiqueta. `app.html` queda igual que en el ejemplo 1.

`src/app/aviso/aviso.ts`

```ts
import { Component } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-aviso',
  // Estilo en línea solo para este componente
  styles: `p { color: green; }`,
  // Plantilla en línea de una línea
  template: `<p>Hoy hay pan recién horneado</p>`,
})
export class Aviso {}
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { TarjetaProducto } from './tarjeta-producto/tarjeta-producto';
import { Aviso } from './aviso/aviso';

@Component({ // Un componente puede usar varios hijos: se listan todos en imports
  imports: [TarjetaProducto, Aviso],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
```

```salida
$ ng build
▲ [WARNING] NG8113: Aviso is not used within the template of App [plugin angular-compiler]

    src/app/app.ts:6:29:
      6 │   imports: [TarjetaProducto, Aviso],
        ╵                              ~~~~~
```

```resultado
<h1>Panadería La Espiga</h1>
<p>tarjeta-producto works!</p>
```

En la lista, los componentes van separados por coma. El aviso NG8113 dice que `Aviso` está importado y el HTML no lo usa.

**Ejemplo 3 · Usar los dos**

`app.ts` y `aviso.ts` quedan igual que en el ejemplo 2.

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<app-tarjeta-producto />
<app-aviso /> <!-- Componentes hermanos dentro de la misma plantilla -->
```

```resultado
<h1>Panadería La Espiga</h1>
<p>tarjeta-producto works!</p>
<p>Hoy hay pan recién horneado</p>
```

El aviso NG8113 desaparece. En tu página, «Hoy hay pan recién horneado» sale verde: es el `styles` de `Aviso`.

#### Comprueba que funciona

1. Copia el `app.ts` y el `app.html` del ejemplo 1 y guarda. Debes ver: «Panadería La Espiga» y «tarjeta-producto works!».
2. Copia el `aviso.ts` y el `app.ts` del ejemplo 2 y ejecuta `ng build`. Debes ver: `▲ [WARNING] NG8113: Aviso is not used within the template of App`.
3. Agrega `<app-aviso />` como en el ejemplo 3 y guarda. Debes ver: «Hoy hay pan recién horneado» en verde, y al repetir `ng build`, el aviso `NG8113` ya no sale.

4. **Rompe y comprueba · 2 min:** en el `app.ts` del ejemplo 1 cambia la ruta del import a `'./tarjeta-producto/tarjeta'` y ejecuta `ng build`. Debes ver: `✘ [ERROR] Could not resolve "./tarjeta-producto/tarjeta"` y `TS2307: Cannot find module './tarjeta-producto/tarjeta'`. La ruta debe llevar el nombre exacto del archivo, sin `.ts`. Corrígela y el build termina bien.

**Si no ves eso:** la terminal dice que no encuentra el módulo `./aviso/aviso` → no generaste `Aviso` en el tema 2; ejecuta `ng g c aviso --inline-template --inline-style`. Sale el texto pero no en verde → el `styles` de `aviso.ts` no se guardó; guárdalo y mira de nuevo.

### Tema 6: Encapsulación de estilos (ViewEncapsulation) · Intermedio · 20 min

#### Explicación

La **encapsulación de estilos** (ViewEncapsulation) hace que el CSS de un componente solo toque su propio HTML. Angular marca cada elemento con un atributo único, como `_ngcontent-ng-c1306108865`, y reescribe cada regla para que exija ese atributo. Ese modo se llama `ViewEncapsulation.Emulated` y viene por defecto. Con `ViewEncapsulation.None` el CSS se vuelve global; con `ViewEncapsulation.ShadowDom` el navegador aísla el componente por completo.

#### Ejemplos

```animacion
a04-encapsulacion
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Encapsulación `Emulated` (por defecto) | Marca cada elemento con un atributo `_ngcontent-…` para que el CSS solo le aplique a su componente | Un estilo de un componente pintaría elementos de otros |
| `ViewEncapsulation.None` | Vuelve globales los estilos del componente | Sin quererlo, un `h1` azul de la tarjeta pintaría todos los `h1` |
| Import de `ViewEncapsulation` | La enumeración viene de `@angular/core` | El compilador no reconoce el nombre: `TS2304` |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El CSS de App no toca la tarjeta**

`App` pinta de rojo sus párrafos; la tarjeta también tiene un párrafo. `app.ts` es el del tema 5, ejemplo 1.

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1> <!-- El <p> de abajo es de App; la tarjeta tiene sus propios <p> dentro -->
<p>Texto de App</p>
<app-tarjeta-producto />
```

`src/app/app.css`

```css
/* Pinta de rojo solo los <p> de App; la encapsulación protege los de la tarjeta */
p {
  color: red;
}
```

`src/app/tarjeta-producto/tarjeta-producto.html`

```html
<p>Precio: 2500</p>
```

```resultado
<h1>Panadería La Espiga</h1>
<p>Texto de App</p>
<p>Precio: 2500</p>
```

«Texto de App» sale rojo; «Precio: 2500» sigue negro. En F12 → Elements, los elementos de `App` llevan `_ngcontent-ng-c1306108865` y la regla quedó como `p[_ngcontent-ng-c1306108865]`. Los números cambian en cada proyecto.

**Ejemplo 2 · Una fuga con ViewEncapsulation.None**

La tarjeta pinta de azul los `h1` y apaga la encapsulación. Los archivos de App quedan igual que en el ejemplo 1.

`src/app/tarjeta-producto/tarjeta-producto.css`

```css
/* Solo los h1 de la tarjeta se ven azules; el h1 de App no cambia */
h1 {
  color: blue;
}
```

`src/app/tarjeta-producto/tarjeta-producto.ts`

```ts
import { Component, ViewEncapsulation } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-tarjeta-producto',
  styleUrl: './tarjeta-producto.css',
  templateUrl: './tarjeta-producto.html',
  // None quita la encapsulación: estos estilos se vuelven globales y afectan a toda la página
  encapsulation: ViewEncapsulation.None,
})
export class TarjetaProducto {}
```

```resultado
<h1>Panadería La Espiga</h1>
<p>Texto de App</p>
<p>Precio: 2500</p>
```

El título de `App` se pone azul, aunque la regla está en la tarjeta (sin la línea `encapsulation`, sigue negro). Por eso `None` casi nunca se usa: borra esa línea y quita `ViewEncapsulation` del `import`.

#### Comprueba que funciona

1. Copia los tres archivos del ejemplo 1 y guarda. Debes ver: «Texto de App» en rojo y «Precio: 2500» en negro.
2. Presiona F12, pestaña Elements, y selecciona «Texto de App». Debes ver: un atributo que empieza con `_ngcontent-ng-c` (el número cambia en tu proyecto).
3. Copia el CSS y el `.ts` de la tarjeta del ejemplo 2 y guarda. Debes ver: «Panadería La Espiga» en azul. Borra la línea `encapsulation` y el título vuelve a negro.

4. **Rompe y comprueba · 2 min:** en el `tarjeta-producto.ts` del ejemplo 2 quita `ViewEncapsulation` de la primera línea (deja solo `Component`) y ejecuta `ng build`. Debes ver: `✘ [ERROR] TS2304: Cannot find name 'ViewEncapsulation'.` Vuelve a importarlo y el build termina bien.

**Si no ves eso:** en el paso 1 «Precio: 2500» también sale rojo → la regla quedó en `src/styles.css`, que es global; muévela a `app.css`. En el paso 3 el título no se pone azul → `tarjeta-producto.css` no se guardó o la tarjeta no está en `app.html`; sin la tarjeta en la página, su CSS no se carga.

### Tema 7: :host · Intermedio · 15 min

#### Explicación

`:host` es un selector especial que apunta a la etiqueta del propio componente, por ejemplo `<app-tarjeta-producto>`. Sirve para darle borde, espacio o tamaño a todo el componente desde su propio CSS. `:host(.destacado)` aplica solo cuando quien lo usa le pone la clase `destacado` a la etiqueta.

#### Ejemplos

```animacion
a04-host
```

![Captura real: la tarjeta con :host, display: block y borde color arena alrededor de «Pan de bono» y «Precio: 2500»](./figures/m04-tarjeta-host.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `:host` | Selecciona la propia etiqueta del componente (`<app-tarjeta-producto>`) | No habría forma de darle borde o margen a la tarjeta completa desde su CSS |
| `display: block` | Las etiquetas de componentes son `inline`; así ocupan su propio bloque | El borde se dibuja raro alrededor de cada línea |
| `:host(.destacado)` | Aplica estilos según una clase que se pone desde afuera | Habría que crear otro componente solo para cambiar el fondo |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un borde para toda la tarjeta**

La tarjeta muestra un producto y se pone su propio borde. `app.ts` y `app.html` son los del tema 5, ejemplo 1.

`src/app/tarjeta-producto/tarjeta-producto.html`

```html
<h2>Pan de bono</h2>
<p>Precio: 2500</p>
```

`src/app/tarjeta-producto/tarjeta-producto.css`

```css
/* :host es la propia etiqueta <app-tarjeta-producto> */
:host {
  /* Las etiquetas de componentes son inline por defecto; block les permite tener borde y margen */
  display: block;
  border: 2px solid tan;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 12px;
}
```

```resultado
<h1>Panadería La Espiga</h1>
<h2>Pan de bono</h2>
<p>Precio: 2500</p>
```

En tu página, el título y el precio quedan dentro de un borde color arena (`tan`) con esquinas redondeadas. `display: block` hace falta porque la etiqueta de un componente se comporta como texto (capítulo 5, «El error más común»).

**Ejemplo 2 · Una tarjeta destacada**

Dos tarjetas; solo la segunda lleva la clase `destacado`. El HTML de la tarjeta queda igual que en el ejemplo 1.

`src/app/tarjeta-producto/tarjeta-producto.css`

```css
:host {
  display: block;
  border: 2px solid tan;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 12px;
}

/* :host(.destacado) aplica solo cuando la etiqueta trae la clase destacado */
:host(.destacado) {
  background: cornsilk;
}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<app-tarjeta-producto />
<app-tarjeta-producto class="destacado" /> <!-- La clase se pone desde afuera, en la plantilla del padre -->
```

```resultado
<h1>Panadería La Espiga</h1>
<h2>Pan de bono</h2>
<p>Precio: 2500</p>
<h2>Pan de bono</h2>
<p>Precio: 2500</p>
```

La segunda tarjeta tiene fondo crema (`cornsilk`) y la primera no. El estilo vive en la tarjeta; `App` solo decide a cuál ponerle la clase.

#### Comprueba que funciona

1. Copia el HTML y el CSS de la tarjeta del ejemplo 1 y guarda. Debes ver: «Pan de bono» y «Precio: 2500» dentro de un borde color arena con esquinas redondeadas.
2. Copia el CSS y el `app.html` del ejemplo 2 y guarda. Debes ver: dos tarjetas; solo la segunda con fondo crema.

3. **Rompe y comprueba · 2 min:** en el CSS de la tarjeta del ejemplo 1 cambia `:host {` por `.host {` y guarda. Debes ver: la tarjeta sin borde, sin esquinas y sin espacio: `.host` busca elementos con la clase `host` y no hay ninguno. Vuelve a `:host` y el borde regresa.

**Si no ves eso:** el borde rodea solo el texto o se ve partido → falta `display: block` en `:host`. Las dos tarjetas salen crema, o ninguna → revisa que la clase en `app.html` diga `destacado` igual que en `:host(.destacado)`, y que esté solo en la segunda etiqueta.

### Tema 8: El error más común · Básico · 10 min

#### Explicación

Escribir la etiqueta de un componente sin agregarlo a `imports`. La página no se construye y la terminal muestra el error **NG8001**: la etiqueta «no es un elemento conocido» (is not a known element).

#### Ejemplos

```animacion
a04-ng8001
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `NG8001` | Avisa que la plantilla usa una etiqueta que el componente no conoce | El error saldría hasta abrir la página, o nunca |
| Revisar `imports` | Casi siempre falta el componente en `imports: [ … ]` | El build sigue fallando aunque el archivo exista |
| Revisar el selector | La etiqueta debe ser igual al `selector` del componente | Una letra de más o de menos da el mismo `NG8001` |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Provocar el error**

`App` tiene la etiqueta en su HTML (como en el tema 5, ejemplo 1) pero su lista `imports` quedó vacía.

La tarjeta vuelve a su plantilla generada (en los temas 6 y 7 la cambiaste):

`src/app/tarjeta-producto/tarjeta-producto.html`

```html
<p>tarjeta-producto works!</p>
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { TarjetaProducto } from './tarjeta-producto/tarjeta-producto'; // Se importa la clase con import de TypeScript…

@Component({
  imports: [], // …pero falta en imports del componente: la etiqueta no se reconoce
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
```

```salida
$ ng build
✘ [ERROR] NG8001: 'app-tarjeta-producto' is not a known element:
1. If 'app-tarjeta-producto' is an Angular component, then verify that it is included in the '@Component.imports' of this component.
2. If 'app-tarjeta-producto' is a Web Component then add 'CUSTOM_ELEMENTS_SCHEMA' to the '@Component.schemas' of this component to suppress this message. Find more at https://next.angular.dev/errors/NG8001 [plugin angular-compiler]

    src/app/app.html:2:0:
      2 │ <app-tarjeta-producto />
        ╵ ~~~~~~~~~~~~~~~~~~~~~~~~

  Error occurs in the template of component App.
```

Tener el `import` de la línea 2 no basta. La sugerencia 1 pide revisar `@Component.imports`; la 2 habla de Web Components, que no es tu caso.

**Ejemplo 2 · El arreglo**

La clase vuelve a la lista. `app.html` no cambia.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { TarjetaProducto } from './tarjeta-producto/tarjeta-producto';

@Component({ // Corregido: el componente ya está en imports y la plantilla lo reconoce
  imports: [TarjetaProducto],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
```

```resultado
<h1>Panadería La Espiga</h1>
<p>tarjeta-producto works!</p>
```

El error desaparece y la tarjeta vuelve a la página.

**Ejemplo 3 · El mismo error por una letra**

`app.ts` queda igual que en el ejemplo 2; en el HTML falta una «c».

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<app-tarjeta-produto />
```

```salida
$ ng build
▲ [WARNING] NG8113: All imports are unused [plugin angular-compiler]

    src/app/app.ts:5:2:
      5 │   imports: [TarjetaProducto],
        ╵   ~~~~~~~

✘ [ERROR] NG8001: 'app-tarjeta-produto' is not a known element:
1. If 'app-tarjeta-produto' is an Angular component, then verify that it is included in the '@Component.imports' of this component.
2. If 'app-tarjeta-produto' is a Web Component then add 'CUSTOM_ELEMENTS_SCHEMA' to the '@Component.schemas' of this component to suppress this message. Find more at https://next.angular.dev/errors/NG8001 [plugin angular-compiler]

    src/app/app.html:2:0:
      2 │ <app-tarjeta-produto />
        ╵ ~~~~~~~~~~~~~~~~~~~~~~~
```

Angular no conoce ninguna etiqueta con ese nombre, y además avisa que `TarjetaProducto` quedó sin usar. Copia el selector exacto desde `tarjeta-producto.ts` y el error se va.

#### Comprueba que funciona

1. Deja `imports: []` en `app.ts` como en el ejemplo 1 y ejecuta `ng build`. Debes ver: `✘ [ERROR] NG8001: 'app-tarjeta-producto' is not a known element:`.
2. Vuelve a poner `imports: [TarjetaProducto]` como en el ejemplo 2 y guarda. Debes ver: el error desaparece y la página muestra «tarjeta-producto works!».
3. Quita la «c» de la etiqueta como en el ejemplo 3 y ejecuta `ng build`. Debes ver: `NG8001: 'app-tarjeta-produto' is not a known element`. Corrige la etiqueta y el error se va.

**Si no ves eso:** el error sigue después del paso 2 → la página aún usa una etiqueta que no coincide con el selector; cópiala tal cual desde `tarjeta-producto.ts`. Sale además que no encuentra `TarjetaProducto` → falta la línea `import { TarjetaProducto } from './tarjeta-producto/tarjeta-producto';` arriba del archivo.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng4-decorador
pregunta: ¿Qué decorador se escribe encima de una clase para que Angular la trate como componente?
texto: @Component
texto: Component
pista: Lleva arroba y describe la pieza visual.
paso: Un componente es una clase con un decorador encima.
paso: Ese decorador es @Component.
```

```practica
id: ng4-estilos-globales
pregunta: ¿Dónde van los estilos que deben afectar a TODO el sitio (como la letra general)?
opciones:
- En el styleUrl de cada componente
- [x] En src/styles.css
- Dentro de @Component en styles
- En index.html
pista: El CSS de un componente solo toca su propio HTML; lo global vive aparte.
paso: El styleUrl de un componente queda encapsulado a ese componente.
paso: Lo que afecta a todo el sitio va en src/styles.css.
```

```practica
id: ng4-usar-componente
pregunta: Para usar un componente hijo dentro de otro standalone, además de escribir su etiqueta, ¿qué hay que hacer en el .ts del padre?
opciones:
- Registrarlo en un NgModule
- [x] Importar su clase y agregarla a la lista imports de @Component
- Nada más, basta la etiqueta
- Declararlo en app.config.ts
pista: En standalone cada componente declara lo que usa.
paso: El padre importa la clase del hijo con import.
paso: Luego la agrega a la lista imports de su @Component.
```
