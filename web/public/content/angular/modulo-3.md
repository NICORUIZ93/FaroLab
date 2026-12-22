# Módulo 3: Angular CLI y estructura del workspace standalone

**Objetivo:** reconocer cada archivo que crea `ng new`, entender cómo arranca la aplicación (de `index.html` a `main.ts`, `app.config.ts` y el componente `App`), generar piezas con `ng generate` y saber qué significa que todo sea standalone, sin NgModules.

**Vienes de:** [Módulo 2: TypeScript para Angular](/curso/angular/2).

**Sigues con:** [Módulo 4: Componentes Standalone](/curso/angular/4).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

Cada ejemplo trae el código completo de cada archivo que cambia: cópialo en tu proyecto `mi-primera-app` (capítulo 0), guarda y tu página debe verse como el resultado.

## Aprende construyendo

### Tema 1: Anatomía del workspace · Básico · 15 min

#### Explicación

El **workspace** es la carpeta del proyecto. En la raíz están los archivos de configuración: `package.json` (paquetes y scripts), `angular.json` (cómo se construye) y los `tsconfig` (opciones de TypeScript). El código de la aplicación vive en `src/`; en `public/` van las imágenes y archivos que se copian tal cual, y `node_modules/` guarda los paquetes que instaló npm.

#### Ejemplos

```animacion
ng-estructura
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `src/app/` | Guarda los componentes y la configuración de la app | No habría un lugar claro para el código propio |
| `public/` | Sus archivos se sirven tal cual, sin compilar | Una imagen o un texto fuera de `public/` no se puede abrir por su dirección |
| `angular.json` y `package.json` | Configuran cómo se construye la app y qué paquetes usa | `ng serve` y `npm start` no sabrían qué compilar |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Ver qué hay en el proyecto**

Listas las carpetas con `ls` (en PowerShell también funciona) desde la terminal de VS Code, dentro de `mi-primera-app`.

```salida
$ ls
README.md     node_modules  public  tsconfig.app.json  tsconfig.spec.json
angular.json  package.json  src     tsconfig.json
$ ls src src/app
src:
app  index.html  main.ts  styles.css

src/app:
app.config.ts  app.css  app.html  app.routes.ts  app.spec.ts  app.ts
```

Casi siempre trabajarás en `src/app/`. Los estilos de toda la aplicación van en `src/styles.css`. `node_modules/` no se toca: si se daña, se borra y se recrea con `npm install`.

**Ejemplo 2 · Un archivo en public/**

Pones un archivo de texto en `public/` y lo abres desde el navegador.

`public/horario.txt`

```text
Horario: de 6 a. m. a 8 p. m.
```

Con `npm start` encendido, abre `http://localhost:4200/horario.txt`:

```resultado
<p>Horario: de 6 a. m. a 8 p. m.</p>
```

Lo que está en `public/` se sirve desde la raíz: `public/horario.txt` se pide como `/horario.txt`. Así se usan imágenes, como `public/logo.png` en `/logo.png`.

#### Comprueba que funciona

1. En la terminal de VS Code, dentro de `mi-primera-app`, escribe `ls src/app`. Debes ver: `app.config.ts  app.css  app.html  app.routes.ts  app.spec.ts  app.ts`.
2. Crea `public/horario.txt` con el texto del ejemplo 2 y guárdalo. Con `npm start` encendido, abre `http://localhost:4200/horario.txt`. Debes ver: «Horario: de 6 a. m. a 8 p. m.».

3. **Rompe y comprueba · 2 min:** cambia el nombre de `public/horario.txt` a `public/horario2.txt` y vuelve a abrir `http://localhost:4200/horario.txt`. Debes ver: el servidor responde 404, porque ya no hay ningún archivo con ese nombre en `public/`. Devuélvele el nombre y el texto vuelve a aparecer.

**Si no ves eso:** `ls` dice que `src` no existe → la terminal está en otra carpeta; entra con `cd mi-primera-app`. En el paso 2 sale la página de Angular en vez del texto → guardaste el archivo en `src/` o en la raíz; va dentro de `public/`, y luego apaga el servidor con Ctrl + C y vuelve a correr `npm start`.

### Tema 2: index.html, main.ts y bootstrapApplication · Básico · 15 min

#### Explicación

