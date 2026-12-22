# Módulo 17: Interceptores funcionales

**Objetivo:** escribir funciones que revisan o cambian todas las peticiones de la aplicación en un solo lugar: agregar el token de autenticación, medir cuánto tarda cada petición y atender los errores como el 401, sabiendo en qué orden se ejecutan.

**Vienes de:** [Módulo 16: HttpClient y httpResource](/curso/angular/16).

**Sigues con:** [Módulo 18: Routing moderno](/curso/angular/18).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

Cada ejemplo trae el código completo de los archivos que necesita: cópialo en tu aplicación (carpeta `src/app`, capítulo 0), guarda y tu página debe verse como en el recuadro «Así se ve». Deja encendido el servidor de práctica del capítulo 16 en otra terminal (`node api/servidor.mjs`).

## Aprende construyendo

### Tema 1: Qué es un interceptor · Básico · 10 min

#### Explicación

Un **interceptor** es una función por la que pasan todas las peticiones HTTP de la aplicación antes de salir hacia el servidor, y sus respuestas antes de volver. Sirve para lo que se repetiría en cada petición: poner el token, medir tiempos o atender errores. Se escribe una vez y ningún componente tiene que cambiar.

Para este capítulo, el servidor de práctica del capítulo 16 tiene `/api/pedidos`: responde 401 («no te identificaste») si la petición no trae el encabezado `Authorization: Bearer espiga-123`.

#### Ejemplos

```animacion
a17-que-es
```

