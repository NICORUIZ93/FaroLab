# Módulo 27: Arquitectura por features

**Objetivo:** ordenar una aplicación que crece en las carpetas `core/`, `shared/` y `features/`, cargar cada feature con sus propias rutas, respetar las reglas de importación, usar alias en `tsconfig.json`, detectar dependencias circulares y dividir componentes que hacen demasiado.

**Vienes de:** [Módulo 26: Gestión de estado global](/curso/angular/26).

**Sigues con:** [Módulo 28: Rendimiento avanzado](/curso/angular/28).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

Cada ejemplo trae el código completo de cada archivo: cópialo en tu aplicación (carpeta `src/app`, capítulo 0), guarda y tu página debe verse igual al resultado.

## Aprende construyendo

### Tema 1: Las carpetas core, shared y features · Básico · 10 min

#### Explicación

Con cinco componentes, una carpeta `src/app` basta. Con cincuenta, encontrar algo cuesta. La **arquitectura por features** ordena el código por partes del negocio: cada **feature** (funcionalidad) es una carpeta con todo lo de esa parte, como el catálogo o el pedido. Al lado van `core/`, con lo que existe una vez, y `shared/`, con lo que usan varias features.

#### Ejemplos

```animacion
a27-carpetas
```

![Captura real (ejemplo 2 del tema 1): la página muestra «Panadería La Espiga · Ofertas de hoy · Mantecada: 2 por $ 5.000»](./figures/m27-tema1-ej2.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `core/` | Servicios únicos de la app, sin plantilla | Servicios regados por todas partes |
| `shared/` | Piezas reutilizables sin estado propio | Cada feature copiaría la tarjeta |
| `features/` | Una carpeta por área de negocio | Un solo paquete gigante |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Crear una feature con la CLI**

La primera pieza de la feature de ofertas, creada desde la terminal en la carpeta del proyecto.

```salida
$ ng g c features/ofertas/lista-ofertas
CREATE src/app/features/ofertas/lista-ofertas/lista-ofertas.css (0 bytes)
CREATE src/app/features/ofertas/lista-ofertas/lista-ofertas.spec.ts (575 bytes)
CREATE src/app/features/ofertas/lista-ofertas/lista-ofertas.ts (212 bytes)
CREATE src/app/features/ofertas/lista-ofertas/lista-ofertas.html (28 bytes)
```

La CLI creó las carpetas `features/ofertas/` que no existían. Todo lo de ofertas vivirá ahí: si un día se elimina esa parte del negocio, se borra una sola carpeta.

**Ejemplo 2 · Mostrar la feature en la página**

Le damos contenido a la pantalla de ofertas y la ponemos en el componente principal.

`src/app/features/ofertas/lista-ofertas/lista-ofertas.html`

```html
<h2>Ofertas de hoy</h2>
<p>Mantecada: 2 por $ 5.000</p>
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { ListaOfertas } from './features/ofertas/lista-ofertas/lista-ofertas';

@Component({
  selector: 'app-root',
  imports: [ListaOfertas], // La ruta del import ya dice dónde vive el componente: features/ofertas
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<app-lista-ofertas />
```

`lista-ofertas.ts` y `lista-ofertas.css` quedan como los creó la CLI.

```resultado
<h1>Panadería La Espiga</h1>
<h2>Ofertas de hoy</h2>
<p>Mantecada: 2 por $ 5.000</p>
```

El import sale de `./features/ofertas/...`: la ruta del archivo ya dice a qué parte del negocio pertenece.

#### Comprueba que funciona

1. En la carpeta del proyecto, ejecuta `ng g c features/ofertas/lista-ofertas`. Debes ver: cuatro líneas `CREATE src/app/features/ofertas/lista-ofertas/…`, terminadas en `.css`, `.spec.ts`, `.ts` y `.html`.
2. Guarda `lista-ofertas.html`, `app.ts` y `app.html` del ejemplo 2 y abre `localhost:4200`. Debes ver: «Panadería La Espiga», «Ofertas de hoy» y «Mantecada: 2 por $ 5.000».

**Si no ves eso:** los archivos quedaron en `src/app/lista-ofertas` → escribiste el comando sin `features/ofertas/`; bórralos y repítelo con la ruta completa. Solo sale el título → a `app.ts` le falta `ListaOfertas` en `imports`.

### Tema 2: Qué va en cada carpeta · Básico · 15 min

#### Explicación

En **core** va lo que se crea una sola vez y usa toda la aplicación: servicios con `providedIn: 'root'` (carrito, sesión), interceptores y el encabezado. En **shared** van piezas reutilizables que no saben nada del negocio: componentes que reciben datos con `input()`, pipes e interfaces. En cada **feature** van sus pantallas, sus rutas y lo que solo ella usa.

#### Ejemplos

```animacion
a27-que-va
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Servicio en `core/` | Un solo carrito para todas las features | — |
| Tarjeta en `shared/` | Recibe `input` y emite `output`, sin importar features | No serviría en otra pantalla |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un servicio en core**

El carrito existe una sola vez en toda la aplicación: va en `core/`. Aquí se tocó el botón una vez.

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { CarritoService } from './core/carrito.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  carrito = inject(CarritoService); // CarritoService vive en core/: existe una sola vez para toda la app
}
```

`src/app/core/carrito.service.ts`

```ts
import { Injectable, computed, signal } from '@angular/core';

// core/: servicios únicos de la aplicación, sin plantilla
@Injectable({ providedIn: 'root' })
export class CarritoService {
  private readonly items = signal<string[]>([]);
  readonly cantidad = computed(() => this.items().length);

  agregar(nombre: string) {
    this.items.update((lista) => [...lista, nombre]);
  }
}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<!-- La plantilla solo lee y llama al servicio de core/ -->
<p>Productos en el carrito: {{ carrito.cantidad() }}</p>
<button (click)="carrito.agregar('Pan de bono')">Agregar Pan de bono</button>
```

Después de tocar «Agregar Pan de bono»:

```resultado
<h1>Panadería La Espiga</h1>
<p>Productos en el carrito: 1</p>
<button>Agregar Pan de bono</button>
```

`providedIn: 'root'` crea un solo carrito para toda la aplicación. Cualquier feature que lo pida con `inject` recibe ese mismo carrito.

**Ejemplo 2 · Una pieza en shared**

Una tarjeta que no sabe nada del carrito: recibe un nombre y avisa cuando la tocan. Aquí se tocaron los dos botones.

`src/app/shared/tarjeta-producto.ts`

```ts
import { Component, input, output } from '@angular/core';

// shared/: piezas visuales reutilizables que no saben nada del negocio
@Component({
  selector: 'app-tarjeta-producto',
  template: `
    <p>{{ nombre() }}</p>
    <button (click)="agregar.emit(nombre())">Agregar</button>
  `,
})
export class TarjetaProducto {
  nombre = input.required<string>();
  // Solo avisa qué producto se tocó; quien la usa decide qué hacer
  agregar = output<string>();
}
```

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { CarritoService } from './core/carrito.service';
import { TarjetaProducto } from './shared/tarjeta-producto';

@Component({
  selector: 'app-root',
  imports: [TarjetaProducto], // App importa la tarjeta de shared/ y le conecta el carrito de core/
  templateUrl: './app.html',
})
export class App {
  carrito = inject(CarritoService);
}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<p>Productos en el carrito: {{ carrito.cantidad() }}</p>
<!-- La misma tarjeta sirve para cualquier producto -->
<app-tarjeta-producto nombre="Pan de bono" (agregar)="carrito.agregar($event)" />
<app-tarjeta-producto nombre="Almojábana" (agregar)="carrito.agregar($event)" />
```

`src/app/core/carrito.service.ts` queda igual que en el ejemplo 1.

Después de tocar los dos botones «Agregar»:

```resultado
<h1>Panadería La Espiga</h1>
<p>Productos en el carrito: 2</p>
<p>Pan de bono</p>
<button>Agregar</button>
<p>Almojábana</p>
<button>Agregar</button>
```

La tarjeta no importa nada de `core` ni de una feature. Por eso sirve igual en el catálogo, en el pedido o en las ofertas.

#### Comprueba que funciona

1. Guarda `core/carrito.service.ts`, `app.ts` y `app.html` del ejemplo 1 y toca «Agregar Pan de bono» una vez. Debes ver: «Productos en el carrito: 1».
2. Guarda `shared/tarjeta-producto.ts`, `app.ts` y `app.html` del ejemplo 2 y toca los dos botones «Agregar». Debes ver: «Productos en el carrito: 2», con «Pan de bono» y «Almojábana» encima de cada botón.

**Si no ves eso:** el número no sube en el paso 2 → en `app.html` falta `(agregar)="carrito.agregar($event)"` en las tarjetas. El build dice que no encuentra `./core/carrito.service` → el archivo no está dentro de `src/app/core/`; muévelo ahí.

### Tema 3: Rutas por feature con loadChildren · Intermedio · 15 min

#### Explicación

Cada feature tiene su archivo de rutas, por ejemplo `catalogo.routes.ts`, que exporta una lista `Routes`. En `app.routes.ts`, **loadChildren** carga esa lista solo cuando alguien entra a la ruta, igual que `loadComponent` pero con todas las rutas de la feature. Así `app.routes.ts` queda corto y cada feature llega en su propio archivo perezoso.

#### Ejemplos

```animacion
a27-load-children
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `catalogo.routes.ts` dentro de la feature | La feature es dueña de sus rutas | `app.routes.ts` conocería cada página |
| `path: ''` | «La dirección donde me montaron» (`/catalogo`) | — |
| `loadChildren` hacia la feature | La feature se descarga cuando se visita | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · La feature del catálogo con sus rutas**

El catálogo trae su propio archivo de rutas, y `app.routes.ts` solo le entrega la dirección `/catalogo`. Aquí se tocó el enlace «Ver catálogo».

`src/app/features/catalogo/lista-productos.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-lista-productos',
  template: `
    <h2>Catálogo</h2>
    <ul>
      <li>Pan de bono</li>
      <li>Almojábana</li>
      <li>Mantecada</li>
    </ul>
  `,
})
// Página de la feature catálogo; vive en features/catalogo/
export class ListaProductos {}
```

`src/app/features/catalogo/catalogo.routes.ts`

```ts
import { Routes } from '@angular/router';
import { ListaProductos } from './lista-productos';

// Cada feature declara sus propias rutas en su carpeta
export const CATALOGO_ROUTES: Routes = [
  { path: '', component: ListaProductos },
];
```

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'catalogo',
    // La app solo dice dónde empieza la feature; el resto lo decide catalogo.routes.ts
    loadChildren: () => import('./features/catalogo/catalogo.routes').then((m) => m.CATALOGO_ROUTES),
  },
];
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet], // RouterLink y RouterOutlet para entrar a la feature
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<a routerLink="/catalogo">Ver catálogo</a>
<!-- Aquí se dibujan las páginas de la feature catálogo -->
<router-outlet />
```

Así se ve la página después de tocar «Ver catálogo»:

```resultado
<h1>Panadería La Espiga</h1>
<a>Ver catálogo</a>
<h2>Catálogo</h2>
<ul>
  <li>Pan de bono</li>
  <li>Almojábana</li>
  <li>Mantecada</li>
