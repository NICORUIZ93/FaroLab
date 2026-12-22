# Módulo 24: Autenticación

**Objetivo:** iniciar sesión contra un servidor que entrega un JWT, guardar la sesión en un servicio con signals, enviar el token en cada petición con un interceptor, proteger rutas con un guard y cerrar la sesión cuando el token vence.

**Vienes de:** [Módulo 23: Testing E2E](/curso/angular/23).

**Sigues con:** [Módulo 25: Despliegue y CI/CD](/curso/angular/25).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

Cada ejemplo trae el código completo de cada archivo: cópialo en tu aplicación (carpeta `src/app`, capítulo 0), guarda y tu página debe verse como el resultado. Los archivos `.mjs` se corren con Node en la terminal.

## Aprende construyendo

### Tema 1: Qué es un JWT · Básico · 15 min

#### Explicación

Al iniciar sesión, el servidor entrega un **token**: una credencial que la aplicación muestra en cada petición, como una manilla en un evento. El formato más usado es **JWT** (JSON Web Token): tres partes separadas por puntos, `header.payload.signature`. El **payload** trae los datos (quién es, cuándo vence) en **Base64**, una forma de escribir datos con letras: cualquiera lo puede leer con `atob`, así que nunca lleva contraseñas.

La **firma** (signature) se calcula con un secreto que solo conoce el servidor. Si alguien cambia el payload, la firma deja de coincidir y el servidor lo rechaza.

#### Ejemplos

```animacion
a24-jwt
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| JWT | Credencial en tres partes: `header.payload.signature` | — |
| `payload` en Base64 | Cualquiera lo lee con `atob`: nunca lleva contraseñas | — |
| `exp` | Cuándo vence el token | Sesiones que no caducan |
| La firma | Sello del servidor: cambiar una letra la invalida | Cualquiera podría inventarse un token |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Leer las tres partes**

Un token real que entregó el servidor de práctica, separado y leído.

`leer-token.mjs`

```js
const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJhbmFAZXNwaWdhLmNvIiwibm9tYnJlIjoiQW5hIiwiaWF0IjoxNzk2NzY0MTkyLCJleHAiOjE3OTY3Njc3OTJ9.Msik5sw1Qs6r8D6WG1LxMDYGT3Po7_idvrOD38iJDgE';
// Un JWT son tres partes separadas por puntos: cabecera, datos y firma
const [header, payload, firma] = token.split('.');
// atob decodifica Base64: cualquiera puede leer el contenido, por eso no se guardan secretos ahí
console.log(JSON.parse(atob(header)));
console.log(JSON.parse(atob(payload)));
// La firma solo la puede comprobar el servidor, que conoce la clave
console.log(firma);
```

```salida
$ node leer-token.mjs
{ alg: 'HS256', typ: 'JWT' }
{
  sub: 'ana@espiga.co',
  nombre: 'Ana',
  iat: 1796764192,
  exp: 1796767792
}
Msik5sw1Qs6r8D6WG1LxMDYGT3Po7_idvrOD38iJDgE
```

`split('.')` corta el token en sus tres partes. `atob` vuelve texto el Base64 y `JSON.parse` lo vuelve objeto. La firma no se puede «leer»: es un sello.

**Ejemplo 2 · ¿Ya venció?**

Se lee `exp`, el momento en que vence, y se compara con la hora actual.

`vence.mjs`

```js
const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJhbmFAZXNwaWdhLmNvIiwibm9tYnJlIjoiQW5hIiwiaWF0IjoxNzk2NzY0MTkyLCJleHAiOjE3OTY3Njc3OTJ9.Msik5sw1Qs6r8D6WG1LxMDYGT3Po7_idvrOD38iJDgE';
const datos = JSON.parse(atob(token.split('.')[1]));
// exp viene en segundos; Date usa milisegundos
console.log(new Date(datos.exp * 1000).toISOString());
// Comparar con la hora actual dice si el token ya venció
console.log(datos.exp * 1000 > Date.now() ? 'vigente' : 'vencido');
```

```salida
$ node vence.mjs
2026-12-08T22:09:52.000Z
vencido
```

`exp` está en segundos desde 1970; por 1000 da milisegundos, lo que usan `Date` y `Date.now()`. Este token venció a las 22:09:52 (hora UTC) del 8 de diciembre de 2026.

**Ejemplo 3 · Cambiar el payload no sirve**

Se arma un payload falso que vence en 2030 y se le pega la firma del token real. Necesita el servidor del tema 2 encendido.

`cambiar.mjs`

```js
const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJhbmFAZXNwaWdhLmNvIiwibm9tYnJlIjoiQW5hIiwiaWF0IjoxNzk2NzY0MTkyLCJleHAiOjE3OTY3Njc3OTJ9.Msik5sw1Qs6r8D6WG1LxMDYGT3Po7_idvrOD38iJDgE';
const [header, , firma] = token.split('.');
const falso = btoa(JSON.stringify({ sub: 'ana@espiga.co', nombre: 'Ana', iat: 1796764192, exp: 1896767792 }));
const respuesta = await fetch('http://127.0.0.1:4420/api/pedidos', { headers: { Authorization: `Bearer ${header}.${falso}.${firma}` } });
console.log(respuesta.status, await respuesta.json());
```

```salida
$ node cambiar.mjs
401 { mensaje: 'Token inválido o vencido' }
```

El servidor vuelve a calcular la firma con su secreto: con el payload nuevo da otra, no coincide, y responde 401.

#### Comprueba que funciona

1. Guarda `leer-token.mjs` y, en la terminal, desde esa carpeta, ejecuta `node leer-token.mjs`. Debes ver: `{ alg: 'HS256', typ: 'JWT' }` y, en el segundo objeto, `sub: 'ana@espiga.co'`.
2. Guarda `vence.mjs` y ejecuta `node vence.mjs`. Debes ver: `2026-12-08T22:09:52.000Z` y debajo `vencido`.
3. Con el servidor del tema 2 encendido, guarda `cambiar.mjs` y ejecuta `node cambiar.mjs`. Debes ver: `401 { mensaje: 'Token inválido o vencido' }`: el payload falso no pasó.

**Si no ves eso:** Node dice que no encuentra el archivo → estás en otra carpeta; entra con `cd` a donde guardaste el `.mjs`. En el paso 3 sale un error de conexión en vez del 401 → el servidor no está encendido; abre otra terminal y corre `node api/servidor.mjs`.

### Tema 2: Login contra un servidor local · Intermedio · 25 min

#### Explicación

Para practicar sin internet, un **servidor local** hecho con Node hace de backend. En `POST /api/login` revisa correo y clave: si están bien, responde con un token; si no, con **401** (no autorizado). En `GET /api/pedidos` solo responde si la petición trae un token válido. La aplicación (puerto 4200) y la API (puerto 4420) son orígenes distintos, por eso el servidor responde con `Access-Control-Allow-Origin` (**CORS**).

#### Ejemplos

```animacion
a24-login
```

![Captura real (ejemplo 3 del tema 2), después de tocar «Entrar»: la página muestra «EntrarClave mala · Token recibido: eyJhbGciOiJIUzI1NiIs…»](./figures/m24-tema2-ej3.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `POST /api/login` | Envía correo y clave; si están bien llega el token | — |
| 401 | «No autorizado»: clave o correo malos | — |
| El servidor local (puerto 4420) | Backend de práctica sin internet | — |
| CORS | La app (4200) y la API (4420) son orígenes distintos | El navegador bloquea la petición |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Encender el servidor**

Crea la carpeta `api` en la raíz del proyecto (al lado de `src`) y guarda ahí este archivo.

`api/servidor.mjs`

```js
// Servidor de práctica: entrega un JWT al iniciar sesión y protege /api/pedidos.
import http from 'node:http';
import crypto from 'node:crypto';

