# Auditoría de autonomía de los cursos

97 hallazgos.

Generado con `python3 tools/auditoria/autonomia.py --md docs/AUDITORIA_AUTONOMIA.md`. «sin punto de partida» es una sospecha del detector: cada caso se revisa a mano. Casos confirmados que el detector no ve: `kubernetes/modulo-1.md` construye `aurora-api` sin dar su código ni su Dockerfile.

| Curso | Cap. | Tipo | Ejemplo |
|---|---|---|---|
| algebra-lineal | 4 | sin punto de partida | **Para qué sirve:** saber si unas ecuaciones, sensores o actuadores aportan información nueva o repiten la que ya tienes. |
| angular | 5 | sin punto de partida | La tarjeta del capítulo 4 lee `--color-marca` con respaldo café; `App` la cambia a verde en una sola tarjeta. Quita lo que agregaste a `styl |
| angular | 9 | OTRO CURSO | **Si no ves eso:** en el paso 1 el cursor no aparece → el nombre de `#buscador` no coincide con el de `viewChild.required('buscador')`, o hi |
| angular | 10 | sin punto de partida | Hay un tercer caso: un dato que depende de otro pero que la persona también cambia, como la cantidad que vuelve a 1 al cambiar de producto.  |
| angular | 17 | sin punto de partida | Cada ejemplo trae el código completo de los archivos que necesita: cópialo en tu aplicación (carpeta `src/app`, capítulo 0), guarda y tu pág |
| angular | 23 | sin punto de partida | Una **prueba E2E** (end to end, de punta a punta) abre la aplicación completa en un navegador de verdad y la usa como una persona: entra a l |
| angular | 24 | sin punto de partida | 3. Abre `localhost:4200/`. Debes ver: «Mis pedidos», porque la ruta vacía redirige a `pedidos` y ya tienes sesión. |
| angular | 25 | sin punto de partida | Cada línea dice dónde (`fila:columna`), qué pasa y, al final, el nombre de la regla. Los dos últimos son los del capítulo 30 (accesibilidad) |
| angular | 29 | sin punto de partida | 1. Abre la terminal en la carpeta de tu aplicación (la del capítulo 0). |
| angular | 32 | sin punto de partida | **Si no ves eso:** en el paso 1 aparece `projects` en tu tienda → ya creaste ahí las aplicaciones de este capítulo; mira tu proyecto origina |
| angular | 33 | sin punto de partida | `<view>` llegó como `View` y cada `<text>` como `Paragraph`. `count = signal(0)` y `{{ count() }}` son los del capítulo 10: el mismo Angular |
| calculo | 5 | sin punto de partida | Compara con el Taller 4: \(\frac{2}{s + 1}\) era la transformada de \(2e^{-t}\). Ya tienes las dos piezas de la tabla de Laplace que más se  |
| calculo | 8 | sin punto de partida | 3. Comprueba con la prueba del Capítulo 4 de Álgebra Lineal que este sistema es **controlable** con la entrada \(V\). |
| circuitos-i | 2 | sin punto de partida | `np.linalg.solve(G, i)` resuelve \(G\,\mathbf{v} = \mathbf{i}\) con eliminación de Gauss, exactamente el método del capítulo 2 de Álgebra Li |
| circuitos-i | 3 | sin punto de partida | Los métodos del capítulo 2 resuelven todo, pero a veces solo interesa una parte del circuito: lo que «ve» una carga, un sensor o un amplific |
| clean-code | 1 | sin punto de partida | **Si no ves eso:** si F2 no hace nada en VS Code, falta la extensión de Java → instala «Extension Pack for Java» (tema 5 del módulo 0). Si e |
| clean-code | 7 | sin punto de partida | **Para practicar:** los temas 1 a 4, 6 y 7 usan `Reparto.java` en tu carpeta `reparto`: copia el código completo de cada ejemplo y ejecuta ` |
| clean-code | 8 | sin punto de partida | Este capítulo todavía no construye el servicio de la salida de arriba: eso llega en los capítulos 12 a 18. Antes de seguir, comprueba que lo |
| clean-code | 9 | sin punto de partida | 1. Antes de empezar, en tu carpeta `hexagonal-idea` del capítulo 8 ejecuta `java Main.java`. Debes ver: `[SMS a 300 123 4567] Tu pedido fue  |
| clean-code | 10 | sin punto de partida | 1. Antes de seguir, en la carpeta `hexagonal` del capítulo 9 (con el arreglo del tema 6, donde el servicio recibe el puerto) ejecuta `java R |
| clean-code | 11 | sin punto de partida | Crea la carpeta `reparto-nucleo` con `settings.gradle`, `build.gradle` y el wrapper de Gradle (copia `gradlew`, `gradlew.bat` y la carpeta ` |
| clean-code | 12 | sin punto de partida | **Objetivo:** crear el proyecto de Spring Boot 4.2 con start.spring.io, mover a él el dominio, los puertos y los adaptadores del capítulo 11 |
| clean-code | 13 | sin punto de partida | **Para practicar:** el proyecto `reparto` del capítulo 12. Cada ejemplo muestra los archivos completos que cambian. Después de guardarlos, d |
| clean-code | 14 | sin punto de partida | Con el proyecto del capítulo 13, crea un pedido: |
| clean-code | 15 | sin punto de partida | 1. Con el proyecto del capítulo 14 (con `PedidoPersistenceAdapter` y sin el `@Bean` del repositorio en memoria), ejecuta `./gradlew bootRun` |
| clean-code | 16 | sin punto de partida | 1. Con el proyecto del capítulo 15, ejecuta `./gradlew bootRun`, crea, asigna y entrega un pedido. Debes ver: `"estado":"ENTREGADO"` y en el |
| clean-code | 17 | sin punto de partida | **Para practicar:** el proyecto `reparto` de tres módulos del capítulo 16. Las pruebas van en `src/test/java` del módulo de la pieza que pru |
| clean-code | 18 | sin punto de partida | Tres módulos, cada paquete en su lugar. Los archivos de `src/main` son exactamente los que escribiste en los capítulos 10 a 16; los de `src/ |
| cloud | 14 | sin punto de partida | **Modifica esto:** registra una instancia real del Módulo 21 con `register-targets` y confirma con `describe-target-groups` que aparece asoc |
| cloud | 16 | sin punto de partida | Al finalizar este tema podrás: justificar, con el límite real de Lambda del Módulo 5, por qué el planificador de rutas tiene que ser un cont |
| cloud | 21 | sin punto de partida | Al finalizar este tema podrás: comparar, con comandos reales, el stream de ubicaciones particionado del Módulo 17 (que tú consumes con códig |
| cloud | 26 | sin punto de partida | Este flujo asume que tu servicio ECS fue creado con `deploymentController.type: EXTERNAL` —delegando el control del despliegue a CodeDeploy  |
| cloud | 30 | sin punto de partida | Recordarás del Módulo 0 que Floci resuelve el ID de cuenta a partir del `AWS_ACCESS_KEY_ID`: si tiene exactamente 12 dígitos, Floci lo usa d |
| cloud | 33 | sin punto de partida | Al finalizar este tema podrás: versionar como infraestructura como código los recursos `ShipmentEvents` (Módulo 4) y `confirmar-entrega` (Mó |
| cloud | 35 | sin punto de partida | Fíjate en el patrón compartido por los dos lenguajes: el contenedor se declara una sola vez con alcance de clase o de suite (`@Container sta |
| docker | 2 | sin punto de partida | El archivo existe en todos los contenedores de la imagen porque se creó al construir, no al arrancar (compáralo con el tema 3 del capítulo 0 |
| docker | 6 | sin punto de partida | - **`networks`**: redes propias. Si no declaras ninguna, Compose crea **una red por proyecto** (`NOMBRE_default`) y conecta todos los servic |
| docker | 7 | sin punto de partida | Trabajas en `~/labs/docker/aurora/tienda`, la carpeta del capítulo 6. Aquí tienes todos los archivos completos, así que puedes empezar con l |
| farologistica-360 | 1 | sin punto de partida | 1. **Hito 25 % completado:** ya tienes creadas las entidades JPA (`Pedido`, `EventoPedido`), ambos repositorios, `ConductorController`, `Ped |
| farologistica-360 | 2 | sin punto de partida | 1. Observa en `PedidoController`: `cargarEvidencia` delega en `EvidenciaService` (que construirás en el Módulo 5; si quieres compilar antes  |
| farologistica-360 | 3 | sin punto de partida | Al abrir la pantalla (`ngOnInit`), el portal pregunta silenciosamente a Keycloak si ya tienes sesión y, solo si estás autenticado, llama a ` |
| fisica-em | 2 | sin punto de partida | El programa calcula \(E_x \approx -\frac{V(x + h) - V(x - h)}{2h}\) con \(h = 10^{-6}\ \text{m}\) (la derivada como cociente, del Capítulo 1 |
| fisica-em | 3 | sin punto de partida | **Capacitor de placas paralelas** (el modelo que más usarás). Con el campo entre placas del Capítulo 1, \(E = \frac{\sigma}{\varepsilon_0} = |
| fisica-em | 5 | sin punto de partida | y el campo total se obtiene integrando a lo largo del cable (como el anillo y la barra del Capítulo 0). |
| fisica-em | 7 | sin punto de partida | Es la misma frecuencia de oscilación del LC del Capítulo 6. Así sintoniza una radio: gira un capacitor variable hasta que la frecuencia de r |
| flutter | 0 | OTRO CURSO | > **Objetivo del módulo:** Instalar **Flutter 3.50.1 + Dart 3.14.0** desde cero, crear la carpeta viva del curso `~/labs/flutter/aurora-app` |
| ios | 1 | sin punto de partida | durar entre dibujos no va en propiedades normales: va en el estado del Módulo 2. |
| ios | 2 | sin punto de partida | `@State` no rompe esa regla; la rodea guardando el valor fuera. El medidor `Medidor.cuerpo` es el del Módulo 1, |
| ios | 3 | sin punto de partida | cada elemento, como el `any` del Módulo 0, Tema 3. El tema prefiere un arreglo de `Destino`, que conserva el tipo. |
| ios | 4 | sin punto de partida | Del Módulo 0, Tema 1 viene `throws`: una función asíncrona falla igual que una síncrona. Del Tema 2 de ese módulo |
| ios | 5 | sin punto de partida | El `await` de este tema es el mismo del Módulo 4, Tema 1. La diferencia es que antes esperabas un `Task.sleep` y |
| ios | 6 | sin punto de partida | sembrar la base. `Entrega`, en cambio, es una clase, y la diferencia es la del Módulo 0, Tema 2: un valor se copia; |
| ios | 7 | sin punto de partida | `sink` recibe closures que escapan, como los del Módulo 0, Tema 4. Quedan guardados dentro de la suscripción y se |
| ios | 8 | sin punto de partida | `@Observable` es la macro del Módulo 2, Tema 3. Allí la usaste en un modelo compartido entre vistas; aquí la usas |
| ios | 9 | sin punto de partida | `ErrorTarifa` y `throws(ErrorTarifa)` repiten el patrón de `ErrorRed` del Módulo 5, Tema 2. El tipo exacto del |
| ios | 10 | sin punto de partida | Este tema usa las colecciones y los cierres del Módulo 0, Tema 4: `map`, `filter`, `Dictionary(grouping:by:)` y el |
| ios | 11 | sin punto de partida | `throws(Problema)`, los errores con tipo del Módulo 5, Tema 1. |
| ios | 12 | sin punto de partida | El protocolo con una implementación real y otra de prueba repite el patrón de `FuenteRemota` del Módulo 12, Tema |
| ios | 13 | sin punto de partida | Este tema parte de `@State` del Módulo 2, Tema 1: una animación siempre es la transición entre dos estados. La |
| ios | 14 | sin punto de partida | Este tema reúne piezas anteriores. `Entrega` es un `struct` con `enum` del Módulo 0. La separación en capas |
| java | 11 | sin punto de partida | Un único **`HttpClient` es totalmente seguro para múltiples hilos (*thread-safe*)**. Combinándolo con **`Executors.newVirtualThreadPerTaskEx |
| kubernetes | 6 | sin punto de partida | Observa cómo conecta directo con el `Service aurora-api` del Módulo 2 y automatiza TLS mediante la anotación de `cert-manager`. |
| linux | 0 | OTRO CURSO | Creaste `datos/productos.csv` (real y reutilizado en el resto del curso) y practicaste `cp`, `mv` y `rm`. |
| matematicas-base | 3 | sin punto de partida | Te doy la fórmula física, el dato que quieres lograr y los que ya tienes. Tú despejas la letra que falta, sustituyes y **compruebas** metien |
| matematicas-base | 6 | sin punto de partida | **Para qué sirve:** la carga de un condensador, la descarga de una batería, el enfriamiento de un motor y la respuesta de casi cualquier sis |
| matematicas-base | 7 | sin punto de partida | Así, \(r\angle\theta = r\,e^{j\theta}\). Ahora la regla del producto es la ley de exponentes del Capítulo 1: \(e^{j\theta_1}e^{j\theta_2} =  |
| matematicas-base | 8 | sin punto de partida | Las identidades son igualdades que se cumplen para **cualquier** ángulo. No son una lista para memorizar: casi todas salen de la fórmula de  |
| senales-sistemas | 12 | sin punto de partida | Ya tienes toda la base matemática, física, de circuitos y de transformadas. Continúa ahora con el curso principal: [Control 1 (Ogata), módul |
| spring-boot | 1 | sin punto de partida | **Para practicar:** sigue en el proyecto `~/reparto-api` del capítulo 0. En cada ejemplo, escribe o reemplaza los archivos que aparecen con  |
| spring-boot | 2 | sin punto de partida | 1. Arranca el proyecto del capítulo 1 con `./gradlew bootRun --args='--spring.profiles.active=dev'`. Debes ver: `The following 1 profile is  |
| spring-boot | 3 | sin punto de partida | 1. Arranca el proyecto del capítulo 2 con `./gradlew bootRun --args='--spring.profiles.active=dev'` y crea el pedido de Marta Ruiz con el `P |
| spring-boot | 4 | sin punto de partida | **Para practicar:** sigue en `~/reparto-api` (capítulo 3), con Docker abierto. La base conserva los pedidos del capítulo 3; si tus números d |
| spring-boot | 5 | sin punto de partida | 1. Con Docker abierto, arranca el proyecto del capítulo 4 con `./gradlew bootRun --args='--spring.profiles.active=dev'` y ejecuta `curl -s l |
| spring-boot | 6 | sin punto de partida | 1. Con Docker abierto, ejecuta `./gradlew test` en el proyecto del capítulo 5. Debes ver: las doce pruebas con `PASSED` y `BUILD SUCCESSFUL` |
| spring-boot | 7 | sin punto de partida | **Para practicar:** el proyecto `reparto-api` tal como quedó en el capítulo 6. En cada ejemplo, escribe o reemplaza los archivos que aparece |
| spring-boot | 8 | sin punto de partida | **Para practicar:** el proyecto `reparto-api` del capítulo 7. En cada ejemplo, escribe o reemplaza los archivos que aparecen con su ruta com |
| spring-boot | 9 | sin punto de partida | **Para practicar:** el proyecto `reparto-api` del capítulo 8 y una carpeta nueva, `servicio-zonas`, al lado de `reparto-api`. Necesitas tres |
| spring-boot | 10 | sin punto de partida | **Para practicar:** el proyecto `reparto-api` del capítulo 9 y, para el tema 4, el servicio de zonas en otra terminal. En cada ejemplo, escr |
| spring-boot | 11 | sin punto de partida | **Para practicar:** el proyecto `reparto-api` del capítulo 10. RabbitMQ corre en Docker: lo agregas a `compose.yaml` y Spring Boot lo arranc |
| spring-boot | 12 | sin punto de partida | **Para practicar:** el proyecto `reparto-api` del capítulo 11. Kafka se agrega a `compose.yaml`; las herramientas de línea de comandos de Ka |
| spring-boot | 13 | sin punto de partida | **Para practicar:** un proyecto nuevo `reparto-api` (mismo nombre y paquete `co.reparto.api`) generado como dice el tema 1, para que el lote |
| spring-boot | 14 | sin punto de partida | **Para practicar:** un proyecto nuevo `reparto-api` (mismo nombre y paquete `co.reparto.api`) generado como dice el tema 1; guarda el del ca |
| spring-boot | 15 | sin punto de partida | **Para practicar:** un proyecto nuevo `reparto-api` (mismo nombre y paquete `co.reparto.api`) generado como dice el tema 1; guarda el del ca |
| spring-boot | 21 | sin punto de partida | **Para practicar:** dos proyectos nuevos, uno al lado del otro: `reparto-auth` (el servidor de autorización) y `reparto-api` (la API, mismo  |
| spring-boot | 22 | sin punto de partida | **Para practicar:** un proyecto nuevo `reparto-api` (mismo nombre y paquete `co.reparto.api`) generado como dice el tema 1; guarda el del ca |
| spring-boot | 27 | sin punto de partida | **Para qué sirve:** en producción no hay `bootRun` ni Docker Compose de desarrollo (esa dependencia es `developmentOnly` y no entra al jar). |
| spring-microservices | 0 | OTRO CURSO | **Para practicar:** la carpeta `reparto-api` del curso de Spring Boot (solo para mirarla) y una carpeta nueva, `reparto-ms`, al lado de ella |
| spring-microservices | 1 | sin punto de partida | **Para practicar:** el proyecto `reparto-ms` del capítulo 0, con Docker corriendo. El `compose.yaml` va en la raíz de `reparto-ms`; los coma |
| spring-microservices | 2 | sin punto de partida | **Para practicar:** el proyecto `reparto-ms` del capítulo 1, con `docker compose up -d` hecho. Necesitas tres terminales en la raíz de `repa |
| spring-microservices | 3 | sin punto de partida | **Para practicar:** el proyecto `reparto-ms` del capítulo 2. Kafka se agrega al `compose.yaml` de la raíz; sus herramientas vienen dentro de |
| spring-microservices | 4 | sin punto de partida | **Para practicar:** el proyecto `reparto-ms` del capítulo 3, con `docker compose up -d` hecho. Desde este capítulo hay cinco procesos: empaq |
| spring-microservices | 5 | OTRO CURSO | **Si no ves eso:** si el arranque dice `Port 8080 was already in use`, otro programa usa el 8080 (quizá el `reparto-api` del curso anterior) |
| spring-microservices | 5 | sin punto de partida | **Para practicar:** el proyecto `reparto-ms` del capítulo 4, con `docker compose up -d`, `config-server`, `eureka-server`, `conductores-serv |
| spring-microservices | 6 | sin punto de partida | **Para practicar:** el proyecto `reparto-ms` del capítulo 5, con `docker compose up -d` en la raíz. Usa tres terminales en la carpeta `repar |
| spring-microservices | 12 | sin punto de partida | 2. Observa qué pasa si por error el script reenvía dos veces esos 10 mensajes: gracias a la tabla `eventos_procesados` del módulo 10, los du |
| spring-microservices | 18 | OTRO CURSO | A lo largo de este curso construiste pieza por pieza una arquitectura de microservicios real en Java 25 y Spring Boot 4.2: bases de datos ai |
| sql | 13 | sin punto de partida | Verás a Ana López como `VIP`, a Luis Pérez y Sofía Ruiz como `Activo` (gracias a la compra atómica de Sofía del Módulo 9). |
