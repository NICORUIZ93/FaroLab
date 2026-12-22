# Módulo 11: Signals avanzados

**Objetivo:** usar `linkedSignal()` para datos que dependen de otro pero que la persona puede cambiar, leer sin crear dependencias con `untracked()`, trabajar con la página ya dibujada con `afterRenderEffect()`, cargar datos con `resource()` y sus estados, y proteger un signal con `asReadonly()`.

**Vienes de:** [Módulo 10: Signals básicos](/curso/angular/10).

**Sigues con:** [Módulo 12: Interoperabilidad RxJS ↔ Signals](/curso/angular/12).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

Cada ejemplo trae el código completo de cada archivo: cópialo en tu aplicación (carpeta `src/app`, capítulo 0), guarda y tu página debe verse como el resultado.

## Aprende construyendo

### Tema 1: linkedSignal() · Intermedio · 20 min

#### Explicación

Un **linkedSignal** (signal enlazado) es un signal que se puede cambiar con `set` y `update`, como uno normal, pero que además vuelve a calcular su valor cada vez que cambia otro signal. Con `source` dices qué signal vigilar y con `computation` qué valor tomar en ese momento. Sirve para estados que la persona elige y que deben reiniciarse, como la cantidad al cambiar de producto.

#### Ejemplos

```animacion
a11-linked-signal
```

