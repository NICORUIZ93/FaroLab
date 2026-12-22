# Módulo 25: Despliegue y CI/CD

**Objetivo:** construir la aplicación para producción y leer lo que dice `ng build`, poner límites de peso, usar entornos, publicarla en Nginx sin el 404 al recargar, automatizar pruebas y construcción con GitHub Actions y actualizar Angular con `ng update`.

**Vienes de:** [Módulo 24: Autenticación](/curso/angular/24).

**Sigues con:** [Módulo 26: Gestión de estado global](/curso/angular/26).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

En cada ejemplo está el código completo: escríbelo en tu aplicación (carpeta `src/app`, capítulo 0), guarda y corre el comando; debes ver lo mismo.

## Aprende construyendo

### Tema 1: ng build y la carpeta dist/<app>/browser · Básico · 15 min

#### Explicación

**Construir** (build) es convertir tu proyecto en archivos que cualquier servidor web puede entregar. `ng build` lo hace en modo **producción** (production): achica el código, quita lo que no se usa y le pone a cada archivo un **hash**, un código en el nombre que cambia cuando cambia el contenido. El resultado queda en `dist/<nombre-del-proyecto>/browser`, y esa carpeta es lo único que se sube al servidor.

#### Ejemplos

```animacion
a25-ng-build
```

![Captura real de la terminal: salida de `ng build` ejecutado en el laboratorio](./figures/m25-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ng build` | Compila y deja la app lista en `dist/<app>/browser` | — |
| `--configuration development` | Sin minificar, para depurar | Archivos grandes y legibles en producción |
| `index.html` + `main-….js` | Lo que el servidor debe entregar | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Construir y mirar qué quedó**

La página más simple de la panadería, construida para producción.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
// Componente mínimo: lo que importa en este tema es lo que produce ng build
export class App {}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<p>Pan de bono, almojábana y mantecada.</p>
```

```salida
$ ng build
Initial chunk files | Names         |  Raw size | Estimated transfer size
main-MT3BJZOD.js    | main          | 192.30 kB |                52.34 kB
styles-5INURTSO.css | styles        |   0 bytes |                 0 bytes

                    | Initial total | 192.30 kB |                52.34 kB

Application bundle generation complete. [16.601 seconds]
```

```salida
$ ls dist/mi-primera-app/browser
favicon.ico
index.html
main-MT3BJZOD.js
styles-5INURTSO.css
```

Cuatro archivos: la página (`index.html`), el código (`main-…js`), los estilos y lo que había en `public/`. `MT3BJZOD` es el hash.

**Ejemplo 2 · Producción contra development**

El mismo código, construido sin achicar.

```salida
$ ng build --configuration development
Initial chunk files | Names         | Raw size
main.js             | main          |  1.36 MB | 
styles.css          | styles        | 95 bytes | 

                    | Initial total |  1.36 MB

Application bundle generation complete. [11.303 seconds]
```

```salida
$ ls dist/mi-primera-app/browser
favicon.ico
index.html
main.js
main.js.map
styles.css
styles.css.map
```

1,36 MB contra 192,30 kB, sin hash y con archivos `.map` para depurar. Al servidor siempre va lo de `ng build` sin opciones.

#### Comprueba que funciona

1. Guarda `app.ts` y `app.html` del ejemplo 1 y, en la carpeta del proyecto, ejecuta `ng build`. Debes ver: una tabla que empieza con `Initial chunk files` y, al final, `Application bundle generation complete.`
2. Ejecuta `ls dist/mi-primera-app/browser` (en Windows, `dir`). Debes ver: `favicon.ico`, `index.html`, un `main-…js` y un `styles-…css`; las letras después del guion son el hash y pueden ser otras en tu computador.
3. Ejecuta `ng build --configuration development` y vuelve a listar la carpeta. Debes ver: `main.js` y `main.js.map`, sin hash, y `Initial total` cerca de `1.36 MB`.

**Si no ves eso:** `ls` dice que la carpeta no existe → tu proyecto tiene otro nombre; mira el nombre dentro de `dist/` y úsalo. `ng` no se reconoce → estás fuera de la carpeta del proyecto o no instalaste el CLI; entra con `cd` o usa `npx ng build`.

### Tema 2: Initial chunk files y Lazy chunk files · Básico · 15 min

#### Explicación

Un **chunk** es un trozo del JavaScript de tu aplicación. `ng build` los muestra en dos grupos: **Initial chunk files**, lo que el navegador descarga al abrir la página, y **Lazy chunk files**, lo que se descarga después, cuando hace falta (una ruta con `loadComponent` o un `@defer`). La columna **Estimated transfer size** es lo que viaja comprimido por la red.

#### Ejemplos

```animacion
a25-initial-lazy
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Initial chunk files | Se descargan al abrir | — |
| Lazy chunk files | Esperan a que se visite su ruta | Todo en la descarga inicial |
| Estimated transfer size | Lo que viaja comprimido | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Dos páginas, todo inicial**

La panadería con dos rutas, Inicio y Pedido, cargadas con `component`.

`src/app/inicio/inicio.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-inicio',
  // Plantilla corta: Inicio va en el paquete inicial porque la ruta lo carga de inmediato
  template: `<p>Pan de bono, almojábana y mantecada.</p>`,
})
export class Inicio {}
```

`src/app/pedido/pedido.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-pedido',
  template: `<p>Tu pedido está vacío.</p>`,
})
// Segunda página: en el ejemplo 2 pasará a su propio archivo (lazy chunk)
export class Pedido {}
```

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Inicio } from './inicio/inicio';
import { Pedido } from './pedido/pedido';

export const routes: Routes = [
  { path: '', component: Inicio },
  // Carga inmediata: Pedido queda dentro del paquete inicial (initial chunk)
  { path: 'pedido', component: Pedido },
];
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  // RouterLink y RouterOutlet para navegar entre las dos páginas
  imports: [RouterLink, RouterOutlet],
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<nav>
  <a routerLink="/">Inicio</a> |
  <a routerLink="/pedido">Pedido</a>
</nav>
<!-- Aquí se dibuja Inicio o Pedido según la dirección -->
<router-outlet />
```

