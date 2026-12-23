# Referencias para cursos y contenido de FaroLab

Guía consolidada de referencias didácticas, libros, recursos, repositorios, herramientas y material visual. Los recursos de terceros sirven para orientar la cobertura; no se copia su contenido en las lecciones.

## Videos: criterios de selección

1. **Candidatos.** Entre 8 y 10 videos, de varias búsquedas distintas en español (no solo la primera).
2. **Filtro.** En español, se puede insertar en otra página (`playableInEmbed`), duración adecuada al tema.
3. **Transcripción completa.** Se lee la transcripción del video para comprobar:
   - que explica desde cero y no se salta pasos;
   - que usa el mismo método y la misma notación que el libro del curso;
   - que no tiene errores en los ejercicios;
   - en qué minuto empieza y termina el tema (campo `inicio`).
4. **Calidad.** Proporción de «me gusta» sobre vistas, canal educativo, comentarios que señalen errores.
5. **Aprobación.** Se presentan los 3 finalistas con sus datos y el porqué; el estudiante aprueba.

En el bloque ```video, el campo `datos` guarda vistas, «me gusta», duración, la fecha en que se tomaron y
por qué se eligió. Lo que no se revisó se dice ahí mismo.

## Libros relevantes

### Libros clave (leídos/analizados)

#### 1. "Spring Boot Backend Arquitectura" — Rafael Benedettelli (2025)
- **Relevancia:** Alta para tracks Java, Spring Boot, Spring Microservicios
- **Enfoque:** Arquitectura en capas (Controller → Service → Persistence), microservicios con Spring Boot
- **Pedagogía:** Proyecto desde cero con Spring Initializr, capas claras, código real
- **Temas clave:** IoC/DI, REST CRUD, JPA, testing, microservicios con Eureka/Ribbon/Zuul
- **Build tool:** Maven (pero el usuario prefiere Gradle)
- **Aplicable a:** spring-microservices, spring-boot, java tracks

#### 2. "Microservicios. Un enfoque integrado" — Roldán, Valderas, Torres (2018)
- **Relevancia:** Alta para spring-microservices track
- **Enfoque:** Microservicios con Java/Spring, desde conceptos hasta despliegue
- **Pedagogía:** 9 capítulos con introducción teórica + aplicación práctica con ejemplo didáctico
- **Temas clave:** Conceptos básicos, Gradle, Spring Boot, primer microservicio, balanceo/tolerancia a fallos, OAuth2, acceso a datos (eventos, sagas, CQRS), testing, Docker
- **Build tool:** Gradle (el usuario lo prefiere)
- **Aplicable a:** spring-microservices track completo

#### 3. "Java a fondo 5ed" — Pablo Sznajdleder (2023/2024)
- **Relevancia:** Alta para java track
- **Enfoque:** Java completo desde fundamentos hasta avanzado
- **Pedagogía:** Muy detallado, estilo textbook, ejercicios y autoevaluación
- **Temas clave:** Elementos del lenguaje, OOP, herencia, polimorfismo, colecciones, genéricos, strings, excepciones, I/O, concurrencia
- **Aplicable a:** java track (M0-M22)

#### 4. "Java el cambio es la única constante 2025" — (2025)
- **Relevancia:** Alta para java track (actualización)
- **Enfoque:** Java moderno (Java 21+), cambios recientes, JEPs
- **Aplicable a:** java track, actualización de contenido 2026

#### 5. "Clean Code" — Robert C. Martin
- **Relevancia:** Media para todos los tracks
- **Enfoque:** Código limpio, nombres, funciones, clases, testing
- **Aplicable a:** Estilo de código en todos los ejemplos

#### 6. "Sumergete en los patrones de diseño" — Alexander Shvets
- **Relevancia:** Media para java y spring-microservices
- **Enfoque:** Patrones de diseño GoF con ejemplos
- **Aplicable a:** java track (M12 patrones), spring-microservices

#### 7. "Seguridad en aplicaciones Web Java" — (varios)
- **Relevancia:** Media para spring-microservices M8
- **Enfoque:** Seguridad web Java
- **Aplicable a:** M8 seguridad

#### 8. "Docker - Guía práctica" y "Aprender Docker"
- **Relevancia:** Media para M12 deployment
- **Enfoque:** Docker práctico
- **Aplicable a:** M12 contenedores

#### 9. "Desarrollo Web con Java desde Cero"
- **Relevancia:** Media para java/spring-boot
- **Enfoque:** Web Java desde cero
- **Aplicable a:** Fundamentos

#### 10. "Core Java" (Horstmann) — Inglés
- **Relevancia:** Alta para java track (referencia técnica)
- **Enfoque:** Java completo y actualizado
- **Aplicable a:** java track

#### 11. "Head First Java" — Sierra & Bates
- **Relevancia:** Media para java track
- **Enfoque:** Java pedagógico, visual, con humor
- **Aplicable a:** Estilo pedagógico

#### 12. "Accelerate" — Forsgren, Humble, Kim
- **Relevancia:** Media para devops/observabilidad
- **Enfoque:** Métricas DORA, DevOps, entrega continua
- **Aplicable a:** M14 DORA, devops track

### Patrones pedagógicos clave de los libros

1. **Proyecto integrador real:** Los libros usan una aplicación de ejemplo que evoluciona. Tienda Aurora cumple este rol.
2. **Gradle como build tool:** El libro de microservicios usa Gradle. El usuario lo prefiere.
3. **Capas claras:** Controller → Service → Persistence. Separación de responsabilidades.
4. **Conceptos antes de herramientas:** Primero el problema, luego la solución.
5. **Ejercicios prácticos:** Cada capítulo tiene ejercicios verificables.
6. **Testing como ciudadano de primera clase:** Pirámide de tests, unit/integration/E2E.
7. **Docker para despliegue:** Contenedores desde el inicio.
8. **Seguridad integrada:** OAuth2, no como afterthought.

### Complemento con internet (2026)

Para actualizar el contenido a 2026, buscar:
- Java 25 LTS features (JEPs 506, 513, 514, 515, etc.)
- Spring Boot 4.x / Spring Framework 7
- HTTP Service Clients (declarativos)
- Nacos 2.x/3.x
- Floci (emulador AWS)
- OpenTelemetry (OTel) por defecto
- Zero-Trust, mTLS, OAuth2/OIDC
- SBOM, CVE scanning (Syft, Grype, Trivy)
- Native Image, CRaC, JVM tuning
- Spring AI, RAG, MCP
- ADRs, C4, FinOps, Team Topologies

### Libros NO relevantes para el sitio

Los libros de otras categorías (Electrónica, Física, Matemáticas, IA/ML, C/C++, Python, Android/Kotlin, Flutter, JavaScript/Node, Diseño UI/UX, Videojuegos, Seguridad/Hacking, etc.) no son directamente relevantes para FaroLab, que se enfoca en Java/Spring/Microservicios.

## Recursos de capturas

Unifica lo útil para FaroLab que hay en:

- **Descargas** (24-nov-2026): 3 capturas, hoy ordenadas en `Descargas/04_Imagenes/Recursos_cursos/`.
- **Drive › 05_Recursos_tecnicos**:
  - *Recopilacion_prompts_IA_y_recursos_programacion* (transcripción de las 69 páginas del PDF de 76 MB).
  - *Capturas_cursos_y_publicaciones_programacion_(oct-2026).pdf*.
  - *Cosas dinamicos.zip*.

La columna «En el curso hoy» viene de buscar el término en el contenido actual (`web/public/content`). Indica si el tema aparece, no si está bien explicado.

> **Uso correcto.** Las infografías y capturas son de terceros (naiker.codes, Circuit Recipes, Cloudly, LinkedIn, etc.). Sirven como guía de qué temas cubrir; no se copian al curso. Los diagramas del libro se dibujan de nuevo y el contenido se escribe con fuentes oficiales.


### 1. Capturas nuevas de Descargas

#### 1.1 El ecosistema de Docker (naiker.codes)

`04_Imagenes/Recursos_cursos/DevOps_Docker/2026-11-23_ecosistema-docker_naiker-codes.png`

| Bloque | Conceptos | En el curso hoy |
|---|---|---|
| Fundamentos | Docker Engine, Docker Desktop, CLI, Dockerfile, imagen, contenedor | Sí (devops M2–M3, cloud M1) |
| Construcción e imágenes | BuildKit, Buildx, multi-stage builds, Docker Hub, registro privado, tags | Multi-stage y tags sí. **BuildKit, Buildx y registro privado no aparecen.** |
| Redes | bridge, host, overlay, DNS interno, service discovery, port mapping | Bridge y puertos sí. **Overlay no aparece.** |
| Datos y persistencia | volumes, bind mounts, tmpfs, backups, storage drivers, secrets/configs | Volúmenes sí; bind mount, tmpfs y secrets apenas. **Storage drivers y backups de volúmenes no aparecen.** |
| Seguridad y observabilidad | Docker Scout, Trivy, Falco, logs, métricas, Prometheus/Grafana | Trivy y Prometheus sí. **Docker Scout y Falco no aparecen.** |
| Capa operativa | Compose (servicios ↔ app), Swarm (contenedores ↔ clúster) | Compose sí. **Swarm no aparece** (basta una mención comparándolo con Kubernetes). |

**Flujo que muestra:** código + Dockerfile → build → imagen → registro → Docker Engine → contenedor (con red y volúmenes) → Compose/Swarm → servicios (API, BD, caché) → logs, seguridad y despliegue. Sirve como **mapa de apertura** del módulo de Docker.

#### 1.2 La arquitectura de Kubernetes (naiker.codes)

`04_Imagenes/Recursos_cursos/DevOps_Kubernetes/2026-11-23_arquitectura-kubernetes_naiker-codes.png`

| Bloque | Conceptos | En el curso hoy |
|---|---|---|
| Control plane | API Server, etcd, Scheduler, Controller Manager, Cloud Controller, Admission Controllers | API Server, etcd y Scheduler en 1 archivo. **Controller Manager y Cloud Controller no aparecen.** |
| Workloads | Pods, Deployments, ReplicaSets, StatefulSets, DaemonSets, Jobs/CronJobs | Sí, pero cada uno en 1–2 archivos. |
| Redes y exposición | Services, ClusterIP, NodePort, LoadBalancer, Ingress, CoreDNS | Sí, salvo **CoreDNS, que no aparece**. |
| Configuración y almacenamiento | ConfigMaps, Secrets, PV, PVC, StorageClass, CSI Drivers | Sí, salvo **CSI, que no aparece**. |
| Observabilidad y seguridad | RBAC, Namespaces, Network Policies, Metrics Server, Prometheus/Grafana, logs/tracing | Sí (Network Policies y Metrics Server, solo 1 mención). |
| Capa operativa | escalado HPA ↔ réplicas, rolling update | HPA sí; rolling update en 2 archivos. |

**Flujo que muestra:** manifiestos YAML + kubectl → API Server → Scheduler, Controller Manager y etcd → nodo worker con pods → Service → Ingress → usuario. Es justo el recorrido que debe animar el **simulador del bucle de reconciliación** propuesto para devops M6.

#### 1.3 Quiz: regulador de tensión en serie (Circuit Recipes)

`04_Imagenes/Recursos_cursos/Electronica_Control/2026-11-24_quiz-regulador-serie-zener-opamp_circuit-recipes.png`

**Enunciado.** Vi = 36 V. Un zener de 6,2 V, polarizado con una resistencia de 1 kΩ, fija la entrada no inversora de un amplificador operacional. La salida del op-amp maneja la base del transistor de paso Q1. La salida Vo realimenta la entrada inversora mediante un divisor de 30 kΩ (arriba) y 10 kΩ (abajo). Opciones: A) 12,4 V · B) 18,6 V · C) 24,8 V · D) 30,0 V.

**Solución.** El op-amp ajusta la base de Q1 hasta que sus dos entradas quedan iguales. Por eso la tensión del divisor vale lo mismo que la del zener:

\[ V_o \cdot \frac{10\,k\Omega}{30\,k\Omega + 10\,k\Omega} = 6{,}2\ V \;\Rightarrow\; V_o = 6{,}2\left(1 + \frac{30}{10}\right) = 24{,}8\ V \]

**Respuesta: C) 24,8 V.** Es la ecuación del amplificador no inversor, \(V_o = V_{ref}(1 + R_1/R_2)\), aplicada a un regulador. Q1 solo aporta la corriente. Hay margen suficiente: Vi − Vo = 11,2 V, mucho más que los ~0,7 V de V_BE.

**Dónde va:** control-1 M7 (*Circuitos y amplificadores operacionales*), como ejercicio aplicado de realimentación negativa. Hoy el curso menciona reguladores o zener en un solo módulo (M29).


### 2. Lo útil de Drive, ordenado por curso

Fuente «Doc p. N» = página N del documento de 69 páginas. «PDF oct» = PDF de capturas de octubre.

#### Java
| Tema | Fuente | En el curso hoy | Acción |
|---|---|---|---|
| Interfaces funcionales detrás de Streams (Predicate, Function, Consumer, Supplier) | PDF oct | Sí (5 archivos) | Usar el esquema «¿condición? → Predicate; ¿transformación? → Function…» como resumen del capítulo de Streams. |
| Patrones Observer, Strategy, Singleton | Doc p. 7, 66, 69 | Strategy y Singleton sí; **Observer no aparece en Java** | Añadir Observer al módulo de patrones (M12). |
| Concurrencia y multithreading | Doc p. 36 | Sí (M5) | Contrastar el temario. |
| Evolución de Java 1.0 → 21, y Java 27 (sept. 2026) | Doc p. 26, PDF oct | — | Línea de tiempo para el capítulo 0. |
| Roadmaps Java y Developer Journey | Doc p. 16, 39, 68 | — | Contrastar con el temario de la certificación 1Z0-830. |
| record frente a clase inmutable (ejemplo en C#) | PDF oct | Sí (equals/hashCode, 2.2) | El mismo argumento aplica a `record` de Java. |

#### Spring Boot
| Tema | Fuente | En el curso hoy | Acción |
|---|---|---|---|
| Arquitectura hexagonal: puertos con tipos del dominio, no `Page<Entity>` | PDF oct | 1 mención | Ejemplo «puerto mal / puerto bien» para el módulo de arquitectura (M15). |
| Estructura empresarial Clean Architecture/DDD | Doc p. 12; PDF oct (taller DAS Academy) | Parcial | Referencia de estructura de carpetas. |
| Ciclo de vida de Maven (validate → … → deploy) | Doc p. 40 | — | Tabla para el módulo 1 (estructura de proyecto). |
| LAZY frente a EAGER en JPA | Doc p. 35 | Sí (2 archivos) | Revisar que tenga ejemplo con N+1. |
| Kafka: reintentos con backoff, retry topics y DLT (`@DltHandler`) | Doc p. 25 | **1 mención** | Tema completo en el módulo de Kafka (M10), con un taller como el de circuit breaker. |
| Kafka + Spring Boot, eventos en tiempo real | Doc p. 38; PDF oct | Sí | — |
| Mapa «Spring Boot en 9 capas» | PDF oct | — | Contrastar con el temario del curso. |
| Novedades: Boot 4.2-M2, Framework 7.1-M2, Spring AI 2.1-M1, Cloud 2026.0 | Doc p. 61; PDF oct | Spring AI, 1 mención | Verificar versiones en spring.io antes de citarlas. |
| Keycloak | Doc p. 62 | Sí (3 archivos) | — |

#### Microservicios
| Tema | Fuente | En el curso hoy | Acción |
|---|---|---|---|
| Patrón SAGA: orquestación frente a coreografía; compensaciones idempotentes, que también pueden fallar | PDF oct (2 capturas) | Sí (4 archivos) | Usar el caso «pedido → stock → pago rechazado → compensar en orden inverso» como taller (M11). |
| 10 patrones de arquitectura: qué resuelven y qué cuestan | Doc p. 60 | — | Tabla «problema / costo» para el cierre del curso. |
| API Gateway (entrada única, rutas, seguridad) | Doc p. 56 | Sí | — |
| Roadmap de diseño de sistemas: latencia/throughput, CAP, leader election, rate limiting | PDF oct | Throughput sí; **leader election solo en Fundamentos** | Revisar la cobertura en M4 y M14. |
| C4 + ADR («los diagramas documentan sistemas; las decisiones, el pensamiento») | PDF oct | Sí | — |

#### DevOps / Cloud
| Tema | Fuente | En el curso hoy | Acción |
|---|---|---|---|
| Ecosistema Docker y arquitectura de Kubernetes | §1.1 y §1.2 | Ver tablas | Cerrar los huecos marcados. |
| 7 estrategias de despliegue en Kubernetes: rolling update, ramped, recreate (nativas); blue/green, canary, A/B, shadow (requieren herramientas) | PDF oct (Cloudly) | Canary en 3 archivos; **blue/green y shadow, 1 cada uno** | Tema propio en devops M5 (CD) con una tabla comparativa y el simulador de despliegues. |
| CI/CD en DevOps | Doc p. 13 | Sí | — |
| Variables de entorno en Docker | Doc p. 32 | Sí | — |
| OpenTofu (Terraform libre) | Doc p. 17 | 1 mención | Nota en el módulo de Terraform (M8). |
| Dory (alternativa a Docker Desktop en macOS) | Doc p. 18 | — | Nota en «Prepara tu máquina». |
| Servidor VPS seguro (Ubuntu, Let's Encrypt, Cloudflare) | PDF oct (Udemy) | — | Útil para publicar el libro (Coolify/VPS). |

#### Angular
| Tema | Fuente | En el curso hoy | Acción |
|---|---|---|---|
| `httpResource` y estados HTTP con signals | Doc p. 14 | Sí (2 archivos) | — |
| OnPush + signals | Doc p. 19 | 1 mención | Reforzar en el módulo de rendimiento (M11). |
| Angular Native: build de Release en iPhone, virtual-list, Expo SDK 58 | Doc p. 52, 58; PDF oct | Sí (M16 opcional) | Actualizar versión (ng-native 0.18.2). |

#### Flutter / móvil
| Tema | Fuente | En el curso hoy | Acción |
|---|---|---|---|
| Temario app de rutas: Riverpod, Google Maps, Socket.IO, trazado de rutas, notificaciones push; backend Spring Boot + MySQL espacial + JWT | Doc p. 23; PDF oct | Riverpod sí; Socket.IO en 2 archivos | Contrastar con flutter M14 (mapas, GPS y tiempo real). |
| OSRM en Docker para calcular rutas (recortar el mapa a tu región) | PDF oct | **No aparece** | Nota práctica en flutter M14. |

#### Fundamentos / algoritmos / herramientas
| Tema | Fuente | En el curso hoy | Acción |
|---|---|---|---|
| Dijkstra (ruta más corta) | Doc p. 22 | Sí (Fundamentos) | — |
| SOLID y patrones | Doc p. 51 | Sí | — |
| JWT: login con tokens | Doc p. 8 | Sí | — |
| Tokenización de tarjetas | PDF oct | 1 mención | Ejemplo en el módulo de seguridad. |
| Git: chuleta de 80 comandos, los tres árboles, estrategias de merge | PDF oct | Sí (devops M1) | — |
| Alternativas a Postman (Bruno) y QA de APIs con Postman | Doc p. 9, 11, 41 | Sí | — |
| Quick Reference (chuletas libres), Exercism (75 lenguajes), Coddy | Doc p. 2, 3, 27; PDF oct | — | Lista «Para practicar más» al final de cada curso. |
| Atajos de VS Code | Doc p. 50 | — | Anexo de Fundamentos. |

#### Control 1 / electrónica
| Tema | Fuente | En el curso hoy | Acción |
|---|---|---|---|
| Regulador serie con zener y op-amp | §1.3 | 1 módulo | Ejercicio resuelto en M7. |
| Estado de cuatro diodos | Doc p. 65 | 1 módulo | Ejercicio en el módulo de circuitos. |
| Equivalente de Thévenin (Vab) | Doc p. 67 | 1 módulo | Ejercicio en el módulo de circuitos. |
| Modelado de un sistema eléctrico y su diagrama de bloques | PDF oct | Sí (M4–M5) | Ejercicio para M8. |
| IEC 61131-3 (control industrial: E/S, bus de campo, alarmas) | Doc p. 42 | 1 mención | Lectura complementaria. |
| Temas que debe saber un ingeniero electrónico (8 áreas) | Doc p. 4 | — | Contrastar con tu ruta de bases (álgebra → cálculo → circuitos → Laplace). |
| Proyecto Simulink/Simscape «Cosas dinamicos» (ensamblaje STEP + modelo `.slx`) | zip | — | Material de universidad, no del libro. Sirve de ejemplo para «Modelado de sistemas físicos» (M8). |

#### Método de estudio y prompts
| Tema | Fuente | Acción |
|---|---|---|
| Prompt «Aprende cualquier tema más rápido» (esencia en una frase, analogía, partes, 3 errores comunes, 5 preguntas) | Doc p. 1 | Es casi la estructura v3 del libro; sirve de chequeo para cada sección. |
| Prompt «Hoja de ruta de principiante a experto» (30 pasos) | Doc p. 21 | — |
| Técnica Shadow Study | Doc p. 49 | Capítulo «Cómo estudiar con este libro». |


### 3. Lo que no sirve para los cursos

- Publicidad de cursos y bootcamps: DAS Academy, Galaxy Training, DevTalles, MitoCode, Humble Bundle, Udemy. Solo sirven para contrastar temarios.
- Ofertas de empleo (Doc p. 28, 47; PDF oct). Son para la búsqueda de empleo, no para el libro.
- Cine, juegos y ROMs, reels, memes y frases (Doc p. 5, 10, 34, 43, 48; PDF oct).
- Herramientas sin relación con los cursos: optimizador de Windows (Doc p. 59), humanizador de texto IA (Doc p. 55), motor 3D en Python (Doc p. 64), Open Design (Doc p. 6, 29), IA local Flint.
- Un calendario escolar que aparece al final del PDF de octubre. Es personal y no se usa.


### 4. Prioridades sugeridas para el libro

1. **devops M5–M7:** estrategias de despliegue y huecos de Kubernetes (Controller Manager, CoreDNS, CSI), con el simulador de reconciliación.
2. **devops M2–M3:** huecos de Docker (BuildKit/Buildx, redes overlay, storage drivers, Scout/Falco, registro privado).
3. **spring-boot M10:** taller de Kafka con reintentos y DLT.
4. **spring-microservices M11:** taller SAGA con compensaciones.
5. **control-1 M7:** ejercicio del regulador serie y ejercicios de diodos y Thévenin.

## Repositorios y herramientas

Revisados el 2026-11-24. Cada entrada dice para qué le sirve a FaroLab y con qué cuidado usarla.
Datos tomados de la página de GitHub de cada repo; no se auditó su código.

### Dónde quedó aplicado cada uno

| Repo | Aplicado en | Cómo |
|---|---|---|
| Dashmotion | Todos los cursos | `lesson-viewer.ts` anima las flechas de cada diagrama Mermaid de flujo y de estados (trazo que avanza + punto que recorre la conexión). Botón «Pausar/Animar»; sin animación si el sistema pide reducir movimiento. |
| Immich | Node.js M8 (Tema 4, BullMQ) y Flutter M20 (Tema 5, arquitectura) | Secciones «Caso real» con arquitectura, diagrama y ejercicio sobre el repo. |
| AppFlowy | Flutter M16 (Tema 3, Rust por ABI C) | «Caso real»: Flutter + núcleo Rust con eventos Protobuf. |
| Coolify | DevOps M18 (Tema 3, despliegue y rollback) | «Alternativa»: PaaS sobre el propio VPS, requisitos, instalación y riesgos. |
| Crawl4AI | Proceso de temarios (abajo) | Herramienta para recolectar índices y documentación oficial. |
| Animation-explainer | Sin aplicar | Solo referencia para futuros videos por escenas. |

### Cómo usar Crawl4AI para armar o revisar un temario

1. Instálalo en un entorno aparte: `pip install -U crawl4ai` y luego `crawl4ai-setup`.
2. Descarga en Markdown la tabla de contenidos oficial (documentación, sílabo, índice de un libro publicado por la editorial):
   `crwl https://docs.spring.io/spring-boot/reference/ -o markdown > fuentes/spring-boot-referencia.md`