</ul>
```

`path: ''` dentro de la feature significa «la dirección donde me montaron», o sea `/catalogo`. `app.routes.ts` no sabe que existe `ListaProductos`.

**Ejemplo 2 · La feature llega en su propio archivo**

Con el código del ejemplo 1, sin cambiar nada, construye la aplicación.

Todos los archivos quedan igual que en el ejemplo 1.

```salida
$ ng build
Initial chunk files | Names           |  Raw size | Estimated transfer size
chunk-5QYQOELA.js   | -               | 111.88 kB |                33.84 kB
main-RILKGZZI.js    | main            |  95.17 kB |                24.12 kB
styles-5INURTSO.css | styles          |   0 bytes |                 0 bytes

                    | Initial total   | 207.04 kB |                57.96 kB

Lazy chunk files    | Names           |  Raw size | Estimated transfer size
chunk-FWTNNMIH.js   | catalogo-routes | 456 bytes |               456 bytes

Application bundle generation complete. [9.060 seconds]
```

El catálogo quedó en `Lazy chunk files` con el nombre `catalogo-routes`: el navegador lo descarga solo cuando alguien entra a `/catalogo`.

**Ejemplo 3 · Una ruta más dentro de la feature**

El detalle de un producto, agregado solo dentro de la feature. Aquí se abrió la dirección `/catalogo/1`.

`src/app/features/catalogo/detalle-producto.ts`

```ts
import { Component, input } from '@angular/core';

