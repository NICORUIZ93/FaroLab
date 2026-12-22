# Módulo 7: Control de flujo nativo

**Objetivo:** decidir qué partes del HTML existen con `@if`, `@else if` y `@else`, repetir un elemento por cada dato de una lista con `@for` y `track`, usar `$index` y sus compañeros, mostrar un aviso con `@empty` cuando la lista está vacía y elegir entre varios casos con `@switch`.

**Vienes de:** [Módulo 6: Plantillas y Data Binding](/curso/angular/6).

**Sigues con:** [Módulo 8: Comunicación entre componentes](/curso/angular/8).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

Cada ejemplo trae los archivos completos: cópialos en tu aplicación (carpeta `src/app`, capítulo 0), guarda y tu página debe verse igual que en «Así se ve».

## Aprende construyendo

### Tema 1: @if y @else · Básico · 15 min

#### Explicación

El **control de flujo** (control flow) son bloques que empiezan con `@` y deciden qué partes del HTML existen. `@if (condición) { … }` dibuja su contenido solo cuando la condición es `true`; cuando es `false`, ese HTML no existe en la página. `@else { … }`, pegado al cierre, se dibuja en el caso contrario.

#### Ejemplos

```animacion
a07-if
```

![Captura real (ejemplo 1 del tema 1): la página muestra «Tu carrito está vacío»](./figures/m07-tema1-ej1.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `@if (condición)` | Crea o quita el bloque según la condición | El aviso estaría siempre en la página |
| Paréntesis de la condición | Separan la condición del bloque | Angular no sabe dónde termina la condición: `NG5002` |
| `@else` | Cubre el caso contrario sin repetir la condición | Habría que escribir un segundo `@if` con la condición negada |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un aviso que solo existe a veces**

Un carrito vacío muestra un aviso.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Cantidad de panes en el carrito; las plantillas de este tema deciden qué mostrar según su valor
  cantidad = signal(0);
}
```

`src/app/app.html`

```html
@if (cantidad() === 0) { <!-- @if muestra el bloque solo cuando la condición es verdadera; si no, no existe en la página -->
  <p>Tu carrito está vacío</p>
}
```

```resultado
<p>Tu carrito está vacío</p>
```

Como `cantidad()` es 0, la condición es `true` y el párrafo se dibuja. Con `signal(3)` la página quedaría en blanco: el párrafo no existiría.

**Ejemplo 2 · Agregar @else y un botón**

Cuando el carrito tiene algo, se muestra cuánto.

`src/app/app.ts` queda igual que en el ejemplo 1.

`src/app/app.html`

```html
@if (cantidad() === 0) {
  <p>Tu carrito está vacío</p>
} @else { <!-- @else cubre el caso contrario sin repetir la condición -->
  <p>Panes en el carrito: {{ cantidad() }}</p>
}
<button (click)="cantidad.update(n => n + 1)">Agregar pan</button> <!-- Al cambiar el signal, Angular vuelve a evaluar el @if solo -->
```

```resultado
<p>Panes en el carrito: 1</p>
<button>Agregar pan</button>
```

Así se ve después de tocar «Agregar pan» una vez. La condición pasó a `false`: Angular quitó el aviso y dibujó lo del `@else`.

**Ejemplo 3 · Guardar el resultado con as**

Buscamos un producto y, si existe, mostramos su nombre.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

// La interfaz describe cada producto de la lista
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
  // signal<Producto[]>: TypeScript sabe qué hay en cada elemento
  productos = signal<Producto[]>([
    { id: 1, nombre: 'Pan de bono', precio: 2500 },
    { id: 2, nombre: 'Almojábana', precio: 2200 },
    { id: 3, nombre: 'Mantecada', precio: 3000 },
  ]);
}
```

`src/app/app.html`

```html
@if (productos().find(p => p.id === 2); as encontrado) { <!-- «as encontrado» guarda el resultado de la condición para usarlo dentro del bloque -->
  <p>Encontrado: {{ encontrado.nombre }}</p>
} @else {
  <p>No existe ese producto</p>
}
```

