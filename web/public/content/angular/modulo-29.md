# Módulo 29: SSR e hidratación

**Objetivo:** agregar SSR a la panadería, construir y encender su servidor, hidratar la página (completa o por partes), evitar pedir los datos dos veces, elegir cómo se arma cada ruta y no usar en el servidor lo que solo existe en el navegador.

**Vienes de:** [Módulo 28: Rendimiento avanzado](/curso/angular/28).

**Sigues con:** [Módulo 30: Accesibilidad (a11y)](/curso/angular/30).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

En cada ejemplo está el código completo: escríbelo en tu aplicación (carpeta `src/app`, capítulo 0) y guarda; tu página debe verse igual.

## Aprende construyendo

### Tema 1: ng new --ssr y ng add @angular/ssr · Básico · 15 min

#### Explicación

Sin SSR, el servidor entrega un `index.html` casi vacío y el navegador arma la página con JavaScript. Con **SSR** (Server-Side Rendering, renderizado en el servidor), un programa en Node arma el HTML completo antes de enviarlo: se ve más rápido y los buscadores leen el contenido.

Una aplicación nueva se crea con `ng new tienda --ssr`; a una que ya existe se le agrega con `ng add @angular/ssr`. Los dos crean los mismos archivos.

#### Ejemplos

```animacion
a29-ng-add
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ng new --ssr` / `ng add @angular/ssr` | Agregan el renderizado en el servidor | Solo habría página en blanco hasta cargar el JS |
| `src/server.ts` | El servidor Express | — |
| `main.server.ts` y `app.config.server.ts` | Arrancan Angular dentro de Node | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Agregar SSR a la tienda**

1. Abre la terminal en la carpeta de tu aplicación (la del capítulo 0).
2. Escribe `ng add @angular/ssr` y acepta con Enter: instala `@angular/ssr`, `@angular/platform-server` y `express` (el servidor web de Node).
3. Mira las líneas `CREATE` (archivos nuevos) y `UPDATE` (archivos cambiados).

```salida
$ ng add @angular/ssr
CREATE src/main.server.ts (292 bytes)
CREATE src/app/app.config.server.ts (426 bytes)
CREATE src/app/app.routes.server.ts (166 bytes)
CREATE src/server.ts (1609 bytes)
UPDATE angular.json (2156 bytes)
UPDATE tsconfig.app.json (416 bytes)
UPDATE package.json (1029 bytes)
UPDATE src/app/app.config.ts (406 bytes)
```

`src/server.ts` es el servidor Express; `main.server.ts` arranca Angular dentro de él. En `package.json` aparece el script `serve:ssr:mi-primera-app`, que lo enciende.

#### Comprueba que funciona

1. Antes de agregar nada, corre `ng serve` y abre `localhost:4200`. Debes ver: tu tienda del capítulo anterior, igual que antes; si no arranca, arréglala primero.
2. Detén `ng serve`, ejecuta `ng add @angular/ssr` y acepta con Enter. Debes ver: `CREATE src/main.server.ts`, `CREATE src/app/app.config.server.ts`, `CREATE src/app/app.routes.server.ts`, `CREATE src/server.ts` y `UPDATE src/app/app.config.ts`.
3. Abre `package.json` y busca en `scripts`. Debes ver: una línea `serve:ssr:mi-primera-app` (con el nombre de tu proyecto).

**Si no ves eso:** `ng add` falla al instalar → no hay internet o ya tenías una versión distinta de `@angular/ssr`; revisa el mensaje y vuelve a correrlo con conexión. Solo salen líneas `UPDATE` → el proyecto ya tenía SSR; mira si `src/server.ts` ya existe.

### Tema 2: Construir y servir con SSR · Básico · 15 min

#### Explicación

Con SSR, `ng build` crea dos programas: el del navegador, en `dist/<app>/browser`, y el del servidor, en `dist/<app>/server`. Además **prerenderiza**: arma por adelantado el HTML de las rutas y lo guarda como archivos.

Por seguridad, el servidor solo responde a los nombres de dominio que pongas en `angular.json`, dentro de `"options"` de `"build"`, bajo `"security"` → `"allowedHosts"`. `ng add` no crea esa lista, y sin ella el servidor responde 400 (petición rechazada).

#### Ejemplos

```animacion
a29-servir
```

