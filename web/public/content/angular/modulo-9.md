# Módulo 9: Ciclo de vida y @defer

**Objetivo:** ejecutar código en el momento justo de la vida de un componente (al nacer, al dibujarse y antes de desaparecer) y cargar partes de la página solo cuando hacen falta con `@defer`.

**Vienes de:** [Módulo 8: Comunicación entre componentes](/curso/angular/8).

**Sigues con:** [Módulo 10: Signals básicos](/curso/angular/10).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

Cada ejemplo trae el código completo de cada archivo: cópialo en tu aplicación (carpeta `src/app`, capítulo 0), guarda y tu página debe verse como el resultado.

## Aprende construyendo

### Tema 1: ngOnInit · Básico · 15 min

#### Explicación

Un componente tiene un **ciclo de vida** (lifecycle): nace, se dibuja, cambia y al final se destruye. Angular avisa en cada momento llamando métodos con nombres fijos, los **hooks** (ganchos). `ngOnInit` se llama una sola vez, después de que el padre pasó los inputs: es el lugar para el código de arranque que necesita esos datos.

#### Ejemplos

```animacion
a09-ngoninit
```

![Captura real (ejemplo 1 del tema 1): la página muestra «Pan de bono · Almojábana»](./figures/m09-tema1-ej1.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ngOnInit()` | Corre una vez, cuando los inputs ya tienen su valor | En el constructor los inputs aún no se pueden leer |
| `implements OnInit` | Hace que TypeScript revise que el método exista con el nombre exacto | Un error de escritura deja el método sin ejecutarse |
| `console.log` | Muestra en F12 cuándo corre cada cosa | No se ve el orden real |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Escribir en la consola al arrancar**

Un `Producto` que, al arrancar, escribe su nombre en la consola. App pone dos. Crea el hijo con `ng g c producto`.

`src/app/producto/producto.ts`

```ts
import { Component, OnInit, input } from '@angular/core';

@Component({
  selector: 'app-producto',
  templateUrl: './producto.html',
})
// implements OnInit obliga a escribir ngOnInit sin errores de nombre
export class Producto implements OnInit {
  nombre = input.required<string>();

  // ngOnInit corre una vez, cuando los inputs ya tienen valor
  ngOnInit() {
    console.log('Listo: ' + this.nombre());
  }
}
```

`src/app/producto/producto.html`

```html
<p>{{ nombre() }}</p>
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { Producto } from './producto/producto';

@Component({
  selector: 'app-root',
  imports: [Producto], // El padre solo dibuja productos; los mensajes salen del hijo
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<app-producto nombre="Pan de bono" />
<app-producto nombre="Almojábana" />
```

```resultado
<p>Pan de bono</p>
<p>Almojábana</p>
```

La consola (F12) muestra `Listo: Pan de bono` y `Listo: Almojábana`: `ngOnInit` corrió una vez en cada producto, con el nombre ya puesto. `implements OnInit` es opcional, pero ayuda a no escribir mal el nombre del método.

**Ejemplo 2 · Ver el orden: primero el constructor**

Se agrega un constructor que también escribe en la consola.

`src/app/producto/producto.ts`

```ts
import { Component, OnInit, input } from '@angular/core';

@Component({
  selector: 'app-producto',
  templateUrl: './producto.html',
})
export class Producto implements OnInit {
  nombre = input.required<string>();

  // El constructor corre antes: aquí los inputs todavía no se pueden leer
  constructor() {
    console.log('Creando un producto');
  }

  // ngOnInit corre después del constructor, con el nombre ya disponible
  ngOnInit() {
    console.log('Listo: ' + this.nombre());
  }
}
```

Los demás archivos quedan igual que en el ejemplo 1.

```resultado
<p>Pan de bono</p>
<p>Almojábana</p>
```

La consola muestra, en este orden: `Creando un producto`, `Creando un producto`, `Listo: Pan de bono` y `Listo: Almojábana`. Primero Angular crea los dos; después, con los inputs ya puestos, corre `ngOnInit` de cada uno.

#### Comprueba que funciona

1. Ejecuta `ng g c producto`, copia los cuatro archivos del ejemplo 1 y abre la consola con F12. Debes ver: `Listo: Pan de bono` y `Listo: Almojábana`.
2. Copia el `producto.ts` del ejemplo 2 y recarga con F5. Debes ver, en este orden: `Creando un producto`, `Creando un producto`, `Listo: Pan de bono` y `Listo: Almojábana`.

3. **Rompe y comprueba · 2 min:** en `producto.ts` escribe `ngOnInt()` (sin la i) y ejecuta `ng build`. Debes ver: `TS2420: Class 'Producto' incorrectly implements interface 'OnInit'.` Gracias a `implements OnInit`, el error de escritura sale al compilar. Corrige el nombre y compila.

**Si no ves eso:** la consola no muestra nada → estás en otra pestaña de F12; abre **Console**. Sale la página pero nunca el `Listo` → escribiste mal el método (por ejemplo `ngOninit`); con `implements OnInit` la terminal te marca el nombre equivocado.

### Tema 2: ngOnDestroy · Básico · 15 min

#### Explicación

`ngOnDestroy` se llama justo antes de que Angular quite el componente de la página: cuando un `@if` se vuelve falso o cuando cambias de ruta. Sirve para limpiar lo que el componente dejó andando, como un reloj de `setInterval`. Si no se limpia, sigue funcionando en segundo plano: eso se llama **fuga de memoria** (memory leak).

#### Ejemplos

```animacion
a09-ngondestroy
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ngOnDestroy()` | Corre justo antes de quitar el componente | Lo que el componente dejó corriendo sigue vivo |
| `clearInterval` | Detiene el reloj | El reloj sigue contando aunque la oferta ya no esté |
| `implements OnDestroy` | Solo ayuda a TypeScript; Angular llama el método por su nombre | Quitarlo no cambia qué hace, pero se pierde la revisión del nombre |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un aviso al quitar el componente**

Una `Oferta` que App muestra dentro de un `@if`, con un botón para cerrarla. Créala con `ng g c oferta`.

`src/app/oferta/oferta.ts`

```ts
import { Component, OnDestroy } from '@angular/core';

@Component({
  selector: 'app-oferta',
  templateUrl: './oferta.html',
})
export class Oferta implements OnDestroy {
  // ngOnDestroy corre justo antes de quitar el componente de la página
  ngOnDestroy() {
    console.log('Oferta cerrada');
  }
}
```

`src/app/oferta/oferta.html`

```html
<p>Hoy: almojábana a 2000</p>
```

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { Oferta } from './oferta/oferta';

@Component({
  selector: 'app-root',
  imports: [Oferta],
  templateUrl: './app.html',
})
export class App {
  verOferta = signal(true); // Al ponerlo en false, el @if quita la oferta y se dispara su ngOnDestroy
}
```

`src/app/app.html`

```html
@if (verOferta()) { <!-- Si la condición pasa a falso, Angular destruye el componente -->
  <app-oferta />
}
<button (click)="verOferta.set(false)">Cerrar oferta</button>
```

Después de tocar «Cerrar oferta»:

```resultado
<button>Cerrar oferta</button>
```

La oferta salió de la página y la consola dice `Oferta cerrada`: Angular llamó `ngOnDestroy` justo antes de quitarla.

**Ejemplo 2 · Un reloj que nadie detiene**

La oferta ahora cuenta los segundos con `setInterval`, que repite una función cada 1000 milisegundos.

`src/app/oferta/oferta.ts`

```ts
import { Component, OnInit, signal } from '@angular/core';

@Component({
  selector: 'app-oferta',
  templateUrl: './oferta.html',
})
export class Oferta implements OnInit {
  segundos = signal(60);

  ngOnInit() {
    // Error a propósito: el intervalo no se detiene al cerrar la oferta y sigue contando
    setInterval(() => {
      this.segundos.update(s => s - 1);
      console.log('Quedan ' + this.segundos());
    }, 1000);
  }
}
```

`src/app/oferta/oferta.html`

```html
<p>Almojábana a 2000. Quedan {{ segundos() }} segundos</p>
```

`src/app/app.ts` y `src/app/app.html` quedan igual que en el ejemplo 1.

A los 2 segundos de abrir la página:

```resultado
<p>Almojábana a 2000. Quedan 58 segundos</p>
<button>Cerrar oferta</button>
```

Después de tocar «Cerrar oferta»:

```resultado
<button>Cerrar oferta</button>
```

La oferta ya no está, pero la consola sigue: `Quedan 59`, `Quedan 58`, y después del clic `Quedan 57`, `Quedan 56`, `Quedan 55`… El reloj quedó vivo: es una fuga.

**Ejemplo 3 · Detener el reloj en ngOnDestroy**

Se guarda el número del reloj y se detiene con `clearInterval` en `ngOnDestroy`.

`src/app/oferta/oferta.ts`

```ts
import { Component, OnDestroy, OnInit, signal } from '@angular/core';

@Component({
  selector: 'app-oferta',
  templateUrl: './oferta.html',
})
export class Oferta implements OnInit, OnDestroy {
  segundos = signal(60);
  // Guarda el número del intervalo para poder detenerlo después
  private reloj = 0;

  ngOnInit() {
    this.reloj = setInterval(() => {
      this.segundos.update(s => s - 1);
      console.log('Quedan ' + this.segundos());
    }, 1000);
  }

  ngOnDestroy() {
    // Detener el intervalo evita trabajo y fugas de memoria tras destruir el componente
    clearInterval(this.reloj);
    console.log('Oferta cerrada');
  }
}
```

Los demás archivos quedan igual que en el ejemplo 2.

Después de esperar 2 segundos y tocar «Cerrar oferta»:

```resultado
<button>Cerrar oferta</button>
```

La consola muestra `Quedan 59`, `Quedan 58`, `Oferta cerrada` y no cuenta más. `setInterval` devuelve un número que identifica al reloj; `clearInterval` usa ese número para detenerlo.

#### Comprueba que funciona

1. Ejecuta `ng g c oferta`, copia los archivos del ejemplo 1 y toca «Cerrar oferta». Debes ver: la oferta desaparece y la consola dice `Oferta cerrada`.
2. Copia el `oferta.ts` y el `oferta.html` del ejemplo 2, recarga y espera 2 segundos. Debes ver: «Almojábana a 2000. Quedan 58 segundos». Toca «Cerrar oferta»: la consola sigue con `Quedan 57`, `Quedan 56`… Esa es la fuga.
3. Copia el `oferta.ts` del ejemplo 3, recarga, espera 2 segundos y cierra. Debes ver: `Quedan 59`, `Quedan 58`, `Oferta cerrada` y nada más.

4. **Rompe y comprueba · 2 min:** en el `oferta.ts` del ejemplo 1 quita `implements OnDestroy` (deja el método) y toca «Cerrar oferta». Debes ver: en la consola, `Oferta cerrada`, igual que antes: Angular llama `ngOnDestroy` por su nombre. Si además escribieras mal el nombre, nadie te avisaría; por eso conviene dejar `implements OnDestroy`.

**Si no ves eso:** la consola sigue contando en el paso 3 → falta `clearInterval(this.reloj)` en `ngOnDestroy`, o no guardas el número: debe ser `this.reloj = setInterval(…)`. Sigue contando aunque cerraste la oferta y el `ngOnDestroy` está bien → es el reloj del paso 2, que nadie detuvo; recarga con F5 y repite.

### Tema 3: DestroyRef · Intermedio · 15 min

#### Explicación

**DestroyRef** es otra forma de recibir el aviso de destrucción. Se pide con `inject(DestroyRef)` y con `onDestroy(() => …)` se registra la limpieza. La ventaja: arrancar el reloj y su limpieza quedan juntos, en el mismo sitio. Para suscripciones de **RxJS**, la librería de flujos de datos que trae Angular, el atajo es `takeUntilDestroyed()`.

#### Ejemplos

```animacion
a09-destroyref
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `inject(DestroyRef)` | Da acceso al momento en que se destruye el componente | Habría que escribir `ngOnDestroy` aparte |
| `onDestroy(() => …)` | Registra la limpieza junto al código que la necesita | La limpieza queda lejos y se olvida |
| `takeUntilDestroyed()` | Corta un observable al destruirse el componente | La suscripción sigue viva |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El reloj con DestroyRef**

La misma oferta del tema 2, sin `ngOnInit` ni `ngOnDestroy`: todo en el constructor.

`src/app/oferta/oferta.ts`

```ts
import { Component, DestroyRef, inject, signal } from '@angular/core';

@Component({
  selector: 'app-oferta',
  templateUrl: './oferta.html',
})
export class Oferta {
  segundos = signal(60);

  constructor() {
    const reloj = setInterval(() => {
      this.segundos.update(s => s - 1);
      console.log('Quedan ' + this.segundos());
    }, 1000);

    // DestroyRef: registra la limpieza junto al código que la necesita, sin ngOnDestroy
    inject(DestroyRef).onDestroy(() => {
      clearInterval(reloj);
      console.log('Oferta cerrada');
    });
  }
}
```

`oferta.html`, `app.ts` y `app.html` quedan igual que en el ejemplo 2 del tema 2.

Después de esperar 2 segundos y tocar «Cerrar oferta»:

```resultado
<button>Cerrar oferta</button>
```

La consola muestra `Quedan 59`, `Quedan 58` y `Oferta cerrada`, y se detiene. Igual que con `ngOnDestroy`, pero el reloj y su limpieza están uno debajo del otro.

**Ejemplo 2 · El atajo de RxJS: takeUntilDestroyed()**

`interval(1000)` de RxJS avisa cada segundo, y `takeUntilDestroyed()` corta ese aviso cuando el componente se destruye.

`src/app/oferta/oferta.ts`

```ts
import { Component, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';

@Component({
  selector: 'app-oferta',
  templateUrl: './oferta.html',
})
export class Oferta {
  segundos = signal(60);

  constructor() {
    // takeUntilDestroyed cancela la suscripción sola cuando se destruye el componente
    interval(1000).pipe(takeUntilDestroyed()).subscribe(() => {
      this.segundos.update(s => s - 1);
      console.log('Quedan ' + this.segundos());
    });
  }
}
```

Los demás archivos quedan igual que en el ejemplo 1.

Después de esperar 2 segundos y tocar «Cerrar oferta»:

```resultado
<button>Cerrar oferta</button>
```

La consola muestra `Quedan 59` y `Quedan 58`, y no cuenta más. No hubo que escribir ninguna limpieza: `takeUntilDestroyed()` la hizo sola.

**Ejemplo 3 · El error de usarlo en ngOnInit**

El mismo código, movido del constructor a `ngOnInit`.

`src/app/oferta/oferta.ts`

```ts
import { Component, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';

@Component({
  selector: 'app-oferta',
  templateUrl: './oferta.html',
})
export class Oferta implements OnInit {
  segundos = signal(60);

  ngOnInit() {
    // Error a propósito: takeUntilDestroyed sin argumentos solo funciona en el constructor
    interval(1000).pipe(takeUntilDestroyed()).subscribe(() => {
      this.segundos.update(s => s - 1);
      console.log('Quedan ' + this.segundos());
    });
  }
}
```

```resultado
<p></p>
<button>Cerrar oferta</button>
```

`ng build` no se queja, pero el reloj no arranca y la consola dice: `` ERROR RuntimeError: NG0203: takeUntilDestroyed() can only be used within an injection context such as a constructor, a factory function, a field initializer, or a function used with `runInInjectionContext`. `` El **contexto de inyección** es el momento en que se crea la clase: el constructor o la línea donde se declara una propiedad. Se arregla volviendo al constructor, como en el ejemplo 2.

#### Comprueba que funciona

1. Copia el `oferta.ts` del ejemplo 1, espera 2 segundos y toca «Cerrar oferta». Debes ver: `Quedan 59`, `Quedan 58` y `Oferta cerrada`, y la cuenta se detiene.
2. Copia el ejemplo 2 y repite. Debes ver: `Quedan 59` y `Quedan 58`, y no cuenta más.
3. Mueve el código a `ngOnInit` como en el ejemplo 3 y recarga. Debes ver: el reloj no arranca y la consola dice `NG0203: takeUntilDestroyed() can only be used within an injection context`. Vuelve al constructor y el reloj cuenta otra vez.

4. **Rompe y comprueba · 2 min:** en el ejemplo 2 quita `.pipe(takeUntilDestroyed())`, abre la página, toca «Cerrar oferta» al segundo y medio y mira la consola. Debes ver: `Quedan 58` y `Quedan 57` después de cerrar: el reloj sigue aunque la oferta ya no esté. Vuelve a poner el `pipe` y el conteo se detiene al cerrar.

**Si no ves eso:** la terminal no encuentra `takeUntilDestroyed` → la ruta del `import` es `'@angular/core/rxjs-interop'`, no `'@angular/core'`. En el paso 2 el reloj nunca arranca → falta el `.subscribe(…)` al final; sin él, `interval` no hace nada.

### Tema 4: afterNextRender y afterEveryRender · Intermedio · 15 min

#### Explicación

Algunas tareas necesitan la página ya dibujada: poner el cursor en un campo, medir el alto de una caja. `afterNextRender(() => …)` corre una sola vez, cuando Angular termina de dibujar. `afterEveryRender(() => …)` corre después de cada dibujo. Los dos se escriben en el constructor y solo corren en el navegador.

#### Ejemplos

```animacion
a09-after-render
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `afterNextRender` | Corre una vez, cuando el DOM ya está dibujado | En el constructor el elemento todavía no existe |
| `afterEveryRender` | Corre después de cada actualización de la vista | Habría que vigilar los cambios a mano |
| `#buscador` en la plantilla | Es el nombre que busca `viewChild` | `viewChild.required` falla con `NG0951` |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El cursor en el buscador al abrir**

Apenas se dibuja la página, el cursor queda dentro del buscador.

`src/app/app.ts`

```ts
import { Component, ElementRef, afterNextRender, viewChild } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  buscador = viewChild.required<ElementRef<HTMLInputElement>>('buscador');

  constructor() { // Ahora sí existe el input y se le puede dar el foco
    afterNextRender(() => { // afterNextRender corre una sola vez, cuando el DOM ya está dibujado
      this.buscador().nativeElement.focus();
    });
  }
}
```

`src/app/app.html`

```html
<input #buscador placeholder="Buscar pan" />
```

```resultado
<input placeholder="Buscar pan">
```

Al abrir la página, el cursor ya está en el campo y puedes escribir sin hacer clic. `afterNextRender` esperó a que el `<input>` existiera.

**Ejemplo 2 · Algo que corre después de cada dibujo**

Un contador del carrito, y una línea en la consola cada vez que la página se vuelve a dibujar.

`src/app/app.ts`

```ts
import { Component, afterEveryRender, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  cantidad = signal(0);

  constructor() {
    afterEveryRender(() => { // afterEveryRender corre después de cada actualización de la vista
      console.log('Dibujada con ' + this.cantidad());
    });
  }
}
```

`src/app/app.html`

```html
<p>En el carrito: {{ cantidad() }}</p>
<button (click)="cantidad.update(n => n + 1)">Agregar</button>
```

Después de tocar «Agregar» dos veces:

```resultado
<p>En el carrito: 2</p>
<button>Agregar</button>
```

La consola muestra `Dibujada con 0` (al abrir), `Dibujada con 1` y `Dibujada con 2`: una línea por cada dibujo.

**Ejemplo 3 · El error de hacerlo en el constructor**

El ejemplo 1 sin `afterNextRender`: el foco se pide directo en el constructor.

`src/app/app.ts`

```ts
import { Component, ElementRef, viewChild } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  buscador = viewChild.required<ElementRef<HTMLInputElement>>('buscador');

  constructor() { // Error a propósito: en el constructor la vista aún no existe y viewChild.required falla
    this.buscador().nativeElement.focus();
  }
}
```

`src/app/app.html` queda igual que en el ejemplo 1.

```salida
$ ng build
✘ [ERROR] NG8118: `buscador` is a required `viewChild` and does not have a value in this context. [plugin angular-compiler]

    src/app/app.ts:11:4:
      11 │     this.buscador().nativeElement.focus();
         ╵     ~~~~~~~~~~~~~
```

Cuando corre el constructor, el `<input>` todavía no existe. Se arregla volviendo a envolverlo en `afterNextRender`, como en el ejemplo 1.

#### Comprueba que funciona

1. Copia el ejemplo 1 y recarga la página. Debes ver: el cursor parpadeando dentro de «Buscar pan»; escribe sin hacer clic y las letras entran ahí.
2. Copia el ejemplo 2 y toca «Agregar» dos veces. Debes ver: «En el carrito: 2» y en la consola `Dibujada con 0`, `Dibujada con 1` y `Dibujada con 2`.
3. Quita `afterNextRender` como en el ejemplo 3 y ejecuta `ng build`. Debes ver: `` NG8118: `buscador` is a required `viewChild` and does not have a value in this context. ``

4. **Rompe y comprueba · 2 min:** en el `app.html` del ejemplo 1 quita `#buscador` del input y abre la página. Debes ver: la página no se dibuja y en la consola aparece `NG0951` (falta el resultado de una consulta obligatoria). Vuelve a poner `#buscador` y el cursor aparece en el campo.

**Si no ves eso:** en el paso 1 el cursor no aparece → el nombre de `#buscador` no coincide con el de `viewChild.required('buscador')`, o hiciste clic en la barra de direcciones después de recargar. En el paso 2 sale una sola línea → usaste `afterNextRender`, que corre una vez; aquí va `afterEveryRender`.

### Tema 5: @defer · Básico · 15 min

#### Explicación

Al abrir la aplicación, el navegador descarga su código. `@defer { … }` es un **bloque diferible** (deferrable view): lo que va adentro se descarga y se dibuja después, en un archivo aparte llamado **lazy chunk** (trozo perezoso). Así la página inicial pesa menos y abre antes. Los componentes de adentro deben usarse solo dentro del `@defer`.

#### Ejemplos

```animacion
a09-defer
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `@defer { … }` | Separa ese contenido en otro archivo y lo descarga después | Todo se descarga al abrir, aunque nadie lo vea |
| Componente solo dentro del `@defer` | Así Angular puede separarlo | Si se usa también fuera, no se puede diferir |
| Import del componente | Sigue haciendo falta en `imports` | La plantilla no reconoce la etiqueta: `NG8001` |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Los comentarios, en un trozo aparte**

Un componente `Comentarios` (créalo con `ng g c comentarios`) que App carga con `@defer`.

`src/app/comentarios/comentarios.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-comentarios',
  templateUrl: './comentarios.html',
})
// Componente sencillo para mostrar cuándo se carga su código
export class Comentarios {}
```

`src/app/comentarios/comentarios.html`

```html
<!-- Contenido de ejemplo; lo importante es cuándo se descarga -->
<h2>Comentarios</h2>
<p>Ana: el pan de bono, delicioso.</p>
<p>Luis: las almojábanas, siempre calientes.</p>
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { Comentarios } from './comentarios/comentarios';

@Component({
  selector: 'app-root',
  // Si solo se usa dentro de @defer, Angular lo separa en otro archivo JavaScript
  imports: [Comentarios],
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1> <!-- El encabezado se dibuja de inmediato -->
@defer { <!-- @defer descarga y dibuja su contenido después, cuando el navegador está libre -->
  <app-comentarios />
}
```

```resultado
<h1>Panadería La Espiga</h1>
<h2>Comentarios</h2>
<p>Ana: el pan de bono, delicioso.</p>
<p>Luis: las almojábanas, siempre calientes.</p>
```

```salida
$ ng build
Initial chunk files | Names         |  Raw size | Estimated transfer size
chunk-LZNM3SDL.js   | -             | 113.20 kB |                33.92 kB
main-RGXGB3OG.js    | main          |  89.97 kB |                22.84 kB
styles-5INURTSO.css | styles        |   0 bytes |                 0 bytes

                    | Initial total | 203.17 kB |                56.76 kB

Lazy chunk files    | Names         |  Raw size | Estimated transfer size
chunk-7FM7A4JL.js   | comentarios   | 426 bytes |               426 bytes
```

En la página no se nota nada, pero `ng build` muestra la diferencia: `comentarios` salió a «Lazy chunk files», un archivo aparte que se descarga después.

**Ejemplo 2 · El error que no avisa**

Además del `@defer`, alguien usa `<app-comentarios />` afuera.

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
@defer {
  <app-comentarios />
}
<app-comentarios /> <!-- Error a propósito: usado también fuera del @defer, el componente ya no se puede diferir -->
```

Los demás archivos quedan igual que en el ejemplo 1.

```salida
$ ng build
Initial chunk files | Names         |  Raw size | Estimated transfer size
main-TXISHMPG.js    | main          | 202.37 kB |                55.33 kB
styles-5INURTSO.css | styles        |   0 bytes |                 0 bytes

                    | Initial total | 202.37 kB |                55.33 kB
```

`ng build` termina sin errores ni avisos, pero ya no aparece «Lazy chunk files»: como `Comentarios` también se usa afuera, su código volvió al inicial. Revisa siempre esa lista.

#### Comprueba que funciona

1. Ejecuta `ng g c comentarios`, copia los archivos del ejemplo 1 y guarda. Debes ver: el título y los dos comentarios de Ana y Luis.
2. Ejecuta `ng build`. Debes ver: una sección `Lazy chunk files` con una línea que dice `comentarios`.
3. Agrega `<app-comentarios />` fuera del `@defer`, como en el ejemplo 2, y ejecuta `ng build`. Debes ver: ya no aparece `Lazy chunk files`.

4. **Rompe y comprueba · 2 min:** en el `app.ts` del ejemplo 1 deja `imports: []` y ejecuta `ng build`. Debes ver: `NG8001: 'app-comentarios' is not a known element:`. Diferir no quita la necesidad de importar. Vuelve a poner `Comentarios`.

**Si no ves eso:** en el paso 2 no sale `Lazy chunk files` → `<app-comentarios />` también está fuera del `@defer` en algún lado, o la usa otro componente; déjala solo dentro. Los números y nombres de los `chunk-…js` son distintos a los del ejemplo → es normal: cambian en cada build; lo que importa es la palabra `comentarios`.

### Tema 6: Disparadores de @defer · Básico · 15 min

#### Explicación

El **disparador** (trigger) dice cuándo se carga el bloque. Los más usados: `on viewport` (cuando aparece en pantalla), `on interaction` (cuando tocan el placeholder), `on idle` (cuando el navegador queda desocupado), `on timer(2s)` (después de un tiempo) y `when condición` (cuando una condición se vuelve verdadera). Si no escribes ninguno, Angular usa `on idle`.

#### Ejemplos

```animacion
a09-defer-disparadores
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `on interaction` | Carga al tocar o enfocar el placeholder | Se cargaría aunque el usuario nunca lo pida |
| Varios disparadores (`;`) | Gana el primero que ocurra | Habría que escoger solo uno |
| `when condición` | Carga cuando la condición se vuelve verdadera | No habría forma de cargar según el estado de la app |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Cargar al tocar: on interaction**

Mientras nadie toque, se ve un botón; ese botón va en `@placeholder`.

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
@defer (on interaction) { <!-- on interaction: carga al hacer clic o enfocar el placeholder -->
  <app-comentarios />
} @placeholder {
  <button>Ver comentarios</button>
}
```

Los demás archivos quedan igual que en el ejemplo 1 del tema 5.

Al abrir:

```resultado
<h1>Panadería La Espiga</h1>
<button>Ver comentarios</button>
```

Después de tocar «Ver comentarios»:

```resultado
<h1>Panadería La Espiga</h1>
<h2>Comentarios</h2>
<p>Ana: el pan de bono, delicioso.</p>
<p>Luis: las almojábanas, siempre calientes.</p>
```

`@placeholder` es lo que se ve antes de cargar; `on interaction` vigila ese botón.

**Ejemplo 2 · Dos disparadores a la vez**

Se agrega `on timer(3s)`, separado con punto y coma.

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
@defer (on interaction; on timer(3s)) { <!-- Varios disparadores: gana el primero que ocurra (clic o 3 segundos) -->
  <app-comentarios />
} @placeholder {
  <button>Ver comentarios</button>
}
```

Sin tocar nada, a los 3 segundos:

```resultado
<h1>Panadería La Espiga</h1>
<h2>Comentarios</h2>
<p>Ana: el pan de bono, delicioso.</p>
<p>Luis: las almojábanas, siempre calientes.</p>
```

Si tocas «Ver comentarios» antes, cargan de una. Gana el primero que ocurra.

**Ejemplo 3 · when se cumple una sola vez**

Un signal decide cuándo cargar, con dos botones para mostrar y ocultar.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { Comentarios } from './comentarios/comentarios';

@Component({
  selector: 'app-root',
  imports: [Comentarios],
  templateUrl: './app.html',
})
export class App {
  // Signal que la plantilla usa como condición del @defer
  verComentarios = signal(false);
}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<button (click)="verComentarios.set(true)">Mostrar comentarios</button>
<button (click)="verComentarios.set(false)">Ocultar</button>
@defer (when verComentarios()) { <!-- when: carga cuando la condición se vuelve verdadera; ocultarlo después no lo descarga -->
  <app-comentarios />
}
```

Después de tocar «Mostrar comentarios» y luego «Ocultar»:

```resultado
<h1>Panadería La Espiga</h1>
<button>Mostrar comentarios</button><button>Ocultar</button>
<h2>Comentarios</h2>
<p>Ana: el pan de bono, delicioso.</p>
<p>Luis: las almojábanas, siempre calientes.</p>
```

Los comentarios siguen ahí: un `@defer` carga una sola vez y no se devuelve. Para mostrar y esconder, se usa `@if` (capítulo 7).

#### Comprueba que funciona

1. Copia el `app.html` del ejemplo 1 y recarga. Debes ver: solo el título y el botón «Ver comentarios». Tócalo: aparecen los comentarios.
2. Copia el ejemplo 2, recarga y no toques nada. Debes ver: a los 3 segundos aparecen los comentarios solos.
3. Copia el ejemplo 3. Toca «Mostrar comentarios» y luego «Ocultar». Debes ver: los comentarios siguen en la página.

4. **Rompe y comprueba · 2 min:** en el ejemplo 3 escribe `when verComentarios` (sin paréntesis) y ejecuta `ng build`. Debes ver: `TS2774: This condition will always return true since this function is always defined. Did you mean to call it instead?` Sin `()` se pregunta si el signal existe, no su valor. Vuelve a `verComentarios()`.

**Si no ves eso:** la terminal muestra `NG8019` en el paso 1 → falta el `@placeholder` (tema 8). En el paso 2 la terminal marca un error en el disparador → los dos van separados por punto y coma: `(on interaction; on timer(3s))`.

### Tema 7: @placeholder, @loading y @error · Intermedio · 15 min

#### Explicación

Un `@defer` puede tener tres bloques más. `@placeholder` se ve antes de que empiece la carga. `@loading` se ve mientras se descarga; con `after 100ms` no aparece si la carga es rápida y con `minimum 1s` se queda al menos un segundo, para que no parpadee. `@error` se ve si la descarga falla.

#### Ejemplos

```animacion
a09-defer-loading
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `@placeholder` | Lo que se ve antes de empezar a cargar | La zona queda vacía hasta que llega el contenido |
| `@loading (after …; minimum …)` | Aviso mientras descarga, sin parpadeos | El usuario no sabe que algo está cargando |
| `@error` | Mensaje si la descarga falla | Sin red, la zona se queda en el placeholder sin explicación |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un aviso mientras carga**

Se agrega `@loading` al ejemplo de `on interaction`. Para verlo, la red se puso lenta: medio segundo por descarga.

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1> <!-- @loading se muestra mientras llega el código del componente -->
@defer (on interaction) {
  <app-comentarios />
} @placeholder {
  <button>Ver comentarios</button>
} @loading (after 100ms; minimum 1s) { <!-- after evita parpadeos si carga rápido; minimum lo mantiene visible al menos 1 s -->
  <p>Cargando comentarios…</p>
}
```

`src/app/app.ts` y los archivos de `comentarios` quedan igual que en el ejemplo 1 del tema 5.

A los 300 ms de tocar «Ver comentarios»:

```resultado
<h1>Panadería La Espiga</h1>
<p>Cargando comentarios…</p>
```

A los 1300 ms:

```resultado
<h1>Panadería La Espiga</h1>
<h2>Comentarios</h2>
<p>Ana: el pan de bono, delicioso.</p>
<p>Luis: las almojábanas, siempre calientes.</p>
```

A los 50 ms todavía se veía el botón: no habían pasado los 100 ms de `after`. A los 900 ms seguía «Cargando comentarios…» aunque la descarga ya había terminado: es el `minimum 1s`.

**Ejemplo 2 · Un aviso si la descarga falla**

Se agrega `@error`. Para probarlo, el navegador se desconectó de la red antes de tocar el botón.

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
@defer (on interaction) {
  <app-comentarios />
} @placeholder {
  <button>Ver comentarios</button>
} @loading (after 100ms; minimum 1s) {
  <p>Cargando comentarios…</p>
} @error { <!-- @error aparece si falla la descarga, por ejemplo sin conexión -->
  <p>No se pudieron cargar los comentarios</p>
}
```

Después de tocar «Ver comentarios» sin red:

```resultado
<h1>Panadería La Espiga</h1>
<p>No se pudieron cargar los comentarios</p>
```

En tu computador: abre F12, pestaña **Network** (Red), cambia «No throttling» por «Offline» y toca el botón. Ojo: con `npm start` la consola avisa `` NG0751: Angular has detected that this application contains `@defer` blocks and the hot module replacement (HMR) mode is enabled. All `@defer` block dependencies will be loaded eagerly. `` y `@loading` y `@error` no alcanzan a verse. Prueba con `npx ng serve --no-hmr`.

#### Comprueba que funciona

1. Apaga el servidor y arráncalo con `npx ng serve --no-hmr`. Copia el `app.html` del ejemplo 1. En F12, pestaña **Network**, pon una red lenta y toca «Ver comentarios». Debes ver: «Cargando comentarios…» y, después de al menos un segundo, los comentarios.
2. Copia el ejemplo 2, recarga, cambia en Network a «Offline» y toca «Ver comentarios». Debes ver: «No se pudieron cargar los comentarios».

3. **Rompe y comprueba · 2 min:** en el ejemplo 1 escribe `minimo 1s` en vez de `minimum 1s` y ejecuta `ng build`. Debes ver: `NG5002: Unrecognized parameter in @loading block: "minimo 1s"`. Los parámetros van en inglés. Corrígelo y compila.

**Si no ves eso:** los comentarios salen sin pasar por «Cargando…» ni por el error → el servidor corre con HMR y la consola muestra `NG0751`; arráncalo con `npx ng serve --no-hmr`. En el paso 2 el error no sale → pusiste «Offline» después de tocar el botón, o ya estaban cargados: recarga, pon «Offline» y solo entonces toca.

### Tema 8: El error más común: @defer sin @placeholder · Básico · 10 min

#### Explicación

`on viewport` y `on interaction` vigilan el `@placeholder`: miran si está en pantalla o si lo tocaron. Si el bloque no tiene `@placeholder`, `ng build` se detiene con el error **NG8019**. `on idle`, `on timer` y `when` no lo necesitan.

#### Ejemplos

```animacion
a09-defer-sin-placeholder
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `on viewport` | Carga cuando un elemento entra en la parte visible | — |
| `@placeholder` obligatorio con `on viewport` | Es el elemento que Angular observa | Sin él no hay nada que observar y no compila |
| Placeholder de un solo elemento | Angular observa ese elemento | Varios elementos sueltos impiden saber cuál observar |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Provocar el error**

Los comentarios con `on viewport`, sin `@placeholder`.

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1> <!-- Error a propósito: on viewport necesita un @placeholder para saber qué observar -->
@defer (on viewport) {
  <app-comentarios />
}
```

Solo cambia `app.html`; `app.ts` y los archivos de `comentarios` siguen como en el tema 5.

```salida
$ ng build
✘ [ERROR] Angular compilation emit failed. [plugin angular-compiler]

  Error: defer on trigger with no target name must have a placeholder block
      at resolveTrigger (file:///home/tu-usuario/mi-app/node_modules/@angular/compiler/fesm2022/compiler.mjs:9682:19)
      at Object.resolveDeferTargetNames [as fn] (file:///home/tu-usuario/mi-app/node_modules/@angular/compiler/fesm2022/compiler.mjs:9734:11)
      at transform (file:///home/tu-usuario/mi-app/node_modules/@angular/compiler/fesm2022/compiler.mjs:19305:13)
      at compileComponentFromMetadata (file:///home/tu-usuario/mi-app/node_modules/@angular/compiler/fesm2022/compiler.mjs:22642:3)
      at ComponentDecoratorHandler.compileFull (file:///home/tu-usuario/mi-app/node_modules/@angular/compiler-cli/bundles/chunk-CRK4IH33.js:13422:17)
      at TraitCompiler.compile (file:///home/tu-usuario/mi-app/node_modules/@angular/compiler-cli/bundles/chunk-CRK4IH33.js:1438:38)
      at IvyCompilationVisitor.visitClassDeclaration (file:///home/tu-usuario/mi-app/node_modules/@angular/compiler-cli/bundles/chunk-CRK4IH33.js:1739:37)
      at file:///home/tu-usuario/mi-app/node_modules/@angular/compiler-cli/bundles/chunk-CRK4IH33.js:1683:68
      at IvyCompilationVisitor._visitListEntryNode (file:///home/tu-usuario/mi-app/node_modules/@angular/compiler-cli/bundles/chunk-CRK4IH33.js:1661:20)
      at IvyCompilationVisitor._visit (file:///home/tu-usuario/mi-app/node_modules/@angular/compiler-cli/bundles/chunk-CRK4IH33.js:1683:26)


✘ [ERROR] NG8019: Trigger with no target can only be placed on an @defer that has a @placeholder block [plugin angular-compiler]

    src/app/app.html:2:8:
      2 │ @defer (on viewport) {
        ╵         ~~~~~~~~~~~
```

Se lee así: un disparador sin elemento que vigilar (`Trigger with no target`) solo vale en un `@defer` con `@placeholder`. El problema está en `app.html`, línea 2, donde dice `on viewport`.

**Ejemplo 2 · Arreglarlo**

Se agrega un `@placeholder`, aunque sea un texto corto.

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<!-- Con placeholder, carga cuando ese elemento entra en la parte visible de la página -->
@defer (on viewport) {
  <app-comentarios />
} @placeholder {
  <p>Comentarios</p>
}
```

```resultado
<h1>Panadería La Espiga</h1>
<h2>Comentarios</h2>
<p>Ana: el pan de bono, delicioso.</p>
<p>Luis: las almojábanas, siempre calientes.</p>
```

Como la página es corta, el placeholder ya está en pantalla al abrir, así que los comentarios cargan enseguida.

#### Comprueba que funciona

1. Copia el `app.html` del ejemplo 1 y ejecuta `ng build`. Debes ver: `✘ [ERROR] NG8019: Trigger with no target can only be placed on an @defer that has a @placeholder block`.
2. Agrega el `@placeholder` del ejemplo 2 y guarda. Debes ver: el error desaparece y, al abrir, los comentarios de Ana y Luis.

**Si no ves eso:** el error sigue → el `@placeholder` no quedó pegado a la llave de cierre del `@defer`: debe ser `} @placeholder {`. Ves arriba un error largo que empieza con `Angular compilation emit failed` → es parte del mismo problema; lee la línea `NG8019`, que dice la causa.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng9-oninit
pregunta: ¿Cuántas veces llama Angular a ngOnInit durante la vida de un componente?
respuesta: 1
tolerancia: 0
pista: Corre una vez, después de recibir los inputs del padre.
paso: ngOnInit es el gancho de arranque.
paso: Se llama una sola vez, tras pasar los inputs.
```

```practica
id: ng9-defer-trigger
pregunta: Si un @defer no indica ningún disparador, ¿cuál usa Angular por defecto?
opciones:
- on viewport
- [x] on idle
- on interaction
- on timer
pista: Carga cuando el navegador queda desocupado.
paso: Sin disparador explícito, @defer espera a que el navegador esté libre.
paso: Ese disparador por defecto es on idle.
```

```practica
id: ng9-leak
pregunta: Si un componente arranca un setInterval y no lo limpia en ngOnDestroy, ¿qué problema aparece?
opciones:
- Un error de compilación
- [x] Una fuga de memoria (el reloj sigue corriendo en segundo plano)
- La página no carga
- Nada, Angular lo limpia solo
pista: El reloj sigue vivo aunque el componente ya no esté.
paso: ngOnDestroy es donde se limpia lo que quedó andando.
paso: Sin esa limpieza, el setInterval sigue corriendo: fuga de memoria.
```
