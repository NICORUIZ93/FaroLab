# Módulo 8: Comunicación entre componentes

**Objetivo:** pasarle datos a un componente con `input()` e `input.required()`, recibir sus avisos con `output()`, compartir un dato en las dos direcciones con `model()`, meterle contenido con `<ng-content />` y tomar un componente hijo desde el padre con `viewChild()`.

**Vienes de:** [Módulo 7: Control de flujo nativo](/curso/angular/7).

**Sigues con:** [Módulo 9: Ciclo de vida y @defer](/curso/angular/9).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

Cada ejemplo trae el código completo de cada archivo: cópialo en tu aplicación (carpeta `src/app`, capítulo 0), guarda y tu página debe verse como el resultado.

## Aprende construyendo

### Tema 1: input() · Básico · 15 min

#### Explicación

Un componente se puede reusar si los datos le llegan de afuera. Un **input** (entrada) es un dato que el componente recibe de quien lo usa: el componente de afuera se llama **padre** y el de adentro, **hijo**. Se crea con `input(valorPorDefecto)` y se lee como un signal, con paréntesis.

#### Ejemplos

```animacion
a08-input
```

![Captura real (ejemplo 1 del tema 1): la página muestra «Pan de bono: 2500 · Producto: 0»](./figures/m08-tema1-ej1.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `input()` | Declara un dato que el padre le pasa al hijo | El hijo tendría el dato fijo y no serviría para otros productos |
| Valor por defecto | Se usa si el padre no envía nada | Sin él, el dato llega vacío |
| Texto fijo sin corchetes (`nombre="Pan de bono"`) | Pasa el texto tal cual | Con corchetes, Angular intenta evaluarlo como código |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un producto que recibe su nombre y su precio**

Un componente hijo, `Producto`, que App usa dos veces: una con datos y otra sin ninguno. Créalo con `ng g c producto` y deja sus archivos así:

`src/app/producto/producto.ts`

```ts
import { Component, input } from '@angular/core';

@Component({
  selector: 'app-producto',
  templateUrl: './producto.html',
})
export class Producto {
  // input(): el padre le pasa este dato; 'Producto' es el valor si no llega ninguno
  nombre = input('Producto');
  // Se lee como signal en la plantilla: precio()
  precio = input(0);
}
```

`src/app/producto/producto.html`

```html
<p>{{ nombre() }}: {{ precio() }}</p>
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { Producto } from './producto/producto';

@Component({
  selector: 'app-root',
  // Para usar <app-producto> en la plantilla, Producto va en imports
  imports: [Producto],
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<app-producto nombre="Pan de bono" [precio]="2500" />
<app-producto />
```

```resultado
<p>Pan de bono: 2500</p>
<p>Producto: 0</p>
```

El primero muestra lo que le pasó App. El segundo no recibió nada y usa los valores por defecto: `'Producto'` y `0`.

**Ejemplo 2 · Un input dentro de un computed**

El producto calcula cuánto cuesta la docena a partir de su precio. App muestra solo el pan de bono.

`src/app/producto/producto.ts`

```ts
import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-producto',
  templateUrl: './producto.html',
})
export class Producto {
  nombre = input('Producto');
  precio = input(0);
  // computed deriva un valor de otro signal y se recalcula solo cuando cambia el precio
  docena = computed(() => this.precio() * 12);
}
```

`src/app/producto/producto.html`

```html
<p>{{ nombre() }}: {{ precio() }}</p>
<p>La docena: {{ docena() }}</p>
```

`src/app/app.html`

```html
<app-producto nombre="Pan de bono" [precio]="2500" />
```

`src/app/app.ts` queda igual que en el ejemplo 1.

```resultado
<p>Pan de bono: 2500</p>
<p>La docena: 30000</p>
```

Un input es un signal, así que `computed` lo puede leer: si el padre cambia el precio, la docena se recalcula sola.

#### Comprueba que funciona

1. Ejecuta `ng g c producto`, copia los cuatro archivos del ejemplo 1 y guarda. Debes ver: «Pan de bono: 2500» y debajo «Producto: 0», el de los valores por defecto.
2. Copia el ejemplo 2. Debes ver: «Pan de bono: 2500» y «La docena: 30000».
3. En `app.html` cambia `[precio]="2500"` por `[precio]="3000"` y guarda. Debes ver: la docena se recalcula sola con el precio nuevo.

4. **Rompe y comprueba · 2 min:** en el `app.html` del ejemplo 1 escribe `[nombre]="Pan de bono"` y ejecuta `ng build`. Debes ver: `TS2339: Property 'Pan' does not exist on type 'App'` y `NG5002: Parser Error: Unexpected token 'de'`. Con corchetes, Angular lee `Pan de bono` como código. Quita los corchetes (o escribe `[nombre]="'Pan de bono'"`, con comillas simples adentro) y compila.

**Si no ves eso:** la terminal muestra `NG8001: 'app-producto' is not a known element` → falta `Producto` en el `imports` de `app.ts`. Sale `TS2322: Type 'string' is not assignable to type 'number'` → escribiste `precio="2500"` sin corchetes; el número va con `[precio]` (lo ves en el tema 2).

### Tema 2: input.required() · Básico · 10 min

#### Explicación

Hay datos sin los que el componente no tiene sentido: un producto sin nombre, por ejemplo. Un **input obligatorio** (required input) se crea con `input.required<tipo>()`. No lleva valor por defecto y, si alguien usa el componente sin pasarlo, la aplicación no compila.

#### Ejemplos

```animacion
a08-input-required
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `input.required<T>()` | Obliga al padre a enviar el dato | Un producto sin nombre se mostraría vacío sin aviso |
| `<string>` | Declara el tipo, porque ya no hay valor por defecto del que deducirlo | El tipo queda abierto y TypeScript no revisa lo que llega |
| Corchetes para números (`[precio]="2200"`) | Envían el número, no el texto | Sin corchetes llega el texto "2200" y TypeScript lo rechaza |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Volver obligatorio el nombre**

`nombre` pasa a ser obligatorio; `precio` sigue siendo opcional.

`src/app/producto/producto.ts`

```ts
import { Component, input } from '@angular/core';

@Component({
  selector: 'app-producto',
  templateUrl: './producto.html',
})
export class Producto {
  // input.required: si el padre no envía nombre, la app no compila
  nombre = input.required<string>();
  precio = input(0);
}
```

`src/app/app.html`

```html
<app-producto nombre="Almojábana" />
```

`src/app/app.ts` queda igual que en el ejemplo 1 del tema 1. La plantilla del producto vuelve a la del ejemplo 1 (sin `docena`, que esta versión ya no tiene):

`src/app/producto/producto.html`

```html
<p>{{ nombre() }}: {{ precio() }}</p>
```

```resultado
<p>Almojábana: 0</p>
```

`<string>` dice el tipo del dato. Hay que escribirlo porque ya no hay un valor por defecto del que TypeScript lo deduzca. El precio no llegó, así que vale 0.

**Ejemplo 2 · El error de pasar el precio sin corchetes**

Ahora App sí le pasa el precio, pero escrito como un texto fijo.

`src/app/app.html`

```html
<app-producto nombre="Almojábana" precio="2200" />
```

Los demás archivos quedan igual que en el ejemplo 1.

```salida
$ ng build
✘ [ERROR] TS2322: Type 'string' is not assignable to type 'number'. [plugin angular-compiler]

    src/app/app.html:1:34:
      1 │ <app-producto nombre="Almojábana" precio="2200" />
        ╵                                  ~~~~~~
```

Sin corchetes, `precio="2200"` entrega el texto `"2200"`, y `precio` espera un número.

**Ejemplo 3 · Arreglarlo con corchetes**

La misma línea, con `[precio]`.

`src/app/app.html`

```html
<app-producto nombre="Almojábana" [precio]="2200" />
```

Los demás archivos quedan igual que en el ejemplo 1.

```resultado
<p>Almojábana: 2200</p>
```

Con corchetes, Angular evalúa lo de adentro y llega el número 2200. El texto fijo (`nombre="Almojábana"`) no necesita corchetes.

#### Comprueba que funciona

1. Cambia `nombre` a `input.required<string>()` y usa el `app.html` del ejemplo 1. Debes ver: «Almojábana: 0».
2. Escribe `precio="2200"` sin corchetes, como en el ejemplo 2, y ejecuta `ng build`. Debes ver: `✘ [ERROR] TS2322: Type 'string' is not assignable to type 'number'.`
3. Ponle corchetes, como en el ejemplo 3, y guarda. Debes ver: «Almojábana: 2200».

4. **Rompe y comprueba · 2 min:** en el ejemplo 3 quita `<string>`: `input.required()`, y ejecuta `ng build`. Debes ver: compila sin errores y muestra «Almojábana: 2200». No falla, pero `nombre` queda sin tipo y TypeScript ya no avisaría si alguien manda un número. Vuelve a poner `<string>`.

**Si no ves eso:** en el paso 1 la terminal dice que falta el tipo o marca `required` → escribiste `input.required()` sin `<string>`, o `input().required`; es `input.required<string>()`. En el paso 3 sigue el error → los corchetes quedaron en `nombre` y no en `precio`.

### Tema 3: output() · Básico · 15 min

#### Explicación

Un input baja del padre al hijo. Para el camino contrario está el **output** (salida): un aviso que el hijo dispara y el padre escucha. Se crea con `output<tipo>()`, se dispara con `emit(dato)` y el padre lo escucha entre paréntesis, como un `(click)`. El dato que llega se llama `$event`.

#### Ejemplos

```animacion
a08-output
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `output()` | Declara un aviso que el hijo manda al padre | El hijo no tendría forma de decir que se tocó «Agregar» |
| `.emit(valor)` | Dispara el aviso, con o sin dato | Nadie se entera del clic |
| `(agregar)="…"` en el padre | Escucha el aviso como un evento | El padre no reacciona |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un aviso sin dato**

El producto tiene un botón «Agregar». Al tocarlo, avisa a App, y App suma uno al carrito.

`src/app/producto/producto.ts`

```ts
import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-producto',
  templateUrl: './producto.html',
})
export class Producto {
  nombre = input.required<string>();
  precio = input(0);
  // output(): el hijo avisa al padre que pasó algo (aquí, que se pidió agregar)
  agregar = output();
}
```

`src/app/producto/producto.html`

```html
<p>{{ nombre() }}: {{ precio() }}</p>
<button (click)="agregar.emit()">Agregar</button>
```

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { Producto } from './producto/producto';

@Component({
  selector: 'app-root',
  imports: [Producto],
  templateUrl: './app.html',
})
export class App {
  // El padre lleva la cuenta; el hijo solo avisa
  cantidad = signal(0);
}
```

`src/app/app.html`

```html
<app-producto nombre="Pan de bono" [precio]="2500" (agregar)="cantidad.update(n => n + 1)" />
<p>En el carrito: {{ cantidad() }}</p>
```

Después de tocar «Agregar» dos veces:

```resultado
<p>Pan de bono: 2500</p>
<button>Agregar</button>
<p>En el carrito: 2</p>
```

`output()` sin `<tipo>` crea un aviso que no lleva nada. App lo escucha con `(agregar)`, igual que escucharía un `(click)`.

**Ejemplo 2 · Un aviso que lleva el nombre**

Ahora el aviso lleva el nombre del producto, y App guarda la lista de lo que se agregó.

`src/app/producto/producto.ts`

```ts
import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-producto',
  templateUrl: './producto.html',
})
export class Producto {
  nombre = input.required<string>();
  precio = input(0);
  // output<string>: el aviso lleva un dato, el nombre del producto
  agregar = output<string>();
}
```

`src/app/producto/producto.html`

```html
<p>{{ nombre() }}: {{ precio() }}</p>
<button (click)="agregar.emit(nombre())">Agregar</button>
```

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { Producto } from './producto/producto';

@Component({
  selector: 'app-root',
  imports: [Producto],
  templateUrl: './app.html',
})
export class App {
  carrito = signal<string[]>([]);

  // Recibe el nombre que emitió el hijo en el evento
  guardar(nombre: string) {
    // Lista nueva con el producto agregado, sin modificar la anterior
    this.carrito.update(lista => [...lista, nombre]);
  }
}
```

