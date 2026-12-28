# Estado, Contexto Maestro y Guía de Continuidad para IAs — FaroLab

> **Lectura obligatoria al iniciar cualquier nueva sesión o agente.** Este documento concentra el **para qué**, el **por qué**, el **cómo se hizo**, el **estado exacto** de los 30 cursos y **qué falta** en FaroLab para evitar que cualquier límite de contexto o cambio de IA haga perder criterio o repetir trabajo.

---

## 1. Para qué existe FaroLab y qué principio rige todo

**FaroLab** es una plataforma de aprendizaje técnico abierto (30 cursos de ingeniería de software, infraestructura, electrónica, matemáticas y control) construida como aplicación **Angular 21+** (`web/`) acompañada de un proyecto integrador real (**FaroLogística 360** en `projects/farologistica-360/`) y despliegue automatizado hacia **Orange Pi / GitHub Actions**.

El principio no negociable definido por el autor del proyecto (**Nicolás Ruiz**, `NICORUIZ93`) es:

- **Cero cursos de "copia y pega" o simulados:** ningún estudiante debe transcribir código sin entender qué hace cada línea ni leer salidas de terminal inventadas.
- **Todo código publicado debe haberse compilado, probado y corrido en vivo ("en caliente"):** las pruebas unitarias (`./gradlew test`, `flutter test`, `ng test`) verifican regresión, pero el alumno y el agente autor **deben arrancar la app o servidor real** y probar el flujo vivo antes de dar un módulo por terminado.

---

## 2. Por qué existen las 10 reglas de `ESTANDAR.md`

Todo capítulo nuevo o migrado a **metodología v4** ([`ESTANDAR.md`](ESTANDAR.md)) responde a un problema real detectado durante las revisiones del curso:

| Regla (`ESTANDAR.md`) | Problema que la originó | Qué exige exactamente |
|---|---|---|
| **1. Evidencia visual real** | Cursos enteros de puro texto sin capturas reales ni prueba tangible de que el proyecto corre | Captura real en `web/public/content/<curso>/figures/*.png` obtenida ejecutando la app/herramienta real (nunca HTML simulado ni mocks dibujados a mano) |
| **2. Código Vivo (`animacion`)** | Explicar errores solo con prosa es abstracto | Paso 1: *Error típico* real → Pasos siguientes: *Solución consciente* y salida comprobada, registrado en `animation-names.ts`, `animations.ts` y `codigo-vivo-model.spec.ts` |
| **3. *Sin repetir*** | Las tablas «Entiende cada pieza» repetían la explicación; se quitaron las 785 el 2026-12-24 | Cada idea una sola vez; ver `ESTANDAR.md` |
| **4. *Red de seguridad*** | Muros de código largos rompen la lectura | Archivos completos (≥ 45 líneas) dentro de `<details><summary>Red de seguridad: …</summary>…</details>` |
| **5. *Rompe y comprueba · 2 min*** | Aprender pasivamente no fija conceptos | Experimento guiado al final de `#### Comprueba que funciona`: romper 1 línea, observar el fallo real y restaurar |
| **6. Mermaid a color** | Diagramas monocromáticos o con errores de parseo en Mermaid 11 | Paleta `%%{init: {'theme': 'base', ...}}%%` y **etiquetas entre comillas dobles** si llevan paréntesis/corchetes/barras (`id["Texto (info)"]`) |
| **7. Prueba en caliente obligatoria** | Módulos que solo corrían tests unitarios dejaban al alumno sin saber arrancar y probar el sistema real | Arrancar el servidor/app real (`./gradlew bootRun`, `flutter run`, `ng serve`), disparar petición real (`curl`, navegador, DevTools, WebSocket) y mostrar la respuesta real |
| **8. Un capítulo por tecnología** | Se llegaron a meter gRPC + SOAP + Ollama o WebSockets + SSE en un solo módulo superficial | Cada protocolo o tecnología independiente tiene su propio módulo dedicado en profundidad |
| **9. 100 % código comentado con intención** | Código sin comentarios convierte al alumno en transcriptor ciego | Todos los bloques fuente (`java`, `dart`, `ts`, `kotlin`, `yaml`, `sql`, `ruby`, `dockerfile`) explican el **porqué** de anotaciones, reglas, contratos y decisiones no obvias |
| **10. Herramientas corporativas reales** | Los temarios básicos omitían herramientas obligatorias en empresas | Incluir el stack corporativo de cada área: Swagger/OpenAPI, Lombok, MapStruct, Spotless/Checkstyle/Sonar (Java/Spring); BLoC, PKCE, Push, Flavors/GetIt/Fastlane (Flutter); ESLint/OpenAPI/Storybook (Frontend); Trivy/Helm/ArgoCD (DevOps) |

