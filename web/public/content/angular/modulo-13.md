# Módulo 13: Change Detection y Zoneless

**Objetivo:** entender cómo decide Angular cuándo actualizar la página, reconocer OnPush (el modo por defecto en Angular 22) y Eager, saber por qué ya no se usa zone.js y arreglar una página que no se actualiza.

**Vienes de:** [Módulo 12: Interoperabilidad RxJS ↔ Signals](/curso/angular/12).

**Sigues con:** [Módulo 14: Inyección de dependencias moderna](/curso/angular/14).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

Cada ejemplo trae el código completo de cada archivo: cópialo en tu aplicación (carpeta `src/app`, capítulo 0), guarda y tu página debe verse como el resultado.

## Aprende construyendo

### Tema 1: Detección de cambios (change detection) · Básico · 15 min

#### Explicación

Cambiar un dato en la clase no cambia la página por sí solo. La **detección de cambios** (change detection) es el trabajo de Angular de revisar las plantillas, comparar cada `{{ }}` con su valor actual y escribir en la página lo que cambió. La pregunta de este capítulo es: ¿cuándo decide Angular revisar un componente?

#### Ejemplos

```animacion
a13-deteccion
```

![Captura real (ejemplo 1 del tema 1), después de tocar «Sumar» tres veces: la página muestra «Sumar · Clics: 3»](./figures/m13-tema1-ej1.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Detección de cambios | Revisa la plantilla y escribe en la página lo que cambió | Cambiar un dato no cambiaría nada en pantalla |
| `{{ clics }}` | Lugar de la plantilla que Angular compara con el valor actual | El número no se vería |
| `(click)="sumar()"` | El evento ejecuta el método y hace revisar el componente | El botón no haría nada |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un contador con un dato normal**

`clics` es un número normal, no un signal. Cada clic le suma 1.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Dato normal, no signal: Angular lo revisa cuando algo le pide revisar el componente
  clics = 0;

  // Un evento de la plantilla (el clic) hace que Angular revise este componente
  sumar() {
    this.clics++;
  }
}
```

`src/app/app.html`

```html
<button (click)="sumar()">Sumar</button>
<p>Clics: {{ clics }}</p>
```

Después de tocar «Sumar» tres veces:

```resultado
<button>Sumar</button>
<p>Clics: 3</p>
```

El clic ocurrió en la plantilla de este componente, así que Angular lo revisó, vio que `{{ clics }}` cambió y escribió el número nuevo.

**Ejemplo 2 · Un segundo botón**

Un método más que resta.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  clics = 0;

  sumar() {
    this.clics++;
  }

  // Cada botón con evento hace revisar el componente después de su clic
  restar() {
    this.clics--;
  }
}
```

`src/app/app.html`

```html
<button (click)="sumar()">Sumar</button>
<button (click)="restar()">Restar</button>
<!-- Se actualiza tras cada clic porque el evento marca el componente para revisión -->
<p>Clics: {{ clics }}</p>
```

Después de tocar «Sumar» dos veces y «Restar» una:

```resultado
<button>Sumar</button>
<button>Restar</button>
<p>Clics: 1</p>
```

Cualquier evento de la plantilla hace revisar el componente: el número sube o baja al instante.

#### Comprueba que funciona

1. Copia el ejemplo 1, guarda y, con `npm start` encendido, abre `http://localhost:4200`. Toca «Sumar» tres veces. Debes ver: «Clics: 3».
2. Cambia al ejemplo 2, guarda, toca «Sumar» dos veces y «Restar» una. Debes ver: «Clics: 1», y el número cambia en el mismo instante de cada clic.

3. **Rompe y comprueba · 2 min:** en el ejemplo 1 quita los paréntesis: `(click)="sumar"`, guarda y toca «Sumar» tres veces. Debes ver: «Clics: 0» y ningún error. Sin paréntesis la plantilla solo nombra el método, no lo ejecuta. Vuelve a `(click)="sumar()"`.

**Si no ves eso:** el botón no hace nada → el nombre en `(click)="sumar()"` no coincide con el método de la clase (mayúsculas incluidas). Sale «Clics:» sin número → en la plantilla escribiste `{{ clic }}` u otro nombre distinto de `clics`.

### Tema 2: ChangeDetectionStrategy.OnPush · Intermedio · 20 min