El navegador abre `index.html`, que tiene una etiqueta vacía `<app-root>`. Luego se ejecuta `main.ts`, el **punto de entrada**: `bootstrapApplication` (arrancar la aplicación) pone en marcha el **componente raíz** `App`, que Angular dibuja dentro de `<app-root>` porque ese es su **selector**.

```mermaid
flowchart LR
  A[index.html<br/>etiqueta app-root] --> B[main.ts<br/>bootstrapApplication]
  B --> C[app.config.ts<br/>providers]
  B --> D[App<br/>selector app-root]
  D --> E[app.html<br/>lo que se ve]
```

#### Ejemplos

```animacion
ng-arranque
```

![Captura real: con app.html del ejemplo 1, la página solo muestra el título «Panadería La Espiga»](./figures/m03-solo-titulo.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `<app-root>` en `index.html` | Marca el lugar donde Angular dibuja la aplicación | Angular no encuentra dónde dibujar y la página queda en blanco |
| `bootstrapApplication(App, appConfig)` | Arranca la app con el componente raíz y su configuración | Nada se dibuja: no hay quién empiece |
| `selector` del componente raíz | Debe ser igual a la etiqueta de `index.html` | Con otro nombre, Angular no encuentra la etiqueta (`NG05104`) |


Más ejemplos, de a un escalón:

**Ejemplo 1 · La cadena completa, con tu propio título**

Los cuatro archivos que arrancan la aplicación. Solo cambia `app.html`; los otros tres están como los crea `ng new`.

`src/index.html`

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>MiPrimeraApp</title>
  <!-- base href="/": punto de partida para resolver rutas y archivos de la app -->
  <base href="/">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="icon" type="image/x-icon" href="favicon.ico">
</head>
<body>
  <!-- Etiqueta del componente raíz: Angular dibuja aquí toda la aplicación -->
  <app-root></app-root>
</body>
</html>
```

`src/main.ts`

```ts
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

// Arranca la app: crea el componente App con la configuración de app.config.ts
bootstrapApplication(App, appConfig)
  // Si algo falla al arrancar, el error se ve en la consola del navegador
  .catch((err) => console.error(err));
```

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

// @Component convierte la clase en un componente que Angular sabe dibujar
@Component({
  // imports: lo que la plantilla de este componente puede usar
  imports: [RouterOutlet],
  // selector: la etiqueta HTML que lo representa (<app-root>)
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  // signal guarda un valor que la plantilla lee y vuelve a pintar cuando cambia
  protected readonly title = signal('mi-primera-app');
}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<router-outlet />
```

```resultado
<h1>Panadería La Espiga</h1>
```

`selector: 'app-root'` coincide con `<app-root>` de `index.html`: ahí se dibuja `app.html`. `<router-outlet />` no muestra nada todavía; sirve para las rutas (capítulo 18).

**Ejemplo 2 · El título de la pestaña**

El texto de la pestaña del navegador sale de `index.html`, no de Angular.

`src/index.html`

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <!-- Lo que dice <title> es el texto de la pestaña del navegador -->
  <title>Panadería La Espiga</title>
  <base href="/">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="icon" type="image/x-icon" href="favicon.ico">
</head>
<body>
  <!-- Debe coincidir con el selector del componente raíz -->
  <app-root></app-root>
</body>
</html>
```

```resultado
<h1>Panadería La Espiga</h1>
```

La página se ve igual, pero la pestaña ahora dice «Panadería La Espiga». `index.html` es la única página HTML real; todo lo demás lo dibuja Angular dentro de `<app-root>`.

**Ejemplo 3 · Un selector que no encuentra su etiqueta**

`App` cambia su selector a `app-tienda`, pero `index.html` sigue con `<app-root>`.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  imports: [RouterOutlet],
  // Error a propósito: el selector ya no coincide con <app-root> de index.html y la página queda en blanco
  selector: 'app-tienda',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('mi-primera-app');
}
```

```salida
Consola del navegador (F12):
ERROR RuntimeError: NG05104: The selector "app-tienda" did not match any elements. Find more at https://v22.angular.dev/errors/NG05104
```

`ng build` no se queja, pero la página queda en blanco: Angular busca `<app-tienda>` en `index.html` y no la encuentra. Se arregla volviendo a `'app-root'`: el selector y la etiqueta deben llamarse igual.

#### Comprueba que funciona

1. Deja `src/app/app.html` como en el ejemplo 1 y guarda. Debes ver: en la página, solo el título «Panadería La Espiga».
2. Cambia el `<title>` de `src/index.html` como en el ejemplo 2 y guarda. Debes ver: la pestaña del navegador dice «Panadería La Espiga».
3. Cambia el selector de `app.ts` a `'app-tienda'`, guarda y abre la consola con F12. Debes ver: la página en blanco y `NG05104: The selector "app-tienda" did not match any elements`. Vuelve a `'app-root'`: el título regresa.

4. **Rompe y comprueba · 2 min:** en `src/index.html` borra la línea `<app-root></app-root>` y guarda. Debes ver: la página en blanco y, en la consola (F12), `NG05104: The selector "app-root" did not match any elements`. Es el mismo error del paso 3, pero ahora falta la etiqueta en vez de cambiar el selector. Vuelve a poner la línea y regresa el título.

**Si no ves eso:** la pestaña no cambia en el paso 2 → el navegador guardó la página vieja; recarga con F5. En el paso 3 la página sigue normal → no guardaste `app.ts` (la pestaña de VS Code muestra un punto blanco); guarda con Ctrl + S.

### Tema 3: app.config.ts y los providers · Básico · 10 min

#### Explicación

`app.config.ts` guarda la **configuración de la aplicación**: una lista de **providers** (proveedores), que son servicios y valores disponibles en toda la aplicación. `ng new` trae dos: `provideBrowserGlobalErrorListeners()`, que reporta los errores del navegador, y `provideRouter(routes)`, que activa las rutas. `main.ts` se la entrega a `bootstrapApplication`.

#### Ejemplos

```animacion
a03-app-config
```

![Captura real: con LOCALE_ID es-CO registrado, el precio se ve como «$ 2.500,00»](./figures/m03-precio-es-co.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `providers` en `app.config.ts` | Configuran servicios y valores para toda la aplicación | Cada componente tendría que configurarse por separado |
| `registerLocaleData(localeEsCo)` | Carga los datos de idioma de Colombia: separadores, moneda y fechas | Angular no sabe formatear en es-CO y lanza `NG0701` |
| `{ provide: LOCALE_ID, useValue: 'es-CO' }` | Fija el idioma por defecto de los pipes | Los precios salen con formato de Estados Unidos (`COP2,500.00`) |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El archivo como lo crea ng new**

Una página que muestra un precio. No te preocupes por `| currency`: es un pipe (capítulo 6, tema 9) que da formato de moneda; aquí solo importa cómo cambia.

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';

// Configuración global: aquí se registran los servicios de toda la app
export const appConfig: ApplicationConfig = {
  providers: [
    // Reporta en consola los errores que no se atraparon
    provideBrowserGlobalErrorListeners(),
    // Activa el enrutador con las rutas de app.routes.ts
    provideRouter(routes)
  ]
};
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
// CurrencyPipe da formato de moneda con el pipe | currency
import { CurrencyPipe } from '@angular/common';

@Component({
  // El pipe se importa en el componente que lo usa en su plantilla
  imports: [CurrencyPipe],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  // Dato que la plantilla muestra con formato de moneda
  precio = 2500;
}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<p>Pan de bono: {{ precio | currency: 'COP' }}</p>
```

```resultado
<h1>Panadería La Espiga</h1>
<p>Pan de bono: COP2,500.00</p>
```

Sin decirle otra cosa, Angular usa el idioma de Estados Unidos (`en-US`): coma para los miles y punto para los decimales.

**Ejemplo 2 · Un provider para toda la aplicación**

Agregas el idioma de Colombia. `app.ts` y `app.html` quedan igual que en el ejemplo 1.

`src/app/app.config.ts`

```ts
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { registerLocaleData } from '@angular/common';
// Datos de idioma de español de Colombia: separadores, moneda, fechas
import localeEsCo from '@angular/common/locales/es-CO';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';

// Registrar los datos antes de arrancar la app
registerLocaleData(localeEsCo);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // LOCALE_ID: idioma por defecto de los pipes (currency, date, number)
    { provide: LOCALE_ID, useValue: 'es-CO' }
  ]
};
```

```resultado
<h1>Panadería La Espiga</h1>
<p>Pan de bono: $ 2.500,00</p>
```

`{ provide: LOCALE_ID, useValue: 'es-CO' }` le da a toda la aplicación el idioma `es-CO`, y `registerLocaleData` carga sus reglas. Cada provider nuevo es una línea más dentro de `providers`, separada por coma.

**Ejemplo 3 · Olvidar registrar el idioma**

El mismo provider, sin las líneas 2, 3 y 7 del ejemplo 2.

`src/app/app.config.ts`

```ts
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // Error a propósito: se pide es-CO sin registrar sus datos con registerLocaleData
    { provide: LOCALE_ID, useValue: 'es-CO' }
  ]
};
```

```salida
Consola del navegador (F12):
ERROR RuntimeError: NG0701: Missing locale data for the locale "es-CO".
```

`ng build` no se queja, pero en la página solo queda el título: el precio no se puede dibujar sin los datos del idioma. Se arregla con el `registerLocaleData` del ejemplo 2.

#### Comprueba que funciona

1. Copia el `app.ts` y el `app.html` del ejemplo 1 y guarda. Debes ver: «Pan de bono: COP2,500.00».
2. Cambia `app.config.ts` por el del ejemplo 2 y guarda. Debes ver: «Pan de bono: $ 2.500,00»: el provider cambió el idioma de toda la aplicación.
3. Borra las líneas de `registerLocaleData` como en el ejemplo 3, guarda y abre la consola con F12. Debes ver: `NG0701: Missing locale data for the locale "es-CO".` y solo el título en la página.

4. **Rompe y comprueba · 2 min:** con la configuración del ejemplo 2, quita `: 'COP'` del pipe en `app.html` (`{{ precio | currency }}`) y guarda. Debes ver: «Pan de bono: US$ 2.500,00»: el formato es colombiano, pero la moneda por defecto de Angular es el dólar. Vuelve a escribir `currency: 'COP'` y regresa «$ 2.500,00».

**Si no ves eso:** el precio no cambia de formato en el paso 2 → `app.config.ts` no se guardó o el provider quedó fuera de los corchetes de `providers`; revisa la coma antes de `{ provide: LOCALE_ID, … }`. La terminal marca un error en `'@angular/common/locales/es-CO'` → hay un error de escritura en esa ruta; cópiala tal cual.

### Tema 4: ng generate · Básico · 15 min

#### Explicación

`ng generate` (corto: `ng g`) crea piezas de Angular con su estructura lista: componentes, servicios, interfaces, pipes, guards y más. Cada tipo de pieza es un **esquema** (schematic). La opción `--dry-run` muestra qué crearía sin crear nada.

#### Ejemplos

```animacion
ng-generate
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ng g c <nombre>` | Crea la carpeta y los cuatro archivos del componente con nombres consistentes | Habría que crear y nombrar cada archivo a mano, fácil de equivocar |
| Ruta en el nombre (`paginas/inicio`) | Crea las subcarpetas en el mismo paso | Los componentes quedarían todos sueltos en `src/app/` |
| `--dry-run` | Muestra qué se crearía sin tocar nada | Una prueba equivocada llena el proyecto de archivos que luego hay que borrar |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Generar un componente**

Creas el componente `saludo` y miras el archivo principal que dejó.

```salida
$ ng g c saludo
CREATE src/app/saludo/saludo.css (0 bytes)
CREATE src/app/saludo/saludo.spec.ts (532 bytes)
CREATE src/app/saludo/saludo.ts (185 bytes)
CREATE src/app/saludo/saludo.html (21 bytes)
```

`src/app/saludo/saludo.ts`

```ts
import { Component } from '@angular/core';

