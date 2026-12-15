import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 25 de Angular: despliegue y CI/CD. Probado el 8 dic 2026 con Angular CLI 22.3.0
// (Angular 22.3.2) en la Panadería La Espiga (Inicio y una ruta perezosa Pedido): salidas
// reales de ng build (producción y development), Initial y Lazy chunk files (con el archivo
// que pide el navegador al tocar «Pedido», visto con Playwright), budgets con su aviso y su
// error, ng g environments con ng serve y ng build, Nginx de verdad (imagen nginx:1.27-alpine
// en Docker, con y sin el respaldo try_files), el workflow de GitHub Actions ejecutado de
// verdad con act 0.2.99 en una imagen node:22-bookworm-slim (en verde y con una prueba que
// falla), y ng update de Angular 21.2 a 22.3 en un proyecto nuevo (migración real).

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });
const poner = (text: string, valor: number) => ({ kind: 'boton' as const, text, op: 'poner' as const, valor });

// ---------- Tema 1: ng build ----------
const APP_TS = f('app.ts',
  "import { Component } from '@angular/core';",
  '',
  '@Component({',
  "  selector: 'app-root',",
  "  templateUrl: './app.html',",
  '})',
  'export class App {}',
);
const APP_HTML = f('app.html',
  '<h1>Panadería La Espiga</h1>',
  '<p>Pan de bono, almojábana y mantecada.</p>',
);
const PAGINA_SIMPLE = '<h1>Panadería La Espiga</h1><p>Pan de bono, almojábana y mantecada.</p>';

export const A25_NG_BUILD: LiveCodeConfig = {
  title: 'ng build: la versión de producción',
  steps: [
    {
      caption: 'Una página de dos líneas. ng build la construye en modo producción: un solo main de 192,30 kB (52,34 kB por la red).',
      files: [APP_TS, APP_HTML],
      active: 'app.html',
      output: {
        cmd: 'ng build',
        lines: [
          'Initial chunk files | Names         |  Raw size | Estimated transfer size',
          'main-MT3BJZOD.js    | main          | 192.30 kB |                52.34 kB',
          'styles-5INURTSO.css | styles        |   0 bytes |                 0 bytes',
          '',
          '                    | Initial total | 192.30 kB |                52.34 kB',
          '',
          'Application bundle generation complete. [16.601 seconds]',
        ],
      },
    },
    {
      caption: 'Lo que se sube al servidor es la carpeta dist/mi-primera-app/browser: 4 archivos. MT3BJZOD es el hash: cambia cuando cambia el código.',
      files: [APP_TS, APP_HTML],
      active: 'app.html',
      output: {
        cmd: 'ls dist/mi-primera-app/browser',
        lines: ['favicon.ico', 'index.html', 'main-MT3BJZOD.js', 'styles-5INURTSO.css'],
      },
    },
    {
      caption: 'Mismo código con --configuration development: sin achicar, main.js pesa 1,36 MB y salen archivos .map. Esto no va al servidor.',
      files: [APP_TS, APP_HTML],
      active: 'app.html',
      output: {
        cmd: 'ng build --configuration development',
        lines: [
          'Initial chunk files | Names         | Raw size',
          'main.js             | main          |  1.36 MB | ',
          'styles.css          | styles        | 95 bytes | ',
          '',
          '                    | Initial total |  1.36 MB',
        ],
      },
    },
    {
      caption: 'La página que sale de cualquiera de las dos es la misma; solo cambia cuánto pesa.',
      files: [APP_TS, APP_HTML],
      active: 'app.html',
      preview: PAGINA_SIMPLE,
    },
  ],
};

// ---------- Tema 2: Initial y Lazy ----------
const RUTAS_JUNTAS = f('app.routes.ts',
  "import { Routes } from '@angular/router';",
  "import { Inicio } from './inicio/inicio';",
  "import { Pedido } from './pedido/pedido';",
  '',
  'export const routes: Routes = [',
  "  { path: '', component: Inicio },",
  "  { path: 'pedido', component: Pedido },",
  '];',
);
const RUTAS_LAZY = f('app.routes.ts',
  "import { Routes } from '@angular/router';",
  "import { Inicio } from './inicio/inicio';",
  '',
  'export const routes: Routes = [',
  "  { path: '', component: Inicio },",
  "  { path: 'pedido', loadComponent: () => import('./pedido/pedido').then(m => m.Pedido) },",
  '];',
);
const NAV = '<h1>Panadería La Espiga</h1><p><a href="/">Inicio</a> | <a href="/pedido">Pedido</a></p>';
const BUILD_LAZY = [
  'Initial chunk files | Names         |  Raw size | Estimated transfer size',
  'chunk-XOGDBNMN.js   | -             | 111.88 kB |                33.84 kB',
  'main-J5AYSNE7.js    | main          |  95.50 kB |                24.19 kB',
  'styles-5INURTSO.css | styles        |   0 bytes |                 0 bytes',
  '',
  '                    | Initial total | 207.38 kB |                58.03 kB',
  '',
  'Lazy chunk files    | Names         |  Raw size | Estimated transfer size',
  'chunk-UPAFTBE2.js   | pedido        | 314 bytes |               314 bytes',
];

