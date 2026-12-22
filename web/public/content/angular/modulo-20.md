# Módulo 20: Formularios reactivos

**Objetivo:** armar formularios con `FormControl`, `FormGroup` y `FormArray`, ponerles reglas con `Validators` y con validadores propios, y mostrar cada error solo cuando corresponde.

**Vienes de:** [Módulo 19: Lazy Loading y Guards](/curso/angular/19).

**Sigues con:** [Módulo 21: Signal Forms](/curso/angular/21).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

Cada ejemplo trae el código completo de cada archivo: cópialo en tu aplicación (carpeta `src/app`, capítulo 0), guarda y tu página debe verse como el resultado.

## Aprende construyendo

### Tema 1: ReactiveFormsModule y FormControl · Básico · 15 min

#### Explicación

Los **formularios reactivos** (Reactive Forms) son la forma clásica de Angular para hacer formularios: cada campo se crea en la clase, no en el HTML. Un **FormControl** es un campo: guarda su valor, sabe si está bien y avisa cuando cambia. **ReactiveFormsModule** es el paquete que trae las directivas para unirlos con el HTML, como `[formControl]`.

Los verás en casi todos los proyectos que ya existen. En el capítulo 21 conocerás **Signal Forms**, la forma nueva con signals.

#### Ejemplos

```animacion
a20-formcontrol
```

![Captura real (ejemplo 1 del tema 1), después de escribir «Ana» en el campo: la página muestra «Hola, Ana»](./figures/m20-tema1-ej1.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `FormControl` | El campo vive en la clase: valor, estado y cambios | El valor solo existiría en el HTML |
| `[formControl]` | Une el input con el control | El input no se conecta |
| `ReactiveFormsModule` | Trae `[formControl]` y compañía | `NG8002` (tema 8) |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un campo que saluda**

Un campo de texto y un párrafo que repite lo que escribes.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-root',
  // ReactiveFormsModule trae las directivas formControl, formGroup y compañía
  imports: [ReactiveFormsModule],
  templateUrl: './app.html',
})
export class App {
  // FormControl guarda el valor y el estado de un campo; aquí arranca vacío
  nombre = new FormControl('');
}
```

`src/app/app.html`

```html
<input [formControl]="nombre" />
<p>Hola, {{ nombre.value }}</p>
```

Después de escribir «Ana» en el campo:

```resultado
<input value="Ana">
<p>Hola, Ana</p>
```

`[formControl]="nombre"` une el input con el control de la clase, y `nombre.value` es lo que tiene escrito en ese momento.

**Ejemplo 2 · Cambiar el valor desde la clase**

Se agrega un botón que llena el campo sin escribir.

`src/app/app.ts` queda igual que en el ejemplo 1.

`src/app/app.html`

```html
<input [formControl]="nombre" /> <!-- [formControl] une el input con el control del componente -->
<p>Hola, {{ nombre.value }}</p>
<button (click)="nombre.setValue('Ana')">Poner Ana</button> <!-- Cambiar el valor desde código también actualiza el input -->
```

Después de tocar «Poner Ana»:

```resultado
<input value="Ana">
<p>Hola, Ana</p>
<button>Poner Ana</button>
```

`setValue` cambia el valor del control, y el input lo sigue solo: la unión funciona en las dos direcciones.

**Ejemplo 3 · Un campo de número**

Un segundo control, esta vez con un número.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  templateUrl: './app.html',
})
export class App {
  // El tipo del control se deduce del valor inicial: este guarda números
  cantidad = new FormControl(1);
}
```

`src/app/app.html`

```html
<input type="number" [formControl]="cantidad" />
<p>Unidades: {{ cantidad.value }}</p>
```

Después de cambiar el 1 por un 3:

```resultado
<input type="number" value="3">
<p>Unidades: 3</p>
```

El valor inicial (`1`) le dice a TypeScript que el control guarda números.

#### Comprueba que funciona

1. Copia el ejemplo 1, guarda y, con `npm start` encendido, abre `http://localhost:4200`. Escribe «Ana» en el campo. Debes ver: «Hola, Ana», letra por letra mientras escribes.
2. Cambia `app.html` por el del ejemplo 2, borra el campo y toca «Poner Ana». Debes ver: el campo se llena con «Ana» y el párrafo dice «Hola, Ana».
3. Cambia al ejemplo 3 y pon un 3 en el campo de número. Debes ver: «Unidades: 3».

**Si no ves eso:** `ng build` o `npm start` muestran `NG8002: Can't bind to 'formControl'` → falta `ReactiveFormsModule` en `imports` (es el error del tema 8). El párrafo no cambia al escribir → el `<input>` debe tener `[formControl]="nombre"`, con corchetes.