![Captura real (ejemplo 1 del tema 1): la página muestra «Elegido: Almojábana» y los botones «Elegir mantecada» y «Se acabó el pan de bono»](./figures/m11-tema1-ej1.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `linkedSignal(() => …)` | Valor que depende de otro signal pero que también se puede cambiar con `set` | Con `computed` no se podría elegir a mano |
| `source` y `computation` | Separan de qué depende y cómo se recalcula | No se podría conservar la elección anterior |
| Función, no valor | Angular la vuelve a ejecutar cuando cambia la lista | Con un valor fijo no hay nada que recalcular |


Más ejemplos, de a un escalón:

**Ejemplo 1 · La forma corta**

El producto elegido empieza en el primero de la lista, y se puede cambiar.

`src/app/app.ts`

```ts
import { Component, linkedSignal, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  productos = signal(['Pan de bono', 'Almojábana', 'Mantecada']);
  elegido = linkedSignal(() => this.productos()[0]); // linkedSignal: depende de productos, pero también se puede cambiar con set
}
```

`src/app/app.html`

```html
<p>Elegido: {{ elegido() }}</p>
<button (click)="elegido.set('Mantecada')">Elegir mantecada</button> <!-- Se puede elegir a mano, como un signal normal -->
<button (click)="productos.set(['Almojábana', 'Mantecada'])">Se acabó el pan de bono</button> <!-- Si la lista cambia, elegido se recalcula y vuelve al primero -->
```

Al abrir dice «Elegido: Pan de bono»; con el primer botón, «Mantecada». Después de tocar también el segundo:

```resultado
<p>Elegido: Almojábana</p>
<button>Elegir mantecada</button>
<button>Se acabó el pan de bono</button>
```

Con una sola función, ella hace de `source` y de `computation`. Al cambiar la lista, el elegido vuelve al primero de la lista nueva, aunque la mantecada seguía ahí.

**Ejemplo 2 · Conservar la elección si todavía existe**

Ahora `computation` mira lo que había antes.

`src/app/app.html` queda igual que en el ejemplo 1.

`src/app/app.ts`

```ts
import { Component, linkedSignal, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  productos = signal(['Pan de bono', 'Almojábana', 'Mantecada']);
  elegido = linkedSignal<string[], string>({
    source: this.productos, // source: el signal que, al cambiar, recalcula elegido
    computation: (lista, anterior) => // computation recibe la lista nueva y el valor anterior
      anterior && lista.includes(anterior.value) ? anterior.value : lista[0], // Conserva la elección si el producto sigue en la lista; si no, toma el primero
  });
}
```

Después de tocar los dos botones, en el mismo orden:

```resultado
<p>Elegido: Mantecada</p>
<button>Elegir mantecada</button>
<button>Se acabó el pan de bono</button>
```

`anterior` trae lo que había (`undefined` la primera vez). Si la mantecada sigue en la lista nueva, se queda. `<string[], string>` dice el tipo de `source` y el del linkedSignal.

**Ejemplo 3 · Por qué no sirve un computed**

Una cantidad que vuelve a 1 al cambiar de producto, hecha con `computed`.

`src/app/app.ts`

```ts
import { Component, computed, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  producto = signal('Pan de bono');
  cantidad = computed(() => { // Error de diseño a propósito: computed no admite set, así que la cantidad nunca podrá cambiarse a mano
    this.producto(); // Solo se lee para crear la dependencia con producto
    return 1;
  });
}
```

`src/app/app.html`

```html
<p>{{ producto() }} × {{ cantidad() }}</p>
<button (click)="cantidad.update(n => n + 1)">Uno más</button>
```

```salida
$ ng build
✘ [ERROR] TS2339: Property 'update' does not exist on type 'Signal<number>'. [plugin angular-compiler]

    src/app/app.html:2:26:
      2 │ <button (click)="cantidad.update(n => n + 1)">Uno más</button>
        ╵                           ~~~~~~

  Error occurs in the template of component App.
```

Se reinicia bien, pero un computed no se puede cambiar: no tiene `update`. Con `linkedSignal` sí.

#### Comprueba que funciona

1. Copia el ejemplo 1 y guarda. Debes ver: «Elegido: Pan de bono». Toca «Elegir mantecada»: «Elegido: Mantecada». Toca «Se acabó el pan de bono». Debes ver: «Elegido: Almojábana».
2. Copia el `app.ts` del ejemplo 2, recarga y toca los dos botones en el mismo orden. Debes ver: «Elegido: Mantecada»: la elección se conservó.
3. Copia el ejemplo 3 y ejecuta `ng build`. Debes ver: `✘ [ERROR] TS2339: Property 'update' does not exist on type 'Signal<number>'.`

4. **Rompe y comprueba · 2 min:** en el ejemplo 1 escribe `linkedSignal(this.productos()[0])` (sin `() =>`) y ejecuta `ng build`. Debes ver: `TS2769: No overload matches this call.` `linkedSignal` necesita una función para poder recalcular. Vuelve a `() => this.productos()[0]`.

**Si no ves eso:** la terminal dice que no encuentra `linkedSignal` → falta en el `import` de `@angular/core`. En el paso 2 la terminal marca un error en `anterior.value` → olvidaste `anterior &&` al comienzo; la primera vez `anterior` es `undefined`.

### Tema 2: untracked() · Intermedio · 10 min

#### Explicación

Dentro de un `effect` o un `computed`, cada signal que lees se vuelve una **dependencia**: si cambia, todo corre otra vez. `untracked(signal)` lee el valor sin volverlo dependencia. Sirve cuando necesitas un dato solo para mirarlo, pero no quieres que sus cambios disparen nada.

#### Ejemplos

```animacion
a11-untracked
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `untracked(signal)` | Lee un signal sin volverlo dependencia del effect | Cambiar el cliente dispararía el effect |
| Se pasa el signal, sin `()` | `untracked` lo lee por dentro | Con `()` se le pasa un texto y no compila |
| Dependencias del effect | Solo las lecturas normales lo vuelven a ejecutar | Se registran pedidos de más |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Sin untracked: el effect vigila todo lo que lee**

Un effect que anota el pedido. Lee la cantidad y el cliente.

`src/app/app.ts`

```ts
import { Component, effect, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  cantidad = signal(1);
  cliente = signal('Ana');

  constructor() {
    effect(() => { // El effect lee cantidad y cliente: cualquiera de los dos lo vuelve a ejecutar
      console.log(`Pedido: ${this.cantidad()} panes para ${this.cliente()}`);
    });
  }
}
```

`src/app/app.html`

```html
<p>{{ cliente() }} pide {{ cantidad() }}</p>
<button (click)="cantidad.update(n => n + 1)">Uno más</button>
<button (click)="cliente.set('Luis')">Cliente Luis</button> <!-- Cambiar el cliente también dispara el console.log del effect -->
```

Después de tocar «Uno más», «Cliente Luis» y otra vez «Uno más»:

```resultado
<p>Luis pide 3</p>
<button>Uno más</button>
<button>Cliente Luis</button>
```

La consola (F12) tiene cuatro líneas: `Pedido: 1 panes para Ana`, `Pedido: 2 panes para Ana`, `Pedido: 2 panes para Luis` y `Pedido: 3 panes para Luis`. Cambiar el cliente también disparó el effect.

**Ejemplo 2 · Con untracked: solo la cantidad dispara**

Solo cambia la línea del `console.log` (y el `import`).

`src/app/app.html` es el mismo del ejemplo 1.

`src/app/app.ts`

```ts
import { Component, effect, signal, untracked } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  cantidad = signal(1);
  cliente = signal('Ana');

  constructor() {
    effect(() => {
      console.log(`Pedido: ${this.cantidad()} panes para ${untracked(this.cliente)}`); // untracked lee el cliente sin crear dependencia: solo cantidad dispara el effect
    });
  }
}
```

Con los mismos tres clics, la página queda igual:

```resultado
<p>Luis pide 3</p>
<button>Uno más</button>
<button>Cliente Luis</button>
```

Pero la consola tiene tres líneas: `Pedido: 1 panes para Ana`, `Pedido: 2 panes para Ana` y `Pedido: 3 panes para Luis`. El cambio de cliente no escribió nada; el nombre nuevo sale en el siguiente pedido.

#### Comprueba que funciona

1. Copia el ejemplo 1 y abre la consola con F12. Toca «Uno más», «Cliente Luis» y otra vez «Uno más». Debes ver: cuatro líneas, entre ellas `Pedido: 2 panes para Luis`, la que disparó el cambio de cliente.
2. Copia el `app.ts` del ejemplo 2, recarga y repite los tres clics. Debes ver: solo tres líneas, `Pedido: 1 panes para Ana`, `Pedido: 2 panes para Ana` y `Pedido: 3 panes para Luis`.

3. **Rompe y comprueba · 2 min:** en el ejemplo 2 escribe `untracked(this.cliente())` y ejecuta `ng build`. Debes ver: `TS2345: Argument of type 'string' is not assignable to parameter of type '() => unknown'.` Vuelve a `untracked(this.cliente)`.

**Si no ves eso:** en el paso 2 siguen saliendo cuatro líneas → la línea todavía dice `${this.cliente()}`; cámbiala por `${untracked(this.cliente)}`, que pasa el signal sin llamarlo. Ves líneas de antes del cambio → la consola conservó lo anterior; recarga con F5 antes de los tres clics.

### Tema 3: afterRenderEffect() · Avanzado · 15 min

#### Explicación

`afterRenderEffect()` es un effect que espera a que Angular termine de dibujar la página. Como `effect()`, vuelve a correr cuando cambian los signals que leyó; como `afterEveryRender()`, corre con la página ya actualizada. Úsalo cuando la reacción necesita el HTML nuevo: medir, desplazar o enfocar algo.

#### Ejemplos

```animacion
a11-after-render-effect
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `afterRenderEffect` | Corre después de dibujar, cuando el DOM ya refleja el signal | Se medirían elementos que aún no existen |
| Lectura del signal dentro | Así sabe cuándo volver a correr | Correría una vez y nada más |
| `#lista` en la plantilla | Es lo que encuentra `viewChild.required` | Falla con `NG0951` |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Contar lo que ya está dibujado**