![Captura real (ejemplo 1 del tema 1): la página muestra «Ver pedidos · Error 401»](./figures/m17-tema1-ej1.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Interceptor | Función por la que pasa cada petición antes de salir | Habría que repetir lo mismo en cada componente |
| `/api/pedidos` | Dirección que exige el token | — |
| Status 401 | El servidor dice «no te identificaste» | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · La página que pide los pedidos, todavía sin interceptor**

Un botón pide `/api/pedidos` y muestra el resultado o el status del error. Es la página de todo el capítulo.

`src/app/app.ts`

```ts
import { Component, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';

interface Pedido {
  id: number;
  total: number;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  private http = inject(HttpClient);
  mensaje = signal('');

  verPedidos() {
    this.http.get<Pedido[]>('http://localhost:4416/api/pedidos').subscribe({
      next: pedidos => this.mensaje.set(`${pedidos.length} pedido, total ${pedidos[0].total}`),
      error: (e: HttpErrorResponse) => this.mensaje.set(`Error ${e.status}`),
    });
  }
}
```

`src/app/app.html`

```html
<button (click)="verPedidos()">Ver pedidos</button>
<p>{{ mensaje() }}</p>
```

```resultado
<button>Ver pedidos</button>
<p>Error 401</p>
```

Así se ve después de tocar Ver pedidos. La petición no llevó ningún token, y la terminal del servidor lo confirma:

```salida
$ node api/servidor.mjs
API de La Espiga en http://localhost:4416
GET /api/pedidos -> 401
```

En este capítulo, un interceptor le agregará el token a cada petición sin cambiar este componente.

#### Comprueba que funciona

1. Enciende el servidor de práctica del capítulo 16 en otra terminal con `node api/servidor.mjs`. Debes ver: `API de La Espiga en http://localhost:4416`.
2. Copia el ejemplo en `app.ts` y `app.html`, guarda y, con `npm start` encendido, toca «Ver pedidos» en `http://localhost:4200`. Debes ver: «Error 401» en la página y `GET /api/pedidos -> 401` en la terminal del servidor.

**Si no ves eso:** `node` dice que no encuentra `api/servidor.mjs` → tu servidor del capítulo 16 no tiene esa carpeta o la terminal está en otra carpeta: entra a la del proyecto. Sale otro número en vez de 401 y la terminal del servidor no muestra la petición → el servidor está apagado o cerraste su terminal: vuelve a encenderlo.

### Tema 2: ng g interceptor · Básico · 10 min

#### Explicación

`ng generate interceptor` (corto: `ng g interceptor`) crea un interceptor vacío y su archivo de prueba. En Angular 22 lo crea **funcional**: una constante de tipo `HttpInterceptorFn`, no una clase. El archivo se llama `<nombre>-interceptor.ts` y la constante `<nombre>Interceptor`.

#### Ejemplos

```animacion
a17-ng-g-interceptor
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ng g interceptor auth` | Crea el interceptor y su prueba | Habría que escribirlos a mano |
| `--dry-run` | Muestra qué crearía sin crear nada | — |
| `auth-interceptor.spec.ts` | Prueba que el interceptor existe | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Crear el interceptor auth**

```salida
$ ng g interceptor auth
CREATE src/app/auth-interceptor.spec.ts (475 bytes)
CREATE src/app/auth-interceptor.ts (149 bytes)
```

Así queda el interceptor:

`src/app/auth-interceptor.ts`

```ts
import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (req, next) => { // Un interceptor es una función por la que pasa cada petición HTTP antes de salir
  return next(req); // next(req) deja seguir la petición sin cambios
};
```

Viene sin hacer nada: `return next(req)` deja pasar la petición tal como llegó. Tu trabajo va antes de esa línea.

**Ejemplo 2 · Ver antes de crear, con --dry-run**

`--dry-run` («ensayo») muestra lo que crearía, sin crear nada.

```salida
$ ng g interceptor registro --dry-run
CREATE src/app/registro-interceptor.spec.ts (491 bytes)
CREATE src/app/registro-interceptor.ts (153 bytes)

NOTE: The "--dry-run" option means no changes were made.
```

Con `--skip-tests` crea solo el interceptor, sin el archivo `.spec.ts`.

**Ejemplo 3 · La prueba que viene con él**

Este es el `auth-interceptor.spec.ts` que creó el ejemplo 1:

`src/app/auth-interceptor.spec.ts`

```ts
import { TestBed } from '@angular/core/testing';
import { HttpInterceptorFn } from '@angular/common/http';
import { authInterceptor } from './auth-interceptor';

describe('authInterceptor', () => {
  // La prueba ejecuta el interceptor dentro de un contexto de inyección, como lo hace Angular
  const interceptor: HttpInterceptorFn = (req, next) =>
    TestBed.runInInjectionContext(() => authInterceptor(req, next));

  beforeEach(() => {
    TestBed.configureTestingModule({});
  });

  // Prueba mínima generada: solo comprueba que existe
  it('should be created', () => {
    expect(interceptor).toBeTruthy();
  });
});
```

```salida
$ ng test --watch=false --include src/app/auth-interceptor.spec.ts
 Test Files  1 passed (1)
      Tests  1 passed (1)
```

`runInInjectionContext` deja usar `inject()` dentro del interceptor durante la prueba. La única prueba, `should be created`, solo revisa que exista; las pruebas de verdad se escriben en el capítulo 22.

#### Comprueba que funciona

1. Ejecuta `ng g interceptor auth` en la carpeta del proyecto. Debes ver: `CREATE src/app/auth-interceptor.spec.ts` y `CREATE src/app/auth-interceptor.ts`.
2. Abre `src/app/auth-interceptor.ts`. Debes ver: `export const authInterceptor: HttpInterceptorFn = (req, next) => {` y `return next(req);`.
3. Ejecuta `ng test --watch=false --include src/app/auth-interceptor.spec.ts`. Debes ver: `Tests  1 passed (1)`.

**Si no ves eso:** se creó una clase con `@Injectable` en vez de una constante → tu Angular CLI es muy viejo: revisa con `ng version`. El archivo quedó en otra carpeta → ejecutaste el comando dentro de una subcarpeta de `src`; hazlo desde la carpeta que tiene `angular.json`.

### Tema 3: HttpInterceptorFn y withInterceptors · Básico · 15 min

#### Explicación

**HttpInterceptorFn** es el tipo de un interceptor: una función que recibe `req`, la **petición** (HttpRequest), y `next`, que la entrega al siguiente paso del camino. Devuelve lo que devuelve `next(req)`: un Observable con la respuesta.

Para que funcione hay que registrarlo en `app.config.ts` con `provideHttpClient(withInterceptors([...]))`. Aunque en Angular 22 `HttpClient` funciona sin `provideHttpClient`, para los interceptores sí hace falta. Desde ahí pasan por él las peticiones de `HttpClient` y de `httpResource`.

#### Ejemplos

```animacion
a17-with-interceptors
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `HttpInterceptorFn` | Tipo de la función: recibe `req` y `next` | — |
| `next(req)` | Deja seguir la petición | La petición nunca sale |
| `withInterceptors([…])` | Registra la lista en `provideHttpClient` | El interceptor existe pero nadie lo usa |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Registrar el interceptor**

El interceptor que creó `ng g interceptor auth` (tema 2), registrado en `app.config.ts`. `app.ts` y `app.html` quedan iguales que en el tema 1.

`src/app/auth-interceptor.ts`

```ts
import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req); // Todavía no hace nada; primero hay que registrarlo
};
```

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { authInterceptor } from './auth-interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // withInterceptors registra los interceptores, en el orden de la lista
    provideHttpClient(withInterceptors([authInterceptor])),
  ]
};
```

