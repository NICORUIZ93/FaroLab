# Módulo 34: Proyecto final

**Objetivo:** construir de principio a fin la tienda de la Panadería La Espiga uniendo todo el curso: componentes, maquetación responsive, signals, servicios, `httpResource` contra un JSON, rutas con carga perezosa y un guard, el formulario de pedido con Signal Forms, un interceptor, pruebas y la construcción para publicarla.

**Vienes de:** [Módulo 33: Angular Native (opcional)](/curso/angular/33).

Cada tema agrega una parte a la misma aplicación. Cada ejemplo trae el código completo de los archivos que cambian; los demás quedan como en el ejemplo anterior. Cópialos en tu proyecto, guarda y tu página debe verse como el resultado.

## Aprende construyendo

### Tema 1: Rutas con loadComponent · Avanzado · 30 min

#### Explicación

Primero el esqueleto: las páginas vacías, las rutas y el menú. Las páginas que no se ven al abrir se cargan con **loadComponent** (capítulo 19): se descargan solo cuando alguien las visita, y así la tienda abre rápido. El menú va en `<header>` y `<nav>`, y las páginas en `<main>`, como pide el HTML semántico (capítulo 30).

#### Ejemplos

```animacion
a34-rutas
```

![Captura real (ejemplo 2 del tema 1): la página muestra «La Espiga · InicioProductos · Panadería La Espiga · Pan fresco todos los días.»](./figures/m34-tema1-ej2.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `loadComponent` en cada página | Cada página se descarga al visitarla | Toda la tienda en el paquete inicial |
| `routerLinkActive` | El menú marca la página actual | — |
| `path: '**'` al final | Atrapa direcciones que no existen | Página en blanco y `NG04002` |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El proyecto y sus seis páginas**

`ng new tienda` y, dentro de la carpeta, un componente por página.

```salida
$ ng g c inicio
CREATE src/app/inicio/inicio.css (0 bytes)
CREATE src/app/inicio/inicio.spec.ts (532 bytes)
CREATE src/app/inicio/inicio.ts (185 bytes)
CREATE src/app/inicio/inicio.html (21 bytes)
$ ng g c productos
CREATE src/app/productos/productos.ts (197 bytes)
$ ng g c detalle
CREATE src/app/detalle/detalle.ts (189 bytes)
$ ng g c carrito-pagina
CREATE src/app/carrito-pagina/carrito-pagina.ts (216 bytes)
$ ng g c pedido
CREATE src/app/pedido/pedido.ts (185 bytes)
$ ng g c no-encontrada
CREATE src/app/no-encontrada/no-encontrada.ts (212 bytes)
```

Cada uno crea sus cuatro archivos (aquí se recortó la lista). Cada página nueva dice, por ahora, «productos works!», «detalle works!», etc.

**Ejemplo 2 · Las rutas y el menú**

El idioma de la página, el texto de Inicio y de la página «no encontrada», las rutas y el menú.

`src/index.html`

```html
<!doctype html>
<!-- lang=es: el lector de pantalla lee con voz en español -->
<html lang="es">
<head>
  <meta charset="utf-8">
  <title>Panadería La Espiga</title>
  <base href="/">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="icon" type="image/x-icon" href="favicon.ico">
</head>
<body>
  <app-root></app-root>
</body>
</html>
```

`src/app/inicio/inicio.html`

```html
<!-- Página de inicio: se carga con component porque es la primera que se ve -->
<h1>Panadería La Espiga</h1>
<p>Pan fresco todos los días.</p>
```

`src/app/no-encontrada/no-encontrada.html`

```html
<!-- Página para cualquier dirección que no esté en las rutas -->
<p>Esta página no existe.</p>
```

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Inicio } from './inicio/inicio';
import { NoEncontrada } from './no-encontrada/no-encontrada';

export const routes: Routes = [
  // Inicio va en el paquete inicial; el resto se descarga al visitarse
  { path: '', component: Inicio },
  // loadComponent: cada página es un archivo aparte
  { path: 'productos', loadComponent: () => import('./productos/productos').then(m => m.Productos) },
  { path: 'productos/:id', loadComponent: () => import('./detalle/detalle').then(m => m.Detalle) },
  { path: 'carrito', loadComponent: () => import('./carrito-pagina/carrito-pagina').then(m => m.CarritoPagina) },
  { path: 'pedido', loadComponent: () => import('./pedido/pedido').then(m => m.Pedido) },
  { path: '**', component: NoEncontrada },
];
```

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // withComponentInputBinding: el :id de la dirección llega como input
    provideRouter(routes, withComponentInputBinding()),
  ]
};
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  // El menú usa routerLink y marca la página actual con routerLinkActive
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {}
```

`src/app/app.html`

```html
<header class="barra">
  <span class="marca">La Espiga</span>
  <!-- aria-label nombra el menú para el lector de pantalla -->
  <nav aria-label="Principal">
    <!-- exact: Inicio solo se marca en / y no en todas las páginas -->
    <a routerLink="/" routerLinkActive="activo" [routerLinkActiveOptions]="{ exact: true }">Inicio</a>
    <a routerLink="/productos" routerLinkActive="activo">Productos</a>
  </nav>
</header>
<main>
  <!-- Aquí se dibuja la página de la dirección actual -->
  <router-outlet />
</main>
```

```resultado
<header class="barra"><span class="marca">La Espiga</span><nav aria-label="Principal"><a href="/" class="activo">Inicio</a><a href="/productos">Productos</a></nav></header>
<main>
<h1>Panadería La Espiga</h1>
<p>Pan fresco todos los días.</p>
</main>
```

`lang="es"` le dice al lector de pantalla en qué idioma leer. `withComponentInputBinding()` servirá en el tema 3 para leer el `:id` del detalle con `input()`. `ng build` muestra `productos`, `detalle`, `carrito-pagina` y `pedido` en «Lazy chunk files»: se descargan aparte.

**Ejemplo 3 · Recorrer las rutas**

Los mismos archivos. Toca «Productos» y después escribe `/xyz` en la barra de direcciones.

Así se ve la página después de tocar «Productos»:

```resultado
<header class="barra"><span class="marca">La Espiga</span><nav aria-label="Principal"><a href="/">Inicio</a><a href="/productos" class="activo">Productos</a></nav></header>
<main>
<p>productos works!</p>
</main>
```

Abre `localhost:4200/xyz`:

```resultado
<header class="barra"><span class="marca">La Espiga</span><nav aria-label="Principal"><a href="/">Inicio</a><a href="/productos">Productos</a></nav></header>
<main>
<p>Esta página no existe.</p>
</main>
```

En `/productos`, el enlace recibe la clase `activo` (la barra lo subraya). En `/xyz` ninguna ruta coincide, así que gana la última, `'**'`.

#### Comprueba que funciona

