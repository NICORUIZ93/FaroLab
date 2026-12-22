# Módulo 14: Inyección de dependencias moderna

**Objetivo:** pedirle a Angular lo que un componente necesita con `inject()`, decidir qué entrega Angular con proveedores (`useClass`, `useValue`, `useFactory`) e `InjectionToken`, y entender cuándo se comparte una copia y cuándo cada componente tiene la suya.

**Vienes de:** [Módulo 13: Change Detection y Zoneless](/curso/angular/13).

**Sigues con:** [Módulo 15: Servicios y estado compartido](/curso/angular/15).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

Cada ejemplo trae el código completo de cada archivo: cópialo en tu aplicación (carpeta `src/app`, capítulo 0), guarda y tu página debe verse como el resultado. Para que se lean más fácil, los componentes de este capítulo tienen la plantilla dentro del mismo archivo, en `template`.

## Aprende construyendo

### Tema 1: Inyección de dependencias (DI) · Básico · 15 min

#### Explicación

Una **dependencia** es algo que una clase necesita para trabajar, como un servicio de precios. Con la **inyección de dependencias** (dependency injection, DI), la clase no crea lo que necesita con `new`: se lo pide a Angular, que lo crea, lo guarda y lo entrega. Así varias clases pueden compartir la misma copia, y cambiar lo que se entrega no obliga a tocar a quien lo pide.

#### Ejemplos

```animacion
a14-di
```