### Tema 2: FormGroup · Básico · 15 min

#### Explicación

Un formulario real tiene varios campos. Un **FormGroup** (grupo de controles) los reúne con un nombre cada uno, y su `value` es un objeto con todos los valores. En el HTML, `[formGroup]` va en la etiqueta `<form>` y cada input dice a qué campo pertenece con **formControlName**. El evento **(ngSubmit)** corre un método al enviar, sin recargar la página.

#### Ejemplos

```animacion
a20-formgroup
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `FormGroup` | Reúne varios controles con un nombre cada uno | Habría un suelto por campo |
| `[formGroup]` en `<form>` | Conecta el formulario con el grupo | — |
| `formControlName` | Dice a qué campo del grupo pertenece el input | `NG01055: Cannot find control` si el nombre no existe |
| `value` | Objeto con todos los valores | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Dos campos en un grupo**

Un pedido con nombre y correo.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  templateUrl: './app.html',
})
export class App {
  // FormGroup agrupa varios controles; su value es un objeto con todos
  pedido = new FormGroup({
    nombre: new FormControl(''),
    correo: new FormControl(''),
  });
}
```

`src/app/app.html`

```html
<form [formGroup]="pedido">
  <input formControlName="nombre" /> <!-- formControlName busca el control por su nombre dentro del grupo -->
  <input formControlName="correo" /> <!-- [formGroup] conecta el formulario con el grupo -->
</form>
<p>Pedido de {{ pedido.value.nombre }}</p>
<p>Te escribiremos a {{ pedido.controls.correo.value }}</p> <!-- Cada control también se puede leer por separado con controls -->
```

Después de escribir «Ana» y «ana@correo.com»:

```resultado
<input value="Ana">
<input value="ana@correo.com">
<p>Pedido de Ana</p>
<p>Te escribiremos a ana@correo.com</p>
```

`pedido.value.nombre` lee del objeto con todos los valores; `pedido.controls.correo` es el `FormControl` del correo, con todo lo del tema 1.

**Ejemplo 2 · Ver todo el valor del grupo**

Se agrega el pipe `json` para ver el objeto completo.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-root',
  // JsonPipe muestra objetos completos con | json, útil para revisar el formulario
  imports: [ReactiveFormsModule, JsonPipe],
  templateUrl: './app.html',
})
export class App {
  pedido = new FormGroup({
    nombre: new FormControl(''),
    correo: new FormControl(''),
  });
}
```

`src/app/app.html`

```html
<form [formGroup]="pedido">
  <input formControlName="nombre" />
  <input formControlName="correo" />
</form>
<p>{{ pedido.value | json }}</p> <!-- El objeto completo se actualiza con cada letra -->
```

Después de escribir «Ana» y «ana@correo.com»:

```resultado
<input value="Ana">
<input value="ana@correo.com">
<p>{ "nombre": "Ana", "correo": "ana@correo.com" }</p>
```

El pipe `json` convierte el objeto en texto. Sirve mucho mientras aprendes: ves al instante qué guarda el formulario.

**Ejemplo 3 · Enviar con (ngSubmit)**

Se agrega un botón que envía el pedido y un mensaje.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  templateUrl: './app.html',
})
export class App {
  pedido = new FormGroup({
    nombre: new FormControl(''),
    correo: new FormControl(''),
  });
  mensaje = signal('');

  // Se llama al enviar el formulario, no con cada letra
  enviar() {
    this.mensaje.set('Pedido recibido para ' + this.pedido.value.nombre);
  }
}
```

`src/app/app.html`

```html
<form [formGroup]="pedido" (ngSubmit)="enviar()"> <!-- ngSubmit se dispara al enviar (botón o Enter) sin recargar la página -->
  <input formControlName="nombre" />
  <input formControlName="correo" />
  <button>Enviar</button> <!-- Un botón dentro del form es de tipo submit por defecto -->
</form>
<p>{{ mensaje() }}</p>
```

Después de escribir «Ana» y tocar «Enviar»:

```resultado
<input value="Ana">
<input value="">
<button>Enviar</button>
<p>Pedido recibido para Ana</p>
```

Un `<button>` dentro de un `<form>` envía el formulario. `(ngSubmit)` atrapa ese envío y corre `enviar()` sin recargar la página.

#### Comprueba que funciona

