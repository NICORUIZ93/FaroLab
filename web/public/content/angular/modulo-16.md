# Módulo 16: HttpClient y httpResource

**Objetivo:** pedirle datos a un servidor y enviarle cambios (crear, actualizar y borrar productos) con `HttpClient` y con `httpResource()`, mostrar «Cargando…» mientras llegan y explicarle a la persona qué pasó cuando algo falla.

**Vienes de:** [Módulo 15: Servicios y estado compartido](/curso/angular/15).

**Sigues con:** [Módulo 17: Interceptores funcionales](/curso/angular/17).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

Cada ejemplo trae el código completo de los archivos que necesita: cópialo en tu aplicación (carpeta `src/app`, capítulo 0), guarda y tu página debe verse como en el recuadro «Así se ve». Desde el tema 2, deja encendido el servidor de práctica en otra terminal (`node api/servidor.mjs`).

## Aprende construyendo

### Tema 1: provideHttpClient y withFetch() · Básico · 10 min

#### Explicación

**HttpClient** es el servicio de Angular que habla con un **servidor** (otro programa que guarda los datos y los entrega cuando se los piden). Hasta Angular 21 había que registrarlo en `app.config.ts` con `provideHttpClient()`, y `withFetch()` le pedía usar **fetch**, la forma moderna del navegador de hacer peticiones.

En Angular 22 cambió: `HttpClient` ya viene registrado y usa fetch por defecto, así que `withFetch()` quedó **obsoleto** (deprecated): sigue funcionando, pero sobra. `provideHttpClient()` solo hace falta para configurarlo, por ejemplo con interceptores (capítulo 17).

#### Ejemplos

```animacion
a16-provide-http-client
```

![Captura real (ejemplo 1 del tema 1): la página muestra «HttpClient está listo»](./figures/m16-tema1-ej1.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `HttpClient` | Servicio de Angular que habla con un servidor | No habría cómo pedir datos |
| `provideHttpClient()` | Configura HttpClient, por ejemplo con interceptores | En Angular 22 no hace falta para usarlo |
| `withFetch()` | Pedía usar fetch; hoy es el modo por defecto | Nada: está obsoleto |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Pedir HttpClient sin configurar nada**

Un componente que pide `HttpClient` con `inject`. `app.config.ts` queda como lo deja `ng new`, sin `provideHttpClient`.

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // En Angular 22, HttpClient ya está registrado: se puede inyectar sin configurar nada
  private http = inject(HttpClient);
  mensaje = 'HttpClient está listo';
}
```

`src/app/app.html`

```html
<p>{{ mensaje }}</p>
```

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  // No hace falta provideHttpClient(): Angular 22 lo incluye por defecto
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes)
  ]
};
```

```resultado
<p>HttpClient está listo</p>
```

Si `HttpClient` no estuviera registrado, la página quedaría en blanco con un error en la consola. En Angular 22 ya viene incluido.

**Ejemplo 2 · Un proyecto anterior a Angular 22**

Así se ve `app.config.ts` en proyectos hechos antes de Angular 22. `app.ts` y `app.html` quedan iguales que en el ejemplo 1.

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // Proyecto anterior a Angular 22: había que registrar HttpClient a mano; withFetch usa la API fetch del navegador
    provideHttpClient(withFetch()),
  ]
};
```

```resultado
<p>HttpClient está listo</p>
```

Funciona igual. En VS Code, `withFetch` aparece tachado: está obsoleto porque fetch ya es lo que se usa por defecto. En proyectos nuevos no lo escribas.

**Ejemplo 3 · Lo que agrega ng update al pasar de 21 a 22**

Si el proyecto tenía `provideHttpClient()` sin `withFetch()`, usaba la forma antigua del navegador (XMLHttpRequest). Para no cambiarle el comportamiento, la actualización le agrega `withXhr()`:

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // withXhr conserva el comportamiento antiguo (XMLHttpRequest) al actualizar un proyecto viejo
    provideHttpClient(withXhr()),
  ]
};
```

```resultado
<p>HttpClient está listo</p>
```

`withXhr()` solo hace falta si necesitas ver el avance de una subida de archivos; si no, puedes quitarlo.

#### Comprueba que funciona

1. Copia el ejemplo 1 (`app.config.ts` sin `provideHttpClient`), guarda y, con `npm start` encendido, abre `http://localhost:4200`. Debes ver: «HttpClient está listo».
2. Cambia `app.config.ts` por el del ejemplo 2 y guarda. Debes ver: la misma frase, y en VS Code `withFetch` tachado.

**Si no ves eso:** la página queda en blanco → abre la consola (F12): si habla de un proveedor de `HttpClient`, tu proyecto es anterior a Angular 22 y necesita `provideHttpClient()` como en el ejemplo 2. La terminal marca que no encuentra `HttpClient` → se importa de `@angular/common/http`.

### Tema 2: GET con HttpClient y toSignal · Básico · 20 min

#### Explicación

Una **petición GET** pide datos sin cambiar nada. `this.http.get<Producto[]>(dirección)` devuelve un **Observable** (capítulo 12): la petición sale cuando alguien se **suscribe**. `toSignal()` hace esa suscripción por ti y guarda la respuesta en un signal que la plantilla lee como cualquier otro.

Para practicar sin internet, el servidor es un archivo de Node.js en tu computador, `api/servidor.mjs`, que responde en `http://localhost:4416`. Su código completo está en el ejemplo 1.

#### Ejemplos

