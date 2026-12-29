# Módulo 2: Comunicación síncrona

**Objetivo:** hacer que `pedidos-service` le pregunte a `conductores-service` por HTTP: primero con `RestClient`, después con una HTTP Interface (`@HttpExchange`), con límites de tiempo, devolviendo los errores como `ProblemDetail` y sin caerse cuando el otro servicio está apagado.

**Para practicar:** el proyecto `reparto-ms` del capítulo 1, con `docker compose up -d` hecho. Necesitas tres terminales en la raíz de `reparto-ms`: una por servicio y otra para los `curl`.

**Vienes de:** [Módulo 1: Una base de datos por servicio](/curso/spring-microservices/1).

**Sigues con:** [Módulo 3: Comunicación asíncrona con eventos](/curso/spring-microservices/3).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 10 min

#### Explicación

En el capítulo 1 cada servicio quedó con su base de datos, y un pedido guarda solo el `conductorId`. Pero nadie revisa que ese conductor exista: el pedido 2 quedó asignado al conductor 99. El único que sabe qué conductores hay es `conductores-service`, así que `pedidos-service` tiene que preguntarle. Cuando un servicio llama a otro y espera la respuesta, la comunicación es **síncrona**.

```mermaid
flowchart LR
    cli["curl"] -->|"PUT /pedidos/1/conductor/1"| ped["pedidos-service :8081"]
    ped -->|"GET /conductores/1<br/>(nuevo)"| con["conductores-service :8082"]
    ped --> dbp[("postgres-pedidos")]
    con --> dbc[("postgres-conductores")]
    linkStyle 1 stroke:#e8590c,stroke-width:3px
```

#### Ejemplos

```animacion
ms02-donde-estamos
```

**Ejemplo 1 · El conductor 99 entra sin que nadie lo revise**

Con el código del capítulo 1 y los dos servicios arriba:

```salida
$ curl -s -X PUT localhost:8081/pedidos/1/conductor/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1}

$ curl -s -X POST localhost:8081/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000}'
{"id":2,"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000,"estado":"CREADO","conductorId":null}

$ curl -s -X PUT localhost:8081/pedidos/2/conductor/99
{"id":2,"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000,"estado":"ASIGNADO","conductorId":99}
```

`"conductorId":99` quedó guardado aunque ese conductor no existe. Al final de este capítulo, esa misma llamada responderá un error claro.

#### Comprueba que funciona

1. Arranca los dos servicios del capítulo 1 y ejecuta `curl -s -X PUT localhost:8081/pedidos/1/conductor/1`. Debes ver: `"estado":"ASIGNADO","conductorId":1`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el arranque dice `Connection to localhost:5433 refused`, faltó `docker compose up -d`. Si el `PUT` responde 404, ese pedido no existe en tu base: créalo con el `POST` del ejemplo.

### Tema 2: RestClient entre servicios · Aplicación · 25 min

#### Explicación

**Qué es:** **`RestClient`** es el cliente HTTP de Spring: con él tu código hace lo mismo que `curl`, pero desde Java. Es como llamar por teléfono a otra oficina, esperar en la línea y anotar lo que te dicen.

**Para qué sirve:** antes de asignar un pedido, `pedidos-service` llama a `GET /conductores/{id}`. Si el conductor existe, recibe su nombre; si no, recibe un 404 y no asigna nada. Así el dato se le pide a su dueño, sin tocar su base.

**Cómo se hace:** en `conductores-service` agregas `GET /conductores/{id}`. En `pedidos-service` agregas `spring-boot-starter-restclient`, un record `Conductor` con solo lo que pedidos necesita (id y nombre) y una clase `ConductoresClient` que construye un `RestClient` con la dirección del otro servicio.

#### Ejemplos

```animacion
ms02-restclient
```

**Ejemplo 1 · conductores-service responde por id**

En los `application.yml` de los dos servicios se agrega `spring.mvc.problemdetails.enabled: true` (los errores saldrán como `ProblemDetail`; se usa en el tema 5):

`conductores-service/src/main/resources/application.yml`

```yaml
spring:
  application:
    name: conductores-service
  datasource:
    url: jdbc:postgresql://localhost:5434/conductores
    username: conductores
    password: conductores
  jpa:
    hibernate:
      ddl-auto: validate
    open-in-view: false
  mvc:
    problemdetails:
      enabled: true

server:
  port: 8082

management:
  endpoint:
    health:
      show-details: always
```

`ConductorService` y `ConductorController` suman `buscar`:

`conductores-service/src/main/java/co/reparto/conductores/conductor/ConductorService.java`