```salida
$ ng build
Initial chunk files | Names         |  Raw size | Estimated transfer size
main-2OYEJF5F.js    | main          | 206.26 kB |                56.33 kB
styles-5INURTSO.css | styles        |   0 bytes |                 0 bytes

                    | Initial total | 206.26 kB |                56.33 kB

Application bundle generation complete. [9.420 seconds]
```

`app.config.ts` queda como lo creó `ng new` (con `provideRouter(routes)`). Solo hay «Initial chunk files»: las dos páginas viajan juntas en `main`.

**Ejemplo 2 · Pedido, perezosa**

Solo cambia `app.routes.ts`; los demás archivos quedan igual que en el ejemplo 1.

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Inicio } from './inicio/inicio';

export const routes: Routes = [
  { path: '', component: Inicio },
  // loadComponent saca a Pedido del paquete inicial: ng build lo lista como lazy chunk
  { path: 'pedido', loadComponent: () => import('./pedido/pedido').then(m => m.Pedido) },
];
```

```salida
$ ng build
Initial chunk files | Names         |  Raw size | Estimated transfer size
chunk-XOGDBNMN.js   | -             | 111.88 kB |                33.84 kB
main-J5AYSNE7.js    | main          |  95.50 kB |                24.19 kB
styles-5INURTSO.css | styles        |   0 bytes |                 0 bytes

                    | Initial total | 207.38 kB |                58.03 kB

Lazy chunk files    | Names         |  Raw size | Estimated transfer size
chunk-UPAFTBE2.js   | pedido        | 314 bytes |               314 bytes

Application bundle generation complete. [4.269 seconds]
```

Así se ve la página después de tocar «Pedido»:

```resultado
<h1>Panadería La Espiga</h1>
<nav><a href="/">Inicio</a> | <a href="/pedido">Pedido</a></nav>
<p>Tu pedido está vacío.</p>
```

En la pestaña «Red» (F12), al abrir la página se piden `chunk-XOGDBNMN.js` y `main-J5AYSNE7.js`; `chunk-UPAFTBE2.js` llega solo al tocar «Pedido». Pedido es tan pequeña (314 bytes) que el inicial no bajó: separar vale la pena con páginas grandes.

#### Comprueba que funciona

1. Guarda los archivos del ejemplo 1 y ejecuta `ng build`. Debes ver: solo la tabla `Initial chunk files`, sin ninguna línea `Lazy chunk files`.
2. Cambia `app.routes.ts` como en el ejemplo 2 y vuelve a ejecutar `ng build`. Debes ver: una sección `Lazy chunk files` con una fila cuyo nombre es `pedido` y pesa `314 bytes`.
3. Corre `ng serve`, abre F12, pestaña «Red», y toca «Pedido». Debes ver: un `chunk-…js` nuevo que llega en ese momento, y la página con «Tu pedido está vacío.»

**Si no ves eso:** no aparece `Lazy chunk files` → `app.ts` u otro archivo sigue importando `Pedido` directamente; con un `import { Pedido }` en cualquier parte, viaja en el inicial. `ng build` falla con un error de `then` → revisa que diga `m => m.Pedido`, con la P mayúscula como el nombre de la clase.

### Tema 3: Budgets · Básico · 15 min

#### Explicación

Un **budget** (presupuesto) es un límite de peso que tú pones en `angular.json`. Tiene dos niveles: `maximumWarning`, que solo avisa, y `maximumError`, que hace fallar la construcción. El proyecto nuevo trae dos: el código inicial (avisa en 500 kB, falla en 1 MB) y los estilos de cada componente (avisa en 4 kB, falla en 8 kB). Solo se revisan con `ng build`, no con `ng serve`.

#### Ejemplos

```animacion
a25-budgets
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `budgets` en `angular.json` | Límite de peso del paquete | El peso crece sin que nadie lo note |
| `maximumWarning` | Pasa pero avisa | — |
| `maximumError` | El build falla | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un aviso a la medida de la tienda**

La tienda del tema 2 (ejemplo 2) pesa 207,38 kB. Bajamos el aviso a 200 kB para ver qué pasa al pasarse. Este es el `angular.json` completo; solo cambió `"maximumWarning": "200kB"`.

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
    "mi-primera-app": {
      "projectType": "application",
      "schematics": {},
      "root": "",
      "sourceRoot": "src",
      "prefix": "app",
      "architect": {
        "build": {
          "builder": "@angular/build:application",
          "options": {
            "browser": "src/main.ts",
            "tsConfig": "tsconfig.app.json",
            "assets": [
              {
                "glob": "**/*",
                "input": "public"
              }
            ],
            "styles": [
              "src/styles.css"
            ]
          },
          "configurations": {
            "production": {
              "budgets": [
                {
                  "type": "initial",
                  "maximumWarning": "200kB",
                  "maximumError": "1MB"
                },
                {
                  "type": "anyComponentStyle",
                  "maximumWarning": "4kB",
                  "maximumError": "8kB"
                }
              ],
              "outputHashing": "all"
            },
            "development": {
              "optimization": false,
              "extractLicenses": false,
              "sourceMap": true
            }
          },
          "defaultConfiguration": "production"
        },
        "serve": {
          "builder": "@angular/build:dev-server",
          "configurations": {
            "production": {
              "buildTarget": "mi-primera-app:build:production"
            },
            "development": {
              "buildTarget": "mi-primera-app:build:development"
            }
          },
          "defaultConfiguration": "development"
        },
        "test": {
          "builder": "@angular/build:unit-test"
        }
      }
    }
  }
}
```

```salida
$ ng build
                    | Initial total | 207.38 kB |                58.03 kB