1. Copia el ejemplo 1 y escribe «Ana» y «ana@correo.com». Debes ver: «Pedido de Ana» y «Te escribiremos a ana@correo.com».
2. Cambia al ejemplo 2 y escribe lo mismo. Debes ver: `{ "nombre": "Ana", "correo": "ana@correo.com" }`.
3. Cambia al ejemplo 3, escribe «Ana» y toca «Enviar». Debes ver: «Pedido recibido para Ana», sin que la página se recargue.

4. **Rompe y comprueba · 2 min:** en el ejemplo 1 escribe `formControlName="correos"` (con s), guarda y abre la consola (F12). Debes ver: la página en blanco y `` NG01055: Cannot find control with path: 'correos'. Controls that do exist at this level: nombre, correo ``. El nombre debe ser igual al del grupo. Vuelve a `correo`.

**Si no ves eso:** la consola (F12) dice que no encuentra un control con ese nombre → el `formControlName` del HTML no es igual al de la clase (`nombre`, `correo`). En el paso 3 la página se recarga y el mensaje no aparece → falta `ReactiveFormsModule` en `imports` o el `(ngSubmit)` no está en la etiqueta `<form>`.

### Tema 3: FormBuilder y NonNullableFormBuilder · Básico · 15 min

#### Explicación

Escribir `new FormControl` muchas veces cansa. **FormBuilder** es un servicio que crea grupos y controles con menos código: `fb.group({ nombre: 'Pan de bono' })`. Con FormBuilder, `reset()` deja los campos en `null`. **NonNullableFormBuilder** crea controles que nunca son `null`: al limpiar vuelven a su valor inicial, y TypeScript sabe que el valor siempre es texto.

#### Ejemplos

```animacion
a20-formbuilder
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `FormBuilder` | Crea grupos y controles con menos código | `new FormControl` repetido muchas veces |
| `NonNullableFormBuilder` | `reset()` vuelve al valor inicial, no a `null` | Tras `reset()` llegan `null` inesperados |


Más ejemplos, de a un escalón:

**Ejemplo 1 · FormBuilder: limpiar deja null**

Un grupo creado con `fb.group` y un botón que lo limpia.

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule, JsonPipe],
  templateUrl: './app.html',
})
export class App {
  // FormBuilder crea grupos con menos código
  private fb = inject(FormBuilder);
  // Con el FormBuilder normal, reset() deja el campo en null, no en el valor inicial
  pedido = this.fb.group({ nombre: 'Pan de bono' });
}
```

`src/app/app.html`

```html
<form [formGroup]="pedido">
  <input formControlName="nombre" />
</form>
<button (click)="pedido.reset()">Limpiar</button> <!-- reset() limpia el formulario; con este builder el valor queda en null -->
<p>{{ pedido.value | json }}</p>
```

Después de tocar «Limpiar»:

```resultado
<input value="">
<button>Limpiar</button>
<p>{ "nombre": null }</p>
```

`fb.group({ nombre: 'Pan de bono' })` hace lo mismo que `new FormGroup({ nombre: new FormControl('Pan de bono') })`, y `reset()` lo deja en `null`.

**Ejemplo 2 · NonNullableFormBuilder: limpiar vuelve al inicio**

Solo cambia el servicio que se pide con `inject`.

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule, JsonPipe],
  templateUrl: './app.html',
})
export class App {
  // NonNullableFormBuilder: reset() vuelve al valor inicial y los tipos no incluyen null
  private fb = inject(NonNullableFormBuilder);
  pedido = this.fb.group({ nombre: 'Pan de bono' });
}
```

`src/app/app.html` queda igual que en el ejemplo 1.

Después de escribir «Mantecada» y tocar «Limpiar»:

```resultado
<input value="Pan de bono">
<button>Limpiar</button>
<p>{ "nombre": "Pan de bono" }</p>
```

El campo vuelve a «Pan de bono», su valor inicial. Por eso en este capítulo usamos `NonNullableFormBuilder`.

**Ejemplo 3 · Un campo con valor y reglas**

Cuando un campo lleva reglas, se escribe como lista: primero el valor inicial y luego la regla.

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  templateUrl: './app.html',
})
export class App {
  private fb = inject(NonNullableFormBuilder);
  pedido = this.fb.group({
    // [valor inicial, validadores]: required exige que el campo no esté vacío
    nombre: ['', Validators.required],
  });
}
```

`src/app/app.html`

```html
<form [formGroup]="pedido">
  <input formControlName="nombre" />
</form>
<p>¿Está bien? {{ pedido.valid }}</p> <!-- valid es true solo si todos los validadores del grupo pasan -->
```

Al abrir la página, con el campo vacío:

```resultado
<input value="">
<p>¿Está bien? false</p>
```

`Validators.required` exige que el campo no esté vacío. Al escribir algo, el párrafo cambia a `true`. Las reglas son el tema 4.

