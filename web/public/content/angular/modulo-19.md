# Módulo 19: Lazy Loading y Guards

**Objetivo:** que cada página se descargue solo cuando alguien la visita, y controlar quién entra o sale de una ruta: pedir sesión antes de ver la cuenta, avisar de cambios sin guardar, esconder el panel del administrador y tener los datos listos antes de mostrar una página.

**Vienes de:** [Módulo 18: Routing moderno](/curso/angular/18).

**Sigues con:** [Módulo 20: Formularios reactivos](/curso/angular/20).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

Cada ejemplo trae el código completo de los archivos que necesita: cópialo en tu aplicación (carpeta `src/app`, capítulo 0), guarda y tu página debe verse como en el recuadro «Así se ve». Como en el capítulo 18, cada página lleva su HTML dentro del componente, con `template`. Cada componente nuevo se crea con `ng g c <nombre>`.

## Aprende construyendo

### Tema 1: loadComponent · Básico · 15 min

#### Explicación

**Lazy loading** (carga perezosa) es descargar el código de una página solo cuando alguien entra a ella, en vez de todo al abrir la aplicación. Así la primera carga es más liviana. En una ruta se logra cambiando `component: Productos` por `loadComponent: () => import('./productos/productos').then(m => m.Productos)`. `import()` (con paréntesis) es la forma de JavaScript de traer un archivo en el momento.

#### Ejemplos

```animacion
a19-load-component
```

![Captura real (ejemplo 1 del tema 1): la página muestra «InicioProductos · Productos»](./figures/m19-tema1-ej1.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `loadComponent` | Descarga la página solo cuando alguien la visita | Todo se descarga al abrir la tienda |
| `import('./productos/productos')` | Importación dinámica: un archivo aparte | — |
| `.then(m => m.Productos)` | Elige la clase exportada con ese nombre | Con un nombre mal escrito, `TS2551` |
| `export default` | Permite quitar el `.then` | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Volver perezosa la página de productos**

Dos páginas: Inicio se carga normal y Productos, perezosa. Fíjate que `app.routes.ts` no tiene `import { Productos }` arriba.

`src/app/inicio/inicio.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-inicio',
  template: '<h1>Bienvenido a La Espiga</h1>',
})
// Componente de la ruta inicial: se carga con el resto de la app
export class Inicio {}
```

`src/app/productos/productos.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-productos',
  template: '<h1>Productos</h1>',
})
// Este componente se cargará solo cuando alguien entre a /productos
export class Productos {}
```

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Inicio } from './inicio/inicio';

export const routes: Routes = [
  { path: '', component: Inicio },
  { path: 'productos', loadComponent: () => import('./productos/productos').then(m => m.Productos) }, // loadComponent con import(): el código de Productos va en un archivo aparte que se descarga al entrar
];
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  // Nada cambia en App: la carga diferida se decide en las rutas
  imports: [RouterOutlet, RouterLink],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<nav>
  <a routerLink="/">Inicio</a>
  <!-- El primer clic aquí descarga el archivo de Productos -->
  <a routerLink="/productos">Productos</a>
</nav>
<router-outlet />
```

```resultado
<nav><a>Inicio</a> <a>Productos</a></nav>
<h1>Productos</h1>
```

Así se ve en `localhost:4200/productos`. En la pestaña Network de F12, al abrir la tienda se descargan `main-….js` y un `chunk-….js`; al tocar Productos aparece otro `chunk-….js` nuevo: es la página de productos. Si vuelves a Inicio y otra vez a Productos, no se descarga de nuevo.

**Ejemplo 2 · Sin .then, con export default**

En `productos.ts` solo cambia la última línea: `export default class`. En la ruta se quita el `.then`.

`src/app/productos/productos.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-productos',
  template: '<h1>Productos</h1>',
})
// export default permite que la ruta use import() sin .then
export default class Productos {}
```

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Inicio } from './inicio/inicio';

export const routes: Routes = [
  { path: '', component: Inicio },
  { path: 'productos', loadComponent: () => import('./productos/productos') }, // Con export default, Angular toma la clase por defecto del módulo
];
```

```resultado
<nav><a>Inicio</a> <a>Productos</a></nav>
<h1>Productos</h1>
```

Funciona igual: si el archivo tiene un `export default`, Angular lo toma solo.

#### Comprueba que funciona

1. Deja `inicio.ts`, `productos.ts`, `app.routes.ts`, `app.ts` y `app.html` como en el ejemplo 1. Con `npm start` encendido, abre `http://localhost:4200/` y la pestaña Network de F12. Debes ver: «Bienvenido a La Espiga» y la descarga de `main-….js`.
2. Toca «Productos». Debes ver: «Productos» y en Network un `chunk-….js` nuevo, la página de productos.
3. Vuelve a Inicio y otra vez a Productos. Debes ver: ninguna descarga nueva en Network.
4. Cambia `productos.ts` y `app.routes.ts` por los del ejemplo 2 (`export default`, sin `.then`). Debes ver: «Productos», igual que antes.

**Si no ves eso:** Network no muestra el chunk nuevo → estaba abierta después de cargar: abre F12 primero, recarga en `/` y luego toca Productos. Si `app.routes.ts` todavía tiene `import { Productos }` arriba, el chunk no se separa: es el error del tema 9.

### Tema 2: loadChildren con un archivo de rutas · Intermedio · 20 min

#### Explicación