Lazy chunk files    | Names         |  Raw size | Estimated transfer size
chunk-UPAFTBE2.js   | pedido        | 314 bytes |               314 bytes

Application bundle generation complete. [20.883 seconds]

▲ [WARNING] bundle initial exceeded maximum budget. Budget 200.00 kB was not met by 7.38 kB with a total of 207.38 kB.
```

Dice: el límite era 200 kB, la tienda pesa 207,38 kB y se pasó por 7,38 kB. Es solo un aviso: la construcción terminó (`complete`) y la carpeta `browser` quedó llena.

#### Comprueba que funciona

1. En `angular.json`, cambia el `maximumWarning` del budget `initial` a `"200kB"`, guarda y ejecuta `ng build`. Debes ver: `▲ [WARNING] bundle initial exceeded maximum budget. Budget 200.00 kB was not met by 7.38 kB with a total of 207.38 kB.`
2. En la misma salida, busca la línea anterior. Debes ver: `Application bundle generation complete.`: un aviso no detiene la construcción.
3. Corre `ng serve`. Debes ver: la página funciona sin ningún aviso de budget, porque solo `ng build` los revisa.

4. **Rompe y comprueba · 2 min:** en `angular.json` cambia el `maximumError` del budget `initial` de `"1MB"` a `"150kB"` y ejecuta `ng build`. Debes ver: `✘ [ERROR] bundle initial exceeded maximum budget. Budget 150.00 kB was not met by …` y la construcción se detiene. Vuelve a `"1MB"`.

**Si no ves eso:** no sale el aviso → cambiaste el bloque `anyComponentStyle` en lugar del `initial`, o no guardaste `angular.json`. Los números son otros → tu tienda no es exactamente la del ejemplo 2 del tema 2; lo que importa es que el total pase de 200 kB.

### Tema 4: Entornos: ng g environments y fileReplacements · Básico · 20 min

#### Explicación

Un **entorno** (environment) es un archivo con valores que cambian entre tu computador y producción, como la dirección del servidor de datos. `ng g environments` crea `environment.ts` (producción) y `environment.development.ts`, y agrega en `angular.json` un **fileReplacements**: una orden para que, en la configuración `development`, Angular use el segundo archivo en lugar del primero. Tu código siempre importa `environment.ts`.

#### Ejemplos

```animacion
a25-environments
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ng g environments` | Crea los archivos de entorno y los `fileReplacements` | — |
| `environment.ts` / `.development.ts` | La URL de producción y la de desarrollo | Una sola URL para todo |
| `fileReplacements` | El build cambia el archivo según la configuración | `ng serve` usaría la URL de producción |


Más ejemplos, de a un escalón:

**Ejemplo 1 · La dirección del servidor con ng serve**

Crear los entornos, llenarlos y mostrar la dirección en Inicio.

```salida
$ ng g environments
CREATE src/environments/environment.ts (31 bytes)
CREATE src/environments/environment.development.ts (31 bytes)
UPDATE angular.json (2152 bytes)
```

`src/environments/environment.ts`

```ts
export const environment = {
  apiUrl: 'https://api.laespiga.co',
};
```

`src/environments/environment.development.ts`

```ts
export const environment = {
  apiUrl: 'http://localhost:3000',
};
```

`src/app/inicio/inicio.ts`

```ts
import { Component } from '@angular/core';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-inicio',
  template: `
    <p>Pan de bono, almojábana y mantecada.</p>
    <p>Servidor: {{ api }}</p>
  `,
})
export class Inicio {
  // El valor cambia según el entorno: fileReplacements cambia el archivo al compilar para producción
  api = environment.apiUrl;
}
```

Con `ng serve` (usa `development`), en `http://localhost:4200/`:

```resultado
<h1>Panadería La Espiga</h1>
<nav><a href="/">Inicio</a> | <a href="/pedido">Pedido</a></nav>
<p>Pan de bono, almojábana y mantecada.</p>
<p>Servidor: http://localhost:3000</p>
```

El código importa `environment.ts`, pero `ng serve` lo cambió por `environment.development.ts` gracias al `fileReplacements`.

**Ejemplo 2 · Lo mismo construido para producción**

Ningún archivo cambia: solo el comando. Se corre `ng build` y se sirve la carpeta `browser`.

```resultado
<h1>Panadería La Espiga</h1>
<nav><a href="/">Inicio</a> | <a href="/pedido">Pedido</a></nav>
<p>Pan de bono, almojábana y mantecada.</p>
<p>Servidor: https://api.laespiga.co</p>
```

Producción no tiene `fileReplacements`, así que usa `environment.ts` tal cual. Como este archivo termina dentro del JavaScript que descarga cualquiera, ahí van direcciones, nunca contraseñas ni claves secretas.

#### Comprueba que funciona

1. Ejecuta `ng g environments`. Debes ver: `CREATE src/environments/environment.ts (31 bytes)`, `CREATE src/environments/environment.development.ts (31 bytes)` y `UPDATE angular.json`.
2. Llena los dos archivos y guarda `inicio.ts` del ejemplo 1; con `ng serve`, abre `http://localhost:4200/`. Debes ver: «Servidor: http://localhost:3000».
3. Ejecuta `ng build` y sirve la carpeta `dist/mi-primera-app/browser` (por ejemplo, con el Nginx del tema 5). Debes ver: «Servidor: https://api.laespiga.co».

**Si no ves eso:** con `ng serve` sale `https://api.laespiga.co` → `ng serve` corría desde antes de `ng g environments` y no leyó el `angular.json` nuevo; deténlo con Ctrl+C y arráncalo otra vez. Error de que no encuentra el módulo → la ruta del import en `inicio.ts` debe ser `'../../environments/environment'`.

### Tema 5: Servir con Nginx: try_files y el respaldo a index.html · Básico · 15 min

#### Explicación