Un afterRenderEffect que cuenta los `<li>` de la lista real cada vez que cambia el carrito.

`src/app/app.ts`

```ts
import { afterRenderEffect, Component, ElementRef, signal, viewChild } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  carrito = signal<string[]>([]);
  lista = viewChild.required<ElementRef<HTMLUListElement>>('lista');

  constructor() {
    afterRenderEffect(() => { // afterRenderEffect corre después de dibujar, cuando el DOM ya refleja el signal
      console.log(`${this.carrito().length} en el carrito, ${this.lista().nativeElement.children.length} en la lista`); // Aquí el número de <li> ya coincide con el del carrito
    });
  }

  agregar() {
    this.carrito.update(lista => [...lista, 'Pan de bono']);
  }
}
```

`src/app/app.html`

```html
<button (click)="agregar()">Agregar</button>
<ul #lista> <!-- #lista es el elemento que lee viewChild -->
  @for (p of carrito(); track $index) {
    <li>{{ p }}</li>
  }
</ul>
```

Después de tocar «Agregar» dos veces:

```resultado
<button>Agregar</button>
<ul>
<li>Pan de bono</li>
<li>Pan de bono</li>
</ul>
```

La consola dice `0 en el carrito, 0 en la lista`, `1 en el carrito, 1 en la lista` y `2 en el carrito, 2 en la lista`: los dos números siempre coinciden porque corre con la página ya dibujada. `#lista` le pone nombre a la `<ul>` y `viewChild.required` la trae a la clase.

**Ejemplo 2 · Bajar hasta el último producto**

El mismo efecto, ahora desplaza la página hasta el último `<li>`.

`src/app/app.html` es el mismo del ejemplo 1.

`src/app/app.ts`

```ts
import { afterRenderEffect, Component, ElementRef, signal, viewChild } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  carrito = signal<string[]>([]);
  lista = viewChild.required<ElementRef<HTMLUListElement>>('lista');

  constructor() {
    afterRenderEffect(() => {
      this.carrito(); // Leer carrito crea la dependencia: el efecto corre tras cada cambio del carrito
      this.lista().nativeElement.lastElementChild?.scrollIntoView(); // Lleva la vista al último producto agregado, ya dibujado
    });
  }

  agregar() {
    this.carrito.update(lista => [...lista, 'Pan de bono']);
  }
}
```

Después de tocar «Agregar» tres veces:

```resultado
<button>Agregar</button>
<ul>
<li>Pan de bono</li>
<li>Pan de bono</li>
<li>Pan de bono</li>
</ul>
```

La primera línea solo lee el carrito, para que el efecto corra cada vez que cambie. Con muchos productos, la página baja sola hasta el último.

#### Comprueba que funciona

1. Copia el ejemplo 1, abre la consola y toca «Agregar» dos veces. Debes ver: `0 en el carrito, 0 en la lista`, `1 en el carrito, 1 en la lista` y `2 en el carrito, 2 en la lista`.
2. Copia el `app.ts` del ejemplo 2 y toca «Agregar» tres veces. Debes ver: tres «Pan de bono» en la lista; con muchos productos, la página baja sola hasta el último.

3. **Rompe y comprueba · 2 min:** en el `app.html` del ejemplo 1 quita `#lista` del `<ul>` y abre la página. Debes ver: en la consola, `NG0951`, y la lista no se dibuja. Vuelve a poner `#lista`.