`src/app/app.html`

```html
<app-producto nombre="Pan de bono" [precio]="2500" (agregar)="guardar($event)" /> <!-- nombre llega como texto fijo, [precio] como número y (agregar) escucha el aviso; $event trae el nombre -->
<app-producto nombre="Mantecada" [precio]="3000" (agregar)="guardar($event)" />
<p>En el carrito: {{ carrito().join(', ') }}</p>
```

Después de tocar «Agregar» en el pan de bono, en la mantecada y otra vez en el pan de bono:

```resultado
<p>Pan de bono: 2500</p>
<button>Agregar</button>
<p>Mantecada: 3000</p>
<button>Agregar</button>
<p>En el carrito: Pan de bono, Mantecada, Pan de bono</p>
```

`emit(nombre())` manda el nombre. En App, `$event` es ese nombre y `guardar($event)` lo agrega a la lista.

#### Comprueba que funciona

1. Copia los cuatro archivos del ejemplo 1 y toca «Agregar» dos veces. Debes ver: «En el carrito: 2».
2. Copia el ejemplo 2. Toca «Agregar» en el pan de bono, en la mantecada y otra vez en el pan de bono. Debes ver: «En el carrito: Pan de bono, Mantecada, Pan de bono».

3. **Rompe y comprueba · 2 min:** en el `producto.html` del ejemplo 1 escribe `agregar()` en vez de `agregar.emit()` y ejecuta `ng build`. Debes ver: `TS2349: This expression is not callable.` Un output no se llama como función: se usa su método `emit`. Vuelve a `.emit()` y compila.

