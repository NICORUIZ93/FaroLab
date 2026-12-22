# Módulo 26: Gestión de estado global

**Objetivo:** compartir datos entre componentes lejanos (como el carrito de la panadería) con un servicio con signals, con NgRx Store y Effects, y con NgRx SignalStore, y saber cuándo vale la pena cada uno.

**Vienes de:** [Módulo 25: Despliegue y CI/CD](/curso/angular/25).

**Sigues con:** [Módulo 27: Arquitectura por features](/curso/angular/27).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

En cada ejemplo está el código completo: escríbelo en tu aplicación (carpeta `src/app`, capítulo 0) y guarda; tu página debe verse igual. Si `app.config.ts` no aparece, queda como lo creó `ng new`.

## Aprende construyendo

### Tema 1: El problema del estado compartido · Básico · 10 min

#### Explicación

El **estado** son los datos que la aplicación recuerda mientras está abierta: qué hay en el carrito, quién inició sesión. Es **estado compartido** cuando varios componentes necesitan el mismo dato, como el encabezado (que cuenta los productos) y el catálogo (que los agrega). Si cada uno guarda su propio signal, son dos carritos distintos y nunca coinciden.

#### Ejemplos

```animacion
a26-problema
```

![Captura real (ejemplo 1 del tema 1), después de tocar «Pan de bono» dos veces: la página muestra «Panadería La Espiga · Carrito: 0 productos · Pan de bono · En el catálogo: 2»](./figures/m26-tema1-ej1.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Dos componentes con su propia copia | Los números no coinciden | — |
| Subir el estado al padre | Funciona entre hijos directos | Con varios niveles, pasar datos se vuelve engorroso |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Dos carritos que no se hablan**

Encabezado y Catálogo, cada uno con su propio signal `carrito`.

`src/app/encabezado.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-encabezado',
  template: `<p>Carrito: {{ carrito().length }} productos</p>`,
})
export class Encabezado {
  // Problema a propósito: este carrito es solo del encabezado; el catálogo tiene otro distinto
  carrito = signal<string[]>([]);
}
```

`src/app/catalogo.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-catalogo',
  template: `
    <button (click)="agregar('Pan de bono')">Pan de bono</button>
    <p>En el catálogo: {{ carrito().length }}</p>
  `,
})
export class Catalogo {
  // Otra copia del carrito: agregar aquí no cambia el encabezado
  carrito = signal<string[]>([]);

  agregar(nombre: string) {
    this.carrito.update(lista => [...lista, nombre]);
  }
}
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { Catalogo } from './catalogo';
import { Encabezado } from './encabezado';

@Component({
  selector: 'app-root',
  // Dos hermanos que deberían mostrar el mismo carrito
  imports: [Encabezado, Catalogo],
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<app-encabezado />
<!-- Cada componente muestra su propio número y no coinciden -->
<app-catalogo />
```

Después de tocar «Pan de bono» dos veces:

```resultado
<h1>Panadería La Espiga</h1>
<p>Carrito: 0 productos</p>
<button>Pan de bono</button>
<p>En el catálogo: 2</p>
```

El catálogo cuenta 2 y el encabezado sigue en 0: cada componente tiene su propia caja.

**Ejemplo 2 · Subir el carrito al padre**

El carrito pasa a `App`, que se lo da al encabezado con un `input()` y escucha al catálogo con un `output()`.

`src/app/encabezado.ts`

```ts
import { Component, input } from '@angular/core';

@Component({
  selector: 'app-encabezado',
  template: `<p>Carrito: {{ cantidad() }} productos</p>`,
})
export class Encabezado {
  // Primer arreglo: el encabezado ya no guarda el carrito, lo recibe del padre
  cantidad = input.required<number>();
}
```

`src/app/catalogo.ts`

```ts
import { Component, output } from '@angular/core';

@Component({
  selector: 'app-catalogo',
  template: `<button (click)="agregar.emit('Pan de bono')">Pan de bono</button>`,
})
export class Catalogo {
  // El catálogo solo avisa qué se quiere agregar
  agregar = output<string>();
}
```

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { Catalogo } from './catalogo';
import { Encabezado } from './encabezado';

@Component({
  selector: 'app-root',
  imports: [Encabezado, Catalogo],
  templateUrl: './app.html',
})
export class App {
  // El estado sube al padre común; con muchos niveles esto se vuelve engorroso
  carrito = signal<string[]>([]);

  agregarAlCarrito(nombre: string) {
    this.carrito.update(lista => [...lista, nombre]);
  }
}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<!-- El padre reparte el dato hacia abajo… -->
<app-encabezado [cantidad]="carrito().length" />
<!-- …y recibe los avisos hacia arriba -->
<app-catalogo (agregar)="agregarAlCarrito($event)" />
```

Después de tocar «Pan de bono» dos veces:

```resultado
<h1>Panadería La Espiga</h1>
<p>Carrito: 2 productos</p>
<button>Pan de bono</button>
```

Funciona porque los dos son hijos directos de `App`. Si el catálogo estuviera tres niveles más abajo, cada componente intermedio tendría que recibir y pasar el dato sin usarlo. Por eso el estado compartido se saca a un lugar aparte: un store.

#### Comprueba que funciona

1. Guarda los cuatro archivos del ejemplo 1, abre `localhost:4200` y toca «Pan de bono» dos veces. Debes ver: «Carrito: 0 productos» arriba y «En el catálogo: 2» abajo: dos carritos que no coinciden.
2. Guarda los archivos del ejemplo 2 y toca «Pan de bono» dos veces. Debes ver: «Carrito: 2 productos».

**Si no ves eso:** la página muestra solo el título → falta `Encabezado` o `Catalogo` en el `imports` de `app.ts`. En el paso 2 el encabezado sigue en 0 → en `app.html` falta `(agregar)="agregarAlCarrito($event)"` o el nombre del evento no coincide con el `output()` del catálogo.

### Tema 2: Un servicio con signals como store · Básico · 15 min

#### Explicación

Un **store** (almacén) es un solo lugar donde vive el estado compartido. La forma más simple en Angular es un servicio con `providedIn: 'root'`, que existe una sola vez, con un `signal` privado y métodos para cambiarlo. Los componentes lo piden con `inject()` y todos leen el mismo dato. No necesitas ninguna librería.

#### Ejemplos

```animacion
a26-servicio
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Servicio con `providedIn: 'root'` | Un solo carrito para toda la app, sin librerías | Cada componente tendría el suyo |
| `signal` privado + `computed` | Solo el servicio escribe; cantidad y total se calculan solos | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El carrito con cantidad y total**

Un servicio con la lista de productos, y dos `computed`: cuántos hay y cuánto suman.

`src/app/producto.ts`

```ts
// Forma del producto compartida por el servicio y los componentes
export interface Producto {
  id: number;
  nombre: string;
  precio: number;
}
```

`src/app/carrito.service.ts`

```ts
import { Injectable, computed, signal } from '@angular/core';
import { Producto } from './producto';

// Un solo servicio para toda la app: todos ven el mismo carrito
@Injectable({ providedIn: 'root' })
export class CarritoService {
  // private: solo el servicio puede cambiar la lista
  private readonly items = signal<Producto[]>([]);
  // Valores derivados que se recalculan solos
  readonly cantidad = computed(() => this.items().length);
  readonly total = computed(() => this.items().reduce((suma, p) => suma + p.precio, 0));

  agregar(producto: Producto) {
    this.items.update(lista => [...lista, producto]);
  }
}
```

`src/app/encabezado.ts`

```ts
import { Component, inject } from '@angular/core';
import { CarritoService } from './carrito.service';

@Component({
  selector: 'app-encabezado',
  template: `<p>Carrito: {{ carrito.cantidad() }} productos · Total: {{ carrito.total() }}</p>`,
})
export class Encabezado {
  // El encabezado lee del servicio; no necesita inputs
  carrito = inject(CarritoService);
}
```

`src/app/catalogo.ts`

```ts
import { Component, inject } from '@angular/core';
import { CarritoService } from './carrito.service';
import { Producto } from './producto';

@Component({
  selector: 'app-catalogo',
  template: `
    <button (click)="carrito.agregar(pan)">Pan de bono</button>
    <button (click)="carrito.agregar(mantecada)">Mantecada</button>
  `,
})
export class Catalogo {
  // El catálogo escribe en el mismo servicio que lee el encabezado
  carrito = inject(CarritoService);
  pan: Producto = { id: 1, nombre: 'Pan de bono', precio: 2500 };
  mantecada: Producto = { id: 3, nombre: 'Mantecada', precio: 3000 };
}
```

`app.ts` y `app.html` vuelven a los del ejemplo 1 del tema 1 (sin `[cantidad]` ni `(agregar)`, porque este encabezado y este catálogo ya no los usan):

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { Catalogo } from './catalogo';
import { Encabezado } from './encabezado';

@Component({
  selector: 'app-root',
  // Dos hermanos que deberían mostrar el mismo carrito
  imports: [Encabezado, Catalogo],
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<app-encabezado />
<!-- Cada componente muestra su propio número y no coinciden -->
<app-catalogo />
```

Después de tocar «Pan de bono» y «Mantecada»:

```resultado
<h1>Panadería La Espiga</h1>
<p>Carrito: 2 productos · Total: 5500</p>
<button>Pan de bono</button>
<button>Mantecada</button>
```

`items` es `private`: solo el servicio la cambia. Afuera se leen `cantidad()` y `total()`, y los dos componentes ven el mismo carrito.

**Ejemplo 2 · Un método para vaciar**

Se agrega `vaciar()` al servicio y un botón en el catálogo. Los demás archivos quedan igual que en el ejemplo 1.

`src/app/carrito.service.ts`

```ts
import { Injectable, computed, signal } from '@angular/core';
import { Producto } from './producto';

@Injectable({ providedIn: 'root' })
export class CarritoService {
  private readonly items = signal<Producto[]>([]);
  readonly cantidad = computed(() => this.items().length);
  readonly total = computed(() => this.items().reduce((suma, p) => suma + p.precio, 0));

  agregar(producto: Producto) {
    this.items.update(lista => [...lista, producto]);
  }

  // Cada cambio de estado tiene un método con nombre de negocio
  vaciar() {
    this.items.set([]);
  }
}
```

`src/app/catalogo.ts`

```ts
import { Component, inject } from '@angular/core';
import { CarritoService } from './carrito.service';
import { Producto } from './producto';

@Component({
  selector: 'app-catalogo',
  template: `
    <button (click)="carrito.agregar(pan)">Pan de bono</button>
    <button (click)="carrito.agregar(mantecada)">Mantecada</button>
    <button (click)="carrito.vaciar()">Vaciar</button>
  `,
})
export class Catalogo {
  // Mismo servicio; el botón nuevo usa vaciar()
  carrito = inject(CarritoService);
  pan: Producto = { id: 1, nombre: 'Pan de bono', precio: 2500 };
  mantecada: Producto = { id: 3, nombre: 'Mantecada', precio: 3000 };
}
```

Después de «Pan de bono» y «Mantecada» el encabezado decía «Carrito: 2 productos · Total: 5500». Al tocar «Vaciar»:

```resultado
<h1>Panadería La Espiga</h1>
<p>Carrito: 0 productos · Total: 0</p>
<button>Pan de bono</button>
<button>Mantecada</button>
<button>Vaciar</button>
```

`set([])` reemplaza la lista por una vacía, y los dos `computed` se recalculan solos.

#### Comprueba que funciona

1. Guarda `producto.ts`, `carrito.service.ts`, `encabezado.ts` y `catalogo.ts` del ejemplo 1 y toca «Pan de bono» y «Mantecada». Debes ver: «Carrito: 2 productos · Total: 5500».
2. Guarda los archivos del ejemplo 2 y toca «Vaciar». Debes ver: «Carrito: 0 productos · Total: 0».

**Si no ves eso:** el encabezado no cambia → `app.html` sigue siendo el del ejemplo 2 del tema 1 (con `[cantidad]`); usa el del ejemplo 1, que solo tiene `<app-encabezado />` y `<app-catalogo />`. Sale `Total: 0` con productos → revisa que el `reduce` sume `p.precio` y empiece en `0`.

### Tema 3: NgRx Store: createAction y props · Intermedio · 15 min

#### Explicación

**NgRx Store** es una librería que organiza el estado con reglas fijas (se instala con `npm install @ngrx/store`). Nada cambia el estado directamente: los componentes envían **acciones** (actions), avisos de algo que pasó. `createAction` crea una acción con un nombre único, por convención `[De dónde] Qué pasó`. Si el aviso lleva datos, `props<{ … }>()` dice cuáles. Una acción, al llamarla, es solo un objeto.

#### Ejemplos

```animacion
a26-acciones
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `createAction('[De dónde] Qué pasó')` | Aviso con nombre único | — |
| `props<{ … }>()` | Los datos que lleva el aviso | La acción no podría decir qué producto |
| La acción es solo un objeto | Se puede mirar con `| json` | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Una acción sin datos**

Crear la acción y mostrar en la página el objeto que produce, con el pipe `json`.

`src/app/carrito/carrito.actions.ts`

```ts
import { createAction } from '@ngrx/store';

// Una acción describe algo que pasó; el texto entre corchetes dice de dónde viene
export const vaciarCarrito = createAction('[Carrito] Vaciar');
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { vaciarCarrito } from './carrito/carrito.actions';

@Component({
  selector: 'app-root',
  imports: [JsonPipe],
  templateUrl: './app.html',
})
export class App {
  // Llamar a la acción crea un objeto simple con su type
  accion = vaciarCarrito();
}
```

`src/app/app.html`

```html
<pre>{{ accion | json }}</pre>
```

```resultado
<pre>{
  "type": "[Carrito] Vaciar"
}</pre>
```

`vaciarCarrito()` devuelve un objeto con un solo campo: `type`, el nombre de la acción.

**Ejemplo 2 · Una acción con datos**

Se agrega `agregarProducto`, que lleva el producto. `producto.ts` es el del tema 2 y `app.html` queda igual que en el ejemplo 1.

`src/app/carrito/carrito.actions.ts`

```ts
import { createAction, props } from '@ngrx/store';
import { Producto } from '../producto';

export const agregarProducto = createAction(
  '[Catálogo] Agregar producto',
  // props declara qué datos lleva la acción
  props<{ producto: Producto }>(),
);
// Acción sin datos: solo su nombre
export const vaciarCarrito = createAction('[Carrito] Vaciar');
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { agregarProducto } from './carrito/carrito.actions';

@Component({
  selector: 'app-root',
  imports: [JsonPipe],
  templateUrl: './app.html',
})
export class App {
  // El objeto lleva type y el producto: es lo que viaja al store
  accion = agregarProducto({ producto: { id: 1, nombre: 'Pan de bono', precio: 2500 } });
}
```

```resultado
<pre>{
  "producto": {
    "id": 1,
    "nombre": "Pan de bono",
    "precio": 2500
  },
  "type": "[Catálogo] Agregar producto"
}</pre>
```

`props` hizo que la acción pida un `producto` y lo guarde junto al `type`.

#### Comprueba que funciona

1. Instala con `npm install @ngrx/store`, guarda los archivos del ejemplo 1 y abre la página. Debes ver: `"type": "[Carrito] Vaciar"` dentro de llaves.
2. Guarda los del ejemplo 2. Debes ver: el objeto con `"producto"` (con `"id": 1`, `"nombre": "Pan de bono"`, `"precio": 2500`) y, al final, `"type": "[Catálogo] Agregar producto"`.

**Si no ves eso:** el build dice que no encuentra `@ngrx/store` → no se instaló; corre `npm install @ngrx/store` y reinicia `ng serve`. Sale `[object Object]` → a `app.html` le falta `| json`. El build marca un error con el pipe `json` → a `app.ts` le falta `JsonPipe` en `imports`.

### Tema 4: NgRx Store: createReducer y on · Intermedio · 15 min

#### Explicación

Un **reducer** es una función que recibe el estado actual y una acción, y devuelve el estado nuevo. `createReducer` recibe el estado inicial y una lista de `on(acción, función)`: una respuesta por cada acción. La regla de oro: el reducer nunca modifica el estado que recibe; devuelve una copia con el cambio.

#### Ejemplos

```animacion
a26-reducer
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `createReducer(estadoInicial, on(…))` | La única función que calcula el estado nuevo | Cualquiera cambiaría el estado a su manera |
| `({ ...state, items: [...] })` | Siempre una copia, nunca mutar | El error del tema 9 |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Llamar el reducer a mano**

Para ver que es una función como cualquier otra, `App` la llama y muestra el estado de antes y el de después. `carrito.actions.ts` es el del tema 3, ejemplo 2.

`src/app/carrito/carrito.reducer.ts`

```ts
import { createReducer, on } from '@ngrx/store';
import { Producto } from '../producto';
import { agregarProducto, vaciarCarrito } from './carrito.actions';

// Forma del estado que maneja este reducer
export interface CarritoState {
  items: Producto[];
}

export const estadoInicial: CarritoState = { items: [] };

// El reducer recibe el estado y una acción y devuelve el estado nuevo
export const carritoReducer = createReducer(
  estadoInicial,
  // Devuelve un objeto nuevo con la lista nueva; nunca modifica el anterior
  on(agregarProducto, (state, { producto }) => ({ ...state, items: [...state.items, producto] })),
  on(vaciarCarrito, (state) => ({ ...state, items: [] })),
);
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { agregarProducto } from './carrito/carrito.actions';
import { carritoReducer, estadoInicial } from './carrito/carrito.reducer';

@Component({
  selector: 'app-root',
  imports: [JsonPipe],
  templateUrl: './app.html',
})
export class App {
  antes = estadoInicial;
  // Se llama al reducer como función pura para ver qué devuelve
  despues = carritoReducer(estadoInicial, agregarProducto({ producto: { id: 1, nombre: 'Pan de bono', precio: 2500 } }));
}
```

`src/app/app.html`

```html
<p>Antes:</p>
<pre>{{ antes | json }}</pre>
<p>Después:</p>
<!-- El estado inicial no cambió: el reducer creó uno nuevo -->
<pre>{{ despues | json }}</pre>
```

```resultado
<p>Antes:</p>
<pre>{
  "items": []
}</pre>
<p>Después:</p>
<pre>{
  "items": [
    {
      "id": 1,
      "nombre": "Pan de bono",
      "precio": 2500
    }
  ]
}</pre>
```

«Antes» sigue vacío: `...state` copió el estado viejo y `[...state.items, producto]` armó una lista nueva con el pan. El viejo no se tocó.

**Ejemplo 2 · La respuesta a vaciarCarrito**

Se aplica `vaciarCarrito` al estado que ya tiene el pan. El reducer queda igual.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { agregarProducto, vaciarCarrito } from './carrito/carrito.actions';
import { carritoReducer, estadoInicial } from './carrito/carrito.reducer';

@Component({
  selector: 'app-root',
  imports: [JsonPipe],
  templateUrl: './app.html',
})
export class App {
  antes = estadoInicial;
  despues = carritoReducer(estadoInicial, agregarProducto({ producto: { id: 1, nombre: 'Pan de bono', precio: 2500 } }));
  // Cada acción produce otro estado a partir del anterior
  vacio = carritoReducer(this.despues, vaciarCarrito());
}
```

`src/app/app.html`

```html
<p>Antes:</p>
<pre>{{ antes | json }}</pre>
<p>Después:</p>
<pre>{{ despues | json }}</pre>
<p>Después de vaciar:</p>
<!-- Tres estados distintos; ninguno modificó al anterior -->
<pre>{{ vacio | json }}</pre>
```

```resultado
<p>Antes:</p>
<pre>{
  "items": []
}</pre>
<p>Después:</p>
<pre>{
  "items": [
    {
      "id": 1,
      "nombre": "Pan de bono",
      "precio": 2500
    }
  ]
}</pre>
<p>Después de vaciar:</p>
<pre>{
  "items": []
}</pre>
```

Cada acción tiene su `on`: `vaciarCarrito` devuelve una copia con la lista vacía, y «Después» sigue teniendo su pan.

#### Comprueba que funciona

1. Guarda `carrito.reducer.ts` y los archivos del ejemplo 1. Debes ver: bajo «Antes:», `"items": []`, y bajo «Después:», la lista con `"nombre": "Pan de bono"`.
2. Guarda los del ejemplo 2. Debes ver: un tercer bloque, «Después de vaciar:», con `"items": []`, mientras «Después:» sigue con su pan.

**Si no ves eso:** «Antes:» también muestra el pan → el reducer usa `push` en lugar de `[...state.items, producto]` (es el error del tema 9). El build dice que `vaciarCarrito` no existe → `carrito.actions.ts` es el del ejemplo 1 del tema 3; usa el del ejemplo 2, que exporta las dos acciones.

### Tema 5: provideStore, createSelector y selectSignal · Intermedio · 20 min

#### Explicación

`provideStore({ carrito: carritoReducer })`, en `app.config.ts`, crea el store y le asigna a cada parte del estado su reducer. Un **selector** es una función que saca un dato del estado: `createFeatureSelector` toma una parte y `createSelector` calcula algo con ella, como la cantidad. En el componente, `store.selectSignal(selector)` lo entrega como signal y `store.dispatch(acción)` envía una acción.

#### Ejemplos

```animacion
a26-store
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `provideStore({ carrito: carritoReducer })` | Registra el store | `NG0201: No provider found for Store` |
| `createFeatureSelector` / `createSelector` | Sacan y calculan datos del estado | Cada componente repetiría la cuenta |
| `store.selectSignal(…)` | El dato como signal | `select` devuelve Observable (forma vieja) |
| `store.dispatch(acción)` | El componente solo avisa | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El carrito con NgRx Store**

Encabezado y Catálogo, ahora con el store. `producto.ts`, `carrito.actions.ts` y `carrito.reducer.ts` son los de los temas 3 y 4. `app.ts` y `app.html` vuelven a los del tema 1, ejemplo 1 (la app de depuración del tema 4 ya no sirve, porque su `app.ts` importa `vaciarCarrito`):

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { Catalogo } from './catalogo';
import { Encabezado } from './encabezado';

@Component({
  selector: 'app-root',
  // Dos hermanos que deberían mostrar el mismo carrito
  imports: [Encabezado, Catalogo],
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<app-encabezado />
<!-- Cada componente muestra su propio número y no coinciden -->
<app-catalogo />
```

`src/app/carrito/carrito.selectors.ts`

```ts
import { createFeatureSelector, createSelector } from '@ngrx/store';
import { CarritoState } from './carrito.reducer';

// Selector de la porción «carrito» del store
export const selectCarrito = createFeatureSelector<CarritoState>('carrito');
// createSelector deriva datos y los recuerda mientras el estado no cambie
export const selectCantidad = createSelector(selectCarrito, (s) => s.items.length);
export const selectTotal = createSelector(selectCarrito, (s) =>
  s.items.reduce((suma, p) => suma + p.precio, 0),
);
```

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideStore } from '@ngrx/store';
import { carritoReducer } from './carrito/carrito.reducer';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // provideStore registra el reducer bajo la clave carrito
    provideStore({ carrito: carritoReducer }),
  ],
};
```

`src/app/encabezado.ts`

```ts
import { Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { selectCantidad, selectTotal } from './carrito/carrito.selectors';

@Component({
  selector: 'app-encabezado',
  template: `<p>Carrito: {{ cantidad() }} productos · Total: {{ total() }}</p>`,
})
export class Encabezado {
  private store = inject(Store);
  // selectSignal entrega el resultado del selector como signal
  cantidad = this.store.selectSignal(selectCantidad);
  total = this.store.selectSignal(selectTotal);
}
```

`src/app/catalogo.ts`

```ts
import { Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { agregarProducto } from './carrito/carrito.actions';
import { Producto } from './producto';

@Component({
  selector: 'app-catalogo',
  template: `
    <button (click)="agregar(pan)">Pan de bono</button>
    <button (click)="agregar(mantecada)">Mantecada</button>
  `,
})
export class Catalogo {
  private store = inject(Store);
  pan: Producto = { id: 1, nombre: 'Pan de bono', precio: 2500 };
  mantecada: Producto = { id: 3, nombre: 'Mantecada', precio: 3000 };

  agregar(producto: Producto) {
    // dispatch envía la acción; el reducer calcula el estado nuevo
    this.store.dispatch(agregarProducto({ producto }));
  }
}
```

Después de tocar «Pan de bono» y «Mantecada»:

```resultado
<h1>Panadería La Espiga</h1>
<p>Carrito: 2 productos · Total: 5500</p>
<button>Pan de bono</button>
<button>Mantecada</button>
```

El catálogo no sabe quién muestra el carrito: solo avisa con `dispatch`. El reducer arma el estado nuevo y los selectores le entregan al encabezado la cantidad y el total. `store.select(selector)` también existe, pero devuelve un Observable; en proyectos nuevos usa `selectSignal`.

**Ejemplo 2 · Si olvidas provideStore**

El mismo código, sin la línea de `provideStore` en `app.config.ts`.

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
  // Error a propósito: sin provideStore no existe un Store que inyectar (NG0201)
  ],
};
```

```salida
Consola del navegador (F12), con ng serve:
ERROR ɵNotFound: NG0201: No provider found for `_Store`. Source: Environment Injector. Find more at https://v22.angular.dev/errors/NG0201
```

```resultado
<h1>Panadería La Espiga</h1>
```

El encabezado pidió el `Store` y nadie lo había registrado: la página se queda en el título. Vuelve a poner la línea.

#### Comprueba que funciona

1. Guarda `carrito.selectors.ts`, `app.config.ts`, `encabezado.ts` y `catalogo.ts` del ejemplo 1, y toca «Pan de bono» y «Mantecada». Debes ver: «Carrito: 2 productos · Total: 5500».
2. Quita la línea `provideStore(...)` de `app.config.ts` como en el ejemplo 2, guarda y abre F12. Debes ver: `` ERROR ɵNotFound: NG0201: No provider found for `_Store`. `` y la página solo con «Panadería La Espiga».
3. Vuelve a poner la línea, guarda y toca «Pan de bono» y «Mantecada». Debes ver: otra vez «Carrito: 2 productos · Total: 5500».

4. **Rompe y comprueba · 2 min:** en `app.config.ts` del ejemplo 1 escribe `provideStore({ carritos: carritoReducer })` (con s), guarda y abre la consola (F12). Debes ver: el aviso `The feature name "carrito" does not exist in the state`, el error `Cannot read properties of undefined (reading 'items')` y la línea «Carrito: …» desaparece. La clave de `provideStore` debe ser la misma que lee `createFeatureSelector('carrito')`. Vuelve a `carrito`.

**Si no ves eso:** el encabezado se queda en 0 → el nombre en `provideStore({ carrito: … })` no es el mismo de `createFeatureSelector<CarritoState>('carrito')`; deben coincidir letra por letra. No ves el error del paso 2 → la consola tiene un filtro; borra el texto del filtro y recarga.

### Tema 6: NgRx Effects: createEffect y provideEffects · Avanzado · 25 min

#### Explicación

Un reducer debe responder al instante; no puede esperar a un servidor. Para eso están los **efectos** (effects): funciones que escuchan acciones y hacen trabajo que tarda, como una petición HTTP. `createEffect` crea uno; `ofType` elige qué acción escuchar; la respuesta se convierte en otra acción. `provideEffects` los activa. Se instala aparte: `npm install @ngrx/effects`.

#### Ejemplos

```animacion
a26-effects
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `createEffect` | Escucha acciones y hace el trabajo que tarda (HTTP) | El reducer no puede esperar a un servidor |
| `ofType(cargarProductos)` | Elige qué acción escuchar | — |
| `catchError` → acción de error | El fallo también es una acción | La página no sabría que falló |
| `provideEffects(…)` | Activa los efectos | El effect existe pero nadie lo corre |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Traer los productos del servidor**

`public/productos.json` hace de servidor. Tres acciones: pedir, llegó y falló. `producto.ts`, `encabezado.ts`, `app.ts` y `app.html` quedan como en el tema 5.

`public/productos.json`

```json
[
  { "id": 1, "nombre": "Pan de bono", "precio": 2500 },
  { "id": 2, "nombre": "Almojábana", "precio": 2200 },
  { "id": 3, "nombre": "Mantecada", "precio": 3000 }
]
```

`src/app/carrito/carrito.actions.ts`

```ts
import { createAction, props } from '@ngrx/store';
import { Producto } from '../producto';

export const agregarProducto = createAction(
  '[Catálogo] Agregar producto',
  props<{ producto: Producto }>(),
);
// Acción que pide cargar: la escucha el effect
export const cargarProductos = createAction('[Catálogo] Cargar productos');
// Acción con el resultado: la escucha el reducer
export const productosCargados = createAction(
  '[API Productos] Productos cargados',
  props<{ productos: Producto[] }>(),
);
// Acción para el caso de fallo
export const errorAlCargar = createAction('[API Productos] Error al cargar');
```

`src/app/carrito/carrito.reducer.ts`

```ts
import { createReducer, on } from '@ngrx/store';
import { Producto } from '../producto';
import { agregarProducto, productosCargados } from './carrito.actions';

export interface CarritoState {
  items: Producto[];
  productos: Producto[];
}

export const estadoInicial: CarritoState = { items: [], productos: [] };

export const carritoReducer = createReducer(
  estadoInicial,
  on(agregarProducto, (state, { producto }) => ({ ...state, items: [...state.items, producto] })),
  // El reducer guarda los productos que trajo el effect
  on(productosCargados, (state, { productos }) => ({ ...state, productos })),
);
```

`src/app/carrito/carrito.selectors.ts`

```ts
import { createFeatureSelector, createSelector } from '@ngrx/store';
import { CarritoState } from './carrito.reducer';

export const selectCarrito = createFeatureSelector<CarritoState>('carrito');
export const selectCantidad = createSelector(selectCarrito, (s) => s.items.length);
export const selectTotal = createSelector(selectCarrito, (s) =>
  s.items.reduce((suma, p) => suma + p.precio, 0),
);
// Selector de la lista de productos
export const selectProductos = createSelector(selectCarrito, (s) => s.productos);
```

`src/app/carrito/carrito.effects.ts`

```ts
import { inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, map, of } from 'rxjs';
import { Producto } from '../producto';
import { cargarProductos, errorAlCargar, productosCargados } from './carrito.actions';

// Un effect escucha acciones y hace trabajo con efectos externos, como HTTP
export const cargarProductos$ = createEffect(
  (actions$ = inject(Actions), http = inject(HttpClient)) =>
    actions$.pipe(
      // ofType filtra solo la acción cargarProductos
      ofType(cargarProductos),
      // exhaustMap ignora pedidos nuevos mientras uno esté en curso
      exhaustMap(() =>
        http.get<Producto[]>('/productos.json').pipe(
          // El resultado se convierte en otra acción
          map((productos) => productosCargados({ productos })),
          // Si falla, despacha errorAlCargar en vez de romper el flujo
          catchError(() => of(errorAlCargar())),
        ),
      ),
    ),
  // functional: true indica que es un effect escrito como función
  { functional: true },
);
```

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideStore } from '@ngrx/store';
import { provideEffects } from '@ngrx/effects';
import { carritoReducer } from './carrito/carrito.reducer';
import * as carritoEffects from './carrito/carrito.effects';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(),
    provideStore({ carrito: carritoReducer }),
    // provideEffects registra los effects para que empiecen a escuchar
    provideEffects(carritoEffects),
  ],
};
```

`src/app/catalogo.ts`

```ts
import { Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { agregarProducto, cargarProductos } from './carrito/carrito.actions';
import { selectProductos } from './carrito/carrito.selectors';
import { Producto } from './producto';

@Component({
  selector: 'app-catalogo',
  template: `
    @for (p of productos(); track p.id) {
      <button (click)="agregar(p)">{{ p.nombre }}</button>
    }
  `,
})
export class Catalogo {
  private store = inject(Store);
  productos = this.store.selectSignal(selectProductos);

  constructor() {
    // El componente solo pide cargar; el effect hace la petición
    this.store.dispatch(cargarProductos());
  }

  agregar(producto: Producto) {
    this.store.dispatch(agregarProducto({ producto }));
  }
}
```

Al abrir aparecen los tres botones. Después de tocar «Almojábana» y «Mantecada»:

```resultado
<h1>Panadería La Espiga</h1>
<p>Carrito: 2 productos · Total: 5200</p>
<button>Pan de bono</button>
<button>Almojábana</button>
<button>Mantecada</button>
```

El catálogo envía `cargarProductos`; el efecto la escucha, pide el archivo y responde con `productosCargados`, que el reducer guarda. `exhaustMap` ignora pedidos nuevos mientras el primero no termine.

**Ejemplo 2 · Cuando el servidor falla**

La dirección cambia a una que no existe, y el estado guarda un mensaje de error. Cambian cuatro archivos; los demás quedan igual que en el ejemplo 1.

`src/app/carrito/carrito.effects.ts`

```ts
import { inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, map, of } from 'rxjs';
import { Producto } from '../producto';
import { cargarProductos, errorAlCargar, productosCargados } from './carrito.actions';

export const cargarProductos$ = createEffect(
  (actions$ = inject(Actions), http = inject(HttpClient)) =>
    actions$.pipe(
      ofType(cargarProductos),
      exhaustMap(() =>
        // Dirección que no existe a propósito: la petición falla y llega errorAlCargar
        http.get<Producto[]>('/productos-viejos.json').pipe(
          map((productos) => productosCargados({ productos })),
          catchError(() => of(errorAlCargar())),
        ),
      ),
    ),
  { functional: true },
);
```

`src/app/carrito/carrito.reducer.ts`

```ts
import { createReducer, on } from '@ngrx/store';
import { Producto } from '../producto';
import { agregarProducto, errorAlCargar, productosCargados } from './carrito.actions';

export interface CarritoState {
  items: Producto[];
  productos: Producto[];
  error: string;
}

export const estadoInicial: CarritoState = { items: [], productos: [], error: '' };

export const carritoReducer = createReducer(
  estadoInicial,
  on(agregarProducto, (state, { producto }) => ({ ...state, items: [...state.items, producto] })),
  on(productosCargados, (state, { productos }) => ({ ...state, productos })),
  // El reducer guarda un mensaje legible para la plantilla
  on(errorAlCargar, (state) => ({ ...state, error: 'No se pudieron cargar los productos.' })),
);
```

`src/app/carrito/carrito.selectors.ts`

```ts
import { createFeatureSelector, createSelector } from '@ngrx/store';
import { CarritoState } from './carrito.reducer';

export const selectCarrito = createFeatureSelector<CarritoState>('carrito');
export const selectCantidad = createSelector(selectCarrito, (s) => s.items.length);
export const selectTotal = createSelector(selectCarrito, (s) =>
  s.items.reduce((suma, p) => suma + p.precio, 0),
);
export const selectProductos = createSelector(selectCarrito, (s) => s.productos);
// Selector del mensaje de error
export const selectError = createSelector(selectCarrito, (s) => s.error);
```

`src/app/catalogo.ts`

```ts
import { Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { agregarProducto, cargarProductos } from './carrito/carrito.actions';
import { selectError, selectProductos } from './carrito/carrito.selectors';
import { Producto } from './producto';

@Component({
  selector: 'app-catalogo',
  template: `
    @if (error()) {
      <p>{{ error() }}</p>
    }
    @for (p of productos(); track p.id) {
      <button (click)="agregar(p)">{{ p.nombre }}</button>
    }
  `,
})
export class Catalogo {
  private store = inject(Store);
  productos = this.store.selectSignal(selectProductos);
  // La plantilla muestra el error cuando existe
  error = this.store.selectSignal(selectError);

  constructor() {
    this.store.dispatch(cargarProductos());
  }

  agregar(producto: Producto) {
    this.store.dispatch(agregarProducto({ producto }));
  }
}
```

```resultado
<h1>Panadería La Espiga</h1>
<p>Carrito: 0 productos · Total: 0</p>
<p>No se pudieron cargar los productos.</p>
```

`catchError` convirtió la falla en la acción `errorAlCargar`. Sin `catchError`, el primer error apaga el efecto y ya no vuelve a escuchar.

#### Comprueba que funciona

1. Instala con `npm install @ngrx/effects`, guarda `public/productos.json` y los archivos del ejemplo 1, y abre la página. Debes ver: tres botones, «Pan de bono», «Almojábana» y «Mantecada».
2. Toca «Almojábana» y «Mantecada». Debes ver: «Carrito: 2 productos · Total: 5200».
3. Guarda los cuatro archivos del ejemplo 2. Debes ver: «Carrito: 0 productos · Total: 0» y «No se pudieron cargar los productos.», sin botones.

**Si no ves eso:** no aparece ningún botón en el paso 1 → `productos.json` no está en la carpeta `public` (al lado de `src`) o falta `provideEffects(carritoEffects)` en `app.config.ts`. La página se queda en el título con `NG0201` en la consola → falta `provideHttpClient()`.

### Tema 7: NgRx SignalStore · Intermedio · 20 min

#### Explicación

**SignalStore** (paquete `@ngrx/signals`) es la opción moderna y más corta de NgRx: un servicio armado por piezas. `withState` pone el estado y lo convierte en signals, `withComputed` agrega valores calculados, `withMethods` agrega funciones, y dentro de ellas `patchState` cambia solo los campos que le indiques. No hay acciones ni reducers aparte.

#### Ejemplos

```animacion
a26-signal-store
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `signalStore` | Store con signals y menos código que Store clásico | — |
| `withState` / `withComputed` / `withMethods` | Estado, derivados y métodos en un solo lugar | — |
| `patchState` | Cambia el estado con una copia | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Estado y un método**

El carrito con `withState` y `withMethods`. `producto.ts`, `app.ts` y `app.html` quedan como en el tema 2.

`src/app/carrito.store.ts`

```ts
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { Producto } from './producto';

// SignalStore: un store hecho de signals, con menos archivos que NgRx Store
export const CarritoStore = signalStore(
  { providedIn: 'root' },
  // withState define el estado inicial
  withState({ items: [] as Producto[] }),
  withMethods((store) => ({
    agregar(producto: Producto) {
      // patchState actualiza parte del estado de forma inmutable
      patchState(store, (state) => ({ items: [...state.items, producto] }));
    },
  })),
);
```

`src/app/encabezado.ts`

```ts
import { Component, inject } from '@angular/core';
import { CarritoStore } from './carrito.store';

@Component({
  selector: 'app-encabezado',
  template: `<p>Carrito: {{ carrito.items().length }} productos</p>`,
})
export class Encabezado {
  // Se inyecta como un servicio; items() es un signal
  carrito = inject(CarritoStore);
}
```

`src/app/catalogo.ts`

```ts
import { Component, inject } from '@angular/core';
import { CarritoStore } from './carrito.store';
import { Producto } from './producto';

@Component({
  selector: 'app-catalogo',
  template: `
    <button (click)="carrito.agregar(pan)">Pan de bono</button>
    <button (click)="carrito.agregar(mantecada)">Mantecada</button>
  `,
})
export class Catalogo {
  // Los métodos del store se llaman directamente, sin acciones
  carrito = inject(CarritoStore);
  pan: Producto = { id: 1, nombre: 'Pan de bono', precio: 2500 };
  mantecada: Producto = { id: 3, nombre: 'Mantecada', precio: 3000 };
}
```

Después de tocar «Pan de bono» y «Mantecada»:

```resultado
<h1>Panadería La Espiga</h1>
<p>Carrito: 2 productos</p>
<button>Pan de bono</button>
<button>Mantecada</button>
```

`withState` convirtió `items` en un signal: se lee con `carrito.items()`. Desde afuera no se puede escribir `carrito.items.set(…)`; el estado solo cambia con los métodos.

**Ejemplo 2 · Valores calculados y vaciar**

Se agregan `withComputed` (cantidad y total) y el método `vaciar()`.

`src/app/carrito.store.ts`

```ts
import { computed } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { Producto } from './producto';

export const CarritoStore = signalStore(
  { providedIn: 'root' },
  withState({ items: [] as Producto[] }),
  // withComputed agrega valores derivados
  withComputed(({ items }) => ({
    cantidad: computed(() => items().length),
    total: computed(() => items().reduce((suma, p) => suma + p.precio, 0)),
  })),
  withMethods((store) => ({
    agregar(producto: Producto) {
      patchState(store, (state) => ({ items: [...state.items, producto] }));
    },
    vaciar() {
      // patchState también acepta un objeto parcial
      patchState(store, { items: [] });
    },
  })),
);
```

`src/app/encabezado.ts`

```ts
import { Component, inject } from '@angular/core';
import { CarritoStore } from './carrito.store';

@Component({
  selector: 'app-encabezado',
  template: `<p>Carrito: {{ carrito.cantidad() }} productos · Total: {{ carrito.total() }}</p>`,
})
export class Encabezado {
  // Lee los valores derivados igual que signals
  carrito = inject(CarritoStore);
}
```

`src/app/catalogo.ts`

```ts
import { Component, inject } from '@angular/core';
import { CarritoStore } from './carrito.store';
import { Producto } from './producto';

@Component({
  selector: 'app-catalogo',
  template: `
    <button (click)="carrito.agregar(pan)">Pan de bono</button>
    <button (click)="carrito.agregar(mantecada)">Mantecada</button>
    <button (click)="carrito.vaciar()">Vaciar</button>
  `,
})
export class Catalogo {
  // Mismo store; el botón nuevo usa vaciar()
  carrito = inject(CarritoStore);
  pan: Producto = { id: 1, nombre: 'Pan de bono', precio: 2500 };
  mantecada: Producto = { id: 3, nombre: 'Mantecada', precio: 3000 };
}
```

Después de tocar «Pan de bono» y «Mantecada»:

```resultado
<h1>Panadería La Espiga</h1>
<p>Carrito: 2 productos · Total: 5500</p>
<button>Pan de bono</button>
<button>Mantecada</button>
<button>Vaciar</button>
```

Es lo mismo que el servicio del tema 2, escrito por piezas. `patchState(store, { items: [] })` cambia solo `items`.

#### Comprueba que funciona

1. Instala con `npm install @ngrx/signals`, guarda los archivos del ejemplo 1 y toca «Pan de bono» y «Mantecada». Debes ver: «Carrito: 2 productos».
2. Guarda los del ejemplo 2 y toca los mismos dos botones. Debes ver: «Carrito: 2 productos · Total: 5500». Toca «Vaciar»: debe volver a «Carrito: 0 productos · Total: 0».

**Si no ves eso:** el build dice que no encuentra `@ngrx/signals` → no se instaló; instálalo y reinicia `ng serve`. El build dice que `computed` no existe → falta `import { computed } from '@angular/core';` en `carrito.store.ts`.

### Tema 8: Cuándo se justifica NgRx · Intermedio · 10 min

#### Explicación

Cada opción resuelve el mismo problema con más estructura y más peso. Un servicio con signals basta para la mayoría de aplicaciones pequeñas y medianas. SignalStore suma orden casi sin peso. NgRx Store con Effects sirve cuando muchas personas trabajan en una aplicación grande y necesitan reglas fijas y un registro de cada acción; a cambio, más archivos y más kilobytes.

#### Ejemplos

```animacion
a26-cuando-ngrx
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Servicio con signals | Suficiente para la mayoría de apps | — |
| NgRx | Vale cuando hay mucho estado, muchos equipos o trazas | Ceremonia extra sin necesidad |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Pesar las cuatro versiones del carrito**

Las cuatro versiones de este capítulo, construidas con el mismo `app.config.ts` sin router, para que solo cambie la forma de guardar el estado:

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';

export const appConfig: ApplicationConfig = {
  providers: [
    // Config mínima, igual para las cuatro versiones que se comparan
    provideBrowserGlobalErrorListeners(),
  ],
};
```

(más `provideStore`, y `provideHttpClient` con `provideEffects`, en las versiones que los usan).

Servicio con signals (tema 2, ejemplo 1):

```salida
$ ng build
                    | Initial total | 103.04 kB |                30.85 kB
```

SignalStore (tema 7, ejemplo 2):

```salida
$ ng build
                    | Initial total | 105.54 kB |                31.65 kB
```

NgRx Store con acciones, reducer y selectores (tema 5, ejemplo 1):

```salida
$ ng build
                    | Initial total | 126.86 kB |                37.71 kB
```

NgRx Store con Effects y HttpClient (tema 6, ejemplo 1):

```salida
$ ng build
                    | Initial total | 164.99 kB |                48.09 kB
```

SignalStore cuesta 2,50 kB más que el servicio; NgRx Store, 23,82 kB. Para la panadería (un carrito, una persona programando) basta el servicio; si el carrito crece (cupones, envío), SignalStore. NgRx Store se justifica en un equipo grande que ya lo usa.

#### Comprueba que funciona

1. Construye el servicio del tema 2 (ejemplo 1) con `ng build`. Debes ver: una línea `Initial total` cerca de `103.04 kB`.
2. Construye el SignalStore del tema 7 (ejemplo 2). Debes ver: `Initial total` cerca de `105.54 kB`, apenas un poco más.
3. Construye el NgRx Store del tema 5 (ejemplo 1). Debes ver: `Initial total` cerca de `126.86 kB`: el más pesado de los tres.

**Si no ves eso:** los números son mucho más grandes → dejaste `provideRouter` u otros proveedores en `app.config.ts`; usa el `app.config.ts` de este tema. Todos pesan lo mismo → construiste sin guardar los archivos de la versión siguiente.

### Tema 9: El error más común: mutar el estado · Intermedio · 10 min

#### Explicación

**Mutar** es cambiar un objeto que ya existe, como con `push`. En un reducer está prohibido, porque NgRx compara el estado viejo con el nuevo para saber si algo cambió. En modo desarrollo, NgRx congela el estado y el `push` lanza un error en la consola. En producción no hay error: la pantalla simplemente no se actualiza.

#### Ejemplos

```animacion
a26-mutar
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `push` en un reducer | Muta el estado congelado | `Cannot add property 0, object is not extensible` |
| En producción | No hay error: la pantalla no se actualiza | Falla en silencio |
| Copia con `...` | La forma correcta del tema 4 | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El push en modo desarrollo**

El carrito del tema 5, ejemplo 1, con este reducer. Se abre con `ng serve`. Como los temas 6 a 8 cambiaron varios archivos, vuelve primero al estado del tema 5. Borra `src/app/carrito/carrito.effects.ts` (era del tema 6 y usa acciones que ya no van a existir), y guarda `carrito.actions.ts` del tema 4 y `carrito.selectors.ts`, `app.config.ts` y `catalogo.ts` del tema 5:

`src/app/carrito/carrito.actions.ts`

```ts
import { createAction, props } from '@ngrx/store';
import { Producto } from '../producto';

export const agregarProducto = createAction(
  '[Catálogo] Agregar producto',
  // props declara qué datos lleva la acción
  props<{ producto: Producto }>(),
);
// Acción sin datos: solo su nombre
export const vaciarCarrito = createAction('[Carrito] Vaciar');
```

`src/app/carrito/carrito.selectors.ts`

```ts
import { createFeatureSelector, createSelector } from '@ngrx/store';
import { CarritoState } from './carrito.reducer';

// Selector de la porción «carrito» del store
export const selectCarrito = createFeatureSelector<CarritoState>('carrito');
// createSelector deriva datos y los recuerda mientras el estado no cambie
export const selectCantidad = createSelector(selectCarrito, (s) => s.items.length);
export const selectTotal = createSelector(selectCarrito, (s) =>
  s.items.reduce((suma, p) => suma + p.precio, 0),
);
```

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideStore } from '@ngrx/store';
import { carritoReducer } from './carrito/carrito.reducer';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // provideStore registra el reducer bajo la clave carrito
    provideStore({ carrito: carritoReducer }),
  ],
};
```

`src/app/catalogo.ts`

```ts
import { Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { agregarProducto } from './carrito/carrito.actions';
import { Producto } from './producto';

@Component({
  selector: 'app-catalogo',
  template: `
    <button (click)="agregar(pan)">Pan de bono</button>
    <button (click)="agregar(mantecada)">Mantecada</button>
  `,
})
export class Catalogo {
  private store = inject(Store);
  pan: Producto = { id: 1, nombre: 'Pan de bono', precio: 2500 };
  mantecada: Producto = { id: 3, nombre: 'Mantecada', precio: 3000 };

  agregar(producto: Producto) {
    // dispatch envía la acción; el reducer calcula el estado nuevo
    this.store.dispatch(agregarProducto({ producto }));
  }
}
```

`src/app/carrito/carrito.reducer.ts`

```ts
import { createReducer, on } from '@ngrx/store';
import { Producto } from '../producto';
import { agregarProducto, vaciarCarrito } from './carrito.actions';

export interface CarritoState {
  items: Producto[];
}

export const estadoInicial: CarritoState = { items: [] };

export const carritoReducer = createReducer(
  estadoInicial,
  on(agregarProducto, (state, { producto }) => {
    // Error a propósito: push modifica el estado; NgRx lo congela en desarrollo y lanza un error
    state.items.push(producto);
    // Devolver el mismo objeto tampoco avisaría de un cambio
    return state;
  }),
  on(vaciarCarrito, (state) => ({ ...state, items: [] })),
);
```

Al tocar «Pan de bono»:

```salida
Consola del navegador (F12), con ng serve:
ERROR TypeError: Cannot add property 0, object is not extensible
```

```resultado
<h1>Panadería La Espiga</h1>
<p>Carrito: 0 productos · Total: 0</p>
<button>Pan de bono</button>
<button>Mantecada</button>
```

Dice: «no se puede agregar el elemento 0, el objeto no se puede ampliar». NgRx congeló la lista para que te des cuenta del `push`.

**Ejemplo 2 · El mismo push en producción**

El mismo código, construido con `ng build` y servida la carpeta `browser`. Al tocar «Pan de bono»:

```resultado
<h1>Panadería La Espiga</h1>
<p>Carrito: 0 productos · Total: 0</p>
<button>Pan de bono</button>
<button>Mantecada</button>
```

Ningún error en la consola, y el carrito sigue en 0: falla en silencio. El arreglo es el reducer del tema 4: `({ ...state, items: [...state.items, producto] })`, siempre una copia.

#### Comprueba que funciona

1. Con el carrito del tema 5 (ejemplo 1), cambia el reducer por el del ejemplo 1 (con `push`), abre `ng serve` y toca «Pan de bono». Debes ver: en la consola (F12), `ERROR TypeError: Cannot add property 0, object is not extensible`, y la página sigue en «Carrito: 0 productos · Total: 0».
2. Construye con `ng build`, sirve la carpeta `browser` y toca «Pan de bono». Debes ver: «Carrito: 0 productos · Total: 0» y ningún error en la consola.
3. Devuelve el reducer del tema 4 (`({ ...state, items: [...state.items, producto] })`) y toca «Pan de bono» y «Mantecada». Debes ver: «Carrito: 2 productos · Total: 5500».

**Si no ves eso:** en el paso 1 no sale el error → estás viendo la versión construida para producción, no `ng serve`; abre `localhost:4200`. En el paso 3 sigue en 0 → no guardaste el reducer o quedó el `return state` del ejemplo.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng26-store-simple
pregunta: ¿Cuál es la forma MÁS simple de un store compartido en Angular, sin instalar nada?
opciones:
- Una variable global en window
- [x] Un servicio providedIn: 'root' con un signal privado y métodos
- NgRx Store siempre
- localStorage
pista: Ya lo viste en el capítulo de servicios.
paso: Un servicio en la raíz existe una sola vez (singleton).
paso: Con un signal privado y métodos ya es un store, sin librerías.
```

```practica
id: ng26-ngrx-action
pregunta: En NgRx, ¿cómo cambia el estado un componente?
opciones:
- Modificando el store directamente
- [x] Despachando una acción (un aviso de que algo pasó)
- Con new sobre el reducer
- Mutando el signal del store
pista: Nada toca el estado directo; todo pasa por avisos.
paso: El componente no escribe en el estado.
paso: Despacha una acción y el reducer produce el nuevo estado.
```

```practica
id: ng26-mutar
pregunta: ¿Cuál es el error más común al manejar estado (en un store de signals o en NgRx)?
opciones:
- Usar demasiados componentes
- [x] Mutar el estado en lugar de crear un valor nuevo
- Tener un solo store
- Usar computed()
pista: Recuerda la regla de inmutabilidad de los signals.
paso: Mutar el objeto no cambia su referencia y Angular no detecta el cambio.
paso: Hay que crear un valor nuevo (por ejemplo con spread), no mutar el anterior.
```