#### Comprueba que funciona

1. Copia el ejemplo 1 y toca «Limpiar». Debes ver: el campo vacío y `{ "nombre": null }`.
2. Cambia `app.ts` por el del ejemplo 2, escribe «Mantecada» y toca «Limpiar». Debes ver: el campo vuelve a «Pan de bono» y `{ "nombre": "Pan de bono" }`.
3. Cambia al ejemplo 3. Debes ver al abrir: «¿Está bien? false». Escribe algo: debe cambiar a `true`.

**Si no ves eso:** sale `null` en el paso 2 → el `inject` sigue pidiendo `FormBuilder`; debe ser `NonNullableFormBuilder`, también en el `import`. La terminal dice que no encuentra la tubería `json` → falta `JsonPipe` en `imports`.

### Tema 4: Validators · Básico · 20 min

#### Explicación

Un **validador** (validator) es una regla que revisa el valor de un campo. **Validators** trae las de siempre: `required` (obligatorio), `email` (forma de correo), `minLength(3)` (mínimo 3 letras) y `pattern` (debe cumplir un patrón). Cada control tiene `valid`, `invalid` y `errors`, y el grupo es inválido si algún campo lo es.

#### Ejemplos

```animacion
a20-validators
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `Validators.required` | El campo es obligatorio | Se podría pedir sin nombre |
| `Validators.email` / `minLength` / `pattern` | Reglas de forma del valor | — |
| `errors` | Objeto con lo que falló (o `null`) | — |
| `form.valid` | `true` solo si todos los campos cumplen | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Ver qué regla falló**

Un nombre obligatorio y sus errores en pantalla.

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule, JsonPipe],
  templateUrl: './app.html',
})
export class App {
  private fb = inject(NonNullableFormBuilder);
  cliente = this.fb.group({
    // Validador de obligatorio sobre el nombre
    nombre: ['', Validators.required],
  });
}
```

`src/app/app.html`

```html
<form [formGroup]="cliente">
  <input formControlName="nombre" />
</form>
<p>Errores: {{ cliente.controls.nombre.errors | json }}</p> <!-- errors trae un objeto con cada regla que falla, o null si todo está bien -->
```

Al abrir la página, con el campo vacío:

```resultado
<input value="">
<p>Errores: { "required": true }</p>
```

`errors` es un objeto con una entrada por cada regla que falla. Al escribir «Ana» pasa a `null`: no hay errores.

**Ejemplo 2 · Dos reglas en el mismo campo**

Se agrega `minLength(3)`. Varias reglas van dentro de una lista.

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule, JsonPipe],
  templateUrl: './app.html',
})
export class App {
  private fb = inject(NonNullableFormBuilder);
  cliente = this.fb.group({
    // Varios validadores van en una lista; minLength exige al menos 3 letras
    nombre: ['', [Validators.required, Validators.minLength(3)]],
  });
}
```

`src/app/app.html` queda igual que en el ejemplo 1.

Después de escribir «An»:

```resultado
<input value="An">
<p>Errores: { "minlength": { "requiredLength": 3, "actualLength": 2 } }</p>
```

El error trae datos: pide 3 letras (`requiredLength`) y hay 2 (`actualLength`).

**Ejemplo 3 · Un celular con pattern**

Se agrega un celular: un 3 y nueve dígitos más.

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule, JsonPipe],
  templateUrl: './app.html',
})
export class App {
  private fb = inject(NonNullableFormBuilder);
  cliente = this.fb.group({
    nombre: ['', [Validators.required, Validators.minLength(3)]],
    // pattern con expresión regular: un 3 y 9 dígitos más (celular colombiano)
    celular: ['', Validators.pattern(/^3\d{9}$/)],
  });
}
```

`src/app/app.html`

```html
<form [formGroup]="cliente">
  <input formControlName="nombre" />
  <input formControlName="celular" />
</form>
<p>Errores del celular: {{ cliente.controls.celular.errors | json }}</p>
<p>¿Se puede pedir? {{ cliente.valid }}</p> <!-- El grupo es válido solo si nombre y celular pasan sus reglas -->
```

Después de escribir «Ana» y el celular «123»:

```resultado
<input value="Ana">
<input value="123">
<p>Errores del celular: { "pattern": { "requiredPattern": "/^3\\d{9}$/", "actualValue": "123" } }</p>
<p>¿Se puede pedir? false</p>
```

Con «3001234567» el celular queda en `null` y el grupo en `true`. Como el celular no lleva `required`, vacío también es válido.

#### Comprueba que funciona