```resultado
<p>Encontrado: Almojábana</p>
```

`find` devuelve el producto con id 2 o `undefined`. `as encontrado` guarda lo que encontró para usarlo adentro sin buscar dos veces.

#### Comprueba que funciona

1. Copia el ejemplo 1 y guarda. Debes ver: «Tu carrito está vacío».
2. Copia el `app.html` del ejemplo 2 y toca «Agregar pan» una vez. Debes ver: el aviso desaparece y queda «Panes en el carrito: 1».
3. Copia el ejemplo 3. Debes ver: «Encontrado: Almojábana».

4. **Rompe y comprueba · 2 min:** en el ejemplo 1 quita los paréntesis: `@if cantidad() === 0 {`, y ejecuta `ng build`. Debes ver: varios `NG5002`, entre ellos `Incomplete block "if cantidad"`. Devuelve los paréntesis y compila.

**Si no ves eso:** la terminal marca un error en `} @else {` → el `@else` debe ir pegado a la llave que cierra el `@if`, en la misma línea. En el paso 2 la terminal dice que `update` no existe → escribiste `cantidad().update`; va sin paréntesis: `cantidad.update(n => n + 1)`.

### Tema 2: @else if · Básico · 15 min

#### Explicación

Con `@else if (otra condición) { … }` se agregan casos entre el `@if` y el `@else`. Angular revisa las condiciones de arriba hacia abajo y dibuja **solo el primer caso que se cumple**; si ninguno se cumple, dibuja el `@else`. Por eso el orden importa: la condición más estricta va primero.

#### Ejemplos

```animacion
a07-else-if
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `@else if` | Agrega otra condición que solo se mira si la anterior falló | Habría que anidar un `@if` dentro de cada `@else` |
| Orden de las condiciones | Gana la primera que se cumpla | Una condición amplia arriba tapa a las de abajo |
| Escritura exacta: `@else if`, con espacio | Es el nombre del bloque que Angular reconoce | Angular no reconoce el bloque y falla el build |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Tres casos para el stock**

Agotado, quedan pocas o disponible.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Con 3 panes, la plantilla debe mostrar «Quedan pocas»
  stock = signal(3);
}
```

`src/app/app.html`

```html
@if (stock() === 0) { <!-- Las condiciones se revisan en orden y gana la primera verdadera -->
  <p>Agotado</p>
} @else if (stock() < 5) { <!-- @else if agrega otra condición; solo se mira si la anterior fue falsa -->
  <p>Quedan pocas</p>
} @else {
  <p>Disponible</p>
}
```

```resultado
<p>Quedan pocas</p>
```

Con 3, la primera condición es `false` y la segunda es `true`: se dibuja «Quedan pocas» y Angular ya no mira el `@else`.

**Ejemplo 2 · El orden importa**