```resultado
<button>Ver pedidos</button>
<p>Error 401</p>
```

Así se ve después de tocar Ver pedidos: igual que antes. El interceptor ya está en el camino, pero solo deja pasar la petición.

**Ejemplo 2 · Ver pasar cada petición**

Una línea antes del `return` escribe en la consola. `app.config.ts` queda igual que en el ejemplo 1.

`src/app/auth-interceptor.ts`

```ts
import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  console.log('Sale', req.method, req.url); // Se ejecuta antes de que la petición salga: método y dirección
  return next(req);
};
```

```resultado
<button>Ver pedidos</button>
<p>Error 401</p>
```

Al tocar Ver pedidos, la consola (F12) dice `Sale GET http://localhost:4416/api/pedidos`. El componente no cambió: la petición pasó por el interceptor sola.

#### Comprueba que funciona

1. Cambia `app.config.ts` por el del ejemplo 1 y guarda. Toca «Ver pedidos». Debes ver: «Error 401», igual que antes.
2. Cambia `auth-interceptor.ts` por el del ejemplo 2, abre la consola (F12) y toca «Ver pedidos». Debes ver en la consola: `Sale GET http://localhost:4416/api/pedidos`.

3. **Rompe y comprueba · 2 min:** en `app.config.ts` del ejemplo 1 escribe `withInterceptors([authInterceptor()])` (con paréntesis) y ejecuta `ng build`. Debes ver: `TS2554: Expected 2 arguments, but got 0.` La lista recibe la función, no su resultado. Vuelve a `[authInterceptor]`.

**Si no ves eso:** la consola no muestra nada → el interceptor no quedó registrado: revisa que `app.config.ts` tenga `provideHttpClient(withInterceptors([authInterceptor]))` y que lo guardaste. La terminal marca que no encuentra `withInterceptors` → agrégalo al `import` de `@angular/common/http`.

### Tema 4: Interceptor de autenticación: el encabezado Authorization · Intermedio · 15 min

#### Explicación

Un **encabezado** (header) es un dato que viaja con la petición, aparte del cuerpo. **Authorization** lleva el **token**: un texto que el servidor te dio al entrar y que prueba quién eres. Se escribe `Bearer <token>`.

La petición es **inmutable** (no se puede cambiar). Por eso el interceptor crea una copia con `req.clone({ setHeaders: { ... } })` y le entrega esa copia a `next`.

#### Ejemplos

```animacion
a17-auth
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `req.clone({ setHeaders })` | Copia la petición con el encabezado nuevo | La petición original no se puede cambiar |
| `Authorization: Bearer …` | Encabezado con el token que pide el servidor | `Error 401` |
| Servicio `Sesion` | Guarda el token cuando la persona entra | El token quedaría fijo en el código |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un token fijo en cada petición**

`app.config.ts` queda igual que en el tema 3, y `app.ts` y `app.html` iguales que en el tema 1.

`src/app/auth-interceptor.ts`

```ts
import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const conToken = req.clone({ // Las peticiones son inmutables: se crea una copia con clone
    setHeaders: { Authorization: 'Bearer espiga-123' }, // setHeaders agrega la cabecera Authorization a la copia
  });
  return next(conToken); // Sigue la copia, no la original
};
```

```resultado
<button>Ver pedidos</button>
<p>1 pedido, total 7200</p>
```

Así se ve después de tocar Ver pedidos. La terminal del servidor muestra el token que llegó:

```salida
$ node api/servidor.mjs
API de La Espiga en http://localhost:4416
GET /api/pedidos -> 200 Bearer espiga-123
```

**Ejemplo 2 · El token desde un servicio**

En una tienda real, el token aparece cuando la persona entra. Aquí lo guarda un servicio, `Sesion`, y un botón Entrar lo llena. `app.config.ts` queda igual.

`src/app/sesion.ts`

```ts
import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class Sesion {
  // El token de la sesión; vacío hasta que el usuario entra
  token = signal('');
}
```

`src/app/auth-interceptor.ts`

```ts
import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { Sesion } from './sesion';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(Sesion).token(); // Los interceptores pueden usar inject: corren en un contexto de inyección
  if (!token) { // Sin token, la petición sale tal cual
    return next(req);
  }
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })); // Con token, sale una copia con la cabecera
};
```

`src/app/app.ts`

```ts
import { Component, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Sesion } from './sesion';

