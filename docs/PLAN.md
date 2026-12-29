# Plan maestro del proyecto FaroLab

> Estándar vigente: [`ESTANDAR.md`](ESTANDAR.md). Este archivo es la lista central de tareas activas.

Revisado el 27 de diciembre de 2026. Documentación maestra de continuidad y arquitectura para agentes en [`ESTADO_Y_CONTEXTO_IA.md`](ESTADO_Y_CONTEXTO_IA.md). Toda migración pendiente aplica las 10 reglas de la metodología visual y de aprendizaje consciente definidas en [`ESTANDAR.md`](ESTANDAR.md) y validadas en `FaroLogística 360` y `Flutter`. Los planes curriculares y diseños específicos (`PLAN_DE_TRABAJO.md`, `COURSE_DESIGN_MICROSERVICIOS_JAVA_SPRING_BOOT.md` y `PROJECT_FAROLOGISTICA_360.md`) se mantienen como referencias de alcance limitado; no sustituyen este plan ni el estándar vigente.

## P1 · Contenido (prioridad Java, Spring Boot, Microservicios, Flutter y Angular/Clean Code)

- [x] **FaroLogística 360 (M0–M7): curso completo y proyecto real verificado en vivo y en CI.** (2026-12-13: 8 módulos con capturas reales, Código Vivo *Error → Solución*, desglose por piezas, *Rompe y comprueba*, 24 diagramas Mermaid a color, stack Docker Compose + Floci + mTLS + Keycloak + Flutter + Angular validado en local y en GitHub Actions `farologistica-live`.)
- [x] **Flutter (M0–M23): migración completa v4, pruebas en caliente, capturas reales y bloque corporativo.** (2026-12-14: 24/24 módulos v4, 96 animaciones Código Vivo, 6 capturas PNG reales de `aurora_app`, 100 % bloques fuente comentados, `build_runner`/`@freezed`, Golden Test, `integration_test`, BLoC/Cubit M19, PKCE/Biometría M20, Push/Deep Links M21, Flavors/`GetIt`/Fastlane M22 y Proyecto final M23; 39/39 tests Flutter en verde.)
- [x] **Java (M0–M15), Spring Boot (M0–M27) y Spring Microservices (M0–M18): migración v4, pruebas en caliente, 100 % código comentado y bloque corporativo Spring (`M23–M26`).** (2026-12-13: OpenJDK 25 + Gradle + ArchUnit 1.4.1 + separación de WebSockets/SSE/gRPC/SOAP/Ollama + OpenAPI/Lombok/MapStruct/Spotless/Sonar.)
- [ ] **Nivelar `clean-code` (19 módulos) y `angular` (35 módulos) con Reglas 1, 7, 9 y 10** (medido el 2026-12-29, bloques de código con algún comentario: `clean-code` 98 %, `angular` 82 %; lo que queda son fragmentos cortos o ejemplos con error a propósito, añadir capturas reales y herramientas corporativas) y agregar capturas reales `figures/` en `java`, `spring-boot` y `spring-microservices`.
- [x] **Quitar el texto de relleno repetido** (2026-11-24: 8 secciones de plantilla en 1.301 temas, más las plantillas «Entender X te permite…», «Este tema te guía por…» y la frase genérica de analogías; −53.000 líneas).
- [/] **Migrar a v4 el resto del catálogo** (actualizado 2026-12-27): ya están migrados/verificados `docker` (20 mods), `kubernetes` (21), `cloud` (32, M0–M31), `ciberseguridad` (20), `linux` (14), `sql` (**16/16** — `modulo-14.md` migrado a v4), `react` (10), `mongodb` (11), `pruebas-carga` (8), `ios` (15, verificados en runners macOS) y `stack-aurora` (11/12; M0 es orientación). Los 12 cursos de matemáticas/ingeniería (128 módulos) cuentan con talleres resueltos, scripts Python comprobados, respuestas de retos/«Detecta el error» y gráficas. Sigue pendiente el bloque de capturas reales (`figures/`).
- [x] **Ampliar el curso de Cloud a lo que ofrece Floci** (floci.io: AWS, Azure, GCP y OCI). Regla: solo entra lo que se comporta de verdad en Floci; si solo guarda datos, se dice. Hecho: M14 y M15 rehechos con ejecución real y **M17–M31 completados** (2026-12-26). Orden ejecutado:
  - [x] M18 Mapa completo (2026-12-24): los 139 servicios que reporta Floci 2.7.0, probados y clasificados (laboratorio, motor real, actúa, guarda, responde, simulado, parcial).
  - [x] M19 Contenedores: ECR, EKS y autoescalado (2026-12-24), recorrido desde la página con los botones «Copiar» en una terminal limpia. EKS funciona; el fallo era del entorno (ver `tools/verificador-docker/k3s-eks.sh`)
  - [x] M20 Entrega continua (2026-12-25): CodeBuild, CodeDeploy canario con validador y CodePipeline de 4 etapas, ejecutado completo desde cero. Los tres actúan de verdad en Floci 2.7.0.
  - [x] M21 Automatización (2026-12-26): Scheduler con cola de muertos, Pipes con filtro y SES con plantillas, ejecutado completo desde cero.
  - [x] M22 Borde (2026-12-26): CloudFront (orígenes, rutas, cabeceras), ACM y vigilancia de vencimiento, ejecutado desde cero. WAF y la caché solo se guardan en Floci y la lección lo dice.
  - [x] M23 Auditoría (2026-12-26): CloudTrail (quién, archivos del rastro) y Verified Permissions con Cedar actúan; Config solo guarda la regla y la lección lo dice. Ejecutado desde cero.
  - [x] M24 Más bases (2026-12-26): OpenSearch, DocumentDB, Neptune (Gremlin) y Redshift (COPY desde S3) con motores reales, ejecutado desde cero. Redshift corre sobre PostgreSQL y la lección lo dice. Aurora se ve en el M12.
  - [x] M25 (2026-12-26): AppSync (GraphQL sobre DynamoDB), MSK (Redpanda) y Amazon MQ (RabbitMQ) actúan de verdad en Floci 2.7.0, ejecutado desde cero.
  - [x] M26 (2026-12-26): asistente con S3 Vectors (búsqueda real, filtro por audiencia, prueba de recuperación) y Bedrock simulado, declarado en la lección. Ejecutado desde cero.
  - [x] M27 (2026-12-26): etiquetas, estimación con Pricing (precios de muestra), restauración PITR y por respaldo en DynamoDB y S3 Object Lock actúan; Budgets y AWS Backup solo se guardan. Ejecutado desde cero.
  - [x] M28 Azure (2026-12-26): Policy, Blob y SAS, Queue y Key Vault con floci-az 0.20.0, ejecutado desde cero. El emulador no rechaza el acceso anónimo a blobs ni valida contraseñas; la lección lo dice.
  - [x] M29 Google Cloud con floci-gcp (Storage, Pub/Sub, Firestore, permisos sobre secretos)
  - [x] M30 Oracle Cloud con floci-oci (Object Storage, Queue, NoSQL, políticas Deny)
  - [x] M31 Proyecto final (facturación con prueba de aceptación, ejecutado desde cero), siempre en el último módulo (el M16 es el proyecto integrador de la primera parte)
