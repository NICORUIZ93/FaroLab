# Módulo 28: Rendimiento avanzado

**Objetivo:** mostrar listas enormes sin trabar el navegador, cargar imágenes de la forma correcta, dejar para después lo pesado, reutilizar filas con `track`, medir en el navegador con un script y medir el peso de cada decisión con `ng build`.

**Vienes de:** [Módulo 27: Arquitectura por features](/curso/angular/27).

**Sigues con:** [Módulo 29: SSR e hidratación](/curso/angular/29).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

En cada ejemplo está el código completo: escríbelo en tu aplicación (carpeta `src/app`, capítulo 0) y guarda; tu página debe verse igual. Si `app.config.ts` no aparece, queda como lo creó `ng new`.

## Aprende construyendo

### Tema 1: Virtualización con CdkVirtualScrollViewport · Intermedio · 20 min

#### Explicación

Cada fila de una lista es un elemento que el navegador guarda en memoria y dibuja. Con 10 000 filas, la página se pone lenta. La **virtualización** (virtual scrolling) crea solo las filas que caben en pantalla y las recicla al bajar. El **CDK** (Component Dev Kit, `npm install @angular/cdk`) la trae: `cdk-virtual-scroll-viewport` es la caja con scroll, `itemSize` el alto de cada fila y `*cdkVirtualFor` reemplaza al `@for`.

#### Ejemplos

```animacion
a28-virtual-scroll
```

![Captura real (ejemplo 1 del tema 1), lo primero que se ve (la lista sigue hacia abajo): la página muestra «Catálogo completo · Producto 1: 2000 · Producto 2: 2100 · Producto 3: 2200 · Producto 4: 2300 · Producto 5: 24…»](./figures/m28-tema1-ej1.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `cdk-virtual-scroll-viewport` | Dibuja solo las filas visibles | 10.000 `<li>` en el DOM |
| `*cdkVirtualFor` | El `@for` de la lista virtual | — |
| `itemSize="40"` | El alto de cada fila, para calcular cuáles se ven | — |
| `ScrollingModule` | Trae las tres piezas de una vez | El error del tema 7 |


Más ejemplos, de a un escalón:

**Ejemplo 1 · 10 000 filas con @for**

Un catálogo de 10 000 productos de práctica.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // 10.000 productos de prueba para que se note el costo de dibujarlos todos
  productos = Array.from({ length: 10000 }, (_, i) => ({
    id: i + 1,
    nombre: `Producto ${i + 1}`,
    precio: 2000 + (i % 10) * 100,
  }));
}
```

`src/app/app.html`

```html
<h1>Catálogo completo</h1>
<ul>
  @for (p of productos; track p.id) { <!-- Sin virtualizar: crea 10.000 elementos <li> aunque solo se vean unos pocos -->
    <li class="fila">{{ p.nombre }}: {{ p.precio }}</li>
  }
</ul>
```

Lo primero que se ve (la lista sigue hacia abajo):

```resultado
<h1>Catálogo completo</h1>
<ul>
  <li>Producto 1: 2000</li>
  <li>Producto 2: 2100</li>
  <li>Producto 3: 2200</li>
</ul>
```

```salida
Consola del navegador (F12):
> document.querySelectorAll('.fila').length
10000
```

Las 10 000 filas existen en la página, aunque solo se vean unas pocas.

**Ejemplo 2 · La misma lista, virtual**

Se cambia el `@for` por el viewport del CDK. El alto de la caja y de cada fila van en el CSS.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { ScrollingModule } from '@angular/cdk/scrolling';

@Component({
  selector: 'app-root',
  // ScrollingModule del CDK trae el viewport virtual y *cdkVirtualFor
  imports: [ScrollingModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  productos = Array.from({ length: 10000 }, (_, i) => ({
    id: i + 1,
    nombre: `Producto ${i + 1}`,
    precio: 2000 + (i % 10) * 100,
  }));
}
```

`src/app/app.html`

```html
<h1>Catálogo completo</h1>
<cdk-virtual-scroll-viewport itemSize="40" class="lista"> <!-- itemSize: alto fijo de cada fila en píxeles; con él calcula cuáles se ven -->
  <div *cdkVirtualFor="let p of productos" class="fila">{{ p.nombre }}: {{ p.precio }}</div> <!-- Solo existen en la página las filas visibles más un pequeño margen -->
</cdk-virtual-scroll-viewport>
```