**Si no ves eso:** el número no sube → el nombre entre paréntesis en `app.html` no es igual al del output; si en la clase se llama `agregar`, el padre escucha `(agregar)`. En el paso 2 la terminal marca un error de tipos en `guardar($event)` → falta `<string>` en `output<string>()`.

### Tema 4: model() y two-way binding · Intermedio · 20 min

#### Explicación

A veces el hijo debe cambiar un dato del padre: un selector de cantidad, por ejemplo. Un **model** (`model()`) es un input que el hijo también puede cambiar con `set` o `update`. El padre lo une con **two-way binding** (enlace en dos direcciones), escrito `[( )]`: los corchetes bajan el dato y los paréntesis lo traen de vuelta.

#### Ejemplos

```animacion
a08-model
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `model()` | Un input que el hijo también puede cambiar | Haría falta un input y un output por separado |
| `[(valor)]="panes"` | Une el model del hijo con el signal del padre en los dos sentidos | Los cambios del hijo no llegan al padre |
| El signal sin paréntesis | Se pasa el signal para poder escribir en él | Con `()` se pasa solo el número |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un selector de cantidad unido al padre**

`Cantidad` tiene los botones - y +. App le pasa sus `panes` con `[(valor)]` y muestra cuánto cuestan. Crea el hijo con `ng g c cantidad`.

`src/app/cantidad/cantidad.ts`

```ts
import { Component, model } from '@angular/core';