- [x] **Balanceo de carga donde corresponde** (2026-12-24/27): Docker M15 T5, Kubernetes M3 T5, Cloud M14 T3–T4 y M15, SQL M14 T3, Spring Microservices M4 T7 y **Spring Boot M16 T7** (`enableStompBrokerRelay` + captura real de 2 copias `:18081`/`:18082`; `compose.yaml` de RabbitMQ STOMP documentado para cuando haya Docker).
- [ ] **Autonomía de los cursos** (regla en `docs/ESTANDAR.md`, auditoría en `docs/AUDITORIA_AUTONOMIA.md`). Hecho el 2026-12-14: ningún curso depende de otro (validador); «Punto de partida» con proyectos descargables compilados en Spring Boot 1–15, 21, 22 y 27, Clean Code 11–18 y Angular; Spring Microservices M0 con su propio `reparto-api.zip`. Hecho el 2026-12-15: **Spring Boot 16–20 y 23–26 reescritos** (cada uno genera su proyecto en start.spring.io, con salidas ejecutadas; en 19 y 26 se indica qué solo corre fuera, como el servidor Sonar y GitHub Actions). Pendiente: aplicar la regla al migrar a v4 `ios`, `cloud`, `linux`, `sql`, `ciberseguridad` y matemáticas: esos cursos siguen en el formato anterior y su autonomía se resuelve en la migración.

