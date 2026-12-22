# Módulo 30: Accesibilidad (a11y)

**Objetivo:** hacer que la tienda se pueda usar con teclado y con lector de pantalla: HTML con el elemento correcto, el foco en su sitio al cambiar de página y en los modales, avisos que se oyen, componentes accesibles de Angular Aria y pruebas que lo revisan.

**Vienes de:** [Módulo 29: SSR e hidratación](/curso/angular/29).

**Sigues con:** [Módulo 31: Seguridad](/curso/angular/31).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

En cada ejemplo está el código completo: escríbelo en tu aplicación (carpeta `src/app`, capítulo 0) y guarda; tu página debe verse igual.

## Aprende construyendo

### Tema 1: HTML semántico: button, label y alt · Básico · 15 min

#### Explicación

La **accesibilidad** (a11y, porque entre la «a» y la «y» de *accessibility* hay 11 letras) es que todas las personas puedan usar la página: con mouse, solo con teclado o con un **lector de pantalla**, el programa que lee en voz alta lo que hay en la pantalla.

El **HTML semántico** es usar la etiqueta que dice qué es cada cosa: `<button>` para un botón, `<label>` para el nombre de un campo, `alt` para describir una imagen. El navegador ya sabe manejar esas etiquetas con teclado y con lector; un `<div>` no.

#### Ejemplos

```animacion
a30-semantico
```

![Captura real (ejemplo 1 del tema 1): la página muestra «Pan de bono · Agregar · Unidades: 1»](./figures/m30-tema1-ej1.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `<button>` de verdad | Tab llega, Enter y Espacio funcionan, el lector dice «botón» | Un `<div (click)>` es invisible para el teclado |
| `<main>`, `<nav>`, `<h1>` | El lector entiende el mapa de la página | Todo suena igual |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un div que parece botón**

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // El contador que suben los botones de la plantilla
  unidades = signal(0);
}
```

`src/app/app.html`

```html
<h1>Pan de bono</h1>
<!-- Error a propósito: un div con (click) no recibe foco con Tab ni responde a Enter -->
<div (click)="unidades.set(unidades() + 1)">Agregar</div>
<p>Unidades: {{ unidades() }}</p>
```

```resultado
<h1>Pan de bono</h1>
<div>Agregar</div>
<p>Unidades: 1</p>
```

Con el mouse funciona: un clic dio «Unidades: 1». Pero en la prueba, tres Tab seguidos nunca llevaron el foco a «Agregar», y Enter no sumó nada. El lector lo lee como texto suelto, no como botón.

**Ejemplo 2 · Cambiarlo por un button**

`src/app/app.ts` queda igual que en el ejemplo 1.

`src/app/app.html`

```html
<h1>Pan de bono</h1>
<!-- Un button de verdad: Tab llega, Enter y Espacio lo activan y el lector dice «botón» -->
<button (click)="unidades.set(unidades() + 1)">Agregar</button>
<p>Unidades: {{ unidades() }}</p>
```

```resultado
<h1>Pan de bono</h1>
<button>Agregar</button>
<p>Unidades: 2</p>
```

El primer Tab llevó el foco al botón; Enter sumó 1 y Espacio sumó otro. El lector lo anuncia como «Agregar, botón».

**Ejemplo 3 · Etiqueta y texto alternativo**

`src/app/app.ts` queda igual que en el ejemplo 1.

`src/app/app.html`

```html
<h1>Pan de bono</h1>
<!-- alt describe la foto para quien no la ve -->
<img src="pan-de-bono.jpg" alt="Pan de bono recién horneado" />
<button (click)="unidades.set(unidades() + 1)">Agregar</button>
<p>Unidades: {{ unidades() }}</p>
<!-- El label envuelve el campo: el lector lo anuncia y un clic en el texto enfoca el campo -->
<label>Correo para avisarte <input type="email" /></label>
```

```resultado
<h1>Pan de bono</h1>
<img alt="Pan de bono recién horneado">
<button>Agregar</button>
<p>Unidades: 0</p>
<label>Correo para avisarte <input type="email"></label>
```

Como `pan-de-bono.jpg` no existe, el navegador muestra el `alt` en su lugar. Tocar «Correo para avisarte» puso el cursor en el campo, y el lector lo nombra igual. Una imagen que es solo adorno lleva `alt=""`, para que el lector la salte.

#### Comprueba que funciona

1. Guarda `app.ts` y `app.html` del ejemplo 1, haz clic en «Agregar» y luego presiona Tab tres veces. Debes ver: el clic da «Unidades: 1», pero el foco nunca llega a «Agregar» y Enter no suma.
2. Guarda el `app.html` del ejemplo 2, recarga y presiona Tab una vez y luego Enter y Espacio. Debes ver: el borde de foco en «Agregar» y «Unidades: 2».
3. Guarda el `app.html` del ejemplo 3 y haz clic en el texto «Correo para avisarte». Debes ver: el texto «Pan de bono recién horneado» donde iría la foto, y el cursor dentro del campo de correo.

**Si no ves eso:** en el paso 1 Tab sí llega a «Agregar» → guardaste el `<button>` del ejemplo 2 desde el principio; vuelve al `<div>`. En el paso 3 el clic no pone el cursor en el campo → el `<input>` quedó fuera del `<label>`; debe ir dentro de la misma etiqueta.

### Tema 2: Gestión del foco al cambiar de ruta · Intermedio · 20 min

#### Explicación

El **foco** es el elemento que recibe el teclado en este momento (el que tiene el borde resaltado). Cuando el router cambia de página, el foco se queda en el enlace del menú, y quien usa lector de pantalla no se entera de que la página cambió.

La solución que propone la guía de Angular: escuchar **NavigationEnd**, el evento del router que avisa «la navegación terminó», y ahí mover el foco al título `<h1>` de la página nueva. El `<h1>` lleva `tabindex="-1"`: sin eso no acepta el foco.

#### Ejemplos

```animacion
a30-foco-ruta
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| El foco al cambiar de página | El lector anuncia dónde quedó la persona | Se queda en el enlace y no anuncia nada |
| `<h1 tabindex="-1">` + `focus()` | El título recibe el foco por código | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El foco se queda en el menú**

