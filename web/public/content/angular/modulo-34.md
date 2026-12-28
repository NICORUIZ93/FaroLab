# Módulo 34: Animaciones en Angular

**Vienes de:** [Módulo 33: Angular Native (opcional)](/curso/angular/33).

**Sigues con:** [Módulo 35: Proyecto final](/curso/angular/35).

**Objetivo:** animar un cambio de color con una transición CSS, la entrada y salida de elementos con `animate.enter` y `animate.leave`, y un pulso controlado desde el código con la Web Animations API.

**Punto de partida:** una aplicación nueva creada con `ng new mi-primera-app` (capítulo 0), con `npm start` encendido. No necesitas los capítulos anteriores.

En cada ejemplo está el código completo: escríbelo en tu aplicación (carpeta `src/app`), guarda y abre `localhost:4200`. Angular tenía un paquete aparte, `@angular/animations`; hoy basta con CSS y lo que ya trae el navegador.

## Aprende construyendo

### Tema 1: Transiciones con CSS y clases · Aplicación · 20 min

#### Explicación

Una **transición CSS** hace que un cambio de estilo ocurra poco a poco en vez de saltar. Se declara con `transition`: qué propiedad y cuánto tarda (`background-color 1s`). En Angular, el **class binding** `[class.activo]="siguiendo()"` pone la clase `activo` cuando el signal es `true` y la quita cuando es `false`. El cambio de clase cambia el color y el navegador anima el paso.

#### Ejemplos

```animacion
anm-transiciones
```

**Ejemplo 1 · Un botón que cambia de color despacio**

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  // true cuando la persona ya sigue a la panadería
  siguiendo = signal(false);
}
```

`src/app/app.html`

```html
<button [class.activo]="siguiendo()" (click)="siguiendo.set(!siguiendo())">
  {{ siguiendo() ? 'Siguiendo' : 'Seguir' }}
</button>
```

`src/app/app.css`

```css
button {
  padding: 12px 24px;
  border: 0;
  border-radius: 8px;
  color: white;
  background: rgb(90, 90, 90);
  /* cada cambio de color de fondo tarda 1 segundo, en vez de ser instantáneo */
  transition: background-color 1s;
}
button.activo {
  background: rgb(46, 125, 50);
}
```

```resultado
<button style="padding:12px 24px;border:0;border-radius:8px;color:white;background:rgb(90,90,90)">Seguir</button>
```

El botón empieza gris. Al tocarlo, el texto pasa a «Siguiendo» de inmediato y el color tarda un segundo en volverse verde. A los 400 ms va por un tono intermedio.

#### Comprueba que funciona

1. Guarda los tres archivos y toca «Seguir». Debes ver: el texto «Siguiendo» y el color pasando de gris a verde en un segundo.
2. Borra la línea `transition` de `app.css`, guarda y toca de nuevo. Debes ver: el color cambia de golpe. Vuelve a ponerla.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Transiciones con CSS y clases», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** el color no cambia → en `app.html` falta `[class.activo]="siguiendo()"` o la regla se llama distinto de `button.activo`. No hay estilos → en `app.ts` falta `styleUrl: './app.css'`.

### Tema 2: Entradas y salidas con animate.enter y animate.leave · Aplicación · 25 min

#### Explicación

Una transición necesita un elemento que ya está en la página. Para uno que **aparece** o **desaparece**, Angular ofrece `animate.enter` y `animate.leave`: se escriben en el elemento con el nombre de una clase CSS que tiene una animación. Al crear el elemento pone la clase de entrada; al quitarlo pone la de salida y **espera** a que la animación termine antes de borrarlo.

Una animación CSS se define con `@keyframes` (los «cuadros clave»: cómo empieza o cómo termina) y se usa con `animation`.

#### Ejemplos

```animacion
anm-enter-leave
```

**Ejemplo 1 · Una lista de panes**

`src/app/app.ts`

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  panes = signal(['Pan de bono']);

  agregar() {
    this.panes.update((lista) => [...lista, 'Almojábana']);
  }

  quitar() {
    // slice(0, -1): la lista sin su último elemento
    this.panes.update((lista) => lista.slice(0, -1));
  }
}
```

`src/app/app.html`

```html
<button (click)="agregar()">Agregar</button>
<button (click)="quitar()">Quitar</button>
<ul>
  @for (pan of panes(); track $index) {
    <li animate.enter="entra" animate.leave="sale">{{ pan }}</li>
  }
</ul>
```

`src/app/app.css`

```css
/* aparecer: de invisible a visible */
.entra {
  animation: aparecer 1s;
}
/* irse: se desliza a la derecha mientras desaparece */
.sale {
  animation: irse 1s forwards;
}
@keyframes aparecer {
  from { opacity: 0; }
}
@keyframes irse {
  to { opacity: 0; transform: translateX(100px); }
}
```

```resultado
<button>Agregar</button> <button>Quitar</button>
<ul><li>Pan de bono</li></ul>
```

