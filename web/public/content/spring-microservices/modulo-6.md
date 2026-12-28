# Módulo 6: Resiliencia

**Objetivo:** hacer que `pedidos-service` aguante cuando `conductores-service` se cae, falla a ratos o se pone lento: cortar las llamadas con un Circuit Breaker de Resilience4j, responder algo útil con un fallback, reintentar con espera, poner un límite de tiempo con TimeLimiter, limitar las llamadas simultáneas con Bulkhead y reconocer los reintentos que empeoran la caída.

**Para practicar:** el proyecto `reparto-ms` del capítulo 5, con `docker compose up -d` en la raíz. Antes de empezar, deja `pedidos-service` llamando directo a conductores, para no arrancar Eureka, Config Server ni el gateway: en su `application.yml` cambia `base-url: lb://conductores-service` por `base-url: http://localhost:8082`, y en su `build.gradle.kts` borra las líneas `spring-cloud-starter-config` y `spring-cloud-starter-netflix-eureka-client`.

**Vienes de:** [Módulo 5: API Gateway](/curso/spring-microservices/5).

**Sigues con:** [Módulo 7: Seguridad en microservicios: JWT, JWKS, BOLA y mTLS](/curso/spring-microservices/7).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 10 min

#### Explicación

Hasta el capítulo 5, `pedidos-service` le pregunta a `conductores-service` por el conductor cada vez que asignas un pedido. Si ese servicio está apagado, la asignación responde 503, porque el `ManejadorDeErrores` que ya tienes traduce la conexión rechazada. Pero lo sigue llamando en cada petición, y no sabe defenderse si contesta con errores o tarda.

En este capítulo pones una capa de **resiliencia** (aguantar las fallas de otros sin caerte tú) entre los dos servicios, con la librería **Resilience4j**. Para practicar agregas a `conductores-service` un interruptor de fallas que solo existe con el perfil `caos`.

```mermaid
flowchart LR
    cli["curl"] --> ped["pedidos-service<br/>:8081"]
    ped --> rem["ConductoresRemotos<br/>Resilience4j (nuevo)"]
    rem -->|"GET /conductores/1"| con["conductores-service<br/>:8082"]
    caos["CaosFilter<br/>perfil caos (nuevo)"] -.-> con
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class rem,caos nuevo
```

#### Ejemplos

```animacion
ms06-donde-estamos
```

**Ejemplo 1 · El punto de partida**

Con los dos servicios del capítulo 5 arrancados, creas un conductor y un pedido, y asignas el conductor al pedido.

```salida
$ curl -s -X POST localhost:8082/conductores -H "Content-Type: application/json" -d '{"nombre":"Carlos Ruiz","placa":"ABC123"}'
{"id":1,"nombre":"Carlos Ruiz","placa":"ABC123"}

$ curl -s -X POST localhost:8081/pedidos -H "Content-Type: application/json" -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","conductorId":null}

$ curl -s -X PUT localhost:8081/pedidos/1/conductor/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1}
```

`pedidos-service` consultó el conductor 1 en `conductores-service` y guardó su id en el pedido.

**Ejemplo 2 · El otro servicio se apaga**

Detén `conductores-service` con Ctrl+C y repite la asignación.

```salida
$ curl -s -X PUT localhost:8081/pedidos/1/conductor/1 -w " -> HTTP %{http_code} en %{time_total}s\n"
{"detail":"conductores-service no responde; intenta de nuevo en unos segundos","status":503,"title":"Servicio no disponible"} -> HTTP 503 en 0.023586s
```

El cliente recibe una respuesta clara, pero `pedidos-service` intentó conectarse, y lo va a intentar en cada petición mientras el vecino siga caído.

**Ejemplo 3 · Un interruptor de fallas para practicar**

Dos clases nuevas en `conductores-service`, activas solo con el perfil `caos`. `POST /caos?modo=falla&valor=2` hace que las 2 peticiones siguientes respondan 503; `modo=lento&valor=3000` demora cada respuesta 3 segundos; `modo=normal` lo apaga.

`conductores-service/src/main/java/co/reparto/conductores/caos/CaosFilter.java`

<details>
<summary>Red de seguridad: ver código completo (71 líneas)</summary>

```java
package co.reparto.conductores.caos;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.concurrent.atomic.AtomicInteger;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Solo para practicar (perfil «caos»): hace que /conductores responda lento o con 503.
 * El modo se cambia con POST /caos?modo=normal|lento|falla&valor=N.
 */
@Component
@Profile("caos")
public class CaosFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(CaosFilter.class);

    private final AtomicInteger peticiones = new AtomicInteger();
    private volatile String modo = "normal";
    private volatile int valor;
    private final AtomicInteger fallasPendientes = new AtomicInteger();

    public void cambiar(String modo, int valor) {
        this.modo = modo;
        this.valor = valor;
        this.fallasPendientes.set(valor);
        this.peticiones.set(0);
    }

    public String modo() {
        return modo;
    }

    public int valor() {
        return valor;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !request.getRequestURI().startsWith("/conductores");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        int n = peticiones.incrementAndGet();
        String ruta = request.getMethod() + " " + request.getRequestURI();
        if (modo.equals("lento")) {
            try {
                Thread.sleep(valor);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }
        boolean falla = modo.equals("falla") && (valor == 0 || fallasPendientes.getAndDecrement() > 0);
        if (falla) {
            log.info("Petición {}: {} -> 503 (caos)", n, ruta);
            response.sendError(503, "conductores-service en modo caos");
            return;
        }
        chain.doFilter(request, response);
        log.info("Petición {}: {} -> {}", n, ruta, response.getStatus());
    }
}
```

</details>

**Nombres que aparecen aquí por primera vez:**

- `@Profile`: la pieza solo existe cuando ese perfil está activo.

`conductores-service/src/main/java/co/reparto/conductores/caos/CaosController.java`

```java
package co.reparto.conductores.caos;

import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Profile("caos")
public class CaosController {

    private final CaosFilter caos;

    public CaosController(CaosFilter caos) {
        this.caos = caos;
    }

    public record Modo(String modo, int valor) {
    }

    /** modo=normal | lento (valor = milisegundos) | falla (valor = cuántas peticiones fallan; 0 = todas). */
    @PostMapping("/caos")
    public Modo cambiar(@RequestParam String modo, @RequestParam(defaultValue = "0") int valor) {
        caos.cambiar(modo, valor);
        return new Modo(caos.modo(), caos.valor());
    }
}
```

Arranca `conductores-service` con el perfil y pídele dos fallas:

```salida
$ curl -s -X POST 'localhost:8082/caos?modo=falla&valor=2'
{"modo":"falla","valor":2}

$ for i in 1 2 3; do curl -s -o /dev/null -X PUT localhost:8081/pedidos/1/conductor/1 -w " -> HTTP %{http_code} en %{time_total}s\n"; done
 -> HTTP 500 en 0.063100s
 -> HTTP 500 en 0.032708s
 -> HTTP 200 en 0.129502s
```

En la terminal de `conductores-service`:

```salida
$ ./gradlew :conductores-service:bootRun --args='--spring.profiles.active=caos'
2026-12-09T02:55:20.100-05:00  INFO 8488 --- [conductores-service] [io-8082-exec-3] co.reparto.conductores.caos.CaosFilter   : Petición 1: GET /conductores/1 -> 503 (caos)
2026-12-09T02:55:20.158-05:00  INFO 8488 --- [conductores-service] [io-8082-exec-4] co.reparto.conductores.caos.CaosFilter   : Petición 2: GET /conductores/1 -> 503 (caos)
2026-12-09T02:55:20.315-05:00  INFO 8488 --- [conductores-service] [io-8082-exec-5] co.reparto.conductores.caos.CaosFilter   : Petición 3: GET /conductores/1 -> 200
```

El filtro cuenta cada petición y la escribe en el log: así vas a ver, en todo el capítulo, cuántas llamadas llegan de verdad al otro servicio.

#### Comprueba que funciona

1. Con los dos servicios arrancados, crea el conductor y el pedido, y ejecuta `curl -s -X PUT localhost:8081/pedidos/1/conductor/1`. Debes ver: `"estado":"ASIGNADO"` y `"conductorId":1`.
2. Detén `conductores-service` y repite el `curl` con `-w`. Debes ver: `"status":503` y `HTTP 503`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `/caos` responde 404, arrancaste `conductores-service` sin el perfil `caos`: detenlo y arráncalo con `--args='--spring.profiles.active=caos'`. Si el primer `curl` da `Connection refused`, falta `docker compose up -d` o el servicio todavía está arrancando: espera la línea `Started`.

### Tema 2: Circuit Breaker con Resilience4j · Aplicación · 25 min

#### Explicación

**Qué es:** el taco (breaker) de la luz de tu casa salta cuando hay un corto y corta la corriente para que no se queme nada. Un **Circuit Breaker** hace lo mismo con las llamadas a otro servicio. Tiene tres estados: **CLOSED** (cerrado: las llamadas pasan), **OPEN** (abierto: se rechazan sin intentar) y **HALF_OPEN** (medio abierto: deja pasar unas pocas de prueba).

