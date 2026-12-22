# Módulo 15: Servicios y estado compartido

**Objetivo:** crear servicios con `@Service()` (y reconocer `@Injectable({ providedIn: 'root' })`), guardar en ellos el estado que comparten varios componentes con signals que solo el servicio puede cambiar, y hacer que ese estado sobreviva a recargar la página.

**Vienes de:** [Módulo 14: Inyección de dependencias moderna](/curso/angular/14).

**Sigues con:** [Módulo 16: HttpClient y httpResource](/curso/angular/16).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

Cada ejemplo trae el código completo de cada archivo: cópialo en tu aplicación (carpeta `src/app`, capítulo 0), guarda y tu página debe verse como el resultado. Los componentes de este capítulo tienen la plantilla dentro del mismo archivo, en `template`.

## Aprende construyendo

### Tema 1: @Service() y ng generate service · Básico · 15 min

#### Explicación

Un **servicio** es una clase que guarda datos y funciones que varios componentes necesitan, como el carrito de la tienda. `ng generate service` (corto: `ng g s`) lo crea. En Angular 22 la clase sale con el decorador **@Service()**, que es nuevo: la registra sola en el inyector raíz, así que toda la aplicación recibe la misma copia con `inject()` (capítulo 14).

#### Ejemplos

```animacion
a15-service
```