export const A25_INITIAL_LAZY: LiveCodeConfig = {
  title: 'Initial chunk files y Lazy chunk files',
  steps: [
    {
      caption: 'Las dos páginas con component: ng build solo muestra Initial chunk files. Todo viaja en main al abrir.',
      files: [RUTAS_JUNTAS],
      active: 'app.routes.ts',
      highlight: [2, 6],
      output: {
        cmd: 'ng build',
        lines: [
          'Initial chunk files | Names         |  Raw size | Estimated transfer size',
          'main-2OYEJF5F.js    | main          | 206.26 kB |                56.33 kB',
          'styles-5INURTSO.css | styles        |   0 bytes |                 0 bytes',
          '',
          '                    | Initial total | 206.26 kB |                56.33 kB',
        ],
      },
    },
    {
      caption: 'Línea 6: Pedido pasa a loadComponent. Aparece «Lazy chunk files» con chunk-UPAFTBE2.js, de nombre pedido.',
      files: [RUTAS_LAZY],
      active: 'app.routes.ts',
      highlight: [5],
      output: { cmd: 'ng build', lines: BUILD_LAZY },
    },
    {
      caption: 'Tu turno: abre la página y toca «Pedido». Abajo, los archivos que pidió el navegador en ese momento (vistos en la pestaña Red).',
      files: [RUTAS_LAZY],
      active: 'app.routes.ts',
      highlight: [5],
      preview: NAV
        + '<div class="%n!==0?cv-oculto%"><p>Pan de bono, almojábana y mantecada.</p><p>Pidió: chunk-XOGDBNMN.js, main-J5AYSNE7.js</p></div>'
        + '<div class="%n!==1?cv-oculto%"><p>Tu pedido está vacío.</p><p>Pidió: chunk-UPAFTBE2.js</p></div>%controles%',
      urls: ['/', '/pedido'],
      controls: [poner('Abrir la página', 0), poner('Tocar «Pedido»', 1)],
    },
  ],
};

// ---------- Tema 3 y 8: budgets ----------
const BUDGETS = (aviso: string, error: string) => f('angular.json',
  '"production": {',
  '  "budgets": [',
  '    {',
  '      "type": "initial",',
  `      "maximumWarning": "${aviso}",`,
  `      "maximumError": "${error}"`,
  '    },',
  '    {',
  '      "type": "anyComponentStyle",',
  '      "maximumWarning": "4kB",',
  '      "maximumError": "8kB"',
  '    }',
  '  ],',
  '  "outputHashing": "all"',
  '},',
);
const COMPLETO = 'Application bundle generation complete. [20.883 seconds]';
const AVISO = '▲ [WARNING] bundle initial exceeded maximum budget. Budget 200.00 kB was not met by 7.38 kB with a total of 207.38 kB.';
const ERROR_BUDGET = '✘ [ERROR] bundle initial exceeded maximum budget. Budget 205.00 kB was not met by 2.38 kB with a total of 207.38 kB.';

export const A25_BUDGETS: LiveCodeConfig = {
  title: 'Budgets: un límite de peso para la aplicación',
  steps: [
    {
      caption: 'Los budgets que trae el proyecto: el código inicial avisa en 500 kB. La tienda pesa 207,38 kB: ng build no dice nada.',
      files: [BUDGETS('500kB', '1MB')],
      active: 'angular.json',
      highlight: [3, 4, 5],
      output: {
        cmd: 'ng build',
        lines: ['                    | Initial total | 207.38 kB |                58.03 kB', '', COMPLETO],
      },
    },
    {
      caption: 'Línea 5: el aviso baja a 200kB. Sale un WARNING amarillo, pero la construcción termina (complete).',
      files: [BUDGETS('200kB', '1MB')],
      active: 'angular.json',
      highlight: [4],
      output: {
        cmd: 'ng build',
        lines: ['                    | Initial total | 207.38 kB |                58.03 kB', '', COMPLETO, '', AVISO],
      },
    },
    {
      caption: 'Se lee así: el límite era 200 kB, la aplicación pesa 207,38 kB y se pasó por 7,38 kB.',
      files: [BUDGETS('200kB', '1MB')],
      active: 'angular.json',
      highlight: [4],
      output: { cmd: 'ng build', lines: [AVISO] },
    },
  ],
};

