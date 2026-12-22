# Módulo 22: Testing con Vitest

**Objetivo:** escribir pruebas unitarias con Vitest para servicios, signals, componentes y peticiones HTTP, buscando los elementos como lo haría una persona, y entender qué dice una prueba cuando falla.

**Vienes de:** [Módulo 21: Signal Forms](/curso/angular/21).

**Sigues con:** [Módulo 23: Testing E2E](/curso/angular/23).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

Cada ejemplo trae los archivos completos: cópialos en tu aplicación (carpeta `src/app`, capítulo 0), corre el mismo comando y verás la misma salida (los milisegundos cambian en cada corrida).

## Aprende construyendo

### Tema 1: Vitest, el runner por defecto · Básico · 10 min

#### Explicación

Una **prueba unitaria** (unit test) es código que usa una parte pequeña de tu aplicación y revisa el resultado, sin abrir el navegador. El programa que encuentra y corre las pruebas se llama **runner**. Desde Angular 21, `ng new` trae **Vitest** como runner, y **jsdom**, un navegador de mentira donde viven los componentes durante la prueba. Antes se usaban Karma y Jasmine.

Cada prueba vive al lado de lo que prueba, con `.spec.ts` al final: `carrito.ts` y `carrito.spec.ts`. `ng test` busca solo todos esos archivos dentro de `src/`.

#### Ejemplos

```animacion
a22-vitest
```