@Component({
  // Lista vacía: la plantilla de saludo aún no usa otros componentes
  imports: [],
  // Se usa en otras plantillas como <app-saludo></app-saludo>
  selector: 'app-saludo',
  styleUrl: './saludo.css',
  templateUrl: './saludo.html',
})
export class Saludo {}
```

`c` es el atajo de `component`. El nombre `saludo` da la carpeta, los cuatro archivos, el selector `app-saludo` y la clase `Saludo`. `saludo.html` trae `<p>saludo works!</p>`.

**Ejemplo 2 · Dentro de una carpeta, sin crear nada**

La barra `/` pone el componente en una carpeta; `--dry-run` solo muestra lo que haría.

```salida
$ ng g c paginas/inicio --dry-run
CREATE src/app/paginas/inicio/inicio.css (0 bytes)
CREATE src/app/paginas/inicio/inicio.spec.ts (532 bytes)
CREATE src/app/paginas/inicio/inicio.ts (185 bytes)
CREATE src/app/paginas/inicio/inicio.html (21 bytes)

NOTE: The "--dry-run" option means no changes were made.
```

Si la carpeta `paginas` no existe, la crearía. Quita `--dry-run` cuando la lista sea la que quieres.

**Ejemplo 3 · Un esquema mal escrito**

El esquema se escribe en inglés; en español no existe.

```salida
$ ng g componente inicio
Error: Unknown argument: inicio
```

La CLI no crea nada. Escribe `ng g c inicio` (o `ng g component inicio`). `ng g --help` lista todos los esquemas: `component`, `service`, `interface`, `pipe`, `directive`, `guard`, `interceptor`, `resolver`, `environments` y más.

#### Comprueba que funciona

1. Dentro de `mi-primera-app`, ejecuta `ng g c saludo`. Debes ver: cuatro líneas `CREATE src/app/saludo/…` (`saludo.css`, `saludo.spec.ts`, `saludo.ts` y `saludo.html`).
2. Ejecuta `ng g c paginas/inicio --dry-run`. Debes ver: cuatro líneas `CREATE` y al final `NOTE: The "--dry-run" option means no changes were made.`; la carpeta `paginas` no aparece en VS Code.
3. Ejecuta `ng g componente inicio`. Debes ver: `Error: Unknown argument: inicio`.

4. **Rompe y comprueba · 2 min:** ejecuta otra vez `ng g c saludo`, cuando la carpeta `saludo` ya existe. Debes ver: `A merge conflicted on path "/src/app/saludo/saludo.spec.ts".` y ningún archivo nuevo: la CLI no pisa un componente que ya existe. Usa otro nombre (por ejemplo `ng g c saludo-dos --dry-run`) y vuelven las líneas `CREATE`.

**Si no ves eso:** la CLI responde que el comando debe ejecutarse dentro de un workspace de Angular → estás fuera del proyecto; entra con `cd mi-primera-app`. La carpeta `paginas` sí aparece en el paso 2 → olvidaste `--dry-run`; bórrala a mano si no la quieres.

### Tema 5: Standalone, sin NgModules · Básico · 10 min

#### Explicación

Un **componente standalone** (independiente) declara en su propio `imports` lo que usa. Antes, los componentes se registraban en un **NgModule**, un archivo aparte que agrupaba piezas. Desde Angular 17, `ng new` crea todo standalone, y en Angular 22 ya ni hace falta escribir `standalone: true`: es lo normal.

#### Ejemplos

```animacion
ng-standalone
```

![Captura real: App importa Saludo y la página muestra «Panadería La Espiga» y «saludo works!»](./figures/m03-saludo.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `import { Saludo } from …` | Trae la clase del archivo donde vive (TypeScript) | El compilador no sabe qué es `Saludo`: `TS2304` |
| `imports: [Saludo]` | Permite usar `<app-saludo>` en la plantilla de este componente | La plantilla no reconoce la etiqueta: `NG8001` |
| Componente standalone | Cada componente declara lo que usa, sin un `NgModule` intermedio | Habría que mantener un módulo con la lista de todos los componentes |


Más ejemplos, de a un escalón:

**Ejemplo 1 · App usa Saludo**

`App` pone en su `imports` al componente `Saludo` del tema 4.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
// Importa la clase del componente hijo…
import { Saludo } from './saludo/saludo';

@Component({
  // …y la agrega a imports para poder usar <app-saludo> en la plantilla
  imports: [Saludo],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<app-saludo />
```

