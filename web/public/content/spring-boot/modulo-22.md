# Módulo 22: Spring Modulith y despliegue

**Objetivo:** organizar `reparto-api` en módulos por paquete con Spring Modulith, comprobar sus reglas con `ApplicationModules.verify()`, comunicar módulos con eventos, empaquetar la aplicación en una imagen Docker por capas, arrancarla más rápido con CDS y reconocer el error de usar una clase interna de otro módulo.

**Punto de partida:** este capítulo empieza un proyecto nuevo desde cero (tema 1), así que no necesitas los capítulos anteriores. Necesitas JDK 25 (capítulo 0, tema 1) y Docker (capítulo 3).

**Para practicar:** un proyecto nuevo `reparto-api` (mismo nombre y paquete `co.reparto.api`) generado como dice el tema 1; guarda el del capítulo 12 en otra carpeta. Para los temas 5 y 6 necesitas Docker instalado y corriendo. La arquitectura hexagonal, otra forma de separar el código, se estudia en el curso Clean Code; aquí los módulos son simplemente paquetes.

**Vienes de:** [Módulo 21: Spring Security II](/curso/spring-boot/21).

**Sigues con:** [Módulo 23: Documentación viva de APIs con OpenAPI 3 y Swagger UI](/curso/spring-boot/23).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 5 min

#### Explicación

`reparto-api` creció: pedidos, conductores, notificaciones, seguridad… todo en una sola aplicación. Eso está bien (un **monolito modular** es más fácil de operar que diez microservicios), siempre que cada parte respete sus fronteras. **Spring Modulith** convierte cada paquete de primer nivel en un módulo y revisa con una prueba que nadie se meta en lo interno de otro. Al final, la aplicación sale en una imagen Docker.

```mermaid
flowchart LR
    subgraph app["reparto-api"]
        pedido["módulo pedido<br/>(nuevo)"] -->|"evento PedidoCreado"| notif["módulo notificacion<br/>(nuevo)"]
    end
    test["ModulosTest<br/>verify() (nuevo)"] -.->|revisa| app
    app --> jar["jar"] --> img["imagen Docker<br/>por capas + CDS (nuevo)"]
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class pedido,notif,test,img nuevo
```

#### Ejemplos

```animacion
sb17-donde-estamos
```

**Ejemplo 1 · Generar el proyecto con Spring Modulith**

Las dependencias son `web`, `modulith`, `jdbc` y `h2` (estas dos dan un manejador de transacciones, que los eventos del tema 4 necesitan).

```salida
$ curl -s https://start.spring.io/starter.zip -d type=gradle-project-kotlin -d language=java -d bootVersion=4.2.0 -d groupId=co.reparto -d artifactId=reparto-api -d name=reparto-api -d packageName=co.reparto.api -d javaVersion=25 -d dependencies=web,modulith,jdbc,h2 -o reparto-api.zip && unzip -q reparto-api.zip -d reparto-api && cd reparto-api && ls
HELP.md
build.gradle.kts
gradle
gradlew
gradlew.bat
settings.gradle.kts
src
```

Así queda `build.gradle.kts`: se quitó `spring-boot-h2console` (no se usa), se agregó `spring-modulith-events-api` (trae `@ApplicationModuleListener`, tema 4; el starter `core` no la incluye) y `testLogging` para ver cada prueba y lo que imprime.

`build.gradle.kts`

<details>
<summary>Red de seguridad: ver código completo (51 líneas)</summary>

```kotlin
plugins {
	java
	id("org.springframework.boot") version "4.2.0"
	id("io.spring.dependency-management") version "1.1.7"
}

group = "co.reparto"
version = "0.0.1-SNAPSHOT"

java {
	toolchain {
		languageVersion = JavaLanguageVersion.of(25)
	}
}

repositories {
	mavenCentral()
}

extra["springModulithVersion"] = "2.2.0-M1"

dependencies {
	implementation("org.springframework.boot:spring-boot-starter-jdbc")
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	// Analiza límites de módulos por paquete y detecta ciclos o accesos internos
	implementation("org.springframework.modulith:spring-modulith-starter-core")
	// Aporta @ApplicationModuleListener para desacoplar módulos con eventos
	implementation("org.springframework.modulith:spring-modulith-events-api")
	runtimeOnly("com.h2database:h2")
	testImplementation("org.springframework.boot:spring-boot-starter-jdbc-test")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testImplementation("org.springframework.modulith:spring-modulith-starter-test")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

dependencyManagement {
	imports {
		// Alinea todas las dependencias de Spring Modulith a la misma versión
		mavenBom("org.springframework.modulith:spring-modulith-bom:${property("springModulithVersion")}")
	}
}

tasks.withType<Test> {
	useJUnitPlatform()
	testLogging {
		events("passed", "failed")
		// Muestra en consola los módulos impresos por ModulosTest
		showStandardStreams = true
		exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL
	}
}
```

</details>

**Ejemplo 2 · Dos paquetes, dos módulos**

Crea las carpetas `pedido` y `notificacion` dentro de `co/reparto/api`. Por ahora el servicio de pedidos llama directo al notificador:

`src/main/java/co/reparto/api/pedido/Pedido.java`

```java
package co.reparto.api.pedido;

public record Pedido(Long id, String cliente, String direccion) {
}
```

`src/main/java/co/reparto/api/pedido/PedidoService.java`

```java
package co.reparto.api.pedido;

import co.reparto.api.notificacion.Notificador;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.stereotype.Service;

@Service
public class PedidoService {

    private final AtomicLong secuencia = new AtomicLong();
    // Acoplamiento directo inicial hacia notificacion (se reemplazará con eventos)
    private final Notificador notificador;

    PedidoService(Notificador notificador) {
        this.notificador = notificador;
    }

    public Pedido crear(String cliente, String direccion) {
        Pedido pedido = new Pedido(secuencia.incrementAndGet(), cliente, direccion);
        // Llamada síncrona entre módulos antes de introducir ApplicationEventPublisher
        notificador.avisar(cliente, "Tu pedido " + pedido.id() + " fue creado");
        return pedido;
    }
}
```

`src/main/java/co/reparto/api/pedido/PedidoController.java`

```java
package co.reparto.api.pedido;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

// Sin modificador public: bean interno del módulo pedido no expuesto fuera
@RestController
class PedidoController {

    private final PedidoService servicio;

    PedidoController(PedidoService servicio) {
        this.servicio = servicio;
    }

    // Devuelve 201 al registrar el pedido
    @PostMapping("/pedidos")
    @ResponseStatus(HttpStatus.CREATED)
    Pedido crear(@RequestBody Pedido datos) {
        return servicio.crear(datos.cliente(), datos.direccion());
    }
}
```

`src/main/java/co/reparto/api/notificacion/Notificador.java`