**Para qué sirve:** si `conductores-service` está caído, cada asignación de `pedidos-service` gasta un hilo y tiempo esperando una respuesta que no va a llegar. Con el circuito abierto, la llamada falla en milisegundos, el servicio caído descansa y `pedidos-service` sigue atendiendo lo demás.

**Cómo se hace:** agregas `spring-cloud-starter-circuitbreaker-resilience4j` y `spring-boot-starter-aspectj`, envuelves la llamada en un bean `ConductoresRemotos` con `@CircuitBreaker(name = "conductores")` y configuras la instancia en `application.yml`: tamaño de la ventana, porcentaje de fallas que lo abre y cuánto espera abierto. El estado se consulta en `/actuator/circuitbreakers`.

#### Ejemplos

```animacion
ms06-circuit-breaker
```

**Ejemplo 1 · El circuito se abre (CLOSED → OPEN)**

Cambian `build.gradle.kts`, `application.yml` y `PedidoService.java` (ahora usa `ConductoresRemotos`); `ConductoresRemotos.java` es nuevo. La anotación funciona porque Spring envuelve el bean en un proxy: por eso va en una clase aparte y no dentro de `PedidoService`.

`pedidos-service/build.gradle.kts`

<details>
<summary>Red de seguridad: ver código completo (48 líneas)</summary>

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

extra["springCloudVersion"] = "2026.0.0"