Dos páginas con su título, y un menú.

`src/app/inicio.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-inicio',
  // tabindex="-1": el título puede recibir el foco por código, pero Tab no se detiene en él
  template: `<h1 tabindex="-1">Inicio</h1><p>Bienvenido a La Espiga.</p>`,
})
export class Inicio {}
```

`src/app/productos.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-productos',
  // Mismo patrón: cada página empieza con su h1 enfocable
  template: `<h1 tabindex="-1">Productos</h1><button>Agregar pan de bono</button>`,
})
export class Productos {}
```

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Inicio } from './inicio';
import { Productos } from './productos';

export const routes: Routes = [
  // Dos páginas para probar a dónde va el foco al navegar
  { path: '', component: Inicio },
  { path: 'productos', component: Productos },
];
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  // Sin manejo del foco: al cambiar de página el foco se queda en el enlace
  imports: [RouterOutlet, RouterLink],
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<nav>
  <a routerLink="/">Inicio</a>
  <a routerLink="/productos">Productos</a>
</nav>
<!-- main marca el contenido principal; ahí aparece cada página -->
<main>
  <router-outlet />
</main>
```

```resultado
<nav><a href="/">Inicio</a> <a href="/productos">Productos</a></nav>
<main>
  <h1>Productos</h1>
  <button>Agregar pan de bono</button>
</main>
```

Es la página después de tocar «Productos». En la prueba, el foco siguió en el enlace «Productos» del menú: el lector no anunció nada nuevo.

**Ejemplo 2 · Llevar el foco al título**

`inicio.ts`, `productos.ts`, `app.routes.ts` y `app.html` quedan igual que en el ejemplo 1.

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink],
  templateUrl: './app.html',
})
export class App {
  private router = inject(Router);

  constructor() {
    // Cada vez que termina una navegación…
    this.router.events
      .pipe(filter(e => e instanceof NavigationEnd))
      .subscribe(() => {
        const titulo = document.querySelector('main h1') as HTMLElement | null;
        // …el foco pasa al h1 de la página nueva y el lector la anuncia
        titulo?.focus();
      });
  }
}
```

```resultado
<nav><a href="/">Inicio</a> <a href="/productos">Productos</a></nav>
<main>
  <h1>Productos</h1>
  <button>Agregar pan de bono</button>
</main>
```

Se ve igual, pero ahora, al tocar «Productos», el foco quedó en `<h1 tabindex="-1">Productos</h1>`: el lector dice «Productos, encabezado». `filter` deja pasar solo `NavigationEnd`, y el `?.` evita un error si la página no tiene `<h1>`.

#### Comprueba que funciona