Los mismos casos, con los dos primeros al revés y el stock en 0.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Con 0 panes se ve el error de orden de la plantilla
  stock = signal(0);
}
```

`src/app/app.html`

```html
@if (stock() < 5) { <!-- Error de orden: con 0 también se cumple stock() < 5, así que nunca llega a «Agotado» -->
  <p>Quedan pocas</p>
} @else if (stock() === 0) {
  <p>Agotado</p>
} @else {
  <p>Disponible</p>
}
```

```resultado
<p>Quedan pocas</p>
```

Dice «Quedan pocas», no «Agotado»: 0 también es menor que 5 y ese caso va primero. La condición más estricta (`=== 0`) debe ir arriba, como en el ejemplo 1.

#### Comprueba que funciona

1. Copia el ejemplo 1 y guarda. Debes ver: «Quedan pocas».
2. Copia el ejemplo 2 (los casos al revés y el stock en 0). Debes ver: «Quedan pocas», no «Agotado»: el orden de las condiciones decide.

3. **Rompe y comprueba · 2 min:** en el ejemplo 1 escribe `@elseif` (sin espacio) y ejecuta `ng build`. Debes ver: `NG5002: Unrecognized block @elseif.` y `@else block can only be used after an @if or @else if block.` Devuelve el espacio y compila.

**Si no ves eso:** en el paso 2 sale «Agotado» → no guardaste el `app.html` nuevo, o los casos siguen en el orden del ejemplo 1. Salen dos mensajes a la vez → escribiste dos `@if` separados en vez de `} @else if (…) {`.

### Tema 3: @for con track · Básico · 20 min

#### Explicación

`@for (elemento of lista; track …) { … }` dibuja su contenido una vez por cada elemento de la lista. `track` es obligatorio: dice cómo reconocer cada elemento, para que Angular reutilice lo que ya dibujó cuando la lista cambia en vez de dibujar todo de nuevo. Con objetos se usa un dato que no se repite, como `producto.id`.

#### Ejemplos

```animacion
a07-for
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `@for (x of lista)` | Repite el bloque una vez por elemento | Habría que escribir un `<li>` por cada producto |
| `track` | Identifica cada elemento para no redibujar toda la lista | Angular no compila sin él |
| Valor de `track` acorde a los datos | Con textos, el texto; con objetos, su `id` | TypeScript marca una propiedad que no existe |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Una lista de textos**

Tres panes en una lista; `@for` dibuja un `<li>` por cada uno.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Lista de textos; @for crea un <li> por cada pan
  panes = signal(['Pan de bono', 'Almojábana', 'Mantecada']);
}
```

`src/app/app.html`

```html
<ul>
  @for (pan of panes(); track pan) { <!-- track le dice a Angular cómo reconocer cada elemento para no redibujar toda la lista -->
    <li>{{ pan }}</li>
  }
</ul>
```

```resultado
<ul>
  <li>Pan de bono</li>
  <li>Almojábana</li>
  <li>Mantecada</li>
</ul>
```

En cada vuelta, `pan` es el texto de turno. Como los nombres no se repiten, el mismo texto sirve para `track`.

**Ejemplo 2 · Una lista de objetos con id**

Ahora cada producto tiene id, nombre y precio.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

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
  // Cada producto trae un id único: el mejor valor para track
  productos = signal<Producto[]>([
    { id: 1, nombre: 'Pan de bono', precio: 2500 },
    { id: 2, nombre: 'Almojábana', precio: 2200 },
    { id: 3, nombre: 'Mantecada', precio: 3000 },
  ]);
}
```

`src/app/app.html`

```html
<ul>
  @for (producto of productos(); track producto.id) { <!-- track producto.id: si la lista cambia, Angular reutiliza los elementos con el mismo id -->
    <li>{{ producto.nombre }}: {{ producto.precio }}</li>
  }
</ul>
```

```resultado
<ul>
  <li>Pan de bono: 2500</li>
  <li>Almojábana: 2200</li>
  <li>Mantecada: 3000</li>
</ul>
```

`interface Producto` describe la forma de cada objeto. `track producto.id` usa el id, que nunca se repite, para reconocer cada `<li>` si la lista cambia.

#### Comprueba que funciona

1. Copia el ejemplo 1 y guarda. Debes ver: una lista con «Pan de bono», «Almojábana» y «Mantecada».
2. Copia el ejemplo 2. Debes ver: «Pan de bono: 2500», «Almojábana: 2200» y «Mantecada: 3000».

3. **Rompe y comprueba · 2 min:** en el ejemplo 1 (lista de textos) escribe `track pan.id` y ejecuta `ng build`. Debes ver: `TS2339: Property 'id' does not exist on type 'string'.` Un texto no tiene `id`; ese `track` sirve para la lista de objetos del ejemplo 2. Vuelve a `track pan` y compila.

**Si no ves eso:** la terminal dice que no encuentra `Producto` → falta la `interface Producto` arriba de `@Component`; cópiala completa. La terminal muestra `NG5002` → falta el `; track …` dentro del paréntesis del `@for` (tema 7).

### Tema 4: $index, $first, $last, $even, $odd y $count · Básico · 15 min

#### Explicación

Dentro de un `@for` hay **variables de contexto** que Angular llena en cada vuelta: `$index` es la posición (empieza en 0), `$count` es cuántos elementos hay, `$first` y `$last` son `true` en la primera y en la última vuelta, y `$even` y `$odd`, en las posiciones pares e impares. Con `let i = $index` se les pone otro nombre.

