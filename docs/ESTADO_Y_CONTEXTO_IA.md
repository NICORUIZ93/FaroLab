# Estado, Contexto Maestro y Guía de Continuidad para IAs — FaroLab

> **Lectura obligatoria al iniciar cualquier nueva sesión o agente.** Este documento concentra el **para qué**, el **por qué**, el **cómo se hizo**, el **estado exacto** de los 26 cursos y **qué falta** en FaroLab para evitar que cualquier límite de contexto o cambio de IA haga perder criterio o repetir trabajo.

---

## 1. Para qué existe FaroLab y qué principio rige todo

**FaroLab** es una plataforma de aprendizaje técnico abierto (26 cursos de ingeniería de software, infraestructura, electrónica, matemáticas y control) construida como aplicación **Angular 21+** (`web/`) acompañada de un proyecto integrador real (**FaroLogística 360** en `projects/farologistica-360/`) y despliegue automatizado hacia **Orange Pi / GitHub Actions**.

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
| **3. *Entiende cada pieza antes de programar*** | El alumno veía 60 líneas sin modelo mental | Tabla de 3 columnas (`Pieza \| Por qué existe \| Qué se rompe si falta`) antes del archivo completo |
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

## 5. Foto exacta del progreso de los 26 cursos (auditado el 2026-12-14)

### Grupo A — Cursos migrados a v4 y verificados recientemente

| Curso | Módulos v4 | Animaciones | Capturas reales | Bloq. código comentados | Estado real y qué se hizo |
|---|---:|---:|---:|---:|---|
| **`farologistica-360`** | 8 / 8 | 8 | 13 | 81 % | Curso capstone referencia de v4; proyecto completo funcionando en Docker Compose, mTLS, Keycloak, Floci, Angular, Flutter y CI `farologistica-live` |
| **`flutter`** | 24 / 24 | 96 | 7 (6 PNG únicos) | **100 %** (118/118) | Nivelado al 100 %: `M0–M18` + bloque corporativo `M19` BLoC/Cubit (`flutter_bloc`), `M20` PKCE/SecureStorage/Biometría, `M21` Push FCM/Deep Links, `M22` Flavors/`GetIt`/Fastlane + `M23` Proyecto final `AuroraBootstrapApp`; `aurora_app` validada con `39/39` tests reales (`build_runner`/`@freezed`, `testWidgets`, Golden Test, `integration_test`) y pasos en caliente |
| **`java`** | 16 / 16 | 82 | 0 | 88 % (`100 %` en última revisión editorial; algunos ejemplos bash/otros) | `M0–M15` en v4 verificados en OpenJDK 25 + Gradle + JUnit 5 + Mockito + JDBC/H2 + JPA + HTTP en vivo + JPMS + JFR/JMH + Tienda Aurora CLI/HTTP |
| **`spring-boot`** | 28 / 28 | 188 | 0 | 82 % (código fuente comentado al 100 % tras revisión M0–M27) | Incluye WebSockets (`M16`), SSE (`M17`), gRPC, SOAP, Ollama separados en módulos propios (`M18–M20`) y bloque corporativo OpenAPI/Swagger, Lombok, MapStruct, Spotless/Checkstyle/Sonar (`M23–M26`) antes de `M27` |
| **`spring-microservices`** | 19 / 19 | 117 | 0 | 63 % | `M0–M18` en v4 incluyendo resiliencia, Zero-Trust mTLS/OAuth2, observabilidad, Outbox/Sagas, ArchUnit 1.4.1 y pruebas en caliente en `reparto-ms` |

> **Nota honesta sobre Java / Spring Boot / Spring Microservices:** aunque la estructura v4, animaciones, pruebas en caliente y comentarios están hechos, **tienen `0` capturas reales en `figures/`** (faltan pantallazos reales de Swagger UI, Grafana/Prometheus, reportes HTML de Gradle/Checkstyle o `reparto-ms` en vivo), y en `spring-boot` sigue abierto reproducir uno a uno los laboratorios de `M3–M18` sobre Docker + Java 25 actualizado como marca `docs/PLAN.md`.

