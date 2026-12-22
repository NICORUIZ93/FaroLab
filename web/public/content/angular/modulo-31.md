# Módulo 31: Seguridad

**Objetivo:** entender cómo Angular te protege del ataque XSS, cuándo esa protección se puede apagar (y por qué casi nunca conviene), y cómo sumar capas del servidor: Content Security Policy con nonce, Trusted Types y la protección XSRF de HttpClient.

**Vienes de:** [Módulo 30: Accesibilidad (a11y)](/curso/angular/30).

**Sigues con:** [Módulo 32: Monorepos y microfrontends](/curso/angular/32).

**Punto de partida:** basta una aplicación Angular nueva; no necesitas los capítulos anteriores (cada ejemplo trae sus archivos completos). Si no la tienes: instala Node.js 24 (LTS) y la CLI con `npm install -g @angular/cli`, y crea la aplicación con `ng new mi-primera-app` (Enter en las tres preguntas), como en el capítulo 0.

En cada ejemplo está el código completo: escríbelo en tu aplicación (carpeta `src/app`, capítulo 0) y guarda; tu página debe verse igual.

## Aprende construyendo

### Tema 1: XSS e interpolación {{ }} · Básico · 15 min

#### Explicación

**XSS** (cross-site scripting) es el ataque más común en la web: alguien escribe código donde se esperaba texto (un comentario, un nombre) y ese código se ejecuta en el navegador de otra persona, que puede perder su sesión o sus datos.

Angular trata todo dato como **no confiable** por defecto. La **interpolación** `{{ }}` convierte los signos `<` y `>` en texto: las etiquetas se ven escritas, nunca se ejecutan.

#### Ejemplos

```animacion
a31-interpolacion
```

![Captura real (ejemplo 1 del tema 1): la página muestra «<b>¡Buen producto!</b><img src="x" onerror="alert(1)">»](./figures/m31-tema1-ej1.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| XSS | Que un texto ajeno termine ejecutándose como código | — |
| `{{ }}` | Siempre muestra texto, nunca HTML | La etiqueta del atacante se vería… como texto |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un comentario con trampa**

Un comentario que trae una imagen con `onerror`: código que se ejecutaría si la imagen falla.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Texto que parece HTML con un ataque: onerror correría código si se interpretara
  comentario = signal('<b>¡Buen producto!</b><img src="x" onerror="alert(1)">');
}
```

`src/app/app.html`

```html
<!-- {{ }} siempre muestra texto: las etiquetas se ven, nunca se ejecutan -->
<p>{{ comentario() }}</p>
```

```resultado
<p>&lt;b&gt;¡Buen producto!&lt;/b&gt;&lt;img src="x" onerror="alert(1)"&gt;</p>
```

Se lee el texto completo, con sus etiquetas a la vista. No sale ninguna alerta: `{{ }}` nunca convierte un texto en HTML.

**Ejemplo 2 · Lo que escribe el cliente**

Un campo donde el cliente escribe su comentario. En la prueba se escribió `<img src=x onerror=alert(1)>`.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Lo que escribe el cliente, letra por letra
  comentario = signal('');
}
```

`src/app/app.html`

```html
<!-- Cada tecla guarda lo escrito; el párrafo lo muestra como texto -->
<input (input)="comentario.set($any($event.target).value)" />
<p>Tu comentario: {{ comentario() }}</p>
```

```resultado
<input value="&lt;img src=x onerror=alert(1)&gt;">
<p>Tu comentario: &lt;img src=x onerror=alert(1)&gt;</p>
```

`$any($event.target).value` es lo que hay escrito en el campo. Aunque sea una etiqueta, el párrafo la muestra como texto.

#### Comprueba que funciona

1. Guarda `app.ts` y `app.html` del ejemplo 1 y abre la página. Debes ver: el texto tal cual, `<b>¡Buen producto!</b><img src="x" onerror="alert(1)">`, con las etiquetas a la vista, sin negrita y sin ninguna alerta.
2. Guarda los del ejemplo 2 y escribe en el campo `<img src=x onerror=alert(1)>`. Debes ver: «Tu comentario: <img src=x onerror=alert(1)>» escrito como texto, sin alerta.

**Si no ves eso:** el comentario sale en negrita → en `app.html` usaste `[innerHTML]` en lugar de `{{ }}` (eso es el tema 2). El párrafo no cambia al escribir → falta `(input)="comentario.set($any($event.target).value)"` en el `<input>`.