@Component({
  selector: 'app-cantidad',
  templateUrl: './cantidad.html',
})
export class Cantidad {
  // model(): un input que el hijo también puede cambiar, enlazado en dos sentidos
  valor = model(1);
}
```

`src/app/cantidad/cantidad.html`

```html
<!-- Al cambiar valor desde el hijo, el padre recibe el número nuevo -->
<button (click)="valor.update(v => v - 1)">-</button>
{{ valor() }}
<button (click)="valor.update(v => v + 1)">+</button>
```

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { Cantidad } from './cantidad/cantidad';

@Component({
  selector: 'app-root',
  imports: [Cantidad],
  templateUrl: './app.html',
})
export class App {
  // Este signal queda conectado al valor del selector
  panes = signal(2);
}
```

`src/app/app.html`

```html
<app-cantidad [(valor)]="panes" />
<p>Pides {{ panes() }} panes de bono: {{ panes() * 2500 }} pesos</p>
```

Después de tocar + dos veces:

```resultado
<button>-</button> 4 <button>+</button>
<p>Pides 4 panes de bono: 10000 pesos</p>
```

El hijo cambió `valor` de 2 a 4, y `panes` del padre cambió con él. Por dentro, `model()` crea un input `valor` y un output `valorChange`; `[(valor)]` usa los dos.

**Ejemplo 2 · El padre también cambia al hijo**

Un botón de App pone media docena.

`src/app/app.html`

```html
<app-cantidad [(valor)]="panes" /> <!-- [(valor)] conecta el model del hijo con el signal panes del padre -->
<p>Pides {{ panes() }} panes de bono: {{ panes() * 2500 }} pesos</p>
<button (click)="panes.set(6)">Media docena</button> <!-- Cambiar panes desde el padre también actualiza el selector -->
```

`src/app/app.ts` y los archivos de `cantidad` quedan igual que en el ejemplo 1.

Después de tocar «Media docena»:

```resultado
<button>-</button> 6 <button>+</button>
<p>Pides 6 panes de bono: 15000 pesos</p>
<button>Media docena</button>
```

El selector del hijo también muestra 6: el dato es uno solo, compartido.

**Ejemplo 3 · El error de poner paréntesis dentro de [( )]**

El mismo `app.html` del ejemplo 1, pero con `panes()`.

`src/app/app.html`

```html
<app-cantidad [(valor)]="panes()" />
<p>Pides {{ panes() }} panes de bono: {{ panes() * 2500 }} pesos</p>
```

```salida
$ ng build
✘ [ERROR] NG5002: Unsupported expression in a two-way binding [plugin angular-compiler]

    src/app/app.html:1:14:
      1 │ <app-cantidad [(valor)]="panes()" />
        ╵               ~~~~~~~~~~~~~~~~~~~
```

Dentro de `[( )]` va el signal sin paréntesis, para que el hijo pueda cambiarlo. Con `panes()` solo llegaría el número. Se arregla volviendo a `[(valor)]="panes"`.

#### Comprueba que funciona

1. Ejecuta `ng g c cantidad`, copia los archivos del ejemplo 1 y toca + dos veces. Debes ver: el selector en 4 y «Pides 4 panes de bono: 10000 pesos».
2. Copia el `app.html` del ejemplo 2 y toca «Media docena». Debes ver: el selector en 6 y «Pides 6 panes de bono: 15000 pesos».
3. Escribe `[(valor)]="panes()"` como en el ejemplo 3 y ejecuta `ng build`. Debes ver: `NG5002: Unsupported expression in a two-way binding`. Quita los paréntesis y vuelve a funcionar.