![Captura real (ejemplo 3 del tema 2): la página muestra «Panadería La Espiga · Pan de bono recién horneado.»](./figures/m29-tema2-ej3.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `dist/<app>/browser` y `dist/<app>/server` | Los dos programas que crea `ng build` | — |
| Prerender | El HTML de las rutas se arma al construir | Cada visita lo armaría de nuevo |
| `security.allowedHosts` en `angular.json` | Nombres de dominio permitidos | 400: `Header "host" … is not allowed` |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Construir**

Una página mínima, recién agregado SSR.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
// Componente normal: con SSR, el servidor lo dibuja a HTML antes de enviarlo
export class App {}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<p>Pan de bono recién horneado.</p>
```

```salida
$ ng build
Browser bundles
Initial chunk files  | Names            |  Raw size | Estimated transfer size
main-VEPJGUXM.js     | main             | 232.56 kB |                64.74 kB
styles-5INURTSO.css  | styles           |   0 bytes |                 0 bytes
                     | Initial total    | 232.56 kB |                64.74 kB
Server bundles
Initial chunk files  | Names            |  Raw size
server.mjs           | server           | 968.92 kB |
main.server.mjs      | main.server      | 280.90 kB |
polyfills.server.mjs | polyfills.server | 250.03 kB |
chunk-C2KJ4ATU.mjs   | -                |   1.54 kB |
chunk-KYQQYI4M.mjs   | -                |   1.01 kB |
Lazy chunk files     | Names            |  Raw size
chunk-Q67QTYMB.mjs   | xhr2             |  12.17 kB |
chunk-W3EKM3DM.mjs   | xhr2             |  12.08 kB |
Prerendered 1 static route.
Application bundle generation complete. [30.966 seconds]
```

`Browser bundles` es lo del navegador; `Server bundles`, lo de Node. `Prerendered 1 static route.`: la página de inicio ya quedó armada en `dist/mi-primera-app/browser/index.html`.

**Ejemplo 2 · Encender el servidor: error 400**

Con el mismo código, se enciende el servidor (aquí en el puerto 4629; sin `PORT` usa el 4000) y se pide la página desde otra terminal.

```salida
$ PORT=4629 node dist/mi-primera-app/server/server.mjs
Node Express server listening on http://localhost:4629
ERROR: Bad Request ("http://localhost:4629/").
Header "host" with value "localhost:4629" is not allowed.

For more information, see https://angular.dev/best-practices/security#preventing-server-side-request-forgery-ssrf
```

```salida
$ curl http://localhost:4629/
Header "host" with value "localhost:4629" is not allowed.
```

`localhost` no está en `allowedHosts`, así que el servidor no arma la página: responde 400 con ese mensaje.

**Ejemplo 3 · Permitir localhost**

1. En `angular.json`, dentro de `"options"` del `"build"`, agrega la línea `"security": { "allowedHosts": ["localhost"] }` (una coma la separa de la opción anterior).
2. Cuando publiques la tienda, agrega también su dominio: `["localhost", "laespiga.co"]`.
3. Vuelve a correr `ng build` y enciende el servidor.

```salida
$ curl http://localhost:4629/
<app-root ng-version="22.3.2" ngh="0" ng-server-context="ssg"><h1>Panadería La Espiga</h1><p>Pan de bono recién horneado.</p></app-root>
```

```resultado
<h1>Panadería La Espiga</h1>
<p>Pan de bono recién horneado.</p>
```

El HTML ya trae el título y el párrafo: lo armó el servidor. `ssg` quiere decir que se armó al construir (prerenderizado).

#### Comprueba que funciona

1. Guarda `app.ts` y `app.html` del ejemplo 1 y ejecuta `ng build`. Debes ver: `Browser bundles`, `Server bundles`, `Prerendered 1 static route.` y `Application bundle generation complete.`
2. Ejecuta `PORT=4629 node dist/mi-primera-app/server/server.mjs` y, en otra terminal, `curl http://localhost:4629/`. Debes ver: `Header "host" with value "localhost:4629" is not allowed.`
3. Agrega `"security": { "allowedHosts": ["localhost"] }` en las `"options"` del `"build"` de `angular.json`, vuelve a construir, reinicia el servidor y repite el `curl`. Debes ver: dentro de la respuesta, `<h1>Panadería La Espiga</h1><p>Pan de bono recién horneado.</p>` y `ng-server-context="ssg"`.

**Si no ves eso:** sigue el 400 en el paso 3 → no reconstruiste después de cambiar `angular.json`, o no detuviste (Ctrl+C) y volviste a encender el servidor viejo. En Windows PowerShell, el paso 2 es `$env:PORT=4629; node dist/mi-primera-app/server/server.mjs`.

### Tema 3: provideClientHydration · Intermedio · 15 min

#### Explicación

La **hidratación** (hydration) es el paso en que Angular, ya en el navegador, toma el HTML que mandó el servidor y le conecta los eventos y los signals, sin borrarlo ni volver a dibujarlo. Se activa con `provideClientHydration()` en `app.config.ts`; `ng add` ya lo deja puesto.

En Angular 22 también vienen activadas la hidratación por partes (tema 4) y el **event replay** (repetición de eventos): un clic hecho antes de hidratar se ejecuta después.

#### Ejemplos

```animacion
a29-hidratacion
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Hidratación | El navegador conecta eventos y signals al HTML del servidor | Se borraría y volvería a dibujar todo |
| `provideClientHydration()` | La activa (ya lo deja `ng add`) | Parpadeo y trabajo doble |
| `ngh` y `jsaction` | Marcas que Angular usa para hidratar | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un botón que funciona después de hidratar**

`src/app/app.config.ts` queda como lo dejó `ng add`:

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideClientHydration } from '@angular/platform-browser';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // provideClientHydration: el navegador reutiliza el HTML del servidor en vez de volver a dibujarlo
    provideClientHydration(),
  ],
};
```

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // El botón solo funciona cuando la página ya se hidrató en el navegador
  unidades = signal(0);
}
```

`src/app/app.html`

```html
<h1>Pan de bono</h1>
<!-- El HTML llega del servidor; el clic se activa tras la hidratación -->
<button (click)="unidades.set(unidades() + 1)">Agregar</button>
<p>Unidades: {{ unidades() }}</p>
```

```salida
$ curl http://localhost:4629/
<app-root ng-version="22.3.2" ngh="0" ng-server-context="ssg"><h1>Pan de bono</h1><button jsaction="click:;">Agregar</button><p>Unidades: 0</p></app-root>
```

```resultado
<h1>Pan de bono</h1>
<button>Agregar</button>
<p>Unidades: 2</p>
```

El servidor mandó «Unidades: 0»; en el navegador se tocó «Agregar» dos veces y dice 2. `ngh` y `jsaction` son marcas que Angular usa para hidratar.

**Ejemplo 2 · Lo que dice la consola**

El mismo código, construido en modo desarrollo: `ng build --configuration development`.

```salida
Consola del navegador (F12):
Angular hydrated 1 component(s) and 7 node(s), 0 component(s) were skipped. 0 defer block(s) were configured to use incremental hydration. Learn more at https://v22.angular.dev/guide/hydration.
```

Se aprovechó 1 componente con sus 7 nodos (etiquetas y textos) y ninguno se tuvo que rehacer. Para apagar algo que viene activado existen `withNoIncrementalHydration()` y `withNoHttpTransferCache()`; lo normal es dejar `provideClientHydration()` sin nada.

#### Comprueba que funciona

1. Guarda `app.ts` y `app.html` del ejemplo 1, construye, enciende el servidor y ejecuta `curl http://localhost:4629/`. Debes ver: `<button jsaction="click:;">Agregar</button><p>Unidades: 0</p>`.
2. Abre `http://localhost:4629/` en el navegador y toca «Agregar» dos veces. Debes ver: «Unidades: 2».
3. Construye con `ng build --configuration development`, enciende el servidor y abre la consola (F12). Debes ver: `Angular hydrated 1 component(s) and 7 node(s), 0 component(s) were skipped.`