**loadChildren** hace perezoso un grupo entero de rutas: las de la cuenta (`/cuenta`, `/cuenta/datos`) viven en su propio archivo, `cuenta.routes.ts`, que exporta una lista `Routes`. Ese archivo y sus componentes se descargan juntos la primera vez que alguien entra a una dirección que empiece por `/cuenta`.

#### Ejemplos

```animacion
a19-load-children
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `loadChildren` | Descarga de una vez todas las rutas de un área | Cada página de la cuenta iría en el paquete inicial |
| `cuenta.routes.ts` | Lista de rutas hijas del área | — |
| `CUENTA_ROUTES` | Nombre que se elige en el `.then` | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El grupo de la cuenta**

Dos páginas nuevas (`ng g c pedidos` y `ng g c datos`) y el archivo de rutas de la cuenta, que se crea a mano. `inicio.ts` y `app.ts` quedan iguales que en el tema 1. `productos.ts` vuelve al del ejemplo 1 del tema 1 (exportación con nombre, sin `default`), porque las rutas usan `.then(m => m.Productos)`:

`src/app/productos/productos.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-productos',
  template: '<h1>Productos</h1>',
})
// Este componente se cargará solo cuando alguien entre a /productos
export class Productos {}
```

`src/app/pedidos/pedidos.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-pedidos',
  template: '<h1>Tienes 2 pedidos</h1>',
})
// Página del área de cuenta, cargada con su grupo de rutas
export class Pedidos {}
```

`src/app/datos/datos.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-datos',
  template: '<h1>Ana Gómez, Bogotá</h1>',
})
// Otra página del mismo grupo
export class Datos {}
```

`src/app/cuenta/cuenta.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Pedidos } from '../pedidos/pedidos';
import { Datos } from '../datos/datos';

// Las rutas del área de cuenta viven en su propio archivo
export const CUENTA_ROUTES: Routes = [
  // Ruta vacía: /cuenta muestra los pedidos
  { path: '', component: Pedidos },
  { path: 'datos', component: Datos },
];
```

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Inicio } from './inicio/inicio';

export const routes: Routes = [
  { path: '', component: Inicio },
  { path: 'productos', loadComponent: () => import('./productos/productos').then(m => m.Productos) },
  { path: 'cuenta', loadChildren: () => import('./cuenta/cuenta.routes').then(m => m.CUENTA_ROUTES) }, // loadChildren descarga de una vez todas las rutas del área de cuenta
];
```

`src/app/app.html`

```html
<nav>
  <a routerLink="/">Inicio</a>
  <a routerLink="/productos">Productos</a>
  <a routerLink="/cuenta">Mi cuenta</a>
  <!-- Ambas direcciones usan el mismo archivo descargado -->
  <a routerLink="/cuenta/datos">Mis datos</a>
</nav>
<router-outlet />
```

```resultado
<nav><a>Inicio</a> <a>Productos</a> <a>Mi cuenta</a> <a>Mis datos</a></nav>
<h1>Ana Gómez, Bogotá</h1>
```

Así se ve en `localhost:4200/cuenta/datos`; en `/cuenta` dice «Tienes 2 pedidos». En `cuenta.routes.ts` los `import` llevan `../` porque está en otra carpeta, y `path: ''` es `/cuenta` mismo. Al tocar Mi cuenta se descarga un solo chunk nuevo, que sirve para las dos páginas.

#### Comprueba que funciona

1. Crea `pedidos`, `datos` y `cuenta/cuenta.routes.ts`, y cambia `app.routes.ts` y `app.html` como en el ejemplo. Toca «Mi cuenta». Debes ver: «Tienes 2 pedidos».
2. Toca «Mis datos». Debes ver: la dirección `localhost:4200/cuenta/datos` y «Ana Gómez, Bogotá».
3. Recarga en `/`, abre la pestaña Network de F12 y toca «Mi cuenta» y luego «Mis datos». Debes ver: un solo chunk nuevo, al tocar «Mi cuenta».

**Si no ves eso:** la terminal dice que no encuentra `../pedidos/pedidos` → `cuenta.routes.ts` no quedó dentro de la carpeta `src/app/cuenta`. La página queda en blanco al entrar a `/cuenta` → el nombre en `.then(m => m.CUENTA_ROUTES)` no es igual al que exporta `cuenta.routes.ts`.

### Tema 3: Los Lazy chunks en ng build · Básico · 10 min

#### Explicación

Un **chunk** (trozo) es cada archivo `.js` en que `ng build` parte la aplicación. **Initial chunk files** son los que se descargan al abrir la página; **Lazy chunk files**, los que esperan a que alguien visite su ruta. La columna Names dice de dónde salió cada uno: `productos` de `productos.ts`, `cuenta-routes` de `cuenta.routes.ts`. Raw size es lo que pesa el archivo; Estimated transfer size, lo que viaja comprimido por la red.

#### Ejemplos

```animacion
a19-lazy-chunks
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Initial chunk files | Lo que se descarga al abrir la página | — |
| Lazy chunk files | Lo que espera a que se visite su ruta | — |
| Names | De qué archivo salió cada chunk | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Todo con component**

Las páginas del tema 1, pero con la ruta normal. El resto de archivos queda igual.

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Inicio } from './inicio/inicio';
import { Productos } from './productos/productos';

export const routes: Routes = [
  { path: '', component: Inicio },
  { path: 'productos', component: Productos }, // Carga inmediata: Productos va dentro del archivo principal
];
```

