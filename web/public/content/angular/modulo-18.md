# Módulo 18: Routing moderno

**Objetivo:** que la tienda tenga varias páginas, cada una con su dirección: enlaces que marcan dónde estás, páginas que reciben un dato por la dirección (`/productos/2`, `?q=pan`), navegar desde el código, páginas dentro de otras y redirecciones, sin que una dirección desconocida rompa la aplicación.

**Vienes de:** [Módulo 17: Interceptores funcionales](/curso/angular/17).

**Sigues con:** [Módulo 19: Lazy Loading y Guards](/curso/angular/19).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

Cada ejemplo trae el código completo de los archivos que necesita: cópialo en tu aplicación (carpeta `src/app`, capítulo 0), guarda y tu página debe verse como en el recuadro «Así se ve». Para que los ejemplos sean cortos, cada página lleva su HTML dentro del componente, con `template`.

## Aprende construyendo

### Tema 1: provideRouter y Routes · Básico · 15 min

#### Explicación

Una aplicación Angular es una sola página HTML que cambia lo que muestra según la dirección. El **router** (enrutador) es la parte de Angular que lee la dirección y elige qué componente mostrar. Las **rutas** (`Routes`) son la lista que dice qué componente va con cada dirección, y `provideRouter(routes)` se la entrega al router en `app.config.ts`. `ng new` ya deja las dos cosas listas, con la lista vacía.

#### Ejemplos

```animacion
a18-provide-router
```

![Captura real (ejemplo 1 del tema 1): la página muestra «Productos»](./figures/m18-tema1-ej1.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `app.routes.ts` | Lista que une cada dirección con su componente | La dirección no mostraría nada distinto |
| `provideRouter(routes)` | Activa el router con esa lista (ya viene de `ng new`) | — |
| `title` en la ruta | Cambia el texto de la pestaña | La pestaña se queda con el título anterior |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Las dos primeras páginas**

Una página de inicio y una de productos, cada una con su dirección. Crea los componentes con `ng g c inicio` y `ng g c productos`, y deja sus archivos así:

`src/app/inicio/inicio.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-inicio',
  // Plantilla mínima: lo que importa en este tema es la ruta que lo muestra
  template: '<h1>Bienvenido a La Espiga</h1>',
})
export class Inicio {}
```

`src/app/productos/productos.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-productos',
  // Segunda página para poder navegar entre dos
  template: '<h1>Productos</h1>',
})
export class Productos {}
```

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Inicio } from './inicio/inicio';
import { Productos } from './productos/productos';

export const routes: Routes = [
  // Ruta vacía: es la página de inicio (/)
  { path: '', component: Inicio },
  // Sin barra inicial: la dirección completa será /productos
  { path: 'productos', component: Productos },
];
```

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // provideRouter activa el enrutador con la lista de rutas
    provideRouter(routes)
  ]
};
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  // RouterOutlet: el lugar donde se dibuja la página de la ruta activa
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<router-outlet />
```

```resultado
<h1>Productos</h1>
```

Así se ve en `localhost:4200/productos`. En `localhost:4200/` se ve «Bienvenido a La Espiga». `app.config.ts` es el mismo que deja `ng new`: no hay que tocarlo.

**Ejemplo 2 · El título de la pestaña por ruta**

Cada ruta dice qué texto lleva la pestaña del navegador, con `title`. Solo cambia `app.routes.ts`.

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Inicio } from './inicio/inicio';
import { Productos } from './productos/productos';

export const routes: Routes = [
  // title cambia el texto de la pestaña del navegador al entrar a la ruta
  { path: '', component: Inicio, title: 'La Espiga' },
  { path: 'productos', component: Productos, title: 'Productos | La Espiga' },
];
```

```resultado
<h1>Productos</h1>
```

En `localhost:4200/productos` la pestaña dice «Productos | La Espiga». Si una ruta no tiene `title`, la pestaña se queda con el de la página anterior; por eso, si lo usas, pónselo a todas.

#### Comprueba que funciona

1. Crea `inicio` y `productos` con `ng g c inicio` y `ng g c productos`, deja sus archivos, `app.routes.ts`, `app.ts` y `app.html` como en el ejemplo 1. Con `npm start` encendido, abre `http://localhost:4200/`. Debes ver: «Bienvenido a La Espiga».
2. Escribe en la barra `localhost:4200/productos`. Debes ver: «Productos».
3. Agrega los `title` del ejemplo 2 a `app.routes.ts` y vuelve a `localhost:4200/productos`. Debes ver: la pestaña del navegador dice «Productos | La Espiga».

**Si no ves eso:** la página sale en blanco y la consola (F12) muestra un error de configuración de ruta → en `app.routes.ts` el path quedó con barra (`'/productos'`): se escribe sin barra, `'productos'`. Sale en blanco sin error → `app.html` no tiene `<router-outlet />`.

### Tema 2: RouterOutlet · Básico · 10 min

#### Explicación

**RouterOutlet** (`<router-outlet />`) es el hueco donde el router pone el componente de la dirección actual. Lo que está fuera del hueco, como un encabezado o un pie de página, se ve en todas las páginas. Va en los `imports` del componente que lo usa; `ng new` ya lo deja en `App`.

#### Ejemplos