1. Copia el ejemplo 1. Debes ver al abrir: «Errores: { "required": true }». Escribe «Ana»: debe cambiar a «Errores: null».
2. Cambia `app.ts` por el del ejemplo 2 y escribe «An». Debes ver: `{ "minlength": { "requiredLength": 3, "actualLength": 2 } }`.
3. Cambia al ejemplo 3, escribe «Ana» y el celular «123». Debes ver: el error `pattern` del celular y «¿Se puede pedir? false». Cambia el celular por «3001234567»: debe decir `true`.

**Si no ves eso:** `minLength` no aparece → las dos reglas deben ir dentro de una lista: `['', [Validators.required, Validators.minLength(3)]]`. El celular correcto sigue con error → el patrón debe ser `/^3\d{9}$/`, con `^` y `$`, y el número no puede tener espacios.

### Tema 5: Mostrar errores: touched, invalid y hasError · Básico · 15 min

#### Explicación

Un mensaje de error que sale apenas abre la página regaña a alguien que todavía no ha escrito. **touched** (tocado) es `true` cuando la persona entró al campo y salió. Con `touched && invalid` el mensaje espera su turno. **hasError('email')** pregunta por una regla en particular, para mostrar el mensaje exacto.

#### Ejemplos

```animacion
a20-errores
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `touched` | La persona entró al campo y salió | El regaño saldría antes de escribir |
| `touched && invalid` | El mensaje espera su turno | — |
| `hasError('email')` | Pregunta por una regla concreta | Un solo mensaje genérico para todo |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El mensaje que regaña antes de tiempo**

Un correo obligatorio con un mensaje que solo mira `invalid`.

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  templateUrl: './app.html',
})
export class App {
  private fb = inject(NonNullableFormBuilder);
  cliente = this.fb.group({
    // email revisa que el texto tenga forma de correo
    correo: ['', [Validators.required, Validators.email]],
  });
}
```

`src/app/app.html`

```html
<form [formGroup]="cliente">
  <input formControlName="correo" />
  @if (cliente.controls.correo.invalid) { <!-- Problema: el aviso sale de inmediato, antes de que el usuario escriba nada -->
    <p>Revisa el correo</p>
  }
</form>
```

Al abrir la página, sin haber tocado nada:

```resultado
<input value="">
<p>Revisa el correo</p>
```

El campo vacío ya es inválido, así que el mensaje sale antes de que la persona escriba.

**Ejemplo 2 · Esperar a touched**

Solo cambia la condición del `@if`.

`src/app/app.ts` queda igual que en el ejemplo 1.

`src/app/app.html`

```html
<form [formGroup]="cliente">
  <input formControlName="correo" />
  @if (cliente.controls.correo.touched && cliente.controls.correo.invalid) { <!-- touched se vuelve true cuando el campo pierde el foco: el aviso espera a que el usuario pase por él -->
    <p>Revisa el correo</p>
  }
</form>
```

Al abrir la página no hay mensaje. Después de hacer clic en el campo y luego afuera, sin escribir:

```resultado
<input value="">
<p>Revisa el correo</p>
```

Salir del campo lo marca como `touched`; ahí sí tiene sentido avisar.

**Ejemplo 3 · Un mensaje por cada regla**

Dentro del `@if`, `hasError` elige el mensaje.

`src/app/app.ts` queda igual que en el ejemplo 1.

`src/app/app.html`

```html
<form [formGroup]="cliente">
  <input formControlName="correo" />
  @if (cliente.controls.correo.touched && cliente.controls.correo.invalid) {
    @if (cliente.controls.correo.hasError('required')) { <!-- hasError pregunta por una regla concreta para mostrar un mensaje a la medida -->
      <p>El correo es obligatorio</p>
    }
    @if (cliente.controls.correo.hasError('email')) {
      <p>Correo no válido</p>
    }
  }
</form>
```

Después de escribir «ana@» y salir del campo:

```resultado
<input value="ana@">
<p>Correo no válido</p>
```

Vacío diría «El correo es obligatorio»; con «ana@correo.com» no sale ningún mensaje.

#### Comprueba que funciona

1. Copia el ejemplo 1. Debes ver al abrir, sin tocar nada: «Revisa el correo».
2. Cambia `app.html` por el del ejemplo 2 y recarga. Debes ver: ningún mensaje. Haz clic en el campo y luego afuera: debe aparecer «Revisa el correo».
3. Cambia `app.html` por el del ejemplo 3, escribe «ana@» y sal del campo. Debes ver: «Correo no válido». Con «ana@correo.com» no debe salir ningún mensaje.

