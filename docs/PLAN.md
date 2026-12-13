# Plan maestro del proyecto FaroLab

> Estándar vigente: [`ESTANDAR.md`](ESTANDAR.md). Este archivo es la lista central de tareas activas.

Revisado el 13 de diciembre de 2026. Toda migración pendiente aplica la metodología visual y de aprendizaje
consciente definida en [`ESTANDAR.md`](ESTANDAR.md) y validada en `FaroLogística 360` (capturas reales enmarcadas,
Código Vivo *Error típico → Solución*, tabla *Entiende cada pieza*, código extenso en desplegable *Red de seguridad*,
Mermaid a color y *Rompe y comprueba*). Los planes curriculares y diseños específicos (`PLAN_DE_TRABAJO.md`,
`COURSE_DESIGN_MICROSERVICIOS_JAVA_SPRING_BOOT.md` y `PROJECT_FAROLOGISTICA_360.md`) se mantienen como referencias de
alcance limitado; no sustituyen este plan ni el estándar vigente.

## P1 · Contenido (prioridad Java, Spring Boot, Microservicios y Flutter)

- [x] **FaroLogística 360 (M0–M7): curso completo y proyecto real verificado en vivo y en CI.** (2026-12-13: 8 módulos con capturas reales, Código Vivo *Error → Solución*, desglose por piezas, *Rompe y comprueba*, 24 diagramas Mermaid a color, stack Docker Compose + Floci + mTLS + Keycloak + Flutter + Angular validado en local y en GitHub Actions `farologistica-live`.)
- [x] **Quitar el texto de relleno repetido** (2026-11-24: 8 secciones de plantilla en 1.301 temas, más las plantillas «Entender X te permite…», «Este tema te guía por…» y la frase genérica de analogías; −53.000 líneas).
- [ ] **Reescribir con contenido propio de cada tema (con la nueva metodología consciente)** las secciones quitadas (por qué existe, qué se rompe si falta, *Rompe y comprueba*), curso por curso: `spring-microservices` (M7–M11 y M13–M15), `flutter` (M0–M19), `node-microservices`, `ios` y resto del catálogo.

- [x] **Quitar notas internas de las lecciones.** (2026-11-24: rutas cambiadas a `~/labs/…`, notas de visual eliminadas, nombres `floci-` de Angular corregidos.) 38 archivos (23 de Java) citan rutas temporales como `/tmp/opencode/aurora-m16`; además hay textos como "No hay visual aprobado para M1 todavía" (Spring Boot M1–M2). Buscar con `grep -rnE '/tmp/|opencode|No hay visual aprobado' web/public/content`.
- [ ] **Revisar las notas de verificación internas** (conteo histórico: 106 notas en 41 archivos; volver a contar): ejecutar el laboratorio y poner la salida real, o reescribir la nota para el estudiante.
- [x] **Spring Boot: decidir Maven o Gradle.** (2026-12-11: decisión fijada en Gradle con Kotlin DSL y wrapper; los módulos 0–18 usan `./gradlew`, `build.gradle.kts` y `settings.gradle.kts`.).
- [ ] **Spring Boot M3–M18: verificar los laboratorios con Gradle, Java 25 y Docker.** Los capítulos ya fueron reescritos para Spring Boot 4.2; falta reproducir las prácticas completas y actualizar las salidas que no coincidan.
- [x] **Spring Boot M3–M20: corregir la fecha falsa de verificación.** (2026-12-05: retiradas las referencias falsas `2026-05-22` + `JDK 27` en 13 módulos de `spring-boot`.)
- [x] **Microservicios con Spring Boot: ampliar módulos 7–15.** (2026-12-13: Tanda 1A M7–M9, Tanda 1B M10–M11 y Tanda 1C M13–M15 migrados a metodología v4 — curso 16/16 en formato vigente; pendiente opcional Tanda 1D para enriquecer M0–M6/M12 con capturas v4.)
- [ ] **Spring Boot — ampliar integraciones web (dentro de `spring-boot`, sin crear curso aparte):** agregar módulos v4 antes de `Proyecto final` cubriendo WebSockets, Server-Sent Events (SSE), gRPC + Protocol Buffers, SOAP/WSDL empresarial e integración con LLM/IA local (Ollama) + nota de legado EJB/Jakarta EE (REST y GraphQL ya viven en `spring-boot`).
- [ ] **Microservicios con Node.js (16 módulos): ampliar.** ~1.300 palabras por módulo; M12–M15 anuncian 5 temas y desarrollan 4.
- [ ] **Alinear lo que se anuncia con lo que se escribe en todos los cursos.** El conteo histórico halló 85 de 319 módulos; en la auditoría actual Spring Boot quedó alineado y se corrigió el único desfase detectado en Microservicios con Spring Boot M15. La validación automatizada track/Markdown ahora cubre estos dos cursos Spring; falta recalcular y revisar los demás cursos.
- [x] **Retirar la compatibilidad del formato heredado.** Se migró el módulo 2 de Ecuaciones Diferenciales y se retiró del validador la rama de seis temas. Otros capítulos con estructuras distintas a la validada permanecen intactos y no se convierten automáticamente.
- [ ] **Agregar pantallazos reales.** Solo Control 1 tiene imágenes; el resto usa Mermaid o visuales HTML.