4. **Rompe y comprueba · 2 min:** en el `app.html` del ejemplo 1 escribe `[valor]="panes()"` (solo corchetes) y toca + dos veces. Debes ver: el selector en 4, pero el texto sigue en «Pides 2 panes de bono: 5000 pesos». Con un solo sentido, el padre manda el valor pero no recibe los cambios. Vuelve a `[(valor)]="panes"`.

**Si no ves eso:** el selector cambia pero el párrafo de App no → escribiste `[valor]="panes()"`, solo con corchetes; para que el dato vuelva al padre son corchetes y paréntesis: `[(valor)]="panes"`. La terminal dice que `update` no existe en `valor` → usaste `input(1)` en vez de `model(1)`.

### Tema 5: Proyección de contenido con ng-content · Básico · 15 min

#### Explicación

Con los inputs pasas datos sueltos. Con la **proyección de contenido** (content projection) pasas un pedazo de HTML completo: lo que escribes entre la etiqueta de apertura y la de cierre del componente. El hijo decide dónde mostrarlo con `<ng-content />`. Sirve para marcos que se repiten: tarjetas, ventanas, paneles.

#### Ejemplos

```animacion
a08-ng-content
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `<ng-content />` | Marca dónde se dibuja lo que el padre pone dentro de la etiqueta | Lo que se escriba entre `<app-tarjeta>` y `</app-tarjeta>` se pierde |
| Contenido del padre | El padre decide qué va dentro de la tarjeta | Habría que crear una tarjeta distinta para cada contenido |
| Estilos de la tarjeta | El borde lo pone la tarjeta; el contenido, el padre | Cada contenido tendría que repetir el borde |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Una tarjeta con borde**

`Tarjeta` dibuja un marco y deja un hueco con `<ng-content />`. Créala con `ng g c tarjeta`.

`src/app/tarjeta/tarjeta.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-tarjeta',
  templateUrl: './tarjeta.html',
  styleUrl: './tarjeta.css',
})
// La tarjeta no tiene lógica: solo da el marco visual
export class Tarjeta {}
```

`src/app/tarjeta/tarjeta.html`

```html
<div class="tarjeta">
  <!-- ng-content: aquí se proyecta lo que el padre ponga entre <app-tarjeta> y </app-tarjeta> -->
  <ng-content />
</div>
```

`src/app/tarjeta/tarjeta.css`

```css
.tarjeta {
  /* Borde y esquinas redondeadas para todo lo que se proyecte */
  border: 2px solid #c58b2b;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 8px;
}
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { Tarjeta } from './tarjeta/tarjeta';