1. Guarda los cinco archivos del ejemplo 1, abre la página, llega con Tab al enlace «Productos» y presiona Enter. Debes ver: el título «Productos» y el botón «Agregar pan de bono», pero el borde de foco sigue en el enlace del menú.
2. Guarda el `app.ts` del ejemplo 2 y repite. Debes ver: la misma página, y en la consola `document.activeElement.outerHTML` da `<h1 tabindex="-1">Productos</h1>`.

**Si no ves eso:** el foco no se mueve con el ejemplo 2 → al `<h1>` le falta `tabindex="-1"`, o el `<router-outlet />` no está dentro de `<main>` y `main h1` no encuentra nada. El build dice que `filter` no existe → falta `import { filter } from 'rxjs';`.

### Tema 3: cdkTrapFocus en modales · Intermedio · 20 min

#### Explicación

Un **modal** es una ventana que aparece encima de la página y pide una respuesta antes de seguir. Mientras está abierto, Tab no debe salir de él. La directiva **cdkTrapFocus** (trampa de foco), de `@angular/cdk/a11y`, encierra el foco dentro del elemento donde la pones.

Con **cdkTrapFocusAutoCapture**, al abrir el modal el foco entra solo, y al cerrarlo vuelve al botón que lo abrió.

#### Ejemplos

```animacion
a30-trap-focus
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `role="dialog"` + `aria-labelledby` | El lector dice «Confirmar pedido, diálogo» | — |
| `cdkTrapFocus` | Tab da vueltas dentro del modal | El foco se escapa a «Ayuda», detrás del modal |
| Escape para cerrar | Lo esperado en cualquier modal | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un modal sin trampa**

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Controla si el modal está abierto
  abierto = signal(false);
}
```

`src/app/app.html`

```html
<button (click)="abierto.set(true)">Hacer pedido</button>
@if (abierto()) {
  <!-- role=dialog y aria-labelledby: el lector dice «Confirmar pedido, diálogo» -->
  <div role="dialog" aria-modal="true" aria-labelledby="titulo-modal">
    <h2 id="titulo-modal">Confirmar pedido</h2>
    <button (click)="abierto.set(false)">Confirmar</button>
    <button (click)="abierto.set(false)">Cancelar</button>
  </div>
}
<!-- Problema: sin trampa de foco, Tab sale del modal y llega a este enlace -->
<a href="/ayuda">Ayuda</a>
```

```resultado
<button>Hacer pedido</button>
<h2>Confirmar pedido</h2>
<button>Confirmar</button> <button>Cancelar</button>
<p><a href="/ayuda">Ayuda</a></p>
```

Es la página con el modal abierto. `role="dialog"` y `aria-labelledby` hacen que el lector diga «Confirmar pedido, diálogo». Pero el foco se quedó en «Hacer pedido», y el tercer Tab ya salió del modal: llegó a «Ayuda».

**Ejemplo 2 · Encerrar el foco**

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { CdkTrapFocus } from '@angular/cdk/a11y';

