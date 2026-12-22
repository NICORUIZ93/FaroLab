# Módulo 6: Plantillas y Data Binding

**Objetivo:** conectar la clase de un componente con su HTML: mostrar datos con `{{ }}`, reaccionar a clics y teclas, cambiar propiedades, atributos, clases y estilos según un dato, sincronizar un campo con un signal, nombrar elementos con `#`, dar formato con pipes y guardar cuentas con `@let`.

**Vienes de:** [Módulo 5: Maquetación de componentes](/curso/angular/5).

**Sigues con:** [Módulo 7: Control de flujo nativo](/curso/angular/7).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

Cada ejemplo trae los archivos completos: cópialos en tu aplicación (carpeta `src/app`, capítulo 0), guarda y tu página debe verse igual que en «Así se ve».

## Aprende construyendo

### Tema 1: Interpolación · Básico · 15 min

#### Explicación

**Data binding** (enlace de datos) es conectar la clase del componente con su HTML, para que lo que se ve siga a los datos. La forma más simple es la **interpolación**: `{{ expresión }}` pone en el HTML el resultado de la expresión. Adentro caben datos de la clase, cuentas, comparaciones y llamadas a métodos, pero no asignaciones como `stock = 0`.

#### Ejemplos

```animacion
a06-interpolacion
```

![Captura real (ejemplo 1 del tema 1): la página muestra «Pan de bono»](./figures/m06-tema1-ej1.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `{{ }}` | Muestra un dato de la clase como texto en la página | El texto quedaría fijo en el HTML |
| Expresiones simples | Se pueden hacer cuentas o llamar métodos dentro de `{{ }}` | Habría que crear una propiedad por cada cosa que se muestra |
| Propiedad pública de la clase | La plantilla solo ve lo que la clase expone | El compilador marca que la propiedad no existe |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Mostrar un dato de la clase**

El nombre de un producto, guardado en la clase y mostrado en un título.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Propiedad pública: la plantilla la lee con {{ producto }}
  producto = 'Pan de bono';
}
```

`src/app/app.html`

```html
<h1>{{ producto }}</h1>
```

```resultado
<h1>Pan de bono</h1>
```

Angular cambia `{{ producto }}` por el valor de `producto`. Si cambias el texto en la clase y guardas, el título cambia.

**Ejemplo 2 · Una cuenta dentro de {{ }}**

Al mismo componente le agregamos un precio, una cantidad y el total.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  producto = 'Pan de bono';
  // Datos numéricos: la plantilla puede hacer cuentas con ellos
  precio = 2500;
  cantidad = 2;
}
```

`src/app/app.html`

```html
<h1>{{ producto }}</h1>
<p>Total: {{ precio * cantidad }}</p>
```

```resultado
<h1>Pan de bono</h1>
<p>Total: 5000</p>
```

Lo que va dentro de `{{ }}` se calcula: 2500 × 2 = 5000.

**Ejemplo 3 · Llamar a un método dentro de {{ }}**

El mismo nombre, ahora en mayúsculas.

`src/app/app.ts` queda igual que en el ejemplo 2.

`src/app/app.html`

```html
<h1>{{ producto }}</h1> <!-- Interpolación: {{ }} convierte el valor en texto dentro del HTML -->
<p>Total: {{ precio * cantidad }}</p> <!-- Dentro de {{ }} van expresiones simples, como una multiplicación -->
<p>{{ producto.toUpperCase() }}</p> <!-- También se pueden llamar métodos del valor, como toUpperCase() -->
```

```resultado
<h1>Pan de bono</h1>
<p>Total: 5000</p>
<p>PAN DE BONO</p>
```

`toUpperCase()` es un método de los textos en JavaScript: devuelve el texto en mayúsculas. El dato `producto` no cambia.

#### Comprueba que funciona

1. Copia el `app.ts` y el `app.html` del ejemplo 1 y guarda. Debes ver: «Pan de bono» como título. Cambia el texto de `producto` en la clase, guarda, y el título cambia.
2. Copia el ejemplo 2. Debes ver: «Total: 5000».
3. Agrega el párrafo del ejemplo 3. Debes ver: «PAN DE BONO» debajo del total.

4. **Rompe y comprueba · 2 min:** en el ejemplo 1 escribe `{{ producto() }}` (con paréntesis) y ejecuta `ng build`. Debes ver: `✘ [ERROR] TS2349: This expression is not callable.` `producto` es un texto, no un signal: solo los signals se leen con `()`. Quita los paréntesis y compila bien.

**Si no ves eso:** la página muestra literalmente `{{ producto }}` → el nombre entre llaves no es igual al de la clase (mayúsculas cuentan) o falta una llave. La terminal dice que `producto` no existe en `App` → escribiste otro nombre en la clase o no guardaste `app.ts`.

### Tema 2: Event binding · Básico · 20 min

#### Explicación

El **event binding** (enlace de eventos) ejecuta código cuando pasa algo en la página: `(click)="…"` al tocar, `(input)="…"` al escribir, `(keyup.enter)="…"` al soltar Enter. Para que la página cambie, el dato se guarda en un **signal**: una caja con un valor que avisa a Angular cada vez que cambia. Se lee con paréntesis, `cantidad()`, y se cambia con `set` o `update` (capítulo 10).

#### Ejemplos