**Si no ves eso:** la consola muestra un error al abrir sobre una consulta obligatoria sin valor → el `#lista` no está en la `<ul>` o tiene otro nombre que el de `viewChild.required('lista')`. En el paso 2 la página no baja nunca → falta la línea `this.carrito();`; sin ella el efecto no vigila el carrito.

### Tema 4: resource() · Intermedio · 20 min

#### Explicación

Un **resource** (recurso) guarda en signals un dato que llega **asíncrono**, es decir, más tarde, como la respuesta de un servidor. Tiene dos partes: `params`, una función que dice qué pedir, y `loader`, una función `async` que lo trae y lo devuelve. Cada vez que `params` cambia, el `loader` corre otra vez. En Angular 22 la primera opción se llama `params`; en versiones viejas se llamaba `request`.

#### Ejemplos

```animacion
a11-resource
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `resource({ params, loader })` | Carga datos asíncronos y los expone como signals | Habría que manejar la promesa y el estado a mano |
| `params` | Cuando cambia, la carga se repite sola | Cambiar de producto no traería los datos nuevos |
| `hasValue()` en la plantilla | Evita leer antes de que lleguen los datos | Se leería `undefined` |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Traer un producto**

Los datos del pan de bono están en un archivo JSON dentro de `public/`, que hace de servidor.

`public/productos/pan-de-bono.json`

```json
{ "nombre": "Pan de bono", "precio": 2500, "horneado": "6:00 a. m." }
```

`src/app/app.ts`

```ts
import { Component, resource, signal } from '@angular/core';

interface Producto {
  nombre: string;
  precio: number;
  horneado: string;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  id = signal('pan-de-bono');

  producto = resource({ // resource carga datos asíncronos y los expone como signals
    params: () => this.id(), // params: cuando cambia el id, resource vuelve a cargar
    loader: async ({ params }) => { // loader recibe los params y devuelve una promesa con los datos
      const respuesta = await fetch(`/productos/${params}.json`);
      return (await respuesta.json()) as Producto; // as Producto le dice a TypeScript qué forma tienen los datos
    },
  });
}
```

`src/app/app.html`

```html
@if (producto.hasValue()) { <!-- hasValue() evita leer value() antes de que lleguen los datos -->
  <p>{{ producto.value().nombre }}: {{ producto.value().precio }}</p>
}
```

```resultado
<p>Pan de bono: 2500</p>
```

Mientras llega la respuesta, `hasValue()` es `false` y no se ve nada; al llegar, aparece el párrafo. `fetch` pide el archivo y `await` espera la respuesta.

**Ejemplo 2 · Cambiar lo que se pide**

Otro archivo para la mantecada y dos botones que cambian el `id`.

`public/productos/pan-de-bono.json` y `src/app/app.ts` quedan igual que en el ejemplo 1.

`public/productos/mantecada.json`

```json
{ "nombre": "Mantecada", "precio": 3000, "horneado": "7:30 a. m." }
```

`src/app/app.html`

```html
<button (click)="id.set('pan-de-bono')">Pan de bono</button>
<button (click)="id.set('mantecada')">Mantecada</button> <!-- Cambiar el id dispara una nueva carga automáticamente -->
@if (producto.hasValue()) {
  <p>{{ producto.value().nombre }}: {{ producto.value().precio }}</p>
}
```

Después de tocar «Mantecada»:

```resultado
<button>Pan de bono</button>
<button>Mantecada</button>
<p>Mantecada: 3000</p>
```

Al cambiar `id`, `params` da otro valor y el `loader` vuelve a correr solo: pide `mantecada.json`.

**Ejemplo 3 · La opción vieja request ya no existe**

Un ejemplo copiado de una versión anterior de Angular, con `request` en vez de `params`.

`src/app/app.html` es el mismo del ejemplo 1.

`src/app/app.ts`

```ts
import { Component, resource, signal } from '@angular/core';

interface Producto {
  nombre: string;
  precio: number;
  horneado: string;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  id = signal('pan-de-bono');

  producto = resource({ // Error a propósito: request y { request } son los nombres viejos; en Angular 22 se llaman params
    request: () => this.id(),
    loader: async ({ request }) => {
      const respuesta = await fetch(`/productos/${request}.json`);
      return (await respuesta.json()) as Producto;
    },
  });
}
```

```salida
$ ng build
✘ [ERROR] TS2769: No overload matches this call.
  Overload 1 of 2, '(options: ResourceOptions<Producto, unknown> & { defaultValue: NoInfer<Producto>; }): ResourceRef<Producto>', gave the following error.
    Object literal may only specify known properties, and 'request' does not exist in type 'PromiseResourceOptions<Producto, unknown> & { debugName?: string | undefined; } & { defaultValue: NoInfer<Producto>; }'.
  Overload 2 of 2, '(options: ResourceOptions<Producto, unknown>): ResourceRef<Producto | undefined>', gave the following error.
    Object literal may only specify known properties, and 'request' does not exist in type 'PromiseResourceOptions<Producto, unknown> & { debugName?: string | undefined; }'. [plugin angular-compiler]

    src/app/app.ts:17:4:
      17 │     request: () => this.id(),
         ╵     ~~~~~~~