3. Compara esos títulos con `web/src/app/tracks/<curso>.track.ts` y anota los temas que faltan.
4. Usa el material solo para decidir **qué** enseñar; las lecciones se escriben con palabras propias, nunca copiando texto de la fuente.
5. No guardes las descargas en el repo (son contenido de terceros): déjalas en una carpeta local ignorada.

### Visuales animados para las lecciones

#### 1. Dashmotion — https://github.com/csthink/dashmotion
- **Qué es:** skill de Claude que convierte una descripción en español o un diagrama Mermaid en un diagrama animado (un solo HTML/SVG de pocos KB).
- **Modos:** Flujo (procesos, pipelines, máquinas de estado) y Arquitectura (componentes, fronteras, leyenda, rutas de petición).
- **Licencia:** MIT · ~180 estrellas · v2.2.4.
- **Uso en el proyecto:** piloto para reemplazar visuales pesados (~800 KB cada uno) y animar los bloques Mermaid que ya existen.
- **Límite:** solo acepta Mermaid `flowchart`/`graph` y `stateDiagram-v2`; no secuencia, clases, ER ni gantt.
- **Prioridad:** alta.

#### 2. Animdiagram — https://github.com/praveenvijayan/animdiagram
- **Qué es:** skill que genera diagramas SVG animados en bucle (paquetes que viajan entre cajas) a partir de un `spec.json`.
- **Salida:** un `.svg` sin scripts ni fuentes externas; funciona dentro de `<img>` y Markdown, así que entra directo en `web/public/content/`.
- **Extras:** verificador (`check.py`), variante clara/oscura (`skin.py`), exportación opcional a MP4.
- **Licencia:** MIT · proyecto muy nuevo (pocos commits).
- **Uso en el proyecto:** flujos de mensajes en Microservicios, colas/eventos en Cloud con Floci.
- **Prioridad:** media.