- [x] **Quitar notas internas de las lecciones.** (2026-11-24: rutas cambiadas a `~/labs/…`, notas de visual eliminadas, nombres `floci-` de Angular corregidos.) 38 archivos (23 de Java) citan rutas temporales como `/tmp/opencode/aurora-m16`; además hay textos como "No hay visual aprobado para M1 todavía" (Spring Boot M1–M2). Buscar con `grep -rnE '/tmp/|opencode|No hay visual aprobado' web/public/content`.
- [ ] **Revisar las notas de verificación internas** (conteo histórico: 106 notas en 41 archivos; volver a contar): ejecutar el laboratorio y poner la salida real, o reescribir la nota para el estudiante.
- [x] **Spring Boot: decidir Maven o Gradle.** (2026-12-11: decisión fijada en Gradle con Kotlin DSL y wrapper; los módulos 0–18 usan `./gradlew`, `build.gradle.kts` y `settings.gradle.kts`.).
- [/] **Spring Boot M3–M31: verificar los laboratorios con Gradle, Java 25 y Docker.** (2026-12-29: cada capítulo reconstruido con el código de la lección compila y pasa sus pruebas; M30 ejecutado con k6, Newman y JMeter, y el flujo `curl` del M31 coincide con lo escrito. Salidas de ejecución contrastadas en M3–M7, M16–M20 y M23–M25; en M22 se ejecutaron las pruebas, capas, CDS, imagen Docker e imagen nativa (no se compararon sus salidas de los temas 1–4 y 7, ni el ejemplo 3 del tema 5). Los proyectos aparte de `spring-extra` (version, tenant, quartz, mongo, elastic, otel, nativo e IA) ejecutados.)
- [x] **Spring Boot M3–M20: corregir la fecha falsa de verificación.** (2026-12-05: retiradas las referencias falsas `2026-05-22` + `JDK 27` en 13 módulos de `spring-boot`.)
- [x] **Microservicios con Spring Boot: ampliar módulos 7–15.** (2026-12-13: Tanda 1A M7–M9, Tanda 1B M10–M11 y Tanda 1C M13–M15 migrados a metodología v4 — hoy son 19 módulos, M0–M18, todos en v4; pendiente opcional enriquecer M0–M6/M12 con capturas reales.)
- [x] **Spring Boot — ampliar integraciones web (dentro de `spring-boot`, sin crear curso aparte):** (2026-12-13: separados en módulos propios — M16 WebSockets, M17 SSE, M18 gRPC, M19 SOAP/WSDL y M20 IA local con Ollama —; el Proyecto final quedó en M27, después del bloque corporativo M23–M26.)
- [ ] **Microservicios con Node.js: decidir.** El curso ya no existe en el catálogo (se retiró). Queda pendiente decidir si se crea la ruta Node dentro de Microservicios, como se acordó el 24 de noviembre, o si se descarta.
- [x] **Alinear lo que se anuncia con lo que se escribe en todos los cursos.** (2026-12-29: `validate-content.mjs` compara títulos y número de temas de cada track contra su Markdown en todos los cursos; 0 errores.)
- [x] **Retirar la compatibilidad del formato heredado.** Se migró el módulo 2 de Ecuaciones Diferenciales y se retiró del validador la rama de seis temas. Otros capítulos con estructuras distintas a la validada permanecen intactos y no se convierten automáticamente.
- [ ] **Agregar pantallazos reales.** (2026-12-28: se retiraron las 20 imágenes de terminal del 27: repetían como imagen la salida ya escrita en la lección. Un pantallazo solo se agrega si muestra algo que el texto no muestra, como una interfaz o una consola web.)