```java
package co.reparto.api.notificacion;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

// Clase public en la raíz del paquete: forma la API pública de notificacion
@Component
public class Notificador {

    private static final Logger log = LoggerFactory.getLogger(Notificador.class);

    // Contrato expuesto que otros módulos pueden invocar
    public void avisar(String cliente, String mensaje) {
        log.info("Aviso para {}: {}", cliente, mensaje);
    }
}
```

Compila y funciona como siempre. Lo nuevo empieza en el tema 2: preguntarle a Spring Modulith qué módulos ve.

#### Comprueba que funciona

1. Crea las carpetas `pedido` y `notificacion` con sus cuatro archivos y, al llegar al tema 2, ejecuta `ModulosTest`. Debes ver: `# Notificacion` y `# Pedido`, uno por cada carpeta.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** falta `spring-modulith-events-api` → agrégala a mano; start.spring.io no la incluye y la necesitas en el tema 4. Gradle no resuelve las versiones de Modulith → falta el bloque `mavenBom(...spring-modulith-bom...)` que trae el archivo generado; no lo borres.

### Tema 2: Spring Modulith: módulos por paquete · Fundamentos · 15 min

#### Explicación

**Qué es:** un edificio de oficinas donde cada empresa tiene su piso y su recepción. Para **Spring Modulith**, cada paquete directamente debajo del de la aplicación (`co.reparto.api.pedido`, `co.reparto.api.notificacion`) es un **módulo de aplicación** (application module). Lo que está en el paquete del módulo es su cara pública; los subpaquetes son internos.

**Para qué sirve:** en Reparto, sin reglas, cualquier clase termina usando cualquier otra y cambiar el cálculo de tarifas rompe las notificaciones. Con módulos, ves qué módulos hay, qué beans tiene cada uno y de quién depende, y en el tema 3 una prueba lo vigila.

**Cómo se hace:** en una prueba creas `ApplicationModules.of(RepartoApiApplication.class)` y la recorres con `forEach` para imprimir cada módulo.

#### Ejemplos

```animacion
sb17-modulos
```

**Ejemplo 1 · Imprimir los módulos**

`src/test/java/co/reparto/api/ModulosTest.java`

```java
package co.reparto.api;

import org.junit.jupiter.api.Test;
import org.springframework.modulith.core.ApplicationModules;

class ModulosTest {

    // Descubre módulos por paquetes hermanos bajo el paquete raíz
    ApplicationModules modulos = ApplicationModules.of(RepartoApiApplication.class);

    @Test
    void mostrarModulos() {
        // Permite inspeccionar beans públicos (+) e internos (o) de cada módulo
        modulos.forEach(System.out::println);
    }
}
```

```salida
$ ./gradlew test --tests co.reparto.api.ModulosTest
    # Notificacion
    > Logical name: notificacion
    > Base package: co.reparto.api.notificacion
    > Excluded packages: none
    > Spring beans:
      + ….Notificador
    # Pedido
    > Logical name: pedido
    > Base package: co.reparto.api.pedido
    > Excluded packages: none
    > Spring beans:
      o ….PedidoController
      + ….PedidoService
ModulosTest > mostrarModulos() PASSED
BUILD SUCCESSFUL in 1m
```

Spring Modulith encontró dos módulos por sus paquetes, sin ninguna anotación. Debajo de cada uno están sus beans: `+` es un bean público y `o` uno que solo se usa dentro del módulo (el controlador no es `public`).

**Ejemplo 2 · Los módulos al final del capítulo**

En el tema 7 el módulo `pedido` tendrá un subpaquete, `co.reparto.api.pedido.internal`, y `notificacion` tendrá una clase más. Esta es la misma prueba ejecutada con ese código (`./gradlew test` corre todas las pruebas; aquí solo se muestra esta):

```salida
$ ./gradlew test
    # Pedido
    > Logical name: pedido
    > Base package: co.reparto.api.pedido
    > Excluded packages: none
    > Spring beans:
      o ….PedidoController
      + ….PedidoService
    # Notificacion
    > Logical name: notificacion
    > Base package: co.reparto.api.notificacion
    > Excluded packages: none
    > Spring beans:
      o ….AvisoDePedidos
      + ….Notificador
ModulosTest > mostrarModulos() PASSED
BUILD SUCCESSFUL in 10s
```

Siguen siendo dos módulos: un subpaquete no crea un módulo nuevo, sino una parte interna del módulo que lo contiene (no aparece en la lista de beans porque `CalculadoraDeTarifa` no es un bean).

#### Comprueba que funciona

1. Guarda `ModulosTest.java` en `src/test/java/co/reparto/api` y ejecuta `./gradlew test --tests co.reparto.api.ModulosTest`. Debes ver: `# Notificacion` con `Base package: co.reparto.api.notificacion` y `# Pedido` con `Base package: co.reparto.api.pedido`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Spring Modulith: módulos por paquete», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** sale un solo módulo o ninguno → `pedido` y `notificacion` no están directamente debajo de `co/reparto/api`; muévelos ahí. No se imprime nada → falta `testLogging` en `build.gradle.kts`, como en el Ejemplo 1 del tema 1.

### Tema 3: ApplicationModules.verify() · Aplicación · 15 min

#### Explicación

**Qué es:** el inspector del edificio que revisa que nadie haya abierto puertas entre pisos. **verify()** revisa el código compilado y falla si hay **ciclos** entre módulos (A usa a B y B usa a A) o si un módulo usa algo interno de otro.

**Para qué sirve:** en Reparto, un ciclo entre `pedido` y `notificacion` significa que ya no puedes cambiar ni probar uno sin el otro. Como `verify()` es una prueba, el error aparece en `./gradlew test`, antes de llegar a producción, y dice exactamente qué método causa cada dependencia.

**Cómo se hace:** agregas una prueba que llama a `modulos.verify()`, la ejecutas en verde y después provocas un ciclo para leer la falla real.

#### Ejemplos

```animacion
sb17-verify
```

**Ejemplo 1 · Las reglas se cumplen**

`src/test/java/co/reparto/api/ModulosTest.java` <!-- sb17-300 -->

```java
package co.reparto.api;

import org.junit.jupiter.api.Test;
import org.springframework.modulith.core.ApplicationModules;

class ModulosTest {

    // Construye el grafo de dependencias entre módulos a partir del bytecode
    ApplicationModules modulos = ApplicationModules.of(RepartoApiApplication.class);

    @Test
    void mostrarModulos() {
        modulos.forEach(System.out::println);
    }

    @Test
    void verificarModulos() {
        // Falla el build si hay dependencias cíclicas o acceso a paquetes internal
        modulos.verify();
    }
}
```