```animacion
a18-router-outlet
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `<router-outlet />` | Hueco donde se pinta la página de la ruta | El router sabe qué mostrar pero no dónde |
| Lo de fuera del outlet | Encabezado y pie que se quedan en todas las páginas | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Sin hueco, no aparece la página**

Un encabezado y nada más en `app.html`. Las rutas y las páginas son las del tema 1.

`src/app/app.html`

```html
<header>Panadería La Espiga</header>
```

```resultado
<header>Panadería La Espiga</header>
```

Así se ve en `localhost:4200/productos`: el router sabe que toca Productos, pero no tiene dónde ponerla. No sale ningún error.

**Ejemplo 2 · El hueco debajo del encabezado**

`src/app/app.html`

```html
<header>Panadería La Espiga</header>
<router-outlet />
```

```resultado
<header>Panadería La Espiga</header>
<h1>Productos</h1>
```

Así se ve en `localhost:4200/productos`. En `localhost:4200/` el encabezado sigue igual y debajo dice «Bienvenido a La Espiga».

**Ejemplo 3 · Un pie de página fijo**

`src/app/app.html`

```html
<!-- Lo que está fuera del outlet se queda fijo en todas las páginas -->
<header>Panadería La Espiga</header>
<!-- Aquí se cambia la página según la dirección -->
<router-outlet />
<footer>La Espiga · Bogotá</footer>
```

En `localhost:4200/productos`:

```resultado
<header>Panadería La Espiga</header>
<h1>Productos</h1>
<footer>La Espiga · Bogotá</footer>
```

Lo de arriba y lo de abajo del hueco se queda en todas las páginas; solo cambia lo que hay dentro.

#### Comprueba que funciona

1. Deja en `app.html` solo el encabezado (ejemplo 1) y abre `localhost:4200/productos`. Debes ver: solo «Panadería La Espiga», sin error en la consola.
2. Agrega `<router-outlet />` debajo (ejemplo 2). Debes ver: «Panadería La Espiga» y debajo «Productos».
3. Agrega el pie de página (ejemplo 3) y abre `localhost:4200/`. Debes ver: el encabezado, «Bienvenido a La Espiga» y «La Espiga · Bogotá».

**Si no ves eso:** la terminal dice que `router-outlet` no es un elemento conocido → falta `RouterOutlet` en los `imports` de `app.ts`. Lo de la página sale encima del encabezado → el `<router-outlet />` quedó antes del `<header>`.

### Tema 3: routerLink y routerLinkActive · Básico · 15 min

#### Explicación

**routerLink** es el enlace del router: `<a routerLink="/productos">` cambia de página sin recargar, así que no se pierde lo que la aplicación tenía en memoria (por ejemplo, el carrito). **routerLinkActive** le pone una clase CSS al enlace de la página abierta, para marcar dónde estás. Cada uno se importa en el componente: `RouterLink` y `RouterLinkActive`, de `@angular/router`.

#### Ejemplos

```animacion
a18-router-link
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `routerLink` | Cambia de página sin recargar | Un `href` normal recarga toda la aplicación |
| `RouterLink` en `imports` | Hace que la plantilla entienda `routerLink` | El enlace queda sin `href` y no lleva a ningún lado |
| `routerLinkActive` | Pone una clase al enlace de la página actual | — |
| `[routerLinkActiveOptions]="{ exact: true }"` | Inicio solo se marca en `/` exacto | Inicio queda en negrita en todas las páginas |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un menú con dos enlaces**

Las rutas y las páginas son las del tema 1.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  // RouterLink habilita la navegación sin recargar la página
  imports: [RouterOutlet, RouterLink],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<nav>
  <!-- routerLink en lugar de href: cambia de página sin descargar todo de nuevo -->
  <a routerLink="/">Inicio</a> ·
  <a routerLink="/productos">Productos</a>
</nav>
<router-outlet />
```

```resultado
<nav><a>Inicio</a> · <a>Productos</a></nav>
<h1>Productos</h1>
```

Así se ve después de tocar Productos: la dirección cambió a `localhost:4200/productos` sin recargar la página.

**Ejemplo 2 · Marcar el enlace de la página abierta**

`routerLinkActive="activo"` le pone la clase `activo` al enlace cuando su dirección coincide, y el CSS la pinta en negrita.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  // RouterLinkActive pone una clase al enlace de la página actual
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<nav>
  <!-- Problema: «/» también coincide con /productos, así que Inicio parece activo en todas -->
  <a routerLink="/" routerLinkActive="activo">Inicio</a> ·
  <a routerLink="/productos" routerLinkActive="activo">Productos</a>
</nav>
<router-outlet />
```

`src/app/app.css`

```css
.activo { font-weight: bold; }
```

```resultado
<nav><a><b>Inicio</b></a> · <a><b>Productos</b></a></nav>
<h1>Productos</h1>
```

Sorpresa: en `localhost:4200/productos` los dos enlaces quedan en negrita. Inicio también, porque toda dirección empieza por `/`.

**Ejemplo 3 · Inicio solo cuando la dirección es exacta**

`[routerLinkActiveOptions]="{ exact: true }"` pide que la dirección sea exactamente `/`. `app.ts` y `app.css` quedan igual que en el ejemplo 2.

`src/app/app.html`

```html
<nav>
  <!-- exact: true marca Inicio solo cuando la dirección es exactamente «/» -->
  <a routerLink="/" routerLinkActive="activo" [routerLinkActiveOptions]="{ exact: true }">Inicio</a> ·
  <a routerLink="/productos" routerLinkActive="activo">Productos</a>
</nav>
<router-outlet />
```