@Component({
  selector: 'app-detalle-producto',
  template: `<h2>Producto número {{ id() }}</h2>`,
})
export class DetalleProducto {
  // El parámetro :id llega como input gracias a withComponentInputBinding
  id = input.required<string>();
}
```

`src/app/features/catalogo/catalogo.routes.ts`

```ts
import { Routes } from '@angular/router';
import { DetalleProducto } from './detalle-producto';
import { ListaProductos } from './lista-productos';

export const CATALOGO_ROUTES: Routes = [
  { path: '', component: ListaProductos },
  // Ruta hija de la feature: /catalogo/2
  { path: ':id', component: DetalleProducto },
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
    // Sin withComponentInputBinding, el input id no recibiría el parámetro
    provideRouter(routes, withComponentInputBinding()),
  ],
};
```

`app.routes.ts`, `app.ts`, `app.html` y `lista-productos.ts` quedan igual que en el ejemplo 1.

Abre `localhost:4200/catalogo/1`:

```resultado
<h1>Panadería La Espiga</h1>
<a>Ver catálogo</a>
<h2>Producto número 1</h2>
```

No se tocó `app.routes.ts`: la ruta `:id` de la feature queda debajo de `/catalogo`. `withComponentInputBinding()` es lo que pasa el `1` de la dirección al `input` llamado `id`.

#### Comprueba que funciona

1. Guarda los cinco archivos del ejemplo 1, abre `localhost:4200` y toca «Ver catálogo». Debes ver: la barra en `/catalogo` y la lista «Pan de bono», «Almojábana», «Mantecada».
2. Ejecuta `ng build`. Debes ver: en `Lazy chunk files`, una fila con el nombre `catalogo-routes`.
3. Guarda los archivos del ejemplo 3 y abre `localhost:4200/catalogo/1`. Debes ver: «Producto número 1».

**Si no ves eso:** al tocar el enlace no cambia nada → falta `RouterOutlet` en el `imports` de `app.ts`. En el paso 3 no aparece «Producto número 1» y la consola (F12) marca un error → falta `withComponentInputBinding()` en `app.config.ts`, o no guardaste ese archivo.

### Tema 4: Reglas de importación · Intermedio · 15 min

#### Explicación

Tres reglas mantienen las carpetas independientes. Una feature puede importar de `core` y de `shared`. Una feature no importa otra feature. Y `shared` no importa features. Si dos features necesitan la misma pieza, esa pieza se mueve a `shared`. Angular no revisa estas reglas: compila igual, pero las features quedan amarradas entre sí.

#### Ejemplos

```animacion
a27-reglas
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Feature → `core`/`shared` | Permitido | — |
| Feature → otra feature | Prohibido: quedan amarradas | Cambiar una rompe la otra |
| Pieza usada por dos features | Se mueve a `shared` | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · La regla rota: una feature importa otra**