#### Ejemplos

```animacion
a07-index
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `$index` | Posición del elemento, empezando en 0 | Habría que llevar un contador a mano |
| `$first`, `$last`, `$even`, `$odd`, `$count` | Datos de la vuelta actual que Angular ya calcula | Habría que comparar posiciones con el largo de la lista |
| Solo existen dentro del `@for` | Son de cada vuelta, no del componente | Usarlos fuera hace que Angular los busque en la clase |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Numerar con $index**

La lista de panes, con su número delante.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Misma lista; esta vez la plantilla numera cada pan
  panes = signal(['Pan de bono', 'Almojábana', 'Mantecada']);
}
```

`src/app/app.html`

```html
<ul>
  @for (pan of panes(); track pan) {
    <li>{{ $index + 1 }}. {{ pan }}</li> <!-- $index empieza en 0; por eso se le suma 1 al mostrarlo -->
  }
</ul>
```

```resultado
<ul>
  <li>1. Pan de bono</li>
  <li>2. Almojábana</li>
  <li>3. Mantecada</li>
</ul>
```

`$index` empieza en 0; por eso se le suma 1 para numerar desde 1.

**Ejemplo 2 · Marcar el primero con $first**

Solo el primer pan dice que es el más vendido.

`src/app/app.ts` queda igual que en el ejemplo 1.

`src/app/app.html`

```html
<ul>
  @for (pan of panes(); track pan) {
    <li>
      {{ $index + 1 }}. {{ pan }}
      @if ($first) { (el más vendido) } <!-- $first es verdadero solo en la primera vuelta del @for -->
    </li>
  }
</ul>
```

```resultado
<ul>
  <li>1. Pan de bono (el más vendido)</li>
  <li>2. Almojábana</li>
  <li>3. Mantecada</li>
</ul>
```

`$first` es `true` solo en la primera vuelta. Su compañero `$last` es `true` solo en la última.

**Ejemplo 3 · $count, $even y otro nombre con let**

Cada fila dice si su posición es par y cuántos hay en total.

`src/app/app.ts` queda igual que en el ejemplo 1.

`src/app/app.html`

```html
<ul>
  @for (pan of panes(); track pan; let i = $index) { <!-- let i = $index da otro nombre a la variable implícita -->
    <li>{{ i }} de {{ $count }}: {{ pan }} ({{ $even ? 'par' : 'impar' }})</li> <!-- $count es el total de elementos y $even indica si la posición es par -->
  }
</ul>
```

```resultado
<ul>
  <li>0 de 3: Pan de bono (par)</li>
  <li>1 de 3: Almojábana (impar)</li>
  <li>2 de 3: Mantecada (par)</li>
</ul>
```

`let i = $index` le pone a `$index` el nombre `i`. `$even` es `true` en las posiciones 0 y 2; `$odd` sería lo contrario.

#### Comprueba que funciona

1. Copia el ejemplo 1 y guarda. Debes ver: «1. Pan de bono», «2. Almojábana» y «3. Mantecada».
2. Copia el ejemplo 2. Debes ver: «(el más vendido)» solo al lado de «1. Pan de bono».
3. Copia el ejemplo 3. Debes ver: «0 de 3: Pan de bono (par)», «1 de 3: Almojábana (impar)» y «2 de 3: Mantecada (par)».

4. **Rompe y comprueba · 2 min:** en el ejemplo 1 agrega `<p>{{ $index }}</p>` después del `</ul>` y ejecuta `ng build`. Debes ver: `TS2339: Property '$index' does not exist on type 'App'.` Fuera del `@for`, `$index` no existe. Quita esa línea y compila.

**Si no ves eso:** la numeración empieza en 0 en el paso 1 → falta el `+ 1` en `{{ $index + 1 }}`. En el paso 3 la terminal dice que `i` no existe → `let i = $index` debe ir dentro del paréntesis del `@for`, después de `track pan` y separado por punto y coma.

