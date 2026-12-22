# Módulo 21: Signal Forms

**Objetivo:** hacer formularios con Signal Forms: un modelo en un signal, campos unidos con `[formField]`, reglas propias, reutilizables y asíncronas, y un formulario que se envía y se limpia leyendo su estado como signals.

**Vienes de:** [Módulo 20: Formularios reactivos](/curso/angular/20).

**Sigues con:** [Módulo 22: Testing con Vitest](/curso/angular/22).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

Cada ejemplo trae el código completo de cada archivo: cópialo en tu aplicación (carpeta `src/app`, capítulo 0), guarda y tu página debe verse como el resultado.

## Aprende construyendo

### Tema 1: form() · Básico · 15 min

#### Explicación

**Signal Forms** es la forma nueva de hacer formularios en Angular, con signals; en Angular 22 ya es estable y vive en `@angular/forms/signals`. Todo empieza con un **modelo**: un `signal` con los datos del formulario. La función **form()** lo convierte en un formulario: cada propiedad del modelo pasa a ser un campo, como `pedido.nombre`.

#### Ejemplos

```animacion
a21-form
```

![Captura real (ejemplo 1 del tema 1): la página muestra «Ana pide 1 · El campo nombre vale: Ana»](./figures/m21-tema1-ej1.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Modelo (`signal`) | Los datos del formulario viven en un signal | — |
| `form(modelo)` | Convierte el modelo en formulario por campos | — |
| `@angular/forms/signals` | Donde vive Signal Forms (estable en Angular 22) | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un modelo convertido en formulario**

Un pedido con nombre y cantidad, y un párrafo que lo muestra.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { form } from '@angular/forms/signals';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Signal Forms: el modelo es un signal con los datos del formulario
  modelo = signal({ nombre: 'Ana', cantidad: 1 });
  // form() crea un árbol de campos a partir del modelo; cada propiedad es un campo
  pedido = form(this.modelo);
}
```

`src/app/app.html`

```html
<p>{{ modelo().nombre }} pide {{ modelo().cantidad }}</p>
<p>El campo nombre vale: {{ pedido.nombre().value() }}</p>
```

```resultado
<p>Ana pide 1</p>
<p>El campo nombre vale: Ana</p>
```

`pedido.nombre` es el campo; `pedido.nombre()` es su estado, y `value()` su valor. Los dos párrafos dicen lo mismo porque el campo lee del modelo.

**Ejemplo 2 · El modelo manda**

Se agrega un botón que cambia el modelo.

`src/app/app.ts` queda igual que en el ejemplo 1.

`src/app/app.html`

```html
<p>{{ modelo().nombre }} pide {{ modelo().cantidad }}</p>
<p>El campo nombre vale: {{ pedido.nombre().value() }}</p> <!-- Cada campo expone su estado como signals: value(), errors(), touched()… -->
<button (click)="modelo.set({ nombre: 'Luis', cantidad: 6 })">Cambiar el modelo</button> <!-- Cambiar el modelo actualiza los campos: comparten los mismos datos -->
```

Después de tocar «Cambiar el modelo»:

```resultado
<p>Luis pide 6</p>
<p>El campo nombre vale: Luis</p>
<button>Cambiar el modelo</button>
```

Nadie tocó el formulario, y aun así el campo dice Luis: el formulario siempre muestra lo que tiene el modelo.

#### Comprueba que funciona

1. Copia el ejemplo 1, guarda y, con `npm start` encendido, abre `http://localhost:4200`. Debes ver: «Ana pide 1» y «El campo nombre vale: Ana».
2. Cambia `app.html` por el del ejemplo 2 y toca «Cambiar el modelo». Debes ver: «Luis pide 6» y «El campo nombre vale: Luis».

**Si no ves eso:** la terminal dice que no encuentra `@angular/forms/signals` → tu proyecto es anterior a Angular 22: revisa la versión con `ng version`. El segundo párrafo sale vacío → escribe `pedido.nombre().value()`, con los dos pares de paréntesis.

### Tema 2: [formField] y FormField · Básico · 15 min

#### Explicación

**[formField]** une un input con un campo del formulario en las dos direcciones: lo que se escribe entra al modelo, y si el modelo cambia, el input también. La directiva se llama **FormField** y hay que importarla en `imports` del componente. Con `type="number"`, el campo guarda un número de verdad, no un texto.

#### Ejemplos

```animacion
a21-formfield
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `[formField]` | Une el input con el campo en las dos direcciones | El input y el modelo irían cada uno por su lado |
| `FormField` en `imports` | El componente conoce la directiva | `NG8002` (tema 9) |
| `type="number"` | El modelo recibe un número, no un texto | 3 + 1 sería «31» |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un input unido al modelo**

Un campo de texto para el nombre.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';

@Component({
  selector: 'app-root',
  // FormField trae la directiva [formField] que une un input con un campo
  imports: [FormField],
  templateUrl: './app.html',
})
export class App {
  modelo = signal({ nombre: '', cantidad: 1 });
  pedido = form(this.modelo);
}
```

`src/app/app.html`

```html
<input [formField]="pedido.nombre" />
<p>{{ modelo().nombre }} pide {{ modelo().cantidad }}</p>
```