**Si no ves eso:** en el paso 2 el mensaje no aparece al salir → hiciste clic dentro del campo pero no afuera: `touched` cambia solo cuando el campo pierde el foco. Con «ana@» no sale ningún mensaje → falta `Validators.email` en la lista de reglas del correo.

### Tema 6: FormArray · Intermedio · 20 min

#### Explicación

A veces no se sabe cuántos campos habrá: un pedido puede tener uno o diez productos. Un **FormArray** es una lista de controles que crece y se encoge. `push` agrega un control al final y `removeAt(i)` quita el de la posición `i`. En el HTML, `formArrayName` señala la lista y cada input usa su posición: `[formControlName]="$index"`.

#### Ejemplos

```animacion
a20-formarray
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `FormArray` | Lista de controles que crece y se encoge | Habría que saber cuántos campos hay |
| `push` / `removeAt(i)` | Agrega al final o quita el de la posición | — |
| `[formControlName]="$index"` | Cada control se identifica por su posición | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Una lista con un producto**

Un pedido cuya lista de productos empieza con Pan de bono.

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  templateUrl: './app.html',
})
export class App {
  private fb = inject(NonNullableFormBuilder);
  pedido = this.fb.group({
    // FormArray: lista de controles que puede crecer o achicarse
    productos: this.fb.array(['Pan de bono']),
  });
}
```

`src/app/app.html`

```html
<form [formGroup]="pedido">
  <div formArrayName="productos"> <!-- formArrayName apunta al arreglo dentro del grupo -->
    @for (producto of pedido.controls.productos.controls; track producto) {
      <input [formControlName]="$index" /> <!-- Cada control del arreglo se identifica por su posición -->
    }
  </div>
</form>
<p>Productos: {{ pedido.controls.productos.length }}</p>
```

Al abrir la página:

```resultado
<input value="Pan de bono">
<p>Productos: 1</p>
```

`@for` pinta un input por cada control de la lista, y `$index` (0, 1, 2…) le dice a cada input cuál le toca.

**Ejemplo 2 · Agregar con push**

Se agrega un método y un botón que suman un producto vacío.

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  templateUrl: './app.html',
})
export class App {
  private fb = inject(NonNullableFormBuilder);
  pedido = this.fb.group({
    productos: this.fb.array(['Pan de bono']),
  });

  agregar() {
    // push agrega un control vacío al final de la lista
    this.pedido.controls.productos.push(this.fb.control(''));
  }
}
```

`src/app/app.html`

```html
<form [formGroup]="pedido">
  <div formArrayName="productos">
    @for (producto of pedido.controls.productos.controls; track producto) {
      <input [formControlName]="$index" />
    }
  </div>
</form>
<button (click)="agregar()">Agregar producto</button>
<p>Productos: {{ pedido.controls.productos.length }}</p>
<p>{{ pedido.value.productos }}</p> <!-- value del arreglo es la lista de textos escritos -->
```

Después de tocar «Agregar producto» y escribir «Almojábana» en el campo nuevo:

```resultado
<input value="Pan de bono">
<input value="Almojábana">
<button>Agregar producto</button>
<p>Productos: 2</p>
<p>Pan de bono,Almojábana</p>
```

`push` pone el control nuevo al final de la lista, y `@for` pinta su input.

**Ejemplo 3 · Quitar con removeAt**

Cada producto tiene su botón «Quitar».

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  templateUrl: './app.html',
})
export class App {
  private fb = inject(NonNullableFormBuilder);
  pedido = this.fb.group({
    productos: this.fb.array(['Pan de bono']),
  });

  agregar() {
    this.pedido.controls.productos.push(this.fb.control(''));
  }

  // removeAt quita el control de esa posición
  quitar(i: number) {
    this.pedido.controls.productos.removeAt(i);
  }
}
```

`src/app/app.html`

```html
<form [formGroup]="pedido">
  <div formArrayName="productos">
    @for (producto of pedido.controls.productos.controls; track producto) {
      <input [formControlName]="$index" />
      <button type="button" (click)="quitar($index)">Quitar</button> <!-- type="button": sin él, el botón enviaría el formulario -->
    }
  </div>
</form>
<button (click)="agregar()">Agregar producto</button>
<p>Productos: {{ pedido.controls.productos.length }}</p>
<p>{{ pedido.value.productos }}</p>
```

Después de agregar «Almojábana» y tocar el primer «Quitar»:

```resultado
<input value="Almojábana">
<button>Quitar</button>
<button>Agregar producto</button>
<p>Productos: 1</p>
<p>Almojábana</p>
```

`type="button"` evita que «Quitar» envíe el formulario: solo corre `quitar($index)`.