```java
package co.reparto.conductores.conductor;

import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class ConductorService {

    private final ConductorRepository repositorio;

    public ConductorService(ConductorRepository repositorio) {
        this.repositorio = repositorio;
    }

    @Transactional
    public ConductorRespuesta crear(CrearConductorRequest datos) {
        Conductor conductor = repositorio.save(new Conductor(datos.nombre(), datos.placa()));
        return ConductorRespuesta.desde(conductor);
    }

    public ConductorRespuesta buscar(long id) {
        // Traduce ausencia a 404 para que otros microservicios reciban ProblemDetail estándar
        return repositorio.findById(id)
                .map(ConductorRespuesta::desde)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el conductor " + id));
    }

    public List<ConductorRespuesta> listar() {
        return repositorio.findAll(Sort.by("id")).stream()
                .map(ConductorRespuesta::desde)
                .toList();
    }
}
```

`conductores-service/src/main/java/co/reparto/conductores/conductor/ConductorController.java`

```java
package co.reparto.conductores.conductor;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/conductores")
public class ConductorController {

    private final ConductorService servicio;

    public ConductorController(ConductorService servicio) {
        this.servicio = servicio;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ConductorRespuesta crear(@Valid @RequestBody CrearConductorRequest datos) {
        return servicio.crear(datos);
    }

    @GetMapping
    public List<ConductorRespuesta> listar() {
        return servicio.listar();
    }

    @GetMapping("/{id}")
    // Expone consulta puntual consumida vía HTTP por pedidos-service al asignar
    public ConductorRespuesta buscar(@PathVariable long id) {
        return servicio.buscar(id);
    }
}
```

**Ejemplo 2 · pedidos-service llama con RestClient**

`pedidos-service/build.gradle.kts`

```kotlin
plugins {
	java
	id("org.springframework.boot")
	id("io.spring.dependency-management")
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
	implementation("org.springframework.boot:spring-boot-starter-actuator")
	implementation("org.springframework.boot:spring-boot-starter-data-jpa")
	implementation("org.springframework.boot:spring-boot-starter-flyway")
	// Cliente HTTP síncrono moderno de Spring para consultar otros microservicios
	implementation("org.springframework.boot:spring-boot-starter-restclient")
	implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	implementation("org.flywaydb:flyway-database-postgresql")
	runtimeOnly("org.postgresql:postgresql")
	testImplementation("org.springframework.boot:spring-boot-starter-actuator-test")
	testImplementation("org.springframework.boot:spring-boot-starter-validation-test")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.withType<Test> {
	useJUnitPlatform()
}
```

`pedidos-service/src/main/resources/application.yml`

```yaml
spring:
  application:
    name: pedidos-service
  datasource:
    url: jdbc:postgresql://localhost:5433/pedidos
    username: pedidos
    password: pedidos
  jpa:
    hibernate:
      ddl-auto: validate
    open-in-view: false
  mvc:
    problemdetails:
      enabled: true

server:
  port: 8081

reparto:
  conductores-url: http://localhost:8082

management:
  endpoint:
    health:
      show-details: always
```

`pedidos-service/src/main/java/co/reparto/pedidos/conductor/Conductor.java`

```java
package co.reparto.pedidos.conductor;

public record Conductor(long id, String nombre) {
}
```

`pedidos-service/src/main/java/co/reparto/pedidos/conductor/ConductoresClient.java`

```java
package co.reparto.pedidos.conductor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class ConductoresClient {

    private final RestClient http;

    public ConductoresClient(RestClient.Builder builder, @Value("${reparto.conductores-url}") String url) {
        // Inyecta el Builder autoconfigurado para heredar observabilidad y timeouts de Spring
        this.http = builder.baseUrl(url).build();
    }

    public Conductor buscar(long id) {
        // URI parametrizada previene concatenaciones inseguras y habilita métricas por ruta
        return http.get()
                .uri("/conductores/{id}", id)
                .retrieve()
                .body(Conductor.class);
    }
}
```

**Nombres que aparecen aquí por primera vez:**

- `@Component`: Spring crea un objeto de la clase y lo entrega a quien lo pida.

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidoService.java`

<details>
<summary>Red de seguridad: ver código completo (58 líneas)</summary>

```java
package co.reparto.pedidos.pedido;

