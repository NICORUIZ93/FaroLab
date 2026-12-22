# Módulo 23: Testing E2E

**Objetivo:** escribir pruebas de punta a punta con Playwright que abren la tienda en un navegador de verdad, agregan productos al carrito y revisan el total, buscando los elementos por su rol y sin esperas fijas.

**Vienes de:** [Módulo 22: Testing con Vitest](/curso/angular/22).

**Sigues con:** [Módulo 24: Autenticación](/curso/angular/24).

Cada ejemplo trae los archivos completos: cópialos en tu aplicación (carpeta `src/app` para la tienda, carpeta `e2e` para las pruebas), enciende la tienda con `ng serve` y corre el mismo comando en otra terminal.

## Aprende construyendo

### Tema 1: Qué es una prueba E2E · Básico · 10 min

#### Explicación

Una **prueba E2E** (end to end, de punta a punta) abre la aplicación completa en un navegador de verdad y la usa como una persona: entra a la página, toca botones, escribe y lee lo que aparece. Las pruebas unitarias del capítulo 22 revisan piezas sueltas y corren en milisegundos; una E2E revisa que todo funcione junto, pero tarda segundos. Por eso se escriben pocas, para los caminos importantes: comprar, iniciar sesión.

#### Ejemplos

```animacion
a23-e2e
```