```

Se arregla cambiando las tres palabras `request` por `params`.

#### Comprueba que funciona

1. Crea `public/productos/pan-de-bono.json` y copia el `app.ts` y el `app.html` del ejemplo 1. Debes ver: «Pan de bono: 2500».
2. Crea `mantecada.json`, copia el `app.html` del ejemplo 2 y toca «Mantecada». Debes ver: «Mantecada: 3000». Toca «Pan de bono»: vuelve a «Pan de bono: 2500».
3. Cambia `params` por `request` como en el ejemplo 3 y ejecuta `ng build`. Debes ver: `✘ [ERROR] TS2769: No overload matches this call.` y `'request' does not exist`.

4. **Rompe y comprueba · 2 min:** en el ejemplo 1 cambia la dirección a `` `/productos/${params}.jsn` `` y abre la página. Debes ver: la página sin el producto y, en la consola, `404 (File not found)`. El archivo no existe con esa extensión. Vuelve a `.json`.

**Si no ves eso:** la página queda en blanco → el archivo no está en `public/productos/` o su nombre no coincide con el `id` (`pan-de-bono.json`); abre `http://localhost:4200/productos/pan-de-bono.json` y debe salir el JSON. Si creaste el archivo con el servidor encendido y no aparece, apágalo con Ctrl + C y vuelve a correr `npm start`.

### Tema 5: Estados de resource(): value(), isLoading(), error(), status() y reload() · Intermedio · 15 min

#### Explicación

Un resource avisa qué está pasando con varios signals. `value()` es el dato; `hasValue()` dice si ya hay uno. `isLoading()` es `true` mientras espera. `error()` trae el error si el loader falló. `status()` resume todo en una palabra: `idle`, `loading`, `reloading`, `resolved`, `error` o `local` (si lo cambiaste tú con `set`). `reload()` vuelve a pedir lo mismo.

#### Ejemplos

```animacion
a11-resource-estados
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `status()` | Dice la etapa: `idle`, `loading`, `resolved`, `error`… | No se sabría si mostrar «cargando» o un error |
| `error()` | Trae el error cuando la carga falla | El usuario ve la pantalla vacía sin explicación |
| `undefined` en `params` | Pausa el resource: no pide nada | Se haría una petición con un valor vacío |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Ver el estado**

Se agregan un párrafo con `status()` e `isLoading()` y un botón para recargar.

`src/app/app.ts`

```ts
import { Component, resource, signal } from '@angular/core';

interface Producto {
  nombre: string;
  precio: number;
  horneado: string;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  id = signal('pan-de-bono');

  producto = resource({
    // Corregido: params es el nombre vigente
    params: () => this.id(),
    loader: async ({ params }) => {
      const respuesta = await fetch(`/productos/${params}.json`);
      return (await respuesta.json()) as Producto;
    },
  });
}
```

`src/app/app.html`

```html
<button (click)="id.set('pan-de-bono')">Pan de bono</button>
<button (click)="id.set('mantecada')">Mantecada</button>
<button (click)="producto.reload()">Recargar</button> <!-- reload() vuelve a cargar con los mismos params -->
<p>Estado: {{ producto.status() }} / cargando: {{ producto.isLoading() }}</p> <!-- status() dice en qué etapa está: loading, resolved, error… -->
@if (producto.hasValue()) {
  <p>{{ producto.value().nombre }}: {{ producto.value().precio }}</p>
}
```

Cuando ya llegó la respuesta:

```resultado
<button>Pan de bono</button>
<button>Mantecada</button>
<button>Recargar</button>
<p>Estado: resolved / cargando: false</p>
<p>Pan de bono: 2500</p>
```

Con la respuesta tardando 0,8 segundos se vio: al abrir, «Estado: loading / cargando: true» y ningún producto; al tocar «Recargar», «Estado: reloading / cargando: true» con el pan de bono todavía a la vista.

**Ejemplo 2 · Un producto que no existe: error()**

El `loader` lanza un error si el archivo no existe, y un botón pide una arepa (no hay `arepa.json`).

`src/app/app.ts`

```ts
import { Component, resource, signal } from '@angular/core';

interface Producto {
  nombre: string;
  precio: number;
  horneado: string;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  id = signal('pan-de-bono');