```salida
$ ng build
Initial chunk files | Names         |  Raw size | Estimated transfer size
main-OLW72RSA.js    | main          | 206.18 kB |                56.30 kB
styles-5INURTSO.css | styles        |   0 bytes |                 0 bytes

                    | Initial total | 206.18 kB |                56.30 kB
```

Solo hay Initial chunk files: todo se descarga al abrir la tienda.

**Ejemplo 2 · Con loadComponent y loadChildren**

Los archivos del tema 2, sin cambios.

```salida
$ ng build
Initial chunk files | Names         |  Raw size | Estimated transfer size
chunk-XOGDBNMN.js   | -             | 111.88 kB |                33.84 kB
main-HDW4SD6B.js    | main          |  95.66 kB |                24.14 kB
styles-5INURTSO.css | styles        |   0 bytes |                 0 bytes

                    | Initial total | 207.53 kB |                57.98 kB

Lazy chunk files    | Names         |  Raw size | Estimated transfer size
chunk-S5KI3EK6.js   | cuenta-routes | 593 bytes |               593 bytes
chunk-M2U3VATI.js   | productos     | 303 bytes |               303 bytes
```

Aparece Lazy chunk files, con una fila por cada grupo perezoso. El chunk sin nombre (`-`) es el código de Angular, separado de `main`. Estas páginas son diminutas, así que el total inicial casi no cambia; con páginas grandes, la diferencia se nota. Los nombres de los archivos cambian en cada compilación.

#### Comprueba que funciona

1. Pon el `app.routes.ts` del ejemplo 1 (todo con `component`) y ejecuta `ng build`. Debes ver: solo la tabla `Initial chunk files`, sin `Lazy chunk files`.
2. Vuelve a los archivos del tema 2 y ejecuta `ng build` otra vez. Debes ver: una tabla `Lazy chunk files` con las filas `cuenta-routes` y `productos`.

**Si no ves eso:** `ng build` dice que no encuentra el proyecto → ejecútalo en la carpeta que tiene `angular.json`. Falta la fila `productos` en el paso 2 → `app.routes.ts` todavía tiene `import { Productos }` arriba. Los nombres de archivo (`chunk-….js`) y los tamaños no serán idénticos a los del ejemplo: lo que importa son las filas.

### Tema 4: Guards funcionales: CanActivateFn · Intermedio · 20 min

#### Explicación

Un **guard** (guardia) es una función que el router consulta antes de entrar a una ruta o salir de ella. **CanActivateFn** decide si se puede entrar: devuelve `true` (pasa), `false` (no pasa) o un **UrlTree**, una dirección armada a la que el router va en su lugar. `router.createUrlTree(['/entrar'])` crea ese UrlTree. Se pone en la ruta con `canActivate: [sesionGuard]`.

#### Ejemplos

```animacion
a19-can-activate
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `CanActivateFn` | Función que decide si se entra a la ruta | Cualquiera entra a la cuenta |
| `router.createUrlTree(['/entrar'])` | Manda a otra página en vez de dejar pasar | — |
| `canActivate: [sesionGuard]` | Pone el guard en la ruta | El guard existe pero nadie lo usa |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Proteger la cuenta**

Un servicio dice si hay sesión, el guard lo revisa y una página Entrar la abre. Los demás archivos quedan iguales que en el tema 2.

`src/app/sesion.ts`

```ts
import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class Sesion {
  // Estado de sesión que el guard consulta
  activa = signal(false);
}
```

`src/app/sesion-guard.ts`

```ts
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Sesion } from './sesion';

// CanActivateFn: decide si se puede entrar a la ruta
export const sesionGuard: CanActivateFn = (route, state) => {
  if (inject(Sesion).activa()) {
    // true: deja pasar
    return true;
  }
  // UrlTree: en lugar de bloquear, redirige a /entrar
  return inject(Router).createUrlTree(['/entrar']);
};
```

`src/app/entrar/entrar.ts`

```ts
import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Sesion } from '../sesion';

@Component({
  selector: 'app-entrar',
  template: `
    <h1>Entrar</h1>
    <button (click)="entrar()">Entrar</button>
  `,
})
export class Entrar {
  private sesion = inject(Sesion);
  private router = inject(Router);

  entrar() {
    // Activa la sesión y vuelve a la página protegida
    this.sesion.activa.set(true);
    this.router.navigateByUrl('/cuenta');
  }
}
```

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Inicio } from './inicio/inicio';
import { Entrar } from './entrar/entrar';
import { sesionGuard } from './sesion-guard';

export const routes: Routes = [
  { path: '', component: Inicio },
  { path: 'entrar', component: Entrar },
  { path: 'productos', loadComponent: () => import('./productos/productos').then(m => m.Productos) },
  {
    path: 'cuenta',
    canActivate: [sesionGuard], // canActivate: el guard corre antes de entrar a /cuenta y a sus hijas
    loadChildren: () => import('./cuenta/cuenta.routes').then(m => m.CUENTA_ROUTES),
  },
];
```

Después de tocar «Mi cuenta» sin haber entrado:

```resultado
<nav><a>Inicio</a> <a>Productos</a> <a>Mi cuenta</a> <a>Mis datos</a></nav>
<h1>Entrar</h1>
<button>Entrar</button>
```

La dirección es `/entrar`, no `/cuenta`. Al tocar el botón Entrar, la sesión se activa y llegas a `/cuenta`, que dice «Tienes 2 pedidos».

**Ejemplo 2 · El guard no ahorra la descarga**