---

## 3. Cómo se ha construido hasta ahora (flujo reproducible)

Cuando migres o niveles un curso, sigue exactamente esta secuencia:

1. **Levantar o actualizar el laboratorio real:**
   - Para cursos sin proyecto dentro del repo, los laboratorios vivos se prueban en disco (por ejemplo `~/labs/...` en el entorno del alumno o un workspace temporal de scratch verificado en este Mac con las herramientas instaladas: Java 25, Gradle, Docker, Flutter 3.50.1 / Dart 3.14.0, Node 22).
   - **Importante:** al documentar comandos para el estudiante en los `.md`, usa siempre rutas portables como `~/labs/<curso>/...`, **nunca** rutas locales del equipo como `/Users/...` (el validador bloquea rutas privadas).
2. **Probar en caliente y capturar evidencias reales:**
   - Ejecutar `analyze` / compilación / tests reales y, además, levantar la app (`flutter run` / `flutter build web` / `./gradlew bootRun` / `ng serve`).
   - Capturar pantallazos reales con Google Chrome headless + CDP (`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` con `--remote-debugging-port`) o Playwright e inspeccionar cada PNG visualmente con `read_file` antes de publicarlo en `web/public/content/<curso>/figures/`.
3. **Redactar o actualizar `modulo-N.md` y `<curso>.track.ts`:**
   - Cada módulo tiene `### Tema N: <Nombre> · <Nivel> · <duración>` y **exactamente** los 3 subtítulos `#### Explicación`, `#### Ejemplos` y `#### Comprueba que funciona`.
   - Los párrafos no superan **90 palabras** (`web/scripts/quality-rules.mjs`).
   - El módulo de **`Proyecto final` / `Capstone` siempre debe ser el último** del curso (`validate-content.mjs` falla con `Proyecto final/Capstone adelantado` si aparece antes del penúltimo índice).
   - Registrar cada animación en 3 archivos TypeScript:
     - `web/src/app/animations/animation-names.ts`
     - `web/src/app/animations/animations.ts`
     - `web/src/app/animations/codigo-vivo/codigo-vivo-model.spec.ts`
     *(Importante: los slugs de `ANIMATION_TITLES` y los importados en `ALL` deben mantenerse sincronizados).*
4. **Sincronizar y validar antes de hacer commit:**
   ```bash
   cd web
   PATH="/opt/homebrew/opt/node@22/bin:$PATH" npm run sync:indices
   PATH="/opt/homebrew/opt/node@22/bin:$PATH" npm run validate:content
   PATH="/opt/homebrew/opt/node@22/bin:$PATH" ./node_modules/.bin/ng test --watch=false
   PATH="/opt/homebrew/opt/node@22/bin:$PATH" PLAYWRIGHT_CHANNEL="chrome" npx playwright test --project=desktop --reporter=line
   ```

---

## 4. Arquitectura clave del repositorio y CI/CD

| Ruta | Qué contiene |
|---|---|
| `web/` | Frontend principal Angular 21+ (`ng test` con Vitest, Playwright en `web/e2e/academy.spec.ts`) |
| `web/public/content/<curso>/` | Lecciones `modulo-N.md`, capturas `figures/` e índices autogenerados `topic-index.json`, `curriculum-catalog.json`, `curriculum-stacks/*.json` |
| `web/src/app/tracks/*.track.ts` | Metadatos de módulos, títulos cortos, niveles (`Fundamentos`, `Aplicación`, `Integración`, `Experto`), duraciones y listas `topics` |
| `web/src/app/animations/codigo-vivo/` | Animaciones interactivas paso a paso (`*Error típico → Solución*`) por módulo |
| `web/scripts/` | `sync-indices.mjs` (genera índices), `validate-content.mjs` y `quality-rules.mjs` (reglas editoriales y paridad) |
| `projects/farologistica-360/` | Proyecto real transversal (microservicios Java/Spring Boot, Keycloak OIDC/PKCE, mTLS, portal Angular, app Flutter offline, Floci cloud local) |
| `.github/workflows/ci.yml` | 4 jobs en cada push a `main`: `web` (content + unit + portal + builds + Playwright desktop), `farologistica-backend`, `farologistica-mobile` (Flutter 3.50.1) y `farologistica-live` (Docker Compose + mTLS + Keycloak + Floci) |
| `.github/workflows/cd-orangepi.yml` | Se dispara solo cuando el CI de `main` termina en verde (o a mano). Construye la imagen multi-arch (`arm64`/`amd64`), la publica en GHCR y la despliega con el runner `self-hosted` de la Orange Pi, que conserva las 3 últimas versiones para volver atrás |

