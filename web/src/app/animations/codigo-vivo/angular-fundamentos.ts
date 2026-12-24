import { LiveCodeConfig, LiveFile, TERMINAL } from './codigo-vivo-model';

// Fundamentos del ecosistema (capítulos 0 y 3 de Angular). Todo copiado de lo que dieron las
// herramientas el 8 dic 2026: Node 22.23.5 con npm 10.9.9 y Angular CLI 22.3.0 en Linux
// (`ng version`, `ng new` con sus tres preguntas y la lista CREATE, `npm start`, `ng build`,
// `ng generate --dry-run`, `ls` del proyecto, el error NG05104 de un selector sin etiqueta, el
// NG0201 al quitar provideRouter y un proyecto con NgModule que compila en Angular 22.3).
// A la izquierda va lo que se escribe; a la derecha, lo que responde la terminal o la página.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });
const BIENVENIDA = '<div class="cv-h1">Hello, mi-primera-app</div><p>Congratulations! Your app is running. 🎉</p>';
const H1 = '<h1>Panadería La Espiga</h1>';

// ---------- Capítulo 0 ----------

const NG_VERSION = ['', 'Angular CLI       : 22.3.0', 'Node.js           : 22.23.5', 'Package Manager   : npm 10.9.9', 'Operating System  : linux x64'];

export const NG_NODE: LiveCodeConfig = {
  title: 'Node.js y npm en la terminal',
  steps: [
    {
      caption: 'Escribe node -v y Enter. La terminal responde v22.23.5: Node.js está instalado.',
      files: [f(TERMINAL, '$ node -v')],
      active: TERMINAL,
      output: { cmd: 'node -v', lines: ['v22.23.5'] },
    },
    {
      caption: 'Línea 2: npm -v. npm vino con Node.js y responde 10.9.9.',
      files: [f(TERMINAL, '$ node -v', '$ npm -v')],
      active: TERMINAL,
      output: { cmd: 'npm -v', lines: ['10.9.9'] },
    },
    {
      caption: 'Línea 3 instala el comando ng para todo el computador (-g). Línea 4: ng version lo confirma, Angular CLI 22.3.0.',
      files: [f(TERMINAL, '$ node -v', '$ npm -v', '$ npm install -g @angular/cli', '$ ng version')],
      active: TERMINAL,
      output: { cmd: 'ng version', lines: NG_VERSION },
    },
    {
      caption: 'Si la terminal estaba abierta desde antes de instalar Node.js, no lo encuentra. Ciérrala, ábrela otra vez y repite node -v.',
      files: [f(TERMINAL, '$ node -v')],
      active: TERMINAL,
      output: { cmd: 'node -v', lines: ['bash: node: command not found'] },
    },
  ],
};

/** Capítulo 0, tema 2: la terminal integrada de VS Code. */
export const A00_VSCODE: LiveCodeConfig = {
  title: 'La terminal de VS Code',
  steps: [
    {
      caption: 'En VS Code, menú Terminal → New Terminal. Abajo se abre la terminal; escribe node -v y responde la versión.',
      files: [f(TERMINAL, '$ node -v')],
      active: TERMINAL,
      output: { cmd: 'node -v', lines: ['v22.23.5'] },
    },
    {
      caption: 'Con la carpeta mi-primera-app abierta (File → Open Folder), ls muestra lo que hay en el proyecto.',
      files: [f(TERMINAL, '$ node -v', '$ ls')],
      active: TERMINAL,
      output: { cmd: 'ls', lines: ['README.md     node_modules  public  tsconfig.app.json  tsconfig.spec.json', 'angular.json  package.json  src     tsconfig.json'] },
    },
    {
      caption: 'Línea 3: ls .vscode. El proyecto trae una carpeta con ajustes para VS Code.',
      files: [f(TERMINAL, '$ node -v', '$ ls', '$ ls .vscode')],
      active: TERMINAL,
      output: { cmd: 'ls .vscode', lines: ['extensions.json  launch.json  tasks.json'] },
    },
    {
      caption: 'Línea 4: extensions.json recomienda angular.ng-template, la extensión Angular Language Service. Por eso VS Code te sugiere instalarla.',
      files: [f(TERMINAL, '$ node -v', '$ ls', '$ ls .vscode', '$ cat .vscode/extensions.json')],
      active: TERMINAL,
      output: { cmd: 'cat .vscode/extensions.json', lines: ['{', '  // For more information, visit: https://go.microsoft.com/fwlink/?linkid=827846', '  "recommendations": ["angular.ng-template"]', '}'] },
    },
  ],
};