dependencies {
	implementation("org.springframework.boot:spring-boot-starter-actuator")
	// AOP necesario para que Resilience4j intercepte anotaciones @CircuitBreaker/@Retry
	implementation("org.springframework.boot:spring-boot-starter-aspectj")
	implementation("org.springframework.boot:spring-boot-starter-data-jpa")
	implementation("org.springframework.boot:spring-boot-starter-flyway")
	implementation("org.springframework.boot:spring-boot-starter-kafka")
	implementation("org.springframework.boot:spring-boot-starter-restclient")
	implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	implementation("org.flywaydb:flyway-database-postgresql")
	// Integra Circuit Breaker y métricas de salud con Actuator y Micrometer
	implementation("org.springframework.cloud:spring-cloud-starter-circuitbreaker-resilience4j")
	runtimeOnly("org.postgresql:postgresql")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

dependencyManagement {
	imports {
		mavenBom("org.springframework.cloud:spring-cloud-dependencies:${property("springCloudVersion")}")
	}
}

tasks.withType<Test> {
	useJUnitPlatform()
}
```

</details>

`pedidos-service/src/main/java/co/reparto/pedidos/conductor/ConductoresRemotos.java`

```java
package co.reparto.pedidos.conductor;

import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import org.springframework.stereotype.Component;

/** Las llamadas a conductores-service, protegidas con Resilience4j. */
@Component
public class ConductoresRemotos {

    private final ConductoresClient conductores;

    public ConductoresRemotos(ConductoresClient conductores) {
        this.conductores = conductores;
    }

    @CircuitBreaker(name = "conductores")
    public Conductor buscar(long id) {
        return conductores.buscar(id);
    }
}
```

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidoService.java`

<details>
<summary>Red de seguridad: ver código completo (74 líneas)</summary>

```java
package co.reparto.pedidos.pedido;

import co.reparto.pedidos.conductor.Conductor;
import co.reparto.pedidos.conductor.ConductoresRemotos;
import co.reparto.pedidos.evento.PedidoCreado;
import co.reparto.pedidos.evento.PedidoEntregado;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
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
    private final ConductoresRemotos conductores;
    private final ApplicationEventPublisher eventos;

    public PedidoService(PedidoRepository repositorio, ConductoresRemotos conductores,
            ApplicationEventPublisher eventos) {
        this.repositorio = repositorio;
        this.conductores = conductores;
        this.eventos = eventos;
    }

    @Transactional
    public PedidoRespuesta crear(CrearPedidoRequest datos) {
        Pedido pedido = repositorio.save(new Pedido(datos.cliente(), datos.direccion(), datos.valor()));
        // Publica evento de dominio tras guardar sin acoplar lógica secundaria en crear()
        eventos.publishEvent(new PedidoCreado(pedido.getId(), pedido.getCliente(), pedido.getDireccion(), pedido.getValor()));
        return PedidoRespuesta.desde(pedido);
    }

    @Transactional
    public PedidoRespuesta asignar(long id, long conductorId) {
        Pedido pedido = buscarEntidad(id);
        Conductor conductor = conductores.buscar(conductorId);
        pedido.asignar(conductor.id());
        log.info("Pedido {} asignado a {}", id, conductor.nombre());
        return PedidoRespuesta.desde(pedido);
    }

    @Transactional
    public PedidoRespuesta entregar(long id) {
        Pedido pedido = buscarEntidad(id);
        pedido.entregar();
        // Emite evento de entrega para auditoría y notificaciones desacopladas
        eventos.publishEvent(new PedidoEntregado(pedido.getId(), pedido.getConductorId()));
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

`pedidos-service/src/main/resources/application.yml`

<details>
<summary>Red de seguridad: ver código completo (56 líneas)</summary>

```yaml
spring:
  application:
    name: pedidos-service
  cloud:
    circuitbreaker:
      resilience4j:
        enabled: false   # sin el circuito automático de Spring Cloud: aquí los pones tú, con anotaciones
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
        read-timeout: 5s   # holgado a propósito: el límite de 1 s lo pone TimeLimiter en el tema 5
  kafka:
    bootstrap-servers: localhost:9092
    producer:
      value-serializer: org.springframework.kafka.support.serializer.JacksonJsonSerializer
      properties:
        spring.json.type.mapping: pedidoCreado:co.reparto.pedidos.evento.PedidoCreado,pedidoEntregado:co.reparto.pedidos.evento.PedidoEntregado

server:
  port: 8081

resilience4j:
  circuitbreaker:
    instances:
      conductores:
        sliding-window-size: 4
        minimum-number-of-calls: 4
        failure-rate-threshold: 50
        wait-duration-in-open-state: 10s
        permitted-number-of-calls-in-half-open-state: 2
        register-health-indicator: true

management:
  endpoints:
    web:
      exposure:
        include: health,circuitbreakers,circuitbreakerevents
  endpoint:
    health:
      show-details: always
  health:
    circuitbreakers:
      enabled: true
```

</details>

Con `conductores-service` detenido, asigna seis veces seguidas:

```salida
$ for i in 1 2 3 4 5 6; do curl -s -o /dev/null -X PUT localhost:8081/pedidos/1/conductor/1 -w " -> HTTP %{http_code} en %{time_total}s\n"; done
 -> HTTP 503 en 0.313610s
 -> HTTP 503 en 0.013912s
 -> HTTP 503 en 0.009134s
 -> HTTP 503 en 0.013568s
 -> HTTP 500 en 0.029656s
 -> HTTP 500 en 0.010721s
```

En la terminal de `pedidos-service`, la quinta y la sexta:

```salida
$ ./gradlew :pedidos-service:bootRun
2026-12-24T21:23:12.097-05:00 ERROR 18258 --- [pedidos-service] [nio-8081-exec-5] o.a.c.c.C.[.[.[/].[dispatcherServlet]    : Servlet.service() for servlet [dispatcherServlet] in context with path [] threw exception [Request processing failed: io.github.resilience4j.circuitbreaker.CallNotPermittedException: CircuitBreaker 'conductores' is OPEN and does not permit further calls] with root cause
2026-12-24T21:23:12.126-05:00 ERROR 18258 --- [pedidos-service] [nio-8081-exec-6] o.a.c.c.C.[.[.[/].[dispatcherServlet]    : Servlet.service() for servlet [dispatcherServlet] in context with path [] threw exception [Request processing failed: io.github.resilience4j.circuitbreaker.CallNotPermittedException: CircuitBreaker 'conductores' is OPEN and does not permit further calls] with root cause
```

```salida
$ curl -s localhost:8081/actuator/circuitbreakers
{"circuitBreakers":{"conductores":{"bufferedCalls":4,"failedCalls":4,"failureRate":"100.0%","failureRateThreshold":"50.0%","notPermittedCalls":2,"slowCallRate":"0.0%","slowCallRateThreshold":"100.0%","slowCalls":0,"slowFailedCalls":0,"state":"OPEN"}}}
```

Las cuatro primeras llamadas intentaron conectarse y fallaron (503): 4 de 4 es más del 50 %, y el circuito pasó a `OPEN`. La quinta y la sexta ni lo intentaron (`notPermittedCalls: 2`): `CallNotPermittedException`, que todavía nadie atrapa y por eso sale como 500. El fallback del tema 3 lo arregla.

**Ejemplo 2 · El circuito se recupera (OPEN → HALF_OPEN → CLOSED)**

Sin cambiar código: arranca `conductores-service`, espera los 10 segundos de `wait-duration-in-open-state` y asigna tres veces.

```salida
$ for i in 1 2 3; do curl -s -o /dev/null -X PUT localhost:8081/pedidos/1/conductor/1 -w " -> HTTP %{http_code} en %{time_total}s\n"; done
 -> HTTP 200 en 0.190771s
 -> HTTP 200 en 0.021402s
 -> HTTP 200 en 0.021678s

$ curl -s localhost:8081/actuator/circuitbreakers
{"circuitBreakers":{"conductores":{"bufferedCalls":1,"failedCalls":0,"failureRate":"-1.0%","failureRateThreshold":"50.0%","notPermittedCalls":0,"slowCallRate":"-1.0%","slowCallRateThreshold":"100.0%","slowCalls":0,"slowFailedCalls":0,"state":"CLOSED"}}}

$ curl -s localhost:8081/actuator/circuitbreakerevents/conductores/STATE_TRANSITION | python3 -m json.tool | grep stateTransition
            "stateTransition": "State transition from CLOSED to OPEN",
            "stateTransition": "State transition from OPEN to HALF_OPEN",
            "stateTransition": "State transition from HALF_OPEN to CLOSED",
```

Pasados los 10 segundos, la siguiente llamada encuentra el circuito en `HALF_OPEN`. Las 2 llamadas de prueba (`permitted-number-of-calls-in-half-open-state`) salieron bien y el circuito volvió a `CLOSED`. Si hubieran fallado, habría vuelto a `OPEN` otros 10 segundos.

#### Comprueba que funciona

1. Aplica el ejemplo 1, reinicia `pedidos-service`, detén `conductores-service` y ejecuta el `for` de seis asignaciones. Debes ver: cuatro líneas `HTTP 503` y después dos `HTTP 500`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Circuit Breaker con Resilience4j», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el estado sigue en `CLOSED` después de seis fallas, la anotación no se aplicó: falta `spring-boot-starter-aspectj` o `PedidoService` sigue usando `ConductoresClient` directo. Si `/actuator/circuitbreakers` da 404, falta `circuitbreakers` en `management.endpoints.web.exposure.include`. Si a los 10 segundos sigue dando 500 o 503, `conductores-service` todavía no terminó de arrancar.

### Tema 3: Fallback · Aplicación · 20 min

#### Explicación

**Qué es:** cuando en el restaurante se acaba el plato que pediste, el mesero no se queda callado: te ofrece otro o te dice «hoy no hay». Un **fallback** es eso: un método de respaldo que Resilience4j ejecuta cuando la llamada protegida falla o el circuito está abierto, en lugar de dejar salir la excepción.

**Para qué sirve:** al consultar un pedido, el nombre del conductor es un dato de adorno: si no se puede traer, respondes el pedido con `(no disponible)`. Al asignar, en cambio, no puedes inventarte al conductor: respondes un 503 claro en vez de un 500 mudo.

**Cómo se hace:** agregas `fallbackMethod = "..."` a la anotación y escribes un método público con los mismos parámetros más la excepción. Resilience4j elige el fallback cuyo tipo de excepción sea el más específico: así un 404 del otro servicio no se confunde con una caída.

#### Ejemplos

```animacion
ms06-fallback
```

**Ejemplo 1 · Un respaldo para cada caso**

Cambian `ConductoresRemotos.java`, `PedidoService.java` (método `buscar`) y `PedidoController.java` (`GET /pedidos/{id}`). `build.gradle.kts` y `application.yml` quedan igual que en el tema 2.

`pedidos-service/src/main/java/co/reparto/pedidos/conductor/ConductoresRemotos.java` <!-- v2 -->

```java
package co.reparto.pedidos.conductor;

import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/** Las llamadas a conductores-service, protegidas con Resilience4j. */
@Component
public class ConductoresRemotos {

    private static final Logger log = LoggerFactory.getLogger(ConductoresRemotos.class);

    private final ConductoresClient conductores;

    public ConductoresRemotos(ConductoresClient conductores) {
        this.conductores = conductores;
    }

    @CircuitBreaker(name = "conductores", fallbackMethod = "sinConductores")
    public Conductor buscar(long id) {
        return conductores.buscar(id);
    }

    @CircuitBreaker(name = "conductores", fallbackMethod = "nombreNoDisponible")
    public String nombre(long id) {
        return conductores.buscar(id).nombre();
    }

    public Conductor sinConductores(long id, Throwable error) {
        log.warn("Fallback: no se pudo consultar el conductor {}: {}", id, error.toString());
        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "conductores-service no responde; intenta de nuevo en unos segundos");
    }

    public String nombreNoDisponible(long id, Throwable error) {
        log.warn("Fallback: nombre del conductor {} no disponible: {}", id, error.toString());
        return "(no disponible)";
    }
}
```

La respuesta gana el campo `conductor`, el nombre que se trae de `conductores-service`:

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidoRespuesta.java`

```java
package co.reparto.pedidos.pedido;

public record PedidoRespuesta(Long id, String cliente, String direccion, int valor, EstadoPedido estado,
        Long conductorId, String conductor) {

    static PedidoRespuesta desde(Pedido pedido) {
        return desde(pedido, null);
    }

    static PedidoRespuesta desde(Pedido pedido, String conductor) {
        return new PedidoRespuesta(pedido.getId(), pedido.getCliente(), pedido.getDireccion(), pedido.getValor(),
                pedido.getEstado(), pedido.getConductorId(), conductor);
    }
}
```

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidoService.java` <!-- v2 -->

<details>
<summary>Red de seguridad: ver código completo (77 líneas)</summary>

```java
package co.reparto.pedidos.pedido;

import co.reparto.pedidos.conductor.Conductor;
import co.reparto.pedidos.conductor.ConductoresRemotos;
import co.reparto.pedidos.evento.PedidoCreado;
import co.reparto.pedidos.evento.PedidoEntregado;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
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
    private final ConductoresRemotos conductores;
    private final ApplicationEventPublisher eventos;

    public PedidoService(PedidoRepository repositorio, ConductoresRemotos conductores,
            ApplicationEventPublisher eventos) {
        this.repositorio = repositorio;
        this.conductores = conductores;
        this.eventos = eventos;
    }

    @Transactional
    public PedidoRespuesta crear(CrearPedidoRequest datos) {
        Pedido pedido = repositorio.save(new Pedido(datos.cliente(), datos.direccion(), datos.valor()));
        // Publica evento de dominio tras guardar sin acoplar lógica secundaria en crear()
        eventos.publishEvent(new PedidoCreado(pedido.getId(), pedido.getCliente(), pedido.getDireccion(), pedido.getValor()));
        return PedidoRespuesta.desde(pedido);
    }

    @Transactional
    public PedidoRespuesta asignar(long id, long conductorId) {
        Pedido pedido = buscarEntidad(id);
        Conductor conductor = conductores.buscar(conductorId);
        pedido.asignar(conductor.id());
        log.info("Pedido {} asignado a {}", id, conductor.nombre());
        return PedidoRespuesta.desde(pedido, conductor.nombre());
    }

    @Transactional
    public PedidoRespuesta entregar(long id) {
        Pedido pedido = buscarEntidad(id);
        pedido.entregar();
        // Emite evento de entrega para auditoría y notificaciones desacopladas
        eventos.publishEvent(new PedidoEntregado(pedido.getId(), pedido.getConductorId()));
        return PedidoRespuesta.desde(pedido);
    }

    public List<PedidoRespuesta> listar() {
        return repositorio.findAll(Sort.by("id")).stream()
                .map(PedidoRespuesta::desde)
                .toList();
    }

    public PedidoRespuesta buscar(long id) {
        Pedido pedido = buscarEntidad(id);
        // Solo llama a conductores si el pedido ya tiene uno; si falla, responde el fallback
        String conductor = pedido.getConductorId() == null ? null : conductores.nombre(pedido.getConductorId());
        return PedidoRespuesta.desde(pedido, conductor);
    }

    private Pedido buscarEntidad(long id) {
        return repositorio.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el pedido " + id));
    }
}
```

</details>

Con `conductores-service` detenido:

```salida
$ curl -s -X PUT localhost:8081/pedidos/1/conductor/1 -w " -> HTTP %{http_code} en %{time_total}s\n"
{"detail":"conductores-service no responde; intenta de nuevo en unos segundos","status":503,"title":"Service Unavailable"} -> HTTP 503 en 0.269517s

$ curl -s localhost:8081/pedidos/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1,"conductor":"(no disponible)"}
```

En la terminal de `pedidos-service`:

```salida
$ ./gradlew :pedidos-service:bootRun
2026-12-09T02:56:31.668-05:00  WARN 13494 --- [pedidos-service] [io-8081-exec-2] c.r.p.conductor.ConductoresRemotos       : Fallback: no se pudo consultar el conductor 1: org.springframework.web.client.ResourceAccessException: I/O error on GET request for "http://localhost:8082/conductores/1": null
2026-12-09T02:56:31.730-05:00  WARN 13494 --- [pedidos-service] [io-8081-exec-3] c.r.p.conductor.ConductoresRemotos       : Fallback: nombre del conductor 1 no disponible: org.springframework.web.client.ResourceAccessException: I/O error on GET request for "http://localhost:8082/conductores/1": null
```

La asignación responde 503 con un mensaje que el cliente entiende, y la consulta responde 200 con todo lo que sí sabe.

**Ejemplo 2 · El fallback que se traga un 404**

Con `conductores-service` arrancado, asigna un conductor que no existe:

```salida
$ curl -s -X PUT localhost:8081/pedidos/1/conductor/99 -w " -> HTTP %{http_code} en %{time_total}s\n"
{"detail":"conductores-service no responde; intenta de nuevo en unos segundos","status":503,"title":"Service Unavailable"} -> HTTP 503 en 0.655315s
```

Mal: el servicio sí respondió (404), pero el fallback general lo convirtió en «no responde». Además, el circuito contó ese 404 como falla. El arreglo son un fallback más específico para `HttpClientErrorException.NotFound` y la lista `ignore-exceptions` del circuito.

`pedidos-service/src/main/java/co/reparto/pedidos/conductor/ConductoresRemotos.java` <!-- v3 -->

<details>
<summary>Red de seguridad: ver código completo (47 líneas)</summary>

```java
package co.reparto.pedidos.conductor;

import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.server.ResponseStatusException;

/** Las llamadas a conductores-service, protegidas con Resilience4j. */
@Component
public class ConductoresRemotos {

    private static final Logger log = LoggerFactory.getLogger(ConductoresRemotos.class);

    private final ConductoresClient conductores;

    public ConductoresRemotos(ConductoresClient conductores) {
        this.conductores = conductores;
    }

    @CircuitBreaker(name = "conductores", fallbackMethod = "sinConductores")
    public Conductor buscar(long id) {
        return conductores.buscar(id);
    }

    @CircuitBreaker(name = "conductores", fallbackMethod = "nombreNoDisponible")
    public String nombre(long id) {
        return conductores.buscar(id).nombre();
    }

    public Conductor sinConductores(long id, HttpClientErrorException.NotFound error) {
        throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el conductor " + id);
    }

    public Conductor sinConductores(long id, Throwable error) {
        log.warn("Fallback: no se pudo consultar el conductor {}: {}", id, error.toString());
        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "conductores-service no responde; intenta de nuevo en unos segundos");
    }

    public String nombreNoDisponible(long id, Throwable error) {
        log.warn("Fallback: nombre del conductor {} no disponible: {}", id, error.toString());
        return "(no disponible)";
    }
}
```

</details>

`pedidos-service/src/main/resources/application.yml` <!-- v2 -->

<details>
<summary>Red de seguridad: ver código completo (58 líneas)</summary>

```yaml
spring:
  application:
    name: pedidos-service
  cloud:
    circuitbreaker:
      resilience4j:
        enabled: false   # sin el circuito automático de Spring Cloud: aquí los pones tú, con anotaciones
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
        read-timeout: 5s   # holgado a propósito: el límite de 1 s lo pone TimeLimiter en el tema 5
  kafka:
    bootstrap-servers: localhost:9092
    producer:
      value-serializer: org.springframework.kafka.support.serializer.JacksonJsonSerializer
      properties:
        spring.json.type.mapping: pedidoCreado:co.reparto.pedidos.evento.PedidoCreado,pedidoEntregado:co.reparto.pedidos.evento.PedidoEntregado

server:
  port: 8081

resilience4j:
  circuitbreaker:
    instances:
      conductores:
        sliding-window-size: 4
        minimum-number-of-calls: 4
        failure-rate-threshold: 50
        wait-duration-in-open-state: 10s
        permitted-number-of-calls-in-half-open-state: 2
        register-health-indicator: true
        ignore-exceptions:
          - org.springframework.web.client.HttpClientErrorException

management:
  endpoints:
    web:
      exposure:
        include: health,circuitbreakers,circuitbreakerevents
  endpoint:
    health:
      show-details: always
  health:
    circuitbreakers:
      enabled: true
```

</details>

```salida
$ curl -s -X PUT localhost:8081/pedidos/1/conductor/99 -w " -> HTTP %{http_code} en %{time_total}s\n"
{"detail":"No existe el conductor 99","status":404,"title":"Not Found"} -> HTTP 404 en 0.257158s

$ curl -s -X PUT localhost:8081/pedidos/1/conductor/1 -w " -> HTTP %{http_code} en %{time_total}s\n"
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1,"conductor":"Carlos Ruiz"} -> HTTP 200 en 0.083659s
```

Ahora el 404 llega como 404 y no cuenta para abrir el circuito: los errores 4xx son culpa de quien pregunta, no señal de que el otro servicio esté mal.

#### Comprueba que funciona

1. Aplica el ejemplo 1, reinicia `pedidos-service`, detén `conductores-service` y asigna. Debes ver: `"detail":"conductores-service no responde; intenta de nuevo en unos segundos"` y `HTTP 503`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Fallback», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sale un 500, revisa el fallback: debe ser público, llamarse igual que en `fallbackMethod` y recibir los mismos parámetros más la excepción. Si el conductor 99 sigue dando 503, el circuito quedó abierto por las pruebas anteriores: espera 10 segundos o reinicia `pedidos-service`.

### Tema 4: Retry con espera · Aplicación · 20 min

#### Explicación

**Qué es:** si llamas a alguien y suena ocupado, no te rindes: esperas un momento y marcas otra vez. **Retry** repite una llamada que falló, hasta un número máximo de intentos, esperando un tiempo entre uno y otro. Con **espera exponencial** (exponential backoff) cada pausa es más larga que la anterior.

**Para qué sirve:** muchas fallas duran un instante: un reinicio, un pico de carga, un paquete perdido. Si `conductores-service` responde 503 una vez y medio segundo después ya está bien, reintentar le evita al operador de Reparto un error que no era necesario.

**Cómo se hace:** anotas el método con `@Retry(name = "conductores")` y configuras `max-attempts`, `wait-duration` y `retry-exceptions` (solo errores 5xx y de conexión). Retry envuelve al Circuit Breaker, así que el `fallbackMethod` se muda a `@Retry`: si quedara en el circuito, Retry nunca vería la falla.

#### Ejemplos

```animacion
ms06-retry
```

**Ejemplo 1 · Tres intentos con medio segundo de espera**

Cambian `ConductoresRemotos.java` (`@Retry` y una línea de log por intento) y `application.yml` (bloque `retry` y los endpoints `retries` y `retryevents`).

`pedidos-service/src/main/java/co/reparto/pedidos/conductor/ConductoresRemotos.java` <!-- v4 -->

<details>
<summary>Red de seguridad: ver código completo (50 líneas)</summary>

```java
package co.reparto.pedidos.conductor;

