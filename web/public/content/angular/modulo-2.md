# Módulo 2: TypeScript para Angular

**Objetivo:** escribir el TypeScript de Angular: tipos e inferencia, `interface` y `type`, uniones, clases, genéricos, tipos utilitarios (`Partial`, `Pick`, `Omit`, `Record`), decoradores y `async`/`await` con `Promise<T>`.

**Vienes de:** [Módulo 1: JavaScript moderno (ES2022+)](/curso/angular/1).

**Sigues con:** [Módulo 3: Angular CLI y estructura del workspace standalone](/curso/angular/3).

**Para practicar:** en una carpeta nueva abierta en VS Code, ejecuta `npm init -y` y luego `npm install typescript`. Escribe cada ejemplo completo en `ejemplo.ts` y usa el comando que muestra su terminal: `node ejemplo.ts` lo ejecuta (Node 22.18 o más nuevo quita los tipos solo) y `npx tsc --noEmit ejemplo.ts` revisa los tipos sin ejecutar. Si `tsc` no imprime nada, no hay errores.

## Aprende construyendo

### Tema 1: Tipos básicos e inferencia · Básico · 15 min

#### Explicación

**TypeScript** es JavaScript con **tipos**: después de los dos puntos se dice qué clase de dato guarda cada variable (`string` texto, `number` número, `boolean` verdadero o falso). El revisor de tipos, `tsc`, encuentra los errores antes de ejecutar. Con **inferencia**, TypeScript deduce el tipo del valor inicial.

#### Ejemplos

```animacion
ts-tipos
```

