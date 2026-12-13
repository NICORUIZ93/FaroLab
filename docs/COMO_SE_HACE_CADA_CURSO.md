# Cómo se hace cada curso de FaroLab

Este documento describe el flujo y el estado de cada curso, y sirve para retomar o revisar su contenido.

Última actualización: 11 de diciembre de 2026.

El estándar único está en [`ESTANDAR.md`](ESTANDAR.md). Esta guía describe el flujo por curso. La app aún admite
capítulos existentes con el formato heredado de seis temas; sus reglas están en
[`FORMATO_CAPITULO.md`](FORMATO_CAPITULO.md). El formato vigente de tres secciones es el objetivo para contenido
nuevo y para las migraciones.

## 1. Formato vigente de programación

### 1.1 Forma de un capítulo

Archivo: `web/public/content/<curso>/modulo-N.md`.

```
# Módulo N: <nombre oficial del capítulo>

**Objetivo:** <qué sabrás hacer al terminar>.

## Aprende construyendo

### Tema 1: <nombre oficial del tema> · <nivel> · <minutos> min

#### Explicación
#### Ejemplos
#### Comprueba que funciona
```

Cada tema tiene esas tres partes, en ese orden, y nada más. El validador rechaza el capítulo si falta alguna.

| Parte | Qué lleva |
|---|---|
| **Explicación** | Tres párrafos cortos (máximo 90 palabras cada uno): **Qué es** (una comparación de la vida diaria y la definición técnica en negrita), **Para qué sirve** (el problema que resuelve en el proyecto del curso) y **Cómo se hace**. |
| **Ejemplos** | Una animación de código vivo y de 2 a 4 ejemplos que suben de a un escalón. Cada ejemplo muestra los archivos completos, con su ruta como título, y debajo lo que produjo: un bloque `resultado` (la página) o un bloque `salida` (la terminal). Cierra con una o dos frases. |
| **Comprueba que funciona** | De 2 a 4 pasos que el estudiante hace en su computador. Cada uno termina en «Debes ver:» con algo que se puede comparar letra por letra. Al final, «**Si no ves eso:**» con la causa más probable y su arreglo. |

Reglas fijas:

- Sin ejercicios, preguntas ni retos. Si hace falta más práctica, se agregan temas.
- Los temas llevan su nombre oficial (el de la documentación de la tecnología).
- El primer tema de cada capítulo es «Dónde estamos» (un párrafo y un diagrama pequeño de lo que se agrega). El último es «El error más común: …», con el error provocado de verdad y su arreglo.
- Sin líneas «Fuente», sin «probado el…», sin fechas de prueba dentro del capítulo.
- Las salidas no muestran carpetas del laboratorio: se escriben como `~/<proyecto>/...`.
- Todo vive dentro de la página y funciona sin internet.

### 1.2 Regla de verificación: todo se ejecuta

Nada se escribe de memoria. Cada archivo de un ejemplo se crea en un laboratorio, se compila y se ejecuta; la salida que aparece en el capítulo es la que salió. Los errores se provocan de verdad y se copia el mensaje.

Si algo no se puede ejecutar donde se trabaja:

1. Se busca ejecutarlo en otro lugar (el Mac, ver sección 3).
2. Si tampoco, se cambia el tema por la parte que sí se puede probar y se dice en el capítulo.
3. Nunca se inventa una salida.

«Comprueba que funciona» usa solo salidas que ya están en los ejemplos del mismo tema.

### 1.3 Animaciones de código vivo

- Una por tema, de 3 a 5 pasos. Archivos en `web/src/app/animations/codigo-vivo/`.
- Cada paso es una foto completa de los archivos, con la página o la terminal a la derecha.
- El primer paso ya funciona. Ningún paso queda sin resultado.
- El texto de cada paso dice qué línea cambió y qué mirar.
- Se registran en `animation-names.ts` (título) y `animations.ts` (componente), y se importan en `codigo-vivo-model.spec.ts` para que la prueba las revise todas.

### 1.4 Cómo se produce un curso