#### 3. Animation-explainer — https://github.com/AgentBuff/animation-explainer
- **Qué es:** skill que crea explicaciones animadas por escenas, con narración TTS y exportación a MP4.
- **Licencia:** MIT · muy inmaduro (pocos commits); narración por defecto en chino y README en chino.
- **Uso en el proyecto:** solo como inspiración para futuros videos de clase.
- **Prioridad:** baja.

### Despliegue, investigación y proyectos de estudio

#### 4. Coolify — https://github.com/coollabsio/coolify
- **Qué es:** plataforma self-hosted para desplegar apps, bases de datos y servicios (alternativa a Heroku/Netlify/Vercel), sobre Docker con HTTPS automático.
- **Licencia:** Apache-2.0.
- **Uso en el proyecto:** publicar la academia en un VPS propio; caso real para el curso de DevOps/Docker.
- **Cuidado:** se instala con `curl | bash`; hacerlo en un servidor dedicado, no en el Mac.
- **Prioridad:** media (cuando se quiera publicar).

#### 5. Crawl4AI — https://github.com/unclecode/crawl4AI
- **Qué es:** crawler que convierte sitios web en Markdown listo para IA; CLI, Docker y soporte MCP.
- **Licencia:** Apache-2.0 · versión v0.9.5 (oct-2026).
- **Uso en el proyecto:** recolectar temarios, sílabos y documentación oficial para armar y verificar los temarios de cada curso.
- **Cuidado:** solo para investigación; no copiar contenido de terceros dentro de las lecciones (copyright y términos de cada sitio).
- **Prioridad:** media.

