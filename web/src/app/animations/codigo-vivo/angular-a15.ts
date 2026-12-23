import { LiveCodeConfig, LiveFile, TERMINAL } from './codigo-vivo-model';

// Capítulo 15 de Angular: servicios y estado compartido. Probado con Angular 22.3.2
// (8 dic 2026): `ng g s carrito` crea carrito.ts con @Service() (y carrito.spec.ts);
// @Injectable({ providedIn: 'root' }) funciona igual; signal privado + asReadonly() +
// computed (cantidad y total con reduce); agregar(), quitar() y vaciar() desde un
// componente mientras otro muestra el resumen; effect() que guarda en localStorage y la
// lista que se lee al recargar; y el error TS2339 al intentar set() sobre items.
// Revisado el 8 dic 2026 (segunda ronda): cada paso muestra la página o la terminal.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });
const ITEM = ['export interface Item {', '  nombre: string;', '  precio: number;', '}'];
const servicio = (core: string[], inicial: string, campos: string[], ctor: string[], metodos: string[][]) => f('carrito.ts',
  `import { ${['Service', ...core].join(', ')} } from '@angular/core';`,
  '',
  ...ITEM,
  '',
  '@Service()',
  'export class Carrito {',
  `  private readonly _items = signal<Item[]>(${inicial});`,
  ...campos,
  ...ctor,
  ...metodos.flatMap(m => ['', ...m]),
  '}',
);
const AGREGAR = ['  agregar(item: Item) {', '    this._items.update(lista => [...lista, item]);', '  }'];
const QUITAR = ['  quitar(nombre: string) {', '    this._items.update(lista => lista.filter(item => item.nombre !== nombre));', '  }'];
const VACIAR = ['  vaciar() {', '    this._items.set([]);', '  }'];
const READONLY = '  readonly items = this._items.asReadonly();';
const CANTIDAD = '  readonly cantidad = computed(() => this._items().length);';
const TOTAL = '  readonly total = computed(() => this._items().reduce((suma, item) => suma + item.precio, 0));';
const EFFECT = ['', '  constructor() {', "    effect(() => localStorage.setItem('carrito', JSON.stringify(this._items())));", '  }'];
const GUARDADO = "JSON.parse(localStorage.getItem('carrito') ?? '[]')";

const comp = (file: string, clase: string, template: string[], extraImports: string[] = [], body = ['  carrito = inject(Carrito);']) => f(file,
  "import { Component, inject } from '@angular/core';",
  "import { Carrito } from './carrito';",
  ...extraImports,
  '',
  '@Component({',
  `  selector: 'app-${file.replace('.ts', '')}',`,
  '  template: `',
  ...template.map(l => '    ' + l),
  '  `,',
  '})',
  `export class ${clase} {`,
  ...body,
  '}',
);
const BTN_PAN = "<button (click)=\"carrito.agregar({ nombre: 'Pan de bono', precio: 2500 })\">Agregar pan de bono</button>";
const pan = { kind: 'boton' as const, text: 'Agregar pan de bono', op: 'sumar' as const };

// Tema 1: @Service() y ng generate service
const SIMPLE = f('carrito.ts', "import { Service, signal } from '@angular/core';", '', '@Service()', 'export class Carrito {', '  items = signal<string[]>([]);', '', '  agregar(nombre: string) {', '    this.items.update(lista => [...lista, nombre]);', '  }', '}');
const CATALOGO_SIMPLE = comp('catalogo.ts', 'Catalogo', ["<button (click)=\"carrito.agregar('Pan de bono')\">Agregar pan de bono</button>", '<p>En el carrito: {{ carrito.items().length }}</p>']);
const VACIO = f('carrito.ts', "import { Service } from '@angular/core';", '', '@Service()', 'export class Carrito {}');

export const A15_SERVICE: LiveCodeConfig = {
  title: 'ng g s crea un servicio con @Service()',
  steps: [
    {
      caption: 'ng g s carrito crea carrito.ts (y su archivo de pruebas). La clase sale con @Service(): ya está registrada en la raíz, una copia para toda la aplicación.',
      files: [VACIO],
      active: 'carrito.ts',
      highlight: [0, 2],
      output: { cmd: 'ng g s carrito', lines: ['CREATE src/app/carrito.spec.ts (325 bytes)', 'CREATE src/app/carrito.ts (78 bytes)'] },
    },
    {
      caption: 'Líneas 5 a 9: el estado que se comparte, la lista como signal, y un método para agregar. Catalogo lo pide con inject(Carrito): «En el carrito: 0».',
      files: [SIMPLE, CATALOGO_SIMPLE],
      active: 'carrito.ts',
      preview: '<span class="cv-btn-falso">Agregar pan de bono</span><p>En el carrito: 0</p>',
    },
    {
      caption: 'Tu turno: toca el botón. Catalogo llama agregar() del servicio y el número sube.',
      files: [SIMPLE, CATALOGO_SIMPLE],
      active: 'catalogo.ts',
      highlight: [6, 7],
      preview: '%controles%<p>En el carrito: %n%</p>',
      controls: [{ kind: 'boton', text: 'Agregar pan de bono', op: 'sumar' }],
    },
  ],
};