import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.retry.annotation.Retry;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.server.ResponseStatusException;

/** Las llamadas a conductores-service, protegidas con Resilience4j. */
@Component
public class ConductoresRemotos {

    private static final Logger log = LoggerFactory.getLogger(ConductoresRemotos.class);

    private final ConductoresClient conductores;

    public ConductoresRemotos(ConductoresClient conductores) {
        this.conductores = conductores;
    }

    @Retry(name = "conductores", fallbackMethod = "sinConductores")
    @CircuitBreaker(name = "conductores")
    public Conductor buscar(long id) {
        log.info("Consultando el conductor {}", id);
        return conductores.buscar(id);
    }

    @CircuitBreaker(name = "conductores", fallbackMethod = "nombreNoDisponible")
    public String nombre(long id) {
        return conductores.buscar(id).nombre();
    }

    public Conductor sinConductores(long id, HttpClientErrorException.NotFound error) {
        throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el conductor " + id);
    }

    public Conductor sinConductores(long id, Throwable error) {
        log.warn("Fallback: no se pudo consultar el conductor {}: {}", id, error.toString());
        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "conductores-service no responde; intenta de nuevo en unos segundos");
    }

    public String nombreNoDisponible(long id, Throwable error) {
        log.warn("Fallback: nombre del conductor {} no disponible: {}", id, error.toString());
        return "(no disponible)";
    }
}
```

</details>

`pedidos-service/src/main/resources/application.yml` <!-- v3 -->

<details>
<summary>Red de seguridad: ver código completo (66 líneas)</summary>

```yaml
spring:
  application:
    name: pedidos-service
  cloud:
    circuitbreaker:
      resilience4j:
        enabled: false   # sin el circuito automático de Spring Cloud: aquí los pones tú, con anotaciones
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
        read-timeout: 5s   # holgado a propósito: el límite de 1 s lo pone TimeLimiter en el tema 5
  kafka:
    bootstrap-servers: localhost:9092
    producer:
      value-serializer: org.springframework.kafka.support.serializer.JacksonJsonSerializer
      properties:
        spring.json.type.mapping: pedidoCreado:co.reparto.pedidos.evento.PedidoCreado,pedidoEntregado:co.reparto.pedidos.evento.PedidoEntregado

server:
  port: 8081

resilience4j:
  circuitbreaker:
    instances:
      conductores:
        sliding-window-size: 4
        minimum-number-of-calls: 4
        failure-rate-threshold: 50
        wait-duration-in-open-state: 10s
        permitted-number-of-calls-in-half-open-state: 2
        register-health-indicator: true
        ignore-exceptions:
          - org.springframework.web.client.HttpClientErrorException
  retry:
    instances:
      conductores:
        max-attempts: 3
        wait-duration: 500ms
        retry-exceptions:
          - org.springframework.web.client.HttpServerErrorException
          - org.springframework.web.client.ResourceAccessException