### Grupo B — Cursos ya en estructura v4, pero con deuda de nivelación (Reglas 1, 7, 9, 10)

| Curso | Módulos v4 | Animaciones | Capturas | Comentados | Qué falta exactamente y por qué |
|---|---:|---:|---:|---:|---|
| **`clean-code`** | 19 / 19 | 129 | 0 | **100 %** (311/311, 14 dic) | Falta añadir capturas reales (Gradle/ArchUnit/Jacoco) y verificar todos los módulos con pruebas en caliente de `reparto` |
| **`angular`** | 35 / 35 | 272 | 44 (todos los capítulos menos M3–M5 tienen al menos una; M0, M3, M4, M5 con varias) | 87 % (796/915) | Migración v4 completa en M0–M34 (14 dic 2026): todos los ejemplos ejecutados en Angular 22.3.1 con build de producción y navegador real (M7 18/18, M8 19/19, M9 22/22, M10 18/18, M11 18/18, M12 19/19, M13 12/12, M14 19/19, M15 15/15, M16 19/19, M17 13/13, M18 23/23, M19 11/11, M20 22/22, M21 23/23, M22 21/21 con ng test, M23 10 pruebas Playwright + 3/3, M24 11/11 con login real, M25 4/4 + nginx en Docker, M26 17/17 con NgRx, M27 13/13, M28 12/12 con CDK, M29 9/9 con SSR real, M30 13/13 con teclado, M31 19/19, M32 con Nx 24.1.1 y Native Federation 22.3.0 reales, M33 14/14 en proyecto Expo, M34 15/15 + 5/5 pruebas). Todos con tablas «Entiende cada pieza». «Rompe y comprueba» en M13–M34 (M33 usa su tema 8). Capturas reales en todos los capítulos (14 dic). Comentarios de intención en M30–M34 (14 dic; 139 bloques, verificados de nuevo sin cambios). Herramientas de empresa (Regla 10) agregadas y probadas: ESLint/Prettier (M25 tema 8), cliente OpenAPI con ng-openapi-gen (M16 tema 7) y Storybook 11 (M27 tema 8). Pendiente menor: 145 bloques cortos sin comentario en M1–M29. Herramienta en `tools/verificador-angular/` |
| **`docker`** | 20 / 20 | 80 | 80 (4 por capítulo) | — | Migración v4 completa en M0–M19 (15 dic 2026), de cero a nivel master: cada salida ejecutada con Docker Engine 29.10.1 (Compose 5.8, BuildKit 0.35) con `tools/verificador-docker/verif.py`; «Rompe y comprueba» probados. Curso autónomo: todo vive en `~/labs/docker/aurora`. M14 (GitHub Actions): los flujos se revisaron con actionlint y los scripts que llaman se ejecutaron; la ejecución dentro de GitHub no se pudo correr aquí. M16 tema 4 y M17 se verificaron en un motor con cgroup v1 (el script de M17 cubre v1 y v2) |
| **`kubernetes`** | 20 / 20 | 80 | 80 (4 por capítulo) | — | Migración v4 completa en M0–M19 (15 dic 2026), de cero a nivel master: cada salida ejecutada en un clúster k3s v1.37.3 (un nodo, Traefik 3.7, metrics-server, local-path) con `tools/verificador-docker/verif.py`; Helm 4.3.3, cert-manager 1.21.3, Argo CD 3.6.6 (chart 10.20.12), Gitea 28.4, PostgreSQL 18 y PostgREST 16.8 reales. «Rompe y comprueba» probados. Curso autónomo: todo vive en `~/labs/kubernetes/aurora`. Nota honesta: el clúster de verificación corre en el espacio de trabajo en la nube (host con cgroup v1), no en Docker Desktop del Mac; los capítulos indican qué cambia en Docker Desktop/k3d (dirección de entrada, metrics-server). La imagen de redis de Argo CD se trajo por el espejo de Docker Hub porque ecr-public limitaba las descargas desde este entorno |