```animacion
a06-evento
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `(evento)="…"` | Ejecuta una instrucción cuando el navegador dispara ese evento | Los botones no harían nada |
| `$event` | Trae el aviso del navegador con sus datos | No habría forma de saber qué se escribió |
| Nombre exacto del evento | Angular escucha el nombre que escribas, aunque no exista | Un error de escritura no da error: simplemente nunca pasa nada |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un botón que suma**

Un contador de panes y un botón que le suma 1.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // signal(0) guarda el contador; al cambiarlo, Angular repinta lo que lo lee
  cantidad = signal(0);
}
```

`src/app/app.html`

```html
<p>Panes: {{ cantidad() }}</p>
<button (click)="cantidad.update(n => n + 1)">Agregar pan</button>
```

```resultado
<p>Panes: 3</p>
<button>Agregar pan</button>
```

Así se ve después de tocar «Agregar pan» tres veces. `(click)` ejecuta lo de las comillas en cada toque, y `update(n => n + 1)` toma el valor actual y le suma 1.

**Ejemplo 2 · Leer lo que se escribe con $event**

Un campo de texto que copia lo escrito en un párrafo, letra por letra.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  texto = signal('');

  // Recibe el evento del input; $event llega desde la plantilla
  leer(evento: Event) {
    // target es el elemento que disparó el evento; se le dice a TypeScript que es un input
    const campo = evento.target as HTMLInputElement;
    // set reemplaza el valor del signal y la plantilla se actualiza
    this.texto.set(campo.value);
  }
}
```

`src/app/app.html`

```html
<input (input)="leer($event)" />
<p>Escribiste: {{ texto() }}</p>
```

```resultado
<input value="Almojábana">
<p>Escribiste: Almojábana</p>
```

Así se ve después de escribir «Almojábana». `(input)` avisa en cada letra; `$event` es el aviso que manda el navegador y `evento.target` es el campo que lo mandó.

#### Comprueba que funciona

1. Copia el ejemplo 1 y guarda. Debes ver: «Panes: 0». Toca «Agregar pan» tres veces. Debes ver: «Panes: 3».
2. Copia el ejemplo 2 y escribe «Almojábana» en el campo. Debes ver: «Escribiste: Almojábana», letra por letra mientras escribes.

3. **Rompe y comprueba · 2 min:** en el ejemplo 1 escribe `(clic)` en vez de `(click)`, guarda y toca «Agregar pan» tres veces. Debes ver: «Panes: 0» y ningún error, ni en la terminal ni en la consola. Angular escucha un evento llamado `clic` que el navegador nunca dispara. Vuelve a `(click)` y cuenta otra vez.

**Si no ves eso:** en vez del número sale otro texto y la terminal avisa que `cantidad` es una función → escribiste `{{ cantidad }}` sin paréntesis; un signal se lee con `cantidad()`. En el paso 2 la terminal marca un error en `campo.value` → falta `as HTMLInputElement` en la línea de `campo`.

### Tema 3: Property binding · Básico · 15 min

#### Explicación

El **property binding** (enlace de propiedad) se escribe con corchetes: `[propiedad]="expresión"`. Angular mantiene esa propiedad del elemento igual al valor de la expresión y la actualiza cada vez que el dato cambia. Sirve para `disabled`, `value`, `src`, `hidden` y cualquier otra propiedad del elemento.

#### Ejemplos

```animacion
a06-propiedad
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `[propiedad]="…"` | Pone en una propiedad del elemento el valor de una expresión | El valor quedaría fijo y no seguiría al dato |
| Expresión entre comillas | Se evalúa como TypeScript, no como texto | Un `[disabled]` no podría depender del stock |
| Leer el signal con `()` | Entrega el número guardado | Se compara el signal mismo con un número y TypeScript lo detecta |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Llenar un campo con [value]**

Un campo que ya trae escrito el nombre del producto.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Con [value]="producto" este texto aparece escrito dentro del campo
  producto = 'Pan de bono';
}
```

`src/app/app.html`

```html
<input [value]="producto" />
```

```resultado
<input value="Pan de bono">
```

Con corchetes, `producto` se lee como un dato de la clase. Sin corchetes, `value="producto"` pondría la palabra «producto».

**Ejemplo 2 · No vender lo que se acabó**

Un botón «Comprar» que se apaga cuando no hay panes.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Arranca en 0 para que el botón «Comprar» empiece apagado
  stock = signal(0);
}
```

`src/app/app.html`

```html
<p>Quedan: {{ stock() }}</p>
<button [disabled]="stock() === 0">Comprar</button>
```

```resultado
<p>Quedan: 0</p>
<button disabled>Comprar</button>
```

Como `stock() === 0` es `true`, el botón queda apagado (`disabled`): se ve gris y no responde al tocarlo.

**Ejemplo 3 · Que se encienda solo**

Agregamos un botón que trae 10 panes.

`src/app/app.ts` queda igual que en el ejemplo 2.

`src/app/app.html`

```html
<p>Quedan: {{ stock() }}</p> <!-- Leer un signal en la plantilla es llamarlo como función: stock() -->
<button [disabled]="stock() === 0">Comprar</button> <!-- Enlace de propiedad: disabled se activa cuando la condición es verdadera -->
<button (click)="stock.set(10)">Llegó el pan</button> <!-- Enlace de evento: al hacer clic se ejecuta esta instrucción -->
```

```resultado
<p>Quedan: 10</p>
<button>Comprar</button>
<button>Llegó el pan</button>
```