Con el mismo código, abre la pestaña Network de F12 y toca Mi cuenta sin sesión. Aunque terminas en `/entrar`, aparece la descarga del chunk `cuenta-routes`: el router baja las rutas hijas antes de preguntarle al guard. Si no quieres que se descarguen, usa `canMatch` (tema 6).

Después de tocar «Mi cuenta» sin haber entrado:

```resultado
<nav><a>Inicio</a> <a>Productos</a> <a>Mi cuenta</a> <a>Mis datos</a></nav>
<h1>Entrar</h1>
<button>Entrar</button>
```

#### Comprueba que funciona

1. Crea `sesion.ts`, `sesion-guard.ts` y `entrar`, y cambia `app.routes.ts` (ejemplo 1). Recarga y toca «Mi cuenta». Debes ver: la dirección `/entrar`, el título «Entrar» y el botón «Entrar».
2. Toca el botón «Entrar». Debes ver: la dirección `/cuenta` y «Tienes 2 pedidos».
3. Recarga la página (la sesión vuelve a `false`), abre Network en F12 y toca «Mi cuenta». Debes ver: terminas en `/entrar`, pero aparece la descarga del chunk `cuenta-routes`.

**Si no ves eso:** entras a la cuenta sin sesión → el guard no está en la ruta: revisa `canActivate: [sesionGuard]` en la ruta `cuenta`. El botón «Entrar» no te lleva a `/cuenta` → `entrar.ts` debe activar la sesión antes de `navigateByUrl('/cuenta')`.

### Tema 5: CanDeactivateFn · Intermedio · 15 min

#### Explicación

**CanDeactivateFn** se consulta al salir de una ruta. Recibe el componente de la página, así que puede leer sus datos, por ejemplo un signal que dice si hay cambios sin guardar. **confirm()** es la ventana del navegador con Aceptar y Cancelar: devuelve `true` o `false`, justo lo que el guard necesita.

#### Ejemplos

```animacion
a19-can-deactivate
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `CanDeactivateFn<Pedido>` | Decide si se puede salir de la página | Se pierden los cambios sin aviso |
| `confirm(…)` | Pregunta del navegador: Aceptar o Cancelar | — |
| `component.sinGuardar()` | El guard lee el estado de la página | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Avisar de cambios sin guardar**

Escribir en la nota pone `sinGuardar` en true; Guardar lo pone en false. `inicio.ts` y `app.ts` son los del tema 1.

`src/app/pedido/pedido.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-pedido',
  template: `
    <h1>Tu pedido</h1>
    <input placeholder="Nota para el panadero" (input)="sinGuardar.set(true)" />
    <button (click)="sinGuardar.set(false)">Guardar</button>
  `,
})
export class Pedido {
  // Se vuelve true al escribir en la nota y false al guardar
  sinGuardar = signal(false);
}
```

`src/app/cambios-guard.ts`

```ts
import { CanDeactivateFn } from '@angular/router';
import { Pedido } from './pedido/pedido';

// CanDeactivateFn recibe el componente que se está abandonando
export const cambiosGuard: CanDeactivateFn<Pedido> = (component) => {
  if (component.sinGuardar()) {
    // confirm pregunta al usuario; si responde Cancelar, se queda en la página
    return confirm('Tienes cambios sin guardar. ¿Salir de todos modos?');
  }
  return true;
};
```

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Inicio } from './inicio/inicio';
import { Pedido } from './pedido/pedido';
import { cambiosGuard } from './cambios-guard';

export const routes: Routes = [
  { path: '', component: Inicio },
  { path: 'pedido', component: Pedido, canDeactivate: [cambiosGuard] }, // canDeactivate: el guard corre al intentar salir de /pedido
];
```

`src/app/app.html`

```html
<nav>
  <!-- Ir a Inicio con cambios sin guardar dispara la pregunta -->
  <a routerLink="/">Inicio</a>
  <a routerLink="/pedido">Tu pedido</a>
</nav>
<router-outlet />
```

Después de tocar «Tu pedido», escribir «Sin azúcar» y tocar «Inicio», eligiendo Cancelar en la pregunta:

```resultado
<nav><a>Inicio</a> <a>Tu pedido</a></nav>
<h1>Tu pedido</h1>
<input placeholder="Nota para el panadero"><button>Guardar</button>
```

Al tocar Inicio el navegador pregunta «Tienes cambios sin guardar. ¿Salir de todos modos?». Con Cancelar te quedas en `/pedido`, como en el recuadro; con Aceptar vas a Inicio. Si tocas Guardar antes, sales sin pregunta.

#### Comprueba que funciona

1. Crea `pedido` y `cambios-guard.ts`, y cambia `app.routes.ts` y `app.html` como en el ejemplo. Abre «Tu pedido», escribe «Sin azúcar» y toca «Inicio». Debes ver: el navegador pregunta «Tienes cambios sin guardar. ¿Salir de todos modos?».
2. Toca Cancelar. Debes ver: sigues en `/pedido`.
3. Toca «Guardar» y luego «Inicio». Debes ver: vas a «Bienvenido a La Espiga» sin ninguna pregunta.

**Si no ves eso:** sales sin pregunta aunque escribiste → falta `canDeactivate: [cambiosGuard]` en la ruta `pedido`, o el `<input>` no tiene `(input)="sinGuardar.set(true)"`. La terminal marca que `sinGuardar` no existe → el guard debe ser `CanDeactivateFn<Pedido>`, con el componente entre `< >`.