```resultado
<h1>Panadería La Espiga</h1>
<p>saludo works!</p>
```

Nada más registra a `Saludo`: con estar en el `imports` de `App` basta. El capítulo 4 explica esto a fondo.

**Ejemplo 2 · Sin el import**

El mismo `app.html`, pero `App` ya no dice que usa `Saludo`.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';

@Component({
  // Error a propósito: falta Saludo en imports y la plantilla no reconoce <app-saludo>
  imports: [],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
```

```salida
$ ng build
✘ [ERROR] NG8001: 'app-saludo' is not a known element:
1. If 'app-saludo' is an Angular component, then verify that it is included in the '@Component.imports' of this component.
2. If 'app-saludo' is a Web Component then add 'CUSTOM_ELEMENTS_SCHEMA' to the '@Component.schemas' of this component to suppress this message. Find more at https://next.angular.dev/errors/NG8001 [plugin angular-compiler]

    src/app/app.html:2:0:
      2 │ <app-saludo />
        ╵ ~~~~~~~~~~~~~~
```

Cada componente standalone solo conoce lo que tiene en su `imports`. Vuelve a poner el `import` y `imports: [Saludo]` del ejemplo 1.

**Ejemplo 3 · Reconocer un proyecto viejo, con NgModule**

La misma página escrita a la forma antigua. Lo verás en empresas; Angular 22.3 lo sigue construyendo.

`src/app/app.module.ts`

```ts
import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { App } from './app';
import { Saludo } from './saludo/saludo';

// Forma antigua (NgModule): se muestra para reconocerla en proyectos heredados
@NgModule({
  // declarations: los componentes que pertenecen a este módulo
  declarations: [App, Saludo],
  imports: [BrowserModule],
  // bootstrap: el componente con el que arranca la app
  bootstrap: [App],
})
export class AppModule {}
```

`src/main.ts`

```ts
import { platformBrowser } from '@angular/platform-browser';
import { AppModule } from './app/app.module';

// Arranque antiguo: se arranca un módulo en vez de un componente
platformBrowser().bootstrapModule(AppModule)
  .catch((err) => console.error(err));
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  // standalone: false indica que el componente pertenece a un NgModule
  standalone: false,
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
```

`src/app/saludo/saludo.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-saludo',
  // También declarado en el módulo; en proyectos nuevos se usan componentes standalone
  standalone: false,
  styleUrl: './saludo.css',
  templateUrl: './saludo.html',
})
export class Saludo {}
```

```resultado
<h1>Panadería La Espiga</h1>
<p>saludo works!</p>
```

Las pistas de un proyecto viejo: un archivo `app.module.ts` con `@NgModule`, `standalone: false` y `bootstrapModule` en `main.ts` (muchos usan `platformBrowserDynamic()`, de un paquete que `ng new` ya no instala). Los proyectos nuevos se hacen standalone.

#### Comprueba que funciona

1. Copia el `app.ts` y el `app.html` del ejemplo 1 (necesitas el `Saludo` del tema 4) y guarda. Debes ver: «Panadería La Espiga» y debajo «saludo works!».
2. Quita `Saludo` del `imports` como en el ejemplo 2 y ejecuta `ng build`. Debes ver: `NG8001: 'app-saludo' is not a known element`.
3. Vuelve a poner el `import` y `imports: [Saludo]`, y ejecuta `ng build` otra vez. Debes ver: el build termina sin `✘ [ERROR]` y la página vuelve a mostrar «saludo works!».

4. **Rompe y comprueba · 2 min:** en el `app.ts` del ejemplo 1 borra solo la línea `import { Saludo } from './saludo/saludo';` (deja `imports: [Saludo]`) y ejecuta `ng build`. Debes ver: `✘ [ERROR] TS2304: Cannot find name 'Saludo'.` y además `NG1010: 'imports' must be an array of components, directives, pipes, or NgModules.` Son dos imports distintos y hacen falta los dos. Vuelve a poner la línea y `ng build` termina sin errores.

**Si no ves eso:** en el paso 1 la terminal dice que no encuentra `./saludo/saludo` → no generaste el componente del tema 4 o le diste otro nombre; ejecuta `ng g c saludo`. «saludo works!» no aparece y no hay error → escribiste otra etiqueta en `app.html`; debe ser `<app-saludo />`, igual que el selector.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng3-bootstrap
pregunta: ¿Qué función de main.ts pone en marcha el componente raíz de la aplicación?
texto: bootstrapApplication
pista: Su nombre dice "arrancar la aplicación".
paso: main.ts es el punto de entrada de la aplicación.
paso: Llama a bootstrapApplication con el componente raíz App.
```

```practica
id: ng3-providers
pregunta: ¿Cuántos providers trae por defecto app.config.ts al crear el proyecto con ng new?
respuesta: 2
tolerancia: 0
pista: Uno reporta errores del navegador; el otro activa las rutas.
paso: ng new agrega provideBrowserGlobalErrorListeners() y provideRouter(routes).
paso: Son 2 providers.
```

```practica
id: ng3-standalone
pregunta: En Angular moderno standalone, ¿qué pieza ya NO se necesita para organizar la aplicación?
opciones:
- Los componentes
- [x] Los NgModules
- Los servicios
- app.config.ts
pista: "Standalone" significa que los componentes se valen por sí solos.
paso: Con componentes standalone cada uno declara sus propias dependencias.
paso: Por eso desaparecen los NgModules.
```