Así se ve después de tocar «Llegó el pan». Angular vuelve a calcular `stock() === 0`, ahora da `false` y «Comprar» se enciende. Nadie tocó el botón a mano.

#### Comprueba que funciona

1. Copia el ejemplo 1 y guarda. Debes ver: un campo que ya trae escrito «Pan de bono».
2. Copia el ejemplo 2. Debes ver: «Quedan: 0» y el botón «Comprar» gris, que no responde al tocarlo.
3. Copia el ejemplo 3 y toca «Llegó el pan». Debes ver: «Quedan: 10» y «Comprar» encendido.

4. **Rompe y comprueba · 2 min:** en el ejemplo 2 escribe `[disabled]="stock === 0"` (sin paréntesis) y ejecuta `ng build`. Debes ver: `✘ [ERROR] TS2367: This comparison appears to be unintentional because the types 'WritableSignal<number>' and 'number' have no overlap.` Vuelve a `stock()` y compila bien.

**Si no ves eso:** en el paso 1 el campo dice «producto» → faltan los corchetes: es `[value]="producto"`, no `value="producto"`. La terminal marca un error en la comparación → escribiste `stock === 0` sin paréntesis; compara `stock() === 0`.

### Tema 4: Attribute binding · Intermedio · 15 min

#### Explicación

Algunos atributos del HTML no tienen una propiedad con el mismo nombre en el elemento, como `colspan` (en JavaScript se llama `colSpan`) o `data-…`. Para esos se usa el **attribute binding** (enlace de atributo): `[attr.nombre]="expresión"`, que escribe el atributo en el HTML. Si usas `[colspan]` sin `attr.`, la página no se construye: error NG8002.

#### Ejemplos

```animacion
a06-atributo
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `[attr.nombre]` | Pone un atributo HTML que no tiene propiedad en el DOM | `colspan` y otros no se podrían enlazar |
| `aria-label` | Da el nombre que lee un lector de pantalla | Un botón con solo «+» no dice qué hace |
| Corchetes | Indican que el valor es una expresión, no un texto | Sin corchetes, se escribe literal el nombre de la variable |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un nombre para lectores de pantalla**

Un botón que solo muestra «+», pero que un lector de pantalla lee completo.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Texto completo para lectores de pantalla; el botón solo muestra «+»
  descripcion = 'Agregar pan de bono al carrito';
}
```

`src/app/app.html`

```html
<button [attr.aria-label]="descripcion">+</button>
```

```resultado
<button aria-label="Agregar pan de bono al carrito">+</button>
```

En la página se ve «+». En F12 → Elements el botón tiene `aria-label="Agregar pan de bono al carrito"`, y eso es lo que lee un lector de pantalla.

**Ejemplo 2 · El error de usar [colspan]**

Una tabla donde la celda del total debe ocupar dos columnas.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Dato que se quiere enlazar al atributo colspan de la celda
  columnas = 2;
}
```

`src/app/app.html`

```html
<table border="1">
  <tr><td>Pan de bono</td><td>2500</td></tr> <!-- La fila siguiente falla a propósito: td no tiene una propiedad colspan en el DOM, solo el atributo -->
  <tr><td [colspan]="columnas">Total: 2500</td></tr>
</table>
```

```salida
$ ng build
✘ [ERROR] NG8002: Can't bind to 'colspan' since it isn't a known property of 'td'. Find more at https://next.angular.dev/errors/NG8002
    src/app/app.html:3:10:
      3 │   <tr><td [colspan]="columnas">Total: 2500</td></tr>
  Error occurs in the template of component App.
```

El elemento `<td>` no tiene una propiedad `colspan` (en JavaScript se llama `colSpan`); `colspan` es un atributo del HTML.

**Ejemplo 3 · El arreglo: [attr.colspan]**

La misma tabla, con `attr.` delante.

`src/app/app.ts` queda igual que en el ejemplo 2.

`src/app/app.html`

```html
<table border="1">
  <tr><td>Pan de bono</td><td>2500</td></tr>
  <tr><td [attr.colspan]="columnas">Total: 2500</td></tr> <!-- [attr.colspan] enlaza el atributo HTML, no una propiedad del DOM -->
</table>
```

```resultado
<table border="1">
  <tr>
    <td>Pan de bono</td>
    <td>2500</td>
  </tr>
  <tr>
    <td colspan="2">Total: 2500</td>
  </tr>