#### Explicación

La **estrategia de detección de cambios** (`ChangeDetectionStrategy`) dice cuándo se revisa un componente. Con **OnPush**, Angular lo revisa solo si hubo un evento en su plantilla (un clic), si cambió un signal que su plantilla lee, si cambió uno de sus inputs o si alguien llamó `markForCheck()`. En Angular 22.3 un componente sin `changeDetection` ya se comporta así: OnPush es el modo por defecto (lo comprobamos en las pruebas).

#### Ejemplos

```animacion
a13-onpush
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ChangeDetectionStrategy` | Dice cuándo se revisa un componente | — |
| `OnPush` | Revisa solo tras eventos, signals, inputs o `markForCheck()` | Con el modo viejo se revisaría todo, todo el tiempo |
| `setTimeout` | Cambia el dato más tarde, sin avisar a Angular | — |
| El clic en «Sumar» | Evento de la plantilla: obliga a revisar el componente | El «Listo» guardado nunca se vería |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un dato que cambia con setTimeout**

`setTimeout` cambia el mensaje a «Listo» después de 1000 milisegundos (1 segundo). No escribimos `changeDetection`.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Dato normal que cambia sin que Angular se entere
  mensaje = 'Cargando…';
  clics = 0;

  constructor() {
    // setTimeout no avisa a Angular: el «Listo» queda guardado pero no se ve hasta otro clic
    setTimeout(() => this.mensaje = 'Listo', 1000);
  }

  sumar() {
    this.clics++;
  }
}
```

`src/app/app.html`

```html
<!-- Muestra «Cargando…» hasta que un clic hace revisar el componente -->
<p>Pedido: {{ mensaje }}</p>
<button (click)="sumar()">Sumar</button>
<p>Clics: {{ clics }}</p>
```

A los 2 segundos sigue diciendo «Pedido: Cargando…». Después de tocar «Sumar»:

```resultado
<p>Pedido: Listo</p>
<button>Sumar</button>
<p>Clics: 1</p>
```

Un `setTimeout` no le pide a Angular que revise nada. El clic en la plantilla sí: Angular revisó el componente y apareció el «Listo» que ya estaba guardado.

**Ejemplo 2 · Escribir OnPush explícito**

El mismo componente, con la estrategia escrita.

`src/app/app.html` queda igual que en el ejemplo 1.

`src/app/app.ts`

```ts
import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  // OnPush escrito a mano: es lo mismo que el valor por defecto en Angular 22
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  mensaje = 'Cargando…';
  clics = 0;

  constructor() {
    setTimeout(() => this.mensaje = 'Listo', 1000);
  }

  sumar() {
    this.clics++;
  }
}
```

Igual que antes: a los 2 segundos, «Cargando…»; después de tocar «Sumar»:

```resultado
<p>Pedido: Listo</p>
<button>Sumar</button>
<p>Clics: 1</p>
```

Escribirlo o no da lo mismo en Angular 22.

#### Comprueba que funciona

1. Copia el ejemplo 1 (sin `changeDetection`), guarda y abre la página. Espera 2 segundos sin tocar nada. Debes ver: «Pedido: Cargando…», aunque el `setTimeout` ya cambió el dato.
2. Toca «Sumar». Debes ver: «Pedido: Listo» y «Clics: 1» al mismo tiempo: el clic hizo revisar el componente.
3. Cambia al ejemplo 2 (con `ChangeDetectionStrategy.OnPush` escrito), guarda y repite. Debes ver: exactamente lo mismo, «Cargando…» hasta el clic y luego «Pedido: Listo».

**Si no ves eso:** aparece «Listo» solo, sin tocar nada → tu proyecto viene de una versión vieja: usa zone.js (`provideZoneChangeDetection()` en `app.config.ts`) y el componente tiene `ChangeDetectionStrategy.Eager`. Crea el proyecto con `ng new` de Angular 22 (revisa la versión con `ng version`). Tocaste antes del segundo → recarga con F5 y espera los 2 segundos completos antes del clic.

### Tema 3: ChangeDetectionStrategy.Eager · Intermedio · 15 min

#### Explicación

Con **Eager** (ansioso), Angular revisa el componente cada vez que revisa la página, aunque ese componente no haya cambiado: es el comportamiento de las versiones anteriores a la 22. Se escribe `changeDetection: ChangeDetectionStrategy.Eager`. Revisar de más gasta trabajo, por eso en código nuevo se deja el modo por defecto y se usan signals.

#### Ejemplos

```animacion
a13-eager
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Componente hijo (`Aviso`) | Tiene su propia revisión, aparte de la del padre | — |
| `ChangeDetectionStrategy.Eager` | Revisa el hijo cada vez que se revisa el padre | Sin él (OnPush), el hijo se salta |
| `ChangeDetectionStrategy.Default` | Nombre viejo de Eager, obsoleto en Angular 22 | — |
| `imports: [Aviso]` | Le dice a `App` que puede usar `<app-aviso />` | La línea «Pedido» no aparece |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un hijo OnPush y un botón del padre**