![Captura real (ejemplo 2 del tema 1), después de tocar «Agregar pan de bono» dos veces: la página muestra «Agregar pan de bono · En el carrito: 2»](./figures/m15-tema1-ej2.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ng g s carrito` | Crea el archivo del servicio con su decorador | Habría que escribirlo a mano |
| `@Service()` | Una sola copia del servicio para toda la app | Cada componente no podría compartir el carrito |
| `inject(Carrito)` | El componente pide esa copia compartida | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Generar el servicio**

En la terminal, dentro de la carpeta del proyecto:

```salida
$ ng g s carrito
CREATE src/app/carrito.spec.ts (325 bytes)
CREATE src/app/carrito.ts (78 bytes)
```

`src/app/carrito.ts`, tal como lo deja `ng g s`:

```ts
import { Service } from '@angular/core';

// ng g s crea el servicio vacío; la lógica del estado se agrega a mano
@Service()
export class Carrito {}
```

`carrito.spec.ts` es el archivo de pruebas. Con `ng g s servicios/carrito` el servicio queda dentro de la carpeta `src/app/servicios`; agrega `--dry-run` al final para ver qué crearía sin crear nada.

**Ejemplo 2 · Un carrito que se usa desde un componente**

El servicio guarda la lista en un signal, y un componente `Catalogo` la usa.

`src/app/carrito.ts`

```ts
import { Service, signal } from '@angular/core';

@Service()
export class Carrito {
  // El estado del carrito vive en el servicio, no en un componente
  items = signal<string[]>([]);

  // Cualquier componente que inyecte Carrito puede agregar
  agregar(nombre: string) {
    this.items.update(lista => [...lista, nombre]);
  }
}
```

`src/app/catalogo.ts`

```ts
import { Component, inject } from '@angular/core';
import { Carrito } from './carrito';

@Component({
  selector: 'app-catalogo',
  template: `
    <button (click)="carrito.agregar('Pan de bono')">Agregar pan de bono</button>
    <p>En el carrito: {{ carrito.items().length }}</p>
  `,
})
export class Catalogo {
  carrito = inject(Carrito); // La misma instancia del carrito para toda la app: el estado sobrevive aunque este componente desaparezca
}
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { Catalogo } from './catalogo';

@Component({
  selector: 'app-root',
  // App solo dibuja el catálogo; no maneja el carrito
  imports: [Catalogo],
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<app-catalogo />
```

Después de tocar «Agregar pan de bono» dos veces:

```resultado
<button>Agregar pan de bono</button>
<p>En el carrito: 2</p>
```

`Catalogo` pide el carrito con `inject(Carrito)`. Cualquier otro componente que lo pida recibe la misma lista.

#### Comprueba que funciona

1. En la terminal, dentro de la carpeta del proyecto, ejecuta `ng g s carrito`. Debes ver: `CREATE src/app/carrito.spec.ts` y `CREATE src/app/carrito.ts`, y en `carrito.ts` la línea `@Service()`.
2. Cambia `carrito.ts`, crea `catalogo.ts` y cambia `app.ts` y `app.html` como en el ejemplo 2. Con `npm start` encendido, abre `http://localhost:4200` y toca «Agregar pan de bono» dos veces. Debes ver: «En el carrito: 2».

**Si no ves eso:** `ng g s` responde que el archivo ya existe → ya lo habías creado: abre el `carrito.ts` que tienes. Los archivos quedaron en otra carpeta → ejecutaste el comando fuera del proyecto; muévete con `cd` a la carpeta que tiene `angular.json` y repite.

### Tema 2: @Injectable({ providedIn: 'root' }) · Básico · 10 min

#### Explicación

Antes de Angular 22, `ng g s` creaba los servicios con `@Injectable({ providedIn: 'root' })`, y así están en casi todos los proyectos que existen. `providedIn: 'root'` también registra el servicio en la raíz con una sola copia: para quien lo usa con `inject()` no hay diferencia. En código nuevo usa `@Service()`; cuando veas la forma vieja, ya sabes qué hace.

#### Ejemplos

```animacion
a15-injectable
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `@Injectable({ providedIn: 'root' })` | Forma clásica de registrar un servicio en la raíz | — |
| `providedIn: 'root'` | Dice dónde vive la copia única | `NG0201: No provider found` |
| `@Service()` | Forma de Angular 22 que hace lo mismo con menos texto | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un servicio a la forma de antes**

Un servicio `Favoritos` con `@Injectable({ providedIn: 'root' })` y un componente `Menu` que lo usa.

`src/app/favoritos.ts`

```ts
import { Injectable, signal } from '@angular/core';

// Forma clásica, aún válida: @Injectable con providedIn 'root'
@Injectable({ providedIn: 'root' })
export class Favoritos {
  lista = signal<string[]>([]);

  marcar(nombre: string) {
    this.lista.update(lista => [...lista, nombre]);
  }
}
```

`src/app/menu.ts`

```ts
import { Component, inject } from '@angular/core';
import { Favoritos } from './favoritos';

@Component({
  selector: 'app-menu',
  template: `
    <button (click)="favoritos.marcar('Mantecada')">Me gusta la mantecada</button>
    <p>Favoritos: {{ favoritos.lista().join(', ') }}</p>
  `,
})
export class Menu {
  // Se inyecta igual, sin importar cuál de los dos decoradores tenga el servicio
  favoritos = inject(Favoritos);
}
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { Menu } from './menu';

@Component({
  selector: 'app-root',
  // Nada cambia en App al cambiar el decorador del servicio
  imports: [Menu],
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<app-menu />
```

Después de tocar «Me gusta la mantecada»:

```resultado
<button>Me gusta la mantecada</button>
<p>Favoritos: Mantecada</p>
```

El componente lo pide con `inject(Favoritos)`, como cualquier servicio.

**Ejemplo 2 · Cambiarlo a @Service() sin romper nada**

Cambian dos líneas de `favoritos.ts`: el `import` y el decorador.

`src/app/favoritos.ts`

```ts
import { Service, signal } from '@angular/core';

// Equivalente moderno en Angular 22: @Service()
@Service()
export class Favoritos {
  lista = signal<string[]>([]);

  marcar(nombre: string) {
    this.lista.update(lista => [...lista, nombre]);
  }
}
```

Los demás archivos quedan igual que en el ejemplo 1.

Después de tocar «Me gusta la mantecada»:

```resultado
<button>Me gusta la mantecada</button>
<p>Favoritos: Mantecada</p>
```

`Menu` no cambió ni una letra y funciona igual.

#### Comprueba que funciona

1. Crea `favoritos.ts` y `menu.ts` del ejemplo 1, cambia `app.ts` y `app.html`, guarda y toca «Me gusta la mantecada». Debes ver: «Favoritos: Mantecada».
2. Cambia en `favoritos.ts` solo el `import` y el decorador por `@Service()` (ejemplo 2), guarda y toca el botón otra vez. Debes ver: «Favoritos: Mantecada», sin haber tocado `menu.ts`.

3. **Rompe y comprueba · 2 min:** en el ejemplo 1 deja solo `@Injectable()` (sin `{ providedIn: 'root' }`), guarda y abre la consola (F12). Debes ver: la página en blanco y `` NG0201: No provider found for `_Favoritos`. `` Sin `providedIn` nadie registró el servicio. Vuelve a ponerlo.

**Si no ves eso:** la terminal marca que no encuentra `Injectable` o `Service` → el `import` de la primera línea no coincide con el decorador que usas: deben ser el mismo nombre. El texto sale vacío → falta `.join(', ')` o los paréntesis en `favoritos.lista()`.

### Tema 3: Estado privado con asReadonly() · Intermedio · 20 min

#### Explicación

El **estado** es lo que la aplicación recuerda mientras se usa: el carrito, el cliente. Si cualquier componente puede cambiarlo, cuando algo sale mal nadie sabe quién fue. La regla: el signal va **privado** (`private`, solo se usa dentro de la clase) y los componentes reciben una copia de solo lectura con `asReadonly()`. Para cambiarlo, le piden al servicio.

#### Ejemplos

```animacion
a15-asreadonly
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `private readonly _items` | Solo el servicio puede cambiar la lista | Cualquier componente la cambiaría sin control |
| `asReadonly()` | Copia que se lee pero no tiene `set` ni `update` | — |
| `interface Item` | Describe la forma de cada producto | TypeScript no avisaría de campos mal escritos |


Más ejemplos, de a un escalón:

**Ejemplo 1 · La lista privada y su copia de solo lectura**

Ahora cada producto del carrito tiene nombre y precio (`Item`), y la lista va privada.

`src/app/carrito.ts`

```ts
import { Service, signal } from '@angular/core';

// Interfaz exportada: los componentes también la usan para armar cada item
export interface Item {
  nombre: string;
  precio: number;
}

@Service()
export class Carrito {
  // Escritura privada: solo el servicio cambia la lista (_ marca lo interno)
  private readonly _items = signal<Item[]>([]);
  // Lectura pública de solo lectura para las plantillas
  readonly items = this._items.asReadonly();

  // El único camino para modificar el estado es este método
  agregar(item: Item) {
    this._items.update(lista => [...lista, item]);
  }
}
```

`src/app/catalogo.ts`

```ts
import { Component, inject } from '@angular/core';
import { Carrito } from './carrito';

@Component({
  selector: 'app-catalogo',
  template: `
    <button (click)="carrito.agregar({ nombre: 'Pan de bono', precio: 2500 })">Agregar pan de bono</button>
    <p>En el carrito: {{ carrito.items().length }}</p>
  `,
})
export class Catalogo {
  carrito = inject(Carrito); // El catálogo solo llama métodos públicos del carrito
}
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { Catalogo } from './catalogo';

@Component({
  selector: 'app-root',
  // App solo dibuja el catálogo; no maneja el carrito
  imports: [Catalogo],
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<app-catalogo />
```

Después de tocar «Agregar pan de bono» dos veces:

```resultado
<button>Agregar pan de bono</button>
<p>En el carrito: 2</p>
```

`_items` solo se cambia dentro del servicio. Afuera se lee `items()`, que muestra lo mismo pero no tiene `set` ni `update`. `interface Item` describe la forma de cada producto.

**Ejemplo 2 · Otro dato del estado: el cliente**

El mismo patrón para el nombre del cliente.

`src/app/carrito.ts`

```ts
import { Service, signal } from '@angular/core';

export interface Item {
  nombre: string;
  precio: number;
}

@Service()
export class Carrito {
  private readonly _items = signal<Item[]>([]);
  readonly items = this._items.asReadonly();

  // Cada dato del estado sigue el mismo patrón: privado escribible, público de solo lectura
  private readonly _cliente = signal('');
  readonly cliente = this._cliente.asReadonly();

  agregar(item: Item) {
    this._items.update(lista => [...lista, item]);
  }

  // Método con nombre de negocio en lugar de exponer set
  identificar(nombre: string) {
    this._cliente.set(nombre);
  }
}
```

`src/app/catalogo.ts`

```ts
import { Component, inject } from '@angular/core';
import { Carrito } from './carrito';

@Component({
  selector: 'app-catalogo',
  template: `
    <button (click)="carrito.identificar('Ana')">Soy Ana</button>
    <p>Cliente: {{ carrito.cliente() }}</p>
    <button (click)="carrito.agregar({ nombre: 'Pan de bono', precio: 2500 })">Agregar pan de bono</button>
    <p>En el carrito: {{ carrito.items().length }}</p>
  `,
})
export class Catalogo {
  carrito = inject(Carrito); // Ambos datos vienen del mismo servicio compartido
}
```

Después de tocar «Soy Ana»:

```resultado
<button>Soy Ana</button>
<p>Cliente: Ana</p>
<button>Agregar pan de bono</button>
<p>En el carrito: 0</p>
```

El componente no escribe en `cliente`: le pide al servicio con `identificar('Ana')`.

#### Comprueba que funciona

1. Cambia `carrito.ts` y `catalogo.ts` por los del ejemplo 1, guarda y toca «Agregar pan de bono» dos veces. Debes ver: «En el carrito: 2».
2. Cambia los dos archivos por los del ejemplo 2 y toca «Soy Ana». Debes ver: «Cliente: Ana» y «En el carrito: 0».
3. Para comprobar que `items` es de solo lectura, provoca el error del tema 7: escribe `carrito.items.set([])` en un botón y ejecuta `ng build`. Debes ver: `TS2339: Property 'set' does not exist on type 'Signal<Item[]>'`. Borra ese botón.

**Si no ves eso:** la terminal dice que `_items` es privado → en la plantilla escribiste `carrito._items()`: afuera se lee `carrito.items()`, sin guion bajo. El botón no hace nada → el objeto del `(click)` necesita `nombre` y `precio`, con esos nombres exactos.

### Tema 4: computed() en el servicio · Básico · 15 min

#### Explicación

Lo que se calcula a partir del estado (la cantidad de productos, el total) no se guarda aparte: se declara con `computed()` dentro del servicio. Así la cuenta vive en un solo lugar, todos los componentes leen el mismo resultado y nunca queda desactualizado.

#### Ejemplos

```animacion
a15-computed
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `computed()` en el servicio | Calcula cantidad y total a partir de la lista | Cada componente repetiría la cuenta |
| `reduce` | Suma los precios de todos los productos | — |
| `{{ carrito.total() }}` | Lee el valor calculado | Sin paréntesis sale el computed entero |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Cantidad y total**

El servicio calcula la cantidad y el total. Un componente nuevo, `Resumen`, los muestra.

`src/app/carrito.ts`

```ts
import { Service, computed, signal } from '@angular/core';

export interface Item {
  nombre: string;
  precio: number;
}

@Service()
export class Carrito {
  private readonly _items = signal<Item[]>([]);
  readonly items = this._items.asReadonly();
  // Valores derivados en el servicio: todos los componentes ven la misma cuenta
  readonly cantidad = computed(() => this._items().length);
  // reduce suma el precio de cada item empezando en 0
  readonly total = computed(() => this._items().reduce((suma, item) => suma + item.precio, 0));

  agregar(item: Item) {
    this._items.update(lista => [...lista, item]);
  }
}
```

`src/app/catalogo.ts`

```ts
import { Component, inject } from '@angular/core';
import { Carrito } from './carrito';

@Component({
  selector: 'app-catalogo',
  template: `
    <button (click)="carrito.agregar({ nombre: 'Pan de bono', precio: 2500 })">Agregar pan de bono</button>
  `,
})
export class Catalogo {
  carrito = inject(Carrito); // El catálogo agrega; no necesita saber el total
}
```

`src/app/resumen.ts`

```ts
import { Component, inject } from '@angular/core';
import { Carrito } from './carrito';

@Component({
  selector: 'app-resumen',
  template: `
    <p>Cantidad: {{ carrito.cantidad() }}</p>
    <p>Total: {{ carrito.total() }}</p>
  `,
})
export class Resumen {
  // Otro componente lee el mismo estado: se actualiza solo cuando el catálogo agrega
  carrito = inject(Carrito);
}
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { Catalogo } from './catalogo';
import { Resumen } from './resumen';

@Component({
  selector: 'app-root',
  // Dos componentes hermanos comparten estado a través del servicio, sin inputs ni outputs
  imports: [Catalogo, Resumen],
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<app-catalogo />
<app-resumen />
```

Después de tocar «Agregar pan de bono» dos veces:

```resultado
<button>Agregar pan de bono</button>
<p>Cantidad: 2</p>
<p>Total: 5000</p>
```

`reduce` recorre la lista y va sumando los precios, empezando en 0. Lo agrega `Catalogo` y lo muestra `Resumen`: los dos comparten el mismo carrito.

**Ejemplo 2 · Saber si el carrito está vacío**

Un `computed` más, y un aviso en `Resumen`.

`src/app/carrito.ts`

```ts
import { Service, computed, signal } from '@angular/core';

export interface Item {
  nombre: string;
  precio: number;
}

@Service()
export class Carrito {
  private readonly _items = signal<Item[]>([]);
  readonly items = this._items.asReadonly();
  readonly cantidad = computed(() => this._items().length);
  readonly total = computed(() => this._items().reduce((suma, item) => suma + item.precio, 0));
  // computed también para preguntas de sí o no
  readonly vacio = computed(() => this._items().length === 0);

  agregar(item: Item) {
    this._items.update(lista => [...lista, item]);
  }
}
```

`src/app/resumen.ts`

```ts
import { Component, inject } from '@angular/core';
import { Carrito } from './carrito';

@Component({
  selector: 'app-resumen',
  template: `
    @if (carrito.vacio()) {
      <p>Tu carrito está vacío</p>
    }
    <p>Cantidad: {{ carrito.cantidad() }}</p>
    <p>Total: {{ carrito.total() }}</p>
  `,
})
export class Resumen {
  // La plantilla solo pregunta vacio(); la regla vive en el servicio
  carrito = inject(Carrito);
}
```

Los demás archivos quedan igual que en el ejemplo 1.

Al abrir:

```resultado
<button>Agregar pan de bono</button>
<p>Tu carrito está vacío</p>
<p>Cantidad: 0</p>
<p>Total: 0</p>
```

Después de tocar «Agregar pan de bono»:

```resultado
<button>Agregar pan de bono</button>
<p>Cantidad: 1</p>
<p>Total: 2500</p>
```

`vacio()` pasó de `true` a `false` cuando cambió la lista, y el aviso se fue solo.

#### Comprueba que funciona

1. Cambia `carrito.ts` y `catalogo.ts`, crea `resumen.ts` y cambia `app.ts` y `app.html` (ejemplo 1). Toca «Agregar pan de bono» dos veces. Debes ver: «Cantidad: 2» y «Total: 5000».
2. Cambia `carrito.ts` y `resumen.ts` por los del ejemplo 2 (la página se recarga). Debes ver al abrir: «Tu carrito está vacío», «Cantidad: 0» y «Total: 0».
3. Toca «Agregar pan de bono». Debes ver: el aviso desaparece y quedan «Cantidad: 1» y «Total: 2500».

4. **Rompe y comprueba · 2 min:** en el ejemplo 1 escribe `{{ carrito.total }}` en `resumen.ts`, guarda y toca «Agregar pan de bono». Debes ver: el aviso `NG8109: total is a function and should be invoked` en la terminal y en la página «Total: [Computed (total): 0]». Vuelve a `{{ carrito.total() }}`.

**Si no ves eso:** el resumen no aparece → falta `Resumen` en `imports` de `app.ts` o `<app-resumen />` en `app.html`. El total sale 0 con productos → el `reduce` necesita el `0` del final, y los productos deben traer `precio`.

### Tema 5: Métodos que cambian el estado · Intermedio · 20 min

#### Explicación

Cada cambio permitido es un método del servicio: `agregar`, `quitar`, `vaciar`. Dentro, `update()` crea la lista nueva a partir de la anterior y `set()` la reemplaza. Los componentes solo llaman esos métodos. Si mañana agregar también debe avisarle al servidor, se cambia un solo lugar.

#### Ejemplos

```animacion
a15-metodos
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `agregar()` con `update` | Crea una lista nueva con el producto al final | — |
| `quitar()` con `filter` | Deja los productos que no se llaman así | — |
| `vaciar()` con `set([])` | Reemplaza la lista entera | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Agregar y vaciar**

El servicio tiene sus tres métodos y `Catalogo` tiene botones para agregar dos productos y vaciar.

`src/app/carrito.ts`

```ts
import { Service, computed, signal } from '@angular/core';

export interface Item {
  nombre: string;
  precio: number;
}

@Service()
export class Carrito {
  private readonly _items = signal<Item[]>([]);
  readonly items = this._items.asReadonly();
  readonly cantidad = computed(() => this._items().length);
  readonly total = computed(() => this._items().reduce((suma, item) => suma + item.precio, 0));

  agregar(item: Item) {
    this._items.update(lista => [...lista, item]);
  }

  // Quitar crea una lista nueva sin el producto (filter no modifica la original)
  quitar(nombre: string) {
    this._items.update(lista => lista.filter(item => item.nombre !== nombre));
  }

  // Vaciar reemplaza la lista por una vacía
  vaciar() {
    this._items.set([]);
  }
}
```

`src/app/catalogo.ts`

```ts
import { Component, inject } from '@angular/core';
import { Carrito } from './carrito';

@Component({
  selector: 'app-catalogo',
  template: `
    <button (click)="carrito.agregar({ nombre: 'Pan de bono', precio: 2500 })">Agregar pan de bono</button>
    <button (click)="carrito.agregar({ nombre: 'Almojábana', precio: 2200 })">Agregar almojábana</button>
    <button (click)="carrito.vaciar()">Vaciar</button>
  `,
})
export class Catalogo {
  carrito = inject(Carrito); // Cada botón llama un método del servicio, nunca toca la lista directamente
}
```

`src/app/resumen.ts`

```ts
import { Component, inject } from '@angular/core';
import { Carrito } from './carrito';

@Component({
  selector: 'app-resumen',
  template: `
    <p>Cantidad: {{ carrito.cantidad() }}</p>
    <p>Total: {{ carrito.total() }}</p>
  `,
})
export class Resumen {
  // Otro componente lee el mismo estado: se actualiza solo cuando el catálogo agrega
  carrito = inject(Carrito);
}
```

`app.ts` y `app.html` quedan igual que en el ejemplo 1 del tema 4.

Después de tocar «Agregar pan de bono» dos veces y «Agregar almojábana» una vez:

```resultado
<button>Agregar pan de bono</button><button>Agregar almojábana</button><button>Vaciar</button>
<p>Cantidad: 3</p>
<p>Total: 7200</p>
```

Después de tocar «Vaciar»:

```resultado
<button>Agregar pan de bono</button><button>Agregar almojábana</button><button>Vaciar</button>
<p>Cantidad: 0</p>
<p>Total: 0</p>
```

`vaciar()` usa `set([])`: no importa lo que había, la lista queda vacía.

**Ejemplo 2 · Quitar un producto**

Otro botón en `Catalogo`, que llama a `quitar`.

`src/app/catalogo.ts`

```ts
import { Component, inject } from '@angular/core';
import { Carrito } from './carrito';

@Component({
  selector: 'app-catalogo',
  template: `
    <button (click)="carrito.agregar({ nombre: 'Pan de bono', precio: 2500 })">Agregar pan de bono</button>
    <button (click)="carrito.agregar({ nombre: 'Almojábana', precio: 2200 })">Agregar almojábana</button>
    <button (click)="carrito.quitar('Pan de bono')">Quitar pan de bono</button>
    <button (click)="carrito.vaciar()">Vaciar</button>
  `,
})
export class Catalogo {
  carrito = inject(Carrito); // Agregar el botón de quitar no exige cambios en el resumen
}
```

Después de tocar «Agregar pan de bono» dos veces, «Agregar almojábana» una vez y «Quitar pan de bono»:

```resultado
<button>Agregar pan de bono</button><button>Agregar almojábana</button><button>Quitar pan de bono</button><button>Vaciar</button>
<p>Cantidad: 1</p>
<p>Total: 2200</p>
```

`filter` deja los productos que no se llaman así, por eso se van los dos panes.

#### Comprueba que funciona

1. Cambia `carrito.ts` y `catalogo.ts` por los del ejemplo 1. Agrega dos panes de bono y una almojábana. Debes ver: «Cantidad: 3» y «Total: 7200».
2. Toca «Vaciar». Debes ver: «Cantidad: 0» y «Total: 0».
3. Cambia `catalogo.ts` por el del ejemplo 2, agrega dos panes de bono y una almojábana, y toca «Quitar pan de bono». Debes ver: «Cantidad: 1» y «Total: 2200».

**Si no ves eso:** «Quitar pan de bono» no quita nada → el nombre que recibe `quitar()` debe ser idéntico al del producto: `'Pan de bono'`, con la misma mayúscula y los mismos espacios. «Vaciar» no hace nada → el servicio debe tener el método `vaciar()` con `this._items.set([])`.

### Tema 6: Guardar en localStorage con effect() · Intermedio · 20 min

#### Explicación

**localStorage** es un espacio del navegador que no se borra al recargar la página; guarda solo texto. `effect()` (capítulo 10) se ejecuta cada vez que cambia un signal que lee, y sirve justo para llevar un signal a algo que no es de Angular. `JSON.stringify` convierte la lista en texto y `JSON.parse` la recupera.

#### Ejemplos

```animacion
a15-localstorage
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `effect()` | Se ejecuta cada vez que cambia la lista | Habría que guardar a mano en cada método |
| `localStorage.setItem` | Guarda el texto en el navegador | Al recargar se pierde todo |
| `JSON.parse(… ?? '[]')` | Lee lo guardado al crear el servicio | El carrito arranca vacío y el effect lo sobrescribe |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Guardar en cada cambio**

Un `effect()` en el constructor del servicio guarda la lista cada vez que cambia.

`src/app/carrito.ts`

```ts
import { Service, computed, effect, signal } from '@angular/core';

export interface Item {
  nombre: string;
  precio: number;
}

@Service()
export class Carrito {
  private readonly _items = signal<Item[]>([]);
  readonly items = this._items.asReadonly();
  readonly cantidad = computed(() => this._items().length);
  readonly total = computed(() => this._items().reduce((suma, item) => suma + item.precio, 0));

  // El effect del servicio guarda el carrito cada vez que cambia
  constructor() {
    effect(() => {
      // localStorage solo guarda texto: JSON.stringify convierte la lista
      localStorage.setItem('carrito', JSON.stringify(this._items()));
    });
  }

  agregar(item: Item) {
    this._items.update(lista => [...lista, item]);
  }

  quitar(nombre: string) {
    this._items.update(lista => lista.filter(item => item.nombre !== nombre));
  }

  vaciar() {
    this._items.set([]);
  }
}
```

Los demás archivos quedan como en el ejemplo 2 del tema 5 (con el botón «Quitar pan de bono»).

Después de tocar «Agregar almojábana» y recargar la página:

```resultado
<button>Agregar pan de bono</button><button>Agregar almojábana</button><button>Quitar pan de bono</button><button>Vaciar</button>
<p>Cantidad: 0</p>
<p>Total: 0</p>
```

La página volvió a 0, pero lo guardado sí está: en F12, pestaña **Application**, **Local Storage**, la clave `carrito` tenía `[{"nombre":"Almojábana","precio":2200}]`. Al recargar, el servicio empezó con `[]` y el `effect` lo sobrescribió.

**Ejemplo 2 · Leer lo guardado al empezar**

La lista arranca con lo que haya en `localStorage`.

`src/app/carrito.ts`

```ts
import { Service, computed, effect, signal } from '@angular/core';

export interface Item {
  nombre: string;
  precio: number;
}

@Service()
export class Carrito {
  // Al crear el servicio, lee lo guardado; si no hay nada, arranca con una lista vacía
  private readonly _items = signal<Item[]>(JSON.parse(localStorage.getItem('carrito') ?? '[]'));
  readonly items = this._items.asReadonly();
  readonly cantidad = computed(() => this._items().length);
  readonly total = computed(() => this._items().reduce((suma, item) => suma + item.precio, 0));

  constructor() {
    effect(() => {
      localStorage.setItem('carrito', JSON.stringify(this._items()));
    });
  }

  agregar(item: Item) {
    this._items.update(lista => [...lista, item]);
  }

  quitar(nombre: string) {
    this._items.update(lista => lista.filter(item => item.nombre !== nombre));
  }

  vaciar() {
    this._items.set([]);
  }
}
```

Después de tocar «Agregar almojábana» y «Agregar pan de bono», y recargar:

```resultado
<button>Agregar pan de bono</button><button>Agregar almojábana</button><button>Quitar pan de bono</button><button>Vaciar</button>
<p>Cantidad: 2</p>
<p>Total: 4700</p>
```

El carrito sobrevivió. `?? '[]'` significa «si no hay nada guardado, una lista vacía».

#### Comprueba que funciona

1. Cambia `carrito.ts` por el del ejemplo 1, agrega una almojábana y abre F12, pestaña Application, Local Storage. Debes ver: la clave `carrito` con `[{"nombre":"Almojábana","precio":2200}]`.
2. Recarga la página. Debes ver: «Cantidad: 0» y «Total: 0»: el carrito no se leyó al empezar.
3. Cambia `carrito.ts` por el del ejemplo 2, agrega una almojábana y un pan de bono, y recarga. Debes ver: «Cantidad: 2» y «Total: 4700», aunque recargaste.

**Si no ves eso:** en Local Storage no aparece nada → elige en la lista de la izquierda la dirección `http://localhost:4200`. En el paso 3 aparece un número mayor → quedaron productos guardados de antes: toca «Vaciar», recarga y repite.

### Tema 7: El error más común: cambiar el estado desde afuera · Básico · 10 min

#### Explicación

Querer cambiar el estado desde un componente, por ejemplo `carrito.items.set([])`. Como `items` es de solo lectura, `ng build` no compila: TS2339, «la propiedad set no existe». El error es justo lo que buscabas con `asReadonly()`.

#### Ejemplos

```animacion
a15-solo-lectura
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `items.set([])` desde afuera | Intento de cambiar el estado sin pasar por el servicio | `TS2339: Property 'set' does not exist` |
| `vaciar()` | El servicio expone la acción con nombre de negocio | — |
| Dónde va cada dato | Compartido en el servicio; propio en el componente | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Provocar el error**

Un botón que intenta vaciar el carrito por su cuenta.

`src/app/catalogo.ts`

```ts
import { Component, inject } from '@angular/core';
import { Carrito } from './carrito';

@Component({
  selector: 'app-catalogo',
  template: `
    <button (click)="carrito.agregar({ nombre: 'Pan de bono', precio: 2500 })">Agregar pan de bono</button>
    <button (click)="carrito.items.set([])">Vaciar</button>
  `,
})
export class Catalogo {
  carrito = inject(Carrito); // La plantilla de este ejemplo intenta llamar set sobre items, que es de solo lectura: no compila
}
```

`carrito.ts`, `resumen.ts`, `app.ts` y `app.html` quedan como los dejaste en el tema 6.

```salida
$ ng build
✘ [ERROR] TS2339: Property 'set' does not exist on type 'Signal<Item[]>'. [plugin angular-compiler]

    src/app/catalogo.ts:8:35:
      8 │     <button (click)="carrito.items.set([])">Vaciar</button>
        ╵                                    ~~~
```

`items` es un `Signal` de solo lectura: tiene paréntesis para leer, pero no `set`.

**Ejemplo 2 · Arreglarlo**

El botón le pide el cambio al servicio.

`src/app/catalogo.ts`

```ts
import { Component, inject } from '@angular/core';
import { Carrito } from './carrito';

@Component({
  selector: 'app-catalogo',
  template: `
    <button (click)="carrito.agregar({ nombre: 'Pan de bono', precio: 2500 })">Agregar pan de bono</button>
    <button (click)="carrito.vaciar()">Vaciar</button>
  `,
})
export class Catalogo {
  carrito = inject(Carrito); // Corregido: la plantilla usa el método vaciar() del servicio
}
```

Después de tocar «Agregar pan de bono» dos veces y «Vaciar» una vez:

```resultado
<button>Agregar pan de bono</button><button>Vaciar</button>
<p>Cantidad: 0</p>
<p>Total: 0</p>
```

Regla para decidir dónde va cada dato: en el servicio, lo que varios componentes comparten (el carrito, el cliente); en el componente, lo que solo le importa a él (si un menú está abierto); con `computed`, lo que sale de otros datos, como el total.

#### Comprueba que funciona

1. Cambia `catalogo.ts` por el del ejemplo 1 y ejecuta `ng build`. Debes ver: `✘ [ERROR] TS2339: Property 'set' does not exist on type 'Signal<Item[]>'.`, que señala `src/app/catalogo.ts:8:35`.
2. Cambia `catalogo.ts` por el del ejemplo 2 y ejecuta `ng build` otra vez. Debes ver: el error desaparece.
3. Con `npm start`, agrega dos panes de bono y toca «Vaciar». Debes ver: «Cantidad: 0» y «Total: 0».

**Si no ves eso:** `ng build` compila sin error en el paso 1 → tu `carrito.ts` no usa `asReadonly()` y `items` todavía es un signal que se puede cambiar: usa el del ejemplo 2 del tema 6. La terminal dice que no encuentra el proyecto → ejecuta el comando en la carpeta que tiene `angular.json`.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng15-readonly
pregunta: Para que ningún componente cambie el estado directamente, ¿cómo se expone el signal del servicio?
opciones:
- Público y escribible
- [x] Privado por dentro, y de solo lectura hacia afuera con asReadonly()
- Como variable global
- Con un output()
pista: El cambio solo debe pasar por métodos del servicio.
paso: El signal se declara private dentro del servicio.
paso: Se expone una copia de solo lectura con asReadonly().
```

```practica
id: ng15-providedin
pregunta: @Service() (o @Injectable({ providedIn: 'root' })) registra el servicio de modo que toda la app recibe...
opciones:
- Una copia nueva por componente
- [x] La misma única copia (singleton) compartida
- Ninguna copia hasta pedirla con new
- Una copia por ruta
pista: Un solo carrito para toda la tienda.
paso: Registrarlo en la raíz crea una sola instancia.
paso: Todos los componentes comparten esa misma copia con inject().
```

```practica
id: ng15-computed
pregunta: El total del carrito (derivado de sus productos), ¿dónde se declara para que nunca quede desactualizado?
opciones:
- En cada componente por separado
- [x] Con computed() dentro del servicio, en un solo lugar
- En localStorage
- En app.config.ts
pista: Lo derivado vive en un único sitio.
paso: Guardarlo aparte obliga a recalcular a mano en cada cambio.
paso: computed() en el servicio lo recalcula solo y todos leen lo mismo.
```