![Captura real (ejemplo 1 del tema 1): la página muestra «Pan de bono: 2500»](./figures/m14-tema1-ej1.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Inyección de dependencias | Angular entrega lo que un componente necesita | Cada componente haría `new` y repetiría la lógica |
| `@Service()` | Registra la clase como servicio único de toda la app | `NG0201: No provider found` |
| `inject(Precios)` | Pide el servicio por su clase | El componente no tendría los precios |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Una vitrina que pide los precios**

Un servicio `Precios` y un componente `Vitrina` que lo pide con `inject()`. Crea los dos archivos dentro de `src/app`.

`src/app/precios.ts`

```ts
import { Service } from '@angular/core';

// @Service() (Angular 22) registra la clase como servicio único para toda la app
@Service()
export class Precios {
  // La lógica de precios vive aquí, no repetida en cada componente
  pan() {
    return 2500;
  }
}
```

`src/app/vitrina.ts`

```ts
import { Component, inject } from '@angular/core';
import { Precios } from './precios';

@Component({
  selector: 'app-vitrina',
  template: `
    <p>Pan de bono: {{ precios.pan() }}</p>
  `,
})
export class Vitrina {
  // inject pide el servicio; Angular entrega siempre la misma instancia
  precios = inject(Precios);
}
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { Vitrina } from './vitrina';

@Component({
  selector: 'app-root',
  // App no sabe nada de precios: la vitrina pide lo que necesita
  imports: [Vitrina],
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<app-vitrina />
```

```resultado
<p>Pan de bono: 2500</p>
```

`Vitrina` nunca escribe `new Precios()`. Angular crea el servicio la primera vez que alguien lo pide y se lo entrega.

**Ejemplo 2 · Otro precio en el mismo servicio**

El servicio aprende un precio más y la vitrina lo muestra.

`src/app/precios.ts`

```ts
import { Service } from '@angular/core';

@Service()
export class Precios {
  pan() {
    return 2500;
  }

  // Agregar un método al servicio lo deja disponible para todos los que lo inyectan
  almojabana() {
    return 2200;
  }
}
```

`src/app/vitrina.ts`

```ts
import { Component, inject } from '@angular/core';
import { Precios } from './precios';

@Component({
  selector: 'app-vitrina',
  template: `
    <p>Pan de bono: {{ precios.pan() }}</p>
    <p>Almojábana: {{ precios.almojabana() }}</p>
  `,
})
export class Vitrina {
  // Misma instancia del servicio; la vitrina solo agrega otra línea a su plantilla
  precios = inject(Precios);
}
```

`src/app/app.ts` y `src/app/app.html` quedan igual que en el ejemplo 1.

```resultado
<p>Pan de bono: 2500</p>
<p>Almojábana: 2200</p>
```

La vitrina usa todo lo que trae el servicio que recibió.

#### Comprueba que funciona

1. Crea `precios.ts` y `vitrina.ts` del ejemplo 1, cambia `app.ts` y `app.html`, guarda y, con `npm start` encendido, abre `http://localhost:4200`. Debes ver: «Pan de bono: 2500».
2. Agrega el método `almojabana()` al servicio y la segunda línea a la vitrina (ejemplo 2). Guarda. Debes ver: «Pan de bono: 2500» y debajo «Almojábana: 2200», sin haber tocado `app.ts`.

3. **Rompe y comprueba · 2 min:** en el ejemplo 1 borra la línea `@Service()` de `precios.ts`, guarda y abre la consola (F12). Debes ver: la página en blanco y `` NG0201: No provider found for `Precios`. `` Sin el decorador Angular no sabe que debe crearlo. Vuelve a ponerlo.

**Si no ves eso:** la página queda en blanco → falta `imports: [Vitrina]` en `app.ts` o el HTML no dice `<app-vitrina />`. La terminal marca que no encuentra `Service` → tu proyecto no es Angular 22: usa `@Injectable({ providedIn: 'root' })`, que se ve en el capítulo siguiente.

### Tema 2: inject() · Básico · 15 min

#### Explicación

`inject()` es la función con la que se pide una dependencia. Solo funciona mientras Angular está creando algo: en un campo de la clase, en el constructor o dentro de una función `useFactory`. A ese momento se le llama **contexto de inyección** (injection context). Un servicio también puede pedir otros servicios con `inject()`.

#### Ejemplos

```animacion
a14-inject
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `inject()` | Pide una dependencia mientras Angular crea la clase | — |
| Campo `cajero = inject(…)` | Guarda la dependencia para usarla en métodos y plantilla | Habría que pedirla cada vez |
| Un servicio que pide otro | Los servicios también se arman con `inject()` | Se repetiría la lógica del otro servicio |


Más ejemplos, de a un escalón:

**Ejemplo 1 · inject() dentro del constructor**

Además del campo, la vitrina pide `Precios` en su constructor y escribe el precio en la consola.

`src/app/vitrina.ts`

```ts
import { Component, inject } from '@angular/core';
import { Precios } from './precios';

@Component({
  selector: 'app-vitrina',
  template: `
    <p>Pan de bono: {{ precios.pan() }}</p>
  `,
})
export class Vitrina {
  precios = inject(Precios);

  // inject también funciona dentro del constructor
  constructor() {
    // Devuelve el mismo objeto que la propiedad precios
    const otra = inject(Precios);
    console.log('Precio del pan: ' + otra.pan());
  }
}
```

Los demás archivos quedan igual que en el ejemplo 1 del tema 1.

```resultado
<p>Pan de bono: 2500</p>
```

La consola (F12) dice `Precio del pan: 2500`. El constructor también es contexto de inyección: corre mientras Angular crea el componente.

**Ejemplo 2 · Un servicio que usa otro**

Un `Cajero` que cobra usando los `Precios`.

`src/app/cajero.ts`

```ts
import { Service, inject } from '@angular/core';
import { Precios } from './precios';

// Un servicio puede inyectar otros servicios
@Service()
export class Cajero {
  // private: solo el cajero usa los precios por dentro
  private precios = inject(Precios);

  cobrar(cantidad: number) {
    // El cajero no sabe el precio: se lo pregunta al servicio de precios
    return cantidad * this.precios.pan();
  }
}
```

`src/app/vitrina.ts`

```ts
import { Component, inject } from '@angular/core';
import { Cajero } from './cajero';
import { Precios } from './precios';

@Component({
  selector: 'app-vitrina',
  template: `
    <p>Pan de bono: {{ precios.pan() }}</p>
    <p>Tres panes: {{ cajero.cobrar(3) }}</p>
  `,
})
export class Vitrina {
  precios = inject(Precios);
  // Cada servicio hace una sola cosa y la vitrina los combina
  cajero = inject(Cajero);
}
```

`precios.ts`, `app.ts` y `app.html` quedan igual que en el ejemplo 1 del tema 1.

```resultado
<p>Pan de bono: 2500</p>
<p>Tres panes: 7500</p>
```

`Cajero` pide `Precios` con `inject()` en un campo, igual que un componente. `private` hace que solo el cajero lo use.

#### Comprueba que funciona

1. Cambia `vitrina.ts` por el del ejemplo 1, guarda y abre la consola del navegador (F12, pestaña Console). Debes ver: «Pan de bono: 2500» en la página y `Precio del pan: 2500` en la consola.
2. Crea `cajero.ts` y cambia `vitrina.ts` por los del ejemplo 2. Guarda. Debes ver: «Pan de bono: 2500» y «Tres panes: 7500».

**Si no ves eso:** la consola sale vacía → recarga con F5 con la consola abierta, porque el mensaje sale una sola vez al crear el componente. La terminal marca que no encuentra `inject` en `cajero.ts` → agrégalo al `import { Service, inject } from '@angular/core'`.

### Tema 3: Proveedores: useClass · Intermedio · 20 min

#### Explicación

Un **proveedor** (provider) le dice a Angular qué entregar cuando alguien pide algo. Se escribe `{ provide: LoQueSePide, useClass: LoQueSeEntrega }` y va en la lista `providers` de `app.config.ts`. Con **useClass** se entrega una clase distinta en lugar de la original: quien la pide no se entera del cambio.

#### Ejemplos

```animacion
a14-useclass
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `{ provide, useClass }` | Entrega otra clase en lugar de la pedida | Siempre llegaría la original |
| `extends` / `override` | La versión nueva hereda y cambia solo lo necesario | Habría que copiar toda la clase |
| `@Injectable()` en la subclase | Declara su propio decorador para que Angular la cree | Aviso `DEPRECATED` en la consola |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Precios de Navidad**

`PreciosNavidad` hereda de `Precios` (`extends`) y cambia el precio del pan. Un proveedor en `app.config.ts` la entrega en lugar de `Precios`.

`src/app/precios.ts`

```ts
import { Injectable, Service } from '@angular/core';

@Service()
export class Precios {
  pan() {
    return 2500;
  }
}

// @Injectable(): la subclase declara su propio decorador para que Angular pueda crearla
@Injectable()
export class PreciosNavidad extends Precios {
  // override reemplaza el precio solo en la versión de Navidad
  override pan() {
    return 2000;
  }
}
```

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { Precios, PreciosNavidad } from './precios';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // Donde se pida Precios, Angular entregará PreciosNavidad; los componentes no cambian
    { provide: Precios, useClass: PreciosNavidad },
  ]
};
```

`vitrina.ts`, `app.ts` y `app.html` quedan igual que en el ejemplo 1 del tema 1.

```resultado
<p>Pan de bono: 2000</p>
```

La vitrina no cambió ni una letra: sigue pidiendo `Precios`, pero recibe un `PreciosNavidad`. `override` avisa que el método reemplaza al de `Precios`.

**Ejemplo 2 · Por qué PreciosNavidad lleva @Injectable()**

El mismo `precios.ts`, sin `@Injectable()`.

`src/app/precios.ts`

```ts
import { Service } from '@angular/core';