```salida
$ ./gradlew test --tests co.reparto.api.ModulosTest
ModulosTest > verificarModulos() PASSED
ModulosTest > mostrarModulos() PASSED
BUILD SUCCESSFUL in 19s
```

`pedido` usa a `notificacion` y nadie usa a `pedido`: no hay ciclos.

**Ejemplo 2 · Un ciclo entre pedido y notificacion**

Ahora el notificador recibe el `Pedido` completo para sacar el nombre del cliente. Parece inofensivo:

`src/main/java/co/reparto/api/notificacion/Notificador.java` <!-- sb17-337 -->

```java
package co.reparto.api.notificacion;

// Crea dependencia inversa hacia pedido: junto con PedidoService forma un ciclo
import co.reparto.api.pedido.Pedido;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

@Component
public class Notificador {

    private static final Logger log = LoggerFactory.getLogger(Notificador.class);

    // Recibir la entidad completa acopla notificacion al modelo de pedido
    public void avisar(Pedido pedido, String mensaje) {
        log.info("Aviso para {}: {}", pedido.cliente(), mensaje);
    }
}
```

`src/main/java/co/reparto/api/pedido/PedidoService.java` <!-- sb17-358 -->

```java
package co.reparto.api.pedido;

// Depende de notificacion mientras notificacion ya depende de Pedido
import co.reparto.api.notificacion.Notificador;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.stereotype.Service;

@Service
public class PedidoService {

    private final AtomicLong secuencia = new AtomicLong();
    private final Notificador notificador;

    PedidoService(Notificador notificador) {
        this.notificador = notificador;
    }

    public Pedido crear(String cliente, String direccion) {
        Pedido pedido = new Pedido(secuencia.incrementAndGet(), cliente, direccion);
        // Completa el ciclo pedido -> notificacion -> pedido que verify() rechazará
        notificador.avisar(pedido, "Tu pedido " + pedido.id() + " fue creado");
        return pedido;
    }
}
```

```salida
$ ./gradlew test --tests co.reparto.api.ModulosTest
ModulosTest > verificarModulos() FAILED
    org.springframework.modulith.core.Violations: - Cycle detected: Slice notificacion -> 
                    Slice pedido -> 
                    Slice notificacion
      1. Dependencies of Slice notificacion
        - Method <co.reparto.api.notificacion.Notificador.avisar(co.reparto.api.pedido.Pedido, java.lang.String)> has parameter of type <co.reparto.api.pedido.Pedido> in (Notificador.java:0)
        - Method <co.reparto.api.notificacion.Notificador.avisar(co.reparto.api.pedido.Pedido, java.lang.String)> calls method <co.reparto.api.pedido.Pedido.cliente()> in (Notificador.java:14)
      2. Dependencies of Slice pedido
        - Constructor <co.reparto.api.pedido.PedidoService.<init>(co.reparto.api.notificacion.Notificador)> has parameter of type <co.reparto.api.notificacion.Notificador> in (PedidoService.java:0)
        - Field <co.reparto.api.pedido.PedidoService.notificador> has type <co.reparto.api.notificacion.Notificador> in (PedidoService.java:0)
        - Method <co.reparto.api.pedido.PedidoService.crear(java.lang.String, java.lang.String)> calls method <co.reparto.api.notificacion.Notificador.avisar(co.reparto.api.pedido.Pedido, java.lang.String)> in (PedidoService.java:19)
        at app//org.springframework.modulith.core.Violations.and(Violations.java:141)
        at app//org.springframework.modulith.core.ApplicationModules.detectViolations(ApplicationModules.java:497)
> Task :test FAILED
BUILD FAILED in 21s
```

Compila y arranca, pero `verify()` encontró el ciclo `notificacion -> pedido -> notificacion` y lista cada línea que lo causa. El tema 4 lo arregla con un evento.

#### Comprueba que funciona

1. Agrega la prueba con `modulos.verify()` y ejecuta `./gradlew test --tests co.reparto.api.ModulosTest`. Debes ver: `ModulosTest > verificarModulos() PASSED`.
2. Cambia `Notificador` para recibir el `Pedido` y `PedidoService` para mandárselo, y ejecuta otra vez. Debes ver: `verificarModulos() FAILED` y `Cycle detected: Slice notificacion ->`, con `Slice pedido` en la lista.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «ApplicationModules.verify()», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `verify()` pasa con el ciclo → ejecutaste sin compilar los cambios (no guardaste `Notificador`), o el `Pedido` que usaste no es el de `co.reparto.api.pedido`. Si no compila → el `PedidoService` aún llama a `avisar` con dos textos; usa la versión del Ejemplo 2.

### Tema 4: Eventos entre módulos · Aplicación · 20 min

#### Explicación

**Qué es:** en vez de subir al piso de mensajería a pedir que avisen al cliente, `pedido` pone una nota en la cartelera: «se creó el pedido 1». Quien le interese, la lee. Un **evento** es un record que se publica con `ApplicationEventPublisher`; **@ApplicationModuleListener** marca el método de otro módulo que lo recibe después de que la transacción terminó bien.

**Para qué sirve:** `pedido` ya no conoce a `notificacion`: solo publica `PedidoCreado`. Mañana un módulo de facturación escucha el mismo evento sin tocar `pedido`, y el ciclo del tema 3 desaparece.

**Cómo se hace:** creas el record `PedidoCreado` en `pedido`, lo publicas dentro de un método `@Transactional`, lo escuchas en `notificacion` con `@ApplicationModuleListener` y pruebas el módulo solo con `@ApplicationModuleTest` y `Scenario`.

#### Ejemplos

```animacion
sb17-eventos
```

**Ejemplo 1 · Publicar y escuchar PedidoCreado**

El notificador vuelve a recibir textos, y `pedido` deja de depender de él:

`src/main/java/co/reparto/api/notificacion/Notificador.java` <!-- sb17-428 -->

```java
package co.reparto.api.notificacion;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

// Bean público de notificacion sin dependencias hacia otros módulos
@Component
public class Notificador {

    private static final Logger log = LoggerFactory.getLogger(Notificador.class);

    // Recibe solo tipos básicos para romper el ciclo con pedido
    public void avisar(String cliente, String mensaje) {
        log.info("Aviso para {}: {}", cliente, mensaje);
    }
}
```

`src/main/java/co/reparto/api/pedido/PedidoCreado.java`

```java
package co.reparto.api.pedido;

/** Evento: un pedido acaba de crearse. Lo pueden escuchar otros módulos. */
public record PedidoCreado(Long id, String cliente) {
}
```

`src/main/java/co/reparto/api/pedido/PedidoService.java` <!-- sb17-458 -->