```animacion
a16-get-tosignal
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `api/servidor.mjs` | Servidor de práctica en tu computador, puerto 4416 | La página no tendría a quién pedir |
| `http.get<Producto[]>(API)` | Pide la lista y dice qué forma trae | TypeScript no sabría qué llega |
| `toSignal(…, { initialValue: [] })` | Convierte la respuesta en signal con valor inicial | La plantilla tendría que manejar `undefined` |
| `?espera=2000` | Hace que el servidor tarde, para ver la espera | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Encender el servidor de práctica**

En la raíz del proyecto (al lado de `src`, no dentro), crea la carpeta `api` y dentro este archivo. No hay que instalar nada: solo usa Node.js.

`api/servidor.mjs`

```js
// La API de práctica de La Espiga: solo Node.js, sin instalar nada.
import http from 'node:http';

const productos = [
  { id: 1, nombre: 'Pan de bono', precio: 2500 },
  { id: 2, nombre: 'Almojábana', precio: 2200 },
  { id: 3, nombre: 'Mantecada', precio: 3000 },
];
let siguienteId = 4;

function atender(req, url, cuerpo) {
  if (url.pathname === '/api/falla') return [500, { mensaje: 'El horno se apagó' }];
  if (url.pathname === '/api/pedidos') {
    if (req.headers.authorization !== 'Bearer espiga-123') return [401, { mensaje: 'Falta el token' }];
    return [200, [{ id: 1, total: 7200 }]];
  }
  const ruta = url.pathname.match(/^\/api\/productos(?:\/(\d+))?$/);
  if (!ruta) return [404, { mensaje: 'No existe' }];
  if (!ruta[1]) {
    if (req.method === 'GET') return [200, productos];
    const nuevo = { id: siguienteId++, ...JSON.parse(cuerpo) };
    productos.push(nuevo);
    return [201, nuevo];
  }
  const id = Number(ruta[1]);
  const i = productos.findIndex(p => p.id === id);
  if (i < 0) return [404, { mensaje: 'No existe' }];
  if (req.method === 'GET') return [200, productos[i]];
  if (req.method === 'PUT') return [200, (productos[i] = { id, ...JSON.parse(cuerpo) })];
  productos.splice(i, 1);
  return [204];
}

http.createServer((req, res) => {
  // CORS: permite que tu página (otro puerto) le pida datos.
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
  if (req.method === 'OPTIONS') return res.writeHead(204).end();
  let cuerpo = '';
  req.on('data', parte => (cuerpo += parte));
  req.on('end', () => {
    const url = new URL(req.url, 'http://localhost');
    const espera = Number(url.searchParams.get('espera') ?? 0);
    setTimeout(() => {
      const [status, datos] = atender(req, url, cuerpo);
      console.log(`${req.method} ${req.url} -> ${status}`, req.headers.authorization ?? '');
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(datos === undefined ? '' : JSON.stringify(datos));
    }, espera);
  });
}).listen(4416, () => console.log('API de La Espiga en http://localhost:4416'));
```

Abre una terminal nueva en VS Code (Terminal → New Terminal) y enciéndelo. Esa terminal queda ocupada: ahí aparece cada petición que llega.

```salida
$ node api/servidor.mjs
API de La Espiga en http://localhost:4416
```

Abre `http://localhost:4416/api/productos` en el navegador:

```resultado
<pre>[{"id":1,"nombre":"Pan de bono","precio":2500},{"id":2,"nombre":"Almojábana","precio":2200},{"id":3,"nombre":"Mantecada","precio":3000}]</pre>
```

Eso es **JSON**: los productos escritos como texto. Es lo que recibe Angular. Para apagar el servidor, Ctrl + C en su terminal.

**Ejemplo 2 · La lista de productos en tu página**

Con el servidor encendido, la página pide los productos y los muestra.

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';

interface Producto {
  id: number;
  nombre: string;
  precio: number;
}

const API = 'http://localhost:4416/api/productos';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  private http = inject(HttpClient);
  productos = toSignal(this.http.get<Producto[]>(API), { initialValue: [] });
}
```

`src/app/app.html`

```html
<ul>
  <!-- track p.id: cada producto del servidor trae su id único -->
  @for (p of productos(); track p.id) {
    <li>{{ p.nombre }}: {{ p.precio }}</li>
  }
</ul>
```

```resultado
<ul><li>Pan de bono: 2500</li><li>Almojábana: 2200</li><li>Mantecada: 3000</li></ul>
```

La terminal del servidor muestra `GET /api/productos -> 200`: llegó la petición y la respuesta fue buena (200). La `interface Producto` le dice a TypeScript qué trae cada producto.

**Ejemplo 3 · Lo que vale mientras llega la respuesta**

El servidor de práctica acepta `?espera=2000` para tardar dos segundos. Solo cambia la línea de `productos` en `app.ts`, y `app.html` muestra cuántos hay.

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';

interface Producto {
  id: number;
  nombre: string;
  precio: number;
}

const API = 'http://localhost:4416/api/productos';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  private http = inject(HttpClient);
  productos = toSignal(this.http.get<Producto[]>(`${API}?espera=2000`), { initialValue: [] });
}
```

`src/app/app.html`

```html
<!-- Lectura del signal con la respuesta; se actualiza cuando llegan los datos -->
<p>{{ productos().length }} productos</p>
<ul>
  @for (p of productos(); track p.id) {
    <li>{{ p.nombre }}: {{ p.precio }}</li>
  }
</ul>
```

```resultado
<p>0 productos</p>
```

