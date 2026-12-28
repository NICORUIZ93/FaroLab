# Módulo 14: Spring WebFlux

**Objetivo:** entender `Mono` y `Flux`, escribir controladores reactivos, llamar a otro servicio con `WebClient` (con timeout y respuesta de respaldo), guardar pedidos con R2DBC y reconocer el error de bloquear dentro del flujo reactivo.

**Punto de partida:** este capítulo empieza un proyecto nuevo desde cero (tema 1), así que no necesitas los capítulos anteriores. Solo necesitas JDK 25 (capítulo 0, tema 1).

**Para practicar:** un proyecto nuevo `reparto-api` (mismo nombre y paquete `co.reparto.api`) generado como dice el tema 1; guarda el del capítulo 12 en otra carpeta. Deja la aplicación corriendo en una terminal (`./gradlew bootRun`) y ejecuta los `curl` en otra. Después de cambiar un archivo, detén la aplicación con Ctrl+C y vuelve a arrancarla.

**Vienes de:** [Módulo 13: Spring Batch](/curso/spring-boot/13).

**Sigues con:** [Módulo 15: Spring for GraphQL](/curso/spring-boot/15).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 5 min

#### Explicación

Hasta ahora `reparto-api` usa Spring Web MVC: cada petición ocupa un hilo hasta que termina, aunque ese hilo solo esté esperando a la base de datos. **Spring WebFlux** es la otra pila web de Spring: unos pocos hilos atienden muchas peticiones porque nadie se queda esperando. En este capítulo la API de pedidos se escribe en versión reactiva, con su base de datos (R2DBC) y su cliente HTTP (WebClient).

```mermaid
flowchart LR
    curl["curl"] -->|HTTP| netty["Netty<br/>(nuevo)"]
    netty --> ctrl["PedidoController<br/>Mono / Flux (nuevo)"]
    ctrl --> repo["PedidoRepository<br/>R2DBC (nuevo)"]
    repo --> db[("H2")]
    ctrl --> wc["TarifaCliente<br/>WebClient (nuevo)"]
    wc -->|HTTP| tarifas["servicio de tarifas"]
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class netty,ctrl,repo,wc nuevo
```

#### Ejemplos

```animacion
sb14-donde-estamos
```

**Ejemplo 1 · Generar el proyecto reactivo**

Las dependencias son `webflux` (la pila web reactiva), `spring-webclient` (el cliente HTTP reactivo), `data-r2dbc` (base de datos reactiva) y `h2`.

```salida
$ curl -s https://start.spring.io/starter.zip -d type=gradle-project-kotlin -d language=java -d bootVersion=4.2.0 -d groupId=co.reparto -d artifactId=reparto-api -d name=reparto-api -d packageName=co.reparto.api -d javaVersion=25 -d dependencies=webflux,spring-webclient,data-r2dbc,h2 -o reparto-api.zip && unzip -q reparto-api.zip -d reparto-api && cd reparto-api && ls
HELP.md
build.gradle.kts
gradle
gradlew
gradlew.bat
settings.gradle.kts
src
```

Así queda `build.gradle.kts` (se quitó `spring-boot-h2console`, la consola web de H2, que aquí no se usa, y se agregó `testLogging` para ver cada prueba y lo que imprime):

`build.gradle.kts`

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

