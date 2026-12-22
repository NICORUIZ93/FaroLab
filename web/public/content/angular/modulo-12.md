# Módulo 12: Interoperabilidad RxJS ↔ Signals

**Objetivo:** reconocer un Observable, transformarlo con los operadores más usados de RxJS y pasar de Observable a signal (y al revés) sin fugas de memoria, sabiendo cuándo conviene cada uno.

**Vienes de:** [Módulo 11: Signals avanzados](/curso/angular/11).

**Sigues con:** [Módulo 13: Change Detection y Zoneless](/curso/angular/13).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

Cada ejemplo trae el código completo de cada archivo: cópialo en tu aplicación (carpeta `src/app`, capítulo 0), guarda y tu página debe verse como el resultado.

## Aprende construyendo

### Tema 1: Observable y subscribe() · Básico · 15 min

#### Explicación

Un signal tiene un valor ahora. Un **Observable** es un **flujo** (stream): entrega valores a lo largo del tiempo, como los segundos de un reloj o las letras que alguien escribe. Viene de la librería **RxJS**, que ya trae todo proyecto de Angular. Un Observable no hace nada hasta que alguien se **suscribe** con `subscribe()`, que recibe una función: esa función se ejecuta con cada valor que llega.

#### Ejemplos

```animacion
a12-observable
```

![Captura real (ejemplo 1 del tema 1): la página muestra «Llegaron: 2500, 2200, 3000»](./figures/m12-tema1-ej1.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Observable | Un flujo de valores que llegan con el tiempo | No habría forma de representar eventos que se repiten |
| `subscribe()` | Arranca el flujo y recibe cada valor | Sin suscripción, el observable no hace nada |
| `of(…)` / `interval(…)` | Crean flujos de ejemplo: valores fijos o uno por segundo | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Tres precios que llegan uno tras otro**

`of()` crea un Observable con tres precios; `subscribe()` guarda cada uno en un signal.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { of } from 'rxjs';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  precios = signal<number[]>([]);

  constructor() {
    // of emite estos tres valores uno tras otro y termina
    of(2500, 2200, 3000)
      // subscribe es lo que arranca el flujo: sin él, of no emite nada
      .subscribe(precio => this.precios.update(lista => [...lista, precio]));
  }
}
```

`src/app/app.html`

```html
<p>Llegaron: {{ precios().join(', ') }}</p>
```

```resultado
<p>Llegaron: 2500, 2200, 3000</p>
```

La función de `subscribe()` corrió tres veces, una por precio, y cada vez agregó uno a la lista.

**Ejemplo 2 · Un valor por segundo**

`interval(1000)` entrega 0, 1, 2… uno cada segundo.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { interval } from 'rxjs';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  segundos = signal(0);

  constructor() {
    // interval emite 0, 1, 2… cada segundo y nunca termina
    interval(1000).subscribe(n => this.segundos.set(n));
  }
}
```

`src/app/app.html`

```html
<p>Segundos: {{ segundos() }}</p>
```

A los tres segundos y medio de abrir la página:

```resultado
<p>Segundos: 2</p>
```

El primer valor (0) llega al cumplirse el primer segundo; por eso a los 3,5 segundos va en 2. El número sigue subiendo mientras la página esté abierta.

#### Comprueba que funciona

1. Copia el ejemplo 1 en `src/app/app.ts` y `src/app/app.html`, guarda y, con `npm start` encendido, abre `http://localhost:4200`. Debes ver: «Llegaron: 2500, 2200, 3000».
2. Cambia al ejemplo 2, guarda y espera sin tocar nada. Debes ver: «Segundos: 2» hacia los tres segundos y medio, y el número sigue subiendo solo.

3. **Rompe y comprueba · 2 min:** en el ejemplo 1 borra la línea del `.subscribe(…)` (deja `of(2500, 2200, 3000)` sin suscribir) y guarda. Debes ver: «Llegaron:» sin ningún precio y ningún error. Un observable no emite hasta que alguien se suscribe. Vuelve a poner el `subscribe`.

**Si no ves eso:** la terminal de `npm start` marca que no encuentra `of` o `interval` → falta ese nombre en `import { ... } from 'rxjs'`. La página no cambia al guardar → el servidor quedó apagado: vuelve a ejecutar `npm start` en la carpeta del proyecto.

### Tema 2: Operadores: pipe(), map() y filter() · Básico · 15 min