```resultado
<nav><a>Inicio</a> · <a><b>Productos</b></a></nav>
<h1>Productos</h1>
```

Ahora en `localhost:4200/productos` solo Productos está en negrita. Este menú se queda así en el resto del capítulo.

#### Comprueba que funciona

1. Cambia `app.ts` y `app.html` por los del ejemplo 1 y toca «Productos». Debes ver: la dirección cambia a `localhost:4200/productos` y la página no se recarga.
2. Cambia a los archivos del ejemplo 2, con `app.css` y abre `localhost:4200/productos`. Debes ver: los dos enlaces en negrita.
3. Cambia `app.html` por el del ejemplo 3. Debes ver: solo «Productos» en negrita.

4. **Rompe y comprueba · 2 min:** en el ejemplo 1 quita `RouterLink` de `imports` en `app.ts` (deja `[RouterOutlet]`) y guarda. Debes ver: «Inicio» y «Productos» siguen escritos, pero al tocarlos no pasa nada; en F12, Elements, la etiqueta `<a>` ya no tiene `href`. `ng build` no se queja. Vuelve a ponerlo.

**Si no ves eso:** el enlace se dibuja pero no hace nada al tocarlo → falta `RouterLink` en los `imports` de `app.ts`. Ningún enlace queda en negrita → falta `RouterLinkActive` en los `imports` o la regla `.activo` no está en `app.css`.

### Tema 4: Parámetros de ruta: :id con withComponentInputBinding · Intermedio · 20 min

#### Explicación

Un **parámetro de ruta** es un hueco en la dirección, escrito con dos puntos: `productos/:id` sirve para `/productos/1`, `/productos/2` y cualquier otro. Con `provideRouter(routes, withComponentInputBinding())`, el valor llega al componente como un `input()` con el mismo nombre. Siempre llega como texto: `'2'`, no `2`.

#### Ejemplos

```animacion
a18-parametro-id
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `productos/:id` | Una ruta para todos los productos | Habría una ruta por producto |
| `withComponentInputBinding()` | Entrega `:id` como `input()` del componente | El `input` queda vacío: «Producto » sin número |
| `Number(this.id())` | Convierte el texto `'2'` en el número `2` | `===` nunca coincide y la página queda vacía |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El detalle de un producto**

Una página `Detalle` (`ng g c detalle`) que muestra el número que trae la dirección. `app.ts`, `app.html` y `app.css` son los del tema 3, ejemplo 3.

`src/app/detalle/detalle.ts`

```ts
import { Component, input } from '@angular/core';

@Component({
  selector: 'app-detalle',
  template: '<h1>Producto {{ id() }}</h1>',
})
export class Detalle {
  // El valor llega desde la dirección (/productos/2) gracias a withComponentInputBinding
  id = input('');
}
```

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Detalle } from './detalle/detalle';
import { Inicio } from './inicio/inicio';
import { Productos } from './productos/productos';

export const routes: Routes = [
  { path: '', component: Inicio },
  { path: 'productos', component: Productos },
  // :id es un parámetro: cualquier valor en esa posición llega como id
  { path: 'productos/:id', component: Detalle },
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
    // withComponentInputBinding pasa los parámetros de la ruta a los inputs del componente
    provideRouter(routes, withComponentInputBinding())
  ]
};
```

```resultado
<nav><a>Inicio</a> · <a><b>Productos</b></a></nav>
<h1>Producto 2</h1>
```

Así se ve en `localhost:4200/productos/2`. En `localhost:4200/productos/3` dice «Producto 3»: el mismo componente, otro dato.

**Ejemplo 2 · Un enlace por producto**

La lista de productos, con un enlace a cada detalle. Los datos van en su propio archivo para usarlos en varias páginas.

`src/app/datos.ts`

```ts
// Datos de ejemplo compartidos por la lista y el detalle
export const PRODUCTOS = [
  { id: 1, nombre: 'Pan de bono', precio: 2500 },
  { id: 2, nombre: 'Almojábana', precio: 2200 },
  { id: 3, nombre: 'Mantecada', precio: 3000 },
];
```

`src/app/productos/productos.ts`

```ts
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PRODUCTOS } from '../datos';

@Component({
  // Los enlaces de la plantilla usan routerLink con parámetros
  imports: [RouterLink],
  selector: 'app-productos',
  template: `
    <h1>Productos</h1>
    <ul>
      @for (p of lista; track p.id) {
        <li><a [routerLink]="['/productos', p.id]">{{ p.nombre }}</a></li>
      }
    </ul>
  `,
})
export class Productos {
  // La plantilla arma un enlace por producto: /productos/1, /productos/2…
  lista = PRODUCTOS;
}
```

```resultado
<nav><a>Inicio</a> · <a><b>Productos</b></a></nav>
<h1>Producto 2</h1>
```

Así se ve después de entrar a `localhost:4200/productos` y tocar Almojábana: la dirección pasa a `/productos/2`. `[routerLink]` arma la dirección con los pedazos de la lista: `'/productos'` y el `id`.

**Ejemplo 3 · Buscar el producto con el id**

El detalle busca el producto en la lista. Como el id llega como texto, `Number()` lo convierte antes de comparar.

`src/app/detalle/detalle.ts`

