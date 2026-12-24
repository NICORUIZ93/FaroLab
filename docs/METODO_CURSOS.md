# Instrucciones de trabajo por curso

Compilación histórica de las instrucciones específicas entregadas para distintos cursos. Pueden contener decisiones incompatibles, nombres de versión ya superados y rutas temporales que ya no existen; no son pasos ejecutables. Para trabajo nuevo prevalecen [ESTANDAR.md](ESTANDAR.md), [INSTRUCCIONES_AGENTE.md](INSTRUCCIONES_AGENTE.md) y el estado actual de [COMO_SE_HACE_CADA_CURSO.md](COMO_SE_HACE_CADA_CURSO.md).

## Angular general

Lee todo antes de empezar. Trabajas en paralelo con otros agentes: **no toques el repositorio** `/home/claude/wt` (solo léelo). Tu entrega va a `/tmp/stage/out/`.

### El curso

FaroLab es una academia en español, para personas que empiezan de cero, que funciona sin internet (todo dentro de la página). El curso de Angular sigue un **temario obligatorio** de 35 capítulos (está en `/home/claude/wt/docs/PLAN_DE_TRABAJO.md`, sección «Fase 2»). Los capítulos 0–3 ya están hechos y son el modelo a seguir:

- `/home/claude/wt/web/public/content/angular/modulo-1.md` (JavaScript) y `modulo-3.md` (CLI y estructura): formato y tono.
- `/home/claude/wt/web/src/app/animations/codigo-vivo/angular-js.ts`, `angular-fundamentos.ts`, `angular-cap5.ts`, `angular-cap8.ts`: animaciones de «código vivo».
- Contenido anterior **ya probado** que puedes reutilizar (revísalo, corrige lo que esté mal y renómbralo): `public/content/angular/modulo-4.md` … `modulo-20.md` y `src/app/animations/codigo-vivo/angular-cap1.ts` … `angular-cap14.ts`, `angular-ejemplos.ts`. Las animaciones que ya existen se pueden usar por su nombre (lista en `src/app/animations/animation-names.ts`) si siguen siendo correctas.

### Formato exacto de un capítulo (`modulo-N.md`)

```
# Módulo N: <Nombre oficial del capítulo, igual al del temario>

**Objetivo:** <una o dos frases: qué sabrás hacer>.

**Fuente:** documentación oficial de Angular 22 (angular.dev). Probado el 8 de diciembre de 2026 con Angular 22.3: <qué se probó>.

En cada ejemplo, el último paso tiene el código completo: escríbelo en tu aplicación (carpeta `src/app`, capítulo 0) y guarda; tu página debe verse igual.

## Aprende construyendo

### Tema 1: <Nombre oficial del tema> · Básico · 15 min

#### Explicación

<2 a 4 frases. Define cada término técnico la primera vez en **negrita**, con su nombre oficial (en inglés entre paréntesis si así se llama en Angular) y en palabras sencillas: qué es, para qué sirve. Máximo 90 palabras por párrafo.>

#### Ejemplos

```animacion
<nombre-de-la-animacion>
```


```pasos
titulo: Ejemplo 1 · <qué se hace>
paso: <una sola acción por paso, con el código entre comillas invertidas>.
paso: ...
paso: <qué se ve como resultado>.
```
```

Reglas:
- **Sin ejercicios, preguntas ni retos.** Cada tema tiene solo `#### Explicación` y `#### Ejemplos` (en ese orden). Nada de `practica`.
- Nombres de tema **oficiales** de Angular (p. ej. «Property binding», «linkedSignal()», «Guards funcionales: CanActivateFn»), no nombres inventados.
- Los ejemplos suben **de a un escalón**: el primero ridículamente fácil, cada uno agrega una sola cosa. 1 animación + 1 o 2 bloques `pasos` por tema.
- Cada tema cubre un concepto; si el temario lista 6 conceptos, son al menos 6 temas. Un capítulo típico tiene de 4 a 8 temas. El último tema suele ser «El error más común» con el error real.
- Sin relleno, sin tablas, sin historias. Sin enlaces externos (si hace falta uno, solo en una línea que empiece con `**Para ir más allá:**`).
- Cada paso de `pasos` tiene una sola acción (el validador rechaza «sumar y restar» en un paso).
- Si en un `paso:` el código tiene comillas invertidas adentro (template literals), usa doble comilla invertida: `` `Hola ${nombre}` ``.
- Nada copiado textual de la documentación: explícalo con tus palabras. Los mensajes de error y salidas de comandos sí se copian exactos.
- Ejemplo de dominio: la tienda de la «Panadería La Espiga» (productos Pan de bono 2500, Almojábana 2200, Mantecada 3000, carrito, pedido). Español de Colombia, tuteo.
- Si algo del temario no existe en Angular 22.3 o cambió, enseña lo real y dilo en una frase dentro del capítulo. Ejemplos conocidos: `ng g s` crea servicios con `@Service()` (enseña también `@Injectable({ providedIn: 'root' })` porque está en todos los proyectos existentes); `httpResource` no necesita `provideHttpClient`; en Angular 22 el modo de detección de cambios por defecto parece ser OnPush (la migración de 21→22 agrega `ChangeDetectionStrategy.Eager` para conservar el comportamiento viejo): **verifícalo**.

### Animaciones de «código vivo»

Modelo: `/home/claude/wt/web/src/app/animations/codigo-vivo/codigo-vivo-model.ts` (léelo completo). Cada paso es una foto completa de los archivos; a la derecha va la página (`preview`, HTML con clases: usa `<div class="cv-h1">` en vez de `<h1>`; botones falsos con `<span class="cv-btn-falso">`; mira `fillPreview` y las clases `cv-*` en `codigo-vivo-model.ts` y `codigo-vivo.scss`), o la terminal (`output: { cmd, lines }`) para comandos, o un error (`previewError`). Los pasos con `controls` («Tu turno») dejan tocar botones o escribir y la página cambia (`%n%`, `%valor%`…). Pon al menos un paso «Tu turno» cuando el tema lo permita.

- Una animación por tema, de 3 a 5 pasos. `caption`: una o dos frases cortas.
- Nombres de animación: `a<NN>-<algo>` con NN de dos dígitos del capítulo (ej. `a08-input-required`). Constantes: `A08_INPUT_REQUIRED`.
- Tu archivo: `/tmp/stage/out/anim-capNN.ts`, que empieza con `import { CONSOLA, LiveCodeConfig, LiveFile, TERMINAL } from './codigo-vivo-model';` (importa solo lo que uses) y exporta las constantes `LiveCodeConfig`. Encabeza con un comentario de qué se probó y con qué versión.
- Lista de registro: `/tmp/stage/out/anim-capNN.json` = `[["a08-input-required", "Angular: input.required()", "A08_INPUT_REQUIRED"], ...]`.
- Comprueba que compila: `mkdir -p /tmp/stage/check-NN && cp /home/claude/wt/web/src/app/animations/codigo-vivo/codigo-vivo-model.ts /tmp/stage/out/anim-capNN.ts /tmp/stage/check-NN/ && cd /tmp/stage/check-NN && /tmp/ngp/viejo/node_modules/.bin/tsc --noEmit --strict --target es2022 --moduleResolution bundler --module es2022 *.ts`.