#### 6. AppFlowy — https://github.com/appflowy-io/appflowy
- **Qué es:** alternativa open source a Notion (Flutter + Rust).
- **Licencia:** AGPL-3.0.
- **Uso en el proyecto:** opcional para "Nicolás OS" si se quiere salir de Notion; la sincronización del curso está pensada para Notion. Su código sirve como ejemplo avanzado del curso de Flutter.
- **Prioridad:** baja.

#### 7. Immich — https://github.com/immich-app/immich
- **Qué es:** gestión self-hosted de fotos y videos (Flutter móvil, NestJS backend, SvelteKit web).
- **Licencia:** AGPL-3.0.
- **Uso en el proyecto:** proyecto de referencia para estudiar arquitectura real (Flutter + Node/NestJS + Docker + búsqueda con IA). No es una herramienta para la academia.
- **Prioridad:** baja (referencia de estudio).

### Licencias: qué significa para el proyecto
- **MIT / Apache-2.0:** se pueden usar e integrar citando la licencia.
- **AGPL-3.0 (AppFlowy, Immich):** se pueden instalar y estudiar; no copiar su código dentro de este repo sin cumplir la AGPL.

## Transcripción de capturas (octubre-noviembre de 2026)

Texto de *Capturas_cursos_y_publicaciones_programacion_(oct-nov-2026).pdf*, de 38 páginas: las 35 del PDF de octubre más las 3 capturas de noviembre (páginas 36 a 38). Se transcribió leyendo cada página, sin reconocimiento automático (OCR). Se quitaron los textos de interfaz de las redes sociales (likes, «Seguir», horas, etc.).

En las páginas con contenido útil se transcribe la información completa. Las que no sirven para los cursos se describen en una línea. Las notas entre corchetes **[Nota]** son aclaraciones o correcciones añadidas, no forman parte de la captura.

### Índice de páginas

| Pág. | Tema | Curso |
|---|---|---|
| 1 | Taller Clean Architecture y DDD con Spring Boot (temario) | Spring Boot |
| 2 | 7 estrategias de despliegue en Kubernetes | DevOps |
| 3 | Patrón SAGA en una transferencia bancaria (NovaBank) | Microservicios |
| 4 | Patrón SAGA: qué es, ejemplo, idea clave, orquestación y coreografía | Microservicios |
| 5 | Angular Native en iPhone como build de Release | Angular |
| 6 | Records en C# frente a clase inmutable | Java (comparación) |
| 7 | Git: chuleta de 80 comandos | DevOps / Fundamentos |
| 8 | Hoja de ruta de diseño de sistemas | Microservicios / DevOps |
| 9 | Java 27; curso Kafka & RabbitMQ; computación distribuida | Java / referencias |
| 10 | (juegos, no útil) | — |
| 11 | Libro *Blockchain práctico* | Referencia |
| 12 | Spring Boot en 9 capas | Spring Boot |
| 13 | C4 y ADR | Arquitectura |
| 14 | Ejercicio: modelo y diagrama de bloques de un circuito RLC con dos fuentes | Control 1 |
| 15 | Streams e interfaces funcionales | Java |
| 16 | Spring AI 2026 | Spring Boot |
| 17 | Arquitectura hexagonal: puertos con tipos del dominio | Spring Boot |
| 18 | Tokenización de tarjetas | Seguridad |
| 19 | Curso VPS seguro en Ubuntu | DevOps |
| 20 | OSRM en Docker para calcular rutas | Flutter / DevOps |
| 21 | Curso Kafka + Spring Boot (publicidad) | Referencia |
| 22 | Libro *Programación nativa de dispositivos móviles* | Android / iOS |
| 23 | Temario: app de rutas con Flutter + backend Spring Boot | Flutter / Spring Boot |
| 24 | Coddy, lecciones cortas de programación | Práctica |
| 25–30 | (reels de cine y frases, no útil) | — |
| 31 | Nuevos milestones del ecosistema Spring | Spring Boot |
| 32 | Humble Bundle de cursos de Java (publicidad) | — |
| 33 | Archify: de texto a diagrama de arquitectura | Herramientas |
| 34 | Flint: IA de programación local | Herramientas |
| 35 | (calendario escolar personal, no se transcribe) | — |
| 36 | El ecosistema de Docker | DevOps |
| 37 | La arquitectura de Kubernetes | DevOps |
| 38 | Quiz: regulador de tensión en serie | Control 1 |