```ts
import { Component, computed, input } from '@angular/core';
import { PRODUCTOS } from '../datos';

@Component({
  selector: 'app-detalle',
  template: `
    @if (producto(); as p) {
      <h1>{{ p.nombre }}</h1>
      <p>Precio: {{ p.precio }}</p>
    }
  `,
})
export class Detalle {
  // Los parámetros de ruta llegan siempre como texto
  id = input('');
  // Number convierte el texto para comparar con el id numérico
  producto = computed(() => PRODUCTOS.find(p => p.id === Number(this.id())));
}
```

```resultado
<nav><a>Inicio</a> · <a><b>Productos</b></a></nav>
<h1>Almojábana</h1>
<p>Precio: 2200</p>
```

Así se ve en `localhost:4200/productos/2`. Sin `Number`, `===` compara el texto `'2'` con el número `2`, nunca son iguales y la página queda vacía.

#### Comprueba que funciona

1. Crea `detalle` con `ng g c detalle`, y cambia `detalle.ts`, `app.routes.ts` y `app.config.ts` como en el ejemplo 1. Abre `localhost:4200/productos/2`. Debes ver: «Producto 2».
2. Crea `datos.ts`, cambia `productos.ts` (ejemplo 2), entra a `localhost:4200/productos` y toca «Almojábana». Debes ver: la dirección pasa a `/productos/2` y la página dice «Producto 2».
3. Cambia `detalle.ts` por el del ejemplo 3 y abre `localhost:4200/productos/2`. Debes ver: «Almojábana» y «Precio: 2200».

4. **Rompe y comprueba · 2 min:** en el ejemplo 1 deja `provideRouter(routes)` sin `withComponentInputBinding()` y abre `localhost:4200/productos/2`. Debes ver: «Producto» sin número, y ningún error. Vuelve a ponerlo.

**Si no ves eso:** sale «Producto » sin número → falta `withComponentInputBinding()` en `app.config.ts`, o el input no se llama `id` como en `productos/:id`. En el paso 3 la página queda vacía → falta `Number()` al comparar: el id llega como texto.

### Tema 5: Parámetros de query (?q=pan) · Intermedio · 15 min

#### Explicación

Los **parámetros de query** van después de `?` en la dirección: `/productos?q=pan`. Son datos opcionales, como un filtro, y no se declaran en la ruta. Con `withComponentInputBinding()` también llegan como `input()`. Si la dirección no los trae, el input vale `undefined`, aunque le hayas dado un valor inicial; por eso se declara `input<string>()`.

#### Ejemplos

```animacion
a18-query-params
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `?q=pan` | Dato opcional en la dirección | El filtro se perdería al compartir el enlace |
| `[queryParams]` | Arma el `?q=` desde la plantilla | — |
| `q()` con `??` | Vale `undefined` si no viene; `??` pone el texto de reemplazo | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Leer el filtro de la dirección**

La página de productos muestra lo que trae `?q=`. Las rutas y `app.config.ts` son los del tema 4.

`src/app/productos/productos.ts`

```ts
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  selector: 'app-productos',
  template: `
    <h1>Productos</h1>
    <a routerLink="/productos" [queryParams]="{ q: 'pan' }">Solo pan</a>
    <p>Buscas: {{ q() ?? 'todo' }}</p>
  `,
})
export class Productos {
  // Parámetro de consulta (?q=pan); llega como input igual que :id; vale undefined si no viene
  q = input<string>();
}
```

```resultado
<nav><a>Inicio</a> · <a><b>Productos</b></a></nav>
<h1>Productos</h1>
<a>Solo pan</a>
<p>Buscas: pan</p>
```

Así se ve después de entrar a `localhost:4200/productos` y tocar «Solo pan»: la dirección es `localhost:4200/productos?q=pan`. En `localhost:4200/productos` dice «Buscas: todo», porque `q()` llega `undefined` y `??` pone el texto de reemplazo.

**Ejemplo 2 · Filtrar la lista**

`lista` es un `computed` que se queda con los productos cuyo nombre contiene el filtro.

`src/app/productos/productos.ts`

```ts
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PRODUCTOS } from '../datos';