![Captura real de la terminal: salida de `ng test --watch=false` ejecutado en el laboratorio](./figures/m22-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Vitest | El runner de pruebas que trae Angular 22 | — |
| `ng test --watch=false` | Corre una vez y termina | Vitest se queda mirando los archivos |
| `--reporters=verbose` | Muestra el nombre de cada prueba | Solo salen las cuentas |
| `--include src/app/x.spec.ts` | Corre solo ese archivo | Corren todas y las cuentas crecen |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Correr las pruebas del proyecto nuevo**

Un proyecto recién creado con `ng new` ya trae un archivo de pruebas. Así viene, sin tocarlo:

`src/app/app.spec.ts`

```ts
import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => { // describe agrupa las pruebas de un mismo tema
  beforeEach(async () => {
    await TestBed.configureTestingModule({ // TestBed arma un entorno de Angular solo para la prueba
      imports: [App],
    })
      .compileComponents();
  });

  it('should create the app', () => { // it describe un caso; dentro van las comprobaciones
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable(); // whenStable espera a que Angular termine de dibujar
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Hello, mi-primera-app'); // Prueba generada por ng new: busca el título por defecto
  });
});
```

```salida
$ ng test --watch=false
 Test Files  1 passed (1)
      Tests  2 passed (2)
```

`--watch=false` corre las pruebas una vez y termina. Sin él, Vitest se queda mirando tus archivos y vuelve a correr cada vez que guardas.

**Ejemplo 2 · Ver el nombre de cada prueba**

El mismo proyecto, ahora con `--reporters=verbose`.

```salida
$ ng test --watch=false --reporters=verbose
 ✓  mi-primera-app  src/app/app.spec.ts > App > should create the app 156ms
 ✓  mi-primera-app  src/app/app.spec.ts > App > should render title 89ms

 Test Files  1 passed (1)
      Tests  2 passed (2)
```

Cada `✓` es una prueba que pasó: archivo, grupo y nombre. En el resto del capítulo se usa este comando para que veas qué prueba corrió.

#### Comprueba que funciona

1. En un proyecto recién creado con `ng new`, sin tocar `app.spec.ts`, ejecuta `ng test --watch=false` en la carpeta del proyecto. Debes ver: `Test Files  1 passed (1)` y `Tests  2 passed (2)`.
2. Ejecuta `ng test --watch=false --reporters=verbose`. Debes ver: dos líneas con `✓`, una termina en `should create the app` y otra en `should render title`.

**Si no ves eso:** `should render title` falla → ya cambiaste `app.html` en capítulos anteriores y el título «Hello, …» no existe: haz la prueba en un proyecto nuevo, o cambia el texto de `toContain` por el de tu `<h1>`. La terminal se queda esperando sin volver → olvidaste `--watch=false`: sal con Ctrl + C.

### Tema 2: describe, it y expect · Básico · 15 min

#### Explicación

Una prueba tiene tres palabras clave. **describe** agrupa pruebas bajo un nombre, por ejemplo el de la pieza que pruebas. **it** es una prueba, y su nombre dice qué debería pasar. **expect** hace la revisión: `expect(resultado).toBe(4700)` significa «espero que el resultado sea 4700». Si no lo es, la prueba falla y Vitest dice qué esperaba y qué recibió.

#### Ejemplos

```animacion
a22-describe
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `describe` | Agrupa las pruebas de un mismo tema | — |
| `it` | Un caso con su nombre | — |
| `expect(…).toBe(…)` | Compara valores simples (el mismo objeto) | — |
| `toEqual` | Compara el contenido de listas y objetos | `toBe` falla aunque se vean iguales |


Más ejemplos, de a un escalón:

**Ejemplo 1 · La prueba más pequeña**

Una función que suma dos precios y una prueba que la revisa, en el mismo archivo.

`src/app/suma.spec.ts`

```ts
function sumar(a: number, b: number) {
  return a + b;
}

describe('sumar', () => {
  it('suma dos precios', () => {
    expect(sumar(2500, 2200)).toBe(4700); // expect(valor).toBe(esperado): la prueba pasa si son iguales
  });
});
```

```salida
$ ng test --watch=false --reporters=verbose --include src/app/suma.spec.ts
 ✓  mi-primera-app  src/app/suma.spec.ts > sumar > suma dos precios 15ms

 Test Files  1 passed (1)
      Tests  1 passed (1)
```

`--include src/app/suma.spec.ts` corre solo ese archivo: sin él corren todas las pruebas del proyecto (también `app.spec.ts`) y las cuentas de `Test Files` y `Tests` salen más grandes.

`2500 + 2200` da 4700, que es lo que pide `toBe(4700)`: la prueba pasa.

**Ejemplo 2 · Una prueba que falla**

La misma prueba, pero esperando 4800.

`src/app/suma.spec.ts`

```ts
function sumar(a: number, b: number) {
  return a + b; // La suma es correcta; el error a propósito está en la prueba: espera 4800 y 2500 + 2200 es 4700
}

describe('sumar', () => {
  it('suma dos precios', () => {
    expect(sumar(2500, 2200)).toBe(4800);
  });
});
```

```salida
$ ng test --watch=false --include src/app/suma.spec.ts
 ❯  mi-primera-app  src/app/suma.spec.ts (1 test | 1 failed) 9ms
     × suma dos precios 7ms

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL   mi-primera-app  src/app/suma.spec.ts > sumar > suma dos precios
AssertionError: expected 4700 to be 4800 // Object.is equality

- Expected
+ Received

- 4800
+ 4700

 ❯ src/app/suma.spec.ts:7:31
      5| describe('sumar', () => {
      6|   it('suma dos precios', () => {
      7|     expect(sumar(2500, 2200)).toBe(4800);
       |                               ^
      8|   });
      9| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯

 Test Files  1 failed (1)
      Tests  1 failed (1)
```

`- Expected` es lo que pediste (4800) y `+ Received` lo que dio el código (4700). El `^` señala la línea 7, la del `expect` que falló.

**Ejemplo 3 · toBe y toEqual con listas**

Dos pruebas que comparan el mismo carrito con una lista igual: una con `toBe` y otra con `toEqual`.

`src/app/lista.spec.ts`

```ts
describe('listas', () => { // La primera prueba falla a propósito: toBe exige el mismo objeto y dos listas creadas por separado nunca lo son
  it('toBe compara si es el mismo objeto', () => {
    const carrito = [{ nombre: 'Pan de bono', precio: 2500 }];
    expect(carrito).toBe([{ nombre: 'Pan de bono', precio: 2500 }]);
  });

  it('toEqual compara el contenido', () => { // toEqual compara el contenido, que es lo que normalmente se quiere
    const carrito = [{ nombre: 'Pan de bono', precio: 2500 }];
    expect(carrito).toEqual([{ nombre: 'Pan de bono', precio: 2500 }]);
  });
});
```

```salida
$ ng test --watch=false --include src/app/lista.spec.ts
 ❯  mi-primera-app  src/app/lista.spec.ts (2 tests | 1 failed) 10ms
     × toBe compara si es el mismo objeto 8ms

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL   mi-primera-app  src/app/lista.spec.ts > listas > toBe compara si es el mismo objeto
AssertionError: expected [ { nombre: 'Pan de bono', …(1) } ] to be [ { nombre: 'Pan de bono', …(1) } ] // Object.is equality

If it should pass with deep equality, replace "toBe" with "toStrictEqual"

Expected: [ { nombre: 'Pan de bono', …(1) } ]
Received: serializes to the same string

Compared values have no visual difference.

 ❯ src/app/lista.spec.ts:4:21
      2|   it('toBe compara si es el mismo objeto', () => {
      3|     const carrito = [{ nombre: 'Pan de bono', precio: 2500 }];
      4|     expect(carrito).toBe([{ nombre: 'Pan de bono', precio: 2500 }]);
       |                     ^
      5|   });
      6|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯

 Test Files  1 failed (1)
      Tests  1 failed | 1 passed (2)
```

`toBe` pregunta si es el mismo objeto, y son dos listas distintas aunque se vean iguales: «Compared values have no visual difference». `toEqual` compara el contenido y pasa. Para listas y objetos, usa `toEqual`.

#### Comprueba que funciona

1. Crea `src/app/suma.spec.ts` del ejemplo 1 y ejecuta `ng test --watch=false --reporters=verbose --include src/app/suma.spec.ts`. Debes ver: `✓ … sumar > suma dos precios` y `Tests  1 passed (1)`.
2. Cambia el 4700 por 4800 (ejemplo 2) y ejecuta lo mismo. Debes ver: `AssertionError: expected 4700 to be 4800`, con `- 4800` y `+ 4700`. Vuelve a poner 4700.
3. Crea `src/app/lista.spec.ts` del ejemplo 3 y ejecuta `ng test --watch=false --include src/app/lista.spec.ts`. Debes ver: `Compared values have no visual difference.` y `Tests  1 failed | 1 passed (2)`.

4. **Rompe y comprueba · 2 min:** ya está en el ejemplo 2: pide 4800 y lee el `- Expected / + Received`. Vuelve a 4700 al terminar.

**Si no ves eso:** la cuenta de `Test Files` incluye otros archivos → no usaste `--include` y corrieron todas las pruebas del proyecto. La terminal marca que no conoce `describe` o `expect` → el archivo no termina en `.spec.ts`; renómbralo.

### Tema 3: TestBed y TestBed.inject · Básico · 15 min

#### Explicación

Los servicios de Angular se crean con inyección de dependencias, así que en la prueba no se hace `new Carrito()`. **TestBed** arma un Angular pequeño solo para las pruebas, y **TestBed.inject(Carrito)** pide el servicio, igual que `inject()` en un componente. **beforeEach** corre antes de cada `it`, y Angular reinicia TestBed entre prueba y prueba: cada una empieza con un carrito nuevo.

#### Ejemplos

```animacion
a22-testbed
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `TestBed` | Arma un entorno de Angular solo para la prueba | — |
| `TestBed.inject(Carrito)` | Pide el servicio como lo haría un componente | — |
| `beforeEach` | Entorno nuevo para cada prueba | Una prueba dejaría datos a la otra |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Pedir el servicio con TestBed.inject**

El carrito de la panadería y una prueba que revisa que empieza vacío.

`src/app/carrito.ts`

```ts
import { computed, Injectable, signal } from '@angular/core';

export interface Producto {
  nombre: string;
  precio: number;
}

@Injectable({ providedIn: 'root' })
export class Carrito {
  private readonly lista = signal<Producto[]>([]);
  readonly items = this.lista.asReadonly();
  // Valor derivado que las pruebas pueden comprobar
  readonly total = computed(() => this.lista().reduce((suma, p) => suma + p.precio, 0));

  agregar(p: Producto) {
    this.lista.update((lista) => [...lista, p]);
  }
}
```

`src/app/carrito.spec.ts`

```ts
import { TestBed } from '@angular/core/testing';
import { Carrito } from './carrito';

describe('Carrito', () => {
  it('empieza vacío', () => {
    // TestBed.inject entrega el servicio como lo haría Angular
    const carrito = TestBed.inject(Carrito);
    expect(carrito.items()).toEqual([]);
  });
});
```

```salida
$ ng test --watch=false --reporters=verbose --include src/app/carrito.spec.ts
 ✓  mi-primera-app  src/app/carrito.spec.ts > Carrito > empieza vacío 15ms

 Test Files  1 passed (1)
      Tests  1 passed (1)
```

`TestBed.inject(Carrito)` entrega el mismo tipo de carrito que recibiría un componente con `inject(Carrito)`.

**Ejemplo 2 · beforeEach: las pruebas no se pisan**

El carrito se pide una sola vez, en `beforeEach`. La primera prueba agrega un pan de bono; la segunda revisa que su carrito está vacío.

`src/app/carrito.ts` queda igual que en el ejemplo 1.

`src/app/carrito.spec.ts`

```ts
import { TestBed } from '@angular/core/testing';
import { Carrito } from './carrito';

describe('Carrito', () => {
  let carrito: Carrito;

  // beforeEach corre antes de cada it: cada prueba recibe un carrito nuevo
  beforeEach(() => {
    carrito = TestBed.inject(Carrito);
  });

  it('agregar guarda el producto', () => {
    carrito.agregar({ nombre: 'Pan de bono', precio: 2500 });
    expect(carrito.items()).toEqual([{ nombre: 'Pan de bono', precio: 2500 }]);
  });

  // Las pruebas no comparten estado: esta no ve el producto de la anterior
  it('la prueba siguiente empieza con un carrito nuevo', () => {
    expect(carrito.items()).toEqual([]);
  });
});
```

```salida
$ ng test --watch=false --reporters=verbose --include src/app/carrito.spec.ts
 ✓  mi-primera-app  src/app/carrito.spec.ts > Carrito > agregar guarda el producto 127ms
 ✓  mi-primera-app  src/app/carrito.spec.ts > Carrito > la prueba siguiente empieza con un carrito nuevo 30ms

 Test Files  1 passed (1)
      Tests  2 passed (2)
```

La segunda prueba pasa porque TestBed se reinicia entre pruebas y `beforeEach` pide un carrito nuevo: el pan de bono de la primera no llega a la segunda.

#### Comprueba que funciona

1. Crea `carrito.ts` y `carrito.spec.ts` del ejemplo 1 y ejecuta `ng test --watch=false --reporters=verbose --include src/app/carrito.spec.ts`. Debes ver: `✓ … Carrito > empieza vacío`.
2. Cambia `carrito.spec.ts` por el del ejemplo 2 y ejecuta lo mismo. Debes ver: `✓` en `agregar guarda el producto` y en `la prueba siguiente empieza con un carrito nuevo`, y `Tests  2 passed (2)`.

**Si no ves eso:** la terminal dice que no encuentra `./carrito` → `carrito.ts` no quedó en `src/app`, junto al `.spec.ts`. La segunda prueba falla con un pan de bono en la lista → pediste el carrito una sola vez fuera de `beforeEach`; debe pedirse dentro de `beforeEach`.

### Tema 4: ComponentFixture y whenStable · Básico · 20 min

#### Explicación

Para probar un componente, **TestBed.createComponent(App)** lo crea y devuelve un **ComponentFixture**: el componente junto con su HTML. `nativeElement` es ese HTML, como lo vería el navegador. **whenStable()** espera a que Angular termine de actualizar la página; por eso se usa después de crear el componente y después de cada clic.

#### Ejemplos

```animacion
a22-fixture
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `TestBed.createComponent` | Crea el componente de verdad | — |
| `fixture.nativeElement` | El HTML que pintó | — |
| `await fixture.whenStable()` | Espera a que Angular termine de dibujar | Se lee el HTML a medio pintar |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Crear el componente y leer su HTML**

Un componente con un botón que agrega un pan de bono, y una prueba que revisa que al empezar el total es 0. El carrito es el del tema 3.

`src/app/carrito.ts` queda igual que en el tema 3.

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { Carrito } from './carrito';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // El componente que se prueba usa el servicio real
  carrito = inject(Carrito);
}
```

`src/app/app.html`

```html
<button (click)="carrito.agregar({ nombre: 'Pan de bono', precio: 2500 })">Agregar pan de bono</button>
<p>Productos: {{ carrito.items().length }}</p>
<!-- Texto que las pruebas buscan en la página -->
<p>Total: {{ carrito.total() }}</p>
```

`src/app/app.spec.ts`

```ts
import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  it('muestra el total en 0', async () => {
    const fixture = TestBed.createComponent(App); // createComponent dibuja el componente en una página de prueba
    await fixture.whenStable();
    const pagina = fixture.nativeElement as HTMLElement;
    expect(pagina.textContent).toContain('Total: 0'); // Se revisa lo que ve el usuario, no las propiedades de la clase
  });
});
```

```salida
$ ng test --watch=false --reporters=verbose --include src/app/app.spec.ts
 ✓  mi-primera-app  src/app/app.spec.ts > App > muestra el total en 0 241ms

 Test Files  1 passed (1)
      Tests  1 passed (1)
```

`pagina.textContent` es todo el texto de la página pegado: «Agregar pan de bonoProductos: 0Total: 0». `toContain` busca un pedazo dentro de ese texto.

**Ejemplo 2 · Tocar el botón**

La prueba toca el botón, espera y revisa el total nuevo. Los demás archivos quedan igual que en el ejemplo 1.

`src/app/app.spec.ts`

```ts
import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  it('al tocar el botón el total sube a 2500', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable(); // El clic se simula sobre el botón real
    const pagina = fixture.nativeElement as HTMLElement;
    pagina.querySelector('button')!.click();
    await fixture.whenStable(); // Hay que esperar otra vez a que se dibuje el cambio
    expect(pagina.textContent).toContain('Total: 2500');
  });
});
```

```salida
$ ng test --watch=false --reporters=verbose --include src/app/app.spec.ts
 ✓  mi-primera-app  src/app/app.spec.ts > App > al tocar el botón el total sube a 2500 178ms

 Test Files  1 passed (1)
      Tests  1 passed (1)
```

`click()` toca el botón como una persona; el segundo `whenStable()` espera a que la página muestre el total nuevo.

**Ejemplo 3 · Revisar un párrafo exacto**

En vez de buscar en todo el texto, la prueba toma el segundo `<p>` y exige el texto completo.

`src/app/app.spec.ts`

```ts
import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  it('el segundo párrafo dice exactamente Total: 2500', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const pagina = fixture.nativeElement as HTMLElement;
    pagina.querySelector('button')!.click();
    await fixture.whenStable();
    expect(pagina.querySelectorAll('p')[1].textContent).toBe('Total: 2500'); // Comprobación más estricta: el texto exacto de un elemento concreto
  });
});
```

```salida
$ ng test --watch=false --reporters=verbose --include src/app/app.spec.ts
 ✓  mi-primera-app  src/app/app.spec.ts > App > el segundo párrafo dice exactamente Total: 2500 115ms

 Test Files  1 passed (1)
      Tests  1 passed (1)
```

`querySelectorAll('p')[1]` es el segundo párrafo (se cuenta desde 0). `toBe` exige el texto completo; `toContain` se conformaba con un pedazo.

#### Comprueba que funciona

1. Cambia `app.ts` y `app.html` y crea `app.spec.ts` del ejemplo 1. Ejecuta `ng test --watch=false --reporters=verbose --include src/app/app.spec.ts`. Debes ver: `✓ … App > muestra el total en 0`.
2. Cambia `app.spec.ts` por el del ejemplo 2 y ejecuta lo mismo. Debes ver: `✓ … al tocar el botón el total sube a 2500`.
3. Cambia `app.spec.ts` por el del ejemplo 3 y ejecuta lo mismo. Debes ver: `✓ … el segundo párrafo dice exactamente Total: 2500`.

**Si no ves eso:** en el paso 2 la prueba falla con `Received: "Agregar pan de bonoProductos: 0Total: 0"` → falta el segundo `await fixture.whenStable()` después del clic (es el error del tema 9). En el paso 3 falla → `querySelectorAll('p')[1]` cuenta desde 0: el párrafo del total es el `[1]`, no el `[2]`.

### Tema 5: Angular Testing Library · Intermedio · 20 min

#### Explicación

**Angular Testing Library** (`@testing-library/angular`) prueba los componentes como los usa una persona: busca «el botón que dice Agregar pan de bono», no `querySelector('button')`. **render** crea el componente y espera a que se pinte; **screen.getByRole** busca por **rol** (botón, encabezado, casilla) y nombre visible; **fireEvent.click** toca. Se instala aparte: `npm install -D @testing-library/angular` (probado con Angular 22.3).

La documentación de Testing Library recomienda `userEvent`, que imita mejor a una persona, pero viene en otro paquete (`@testing-library/user-event`) que no estaba instalado en el laboratorio; por eso aquí se usa `fireEvent`, que viene incluido.

#### Ejemplos

```animacion
a22-testing-library
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `render` | Crea el componente y espera a que se pinte | — |
| `screen.getByRole` | Busca por rol y nombre visible, como una persona | `querySelector` frágil |
| `fireEvent.click` | Toca el botón | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · render y getByText**

El mismo componente del tema 4, probado con Testing Library: solo revisa que se vea «Total: 0».

`src/app/carrito.ts`, `src/app/app.ts` y `src/app/app.html` quedan igual que en el tema 4.

`src/app/app.spec.ts`

```ts
import { render, screen } from '@testing-library/angular';
import { App } from './app';

describe('App con Testing Library', () => {
  it('muestra el total en 0', async () => { // Testing Library dibuja el componente con una sola función
    await render(App);
    expect(screen.getByText('Total: 0')).toBeTruthy(); // Busca por el texto que ve el usuario, sin selectores CSS
  });
});
```

```salida
$ ng test --watch=false --reporters=verbose --include src/app/app.spec.ts
 ✓  mi-primera-app  src/app/app.spec.ts > App con Testing Library > muestra el total en 0 147ms

 Test Files  1 passed (1)
      Tests  1 passed (1)
```

`getByText('Total: 0')` busca un elemento cuyo texto sea exactamente ese. Si no lo encuentra, la prueba falla ahí mismo.

**Ejemplo 2 · Buscar el botón por su rol y tocarlo**

`src/app/app.spec.ts`

```ts
import { fireEvent, render, screen } from '@testing-library/angular';
import { App } from './app';

describe('App con Testing Library', () => { // findByText (abajo) espera a que aparezca el texto
  it('agrega un pan de bono', async () => {
    await render(App);
    fireEvent.click(screen.getByRole('button', { name: 'Agregar pan de bono' })); // getByRole busca el botón por su nombre accesible, como lo haría un lector de pantalla
    expect(await screen.findByText('Total: 2500')).toBeTruthy();
  });
});
```

```salida
$ ng test --watch=false --reporters=verbose --include src/app/app.spec.ts
 ✓  mi-primera-app  src/app/app.spec.ts > App con Testing Library > agrega un pan de bono 1152ms

 Test Files  1 passed (1)
      Tests  1 passed (1)
```

`findByText` espera (hasta un segundo) a que aparezca el texto, así que no hace falta `whenStable()`.

**Ejemplo 3 · Cuando el nombre no coincide**

La misma prueba buscando un botón llamado «Agregar pan».

`src/app/app.spec.ts`

```ts
import { fireEvent, render, screen } from '@testing-library/angular';
import { App } from './app';

describe('App con Testing Library', () => {
  it('agrega un pan de bono', async () => {
    await render(App);
    fireEvent.click(screen.getByRole('button', { name: 'Agregar pan' })); // Error a propósito: no existe un botón con ese nombre exacto y la prueba falla
    expect(await screen.findByText('Total: 2500')).toBeTruthy();
  });
});
```

```salida
$ ng test --watch=false --include src/app/app.spec.ts
 ❯  mi-primera-app  src/app/app.spec.ts (1 test | 1 failed) 783ms
     × agrega un pan de bono 762ms

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL   mi-primera-app  src/app/app.spec.ts > App con Testing Library > agrega un pan de bono
TestingLibraryElementError: Unable to find an accessible element with the role "button" and name "Agregar pan"

Here are the accessible roles:

  button:

  Name "Agregar pan de bono":
  <button />

  --------------------------------------------------
  paragraph:

  Name "":
  <p />

  Name "":
  <p />

  --------------------------------------------------

Ignored nodes: comments, script, style
<body>
  <div
    id="root0"
    ng-version="22.3.2"
  >
    <button>
      Agregar pan de bono
    </button>
    <p>
      Productos: 0
    </p>
    <p>
      Total: 0
    </p>
  </div>
</body>
 ❯ src/app/app.spec.ts:7:28
      5|   it('agrega un pan de bono', async () => {
      6|     await render(App);
      7|     fireEvent.click(screen.getByRole('button', { name: 'Agregar pan' }…
       |                            ^
      8|     expect(await screen.findByText('Total: 2500')).toBeTruthy();
      9|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯

 Test Files  1 failed (1)
      Tests  1 failed (1)
```

Debajo del error, la librería lista lo que sí encontró: `button: Name "Agregar pan de bono"`. Con `getByRole`, el nombre debe ser el texto completo del botón.

#### Comprueba que funciona

1. Con el componente del tema 4, cambia `app.spec.ts` por el del ejemplo 1 y ejecuta `ng test --watch=false --reporters=verbose --include src/app/app.spec.ts`. Debes ver: `✓ … App con Testing Library > muestra el total en 0`.
2. Cambia al ejemplo 2 y ejecuta lo mismo. Debes ver: `✓ … agrega un pan de bono`.
3. Cambia al ejemplo 3 (nombre «Agregar pan») y ejecuta lo mismo. Debes ver: `Unable to find an accessible element with the role "button" and name "Agregar pan"` y debajo `Name "Agregar pan de bono"`.

**Si no ves eso:** la terminal dice que no encuentra `@testing-library/angular` → no está instalado en tu proyecto: instálalo con `npm install -D @testing-library/angular`. En el paso 2 falla con `getByRole` → el nombre debe ser el texto completo del botón, con la misma mayúscula.

### Tema 6: Pruebas de signals y computed · Básico · 15 min

#### Explicación

Un **signal** se lee en una prueba igual que en la aplicación: llamándolo. Un **computed** entrega el valor nuevo en cuanto lo lees, así que después de `carrito.agregar(...)` el total ya está listo, sin esperar nada. Por eso las pruebas de servicios con signals son las más sencillas: llamar, revisar.

#### Ejemplos

```animacion
a22-signals
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Probar un signal | Se llama y se compara el valor | — |
| Probar un `computed` | Cambiar el signal y leer el calculado | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un signal suelto**

Un signal y un computed creados dentro de la prueba, sin servicio ni TestBed.

`src/app/doble.spec.ts`

```ts
import { computed, signal } from '@angular/core';

describe('signal y computed', () => {
  it('el computed se recalcula solo', () => {
    // Los signals se prueban sin TestBed: son funciones normales
    const cantidad = signal(1);
    const doble = computed(() => cantidad() * 2);
    cantidad.set(5);
    expect(doble()).toBe(10);
  });
});
```

```salida
$ ng test --watch=false --reporters=verbose --include src/app/doble.spec.ts
 ✓  mi-primera-app  src/app/doble.spec.ts > signal y computed > el computed se recalcula solo 6ms

 Test Files  1 passed (1)
      Tests  1 passed (1)
```

Un signal no necesita a Angular para funcionar: `cantidad.set(5)` y `doble()` ya da 10.

**Ejemplo 2 · El total del carrito**

El carrito del tema 3: dos productos y el total revisado después de cada uno.

`src/app/carrito.ts` queda igual que en el tema 3.

`src/app/carrito.spec.ts`

```ts
import { TestBed } from '@angular/core/testing';
import { Carrito } from './carrito';

describe('Carrito', () => {
  it('el total (computed) sigue a los productos', () => {
    const carrito = TestBed.inject(Carrito);
    carrito.agregar({ nombre: 'Pan de bono', precio: 2500 });
    // El computed se actualiza con cada producto agregado
    expect(carrito.total()).toBe(2500);
    carrito.agregar({ nombre: 'Almojábana', precio: 2200 });
    expect(carrito.total()).toBe(4700);
  });
});
```

```salida
$ ng test --watch=false --reporters=verbose --include src/app/carrito.spec.ts
 ✓  mi-primera-app  src/app/carrito.spec.ts > Carrito > el total (computed) sigue a los productos 116ms

 Test Files  1 passed (1)
      Tests  1 passed (1)
```

`total()` es un computed: después de cada `agregar` ya trae la suma nueva (2500 y luego 4700).

#### Comprueba que funciona

1. Crea `src/app/doble.spec.ts` del ejemplo 1 y ejecuta `ng test --watch=false --reporters=verbose --include src/app/doble.spec.ts`. Debes ver: `✓ … signal y computed > el computed se recalcula solo`.
2. Cambia `carrito.spec.ts` por el del ejemplo 2 y ejecuta `ng test --watch=false --reporters=verbose --include src/app/carrito.spec.ts`. Debes ver: `✓ … Carrito > el total (computed) sigue a los productos`.

**Si no ves eso:** la terminal dice que no encuentra `computed` o `signal` → se importan de `@angular/core`, en la primera línea del archivo. La terminal dice que `total` no existe → tu `carrito.ts` no es el del tema 3: le falta la línea del `computed`.

### Tema 7: Pruebas de HTTP: provideHttpClientTesting y HttpTestingController · Intermedio · 20 min

#### Explicación

Una prueba no debe depender de un servidor real: puede estar apagado o cambiar sus datos. **provideHttpClientTesting()** cambia el servidor por uno de mentira, y **HttpTestingController** lo controla: `expectOne` revisa que se pidió una dirección y `flush` responde con los datos que tú decides. `verify()` falla si quedó alguna petición sin responder.

#### Ejemplos

```animacion
a22-http
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `provideHttpClientTesting()` | Reemplaza el HTTP real por uno de mentira | La prueba saldría a internet |
| `HttpTestingController` | Entrega y revisa cada petición | — |
| `verify()` | Falla si quedó una petición sin responder | `Expected no open requests` pasa inadvertido |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Responder una petición**

Un servicio que pide los productos con `HttpClient`, y una prueba que responde con una mantecada.

`src/app/catalogo.ts`

```ts
import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export interface Producto {
  nombre: string;
  precio: number;
}

@Injectable({ providedIn: 'root' })
export class Catalogo {
  private http = inject(HttpClient);

  productos() {
    // get<Producto[]> le dice a TypeScript qué forma tiene la respuesta
    return this.http.get<Producto[]>('/api/productos');
  }
}
```

`src/app/catalogo.spec.ts`

```ts
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Catalogo, Producto } from './catalogo';

describe('Catalogo', () => {
  it('pide /api/productos y entrega lo que responde el servidor', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()], // provideHttpClientTesting reemplaza el servidor real por uno controlado por la prueba
    });
    const http = TestBed.inject(HttpTestingController);
    let recibidos: Producto[] = [];
    TestBed.inject(Catalogo).productos().subscribe((lista) => (recibidos = lista));
    http.expectOne('/api/productos').flush([{ nombre: 'Mantecada', precio: 3000 }]); // expectOne comprueba que se pidió esa dirección y flush entrega la respuesta falsa
    expect(recibidos).toEqual([{ nombre: 'Mantecada', precio: 3000 }]);
  });
});
```

```salida
$ ng test --watch=false --reporters=verbose --include src/app/catalogo.spec.ts
 ✓  mi-primera-app  src/app/catalogo.spec.ts > Catalogo > pide /api/productos y entrega lo que responde el servidor 46ms

 Test Files  1 passed (1)
      Tests  1 passed (1)
```

Ninguna petición salió a internet: `flush` le dio al servicio la lista que escribiste en la prueba.

**Ejemplo 2 · Una petición olvidada**

Ahora `verify()` corre después de cada prueba (en `afterEach`), y una segunda prueba pide los productos sin responder.

`src/app/catalogo.ts` queda igual que en el ejemplo 1.

`src/app/catalogo.spec.ts`

```ts
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Catalogo, Producto } from './catalogo';

describe('Catalogo', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('pide /api/productos y entrega lo que responde el servidor', () => { // verify falla si quedó alguna petición sin responder
    let recibidos: Producto[] = [];
    TestBed.inject(Catalogo).productos().subscribe((lista) => (recibidos = lista));
    http.expectOne('/api/productos').flush([{ nombre: 'Mantecada', precio: 3000 }]);
    expect(recibidos).toEqual([{ nombre: 'Mantecada', precio: 3000 }]);
  });

  it('olvida responder la petición', () => { // Error a propósito: esta prueba pide y no responde; verify la hace fallar
    TestBed.inject(Catalogo).productos().subscribe();
  });
});
```

```salida
$ ng test --watch=false --include src/app/catalogo.spec.ts
 ❯  mi-primera-app  src/app/catalogo.spec.ts (2 tests | 1 failed) 125ms
     × olvida responder la petición 26ms

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL   mi-primera-app  src/app/catalogo.spec.ts > Catalogo > olvida responder la petición
Error: Expected no open requests, found 1: GET /api/productos
 ❯ src/app/catalogo.spec.ts:16:24
     14|   });
     15|
     16|   afterEach(() => http.verify());
       |                        ^
     17|
     18|   it('pide /api/productos y entrega lo que responde el servidor', () =…

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯

 Test Files  1 failed (1)
      Tests  1 failed | 1 passed (2)
```

La primera prueba pasa. La segunda falla en `verify()`: quedó un `GET /api/productos` sin respuesta.

#### Comprueba que funciona

1. Crea `catalogo.ts` y `catalogo.spec.ts` del ejemplo 1 y ejecuta `ng test --watch=false --reporters=verbose --include src/app/catalogo.spec.ts`. Debes ver: `✓ … Catalogo > pide /api/productos y entrega lo que responde el servidor`.
2. Cambia `catalogo.spec.ts` por el del ejemplo 2 y ejecuta `ng test --watch=false --include src/app/catalogo.spec.ts`. Debes ver: `Error: Expected no open requests, found 1: GET /api/productos` y `Tests  1 failed | 1 passed (2)`.

**Si no ves eso:** falla con `Expected one matching request` → la dirección de `expectOne` debe ser idéntica a la del servicio, `'/api/productos'`. La terminal dice que no encuentra `provideHttpClientTesting` → se importa de `@angular/common/http/testing`, no de `@angular/common/http`.

### Tema 8: Pruebas de HTTP con httpResource · Intermedio · 15 min

#### Explicación

`httpResource` usa `HttpClient` por dentro, así que se prueba con el mismo servidor de mentira. La diferencia es el momento: `httpResource` no pide apenas se crea, sino cuando Angular revisa los cambios. **TestBed.tick()** hace esa revisión en la prueba; luego se responde con `flush` y se espera con `whenStable()` para leer `value()`.

#### Ejemplos

```animacion
a22-http-resource
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `TestBed.tick()` | Hace que `httpResource` dispare su petición | `Expected one matching request, found none` |
| `expectOne(…).flush(datos)` | Responde la petición de mentira | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Probar un httpResource**

Un servicio con la lista de productos en un `httpResource`, y su prueba.

`src/app/productos.ts`

```ts
import { Injectable } from '@angular/core';
import { httpResource } from '@angular/common/http';

export interface Producto {
  nombre: string;
  precio: number;
}

@Injectable({ providedIn: 'root' })
export class Productos {
  // httpResource hace la petición al crearse el servicio
  lista = httpResource<Producto[]>(() => '/api/productos');
}
```

`src/app/productos.spec.ts`

```ts
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Productos } from './productos';

describe('Productos', () => {
  it('httpResource guarda la respuesta en value()', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    const productos = TestBed.inject(Productos);
    TestBed.tick(); // tick hace que el resource lance su petición antes de buscarla
    http.expectOne('/api/productos').flush([{ nombre: 'Mantecada', precio: 3000 }]); // Espera a que Angular procese la respuesta
    await TestBed.inject(ApplicationRef).whenStable();
    expect(productos.lista.value()).toEqual([{ nombre: 'Mantecada', precio: 3000 }]);
  });
});
```

```salida
$ ng test --watch=false --reporters=verbose --include src/app/productos.spec.ts
 ✓  mi-primera-app  src/app/productos.spec.ts > Productos > httpResource guarda la respuesta en value() 76ms

 Test Files  1 passed (1)
      Tests  1 passed (1)
```

`ApplicationRef.whenStable()` espera a que el recurso guarde la respuesta; después `value()` ya tiene la lista.

**Ejemplo 2 · Sin TestBed.tick()**

La misma prueba sin la línea `TestBed.tick();`.

`src/app/productos.spec.ts`

```ts
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Productos } from './productos';

describe('Productos', () => {
  it('httpResource guarda la respuesta en value()', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    const productos = TestBed.inject(Productos);
    http.expectOne('/api/productos').flush([{ nombre: 'Mantecada', precio: 3000 }]); // Error a propósito: sin TestBed.tick() la petición aún no existe y expectOne falla
    await TestBed.inject(ApplicationRef).whenStable();
    expect(productos.lista.value()).toEqual([{ nombre: 'Mantecada', precio: 3000 }]);
  });
});
```

```salida
$ ng test --watch=false --include src/app/productos.spec.ts
 ❯  mi-primera-app  src/app/productos.spec.ts (1 test | 1 failed) 71ms
     × httpResource guarda la respuesta en value() 65ms

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL   mi-primera-app  src/app/productos.spec.ts > Productos > httpResource guarda la respuesta en value()
Error: Expected one matching request for criteria "Match URL: /api/productos", found none.
 ❯ src/app/productos.spec.ts:14:10
     12|     const http = TestBed.inject(HttpTestingController);
     13|     const productos = TestBed.inject(Productos);
     14|     http.expectOne('/api/productos').flush([{ nombre: 'Mantecada', pre…
       |          ^
     15|     await TestBed.inject(ApplicationRef).whenStable();
     16|     expect(productos.lista.value()).toEqual([{ nombre: 'Mantecada', pr…

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯

 Test Files  1 failed (1)
      Tests  1 failed (1)
```

`expectOne` no encontró ninguna petición: sin `TestBed.tick()`, el recurso todavía no había pedido nada.

#### Comprueba que funciona

1. Crea `productos.ts` y `productos.spec.ts` del ejemplo 1 y ejecuta `ng test --watch=false --reporters=verbose --include src/app/productos.spec.ts`. Debes ver: `✓ … Productos > httpResource guarda la respuesta en value()`.
2. Borra la línea `TestBed.tick();` (ejemplo 2) y ejecuta `ng test --watch=false --include src/app/productos.spec.ts`. Debes ver: `Error: Expected one matching request for criteria "Match URL: /api/productos", found none.` Vuelve a poner la línea.

**Si no ves eso:** en el paso 1 falla en el `toEqual` → falta el `await` antes de `TestBed.inject(ApplicationRef).whenStable()`. La terminal dice que no encuentra `ApplicationRef` → se importa de `@angular/core`.

### Tema 9: El error más común: revisar antes de whenStable · Básico · 10 min

#### Explicación

Al tocar un botón, el dato cambia al instante, pero Angular pinta la página un momento después. Si la prueba revisa el texto justo después del clic, encuentra la página vieja y falla, aunque el código esté bien. La solución es esperar con `await fixture.whenStable()` antes de revisar (o usar `findBy` de Testing Library).

#### Ejemplos

```animacion
a22-sin-whenstable
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Clic sin `whenStable` | Se lee el HTML antes de que Angular lo actualice | El total sigue en 0 y la prueba falla |
| `await fixture.whenStable()` después del clic | Espera la actualización | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El error**

La prueba del tema 4 sin el `await fixture.whenStable()` que va después del clic. Los demás archivos quedan igual que en el tema 4.

`src/app/app.spec.ts`

```ts
import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  it('al tocar el botón el total sube a 2500', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable(); // Error a propósito: falta esperar a que se dibuje después del clic
    const pagina = fixture.nativeElement as HTMLElement;
    pagina.querySelector('button')!.click();
    expect(pagina.textContent).toContain('Total: 2500');
  });
});
```

```salida
$ ng test --watch=false --include src/app/app.spec.ts
 ❯  mi-primera-app  src/app/app.spec.ts (1 test | 1 failed) 201ms
     × al tocar el botón el total sube a 2500 193ms

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL   mi-primera-app  src/app/app.spec.ts > App > al tocar el botón el total sube a 2500
AssertionError: expected 'Agregar pan de bonoProductos: 0Total:…' to contain 'Total: 2500'