---

## 5. Foto exacta del progreso de los 30 cursos (auditado el 2026-12-27 — 466 módulos, 2.031 temas)

### Grupo A — Cursos migrados a v4 y verificados recientemente

| Curso | Módulos v4 | Animaciones | Capturas reales | Bloq. código comentados | Estado real y qué se hizo |
|---|---:|---:|---:|---:|---|
| **`farologistica-360`** | 8 / 8 | 8 | 13 | **100 %** | Curso capstone referencia de v4; proyecto completo funcionando en Docker Compose, mTLS, Keycloak, Floci, Angular, Flutter y CI `farologistica-live` |
| **`flutter`** | 25 / 25 | 99 | 7 (6 PNG únicos) | **100 %** | Nivelado al 100 %: `M0–M24` incluyendo bloque corporativo BLoC/Cubit, PKCE/Biometría, Push/Deep Links, Flavors/`GetIt`/Fastlane, Proyecto final y *Rompe y comprueba* 25/25; probado además en emulador Android y simulador iPhone 17 |
| **`java`** | 17 / 17 | 85 | 3 | 88 % | `M0–M16` en v4 verificados en OpenJDK 25 + Gradle + JUnit 5 + Mockito + JDBC/H2 + JPA + HTTP en vivo + SLF4J/Logback; 3 capturas reales de terminal (M0, M1, M3) |
| **`spring-boot`** | 32 / 32 | 210 | 3 | 76 % | `M0–M31` en v4 (incluye WebSockets M16 con Tema 7 de dos copias y `enableStompBrokerRelay`/RabbitMQ STOMP + captura real en `:18081`/`:18082`, *Rompe y comprueba* 32/32, SSE, gRPC, SOAP, Ollama, bloque corporativo, PostGIS y despliegue final M31) |
| **`spring-microservices`** | 22 / 22 | 134 | 2 | 74 % | `M0–M21` en v4 incluyendo resiliencia, Zero-Trust mTLS/OAuth2, observabilidad, Outbox/Sagas, ArchUnit, pruebas de caos, *Rompe y comprueba* (22/22) y 2 capturas reales en M0 (OpenJDK 25) |

> **Nota honesta sobre Java / Spring Boot / Spring Microservices:** `java` (`3`), `spring-microservices` (`2`) y `spring-boot` (`3`) ya tienen capturas reales en `figures/`; en `spring-boot` M16 Tema 7 se ejecutaron en vivo las dos copias (`:18081` vs `:18082`) y `./gradlew test` con `reactor-netty`, mientras que el arranque de RabbitMQ STOMP (`compose.yaml`) queda marcado explícitamente como pendiente de Docker.

### Grupo B — Otros cursos de software, cloud e infraestructura ya en v4 (con brechas de nivelación)