interface Pedido {
  id: number;
  total: number;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  private http = inject(HttpClient);
  sesion = inject(Sesion);
  mensaje = signal('');

  verPedidos() {
    this.http.get<Pedido[]>('http://localhost:4416/api/pedidos').subscribe({
      next: pedidos => this.mensaje.set(`${pedidos.length} pedido, total ${pedidos[0].total}`),
      error: (e: HttpErrorResponse) => this.mensaje.set(`Error ${e.status}`),
    });
  }
}
```

`src/app/app.html`

```html
<!-- Guarda el token en la sesión; las peticiones siguientes ya lo llevan -->
<button (click)="sesion.token.set('espiga-123')">Entrar</button>
<button (click)="verPedidos()">Ver pedidos</button>
<p>{{ mensaje() }}</p>
```

```resultado
<button>Entrar</button><button>Ver pedidos</button>
<p>1 pedido, total 7200</p>
```

Así se ve después de tocar Entrar y luego Ver pedidos. Si tocas Ver pedidos antes de Entrar, dice «Error 401»: sin token, el interceptor deja pasar la petición sin cambios. Un interceptor puede usar `inject()`, como un componente.

#### Comprueba que funciona

1. Cambia `auth-interceptor.ts` por el del ejemplo 1 y toca «Ver pedidos». Debes ver: «1 pedido, total 7200» y en la terminal del servidor `GET /api/pedidos -> 200 Bearer espiga-123`.
2. Crea `sesion.ts` y cambia `auth-interceptor.ts`, `app.ts` y `app.html` como en el ejemplo 2. Recarga y toca «Ver pedidos» sin entrar. Debes ver: «Error 401».
3. Toca «Entrar» y luego «Ver pedidos». Debes ver: «1 pedido, total 7200».

4. **Rompe y comprueba · 2 min:** en el ejemplo 1 cambia el token por `Bearer espiga-124`, guarda y toca «Ver pedidos». Debes ver: «Error 401»: el servidor solo acepta `espiga-123`. Vuelve a ponerlo bien.

**Si no ves eso:** sigue el 401 con el token → el texto debe ser exactamente `Bearer espiga-123`, con un espacio después de `Bearer`. En el paso 3 sigue el 401 → el interceptor lee `inject(Sesion).token()` con paréntesis; sin ellos nunca encuentra el token.

### Tema 5: Interceptor de registro (logging) · Intermedio · 15 min

#### Explicación

Un **registro** (log) es una anotación de lo que pasó. Este interceptor anota cuánto tarda cada petición: guarda la hora con `Date.now()` antes de dejarla salir y, cuando termina, resta. **finalize** (de RxJS) ejecuta una función al terminar la petición, salga bien o mal; se agrega con `next(req).pipe(...)`.

#### Ejemplos

```animacion
a17-registro
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `Date.now()` antes de `next` | Marca cuándo salió la petición | — |
| `finalize` | Corre al terminar, con éxito o con error | No se mediría el tiempo de las que fallan |
| `console.warn` solo si tarda | Avisa únicamente de las lentas | La consola se llenaría de líneas |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Medir cada petición**

Un interceptor nuevo, `registro`, va en la lista antes de `auth`. Vuelven el `auth` del token fijo (tema 4) y la página del tema 1, sin el botón Entrar:

`src/app/auth-interceptor.ts`

```ts
import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const conToken = req.clone({ // Las peticiones son inmutables: se crea una copia con clone
    setHeaders: { Authorization: 'Bearer espiga-123' }, // setHeaders agrega la cabecera Authorization a la copia
  });
  return next(conToken); // Sigue la copia, no la original
};
```

`src/app/app.ts`

```ts
import { Component, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';

interface Pedido {
  id: number;
  total: number;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  private http = inject(HttpClient);
  mensaje = signal('');

  verPedidos() {
    this.http.get<Pedido[]>('http://localhost:4416/api/pedidos').subscribe({
      next: pedidos => this.mensaje.set(`${pedidos.length} pedido, total ${pedidos[0].total}`),
      error: (e: HttpErrorResponse) => this.mensaje.set(`Error ${e.status}`),
    });
  }
}
```

`src/app/app.html`

```html
<button (click)="verPedidos()">Ver pedidos</button>
<p>{{ mensaje() }}</p>
```

`src/app/registro-interceptor.ts`

