# Módulo 33: Angular Native (opcional)

**Objetivo:** conocer Angular Native, un proyecto que dibuja componentes Angular como vistas nativas de iOS y Android, crear una aplicación con su plantilla, cambiarla y probarla sin teléfono, y saber qué cambia respecto a Angular en el navegador.

**Vienes de:** [Módulo 32: Monorepos y microfrontends](/curso/angular/32).

**Sigues con:** [Módulo 34: Animaciones en Angular](/curso/angular/34).

Cada ejemplo trae el código completo de cada archivo: cópialo en el proyecto creado con la plantilla (carpeta `src/app`), guarda y corre el mismo comando: tu terminal debe verse igual.

## Aprende construyendo

### Tema 1: Qué es Angular Native · Avanzado · 15 min

#### Explicación

En el navegador, Angular dibuja HTML. **Angular Native** dibuja **vistas nativas**: las piezas propias de iOS y Android, las mismas que usa una aplicación hecha con las herramientas del teléfono. Escribes componentes, signals y rutas como en este curso; lo que cambia son las etiquetas.

Está en **alfa** (versiones 0.x): sus autores avisan que su forma de uso puede cambiar entre versiones. Es un proyecto de la comunidad, no del equipo de Angular. Por eso este capítulo es opcional.

#### Ejemplos

```animacion
a33-que-es
```