  producto = resource({
    params: () => this.id(),
    loader: async ({ params }) => {
      const respuesta = await fetch(`/productos/${params}.json`);
      // fetch no falla con un 404: hay que revisar ok y lanzar el error a mano
      if (!respuesta.ok) {
        // El error queda en producto.error() y el estado pasa a error
        throw new Error('No existe ' + params);
      }
      return (await respuesta.json()) as Producto;
    },
  });
}
```

`src/app/app.html`

```html
<button (click)="id.set('pan-de-bono')">Pan de bono</button>
<button (click)="id.set('mantecada')">Mantecada</button>
<button (click)="id.set('arepa')">Arepa</button>
<p>Estado: {{ producto.status() }} / cargando: {{ producto.isLoading() }}</p>
@if (producto.error()) { <!-- Primero se revisa el error… -->
  <p>Error: {{ producto.error()?.message }}</p>
} @else if (producto.hasValue()) { <!-- …y solo después el valor -->
  <p>{{ producto.value().nombre }}: {{ producto.value().precio }}</p>
}
```

Después de tocar «Arepa»:

```resultado
<button>Pan de bono</button>
<button>Mantecada</button>
<button>Arepa</button>
<p>Estado: error / cargando: false</p>
<p>Error: No existe arepa</p>
```

`respuesta.ok` es `false` cuando el servidor responde 404 (no encontrado). El `Error` que lanzas llega a `error()`, con tu mensaje.

**Ejemplo 3 · No pedir nada todavía: idle**

El `id` empieza vacío y `params` devuelve `undefined` mientras no haya uno.

`src/app/app.ts`

```ts
import { Component, resource, signal } from '@angular/core';

interface Producto {
  nombre: string;
  precio: number;
  horneado: string;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Sin producto elegido al empezar
  id = signal('');

  producto = resource({
    // undefined pausa el resource: no hace ninguna petición hasta que haya id
    params: () => this.id() || undefined,
    loader: async ({ params }) => {
      const respuesta = await fetch(`/productos/${params}.json`);
      if (!respuesta.ok) {
        throw new Error('No existe ' + params);
      }
      return (await respuesta.json()) as Producto;
    },
  });
}
```

`src/app/app.html`

```html
<button (click)="id.set('pan-de-bono')">Pan de bono</button>
<button (click)="id.set('mantecada')">Mantecada</button>
<p>Estado: {{ producto.status() }} / cargando: {{ producto.isLoading() }}</p> <!-- Con id vacío el estado es idle: el resource no ha cargado nada -->
@if (producto.hasValue()) {
  <p>{{ producto.value().nombre }}: {{ producto.value().precio }}</p>
}
```

```resultado
<button>Pan de bono</button>
<button>Mantecada</button>
<p>Estado: idle / cargando: false</p>
```

Con `params` en `undefined`, el `loader` no corre y el estado es `idle` (quieto). Al tocar «Mantecada» pasa a `loading` y luego a `resolved`.

Para ver la carga lenta en tu computador:

1. Con `npm start` corriendo, abre las herramientas del navegador con F12.
2. En la pestaña **Network** (Red), cambia «No throttling» por «Slow 4G».
3. Toca «Mantecada»: verás `loading` un momento antes de `resolved`.

#### Comprueba que funciona

1. Copia el ejemplo 1 y guarda. Debes ver: «Estado: resolved / cargando: false» y «Pan de bono: 2500».
2. Copia el ejemplo 2 y toca «Arepa». Debes ver: «Estado: error / cargando: false» y «Error: No existe arepa».
3. Copia el ejemplo 3 y recarga. Debes ver: «Estado: idle / cargando: false» y ningún producto. En F12 → **Network**, pon «Slow 4G» y toca «Mantecada»: verás `loading` un momento y luego `resolved`.

4. **Rompe y comprueba · 2 min:** en el ejemplo 3 cambia `this.id() || undefined` por `this.id()` y abre la página. Debes ver: «Estado: error» y un `404` en la consola, en vez de `idle`: se pidió `/productos/.json`. Vuelve a poner `|| undefined`.

**Si no ves eso:** en el paso 2 sale «Error:» con un mensaje sobre JSON en vez de «No existe arepa» → falta el `if (!respuesta.ok) { throw … }` del loader; sin él, falla al leer la página de Angular como JSON. En el paso 3 el estado no es `idle` → falta `|| undefined` en `params`, o el `id` no empieza vacío: `signal('')`.

### Tema 6: asReadonly() · Intermedio · 10 min

#### Explicación

`asReadonly()` devuelve una versión de **solo lectura** de un signal: muestra el mismo valor, pero no tiene `set` ni `update`. Se usa para que una clase guarde su signal como `private` (solo ella lo cambia) y entregue afuera la versión de lectura. Así los cambios pasan solo por sus métodos. Los resources también tienen `asReadonly()`.

#### Ejemplos

```animacion
a11-as-readonly
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `private` el signal escribible | Solo la clase puede cambiar la lista | Cualquier componente podría borrar el carrito |
| `asReadonly()` | Expone la lista solo para leer | La plantilla podría llamar `set` |
| Métodos públicos (`agregar`, `vaciar`) | Son la única forma de cambiar el estado | Las reglas del carrito se saltarían |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un carrito que solo se cambia por sus métodos**

Una clase `Carrito` con el signal privado y su versión de solo lectura.

`src/app/carrito.ts`

```ts
import { computed, signal } from '@angular/core';

export class Carrito {
  // private: nadie fuera de la clase puede cambiar la lista directamente
  private items = signal<string[]>([]);
  // asReadonly expone un signal de solo lectura
  lista = this.items.asReadonly();
  total = computed(() => this.items().length);

  // La única forma de cambiar la lista es por sus métodos
  agregar(nombre: string) {
    this.items.update(lista => [...lista, nombre]);
  }
}
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { Carrito } from './carrito';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Clase común con signals: no es un componente ni un servicio todavía
  carrito = new Carrito();
}
```