### Texto por página

#### Pág. 1 — Taller «Clean Architecture y DDD con Spring Boot» (DAS Academy, publicidad)

Taller en vivo de 5 clases de 2 horas. Modela el negocio con DDD táctico (value objects, entidades y un agregado con sus invariantes) y ordena el código con la Clean Architecture de Robert C. Martin.

1. Entidades con DDD táctico.
2. Casos de uso: interactors y boundaries.
3. Adaptadores de interfaz: controllers y presenters.
4. Frameworks y drivers: Spring Boot, JPA y H2.
5. Código completo: del modelo del negocio a la API.

Stack: Java, Spring Boot, Spring Data JPA, H2.

**Uso:** referencia de temario para el módulo de arquitectura de Spring Boot.

#### Pág. 2 — 7 estrategias de despliegue en Kubernetes (Cloudly DevOps)

Tres vienen integradas en Kubernetes. Las otras cuatro necesitan un balanceador, una malla de servicios (*service mesh*) o una herramienta de entrega. Referencia citada: Octopus Deploy.

| # | Estrategia | Cómo funciona | Tipo | Configuración / costo |
|---|---|---|---|---|
| 1 | Rolling update | Reemplaza los pods por lotes | Integrada | `replicas: 6`, `maxSurge: 2`, `maxUnavailable: 2`; en el ejemplo, 4 de 6 pods ya en v2 |
| 2 | Ramped (despliegue lento) | Un pod a la vez, verificando cada paso | Integrada | `replicas: 4`, `maxSurge: 1`, `maxUnavailable: 1`; monitorizar cada paso |
| 3 | Recreate | Elimina todos los v1 y luego arranca v2 | Integrada | `strategy.type: Recreate`; no hay versiones mezcladas, pero hay caída de servicio y los usuarios ven errores |
| 4 | Blue/Green | Dos entornos completos; se cambia el Service de uno a otro | Necesita herramientas | `selector: app: my-app-blue`; rollback = volver a cambiar; costo: el doble de pods |
| 5 | Canary | Un pequeño % de usuarios recibe primero la versión nueva | Necesita herramientas | `my-app`: 10 réplicas, `my-app-canary`: 2; necesita tráfico real; si va bien, 25 % |
| 6 | A/B testing | Compara versiones según métricas de negocio | Necesita herramientas | `my-app-v1`: 5 réplicas, `my-app-v2`: 5; se divide por usuario o cabecera; ejemplo de conversión 2,3 % frente a 3,4 % |
| 7 | Shadow | Copia el tráfico real a v2; las respuestas de v2 se descartan | Necesita herramientas | `my-app-shadow`: 4; espejo de tráfico; sin impacto en el usuario; sirve de prueba de carga con producción |

#### Pág. 3 — Patrón SAGA en una transferencia bancaria (NovaBank)

Coordinación de microservicios mediante eventos para garantizar la consistencia de datos. Propiedades que destaca: transacciones distribuidas, procesamiento asíncrono, tolerancia a fallos y consistencia de datos.

**Flujo exitoso** (la SAGA coordina los pasos mediante eventos de Kafka):

1. **Cliente:** solicita una transferencia de 200 €.
2. **Servicio de Orquestación:** crea la SAGA, guarda su estado en la «BD SAGA» y publica el evento de inicio.
3. **Apache Kafka:** transporta los eventos `transferencia.iniciada`, `cuenta.origen.debitada`, `cuenta.destino.acreditada`, `transferencia.completada` y `transferencia.fallida`.
4. **Servicio de Cuentas:** valida el saldo, debita el importe y publica `CuentaOrigenDebitada`.
5. **Servicio de Operaciones:** valida la cuenta destino, acredita el importe y publica `CuentaDestinoAcreditada`.
6. **Servicio de Notificaciones:** registra el resultado, notifica al cliente, cierra la SAGA y publica `TransferenciaCompletada`.

**Flujo de compensación (error)** (si un paso falla, se ejecutan las acciones de compensación):

1. El cliente solicita la transferencia.
2. El Servicio de Orquestación detecta el error y ejecuta la compensación.
3. Kafka transporta `transferencia.iniciada`, `cuenta.origen.debitada`, `transferencia.fallida` y `compensacion.ejecutada`.
4. **Error en el proceso:** por ejemplo, falla la acreditación en la cuenta destino.
5. **Acción de compensación (Servicio de Cuentas):** devuelve el importe y publica el evento de compensación.
6. **Transferencia fallida (Notificaciones):** registra el error, notifica al cliente y cierra la SAGA.

**Eventos principales:** `TransferenciaIniciada`, `CuentaOrigenDebitada`, `CuentaDestinoAcreditada`, `TransferenciaCompletada`, `TransferenciaFallida`, `CompensacionEjecutada`.

#### Pág. 4 — Patrón SAGA («El profe DiegoH enseña»)

Pregunta de partida: ¿qué pasa si creas un pedido, reservas el stock y el pago falla?

1. **¿Qué es?** Una SAGA coordina transacciones locales entre varios servicios que forman una sola operación de negocio. Si una etapa falla y no puede recuperarse, se ejecutan compensaciones para revertir los efectos de los pasos anteriores, cuando corresponda.
2. **Ejemplo, una compra online.** Ejecución normal: crear pedido ✓ → reservar stock ✓ → cobrar pago ✗ (pago rechazado). Si el fallo no puede resolverse, empieza la compensación en orden inverso: liberar stock → cancelar pedido.
3. **La idea clave.** Compensar no es retroceder el tiempo: es ejecutar una acción nueva que contrarresta los efectos de otra. Durante una SAGA pueden verse estados intermedios.
4. **Dos formas de coordinar.**
   - **Orquestación:** un coordinador central dirige los pasos y las compensaciones.
   - **Coreografía:** los servicios reaccionan a eventos y desencadenan los pasos siguientes, sin coordinador central.

**¡Atención!** Diseña compensaciones idempotentes y reintentos seguros, porque una compensación también puede fallar.

#### Pág. 5 — Angular Native en un iPhone (Victor Moreno, HorizonTech)

- Angular Native ya corre en un iPhone como build de Release: sin Metro ni Expo Go, instalada como cualquier app y sin WebView.
- El camino fue el de cualquier app de Expo: la misma plantilla, el mismo *prebuild* y el mismo `app.json`. Angular pone los componentes, los signals y el router; Expo pone el teléfono.
- En la demo se ven Face ID con un signal, una cola de canjes que espera sin red y se envía al volver, una lista de 2.000 filas que solo dibuja las visibles (`virtual-list`), ocho flujos de Maestro pasando y 241 pruebas en Node.
- La versión ng-native 0.18.2 salió el 25 de octubre con soporte para Expo SDK 58.
- Dos cosas con las que cualquiera se va a encontrar:
  - Expo Go en iPhone solo acepta el SDK más nuevo.
  - La build de Release pide `bundleIdentifier` y tu propio *team* en `app.json`.
- Idea de la captura sobre listas: un `scroll-view` monta todas las filas; un `virtual-list` monta solo las cercanas a la pantalla y las recicla al desplazarte.

#### Pág. 6 — Records en C# frente a clase inmutable (Alejandro Cruz Arenas)

- Una clase inmutable «tradicional» necesita propiedades `init`, un constructor, `GetHashCode` y `Equals`: unas 20 líneas.
- El record expresa el mismo contrato en una línea: `public record LogAuditoriaRecord(int Id, string Accion, DateTime Fecha);`.
- Mensaje: menos código, más seguridad. Inmutabilidad por defecto y comparación por valor.

**[Nota]** El `record` de Java (desde Java 16) hace lo mismo: genera `equals`, `hashCode` y `toString` a partir de sus componentes. Ver Java, sección 2.2.

#### Pág. 7 — Git: chuleta de 80 comandos (Swadesh Kumar)

**[Nota]** La imagen original trae varios errores de escritura («git bratus», «git shorting», «cherry-pirk», «--ammed», «git rebase --shert»…). Aquí van ya corregidos.

