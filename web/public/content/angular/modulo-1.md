# Módulo 1: JavaScript moderno (ES2022+)

**Objetivo:** escribir el JavaScript que usa Angular todos los días: `let` y `const`, template literals, funciones flecha, métodos de arreglos, destructuring, spread y rest, `?.` y `??`, módulos ESM y `async`/`await`.

**Vienes de:** [Módulo 0: Preparar el entorno: Node.js, Angular CLI y VS Code](/curso/angular/0).

**Sigues con:** [Módulo 2: TypeScript para Angular](/curso/angular/2).

**Para practicar:** crea una carpeta `js` en tu escritorio y ábrela en VS Code (File → Open Folder). Cada ejemplo trae el archivo completo: créalo con ese nombre (casi siempre `ejemplo.js`), pega el código, guarda y, en la terminal de VS Code, escribe el comando que empieza con `$` (sin el `$`). Debes ver lo mismo.

## Aprende construyendo

### Tema 1: Variables: let y const · Básico · 10 min

#### Explicación

Una **variable** es un nombre que guarda un valor. `const` (constante) guarda un valor que no se vuelve a asignar; `let` guarda uno que sí puede cambiar. `console.log()` muestra en la terminal lo que le pongas entre los paréntesis.

#### Ejemplos

```animacion
js-let-const
```

