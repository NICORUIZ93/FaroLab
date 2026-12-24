# Módulo 0: Preparar el entorno: Node.js, Angular CLI y VS Code

**Objetivo:** dejar listo tu computador para programar en Angular: Node.js y npm, Visual Studio Code con su terminal, la Angular CLI y tu primera aplicación funcionando en el navegador.

En cada ejemplo ves, en orden, lo que haces y lo que responde la terminal. En tu computador los números de versión pueden ser más nuevos y el tiempo de cada comando cambia.

**Sigues con:** [Módulo 1: JavaScript moderno (ES2022+)](/curso/angular/1).

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#web)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este curso usa **Angular (TypeScript)**. Escribes el código en **VS Code**, en archivos `.ts` y `.html` (nunca `.txt`), y levantas la app con `ng serve` desde la terminal. Lo que debes instalar está más abajo en este módulo.

## Aprende construyendo

### Tema 1: Node.js y npm · Básico · 15 min

#### Explicación

**Node.js** ejecuta JavaScript fuera del navegador; las herramientas de Angular funcionan sobre él. **npm** (Node Package Manager) viene incluido y descarga **paquetes**, que son programas ya hechos, como Angular. Se instala la versión **LTS** (soporte de largo plazo), la más estable.

Una **terminal** es la ventana donde se escriben comandos: en Windows se llama PowerShell; en macOS y Linux, Terminal. En los ejemplos, la línea que empieza con `$` es lo que tú escribes (sin el `$`); lo de abajo es lo que responde.

#### Ejemplos

```animacion
ng-node
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Node.js | Ejecuta las herramientas de Angular (la CLI, el servidor de desarrollo, el compilador) fuera del navegador | Ningún comando de Angular funciona: la terminal dice que no encuentra `node` ni `ng` |
| npm | Descarga e instala los paquetes, incluida la propia Angular CLI | No se puede instalar `@angular/cli` ni las dependencias de un proyecto |
| Versión LTS (22 o 24) | Angular 22 solo acepta ciertas versiones de Node.js | `ng new` se niega a crear el proyecto con una versión no soportada |


Más ejemplos, de a un escalón:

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

**Ejemplo 3 · Si la terminal no reconoce `node`**

El mismo comando en una terminal que no encuentra Node.js.

```salida
$ node -v
bash: node: command not found
```

Ese mensaje es el de Linux. En Windows y macOS cambian las palabras, pero dice lo mismo: no encuentra ningún programa llamado `node`. Casi siempre pasa porque la terminal se abrió antes de instalar Node.js.

1. Cierra la terminal y el editor.
2. Ábrelos de nuevo y repite `node -v`.
3. Si sigue igual, reinstala Node.js y reinicia el computador.

#### Comprueba que funciona

1. Abre una terminal nueva, escribe `node -v` y presiona Enter. Debes ver: un número de versión que empieza con `v22` o `v24`, como `v22.23.5`.
2. Escribe `npm -v` y presiona Enter. Debes ver: otro número, como `11.21.3`, sin ningún mensaje de error. Si empieza por 10, haz el ejemplo 2.

3. **Rompe y comprueba · 2 min:** escribe `node -V`, con la V en mayúscula, y presiona Enter. Debes ver: `node: bad option: -V`. Node.js sí está instalado (respondió), pero las opciones distinguen mayúsculas de minúsculas. Vuelve a escribir `node -v`, en minúscula, y debe salir otra vez el número de versión.

**Si no ves eso:** `npm install -g` responde `EACCES` (en macOS o Linux) → tu usuario no puede escribir en esa carpeta; repite el comando con `sudo` delante. `npm -v` sigue en 10 después de actualizar → abre una terminal nueva.

Sale `command not found` (o el aviso de Windows de que no reconoce `node`) → la terminal se abrió antes de instalar; ciérrala, ábrela de nuevo y repite. Si sigue igual, reinstala Node.js y reinicia el computador. Sale un número que empieza con `v18` o `v20` → tienes un Node.js viejo; instala la versión LTS de nodejs.org.

### Tema 2: Visual Studio Code y su terminal · Básico · 10 min

#### Explicación

Un **editor de código** es un programa para escribir código con colores, ayudas y avisos de errores; no se usa el Bloc de notas. **Visual Studio Code** (VS Code) es el más usado con Angular y trae una **terminal integrada**: la misma terminal, pero dentro del editor, abajo. Una **extensión** agrega funciones a VS Code.

#### Ejemplos

```animacion
a00-vscode
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Terminal integrada | Deja escribir comandos sin salir del editor y ya abre en la carpeta del proyecto | Hay que saltar entre ventanas y es fácil ejecutar comandos en la carpeta equivocada |
| File → Open Folder | Abre el proyecto completo, no un archivo suelto | La terminal arranca en otra carpeta y los comandos no encuentran los archivos del proyecto |
| Extensión Angular Language Service | Entiende las plantillas de Angular: completa y marca errores en el HTML | Los errores de las plantillas solo aparecen al compilar, no mientras escribes |