const PREGUNTA_CSS = [
  '? Which stylesheet system would you like to use?',
  '> CSS             [ https://developer.mozilla.org/docs/Web/CSS ]',
  '  Tailwind CSS    [ https://tailwindcss.com ]',
  '  Sass (SCSS)     [ https://sass-lang.com/documentation/syntax#scss ]',
  '  Sass (Indented) [ https://sass-lang.com/documentation/syntax#the-indented-syntax ]',
];
const RESP_CSS = '√ Which stylesheet system would you like to use? CSS             [ https://developer.mozilla.org/docs/Web/CSS ]';
const PREGUNTA_SSR = '? Do you want to enable Server-Side Rendering (SSR) and Static Site Generation (SSG/Prerendering)? (y/N)';
const RESP_SSR = '√ Do you want to enable Server-Side Rendering (SSR) and Static Site Generation (SSG/Prerendering)? No';
const PREGUNTA_IA = [
  '? Which AI tools should Angular integrate with? https://angular.dev/ai/develop-with-ai',
  '>(*) None',
  ' ( ) Claude Code   [ `CLAUDE.md` + Angular MCP server config ]',
  ' ( ) Cursor        [ `AGENTS.md` + Angular MCP server config ]',
  ' ( ) Gemini CLI    [ `GEMINI.md` + Angular MCP server config ]',
  ' ( ) Open AI Codex [ `AGENTS.md` + Angular MCP server config ]',
  ' ( ) VSCode        [ `AGENTS.md` + Angular MCP server config ]',
];
const RESP_IA = '√ Which AI tools should Angular integrate with? https://angular.dev/ai/develop-with-ai None';
const CREATE = [
  'CREATE mi-primera-app/.prettierrc (161 bytes)',
  'CREATE mi-primera-app/README.md (1465 bytes)',
  'CREATE mi-primera-app/.editorconfig (314 bytes)',
  'CREATE mi-primera-app/.gitignore (622 bytes)',
  'CREATE mi-primera-app/angular.json (1927 bytes)',
  'CREATE mi-primera-app/package.json (789 bytes)',
  'CREATE mi-primera-app/tsconfig.json (908 bytes)',
  'CREATE mi-primera-app/tsconfig.app.json (398 bytes)',
  'CREATE mi-primera-app/tsconfig.spec.json (409 bytes)',
  'CREATE mi-primera-app/.vscode/extensions.json (130 bytes)',
  'CREATE mi-primera-app/.vscode/launch.json (470 bytes)',
  'CREATE mi-primera-app/.vscode/tasks.json (978 bytes)',
  'CREATE mi-primera-app/src/main.ts (222 bytes)',
  'CREATE mi-primera-app/src/index.html (298 bytes)',
  'CREATE mi-primera-app/src/styles.css (80 bytes)',
  'CREATE mi-primera-app/src/app/app.css (0 bytes)',
  'CREATE mi-primera-app/src/app/app.spec.ts (688 bytes)',
  'CREATE mi-primera-app/src/app/app.ts (297 bytes)',
  'CREATE mi-primera-app/src/app/app.html (20144 bytes)',
  'CREATE mi-primera-app/src/app/app.config.ts (312 bytes)',
  'CREATE mi-primera-app/src/app/app.routes.ts (77 bytes)',
  'CREATE mi-primera-app/public/favicon.ico (15086 bytes)',
  '✔ Packages installed successfully.',
];
const NPM_START = ['', '> mi-primera-app@0.0.0 start', '> ng serve', '', '✔ Building...', 'Initial chunk files | Names         | Raw size', 'main.js             | main          | 48.04 kB |', 'styles.css          | styles        | 95 bytes |', '', '                    | Initial total | 48.14 kB', '', 'Application bundle generation complete. [17.215 seconds]', '', 'Watch mode enabled. Watching for file changes...', 'NOTE: Raw file sizes do not reflect development server per-request transformations.', '  ➜  Local:   http://localhost:4200/'];