#### Explicación

Un **operador** es una función de RxJS que se pone en el camino del flujo. Se ponen dentro de `pipe()`, separados por coma, y se aplican en orden. `filter()` deja pasar solo los valores que cumplen una condición; `map()` cambia cada valor que pasa por otro. Todos se importan de `rxjs`.

#### Ejemplos

```animacion
a12-map-filter
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `pipe()` | Encadena operadores entre el observable y el `subscribe` | Toda la transformación iría dentro del `subscribe` |
| `map` | Transforma cada valor | Habría que modificar los valores a mano |
| `filter` | Deja pasar solo los que cumplen | Llegarían valores que no interesan |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Solo map()**

Cada precio sube 500 pesos antes de llegar a `subscribe()`.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { map, of } from 'rxjs';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  precios = signal<number[]>([]);

  constructor() {
    of(2500, 2200, 3000)
      // pipe encadena operadores; map transforma cada valor antes de llegar al subscribe
      .pipe(map(p => p + 500))
      .subscribe(precio => this.precios.update(lista => [...lista, precio]));
  }
}
```

`src/app/app.html`

```html
<p>Llegaron: {{ precios().join(', ') }}</p>
```

```resultado
<p>Llegaron: 3000, 2700, 3500</p>
```

`map()` recibe cada precio (`p`) y deja pasar `p + 500` en su lugar.

**Ejemplo 2 · filter() y después map()**

Primero se quitan los precios de 2400 o menos; después se multiplica por 2.

`src/app/app.html` queda igual que en el ejemplo 1.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { filter, map, of } from 'rxjs';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  precios = signal<number[]>([]);

  constructor() {
    of(2500, 2200, 3000)
      // filter deja pasar solo los que cumplen; luego map duplica los que pasaron
      .pipe(filter(p => p > 2400), map(p => p * 2))
      .subscribe(precio => this.precios.update(lista => [...lista, precio]));
  }
}
```

```resultado
<p>Llegaron: 5000, 6000</p>
```

La almojábana (2200) no pasó el `filter()`. Los otros dos salieron multiplicados: 5000 y 6000.

#### Comprueba que funciona

1. Copia el ejemplo 1 (solo `map()`), guarda y abre `http://localhost:4200`. Debes ver: «Llegaron: 3000, 2700, 3500», cada precio con 500 más.
2. Cambia `app.ts` por el del ejemplo 2, guarda. Debes ver: «Llegaron: 5000, 6000». La almojábana desaparece porque no pasó el `filter()`.

3. **Rompe y comprueba · 2 min:** en el ejemplo 1 escribe `map(p => { p + 500 })` y ejecuta `ng build`. Debes ver: `TS2322: Type 'number | void' is not assignable to type 'number'.` Con llaves hace falta `return`; sin él la flecha devuelve nada. Vuelve a `p => p + 500`.

**Si no ves eso:** la página sigue mostrando los precios de antes → no guardaste `app.ts` (el nombre de la pestaña del editor tiene un punto). La terminal marca que no encuentra `filter` → agrégalo al `import { filter, map, of } from 'rxjs'`.

### Tema 3: debounceTime() y distinctUntilChanged() · Básico · 15 min

#### Explicación

En un buscador, pedir resultados con cada letra es un desperdicio. `debounceTime(300)` espera a que pasen 300 milisegundos sin valores nuevos y deja pasar solo el último. `distinctUntilChanged()` no deja pasar un valor si es igual al anterior. Juntos son la forma más común de RxJS en una aplicación Angular.

#### Ejemplos

```animacion
a12-debounce
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `debounceTime(300)` | Espera 300 ms sin cambios antes de dejar pasar el último valor | Se buscaría con cada letra |
| `distinctUntilChanged()` | Descarta un valor igual al anterior | Se repetiría la misma búsqueda |
| `toObservable(signal)` | Convierte el signal del campo en un flujo | No se podrían usar los operadores de RxJS |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Solo debounceTime()**

Un campo de búsqueda que anota cada búsqueda que de verdad se haría.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { debounceTime } from 'rxjs';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  texto = signal('');
  busquedas = signal<string[]>([]);

  constructor() {
    // toObservable convierte el signal en un flujo que emite cada valor nuevo
    toObservable(this.texto)
      // debounceTime espera 300 ms sin cambios antes de dejar pasar el último texto
      .pipe(debounceTime(300))
      .subscribe(t => this.busquedas.update(lista => [...lista, t]));
  }
}
```