## P2 · Índice y navegación

- [x] **Sacar las secciones que no son temas del índice.** (2026-12-05: depuradas 67 entradas operacionales en `web/public/content/topic-index.json`, quedando 1.671 temas; `README.md` actualizado.)
- [x] **Recrear el chequeo de paridad de módulos.** (2026-12-05: creado `web/scripts/validate-content.mjs` con script `npm run validate:content` para paridad, enlaces, fechas y ruido en el índice.)

## P3 · Visuales

- [ ] **Decidir qué hacer con los 34 visuales HTML sin usar** (de 63; ~9,5 MB, 23 de Java): enlazarlos desde su lección o moverlos a la rama `archivo`.
- [ ] **Reducir el peso de los visuales** (~800 KB cada uno por fuentes incrustadas).
- [x] **Piloto de visuales animados** con Dashmotion y Animdiagram (ver [referencias](REFERENCIAS.md#repositorios-y-herramientas)).
- [ ] **Extender las figuras animadas** a más temas de Java, Spring Boot y Microservicios.

## P4 · Repositorio y herramientas

- [x] **Quitar o restaurar la insignia de CI del README.** (2026-12-04: retirada; 2026-12-05: creado `.github/workflows/ci.yml` para correr `validate:content`, tests y build.)
- [ ] **Crear la sincronización con Notion** (GitHub Action) que se había decidido; no existe en el repo.
- [ ] **Dejar el prompt de continuación para otra IA** (pedido el 2026-11-20); no existe.
- [x] **Dejar el repo solo con `main`.** (2026-12-11: eliminadas las 6 ramas locales integradas, los 2 stashes y podado el worktree prunable.)
- [x] **Decidir el cambio sin commitear de `web/package.json`** (bloque `allowScripts`). (2026-12-04: sin cambios pendientes.)
- [x] **Quitar locks viejos de git.** (2026-12-04: retirados.)
- [x] **Limpiar `.gitignore`.** (2026-12-04: sin referencias a skills inexistentes.)
- [x] **Carpetas vacías:** `scripts/tests/` y `docs/course-design/`. (2026-12-04: retiradas.)
- [x] **Actualizar el comentario de `web/src/app/course-data.ts`.** (2026-12-04: corregido; Cloud tiene 36 módulos, 0–35.)
- [x] **Consolidar el plan activo y archivar la auditoría inicial.** (2026-12-11: `PLAN.md` reemplaza las listas generales anteriores; la auditoría de referencia se conserva en `docs/historico/`.)

## P5 · Código de la app

- [/] **Partir `web/src/app/course/lesson-viewer.ts`** (2026-12-05: extraídos `lesson-math.ts` y `lesson-diagrams.ts` con tests; queda pendiente extraer bloques educativos y ejercicios.)
- [/] **Agregarle tests al lector de lecciones** (2026-12-05: añadidos `lesson-math.spec.ts`, `lesson-diagrams.spec.ts`, `content.service.spec.ts` y prueba de cuota en `progress.service.spec.ts`.)
- [x] **Correr y dejar verde** `npm test -- --watch=false`, `npm run build` y `npm run e2e`. (2026-12-11: Vitest 157/157, build verde y Playwright 90/90.)
