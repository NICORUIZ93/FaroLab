# Módulo 9: Clientes HTTP y caché

**Objetivo:** llamar a otro servicio por HTTP con `RestClient`, ponerle límites de tiempo, reintentar cuando falla con `@Retryable` de Spring Framework 7, guardar las respuestas en caché con `@Cacheable` y `@CacheEvict`, mover esa caché a Redis en Docker y reconocer el error del timeout que nunca llega.

**Punto de partida:** si vienes del capítulo 8, sigue con tu proyecto. Si empiezas aquí, descarga [`reparto-api-cap8.zip`](/starters/reparto-api-cap8.zip) (el proyecto tal como queda al final del capítulo 8, compilado y comprobado), descomprímelo con `unzip reparto-api-cap8.zip -d ~` y entra con `cd ~/reparto-api`. Necesitas JDK 25 (capítulo 0, tema 1) y Docker abierto (capítulo 3).

**Para practicar:** el proyecto `reparto-api` del capítulo 8 y una carpeta nueva, `servicio-zonas`, al lado de `reparto-api`. Necesitas tres terminales: una para el servicio de zonas, otra para `./gradlew bootRun` y otra para los `curl`. Cuando un ejemplo dice `java ServicioZonas.java lento 5`, detén el servicio con Ctrl+C y vuelve a arrancarlo así.

**Vienes de:** [Módulo 8: AOP, eventos y tareas programadas](/curso/spring-boot/8).

**Sigues con:** [Módulo 10: Concurrencia](/curso/spring-boot/10).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 5 min

#### Explicación

La tarifa de `reparto-api` depende solo de los kilómetros. Pero la empresa cobra un recargo según la zona de la ciudad, y esa información la tiene **otro** sistema: el servicio de zonas. En este capítulo `reparto-api` aprende a preguntarle por HTTP, a no quedarse esperando para siempre, a reintentar y a recordar las respuestas en una caché.

```mermaid
flowchart LR
    curl["curl /tarifas"] --> tarifa["TarifaController"]
    tarifa --> cliente["ZonaClient<br/>RestClient (nuevo)"]
    cliente -->|"caché (nuevo)"| redis[("Redis<br/>(nuevo)")]
    cliente -->|"HTTP :9090"| zonas["servicio de zonas<br/>(nuevo)"]
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class cliente,redis,zonas nuevo
```

#### Ejemplos

```animacion
sb09-donde-estamos
```

**Ejemplo 1 · El punto de partida**

Con el código del capítulo 8, la tarifa de 5 km:

```salida
$ curl -s -u operador:operador123 "localhost:8080/tarifas?km=5"
{"km":5,"valor":9000,"minutosMaximos":60}
```

5000 + 5 × 800 = 9000, igual en Chapinero que en Kennedy. Al final del tema 2, la zona cambiará el valor.

**Ejemplo 2 · El servicio de zonas**

Para practicar sin internet, el «otro sistema» es un programa de Java de un solo archivo que usa el servidor HTTP que trae el JDK. Créalo en la carpeta `servicio-zonas`, al lado de `reparto-api`. No hace falta entenderlo por dentro: responde `GET /zonas/{barrio}` en el puerto 9090.

`servicio-zonas/ServicioZonas.java`

<details>
<summary>Red de seguridad: ver código completo (58 líneas)</summary>

```java
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Servicio de zonas de mentira para practicar con RestClient (puerto 9090).
 *   java ServicioZonas.java            responde enseguida
 *   java ServicioZonas.java lento 5    tarda 5 segundos en cada respuesta
 *   java ServicioZonas.java falla 2    las 2 primeras peticiones responden 503
 */
void main(String[] args) throws Exception {
    String modo = args.length > 0 ? args[0] : "normal";
    int valor = args.length > 1 ? Integer.parseInt(args[1]) : 0;
    Map<String, String> zonas = Map.of(
            "Chapinero", "{\"barrio\":\"Chapinero\",\"zona\":\"NORTE\",\"recargo\":2000}",
            "Kennedy", "{\"barrio\":\"Kennedy\",\"zona\":\"SUR\",\"recargo\":3000}",
            "Teusaquillo", "{\"barrio\":\"Teusaquillo\",\"zona\":\"CENTRO\",\"recargo\":1000}");
    AtomicInteger peticiones = new AtomicInteger();

    HttpServer servidor = HttpServer.create(new InetSocketAddress(9090), 0);
    servidor.createContext("/zonas", intercambio -> {
        int n = peticiones.incrementAndGet();
        String barrio = URLDecoder.decode(intercambio.getRequestURI().getPath().substring("/zonas/".length()),
                StandardCharsets.UTF_8);
        if (modo.equals("lento")) {
            try {
                Thread.sleep(valor * 1000L);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }
        int estado;
        String cuerpo;
        if (modo.equals("falla") && n <= valor) {
            estado = 503;
            cuerpo = "{\"error\":\"servicio ocupado\"}";
        } else if (zonas.containsKey(barrio)) {
            estado = 200;
            cuerpo = zonas.get(barrio);
        } else {
            estado = 404;
            cuerpo = "{\"error\":\"barrio desconocido\"}";
        }
        System.out.println("Petición " + n + ": GET /zonas/" + barrio + " -> " + estado);
        byte[] bytes = cuerpo.getBytes(StandardCharsets.UTF_8);
        intercambio.getResponseHeaders().add("Content-Type", "application/json");
        intercambio.sendResponseHeaders(estado, bytes.length);
        intercambio.getResponseBody().write(bytes);
        intercambio.close();
    });
    servidor.setExecutor(Executors.newVirtualThreadPerTaskExecutor()); // atiende varias peticiones a la vez
    servidor.start();
    System.out.println("Servicio de zonas escuchando en el puerto 9090 (modo " + modo + ")");
}
```

</details>

```salida
$ java ServicioZonas.java
Servicio de zonas escuchando en el puerto 9090 (modo normal)
Petición 1: GET /zonas/Chapinero -> 200
```

```salida
$ curl -s localhost:9090/zonas/Chapinero
{"barrio":"Chapinero","zona":"NORTE","recargo":2000}
```

En una terminal, `java ServicioZonas.java` lo arranca (desde la carpeta `servicio-zonas`); en otra, `curl` le pregunta. Responde JSON y escribe en su terminal cada petición que recibe: eso te dirá, en los temas siguientes, cuántas veces lo llamó `reparto-api`.

#### Comprueba que funciona

1. Arranca el proyecto del capítulo 8 con `./gradlew bootRun --args='--spring.profiles.active=dev'` y espera la línea de arranque. Debes ver: `Started RepartoApiApplication`.
2. En otra terminal, pide `curl -s -u operador:operador123 "localhost:8080/tarifas?km=5"`. Debes ver: `{"km":5,"valor":9000,"minutosMaximos":60}`.
3. En una tercera terminal, desde la carpeta `servicio-zonas`, ejecuta `java ServicioZonas.java` y luego `curl -s localhost:9090/zonas/Chapinero`. Debes ver: `Servicio de zonas escuchando en el puerto 9090 (modo normal)` y `{"barrio":"Chapinero","zona":"NORTE","recargo":2000}`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `java ServicioZonas.java` dice `Address already in use`, otro programa usa el puerto 9090 → ciérralo o detén el servicio anterior con Ctrl+C. Si la tarifa responde `401`, te faltó `-u operador:operador123`.