![Captura real de la terminal: salida de `node ejemplo.ts` ejecutado en el laboratorio](./figures/m02-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Anotación de tipo (`: number`) | Declara qué clase de dato admite la variable | Un texto podría terminar donde se esperaba un número y fallar mucho después |
| Inferencia | TypeScript deduce el tipo del valor inicial sin escribirlo | Habría que anotar cada variable a mano |
| `npx tsc --noEmit` | Revisa los tipos sin generar archivos | `node` ejecuta sin revisar tipos: el error pasa desapercibido |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Tres datos con su tipo**

El nombre de la tienda, un precio y si está abierta.

`ejemplo.ts`

```ts
const tienda: string = 'Panadería La Espiga'; // La anotación «: string» le dice a TypeScript qué tipo de dato guarda la variable
const precio: number = 2500;
const abierta: boolean = true; // boolean solo admite true o false
console.log(tienda, precio, abierta);
```

```salida
$ node ejemplo.ts
Panadería La Espiga 2500 true
```

Los tipos no cambian lo que imprime el programa: sirven para revisar el código antes de ejecutarlo.

**Ejemplo 2 · El error de guardar un texto donde va un número**

Un precio de tipo `number` al que se le pone un texto.

`ejemplo.ts`

```ts
let precio: number = 2500;
precio = 'gratis';
```

```salida
$ npx tsc --noEmit ejemplo.ts
ejemplo.ts(2,1): error TS2322: Type 'string' is not assignable to type 'number'.
```

`(2,1)` es la línea 2, columna 1. El mensaje dice: el tipo `string` no se puede asignar al tipo `number`.

**Ejemplo 3 · Inferencia: el tipo sale del valor**

El mismo código, sin escribir `: number`.

`ejemplo.ts`

```ts
let precio = 2500;
precio = 'gratis';
```

```salida
$ npx tsc --noEmit ejemplo.ts
ejemplo.ts(2,1): error TS2322: Type 'string' is not assignable to type 'number'.
```

Sale el mismo error: TypeScript dedujo `number` del 2500. Por eso en Angular casi no escribirás el tipo cuando hay un valor inicial.

#### Comprueba que funciona

1. Guarda el ejemplo 1 en `ejemplo.ts` y ejecuta `node ejemplo.ts`. Debes ver: `Panadería La Espiga 2500 true`.
2. Guarda el ejemplo 2 y ejecuta `npx tsc --noEmit ejemplo.ts`. Debes ver: `error TS2322: Type 'string' is not assignable to type 'number'.`
3. Guarda el ejemplo 3 (sin `: number`) y repite `npx tsc --noEmit ejemplo.ts`. Debes ver: el mismo `TS2322`: la inferencia dedujo `number`.

4. **Rompe y comprueba · 2 min:** en el ejemplo 1 cambia `true` por `'sí'` (deja `: boolean`) y ejecuta `npx tsc --noEmit ejemplo.ts`. Debes ver: `error TS2322: Type 'string' is not assignable to type 'boolean'.` Vuelve a `true` y `tsc` no imprime nada.

**Si no ves eso:** `node ejemplo.ts` dice que no conoce la extensión `.ts` → tu Node es anterior a 22.18; actualízalo con la LTS de nodejs.org. `npx` responde que ese no es el `tsc` que buscas → TypeScript no está instalado en esta carpeta; ejecuta `npm install typescript` en ella.

### Tema 2: interface y type · Básico · 15 min

#### Explicación

Una **interface** describe la **forma** de un objeto: qué datos tiene y de qué tipo. Un **alias de tipo** (`type`) hace lo mismo y, además, puede nombrar uniones (tema 3). Con `?` un dato es opcional. Los modelos de datos de una aplicación Angular se escriben así.

#### Ejemplos

```animacion
ts-interface
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `interface` | Describe la forma exacta de un objeto | Cualquier objeto pasaría aunque le falten o le sobren datos |
| Propiedades obligatorias | Cada propiedad listada debe venir | Un producto sin precio llega a la plantilla y muestra `undefined` |
| `type` | Otra forma de nombrar una forma; además sirve para uniones | Sin él no hay manera de nombrar tipos como `'pendiente' \| 'listo'` |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Una interface para un producto**

La forma de un producto de la panadería, y un pan que la cumple.

`ejemplo.ts`

```ts
interface Producto { // interface describe la forma de un objeto: qué propiedades tiene y de qué tipo
  nombre: string;
  precio: number;
}

const pan: Producto = { nombre: 'Pan de bono', precio: 2500 }; // TypeScript comprueba que el objeto cumpla exactamente esa forma
console.log(pan.nombre, pan.precio);
```

```salida
$ node ejemplo.ts
Pan de bono 2500
```

`pan: Producto` dice que `pan` debe tener esa forma. VS Code ya sabe que `pan.` tiene `nombre` y `precio`.

**Ejemplo 2 · El error de que falte un dato**

El mismo pan, sin precio.

`ejemplo.ts`

```ts
interface Producto {
  nombre: string;
  precio: number;
}

const pan: Producto = { nombre: 'Pan de bono' }; // Falta precio: TypeScript marca el error antes de ejecutar
```

```salida
$ npx tsc --noEmit ejemplo.ts
ejemplo.ts(6,7): error TS2741: Property 'precio' is missing in type '{ nombre: string; }' but required in type 'Producto'.
```

«Property 'precio' is missing» quiere decir que falta el dato `precio`, que la interface pide.

**Ejemplo 3 · La misma forma con type**

El ejemplo 1 escrito con `type` en vez de `interface`.

`ejemplo.ts`

```ts
type Producto = { // type también describe la forma de un objeto; para esto funciona igual que interface
  nombre: string;
  precio: number;
};

const pan: Producto = { nombre: 'Pan de bono', precio: 2500 };
console.log(pan.nombre, pan.precio);
```

```salida
$ node ejemplo.ts
Pan de bono 2500
```

Funciona igual. Fíjate en el `=` después del nombre: `type` le pone nombre a un tipo. En Angular verás los dos.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `node ejemplo.ts`. Debes ver: `Pan de bono 2500`.
2. Guarda el ejemplo 2 (sin precio) y ejecuta `npx tsc --noEmit ejemplo.ts`. Debes ver: `error TS2741: Property 'precio' is missing`.
3. Guarda el ejemplo 3, el de `type`, y ejecuta `node ejemplo.ts`. Debes ver: otra vez `Pan de bono 2500`.

4. **Rompe y comprueba · 2 min:** en el ejemplo 1 agrega `peso: 1` al objeto: `{ nombre: 'Pan de bono', precio: 2500, peso: 1 }`, y ejecuta `npx tsc --noEmit ejemplo.ts`. Debes ver: `error TS2353: Object literal may only specify known properties, and 'peso' does not exist in type 'Producto'.` También sobra lo que no está en la interfaz. Quita `peso` y `tsc` queda en silencio.

**Si no ves eso:** en el paso 2 `tsc` no imprime nada → la variable no tiene el tipo; revisa que diga `const pan: Producto`. En el paso 3 sale un error de sintaxis → falta el `=` en `type Producto = {`; `interface` no lo lleva, `type` sí.

### Tema 3: Tipos unión y tipos literales · Básico · 15 min

#### Explicación

Un **tipo unión** acepta uno de varios tipos; `|` se lee «o». Un **tipo literal** es un valor exacto usado como tipo, como `'pendiente'`. Juntos limitan un dato a una lista cerrada de opciones, y TypeScript avisa si escribes una que no existe.

#### Ejemplos

```animacion
ts-union
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Unión (`\|`) | Permite varios tipos posibles para un mismo valor | Habría que usar `any` y se perdería toda la revisión |
| Tipo literal (`'listo'`) | Restringe a textos exactos | Un error de escritura como `'orneando'` pasaría sin aviso |
| Revisar `null` antes de usar | Separa el caso «sin valor» del caso normal | Leer algo de `null` detiene la app con `TypeError` |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un estado con tres opciones**

El estado de un pedido: pendiente, horneando o listo.

`ejemplo.ts`

```ts
type Estado = 'pendiente' | 'horneando' | 'listo'; // Unión de literales: solo se permiten estos tres textos exactos

let estado: Estado = 'pendiente';
estado = 'horneando'; // Cambiar a otro de los valores permitidos es válido
console.log(estado);
```

```salida
$ node ejemplo.ts
horneando
```

`estado` solo puede guardar uno de esos tres textos exactos.

**Ejemplo 2 · El error de escribir mal una opción**

El mismo código con «horneando» sin la h.

`ejemplo.ts`

```ts
type Estado = 'pendiente' | 'horneando' | 'listo';

let estado: Estado = 'pendiente';
estado = 'orneando'; // Error de escritura a propósito: 'orneando' no está en la lista y no compila
```

```salida
$ npx tsc --noEmit ejemplo.ts
ejemplo.ts(4,1): error TS2820: Type '"orneando"' is not assignable to type 'Estado'. Did you mean '"horneando"'?
```

`tsc` hasta sugiere la opción correcta. Sin el tipo, ese error pasaría sin aviso y el pedido quedaría en un estado que no existe.

**Ejemplo 3 · Un dato que puede ser null**

Un saludo para un cliente que puede no tener nombre.

`ejemplo.ts`

```ts
const saludar = (cliente: string | null): string => { // string | null: el parámetro puede traer un texto o nada
  if (cliente === null) { // Hay que revisar null antes de usarlo; TypeScript lo exige con strict activo
    return 'Hola, invitado';
  }
  return `Hola, ${cliente}`;
};

console.log(saludar(null));
console.log(saludar('Ana'));
```

```salida
$ node ejemplo.ts
Hola, invitado
Hola, Ana
```

`string | null` acepta un texto o `null`. Después del `if`, TypeScript sabe que `cliente` ya es un texto.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `node ejemplo.ts`. Debes ver: `horneando`.
2. Guarda el ejemplo 2 y ejecuta `npx tsc --noEmit ejemplo.ts`. Debes ver: `error TS2820` terminado en `Did you mean '"horneando"'?`.
3. Guarda el ejemplo 3 y ejecuta `node ejemplo.ts`. Debes ver: `Hola, invitado` y debajo `Hola, Ana`.

4. **Rompe y comprueba · 2 min:** en el ejemplo 3 cambia la última llamada por `saludar(undefined)` y ejecuta `npx tsc --noEmit ejemplo.ts`. Debes ver: `error TS2345: Argument of type 'undefined' is not assignable to parameter of type 'string | null'.` La unión solo admite texto o `null`. Vuelve a `saludar('Ana')` y no hay errores.

**Si no ves eso:** en el paso 2 `tsc` no da error → ejecutaste `node` en vez de `npx tsc --noEmit`; `node` borra los tipos sin revisarlos. Lo mismo vale para todo el capítulo: los errores de tipo solo los muestra `tsc`.

### Tema 4: Clases · Básico · 20 min

#### Explicación

Una **clase** es un molde que junta **propiedades** (datos) y **métodos** (funciones). `new` crea un **objeto** con ese molde y `this` se refiere a ese objeto. Los componentes y servicios de Angular son clases. `private` impide tocar un dato desde afuera de la clase y `readonly` impide cambiarlo.

#### Ejemplos

```animacion
ts-clases
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `class` | Agrupa datos y las acciones que los cambian | Los datos quedan sueltos y cualquiera los modifica sin reglas |
| `private` | Esconde los datos internos fuera de la clase | Otro código puede romper la lista sin pasar por `agregar` |
| Tipos en los parámetros (`producto: string`) | Solo deja entrar el tipo de dato correcto | Un número podría colarse en una lista de nombres |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un carrito con una lista y un método**

Una clase `Carrito` que guarda productos y sabe agregar uno.

`ejemplo.ts`

```ts
class Carrito { // Una clase agrupa datos (items) y acciones (agregar)
  items: string[] = [];

  agregar(producto: string) {
    this.items.push(producto); // this apunta al carrito concreto que llamó al método
  }
}

const carrito = new Carrito(); // new crea un carrito a partir de la clase
carrito.agregar('Pan de bono');
carrito.agregar('Almojábana');
console.log(carrito.items);
```

```salida
$ node ejemplo.ts
[ 'Pan de bono', 'Almojábana' ]
```

`this.items` es la lista de ese carrito. Cada `new Carrito()` crea un carrito con su propia lista.

**Ejemplo 2 · El error de tocar un dato private**

La lista ahora es `private`, y desde afuera se intenta agregar directo a ella.

`ejemplo.ts`

```ts
class Carrito {
  private items: string[] = []; // private: solo los métodos de la clase pueden tocar items

  agregar(producto: string) {
    this.items.push(producto);
  }
}

const carrito = new Carrito();
carrito.items.push('Mantecada'); // Error a propósito: desde afuera no se puede acceder a items
```

```salida
$ npx tsc --noEmit ejemplo.ts
ejemplo.ts(10,9): error TS2341: Property 'items' is private and only accessible within class 'Carrito'.
```

«is private and only accessible within class 'Carrito'»: solo el código dentro de la clase puede usar `items`.

**Ejemplo 3 · Leer un dato private con un método**

El arreglo: la clase ofrece el método `cantidad()` y desde afuera solo se usan sus métodos.

`ejemplo.ts`

```ts
class Carrito {
  private items: string[] = [];

  agregar(producto: string) {
    this.items.push(producto);
  }

  cantidad(): number { // Método público que muestra cuántos hay sin exponer la lista privada
    return this.items.length;
  }
}

const carrito = new Carrito();
carrito.agregar('Pan de bono');
carrito.agregar('Mantecada');
console.log(carrito.cantidad());
```

```salida
$ npx tsc --noEmit ejemplo.ts
$ node ejemplo.ts
2
```

`tsc` no imprime nada: no hay errores. Así protegen los servicios de Angular sus datos: se cambian solo con sus métodos.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `node ejemplo.ts`. Debes ver: `[ 'Pan de bono', 'Almojábana' ]`.
2. Guarda el ejemplo 2 y ejecuta `npx tsc --noEmit ejemplo.ts`. Debes ver: `error TS2341: Property 'items' is private and only accessible within class 'Carrito'.`
3. Guarda el ejemplo 3 y ejecuta los dos comandos. Debes ver: `tsc` sin nada y `node` con `2`.

4. **Rompe y comprueba · 2 min:** en el ejemplo 1 cambia `carrito.agregar('Almojábana')` por `carrito.agregar(2500)` y ejecuta `npx tsc --noEmit ejemplo.ts`. Debes ver: `error TS2345: Argument of type 'number' is not assignable to parameter of type 'string'.` Vuelve al texto y `tsc` no imprime nada.

**Si no ves eso:** sale `items is not defined` → escribiste `items.push` sin `this.`; dentro de la clase sus datos se leen con `this`. En el paso 3 `tsc` sigue con `TS2341` → todavía tienes una línea `carrito.items…` afuera de la clase; bórrala y usa `cantidad()`.

### Tema 5: Genéricos · Intermedio · 20 min

#### Explicación

Un **genérico** es un tipo que se escoge al usar la función o la clase, escrito entre `< >`, por costumbre `T`. Así una misma función sirve para números, textos o productos sin perder el tipo. Angular lo usa en `signal<T>`, `input<T>` y `httpResource<T>`.

#### Ejemplos

```animacion
ts-genericos
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `<T>` | Es un tipo que se decide al usar la función o la clase | Habría que escribir una versión por cada tipo o usar `any` |
| `new Caja<string>()` | Fija el tipo de lo que entra en esa caja | La caja aceptaría mezclas de números y textos |
| Retorno `T` | Devuelve el mismo tipo que entró | El resultado llegaría como `any` y TypeScript no avisaría de errores |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Una función genérica**

Una función que devuelve el primer elemento de cualquier lista.

`ejemplo.ts`

```ts
const primero = <T>(lista: T[]): T => lista[0]; // Genérico <T>: la función sirve para cualquier tipo y devuelve el mismo tipo que recibe

console.log(primero([2500, 2200, 3000])); // Aquí T es number…
console.log(primero(['Pan de bono', 'Almojábana'])); // …y aquí T es string
```

```salida
$ node ejemplo.ts
2500
Pan de bono
```

En la primera llamada `T` es `number`; en la segunda, `string`. TypeScript lo deduce de la lista.

**Ejemplo 2 · TypeScript recuerda el tipo**

El primero de una lista de textos, guardado en una variable de número.

`ejemplo.ts`

```ts
const primero = <T>(lista: T[]): T => lista[0];

const precio: number = primero(['Pan de bono', 'Almojábana']); // Error a propósito: T se deduce como string y no se puede guardar en un number
```

```salida
$ npx tsc --noEmit ejemplo.ts
ejemplo.ts(3,7): error TS2322: Type 'string' is not assignable to type 'number'.
```

Con la lista de textos, `T` es `string`, así que `primero` devuelve un texto y no cabe en un `number`.

**Ejemplo 3 · Una clase genérica**

Una caja que guarda cosas de un solo tipo, elegido al crearla.

`ejemplo.ts`

```ts
class Caja<T> { // Clase genérica: la caja guarda elementos de un tipo que se elige al crearla
  private items: T[] = [];

  agregar(item: T) {
    this.items.push(item);
  }

  cantidad(): number {
    return this.items.length;
  }
}

const caja = new Caja<string>(); // <string>: esta caja solo acepta textos
caja.agregar('Pan de bono');
caja.agregar('Mantecada');
console.log(caja.cantidad());
```

```salida
$ node ejemplo.ts
2
```

`new Caja<string>()` fija `T` en `string`: esta caja solo acepta textos. `signal<number>(0)` de Angular funciona igual.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `node ejemplo.ts`. Debes ver: `2500` y debajo `Pan de bono`.
2. Guarda el ejemplo 2 y ejecuta `npx tsc --noEmit ejemplo.ts`. Debes ver: `error TS2322: Type 'string' is not assignable to type 'number'.`: `T` quedó en `string`.
3. Guarda el ejemplo 3 y ejecuta `node ejemplo.ts`. Debes ver: `2`.

4. **Rompe y comprueba · 2 min:** en el ejemplo 3 agrega `caja.agregar(3000);` debajo de las otras dos llamadas y ejecuta `npx tsc --noEmit ejemplo.ts`. Debes ver: `error TS2345: Argument of type 'number' is not assignable to parameter of type 'string'.` La caja se creó para textos. Borra esa línea y `tsc` queda en silencio.

**Si no ves eso:** sale un error de sintaxis en la línea de `primero` → falta `<T>` antes de los paréntesis o quedó en otro lugar: `<T>(lista: T[]): T =>`. En el paso 3 `T` no existe → la clase debe declararlo junto al nombre: `class Caja<T>`.

### Tema 6: Tipos utilitarios: Partial, Pick, Omit y Record · Intermedio · 20 min

#### Explicación

Los **tipos utilitarios** crean tipos nuevos a partir de otros: `Partial<T>` vuelve todo opcional, `Pick<T, K>` toma algunos datos, `Omit<T, K>` quita algunos y `Record<K, V>` describe un objeto de claves y valores. Evitan escribir la misma interface varias veces.

#### Ejemplos

```animacion
ts-utilitarios
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `Partial<T>` | Vuelve opcionales todas las propiedades | Para cambiar un precio habría que enviar el producto completo |
| `Omit<T, 'id'>` | Quita una propiedad del tipo | Un producto nuevo tendría que inventar un `id` que todavía no existe |
| `Record<K, V>` | Exige un valor por cada clave del tipo | Se podría olvidar una clave sin que nadie avise |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Partial: cambiar solo lo que cambió**

Una función que actualiza un producto con los datos que le lleguen.

`ejemplo.ts`

```ts
interface Producto {
  id: number;
  nombre: string;
  precio: number;
}

const actualizar = (p: Producto, cambios: Partial<Producto>): Producto => ({ ...p, ...cambios }); // Partial<Producto> vuelve opcionales todas las propiedades: basta con enviar lo que cambia

const pan: Producto = { id: 1, nombre: 'Pan de bono', precio: 2500 };
console.log(actualizar(pan, { precio: 2700 })); // Solo cambia el precio; id y nombre se conservan
```

```salida
$ node ejemplo.ts
{ id: 1, nombre: 'Pan de bono', precio: 2700 }
```

`Partial<Producto>` acepta cualquier dato del producto, o ninguno. El spread (capítulo 1) copia el pan y pone encima los cambios.

**Ejemplo 2 · Omit: un producto nuevo sin id**

Un producto que todavía no se ha guardado, así que no tiene id.

`ejemplo.ts`

```ts
interface Producto {
  id: number;
  nombre: string;
  precio: number;
}

const nuevo: Omit<Producto, 'id'> = { nombre: 'Mantecada', precio: 3000 }; // Omit quita id: así se describe un producto que aún no tiene id asignado por el servidor
console.log(nuevo);
```

```salida
$ node ejemplo.ts
{ nombre: 'Mantecada', precio: 3000 }
```

`Omit<Producto, 'id'>` es la misma forma sin `id`. `Pick<Producto, 'nombre'>` haría lo contrario: solo `nombre`.

**Ejemplo 3 · Record: que no falte ninguna clave**

Las unidades que quedan de cada pan, con una clave olvidada.

`ejemplo.ts`

```ts
type Pan = 'pandebono' | 'almojabana' | 'mantecada';

const stock: Record<Pan, number> = { pandebono: 10, almojabana: 4 }; // Record exige una entrada por cada clave del tipo Pan: falta mantecada y no compila
```

```salida
$ npx tsc --noEmit ejemplo.ts
ejemplo.ts(3,7): error TS2741: Property 'mantecada' is missing in type '{ pandebono: number; almojabana: number; }' but required in type 'Record<Pan, number>'.
```

`Record<Pan, number>` pide un número para cada uno de los tres panes. Al agregar `mantecada: 6` el error desaparece.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `node ejemplo.ts`. Debes ver: `{ id: 1, nombre: 'Pan de bono', precio: 2700 }`.
2. Guarda el ejemplo 2 y ejecuta `node ejemplo.ts`. Debes ver: `{ nombre: 'Mantecada', precio: 3000 }`.
3. Guarda el ejemplo 3 y ejecuta `npx tsc --noEmit ejemplo.ts`. Debes ver: `error TS2741: Property 'mantecada' is missing`. Agrega `mantecada: 6`, guarda y repite: `tsc` no debe imprimir nada.

4. **Rompe y comprueba · 2 min:** en el ejemplo 2 agrega `id: 4` al objeto `nuevo` y ejecuta `npx tsc --noEmit ejemplo.ts`. Debes ver: `error TS2353: Object literal may only specify known properties, and 'id' does not exist in type 'Omit<Producto, "id">'.` Quita `id: 4` y no hay errores.

**Si no ves eso:** en el paso 1 el precio sigue en 2500 → el orden del spread está al revés; los cambios van al final: `{ ...p, ...cambios }`. En el paso 3 el error persiste → la clave está mal escrita (por ejemplo `Mantecada` con mayúscula); debe ser igual a la del tipo `Pan`.

### Tema 7: Decoradores · Intermedio · 15 min

#### Explicación

Un **decorador** es una función que se escribe con `@` encima de una clase (o de un método o una propiedad) y le agrega comportamiento. Angular usa `@Component` para decir que una clase es un componente. En el día a día no se escriben decoradores propios: se usan los de Angular.

#### Ejemplos

```animacion
ts-decoradores
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `@` antes de la clase | Aplica una función a la clase en el momento de definirla | No habría forma de agregar información a una clase sin modificarla |
| Fábrica de decoradores | Recibe configuración y devuelve el decorador | `@Component({ selector: … })` no podría recibir su configuración |
| `--target es2022` | Compila los decoradores estándar de TypeScript | Con otras opciones el compilador espera otra forma de decorador |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un decorador que avisa**

Una función `registrar` puesta encima de una clase con `@`.

`ejemplo.ts`

```ts
function registrar(clase: Function, contexto: ClassDecoratorContext) { // Un decorador de clase es una función que recibe la clase y su contexto
  console.log(`Registrada: ${String(contexto.name)}`);
}

@registrar // @registrar aplica la función a la clase al definirla
class Carrito {}
```

```salida
$ npx tsc --target es2022 ejemplo.ts
$ node ejemplo.js
Registrada: Carrito
```

Node no ejecuta decoradores directo, así que primero `tsc` convierte el archivo a `ejemplo.js`. El decorador corre al cargar la clase, sin crear ningún carrito.

**Ejemplo 2 · Un decorador con configuración, como @Component**

Un decorador que recibe un objeto con el selector, igual que `@Component({ selector: … })`.

`ejemplo.ts`

```ts
function componente(config: { selector: string }) { // Fábrica de decoradores: recibe configuración y devuelve el decorador
  return (clase: Function, contexto: ClassDecoratorContext) => {
    console.log(`${String(contexto.name)} se dibuja en <${config.selector}>`);
  };
}

@componente({ selector: 'app-saludo' }) // Así funciona por dentro @Component({ selector: … }) de Angular
class Saludo {}
```

```salida
$ npx tsc --target es2022 ejemplo.ts
$ node ejemplo.js
Saludo se dibuja en <app-saludo>
```

`componente(...)` recibe la configuración y devuelve el decorador. Angular lee así el objeto de `@Component` para saber dónde dibujar cada clase.

#### Comprueba que funciona

1. Guarda el ejemplo 1, ejecuta `npx tsc --target es2022 ejemplo.ts` y luego `node ejemplo.js`. Debes ver: `Registrada: Carrito`.
2. Haz lo mismo con el ejemplo 2. Debes ver: `Saludo se dibuja en <app-saludo>`.

3. **Rompe y comprueba · 2 min:** compila el ejemplo 1 con `npx tsc --target es2022 --experimentalDecorators ejemplo.ts`. Debes ver: `error TS1238: Unable to resolve signature of class decorator when called as an expression.` y `The runtime will invoke the decorator with 1 arguments, but the decorator expects 2.` Esa opción usa los decoradores antiguos, que reciben un solo argumento; los proyectos de Angular la tienen activa en `tsconfig.json`, por eso Angular trae sus propios decoradores listos. Compila otra vez sin la opción y funciona.

**Si no ves eso:** ejecutaste `node ejemplo.ts` y sale un error de sintaxis en el `@` → Node no ejecuta decoradores; primero `tsc` y después `node ejemplo.js` (con `.js`). Sale la salida del ejemplo 1 en el paso 2 → no volviste a correr `tsc`, así que `ejemplo.js` es el viejo.

### Tema 8: async/await con tipos: Promise<T> · Intermedio · 15 min

#### Explicación

Una función `async` siempre devuelve una **promesa**; en TypeScript se escribe `Promise<T>`, donde `T` es el tipo del dato que llegará. `Promise<void>` significa que no trae dato, solo avisa cuando termina. Con el tipo, `await` entrega un valor que VS Code ya conoce.

#### Ejemplos

```animacion
ts-async
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `Promise<T>` | Dice qué entregará la promesa cuando se cumpla | TypeScript no sabría qué forma tienen los datos que llegan |
| `async` en la función | Hace que la función devuelva siempre una promesa | No se podría usar `await` dentro |
| `await` | Espera la promesa y entrega el valor del tipo `T` | Se trabaja con la promesa en vez de con la lista |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Una función async con su tipo**

Una función que promete una lista de productos.

`ejemplo.ts`

```ts
interface Producto {
  nombre: string;
  precio: number;
}

const pedirProductos = async (): Promise<Producto[]> => { // Promise<Producto[]>: cuando la promesa se cumple, entrega una lista de productos
  return [
    { nombre: 'Pan de bono', precio: 2500 },
    { nombre: 'Almojábana', precio: 2200 },
  ];
};

const mostrar = async () => {
  const lista = await pedirProductos(); // await espera la lista; TypeScript ya sabe que es Producto[]
  console.log(lista.length, lista[0].nombre);
};

mostrar();
```

```salida
$ node ejemplo.ts
2 Pan de bono
```

`Promise<Producto[]>` dice qué llegará. Después del `await`, `lista` es un `Producto[]`.

**Ejemplo 2 · El error de escribir mal un dato que llega**

La misma función, con `nombre` mal escrito al mostrarlo.

`ejemplo.ts`

```ts
interface Producto {
  nombre: string;
  precio: number;
}

const pedirProductos = async (): Promise<Producto[]> => {
  return [
    { nombre: 'Pan de bono', precio: 2500 },
    { nombre: 'Almojábana', precio: 2200 },
  ];
};

const mostrar = async () => {
  const lista = await pedirProductos();
  console.log(lista.length, lista[0].nombr); // Error a propósito: 'nombr' no existe en Producto y TypeScript lo avisa al compilar
};

mostrar();
```

```salida
$ npx tsc --noEmit ejemplo.ts
ejemplo.ts(15,38): error TS2551: Property 'nombr' does not exist on type 'Producto'. Did you mean 'nombre'?
```

Como el tipo de lo que llega se conoce, `tsc` encuentra el error antes de ejecutar y hasta sugiere `nombre`.

**Ejemplo 3 · Promise<void>: una espera sin dato**

Una espera de un segundo que no devuelve nada.

`ejemplo.ts`

```ts
// Promise<void>: la promesa avisa cuándo terminó, pero no entrega ningún valor
const esperar = (ms: number): Promise<void> =>
  new Promise(resolver => setTimeout(resolver, ms));

const hornear = async () => {
  console.log('Horneando…');
  // await detiene la función 1 segundo sin bloquear el resto del programa
  await esperar(1000);
  console.log('¡Listo!');
};

hornear();
```

```salida
$ node ejemplo.ts
Horneando…
¡Listo!
```

`Promise<void>` solo avisa que terminó. El segundo mensaje sale un segundo después del primero.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `node ejemplo.ts`. Debes ver: `2 Pan de bono`.
2. Guarda el ejemplo 2 y ejecuta `npx tsc --noEmit ejemplo.ts`. Debes ver: `error TS2551: Property 'nombr' does not exist on type 'Producto'. Did you mean 'nombre'?`
3. Guarda el ejemplo 3 y ejecuta `node ejemplo.ts`. Debes ver: `Horneando…` y, un segundo después, `¡Listo!`.

4. **Rompe y comprueba · 2 min:** en el ejemplo 1 quita el `await` de `const lista = await pedirProductos();` y ejecuta `npx tsc --noEmit ejemplo.ts`. Debes ver: `error TS2339: Property 'length' does not exist on type 'Promise<Producto[]>'.` Sin `await`, `lista` es la promesa, no la lista. Vuelve a poner `await` y no hay errores.

**Si no ves eso:** en el paso 1 sale `Cannot read properties of undefined (reading 'nombre')` → falta el `await` antes de `pedirProductos()`. En el paso 3 los dos mensajes salen a la vez → falta el `await` antes de `esperar(1000)`.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng2-partial
pregunta: Si interface P tiene 3 campos obligatorios, ¿cuántos campos quedan OBLIGATORIOS en Partial<P>?
respuesta: 0
tolerancia: 0
pista: Partial vuelve opcionales todos los campos.
paso: Partial<T> marca cada propiedad con ? (opcional).
paso: Si todas son opcionales, los obligatorios son 0.
```

```practica
id: ng2-async-tipo
pregunta: ¿Qué tipo tiene una función async que no devuelve ningún dato, solo avisa cuando termina?
texto: Promise<void>
pista: Toda función async devuelve una promesa; "sin dato" se escribe con void.
paso: Una función async siempre devuelve una promesa, Promise<T>.
paso: Si no trae dato, T es void, así que el tipo es Promise<void>.
```

```practica
id: ng2-literal
pregunta: ¿Qué construcción limita un dato a una lista cerrada de valores exactos como 'pendiente' | 'pagado'?
opciones:
- Un genérico
- [x] Un tipo unión de tipos literales
- Una clase
- Un decorador
pista: Combina el operador | con valores usados como tipo.
paso: Un tipo literal es un valor exacto usado como tipo, como 'pendiente'.
paso: Unidos con | forman una unión que solo acepta esos valores.
```