El aviso ahora es un componente aparte; el botón está en `App`.

`src/app/aviso.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-aviso',
  // Hijo OnPush por defecto: solo se revisa si cambian sus inputs, sus eventos o sus signals
  template: `<p>Pedido: {{ mensaje }}</p>`,
})
export class Aviso {
  mensaje = 'Cargando…';

  constructor() {
    // Este cambio no dispara revisión del hijo
    setTimeout(() => this.mensaje = 'Listo', 1000);
  }
}
```

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { Aviso } from './aviso';

@Component({
  imports: [Aviso],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // El signal del padre: tocar el botón revisa App, no Aviso
  n = signal(0);
}
```

`src/app/app.html`

```html
<app-aviso />
<!-- Este clic revisa App; Aviso (OnPush) se salta porque no cambió nada suyo -->
<button (click)="n.set(n() + 1)">Otro botón</button>
<p>Otro: {{ n() }}</p>
```

Después de esperar 2 segundos y tocar «Otro botón»:

```resultado
<p>Pedido: Cargando…</p>
<button>Otro botón</button>
<p>Otro: 1</p>
```

El clic hizo revisar `App`, pero `Aviso` es OnPush y no cambió nada suyo: Angular se lo saltó y sigue en «Cargando…».

**Ejemplo 2 · El mismo hijo con Eager**

Solo cambia `aviso.ts`: se agrega `changeDetection: ChangeDetectionStrategy.Eager`.

`src/app/app.ts` y `src/app/app.html` quedan igual que en el ejemplo 1.

`src/app/aviso.ts`

```ts
import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-aviso',
  // Eager: el hijo se revisa cada vez que se revisa el padre, como en las versiones viejas
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<p>Pedido: {{ mensaje }}</p>`,
})
export class Aviso {
  mensaje = 'Cargando…';

  constructor() {
    setTimeout(() => this.mensaje = 'Listo', 1000);
  }
}
```

A los 2 segundos todavía dice «Cargando…». Después de tocar «Otro botón»:

```resultado
<p>Pedido: Listo</p>
<button>Otro botón</button>
<p>Otro: 1</p>
```

Un componente Eager se revisa cada vez que Angular revisa la página, aunque nada suyo haya cambiado.

Si ves `changeDetection: ChangeDetectionStrategy.Eager` en todos los componentes de un proyecto, viene de `ng update`: al pasar de Angular 21 a 22 la agrega para que nada deje de actualizarse. En código más viejo verás `ChangeDetectionStrategy.Default`: en Angular 22 vale lo mismo que `Eager` y está marcado como obsoleto (deprecated). En código nuevo, ninguno de los dos: deja el modo por defecto y usa signals.

#### Comprueba que funciona

1. Copia el ejemplo 1 (`aviso.ts`, `app.ts` y `app.html`), guarda, espera 2 segundos y toca «Otro botón». Debes ver: «Pedido: Cargando…» y «Otro: 1»: Angular se saltó el aviso.
2. Cambia `aviso.ts` por el del ejemplo 2 (con `Eager`), guarda, espera 2 segundos y toca «Otro botón». Debes ver: «Pedido: Listo» y «Otro: 1».

3. **Rompe y comprueba · 2 min:** en el ejemplo 2 borra la línea `changeDetection: ChangeDetectionStrategy.Eager,`, guarda, espera 2 segundos y toca «Otro botón». Debes ver: «Pedido: Cargando…» y «Otro: 1»: sin esa línea el hijo vuelve al modo por defecto (OnPush) y Angular se lo salta. Vuelve a poner la línea.

**Si no ves eso:** no aparece la línea «Pedido» → falta `imports: [Aviso]` en `app.ts` o el selector en `app.html` no es `<app-aviso />`. Sigue «Cargando…» con Eager → no guardaste `aviso.ts` o falta `ChangeDetectionStrategy` en su `import`.

### Tema 4: Zoneless: provideZonelessChangeDetection() · Básico · 10 min

#### Explicación

**Zoneless** (sin zona) significa que Angular funciona sin la librería **zone.js**. Desde Angular 21 es el modo por defecto, y `ng new` en 22.3 ya no instala zone.js. `provideZonelessChangeDetection()` todavía existe y se pone en `app.config.ts`, pero en un proyecto nuevo no hace falta: lo verás en proyectos que lo activaron cuando era opcional.

#### Ejemplos

```animacion
a13-zoneless
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Zoneless | Angular funciona sin zone.js | — |
| `provideZonelessChangeDetection()` | Pide el modo sin zone.js de forma explícita | Nada: los proyectos nuevos ya lo son |
| `import { … } from '@angular/core'` | Trae la función para poder usarla en `providers` | `TS2304: Cannot find name` |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Agregar provideZonelessChangeDetection()**

El contador del tema 1, con una línea más en `app.config.ts`.

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Explícito pero innecesario: los proyectos nuevos ya son zoneless
    provideZonelessChangeDetection(),
    provideRouter(routes)
  ]
};
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Mismo contador del tema 1, para comprobar que nada cambia
  clics = 0;

  sumar() {
    this.clics++;
  }
}
```

`src/app/app.html`

```html
<button (click)="sumar()">Sumar</button>
<p>Clics: {{ clics }}</p>
```

Después de tocar «Sumar» tres veces:

```resultado
<button>Sumar</button>
<p>Clics: 3</p>
```

Compila sin errores y se comporta exactamente igual que sin la línea: el proyecto ya era zoneless.

#### Comprueba que funciona

1. Agrega `provideZonelessChangeDetection()` a `app.config.ts` como en el ejemplo, guarda y abre la página. Toca «Sumar» tres veces. Debes ver: «Clics: 3», igual que sin la línea.
2. Ejecuta `ng build`. Debes ver: compila sin ningún `[ERROR]`.

3. **Rompe y comprueba · 2 min:** en el ejemplo quita `provideZonelessChangeDetection` del `import` de la primera línea (deja la de `providers`) y ejecuta `ng build`. Debes ver: `TS2304: Cannot find name 'provideZonelessChangeDetection'.` Todo lo que se usa debe importarse. Vuelve a ponerlo en el `import`.

**Si no ves eso:** la terminal marca que no encuentra `provideZonelessChangeDetection` → falta en el `import { ... } from '@angular/core'` de la primera línea. Si al pegar quedó una coma de más o de menos entre los `providers`, la terminal señala esa línea de `app.config.ts`: deja cada proveedor separado por una coma.

### Tema 5: Por qué zone.js ya no hace falta · Básico · 10 min

#### Explicación

zone.js envolvía cada clic, `setTimeout` y respuesta del servidor. Tras cada uno avisaba a Angular, que revisaba toda la página por si algo había cambiado. Funcionaba, pero revisaba de más y agregaba peso a la aplicación. Con signals, eventos de plantilla y `markForCheck()`, Angular ya sabe qué componente cambió, así que el vigilante sobra.

#### Ejemplos

```animacion
a13-zonejs
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| zone.js | Vigilaba cada evento y avisaba a Angular para revisar toda la página | — |
| `provideZoneChangeDetection()` | Pide el modo viejo, que necesita zone.js | En un proyecto nuevo: página en blanco y `NG0908` |
| Signals, eventos y `markForCheck()` | Le dicen a Angular exactamente qué componente revisar | Sin ellos, la página no se actualiza |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Pedir zone.js sin tenerlo**

En `app.config.ts`, `provideZoneChangeDetection()` pide el modo viejo, con zone.js.

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Error a propósito: pide el modo con zone.js, que este proyecto no tiene instalado
    provideZoneChangeDetection(),
    provideRouter(routes)
  ]
};
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // El componente no tiene la culpa: la página en blanco viene de app.config.ts
  clics = 0;

  sumar() {
    this.clics++;
  }
}
```

`src/app/app.html`

```html
<button (click)="sumar()">Sumar</button>
<p>Clics: {{ clics }}</p>
```

`ng build` compila sin quejarse, pero la página queda en blanco y la consola (F12) muestra `RuntimeError: NG0908: In this configuration Angular requires Zone.js`. El proyecto no tiene zone.js instalado.

**Ejemplo 2 · Volver a la normalidad**

Se borra la línea de `providers` y su `import`: `app.config.ts` queda como lo creó `ng new`.

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  // Sin provider de detección: el proyecto queda zoneless, como lo crea ng new
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes)
  ]
};
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  clics = 0;

  // Funciona sin zone.js: los eventos de plantilla avisan a Angular por sí solos
  sumar() {
    this.clics++;
  }
}
```

`src/app/app.html`

```html
<button (click)="sumar()">Sumar</button>
<p>Clics: {{ clics }}</p>
```

La página vuelve a aparecer. Después de tocar «Sumar»:

```resultado
<button>Sumar</button>
<p>Clics: 1</p>
```

Sin zone.js, Angular sabe qué revisar por los eventos de la plantilla, los signals y `markForCheck()`.

#### Comprueba que funciona

1. Pon `provideZoneChangeDetection()` en `app.config.ts` (ejemplo 1), guarda y abre la página con la consola (F12). Debes ver: la página en blanco y en la consola `RuntimeError: NG0908: In this configuration Angular requires Zone.js`.
2. Deja `app.config.ts` como en el ejemplo 2 (sin esa línea ni su `import`), guarda y toca «Sumar». Debes ver: «Clics: 1».

**Si no ves eso:** la página no sale en blanco en el paso 1 → tu proyecto sí tiene zone.js (viene de una versión vieja): busca `zone.js` en `package.json`. Sigue en blanco en el paso 2 → quedó la línea en `providers`; también hay que quitarla de ahí, no solo del `import`.

### Tema 6: El error más común: la página no se actualiza · Intermedio · 15 min

#### Explicación

Un dato normal (no signal) que se cambia dentro de un `setTimeout`, un `subscribe()` o una promesa no hace revisar el componente: el dato cambia, pero la página no. No sale ningún error, lo que lo hace difícil de encontrar. El arreglo recomendado es usar un signal; en código viejo verás `markForCheck()`.

#### Ejemplos

```animacion
a13-no-actualiza
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Dato normal en `setTimeout` | Cambia el valor sin avisar a Angular | — |
| `signal(…)` y `set()` | El cambio avisa solo a Angular | La página se queda en «Cargando…» |
| `{{ mensaje() }}` | Lee el valor del signal | Sin paréntesis sale el signal entero, no su valor |
| `markForCheck()` | Pide la revisión a mano en código sin signals | Hay que acordarse cada vez |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El error: un dato normal en setTimeout**