Así se ve los dos primeros segundos: `productos()` vale `[]`, el `initialValue`. Cuando llega la respuesta, dice «3 productos» y aparece la lista.

#### Comprueba que funciona

1. Crea `api/servidor.mjs` en la raíz del proyecto y, en una terminal nueva, ejecuta `node api/servidor.mjs`. Debes ver: `API de La Espiga en http://localhost:4416`.
2. Abre `http://localhost:4416/api/productos` en el navegador. Debes ver: el JSON que empieza con `[{"id":1,"nombre":"Pan de bono","precio":2500}`.
3. Copia el ejemplo 2 en `app.ts` y `app.html`, guarda y abre `http://localhost:4200`. Debes ver: «Pan de bono: 2500», «Almojábana: 2200» y «Mantecada: 3000», y en la terminal del servidor `GET /api/productos -> 200`.
4. Cambia al ejemplo 3 y recarga. Debes ver: «0 productos» los dos primeros segundos y luego «3 productos» con la lista.

**Si no ves eso:** `node` dice que no encuentra `api/servidor.mjs` → la carpeta `api` quedó dentro de `src`, o la terminal está en otra carpeta: debe estar al lado de `src`. La lista sale vacía y la terminal del servidor no muestra nada → el servidor está apagado: enciéndelo y recarga.

### Tema 3: POST, PUT y DELETE · Intermedio · 20 min

#### Explicación

Además de pedir, se puede cambiar lo que guarda el servidor. Cada **método HTTP** dice qué se quiere hacer: **POST** crea algo nuevo, **PUT** reemplaza algo que ya existe y **DELETE** lo borra. En Angular son `http.post(dirección, datos)`, `http.put(dirección, datos)` y `http.delete(dirección)`.

El servidor contesta con un **status**, un número que dice cómo le fue: 200 es «bien», 201 «creado» y 204 «bien, sin contenido». Igual que el GET, ninguno sale sin `subscribe`.

#### Ejemplos

```animacion
a16-post-put-delete
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `http.post` | Crea algo nuevo (status 201) | — |
| `http.put` | Reemplaza algo que existe (status 200) | — |
| `http.delete` | Borra (status 204) | — |
| `.subscribe(…)` | Hace salir la petición | La petición nunca sale y no hay error |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Crear un producto con POST**

Un botón que crea el Roscón en el servidor y muestra lo que el servidor devolvió.

`src/app/app.ts`

```ts
import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';

interface Producto {
  id: number;
  nombre: string;
  precio: number;
}

const API = 'http://localhost:4416/api/productos';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  private http = inject(HttpClient);
  mensaje = signal('');

  crear() {
    this.http.post<Producto>(API, { nombre: 'Roscón', precio: 4000 })
      .subscribe(p => this.mensaje.set(`Creado: ${p.id} ${p.nombre}`));
  }
}
```

`src/app/app.html`

```html
<button (click)="crear()">Crear</button>
<p>{{ mensaje() }}</p>
```

```resultado
<button>Crear</button>
<p>Creado: 4 Roscón</p>
```

Así se ve después de tocar Crear. El servidor le puso el número 4 y respondió 201. Angular convirtió el objeto a JSON solo: en la pestaña Network de F12, la petición lleva `content-type: application/json` y el cuerpo `{"nombre":"Roscón","precio":4000}`.

**Ejemplo 2 · El error de olvidar el subscribe**

El mismo botón, sin `.subscribe(...)`. `app.html` queda igual que en el ejemplo 1.

`src/app/app.ts`

```ts
import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';

interface Producto {
  id: number;
  nombre: string;
  precio: number;
}

const API = 'http://localhost:4416/api/productos';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  private http = inject(HttpClient);
  mensaje = signal('');

  crear() {
    this.http.post<Producto>(API, { nombre: 'Roscón', precio: 4000 });
  }
}
```

Después de tocar Crear, la terminal del servidor sigue así:

```salida
$ node api/servidor.mjs
API de La Espiga en http://localhost:4416
```

No hay error, pero la petición nunca salió: el Observable espera a que alguien lo escuche. Con el `.subscribe` del ejemplo 1 aparece `POST /api/productos -> 201`.

**Ejemplo 3 · Actualizar con PUT y borrar con DELETE**

Dos botones más: uno cambia el precio del Pan de bono y otro borra la Mantecada.

`src/app/app.ts`

```ts
import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';

interface Producto {
  id: number;
  nombre: string;
  precio: number;
}