Después de escribir «Ana»:

```resultado
<input value="Ana">
<p>Ana pide 1</p>
```

Lo escrito entra solo al modelo: no hay ningún código que lo copie.

**Ejemplo 2 · Un número de verdad**

Se agrega un input de número para la cantidad y una cuenta con ella.

`src/app/app.ts` queda igual que en el ejemplo 1.

`src/app/app.html`

```html
<input [formField]="pedido.nombre" />
<input type="number" [formField]="pedido.cantidad" /> <!-- Con type="number" el modelo recibe un número, no un texto -->
<p>{{ modelo().nombre }} pide {{ modelo().cantidad }}</p> <!-- [formField] conecta el input con el campo nombre en ambos sentidos -->
<p>Con uno más serían {{ modelo().cantidad + 1 }}</p> <!-- Por eso la suma funciona sin convertir -->
```

Después de escribir «Ana» y cambiar la cantidad a 3:

```resultado
<input value="Ana">
<input type="number" value="3">
<p>Ana pide 3</p>
<p>Con uno más serían 4</p>
```

Dice 4, no «31»: con `type="number"`, el campo guardó el número 3.

**Ejemplo 3 · Una lista para elegir**

Se agrega el producto al modelo y un `<select>` para elegirlo.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';

@Component({
  selector: 'app-root',
  imports: [FormField],
  templateUrl: './app.html',
})
export class App {
  // Agregar una propiedad al modelo crea su campo automáticamente
  modelo = signal({ nombre: '', cantidad: 1, producto: 'Pan de bono' });
  pedido = form(this.modelo);
}
```

`src/app/app.html`

```html
<input [formField]="pedido.nombre" />
<input type="number" [formField]="pedido.cantidad" />
<select [formField]="pedido.producto"> <!-- [formField] también funciona con select -->
  <option>Pan de bono</option>
  <option>Almojábana</option>
</select>
<p>{{ modelo().nombre }} pide {{ modelo().cantidad }} de {{ modelo().producto }}</p>
```

Después de escribir «Ana», poner 3 y elegir Almojábana:

```resultado
<input value="Ana">
<input type="number" value="3">
<select><option>Almojábana</option></select>
<p>Ana pide 3 de Almojábana</p>
```

`[formField]` funciona igual en un input de texto, de número o en un `<select>`.

#### Comprueba que funciona

1. Copia el ejemplo 1 y escribe «Ana». Debes ver: «Ana pide 1» mientras escribes.
2. Cambia `app.html` por el del ejemplo 2, escribe «Ana» y pon la cantidad en 3. Debes ver: «Ana pide 3» y «Con uno más serían 4» (no «31»).
3. Cambia al ejemplo 3 y elige Almojábana en la lista. Debes ver: «Ana pide 3 de Almojábana».

**Si no ves eso:** `ng build` o `npm start` muestran `NG8002: Can't bind to 'formField'` → falta `FormField` en `imports` (es el error del tema 9). Sale «Con uno más serían 31» → al input de la cantidad le falta `type="number"`.

### Tema 3: Reglas: required, email, min, minLength y pattern · Básico · 20 min

#### Explicación

Las reglas van en la segunda parte de `form()`: una función que recibe los campos. **required** (obligatorio), **email** (forma de correo), **min** (número mínimo), **minLength** (mínimo de letras) y **pattern** (un patrón). Cada campo responde `invalid()` y **errors()**: la lista de errores, cada uno con `kind` (qué regla falló) y `message` (el texto que diste).

#### Ejemplos

```animacion
a21-reglas
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Segunda parte de `form()` | Función que recibe los campos y les pone reglas | Campos sin reglas |
| `required` / `email` / `min` / `minLength` / `pattern` | Las reglas de siempre, con mensaje propio | — |
| `errors()` | Lista de errores con `kind` y `message` | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un nombre obligatorio**

Una regla y su mensaje.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';

@Component({
  selector: 'app-root',
  imports: [FormField],
  templateUrl: './app.html',
})
export class App {
  modelo = signal({ nombre: '' });
  // El segundo argumento de form() es el esquema: aquí se declaran las reglas
  cliente = form(this.modelo, (campo) => {
    // required con mensaje propio para el usuario
    required(campo.nombre, { message: 'Escribe tu nombre' });
  });
}
```

`src/app/app.html`

```html
<input [formField]="cliente.nombre" />
@for (error of cliente.nombre().errors(); track error.kind) { <!-- errors() es una lista; kind identifica cada regla que falla -->
  <p>{{ error.message }}</p>
}
```

Al abrir la página, con el campo vacío:

```resultado
<input value="">
<p>Escribe tu nombre</p>
```

`errors()` es una lista: con el nombre vacío tiene un error, el de `required`. Al escribir «Ana», la lista queda vacía y el mensaje desaparece.

**Ejemplo 2 · Una segunda regla en el mismo campo**

Se agrega `minLength`: mínimo 3 letras.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { form, FormField, minLength, required } from '@angular/forms/signals';