const SECRETO = 'solo-para-practicar';
const DURACION = Number(process.env.DURACION ?? 3600); // segundos que dura el token
const PUERTO = Number(process.env.PUERTO ?? 4420);

const base64url = (texto) => Buffer.from(texto).toString('base64url');
const firmar = (datos) => crypto.createHmac('sha256', SECRETO).update(datos).digest('base64url');

function crearToken(usuario) {
  const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const ahora = Math.floor(Date.now() / 1000);
  const payload = base64url(JSON.stringify({ sub: usuario.correo, nombre: usuario.nombre, iat: ahora, exp: ahora + DURACION }));
  return `${header}.${payload}.${firmar(`${header}.${payload}`)}`;
}

function tokenValido(token) {
  const [header, payload, firma] = token.split('.');
  if (!firma || firmar(`${header}.${payload}`) !== firma) return false;
  const datos = JSON.parse(Buffer.from(payload, 'base64url').toString());
  return datos.exp > Date.now() / 1000;
}

function responder(res, estado, cuerpo) {
  res.writeHead(estado, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  });
  res.end(JSON.stringify(cuerpo));
}

http.createServer((req, res) => {
  if (req.method === 'OPTIONS') return responder(res, 204, {});
  if (req.method === 'POST' && req.url === '/api/login') {
    let cuerpo = '';
    req.on('data', (parte) => (cuerpo += parte));
    req.on('end', () => {
      const { correo, clave } = JSON.parse(cuerpo || '{}');
      if (correo === 'ana@espiga.co' && clave === 'pandebono') {
        return responder(res, 200, { token: crearToken({ correo, nombre: 'Ana' }) });
      }
      responder(res, 401, { mensaje: 'Correo o clave incorrectos' });
    });
    return;
  }
  if (req.method === 'GET' && req.url === '/api/pedidos') {
    const token = (req.headers.authorization ?? '').replace('Bearer ', '');
    if (!tokenValido(token)) return responder(res, 401, { mensaje: 'Token inválido o vencido' });
    return responder(res, 200, [{ id: 1, producto: 'Pan de bono', cantidad: 6 }, { id: 2, producto: 'Mantecada', cantidad: 2 }]);
  }
  responder(res, 404, { mensaje: 'No existe' });
}).listen(PUERTO, '127.0.0.1', () => console.log(`API en http://127.0.0.1:${PUERTO} (el token dura ${DURACION} s)`));
```

En una terminal aparte, desde la carpeta del proyecto:

```salida
$ node api/servidor.mjs
API en http://127.0.0.1:4420 (el token dura 3600 s)
```

Déjala abierta mientras practicas. La única cuenta que existe es `ana@espiga.co` con la clave `pandebono`.

**Ejemplo 2 · Probar el login desde la terminal**

Antes de Angular, un programa de Node que pide el login con una clave mala y con la buena.

`probar-login.mjs`

```js
async function entrar(clave) {
  const respuesta = await fetch('http://127.0.0.1:4420/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ correo: 'ana@espiga.co', clave }),
  });
  console.log(respuesta.status, await respuesta.json());
}