const API = 'http://localhost:4416/api/productos';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  private http = inject(HttpClient);
  mensaje = signal('');

  crear() {
    this.http.post<Producto>(API, { nombre: 'Roscón', precio: 4000 })
      .subscribe(p => this.mensaje.set(`Creado: ${p.id} ${p.nombre}`));
  }

  actualizar() {
    this.http.put<Producto>(`${API}/1`, { nombre: 'Pan de bono', precio: 2800 })
      .subscribe(p => this.mensaje.set(`Actualizado: ${p.nombre} ${p.precio}`));
  }

  borrar() {
    this.http.delete(`${API}/3`)
      .subscribe(() => this.mensaje.set('Borrado: Mantecada'));
  }
}
```

`src/app/app.html`

```html
<!-- Cada botón dispara una petición distinta: POST, PUT y DELETE -->
<button (click)="crear()">Crear</button>
<button (click)="actualizar()">Actualizar</button>
<button (click)="borrar()">Borrar</button>
<p>{{ mensaje() }}</p>
```

Después de tocar «Crear», «Actualizar» y «Borrar» (uno por uno):

```resultado
<button>Crear</button><button>Actualizar</button><button>Borrar</button>
<p>Borrado: Mantecada</p>
```

La terminal del servidor muestra las tres peticiones:

```salida
$ node api/servidor.mjs
API de La Espiga en http://localhost:4416
POST /api/productos -> 201
PUT /api/productos/1 -> 200
DELETE /api/productos/3 -> 204
```

DELETE responde 204, sin cuerpo: por eso el mensaje se escribe a mano y no sale de la respuesta.

#### Comprueba que funciona

1. Copia el ejemplo 1, guarda y toca «Crear». Debes ver: «Creado: 4 Roscón» y en la terminal del servidor `POST /api/productos -> 201`.
2. Cambia `app.ts` por el del ejemplo 2 (sin `.subscribe`) y toca «Crear». Debes ver: la página no cambia y la terminal del servidor no muestra ninguna línea nueva.
3. Cambia al ejemplo 3, reinicia el servidor (Ctrl + C y `node api/servidor.mjs`) y toca Crear, Actualizar y Borrar en ese orden. Debes ver: «Borrado: Mantecada» y en el servidor `POST /api/productos -> 201`, `PUT /api/productos/1 -> 200` y `DELETE /api/productos/3 -> 204`.

**Si no ves eso:** el Roscón sale con un número mayor que 4 → ya habías creado Roscones: reinicia el servidor para volver a los tres productos. «Borrar» no muestra nada y el servidor responde 404 al DELETE → la Mantecada ya estaba borrada: reinicia el servidor.

### Tema 4: httpResource() · Básico · 15 min

#### Explicación

`httpResource()` pide una dirección y guarda todo lo que pasa en **signals**: `isLoading()` es true mientras espera, `error()` tiene el error si falló, `hasValue()` dice si ya hay dato y `value()` es el dato. `reload()` repite la petición. No necesita `subscribe`, `toSignal` ni `provideHttpClient`.

Sirve para **leer** datos (GET). Para crear, actualizar o borrar se sigue usando `HttpClient` (tema 3).

#### Ejemplos

```animacion
a16-http-resource
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `httpResource()` | Pide datos y los entrega como resource con estado | Habría que manejar carga y error a mano |
| `hasValue()` / `value()` | Indica si ya llegó el dato y lo lee | `TS2532: Object is possibly 'undefined'` |
| `isLoading()` / `error()` | Muestran «Cargando…» o el fallo | La persona ve una pantalla vacía |
| `reload()` | Vuelve a pedir sin recargar la página | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Contar los productos con httpResource**

El servidor de práctica guarda los cambios solo en memoria: después del tema 3 tiene el Roscón y le falta la Mantecada. Reinicia el servidor (Ctrl + C en su terminal y otra vez `node api/servidor.mjs`) para volver a los 3 productos de siempre.

La misma petición del tema 2, sin `HttpClient`, sin `inject` y sin `toSignal`.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { httpResource } from '@angular/common/http';

interface Producto {
  id: number;
  nombre: string;
  precio: number;
}

const API = 'http://localhost:4416/api/productos';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  productos = httpResource<Producto[]>(() => API);
}
```

`src/app/app.html`

```html
<!-- httpResource devuelve un resource: hasValue() evita leer antes de tiempo -->
@if (productos.hasValue()) {
  <p>{{ productos.value().length }} productos</p>
}
```

```resultado
<p>3 productos</p>
```

`value()` se lee dentro de `@if (productos.hasValue())`: antes de que llegue la respuesta no hay valor.

**Ejemplo 2 · «Cargando…» y el mensaje de error**

La dirección pide tardar un segundo y medio, y `app.html` muestra un texto para cada momento.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { httpResource } from '@angular/common/http';

interface Producto {
  id: number;
  nombre: string;
  precio: number;
}

const API = 'http://localhost:4416/api/productos';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  productos = httpResource<Producto[]>(() => `${API}?espera=1500`);
}
```

`src/app/app.html`

```html
<!-- Orden recomendado: primero cargando, luego error y por último los datos -->
@if (productos.isLoading()) {
  <p>Cargando…</p>
} @else if (productos.error()) {
  <p>No se pudieron cargar los productos</p>
} @else if (productos.hasValue()) {
  <p>{{ productos.value().length }} productos</p>
}
```

```resultado
<p>Cargando…</p>
```

Así se ve el primer segundo y medio. Luego cambia solo a «3 productos». Si el servidor está apagado, dice «No se pudieron cargar los productos».

**Ejemplo 3 · Un botón para reintentar**

Dentro del bloque del error va un botón que llama `reload()`. `app.ts` queda igual que en el ejemplo 2.

`src/app/app.html`

```html
@if (productos.isLoading()) {
  <p>Cargando…</p>
} @else if (productos.error()) {
  <p>No se pudieron cargar los productos</p>
  <!-- reload() vuelve a pedir los mismos datos sin recargar la página -->
  <button (click)="productos.reload()">Reintentar</button>
} @else if (productos.hasValue()) {
  <p>{{ productos.value().length }} productos</p>
}
```

```resultado
<p>No se pudieron cargar los productos</p>
<button>Reintentar</button>
```

Así se ve con el servidor apagado. Enciéndelo (`node api/servidor.mjs`) y toca Reintentar: se ve «Cargando…» y después «3 productos», sin recargar la página.

#### Comprueba que funciona