1. Crea el proyecto con `ng new tienda`, entra con `cd tienda` y ejecuta `ng g c inicio`. Debes ver: `CREATE src/app/inicio/inicio.ts` y sus otros tres archivos. Repite con `productos`, `detalle`, `carrito-pagina`, `pedido` y `no-encontrada`.
2. Guarda los archivos del ejemplo 2 y abre `localhost:4200`. Debes ver: «La Espiga», los enlaces «Inicio» y «Productos», «Panadería La Espiga» y «Pan fresco todos los días.»
3. Toca «Productos» y luego escribe `/xyz` en la barra. Debes ver: «productos works!» en el primero y «Esta página no existe.» en el segundo.
4. Ejecuta `ng build`. Debes ver: `productos`, `detalle`, `carrito-pagina` y `pedido` en `Lazy chunk files`.

**Si no ves eso:** `/xyz` muestra Inicio o nada → la ruta `'**'` no es la última de la lista; muévela al final. El build dice que no encuentra `CarritoPagina` → el nombre de la clase en `carrito-pagina.ts` debe coincidir con el `m.CarritoPagina` de la ruta.

### Tema 2: Maquetación responsive con Flexbox y CSS Grid · Avanzado · 25 min

#### Explicación

La tienda debe verse bien en un teléfono y en un computador (capítulo 5). La barra usa **Flexbox**: marca a un lado, menú al otro, y con `flex-wrap` el menú baja de línea si no cabe. El catálogo usa **CSS Grid** con `repeat(auto-fill, minmax(180px, 1fr))`: tantas columnas de al menos 180 px como quepan, sin escribir una sola `@media`.

#### Ejemplos

```animacion
a34-responsive
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| CSS Grid con `auto-fill` y `minmax` | Las tarjetas se acomodan solas al ancho | Columnas fijas que se rompen en el celular |
| Flexbox en el menú | Alinea los enlaces en una fila | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Colores y la barra**

Los colores de la panadería en variables, y la barra con Flexbox.

`src/styles.css`

```css
/* Colores de la marca en variables: se cambian en un solo lugar */
:root {
  --espiga: #8a4b08;
  --crema: #fff7ec;
}
body { margin: 0; font-family: system-ui, sans-serif; background: var(--crema); color: #2b1a07; }
```

`src/app/app.css`

```css
/* flex-wrap: en el celular el menú baja a otra línea en vez de salirse */
.barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 12px 16px; background: var(--espiga); color: #fff; }
.marca { font-weight: bold; font-size: 1.25rem; }
nav { display: flex; gap: 16px; }
nav a { color: #fff; }
.activo { font-weight: bold; text-decoration: underline; }
/* El contenido no pasa de 960 px y queda centrado */
main { max-width: 960px; margin: 0 auto; padding: 16px; }
```

```resultado
<header class="barra"><span class="marca">La Espiga</span><nav aria-label="Principal"><a href="/" class="activo">Inicio</a><a href="/productos">Productos</a></nav></header>
<main>
<h1>Panadería La Espiga</h1>
<p>Pan fresco todos los días.</p>
</main>
```

El HTML no cambió: cambió cómo se ve. La barra queda café con letras blancas, la marca a la izquierda y el menú a la derecha; `main` no pasa de 960 px de ancho.

**Ejemplo 2 · La cuadrícula del catálogo**

Tres tarjetas escritas a mano (en el tema 3 llegarán del JSON) y la cuadrícula.

`src/app/productos/productos.html`

```html
<h1>Productos</h1>
<!-- Datos fijos solo para ver la cuadrícula; el tema 3 los trae del JSON -->
<ul class="catalogo">
  <li class="tarjeta"><h2>Pan de bono</h2><p>2500</p></li>
  <li class="tarjeta"><h2>Almojábana</h2><p>2200</p></li>
  <li class="tarjeta"><h2>Mantecada</h2><p>3000</p></li>
</ul>
```

`src/app/productos/productos.css`

```css
/* auto-fill + minmax: caben tantas columnas de 180 px como permita el ancho */
.catalogo { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 16px; padding: 0; list-style: none; }
.tarjeta { padding: 16px; border: 1px solid #e0c9a6; border-radius: 8px; background: #fff; }
.tarjeta h2 { margin: 0 0 8px; font-size: 1.1rem; }
```

En `localhost:4200/productos`:

```resultado
<h1>Productos</h1>
<ul class="catalogo">
<li class="tarjeta"><h2>Pan de bono</h2><p>2500</p></li>
<li class="tarjeta"><h2>Almojábana</h2><p>2200</p></li>
<li class="tarjeta"><h2>Mantecada</h2><p>3000</p></li>
</ul>
```

Playwright midió la cuadrícula: a 1024 px de ancho, `grid-template-columns` quedó en `228px 228px 228px 228px` (cuatro columnas, la cuarta vacía); a 375 px, en `343px` (una sola). Ninguna `@media`.

#### Comprueba que funciona

1. Guarda `src/styles.css` y `app.css` del ejemplo 1. Debes ver: la barra café con letras blancas, «La Espiga» a la izquierda y el menú a la derecha; el texto de la página no cambia.
2. Guarda `productos.html` y `productos.css` del ejemplo 2 y abre `/productos` con la ventana ancha. Debes ver: «Pan de bono», «Almojábana» y «Mantecada» en tarjetas una al lado de la otra.
3. Abre F12, activa la vista de teléfono (Ctrl+Shift+M) y elige un ancho de 375 px. Debes ver: las tres tarjetas una debajo de la otra, en una sola columna.

**Si no ves eso:** la barra sigue sin color → `--espiga` está en `app.css` en lugar de `src/styles.css`, que es donde va `:root`. Las tarjetas salen una debajo de otra aun con la ventana ancha → `productos.css` no se guardó, o falta `styleUrl: './productos.css'` en `productos.ts`.

### Tema 3: httpResource · Avanzado · 25 min

#### Explicación

Los productos vienen de un servidor con **httpResource** (capítulo 16). Mientras construyes, el «servidor» son archivos JSON en `public/api/`; después solo cambia la dirección. Los precios se muestran con **CurrencyPipe** y el idioma `es-CO`: `2500` sale como `$ 2.500`.

#### Ejemplos

```animacion
a34-catalogo
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `httpResource` contra `public/api/*.json` | Datos reales mientras no hay servidor | Productos escritos a mano en el componente |
| Un JSON por producto (`1.json`, `2.json`, `3.json`) | El detalle pide `/api/productos/<id>.json` | «Ese producto no existe.» |
| `CurrencyPipe` + `es-CO` | `2500` sale `$ 2.500` | Precios sin formato |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El catálogo desde el JSON**

La forma de un producto, los datos y la lista que los pide.

`src/app/producto.ts`

```ts
// La forma de cada producto: la usan el catálogo, el detalle y el carrito
export interface Producto {
  id: number;
  nombre: string;
  precio: number;
}
```

`public/api/productos.json`

```json
[
  { "id": 1, "nombre": "Pan de bono", "precio": 2500 },
  { "id": 2, "nombre": "Almojábana", "precio": 2200 },
  { "id": 3, "nombre": "Mantecada", "precio": 3000 }
]
```

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    // Se registra ya para poder sumar el interceptor del tema 7
    provideHttpClient(withFetch()),
  ]
};
```

`src/app/productos/productos.ts`

```ts
import { Component } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { Producto } from '../producto';

@Component({
  imports: [RouterLink],
  selector: 'app-productos',
  styleUrl: './productos.css',
  templateUrl: './productos.html',
})
export class Productos {
  // httpResource pide el JSON y expone isLoading, error y value
  productos = httpResource<Producto[]>(() => '/api/productos.json');
}
```

`src/app/productos/productos.html`

```html
<h1>Productos</h1>
<!-- Orden recomendado: cargando, error y por último los datos -->
@if (productos.isLoading()) {
  <p>Cargando…</p>
} @else if (productos.error()) {
  <p>No se pudieron cargar los productos.</p>
  <button (click)="productos.reload()">Reintentar</button>
} @else {
  <ul class="catalogo">
    @for (p of productos.value(); track p.id) {
      <li class="tarjeta">
        <!-- La dirección se arma con el id: /productos/1 -->
        <h2><a [routerLink]="['/productos', p.id]">{{ p.nombre }}</a></h2>
        <p>{{ p.precio }}</p>
      </li>
    }
  </ul>
}
```

En `localhost:4200/productos`:

```resultado
<h1>Productos</h1>
<ul class="catalogo">
<li class="tarjeta"><h2><a href="/productos/1">Pan de bono</a></h2><p>2500</p></li>
<li class="tarjeta"><h2><a href="/productos/2">Almojábana</a></h2><p>2200</p></li>
<li class="tarjeta"><h2><a href="/productos/3">Mantecada</a></h2><p>3000</p></li>
</ul>
```

`httpResource` no necesita `provideHttpClient`, pero lo ponemos ya: el interceptor del tema 7 se registra ahí. Los datos van en `api/` para que ninguna carpeta se llame igual que una ruta como `/productos`.

**Ejemplo 2 · Los precios en pesos**

El idioma `es-CO` para toda la aplicación y `CurrencyPipe` en la lista.

`src/app/app.config.ts`

```ts
import { registerLocaleData } from '@angular/common';
import localeEsCo from '@angular/common/locales/es-CO';
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';

// Registra los datos de formato de Colombia (punto de miles)
registerLocaleData(localeEsCo);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // LOCALE_ID: los pipes formatean en español de Colombia
    { provide: LOCALE_ID, useValue: 'es-CO' },
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withFetch()),
  ]
};
```

`src/app/productos/productos.ts`

```ts
import { Component } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { Producto } from '../producto';