`src/app/app.html`

```html
<input #campo (input)="texto.set(campo.value)" /> <!-- Cada letra actualiza el signal; el debounce decide cuándo se registra una búsqueda -->
<p>Búsquedas: {{ busquedas().length }}</p>
<ul>
  @for (b of busquedas(); track $index) {
    <li>«{{ b }}»</li>
  }
</ul>
```

Después de escribir «pan» seguido, esperar, borrar la n y volverla a poner rápido:

```resultado
<input value="pan"><p>Búsquedas: 3</p>
<ul>
<li>«»</li>
<li>«pan»</li>
<li>«pan»</li>
</ul>
```

La primera búsqueda, «», es el campo vacío al abrir. Las tres letras seguidas dieron una sola búsqueda de «pan». Pero al borrar y poner la n se buscó «pan» otra vez, aunque era lo mismo.

**Ejemplo 2 · Agregar distinctUntilChanged()**

Solo cambia el `pipe` (y el `import`).

`src/app/app.html` es el mismo del ejemplo 1.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged } from 'rxjs';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  texto = signal('');
  busquedas = signal<string[]>([]);

  constructor() {
    toObservable(this.texto)
      // distinctUntilChanged descarta un texto igual al anterior
      .pipe(debounceTime(300), distinctUntilChanged())
      .subscribe(t => this.busquedas.update(lista => [...lista, t]));
  }
}
```

Con lo mismo escrito:

```resultado
<input value="pan"><p>Búsquedas: 2</p>
<ul>
<li>«»</li>
<li>«pan»</li>
</ul>
```

La segunda «pan» era igual a la anterior y `distinctUntilChanged()` no la dejó pasar.

#### Comprueba que funciona

1. Copia el ejemplo 1, guarda y abre la página. Debes ver: «Búsquedas: 1» y en la lista ««»», la búsqueda del campo vacío al abrir.
2. Escribe «pan» seguido, espera un segundo, borra la n y vuelve a ponerla rápido. Debes ver: «Búsquedas: 3», con ««pan»» dos veces.
3. Cambia `app.ts` por el del ejemplo 2, guarda (la página se recarga) y repite lo mismo. Debes ver: «Búsquedas: 2», con ««pan»» una sola vez.

**Si no ves eso:** cada letra suma una búsqueda → escribiste demasiado despacio (más de 300 milisegundos entre letras): escribe «pan» de corrido. El contador no se mueve → el `<input>` no tiene `(input)="texto.set(campo.value)"` o le falta `#campo`.

### Tema 4: switchMap() · Intermedio · 20 min

#### Explicación

Buscar en un servidor también es un Observable: la respuesta llega después. `switchMap()` recibe cada valor (el texto) y lo **cambia** por otro Observable (la búsqueda). Si llega un texto nuevo mientras la búsqueda anterior no ha respondido, abandona la anterior. Así nunca se muestran resultados de algo que ya no está escrito. En el capítulo de HTTP la búsqueda será un pedido real.

#### Ejemplos

```animacion
a12-switchmap
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `switchMap` | Cambia a una nueva búsqueda y cancela la anterior | Llegarían resultados viejos después de los nuevos |
| `of(...).pipe(delay(...))` | Simula una respuesta que tarda | — |
| `toSignal` al final | Entrega el resultado como signal para la plantilla | La plantilla tendría que suscribirse |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un buscador con switchMap()**

`buscar()` hace de servidor: devuelve un Observable con los productos que contienen el texto, medio segundo después.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { debounceTime, delay, distinctUntilChanged, of, switchMap } from 'rxjs';

const PRODUCTOS = ['Pan de bono', 'Almojábana', 'Mantecada'];

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  texto = signal('');
  // toSignal convierte el flujo final en un signal que la plantilla puede leer
  resultados = toSignal(
    toObservable(this.texto).pipe(
      debounceTime(300),
      distinctUntilChanged(),
      // switchMap cancela la búsqueda anterior si llega un texto nuevo
      switchMap(t => this.buscar(t)),
    ),
    // Valor mientras no llega el primer resultado
    { initialValue: [] },
  );

  buscar(t: string) {
    const encontrados = PRODUCTOS.filter(p => p.toLowerCase().includes(t.toLowerCase()));
    // of + delay simula una petición al servidor que tarda medio segundo
    return of(encontrados).pipe(delay(500));
  }
}
```