![Captura real de la terminal: salida de `npx playwright test e2e/tienda.spec.ts` ejecutado en el laboratorio](./figures/m23-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Prueba E2E | Recorre la app como una persona: abre, toca y lee | Solo habría pruebas de funciones sueltas |
| La tienda (`app.ts`) | La app real que las pruebas van a recorrer | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · La tienda que vamos a probar**

Una tienda con tres productos que llegan del «servidor» un segundo después de abrir, un botón por producto y el total. Es la misma en todo el capítulo.

`src/app/app.ts`

```ts
import { Component, computed, signal } from '@angular/core';

interface Producto {
  id: number;
  nombre: string;
  precio: number;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  productos = signal<Producto[]>([]);
  carrito = signal<Producto[]>([]);
  total = computed(() => this.carrito().reduce((suma, p) => suma + p.precio, 0));

  constructor() {
    // Simula un servidor lento: los productos llegan después de 1 segundo.
    setTimeout(() => this.productos.set([
      { id: 1, nombre: 'Pan de bono', precio: 2500 },
      { id: 2, nombre: 'Almojábana', precio: 2200 },
      { id: 3, nombre: 'Mantecada', precio: 3000 },
    ]), 1000);
  }

  agregar(p: Producto) {
    this.carrito.update((lista) => [...lista, p]);
  }
}
```

`src/app/app.html`

```html
<!-- La página que prueban los ejemplos E2E de este capítulo -->
<h1>Panadería La Espiga</h1>
@if (productos().length === 0) {
  <p>Cargando productos…</p>
}
<ul>
  @for (p of productos(); track p.id) {
    <li>
      {{ p.nombre }}: {{ p.precio }}
      <!-- La clase boton-azul solo da estilo; las pruebas buscan el botón por su texto -->
      <button class="boton-azul" (click)="agregar(p)">Agregar {{ p.nombre }}</button>
    </li>
  }
</ul>
<p>En el carrito: {{ carrito().length }}</p>
<p>Total: {{ total() }}</p>
```

```resultado
<h1>Panadería La Espiga</h1>
<ul>
  <li>Pan de bono: 2500 <button>Agregar Pan de bono</button></li>
  <li>Almojábana: 2200 <button>Agregar Almojábana</button></li>
  <li>Mantecada: 3000 <button>Agregar Mantecada</button></li>
</ul>
<p>En el carrito: 0</p>
<p>Total: 0</p>
```

Durante el primer segundo la página dice «Cargando productos…» y la lista está vacía; después aparecen los tres productos. Las pruebas E2E tienen que vivir con esa espera.

**Ejemplo 2 · Lo que hace una prueba E2E**

Una persona entra, toca «Agregar Pan de bono» y «Agregar Mantecada», y lee el total. La prueba hace lo mismo (el tema 2 explica cada línea).

`e2e/tienda.spec.ts`

```ts
import { test, expect } from '@playwright/test'; // page.goto('/') usa la dirección base de playwright.config.ts

test('agregar dos productos y ver el total', async ({ page }) => { // Playwright abre un navegador real y recorre la app como un usuario
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Panadería La Espiga' })).toBeVisible();

  await page.getByRole('button', { name: 'Agregar Pan de bono' }).click(); // Busca el botón por su rol y su nombre visible
  await page.getByRole('button', { name: 'Agregar Mantecada' }).click();

  await expect(page.getByText('En el carrito: 2')).toBeVisible();
  await expect(page.getByText('Total: 5500')).toBeVisible(); // expect espera hasta que el texto aparezca o se acabe el tiempo
});
```

Para correrla hacen falta Playwright y su configuración, que se instalan en el tema 2. Ya con eso, y la tienda encendida:

```salida
$ npx playwright test e2e/tienda.spec.ts
Running 1 test using 1 worker

  ✓  1 e2e/tienda.spec.ts:3:5 › agregar dos productos y ver el total (2.2s)

  1 passed (5.1s)
```

Después de tocar «Agregar Pan de bono» y luego «Agregar Mantecada»:

```resultado
<h1>Panadería La Espiga</h1>
<ul>
  <li>Pan de bono: 2500 <button>Agregar Pan de bono</button></li>
  <li>Almojábana: 2200 <button>Agregar Almojábana</button></li>
  <li>Mantecada: 3000 <button>Agregar Mantecada</button></li>
</ul>
<p>En el carrito: 2</p>
<p>Total: 5500</p>
```

El resultado es la página como la dejó la prueba. Una prueba unitaria revisaría solo que `total()` sume 2500 + 3000; esta pasa por el HTML, los clics y el carrito a la vez.

#### Comprueba que funciona

1. Copia `app.ts` y `app.html` del ejemplo 1, guarda y, con `ng serve` encendido, abre `http://localhost:4200`. Debes ver: «Cargando productos…» durante un segundo y después los tres productos, «En el carrito: 0» y «Total: 0».
2. Toca «Agregar Pan de bono» y «Agregar Mantecada» con el mouse. Debes ver: «En el carrito: 2» y «Total: 5500», lo mismo que revisará la prueba E2E.

**Si no ves eso:** la lista nunca aparece → el `setTimeout` quedó fuera del constructor o falta `this.productos.set(...)`. Los botones dicen «Agregar» sin nombre → dentro del botón debe ir `Agregar {{ p.nombre }}`.

### Tema 2: Playwright · Básico · 20 min

#### Explicación

**Playwright** es una herramienta para controlar navegadores (Chromium, Firefox y WebKit) desde código. Se agrega al proyecto con `npm init playwright@latest`. Las pruebas se corren con `npx playwright test`, con la aplicación encendida en otra terminal (`ng serve`). En una prueba, **test** crea la prueba y **page** es la pestaña del navegador que la prueba controla.

#### Ejemplos

```animacion
a23-playwright
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `npm init playwright@latest` | Instala Playwright y crea `e2e/` | — |
| `playwright.config.ts` | Dónde están las pruebas (`testDir`) y la app (`baseURL`) | `Cannot navigate to invalid URL` |
| `ng serve` encendido | La prueba visita la app de verdad | Error de conexión en `page.goto` |
| `test` y `page` | La prueba y la pestaña que controla | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Instalarlo en tu proyecto**

En el laboratorio de este curso Playwright ya estaba instalado, así que estos pasos no se ejecutaron aquí:

1. En la carpeta del proyecto, corre `npm init playwright@latest`.
2. Responde las preguntas: TypeScript, la carpeta `e2e` y sí a descargar los navegadores.
3. Queda creado `playwright.config.ts` y una prueba de ejemplo en `e2e/`.
4. La carpeta `e2e/` está fuera de `src/`, así que `ng test` no la mezcla con las pruebas unitarias.

**Ejemplo 2 · La configuración y la primera prueba**

`playwright.config.ts` dice dónde están las pruebas y dónde está la aplicación. La prueba solo abre la tienda y busca el título.

`playwright.config.ts`

```ts
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://localhost:4200' },
});
```

`e2e/tienda.spec.ts`

```ts
import { test, expect } from '@playwright/test';

test('la tienda abre', async ({ page }) => { // Primera prueba: solo comprueba que la página carga
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Panadería La Espiga' })).toBeVisible();
});
```

```salida
$ npx playwright test e2e/tienda.spec.ts
Running 1 test using 1 worker

  ✓  1 e2e/tienda.spec.ts:3:5 › la tienda abre (667ms)

  1 passed (2.7s)