1. **Temario.** Se escribe la lista de capítulos y temas con nombres oficiales (o se usa el que dio Nicolás).
2. **Instrucciones.** Se consultan las instrucciones específicas consolidadas en
   [`METODO_CURSOS.md`](METODO_CURSOS.md), junto con el estándar vigente.
3. **Agentes en paralelo.** El curso se reparte en 2 a 4 agentes por rangos de capítulos. Cada uno tiene su laboratorio y no toca el repositorio. El primero deja el proyecto base para los demás.
4. **Entrega por capítulo.** Cada agente entrega el `modulo-N.md`, el archivo de animaciones con su lista, y los datos del índice (título, descripción, temas).
5. **Integración.** Se copian los capítulos, se registran las animaciones, se actualiza `web/src/app/tracks/<curso>.track.ts` y se sincronizan los índices.
6. **Pruebas.** `npm run validate:content` (debe dar 0 errores), `ng test`, `ng build` y las pruebas de navegador con Playwright.
7. **Publicación.** `git push origin HEAD:main`; el despliegue automático lo lleva a la Orange Pi. Se publica por tandas, sin esperar al curso completo.

### 1.5 Qué revisa el validador

`web/scripts/quality-rules.mjs` y `web/scripts/validate-content.mjs` rechazan un capítulo cuando:

- un tema no tiene, en orden, Explicación, Ejemplos y Comprueba que funciona;
- «Ejemplos» no tiene animación, o un bloque de código no tiene su `resultado` o `salida`;
- hay bloques `pasos`, ejercicios o preguntas;
- un párrafo pasa de 90 palabras o se repite;
- aparece una carpeta del laboratorio (`/tmp/stage/`, `/home/estudiante/`, `/Users/...`);
- el capítulo 0 del curso no menciona Windows, macOS y Linux.

## 2. Curso por curso

### 2.1 Angular (35 capítulos, terminado)

| Dato | Valor |
|---|---|
| Carpeta | `web/public/content/angular/` |
| Temario | El obligatorio de Nicolás, 7 fases, capítulos 0 a 34 (`docs/PLAN_DE_TRABAJO.md`) |
| Versión | Angular 22.3 (CLI 22.3), Node, Vitest |
| Proyecto del curso | La tienda de la Panadería La Espiga (productos, carrito, pedido) |
| Animaciones | `angular-js.ts`, `angular-ts.ts`, `angular-fundamentos.ts`, `angular-a04.ts` … `angular-a34.ts` |

Cómo se comprueba:

- Cada ejemplo se construye con `ng build` en un proyecto real y se abre con Playwright. Lo que se ve en la página se copia al bloque `resultado`.
- Los comandos (`ng new`, `ng test`, `ng update`) van en bloques `salida`.
- Los errores (NG8001, TS2322, NG0201…) se provocan y se copia el mensaje.

Casos especiales:

- **Cap. 23, Cypress:** no se pudo ejecutar; la comprobación usa la misma prueba en Playwright.
- **Cap. 25:** Nginx en Docker, GitHub Actions ejecutado con `act`, y la actualización real de Angular 21 a 22.
- **Cap. 28:** Angular DevTools es una extensión del navegador; se reemplazó por «Medir en el navegador con Playwright».
- **Cap. 31, temas de CSP y XSRF:** se comprueban con la cabecera puesta en el servidor del estudiante.
- **Cap. 33, Angular Native:** las pruebas de Node pasan; falta la pasada en el simulador del Mac.

### 2.2 Clean Code y Arquitectura Hexagonal con Java y Spring (19 capítulos, terminado)

| Dato | Valor |
|---|---|
| Carpeta | `web/public/content/clean-code/` |
| Temario | Parte 1 (cap. 0–7): Clean Code. Parte 2 (cap. 8–18): arquitectura hexagonal desde cero |
| Versión | Java 25, Spring Boot 4.2.0, Gradle (wrapper), JUnit 6, Testcontainers 2 |
| Proyecto del curso | Reparto: una empresa de domicilios (`Pedido`, `Cliente`, `Conductor`) |
| Animaciones | `clean-code-00.ts` … `clean-code-18.ts` |

Cómo se construye la parte 2, paso a paso:

- Cap. 8: qué es la arquitectura hexagonal, desde cero.
- Cap. 9: la primera hexagonal en un solo archivo Java.
- Cap. 10 y 11: el dominio, los casos de uso y los puertos, sin Spring.
- Cap. 12: llevarlo a Spring Boot.
- Cap. 13, 14 y 15: los adaptadores (web, persistencia y notificador).
- Cap. 16: separar en módulos y vigilar las reglas.
- Cap. 17: probar cada capa.
- Cap. 18: proyecto final y errores comunes.

Cómo se comprueba:

- Java puro se ejecuta con `java Archivo.java`; lo de Spring con `./gradlew test` y `bootRun` más `curl`.
- La base de datos es PostgreSQL real en Docker.
- Un error real del camino quedó como tema: con PostgreSQL, Spring no creaba las tablas (cap. 17).

Casos especiales:

- En el cap. 8, tres temas se comprueban leyendo código y diagrama, porque el proyecto completo aún no existe en ese punto.

### 2.3 Spring Boot (19 capítulos, terminado)

| Dato | Valor |
|---|---|
| Carpeta | `web/public/content/spring-boot/` |
| Temario | Capítulos 0 a 18 (lista completa en `docs/METODO_CURSOS.md`, sección Spring Boot) |
| Versión | Java 25, Spring Boot 4.2.0, Gradle 9.9.3, PostgreSQL 17, Redis 8, RabbitMQ 4, Kafka 4.1.1 |
| Proyecto del curso | `reparto-api` (paquete `co.reparto.api`), que crece capítulo a capítulo |
| Animaciones | `spring-boot-00.ts` … `spring-boot-18.ts` |

Cómo se comprueba:

- El capítulo 0 genera el proyecto con start.spring.io; cada capítulo siguiente parte del estado final del anterior.
- Cada ejemplo corre con `./gradlew bootRun` y `curl`, o con `./gradlew test`.
- Bases de datos y mensajería corren en Docker (imágenes desde `mirror.gcr.io`).
- Desde el capítulo 6 la API está protegida: los `curl` llevan `-u operador:operador123`.

Casos especiales:

- **Cap. 0:** instalar Java en Windows o Mac no se puede ejecutar en Linux; se muestra la salida de `java -version` en Ubuntu.
- **Cap. 14, 15 y 16:** la aplicación se arrancó con `java -jar` sobre el jar de `bootJar`, no con `bootRun`, por el puerto ocupado en el laboratorio.
- **Cap. 17:** Spring Modulith tiene capítulo propio. La arquitectura hexagonal no se repite aquí; vive en Clean Code.
- **Cap. 18:** el proyecto final se construyó sobre el estado del capítulo 6.

### 2.4 Microservicios con Spring Boot (16 capítulos, en curso)

| Dato | Valor |
|---|---|
| Carpeta | `web/public/content/spring-microservices/` |
| Temario | Capítulos 0 a 15 (lista completa en `docs/METODO_CURSOS.md`, sección Microservicios con Spring) |
| Versión | Spring Boot 4.2.0, Spring Cloud 2026.0.0, Kafka 4.1.1, Redis 8, PostgreSQL 17 |
| Proyecto del curso | `reparto-ms`: `reparto-api` partido en `pedidos-service` (8081), `conductores-service` (8082), `notificaciones-service` (8083) y `gateway` (8080) |
| Animaciones | `microservicios-00.ts` … |

Cómo se comprueba:

- Un solo repositorio Gradle con varios proyectos y un `compose.yaml` que crece.
- Capítulos 0–3: cada servicio con `./gradlew :servicio:bootRun`. Desde el 4: `./gradlew bootJar` y `java -jar`, porque son hasta seis procesos.
- Una base PostgreSQL por servicio (puertos 5433 y 5434).
- Config Server con archivos locales (`native`), no con Git.

Estado: publicados 0 a 6 y 12. En curso 7 a 11 y 13 a 15.

Casos especiales:

- **Cap. 2:** con el servicio apagado, el cliente de Java muestra `ResourceAccessException … I/O error`; el texto «Connection refused» se ve con `curl -v`.
- **Cap. 13, Kubernetes:** si no corre en la nube, se ejecuta en el Mac (minikube y Docker con Colima).