```java
package co.reparto.api.pedido;

import java.util.concurrent.atomic.AtomicLong;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PedidoService {

    private static final Logger log = LoggerFactory.getLogger(PedidoService.class);

    private final AtomicLong secuencia = new AtomicLong();
    // Desacopla pedido de notificacion mediante eventos de aplicación
    private final ApplicationEventPublisher eventos;

    PedidoService(ApplicationEventPublisher eventos) {
        this.eventos = eventos;
    }

    // Necesario para que @ApplicationModuleListener ejecute tras confirmar el commit
    @Transactional
    public Pedido crear(String cliente, String direccion) {
        Pedido pedido = new Pedido(secuencia.incrementAndGet(), cliente, direccion);
        log.info("Pedido {} creado", pedido.id());
        // Publica el hecho sin conocer qué módulos reaccionarán después
        eventos.publishEvent(new PedidoCreado(pedido.id(), cliente));
        return pedido;
    }
}
```

`src/main/java/co/reparto/api/notificacion/AvisoDePedidos.java`

```java
package co.reparto.api.notificacion;

import co.reparto.api.pedido.PedidoCreado;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;

// Visibilidad de paquete: escuchador interno de notificacion
@Component
class AvisoDePedidos {

    private final Notificador notificador;

    AvisoDePedidos(Notificador notificador) {
        this.notificador = notificador;
    }

    // Ejecuta tras el commit en transacción propia y con soporte de reintentos
    @ApplicationModuleListener
    void alCrearPedido(PedidoCreado evento) {
        notificador.avisar(evento.cliente(), "Tu pedido " + evento.id() + " fue creado");
    }
}
```

```salida
$ ./gradlew test --tests co.reparto.api.ModulosTest
ModulosTest > verificarModulos() PASSED
ModulosTest > mostrarModulos() PASSED
BUILD SUCCESSFUL in 42s
```

Con la aplicación corriendo (`./gradlew bootRun`), en otra terminal:

```salida
$ curl -s -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20"}'
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20"}
```

```salida
$ ./gradlew bootRun
2026-12-08T23:26:06.815-05:00  INFO 31950 --- [reparto-api] [nio-8080-exec-1] co.reparto.api.pedido.PedidoService      : Pedido 1 creado
2026-12-08T23:26:06.822-05:00  INFO 31950 --- [reparto-api] [nio-8080-exec-1] c.reparto.api.notificacion.Notificador   : Aviso para Ana Gómez: Tu pedido 1 fue creado
```

El ciclo desapareció (ahora solo `notificacion` depende de `pedido`, por el evento) y el aviso llega después de crear el pedido.

**Ejemplo 2 · Probar el módulo pedido solo**

`@ApplicationModuleTest` arranca únicamente el módulo de la clase de prueba. `Scenario` ejecuta una acción y espera el evento:

`src/test/java/co/reparto/api/pedido/PedidoModuloTest.java`

```java
package co.reparto.api.pedido;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.modulith.test.ApplicationModuleTest;
import org.springframework.modulith.test.Scenario;

@ApplicationModuleTest
class PedidoModuloTest {

    @Autowired
    PedidoService servicio;

    @Test
    void crearPublicaPedidoCreado(Scenario scenario) {
        scenario.stimulate(() -> servicio.crear("Ana Gómez", "Calle 80 # 15-20"))
                .andWaitForEventOfType(PedidoCreado.class)
                .toArriveAndVerify(evento -> assertThat(evento.cliente()).isEqualTo("Ana Gómez"));
    }
}
```

```salida
$ ./gradlew test --tests co.reparto.api.pedido.PedidoModuloTest
    2026-12-08T23:26:39.203-05:00  INFO 1382 --- [reparto-api] [    Test worker] ustomizerFactory$ModuleContextCustomizer : Bootstrapping @org.springframework.modulith.test.ApplicationModuleTest for Pedido in mode STANDALONE (class co.reparto.api.RepartoApiApplication)…
    2026-12-08T23:26:39.209-05:00  INFO 1382 --- [reparto-api] [    Test worker] ustomizerFactory$ModuleContextCustomizer : > Excluded packages: none
    2026-12-08T23:26:42.491-05:00  INFO 1382 --- [reparto-api] [    Test worker] co.reparto.api.pedido.PedidoService      : Pedido 1 creado
PedidoModuloTest > crearPublicaPedidoCreado(Scenario) PASSED
BUILD SUCCESSFUL in 28s
```

`mode STANDALONE`: solo se cargó `pedido`. Por eso no aparece ningún «Aviso» en el log: el módulo `notificacion` ni siquiera existe en esta prueba, y aun así se comprobó que el evento salió con el cliente correcto.

#### Comprueba que funciona

1. Guarda `Notificador`, `PedidoCreado`, el nuevo `PedidoService` y `AvisoDePedidos`, y ejecuta `./gradlew test --tests co.reparto.api.ModulosTest`. Debes ver: `verificarModulos() PASSED`.
2. **Rompe y comprueba · 2 min:** quita `@Transactional` del método `crear` en `PedidoService.java`, reinicia `bootRun` y repite el `POST /pedidos`; el log registra `Pedido 1 creado`, pero nunca sale `Aviso para Ana Gómez` porque `@ApplicationModuleListener` espera el commit de una transacción activa para ejecutarse. Restaura `@Transactional`, reinicia y verifica que el aviso reaparece.

**Si no ves eso:** el pedido se crea pero no sale el `Aviso` → el evento se publica fuera de un método `@Transactional`; `@ApplicationModuleListener` solo escucha después del commit. La aplicación no arranca por falta de un manejador de transacciones → faltan las dependencias `jdbc` y `h2`.

### Tema 5: Imagen Docker por capas (java -Djarmode=tools) · Aplicación · 25 min

#### Explicación

**Qué es:** empacar una mudanza poniendo lo que nunca cambia (los muebles) en cajas aparte de lo que cambia cada semana (la ropa). Una **imagen Docker** guarda la aplicación con su Java en capas. El modo **jarmode tools** del jar de Spring Boot separa el jar en cuatro capas, de la que menos cambia (`dependencies`) a la que más (`application`).

**Para qué sirve:** las librerías de Reparto pesan casi todo el jar y casi nunca cambian; tu código, poco y cambia siempre. Con capas, al cambiar una línea Docker reconstruye y sube solo la capa pequeña, y reutiliza las demás.

**Cómo se hace:** listas las capas con `list-layers`, escribes un `Dockerfile` de dos etapas (una extrae las capas, otra copia cada una por separado), construyes con `docker build`, corres con `docker run` y lo pruebas con `curl`.

#### Ejemplos

```animacion
sb17-docker-capas
```

**Ejemplo 1 · Las capas del jar**

Primero construye el jar con `./gradlew bootJar`. Después:

```salida
$ java -Djarmode=tools -jar build/libs/reparto-api-0.0.1-SNAPSHOT.jar list-layers
dependencies
spring-boot-loader
snapshot-dependencies
application
```