Expected: "Total: 2500"
Received: "Agregar pan de bonoProductos: 0Total: 0"

 ❯ src/app/app.spec.ts:10:32
      8|     const pagina = fixture.nativeElement as HTMLElement;
      9|     pagina.querySelector('button')!.click();
     10|     expect(pagina.textContent).toContain('Total: 2500');
       |                                ^
     11|   });
     12| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯

 Test Files  1 failed (1)
      Tests  1 failed (1)
```

`Expected` es lo que la prueba esperaba; `Received`, todo el texto que había. Dice «Total: 0»: la página no se había actualizado. No hay un error en el carrito, falta una espera.

**Ejemplo 2 · El arreglo**

La misma prueba con la espera después del clic.

`src/app/app.spec.ts`

```ts
import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  it('al tocar el botón el total sube a 2500', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const pagina = fixture.nativeElement as HTMLElement;
    pagina.querySelector('button')!.click();
    // Corregido: esperar antes de revisar el texto
    await fixture.whenStable();
    expect(pagina.textContent).toContain('Total: 2500');
  });
});
```

```salida
$ ng test --watch=false --reporters=verbose --include src/app/app.spec.ts
 ✓  mi-primera-app  src/app/app.spec.ts > App > al tocar el botón el total sube a 2500 52ms

 Test Files  1 passed (1)
      Tests  1 passed (1)