dependencies {
	// Acceso SQL reactivo y no bloqueante en lugar de JDBC/JPA
	implementation("org.springframework.boot:spring-boot-starter-data-r2dbc")
	implementation("org.springframework.boot:spring-boot-starter-webclient")
	// Servidor Netty reactivo; no se mezcla con spring-boot-starter-webmvc
	implementation("org.springframework.boot:spring-boot-starter-webflux")
	runtimeOnly("com.h2database:h2")
	// Driver R2DBC para hablar con H2 sin bloquear hilos de Netty
	runtimeOnly("io.r2dbc:r2dbc-h2")
	testImplementation("org.springframework.boot:spring-boot-starter-data-r2dbc-test")
	testImplementation("org.springframework.boot:spring-boot-starter-webclient-test")
	testImplementation("org.springframework.boot:spring-boot-starter-webflux-test")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.withType<Test> {
	useJUnitPlatform()
	testLogging {
		events("passed", "failed")
		// Muestra en consola los println de las pruebas reactivas
		showStandardStreams = true
	}
}
```

**Ejemplo 2 · Arranca Netty, no Tomcat**

```salida
$ ./gradlew bootRun
 :: Spring Boot ::                (v4.2.0)
2026-12-08T23:02:41.755-05:00  INFO 4552 --- [reparto-api] [           main] o.s.boot.reactor.netty.NettyWebServer    : Netty started on port 8080 (http)
2026-12-08T23:02:41.800-05:00  INFO 4552 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 6.253 seconds (process running for 7.875)
```

En otra terminal:

```salida
$ curl -s -i localhost:8080/pedidos
HTTP/1.1 404 Not Found
Content-Type: application/json
Content-Length: 116

{"timestamp":"2026-12-09T04:02:43.558Z","path":"/pedidos","status":404,"error":"Not Found","requestId":"1aedaf7b-1"}
```

El servidor ya no es Tomcat sino **Netty**, un servidor que no bloquea hilos. Responde 404 porque aún no hay controladores; fíjate que el error trae un `requestId`, propio de WebFlux.

#### Comprueba que funciona

1. Ejecuta `./gradlew bootRun`. Debes ver: `Netty started on port 8080 (http)` (no `Tomcat started`) y `Started RepartoApiApplication`.

2. En otra terminal, ejecuta `curl -s -i localhost:8080/pedidos`. Debes ver: `HTTP/1.1 404 Not Found` y un JSON con `"requestId"`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** el log dice `Tomcat started` → estás en el proyecto del capítulo 12 o pediste `web` en vez de `webflux`; genera otra vez. Sale «Port 8080 was already in use» → el proyecto viejo sigue corriendo en otra terminal; detenlo con `Ctrl+C`.

### Tema 2: Mono y Flux · Aplicación · 20 min

#### Explicación

**Qué es:** pedir un domicilio y recibir el número de guía: el paquete llegará después, y te avisan cuando llegue. Un **Mono** es una promesa de 0 o 1 valor que llegará más tarde; un **Flux**, de 0 a muchos valores. Ambos son de **Project Reactor**, la librería reactiva de Spring, y pueden terminar con un error.

**Para qué sirve:** en Reparto, buscar un pedido devuelve un `Mono<Pedido>` y listar devuelve un `Flux<Pedido>`. Mientras los datos llegan, el hilo queda libre para atender a otro cliente. Además, nada se ejecuta hasta que alguien se **suscribe** (subscribe): describes el trabajo y el framework decide cuándo correrlo.

**Cómo se hace:** creas un `Mono.just(...)` o un `Flux.just(...)`, le encadenas **operadores** como `filter` y `map`, y te suscribes. En las pruebas, `StepVerifier` se suscribe por ti y revisa cada valor.

#### Ejemplos

```animacion
sb14-mono-flux
```

**Ejemplo 1 · Un Mono y un Flux**

Crea esta prueba en la carpeta de pruebas:

`src/test/java/co/reparto/api/MonoFluxTest.java`

```java
package co.reparto.api;

import org.junit.jupiter.api.Test;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

class MonoFluxTest {

    @Test
    void unMonoYUnFlux() {
        // Promesa de 0 o 1 resultado futuro
        Mono<String> uno = Mono.just("Ana Gómez");
        // Flujo asíncrono de 0 a N elementos
        Flux<String> varios = Flux.just("Ana Gómez", "Luis Peña", "Marta Ríos");

        // Nada se ejecuta hasta que exista una suscripción activa
        uno.subscribe(cliente -> System.out.println("Mono entregó: " + cliente));
        varios.subscribe(cliente -> System.out.println("Flux entregó: " + cliente));
    }
}
```

```salida
$ ./gradlew test --tests co.reparto.api.MonoFluxTest
    Mono entregó: Ana Gómez
    Flux entregó: Ana Gómez
    Flux entregó: Luis Peña
    Flux entregó: Marta Ríos
MonoFluxTest > unMonoYUnFlux() PASSED
BUILD SUCCESSFUL in 55s
```

El `Mono` entregó un valor; el `Flux`, tres, en orden. Cada `subscribe` recibe una función que se llama por cada valor.

**Ejemplo 2 · Operadores, y nada pasa sin suscribirse**

`filter` deja pasar solo los pesos permitidos y `map` convierte cada peso en su tarifa. `doOnNext` solo mira cada valor (sirve para imprimir).

`src/test/java/co/reparto/api/MonoFluxTest.java` <!-- sb14-171 -->

```java
package co.reparto.api;

import org.junit.jupiter.api.Test;
import reactor.core.publisher.Flux;

class MonoFluxTest {

    @Test
    void operadores() {
        Flux<Integer> tarifas = Flux.just(2, 5, 51, 1)
                // Inspección lateral sin transformar el flujo ni consumirlo
                .doOnNext(peso -> System.out.println("Llega un pedido de " + peso + " kg"))
                // Descarta pedidos fuera de rango antes de calcular tarifa
                .filter(peso -> peso <= 50)
                .map(peso -> 5_000 + 2_000 * peso);

        // El flujo es perezoso: se imprime antes de cualquier doOnNext
        System.out.println("Todavía no pasa nada: nadie se ha suscrito");
        tarifas.subscribe(tarifa -> System.out.println("Tarifa: " + tarifa));
    }
}
```

```salida
$ ./gradlew test --tests co.reparto.api.MonoFluxTest
    Todavía no pasa nada: nadie se ha suscrito
    Llega un pedido de 2 kg
    Tarifa: 9000
    Llega un pedido de 5 kg
    Tarifa: 15000
    Llega un pedido de 51 kg
    Llega un pedido de 1 kg
    Tarifa: 7000
MonoFluxTest > operadores() PASSED
BUILD SUCCESSFUL in 11s
```

La primera línea impresa es «Todavía no pasa nada»: armar el `Flux` no ejecutó nada. Al suscribirse, cada pedido pasa por toda la cadena antes de que llegue el siguiente; el de 51 kg se queda en el `filter`.

**Ejemplo 3 · Probar con StepVerifier**

En vez de imprimir, `StepVerifier` (de `reactor-test`, que ya viene con el starter de pruebas) comprueba los valores y la señal final: completado o error.

`src/test/java/co/reparto/api/MonoFluxTest.java` <!-- sb14-214 -->

```java
package co.reparto.api;

import org.junit.jupiter.api.Test;
import reactor.core.publisher.Flux;
import reactor.test.StepVerifier;

class MonoFluxTest {

    @Test
    void operadores() {
        Flux<Integer> tarifas = Flux.just(2, 5, 51, 1)
                .filter(peso -> peso <= 50)
                .map(peso -> 5_000 + 2_000 * peso);

        // Se suscribe de forma controlada para verificar señales asíncronas
        StepVerifier.create(tarifas)
                .expectNext(9_000, 15_000, 7_000)
                .verifyComplete();
    }

    @Test
    void unErrorTambienEsUnaSenal() {
        Flux<Integer> conError = Flux.just(2, 0)
                .map(peso -> 10_000 / peso);

        StepVerifier.create(conError)
                .expectNext(5_000)
                // En Reactor un error es una señal terminal que cierra el flujo
                .expectError(ArithmeticException.class)
                // Dispara la ejecución; sin verify() la prueba no comprueba nada
                .verify();
    }
}
```

```salida
$ ./gradlew test --tests co.reparto.api.MonoFluxTest
MonoFluxTest > unErrorTambienEsUnaSenal() PASSED
MonoFluxTest > operadores() PASSED
BUILD SUCCESSFUL in 9s
```

La segunda prueba muestra que un error también es una señal: después de `5000`, dividir entre 0 termina el `Flux` con `ArithmeticException`, y ya no llegan más valores.

#### Comprueba que funciona

1. Guarda `MonoFluxTest.java` en `src/test/java/co/reparto/api` y ejecuta `./gradlew test --tests co.reparto.api.MonoFluxTest`. Debes ver: `Mono entregó: Ana Gómez`, tres líneas `Flux entregó:` y `unMonoYUnFlux() PASSED`.
2. Reemplázala por la del Ejemplo 2 y ejecuta otra vez. Debes ver: primero `Todavía no pasa nada: nadie se ha suscrito`, luego `Tarifa: 9000`, `Tarifa: 15000`, `Tarifa: 7000`, y ninguna tarifa para el pedido de `51 kg`.
3. Reemplázala por la del Ejemplo 3 y ejecuta otra vez. Debes ver: `unErrorTambienEsUnaSenal() PASSED` y `operadores() PASSED`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Mono y Flux», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** no se imprime ninguna línea → falta `testLogging` en `build.gradle.kts`, como dice el Ejemplo 1 del tema 1. Gradle dice que no encontró pruebas → el archivo no está en `src/test/java/co/reparto/api` o su línea `package` no es `co.reparto.api`.

### Tema 3: Controladores reactivos · Aplicación · 20 min

#### Explicación

**Qué es:** el mismo mesero de siempre, pero que no se queda parado junto a la cocina: toma el pedido, deja el número y atiende otra mesa. Un **controlador reactivo** es un `@RestController` cuyos métodos devuelven `Mono` o `Flux`; WebFlux se suscribe y escribe la respuesta cuando los datos están listos.

**Para qué sirve:** la API de Reparto puede atender miles de conexiones abiertas con pocos hilos, por ejemplo clientes que siguen su pedido en vivo. Con `Flux` y `text/event-stream` el servidor manda cada cambio de estado en cuanto ocurre.

**Cómo se hace:** usas las mismas anotaciones de Spring MVC (`@GetMapping`, `@PathVariable`), devuelves `Mono` para un objeto y `Flux` para una lista, conviertes el `Mono` vacío en un 404 y, para transmitir, pones `produces = MediaType.TEXT_EVENT_STREAM_VALUE`.

#### Ejemplos

```animacion
sb14-controlador
```

**Ejemplo 1 · Listar y buscar pedidos**

Por ahora los pedidos viven en un `Map` en memoria; la base de datos llega en el tema 5. Borra `MonoFluxTest.java` y crea la carpeta `pedido`:

`src/main/java/co/reparto/api/pedido/Pedido.java`

```java
package co.reparto.api.pedido;

public record Pedido(Long id, String cliente, String direccion, int pesoKg) {
}
```

`src/main/java/co/reparto/api/pedido/PedidoController.java`

```java
package co.reparto.api.pedido;

import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/pedidos")
class PedidoController {

    private final Map<Long, Pedido> pedidos = Map.of(
            1L, new Pedido(1L, "Ana Gómez", "Calle 80 # 15-20", 2),
            2L, new Pedido(2L, "Luis Peña", "Carrera 7 # 72-10", 5));

    @GetMapping
    Flux<Pedido> listar() {
        return Flux.fromIterable(pedidos.values()).sort((a, b) -> a.id().compareTo(b.id()));
    }

    @GetMapping("/{id}")
    Mono<Pedido> buscar(@PathVariable Long id) {
        return Mono.justOrEmpty(pedidos.get(id));
    }
}
```

```salida
$ curl -s localhost:8080/pedidos
[{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","pesoKg":2},{"id":2,"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","pesoKg":5}]
$ curl -s localhost:8080/pedidos/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","pesoKg":2}
$ curl -s -i localhost:8080/pedidos/9
HTTP/1.1 200 OK
Content-Length: 0
```

Las dos primeras funcionan. Pero el pedido 9 no existe y la respuesta es `200 OK` con cuerpo vacío: un `Mono` vacío no es un error para WebFlux.

**Ejemplo 2 · El Mono vacío se vuelve 404**

`switchIfEmpty` cambia el `Mono` vacío por un error. Activa además las respuestas `ProblemDetail` de WebFlux (capítulo 2) en `application.properties`:

`src/main/resources/application.properties`

```properties
spring.application.name=reparto-api
spring.webflux.problemdetails.enabled=true
```

`src/main/java/co/reparto/api/pedido/PedidoController.java` <!-- sb14-339 -->

```java
package co.reparto.api.pedido;

import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/pedidos")
class PedidoController {

    private final Map<Long, Pedido> pedidos = Map.of(
            1L, new Pedido(1L, "Ana Gómez", "Calle 80 # 15-20", 2),
            2L, new Pedido(2L, "Luis Peña", "Carrera 7 # 72-10", 5));

    @GetMapping
    Flux<Pedido> listar() {
        return Flux.fromIterable(pedidos.values()).sort((a, b) -> a.id().compareTo(b.id()));
    }

    @GetMapping("/{id}")
    Mono<Pedido> buscar(@PathVariable Long id) {
        return Mono.justOrEmpty(pedidos.get(id))
                .switchIfEmpty(Mono.error(
                        new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el pedido " + id)));
    }
}
```

```salida
$ curl -s -i localhost:8080/pedidos/9
HTTP/1.1 404 Not Found
Content-Type: application/problem+json
Content-Length: 67

{"detail":"No existe el pedido 9","status":404,"title":"Not Found"}
```

Ahora el cliente recibe `404 Not Found` en formato `application/problem+json`, con el mensaje que escribiste en `detail`.

**Ejemplo 3 · Seguimiento en vivo con text/event-stream**

Un nuevo método devuelve un `Flux` que emite un estado cada segundo. `curl -N` muestra cada evento apenas llega.

`src/main/java/co/reparto/api/pedido/PedidoController.java` <!-- sb14-386 -->

```java
package co.reparto.api.pedido;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/pedidos")
class PedidoController {

    private final Map<Long, Pedido> pedidos = Map.of(
            1L, new Pedido(1L, "Ana Gómez", "Calle 80 # 15-20", 2),
            2L, new Pedido(2L, "Luis Peña", "Carrera 7 # 72-10", 5));

    @GetMapping
    Flux<Pedido> listar() {
        return Flux.fromIterable(pedidos.values()).sort((a, b) -> a.id().compareTo(b.id()));
    }

    @GetMapping("/{id}")
    Mono<Pedido> buscar(@PathVariable Long id) {
        return Mono.justOrEmpty(pedidos.get(id))
                .switchIfEmpty(Mono.error(
                        new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el pedido " + id)));
    }

    @GetMapping(value = "/{id}/seguimiento", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    Flux<String> seguimiento(@PathVariable Long id) {
        List<String> estados = List.of("CREADO", "ASIGNADO", "ENTREGADO");
        return Flux.interval(Duration.ofSeconds(1))
                .take(estados.size())
                .map(i -> "Pedido " + id + ": " + estados.get(i.intValue()));
    }
}
```

```salida
$ curl -s -N localhost:8080/pedidos/1/seguimiento
data: Pedido 1: CREADO

data: Pedido 1: ASIGNADO

data: Pedido 1: ENTREGADO
```

Los tres eventos llegaron uno por segundo por la misma conexión (cada uno empieza con `data:`, el formato **Server-Sent Events**). `Flux.interval` emite 0, 1, 2… y `take(3)` termina después del tercero.

#### Comprueba que funciona

1. Borra `MonoFluxTest.java`, guarda `Pedido` y `PedidoController`, reinicia y ejecuta `curl -s localhost:8080/pedidos/1`. Debes ver: `{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","pesoKg":2}`.
2. Agrega `switchIfEmpty` y `spring.webflux.problemdetails.enabled=true`, reinicia y repite. Debes ver: `HTTP/1.1 404 Not Found` y `{"detail":"No existe el pedido 9","status":404,"title":"Not Found"}`.
3. Agrega el seguimiento, reinicia y ejecuta `curl -s -N localhost:8080/pedidos/1/seguimiento`. Debes ver: `data: Pedido 1: CREADO`, `data: Pedido 1: ASIGNADO` y `data: Pedido 1: ENTREGADO`, uno por segundo.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Controladores reactivos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** los tres eventos llegan juntos al final → olvidaste `-N` en `curl` o el método no tiene `produces = MediaType.TEXT_EVENT_STREAM_VALUE`. Sigue el `200` vacío → no reiniciaste o falta el `switchIfEmpty` en `buscar`.

### Tema 4: WebClient · Aplicación · 25 min

#### Explicación

**Qué es:** llamar por teléfono a la transportadora para pedir un precio, sin quedarte pegado al teléfono: te devuelven la llamada. **WebClient** es el cliente HTTP reactivo de Spring: hace la petición y devuelve un `Mono` o un `Flux` con la respuesta.

**Para qué sirve:** Reparto consulta la tarifa en un servicio de otra empresa. Si ese servicio se demora, un cliente bloqueante dejaría hilos esperando; WebClient no. Además, con `timeout` cortas la espera y con `onErrorResume` respondes algo útil en vez de un error 500.

**Cómo se hace:** pides un `WebClient.Builder` por constructor, le pones la `baseUrl`, haces `get().uri(...).retrieve().bodyToMono(Tipo.class)`, y le encadenas `timeout` y `onErrorResume`. En Spring Boot 4 el builder viene en `spring-boot-starter-webclient`: sin ese starter, el arranque falla con `No qualifying bean of type 'org.springframework.web.reactive.function.client.WebClient$Builder' available` (se probó).

#### Ejemplos

```animacion
sb14-webclient
```

**Ejemplo 1 · Consultar la tarifa por HTTP**

Para practicar sin otra aplicación, el «servicio externo» de tarifas vive en la misma API, en `/tarifas`. Crea la carpeta `tarifa` con estos cuatro archivos:

`src/main/java/co/reparto/api/tarifa/Tarifa.java`

```java
package co.reparto.api.tarifa;

public record Tarifa(int pesoKg, int tarifa) {
}
```

`src/main/java/co/reparto/api/tarifa/TarifaController.java`

```java
package co.reparto.api.tarifa;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;

/** Hace de servicio externo de tarifas (en la vida real sería otra aplicación). */
@RestController
class TarifaController {

    @GetMapping("/tarifas")
    Mono<Tarifa> calcular(@RequestParam int pesoKg) {
        return Mono.just(new Tarifa(pesoKg, 5_000 + 2_000 * pesoKg));
    }
}
```

`src/main/java/co/reparto/api/tarifa/TarifaCliente.java`

```java
package co.reparto.api.tarifa;

import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

@Component
public class TarifaCliente {

    private final WebClient webClient;

    TarifaCliente(WebClient.Builder builder) {
        this.webClient = builder.baseUrl("http://localhost:8080").build();
    }

    public Mono<Tarifa> consultar(int pesoKg) {
        return webClient.get()
                .uri("/tarifas?pesoKg={peso}", pesoKg)
                .retrieve()
                .bodyToMono(Tarifa.class);
    }
}
```

`src/main/java/co/reparto/api/tarifa/CotizacionController.java`

```java
package co.reparto.api.tarifa;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;

// Expone endpoints reactivos sobre Netty
@RestController
class CotizacionController {

    // Delega el cálculo remoto al cliente WebClient no bloqueante
    private final TarifaCliente tarifas;

    CotizacionController(TarifaCliente tarifas) {
        this.tarifas = tarifas;
    }

    @GetMapping("/cotizacion")
    Mono<String> cotizar(@RequestParam int pesoKg) {
        return tarifas.consultar(pesoKg)
                // Transforma el valor emitido cuando responda HTTP sin bloquear el hilo
                .map(t -> "Un envío de " + t.pesoKg() + " kg cuesta $" + t.tarifa());
    }
}
```

```salida
$ curl -s "localhost:8080/tarifas?pesoKg=2"
{"pesoKg":2,"tarifa":9000}
$ curl -s "localhost:8080/cotizacion?pesoKg=2"
Un envío de 2 kg cuesta $9000
```

`/cotizacion` no calcula nada: le pregunta a `/tarifas` por HTTP con WebClient, recibe el JSON convertido en `Tarifa` y arma el texto con `map`.

**Ejemplo 2 · Un servicio lento y el timeout**

El servicio de tarifas tarda 3 segundos con los pedidos de más de 20 kg, y el cliente solo espera 1 segundo:

`src/main/java/co/reparto/api/tarifa/TarifaController.java` <!-- sb14-556 -->

```java
package co.reparto.api.tarifa;

import java.time.Duration;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;

/** Hace de servicio externo de tarifas (en la vida real sería otra aplicación). */
@RestController
class TarifaController {

    @GetMapping("/tarifas")
    Mono<Tarifa> calcular(@RequestParam int pesoKg) {
        Mono<Tarifa> tarifa = Mono.just(new Tarifa(pesoKg, 5_000 + 2_000 * pesoKg));
        if (pesoKg > 20) {
            return tarifa.delayElement(Duration.ofSeconds(3)); // los pedidos pesados tardan en cotizarse
        }
        return tarifa;
    }
}
```

`src/main/java/co/reparto/api/tarifa/TarifaCliente.java` <!-- sb14-582 -->

```java
package co.reparto.api.tarifa;

import java.time.Duration;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

@Component
public class TarifaCliente {

    private final WebClient webClient;

    TarifaCliente(WebClient.Builder builder) {
        this.webClient = builder.baseUrl("http://localhost:8080").build();
    }

    public Mono<Tarifa> consultar(int pesoKg) {
        return webClient.get()
                .uri("/tarifas?pesoKg={peso}", pesoKg)
                .retrieve()
                .bodyToMono(Tarifa.class)
                .timeout(Duration.ofSeconds(1));
    }
}
```

```salida
$ curl -s "localhost:8080/cotizacion?pesoKg=2"
Un envío de 2 kg cuesta $9000
$ curl -s "localhost:8080/cotizacion?pesoKg=30"
{"timestamp":"2026-12-09T04:00:46.355Z","path":"/cotizacion","status":500,"error":"Internal Server Error","requestId":"a1cadf6f-3"}
```

La segunda respuesta llegó en 1 segundo (no en 3), pero es un error 500. En el log de la aplicación se ve la causa:

```salida
$ ./gradlew bootRun
2026-12-08T23:00:46.358-05:00 ERROR 32373 --- [reparto-api] [     parallel-1] b.w.a.e.AbstractErrorWebExceptionHandler : [a1cadf6f-3]  500 Server Error for HTTP GET "/cotizacion?pesoKg=30"
java.util.concurrent.TimeoutException: Did not observe any item or terminal signal within 1000ms in 'flatMap' (and no fallback has been configured)
```

**Ejemplo 3 · Una respuesta de respaldo**

`onErrorResume` atrapa solo el `TimeoutException` y devuelve otro `Mono` con un mensaje para el cliente:

`src/main/java/co/reparto/api/tarifa/CotizacionController.java` <!-- sb14-626 -->

```java
package co.reparto.api.tarifa;

import java.util.concurrent.TimeoutException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;

@RestController
class CotizacionController {

    private final TarifaCliente tarifas;

    // Inyecta el cliente ya configurado con timeout de 1 segundo
    CotizacionController(TarifaCliente tarifas) {
        this.tarifas = tarifas;
    }

    @GetMapping("/cotizacion")
    Mono<String> cotizar(@RequestParam int pesoKg) {
        return tarifas.consultar(pesoKg)
                // Formatea el texto solo si la tarifa llegó dentro del límite
                .map(t -> "Un envío de " + t.pesoKg() + " kg cuesta $" + t.tarifa())
                // Degrada con mensaje útil ante timeout para evitar un 500
                .onErrorResume(TimeoutException.class,
                        error -> Mono.just("El servicio de tarifas no respondió a tiempo; intenta más tarde"));
    }
}
```

```salida
$ curl -s "localhost:8080/cotizacion?pesoKg=2"
Un envío de 2 kg cuesta $9000
$ curl -s "localhost:8080/cotizacion?pesoKg=30"
El servicio de tarifas no respondió a tiempo; intenta más tarde
```

Igual tarda 1 segundo, pero ahora la respuesta es un mensaje claro en vez de un 500.

#### Comprueba que funciona

1. Agrega la demora y el `timeout`, reinicia y ejecuta `curl -s "localhost:8080/cotizacion?pesoKg=30"`. Debes ver: `"status":500` en un segundo, y en el log `java.util.concurrent.TimeoutException: Did not observe any item or terminal signal within 1000ms`.
2. Agrega `onErrorResume`, reinicia y repite. Debes ver: `El servicio de tarifas no respondió a tiempo; intenta más tarde`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «WebClient», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** la aplicación no arranca porque no hay un `WebClient.Builder` → falta la dependencia `spring-webclient` en `build.gradle.kts`. El `pesoKg=30` tarda 3 segundos y responde la tarifa → el `timeout` no quedó encadenado en `TarifaCliente`; revisa el Ejemplo 2.

### Tema 5: R2DBC · Integración · 25 min

#### Explicación

**Qué es:** dejar la orden en la ventanilla de la bodega y que te avisen cuando esté lista, en vez de esperar de pie. **R2DBC** (Reactive Relational Database Connectivity) es la forma reactiva de hablar con una base de datos SQL. **Spring Data R2DBC** te da repositorios que devuelven `Mono` y `Flux`.

**Para qué sirve:** JDBC y JPA bloquean el hilo mientras la base responde; en WebFlux eso anula la ventaja de no bloquear. Con R2DBC, los pedidos de Reparto se leen y se guardan sin detener ningún hilo de Netty.

**Cómo se hace:** marcas el `id` del record con `@Id`, creas la tabla en `schema.sql` (y datos en `data.sql`), escribes una interfaz que extiende `ReactiveCrudRepository<Pedido, Long>` y la usas en el controlador en lugar del `Map`.

#### Ejemplos

```animacion
sb14-r2dbc
```

**Ejemplo 1 · Leer de la base con ReactiveCrudRepository**

Spring Boot ejecuta `schema.sql` y `data.sql` al arrancar, también con R2DBC, porque H2 es una base embebida.

`src/main/resources/schema.sql`

```sql
/* R2DBC no genera tablas desde entidades como JPA; schema.sql define el DDL */
create table if not exists pedido (
    id bigint auto_increment primary key,
    cliente varchar(100) not null,
    direccion varchar(200) not null,
    /* Snake_case coincide con el mapeo por defecto del campo pesoKg en Java */
    peso_kg int not null
);
```

`src/main/resources/data.sql`

```sql
insert into pedido (cliente, direccion, peso_kg) values ('Ana Gómez', 'Calle 80 # 15-20', 2);
insert into pedido (cliente, direccion, peso_kg) values ('Luis Peña', 'Carrera 7 # 72-10', 5);
```

`src/main/java/co/reparto/api/pedido/Pedido.java` <!-- sb14-702 -->

```java
package co.reparto.api.pedido;

// Anotación de Spring Data (no jakarta.persistence) para R2DBC
import org.springframework.data.annotation.Id;

// Record inmutable: id null indica inserción nueva en save()
public record Pedido(@Id Long id, String cliente, String direccion, int pesoKg) {
}
```

`src/main/java/co/reparto/api/pedido/PedidoRepository.java`

```java
package co.reparto.api.pedido;

// Repositorio reactivo cuyos métodos devuelven Mono y Flux sin bloquear
import org.springframework.data.repository.reactive.ReactiveCrudRepository;

// Visibilidad de paquete para restringir el acceso al módulo pedido
interface PedidoRepository extends ReactiveCrudRepository<Pedido, Long> {
}
```

`src/main/java/co/reparto/api/pedido/PedidoController.java` <!-- sb14-724 -->

<details>
<summary>Red de seguridad: ver código completo (48 líneas)</summary>

```java
package co.reparto.api.pedido;

import java.time.Duration;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

// Controlador reactivo servido por Netty
@RestController
@RequestMapping("/pedidos")
class PedidoController {

    private final PedidoRepository repositorio;

    PedidoController(PedidoRepository repositorio) {
        this.repositorio = repositorio;
    }

    // Devuelve flujo reactivo para no retener hilos mientras lee la BD
    @GetMapping
    Flux<Pedido> listar() {
        return repositorio.findAll();
    }

    @GetMapping("/{id}")
    Mono<Pedido> buscar(@PathVariable Long id) {
        return repositorio.findById(id)
                // Un Mono vacío responde 200 sin cuerpo si no se traduce a 404
                .switchIfEmpty(Mono.error(
                        new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el pedido " + id)));
    }

    // Emite cada evento al cliente en vivo mediante Server-Sent Events
    @GetMapping(value = "/{id}/seguimiento", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    Flux<String> seguimiento(@PathVariable Long id) {
        List<String> estados = List.of("CREADO", "ASIGNADO", "ENTREGADO");
        return Flux.interval(Duration.ofSeconds(1))
                .take(estados.size())
                .map(i -> "Pedido " + id + ": " + estados.get(i.intValue()));
    }
}
```

</details>

```salida
$ curl -s localhost:8080/pedidos
[{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","pesoKg":2},{"id":2,"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","pesoKg":5}]
$ curl -s localhost:8080/pedidos/2
{"id":2,"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","pesoKg":5}
```

Las respuestas son iguales a las del tema 3, pero ahora vienen de la tabla `pedido`. `findAll()` devuelve un `Flux` y `findById` un `Mono`: el controlador no cambió de forma.

**Ejemplo 2 · Guardar un pedido nuevo**

Agrega un `@PostMapping` que recibe el JSON y lo guarda con `save`:

`src/main/java/co/reparto/api/pedido/PedidoController.java` <!-- sb14-783 -->

<details>
<summary>Red de seguridad: ver código completo (57 líneas)</summary>

```java
package co.reparto.api.pedido;

import java.time.Duration;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/pedidos")
class PedidoController {

    private final PedidoRepository repositorio;

    PedidoController(PedidoRepository repositorio) {
        this.repositorio = repositorio;
    }

    @GetMapping
    Flux<Pedido> listar() {
        return repositorio.findAll();
    }

    // Devuelve 201 al persistir el nuevo recurso
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    Mono<Pedido> crear(@RequestBody Pedido nuevo) {
        // Si id es null, R2DBC ejecuta INSERT y retorna el record con id generado
        return repositorio.save(nuevo);
    }

    @GetMapping("/{id}")
    Mono<Pedido> buscar(@PathVariable Long id) {
        return repositorio.findById(id)
                // Traduce ausencia de fila a 404 en lugar de 200 vacío
                .switchIfEmpty(Mono.error(
                        new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el pedido " + id)));
    }

    // Mantiene abierto el stream SSE sin bloquear hilos del servidor
    @GetMapping(value = "/{id}/seguimiento", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    Flux<String> seguimiento(@PathVariable Long id) {
        List<String> estados = List.of("CREADO", "ASIGNADO", "ENTREGADO");
        return Flux.interval(Duration.ofSeconds(1))
                .take(estados.size())
                .map(i -> "Pedido " + id + ": " + estados.get(i.intValue()));
    }
}
```

</details>

```salida
$ curl -s -i -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Marta Ríos","direccion":"Avenida 68 # 22-31","pesoKg":3}'
HTTP/1.1 201 Created
Content-Type: application/json
Content-Length: 76

{"id":3,"cliente":"Marta Ríos","direccion":"Avenida 68 # 22-31","pesoKg":3}
$ curl -s localhost:8080/pedidos
[{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","pesoKg":2},{"id":2,"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","pesoKg":5},{"id":3,"cliente":"Marta Ríos","direccion":"Avenida 68 # 22-31","pesoKg":3}]
```

El JSON no trae `id`, así que `save` hace un `insert` y la base le pone el 3 (`auto_increment`). El `Mono<Pedido>` que devuelve ya trae ese id.

#### Comprueba que funciona

1. Agrega el `@PostMapping`, reinicia y manda el pedido de Marta Ríos. Debes ver: `HTTP/1.1 201 Created` y `{"id":3,"cliente":"Marta Ríos","direccion":"Avenida 68 # 22-31","pesoKg":3}`.
2. **Rompe y comprueba · 2 min:** envía el `POST /pedidos` añadiendo `"id":99` al cuerpo JSON. Responde `201` y te devuelve el pedido 99, pero `GET /pedidos/99` da `404`: como `id` no es nulo, R2DBC hizo un `UPDATE` sobre una fila que no existe y no guardó nada, sin avisar. Por eso un cliente nunca debe elegir el `id`. Quita el campo, repite y comprueba con `GET` que ahora sí queda guardado.

**Si no ves eso:** `pesoKg` sale en `0` → la columna se llama distinto; en `schema.sql` debe ser `peso_kg`. El `POST` falla al guardar → el JSON trae un `id`, y `save` intenta actualizar en vez de insertar; quítalo del JSON.

### Tema 6: El error más común: bloquear dentro del flujo reactivo · Integración · 15 min

#### Explicación

**Qué es:** el mesero que se sienta a esperar en la cocina mientras las demás mesas no tienen quién las atienda. Llamar a **block()** convierte un `Mono` en su valor esperando de pie. Dentro de un hilo de Netty, Reactor lo prohíbe y lanza **IllegalStateException**.

**Para qué sirve reconocerlo:** es el error de quien viene de Spring MVC: «necesito la tarifa para seguir, así que la espero». En Reparto aparece al combinar el pedido de la base con la tarifa del servicio externo.

**Cómo se hace:** provocas el error con `block()` dentro de un `map`, lees el mensaje del log y lo arreglas con **flatMap**: en vez de esperar el valor, encadenas el siguiente `Mono` y Reactor los une.

#### Ejemplos

```animacion
sb14-error-block
```

**Ejemplo 1 · block() dentro del map**

El controlador recibe también el `TarifaCliente` y un método nuevo, `/pedidos/{id}/tarifa`, espera la tarifa con `block()`:

`src/main/java/co/reparto/api/pedido/PedidoController.java` <!-- sb14-869 -->

<details>
<summary>Red de seguridad: ver código completo (66 líneas)</summary>

```java
package co.reparto.api.pedido;

import co.reparto.api.tarifa.Tarifa;
import co.reparto.api.tarifa.TarifaCliente;
import java.time.Duration;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/pedidos")
class PedidoController {

    private final PedidoRepository repositorio;
    private final TarifaCliente tarifas;

    PedidoController(PedidoRepository repositorio, TarifaCliente tarifas) {
        this.repositorio = repositorio;
        this.tarifas = tarifas;
    }

    @GetMapping
    Flux<Pedido> listar() {
        return repositorio.findAll();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    Mono<Pedido> crear(@RequestBody Pedido nuevo) {
        return repositorio.save(nuevo);
    }

    @GetMapping("/{id}")
    Mono<Pedido> buscar(@PathVariable Long id) {
        return repositorio.findById(id)
                .switchIfEmpty(Mono.error(
                        new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el pedido " + id)));
    }

    @GetMapping("/{id}/tarifa")
    Mono<String> tarifa(@PathVariable Long id) {
        return repositorio.findById(id)
                .map(pedido -> {
                    Tarifa tarifa = tarifas.consultar(pedido.pesoKg()).block(); // ¡bloquea el hilo!
                    return pedido.cliente() + " paga $" + tarifa.tarifa();
                });
    }

    @GetMapping(value = "/{id}/seguimiento", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    Flux<String> seguimiento(@PathVariable Long id) {
        List<String> estados = List.of("CREADO", "ASIGNADO", "ENTREGADO");
        return Flux.interval(Duration.ofSeconds(1))
                .take(estados.size())
                .map(i -> "Pedido " + id + ": " + estados.get(i.intValue()));
    }
}
```

</details>

Compila y arranca sin problema. El error aparece en la petición:

```salida
$ curl -s localhost:8080/pedidos/1/tarifa
{"timestamp":"2026-12-09T04:02:01.938Z","path":"/pedidos/1/tarifa","status":500,"error":"Internal Server Error","requestId":"c2d6da65-1"}
```

```salida
$ ./gradlew bootRun
2026-12-08T23:02:01.941-05:00 ERROR 1794 --- [reparto-api] [or-http-epoll-2] b.w.a.e.AbstractErrorWebExceptionHandler : [c2d6da65-1]  500 Server Error for HTTP GET "/pedidos/1/tarifa"
java.lang.IllegalStateException: block()/blockFirst()/blockLast() are blocking, which is not supported in thread reactor-http-epoll-2
```

El mensaje dice: `block()` es bloqueante y no está permitido en el hilo `reactor-http-epoll-2`, uno de los pocos hilos de Netty.

**Ejemplo 2 · El arreglo: flatMap**

`flatMap` recibe el pedido y devuelve el `Mono` de la tarifa; Reactor se suscribe a él y sigue cuando llega.

`src/main/java/co/reparto/api/pedido/PedidoController.java` <!-- sb14-957 -->

<details>
<summary>Red de seguridad: ver código completo (67 líneas)</summary>

```java
package co.reparto.api.pedido;

import co.reparto.api.tarifa.TarifaCliente;
import java.time.Duration;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/pedidos")
class PedidoController {

    private final PedidoRepository repositorio;
    private final TarifaCliente tarifas;

    PedidoController(PedidoRepository repositorio, TarifaCliente tarifas) {
        this.repositorio = repositorio;
        this.tarifas = tarifas;
    }

    @GetMapping
    Flux<Pedido> listar() {
        return repositorio.findAll();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    Mono<Pedido> crear(@RequestBody Pedido nuevo) {
        return repositorio.save(nuevo);
    }

    @GetMapping("/{id}")
    Mono<Pedido> buscar(@PathVariable Long id) {
        return repositorio.findById(id)
                // Convierte Mono vacío en error 404 explícito
                .switchIfEmpty(Mono.error(
                        new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el pedido " + id)));
    }

    // Combina consulta reactiva en BD con llamada HTTP no bloqueante
    @GetMapping("/{id}/tarifa")
    Mono<String> tarifa(@PathVariable Long id) {
        return repositorio.findById(id)
                // flatMap aplana el Mono externo sin bloquear con block() en Netty
                .flatMap(pedido -> tarifas.consultar(pedido.pesoKg())
                        .map(tarifa -> pedido.cliente() + " paga $" + tarifa.tarifa()));
    }

    // Empuja eventos periódicos sin ocupar un hilo por cliente
    @GetMapping(value = "/{id}/seguimiento", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    Flux<String> seguimiento(@PathVariable Long id) {
        List<String> estados = List.of("CREADO", "ASIGNADO", "ENTREGADO");
        return Flux.interval(Duration.ofSeconds(1))
                .take(estados.size())
                .map(i -> "Pedido " + id + ": " + estados.get(i.intValue()));
    }
}
```

</details>

```salida
$ curl -s localhost:8080/pedidos/1/tarifa
Ana Gómez paga $9000
$ curl -s localhost:8080/pedidos/2/tarifa
Luis Peña paga $15000
```

Regla para recordar: si la función devuelve un valor normal, usa `map`; si devuelve un `Mono` o un `Flux`, usa `flatMap`. Nunca `block()` dentro de un controlador reactivo.

#### Comprueba que funciona

1. Agrega `/pedidos/{id}/tarifa` con `block()`, reinicia y ejecuta `curl -s localhost:8080/pedidos/1/tarifa`. Debes ver: `"status":500` y en el log `block()/blockFirst()/blockLast() are blocking, which is not supported in thread reactor-http-`.
2. Cámbialo por la versión con `flatMap`, reinicia y repite. Debes ver: `Ana Gómez paga $9000`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El error más común: bloquear dentro del flujo reactivo», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** no compila con `flatMap` → la función que le pasas devuelve un número y no un `Mono`; usa el `Mono` de `TarifaCliente` como en el ejemplo. Sigue el `500` → no reiniciaste o quedó un `block()` en otro lugar del método.

## Autoevaluación del capítulo

```practica
id: sb14-reactivo
pregunta: Spring WebFlux es un modelo...
opciones:
- Bloqueante, un hilo por petición
- [x] Reactivo y no bloqueante, que escala muchas peticiones con pocos hilos
- Solo para pruebas
- Sin HTTP
pista: No bloquea el hilo esperando E/S.
paso: El MVC clásico usa un hilo por petición, que se bloquea esperando.
paso: WebFlux es no bloqueante: pocos hilos atienden muchas peticiones.
```

```practica
id: sb14-monoflux
pregunta: En WebFlux, un valor único asíncrono es Mono<T>; ¿qué representa Flux<T>?
opciones:
- Un error
- [x] Un flujo de 0 a N elementos asíncronos
- Una sola petición
- Una entidad JPA
pista: Mono = 0..1; Flux = 0..N.
paso: Mono<T> emite como mucho un elemento.
paso: Flux<T> emite una secuencia de 0 a muchos elementos.
```