```

`page.goto('/')` abre `http://localhost:4200/` (la `baseURL` más `/`). `toBeVisible()` revisa que el título se vea.

**Ejemplo 3 · Una prueba que falla**

La prueba del tema 1 esperando un total de 5000 (el real es 5500).

`e2e/tienda.spec.ts`

```ts
import { test, expect } from '@playwright/test';

test('agregar dos productos y ver el total', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Panadería La Espiga' })).toBeVisible();

  await page.getByRole('button', { name: 'Agregar Pan de bono' }).click();
  await page.getByRole('button', { name: 'Agregar Mantecada' }).click(); // La comprobación del total falla a propósito: 2500 + 3000 es 5500, no 5000

  await expect(page.getByText('En el carrito: 2')).toBeVisible();
  await expect(page.getByText('Total: 5000')).toBeVisible();
});
```

```salida
$ npx playwright test e2e/tienda.spec.ts
Running 1 test using 1 worker

  ✘  1 e2e/tienda.spec.ts:3:5 › agregar dos productos y ver el total (6.9s)

  1) e2e/tienda.spec.ts:3:5 › agregar dos productos y ver el total ─────────────────────────────────

    Error: expect(locator).toBeVisible() failed

    Locator: getByText('Total: 5000')
    Expected: visible
    Timeout: 5000ms
    Error: element(s) not found

    Call log:
      - Expect "toBeVisible" with timeout 5000ms
      - waiting for getByText('Total: 5000')

       9 |
      10 |   await expect(page.getByText('En el carrito: 2')).toBeVisible();
    > 11 |   await expect(page.getByText('Total: 5000')).toBeVisible();
         |                                               ^
      12 | });
      13 |

  1 failed
    e2e/tienda.spec.ts:3:5 › agregar dos productos y ver el total ──────────────────────────────────
```

Playwright esperó 5 segundos a que apareciera «Total: 5000» y no lo encontró. El `>` señala la línea 11, la que falló.

#### Comprueba que funciona

1. Con Playwright instalado (`npm init playwright@latest`), deja `playwright.config.ts` y `e2e/tienda.spec.ts` como en el ejemplo 2. Con `ng serve` encendido, ejecuta en otra terminal `npx playwright test e2e/tienda.spec.ts`. Debes ver: `✓  1 e2e/tienda.spec.ts:3:5 › la tienda abre` y `1 passed`.
2. Cambia `e2e/tienda.spec.ts` por el del ejemplo 2 del tema 1 y ejecuta lo mismo. Debes ver: `› agregar dos productos y ver el total` y `1 passed`.
3. Cambia `Total: 5500` por `Total: 5000` (ejemplo 3) y ejecuta. Debes ver: `Locator: getByText('Total: 5000')`, `Error: element(s) not found` y `1 failed`. Vuelve a poner 5500.

4. **Rompe y comprueba · 2 min:** en `playwright.config.ts` cambia el puerto de `baseURL` a `4300` y ejecuta `npx playwright test e2e/tienda.spec.ts`. Debes ver: `Error: page.goto: net::ERR_CONNECTION_REFUSED at http://localhost:4300/` y `1 failed`: en ese puerto no hay nada. Vuelve a `4200`.

**Si no ves eso:** la prueba falla con un error de conexión en `page.goto` → la tienda no está encendida: corre `ng serve` en otra terminal y déjala abierta. Playwright dice que no encuentra pruebas → `testDir` en `playwright.config.ts` debe ser `'./e2e'` y el archivo debe terminar en `.spec.ts`.

### Tema 3: Selectores por rol: getByRole · Básico · 15 min

#### Explicación

Un **selector** (locator) dice qué elemento buscar en la página. **getByRole** busca como lo haría una persona (o un lector de pantalla): por **rol** (`button`, `heading`, `listitem`, `link`) y por **nombre**, que es el texto visible. **getByText** busca un texto. Estos selectores no dependen de clases de CSS ni de la estructura del HTML.

#### Ejemplos

```animacion
a23-getbyrole
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `getByRole('button', { name: … })` | Busca por rol y texto visible | — |
| `getByText` | Busca un texto en la página | — |
| `expect(…).toBeVisible()` | Espera hasta que aparezca o se acabe el tiempo | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Encabezado, botón y texto**

El `<h1>` tiene rol `heading`, cada `<button>` tiene rol `button` y su nombre es el texto que se ve.

`e2e/tienda.spec.ts`

```ts
import { test, expect } from '@playwright/test';

