# Módulo 0: Preparar el entorno: Node.js, Angular CLI y VS Code

**Objetivo:** dejar listo tu computador para programar en Angular: Node.js y npm, Visual Studio Code con su terminal, la Angular CLI y tu primera aplicación funcionando en el navegador.

En cada ejemplo ves, en orden, lo que haces y lo que responde la terminal. En tu computador los números de versión pueden ser más nuevos y el tiempo de cada comando cambia.

**Sigues con:** [Módulo 1: JavaScript moderno (ES2022+)](/curso/angular/1).

## Antes de empezar

Vas a instalar tres cosas, en este orden, y cada una se explica en su tema: **Node.js** (ejecuta las herramientas), **VS Code** (donde escribes el código) y la **Angular CLI** (crea y arranca el proyecto). Con ellas creas tu primera aplicación en el tema 4. No necesitas saber programar para hacer este capítulo.

## Aprende construyendo

### Tema 1: Node.js y npm · Fundamentos · 15 min

#### Explicación

**Node.js** ejecuta JavaScript fuera del navegador; las herramientas de Angular funcionan sobre él. **npm** (Node Package Manager) viene incluido y descarga **paquetes**, que son programas ya hechos, como Angular. Se instala la versión **LTS** (soporte de largo plazo), la más estable.

Una **terminal** es la ventana donde se escriben comandos: en Windows se llama PowerShell; en macOS y Linux, Terminal. En los ejemplos, la línea que empieza con `$` es lo que tú escribes (sin el `$`); lo de abajo es lo que responde.

#### Ejemplos

```animacion
ng-node
```

**Ejemplo 1 · Instalar Node.js y comprobarlo**

Instalas Node.js y le preguntas a la terminal qué versión quedó.

1. Entra a nodejs.org y descarga la versión marcada **LTS** para tu sistema (Windows, macOS o Linux).
2. Instálala como cualquier programa: siguiente, siguiente, finalizar. npm se instala con ella.
3. Abre una terminal nueva (si ya tenías una abierta, ciérrala primero).
4. Escribe `node -v` y presiona Enter; después, `npm -v` y Enter.

```salida
$ node -v
v22.23.5
$ npm -v
10.9.9
```

Si ves dos números, quedó instalado. Angular 22 pide Node.js 22.22.3 o más nuevo dentro de la 22, o 24.15 o más nuevo dentro de la 24.

**Ejemplo 2 · Actualizar npm antes de seguir**

Node.js 22 trae npm 10, y esa versión tiene un error que impide instalar algunos proyectos, por ejemplo los de Angular 21. Está corregido en npm 11, así que lo actualizas de una vez:

1. Escribe `npm install -g npm@11` y espera.
2. Escribe `npm -v`.

```salida
$ npm -v
11.21.3
```

Si sale 11 o más, sigue. Si tu Node.js es el 24, ya traía npm 11 y no cambia nada.

#### Comprueba que funciona

1. Abre una terminal nueva, escribe `node -v` y presiona Enter. Debes ver: un número de versión que empieza con `v22` o `v24`, como `v22.23.5`.

2. **Rompe y comprueba · 2 min:** escribe `node -V`, con la V en mayúscula, y presiona Enter. Debes ver: `node: bad option: -V`. Node.js sí está instalado (respondió), pero las opciones distinguen mayúsculas de minúsculas. Vuelve a escribir `node -v`, en minúscula, y debe salir otra vez el número de versión.

**Si no ves eso:** `npm install -g` responde `EACCES` (en macOS o Linux) → tu usuario no puede escribir en esa carpeta; repite el comando con `sudo` delante. `npm -v` sigue en 10 después de actualizar → abre una terminal nueva.

Sale `command not found` (o el aviso de Windows de que no reconoce `node`) → la terminal se abrió antes de instalar; ciérrala, ábrela de nuevo y repite. Si sigue igual, reinstala Node.js y reinicia el computador. Sale un número que empieza con `v18` o `v20` → tienes un Node.js viejo; instala la versión LTS de nodejs.org.

### Tema 2: Visual Studio Code y su terminal · Fundamentos · 10 min

#### Explicación