### Tema 2: [innerHTML] y el sanitizador · Básico · 15 min

#### Explicación

A veces sí quieres mostrar HTML (una descripción con negritas). `[innerHTML]` pone el texto como HTML, pero antes lo pasa por el **sanitizador**: la parte de Angular que limpia el HTML y quita lo que puede ejecutar código, como `<script>` o los atributos `on…`.

En modo desarrollo (`ng serve`) la consola avisa cuando quitó algo. En la versión de producción (`ng build`) el aviso no aparece, pero la limpieza se hace igual.

#### Ejemplos

```animacion
a31-innerhtml
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `[innerHTML]` | Inserta HTML de verdad | — |
| El sanitizador | Deja `<b>` e `<i>`, quita `onerror` y `<script>` | La alerta del atacante correría |
| `WARNING: sanitizing HTML stripped some content` | Aviso de que quitó algo | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un HTML sin trampa**

Una descripción con negrita y cursiva, puesta con `[innerHTML]`.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // HTML propio y sin trampas: solo negrita y cursiva
  descripcion = signal('<b>Pan de bono</b> recién horneado, con <i>queso costeño</i>.');
}
```

`src/app/app.html`

```html
<!-- [innerHTML] sí interpreta HTML, pasando antes por el sanitizador -->
<p [innerHTML]="descripcion()"></p>
```

```resultado
<p><b>Pan de bono</b> recién horneado, con <i>queso costeño</i>.</p>
```

`<b>` e `<i>` no ejecutan nada, así que el sanitizador las deja pasar y la consola no avisa nada.

**Ejemplo 2 · El comentario con trampa**

El comentario del tema 1, ahora con `[innerHTML]`.

`src/app/app.ts` vuelve al del ejemplo 1 del tema 1 (el del comentario fijo):

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // El mismo texto con trampa del tema 1
  comentario = signal('<b>¡Buen producto!</b><img src="x" onerror="alert(1)">');
}
```

`src/app/app.html`

```html
<!-- El sanitizador deja <b> y quita onerror; la consola avisa que limpió algo -->
<p [innerHTML]="comentario()"></p>
```

```resultado
<p><b>¡Buen producto!</b><img src="x"></p>
```

```salida
Consola del navegador (F12):
WARNING: sanitizing HTML stripped some content, see https://angular.dev/best-practices/security#preventing-cross-site-scripting-xss
```

La negrita y la imagen (rota) quedaron, pero sin el `onerror`: no sale ninguna alerta. El aviso no es un error tuyo: es Angular contando que te protegió.

#### Comprueba que funciona

1. Guarda `app.ts` y `app.html` del ejemplo 1. Debes ver: «**Pan de bono** recién horneado, con *queso costeño*.» con negrita y cursiva de verdad, y la consola (F12) sin avisos.
2. Usa el `app.ts` del ejemplo 1 del tema 1 y el `app.html` del ejemplo 2 de este tema. Debes ver: «¡Buen producto!» en negrita, una imagen rota, ninguna alerta y, en la consola, `WARNING: sanitizing HTML stripped some content`.
3. En F12 (Elementos), revisa el `<img>`. Debes ver: `<img src="x">`, sin `onerror`.

4. **Rompe y comprueba · 2 min:** en `app.html` del ejemplo 2 cambia `<p [innerHTML]="comentario()"></p>` por `<p>{{ comentario() }}</p>` y guarda. Debes ver: el comentario completo como texto, con `<b>` e `<img … onerror=…>` a la vista y sin negrita. Así se nota la diferencia: `{{ }}` nunca interpreta HTML; `[innerHTML]` sí, y por eso pasa por el sanitizador. Vuelve a `[innerHTML]`.

**Si no ves eso:** el aviso no aparece en el paso 2 → estás viendo la versión de `ng build`; el aviso solo sale con `ng serve`. El build dice que `comentario` no existe → `app.ts` sigue siendo el del ejemplo 1 de este tema; usa el del tema 1.

### Tema 3: URLs peligrosas: unsafe:javascript: · Básico · 10 min

#### Explicación

Una dirección que empieza con `javascript:` ejecuta código al tocar el enlace. Cuando enlazas `[href]` a un dato, Angular revisa la dirección: si es peligrosa, le antepone `unsafe:` y el navegador ya no la ejecuta. Las direcciones normales (`https://…`, `/productos`, `mailto:`) pasan sin cambios.

#### Ejemplos