### Grupo C — Cursos aún sin migrar a metodología v4 (`v4 = 0`)

Divididos en dos bloques muy claros para priorizar:

1. **Software, Cloud e Infraestructura (6 cursos — 104 módulos; `docker` y `kubernetes` ya migrados):**
   - `cloud` (15 módulos M0–M14, formato v4 verificado con Floci; retirados los antiguos 15–35 el 2026-12-15)
   - `ciberseguridad` (18 módulos en v4 desde el 2026-12-23, 158 salidas verificadas con `tools/verificador-docker`; faltan Active Directory, móvil, memoria completa e IA)
   - `ios` (15 módulos, 81 % comentados, 98 imgs — texto muy largo ~16.8k palabras/módulo sin formato v4)
   - `sql` (14 módulos, 5 % comentados, 0 imgs)
   - `linux` (13 módulos, 0 imgs)
   - *Por qué importan:* aquí faltan laboratorios ejecutados reales (Floci, Docker Compose real, PostgreSQL/SQLite vivo, Kind/k3d, Swift/XCTest), Código Vivo y las 10 reglas de `ESTANDAR.md`.

2. **Matemáticas, Física, Circuitos, Electrónica y Control (12 cursos — 119 módulos):**
   - `control-1` (21), `senales-sistemas` (13), `control-2` (12), `electronica-i` (11), `electronica-potencia` (10), `matematicas-base` (10), `calculo` (9), `fisica-em` (8), `circuitos-ii` (7), `algebra-lineal` (6), `circuitos-i` (4), `ecuaciones-diferenciales` (3, solo M2 migrado).
   - *Criterio clave:* varios ya tienen visuales HTML o figuras (`electronica-i` 93, `senales-sistemas` 71, `circuitos-ii` 46, `control-1` 15), pero carecen de bloques Código Vivo/pasos homogéneos o scripts Python ejecutados/comentados donde apliquen. Consultar `validate-content.mjs` porque matemáticas e ingeniería tienen reglas propias de ejemplos (pasos/prácticas/tablas en lugar de animación obligatoria).

---

## 6. Qué falta y por qué (hoja de ruta ordenada)

| Prioridad | Objetivo | Por qué va aquí |
|---|---|---|
| **P0 (Hecho hoy)** | Mantener **CI en verde (`web` E2E + `farologistica-*`)** y **CD Orange Pi** funcionando | Sin CI verde no hay garantía real de publicación en la Orange Pi ni protección contra regresiones |
| **P1** | **Capturas + pruebas en caliente de `clean-code`** (Angular cerrado el 14 dic: M0–M34 verificado, «Rompe y comprueba», capturas, comentarios M30–M34 y herramientas de empresa) | clean-code tiene comentarios al 100 % pero 0 capturas |
| **P1.5** | **Agregar capturas reales (`figures/*.png`) y re-verificar M3–M18 en `java`, `spring-boot` y `spring-microservices`** | Tienen 0 imágenes reales frente a `farologistica-360` y `flutter`; el alumno necesita ver evidencia visual de Swagger, métricas y endpoints vivos |
| **P2** | **Migrar Software/Infra (`sql`, `linux`, `ios`; `docker`, `kubernetes`, `cloud` y `ciberseguridad` ya hechos) a v4 real** | Cursos técnicos centrales con promedio bajo y sin `animacion` ni laboratorio probado paso a paso |
| **P3** | **Completar visual/práctica en Matemáticas, Circuitos, Electrónica y Control** (los visuales HTML ya están depurados: quedan 15 y todos enlazados) | Unificar la experiencia de talleres y cálculos verificados con Python/KaTeX sin romper las pruebas existentes de `academy.spec.ts` |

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