4. **Rompe y comprueba · 2 min:** en `app.config.ts` borra la línea `provideClientHydration(),`, construye y abre la página. Debes ver: el botón sigue sumando, pero en F12 → Elementos `<app-root>` ya no trae `ngh="0"`: sin hidratación, el navegador tiró el HTML del servidor y volvió a dibujar todo. Vuelve a ponerla.

**Si no ves eso:** el botón no suma → falta `provideClientHydration()` en `app.config.ts` o estás abriendo una página vieja; reinicia el servidor después de cada `ng build`. No sale el mensaje del paso 3 → construiste en producción; ese mensaje solo aparece con `--configuration development`.

### Tema 4: @defer (hydrate on ...) · Intermedio · 15 min

#### Explicación

La **hidratación incremental** (incremental hydration) hidrata la página por partes. Con `@defer (hydrate on viewport)`, el servidor arma el bloque y la persona lo ve de inmediato, pero su JavaScript se descarga y se conecta solo cuando el bloque aparece en pantalla.

Otros momentos: `hydrate on interaction` (al tocarlo), `hydrate on idle`, `hydrate on timer(5s)` y `hydrate never` (nunca, para lo que no tiene botones).

#### Ejemplos

```animacion
a29-hydrate-on
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `@defer (hydrate on viewport)` | El HTML llega armado; el JS se conecta al verlo | — |
| `hydrate on interaction` | Se hidrata al tocarlo y el primer clic se repite (event replay) | El primer clic se perdería |
| `withIncrementalHydration()` | Activa los `hydrate on` | El bloque se ve pero sus botones no hacen nada |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Hidratar las opiniones al bajar**

Los `hydrate on` necesitan activar la hidratación incremental: en `app.config.ts`, `provideClientHydration` recibe `withIncrementalHydration()`. Sin eso, el bloque se ve pero nunca se hidrata y sus botones no hacen nada.

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideClientHydration, withIncrementalHydration } from '@angular/platform-browser';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // withIncrementalHydration activa los @defer (hydrate on …)
    provideClientHydration(withIncrementalHydration()),
  ]
};
```

Las opiniones están muy abajo, con su botón «Me gusta».