```animacion
a31-url
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `href`/`src` con texto ajeno | Una URL también puede atacar | — |
| `unsafe:javascript:…` | El sanitizador desactiva el enlace | El clic ejecutaría código |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un enlace que llega de afuera**

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Una dirección que en vez de abrir una página ejecutaría código
  enlace = signal('javascript:alert(1)');
}
```

`src/app/app.html`

```html
<!-- Angular la convierte en unsafe:javascript:…: el clic no ejecuta nada -->
<a [href]="enlace()">Ver la oferta</a>
```

```resultado
<a href="unsafe:javascript:alert(1)">Ver la oferta</a>
```

```salida
Consola del navegador (F12):
WARNING: sanitizing unsafe URL value javascript:alert(1) (see https://angular.dev/best-practices/security#preventing-cross-site-scripting-xss)
```

En F12, pestaña Elementos, el enlace quedó con `href="unsafe:javascript:alert(1)"`. En la prueba se tocó «Ver la oferta» y no salió ninguna alerta.

**Ejemplo 2 · Varias direcciones a la vez**

Una lista con tres direcciones normales y una peligrosa.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  enlaces = signal([
    'https://laespiga.co/ofertas',
    'mailto:pedidos@laespiga.co',
    '/productos',
    'javascript:alert(1)',
  ]);
}
```

`src/app/app.html`

```html
<ul>
  <!-- Las direcciones normales pasan; solo se bloquean los esquemas peligrosos -->
  @for (e of enlaces(); track e) {
    <li><a [href]="e">{{ e }}</a></li>
  }
</ul>
```

```resultado
<ul>
  <li><a href="https://laespiga.co/ofertas">https://laespiga.co/ofertas</a></li>
  <li><a href="mailto:pedidos@laespiga.co">mailto:pedidos@laespiga.co</a></li>
  <li><a href="/productos">/productos</a></li>
  <li><a href="unsafe:javascript:alert(1)">javascript:alert(1)</a></li>
</ul>
```

Lo que se ve es el texto de cada enlace. En F12 (Elementos) solo el último cambió su `href`: le antepuso `unsafe:`. Las otras tres quedaron igual.

#### Comprueba que funciona

1. Guarda `app.ts` y `app.html` del ejemplo 1 y toca «Ver la oferta». Debes ver: ninguna alerta y, en la consola, `WARNING: sanitizing unsafe URL value javascript:alert(1)`.
2. En F12 (Elementos), revisa el enlace. Debes ver: `href="unsafe:javascript:alert(1)"`.
3. Guarda los del ejemplo 2 y revisa los cuatro enlaces en Elementos. Debes ver: solo el último cambió, a `href="unsafe:javascript:alert(1)"`; `https://laespiga.co/ofertas`, `mailto:pedidos@laespiga.co` y `/productos` quedan iguales.

**Si no ves eso:** el `href` sale sin `unsafe:` → escribiste la dirección fija, sin corchetes, en lugar de `[href]="enlace()"`; solo los enlaces a un dato pasan por la revisión. No sale el aviso → abre la consola antes de cargar la página y recarga.

### Tema 4: DomSanitizer y bypassSecurityTrust… · Intermedio · 15 min

#### Explicación

**DomSanitizer** es el servicio que limpia. Sus métodos **bypassSecurityTrust…** (`Html`, `Style`, `Script`, `Url`, `ResourceUrl`) marcan un valor como confiable para que Angular **no** lo limpie. Es apagar la protección a mano.

El peligro: si el valor trae código, se ejecuta. Úsalos solo con textos fijos que escribiste tú, nunca con algo que venga de un usuario o de un servidor que no controlas.

#### Ejemplos

```animacion
a31-bypass
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `DomSanitizer.bypassSecurityTrust…` | «Confío en este valor»: apaga la protección ahí | — |
| Solo para valores propios | Nunca con texto que escribió alguien | XSS servido en bandeja |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un HTML fijo que escribiste tú**

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // DomSanitizer permite saltarse la protección a mano
  private sanitizer = inject(DomSanitizer);
  // Solo con HTML escrito por ti, nunca con texto de un usuario
  oferta = this.sanitizer.bypassSecurityTrustHtml('<b>Oferta del día:</b> 3 almojábanas por 6000');
}
```

`src/app/app.html`

```html
<!-- Sin paréntesis: oferta ya es un valor marcado como confiable, no un signal -->
<p [innerHTML]="oferta"></p>
```