export const NG_NEW_PREGUNTAS: LiveCodeConfig = {
  title: 'Las tres preguntas de ng new',
  steps: [
    {
      caption: 'ng new mi-primera-app crea el proyecto. Primero pregunta cómo escribir los estilos: CSS ya viene marcado, Enter lo acepta.',
      files: [f(TERMINAL, '$ ng new mi-primera-app')],
      active: TERMINAL,
      output: { cmd: 'ng new mi-primera-app', lines: PREGUNTA_CSS },
    },
    {
      caption: 'Respondiste CSS (√). Ahora pregunta por SSR, la página armada en el servidor. La N mayúscula dice que No es lo que va por defecto: Enter.',
      files: [f(TERMINAL, '$ ng new mi-primera-app', '(Enter)')],
      active: TERMINAL,
      output: { cmd: 'ng new mi-primera-app', lines: [RESP_CSS, PREGUNTA_SSR] },
    },
    {
      caption: 'Por último, qué asistentes de IA configurar. Viene marcado None (ninguno): Enter.',
      files: [f(TERMINAL, '$ ng new mi-primera-app', '(Enter)', '(Enter)')],
      active: TERMINAL,
      output: { cmd: 'ng new mi-primera-app', lines: [RESP_CSS, RESP_SSR, ...PREGUNTA_IA] },
    },
    {
      caption: 'Con las tres respuestas crea 22 archivos (CREATE) e instala los paquetes. La primera vez tarda uno o dos minutos.',
      files: [f(TERMINAL, '$ ng new mi-primera-app', '(Enter)', '(Enter)', '(Enter)')],
      active: TERMINAL,
      output: { cmd: 'ng new mi-primera-app', lines: [RESP_IA, ...CREATE] },
    },
    {
      caption: 'cd entra a la carpeta y npm start enciende el servidor. Abre http://localhost:4200/: esta es tu aplicación.',
      files: [f(TERMINAL, '$ cd mi-primera-app', '$ npm start')],
      active: TERMINAL,
      preview: BIENVENIDA,
    },
  ],
};

// ---------- Capítulo 3 ----------

const PACKAGE_JSON = f('package.json',
  '{',
  '  "name": "mi-primera-app",',
  '  "version": "0.0.0",',
  '  "scripts": {',
  '    "ng": "ng",',
  '    "start": "ng serve",',
  '    "build": "ng build",',
  '    "watch": "ng build --watch --configuration development",',
  '    "test": "ng test"',
  '  },',
  '  "private": true,',
  '  "dependencies": {',
  '    "@angular/core": "^22.3.0",',
  '    "@angular/router": "^22.3.0"',
  '  }',
  '}',
);
const ANGULAR_JSON = f('angular.json',
  '"build": {',
  '  "builder": "@angular/build:application",',
  '  "options": {',
  '    "browser": "src/main.ts",',
  '    "tsConfig": "tsconfig.app.json",',
  '    "assets": [',
  '      {',
  '        "glob": "**/*",',
  '        "input": "public"',
  '      }',
  '    ],',
  '    "styles": ["src/styles.css"]',
  '  }',
  '}',
);