### Tema 5: @empty · Básico · 10 min

#### Explicación

`@empty { … }` va pegado al cierre de un `@for` y se dibuja solo cuando la lista no tiene elementos. Sirve para decirle a la persona por qué no ve nada: «No hay pedidos», «Tu carrito está vacío». Cuando la lista recibe su primer elemento, el `@empty` desaparece solo.

#### Ejemplos

```animacion
a07-empty
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `@empty` | Muestra un bloque cuando la lista no tiene elementos | Un carrito vacío se vería como una lista en blanco |
| Va pegado al `@for` | Es parte del mismo bloque | Angular no lo reconoce si va suelto |
| Lista nueva con `update` | El `@for` detecta el cambio y quita el `@empty` | Con `push`, el aviso nunca se iría |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un carrito con aviso**

La lista empieza vacía, así que se ve el `@empty`.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Carrito vacío al empezar: la plantilla mostrará el bloque @empty
  carrito = signal<string[]>([]);
}
```

`src/app/app.html`

```html
<ul>
  @for (item of carrito(); track $index) {
    <li>{{ item }}</li>
  } @empty { <!-- @empty se muestra cuando la lista no tiene elementos -->
    <li>Tu carrito está vacío</li>
  }
</ul>
```

```resultado
<ul>
  <li>Tu carrito está vacío</li>
</ul>
```

Sin el `@empty`, la página mostraría una lista sin nada y la persona no sabría por qué. `track $index` usa la posición, porque el carrito puede tener panes repetidos.

**Ejemplo 2 · El aviso se va solo**

Un botón agrega un pan al carrito.

`src/app/app.ts` queda igual que en el ejemplo 1.

`src/app/app.html`

```html
<ul>
  @for (item of carrito(); track $index) {
    <li>{{ item }}</li>
  } @empty {
    <li>Tu carrito está vacío</li>
  }
</ul>
<button (click)="carrito.update(lista => [...lista, 'Pan de bono'])">Agregar</button> <!-- update con spread crea una lista nueva; Angular detecta el cambio y quita el @empty -->
```

```resultado
<ul>
  <li>Pan de bono</li>
  <li>Pan de bono</li>
</ul>
<button>Agregar</button>
```

Así se ve después de tocar «Agregar» dos veces. Con el primer pan, la lista dejó de estar vacía y el aviso desapareció.

#### Comprueba que funciona

1. Copia el ejemplo 1 y guarda. Debes ver: «Tu carrito está vacío».
2. Copia el `app.html` del ejemplo 2 y toca «Agregar» dos veces. Debes ver: «Pan de bono» dos veces y el aviso ya no aparece.

3. **Rompe y comprueba · 2 min:** en el ejemplo 1 cambia `@empty` por `@vacio` y ejecuta `ng build`. Debes ver: `NG5002: Unexpected character "EOF"` e `Invalid ICU message. Missing '}'.` Los nombres de los bloques son fijos y en inglés. Vuelve a `@empty` y compila.

**Si no ves eso:** el aviso sigue al lado de los panes → quedó fuera del `@empty`; va dentro de `} @empty { … }`, pegado al cierre del `@for`. La terminal marca un error en el botón → escribiste `carrito().update`; va sin paréntesis: `carrito.update(…)`.

### Tema 6: @switch, @case y @default · Básico · 15 min

#### Explicación

`@switch (valor) { … }` compara un valor con varios `@case (opción) { … }` y dibuja solo el que coincide. Si ninguno coincide, dibuja `@default { … }`. Es más claro que una cadena de `@else if` cuando todos los casos comparan el mismo valor.

#### Ejemplos

```animacion
a07-switch
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `@switch (valor)` | Elige un bloque según un valor | Habría que encadenar muchos `@else if` |
| `@case ('texto')` | Compara con `===`, letra por letra | Una mayúscula de más hace que no coincida |
| `@default` | Cubre cualquier valor sin `@case` | Un estado nuevo dejaría la pantalla vacía |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El estado de un pedido**

Un mensaje distinto para cada estado.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // El estado decide qué mensaje muestra el @switch
  estado = signal('horneando');
}
```