### Tema 6: CanMatchFn · Intermedio · 15 min

#### Explicación

**CanMatchFn** decide si una ruta cuenta siquiera al buscar coincidencias. Si devuelve `false`, el router sigue con las rutas de abajo, como si esa no existiera; con `'**'` al final, la persona ve «Esa página no existe». Y como la ruta no coincidió, su chunk no se descarga.

#### Ejemplos

```animacion
a19-can-match
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `CanMatchFn` | Decide si la ruta siquiera existe | — |
| Sin permiso, no hay descarga | El código de la página no baja | Con `canActivate` el chunk sí se descarga |
| `path: '**'` | Atrapa la dirección que ya no coincide | `NG04002: Cannot match any routes` |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un panel que solo existe para el admin**

`inicio.ts` es el del tema 1. A `sesion.ts` se le agrega `admin` sin quitar `activa`. El botón «Soy admin» hace las veces de entrar como administrador.

`src/app/sesion.ts`

```ts
import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class Sesion {
  // La sesión del tema 4 se queda: sesion-guard.ts todavía la usa
  activa = signal(false);
  // Bandera de administrador para el guard canMatch
  admin = signal(false);
}
```

`src/app/admin-guard.ts`

```ts
import { inject } from '@angular/core';
import { CanMatchFn } from '@angular/router';
import { Sesion } from './sesion';

// CanMatchFn decide si esta ruta participa en la búsqueda
export const adminGuard: CanMatchFn = (route, segments) => {
  // Si devuelve false, el router sigue buscando otra ruta que coincida
  return inject(Sesion).admin();
};
```

`src/app/admin/admin.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-admin',
  template: '<h1>Panel del administrador</h1>',
})
// Página solo para administradores
export class Admin {}
```

`src/app/no-encontrada/no-encontrada.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-no-encontrada',
  template: '<h1>Esa página no existe</h1>',
})
// Si canMatch rechaza /admin, esta es la ruta que coincide
export class NoEncontrada {}
```

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Inicio } from './inicio/inicio';
import { NoEncontrada } from './no-encontrada/no-encontrada';
import { adminGuard } from './admin-guard';

export const routes: Routes = [
  { path: '', component: Inicio },
  { path: 'admin', canMatch: [adminGuard], loadComponent: () => import('./admin/admin').then(m => m.Admin) }, // Sin permiso, ni siquiera se descarga el código de Admin
  { path: '**', component: NoEncontrada }, // Sin admin, /admin termina aquí
];
```

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { Sesion } from './sesion';

@Component({
  imports: [RouterOutlet, RouterLink],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Pública para que la plantilla pueda activar el modo admin
  sesion = inject(Sesion);
}
```

`src/app/app.html`

```html
<nav>
  <a routerLink="/">Inicio</a>
  <a routerLink="/admin">Admin</a>
  <!-- Activar admin hace que /admin vuelva a coincidir -->
  <button (click)="sesion.admin.set(true)">Soy admin</button>
</nav>
<router-outlet />
```

Después de tocar «Admin» sin ser admin:

```resultado
<nav><a>Inicio</a> <a>Admin</a> <button>Soy admin</button></nav>
<h1>Esa página no existe</h1>
```

En la pestaña Network no se pide ningún chunk. Vuelve a Inicio, toca «Soy admin» y luego Admin: ahora sí se descarga el chunk y aparece «Panel del administrador».

#### Comprueba que funciona

1. Crea `admin-guard.ts`, `admin` y `no-encontrada`, y cambia `sesion.ts`, `app.routes.ts`, `app.ts` y `app.html` como en el ejemplo. Abre Network en F12 y toca «Admin». Debes ver: «Esa página no existe» y ningún chunk nuevo en Network.
2. Vuelve a Inicio, toca «Soy admin» y luego «Admin». Debes ver: se descarga un chunk y aparece «Panel del administrador».

3. **Rompe y comprueba · 2 min:** en el ejemplo borra la línea `{ path: '**', component: NoEncontrada },`, guarda y toca «Admin» sin ser admin. Debes ver: la página se queda en «Bienvenido a La Espiga» y la consola dice `NG04002: Cannot match any routes. URL Segment: 'admin'`. Vuelve a ponerla.

**Si no ves eso:** en el paso 1 la página se queda en Inicio y la consola dice `NG04002: Cannot match any routes. URL Segment: 'admin'` → falta la ruta `'**'` al final de la lista. En el paso 2 sigue «Esa página no existe» → recargaste la página y la sesión volvió a `false`: toca «Soy admin» sin recargar.

### Tema 7: Resolvers: ResolveFn · Intermedio · 20 min

#### Explicación

Un **resolver** (ResolveFn) trae datos antes de entrar a la ruta, para que la página aparezca ya completa en vez de mostrar «Cargando…». Puede devolver un Observable de `HttpClient` y el router espera la respuesta. Se pone con `resolve: { producto: productoResolver }` y, con `withComponentInputBinding()`, llega al componente como `input` con ese nombre.

#### Ejemplos

```animacion
a19-resolver
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ResolveFn<Producto>` | Trae los datos antes de mostrar la página | La página aparecería vacía y luego se llenaría |
| `resolve: { producto: … }` | El nombre con que llega al componente | Con otro nombre, `producto()` llega vacío |
| `input.required<Producto>()` | El dato siempre está al mostrar la página | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El detalle de un producto, listo al entrar**

Con el servidor de práctica encendido. `inicio.ts` es el del tema 1, y la barra vuelve a la del tema 1 (sin Admin):

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  // Nada cambia en App: la carga diferida se decide en las rutas
  imports: [RouterOutlet, RouterLink],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<nav>
  <a routerLink="/">Inicio</a>
  <!-- El primer clic aquí descarga el archivo de Productos -->
  <a routerLink="/productos">Productos</a>
</nav>
<router-outlet />
```

`src/app/producto-resolver.ts`

```ts
import { inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ResolveFn } from '@angular/router';

export interface Producto {
  id: number;
  nombre: string;
  precio: number;
}

export const productoResolver: ResolveFn<Producto> = (route, state) => {
  const id = route.paramMap.get('id');
  return inject(HttpClient).get<Producto>(`http://localhost:4416/api/productos/${id}`);
};
```

`src/app/detalle/detalle.ts`

```ts
import { Component, input } from '@angular/core';
import { Producto } from '../producto-resolver';

