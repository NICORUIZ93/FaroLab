# Módulo 10: Signals básicos

**Objetivo:** guardar los datos de un componente en signals, leerlos con paréntesis, cambiarlos con `set()` y `update()`, calcular datos derivados con `computed()` y reaccionar a los cambios con `effect()`, sabiendo cuándo no usarlo.

**Vienes de:** [Módulo 9: Ciclo de vida y @defer](/curso/angular/9).

**Sigues con:** [Módulo 11: Signals avanzados](/curso/angular/11).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

Cada ejemplo trae el código completo de cada archivo: cópialo en tu aplicación (carpeta `src/app`, capítulo 0), guarda y tu página debe verse como el resultado.

## Aprende construyendo

### Tema 1: signal() · Básico · 15 min

#### Explicación

Un **signal** (señal) es una caja que guarda un valor y avisa cuando ese valor cambia. Gracias al aviso, Angular sabe qué partes de la página debe volver a dibujar, sin revisar todo. Se crea con `signal(valorInicial)` y se importa de `@angular/core`. Un signal que puedes cambiar se llama **WritableSignal** (signal escribible).

#### Ejemplos

```animacion
a10-signal
```

![Captura real (ejemplo 1 del tema 1): la página muestra «Productos en el carrito: 0»](./figures/m10-tema1-ej1.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `signal(valorInicial)` | Guarda un valor que Angular vigila | La página no se entera de los cambios |
| Tipo entre `< >` | Dice qué puede guardar, sobre todo cuando arranca vacío | Una lista vacía queda como `never[]` y no acepta nada |
| Un signal por dato que cambia | Cada cambio repinta solo lo que lo lee | Habría que avisar a Angular a mano |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un signal que guarda una lista**

Un carrito que empieza vacío y muestra cuántos productos tiene.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  carrito = signal<string[]>([]); // signal<string[]>: se declara el tipo porque una lista vacía no dice qué guardará
}
```

`src/app/app.html`

```html
<p>Productos en el carrito: {{ carrito().length }}</p>
```

```resultado
<p>Productos en el carrito: 0</p>
```

`<string[]>` dice que es una lista de textos. Con la lista vacía, TypeScript no puede adivinarlo solo.

**Ejemplo 2 · El error de no decir el tipo**

El mismo carrito sin `<string[]>`, y un método que le agrega un pan.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  carrito = signal([]); // Error a propósito: sin tipo, TypeScript deduce never[] y no deja agregar textos

  agregar() {
    this.carrito.update(lista => [...lista, 'Pan de bono']);
  }
}
```

```salida
$ ng build
✘ [ERROR] TS2322: Type 'string' is not assignable to type 'never'.
    src/app/app.ts:11:44:
      11 │     this.carrito.update(lista => [...lista, 'Pan de bono']);
```

`never` es «una lista donde no cabe nada». Se arregla escribiendo el tipo: `signal<string[]>([])`.

#### Comprueba que funciona

1. Copia el ejemplo 1 y guarda. Debes ver: «Productos en el carrito: 0».
2. Copia el `app.ts` del ejemplo 2 (sin `<string[]>`) y ejecuta `ng build`. Debes ver: `✘ [ERROR] TS2322: Type 'string' is not assignable to type 'never'.`
3. Escribe `signal<string[]>([])` y ejecuta `ng build` otra vez. Debes ver: el error desaparece.

4. **Rompe y comprueba · 2 min:** en el ejemplo 1 agrega un constructor que haga `this.carrito.set('Pan de bono');` y ejecuta `ng build`. Debes ver: `TS2345: Argument of type 'string' is not assignable to parameter of type 'string[]'.` El signal guarda una lista: hay que pasar `['Pan de bono']`. Quita el constructor y compila.

**Si no ves eso:** la terminal dice que no encuentra `signal` → falta agregarlo al `import { Component, signal } from '@angular/core';`. En el paso 3 sigue el error → el tipo quedó en otro lugar; va entre `signal` y el paréntesis: `signal<string[]>([])`.

### Tema 2: Leer un signal con () · Básico · 10 min

#### Explicación

Para sacar el valor de la caja, se **llama** al signal como si fuera una función: `cantidad()`. Funciona igual en el HTML y en TypeScript (en TypeScript, con `this.` delante). Leer no cambia nada: solo entrega el valor que hay en ese momento.

#### Ejemplos

