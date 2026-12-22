# Módulo 34: Animaciones en Angular

**Vienes de:** [Módulo 33: Angular Native (opcional)](/curso/angular/33).

**Sigues con:** [Módulo 35: Proyecto final](/curso/angular/35).

Una interfaz pulida se mueve con suavidad: un panel que entra deslizándose, un elemento que se desvanece al salir, un botón que reacciona. En Angular 22 las animaciones se hacen sobre todo con **CSS** y las APIs nativas del navegador —el antiguo paquete `@angular/animations` quedó relegado—, más las directivas nativas `animate.enter` y `animate.leave` para entradas y salidas.

## Aprende construyendo

### Tema 1: Transiciones con CSS y clases · Intermedio · 20 min

#### Explicación

La animación más simple es una **transición CSS**: declaras `transition` en el elemento y, al cambiar una propiedad (opacidad, color, tamaño), el navegador la anima solo. En Angular controlas ese cambio con el **class binding** del módulo 6: `[class.activo]="estado()"` pone o quita una clase según un signal, y el CSS anima el paso. No necesitas ninguna librería.

#### Ejemplos

```animacion
anm-transiciones
```

Un botón que cambia de color suavemente al activarse:

```ts
// plantilla
// <button [class.activo]="activo()" (click)="activo.set(!activo())">Seguir</button>
```

```salida
clic -> la clase "activo" se agrega; el color pasa de gris a verde en 200ms (transición CSS)
```

#### Comprueba que funciona

Al hacer clic, el signal cambia, Angular agrega la clase `activo` y el navegador anima la transición de color definida en el CSS. La lógica (el signal) y la animación (el CSS) quedan separadas: cambias el estilo sin tocar el componente.

### Tema 2: Entradas y salidas con animate.enter y animate.leave · Intermedio · 25 min

#### Explicación

Animar un elemento que **aparece** o **desaparece** (un item de una lista, un mensaje) es el caso clásico. Angular trae las directivas **`animate.enter`** y **`animate.leave`**: les das una clase CSS con la animación de entrada o de salida, y Angular la aplica en el momento justo —y, en el caso de la salida, **espera** a que termine antes de quitar el elemento del DOM—.

#### Ejemplos

```animacion
anm-enter-leave
```

Un elemento de lista que entra desvaneciéndose y sale deslizándose:

```ts
// <li animate.enter="entra" animate.leave="sale">{{ item.nombre }}</li>
// CSS: .entra { animation: aparecer 300ms } .sale { animation: salir 200ms }
```

```salida
agregar item -> aparece con fade-in de 300ms
quitar item  -> Angular espera el slide-out de 200ms y recién lo quita del DOM
```

#### Comprueba que funciona

Al agregar, el elemento entra con la animación de `animate.enter`; al quitar, Angular no lo borra de golpe: aplica `animate.leave` y espera a que termine. Así las listas del módulo 7 (`@for`) cobran vida sin saltos bruscos.

### Tema 3: Keyframes y la Web Animations API · Experto · 20 min

#### Explicación

Para animaciones con varios pasos (rebote, pulso) se usan **keyframes** de CSS (`@keyframes`). Y cuando necesitas controlar la animación desde el código —iniciarla, pausarla, reaccionar a cuando termina—, el navegador ofrece la **Web Animations API**: `elemento.animate(keyframes, opciones)` devuelve un objeto con el que controlas la reproducción, sin librerías.

#### Ejemplos

```animacion
anm-keyframes
```

Un pulso de atención sobre un elemento, controlado desde el código:

```ts
const el = miRef.nativeElement;
el.animate(
  [{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }],
  { duration: 300, iterations: 2 }
);
```

```salida
el elemento late (scale 1 -> 1.1 -> 1) durante 300ms, repetido 2 veces
```

#### Comprueba que funciona

`element.animate(...)` reprodujo el pulso definido por los keyframes dos veces, controlado desde TypeScript. Con esta API animas de forma imperativa cuando hace falta (al recibir un dato, al validar), sin depender del antiguo paquete de animaciones.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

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