@Component({
  selector: 'app-root',
  // CdkTrapFocus viene de @angular/cdk/a11y
  imports: [CdkTrapFocus],
  templateUrl: './app.html',
})
export class App {
  abierto = signal(false);
}
```

`src/app/app.html`

```html
<button (click)="abierto.set(true)">Hacer pedido</button>
@if (abierto()) {
  <div role="dialog" aria-modal="true" aria-labelledby="titulo-modal"
       <!-- La trampa mantiene el Tab dentro; AutoCapture mete el foco al abrir; Escape cierra -->
       cdkTrapFocus [cdkTrapFocusAutoCapture]="true" (keydown.escape)="abierto.set(false)">
    <h2 id="titulo-modal">Confirmar pedido</h2>
    <button (click)="abierto.set(false)">Confirmar</button>
    <button (click)="abierto.set(false)">Cancelar</button>
  </div>
}
<a href="/ayuda">Ayuda</a>
```

```resultado
<button>Hacer pedido</button>
<h2>Confirmar pedido</h2>
<button>Confirmar</button> <button>Cancelar</button>
<p><a href="/ayuda">Ayuda</a></p>
```

Al abrir, el foco entró solo a «Confirmar». Tab fue a «Cancelar» y de ahí volvió a «Confirmar», sin llegar nunca a «Ayuda». Escape cerró el modal y el foco regresó a «Hacer pedido».

#### Comprueba que funciona

1. Guarda los archivos del ejemplo 1, toca «Hacer pedido» y presiona Tab tres veces. Debes ver: «Confirmar pedido» con sus dos botones, y el tercer Tab ya está en «Ayuda», fuera del modal.
2. Instala `@angular/cdk` si no lo tienes, guarda los del ejemplo 2 y toca «Hacer pedido». Debes ver: el foco entra solo a «Confirmar»; Tab va a «Cancelar» y vuelve a «Confirmar», sin llegar a «Ayuda».
3. Presiona Escape. Debes ver: el modal se cierra y el foco vuelve a «Hacer pedido».

4. **Rompe y comprueba · 2 min:** en `app.html` del ejemplo 2 borra `cdkTrapFocus [cdkTrapFocusAutoCapture]="true"`, guarda, toca «Hacer pedido» y presiona Tab tres veces. Debes ver: el foco pasa por «Confirmar» y «Cancelar» y se escapa a «Ayuda», detrás del modal. Vuelve a ponerlo.

**Si no ves eso:** Tab sigue saliendo del modal → falta `CdkTrapFocus` en el `imports` de `app.ts`; sin él, `cdkTrapFocus` es un atributo más. El foco no entra solo al abrir → falta `[cdkTrapFocusAutoCapture]="true"`.

### Tema 4: aria-live y LiveAnnouncer · Intermedio · 15 min

#### Explicación

Cuando algo cambia lejos del foco (el contador del carrito, un mensaje de «guardado»), el lector de pantalla no lo lee solo. **aria-live** marca una **zona viva**: un elemento cuyo texto, al cambiar, se lee en voz alta. Con `polite` (amable) espera a que el lector termine lo que estaba diciendo.

**LiveAnnouncer**, de `@angular/cdk/a11y`, anuncia un mensaje desde el código, aunque no esté escrito en la página: crea por dentro su propia zona viva, escondida a la vista.

#### Ejemplos

```animacion
a30-live-announcer
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `aria-live="polite"` | El lector anuncia el cambio sin mover el foco | El número cambia en silencio |
| `LiveAnnouncer` | Anunciar desde código lo que no se ve | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Una zona viva**

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  cantidad = signal(0);

  // Solo cambia el número: el anuncio lo hace aria-live en la plantilla
  agregar() {
    this.cantidad.update(n => n + 1);
  }
}
```

`src/app/app.html`

```html
<button (click)="agregar()">Agregar pan de bono</button>
<!-- aria-live=polite: el lector lee el cambio cuando termina lo que estaba diciendo -->
<p aria-live="polite">Carrito: {{ cantidad() }} productos</p>
```

```resultado
<button>Agregar pan de bono</button>
<p>Carrito: 2 productos</p>
```

Es la página después de dos clics. Cada vez que el número cambia, el lector dice «Carrito: 2 productos» sin que el foco se mueva del botón.

**Ejemplo 2 · Anunciar desde el código**

`src/app/app.html` queda igual que en el ejemplo 1.

`src/app/app.ts`

```ts
import { Component, inject, signal } from '@angular/core';
import { LiveAnnouncer } from '@angular/cdk/a11y';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // LiveAnnouncer anuncia un texto sin mostrarlo en pantalla
  private announcer = inject(LiveAnnouncer);
  cantidad = signal(0);

  agregar() {
    this.cantidad.update(n => n + 1);
    // Lo que se oye puede ser distinto de lo que se ve
    this.announcer.announce('Pan de bono agregado al carrito');
  }
}
```

Después de tocar «Agregar pan de bono»:

```resultado
<button>Agregar pan de bono</button>
<p>Carrito: 1 productos</p>
```

Lo anunciado no se ve. En F12 (Elementos), al final del `<body>` apareció `<div class="cdk-live-announcer-element cdk-visually-hidden" aria-atomic="true" aria-live="polite" id="cdk-live-announcer-0">Pan de bono agregado al carrito</div>`.

#### Comprueba que funciona

1. Guarda los archivos del ejemplo 1 y toca «Agregar pan de bono» dos veces. Debes ver: «Carrito: 2 productos», y en F12 (Elementos), el párrafo con `aria-live="polite"`.
2. Guarda el `app.ts` del ejemplo 2, recarga y toca el botón una vez. Debes ver: «Carrito: 1 productos» y, al final del `<body>` en Elementos, un `<div class="cdk-live-announcer-element cdk-visually-hidden" …>` con el texto «Pan de bono agregado al carrito».

**Si no ves eso:** no encuentras el texto del anuncio → no tocaste el botón después de recargar; el texto entra con cada `announce`, y no se ve en la página porque `cdk-visually-hidden` lo esconde. El build dice que no encuentra `@angular/cdk/a11y` → instala el CDK con `npm install @angular/cdk`.

### Tema 5: Angular Aria · Avanzado · 20 min

#### Explicación

**Angular Aria** es el paquete `@angular/aria` del equipo de Angular: directivas **headless** (sin estilos) para piezas difíciles de hacer accesibles a mano, como pestañas, acordeones, menús, listas de selección, árboles y barras de herramientas. Ellas ponen los roles ARIA y el manejo del teclado; tú pones el HTML y el CSS.

No viene con `ng new`: se instala con `npm install @angular/aria` (en el laboratorio, la versión 22.3.2). Cada pieza se importa de su propia ruta; las pestañas, de `@angular/aria/tabs`.

#### Ejemplos

```animacion
a30-angular-aria
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `@angular/aria` (ngTabs) | Pestañas con roles y teclado ya resueltos | Habría que escribir cada `role` y cada flecha a mano |
| Flechas, Inicio y Fin | Navegación estándar entre pestañas | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Pestañas accesibles**