`snapshot-dependencies` queda vacía en este proyecto (no hay librerías `-SNAPSHOT`), pero se copia igual para que el `Dockerfile` sirva en cualquier proyecto.

**Ejemplo 2 · El Dockerfile, la imagen y el contenedor**

Crea el archivo `Dockerfile` en la raíz del proyecto:

`Dockerfile`

```dockerfile
FROM eclipse-temurin:25-jre AS builder
WORKDIR /builder
COPY build/libs/reparto-api-0.0.1-SNAPSHOT.jar application.jar
RUN java -Djarmode=tools -jar application.jar extract --layers --destination extracted

FROM eclipse-temurin:25-jre
WORKDIR /application
COPY --from=builder /builder/extracted/dependencies/ ./
COPY --from=builder /builder/extracted/spring-boot-loader/ ./
COPY --from=builder /builder/extracted/snapshot-dependencies/ ./
COPY --from=builder /builder/extracted/application/ ./
ENTRYPOINT ["java", "-jar", "application.jar"]
```

```salida
$ docker build --progress=plain -t reparto-api:1 .
#4 [builder 1/4] FROM docker.io/library/eclipse-temurin:25-jre
#6 [builder 2/4] WORKDIR /builder
#7 [stage-1 2/6] WORKDIR /application
#8 [builder 3/4] COPY build/libs/reparto-api-0.0.1-SNAPSHOT.jar application.jar
#9 [builder 4/4] RUN java -Djarmode=tools -jar application.jar extract --layers --destination extracted
#10 [stage-1 3/6] COPY --from=builder /builder/extracted/dependencies/ ./
#11 [stage-1 4/6] COPY --from=builder /builder/extracted/spring-boot-loader/ ./
#12 [stage-1 5/6] COPY --from=builder /builder/extracted/snapshot-dependencies/ ./
#13 [stage-1 6/6] COPY --from=builder /builder/extracted/application/ ./
#14 naming to docker.io/library/reparto-api:1 done
```

```salida
$ docker run -d --name reparto-api -p 8080:8080 reparto-api:1
10c97774fb51
$ curl -s -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10"}'
{"id":1,"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10"}
$ docker logs reparto-api
 :: Spring Boot ::                (v4.2.0)
2026-12-09T04:27:47.905Z  INFO 1 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 9.074 seconds (process running for 12.119)
2026-12-09T04:28:44.131Z  INFO 1 --- [reparto-api] [nio-8080-exec-1] co.reparto.api.pedido.PedidoService      : Pedido 1 creado
2026-12-09T04:28:44.137Z  INFO 1 --- [reparto-api] [nio-8080-exec-1] c.reparto.api.notificacion.Notificador   : Aviso para Luis Peña: Tu pedido 1 fue creado
```

La imagen arrancó con Java 25 adentro, respondió al `curl` y el evento llegó al módulo `notificacion`, igual que con `bootRun`.

**Ejemplo 3 · Cambiar una línea reutiliza las capas**

Cambia el texto del aviso (`fue creado` por `ya está en camino`), vuelve a construir el jar con `./gradlew bootJar` y después la imagen:

`src/main/java/co/reparto/api/notificacion/AvisoDePedidos.java` <!-- sb17-656 -->

```java
package co.reparto.api.notificacion;

import co.reparto.api.pedido.PedidoCreado;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;

// Componente interno de notificacion sin exponerse fuera del módulo
@Component
class AvisoDePedidos {

    private final Notificador notificador;

    AvisoDePedidos(Notificador notificador) {
        this.notificador = notificador;
    }

    // Reacciona asíncronamente después de completarse la transacción de pedido
    @ApplicationModuleListener
    void alCrearPedido(PedidoCreado evento) {
        notificador.avisar(evento.cliente(), "Tu pedido " + evento.id() + " ya está en camino");
    }
}
```

```salida
$ docker build --progress=plain -t reparto-api:2 .
#4 [builder 1/4] FROM docker.io/library/eclipse-temurin:25-jre
#6 [builder 2/4] WORKDIR /builder
#6 CACHED
#7 [builder 3/4] COPY build/libs/reparto-api-0.0.1-SNAPSHOT.jar application.jar
#8 [builder 4/4] RUN java -Djarmode=tools -jar application.jar extract --layers --destination extracted
#9 [stage-1 2/6] WORKDIR /application
#9 CACHED
#10 [stage-1 3/6] COPY --from=builder /builder/extracted/dependencies/ ./
#10 CACHED
#11 [stage-1 4/6] COPY --from=builder /builder/extracted/spring-boot-loader/ ./
#11 CACHED
#12 [stage-1 5/6] COPY --from=builder /builder/extracted/snapshot-dependencies/ ./
#12 CACHED
#13 [stage-1 6/6] COPY --from=builder /builder/extracted/application/ ./
#14 naming to docker.io/library/reparto-api:2 done
```

Las capas `dependencies`, `spring-boot-loader` y `snapshot-dependencies` salen `CACHED`: solo se volvió a copiar `application`, la de tu código. Después de probarlo, devuelve el texto a `fue creado`.

#### Comprueba que funciona

1. Ejecuta `./gradlew bootJar` y luego `java -Djarmode=tools -jar build/libs/reparto-api-0.0.1-SNAPSHOT.jar list-layers`. Debes ver: `dependencies`, `spring-boot-loader`, `snapshot-dependencies` y `application`.
2. Guarda el `Dockerfile` en la raíz, ejecuta `docker build --progress=plain -t reparto-api:1 .` y después `docker run -d --name reparto-api -p 8080:8080 reparto-api:1`. Crea el pedido de Luis Peña. Debes ver: `{"id":1,"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10"}` y en `docker logs reparto-api` la línea `Aviso para Luis Peña: Tu pedido 1 fue creado`.
3. Cambia el texto del aviso, ejecuta `./gradlew bootJar` y construye `reparto-api:2`. Debes ver: `CACHED` en las capas `dependencies`, `spring-boot-loader` y `snapshot-dependencies`, y la capa `application` copiada otra vez.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Imagen Docker por capas (java -Djarmode=tools)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `docker build` falla en `COPY build/libs/…` → no ejecutaste `./gradlew bootJar` antes. `docker run` dice que el nombre `reparto-api` ya existe → borra el contenedor anterior con `docker rm -f reparto-api`. El puerto 8080 está ocupado → detén el `bootRun` que dejaste corriendo.

### Tema 6: Arranque más rápido con CDS · Integración · 20 min

#### Explicación

**Qué es:** el cocinero que deja picadas las verduras la noche anterior. **CDS** (Class Data Sharing) es una función de Java: en una **corrida de entrenamiento** guarda en un archivo (`.jsa`) las clases ya cargadas y analizadas, y en los arranques siguientes las lee de ahí en vez de procesarlas otra vez.