@Component({
  selector: 'app-root',
  imports: [FormField],
  templateUrl: './app.html',
})
export class App {
  modelo = signal({ nombre: '' });
  cliente = form(this.modelo, (campo) => {
    required(campo.nombre, { message: 'Escribe tu nombre' });
    // Varias reglas sobre el mismo campo se escriben una tras otra
    minLength(campo.nombre, 3, { message: 'Mínimo 3 letras' });
  });
}
```

`src/app/app.html` queda igual que en el ejemplo 1.

Después de escribir «An»:

```resultado
<input value="An">
<p>Mínimo 3 letras</p>
```

Con «An» ya no falla `required`, pero sí `minLength`. Con «Ana» no sale nada.

**Ejemplo 3 · Ver qué regla falló con kind**

Se agrega un correo con dos reglas, y el mensaje muestra también el `kind`.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { email, form, FormField, minLength, required } from '@angular/forms/signals';

@Component({
  selector: 'app-root',
  imports: [FormField],
  templateUrl: './app.html',
})
export class App {
  modelo = signal({ nombre: '', correo: '' });
  cliente = form(this.modelo, (campo) => {
    required(campo.nombre, { message: 'Escribe tu nombre' });
    minLength(campo.nombre, 3, { message: 'Mínimo 3 letras' });
    required(campo.correo, { message: 'El correo es obligatorio' });
    // email valida el formato del correo
    email(campo.correo, { message: 'Correo no válido' });
  });
}
```

`src/app/app.html`

```html
<input [formField]="cliente.nombre" />
<input [formField]="cliente.correo" />
@for (error of cliente.correo().errors(); track error.kind) {
  <p>{{ error.kind }}: {{ error.message }}</p> <!-- kind dice qué regla falló y message el texto para el usuario -->
}
```

Después de escribir «Ana» y el correo «ana@»:

```resultado
<input value="Ana">
<input value="ana@">
<p>email: Correo no válido</p>
```

`kind` es el nombre de la regla. `min(campo.cantidad, 1)` y `pattern(campo.celular, /^3\d{9}$/)` se escriben igual, como en la animación.

#### Comprueba que funciona

1. Copia el ejemplo 1. Debes ver al abrir: «Escribe tu nombre». Escribe «Ana»: el mensaje debe desaparecer.
2. Cambia `app.ts` por el del ejemplo 2, borra el campo y escribe «An». Debes ver: «Mínimo 3 letras».
3. Cambia al ejemplo 3, escribe «Ana» y el correo «ana@». Debes ver: «email: Correo no válido».

4. **Rompe y comprueba · 2 min:** en el ejemplo 1 escribe `campo.nombres` (con s) dentro de `required(…)` y ejecuta `ng build`. Debes ver: `TS2551: Property 'nombres' does not exist… Did you mean 'nombre'?` Las reglas se revisan contra el modelo, letra por letra. Vuelve a `campo.nombre`.

**Si no ves eso:** la terminal marca que no encuentra `minLength` o `email` → agrégalos al `import { ... } from '@angular/forms/signals'`. El mensaje no aparece → el `@for` debe leer `cliente.nombre().errors()`, con paréntesis después de `nombre`.

### Tema 4: schema() · Intermedio · 15 min

#### Explicación

Si varias pantallas piden los mismos datos (un cliente con nombre y correo), repetir las reglas es un riesgo: cambias una y olvidas la otra. **schema()** guarda un grupo de reglas con nombre, fuera del componente. Se le pasa a `form()` en lugar de la función, o se usa dentro de otro formulario con **apply()**.

#### Ejemplos

```animacion
a21-schema
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `schema()` | Reglas con nombre, fuera del componente | Reglas repetidas en cada pantalla |
| `form(modelo, miSchema)` | Usa el grupo de reglas guardado | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Las reglas guardadas en un schema**

Un registro de cliente cuyas reglas viven fuera del componente.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { email, form, FormField, required, schema } from '@angular/forms/signals';

interface Cliente {
  nombre: string;
  correo: string;
}

// schema() guarda las reglas aparte para reutilizarlas en varios formularios
export const reglasCliente = schema<Cliente>((c) => {
  required(c.nombre);
  required(c.correo);
  email(c.correo);
});

@Component({
  selector: 'app-root',
  imports: [FormField],
  templateUrl: './app.html',
})
export class App {
  modelo = signal<Cliente>({ nombre: '', correo: '' });
  // Se pasan las reglas guardadas en lugar de escribirlas aquí
  registro = form(this.modelo, reglasCliente);
}
```

`src/app/app.html`

```html
<input [formField]="registro.nombre" />
<input [formField]="registro.correo" />
<p>¿Falta algo? {{ registro().invalid() }}</p> <!-- registro() da el estado del formulario completo -->
```

Después de escribir «Ana» y «ana@correo.com»:

```resultado
<input value="Ana">
<input value="ana@correo.com">
<p>¿Falta algo? false</p>
```

Al abrir decía `true`. `form(this.modelo, reglasCliente)` usa las reglas guardadas en lugar de escribirlas ahí mismo.

**Ejemplo 2 · El schema en su propio archivo**

Las mismas reglas, en un archivo que cualquier componente puede importar.

`src/app/reglas-cliente.ts`