`src/app/opiniones.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-opiniones',
  template: `
    <h2>Opiniones</h2>
    <p>«El mejor pan de bono de Bogotá»</p>
    <button (click)="likes.set(likes() + 1)">Me gusta ({{ likes() }})</button>
  `,
})
export class Opiniones {
  // Este estado solo existe en el navegador, después de hidratar el componente
  likes = signal(0);
}
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { Opiniones } from './opiniones';

@Component({
  selector: 'app-root',
  // Opiniones se usa dentro del @defer con hidratación incremental
  imports: [Opiniones],
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<!-- Espacio para que las opiniones queden fuera de la pantalla al abrir -->
<div style="height: 1500px">Más abajo están las opiniones.</div>
<!-- hydrate on viewport: el HTML ya está, pero se hidrata solo al verlo -->
@defer (hydrate on viewport) {
  <app-opiniones />
}
```

```salida
$ ng build
Lazy chunk files     | Names            |  Raw size | Estimated transfer size
chunk-TY3HESUX.js    | opiniones        | 550 bytes |               550 bytes
$ curl http://localhost:4629/
<app-root ng-version="22.3.2" ngh="1" ng-server-context="ssg"><h1>Panadería La Espiga</h1><div style="height: 1500px;">Más abajo están las opiniones.</div><!----><app-opiniones ngh="0"><h2>Opiniones</h2><p>«El mejor pan de bono de Bogotá»</p><button jsaction="click:;" ngb="d0">Me gusta (0)</button></app-opiniones><!--ngh=d0--></app-root>
```

```resultado
<h1>Panadería La Espiga</h1>
<div>Más abajo están las opiniones.</div>
<h2>Opiniones</h2>
<p>«El mejor pan de bono de Bogotá»</p>
<button>Me gusta (1)</button>
```

El servidor ya mandó las opiniones. En F12 → Red, `chunk-TY3HESUX.js` (el código de opiniones) se descargó solo al bajar; después, tocar «Me gusta» sumó 1.

**Ejemplo 2 · Hidratar al tocar**

`src/app/opiniones.ts` y `src/app/app.ts` quedan igual que en el ejemplo 1.

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<div style="height: 1500px">Más abajo están las opiniones.</div>
<!-- hydrate on interaction: se hidrata al primer clic o foco sobre el bloque -->
@defer (hydrate on interaction) {
  <app-opiniones />
}
```

```resultado
<h1>Panadería La Espiga</h1>
<div>Más abajo están las opiniones.</div>
<h2>Opiniones</h2>
<p>«El mejor pan de bono de Bogotá»</p>
<button>Me gusta (1)</button>
```

Al bajar no se descargó nada. El código de opiniones se pidió al tocar «Me gusta», y ese primer clic no se perdió: el event replay lo repitió y el botón dice 1.

#### Comprueba que funciona

1. Guarda `opiniones.ts`, `app.ts` y `app.html` del ejemplo 1 y ejecuta `ng build`. Debes ver: en `Lazy chunk files`, una fila con el nombre `opiniones`.
2. Enciende el servidor y ejecuta `curl http://localhost:4629/`. Debes ver: `<h2>Opiniones</h2><p>«El mejor pan de bono de Bogotá»</p>` dentro del HTML: el servidor ya las armó.
3. Abre la página con F12 → Red, baja hasta las opiniones y toca «Me gusta». Debes ver: el `chunk-…js` de opiniones llega al bajar, y el botón dice «Me gusta (1)». Con el ejemplo 2 (`hydrate on interaction`), el chunk llega al tocar y el botón también dice «Me gusta (1)».

**Si no ves eso:** las opiniones no salen en el `curl` → falta la palabra `hydrate`: un `@defer (on viewport)` normal no lo arma el servidor (y sin `@placeholder` ni siquiera construye: `NG8019`). El chunk llega al abrir y no al bajar → la ventana es tan alta que el bloque ya se ve; deja el `div` de `1500px`.

### Tema 5: Caché de transferencia de HttpClient · Intermedio · 15 min

#### Explicación

Con SSR, la petición de datos se haría dos veces: una en el servidor al armar la página y otra en el navegador al hidratar. La **caché de transferencia** (HTTP transfer cache) lo evita: el servidor guarda las respuestas dentro del HTML, en un `<script id="ng-state">`, y en el navegador `HttpClient` las toma de ahí.

`httpResource` usa `HttpClient` por dentro, así que también la aprovecha. Viene activada con `provideClientHydration()`.

#### Ejemplos

```animacion
a29-transfer-cache
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Caché de transferencia de HttpClient | La respuesta del servidor viaja en `ng-state` | El navegador repetiría la misma petición |
| Mirar F12 → Red | `productos.json` no se pide de nuevo | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Los productos viajan dentro del HTML**

`public/productos.json`

```json
[
  { "id": 1, "nombre": "Pan de bono", "precio": 2500 },
  { "id": 2, "nombre": "Almojábana", "precio": 2200 },
  { "id": 3, "nombre": "Mantecada", "precio": 3000 }
]
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { httpResource } from '@angular/common/http';