@Component({
  // CurrencyPipe se importa para usar | currency en la plantilla
  imports: [RouterLink, CurrencyPipe],
  selector: 'app-productos',
  styleUrl: './productos.css',
  templateUrl: './productos.html',
})
export class Productos {
  productos = httpResource<Producto[]>(() => '/api/productos.json');
}
```

`src/app/productos/productos.html`

```html
<h1>Productos</h1>
@if (productos.isLoading()) {
  <p>Cargando…</p>
} @else if (productos.error()) {
  <p>No se pudieron cargar los productos.</p>
  <button (click)="productos.reload()">Reintentar</button>
} @else {
  <ul class="catalogo">
    @for (p of productos.value(); track p.id) {
      <li class="tarjeta">
        <h2><a [routerLink]="['/productos', p.id]">{{ p.nombre }}</a></h2>
        <!-- COP con $ y sin decimales: 2500 se ve $ 2.500 -->
        <p>{{ p.precio | currency: 'COP' : 'symbol-narrow' : '1.0-0' }}</p>
      </li>
    }
  </ul>
}
```

En `localhost:4200/productos`:

```resultado
<h1>Productos</h1>
<ul class="catalogo">
<li class="tarjeta"><h2><a href="/productos/1">Pan de bono</a></h2><p>$ 2.500</p></li>
<li class="tarjeta"><h2><a href="/productos/2">Almojábana</a></h2><p>$ 2.200</p></li>
<li class="tarjeta"><h2><a href="/productos/3">Mantecada</a></h2><p>$ 3.000</p></li>
</ul>
```

`'COP'` es la moneda, `'symbol-narrow'` usa `$` en vez de `COP` y `'1.0-0'` quita los decimales. El punto de miles lo pone `es-CO`.

**Ejemplo 3 · El detalle de un producto**

Un archivo JSON por producto y la página que lee el `:id` de la ruta.

`public/api/productos/1.json`

```json
{ "id": 1, "nombre": "Pan de bono", "precio": 2500 }
```

`public/api/productos/2.json`

```json
{ "id": 2, "nombre": "Almojábana", "precio": 2200 }
```

`public/api/productos/3.json`

```json
{ "id": 3, "nombre": "Mantecada", "precio": 3000 }
```

Un archivo por producto: el detalle pide `/api/productos/<id>.json`.

`src/app/detalle/detalle.ts`

```ts
import { Component, input } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Producto } from '../producto';

@Component({
  imports: [CurrencyPipe],
  selector: 'app-detalle',
  styleUrl: './detalle.css',
  templateUrl: './detalle.html',
})
export class Detalle {
  // El id llega de la dirección, siempre como texto
  id = input.required<string>();
  // Cuando cambia el id, httpResource pide el archivo nuevo solo
  producto = httpResource<Producto>(() => '/api/productos/' + this.id() + '.json');
}
```

`src/app/detalle/detalle.html`

```html
<!-- Un id que no existe responde 404 y cae aquí -->
@if (producto.error()) {
  <p>Ese producto no existe.</p>
} @else if (producto.hasValue()) {
  <h1>{{ producto.value().nombre }}</h1>
  <p>Precio: {{ producto.value().precio | currency: 'COP' : 'symbol-narrow' : '1.0-0' }}</p>
}
```

Después de entrar a `localhost:4200/productos` y tocar «Pan de bono»:

```resultado
<h1>Pan de bono</h1>
<p>Precio: $ 2.500</p>
```

Eso se ve al tocar «Pan de bono» (`/productos/1`). En `/productos/9` el archivo no existe y la página dice «Ese producto no existe.».

#### Comprueba que funciona

1. Guarda `producto.ts`, `public/api/productos.json`, `app.config.ts` y los archivos de `productos` del ejemplo 1 y abre `/productos`. Debes ver: tres enlaces, «Pan de bono», «Almojábana» y «Mantecada», con `2500`, `2200` y `3000`.
2. Guarda los archivos del ejemplo 2. Debes ver: «$ 2.500», «$ 2.200» y «$ 3.000».
3. Crea `public/api/productos/1.json`, `2.json` y `3.json`, guarda el detalle del ejemplo 3 y toca «Pan de bono». Debes ver: «Pan de bono» y «Precio: $ 2.500». Abre `/productos/9`: debe decir «Ese producto no existe.»

**Si no ves eso:** sale «No se pudieron cargar los productos.» → el JSON no está en `public/api/` o tiene una coma de más; ábrelo en `localhost:4200/api/productos.json`. Los precios no salen como «$ 2.500» → falta `{ provide: LOCALE_ID, useValue: 'es-CO' }` con su `registerLocaleData(localeEsCo)`, o `'symbol-narrow'` en el pipe. El detalle queda en blanco → falta `withComponentInputBinding()`.

### Tema 4: Servicios que exponen signals · Avanzado · 25 min

#### Explicación

El carrito lo usan el detalle, el menú, la página del carrito y el pedido: va en un **servicio** (capítulo 15). Guarda la lista en un signal privado y expone una versión de solo lectura; solo sus métodos la cambian. Un `effect` lo guarda en `localStorage` para que sobreviva a recargar.

`ng g s carrito` en Angular 22 crea la clase con `@Service()`. En proyectos existentes verás `@Injectable({ providedIn: 'root' })`: hace lo mismo.

#### Ejemplos

```animacion
a34-carrito
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Servicio con signal privado | Un solo carrito para menú, detalle y carrito | Cada página con su propia lista |
| `computed` del total | Se recalcula solo | — |
| `localStorage` con `effect` | El carrito sobrevive a recargar | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El servicio y el contador del menú**