**1. Configuración**
1. `git config --global user.name "Tu Nombre"`
2. `git config --global user.email "tu@ejemplo.com"`
3. `git config --global core.editor "code --wait"`
4. `git config --list`
5. `git config --global --list`
6. `git init`
7. `git clone <url>`
8. `git clone <url> <carpeta>`

**2. Instantánea básica**
9. `git status`
10. `git add <archivo>`
11. `git add .`
12. `git commit -m "mensaje"`
13. `git commit -am "mensaje"` (añade y confirma los archivos ya rastreados)
14. `git restore --staged <archivo>`
15. `git restore <archivo>`
16. `git rm <archivo>`
17. `git mv <viejo> <nuevo>`
18. `git diff`
19. `git diff --staged`
20. `git diff <archivo>`

**3. Ramas y fusiones**
21. `git branch`
22. `git branch <nombre>`
23. `git switch <rama>`
24. `git switch -c <rama-nueva>`
25. `git merge <rama>`
26. `git merge --no-ff <rama>`
27. `git branch -d <rama>`
28. `git branch -D <rama>` (fuerza el borrado)
29. `git log --oneline --graph --all`
30. `git log --decorate --graph`

**4. Repositorios remotos**
31. `git remote -v`
32. `git remote add origin <url>`
33. `git remote remove origin`
34. `git fetch`
35. `git pull`
36. `git pull origin <rama>`
37. `git push`
38. `git push origin <rama>`
39. `git push -u origin <rama>`
40. `git push --force-with-lease`

**5. Historial**
41. `git log`
42. `git log --oneline`
43. `git log --stat`
44. `git log --graph --oneline --all`
45. `git show <commit>`
46. `git blame <archivo>`
47. `git shortlog -sn`
48. `git reflog`
49. `git bisect start`
50. `git bisect good <commit>`
51. `git bisect bad <commit>`
52. `git bisect reset`

**6. Stash** (guardar cambios sin confirmar)
53. `git stash`
54. `git stash list`
55. `git stash pop`
56. `git stash apply`
57. `git stash drop`
58. `git stash clear`

**7. Deshacer**
59. `git reset --soft <commit>`
60. `git reset --mixed <commit>`
61. `git reset --hard <commit>` (ejemplo: historial A–B–C–D; tras `git reset --hard C` queda A–B–C)
62. `git revert <commit>`
63. `git revert <commit1>..<commit2>`
64. `git restore <archivo>`
65. `git restore --staged <archivo>`

**8. Avanzado**
66. `git cherry-pick <commit>`
67. `git rebase <rama>`
68. `git rebase -i <commit>`
69. `git clean -n` (simula qué se borraría) **[Nota: la imagen dice `-v`]**
70. `git clean -fd`
71. `git tag`
72. `git tag <nombre>`
73. `git push origin <tag>`
74. `git archive --format=zip -o <archivo.zip> <rama>`
75. `git submodule add <url> <ruta>`
76. `git submodule update --init`

**9. Atajos de flujo**
77. `git commit --amend`
78. `git commit --amend --no-edit`
79. `git rebase --abort`
80. `git rebase --continue`

**[Nota]** En 79–80 la imagen trae texto ilegible («--shert», «--worklowe»). Se sustituyeron por las dos opciones de `rebase` de uso diario.

**Los 3 árboles de Git:** directorio de trabajo (tu carpeta) → área de preparación (*staging*, lo añadido con `git add`) → repositorio (HEAD, los commits).
**Estrategias de fusión:** *fast-forward* (la rama avanza en línea recta) y *three-way merge* (se crea un commit de fusión).
**Consejos:** haz commits a menudo, escribe mensajes con sentido, haz `pull` antes de `push`, usa ramas para cada funcionalidad y revisa antes de fusionar.

#### Pág. 8 — Hoja de ruta de diseño de sistemas (Rocky Bhatia)

| Etapa | Conceptos | Herramientas |
|---|---|---|
| Fundamentos | Cliente-servidor; HTTP/HTTPS; APIs; DNS (traduce dominios a IP); latencia (demora entre petición y respuesta); throughput (peticiones atendidas por unidad de tiempo) | Postman, Bruno, Swagger, Chrome DevTools |
| Arquitectura base | Balanceador de carga; CDN (contenido estático desde ubicaciones cercanas); proxy inverso; caché; limitación de tasa (*rate limiting*); API Gateway (rutas, autenticación, límites y monitoreo) | NGINX, HAProxy, Kong, Cloudflare |
| Bases de datos y almacenamiento | SQL (relaciones y transacciones); NoSQL (datos flexibles y de gran escala); índices; replicación; *sharding* (repartir una BD en varios nodos); almacenamiento de objetos (*blob*) | PostgreSQL, MySQL, MongoDB, Amazon S3, Redis |
| APIs y comunicación | REST; GraphQL (el cliente pide solo los datos que necesita); gRPC (protocol buffers); WebSockets (tiempo real bidireccional); colas de mensajes; pub/sub | Apollo, Kafka, NATS, RabbitMQ, AWS SQS |
| Microservicios y sistemas distribuidos | Límites de servicio por capacidad de negocio; patrón Saga; idempotencia; circuit breaker; teorema CAP (consistencia, disponibilidad y tolerancia a particiones); elección de líder (un nodo coordina las decisiones del clúster) | Docker, Kubernetes, Istio, ZooKeeper, Consul, etcd |
| Cloud, DevOps y seguridad | Contenedores; Kubernetes; serverless; CI/CD; autenticación; gestión de secretos | AWS, Azure, Google Cloud, Terraform, Vault, GitHub Actions |
| Observabilidad y crecimiento | Monitoreo; trazas distribuidas; diagramación con IA; revisión de diseño; planificación de capacidad; pensar en producción (fallos, escala y costo) | Grafana, Prometheus, Datadog, OpenTelemetry, ChatGPT, Claude |

Comentario de Prasad Rao (AWS) en la misma captura: entender latencia frente a throughput es un tema pequeño con grandes implicaciones de arquitectura.

#### Pág. 9 — Java 27 y referencias

- **Java 27:** versión publicada en septiembre de 2026. Sigue la innovación en rendimiento, concurrencia y productividad, construyendo sobre Java 25 y anteriores.
- **Publicidad de Galaxy Training Perú:** pack «Kafka for Developers» + «RabbitMQ for Developers», 48 horas académicas, desde el 31 de octubre.
- **Facialix:** «Introducción a la computación distribuida», libro de nivel intermedio.

#### Pág. 10 — (no útil)

Publicación de ROMs de videojuegos.

#### Pág. 11 — Libro *Blockchain práctico* (Joaquim de Dalmases, Marcombo)

Guía para llevar a los programadores desde los fundamentos teóricos hasta el desarrollo de aplicaciones descentralizadas (DApps). Compartido por Dogram Code: dogramcode.com/libro/blockchain.

#### Pág. 12 — Spring Boot en 9 capas

| # | Capa | Contenido | Tecnologías |
|---|---|---|---|
| 1 | Fundamentos y configuración | Conceptos básicos, estructura del proyecto, configuración inicial | Spring Boot, Java, Spring Initializr, `application.yml` |
| 2 | APIs REST | Endpoints REST, manejo de peticiones y respuestas | `@RestController`, `@RequestMapping`, `@GetMapping`, `@PostMapping`, `@PutMapping` |
| 3 | Acceso a datos | Repositorios y operaciones CRUD | Spring Data JPA, Hibernate, MySQL, PostgreSQL, MongoDB |
| 4 | Seguridad | Autenticación, autorización, roles, protección de endpoints | Spring Security, JWT, OAuth 2.0, roles y permisos, CORS |
| 5 | Arquitectura y buenas prácticas | Separación en capas, validaciones, manejo de errores | Arquitectura en capas, DTOs, validaciones, manejo de excepciones, patrones |
| 6 | Servicios avanzados | Tareas programadas, segundo plano, caché, correo | Spring Scheduling, Spring Events, Spring Batch, caché, envío de emails |
| 7 | Integración y APIs externas | Consumo de servicios externos | RestTemplate, WebClient, Feign Client, microservicios |
| 8 | Despliegue y DevOps | Contenedores, integración continua, nube | Docker, Docker Compose, Jenkins, GitHub Actions, AWS |
| 9 | Monitoreo y observabilidad | Métricas, logs, trazabilidad | Spring Actuator, Prometheus, Grafana, ELK Stack, Sentry |