// Tema 2: @Injectable({ providedIn: 'root' })
const FAVORITOS = f('favoritos.ts',
  "import { Injectable, signal } from '@angular/core';",
  '',
  "@Injectable({ providedIn: 'root' })",
  'export class Favoritos {',
  '  private readonly _lista = signal<string[]>([]);',
  '  readonly lista = this._lista.asReadonly();',
  '',
  '  marcar(nombre: string) {',
  '    this._lista.update(lista => [...lista, nombre]);',
  '  }',
  '}',
);
const MENU = f('menu.ts',
  "import { Component, inject } from '@angular/core';",
  "import { Favoritos } from './favoritos';",
  '',
  '@Component({',
  "  selector: 'app-menu',",
  '  template: `',
  "    <button (click)=\"favoritos.marcar('Mantecada')\">Me gusta la mantecada</button>",
  '    <p>Favoritos: {{ favoritos.lista().length }}</p>',
  '  `,',
  '})',
  'export class Menu {',
  '  favoritos = inject(Favoritos);',
  '}',
);

const FAVORITOS_SERVICE = f('favoritos.ts', ...FAVORITOS.code.split('\n').map(l => l
  .replace("import { Injectable, signal }", "import { Service, signal }")
  .replace("@Injectable({ providedIn: 'root' })", '@Service()')));
const FAV = { kind: 'boton' as const, text: 'Me gusta la mantecada', op: 'sumar' as const };

export const A15_INJECTABLE: LiveCodeConfig = {
  title: "@Injectable({ providedIn: 'root' }): la forma de los proyectos existentes",
  steps: [
    {
      caption: "Línea 3: así se escribían los servicios antes de Angular 22, con @Injectable({ providedIn: 'root' }). Menu lo pide con inject(), como cualquier servicio.",
      files: [FAVORITOS, MENU],
      active: 'favoritos.ts',
      highlight: [0, 2],
      preview: '<span class="cv-btn-falso">Me gusta la mantecada</span><p>Favoritos: 0</p>',
    },
    {
      caption: 'Tu turno: marca la mantecada como favorita. El número sube.',
      files: [FAVORITOS, MENU],
      active: 'menu.ts',
      highlight: [6, 7],
      preview: '%controles%<p>Favoritos: %n%</p>',
      controls: [FAV],
    },
    {
      caption: 'Líneas 1 y 3: cambia a @Service(). Menu no cambió ni una letra. Tu turno: el botón funciona igual.',
      files: [FAVORITOS_SERVICE, MENU],
      active: 'favoritos.ts',
      preview: '%controles%<p>Favoritos: %n%</p>',
      controls: [FAV],
    },
  ],
};

// Tema 3: estado privado con asReadonly()
const PUBLICO = f('carrito.ts', ...servicio(['signal'], '[]', [], [], [AGREGAR]).code.split('\n').map(l => l.replace('  private readonly _items = ', '  items = ').replace('this._items.update', 'this.items.update')));

export const A15_ASREADONLY: LiveCodeConfig = {
  title: 'Estado privado con asReadonly(): solo el servicio lo cambia',
  steps: [
    {
      caption: 'Así funciona, pero items es público: cualquier componente podría cambiar la lista. Resumen la lee: «Productos: 0».',
      files: [PUBLICO, comp('resumen.ts', 'Resumen', [BTN_PAN, '<p>Productos: {{ carrito.items().length }}</p>'])],
      active: 'carrito.ts',
      highlight: [9],
      preview: '<span class="cv-btn-falso">Agregar pan de bono</span><p>Productos: 0</p>',
    },
    {
      caption: 'Línea 10: la lista pasa a _items, privada. Línea 11: items = _items.asReadonly(), una copia que se lee pero no se cambia. Resumen no nota la diferencia.',
      files: [servicio(['signal'], '[]', [READONLY], [], [AGREGAR]), comp('resumen.ts', 'Resumen', [BTN_PAN, '<p>Productos: {{ carrito.items().length }}</p>'])],
      active: 'carrito.ts',
      highlight: [9, 10, 13],
      preview: '<span class="cv-btn-falso">Agregar pan de bono</span><p>Productos: 0</p>',
    },
    {
      caption: 'Tu turno: Resumen lee items() y, para cambiar la lista, le pide al servicio con agregar().',
      files: [servicio(['signal'], '[]', [READONLY], [], [AGREGAR]), comp('resumen.ts', 'Resumen', [BTN_PAN, '<p>Productos: {{ carrito.items().length }}</p>'])],
      active: 'resumen.ts',
      highlight: [6, 7],
      preview: '%controles%<p>Productos: %n%</p>',
      controls: [pan],
    },
  ],
};