test('agregar un pan de bono', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Panadería La Espiga' })).toBeVisible();
  await page.getByRole('button', { name: 'Agregar Pan de bono' }).click(); // Un solo clic: la prueba más pequeña que recorre el flujo de compra
  await expect(page.getByText('Total: 2500')).toBeVisible();
});
```

```salida
$ npx playwright test e2e/tienda.spec.ts
Running 1 test using 1 worker

  ✓  1 e2e/tienda.spec.ts:3:5 › agregar un pan de bono (1.7s)

  1 passed (4.6s)
```

El nombre se busca como un pedazo del texto, sin importar mayúsculas: `'agregar pan'` también encontraría «Agregar Pan de bono».

**Ejemplo 2 · Cuando el nombre coincide con varios**

La misma prueba buscando un botón llamado solo «Agregar».

`e2e/tienda.spec.ts`

```ts
import { test, expect } from '@playwright/test';

test('agregar un pan de bono', async ({ page }) => { // Error a propósito más abajo: «Agregar» coincide con varios botones y Playwright no sabe cuál tocar
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Panadería La Espiga' })).toBeVisible();
  await page.getByRole('button', { name: 'Agregar' }).click();
  await expect(page.getByText('Total: 2500')).toBeVisible();
});
```

```salida
$ npx playwright test e2e/tienda.spec.ts
Running 1 test using 1 worker

  ✘  1 e2e/tienda.spec.ts:3:5 › agregar un pan de bono (1.4s)

  1) e2e/tienda.spec.ts:3:5 › agregar un pan de bono ───────────────────────────────────────────────

    Error: locator.click: Error: strict mode violation: getByRole('button', { name: 'Agregar' }) resolved to 3 elements:
        1) <button class="boton-azul">Agregar Pan de bono</button> aka getByRole('button', { name: 'Agregar Pan de bono' })
        2) <button class="boton-azul">Agregar Almojábana</button> aka getByRole('button', { name: 'Agregar Almojábana' })
        3) <button class="boton-azul">Agregar Mantecada</button> aka getByRole('button', { name: 'Agregar Mantecada' })

    Call log:
      - waiting for getByRole('button', { name: 'Agregar' })

      4 |   await page.goto('/');
      5 |   await expect(page.getByRole('heading', { name: 'Panadería La Espiga' })).toBeVisible();
    > 6 |   await page.getByRole('button', { name: 'Agregar' }).click();
        |                                                       ^
      7 |   await expect(page.getByText('Total: 2500')).toBeVisible();
      8 | });
      9 |

  1 failed
    e2e/tienda.spec.ts:3:5 › agregar un pan de bono ────────────────────────────────────────────────
```

«Agregar» está en los tres botones (`resolved to 3 elements`). Playwright no adivina cuál tocar: lista los tres con el nombre que señala a cada uno, como `getByRole('button', { name: 'Agregar Pan de bono' })`.

#### Comprueba que funciona

1. Cambia `e2e/tienda.spec.ts` por el del ejemplo 1 y ejecuta `npx playwright test e2e/tienda.spec.ts`. Debes ver: `› agregar un pan de bono` y `1 passed`.
2. Cambia el nombre del botón por solo `'Agregar'` (ejemplo 2) y ejecuta. Debes ver: `strict mode violation: getByRole('button', { name: 'Agregar' }) resolved to 3 elements`, con los tres botones listados.
3. Vuelve a `'Agregar Pan de bono'` y ejecuta. Debes ver: `1 passed`.

**Si no ves eso:** en el paso 1 falla esperando el encabezado → tu `app.html` no tiene el `<h1>Panadería La Espiga</h1>` del tema 1, o el nombre está escrito distinto. En el paso 2 no sale `resolved to 3 elements` → la lista no tiene los tres productos: usa el `app.ts` del tema 1.

### Tema 4: Esperar sin sleeps · Intermedio · 15 min

#### Explicación

Una página real no está lista al instante: los productos llegan del servidor un momento después. Playwright **espera solo**: `click()` espera a que el botón exista y se pueda tocar, y `await expect(...)` vuelve a mirar hasta que se cumpla, por 5 segundos. Un **sleep** (esperar un tiempo fijo, como `waitForTimeout(2000)`) es mala idea: si el servidor tarda más, falla; si tarda menos, pierdes tiempo.

#### Ejemplos

```animacion
a23-esperar
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Espera automática | `click` y `expect` esperan a que el elemento aparezca | — |
| `waitForTimeout` (sleep fijo) | Espera un tiempo a ciegas | Pruebas lentas o que fallan según el día |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El clic ya espera**