```ts
import { HttpInterceptorFn } from '@angular/common/http';
import { finalize } from 'rxjs';

export const registroInterceptor: HttpInterceptorFn = (req, next) => {
  // Marca el momento en que sale la petición
  const inicio = Date.now();
  return next(req).pipe(
    // finalize corre al terminar la respuesta, haya éxito o error
    finalize(() => console.log(`${req.method} ${req.url} tardó ${Date.now() - inicio} ms`)),
  );
};
```

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { registroInterceptor } from './registro-interceptor';
import { authInterceptor } from './auth-interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // El registro va primero: mide el tiempo total, incluido lo que hagan los demás
    provideHttpClient(withInterceptors([registroInterceptor, authInterceptor])),
  ]
};
```

Después de tocar «Ver pedidos»:

```resultado
<button>Ver pedidos</button>
<p>1 pedido, total 7200</p>
```

La consola (F12) dice `GET http://localhost:4416/api/pedidos tardó 148 ms`. El número cambia cada vez.

**Ejemplo 2 · Avisar solo de las lentas**

Ahora el interceptor solo escribe si la petición tardó más de un segundo, y la página tiene un botón que pide los productos con `?espera=1200`. `app.config.ts` queda igual que en el ejemplo 1.

`src/app/registro-interceptor.ts`

```ts
import { HttpInterceptorFn } from '@angular/common/http';
import { finalize } from 'rxjs';

export const registroInterceptor: HttpInterceptorFn = (req, next) => {
  const inicio = Date.now();
  return next(req).pipe(
    finalize(() => {
      const ms = Date.now() - inicio;
      // Solo avisa cuando una petición tarda más de 1 segundo
      if (ms > 1000) {
        // console.warn: aparece resaltado en la consola
        console.warn(`Lenta: ${req.url} tardó ${ms} ms`);
      }
    }),
  );
};
```

`src/app/app.ts`

```ts
import { Component, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';

interface Pedido {
  id: number;
  total: number;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  private http = inject(HttpClient);
  mensaje = signal('');

  verPedidos() {
    this.http.get<Pedido[]>('http://localhost:4416/api/pedidos').subscribe({
      next: pedidos => this.mensaje.set(`${pedidos.length} pedido, total ${pedidos[0].total}`),
      error: (e: HttpErrorResponse) => this.mensaje.set(`Error ${e.status}`),
    });
  }

  verProductosLento() {
    this.http.get<unknown[]>('http://localhost:4416/api/productos?espera=1200')
      .subscribe(productos => this.mensaje.set(`${productos.length} productos`));
  }
}
```

`src/app/app.html`

```html
<button (click)="verPedidos()">Ver pedidos</button>
<!-- Esta petición tarda a propósito para disparar el aviso -->
<button (click)="verProductosLento()">Productos (lento)</button>
<p>{{ mensaje() }}</p>
```

A los 2 segundos de tocar «Productos (lento)»:

```resultado
<button>Ver pedidos</button><button>Productos (lento)</button>
<p>3 productos</p>
```

La consola muestra en amarillo `Lenta: http://localhost:4416/api/productos?espera=1200 tardó 1210 ms`. Ver pedidos, que es rápida, no escribe nada.

#### Comprueba que funciona

1. Crea `registro-interceptor.ts` y cambia `app.config.ts` como en el ejemplo 1. Con la consola abierta (F12), toca «Ver pedidos». Debes ver: «1 pedido, total 7200» y en la consola una línea `GET http://localhost:4416/api/pedidos tardó … ms` (el número cambia cada vez).
2. Cambia `registro-interceptor.ts`, `app.ts` y `app.html` por los del ejemplo 2 y toca «Productos (lento)». Debes ver: «3 productos» y en amarillo `Lenta: http://localhost:4416/api/productos?espera=1200 tardó …`.
3. Toca «Ver pedidos». Debes ver: ninguna línea nueva en la consola, porque esa petición es rápida.

**Si no ves eso:** sale «Error 401» en el paso 1 → `auth-interceptor.ts` no es el del ejemplo 1 del tema 4, o falta `authInterceptor` en la lista. El aviso amarillo no aparece → el filtro de la consola oculta las advertencias: activa «Warnings».

### Tema 6: Errores centralizados: catchError y el status 401 · Intermedio · 20 min

#### Explicación

**catchError** (de RxJS) atrapa el error de una petición. Puesto en un interceptor, atiende los errores de toda la aplicación en un solo lugar. Lo típico es el **401**, que dice que la sesión no existe o venció: se avisa una vez, en vez de repetir el aviso en cada componente.

Al final, `throwError(() => error)` deja seguir el error hacia el componente, que puede mostrar su propio mensaje.

#### Ejemplos