```ts
import { email, required, schema } from '@angular/forms/signals';

export interface Cliente {
  nombre: string;
  correo: string;
}

// Reglas en su propio archivo, exportadas para usarlas donde se necesiten
export const reglasCliente = schema<Cliente>((c) => {
  required(c.nombre);
  required(c.correo);
  email(c.correo);
});
```

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { Cliente, reglasCliente } from './reglas-cliente';

@Component({
  selector: 'app-root',
  imports: [FormField],
  templateUrl: './app.html',
})
export class App {
  modelo = signal<Cliente>({ nombre: '', correo: '' });
  // El componente solo importa y usa las reglas
  registro = form(this.modelo, reglasCliente);
}
```

`src/app/app.html` queda igual que en el ejemplo 1.

Después de escribir «Ana» y «ana@»:

```resultado
<input value="Ana">
<input value="ana@">
<p>¿Falta algo? true</p>
```

El correo «ana@» no cumple `email`, así que sigue faltando algo. El registro, el pedido y el perfil pueden importar este mismo archivo.

**Ejemplo 3 · apply(): el schema dentro de otro formulario**

Un pedido que lleva un cliente adentro, con las mismas reglas.

`src/app/reglas-cliente.ts` queda igual que en el ejemplo 2.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { apply, form, FormField, required } from '@angular/forms/signals';
import { reglasCliente } from './reglas-cliente';

@Component({
  selector: 'app-root',
  imports: [FormField],
  templateUrl: './app.html',
})
export class App {
  modelo = signal({ cliente: { nombre: '', correo: '' }, producto: 'Pan de bono' });
  pedido = form(this.modelo, (p) => {
    // apply aplica un esquema guardado a una parte del modelo
    apply(p.cliente, reglasCliente);
    required(p.producto);
  });
}
```

`src/app/app.html`

```html
<input [formField]="pedido.cliente.nombre" /> <!-- Campos anidados: se llega a ellos siguiendo el camino del modelo -->
<input [formField]="pedido.cliente.correo" />
<p>¿Falta algo? {{ pedido().invalid() }}</p>
```

Después de escribir «Ana» y «ana@correo.com»:

```resultado
<input value="Ana">
<input value="ana@correo.com">
<p>¿Falta algo? false</p>
```

`apply(p.cliente, reglasCliente)` pone las reglas del cliente en la parte `cliente` del pedido.

#### Comprueba que funciona

1. Copia el ejemplo 1. Debes ver al abrir: «¿Falta algo? true». Escribe «Ana» y «ana@correo.com»: debe cambiar a «¿Falta algo? false».
2. Crea `reglas-cliente.ts` y cambia `app.ts` (ejemplo 2). Escribe «Ana» y «ana@». Debes ver: «¿Falta algo? true».
3. Cambia `app.ts` y `app.html` por los del ejemplo 3 y escribe «Ana» y «ana@correo.com». Debes ver: «¿Falta algo? false».

**Si no ves eso:** la terminal dice que no encuentra `./reglas-cliente` → el archivo no quedó en `src/app` o tiene otro nombre. En el paso 3 la terminal marca un error en `pedido.cliente.nombre` → el modelo debe tener `cliente: { nombre: '', correo: '' }` adentro, como en el ejemplo.

### Tema 5: validate() · Intermedio · 15 min

#### Explicación

Cuando ninguna regla de Angular sirve, **validate()** crea una propia. Recibe el campo y una función que lee el valor con `value()`. Si algo está mal, devuelve un error con `kind` (su nombre) y `message`; si todo está bien, devuelve `null`. La panadería, por ejemplo, vende algunos productos solo por media docena.

#### Ejemplos

```animacion
a21-validate
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `validate()` | Tu propia regla | Solo las reglas de Angular |
| `value()` | Lee el valor como signal | — |
| `{ kind, message }` o `null` | El error con nombre y texto, o nada | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Solo por media docena**

Una cantidad que debe ser 6, 12, 18…

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { form, FormField, validate } from '@angular/forms/signals';

@Component({
  selector: 'app-root',
  imports: [FormField],
  templateUrl: './app.html',
})
export class App {
  modelo = signal({ cantidad: 6 });
  pedido = form(this.modelo, (campo) => {
    // validate crea una regla propia; recibe el valor como signal
    validate(campo.cantidad, ({ value }) => {
      if (value() % 6 !== 0) {
        // Devuelve un error con kind y message cuando no se cumple
        return { kind: 'docena', message: 'Se vende por media docena: 6, 12, 18…' };
      }
      // null significa que no hay error
      return null;
    });
  });
}
```

`src/app/app.html`

```html
<input type="number" [formField]="pedido.cantidad" />
@for (error of pedido.cantidad().errors(); track error.kind) { <!-- El error de la regla propia aparece en la misma lista que los demás -->
  <p>{{ error.message }}</p>
}
```

Después de cambiar la cantidad a 7:

```resultado
<input type="number" value="7">
<p>Se vende por media docena: 6, 12, 18…</p>
```

`value() % 6` es el residuo de dividir entre 6: con 7 da 1, así que la función devuelve el error. Con 12 da 0 y devuelve `null`.