await entrar('otra');
await entrar('pandebono');
```

```salida
$ node probar-login.mjs
401 { mensaje: 'Correo o clave incorrectos' }
200 {
  token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJhbmFAZXNwaWdhLmNvIiwibm9tYnJlIjoiQW5hIiwiaWF0IjoxNzk2Nzg1ODAyLCJleHAiOjE3OTY3ODk0MDJ9.RW-10R9fcNUEzIoj0PZtuh13iHSAtC4pJsGR1tDbn3U'
}
```

Con la clave mala llega 401 y un mensaje; con la buena, 200 y el token. Tu token será distinto: lleva la hora en que lo pediste.

**Ejemplo 3 · El login desde Angular**

Dos botones envían el POST con `HttpClient`: uno con la clave buena y otro con una mala.

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // HttpClient para hablar con el servidor de ingreso
    provideHttpClient(),
  ],
};
```

`src/app/app.ts`

```ts
import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  private http = inject(HttpClient);
  mensaje = signal('Sin sesión');

  async entrar(clave: string) {
    try {
      const respuesta = await firstValueFrom(
        this.http.post<{ token: string }>('http://127.0.0.1:4420/api/login', { correo: 'ana@espiga.co', clave }),
      );
      this.mensaje.set('Token recibido: ' + respuesta.token.slice(0, 20) + '…');
    } catch {
      this.mensaje.set('Correo o clave incorrectos');
    }
  }
}
```

`src/app/app.html`

```html
<button (click)="entrar('pandebono')">Entrar</button>
<!-- Clave equivocada a propósito para ver la respuesta de error del servidor -->
<button (click)="entrar('otra')">Clave mala</button>
<p>{{ mensaje() }}</p>
```

Después de tocar «Entrar»:

```resultado
<button>Entrar</button>
<button>Clave mala</button>
<p>Token recibido: eyJhbGciOiJIUzI1NiIs…</p>
```

`firstValueFrom` convierte la respuesta en una Promise para usar `await`. Con «Clave mala», el 401 hace saltar al `catch` y la página dice «Correo o clave incorrectos».

#### Comprueba que funciona

1. En una terminal aparte, desde la carpeta del proyecto, ejecuta `node api/servidor.mjs`. Debes ver: `API en http://127.0.0.1:4420 (el token dura 3600 s)`.
2. En otra terminal, ejecuta `node probar-login.mjs`. Debes ver: `401 { mensaje: 'Correo o clave incorrectos' }` y luego una línea que empieza con `200 {` seguida de `token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`.
3. Con `ng serve` corriendo, abre `localhost:4200` y toca «Entrar». Debes ver: «Token recibido: eyJhbGciOiJIUzI1NiIs…». Toca «Clave mala». Debes ver: «Correo o clave incorrectos».

**Si no ves eso:** los dos botones dicen «Correo o clave incorrectos» → el servidor se apagó o lo cerraste; mira que su terminal siga abierta con la línea `API en …`. La página sale en blanco → falta `provideHttpClient()` en `app.config.ts` o no guardaste ese archivo.

### Tema 3: Guardar la sesión en un servicio con signals · Intermedio · 20 min

#### Explicación

La **sesión** es el token y lo que se sabe del usuario. Va en un servicio, `Sesion`, para que toda la aplicación la comparta. `token` es un `signal` y `usuario` un `computed` que lee el payload. ¿Dónde guardar el token? En **memoria** (solo el signal) se pierde al recargar. En **localStorage** sobrevive, pero un ataque **XSS** (un script ajeno que logra correr en tu página) puede leerlo y robar la sesión.

#### Ejemplos

```animacion
a24-sesion
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Servicio `Sesion` | Guarda el token y el usuario en signals | Cada componente manejaría su copia |
| `localStorage` | La sesión sobrevive a recargar | Habría que ingresar en cada visita |
| `usuario()` del payload | Nombre y correo leídos del token | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · La sesión en memoria**

Un servicio guarda el token; la página saluda a quien ingresó.

`src/app/app.config.ts` queda igual que en el ejemplo 3 del tema 2.

`src/app/sesion.ts`

```ts
import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

export const API = 'http://127.0.0.1:4420';

export interface DatosToken {
  sub: string;
  nombre: string;
  iat: number;
  exp: number;
}

export function leerPayload(token: string): DatosToken {
  const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(atob(payload));
}

@Injectable({ providedIn: 'root' })
export class Sesion {
  private http = inject(HttpClient);

  readonly token = signal<string | null>(null);
  readonly usuario = computed(() => {
    const t = this.token();
    return t ? leerPayload(t) : null;
  });