Aquí solo instalas el editor; la extensión de Angular se agrega en el tema 4, cuando ya exista un proyecto. Un **editor de código** es un programa para escribir código con colores, ayudas y avisos de errores; no se usa el Bloc de notas. **Visual Studio Code** (VS Code) es el más usado con Angular y trae una **terminal integrada**: la misma terminal, pero dentro del editor, abajo.

#### Ejemplos

```animacion
a00-vscode
```

**Ejemplo 1 · Instalar VS Code y usar su terminal**

Abres la terminal de VS Code y compruebas que ve a Node.js.

1. Descarga Visual Studio Code de code.visualstudio.com e instálalo.
2. Ábrelo y usa el menú **Terminal → New Terminal**. Abajo aparece la terminal.
3. Escribe `node -v` y presiona Enter.

```salida
$ node -v
v22.23.5
```

Es la misma respuesta del tema 1: la terminal de VS Code es una terminal normal.

#### Comprueba que funciona

La terminal siempre está «parada» en una carpeta, y los comandos actúan sobre ella. Lo vas a necesitar para entrar a tu proyecto.

1. En la terminal de VS Code escribe `pwd` y presiona Enter. Debes ver: la ruta de la carpeta donde estás, por ejemplo `/Users/ana` en Mac o `C:\Users\ana` en Windows.
2. Escribe `cd Documents` para entrar a la carpeta Documentos y repite `pwd`. Debes ver: la misma ruta terminada en `Documents`.
3. **Rompe y comprueba · 2 min:** escribe `cd carpeta-que-no-existe`. Debes ver un aviso de que esa carpeta no existe, y `pwd` sigue mostrando la de antes. `cd` significa «cambiar de carpeta» y solo entra a carpetas que ya existen. Con `cd ..` vuelves a la carpeta de arriba.

**Si no ves eso:** `node` funciona en la terminal normal pero no en la de VS Code → VS Code estaba abierto cuando instalaste Node.js; ciérralo del todo y ábrelo otra vez.

### Tema 3: Angular CLI · Fundamentos · 10 min

#### Explicación

La **Angular CLI** (interfaz de línea de comandos) es el comando `ng`: crea proyectos, genera piezas, arranca el servidor de desarrollo y construye para publicar. Se instala una vez por computador con npm, de forma **global** (`-g`), para usarla desde cualquier carpeta.

#### Ejemplos

```animacion
ng-instalar
```

**Ejemplo 1 · Instalar la CLI y comprobarla**

Instalas el comando `ng` y le pides su versión.

1. En la terminal escribe `npm install -g @angular/cli` y espera a que termine (puede tardar un par de minutos).
2. Escribe `ng version`.

```salida
$ ng version
     _                      _                 ____ _     ___
    / \   _ __   __ _ _   _| | __ _ _ __     / ___| |   |_ _|
   / △ \ | '_ \ / _` | | | | |/ _` | '__|   | |   | |    | |
  / ___ \| | | | (_| | |_| | | (_| | |      | |___| |___ | |
 /_/   \_\_| |_|\__, |\__,_|_|\__,_|_|       \____|_____|___|
                |___/

Angular CLI       : 22.3.0
Node.js           : 22.23.5
Package Manager   : npm 11.21.3
Operating System  : linux x64
```

El dibujo dice «Angular CLI». Debajo están la versión de la CLI, la de Node.js y la de npm.

**Ejemplo 2 · Si PowerShell bloquea `ng` (solo Windows)**

En Windows, PowerShell puede negarse a ejecutar `ng`. El mensaje es `ng.ps1 cannot be loaded because running scripts is disabled on this system` (en español, «la ejecución de scripts está deshabilitada en este sistema»). Se arregla una sola vez:

1. En PowerShell escribe `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` y confirma.
2. Cierra la terminal y ábrela de nuevo.
3. Repite `ng version`: debe verse como en el ejemplo 1.

#### Comprueba que funciona

1. En la salida de `ng version`, la línea `Angular CLI` debe empezar por 22.
2. **Rompe y comprueba · 2 min:** escribe `ng versoin` (con las letras cambiadas). Debes ver: `Error: Unknown argument: versoin`. El comando `ng` sí existe; lo que no reconoce es la palabra que le pasaste. Vuelve a escribir `ng version` bien y debe salir otra vez el dibujo «Angular CLI».