El carrito y un tercer enlace en el menú que muestra cuántos productos tiene.

`src/app/carrito.ts`

```ts
import { Service, computed, effect, signal } from '@angular/core';
import { Producto } from './producto';

@Service()
export class Carrito {
  // Arranca con lo guardado en localStorage
  private readonly _items = signal<Producto[]>(JSON.parse(localStorage.getItem('carrito') ?? '[]'));
  // Afuera solo se lee; los cambios pasan por agregar y quitar
  readonly items = this._items.asReadonly();
  readonly total = computed(() => this._items().reduce((suma, p) => suma + p.precio, 0));

  constructor() {
    // Cada cambio del carrito se guarda solo
    effect(() => localStorage.setItem('carrito', JSON.stringify(this._items())));
  }

  agregar(producto: Producto) {
    this._items.update(lista => [...lista, producto]);
  }

  quitar(id: number) {
    this._items.update(lista => lista.filter(p => p.id !== id));
  }

  vaciar() {
    this._items.set([]);
  }
}
```

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Carrito } from './carrito';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  // El menú lee el mismo carrito que el detalle y la página del carrito
  carrito = inject(Carrito);
}
```

`src/app/app.html`

```html
<header class="barra">
  <span class="marca">La Espiga</span>
  <nav aria-label="Principal">
    <a routerLink="/" routerLinkActive="activo" [routerLinkActiveOptions]="{ exact: true }">Inicio</a>
    <a routerLink="/productos" routerLinkActive="activo">Productos</a>
    <!-- El número se actualiza solo porque items() es un signal -->
    <a routerLink="/carrito" routerLinkActive="activo">Carrito ({{ carrito.items().length }})</a>
  </nav>
</header>
<main>
  <router-outlet />
</main>
```

```resultado
<header class="barra"><span class="marca">La Espiga</span><nav aria-label="Principal"><a href="/" class="activo">Inicio</a><a href="/productos">Productos</a><a href="/carrito">Carrito (0)</a></nav></header>
<main>
<h1>Panadería La Espiga</h1>
<p>Pan fresco todos los días.</p>
</main>
```

`asReadonly()` deja leer `items` desde afuera, pero no cambiarlo con `set`: para eso están `agregar`, `quitar` y `vaciar`.

**Ejemplo 2 · Agregar desde el detalle**

Un botón en el detalle que llama a `carrito.agregar`.

`src/app/detalle/detalle.ts`

```ts
import { Component, inject, input } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Carrito } from '../carrito';
import { Producto } from '../producto';

@Component({
  imports: [CurrencyPipe],
  selector: 'app-detalle',
  styleUrl: './detalle.css',
  templateUrl: './detalle.html',
})
export class Detalle {
  id = input.required<string>();
  // El detalle escribe en el carrito compartido
  carrito = inject(Carrito);
  producto = httpResource<Producto>(() => '/api/productos/' + this.id() + '.json');
}
```

`src/app/detalle/detalle.html`

```html
@if (producto.error()) {
  <p>Ese producto no existe.</p>
} @else if (producto.hasValue()) {
  <h1>{{ producto.value().nombre }}</h1>
  <p>Precio: {{ producto.value().precio | currency: 'COP' : 'symbol-narrow' : '1.0-0' }}</p>
  <!-- Agrega el producto que se está viendo -->
  <button (click)="carrito.agregar(producto.value())">Agregar al carrito</button>
}
```

```resultado
<header class="barra"><span class="marca">La Espiga</span><nav aria-label="Principal"><a href="/">Inicio</a><a href="/productos" class="activo">Productos</a><a href="/carrito">Carrito (2)</a></nav></header>
<main>
<h1>Pan de bono</h1>
<p>Precio: $ 2.500</p>
<button>Agregar al carrito</button>
</main>
```

Eso se ve después de tocar el botón dos veces en `/productos/1`. El menú lee `carrito.items().length` y se actualiza solo, aunque está en otro componente.

**Ejemplo 3 · La página del carrito**

La lista con su botón «Quitar», el total y el enlace al pedido.

`src/app/carrito-pagina/carrito-pagina.ts`

```ts
import { Component, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Carrito } from '../carrito';

@Component({
  imports: [RouterLink, CurrencyPipe],
  selector: 'app-carrito-pagina',
  styleUrl: './carrito-pagina.css',
  templateUrl: './carrito-pagina.html',
})
export class CarritoPagina {
  // La página del carrito lista y quita productos del mismo servicio
  carrito = inject(Carrito);
}
```

`src/app/carrito-pagina/carrito-pagina.html`

```html
<h1>Carrito</h1>
<!-- track $index: puede haber dos productos iguales -->
@for (p of carrito.items(); track $index) {
  <p>{{ p.nombre }} · {{ p.precio | currency: 'COP' : 'symbol-narrow' : '1.0-0' }} <button (click)="carrito.quitar(p.id)">Quitar</button></p>
} @empty {
  <p>El carrito está vacío.</p>
}
<p>Total: {{ carrito.total() | currency: 'COP' : 'symbol-narrow' : '1.0-0' }}</p>
<!-- Solo se puede pedir con algo en el carrito -->
@if (carrito.items().length > 0) {
  <a routerLink="/pedido">Hacer el pedido</a>
}
```

Después de agregar en `/productos/1` dos panes de bono y en `/productos/3` una mantecada, y tocar «Carrito (3)»:

```resultado
<h1>Carrito</h1>
<p>Pan de bono · $ 2.500 <button>Quitar</button></p>
<p>Pan de bono · $ 2.500 <button>Quitar</button></p>
<p>Mantecada · $ 3.000 <button>Quitar</button></p>
<p>Total: $ 8.000</p>
<a href="/pedido">Hacer el pedido</a>
```

Eso es con dos panes de bono y una mantecada. Al tocar «Quitar» en la mantecada, el total baja a `$ 5.000`; al recargar la página, sigue en `$ 5.000` gracias al `effect`. Con el carrito vacío dice «El carrito está vacío.».

#### Comprueba que funciona

1. Guarda `carrito.ts`, `app.ts` y `app.html` del ejemplo 1. Debes ver: un tercer enlace en el menú, «Carrito (0)».
2. Guarda el detalle del ejemplo 2, abre `/productos/1` y toca «Agregar al carrito» dos veces. Debes ver: «Carrito (2)» en el menú.
3. Guarda la página del carrito del ejemplo 3, agrega también una mantecada y abre `/carrito`. Debes ver: «Total: $ 8.000». Toca «Quitar» en la mantecada: «Total: $ 5.000»; recarga con F5 y sigue en «Total: $ 5.000».

**Si no ves eso:** el build dice que `Service` no existe en `@angular/core` → tu Angular es anterior a la 22; usa `@Injectable({ providedIn: 'root' })`. Al recargar el carrito vuelve a 0 → falta el `effect` que guarda en `localStorage`, o el signal no empieza con `localStorage.getItem('carrito')`.

### Tema 5: Guards funcionales: CanActivateFn · Avanzado · 20 min

#### Explicación

No tiene sentido abrir el pedido con el carrito vacío. Un **guard** (capítulo 19) es una función que el router consulta antes de entrar a una ruta. Un **CanActivateFn** devuelve `true` para dejar pasar, o un **UrlTree** (una dirección ya armada con `router.parseUrl`) para mandar a otra página.

#### Ejemplos

```animacion
a34-guard
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `CanActivateFn` en `/pedido` | Con el carrito vacío no se entra | Pedido de $ 0 |
| `createUrlTree(['/carrito'])` | Lleva al carrito en vez de bloquear sin explicar | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Generar el guard**