interface Producto {
  id: number;
  nombre: string;
  precio: number;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Con SSR, esta petición se hace en el servidor y su respuesta viaja dentro del HTML
  productos = httpResource<Producto[]>(() => '/productos.json');
}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<ul>
  <!-- El navegador reutiliza la respuesta guardada: no repite la petición -->
  @for (p of productos.value(); track p.id) {
    <li>{{ p.nombre }}: {{ p.precio }}</li>
  }
</ul>
```

```salida
$ curl http://localhost:4629/ | grep ng-state
<script id="ng-state" type="application/json">{"6ef9fd3d4ea637734299286e1469a77abaf0b1d50276559fcba12c35b69bcaa7":{"b":[{"id":1,"nombre":"Pan de bono","precio":2500},{"id":2,"nombre":"Almojábana","precio":2200},{"id":3,"nombre":"Mantecada","precio":3000}],"h":{},"s":200,"st":"OK","u":"/productos.json","rt":"json"},"__nghData__":[{"t":{"4":"t0"},"c":{"4":[{"i":"t0","r":1,"x":3}]}}]}</script>
```

```resultado
<h1>Panadería La Espiga</h1>
<ul>
  <li>Pan de bono: 2500</li>
  <li>Almojábana: 2200</li>
  <li>Mantecada: 3000</li>
</ul>
```

`"b"` es la respuesta guardada. En F12 → Red el navegador pidió `/`, `main-….js` y `styles-….css`, pero no `productos.json`: lo tomó del `ng-state`.

**Ejemplo 2 · Apagar la caché**

`public/productos.json`, `src/app/app.ts` y `src/app/app.html` quedan igual que en el ejemplo 1.

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideClientHydration, withNoHttpTransferCache } from '@angular/platform-browser';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // withNoHttpTransferCache apaga la caché: el navegador vuelve a pedir los productos
    provideClientHydration(withNoHttpTransferCache()),
  ],
};
```

```salida
$ curl http://localhost:4629/ | grep ng-state
<script id="ng-state" type="application/json">{"__nghData__":[{"t":{"4":"t0"},"c":{"4":[{"i":"t0","r":1,"x":3}]}}]}</script>
```

La página se ve igual, pero el `ng-state` ya no trae los productos, y en F12 → Red aparece `GET /productos.json`: el navegador lo volvió a pedir.

#### Comprueba que funciona

1. Guarda `public/productos.json`, `app.ts` y `app.html` del ejemplo 1, construye, enciende el servidor y ejecuta `curl http://localhost:4629/ | grep ng-state`. Debes ver: `<script id="ng-state" type="application/json">` con `"nombre":"Pan de bono"` y `"u":"/productos.json"`.
2. Abre la página con F12 → Red y recarga. Debes ver: «Pan de bono: 2500», «Almojábana: 2200», «Mantecada: 3000» y ninguna petición a `productos.json`.
3. Cambia `app.config.ts` al del ejemplo 2, reconstruye, reinicia y repite. Debes ver: el `ng-state` solo con `"__nghData__"` y, en Red, `GET /productos.json`.

**Si no ves eso:** la lista sale vacía en el `curl` → `productos.json` no está en `public/`, al lado de `src`. En Windows, `grep` no existe → abre `http://localhost:4629/`, haz clic derecho, «Ver código fuente» y busca `ng-state`.

### Tema 6: TransferState · Avanzado · 15 min

#### Explicación

**TransferState** es la caja donde viaja la caché del tema anterior, y también la puedes usar tú para cualquier dato. `makeStateKey` crea una llave con nombre; en el servidor, `estado.set(llave, valor)` guarda el dato en el HTML; en el navegador, `estado.get(llave, valorPorDefecto)` lo lee.

Para saber dónde corre el código: `isPlatformServer(inject(PLATFORM_ID))` es `true` en el servidor y `false` en el navegador (`isPlatformBrowser` es lo contrario).

#### Ejemplos