```animacion
a10-leer
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `nombre()` en la plantilla | Lee el valor y deja la plantilla suscrita a sus cambios | Se mostraría la función, no el valor |
| `this.nombre()` en TypeScript | Lee el valor dentro de la clase | Se opera con el signal y no con el número |
| Paréntesis siempre | Un signal es una función que devuelve su valor | TypeScript marca el error al hacer cuentas |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Leer en el HTML, también dentro de una cuenta**

Tres panes de bono y lo que cuestan.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Un signal es una caja con un valor; la plantilla lo lee llamándolo: cantidad()
  cantidad = signal(3);
}
```

`src/app/app.html`

```html
<p>Cantidad: {{ cantidad() }}</p>
<p>A pagar: {{ cantidad() * 2500 }}</p>
```

```resultado
<p>Cantidad: 3</p>
<p>A pagar: 7500</p>
```

`cantidad()` entrega el 3 que hay en la caja, y con él se puede hacer cualquier cuenta.

**Ejemplo 2 · Leer en TypeScript, con this**

La misma cuenta, ahora dentro de un método de la clase.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  cantidad = signal(3);

  // Un método común también puede leer signals
  aPagar() {
    // Leer el signal es llamarlo como función
    return this.cantidad() * 2500;
  }
}
```

`src/app/app.html`

```html
<p>Cantidad: {{ cantidad() }}</p>
<p>A pagar: {{ aPagar() }}</p>
```

```resultado
<p>Cantidad: 3</p>
<p>A pagar: 7500</p>
```

Dentro de la clase, el signal es una propiedad: se escribe `this.cantidad()`. En el HTML no lleva `this`.

#### Comprueba que funciona

1. Copia el ejemplo 1 y guarda. Debes ver: «Cantidad: 3» y «A pagar: 7500».
2. Copia el ejemplo 2, con el método `aPagar()`. Debes ver: lo mismo, «Cantidad: 3» y «A pagar: 7500».

3. **Rompe y comprueba · 2 min:** en el ejemplo 2 escribe `this.cantidad * 2500` (sin paréntesis) y ejecuta `ng build`. Debes ver: `TS2362: The left-hand side of an arithmetic operation must be of type 'any', 'number', 'bigint' or an enum type.` Se intentó multiplicar el signal, no su valor. Vuelve a `this.cantidad()`.

**Si no ves eso:** la terminal dice que `cantidad` no existe dentro de `aPagar` → falta el `this.`: dentro de la clase es `this.cantidad()`. La terminal marca un error de tipos en la multiplicación → falta el `()`: estás multiplicando el signal, no su valor.

### Tema 3: set() · Básico · 10 min

#### Explicación

`set(valorNuevo)` reemplaza el valor del signal por otro. No mira lo que había antes: sirve para poner un valor fijo, como reiniciar a 1 o elegir un producto. Después del `set`, todo lo que lee ese signal se actualiza solo.

#### Ejemplos

```animacion
a10-set
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `set(valor)` | Reemplaza el valor del signal | Asignar con `=` cambia el signal por un dato suelto |
| Llamarlo desde la plantilla o un método | Ambos lugares pueden cambiar el estado | — |
| Un solo repintado | Varios `set` en el mismo clic se pintan juntos | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un botón que pone un valor**

Un aviso de si la panadería está abierta, y un botón para cerrarla.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Un signal booleano: la plantilla muestra un aviso u otro según su valor
  abierta = signal(true);
}
```

`src/app/app.html`

```html
<p>¿Abierta? {{ abierta() }}</p>
<button (click)="abierta.set(false)">Cerrar</button>
```

Después de tocar «Cerrar»:

```resultado
<p>¿Abierta? false</p>
<button>Cerrar</button>
```

Antes del clic decía `true`. `set(false)` cambió el valor y la página se actualizó sola.

**Ejemplo 2 · set() dentro de un método**

Un botón que cambia el producto y su precio a la vez.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  producto = signal('Pan de bono');
  precio = signal(2500);

  // Cambiar dos signals en el mismo clic produce un solo repintado
  elegirMantecada() {
    // set reemplaza el valor por uno nuevo
    this.producto.set('Mantecada');
    this.precio.set(3000);
  }
}
```

`src/app/app.html`

```html
<h1>{{ producto() }}</h1> <!-- Cada lectura en la plantilla queda suscrita: cuando el signal cambia, se repinta -->
<p>Precio: {{ precio() }}</p>
<button (click)="elegirMantecada()">Mantecada</button>
```