`ngTabs` envuelve todo, `ngTabList` agrupa las pestañas, cada `ngTab` se une con el `ngTabPanel` del mismo `value`, y `ngTabContent` dibuja el contenido solo cuando su pestaña se abre.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { Tab, TabContent, TabList, TabPanel, Tabs } from '@angular/aria/tabs';

@Component({
  selector: 'app-root',
  // Las piezas de pestañas de @angular/aria: roles y teclado ya resueltos
  imports: [Tabs, TabList, Tab, TabPanel, TabContent],
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<div ngTabs>
  <!-- selectedTab elige la pestaña abierta al empezar -->
  <div ngTabList selectedTab="bono">
    <button ngTab value="bono">Pan de bono</button>
    <button ngTab value="almojabana">Almojábana</button>
  </div>
  <div ngTabPanel value="bono">
    <!-- ngTabContent: el contenido se crea solo cuando su pestaña se abre -->
    <ng-template ngTabContent>Queso costeño y almidón de yuca.</ng-template>
  </div>
  <div ngTabPanel value="almojabana">
    <ng-template ngTabContent>Cuajada y harina de maíz.</ng-template>
  </div>
</div>
```

```resultado
<button>Pan de bono</button> <button>Almojábana</button>
<p>Queso costeño y almidón de yuca.</p>
```

`selectedTab="bono"` abrió la primera pestaña. En F12, cada `ngTab` recibió `role="tab"` y `aria-selected="true"` o `"false"`, y cada panel `role="tabpanel"`: no escribiste ninguno de esos atributos.

**Ejemplo 2 · Manejarlas con el teclado**

El mismo código del ejemplo 1. Después de presionar Tab y luego la flecha derecha:

```resultado
<button>Pan de bono</button> <button>Almojábana</button>
<p>Cuajada y harina de maíz.</p>
```

Tab llegó a la pestaña elegida y la flecha derecha pasó a «Almojábana», que se abrió sola. Otra flecha derecha volvió a «Pan de bono» (da la vuelta), e Inicio y Fin van a la primera y a la última.

#### Comprueba que funciona

1. Instala con `npm install @angular/aria`, guarda `app.ts` y `app.html` del ejemplo 1 y abre la página. Debes ver: las pestañas «Pan de bono» y «Almojábana», y el texto «Queso costeño y almidón de yuca.»
2. En F12 (Elementos), revisa el botón «Pan de bono». Debes ver: `role="tab"` y `aria-selected="true"`, sin que los hayas escrito.
3. Presiona Tab y luego la flecha derecha. Debes ver: «Cuajada y harina de maíz.» Otra flecha derecha vuelve a «Queso costeño y almidón de yuca.»

**Si no ves eso:** no se ve ningún texto de panel → falta `selectedTab="bono"` en el `ngTabList`, o el `value` de la pestaña no coincide con el del panel. Las flechas no cambian de pestaña → falta alguna directiva en el `imports` (`Tabs, TabList, Tab, TabPanel, TabContent`).

### Tema 6: Pruebas con axe-core · Avanzado · 15 min

#### Explicación

**axe-core** es una biblioteca que revisa una página con cientos de reglas de accesibilidad: imágenes sin `alt`, botones sin nombre, campos sin etiqueta, contraste de colores. Para usarla en las pruebas de Playwright (capítulo 23) se instala su adaptador: `npm install -D @axe-core/playwright`.

Una revisión automática encuentra solo una parte de los problemas: el resto se prueba a mano, con teclado y lector.

#### Ejemplos

```animacion
a30-axe
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| axe-core | Cientos de reglas de accesibilidad automáticas | Revisar a mano regla por regla |
| `@axe-core/playwright` | axe dentro de las pruebas E2E | — |
| Violaciones con `impact` | Dicen qué arreglar primero | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Una página con dos problemas**

Una imagen sin `alt` y un botón que solo tiene un ícono vacío. La aplicación debe estar encendida en `http://localhost:4200` (por ejemplo, con `ng serve` en otra terminal).

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // El mismo contador; lo que se revisa aquí es la plantilla
  unidades = signal(0);
}
```

`src/app/app.html`

```html
<main>
  <h1>Pan de bono</h1>
  <!-- Error a propósito: imagen sin alt y botón sin nombre; axe los va a encontrar -->
  <img src="pan-de-bono.jpg" />
  <button (click)="unidades.set(unidades() + 1)"><span class="icono-mas"></span></button>
  <p>Unidades: {{ unidades() }}</p>
</main>
```

`playwright.config.ts`

```ts
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://localhost:4200' },
});
```

`e2e/a11y.spec.ts`

```ts
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('la página no tiene problemas de accesibilidad', async ({ page }) => {
  await page.goto('/');
  // axe revisa la página abierta con sus reglas de accesibilidad
  const resultado = await new AxeBuilder({ page }).analyze();
  const reglasRotas = resultado.violations.map(v => v.id);
  // La prueba exige cero reglas rotas
  expect(reglasRotas).toEqual([]);
});
```

```salida
$ npx playwright test e2e/a11y.spec.ts
Running 1 test using 1 worker

  ✘  1 e2e/a11y.spec.ts:4:5 › la página no tiene problemas de accesibilidad (599ms)

  1) e2e/a11y.spec.ts:4:5 › la página no tiene problemas de accesibilidad ──────────────────────────

    Error: expect(received).toEqual(expected) // deep equality

    - Expected  - 1
    + Received  + 4

    - Array []
    + Array [
    +   "button-name",
    +   "image-alt",
    + ]

       6 |   const resultado = await new AxeBuilder({ page }).analyze();
       7 |   const reglasRotas = resultado.violations.map(v => v.id);
    >  8 |   expect(reglasRotas).toEqual([]);
         |                       ^
       9 | });

  1 failed
