# Módulo 32: Monorepos y microfrontends

**Objetivo:** tener varias aplicaciones y una librería compartida en un mismo workspace con la CLI de Angular, saber qué agregan Nx y Native Federation, y decidir con criterio cuándo vale la pena cada cosa.

**Vienes de:** [Módulo 31: Seguridad](/curso/angular/31).

**Sigues con:** [Módulo 33: Angular Native (opcional)](/curso/angular/33).

Cada ejemplo trae el código completo de cada archivo: cópialo en tu workspace, guarda y tu página o tu terminal deben verse como el resultado.

## Aprende construyendo

### Tema 1: Monorepo · Intermedio · 10 min

#### Explicación

Un **monorepo** (repositorio único) guarda varios proyectos en el mismo repositorio de Git: por ejemplo, la tienda, una aplicación para administrar pedidos y una **librería** con los componentes que usan las dos. Todos comparten un solo `package.json`, así que usan las mismas versiones de Angular.

En la CLI, la lista de proyectos vive en `angular.json`, dentro de `projects`. Se justifica cuando hay varias aplicaciones que comparten código. Con una sola aplicación, un workspace normal (el de todo el curso) es lo correcto.

#### Ejemplos

```animacion
a32-monorepo
```

![Captura real de la terminal: salida de `ng new espiga --no-create-application` ejecutado en el laboratorio](./figures/m32-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Monorepo | Varios proyectos, un solo repo y un solo `node_modules` | Versiones de Angular distintas por proyecto |
| `ng new espiga --no-create-application` | Workspace vacío, listo para varios | — |
| `newProjectRoot` | Dónde caen los proyectos nuevos (`projects/`) | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un workspace vacío, listo para varios proyectos**

Un workspace sin ninguna aplicación adentro: solo la configuración compartida.

```salida
$ ng new espiga --no-create-application --skip-install --skip-git --defaults --ai-config=none
CREATE espiga/.prettierrc (161 bytes)
CREATE espiga/README.md (1459 bytes)
CREATE espiga/.editorconfig (314 bytes)
CREATE espiga/.gitignore (622 bytes)
CREATE espiga/angular.json (183 bytes)
CREATE espiga/package.json (701 bytes)
CREATE espiga/tsconfig.json (787 bytes)
CREATE espiga/.vscode/extensions.json (130 bytes)
CREATE espiga/.vscode/launch.json (470 bytes)
CREATE espiga/.vscode/tasks.json (978 bytes)
```

`angular.json`

```json
{
  "$schema": "./node_modules/@angular/cli/lib/config/schema.json",
  "version": 1,
  "cli": {
    "packageManager": "npm"
  },
  "newProjectRoot": "projects",
  "projects": {
  }
}
```

No hay `src/`: `projects` está vacío. `newProjectRoot` dice dónde irá cada proyecto que generes: en la carpeta `projects/`.

**Ejemplo 2 · El workspace de la tienda al final del capítulo**

La tienda, que sigue en `src/`, más los dos proyectos que vas a crear en los temas 2 y 3.

```salida
$ ls
README.md
angular.json
dist
node_modules
package.json
projects
public
src
tsconfig.app.json
tsconfig.json
tsconfig.spec.json
$ ls projects
admin
ui-espiga
```

Un solo `package.json` y un solo `node_modules` para los tres proyectos (`dist/` aparece al construir): la tienda (`src/`), la administración (`projects/admin`) y la librería (`projects/ui-espiga`).

#### Comprueba que funciona

1. En una carpeta fuera de tu tienda, ejecuta el `ng new espiga --no-create-application …` del ejemplo 1. Debes ver: `CREATE espiga/angular.json` y `CREATE espiga/package.json`, y ninguna línea con `src/`.
2. Abre `espiga/angular.json`. Debes ver: `"newProjectRoot": "projects"` y `"projects": {` vacío.
3. Al terminar el capítulo, en la carpeta de la tienda, ejecuta `ls projects`. Debes ver: `admin` y `ui-espiga`.

**Si no ves eso:** aparece una carpeta `espiga/src` → olvidaste `--no-create-application`; borra la carpeta `espiga` y repite el comando completo. `ng new` se queda haciendo preguntas → faltó `--defaults`.

### Tema 2: ng generate application · Intermedio · 15 min

#### Explicación

`ng generate application <nombre>` crea otra aplicación dentro del mismo workspace, en `projects/<nombre>`, y la registra en `angular.json`. Desde ahí, cada comando de la CLI recibe el nombre del proyecto: `ng build admin`, `ng serve admin`, `ng test admin`. Sin nombre, los comandos usan la aplicación de la raíz (la tienda).

#### Ejemplos

```animacion
a32-ng-g-application
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ng g application admin` | Otra app en `projects/admin` | Otro repo con otro package.json |
| `ng build admin` / `ng serve admin --port 4201` | Cada app se construye y sirve por nombre | El puerto 4200 ya está ocupado por la tienda |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Crear la administración**

Dentro de la carpeta de la tienda (creada con `ng new tienda`), una segunda aplicación.

```salida
$ ng generate application admin
CREATE projects/admin/src/app/app.css (0 bytes)
CREATE projects/admin/src/app/app.spec.ts (679 bytes)
CREATE projects/admin/src/app/app.ts (288 bytes)
CREATE projects/admin/src/app/app.html (20144 bytes)
CREATE projects/admin/src/main.ts (222 bytes)
CREATE projects/admin/src/app/app.config.ts (312 bytes)
CREATE projects/admin/src/app/app.routes.ts (77 bytes)
CREATE projects/admin/tsconfig.app.json (402 bytes)
CREATE projects/admin/tsconfig.spec.json (413 bytes)
CREATE projects/admin/public/favicon.ico (15086 bytes)
CREATE projects/admin/src/index.html (291 bytes)
CREATE projects/admin/src/styles.css (80 bytes)
UPDATE angular.json (3710 bytes)
UPDATE tsconfig.json (1037 bytes)
```

Es la misma estructura de `ng new`, pero dentro de `projects/admin`. En `angular.json` ahora hay dos proyectos: `tienda` (con `"root": ""`) y `admin` (con `"root": "projects/admin"`).

**Ejemplo 2 · Su página y su construcción**

La administración con un título propio, construida por su nombre.

`projects/admin/src/app/app.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  // La segunda aplicación del workspace: vive en projects/admin y se construye aparte
  template: `<h1>Administración</h1>`,
})
export class App {}
```

```salida
$ ng build admin
Initial chunk files | Names         |  Raw size | Estimated transfer size
main-NR4P4G6C.js    | main          | 192.24 kB |                52.30 kB
styles-5INURTSO.css | styles        |   0 bytes |                 0 bytes

                    | Initial total | 192.24 kB |                52.30 kB

Application bundle generation complete. [15.790 seconds]

Output location: ~/tienda/dist/admin
```

```resultado
<h1>Administración</h1>
```

Como el `template` va dentro del archivo, puedes borrar `app.html` y `app.css` de `admin`. Cada aplicación se construye en su propia carpeta: `dist/admin` y `dist/tienda`.

**Ejemplo 3 · Las dos aplicaciones a la vez**

`ng serve admin` en otro puerto, para que la tienda siga en el 4200.

```salida
$ ng serve admin --port 4201
Initial chunk files | Names         |  Raw size
main.js             | main          |   4.70 kB |
styles.css          | styles        | 110 bytes |

                    | Initial total |   4.81 kB

Application bundle generation complete. [12.203 seconds]

Watch mode enabled. Watching for file changes...
NOTE: Raw file sizes do not reflect development server per-request transformations.
  ➜  Local:   http://localhost:4201/
```

En otra terminal, `ng serve` (sin nombre) sigue sirviendo la tienda en `http://localhost:4200/`.

#### Comprueba que funciona

1. En la carpeta de la tienda, ejecuta `ng generate application admin`. Debes ver: líneas `CREATE projects/admin/src/…` y, al final, `UPDATE angular.json` y `UPDATE tsconfig.json`.
2. Cambia `projects/admin/src/app/app.ts` como en el ejemplo 2 y ejecuta `ng build admin`. Debes ver: `Application bundle generation complete.` y un `Output location:` que termina en `dist/admin`.
3. Ejecuta `ng serve admin --port 4201` y abre `http://localhost:4201/`. Debes ver: «Administración». Con `ng serve` en otra terminal, `http://localhost:4200/` sigue mostrando la tienda.

**Si no ves eso:** `ng serve admin` dice que el puerto está en uso → olvidaste `--port 4201` y la tienda ya ocupa el 4200. La página de `admin` muestra la bienvenida de Angular → guardaste el `app.ts` en `src/app` de la tienda y no en `projects/admin/src/app`.

### Tema 3: ng generate library · Intermedio · 20 min

#### Explicación

Una **librería** es un proyecto que no se abre en el navegador: guarda componentes, servicios o funciones para que los usen varias aplicaciones. `ng generate library <nombre>` la crea en `projects/<nombre>`.

Su archivo **public-api.ts** es la puerta de entrada: solo lo que se exporta ahí se puede importar desde afuera. En Angular 22.3, la librería se construye con el builder `@angular/build:library`, sin instalar nada más.

#### Ejemplos

```animacion
a32-ng-g-library
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ng g library ui-espiga` | Librería compartida en `projects/ui-espiga` | Componentes copiados en cada app |
| `public-api.ts` | Lo que la librería expone | — |
| Prefijo `lib-` | Sus selectores no chocan con los de las apps | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Crear la librería**

La librería `ui-espiga`, para los componentes compartidos.

```salida
$ ng generate library ui-espiga
CREATE projects/ui-espiga/README.md (1440 bytes)
CREATE projects/ui-espiga/package.json (217 bytes)
CREATE projects/ui-espiga/tsconfig.lib.json (419 bytes)
CREATE projects/ui-espiga/tsconfig.spec.json (441 bytes)
CREATE projects/ui-espiga/src/public-api.ts (76 bytes)
CREATE projects/ui-espiga/src/lib/ui-espiga.spec.ts (547 bytes)
CREATE projects/ui-espiga/src/lib/ui-espiga.ts (203 bytes)
UPDATE angular.json (4435 bytes)
UPDATE tsconfig.json (1252 bytes)
```

`projects/ui-espiga/src/lib/ui-espiga.ts`

```ts
import { Component } from '@angular/core';

@Component({
  imports: [],
  // Así lo genera ng g library: prefijo lib- para no chocar con los selectores de las apps
  selector: 'lib-ui-espiga',
  styles: ``,
  template: ` <p>ui-espiga works!</p> `,
})
export class UiEspiga {}
```

El componente de ejemplo usa el prefijo `lib`, no `app`: así se distingue lo que viene de la librería.

**Ejemplo 2 · La tarjeta de producto**

El componente de ejemplo se cambia por una tarjeta con dos `input.required` (capítulo 8), y se construye.

`projects/ui-espiga/src/lib/ui-espiga.ts`

```ts
import { Component, input } from '@angular/core';

@Component({
  // Componente de la librería: no sabe nada de las aplicaciones que lo usan
  selector: 'lib-tarjeta-producto',
  template: `
    <article class="tarjeta">
      <h2>{{ nombre() }}</h2>
      <p>{{ precio() }}</p>
    </article>
  `,
})
export class TarjetaProducto {
  // Los datos llegan por input: así sirve igual en la tienda y en la administración
  nombre = input.required<string>();
  precio = input.required<number>();
}
```

`projects/ui-espiga/src/public-api.ts`

```ts
/*
 * Public API Surface of ui-espiga
 */

export * from './lib/ui-espiga';
```

```salida
$ ng build ui-espiga
Compiling ui-espiga...
Library bundle generation complete. [11.310 seconds]
Output location: ~/tienda/dist/ui-espiga
```

`public-api.ts` no cambió: ya exportaba todo lo de `ui-espiga.ts`, así que `TarjetaProducto` queda a la vista. La librería construida queda en `dist/ui-espiga`.

**Ejemplo 3 · La prueba de la librería**

La prueba que generó la CLI, cambiada para la tarjeta.

`projects/ui-espiga/src/lib/ui-espiga.spec.ts`

```ts
import { TestBed } from '@angular/core/testing';
import { TarjetaProducto } from './ui-espiga';

describe('TarjetaProducto', () => {
  it('muestra el nombre y el precio', async () => {
    const fixture = TestBed.createComponent(TarjetaProducto);
    // setInput da valor a los input.required antes de dibujar
    fixture.componentRef.setInput('nombre', 'Pan de bono');
    fixture.componentRef.setInput('precio', 2500);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Pan de bono');
  });
});
```

```salida
$ ng test ui-espiga --watch=false
 Test Files  1 passed (1)
      Tests  1 passed (1)
```

`setInput` le da a la tarjeta los datos que normalmente le pasaría la aplicación (capítulo 22).

#### Comprueba que funciona

1. Ejecuta `ng generate library ui-espiga`. Debes ver: `CREATE projects/ui-espiga/src/public-api.ts` y `CREATE projects/ui-espiga/src/lib/ui-espiga.ts`.
2. Cambia `ui-espiga.ts` por la tarjeta del ejemplo 2 y ejecuta `ng build ui-espiga`. Debes ver: `Compiling ui-espiga...` y `Library bundle generation complete.`
3. Cambia `ui-espiga.spec.ts` como en el ejemplo 3 y ejecuta `ng test ui-espiga --watch=false`. Debes ver: `Tests  1 passed (1)`.

4. **Rompe y comprueba · 2 min:** en `projects/ui-espiga/src/public-api.ts` borra la línea `export * from './lib/ui-espiga';`, ejecuta `ng build ui-espiga` y después `ng build admin`. Debes ver: `✘ [ERROR] TS2305: Module '"ui-espiga"' has no exported member 'TarjetaProducto'.` Lo que no sale por `public-api.ts` no existe para las demás aplicaciones. Vuelve a ponerla y construye la librería.

**Si no ves eso:** la prueba falla porque no encuentra `UiEspiga` → el `.spec.ts` sigue siendo el que generó la CLI; cámbialo para que importe `TarjetaProducto`. La prueba falla porque falta un input requerido → los dos `setInput` (`nombre` y `precio`) deben ir antes de `await fixture.whenStable()`.

### Tema 4: Importar una librería del workspace · Intermedio · 15 min

#### Explicación

La CLI agregó en `tsconfig.json` un **alias de ruta** (paths): `"ui-espiga": ["./dist/ui-espiga"]`. Gracias a él, cualquier aplicación del workspace escribe `import { TarjetaProducto } from 'ui-espiga'`, como si fuera un paquete de npm. El alias apunta a la carpeta **construida**: primero se construye la librería y después la aplicación.

#### Ejemplos

```animacion
a32-usar-libreria
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `paths` en `tsconfig.json` | `import … from 'ui-espiga'` como un paquete | Rutas relativas larguísimas |
| Apunta a `dist/ui-espiga` | Primero `ng build ui-espiga`, después la app | `Could not resolve "ui-espiga"` |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El error: usarla sin construirla**

La administración importa la tarjeta, pero `dist/ui-espiga` todavía no existe.

`projects/admin/src/app/app.ts`

```ts
import { Component } from '@angular/core';
// Error a propósito: el alias apunta a dist/ui-espiga, que todavía no existe
import { TarjetaProducto } from 'ui-espiga';

@Component({
  selector: 'app-root',
  imports: [TarjetaProducto],
  template: `
    <h1>Administración</h1>
    <lib-tarjeta-producto nombre="Pan de bono" [precio]="2500" />
  `,
})
export class App {}
```

```salida
$ ng build admin
✘ [ERROR] Could not resolve "ui-espiga"

    projects/admin/src/app/app.ts:2:32:
      2 │ import { TarjetaProducto } from 'ui-espiga';
        ╵                                 ~~~~~~~~~~~

✘ [ERROR] TS2307: Cannot find module 'ui-espiga' or its corresponding type declarations. [plugin angular-compiler]

✘ [ERROR] NG1010: 'imports' must be an array of components, directives, pipes, or NgModules.
  Value could not be determined statically. [plugin angular-compiler]
```

Los tres errores tienen la misma causa: no hay nada en `dist/ui-espiga`. El tercero sale porque, sin la librería, Angular no sabe qué es `TarjetaProducto`.

**Ejemplo 2 · Construir primero la librería**

El mismo `app.ts`, con la librería construida antes.

```salida
$ ng build ui-espiga
Library bundle generation complete.
$ ng build admin
                    | Initial total | 194.34 kB |                52.99 kB
Application bundle generation complete.
Output location: ~/tienda/dist/admin
```

```resultado
<h1>Administración</h1>
<article class="tarjeta"><h2>Pan de bono</h2><p>2500</p></article>
```

`projects/admin/src/app/app.ts` queda igual que en el ejemplo 1. Si cambias la tarjeta, vuelve a correr `ng build ui-espiga` antes de construir la aplicación.

**Ejemplo 3 · La misma tarjeta en la tienda**

La tienda, en `src/`, usa la misma librería con otro producto.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { TarjetaProducto } from 'ui-espiga';

@Component({
  selector: 'app-root',
  // La tienda usa la misma tarjeta que la administración
  imports: [TarjetaProducto],
  template: `
    <h1>Panadería La Espiga</h1>
    <lib-tarjeta-producto nombre="Almojábana" [precio]="2200" />
  `,
})
export class App {}
```

```resultado
<h1>Panadería La Espiga</h1>
<article class="tarjeta"><h2>Almojábana</h2><p>2200</p></article>
```

Dos aplicaciones, un solo componente: lo que cambies en la librería llega a las dos después de `ng build ui-espiga`.

#### Comprueba que funciona

1. Borra la carpeta `dist/ui-espiga` (si existe), guarda el `app.ts` de `admin` del ejemplo 1 y ejecuta `ng build admin`. Debes ver: `✘ [ERROR] Could not resolve "ui-espiga"` y `TS2307: Cannot find module 'ui-espiga'`.
2. Ejecuta `ng build ui-espiga` y luego `ng build admin`. Debes ver: `Application bundle generation complete.`; con `ng serve admin --port 4201`, «Administración» y la tarjeta «Pan de bono» con «2500».
3. Guarda el `src/app/app.ts` de la tienda del ejemplo 3 y abre `localhost:4200`. Debes ver: «Panadería La Espiga» y la tarjeta «Almojábana» con «2200».

**Si no ves eso:** sigue `Could not resolve "ui-espiga"` después de construirla → en `tsconfig.json` falta el alias `"ui-espiga": ["./dist/ui-espiga"]`, o se llama distinto. Cambiaste la tarjeta y no se ve el cambio → vuelve a correr `ng build ui-espiga`: el alias apunta a lo construido.

### Tema 5: Nx · Avanzado · 15 min

#### Explicación

**Nx** es una herramienta de la empresa Nrwl (no del equipo de Angular) para monorepos grandes. Usa los mismos builders de Angular por debajo y agrega tres cosas: una **caché** que no repite lo que ya se construyó, **affected** (trabajar solo en los proyectos que tu cambio tocó) y un **grafo** de quién depende de quién.

En Nx las aplicaciones van en `apps/` y las librerías en `libs/`. Su alias apunta al **código fuente** de la librería, no a `dist/`: no hay que construirla primero.

#### Ejemplos

```animacion
a32-nx
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Nx | Caché, `affected` y grafo sobre los builders de Angular | Construirlo todo en cada cambio |
| `create-nx-workspace` hoy | Baja una plantilla (`shop`, `api`); el alias es `@org/<lib>` | — |
| `nx run-many -t build` dos veces | La segunda sale de la caché (3/3) | — |
| `nx show projects --affected` | Compara contra el último commit de Git | Con todo confirmado responde `[]` |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un workspace de Nx con la tienda**

`create-nx-workspace` crea el workspace e instala todo. Ojo: hoy ya no genera una app con tu `--appName`: descarga una plantilla (`nrwl/angular-template`) que trae las apps `shop`, `api` y `shop-e2e` en `apps/`. El nombre que pongas (`espiga-nx`) es solo la carpeta del workspace.

```salida
$ npx create-nx-workspace@24.1.1 espiga-nx --preset=angular-monorepo --appName=tienda --style=css --bundler=esbuild --e2eTestRunner=none --unitTestRunner=vitest --ssr=false --nxCloud=skip --interactive=false --aiAgents=none --linter=none --formatter=none

{"stage":"installing","message":"Installing dependencies with npm..."}
{"stage":"configuring","message":"Successfully created the workspace: /tmp/espiga-nx"}
{"stage":"complete","success":true,"result":{"title":"Nx Workspace Created Successfully","workspaceName":"espiga-nx","template":"nrwl/angular-template"}}
```

Las opciones responden de una vez las preguntas que haría. Dos cosas para saber: Nx 24.1.1 instala Angular `~22.2.0`, no la 22.3 del curso (Nx trae la versión que él soporta), y `ls apps` muestra `api`, `shop` y `shop-e2e`, las apps de la plantilla.

**Ejemplo 2 · La administración y la librería**

Los generadores de Nx hacen lo mismo que `ng generate`, en `apps/` y `libs/`.

```salida
$ npx nx g @nx/angular:application apps/admin
 NX  Generating @nx/angular:application
CREATE apps/admin/project.json
CREATE apps/admin/src/app/app.ts
CREATE apps/admin/src/main.ts
$ npx nx g @nx/angular:library libs/ui-espiga --unitTestRunner=none
 NX  Generating @nx/angular:library
CREATE libs/ui-espiga/project.json
CREATE libs/ui-espiga/src/index.ts
UPDATE tsconfig.base.json
CREATE libs/ui-espiga/src/lib/ui-espiga/ui-espiga.ts
```

`libs/ui-espiga/src/lib/ui-espiga/ui-espiga.ts`

```ts
import { Component, input } from '@angular/core';

@Component({
  // La misma tarjeta, ahora dentro de libs/ en el workspace de Nx
  selector: 'lib-tarjeta-producto',
  template: `
    <article class="tarjeta">
      <h2>{{ nombre() }}</h2>
      <p>{{ precio() }}</p>
    </article>
  `,
})
export class TarjetaProducto {
  nombre = input.required<string>();
  precio = input.required<number>();
}
```

`apps/admin/src/app/app.ts`

```ts
import { Component } from '@angular/core';
// En Nx el alias apunta al código fuente: no hay que construir la librería antes
import { TarjetaProducto } from '@org/ui-espiga';

@Component({
  selector: 'app-root',
  imports: [TarjetaProducto],
  template: `
    <h1>Administración</h1>
    <lib-tarjeta-producto nombre="Pan de bono" [precio]="2500" />
  `,
})
export class App {}
```

```resultado
<h1>Administración</h1>
<article class="tarjeta"><h2>Pan de bono</h2><p>2500</p></article>
```

La página de `admin` se abre con `npx nx serve admin` (o se construye con `npx nx build admin`). El alias que crea la plantilla es `@org/ui-espiga` (su *scope* de npm es `@org`, no el nombre del workspace) y apunta a `libs/ui-espiga/src/index.ts`: al código fuente, sin construir la librería primero.

**Ejemplo 3 · La caché y affected**

Construir dos veces, y preguntar qué proyectos toca un cambio en la librería.

```salida
$ npx nx run-many -t build
 NX   3 tasks: 3 succeeded
  Cache:             0/3 hit (0%)
$ npx nx run-many -t build
 NX   3 tasks: 3 succeeded, 3 cached
  Cache:             3/3 hit (100%)
$ npx nx show projects --affected
["ui-espiga","admin","admin-e2e"]
```

La segunda construcción terminó en milisegundos: nada cambió, así que Nx copió el resultado guardado de las tres apps (`shop`, `api` y `admin`). `affected` compara contra el último commit de Git: con todo confirmado responde `[]`; el `["ui-espiga","admin","admin-e2e"]` salió con un cambio sin commit en la tarjeta, porque `admin` (y su e2e) usan la librería y `shop` no. Con un cambio solo en `apps/admin`, la respuesta fue `["admin","admin-e2e"]`.

#### Comprueba que funciona

1. En una carpeta aparte, ejecuta el `npx create-nx-workspace@24.1.1 espiga-nx …` del ejemplo 1. Debes ver: `✔ Successfully created the workspace: espiga-nx`.
2. Dentro de `espiga-nx`, corre los dos generadores del ejemplo 2, guarda la tarjeta y el `app.ts` de `admin`, y abre `admin` con `npx nx serve admin`. Debes ver: «Administración» con «Pan de bono» y «2500».
3. Ejecuta dos veces `npx nx run-many -t build`. Debes ver: la primera vez, `Cache: 0/3 hit (0%)`; la segunda, `3 cached` y `Cache: 3/3 hit (100%)`.

**Si no ves eso:** el import no compila → el alias de la plantilla es `@org/ui-espiga`; míralo en `tsconfig.base.json`. La segunda construcción no usa la caché → cambiaste algún archivo entre las dos; corre el comando una tercera vez sin tocar nada.

### Tema 6: Microfrontends y Native Federation · Avanzado · 20 min

#### Explicación

Un **microfrontend** es un pedazo de la aplicación que un equipo construye y **publica por su cuenta**, en su propio servidor; la aplicación principal (el **host**) lo carga cuando hace falta. El pedazo que se carga se llama **remoto**.

**Native Federation** (`@angular-architects/native-federation`) hace eso con estándares del navegador (módulos ES y mapas de importación). Su versión para Angular 22.3 es la 22.3.0. Un **manifiesto** (`federation.manifest.json`) le dice al host dónde está publicado cada remoto.

#### Ejemplos

```animacion
a32-native-federation
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Native Federation | Microfrontends con módulos ES y mapas de importación | — |
| `remoteEntry.json` | Lo que el remoto publica | — |
| `federation.manifest.json` | Le dice al host dónde vive cada remoto | `NFError: Failed to load module` si el remoto está apagado |
| `loadRemoteModule('pedidos','./Component')` | El host carga la ruta desde otro servidor | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El remoto: la aplicación de pedidos**

En el workspace de la tienda, `ng generate application pedidos` y después `ng add` la convierte en remoto.

```salida
$ ng add @angular-architects/native-federation@22.3.0 --project pedidos --port 4201 --type remote
✔ Installing package
Switching project to the application builder using esbuild ...
CREATE projects/pedidos/tsconfig.federation.json (78 bytes)
CREATE projects/pedidos/federation.config.mjs (812 bytes)
CREATE projects/pedidos/src/bootstrap.ts (219 bytes)
UPDATE angular.json (3912 bytes)
UPDATE projects/pedidos/src/main.ts (255 bytes)
UPDATE package.json (928 bytes)
√ Packages installed successfully.
```

`projects/pedidos/src/app/app.ts`

```ts
import { Component } from '@angular/core';

@Component({
  // El remoto: una aplicación aparte que el host carga desde otro servidor
  selector: 'app-pedidos',
  template: `
    <h2>Pedidos</h2>
    <p>Pan de bono x 2</p>
  `,
})
export class App {}
```

En `federation.config.mjs`, el esquema ya dejó `exposes: { './Component': './projects/pedidos/src/app/app.ts' }`: ese archivo es lo que el remoto ofrece. `ng build pedidos` deja en `dist/pedidos/browser` un `remoteEntry.json`, la «ficha» que lee el host.

**Ejemplo 2 · El host carga el remoto en una ruta**

La tienda se convierte en host y carga `pedidos` en `/pedidos`.

También con `ng add` (no con `ng g …:init`: el `ng add` del remoto deja instalado el orquestador, no la colección de schematics, y el `ng g` termina en `Collection "@angular-architects/native-federation" cannot be resolved.`). `--project` lleva el nombre de tu aplicación en `angular.json` (en el curso, `mi-primera-app`).

```salida
$ ng add @angular-architects/native-federation@22.3.0 --project mi-primera-app --port 4200 --type dynamic-host
CREATE public/federation.manifest.json (56 bytes)
CREATE tsconfig.federation.json (78 bytes)
CREATE federation.config.mjs (735 bytes)
CREATE src/bootstrap.ts (222 bytes)
UPDATE angular.json (4803 bytes)
UPDATE src/main.ts (279 bytes)
UPDATE package.json (928 bytes)
```

`public/federation.manifest.json`

```json
{
  "pedidos": "http://localhost:4201/remoteEntry.json"
}
```

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { loadRemoteModule } from '@angular-architects/native-federation';

export const routes: Routes = [
  {
    path: 'pedidos',
    // Busca pedidos en federation.manifest.json y carga lo que expone como ./Component
    loadComponent: () => loadRemoteModule('pedidos', './Component').then((m) => m.App),
  },
];
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  // Esta ruta trae el remoto; si su servidor está apagado, la navegación falla
  template: `
    <h1>Panadería La Espiga</h1>
    <a routerLink="/pedidos">Ver pedidos</a>
    <router-outlet />
  `,
})
export class App {}
```

```resultado
<h1>Panadería La Espiga</h1>
<a href="/pedidos">Ver pedidos</a>
<h2>Pedidos</h2>
<p>Pan de bono x 2</p>
```

Eso se ve después de tocar «Ver pedidos», con la tienda construida y `dist/pedidos/browser` servido en el puerto 4201. «Pedidos» llegó de otro servidor: cambiar la dirección del manifiesto apunta a otro sin volver a construir la tienda.

**Ejemplo 3 · El remoto apagado**

Los mismos archivos del ejemplo 2, pero sin nada en el puerto 4201.

```salida
Consola del navegador (F12):
Failed to load resource: net::ERR_CONNECTION_REFUSED
[NF][6]: Failed to load module pedidos/./Component:  {error: NFError: Remote 'pedidos' is not initialized.
ERROR NFError: Failed to load module pedidos/./Component
```

```resultado
<h1>Panadería La Espiga</h1>
<a href="/pedidos">Ver pedidos</a>
```

La tienda sigue funcionando, pero la ruta `/pedidos` no abre: el clic no lleva a ningún lado. Ese es el costo nuevo: cada remoto es un servidor más que tiene que estar arriba.

#### Comprueba que funciona

1. En la tienda, crea `pedidos` con `ng generate application pedidos` y ejecuta el `ng add @angular-architects/native-federation@22.3.0 --project pedidos --port 4201 --type remote`. Debes ver: `CREATE projects/pedidos/federation.config.mjs` y `√ Packages installed successfully.`
2. Guarda el `app.ts` de `pedidos`, ejecuta `ng build pedidos` y mira `dist/pedidos/browser`. Debes ver: el archivo `remoteEntry.json`.
3. Convierte la tienda en host como en el ejemplo 2 y construye (`ng build`). Sirve `dist/pedidos/browser` en el 4201 con CORS (`npx http-server dist/pedidos/browser -p 4201 --cors`, porque el host lo pide desde otro puerto) y `dist/mi-primera-app/browser` en el 4200. Toca «Ver pedidos». Debes ver: «Pedidos» y «Pan de bono x 2». Apaga el servidor del 4201 y recarga: en la consola, `ERROR NFError: Failed to load module pedidos/./Component`.

**Si no ves eso:** sale `ERR_CONNECTION_REFUSED` con el remoto encendido → el puerto del manifiesto (`http://localhost:4201/remoteEntry.json`) no es el mismo en que sirves `pedidos`. El host no encuentra `./Component` → el nombre en `loadRemoteModule('pedidos', './Component')` debe ser igual al de `exposes` en `federation.config.mjs`.

### Tema 7: El error más común · Avanzado · 10 min

#### Explicación

Partir la aplicación antes de tiempo. Los microfrontends resuelven un problema de **organización** (varios equipos que no quieren esperarse para publicar), no de código. Con un solo equipo, agregan servidores, versiones que deben coincidir y errores que solo aparecen al juntar las partes, como el del remoto apagado del tema 6. La regla: solo si el tamaño del equipo lo justifica.

#### Ejemplos

```animacion
a32-criterio
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Microfrontends | Resuelven organización (equipos), no código | Servidores y versiones de más sin necesidad |
| Un solo equipo | Monorepo con librerías basta | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Preguntas antes de dividir**

Cuatro preguntas, en orden; la primera que responda «no» te dice dónde quedarte.

1. ¿Hay más de una aplicación? Si no, sigue con un workspace normal.
2. ¿Comparten código? Si sí, un monorepo con la CLI (`projects/`) y una librería (temas 2 a 4).
3. ¿Las pruebas y construcciones del monorepo ya tardan demasiado? Ahí entra Nx, con su caché y `affected` (tema 5).
4. ¿Hay varios equipos que necesitan publicar su parte sin esperar a los demás? Solo entonces, microfrontends (tema 6).

**Ejemplo 2 · La Panadería La Espiga**

Las mismas preguntas, aplicadas a la panadería.

1. Hoy: una persona, una tienda. Lo correcto es un workspace normal.
2. Si llega la aplicación de administración: `ng generate application admin` y la librería `ui-espiga`.
3. Microfrontends tendrían sentido si la tienda, los pagos y los domicilios los hicieran tres empresas distintas, cada una con su servidor.

#### Comprueba que funciona

1. En tu proyecto, ejecuta `ls projects` (o abre la sección `projects` de `angular.json`). Debes ver: con la tienda de todo el curso, la carpeta no existe y `angular.json` tiene un solo proyecto: la respuesta a la pregunta 1 es «no» y te quedas en un workspace normal.
2. En el workspace de este capítulo, repite `ls projects`. Debes ver: `admin` y `ui-espiga`: hay más de una aplicación y comparten código, así que el monorepo con la CLI (temas 2 a 4) es el lugar correcto.
3. Repasa el ejemplo 3 del tema 6 (remoto apagado). Debes ver: el costo concreto de dividir, `ERROR NFError: Failed to load module pedidos/./Component`, que con un solo equipo no tendrías.

**Si no ves eso:** en el paso 1 aparece `projects` en tu tienda → ya creaste ahí las aplicaciones de este capítulo; mira tu proyecto original del capítulo anterior. Te cuesta responder la pregunta 4 → si no hay varios equipos con servidores propios, la respuesta es «no».

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng32-monorepo
pregunta: ¿Qué es un monorepo?
opciones:
- Un proyecto sin control de versiones
- [x] Varios proyectos en un mismo repositorio Git, con un solo package.json
- Un repositorio solo para librerías
- Un servidor de despliegue
pista: "Mono" = uno solo (el repositorio).
paso: Varias apps y librerías viven juntas en un repositorio.
paso: Comparten un package.json, así que usan las mismas versiones.
```

```practica
id: ng32-library
pregunta: ¿Qué comando crea una librería dentro del workspace para compartir código entre aplicaciones?
texto: ng generate library
texto: ng g library
pista: Como ng generate application, pero para una librería.
paso: ng generate application crea otra app en el workspace.
paso: ng generate library crea una librería reutilizable por varias apps.
```

```practica
id: ng32-cuando
pregunta: ¿Cuándo se justifica un monorepo con CLI?
opciones:
- Siempre, para cualquier app
- [x] Cuando hay varias aplicaciones que comparten código
- Nunca, es obsoleto
- Solo para pruebas E2E
pista: Con una sola app, un workspace normal basta.
paso: Una sola aplicación no necesita la complejidad de un monorepo.
paso: Se justifica cuando varias apps comparten librerías.
```