#### Comprueba que funciona

1. Copia el ejemplo 1. Debes ver: un campo con «Pan de bono» y «Productos: 1».
2. Cambia al ejemplo 2, toca «Agregar producto» y escribe «Almojábana» en el campo nuevo. Debes ver: «Productos: 2» y «Pan de bono,Almojábana».
3. Cambia al ejemplo 3, agrega «Almojábana» y toca el primer «Quitar». Debes ver: solo el campo «Almojábana», «Productos: 1» y «Almojábana».

**Si no ves eso:** la consola (F12) dice que no encuentra un control → falta `formArrayName="productos"` en el `<div>` o el input no usa `[formControlName]="$index"`. «Quitar» recarga la página → al botón le falta `type="button"`.

### Tema 7: Validadores propios tipados: ValidatorFn · Intermedio · 20 min

#### Explicación

Cuando ninguna regla de `Validators` sirve, escribes la tuya. Un **ValidatorFn** es una función que recibe el control (`AbstractControl`) y devuelve `null` si todo está bien, o un objeto **ValidationErrors** con el nombre del error. Ese nombre es el que luego preguntas con `hasError`. Escribir los tipos hace que TypeScript revise que la función tenga la forma correcta.

#### Ejemplos

```animacion
a20-validador-propio
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ValidatorFn` | Tu propia regla como función | Solo las reglas de `Validators` |
| `null` o `ValidationErrors` | Bien, o un objeto con el nombre del error | — |
| Datos dentro del error | Permiten armar un mensaje claro | «Máximo 24» sin decir cuánto pediste |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Una nota que no puede ser solo espacios**

`Validators.required` acepta «   », porque no está vacío. Esta regla propia no.

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, ValidatorFn } from '@angular/forms';

// Validador propio: recibe el control y devuelve null si está bien o un objeto con el error
export const noSoloEspacios: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const texto = control.value as string;
  // Error si el texto no está vacío pero solo tiene espacios
  return texto.length > 0 && texto.trim() === '' ? { soloEspacios: true } : null;
};

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  templateUrl: './app.html',
})
export class App {
  private fb = inject(NonNullableFormBuilder);
  pedido = this.fb.group({
    nota: ['', noSoloEspacios],
  });
}
```

`src/app/app.html`

```html
<form [formGroup]="pedido">
  <input formControlName="nota" />
</form>
@if (pedido.controls.nota.hasError('soloEspacios')) { <!-- Se pregunta por la clave que devolvió el validador propio -->
  <p>La nota no puede ser solo espacios</p>
}
```

Después de escribir tres espacios:

```resultado
<input value=" ">
<p>La nota no puede ser solo espacios</p>
```

`trim()` quita los espacios de los extremos: si no queda nada, la función devuelve `{ soloEspacios: true }`, y `hasError('soloEspacios')` lo encuentra.

**Ejemplo 2 · Un validador que recibe un número**

Una función que recibe el máximo y devuelve el validador; el error lleva los datos para el mensaje.

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, ValidatorFn } from '@angular/forms';

// Fábrica de validadores: recibe el límite y devuelve el validador
export function maximo(max: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null =>
    // El error lleva datos para armar un mensaje claro
    control.value > max ? { maximo: { max, actual: control.value } } : null;
}

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  templateUrl: './app.html',
})
export class App {
  private fb = inject(NonNullableFormBuilder);
  pedido = this.fb.group({
    cantidad: [1, maximo(24)],
  });
}
```

`src/app/app.html`

```html
<form [formGroup]="pedido">
  <input type="number" formControlName="cantidad" />
</form>
@if (pedido.controls.cantidad.errors?.['maximo']; as e) { <!-- «as e» guarda los datos del error para mostrarlos -->
  <p>Máximo {{ e.max }} unidades (pediste {{ e.actual }})</p>
}
```

Después de cambiar la cantidad a 30:

```resultado
<input type="number" value="30">
<p>Máximo 24 unidades (pediste 30)</p>
```

`maximo(24)` crea una regla nueva con el 24 adentro; con otra cantidad, `maximo(12)` sirve igual.

#### Comprueba que funciona

1. Copia el ejemplo 1 y escribe tres espacios en el campo. Debes ver: «La nota no puede ser solo espacios».
2. Cambia al ejemplo 2 y pon 30 en la cantidad. Debes ver: «Máximo 24 unidades (pediste 30)».

**Si no ves eso:** el mensaje nunca sale → el nombre en `hasError('soloEspacios')` debe ser idéntico a la clave que devuelve la función, `{ soloEspacios: true }`. La terminal marca un error de tipos en la función → debe devolver `ValidationErrors | null`, nunca `false` ni `undefined`.