`src/app/app.html`

```html
<button (click)="carrito.agregar('Almojábana')">Agregar almojábana</button>
<p>Productos: {{ carrito.total() }}</p>
<p>{{ carrito.lista().join(', ') }}</p> <!-- Leer la lista de solo lectura funciona igual que un signal -->
```

Después de tocar «Agregar almojábana» dos veces:

```resultado
<button>Agregar almojábana</button>
<p>Productos: 2</p>
<p>Almojábana, Almojábana</p>
```

`private` hace que solo la clase toque `items`. Afuera se usan `lista()` y `total()` para leer, y `agregar()` para cambiar.

**Ejemplo 2 · Intentar vaciarlo desde afuera**

Un botón que quiere cambiar `lista` directamente.

`src/app/carrito.ts` y `src/app/app.ts` quedan igual que en el ejemplo 1.

`src/app/app.html`

```html
<button (click)="carrito.agregar('Almojábana')">Agregar almojábana</button>
<p>Productos: {{ carrito.total() }}</p>
<p>{{ carrito.lista().join(', ') }}</p> <!-- Error a propósito: la lista es de solo lectura y no tiene set -->
<button (click)="carrito.lista.set([])">Vaciar</button>
```

```salida
$ ng build
✘ [ERROR] TS2339: Property 'set' does not exist on type 'Signal<string[]>'. [plugin angular-compiler]

    src/app/app.html:4:31:
      4 │ <button (click)="carrito.lista.set([])">Vaciar</button>
        ╵                                ~~~

  Error occurs in the template of component App.
```

`lista` es de solo lectura: no tiene `set`.

**Ejemplo 3 · Vaciar con un método**

El arreglo: un método `vaciar()` dentro de la clase, que sí puede tocar `items`.

`src/app/app.ts` queda igual que en el ejemplo 1.

`src/app/carrito.ts`

```ts
import { computed, signal } from '@angular/core';

export class Carrito {
  private items = signal<string[]>([]);
  lista = this.items.asReadonly();
  total = computed(() => this.items().length);

  agregar(nombre: string) {
    this.items.update(lista => [...lista, nombre]);
  }

  // Para vaciar se agrega un método: el carrito controla sus propios cambios
  vaciar() {
    this.items.set([]);
  }
}
```

`src/app/app.html`

```html
<button (click)="carrito.agregar('Almojábana')">Agregar almojábana</button>
<p>Productos: {{ carrito.total() }}</p>
<p>{{ carrito.lista().join(', ') }}</p>
<!-- Se vacía por el método público, no tocando la lista -->
<button (click)="carrito.vaciar()">Vaciar</button>
```

Después de agregar dos almojábanas y tocar «Vaciar»:

```resultado
<button>Agregar almojábana</button>
<p>Productos: 0</p>
<p></p>
<button>Vaciar</button>
```

Todo cambio pasa por un método de `Carrito`.

#### Comprueba que funciona

1. Crea `src/app/carrito.ts` y copia los tres archivos del ejemplo 1. Toca «Agregar almojábana» dos veces. Debes ver: «Productos: 2» y «Almojábana, Almojábana».
2. Agrega el botón del ejemplo 2 y ejecuta `ng build`. Debes ver: `✘ [ERROR] TS2339: Property 'set' does not exist on type 'Signal<string[]>'.`
3. Copia el ejemplo 3, agrega dos almojábanas y toca «Vaciar». Debes ver: «Productos: 0» y la lista vacía.

4. **Rompe y comprueba · 2 min:** en el `carrito.ts` del ejemplo 2 cambia `lista = this.items.asReadonly();` por `lista = this.items;` y ejecuta `ng build`. Debes ver: compila sin errores, y al tocar «Vaciar» el carrito queda en 0 desde afuera. Sin `asReadonly`, el error del ejemplo 2 desaparece y cualquiera puede cambiar la lista. Vuelve a ponerlo.

**Si no ves eso:** en el paso 2 compila sin error → `lista` no tiene `.asReadonly()`; debe ser `lista = this.items.asReadonly();`. La terminal dice que `items` es privado → el HTML usa `carrito.items`; desde afuera se lee `carrito.lista()`.

### Tema 7: El error más común: leer value() con el resource en error · Básico · 10 min

#### Explicación

Mientras un resource carga, `value()` vale `undefined`. Pero si el loader falló, `value()` no devuelve `undefined`: **lanza** un error, `ResourceValueError`, y lo que estaba en esa parte de la página deja de verse. Por eso se pregunta antes: primero `error()` y luego `hasValue()`.

#### Ejemplos

```animacion
a11-resource-error
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `error()` antes que `value()` | Leer `value()` con error lanza una excepción | La página se rompe |
| `hasValue()` | Confirma que hay datos | Se leería un valor que no existe |
| Mensaje para el usuario | Explica qué pasó | La pantalla queda vacía |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El error: leer value() sin preguntar**

El mismo resource del tema 5 (con el `throw`), y un HTML que lee `value()` directamente.

`src/app/app.ts`

```ts
import { Component, resource, signal } from '@angular/core';