`src/app/app.html`

```html
<input #campo (input)="texto.set(campo.value)" />
<ul>
  @for (p of resultados(); track p) { <!-- La plantilla solo lee el signal: no sabe nada de RxJS -->
    <li>{{ p }}</li>
  }
</ul>
```

Un momento después de abrir salen los tres productos. Después de escribir «pan»:

```resultado
<input value="pan"><ul>
<li>Pan de bono</li>
</ul>
```

`switchMap()` recibe cada texto y lo cambia por la búsqueda. `toSignal()` (tema 5) lleva el resultado a la plantilla.

**Ejemplo 2 · Cambiar de búsqueda antes de que responda**

La búsqueda ahora tarda 3 segundos. Solo cambia `delay(500)` por `delay(3000)`.

`src/app/app.html` es el mismo del ejemplo 1.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { debounceTime, delay, distinctUntilChanged, of, switchMap } from 'rxjs';

const PRODUCTOS = ['Pan de bono', 'Almojábana', 'Mantecada'];

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  texto = signal('');
  resultados = toSignal(
    toObservable(this.texto).pipe(
      debounceTime(300),
      distinctUntilChanged(),
      // Con 3 segundos de espera se nota cómo switchMap descarta las búsquedas viejas
      switchMap(t => this.buscar(t)),
    ),
    { initialValue: [] },
  );

  buscar(t: string) {
    const encontrados = PRODUCTOS.filter(p => p.toLowerCase().includes(t.toLowerCase()));
    // Único cambio frente al ejemplo 1: la búsqueda simulada tarda 3 segundos
    return of(encontrados).pipe(delay(3000));
  }
}
```

Se escribió «pan», a los 0,7 segundos se cambió por «man» y se esperaron 3,6 segundos:

```resultado
<input value="man"><ul>
<li>Mantecada</li>
</ul>
```

La búsqueda de «pan» ya había empezado, pero `switchMap()` la abandonó al llegar «man»: «Pan de bono» nunca apareció.

#### Comprueba que funciona

1. Copia el ejemplo 1, guarda y abre la página. Debes ver: un momento después, los tres productos en la lista.
2. Escribe «pan» en el campo. Debes ver: medio segundo después, solo «Pan de bono».
3. Cambia a `delay(3000)` (ejemplo 2), guarda, escribe «pan» y, antes de un segundo, cámbialo por «man». Espera unos cuatro segundos. Debes ver: solo «Mantecada»; «Pan de bono» nunca aparece.

**Si no ves eso:** aparece «Pan de bono» y luego «Mantecada» → tardaste más de 3 segundos en cambiar el texto y la primera búsqueda alcanzó a responder: cámbialo más rápido. La lista queda vacía con «pan» → revisa que `buscar()` use `toLowerCase()` en los dos lados, porque el producto empieza con mayúscula.

### Tema 5: toSignal() · Básico · 15 min

#### Explicación

`toSignal()` convierte un Observable en un signal: se suscribe por ti y guarda el último valor que llegó. Se importa de `@angular/core/rxjs-interop`. Su opción **initialValue** (valor inicial) dice cuánto vale el signal antes del primer dato. En la plantilla se lee como cualquier signal, y Angular cancela la suscripción solo cuando el componente se destruye.

#### Ejemplos

```animacion
a12-tosignal
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `toSignal(observable)` | Convierte un flujo en signal y se desuscribe solo | Habría que manejar la suscripción |
| `initialValue` | Da el valor del primer instante | El tipo incluye `undefined` |
| Lectura con `()` | Se lee como cualquier signal | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un reloj sin subscribe()**

El mismo reloj del tema 1, pero `toSignal()` se suscribe por ti.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // toSignal se suscribe solo y cancela la suscripción al destruirse el componente
  segundos = toSignal(interval(1000), { initialValue: 0 });
}
```

`src/app/app.html`

```html
<p>Segundos: {{ segundos() }}</p>
```

A los tres segundos y medio:

```resultado
<p>Segundos: 2</p>
```

Antes del primer segundo vale 0, el `initialValue`. Una línea reemplaza al signal, al constructor y al `subscribe()`.

**Ejemplo 2 · toSignal() con un operador**

Con `map()`, el signal guarda un texto en vez de un número.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { interval, map } from 'rxjs';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  texto = toSignal(
    // Los operadores se aplican antes de convertir el flujo en signal
    interval(1000).pipe(map(n => 'Van ' + (n + 1) + ' segundos')),
    { initialValue: 'Van 0 segundos' },
  );
}
```