</table>
```

Con `attr.`, Angular escribe `colspan="2"` en el HTML y la celda del total ocupa las dos columnas.

#### Comprueba que funciona

1. Copia el ejemplo 1 y guarda. Debes ver: un botón con «+». En F12 → Elements, el botón tiene `aria-label="Agregar pan de bono al carrito"`.
2. Copia el ejemplo 2 y ejecuta `ng build`. Debes ver: `✘ [ERROR] NG8002: Can't bind to 'colspan' since it isn't a known property of 'td'.`
3. Cambia a `[attr.colspan]` como en el ejemplo 3 y guarda. Debes ver: el error desaparece y la celda «Total: 2500» ocupa las dos columnas de la tabla.

4. **Rompe y comprueba · 2 min:** en el ejemplo 1 quita los corchetes y `attr.`: `aria-label="descripcion"`, y guarda. Debes ver: en F12 → Elements, `aria-label="descripcion"`, la palabra literal. Sin corchetes no se evalúa nada. Vuelve a `[attr.aria-label]` y regresa el texto completo.

**Si no ves eso:** en el paso 1 el atributo dice literalmente `descripcion` → faltan los corchetes: es `[attr.aria-label]="descripcion"`. En el paso 3 la celda sigue ocupando una sola columna → `columnas` no vale 2 en `app.ts` o no guardaste.

### Tema 5: Class binding · Básico · 15 min

#### Explicación

El **class binding** (enlace de clase) pone o quita clases de CSS según un dato. `[class.nombre]="condición"` pone la clase `nombre` cuando la condición es `true` y la quita cuando es `false`. Para varias clases a la vez existe `[class]="{ … }"` con un objeto.

#### Ejemplos

```animacion
a06-clase
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `[class.nombre]="condición"` | Pone o quita una clase según la condición | Habría que cambiar `class` a mano con código |
| Clase en el CSS | Es la que da el estilo; el binding solo la enciende | Sin la regla en CSS, la clase no cambia nada |
| Nombre exacto de la clase | Debe ser igual en el HTML y en el CSS | Una letra distinta pone una clase que ningún estilo usa |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un producto agotado en gris**

Una clase de CSS que se pone cuando no hay stock.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  // Con stock en 0, la plantilla activará la clase agotado
  stock = signal(0);
}
```

`src/app/app.html`

```html
<p [class.agotado]="stock() === 0">Pan de bono</p>
```

`src/app/app.css`

```css
/* Clase que se pone con [class.agotado]="stock() === 0" */
.agotado {
  color: gray;
  text-decoration: line-through;
}
```

```resultado
<p class="agotado">Pan de bono</p>
```

Como `stock() === 0` es `true`, el párrafo recibe `class="agotado"`: en tu página el texto sale gris y tachado.

**Ejemplo 2 · Quitar la clase cuando llega el pan**

Un botón que cambia el stock a 10.

`src/app/app.ts` y `src/app/app.css` quedan igual que en el ejemplo 1.

`src/app/app.html`

```html
<p [class.agotado]="stock() === 0">Pan de bono</p>
<button (click)="stock.set(10)">Llegó el pan</button>
```

```resultado
<p>Pan de bono</p>
<button>Llegó el pan</button>
```

Así se ve después de tocar el botón: la condición da `false`, Angular quita la clase y el texto vuelve a verse normal.

**Ejemplo 3 · Varias clases con un objeto**

Con `[class]` y un objeto, cada clase se pone si su valor es `true`.

`src/app/app.ts` queda igual que en el ejemplo 1.

`src/app/app.html`

```html
<p [class]="{ agotado: stock() === 0, oferta: true }">Almojábana</p>
```

`src/app/app.css`

```css
.agotado {
  color: gray;
  text-decoration: line-through;
}

/* Segunda clase para ver cómo se combinan varias con [class] */
.oferta {
  font-weight: bold;
}
```

```resultado
<p class="agotado oferta">Almojábana</p>
```

Las dos condiciones dan `true`, así que el párrafo tiene las dos clases: gris, tachado y en negrita.

#### Comprueba que funciona

1. Copia los tres archivos del ejemplo 1 y guarda. Debes ver: «Pan de bono» gris y tachado; en F12 → Elements, `<p class="agotado">`.
2. Copia el ejemplo 2 y toca «Llegó el pan». Debes ver: el texto vuelve a verse normal y el `<p>` ya no tiene la clase.
3. Copia el ejemplo 3. Debes ver: «Almojábana» gris, tachado y en negrita, con `class="agotado oferta"`.

4. **Rompe y comprueba · 2 min:** en el ejemplo 1 escribe `[class.agotad]` (sin la o) y guarda. Debes ver: «Pan de bono» en negro, sin tachar, y en F12 `class="agotad"`. No hay error: Angular pone la clase que le pides, aunque el CSS no la tenga. Corrige el nombre y vuelve el gris tachado.

**Si no ves eso:** la clase aparece en Elements pero el texto no cambia → `app.ts` no tiene `styleUrl: './app.css'` o el nombre en el CSS es distinto (`.agotada`). La terminal marca un error en la condición → falta leer el signal con paréntesis: `stock() === 0`.

### Tema 6: Style binding · Básico · 15 min

#### Explicación

El **style binding** (enlace de estilo) pone un estilo con el valor de un dato: `[style.propiedad]="valor"`. Si la propiedad lleva unidad, se escribe al final: `[style.width.%]`, `[style.font-size.px]`. Úsalo para valores que cambian todo el tiempo; para lo demás es más limpio una clase.

#### Ejemplos

```animacion
a06-estilo
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `[style.propiedad]` | Pone un estilo con el valor de un dato | El ancho de la barra quedaría fijo |
| Unidad en el binding (`.%`, `.px`) | Le agrega la unidad al número | El navegador descarta un ancho sin unidad |
| Signal como valor | Cambiar el signal mueve la barra sola | Habría que tocar el estilo con código |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un color según el stock**

El nombre sale gris si no hay panes y verde si hay.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // El color del nombre depende de este valor con [style.color]
  stock = signal(0);
}
```

`src/app/app.html`

```html
<p [style.color]="stock() === 0 ? 'gray' : 'green'">Mantecada</p>
```

```resultado
<p style="color: gray;">Mantecada</p>
```

Angular escribe `style="color: gray;"` en el párrafo: en tu página el texto sale gris. Con `signal(5)` saldría verde.

**Ejemplo 2 · Una barra que crece**

La barra de avance de un pedido, con su ancho en porcentaje.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  // Porcentaje de avance; la plantilla lo usa con [style.width.%]
  progreso = signal(25);
}
```