// Tema 4: computed() en el servicio
const CON_COMPUTED = servicio(['computed', 'signal'], '[]', [READONLY, CANTIDAD, TOTAL], [], [AGREGAR]);
const SOLO_CANTIDAD = servicio(['computed', 'signal'], '[]', [READONLY, CANTIDAD], [], [AGREGAR]);
const RESUMEN_CANT = comp('resumen.ts', 'Resumen', [BTN_PAN, '<p>Cantidad: {{ carrito.cantidad() }}</p>']);
const RESUMEN_TOTAL = comp('resumen.ts', 'Resumen', [BTN_PAN, '<p>Cantidad: {{ carrito.cantidad() }}</p>', '<p>Total: {{ carrito.total() }}</p>']);
const RESUMEN = comp('resumen.ts', 'Resumen', ['<p>Cantidad: {{ carrito.cantidad() }}</p>', '<p>Total: {{ carrito.total() }}</p>']);

export const A15_COMPUTED: LiveCodeConfig = {
  title: 'computed() en el servicio: datos que salen del estado',
  steps: [
    {
      caption: 'Línea 12: cantidad = computed(() => this._items().length). No se guarda aparte: se calcula de la lista. Resumen muestra «Cantidad: 0».',
      files: [SOLO_CANTIDAD, RESUMEN_CANT],
      active: 'carrito.ts',
      highlight: [0, 11],
      preview: '<span class="cv-btn-falso">Agregar pan de bono</span><p>Cantidad: 0</p>',
    },
    {
      caption: 'Línea 13: total con reduce, que recorre la lista y va sumando los precios desde 0. Resumen agrega «Total: 0».',
      files: [CON_COMPUTED, RESUMEN_TOTAL],
      active: 'carrito.ts',
      highlight: [12],
      preview: '<span class="cv-btn-falso">Agregar pan de bono</span><p>Cantidad: 0</p><p>Total: 0</p>',
    },
    {
      caption: 'Tu turno: agrega panes de bono. Los dos computed se recalculan solos en cada cambio.',
      files: [CON_COMPUTED, RESUMEN_TOTAL],
      active: 'resumen.ts',
      highlight: [7, 8],
      preview: '%controles%<p>Cantidad: %n%</p><p>Total: %n*2500%</p>',
      controls: [pan],
    },
  ],
};

// Tema 5: métodos que cambian el estado
const COMPLETO = (core: string[], inicial: string, ctor: string[]) => servicio(core, inicial, [READONLY, CANTIDAD, TOTAL], ctor, [AGREGAR, QUITAR, VACIAR]);
const CATALOGO = comp('catalogo.ts', 'Catalogo', [BTN_PAN, '<button (click)="carrito.vaciar()">Vaciar</button>']);
const CATALOGO_QUITAR = comp('catalogo.ts', 'Catalogo', [BTN_PAN, "<button (click)=\"carrito.quitar('Pan de bono')\">Quitar pan de bono</button>", '<button (click)="carrito.vaciar()">Vaciar</button>']);
const APP_HTML = f('app.html', '<app-catalogo />', '<app-resumen />');
const PREVIEW = '%controles%<p>Cantidad: %n%</p><p>Total: %n*2500%</p>';
const vaciar = { kind: 'boton' as const, text: 'Vaciar', op: 'reiniciar' as const };