export const A25_BUDGET_ERROR: LiveCodeConfig = {
  title: 'El error: el código inicial pasó el presupuesto',
  steps: [
    {
      caption: 'Línea 6: maximumError baja a 205kB. La tienda pesa 207,38 kB: la construcción falla (generation failed).',
      files: [BUDGETS('200kB', '205kB')],
      active: 'angular.json',
      highlight: [5],
      output: {
        cmd: 'ng build',
        lines: ['Application bundle generation failed. [20.374 seconds]', '', AVISO, '', ERROR_BUDGET],
      },
    },
    {
      caption: 'La carpeta browser queda vacía: no hay nada que subir. En GitHub Actions, ese paso saldría en rojo.',
      files: [BUDGETS('200kB', '205kB')],
      active: 'angular.json',
      output: { cmd: 'ls dist/mi-primera-app/browser', lines: [] },
    },
    {
      caption: 'Líneas 5 y 6: de vuelta a 500kB y 1MB. ng build termina sin avisos.',
      files: [BUDGETS('500kB', '1MB')],
      active: 'angular.json',
      highlight: [4, 5],
      output: {
        cmd: 'ng build',
        lines: ['                    | Initial total | 207.38 kB |                58.03 kB', '', COMPLETO],
      },
    },
  ],
};

// ---------- Tema 4: entornos ----------
const ENV_VACIO = f('environment.ts', 'export const environment = {};');
const ENV_PROD = f('environment.ts',
  'export const environment = {',
  "  apiUrl: 'https://api.laespiga.co',",
  '};',
);
const ENV_DEV = f('environment.development.ts',
  'export const environment = {',
  "  apiUrl: 'http://localhost:3000',",
  '};',
);
const INICIO = f('inicio.ts',
  "import { Component } from '@angular/core';",
  "import { environment } from '../../environments/environment';",
  '',
  '@Component({',
  "  selector: 'app-inicio',",
  '  template: `',
  '    <p>Pan de bono, almojábana y mantecada.</p>',
  '    <p>Servidor: {{ api }}</p>',
  '  `,',
  '})',
  'export class Inicio {',
  '  api = environment.apiUrl;',
  '}',
);
const GENERAR = {
  cmd: 'ng g environments',
  lines: [
    'CREATE src/environments/environment.ts (31 bytes)',
    'CREATE src/environments/environment.development.ts (31 bytes)',
    'UPDATE angular.json (2152 bytes)',
  ],
};

export const A25_ENVIRONMENTS: LiveCodeConfig = {
  title: 'Entornos: ng g environments y fileReplacements',
  steps: [
    {
      caption: 'ng g environments crea dos archivos con un objeto vacío y cambia angular.json.',
      files: [ENV_VACIO],
      active: 'environment.ts',
      output: GENERAR,
    },
    {
      caption: 'El cambio en angular.json: en development, usar environment.development.ts en lugar de environment.ts.',
      files: [ENV_VACIO, f('angular.json',
        '"development": {',
        '  "optimization": false,',
        '  "extractLicenses": false,',
        '  "sourceMap": true,',
        '  "fileReplacements": [',
        '    {',
        '      "replace": "src/environments/environment.ts",',
        '      "with": "src/environments/environment.development.ts"',
        '    }',
        '  ]',
        '}',
      )],
      active: 'angular.json',
      highlight: [4, 5, 6, 7, 8, 9],
      output: GENERAR,
    },
    {
      caption: 'Los dos archivos con el mismo nombre (apiUrl) y distinto valor. Inicio importa siempre environment.ts. Tu turno: elige el comando.',
      files: [ENV_PROD, ENV_DEV, INICIO],
      active: 'inicio.ts',
      highlight: [1, 7, 11],
      preview: '<p>Pan de bono, almojábana y mantecada.</p>'
        + '<p class="%n!==0?cv-oculto%">Servidor: http://localhost:3000</p>'
        + '<p class="%n!==1?cv-oculto%">Servidor: https://api.laespiga.co</p>%controles%',
      controls: [poner('ng serve (development)', 0), poner('ng build (production)', 1)],
    },
  ],
};