1. Con el servidor encendido, copia el ejemplo 1 y guarda. Debes ver: «3 productos».
2. Cambia al ejemplo 2 y recarga. Debes ver: «Cargando…» durante un segundo y medio y luego «3 productos».
3. Copia el `app.html` del ejemplo 3, apaga el servidor (Ctrl + C) y recarga la página. Debes ver: «No se pudieron cargar los productos» y el botón «Reintentar».
4. Enciende el servidor y toca «Reintentar». Debes ver: «Cargando…» y después «3 productos», sin recargar la página.

5. **Rompe y comprueba · 2 min:** en el ejemplo 1 cambia `@if (productos.hasValue()) {` por `@if (true) {` y ejecuta `ng build`. Debes ver: `TS2532: Object is possibly 'undefined'.` Antes de que llegue la respuesta, `value()` no tiene nada. Vuelve a `hasValue()`.

**Si no ves eso:** la terminal de `npm start` marca un error en `value()` → la línea que lo usa debe quedar dentro de `@if (productos.hasValue())`. Nunca aparece «Cargando…» → la dirección no tiene `?espera=1500` y la respuesta llega demasiado rápido para verlo.

### Tema 5: httpResource que depende de un signal · Básico · 15 min

#### Explicación

Si la función de `httpResource` lee un signal, por ejemplo `` () => `${API}/${this.id()}` ``, Angular sabe que la dirección depende de ese signal. Cada vez que el signal cambia, se hace la petición nueva sola. Mientras llega, `hasValue()` es false y `isLoading()` es true.

#### Ejemplos

```animacion
a16-resource-signal
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Signal dentro de la función | `httpResource` vuelve a pedir cuando cambia | Habría que llamar la petición a mano |
| `` `${API}/${this.id()}` `` | Arma la dirección con el id actual | — |
| Bloque `@if (producto.error())` | Explica que el producto no existe | Pantalla vacía sin explicación |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Elegir el producto con un botón**

`id` empieza en 1 y el botón le suma 1. La dirección se arma con `this.id()`.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';

interface Producto {
  id: number;
  nombre: string;
  precio: number;
}

const API = 'http://localhost:4416/api/productos';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  id = signal(1);
  producto = httpResource<Producto>(() => `${API}/${this.id()}`);
}
```

`src/app/app.html`

```html
<!-- Cambiar el id hace que httpResource pida el producto nuevo -->
<button (click)="id.set(id() + 1)">Siguiente</button>
@if (producto.hasValue()) {
  <h1>{{ producto.value().nombre }}: {{ producto.value().precio }}</h1>
}
```

```resultado
<button>Siguiente</button>
<h1>Almojábana: 2200</h1>
```

Así se ve después de tocar Siguiente una vez. Nadie llamó a ningún método de petición: la terminal del servidor muestra `GET /api/productos/1 -> 200` y luego `GET /api/productos/2 -> 200`.

**Ejemplo 2 · Pasarse del último producto**

Con tres productos, el cuarto Siguiente pide `/api/productos/4`, que no existe. `app.html` agrega un aviso; `app.ts` queda igual que en el ejemplo 1.

`src/app/app.html`

```html
<button (click)="id.set(id() + 1)">Siguiente</button>
@if (producto.hasValue()) {
  <h1>{{ producto.value().nombre }}: {{ producto.value().precio }}</h1>
}
<!-- Sin este bloque, un id que no existe deja la pantalla vacía sin explicación -->
@if (producto.error()) {
  <p>Ese producto no existe</p>
}
```

```resultado
<button>Siguiente</button>
<p>Ese producto no existe</p>
```

Así se ve después de tocar Siguiente tres veces. El servidor respondió `GET /api/productos/4 -> 404`; el título desaparece porque `hasValue()` es false y `error()` tiene el error.

#### Comprueba que funciona

1. Copia el ejemplo 1, guarda y toca «Siguiente» una vez. Debes ver: «Almojábana: 2200», y en la terminal del servidor `GET /api/productos/1 -> 200` y luego `GET /api/productos/2 -> 200`.
2. Copia el `app.html` del ejemplo 2, recarga y toca «Siguiente» tres veces. Debes ver: el título desaparece, sale «Ese producto no existe» y el servidor muestra `GET /api/productos/4 -> 404`.

**Si no ves eso:** el título no cambia al tocar → la dirección no lee el signal: debe ser `` () => `${API}/${this.id()}` ``, con los paréntesis de `id()`. Ves «Ese producto no existe» antes de tiempo → en el tema 3 borraste la Mantecada (id 3) o creaste productos: reinicia el servidor.

### Tema 6: Manejo de errores: HttpErrorResponse · Intermedio · 15 min

#### Explicación

Cuando el servidor contesta con un status de error, `HttpClient` no entrega la respuesta a `next`: llama a `error` con un **HttpErrorResponse**. Sus datos más útiles son `status` (el número), `statusText` (su nombre en inglés), `message` (una frase lista para leer) y `error` (el cuerpo que mandó el servidor).

Los status que empiezan por 4 son errores de quien pide (404: no existe; 401: falta identificarse). Los que empiezan por 5 son fallas del servidor (500).

#### Ejemplos