| Curso | Módulos v4 | Animaciones | Capturas | Comentados | Rompe | Estado / qué falta |
|---|---:|---:|---:|---:|---:|---|
| **`angular`** | 36 / 36 | 276 | 43 | 86 % | 121 | M0–M35 verificados con Angular 22+, Cypress, Playwright, Storybook, ESLint y OpenAPI; *Rompe y comprueba* 36/36; faltan comentarios en bloques cortos restantes |
| **`clean-code`** | 19 / 19 | 129 | 3 | **99 %** | 19 | *Rompe y comprueba* cubierto (19/19) y 3 capturas reales (M0, M1, M10, OpenJDK 25) |
| **`docker`** | 20 / 20 | 81 | 80 | 89 % | 82 | Completo de cero a máster con salidas ejecutadas en Docker Engine 29+ |
| **`kubernetes`** | 21 / 21 | 84 | 80 | 81 % | 83 | Completo de cero a máster en k3s (Helm, cert-manager, Argo CD, operador con CRD en M19) |
| **`cloud`** | 32 / 32 | 130 | 59 | **100 %** | 103 | M0–M31 en v4 con Floci (AWS, Azure, GCP y OCI); comentarios al 100 % (98/98) y *Rompe y comprueba* 32/32 |
| **`ciberseguridad`** | 20 / 20 | 68 | 9 | **100 %** | 83 | M0–M19 verificados (incluye ejercicio de seguridad móvil en emulador Android); comentarios de intención al 100 % (95/95) |
| **`ios`** | 15 / 15 | 62 | 2 | **100 %** | 62 | Los 15 módulos verificados en runners macOS de GitHub; 2 capturas reales en M0 (Apple Swift 6.4.4); comentarios al 100 % (371/371) |
| **`linux`** | 14 / 14 | 42 | 3 | — | 17 | Reescrito completo en v4 con salidas ejecutadas; 3 capturas reales de terminal (M0, M1, M3 en macOS/bash); *Rompe y comprueba* 14/14 |
| **`react`** | 10 / 10 | 27 | 2 | **100 %** | 13 | Reescrito con proyecto real en Vite; 2 capturas reales (M0, M1 con Node 22 + tsx + Vite + Testing Library); comentarios al 100 % (97/97) |
| **`mongodb`** | 11 / 11 | 32 | 1 | **100 %** | 14 | Reescrito con laboratorios ejecutados (replica set, sharding y proyecto); comentarios al 100 % (59/59) y *Rompe y comprueba* 11/11; faltan capturas |
| **`pruebas-carga`** | 8 / 8 | 41 | 0 | 66 % | 8 | Verificado con k6, Newman y JMeter; *Rompe y comprueba* cubierto (8/8); sigue en `0` capturas porque requiere Docker + k6 (no instalados en este Mac) |
| **`stack-aurora`** | 11 / 12 | 33 | 2 | 60 % | 11 | M1–M11 en v4 ejecutables y con *Rompe y comprueba* (M0 es orientación); 2 capturas reales (M1 Node 22 + Express, M7 `node --test`) |

### Grupo C — Pendientes puntuales y cursos de matemáticas/ingeniería

1. **SQL (`sql`, 16/16 en v4):**
   - `M0–M15` completos en v4 con salidas ejecutadas (`modulo-14.md` migrado el 2026-12-27 con 3 animaciones `sqlx14-*`), 3 capturas reales en SQLite 3.54.0 (M0, M2, M13), comentarios de intención al **100 %** (60/60) y *Rompe y comprueba* en los **16/16** módulos.

2. **Matemáticas, Física, Circuitos, Electrónica y Control (12 cursos — 128 módulos):**
   - `control-1` (21), `senales-sistemas` (13), `control-2` (12), `ecuaciones-diferenciales` (12; 10 en v4), `electronica-i` (11), `matematicas-base` (11), `electronica-potencia` (10), `calculo` (9; 3 en v4), `fisica-em` (8), `circuitos-i` (8), `circuitos-ii` (7), `algebra-lineal` (6).
   - *Estado (26 dic 2026):* talleres resueltos y comprobados, 108 scripts Python ejecutados, 45 respuestas nuevas a «Detecta el error», 123 soluciones a «Retos para afianzar», gráficas en Física y revisión de 1.136 ecuaciones. Queda pendiente la revisión humana/docente de redacción y homogeneizar el formato v4 en los módulos de cálculo/EDO que aún conservan estructura clásica.

---

## 6. Qué falta y por qué (hoja de ruta ordenada)

| Prioridad | Objetivo | Por qué va aquí |
|---|---|---|
| **P0 (Hecho)** | Mantener **CI en verde (`web` E2E + `farologistica-*`)** y **CD Orange Pi / CloudFront** funcionando | Sin CI verde no hay garantía real de publicación en la Orange Pi ni protección contra regresiones |
| **P1 (Hecho)** | **Migrar `sql/modulo-14.md` a formato v4** | Completado el 2026-12-27 (SQL 16/16 en v4 con 3 animaciones `sqlx14-*`) |
| **P1.5 (En curso)** | **Capturas reales (`figures/*.png`)**: 20 nuevas capturas verificadas en 8 cursos (`java` 3, `clean-code` 3, `sql` 3, `linux` 3, `ios` 2, `react` 2, `stack-aurora` 2, `spring-microservices` 2) | Solo queda `pruebas-carga` en `0` (requiere Docker + k6, no instalados en este Mac), además de ampliar `mongodb` (1) y `spring-boot` (2) |
| **P2 (Hecho)** | **Comentarios de intención (Regla 9) y *Rompe y comprueba* (Regla 5)** | Comentarios al 100 % en `ios` (371/371), `sql` (60/60), `react` (97/97), `mongodb` (59/59), `cloud` (98/98) y `ciberseguridad` (95/95); *Rompe y comprueba* al **100 %** en los 18 cursos de software (337/337 módulos con práctica; `stack-aurora` M0 es orientación) |
| **P2.5 (Hecho)** | **Spring Boot M16 (WebSockets con varias copias y broker externo) y modularización de `lesson-viewer.ts`** | Completado el 2026-12-27: Tema 7 + animación `sb16-ws-broker` + captura real de 2 copias (`:18081`/`:18082`) + `enableStompBrokerRelay` compilado y probado (`reactor-netty`); `compose.yaml` RabbitMQ documentado (requiere Docker) |
| **P3** | **Revisión humana de matemáticas/ingeniería y activar Google Drive (`google-client-id`)** | Dependen de validación docente y credenciales OAuth del propietario (`docs/CUENTAS.md`) |