```

`violations` es la lista de reglas rotas; aquí se guardó solo su nombre (`id`). `button-name`: un botón sin nombre. `image-alt`: una imagen sin `alt`.

**Ejemplo 2 · Arreglarlos**

`src/app/app.ts`, `playwright.config.ts` y `e2e/a11y.spec.ts` quedan igual que en el ejemplo 1.

`src/app/app.html`

```html
<main>
  <h1>Pan de bono</h1>
  <img src="pan-de-bono.jpg" alt="Pan de bono recién horneado" />
  <!-- Arreglado: alt en la imagen y aria-label en el botón de solo ícono -->
  <button (click)="unidades.set(unidades() + 1)" aria-label="Agregar pan de bono"><span class="icono-mas"></span></button>
  <p>Unidades: {{ unidades() }}</p>
</main>
```

```salida
$ npx playwright test e2e/a11y.spec.ts
Running 1 test using 1 worker

  ✓  1 e2e/a11y.spec.ts:4:5 › la página no tiene problemas de accesibilidad (849ms)

  1 passed (2.2s)
```

El `alt` describe la imagen y `aria-label` le da nombre al botón: axe ya no encuentra nada.

#### Comprueba que funciona

1. Instala con `npm install -D @axe-core/playwright`, deja `ng serve` encendido, guarda los archivos del ejemplo 1 y ejecuta `npx playwright test e2e/a11y.spec.ts`. Debes ver: `1 failed` y, en la lista recibida, `"button-name"` e `"image-alt"`.
2. Guarda el `app.html` del ejemplo 2 y repite el comando. Debes ver: `✓  1 e2e/a11y.spec.ts:4:5 › la página no tiene problemas de accesibilidad` y `1 passed`.

**Si no ves eso:** la prueba falla con un error de conexión → `ng serve` no está encendido en `http://localhost:4200`. Sale una regla de más (por ejemplo, de contraste) → tienes estilos o contenido distinto al del ejemplo; quita lo que no está en el `app.html` del tema.

### Tema 7: Navegación solo con teclado · Básico · 15 min

#### Explicación

Mucha gente no usa mouse. Con **Tab** se avanza al siguiente elemento que se puede usar (enlaces, botones, campos), con **Shift+Tab** se retrocede, **Enter** activa enlaces y botones, **Espacio** activa botones y **Escape** cierra ventanas.