`src/app/app.css`

```css
.lista {
  /* El viewport necesita un alto propio para saber cuántas filas caben */
  height: 400px;
}

.fila {
  /* Debe coincidir con itemSize */
  height: 40px;
}
```

```resultado
<h1>Catálogo completo</h1>
<div>Producto 1: 2000</div>
<div>Producto 2: 2100</div>
<div>Producto 3: 2200</div>
```

```salida
Consola del navegador (F12):
> document.querySelectorAll('.fila').length
15
```

Se ve igual, con 15 filas en vez de 10 000. Al bajar 50 000 píxeles hay 18, ahora desde «Producto 1248». `itemSize="40"` debe coincidir con `.fila { height: 40px; }`: con eso el CDK calcula qué filas se ven.

#### Comprueba que funciona

1. Guarda `app.ts` y `app.html` del ejemplo 1, abre `localhost:4200` y, en la consola (F12), escribe `document.querySelectorAll('.fila').length`. Debes ver: `10000`.
2. Instala con `npm install @angular/cdk`, guarda `app.ts`, `app.html` y `app.css` del ejemplo 2 y repite la misma línea en la consola. Debes ver: `15`, y la página empieza igual: «Producto 1: 2000», «Producto 2: 2100».
3. En la consola, escribe `document.querySelector('.lista').scrollTop = 50000`, espera un instante y vuelve a contar las `.fila`. Debes ver: `18`; y `document.querySelector('.fila').textContent` empieza con «Producto 1248».

4. **Rompe y comprueba · 2 min:** en `app.ts` del ejemplo 2 deja `imports: []` (sin `ScrollingModule`) y ejecuta `ng build`. Debes ver: `✘ [ERROR] NG8001: 'cdk-virtual-scroll-viewport' is not a known element` y el aviso `NG8116` sobre `cdkVirtualFor`. Vuelve a poner `ScrollingModule`.

**Si no ves eso:** el build dice que `cdk-virtual-scroll-viewport` no es un elemento conocido → falta `ScrollingModule` en el `imports` de `app.ts`. La lista sale vacía → falta `app.css` o `styleUrl: './app.css'`, y el viewport quedó sin alto (es el ejemplo 3 del tema 7).

### Tema 2: NgOptimizedImage · Básico · 15 min

#### Explicación

**NgOptimizedImage** es una directiva de `@angular/common` que carga imágenes de la forma recomendada. Se activa con `ngSrc` en lugar de `src`. Exige `width` y `height` (el tamaño real de la imagen) para que el navegador reserve el espacio y la página no salte al llegar la foto. Por defecto carga las imágenes con `loading="lazy"`; `priority` marca la imagen principal para que se pida primero.

#### Ejemplos

```animacion
a28-ng-optimized-image
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ngSrc` | Activa la imagen optimizada (carga perezosa, prioridad) | `<img src>` normal, sin avisos |
| `width` y `height` | Reservan el espacio antes de que cargue | `NG02954` y saltos de página (layout shift) |
| `priority` | Para la imagen más importante de la pantalla | Aviso de LCP en la consola |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El error de no dar el tamaño**

La foto `public/pan-de-bono.png` mide 800 × 600. Primero, sin `width` ni `height`.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';