  async iniciar(correo: string, clave: string) {
    const respuesta = await firstValueFrom(
      this.http.post<{ token: string }>(`${API}/api/login`, { correo, clave }),
    );
    this.token.set(respuesta.token);
  }

  cerrar() {
    this.token.set(null);
  }
}
```

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { Sesion } from './sesion';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // El servicio de sesión guarda el token y los datos del usuario
  sesion = inject(Sesion);

  entrar() {
    // Credenciales de prueba del servidor local del curso
    this.sesion.iniciar('ana@espiga.co', 'pandebono');
  }
}
```

`src/app/app.html`

```html
<!-- Con sesión, usuario() trae los datos leídos del token -->
@if (sesion.usuario(); as u) {
  <p>Hola, {{ u.nombre }} ({{ u.sub }})</p>
  <button (click)="sesion.cerrar()">Salir</button>
} @else {
  <p>No has ingresado</p>
  <button (click)="entrar()">Entrar como Ana</button>
}
```

Después de tocar «Entrar como Ana»:

```resultado
<p>Hola, Ana (ana@espiga.co)</p>
<button>Salir</button>
```

`usuario` se recalcula solo cuando cambia `token`. Pero si recargas la página (F5), vuelve a decir «No has ingresado»: el signal vive en memoria y se borra.

**Ejemplo 2 · La sesión en localStorage**

Tres líneas del servicio cambian: el token se lee, se guarda y se borra en `localStorage`.

`src/app/sesion.ts`

```ts
import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

export const API = 'http://127.0.0.1:4420';

export interface DatosToken {
  sub: string;
  nombre: string;
  iat: number;
  exp: number;
}

export function leerPayload(token: string): DatosToken {
  const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(atob(payload));
}

@Injectable({ providedIn: 'root' })
export class Sesion {
  private http = inject(HttpClient);

  readonly token = signal<string | null>(localStorage.getItem('token'));
  readonly usuario = computed(() => {
    const t = this.token();
    return t ? leerPayload(t) : null;
  });

  async iniciar(correo: string, clave: string) {
    const respuesta = await firstValueFrom(
      this.http.post<{ token: string }>(`${API}/api/login`, { correo, clave }),
    );
    this.token.set(respuesta.token);
    localStorage.setItem('token', respuesta.token);
  }

  cerrar() {
    this.token.set(null);
    localStorage.removeItem('token');
  }
}
```

`src/app/app.ts` queda igual que en el ejemplo 1.

`src/app/app.html` queda igual que en el ejemplo 1.

Después de tocar «Entrar como Ana» y recargar la página:

```resultado
<p>Hola, Ana (ana@espiga.co)</p>
<button>Salir</button>
```

Al abrir, el signal empieza con lo que haya en `localStorage`. Lo ves en las herramientas del navegador (F12), pestaña Application, Local Storage: ahí está `token`. Para bajar el riesgo de XSS, no uses `[innerHTML]` con texto de usuarios.

#### Comprueba que funciona

1. Con el ejemplo 1 guardado, toca «Entrar como Ana». Debes ver: «Hola, Ana (ana@espiga.co)» y el botón «Salir».
2. Recarga con F5. Debes ver: «No has ingresado»: el signal en memoria se borró.
3. Guarda el `sesion.ts` del ejemplo 2, toca «Entrar como Ana» y recarga. Debes ver: otra vez «Hola, Ana (ana@espiga.co)», y en F12, Application, Local Storage, la clave `token`.

**Si no ves eso:** después de recargar vuelve «No has ingresado» con el ejemplo 2 → `sesion.ts` no se guardó o falta `localStorage.setItem('token', respuesta.token)`. Al tocar «Entrar como Ana» no pasa nada → el servidor del tema 2 está apagado; enciéndelo con `node api/servidor.mjs`.

### Tema 4: Interceptor que agrega Authorization: Bearer · Intermedio · 20 min

#### Explicación

Un **interceptor** es una función por la que pasa cada petición HTTP antes de salir, como un portero. Uno de tipo **HttpInterceptorFn** recibe la petición (`req`) y `next`, que la deja seguir. Las peticiones no se cambian: se copian con `clone` y se les agrega el encabezado **Authorization: Bearer** seguido del token. Se registra en `app.config.ts` con `withInterceptors`.

#### Ejemplos

```animacion
a24-interceptor
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Interceptor de auth | Pone `Authorization: Bearer <token>` en cada petición | Cada petición saldría sin token (401) |
| `if (!token) return next(req)` | Las peticiones sin sesión pasan limpias | El login llevaría un `Bearer null` |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Pedir los pedidos sin interceptor**

Al ejemplo 2 del tema 3 se le agrega un botón que pide `/api/pedidos`.

`src/app/app.config.ts` sigue como en el ejemplo 3 del tema 2.

`src/app/sesion.ts` queda igual que en el ejemplo 2 del tema 3.

`src/app/app.ts`

```ts
import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API, Sesion } from './sesion';

interface Pedido {
  id: number;
  producto: string;
  cantidad: number;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  sesion = inject(Sesion);
  private http = inject(HttpClient);
  pedidos = signal<Pedido[]>([]);
  mensaje = signal('');