**Nginx** es un programa servidor web muy usado para entregar archivos. Tu aplicación tiene un solo `index.html`; `/pedido` no es un archivo, es una ruta que arma Angular. Si alguien recarga en `/pedido`, Nginx busca ese archivo, no lo encuentra y responde **404**. La regla `try_files $uri $uri/ /index.html;` le dice: si no existe el archivo, entrega `index.html`, y Angular muestra la ruta correcta.

#### Ejemplos

```animacion
a25-nginx
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `root` + `index` | Dónde están los archivos del build | — |
| `try_files $uri $uri/ =404` | Solo entrega archivos que existen | F5 en `/pedido` da 404 |
| `try_files … /index.html` | Lo que no existe cae a `index.html` y Angular enruta | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Nginx sin respaldo: el 404**

La tienda del tema 2 (ejemplo 2), construida con `ng build`, servida por Nginx en Docker. En la configuración, `=404` significa «si no existe, responde 404».

`nginx.conf`

```nginx
server {
    listen 80;
    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }
}
```

```salida
$ docker run -d --name espiga -p 8080:80 -v "$PWD/dist/mi-primera-app/browser:/usr/share/nginx/html:ro" -v "$PWD/nginx.conf:/etc/nginx/conf.d/default.conf:ro" nginx:1.27-alpine
7a4a81afda1471ade485324b21bfe83d0f44e6bb15226c6dfbbbd84d5092a181
```

```salida
$ curl -i http://localhost:8080/pedido
HTTP/1.1 404 Not Found
Server: nginx/1.27.5
Content-Type: text/html
Content-Length: 153

<html>
<head><title>404 Not Found</title></head>
<body>
<center><h1>404 Not Found</h1></center>
<hr><center>nginx/1.27.5</center>
</body>
</html>
```

En el navegador pasa lo mismo: abrir `http://localhost:8080/` y tocar «Pedido» funciona (Angular cambia la página sin pedir nada), pero al recargar con F5 en `/pedido` se ve:

```resultado
<h1>404 Not Found</h1>
<p>nginx/1.27.5</p>
```

**Ejemplo 2 · El respaldo a index.html**

Solo cambia la línea de `try_files`. Después: `docker restart espiga`.

`nginx.conf`

```nginx
server {
    listen 80;
    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

```salida
$ curl -i http://localhost:8080/pedido
HTTP/1.1 200 OK
Server: nginx/1.27.5
Content-Type: text/html
Content-Length: 477

<!doctype html>
<html lang="en" data-beasties-container>
```

Al recargar en `/pedido`:

```resultado
<h1>Panadería La Espiga</h1>
<nav><a href="/">Inicio</a> | <a href="/pedido">Pedido</a></nav>
<p>Tu pedido está vacío.</p>
```

Nginx entregó `index.html` (200); Angular leyó la dirección `/pedido` y mostró la página. Los archivos que sí existen, como `main-J5AYSNE7.js`, se siguen entregando tal cual.

#### Comprueba que funciona

1. Con Docker abierto, ejecuta el `docker run` del ejemplo 1 y luego `curl -i http://localhost:8080/pedido`. Debes ver: `HTTP/1.1 404 Not Found`.
2. En el navegador, abre `http://localhost:8080/`, toca «Pedido» y recarga con F5. Debes ver: «404 Not Found» y «nginx/1.27.5».
3. Cambia la línea de `try_files` como en el ejemplo 2, ejecuta `docker restart espiga` y repite el `curl`. Debes ver: `HTTP/1.1 200 OK`; al recargar en `/pedido`, «Tu pedido está vacío.»

**Si no ves eso:** `docker run` dice que el nombre `espiga` ya está en uso → borra el anterior con `docker rm -f espiga` y vuelve a correrlo. Sigue el 404 después del cambio → no guardaste `nginx.conf` o no corriste `docker restart espiga`. No carga la tienda en ningún caso → no corriste `ng build` antes, o lo corriste en otra carpeta y `dist/mi-primera-app/browser` no existe.

### Tema 6: GitHub Actions: un pipeline de CI · Básico · 20 min

#### Explicación

**CI** (integración continua) es que una máquina pruebe y construya tu proyecto cada vez que subes cambios. **GitHub Actions** lo hace con un **workflow**: un archivo YAML en `.github/workflows/` con **jobs** (trabajos) y **steps** (pasos). Si una prueba falla, el cambio sale en rojo y te enteras antes de publicar. **CD** (despliegue continuo) es el paso siguiente: publicar solo lo que salió en verde.

Para probarlo sin subir nada usamos **act**, un programa que lee tu workflow y lo corre en tu computador dentro de Docker, como lo haría GitHub. `-P ubuntu-latest=…` le dice qué imagen usar en lugar de la máquina Ubuntu de GitHub.

#### Ejemplos

```animacion
a25-github-actions
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `.github/workflows/ci.yml` | Pasos que corren en cada push | Nadie revisa lo que se sube |
| `npm ci` | Instala exactamente lo del `package-lock.json` | Versiones distintas en cada máquina |
| `ng test` + `ng build` en el pipeline | Nada roto llega a `main` | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Instalar, probar y construir**

El workflow completo y la prueba que corre. La tienda es la del tema 4.

`.github/workflows/ci.yml`

```yaml
name: CI

# Cuándo corre: en cada push y en cada pull request hacia main
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  construir:
    # Máquina limpia de GitHub; no tiene nada instalado de antemano
    runs-on: ubuntu-latest
    steps:
      - name: Descargar el código
        uses: actions/checkout@v4

      - name: Instalar Node.js 22
        uses: actions/setup-node@v4
        with:
          node-version: 22

      - name: Instalar dependencias
        # npm ci instala exactamente lo que dice package-lock.json
        run: npm ci

      - name: Probar
        # Si una prueba falla, el pipeline se detiene y no construye
        run: npm test -- --watch=false

      - name: Construir
        run: npm run build