@Component({
  selector: 'app-detalle',
  template: '<h1>{{ producto().nombre }}: {{ producto().precio }}</h1>',
})
export class Detalle {
  // El producto llega ya cargado por el resolver, como input
  producto = input.required<Producto>();
}
```

`src/app/productos/productos.ts`

```ts
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  selector: 'app-productos',
  template: `
    <h1>Productos</h1>
    <ul>
      <li><a routerLink="/productos/1">Pan de bono</a></li>
      <li><a routerLink="/productos/2">Almojábana</a></li>
      <li><a routerLink="/productos/3">Mantecada</a></li>
    </ul>
  `,
})
// Enlaces fijos; el resolver busca cada producto al navegar
export class Productos {}
```

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Inicio } from './inicio/inicio';
import { productoResolver } from './producto-resolver';

export const routes: Routes = [
  { path: '', component: Inicio },
  { path: 'productos', loadComponent: () => import('./productos/productos').then(m => m.Productos) },
  {
    path: 'productos/:id',
    loadComponent: () => import('./detalle/detalle').then(m => m.Detalle),
    resolve: { producto: productoResolver }, // resolve: el router espera a que productoResolver termine antes de mostrar el detalle
  },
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
    // withComponentInputBinding entrega el dato resuelto como input producto
    provideRouter(routes, withComponentInputBinding())
  ]
};
```

```resultado
<nav><a>Inicio</a> <a>Productos</a></nav>
<h1>Almojábana: 2200</h1>
```

Después de entrar a `localhost:4200/productos` y tocar «Almojábana» se ve el detalle de arriba. `route.paramMap.get('id')` lee el `2` de `/productos/2`. Como `producto` siempre llega antes de mostrar la página, es `input.required` y no hace falta ningún `@if`.

**Ejemplo 2 · Ver la espera**

Solo cambia la dirección del resolver: el servidor tarda 0,8 segundos.

`src/app/producto-resolver.ts`

```ts
import { inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ResolveFn } from '@angular/router';

export interface Producto {
  id: number;
  nombre: string;
  precio: number;
}

export const productoResolver: ResolveFn<Producto> = (route, state) => {
  const id = route.paramMap.get('id');
  return inject(HttpClient).get<Producto>(`http://localhost:4416/api/productos/${id}?espera=800`);
};
```

```resultado
<nav><a>Inicio</a> <a>Productos</a></nav>
<h1>Productos</h1>
<ul><li><a>Pan de bono</a></li><li><a>Almojábana</a></li><li><a>Mantecada</a></li></ul>
```

Así se ve después de entrar a `localhost:4200/productos` y tocar «Almojábana», durante casi un segundo: la dirección sigue en `/productos` y la lista sigue a la vista. Luego cambian las dos a la vez: `/productos/2` y «Almojábana: 2200».

**Ejemplo 3 · Si el resolver falla**

Con el código del ejemplo 1, escribe en la barra `localhost:4200/productos/99`, un producto que no existe.

```resultado
<nav><a>Inicio</a> <a>Productos</a></nav>
```

El servidor responde `GET /api/productos/99 -> 404`, la consola muestra un `ERROR` y el router cancela la navegación: la página de detalle nunca aparece. Por eso el resolver sirve cuando los datos casi siempre llegan; si pueden faltar, usa `httpResource` en la página (capítulo 16) y muestra el error.

#### Comprueba que funciona

1. Enciende el servidor de práctica (`node api/servidor.mjs`). Crea `producto-resolver.ts` y cambia `detalle.ts`, `productos.ts`, `app.routes.ts` y `app.config.ts` como en el ejemplo 1. Entra a Productos y toca «Almojábana». Debes ver: «Almojábana: 2200».
2. Cambia el resolver por el del ejemplo 2 (`?espera=800`) y toca otra vez «Almojábana» desde la lista. Debes ver: durante casi un segundo la dirección sigue en `/productos` con la lista; luego aparecen `/productos/2` y «Almojábana: 2200» a la vez.
3. Escribe en la barra `localhost:4200/productos/99`. Debes ver: solo el menú, un `ERROR` en la consola y en la terminal del servidor `GET /api/productos/99 -> 404`.

4. **Rompe y comprueba · 2 min:** en el ejemplo 1 cambia la ruta a `resolve: { item: productoResolver }` y abre `localhost:4200/productos/2`. Debes ver: solo la barra y en la consola `ERROR TypeError: Cannot read properties of undefined (reading 'nombre')`: el nombre del `resolve` debe ser igual al del `input`. Vuelve a `producto`.

**Si no ves eso:** la página de detalle nunca aparece y la terminal del servidor no muestra nada → el servidor está apagado. La terminal de `npm start` dice que falta el input `producto` → `app.config.ts` necesita `withComponentInputBinding()` y la clave de `resolve` debe llamarse `producto`, igual que el input.

### Tema 8: ng g guard y ng g resolver · Básico · 10 min

#### Explicación

`ng g guard <nombre>` crea un guard funcional y su prueba; como hay cuatro tipos, pregunta cuál quieres (o se le dice con `--implements`). `ng g resolver <nombre>` crea un `ResolveFn` y su prueba, sin preguntar. Los archivos se llaman `<nombre>-guard.ts` y `<nombre>-resolver.ts`.

#### Ejemplos

```animacion
a19-ng-g-guard
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ng g guard admin --implements CanMatch` | Crea el guard del tipo pedido, sin preguntar | — |
| `ng g resolver producto` | Crea un `ResolveFn` y su prueba | — |
| Archivo que ya existe | `ng g` no lo sobrescribe | `A merge conflicted on path` |


Más ejemplos, de a un escalón. Haz este tema en un proyecto aparte (`ng new generadores --defaults` y entra a esa carpeta): en tu tienda ya existen `admin-guard.ts`, `cambios-guard.ts` y `producto-resolver.ts`, y `ng g` se detiene con `A merge conflicted on path "/src/app/producto-resolver.ts"` en vez de sobrescribirlos.

**Ejemplo 1 · Un guard sin pregunta, con --implements**

```salida
$ ng g guard admin --implements CanMatch
CREATE src/app/admin-guard.spec.ts (458 bytes)
CREATE src/app/admin-guard.ts (126 bytes)
```

`src/app/admin-guard.ts`

```ts
import { CanMatchFn } from '@angular/router';