export const NG_ESTRUCTURA: LiveCodeConfig = {
  title: 'Anatomía de un proyecto Angular',
  steps: [
    {
      caption: 'Dentro de mi-primera-app, ls lista la raíz: archivos de configuración, src/ (tu código), public/ y node_modules/ (los paquetes).',
      files: [f(TERMINAL, '$ ls')],
      active: TERMINAL,
      output: { cmd: 'ls', lines: ['README.md     node_modules  public  tsconfig.app.json  tsconfig.spec.json', 'angular.json  package.json  src     tsconfig.json'] },
    },
    {
      caption: 'Línea 2: ls src src/app. En src/ está la página (index.html) y la entrada (main.ts); en src/app/, el componente App.',
      files: [f(TERMINAL, '$ ls', '$ ls src src/app')],
      active: TERMINAL,
      output: { cmd: 'ls src src/app', lines: ['src:', 'app  index.html  main.ts  styles.css', '', 'src/app:', 'app.config.ts  app.css  app.html  app.routes.ts  app.spec.ts  app.ts'] },
    },
    {
      caption: 'package.json, línea 6: "start": "ng serve". Por eso npm start enciende el servidor de desarrollo.',
      files: [PACKAGE_JSON],
      active: 'package.json',
      highlight: [5],
      output: { cmd: 'npm start', lines: NPM_START },
    },
    {
      caption: 'angular.json es la lista de instrucciones para armar el proyecto: por dónde empieza (src/main.ts), qué carpeta se copia sin cambios (assets: public/) y qué estilos usa.',
      files: [PACKAGE_JSON, ANGULAR_JSON],
      active: 'angular.json',
      highlight: [3, 8, 11],
      output: { cmd: 'ng build', lines: ['✔ Building...', 'Initial chunk files | Names         |  Raw size | Estimated transfer size', 'main-UWUMHGOR.js    | main          | 191.78 kB |                52.19 kB', 'styles-5INURTSO.css | styles        |   0 bytes |                 0 bytes', '', 'Application bundle generation complete.'] },
    },
    {
      caption: 'Por esa línea «assets», un archivo que pongas en public/ (un ícono, un logo, este horario) se abre en el navegador sin programar nada: localhost:4200/horario.txt.',
      files: [ANGULAR_JSON, f('public/horario.txt', 'Horario: de 6 a. m. a 8 p. m.')],
      active: 'public/horario.txt',
      highlight: [0],
      preview: '<p>Horario: de 6 a. m. a 8 p. m.</p>',
      urls: ['/horario.txt'],
    },
  ],
};

const index = (etiqueta: string) => f('index.html', '<!doctype html>', '<html lang="en">', '<head>', '  <meta charset="utf-8">', '  <title>MiPrimeraApp</title>', '  <base href="/">', '</head>', '<body>', `  <${etiqueta}></${etiqueta}>`, '</body>', '</html>');
const MAIN = f('main.ts', "import { bootstrapApplication } from '@angular/platform-browser';", "import { appConfig } from './app/app.config';", "import { App } from './app/app';", '', 'bootstrapApplication(App, appConfig)', '  .catch((err) => console.error(err));');
const appTs = (selector: string) => f('app.ts', "import { Component, signal } from '@angular/core';", "import { RouterOutlet } from '@angular/router';", '', '@Component({', '  imports: [RouterOutlet],', `  selector: '${selector}',`, "  styleUrl: './app.css',", "  templateUrl: './app.html',", '})', 'export class App {', "  protected readonly title = signal('mi-primera-app');", '}');
const APP_HTML = f('app.html', '<h1>Panadería La Espiga</h1>', '<router-outlet />');

export const NG_ARRANQUE: LiveCodeConfig = {
  title: 'Cómo arranca una aplicación Angular',
  steps: [
    {
      caption: 'index.html tiene la etiqueta vacía <app-root> (línea 9). main.ts arranca App, y App se dibuja ahí con lo que dice app.html.',
      files: [index('app-root'), MAIN, appTs('app-root'), APP_HTML],
      active: 'index.html',
      highlight: [8],
      preview: H1,
    },
    {
      caption: 'main.ts, línea 5: bootstrapApplication(App, appConfig). Así empieza todo: arranca el componente App con su configuración.',
      files: [index('app-root'), MAIN, appTs('app-root'), APP_HTML],
      active: 'main.ts',
      highlight: [4],
      preview: H1,
    },
    {
      caption: 'app.ts, línea 6: el selector pasa de app-root a app-tienda. index.html no tiene esa etiqueta: la página queda en blanco y la consola muestra NG05104.',
      files: [index('app-root'), MAIN, appTs('app-tienda'), APP_HTML],
      active: 'app.ts',
      highlight: [5],
      previewError: 'NG05104: The selector "app-tienda" did not match any elements',
    },
    {
      caption: 'index.html, línea 9: la etiqueta ahora es <app-tienda>. Selector y etiqueta coinciden y la página vuelve.',
      files: [index('app-tienda'), MAIN, appTs('app-tienda'), APP_HTML],
      active: 'index.html',
      highlight: [8],
      preview: H1,
    },
  ],
};