```

`src/app/app.spec.ts`

```ts
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  it('muestra el nombre de la panadería', async () => {
    // provideRouter porque App usa routerLink y router-outlet
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const titulo = fixture.nativeElement.querySelector('h1');
    // Esta prueba protege el título: el pipeline la corre en cada push
    expect(titulo.textContent).toContain('Panadería La Espiga');
  });
});
```

```salida
$ act push -P ubuntu-latest=mirror.gcr.io/library/node:22-bookworm-slim
[CI/construir] ⭐ Run Main Descargar el código
[CI/construir]   ✅  Success - Main Descargar el código [190.202892ms]
[CI/construir] ⭐ Run Main Instalar Node.js 22
[CI/construir]   | node: v22.23.5
[CI/construir]   ✅  Success - Main Instalar Node.js 22 [51.593549574s]
[CI/construir] ⭐ Run Main Instalar dependencias
[CI/construir]   | added 312 packages, and audited 313 packages in 1m
[CI/construir]   ✅  Success - Main Instalar dependencias [1m16.631399415s]
[CI/construir] ⭐ Run Main Probar
[CI/construir]   |  Test Files  1 passed (1)
[CI/construir]   |       Tests  1 passed (1)
[CI/construir]   ✅  Success - Main Probar [42.728612474s]
[CI/construir] ⭐ Run Main Construir
[CI/construir]   |                     | Initial total | 207.81 kB |                58.12 kB
[CI/construir]   | Application bundle generation complete. [29.629 seconds]
[CI/construir]   ✅  Success - Main Construir [47.963232856s]
[CI/construir] 🏁  Job succeeded
```

Cada paso corre solo si el anterior salió bien. Se copiaron las líneas principales; act muestra además todo lo que imprime cada comando.

**Ejemplo 2 · Sin package-lock.json**

El mismo workflow, en un proyecto donde no se subió `package-lock.json` a git.

```salida
$ act push -P ubuntu-latest=mirror.gcr.io/library/node:22-bookworm-slim
[CI/construir] ⭐ Run Main Instalar dependencias
[CI/construir]   | npm error code EUSAGE
[CI/construir]   | npm error
[CI/construir]   | npm error The `npm ci` command can only install with an existing package-lock.json or
[CI/construir]   | npm error npm-shrinkwrap.json with lockfileVersion >= 1. Run an install with npm@5 or
[CI/construir]   | npm error later to generate a package-lock.json file, then try again.
[CI/construir]   ❌  Failure - Main Instalar dependencias [3.697943403s]
[CI/construir] 🏁  Job failed
```

`npm ci` instala exactamente las versiones anotadas en `package-lock.json`; sin ese archivo se niega. Súbelo siempre a git junto con `package.json`.

**Ejemplo 3 · Una prueba que falla**

Alguien cambió el título y subió el cambio. Solo cambió `app.html`.

`src/app/app.html`

```html
<!-- Cambio que rompe la prueba: el CI lo detecta antes de publicar -->
<h1>Panadería</h1>
<nav>
  <a routerLink="/">Inicio</a> |
  <a routerLink="/pedido">Pedido</a>
</nav>
<router-outlet />
```

```salida
$ act push -P ubuntu-latest=mirror.gcr.io/library/node:22-bookworm-slim
[CI/construir] ⭐ Run Main Probar
[CI/construir]   |      × muestra el nombre de la panadería 198ms
[CI/construir]   |  Test Files  1 failed (1)
[CI/construir]   |       Tests  1 failed (1)
[CI/construir]   | AssertionError: expected 'Panadería' to contain 'Panadería La Espiga'
[CI/construir]   | 
[CI/construir]   | Expected: "Panadería La Espiga"
[CI/construir]   | Received: "Panadería"
[CI/construir]   ❌  Failure - Main Probar [21.082936538s]
[CI/construir] 🏁  Job failed
```

«Construir» ni siquiera corrió. En GitHub, ese cambio aparecería con una ✗ roja antes de llegar a los clientes.

#### Comprueba que funciona

1. Guarda `.github/workflows/ci.yml` y `app.spec.ts`, abre Docker y ejecuta el `act push -P …` del ejemplo 1. Debes ver: `Tests  1 passed (1)` y, al final, `🏁  Job succeeded`.
2. Cambia el título de `app.html` a `<h1>Panadería</h1>` como en el ejemplo 3, guarda y vuelve a correr `act`. Debes ver: `AssertionError: expected 'Panadería' to contain 'Panadería La Espiga'` y `🏁  Job failed`, sin que corra «Construir».
3. Devuelve el título a «Panadería La Espiga» y corre `act` otra vez. Debes ver: de nuevo `🏁  Job succeeded`.

**Si no ves eso:** falla en «Instalar dependencias» con `npm error code EUSAGE` → falta `package-lock.json` (ejemplo 2); corre `npm install` para crearlo. `act` no encuentra el workflow → el archivo debe estar exactamente en `.github/workflows/`, con el punto inicial. Error de conexión con Docker → Docker Desktop está cerrado; ábrelo y espera a que arranque.

### Tema 7: Actualizar con ng update · Básico · 15 min

#### Explicación

Angular saca una versión mayor **una vez al año** (en junio): tras la v22 dejó la vieja cadencia de cada seis meses, y la v23 llega en junio de 2027. `ng update` cambia las versiones en `package.json`, instala y corre **migraciones**: cambios automáticos a tu código para que siga funcionando igual. Antes de empezar exige que todo esté guardado en git, para que puedas ver qué cambió y volver atrás si algo sale mal.

#### Ejemplos

```animacion
a25-ng-update
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ng update` | Lista qué se puede actualizar | — |
| `ng update @angular/core @angular/cli` | Actualiza y aplica migraciones de código | Actualizar a mano, archivo por archivo |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Preguntar qué hay nuevo**

Una tienda creada con Angular 21. Así está su componente:

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
// Proyecto de Angular 21: sin changeDetection escrito, usaba el modo antiguo (Default)
export class App {
  cantidad = signal(0);
}
```