management:
  endpoints:
    web:
      exposure:
        include: health,circuitbreakers,circuitbreakerevents,retries,retryevents
  endpoint:
    health:
      show-details: always
  health:
    circuitbreakers:
      enabled: true
```

</details>

Pide dos fallas y asigna una sola vez:

```salida
$ curl -s -X POST 'localhost:8082/caos?modo=falla&valor=2'
{"modo":"falla","valor":2}

$ curl -s -X PUT localhost:8081/pedidos/1/conductor/1 -w " -> HTTP %{http_code} en %{time_total}s\n"
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1,"conductor":"Carlos Ruiz"} -> HTTP 200 en 1.339675s
```

En la terminal de `pedidos-service`:

```salida
$ ./gradlew :pedidos-service:bootRun
2026-12-09T02:57:46.909-05:00  INFO 20727 --- [pedidos-service] [io-8081-exec-2] c.r.p.conductor.ConductoresRemotos       : Consultando el conductor 1
2026-12-09T02:57:47.549-05:00  INFO 20727 --- [pedidos-service] [io-8081-exec-2] c.r.p.conductor.ConductoresRemotos       : Consultando el conductor 1
2026-12-09T02:57:48.060-05:00  INFO 20727 --- [pedidos-service] [io-8081-exec-2] c.r.p.conductor.ConductoresRemotos       : Consultando el conductor 1
```

En la terminal de `conductores-service`:

```salida
$ ./gradlew :conductores-service:bootRun --args='--spring.profiles.active=caos'
2026-12-09T02:57:46.992-05:00  INFO 14637 --- [conductores-service] [o-8082-exec-10] co.reparto.conductores.caos.CaosFilter   : Petición 1: GET /conductores/1 -> 503 (caos)
2026-12-09T02:57:47.554-05:00  INFO 14637 --- [conductores-service] [io-8082-exec-9] co.reparto.conductores.caos.CaosFilter   : Petición 2: GET /conductores/1 -> 503 (caos)
2026-12-09T02:57:48.070-05:00  INFO 14637 --- [conductores-service] [io-8082-exec-1] co.reparto.conductores.caos.CaosFilter   : Petición 3: GET /conductores/1 -> 200
```

Un solo `curl`, tres llamadas: dos fallaron, la tercera salió bien y el cliente recibió su 200 sin enterarse, apenas un segundo más tarde.

**Ejemplo 2 · Espera exponencial**

Solo cambia el bloque `retry` de `application.yml`: cuatro intentos y cada espera es el doble de la anterior (0,5 s, 1 s, 2 s).

`pedidos-service/src/main/resources/application.yml` <!-- v4 -->

<details>
<summary>Red de seguridad: ver código completo (68 líneas)</summary>

```yaml
spring:
  application:
    name: pedidos-service
  cloud:
    circuitbreaker:
      resilience4j:
        enabled: false   # sin el circuito automático de Spring Cloud: aquí los pones tú, con anotaciones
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
        read-timeout: 5s   # holgado a propósito: el límite de 1 s lo pone TimeLimiter en el tema 5
  kafka:
    bootstrap-servers: localhost:9092
    producer:
      value-serializer: org.springframework.kafka.support.serializer.JacksonJsonSerializer
      properties:
        spring.json.type.mapping: pedidoCreado:co.reparto.pedidos.evento.PedidoCreado,pedidoEntregado:co.reparto.pedidos.evento.PedidoEntregado

server:
  port: 8081

resilience4j:
  circuitbreaker:
    instances:
      conductores:
        sliding-window-size: 4
        minimum-number-of-calls: 4
        failure-rate-threshold: 50
        wait-duration-in-open-state: 10s
        permitted-number-of-calls-in-half-open-state: 2
        register-health-indicator: true
        ignore-exceptions:
          - org.springframework.web.client.HttpClientErrorException
  retry:
    instances:
      conductores:
        max-attempts: 4
        wait-duration: 500ms
        enable-exponential-backoff: true
        exponential-backoff-multiplier: 2
        retry-exceptions:
          - org.springframework.web.client.HttpServerErrorException
          - org.springframework.web.client.ResourceAccessException

management:
  endpoints:
    web:
      exposure:
        include: health,circuitbreakers,circuitbreakerevents,retries,retryevents
  endpoint:
    health:
      show-details: always
  health:
    circuitbreakers:
      enabled: true
```

</details>

```salida
$ curl -s -X POST 'localhost:8082/caos?modo=falla&valor=3'
{"modo":"falla","valor":3}

$ curl -s -X PUT localhost:8081/pedidos/1/conductor/1 -w " -> HTTP %{http_code} en %{time_total}s\n"
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1,"conductor":"Carlos Ruiz"} -> HTTP 200 en 3.842750s
```

En la terminal de `conductores-service`:

```salida
$ ./gradlew :conductores-service:bootRun --args='--spring.profiles.active=caos'
2026-12-09T02:58:07.087-05:00  INFO 14637 --- [conductores-service] [io-8082-exec-3] co.reparto.conductores.caos.CaosFilter   : Petición 1: GET /conductores/1 -> 503 (caos)
2026-12-09T02:58:07.628-05:00  INFO 14637 --- [conductores-service] [io-8082-exec-5] co.reparto.conductores.caos.CaosFilter   : Petición 2: GET /conductores/1 -> 503 (caos)
2026-12-09T02:58:08.640-05:00  INFO 14637 --- [conductores-service] [io-8082-exec-6] co.reparto.conductores.caos.CaosFilter   : Petición 3: GET /conductores/1 -> 503 (caos)
2026-12-09T02:58:10.661-05:00  INFO 14637 --- [conductores-service] [io-8082-exec-7] co.reparto.conductores.caos.CaosFilter   : Petición 4: GET /conductores/1 -> 200
```

Mira las horas: entre la petición 1 y la 2 pasa medio segundo; entre la 2 y la 3, un segundo; entre la 3 y la 4, dos. Un servicio que se está recuperando recibe cada vez menos presión.

#### Comprueba que funciona

1. Mira la terminal de `conductores-service`. Debes ver: `Petición 1: GET /conductores/1 -> 503 (caos)`, `Petición 2: … -> 503 (caos)` y `Petición 3: … -> 200`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Retry con espera», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si llega una sola petición y responde 503, el `fallbackMethod` sigue en `@CircuitBreaker`: muévelo a `@Retry`. Si responde 503 al instante, el circuito quedó abierto por la prueba anterior: reinicia `pedidos-service`. Si no hay reintentos, revisa que las clases de `retry-exceptions` estén bien escritas.

### Tema 5: TimeLimiter · Aplicación · 20 min

#### Explicación

**Qué es:** cuando pides un domicilio y a los 40 minutos no llega, cancelas y resuelves con otra cosa. **TimeLimiter** le pone ese tope a una operación: si no termina en el tiempo fijado, la corta con una `TimeoutException`. Funciona sobre operaciones asíncronas, que en Java se representan con `CompletableFuture`.

**Para qué sirve:** un servicio lento hace más daño que uno caído, porque cada consulta de un pedido se queda esperando. Con un límite de 1 segundo, `GET /pedidos/1` responde rápido con `(no disponible)` aunque `conductores-service` tarde 3 segundos.

**Cómo se hace:** el método `nombre` pasa a devolver `CompletableFuture<String>` (con `supplyAsync`), lo anotas con `@TimeLimiter` y configuras `timeout-duration` en `application.yml`. El `fallbackMethod` queda en `@CircuitBreaker`, que envuelve al TimeLimiter: así responde tanto si se agota el tiempo como si el circuito está abierto. `PedidoService` espera el resultado con `join()`. La asignación sigue protegida por el `read-timeout` de `RestClient` del capítulo 2.

#### Ejemplos

```animacion
ms06-timelimiter
```

**Ejemplo 1 · Sin límite, la lentitud se contagia**

Con el código del tema 4, pon `conductores-service` en modo lento y consulta el pedido:

```salida
$ curl -s -X POST 'localhost:8082/caos?modo=lento&valor=3000'
{"modo":"lento","valor":3000}

$ curl -s localhost:8081/pedidos/1 -w " -> HTTP %{http_code} en %{time_total}s\n"
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1,"conductor":"Carlos Ruiz"} -> HTTP 200 en 3.273857s
```

`pedidos-service` tardó lo mismo que su vecino: más de 3 segundos para un dato de adorno.

**Ejemplo 2 · Un segundo como máximo**

Cambian `ConductoresRemotos.java` (método `nombre` y su fallback), `PedidoService.java` (`join()`) y `application.yml` (bloque `timelimiter`).

`pedidos-service/src/main/java/co/reparto/pedidos/conductor/ConductoresRemotos.java` <!-- v5 -->

<details>
<summary>Red de seguridad: ver código completo (53 líneas)</summary>

```java
package co.reparto.pedidos.conductor;

import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.retry.annotation.Retry;
import io.github.resilience4j.timelimiter.annotation.TimeLimiter;
import java.util.concurrent.CompletableFuture;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.server.ResponseStatusException;

/** Las llamadas a conductores-service, protegidas con Resilience4j. */
@Component
public class ConductoresRemotos {

    private static final Logger log = LoggerFactory.getLogger(ConductoresRemotos.class);