Después de tocar «Mantecada»:

```resultado
<h1>Mantecada</h1>
<p>Precio: 3000</p>
<button>Mantecada</button>
```

Antes del clic decía «Pan de bono» y 2500. En un método, `set` se usa con `this`.

#### Comprueba que funciona

1. Copia el ejemplo 1. Debes ver: «¿Abierta? true». Toca «Cerrar». Debes ver: «¿Abierta? false».
2. Copia el ejemplo 2. Debes ver: «Pan de bono» y «Precio: 2500». Toca «Mantecada». Debes ver: «Mantecada» y «Precio: 3000», los dos a la vez.

3. **Rompe y comprueba · 2 min:** en el ejemplo 1 escribe `(click)="abierta = false"` y ejecuta `ng build`. Debes ver: `TS2322: Type 'boolean' is not assignable to type 'WritableSignal<boolean>'.` Con `=` se reemplazaría el signal por un booleano. Vuelve a `abierta.set(false)`.

**Si no ves eso:** la terminal dice que `set` no existe → escribiste `abierta().set(false)`; el `set` va sobre el signal, sin paréntesis: `abierta.set(false)`. En el paso 2 no cambia nada → el `(click)` llama a otro nombre; debe ser `elegirMantecada()`, igual que el método.

### Tema 4: update() · Básico · 10 min

#### Explicación

`update(fn)` calcula el valor nuevo a partir del anterior. Recibe una **función flecha**: le llega el valor actual y devuelve el siguiente, como `n => n + 1`. Se usa cuando el cambio depende de lo que ya había: sumar uno, quitar uno, agregar a una lista.

#### Ejemplos

```animacion
a10-update
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `update(fn)` | Calcula el valor nuevo a partir del actual | Habría que leer, calcular y luego `set` |
| Flecha de una línea (`n => n + 1`) | Devuelve el resultado sin `return` | Con llaves y sin `return`, devuelve `undefined` |
| Lista nueva (`[...lista, x]`) | El signal detecta el cambio | Con `push` no se entera |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Sumar uno**

Un botón que agrega un pan cada vez que lo tocas.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Valor inicial 1; update lo cambia a partir del anterior
  cantidad = signal(1);
}
```

`src/app/app.html`

```html
<p>Cantidad: {{ cantidad() }}</p>
<button (click)="cantidad.update(n => n + 1)">Uno más</button>
```

Después de tocar «Uno más» dos veces:

```resultado
<p>Cantidad: 3</p>
<button>Uno más</button>
```

`n` es el valor que había (1, luego 2) y `n + 1` es el nuevo.

**Ejemplo 2 · Restar, sin bajar de 1**

Se agrega un botón que quita un pan, pero la cantidad nunca baja de 1.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  cantidad = signal(1);

  // Lógica más larga: mejor en un método que en la plantilla
  unoMenos() {
    // Math.max impide bajar de 1
    this.cantidad.update(n => Math.max(n - 1, 1));
  }
}
```

`src/app/app.html`

```html
<p>Cantidad: {{ cantidad() }}</p>
<button (click)="cantidad.update(n => n + 1)">Uno más</button> <!-- update recibe el valor actual y devuelve el nuevo -->
<button (click)="unoMenos()">Uno menos</button>
```

Después de tocar «Uno más» una vez y «Uno menos» tres veces:

```resultado
<p>Cantidad: 1</p>
<button>Uno más</button>
<button>Uno menos</button>
```

`Math.max(a, b)` devuelve el mayor de los dos números: cuando `n - 1` da 0, gana el 1.

**Ejemplo 3 · update() con una lista**

Un carrito al que cada clic le agrega una almojábana.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // La lista se reemplaza por una nueva en cada clic, nunca se modifica en su lugar
  carrito = signal<string[]>([]);
}
```

`src/app/app.html`

```html
<button (click)="carrito.update(lista => [...lista, 'Almojábana'])">Agregar</button>
<p>Carrito: {{ carrito().join(', ') }}</p>
```

Después de tocar «Agregar» dos veces:

```resultado
<button>Agregar</button>
<p>Carrito: Almojábana, Almojábana</p>
```

`[...lista, 'Almojábana']` arma una lista nueva: copia lo que había y pone la almojábana al final. `join(', ')` une la lista en un texto separado por comas.

#### Comprueba que funciona