@Component({
  imports: [RouterLink],
  selector: 'app-productos',
  template: `
    <h1>Productos</h1>
    <a routerLink="/productos" [queryParams]="{ q: 'pan' }">Solo pan</a>
    <ul>
      @for (p of lista(); track p.id) {
        <li><a [routerLink]="['/productos', p.id]">{{ p.nombre }}</a></li>
      }
    </ul>
  `,
})
export class Productos {
  q = input<string>();
  // La lista se filtra según el parámetro q de la dirección
  lista = computed(() => {
    // Sin q, el filtro vacío deja pasar todos
    const filtro = (this.q() ?? '').toLowerCase();
    return PRODUCTOS.filter(p => p.nombre.toLowerCase().includes(filtro));
  });
}
```

```resultado
<nav><a>Inicio</a> · <a><b>Productos</b></a></nav>
<h1>Productos</h1>
<a>Solo pan</a>
<ul><li><a>Pan de bono</a></li></ul>
```

Así se ve en `localhost:4200/productos?q=pan`. Escribe en la barra `localhost:4200/productos?q=man` y queda solo Mantecada. La dirección guarda el filtro: si la compartes, la otra persona ve la misma lista.

#### Comprueba que funciona

1. Cambia `productos.ts` por el del ejemplo 1 y abre `localhost:4200/productos`. Debes ver: «Buscas: todo».
2. Toca «Solo pan». Debes ver: la dirección `localhost:4200/productos?q=pan` y «Buscas: pan».
3. Cambia `productos.ts` por el del ejemplo 2, abre `localhost:4200/productos?q=pan` y luego `localhost:4200/productos?q=man`. Debes ver: primero solo «Pan de bono» y después solo «Mantecada».

**Si no ves eso:** dice «Buscas: todo» aunque la dirección tiene `?q=pan` → falta `withComponentInputBinding()` en `app.config.ts` o el input no se llama `q`. La lista sale vacía con `?q=pan` → falta `toLowerCase()` en uno de los dos lados de la comparación.

### Tema 6: Navegar desde código: Router.navigate y navigateByUrl · Intermedio · 15 min

#### Explicación

Para cambiar de página después de algo (guardar, pagar) en vez de con un enlace, se inyecta **Router**. `navigate([...])` recibe la dirección en pedazos, igual que `[routerLink]`; `navigateByUrl('...')` la recibe completa en un texto, con su `?q=` si lo tiene.

#### Ejemplos

```animacion
a18-navigate
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `inject(Router)` | Permite cambiar de página desde código | Solo se podría navegar con enlaces |
| `router.navigate([...])` | Arma la dirección con pedazos | — |
| `router.navigateByUrl('…')` | Recibe la dirección completa | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un botón «Siguiente» con navigate**

El detalle del tema 4 con un botón que lleva al producto que sigue.

`src/app/detalle/detalle.ts`

```ts
import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { PRODUCTOS } from '../datos';

@Component({
  selector: 'app-detalle',
  template: `
    @if (producto(); as p) {
      <h1>{{ p.nombre }}</h1>
      <p>Precio: {{ p.precio }}</p>
    }
    <button (click)="siguiente()">Siguiente</button>
  `,
})
export class Detalle {
  // Router permite navegar desde el código
  private router = inject(Router);
  id = input('');
  producto = computed(() => PRODUCTOS.find(p => p.id === Number(this.id())));

  siguiente() {
    // navigate recibe la ruta en partes, igual que routerLink
    this.router.navigate(['/productos', Number(this.id()) + 1]);
  }
}
```

```resultado
<nav><a>Inicio</a> · <a><b>Productos</b></a></nav>
<h1>Almojábana</h1>
<p>Precio: 2200</p>
<button>Siguiente</button>
```

Así se ve después de entrar a `localhost:4200/productos/1` y tocar Siguiente: la dirección pasa a `/productos/2`.

**Ejemplo 2 · Volver a la lista filtrada con navigateByUrl**

Un segundo botón que lleva a la lista con el filtro puesto, escrito como una sola dirección.

`src/app/detalle/detalle.ts`

```ts
import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { PRODUCTOS } from '../datos';

@Component({
  selector: 'app-detalle',
  template: `
    @if (producto(); as p) {
      <h1>{{ p.nombre }}</h1>
      <p>Precio: {{ p.precio }}</p>
    }
    <button (click)="siguiente()">Siguiente</button>
    <button (click)="verPanes()">Ver panes</button>
  `,
})
export class Detalle {
  private router = inject(Router);
  id = input('');
  producto = computed(() => PRODUCTOS.find(p => p.id === Number(this.id())));

  siguiente() {
    this.router.navigate(['/productos', Number(this.id()) + 1]);
  }

  verPanes() {
    // navigateByUrl recibe la dirección completa, con parámetros de consulta incluidos
    this.router.navigateByUrl('/productos?q=pan');
  }
}
```

```resultado
<nav><a>Inicio</a> · <a><b>Productos</b></a></nav>
<h1>Productos</h1>
<a>Solo pan</a>
<ul><li><a>Pan de bono</a></li></ul>
```

Así se ve después de entrar a `localhost:4200/productos/1` y tocar «Ver panes»: la dirección es `localhost:4200/productos?q=pan`. Con `navigate` sería `this.router.navigate(['/productos'], { queryParams: { q: 'pan' } })`.

#### Comprueba que funciona

1. Cambia `detalle.ts` por el del ejemplo 1, entra a `localhost:4200/productos/1` y toca «Siguiente». Debes ver: la dirección pasa a `/productos/2`, «Almojábana» y «Precio: 2200».
2. Cambia `detalle.ts` por el del ejemplo 2 y toca «Ver panes». Debes ver: la dirección `localhost:4200/productos?q=pan` y en la lista solo «Pan de bono».

**Si no ves eso:** la dirección pasa a un número equivocado → falta `Number()` alrededor de `this.id()`: sin él, `'1' + 1` pega los textos en vez de sumar. «Ver panes» muestra toda la lista → `productos.ts` no es el del ejemplo 2 del tema 5, que filtra con `q`.

### Tema 7: Rutas hijas (children) · Intermedio · 20 min

#### Explicación

Las **rutas hijas** (children) son páginas dentro de otra página: `/cuenta/pedidos` y `/cuenta/datos` comparten el título de `/cuenta`. La página padre tiene su propio `<router-outlet />`, donde aparece la hija. Un `routerLink` sin `/` al principio es **relativo**: se suma a la dirección de la página donde está.

#### Ejemplos