`src/app/app.html`

```html
<h1>Panadería La Espiga</h1>
<p>Panes en el carrito: {{ cantidad() }}</p>
```

```salida
$ ng update
Using package manager: npm
Collecting installed dependencies...
Found 15 dependencies.
    We analyzed your package.json, there are some packages to update:
    
      Name                       Version                  Command to update
     ------------------------------------------------------------------------
      @angular/cli               21.2.32 -> 22.3.0        ng update @angular/cli
      @angular/core              21.2.27 -> 22.3.2        ng update @angular/core
```

Sin nombres de paquetes, `ng update` no cambia nada: solo dice qué hay y con qué comando. En un proyecto al día responde `everything seems to be in order. Good work!`.

**Ejemplo 2 · El error de los cambios sin guardar**

Con un archivo modificado y sin `git commit`:

```salida
$ ng update @angular/core @angular/cli
Error: Repository is not clean. Please commit or stash any changes before updating.
```

Se arregla con `git add -A` y `git commit -m "Antes de actualizar"`.

**Ejemplo 3 · La actualización con su migración**

Con todo guardado:

```salida
$ ng update @angular/core @angular/cli
Updating package.json with dependency @angular/core to version 22.3.2...
Updating package.json with dependency @angular/cli to version 22.3.0...
Updating package.json with dependency typescript to version 6.0.3...
✔ Installing packages
** Executing migrations of package '@angular/core' **

❯ Adds `ChangeDetectionStrategy.Eager` to all components.
UPDATE src/app/app.ts (241 bytes)
  Migration completed (1 file modified).
```

Así quedó `app.ts`, sin que nadie lo escribiera:

`src/app/app.ts`

```ts
import { Component, signal, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-root',
  // ng update agregó esta línea para que el componente se siga comportando igual que en la versión anterior
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './app.html',
})
export class App {
  cantidad = signal(0);
}
```

```resultado
<h1>Panadería La Espiga</h1>
<p>Panes en el carrito: 0</p>
```

En Angular 22 los componentes ya no se revisan en cada ciclo por defecto; `Eager` conserva la forma de Angular 21. Después, `ng build` terminó sin errores: guarda otra vez en git y deja que el workflow del tema 6 lo pruebe.

#### Comprueba que funciona

1. En la tienda de Angular 21, ejecuta `ng update`. Debes ver: una tabla con `@angular/core` y `@angular/cli` y su `Command to update`.
2. Con un archivo cambiado sin guardar en git, ejecuta `ng update @angular/core @angular/cli`. Debes ver: `Error: Repository is not clean. Please commit or stash any changes before updating.`
3. Ejecuta `git add -A`, `git commit -m "Antes de actualizar"` y repite el comando. Debes ver: `` ❯ Adds `ChangeDetectionStrategy.Eager` to all components. `` y `Migration completed (1 file modified).`; en `app.ts`, la línea `changeDetection: ChangeDetectionStrategy.Eager`, y en la página, «Panes en el carrito: 0».

**Si no ves eso:** `ng update` responde `everything seems to be in order. Good work!` → tu proyecto ya está en la versión nueva; no hay nada que migrar. Sigue el error del paso 2 después del commit → quedan archivos nuevos sin `git add`; mira con `git status`.

### Tema 8: ESLint y Prettier: ng lint y formato automático · Básico · 20 min

#### Explicación

En un equipo, el código tiene que verse igual y evitar errores conocidos aunque lo escriban diez personas. Para eso hay dos herramientas que piden en casi todas las empresas:

- **ESLint** (un *linter*) lee tu código y avisa de malas prácticas: un `any`, un `let` que nunca cambia, un selector sin el prefijo del proyecto o un `div` con `(click)` que no se puede usar con teclado. En Angular se instala con `ng add angular-eslint` y se corre con `ng lint`.
- **Prettier** (un *formateador*) acomoda espacios, comillas y saltos de línea siempre igual. `ng new` ya deja su configuración en `.prettierrc`; solo hay que instalarlo con `npm install -D prettier`.

ESLint dice **qué está mal**; Prettier decide **cómo se ve**. Los dos se corren en la terminal y también en el pipeline de CI (tema 6), para que nada desordenado llegue a `main`.

#### Ejemplos

```animacion
a25-lint
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ng add angular-eslint` | Instala ESLint con las reglas de Angular y crea `eslint.config.js` | `ng lint` dice `Cannot find "lint" target` |
| `ng lint` | Revisa malas prácticas: `any`, `let` sin cambios, prefijos, accesibilidad | Los errores llegan a `main` sin que nadie los vea |
| `ng lint --fix` | Arregla solo lo seguro, como `let` → `const` | — |
| Prettier + `.prettierrc` | Mismo formato para todo el equipo | Cada persona formatea a su manera y los cambios se mezclan |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Instalar ESLint**

`ng add` instala los paquetes, crea `eslint.config.js` y agrega el comando `lint` a `angular.json` y `package.json`.

```salida
$ ng add angular-eslint
    angular-eslint v22 matches this workspace's Angular v22.
CREATE eslint.config.js (1004 bytes)
UPDATE package.json (934 bytes)
UPDATE angular.json (2211 bytes)
√ Packages installed successfully.
$ ng lint
Linting "mi-primera-app"...

All files pass linting.
```

`eslint.config.js` junta tres grupos de reglas: las de JavaScript (`eslint.configs.recommended`), las de TypeScript (`tseslint.configs.recommended`) y las de Angular (`angular.configs.tsRecommended`, y para las plantillas `templateRecommended` y `templateAccessibility`). Además exige que componentes y directivas empiecen por `app`. Un proyecto recién creado pasa limpio.

**Ejemplo 2 · Un componente con cinco problemas**