### Tema 2: RestClient · Fundamentos · 20 min

#### Explicación

**Qué es:** para pedir un dato a otra empresa, llamas por teléfono, dices qué necesitas y anotas la respuesta. **`RestClient`** es el teléfono de Spring para HTTP: armas la petición (`get()`, `uri(...)`), la envías (`retrieve()`) y conviertes el JSON de la respuesta en un objeto de Java (`body(Zona.class)`).

**Para qué sirve:** `reparto-api` necesita el recargo de cada barrio, y ese dato vive en el servicio de zonas. Sin un cliente HTTP tendrías que copiar la tabla de zonas y mantenerla a mano en dos lugares.

**Cómo se hace:** agregas `spring-boot-starter-restclient`, pones la URL del servicio en `RepartoProperties`, creas `ZonaClient` con el `RestClient.Builder` que Spring te inyecta, y `TarifaController` suma el recargo de la zona.

#### Ejemplos

```animacion
sb09-restclient
```

**Ejemplo 1 · La tarifa con el recargo de la zona**

Cambian `build.gradle.kts` (una dependencia), `RepartoProperties.java` (el campo `zonasUrl`), `application.yml` (`zonas-url`) y `TarifaController.java`. `Zona` y `ZonaClient` son nuevos.

`build.gradle.kts`

<details>
<summary>Red de seguridad: ver código completo (56 líneas)</summary>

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
		// Fija Java 25 para garantizar compilación reproducible en cualquier equipo
		languageVersion = JavaLanguageVersion.of(25)
	}
}

repositories {
	mavenCentral()
}