1. Copia el ejemplo 1 y toca «Uno más» dos veces. Debes ver: «Cantidad: 3».
2. Copia el ejemplo 2. Toca «Uno más» una vez y «Uno menos» tres veces. Debes ver: «Cantidad: 1»: nunca baja de 1.
3. Copia el ejemplo 3 y toca «Agregar» dos veces. Debes ver: «Carrito: Almojábana, Almojábana».

4. **Rompe y comprueba · 2 min:** en el ejemplo 1 escribe `cantidad.update(n => { n + 1 })` y ejecuta `ng build`. Debes ver: `TS2322: Type 'undefined' is not assignable to type 'number'.` y `NG5002: Parser Error: Multi-line arrow functions are not supported.` Vuelve a `n => n + 1`.

**Si no ves eso:** en el paso 2 la cantidad llega a 0 o a negativos → falta el `Math.max(…, 1)` en `unoMenos()`. En el paso 3 la terminal marca un error en la flecha → faltan los corchetes del arreglo nuevo: `lista => [...lista, 'Almojábana']`.

### Tema 5: computed() · Básico · 15 min

#### Explicación

Un **computed** (calculado) es un signal de solo lectura cuyo valor sale de otros signals: `computed(() => this.precio() * this.cantidad())`. Angular anota qué signals leyó y lo recalcula solo cuando alguno cambia. No tiene `set` ni `update`: nadie lo cambia a mano.

#### Ejemplos

```animacion
a10-computed
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `computed(() => …)` | Deriva un valor de otros signals y se recalcula solo | Habría que actualizar el total cada vez |
| Solo lectura | No tiene `set`: nadie puede ponerle un valor equivocado | El total podría quedar distinto de la cantidad |
| Memoria del resultado | Solo recalcula si cambió algo de lo que lee | Se recalcularía en cada revisión |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un total calculado**

El total sale del precio por la cantidad, y se recalcula solo.

`src/app/app.ts`

```ts
import { Component, computed, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  precio = signal(2500);
  cantidad = signal(1);
  // computed: valor derivado que se recalcula solo cuando cambia precio o cantidad
  total = computed(() => this.precio() * this.cantidad());
}
```

`src/app/app.html`

```html
<p>Cantidad: {{ cantidad() }}</p>
<p>Total: {{ total() }}</p> <!-- total() se lee como cualquier signal, pero no se puede modificar con set -->
<button (click)="cantidad.update(n => n + 1)">Uno más</button>
```

Después de tocar «Uno más» una vez:

```resultado
<p>Cantidad: 2</p>
<p>Total: 5000</p>
<button>Uno más</button>
```

El botón solo cambia la cantidad. Nadie toca el total: pasó de 2500 a 5000 porque leyó `cantidad()`.

**Ejemplo 2 · Un sí o un no calculado**

Un mensaje de descuento que aparece al llevar 6 panes o más.

`src/app/app.ts`

```ts
import { Component, computed, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  cantidad = signal(5);
  // computed también sirve para condiciones: verdadero desde 6 unidades
  hayDescuento = computed(() => this.cantidad() >= 6);
}
```

`src/app/app.html`

```html
<p>Cantidad: {{ cantidad() }}</p>
@if (hayDescuento()) { <!-- La plantilla solo pregunta; la regla de negocio vive en el componente -->
  <p>¡Media docena con descuento!</p>
}
<button (click)="cantidad.update(n => n + 1)">Uno más</button>
```

Empieza en 5, sin mensaje. Después de tocar «Uno más»:

```resultado
<p>Cantidad: 6</p>
<p>¡Media docena con descuento!</p>
<button>Uno más</button>
```

Un computed puede dar cualquier tipo de dato. Aquí da `true` o `false`, y el `@if` lo usa.

#### Comprueba que funciona

1. Copia el ejemplo 1. Debes ver: «Cantidad: 1» y «Total: 2500». Toca «Uno más». Debes ver: «Cantidad: 2» y «Total: 5000».
2. Copia el ejemplo 2. Debes ver: «Cantidad: 5» y ningún mensaje. Toca «Uno más». Debes ver: «Cantidad: 6» y «¡Media docena con descuento!».

3. **Rompe y comprueba · 2 min:** en el `app.html` del ejemplo 1 escribe `total.set(0)` en un botón y ejecuta `ng build`. Debes ver: `TS2339: Property 'set' does not exist on type 'Signal<number>'.` Un computed solo se lee. Quita esa línea.

**Si no ves eso:** la terminal dice que no encuentra `computed` → falta en el `import` de `@angular/core`. La terminal marca un error de tipos dentro del `computed` → escribiste `this.cantidad` sin paréntesis; un computed lee sus signals con `()`.

### Tema 6: effect() · Intermedio · 15 min

#### Explicación

Un **effect** (efecto) es una función que Angular ejecuta una vez al empezar y otra vez cada vez que cambia algún signal que leyó. Se escribe en el constructor. Sirve para **efectos secundarios**: cosas fuera de la página, como escribir en la consola o guardar en `localStorage`, la memoria del navegador que sobrevive al recargar.

#### Ejemplos

```animacion
a10-effect
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `effect(() => …)` | Corre cuando cambia un signal que lee | No habría forma de reaccionar con efectos externos |
| Leer el signal dentro | Así el effect sabe de qué depende | Si no lee nada, corre una vez y nunca más |
| Uso correcto: algo externo | Consola, `localStorage`, servidor | Usado para copiar valores crea errores difíciles |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Escribir en la consola en cada cambio**