El clic va justo después de abrir la página, cuando todavía dice «Cargando productos…».

`e2e/espera.spec.ts`

```ts
import { test, expect } from '@playwright/test';

test('el clic espera a que aparezca el botón', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Agregar Pan de bono' }).click(); // click espera solo a que el botón exista, sea visible y esté habilitado
  await expect(page.getByText('Total: 2500')).toBeVisible();
});
```

```salida
$ npx playwright test e2e/espera.spec.ts
Running 1 test using 1 worker

  ✓  1 e2e/espera.spec.ts:3:5 › el clic espera a que aparezca el botón (1.8s)

  1 passed (4.5s)
```

El botón aparece un segundo después, y aun así pasa: `click()` esperó a que existiera.

**Ejemplo 2 · count() no espera**

`count()` cuenta los productos que hay en ese instante.

`e2e/espera.spec.ts`

```ts
import { test, expect } from '@playwright/test';

test('cuenta los productos', async ({ page }) => { // Error a propósito más abajo: count() cuenta en ese instante, sin esperar a que lleguen los productos
  await page.goto('/');
  const cuantos = await page.getByRole('listitem').count();
  expect(cuantos).toBe(3);
});
```

```salida
$ npx playwright test e2e/espera.spec.ts
Running 1 test using 1 worker

  ✘  1 e2e/espera.spec.ts:3:5 › cuenta los productos (674ms)

  1) e2e/espera.spec.ts:3:5 › cuenta los productos ─────────────────────────────────────────────────

    Error: expect(received).toBe(expected) // Object.is equality

    Expected: 3
    Received: 0

      4 |   await page.goto('/');
      5 |   const cuantos = await page.getByRole('listitem').count();
    > 6 |   expect(cuantos).toBe(3);
        |                   ^
      7 | });
      8 |

  1 failed
    e2e/espera.spec.ts:3:5 › cuenta los productos ──────────────────────────────────────────────────
```

`Received: 0`: al contar, los productos todavía no habían llegado. `expect(cuantos)` revisa un número ya guardado, así que no puede volver a mirar.

**Ejemplo 3 · toHaveCount sí espera**

`e2e/espera.spec.ts`

```ts
import { test, expect } from '@playwright/test';

test('cuenta los productos', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('listitem')).toHaveCount(3); // toHaveCount reintenta hasta que haya 3 elementos
});
```

```salida
$ npx playwright test e2e/espera.spec.ts
Running 1 test using 1 worker

  ✓  1 e2e/espera.spec.ts:3:5 › cuenta los productos (2.4s)

  1 passed (4.2s)
```

`await expect(locator).toHaveCount(3)` vuelve a contar hasta que haya 3. Un `await page.waitForTimeout(2000)` antes de `count()` también pasa, pero espera siempre 2 segundos, y si un día el servidor tarda 3, falla.

#### Comprueba que funciona

1. Crea `e2e/espera.spec.ts` del ejemplo 1 y ejecuta `npx playwright test e2e/espera.spec.ts`. Debes ver: `› el clic espera a que aparezca el botón` y `1 passed`, aunque el botón tarda un segundo en aparecer.
2. Cambia al ejemplo 2 (`count()`) y ejecuta. Debes ver: `Expected: 3` y `Received: 0`.
3. Cambia al ejemplo 3 (`toHaveCount(3)`) y ejecuta. Debes ver: `› cuenta los productos` y `1 passed`.

**Si no ves eso:** en el paso 2 la prueba pasa → tu tienda no tiene la espera de un segundo: revisa el `setTimeout` de `app.ts` del tema 1. En el paso 3 falla → falta el `await` delante de `expect(...).toHaveCount(3)`.

### Tema 5: Cypress · Básico · 10 min

#### Explicación

**Cypress** es otra herramienta muy usada para pruebas E2E. La idea es la misma que en Playwright: abrir la aplicación, tocar y revisar. Cambia la forma de escribir: los comandos empiezan por `cy.` y se encadenan, y también espera solo. En este curso no se pudo ejecutar Cypress en el laboratorio, así que aquí se muestra cómo se lee, al lado de la misma prueba en Playwright.