Un componente nuevo, escrito con prisa. Compila sin errores, pero `ng lint` no lo deja pasar.

`src/app/oferta.ts`

```ts
import { Component } from '@angular/core';

@Component({
  // Error a propósito: el selector no empieza por app
  selector: 'oferta-del-dia',
  // Error a propósito: un div con (click) no se puede usar con teclado
  template: `<div (click)="ver()">Ver oferta</div>`,
})
export class Oferta {
  // Error a propósito: any apaga la revisión de tipos
  datos: any;
  ver() {
    // Error a propósito: precio nunca cambia, debería ser const
    let precio = 2500;
    console.log(precio);
  }
}
```

```salida
$ ng lint
Linting "mi-primera-app"...

~/tienda/src/app/oferta.ts
   5:13  error  The selector should start with one of these prefixes: "app" (https://angular.dev/style-guide#choosing-component-selectors)  @angular-eslint/component-selector
  11:10  error  Unexpected any. Specify a different type                                                                                    @typescript-eslint/no-explicit-any
  14:9   error  'precio' is never reassigned. Use 'const' instead                                                                           prefer-const
   7:14  error  click must be accompanied by either keyup, keydown or keypress event for accessibility                                      @angular-eslint/template/click-events-have-key-events
   7:14  error  Elements with interaction handlers must be focusable                                                                        @angular-eslint/template/interactive-supports-focus

✖ 5 problems (5 errors, 0 warnings)
  1 error and 0 warnings potentially fixable with the `--fix` option.

Lint errors found in the listed files.
```

Cada línea dice dónde (`fila:columna`), qué pasa y, al final, el nombre de la regla. Los dos últimos son los del capítulo 30 (accesibilidad): ESLint los encuentra sin abrir el navegador.

**Ejemplo 3 · Arreglarlo: --fix y a mano**

`ng lint --fix` arregla solo lo que es seguro: cambió `let` por `const` y quedaron 4 errores. Los demás piden decidir, así que se arreglan a mano.

```salida
$ ng lint --fix
✖ 4 problems (4 errors, 0 warnings)
```

`src/app/oferta.ts`

```ts
import { Component } from '@angular/core';

@Component({
  // Con el prefijo del proyecto
  selector: 'app-oferta',
  // Un button de verdad: se alcanza con Tab y responde a Enter
  template: `<button (click)="ver()">Ver oferta</button>`,
})
export class Oferta {
  // Un tipo real en vez de any
  datos?: string;
  ver() {
    // Esto lo cambió ng lint --fix
    const precio = 2500;
    console.log(precio);
  }
}
```

```salida
$ ng lint
Linting "mi-primera-app"...

All files pass linting.
```

**Ejemplo 4 · Prettier: revisar y formatear**

Un archivo escrito todo en una línea, con comillas dobles.

`src/app/aviso.ts`

```ts
import { Component } from '@angular/core';
@Component({selector:'app-aviso',template:`<p>Pan fresco</p>`})
export class Aviso {mensaje="hola"}
```

```salida
$ npm install -D prettier
$ npx prettier --check src/app/aviso.ts
Checking formatting...
[warn] src/app/aviso.ts
[warn] Code style issues found in the above file. Run Prettier with --write to fix.
$ npx prettier --write src/app/aviso.ts
src/app/aviso.ts 48ms
```

Así queda después del `--write`:

```ts
import { Component } from '@angular/core';
@Component({ selector: 'app-aviso', template: `<p>Pan fresco</p>` })
export class Aviso {
  mensaje = 'hola';
}
```

Prettier siguió el `.prettierrc` que dejó `ng new`: comillas simples (`"singleQuote": true`) y líneas de hasta 100 caracteres (`"printWidth": 100`). Ojo: en un proyecto recién creado, `npx prettier --check "src/**/*.{ts,html,css}"` marca 5 archivos que `ng new` no dejó formateados (`main.ts`, `index.html`, `app.html`, `app.config.ts`, `app.spec.ts`); un `--write` sobre `src` los deja listos.

#### Comprueba que funciona

1. En tu proyecto ejecuta `ng add angular-eslint` y después `ng lint`. Debes ver: `CREATE eslint.config.js` y `All files pass linting.`
2. Crea `src/app/oferta.ts` del ejemplo 2 y ejecuta `ng lint`. Debes ver: `✖ 5 problems (5 errors, 0 warnings)`.
3. Ejecuta `ng lint --fix`, cambia `oferta.ts` por el del ejemplo 3 y ejecuta `ng lint`. Debes ver: `All files pass linting.`
4. Instala Prettier (`npm install -D prettier`), crea `aviso.ts` del ejemplo 4 y ejecuta `npx prettier --check src/app/aviso.ts` y luego `--write`. Debes ver: primero `Code style issues found`, y después el archivo ordenado como en el ejemplo.
5. **Rompe y comprueba · 2 min:** en `.prettierrc` cambia `"singleQuote": true` por `false` y ejecuta `npx prettier --check src/app/aviso.ts`. Debes ver: `[warn] src/app/aviso.ts`: ahora Prettier quiere comillas dobles, porque el estilo lo decide la configuración del equipo, no cada persona. Vuelve a `true`.

**Si no ves eso:** `ng lint` dice `Cannot find "lint" target for the specified project.` → no corriste `ng add angular-eslint` o falló la instalación; vuelve a correrlo. Prettier dice `command not found` o descarga algo nuevo cada vez → no lo instalaste en el proyecto: ejecuta `npm install -D prettier` en la carpeta que tiene `package.json`.

### Tema 9: El error más común: bundle initial exceeded maximum budget · Básico · 10 min

#### Explicación

El error aparece cuando el código inicial supera el `maximumError` del budget. La construcción falla, la carpeta `browser` queda vacía y, en GitHub Actions, el paso «Construir» sale en rojo. No es un fallo de Angular: es tu propio límite avisándote que la aplicación creció demasiado.