  entrar() {
    this.sesion.iniciar('ana@espiga.co', 'pandebono');
  }

  async verPedidos() {
    try {
      // firstValueFrom convierte la petición en una promesa para usar await
      this.pedidos.set(await firstValueFrom(this.http.get<Pedido[]>(`${API}/api/pedidos`)));
      this.mensaje.set('');
    // Sin token, el servidor responde 401 y se muestra el mensaje
    } catch {
      this.mensaje.set('El servidor no te dejó ver los pedidos');
    }
  }
}
```

`src/app/app.html`

```html
@if (sesion.usuario(); as u) {
  <p>Hola, {{ u.nombre }} ({{ u.sub }})</p>
  <!-- Esta petición necesita el token para que el servidor responda -->
  <button (click)="verPedidos()">Ver pedidos</button>
} @else {
  <p>No has ingresado</p>
  <button (click)="entrar()">Entrar como Ana</button>
}
<ul>
  @for (p of pedidos(); track p.id) {
    <li>{{ p.producto }} x {{ p.cantidad }}</li>
  }
</ul>
<p>{{ mensaje() }}</p>
```

Después de tocar «Entrar como Ana» y «Ver pedidos»:

```resultado
<p>Hola, Ana (ana@espiga.co)</p>
<button>Ver pedidos</button>
<p>El servidor no te dejó ver los pedidos</p>
```

Hay sesión, pero la petición salió sin token: el servidor respondió 401. Nadie le puso el encabezado `Authorization`.

**Ejemplo 2 · El interceptor pone el token**

Un archivo nuevo con el interceptor, y `app.config.ts` lo registra.

`src/app/auth.interceptor.ts`

```ts
import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Sesion } from './sesion';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  // Lee el token guardado por la sesión
  const token = inject(Sesion).token();
  if (!token) {
    return next(req);
  }
  // Agrega Authorization: Bearer <token> a cada petición
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
```

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { authInterceptor } from './auth.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Desde ahora todas las peticiones pasan por el interceptor
    provideHttpClient(withInterceptors([authInterceptor])),
  ],
};
```

`src/app/sesion.ts` sigue como en el ejemplo 2 del tema 3.

`src/app/app.ts` queda igual que en el ejemplo 1.

`src/app/app.html` queda igual que en el ejemplo 1.

Después de tocar «Entrar como Ana» y «Ver pedidos»:

```resultado
<p>Hola, Ana (ana@espiga.co)</p>
<button>Ver pedidos</button>
<ul>
  <li>Pan de bono x 6</li>
  <li>Mantecada x 2</li>
</ul>
```

`app.ts` no cambió: el interceptor agregó el token. Sin token (antes de ingresar) entra por `if (!token)` y deja pasar la petición tal cual, por eso el login sale sin `Authorization`. En F12, pestaña Network, la petición `pedidos` muestra `Authorization: Bearer eyJhbGciOi…`.

#### Comprueba que funciona

1. Con el ejemplo 1, ingresa y toca «Ver pedidos». Debes ver: «El servidor no te dejó ver los pedidos»: la petición salió sin token.
2. Guarda `auth.interceptor.ts` y el `app.config.ts` del ejemplo 2 y toca otra vez «Ver pedidos». Debes ver: «Pan de bono x 6» y «Mantecada x 2».
3. Abre F12, pestaña Network, y toca la petición `pedidos`. Debes ver: en sus encabezados, `Authorization: Bearer eyJhbGciOi…`.

4. **Rompe y comprueba · 2 min:** en `app.config.ts` del ejemplo 2 deja solo `provideHttpClient()` (sin `withInterceptors([authInterceptor])`), guarda, toca «Entrar como Ana» y «Ver pedidos». Debes ver: «Hola, Ana» y «El servidor no te dejó ver los pedidos»: hay sesión, pero sin interceptor el token no sale. Vuelve a poner `withInterceptors`.

**Si no ves eso:** sigue el mensaje del paso 1 → `app.config.ts` no se guardó o le falta `withInterceptors([authInterceptor])` (es el error del tema 7). El mensaje sale incluso con el interceptor → el servidor está apagado; revisa su terminal.

### Tema 5: Guard que protege rutas · Intermedio · 15 min

#### Explicación

Un **guard** decide si se puede entrar a una ruta. `sesionGuard` es un **CanActivateFn**: si hay una sesión vigente devuelve `true`; si no, borra lo que quede de la sesión y devuelve un **UrlTree** hacia `/login`, que es la orden de ir a otra página. Se pone en la ruta con `canActivate`. El guard solo esconde páginas: los datos los protege el servidor, que revisa el token en cada petición.

#### Ejemplos

```animacion
a24-guard
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Guard de sesión | Sin token no se entra a `/pedidos` | Se vería la página vacía y el 401 después |
| `createUrlTree(['/login'])` | Lleva al formulario de ingreso | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · La aplicación con dos páginas y un guard**

Ahora sí, una página de ingreso (`/login`) y una de pedidos (`/pedidos`) protegida. Son nueve archivos; los que ya conoces cambian poco.

`src/app/sesion.ts`

```ts
import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

export const API = 'http://127.0.0.1:4420';

export interface DatosToken {
  sub: string;
  nombre: string;
  iat: number;
  exp: number;
}