**Ejemplo 2 · Preguntar por esa regla**

Un método que dice si falló justo la regla `docena`.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { form, FormField, validate } from '@angular/forms/signals';

@Component({
  selector: 'app-root',
  imports: [FormField],
  templateUrl: './app.html',
})
export class App {
  modelo = signal({ cantidad: 6 });
  pedido = form(this.modelo, (campo) => {
    validate(campo.cantidad, ({ value }) => {
      if (value() % 6 !== 0) {
        return { kind: 'docena', message: 'Se vende por media docena: 6, 12, 18…' };
      }
      return null;
    });
  });

  // Pregunta en código si una regla concreta está fallando
  porDocena() {
    return this.pedido.cantidad().errors().some((e) => e.kind === 'docena');
  }
}
```

`src/app/app.html`

```html
<input type="number" [formField]="pedido.cantidad" />
@if (porDocena()) { <!-- La plantilla pregunta con un método claro en lugar de buscar en errors() -->
  <p>Pide 6, 12 o 18</p>
}
```

Después de cambiar la cantidad a 7:

```resultado
<input type="number" value="7">
<p>Pide 6, 12 o 18</p>
```

`some` pregunta si al menos un error de la lista cumple la condición. El `kind` que diste es el que preguntas aquí.

#### Comprueba que funciona

1. Copia el ejemplo 1 y cambia la cantidad a 7. Debes ver: «Se vende por media docena: 6, 12, 18…». Cámbiala a 12: el mensaje debe desaparecer.
2. Cambia `app.ts` y `app.html` por los del ejemplo 2 y cambia la cantidad a 7. Debes ver: «Pide 6, 12 o 18».

**Si no ves eso:** el mensaje no sale con 7 → al input le falta `type="number"` y el valor llega como texto. En el paso 2 no sale nada → el `kind` del error (`'docena'`) y el de `porDocena()` deben ser iguales, letra por letra.

### Tema 6: validateAsync() · Avanzado · 20 min

#### Explicación

Algunas reglas tienen que esperar una respuesta, como saber si un cupón existe. **validateAsync()** recibe `params` (qué revisar), `factory` (un `resource` que hace la revisión), `onSuccess` (convierte la respuesta en error o `null`) y `onError` (si la revisión falló). Mientras espera, el campo responde **pending()** con `true`. Si la revisión es una petición HTTP, existe **validateHttp()**, que hace lo mismo con `httpResource`.

#### Ejemplos

```animacion
a21-validate-async
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `validateAsync()` | Reglas que esperan una respuesta | No se podría revisar un cupón en el servidor |
| `params` / `factory` | Qué revisar y el `resource` que lo revisa | — |
| `pending()` | `true` mientras llega la respuesta | No habría «Revisando cupón…» |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Revisar si un cupón existe**

Una función que tarda 800 ms en responder hace de servidor.

`src/app/app.ts`

```ts
import { Component, resource, signal } from '@angular/core';
import { form, FormField, validateAsync } from '@angular/forms/signals';

const CUPONES = ['ESPIGA10', 'PANDEBONO'];

// Simula una consulta al servidor que tarda 800 ms
function existeCupon(codigo: string): Promise<boolean> {
  return new Promise((ok) => setTimeout(() => ok(CUPONES.includes(codigo)), 800));
}

@Component({
  selector: 'app-root',
  imports: [FormField],
  templateUrl: './app.html',
})
export class App {
  modelo = signal({ cupon: '' });
  pedido = form(this.modelo, (campo) => {
    // validateAsync: regla que necesita una respuesta que tarda
    validateAsync(campo.cupon, {
      // Sin cupón escrito, undefined evita consultar
      params: ({ value }) => value() || undefined,
      // factory crea un resource que hace la consulta
      factory: (codigo) => resource({
        params: codigo,
        loader: ({ params }) => existeCupon(params),
      }),
      // Convierte la respuesta en error o en null
      onSuccess: (existe) => (existe ? null : { kind: 'cupon', message: 'Ese cupón no existe' }),
      onError: () => ({ kind: 'red', message: 'No se pudo revisar el cupón' }),
    });
  });
}
```

`src/app/app.html`

```html
<input [formField]="pedido.cupon" />
@if (pedido.cupon().pending()) { <!-- pending() es true mientras la validación asíncrona espera respuesta -->
  <p>Revisando cupón…</p>
}
@for (error of pedido.cupon().errors(); track error.kind) {
  <p>{{ error.message }}</p>
}
```

Justo después de escribir «GRATIS»:

```resultado
<input value="GRATIS">
<p>Revisando cupón…</p>
```

Un segundo después, «Revisando cupón…» desaparece y sale «Ese cupón no existe». `params` devuelve `undefined` con el campo vacío: así no revisa nada.

**Ejemplo 2 · Válido solo cuando termina la revisión**

Se agrega un párrafo con `valid()`.

`src/app/app.ts` queda igual que en el ejemplo 1.

`src/app/app.html`