Un effect que anota la cantidad cada vez que cambia.

`src/app/app.ts`

```ts
import { Component, effect, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  cantidad = signal(1);

  constructor() {
    // effect corre una vez al crearse y otra cada vez que cambia un signal que lee
    effect(() => {
      console.log('Cantidad ahora: ' + this.cantidad());
    });
  }
}
```

`src/app/app.html`

```html
<p>Cantidad: {{ cantidad() }}</p>
<button (click)="cantidad.update(n => n + 1)">Uno más</button>
```

Después de tocar «Uno más» dos veces:

```resultado
<p>Cantidad: 3</p>
<button>Uno más</button>
```

La consola (F12) tiene tres líneas: `Cantidad ahora: 1` (al abrir), `Cantidad ahora: 2` y `Cantidad ahora: 3`.

**Ejemplo 2 · Recordar la cantidad al recargar**

El effect guarda la cantidad en `localStorage`, y el signal empieza con lo guardado.

`src/app/app.html` queda igual que en el ejemplo 1.

`src/app/app.ts`

```ts
import { Component, effect, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Valor inicial guardado en el navegador; si no hay, arranca en 1
  cantidad = signal(Number(localStorage.getItem('cantidad') ?? 1));

  constructor() {
    // effect sincroniza con algo externo (localStorage): ese es su uso correcto
    effect(() => {
      localStorage.setItem('cantidad', String(this.cantidad()));
    });
  }
}
```

Después de tocar «Uno más» dos veces y recargar la página con F5:

```resultado
<p>Cantidad: 3</p>
<button>Uno más</button>
```

`getItem` devuelve lo guardado, o `null` la primera vez; con `?? 1` empieza en 1. `String(…)` y `Number(…)` pasan de número a texto y de vuelta, porque `localStorage` solo guarda textos.

#### Comprueba que funciona

1. Copia el ejemplo 1, abre la consola con F12 y toca «Uno más» dos veces. Debes ver: `Cantidad ahora: 1`, `Cantidad ahora: 2` y `Cantidad ahora: 3`.
2. Copia el `app.ts` del ejemplo 2, toca «Uno más» dos veces y recarga con F5. Debes ver: «Cantidad: 3», no 1: el valor se guardó en `localStorage`.

3. **Rompe y comprueba · 2 min:** en el ejemplo 1 pon `return;` como primera línea dentro del `effect`, guarda y toca «Uno más» dos veces. Debes ver: «Cantidad: 3» en la página y ningún `Cantidad ahora:` en la consola. El effect ya no lee `cantidad()`, así que no tiene de qué depender. Quita el `return;` y vuelven los tres mensajes.

**Si no ves eso:** en el paso 2 al recargar vuelve a 1 → el `effect` está fuera del constructor o no lee `this.cantidad()`; así nunca guarda. Para empezar de cero, en F12 → **Application** → **Local Storage** borra la clave `cantidad`. En el paso 1 solo sale la primera línea → el botón cambia otro signal; revisa que diga `cantidad.update(…)`.

### Tema 7: Cuándo no usar effect() · Intermedio · 10 min

#### Explicación

Un effect que copia un signal en otro funciona, pero es una trampa: el dato copiado se puede cambiar a mano y quedar mal, y el código es más largo. La regla: si el dato **se calcula** de otros signals, va en un `computed()`. El `effect()` queda para lo que sale de Angular, como la consola o `localStorage`.