```animacion
a17-errores
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `catchError` | Atrapa la respuesta de error | El componente tendría que revisar cada error |
| `error.status === 401` | Reconoce la sesión vencida | — |
| `return throwError(() => error)` | Devuelve el error al componente | `TS2345` en el `catchError` |
| `inject(Sesion)` al inicio | Lleva el aviso a la página | Pedido dentro del `catchError` falla: la página muestra «Error undefined» |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Avisar del 401 en la consola**

Solo el interceptor de errores, sin el de auth, para que el servidor responda 401. `app.ts` y `app.html` son los del tema 1 (los mismos del tema 5, ejemplo 1).

`src/app/errores-interceptor.ts`

```ts
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';

export const erroresInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req).pipe(
    // catchError atrapa la respuesta de error antes de que llegue al componente
    catchError((error: HttpErrorResponse) => {
      // 401: el servidor no acepta la sesión
      if (error.status === 401) {
        console.log('Tu sesión venció: vuelve a entrar');
      }
      // Se vuelve a lanzar el error para que el componente también se entere
      return throwError(() => error);
    }),
  );
};
```

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { erroresInterceptor } from './errores-interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // Interceptor de errores para todas las peticiones de la app
    provideHttpClient(withInterceptors([erroresInterceptor])),
  ]
};
```

Después de tocar «Ver pedidos»:

```resultado
<button>Ver pedidos</button>
<p>Error 401</p>
```

Avisan los dos: el interceptor escribe en la consola `Tu sesión venció: vuelve a entrar`, y el componente, que recibió el error gracias a `throwError`, muestra «Error 401».

**Ejemplo 2 · Mostrar el aviso en la página**

El interceptor guarda el aviso en el servicio `Sesion` y la página lo muestra. `app.config.ts` queda igual que en el ejemplo 1.

`src/app/sesion.ts`

```ts
import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class Sesion {
  // Mensaje para el usuario que el interceptor puede escribir
  aviso = signal('');
}
```

`src/app/errores-interceptor.ts`

```ts
import { inject } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { Sesion } from './sesion';

export const erroresInterceptor: HttpInterceptorFn = (req, next) => {
  // inject al inicio de la función, no dentro del catchError
  const sesion = inject(Sesion);
  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        // El aviso llega a la plantilla a través del servicio
        sesion.aviso.set('Tu sesión venció: vuelve a entrar');
      }
      return throwError(() => error);
    }),
  );
};
```

`src/app/app.ts`

```ts
import { Component, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Sesion } from './sesion';

interface Pedido {
  id: number;
  total: number;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  private http = inject(HttpClient);
  sesion = inject(Sesion);
  mensaje = signal('');

  verPedidos() {
    this.http.get<Pedido[]>('http://localhost:4416/api/pedidos').subscribe({
      next: pedidos => this.mensaje.set(`${pedidos.length} pedido, total ${pedidos[0].total}`),
      error: (e: HttpErrorResponse) => this.mensaje.set(`Error ${e.status}`),
    });
  }
}
```

`src/app/app.html`

```html
<button (click)="verPedidos()">Ver pedidos</button>
<p>{{ mensaje() }}</p>
<!-- Muestra el aviso que dejó el interceptor de errores -->
<p>{{ sesion.aviso() }}</p>
```

```resultado
<button>Ver pedidos</button>
<p>Error 401</p>
<p>Tu sesión venció: vuelve a entrar</p>
```

Así se ve después de tocar Ver pedidos. Cualquier página que haga una petición con 401 mostrará el mismo aviso sin escribir nada más.

#### Comprueba que funciona

1. Crea `errores-interceptor.ts` y cambia `app.config.ts` (ejemplo 1, sin el de auth). Toca «Ver pedidos». Debes ver: «Error 401» en la página y `Tu sesión venció: vuelve a entrar` en la consola.
2. Cambia `sesion.ts`, `errores-interceptor.ts`, `app.ts` y `app.html` por los del ejemplo 2 y toca «Ver pedidos». Debes ver: «Error 401» y debajo «Tu sesión venció: vuelve a entrar» en la página.

3. **Rompe y comprueba · 2 min:** en el ejemplo 1 borra la línea `return throwError(() => error);` y ejecuta `ng build`. Debes ver: `TS2345: Argument of type '(error: HttpErrorResponse) => void' is not assignable…` `catchError` exige devolver algo. Vuelve a ponerla.

**Si no ves eso:** la página no muestra «Error 401» → falta `return throwError(() => error)` al final del `catchError`: sin él, el error no llega al componente. Sale «1 pedido, total 7200» → en `app.config.ts` quedó `authInterceptor`; en este tema la lista solo tiene `erroresInterceptor`.