```animacion
a16-http-error
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `subscribe({ next, error })` | Separa la respuesta buena del fallo | Un error quedaría sin manejar |
| `HttpErrorResponse.status` | Código HTTP: 404, 500 o 0 | No se sabría qué pasó |
| Mensaje según el status | Explica el problema sin culpar a la persona | Se mostraría un texto técnico |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Mostrar el error que mandó el servidor**

`/api/falla` siempre responde 500 con `{"mensaje":"El horno se apagó"}`. `subscribe` recibe un objeto con `next` (todo bien) y `error` (algo falló).

`src/app/app.ts`

```ts
import { Component, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  private http = inject(HttpClient);
  mensaje = signal('');

  pedir() {
    this.http.get('http://localhost:4416/api/falla').subscribe({
      next: () => this.mensaje.set('Llegó la respuesta'),
      error: (e: HttpErrorResponse) => this.mensaje.set(`Error ${e.status}: ${e.error.mensaje}`),
    });
  }
}
```

`src/app/app.html`

```html
<button (click)="pedir()">Pedir</button>
<p>{{ mensaje() }}</p>
```

```resultado
<button>Pedir</button>
<p>Error 500: El horno se apagó</p>
```

Así se ve después de tocar Pedir. `e.status` es 500 y `e.error` es el cuerpo que mandó el servidor, con su `mensaje`.

**Ejemplo 2 · Un mensaje distinto para cada status**

Dos botones: uno pide un producto que no existe (404) y otro la falla (500).

`src/app/app.ts`

```ts
import { Component, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  private http = inject(HttpClient);
  mensaje = signal('');

  pedir(direccion: string) {
    // subscribe con un objeto: next para el éxito y error para los fallos
    this.http.get(direccion).subscribe({
      next: () => this.mensaje.set('Llegó la respuesta'),
      // HttpErrorResponse trae el código HTTP en status
      error: (e: HttpErrorResponse) => {
        // 404: el recurso no existe
        if (e.status === 404) {
          this.mensaje.set('Ese producto no existe');
        // 5xx: falló el servidor; el mensaje no culpa al usuario
        } else if (e.status >= 500) {
          this.mensaje.set('La panadería tiene un problema, intenta más tarde');
        }
      },
    });
  }
}
```

`src/app/app.html`

```html
<!-- Dirección que responde 404 a propósito -->
<button (click)="pedir('http://localhost:4416/api/productos/99')">Producto 99</button>
<!-- Dirección que responde con un error del servidor -->
<button (click)="pedir('http://localhost:4416/api/falla')">Falla</button>
<p>{{ mensaje() }}</p>
```

```resultado
<button>Producto 99</button><button>Falla</button>
<p>Ese producto no existe</p>
```

Así se ve después de tocar Producto 99. Al tocar Falla, el mensaje cambia a «La panadería tiene un problema, intenta más tarde».

**Ejemplo 3 · El mismo error con httpResource**

Con `httpResource` no hay `subscribe`: el error queda guardado en `producto.error()`.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { httpResource } from '@angular/common/http';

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
  producto = httpResource<Producto>(() => 'http://localhost:4416/api/productos/99');
}
```

`src/app/app.html`

```html
<!-- «as e» guarda el error para mostrar su mensaje dentro del bloque -->
@if (producto.error(); as e) {
  <p>{{ e.message }}</p>
}
```

```resultado
<p>Http failure response for http://localhost:4416/api/productos/99: 404 Not Found</p>
```

`as e` le pone nombre al error para leer su `message`. Es útil para ti mientras programas; a la persona, mejor muéstrale un mensaje tuyo, como en el ejemplo 2.

#### Comprueba que funciona

1. Copia el ejemplo 1 y toca «Pedir». Debes ver: «Error 500: El horno se apagó».
2. Cambia al ejemplo 2 y toca «Producto 99». Debes ver: «Ese producto no existe».
3. Toca «Falla». Debes ver: «La panadería tiene un problema, intenta más tarde».
4. Cambia al ejemplo 3 y guarda. Debes ver: «Http failure response for http://localhost:4416/api/productos/99: 404 Not Found».

**Si no ves eso:** no aparece «El horno se apagó» → el servidor de práctica está apagado: enciéndelo con `node api/servidor.mjs`. La terminal de `npm start` marca un error en `e.status` → falta `HttpErrorResponse` en el `import` de `@angular/common/http`.

### Tema 7: Cliente generado desde OpenAPI · Intermedio · 20 min

#### Explicación

En una empresa, el equipo de backend publica un **contrato OpenAPI**: un archivo (`openapi.yaml`) que describe cada dirección de la API, qué recibe y qué devuelve. En vez de escribir a mano las interfaces y las llamadas con `HttpClient`, se **generan** desde ese contrato con una herramienta. Aquí usamos **ng-openapi-gen**, que escribe código Angular: un servicio `Api`, una función por cada operación y una interfaz por cada modelo.

La ventaja: si el backend cambia el contrato y vuelves a generar, TypeScript te muestra en `ng build` cada lugar de la aplicación que quedó desactualizado. Los archivos generados no se editan a mano: se vuelven a generar.

#### Ejemplos

```animacion
a16-openapi
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `openapi.yaml` (el contrato) | Describe direcciones, parámetros y modelos de la API | Cada equipo adivina la forma de los datos |
| `ng-openapi-gen` | Genera interfaces, funciones y el servicio `Api` | Interfaces y direcciones escritas a mano que se desactualizan |
| `api.invoke(fn, params)` | Ejecuta la operación generada con parámetros tipados | — |
| Regenerar al cambiar el contrato | `ng build` señala cada lugar desactualizado | El error lo descubre un cliente en producción |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El contrato de la panadería**

El contrato describe dos operaciones del servidor de práctica: listar los productos y pedir uno por su `id`. Créalo en la carpeta `api`, al lado de `servidor.mjs`.

`api/openapi.yaml`

```yaml
openapi: 3.0.3
info:
  title: API de La Espiga
  version: 1.0.0
