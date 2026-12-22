import { LiveCodeConfig } from './codigo-vivo-model';

export const ANM_TRANSICIONES: LiveCodeConfig = {
  title: 'Transición CSS atada a un signal con class binding',
  steps: [
    {
      caption: 'El CSS declara la transición; la clase se activa según un signal.',
      files: [{
        name: 'seguir.css',
        code: '.boton { background: #9ca3af; transition: background 200ms ease; }\n.boton.activo { background: #16a34a; }',
      }],
      active: 'seguir.css',
      output: { cmd: 'estado inicial', lines: ['botón gris (no activo)'] },
    },
    {
      caption: 'Al hacer clic, el signal cambia y Angular agrega la clase; el navegador anima el color.',
      files: [{
        name: 'seguir.html',
        code: '<button class="boton" [class.activo]="activo()" (click)="activo.set(!activo())">\n  Seguir\n</button>',
      }],
      active: 'seguir.html',
      output: { cmd: 'clic', lines: ['se agrega la clase "activo"', 'el color pasa de gris a verde en 200ms'] },
    },
  ],
};

export const ANM_ENTER_LEAVE: LiveCodeConfig = {
  title: 'Entradas y salidas con animate.enter y animate.leave',
  steps: [
    {
      caption: 'Cada item declara su animación de entrada y de salida con una clase CSS.',
      files: [{
        name: 'lista.html',
        code: '@for (item of items(); track item.id) {\n  <li animate.enter="entra" animate.leave="sale">{{ item.nombre }}</li>\n}',
      }],
      active: 'lista.html',
      output: { cmd: 'agregar item', lines: ['el nuevo item aparece con fade-in de 300ms'] },
    },
    {
      caption: 'Al quitar un item, Angular espera a que termine la animación de salida antes de borrarlo del DOM.',
      files: [{
        name: 'lista.css',
        code: '.entra { animation: aparecer 300ms ease; }\n.sale  { animation: salir 200ms ease; }\n@keyframes aparecer { from { opacity: 0 } to { opacity: 1 } }\n@keyframes salir { to { transform: translateX(100%); opacity: 0 } }',
      }],
      active: 'lista.css',
      output: { cmd: 'quitar item', lines: ['Angular aplica "sale" (slide-out 200ms)', 'espera a que termine y recién quita el <li> del DOM'] },
    },
  ],
};

export const ANM_KEYFRAMES: LiveCodeConfig = {
  title: 'Animación por código con la Web Animations API',
  steps: [
    {
      caption: 'Los keyframes describen el pulso: escala 1 -> 1.1 -> 1.',
      files: [{
        name: 'pulso.ts',
        code: "const keyframes = [\n  { transform: 'scale(1)' },\n  { transform: 'scale(1.1)' },\n  { transform: 'scale(1)' },\n];",
      }],
      active: 'pulso.ts',
      output: { cmd: 'definición', lines: ['tres fotogramas de escala'] },
    },
    {
      caption: 'element.animate ejecuta la animación desde el código, con control de duración y repeticiones.',
      files: [{
        name: 'pulso.ts',
        code: "const el = this.miRef().nativeElement;\nel.animate(keyframes, { duration: 300, iterations: 2 });",
      }],
      active: 'pulso.ts',
      output: { cmd: 'animate(...)', lines: ['el elemento late (scale 1 -> 1.1 -> 1) en 300ms', 'repetido 2 veces'] },
    },
  ],
};