### Verificación (obligatoria): nada sin probar

Todo el código que aparece (animaciones y pasos) se prueba en Angular 22.3 antes de entregarlo. Las salidas, mensajes de error, tamaños y textos que muestres deben ser los reales.

- Tu laboratorio: `cp -r /tmp/stage/base /tmp/stage/lab-NN` y luego, dentro, `rm node_modules && ln -s /tmp/ngp/viejo/node_modules node_modules` (ya trae Angular 22.3, @angular/forms, cdk, material, ssr, platform-server, @ngrx/store, effects y signals, @testing-library/angular, vitest). **No instales paquetes** (el disco está casi lleno); si falta uno, dilo en tu reporte.
- `npx ng build` para compilar; `npx ng test --watch=false` para pruebas.
- Para ver la página: sirve `dist/<proyecto>/browser` con `python3 /tmp/spa.py` desde esa carpeta (escucha en 127.0.0.1:4310; cambia el puerto copiando el script si otro agente lo usa: usa el puerto 43NN, NN = tu primer capítulo) y recórrela con Playwright: `import { chromium } from '/home/claude/wt/web/node_modules/playwright/index.mjs';`. Los scripts de prueba van en `/tmp/stage/lab-NN/`.
- Los errores que enseñes: provócalos de verdad y copia el mensaje (`ng build` o la consola del navegador).
- Al terminar, borra `dist/` y `.angular/` de tu laboratorio.

### Revisión antes de entregar

1. `cd /home/claude/wt/web && node -e "import('./scripts/quality-rules.mjs').then(q=>console.log(q.revisarCapitulo(require('fs').readFileSync('/tmp/stage/out/modulo-NN.md','utf8'))))"` debe dar `[]`.
2. Todas las animaciones que nombras en el md existen en tu json o ya existen en el repo.
3. El tsc del archivo de animaciones no da errores.

### Reporte final (tu última respuesta)

Breve: capítulos entregados, temas de cada uno, qué se probó, qué NO se pudo probar y por qué, y cualquier cosa del temario que en Angular 22.3 sea distinta.

## Ejemplos completos

Nicolás dice que los ejemplos **no son claros**. El problema: en los bloques «Más ejemplos, de a un escalón» el código va en pedacitos dentro de cada paso, y nunca se ve el código completo ni lo que produce. Además, algunas animaciones de código vivo tienen pasos donde la página está vacía («En este paso todavía no hay nada que ver en la página»), o el texto no dice qué cambió.

Trabajas en paralelo con otros agentes. **No toques el repositorio** `/home/claude/wt` (solo léelo). Tu entrega va a `/tmp/stage/out2/` con los mismos nombres de archivo del repo.

Lee también `/tmp/stage/INSTRUCCIONES.md` (formato del capítulo, laboratorio, verificación obligatoria, Playwright, `quality-rules`): todo sigue valiendo, salvo lo que cambia aquí.

### El modelo: así debe quedar cada ejemplo

Mira el capítulo 10, tema 1 de Angular, ya rehecho: `/home/claude/wt/web/public/content/angular/modulo-10.md` (busca «Ejemplo 1 · Un signal que guarda una lista»). Cada ejemplo escrito es:

````
**Ejemplo 1 · <qué se hace, en pocas palabras>**

<una frase: qué vamos a construir>.

`src/app/app.ts`

```ts
<el archivo COMPLETO, listo para copiar y pegar, que compila tal cual>
```

`src/app/app.html`

```html
<el archivo completo>
```

```resultado
<el HTML de lo que se ve en la página con ese código: <p>, <ul>, <div class="...">, <button>…>
```

<una o dos frases: por qué funciona o qué mirar. Nada más.>
````

- Para programas de terminal (JavaScript, TypeScript, Java, Gradle, comandos de `ng`), en vez de `resultado` va un bloque `salida`, con el comando en la primera línea empezando por `$ ` y debajo la salida REAL copiada:

````
```salida
$ node ejemplo.js
[ 4200, 3000 ]
```
````

- La línea con la ruta (`` `src/app/app.ts` ``) sola, justo antes del código, se vuelve el título del bloque. Usa la ruta real dentro del proyecto (`src/app/...` en Angular; `src/main/java/...` o el archivo suelto `Pedido.java` en Java).
- **Código completo**: todos los archivos que hacen falta para que funcione, sin «…» ni pedazos. Si un archivo es idéntico al del ejemplo anterior, no lo repitas: di «`src/app/app.html` queda igual que en el ejemplo 1».
- **Resultado real**: lo que de verdad se vio al ejecutarlo (Playwright para la página, la terminal para la salida). En `resultado`, los botones y campos se escriben como `<button>` e `<input value="...">`: la página los dibuja como dibujos (no son clicables). Usa `<h1>` si la página lo tiene.
- De 1 a 3 ejemplos por tema, subiendo de a un escalón: el primero es el más simple posible y cada uno agrega UNA cosa. Si el tema es un error, un ejemplo muestra el código con el error y la `salida` real del error, y el siguiente el arreglo con su resultado.
- **Ya no se usan bloques `pasos`** en «Ejemplos» (el validador los rechaza ahora). Si un ejemplo es un procedimiento sin código (instalar algo), usa una lista numerada normal de Markdown (`1.`, `2.`…) y, si hay comandos, un bloque `salida` con lo que se ve en la terminal.
- No uses frases de relleno antes de los ejemplos.

### Las animaciones de código vivo

Revisa cada animación que usa tu capítulo (los archivos están en `/home/claude/wt/web/src/app/animations/codigo-vivo/`; el nombre de cada animación lleva al archivo por `animations.ts`). Corrige:

1. **Ningún paso sin resultado**: si un paso no tiene `preview` ni `output` ni `previewError`, agrégale el que corresponda (la página como se ve con el código de ese paso). Excepción: los pasos de instalar en la terminal antes de que exista la aplicación.
2. **El primer paso ya funciona**: muestra un código mínimo completo y su resultado; los siguientes cambian una sola cosa.
3. **El `caption` dice exactamente qué cambió y qué mirar**: «Línea 10: cantidad pasa de signal(1) a signal(5); la página ahora dice 5.» Corto, concreto, sin teoría.
4. Las líneas resaltadas (`highlight`) son las que cambiaron (si no lo das, se calculan solas).
5. Mismo dominio (Panadería La Espiga en Angular; Reparto en Clean Code) y nombres que no cambian de una animación a otra dentro del capítulo.