```html
<input [formField]="pedido.cupon" />
@if (pedido.cupon().pending()) {
  <p>Revisando cupón…</p>
}
@for (error of pedido.cupon().errors(); track error.kind) {
  <p>{{ error.message }}</p>
}
<p>Válido: {{ pedido.cupon().valid() }}</p> <!-- Mientras está pendiente, valid() es false aunque todavía no haya errores -->
```

Un segundo después de escribir «ESPIGA10»:

```resultado
<input value="ESPIGA10">
<p>Válido: true</p>
```

Mientras revisaba decía `false`: un campo que está esperando todavía no es válido.

#### Comprueba que funciona

1. Copia el ejemplo 1 y escribe «GRATIS». Debes ver: «Revisando cupón…» y, un segundo después, «Ese cupón no existe».
2. Cambia `app.html` por el del ejemplo 2 y escribe «ESPIGA10». Debes ver: «Válido: false» mientras revisa y, un segundo después, «Válido: true».

**Si no ves eso:** la terminal marca que no encuentra `resource` → se importa de `@angular/core`, no de `@angular/forms/signals`. «ESPIGA10» sale como cupón que no existe → el código debe estar en mayúsculas, igual que en la lista `CUPONES`.

### Tema 7: El estado del formulario como signal · Intermedio · 15 min

#### Explicación

Cada campo, y el formulario entero, tiene un **estado** que se lee llamándolo: `cliente.correo()`. Sus partes son signals: **valid()** y **invalid()** (cumple o no las reglas), **touched()** (la persona entró y salió del campo), **dirty()** (cambió el valor) y **errors()**. Como son signals, la página se actualiza sola cuando cambian.

#### Ejemplos

```animacion
a21-estado
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `valid()` / `invalid()` | Cumple o no las reglas | — |
| `touched()` | La persona entró y salió del campo | El error saldría antes de tiempo |
| `dirty()` | El valor cambió | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El estado al abrir**

Un correo con dos reglas y una línea con su estado.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { email, form, FormField, required } from '@angular/forms/signals';

@Component({
  selector: 'app-root',
  imports: [FormField],
  templateUrl: './app.html',
})
export class App {
  modelo = signal({ correo: '' });
  cliente = form(this.modelo, (c) => {
    // Dos reglas: obligatorio y con forma de correo
    required(c.correo);
    email(c.correo);
  });
}
```

`src/app/app.html`

```html
<input [formField]="cliente.correo" />
<p>valid: {{ cliente.correo().valid() }} · touched: {{ cliente.correo().touched() }} · dirty: {{ cliente.correo().dirty() }}</p>
```

Al abrir la página:

```resultado
<input value="">
<p>valid: false · touched: false · dirty: false</p>
```

Vacío no cumple `required`, y nadie ha entrado ni escrito: todo en `false`.

**Ejemplo 2 · Un mensaje que espera a touched**

Se agrega el mensaje, solo si el campo fue tocado y es inválido.

`src/app/app.ts` queda igual que en el ejemplo 1.

`src/app/app.html`

```html
<input [formField]="cliente.correo" />
<p>valid: {{ cliente.correo().valid() }} · touched: {{ cliente.correo().touched() }} · dirty: {{ cliente.correo().dirty() }}</p>
@if (cliente.correo().touched() && cliente.correo().invalid()) { <!-- Mostrar el aviso solo después de que el usuario pasó por el campo -->
  <p>Revisa el correo</p>
}
```

Después de escribir «ana@» y salir del campo:

```resultado
<input value="ana@">
<p>valid: false · touched: true · dirty: true</p>
<p>Revisa el correo</p>
```

Escribir lo puso `dirty`; salir lo puso `touched`. Con «ana@correo.com», `valid` pasa a `true` y el mensaje se va.

**Ejemplo 3 · El estado del formulario entero**

`cliente()` (sin `.correo`) es el estado de todo el formulario.

`src/app/app.ts` queda igual que en el ejemplo 1.

`src/app/app.html`

```html
<input [formField]="cliente.correo" />
<button [disabled]="cliente().invalid()">Guardar</button> <!-- El botón se apaga mientras el formulario tenga errores -->
<p>Formulario válido: {{ cliente().valid() }}</p>
```

Después de escribir «ana@correo.com»:

```resultado
<input value="ana@correo.com">
<button>Guardar</button>
<p>Formulario válido: true</p>
```

`cliente().valid()` es `true` solo si todos los campos cumplen sus reglas; con el correo vacío, el botón Guardar está apagado.

#### Comprueba que funciona

1. Copia el ejemplo 1. Debes ver al abrir: «valid: false · touched: false · dirty: false».
2. Cambia `app.html` por el del ejemplo 2, escribe «ana@» y haz clic afuera del campo. Debes ver: «valid: false · touched: true · dirty: true» y «Revisa el correo».
3. Cambia `app.html` por el del ejemplo 3 y escribe «ana@correo.com». Debes ver: «Formulario válido: true» y el botón Guardar se enciende.

**Si no ves eso:** `touched` sigue en `false` → todavía no saliste del campo: haz clic afuera. El botón Guardar no se apaga con el campo vacío → escribe `[disabled]="cliente().invalid()"`, con corchetes y con los paréntesis de `cliente()`.

### Tema 8: Enviar y limpiar · Intermedio · 20 min