export function leerPayload(token: string): DatosToken {
  const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(atob(payload));
}

@Injectable({ providedIn: 'root' })
export class Sesion {
  private http = inject(HttpClient);

  readonly token = signal<string | null>(localStorage.getItem('token'));
  readonly usuario = computed(() => {
    const t = this.token();
    return t ? leerPayload(t) : null;
  });

  vigente(): boolean {
    const u = this.usuario();
    return u !== null && u.exp * 1000 > Date.now();
  }

  async iniciar(correo: string, clave: string) {
    const respuesta = await firstValueFrom(
      this.http.post<{ token: string }>(`${API}/api/login`, { correo, clave }),
    );
    this.token.set(respuesta.token);
    localStorage.setItem('token', respuesta.token);
  }

  cerrar() {
    this.token.set(null);
    localStorage.removeItem('token');
  }
}
```

`src/app/sesion.guard.ts`

```ts
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Sesion } from './sesion';

export const sesionGuard: CanActivateFn = () => {
  const sesion = inject(Sesion);
  // vigente() revisa que exista el token y que no haya vencido
  if (sesion.vigente()) {
    return true;
  }
  // Un token vencido se descarta antes de mandar a /login
  sesion.cerrar();
  return inject(Router).createUrlTree(['/login']);
};
```

`src/app/login.ts`

```ts
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { form, FormField, required } from '@angular/forms/signals';
import { Sesion } from './sesion';

@Component({
  selector: 'app-login',
  imports: [FormField],
  template: `
<h1>Ingresar</h1>
<input [formField]="ingreso.correo" />
<input type="password" [formField]="ingreso.clave" />
<button (click)="entrar()" [disabled]="ingreso().invalid()">Entrar</button>
<p>{{ mensaje() }}</p>
`,
})
export class Login {
  private sesion = inject(Sesion);
  private router = inject(Router);
  modelo = signal({ correo: '', clave: '' });
  // Signal Forms: ambos campos son obligatorios
  ingreso = form(this.modelo, (c) => { required(c.correo); required(c.clave); });
  mensaje = signal('');

  async entrar() {
    try {
      // Si el servidor rechaza la clave, iniciar lanza un error y cae en el catch
      await this.sesion.iniciar(this.modelo().correo, this.modelo().clave);
      // Con sesión iniciada, va a la página protegida
      this.router.navigate(['/pedidos']);
    } catch {
      this.mensaje.set('Correo o clave incorrectos');
    }
  }
}
```

`src/app/pedidos.ts`

```ts
import { Component, inject } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { API, Sesion } from './sesion';

interface Pedido {
  id: number;
  producto: string;
  cantidad: number;
}

@Component({
  selector: 'app-pedidos',
  template: `
<h1>Mis pedidos</h1>
<p>Hola, {{ sesion.usuario()?.nombre }}</p>
@if (pedidos.hasValue()) {
  <ul>
    @for (p of pedidos.value(); track p.id) {
      <li>{{ p.producto }} x {{ p.cantidad }}</li>
    }
  </ul>
}
<button (click)="pedidos.reload()">Actualizar</button>
`,
})
export class Pedidos {
  sesion = inject(Sesion);
  // httpResource pide los pedidos; el interceptor agrega el token
  pedidos = httpResource<Pedido[]>(() => `${API}/api/pedidos`);
}
```

`src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { Login } from './login';
import { Pedidos } from './pedidos';
import { sesionGuard } from './sesion.guard';

export const routes: Routes = [
  { path: 'login', component: Login },
  // La ruta protegida exige sesión vigente
  { path: 'pedidos', component: Pedidos, canActivate: [sesionGuard] },
  // La raíz lleva a pedidos; el guard decide si se puede entrar
  { path: '', redirectTo: 'pedidos', pathMatch: 'full' },
];
```

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { routes } from './app.routes';
import { authInterceptor } from './auth.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // Router e interceptor juntos: navegación protegida y peticiones con token
    provideHttpClient(withInterceptors([authInterceptor])),
  ],
};
```

`src/app/app.ts`

```ts
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  // App solo muestra la página de la ruta actual
  imports: [RouterOutlet],
  templateUrl: './app.html',
})
export class App {}
```

`src/app/app.html`

```html
<router-outlet />
```

`src/app/auth.interceptor.ts` queda igual que en el ejemplo 2 del tema 4.

Sin haber ingresado (o después de borrar `token` en F12, Application, Local Storage), abre `localhost:4200/pedidos`:

```resultado
<h1>Ingresar</h1>
<input value="">
<input type="password" value="">
<button>Entrar</button>
```

La barra termina en `/login`: `vigente()` dio `false` y el guard devolvió el `UrlTree`. Abrir `localhost:4200/` lleva al mismo sitio, porque la ruta vacía redirige a `pedidos`.

**Ejemplo 2 · Con sesión, el guard deja pasar**

Todos los archivos quedan igual que en el ejemplo 1. En `/login`, escribe `ana@espiga.co` y `pandebono` y toca «Entrar»:

```resultado
<h1>Mis pedidos</h1>
<p>Hola, Ana</p>
<ul>
  <li>Pan de bono x 6</li>
  <li>Mantecada x 2</li>
</ul>
<button>Actualizar</button>
```