# Dirección base: el servidor de práctica de este capítulo
servers:
  - url: http://localhost:4416
paths:
  /api/productos:
    get:
      # operationId se vuelve el nombre de la función generada
      operationId: listarProductos
      tags: [productos]
      responses:
        '200':
          description: Todos los productos
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/Producto'
  /api/productos/{id}:
    get:
      operationId: obtenerProducto
      tags: [productos]
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: integer
      responses:
        '200':
          description: Un producto
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Producto'
        '404':
          description: No existe
components:
  schemas:
    # Cada esquema se vuelve una interface de TypeScript
    Producto:
      type: object
      required: [id, nombre, precio]
      properties:
        id:
          type: integer
        nombre:
          type: string
        precio:
          type: integer
```

**Ejemplo 2 · Generar el cliente**

Se instala una vez y se corre cada vez que cambia el contrato.

```salida
$ npm install -D ng-openapi-gen
$ npx ng-openapi-gen --input api/openapi.yaml --output src/app/api
Using OpenAPI specification version: 3.0.3
Wrote src/app/api/api-configuration.ts
Wrote src/app/api/api.ts
Wrote src/app/api/fn/productos/listar-productos.ts
Wrote src/app/api/fn/productos/obtener-producto.ts
Wrote src/app/api/functions.ts
Wrote src/app/api/models/producto.ts
Wrote src/app/api/models.ts
Wrote src/app/api/request-builder.ts
Wrote src/app/api/strict-http-response.ts
Generation from api/openapi.yaml finished with 1 models and 1 services.
```

`models/producto.ts` es la interface que antes escribías a mano; `fn/productos/` tiene una función por operación, y `api.ts` es el servicio que las ejecuta. Todos empiezan con `/* Code generated by ng-openapi-gen DO NOT EDIT. */`.

**Ejemplo 3 · Usar el cliente en la página**

Con el servidor de práctica encendido (`node api/servidor.mjs`), la página lista los productos y, al tocar uno, pide su detalle. No hay ninguna dirección escrita a mano.

`src/app/app.ts`

```ts
import { Component, inject, signal } from '@angular/core';
import { Api } from './api/api';
import { listarProductos } from './api/fn/productos/listar-productos';
import { obtenerProducto } from './api/fn/productos/obtener-producto';
import { Producto } from './api/models';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Api es el servicio generado: usa HttpClient y la dirección del contrato
  private api = inject(Api);
  productos = signal<Producto[]>([]);
  elegido = signal<Producto | undefined>(undefined);

  constructor() {
    // invoke ejecuta la función generada y devuelve una promesa con el cuerpo de la respuesta
    this.api.invoke(listarProductos).then((lista) => this.productos.set(lista));
  }

  ver(id: number) {
    // Los parámetros van en un objeto con los nombres del contrato
    this.api.invoke(obtenerProducto, { id }).then((p) => this.elegido.set(p));
  }
}
```

`src/app/app.html`

```html
<h1>Productos</h1>
<ul>
  @for (p of productos(); track p.id) {
    <li><button (click)="ver(p.id)">{{ p.nombre }}</button></li>
  }
</ul>
<!-- El detalle aparece cuando llega el producto elegido -->
@if (elegido(); as p) {
  <p>{{ p.nombre }} cuesta {{ p.precio }}</p>
}
```

Después de tocar «Almojábana»:

```resultado
<h1>Productos</h1>
<ul><li><button>Pan de bono</button></li><li><button>Almojábana</button></li><li><button>Mantecada</button></li></ul>
<p>Almojábana cuesta 2200</p>
```

La terminal del servidor muestra `GET /api/productos -> 200` y `GET /api/productos/2 -> 200`: las direcciones salieron del contrato.

**Ejemplo 4 · El contrato cambia**

El backend renombra `precio` a `valor`. En `openapi.yaml` cambian dos líneas: `required: [id, nombre, valor]` y la propiedad `precio:` pasa a `valor:`. Se vuelve a generar y se construye:

```salida
$ npx ng-openapi-gen --input api/openapi.yaml --output src/app/api
Generation from api/openapi.yaml finished with 1 models and 1 services.
$ ng build
✘ [ERROR] TS2339: Property 'precio' does not exist on type 'Producto'. [plugin angular-compiler]

    src/app/app.html:9:32:
      9 │   <p>{{ p.nombre }} cuesta {{ p.precio }}</p>