### Tema 7: El orden de los interceptores · Intermedio · 10 min

#### Explicación

Con varios interceptores, la petición pasa por ellos en el orden en que están en `withInterceptors([...])`. La respuesta vuelve en el orden contrario, como quien sale por la misma puerta por la que entró. Por eso el de registro va primero (mide todo) y el de errores, al final.

#### Ejemplos

```animacion
a17-orden
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Orden en `withInterceptors` | Decide quién ve primero la petición | — |
| Ida | Sigue la lista: registro, auth, errores | — |
| Vuelta | Recorre la lista al revés | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Tres interceptores que dicen cuándo pasan**

Cada interceptor escribe en la consola de ida (antes de `next`) y de vuelta (en `finalize`). `app.ts` y `app.html` son los del tema 1, como en el tema 6, ejemplo 1.

`src/app/registro-interceptor.ts`

```ts
import { HttpInterceptorFn } from '@angular/common/http';
import { finalize } from 'rxjs';

export const registroInterceptor: HttpInterceptorFn = (req, next) => {
  // La ida va en el orden de la lista…
  console.log('1 registro: ida');
  return next(req).pipe(
    // …y la vuelta en orden inverso
    finalize(() => console.log('1 registro: vuelta')),
  );
};
```

`src/app/auth-interceptor.ts`

```ts
import { HttpInterceptorFn } from '@angular/common/http';
import { finalize } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  console.log('2 auth: ida'); // Segundo en la lista: sale después del registro
  const conToken = req.clone({
    setHeaders: { Authorization: 'Bearer espiga-123' },
  });
  return next(conToken).pipe(
    finalize(() => console.log('2 auth: vuelta')),
  );
};
```

`src/app/errores-interceptor.ts`

```ts
import { HttpInterceptorFn } from '@angular/common/http';
import { finalize } from 'rxjs';

export const erroresInterceptor: HttpInterceptorFn = (req, next) => {
  // Último en la lista: el más cercano al servidor
  console.log('3 errores: ida');
  return next(req).pipe(
    finalize(() => console.log('3 errores: vuelta')),
  );
};
```

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { registroInterceptor } from './registro-interceptor';
import { authInterceptor } from './auth-interceptor';
import { erroresInterceptor } from './errores-interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // Este orden decide la secuencia de ida y vuelta en la consola
    provideHttpClient(withInterceptors([registroInterceptor, authInterceptor, erroresInterceptor])),
  ]
};
```

Después de tocar «Ver pedidos»:

```resultado
<button>Ver pedidos</button>
<p>1 pedido, total 7200</p>
```

La consola (F12) muestra seis líneas, en este orden: `1 registro: ida`, `2 auth: ida`, `3 errores: ida`, `3 errores: vuelta`, `2 auth: vuelta`, `1 registro: vuelta`. De ida siguen la lista; de vuelta, al revés.

#### Comprueba que funciona

1. Cambia los tres interceptores y `app.config.ts` por los del ejemplo, abre la consola (F12) y toca «Ver pedidos». Debes ver: «1 pedido, total 7200».
2. Lee la consola. Debes ver, en este orden: `1 registro: ida`, `2 auth: ida`, `3 errores: ida`, `3 errores: vuelta`, `2 auth: vuelta`, `1 registro: vuelta`.

**Si no ves eso:** el orden de ida es otro → revisa el orden dentro de `withInterceptors([...])`: debe ser registro, auth, errores. Faltan líneas → uno de los tres archivos no se guardó o no está en la lista.

### Tema 8: El error más común: cambiar la petición sin clone · Básico · 10 min

#### Explicación

Escribir `req.headers.set(...)` y pasarle `req` a `next`. Como la petición es inmutable, `set` devuelve unos encabezados nuevos que nadie usa: el original sigue igual. No hay error ni aviso; el servidor simplemente responde 401.

#### Ejemplos

```animacion
a17-sin-clone
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Petición inmutable | Nadie la cambia por accidente | — |
| `req.headers.set(…)` | Devuelve encabezados nuevos que nadie usa | El token no sale y llega `401` |
| `next(conToken)` | Envía la copia con el token | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Parece que pone el token, pero no**

Solo `auth` en la lista otra vez, y la página del tema 1:

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { authInterceptor } from './auth-interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // withInterceptors registra los interceptores, en el orden de la lista
    provideHttpClient(withInterceptors([authInterceptor])),
  ]
};
```

`src/app/app.ts`