`src/app/app.html`

```html
<div class="barra" [style.width.%]="progreso()"></div>
<button (click)="progreso.update(p => p + 25)">Avanzar</button>
```

`src/app/app.css`

```css
.barra {
  /* Alto fijo; el ancho lo pone la plantilla según el progreso */
  height: 12px;
  background: green;
}
```

```resultado
<div class="barra" style="width: 50%;"></div>
<button>Avanzar</button>
```

Así se ve después de tocar «Avanzar» una vez: `.%` es la unidad, y el valor 50 se vuelve `width: 50%`. En tu página la barra verde ocupa la mitad del ancho.

#### Comprueba que funciona

1. Copia el ejemplo 1 y guarda. Debes ver: «Mantecada» en gris y, en F12 → Elements, `style="color: gray;"`. Cambia a `signal(5)`: sale verde.
2. Copia el ejemplo 2 y toca «Avanzar» una vez. Debes ver: una barra verde que ocupa la mitad del ancho y, en Elements, `style="width: 50%;"`.

3. **Rompe y comprueba · 2 min:** en el ejemplo 2 quita la unidad: `[style.width]="progreso()"`, y guarda. Debes ver: la barra ocupa todo el ancho (en el navegador, `884px` en vez de una cuarta parte): un `width: 25` sin unidad no es válido y se ignora. Vuelve a `[style.width.%]`.

**Si no ves eso:** la barra no se ve en el paso 2 → falta `styleUrl: './app.css'` (sin `height` la barra mide 0) o el `%` del binding; debe ser `[style.width.%]`. En el paso 1 la terminal dice que `gray` no existe en `App` → faltan las comillas simples: `'gray'` y `'green'` son textos.

### Tema 7: Two-way binding con signals · Intermedio · 20 min

#### Explicación

El **two-way binding** (enlace en dos sentidos) une un campo y un dato en las dos direcciones: lo que escribes llega al dato y si el dato cambia, el campo cambia. Se escribe `[(ngModel)]="nombre"`, con corchetes y paréntesis juntos. `ngModel` viene de `FormsModule`, y con un signal se pasa el signal sin paréntesis.

#### Ejemplos

```animacion
a06-two-way
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `[( )]` | Une lectura (`[ ]`) y escritura (`( )`) en un solo enlace | Habría que escribir el valor y escuchar el evento por separado |
| `FormsModule` en `imports` | Trae la directiva `ngModel` | La plantilla no reconoce `ngModel` |
| El signal sin paréntesis | `ngModel` necesita el signal para poder escribir en él | Con `nombre()` se pasa solo el valor y no se puede actualizar |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Saludar al cliente**

Un campo para el nombre y un saludo que lo repite.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
// FormsModule trae ngModel, el enlace en dos sentidos
import { FormsModule } from '@angular/forms';

@Component({
  // Sin este import, [(ngModel)] no funciona
  imports: [FormsModule],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // ngModel puede leer y escribir un signal directamente
  nombre = signal('');
}
```

`src/app/app.html`

```html
<input [(ngModel)]="nombre" />
<p>Hola, {{ nombre() }}</p>
```

```resultado
<input value="Lucía">
<p>Hola, Lucía</p>
```

Así se ve después de escribir «Lucía»: cada letra llega al signal y el saludo cambia. Dentro de `[(ngModel)]` va `nombre`, sin paréntesis.

**Ejemplo 2 · El otro sentido: del signal al campo**

Un botón que cambia el signal; el campo lo sigue.

`src/app/app.ts` queda igual que en el ejemplo 1.

`src/app/app.html`

```html
<input [(ngModel)]="nombre" />
<p>Hola, {{ nombre() }}</p> <!-- Arriba, banana en una caja [( )]: lee el valor y lo actualiza al escribir -->
<button (click)="nombre.set('Ana')">Soy Ana</button> <!-- Cambiar el signal desde código también cambia lo que se ve en el campo -->
```

```resultado
<input value="Ana">
<p>Hola, Ana</p>
<button>Soy Ana</button>
```

Así se ve después de tocar «Soy Ana»: el botón solo cambia el signal, y el campo se llena solo.

**Ejemplo 3 · El error de olvidar FormsModule**

El mismo campo, sin `FormsModule` en `imports`.

`src/app/app.html` queda igual que en el ejemplo 1.

`src/app/app.ts`

```ts
// Error a propósito: falta importar FormsModule y la plantilla no reconoce ngModel
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  nombre = signal('');
}
```

```salida
$ ng build
✘ [ERROR] NG8002: Can't bind to 'ngModel' since it isn't a known property of 'input'. Find more at https://next.angular.dev/errors/NG8002
    src/app/app.html:1:7:
      1 │ <input [(ngModel)]="nombre" />
  Error occurs in the template of component App.
```

Sin `FormsModule`, Angular no conoce `ngModel`. Se arregla con el `import` y `imports: [FormsModule]` del ejemplo 1.

#### Comprueba que funciona