```resultado
<p><b>Oferta del día:</b> 3 almojábanas por 6000</p>
```

`[innerHTML]="oferta"` va sin paréntesis: `oferta` no es un signal, es el valor ya marcado como confiable.

**Ejemplo 2 · Ver el peligro**

El mismo código, con un texto que trae un `onerror`.

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  private sanitizer = inject(DomSanitizer);
  // Error a propósito: confiar en HTML con onerror deja pasar el ataque
  oferta = this.sanitizer.bypassSecurityTrustHtml('<b>Oferta del día</b><img src="x" onerror="alert(\'peligro\')">');
}
```

`src/app/app.html` queda igual que en el ejemplo 1.

```resultado
<p><b>Oferta del día</b><img src="x"></p>
```

Al abrir la página, el navegador mostró una ventana de alerta que dice «peligro»: el código se ejecutó. En F12 (Elementos) el `<img>` conserva su `onerror`. Con un comentario de un usuario, ese agujero le daría la página a un atacante.

#### Comprueba que funciona

1. Guarda `app.ts` y `app.html` del ejemplo 1. Debes ver: «**Oferta del día:** 3 almojábanas por 6000», con la negrita.
2. Guarda el `app.ts` del ejemplo 2 y recarga. Debes ver: una ventana de alerta que dice «peligro» y, en Elementos, el `<img>` con su `onerror`: la protección quedó apagada.
3. Vuelve al `app.ts` del ejemplo 1 antes de seguir. Debes ver: la oferta otra vez, sin alerta.

**Si no ves eso:** el build marca un error en `oferta()` → va sin paréntesis, `[innerHTML]="oferta"`: no es un signal. No sale la alerta en el paso 2 → `app.ts` no se guardó; el texto debe traer `onerror`. El build dice que `DomSanitizer` no existe → el import es de `'@angular/platform-browser'`.

### Tema 5: Content Security Policy con ngCspNonce y CSP_NONCE · Avanzado · 20 min

#### Explicación

La **Content Security Policy** (CSP, política de seguridad de contenido) es una cabecera que envía el servidor junto con la página. Dice de dónde se aceptan scripts y estilos; lo demás, el navegador lo bloquea. Así, aunque un atacante logre meter un `<script>`, no corre.

Angular escribe los estilos de cada componente en etiquetas `<style>`. Con una CSP estricta, esas etiquetas necesitan un **nonce**: una clave al azar que el servidor genera en cada respuesta y pone en la cabecera y en la página. Angular la recibe con el atributo **ngCspNonce** o con el token **CSP_NONCE**.

En los tres ejemplos, el servidor envía esta cabecera:

```text
Content-Security-Policy: default-src 'self'; style-src 'self' 'nonce-espiga123'; script-src 'self'
```

#### Ejemplos

```animacion
a31-csp-nonce
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| CSP | El navegador solo ejecuta lo que la política permite | — |
| `ngCspNonce` / `CSP_NONCE` | Angular marca sus estilos con el nonce de la política | La página se ve sin estilos |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Lo que pasa sin la clave**

Un título con su color café puesto en `styles`.

`src/app/app.ts`

```ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  // Estilos del componente: Angular los inserta con <style>, y la CSP debe permitirlos
  styles: 'h1 { color: #8a4b08; }',
})
export class App {}
```

`src/app/app.html`

```html
<!-- Basta un título con estilo para ver si la CSP bloquea los estilos -->
<h1>Panadería La Espiga</h1>
```

```resultado
<h1>Panadería La Espiga</h1>
```

```salida
Consola del navegador (F12):
Applying inline style violates the following Content Security Policy directive 'style-src 'self' 'nonce-espiga123''. Either the 'unsafe-inline' keyword, a hash ('sha256-21yWGU+nsvxI4hsoZhLG57cb/LLBp1z5anODUK3wUXY='), or a nonce ('nonce-...') is required to enable inline execution. The action has been blocked.
```

El título sale negro: el navegador bloqueó el `<style>` que Angular escribió con el color.

**Ejemplo 2 · Darle la clave con ngCspNonce**

`src/app/app.ts` y `src/app/app.html` quedan igual que en el ejemplo 1.

`src/index.html`

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>MiPrimeraApp</title>
  <base href="/">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="icon" type="image/x-icon" href="favicon.ico">
</head>
<body>
  <!-- ngCspNonce: Angular firma sus <style> con el mismo nonce de la cabecera CSP -->
  <app-root ngCspNonce="espiga123"></app-root>