El mensaje cambia dentro de un `setTimeout`, y se escribe en la consola para comprobarlo.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Error a propósito: dato normal cambiado en un setTimeout
  mensaje = 'Cargando…';

  constructor() {
    setTimeout(() => {
      this.mensaje = 'Listo';
      // La consola confirma que el valor sí cambió, aunque la página no
      console.log('mensaje vale', this.mensaje);
    }, 1000);
  }
}
```

`src/app/app.html`

```html
<p>Pedido: {{ mensaje }}</p>
```

A los 2,5 segundos (y para siempre):

```resultado
<p>Pedido: Cargando…</p>
```

La consola dice `mensaje vale Listo`: el dato cambió, pero la página no. No hay nada rojo. Si te pasa esto, es este error.

**Ejemplo 2 · Arreglo 1 (el recomendado): un signal**

El mensaje pasa a ser un signal; en el HTML se lee con paréntesis.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Arreglo recomendado: un signal
  mensaje = signal('Cargando…');

  constructor() {
    // set() le avisa a Angular que revise este componente
    setTimeout(() => this.mensaje.set('Listo'), 1000);
  }
}
```

`src/app/app.html`

```html
<p>Pedido: {{ mensaje() }}</p>
```

A los 2,5 segundos:

```resultado
<p>Pedido: Listo</p>
```