![Captura real de la terminal: salida de `npm ls` ejecutado en el laboratorio](./figures/m33-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Angular Native (ng-native.com) | Angular que dibuja vistas nativas de iOS/Android vía React Native | — |
| No es web empacada | `<view>`, `<text>`, `<pressable>` en vez de `<div>` | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Tres formas de llevar Angular al teléfono**

De la más parecida al navegador a la más nativa.

1. **Una página web dentro de una aplicación** (Capacitor o Ionic): un navegador escondido muestra tu Angular de siempre, con el mismo HTML.
2. **Vistas nativas con Angular Native:** no hay navegador ni HTML; cada etiqueta se vuelve una pieza nativa, sobre el motor de dibujo de React Native.
3. **La diferencia que se nota:** con vistas nativas, las listas, los botones y el desplazamiento se comportan como en las demás aplicaciones del teléfono.

**Ejemplo 2 · Lo que instala la plantilla 0.33.0**

Las versiones que quedaron instaladas en el proyecto de prueba.

```salida
$ npm ls @ng-native/components @angular/core expo react-native typescript --depth=0
mi-app@1.0.0 ~/mi-app
+-- @angular/core@22.3.2
+-- @ng-native/components@0.33.0
+-- expo@58.1.1
+-- react-native@0.88.1
`-- typescript@6.0.3
```

Angular 22.3 es el mismo del curso. **Expo** es la herramienta que crea, arranca y empaqueta la aplicación del teléfono; **React Native** pone el motor que dibuja las vistas nativas.

#### Comprueba que funciona

1. Con el proyecto `mi-app` del tema 2 ya creado, entra con `cd mi-app` y ejecuta `npm ls @ng-native/components @angular/core expo react-native typescript --depth=0`. Debes ver: `@angular/core@22.3.2` y `@ng-native/components@0.33.0`, más las líneas de `expo` y `react-native`.
2. Ejecuta `npm run web`. Debes ver: `This app targets iOS and Android: use npm start, npm run ios or npm run android.`: no hay navegador ni HTML, solo vistas nativas.

**Si no ves eso:** sale `(empty)` → estás fuera de la carpeta `mi-app`; entra con `cd mi-app`. Las versiones son otras → la plantilla cambió desde que se escribió el capítulo (está en alfa); los ejemplos pueden necesitar ajustes, así que anota las versiones que tienes.

### Tema 2: Crear el proyecto con @ng-native/template · Avanzado · 20 min

#### Explicación

La **plantilla** `@ng-native/template` es el punto de partida oficial: `create-expo-app` la copia, instala todo y deja un proyecto con un componente `App` que cuenta toques. `npm start` arranca **Metro**, el servidor de desarrollo de React Native, que muestra un código QR para abrir la aplicación en el teléfono con **Expo Go**.

Sin teléfono también se trabaja: `npm test` corre las pruebas en Node y `npm run typecheck` revisa los tipos y los templates.

#### Ejemplos

```animacion
a33-crear
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `create-expo-app --template @ng-native/template` | Proyecto listo con Expo + Angular | — |
| `npm start` + Expo Go | Ver la app en el teléfono (misma red Wi-Fi) | — |
| `npm test` y `npm run typecheck` | Comprobar sin teléfono | — |
| `npm run web` | No existe aquí: la plantilla es solo iOS/Android | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Crear el proyecto**

Un proyecto nuevo llamado `mi-app`, con la plantilla de Angular Native.

```salida
$ npx create-expo-app@latest mi-app --template @ng-native/template
Creating mi-app using the @ng-native/template template.
✔ Downloaded and extracted project files.
> npm install
added 596 packages, and audited 597 packages in 2m
✅ Your project is ready!
```

Ocupó 826 MB en `node_modules`. Para verlo en tu teléfono: `cd mi-app`, `npm start` y escanea el código QR con Expo Go (teléfono y computador en la misma red Wi-Fi); eso **se comprueba en el teléfono o el simulador**.

**Ejemplo 2 · Comprobar que todo funciona, sin teléfono**

La prueba y la revisión de tipos que trae la plantilla, sin cambiar nada.

```salida
$ npm test
> vitest run --project node
 Test Files  1 passed (1)
      Tests  1 passed (1)
$ npm run typecheck
> node metro.config.js && ngc -p tsconfig.json --noEmit
```

`typecheck` no imprime nada cuando todo está bien. Ojo: `create-expo-app` sugiere `npm run web`, pero esta plantilla es solo para iOS y Android, y ese comando responde `This app targets iOS and Android: use npm start, npm run ios or npm run android.`

**Ejemplo 3 · Ver lo que recibe el teléfono**

Una prueba que no revisa nada: solo imprime el árbol de vistas nativas que dibuja `App`.

`src/app/ver.test.ts`

```ts
import { render, screen } from '@ng-native/testing';
import { test } from 'vitest';
import { App } from './app.ts';

test('ver lo que recibe el teléfono', async () => {
  await render(App);
  // debug imprime el árbol nativo que recibiría el teléfono
  screen.debug();
});
```

```salida
$ npx vitest run --project node --silent=false src/app/ver.test.ts
stdout | src/app/ver.test.ts > ver lo que recibe el teléfono
View
  RNCSafeAreaProvider
    RNCSafeAreaView
      View
        Paragraph
          RawText "Angular, natively"
        Paragraph
          RawText "Real native views. React is never in the render path."
        View accessibilityRole="button"
          Paragraph
            RawText "Tapped 0 times"
 Test Files  1 passed (1)
```

`screen.debug()` muestra las vistas nativas que recibiría el teléfono: `View` es una caja y `Paragraph` un texto. En el resto del capítulo, esta salida es el «resultado» de cada ejemplo.

#### Comprueba que funciona

1. Ejecuta `npx create-expo-app@latest mi-app --template @ng-native/template`. Debes ver: `Creating mi-app using the @ng-native/template template.` y, al final, `✅ Your project is ready!`
2. Entra con `cd mi-app` y ejecuta `npm test` y `npm run typecheck`. Debes ver: `Tests  1 passed (1)` y, del `typecheck`, solo la línea `> node metro.config.js && ngc -p tsconfig.json --noEmit`, sin errores.
3. Guarda `src/app/ver.test.ts` y ejecuta `npx vitest run --project node --silent=false src/app/ver.test.ts`. Debes ver: el árbol con `RawText "Angular, natively"` y `RawText "Tapped 0 times"`.

**Si no ves eso:** la instalación se detiene por espacio → necesita cerca de 826 MB libres para `node_modules`. `npm test` dice que no encuentra `vitest` → la instalación no terminó; corre `npm install` dentro de `mi-app`. Corriste `npm run web` → esta plantilla no tiene versión web; usa `npm test`.

### Tema 3: Componentes nativos: view, text y pressable · Avanzado · 20 min

#### Explicación

Cada etiqueta nativa es un **componente** de Angular que se importa de `@ng-native/components` y se pone en `imports`. Las más usadas: `<view>` (una caja, como un `div`), `<text>` (todo texto va dentro de uno), `<pressable>` (algo que se toca), `<text-input>` (un campo), `<image>` y `<scroll-view>`. Se escriben en minúscula.

#### Ejemplos

```animacion
a33-componentes
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `<view>` | La caja (el `div` nativo) | — |
| `<text>` | Todo texto va dentro de `<text>` | Texto suelto no se dibuja |
| `<pressable>` | Lo que se puede tocar | — |
| Pruebas en Node (`@ng-native/testing`) | Comprueban la app sin simulador | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · La panadería en el teléfono**

El componente de la plantilla, reducido a un título y un botón que cuenta pedidos.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { Pressable, Text, View } from '@ng-native/components';

@Component({
  selector: 'app-root',
  // Componentes nativos: se importan como cualquier componente de Angular
  imports: [Pressable, Text, View],
  // view es la caja, text el texto y pressable lo que se toca; (press) es el clic del teléfono
  template: `
    <view class="body">
      <text class="title">Panadería La Espiga</text>
      <pressable accessibilityRole="button" class="button" (press)="count.set(count() + 1)">
        <text class="label">Pedidos: {{ count() }}</text>
      </pressable>
    </view>
  `,
  // CSS que Angular Native traduce a estilos nativos
  styles: `
    :host { flex: 1; }
    .body { flex: 1; justify-content: center; gap: 12px; padding: 24px; }
    .title { font-size: 28px; font-weight: 700; }
    .button { align-items: center; padding: 14px; border-radius: 10px; background-color: #3b6ef5; }
    .label { color: #ffffff; font-size: 16px; font-weight: 600; }
  `,
})
export class App {
  protected readonly count = signal(0);
}
```

```salida
$ npx vitest run --project node --silent=false src/app/ver.test.ts
View
  View
    Paragraph
      RawText "Panadería La Espiga"
    View accessibilityRole="button"
      Paragraph
        RawText "Pedidos: 0"
 Test Files  1 passed (1)
```

`<view>` llegó como `View` y cada `<text>` como `Paragraph`. `count = signal(0)` y `{{ count() }}` son los del capítulo 10: el mismo Angular de siempre. Quitamos `<safe-area-view>`, que en el teléfono aleja el contenido de la muesca; eso se comprueba en el simulador.

**Ejemplo 2 · Tocar el botón tres veces**

El mismo `app.ts`, con una prueba que toca tres veces y después imprime el árbol.

`src/app/tres.test.ts`

```ts
import { render, screen, userEvent } from '@ng-native/testing';
import { test } from 'vitest';
import { App } from './app.ts';

test('tres toques', async () => {
  await render(App);
  // userEvent imita a una persona tocando la pantalla
  const usuario = userEvent.setup();
  await usuario.press(screen.getByRole('button'));
  await usuario.press(screen.getByRole('button'));
  await usuario.press(screen.getByRole('button'));
  // El árbol después de los tres toques: debe decir Pedidos: 3
  screen.debug();
});
```

```salida
$ npx vitest run --project node --silent=false src/app/tres.test.ts
View
  View
    Paragraph
      RawText "Panadería La Espiga"
    View accessibilityRole="button"
      Paragraph
        RawText "Pedidos: 3"
 Test Files  1 passed (1)
```

`src/app/app.ts` queda igual que en el ejemplo 1. Cada `press` dispara `(press)` y el signal sube: «Pedidos: 3».

#### Comprueba que funciona

1. Guarda el `app.ts` del ejemplo 1 y ejecuta la prueba `ver.test.ts` del tema 2. Debes ver: `RawText "Panadería La Espiga"` y, dentro de `View accessibilityRole="button"`, `RawText "Pedidos: 0"`.
2. Guarda `src/app/tres.test.ts` y ejecuta `npx vitest run --project node --silent=false src/app/tres.test.ts`. Debes ver: `RawText "Pedidos: 3"` y `Test Files  1 passed (1)`.

**Si no ves eso:** el árbol no cambia → `app.ts` no se guardó, o estás corriendo la prueba en otra carpeta. Sale «Pedidos: 0» en el paso 2 → falta `(press)="count.set(count() + 1)"` en el `<pressable>`, o escribiste `(click)` (es el error del tema 8).

### Tema 4: Eventos nativos: (press) y (changeText) · Avanzado · 15 min

#### Explicación

En el teléfono no hay mouse: los **eventos** son los del teléfono. `(press)` en un `<pressable>` reemplaza a `(click)`. En un `<text-input>`, `[(value)]` une el campo a un signal en las dos direcciones, y `(changeText)` avisa cada vez que cambia el texto, en lugar de `(input)`.

#### Ejemplos

```animacion
a33-eventos
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `(press)` | El clic nativo | `(click)` no existe |
| `(changeText)` | Lo escrito llega como texto directo | `$event.target.value` no existe |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un campo de texto con [(value)]**

Un campo para el nombre y un saludo que lo repite.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { Text, TextInput, View } from '@ng-native/components';

@Component({
  selector: 'app-root',
  imports: [Text, TextInput, View],
  // [(value)] une el campo con el signal en las dos direcciones
  template: `
    <view class="body">
      <text-input placeholder="Tu nombre" [(value)]="nombre" />
      <text>Hola, {{ nombre() }}</text>
    </view>
  `,
  styles: `
    :host { flex: 1; }
    .body { flex: 1; justify-content: center; gap: 12px; padding: 24px; }
  `,
})
export class App {
  // Lo escrito en el text-input queda aquí
  protected readonly nombre = signal('');
}
```

`src/app/escribir.test.ts`

```ts
import { render, screen, userEvent } from '@ng-native/testing';
import { test } from 'vitest';
import { App } from './app.ts';

test('escribir Ana', async () => {
  await render(App);
  // type escribe letra por letra, como en el teclado del teléfono
  await userEvent.setup().type(screen.getByPlaceholderText('Tu nombre'), 'Ana');
  screen.debug();
});
```

```salida
$ npx vitest run --project node --silent=false src/app/escribir.test.ts
View
  View
    TextInput placeholder="Tu nombre" value="Ana"
    Paragraph
      RawText "Hola, Ana"
 Test Files  1 passed (1)
```

La prueba escribe «Ana» como una persona; `[(value)]` lleva el texto al signal `nombre` y el saludo cambia solo.

**Ejemplo 2 · Contar los cambios con (changeText)**

El mismo campo, ahora con un contador de cambios.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { Text, TextInput, View } from '@ng-native/components';

@Component({
  selector: 'app-root',
  imports: [Text, TextInput, View],
  // (changeText) avisa cada cambio con el texto directo, sin $event.target
  template: `
    <view class="body">
      <text-input placeholder="Tu nombre" [(value)]="nombre" (changeText)="cambios.set(cambios() + 1)" />
      <text>Hola, {{ nombre() }}</text>
      <text>Cambios: {{ cambios() }}</text>
    </view>
  `,
  styles: `
    :host { flex: 1; }
    .body { flex: 1; justify-content: center; gap: 12px; padding: 24px; }
  `,
})
export class App {
  protected readonly nombre = signal('');
  protected readonly cambios = signal(0);
}
```

```salida
$ npx vitest run --project node --silent=false src/app/escribir.test.ts
View
  View
    TextInput placeholder="Tu nombre" value="Ana"
    Paragraph
      RawText "Hola, Ana"
    Paragraph
      RawText "Cambios: 3"
 Test Files  1 passed (1)
```

`src/app/escribir.test.ts` queda igual que en el ejemplo 1. «Ana» son tres letras: `(changeText)` se disparó una vez por cada una.

#### Comprueba que funciona

1. Guarda `app.ts` y `escribir.test.ts` del ejemplo 1 y ejecuta `npx vitest run --project node --silent=false src/app/escribir.test.ts`. Debes ver: `TextInput placeholder="Tu nombre" value="Ana"` y `RawText "Hola, Ana"`.
2. Guarda el `app.ts` del ejemplo 2 y repite. Debes ver: además, `RawText "Cambios: 3"`.

**Si no ves eso:** la prueba falla porque no encuentra el placeholder → en el `<text-input>` debe decir exactamente `placeholder="Tu nombre"`. Sale «Hola, » sin nombre → el signal no se llama igual en `[(value)]="nombre"` y en `{{ nombre() }}`; deben ser el mismo.

### Tema 5: Estilos con CSS · Avanzado · 15 min

#### Explicación

El `styles` de un componente es **CSS de verdad**, que se compila al construir y se convierte en estilos nativos. Entiende clases, `:host`, `@media`, variables y transiciones. La gran diferencia: todo es **flex en columna** por defecto, como en React Native, y no existen `float` ni `::before`.

#### Ejemplos

```animacion
a33-estilos
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `styles` con CSS | Subconjunto de CSS sobre flexbox nativo | — |
| `:host { flex: 1 }` | El componente ocupa la pantalla | La app queda en una franja |
| Colores en pruebas | Llegan como `rgb(…)` | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · El botón café de la panadería**

El `app.ts` del tema 3 con un solo cambio: `#3b6ef5` (azul) pasa a `#8a4b08` (café). Una prueba lee el estilo que recibió el botón.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { Pressable, Text, View } from '@ng-native/components';

@Component({
  selector: 'app-root',
  imports: [Pressable, Text, View],
  template: `
    <view class="body">
      <text class="title">Panadería La Espiga</text>
      <pressable accessibilityRole="button" class="button" (press)="count.set(count() + 1)">
        <text class="label">Pedidos: {{ count() }}</text>
      </pressable>
    </view>
  `,
  // Los mismos estilos de siempre; aquí se revisa cómo llegan al botón
  styles: `
    :host { flex: 1; }
    .body { flex: 1; justify-content: center; gap: 12px; padding: 24px; }
    .title { font-size: 28px; font-weight: 700; }
    .button { align-items: center; padding: 14px; border-radius: 10px; background-color: #8a4b08; }
    .label { color: #ffffff; font-size: 16px; font-weight: 600; }
  `,
})
export class App {
  protected readonly count = signal(0);
}
```

`src/app/color.test.ts`

```ts
import { render, screen } from '@ng-native/testing';
import { expect, test } from 'vitest';
import { App } from './app.ts';

test('el botón es café', async () => {
  await render(App);
  const boton = screen.getByRole('button');
  // props muestra los estilos ya traducidos al formato nativo
  console.log(boton.props);
  // Los colores llegan como rgb(…)
  expect(boton.props['backgroundColor']).toBe('rgb(138, 75, 8)');
});
```

```salida
$ npx vitest run --project node --silent=false src/app/color.test.ts
{
  alignItems: 'center',
  paddingTop: 14,
  paddingRight: 14,
  paddingBottom: 14,
  paddingLeft: 14,
  borderTopLeftRadius: 10,
  borderTopRightRadius: 10,
  borderBottomLeftRadius: 10,
  borderBottomRightRadius: 10,
  backgroundColor: 'rgb(138, 75, 8)',
  accessible: true,
  accessibilityRole: 'button',
  focusable: true,
  collapsable: false,
  onLayout: true,
  onPointerEnter: true,
  onPointerLeave: true
}
 Test Files  1 passed (1)
      Tests  1 passed (1)
```

Así se ve la traducción: `padding: 14px` llegó como cuatro paddings y `#8a4b08` como `rgb(138, 75, 8)`. Cómo luce el café en la pantalla se comprueba en el simulador.

**Ejemplo 2 · Modo oscuro**

El `app.ts` del ejemplo 1 con una regla `@media (prefers-color-scheme: dark)`, como la que trae la plantilla.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { Pressable, Text, View } from '@ng-native/components';

@Component({
  selector: 'app-root',
  imports: [Pressable, Text, View],
  // El botón con su color de fondo de la panadería
  template: `
    <view class="body">
      <text class="title">Panadería La Espiga</text>
      <pressable accessibilityRole="button" class="button" (press)="count.set(count() + 1)">
        <text class="label">Pedidos: {{ count() }}</text>
      </pressable>
    </view>
  `,
  styles: `
    :host { flex: 1; }
    .body { flex: 1; justify-content: center; gap: 12px; padding: 24px; }
    .title { font-size: 28px; font-weight: 700; }
    .button { align-items: center; padding: 14px; border-radius: 10px; background-color: #8a4b08; }
    .label { color: #ffffff; font-size: 16px; font-weight: 600; }
    @media (prefers-color-scheme: dark) {
      .body { background-color: #101014; }
      .title { color: #ffffff; }
    }
  `,
})
export class App {
  protected readonly count = signal(0);
}
```

```salida
$ npx vitest run --project node src/app/color.test.ts
 Test Files  1 passed (1)
      Tests  1 passed (1)
$ npm run typecheck
> node metro.config.js && ngc -p tsconfig.json --noEmit
```

`src/app/color.test.ts` queda igual que en el ejemplo 1: compila y el botón sigue café. El cambio de colores al activar el modo oscuro del teléfono **se comprueba en el simulador**: la prueba en Node no tiene ese interruptor.

#### Comprueba que funciona

1. Guarda el `app.ts` y el `color.test.ts` del ejemplo 1 y ejecuta `npx vitest run --project node --silent=false src/app/color.test.ts`. Debes ver: `backgroundColor: 'rgb(138, 75, 8)'`, `paddingTop: 14` y `Tests  1 passed (1)`.
2. Guarda el `app.ts` del ejemplo 2 y ejecuta la misma prueba y `npm run typecheck`. Debes ver: `Tests  1 passed (1)` y el `typecheck` sin errores.

**Si no ves eso:** la prueba falla con otro color → todavía tienes `#3b6ef5` (azul) en `.button`; cambia ese valor por `#8a4b08`. El cambio de colores del modo oscuro no se ve en la prueba → es normal: eso solo se comprueba en el simulador.

### Tema 6: Accesibilidad: accessibilityRole y accessibilityLabel · Avanzado · 10 min

#### Explicación

En el teléfono, la accesibilidad (capítulo 30) se da con **propiedades**: `accessibilityRole` dice qué es un elemento («button») y `accessibilityLabel` le da nombre. Un botón que solo muestra «+» necesita nombre: sin él, el lector de pantalla no sabe qué hace. Las pruebas lo buscan igual que el lector: `getByRole('button', { name: … })`.

#### Ejemplos

```animacion
a33-accesibilidad
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `accessibilityRole="button"` | El lector del teléfono dice «botón» | — |
| `accessibilityLabel` | Nombre que se oye, distinto del texto | Las pruebas por nombre no lo encuentran |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Un botón «+» sin nombre**

Un contador de panes de bono con un botón que solo dice «+», y una prueba que lo busca por su nombre.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { Pressable, Text, View } from '@ng-native/components';

@Component({
  selector: 'app-root',
  imports: [Pressable, Text, View],
  // Error a propósito: un botón que solo dice «+» no le dice nada al lector de pantalla
  template: `
    <view class="body">
      <text>Panes de bono: {{ panes() }}</text>
      <pressable accessibilityRole="button" (press)="panes.set(panes() + 1)">
        <text>+</text>
      </pressable>
    </view>
  `,
  styles: `
    :host { flex: 1; }
    .body { flex: 1; justify-content: center; gap: 12px; padding: 24px; }
  `,
})
export class App {
  protected readonly panes = signal(0);
}
```

`src/app/nombre.test.ts`

```ts
import { render, screen, userEvent } from '@ng-native/testing';
import { expect, test } from 'vitest';
import { App } from './app.ts';

test('el botón se llama «Agregar pan de bono»', async () => {
  await render(App);
  // Busca el botón por el nombre que oiría el lector
  await userEvent.setup().press(screen.getByRole('button', { name: 'Agregar pan de bono' }));
  expect(screen.getByText('Panes de bono: 1')).toBeTruthy();
  screen.debug();
});
```

```salida
$ npx vitest run --project node --silent=false src/app/nombre.test.ts
 FAIL  |node| src/app/nombre.test.ts > el botón se llama «Agregar pan de bono»
Error: Unable to find a node with role "button" and name "Agregar pan de bono".
View
  View
    Paragraph
      RawText "Panes de bono: 0"
    View accessibilityRole="button"
      Paragraph
        RawText "+"
 Test Files  1 failed (1)
      Tests  1 failed (1)
```

El botón existe, pero su único nombre posible es «+». Para la prueba, y para quien usa el lector de pantalla, no hay un botón «Agregar pan de bono».

**Ejemplo 2 · Darle nombre con accessibilityLabel**

El mismo componente con un solo cambio en el `<pressable>`.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { Pressable, Text, View } from '@ng-native/components';

@Component({
  selector: 'app-root',
  imports: [Pressable, Text, View],
  // accessibilityLabel le da el nombre que se oye, distinto del «+» que se ve
  template: `
    <view class="body">
      <text>Panes de bono: {{ panes() }}</text>
      <pressable accessibilityRole="button" accessibilityLabel="Agregar pan de bono" (press)="panes.set(panes() + 1)">
        <text>+</text>
      </pressable>
    </view>
  `,
  styles: `
    :host { flex: 1; }
    .body { flex: 1; justify-content: center; gap: 12px; padding: 24px; }
  `,
})
export class App {
  protected readonly panes = signal(0);
}
```

```salida
$ npx vitest run --project node --silent=false src/app/nombre.test.ts
View
  View
    Paragraph
      RawText "Panes de bono: 1"
    View accessibilityRole="button" accessibilityLabel="Agregar pan de bono"
      Paragraph
        RawText "+"
 Test Files  1 passed (1)
      Tests  1 passed (1)
```

`src/app/nombre.test.ts` queda igual que en el ejemplo 1. Ahora la prueba encuentra el botón, lo toca y el contador llega a 1. Lo que anuncia el lector del teléfono se comprueba en el simulador.

#### Comprueba que funciona

1. Guarda `app.ts` y `nombre.test.ts` del ejemplo 1 y ejecuta `npx vitest run --project node --silent=false src/app/nombre.test.ts`. Debes ver: `Error: Unable to find a node with role "button" and name "Agregar pan de bono".` y `Tests  1 failed (1)`.
2. Agrega `accessibilityLabel="Agregar pan de bono"` al `<pressable>` (ejemplo 2) y repite. Debes ver: `View accessibilityRole="button" accessibilityLabel="Agregar pan de bono"`, `RawText "Panes de bono: 1"` y `Tests  1 passed (1)`.

**Si no ves eso:** sigue fallando en el paso 2 → el texto de `accessibilityLabel` no coincide letra por letra con el `name` de la prueba (mayúsculas y espacios incluidos). Lo que dice el lector del teléfono no se puede ver aquí: se comprueba en el simulador.

### Tema 7: Pruebas con @ng-native/testing · Avanzado · 15 min

#### Explicación

La plantilla trae una prueba en `src/app/app.test.ts` hecha con **@ng-native/testing**: se escribe como Testing Library (capítulo 22) y corre con Vitest en Node, contra una capa nativa simulada, sin teléfono. `npm test` corre solo esas pruebas. Para correr pruebas dentro de un simulador real existen `npx vitest --project ios` y `--project android`, que necesitan Xcode o el SDK de Android.

#### Ejemplos

```animacion
a33-pruebas
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `@ng-native/testing` | render, screen y userEvent como Testing Library | — |
| Corre en Node contra una capa simulada | Sin teléfono ni simulador | — |
| `--project ios` / `--project android` | Pruebas en simulador real (Xcode/SDK) | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · La prueba vieja falla con la panadería**

Antes de correr, limpia: borra `src/app/ver.test.ts`, borra `src/app/tres.test.ts`, borra `src/app/escribir.test.ts`, borra `src/app/color.test.ts` y borra `src/app/nombre.test.ts` (eran de los temas anteriores y ya no compilan con esta app), y vuelve al `app.ts` del tema 3:

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { Pressable, Text, View } from '@ng-native/components';

@Component({
  selector: 'app-root',
  imports: [Pressable, Text, View],
  // La panadería del tema 3, la que la prueba vieja no conoce
  template: `
    <view class="body">
      <text class="title">Panadería La Espiga</text>
      <pressable accessibilityRole="button" class="button" (press)="count.set(count() + 1)">
        <text class="label">Pedidos: {{ count() }}</text>
      </pressable>
    </view>
  `,
  styles: `
    :host { flex: 1; }
    .body { flex: 1; justify-content: center; gap: 12px; padding: 24px; }
    .title { font-size: 28px; font-weight: 700; }
    .button { align-items: center; padding: 14px; border-radius: 10px; background-color: #3b6ef5; }
    .label { color: #ffffff; font-size: 16px; font-weight: 600; }
  `,
})
export class App {
  protected readonly count = signal(0);
}
```

La prueba que trae la plantilla, sin cambios:

`src/app/app.test.ts`

```ts
import { render, screen, userEvent } from '@ng-native/testing';
import { expect, test } from 'vitest';
import { App } from './app.ts';

// Prueba de la plantilla: busca textos que ya no existen
test('counts taps', async () => {
  await render(App);

  await userEvent.setup().press(screen.getByRole('button', { name: 'Tapped 0 times' }));

  expect(screen.getByText('Tapped 1 times')).toBeTruthy();
});
```

```salida
$ npm test
 FAIL  |node| src/app/app.test.ts > counts taps
Error: Unable to find a node with role "button" and name "Tapped 0 times".
View
  View
    Paragraph
      RawText "Panadería La Espiga"
    View accessibilityRole="button"
      Paragraph
        RawText "Pedidos: 0"
 Test Files  1 failed (1)
      Tests  1 failed (1)
```

Bien que falle: la prueba busca un texto que ya no existe. El árbol que imprime muestra lo que sí hay: un botón «Pedidos: 0».

**Ejemplo 2 · Ajustarla a la panadería**

La misma prueba, buscando los textos nuevos.

`src/app/app.test.ts`

```ts
import { render, screen, userEvent } from '@ng-native/testing';
import { expect, test } from 'vitest';
import { App } from './app.ts';

test('cuenta los pedidos', async () => {
  await render(App);

  // Sin accessibilityLabel, el nombre del botón es su texto
  await userEvent.setup().press(screen.getByRole('button', { name: 'Pedidos: 0' }));

  expect(screen.getByText('Pedidos: 1')).toBeTruthy();
});
```

```salida
$ npm test
 Test Files  1 passed (1)
      Tests  1 passed (1)
```

El botón no tiene `accessibilityLabel`, así que su nombre es su texto: «Pedidos: 0». Después del toque, el texto es «Pedidos: 1».

#### Comprueba que funciona

1. Con el `app.ts` del tema 3, ejecuta `npm test` sin cambiar `app.test.ts`. Debes ver: `Error: Unable to find a node with role "button" and name "Tapped 0 times".` y, en el árbol, `RawText "Pedidos: 0"`.
2. Guarda el `app.test.ts` del ejemplo 2 y ejecuta `npm test`. Debes ver: `Test Files  1 passed (1)` y `Tests  1 passed (1)`.

**Si no ves eso:** `npm test` corre más de un archivo → las pruebas de los temas anteriores (`ver.test.ts`, `tres.test.ts`…) siguen en `src/app`; fíjate en la línea de `app.test.ts` o bórralas. En el paso 1 la prueba pasa → `app.ts` sigue siendo el de la plantilla («Tapped 0 times»); guarda el del tema 3.

### Tema 8: El error más común · Avanzado · 10 min

#### Explicación

Escribir como en el navegador. En Angular Native no hay HTML ni `document`: no existen `<button>`, `<input>`, `<a>`, `<img>` ni `(click)`. Y las etiquetas van en minúscula: `<View>` (como en React) no es ninguna etiqueta. Tampoco hay `window` ni `localStorage`.

#### Ejemplos

```animacion
a33-error
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `<View>` con mayúscula | Los elementos del template van en minúscula | `element <View> is capitalized` |
| `npm run typecheck` | Lo marca como `NG8001` | — |


Más ejemplos, de a un escalón:

**Ejemplo 1 · `<View>` en mayúscula**

El `app.ts` del tema 3 con `<view>` escrito como en React.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { Pressable, Text, View } from '@ng-native/components';

@Component({
  selector: 'app-root',
  imports: [Pressable, Text, View],
  // Error a propósito: <View> con mayúscula; en el template los elementos van en minúscula
  template: `
    <View class="body">
      <text class="title">Panadería La Espiga</text>
      <pressable accessibilityRole="button" class="button" (press)="count.set(count() + 1)">
        <text class="label">Pedidos: {{ count() }}</text>
      </pressable>
    </View>
  `,
  styles: `
    :host { flex: 1; }
    .body { flex: 1; justify-content: center; gap: 12px; padding: 24px; }
  `,
})
export class App {
  protected readonly count = signal(0);
}
```

```salida
$ npm test
 FAIL  |node| src/app/app.test.ts [ src/app/app.test.ts ]
Error: ~/mi-app/src/app/app.ts: element <View> is capitalized; element names in a template are lowercase, such as <view>.
 Test Files  1 failed (1)
$ npm run typecheck
src/app/app.ts:8:5 - error NG8001: 'View' is not a known element:
1. If 'View' is an Angular component, then verify that it is included in the '@Component.imports' of this component.
8     <View class="body">
      ~~~~~~~~~~~~~~~~~~~
```

Las dos herramientas lo detectan. Se arregla escribiendo `<view>` y `</view>` en minúscula, como en el tema 3.

**Ejemplo 2 · `<button>` y `(click)` del navegador**

Un botón escrito como en el resto del curso.

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';
import { Text, View } from '@ng-native/components';

@Component({
  selector: 'app-root',
  imports: [Text, View],
  // Error a propósito: <button> y (click) son de la web; en el teléfono no existen
  template: `
    <view class="body">
      <text class="title">Panadería La Espiga</text>
      <button (click)="count.set(count() + 1)">Pedidos: {{ count() }}</button>
    </view>
  `,
})
export class App {
  protected readonly count = signal(0);
}
```

```salida
$ npx vitest run --project node --silent=false src/app/ver.test.ts
[angular-native] ~/mi-app/src/app/app.ts: (click) on <button> is a DOM event and never fires on a device. Use (press) on a <pressable>, or <text pressable (press)="...">.
[angular-native] <button> is not a known element: no component, directive or registered native view claims it, so it renders as an empty view. Check the spelling, or import the component that owns it.
View
  View
    Paragraph
      RawText "Panadería La Espiga"
    View
      Paragraph
        RawText "Pedidos: 0"
 Test Files  1 passed (1)
```

Este es peor: la prueba pasa y `npm run typecheck` no da error. Solo los dos avisos lo dicen: el `<button>` quedó como una caja vacía (`View` sin rol) que nunca responde al toque. El arreglo es el `<pressable>` con `(press)` del tema 3.

#### Comprueba que funciona

1. Cambia `<view>` por `<View>` como en el ejemplo 1 y ejecuta `npx vitest run --project node src/app/ver.test.ts`. Debes ver: `element <View> is capitalized; element names in a template are lowercase, such as <view>.`; con `npm run typecheck`, `error NG8001: 'View' is not a known element`.
2. Vuelve a escribir `<view>` y `</view>` en minúscula y repite. Debes ver: `Test Files  1 passed (1)` y el árbol con `RawText "Pedidos: 0"`.
3. Guarda el `app.ts` del ejemplo 2 (con `<button>` y `(click)`) y ejecuta la prueba con `--silent=false`. Debes ver: `(click) on <button> is a DOM event and never fires on a device.` y, en el árbol, un `View` sin `accessibilityRole`, aunque la prueba pase.

**Si no ves eso:** en el paso 3 no salen los avisos `[angular-native]` → te faltó `--silent=false`, que deja ver lo que se imprime. Sigue el error del paso 2 → quedó una `</View>` de cierre en mayúscula.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng33-nativo
pregunta: A diferencia de Angular en el navegador (que dibuja HTML), ¿qué dibuja Angular Native?
opciones:
- Más HTML, pero más rápido
- [x] Vistas nativas de iOS y Android
- Imágenes PNG
- Solo texto
pista: Las mismas piezas que una app hecha con las herramientas del teléfono.
paso: En el navegador Angular produce etiquetas HTML.
paso: Angular Native produce vistas nativas de iOS y Android.
```

```practica
id: ng33-alfa
pregunta: ¿Por qué este capítulo es opcional?
opciones:
- Porque es muy difícil
- [x] Porque Angular Native está en alfa (0.x) y es un proyecto de la comunidad, no del equipo de Angular
- Porque ya no se usa Angular
- Porque requiere pagar una licencia
pista: Versiones 0.x = puede cambiar su forma de uso.
paso: Está en alfa: su API puede cambiar entre versiones.
paso: Además es de la comunidad, no oficial, por eso es opcional.
```

```practica
id: ng33-text
pregunta: En Angular Native, ¿qué componente nativo muestra texto (en lugar de un <p> o <span>)?
texto: text
pista: El nombre es la palabra misma, en minúscula.
paso: Las etiquetas HTML no existen en nativo.
paso: Para texto se usa el componente nativo text.
```