</body>
</html>
```

```resultado
<h1>Panadería La Espiga</h1>
```

Ahora el título sale café y la consola no muestra errores. En F12 (Elementos) la etiqueta queda `<style nonce="">`: el navegador esconde el valor a propósito, para que ningún script lo lea.

**Ejemplo 3 · Darle la clave con CSP_NONCE**

`src/index.html` vuelve a tener `<app-root></app-root>`, sin el atributo. La clave va en la configuración.

`src/app/app.config.ts`

```ts
import { ApplicationConfig, CSP_NONCE, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // CSP_NONCE: la otra forma de dar el nonce, desde la configuración
    { provide: CSP_NONCE, useValue: 'espiga123' },
  ],
};
```

```resultado
<h1>Panadería La Espiga</h1>
```

También sale café. En un servidor real, `espiga123` cambia en cada respuesta: una clave fija no protege.

#### Comprueba que funciona

1. Pon en tu servidor la cabecera `Content-Security-Policy` de este tema y abre la página con los archivos del ejemplo 1. Debes ver: el título negro y, en la consola, `Applying inline style violates the following Content Security Policy directive 'style-src 'self' 'nonce-espiga123''.`
2. Agrega `ngCspNonce="espiga123"` al `<app-root>` de `src/index.html` (ejemplo 2) y recarga. Debes ver: el título café, la consola sin errores y, en Elementos, `<style nonce="">`.
3. Quita el atributo y agrega `{ provide: CSP_NONCE, useValue: 'espiga123' }` en `app.config.ts` (ejemplo 3). Debes ver: el título café otra vez.

**Si no ves eso:** el título sale café desde el paso 1 → la cabecera no está llegando; en F12 → Red, toca la petición de la página y busca `Content-Security-Policy` en los encabezados de respuesta. Sigue negro en el paso 2 → el nonce no coincide letra por letra con el de la cabecera (`espiga123`).

### Tema 6: Trusted Types · Avanzado · 20 min

#### Explicación

**Trusted Types** (tipos de confianza) es una protección del navegador: con ella activa, el navegador rechaza cualquier HTML que no haya pasado por una **política** con nombre. Angular trae sus políticas listas (`angular`, `angular#bundler`, `angular#unsafe-bypass`) y las usa solas.

En Angular 22.3 no hay una función tipo `provideTrustedTypes()`: se activa desde el servidor, con una cabecera CSP. En los ejemplos el servidor envía:

```text
Content-Security-Policy: require-trusted-types-for 'script'; trusted-types angular angular#bundler
```

`require-trusted-types-for 'script'` enciende la protección; `trusted-types …` dice qué políticas se permiten.

#### Ejemplos

```animacion
a31-trusted-types
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `Trusted Types` en la CSP | El navegador exige HTML marcado como confiable | — |
| Política `angular` | El sanitizador de Angular queda como única puerta | `innerHTML` directo lanza error |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Angular sigue funcionando**

El comentario con trampa del tema 2, con `[innerHTML]`, con la cabecera puesta.

`src/app/app.ts` (el comentario fijo del tema 1) y `src/app/app.html` (el `[innerHTML]` del tema 2) quedan así:

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // El comentario con trampa, para probarlo con Trusted Types
  comentario = signal('<b>¡Buen producto!</b><img src="x" onerror="alert(1)">');
}
```

`src/app/app.html`

```html
<!-- Con Trusted Types, solo pasa HTML que salió del sanitizador de Angular -->
<p [innerHTML]="comentario()"></p>
```

```resultado
<p><b>¡Buen producto!</b><img src="x"></p>
```

Mismo resultado que sin la cabecera, con el mismo aviso de limpieza en la consola: `[innerHTML]` pasa por la política `angular` y el navegador lo acepta.

**Ejemplo 2 · HTML escrito a mano**

Un botón que escribe HTML directamente en un `<div>`, sin pasar por Angular.

`src/app/app.ts`

```ts
import { Component, ElementRef, viewChild } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Acceso directo al div del DOM
  caja = viewChild.required<ElementRef<HTMLDivElement>>('caja');

  pintar() {
    // Error a propósito: innerHTML a mano se salta a Angular; Trusted Types lo bloquea
    this.caja().nativeElement.innerHTML = '<b>Pan de bono</b>';
  }
}
```

`src/app/app.html`

```html
<button (click)="pintar()">Pintar</button>
<!-- #caja: el nombre que usa viewChild -->
<div #caja></div>
```