`src/app/app.html`

```html
<p>{{ texto() }}</p>
```

A los tres segundos y medio:

```resultado
<p>Van 3 segundos</p>
```

`n + 1` corrige que `interval` empiece a contar en 0. El `initialValue` también es un texto, del mismo tipo.

#### Comprueba que funciona

1. Copia el ejemplo 1, guarda y abre la página. Debes ver: «Segundos: 0» al abrir y «Segundos: 2» hacia los tres segundos y medio.
2. Cambia al ejemplo 2, guarda y espera. Debes ver: «Van 0 segundos» al abrir y «Van 3 segundos» hacia los tres segundos y medio.

**Si no ves eso:** `ng build` o `npm start` marcan un error de tipos en el `initialValue` → en el ejemplo 2 debe ser un texto (`'Van 0 segundos'`), igual que lo que entrega el `map()`. La terminal marca que no encuentra `toSignal` → se importa de `@angular/core/rxjs-interop`, no de `@angular/core`.

### Tema 6: toObservable() · Básico · 15 min

#### Explicación

`toObservable()` hace lo contrario: convierte un signal en un Observable que entrega cada valor nuevo del signal. Sirve para aplicarle a un signal los operadores de RxJS, como `debounceTime` o `switchMap`. También se importa de `@angular/core/rxjs-interop` y se llama al crear el componente, por ejemplo en un campo de la clase.

#### Ejemplos

```animacion
a12-toobservable
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `toObservable(signal)` | Emite cada valor nuevo del signal como un flujo | No se podrían aplicar operadores de RxJS a un signal |
| Se pasa el signal, sin `()` | La función necesita el signal para vigilarlo | Con `()` recibe un número y no compila |
| Valores agrupados | Emite el último valor estable, no cada cambio intermedio | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Cada valor del signal, como flujo**

Cada cantidad nueva llega al `subscribe()`, que la anota en un historial.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  cantidad = signal(1);
  historial = signal<number[]>([]);

  constructor() {
    // Cada vez que cambia el signal, el observable emite el valor nuevo
    toObservable(this.cantidad).subscribe(c => this.historial.update(lista => [...lista, c]));
  }
}
```

`src/app/app.html`

```html
<button (click)="cantidad.set(cantidad() + 1)">Otro pan de bono</button>
<p>Historial: {{ historial().join(', ') }}</p>
```

Después de tocar el botón dos veces:

```resultado
<button>Otro pan de bono</button>
<p>Historial: 1, 2, 3</p>
```

El 1 llegó al abrir: `toObservable()` entrega también el valor que el signal tenía al empezar.

**Ejemplo 2 · Ida y vuelta**

Del signal a Observable para usar `map()`, y de vuelta a signal con `toSignal()`.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  cantidad = signal(1);
  precio = toSignal(
    // Ida y vuelta: signal → observable (con map) → signal
    toObservable(this.cantidad).pipe(map(c => c * 2500)),
    { initialValue: 2500 },
  );
}
```

`src/app/app.html`

```html
<button (click)="cantidad.set(cantidad() + 1)">Otro pan de bono</button>
<p>Pagas: {{ precio() }}</p>
```

Después de tocar el botón una vez:

```resultado
<button>Otro pan de bono</button>
<p>Pagas: 5000</p>
```

Funciona, pero para una cuenta así basta un `computed()`. `toObservable()` vale la pena cuando necesitas operadores de tiempo, como `debounceTime()`.

#### Comprueba que funciona

1. Copia el ejemplo 1, guarda y abre la página. Debes ver: «Historial: 1», el valor que el signal tenía al empezar.
2. Toca «Otro pan de bono» dos veces. Debes ver: «Historial: 1, 2, 3».
3. Cambia al ejemplo 2, guarda y toca el botón una vez. Debes ver: «Pagas: 5000».

4. **Rompe y comprueba · 2 min:** en el ejemplo 1 escribe `toObservable(this.cantidad())` y ejecuta `ng build`. Debes ver: `TS2345: Argument of type 'number' is not assignable to parameter of type 'Signal<unknown>'.` Vuelve a `toObservable(this.cantidad)`.

**Si no ves eso:** el historial empieza vacío o no crece → `toObservable()` quedó dentro de un método en vez del constructor o de un campo de la clase: debe correr al crear el componente. El botón no hace nada → revisa que diga `(click)="cantidad.set(cantidad() + 1)"`, con los paréntesis de `cantidad()`.

### Tema 7: takeUntilDestroyed() · Intermedio · 15 min

#### Explicación

Una suscripción hecha con `subscribe()` sigue viva aunque el componente se destruya: sigue gastando memoria y ejecutando código. Eso es una **fuga de memoria** (memory leak). `takeUntilDestroyed()` es un operador de Angular que corta el flujo cuando el componente se destruye. Se pone dentro de `pipe()` y, como `inject()`, solo funciona al crear el componente.

#### Ejemplos

```animacion
a12-takeuntildestroyed
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `takeUntilDestroyed()` | Cancela la suscripción al destruirse el componente | El reloj sigue en la consola después de ocultarlo |
| Contexto de inyección | Sin argumentos solo funciona en el constructor o en una propiedad | Fuera de ahí lanza `NG0203` |
| `DestroyRef` como argumento | Permite usarlo fuera del constructor | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · La fuga: el reloj sigue después de quitarlo**