**[Nota]** En Spring Boot 3.2 y posteriores, el cliente síncrono recomendado es `RestClient`; `RestTemplate` está en mantenimiento.

#### Pág. 13 — C4 y ADR: del diagrama a la memoria de decisiones

- **Modelo C4**, cuatro niveles de zoom:
  - **Context:** el sistema en su entorno.
  - **Containers:** aplicaciones y servicios principales (app web, API, worker, base de datos).
  - **Components:** componentes dentro de un contenedor (controlador, lógica de negocio, repositorio).
  - **Code:** clases y módulos.
- **ADR (Architecture Decision Record)**, cuatro secciones:
  - **Contexto:** ¿cuál es el problema o la situación?
  - **Decisión:** ¿qué se decidió y por qué?
  - **Alternativas:** ¿qué otras opciones se consideraron?
  - **Consecuencias:** ¿qué implica la decisión?
- Consejo del autor: dibuja el sistema con C4 y pregúntate por cada decisión importante «¿dentro de un año alguien entenderá por qué hicimos esto?». Si la respuesta es no, ahí necesitas un ADR. Los diagramas documentan sistemas; las decisiones documentan el pensamiento arquitectónico.

#### Pág. 14 — Ejercicio: modelo matemático y diagrama de bloques (grupo «Ayuda Circuitos Eléctricos»)

**Enunciado:** para el sistema eléctrico de la figura, hallar el modelo matemático y construir un diagrama de bloques.

**Circuito:** fuente \(v_1\) → inductor \(L\) (corriente \(i_L\)) → nodo central; resistencia \(R\) del nodo central a tierra; condensador \(C\) (corriente \(i_C\), tensión \(v_C\)) del nodo central a la fuente \(v_2\).

**[Nota: solución propuesta, comprobada con álgebra simbólica (SymPy)]** Sea \(v_R\) la tensión del nodo central. Por la ley de corrientes de Kirchhoff (LCK) en ese nodo:

\[ i_L = \frac{v_R}{R} + i_C, \qquad L\frac{di_L}{dt} = v_1 - v_R, \qquad i_C = C\frac{d(v_R - v_2)}{dt} \]

En Laplace, con condiciones iniciales nulas:

\[ V_R(s) = \frac{R\,V_1(s) + s^2 RLC\,V_2(s)}{s^2 RLC + sL + R} \]

Las dos funciones de transferencia, con denominador común, son:

\[ \frac{V_R}{V_1} = \frac{R}{RLCs^2 + Ls + R}, \qquad \frac{V_R}{V_2} = \frac{RLCs^2}{RLCs^2 + Ls + R} \]

El diagrama de bloques tiene dos ramas que se suman: \(V_1\) por la primera función de transferencia y \(V_2\) por la segunda. El denominador es el mismo de un RLC de segundo orden, así que sirve para relacionarlo con \(\omega_n\) y \(\zeta\) en el módulo 12.

#### Pág. 15 — Streams e interfaces funcionales en Java (David L.)

| Interfaz | Verbo | Método típico | Qué hace |
|---|---|---|---|
| `Predicate<T>` | decide | `filter()` | regla o condición: `true` o `false` |
| `Function<T,R>` | transforma | `map()` | convierte un valor en otro: entrada → salida |
| `Consumer<T>` | actúa | `forEach()` | recibe un valor y no devuelve resultado |
| `Supplier<T>` | provee | `generate()` | entrega un valor cuando se necesita |

Idea central: los Streams no son el fundamento; son una API que compone comportamiento.
- ¿Condición? → `Predicate`.
- ¿Transformación? → `Function`.
- ¿Acción? → `Consumer`.
- ¿Fuente de valores? → `Supplier`.

Cuando entiendes estas interfaces, los Streams dejan de ser solo métodos y empiezan a verse como composición de comportamiento.

#### Pág. 16 — Spring AI 2026 (Viron Technologies)

- **Spring Boot 4:** framework de nueva generación, arquitectura modular, mejor rendimiento, soporte de Java 25.
- **Spring AI 2.0:** versión GA con integración mejorada de LLM, agentes y *tool calling*, capacidades empresariales.
- **Agentes de IA:** llamada a herramientas y ejecución de funciones, sistemas multiagente, integración con herramientas empresariales, automatización de procesos.
- **RAG:** mejor búsqueda en documentos, respuestas con contexto, integración de datos empresariales, soporte de bases vectoriales.
- **Bases vectoriales:** embeddings mejorados, mejor recuperación y anclaje de datos (casos en banca, salud y comercio).
- **Microservicios y cloud native:** mejor soporte de Kubernetes, despliegues en contenedores, serverless, escalabilidad y resiliencia.
- **Integración empresarial:** OpenAI, Anthropic y otros LLM; despliegues seguros.
- **API y experiencia del desarrollador:** clientes HTTP mejorados, versionado de APIs, configuración simplificada.
- **Observabilidad:** logs y trazas mejorados, monitoreo de cargas de IA.
- **Seguridad:** OAuth2 y JWT mejorados, escaneo de vulnerabilidades de dependencias, cumplimiento normativo.

**[Nota]** Es un post promocional; verificar cada novedad en spring.io antes de llevarla al curso.

#### Pág. 17 — Arquitectura hexagonal: el dominio no debe conocer Spring (Sergi Rivero Galán)

Si tu dominio sabe que existe Spring, no tienes arquitectura hexagonal: tienes carpetas con nombres bonitos. El síntoma más claro está en los puertos.

```java
// ✗ Puerto atado al framework
public interface ReservaRepository {
    Page<ReservaEntity> buscar(Pageable pageable);
}

// ✓ Puerto con tipos del dominio
public interface ReservaRepository {
    List<Reserva> buscarDisponibles(Vehiculo vehiculo, Periodo periodo);
}
```

En el primero, el dominio depende de Spring Data y de una entidad JPA. En el segundo habla el idioma del negocio. El adaptador de infraestructura traduce: recibe la llamada, usa JPA, `Pageable` o lo que quiera, y devuelve objetos del dominio.

**Qué ganas:**
- Pruebas del dominio sin levantar Spring, en milisegundos.
- Cambiar de base de datos o de framework sin tocar las reglas de negocio.
- Código que un compañero nuevo entiende leyendo el dominio, no el framework.

#### Pág. 18 — La tokenización y por qué protege tus pagos con tarjeta (Félix Tena)

- **¿Qué es?** Reemplaza los datos reales de la tarjeta (p. ej. `1234 5678 9000 3456`) por un código único o token (p. ej. `K9*X2-Y8`). Si alguien roba el token, no le sirve.
- **¿Cómo funciona?** Al pagar en línea viaja el token en lugar del número real. Si hackean al comercio, el atacante obtiene datos inútiles.
- **¿Por qué importa?** Menos riesgo de fraude, pagos con un clic (Apple Pay, Google Pay), más confianza y seguridad.

#### Pág. 19 — Curso «VPS seguro en Ubuntu 20.04 con Let's Encrypt, Cloudflare y más» (Udemy)

Aprender a preparar, asegurar y mantener un servidor VPS propio para publicar proyectos de forma segura y sin restricciones. Gestionar sitios con y sin `www`. Creado por JuanD MeGon (ProgramaYa). Valoración 4,8 con 389 opiniones y 1.611 estudiantes.

**[Nota]** Ubuntu 20.04 ya no recibe soporte estándar; aplicar lo mismo a una versión LTS actual. Útil para publicar FaroLab en un VPS.

#### Pág. 20 — OSRM en Docker para calcular rutas (comentario en «Codex en Español»)