```

Con `await fixture.whenStable()` (línea 10), la prueba lee la página ya actualizada.

#### Comprueba que funciona

1. Con el componente del tema 4, pon en `app.spec.ts` el ejemplo 1 (sin la espera después del clic) y ejecuta `ng test --watch=false --include src/app/app.spec.ts`. Debes ver: `AssertionError: expected 'Agregar pan de bonoProductos: 0Total:…' to contain 'Total: 2500'` y `Received: "Agregar pan de bonoProductos: 0Total: 0"`.
2. Agrega `await fixture.whenStable();` después del clic (ejemplo 2) y ejecuta `ng test --watch=false --reporters=verbose --include src/app/app.spec.ts`. Debes ver: `✓ … App > al tocar el botón el total sube a 2500` y `Tests  1 passed (1)`.

**Si no ves eso:** en el paso 2 sigue fallando → escribiste `fixture.whenStable()` sin `await`: sin él la prueba no espera. Falla con `Received` sin «Agregar pan de bono» → tu `app.html` no es el del tema 4.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng22-runner
pregunta: ¿Cuál es el runner de pruebas por defecto desde Angular 21?
texto: Vitest
pista: Reemplazó a Karma/Jasmine.
paso: Antes ng new traía Karma y Jasmine.
paso: Desde Angular 21 el runner por defecto es Vitest.
```

```practica
id: ng22-expect
pregunta: ¿Qué palabra clave hace la comprobación del resultado en una prueba, como toBe(4700)?
texto: expect
pista: "Espero que el resultado sea...".
paso: describe agrupa e it nombra la prueba.
paso: expect(resultado).toBe(...) hace la comprobación.
```

```practica
id: ng22-whenstable
pregunta: Tras disparar un cambio en un componente, ¿qué debes esperar antes de revisar el HTML renderizado?
opciones:
- Un setTimeout de 1 segundo
- [x] whenStable(), a que Angular termine de actualizar
- Nada, el HTML ya está listo
- Recargar la página de prueba
pista: Revisar antes de tiempo es el error más común del capítulo.
paso: El render no es instantáneo tras el cambio.
paso: Se espera a whenStable() y recién ahí se revisa el DOM.
```