```animacion
a18-children
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `children` | Rutas dentro de otra ruta | Cada subpágina repetiría el menú de la cuenta |
| `<router-outlet />` del padre | Hueco donde va la página hija | Las hijas no se verían |


Más ejemplos, de a un escalón:

**Ejemplo 1 · La cuenta con dos páginas hijas**

Tres componentes nuevos: `Cuenta` (la página padre, con su hueco) y sus hijas `Pedidos` y `Datos`.

`src/app/cuenta/cuenta.ts`

```ts
import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  // El componente padre tiene su propio outlet para las rutas hijas
  imports: [RouterOutlet, RouterLink],
  selector: 'app-cuenta',
  template: `
    <h1>Mi cuenta</h1>
    <a routerLink="pedidos">Mis pedidos</a> ·
    <a routerLink="datos">Mis datos</a>
    <router-outlet />
  `,
})
// Las rutas relativas (sin /) se suman a la del padre: /cuenta/pedidos
export class Cuenta {}
```

`src/app/pedidos/pedidos.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-pedidos',
  // Página hija: se dibuja dentro del outlet de Cuenta
  template: '<p>Tienes 2 pedidos</p>',
})
export class Pedidos {}
```

`src/app/datos/datos.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-datos',
  // Otra página hija de Cuenta
  template: '<p>Ana Gómez, Bogotá</p>',
})
export class Datos {}
```

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Cuenta } from './cuenta/cuenta';
import { Datos } from './datos/datos';
import { Detalle } from './detalle/detalle';
import { Inicio } from './inicio/inicio';
import { Pedidos } from './pedidos/pedidos';
import { Productos } from './productos/productos';

export const routes: Routes = [
  { path: '', component: Inicio },
  { path: 'productos', component: Productos },
  { path: 'productos/:id', component: Detalle },
  {
    path: 'cuenta',
    component: Cuenta,
    // children: rutas que se dibujan dentro del outlet del componente padre
    children: [
      { path: 'pedidos', component: Pedidos },
      { path: 'datos', component: Datos },
    ],
  },
];
```

```resultado
<nav><a>Inicio</a> · <a>Productos</a></nav>
<h1>Mi cuenta</h1>
<a>Mis pedidos</a> · <a>Mis datos</a>
<p>Ana Gómez, Bogotá</p>
```

Así se ve después de entrar a `localhost:4200/cuenta/pedidos` y tocar «Mis datos»: la dirección pasa a `/cuenta/datos`. «Mi cuenta» se queda; solo cambia lo de abajo.

**Ejemplo 2 · Qué mostrar en /cuenta sola**

En `localhost:4200/cuenta` el hueco de abajo queda vacío, porque ninguna hija tiene `path: ''`. Una primera hija que redirige lo arregla. Solo cambia `app.routes.ts`.

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Cuenta } from './cuenta/cuenta';
import { Datos } from './datos/datos';
import { Detalle } from './detalle/detalle';
import { Inicio } from './inicio/inicio';
import { Pedidos } from './pedidos/pedidos';
import { Productos } from './productos/productos';

export const routes: Routes = [
  { path: '', component: Inicio },
  { path: 'productos', component: Productos },
  { path: 'productos/:id', component: Detalle },
  {
    path: 'cuenta',
    component: Cuenta,
    children: [
      // Al entrar a /cuenta sin más, lleva a /cuenta/pedidos
      { path: '', redirectTo: 'pedidos', pathMatch: 'full' },
      { path: 'pedidos', component: Pedidos },
      { path: 'datos', component: Datos },
    ],
  },
];
```

```resultado
<nav><a>Inicio</a> · <a>Productos</a></nav>
<h1>Mi cuenta</h1>
<a>Mis pedidos</a> · <a>Mis datos</a>
<p>Tienes 2 pedidos</p>
```

Así se ve al abrir `localhost:4200/cuenta`: la barra cambia sola a `/cuenta/pedidos`. El tema 8 explica `redirectTo` y `pathMatch`.

#### Comprueba que funciona

1. Crea `cuenta`, `pedidos` y `datos` con `ng g c`, deja sus archivos y `app.routes.ts` como en el ejemplo 1, y abre `localhost:4200/cuenta/pedidos`. Debes ver: «Mi cuenta» y «Tienes 2 pedidos».
2. Toca «Mis datos». Debes ver: la dirección pasa a `/cuenta/datos`, «Mi cuenta» se queda y abajo dice «Ana Gómez, Bogotá».
3. Cambia `app.routes.ts` por el del ejemplo 2 y abre `localhost:4200/cuenta`. Debes ver: la barra cambia sola a `/cuenta/pedidos` y dice «Tienes 2 pedidos».

**Si no ves eso:** «Mi cuenta» sale pero la hija no → `cuenta.ts` no tiene su propio `<router-outlet />` o le falta `RouterOutlet` en `imports`. «Mis datos» lleva a una dirección rara → el `routerLink` empieza con `/`: para que sea relativo se escribe `routerLink="datos"`.

### Tema 8: Redirecciones: redirectTo y pathMatch: 'full' · Básico · 15 min

#### Explicación

Una **redirección** (`redirectTo`) manda de una dirección a otra, por ejemplo una dirección vieja hacia la nueva. **pathMatch** dice cuándo coincide: `'prefix'` (lo normal) si la dirección empieza por ese path y `'full'` si es exactamente ese path. Para redirigir `path: ''` es obligatorio decirlo, y casi siempre se quiere `'full'`.

#### Ejemplos

```animacion
a18-redirect
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `redirectTo` | Manda una dirección a otra | — |
| `pathMatch: 'full'` | Redirige solo si la dirección coincide completa | `NG04014` y página en blanco |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Una dirección vieja que lleva a la nueva**