**Para qué sirve:** cuando Reparto escala y levanta contenedores nuevos en horas pico, cada segundo de arranque cuenta. Spring Boot ayuda con `-Dspring.context.exit=onRefresh`: arranca la aplicación hasta el final de la configuración y se apaga sola, justo lo que necesita la corrida de entrenamiento.

**Cómo se hace:** extraes el jar (CDS necesita el jar extraído), haces la corrida de entrenamiento con `-XX:ArchiveClassesAtExit`, arrancas con `-XX:SharedArchiveFile` y comparas el tiempo; después lo llevas al `Dockerfile`.

#### Ejemplos

```animacion
sb17-cds
```

**Ejemplo 1 · Entrenar y comparar en tu computador**

```salida
$ java -Djarmode=tools -jar build/libs/reparto-api-0.0.1-SNAPSHOT.jar extract --destination application

$ ls application; ls application/lib | wc -l
lib
reparto-api-0.0.1-SNAPSHOT.jar
49

$ java -XX:ArchiveClassesAtExit=application.jsa -Dspring.context.exit=onRefresh -jar application/reparto-api-0.0.1-SNAPSHOT.jar | tail -2
[6.253s][warning][cds] Skipping jdk/proxy2/$Proxy58: Unsupported location
[6.253s][warning][cds] Skipping com/sun/proxy/jdk/proxy1/$Proxy69: Unsupported location

$ ls -lh application.jsa
-rw-r--r-- 1 root root 35M Dec  8 23:32 application.jsa
```

Las líneas `[warning][cds] Skipping ...` son normales: algunas clases generadas en tiempo de ejecución no se pueden guardar. El archivo pesa 35 MB. Ahora arranca 5 veces de cada forma, alternando:

```salida
$ java -jar application/reparto-api-0.0.1-SNAPSHOT.jar
$ java -XX:SharedArchiveFile=application.jsa -jar application/reparto-api-0.0.1-SNAPSHOT.jar
SIN Started RepartoApiApplication in 4.636 seconds
CON Started RepartoApiApplication in 4.859 seconds
SIN Started RepartoApiApplication in 5.741 seconds
CON Started RepartoApiApplication in 3.596 seconds
SIN Started RepartoApiApplication in 3.001 seconds
CON Started RepartoApiApplication in 3.468 seconds
SIN Started RepartoApiApplication in 5.63 seconds
CON Started RepartoApiApplication in 4.772 seconds
SIN Started RepartoApiApplication in 4.566 seconds
CON Started RepartoApiApplication in 2.618 seconds
```

Sin CDS: 4,6; 5,7; 3,0; 5,6; 4,6 segundos. Con CDS: 4,9; 3,6; 3,5; 4,8; 2,6. Estas medidas se tomaron en una máquina compartida y muy cargada, por eso saltan tanto; la mediana bajó de 4,6 a 3,6 segundos.

**Ejemplo 2 · CDS dentro de la imagen**

Agrega al `Dockerfile` la corrida de entrenamiento (línea `RUN`) y cambia el `ENTRYPOINT`:

`Dockerfile` <!-- sb17-761 -->

```dockerfile
FROM eclipse-temurin:25-jre AS builder
WORKDIR /builder
COPY build/libs/reparto-api-0.0.1-SNAPSHOT.jar application.jar
RUN java -Djarmode=tools -jar application.jar extract --layers --destination extracted

FROM eclipse-temurin:25-jre
WORKDIR /application
COPY --from=builder /builder/extracted/dependencies/ ./
COPY --from=builder /builder/extracted/spring-boot-loader/ ./
COPY --from=builder /builder/extracted/snapshot-dependencies/ ./
COPY --from=builder /builder/extracted/application/ ./
RUN java -XX:ArchiveClassesAtExit=application.jsa -Dspring.context.exit=onRefresh -jar application.jar
ENTRYPOINT ["java", "-XX:SharedArchiveFile=application.jsa", "-jar", "application.jar"]
```

```salida
$ docker build --progress=plain -t reparto-api:cds .
#13 [stage-1 6/7] COPY --from=builder /builder/extracted/application/ ./
#13 CACHED
#14 [stage-1 7/7] RUN java -XX:ArchiveClassesAtExit=application.jsa -Dspring.context.exit=onRefresh -jar application.jar
#14 DONE 5.3s
#15 naming to docker.io/library/reparto-api:cds done
```

Arranca dos veces cada imagen, alternando, y mira la línea `Started` de `docker logs` (aquí el ciclo esperaba la línea en vez de usar `sleep`):

```salida
$ for t in 1 cds 1 cds; do docker run -d --name rcds-$t reparto-api:$t >/dev/null; sleep 15; echo "$t: $(docker logs rcds-$t 2>&1 | grep -o 'Started .*')"; docker rm -f rcds-$t >/dev/null; done
1: Started RepartoApiApplication in 4.267 seconds (process running for 4.913)
cds: Started RepartoApiApplication in 1.85 seconds (process running for 2.064)
1: Started RepartoApiApplication in 2.573 seconds (process running for 2.935)
cds: Started RepartoApiApplication in 1.824 seconds (process running for 2.032)
```

(`1:` es la imagen sin CDS y `cds:` la que tiene el archivo `.jsa`.) Dentro del contenedor la diferencia es clara: alrededor de 1,8 segundos con CDS contra 2,6 a 4,3 sin él.

#### Comprueba que funciona

1. Agrega la línea `RUN` y el `ENTRYPOINT` nuevos al `Dockerfile` y construye `reparto-api:cds`. Debes ver: `RUN java -XX:ArchiveClassesAtExit=application.jsa` y `naming to docker.io/library/reparto-api:cds done`. Con el ciclo `for` del ejemplo, las líneas `cds:` deben decir `Started RepartoApiApplication in` menos segundos que las `1:`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Arranque más rápido con CDS», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** no se crea `application.jsa` → ejecutaste el jar original de `build/libs` y no el extraído en `application/`. Con `-XX:SharedArchiveFile` sale una advertencia de que el archivo no coincide → volviste a construir el jar después del entrenamiento; repite la extracción y el entrenamiento.

### Tema 7: El error más común: un módulo usa una clase interna de otro · Integración · 15 min

#### Explicación

**Qué es:** entrar a la oficina de otra empresa por la puerta de servicio en vez de pasar por su recepción. Una clase en un subpaquete (`pedido.internal`) es **interna** del módulo `pedido`; si `notificacion` la usa, `verify()` falla con **depends on non-exposed type**.

**Para qué sirve reconocerlo:** Java no lo impide: la clase es `public` y compila. En Reparto pasa cuando alguien necesita la tarifa en las notificaciones y, para ir rápido, usa directamente la calculadora interna de `pedido`. El día que `pedido` cambie su cálculo, `notificacion` se rompe sin que nadie lo espere.