`track $index` identifica cada fila por su posición, porque los nombres se repiten. Al agregar, la «Almojábana» aparece en un segundo. Al quitar, se desliza a la derecha y solo después sale de la página.

#### Comprueba que funciona

1. Guarda los tres archivos y toca «Agregar». Debes ver: «Almojábana» aparece poco a poco.
2. Con F12, pestaña Elementos, abierta, toca «Quitar». Debes ver: el `<li>` recibe la clase `sale`, se desliza y un segundo después desaparece del HTML.
3. Quita `animate.leave="sale"` de `app.html`, guarda, agrega uno y quítalo. Debes ver: se borra de golpe. Vuelve a ponerlo.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Entradas y salidas con animate.enter y animate.leave», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** aparece y se va sin moverse → el nombre en `animate.enter` o `animate.leave` no es el de la clase de `app.css`, o falta `styleUrl`.

### Tema 3: Keyframes y la Web Animations API · Experto · 20 min

#### Explicación

A veces la animación la debe iniciar el código, por ejemplo al confirmar un pedido. La **Web Animations API** es del navegador: `elemento.animate(cuadros, opciones)` recibe los pasos (aquí, tamaño normal, más grande y normal) y cuánto dura. Devuelve un objeto cuya promesa `finished` avisa cuando terminó.

Para llegar al elemento, `#boton` lo marca en el HTML y `viewChild.required('boton')` lo entrega en la clase; `nativeElement` es el botón real de la página.

#### Ejemplos

```animacion
anm-keyframes
```

**Ejemplo 1 · Un pulso al pedir**

`src/app/app.ts`

```ts
import { Component, ElementRef, signal, viewChild } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // el botón marcado con #boton en el HTML
  boton = viewChild.required<ElementRef<HTMLButtonElement>>('boton');
  estado = signal('Sin pedidos');

  async pedir() {
    this.estado.set('Enviando…');
    const animacion = this.boton().nativeElement.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }],
      { duration: 600, iterations: 2 },
    );
    // finished es una promesa: se cumple cuando la animación termina
    await animacion.finished;
    this.estado.set('Pedido recibido');
  }
}
```

`src/app/app.html`

```html
<button #boton (click)="pedir()">Pedir pan</button>
<p>{{ estado() }}</p>
```

`src/app/app.css` no se usa en este ejemplo.

```resultado
<button>Pedir pan</button>
<p>Sin pedidos</p>
```

El botón late dos veces (600 ms cada una). Mientras tanto dice «Enviando…» y, cuando la animación termina, «Pedido recibido». `await` espera esa promesa.

#### Comprueba que funciona

1. Guarda los dos archivos y toca «Pedir pan». Debes ver: el botón crece y vuelve dos veces, con «Enviando…», y al final «Pedido recibido».
2. Cambia `iterations: 2` por `iterations: 5`. Debes ver: cinco latidos y el mensaje final unos tres segundos después.
3. **Rompe y comprueba · 2 min:** borra `#boton` en `src/app/app.html`, guarda y pulsa «Pedir pan» en `localhost:4200`: `viewChild.required('boton')` no encuentra el elemento y Angular lanza `NG0951` en consola antes de iniciar `nativeElement.animate(...)`; repón `#boton` y comprueba que tras dos latidos aparece `Pedido recibido`.

**Si no ves eso:** el build dice que `boton` no existe o falla `viewChild.required` → en `app.html` falta `#boton`. El texto se queda en «Enviando…» → la animación no terminó; revisa que no diga `iterations: Infinity`.

## Autoevaluación del capítulo

```practica
id: ng34anim-css
pregunta: Para animar un cambio de color de forma simple en Angular 22, ¿qué combinas?
opciones:
- El paquete @angular/animations obligatorio
- [x] Una transición CSS más un class binding ([class.activo]) atado a un signal
- Un setInterval
- Una imagen GIF
pista: CSS para la animación, signal para el estado.
paso: La transición CSS anima el cambio de una propiedad.
paso: El class binding agrega/quita la clase según el signal, disparando la transición.
```

```practica
id: ng34anim-leave
pregunta: ¿Qué hace Angular con animate.leave cuando un elemento va a desaparecer?
opciones:
- Lo quita de inmediato
- [x] Aplica la animación de salida y ESPERA a que termine antes de quitarlo del DOM
- Lo oculta sin animar
- Recarga la página
pista: Por eso la salida se ve, no es instantánea.
paso: Sin animate.leave el elemento se borra de golpe.
paso: Con animate.leave, Angular espera a que acabe la animación y recién lo quita.
```

```practica
id: ng34anim-waapi
pregunta: Para controlar una animación desde el código (iniciarla al recibir un dato), ¿qué API del navegador usas?
texto: Web Animations API
texto: animate
pista: element.animate(keyframes, opciones).
paso: CSS anima de forma declarativa, pero sin control desde el código.
paso: element.animate(...) (Web Animations API) la controla imperativamente.
```