### Tema 8: El error más común: olvidar ReactiveFormsModule · Básico · 10 min

#### Explicación

`[formGroup]`, `formControlName` y `[formControl]` vienen en **ReactiveFormsModule**. Si no está en `imports` del componente, Angular no los conoce y `ng build` se detiene con el error **NG8002**: no puede enlazar una propiedad que no existe en la etiqueta.

#### Ejemplos

```animacion
a20-sin-reactive
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ReactiveFormsModule` en `imports` | El componente conoce `[formGroup]` y `formControlName` | `NG8002: Can't bind to 'formGroup'` |
| El error sale en `ng build` | Se descubre antes de abrir la página | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El error**

El formulario del tema 2, con `imports` vacío.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';

@Component({
  selector: 'app-root',
  // Error a propósito: falta ReactiveFormsModule y la plantilla no reconoce [formGroup]
  imports: [],
  templateUrl: './app.html',
})
export class App {
  pedido = new FormGroup({
    nombre: new FormControl(''),
  });
}
```

`src/app/app.html`

```html
<form [formGroup]="pedido">
  <input formControlName="nombre" /> <!-- Sin el módulo, Angular no sabe qué es formGroup y no compila -->
</form>
<p>Pedido de {{ pedido.value.nombre }}</p>
```

```salida
$ ng build
✘ [ERROR] NG8002: Can't bind to 'formGroup' since it isn't a known property of 'form'. Find more at https://next.angular.dev/errors/NG8002 [plugin angular-compiler]

    src/app/app.html:1:6:
      1 │ <form [formGroup]="pedido">
        ╵       ~~~~~~~~~~~~~~~~~~~~

  Error occurs in the template of component App.
```

Léelo por partes: `Can't bind to 'formGroup'` (no se puede enlazar `formGroup`) `since it isn't a known property of 'form'` (porque `<form>` no tiene esa propiedad). La directiva que la agrega no está importada.

**Ejemplo 2 · El arreglo**

Se importa `ReactiveFormsModule` y se pone en `imports`.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-root',
  // Corregido: con ReactiveFormsModule en imports la plantilla compila
  imports: [ReactiveFormsModule],
  templateUrl: './app.html',
})
export class App {
  pedido = new FormGroup({
    nombre: new FormControl(''),
  });
}
```

`src/app/app.html` queda igual que en el ejemplo 1.

Después de escribir «Ana»:

```resultado
<input value="Ana">
<p>Pedido de Ana</p>
```

Si ves NG8002 con `formGroup`, `formControl` o `formControlName`, revisa primero `imports` del componente de ese HTML.

#### Comprueba que funciona

1. Copia el ejemplo 1 (con `imports: []`) y ejecuta `ng build`. Debes ver: `✘ [ERROR] NG8002: Can't bind to 'formGroup' since it isn't a known property of 'form'.`, que señala `src/app/app.html:1:6`.
2. Agrega `ReactiveFormsModule` al `import` y a `imports` (ejemplo 2) y ejecuta `ng build` otra vez. Debes ver: el error desaparece.
3. Con `npm start`, escribe «Ana». Debes ver: «Pedido de Ana».

**Si no ves eso:** sigue NG8002 → lo pusiste en el `import` de arriba pero no en la lista `imports: [...]` del `@Component`: van las dos cosas. La terminal dice que no encuentra `ReactiveFormsModule` → se importa de `@angular/forms`, igual que `FormGroup`.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng20-formcontrol
pregunta: En formularios reactivos, ¿qué representa un FormControl?
opciones:
- Todo el formulario
- [x] Un solo campo (su valor, su validez y sus cambios)
- Un botón de envío
- Una ruta
pista: Es la pieza más pequeña del formulario.
paso: Un FormControl modela un único campo.
paso: Guarda su valor, sabe si es válido y avisa cuando cambia.
```

```practica
id: ng20-module
pregunta: ¿Qué módulo hay que importar para usar [formControl], [formGroup] y formControlName en el HTML?
texto: ReactiveFormsModule
pista: Olvidarlo es el error más común del capítulo.
paso: Las directivas de formularios reactivos viven en un módulo.
paso: Ese módulo es ReactiveFormsModule.
```

```practica
id: ng20-submit
pregunta: ¿Qué evento del <form> ejecuta un método al enviar, SIN recargar la página?
texto: (ngSubmit)
texto: ngSubmit
pista: Es el evento de envío propio de Angular.
paso: El envío normal de un form recarga la página.
paso: (ngSubmit)="..." corre el método sin recargar.
```