dependencies {
	implementation("org.springframework.boot:spring-boot-starter-actuator")
	implementation("org.springframework.boot:spring-boot-starter-aspectj")
	// Agrega RestClient para consumir APIs HTTP externas sin dependencias reactivas
	implementation("org.springframework.boot:spring-boot-starter-restclient")
	implementation("org.springframework.boot:spring-boot-starter-data-jpa")
	implementation("org.springframework.boot:spring-boot-starter-flyway")
	implementation("org.springframework.boot:spring-boot-starter-jdbc")
	implementation("org.springframework.boot:spring-boot-starter-security")
	implementation("org.springframework.boot:spring-boot-starter-security-oauth2-resource-server")
	implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	implementation("org.flywaydb:flyway-database-postgresql")
	// Levanta dependencias locales en Docker solo durante desarrollo sin incluirlas en el JAR final
	developmentOnly("org.springframework.boot:spring-boot-docker-compose")
	runtimeOnly("org.postgresql:postgresql")
	testImplementation("org.springframework.boot:spring-boot-starter-data-jpa-test")
	testImplementation("org.springframework.boot:spring-boot-starter-security-test")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testImplementation("org.springframework.boot:spring-boot-testcontainers")
	testImplementation("org.testcontainers:testcontainers-junit-jupiter")
	testImplementation("org.testcontainers:testcontainers-postgresql")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

springBoot {
	buildInfo()
}

tasks.withType<Test> {
	useJUnitPlatform()
	testLogging {
		events("passed", "failed")
		exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL
	}
}
```

</details>

`src/main/java/co/reparto/api/config/RepartoProperties.java`

```java
package co.reparto.api.config;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.net.URI;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;
import org.springframework.validation.annotation.Validated;

// Obliga a validar las propiedades al arrancar y falla rápido si falta alguna
@Validated
// Vincula el bloque reparto.* de application.yml a un record inmutable
@ConfigurationProperties(prefix = "reparto")
public record RepartoProperties(@Min(1000) long tarifaBase, @Min(1) long valorKm,
                                // Aplica un valor seguro por defecto si no se define en configuración
                                @DefaultValue("45m") Duration tiempoMaximo,
                                @NotNull URI zonasUrl) {
}
```

**Nombres que aparecen aquí por primera vez:**

- `@NotNull`: rechaza valores nulos.

`src/main/resources/application.yml`

```yaml
spring:
  application:
    name: reparto-api
  mvc:
    problemdetails:
      enabled: true
  jpa:
    hibernate:
      ddl-auto: validate
    open-in-view: false
    show-sql: true

reparto:
  tarifa-base: 5000
  valor-km: 800
  tiempo-maximo: 1h
  revision-cada: 5s
  zonas-url: http://localhost:9090
  jwt:
    secreto: "clave-de-desarrollo-de-reparto-api-con-32-bytes-o-mas"
  sms:
    remitente: "85432"

info:
  app:
    nombre: Reparto API
    descripcion: Pedidos de la empresa de domicilios

management:
  endpoint:
    health:
      show-details: when-authorized
  endpoints:
    web:
      exposure:
        include: health,info,metrics,loggers
  info:
    env:
      enabled: true
```

`src/main/java/co/reparto/api/zona/Zona.java`

```java
package co.reparto.api.zona;

/** Lo que responde el servicio de zonas: GET /zonas/{barrio}. */
public record Zona(String barrio, String zona, long recargo) {
}
```

`src/main/java/co/reparto/api/zona/ZonaClient.java`

```java
package co.reparto.api.zona;

import co.reparto.api.config.RepartoProperties;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class ZonaClient {

    private final RestClient http;

    // Inyecta el Builder autoconfigurado para heredar timeouts y métricas de Spring Boot
    public ZonaClient(RestClient.Builder builder, RepartoProperties propiedades) {
        this.http = builder.baseUrl(propiedades.zonasUrl()).build();
    }

    public Zona consultar(String barrio) {
        return http.get()
                // Usa plantilla de URI para evitar concatenación manual y codificar caracteres especiales
                .uri("/zonas/{barrio}", barrio)
                .retrieve()
                .body(Zona.class);
    }
}
```

`src/main/java/co/reparto/api/tarifa/TarifaController.java`

```java
package co.reparto.api.tarifa;

import co.reparto.api.aop.Medido;
import co.reparto.api.config.RepartoProperties;
import co.reparto.api.zona.Zona;
import co.reparto.api.zona.ZonaClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class TarifaController {

    private final RepartoProperties propiedades;
    // Aísla la llamada HTTP externa en un cliente dedicado en vez de acoplar RestClient al controlador
    private final ZonaClient zonas;

    public TarifaController(RepartoProperties propiedades, ZonaClient zonas) {
        this.propiedades = propiedades;
        this.zonas = zonas;
    }

    public record Tarifa(int km, String zona, long valor, long minutosMaximos) {
    }

    // Habilita la medición automática de latencia vía MedirTiempoAspect
    @Medido
    @GetMapping("/tarifas")
    Tarifa calcular(@RequestParam int km, @RequestParam String barrio) {
        Zona zona = zonas.consultar(barrio);
        long valor = propiedades.tarifaBase() + km * propiedades.valorKm() + zona.recargo();
        return new Tarifa(km, zona.zona(), valor, propiedades.tiempoMaximo().toMinutes());
    }
}
```

```salida
$ curl -s -u operador:operador123 "localhost:8080/tarifas?km=5&barrio=Chapinero"
{"km":5,"zona":"NORTE","valor":11000,"minutosMaximos":60}
$ curl -s -u operador:operador123 "localhost:8080/tarifas?km=5&barrio=Kennedy"
{"km":5,"zona":"SUR","valor":12000,"minutosMaximos":60}
```

```salida
$ java ServicioZonas.java
Servicio de zonas escuchando en el puerto 9090 (modo normal)
Petición 1: GET /zonas/Chapinero -> 200
Petición 2: GET /zonas/Kennedy -> 200
```

Chapinero (zona NORTE) suma 2000: 11000. Kennedy (SUR) suma 3000: 12000. La terminal del servicio de zonas muestra las dos peticiones que le hizo `reparto-api`.

**Ejemplo 2 · Un barrio que el servicio no conoce**

Sin cambiar código, pide la tarifa para Usme:

```salida
$ curl -s -u operador:operador123 "localhost:8080/tarifas?km=5&barrio=Usme"
{"timestamp":"2026-12-09T05:17:43.646Z","status":500,"error":"Internal Server Error","path":"/tarifas"}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:17:43.624-05:00 ERROR 27711 --- [reparto-api] [nio-8080-exec-1] o.a.c.c.C.[.[.[/].[dispatcherServlet]    : Servlet.service() for servlet [dispatcherServlet] in context with path [] threw exception [Request processing failed: org.springframework.web.client.HttpClientErrorException$NotFound: 404 Not Found: "{"error":"barrio desconocido"}"] with root cause
org.springframework.web.client.HttpClientErrorException$NotFound: 404 Not Found: "{"error":"barrio desconocido"}"
	at org.springframework.web.client.HttpClientErrorException.create(HttpClientErrorException.java:115) ~[spring-web-7.1.0.jar:7.1.0]
```

El servicio de zonas respondió `404`; `RestClient` lo convierte en la excepción `HttpClientErrorException$NotFound`, y como nadie la atrapa, tu API responde `500`. Con lo del capítulo 2 (`@RestControllerAdvice`) podrías traducirla a un `404` propio.

#### Comprueba que funciona

1. Con el servicio de zonas encendido, guarda los archivos del ejemplo 1 y reinicia `reparto-api`. Pide `curl -s -u operador:operador123 "localhost:8080/tarifas?km=5&barrio=Chapinero"`. Debes ver: `"zona":"NORTE","valor":11000`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «RestClient», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `reparto-api` no arranca y dice `Binding to target co.reparto.api.config.RepartoProperties failed` con `zonasUrl`, falta `zonas-url: http://localhost:9090` dentro de `reparto:` en `application.yml`. Si la tarifa da `500` con Chapinero, el servicio de zonas está apagado.

### Tema 3: Timeouts: connect-timeout y read-timeout · Aplicación · 15 min

#### Explicación

**Qué es:** si llamas y nadie contesta en diez timbres, cuelgas; si contestan pero te dejan en espera media hora, también cuelgas. Un cliente HTTP tiene dos límites así: el **connect-timeout** (cuánto esperar para conectarse) y el **read-timeout** (cuánto esperar la respuesta una vez conectado).

**Para qué sirve:** si el servicio de zonas se pone lento, cada petición a `/tarifas` se queda esperando con él, y los clientes de Reparto ven la aplicación «pegada». Con un límite, `reparto-api` se rinde a tiempo y responde algo.

**Cómo se hace:** pruebas con el servicio apagado (falla enseguida) y con `java ServicioZonas.java lento 5`; luego pones `spring.http.clients.connect-timeout` y `spring.http.clients.read-timeout` en `application.yml`. Spring Boot los aplica al `RestClient.Builder` que inyectas.

#### Ejemplos

```animacion
sb09-timeouts
```

**Ejemplo 1 · El servicio está apagado**

Detén el servicio de zonas (Ctrl+C) y pide la tarifa. `time` mide cuánto tardó la respuesta.

```salida
$ time curl -s -u operador:operador123 "localhost:8080/tarifas?km=5&barrio=Chapinero"
{"timestamp":"2026-12-09T05:18:03.313Z","status":500,"error":"Internal Server Error","path":"/tarifas"}
real	0m0.392s
user	0m0.003s
sys	0m0.004s
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:18:03.301-05:00 ERROR 29084 --- [reparto-api] [nio-8080-exec-1] o.a.c.c.C.[.[.[/].[dispatcherServlet]    : Servlet.service() for servlet [dispatcherServlet] in context with path [] threw exception [Request processing failed: org.springframework.web.client.ResourceAccessException: I/O error on GET request for "http://localhost:9090/zonas/Chapinero": null] with root cause
java.nio.channels.ClosedChannelException
```

Sin nadie escuchando en el puerto 9090, `RestClient` no logra conectarse y lanza `ResourceAccessException` («I/O error on GET request»). Fíjate en `real`: falló en menos de un segundo.

**Ejemplo 2 · El servicio está lento**

Arranca el servicio con una demora de 5 segundos y repite:

```salida
$ java ServicioZonas.java lento 5
Servicio de zonas escuchando en el puerto 9090 (modo lento)
Petición 1: GET /zonas/Chapinero -> 200
```

```salida
$ time curl -s -u operador:operador123 "localhost:8080/tarifas?km=5&barrio=Chapinero"
{"km":5,"zona":"NORTE","valor":11000,"minutosMaximos":60}
real	0m5.476s
user	0m0.005s
sys	0m0.002s
```

La respuesta es correcta, pero tardó 5 segundos: lo mismo que el servicio. Si tardara un minuto, tu cliente esperaría un minuto.

**Ejemplo 3 · Ponerle límites**

Solo cambia `application.yml`: el bloque `spring.http.clients`.

`src/main/resources/application.yml` <!-- v2 -->

```yaml
spring:
  application:
    name: reparto-api
  http:
    clients:
      connect-timeout: 1s
      read-timeout: 2s
  mvc:
    problemdetails:
      enabled: true
  jpa:
    hibernate:
      ddl-auto: validate
    open-in-view: false
    show-sql: true

reparto:
  tarifa-base: 5000
  valor-km: 800
  tiempo-maximo: 1h
  revision-cada: 5s
  zonas-url: http://localhost:9090
  jwt:
    secreto: "clave-de-desarrollo-de-reparto-api-con-32-bytes-o-mas"
  sms:
    remitente: "85432"

info:
  app:
    nombre: Reparto API
    descripcion: Pedidos de la empresa de domicilios

management:
  endpoint:
    health:
      show-details: when-authorized
  endpoints:
    web:
      exposure:
        include: health,info,metrics,loggers
  info:
    env:
      enabled: true
```

```salida
$ time curl -s -u operador:operador123 "localhost:8080/tarifas?km=5&barrio=Chapinero"
{"timestamp":"2026-12-09T05:18:45.838Z","status":500,"error":"Internal Server Error","path":"/tarifas"}
real	0m2.382s
user	0m0.009s
sys	0m0.000s
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:18:45.814-05:00 ERROR 31118 --- [reparto-api] [nio-8080-exec-1] o.a.c.c.C.[.[.[/].[dispatcherServlet]    : Servlet.service() for servlet [dispatcherServlet] in context with path [] threw exception [Request processing failed: org.springframework.web.client.ResourceAccessException: I/O error on GET request for "http://localhost:9090/zonas/Chapinero": Request cancelled] with root cause
java.net.http.HttpTimeoutException: Request cancelled
```

A los 2 segundos `reparto-api` deja de esperar: `ResourceAccessException` con la causa `HttpTimeoutException: Request cancelled`. Responder `500` rápido es mejor que dejar al cliente colgado.

#### Comprueba que funciona

1. Detén el servicio de zonas y pide `time curl -s -u operador:operador123 "localhost:8080/tarifas?km=5&barrio=Chapinero"`. Debes ver: `"status":500` y un `real` de menos de un segundo.
2. Arranca `java ServicioZonas.java lento 5` y repite. Debes ver: `"valor":11000` con un `real` de unos 5 segundos.
3. Agrega el bloque `spring.http.clients` del ejemplo 3, reinicia `reparto-api` y repite. Debes ver: `"status":500` con un `real` de unos 2 segundos, y `HttpTimeoutException: Request cancelled` en el log.
4. **Rompe y comprueba · 2 min:** en `application.yml` sube `read-timeout: 2s` a `read-timeout: 6s`, reinicia `reparto-api` y repite el `time curl` contra `ServicioZonas.java lento 5`; como el servicio responde antes del nuevo límite, dejarás de ver `HttpTimeoutException` y la petición completará en unos 5 segundos devolviendo `"valor":11000`. Regresa `read-timeout` a `2s` y reinicia.

**Si no ves eso:** si el paso 3 sigue tardando 5 segundos, el bloque `http` quedó fuera de `spring:` (revisa la sangría: dos espacios antes de `http`) o no reiniciaste `reparto-api`.

### Tema 4: Reintentos con @Retryable · Aplicación · 20 min

#### Explicación

**Qué es:** si la línea está ocupada, vuelves a marcar en un momento. **`@Retryable`** hace eso con un método: si lanza ciertas excepciones, Spring lo vuelve a llamar, con una pausa entre intentos. Es nuevo en **Spring Framework 7** (paquete `org.springframework.resilience.annotation`) y se enciende con `@EnableResilientMethods`.

**Para qué sirve:** el servicio de zonas a veces responde `503 Service Unavailable` por un instante. Sin reintentos, esa falla pasajera llega como `500` al cliente de Reparto. Con dos o tres reintentos, casi siempre la segunda llamada funciona.

**Cómo se hace:** pones `@EnableResilientMethods` en la clase principal y `@Retryable(includes = HttpServerErrorException.class, maxRetries = 3, delay = 500)` en `ZonaClient.consultar`. Así solo se reintentan los errores 5xx; un `404` no.

#### Ejemplos

```animacion
sb09-retryable
```

**Ejemplo 1 · Dos fallas seguidas sin reintentos**

Arranca el servicio en modo `falla 2`: sus dos primeras respuestas son `503`. Pide la tarifa tres veces.

```salida
$ java ServicioZonas.java falla 2
Servicio de zonas escuchando en el puerto 9090 (modo falla)
Petición 1: GET /zonas/Chapinero -> 503
Petición 2: GET /zonas/Chapinero -> 503
Petición 3: GET /zonas/Chapinero -> 200
```

```salida
$ curl -s -u operador:operador123 "localhost:8080/tarifas?km=5&barrio=Chapinero"
{"timestamp":"2026-12-09T05:19:04.270Z","status":500,"error":"Internal Server Error","path":"/tarifas"}
$ curl -s -u operador:operador123 "localhost:8080/tarifas?km=5&barrio=Chapinero"
{"timestamp":"2026-12-09T05:19:04.409Z","status":500,"error":"Internal Server Error","path":"/tarifas"}
$ curl -s -u operador:operador123 "localhost:8080/tarifas?km=5&barrio=Chapinero"
{"km":5,"zona":"NORTE","valor":11000,"minutosMaximos":60}
```

Los dos primeros clientes de Reparto recibieron `500`; solo el tercero tuvo suerte.

**Ejemplo 2 · Con @Retryable**

Cambian la clase principal (`@EnableResilientMethods`) y `ZonaClient.java` (la anotación y un log para ver cada intento).

`src/main/java/co/reparto/api/RepartoApiApplication.java`

```java
package co.reparto.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.resilience.annotation.EnableResilientMethods;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@ConfigurationPropertiesScan
// Activa la ejecución periódica de métodos @Scheduled
@EnableScheduling
// Habilita proxies de resiliencia para interpretar @Retryable en cualquier bean
@EnableResilientMethods
public class RepartoApiApplication {

	public static void main(String[] args) {
		SpringApplication.run(RepartoApiApplication.class, args);
	}

}
```

`src/main/java/co/reparto/api/zona/ZonaClient.java` <!-- v2 -->

```java
package co.reparto.api.zona;

import co.reparto.api.config.RepartoProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.resilience.annotation.Retryable;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.RestClient;

@Component
public class ZonaClient {

    private static final Logger log = LoggerFactory.getLogger(ZonaClient.class);

    private final RestClient http;

    // Usa el Builder de Spring Boot para respetar los timeouts configurados en application.yml
    public ZonaClient(RestClient.Builder builder, RepartoProperties propiedades) {
        this.http = builder.baseUrl(propiedades.zonasUrl()).build();
    }

    // Reintenta solo fallos 5xx transitorios; omite 4xx (como 404) porque reintentarlos no los resuelve
    @Retryable(includes = HttpServerErrorException.class, maxRetries = 3, delay = 500)
    public Zona consultar(String barrio) {
        log.info("Consultando la zona de {}", barrio);
        return http.get()
                .uri("/zonas/{barrio}", barrio)
                .retrieve()
                .body(Zona.class);
    }
}
```

```salida
$ java ServicioZonas.java falla 2
Servicio de zonas escuchando en el puerto 9090 (modo falla)
Petición 1: GET /zonas/Chapinero -> 503
Petición 2: GET /zonas/Chapinero -> 503
Petición 3: GET /zonas/Chapinero -> 200
```

```salida
$ time curl -s -u operador:operador123 "localhost:8080/tarifas?km=5&barrio=Chapinero"
{"km":5,"zona":"NORTE","valor":11000,"minutosMaximos":60}
real	0m1.506s
user	0m0.009s
sys	0m0.000s
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:19:22.842-05:00  INFO 746 --- [reparto-api] [nio-8080-exec-1] co.reparto.api.zona.ZonaClient           : Consultando la zona de Chapinero
2026-12-09T00:19:23.528-05:00  INFO 746 --- [reparto-api] [nio-8080-exec-1] co.reparto.api.zona.ZonaClient           : Consultando la zona de Chapinero
2026-12-09T00:19:24.036-05:00  INFO 746 --- [reparto-api] [nio-8080-exec-1] co.reparto.api.zona.ZonaClient           : Consultando la zona de Chapinero
```

Una sola petición del cliente; por dentro, tres intentos separados por medio segundo (mira la hora de cada log). El cliente ni se enteró de las fallas.

**Ejemplo 3 · Cuando no se recupera, y cuando no se reintenta**

Con el servicio en modo `falla 4`, los reintentos se acaban. Y Usme, que da `404`, no se reintenta.

```salida
$ time curl -s -u operador:operador123 "localhost:8080/tarifas?km=5&barrio=Chapinero"
{"timestamp":"2026-12-09T05:19:44.033Z","status":500,"error":"Internal Server Error","path":"/tarifas"}
real	0m2.081s
user	0m0.005s
sys	0m0.006s
$ curl -s -u operador:operador123 "localhost:8080/tarifas?km=5&barrio=Usme"
{"timestamp":"2026-12-09T05:19:44.289Z","status":500,"error":"Internal Server Error","path":"/tarifas"}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:19:42.352-05:00  INFO 1812 --- [reparto-api] [nio-8080-exec-1] co.reparto.api.zona.ZonaClient           : Consultando la zona de Chapinero
2026-12-09T00:19:42.966-05:00  INFO 1812 --- [reparto-api] [nio-8080-exec-1] co.reparto.api.zona.ZonaClient           : Consultando la zona de Chapinero
2026-12-09T00:19:43.473-05:00  INFO 1812 --- [reparto-api] [nio-8080-exec-1] co.reparto.api.zona.ZonaClient           : Consultando la zona de Chapinero
2026-12-09T00:19:43.983-05:00  INFO 1812 --- [reparto-api] [nio-8080-exec-1] co.reparto.api.zona.ZonaClient           : Consultando la zona de Chapinero
2026-12-09T00:19:44.249-05:00  INFO 1812 --- [reparto-api] [nio-8080-exec-2] co.reparto.api.zona.ZonaClient           : Consultando la zona de Usme
```

```salida
$ java ServicioZonas.java falla 4
Servicio de zonas escuchando en el puerto 9090 (modo falla)
Petición 1: GET /zonas/Chapinero -> 503
Petición 2: GET /zonas/Chapinero -> 503
Petición 3: GET /zonas/Chapinero -> 503
Petición 4: GET /zonas/Chapinero -> 503
Petición 5: GET /zonas/Usme -> 404
```

Para Chapinero: el intento original y 3 reintentos (`maxRetries = 3`), y luego `500`. Para Usme, un solo intento: `HttpClientErrorException` no está en `includes`, porque reintentar un barrio que no existe no sirve de nada.

#### Comprueba que funciona

1. Arranca `java ServicioZonas.java falla 2` y, sin `@Retryable`, pide la tarifa tres veces. Debes ver: dos respuestas `"status":500` y la tercera con `"valor":11000`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Reintentos con @Retryable», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si solo aparece un intento, falta `@EnableResilientMethods` en `RepartoApiApplication` o el `import` de `Retryable` es de otro paquete: debe ser `org.springframework.resilience.annotation.Retryable`.

### Tema 5: @Cacheable y @CacheEvict · Aplicación · 20 min

#### Explicación

**Qué es:** si cada día preguntas el mismo número de teléfono, terminas anotándolo en una libreta. Una **caché** es esa libreta: guarda el resultado de un método según sus parámetros. **`@Cacheable("zonas")`** busca primero en la caché y solo llama al método si no lo encuentra; **`@CacheEvict`** borra lo guardado.

**Para qué sirve:** la zona de Chapinero no cambia cada minuto. Preguntarla en cada tarifa gasta tiempo y carga al servicio de zonas. Con caché, la primera tarifa la consulta y las siguientes la leen de memoria.

**Cómo se hace:** agregas `spring-boot-starter-cache`, pones `@EnableCaching` (primero en la clase principal; luego, en su propia clase `CacheConfig`) y `@Cacheable("zonas")` en `ZonaClient.consultar`. Para vaciarla, un endpoint con `@CacheEvict(cacheNames = "zonas", allEntries = true)`.

#### Ejemplos

```animacion
sb09-cacheable
```

**Ejemplo 1 · La segunda vez no llama al servicio**

Cambian `build.gradle.kts`, la clase principal y una línea de `ZonaClient.java`. El servicio de zonas vuelve al modo normal (`java ServicioZonas.java`).

`build.gradle.kts` <!-- v2 -->

<details>
<summary>Red de seguridad: ver código completo (57 líneas)</summary>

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
		// Fija la versión del JDK para compilar igual en desarrollo y CI
		languageVersion = JavaLanguageVersion.of(25)
	}
}

repositories {
	mavenCentral()
}

dependencies {
	implementation("org.springframework.boot:spring-boot-starter-actuator")
	implementation("org.springframework.boot:spring-boot-starter-aspectj")
	// Habilita la abstracción de caché (@Cacheable, @CacheEvict) con CacheManager en memoria
	implementation("org.springframework.boot:spring-boot-starter-cache")
	// Provee RestClient y su autoconfiguración de timeouts
	implementation("org.springframework.boot:spring-boot-starter-restclient")
	implementation("org.springframework.boot:spring-boot-starter-data-jpa")
	implementation("org.springframework.boot:spring-boot-starter-flyway")
	implementation("org.springframework.boot:spring-boot-starter-jdbc")
	implementation("org.springframework.boot:spring-boot-starter-security")
	implementation("org.springframework.boot:spring-boot-starter-security-oauth2-resource-server")
	implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	implementation("org.flywaydb:flyway-database-postgresql")
	developmentOnly("org.springframework.boot:spring-boot-docker-compose")
	runtimeOnly("org.postgresql:postgresql")
	testImplementation("org.springframework.boot:spring-boot-starter-data-jpa-test")
	testImplementation("org.springframework.boot:spring-boot-starter-security-test")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testImplementation("org.springframework.boot:spring-boot-testcontainers")
	testImplementation("org.testcontainers:testcontainers-junit-jupiter")
	testImplementation("org.testcontainers:testcontainers-postgresql")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

springBoot {
	buildInfo()
}

tasks.withType<Test> {
	useJUnitPlatform()
	testLogging {
		events("passed", "failed")
		exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL
	}
}
```

</details>

`src/main/java/co/reparto/api/RepartoApiApplication.java` <!-- v2 -->

```java
package co.reparto.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.resilience.annotation.EnableResilientMethods;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@ConfigurationPropertiesScan
@EnableScheduling
// Activa el soporte nativo de @Retryable en los beans del contexto
@EnableResilientMethods
// Enciende el proxy de caché; colocarla aquí rompe pruebas de capa sin CacheManager hasta moverla a CacheConfig
@EnableCaching
public class RepartoApiApplication {

	public static void main(String[] args) {
		SpringApplication.run(RepartoApiApplication.class, args);
	}

}
```

`src/main/java/co/reparto/api/zona/ZonaClient.java` <!-- v3 -->

```java
package co.reparto.api.zona;

import co.reparto.api.config.RepartoProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.resilience.annotation.Retryable;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.RestClient;

@Component
public class ZonaClient {

    private static final Logger log = LoggerFactory.getLogger(ZonaClient.class);

    private final RestClient http;

    public ZonaClient(RestClient.Builder builder, RepartoProperties propiedades) {
        this.http = builder.baseUrl(propiedades.zonasUrl()).build();
    }

    // Guarda el resultado por barrio para evitar llamadas HTTP repetidas al servicio de zonas
    @Cacheable("zonas")
    // Reintenta fallos 5xx del servicio remoto cuando la entrada aún no está en caché
    @Retryable(includes = HttpServerErrorException.class, maxRetries = 3, delay = 500)
    public Zona consultar(String barrio) {
        log.info("Consultando la zona de {}", barrio);
        return http.get()
                .uri("/zonas/{barrio}", barrio)
                .retrieve()
                .body(Zona.class);
    }
}
```

```salida
$ curl -s -u operador:operador123 "localhost:8080/tarifas?km=5&barrio=Chapinero"
{"km":5,"zona":"NORTE","valor":11000,"minutosMaximos":60}
$ curl -s -u operador:operador123 "localhost:8080/tarifas?km=5&barrio=Chapinero"
{"km":5,"zona":"NORTE","valor":11000,"minutosMaximos":60}
$ curl -s -u operador:operador123 "localhost:8080/tarifas?km=8&barrio=Chapinero"
{"km":8,"zona":"NORTE","valor":13400,"minutosMaximos":60}
$ curl -s -u operador:operador123 "localhost:8080/tarifas?km=5&barrio=Kennedy"
{"km":5,"zona":"SUR","valor":12000,"minutosMaximos":60}
```

```salida
$ java ServicioZonas.java
Servicio de zonas escuchando en el puerto 9090 (modo normal)
Petición 1: GET /zonas/Chapinero -> 200
Petición 2: GET /zonas/Kennedy -> 200
```

Cuatro tarifas, dos peticiones al servicio: una para Chapinero y otra para Kennedy. La clave de la caché es el parámetro `barrio`: con 8 km o 5 km, Chapinero es la misma entrada.

**Ejemplo 2 · Las pruebas del capítulo 5 y @EnableCaching**

Antes de seguir, corre las pruebas con el código del ejemplo 1:

```salida
$ ./gradlew test
ConductorControllerTest > listaLosConductores() FAILED
        org.springframework.beans.factory.NoSuchBeanDefinitionException: No qualifying bean of type 'org.springframework.cache.CacheManager' available: no CacheResolver specified - register a CacheManager bean or remove the @EnableCaching annotation from your configuration.
PedidoControllerTest > unPedidoQueNoExisteResponde404() FAILED
        org.springframework.beans.factory.NoSuchBeanDefinitionException: No qualifying bean of type 'org.springframework.cache.CacheManager' available: no CacheResolver specified - register a CacheManager bean or remove the @EnableCaching annotation from your configuration.
PedidoControllerTest > devuelveUnPedidoComoJson() FAILED
PedidoControllerTest > sinCredencialesResponde401() FAILED
PedidoControllerTest > unOperadorNoPuedeBorrarPedidos() FAILED
PedidoControllerTest > rechazaUnPedidoSinCliente() FAILED
PedidoControllerTest > unPedidoValidoLlegaAlServicio() FAILED
PedidoRepositoryTest > buscaPorEstadoYSumaElValor() FAILED
        org.springframework.beans.factory.NoSuchBeanDefinitionException: No qualifying bean of type 'org.springframework.cache.CacheManager' available: no CacheResolver specified - register a CacheManager bean or remove the @EnableCaching annotation from your configuration.
> Task :test FAILED
15 tests completed, 8 failed
BUILD FAILED in 28s
```

Las pruebas de capa (`@WebMvcTest`, `@DataJpaTest`) cargan la clase principal con sus anotaciones, pero no la configuración de caché: `@EnableCaching` pide un `CacheManager` que ahí no existe. Se arregla sacando `@EnableCaching` de `RepartoApiApplication.java` (borra la anotación y su `import`) a una clase propia:

`src/main/java/co/reparto/api/config/CacheConfig.java`

```java
package co.reparto.api.config;

import org.springframework.cache.annotation.EnableCaching;
import org.springframework.context.annotation.Configuration;

/** @EnableCaching va en su propia clase: así las pruebas de capa (@WebMvcTest, @DataJpaTest) no la cargan. */
@Configuration
@EnableCaching
public class CacheConfig {
}
```

```salida
$ ./gradlew test
BUILD SUCCESSFUL in 21s
```

**Ejemplo 3 · Vaciar la caché con @CacheEvict**

Un controlador nuevo con `DELETE /zonas/cache`.

`src/main/java/co/reparto/api/zona/ZonaCacheController.java`

```java
package co.reparto.api.zona;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ZonaCacheController {

    private static final Logger log = LoggerFactory.getLogger(ZonaCacheController.class);

    // Invalida todas las entradas de la caché de golpe cuando cambian los recargos externos
    @CacheEvict(cacheNames = "zonas", allEntries = true)
    @DeleteMapping("/zonas/cache")
    // Devuelve 204 No Content porque la operación no requiere cuerpo en la respuesta
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void vaciar() {
        log.info("Caché de zonas vaciada");
    }
}
```

```salida
$ curl -s -u operador:operador123 "localhost:8080/tarifas?km=5&barrio=Chapinero"
{"km":5,"zona":"NORTE","valor":11000,"minutosMaximos":60}
$ curl -s -u operador:operador123 "localhost:8080/tarifas?km=5&barrio=Chapinero"
{"km":5,"zona":"NORTE","valor":11000,"minutosMaximos":60}
$ curl -si -u operador:operador123 -X DELETE localhost:8080/zonas/cache
HTTP/1.1 204 
Vary: Origin
Vary: Access-Control-Request-Method
Vary: Access-Control-Request-Headers
X-Content-Type-Options: nosniff
X-XSS-Protection: 0
Cache-Control: no-cache, no-store, max-age=0, must-revalidate
Pragma: no-cache
Expires: 0
X-Frame-Options: DENY
Date: Wed, 09 Dec 2026 05:20:28 GMT
$ curl -s -u operador:operador123 "localhost:8080/tarifas?km=5&barrio=Chapinero"
{"km":5,"zona":"NORTE","valor":11000,"minutosMaximos":60}
```

```salida
$ java ServicioZonas.java
Servicio de zonas escuchando en el puerto 9090 (modo normal)
Petición 1: GET /zonas/Chapinero -> 200
Petición 2: GET /zonas/Chapinero -> 200
```

Antes de vaciar, una sola petición al servicio; después del `DELETE` (respuesta `204`), la siguiente tarifa vuelve a preguntar. Útil cuando la empresa cambia los recargos.

#### Comprueba que funciona

1. Con el código del ejemplo 1 y el servicio de zonas en modo normal, pide la tarifa de Chapinero dos veces. Debes ver: en la terminal del servicio, una sola línea `Petición 1: GET /zonas/Chapinero -> 200`.
2. Pide `curl -si -u operador:operador123 -X DELETE localhost:8080/zonas/cache`. Debes ver: `HTTP/1.1 204`.
3. Pide la tarifa de Chapinero otra vez. Debes ver: `Petición 2: GET /zonas/Chapinero -> 200` en la terminal del servicio.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «@Cacheable y @CacheEvict», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el servicio recibe una petición por cada tarifa, falta `@EnableCaching` (en `CacheConfig`) o `@Cacheable("zonas")` en `ZonaClient.consultar`. Si las pruebas fallan con `No qualifying bean of type 'org.springframework.cache.CacheManager'`, `@EnableCaching` sigue en `RepartoApiApplication`.

### Tema 6: Caché con Redis en Docker · Integración · 20 min

#### Explicación

**Qué es:** la libreta de la caché, hasta ahora, está en el bolsillo de `reparto-api`: si reinicias, se pierde, y si hay dos copias de la aplicación, cada una tiene la suya. **Redis** es una base de datos en memoria, muy rápida, que sirve de libreta compartida. Spring Boot la usa como caché solo con agregar su starter.

**Para qué sirve:** con Redis, todas las copias de `reparto-api` comparten las zonas guardadas, sobreviven a un reinicio y cada entrada puede vencerse sola (TTL) para no usar recargos viejos.

**Cómo se hace:** agregas `spring-boot-starter-data-redis`, el servicio `redis` en `compose.yaml` (Spring Boot lo arranca con el soporte de Docker Compose del capítulo 3) y `spring.cache.redis.time-to-live` en `application.yml`. Luego miras las claves con `redis-cli`.

#### Ejemplos

```animacion
sb09-redis
```

**Ejemplo 1 · Redis en compose.yaml y el primer error**

Cambian `build.gradle.kts`, `compose.yaml` y `application.yml`.

`build.gradle.kts` <!-- v3 -->

<details>
<summary>Red de seguridad: ver código completo (58 líneas)</summary>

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
	implementation("org.springframework.boot:spring-boot-starter-actuator")
	implementation("org.springframework.boot:spring-boot-starter-aspectj")
	// Mantiene la abstracción de caché (@Cacheable) desacoplada del almacenamiento concreto
	implementation("org.springframework.boot:spring-boot-starter-cache")
	// Reemplaza la caché local en memoria por Redis compartido y con expiración (TTL)
	implementation("org.springframework.boot:spring-boot-starter-data-redis")
	implementation("org.springframework.boot:spring-boot-starter-restclient")
	implementation("org.springframework.boot:spring-boot-starter-data-jpa")
	implementation("org.springframework.boot:spring-boot-starter-flyway")
	implementation("org.springframework.boot:spring-boot-starter-jdbc")
	implementation("org.springframework.boot:spring-boot-starter-security")
	implementation("org.springframework.boot:spring-boot-starter-security-oauth2-resource-server")
	implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	implementation("org.flywaydb:flyway-database-postgresql")
	// Arranca Postgres y Redis desde compose.yaml automáticamente en desarrollo
	developmentOnly("org.springframework.boot:spring-boot-docker-compose")
	runtimeOnly("org.postgresql:postgresql")
	testImplementation("org.springframework.boot:spring-boot-starter-data-jpa-test")
	testImplementation("org.springframework.boot:spring-boot-starter-security-test")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testImplementation("org.springframework.boot:spring-boot-testcontainers")
	testImplementation("org.testcontainers:testcontainers-junit-jupiter")
	testImplementation("org.testcontainers:testcontainers-postgresql")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

springBoot {
	buildInfo()
}

tasks.withType<Test> {
	useJUnitPlatform()
	testLogging {
		events("passed", "failed")
		exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL
	}
}
```

</details>

`compose.yaml`

```yaml
services:
  postgres:
    image: 'postgres:17-alpine'
    environment:
      - 'POSTGRES_DB=reparto'
      - 'POSTGRES_USER=reparto'
      - 'POSTGRES_PASSWORD=reparto'
    ports:
      # Usa puerto dinámico en el host para evitar colisiones; Spring Boot lo descubre solo
      - '5432'
  redis:
    # Imagen ligera en memoria para compartir la caché entre réplicas y sobrevivir reinicios
    image: 'redis:8-alpine'
    ports:
      - '6379'
```

`src/main/resources/application.yml` <!-- v3 -->

<details>
<summary>Red de seguridad: ver código completo (46 líneas)</summary>

```yaml
spring:
  application:
    name: reparto-api
  http:
    clients:
      connect-timeout: 1s
      read-timeout: 2s
  cache:
    redis:
      time-to-live: 10m
  mvc:
    problemdetails:
      enabled: true
  jpa:
    hibernate:
      ddl-auto: validate
    open-in-view: false
    show-sql: true

reparto:
  tarifa-base: 5000
  valor-km: 800
  tiempo-maximo: 1h
  revision-cada: 5s
  zonas-url: http://localhost:9090
  jwt:
    secreto: "clave-de-desarrollo-de-reparto-api-con-32-bytes-o-mas"
  sms:
    remitente: "85432"

info:
  app:
    nombre: Reparto API
    descripcion: Pedidos de la empresa de domicilios

management:
  endpoint:
    health:
      show-details: when-authorized
  endpoints:
    web:
      exposure:
        include: health,info,metrics,loggers
  info:
    env:
      enabled: true
```

</details>

```salida
$ curl -s -u operador:operador123 "localhost:8080/tarifas?km=5&barrio=Chapinero"
{"timestamp":"2026-12-09T05:20:52.154Z","status":500,"error":"Internal Server Error","path":"/tarifas"}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
java.lang.IllegalStateException: Cannot serialize value of type co.reparto.api.zona.Zona without a serializer
```

Redis guarda bytes, no objetos de Java: `Cannot serialize value of type co.reparto.api.zona.Zona without a serializer`. Por defecto, la caché de Redis convierte los valores con la serialización de Java, que solo acepta clases que implementan `Serializable`. `Zona` no lo hace.

**Ejemplo 2 · Zona implementa Serializable**

Solo cambia `Zona.java`.

`src/main/java/co/reparto/api/zona/Zona.java` <!-- v2 -->

```java
package co.reparto.api.zona;

import java.io.Serializable;

/** Lo que responde el servicio de zonas: GET /zonas/{barrio}. */
public record Zona(String barrio, String zona, long recargo) implements Serializable {
}
```

```salida
$ curl -s -u operador:operador123 "localhost:8080/tarifas?km=5&barrio=Chapinero"
{"km":5,"zona":"NORTE","valor":11000,"minutosMaximos":60}
$ curl -s -u operador:operador123 "localhost:8080/tarifas?km=5&barrio=Chapinero"
{"km":5,"zona":"NORTE","valor":11000,"minutosMaximos":60}
$ docker compose exec redis redis-cli keys '*'
zonas::Chapinero
$ docker compose exec redis redis-cli ttl 'zonas::Chapinero'
600
```

```salida
$ java ServicioZonas.java
Servicio de zonas escuchando en el puerto 9090 (modo normal)
Petición 1: GET /zonas/Chapinero -> 200
```

La primera tarifa preguntó al servicio y la segunda leyó de Redis. `redis-cli keys` muestra la clave `zonas::Chapinero` (nombre de la caché, dos puntos dobles y el parámetro) y `ttl` los segundos que le quedan: menos de 600, porque son 10 minutos.

**Ejemplo 3 · La caché sobrevive al reinicio**

Detén `reparto-api` con Ctrl+C, arráncala de nuevo y pide la misma tarifa, sin tocar el servicio de zonas:

```salida
$ curl -s -u operador:operador123 "localhost:8080/tarifas?km=5&barrio=Chapinero"
{"km":5,"zona":"NORTE","valor":11000,"minutosMaximos":60}
```

```salida
$ java ServicioZonas.java
Servicio de zonas escuchando en el puerto 9090 (modo normal)
Petición 1: GET /zonas/Chapinero -> 200
```

La terminal del servicio de zonas sigue mostrando una sola petición: después del reinicio, la zona salió de Redis. Con la caché en memoria del tema 5 se habría vuelto a preguntar.

#### Comprueba que funciona

1. Haz que `Zona` implemente `Serializable`, reinicia y pide la tarifa dos veces. Debes ver: `"valor":11000` las dos veces y una sola petición en la terminal del servicio de zonas.
2. Reinicia `reparto-api` y pide la tarifa otra vez. Debes ver: la respuesta con `"valor":11000` y ninguna petición nueva en el servicio de zonas.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Caché con Redis en Docker», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `docker compose exec` dice `service "redis" is not running`, `reparto-api` está apagada (Spring Boot apaga los contenedores al detenerse) o te falta el servicio `redis` en `compose.yaml`. Si Docker no responde, arráncalo antes de `bootRun`.

### Tema 7: El error más común: el timeout por defecto · Integración · 10 min

#### Explicación

**Qué es:** si nunca decides cuántos timbres esperar, te quedas con el teléfono en la oreja para siempre. Por defecto, el `RestClient` que crea Spring Boot **no tiene read-timeout**: espera la respuesta lo que haga falta.

**Para qué sirve:** es un error que no se ve en desarrollo, porque todo responde rápido. Un día el servicio de zonas se pone lento y cada petición a `/tarifas` ocupa un hilo de `reparto-api` sin soltarlo; cuando se acaban, la aplicación entera deja de responder.

**Cómo se hace:** compruébalo quitando el bloque `spring.http.clients` y arrancando el servicio con `lento 60`. Luego vuelve a ponerlo: todo cliente HTTP que hable con otro sistema debe tener sus dos timeouts configurados.

#### Ejemplos

```animacion
sb09-timeout-defecto
```

**Ejemplo 1 · Sin timeouts: esperar sin fin**

Quita de `application.yml` el bloque `spring.http.clients` (y vacía Redis para que la zona no salga de la caché). Arranca el servicio con `java ServicioZonas.java lento 60`.

`src/main/resources/application.yml` <!-- v4 -->

```yaml
spring:
  application:
    name: reparto-api
  cache:
    redis:
      time-to-live: 10m
  mvc:
    problemdetails:
      enabled: true
  jpa:
    hibernate:
      ddl-auto: validate
    open-in-view: false
    show-sql: true

reparto:
  tarifa-base: 5000
  valor-km: 800
  tiempo-maximo: 1h
  revision-cada: 5s
  zonas-url: http://localhost:9090
  jwt:
    secreto: "clave-de-desarrollo-de-reparto-api-con-32-bytes-o-mas"
  sms:
    remitente: "85432"

info:
  app:
    nombre: Reparto API
    descripcion: Pedidos de la empresa de domicilios

management:
  endpoint:
    health:
      show-details: when-authorized
  endpoints:
    web:
      exposure:
        include: health,info,metrics,loggers
  info:
    env:
      enabled: true
```

```salida
$ docker compose exec redis redis-cli flushall
OK
```

```salida
$ time curl -s -u operador:operador123 --max-time 20 "localhost:8080/tarifas?km=5&barrio=Chapinero"; echo "salida de curl: $?"
salida de curl: 28

real	0m20.011s
user	0m0.008s
sys	0m0.003s
```

`curl --max-time 20` se rindió a los 20 segundos (código `28`: tiempo agotado), pero `reparto-api` no: siguió esperando al servicio de zonas, sin ningún error en su log. Si llegan cien clientes así, son cien hilos bloqueados.

**Ejemplo 2 · Con los timeouts de vuelta**

Vuelve a poner el bloque en `application.yml`:

`src/main/resources/application.yml` <!-- v5 -->

<details>
<summary>Red de seguridad: ver código completo (46 líneas)</summary>

```yaml
spring:
  application:
    name: reparto-api
  http:
    clients:
      connect-timeout: 1s
      read-timeout: 2s
  cache:
    redis:
      time-to-live: 10m
  mvc:
    problemdetails:
      enabled: true
  jpa:
    hibernate:
      ddl-auto: validate
    open-in-view: false
    show-sql: true

reparto:
  tarifa-base: 5000
  valor-km: 800
  tiempo-maximo: 1h
  revision-cada: 5s
  zonas-url: http://localhost:9090
  jwt:
    secreto: "clave-de-desarrollo-de-reparto-api-con-32-bytes-o-mas"
  sms:
    remitente: "85432"

info:
  app:
    nombre: Reparto API
    descripcion: Pedidos de la empresa de domicilios

management:
  endpoint:
    health:
      show-details: when-authorized
  endpoints:
    web:
      exposure:
        include: health,info,metrics,loggers
  info:
    env:
      enabled: true
```

</details>

```salida
$ time curl -si -u operador:operador123 "localhost:8080/tarifas?km=5&barrio=Chapinero"
HTTP/1.1 500 
Vary: Origin
Vary: Access-Control-Request-Method
Vary: Access-Control-Request-Headers
X-Content-Type-Options: nosniff
X-XSS-Protection: 0
Cache-Control: no-cache, no-store, max-age=0, must-revalidate
Pragma: no-cache
Expires: 0
X-Frame-Options: DENY
Content-Type: application/json
Transfer-Encoding: chunked
Date: Wed, 09 Dec 2026 05:23:08 GMT
Connection: close

{"timestamp":"2026-12-09T05:23:08.701Z","status":500,"error":"Internal Server Error","path":"/tarifas"}
real	0m3.171s
user	0m0.000s
sys	0m0.013s
```

En unos 3 segundos (el límite de lectura de 2 más el arranque de la conexión), respuesta `500` y el hilo queda libre. Un error rápido se puede manejar (reintentar, mostrar un aviso); una espera infinita no.

#### Comprueba que funciona

1. Quita el bloque `spring.http.clients`, vacía Redis con `docker compose exec redis redis-cli flushall`, arranca `java ServicioZonas.java lento 60` y reinicia `reparto-api`. Debes ver: `OK` al vaciar Redis.

2. Vuelve a poner el bloque, reinicia y pide la tarifa con `time curl -si`. Debes ver: `HTTP/1.1 500` en unos 3 segundos.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El error más común: el timeout por defecto», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si en el ejemplo 1 la tarifa responde enseguida con `"valor":11000`, la zona salió de Redis: vacíala con `flushall` antes de pedirla.


## Autoevaluación del capítulo

```practica
id: sb9-cacheable
pregunta: ¿Qué anotación guarda el resultado de un método para no recalcularlo en llamadas iguales?
texto: @Cacheable
texto: Cacheable
pista: "Cacheable" = cacheable.
paso: Recalcular lo mismo una y otra vez desperdicia recursos.
paso: @Cacheable guarda el resultado por sus argumentos y lo reutiliza.
```

```practica
id: sb9-restclient
pregunta: ¿Cuál es el cliente HTTP síncrono moderno recomendado en Spring para llamar a otras APIs?
texto: RestClient
pista: Reemplazó a RestTemplate como opción moderna síncrona.
paso: RestTemplate está en mantenimiento.
paso: RestClient es la API fluida moderna para peticiones síncronas.
```