@Component({
  selector: 'app-root',
  // NgOptimizedImage trae la directiva ngSrc para imágenes optimizadas
  imports: [NgOptimizedImage],
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<h1>Pan de bono</h1>
<img ngSrc="pan-de-bono.png" alt="Pan de bono recién horneado" />
```

```salida
Consola del navegador (F12), con ng serve:
ERROR RuntimeError: NG02954: The NgOptimizedImage directive (activated on an <img> element with the `ngSrc="pan-de-bono.png"`) has detected that these required attributes are missing: "width", "height". Including "width" and "height" attributes will prevent image-related layout shifts. To fix this, include "width" and "height" attributes on the image tag or turn on "fill" mode with the `fill` attribute.
```

```resultado
<h1>Pan de bono</h1>
```

La foto no se dibuja: la directiva se detuvo antes de poner el `src`.

**Ejemplo 2 · Con el tamaño real**

Solo cambia `app.html`.

`src/app/app.html`

```html
<h1>Pan de bono</h1>
<img ngSrc="pan-de-bono.png" width="800" height="600" alt="Pan de bono recién horneado" />
```

La foto se ve completa. Así quedó la etiqueta:

```salida
Consola del navegador (F12):
> document.querySelector('img').outerHTML
<img ngsrc="pan-de-bono.png" width="800" height="600" alt="Pan de bono recién horneado" loading="lazy" fetchpriority="auto" decoding="auto" ng-img="true" src="pan-de-bono.png">
```

Angular puso `src` y `loading="lazy"`: la foto se pide cuando va a aparecer en pantalla.

**Ejemplo 3 · La foto principal, con priority**

`src/app/app.html`

```html
<h1>Pan de bono</h1>
<img ngSrc="pan-de-bono.png" width="800" height="600" priority alt="Pan de bono recién horneado" />
```

```salida
Consola del navegador (F12):
> document.querySelector('img').outerHTML
<img ngsrc="pan-de-bono.png" width="800" height="600" priority="" alt="Pan de bono recién horneado" loading="eager" fetchpriority="high" decoding="sync" ng-img="true" src="pan-de-bono.png">
```

Con `priority` la foto se pide de inmediato y con prioridad alta. Úsalo solo en la imagen grande que se ve sin bajar; si todas lo llevan, ninguna es prioritaria.

#### Comprueba que funciona

1. Pon una foto de 800 × 600 en `public/pan-de-bono.png`, guarda los archivos del ejemplo 1 y abre la consola. Debes ver: `ERROR RuntimeError: NG02954: The NgOptimizedImage directive …` que nombra `"width", "height"`, y la página solo con «Pan de bono».
2. Guarda el `app.html` del ejemplo 2 y escribe en la consola `document.querySelector('img').outerHTML`. Debes ver: la foto en la página y, en la etiqueta, `loading="lazy"` y `src="pan-de-bono.png"`.
3. Guarda el `app.html` del ejemplo 3 y repite la línea. Debes ver: `loading="eager"` y `fetchpriority="high"`.

**Si no ves eso:** la foto no aparece con el ejemplo 2 → el archivo no está en `public/` o el nombre no coincide letra por letra con `ngSrc`. El build dice que `ngSrc` no es una propiedad conocida → falta `NgOptimizedImage` en el `imports` de `app.ts`.

### Tema 3: @defer · Básico · 10 min

#### Explicación

Repaso del capítulo de `@defer`: lo que está dentro del bloque se descarga después, en un archivo aparte, y `@placeholder` se ve mientras tanto. `on idle` espera a que el navegador termine lo urgente; `on viewport`, a que el bloque aparezca en pantalla. Combinado con la virtualización, el código del catálogo grande ni siquiera viaja al abrir la página.

#### Ejemplos

```animacion
a28-defer
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `@defer (on viewport)` | El bloque se carga al verse en pantalla | Todo se carga al abrir |
| `@placeholder` | Lo que se ve mientras tanto | `NG8019`: @defer sin placeholder no compila con prefetch |
| Chunk aparte en `ng build` | El código del bloque no viaja en el inicial | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El catálogo virtual, después**

El catálogo del tema 1 pasa a su propio componente, y `App` lo envuelve en `@defer (on idle)`.

`src/app/catalogo-completo.ts`

```ts
import { Component } from '@angular/core';
import { ScrollingModule } from '@angular/cdk/scrolling';

@Component({
  selector: 'app-catalogo-completo',
  // La lista virtual vive en su propio componente para poder diferirla
  imports: [ScrollingModule],
  template: `
    <cdk-virtual-scroll-viewport itemSize="40" class="lista">
      <div *cdkVirtualFor="let p of productos" class="fila">{{ p.nombre }}: {{ p.precio }}</div>
    </cdk-virtual-scroll-viewport>
  `,
  styles: `
    .lista { height: 400px; }
    .fila { height: 40px; }
  `,
})
export class CatalogoCompleto {
  productos = Array.from({ length: 10000 }, (_, i) => ({
    id: i + 1,
    nombre: `Producto ${i + 1}`,
    precio: 2000 + (i % 10) * 100,
  }));
}
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { CatalogoCompleto } from './catalogo-completo';

@Component({
  selector: 'app-root',
  // Solo se importa para usarla dentro del @defer
  imports: [CatalogoCompleto],
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<h1>Catálogo completo</h1> <!-- El título se ve de inmediato -->
@defer (on idle) { <!-- on idle: carga cuando el navegador queda libre después de abrir la página -->
  <app-catalogo-completo />
} @placeholder {
  <p>Cargando catálogo…</p>
}
```

```salida
$ ng build
Initial chunk files | Names             |  Raw size | Estimated transfer size
chunk-T7ENPIPM.js   | -                 | 157.70 kB |                45.65 kB
main-253BYNDN.js    | main              |  84.35 kB |                21.62 kB
styles-5INURTSO.css | styles            |   0 bytes |                 0 bytes

                    | Initial total     | 242.05 kB |                67.27 kB

Lazy chunk files    | Names             |  Raw size | Estimated transfer size
chunk-5LNRQ3UX.js   | catalogo-completo |  26.97 kB |                 7.13 kB

Application bundle generation complete. [2.277 seconds]
```

Un instante después de abrir:

```resultado
<h1>Catálogo completo</h1>
<div>Producto 1: 2000</div>
<div>Producto 2: 2100</div>
<div>Producto 3: 2200</div>
```

Sin `@defer` el inicial pesaba 257,93 kB; ahora 242,05 kB, y el catálogo (26,97 kB) llega aparte, en `chunk-5LNRQ3UX.js`, cuando el navegador queda libre.

**Ejemplo 2 · on viewport sin @placeholder**

Solo cambia `app.html`.

`src/app/app.html`

```html
<h1>Catálogo completo</h1> <!-- Error a propósito: on viewport necesita un @placeholder para observar -->
@defer (on viewport) {
  <app-catalogo-completo />
}
```

```salida
$ ng build
✘ [ERROR] NG8019: Trigger with no target can only be placed on an @defer that has a @placeholder block [plugin angular-compiler]

    src/app/app.html:2:8:
      2 │ @defer (on viewport) {
        ╵         ~~~~~~~~~~~
```

`on viewport` vigila el `@placeholder` para saber cuándo el bloque aparece en pantalla. Sin él no hay nada que vigilar.

**Ejemplo 3 · on viewport con su @placeholder**

`src/app/app.html`

```html
<h1>Catálogo completo</h1>
<!-- Con placeholder: carga cuando ese bloque entra en la parte visible -->
@defer (on viewport) {
  <app-catalogo-completo />
} @placeholder {
  <p>Cargando catálogo…</p>
}
```

```resultado
<h1>Catálogo completo</h1>
<div>Producto 1: 2000</div>
<div>Producto 2: 2100</div>
<div>Producto 3: 2200</div>
```

Construye sin error. Aquí el catálogo llega enseguida porque el placeholder ya está a la vista; si estuviera más abajo, llegaría cuando la persona baje hasta él.

#### Comprueba que funciona

1. Guarda `catalogo-completo.ts`, `app.ts` y `app.html` del ejemplo 1 y ejecuta `ng build`. Debes ver: en `Lazy chunk files`, una fila llamada `catalogo-completo` de `26.97 kB`.
2. Abre la página. Debes ver: «Catálogo completo» y, un instante después, «Producto 1: 2000».
3. Guarda el `app.html` del ejemplo 2 (sin `@placeholder`) y ejecuta `ng build`. Debes ver: `✘ [ERROR] NG8019: Trigger with no target can only be placed on an @defer that has a @placeholder block`. Con el ejemplo 3, el build vuelve a terminar sin error.

**Si no ves eso:** no aparece `catalogo-completo` en `Lazy chunk files` → otro archivo, además de `app.ts`, usa `CatalogoCompleto` fuera del `@defer`. La lista no aparece → falta el bloque `styles` con `.lista { height: 400px; }` en `catalogo-completo.ts`.

### Tema 4: track en @for · Básico · 15 min

#### Explicación

`track` le dice a Angular cómo reconocer cada elemento de la lista. Cuando la lista cambia, Angular compara: lo que reconoce lo conserva, lo nuevo lo crea y lo que falta lo borra. Si usas `track p` (el objeto mismo) y la lista llega de nuevo del servidor, todos los objetos son nuevos y Angular rehace todas las filas. Con `track p.id`, las reconoce y las conserva.

#### Ejemplos

```animacion
a28-track
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `track p.id` | Angular reusa la fila si el id no cambió | — |
| `track p` (identidad) | Objetos nuevos = filas nuevas | `NG0956` y redibujo completo |


Más ejemplos, de a un escalón:

**Ejemplo 1 · track p: todas las filas se rehacen**

«Recargar» trae los mismos tres productos como objetos nuevos.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

interface Producto {
  id: number;
  nombre: string;
  precio: number;
}

// Simula una respuesta del servidor: cada llamada crea objetos nuevos
const desdeServidor = (): Producto[] => [
  { id: 1, nombre: 'Pan de bono', precio: 2500 },
  { id: 2, nombre: 'Almojábana', precio: 2200 },
  { id: 3, nombre: 'Mantecada', precio: 3000 },
];

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  productos = signal(desdeServidor());

  recargar() {
    // Recargar trae los mismos datos, pero en objetos distintos
    this.productos.set(desdeServidor());
  }
}
```

`src/app/app.html`

```html
<button (click)="recargar()">Recargar</button>
<ul>
  <!-- Problema: track p compara objetos; como son nuevos, Angular redibuja todas las filas -->
  @for (p of productos(); track p) {
    <li class="fila">{{ p.nombre }}: {{ p.precio }}</li>
  }
</ul>
```

```resultado
<button>Recargar</button>
<ul>
  <li>Pan de bono: 2500</li>
  <li>Almojábana: 2200</li>
  <li>Mantecada: 3000</li>
</ul>
```

En la consola se marcan las filas, se toca «Recargar» y se cuentan las marcadas:

```salida
Consola del navegador (F12), con ng serve:
> document.querySelectorAll('.fila').forEach(e => e.marca = 1)
(se toca «Recargar»)
NG0956: The configured tracking expression (track by identity) caused re-creation of the entire collection of size 3. This is an expensive operation requiring destruction and subsequent creation of DOM nodes, directives, components etc. Please review the "track expression" and make sure that it uniquely identifies items in a collection. Find more at https://v22.angular.dev/errors/NG0956
> [...document.querySelectorAll('.fila')].filter(e => e.marca).length
0
```

0 de 3: las tres filas se borraron y se crearon de nuevo, aunque decían lo mismo.

**Ejemplo 2 · track p.id: las filas se conservan**

Solo cambia `app.html`.

`src/app/app.html`

```html
<button (click)="recargar()">Recargar</button>
<ul>
  <!-- track p.id reconoce las mismas filas y no las vuelve a crear -->
  @for (p of productos(); track p.id) {
    <li class="fila">{{ p.nombre }}: {{ p.precio }}</li>
  }
</ul>
```

```salida
Consola del navegador (F12), con ng serve:
> document.querySelectorAll('.fila').forEach(e => e.marca = 1)
(se toca «Recargar»)
> [...document.querySelectorAll('.fila')].filter(e => e.marca).length
3
```

Las 3 filas sobrevivieron y no hubo aviso. `track $index` (la posición) sirve solo para listas que no cambian de orden ni tienen id; para productos o pedidos, usa el id.

#### Comprueba que funciona

1. Guarda `app.ts` y `app.html` del ejemplo 1 (con `track p`), abre la consola y escribe `document.querySelectorAll('.fila').forEach(e => e.marca = 1)`. Toca «Recargar». Debes ver: el aviso `NG0956: The configured tracking expression (track by identity) caused re-creation of the entire collection of size 3.`
2. Escribe `[...document.querySelectorAll('.fila')].filter(e => e.marca).length`. Debes ver: `0`.
3. Cambia a `track p.id` (ejemplo 2), recarga la página y repite la marca, «Recargar» y el conteo. Debes ver: `3`, sin aviso.

**Si no ves eso:** en el paso 1 no sale `NG0956` → estás viendo una versión construida para producción; el aviso solo sale con `ng serve`. En el paso 3 sigue en `0` → no recargaste la página después de guardar, y las marcas quedaron sobre la versión vieja.

### Tema 5: Medir en el navegador con Playwright · Intermedio · 15 min

#### Explicación

**Angular DevTools** es una extensión de Chrome y Firefox que muestra el árbol de componentes y graba la detección de cambios; necesita un navegador con pantalla y una persona que haga clic, así que aquí no se pudo ejecutar. En su lugar medimos con un **script**: **Playwright** (capítulo de pruebas de extremo a extremo) abre Chrome, carga la página y le pide al navegador los mismos números del panel **Performance** de F12: cuántos elementos hay y cuánto tardó.

#### Ejemplos

```animacion
a28-medir-navegador
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Playwright + `performance` | Mide tiempos reales en el navegador | Se optimiza a ciegas |
| Comparar antes y después | El número decide, no la intuición | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Medir la lista con @for**

Con la aplicación del tema 1, ejemplo 1, encendida en otra terminal con `ng serve --configuration production` (así se mide la versión de producción en `localhost:4200`).

`e2e/medir.mjs`

```js
import { chromium } from 'playwright';

const navegador = await chromium.launch();
const pagina = await navegador.newPage();
const cdp = await pagina.context().newCDPSession(pagina);
await cdp.send('Performance.enable');

await pagina.goto('http://localhost:4200/');
await pagina.waitForSelector('.fila');

const { metrics } = await cdp.send('Performance.getMetrics');
const dato = (nombre) => metrics.find((m) => m.name === nombre).value;

console.log('Elementos en la página:', dato('Nodes'));
console.log('Tiempo de JavaScript:', Math.round(dato('ScriptDuration') * 1000), 'ms');
console.log('Tiempo de calcular posiciones:', Math.round(dato('LayoutDuration') * 1000), 'ms');

await navegador.close();
```

```salida
$ node e2e/medir.mjs
Elementos en la página: 30040
Tiempo de JavaScript: 10 ms
Tiempo de calcular posiciones: 89 ms
```

`newCDPSession` abre un canal directo con Chrome, y `Performance.getMetrics` devuelve sus contadores. `Nodes` cuenta todo lo que hay en la página: etiquetas y textos.

**Ejemplo 2 · La misma medida con la lista virtual**

El mismo script, con la aplicación del tema 1, ejemplo 2.

```salida
$ node e2e/medir.mjs
Elementos en la página: 77
Tiempo de JavaScript: 14 ms
Tiempo de calcular posiciones: 5 ms
```

De 30 040 elementos a 77, y el tiempo de calcular posiciones (layout) bajó de 89 ms a 5 ms. Corre el script tres veces: los milisegundos varían un poco (en tres corridas: 88 a 95 ms con `@for`, 5 a 6 ms con el CDK).

#### Comprueba que funciona

1. Instala Playwright (`npm install -D playwright` y `npx playwright install chromium`), deja corriendo la app del tema 1, ejemplo 1, con `ng serve --configuration production`, y ejecuta `node e2e/medir.mjs`. Debes ver: `Elementos en la página: 30040`.
2. Cambia a la app del tema 1, ejemplo 2, espera a que `ng serve` recompile y repite el script. Debes ver: `Elementos en la página: 77` y un `Tiempo de calcular posiciones` mucho menor que en el paso 1.

**Si no ves eso:** el script dice que no encuentra `playwright` → no está instalado en esa carpeta; corre la instalación desde la raíz del proyecto. Falla al abrir `http://localhost:4200/` → `ng serve` no está encendido en otra terminal. Los milisegundos no son iguales a los del ejemplo → es normal: varían en cada corrida; compara los elementos.

### Tema 6: Medir con ng build · Básico · 10 min

#### Explicación

Cada mejora tiene un precio, y `ng build` lo muestra en kilobytes. Mide antes y después de cada cambio, con el mismo comando, y compara la fila `Initial total`. La opción `--stats-json` guarda además el archivo `browser-stats.json` con el detalle de qué código entró en cada archivo, para cuando no sepas de dónde salió el peso.

#### Ejemplos

```animacion
a28-medir
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Tabla de `ng build` | Peso inicial y de cada chunk | — |
| `Estimated transfer size` | Lo que de verdad viaja por la red | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El precio de la lista virtual**

Las dos versiones del tema 1, construidas con el mismo comando.

Con `@for` (ejemplo 1):

```salida
$ ng build
                    | Initial total | 199.56 kB |                54.55 kB
```

Con el CDK (ejemplo 2):

```salida
$ ng build
                    | Initial total | 257.93 kB |                69.11 kB
```

La lista virtual cuesta 58,37 kB más de código y ahorra 9 985 filas en la página. Por eso en el tema 3 el catálogo se fue a un `@defer`.

**Ejemplo 2 · De dónde sale el peso, con --stats-json**

Un script que suma el peso por paquete. Se corre en la carpeta del proyecto, después de construir la versión CDK con `--stats-json`.

```salida
$ ng build --stats-json
                    | Initial total | 257.93 kB |                69.11 kB
```

`pesos.mjs`

```js
import { readFileSync } from 'node:fs';

// browser-stats.json lo genera ng build --stats-json
const stats = JSON.parse(readFileSync('dist/mi-primera-app/browser-stats.json', 'utf8'));
const porPaquete = {};

for (const salida of Object.values(stats.outputs)) {
  for (const [archivo, { bytesInOutput }] of Object.entries(salida.inputs)) {
    // Agrupa cada archivo por el paquete de node_modules del que viene
    const paquete = archivo.match(/node_modules\/((@[^/]+\/)?[^/]+)/)?.[1] ?? 'tu código';
    porPaquete[paquete] = (porPaquete[paquete] ?? 0) + bytesInOutput;
  }
}

// Ordena de mayor a menor para ver qué pesa más
for (const [paquete, bytes] of Object.entries(porPaquete).sort((a, b) => b[1] - a[1])) {
  console.log(`${(bytes / 1000).toFixed(2)} kB  ${paquete}`);
}
```

```salida
$ node pesos.mjs
116.16 kB  @angular/core
71.05 kB  @angular/router
25.77 kB  @angular/cdk
23.80 kB  rxjs
12.16 kB  @angular/platform-browser
5.82 kB  @angular/common
1.91 kB  tslib
0.86 kB  tu código
```

Con `@for`, el mismo script daba 91,86 kB de `@angular/core`, 15,73 kB de `rxjs` y nada de `@angular/cdk`. Los 58 kB de diferencia son el CDK más las partes de Angular y rxjs que el CDK usa.

#### Comprueba que funciona

1. Construye la versión con `@for` (tema 1, ejemplo 1) con `ng build`. Debes ver: `Initial total | 199.56 kB`.
2. Construye la versión con el CDK (tema 1, ejemplo 2). Debes ver: `Initial total | 257.93 kB`.
3. Ejecuta `ng build --stats-json` y luego `node pesos.mjs`. Debes ver: una lista que empieza con `116.16 kB  @angular/core` e incluye `25.77 kB  @angular/cdk`.

**Si no ves eso:** `pesos.mjs` dice que no encuentra `browser-stats.json` → construiste sin `--stats-json`, o tu proyecto no se llama `mi-primera-app`; cambia ese nombre en la ruta del script. Los totales son distintos → tienes otros proveedores en `app.config.ts`; lo que importa es la diferencia entre las dos versiones.

### Tema 7: El error más común: itemSize sin CdkFixedSizeVirtualScroll · Intermedio · 10 min

#### Explicación

`cdk-virtual-scroll-viewport` funciona con tres piezas: el viewport, `*cdkVirtualFor` y **CdkFixedSizeVirtualScroll**, la directiva que lee `itemSize`. Si importas las piezas sueltas y olvidas esa última, el error dice que falta `itemSize` aunque esté escrito. La salida más simple es importar `ScrollingModule`, que trae las tres.

#### Ejemplos

```animacion
a28-error-virtual
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `CdkFixedSizeVirtualScroll` | La directiva que lee `itemSize` | `requires the "itemSize" property` aunque esté escrito |
| La regla `.lista` con alto | El viewport necesita saber cuánto mide | Lista vacía sin error |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El error**

La lista virtual del tema 1 importando solo dos piezas. `app.html` y `app.css` vuelven a los del tema 1, ejemplo 2 (los temas 4 a 6 los cambiaron):

`src/app/app.html`

```html
<h1>Catálogo completo</h1>
<cdk-virtual-scroll-viewport itemSize="40" class="lista"> <!-- itemSize: alto fijo de cada fila en píxeles; con él calcula cuáles se ven -->
  <div *cdkVirtualFor="let p of productos" class="fila">{{ p.nombre }}: {{ p.precio }}</div> <!-- Solo existen en la página las filas visibles más un pequeño margen -->
</cdk-virtual-scroll-viewport>
```

`src/app/app.css`

```css
.lista {
  /* El viewport necesita un alto propio para saber cuántas filas caben */
  height: 400px;
}

.fila {
  /* Debe coincidir con itemSize */
  height: 40px;
}
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { CdkVirtualForOf, CdkVirtualScrollViewport } from '@angular/cdk/scrolling';

@Component({
  selector: 'app-root',
  // Error a propósito: falta CdkFixedSizeVirtualScroll, la directiva que lee itemSize
  imports: [CdkVirtualScrollViewport, CdkVirtualForOf],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  productos = Array.from({ length: 10000 }, (_, i) => ({
    id: i + 1,
    nombre: `Producto ${i + 1}`,
    precio: 2000 + (i % 10) * 100,
  }));
}
```

```salida
Consola del navegador (F12), con ng serve:
ERROR Error: Error: cdk-virtual-scroll-viewport requires the "itemSize" property to be set.
```

```resultado
<h1>Catálogo completo</h1>
```

`itemSize` no es del viewport: lo lee `CdkFixedSizeVirtualScroll`. Sin importarla, Angular trata `itemSize` como un atributo cualquiera y la lista queda vacía.

**Ejemplo 2 · El arreglo**

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { CdkFixedSizeVirtualScroll, CdkVirtualForOf, CdkVirtualScrollViewport } from '@angular/cdk/scrolling';

@Component({
  selector: 'app-root',
  // Corregido: con CdkFixedSizeVirtualScroll el viewport sabe el alto de cada fila
  imports: [CdkVirtualScrollViewport, CdkFixedSizeVirtualScroll, CdkVirtualForOf],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  productos = Array.from({ length: 10000 }, (_, i) => ({
    id: i + 1,
    nombre: `Producto ${i + 1}`,
    precio: 2000 + (i % 10) * 100,
  }));
}
```

```resultado
<h1>Catálogo completo</h1>
<div>Producto 1: 2000</div>
<div>Producto 2: 2100</div>
<div>Producto 3: 2200</div>
```

Vuelven las 15 filas. Importar `ScrollingModule`, como en el tema 1, hace lo mismo en una sola línea.

**Ejemplo 3 · El otro olvido: el alto**

Con `ScrollingModule` (tema 1, ejemplo 2), pero sin la regla `.lista`.

`src/app/app.css`

```css
/* Error a propósito: falta la regla .lista con el alto del viewport */
.fila {
  height: 40px;
}
```

```resultado
<h1>Catálogo completo</h1>
```

No sale ningún error, pero el viewport mide 0 píxeles de alto y no se ve ninguna fila. El viewport siempre necesita un alto fijo para saber cuántas filas caben.

#### Comprueba que funciona

1. Guarda el `app.ts` del ejemplo 1 (sin `CdkFixedSizeVirtualScroll`) y abre la consola. Debes ver: `ERROR Error: Error: cdk-virtual-scroll-viewport requires the "itemSize" property to be set.` y la página solo con «Catálogo completo».
2. Guarda el `app.ts` del ejemplo 2. Debes ver: «Producto 1: 2000», «Producto 2: 2100», «Producto 3: 2200», y en la consola `document.querySelectorAll('.fila').length` da `15`.
3. Con `ScrollingModule`, quita la regla `.lista` de `app.css` (ejemplo 3). Debes ver: solo «Catálogo completo», sin ningún error. Devuelve la regla y vuelven las filas.

**Si no ves eso:** el error del paso 1 no aparece → `app.ts` todavía importa `ScrollingModule`, que trae las tres piezas. En el paso 3 se siguen viendo filas → `app.css` no se guardó, o la regla `.lista` sigue en otro archivo de estilos.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng28-virtual
pregunta: Con una lista de 10 000 filas, ¿qué hace la virtualización (virtual scrolling)?
opciones:
- Carga las 10 000 de una vez más rápido
- [x] Crea solo las filas que caben en pantalla y las recicla al desplazar
- Borra las filas viejas de la base de datos
- Pagina en el servidor
pista: El navegador solo dibuja lo que se ve.
paso: Dibujar 10 000 filas satura la memoria del navegador.
paso: La virtualización crea solo las visibles y las reutiliza al hacer scroll.
```

```practica
id: ng28-ngsrc
pregunta: ¿Qué directiva carga imágenes de forma optimizada, activándose con ngSrc en vez de src?
texto: NgOptimizedImage
pista: "Optimized image".
paso: La directiva reemplaza src por ngSrc.
paso: Se llama NgOptimizedImage y carga en lazy por defecto.
```

```practica
id: ng28-wh
pregunta: ¿Por qué NgOptimizedImage exige width y height?
opciones:
- Para recortar la imagen
- [x] Para que el navegador reserve el espacio y la página no salte al llegar la foto
- Para comprimir la imagen
- Es opcional, no los exige
pista: Sin tamaño reservado, el contenido se mueve cuando carga la imagen.
paso: Si no se reserva el espacio, la página "salta" al llegar la imagen.
paso: width y height dejan el hueco listo de antemano.
```