1. Copia el ejemplo 1, guarda y escribe «Lucía» en el campo. Debes ver: «Hola, Lucía», letra por letra.
2. Copia el ejemplo 2 y toca «Soy Ana». Debes ver: el campo se llena con «Ana» y el saludo dice «Hola, Ana».
3. Quita `FormsModule` como en el ejemplo 3 y ejecuta `ng build`. Debes ver: `NG8002: Can't bind to 'ngModel' since it isn't a known property of 'input'.` Vuelve a ponerlo y el error se va.

4. **Rompe y comprueba · 2 min:** en el ejemplo 1 escribe `[(ngModel)]="nombre()"` y ejecuta `ng build`. Debes ver: `✘ [ERROR] NG5002: Unsupported expression in a two-way binding`. Dentro de `[( )]` va el signal, no su valor. Quita los paréntesis y compila.

**Si no ves eso:** la terminal marca un error en `[(ngModel)]` → pusiste `nombre()` con paréntesis; dentro va el signal sin paréntesis. La terminal no encuentra `@angular/forms` → escribiste mal la ruta del `import`; cópiala tal cual del ejemplo 1.

### Tema 8: Variables de plantilla (#ref) · Básico · 15 min

#### Explicación

Una **variable de plantilla** (template reference variable) le pone nombre a un elemento del HTML con `#`, por ejemplo `<input #campo />`. Ese nombre se puede usar en el resto de la plantilla: `campo.value` es lo que hay escrito en ese campo. Evita tener que leer el evento con `$event`.

#### Ejemplos

```animacion
a06-campo
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `#campo` | Le pone nombre a un elemento dentro de la plantilla | La plantilla no tendría cómo leer el input |
| `campo.value` | Lee lo escrito en ese momento | Habría que guardar cada letra en un signal |
| `(keyup.enter)` | Solo avisa al soltar Enter | El párrafo cambiaría con cada letra |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Leer un campo desde un botón**

El nombre del cliente se guarda al tocar «Guardar».

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Solo cambia al hacer clic en «Guardar», no con cada letra
  cliente = signal('');
}
```

`src/app/app.html`

```html
<input #campo /> <!-- Variable de plantilla: #campo da acceso al elemento input desde la plantilla -->
<button (click)="cliente.set(campo.value)">Guardar</button> <!-- Al hacer clic se lee el valor del campo y se guarda en el signal -->
<p>Pedido a nombre de: {{ cliente() }}</p>
```

```resultado
<input value="Lucía">
<button>Guardar</button>
<p>Pedido a nombre de: Lucía</p>
```

Así se ve después de escribir «Lucía» y tocar «Guardar». `#campo` le pone nombre al `<input>`, y `campo.value` es lo que tiene escrito.

**Ejemplo 2 · Guardar al presionar Enter**

Sin botón: se guarda al soltar la tecla Enter dentro del campo.

`src/app/app.ts` queda igual que en el ejemplo 1.

`src/app/app.html`

```html
<input #campo (keyup.enter)="cliente.set(campo.value)" />
<p>Pedido a nombre de: {{ cliente() }}</p>
```

```resultado
<input value="Lucía">
<p>Pedido a nombre de: Lucía</p>
```

Así se ve después de escribir «Lucía» y presionar Enter. Mientras escribes, el párrafo no cambia: `(keyup.enter)` solo avisa con Enter.

#### Comprueba que funciona

1. Copia el ejemplo 1, escribe «Lucía» y toca «Guardar». Debes ver: «Pedido a nombre de: Lucía». Mientras escribes, sin tocar el botón, el párrafo no cambia.
2. Copia el ejemplo 2, escribe «Lucía» y presiona Enter. Debes ver: «Pedido a nombre de: Lucía» solo después del Enter.

3. **Rompe y comprueba · 2 min:** en el ejemplo 1 quita `#campo` del input (deja `<input />`) y ejecuta `ng build`. Debes ver: `✘ [ERROR] TS2339: Property 'campo' does not exist on type 'App'.` Sin la variable de plantilla, Angular busca `campo` en la clase. Vuelve a ponerla y compila.

**Si no ves eso:** la terminal dice que `campo` no existe → el `#campo` quedó en otro elemento o con otro nombre; debe estar en el `<input>` y llamarse igual que en `campo.value`. En el paso 2 el párrafo cambia con cada letra → escribiste `(keyup)` sin `.enter`; debe ser `(keyup.enter)`.

### Tema 9: Pipes · Intermedio · 25 min

#### Explicación

Un **pipe** cambia cómo se ve un dato sin cambiar el dato: `{{ precio | currency }}` muestra 2500 como un precio. Se escribe con la barra `|` dentro de `{{ }}`, y lo que va después de `:` son sus opciones. Cada pipe se importa de `@angular/common` y se agrega a `imports`. Para los formatos de Colombia hay que registrar los datos del idioma `es-CO`.

#### Ejemplos

```animacion
a06-pipes
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `\| pipe` | Transforma un valor solo para mostrarlo | Habría que formatear en la clase cada dato |
| Parámetros con `:` | Ajustan el formato (moneda, decimales, fecha) | Saldría el formato por defecto, en dólares |
| Pipe en `imports` | Cada componente importa los pipes que usa | La plantilla no encuentra el pipe: `NG8004` |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Mayúsculas con uppercase**

El primer pipe: muestra el nombre en mayúsculas.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
// UpperCasePipe: el pipe | uppercase pasa el texto a mayúsculas
import { UpperCasePipe } from '@angular/common';

@Component({
  // Cada pipe se importa en el componente que lo usa
  imports: [UpperCasePipe],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  producto = 'Pan de bono';
}
```