Si cambias una animación, copia su archivo completo a `/tmp/stage/out2/codigo-vivo/<mismo-nombre>.ts` y edítalo ahí. Si el archivo tiene animaciones de otros capítulos que no son tuyos, no las toques. Comprueba que compila con el tsc de INSTRUCCIONES.md y que la vista se ve bien.

### Verificación

Todo ejemplo nuevo se compila y se ejecuta en tu laboratorio (Angular 22.3 en `/tmp/stage/lab-...`; Java 25/Gradle como hicieron los agentes de Clean Code en `/tmp/stage/cc-lab-1` y `/tmp/stage/cc-lab-2`, que puedes reutilizar copiándolos). El `resultado` y la `salida` se copian de lo que se vio. Revisa cada capítulo con `quality-rules` (debe dar `[]`).

### Entrega

- `/tmp/stage/out2/<curso>/modulo-N.md` (curso = `angular` o `clean-code`), con TODOS los temas del capítulo revisados (explicaciones también: si una no es clara, mejórala, sin pasar de 90 palabras por párrafo).
- `/tmp/stage/out2/codigo-vivo/*.ts` solo los archivos de animación que cambiaste.
- Reporte final breve: capítulos, cuántos ejemplos rehechos, animaciones corregidas, qué no se pudo probar.

### Qué archivos de animación puedes editar (para no pisarte con otros agentes)

Solo los de tus capítulos: `angular-aNN.ts` (Angular 4–34), `clean-code-NN.ts` (Clean Code) y, para Angular 0–3, `angular-js.ts`, `angular-ts.ts`, `angular-fundamentos.ts` y `angular-ejemplos.ts` (`ng-instalar`). Si tu capítulo usa una animación vieja de otro archivo (`angular-cap1.ts`, `angular-cap5.ts`…, nombres `ng-*`) y hay que corregirla, **no edites ese archivo**: crea una copia corregida con un nombre nuevo `aNN-...` (o `ccNN-...`) dentro de TU archivo, cambia el md para usarla y anótala en `/tmp/stage/out2/nuevas-<tu primer capítulo>.json` como `[["a10-nombre", "Angular: título", "A10_CONSTANTE"], ...]`.

### Nota (segunda ronda)

La primera ronda se detuvo a medias. Lo entregado ya está integrado en el repositorio: parte siempre de los archivos ACTUALES del repo (`/home/claude/wt/web/...`), no de `/tmp/stage/out2-integrado`. Esta máquina ahora tiene unos 11 GB libres; aun así borra `dist/`, `.angular/` y `build/` de tus laboratorios al terminar.

## Comprobación de funcionamiento

Nicolás dijo: «la explicación me parece fenomenal, pero a la hora de verificar lo que se explicó, qué espera el estudiante, qué tiene que ver o confirmar para saber que todo va bien, no existe». Y: no meter textos que no aportan, como «**Fuente:** documentación oficial… Probado el 8 de diciembre…» (esas líneas ya se quitaron; no vuelvas a ponerlas ni frases parecidas: «probado», «salida real», «copiado de una ejecución real»).

### Qué agregar

Al final de cada tema (después de `#### Ejemplos` y de todo su contenido, justo antes del siguiente `### Tema`), una sección nueva:

```
#### Comprueba que funciona

1. <Lo que hace el estudiante en SU computador, concreto: qué archivo guarda, qué comando ejecuta, qué botón toca o qué URL abre.> Debes ver: <lo observable exacto: el texto en la página, la línea de la terminal, el código HTTP, el número de pruebas en verde…>.
2. …
3. …

**Si no ves eso:** <la causa más probable> → <qué hacer>. <una segunda causa → arreglo, si hace falta>.
```

Reglas:
- Entre 2 y 4 pasos. Cada paso termina en «Debes ver:» con algo que el estudiante puede comparar al carácter (cítalo entre comillas o en `código`).
- **Solo lo que ya está comprobado en el capítulo**: lo que debe ver sale de los bloques ```resultado / ```salida del mismo tema (o del ejemplo que el estudiante repite). No inventes salidas nuevas. Si necesitas una salida que no está en el tema, no la pongas.
- Que el estudiante pueda comprobar el concepto explicado, no solo que «compila»: p. ej. en signals, «toca Agregar dos veces → debe decir “Productos en el carrito: 2”»; en un error, «provoca el error, debes ver `TS2322…`; aplica el arreglo, debe desaparecer y la página volver a mostrar …».
- En «Dónde estamos»: comprobar que el proyecto del capítulo anterior arranca y se ve como debe antes de seguir.
- En «El error más común»: provocarlo, reconocer el mensaje, arreglarlo y ver que vuelve a funcionar.
- «Si no ves eso»: errores reales y frecuentes de ese paso (archivo sin guardar, servidor sin reiniciar, carpeta equivocada, nombre mal escrito, Docker apagado…) y su arreglo en una frase. Nada genérico tipo «revisa tu código».
- Párrafos ≤90 palabras, español, tono directo (tú). Sin «Fuente», sin fechas de prueba.
- No cambies nada más del tema.

### Validación

Pasa cada md por `quality-rules` como dice `/tmp/stage/INSTRUCCIONES.md` (debe dar `[]`). Trabaja sobre copias en `/tmp/stage/out-comprueba/<curso>/modulo-N.md` (copia desde `/home/claude/wt/web/public/content/<curso>/`), NO toques el repositorio. Reporte final breve: capítulos entregados y cualquier tema donde no había con qué comprobar (dilo, no inventes).

## Clean Code

Sigue **todo** lo de `/tmp/stage/INSTRUCCIONES.md` (formato del capítulo, reglas, animaciones de código vivo, revisión con quality-rules, reporte), con estas diferencias:

- Curso nuevo, en español, para alguien que ya sabe Java básico (clases, métodos, listas) pero nunca ha escrito código limpio ni ha visto arquitectura. Dominio de los ejemplos: **Reparto**, una empresa de envíos (pedidos, entregas, conductores, tarifas en pesos colombianos).
- Versiones: **Java 25** (`java -version` en esta máquina: OpenJDK 25.0.5), **Spring Boot 4.2.0**, Gradle (hay `/opt/gradle/bin/gradle` 8.14.3; si Spring Boot 4.2 pide Gradle más nuevo, genera el wrapper con la versión que pida y dilo), JUnit 5 (Jupiter), AssertJ, ArchUnit, Testcontainers solo si se puede ejecutar aquí (no hay Docker: explícalo y dilo).
- Fuente: los libros clásicos del tema (Robert C. Martin, «Clean Code» y «Clean Architecture»; Alistair Cockburn, «Hexagonal Architecture»; Tom Hombergs, «Get Your Hands Dirty on Clean Architecture») y la documentación oficial de Spring. **No copies texto de los libros**: explica las ideas con tus palabras y ejemplos propios.
- Encabezado de cada capítulo: `**Fuente:** <ideas de qué autor> y documentación oficial de Spring Boot 4.2. Probado el 8 de diciembre de 2026 con Java 25 <y Spring Boot 4.2.0 / Gradle si aplica>: <qué se probó>.` y la línea `Para practicar: …` que diga dónde escribir el código (`java Ejemplo.java` ejecuta un archivo suelto en Java 25; para Spring, el proyecto del capítulo).
- Archivos: `/tmp/stage/out-cc/modulo-N.md`, animaciones en `/tmp/stage/out-cc/anim-ccNN.ts` + `.json`, nombres `cc<NN>-<algo>` y constantes `CC<NN>_<ALGO>`, títulos `Clean Code: …` o `Hexagonal: …`.
- Animaciones de Java: archivo `.java` a la izquierda y la terminal a la derecha (`output: { cmd: 'java Pedido.java', lines: [...] }` con la salida REAL) o el resultado de `./gradlew test` (salida real recortada a lo importante). El «antes y después» de un refactor es ideal para código vivo: el mismo archivo cambiando paso a paso con las líneas resaltadas.
- Verificación obligatoria: cada fragmento de código se compila y ejecuta (`java Archivo.java`, `javac`, o `gradle test` en un proyecto de laboratorio). Laboratorio: `/tmp/stage/cc-lab-<tu parte>`. Descargar dependencias de Maven Central funciona; el disco está casi lleno: **no** descargues más de lo necesario y borra `build/` al terminar (deja la caché de Gradle).
- Temas con nombres oficiales (p. ej. «Principio de responsabilidad única (SRP)», «Puertos de entrada (casos de uso)», «Adaptador de persistencia con Spring Data JPA»).

## Arquitectura hexagonal

Nicolás dijo: «no hay una sección completa de arquitectura hexagonal desde cero con implementación paso a paso, con ejemplos básicos a ejemplos más completos» y «algo está fallando en la forma de la explicación». La Parte 2 actual (capítulos 8 a 15) está ordenada por conceptos sueltos (puertos, adaptadores, ensamblar, probar…) y salta de un lado a otro. **Se reemplaza por una construcción progresiva**: el estudiante escribe, desde un archivo Java de 30 líneas, el mismo servicio que va creciendo capítulo a capítulo hasta el servicio completo de Reparto con Spring Boot.

Sigue también `/tmp/stage/INSTRUCCIONES.md`, `/tmp/stage/INSTRUCCIONES-CC.md` y `/tmp/stage/INSTRUCCIONES-EJEMPLOS.md` (formato del capítulo, ejemplos con código completo + `salida` real, animaciones, verificación, entrega). Lo que cambia está aquí.

### La forma de la explicación (aplica a TODOS los temas)

`#### Explicación` tiene siempre estas tres partes, en este orden, cada una en su propio párrafo corto (máximo 90 palabras):

1. **Qué es:** primero en palabras de todos los días, con una comparación concreta de la vida real (un enchufe y su adaptador de viaje, una ventanilla de un banco, un mesero…), y después la definición técnica con su nombre oficial en negrita.
2. **Para qué sirve:** el problema concreto que resuelve en Reparto (qué se rompe o qué cuesta si no lo haces).
3. **Cómo se hace:** los pasos en una o dos frases, en el orden en que los vas a ver en los ejemplos.

Nada de citas de autores dentro de la explicación (los autores van solo en la línea **Fuente** del capítulo). Nada de párrafos abstractos: cada idea se aterriza en una clase o un método de Reparto.

### Temario de la nueva Parte 2 (capítulos 8 a 18)

Todos los nombres de clases y paquetes siguen el proyecto final ya probado en `/tmp/stage/cc-lab-2/reparto` (léelo entero: es el destino al que se llega en el capítulo 18). Paquete `co.reparto.pedidos`.

- **Cap. 8 · Qué es la arquitectura hexagonal (desde cero):** el problema del controlador que lo hace todo (corto, con el código real que ya existe), la idea del hexágono (adentro: las reglas; afuera: web, base de datos, correo), puertos (los enchufes: interfaces) y adaptadores (los adaptadores de viaje: clases que conectan una tecnología), la regla de dependencias (todo apunta hacia adentro) y un diagrama mermaid. Sin código de Spring todavía.
- **Cap. 9 · Tu primera hexagonal en un solo archivo:** sin Spring ni Gradle, `java Reparto.java`. Ejemplo 1: una regla (calcular la tarifa de un envío). Ejemplo 2: un puerto de salida (`interface PedidoRepository`) y un adaptador en memoria. Ejemplo 3: un puerto de entrada (`interface CrearPedidoUseCase`) y el servicio que lo implementa. Ejemplo 4: cambiar el adaptador (memoria → archivo de texto) **sin tocar** las reglas: misma salida.
- **Cap. 10 · El dominio paso a paso:** `Pedido` (entidad con identidad `PedidoId`), `Dinero` y `Direccion` (records), invariantes en el constructor, `EstadoPedido`, excepciones del dominio. Cada tema agrega una pieza al mismo código y la ejecuta.
- **Cap. 11 · Casos de uso y puertos paso a paso:** `CrearPedidoCommand`, `CrearPedidoUseCase`, `PedidoService`, `PedidoRepository`, `Notificador`, adaptadores en memoria y la primera prueba con JUnit (proyecto Gradle de un módulo, sin Spring).
- **Cap. 12 · Llevarlo a Spring Boot:** crear el proyecto (start.spring.io), mover el código, `@Configuration` y `@Bean` para conectar puertos y adaptadores sin poner Spring en el dominio, `./gradlew bootRun`.
- **Cap. 13 · El adaptador web paso a paso:** `@RestController`, request/response (DTOs) y mapeo, errores del dominio a HTTP con `ProblemDetail`, probar con `curl` (salidas reales).
- **Cap. 14 · El adaptador de persistencia paso a paso:** Spring Data JPA con H2, `PedidoJpaEntity` separada de `Pedido`, mapeo, cambiar el adaptador en memoria por el de JPA sin tocar el dominio ni el servicio.
- **Cap. 15 · Un adaptador hacia afuera: el notificador:** `NotificadorEnConsola` y `NotificadorRestClient` con `RestClient`, elegir uno u otro con `@Bean`.
- **Cap. 16 · Separar en módulos y vigilar las reglas:** Gradle multimódulo (`domain`, `application`, `adapters`), el error real de compilación cuando el dominio importa Spring, ArchUnit y su falla real.
- **Cap. 17 · Probar cada capa:** dominio con JUnit puro, servicio con adaptadores falsos, `@WebMvcTest`, `@DataJpaTest`, `MockRestServiceServer`, Testcontainers (explicado sin ejecutar: no hay Docker).
- **Cap. 18 · Proyecto final y errores comunes:** completar asignar conductor y marcar entregado, las pruebas en verde, `bootRun` + `curl`; la hexagonal de mentira (interfaces para todo, capas que solo pasan datos) y cuándo NO usar hexagonal.