```resultado
<button>Pintar</button>
<div></div>
```

```salida
Consola del navegador (F12), al tocar «Pintar»:
This document requires 'TrustedHTML' assignment. The action has been blocked.
ERROR TypeError: Failed to set the 'innerHTML' property on 'Element': This document requires 'TrustedHTML' assignment.
```

La caja queda vacía: el navegador rechazó un texto que no pasó por ninguna política.

**Ejemplo 3 · bypassSecurityTrust… también se bloquea**

`src/app/app.ts` y `src/app/app.html` quedan igual que en el ejemplo 1 del tema 4 (la oferta del día).

```resultado
<p></p>
```

```salida
Consola del navegador (F12):
Creating a TrustedTypePolicy named 'angular#unsafe-bypass' violates the following Content Security policy directive: "trusted-types angular angular#bundler". The action has been blocked.
ERROR TypeError: Failed to set the 'innerHTML' property on 'Element': This document requires 'TrustedHTML' assignment.
```

Los `bypass…` usan la política `angular#unsafe-bypass`. Al agregarla a la cabecera (`trusted-types angular angular#bundler angular#unsafe-bypass`), la oferta volvió a verse en la prueba, y con ella el peligro del tema 4.

#### Comprueba que funciona

1. Con la cabecera `require-trusted-types-for 'script'; trusted-types angular angular#bundler` puesta, abre el comentario con trampa del tema 2 (ejemplo 2). Debes ver: «¡Buen producto!» en negrita y la imagen rota, igual que sin la cabecera.
2. Guarda los archivos del ejemplo 2 y toca «Pintar». Debes ver: la caja vacía y, en la consola, `This document requires 'TrustedHTML' assignment. The action has been blocked.`
3. Usa los archivos del ejemplo 1 del tema 4. Debes ver: el párrafo vacío y `Creating a TrustedTypePolicy named 'angular#unsafe-bypass' violates the following Content Security policy directive`.

**Si no ves eso:** «Pintar» sí escribe «Pan de bono» → la cabecera no llega o le falta `require-trusted-types-for 'script'`; revísala en F12 → Red. La caja queda vacía pero no ves el mensaje → abre la consola antes de tocar «Pintar».

### Tema 7: CSRF/XSRF con HttpClient · Avanzado · 15 min

#### Explicación

**CSRF** o **XSRF** (cross-site request forgery, falsificación de petición) es cuando otra página, abierta en tu navegador, envía un pedido a tu tienda usando tu sesión. La defensa: el servidor guarda una cookie con una clave y exige que cada pedido la repita en una cabecera. Otra página no puede leer tu cookie, así que no la puede repetir.

HttpClient lo hace solo: lee la cookie `XSRF-TOKEN` y la copia en la cabecera `X-XSRF-TOKEN`. **withXsrfConfiguration** cambia esos nombres si tu servidor usa otros. En los ejemplos, el servidor de prueba creó la cookie `XSRF-TOKEN=abc123`.

#### Ejemplos

```animacion
a31-xsrf
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Cookie `XSRF-TOKEN` → cabecera `X-XSRF-TOKEN` | HttpClient la copia solo | Otra página podría usar tu sesión |
| Solo en escrituras al mismo origen | GET y otros dominios van sin cabecera | — |
| `withXsrfConfiguration` | Cambia los nombres si tu servidor usa otros | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Enviar un pedido**

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withFetch, withXsrfConfiguration } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(
      withFetch(),
      // Nombres de la cookie y de la cabecera que espera el servidor
      withXsrfConfiguration({ cookieName: 'XSRF-TOKEN', headerName: 'X-XSRF-TOKEN' }),
    ),
  ],
};
```

`src/app/app.ts`

```ts
import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  private http = inject(HttpClient);
  estado = signal('Sin enviar');

  enviar() {
    // POST al mismo origen: HttpClient copia la cookie XSRF-TOKEN en X-XSRF-TOKEN
    this.http.post('/api/pedidos', { producto: 'Pan de bono' })
      .subscribe(() => this.estado.set('Pedido enviado'));
  }
}
```

`src/app/app.html`

```html
<!-- Al tocarlo sale el POST con la cabecera -->
<button (click)="enviar()">Enviar pedido</button>
<p>{{ estado() }}</p>
```

Con la cookie `XSRF-TOKEN=abc123` creada y un servidor que responde `/api/pedidos`, después de tocar «Enviar pedido»:

```resultado
<button>Enviar pedido</button>
<p>Pedido enviado</p>
```

Es la página después de tocar el botón. En F12, pestaña Red, la petición `pedidos` lleva en sus encabezados `X-XSRF-TOKEN: abc123`, y el servidor de prueba la recibió.

**Ejemplo 2 · Cuándo va la cabecera**

Tres botones: leer, enviar a tu servidor y enviar a otro dominio.

`src/app/app.config.ts` queda igual que en el ejemplo 1.

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  private http = inject(HttpClient);

  leer() {
    this.http.get('/api/pedidos').subscribe();
  }

  enviar() {
    this.http.post('/api/pedidos', { producto: 'Pan de bono' }).subscribe();
  }

  enviarAOtroSitio() {
    this.http.post('https://api.ejemplo.co/pedidos', { producto: 'Pan de bono' }).subscribe();
  }
}
```

`src/app/app.html`

```html
<!-- GET: lectura, no lleva la cabecera -->
<button (click)="leer()">Leer pedidos (GET)</button>
<button (click)="enviar()">Enviar pedido (POST)</button>
<!-- Otro dominio: tampoco la lleva, para no regalar la clave -->
<button (click)="enviarAOtroSitio()">Enviar a otro sitio (POST)</button>
```

```resultado
<button>Leer pedidos (GET)</button>
<button>Enviar pedido (POST)</button>
<button>Enviar a otro sitio (POST)</button>
```

En la pestaña Red, solo el POST a `/api/pedidos` llevó `X-XSRF-TOKEN: abc123`. El GET no la lleva (leer no cambia nada) y el POST a `https://api.ejemplo.co` tampoco, para no regalar tu clave a otro dominio.

**Ejemplo 3 · Pedir dos cosas que se contradicen**

`src/app/app.ts` y `src/app/app.html` no cambian: son los del ejemplo 1.

`src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withFetch, withNoXsrfProtection, withXsrfConfiguration } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(
      withFetch(),
      withXsrfConfiguration({ cookieName: 'XSRF-TOKEN', headerName: 'X-XSRF-TOKEN' }),
      // Error a propósito: pedir protección y quitarla a la vez es una contradicción
      withNoXsrfProtection(),
    ),
  ],
};
```

```salida
Consola del navegador (F12):
Configuration error: found both withXsrfConfiguration() and withNoXsrfProtection() in the same call to provideHttpClient(), which is a contradiction.
```

`withNoXsrfProtection()` apaga la protección; no se puede poner junto con `withXsrfConfiguration`. La página queda en blanco.

#### Comprueba que funciona

1. Guarda `app.config.ts`, `app.ts` y `app.html` del ejemplo 1, crea la cookie `XSRF-TOKEN=abc123` (en el servidor de prueba, o en la consola con `document.cookie = 'XSRF-TOKEN=abc123'`) y toca «Enviar pedido». Debes ver: en F12 → Red, la petición `pedidos` con el encabezado `X-XSRF-TOKEN: abc123`.
2. Guarda los del ejemplo 2 y toca los tres botones. Debes ver: solo «Enviar pedido (POST)» lleva `X-XSRF-TOKEN: abc123`; el GET y el POST a `https://api.ejemplo.co` no lo llevan.
3. Guarda el `app.config.ts` del ejemplo 3. Debes ver: la página en blanco y, en la consola, `Configuration error: found both withXsrfConfiguration() and withNoXsrfProtection() in the same call to provideHttpClient(), which is a contradiction.`

**Si no ves eso:** ninguna petición lleva la cabecera → la cookie no existe para esa dirección; revisa en F12 → Application → Cookies que esté `XSRF-TOKEN`. La página no dice «Pedido enviado» → tu servidor no tiene `/api/pedidos`; la cabecera se ve igual en Red, aunque la respuesta sea un error.

### Tema 8: El error más común · Intermedio · 10 min

#### Explicación

Poner un `<iframe [src]="…">` con una dirección guardada en un signal. El `src` de un `<iframe>` (o de un `<script>`) es una **URL de recurso**: carga una página o un código entero dentro de la tuya. Angular no la puede limpiar, así que la rechaza con el error **NG0904**.

En los dos ejemplos, `public/mapa.html` es una página pequeña con la dirección de la panadería.

#### Ejemplos