![Captura real de la terminal: salida de `node ejemplo.js` ejecutado en el laboratorio](./figures/m01-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `const` | Declara un nombre cuyo valor no se vuelve a asignar | Sin él, cualquier línea podría cambiar por error un valor que debía quedarse fijo |
| `let` | Declara un valor que sí va a cambiar, como una cantidad | Con `const` en su lugar, la reasignación lanza `TypeError: Assignment to constant variable.` |
| `node ejemplo.js` | Ejecuta el archivo fuera del navegador para ver el resultado en la terminal | Sin ejecutarlo no sabes si el código hace lo que crees |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Guardar un texto con const**

El nombre de la tienda, guardado y mostrado en la terminal.

`ejemplo.js`

```js
const tienda = 'Panadería La Espiga';
console.log(tienda);
```

```salida
$ node ejemplo.js
Panadería La Espiga
```

Los textos van entre comillas simples. `node ejemplo.js` ejecuta el archivo de arriba abajo.

**Ejemplo 2 · Un número que cambia con let**

Una cantidad que empieza en 2 y sube a 3.

`ejemplo.js`

```js
const producto = 'Pan de bono'; // const: el nombre del producto no va a cambiar
let cantidad = 2; // let: la cantidad sí cambia, por eso se declara con let
cantidad = cantidad + 1; // Reasignar está permitido porque cantidad es let
console.log(producto, cantidad);
```

```salida
$ node ejemplo.js
Pan de bono 3
```

`cantidad = cantidad + 1` toma el valor que había (2) y guarda 3. Con una coma, `console.log` muestra los dos valores separados por un espacio.

**Ejemplo 3 · El error de cambiar un const**

Un precio guardado con `const` al que se le intenta poner otro valor.

`ejemplo.js`

```js
const precio = 2500; // const fija el valor; la línea siguiente falla a propósito porque una constante no se puede reasignar
precio = 2700;
console.log(precio);
```

```salida
$ node ejemplo.js
/curso/ejemplo.js:2
precio = 2700;
       ^

TypeError: Assignment to constant variable.
    at Object.<anonymous> (/curso/ejemplo.js:2:8)

Node.js v22.23.5
```

`Assignment to constant variable` significa «asignación a una constante». Node señala la línea 2 y se detiene. Si el valor tiene que cambiar, se declara con `let`.

#### Comprueba que funciona

1. Guarda el `ejemplo.js` del ejemplo 2 y ejecuta `node ejemplo.js`. Debes ver: `Pan de bono 3`: el `let` empezó en 2 y subió a 3.
2. Pega el código del ejemplo 3, guarda y ejecuta otra vez. Debes ver: `TypeError: Assignment to constant variable.` y la línea 2 señalada.

3. **Rompe y comprueba · 2 min:** en el ejemplo 2 cambia `let cantidad = 2;` por `const cantidad = 2;`, guarda y ejecuta. Debes ver: `TypeError: Assignment to constant variable.` con la línea 3 (`cantidad = cantidad + 1;`) señalada. Vuelve a `let` y sale otra vez `Pan de bono 3`.

**Si no ves eso:** Node dice que no encuentra `ejemplo.js` → la terminal está en otra carpeta; entra con `cd` a la carpeta `js` del escritorio. Sale el resultado del ejemplo anterior → no guardaste; presiona Ctrl + S (Cmd + S en Mac) y ejecuta de nuevo.

### Tema 2: Template literals · Básico · 10 min

#### Explicación

Un **template literal** es un texto escrito entre comillas invertidas (`` ` ``). Dentro, `${ }` inserta el valor de una variable o el resultado de una cuenta. Angular hace algo parecido en el HTML con `{{ }}`.

#### Ejemplos

```animacion
js-template-literals
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Comillas invertidas (`` ` ``) | Son las únicas que permiten insertar valores dentro del texto | Con comillas simples, el `${…}` se imprime tal cual |
| `${ }` | Marca dónde va un valor o una cuenta dentro del texto | Habría que unir pedazos con `+`, más largo y fácil de equivocar |
| Expresión dentro de `${ }` | Calcula en el mismo lugar donde se muestra el resultado | El total tendría que calcularse en otra variable aparte |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un saludo con un dato adentro**

Un saludo que pone el nombre del cliente dentro del texto.

`ejemplo.js`

```js
const cliente = 'Ana';
console.log(`Hola, ${cliente}`);
```

```salida
$ node ejemplo.js
Hola, Ana
```

`${cliente}` se reemplaza por el valor de la variable.

**Ejemplo 2 · Una cuenta dentro del texto**

Una línea de factura que multiplica cantidad por precio.

`ejemplo.js`

```js
const producto = 'Pan de bono';
const cantidad = 3;
const precio = 2500;
console.log(`${cantidad} x ${producto} = ${cantidad * precio}`); // Plantilla con comillas invertidas: ${…} inserta valores y hasta cuentas dentro del texto
```

```salida
$ node ejemplo.js
3 x Pan de bono = 7500
```

Dentro de `${ }` cabe una cuenta: `cantidad * precio` se calcula antes de armar el texto.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `node ejemplo.js`. Debes ver: `Hola, Ana`.
2. Guarda el ejemplo 2 y ejecuta. Debes ver: `3 x Pan de bono = 7500`: la cuenta se hizo dentro del texto.

3. **Rompe y comprueba · 2 min:** en el ejemplo 2 cambia las comillas invertidas por comillas simples (`'`), guarda y ejecuta. Debes ver: `${cantidad} x ${producto} = ${cantidad * precio}`, letra por letra, sin reemplazar nada. Vuelve a las comillas invertidas y sale otra vez `3 x Pan de bono = 7500`.

**Si no ves eso:** sale literalmente `Hola, ${cliente}` → usaste comillas simples (`'`) en vez de comillas invertidas (`` ` ``); cámbialas. Sale `SyntaxError` → abriste el texto con una comilla y lo cerraste con otra; usa la invertida al principio y al final.

### Tema 3: Funciones flecha (arrow functions) · Básico · 15 min

#### Explicación

Una **función** guarda unos pasos con nombre para usarlos muchas veces; recibe **parámetros** (los datos que le pasas) y devuelve un resultado. La **función flecha** es la forma corta: `(parámetros) => resultado`. En Angular aparece en casi todos los archivos.

#### Ejemplos

```animacion
js-arrow
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `=>` | Define una función corta sin escribir `function` | Sin la flecha junta (`= >` o `->`), Node marca `SyntaxError` |
| Retorno implícito | Si el cuerpo es una sola expresión, se devuelve sin `return` | Con llaves `{ }` y sin `return`, la función devuelve `undefined` |
| Paréntesis en los parámetros | Son obligatorios con varios parámetros o con valor por defecto | Sin ellos, Node no entiende dónde terminan los parámetros |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Una función flecha de una línea**

Una función que le suma el IVA (19 %) a un precio.

`ejemplo.js`

```js
const conIva = precio => precio * 1.19; // Función flecha: recibe precio y devuelve precio × 1,19 (IVA del 19 %) sin escribir return
console.log(conIva(2500)); // La misma función sirve para cualquier precio
console.log(conIva(3000));
```

```salida
$ node ejemplo.js
2975
3570
```

`precio` es el parámetro: la primera vez vale 2500 y la segunda 3000. Con un solo parámetro, los paréntesis son opcionales.

**Ejemplo 2 · Una función que responde sí o no**

Una función que dice si un producto es caro (más de 2800).

`ejemplo.js`

```js
const esCaro = precio => precio > 2800; // Devuelve true o false: sirve para preguntar, no solo para calcular
console.log(esCaro(2500));
console.log(esCaro(3000));
```

```salida
$ node ejemplo.js
false
true
```

`precio > 2800` es una comparación: da `true` (verdadero) o `false` (falso).

**Ejemplo 3 · Un parámetro con valor por defecto**

Un saludo que funciona aunque no le pases el nombre.

`ejemplo.js`

```js
const saludar = (nombre = 'invitado') => `Hola, ${nombre}`; // Parámetro con valor por defecto: si no llega un nombre, usa 'invitado'
console.log(saludar()); // Sin argumento, toma el valor por defecto
console.log(saludar('Ana'));
```

```salida
$ node ejemplo.js
Hola, invitado
Hola, Ana
```

Sin dato, `nombre` toma `'invitado'`. Con dos o más parámetros, o con valor por defecto, los paréntesis son obligatorios.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `node ejemplo.js`. Debes ver: `2975` y debajo `3570`.
2. Guarda el ejemplo 3 y ejecuta. Debes ver: `Hola, invitado` y debajo `Hola, Ana`: sin dato se usó el valor por defecto.

3. **Rompe y comprueba · 2 min:** en el ejemplo 3 quita los paréntesis: `const saludar = nombre = 'invitado' => …`, guarda y ejecuta. Debes ver: `SyntaxError: Malformed arrow function parameter list`. Vuelve a poner `(nombre = 'invitado')` y sale otra vez `Hola, invitado`.

**Si no ves eso:** sale `SyntaxError` en la línea de la flecha → escribiste `= >` con espacio o `->`; la flecha es `=>`, junta. En el ejemplo 3 falla por los paréntesis → con valor por defecto van obligatorios: `(nombre = 'invitado') =>`.

### Tema 4: Métodos de arreglos: map, filter, find y reduce · Básico · 20 min

#### Explicación

Un **arreglo** (array) es una lista de valores entre corchetes. Un **objeto** agrupa datos con nombre entre llaves: `{ nombre: 'Pan de bono', precio: 2500 }`. Los **métodos** de los arreglos reciben una función flecha y la aplican a cada elemento: `map` transforma, `filter` filtra, `find` busca y `reduce` acumula. Ninguno cambia la lista original.

#### Ejemplos

```animacion
js-arreglos
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `map` | Transforma cada elemento y devuelve un arreglo nuevo del mismo tamaño | Habría que recorrer con un `for` y armar la lista a mano |
| `filter` / `find` | `filter` devuelve todos los que cumplen; `find`, solo el primero | Usar `filter` donde se quería uno solo obliga a escribir `[0]` |
| Valor inicial de `reduce` (`0`) | Le dice a `reduce` desde qué número empieza a sumar | Sin el `0`, el primer acumulado es un objeto y el resultado sale como texto |


Más ejemplos, de a un escalón:

**Ejemplo 1 · map: el nombre de cada producto**

Una lista de productos de la panadería y, a partir de ella, la lista de sus nombres.

`ejemplo.js`

```js
const productos = [ // Arreglo de objetos: así llegan casi siempre los datos de una API
  { nombre: 'Pan de bono', precio: 2500 },
  { nombre: 'Almojábana', precio: 2200 },
  { nombre: 'Mantecada', precio: 3000 },
];
console.log(productos.map(p => p.nombre)); // map transforma cada elemento: de cada producto saca solo el nombre
```

```salida
$ node ejemplo.js
[ 'Pan de bono', 'Almojábana', 'Mantecada' ]
```

`map` llama a `p => p.nombre` con cada producto y arma una lista nueva con lo que devuelve.

**Ejemplo 2 · filter y find: los baratos y el primero caro**

La misma lista; ahora se filtran los que cuestan menos de 2800 y se busca el primero que pasa de 2800.

`ejemplo.js`

```js
const productos = [
  { nombre: 'Pan de bono', precio: 2500 },
  { nombre: 'Almojábana', precio: 2200 },
  { nombre: 'Mantecada', precio: 3000 },
];
console.log(productos.filter(p => p.precio < 2800)); // filter devuelve un arreglo nuevo con todos los que cumplen la condición
console.log(productos.find(p => p.precio > 2800)); // find devuelve solo el primero que cumple (o undefined si ninguno)
```

```salida
$ node ejemplo.js
[
  { nombre: 'Pan de bono', precio: 2500 },
  { nombre: 'Almojábana', precio: 2200 }
]
{ nombre: 'Mantecada', precio: 3000 }
```

`filter` devuelve una lista (aquí, de dos). `find` devuelve un solo elemento, sin corchetes, o `undefined` si ninguno cumple.

**Ejemplo 3 · reduce: el total del pedido**

La misma lista; ahora se suman todos los precios.

`ejemplo.js`

```js
const productos = [
  { nombre: 'Pan de bono', precio: 2500 },
  { nombre: 'Almojábana', precio: 2200 },
  { nombre: 'Mantecada', precio: 3000 },
];
const total = productos.reduce((suma, p) => suma + p.precio, 0); // reduce acumula: arranca en 0 y suma el precio de cada producto
console.log(total);
```

```salida
$ node ejemplo.js
7700
```

`reduce` empieza con `suma` en 0 (el último dato) y, con cada producto, le suma su precio: 0 + 2500 + 2200 + 3000.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `node ejemplo.js`. Debes ver: `[ 'Pan de bono', 'Almojábana', 'Mantecada' ]`.
2. Guarda el ejemplo 2 y ejecuta. Debes ver: una lista con Pan de bono y Almojábana y, aparte, `{ nombre: 'Mantecada', precio: 3000 }`.
3. Guarda el ejemplo 3 y ejecuta. Debes ver: `7700`.

4. **Rompe y comprueba · 2 min:** en el ejemplo 3 borra el `, 0` del final de `reduce`, guarda y ejecuta. Debes ver: `[object Object]22003000`: sin valor inicial, `reduce` empezó con el primer producto completo y lo pegó como texto con los precios. Vuelve a poner `, 0` y sale otra vez `7700`.

**Si no ves eso:** sale `[ undefined, undefined, undefined ]` → escribiste mal el nombre del dato (por ejemplo `p.nombres`); debe coincidir con el del objeto. En el paso 3 sale un texto con `[object Object]` en vez de un número → te faltó el `0` final de `reduce` o el `.precio`; copia la línea completa.

### Tema 5: Destructuring · Básico · 15 min

#### Explicación

**Destructuring** (desestructuración) saca valores de un objeto o de un arreglo y los guarda en variables, en una sola línea. Con objetos se usan llaves y el nombre de cada dato; con arreglos, corchetes y la posición.

#### Ejemplos

```animacion
js-destructuring
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `{ }` a la izquierda del `=` | Saca propiedades de un objeto por su nombre | Habría que escribir `producto.nombre` y `producto.precio` en cada uso |
| Renombrar (`nombre: titulo`) | Guarda el valor con otro nombre de variable | Dos objetos con la misma propiedad chocarían en el mismo nombre |
| Valor por defecto (`precio = 0`) | Da un valor cuando la propiedad no viene | La variable queda en `undefined` y las cuentas dan `NaN` |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Sacar dos datos de un objeto**

El nombre y el precio de un producto, cada uno en su propia variable.

`ejemplo.js`

```js
const producto = { nombre: 'Pan de bono', precio: 2500 };
const { nombre, precio } = producto; // Desestructuración: saca nombre y precio del objeto en una sola línea
console.log(nombre, precio);
```

```salida
$ node ejemplo.js
Pan de bono 2500
```

`const { nombre, precio } = producto;` hace lo mismo que `const nombre = producto.nombre;` y `const precio = producto.precio;`.

**Ejemplo 2 · Otro nombre y un valor por defecto**

Un producto que no trae precio.

`ejemplo.js`

```js
const producto = { nombre: 'Almojábana' };
const { nombre: titulo, precio = 0 } = producto; // Renombra nombre a titulo y da precio = 0 porque el objeto no trae precio
console.log(titulo, precio);
```

```salida
$ node ejemplo.js
Almojábana 0
```

`nombre: titulo` guarda el nombre en una variable llamada `titulo`. `precio = 0` usa 0 porque el objeto no trae precio.

**Ejemplo 3 · Sacar de un arreglo por posición**

El primero y el tercero de la vitrina.

`ejemplo.js`

```js
const vitrina = ['Pan de bono', 'Almojábana', 'Mantecada'];
const [primero, , tercero] = vitrina; // Desestructurar un arreglo: la coma vacía salta el segundo elemento
console.log(primero, tercero);
```

```salida
$ node ejemplo.js
Pan de bono Mantecada
```

En un arreglo cuenta la posición: la coma sin nombre salta el segundo.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `node ejemplo.js`. Debes ver: `Pan de bono 2500`.
2. Guarda el ejemplo 2 y ejecuta. Debes ver: `Almojábana 0`: el nombre quedó en `titulo` y el precio tomó el 0 por defecto.
3. Guarda el ejemplo 3 y ejecuta. Debes ver: `Pan de bono Mantecada`.

4. **Rompe y comprueba · 2 min:** en el ejemplo 1 escribe `nombres` en vez de `nombre` dentro de las llaves (y en el `console.log`), guarda y ejecuta. Debes ver: `undefined 2500`: con objetos cuenta el nombre exacto y no existe `nombres`. Corrige el nombre y sale otra vez `Pan de bono 2500`.

**Si no ves eso:** en el paso 1 sale `undefined` → el nombre entre llaves no coincide con el del objeto (con objetos cuenta el nombre, no el orden). En el paso 3 sale `Pan de bono Almojábana` → te faltó la coma vacía `[primero, , tercero]` que salta el segundo.

### Tema 6: Spread y rest (...) · Básico · 15 min

#### Explicación

Los tres puntos tienen dos usos. **Spread** (esparcir) copia los elementos de un arreglo o los datos de un objeto dentro de uno nuevo. **Rest** (el resto) junta varios valores en un arreglo. Angular actualiza los datos con spread: crea una copia en vez de cambiar el original.

#### Ejemplos

```animacion
js-spread
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `...` al copiar | Copia los elementos o propiedades en un arreglo u objeto nuevo | Sin copia, cambiar la versión nueva también cambia la original |
| Orden dentro del objeto | Lo que se escribe después reemplaza a lo de antes | Poner el cambio antes del spread hace que se pierda |
| `...resto` al desarmar | Junta en un arreglo todo lo que sobra | Habría que sacar cada elemento uno por uno |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Copiar una lista y agregar algo**

Un pedido nuevo con todo lo del anterior más una mantecada.

`ejemplo.js`

```js
const pedido = ['Pan de bono', 'Almojábana'];
const nuevo = [...pedido, 'Mantecada']; // Spread (...) copia los elementos en un arreglo nuevo y agrega uno
console.log(pedido); // El arreglo original no cambia: Angular detecta mejor los cambios con copias nuevas
console.log(nuevo);
```

```salida
$ node ejemplo.js
[ 'Pan de bono', 'Almojábana' ]
[ 'Pan de bono', 'Almojábana', 'Mantecada' ]
```

`...pedido` pone dentro de la lista nueva los elementos del pedido. El pedido original sigue con dos.

**Ejemplo 2 · Copiar un objeto y cambiar un dato**

El mismo producto con otro precio, sin tocar el original.

`ejemplo.js`

```js
const producto = { nombre: 'Pan de bono', precio: 2500 };
const masCaro = { ...producto, precio: 2700 }; // Copia el objeto y reemplaza solo el precio; producto queda intacto
console.log(producto);
console.log(masCaro);
```

```salida
$ node ejemplo.js
{ nombre: 'Pan de bono', precio: 2500 }
{ nombre: 'Pan de bono', precio: 2700 }
```

Lo que va después del spread reemplaza lo copiado: `precio: 2700` gana.

**Ejemplo 3 · Rest: el primero y el resto**

Sacar el primer producto y juntar los demás en otra lista.

`ejemplo.js`

```js
const [primero, ...resto] = ['Pan de bono', 'Almojábana', 'Mantecada']; // Rest (...resto) junta en un arreglo todo lo que sobra después del primero
console.log(primero);
console.log(resto);
```

```salida
$ node ejemplo.js
Pan de bono
[ 'Almojábana', 'Mantecada' ]
```

`...resto` recoge todo lo que sobra, como lista. Siempre va al final.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `node ejemplo.js`. Debes ver: primero `[ 'Pan de bono', 'Almojábana' ]` y después la lista con `'Mantecada'` al final: el original no cambió.
2. Guarda el ejemplo 2 y ejecuta. Debes ver: `{ nombre: 'Pan de bono', precio: 2500 }` y debajo `{ nombre: 'Pan de bono', precio: 2700 }`.
3. Guarda el ejemplo 3 y ejecuta. Debes ver: `Pan de bono` y debajo `[ 'Almojábana', 'Mantecada' ]`.

4. **Rompe y comprueba · 2 min:** en el ejemplo 2 pon `precio: 2700` antes de `...producto`: `{ precio: 2700, ...producto }`, guarda y ejecuta. Debes ver: `{ precio: 2500, nombre: 'Pan de bono' }`: el spread vino después y devolvió el precio viejo. Vuelve al orden original y sale otra vez `precio: 2700`.

**Si no ves eso:** en el paso 2 los dos salen con 2500 → pusiste `precio: 2700` antes de `...producto`; lo que va después gana, así que el spread va primero. En el paso 1 sale una lista dentro de otra → te faltaron los tres puntos en `...pedido`.

### Tema 7: Optional chaining (?.) y nullish coalescing (??) · Básico · 15 min

#### Explicación

`null` y `undefined` significan «no hay valor». Leer un dato dentro de ellos rompe el programa. **Optional chaining** (`?.`) lee solo si existe; si no, da `undefined`. **Nullish coalescing** (`??`) da un valor de respaldo cuando lo de la izquierda es `null` o `undefined`.

#### Ejemplos

```animacion
js-optional
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `?.` | Lee dentro de un valor solo si no es `null` ni `undefined` | Leer dentro de `null` detiene el programa con `TypeError` |
| `??` | Da un valor de respaldo cuando lo de la izquierda es `null` o `undefined` | Se muestra `undefined` al usuario |
| Usar los dos juntos | `?.` evita el error y `??` pone el texto de respaldo | `??` solo no basta: el error ocurre antes de llegar a él |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El error: leer dentro de null**

Un pedido sin dirección, y el programa intenta leer la ciudad.

`ejemplo.js`

```js
const pedido = { cliente: 'Ana', direccion: null };
console.log(pedido.direccion.ciudad);
```

```salida
$ node ejemplo.js
/curso/ejemplo.js:2
console.log(pedido.direccion.ciudad);
                             ^

TypeError: Cannot read properties of null (reading 'ciudad')
    at Object.<anonymous> (/curso/ejemplo.js:2:30)

Node.js v22.23.5
```

«Cannot read properties of null» quiere decir que no se puede leer `ciudad` dentro de `null`. El programa se detiene.

**Ejemplo 2 · ?. evita el error**

La misma lectura, con `?.` antes de `ciudad`.

`ejemplo.js`

```js
const pedido = { cliente: 'Ana', direccion: null };
console.log(pedido.direccion?.ciudad);
```

```salida
$ node ejemplo.js
undefined
```

Como `direccion` es `null`, `?.` no sigue leyendo y entrega `undefined`. El programa no se rompe.

**Ejemplo 3 · ?? pone un respaldo**

Un texto claro en vez de `undefined`.

`ejemplo.js`

```js
const pedido = { cliente: 'Ana', direccion: null };
console.log(pedido.direccion?.ciudad ?? 'Recoge en la tienda');
```

```salida
$ node ejemplo.js
Recoge en la tienda
```

Lo de la izquierda dio `undefined`, así que `??` entrega lo de la derecha. Así mostrarás datos que todavía no llegan del servidor.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `node ejemplo.js`. Debes ver: `TypeError: Cannot read properties of null (reading 'ciudad')`.
2. Agrega el `?` del ejemplo 2 (`direccion?.ciudad`), guarda y ejecuta. Debes ver: `undefined`, sin error.
3. Agrega `?? 'Recoge en la tienda'` como en el ejemplo 3 y ejecuta. Debes ver: `Recoge en la tienda`.

4. **Rompe y comprueba · 2 min:** en el ejemplo 3 quita solo el `?` y deja el `??`: `pedido.direccion.ciudad ?? 'Recoge en la tienda'`. Guarda y ejecuta. Debes ver: `TypeError: Cannot read properties of null (reading 'ciudad')`: `??` nunca llega a actuar porque el error ocurre antes. Vuelve a poner `?.` y sale otra vez `Recoge en la tienda`.

**Si no ves eso:** sigue el `TypeError` en el paso 2 → el `?` quedó en otro lugar; va justo antes del punto que lee dentro del valor que puede ser `null`: `direccion?.ciudad`. Sale un error de sintaxis → hay un espacio entre `?` y `.`; se escriben juntos.

### Tema 8: Módulos ESM: import y export · Básico · 15 min

#### Explicación

Un **módulo** es un archivo que comparte partes con `export`; otro las trae con `import { … } from './archivo.js'`. **ESM** (ECMAScript Modules) es el sistema estándar de módulos de JavaScript. En Angular, cada archivo es un módulo.

#### Ejemplos

```animacion
js-modulos
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `export` | Marca lo que un archivo comparte con los demás | Otro archivo no puede importar `conIva` |
| `import … from './precios.js'` | Trae lo exportado; en Node la extensión `.js` es obligatoria | Sin `.js`, Node responde `ERR_MODULE_NOT_FOUND` |
| `"type": "module"` en `package.json` | Le dice a Node desde el principio que los archivos usan `import`/`export` | Node tiene que adivinarlo y avisa con `MODULE_TYPELESS_PACKAGE_JSON` |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Exportar en un archivo e importar en otro**

Tres archivos en la misma carpeta: la configuración, los precios y el programa.

`package.json`

```json
{ "type": "module" }
```

`precios.js`

```js
export const IVA = 0.19;
export const conIva = precio => precio * (1 + IVA);
```

`main.js`

```js
import { conIva } from './precios.js';
console.log(conIva(2500));
```

```salida
$ node main.js
2975
```

`"type": "module"` le dice a Node que los archivos usan `import` y `export`. En Angular ya viene listo.

**Ejemplo 2 · export default**

Un archivo nuevo, `saludo.js`, que exporta una sola cosa. `package.json` queda igual que en el ejemplo 1.

`saludo.js`

```js
// export default: este archivo comparte una función que otro archivo puede importar
export default function saludar(nombre) {
  return `Hola, ${nombre}`;
}
```

`main.js`

```js
import saludar from './saludo.js';
console.log(saludar('Ana'));
```

```salida
$ node main.js
Hola, Ana
```

Lo que se exporta con `default` se importa sin llaves. Angular casi no lo usa: prefiere exportar con nombre, como en el ejemplo 1.

**Ejemplo 3 · El error de olvidar .js**

El programa del ejemplo 1, con la ruta sin la extensión. `package.json` y `precios.js` quedan igual que en el ejemplo 1.

`main.js`

```js
import { conIva } from './precios';
console.log(conIva(2500));
```

```salida
$ node main.js
node:internal/modules/run_main:123
    triggerUncaughtException(
    ^

Error [ERR_MODULE_NOT_FOUND]: Cannot find module '/curso/precios' imported from /curso/main.js
Did you mean to import "./precios.js"?
    at finalizeResolution (node:internal/modules/esm/resolve:275:11)

Node.js v22.23.5
```

Node no encuentra `./precios` porque el archivo se llama `precios.js`. En Node se escribe la extensión; en Angular no hace falta, porque la herramienta que construye la aplicación la completa.

#### Comprueba que funciona

1. En la carpeta crea `package.json`, `precios.js` y `main.js` del ejemplo 1, guarda los tres y ejecuta `node main.js`. Debes ver: `2975`.
2. Quita el `.js` del `import` como en el ejemplo 3 y ejecuta. Debes ver: `Error [ERR_MODULE_NOT_FOUND]` y la pista `Did you mean to import "./precios.js"?`.
3. Vuelve a poner `.js`, guarda y ejecuta. Debes ver: otra vez `2975`.

4. **Rompe y comprueba · 2 min:** cambia `package.json` por `{ "name": "esm" }` (sin `"type": "module"`), guarda y ejecuta `node main.js`. Debes ver: `2975` y debajo un aviso `[MODULE_TYPELESS_PACKAGE_JSON] Warning: … Reparsing as ES module because module syntax was detected.` Funciona, pero Node tuvo que adivinar. Vuelve a poner `"type": "module"` y el aviso desaparece.

**Si no ves eso:** en el paso 1 sale `ERR_MODULE_NOT_FOUND` → el archivo no se llama exactamente `precios.js` o está en otra carpeta; los tres van juntos. Sale un `SyntaxError` que dice que `precios.js` no ofrece `conIva` → falta el `export` delante de `const conIva`.

### Tema 9: Promesas y async/await · Intermedio · 20 min

#### Explicación

Algunas tareas tardan, como pedir datos a un servidor. Una **promesa** (Promise) representa un resultado que llegará después: se **resuelve** con el dato o se **rechaza** con un error. Dentro de una función `async`, `await` espera ese resultado sin congelar el programa.

#### Ejemplos

```animacion
js-async
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `Promise` | Representa un resultado que llegará después | No habría forma de esperar una respuesta del servidor sin congelar la página |
| `async` / `await` | Escriben el código asíncrono en orden, como si fuera normal | Sin `await`, se obtiene `Promise { <pending> }` en vez del valor |
| `try` / `catch` | Atrapan el error de una promesa rechazada | El error sin atrapar detiene el programa |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Una promesa que tarda un segundo**

Un pedido de pan que llega un segundo después.

`ejemplo.js`

```js
// Promise: representa un resultado que llegará después
const pedirPan = () => new Promise(resolver => {
  // setTimeout simula una espera de 1 segundo, como una llamada a un servidor
  setTimeout(() => resolver('Pan de bono listo'), 1000);
});

console.log('Pidiendo…');
// then se ejecuta cuando la promesa se cumple, no antes
pedirPan().then(mensaje => console.log(mensaje));
// Esta línea sale primero: JavaScript no se queda esperando el pan
console.log('Mientras tanto, atiendo a otro cliente');
```

```salida
$ node ejemplo.js
Pidiendo…
Mientras tanto, atiendo a otro cliente
Pan de bono listo
```

`setTimeout` espera 1000 milisegundos. Mientras tanto el programa sigue: por eso la tercera línea sale antes. `.then` recibe el mensaje cuando llega.

**Ejemplo 2 · Lo mismo con async y await**

La misma promesa, esperada con `await` dentro de una función `async`.

`ejemplo.js`

```js
const pedirPan = () => new Promise(resolver => {
  setTimeout(() => resolver('Pan de bono listo'), 1000);
});

// async permite usar await dentro de la función
const atender = async () => {
  console.log('Pidiendo…');
  // await pausa solo esta función hasta que la promesa se cumple
  const mensaje = await pedirPan();
  console.log(mensaje);
};

atender();
```

```salida
$ node ejemplo.js
Pidiendo…
Pan de bono listo
```

`await` detiene solo la función `atender` hasta que llega el mensaje. Se lee de arriba abajo, como si no hubiera espera.

**Ejemplo 3 · Atrapar un error con try y catch**

Ahora el pedido falla: la promesa se rechaza.

`ejemplo.js`

```js
const pedirPan = () => new Promise((resolver, rechazar) => {
  // rechazar simula un fallo: la promesa termina con error
  setTimeout(() => rechazar(new Error('Se acabó el pan')), 1000);
});

const atender = async () => {
  // Con async/await los errores se atrapan con try/catch, como en código normal
  try {
    const mensaje = await pedirPan();
    console.log(mensaje);
  // Si la promesa se rechaza, el flujo salta aquí
  } catch (error) {
    console.log('Falló:', error.message);
  }
};

atender();
```

```salida
$ node ejemplo.js
Falló: Se acabó el pan
```

Si la promesa se rechaza, el programa salta al `catch`. `error.message` es el texto del error.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `node ejemplo.js`. Debes ver: `Pidiendo…`, `Mientras tanto, atiendo a otro cliente` y, un segundo después, `Pan de bono listo`.
2. Guarda el ejemplo 2 y ejecuta. Debes ver: `Pidiendo…` y, un segundo después, `Pan de bono listo`.
3. Guarda el ejemplo 3 y ejecuta. Debes ver: `Falló: Se acabó el pan`.

4. **Rompe y comprueba · 2 min:** en el ejemplo 3 quita el `try { … } catch (error) { … }` y deja solo las dos líneas de adentro. Guarda y ejecuta. Debes ver: un segundo después, `Error: Se acabó el pan` y el programa se detiene sin escribir `Falló:`. Vuelve a poner `try`/`catch` y sale otra vez `Falló: Se acabó el pan`.

**Si no ves eso:** en el paso 2 sale `Promise { <pending> }` → olvidaste el `await` antes de `pedirPan()`. Sale `SyntaxError` por `await` → la función no tiene `async`; escribe `const atender = async () => { … }`.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng1-reduce
pregunta: ¿Cuánto da [1, 2, 3, 4].reduce((a, b) => a + b, 0)?
respuesta: 10
tolerancia: 0
pista: reduce acumula: empieza en 0 y va sumando cada elemento.
paso: Parte del valor inicial 0 y le suma 1, luego 2, luego 3, luego 4.
paso: 0+1+2+3+4 da 10.
```

```practica
id: ng1-filter
pregunta: ¿Cuántos elementos tiene el arreglo que devuelve [1, 2, 3, 4, 5, 6].filter(x => x % 2 === 0)?
respuesta: 3
tolerancia: 0
pista: filter conserva solo los que cumplen la condición (los pares).
paso: Los pares entre 1 y 6 son 2, 4 y 6.
paso: Son 3 elementos.
```

```practica
id: ng1-const
pregunta: ¿Cuál declaración NO permite volver a asignar la variable después?
opciones:
- [x] const
- let
- var
- Ninguna lo impide
pista: Una de ellas declara un valor que no se reasigna.
paso: const guarda un valor que no se vuelve a asignar.
paso: let y var sí permiten reasignar, por eso la respuesta es const.
```