Al hacer `set()`, el signal le avisa a Angular que revise este componente.

**Ejemplo 3 · Arreglo 2 (código viejo): markForCheck()**

El dato sigue siendo normal, pero se le avisa a Angular a mano.

`src/app/app.ts`

```ts
import { ChangeDetectorRef, Component, inject } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // ChangeDetectorRef permite pedir la revisión a mano
  private cdr = inject(ChangeDetectorRef);
  mensaje = 'Cargando…';

  constructor() {
    setTimeout(() => {
      this.mensaje = 'Listo';
      // markForCheck marca el componente para la próxima revisión; útil en código viejo sin signals
      this.cdr.markForCheck();
    }, 1000);
  }
}
```

`src/app/app.html` vuelve a ser el del ejemplo 1, sin paréntesis, porque `mensaje` ya no es un signal:

```html
<!-- Dato normal: se lee sin paréntesis -->
<p>Pedido: {{ mensaje }}</p>
```

A los 2,5 segundos:

```resultado
<p>Pedido: Listo</p>
```

`markForCheck()` marca el componente para revisarlo. Funciona, pero hay que acordarse cada vez; con un signal no.

#### Comprueba que funciona

1. Copia el ejemplo 1, guarda, abre la página y la consola (F12). Espera 2,5 segundos. Debes ver: «Pedido: Cargando…» en la página y `mensaje vale Listo` en la consola, sin nada rojo.
2. Cambia al ejemplo 2 (signal), guarda y espera. Debes ver: «Pedido: Listo».
3. Prueba el ejemplo 3 (`markForCheck()`), guarda y espera. Debes ver: también «Pedido: Listo».