El guard que crea la CLI deja pasar siempre.

```salida
$ ng g guard pedido --implements CanActivate
CREATE src/app/pedido-guard.spec.ts (468 bytes)
CREATE src/app/pedido-guard.ts (130 bytes)
```

`src/app/pedido-guard.ts`

```ts
import { CanActivateFn } from '@angular/router';

export const pedidoGuard: CanActivateFn = (route, state) => {
  // Así lo genera ng g guard: deja pasar siempre
  return true;
};
```

`route` y `state` dicen a qué ruta se quiere entrar; este guard no los necesita.

**Ejemplo 2 · Mandar al carrito si está vacío**

El guard revisa el carrito, y la ruta del pedido lo usa.

`src/app/pedido-guard.ts`

```ts
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Carrito } from './carrito';

export const pedidoGuard: CanActivateFn = () => {
  const carrito = inject(Carrito);
  const router = inject(Router);
  // Con el carrito vacío no deja entrar y manda a /carrito
  return carrito.items().length > 0 ? true : router.parseUrl('/carrito');
};
```

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Inicio } from './inicio/inicio';
import { NoEncontrada } from './no-encontrada/no-encontrada';
import { pedidoGuard } from './pedido-guard';

export const routes: Routes = [
  { path: '', component: Inicio },
  { path: 'productos', loadComponent: () => import('./productos/productos').then(m => m.Productos) },
  { path: 'productos/:id', loadComponent: () => import('./detalle/detalle').then(m => m.Detalle) },
  { path: 'carrito', loadComponent: () => import('./carrito-pagina/carrito-pagina').then(m => m.CarritoPagina) },
  // canActivate: el guard decide antes de cargar la página del pedido
  { path: 'pedido', canActivate: [pedidoGuard], loadComponent: () => import('./pedido/pedido').then(m => m.Pedido) },
  { path: '**', component: NoEncontrada },
];
```

```resultado
<h1>Carrito</h1>
<p>El carrito está vacío.</p>
<p>Total: $ 0</p>
```

Eso se ve al escribir `/pedido` en la barra con el carrito vacío: la dirección termina en `/carrito`. Con un producto, «Hacer el pedido» sí abre `/pedido` (por ahora dice «pedido works!»).

#### Comprueba que funciona

1. Ejecuta `ng g guard pedido --implements CanActivate`. Debes ver: `CREATE src/app/pedido-guard.ts` y `CREATE src/app/pedido-guard.spec.ts`.
2. Guarda el guard y `app.routes.ts` del ejemplo 2, vacía el carrito y escribe `/pedido` en la barra. Debes ver: la dirección termina en `/carrito`, con «El carrito está vacío.» y «Total: $ 0».
3. Agrega un producto y toca «Hacer el pedido». Debes ver: la página abre `/pedido` y dice «pedido works!».

4. **Rompe y comprueba · 2 min:** en `app.routes.ts` quita `canActivate: [pedidoGuard], ` de la ruta `pedido`, guarda y, con el carrito vacío, abre `localhost:4200/pedido`. Debes ver: la dirección se queda en `/pedido` y la página muestra «Tu pedido» con «Total: $ 0»: sin el guard, cualquiera llega al formulario. Vuelve a poner el guard.

**Si no ves eso:** `/pedido` se abre con el carrito vacío → en la ruta falta `canActivate: [pedidoGuard]`. El carrito no está vacío aunque lo vaciaste → quedó guardado en `localStorage`; quita los productos con «Quitar» o borra la clave `carrito` en F12, Application, Local Storage.

### Tema 6: Signal Forms · Avanzado · 25 min

#### Explicación

Para terminar la compra se piden nombre y correo con **Signal Forms** (capítulo 21): `form()` une un signal con sus reglas. El botón no deja enviar mientras los datos no sirvan; al enviar, se muestra un mensaje y se vacía el carrito.

#### Ejemplos

```animacion
a34-pedido
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Signal Forms con `required` y `email` | Valida nombre y correo | Pedidos sin forma de contactar |
| `[disabled]="datos().invalid()"` | El botón espera a que todo esté bien | — |
| `vaciar()` al enviar | El carrito vuelve a 0 | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El formulario y sus reglas**

Nombre y correo obligatorios, el correo con forma de correo, y el botón apagado mientras no sirvan.

`src/app/pedido/pedido.ts`

```ts
import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { email, form, FormField, required } from '@angular/forms/signals';
import { Carrito } from '../carrito';

@Component({
  imports: [FormField, CurrencyPipe],
  selector: 'app-pedido',
  styleUrl: './pedido.css',
  templateUrl: './pedido.html',
})
export class Pedido {
  carrito = inject(Carrito);
  modelo = signal({ nombre: '', correo: '' });
  // Signal Forms: reglas para nombre y correo
  datos = form(this.modelo, (campo) => {
    required(campo.nombre);
    required(campo.correo);
    email(campo.correo);
  });
}
```

`src/app/pedido/pedido.html`

```html
<h1>Tu pedido</h1>
<p>Total: {{ carrito.total() | currency: 'COP' : 'symbol-narrow' : '1.0-0' }}</p>
<label>Nombre <input [formField]="datos.nombre" /></label>
<label>Correo <input type="email" [formField]="datos.correo" /></label>
<!-- El aviso espera a que la persona salga del campo -->
@if (datos.correo().invalid() && datos.correo().touched()) { <p>Escribe un correo válido</p> }
<!-- El botón se enciende solo cuando todo cumple las reglas -->
<button [disabled]="datos().invalid()">Enviar pedido</button>
```

Con un pan de bono y una mantecada en el carrito, en `/pedido`, escribe «Ana», el correo «ana@» y sal del campo:

```resultado
<h1>Tu pedido</h1>
<p>Total: $ 5.500</p>
<label>Nombre <input value="Ana"></label>
<label>Correo <input value="ana@"></label>
<p>Escribe un correo válido</p>
<button disabled>Enviar pedido</button>
```

Eso es con un pan de bono y una mantecada, «Ana» en el nombre y «ana@» en el correo, después de salir del campo. El mensaje espera a `touched()` para no regañar antes de tiempo.

**Ejemplo 2 · Enviar el pedido**

Un mensaje de gracias, que reemplaza al formulario, y el carrito vacío.

`src/app/pedido/pedido.ts`

```ts
import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { email, form, FormField, required } from '@angular/forms/signals';
import { Carrito } from '../carrito';

@Component({
  imports: [FormField, CurrencyPipe],
  selector: 'app-pedido',
  styleUrl: './pedido.css',
  templateUrl: './pedido.html',
})
export class Pedido {
  carrito = inject(Carrito);
  modelo = signal({ nombre: '', correo: '' });
  datos = form(this.modelo, (campo) => {
    required(campo.nombre);
    required(campo.correo);
    email(campo.correo);
  });
  mensaje = signal('');

  // Al enviar: mensaje de gracias y carrito vacío
  enviar() {
    this.mensaje.set('Gracias, ' + this.modelo().nombre + '. Tu pedido de ' + this.carrito.total() + ' va en camino.');
    this.carrito.vaciar();
    this.modelo.set({ nombre: '', correo: '' });
  }
}
```

`src/app/pedido/pedido.html`

```html
<h1>Tu pedido</h1>
<!-- Después de enviar se ve el mensaje en vez del formulario -->
@if (mensaje()) {
  <p>{{ mensaje() }}</p>
} @else {
  <p>Total: {{ carrito.total() | currency: 'COP' : 'symbol-narrow' : '1.0-0' }}</p>
  <label>Nombre <input [formField]="datos.nombre" /></label>
  <label>Correo <input type="email" [formField]="datos.correo" /></label>
  @if (datos.correo().invalid() && datos.correo().touched()) { <p>Escribe un correo válido</p> }
  <button [disabled]="datos().invalid() || carrito.items().length === 0" (click)="enviar()">Enviar pedido</button>
}
```

Con `ana@correo.co` en el correo, después de tocar «Enviar pedido»:

```resultado
<header class="barra"><span class="marca">La Espiga</span><nav aria-label="Principal"><a href="/">Inicio</a><a href="/productos">Productos</a><a href="/carrito">Carrito (0)</a></nav></header>
<main>
<h1>Tu pedido</h1>
<p>Gracias, Ana. Tu pedido de 5500 va en camino.</p>
</main>
```

Con `ana@correo.co` el botón se enciende; al tocarlo, `vaciar()` deja el menú en «Carrito (0)». El total va sin formato porque se arma con `+` en TypeScript, no con el pipe.

#### Comprueba que funciona

1. Guarda `pedido.ts` y `pedido.html` del ejemplo 1; con un pan de bono y una mantecada en el carrito, abre `/pedido`. Debes ver: «Total: $ 5.500» y el botón «Enviar pedido» apagado.
2. Escribe «Ana» en Nombre y «ana@» en Correo, y sal del campo. Debes ver: «Escribe un correo válido», y el botón sigue apagado.
3. Guarda los archivos del ejemplo 2, escribe `ana@correo.co` y toca «Enviar pedido». Debes ver: «Gracias, Ana. Tu pedido de 5500 va en camino.» y el menú en «Carrito (0)».

**Si no ves eso:** el build dice que `formField` no es una propiedad conocida → falta `FormField` en el `imports` de `pedido.ts`. El mensaje de correo sale antes de escribir → falta `&& datos.correo().touched()` en el `@if`. El botón no hace nada → en el ejemplo 2 lleva `(click)="enviar()"`.

### Tema 7: Interceptores funcionales: HttpInterceptorFn · Avanzado · 20 min

#### Explicación

Un **interceptor** (capítulo 17) ve pasar cada petición HTTP de la aplicación. Aquí lo usamos como **registro**: cuando una petición falla, escribe en la consola el código y la dirección, sin cambiar el error. `httpResource` usa HttpClient por dentro, así que sus peticiones también pasan por el interceptor.

#### Ejemplos

```animacion
a34-interceptor
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `HttpInterceptorFn` de errores | Un solo lugar para los fallos HTTP | Cada página repetiría el manejo |
| `provideHttpClient(withInterceptors([…]))` | Registra el interceptor | El archivo existe pero nadie lo usa |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Generar el interceptor**

El interceptor que crea la CLI deja pasar cada petición sin tocarla.

```salida
$ ng g interceptor registro
CREATE src/app/registro-interceptor.spec.ts (491 bytes)
CREATE src/app/registro-interceptor.ts (153 bytes)
```

`src/app/registro-interceptor.ts`

```ts
import { HttpInterceptorFn } from '@angular/common/http';

export const registroInterceptor: HttpInterceptorFn = (req, next) => {
  // Así lo genera ng g interceptor: deja pasar la petición sin tocarla
  return next(req);
};
```

`next(req)` manda la petición a su destino. Todo lo que el interceptor haga va antes o después de esa línea.

**Ejemplo 2 · Registrar los errores**

`tap` mira el error sin cambiarlo, y el interceptor se registra en `provideHttpClient`.

`src/app/registro-interceptor.ts`

```ts
import { HttpInterceptorFn } from '@angular/common/http';
import { tap } from 'rxjs';

export const registroInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req).pipe(
    // tap mira la respuesta sin cambiarla: registra cada error HTTP en la consola
    tap({ error: (error) => console.error('Error HTTP', error.status, req.url) }),
  );
};
```

`src/app/app.config.ts`

```ts
import { registerLocaleData } from '@angular/common';
import localeEsCo from '@angular/common/locales/es-CO';
import { LOCALE_ID, ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';

import { routes } from './app.routes';
import { registroInterceptor } from './registro-interceptor';

registerLocaleData(localeEsCo);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: LOCALE_ID, useValue: 'es-CO' },
    provideRouter(routes, withComponentInputBinding()),
    // El interceptor queda en el camino de todas las peticiones
    provideHttpClient(withFetch(), withInterceptors([registroInterceptor])),
  ]
};
```

Abre `localhost:4200/productos/9`:

```resultado
<p>Ese producto no existe.</p>
```

```salida
Consola del navegador (F12):
Failed to load resource: the server responded with a status of 404 (File not found)
Error HTTP 404 /api/productos/9.json
```

Eso se ve en `/productos/9`. La primera línea la escribe el navegador; la segunda, nuestro interceptor. La página sigue recibiendo el error y muestra su mensaje.

#### Comprueba que funciona

1. Ejecuta `ng g interceptor registro`. Debes ver: `CREATE src/app/registro-interceptor.ts` y `CREATE src/app/registro-interceptor.spec.ts`.
2. Guarda el interceptor y el `app.config.ts` del ejemplo 2, abre `/productos/9` y mira la consola (F12). Debes ver: «Ese producto no existe.» en la página y, en la consola, `Error HTTP 404 /api/productos/9.json`.
3. Abre `/productos/1`. Debes ver: «Pan de bono» y ninguna línea `Error HTTP` nueva: solo se registran las peticiones que fallan.

**Si no ves eso:** sale la línea del navegador (`Failed to load resource`) pero no `Error HTTP` → el interceptor no está registrado; falta `withInterceptors([registroInterceptor])` en `provideHttpClient`. Escribiste `/productos/9` y abrió «Esta página no existe.» → revisa que la ruta `productos/:id` siga antes de `'**'`.

### Tema 8: Pruebas y ng build · Avanzado · 25 min

#### Explicación

Antes de publicar: pruebas que revisan lo importante (capítulo 22) y `ng build` (capítulo 25). Las pruebas que crea `ng g` solo revisan que el componente se cree; las nuevas revisan el carrito, el guard, el interceptor y el formulario. Al final, la tienda tiene 12 pruebas en 10 archivos.

#### Ejemplos

```animacion
a34-pruebas-build
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ng test` | Comprueba piezas sueltas (servicio, componente) | Un cambio rompe algo sin que nadie lo note |
| `ng build` | La tienda lista para publicar, con budgets | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Probar el carrito y el guard**

Dos archivos de prueba, que empiezan cada prueba con `localStorage` limpio.

`src/app/carrito.spec.ts`

```ts
import { TestBed } from '@angular/core/testing';
import { Carrito } from './carrito';