Un componente `Reloj` que escribe en la consola cada segundo, y un botón en `App` que lo quita con `@if`.

`src/app/reloj.ts`

```ts
import { Component } from '@angular/core';
import { interval } from 'rxjs';

@Component({
  selector: 'app-reloj',
  template: `<p>Reloj activo</p>`,
})
export class Reloj {
  constructor() {
    // Error a propósito: nadie cancela la suscripción y el reloj sigue al ocultar el componente
    interval(1000).subscribe(n => console.log('Reloj:', n));
  }
}
```

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { Reloj } from './reloj';

@Component({
  imports: [Reloj],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Alterna para crear y destruir el reloj
  ver = signal(true);
}
```

`src/app/app.html`

```html
<button (click)="ver.set(!ver())">Mostrar u ocultar</button>
@if (ver()) { <!-- Al ocultar, el componente se destruye, pero su intervalo sigue vivo -->
  <app-reloj />
}
```

Después de tocar «Mostrar u ocultar» a los 2,5 segundos:

```resultado
<button>Mostrar u ocultar</button>
```

El reloj ya no está en la página, pero la consola sigue: `Reloj: 0`, `Reloj: 1` antes del clic, y después `Reloj: 2`, `Reloj: 3`, `Reloj: 4`… La suscripción quedó viva.

**Ejemplo 2 · El arreglo: takeUntilDestroyed()**

Solo cambia `reloj.ts`: el flujo pasa por `takeUntilDestroyed()`.

`src/app/app.ts` y `src/app/app.html` quedan igual que en el ejemplo 1.

`src/app/reloj.ts`

```ts
import { Component } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';

@Component({
  selector: 'app-reloj',
  template: `<p>Reloj activo</p>`,
})
export class Reloj {
  constructor() {
    // takeUntilDestroyed corta el flujo cuando el componente se destruye
    interval(1000).pipe(takeUntilDestroyed()).subscribe(n => console.log('Reloj:', n));
  }
}
```

Con el mismo clic a los 2,5 segundos:

```resultado
<button>Mostrar u ocultar</button>
```

La consola muestra `Reloj: 0` y `Reloj: 1`, y se queda quieta.

**Ejemplo 3 · Dónde no funciona: dentro de un método**

El reloj ahora arranca con un botón, y `takeUntilDestroyed()` se llama dentro del método.

`src/app/app.ts` y `src/app/app.html` son los mismos del ejemplo 1.

`src/app/reloj.ts`

```ts
import { Component } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';

@Component({
  selector: 'app-reloj',
  template: `<button (click)="iniciar()">Iniciar</button>`,
})
export class Reloj {
  iniciar() {
    // Error a propósito: fuera del constructor no hay contexto de inyección y takeUntilDestroyed falla
    interval(1000).pipe(takeUntilDestroyed()).subscribe(n => console.log('Reloj:', n));
  }
}
```

Después de tocar «Iniciar»:

```resultado
<button>Mostrar u ocultar</button>
<button>Iniciar</button>
```

El reloj nunca arranca y la consola muestra: `` ERROR RuntimeError: NG0203: takeUntilDestroyed() can only be used within an injection context such as a constructor, a factory function, a field initializer, or a function used with `runInInjectionContext`. `` Va en el constructor, como en el ejemplo 2.

Cuándo no hace falta: `toSignal()` se cancela solo al destruir el componente. `takeUntilDestroyed()` se necesita cuando escribes tú el `subscribe()` en un componente que puede desaparecer (con `@if` o al cambiar de página).

#### Comprueba que funciona

1. Copia el ejemplo 1 (`reloj.ts`, `app.ts` y `app.html`), guarda, abre la página y la consola del navegador (F12, pestaña Console). Debes ver: «Reloj activo» y en la consola `Reloj: 0`, `Reloj: 1`…
2. Toca «Mostrar u ocultar». Debes ver: «Reloj activo» desaparece, pero la consola sigue con `Reloj: 2`, `Reloj: 3`…: esa es la fuga.
3. Cambia `reloj.ts` por el del ejemplo 2, guarda y repite el clic. Debes ver: la consola se queda quieta en el último número.
4. Cambia `reloj.ts` por el del ejemplo 3 y toca «Iniciar». Debes ver en la consola: `ERROR RuntimeError: NG0203: takeUntilDestroyed() can only be used within an injection context…`. Vuelve al ejemplo 2.

**Si no ves eso:** la consola no muestra nada → el filtro de la consola está en «Errors»: elige «All levels» o «Default levels». La consola mezcla números de antes → toca el ícono de borrar consola y recarga con F5 antes de probar.

### Tema 8: RxJS para flujos, signals para estado · Básico · 10 min

#### Explicación

El **estado** es lo que la página recuerda ahora: cuántos panes hay en el carrito, el total. Eso va en `signal` y `computed`. Un **flujo** es algo que pasa en el tiempo: letras que se escriben, un reloj, respuestas que tardan. Eso se maneja con RxJS y, al final, se lleva a la plantilla con `toSignal()`.

#### Ejemplos

```animacion
a12-criterio
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Signals para estado | Lo que la página recuerda ahora | — |
| RxJS para flujos | Lo que pasa en el tiempo: eventos, temporizadores | — |
| `toSignal` en el borde | Une los dos mundos | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Estado y flujo en la misma página**

El carrito y su total son estado; los segundos en la tienda, un flujo.

`src/app/app.ts`

```ts
import { Component, computed, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Estado: lo que la página recuerda ahora
  cantidad = signal(0);
  total = computed(() => this.cantidad() * 2500);

  // Flujo: algo que pasa en el tiempo
  segundos = toSignal(interval(1000), { initialValue: 0 });
}
```

`src/app/app.html`

```html
<button (click)="cantidad.set(cantidad() + 1)">Agregar pan de bono</button> <!-- Botón: cambia el estado -->
<p>Total: {{ total() }}</p>
<p>Llevas {{ segundos() }} segundos en la tienda</p> <!-- Flujo convertido en signal: se lee igual que los demás -->
```

Después de agregar un pan y esperar un rato:

```resultado
<button>Agregar pan de bono</button>
<p>Total: 2500</p>
<p>Llevas 3 segundos en la tienda</p>
```

En la plantilla todo se lee igual, con paréntesis. La diferencia está en la clase: el estado se cambia con `set`; el flujo llega solo.

Para decidir, hazte estas preguntas en orden:

1. ¿Es un valor que cambia cuando alguien lo cambia (el carrito, un filtro elegido)? Va en `signal`.
2. ¿Se calcula de otros valores (el total, cuántos productos hay)? Va en `computed`.
3. ¿Importa cuándo llega, o hay que esperar, cancelar o combinar (un buscador, un reloj)? Va con RxJS y, al final, `toSignal()`.

#### Comprueba que funciona

1. Copia el ejemplo, guarda y abre la página. Debes ver: «Total: 0» y «Llevas 0 segundos en la tienda», que sube solo.
2. Toca «Agregar pan de bono» una vez. Debes ver: «Total: 2500», y el contador de segundos sigue subiendo sin que lo toques.

**Si no ves eso:** el total no cambia → el botón cambia `cantidad`, pero el HTML lee otra cosa: debe decir `{{ total() }}`. Los segundos se quedan en 0 → falta el `initialValue` o escribiste `segundos` sin paréntesis en la plantilla.

### Tema 9: El error más común: toSignal() sin initialValue · Básico · 10 min

#### Explicación

Sin `initialValue`, antes del primer dato el signal vale `undefined`. Si la plantilla hace una cuenta con él, `ng build` se niega a compilar con el error TS2532: «el objeto puede ser undefined».

#### Ejemplos

```animacion
a12-sin-inicial
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `toSignal` sin `initialValue` | El tipo queda `number \| undefined` | Las cuentas no compilan |
| `initialValue: 0` | El tipo queda `number` | — |
| Leer el mensaje de TypeScript | Dice qué tipo llegó y cuál se esperaba | Se busca el error a ciegas |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El error**

Un `toSignal()` sin `initialValue`, y una cuenta con su valor.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Error a propósito: sin initialValue el tipo es number | undefined y la cuenta no compila
  segundos = toSignal(interval(1000));
}
```

`src/app/app.html`

```html
<p>Próximo segundo: {{ segundos() + 1 }}</p>
```

```salida
$ ng build
✘ [ERROR] TS2532: Object is possibly 'undefined'. [plugin angular-compiler]

    src/app/app.html:1:23:
      1 │ <p>Próximo segundo: {{ segundos() + 1 }}</p>
        ╵                       ~~~~~~~~~~~~~~

  Error occurs in the template of component App.
```

El tipo del signal es `number | undefined`, y a `undefined` no se le puede sumar 1.

**Ejemplo 2 · El arreglo: initialValue**

Con `initialValue: 0` siempre hay un número.

`src/app/app.html` es el mismo del ejemplo 1.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // initialValue: 0 da el valor del primer instante y el tipo queda number
  segundos = toSignal(interval(1000), { initialValue: 0 });
}
```

Al abrir la página:

```resultado
<p>Próximo segundo: 1</p>
```

Compila sin error. Ahora el tipo es solo `number`.

**Ejemplo 3 · Otra salida: un valor de reemplazo con ??**

Sin `initialValue`, pero el HTML da un 0 cuando hay `undefined`.

`src/app/app.ts` queda igual que en el ejemplo 1.

`src/app/app.html`

```html
<p>Próximo segundo: {{ (segundos() ?? 0) + 1 }}</p>
```

Al abrir la página:

```resultado
<p>Próximo segundo: 1</p>
```

`??` usa lo de la derecha cuando lo de la izquierda es `undefined` o `null`.

#### Comprueba que funciona

1. Copia el ejemplo 1 y ejecuta `ng build` en la terminal, dentro de la carpeta del proyecto. Debes ver: `✘ [ERROR] TS2532: Object is possibly 'undefined'.`, que señala `segundos() + 1` en `src/app/app.html:1:23`.
2. Agrega `{ initialValue: 0 }` como en el ejemplo 2 y ejecuta `ng build` otra vez. Debes ver: el error desaparece y el build termina sin `[ERROR]`.
3. Abre la página con `npm start`. Debes ver: «Próximo segundo: 1».

**Si no ves eso:** `ng build` dice que no encuentra un `angular.json` → estás en otra carpeta: entra con `cd` a la del proyecto. Con `npm start` el error sale en la terminal y en el navegador; si solo miras el navegador y ves la página vieja, recárgala.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng12-subscribe
pregunta: Un Observable de RxJS, ¿cuándo empieza a emitir valores?
opciones:
- Al crearlo
- [x] Cuando alguien se suscribe con subscribe()
- Al importarlo
- Nunca por sí solo, siempre lo hace Angular
pista: Es "perezoso": no hace nada hasta que alguien escucha.
paso: Un Observable no ejecuta nada al declararse.
paso: Empieza a emitir cuando alguien llama subscribe().
```

```practica
id: ng12-debounce
pregunta: En un buscador, ¿qué operador espera a que el usuario deje de escribir antes de buscar?
opciones:
- map()
- filter()
- [x] debounceTime()
- switchMap()
pista: Pone un tiempo de espera sin valores nuevos.
paso: debounceTime(300) espera 300 ms sin nuevas pulsaciones.
paso: Así solo busca cuando el usuario hace una pausa.
```

```practica
id: ng12-switchmap
pregunta: Al buscar en un servidor por cada texto, ¿qué operador cancela la búsqueda anterior si llega un texto nuevo?
texto: switchMap
texto: switchMap()
pista: "Switch" = cambiar al nuevo flujo y soltar el anterior.
paso: switchMap cambia cada valor por un nuevo Observable (la búsqueda).
paso: Si llega otro valor, abandona la búsqueda anterior sin terminarla.
```