#### Ejemplos

```animacion
a10-effect-mal
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Valor derivado con `effect` + `set` | Copia un valor en otro signal | Alguien puede escribir el copiado y desincronizarlo |
| `computed` en su lugar | El valor derivado no se puede escribir | — |
| Regla práctica | `computed` para calcular; `effect` para hablar con el exterior | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El total copiado con un effect (así no)**

Un total que un effect copia, y un botón que lo daña.

`src/app/app.ts`

```ts
import { Component, effect, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  cantidad = signal(1);
  // Error de diseño a propósito: un valor derivado guardado en un signal normal se puede desincronizar
  total = signal(0);

  constructor() {
    effect(() => {
      // Copiar valores con effect funciona… hasta que alguien escribe total directamente
      this.total.set(this.cantidad() * 2500);
    });
  }
}
```

`src/app/app.html`

```html
<p>Cantidad: {{ cantidad() }}</p>
<p>Total: {{ total() }}</p>
<button (click)="total.set(99)">Dañar</button> <!-- Este botón demuestra el problema: total deja de coincidir con la cantidad -->
```

Después de tocar «Dañar»:

```resultado
<p>Cantidad: 1</p>
<p>Total: 99</p>
<button>Dañar</button>
```

Un pan de bono no cuesta 99. Como `total` es un signal normal, cualquiera puede cambiarlo y quedar mal.

**Ejemplo 2 · El mismo total con computed (así sí)**

Una sola línea, sin constructor.

`src/app/app.ts`

```ts
import { Component, computed, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  cantidad = signal(1);
  // Con computed, total no tiene set: nadie puede dañarlo desde afuera
  total = computed(() => this.cantidad() * 2500);
}
```

`src/app/app.html`

```html
<p>Cantidad: {{ cantidad() }}</p>
<p>Total: {{ total() }}</p> <!-- El total siempre coincide con la cantidad -->
<button (click)="cantidad.update(n => n + 1)">Uno más</button>
```

Después de tocar «Uno más»:

```resultado
<p>Cantidad: 2</p>
<p>Total: 5000</p>
<button>Uno más</button>
```

El total siempre sale de la cantidad. Un botón con `total.set(99)` ni siquiera compila: un computed no tiene `set`.

Hay un tercer caso: un dato que depende de otro pero que la persona también cambia, como la cantidad que vuelve a 1 al cambiar de producto. Tampoco va en `effect`: es `linkedSignal()`, del capítulo 11.

#### Comprueba que funciona

1. Copia el ejemplo 1 y toca «Dañar». Debes ver: «Cantidad: 1» y «Total: 99»: el total copiado quedó mal.
2. Copia el ejemplo 2 y toca «Uno más». Debes ver: «Cantidad: 2» y «Total: 5000».

**Si no ves eso:** en el paso 2 sigue el botón «Dañar» → copiaste solo el `app.ts`; el `app.html` del ejemplo 2 también cambia y trae «Uno más». En el paso 1 el total no se daña → el botón no dice `total.set(99)`. La terminal dice que no encuentra `computed` → agrégalo al `import` de `@angular/core`.

### Tema 8: El error más común: olvidar los paréntesis o mutar un arreglo · Básico · 15 min

#### Explicación

Hay dos errores típicos. El primero es escribir `{{ cantidad }}` sin paréntesis: se muestra el signal mismo y no su valor. El segundo es **mutar** (cambiar por dentro) un arreglo con `carrito().push(…)`: el arreglo cambia, pero el signal no avisa porque sigue siendo el mismo arreglo, y lo que depende de él queda viejo.

#### Ejemplos

```animacion
a10-mutar
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Paréntesis al leer | `cantidad()` entrega el número | Sin ellos se ve el texto de la función en la página |
| `push` modifica la lista por dentro | El signal sigue guardando la misma lista | Angular no repinta |
| `update` con lista nueva | Crea otra lista y el signal avisa | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Olvidar los paréntesis**

La cantidad en el HTML, sin `()`.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // La plantilla de este ejemplo olvida los paréntesis al leer el signal
  cantidad = signal(1);
}
```

`src/app/app.html`

```html
<p>Cantidad: {{ cantidad }}</p>
```

```salida
$ ng build
▲ [WARNING] NG8109: cantidad is a function and should be invoked: cantidad()}. Find more at https://v22.angular.dev/extended-diagnostics/NG8109 [plugin angular-compiler]

    src/app/app.html:1:16:
      1 │ <p>Cantidad: {{ cantidad }}</p>
        ╵                 ~~~~~~~~

  Warning occurs in the template of component App.