```animacion
a29-transfer-state
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `TransferState` | Pasa datos propios del servidor al navegador | Cada lado calcularía el suyo (y no coinciden) |
| `estado.set` en el servidor / `estado.get` en el navegador | El mismo dato en los dos lados | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El mismo código corre en dos lados**

`src/app/app.ts`

```ts
import { Component, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformServer } from '@angular/common';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // PLATFORM_ID dice si el código corre en el servidor o en el navegador
  lugar = isPlatformServer(inject(PLATFORM_ID)) ? 'el servidor' : 'el navegador';
}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<p>Este texto lo escribió {{ lugar }}.</p>
```

```salida
$ curl http://localhost:4629/
<app-root ng-version="22.3.2" ngh="0" ng-server-context="ssg"><h1>Panadería La Espiga</h1><p>Este texto lo escribió el servidor.</p></app-root>
```

```resultado
<h1>Panadería La Espiga</h1>
<p>Este texto lo escribió el navegador.</p>
```

El componente se crea dos veces: en el servidor y, al hidratar, en el navegador. Cada uno calculó su propio `lugar`.

**Ejemplo 2 · Un dato que se pierde**

La hora de horneado se calcula solo en el servidor.

`src/app/app.ts`

```ts
import { Component, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformServer } from '@angular/common';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Al hidratar, el navegador se queda con este valor (ver la condición de abajo)
  horneado = 'sin dato';

  constructor() {
    // Problema a propósito: solo el servidor calcula la hora; el navegador nunca la recibe
    if (isPlatformServer(inject(PLATFORM_ID))) {
      this.horneado = new Date().toLocaleTimeString('es-CO', { timeZone: 'America/Bogota' });
    }
  }
}
```

`src/app/app.html`

```html
<h1>Pan de bono</h1>
<p>Horneado a las {{ horneado }}</p>
```

```salida
$ curl http://localhost:4629/
<app-root ng-version="22.3.2" ngh="0" ng-server-context="ssg"><h1>Pan de bono</h1><p>Horneado a las 10:06:34 p. m.</p></app-root>
```

```resultado
<h1>Pan de bono</h1>
<p>Horneado a las sin dato</p>
```

El servidor mandó la hora, pero al hidratar el navegador crea el componente de nuevo, no entra al `if` y deja «sin dato».

**Ejemplo 3 · Mandar el dato con TransferState**

`src/app/app.html` queda igual que en el ejemplo 2.

`src/app/app.ts`

```ts
import { Component, PLATFORM_ID, TransferState, inject, makeStateKey } from '@angular/core';
import { isPlatformServer } from '@angular/common';

// Una clave tipada para guardar un valor en el HTML que manda el servidor
const HORNEADO = makeStateKey<string>('horneado');

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  private estado = inject(TransferState);
  // En el navegador lee lo que guardó el servidor; si no hay nada, «sin dato»
  horneado = this.estado.get(HORNEADO, 'sin dato');

  constructor() {
    if (isPlatformServer(inject(PLATFORM_ID))) {
      this.horneado = new Date().toLocaleTimeString('es-CO', { timeZone: 'America/Bogota' });
      // El servidor guarda la hora para que el navegador la reutilice
      this.estado.set(HORNEADO, this.horneado);
    }
  }
}
```

```salida
$ curl http://localhost:4629/
<app-root ng-version="22.3.2" ngh="0" ng-server-context="ssg"><h1>Pan de bono</h1><p>Horneado a las 10:07:13 p. m.</p></app-root>
```

```resultado
<h1>Pan de bono</h1>
<p>Horneado a las 10:07:13 p. m.</p>
```

El servidor guardó la hora con `estado.set`; el navegador la leyó con `estado.get`. Las dos dicen lo mismo.

#### Comprueba que funciona

1. Guarda el `app.ts` y el `app.html` del ejemplo 1, construye, enciende el servidor y ejecuta `curl http://localhost:4629/`. Debes ver: `Este texto lo escribió el servidor.` En el navegador, en cambio: «Este texto lo escribió el navegador.»
2. Guarda los archivos del ejemplo 2 y repite. Debes ver: en el `curl`, «Horneado a las» con una hora; en el navegador, «Horneado a las sin dato».
3. Guarda el `app.ts` del ejemplo 3 y repite. Debes ver: la misma hora en el `curl` y en el navegador.

**Si no ves eso:** en el paso 3 el navegador sigue con «sin dato» → el nombre de `makeStateKey` no es el mismo al guardar y al leer, o falta `this.estado.set(HORNEADO, this.horneado)`. La hora es la misma en cada visita → es normal: la página se prerenderiza al construir, y la hora es la de ese momento.

### Tema 7: Modos de render por ruta: RenderMode · Intermedio · 20 min

#### Explicación

En `app.routes.server.ts`, cada ruta elige su **modo de render**. `RenderMode.Prerender` arma la página una vez, al construir (para lo que casi no cambia, como el inicio). `RenderMode.Server` la arma en el servidor en cada visita (para lo que cambia, como un producto con su precio del día). `RenderMode.Client` no la arma en el servidor: llega vacía y la arma el navegador, como sin SSR.

#### Ejemplos

```animacion
a29-render-mode
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `app.routes.server.ts` | El modo de render de cada ruta | Todas las rutas con el mismo modo |
| `RenderMode.Prerender` | Se arma al construir (la más rápida) | — |
| `RenderMode.Server` / `RenderMode.Client` | En cada visita / solo en el navegador | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un modo para cada ruta**

Tres páginas: inicio, pedido y producto. `withComponentInputBinding()` pasa el `:id` de la ruta al `input` `id` (capítulo de rutas).

`src/app/inicio.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-inicio',
  // Página fija: buena candidata para prerenderizar en el build
  template: `<h2>Inicio</h2><p>Bienvenido a La Espiga.</p>`,
})
export class Inicio {}
```

`src/app/pedido.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-pedido',
  // Página del usuario: se dibuja solo en el navegador
  template: `<h2>Tu pedido</h2><p>Todavía no tienes productos.</p>`,
})
export class Pedido {}
```

`src/app/producto.ts`

```ts
import { Component, input } from '@angular/core';