#### Ejemplos

```animacion
a23-cypress
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `cy.visit` / `cy.contains` | Lo mismo que `goto` y `getByText`, encadenado | — |
| Cuál usar | La que ya use el proyecto; aquí, Playwright | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · La misma prueba, escrita con Cypress**

Agregar un pan de bono y revisar el total. Este código no se ejecutó en el laboratorio: tómalo como guía para reconocer Cypress en un proyecto.

`cypress/e2e/tienda.cy.ts`

```ts
// La misma prueba en Cypress, para reconocerla en proyectos que lo usan
describe('tienda', () => {
  it('agregar un pan de bono', () => {
    cy.visit('/');
    // cy.contains busca un botón por su texto
    cy.contains('button', 'Agregar Pan de bono').click();
    cy.contains('Total: 2500');
  });
});
```

Después de tocar «Agregar Pan de bono»:

```resultado
<h1>Panadería La Espiga</h1>
<ul>
  <li>Pan de bono: 2500 <button>Agregar Pan de bono</button></li>
  <li>Almojábana: 2200 <button>Agregar Almojábana</button></li>
  <li>Mantecada: 3000 <button>Agregar Mantecada</button></li>
</ul>
<p>En el carrito: 1</p>
<p>Total: 2500</p>
```

El resultado es la página que esta prueba revisa (comprobada con Playwright). `cy.visit('/')` es `page.goto('/')`; `cy.contains('button', 'Agregar Pan de bono')` busca el botón con ese texto; `cy.contains('Total: 2500')` revisa que el texto aparezca.

**Ejemplo 2 · Cuál usar**

1. Si el proyecto ya usa una de las dos, sigue con esa: lo importante es tener pruebas de los caminos principales.
2. Para un proyecto nuevo, este curso usa Playwright porque se pudo probar aquí.
3. Las buenas costumbres valen en las dos: buscar por texto y rol, y no usar esperas fijas.

#### Comprueba que funciona

1. Abre `http://localhost:4200` y toca «Agregar Pan de bono», lo mismo que hace la prueba de Cypress. Debes ver: «En el carrito: 1» y «Total: 2500».
2. Ejecuta la misma prueba escrita con Playwright (ejemplo 1 del tema 3) con `npx playwright test e2e/tienda.spec.ts`. Debes ver: `› agregar un pan de bono` y `1 passed`. De Cypress no hay una salida para comparar, porque no se pudo ejecutar en el laboratorio.

**Si no ves eso:** el total no cambia al tocar → la tienda no es la del ejemplo 1 del tema 1. La prueba de Playwright falla en `page.goto` → `ng serve` no está encendido en otra terminal.

### Tema 6: El error más común: un selector frágil · Básico · 15 min

#### Explicación

Un **selector frágil** depende de algo que cambia sin que cambie lo que ve la persona: una clase de CSS, el orden de los elementos o un `div > span:nth-child(2)`. Cuando alguien cambia el color del botón, la prueba se rompe aunque la tienda funcione. Buscar por rol y por texto hace que la prueba falle solo cuando de verdad algo se dañó.

#### Ejemplos

```animacion
a23-selector-fragil
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `.locator('.boton-verde')` | Depende de una clase de CSS | Cambia el color y la prueba muere |
| `getByRole` con el nombre | Busca lo que ve la persona | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El error**

La prueba busca el botón por su clase, `.boton-azul`. Alguien cambió la clase a `boton-verde` para cambiar el color; la tienda funciona igual.

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
@if (productos().length === 0) {
  <p>Cargando productos…</p>
}
<ul>
  @for (p of productos(); track p.id) {
    <li>
      {{ p.nombre }}: {{ p.precio }}
      <!-- Cambió la clase de estilo; el texto del botón sigue igual -->
      <button class="boton-verde" (click)="agregar(p)">Agregar {{ p.nombre }}</button>
    </li>
  }
</ul>
<p>En el carrito: {{ carrito().length }}</p>
<p>Total: {{ total() }}</p>
```

`e2e/fragil.spec.ts`

```ts
import { test, expect } from '@playwright/test'; // Error a propósito más abajo: el selector .boton-azul depende de una clase que cambió y ya no encuentra el botón

test('agregar con un selector frágil', async ({ page }) => {
  await page.goto('/');
  await page.locator('.boton-azul').first().click();
  await expect(page.getByText('Total: 2500')).toBeVisible();
});
```