La pantalla del pedido quiere mostrar productos y toma prestada la lista del catálogo. Aquí se abrió `/pedido`.

`src/app/features/pedido/resumen-pedido.ts`

```ts
import { Component } from '@angular/core';
import { ListaProductos } from '../catalogo/lista-productos';

@Component({
  selector: 'app-resumen-pedido',
  // Regla rota a propósito: una feature importa un componente de otra feature
  imports: [ListaProductos],
  template: `
    <h2>Tu pedido</h2>
    <app-lista-productos />
  `,
})
export class ResumenPedido {}
```

`src/app/features/pedido/pedido.routes.ts`

```ts
import { Routes } from '@angular/router';
import { ResumenPedido } from './resumen-pedido';

export const PEDIDO_ROUTES: Routes = [
  // Rutas propias de la feature pedido
  { path: '', component: ResumenPedido },
];
```

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'catalogo',
    loadChildren: () => import('./features/catalogo/catalogo.routes').then((m) => m.CATALOGO_ROUTES),
  },
  {
    path: 'pedido',
    // Cada feature se descarga por separado
    loadChildren: () => import('./features/pedido/pedido.routes').then((m) => m.PEDIDO_ROUTES),
  },
];
```

`app.ts` y los dos archivos de `features/catalogo/` quedan igual que en el ejemplo 1 del tema 3. `app.html` gana el enlace a la feature nueva:

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<a routerLink="/catalogo">Ver catálogo</a>
<a routerLink="/pedido">Tu pedido</a>
<!-- Aquí se dibujan las páginas de la feature catálogo -->
<router-outlet />
```

Así se ve la página después de tocar «Ver catálogo»:

```resultado
<h1>Panadería La Espiga</h1>
<a>Ver catálogo</a>
<h2>Tu pedido</h2>
<h2>Catálogo</h2>
<ul>
  <li>Pan de bono</li>
  <li>Almojábana</li>
  <li>Mantecada</li>
</ul>
```

Funciona y compila sin avisos, pero mira la línea 2 de `resumen-pedido.ts`: el pedido ahora depende del catálogo. Si alguien cambia el catálogo, el pedido se puede romper sin que nadie lo note.

**Ejemplo 2 · El arreglo: la pieza común va a shared**

Lo que las dos features necesitan es mostrar un producto. Esa pieza se pone en `shared/` y el pedido la importa de ahí.

`src/app/shared/tarjeta-producto.ts`

```ts
import { Component, input } from '@angular/core';

@Component({
  selector: 'app-tarjeta-producto',
  template: `<p>{{ nombre() }}</p>`,
})
export class TarjetaProducto {
  // Corregido: lo que comparten varias features pasa a shared/
  nombre = input.required<string>();
}
```

`src/app/features/pedido/resumen-pedido.ts`

```ts
import { Component } from '@angular/core';
import { TarjetaProducto } from '../../shared/tarjeta-producto';

@Component({
  selector: 'app-resumen-pedido',
  // La feature pedido ya no depende de la feature catálogo
  imports: [TarjetaProducto],
  template: `
    <h2>Tu pedido</h2>
    <app-tarjeta-producto nombre="Pan de bono" />
    <app-tarjeta-producto nombre="Mantecada" />
  `,
})
export class ResumenPedido {}
```

Los demás archivos quedan igual que en el ejemplo 1.

Así se ve la página después de tocar «Tu pedido»:

```resultado
<h1>Panadería La Espiga</h1>
<a>Ver catálogo</a>
<h2>Tu pedido</h2>
<p>Pan de bono</p>
<p>Mantecada</p>
```

Ahora el pedido importa de `shared` (permitido) y no del catálogo. Las dos features vuelven a ser independientes: se puede cambiar o borrar una sin tocar la otra.

#### Comprueba que funciona

1. Guarda los archivos del ejemplo 1 y abre `localhost:4200/pedido`. Debes ver: «Tu pedido» y, debajo, «Catálogo» con su lista: funciona, aunque la línea 2 de `resumen-pedido.ts` diga `'../catalogo/lista-productos'`.
2. Guarda `shared/tarjeta-producto.ts` y el `resumen-pedido.ts` del ejemplo 2 y recarga `/pedido`. Debes ver: «Tu pedido», «Pan de bono» y «Mantecada», sin el título «Catálogo».
3. Busca `catalogo` dentro de `features/pedido/`. Debes ver: ningún import de esa carpeta.

**Si no ves eso:** `/pedido` sale vacío → falta la ruta `pedido` con `loadChildren` en `app.routes.ts`. El build dice que no encuentra `../../shared/tarjeta-producto` → `shared` debe estar en `src/app/shared`, al lado de `features`, no dentro.