#### Explicación

Para enviar, `form()` recibe un tercer dato con opciones: **submission**. Su `action` corre solo si el formulario es válido, y `onInvalid` si falta algo. **[formRoot]** une la etiqueta `<form>` con el formulario: al enviar, evita que la página se recargue y llama a `action`. **reset()** limpia el valor y deja `touched` y `dirty` en `false`.

#### Ejemplos

```animacion
a21-enviar
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `submission` con `action` | Corre solo si el formulario es válido | Se enviaría cualquier cosa |
| `[formRoot]` | Une el `<form>` y evita recargar la página | — |
| `submitting()` | `true` mientras `action` trabaja | No habría «Enviando…» |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Enviar con [formRoot]**

Un pedido con nombre obligatorio y un botón que lo envía.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';

@Component({
  selector: 'app-root',
  // FormRoot une la etiqueta <form> con el formulario para manejar el envío
  imports: [FormField, FormRoot],
  templateUrl: './app.html',
})
export class App {
  modelo = signal({ nombre: '' });
  mensaje = signal('');
  pedido = form(this.modelo, (c) => { required(c.nombre); }, {
    // submission define qué hacer al enviar
    submission: {
      // action solo se ejecuta si el formulario es válido
      action: async (campo) => {
        this.mensaje.set('Pedido recibido para ' + campo.nombre().value());
        return undefined;
      },
      // onInvalid se ejecuta si se intenta enviar con errores
      onInvalid: () => this.mensaje.set('Completa el formulario'),
    },
  });
}
```

`src/app/app.html`

```html
<form [formRoot]="pedido"> <!-- [formRoot] reemplaza el (ngSubmit): el envío lo maneja el formulario -->
  <input [formField]="pedido.nombre" />
  <button type="submit">Hacer pedido</button>
</form>
<p>{{ mensaje() }}</p>
```

Después de escribir «Ana» y tocar «Hacer pedido»:

```resultado
<input value="Ana">
<button>Hacer pedido</button>
<p>Pedido recibido para Ana</p>
```

Con el nombre vacío, el mismo botón corre `onInvalid` y dice «Completa el formulario».

**Ejemplo 2 · Limpiar después de enviar**

`action` termina con `reset()`, y una línea muestra `touched` y `dirty`.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';

@Component({
  selector: 'app-root',
  imports: [FormField, FormRoot],
  templateUrl: './app.html',
})
export class App {
  modelo = signal({ nombre: '' });
  mensaje = signal('');
  pedido = form(this.modelo, (c) => { required(c.nombre); }, {
    submission: {
      action: async (campo) => {
        this.mensaje.set('Pedido recibido para ' + campo.nombre().value());
        // reset vuelve el valor al indicado y limpia touched y dirty
        this.pedido().reset({ nombre: '' });
        return undefined;
      },
      onInvalid: () => this.mensaje.set('Completa el formulario'),
    },
  });
}
```

`src/app/app.html`

```html
<form [formRoot]="pedido">
  <input [formField]="pedido.nombre" />
  <button type="submit">Hacer pedido</button>
</form>
<p>{{ mensaje() }}</p>
<p>touched: {{ pedido.nombre().touched() }} · dirty: {{ pedido.nombre().dirty() }}</p> <!-- Tras enviar, touched y dirty vuelven a false -->
```

Después de escribir «Ana» y tocar «Hacer pedido»:

```resultado
<input value="">
<button>Hacer pedido</button>
<p>Pedido recibido para Ana</p>
<p>touched: false · dirty: false</p>
```

Antes de enviar decía `dirty: true`. `reset({ nombre: '' })` vació el campo y borró las marcas.

**Ejemplo 3 · Enviando… mientras action trabaja**

`action` espera medio segundo, como si hablara con un servidor, y la página lo avisa con `submitting()`.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';

@Component({
  selector: 'app-root',
  imports: [FormField, FormRoot],
  templateUrl: './app.html',
})
export class App {
  modelo = signal({ nombre: '' });
  mensaje = signal('');
  pedido = form(this.modelo, (c) => { required(c.nombre); }, {
    submission: {
      action: async (campo) => {
        // Simula un envío al servidor que tarda medio segundo
        await new Promise((ok) => setTimeout(ok, 500));
        this.mensaje.set('Pedido recibido para ' + campo.nombre().value());
        this.pedido().reset({ nombre: '' });
        return undefined;
      },
      onInvalid: () => this.mensaje.set('Completa el formulario'),
    },
  });
}
```

`src/app/app.html`

```html
<form [formRoot]="pedido">
  <input [formField]="pedido.nombre" />
  <button type="submit">Hacer pedido</button>
</form>
@if (pedido().submitting()) { <!-- submitting() es true mientras action no termina -->
  <p>Enviando…</p>
}
<p>{{ mensaje() }}</p>
```

Justo después de escribir «Ana» y tocar «Hacer pedido»:

```resultado
<input value="Ana">
<button>Hacer pedido</button>
<p>Enviando…</p>
<p></p>
```

Medio segundo después, «Enviando…» desaparece, el campo queda vacío y sale «Pedido recibido para Ana».