**Cómo se hace:** provocas el error usando `CalculadoraDeTarifa` desde `notificacion` y lo arreglas haciendo que `pedido` calcule la tarifa y la mande dentro del evento.

#### Ejemplos

```animacion
sb17-error-interna
```

**Ejemplo 1 · notificacion usa pedido.internal**

`src/main/java/co/reparto/api/pedido/internal/CalculadoraDeTarifa.java`

```java
package co.reparto.api.pedido.internal;

/** Detalle interno del módulo pedido: cómo se calcula la tarifa. */
public class CalculadoraDeTarifa {

    public int calcular(int pesoKg) {
        return 5_000 + 2_000 * pesoKg;
    }
}
```

`src/main/java/co/reparto/api/notificacion/AvisoDePedidos.java` <!-- sb17-834 -->

```java
package co.reparto.api.notificacion;

import co.reparto.api.pedido.PedidoCreado;
// Violación arquitectónica: accede a un subpaquete interno de otro módulo
import co.reparto.api.pedido.internal.CalculadoraDeTarifa;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;

@Component
class AvisoDePedidos {

    private final Notificador notificador;
    private final CalculadoraDeTarifa calculadora = new CalculadoraDeTarifa();

    AvisoDePedidos(Notificador notificador) {
        this.notificador = notificador;
    }

    // Aunque compila en Java, verify() fallará por usar un tipo no expuesto
    @ApplicationModuleListener
    void alCrearPedido(PedidoCreado evento) {
        int tarifa = calculadora.calcular(2);
        notificador.avisar(evento.cliente(), "Tu pedido " + evento.id() + " fue creado. Tarifa: $" + tarifa);
    }
}
```

```salida
$ ./gradlew test --tests co.reparto.api.ModulosTest.verificarModulos
ModulosTest > verificarModulos() FAILED
    org.springframework.modulith.core.Violations: - Module 'notificacion' depends on non-exposed type co.reparto.api.pedido.internal.CalculadoraDeTarifa within module 'pedido'!
    Method <co.reparto.api.notificacion.AvisoDePedidos.alCrearPedido(co.reparto.api.pedido.PedidoCreado)> calls method <co.reparto.api.pedido.internal.CalculadoraDeTarifa.calcular(int)> in (AvisoDePedidos.java:20)
    - Module 'notificacion' depends on non-exposed type co.reparto.api.pedido.internal.CalculadoraDeTarifa within module 'pedido'!
    Constructor <co.reparto.api.notificacion.AvisoDePedidos.<init>(co.reparto.api.notificacion.Notificador)> calls constructor <co.reparto.api.pedido.internal.CalculadoraDeTarifa.<init>()> in (AvisoDePedidos.java:12)
    - Module 'notificacion' depends on non-exposed type co.reparto.api.pedido.internal.CalculadoraDeTarifa within module 'pedido'!
    Field <co.reparto.api.notificacion.AvisoDePedidos.calculadora> has type <co.reparto.api.pedido.internal.CalculadoraDeTarifa> in (AvisoDePedidos.java:0)
> Task :test FAILED
BUILD FAILED in 17s
```

Compila sin problema, pero la prueba falla: el módulo `notificacion` depende del tipo no expuesto `CalculadoraDeTarifa` del módulo `pedido`, en el campo, el constructor y el método.

**Ejemplo 2 · El arreglo: la tarifa viaja en el evento**

`pedido` usa su propia calculadora y pone el resultado en `PedidoCreado`. El pedido ahora trae su peso:

`src/main/java/co/reparto/api/pedido/Pedido.java` <!-- sb17-881 -->

```java
package co.reparto.api.pedido;

public record Pedido(Long id, String cliente, String direccion, int pesoKg) {
}
```

`src/main/java/co/reparto/api/pedido/PedidoCreado.java` <!-- sb17-890 -->

```java
package co.reparto.api.pedido;

/** Evento: un pedido acaba de crearse. Lleva lo que otros módulos necesitan saber. */
public record PedidoCreado(Long id, String cliente, int tarifa) {
}
```

`src/main/java/co/reparto/api/pedido/PedidoService.java` <!-- sb17-900 -->

```java
package co.reparto.api.pedido;

import co.reparto.api.pedido.internal.CalculadoraDeTarifa;
import java.util.concurrent.atomic.AtomicLong;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PedidoService {

    private static final Logger log = LoggerFactory.getLogger(PedidoService.class);

    private final AtomicLong secuencia = new AtomicLong();
    // Solo el módulo pedido debe usar sus clases de internal
    private final CalculadoraDeTarifa calculadora = new CalculadoraDeTarifa();
    private final ApplicationEventPublisher eventos;

    PedidoService(ApplicationEventPublisher eventos) {
        this.eventos = eventos;
    }

    // Garantiza que el evento con la tarifa se publique al confirmar la operación
    @Transactional
    public Pedido crear(String cliente, String direccion, int pesoKg) {
        Pedido pedido = new Pedido(secuencia.incrementAndGet(), cliente, direccion, pesoKg);
        log.info("Pedido {} creado", pedido.id());
        // Expone el dato calculado en el evento público para evitar accesos internos
        eventos.publishEvent(new PedidoCreado(pedido.id(), cliente, calculadora.calcular(pesoKg)));
        return pedido;
    }
}
```

`src/main/java/co/reparto/api/pedido/PedidoController.java` <!-- sb17-936 -->

```java
package co.reparto.api.pedido;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

// Controlador interno del módulo pedido que delega en la fachada pública
@RestController
class PedidoController {

    private final PedidoService servicio;

    PedidoController(PedidoService servicio) {
        this.servicio = servicio;
    }

    // Responde 201 tras crear el pedido y disparar el evento
    @PostMapping("/pedidos")
    @ResponseStatus(HttpStatus.CREATED)
    Pedido crear(@RequestBody Pedido datos) {
        return servicio.crear(datos.cliente(), datos.direccion(), datos.pesoKg());
    }
}
```

`src/main/java/co/reparto/api/notificacion/AvisoDePedidos.java` <!-- sb17-964 -->

```java
package co.reparto.api.notificacion;

import co.reparto.api.pedido.PedidoCreado;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;

// Solo depende del evento público PedidoCreado, respetando los límites
@Component
class AvisoDePedidos {

    private final Notificador notificador;

    AvisoDePedidos(Notificador notificador) {
        this.notificador = notificador;
    }

    // Lee la tarifa ya calculada del evento sin tocar pedido.internal
    @ApplicationModuleListener
    void alCrearPedido(PedidoCreado evento) {
        notificador.avisar(evento.cliente(),
                "Tu pedido " + evento.id() + " fue creado. Tarifa: $" + evento.tarifa());
    }
}
```