// Generado por ng g guard (tipo CanMatch): deja pasar siempre hasta escribir la regla
export const adminGuard: CanMatchFn = (route, segments) => {
  return true;
};
```

Siempre deja pasar: cambia el `return true` por tu condición, como en el tema 6.

**Ejemplo 2 · El guard de salida**

Con `CanDeactivate` trae los cuatro datos que recibe, cada uno en su línea.

```salida
$ ng g guard cambios --implements CanDeactivate
CREATE src/app/cambios-guard.spec.ts (485 bytes)
CREATE src/app/cambios-guard.ts (180 bytes)
```

`src/app/cambios-guard.ts`

```ts
import { CanDeactivateFn } from '@angular/router';

// Generado por ng g guard (tipo CanDeactivate): recibe el componente y los estados de navegación
export const cambiosGuard: CanDeactivateFn<unknown> = (
  component,
  currentRoute,
  currentState,
  nextState,
) => {
  return true;
};
```

Cambia `unknown` por el componente, `CanDeactivateFn<Pedido>`, para que `component.sinGuardar()` se reconozca (tema 5). Los datos que no uses se pueden borrar.

**Ejemplo 3 · Un resolver**

```salida
$ ng g resolver producto
CREATE src/app/producto-resolver.spec.ts (501 bytes)
CREATE src/app/producto-resolver.ts (136 bytes)
```

`src/app/producto-resolver.ts`

```ts
import { ResolveFn } from '@angular/router';

// Generado por ng g resolver: el tipo genérico dice qué dato entregará
export const productoResolver: ResolveFn<boolean> = (route, state) => {
  return true;
};
```

El tipo viene como `ResolveFn<boolean>`: cámbialo por lo que traiga, como `ResolveFn<Producto>` en el tema 7.

#### Comprueba que funciona

1. Ejecuta `ng g guard admin --implements CanMatch`. Debes ver: `CREATE src/app/admin-guard.spec.ts` y `CREATE src/app/admin-guard.ts`, y en el archivo `export const adminGuard: CanMatchFn = (route, segments) => {`.
2. Ejecuta `ng g resolver producto`. Debes ver: `CREATE src/app/producto-resolver.ts` y dentro `ResolveFn<boolean>`.

**Si no ves eso:** el comando responde que el archivo ya existe → lo creaste en los temas 6 o 7: bórralo o usa otro nombre, por ejemplo `ng g guard admin2 --implements CanMatch`. Si `ng g guard` se queda esperando una respuesta, olvidaste `--implements`: elige el tipo con las flechas y Enter.

### Tema 9: El error más común: importar arriba la página perezosa · Básico · 10 min

#### Explicación

Nombrar la página perezosa con un `import` normal arriba del archivo, por ejemplo para usarla en otra ruta con `component`. No hay error ni aviso, pero el código vuelve al paquete inicial y el chunk queda casi vacío: la carga perezosa dejó de servir sin que nadie lo note.

#### Ejemplos

```animacion
a19-lazy-roto
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `import { Productos }` arriba | Mete la página en el paquete inicial | El chunk perezoso queda vacío (65 bytes) |
| `redirectTo` | Segunda dirección sin importar la clase | — |
| Nombre en `.then` | Debe ser igual al de la clase exportada | `TS2551` |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Una segunda dirección que rompe la carga perezosa**

Alguien agregó `/tienda` con `component: Productos` y su `import` arriba. Para comparar tamaños con el tema 3, `productos.ts` vuelve al del tema 1:

`src/app/productos/productos.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-productos',
  template: '<h1>Productos</h1>',
})
// Este componente se cargará solo cuando alguien entre a /productos
export class Productos {}
```

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Inicio } from './inicio/inicio';
import { Productos } from './productos/productos';