`src/app/app.html`

```html
@switch (estado()) {
  @case ('recibido') { <!-- Cada @case compara con el valor del @switch usando === -->
    <p>Recibimos tu pedido</p>
  }
  @case ('horneando') {
    <p>Lo estamos horneando</p>
  }
  @default { <!-- @default aplica cuando ningún @case coincide -->
    <p>Estado desconocido</p>
  }
}
```

```resultado
<p>Lo estamos horneando</p>
```

`estado()` vale `'horneando'`, así que solo se dibuja ese `@case`.

**Ejemplo 2 · Cambiar el estado con botones**

Dos botones cambian el estado; uno de ellos no tiene `@case`.

`src/app/app.ts` queda igual que en el ejemplo 1.

`src/app/app.html`

```html
@switch (estado()) {
  @case ('recibido') {
    <p>Recibimos tu pedido</p>
  }
  @case ('horneando') {
    <p>Lo estamos horneando</p>
  }
  @default {
    <p>Estado desconocido</p>
  }
}
<button (click)="estado.set('recibido')">Recibido</button>
<button (click)="estado.set('perdido')">Perdido</button> <!-- «perdido» no tiene @case: cae en @default -->
```

```resultado
<p>Estado desconocido</p>
<button>Recibido</button>
<button>Perdido</button>
```

Así se ve después de tocar «Perdido»: ningún `@case` dice `'perdido'`, así que se dibuja el `@default`.

**Ejemplo 3 · El error de quitar los paréntesis del @case**

Escribimos `@case horneando`, sin paréntesis ni comillas.

`src/app/app.ts` queda igual que en el ejemplo 1.

`src/app/app.html`

```html
@switch (estado()) { <!-- Error a propósito: al valor del @case le faltan paréntesis y comillas -->
  @case horneando {
    <p>Lo estamos horneando</p>
  }
  @default {
    <p>Estado desconocido</p>
  }
}
```

```salida
$ ng build
✘ [ERROR] NG5002: @switch block can only contain @case and @default blocks
    src/app/app.html:2:2:
      2 │   @case horneando {
  Error occurs in the template of component App.
```

El valor de cada `@case` va entre paréntesis y, si es texto, entre comillas: `@case ('horneando')`, como en el ejemplo 1.

#### Comprueba que funciona

1. Copia el ejemplo 1 y guarda. Debes ver: «Lo estamos horneando».
2. Copia el `app.html` del ejemplo 2. Toca «Recibido». Debes ver: «Recibimos tu pedido». Toca «Perdido». Debes ver: «Estado desconocido».
3. Quita los paréntesis del `@case` como en el ejemplo 3 y ejecuta `ng build`. Debes ver: `NG5002: @switch block can only contain @case and @default blocks`.

4. **Rompe y comprueba · 2 min:** en el ejemplo 1 escribe `@case ('Horneando')` (con mayúscula) y guarda. Debes ver: «Estado desconocido»: `'Horneando'` y `'horneando'` no son iguales y gana `@default`. No hay ningún error. Vuelve a la minúscula y aparece «Lo estamos horneando».

**Si no ves eso:** siempre sale «Estado desconocido» → el texto del `@case` no coincide letra por letra con el del signal (por ejemplo, `'Horneando'` con mayúscula). En el paso 2 la terminal muestra el mismo `NG5002` del ejemplo 3 → pusiste los botones dentro del `@switch`; van después de su llave de cierre.

### Tema 7: El error más común · Básico · 10 min

#### Explicación

Olvidar `track` en el `@for`. Desde que existe `@for`, `track` es obligatorio: sin él la página no se construye y la terminal muestra **NG5002**: «el `@for` debe tener una expresión `track`».

#### Ejemplos

```animacion
a07-sin-track
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `NG5002` | Avisa que la sintaxis del bloque está incompleta | El error aparecería en la página, no al compilar |
| `track` obligatorio | Angular lo exige en todo `@for` | Sin él no compila |
| `===` para comparar | Un solo `=` asigna | La condición no compila |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Provocar el error**

La lista de panes, sin `track`.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Misma lista; la plantilla de este ejemplo olvida track
  panes = signal(['Pan de bono', 'Almojábana', 'Mantecada']);
}
```