```

El error aparece antes de publicar, en la línea exacta que hay que cambiar. Con interfaces escritas a mano, la página habría dicho «cuesta» sin número y nadie se habría enterado hasta que un cliente lo viera. Vuelve el contrato a `precio` y genera otra vez.

#### Comprueba que funciona

1. Crea `api/openapi.yaml` del ejemplo 1, instala `ng-openapi-gen` y genera el cliente. Debes ver: `Generation from api/openapi.yaml finished with 1 models and 1 services.` y la carpeta `src/app/api`.
2. Con el servidor de práctica encendido, guarda `app.ts` y `app.html` del ejemplo 3 y toca «Almojábana». Debes ver: los tres productos y «Almojábana cuesta 2200».
3. **Rompe y comprueba · 2 min:** en `app.ts` cambia `{ id }` por `{ id: String(id) }` y ejecuta `ng build`. Debes ver: `TS2769: No overload matches this call.` con `Type 'string' is not assignable to type 'number'.`: el contrato dice que `id` es un número y el cliente generado lo exige. Vuelve a `{ id }`.

**Si no ves eso:** la lista sale vacía y la consola dice `ERR_CONNECTION_REFUSED` → el servidor de práctica está apagado; enciéndelo con `node api/servidor.mjs`. `ng-openapi-gen` dice que no encuentra el archivo → ejecútalo en la carpeta del proyecto, la que tiene `api/` y `package.json`.

### Tema 8: El error más común: una dirección mal escrita · Básico · 10 min

#### Explicación

Una letra de más o de menos en la dirección. TypeScript no puede revisarlo, así que la aplicación compila sin errores y el problema aparece solo al abrir la página: 404 si el servidor existe pero esa dirección no, o status 0 si en ese puerto no hay ningún servidor.

#### Ejemplos

```animacion
a16-url-mal
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Dirección como texto | TypeScript no la revisa | El error solo aparece en el navegador |
| 404 | El servidor existe pero el camino no | — |
| Status 0 | En ese puerto no hay ningún servidor | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Falta una letra**

Dice `producto`, sin la s del final.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { httpResource } from '@angular/common/http';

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
  productos = httpResource<Producto[]>(() => 'http://localhost:4416/api/producto');
}
```

`src/app/app.html`

```html
@if (productos.isLoading()) {
  <p>Cargando…</p>
<!-- Revisar el error antes que el valor: leer value() con error lanza una excepción -->
} @else if (productos.error()) {
  <p>No se pudieron cargar los productos</p>
} @else if (productos.hasValue()) {
  <p>{{ productos.value().length }} productos</p>
}
```

```resultado
<p>No se pudieron cargar los productos</p>
```

`ng build` no dio ningún error. La consola (F12) dice `the server responded with a status of 404 (Not Found)` y la terminal del servidor muestra la dirección que llegó:

```salida
$ node api/servidor.mjs
API de La Espiga en http://localhost:4416
GET /api/producto -> 404
```

Si la petición aparece en la terminal del servidor, el servidor está bien: lo que está mal es el camino. Revísalo letra por letra.

**Ejemplo 2 · El puerto equivocado**

Ahora el camino está bien, pero el puerto dice 4417. `app.html` queda igual que en el ejemplo 1.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { httpResource } from '@angular/common/http';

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
  productos = httpResource<Producto[]>(() => 'http://localhost:4417/api/productos');
}
```

```resultado
<p>No se pudieron cargar los productos</p>
```

La página se ve igual, pero la consola dice otra cosa: `net::ERR_CONNECTION_REFUSED`, nadie contestó. La terminal del servidor no muestra ninguna petición. Revisa que el servidor esté encendido y que el puerto sea el mismo que dice su terminal.

**Ejemplo 3 · El arreglo que evita repetirlo**

La dirección se escribe una sola vez, en `const API`, y todas las peticiones la usan. `app.html` queda igual que en el ejemplo 1.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { httpResource } from '@angular/common/http';

interface Producto {
  id: number;
  nombre: string;
  precio: number;
}

const API = 'http://localhost:4416/api/productos';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  productos = httpResource<Producto[]>(() => API);
}
```

```resultado
<p>3 productos</p>
```

Si algún día cambia la dirección del servidor, se corrige en una sola línea.

#### Comprueba que funciona

1. Copia el ejemplo 1 (`/api/producto`, sin s), ejecuta `ng build` y luego abre la página con la consola (F12). Debes ver: el build sin errores, «No se pudieron cargar los productos», en la consola `the server responded with a status of 404 (Not Found)` y en la terminal del servidor `GET /api/producto -> 404`.
2. Cambia al ejemplo 2 (puerto 4417). Debes ver: el mismo texto en la página, en la consola `net::ERR_CONNECTION_REFUSED` y ninguna línea nueva en la terminal del servidor.
3. Cambia al ejemplo 3, con `const API`. Debes ver: «3 productos».

**Si no ves eso:** en el paso 3 sigue el error → compara la dirección con lo que dice la terminal del servidor: `http://localhost:4416`. Si la terminal del servidor tampoco muestra nada, el servidor se apagó al cerrar esa terminal: vuelve a encenderlo.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng16-get
pregunta: this.http.get<Producto[]>(url) devuelve un Observable. ¿Qué función lo suscribe y guarda la respuesta en un signal?
texto: toSignal()
texto: toSignal
pista: Convierte el flujo en un signal que la plantilla lee.
paso: get devuelve un Observable que no emite hasta suscribirse.
paso: toSignal() hace la suscripción y guarda la respuesta en un signal.
```

```practica
id: ng16-withfetch
pregunta: En Angular 22, ¿qué pasó con withFetch() dentro de provideHttpClient()?
opciones:
- Es obligatorio
- [x] Quedó obsoleto: fetch ya es el valor por defecto
- Fue eliminado y rompe la compilación
- Ahora se llama withHttp()
pista: Lo que antes había que pedir, ahora viene por defecto.
paso: Hasta Angular 21 withFetch() pedía usar fetch.
paso: En Angular 22 fetch es el predeterminado, así que withFetch() sobra.
```

```practica
id: ng16-error
pregunta: ¿Qué tipo representa el error de una petición HTTP fallida en Angular?
texto: HttpErrorResponse
pista: Es la respuesta de error de HttpClient.
paso: Cuando una petición falla, Angular entrega un objeto de error.
paso: Su tipo es HttpErrorResponse.
```