```

Es un aviso (warning), no un error: compila igual. Con `npm start`, la página muestra «Cantidad: [Signal (cantidad): 1]», el signal mismo y no su valor. Se arregla con `{{ cantidad() }}`.

**Ejemplo 2 · Mutar el arreglo con push()**

Un carrito que se cambia por dentro, y un computed que cuenta sus productos.

`src/app/app.ts`

```ts
import { Component, computed, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  carrito = signal<string[]>([]);
  cuantos = computed(() => this.carrito().length);

  // Error a propósito: push cambia la lista por dentro y el signal no se entera
  agregar() {
    // cuantos queda en 0 porque el signal sigue guardando la misma lista
    this.carrito().push('Pan de bono');
  }
}
```

`src/app/app.html`

```html
<button (click)="agregar()">Agregar pan de bono</button>
<p>En el carrito: {{ cuantos() }}</p>
```

Después de tocar «Agregar pan de bono» dos veces:

```resultado
<button>Agregar pan de bono</button>
<p>En el carrito: 0</p>
```

El arreglo sí tiene dos panes, pero sigue siendo el mismo arreglo: el signal no avisó y el computed se quedó en 0. No sale ningún error.

**Ejemplo 3 · El arreglo: update() con un arreglo nuevo**

Solo cambia la línea de `agregar()`.

`src/app/app.html` queda igual que en el ejemplo 2.

`src/app/app.ts`

```ts
import { Component, computed, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  carrito = signal<string[]>([]);
  cuantos = computed(() => this.carrito().length);

  agregar() {
    // Lista nueva con update: el signal detecta el cambio y cuantos se recalcula
    this.carrito.update(lista => [...lista, 'Pan de bono']);
  }
}
```

Después de tocar «Agregar pan de bono» dos veces:

```resultado
<button>Agregar pan de bono</button>
<p>En el carrito: 2</p>
```

Ahora el signal recibe un arreglo nuevo, avisa, y el computed cuenta 2.

#### Comprueba que funciona

1. Copia el ejemplo 1 y ejecuta `ng build`. Debes ver: `▲ [WARNING] NG8109: cantidad is a function and should be invoked`, y en la página «Cantidad: [Signal (cantidad): 1]».
2. Cambia a `{{ cantidad() }}`. Debes ver: «Cantidad: 1» y ningún aviso.
3. Copia el ejemplo 2 y toca «Agregar pan de bono» dos veces. Debes ver: «En el carrito: 0», sin ningún error. Cambia `agregar()` por la del ejemplo 3 y repite: «En el carrito: 2».

**Si no ves eso:** en el paso 3 el número sí sube con `push` → estás viendo el ejemplo 3 porque no guardaste el cambio; revisa que `agregar()` diga `this.carrito().push('Pan de bono')`. Con `update` la terminal marca un error de tipos → escribiste `lista.push(…)`, que devuelve un número; `update` debe devolver un arreglo nuevo: `[...lista, 'Pan de bono']`.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng10-leer
pregunta: Si cantidad es un signal, ¿cómo se obtiene su valor actual?
texto: cantidad()
pista: Un signal se llama como si fuera una función.
paso: Para leer un signal se le ponen paréntesis.
paso: Queda cantidad().
```

```practica
id: ng10-update
pregunta: Para sumar 1 al valor que YA tiene un signal, ¿qué método usas?
opciones:
- set(), porque pone un valor fijo
- [x] update(), porque calcula el nuevo valor a partir del anterior
- effect()
- computed()
pista: Uno reemplaza sin mirar lo anterior; el otro parte del valor previo.
paso: set reemplaza el valor sin mirar el anterior.
paso: Como sumar 1 depende del valor previo, se usa update(n => n + 1).
```

```practica
id: ng10-computed
pregunta: Un valor que se calcula a partir de otros signals (como el total del carrito), ¿cómo se declara?
opciones:
- Con un signal aparte que actualizas a mano
- [x] Con computed(), que se recalcula solo
- Con una variable normal
- Con set() en cada cambio
pista: No se guarda aparte: se deriva.
paso: Lo derivado no se duplica en otro signal.
paso: Se declara con computed(), que se recalcula al cambiar sus fuentes.
```