**Si la versión es 21 o menor:** en tu computador quedó otra CLI instalada antes, y la terminal encuentra esa primero. Míralas con `which -a ng` (en PowerShell, `where.exe ng`, con el `.exe`: `where` solo no muestra nada): sale una línea por cada una. Mientras tanto puedes seguir sin quitar nada: escribe `npx @angular/cli@22` en lugar de `ng`, por ejemplo `npx @angular/cli@22 new mi-primera-app`. Dentro de un proyecto, `ng` usa la versión de ese proyecto.

**Si no ves eso:** la terminal no reconoce `ng` → la instalación no terminó o la terminal es anterior a ella; repite `npm install -g @angular/cli`, espera a que acabe y abre una terminal nueva. En Windows sale que `ng.ps1` no se puede cargar → haz el ejemplo 2.

### Tema 4: Crear y arrancar tu aplicación · Fundamentos · 20 min

#### Explicación

`ng new` crea un **proyecto** (también llamado **workspace**): una carpeta con todos los archivos de una aplicación Angular y sus paquetes. Antes hace tres preguntas. `npm start` arranca el **servidor de desarrollo** en `http://localhost:4200`, que vuelve a construir la página cada vez que guardas.

#### Ejemplos

```animacion
ng-new-preguntas
```

![Captura real: la página de bienvenida de mi-primera-app con Angular 22, abierta en http://localhost:4200/ después de npm start](./figures/m00-app-bienvenida.png)

**Ejemplo 1 · Crear el proyecto**

Creas la aplicación `mi-primera-app` respondiendo Enter a las tres preguntas.

1. En la terminal, ve a la carpeta donde guardas tus proyectos (por ejemplo, `cd Documents`).
2. Escribe `ng new mi-primera-app`.
3. La primera vez que usas `ng` puede salir una pregunta en inglés que empieza por `Would you like to share pseudonymous usage data`: ofrece enviar a Google datos de uso. Es opcional; responde `N` y Enter. No cambia nada del curso.
4. A cada una de las otras tres preguntas, presiona Enter. Esto es lo que preguntan:

| Pregunta | Qué significa | Con Enter queda |
| --- | --- | --- |
| Stylesheet system | El lenguaje de los **estilos**: colores, tamaños y posiciones | CSS, el normal del navegador |
| Server-Side Rendering (SSR) | Armar la página en un servidor antes de enviarla | No; se ve en un capítulo posterior |
| AI tools | Archivos de ayuda para asistentes de inteligencia artificial | Ninguno |

```salida
$ ng new mi-primera-app
√ Which stylesheet system would you like to use? CSS             [ https://developer.mozilla.org/docs/Web/CSS ]
√ Do you want to enable Server-Side Rendering (SSR) and Static Site Generation (SSG/Prerendering)? No
√ Which AI tools should Angular integrate with? https://angular.dev/ai/develop-with-ai None
CREATE mi-primera-app/.prettierrc (161 bytes)
CREATE mi-primera-app/README.md (1465 bytes)
CREATE mi-primera-app/.editorconfig (314 bytes)
CREATE mi-primera-app/.gitignore (622 bytes)
CREATE mi-primera-app/angular.json (1927 bytes)
CREATE mi-primera-app/package.json (789 bytes)
CREATE mi-primera-app/tsconfig.json (908 bytes)
CREATE mi-primera-app/tsconfig.app.json (398 bytes)
CREATE mi-primera-app/tsconfig.spec.json (409 bytes)
CREATE mi-primera-app/.vscode/extensions.json (130 bytes)
CREATE mi-primera-app/.vscode/launch.json (470 bytes)
CREATE mi-primera-app/.vscode/tasks.json (978 bytes)
CREATE mi-primera-app/src/main.ts (222 bytes)
CREATE mi-primera-app/src/index.html (298 bytes)
CREATE mi-primera-app/src/styles.css (80 bytes)
CREATE mi-primera-app/src/app/app.css (0 bytes)
CREATE mi-primera-app/src/app/app.spec.ts (688 bytes)
CREATE mi-primera-app/src/app/app.ts (297 bytes)
CREATE mi-primera-app/src/app/app.html (20144 bytes)
CREATE mi-primera-app/src/app/app.config.ts (312 bytes)
CREATE mi-primera-app/src/app/app.routes.ts (77 bytes)
CREATE mi-primera-app/public/favicon.ico (15086 bytes)
✔ Packages installed successfully.
```

`√` marca cada pregunta ya respondida. `CREATE` es cada archivo nuevo, con su tamaño. La última línea aparece cuando npm termina de instalar los paquetes.

**Ejemplo 2 · Si la descarga de paquetes falla**

Esta es la salida real de crear un proyecto de Angular 21 con npm 10.9.9. Si te salió `✔ Packages installed successfully.`, pasa al ejemplo 3.

```salida
CREATE mi-primer-app/public/favicon.ico (15086 bytes)
npm error Cannot read properties of null (reading 'edgesOut')
✖ Package install failed, see above.
The Schematic workflow failed. See above.
```

Los `CREATE` dicen que los archivos **sí** se crearon. Falló npm al descargar los paquetes, y por eso `npm start` responde después `Could not find the '@angular/build:dev-server' builder's node package`. No borres el proyecto:

1. Actualiza npm: `npm install -g npm@11`. Comprueba con `npm -v` que diga 11.
2. Entra a la carpeta: `cd mi-primera-app`.
3. Borra la descarga a medias: `rm -rf node_modules package-lock.json`. En Windows (PowerShell): `Remove-Item -Recurse -Force node_modules, package-lock.json`; si dice que no existen, sigue.
4. Descarga de nuevo: `npm install`. Al terminar debe decir `added` y un número de paquetes.
5. Escribe `ng version`. Si dice 21, tienes una CLI vieja: mira el «Si no ves eso» del tema 3.

**Ejemplo 3 · Arrancar la aplicación**

Enciendes el servidor de desarrollo y abres la página.

1. Escribe `cd mi-primera-app` para entrar a la carpeta.
2. Escribe `npm start` y espera la línea `Local:`.

```salida
$ npm start

> mi-primera-app@0.0.0 start
> ng serve

✔ Building...
Initial chunk files | Names         | Raw size
main.js             | main          | 48.04 kB |
styles.css          | styles        | 95 bytes |

                    | Initial total | 48.14 kB

Application bundle generation complete. [17.215 seconds]

Watch mode enabled. Watching for file changes...
NOTE: Raw file sizes do not reflect development server per-request transformations.
  ➜  Local:   http://localhost:4200/
```

3. Abre `http://localhost:4200/` en el navegador.

```resultado
<h1>Hello, mi-primera-app</h1>
<p>Congratulations! Your app is running. 🎉</p>
<ul>
  <li>Explore the Docs</li>
  <li>Learn with Tutorials</li>
  <li>Prompt and best practices for AI</li>
  <li>CLI Docs</li>
  <li>Angular Language Service</li>
  <li>Angular DevTools</li>
</ul>
```

Esa es la página de bienvenida que trae todo proyecto nuevo. `localhost` significa «este mismo computador» y `4200` es el **puerto**, el número de puerta por donde responde el servidor: nadie más en internet puede verla. `npm start` es un atajo que ejecuta `ng serve`, como se lee en la salida. Deja esa terminal abierta: mientras corre, la página está disponible.

**Ejemplo 4 · Cambiar un texto con el servidor encendido**

Cambias el saludo y la página se actualiza sola. `app.html` es lo que se ve en pantalla. Lo que está entre `{{ }}` no es texto fijo: Angular lo reemplaza por un valor, aquí `title`, que está guardado en `app.ts` y vale `mi-primera-app`.

1. En VS Code abre `src/app/app.html` y busca la línea `<h1>Hello, {{ title() }}</h1>` (la 235).
2. Cámbiala por `<h1>Hola, {{ title() }}</h1>` y guarda (**Ctrl + S** en Windows y Linux, **Cmd + S** en Mac).

```salida
$ npm start
❯ Changes detected. Rebuilding...
✔ Changes detected. Rebuilding...
Initial chunk files | Names | Raw size
main.js             | main  | 48.04 kB |

Application bundle generation complete. [0.224 seconds]

Component update sent to client(s).
```

```resultado
<h1>Hola, mi-primera-app</h1>
<p>Congratulations! Your app is running. 🎉</p>
```

![Captura real: la misma página después de cambiar el h1 a «Hola», sin recargar el navegador](./figures/m00-app-hola.png)

`Changes detected` quiere decir que vio tu cambio; `Component update sent` que ya lo envió al navegador. Para apagar el servidor, en esa terminal presiona **Ctrl + C**; para encenderlo otra vez, `npm start`.

**Ejemplo 5 · La extensión de Angular para VS Code**

Una **extensión** agrega funciones al editor. Tu proyecto nuevo trae un archivo que le pide a VS Code recomendarte la de Angular.

1. En VS Code, usa **File → Open Folder** y elige la carpeta `mi-primera-app`.
2. En su terminal, escribe `cat .vscode/extensions.json`.

```salida
$ cat .vscode/extensions.json
{
  // For more information, visit: https://go.microsoft.com/fwlink/?linkid=827846
  "recommendations": ["angular.ng-template"]
}
```

`angular.ng-template` es la extensión **Angular Language Service**. Cuando VS Code la sugiera abajo a la derecha, toca **Install**: completa el HTML de tus componentes y subraya en rojo los errores antes de guardar.

#### Comprueba que funciona

1. **Rompe y comprueba · 2 min:** con el servidor encendido, cambia el `<h1>` por `<h1>Hola, {{ titulo() }}</h1>` (con `titulo`, que no existe) y guarda. Debes ver: en la terminal, `✘ [ERROR] TS2339: Property 'titulo' does not exist on type 'App'.`, con la línea 235 de `app.html` señalada. La página se queda con el último cambio bueno. Vuelve a escribir `title()`, guarda y el error desaparece.

**Si no ves eso:** `ng new` termina en `Package install failed` o `npm start` dice `Could not find the '@angular/build:dev-server' builder` → faltan los paquetes; haz el ejemplo 2. `npm start` se queja de que no encuentra `package.json` → no entraste a la carpeta; escribe `cd mi-primera-app` y repite.

**Si cambias el archivo y la página sigue igual,** mira la terminal del servidor. Al guardar debe decir `Changes detected. Rebuilding...`. Si no lo dice, el servidor no vio tu cambio, y casi siempre es una de estas tres cosas:

- **No guardaste:** la pestaña de VS Code muestra un punto blanco. Guarda con Ctrl + S (Cmd + S en Mac).
- **Editaste otro proyecto:** pasa cuando hay dos carpetas parecidas. El título de la ventana de VS Code dice cuál tienes abierta; debe ser la misma donde corriste `npm start`.
- **El servidor está apagado:** vuelve a correr `npm start`.

## Autoevaluación del capítulo

```practica
id: ng0-servidor
pregunta: ¿Qué comando arranca el servidor de desarrollo de Angular que reconstruye la página al guardar?
texto: npm start
texto: ng serve
pista: Lo escribiste en la terminal antes de abrir http://localhost:4200.
paso: El servidor de desarrollo se levanta con el script start de npm.
paso: npm start ejecuta por dentro ng serve, así que ambos sirven.
```

```practica
id: ng0-puerto
pregunta: ¿En qué puerto abre por defecto la aplicación en http://localhost:____?
respuesta: 4200
tolerancia: 0
pista: Es el puerto estándar del servidor de desarrollo de Angular.
paso: ng serve usa por defecto el puerto 4200.
paso: La URL queda http://localhost:4200.
```

```practica
id: ng0-global
pregunta: ¿Para qué sirve la bandera -g al instalar la Angular CLI con npm?
opciones:
- Instala la versión más nueva aunque sea inestable
- [x] La instala de forma global, para usar ng desde cualquier carpeta
- Instala solo para el proyecto actual
- Borra versiones anteriores de Node.js
pista: g viene de "global".
paso: -g instala el paquete a nivel de todo el sistema, no dentro de un proyecto.
paso: Así el comando ng queda disponible desde cualquier carpeta.
```