#### Comprueba que funciona

1. Copia el ejemplo 1, escribe «Ana» y toca «Hacer pedido». Debes ver: «Pedido recibido para Ana», sin que la página se recargue.
2. Borra el nombre y toca «Hacer pedido». Debes ver: «Completa el formulario».
3. Cambia al ejemplo 2, escribe «Ana» y envía. Debes ver: el campo vacío, «Pedido recibido para Ana» y «touched: false · dirty: false».
4. Cambia al ejemplo 3, escribe «Ana» y envía. Debes ver: «Enviando…» durante medio segundo y luego «Pedido recibido para Ana».

**Si no ves eso:** la página se recarga al enviar → falta `FormRoot` en `imports` o el `<form>` no tiene `[formRoot]="pedido"`. El campo no se vacía en el paso 3 → la línea `this.pedido().reset({ nombre: '' })` debe estar dentro de `action`, antes del `return`.

### Tema 9: El error más común: olvidar FormField · Básico · 10 min

#### Explicación

`[formField]` es una directiva, y como toda directiva hay que importarla. Si **FormField** no está en `imports`, Angular no la conoce y `ng build` se detiene con **NG8002**, el mismo error que ya viste con `formGroup` en el capítulo 20.

#### Ejemplos

```animacion
a21-sin-formfield
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `FormField` en `imports` | Toda directiva se importa | `NG8002: Can't bind to 'formField'` |
| El error sale en `ng build` | Se descubre antes de abrir la página | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El error**

El formulario del tema 2, con `imports` vacío.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { form } from '@angular/forms/signals';

@Component({
  selector: 'app-root',
  // Error a propósito: falta FormField y la plantilla no reconoce [formField]
  imports: [],
  templateUrl: './app.html',
})
export class App {
  modelo = signal({ nombre: '', cantidad: 1 });
  pedido = form(this.modelo);
}
```

`src/app/app.html`

```html
<input [formField]="pedido.nombre" />
<p>{{ modelo().nombre }} pide {{ modelo().cantidad }}</p>
```

```salida
$ ng build
✘ [ERROR] NG8002: Can't bind to 'formField' since it isn't a known property of 'input'. Find more at https://next.angular.dev/errors/NG8002 [plugin angular-compiler]

    src/app/app.html:1:7:
      1 │ <input [formField]="pedido.nombre" />
        ╵        ~~~~~~~~~~~~~~~~~~~~~~~~~~~

  Error occurs in the template of component App.
```

El mensaje dice el archivo y la línea (`src/app/app.html:1:7`), y la marca `~~~` señala `[formField]`. Revisa `imports` del componente de ese HTML: ahí falta `FormField`.

**Ejemplo 2 · El arreglo**

Se importa `FormField` y se pone en `imports`.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';

@Component({
  selector: 'app-root',
  // Corregido: con FormField en imports la plantilla compila
  imports: [FormField],
  templateUrl: './app.html',
})
export class App {
  modelo = signal({ nombre: '', cantidad: 1 });
  pedido = form(this.modelo);
}
```

`src/app/app.html` queda igual que en el ejemplo 1.

Después de escribir «Ana»:

```resultado
<input value="Ana">
<p>Ana pide 1</p>
```

`FormField` va en `imports`; `form` no, porque es una función que se usa en la clase, no en el HTML.

#### Comprueba que funciona

1. Copia el ejemplo 1 (con `imports: []`) y ejecuta `ng build`. Debes ver: `✘ [ERROR] NG8002: Can't bind to 'formField' since it isn't a known property of 'input'.`, que señala `src/app/app.html:1:7`.
2. Agrega `FormField` al `import` y a `imports` (ejemplo 2) y ejecuta `ng build` otra vez. Debes ver: el error desaparece.
3. Con `npm start`, escribe «Ana». Debes ver: «Ana pide 1».

**Si no ves eso:** sigue NG8002 → `FormField` quedó en el `import` de arriba pero no en la lista `imports: [...]` del `@Component`. La terminal dice que `FormField` no existe → se importa de `@angular/forms/signals`, no de `@angular/forms`.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng21-form
pregunta: En Signal Forms, ¿qué función convierte un signal de modelo en un formulario?
texto: form()
texto: form
pista: Su nombre es literalmente "formulario".
paso: Todo empieza con un signal que guarda los datos (el modelo).
paso: form() lo convierte en formulario y cada propiedad pasa a ser un campo.
```

```practica
id: ng21-package
pregunta: ¿De qué paquete se importan los Signal Forms en Angular 22?
texto: @angular/forms/signals
pista: Es una subruta del paquete de formularios.
paso: Signal Forms es estable en Angular 22.
paso: Vive en @angular/forms/signals.
```

```practica
id: ng21-formfield
pregunta: ¿Qué directiva une un input con un campo del formulario en las dos direcciones?
opciones:
- [x] [formField]
- [formControl]
- formControlName
- [(ngModel)]
pista: Es la directiva propia de Signal Forms (olvidarla es el error del capítulo).
paso: [formField] enlaza el input con el campo del modelo.
paso: Lo escrito entra al modelo y los cambios del modelo vuelven al input.
```