4. **Rompe y comprueba · 2 min:** en el ejemplo 2 quita los paréntesis en `app.html` (`{{ mensaje }}`) y guarda. Debes ver: en la terminal el aviso `NG8109: mensaje is a function and should be invoked: mensaje()` y en la página «Pedido: [Signal (mensaje): Cargando…]». Vuelve a `{{ mensaje() }}`.

**Si no ves eso:** con el signal sigue «Cargando…» → en `app.html` falta el paréntesis: debe decir `{{ mensaje() }}`. En el ejemplo 3, si la terminal marca que no encuentra `ChangeDetectorRef`, agrégalo al `import` de `@angular/core`.

## Autoevaluación del capítulo

Resuelve estos ejercicios antes de pasar al siguiente módulo. Cada uno tiene su solución paso a paso.

```practica
id: cd-onpush-mutacion
pregunta: Un componente con OnPush recibe un objeto por @Input. El padre muta una propiedad del MISMO objeto (sin cambiar la referencia) 3 veces y no pasa nada más. ¿Cuántas veces se re-renderiza el hijo por esos cambios?
respuesta: 0
tolerancia: 0
pista: OnPush solo reacciona a un cambio de REFERENCIA del @Input, no a mutaciones internas del mismo objeto.
paso: OnPush ignora las mutaciones: compara la referencia del @Input, no su contenido.
paso: Como la referencia no cambió en los 3 casos, el hijo no se marca para revisar.
paso: Por lo tanto el número de re-renders causados por esos cambios es 0.
```

```practica
id: cd-onpush-referencia
pregunta: El mismo hijo OnPush, pero ahora el padre le pasa un objeto NUEVO (nueva referencia) 3 veces seguidas. ¿Cuántas veces se re-renderiza el hijo por esos cambios?
respuesta: 3
tolerancia: 0
pista: Con OnPush, cada cambio de referencia del @Input marca el componente para revisión.
paso: OnPush repinta cuando la referencia del @Input cambia.
paso: El padre pasa una referencia nueva 3 veces, así que hay 3 cambios de referencia.
paso: Cada uno marca el hijo para revisión: 3 re-renders.
```

```practica
id: cd-zoneless-batch
pregunta: En una app zoneless (sin zone.js), actualizas un mismo signal con set() dos veces de forma síncrona en el mismo tick. ¿Cuántas pasadas de detección de cambios agenda Angular para repintar?
respuesta: 1
tolerancia: 0
pista: Angular agrupa (coalesce) los cambios de signals del mismo tick en una sola pasada.
paso: Cada set() marca el signal como sucio y agenda una detección de cambios.
paso: Angular agrupa las notificaciones del mismo tick en lugar de repintar por cada set.
paso: Resultado: una sola pasada de detección de cambios, no dos.
```