Más ejemplos, de a un escalón:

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

**Ejemplo 2 · La extensión de Angular**

Cuando ya tengas tu proyecto (tema 4), VS Code te recomienda una extensión. Este es el archivo que lo pide.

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

1. En VS Code usa **Terminal → New Terminal**, escribe `node -v` y presiona Enter. Debes ver: el mismo número del tema 1, por ejemplo `v22.23.5`.
2. Cuando tengas el proyecto del tema 4, ábrelo con **File → Open Folder** y escribe `cat .vscode/extensions.json`. Debes ver: la línea `"recommendations": ["angular.ng-template"]`.

3. **Rompe y comprueba · 2 min:** en la terminal escribe `cd ..` para salir de `mi-primera-app` y repite `cat .vscode/extensions.json`. Debes ver (en Linux y macOS): `cat: .vscode/extensions.json: No such file or directory`; en Windows el aviso dice que no encuentra la ruta. El archivo existe, pero estás en otra carpeta. Escribe `cd mi-primera-app`, repite el comando y vuelve a aparecer la recomendación.

**Si no ves eso:** `node` funciona en la terminal normal pero no en la de VS Code → VS Code estaba abierto cuando instalaste Node.js; ciérralo del todo y ábrelo otra vez. `cat` dice que el archivo no existe → abriste otra carpeta; vuelve a **File → Open Folder** y elige `mi-primera-app`, no la carpeta que la contiene.

### Tema 3: Angular CLI · Básico · 10 min

#### Explicación

La **Angular CLI** (interfaz de línea de comandos) es el comando `ng`: crea proyectos, genera piezas, arranca el servidor de desarrollo y construye para publicar. Se instala una vez por computador con npm, de forma **global** (`-g`), para usarla desde cualquier carpeta.

#### Ejemplos

```animacion
ng-instalar
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `npm install -g` | `-g` instala la CLI para todo el computador, no solo para una carpeta | El comando `ng` solo existe dentro de un proyecto y no se puede usar `ng new` |
| `@angular/cli` | Es el paquete que trae el comando `ng` | Sin él no hay forma de crear, generar ni compilar proyectos de Angular |
| `ng version` | Confirma qué versión de la CLI y de Node.js quedaron trabajando juntas | No sabrías si la instalación terminó ni con qué versión vas a crear el proyecto |


Más ejemplos, de a un escalón:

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

En Windows, PowerShell puede negarse a ejecutar `ng`: el mensaje dice que `ng.ps1` no se puede cargar porque la ejecución de scripts está deshabilitada. Este caso no se pudo reproducir aquí (se probó en Linux).

1. En PowerShell escribe `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` y confirma.
2. Cierra la terminal y ábrela de nuevo.
3. Repite `ng version`: debe verse como en el ejemplo 1.

#### Comprueba que funciona

1. En la terminal escribe `ng version`. Debes ver: el dibujo grande que dice «Angular CLI» y, debajo, la línea `Angular CLI       : 22.3.0` (o una versión 22 más nueva).
2. En la misma respuesta mira la línea de Node.js. Debes ver: el mismo número que te dio `node -v`, por ejemplo `Node.js           : 22.23.5`.

3. **Rompe y comprueba · 2 min:** escribe `ng versoin` (con las letras cambiadas). Debes ver: `Error: Unknown argument: versoin`. El comando `ng` sí existe; lo que no reconoce es la palabra que le pasaste. Vuelve a escribir `ng version` bien y debe salir otra vez el dibujo «Angular CLI».

**Si la versión es 21 o menor:** en tu computador quedó otra CLI instalada antes, y la terminal encuentra esa primero. Míralas con `which -a ng` (en Windows, `where ng`): sale una línea por cada una. Mientras tanto puedes seguir sin quitar nada: escribe `npx @angular/cli@22` en lugar de `ng`, por ejemplo `npx @angular/cli@22 new mi-primera-app`. Dentro de un proyecto, `ng` usa la versión de ese proyecto.

**Si no ves eso:** la terminal no reconoce `ng` → la instalación no terminó o la terminal es anterior a ella; repite `npm install -g @angular/cli`, espera a que acabe y abre una terminal nueva. En Windows sale que `ng.ps1` no se puede cargar → ejecuta `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, cierra la terminal y ábrela de nuevo.