`src/app/app.html`

```html
<h1>{{ producto | uppercase }}</h1>
```

```resultado
<h1>PAN DE BONO</h1>
```

El dato `producto` sigue siendo «Pan de bono»: el pipe solo cambia cómo se ve.

**Ejemplo 2 · Precios y fechas al estilo de Colombia**

Los datos de Colombia se registran una vez, en `app.config.ts`, y los pipes los usan.

`src/app/app.config.ts`

```ts
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localeEsCo from '@angular/common/locales/es-CO';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';

// Registrar los datos de es-CO para que currency y date usen formato colombiano
registerLocaleData(localeEsCo);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // Idioma por defecto de todos los pipes
    { provide: LOCALE_ID, useValue: 'es-CO' }
  ]
};
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';

@Component({
  // Pipes de moneda y fecha
  imports: [CurrencyPipe, DatePipe],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  precio = 2500;
  // Los meses empiezan en 0: 11 es diciembre
  hoy = new Date(2026, 11, 8);
}
```

`src/app/app.html`

```html
<p>{{ precio | currency: 'COP' : 'symbol-narrow' : '1.0-0' }}</p> <!-- COP con símbolo corto ($) y sin decimales (1.0-0) -->
<p>{{ hoy | date: 'dd/MM/yyyy' }}</p> <!-- Formato de fecha personalizado: día/mes/año -->
<p>{{ hoy | date: 'fullDate' }}</p> <!-- Formato largo según el idioma configurado (es-CO) -->
```

```resultado
<p>$ 2.500</p>
<p>08/12/2026</p>
<p>martes, 8 de diciembre de 2026</p>
```

Lo que va después de cada `:` son opciones: `'symbol-narrow'` pone solo `$` y `'1.0-0'` quita los decimales. En `new Date(2026, 11, 8)` los meses empiezan en 0: el 11 es diciembre.

**Ejemplo 3 · El error de no importar el pipe**

Usamos `lowercase` sin importar `LowerCasePipe`.

`src/app/app.ts` queda igual que en el ejemplo 1.

`src/app/app.html`

```html
<h1>{{ producto | uppercase }}</h1>
<p>{{ producto | lowercase }}</p>
```

```salida
$ ng build
✘ [ERROR] NG8004: No pipe found with name 'lowercase'.
To fix this, import the "LowerCasePipe" class from "@angular/common" and add it to the "imports" array of the component.
    src/app/app.html:2:17:
      2 │ <p>{{ producto | lowercase }}</p>
  Error occurs in the template of component App.
```

Se arregla importando `LowerCasePipe` de `@angular/common` y agregándolo a `imports`, igual que `UpperCasePipe`.

#### Comprueba que funciona

1. Copia el ejemplo 1 y guarda. Debes ver: «PAN DE BONO».
2. Copia los tres archivos del ejemplo 2. Debes ver: «$ 2.500», «08/12/2026» y «martes, 8 de diciembre de 2026».
3. Agrega el párrafo con `lowercase` del ejemplo 3 y ejecuta `ng build`. Debes ver: `✘ [ERROR] NG8004: No pipe found with name 'lowercase'.` Importa `LowerCasePipe`, agrégalo a `imports` y el error se va.

4. **Rompe y comprueba · 2 min:** en el `app.ts` del ejemplo 2 quita `CurrencyPipe` de `imports` y ejecuta `ng build`. Debes ver: `✘ [ERROR] NG8004: No pipe found with name 'currency'.` Vuelve a importarlo y compila.

**Si no ves eso:** en el paso 2 el precio sale con coma («2,500») o la fecha en inglés → `app.config.ts` no se guardó o falta el provider `LOCALE_ID`. La consola (F12) muestra `NG0701: Missing locale data` → falta la línea `registerLocaleData(localeEsCo);`.

### Tema 10: @let · Básico · 15 min

#### Explicación

`@let` declara una **variable dentro de la plantilla**: le pone nombre a una cuenta para usarla varias veces sin repetirla. Se escribe `@let nombre = expresión;`, terminado en punto y coma. Si la expresión usa signals, la variable se recalcula sola cuando cambian. Si la cuenta es larga o la usa la clase, va en la clase (capítulo 10, `computed`).

#### Ejemplos

```animacion
a06-let
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `@let` | Guarda el resultado de una expresión dentro de la plantilla | La misma cuenta se repetiría en varias líneas |
| Recalculo automático | Si cambia un signal que usa, el `@let` cambia | Habría que actualizar el total a mano |
| Orden en la plantilla | Un `@let` existe desde su línea hacia abajo | Usarlo antes de declararlo da `NG8016` |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El total del pedido**

Una cuenta con nombre, escrita en el HTML.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  precio = 2500;
  // Solo cantidad es signal porque es lo único que cambia con el botón
  cantidad = signal(2);
}
```

`src/app/app.html`

```html
@let total = precio * cantidad();
<p>Total: {{ total }}</p>
```

```resultado
<p>Total: 5000</p>
```

`@let` no dibuja nada: solo guarda la cuenta con el nombre `total`. El párrafo es el que la muestra.

**Ejemplo 2 · El mismo total para mostrar y para decidir**

Usamos `total` dos veces y agregamos un botón.