    private final ConductoresClient conductores;

    public ConductoresRemotos(ConductoresClient conductores) {
        this.conductores = conductores;
    }

    @Retry(name = "conductores", fallbackMethod = "sinConductores")
    @CircuitBreaker(name = "conductores")
    public Conductor buscar(long id) {
        log.info("Consultando el conductor {}", id);
        return conductores.buscar(id);
    }

    @TimeLimiter(name = "conductores")
    @CircuitBreaker(name = "conductores", fallbackMethod = "nombreNoDisponible")
    public CompletableFuture<String> nombre(long id) {
        return CompletableFuture.supplyAsync(() -> conductores.buscar(id).nombre());
    }

    public Conductor sinConductores(long id, HttpClientErrorException.NotFound error) {
        throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el conductor " + id);
    }

    public Conductor sinConductores(long id, Throwable error) {
        log.warn("Fallback: no se pudo consultar el conductor {}: {}", id, error.toString());
        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "conductores-service no responde; intenta de nuevo en unos segundos");
    }

    public CompletableFuture<String> nombreNoDisponible(long id, Throwable error) {
        log.warn("Fallback: nombre del conductor {} no disponible: {}", id, error.toString());
        return CompletableFuture.completedFuture("(no disponible)");
    }
}
```

</details>

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidoService.java` <!-- v3 -->

<details>
<summary>Red de seguridad: ver código completo (77 líneas)</summary>

```java
package co.reparto.pedidos.pedido;

import co.reparto.pedidos.conductor.Conductor;
import co.reparto.pedidos.conductor.ConductoresRemotos;
import co.reparto.pedidos.evento.PedidoCreado;
import co.reparto.pedidos.evento.PedidoEntregado;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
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
    private final ConductoresRemotos conductores;
    private final ApplicationEventPublisher eventos;

    public PedidoService(PedidoRepository repositorio, ConductoresRemotos conductores,
            ApplicationEventPublisher eventos) {
        this.repositorio = repositorio;
        this.conductores = conductores;
        this.eventos = eventos;
    }

    @Transactional
    public PedidoRespuesta crear(CrearPedidoRequest datos) {
        Pedido pedido = repositorio.save(new Pedido(datos.cliente(), datos.direccion(), datos.valor()));
        // Publica evento de dominio tras guardar sin acoplar lógica secundaria en crear()
        eventos.publishEvent(new PedidoCreado(pedido.getId(), pedido.getCliente(), pedido.getDireccion(), pedido.getValor()));
        return PedidoRespuesta.desde(pedido);
    }

    @Transactional
    public PedidoRespuesta asignar(long id, long conductorId) {
        Pedido pedido = buscarEntidad(id);
        Conductor conductor = conductores.buscar(conductorId);
        pedido.asignar(conductor.id());
        log.info("Pedido {} asignado a {}", id, conductor.nombre());
        return PedidoRespuesta.desde(pedido, conductor.nombre());
    }

    @Transactional
    public PedidoRespuesta entregar(long id) {
        Pedido pedido = buscarEntidad(id);
        pedido.entregar();
        // Emite evento de entrega para auditoría y notificaciones desacopladas
        eventos.publishEvent(new PedidoEntregado(pedido.getId(), pedido.getConductorId()));
        return PedidoRespuesta.desde(pedido);
    }

    public List<PedidoRespuesta> listar() {
        return repositorio.findAll(Sort.by("id")).stream()
                .map(PedidoRespuesta::desde)
                .toList();
    }

    public PedidoRespuesta buscar(long id) {
        Pedido pedido = buscarEntidad(id);
        // Solo llama a conductores si el pedido ya tiene uno; si falla, responde el fallback
        String conductor = pedido.getConductorId() == null ? null : conductores.nombre(pedido.getConductorId()).join();
        return PedidoRespuesta.desde(pedido, conductor);
    }

    private Pedido buscarEntidad(long id) {
        return repositorio.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el pedido " + id));
    }
}
```

</details>

`pedidos-service/src/main/resources/application.yml` <!-- v5 -->

<details>
<summary>Red de seguridad: ver código completo (73 líneas)</summary>

```yaml
spring:
  application:
    name: pedidos-service
  cloud:
    circuitbreaker:
      resilience4j:
        enabled: false   # sin el circuito automático de Spring Cloud: aquí los pones tú, con anotaciones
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
        read-timeout: 5s   # holgado a propósito: el límite de 1 s lo pone TimeLimiter en el tema 5
  kafka:
    bootstrap-servers: localhost:9092
    producer:
      value-serializer: org.springframework.kafka.support.serializer.JacksonJsonSerializer
      properties:
        spring.json.type.mapping: pedidoCreado:co.reparto.pedidos.evento.PedidoCreado,pedidoEntregado:co.reparto.pedidos.evento.PedidoEntregado

server:
  port: 8081

resilience4j:
  circuitbreaker:
    instances:
      conductores:
        sliding-window-size: 4
        minimum-number-of-calls: 4
        failure-rate-threshold: 50
        wait-duration-in-open-state: 10s
        permitted-number-of-calls-in-half-open-state: 2
        register-health-indicator: true
        ignore-exceptions:
          - org.springframework.web.client.HttpClientErrorException
  retry:
    instances:
      conductores:
        max-attempts: 4
        wait-duration: 500ms
        enable-exponential-backoff: true
        exponential-backoff-multiplier: 2
        retry-exceptions:
          - org.springframework.web.client.HttpServerErrorException
          - org.springframework.web.client.ResourceAccessException
  timelimiter:
    instances:
      conductores:
        timeout-duration: 1s
        cancel-running-future: true

management:
  endpoints:
    web:
      exposure:
        include: health,circuitbreakers,circuitbreakerevents,retries,retryevents
  endpoint:
    health:
      show-details: always
  health:
    circuitbreakers:
      enabled: true
```

</details>

```salida
$ curl -s localhost:8081/pedidos/1 -w " -> HTTP %{http_code} en %{time_total}s\n"
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1,"conductor":"(no disponible)"} -> HTTP 200 en 1.303293s
```

En la terminal de `pedidos-service`:

```salida
$ ./gradlew :pedidos-service:bootRun
2026-12-09T02:58:35.326-05:00  WARN 23686 --- [pedidos-service] [pool-3-thread-1] c.r.p.conductor.ConductoresRemotos       : Fallback: nombre del conductor 1 no disponible: java.util.concurrent.TimeoutException: TimeLimiter 'conductores' recorded a timeout exception.
```

Al segundo, TimeLimiter cortó la espera y el fallback completó la respuesta. `cancel-running-future: true` cancela además la tarea que seguía esperando.

#### Comprueba que funciona

1. Con el código del tema 4, ejecuta `curl -s -X POST 'localhost:8082/caos?modo=lento&valor=3000'` y consulta `localhost:8081/pedidos/1` con `-w`. Debes ver: `"conductor":"Carlos Ruiz"` y un tiempo de más de 3 segundos.
2. Aplica el ejemplo 2, reinicia `pedidos-service` y repite la consulta. Debes ver: `"conductor":"(no disponible)"` y un tiempo cercano a 1 segundo.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «TimeLimiter», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `PedidoService` no compila, falta el `.join()` después de `conductores.nombre(...)`. Si sigue tardando 3 segundos, el nombre de la instancia en `@TimeLimiter` no es `conductores` o no reiniciaste `pedidos-service`. Si responde enseguida con el conductor, el modo lento no está activo: repite el `POST /caos`.

### Tema 6: Bulkhead · Integración · 20 min

#### Explicación

**Qué es:** un barco está dividido en compartimentos cerrados (mamparos, *bulkheads*): si uno se inunda, el agua no pasa a los demás y el barco sigue a flote. En software, **Bulkhead** limita cuántas llamadas simultáneas pueden ir a un mismo destino; las que sobran se rechazan de inmediato con `BulkheadFullException`.

**Para qué sirve:** `pedidos-service` tiene un número limitado de hilos. Si `conductores-service` se pone lento y todas las peticiones se quedan esperándolo, tampoco se pueden crear ni listar pedidos. Con un tope de 2 llamadas simultáneas, el resto del servicio sigue libre.

**Cómo se hace:** agregas la dependencia `resilience4j-bulkhead`, anotas `buscar` con `@Bulkhead(name = "conductores")` y configuras `max-concurrent-calls` y `max-wait-duration`. Un fallback específico para `BulkheadFullException` responde «está ocupado», y esa excepción se agrega a `ignore-exceptions` para que un rechazo propio no abra el circuito.

#### Ejemplos

```animacion
ms06-bulkhead
```

**Ejemplo 1 · Solo dos llamadas a la vez**

Cambian `build.gradle.kts`, `ConductoresRemotos.java` y `application.yml`.

`pedidos-service/build.gradle.kts` <!-- v2 -->

<details>
<summary>Red de seguridad: ver código completo (48 líneas)</summary>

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

extra["springCloudVersion"] = "2026.0.0"