Ahora `vigente()` da `true` y `/pedidos` se abre. Los pedidos llegan porque el interceptor puso el token.

#### Comprueba que funciona

1. En F12, Application, Local Storage, borra `token` y abre `localhost:4200/pedidos`. Debes ver: la barra termina en `/login` y la página dice «Ingresar».
2. Escribe `ana@espiga.co` y `pandebono` y toca «Entrar». Debes ver: «Mis pedidos», «Hola, Ana», «Pan de bono x 6» y «Mantecada x 2».
3. Abre `localhost:4200/`. Debes ver: «Mis pedidos», porque la ruta vacía redirige a `pedidos` y ya tienes sesión.

**Si no ves eso:** el botón «Entrar» no se deja tocar → falta llenar uno de los dos campos (`required`). En el paso 1 se abre «Mis pedidos» → el `token` sigue en Local Storage; bórralo y recarga. Sale «Correo o clave incorrectos» → revisa la clave o que el servidor siga encendido.

### Tema 6: Cerrar sesión y manejar 401 / token vencido · Intermedio · 20 min

#### Explicación

**Cerrar sesión** es olvidar el token: borrarlo del signal y de `localStorage`, y volver a `/login`. Si el token vence con la página abierta, el guard no se entera; quien avisa es el servidor, que responde **401**. El interceptor atrapa esa respuesta con `catchError` de RxJS, cierra la sesión y lleva a `/login`.

#### Ejemplos

```animacion
a24-cerrar-401
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `cerrar()` | Borra el token del signal y de `localStorage` | La sesión «cerrada» seguiría viva al recargar |
| Interceptor que atrapa el 401 | Un token vencido lleva a `/login` solo | Cada pantalla repetiría ese manejo |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un botón para cerrar sesión**

Solo cambia `pedidos.ts`: un botón y el método `salir()`. Los demás archivos quedan igual que en el ejemplo 1 del tema 5.

`src/app/pedidos.ts`

```ts
import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { httpResource } from '@angular/common/http';
import { API, Sesion } from './sesion';

interface Pedido {
  id: number;
  producto: string;
  cantidad: number;
}

@Component({
  selector: 'app-pedidos',
  template: `
<h1>Mis pedidos</h1>
<p>Hola, {{ sesion.usuario()?.nombre }}</p>
@if (pedidos.hasValue()) {
  <ul>
    @for (p of pedidos.value(); track p.id) {
      <li>{{ p.producto }} x {{ p.cantidad }}</li>
    }
  </ul>
}
<button (click)="pedidos.reload()">Actualizar</button>
<button (click)="salir()">Cerrar sesión</button>
`,
})
export class Pedidos {
  sesion = inject(Sesion);
  private router = inject(Router);
  pedidos = httpResource<Pedido[]>(() => `${API}/api/pedidos`);

  salir() {
    // Cerrar sesión borra el token…
    this.sesion.cerrar();
    // …y lleva al formulario de ingreso
    this.router.navigate(['/login']);
  }
}
```

Después de ingresar y tocar «Cerrar sesión»:

```resultado
<h1>Ingresar</h1>
<input value="">
<input type="password" value="">
<button>Entrar</button>
```

`cerrar()` borra el token del signal y de `localStorage`. Si ahora abres `/pedidos`, el guard te devuelve a `/login`.

**Ejemplo 2 · El interceptor atrapa el 401**

Solo cambia `auth.interceptor.ts`. `src/app/pedidos.ts` queda igual que en el ejemplo 1; los demás, como en el ejemplo 1 del tema 5.

`src/app/auth.interceptor.ts`

```ts
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { Sesion } from './sesion';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const sesion = inject(Sesion);
  const router = inject(Router);
  const token = sesion.token();
  const pedido = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;
  return next(pedido).pipe(
    catchError((error: HttpErrorResponse) => {
      // 401 con token: el servidor ya no lo acepta (venció o lo revocaron)
      if (error.status === 401 && token) {
        // Se limpia la sesión y se manda a ingresar de nuevo
        sesion.cerrar();
        router.navigate(['/login']);
      }
      // El error sigue su camino para que el componente también lo vea
      return throwError(() => error);
    }),
  );
};
```

Para no esperar una hora, enciende el servidor con un token de 3 segundos:

```salida
$ DURACION=3 node api/servidor.mjs
API en http://127.0.0.1:4420 (el token dura 3 s)
```

(En Windows PowerShell: `$env:DURACION=3; node api/servidor.mjs`.) Ingresa, espera 4 segundos y toca «Actualizar»:

```resultado
<h1>Ingresar</h1>
<input value="">
<input type="password" value="">
<button>Entrar</button>
```

La consola (F12) muestra `Failed to load resource: the server responded with a status of 401 (Unauthorized)`, y el interceptor te llevó a `/login`. Si en vez de tocar «Actualizar» recargas la página, actúa el guard: `vigente()` da `false`.

#### Comprueba que funciona

1. Guarda el `pedidos.ts` del ejemplo 1, ingresa y toca «Cerrar sesión». Debes ver: la página «Ingresar». Abre `localhost:4200/pedidos`: debes ver otra vez «Ingresar».
2. Guarda el interceptor del ejemplo 2, detén el servidor (Ctrl+C) y enciéndelo con `DURACION=3 node api/servidor.mjs`. Debes ver: `API en http://127.0.0.1:4420 (el token dura 3 s)`.
3. Ingresa, espera 4 segundos y toca «Actualizar». Debes ver: la página «Ingresar» y, en la consola (F12), `Failed to load resource: the server responded with a status of 401 (Unauthorized)`.