Antes la lista estaba en `/tienda`. Una ruta con `redirectTo` lleva a quien llegue por ahí a `/productos`. Las páginas son las de los temas anteriores.

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Detalle } from './detalle/detalle';
import { Inicio } from './inicio/inicio';
import { Productos } from './productos/productos';

export const routes: Routes = [
  { path: '', component: Inicio },
  { path: 'productos', component: Productos },
  { path: 'productos/:id', component: Detalle },
  // redirectTo: /tienda lleva a /productos; útil para direcciones viejas
  { path: 'tienda', redirectTo: 'productos' },
];
```

```resultado
<nav><a>Inicio</a> · <a><b>Productos</b></a></nav>
<h1>Productos</h1>
<a>Solo pan</a>
<ul><li><a>Pan de bono</a></li><li><a>Almojábana</a></li><li><a>Mantecada</a></li></ul>
```

Abre `localhost:4200/tienda`: la barra cambia sola a `/productos` y se ve la lista.

**Ejemplo 2 · Redirigir la dirección vacía sin pathMatch (error)**

La página de inicio pasa a `/inicio`, y la dirección vacía debería llevar allá. Falta `pathMatch`.

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Detalle } from './detalle/detalle';
import { Inicio } from './inicio/inicio';
import { Productos } from './productos/productos';

export const routes: Routes = [
  // Error a propósito: una redirección desde la ruta vacía exige pathMatch: 'full'
  { path: '', redirectTo: 'inicio' },
  { path: 'inicio', component: Inicio },
  { path: 'productos', component: Productos },
  { path: 'productos/:id', component: Detalle },
];
```

```resultado
```

`ng build` no se queja, pero `localhost:4200/` queda en blanco y la consola (F12) dice: `ERROR RuntimeError: NG04014: Invalid configuration of route '{path: "", redirectTo: "inicio"}': please provide 'pathMatch'. The default value of 'pathMatch' is 'prefix', but often the intent is to use 'full'.`

**Ejemplo 3 · El arreglo: pathMatch: 'full'**

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Detalle } from './detalle/detalle';
import { Inicio } from './inicio/inicio';
import { Productos } from './productos/productos';

export const routes: Routes = [
  // full: solo redirige cuando la dirección completa está vacía
  { path: '', redirectTo: 'inicio', pathMatch: 'full' },
  { path: 'inicio', component: Inicio },
  { path: 'productos', component: Productos },
  { path: 'productos/:id', component: Detalle },
];
```

```resultado
<nav><a>Inicio</a> · <a>Productos</a></nav>
<h1>Bienvenido a La Espiga</h1>
```

Abre `localhost:4200/`: la barra cambia sola a `/inicio`. Con `'full'`, la redirección solo ocurre cuando la dirección está completamente vacía. Inicio no queda en negrita porque su enlace todavía dice `routerLink="/"`; cámbialo por `routerLink="/inicio"`.

#### Comprueba que funciona

1. Agrega la ruta `tienda` del ejemplo 1 y abre `localhost:4200/tienda`. Debes ver: la barra cambia sola a `/productos` y se ve la lista con «Pan de bono», «Almojábana» y «Mantecada».
2. Cambia `app.routes.ts` por el del ejemplo 2 y abre `localhost:4200/` con la consola (F12). Debes ver: la página en blanco y `ERROR RuntimeError: NG04014: Invalid configuration of route '{path: "", redirectTo: "inicio"}': please provide 'pathMatch'.`
3. Agrega `pathMatch: 'full'` (ejemplo 3) y recarga. Debes ver: la barra cambia a `/inicio` y la página dice «Bienvenido a La Espiga».

**Si no ves eso:** en el paso 1 se ve «Esa página no existe» o nada → la ruta `tienda` debe decir `redirectTo: 'productos'`, con el mismo nombre que la ruta de productos. En el paso 3 sigue en blanco → no guardaste `app.routes.ts` o escribiste `pathmatch` con minúscula.

### Tema 9: El error más común: una ruta que no existe ('**' y NG04002) · Básico · 10 min

#### Explicación

Ir a una dirección que no está en las rutas. La página no cambia y la consola dice `NG04002: Cannot match any routes`. Se arregla con una ruta `path: '**'`, que coincide con cualquier dirección, al final de la lista. El router revisa las rutas de arriba hacia abajo y se queda con la primera que coincide.

#### Ejemplos

```animacion
a18-ruta-404
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `path: '**'` | Atrapa cualquier dirección que no exista | `NG04002: Cannot match any routes` |
| Ponerla de última | Las rutas exactas se revisan primero | Si va primera, gana siempre |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un enlace a una página que no existe**

El menú del tema 3 con un tercer enlace, a `/ofertas`. Ninguna ruta se llama `ofertas`.

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Detalle } from './detalle/detalle';
import { Inicio } from './inicio/inicio';
import { Productos } from './productos/productos';