@Service()
export class Precios {
  pan() {
    return 2500;
  }
}

// Sin @Injectable(): funciona, pero la consola avisa que heredar el decorador dejará de servir
export class PreciosNavidad extends Precios {
  override pan() {
    return 2000;
  }
}
```

```resultado
<p>Pan de bono: 2000</p>
```

La página funciona, pero la consola avisa: `DEPRECATED: DI is instantiating a token "PreciosNavidad" that inherits its @Injectable decorator but does not provide one itself.` Heredar el decorador de `Precios` dejará de funcionar en una versión futura. Con `@Injectable()`, como en el ejemplo 1, el aviso desaparece.

#### Comprueba que funciona

1. Cambia `precios.ts` y `app.config.ts` por los del ejemplo 1, sin tocar `vitrina.ts`. Guarda. Debes ver: «Pan de bono: 2000».
2. Quita `@Injectable()` de `PreciosNavidad` (ejemplo 2), guarda y abre la consola (F12). Debes ver: la página sigue con «Pan de bono: 2000» y la consola avisa `DEPRECATED: DI is instantiating a token "PreciosNavidad" that inherits its @Injectable decorator…`.
3. Vuelve a poner `@Injectable()`. Debes ver: el aviso desaparece al recargar.

**Si no ves eso:** sigue saliendo 2500 → el proveedor `{ provide: Precios, useClass: PreciosNavidad }` no quedó dentro de la lista `providers` de `app.config.ts`, o no guardaste ese archivo. La terminal pide `override` → falta esa palabra delante de `pan()` en `PreciosNavidad`.

### Tema 4: InjectionToken y useValue · Intermedio · 15 min

#### Explicación

Un texto o un número no son clases, así que no se pueden pedir por su nombre. Un **InjectionToken** es una etiqueta para pedir esos valores: `new InjectionToken<string>('NOMBRE_TIENDA')`, donde `<string>` dice qué tipo de valor entrega. Con **useValue** el proveedor entrega un valor fijo, tal cual.

#### Ejemplos

```animacion
a14-token
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `InjectionToken<string>` | Nombre para inyectar algo que no es una clase | No habría cómo pedir un texto o número |
| `useValue` | Valor fijo que se entrega a quien pida el token | `NG0201: No provider found` |
| `inject(NOMBRE_TIENDA)` | Pide el valor del token | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El nombre de la tienda**

Un token para el nombre, su valor en `app.config.ts` y un `Encabezado` que lo pide.

`src/app/tokens.ts`

```ts
import { InjectionToken } from '@angular/core';

// InjectionToken: una llave para inyectar valores que no son clases (texto, números, configuración)
export const NOMBRE_TIENDA = new InjectionToken<string>('NOMBRE_TIENDA');
```

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { NOMBRE_TIENDA } from './tokens';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // useValue: el valor que se entrega a quien inyecte este token
    { provide: NOMBRE_TIENDA, useValue: 'Panadería La Espiga' },
  ]
};
```

`src/app/encabezado.ts`

```ts
import { Component, inject } from '@angular/core';
import { NOMBRE_TIENDA } from './tokens';

@Component({
  selector: 'app-encabezado',
  template: `
    <h1>{{ tienda }}</h1>
  `,
})
export class Encabezado {
  // Se inyecta igual que un servicio, pero llega el texto
  tienda = inject(NOMBRE_TIENDA);
}
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { Encabezado } from './encabezado';