const CFG_BASE = ["import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';", "import { provideRouter } from '@angular/router';", "import { routes } from './app.routes';"];
const CFG_LOCALE = ["import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';", "import { provideRouter } from '@angular/router';", "import { routes } from './app.routes';"];
const CFG_REGISTRO = ["import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';", "import { registerLocaleData } from '@angular/common';", "import localeEsCo from '@angular/common/locales/es-CO';", "import { provideRouter } from '@angular/router';", "import { routes } from './app.routes';", '', 'registerLocaleData(localeEsCo);'];
const config = (top: string[], extra: string[]) => f('app.config.ts', ...top, '', 'export const appConfig: ApplicationConfig = {', '  providers: [', '    provideBrowserGlobalErrorListeners(),', `    provideRouter(routes)${extra.length ? ',' : ''}`, ...extra, '  ]', '};');
const LOCALE = ["    { provide: LOCALE_ID, useValue: 'es-CO' }"];
const APP_PRECIO = f('app.ts', "import { Component } from '@angular/core';", "import { CurrencyPipe } from '@angular/common';", '', '@Component({', '  imports: [CurrencyPipe],', "  selector: 'app-root',", "  styleUrl: './app.css',", "  templateUrl: './app.html',", '})', 'export class App {', '  precio = 2500;', '}');
const HTML_PRECIO = f('app.html', '<h1>Panadería La Espiga</h1>', "<p>Pan de bono: {{ precio | currency: 'COP' }}</p>");

/** Capítulo 3, tema 3: app.config.ts y los providers. */
export const A03_APP_CONFIG: LiveCodeConfig = {
  title: 'app.config.ts: los providers de toda la aplicación',
  steps: [
    {
      caption: 'app.config.ts como lo crea ng new, con dos providers. La página muestra el precio al estilo de Estados Unidos: COP2,500.00.',
      files: [config(CFG_BASE, []), APP_PRECIO, HTML_PRECIO],
      active: 'app.config.ts',
      highlight: [6, 7],
      preview: H1 + '<p>Pan de bono: COP2,500.00</p>',
    },
    {
      caption: 'Línea 9: un provider nuevo, LOCALE_ID con es-CO (idioma de Colombia). Compila, pero falta registrar ese idioma: la consola muestra NG0701.',
      files: [config(CFG_LOCALE, LOCALE), APP_PRECIO, HTML_PRECIO],
      active: 'app.config.ts',
      highlight: [8],
      previewError: 'NG0701: Missing locale data for the locale "es-CO".',
    },
    {
      caption: 'Líneas 2, 3 y 7: se importan y se registran los datos de es-CO. Ahora el precio sale como en Colombia: $ 2.500,00.',
      files: [config(CFG_REGISTRO, LOCALE), APP_PRECIO, HTML_PRECIO],
      active: 'app.config.ts',
      highlight: [1, 2, 6],
      preview: H1 + '<p>Pan de bono: $ 2.500,00</p>',
    },
  ],
};

const SALUDO_TS = f('saludo/saludo.ts', "import { Component } from '@angular/core';", '', '@Component({', '  imports: [],', "  selector: 'app-saludo',", "  styleUrl: './saludo.css',", "  templateUrl: './saludo.html',", '})', 'export class Saludo {}');
const SALUDO_CREATE = ['CREATE src/app/saludo/saludo.css (0 bytes)', 'CREATE src/app/saludo/saludo.spec.ts (532 bytes)', 'CREATE src/app/saludo/saludo.ts (185 bytes)', 'CREATE src/app/saludo/saludo.html (21 bytes)'];