### Tema 5: Alias de rutas en tsconfig (paths) · Intermedio · 15 min

#### Explicación

Un **alias** es un nombre corto para una carpeta. Desde `features/catalogo/` habría que escribir `'../../core/carrito.service'`; con un alias se escribe `'@core/carrito.service'`, sin contar carpetas. Se configura en `tsconfig.json`, dentro de `compilerOptions`, con **paths**. TypeScript 6, el de Angular 22, ya no necesita `baseUrl`: el camino se escribe desde la raíz con `./`.

#### Ejemplos

```animacion
a27-paths
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `paths` en `tsconfig.json` | `@core/...` en vez de `../../core/...` | `TS2307` si el alias no existe |
| `./src/app/core/*` | El camino desde la raíz, con `/*` | — |
| Sin `baseUrl` | TypeScript 6 (Angular 22) ya no lo pide | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Usar un alias que no existe**

El servicio del carrito del tema 2, pero importado con un nombre corto, `@core/`, sin haberlo configurado.

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { CarritoService } from '@core/carrito.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  carrito = inject(CarritoService); // El import de arriba usa @core/ sin configurar el alias en tsconfig: no compila
}
```

`src/app/core/carrito.service.ts` queda igual que en el ejemplo 1 del tema 2. `app.html` vuelve al de ese mismo ejemplo (sin router):

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<!-- La plantilla solo lee y llama al servicio de core/ -->
<p>Productos en el carrito: {{ carrito.cantidad() }}</p>
<button (click)="carrito.agregar('Pan de bono')">Agregar Pan de bono</button>
```

```salida
$ ng build
Application bundle generation failed. [8.575 seconds]

✘ [ERROR] Could not resolve "@core/carrito.service"

    src/app/app.ts:2:31:
      2 │ import { CarritoService } from '@core/carrito.service';
        ╵                                ~~~~~~~~~~~~~~~~~~~~~~~

✘ [ERROR] TS2307: Cannot find module '@core/carrito.service' or its corresponding type declarations. [plugin angular-compiler]
```

`ng build` busca un paquete de npm llamado `@core/carrito.service` y no lo encuentra. Falta decirle a TypeScript qué carpeta es `@core`.

**Ejemplo 2 · Configurar el alias en tsconfig.json**

Agregamos `paths` dentro de `compilerOptions`, en el archivo `tsconfig.json` de la raíz del proyecto (no dentro de `src`).

`tsconfig.json`

```json
/* To learn more about Typescript configuration file: https://www.typescriptlang.org/docs/handbook/tsconfig-json.html. */
/* To learn more about Angular compiler options: https://angular.dev/reference/configs/angular-compiler-options. */
{
  "compileOnSave": false,
  "compilerOptions": {
    "noImplicitOverride": true,
    "noPropertyAccessFromIndexSignature": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "skipLibCheck": true,
    "isolatedModules": true,
    "experimentalDecorators": true,
    "importHelpers": true,
    "target": "ES2022",
    "module": "preserve",
    "paths": {
      "@core/*": ["./src/app/core/*"],
      "@shared/*": ["./src/app/shared/*"],
      "@features/*": ["./src/app/features/*"]
    }
  },
  "angularCompilerOptions": {
    "enableI18nLegacyMessageIdFormat": false,
    "strictInjectionParameters": true,
    "strictInputAccessModifiers": true
  },
  "files": [],
  "references": [
    {
      "path": "./tsconfig.app.json"
    },
    {
      "path": "./tsconfig.spec.json"
    }
  ]
}
```

`src/app/app.ts` queda igual que en el ejemplo 1.

Después de tocar «Agregar Pan de bono»:

```resultado
<h1>Panadería La Espiga</h1>
<p>Productos en el carrito: 1</p>
<button>Agregar Pan de bono</button>
```

El `*` significa «el resto del camino»: `@core/carrito.service` se vuelve `./src/app/core/carrito.service`. Si mueves `app.ts` a otra carpeta, el import sigue igual.

#### Comprueba que funciona

1. Cambia el import de `app.ts` a `'@core/carrito.service'` sin tocar `tsconfig.json` y ejecuta `ng build`. Debes ver: `✘ [ERROR] Could not resolve "@core/carrito.service"` y `TS2307: Cannot find module '@core/carrito.service'`.
2. Agrega el bloque `paths` del ejemplo 2 en el `tsconfig.json` de la raíz y ejecuta `ng build` otra vez. Debes ver: `Application bundle generation complete.`
3. Abre la página y toca el botón una vez. Debes ver: «Productos en el carrito: 1».

**Si no ves eso:** sigue el error → pusiste `paths` en `tsconfig.app.json` o fuera de `compilerOptions`; va en `tsconfig.json`, dentro de `compilerOptions`. El camino no coincide → debe empezar con `./src/app/` y terminar en `/*`, igual que la clave `@core/*`.

### Tema 6: Dependencias circulares · Avanzado · 15 min

#### Explicación

Hay una **dependencia circular** cuando A necesita a B y B necesita a A. Puede pasar entre servicios (se piden uno al otro con `inject`) o entre archivos (se importan uno al otro). En Angular 22.3, `ng build` no avisa de ninguna de las dos: el error aparece en la consola del navegador. En los servicios, el código `NG0200` y la línea `Path` muestran el círculo completo.

#### Ejemplos

```animacion
a27-circular
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Carrito pide Pedido y Pedido pide Carrito | Ninguno se puede crear primero | `NG0200: Circular dependency detected` |
| Tercer servicio con el dato común | Los dos dependen de él y de nadie más | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Dos servicios que se piden entre sí**

El carrito pide el pedido y el pedido pide el carrito. `ng build` termina sin avisos; el problema sale al abrir la página.

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { PedidoService } from './core/pedido.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // La página queda en blanco: los dos servicios se piden entre sí
  pedido = inject(PedidoService);
}
```

`src/app/core/carrito.service.ts`

```ts
import { Injectable, inject, signal } from '@angular/core';
import { PedidoService } from './pedido.service';

@Injectable({ providedIn: 'root' })
export class CarritoService {
  // Error a propósito: el carrito pide el pedido…
  private pedido = inject(PedidoService);
  readonly items = signal<string[]>(['Pan de bono']);
}
```

`src/app/core/pedido.service.ts`

```ts
import { Injectable, inject } from '@angular/core';
import { CarritoService } from './carrito.service';

@Injectable({ providedIn: 'root' })
export class PedidoService {
  // …y el pedido pide el carrito: dependencia circular (NG0200)
  private carrito = inject(CarritoService);

  total() {
    return this.carrito.items().length * 2500;
  }
}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<p>Total del pedido: {{ pedido.total() }}</p>
```

```salida
Consola del navegador (F12):
ERROR RuntimeError: NG0200: Circular dependency detected for `_PedidoService`. Source: Environment Injector. Path: _PedidoService -> _CarritoService -> _PedidoService. Find more at https://v22.angular.dev/errors/NG0200
```

La página queda en blanco. `Path` muestra el círculo completo: carrito → pedido → carrito. Ninguno de los dos se puede crear primero.

**Ejemplo 2 · Romper el círculo con un tercer servicio**

Lo que los dos necesitaban (los productos elegidos) se mueve a un servicio nuevo que no pide a nadie.

`src/app/core/seleccion.service.ts`

```ts
import { Injectable, signal } from '@angular/core';

// Arreglo: el dato compartido pasa a un tercer servicio
@Injectable({ providedIn: 'root' })
export class SeleccionService {
  readonly items = signal<string[]>(['Pan de bono']);
}
```

`src/app/core/carrito.service.ts`

```ts
import { Injectable, computed, inject } from '@angular/core';
import { SeleccionService } from './seleccion.service';

@Injectable({ providedIn: 'root' })
export class CarritoService {
  // Ahora el carrito depende de la selección…
  private seleccion = inject(SeleccionService);
  readonly cantidad = computed(() => this.seleccion.items().length);
}
```

`src/app/core/pedido.service.ts`

```ts
import { Injectable, inject } from '@angular/core';
import { SeleccionService } from './seleccion.service';

@Injectable({ providedIn: 'root' })
export class PedidoService {
  // …y el pedido también; ninguno depende del otro
  private seleccion = inject(SeleccionService);

  total() {
    return this.seleccion.items().length * 2500;
  }
}
```

`src/app/app.ts` y `src/app/app.html` quedan igual que en el ejemplo 1.

```resultado
<h1>Panadería La Espiga</h1>
<p>Total del pedido: 2500</p>
```

Carrito y pedido piden `SeleccionService`, y ese no pide a ninguno: ya no hay círculo y la página abre.

#### Comprueba que funciona

1. Guarda los cuatro archivos del ejemplo 1 y ejecuta `ng build`. Debes ver: `Application bundle generation complete.`, sin avisos.
2. Abre la página con F12. Debes ver: página en blanco y, en la consola, `` NG0200: Circular dependency detected for `_PedidoService` `` con `Path: _PedidoService -> _CarritoService -> _PedidoService`.
3. Guarda `seleccion.service.ts` y los dos servicios del ejemplo 2 y recarga. Debes ver: «Total del pedido: 2500» y la consola sin `NG0200`.

**Si no ves eso:** sigue el `NG0200` en el paso 3 → uno de los dos servicios aún importa al otro; en el ejemplo 2 solo importan `./seleccion.service`. La consola no muestra nada en el paso 2 → recarga con F12 ya abierto.

### Tema 7: Un componente, una responsabilidad · Básico · 15 min

#### Explicación

La regla dice: cada componente hace un solo trabajo. Si para describirlo usas «y» (muestra la lista y da formato al precio y dibuja la tarjeta), son varios trabajos. Cada trabajo se separa en su pieza: un pipe para el formato, un componente para la tarjeta. Las piezas pequeñas se prueban más fácil, se entienden en un vistazo y se reutilizan.

#### Ejemplos

```animacion
a27-responsabilidad
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| «Tiene los productos y formatea el precio» | La «y» delata dos trabajos | — |
| `@Pipe({ name: 'precio' })` en `shared/` | El formato se reutiliza con `| precio` | Cada pantalla copiaría `formatear` |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un componente con dos trabajos**

El componente principal tiene la lista de productos y además sabe cómo se escribe un precio en pesos.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  productos = [
    { id: 1, nombre: 'Pan de bono', precio: 2500 },
    { id: 2, nombre: 'Almojábana', precio: 2200 },
    { id: 3, nombre: 'Mantecada', precio: 3000 },
  ];

  // Formatear dentro del componente: no se puede reutilizar en otras plantillas
  formatear(valor: number): string {
    return '$ ' + valor.toLocaleString('es-CO');
  }
}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
@for (p of productos; track p.id) {
  <!-- Se llama a un método en la plantilla en cada revisión de la vista -->
  <p>{{ p.nombre }}: {{ formatear(p.precio) }}</p>
}
```

```resultado
<h1>Panadería La Espiga</h1>
<p>Pan de bono: $ 2.500</p>
<p>Almojábana: $ 2.200</p>
<p>Mantecada: $ 3.000</p>
```

Descríbelo en una frase: «tiene los productos **y** da formato al precio». Esa «y» delata dos trabajos. Si otra pantalla necesita el mismo formato, tendría que copiar `formatear`.

**Ejemplo 2 · Sacar el formato a un pipe en shared**

El formato del precio pasa a su propia pieza, `PrecioPipe`, en `shared/`. El componente se queda solo con la lista.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { PrecioPipe } from './shared/precio-pipe';

@Component({
  selector: 'app-root',
  // El formato pasa a un pipe reutilizable de shared/
  imports: [PrecioPipe],
  templateUrl: './app.html',
})
export class App {
  productos = [
    { id: 1, nombre: 'Pan de bono', precio: 2500 },
    { id: 2, nombre: 'Almojábana', precio: 2200 },
    { id: 3, nombre: 'Mantecada', precio: 3000 },
  ];
}
```

`src/app/shared/precio-pipe.ts`

```ts
import { Pipe, PipeTransform } from '@angular/core';

// @Pipe le da el nombre que se usa en la plantilla: | precio
@Pipe({ name: 'precio' })
export class PrecioPipe implements PipeTransform {
  // transform recibe el valor y devuelve el texto formateado
  transform(valor: number): string {
    return '$ ' + valor.toLocaleString('es-CO');
  }
}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
@for (p of productos; track p.id) {
  <!-- Un pipe puro solo se recalcula si cambia el valor -->
  <p>{{ p.nombre }}: {{ p.precio | precio }}</p>
}
```

```resultado
<h1>Panadería La Espiga</h1>
<p>Pan de bono: $ 2.500</p>
<p>Almojábana: $ 2.200</p>
<p>Mantecada: $ 3.000</p>
```

La página se ve igual que en el ejemplo 1, pero ahora cada pieza hace un trabajo. Cualquier pantalla puede escribir `| precio` sin copiar código.

#### Comprueba que funciona

1. Guarda `app.ts` y `app.html` del ejemplo 1. Debes ver: «Pan de bono: $ 2.500», «Almojábana: $ 2.200» y «Mantecada: $ 3.000».
2. Guarda `shared/precio-pipe.ts`, `app.ts` y `app.html` del ejemplo 2. Debes ver: exactamente las mismas tres líneas, y en `app.ts` ya no existe `formatear`.

3. **Rompe y comprueba · 2 min:** en `app.ts` del ejemplo 2 deja `imports: []` (sin `PrecioPipe`) y ejecuta `ng build`. Debes ver: `✘ [ERROR] NG8004: No pipe found with name 'precio'.` Un pipe se importa igual que un componente. Vuelve a ponerlo.

**Si no ves eso:** el build dice que no encuentra el pipe `precio` → falta `PrecioPipe` en el `imports` de `app.ts`, o en `@Pipe` el nombre no es `'precio'`. Los precios salen con otro separador → revisa que diga `toLocaleString('es-CO')`.

### Tema 8: Storybook para los componentes de shared · Intermedio · 20 min

#### Explicación

Los componentes de `shared/` (tema 2) se usan en muchas pantallas. **Storybook** es una herramienta que los muestra **solos**, fuera de la aplicación, cada uno con varios casos guardados: el normal, el de nombre muy largo, el vacío. Cada caso se llama **historia** (*story*) y vive en un archivo `.stories.ts` al lado del componente.

Sirve para revisar cómo se ve un componente sin navegar hasta la pantalla donde aparece, para que diseño y desarrollo hablen sobre la misma pieza y para documentar los componentes del equipo. En la parte de abajo, **Controls** deja cambiar los `input()` en vivo y **Actions** muestra cada `output()` que se emite.

#### Ejemplos

```animacion
a27-storybook
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `npx storybook init` | Instala Storybook y crea `.storybook` | — |
| `*.stories.ts` junto al componente | Guarda los casos del componente | Hay que navegar la app para ver cada caso |
| `meta` (`title`, `component`, `args`) | Qué se muestra y dónde va en el menú | La historia no aparece |
| `fn()` en un output | Registra cada emisión en Actions | No se sabe si el botón avisó algo |


![Captura real: Storybook con la historia «Pan De Bono» de Shared/TarjetaProducto, el input nombre en Controls y 1 acción registrada después de tocar «Agregar»](./figures/m27-tema8-storybook.png)

Más ejemplos, de a un escalón:

**Ejemplo 1 · Instalar Storybook**

En la carpeta del proyecto. El asistente detecta que es Angular, instala Storybook 11 y agrega dos comandos a `package.json`.

```salida
$ npx storybook@latest init --yes
...
|  To run Storybook, run ng run mi-primera-app:storybook. CTRL+C to stop.
```

Quedan la carpeta `.storybook` (su configuración), unos ejemplos en `src/stories` que puedes borrar, y en `package.json` los comandos `npm run storybook` (lo abre en `http://localhost:6006`) y `npm run build-storybook` (lo construye en la carpeta `storybook-static`). `.storybook/main.ts` busca las historias en cualquier archivo `src/**/*.stories.ts`.

**Ejemplo 2 · La historia de la tarjeta**

La `TarjetaProducto` del tema 2 y, a su lado, su archivo de historias.

`src/app/shared/tarjeta-producto.stories.ts`

```ts
import preview from '../../../.storybook/preview';
import { fn } from 'storybook/test';
import { TarjetaProducto } from './tarjeta-producto';