dependencies {
	implementation("org.springframework.boot:spring-boot-starter-actuator")
	implementation("org.springframework.boot:spring-boot-starter-aspectj")
	implementation("org.springframework.boot:spring-boot-starter-data-jpa")
	implementation("org.springframework.boot:spring-boot-starter-flyway")
	implementation("org.springframework.boot:spring-boot-starter-kafka")
	implementation("org.springframework.boot:spring-boot-starter-restclient")
	implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	implementation("org.flywaydb:flyway-database-postgresql")
	implementation("org.springframework.cloud:spring-cloud-starter-circuitbreaker-resilience4j")
	// Módulo de mamparos para acotar llamadas concurrentes y aislar hilos del servidor
	implementation("io.github.resilience4j:resilience4j-bulkhead")
	runtimeOnly("org.postgresql:postgresql")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

dependencyManagement {
	imports {
		mavenBom("org.springframework.cloud:spring-cloud-dependencies:${property("springCloudVersion")}")
	}
}

tasks.withType<Test> {
	useJUnitPlatform()
}
```

</details>

`pedidos-service/src/main/java/co/reparto/pedidos/conductor/ConductoresRemotos.java` <!-- v6 -->

<details>
<summary>Red de seguridad: ver código completo (62 líneas)</summary>

```java
package co.reparto.pedidos.conductor;

import io.github.resilience4j.bulkhead.BulkheadFullException;
import io.github.resilience4j.bulkhead.annotation.Bulkhead;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.retry.annotation.Retry;
import io.github.resilience4j.timelimiter.annotation.TimeLimiter;
import java.util.concurrent.CompletableFuture;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.server.ResponseStatusException;

/** Las llamadas a conductores-service, protegidas con Resilience4j. */
@Component
public class ConductoresRemotos {

    private static final Logger log = LoggerFactory.getLogger(ConductoresRemotos.class);

    private final ConductoresClient conductores;

    public ConductoresRemotos(ConductoresClient conductores) {
        this.conductores = conductores;
    }

    @Retry(name = "conductores", fallbackMethod = "sinConductores")
    @CircuitBreaker(name = "conductores")
    @Bulkhead(name = "conductores")
    public Conductor buscar(long id) {
        log.info("Consultando el conductor {}", id);
        return conductores.buscar(id);
    }

    @TimeLimiter(name = "conductores")
    @CircuitBreaker(name = "conductores", fallbackMethod = "nombreNoDisponible")
    public CompletableFuture<String> nombre(long id) {
        return CompletableFuture.supplyAsync(() -> conductores.buscar(id).nombre());
    }

    public Conductor sinConductores(long id, HttpClientErrorException.NotFound error) {
        throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el conductor " + id);
    }

    public Conductor sinConductores(long id, BulkheadFullException error) {
        log.warn("Fallback: conductores-service ya tiene 2 consultas en curso; se rechaza el conductor {}", id);
        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "conductores-service está ocupado; intenta de nuevo en unos segundos");
    }

    public Conductor sinConductores(long id, Throwable error) {
        log.warn("Fallback: no se pudo consultar el conductor {}: {}", id, error.toString());
        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "conductores-service no responde; intenta de nuevo en unos segundos");
    }

    public CompletableFuture<String> nombreNoDisponible(long id, Throwable error) {
        log.warn("Fallback: nombre del conductor {} no disponible: {}", id, error.toString());
        return CompletableFuture.completedFuture("(no disponible)");
    }
}
```

</details>

`pedidos-service/src/main/resources/application.yml` <!-- v6 -->

<details>
<summary>Red de seguridad: ver código completo (79 líneas)</summary>

```yaml
spring:
  application:
    name: pedidos-service
  cloud:
    circuitbreaker:
      resilience4j:
        enabled: false   # sin el circuito automático de Spring Cloud: aquí los pones tú, con anotaciones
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
        read-timeout: 5s   # holgado a propósito: el límite de 1 s lo pone TimeLimiter en el tema 5
  kafka:
    bootstrap-servers: localhost:9092
    producer:
      value-serializer: org.springframework.kafka.support.serializer.JacksonJsonSerializer
      properties:
        spring.json.type.mapping: pedidoCreado:co.reparto.pedidos.evento.PedidoCreado,pedidoEntregado:co.reparto.pedidos.evento.PedidoEntregado

server:
  port: 8081

resilience4j:
  circuitbreaker:
    instances:
      conductores:
        sliding-window-size: 4
        minimum-number-of-calls: 4
        failure-rate-threshold: 50
        wait-duration-in-open-state: 10s
        permitted-number-of-calls-in-half-open-state: 2
        register-health-indicator: true
        ignore-exceptions:
          - org.springframework.web.client.HttpClientErrorException
          - io.github.resilience4j.bulkhead.BulkheadFullException
  retry:
    instances:
      conductores:
        max-attempts: 4
        wait-duration: 500ms
        enable-exponential-backoff: true
        exponential-backoff-multiplier: 2
        retry-exceptions:
          - org.springframework.web.client.HttpServerErrorException
          - org.springframework.web.client.ResourceAccessException
  timelimiter:
    instances:
      conductores:
        timeout-duration: 1s
        cancel-running-future: true
  bulkhead:
    instances:
      conductores:
        max-concurrent-calls: 2
        max-wait-duration: 0

management:
  endpoints:
    web:
      exposure:
        include: health,circuitbreakers,circuitbreakerevents,retries,retryevents
  endpoint:
    health:
      show-details: always
  health:
    circuitbreakers:
      enabled: true
```

</details>

Con `conductores-service` tardando 2 segundos por respuesta y cuatro pedidos creados, lanza cuatro asignaciones al mismo tiempo (el `&` las deja en segundo plano):

```salida
$ curl -s -X POST 'localhost:8082/caos?modo=lento&valor=2000'
{"modo":"lento","valor":2000}

$ for i in 1 2 3 4; do curl -s -X PUT localhost:8081/pedidos/$i/conductor/1 -w " -> HTTP %{http_code} en %{time_total}s\n" & done; wait
{"detail":"conductores-service está ocupado; intenta de nuevo en unos segundos","status":503,"title":"Service Unavailable"} -> HTTP 503 en 0.188886s
{"detail":"conductores-service está ocupado; intenta de nuevo en unos segundos","status":503,"title":"Service Unavailable"} -> HTTP 503 en 0.185952s
{"id":3,"cliente":"Cliente 3","direccion":"Calle 3 # 10-20","valor":12000,"estado":"ASIGNADO","conductorId":1,"conductor":"Carlos Ruiz"} -> HTTP 200 en 2.349424s
{"id":4,"cliente":"Cliente 4","direccion":"Calle 4 # 10-20","valor":12000,"estado":"ASIGNADO","conductorId":1,"conductor":"Carlos Ruiz"} -> HTTP 200 en 2.342966s

$ curl -s localhost:8081/actuator/circuitbreakers
{"circuitBreakers":{"conductores":{"bufferedCalls":2,"failedCalls":0,"failureRate":"-1.0%","failureRateThreshold":"50.0%","notPermittedCalls":0,"slowCallRate":"-1.0%","slowCallRateThreshold":"100.0%","slowCalls":0,"slowFailedCalls":0,"state":"CLOSED"}}}
```

En la terminal de `pedidos-service`:

```salida
$ ./gradlew :pedidos-service:bootRun
2026-12-09T02:58:52.989-05:00  WARN 25060 --- [pedidos-service] [io-8081-exec-5] c.r.p.conductor.ConductoresRemotos       : Fallback: conductores-service ya tiene 2 consultas en curso; se rechaza el conductor 1
2026-12-09T02:58:52.989-05:00  WARN 25060 --- [pedidos-service] [io-8081-exec-3] c.r.p.conductor.ConductoresRemotos       : Fallback: conductores-service ya tiene 2 consultas en curso; se rechaza el conductor 1
```

Dos asignaciones entraron y esperaron sus 2 segundos; las otras dos fueron rechazadas en menos de medio segundo, sin ocupar un hilo. El circuito sigue en `CLOSED` con cero fallas: los rechazos del Bulkhead no cuentan.

#### Comprueba que funciona

1. Aplica el ejemplo 1, reinicia `pedidos-service`, crea pedidos hasta tener cuatro y ejecuta `curl -s -X POST 'localhost:8082/caos?modo=lento&valor=2000'`. Debes ver: `{"modo":"lento","valor":2000}`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Bulkhead», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si no compila porque no encuentra `BulkheadFullException`, falta `resilience4j-bulkhead` en `build.gradle.kts`. Si las cuatro dan 200, las lanzaste una tras otra: revisa el `&` antes de `done`. Si alguna da 404, ese pedido no existe: créalo con `POST /pedidos`.

### Tema 7: El error más común: reintentos que tumban al servicio que ya estaba mal · Integración · 20 min

#### Explicación

**Qué es:** cuando un ascensor se demora, hundir el botón veinte veces no lo hace llegar antes. Con los servicios pasa algo peor: si cada cliente reintenta enseguida y sin límite, un servicio que ya estaba mal recibe varias veces más carga justo cuando menos puede atenderla. Se llama **tormenta de reintentos** (retry storm).

**Para qué sirve:** reconocerla evita convertir una falla corta en una caída larga. Si `conductores-service` falla y `pedidos-service` reintenta cinco veces cada asignación, diez asignaciones se vuelven cincuenta peticiones contra un servicio que no puede con una.

**Cómo se hace:** provocas el error dejando solo `@Retry` con cinco intentos casi sin espera y cuentas las peticiones en el log de `conductores-service`. Lo arreglas con la configuración del tema 6: pocos intentos, espera exponencial, reintentar solo errores 5xx y de conexión, y el Circuit Breaker por dentro para cortar del todo.

#### Ejemplos

```animacion
ms06-error-reintentos
```

**Ejemplo 1 · El error: cinco intentos seguidos y sin circuito**

Así queda el código cuando alguien «arregla» los 503 subiendo los reintentos y quitando el resto:

`pedidos-service/src/main/java/co/reparto/pedidos/conductor/ConductoresRemotos.java` <!-- v7 -->

```java
package co.reparto.pedidos.conductor;