export const routes: Routes = [
  { path: '', component: Inicio },
  { path: 'productos', loadComponent: () => import('./productos/productos').then(m => m.Productos) },
  { path: 'tienda', component: Productos }, // Error a propósito: usar Productos también de forma inmediata lo mete en el archivo principal y anula la carga diferida
];
```

```salida
$ ng build
Initial chunk files | Names         |  Raw size | Estimated transfer size
chunk-Q753D437.js   | -             | 112.10 kB |                33.95 kB
main-LGWP4SC7.js    | main          |  95.48 kB |                24.10 kB
styles-5INURTSO.css | styles        |   0 bytes |                 0 bytes

                    | Initial total | 207.58 kB |                58.05 kB

Lazy chunk files    | Names         |  Raw size | Estimated transfer size
chunk-PNNWWNBU.js   | productos     |  65 bytes |                65 bytes
```

Compila sin avisos y la página funciona, pero `productos` bajó de 303 a 65 bytes: está vacío. El código de la página volvió al paquete inicial.

**Ejemplo 2 · El arreglo: redirectTo**

La página perezosa solo se nombra dentro de `import()`. Para la segunda dirección, una redirección.

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Inicio } from './inicio/inicio';

export const routes: Routes = [
  { path: '', component: Inicio },
  { path: 'productos', loadComponent: () => import('./productos/productos').then(m => m.Productos) },
  { path: 'tienda', redirectTo: 'productos' }, // Corregido: /tienda redirige y Productos sigue en su propio archivo
];
```

```salida
$ ng build
Initial chunk files | Names         |  Raw size | Estimated transfer size
chunk-XOGDBNMN.js   | -             | 111.88 kB |                33.84 kB
main-USFV3NLX.js    | main          |  95.48 kB |                24.12 kB
styles-5INURTSO.css | styles        |   0 bytes |                 0 bytes

                    | Initial total | 207.36 kB |                57.96 kB

Lazy chunk files    | Names         |  Raw size | Estimated transfer size
chunk-M2U3VATI.js   | productos     | 303 bytes |               303 bytes
```

`productos` volvió a pesar 303 bytes. Después de cada cambio de rutas, corre `ng build` y mira esa tabla.

**Ejemplo 3 · El otro error: el nombre mal escrito en .then**

Aquí `ng build` sí avisa. En `app.routes.ts` del tema 1 se escribió `m.Producto`, sin la s.

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Inicio } from './inicio/inicio';

export const routes: Routes = [
  { path: '', component: Inicio },
  { path: 'productos', loadComponent: () => import('./productos/productos').then(m => m.Producto) }, // loadComponent con import(): el código de Productos va en un archivo aparte que se descarga al entrar
];
```

```salida
$ ng build
✘ [ERROR] TS2551: Property 'Producto' does not exist on type 'typeof import("src/app/productos/productos")'. Did you mean 'Productos'? [plugin angular-compiler]
    src/app/app.routes.ts:6:88:
      6 │ ...ent: () => import('./productos/productos').then(m => m.Producto) },
```

El nombre dentro de `.then(m => m.…)` debe ser igual al de la clase exportada.

#### Comprueba que funciona

1. Con las páginas del tema 1, cambia `app.routes.ts` por el del ejemplo 1 y ejecuta `ng build`. Debes ver: en `Lazy chunk files` la fila `productos` con `65 bytes`, sin ningún aviso.
2. Cambia `app.routes.ts` por el del ejemplo 2 (con `redirectTo`) y ejecuta `ng build`. Debes ver: la fila `productos` vuelve a `303 bytes`.
3. Escribe `m.Producto` (sin la s) dentro del `.then` y ejecuta `ng build`. Debes ver: `✘ [ERROR] TS2551: Property 'Producto' does not exist on type…` con `Did you mean 'Productos'?`. Vuelve a poner la s.

**Si no ves eso:** los tamaños de tu tabla no son 65 y 303 → tu `productos.ts` no es exactamente el del tema 1; lo que importa es que en el paso 1 la fila quede casi vacía y en el paso 2 vuelva a crecer. Sin `ng build`, `npm start` no muestra esta tabla: hay que ejecutar `ng build`.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng19-loadcomponent
pregunta: ¿Qué propiedad de una ruta descarga el código del componente solo cuando se entra a ella?
texto: loadComponent
pista: Reemplaza a component y usa import() con paréntesis.
paso: component: X carga el componente desde el inicio.
paso: loadComponent con import() lo descarga al visitar la ruta.
```

```practica
id: ng19-beneficio
pregunta: ¿Cuál es el beneficio principal del lazy loading?
opciones:
- Mejora el SEO
- [x] La primera carga de la app es más liviana y abre antes
- Evita escribir rutas
- Protege rutas privadas
pista: No se descarga de entrada el código de páginas que quizá no se visiten.
paso: Sin lazy loading, al abrir se descarga todo el código.
paso: Con lazy loading, cada página llega cuando se visita: el arranque pesa menos.
```

```practica
id: ng19-guard
pregunta: ¿Qué tipo tiene un guard funcional que decide si se puede ENTRAR a una ruta?
texto: CanActivateFn
pista: "Can activate": puede activarse la ruta.
paso: Un guard de entrada responde si se permite activar la ruta.
paso: Su tipo funcional es CanActivateFn.
```