describe('Carrito', () => {
  // Cada prueba empieza con el carrito vacío
  beforeEach(() => localStorage.clear());

  it('suma y quita', () => {
    const carrito = TestBed.inject(Carrito);
    carrito.agregar({ id: 1, nombre: 'Pan de bono', precio: 2500 });
    carrito.agregar({ id: 3, nombre: 'Mantecada', precio: 3000 });
    // 2500 + 3000: el computed sumó solo
    expect(carrito.total()).toBe(5500);
    carrito.quitar(3);
    expect(carrito.total()).toBe(2500);
  });
});
```

`src/app/pedido-guard.spec.ts`

```ts
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, CanActivateFn, RouterStateSnapshot, UrlTree } from '@angular/router';
import { Carrito } from './carrito';
import { pedidoGuard } from './pedido-guard';

describe('pedidoGuard', () => {
  const executeGuard: CanActivateFn = (...guardParameters) =>
    // Los guards usan inject: la prueba los corre dentro de un contexto de inyección
    TestBed.runInInjectionContext(() => pedidoGuard(...guardParameters));
  const ruta = {} as ActivatedRouteSnapshot;
  const estado = {} as RouterStateSnapshot;

  beforeEach(() => localStorage.clear());

  it('con el carrito vacío manda al carrito', () => {
    const resultado = executeGuard(ruta, estado) as UrlTree;
    expect(resultado.toString()).toBe('/carrito');
  });

  it('con productos deja pasar', () => {
    TestBed.inject(Carrito).agregar({ id: 1, nombre: 'Pan de bono', precio: 2500 });
    expect(executeGuard(ruta, estado)).toBe(true);
  });
});
```

```salida
$ ng test --watch=false --reporters=verbose
 ✓ |tienda| src/app/pedido-guard.spec.ts > pedidoGuard > con el carrito vacío manda al carrito 4ms
 ✓ |tienda| src/app/pedido-guard.spec.ts > pedidoGuard > con productos deja pasar 2ms
 ✓ |tienda| src/app/carrito.spec.ts > Carrito > suma y quita 2ms
 Test Files  10 passed (10)
      Tests  12 passed (12)
```

Sin `localStorage.clear()`, lo que dejó una prueba en el carrito pasaría a la siguiente (el `effect` lo guarda). Aquí se muestran solo las tres pruebas nuevas.

**Ejemplo 2 · Probar el formulario y el interceptor**

El formulario como lo usaría una persona (Testing Library) y el interceptor con un error 404 de mentira.

`src/app/pedido/pedido.spec.ts`

```ts
import { TestBed } from '@angular/core/testing';
import { render, screen, fireEvent } from '@testing-library/angular';
import { Carrito } from '../carrito';
import { Pedido } from './pedido';

describe('Pedido', () => {
  beforeEach(() => localStorage.clear());

  it('envía el pedido cuando los datos están bien', async () => {
    const { fixture } = await render(Pedido);
    TestBed.inject(Carrito).agregar({ id: 1, nombre: 'Pan de bono', precio: 2500 });
    await fixture.whenStable();
    // Busca el botón como lo haría una persona
    const boton = screen.getByRole('button', { name: 'Enviar pedido' }) as HTMLButtonElement;
    expect(boton.disabled).toBe(true);

    fireEvent.input(screen.getByRole('textbox', { name: 'Nombre' }), { target: { value: 'Ana' } });
    fireEvent.input(screen.getByRole('textbox', { name: 'Correo' }), { target: { value: 'ana@correo.co' } });
    await fixture.whenStable();
    expect(boton.disabled).toBe(false);

    fireEvent.click(boton);
    await fixture.whenStable();
    expect(screen.getByText('Gracias, Ana. Tu pedido de 2500 va en camino.')).toBeTruthy();
  });
});
```

`src/app/registro-interceptor.spec.ts`

```ts
import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { registroInterceptor } from './registro-interceptor';

describe('registroInterceptor', () => {
  it('registra el error en la consola', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([registroInterceptor])), provideHttpClientTesting()],
    });
    // El espía cuenta las llamadas a console.error sin ensuciar la salida
    const espia = vi.spyOn(console, 'error').mockImplementation(() => {});
    TestBed.inject(HttpClient).get('/api/productos/9.json').subscribe({ error: () => {} });
    TestBed.inject(HttpTestingController).expectOne('/api/productos/9.json').flush('', { status: 404, statusText: 'Not Found' });
    expect(espia).toHaveBeenCalledWith('Error HTTP', 404, '/api/productos/9.json');
  });
});
```

```salida
$ ng test --watch=false --reporters=verbose
 ✓ |tienda| src/app/pedido/pedido.spec.ts > Pedido > envía el pedido cuando los datos están bien 164ms
 ✓ |tienda| src/app/registro-interceptor.spec.ts > registroInterceptor > registra el error en la consola 4ms
 Test Files  10 passed (10)
      Tests  12 passed (12)
```

`mockImplementation(() => {})` evita que el error ensucie la terminal mientras el espía lo cuenta. El 404 no viaja por la red: lo responde `HttpTestingController`.

**Ejemplo 3 · Construir para publicar**

La tienda terminada, lista para subir al servidor.

```salida
$ ng build
Initial chunk files | Names          |  Raw size | Estimated transfer size
main-NVSAEK36.js    | main           | 290.69 kB |                78.94 kB
styles-UOXLJHUC.css | styles         | 127 bytes |               127 bytes

                    | Initial total  | 290.82 kB |                79.06 kB

Lazy chunk files    | Names          |  Raw size | Estimated transfer size
chunk-DsYmokzq.js   | pedido         |  54.30 kB |                14.18 kB
chunk-CEQiLwqy.js   | productos      |   1.66 kB |               854 bytes
chunk-CC-urroq.js   | carrito-pagina |   1.22 kB |               663 bytes
chunk-amCkUB-5.js   | detalle        |   1.06 kB |               608 bytes