import io.github.resilience4j.retry.annotation.Retry;
import java.util.concurrent.CompletableFuture;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/** Así NO: reintentos sin espera y sin Circuit Breaker. */
@Component
public class ConductoresRemotos {

    private static final Logger log = LoggerFactory.getLogger(ConductoresRemotos.class);

    private final ConductoresClient conductores;

    public ConductoresRemotos(ConductoresClient conductores) {
        this.conductores = conductores;
    }

    @Retry(name = "conductores", fallbackMethod = "sinConductores")
    public Conductor buscar(long id) {
        log.info("Consultando el conductor {}", id);
        return conductores.buscar(id);
    }

    public CompletableFuture<String> nombre(long id) {
        return CompletableFuture.completedFuture(conductores.buscar(id).nombre());
    }

    public Conductor sinConductores(long id, Throwable error) {
        log.warn("Fallback: no se pudo consultar el conductor {}: {}", id, error.toString());
        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "conductores-service no responde; intenta de nuevo en unos segundos");
    }
}
```

`pedidos-service/src/main/resources/application.yml` <!-- v7 -->

<details>
<summary>Red de seguridad: ver código completo (52 líneas)</summary>

```yaml
spring:
  application:
    name: pedidos-service
  cloud:
    circuitbreaker:
      resilience4j:
        enabled: false   # sin el circuito automático de Spring Cloud: aquí los pones tú, con anotaciones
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
        read-timeout: 5s   # holgado a propósito: el límite de 1 s lo pone TimeLimiter en el tema 5
  kafka:
    bootstrap-servers: localhost:9092
    producer:
      value-serializer: org.springframework.kafka.support.serializer.JacksonJsonSerializer
      properties:
        spring.json.type.mapping: pedidoCreado:co.reparto.pedidos.evento.PedidoCreado,pedidoEntregado:co.reparto.pedidos.evento.PedidoEntregado

server:
  port: 8081

resilience4j:
  retry:
    instances:
      conductores:
        max-attempts: 5
        wait-duration: 10ms

management:
  endpoints:
    web:
      exposure:
        include: health,circuitbreakers,circuitbreakerevents,retries,retryevents
  endpoint:
    health:
      show-details: always
  health:
    circuitbreakers:
      enabled: true
```

</details>

Con `conductores-service` fallando siempre (`valor=0`), diez asignaciones:

```salida
$ curl -s -X POST 'localhost:8082/caos?modo=falla&valor=0'
{"modo":"falla","valor":0}

$ for i in $(seq 1 10); do curl -s -o /dev/null -X PUT localhost:8081/pedidos/1/conductor/1 -w '%{http_code} '; done; echo
503 503 503 503 503 503 503 503 503 503 
```

En la terminal de `conductores-service`, las dos últimas líneas:

```salida
$ ./gradlew :conductores-service:bootRun --args='--spring.profiles.active=caos'
2026-12-09T02:59:15.924-05:00  INFO 14637 --- [conductores-service] [io-8082-exec-6] co.reparto.conductores.caos.CaosFilter   : Petición 49: GET /conductores/1 -> 503 (caos)
2026-12-09T02:59:15.943-05:00  INFO 14637 --- [conductores-service] [io-8082-exec-7] co.reparto.conductores.caos.CaosFilter   : Petición 50: GET /conductores/1 -> 503 (caos)
```

Diez asignaciones, cincuenta peticiones. El cliente recibió los mismos diez 503 y el servicio enfermo recibió cinco veces más trabajo.

**Ejemplo 2 · El arreglo: pocos intentos, espera y circuito**

Vuelve a dejar `ConductoresRemotos.java` y `application.yml` como en el tema 6 (`build.gradle.kts` no cambió) y repite la prueba:

```salida
$ curl -s -X POST 'localhost:8082/caos?modo=falla&valor=0'
{"modo":"falla","valor":0}

$ for i in $(seq 1 10); do curl -s -o /dev/null -X PUT localhost:8081/pedidos/1/conductor/1 -w '%{http_code} '; done; echo
503 503 503 503 503 503 503 503 503 503 
```

En la terminal de `conductores-service`, todo lo que llegó:

```salida
$ ./gradlew :conductores-service:bootRun --args='--spring.profiles.active=caos'
2026-12-09T02:59:33.519-05:00  INFO 14637 --- [conductores-service] [io-8082-exec-9] co.reparto.conductores.caos.CaosFilter   : Petición 1: GET /conductores/1 -> 503 (caos)
2026-12-09T02:59:34.060-05:00  INFO 14637 --- [conductores-service] [io-8082-exec-1] co.reparto.conductores.caos.CaosFilter   : Petición 2: GET /conductores/1 -> 503 (caos)
2026-12-09T02:59:35.072-05:00  INFO 14637 --- [conductores-service] [io-8082-exec-2] co.reparto.conductores.caos.CaosFilter   : Petición 3: GET /conductores/1 -> 503 (caos)
2026-12-09T02:59:37.083-05:00  INFO 14637 --- [conductores-service] [io-8082-exec-3] co.reparto.conductores.caos.CaosFilter   : Petición 4: GET /conductores/1 -> 503 (caos)
```

Y cuando `conductores-service` se recupera, a los 10 segundos todo vuelve solo a la normalidad:

```salida
$ curl -s -X POST 'localhost:8082/caos?modo=normal'
{"modo":"normal","valor":0}

$ curl -s -X PUT localhost:8081/pedidos/1/conductor/1 -w " -> HTTP %{http_code} en %{time_total}s\n"
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1,"conductor":"Carlos Ruiz"} -> HTTP 200 en 0.436540s
```

Solo cuatro peticiones, cada una más espaciada. A la cuarta falla el circuito se abrió y las otras nueve asignaciones respondieron 503 al instante, sin tocar a `conductores-service`: `CallNotPermittedException` no está en `retry-exceptions`, así que no se reintenta.

#### Comprueba que funciona

1. Aplica el ejemplo 1, reinicia `pedidos-service`, ejecuta `curl -s -X POST 'localhost:8082/caos?modo=falla&valor=0'` y el `for` de diez asignaciones. Debes ver: diez veces `503` y, en la terminal de `conductores-service`, `Petición 50: GET /conductores/1 -> 503 (caos)`.
2. Aplica el arreglo, reinicia `pedidos-service`, repite el `POST /caos` y el `for`. Debes ver: diez veces `503` y, en `conductores-service`, la última línea `Petición 4: GET /conductores/1 -> 503 (caos)`.
3. Ejecuta `curl -s -X POST 'localhost:8082/caos?modo=normal'`, espera 10 segundos y asigna. Debes ver: `{"modo":"normal","valor":0}` y después `"estado":"ASIGNADO"` con `HTTP 200`.

**Rompe y comprueba · 2 min:** activa fallos en `POST localhost:8082/caos?modo=falla&valor=0` y lanza diez asignaciones seguidas. Observarás cómo se dispara el breaker evitando seguir golpeando un servicio caído; luego desactiva el caos.

**Si no ves eso:** si el contador no empieza en 1, no repetiste el `POST /caos` (cada cambio de modo lo reinicia). Si con el arreglo llegan más de cuatro peticiones, `retry-exceptions` quedó vacío y se está reintentando también `CallNotPermittedException`. Si el paso 3 da 503, el circuito sigue abierto: espera los 10 segundos completos.


## Autoevaluación del capítulo

```practica
id: ms6-circuit
pregunta: ¿Qué hace un Circuit Breaker (cortacircuitos)?
opciones:
- Acelera la base de datos
- [x] Deja de llamar a un servicio que está fallando, para no arrastrar la caída, y lo reintenta después
- Cifra las peticiones
- Reinicia el servidor
pista: Como el breaker eléctrico: corta para proteger.
paso: Seguir llamando a un servicio caído agota recursos y propaga el fallo.
paso: El circuit breaker "abre" y corta las llamadas hasta que se recupere.
```

```practica
id: ms6-timeout
pregunta: ¿Por qué toda llamada entre servicios necesita timeout?
opciones:
- Para ir más rápido
- [x] Para no quedar bloqueada indefinidamente si el otro no responde
- Porque lo exige Java
- Para usar menos CPU
pista: La espera infinita agota los hilos.
paso: Sin timeout, una llamada lenta bloquea un hilo sin fin.
paso: El timeout la corta y permite aplicar el plan B (reintento, fallback).
```