import co.reparto.pedidos.conductor.Conductor;
import co.reparto.pedidos.conductor.ConductoresClient;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class PedidoService {

    private static final Logger log = LoggerFactory.getLogger(PedidoService.class);

    private final PedidoRepository repositorio;
    private final ConductoresClient conductores;

    public PedidoService(PedidoRepository repositorio, ConductoresClient conductores) {
        this.repositorio = repositorio;
        this.conductores = conductores;
    }

    @Transactional
    public PedidoRespuesta crear(CrearPedidoRequest datos) {
        Pedido pedido = repositorio.save(new Pedido(datos.cliente(), datos.direccion(), datos.valor()));
        return PedidoRespuesta.desde(pedido);
    }

    @Transactional
    public PedidoRespuesta asignar(long id, long conductorId) {
        Pedido pedido = buscarEntidad(id);
        // Valida existencia del conductor vía HTTP; si no existe o falla, aborta la transacción
        Conductor conductor = conductores.buscar(conductorId);
        pedido.asignar(conductor.id());
        log.info("Pedido {} asignado a {}", id, conductor.nombre());
        return PedidoRespuesta.desde(pedido);
    }

    public List<PedidoRespuesta> listar() {
        return repositorio.findAll(Sort.by("id")).stream()
                .map(PedidoRespuesta::desde)
                .toList();
    }

    public PedidoRespuesta buscar(long id) {
        return PedidoRespuesta.desde(buscarEntidad(id));
    }

    private Pedido buscarEntidad(long id) {
        return repositorio.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el pedido " + id));
    }
}
```

</details>

Reinicia los dos servicios y prueba:

```salida
$ curl -s localhost:8082/conductores/1
{"id":1,"nombre":"Carlos Ruiz","placa":"ABC123"}