Application bundle generation complete. [3.273 seconds]

Output location: ~/tienda/dist/tienda
```

`pedido` pesa 54,30 kB porque trae los formularios: quien solo mira productos no lo descarga. Se sube `dist/tienda/browser` con el respaldo a `index.html` (capítulo 25), para que recargar en `/productos/1` abra la tienda.

#### Comprueba que funciona

1. Guarda `carrito.spec.ts` y `pedido-guard.spec.ts` del ejemplo 1 y ejecuta `ng test --watch=false --reporters=verbose`. Debes ver: `✓ … pedidoGuard > con el carrito vacío manda al carrito`, `✓ … Carrito > suma y quita` y, al final, `Test Files  10 passed (10)`.
2. Guarda `pedido.spec.ts` y `registro-interceptor.spec.ts` del ejemplo 2 y repite. Debes ver: `✓ … Pedido > envía el pedido cuando los datos están bien` y `Tests  12 passed (12)`.
3. Ejecuta `ng build`. Debes ver: `pedido` como el archivo perezoso más pesado (`54.30 kB`) y `Application bundle generation complete.`

**Si no ves eso:** falla `app.spec.ts` con `` NG0201: No provider found for `ActivatedRoute` `` → es el error del tema 9; arréglalo allá. La prueba del guard falla «con el carrito vacío» → falta `beforeEach(() => localStorage.clear())` y quedó un producto de otra prueba.

### Tema 9: El error más común · Avanzado · 10 min

#### Explicación

La prueba que trae `ng new` para `App` deja de pasar cuando el menú usa `routerLink`: la prueba crea el componente sin router y Angular no encuentra **ActivatedRoute**, que es la información de la ruta actual. El error se llama **NG0201**: «no hay un proveedor para esto».

#### Ejemplos

```animacion
a34-ng0201
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Probar un componente con `routerLink` | Necesita `provideRouter([])` en la prueba | `NG0201: No provider found for ActivatedRoute` |
| `RouterLink_Factory` en el mensaje | Dice quién pidió lo que falta | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · La prueba de ng new, sin tocar**

La tienda terminada con el `app.spec.ts` que creó `ng new`.

`src/app/app.spec.ts`

```ts
import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      // Error a propósito: falta provideRouter y routerLink no encuentra ActivatedRoute (NG0201)
      imports: [App],
    })
      .compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Hello, tienda');
  });
});
```

```salida
$ ng test --watch=false
 ❯ |tienda| src/app/app.spec.ts (2 tests | 2 failed) 57ms
     × should create the app 49ms
     × should render title 7ms
ɵNotFound: NG0201: No provider found for `ActivatedRoute`. Source: DynamicTestModule. Find more at https://v22.angular.dev/errors/NG0201
 ❯ NodeInjectorFactory.RouterLink_Factory [as factory] ng:/RouterLink/ɵfac.js:5:92
 Test Files  1 failed | 9 passed (10)
      Tests  2 failed | 10 passed (12)
```

`RouterLink_Factory` dice quién pidió `ActivatedRoute`: el `routerLink` del menú. `DynamicTestModule` es el módulo que arma `TestBed` para la prueba, el que no tiene router.

**Ejemplo 2 · Darle un router a la prueba**

`provideRouter([])` en los `providers` de la prueba: un router sin rutas, suficiente para `routerLink`.

`src/app/app.spec.ts`

```ts
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      // provideRouter([]) da lo que routerLink necesita, sin rutas reales
      providers: [provideRouter([])],
    })
      .compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Hello, tienda');
  });
});
```

```salida
$ ng test --watch=false
 ❯ |tienda| src/app/app.spec.ts (2 tests | 1 failed) 84ms
     × should render title 19ms
AssertionError: the given combination of arguments (undefined and string) is invalid for this assertion. You can use an array, a map, an object, a set, a string, or a weakset instead of a string
 ❯ src/app/app.spec.ts:24:55
 Test Files  1 failed | 9 passed (10)
      Tests  1 failed | 11 passed (12)
```

NG0201 desapareció. Queda un fallo distinto: la segunda prueba busca un `<h1>` con «Hello, tienda» en `App`, y el `App` de la tienda no tiene `<h1>` (`undefined`).

**Ejemplo 3 · Revisar algo que sí existe**

La segunda prueba ahora busca el contador del menú.

`src/app/app.spec.ts`

```ts
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  // La prueba generada se cambia por una que revisa lo propio de la tienda
  it('muestra el carrito en el menú', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Carrito (0)');
  });
});
```

```salida
$ ng test --watch=false
 Test Files  10 passed (10)
      Tests  12 passed (12)
```

Una prueba debe revisar lo que la página realmente muestra: «Carrito (0)» está en el menú de toda la tienda.

#### Comprueba que funciona

1. Con la tienda terminada y el `app.spec.ts` que creó `ng new` (ejemplo 1), ejecuta `ng test --watch=false`. Debes ver: `` NG0201: No provider found for `ActivatedRoute`. Source: DynamicTestModule. `` y `Tests  2 failed | 10 passed (12)`.
2. Agrega `providers: [provideRouter([])]` como en el ejemplo 2 y repite. Debes ver: el `NG0201` desaparece y queda un solo fallo, `× should render title`.
3. Cambia la segunda prueba por la del ejemplo 3 (`'Carrito (0)'`) y repite. Debes ver: `Test Files  10 passed (10)` y `Tests  12 passed (12)`.

**Si no ves eso:** sigue el `NG0201` → falta `import { provideRouter } from '@angular/router';` o pusiste `provideRouter([])` en `imports` en vez de `providers`. La prueba del ejemplo 3 falla → el texto debe ser igual al del menú en `app.html`, `Carrito (0)`, con el espacio y los paréntesis.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng34-loadcomponent
pregunta: En el proyecto final, ¿cómo se cargan las páginas que no se ven al abrir, para que la tienda abra rápido?
texto: loadComponent
pista: Carga perezosa de un componente por ruta.
paso: Cargar todo de entrada hace lento el arranque.
paso: loadComponent descarga cada página solo al visitarla.
```

```practica
id: ng34-grid
pregunta: El catálogo usa grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)). ¿Qué logra sin escribir @media?
opciones:
- Una sola columna siempre
- [x] Tantas columnas de al menos 180px como quepan, adaptándose al ancho
- Filas de alto fijo
- Ocultar productos en el celular
pista: auto-fill + minmax hacen el responsive solos.
paso: minmax(180px, 1fr) da a cada columna mínimo 180px.
paso: auto-fill mete tantas como quepan: responsive sin media queries.
```

```practica
id: ng34-currency
pregunta: ¿Qué pipe muestra los precios como moneda (2500 -> $ 2.500) con el idioma es-CO?
texto: CurrencyPipe
texto: currency
pista: "Currency" = moneda.
paso: El número crudo 2500 no es un precio presentable.
paso: CurrencyPipe con es-CO lo formatea como $ 2.500.
```