@Component({
  selector: 'app-producto',
  template: `<h2>Producto {{ id() }}</h2>`,
})
export class Producto {
  // El id llega de la ruta /producto/:id
  id = input<string>();
}
```

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Inicio } from './inicio';
import { Pedido } from './pedido';
import { Producto } from './producto';

export const routes: Routes = [
  { path: '', component: Inicio },
  { path: 'pedido', component: Pedido },
  // Ruta con parámetro: para prerenderizarla hay que decir qué ids existen
  { path: 'producto/:id', component: Producto },
];
```

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { provideClientHydration } from '@angular/platform-browser';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    // Hidratación activa para las rutas que dibuja el servidor
    provideClientHydration(),
  ],
};
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  // RouterOutlet: cada ruta usa su propio modo de render
  imports: [RouterOutlet],
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<router-outlet />
```

`src/app/app.routes.server.ts`

```ts
import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // Prerender: se genera un HTML fijo al hacer ng build
  { path: '', renderMode: RenderMode.Prerender },
  // Client: se dibuja solo en el navegador, como una app sin SSR
  { path: 'pedido', renderMode: RenderMode.Client },
  // Server: el servidor la dibuja en cada petición
  { path: '**', renderMode: RenderMode.Server },
];
```

```salida
$ ng build
Prerendered 1 static route.
$ curl http://localhost:4629/
<app-root ng-version="22.3.2" ngh="1" ng-server-context="ssg"><h1>Panadería La Espiga</h1><router-outlet></router-outlet><app-inicio ngh="0"><h2>Inicio</h2><p>Bienvenido a La Espiga.</p></app-inicio><!----></app-root>
$ curl http://localhost:4629/pedido
<app-root></app-root>
$ curl http://localhost:4629/producto/7
<app-root ng-version="22.3.2" ngh="1" ng-server-context="ssr"><h1>Panadería La Espiga</h1><router-outlet></router-outlet><app-producto ngh="0"><h2>Producto 7</h2></app-producto><!----></app-root>
```

Inicio llega armado desde la construcción (`ssg`); producto, armado en esa visita (`ssr`); pedido llega vacío y lo arma el navegador.

**Ejemplo 2 · Prerenderizar una ruta con parámetros**

Solo cambia `src/app/app.routes.server.ts`: `producto/:id` pasa a `Prerender`.

`src/app/app.routes.server.ts`

```ts
import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'pedido', renderMode: RenderMode.Client },
  // Error a propósito: una ruta con parámetro no se puede prerenderizar sin getPrerenderParams
  { path: 'producto/:id', renderMode: RenderMode.Prerender },
  { path: '**', renderMode: RenderMode.Server },
];
```

```salida
$ ng build
Prerendered 0 static routes.
Application bundle generation failed. [27.137 seconds]
✘ [ERROR] The 'producto/:id' route uses prerendering and includes parameters, but 'getPrerenderParams' is missing. Please define 'getPrerenderParams' function for this route in your server routing configuration or specify a different 'renderMode'.
```

Al construir, Angular no sabe qué productos existen: le falta la lista de valores de `:id`.

**Ejemplo 3 · Darle la lista con getPrerenderParams**

`src/app/app.routes.server.ts`

```ts
import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'pedido', renderMode: RenderMode.Client },
  {
    path: 'producto/:id',
    renderMode: RenderMode.Prerender,
    // getPrerenderParams dice qué ids generar en el build
    async getPrerenderParams() {
      return [{ id: '1' }, { id: '2' }, { id: '3' }];
    },
  },
  { path: '**', renderMode: RenderMode.Server },
];
```

```salida
$ ng build
Prerendered 4 static routes.
Application bundle generation complete. [23.477 seconds]
```

Cuatro rutas: inicio y los productos 1, 2 y 3, cada uno en su `browser/producto/<id>/index.html`. `/producto/7` no está en la lista, así que lo sigue armando el servidor con la regla `'**'`.

#### Comprueba que funciona

1. Guarda los ocho archivos del ejemplo 1, construye y enciende el servidor. Debes ver: `Prerendered 1 static route.`
2. Ejecuta `curl http://localhost:4629/pedido` y `curl http://localhost:4629/producto/7`. Debes ver: `<app-root></app-root>` vacío para pedido, y `ng-server-context="ssr"` con `<h2>Producto 7</h2>` para el producto.
3. Cambia `app.routes.server.ts` al del ejemplo 2 y construye. Debes ver: `✘ [ERROR] The 'producto/:id' route uses prerendering and includes parameters, but 'getPrerenderParams' is missing.` Con el ejemplo 3: `Prerendered 4 static routes.`