```salida
$ npx playwright test e2e/fragil.spec.ts
Running 1 test using 1 worker

  ✘  1 e2e/fragil.spec.ts:3:5 › agregar con un selector frágil (30.1s)

  1) e2e/fragil.spec.ts:3:5 › agregar con un selector frágil ───────────────────────────────────────

    Test timeout of 30000ms exceeded.

    Error: locator.click: Test timeout of 30000ms exceeded.
    Call log:
      - waiting for locator('.boton-azul').first()

      3 | test('agregar con un selector frágil', async ({ page }) => {
      4 |   await page.goto('/');
    > 5 |   await page.locator('.boton-azul').first().click();
        |                                             ^
      6 |   await expect(page.getByText('Total: 2500')).toBeVisible();
      7 | });
      8 |

  1 failed
    e2e/fragil.spec.ts:3:5 › agregar con un selector frágil ────────────────────────────────────────
```

`Test timeout of 30000ms exceeded.`: la prueba esperó 30 segundos (el máximo de una prueba) un elemento con la clase `.boton-azul`, que ya no existe. Si abres la página y el botón se ve y funciona, el problema es el selector, no la tienda.

**Ejemplo 2 · El arreglo**

La misma tienda (con `boton-verde`) y la prueba buscando el botón por su rol y su nombre.

`e2e/tienda.spec.ts`

```ts
import { test, expect } from '@playwright/test';

test('agregar un pan de bono', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Panadería La Espiga' })).toBeVisible();
  await page.getByRole('button', { name: 'Agregar Pan de bono' }).click(); // Buscar por rol y nombre sobrevive a los cambios de estilo
  await expect(page.getByText('Total: 2500')).toBeVisible();
});
```

```salida
$ npx playwright test e2e/tienda.spec.ts
Running 1 test using 1 worker

  ✓  1 e2e/tienda.spec.ts:3:5 › agregar un pan de bono (2.1s)

  1 passed (8.6s)
```

`getByRole` busca lo que ve la persona, y eso no cambió: la prueba sigue pasando con cualquier color de botón.

#### Comprueba que funciona

1. Cambia en `app.html` la clase del botón a `boton-verde` y crea `e2e/fragil.spec.ts` del ejemplo 1. Ejecuta `npx playwright test e2e/fragil.spec.ts`. Debes ver, después de unos 30 segundos: `Test timeout of 30000ms exceeded.` y `waiting for locator('.boton-azul').first()`.
2. Abre `http://localhost:4200` y toca «Agregar Pan de bono». Debes ver: «Total: 2500»: la tienda funciona, el problema es el selector.
3. Con la misma tienda, ejecuta `npx playwright test e2e/tienda.spec.ts` (ejemplo 2). Debes ver: `› agregar un pan de bono` y `1 passed`.

**Si no ves eso:** en el paso 1 la prueba pasa → no guardaste `app.html` con `boton-verde`, o `ng serve` sigue mostrando la versión vieja: recarga y vuelve a correr. En el paso 3 falla → el nombre del `getByRole` debe ser el texto completo del botón, `'Agregar Pan de bono'`.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng23-e2e
pregunta: ¿Qué hace una prueba E2E que no hacen las unitarias?
opciones:
- Corre en milisegundos
- [x] Abre la app completa en un navegador real y la usa como una persona
- Prueba una función aislada
- No necesita que la app esté encendida
pista: End to end: de punta a punta, todo junto.
paso: Las unitarias prueban piezas sueltas, sin navegador.
paso: La E2E abre la app entera en un navegador y simula al usuario.
```

```practica
id: ng23-playwright
pregunta: ¿Qué herramienta controla navegadores (Chromium, Firefox, WebKit) para pruebas E2E en este curso?
texto: Playwright
pista: Se agrega con npm init playwright@latest.
paso: El curso usa una herramienta de automatización de navegadores.
paso: Esa herramienta es Playwright.
```

```practica
id: ng23-getbyrole
pregunta: ¿Qué selector busca elementos como lo haría una persona (por rol y texto visible), sin depender de clases CSS?
texto: getByRole
texto: getByRole()
pista: Busca por "role" (button, heading, link) y nombre.
paso: Un selector por clase CSS es frágil: se rompe al cambiar estilos.
paso: getByRole busca por rol y texto visible, como un usuario real.
```