`src/app/app.ts` queda igual que en el ejemplo 1.

`src/app/app.html`

```html
@let total = precio * cantidad(); <!-- @let crea una variable de plantilla para no repetir la cuenta -->
<p>Total: {{ total }}</p>
<p>{{ total >= 10000 ? 'Envío gratis' : 'Envío: 5000' }}</p> <!-- Operador ternario: elige un texto según la condición -->
<button (click)="cantidad.update(n => n + 1)">Agregar</button> <!-- update calcula el nuevo valor a partir del anterior -->
```

```resultado
<p>Total: 12500</p>
<p>Envío gratis</p>
<button>Agregar</button>
```

Así se ve después de tocar «Agregar» tres veces: 5 panes dan 12500. Como `cantidad` es un signal, `total` se recalcula solo y el envío pasa a gratis.

#### Comprueba que funciona

1. Copia el ejemplo 1 y guarda. Debes ver: «Total: 5000».
2. Copia el ejemplo 2 y toca «Agregar» tres veces. Debes ver: «Total: 12500» y «Envío gratis»: el `@let` se recalculó solo.

3. **Rompe y comprueba · 2 min:** en el ejemplo 1 pon `<p>Total: {{ total }}</p>` arriba del `@let` y ejecuta `ng build`. Debes ver: `✘ [ERROR] NG8016: Cannot read @let declaration 'total' before it has been defined.` Devuelve el orden y compila.

**Si no ves eso:** la terminal marca un error en la línea de `@let` → falta el punto y coma final: `@let total = precio * cantidad();`. La terminal marca un error de tipos en la cuenta → escribiste `cantidad` sin paréntesis en el `@let`; un signal se lee con `cantidad()`.

### Tema 11: El error más común · Básico · 10 min

#### Explicación

Escribir mal el nombre de una propiedad entre corchetes. Angular comprueba que el elemento tenga esa propiedad; si no la tiene, la página no se construye y la terminal muestra **NG8002**: «no se puede enlazar a esa propiedad».

#### Ejemplos

```animacion
a06-propiedad-mal
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `NG8002` | Avisa que se enlazó una propiedad que el elemento no tiene | El error pasaría inadvertido |
| Nombre exacto de la propiedad | `disabled`, no `disable` | El botón nunca se apaga |
| Revisar la documentación del elemento | Las propiedades del DOM tienen nombres fijos | Se adivina y se falla |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Provocar el error**

Escribimos `[disable]`, sin la «d» final.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // El error de este ejemplo está en la plantilla, no aquí: se escribió [disable]
  stock = signal(0);
}
```

`src/app/app.html`

```html
<button [disable]="stock() === 0">Comprar</button>
```

```salida
$ ng build
✘ [ERROR] NG8002: Can't bind to 'disable' since it isn't a known property of 'button'. Find more at https://next.angular.dev/errors/NG8002
    src/app/app.html:1:8:
      1 │ <button [disable]="stock() === 0">Comprar</button>
  Error occurs in the template of component App.
```

El mensaje nombra la propiedad (`disable`), el elemento (`button`) y la línea del HTML donde está.

**Ejemplo 2 · Arreglarlo**

El nombre correcto es `disabled`.

`src/app/app.ts` queda igual que en el ejemplo 1.

`src/app/app.html`

```html
<button [disabled]="stock() === 0">Comprar</button>
```

```resultado
<button disabled>Comprar</button>
```

La página se construye otra vez y el botón sale apagado, porque el stock es 0.

#### Comprueba que funciona

1. Copia el ejemplo 1 y ejecuta `ng build`. Debes ver: `✘ [ERROR] NG8002: Can't bind to 'disable' since it isn't a known property of 'button'.`
2. Cambia a `[disabled]` como en el ejemplo 2 y guarda. Debes ver: el error desaparece y el botón «Comprar» sale apagado.

**Si no ves eso:** sigue el error con otro nombre → corrige exactamente la propiedad que nombra el mensaje, entre comillas simples después de `Can't bind to`. El botón sale encendido → `stock` no empieza en 0 en `app.ts`; debe ser `signal(0)`.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng6-event
pregunta: ¿Qué sintaxis de plantilla ejecuta código cuando el usuario hace clic en un elemento?
opciones:
- [x] (click)="..."
- [click]="..."
- {{ click }}
- #click
pista: Los eventos se enlazan con paréntesis.
paso: El event binding usa paréntesis alrededor del nombre del evento.
paso: Para el clic queda (click)="...".
```

```practica
id: ng6-property
pregunta: Para mantener la propiedad disabled de un botón igual a un dato de la clase, ¿qué sintaxis usas?
opciones:
- (disabled)="..."
- [x] [disabled]="..."
- {{ disabled }}
- attr.disabled
pista: El property binding usa corchetes.
paso: El property binding enlaza una propiedad del elemento con corchetes.
paso: Queda [disabled]="expresión".
```

```practica
id: ng6-attr
pregunta: colspan no tiene propiedad con ese nombre en el elemento. ¿Qué sintaxis lo escribe sin romper la compilación?
opciones:
- [colspan]="2"
- [x] [attr.colspan]="2"
- (colspan)="2"
- colspan="{{2}}"
pista: Cuando no hay propiedad, se escribe el atributo con attr.
paso: Sin propiedad equivalente, [colspan] da el error NG8002.
paso: Se usa el attribute binding [attr.colspan].
```