// ---------- Tema 5: Nginx ----------
const NGINX = (respaldo: boolean) => f('nginx.conf',
  'server {',
  '    listen 80;',
  '    root /usr/share/nginx/html;',
  '    index index.html;',
  '',
  '    location / {',
  respaldo ? '        try_files $uri $uri/ /index.html;' : '        try_files $uri $uri/ =404;',
  '    }',
  '}',
);
const PEDIDO = NAV + '<p>Tu pedido está vacío.</p>';
const NO_ENCONTRADO = '<h1>404 Not Found</h1><p>nginx/1.27.5</p>';

export const A25_NGINX: LiveCodeConfig = {
  title: 'Nginx: el 404 al recargar y el respaldo a index.html',
  steps: [
    {
      caption: 'Nginx sin respaldo (=404). Tu turno: abre, toca «Pedido» y recarga. Tocar funciona; recargar da 404.',
      files: [NGINX(false)],
      active: 'nginx.conf',
      highlight: [6],
      preview: '<div class="%n!==0?cv-oculto%">' + NAV + '<p>Pan de bono, almojábana y mantecada.</p></div>'
        + '<div class="%n!==1?cv-oculto%">' + PEDIDO + '</div>'
        + '<div class="%n!==2?cv-oculto%">' + NO_ENCONTRADO + '</div>%controles%',
      urls: ['/', '/pedido', '/pedido'],
      controls: [poner('Abrir la página', 0), poner('Tocar «Pedido»', 1), poner('Recargar (F5)', 2)],
    },
    {
      caption: 'Lo mismo con curl: Nginx busca un archivo llamado pedido, no lo encuentra y responde 404.',
      files: [NGINX(false)],
      active: 'nginx.conf',
      highlight: [6],
      output: {
        cmd: 'curl -i http://localhost:8080/pedido',
        lines: ['HTTP/1.1 404 Not Found', 'Server: nginx/1.27.5', '…', '<center><h1>404 Not Found</h1></center>'],
      },
    },
    {
      caption: 'Línea 7: =404 cambia por /index.html. Ahora /pedido responde 200 con index.html.',
      files: [NGINX(true)],
      active: 'nginx.conf',
      highlight: [6],
      output: {
        cmd: 'curl -i http://localhost:8080/pedido',
        lines: ['HTTP/1.1 200 OK', 'Server: nginx/1.27.5', 'Content-Type: text/html', '…', '<!doctype html>'],
      },
    },
    {
      caption: 'Tu turno: recarga en /pedido. Llega index.html, Angular lee la dirección y muestra «Tu pedido está vacío».',
      files: [NGINX(true)],
      active: 'nginx.conf',
      highlight: [6],
      preview: '<div class="%n!==0?cv-oculto%">' + NAV + '<p>Pan de bono, almojábana y mantecada.</p></div>'
        + '<div class="%n===0?cv-oculto%">' + PEDIDO + '</div>%controles%',
      urls: ['/', '/pedido', '/pedido'],
      controls: [poner('Abrir la página', 0), poner('Tocar «Pedido»', 1), poner('Recargar (F5)', 2)],
    },
  ],
};

// ---------- Tema 6: GitHub Actions ----------
const WF = (...pasos: string[]) => f('.github/workflows/ci.yml',
  'name: CI',
  '',
  'on:',
  '  push:',
  '    branches: [main]',
  '  pull_request:',
  '    branches: [main]',
  '',
  'jobs:',
  '  construir:',
  '    runs-on: ubuntu-latest',
  '    steps:',
  ...pasos,
);
const PASOS_BASE = [
  '      - name: Descargar el código',
  '        uses: actions/checkout@v4',
  '',
  '      - name: Instalar Node.js 22',
  '        uses: actions/setup-node@v4',
  '        with:',
  '          node-version: 22',
];
const PASOS_NPM = [
  '',
  '      - name: Instalar dependencias',
  '        run: npm ci',
  '',
  '      - name: Probar',
  '        run: npm test -- --watch=false',
  '',
  '      - name: Construir',
  '        run: npm run build',
];
const ACT = 'act push -P ubuntu-latest=mirror.gcr.io/library/node:22-bookworm-slim';