export const NG_GENERATE: LiveCodeConfig = {
  title: 'ng generate: los archivos que crea cada esquema',
  steps: [
    {
      caption: 'ng g c saludo (ng generate component) crea la carpeta src/app/saludo con 4 archivos: la clase, su HTML, su CSS y su prueba.',
      files: [f(TERMINAL, '$ ng g c saludo')],
      active: TERMINAL,
      output: { cmd: 'ng g c saludo', lines: SALUDO_CREATE },
    },
    {
      caption: 'Este es saludo.ts tal como lo generó: ya trae @Component con su selector, app-saludo.',
      files: [f(TERMINAL, '$ ng g c saludo'), SALUDO_TS],
      active: 'saludo/saludo.ts',
      highlight: [4],
      output: { cmd: 'ng g c saludo', lines: SALUDO_CREATE },
    },
    {
      caption: 'Línea 2: ng g s carrito crea un servicio. Cada esquema crea su propio tipo de archivo.',
      files: [f(TERMINAL, '$ ng g c saludo', '$ ng g s carrito')],
      active: TERMINAL,
      output: { cmd: 'ng g s carrito', lines: ['CREATE src/app/carrito.spec.ts (325 bytes)', 'CREATE src/app/carrito.ts (78 bytes)'] },
    },
    {
      caption: 'Línea 3: con --dry-run muestra lo que crearía y no crea nada. Aquí, una carpeta paginas/inicio.',
      files: [f(TERMINAL, '$ ng g c saludo', '$ ng g s carrito', '$ ng g c paginas/inicio --dry-run')],
      active: TERMINAL,
      output: { cmd: 'ng g c paginas/inicio --dry-run', lines: ['CREATE src/app/paginas/inicio/inicio.css (0 bytes)', 'CREATE src/app/paginas/inicio/inicio.spec.ts (532 bytes)', 'CREATE src/app/paginas/inicio/inicio.ts (185 bytes)', 'CREATE src/app/paginas/inicio/inicio.html (21 bytes)', '', 'NOTE: The "--dry-run" option means no changes were made.'] },
    },
  ],
};

const appStandalone = (imports: string, conImport: boolean) => f('app.ts',
  "import { Component } from '@angular/core';",
  ...(conImport ? ["import { Saludo } from './saludo/saludo';"] : []),
  '',
  '@Component({',
  `  imports: [${imports}],`,
  "  selector: 'app-root',",
  "  styleUrl: './app.css',",
  "  templateUrl: './app.html',",
  '})',
  'export class App {}',
);
const APP_SALUDO_HTML = f('app.html', '<h1>Panadería La Espiga</h1>', '<app-saludo />');
const SALUDO = H1 + '<p>saludo works!</p>';

export const NG_STANDALONE: LiveCodeConfig = {
  title: 'Standalone: cada componente dice lo que usa',
  steps: [
    {
      caption: 'App es standalone: en su propio imports (línea 5) dice que usa Saludo. Por eso <app-saludo /> funciona en app.html.',
      files: [appStandalone('Saludo', true), APP_SALUDO_HTML, SALUDO_TS],
      active: 'app.ts',
      highlight: [1, 4],
      preview: SALUDO,
    },
    {
      caption: 'Línea 4: imports queda vacío. App ya no sabe qué es <app-saludo> y la página no se construye.',
      files: [appStandalone('', false), APP_SALUDO_HTML, SALUDO_TS],
      active: 'app.ts',
      highlight: [3],
      previewError: "NG8001: 'app-saludo' is not a known element",
    },
    {
      caption: 'La forma antigua: un NgModule declara App y Saludo juntos, y main.ts arranca el módulo. Angular 22.3 la sigue construyendo y la página es la misma.',
      files: [
        f('app.module.ts', "import { NgModule } from '@angular/core';", "import { BrowserModule } from '@angular/platform-browser';", "import { App } from './app';", "import { Saludo } from './saludo/saludo';", '', '@NgModule({', '  declarations: [App, Saludo],', '  imports: [BrowserModule],', '  bootstrap: [App],', '})', 'export class AppModule {}'),
        f('main.ts', "import { platformBrowser } from '@angular/platform-browser';", "import { AppModule } from './app/app.module';", '', 'platformBrowser().bootstrapModule(AppModule)', '  .catch((err) => console.error(err));'),
        APP_SALUDO_HTML,
      ],
      active: 'app.module.ts',
      highlight: [5, 6, 7, 8, 9],
      preview: SALUDO,
    },
  ],
};