$ curl -s -X PUT localhost:8081/pedidos/2/conductor/1
{"id":2,"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000,"estado":"ASIGNADO","conductorId":1}

$ curl -s localhost:8082/conductores/99
{"detail":"No existe el conductor 99","status":404,"title":"Not Found"}

$ curl -s -X PUT localhost:8081/pedidos/2/conductor/99
{"timestamp":"2026-12-09T06:30:42.598Z","status":500,"error":"Internal Server Error","path":"/pedidos/2/conductor/99"}

$ ./gradlew :pedidos-service:bootRun
2026-12-09T01:30:42.295-05:00  INFO 21417 --- [pedidos-service] [nio-8081-exec-1] c.reparto.pedidos.pedido.PedidoService   : Pedido 2 asignado a Carlos Ruiz
2026-12-09T01:30:42.575-05:00 ERROR 21417 --- [pedidos-service] [nio-8081-exec-2] o.a.c.c.C.[.[.[/].[dispatcherServlet]    : Servlet.service() for servlet [dispatcherServlet] in context with path [] threw exception [Request processing failed: org.springframework.web.client.HttpClientErrorException$NotFound: 404 Not Found: "{"detail":"No existe el conductor 99","status":404,"title":"Not Found"}"] with root cause
org.springframework.web.client.HttpClientErrorException$NotFound: 404 Not Found: "{"detail":"No existe el conductor 99","status":404,"title":"Not Found"}"
```

Con el conductor 1, el log muestra su nombre: llegó por HTTP. Con el 99, `conductores-service` responde 404 y `pedidos-service`, que todavía no sabe qué hacer con ese error, responde 500 (se arregla en el tema 5). El pedido ya no queda asignado a un conductor inventado.

#### Comprueba que funciona

1. Ejecuta `curl -s localhost:8082/conductores/1`. Debes ver: `{"id":1,"nombre":"Carlos Ruiz","placa":"ABC123"}`.
2. Ejecuta `curl -s -X PUT localhost:8081/pedidos/2/conductor/1` y mira la terminal de `pedidos-service`. Debes ver: `Pedido 2 asignado a Carlos Ruiz`.
3. Ejecuta `curl -s localhost:8082/conductores/99`. Debes ver: `{"detail":"No existe el conductor 99","status":404,"title":"Not Found"}`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «RestClient entre servicios», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `pedidos-service` no arranca y dice `Could not resolve placeholder 'reparto.conductores-url'`, falta esa línea en su `application.yml`. Si el paso 1 responde `[]` o 404, tu base de conductores está vacía: crea a Carlos Ruiz con el `POST` del capítulo 0.

### Tema 3: HTTP Interface (@HttpExchange) · Aplicación · 20 min

#### Explicación

**Qué es:** una **HTTP Interface** es una interfaz de Java donde cada método describe una llamada HTTP con anotaciones (`@GetExchange`, `@PostExchange`). Tú escribes solo el contrato, como un formulario en blanco, y Spring fabrica la clase que hace la llamada.

**Para qué sirve:** `ConductoresClient` queda en seis líneas y se lee igual que el controlador del otro lado. Si mañana `pedidos-service` necesita otra ruta de conductores, agregas un método, sin repetir `http.get().uri(...).retrieve()`.

**Cómo se hace:** conviertes `ConductoresClient` en una interfaz con `@HttpExchange("/conductores")`, la registras con `@ImportHttpServices(group = "conductores", …)` en una clase de configuración y pones la dirección en `spring.http.serviceclient.conductores.base-url`. `PedidoService` no cambia.

#### Ejemplos

```animacion
ms02-http-interface
```

**Ejemplo 1 · El cliente como interfaz**

`pedidos-service/src/main/java/co/reparto/pedidos/conductor/ConductoresClient.java` <!-- c2-interface-2 -->

```java
package co.reparto.pedidos.conductor;

import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.service.annotation.GetExchange;
import org.springframework.web.service.annotation.HttpExchange;

// Cliente HTTP declarativo: Spring genera el proxy sobre RestClient usando application.yml
@HttpExchange("/conductores")
public interface ConductoresClient {

    @GetExchange("/{id}")
    Conductor buscar(@PathVariable long id);
}
```

`pedidos-service/src/main/java/co/reparto/pedidos/conductor/ClientesHttpConfig.java`

```java
package co.reparto.pedidos.conductor;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.service.registry.ImportHttpServices;

@Configuration
// Registra el proxy HTTP asociándolo al grupo "conductores" definido en spring.http.serviceclient
@ImportHttpServices(group = "conductores", types = ConductoresClient.class)
public class ClientesHttpConfig {
}
```

**Nombres que aparecen aquí por primera vez:**

- `@Configuration`: la clase declara piezas que Spring debe crear.

**Ejemplo 2 · La dirección por grupo**

La propiedad `reparto.conductores-url` desaparece; ahora la dirección es del grupo `conductores`:

`pedidos-service/src/main/resources/application.yml`

```yaml
spring:
  application:
    name: pedidos-service
  datasource:
    url: jdbc:postgresql://localhost:5433/pedidos
    username: pedidos
    password: pedidos
  jpa:
    hibernate:
      ddl-auto: validate
    open-in-view: false
  mvc:
    problemdetails:
      enabled: true
  http:
    serviceclient:
      conductores:
        base-url: http://localhost:8082

server:
  port: 8081

management:
  endpoint:
    health:
      show-details: always
```

```salida
$ curl -s -X PUT localhost:8081/pedidos/1/conductor/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1}

$ ./gradlew :pedidos-service:bootRun
2026-12-09T01:31:11.549-05:00  INFO 27173 --- [pedidos-service] [nio-8081-exec-1] c.reparto.pedidos.pedido.PedidoService   : Pedido 1 asignado a Carlos Ruiz
```

El mismo resultado que con la clase escrita a mano, con menos código.

#### Comprueba que funciona

1. Cambia `ConductoresClient` por la interfaz, crea `ClientesHttpConfig`, ajusta el `application.yml` y reinicia `pedidos-service`. Debes ver: `Started PedidosServiceApplication`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «HTTP Interface (@HttpExchange)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el arranque falla porque no encuentra un bean `ConductoresClient`, falta `@ImportHttpServices` o el nombre de la interfaz en `types`. Si la llamada falla, revisa que `base-url` esté debajo de `spring.http.serviceclient.conductores` con esa sangría exacta.

### Tema 4: Timeouts de conexión y de lectura · Aplicación · 20 min

#### Explicación

**Qué es:** un **timeout** es el tiempo máximo que estás dispuesto a esperar. El **timeout de conexión** (connect timeout) limita cuánto esperas a que el otro servicio conteste el teléfono; el **timeout de lectura** (read timeout), cuánto esperas la respuesta una vez contestó.

**Para qué sirve:** si `conductores-service` se pone lento, cada llamada de `pedidos-service` se queda esperando y ocupa un hilo. Con muchas llamadas, `pedidos-service` también se queda sin hilos: la lentitud se contagia. Un timeout corta la espera y falla rápido.

**Cómo se hace:** agregas `connect-timeout` y `read-timeout` al grupo `conductores` en el `application.yml`. Para probarlo, `conductores-service` recibe una propiedad `conductores.demora` que lo hace esperar antes de responder.

#### Ejemplos

```animacion
ms02-timeouts
```

**Ejemplo 1 · Un conductores-service lento, sin timeout**

`ConductorController` duerme el tiempo que diga `conductores.demora` (cero si no se pone):

`conductores-service/src/main/java/co/reparto/conductores/conductor/ConductorController.java` <!-- c2-lento-2 -->

<details>
<summary>Red de seguridad: ver código completo (45 líneas)</summary>

```java
package co.reparto.conductores.conductor;

import jakarta.validation.Valid;
import java.time.Duration;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/conductores")
public class ConductorController {

    private final ConductorService servicio;
    private final Duration demora;

    public ConductorController(ConductorService servicio, @Value("${conductores.demora:0s}") Duration demora) {
        this.servicio = servicio;
        this.demora = demora;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ConductorRespuesta crear(@Valid @RequestBody CrearConductorRequest datos) {
        return servicio.crear(datos);
    }

    @GetMapping
    public List<ConductorRespuesta> listar() {
        return servicio.listar();
    }

    @GetMapping("/{id}")
    public ConductorRespuesta buscar(@PathVariable long id) throws InterruptedException {
        // Latencia inyectada por configuración para demostrar timeouts y fallo en cascada
        Thread.sleep(demora);
        return servicio.buscar(id);
    }
}
```

</details>

Arranca conductores con cinco segundos de demora y mide la llamada:

```salida
$ ./gradlew :conductores-service:bootRun --args='--conductores.demora=5s'
2026-12-09T01:31:31.595-05:00  INFO 30196 --- [conductores-service] [           main] c.r.c.ConductoresServiceApplication      : No active profile set, falling back to 1 default profile: "default"
2026-12-09T01:31:37.902-05:00  INFO 30196 --- [conductores-service] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8082 (http) with context path '/'
2026-12-09T01:31:37.910-05:00  INFO 30196 --- [conductores-service] [           main] c.r.c.ConductoresServiceApplication      : Started ConductoresServiceApplication in 6.788 seconds (process running for 7.158)

$ curl -s -w '\n%{time_total} s\n' -X PUT localhost:8081/pedidos/1/conductor/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1}
5.468360 s
```

`pedidos-service` esperó los cinco segundos completos.

**Ejemplo 2 · Con read-timeout de 2 segundos**

`pedidos-service/src/main/resources/application.yml`

```yaml
spring:
  application:
    name: pedidos-service
  datasource:
    url: jdbc:postgresql://localhost:5433/pedidos
    username: pedidos
    password: pedidos
  jpa:
    hibernate:
      ddl-auto: validate
    open-in-view: false
  mvc:
    problemdetails:
      enabled: true
  http:
    serviceclient:
      conductores:
        base-url: http://localhost:8082
        connect-timeout: 1s
        read-timeout: 2s

server:
  port: 8081

management:
  endpoint:
    health:
      show-details: always
```

Reinicia `pedidos-service` y repite:

```salida
$ curl -s -w '\n%{time_total} s\n' -X PUT localhost:8081/pedidos/1/conductor/1
{"timestamp":"2026-12-09T06:32:11.329Z","status":500,"error":"Internal Server Error","path":"/pedidos/1/conductor/1"}
2.451598 s

$ ./gradlew :pedidos-service:bootRun
2026-12-09T01:32:11.300-05:00 ERROR 32655 --- [pedidos-service] [nio-8081-exec-1] o.a.c.c.C.[.[.[/].[dispatcherServlet]    : Servlet.service() for servlet [dispatcherServlet] in context with path [] threw exception [Request processing failed: org.springframework.web.client.ResourceAccessException: I/O error on GET request for "http://localhost:8082/conductores/1": Request cancelled] with root cause
java.net.http.HttpTimeoutException: Request cancelled
```

A los 2 segundos la llamada se cancela (`HttpTimeoutException`) y el hilo queda libre. La respuesta todavía es un 500 feo; los dos temas siguientes la mejoran.

#### Comprueba que funciona

1. Arranca `conductores-service` con `--args='--conductores.demora=5s'` y ejecuta el `curl` con `-w` del ejemplo 1 sin timeouts. Debes ver: la respuesta correcta y un tiempo de unos `5` segundos.
2. Agrega `read-timeout: 2s`, reinicia `pedidos-service` y repite. Debes ver: `"status":500` y un tiempo de unos `2` segundos.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Timeouts de conexión y de lectura», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si con el timeout sigue tardando 5 segundos, `read-timeout` quedó con otra sangría (debe ir al nivel de `base-url`) o no reiniciaste `pedidos-service`. Si nunca tarda, arrancaste conductores sin `--args`: detenlo y arráncalo con la demora.

### Tema 5: Propagar errores (ProblemDetail) · Aplicación · 20 min

#### Explicación

**Qué es:** **`ProblemDetail`** es el formato estándar (RFC 9457) para contar un error en JSON: `status`, `title` y `detail`. **Propagar** un error es traducir lo que respondió el otro servicio a una respuesta que le sirva a tu cliente.

**Para qué sirve:** hoy, si el conductor no existe, `conductores-service` responde un 404 claro, pero `pedidos-service` lo convierte en un 500 sin explicación. Quien llama no sabe si se equivocó él o se dañó el servidor.

**Cómo se hace:** con un `@RestControllerAdvice` en `pedidos-service` atrapas `HttpClientErrorException.NotFound`, lees el `ProblemDetail` que mandó conductores con `getResponseBodyAs` y respondes un 422 (la petición se entiende, pero el conductor no sirve) con el mismo `detail`.

#### Ejemplos

```animacion
ms02-problem-detail
```

**Ejemplo 1 · El error propagado**

Vuelve a arrancar `conductores-service` sin demora y agrega esta clase en `pedidos-service`:

`pedidos-service/src/main/java/co/reparto/pedidos/error/ManejadorDeErrores.java`

```java
package co.reparto.pedidos.error;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.client.HttpClientErrorException;

@RestControllerAdvice
public class ManejadorDeErrores {

    @ExceptionHandler(HttpClientErrorException.NotFound.class)
    public ProblemDetail conductorNoEncontrado(HttpClientErrorException.NotFound error) {
        // Extrae el detalle remoto y lo traduce a 422: el pedido existe, el conductor no es válido
        ProblemDetail deConductores = error.getResponseBodyAs(ProblemDetail.class);
        ProblemDetail problema = ProblemDetail.forStatusAndDetail(HttpStatus.UNPROCESSABLE_CONTENT,
                deConductores.getDetail());
        problema.setTitle("Conductor no válido");
        return problema;
    }
}
```

```salida
$ curl -s -i -X PUT localhost:8081/pedidos/1/conductor/99
HTTP/1.1 422 
Content-Type: application/problem+json
Transfer-Encoding: chunked
Date: Wed, 09 Dec 2026 06:32:58 GMT

{"detail":"No existe el conductor 99","status":422,"title":"Conductor no válido"}
```

El `detail` («No existe el conductor 99») lo escribió `conductores-service`; `pedidos-service` lo pasó con su propio código, 422.

**Ejemplo 2 · Los errores propios también salen como ProblemDetail**

```salida
$ curl -s localhost:8081/pedidos/50
{"detail":"No existe el pedido 50","status":404,"title":"Not Found"}

$ curl -s -X PUT localhost:8081/pedidos/1/conductor/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1}
```

El pedido 50 no existe (404 de `pedidos-service`), y la asignación correcta sigue funcionando.

#### Comprueba que funciona

1. Agrega `ManejadorDeErrores`, reinicia `pedidos-service` y ejecuta `curl -s -i -X PUT localhost:8081/pedidos/1/conductor/99`. Debes ver: `HTTP/1.1 422` y `{"detail":"No existe el conductor 99","status":422,"title":"Conductor no válido"}`.
2. Ejecuta `curl -s localhost:8081/pedidos/50`. Debes ver: `{"detail":"No existe el pedido 50","status":404,"title":"Not Found"}`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Propagar errores (ProblemDetail)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sigue saliendo `"status":500`, la clase no está debajo de `co.reparto.pedidos` o le falta `@RestControllerAdvice`. Si el 404 del paso 2 trae `timestamp` y `path` en vez de `detail`, falta `spring.mvc.problemdetails.enabled: true` en `pedidos-service`.

### Tema 6: El error más común: Connection refused con el otro servicio apagado · Aplicación · 15 min

#### Explicación

**Qué es:** si `conductores-service` está apagado, nadie escucha en el puerto 8082 y el sistema operativo rechaza la conexión: **Connection refused**. En `pedidos-service` eso llega como una `ResourceAccessException` («I/O error»): no hubo respuesta HTTP, ni buena ni mala.

**Para qué sirve:** en microservicios siempre habrá un momento en que el otro servicio no está (se reinicia, se despliega, se cayó). Tu servicio no debe responder un 500 genérico: debe decir que es algo temporal.

**Cómo se hace:** reconoces el `I/O error on GET request` en el log, agregas un `@ExceptionHandler(ResourceAccessException.class)` y respondes 503 (Service Unavailable) con un `ProblemDetail`. Cuando el otro servicio vuelve, todo funciona sin reiniciar nada.

#### Ejemplos

```animacion
ms02-connection-refused
```

**Ejemplo 1 · El error**

Detén `conductores-service` con Ctrl+C y asigna un pedido:

```salida
$ curl -sv localhost:8082/actuator/health 2>&1 | grep refused
* connect to 127.0.0.1 port 8082 from 127.0.0.1 port 58914 failed: Connection refused

$ curl -s -X PUT localhost:8081/pedidos/1/conductor/1
{"timestamp":"2026-12-09T06:33:10.384Z","status":500,"error":"Internal Server Error","path":"/pedidos/1/conductor/1"}

$ ./gradlew :pedidos-service:bootRun
2026-12-09T01:33:10.381-05:00 ERROR 5499 --- [pedidos-service] [nio-8081-exec-5] o.a.c.c.C.[.[.[/].[dispatcherServlet]    : Servlet.service() for servlet [dispatcherServlet] in context with path [] threw exception [Request processing failed: org.springframework.web.client.ResourceAccessException: I/O error on GET request for "http://localhost:8082/conductores/1": null] with root cause
java.nio.channels.ClosedChannelException
```

`curl` muestra el rechazo del sistema operativo; `pedidos-service` lo vive como `ResourceAccessException: I/O error on GET request` y responde 500.

**Ejemplo 2 · El arreglo: 503 con explicación**

`pedidos-service/src/main/java/co/reparto/pedidos/error/ManejadorDeErrores.java` <!-- c2-final-2 -->

```java
package co.reparto.pedidos.error;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.ResourceAccessException;

@RestControllerAdvice
public class ManejadorDeErrores {

    @ExceptionHandler(HttpClientErrorException.NotFound.class)
    public ProblemDetail conductorNoEncontrado(HttpClientErrorException.NotFound error) {
        ProblemDetail deConductores = error.getResponseBodyAs(ProblemDetail.class);
        ProblemDetail problema = ProblemDetail.forStatusAndDetail(HttpStatus.UNPROCESSABLE_CONTENT,
                deConductores.getDetail());
        problema.setTitle("Conductor no válido");
        return problema;
    }

    @ExceptionHandler(ResourceAccessException.class)
    public ProblemDetail conductoresNoResponde(ResourceAccessException error) {
        // Convierte fallo de red/timeout en 503 para indicar indisponibilidad temporal, no bug interno
        ProblemDetail problema = ProblemDetail.forStatusAndDetail(HttpStatus.SERVICE_UNAVAILABLE,
                "conductores-service no responde; intenta de nuevo en unos segundos");
        problema.setTitle("Servicio no disponible");
        return problema;
    }
}
```

```salida
$ curl -s -i -X PUT localhost:8081/pedidos/1/conductor/1
HTTP/1.1 503 
Content-Type: application/problem+json
Transfer-Encoding: chunked
Date: Wed, 09 Dec 2026 06:33:51 GMT
Connection: close

{"detail":"conductores-service no responde; intenta de nuevo en unos segundos","status":503,"title":"Servicio no disponible"}
```

Vuelve a arrancar `conductores-service` y repite, sin tocar `pedidos-service`:

```salida
$ curl -s -X PUT localhost:8081/pedidos/1/conductor/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1}
```

#### Comprueba que funciona

1. Con `conductores-service` apagado, ejecuta `curl -s -X PUT localhost:8081/pedidos/1/conductor/1` antes del arreglo. Debes ver: `"status":500` y en el log `I/O error on GET request for "http://localhost:8082/conductores/1"`.
2. Agrega el segundo `@ExceptionHandler`, reinicia `pedidos-service` y repite con `-i`. Debes ver: `HTTP/1.1 503` y `"title":"Servicio no disponible"`.
3. Arranca `conductores-service` y repite. Debes ver: `"estado":"ASIGNADO","conductorId":1`.

**Rompe y comprueba · 2 min:** apaga `conductores-service` y llama `PUT localhost:8081/pedidos/1/conductor/1`. Debe responder `503` con `conductores-service no responde; intenta de nuevo en unos segundos`, no un `500` genérico; vuelve a encenderlo y comprueba la respuesta normal.

**Si no ves eso:** si en el paso 1 la asignación funciona, `conductores-service` sigue corriendo en alguna terminal. Si en el paso 3 sigue el 503, espera a que conductores muestre `Started ConductoresServiceApplication` y revisa que arrancó en el puerto 8082.

### Tema 7: gRPC entre servicios · Experto · 50 min

#### Explicación

REST envía texto JSON y el contrato suele quedar en la documentación. **gRPC** define el contrato en un archivo `.proto`, genera el código de cliente y servidor y envía datos **binarios** sobre HTTP/2.

Conviene para llamadas internas frecuentes. Para exponer a navegadores o terceros, REST sigue siendo más cómodo. Los errores viajan como **estados** (`NOT_FOUND`, `UNAVAILABLE`…), y en el `.proto` los números de campo no se reutilizan nunca.

#### Ejemplos

```animacion
msx-grpc
```

**Preparación** (proyecto aparte; usa el Gradle Wrapper de tu `reparto-ms`)

```bash
mkdir -p ~/ms-extra/grpc/src && cd ~/ms-extra/grpc
cp -r ~/reparto-ms/gradle ~/reparto-ms/gradlew .
```

`settings.gradle.kts`

```kotlin
rootProject.name = "grpc"
```

`build.gradle.kts`

```kotlin
plugins {
    java
    id("org.springframework.boot") version "4.2.0"
    id("io.spring.dependency-management") version "1.1.7"
    id("com.google.protobuf") version "0.9.5"
}

java { toolchain { languageVersion = JavaLanguageVersion.of(25) } }
repositories { mavenCentral() }

dependencies {
    implementation("org.springframework.boot:spring-boot-starter-grpc-server")
    testImplementation("org.springframework.boot:spring-boot-starter-grpc-server-test")
    testImplementation("org.springframework.boot:spring-boot-starter-grpc-client")
    testImplementation("org.springframework.boot:spring-boot-starter-test")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.test {
    useJUnitPlatform()
    testLogging { events("passed", "failed") }
}

protobuf {
    protoc { artifact = "com.google.protobuf:protoc:4.36.2" }
    plugins { register("grpc") { artifact = "io.grpc:protoc-gen-grpc-java:1.84.1" } }
    generateProtoTasks { all().configureEach { plugins { register("grpc") } } }
}
```

`src/main/proto/conductores.proto`

```protobuf
syntax = "proto3";
option java_package = "demo";
option java_multiple_files = true;

service Conductores {
  rpc Buscar (BuscarRequest) returns (Conductor);
}

message BuscarRequest { int64 id = 1; }
message Conductor { int64 id = 1; string nombre = 2; }
```

`src/main/java/demo/App.java`

```java
package demo;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class App {
    public static void main(String[] args) { SpringApplication.run(App.class, args); }
}
```

`src/main/java/demo/ConductoresServicio.java`

```java
package demo;

import io.grpc.Status;
import io.grpc.stub.StreamObserver;
import org.springframework.stereotype.Service;

@Service
class ConductoresServicio extends ConductoresGrpc.ConductoresImplBase {
    @Override
    public void buscar(BuscarRequest req, StreamObserver<Conductor> salida) {
        if (req.getId() != 7) {
            salida.onError(Status.NOT_FOUND.withDescription("no existe").asRuntimeException());
            return;
        }
        salida.onNext(Conductor.newBuilder().setId(7).setNombre("Lucía").build());
        salida.onCompleted();
    }
}
```

`src/test/java/demo/GrpcTest.java`

```java
package demo;

import static org.junit.jupiter.api.Assertions.*;

import io.grpc.ManagedChannel;
import io.grpc.ManagedChannelBuilder;
import io.grpc.StatusRuntimeException;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = "spring.grpc.server.port=9099")
class GrpcTest {
    @Test
    void respondeYAvisaCuandoNoExiste() {
        ManagedChannel canal = ManagedChannelBuilder.forAddress("localhost", 9099).usePlaintext().build();
        var cliente = ConductoresGrpc.newBlockingStub(canal);
        assertEquals("Lucía", cliente.buscar(BuscarRequest.newBuilder().setId(7).build()).getNombre());
        var error = assertThrows(StatusRuntimeException.class,
                () -> cliente.buscar(BuscarRequest.newBuilder().setId(8).build()));
        assertEquals("NOT_FOUND", error.getStatus().getCode().name());
        canal.shutdownNow();
    }
}
```

```bash
./gradlew test
```

```salida
GrpcTest > respondeYAvisaCuandoNoExiste() PASSED

BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. El cliente generado recibe `Lucía` y, para un id inexistente, el estado `NOT_FOUND`.
2. **Rompe y comprueba · 3 min:** comenta `@Service` en `ConductoresServicio`: sin ningún servicio no se levanta el servidor y la prueba falla con `ConnectException`.

**Si no ves eso:** si el puerto 9099 está ocupado, cámbialo en los dos sitios de `GrpcTest`.

## Autoevaluación del capítulo

```practica
id: ms2-sincrona
pregunta: En comunicación síncrona (HTTP), el que llama...
opciones:
- Sigue sin esperar respuesta
- [x] Espera la respuesta antes de continuar (y queda acoplado a la disponibilidad del otro)
- No recibe nada
- Usa una cola
pista: Pregunta y espera.
paso: Una llamada HTTP bloquea hasta recibir la respuesta.
paso: Si el otro servicio está caído o lento, el que llama lo sufre.
```

```practica
id: ms2-cuando
pregunta: ¿Cuándo conviene la comunicación síncrona?
opciones:
- Siempre
- [x] Cuando necesitas la respuesta de inmediato para continuar (consultas, validaciones)
- Para notificaciones que no urgen
- Nunca
pista: Cuando el resultado es necesario ya.
paso: Si el flujo no puede seguir sin el dato, se pide síncrono.
paso: Para avisos que pueden procesarse después, mejor asíncrono.
```