`src/app/app.html`

```html
<ul> <!-- Error a propósito: en @for, track es obligatorio -->
  @for (pan of panes()) {
    <li>{{ pan }}</li>
  }
</ul>
```

```salida
$ ng build
✘ [ERROR] NG5002: @for loop must have a "track" expression
    src/app/app.html:2:2:
      2 │   @for (pan of panes()) {
  Error occurs in the template of component App.
```

El mensaje dice qué falta (una expresión `track`) y señala la línea del `@for`.

**Ejemplo 2 · Arreglarlo**

Se agrega `; track pan` dentro del paréntesis.

`src/app/app.ts` queda igual que en el ejemplo 1.

`src/app/app.html`

```html
<ul>
  @for (pan of panes(); track pan) { <!-- Corregido: con track pan la plantilla compila -->
    <li>{{ pan }}</li>
  }
</ul>
```

```resultado
<ul>
  <li>Pan de bono</li>
  <li>Almojábana</li>
  <li>Mantecada</li>
</ul>
```

La página se construye otra vez y se ven los tres panes.

**Ejemplo 3 · Otro NG5002: un solo igual**

En una condición escribimos `=` en vez de `===`.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // La plantilla de este ejemplo confunde asignar con comparar
  stock = signal(0);
}
```

`src/app/app.html`

```html
@if (stock() = 0) {
  <p>Agotado</p> <!-- Error a propósito: un solo = asigna; para comparar se usa === -->
}
```

```salida
$ ng build
✘ [ERROR] NG5002: Parser Error: Unexpected token '=' at column 9 in [stock() = 0] in src/app/app.html@0:5
    src/app/app.html:1:5:
      1 │ @if (stock() = 0) {
  Error occurs in the template of component App.
```

Angular no esperaba un `=` en la condición: un `=` es asignar (guardar un valor), no comparar. Se arregla con `===`: `@if (stock() === 0)`.

#### Comprueba que funciona

1. Quita `track` como en el ejemplo 1 y ejecuta `ng build`. Debes ver: `✘ [ERROR] NG5002: @for loop must have a "track" expression`.
2. Agrega `; track pan` como en el ejemplo 2 y guarda. Debes ver: el error desaparece y la lista vuelve a mostrar los tres panes.
3. Escribe `@if (stock() = 0)` como en el ejemplo 3 y ejecuta `ng build`. Debes ver: `NG5002: Parser Error: Unexpected token '='`. Cámbialo por `===` y la página muestra «Agotado».

**Si no ves eso:** el error sigue en el paso 2 → el `track` quedó fuera del paréntesis o sin punto y coma; debe ser `@for (pan of panes(); track pan)`. `ng build` falla por otra cosa → la terminal está fuera de `mi-primera-app`, o hay otro archivo sin guardar con un error del tema anterior.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng7-track
pregunta: ¿Qué parte es obligatoria en un bloque @for y permite a Angular reutilizar lo ya dibujado?
texto: track
pista: Dice cómo reconocer cada elemento de la lista.
paso: @for exige indicar cómo identificar cada elemento.
paso: Eso se hace con track, por ejemplo track producto.id.
```

```practica
id: ng7-index
pregunta: Dentro de un @for, ¿en qué número empieza la variable $index?
respuesta: 0
tolerancia: 0
pista: Es la posición del elemento, contada como en los arreglos.
paso: $index cuenta posiciones desde el inicio.
paso: La primera vuelta es 0.
```

```practica
id: ng7-empty
pregunta: ¿Cuándo se dibuja el bloque @empty de un @for?
opciones:
- En la última vuelta del recorrido
- [x] Cuando la lista no tiene elementos
- En las posiciones pares
- Siempre, al final de la lista
pista: Sirve para avisar que no hay nada que mostrar.
paso: @empty acompaña a @for.
paso: Se dibuja solo cuando la lista está vacía.
```