En `PedidoModuloTest`, la llamada pasa a ser `servicio.crear("Ana Gómez", "Calle 80 # 15-20", 2)`.

```salida
$ ./gradlew test
ModulosTest > verificarModulos() PASSED
ModulosTest > mostrarModulos() PASSED
RepartoApiApplicationTests > contextLoads() PASSED
PedidoModuloTest > crearPublicaPedidoCreado(Scenario) PASSED
BUILD SUCCESSFUL in 10s
```

```salida
$ curl -s -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Marta Ríos","direccion":"Avenida 68 # 22-31","pesoKg":3}'
{"id":1,"cliente":"Marta Ríos","direccion":"Avenida 68 # 22-31","pesoKg":3}
```

```salida
$ ./gradlew bootRun
2026-12-08T23:37:40.804-05:00  INFO 7406 --- [reparto-api] [nio-8080-exec-1] co.reparto.api.pedido.PedidoService      : Pedido 1 creado
2026-12-08T23:37:40.809-05:00  INFO 7406 --- [reparto-api] [nio-8080-exec-1] c.reparto.api.notificacion.Notificador   : Aviso para Marta Ríos: Tu pedido 1 fue creado. Tarifa: $11000
```

Todo en verde y la tarifa llega al aviso. Regla: entre módulos, comunica con eventos o con las clases del paquete principal del módulo; lo de los subpaquetes es privado.

#### Comprueba que funciona

1. Aplica el arreglo: la tarifa viaja en `PedidoCreado`, `AvisoDePedidos` ya no usa la calculadora y `PedidoModuloTest` llama `crear` con el peso. Ejecuta `./gradlew test`. Debes ver: `verificarModulos() PASSED`, `crearPublicaPedidoCreado(Scenario) PASSED` y `BUILD SUCCESSFUL`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El error más común: un módulo usa una clase interna de otro», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** sigue el error de `non-exposed type` → quedó un `import co.reparto.api.pedido.internal…` en `AvisoDePedidos`; bórralo. No compila `PedidoModuloTest` → la llamada a `crear` aún tiene dos argumentos; agrega el peso (`2`).

### Tema 8: Imagen nativa de Spring Boot · Experto · 55 min

#### Explicación

Una app Spring en la JVM tarda segundos en arrancar. Con **imagen nativa** se compila a un ejecutable que arranca en centésimas de segundo, útil cuando las instancias se crean y destruyen todo el tiempo.

Spring hace antes un paso **AOT** (por adelantado): resuelve los beans al compilar y genera las pistas de reflexión. A cambio, compilar tarda varios minutos y hay que probar el binario, porque no todo se comporta igual.

#### Ejemplos

```animacion
sbx-nativo
```

**Preparación** (proyecto aparte; usa el Gradle Wrapper de tu `reparto-api`)

```bash
mkdir -p ~/spring-extra/nativo/src/main/java/demo && cd ~/spring-extra/nativo
cp -r ~/reparto-api/gradle ~/reparto-api/gradlew .
```

`settings.gradle.kts`

```kotlin
rootProject.name = "extra"
```

`build.gradle.kts`

```kotlin
plugins {
    java
    id("org.springframework.boot") version "4.2.0"
    id("io.spring.dependency-management") version "1.1.7"
    id("org.graalvm.buildtools.native") version "1.1.21"
}

java { toolchain { languageVersion = JavaLanguageVersion.of(25) } }
repositories { mavenCentral() }

dependencies {
    implementation("org.springframework.boot:spring-boot-starter-webmvc")
    testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.test {
    useJUnitPlatform()
    testLogging { showStandardStreams = false; events("passed", "failed") }
}
```

`src/main/java/demo/App.java`

```java
package demo;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class App {
    public static void main(String[] args) {
        SpringApplication.run(App.class, args);
    }
}
```

`src/main/java/demo/Saludo.java`

```java
package demo;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class Saludo {
    @GetMapping("/saludo")
    String saludo() {
        return "hola desde nativo";
    }
}
```

`Dockerfile`

```dockerfile
FROM ghcr.io/graalvm/native-image-community:25 AS compila
WORKDIR /app
COPY build/libs/extra.jar .
# El jar trae el código AOT que Spring generó; se desempaqueta, se quita el
# cargador de jar anidados (no sirve en un binario) y se compila
RUN mkdir src && cd src && jar -xf ../extra.jar && rm -rf org META-INF/services \
 && native-image -o /app/tienda  \
      -cp .:BOOT-INF/classes:$(find BOOT-INF/lib | tr '\n' ':') demo.App

FROM debian:trixie-slim
RUN apt-get update >/dev/null && apt-get install -y zlib1g >/dev/null
COPY --from=compila /app/tienda /tienda
ENTRYPOINT ["/tienda"]
```

```bash
./gradlew bootJar
docker build -t tienda-nativa .
docker run -d --rm --name ex-n -p 8080:8080 tienda-nativa
sleep 3
curl -s localhost:8080/saludo
echo
docker logs ex-n | grep Started
docker stop ex-n
```

```salida
hola desde nativo
... Started App in 0.074 seconds (process running for 0.082)
```

#### Comprueba que funciona

1. El registro muestra un arranque de centésimas (la cifra exacta cambia según tu equipo). La compilación tarda unos 5 minutos y Docker necesita 6 GB de memoria.
2. **Rompe y comprueba · 3 min:** quita `&& rm -rf org META-INF/services` del `Dockerfile`: `native-image` se detiene con un error sobre `NestedFileSystemProvider`, una pieza que solo sirve para leer un `.jar`.

**Si no ves eso:** si el proceso muere sin error claro, casi siempre es memoria: súbela en Docker Desktop → Settings → Resources.

## Autoevaluación del capítulo

```practica
id: sb22-modulith
pregunta: Spring Modulith ayuda a...
opciones:
- Partir la app en microservicios desde el día uno
- [x] Organizar un monolito en módulos con fronteras claras y verificables
- Eliminar la base de datos
- Reemplazar Gradle
pista: Un "monolito modular": las ventajas del monolito con orden interno.
paso: Un monolito sin fronteras se vuelve un enredo.
paso: Modulith define módulos y verifica que no se violen sus límites.
```

```practica
id: sb22-jar
pregunta: Spring Boot empaqueta la app para desplegar como...
opciones:
- Un conjunto de archivos sueltos
- [x] Un JAR ejecutable autocontenido (con el servidor embebido)
- Un WAR obligatorio en un servidor externo
- Un contenedor Docker siempre
pista: java -jar app.jar y listo.
paso: Boot embebe el servidor (Tomcat) dentro del JAR.
paso: Se despliega con java -jar, sin instalar un servidor aparte.
```