OSRM (*Open Source Routing Machine*) corre en un contenedor de Docker. Se descarga el archivo de mapas de tu país. Si solo necesitas tu estado o región, recórtalo con los polígonos de esa zona (hay páginas para descargarlos) y elimina los demás para que no pese tanto. Sirve para calcular rutas de un punto A a un punto B. El autor no lo ha probado para mostrar puntos en un mapa.

#### Pág. 21 — Curso «Kafka y Spring Boot: arquitectura event-driven» (DevTalles, publicidad)

Curso de Gabriel Alejandro Chaldu. Precio de lanzamiento: 14 USD con un cupón promocional. La misma página tiene una pregunta de un grupo de electricidad sin contenido útil.

#### Pág. 22 — Libro *Programación nativa de dispositivos móviles: arquitectura, rendimiento, seguridad e identidad digital* (José Antonio Álvarez Bermejo)

No es una introducción a Kotlin ni un recetario de Android Studio. Parte del dispositivo real: el SoC, la jerarquía de memoria, la gestión térmica y la cadena de arranque.

#### Pág. 23 — Temario: app de rutas en tiempo real

**App (Flutter):**
1. Diseño de pantallas.
2. Riverpod (gestor de estado).
3. Mapas de Google.
4. Localización en tiempo real.
5. Socket.IO.
6. Trazado y actualización de rutas.
7. Animaciones de localización.
8. Almacenamiento local.
9. Manejo de imágenes.
10. Peticiones HTTP (Dio).
11. Notificaciones push.

**Backend:**
1. Spring Boot (Java).
2. MySQL.
3. Datos espaciales con MySQL.
4. JPA/Hibernate.
5. Spring Security.
6. Socket.IO (tiempo real).
7. Almacenamiento de archivos.
8. API CRUD (crear, leer, actualizar y borrar).
9. JWT (Bearer token).
10. Protección de rutas por roles de usuario.
11. Notificaciones push.

#### Pág. 24 — Coddy (coddy.tech)

Plataforma de lecciones cortas donde se escribe código real: Python, HTML, JavaScript, Java, C++ y otros. Útil para practicar entre capítulos.

#### Págs. 25–30 — (no útiles)

- Reels de recomendaciones de cine y libros: *El escultor*, *Memorias de un caracol*, *American Pop*, *Meet the Feebles* y una escena de thriller (la pág. 30 repite la 29).
- La pág. 26 trae la frase «La vida solo puede ser comprendida hacia atrás, pero debe ser vivida hacia adelante».

#### Pág. 31 — Nuevos milestones del ecosistema Spring (Aitor M.)

| Proyecto | Versión |
|---|---|
| Spring Boot | 4.2.0-M2 |
| Spring Framework | 7.1.0-M2 |
| Spring AI | 2.1.0-M1 |
| Spring Data | 2026.1.0-M2 |
| Spring Security | 7.2.0-M2 |
| Spring Integration | 7.2.0-M2 |
| Spring AMQP | 4.2.0-M2 |
| Spring Cloud | 2026.0.0-M1 («Paddington») |

**[Nota]** Son versiones *milestone*, no estables. El curso debe usar las versiones GA.

#### Pág. 32 — Humble Bundle «The Complete Java Developer Bundle» (publicidad)

Más de 25 cursos: pipelines CI/CD con Jenkins, Spring Framework, Selenium WebDriver, estructuras de datos y algoritmos.

#### Pág. 33 — Archify (vídeo de midudev)

«From plain English to architecture in seconds»: convierte una descripción del sistema o del código en un mapa de arquitectura interactivo. Genera una representación intermedia en JSON y la compila a HTML/SVG. Proyecto de código abierto con licencia MIT en GitHub.

#### Pág. 34 — Flint: IA de programación local (ia.evoluciona)

Modelo de IA para programar que se descarga y ejecuta en el propio computador, sin suscripción ni internet. Según el post, procesa más de 125 tokens por segundo en un MacBook Pro. Licencia Apache 2.0.

#### Pág. 35 — (no se transcribe)

Calendario escolar de noviembre de un colegio. Es información personal, no de los cursos.

#### Pág. 36 — El ecosistema de Docker (naiker.codes)

Quién hace qué cuando una app se empaqueta y corre en contenedores.

- **Fundamentos:** Docker Engine, Docker Desktop, Docker CLI, Dockerfile, imagen Docker, contenedor Docker.
- **Construcción e imágenes:** BuildKit, Docker Buildx, multi-stage builds, Docker Hub, registro privado, etiquetas de imagen (*tags*).
- **Redes y comunicación:** red bridge, red host, red overlay, DNS interno, descubrimiento de servicios, mapeo de puertos.
- **Datos y persistencia:** volúmenes, *bind mounts*, tmpfs, backups, *storage drivers*, secretos y configs.
- **Seguridad y observabilidad:** Docker Scout, Trivy, Falco, logs, métricas, Prometheus/Grafana.
- **Flujo de Docker:** el desarrollador escribe código fuente + Dockerfile → build/empaquetado → imagen Docker (se publica en Docker Hub o un registro) → Docker Engine/runtime → contenedor en ejecución, con su red y sus volúmenes de datos.
- **Capa operativa:**
  - **Compose:** servicios ↔ app.
  - **Swarm:** contenedores ↔ clúster.
  - Ambos definen, conectan y despliegan servicios (API, BD, caché) en entornos locales o distribuidos.
- **Resultado:** logs y métricas, seguridad y escaneo, acciones y despliegue → apps y datos → operación confiable.

#### Pág. 37 — La arquitectura de Kubernetes (naiker.codes)

Quién hace qué cuando una app corre dentro de un clúster.

- **Componentes del control plane:** API Server, etcd, Scheduler, Controller Manager, Cloud Controller, Admission Controllers.
- **Workloads y recursos:** Pods, Deployments, ReplicaSets, StatefulSets, DaemonSets, Jobs/CronJobs.
- **Redes y exposición:** Services, ClusterIP, NodePort, LoadBalancer, Ingress, CoreDNS.
- **Configuración y almacenamiento:** ConfigMaps, Secrets, Persistent Volumes, Persistent Volume Claims, StorageClass, CSI Drivers.
- **Observabilidad y seguridad:** RBAC, Namespaces, Network Policies, Metrics Server, Prometheus/Grafana, logs/tracing.
- **Flujo de Kubernetes:** el desarrollador escribe manifiestos YAML + kubectl → API Server → Scheduler, Controller Manager y etcd → clúster / nodo worker con los pods A, B y C → Service → Ingress → usuario/cliente.
- **Capa operativa:** escalado (HPA ↔ réplicas) y despliegue (*rolling update*). Orquesta, expone y escala aplicaciones en entornos distribuidos que sirven API, BD y caché.
- **Resultado:** monitoreo y métricas, seguridad y políticas, CI/CD y despliegue → apps y datos → operación escalable.

#### Pág. 38 — Quiz: regulador de tensión en serie (Circuit Recipes)

**Enunciado:** calcular la tensión de salida regulada \(V_o\).
- Entrada \(V_i = 36\) V.
- Un diodo zener de 6,2 V, polarizado por una resistencia de 1 kΩ, fija la entrada no inversora (+) de un amplificador operacional.
- La salida del op-amp maneja la base del transistor de paso \(Q_1\), entre \(V_i\) y \(V_o\).
- La salida realimenta la entrada inversora (−) con un divisor de 30 kΩ (arriba) y 10 kΩ (abajo).

Opciones: A) 12,4 V · B) 18,6 V · C) 24,8 V · D) 30,0 V.

**[Nota: solución]** Con realimentación negativa, el op-amp ajusta \(Q_1\) hasta que sus dos entradas tienen la misma tensión:

\[ V_o\,\frac{10}{30+10} = 6{,}2 \;\Rightarrow\; V_o = 6{,}2\left(1+\frac{30}{10}\right) = 24{,}8\ \text{V} \]

**Respuesta: C) 24,8 V.** Es el amplificador no inversor \(V_o = V_{ref}(1 + R_1/R_2)\); el transistor solo aporta la corriente. Margen: \(V_i - V_o = 11{,}2\) V, de sobra para los ~0,7 V de \(V_{BE}\).