**Si no ves eso:** el paso 2 dice `(el token dura 3600 s)` → en Windows usa `$env:DURACION=3; node api/servidor.mjs`. En el paso 3 sigues viendo los pedidos → no ingresaste de nuevo después de reiniciar el servidor; cierra sesión, ingresa y espera los 4 segundos.

### Tema 7: El error más común: no registrar el interceptor · Básico · 10 min

#### Explicación

Escribir el interceptor no basta: si `app.config.ts` tiene `provideHttpClient()` sin `withInterceptors([authInterceptor])`, nadie lo usa. El ingreso funciona, pero las peticiones protegidas salen sin `Authorization` y el servidor responde 401. `ng build` no avisa nada, porque no hay ningún error de código.

#### Ejemplos

```animacion
a24-sin-interceptor
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Olvidar registrar el interceptor | Hay sesión pero el servidor responde 401 | — |
| `withInterceptors([authInterceptor])` | Lo pone en el camino de todas las peticiones | El archivo existe pero nadie lo usa |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El error**

La aplicación del tema 6 con `app.config.ts` sin `withInterceptors`. Los demás archivos quedan igual que en el ejemplo 2 del tema 6.

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // Error a propósito: sin el interceptor, las peticiones salen sin token y el servidor responde 401
    provideHttpClient(),
  ],
};
```

`ng build` termina sin errores. Después de ingresar con `ana@espiga.co` y `pandebono`:

```resultado
<h1>Mis pedidos</h1>
<p>Hola, Ana</p>
<button>Actualizar</button>
<button>Cerrar sesión</button>
```

Dice «Hola, Ana» (eso sale del token guardado), pero no hay lista. En F12, la consola dice `Failed to load resource: the server responded with a status of 401 (Unauthorized)` y, en la pestaña Network, la petición `pedidos` no lleva `Authorization`.

**Ejemplo 2 · El arreglo**

`app.config.ts` vuelve a registrar el interceptor.

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { routes } from './app.routes';
import { authInterceptor } from './auth.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // Corregido: el interceptor vuelve a agregar el token
    provideHttpClient(withInterceptors([authInterceptor])),
  ],
};
```

Después de ingresar:

```resultado
<h1>Mis pedidos</h1>
<p>Hola, Ana</p>
<ul>
  <li>Pan de bono x 6</li>
  <li>Mantecada x 2</li>
</ul>
<button>Actualizar</button>
<button>Cerrar sesión</button>
```

Si una petición protegida sale sin `Authorization`, revisa primero `withInterceptors` en `app.config.ts`.

#### Comprueba que funciona

1. Guarda el `app.config.ts` del ejemplo 1 (sin `withInterceptors`), ingresa con `ana@espiga.co` y `pandebono`. Debes ver: «Hola, Ana» y los botones, pero ninguna lista; en la consola, `Failed to load resource: the server responded with a status of 401 (Unauthorized)`.
2. En F12, pestaña Network, toca la petición `pedidos`. Debes ver: no hay ningún encabezado `Authorization`.
3. Guarda el `app.config.ts` del ejemplo 2 y vuelve a ingresar. Debes ver: «Pan de bono x 6» y «Mantecada x 2».

**Si no ves eso:** en el paso 3 sigue sin lista → el servidor quedó con `DURACION=3` del tema 6 y el token ya venció; reinícialo con `node api/servidor.mjs` e ingresa otra vez. En el paso 1 sí aparece la lista → no guardaste el `app.config.ts` sin interceptor.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng24-jwt-partes
pregunta: ¿En cuántas partes separadas por puntos se divide un JWT (header.payload.signature)?
respuesta: 3
tolerancia: 0
pista: header, payload y signature.
paso: Un JWT tiene tres secciones unidas por puntos.
paso: Son header, payload y signature: 3 partes.
```

```practica
id: ng24-payload
pregunta: El payload de un JWT va en Base64. ¿Qué implica eso para la seguridad?
opciones:
- Está cifrado y nadie puede leerlo
- [x] Cualquiera puede leerlo con atob, así que nunca debe llevar contraseñas
- Solo el servidor puede abrirlo
- Es un número aleatorio sin datos
pista: Base64 es una forma de ESCRIBIR datos, no de cifrarlos.
paso: El payload en Base64 se decodifica con atob sin ningún secreto.
paso: Por eso no lleva contraseñas; lo que protege es la firma.
```

```practica
id: ng24-401
pregunta: Si una petición a /api/pedidos no trae un token válido, ¿con qué código responde el servidor?
respuesta: 401
tolerancia: 0
pista: Es el código de "no autorizado".
paso: Sin token válido el servidor rechaza la petición.
paso: Responde con el status 401 (no autorizado).
```