export const A25_GITHUB_ACTIONS: LiveCodeConfig = {
  title: 'Un pipeline de GitHub Actions: instalar, probar y construir',
  steps: [
    {
      caption: 'Un workflow con dos pasos: descargar el código e instalar Node 22. Con act corre en tu computador igual que en GitHub.',
      files: [WF(...PASOS_BASE)],
      active: '.github/workflows/ci.yml',
      highlight: [12, 13, 15, 16, 17, 18],
      output: {
        cmd: ACT,
        lines: [
          '[CI/construir] ⭐ Run Main Descargar el código',
          '[CI/construir]   ✅  Success - Main Descargar el código',
          '[CI/construir] ⭐ Run Main Instalar Node.js 22',
          '[CI/construir]   |   node: v22.23.5',
          '[CI/construir]   ✅  Success - Main Instalar Node.js 22',
          '[CI/construir] 🏁  Job succeeded',
        ],
      },
    },
    {
      caption: 'Se agregan tres pasos con los mismos comandos que corres tú: instalar, probar y construir. Todo en verde.',
      files: [WF(...PASOS_BASE, ...PASOS_NPM)],
      active: '.github/workflows/ci.yml',
      output: {
        cmd: ACT,
        lines: [
          '[CI/construir]   ✅  Success - Main Instalar dependencias',
          '[CI/construir]   |  Test Files  1 passed (1)',
          '[CI/construir]   |       Tests  1 passed (1)',
          '[CI/construir]   ✅  Success - Main Probar',
          '[CI/construir]   | Application bundle generation complete.',
          '[CI/construir]   ✅  Success - Main Construir',
          '[CI/construir] 🏁  Job succeeded',
        ],
      },
    },
    {
      caption: 'Alguien cambió el título a «Panadería» y la prueba falla: Probar sale en rojo y Construir ya no corre.',
      files: [WF(...PASOS_BASE, ...PASOS_NPM), f('app.html', '<h1>Panadería</h1>')],
      active: 'app.html',
      output: {
        cmd: ACT,
        lines: [
          "[CI/construir]   | AssertionError: expected 'Panadería' to contain 'Panadería La Espiga'",
          '[CI/construir]   |  Test Files  1 failed (1)',
          '[CI/construir]   ❌  Failure - Main Probar',
          '[CI/construir] 🏁  Job failed',
        ],
      },
    },
  ],
};

// ---------- Tema 7: ng update ----------
const APP_21 = f('app.ts',
  "import { Component, signal } from '@angular/core';",
  '',
  '@Component({',
  "  selector: 'app-root',",
  "  templateUrl: './app.html',",
  '})',
  'export class App {',
  '  cantidad = signal(0);',
  '}',
);
const APP_22 = f('app.ts',
  "import { Component, signal, ChangeDetectionStrategy } from '@angular/core';",
  '',
  '@Component({',
  "  selector: 'app-root',",
  '  changeDetection: ChangeDetectionStrategy.Eager,',
  "  templateUrl: './app.html',",
  '})',
  'export class App {',
  '  cantidad = signal(0);',
  '}',
);
const PANES = '<h1>Panadería La Espiga</h1><p>Panes en el carrito: 0</p>';

export const A25_NG_UPDATE: LiveCodeConfig = {
  title: 'ng update: de Angular 21 a Angular 22',
  steps: [
    {
      caption: 'Una tienda en Angular 21. ng update, sin nada más, solo revisa: dice qué se puede actualizar y con qué comando.',
      files: [APP_21],
      active: 'app.ts',
      output: {
        cmd: 'ng update',
        lines: [
          'We analyzed your package.json, there are some packages to update:',
          '  Name                       Version                  Command to update',
          '  @angular/cli               21.2.32 -> 22.3.0        ng update @angular/cli',
          '  @angular/core              21.2.27 -> 22.3.2        ng update @angular/core',
        ],
      },
    },
    {
      caption: 'Con un cambio sin guardar en git, ng update se niega a empezar.',
      files: [APP_21],
      active: 'app.ts',
      output: {
        cmd: 'ng update @angular/core @angular/cli',
        lines: ['Error: Repository is not clean. Please commit or stash any changes before updating.'],
      },
    },
    {
      caption: 'Con todo guardado (git commit), actualiza las versiones, instala y corre las migraciones. Una cambió app.ts.',
      files: [APP_21],
      active: 'app.ts',
      output: {
        cmd: 'ng update @angular/core @angular/cli',
        lines: [
          'Updating package.json with dependency @angular/core to version 22.3.2...',
          'Updating package.json with dependency @angular/cli to version 22.3.0...',
          '✔ Installing packages',
          '❯ Adds `ChangeDetectionStrategy.Eager` to all components.',
          'UPDATE src/app/app.ts (241 bytes)',
          '  Migration completed (1 file modified).',
        ],
      },
    },
    {
      caption: 'Líneas 1 y 5: la migración agregó changeDetection: ChangeDetectionStrategy.Eager. La página se ve igual.',
      files: [APP_22],
      active: 'app.ts',
      highlight: [0, 4],
      preview: PANES,
    },
  ],
};