export const A15_METODOS: LiveCodeConfig = {
  title: 'Métodos que cambian el estado',
  steps: [
    {
      caption: 'Carrito tiene tres métodos: agregar, quitar y vaciar. Catalogo solo tiene botones que los llaman; Resumen solo muestra. Los dos reciben el mismo Carrito.',
      files: [COMPLETO(['computed', 'signal'], '[]', []), CATALOGO, RESUMEN, APP_HTML],
      active: 'catalogo.ts',
      highlight: [6, 7],
      preview: '<span class="cv-btn-falso">Agregar pan de bono</span><span class="cv-btn-falso">Vaciar</span><p>Cantidad: 0</p><p>Total: 0</p>',
    },
    {
      caption: 'Tu turno: agrega y vacía desde Catalogo. Resumen cambia solo. vaciar() usa set([]): no importa lo que había.',
      files: [COMPLETO(['computed', 'signal'], '[]', []), CATALOGO, RESUMEN, APP_HTML],
      active: 'carrito.ts',
      highlight: [22, 23, 24],
      preview: PREVIEW,
      controls: [pan, vaciar],
    },
    {
      caption: 'Línea 8 de catalogo.ts: un botón que llama quitar(). Tu turno: quita los panes de bono (filter deja los que no se llaman así).',
      files: [COMPLETO(['computed', 'signal'], '[]', []), CATALOGO_QUITAR, RESUMEN, APP_HTML],
      active: 'catalogo.ts',
      preview: PREVIEW,
      controls: [pan, { kind: 'boton', text: 'Quitar pan de bono', op: 'reiniciar' }, vaciar],
    },
  ],
};

// Tema 6: guardar en localStorage con effect()
const recargar = (op: 'reiniciar' | 'nada') => ({ kind: 'boton' as const, text: 'Recargar la página', op });

export const A15_LOCALSTORAGE: LiveCodeConfig = {
  title: 'Guardar en localStorage con effect()',
  steps: [
    {
      caption: 'Tu turno: agrega pan y recarga. Sin guardar, al recargar el carrito vuelve a 0.',
      files: [COMPLETO(['computed', 'signal'], '[]', []), CATALOGO, RESUMEN],
      active: 'carrito.ts',
      highlight: [9],
      preview: PREVIEW,
      controls: [pan, recargar('reiniciar')],
    },
    {
      caption: 'Líneas 15 a 17: un effect() guarda la lista, como texto JSON, en cada cambio. Tu turno: recarga. Aún vuelve a 0: al empezar, la lista no lee lo guardado.',
      files: [COMPLETO(['computed', 'effect', 'signal'], '[]', EFFECT), CATALOGO, RESUMEN],
      active: 'carrito.ts',
      highlight: [0, 14, 15, 16],
      preview: PREVIEW,
      controls: [pan, recargar('reiniciar')],
    },
    {
      caption: "Línea 10: la lista empieza con lo guardado; ?? '[]' es «si no hay nada, una lista vacía». Tu turno: agrega y recarga: el carrito sigue ahí.",
      files: [COMPLETO(['computed', 'effect', 'signal'], GUARDADO, EFFECT), CATALOGO, RESUMEN],
      active: 'carrito.ts',
      highlight: [9],
      preview: PREVIEW,
      controls: [pan, recargar('nada')],
    },
  ],
};

// Tema 7: el error de cambiar el estado desde afuera
const ERR = "TS2339: Property 'set' does not exist on type 'Signal<Item[]>'.";
const MALO = comp('catalogo.ts', 'Catalogo', [BTN_PAN, '<button (click)="carrito.items.set([])">Vaciar</button>']);

export const A15_SOLO_LECTURA: LiveCodeConfig = {
  title: 'El error de cambiar el estado desde afuera',
  steps: [
    {
      caption: 'Un botón intenta vaciar el carrito directamente: carrito.items.set([]).',
      files: [COMPLETO(['computed', 'signal'], '[]', []), MALO],
      active: 'catalogo.ts',
      highlight: [7],
      previewError: ERR,
    },
    {
      caption: 'ng build se niega: items es de solo lectura y no tiene set. Ese es justo el trabajo de asReadonly().',
      files: [f(TERMINAL,
        `✘ [ERROR] ${ERR} [plugin angular-compiler]`,
        '',
        '    src/app/catalogo.ts:8:35:',
        '      8 │     <button (click)="carrito.items.set([])">Vaciar</button>',
        '        ╵                                    ~~~',
      ), MALO],
      active: TERMINAL,
      highlight: [0],
      previewError: ERR,
    },
    {
      caption: 'El arreglo: el botón le pide el cambio al servicio con carrito.vaciar().',
      files: [COMPLETO(['computed', 'signal'], '[]', []), CATALOGO, RESUMEN],
      active: 'catalogo.ts',
      highlight: [7],
      preview: PREVIEW,
      start: 2,
      controls: [pan, vaciar],
    },
  ],
};