// meta: el componente y lo que comparten todas sus historias
const meta = preview.meta({
  // Ruta en el menú de la izquierda: carpeta Shared, entrada TarjetaProducto
  title: 'Shared/TarjetaProducto',
  component: TarjetaProducto,
  // fn() registra cada vez que el output agregar se emite (pestaña Actions)
  args: { agregar: fn() },
});

// Cada historia es un caso con sus propios valores para los inputs
export const PanDeBono = meta.story({
  args: { nombre: 'Pan de bono' },
});

// Un caso difícil: así se ve si el nombre no cabe
export const NombreLargo = meta.story({
  args: { nombre: 'Almojábana rellena de bocadillo con queso campesino' },
});
```

```salida
$ npm run build-storybook
—  Storybook build completed successfully
```

Abre `npm run storybook`. En el menú aparecen **Shared → TarjetaProducto → Pan De Bono** y **Nombre Largo**. Al elegir «Pan De Bono», la vista muestra «Pan de bono» y el botón «Agregar»; al tocarlo, la pestaña **Actions** pasa a decir **1**. En **Controls**, cambiar el texto de `nombre` cambia la tarjeta al instante, sin recargar.

#### Comprueba que funciona

1. Ejecuta `npx storybook@latest init --yes` en tu proyecto. Debes ver: la carpeta `.storybook` y en `package.json` los comandos `storybook` y `build-storybook`.
2. Crea `tarjeta-producto.stories.ts` del ejemplo 2 junto a la tarjeta, ejecuta `npm run storybook` y abre «Shared → TarjetaProducto → Pan De Bono». Debes ver: «Pan de bono» y el botón «Agregar»; al tocarlo, «Actions» muestra 1.
3. **Rompe y comprueba · 2 min:** agrega al final una historia sin nombre, `export const SinNombre = meta.story({});`, y ábrela. Debes ver: la tarjeta solo con «Agregar» y en la consola (F12) `RuntimeError: NG0950`: el `input.required` no recibió valor. Las historias también sirven para encontrar estos casos. Borra esa historia.

**Si no ves eso:** el menú no muestra «Shared» → el archivo no termina en `.stories.ts` o no está dentro de `src`. Sale un error de importación en `preview` → la ruta `'../../../.storybook/preview'` depende de la carpeta: desde `src/app/shared` son tres niveles hacia arriba.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng27-core
pregunta: ¿Qué va en la carpeta core/ de una arquitectura por features?
opciones:
- Las pantallas de cada feature
- [x] Lo que existe una sola vez y usa toda la app (servicios root, interceptores, header)
- Componentes reutilizables sin lógica de negocio
- Las pruebas E2E
pista: "Core" = núcleo único de la aplicación.
paso: core guarda lo singular y transversal: servicios providedIn root, interceptores.
paso: Lo reutilizable sin negocio va en shared; las pantallas, en cada feature.
```

```practica
id: ng27-loadchildren
pregunta: ¿Qué propiedad carga TODAS las rutas de una feature de forma perezosa, desde su propio archivo de rutas?
texto: loadChildren
pista: Como loadComponent, pero para un grupo de rutas.
paso: Cada feature exporta su lista Routes en un archivo aparte.
paso: loadChildren la carga solo al entrar a la feature.
```

```practica
id: ng27-shared
pregunta: Un componente que va en shared/, ¿qué característica debe cumplir?
opciones:
- Conocer el carrito y la sesión
- [x] Ser reutilizable y NO saber nada del negocio (recibe datos por input())
- Tener su propio servicio root
- Definir rutas
pista: shared es neutro: no depende de ninguna feature.
paso: shared guarda piezas reutilizables (componentes de presentación, pipes).
paso: No conocen el negocio; reciben todo por input().
```