### 2.5 Flutter (20 capítulos, en curso)

| Dato | Valor |
|---|---|
| Carpeta | `web/public/content/flutter/` |
| Temario | Capítulos 0 a 19 (lista completa en `docs/METODO_CURSOS.md`, sección Flutter) |
| Versión | Flutter 3.50, Dart 3.14 |
| Proyecto del curso | `reparto_app`: la app de los conductores de Reparto (lista de pedidos, detalle, marcar entregado) |
| Animaciones | `flutter-00.ts` … |

Cómo se comprueba, en dos pasadas:

1. **En la nube:** `dart run`, `flutter analyze`, `flutter test` (pruebas de widgets) y la app compilada para web, abierta con Playwright.
2. **En el Mac:** lo nativo, en el iPhone simulado (ver sección 3). La lista exacta de lo que falta ejecutar queda en `PENDIENTE-MAC.md`.

Temas que necesitan el Mac: canales nativos (MethodChannel, EventChannel), permisos y GPS, compras con el modo de pruebas StoreKit, anuncios con los identificadores de prueba de Google y la compilación para iOS.

Lo que no se puede hacer sin las cuentas de Nicolás: subir la app a las tiendas y cobros reales.

Estado: escritos 0, 1, 2, 10, 11 y 12; ninguno publicado todavía.

### 2.6 FaroLogística 360 (8 capítulos, terminado — referencia de metodología)

| Dato | Valor |
|---|---|
| Carpeta | `web/public/content/farologistica-360/` |
| Temario | Capítulos 0 a 7 (`web/src/app/tracks/farologistica-360.track.ts`) |
| Stack verificado | Java 25, Spring Boot 4, PostgreSQL, Keycloak PKCE, Angular 22, Flutter 3.50, Floci (S3/SQS/DLQ), Docker Compose |
| Animaciones | `web/src/app/animations/codigo-vivo/farologistica.ts` (`fl00-arranque` … `fl07-compose-runbook`) |
| Evidencias visuales | `web/public/content/farologistica-360/figures/` (12 capturas reales: portal, Keycloak, Flutter, Gradle HTML report, Floci, GitHub Actions CI y stack Docker) |

Sirve como plantilla viva de la metodología para el resto de la migración (`spring-microservices`, `flutter`, `node-microservices`, `java`, `ios`): captura real al inicio de `Ejemplos`, Código Vivo con paso 1 *Error típico → Solución*, tabla *Entiende cada pieza*, código largo en desplegable *Red de seguridad*, diagramas Mermaid a color y *Rompe y comprueba (2 min)* al cierre.

## 3. Dónde se ejecuta cada cosa

| Lugar | Para qué | Límites |
|---|---|---|
| Máquina de la nube (Linux) | Angular, Java, Spring, Docker, Flutter web y pruebas | 2 procesadores, poco disco, se reinicia a veces |
| Mac de Nicolás | iOS en simulador, Docker con Colima, minikube | Claude no puede escribir en su Terminal: Nicolás pega los comandos |
| Orange Pi | Donde queda publicado FaroLab (`http://IP_ORANGE_PI:8888`) | Solo despliegue; ver la [guía operativa](../infra/GUIA_ORANGE_PI_KALI.md) |

Cómo se hace una prueba en el simulador del Mac:

```
cd /tmp && flutter create prueba_faro && cd prueba_faro
flutter build ios --simulator
xcrun simctl install booted build/ios/iphonesimulator/Runner.app
xcrun simctl launch booted com.example.pruebaFaro
xcrun simctl io booted screenshot ~/Downloads/farolab-simulador.png
```

El simulador se llama «iPhone FaroLab» (iPhone 17 Pro, iOS 27.2). La foto queda en Descargas, que es una carpeta que Claude puede leer.

## 4. Archivos de método

Las instrucciones históricas específicas por curso se consolidaron en
[METODO_CURSOS.md](METODO_CURSOS.md); para trabajo nuevo prevalece el [estándar actual](ESTANDAR.md).

Nota: las instrucciones más viejas todavía mencionan la línea «Fuente» y los bloques `pasos`. Las dos cosas se quitaron después; manda lo que dice este documento.