#### Ejemplos

```animacion
a25-budget-error
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `bundle initial exceeded maximum budget` | El paquete inicial pasó el límite | — |
| Qué mirar | Imports pesados arriba (no perezosos) | — |
| Qué hacer | `loadComponent`/`loadChildren` o subir el budget a conciencia | Subirlo sin mirar esconde el problema |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Provocar el error**

La tienda del tema 2 (ejemplo 2), con un límite de error de 205 kB. Este es el `angular.json` completo; cambiaron `"maximumWarning": "200kB"` y `"maximumError": "205kB"`.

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
    "mi-primera-app": {
      "projectType": "application",
      "schematics": {},
      "root": "",
      "sourceRoot": "src",
      "prefix": "app",
      "architect": {
        "build": {
          "builder": "@angular/build:application",
          "options": {
            "browser": "src/main.ts",
            "tsConfig": "tsconfig.app.json",
            "assets": [
              {
                "glob": "**/*",
                "input": "public"
              }
            ],
            "styles": [
              "src/styles.css"
            ]
          },
          "configurations": {
            "production": {
              "budgets": [
                {
                  "type": "initial",
                  "maximumWarning": "200kB",
                  "maximumError": "205kB"
                },
                {
                  "type": "anyComponentStyle",
                  "maximumWarning": "4kB",
                  "maximumError": "8kB"
                }
              ],
              "outputHashing": "all"
            },
            "development": {
              "optimization": false,
              "extractLicenses": false,
              "sourceMap": true
            }
          },
          "defaultConfiguration": "production"
        },
        "serve": {
          "builder": "@angular/build:dev-server",
          "configurations": {
            "production": {
              "buildTarget": "mi-primera-app:build:production"
            },
            "development": {
              "buildTarget": "mi-primera-app:build:development"
            }
          },
          "defaultConfiguration": "development"
        },
        "test": {
          "builder": "@angular/build:unit-test"
        }
      }
    }
  }
}
```

```salida
$ ng build
Application bundle generation failed. [20.374 seconds]

▲ [WARNING] bundle initial exceeded maximum budget. Budget 200.00 kB was not met by 7.38 kB with a total of 207.38 kB.


✘ [ERROR] bundle initial exceeded maximum budget. Budget 205.00 kB was not met by 2.38 kB with a total of 207.38 kB.
```

```salida
$ ls dist/mi-primera-app/browser
```

`failed` y una carpeta vacía: no hay nada que subir. El mensaje dice que el límite era 205 kB y la tienda se pasó por 2,38 kB.

**Ejemplo 2 · El arreglo**

Hay dos salidas: quitar peso (otra ruta con `loadComponent`, un `@defer`) o, si el crecimiento es justo, subir el límite a propósito. Aquí se vuelve a los valores que trae el proyecto: en `angular.json`, `"maximumWarning": "500kB"` y `"maximumError": "1MB"`.

```salida
$ ng build
Initial chunk files | Names         |  Raw size | Estimated transfer size
chunk-XOGDBNMN.js   | -             | 111.88 kB |                33.84 kB
main-J5AYSNE7.js    | main          |  95.50 kB |                24.19 kB
styles-5INURTSO.css | styles        |   0 bytes |                 0 bytes

                    | Initial total | 207.38 kB |                58.03 kB

Lazy chunk files    | Names         |  Raw size | Estimated transfer size
chunk-UPAFTBE2.js   | pedido        | 314 bytes |               314 bytes

Application bundle generation complete. [4.269 seconds]
```

Sin aviso ni error, y la carpeta `browser` vuelve a tener los archivos.

#### Comprueba que funciona

1. Pon en `angular.json` los valores del ejemplo 1 (`"200kB"` y `"205kB"`), guarda y ejecuta `ng build`. Debes ver: `Application bundle generation failed.` y `✘ [ERROR] bundle initial exceeded maximum budget. Budget 205.00 kB was not met by 2.38 kB with a total of 207.38 kB.`
2. Ejecuta `ls dist/mi-primera-app/browser`. Debes ver: nada; la carpeta quedó vacía.
3. Vuelve a `"500kB"` y `"1MB"`, guarda y ejecuta `ng build`. Debes ver: `Application bundle generation complete.` sin ningún `WARNING` ni `ERROR`, y la carpeta `browser` otra vez con sus archivos.

**Si no ves eso:** en el paso 1 solo sale el `WARNING` → cambiaste el `maximumError` del bloque `anyComponentStyle` y no el del `initial`. En el paso 3 sigue el error → `angular.json` no se guardó; guárdalo y corre `ng build` otra vez.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng25-dist
pregunta: Tras ng build, ¿qué carpeta contiene lo único que se sube al servidor?
texto: dist/<app>/browser
texto: browser
pista: Dentro de dist, el proyecto y luego browser.
paso: ng build deja el resultado en dist/<nombre>/browser.
paso: Esa carpeta browser es la que se publica.
```

```practica
id: ng25-budget
pregunta: Si el código inicial supera el maximumError del budget, ¿qué ocurre al construir?
opciones:
- Solo aparece un aviso
- [x] La construcción FALLA
- Se borra el código sobrante
- No pasa nada, los budgets no aplican a build
pista: maximumWarning solo avisa; maximumError es distinto.
paso: maximumWarning muestra una advertencia pero deja construir.
paso: maximumError hace fallar ng build cuando se supera.
```

```practica
id: ng25-lazychunk
pregunta: Un "Lazy chunk file", ¿cuándo lo descarga el navegador?
opciones:
- Al abrir la página, junto con lo demás
- [x] Después, cuando se visita su ruta o se activa su @defer
- Nunca, es código muerto
- Solo en desarrollo
pista: "Lazy" = perezoso, espera a hacer falta.
paso: Los initial chunks se bajan al abrir la app.
paso: Los lazy chunks esperan a que se visite su ruta o se dispare su @defer.
```