---

## 7. Trampas técnicas que ya resolvimos (evita perder horas)

1. **Node 22 en macOS:** el `PATH` por defecto puede no encontrar `node` o usar otra versión; ejecuta siempre herramientas `web/` prefijando:
   `PATH="/opt/homebrew/opt/node@22/bin:$PATH"`
2. **Flutter 3.50.1 + Dart 3.14.0 en este Mac:**
   - `package:flutter/material.dart` está marcado *deprecated* en Flutter 3.50.1 (`flutter analyze` falla/avisa); importa **`package:material_ui/material_ui.dart`**.
   - `freezed 4.0.3` exige `abstract class MiModelo with _$MiModelo` (o `sealed class` para uniones).
   - En `testWidgets` que llamen `tester.ensureSemantics()`, llama `semanticsHandle.dispose()` explícitamente antes de salir del callback (usar `addTearDown` falla la aserción de Flutter `_verifySemanticsHandlesWereDisposed`).
   - El laboratorio verificado completo de Flutter con los 39 tests vive en la sesión/scratch de la agente actual (`scratch/flutter-lab/aurora_app`), **no** dentro del repo Git (`FaroLab`) — si una nueva IA necesita correrlo, el alumno tiene su copia o puede recrearlo desde el código completo de `modulo-1.md..modulo-23.md` (los únicos archivos Flutter versionados dentro del repo son `projects/farologistica-360/mobile`).
3. **Playwright E2E vs servidor de desarrollo:**
   - En macOS Chrome local puede requerir `PLAYWRIGHT_CHANNEL="chrome"` si no se instaló el binario Chromium de Playwright.
   - `web/scripts/sync-indices.mjs` (`cleanTopicTitle`) elimina backticks y asteriscos de los títulos al generar `topic-index.json`, porque si quedan backticks literales (`\`required\``), el navegador renderiza `required` dentro de `<code>` y `academy.spec.ts` falla al comparar texto del DOM contra `topic-index.json`.
   - Siempre que cambies títulos de `### Tema N:` o `*.track.ts`, corre `npm run sync:indices` antes de `npm run validate:content`.
4. **Regla estricta de Capstone en `validate-content.mjs#L144`:**
   - Si un módulo lleva `"Proyecto final"` o `"Capstone"` en `title` o `shortTitle`, **debe** ocupar una de las dos últimas posiciones del track (`cur.id >= mods.length - 2`). Si añades módulos nuevos después, mueve el Proyecto Final al último índice (`mods.length - 1`).
5. **Sandbox del agente en macOS:**
   - `flutter`, `dart`, `git commit/push` y `curl` de red suelen fallar dentro del sandbox por caché en `/opt/homebrew/share/flutter/bin/cache/` o `.git/index.lock`. Intenta primero en modo sandbox y, solo si falla por permisos/red, reintenta con `BypassSandbox: true` manteniendo exactamente el mismo `toolSummary`.

---

## 8. Prompt listo para iniciar otra IA y retomar exactamente desde aquí

Copia y pega este bloque cuando abras una conversación nueva o cambies de modelo:

> Lee primero `docs/ESTADO_Y_CONTEXTO_IA.md`, `docs/ESTANDAR.md`, `docs/PLAN.md` y `docs/INSTRUCCIONES_AGENTE.md`.
> Verifica `git status` y revisa la tabla de cursos en `docs/ESTADO_Y_CONTEXTO_IA.md` (sección 5 y 6).
> Continúa con la siguiente prioridad pendiente (P1: nivelar `clean-code` y `angular` con comentarios al 100 % según Regla 9, capturas reales en Chrome/Playwright según Regla 1 y pruebas en caliente según Regla 7), ejecutando código real antes de redactar y validando siempre con `npm run sync:indices`, `npm run validate:content`, `ng test --watch=false` y Playwright desktop (`45/45`) antes de proponer commit/push.