El orden de Tab es el orden del HTML. Por eso conviene que el HTML siga el orden en que se lee la página, y que nunca se quite el borde de foco con CSS sin poner otro en su lugar.

#### Ejemplos

```animacion
a30-teclado
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Recorrer la tienda solo con Tab y Enter | La prueba más barata de accesibilidad | — |
| `:focus-visible` | Se ve dónde está el foco | La persona se pierde |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Recorrer la página con Tab**

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Contador para probar la página solo con teclado
  unidades = signal(0);
}
```

`src/app/app.html`

```html
<nav>
  <a href="/">Inicio</a>
  <a href="/pedido">Pedido</a>
</nav>
<h1>Pan de bono</h1>
<!-- Error a propósito: Tab nunca llega a un span -->
<span (click)="unidades.set(unidades() + 1)">Agregar (span)</span>
<!-- Este sí se alcanza con Tab y se activa con Enter -->
<button (click)="unidades.set(unidades() + 1)">Agregar</button>
<label>Cantidad <input type="number" /></label>
<p>Unidades: {{ unidades() }}</p>
```

```resultado
<nav><a href="/">Inicio</a> <a href="/pedido">Pedido</a></nav>
<h1>Pan de bono</h1>
<span>Agregar (span)</span> <button>Agregar</button>
<label>Cantidad <input type="number"></label>
<p>Unidades: 0</p>
```

En la prueba, Tab recorrió en este orden: «Inicio», «Pedido», «Agregar», el campo Cantidad. El título y «Agregar (span)» se saltaron: un `<span>` con `(click)` no recibe el foco. Shift+Tab volvió del campo hacia atrás.

**Ejemplo 2 · Que el foco se vea**

`src/app/app.ts` y `src/app/app.html` quedan igual que en el ejemplo 1.

`src/styles.css`

```css
/* Muestra dónde está el foco cuando se navega con teclado */
:focus-visible {
  outline: 3px solid #8a4b08;
  outline-offset: 2px;
}
```

```resultado
<nav><a href="/">Inicio</a> <a href="/pedido">Pedido</a></nav>
<h1>Pan de bono</h1>
<span>Agregar (span)</span> <button>Agregar</button>
<label>Cantidad <input type="number"></label>
<p>Unidades: 0</p>
```

Al llegar con Tab, el botón «Agregar» mostró un borde café de 3 px, separado 2 px. Con un clic del mouse no apareció: `:focus-visible` solo se aplica cuando el foco llega con el teclado. Nunca escribas `outline: none` sin poner otro borde.

#### Comprueba que funciona

1. Guarda los archivos del ejemplo 1, haz clic en la barra de direcciones y presiona Tab varias veces. Debes ver: el foco pasa por «Inicio», «Pedido», «Agregar» y el campo Cantidad, y se salta el título y «Agregar (span)».
2. Presiona Shift+Tab desde el campo. Debes ver: el foco regresa a «Agregar».
3. Guarda el `:focus-visible` del ejemplo 2 en `src/styles.css` y llega con Tab a «Agregar». Debes ver: un borde café de 3 px; con un clic del mouse, el borde no aparece.

**Si no ves eso:** el borde no cambia → pusiste la regla en `app.css`, que solo aplica a ese componente; va en `src/styles.css`. En Safari, Tab salta los enlaces → es una opción del navegador (Opción+Tab los incluye).

### Tema 8: El error más común · Básico · 10 min

#### Explicación

Un botón que solo muestra un ícono o un signo (`+`, `×`, una papelera) no tiene **nombre accesible**: el lector de pantalla no sabe qué hace. No aparece ningún error al construir; se descubre con una prueba por rol (Testing Library, capítulo 22) o escuchando la página.

#### Ejemplos

```animacion
a30-boton-sin-nombre
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Botón solo con ícono | No tiene nombre accesible | El lector no sabe qué hace |
| `aria-label="Quitar"` | Nombre que no se ve pero se oye | — |
| Prueba por rol | `getByRole('button', { name: … })` lo detecta | Se descubre tarde |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Provocar el error**

`src/app/boton.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-boton',
  // Error a propósito: el lector solo dice «más, botón»
  template: `<button>+</button>`,
})
export class Boton {}
```

`src/app/boton.spec.ts`

```ts
import { render, screen } from '@testing-library/angular';
import { Boton } from './boton';

describe('Boton', () => {
  it('tiene un botón para agregar pan de bono', async () => {
    await render(Boton);
    // Buscar por rol y nombre falla si el botón no tiene nombre accesible
    expect(screen.getByRole('button', { name: 'Agregar pan de bono' })).toBeTruthy();
  });
});
```

```salida
$ ng test --watch=false
 FAIL   mi-primera-app  src/app/boton.spec.ts > Boton > tiene un botón para agregar pan de bono