// No hay ruta para /ofertas: el enlace de la plantilla falla
export const routes: Routes = [
  { path: '', component: Inicio },
  { path: 'productos', component: Productos },
  { path: 'productos/:id', component: Detalle },
];
```

`src/app/app.html`

```html
<nav>
  <a routerLink="/" routerLinkActive="activo" [routerLinkActiveOptions]="{ exact: true }">Inicio</a> ·
  <a routerLink="/productos" routerLinkActive="activo">Productos</a> ·
  <!-- Enlace a una ruta que no existe: la consola muestra NG04002 -->
  <a routerLink="/ofertas" routerLinkActive="activo">Ofertas</a>
</nav>
<router-outlet />
```

```resultado
<nav><a><b>Inicio</b></a> · <a>Productos</a> · <a>Ofertas</a></nav>
<h1>Bienvenido a La Espiga</h1>
```

Así queda después de tocar Ofertas: la página y la dirección no cambian. La consola (F12) dice: `ERROR RuntimeError: NG04002: Cannot match any routes. URL Segment: 'ofertas'`.

**Ejemplo 2 · El arreglo: una página para lo que no existe**

Un componente `NoEncontrada` y la ruta `'**'` al final de la lista.

`src/app/no-encontrada/no-encontrada.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-no-encontrada',
  // Página para cualquier dirección que no coincida con ninguna ruta
  template: '<h1>Esa página no existe</h1>',
})
export class NoEncontrada {}
```

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Detalle } from './detalle/detalle';
import { Inicio } from './inicio/inicio';
import { NoEncontrada } from './no-encontrada/no-encontrada';
import { Productos } from './productos/productos';

export const routes: Routes = [
  { path: '', component: Inicio },
  { path: 'productos', component: Productos },
  { path: 'productos/:id', component: Detalle },
  // ** atrapa cualquier dirección; siempre va al final de la lista
  { path: '**', component: NoEncontrada },
];
```

```resultado
<nav><a>Inicio</a> · <a>Productos</a> · <a><b>Ofertas</b></a></nav>
<h1>Esa página no existe</h1>
```

Así se ve después de tocar Ofertas: la dirección es `localhost:4200/ofertas` y no hay error en la consola.

**Ejemplo 3 · Por qué '**' va de última**

La misma ruta `'**'`, pero puesta de primera.

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Detalle } from './detalle/detalle';
import { Inicio } from './inicio/inicio';
import { NoEncontrada } from './no-encontrada/no-encontrada';
import { Productos } from './productos/productos';

export const routes: Routes = [
  // Error a propósito: al estar primero, ** atrapa todas las direcciones, incluso las válidas
  { path: '**', component: NoEncontrada },
  { path: '', component: Inicio },
  { path: 'productos', component: Productos },
  { path: 'productos/:id', component: Detalle },
];
```

```resultado
<nav><a>Inicio</a> · <a><b>Productos</b></a> · <a>Ofertas</a></nav>
<h1>Esa página no existe</h1>
```

Así se ve en `localhost:4200/productos`: `'**'` coincide con todo y, como es la primera, gana siempre. La regla: primero las rutas exactas, después las que tienen `:dato` y al final `'**'`. Si olvidas `RouterLink` en los `imports`, el enlace se dibuja pero no hace nada, sin error: revisa los `imports`.

#### Comprueba que funciona

1. Cambia `app.routes.ts` y `app.html` por los del ejemplo 1, abre la consola (F12) y toca «Ofertas». Debes ver: la página no cambia y la consola dice `ERROR RuntimeError: NG04002: Cannot match any routes. URL Segment: 'ofertas'`.
2. Crea `no-encontrada` y cambia `app.routes.ts` (ejemplo 2). Toca «Ofertas». Debes ver: la dirección `localhost:4200/ofertas`, «Esa página no existe» y la consola sin error.
3. Pon la ruta `'**'` de primera (ejemplo 3) y abre `localhost:4200/productos`. Debes ver: «Esa página no existe». Vuelve a ponerla de última.

**Si no ves eso:** en el paso 2 sigue el error → la ruta `'**'` necesita las dos estrellas entre comillas y el `import` de `NoEncontrada`. Todo dice «Esa página no existe» → la ruta `'**'` no quedó de última en la lista.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng18-outlet
pregunta: ¿Para qué sirve <router-outlet />?
opciones:
- Para crear un enlace de navegación
- [x] Es el hueco donde el router dibuja el componente de la ruta actual
- Para definir las rutas
- Para proteger una ruta
pista: Es el espacio que cambia; lo de afuera (header, footer) se queda.
paso: El router elige un componente según la dirección.
paso: Lo dibuja dentro de <router-outlet />.
```

```practica
id: ng18-routerlink
pregunta: ¿Qué ventaja tiene routerLink frente a un href normal?
opciones:
- Es más corto de escribir
- [x] Cambia de página sin recargar, así no se pierde el estado (como el carrito)
- Funciona sin el router
- Carga más rápido las imágenes
pista: Un href recarga toda la página desde cero.
paso: href provoca una recarga completa y borra la memoria de la app.
paso: routerLink navega dentro de la SPA sin recargar, conservando el estado.
```

```practica
id: ng18-wildcard
pregunta: ¿Qué path captura cualquier dirección que no coincida con ninguna ruta (para mostrar un "404")?
texto: **
pista: Son dos asteriscos, el comodín del router.
paso: Las rutas se revisan en orden.
paso: El path ** al final atrapa todo lo que no coincidió antes.
```