@Component({
  selector: 'app-root',
  // El encabezado ya trae su dato; App solo lo muestra
  imports: [Encabezado],
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<app-encabezado />
```

```resultado
<h1>Panadería La Espiga</h1>
```

`inject(NOMBRE_TIENDA)` entrega el texto que se registró con `useValue`.

**Ejemplo 2 · Un token de número**

Un segundo token, para el pedido mínimo.

`src/app/tokens.ts`

```ts
import { InjectionToken } from '@angular/core';

export const NOMBRE_TIENDA = new InjectionToken<string>('NOMBRE_TIENDA');
// Cada token lleva su tipo: este entrega un number
export const PEDIDO_MINIMO = new InjectionToken<number>('PEDIDO_MINIMO');
```

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { NOMBRE_TIENDA, PEDIDO_MINIMO } from './tokens';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    { provide: NOMBRE_TIENDA, useValue: 'Panadería La Espiga' },
    // Pedido mínimo de 5000 pesos, configurable en un solo lugar
    { provide: PEDIDO_MINIMO, useValue: 5000 },
  ]
};
```

`src/app/encabezado.ts`

```ts
import { Component, inject } from '@angular/core';
import { NOMBRE_TIENDA, PEDIDO_MINIMO } from './tokens';

@Component({
  selector: 'app-encabezado',
  template: `
    <h1>{{ tienda }}</h1>
    <p>Pedido mínimo: {{ minimo }}</p>
  `,
})
export class Encabezado {
  tienda = inject(NOMBRE_TIENDA);
  // TypeScript sabe que minimo es number por el tipo del token
  minimo = inject(PEDIDO_MINIMO);
}
```

`app.ts` y `app.html` quedan igual que en el ejemplo 1.

```resultado
<h1>Panadería La Espiga</h1>
<p>Pedido mínimo: 5000</p>
```

`<number>` dice que este token entrega un número. Cada token es una etiqueta distinta, con su propio valor.

#### Comprueba que funciona

1. Crea `tokens.ts` y `encabezado.ts`, y cambia `app.config.ts`, `app.ts` y `app.html` como en el ejemplo 1. Guarda. Debes ver: el título «Panadería La Espiga».
2. Agrega `PEDIDO_MINIMO` en `tokens.ts`, su `useValue: 5000` en `app.config.ts` y la línea en `encabezado.ts` (ejemplo 2). Debes ver: «Pedido mínimo: 5000» bajo el título.

**Si no ves eso:** la página queda en blanco y la consola (F12) dice `NG0201: No provider found for` → el token no tiene su línea `{ provide: ..., useValue: ... }` en `app.config.ts` (es el error del tema 8). Sale el título pero no el pedido mínimo → no guardaste `encabezado.ts` o le falta `PEDIDO_MINIMO` en su `import`.

### Tema 5: useFactory · Intermedio · 15 min

#### Explicación

Con **useFactory** el proveedor recibe una función: Angular la ejecuta la primera vez que alguien pide el valor y entrega lo que devuelve. Sirve cuando el valor se calcula, por ejemplo a partir de otro token. Dentro de esa función se puede usar `inject()`. Un `InjectionToken` también puede traer su propia `factory`, y entonces no necesita proveedor.

#### Ejemplos

```animacion
a14-factory
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `useFactory` | Calcula el valor con una función la primera vez | Solo se podrían dar valores fijos |
| `inject()` dentro de la fábrica | Lee otros tokens para armar el valor | El saludo no tendría el nombre |
| `factory` + `providedIn: 'root'` en el token | El token trae su valor por defecto | Habría que registrarlo en `app.config.ts` |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un saludo armado con el nombre**

El token `SALUDO` se calcula con una función que usa `NOMBRE_TIENDA`.

`src/app/tokens.ts`

```ts
import { InjectionToken } from '@angular/core';

export const NOMBRE_TIENDA = new InjectionToken<string>('NOMBRE_TIENDA');
// Token cuyo valor se calculará a partir de otro
export const SALUDO = new InjectionToken<string>('SALUDO');
```

`src/app/app.config.ts`

```ts
import { ApplicationConfig, inject, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { NOMBRE_TIENDA, SALUDO } from './tokens';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    { provide: NOMBRE_TIENDA, useValue: 'Panadería La Espiga' },
    // useFactory calcula el valor; dentro puede usar inject para leer otros tokens
    { provide: SALUDO, useFactory: () => 'Bienvenido a ' + inject(NOMBRE_TIENDA) },
  ]
};
```

`src/app/encabezado.ts`

```ts
import { Component, inject } from '@angular/core';
import { NOMBRE_TIENDA, SALUDO } from './tokens';

@Component({
  selector: 'app-encabezado',
  template: `
    <h1>{{ tienda }}</h1>
    <p>{{ saludo }}</p>
  `,
})
export class Encabezado {
  tienda = inject(NOMBRE_TIENDA);
  // Recibe el texto ya armado por la fábrica
  saludo = inject(SALUDO);
}
```

`app.ts` y `app.html` quedan igual que en el ejemplo 1 del tema 4.

```resultado
<h1>Panadería La Espiga</h1>
<p>Bienvenido a Panadería La Espiga</p>
```

Angular ejecutó la función de `useFactory`; dentro, `inject(NOMBRE_TIENDA)` trajo el nombre. Para eso se agregó `inject` al `import` de `app.config.ts`.

**Ejemplo 2 · Un token con su propia factory**

El IVA trae su valor en el mismo token, sin proveedor.

`src/app/tokens.ts`

```ts
import { InjectionToken } from '@angular/core';

export const NOMBRE_TIENDA = new InjectionToken<string>('NOMBRE_TIENDA');
// Token con valor por defecto: no hace falta registrarlo en app.config.ts
export const IVA = new InjectionToken<number>('IVA', {
  providedIn: 'root',
  // La fábrica da el valor si nadie provee otro
  factory: () => 0.19,
});
```

`src/app/encabezado.ts`

```ts
import { Component, inject } from '@angular/core';
import { IVA, NOMBRE_TIENDA } from './tokens';

@Component({
  selector: 'app-encabezado',
  template: `
    <h1>{{ tienda }}</h1>
    <p>Pan de bono con IVA: {{ 2500 + 2500 * iva }}</p>
  `,
})
export class Encabezado {
  tienda = inject(NOMBRE_TIENDA);
  // Llega 0.19 sin ninguna línea en providers
  iva = inject(IVA);
}
```

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { NOMBRE_TIENDA } from './tokens';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // Sin SALUDO: tokens.ts ya no lo exporta; el IVA no necesita línea aquí
    { provide: NOMBRE_TIENDA, useValue: 'Panadería La Espiga' },
  ]
};
```

`app.ts` y `app.html` no cambian: muestran el mismo `<app-encabezado />`.

```resultado
<h1>Panadería La Espiga</h1>
<p>Pan de bono con IVA: 2975</p>
```

`providedIn: 'root'` y `factory` le dicen a Angular qué entregar sin tocar `app.config.ts`. 2500 + 2500 × 0,19 = 2975.

#### Comprueba que funciona

1. Cambia `tokens.ts`, `app.config.ts` y `encabezado.ts` por los del ejemplo 1. Guarda. Debes ver: «Panadería La Espiga» y debajo «Bienvenido a Panadería La Espiga».
2. Cambia `tokens.ts`, `app.config.ts` y `encabezado.ts` por los del ejemplo 2 (en `app.config.ts` se quita la línea de `SALUDO` y no se agrega nada para el IVA). Debes ver: «Pan de bono con IVA: 2975».

**Si no ves eso:** la terminal marca que no encuentra `inject` en `app.config.ts` → agrégalo al `import` de `@angular/core` de ese archivo. En el ejemplo 2, si la terminal dice `TS2305: Module '"./tokens"' has no exported member 'SALUDO'`, `app.config.ts` todavía importa `SALUDO`: cámbialo por el del ejemplo 2.

### Tema 6: Jerarquía de inyectores · Intermedio · 20 min

#### Explicación

Un **inyector** es el lugar donde Angular guarda lo que entrega. El **inyector raíz** (root) sirve a toda la aplicación; ahí registran `@Service()` y `app.config.ts`. Un componente con `providers` tiene su propio inyector. Al pedir algo, Angular busca primero en el componente, luego en sus padres y al final en la raíz, y usa el primero que encuentra.

#### Ejemplos

```animacion
a14-jerarquia
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Inyector raíz | Una sola copia para toda la app | — |
| `providers` en un componente | Crea una copia propia para ese componente y sus hijos | Todos compartirían la misma |
| Búsqueda hacia arriba | Angular usa el primer proveedor que encuentra | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Dos cajas, un solo contador**

Un servicio `Contador` y un componente `Caja` con un botón que vende. App pone dos cajas.

`src/app/contador.ts`

```ts
import { Service, signal } from '@angular/core';

@Service()
export class Contador {
  // Estado compartido: todos los que inyecten Contador ven el mismo número
  vendidos = signal(0);

  vender() {
    this.vendidos.update(n => n + 1);
  }
}
```

`src/app/caja.ts`

```ts
import { Component, inject } from '@angular/core';
import { Contador } from './contador';

@Component({
  selector: 'app-caja',
  template: `
    <button (click)="contador.vender()">Vendidos: {{ contador.vendidos() }}</button>
  `,
})
export class Caja {
  // Cada caja usa el mismo contador global
  contador = inject(Contador);
}
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { Caja } from './caja';

@Component({
  selector: 'app-root',
  // La plantilla de App dibuja varias cajas
  imports: [Caja],
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<app-caja />
<app-caja />
```

Después de tocar dos veces la primera caja:

```resultado
<button>Vendidos: 2</button><button>Vendidos: 2</button>
```

Las dos cajas dicen 2: `@Service()` registró `Contador` en la raíz y las dos recibieron la misma copia.

**Ejemplo 2 · Cada caja con su propio contador**

Se agrega una línea a `Caja`: `providers: [Contador]`.

`src/app/caja.ts`

```ts
import { Component, inject } from '@angular/core';
import { Contador } from './contador';

@Component({
  selector: 'app-caja',
  // providers en el componente: cada caja tiene su propio contador
  providers: [Contador],
  template: `
    <button (click)="contador.vender()">Vendidos: {{ contador.vendidos() }}</button>
  `,
})
export class Caja {
  contador = inject(Contador);
}
```

Los demás archivos quedan igual que en el ejemplo 1.

Después de tocar dos veces la primera caja:

```resultado
<button>Vendidos: 2</button><button>Vendidos: 0</button>
```

Ahora cada caja tiene su inyector propio, y en él un `Contador` nuevo. La segunda sigue en 0.

**Ejemplo 3 · Una sucursal con otro nombre**

Un componente que cambia el valor de un token solo para él. Parte del ejemplo 1 del tema 4.

`src/app/sucursal.ts`

```ts
import { Component, inject } from '@angular/core';
import { NOMBRE_TIENDA } from './tokens';

@Component({
  selector: 'app-sucursal',
  // Este componente y sus hijos ven otro nombre; el resto de la app sigue viendo el global
  providers: [{ provide: NOMBRE_TIENDA, useValue: 'La Espiga Chapinero' }],
  template: `
    <p>{{ tienda }}</p>
  `,
})
export class Sucursal {
  tienda = inject(NOMBRE_TIENDA);
}
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { Encabezado } from './encabezado';
import { Sucursal } from './sucursal';

@Component({
  selector: 'app-root',
  // Encabezado muestra el nombre global y Sucursal el suyo
  imports: [Encabezado, Sucursal],
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<app-encabezado />
<app-sucursal />
```

`tokens.ts`, `app.config.ts` y `encabezado.ts` quedan igual que en el ejemplo 1 del tema 4.

```resultado
<h1>Panadería La Espiga</h1>
<p>La Espiga Chapinero</p>
```

El encabezado recibe el nombre de la raíz. La sucursal encuentra `NOMBRE_TIENDA` primero en su propio inyector y no sigue buscando.

#### Comprueba que funciona

1. Crea `contador.ts` y `caja.ts`, cambia `app.ts` y `app.html` (ejemplo 1), guarda y toca dos veces la primera caja. Debes ver: «Vendidos: 2» en las dos cajas.
2. Agrega `providers: [Contador]` a `caja.ts` (ejemplo 2), guarda (la página se recarga) y toca dos veces la primera caja. Debes ver: «Vendidos: 2» en la primera y «Vendidos: 0» en la segunda.
3. Crea `sucursal.ts` y cambia `app.ts` y `app.html` como en el ejemplo 3. Debes ver: «Panadería La Espiga» y debajo «La Espiga Chapinero».

**Si no ves eso:** en el paso 2 las dos siguen igual → no guardaste `caja.ts` o pusiste `providers` en `app.ts` en vez de en `Caja`. En el paso 3 la página queda en blanco → `app.config.ts` debe tener el `NOMBRE_TIENDA` del ejemplo 1 del tema 4.

### Tema 7: Inyección por constructor · Básico · 10 min

#### Explicación

Antes de `inject()`, las dependencias se pedían como parámetros del constructor, con su tipo: `constructor(private precios: Precios) {}`. Angular lee el tipo y entrega esa clase. Sigue funcionando en Angular 22.3 y está en casi todos los proyectos existentes, así que debes reconocerla; en código nuevo, la documentación recomienda `inject()`.

#### Ejemplos

```animacion
a14-constructor
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `constructor(private precios: Precios)` | Forma antigua: Angular entrega según el tipo | — |
| `private` / `protected` | Convierte el parámetro en campo de la clase | `TS2339: Property 'precios' does not exist` |
| Paso a `inject()` | Un campo por dependencia, sin constructor | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · La vitrina a la forma antigua**

La `Vitrina` del tema 1, pidiendo `Precios` en el constructor.

`src/app/vitrina.ts`

```ts
import { Component } from '@angular/core';
import { Precios } from './precios';

@Component({
  selector: 'app-vitrina',
  template: `
    <p>Pan de bono: {{ precios.pan() }}</p>
  `,
})
export class Vitrina {
  // Forma antigua: inyección por constructor; sigue funcionando y se ve en proyectos viejos
  constructor(private precios: Precios) {}
}
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { Vitrina } from './vitrina';

@Component({
  selector: 'app-root',
  // Se vuelve a mostrar la vitrina del tema 1
  imports: [Vitrina],
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<app-vitrina />
```

`precios.ts` es el del ejemplo 1 del tema 1.

```resultado
<p>Pan de bono: 2500</p>
```

`private precios: Precios` hace dos cosas: le dice a Angular qué entregar (por el tipo) y crea el campo `precios`. Por eso el constructor queda vacío.

**Ejemplo 2 · Dos dependencias en el constructor**

La vitrina también recibe el `Contador` del tema 6 y vende panes.

`src/app/contador.ts`

```ts
import { Service, signal } from '@angular/core';

@Service()
export class Contador {
  // Mismo contador del tema 6
  vendidos = signal(0);

  vender() {
    this.vendidos.update(n => n + 1);
  }
}
```

`src/app/vitrina.ts`

```ts
import { Component } from '@angular/core';
import { Contador } from './contador';
import { Precios } from './precios';

@Component({
  selector: 'app-vitrina',
  template: `
    <p>Pan de bono: {{ precios.pan() }}</p>
    <button (click)="contador.vender()">Vender</button>
    <p>Vendidos: {{ contador.vendidos() }}</p>
  `,
})
export class Vitrina {
  // Con varias dependencias, el constructor se alarga y mezcla parámetros con visibilidad
  constructor(private precios: Precios, protected contador: Contador) {}
}
```

`precios.ts`, `app.ts` y `app.html` siguen igual.

Después de tocar «Vender» dos veces:

```resultado
<p>Pan de bono: 2500</p>
<button>Vender</button>
<p>Vendidos: 2</p>
```

Cada dependencia es un parámetro más, separado por coma.

**Ejemplo 3 · Pasarla a inject()**

La misma vitrina, a la forma moderna: un campo por parámetro.

`src/app/vitrina.ts`

```ts
import { Component, inject } from '@angular/core';
import { Contador } from './contador';
import { Precios } from './precios';

@Component({
  selector: 'app-vitrina',
  template: `
    <p>Pan de bono: {{ precios.pan() }}</p>
    <button (click)="contador.vender()">Vender</button>
    <p>Vendidos: {{ contador.vendidos() }}</p>
  `,
})
export class Vitrina {
  // Forma recomendada: inject en cada propiedad, más fácil de leer y de heredar
  private precios = inject(Precios);
  protected contador = inject(Contador);
}
```

Con los mismos dos clics:

```resultado
<p>Pan de bono: 2500</p>
<button>Vender</button>
<p>Vendidos: 2</p>
```

La página es idéntica. Se borró el constructor y se agregó `inject` al `import` de `@angular/core`.

#### Comprueba que funciona

1. Cambia `vitrina.ts`, `app.ts` y `app.html` por los del ejemplo 1 (constructor), guarda. Debes ver: «Pan de bono: 2500», igual que con `inject()`.
2. Cambia `contador.ts` y `vitrina.ts` por los del ejemplo 2 y toca «Vender» dos veces. Debes ver: «Vendidos: 2».
3. Cambia `vitrina.ts` por el del ejemplo 3 (con `inject()`) y repite los dos clics. Debes ver: la misma página, «Vendidos: 2».

4. **Rompe y comprueba · 2 min:** en el ejemplo 1 quita `private` (`constructor(precios: Precios) {}`) y ejecuta `ng build`. Debes ver: `TS2339: Property 'precios' does not exist on type 'Vitrina'.` Sin `private` el parámetro no se vuelve campo y la plantilla no lo ve. Vuelve a ponerlo.

**Si no ves eso:** la terminal dice que `precios` no existe en la plantilla → te faltó `private` o `protected` delante del parámetro: sin esa palabra no se crea el campo. En el ejemplo 3, si sale un error con `contador`, quedó el constructor viejo junto a los campos nuevos: bórralo.

### Tema 8: El error más común: NG0203 · Básico · 10 min

#### Explicación

Llamar `inject()` fuera del contexto de inyección, por ejemplo dentro de un método que se ejecuta con un clic. Compila sin error, pero al tocar el botón la consola muestra NG0203 y no pasa nada.

#### Ejemplos

```animacion
a14-ng0203
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Contexto de inyección | Momento en que Angular crea la clase: campos, constructor, fábricas | — |
| `inject()` en un método | Se ejecuta después, con un clic | `NG0203` al tocar el botón |
| `NG0201` | Se pidió un token que nadie registró | Página en blanco |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Provocar el error**

Un botón que pide el `Contador` (del tema 6) en el momento del clic.

`src/app/boton-vender.ts`

```ts
import { Component, inject } from '@angular/core';
import { Contador } from './contador';

@Component({
  selector: 'app-boton-vender',
  template: `
    <button (click)="vender()">Vender</button>
  `,
})
export class BotonVender {
  // Error a propósito: inject fuera del contexto de inyección (en un método) lanza NG0203
  vender() {
    inject(Contador).vender();
  }
}
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { BotonVender } from './boton-vender';

@Component({
  selector: 'app-root',
  // El error aparece al hacer clic, no al cargar
  imports: [BotonVender],
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<app-boton-vender />
```

`src/app/contador.ts` queda igual que en el ejemplo 1 del tema 6.

Después de tocar «Vender»:

```resultado
<button>Vender</button>
```

No pasa nada y la consola dice: `` ERROR RuntimeError: NG0203: The `_Contador` token injection failed. `inject()` function must be called from an injection context such as a constructor, a factory function, a field initializer, or a function used with `runInInjectionContext`. `` El clic ocurre mucho después de crear el componente.

**Ejemplo 2 · Arreglarlo**

Se pide el contador en un campo, una sola vez, y el método usa ese campo.

`src/app/boton-vender.ts`

```ts
import { Component, inject } from '@angular/core';
import { Contador } from './contador';

@Component({
  selector: 'app-boton-vender',
  template: `
    <button (click)="vender()">Vender</button>
    <p>Vendidos: {{ contador.vendidos() }}</p>
  `,
})
export class BotonVender {
  // Corregido: inject en la declaración de la propiedad
  contador = inject(Contador);

  vender() {
    // El método usa la instancia ya inyectada
    this.contador.vender();
  }
}
```

Los demás archivos, como en el ejemplo 1.

Después de tocar «Vender» dos veces:

```resultado
<button>Vender</button>
<p>Vendidos: 2</p>
```

El campo se llena mientras Angular crea el componente; el método solo lo usa.

**Ejemplo 3 · Otro error parecido: NG0201**

Un token sin proveedor ni `factory`. Parte del ejemplo 1 del tema 4.

`src/app/tokens.ts`

```ts
import { InjectionToken } from '@angular/core';

export const NOMBRE_TIENDA = new InjectionToken<string>('NOMBRE_TIENDA');
// Token nuevo que todavía no tiene valor registrado
export const TELEFONO = new InjectionToken<string>('TELEFONO');
```

`src/app/encabezado.ts`

```ts
import { Component, inject } from '@angular/core';
import { NOMBRE_TIENDA, TELEFONO } from './tokens';

@Component({
  selector: 'app-encabezado',
  template: `
    <h1>{{ tienda }}</h1>
    <p>Teléfono: {{ tel }}</p>
  `,
})
export class Encabezado {
  tienda = inject(NOMBRE_TIENDA);
  // Si TELEFONO no tiene provider, este inject falla con NG0201
  tel = inject(TELEFONO);
}
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { Encabezado } from './encabezado';

@Component({
  selector: 'app-root',
  // Vuelve el encabezado del tema 4
  imports: [Encabezado],
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<app-encabezado />
```

`app.config.ts` sigue como en el ejemplo 1 del tema 4, sin `TELEFONO`. La página queda en blanco y la consola dice: `` ERROR ɵNotFound: NG0201: No provider found for `InjectionToken TELEFONO`. Source: Environment Injector. `` Se arregla dando el valor en `app.config.ts`:

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { NOMBRE_TIENDA, TELEFONO } from './tokens';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    { provide: NOMBRE_TIENDA, useValue: 'Panadería La Espiga' },
    // Registrar el token arregla el NG0201
    { provide: TELEFONO, useValue: '601 555 0101' },
  ]
};
```

```resultado
<h1>Panadería La Espiga</h1>
<p>Teléfono: 601 555 0101</p>
```

#### Comprueba que funciona

1. Crea `boton-vender.ts` del ejemplo 1, cambia `app.ts` y `app.html`, abre la consola (F12) y toca «Vender». Debes ver: nada cambia en la página y la consola dice `` ERROR RuntimeError: NG0203: The `_Contador` token injection failed. ``
2. Cambia `boton-vender.ts` por el del ejemplo 2 y toca «Vender» dos veces. Debes ver: «Vendidos: 2» y la consola sin errores nuevos.
3. Deja `app.ts`, `app.html` y `app.config.ts` como en el ejemplo 1 del tema 4, y cambia `tokens.ts` y `encabezado.ts` por los del ejemplo 3. Debes ver: la página en blanco y en la consola `` NG0201: No provider found for `InjectionToken TELEFONO`. ``
4. Cambia `app.config.ts` por el del ejemplo 3, con la línea de `TELEFONO`. Debes ver: «Panadería La Espiga» y «Teléfono: 601 555 0101».

**Si no ves eso:** no aparece NG0203 → el `inject()` quedó en un campo o en el constructor, no dentro de `vender()`. La consola muestra errores de antes → bórrala con el ícono de limpiar y recarga con F5 antes de tocar el botón.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng14-inject
pregunta: ¿Qué función se usa para pedirle a Angular una dependencia (un servicio)?
texto: inject()
texto: inject
pista: Su nombre es literalmente "inyectar".
paso: La clase no crea el servicio con new.
paso: Se lo pide a Angular con inject(Servicio).
```

```practica
id: ng14-token
pregunta: Un texto o un número no son clases. ¿Qué se usa para poder pedirlos por inyección?
opciones:
- Una interface
- [x] Un InjectionToken, entregado con useValue
- Un componente
- Un signal
pista: Es una etiqueta para valores que no tienen clase.
paso: Sin clase no se puede pedir por nombre de tipo.
paso: Un InjectionToken sirve de etiqueta y useValue entrega el valor fijo.
```

```practica
id: ng14-useclass
pregunta: ¿Qué proveedor entrega una clase distinta cuando alguien pide la original, sin que el que la pide se entere?
opciones:
- useValue
- [x] useClass
- useFactory
- inject
pista: "Use class": usa otra clase en su lugar.
paso: { provide: Original, useClass: Otra } registra el cambio.
paso: Quien pide Original recibe Otra, sin cambiar su código.
```