Cada capítulo empieza con un tema «Dónde estamos» de un párrafo + un diagrama mermaid pequeño que marque qué pieza se agrega en este capítulo. Los ejemplos de cada tema suben de a un escalón: del más básico (pocas líneas) al más completo, y **cada ejemplo muestra los archivos completos que cambian** y la `salida` real (`java`, `./gradlew test`, `./gradlew bootRun` + `curl`, errores de compilación).

### Reutilizar

- Proyecto final probado: `/tmp/stage/cc-lab-2/reparto` (con `mirror.gradle` para Maven Central). El controlador gordo: `/tmp/stage/cc-lab-2/gordo`. Logs reales: `/tmp/stage/cc-lab-2/logs`.
- Capítulos actuales 8 a 15 y sus animaciones (`/home/claude/wt/web/public/content/clean-code/`, `src/app/animations/codigo-vivo/clean-code-08.ts` … `-15.ts`): reutiliza lo que sirva, pero el orden y la forma son los de arriba.
- No ejecutes `./gradlew --stop`.

### Entrega

- `/tmp/stage/out3/modulo-8.md` … `modulo-18.md` (los de tu parte), animaciones nuevas en `/tmp/stage/out3/clean-code-NN.ts` (una por capítulo, nombres `ccNN-...`, constantes `CCNN_...`) con su `/tmp/stage/out3/clean-code-NN.json`, y `/tmp/stage/out3/track-<tu parte>.txt` (por capítulo: título, título corto, descripción de una línea, temas).
- Reporte final breve.

## Spring Boot

Nicolás pidió migrar Spring Boot (y después Microservicios y Flutter) al formato nuevo, y dijo: «todos los temas deben ser reales, comprobables». El curso actual (`/home/claude/wt/web/public/content/spring-boot/modulo-0..18.md`) tiene formato viejo (capas, ejercicios, preguntas, solo 3 temas por capítulo). **Se reescribe completo**.

Sigue `docs/METODO_CURSOS.md#angular-general`, `docs/METODO_CURSOS.md#ejemplos-completos` (incluida su «Nota (segunda ronda)») y `docs/METODO_CURSOS.md#arquitectura-hexagonal` (la forma de la explicación en tres párrafos: **Qué es**, **Para qué sirve**, **Cómo se hace**). Mira como modelo `public/content/clean-code/modulo-12.md` y `modulo-13.md` (ya publicados) y `public/content/angular/modulo-10.md`. Lo que cambia está aquí.

### Reglas clave (resumen)