```animacion
a31-ng0904
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `<iframe [src]>` con un texto | URL de recurso: Angular no la deja pasar | `NG0904: unsafe value used in a resource URL context` |
| `bypassSecurityTrustResourceUrl` con URL propia | La única salida, y solo con valores tuyos | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Provocar el error**

`public/mapa.html`

```html
<!doctype html>
<html lang="es">
<body>
  <!-- Página pequeña que el iframe va a mostrar -->
  <p>Panadería La Espiga · Carrera 7 # 45-10, Bogotá</p>
</body>
</html>
```

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Un texto normal usado como dirección de iframe
  mapa = signal('/mapa.html');
}
```

`src/app/app.html`

```html
<h1>Dónde estamos</h1>
<!-- Error a propósito: un iframe carga código, y Angular no acepta un texto cualquiera (NG0904) -->
<iframe [src]="mapa()" title="Mapa de la panadería"></iframe>
```

```resultado
<h1>Dónde estamos</h1>
```

```salida
Consola del navegador (F12):
ERROR RuntimeError: NG0904: unsafe value used in a resource URL context (see https://angular.dev/best-practices/security#preventing-cross-site-scripting-xss). Find more at https://v22.angular.dev/errors/NG0904
```

Debajo del título queda el recuadro del `<iframe>`, vacío: se creó sin `src`, porque Angular se negó a poner la dirección.

**Ejemplo 2 · Una dirección fija y confiable**

`public/mapa.html` queda igual que en el ejemplo 1.

`src/app/app.ts`

```ts
import { Component, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  private sanitizer = inject(DomSanitizer);
  // Dirección propia y fija, marcada como confiable para un iframe
  mapa = this.sanitizer.bypassSecurityTrustResourceUrl('/mapa.html');
}
```

`src/app/app.html`

```html
<h1>Dónde estamos</h1>
<!-- Sin paréntesis: ya no es un signal sino el valor confiable -->
<iframe [src]="mapa" title="Mapa de la panadería"></iframe>
```

```resultado
<h1>Dónde estamos</h1>
<p>Panadería La Espiga · Carrera 7 # 45-10, Bogotá</p>
```

El párrafo es lo que se ve dentro del recuadro del `<iframe>`: cargó `mapa.html`. `[src]="mapa"` va sin paréntesis porque ya no es un signal. Nunca armes esa dirección con algo que escribió un usuario.

#### Comprueba que funciona

1. Guarda `public/mapa.html`, `app.ts` y `app.html` del ejemplo 1. Debes ver: «Dónde estamos», el recuadro vacío y, en la consola, `ERROR RuntimeError: NG0904: unsafe value used in a resource URL context`.
2. Guarda el `app.ts` y el `app.html` del ejemplo 2. Debes ver: dentro del recuadro, «Panadería La Espiga · Carrera 7 # 45-10, Bogotá», y la consola sin `NG0904`.

**Si no ves eso:** el recuadro dice que no encuentra la página → `mapa.html` no está en la carpeta `public` (al lado de `src`). El build marca un error en `mapa()` → el `app.html` del ejemplo 2 va sin paréntesis, `[src]="mapa"`, porque ya no es un signal.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng31-xss
pregunta: ¿Cómo se llama el ataque en que alguien inyecta código donde se esperaba texto y se ejecuta en el navegador de otra persona?
texto: XSS
pista: Cross-site scripting.
paso: El atacante escribe código en un campo de texto (un comentario, un nombre).
paso: Si se ejecuta en el navegador de otra víctima, es XSS.
```

```practica
id: ng31-interpolacion
pregunta: ¿Qué hace la interpolación {{ }} con los signos < y > de un dato?
opciones:
- Los ejecuta como HTML
- [x] Los convierte en texto, así las etiquetas se ven escritas y no se ejecutan
- Los borra
- Da error de compilación
pista: Por eso {{ }} es seguro por defecto contra XSS.
paso: Angular trata el dato como no confiable.
paso: {{ }} escapa < y >, mostrándolos como texto, nunca como etiquetas vivas.
```

```practica
id: ng31-innerhtml
pregunta: Al mostrar HTML con [innerHTML], ¿qué hace Angular antes de ponerlo?
opciones:
- Lo ejecuta tal cual
- [x] Lo pasa por el sanitizador, que quita <script> y atributos on...
- Lo convierte en texto plano
- Nada, confía en el dato
pista: El sanitizador limpia lo peligroso.
paso: [innerHTML] sí interpreta HTML, a diferencia de {{ }}.
paso: Antes lo sanea: elimina <script> y los on... que ejecutarían código.
```