TestingLibraryElementError: Unable to find an accessible element with the role "button" and name "Agregar pan de bono"
Here are the accessible roles:
  button:
  Name "+":
  <button />
  --------------------------------------------------

 Test Files  1 failed (1)
      Tests  1 failed (1)
```

Testing Library encontró un botón, pero su nombre es «+». Así lo lee también el lector de pantalla.

**Ejemplo 2 · Darle nombre con aria-label**

`src/app/boton.spec.ts` queda igual que en el ejemplo 1.

`src/app/boton.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-boton',
  // aria-label le da el nombre que se oye
  template: `<button aria-label="Agregar pan de bono">+</button>`,
})
export class Boton {}
```

```salida
$ ng test --watch=false
 Test Files  1 passed (1)
      Tests  1 passed (1)
```

El botón sigue mostrando «+», pero su nombre es «Agregar pan de bono». Si el botón ya tiene texto visible («Agregar al carrito»), no le pongas `aria-label`: el texto ya es su nombre.

**Ejemplo 3 · Un nombre que depende de un dato**

`src/app/boton.ts`

```ts
import { Component, input } from '@angular/core';

@Component({
  selector: 'app-boton',
  // El nombre se arma con el producto que llega por input
  template: `<button [aria-label]="'Agregar ' + producto()">+</button>`,
})
export class Boton {
  producto = input('pan de bono');
}
```

`src/app/boton.spec.ts`

```ts
import { render, screen } from '@testing-library/angular';
import { Boton } from './boton';

describe('Boton', () => {
  it('nombra el producto que agrega', async () => {
    // inputs pasa el valor del input() en la prueba
    await render(Boton, { inputs: { producto: 'almojábana' } });
    expect(screen.getByRole('button', { name: 'Agregar almojábana' })).toBeTruthy();
  });
});
```

```salida
$ ng test --watch=false
 Test Files  1 passed (1)
      Tests  1 passed (1)
```

`[aria-label]` enlaza el atributo a una expresión: con el input `almojábana`, el botón se llama «Agregar almojábana».

#### Comprueba que funciona

1. Guarda `boton.ts` y `boton.spec.ts` del ejemplo 1 y ejecuta `ng test --watch=false`. Debes ver: `TestingLibraryElementError: Unable to find an accessible element with the role "button" and name "Agregar pan de bono"` y, debajo, `Name "+":`.
2. Guarda el `boton.ts` del ejemplo 2 (con `aria-label`) y repite. Debes ver: `Tests  1 passed (1)`; la página sigue mostrando «+».
3. Guarda los dos archivos del ejemplo 3 y repite. Debes ver: `Tests  1 passed (1)`.

**Si no ves eso:** el build dice que no encuentra `@testing-library/angular` → instálalo con `npm install -D @testing-library/angular`. Corren más pruebas de las esperadas → hay otros `.spec.ts` en el proyecto; fíjate solo en la línea de `boton.spec.ts`.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng30-a11y
pregunta: En la abreviatura a11y, ¿qué representa el número 11?
respuesta: 11
tolerancia: 0
pista: Es la cantidad de letras entre la primera y la última de "accessibility".
paso: a11y abrevia accessibility.
paso: El 11 son las letras entre la a inicial y la y final.
```

```practica
id: ng30-semantico
pregunta: Para un botón accesible (que funcione con teclado y lector de pantalla sin trabajo extra), ¿qué etiqueta usas?
opciones:
- Un <div> con (click)
- [x] Un <button>
- Un <span> con role
- Una <a> sin href
pista: La etiqueta correcta ya trae el comportamiento de teclado y lector.
paso: Un <div> no es enfocable ni activable por teclado sin código extra.
paso: <button> ya lo maneja todo: foco, Enter, Espacio y lector.
```

```practica
id: ng30-foco
pregunta: Al cambiar de ruta en una SPA, ¿qué problema de accesibilidad hay que resolver?
opciones:
- Las imágenes no cargan
- [x] El foco se queda en el menú y el lector no anuncia que la página cambió
- El CSS no aplica
- Se pierde el estado
pista: Quien usa lector de pantalla no "ve" el cambio si el foco no se mueve.
paso: Tras navegar, el foco sigue en el enlace del menú.
paso: Hay que mover el foco al nuevo contenido para que el lector lo anuncie.
```