## P2 · Índice y navegación

- [x] **Sacar las secciones que no son temas del índice.** (2026-12-05: depuradas 67 entradas operacionales en `web/public/content/topic-index.json`, quedando 1.671 temas; tras las migraciones del 13–14 dic el índice tiene 1.664 temas en 383 módulos.)
- [x] **Recrear el chequeo de paridad de módulos.** (2026-12-05: creado `web/scripts/validate-content.mjs` con script `npm run validate:content` para paridad, enlaces, fechas y ruido en el índice.)

## P3 · Visuales

- [x] **Visuales HTML sin usar.** (Revisado el 14 dic 2026: quedan 15 en `web/public/visuals/temas/`, 2,8 MB en total, y todos están enlazados desde alguna lección.)
- [ ] **Reducir el peso de los visuales** que todavía incrustan fuentes.
- [x] **Piloto de visuales animados** con Dashmotion y Animdiagram (ver [referencias](REFERENCIAS.md#repositorios-y-herramientas)).
- [ ] **Extender las figuras animadas** a más temas de Java, Spring Boot y Microservicios.

## P4 · Repositorio y herramientas

- [x] **Quitar o restaurar la insignia de CI del README.** (2026-12-04: retirada; 2026-12-05: creado `.github/workflows/ci.yml` para correr `validate:content`, tests y build.)
- [ ] **Crear la sincronización con Notion** (GitHub Action) que se había decidido; no existe en el repo.
- [x] **Dejar el prompt y contexto de continuación para otras IAs.** (2026-12-14: creado [`ESTADO_Y_CONTEXTO_IA.md`](ESTADO_Y_CONTEXTO_IA.md) con el por qué, cómo, estado exacto de 26 cursos, trampas resueltas y prompt de arranque.)
- [x] **Dejar el repo solo con `main`.** (2026-12-11: eliminadas las 6 ramas locales integradas, los 2 stashes y podado el worktree prunable.)
- [x] **Decidir el cambio sin commitear de `web/package.json`** (bloque `allowScripts`). (2026-12-04: sin cambios pendientes.)
- [x] **Quitar locks viejos de git.** (2026-12-04: retirados.)
- [x] **Limpiar `.gitignore`.** (2026-12-04: sin referencias a skills inexistentes.)
- [x] **Carpetas vacías:** `scripts/tests/` y `docs/course-design/`. (2026-12-04: retiradas.)
- [x] **Actualizar el comentario de `web/src/app/course-data.ts`.** (2026-12-04: corregido; Cloud tiene 36 módulos, 0–35.)
- [x] **Consolidar el plan activo y archivar la auditoría inicial.** (2026-12-11: `PLAN.md` reemplaza las listas generales anteriores; la auditoría de referencia se conserva en `docs/historico/`.)

## P5 · Código de la app

- [x] **Partir `web/src/app/course/lesson-viewer.ts`** (2026-12-27: extraídos `lesson-math.ts`, `lesson-diagrams.ts`, `lesson-editorial.ts` y `lesson-exercises.ts`; `lesson-viewer.ts` bajó de 2.337 a 1.440 líneas.)
- [x] **Agregarle tests al lector de lecciones** (2026-12-27: `lesson-math.spec.ts`, `lesson-diagrams.spec.ts`, `lesson-editorial.spec.ts`, `lesson-exercises.spec.ts`, `content.service.spec.ts` y prueba de cuota en `progress.service.spec.ts`.)
- [x] **Correr y dejar verde** `npm test -- --watch=false`, `npm run build` y `npm run e2e`. (2026-12-14: corregido `cleanTopicTitle` en `sync-indices.mjs` y ancla de práctica en `academy.spec.ts` para dejar CI E2E `45/45` y Vitest en verde.)