```ts
import { Component, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';

interface Pedido {
  id: number;
  total: number;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  private http = inject(HttpClient);
  mensaje = signal('');

  verPedidos() {
    this.http.get<Pedido[]>('http://localhost:4416/api/pedidos').subscribe({
      next: pedidos => this.mensaje.set(`${pedidos.length} pedido, total ${pedidos[0].total}`),
      error: (e: HttpErrorResponse) => this.mensaje.set(`Error ${e.status}`),
    });
  }
}
```

`src/app/app.html`

```html
<button (click)="verPedidos()">Ver pedidos</button>
<p>{{ mensaje() }}</p>
```

`src/app/auth-interceptor.ts`

```ts
import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  req.headers.set('Authorization', 'Bearer espiga-123'); // Error a propósito: headers es inmutable; set devuelve una copia que aquí se pierde y la cabecera no sale
  return next(req);
};
```

Después de tocar «Ver pedidos»:

```resultado
<button>Ver pedidos</button>
<p>Error 401</p>
```

`ng build` no da ningún error. La terminal del servidor muestra la línea sin token al final:

```salida
$ node api/servidor.mjs
API de La Espiga en http://localhost:4416
GET /api/pedidos -> 401
```

**Ejemplo 2 · Asignar una propiedad sí da error**

Si intentas cambiar la petición directamente, `ng build` se detiene, porque sus propiedades son de solo lectura.

`src/app/auth-interceptor.ts`

```ts
import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  req.url = 'http://localhost:4416/api/pedidos';
  return next(req);
};
```

```salida
$ ng build
Application bundle generation failed. [13.393 seconds]
✘ [ERROR] TS2540: Cannot assign to 'url' because it is a read-only property. [plugin angular-compiler]
    src/app/auth-interceptor.ts:4:6:
      4 │   req.url = 'http://localhost:4416/api/pedidos';
```

**Ejemplo 3 · El arreglo: clone y next con la copia**

`req.clone` crea la copia con el encabezado, y `next` recibe la copia.

`src/app/auth-interceptor.ts`

```ts
import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  // Corregido: clone con setHeaders y enviar la copia
  const conToken = req.clone({
    setHeaders: { Authorization: 'Bearer espiga-123' },
  });
  return next(conToken);
};
```

Después de tocar «Ver pedidos»:

```resultado
<button>Ver pedidos</button>
<p>1 pedido, total 7200</p>
```

La terminal del servidor ahora dice `GET /api/pedidos -> 200 Bearer espiga-123`. Si un día ves un 401 con el interceptor registrado, busca una línea que cambie `req` sin guardar el resultado.

#### Comprueba que funciona

1. Cambia `auth-interceptor.ts` por el del ejemplo 1 (con `app.config.ts` del tema 3) y toca «Ver pedidos». Debes ver: «Error 401» y en la terminal del servidor `GET /api/pedidos -> 401`, sin token.
2. Cambia al ejemplo 2 y ejecuta `ng build`. Debes ver: `✘ [ERROR] TS2540: Cannot assign to 'url' because it is a read-only property.`
3. Cambia al ejemplo 3, con `req.clone`, y toca «Ver pedidos». Debes ver: «1 pedido, total 7200» y en el servidor `GET /api/pedidos -> 200 Bearer espiga-123`.

**Si no ves eso:** en el paso 3 sigue el 401 → `next` recibe `req` en vez de `conToken`: debe ser `return next(conToken)`. `ng build` del paso 2 compila → `req.url = ...` quedó comentado o no guardaste el archivo.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng17-tipo
pregunta: En Angular 22, ¿de qué tipo es un interceptor funcional?
texto: HttpInterceptorFn
pista: Es una función, no una clase; su tipo termina en Fn.
paso: ng g interceptor crea una constante, no una clase.
paso: Esa constante es de tipo HttpInterceptorFn.
```

```practica
id: ng17-auth
pregunta: ¿Qué encabezado HTTP agrega un interceptor de autenticación para enviar el token en cada petición?
texto: Authorization
pista: Lleva el esquema Bearer y el token.
paso: El token viaja en un encabezado estándar.
paso: Ese encabezado es Authorization: Bearer <token>.
```

```practica
id: ng17-clone
pregunta: Para cambiar una petición dentro de un interceptor (por ejemplo, agregar un encabezado), ¿qué hay que hacer?
opciones:
- Modificar req directamente
- [x] Clonarla con req.clone(), porque la petición es inmutable
- Crear una petición nueva desde cero
- Nada, Angular la copia solo
pista: HttpRequest no se puede mutar.
paso: La petición es inmutable: no se cambia en el sitio.
paso: Se crea una copia modificada con req.clone({ ... }).
```