- Cada tema: `#### Explicación` (tres párrafos cortos, ≤90 palabras cada uno) y `#### Ejemplos` (2–4 ejemplos del más básico al más completo, cada uno con los archivos completos con su ruta como título y su ```salida real; para respuestas HTTP, el `curl` y lo que respondió). Una animación ```animacion por tema (código vivo con `output` de terminal). NO ejercicios, preguntas ni retos.
- Nombres oficiales de los temas (los de la documentación de Spring).
- **Todo se ejecuta de verdad** en esta máquina: Java 25, Spring Boot 4.2.0, Gradle (wrapper). Docker: si no corre, `nohup dockerd >/tmp/dockerd.log 2>&1 &`; imágenes desde `mirror.gcr.io/library/...` (Docker Hub da 429). Maven Central a veces da 429: usa el init script con el espejo de Google como en `/tmp/stage/cc-lab-2/reparto` (`mirror.gradle`). Si algo de verdad no se puede ejecutar aquí, cambia el tema por uno que sí se pueda probar y dilo en el reporte.
- Las salidas no muestran rutas del laboratorio (`/tmp/...`, `/home/estudiante/...`): usa `~/reparto-api/...`. El validador rechaza `/home/estudiante/`.
- Un solo proyecto que crece en todo el curso: **`reparto-api`** (paquete `co.reparto.api`), la API de pedidos de una empresa de domicilios. El capítulo 0 lo crea con start.spring.io (muestra el `curl` real o el ZIP); los siguientes le agregan piezas. El curso Clean Code (que viene después) usa el mismo dominio, así que mantén nombres sencillos: `Pedido`, `Cliente`, `Conductor`.
- Cada capítulo termina con un tema «El error más común: …» con el error real provocado y su arreglo.
- No ejecutes `./gradlew --stop` (hay otros agentes). Usa tu propia carpeta de laboratorio (`/tmp/stage/sb-<tu parte>`). Al terminar borra `build/`, `.gradle/` de tus labs y los contenedores/volúmenes que creaste; deja las imágenes que ya estaban. El disco es corto: revisa `df -h /` antes de bajar imágenes grandes.

### Temario (capítulos 0 a 18)

- **0 · Spring Boot desde cero:** qué es un servidor web y una API (el mesero), instalar JDK 25 y comprobar `java -version`, Spring Initializr (start.spring.io), la estructura del proyecto y `build.gradle.kts`, `@SpringBootApplication` y `./gradlew bootRun`, el primer `@RestController` con `@GetMapping`, El error más común: el puerto 8080 ya está en uso.
- **1 · Inversión de control (IoC) y beans:** el contenedor de Spring (ApplicationContext), `@Component` y `@Service`, inyección de dependencias por constructor, `@Configuration` y `@Bean`, `@Primary` y `@Qualifier`, `application.yml` y perfiles (`@Profile`, `spring.profiles.active`), El error más común: NoSuchBeanDefinitionException.
- **2 · Spring Web MVC:** `@RestController` y `@RequestMapping`, `@PathVariable` y `@RequestParam`, `@RequestBody` con records, `ResponseEntity` y códigos de estado, Bean Validation con `@Valid`, `@RestControllerAdvice` y `ProblemDetail` (RFC 9457), El error más común: 400 por JSON mal formado.
- **3 · Persistencia SQL con JdbcClient:** PostgreSQL con Docker Compose y el soporte `spring-boot-docker-compose`, `DataSource` y `JdbcClient`, migraciones con Flyway, `@Transactional` y el rollback, El error más común: Flyway «checksum mismatch».
- **4 · Spring Data JPA:** `@Entity` e `@Id`, `JpaRepository`, consultas derivadas y `@Query`, paginación con `Pageable`, relaciones `@ManyToOne`/`@OneToMany`, el problema N+1 y `@EntityGraph`/`JOIN FETCH` (contando las consultas en el log), El error más común: LazyInitializationException.
- **5 · Pruebas en Spring Boot:** JUnit 6 y AssertJ, `@SpringBootTest`, `@WebMvcTest` con `MockMvcTester`, `@MockitoBean`, `@DataJpaTest`, Testcontainers con `@ServiceConnection`, El error más común: el contexto de pruebas no arranca.
- **6 · Spring Security I:** `SecurityFilterChain`, usuarios y `PasswordEncoder` (BCrypt), HTTP Basic, JWT con `spring-boot-starter-oauth2-resource-server` (firmado por la misma app), CORS, CSRF, El error más común: 401 frente a 403.
- **7 · Configuración tipada y observabilidad:** `@ConfigurationProperties` con records y validación, Spring Boot Actuator (`/actuator/health`, `/actuator/info`), métricas con Micrometer (`/actuator/metrics`, contador propio), logs estructurados (`logging.structured.format.console`), El error más común: el endpoint de Actuator no está expuesto.
- **8 · AOP, eventos y tareas programadas:** proxies de Spring, `@Aspect` y `@Around`, eventos con `ApplicationEventPublisher` y `@EventListener`, `@TransactionalEventListener`, `@Scheduled`, El error más común: la autoinvocación salta el proxy.
- **9 · Clientes HTTP y caché:** `RestClient`, timeouts, reintentos con `@Retryable` de Spring Framework 7 (o el mecanismo que exista de verdad en 7.x; compruébalo), `@Cacheable` y `@CacheEvict`, caché con Redis en Docker, El error más común: el timeout por defecto.
- **10 · Concurrencia:** `@Async` y `@EnableAsync`, hilos virtuales (`spring.threads.virtual.enabled`), `CompletableFuture`, propagar el MDC entre hilos, El error más común: @Async en el mismo bean.
- **11 · Mensajería con RabbitMQ:** colas, exchanges y bindings, `RabbitTemplate`, `@RabbitListener`, mensajes JSON, cola de mensajes muertos (DLQ), El error más común: el mensaje que se reintenta sin fin.
- **12 · Eventos con Apache Kafka:** tópicos y particiones, `KafkaTemplate`, `@KafkaListener` y grupos de consumidores, consumidor idempotente, patrón Transactional Outbox, El error más común: el error de deserialización.
- **13 · Spring Batch:** `Job` y `Step`, procesamiento por chunks, `ItemReader`/`ItemProcessor`/`ItemWriter` (CSV a base de datos), reiniciar un job fallido, El error más común: el job ya se completó con esos parámetros.
- **14 · Spring WebFlux:** `Mono` y `Flux`, controladores reactivos, `WebClient`, R2DBC, El error más común: bloquear dentro del flujo reactivo.
- **15 · Spring for GraphQL:** el esquema `.graphqls`, `@QueryMapping`, `@SchemaMapping`, `@MutationMapping`, `@BatchMapping` contra el N+1, El error más común: el campo no está en el esquema.
- **16 · Spring Security II:** OAuth2 y OpenID Connect explicados, Spring Authorization Server (en un proyecto aparte, ejecutado), la API como resource server que valida sus tokens, `@PreAuthorize` y seguridad por método, secretos fuera del código (variables de entorno), El error más común: el `issuer-uri` no coincide.
- **17 · Spring Modulith y despliegue:** Spring Modulith (módulos por paquete, `ApplicationModules.verify()` y su falla real), eventos entre módulos, imagen Docker por capas (`java -Djarmode=tools`), arranque más rápido con CDS, El error más común: un módulo usa una clase interna de otro. **Nada de arquitectura hexagonal aquí** (eso vive en el curso Clean Code; puedes nombrarlo en una frase).
- **18 · Proyecto final:** reparto-api completo: crear, listar, asignar y entregar pedidos con seguridad, persistencia, evento y prueba de punta a punta; `./gradlew test` en verde, `bootRun` + `curl` de todo el flujo y la imagen Docker corriendo.

Cada capítulo empieza con «Dónde estamos» (un párrafo + mermaid pequeño de qué se agrega). Usa 5–8 temas por capítulo según lo de arriba.

### Entrega

- `/tmp/stage/out-sb/modulo-N.md` (tus capítulos) con la cabecera `# Módulo N: <título>` y la estructura de los capítulos modelo (incluida la línea **Fuente** con la documentación oficial).
- Animaciones: `/tmp/stage/out-sb/spring-boot-NN.ts` (nombres de clave `sbNN-...`, constantes `SBNN_...`) con `/tmp/stage/out-sb/spring-boot-NN.json` (lista `[clave, título, CONSTANTE]`). Compílalas con el tsc de INSTRUCCIONES.md.
- `/tmp/stage/out-sb/track-<tu parte>.txt`: por capítulo «Capítulo N / Título: / Título corto: / Descripción: / Temas:» igual que `/tmp/stage/out3/track-parte2a.txt`.
- Pasa cada md por `quality-rules` (como dice INSTRUCCIONES.md) hasta `[]`.
- Reporte final breve: qué se probó de verdad, qué se cambió y por qué.

## Microservicios con Spring

Mismo pedido que Spring Boot: «todos los temas deben ser reales, comprobables». El curso actual (`/home/claude/wt/web/public/content/spring-microservices/modulo-0..15.md`, track `src/app/tracks/spring-microservices.track.ts`) tiene formato viejo (capas, ejercicios, 3 temas). **Se reescribe completo.**

Sigue, en este orden: `docs/METODO_CURSOS.md#spring-boot` (todo lo de Spring Boot aplica: formato, Docker, espejos, rutas `~/`, limpieza, disco, no `./gradlew --stop`), `docs/METODO_CURSOS.md#comprobacion-de-funcionamiento` (cada tema termina con «#### Comprueba que funciona») y los archivos que esos referencian. Capítulos modelo ya publicados: `public/content/spring-boot/modulo-9.md`, `modulo-12.md` y `modulo-18.md`.

Cambios respecto a INSTRUCCIONES-SB:
- **Sin línea «**Fuente:**»** ni frases de «probado», «salida real», fechas de prueba. La cabecera del capítulo es `# Módulo N: <título>` + `**Objetivo:** …` + una línea de dónde trabajar.
- Cada tema: `#### Explicación` (Qué es / Para qué sirve / Cómo se hace), `#### Ejemplos` (con ```animacion + 2–4 ejemplos con archivos completos y ```salida), `#### Comprueba que funciona`. Valida con `/home/claude/wt/web/scripts/quality-rules.mjs` (ya acepta y exige la sección): debe dar `[]`.
- Proyecto: **`reparto-ms`**, el `reparto-api` del curso Spring Boot partido en servicios (`/tmp/stage/sb-base/fin-cap12` es el punto de partida; léelo y su `LEEME-cap12.md`). Servicios: `pedidos-service` (8081), `conductores-service` (8082), `notificaciones-service` (8083) y, cuando llegue, `gateway` (8080). Paquetes `co.reparto.<servicio>`. Un repositorio Gradle multiproyecto (`settings.gradle.kts` con los servicios) y un `compose.yaml` en la raíz que crece.
- Versiones: Spring Boot 4.2.0. Para Spring Cloud usa el *release train* compatible con Boot 4.2 que exista de verdad (compruébalo en start.spring.io / `https://start.spring.io/actuator/info`); si un proyecto de Spring Cloud no tiene versión compatible, dilo y usa la alternativa que sí funcione.
- Puertos: para no chocar con otros agentes usa en tu laboratorio otros puertos reales si hace falta, pero muestra en las salidas los del curso.
- Disco: quedan ~4,7 GB. Antes de bajar imágenes grandes (Zipkin, Kubernetes/kind) borra lo tuyo que ya no uses. Las imágenes que ya están: postgres:17-alpine, redis:8-alpine, rabbitmq:4-management-alpine, apache/kafka:4.1.1, eclipse-temurin:25-jre, nginx, mailpit. Reutilízalas.

### Temario (capítulos 0 a 15)

- **0 · Qué es un microservicio:** monolito y microservicios (y el monolito modular), Bounded Context (contexto delimitado), partir reparto-api: el mapa de servicios (mermaid), el primer servicio `pedidos-service`, el segundo servicio `conductores-service` y el proyecto multiproyecto, El error más común: dos servicios en el mismo puerto.
- **1 · Una base de datos por servicio:** el patrón Database per Service, PostgreSQL por servicio con Docker Compose, Flyway en cada servicio, referencias entre servicios por id (sin claves foráneas cruzadas), El error más común: un servicio lee la tabla de otro.
- **2 · Comunicación síncrona:** `RestClient` entre servicios, HTTP Interface (`@HttpExchange`), timeouts de conexión y de lectura, propagar errores (`ProblemDetail`), El error más común: Connection refused con el otro servicio apagado.
- **3 · Comunicación asíncrona con eventos:** eventos de dominio (`PedidoCreado`, `PedidoEntregado`), publicar con Kafka desde `pedidos-service`, consumir en `notificaciones-service`, el contrato del evento (JSON versionado), El error más común: el consumidor no conoce el tipo del mensaje.
- **4 · Service Discovery y configuración centralizada:** Service Discovery (Eureka Server y cliente), balanceo con `@LoadBalanced`, Spring Cloud Config Server, perfiles por entorno, El error más común: el servicio no aparece registrado.
- **5 · API Gateway:** Spring Cloud Gateway, rutas y predicados, filtros, rate limiting con Redis (429), el patrón BFF (Backend for Frontend), El error más común: la ruta no coincide (404 del gateway).
- **6 · Resiliencia:** Circuit Breaker con Resilience4j (CLOSED, OPEN, HALF_OPEN), Retry con espera, TimeLimiter, Bulkhead, Fallback, El error más común: reintentos que tumban al servicio que ya estaba mal.
- **7 · Seguridad entre servicios:** un Authorization Server para todos, cada servicio como resource server (JWKS), propagar el token entre servicios, BOLA (autorización por recurso), token de servicio a servicio (client credentials), El error más común: el token no viaja en la llamada interna.
- **8 · Observabilidad distribuida:** trazas con Micrometer Tracing y OpenTelemetry, `traceparent` (W3C), ver la traza en Zipkin, métricas con Prometheus (`/actuator/prometheus`), logs correlacionados con traceId, El error más común: la traza se corta entre servicios.
- **9 · Pruebas en microservicios:** la pirámide de pruebas distribuida, Testcontainers con varios contenedores, pruebas de contrato con Spring Cloud Contract (o Pact, la que funcione), prueba de punta a punta con Docker Compose, El error más común: el contrato cambió y nadie se enteró.
- **10 · Consistencia: Outbox e idempotencia:** el problema de la escritura doble, Transactional Outbox, consumidor idempotente, Dead Letter Topic y reproceso, El error más común: el mensaje duplicado.
- **11 · Sagas:** qué es una saga, coreografía con eventos, orquestación, compensaciones, evolución de contratos (Expand and Contract), El error más común: la compensación que falla.
- **12 · Contenedores y Docker Compose:** imagen por servicio (capas, `bootBuildImage` o Dockerfile), compose con todo el sistema, healthchecks y `depends_on`, variables de entorno por servicio, El error más común: el servicio arranca antes que su base de datos.
- **13 · Kubernetes:** clúster local con kind (o k3d), Deployment y Service, ConfigMap y Secret, probes de liveness y readiness con Actuator, Helm (un chart sencillo), El error más común: CrashLoopBackOff. Si de verdad no corre aquí, reemplázalo por lo más cercano que sí corra y dilo.
- **14 · Del monolito a microservicios:** el patrón Strangler Fig con el gateway, anti-patrones (monolito distribuido, servicios anémicos, base compartida), Spring Modulith como paso intermedio, cuándo NO usar microservicios, El error más común: partir por capas técnicas en vez de por negocio.
- **15 · Proyecto final:** reparto-ms completo en Docker Compose: gateway, seguridad, tres servicios, Kafka, trazas; el flujo crear → asignar → entregar → notificar con `curl` y la traza completa; pruebas en verde.

Cada capítulo empieza con «Dónde estamos» (párrafo + mermaid). 5–8 temas por capítulo.

### Entrega

- `/tmp/stage/out-ms/modulo-N.md`, `/tmp/stage/out-ms/microservicios-NN.ts` (claves `msNN-…`, constantes `MSNN_…`) + `.json` (`[clave, título, CONSTANTE]`), `/tmp/stage/out-ms/track-<parte>.txt` (mismo formato que `/tmp/stage/out-sb/track-sb-b.txt`).
- Estado del proyecto al final de tu parte en `/tmp/stage/ms-base/fin-capN` con un `LEEME.md` de nombres, puertos y migraciones, para la parte siguiente.
- Reporte final breve: qué se ejecutó, qué se cambió y por qué.

## Flutter

Mismo pedido que Spring Boot y Microservicios: «todos los temas deben ser reales, comprobables». El curso actual (`/home/claude/wt/web/public/content/flutter/modulo-0..19.md`, track `src/app/tracks/flutter.track.ts`) tiene formato viejo. **Se reescribe completo.**

Sigue `docs/METODO_CURSOS.md#angular-general`, `docs/METODO_CURSOS.md#ejemplos-completos`, `docs/METODO_CURSOS.md#arquitectura-hexagonal` (explicación en tres párrafos: Qué es / Para qué sirve / Cómo se hace) y `docs/METODO_CURSOS.md#comprobacion-de-funcionamiento` (cada tema termina con «#### Comprueba que funciona»). Modelos ya publicados: `public/content/angular/modulo-10.md` (páginas con ```resultado) y `public/content/spring-boot/modulo-9.md`.

Reglas:
- Cabecera `# Módulo N: <título>` + `**Objetivo:** …`. **Sin línea «Fuente»** ni frases «probado», «salida real», fechas.
- Cada tema: `#### Explicación`, `#### Ejemplos` (```animacion + 2–4 ejemplos con archivos completos, ruta como título, y su ```salida o ```resultado), `#### Comprueba que funciona`. Sin ejercicios, preguntas ni retos. Nombres oficiales (documentación de Dart y Flutter). 5–8 temas por capítulo; el primero «Dónde estamos» (párrafo + mermaid), el último «El error más común: …» con el error real provocado y su arreglo.
- Valida cada md con `/home/claude/wt/web/scripts/quality-rules.mjs` hasta `[]`.
- **Todo se ejecuta de verdad.** SDK: `/home/estudiante/sdk/flutter/bin` (Flutter y Dart; corre como root, ignora el aviso). Usa `dart run`, `flutter analyze`, `flutter test` (pruebas de widgets) y, para ver pantallas, `flutter build web` o `flutter run -d web-server` + Playwright (el del repo: `/home/claude/wt/web/node_modules`). Una pantalla se muestra con ```resultado: HTML sencillo que reproduce lo que se vio (textos, botones, campos), igual que en Angular; usa `url` de la forma que indique INSTRUCCIONES-EJEMPLOS o déjala por defecto. Lo que no se pueda ejecutar aquí (teléfono real, tiendas, anuncios reales, compras reales, firma para publicar) se **reemplaza por la parte que sí se puede probar** (p. ej. MethodChannel con `setMockMethodCallHandler` en `flutter test`, compras con un repositorio falso, `flutter build apk --debug` solo si el SDK de Android en `/home/estudiante/sdk/android` funciona y hay disco) o se quita; dilo en el reporte. No inventes salidas.
- Una sola app que crece: **`reparto_app`** (la app de los conductores del dominio Reparto: lista de pedidos, detalle, marcar entregado). Dart puro en los primeros capítulos (`bin/`), luego la app.
- Salidas sin rutas del laboratorio: usa `~/reparto_app/...`. El validador rechaza `/tmp/stage/` y `/home/estudiante/`.
- Máquina compartida con otros agentes (2 CPU, poco disco: revisa `df -h /`). Laboratorio propio en `/tmp/stage/fl-<parte>`; al terminar borra `build/` y `.dart_tool/`. No borres nada que no sea tuyo.

### Temario (capítulos 0 a 19)

0 Dart desde cero (instalar Flutter y `flutter doctor`, variables y tipos, null safety, funciones, colecciones, control de flujo) · 1 Dart orientado a objetos y asíncrono (clases, constructores, herencia y mixins, records y patterns, Future y async/await, Stream) · 2 Tu primera app Flutter (`flutter create`, `main` y `runApp`, StatelessWidget, hot reload, árbol de widgets) · 3 Layout (constraints, Row y Column, Expanded y Flexible, Stack, ListView.builder, diseño adaptable con LayoutBuilder y MediaQuery) · 4 Estado local e interacción (StatefulWidget y setState, ciclo de vida, gestos, Form y TextFormField con validación) · 5 Navegación (Navigator, pasar y devolver datos, go_router: rutas, parámetros, redirect) · 6 Gestión de estado (ChangeNotifier y ListenableBuilder, InheritedWidget, Riverpod: providers, Notifier, AsyncNotifier) · 7 Red y JSON (paquete http o Dio contra un servidor local real, jsonDecode y modelos, errores y tiempos de espera, FutureBuilder) · 8 Persistencia local (shared_preferences, SQLite con sqflite/drift —en pruebas con sqflite_common_ffi—, patrón Repository, offline-first) · 9 Material 3, temas y accesibilidad (ThemeData y ColorScheme.fromSeed, modo oscuro, tipografía, Semantics) · 10 Animaciones (implícitas, Hero, AnimationController y Tween, rendimiento: const y RepaintBoundary) · 11 Pruebas (unitarias con `test`, `testWidgets`, mocktail, golden tests, integration_test si corre) · 12 Integración con la plataforma (MethodChannel, EventChannel, Pigeon; probado con manejadores simulados) · 13 Mapas y tiempo real (flutter_map con datos locales, permisos explicados, WebSocket contra un servidor local) · 14 Generación de código y arquitectura por features (build_runner, json_serializable, freezed, estructura por features) · 15 Internacionalización y análisis estático (flutter_localizations, ARB, plurales, intl, analysis_options.yaml) · 16 Isolates y FFI (Isolate.run, compute, dart:ffi con una librería C compilada aquí) · 17 Compras y suscripciones (el flujo de in_app_purchase explicado y probado con una implementación falsa; verificación en servidor con un servidor Dart local) · 18 Preparar la publicación (flavors y `--dart-define-from-file`, `flutter build web --release`, ofuscación, tamaño de la app, reporte de errores con FlutterError.onError; lo de tiendas, solo lo que se pueda ejecutar) · 19 Proyecto final (reparto_app completa: lista, detalle, entregar, sin conexión, pruebas en verde y build web).

### Entrega

`/tmp/stage/out-fl/modulo-N.md`, `/tmp/stage/out-fl/flutter-NN.ts` (claves `flNN-…`, constantes `FLNN_…`) + `.json` (`[clave, título, CONSTANTE]`), `/tmp/stage/out-fl/track-<parte>.txt` (formato de `/tmp/stage/out-sb/track-sb-b.txt`). Entrega capítulo por capítulo (no todo al final). Reporte final breve: qué se ejecutó, qué se cambió o quitó y por qué.