**Si no ves eso:** `/producto/7` responde sin «Producto 7» → falta `withComponentInputBinding()` en `app.config.ts`. `/pedido` llega armado → no reconstruiste después de cambiar `app.routes.server.ts`; cada cambio pide `ng build` y reiniciar el servidor.

### Tema 8: El error más común: localStorage y window en el servidor · Intermedio · 15 min

#### Explicación

El servidor corre en Node, no en un navegador: allí no existen `window`, `document` ni `localStorage`. Si un componente los usa al crearse, el servidor falla con `ReferenceError: localStorage is not defined`. La solución es mover ese código a `afterNextRender`, que solo corre en el navegador, después de dibujar la página.

#### Ejemplos

```animacion
a29-localstorage
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `localStorage` / `window` en el servidor | En Node no existen | El build o el server fallan |
| `afterNextRender` | Corre solo en el navegador, después de dibujar | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Provocar el error**

`src/app/app.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Error a propósito: en el servidor no existe localStorage y la página falla al dibujarse allá
  cantidad = Number(localStorage.getItem('cantidad') ?? 0);
}
```

`src/app/app.html`

```html
<h1>Tu pedido</h1>
<p>Llevas {{ cantidad }} productos.</p>
```

```salida
$ ng build
ERROR ReferenceError: localStorage is not defined
    at <instance_members_initializer> (file:///…/main.server.mjs:44:249)
Prerendered 0 static routes.
Application bundle generation failed. [22.533 seconds]
✘ [ERROR] An error occurred while prerendering route '/'.
ReferenceError: localStorage is not defined
```

Al prerenderizar, Node crea el componente y la línea de `cantidad` busca `localStorage`, que en Node no existe.

**Ejemplo 2 · Leerlo con afterNextRender**

`src/app/app.ts`

```ts
import { Component, afterNextRender, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  cantidad = signal(0);

  constructor() {
    // afterNextRender solo corre en el navegador, donde sí existe localStorage
    afterNextRender(() => {
      this.cantidad.set(Number(localStorage.getItem('cantidad') ?? 0));
    });
  }
}
```

`src/app/app.html`

```html
<h1>Tu pedido</h1>
<p>Llevas {{ cantidad() }} productos.</p>
```

```salida
$ curl http://localhost:4629/
<app-root ng-version="22.3.2" ngh="0" ng-server-context="ssg"><h1>Tu pedido</h1><p>Llevas 0 productos.</p></app-root>
```

```resultado
<h1>Tu pedido</h1>
<p>Llevas 3 productos.</p>
```

En la prueba, el navegador tenía guardado `cantidad = 3` (en la consola: `localStorage.setItem('cantidad', '3')`). El servidor mandó 0; después de dibujar, `afterNextRender` leyó el 3.

#### Comprueba que funciona

1. Guarda `app.ts` y `app.html` del ejemplo 1 y ejecuta `ng build`. Debes ver: `ReferenceError: localStorage is not defined` y `✘ [ERROR] An error occurred while prerendering route '/'.`
2. Guarda los del ejemplo 2 y construye. Debes ver: `Application bundle generation complete.`; con el servidor encendido, `curl http://localhost:4629/` trae `<p>Llevas 0 productos.</p>`.
3. Abre la página, escribe en la consola `localStorage.setItem('cantidad', '3')` y recarga. Debes ver: «Llevas 3 productos.»

**Si no ves eso:** sigue el `ReferenceError` en el paso 2 → otra línea fuera de `afterNextRender` aún usa `localStorage`; búscala con Ctrl+F. En el paso 3 sigue en 0 → escribiste el `setItem` en la consola de otra dirección (por ejemplo `localhost:4200`); `localStorage` es de cada sitio: hazlo en `http://localhost:4629/`.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng29-ssr
pregunta: ¿Qué ventaja principal da el SSR (renderizado en el servidor)?
opciones:
- Elimina la necesidad de JavaScript
- [x] La página se ve más rápido y los buscadores leen el contenido
- Hace la app más pequeña
- Evita usar rutas
pista: El servidor manda el HTML ya armado.
paso: Sin SSR el navegador arma la página con JS desde un HTML casi vacío.
paso: Con SSR el HTML llega completo: primer pintado más rápido y mejor SEO.
```

```practica
id: ng29-hidratacion
pregunta: ¿Qué provider activa la hidratación del HTML que vino del servidor?
texto: provideClientHydration
pista: "Client hydration".
paso: El HTML del servidor debe "revivir" en el navegador sin redibujar todo.
paso: Eso lo activa provideClientHydration().
```

```practica
id: ng29-window
pregunta: ¿Cuál es el error más común al usar SSR?
opciones:
- Olvidar las rutas
- [x] Usar window o localStorage en código que corre en el servidor (donde no existen)
- Usar signals
- No importar RouterOutlet
pista: En Node no hay navegador.
paso: El código de render corre también en el servidor (Node).
paso: Ahí no existen window ni localStorage: usarlos sin proteger rompe el SSR.
```