@Component({
  selector: 'app-root',
  // Basta con importar la tarjeta; el contenido lo decide el padre
  imports: [Tarjeta],
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<app-tarjeta>
  <p>Pan de bono recién horneado</p> <!-- Este párrafo se dibuja dentro de la tarjeta, donde está ng-content -->
</app-tarjeta>
```

```resultado
<table border="1" cellpadding="10" width="100%"><tr><td>
<p>Pan de bono recién horneado</p>
</td></tr></table>
```

El párrafo que App escribió entre `<app-tarjeta>` y `</app-tarjeta>` sale donde estaba `<ng-content />`, dentro del marco.

**Ejemplo 2 · Un componente dentro de la tarjeta**

Dentro de la tarjeta va el `Producto` del tema 2 y un botón.

`src/app/producto/producto.ts`

```ts
import { Component, input } from '@angular/core';

@Component({
  selector: 'app-producto',
  templateUrl: './producto.html',
})
export class Producto {
  // El mismo componente de producto del tema 1
  nombre = input.required<string>();
  precio = input(0);
}
```

`src/app/producto/producto.html`

```html
<p>{{ nombre() }}: {{ precio() }}</p>
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { Producto } from './producto/producto';
import { Tarjeta } from './tarjeta/tarjeta';

@Component({
  selector: 'app-root',
  // Tanto la tarjeta como el producto que va dentro se importan
  imports: [Producto, Tarjeta],
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<app-tarjeta>
  <app-producto nombre="Mantecada" [precio]="3000" /> <!-- Se puede proyectar otro componente, no solo HTML -->
  <button>Agregar</button>
</app-tarjeta>
```

Los archivos de `tarjeta` quedan igual que en el ejemplo 1.

```resultado
<table border="1" cellpadding="10" width="100%"><tr><td>
<p>Mantecada: 3000</p>
<button>Agregar</button></td></tr></table>
```

Lo proyectado puede ser cualquier cosa: texto, botones u otros componentes.

#### Comprueba que funciona

1. Ejecuta `ng g c tarjeta`, copia los archivos del ejemplo 1 y guarda. Debes ver: «Pan de bono recién horneado» dentro de un borde dorado con esquinas redondeadas.
2. Copia el ejemplo 2. Debes ver: dentro del borde, «Mantecada: 3000» y el botón «Agregar».

3. **Rompe y comprueba · 2 min:** en `tarjeta.html` borra la línea `<ng-content />` y guarda. Debes ver: la tarjeta vacía; el párrafo que escribe el padre no aparece y no sale ningún error. Vuelve a ponerla y aparece el contenido.

**Si no ves eso:** el borde sale vacío y el texto no aparece → falta `<ng-content />` en `tarjeta.html`. El texto sale sin borde → `tarjeta.ts` no tiene `styleUrl: './tarjeta.css'` o la clase del `div` no es `tarjeta`.

### Tema 6: ng-content con select · Intermedio · 15 min

#### Explicación

Un componente puede tener varios huecos. Cada `<ng-content select="…" />` recibe solo lo que cumple su **selector CSS**: una etiqueta (`h2`), una clase (`.precio`) o un atributo (`[boton]`). El `<ng-content />` sin `select` recibe todo lo que sobra.

#### Ejemplos

```animacion
a08-ng-content-select
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `select="h2"` | Ese hueco recibe solo los elementos que coinciden | El título quedaría donde el padre lo escribió |
| `<ng-content />` sin select | Recibe todo lo que no coincidió con otro hueco | El resto del contenido se perdería |
| `select="[boton]"` | Elige por atributo | Habría que inventar una etiqueta para cada hueco |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un hueco para el título**

App escribe el título al final, pero la tarjeta lo pone arriba.

`src/app/tarjeta/tarjeta.html`

```html
<div class="tarjeta">
  <!-- select="h2": este espacio recibe solo los h2, sin importar dónde los escriba el padre -->
  <ng-content select="h2" />
  <!-- El ng-content sin select recibe todo lo demás -->
  <ng-content />
</div>
```

`src/app/app.html`

```html
<app-tarjeta>
  <p>Horneado hoy</p>
  <h2>Pan de bono</h2> <!-- Aunque se escribe después, el h2 aparece primero por el select -->
</app-tarjeta>
```

`tarjeta.ts`, `tarjeta.css` y `app.ts` quedan igual que en el ejemplo 1 del tema 5.

```resultado
<table border="1" cellpadding="10" width="100%"><tr><td>
<h2>Pan de bono</h2>
<p>Horneado hoy</p>
</td></tr></table>
```

El `<h2>` cumple `select="h2"` y va al primer hueco. El párrafo no cumple ningún `select`, así que va al `<ng-content />` sin `select`.

**Ejemplo 2 · Un hueco por atributo**

Se agrega un pie con un hueco para lo que tenga el atributo `boton`.

`src/app/tarjeta/tarjeta.html`

```html
<div class="tarjeta">
  <ng-content select="h2" />
  <ng-content />
  <footer>
    <!-- Selector de atributo: recibe los elementos marcados con «boton» -->
    <ng-content select="[boton]" />
  </footer>
</div>
```

`src/app/app.html`

```html
<app-tarjeta>
  <button boton>Agregar</button> <!-- El atributo boton manda este elemento al pie de la tarjeta -->
  <p>Horneado hoy</p>
  <h2>Pan de bono</h2>
</app-tarjeta>
```

```resultado
<table border="1" cellpadding="10" width="100%"><tr><td>
<h2>Pan de bono</h2>
<p>Horneado hoy</p>
<footer><button boton>Agregar</button></footer>
</td></tr></table>
```

`boton` es un atributo inventado, sin valor. El botón queda abajo, en el pie, aunque en `app.html` está escrito primero.

#### Comprueba que funciona

1. Copia el `tarjeta.html` y el `app.html` del ejemplo 1 y guarda. Debes ver: «Pan de bono» arriba y «Horneado hoy» debajo, aunque en `app.html` el título está escrito al final.
2. Copia el ejemplo 2. Debes ver: el título, luego «Horneado hoy» y abajo del todo el botón «Agregar».

3. **Rompe y comprueba · 2 min:** en el `tarjeta.html` del ejemplo 1 cambia `select="h2"` por `select="h3"` y guarda. Debes ver: «Horneado hoy» arriba y «Pan de bono» debajo: ya nada coincide con `h3` y el título cae en el hueco general, en el orden en que lo escribió el padre. Vuelve a `h2` y el título sube.

**Si no ves eso:** desaparece lo que no cumple ningún `select` → borraste el `<ng-content />` sin `select`; ese recibe todo lo que sobra. El botón no baja al pie en el paso 2 → el atributo del botón no coincide con el selector: debe decir `boton` en el botón y `[boton]`, con corchetes, en el `select`.

### Tema 7: viewChild() · Intermedio · 20 min

#### Explicación

A veces el padre necesita tocar algo de su propia plantilla: llamar un método de un componente hijo o poner el cursor en un campo. `viewChild()` busca ese elemento en el HTML del componente y lo entrega como un signal. Con `viewChild.required()` Angular garantiza que existe; sin `required`, puede valer `undefined`.

#### Ejemplos

```animacion
a08-viewchild
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `viewChild.required('campo')` | Busca en la plantilla el elemento marcado con `#campo` | No habría forma de darle el foco desde el código |
| `nativeElement` | Es el elemento real del DOM | Solo se tendría la envoltura de Angular |
| Nombre igual en `#` y en `viewChild` | Así lo encuentra | Al usarlo falla con `NG0951` |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Poner el cursor en un campo**

Un botón que lleva el cursor al campo de la nota.

`src/app/app.ts`

```ts
import { Component, ElementRef, viewChild } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // viewChild.required busca en la plantilla el elemento marcado con #campo
  campo = viewChild.required<ElementRef<HTMLInputElement>>('campo');

  escribirNota() {
    // nativeElement es el <input> real del DOM; focus() pone el cursor en él
    this.campo().nativeElement.focus();
  }
}
```

`src/app/app.html`

```html
<input #campo placeholder="Nota para el pedido" />
<button (click)="escribirNota()">Escribir nota</button>
```

```resultado
<input placeholder="Nota para el pedido">
<button>Escribir nota</button>
```

Al tocar «Escribir nota», el cursor queda dentro del campo. `#campo` le pone nombre al `<input>`; `viewChild.required('campo')` lo busca por ese nombre y `nativeElement` es el `<input>` real del navegador.

**Ejemplo 2 · Llamar un método del hijo**

`Cantidad` (del tema 4) tiene un método `reiniciar()`, y App lo llama desde su botón.

`src/app/cantidad/cantidad.ts`

```ts
import { Component, model } from '@angular/core';

@Component({
  selector: 'app-cantidad',
  templateUrl: './cantidad.html',
})
export class Cantidad {
  valor = model(1);

  // Método público que el padre puede llamar
  reiniciar() {
    this.valor.set(1);
  }
}
```

`src/app/app.ts`

```ts
import { Component, viewChild } from '@angular/core';
import { Cantidad } from './cantidad/cantidad';

@Component({
  selector: 'app-root',
  imports: [Cantidad],
  templateUrl: './app.html',
})
export class App {
  // viewChild con una clase: obtiene la instancia del componente hijo
  selector = viewChild.required(Cantidad);

  empezarDeNuevo() {
    // El padre llama directamente al método del hijo
    this.selector().reiniciar();
  }
}
```

`src/app/app.html`

```html
<app-cantidad />
<button (click)="empezarDeNuevo()">Empezar de nuevo</button>
```

`src/app/cantidad/cantidad.html` queda igual que en el ejemplo 1 del tema 4.

Después de tocar + tres veces (llega a 4) y luego «Empezar de nuevo»:

```resultado
<button>-</button> 1 <button>+</button><button>Empezar de nuevo</button>
```

`viewChild.required(Cantidad)` busca el `<app-cantidad>` de la plantilla de App. Con él, App llama `reiniciar()` y el hijo vuelve a 1.

**Ejemplo 3 · Un hijo que a veces no está**

El selector ahora se puede ocultar con `@if`, así que `viewChild` va sin `required`.

`src/app/app.ts`

```ts
import { Component, signal, viewChild } from '@angular/core';
import { Cantidad } from './cantidad/cantidad';

@Component({
  selector: 'app-root',
  imports: [Cantidad],
  templateUrl: './app.html',
})
export class App {
  verSelector = signal(true);
  // Sin required: devuelve undefined cuando el hijo no está en la página
  selector = viewChild(Cantidad);

  empezarDeNuevo() {
    // ?. evita el error si el selector está oculto
    this.selector()?.reiniciar();
  }
}
```

`src/app/app.html`

```html
@if (verSelector()) { <!-- Cuando verSelector es falso, el hijo desaparece y viewChild devuelve undefined -->
  <app-cantidad />
}
<button (click)="verSelector.set(false)">Ocultar</button>
<button (click)="verSelector.set(true)">Mostrar</button>
<button (click)="empezarDeNuevo()">Empezar de nuevo</button>
```

Los archivos de `cantidad` quedan igual que en el ejemplo 2.

Después de tocar «Ocultar» y luego «Empezar de nuevo»:

```resultado
<button>Ocultar</button><button>Mostrar</button><button>Empezar de nuevo</button>
```

No sale ningún error. Con el selector oculto, `selector()` vale `undefined`, y `?.` hace que `reiniciar()` simplemente no se llame.

#### Comprueba que funciona

1. Copia el ejemplo 1 y toca «Escribir nota». Debes ver: el cursor parpadeando dentro del campo «Nota para el pedido», listo para escribir.
2. Copia el ejemplo 2. Toca + tres veces (llega a 4) y luego «Empezar de nuevo». Debes ver: el selector vuelve a 1.
3. Copia el ejemplo 3. Toca «Ocultar» y luego «Empezar de nuevo». Debes ver: solo los tres botones, y en la consola (F12) ningún error.

4. **Rompe y comprueba · 2 min:** en el `app.html` del ejemplo 1 cambia `#campo` por `#entrada`, guarda y toca «Escribir nota». Debes ver: en la consola (F12), `NG0951: Child query result is required but no value is available.` `viewChild` sigue buscando `campo`. Vuelve a `#campo`.

**Si no ves eso:** en el paso 1 la consola muestra un error al tocar el botón → el nombre de `#campo` no es igual al texto de `viewChild.required('campo')`. En el paso 3 la consola marca un error al tocar «Empezar de nuevo» → falta el `?` en `this.selector()?.reiniciar()`.

### Tema 8: El error más común: olvidar un input obligatorio · Básico · 10 min

#### Explicación

Si un componente tiene un `input.required()` y lo usas sin pasarle ese dato, `ng build` (y `npm start`) se detiene con el error **NG8008**. El mensaje dice qué input falta, de qué componente y en qué línea del HTML.

#### Ejemplos

```animacion
a08-input-falta
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `NG8008` | Avisa que falta un input obligatorio | El componente se dibujaría con datos vacíos |
| Leer el mensaje | Dice qué input falta, de qué componente y en qué línea | Se busca el error a ciegas |
| Enviar el dato | Agregar el atributo en la etiqueta | El build sigue fallando |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Provocar el error**

El `Producto` del tema 2 (con `nombre` obligatorio), usado sin `nombre`.

`App` vuelve a usar el producto (en el tema 7 usaba el selector de cantidad):

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { Producto } from './producto/producto';

@Component({
  selector: 'app-root',
  // Producto va en imports para usar <app-producto> en la plantilla
  imports: [Producto],
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<app-producto [precio]="2500" />
```

```salida
$ ng build
✘ [ERROR] NG8008: Required input 'nombre' from component Producto must be specified. [plugin angular-compiler]

    src/app/app.html:1:1:
      1 │ <app-producto [precio]="2500" />
        ╵  ~~~~~~~~~~~~
```

Se lee así: falta el input `nombre` (`Required input 'nombre'`), del componente `Producto`, en `app.html`, línea 1, columna 1.

**Ejemplo 2 · Arreglarlo**

Se agrega `nombre` en esa línea.

`src/app/app.html`

```html
<app-producto nombre="Pan de bono" [precio]="2500" />
```

```resultado
<p>Pan de bono: 2500</p>
```

Con el dato obligatorio puesto, `ng build` termina sin errores y la página vuelve.

#### Comprueba que funciona

1. Usa `<app-producto [precio]="2500" />`, sin `nombre`, como en el ejemplo 1, y ejecuta `ng build`. Debes ver: `✘ [ERROR] NG8008: Required input 'nombre' from component Producto must be specified.`
2. Agrega `nombre="Pan de bono"` como en el ejemplo 2 y guarda. Debes ver: el error desaparece y la página muestra «Pan de bono: 2500».

**Si no ves eso:** en el paso 1 no sale el error → tu `Producto` todavía tiene `nombre = input('Producto')`; cámbialo a `input.required<string>()` como en el tema 2. En el paso 2 sigue el error → el atributo está mal escrito (por ejemplo `Nombre` con mayúscula); debe ser igual al del input.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng8-input-req
pregunta: ¿Con qué se declara un input obligatorio, sin valor por defecto, que impide compilar si no se pasa?
texto: input.required()
texto: input.required
pista: Es una variante de input() que marca el dato como indispensable.
paso: input() normal lleva valor por defecto.
paso: La variante obligatoria es input.required<tipo>().
```

```practica
id: ng8-direccion
pregunta: ¿En qué dirección viaja la información con un output()?
opciones:
- Del padre al hijo
- [x] Del hijo al padre
- Entre dos hijos sin pasar por el padre
- Del servicio al componente
pista: input baja; output hace el camino contrario.
paso: Un input lleva datos del padre al hijo.
paso: Un output dispara un aviso del hijo hacia el padre.
```

```practica
id: ng8-model
pregunta: Si el hijo debe poder CAMBIAR un dato que vive en el padre, ¿qué usas?
opciones:
- Un input() normal
- [x] Un model() con two-way binding [( )]
- Solo un output()
- Una variable global
pista: Es un input que el hijo también puede actualizar.
paso: model() es un input que el hijo puede cambiar con set o update.
paso: El padre lo enlaza en dos direcciones con [( )].
```