// ---------- Tema 8: ESLint y Prettier ----------
// Probado el 14 dic 2026 con angular-eslint 22.8.0, ESLint 10.14 y Prettier 3.10.3 en un proyecto
// de ng new (Angular 22.3): ng add angular-eslint, ng lint con 5 errores reales, ng lint --fix (4)
// y prettier --check / --write sobre un archivo en una sola línea.
const OFERTA_MAL = f('oferta.ts',
  "import { Component } from '@angular/core';",
  '',
  '@Component({',
  "  selector: 'oferta-del-dia',",
  '  template: `<div (click)="ver()">Ver oferta</div>`,',
  '})',
  'export class Oferta {',
  '  datos: any;',
  '  ver() {',
  '    let precio = 2500;',
  '    console.log(precio);',
  '  }',
  '}',
);
const OFERTA_BIEN = f('oferta.ts',
  "import { Component } from '@angular/core';",
  '',
  '@Component({',
  "  selector: 'app-oferta',",
  '  template: `<button (click)="ver()">Ver oferta</button>`,',
  '})',
  'export class Oferta {',
  '  datos?: string;',
  '  ver() {',
  '    const precio = 2500;',
  '    console.log(precio);',
  '  }',
  '}',
);
const AVISO_MAL = f('aviso.ts',
  "import { Component } from '@angular/core';",
  "@Component({selector:'app-aviso',template:`<p>Pan fresco</p>`})",
  'export class Aviso {mensaje="hola"}',
);
const AVISO_BIEN = f('aviso.ts',
  "import { Component } from '@angular/core';",
  "@Component({ selector: 'app-aviso', template: `<p>Pan fresco</p>` })",
  'export class Aviso {',
  "  mensaje = 'hola';",
  '}',
);

export const A25_LINT: LiveCodeConfig = {
  title: 'ESLint revisa, Prettier ordena',
  steps: [
    {
      caption: 'Error típico: compila, pero tiene cinco problemas. ng lint los encuentra todos sin abrir el navegador.',
      files: [OFERTA_MAL],
      active: 'oferta.ts',
      highlight: [3, 4, 7, 9],
      output: {
        cmd: 'ng lint',
        lines: [
          '   4:13  error  The selector should start with one of these prefixes: "app"',
          '   8:10  error  Unexpected any. Specify a different type',
          "  10:9   error  'precio' is never reassigned. Use 'const' instead",
          '   5:14  error  click must be accompanied by either keyup, keydown or keypress event',
          '   5:14  error  Elements with interaction handlers must be focusable',
          '✖ 5 problems (5 errors, 0 warnings)',
        ],
      },
    },
    {
      caption: 'Solución: prefijo app (línea 4), un button (línea 5), un tipo real (línea 8) y const (línea 10, eso lo hizo ng lint --fix).',
      files: [OFERTA_BIEN],
      active: 'oferta.ts',
      highlight: [3, 4, 7, 9],
      output: { cmd: 'ng lint', lines: ['Linting "mi-primera-app"...', 'All files pass linting.'] },
    },
    {
      caption: 'Prettier no busca errores: ordena. Este archivo funciona, pero está todo apretado y con comillas dobles.',
      files: [AVISO_MAL],
      active: 'aviso.ts',
      highlight: [1, 2],
      output: {
        cmd: 'npx prettier --check src/app/aviso.ts',
        lines: ['Checking formatting...', '[warn] src/app/aviso.ts', '[warn] Code style issues found in the above file. Run Prettier with --write to fix.'],
      },
    },
    {
      caption: 'Con --write queda como dice .prettierrc: espacios, una propiedad por línea y comillas simples (línea 4).',
      files: [AVISO_BIEN],
      active: 'aviso.ts',
      highlight: [1, 2, 3],
      output: { cmd: 'npx prettier --check src/app/aviso.ts', lines: ['Checking formatting...', 'All matched files use Prettier code style!'] },
    },
  ],
};