interface Producto {
  nombre: string;
  precio: number;
  horneado: string;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  id = signal('pan-de-bono');

  // Mismo resource del tema 5; el error está en cómo lo lee la plantilla
  producto = resource({
    params: () => this.id(),
    loader: async ({ params }) => {
      const respuesta = await fetch(`/productos/${params}.json`);
      if (!respuesta.ok) {
        throw new Error('No existe ' + params);
      }
      return (await respuesta.json()) as Producto;
    },
  });
}
```

`src/app/app.html`

```html
<button (click)="id.set('arepa')">Arepa</button>
<p>Producto: {{ producto.value()?.nombre }}</p>
```

Al abrir dice «Producto: Pan de bono». Después de tocar «Arepa»:

```resultado
<button>Arepa</button>
<p>Producto: </p>
```

El nombre desapareció y la consola (F12) muestra `ERROR ResourceValueError: Resource is currently in an error state (see Error.cause for details): No existe arepa`. El `?.` no ayuda: `value()` no devolvió `undefined`, lanzó un error.

**Ejemplo 2 · El arreglo: preguntar primero**

Primero `error()`; y `value()` solo cuando `hasValue()` es `true`.

`src/app/app.ts`

```ts
import { Component, resource, signal } from '@angular/core';

interface Producto {
  nombre: string;
  precio: number;
  horneado: string;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  id = signal('pan-de-bono');

  // Mismo resource; la plantilla corregida revisa error() antes de leer value()
  producto = resource({
    params: () => this.id(),
    loader: async ({ params }) => {
      const respuesta = await fetch(`/productos/${params}.json`);
      if (!respuesta.ok) {
        throw new Error('No existe ' + params);
      }
      return (await respuesta.json()) as Producto;
    },
  });
}
```

`src/app/app.html`

```html
<button (click)="id.set('arepa')">Arepa</button>
<!-- Leer value() cuando hay error lanza una excepción; por eso error() va primero -->
@if (producto.error()) {
  <p>Error: {{ producto.error()?.message }}</p>
} @else if (producto.hasValue()) {
  <p>{{ producto.value().nombre }}: {{ producto.value().precio }}</p>
}
```

Después de tocar «Arepa»:

```resultado
<button>Arepa</button>
<p>Error: No existe arepa</p>
```

Ya no hay error en la consola (solo el aviso del 404 del archivo) y la página explica qué pasó.

Para leer el mensaje del error: `ResourceValueError` dice que el error vino de leer el valor de un resource; `Resource is currently in an error state` dice que el resource está en estado de error; y lo que va después de `(see Error.cause for details):` es el mensaje del `Error` que lanzó tu `loader`.

#### Comprueba que funciona

1. Copia el ejemplo 1. Debes ver: «Producto: Pan de bono». Abre la consola y toca «Arepa». Debes ver: «Producto: » sin nombre y en la consola `ERROR ResourceValueError: Resource is currently in an error state`.
2. Copia el `app.html` del ejemplo 2, recarga y toca «Arepa». Debes ver: «Error: No existe arepa», y en la consola solo el aviso del 404 del archivo, sin `ResourceValueError`.

**Si no ves eso:** en el paso 1 no sale ningún error → existe un archivo `arepa.json` en `public/productos/`; bórralo o pide otro nombre. En el paso 2 sigue el `ResourceValueError` → el `@if` pregunta por `hasValue()` antes que por `error()`, o alguna línea fuera del `@if` todavía lee `value()`.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng11-untracked
pregunta: Dentro de un effect, ¿para qué sirve leer un signal con untracked()?
opciones:
- Para que el effect corra más rápido
- [x] Para leer su valor sin convertirlo en dependencia que dispare el effect
- Para borrar el signal
- Para hacerlo de solo lectura
pista: "Tracked" es seguir; "un-tracked" es no seguir.
paso: Dentro de un effect, cada signal leído normalmente se vuelve dependencia.
paso: untracked lee el valor sin crear esa dependencia.
```

```practica
id: ng11-resource
pregunta: En un resource(), ¿qué ocurre cada vez que cambia su función params?
opciones:
- No pasa nada hasta recargar la página
- [x] Vuelve a ejecutarse el loader para traer el dato otra vez
- Se borra el valor anterior para siempre
- Falla con error
pista: params dice QUÉ pedir; si cambia lo que se pide, hay que volver a pedir.
paso: params describe qué datos pedir.
paso: Al cambiar params, el loader corre de nuevo con el nuevo pedido.
```

```practica
id: ng11-readonly
pregunta: ¿Qué método entrega una versión de solo lectura de un signal para exponerlo sin dejar que lo cambien desde afuera?
texto: asReadonly()
texto: asReadonly
pista: Su nombre dice "como solo lectura".
paso: El signal escribible se guarda privado.
paso: Se expone con asReadonly(), que no permite set ni update.
```