### Tema 4: Crear y arrancar tu aplicación · Básico · 20 min

#### Explicación

`ng new` crea un **proyecto** (también llamado **workspace**): una carpeta con todos los archivos de una aplicación Angular y sus paquetes. Antes hace tres preguntas. `npm start` arranca el **servidor de desarrollo** en `http://localhost:4200`, que vuelve a construir la página cada vez que guardas.

#### Ejemplos

```animacion
ng-new-preguntas
```

![Captura real: la página de bienvenida de mi-primera-app con Angular 22, abierta en http://localhost:4200/ después de npm start](./figures/m00-app-bienvenida.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ng new` | Crea la carpeta del proyecto con su configuración y descarga sus paquetes | No hay proyecto: `npm start` no encuentra `package.json` |
| `npm start` (ejecuta `ng serve`) | Compila la app y la sirve en `http://localhost:4200/`, vigilando los cambios | La página no abre en el navegador: no hay servidor escuchando |
| `src/app/app.html` | Es la plantilla del componente raíz: lo que se ve en la página | Si tiene un error, el servidor muestra `[ERROR]` y la página deja de actualizarse |


Más ejemplos, de a un escalón:

**Ejemplo 1 · Crear el proyecto**

Creas la aplicación `mi-primera-app` respondiendo Enter a las tres preguntas.

1. En la terminal, ve a la carpeta donde guardas tus proyectos (por ejemplo, `cd Documentos`).
2. Escribe `ng new mi-primera-app`.
3. La primera vez que usas `ng` puede salir una pregunta en inglés que empieza por `Would you like to share pseudonymous usage data`: ofrece enviar a Google datos de uso. Es opcional; responde `N` y Enter. No cambia nada del curso.
4. A cada una de las otras tres preguntas, presiona Enter: CSS, sin SSR y ninguna herramienta de IA.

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

Esa es la página de bienvenida que trae todo proyecto nuevo. Deja esa terminal abierta: mientras corre, la página está disponible.

**Ejemplo 4 · Cambiar un texto con el servidor encendido**

Cambias el saludo y la página se actualiza sola.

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

#### Comprueba que funciona

1. Ejecuta `ng new mi-primera-app` y presiona Enter en las tres preguntas. Debes ver: muchas líneas que empiezan con `CREATE mi-primera-app/` y, al final, `✔ Packages installed successfully.`
2. Escribe `cd mi-primera-app` y luego `npm start`. Debes ver: la línea `➜  Local:   http://localhost:4200/`.
3. Abre `http://localhost:4200/` en el navegador. Debes ver: «Hello, mi-primera-app» y debajo «Congratulations! Your app is running. 🎉».
4. Cambia el `<h1>` de `src/app/app.html` a `Hola` y guarda. Debes ver: en la terminal, `Component update sent to client(s).`, y en la página, «Hola, mi-primera-app», sin recargar.

5. **Rompe y comprueba · 2 min:** con el servidor encendido, cambia el `<h1>` por `<h1>Hola, {{ titulo() }}</h1>` (con `titulo`, que no existe) y guarda. Debes ver: en la terminal, `✘ [ERROR] TS2339: Property 'titulo' does not exist on type 'App'.`, con la línea 235 de `app.html` señalada. La página se queda con el último cambio bueno. Vuelve a escribir `title()`, guarda y el error desaparece.

**Si no ves eso:** `ng new` termina en `Package install failed` o `npm start` dice `Could not find the '@angular/build:dev-server' builder` → faltan los paquetes; haz el ejemplo 2. `npm start` se queja de que no encuentra `package.json` → no entraste a la carpeta; escribe `cd mi-primera-app` y repite. La página no cambia en el paso 4 → el archivo no está guardado (la pestaña de VS Code muestra un punto blanco) o cerraste la terminal del servidor; guarda con Ctrl + S y vuelve a correr `npm start`.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ng0-servidor
pregunta: ¿Qué comando arranca el servidor de desarrollo de Angular que reconstruye la página al guardar?
texto: npm start
texto: ng serve
pista: Son dos formas equivalentes; una usa npm, la otra el comando ng.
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
