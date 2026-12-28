# Módulo 5: API Gateway

**Objetivo:** poner una sola puerta de entrada delante de los servicios con Spring Cloud Gateway: definir rutas con predicados, transformar peticiones y respuestas con filtros, limitar el ritmo de llamadas con Redis (429), armar una respuesta a la medida de la app móvil con el patrón BFF y reconocer el 404 del gateway cuando una ruta no coincide.

**Para practicar:** el proyecto `reparto-ms` del capítulo 4, con `docker compose up -d`, `config-server`, `eureka-server`, `conductores-service` y `pedidos-service` arriba. El `gateway` es un proceso más: después de cada cambio, `./gradlew :gateway:bootJar` y `java -jar gateway/build/libs/gateway-0.0.1-SNAPSHOT.jar` desde la raíz.

**Vienes de:** [Módulo 4: Service Discovery y configuración centralizada](/curso/spring-microservices/4).

**Sigues con:** [Módulo 6: Resiliencia](/curso/spring-microservices/6).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 10 min

#### Explicación

Hoy, quien usa Reparto tiene que saber que los pedidos están en el puerto 8081 y los conductores en el 8082. Si mañana se parte un servicio en dos, todos los clientes se rompen. Un **API Gateway** es la recepción del edificio: una sola dirección pública (el puerto 8080) que recibe cada petición y la lleva al servicio que corresponde.

```mermaid
flowchart LR
    cli["Cliente<br/>(curl, app móvil)"] --> gw["gateway :8080<br/>(nuevo)"]
    gw -->|"/api/pedidos/**"| ped["pedidos-service :8081"]
    gw -->|"/api/conductores/**"| con["conductores-service :8082"]
    gw -.->|"límite de llamadas"| red[("redis :6379<br/>(nuevo)")]
    gw -.->|"busca por nombre"| eu["eureka-server :8761"]
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class gw,red nuevo
```

#### Ejemplos

```animacion
ms05-donde-estamos
```

**Ejemplo 1 · El punto de partida: cada servicio en su puerto**

Con todo lo del capítulo 4 arriba:

```salida
$ curl -s localhost:8761/eureka/apps | grep -E '<instanceId>|<status>'
      <instanceId>192.0.2.2:conductores-service:8082</instanceId>
      <status>UP</status>
      <instanceId>192.0.2.2:pedidos-service:8081</instanceId>
      <status>UP</status>

$ curl -s -X PUT localhost:8081/pedidos/1/conductor/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1}
```

El cliente tiene que conocer el puerto de cada servicio. Al final del capítulo solo conocerá el 8080.

#### Comprueba que funciona

1. Ejecuta `curl -s localhost:8761/eureka/apps | grep -E '<instanceId>|<status>'`. Debes ver: `conductores-service:8082` y `pedidos-service:8081`, los dos con `<status>UP</status>`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si falta un servicio en el directorio, no está corriendo o su `defaultZone` está mal (capítulo 4, tema 6). Si el `PUT` responde 500 con `No instances available`, espera 30 segundos a que pedidos refresque el directorio.

### Tema 2: Spring Cloud Gateway · Aplicación · 25 min

#### Explicación

**Qué es:** **Spring Cloud Gateway** es una aplicación Spring Boot que no tiene lógica de negocio: recibe peticiones HTTP y las reenvía a otro servicio según una tabla de **rutas**. La versión usada aquí (`spring-cloud-starter-gateway-server-webflux`) corre sobre Netty y es reactiva.

**Para qué sirve:** los clientes hablan con una sola dirección, `localhost:8080`. Detrás puedes mover, partir o duplicar servicios sin avisarle a nadie. Y lo que todos necesitan (límites, cabeceras, registro de peticiones) se hace una vez, en la puerta.

**Cómo se hace:** generas `gateway` con start.spring.io (Reactive Gateway, Eureka Discovery Client y Actuator), lo agregas al `include` y escribes en su `application.yml` una ruta: un `id`, un `uri` de destino y un predicado `Path`.

#### Ejemplos

```animacion
ms05-gateway
```

**Ejemplo 1 · El proyecto**

Desde la raíz de `reparto-ms`:

```salida
$ curl -s https://start.spring.io/starter.zip -d type=gradle-project-kotlin -d language=java -d bootVersion=4.2.0 -d javaVersion=25 -d groupId=co.reparto -d artifactId=gateway -d name=gateway -d packageName=co.reparto.gateway -d baseDir=gateway -d dependencies=cloud-gateway-reactive,cloud-eureka,actuator -o gateway.zip && unzip -q gateway.zip && rm gateway.zip

$ rm -r gateway/gradlew gateway/gradlew.bat gateway/gradle gateway/settings.gradle.kts gateway/HELP.md gateway/src/main/resources/application.properties
```

Agrega `"gateway"` al `include` de `settings.gradle.kts` y quita las versiones de los plugins en `gateway/build.gradle.kts`. La clase `GatewayApplication` generada no se toca.

**Ejemplo 2 · La primera ruta**

`gateway/src/main/resources/application.yml`

```yaml
spring:
  application:
    name: gateway
  cloud:
    gateway:
      server:
        webflux:
          routes:
            - id: pedidos
              uri: http://localhost:8081
              predicates:
                - Path=/pedidos/**

server:
  port: 8080

eureka:
  client:
    service-url:
      defaultZone: http://localhost:8761/eureka
```

Las propiedades viven bajo `spring.cloud.gateway.server.webflux`. Empaqueta y arranca:

```salida
$ java -jar gateway/build/libs/gateway-0.0.1-SNAPSHOT.jar
2026-12-09T03:26:40.929-05:00  INFO 14167 --- [gateway] [           main] o.s.boot.reactor.netty.NettyWebServer    : Netty started on port 8080 (http)
2026-12-09T03:26:41.075-05:00  INFO 14167 --- [gateway] [           main] co.reparto.gateway.GatewayApplication    : Started GatewayApplication in 12.469 seconds (process running for 13.551)

$ curl -s localhost:8080/pedidos/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1}

$ curl -s localhost:8081/pedidos/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1}

$ curl -s localhost:8080/conductores
{"timestamp":"2026-12-09T08:26:44.748Z","path":"/conductores","status":404,"error":"Not Found","requestId":"1bdd6ea4-2"}
```

El puerto 8080 responde lo mismo que el 8081: el gateway reenvió la petición. `/conductores` da 404 porque todavía no tiene ruta; ese JSON con `requestId` es del gateway, no de un servicio.

#### Comprueba que funciona

1. Arranca el gateway. Debes ver: `Netty started on port 8080 (http)`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Spring Cloud Gateway», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el arranque dice `Port 8080 was already in use`, otro programa usa el 8080 (quizá `reparto-api`, el proyecto de partida del capítulo 0): detenlo. Si falla con `Reason: must not be empty` en `predicates`, la ruta quedó sin su lista `predicates` o con otra sangría.

### Tema 3: Rutas y predicados · Aplicación · 20 min

#### Explicación

**Qué es:** una **ruta** (route) es una regla: «si la petición cumple estas condiciones, mándala a este destino». Cada condición es un **predicado** (predicate): `Path` mira la dirección, `Method` el verbo HTTP, y hay otros para cabeceras, parámetros u horarios. Una ruta se usa solo si se cumplen todos sus predicados.

**Para qué sirve:** decides qué se ve desde afuera. En Reparto, cualquiera puede consultar conductores, pero crearlos es un asunto interno: con `Method=GET` el gateway no deja pasar el `POST`.

**Cómo se hace:** cambias el `uri` fijo por `lb://pedidos-service` (el gateway busca el servicio en Eureka y balancea, como en el capítulo 4) y agregas la ruta `conductores-lectura` con dos predicados.

#### Ejemplos

```animacion
ms05-rutas
```

**Ejemplo 1 · Destinos por nombre y una ruta de solo lectura**

`gateway/src/main/resources/application.yml`

```yaml
spring:
  application:
    name: gateway
  cloud:
    gateway:
      server:
        webflux:
          routes:
            - id: pedidos
              uri: lb://pedidos-service
              predicates:
                - Path=/pedidos/**
            - id: conductores-lectura
              uri: lb://conductores-service
              predicates:
                - Path=/conductores/**
                - Method=GET

server:
  port: 8080

eureka:
  client:
    service-url:
      defaultZone: http://localhost:8761/eureka
```

```salida
$ curl -s localhost:8080/pedidos/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1}

$ curl -s localhost:8080/conductores
[{"id":1,"nombre":"Carlos Ruiz","placa":"ABC123"}]

$ curl -s -X POST localhost:8080/conductores -H 'Content-Type: application/json' -d '{"nombre":"Diana Gil","placa":"XYZ789"}'
{"timestamp":"2026-12-09T08:28:11.909Z","path":"/conductores","status":404,"error":"Not Found","requestId":"8b237f2a-3"}
```

El `GET /conductores` pasa. El `POST /conductores` no cumple `Method=GET`, ninguna ruta lo acepta y el gateway responde 404: Diana Gil no se creó.

#### Comprueba que funciona

1. Empaqueta y reinicia el gateway; ejecuta `curl -s localhost:8080/conductores`. Debes ver: `[{"id":1,"nombre":"Carlos Ruiz","placa":"ABC123"}]`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Rutas y predicados», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el `GET` responde 503, el gateway no encuentra `conductores-service` en Eureka: revisa que el servicio esté registrado y espera 30 segundos. Si el `POST` crea al conductor, falta la línea `- Method=GET` o la llamaste directo al 8082.

### Tema 4: Filtros · Aplicación · 25 min

#### Explicación

**Qué es:** un **filtro** (filter) es un paso por el que pasa la petición antes de salir hacia el servicio, o la respuesta antes de volver al cliente, como el sello que pone la recepción en cada paquete. Hay filtros de una ruta (`filters`), para todas las rutas (`default-filters`) y escritos en Java (`GlobalFilter`).

**Para qué sirve:** la dirección pública puede ser distinta de la interna: afuera `/api/pedidos/1`, adentro `/pedidos/1`. Además puedes marcar todas las respuestas con una cabecera y dejar constancia de cada petición con su tiempo, sin tocar ningún servicio.

**Cómo se hace:** pones `Path=/api/pedidos/**` con el filtro `StripPrefix=1` (quita el primer tramo, `/api`), agregas `AddResponseHeader` en `default-filters` y escribes un `GlobalFilter` que registra método, ruta, código y milisegundos.

#### Ejemplos

```animacion
ms05-filtros
```

**Ejemplo 1 · StripPrefix y AddResponseHeader**

`gateway/src/main/resources/application.yml`

```yaml
spring:
  application:
    name: gateway
  cloud:
    gateway:
      server:
        webflux:
          default-filters:
            - AddResponseHeader=X-Reparto-Gateway, reparto-ms
          routes:
            - id: pedidos
              uri: lb://pedidos-service
              predicates:
                - Path=/api/pedidos/**
              filters:
                - StripPrefix=1
            - id: conductores-lectura
              uri: lb://conductores-service
              predicates:
                - Path=/api/conductores/**
                - Method=GET
              filters:
                - StripPrefix=1

server:
  port: 8080

eureka:
  client:
    service-url:
      defaultZone: http://localhost:8761/eureka
```

**Ejemplo 2 · Un GlobalFilter propio**

`gateway/src/main/java/co/reparto/gateway/RegistroDePeticiones.java`

```java
package co.reparto.gateway;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

@Component
public class RegistroDePeticiones implements GlobalFilter {

    private static final Logger log = LoggerFactory.getLogger(RegistroDePeticiones.class);

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        long inicio = System.currentTimeMillis();
        String metodo = exchange.getRequest().getMethod().name();
        String ruta = exchange.getRequest().getPath().value();
        // doFinally garantiza medir latencia y status real tanto si triunfa como si falla abajo
        return chain.filter(exchange).doFinally(senal -> log.info("{} {} -> {} en {} ms", metodo, ruta,
                exchange.getResponse().getStatusCode().value(), System.currentTimeMillis() - inicio));
    }
}
```

```salida
$ curl -s -i localhost:8080/api/pedidos/1
HTTP/1.1 200 OK
Content-Type: application/json
Content-Length: 112
Date: Wed, 09 Dec 2026 08:28:55 GMT
X-Reparto-Gateway: reparto-ms

{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1}

$ curl -s localhost:8080/api/conductores/1
{"id":1,"nombre":"Carlos Ruiz","placa":"ABC123"}

$ java -jar gateway/build/libs/gateway-0.0.1-SNAPSHOT.jar
2026-12-09T03:28:55.942-05:00  INFO 22904 --- [gateway] [or-http-epoll-2] c.reparto.gateway.RegistroDePeticiones   : GET /pedidos/1 -> 200 en 203 ms
2026-12-09T03:28:56.108-05:00  INFO 22904 --- [gateway] [or-http-epoll-3] c.reparto.gateway.RegistroDePeticiones   : GET /conductores/1 -> 200 en 19 ms
```

**Nombres que aparecen aquí por primera vez:**

- `@Override`: avisa al compilador que este método reemplaza uno heredado; si no coincide, da error.

La respuesta trae `X-Reparto-Gateway: reparto-ms`. En el log la ruta ya aparece sin `/api`: cuando corre este filtro, `StripPrefix` ya hizo su trabajo.

#### Comprueba que funciona

1. Mira la terminal del gateway. Debes ver: `GET /pedidos/1 -> 200 en … ms`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Filtros», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `/api/pedidos/1` responde un 404 que no trae `requestId`, respondió `pedidos-service`: falta `StripPrefix=1` y la petición le llegó con `/api`. Si no sale la línea en el log, a `RegistroDePeticiones` le falta `@Component`.

### Tema 5: Rate limiting con Redis (429) · Integración · 25 min

#### Explicación

**Qué es:** el **rate limiting** (límite de ritmo) es el torniquete de la entrada: deja pasar tantas peticiones por segundo por cliente y a las demás les responde **429 Too Many Requests**. Spring Cloud Gateway lo hace con el filtro `RequestRateLimiter` y lleva la cuenta en **Redis**, para que varias copias del gateway compartan el mismo contador.

**Para qué sirve:** un cliente con un error (o con malas intenciones) que llame mil veces por segundo no tumba a `pedidos-service`: el gateway lo frena antes de que llegue.

**Cómo se hace:** agregas `redis` a `compose.yaml` y `spring-boot-starter-data-redis-reactive` al gateway, declaras un bean `KeyResolver` que dice a quién contarle (aquí, por dirección IP) y configuras el filtro: `replenishRate` (peticiones por segundo) y `burstCapacity` (cuántas se aguantan de golpe).

#### Ejemplos

```animacion
ms05-rate-limiting
```

**Ejemplo 1 · Redis y la dependencia**

`compose.yaml`

```yaml
services:
  postgres-pedidos:
    image: 'postgres:17-alpine'
    environment:
      - 'POSTGRES_DB=pedidos'
      - 'POSTGRES_USER=pedidos'
      - 'POSTGRES_PASSWORD=pedidos'
    ports:
      - '5433:5432'
  postgres-conductores:
    image: 'postgres:17-alpine'
    environment:
      - 'POSTGRES_DB=conductores'
      - 'POSTGRES_USER=conductores'
      - 'POSTGRES_PASSWORD=conductores'
    ports:
      - '5434:5432'
  kafka:
    image: 'apache/kafka:4.1.1'
    ports:
      - '9092:9092'
  redis:
    # Almacén en memoria compartido para sincronizar tokens de rate limit entre réplicas
    image: 'redis:8-alpine'
    ports:
      - '6379:6379'
```

```salida
$ docker compose up -d redis
 Container reparto-ms-redis-1 Creating 
 Container reparto-ms-redis-1 Created 
 Container reparto-ms-redis-1 Starting 
 Container reparto-ms-redis-1 Started 
```

`gateway/build.gradle.kts`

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
	// Cliente Redis no bloqueante exigido por RequestRateLimiter sobre WebFlux
	implementation("org.springframework.boot:spring-boot-starter-data-redis-reactive")
	implementation("org.springframework.cloud:spring-cloud-starter-gateway-server-webflux")
	implementation("org.springframework.cloud:spring-cloud-starter-netflix-eureka-client")
	testImplementation("org.springframework.boot:spring-boot-starter-actuator-test")
	testImplementation("io.projectreactor:reactor-test")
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

**Ejemplo 2 · El KeyResolver y el filtro**

`gateway/src/main/java/co/reparto/gateway/LimiteConfig.java`

```java
package co.reparto.gateway;

import org.springframework.cloud.gateway.filter.ratelimit.KeyResolver;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import reactor.core.publisher.Mono;

@Configuration
public class LimiteConfig {

    @Bean
    KeyResolver porDireccionIp() {
        // Agrupa la cuota de peticiones por IP de origen; cambiar a header/usuario tras login
        return exchange -> Mono.just(exchange.getRequest().getRemoteAddress().getAddress().getHostAddress());
    }
}
```

`gateway/src/main/resources/application.yml`

```yaml
spring:
  application:
    name: gateway
  data:
    redis:
      host: localhost
      port: 6379
  cloud:
    gateway:
      server:
        webflux:
          default-filters:
            - AddResponseHeader=X-Reparto-Gateway, reparto-ms
          routes:
            - id: pedidos
              uri: lb://pedidos-service
              predicates:
                - Path=/api/pedidos/**
              filters:
                - StripPrefix=1
                - name: RequestRateLimiter
                  args:
                    redis-rate-limiter.replenishRate: 1
                    redis-rate-limiter.burstCapacity: 3
                    key-resolver: "#{@porDireccionIp}"
            - id: conductores-lectura
              uri: lb://conductores-service
              predicates:
                - Path=/api/conductores/**
                - Method=GET
              filters:
                - StripPrefix=1

server:
  port: 8080

eureka:
  client:
    service-url:
      defaultZone: http://localhost:8761/eureka
```

Empaqueta, reinicia el gateway y dispara seis peticiones seguidas:

```salida
$ for i in 1 2 3 4 5 6; do curl -s -o /dev/null -w '%{http_code}\n' localhost:8080/api/pedidos/1; done
200
200
200
429
429
429
```

Tres pasan (la capacidad de ráfaga) y las demás reciben 429.

**Ejemplo 3 · Las cabeceras del límite y la cuenta en Redis**

Una petición frenada y, tres segundos después, otra:

```salida
$ curl -s -i localhost:8080/api/pedidos/1
HTTP/1.1 429 Too Many Requests
X-RateLimit-Remaining: 0
X-RateLimit-Requested-Tokens: 1
X-RateLimit-Burst-Capacity: 3
X-RateLimit-Replenish-Rate: 1
content-length: 0

$ curl -s -i localhost:8080/api/pedidos/1
HTTP/1.1 200 OK
X-RateLimit-Remaining: 2
X-RateLimit-Requested-Tokens: 1
X-RateLimit-Burst-Capacity: 3
X-RateLimit-Replenish-Rate: 1
Content-Type: application/json
Content-Length: 112
Date: Wed, 09 Dec 2026 08:30:00 GMT
X-Reparto-Gateway: reparto-ms

{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1}

$ docker compose exec redis redis-cli keys '*'
request_rate_limiter.{pedidos.127.0.0.1}.tokens
request_rate_limiter.{pedidos.127.0.0.1}.timestamp
```

`X-RateLimit-Remaining` dice cuántas fichas te quedan; se recuperan a una por segundo. Las claves de Redis llevan el `id` de la ruta y la IP del cliente.

#### Comprueba que funciona

1. Ejecuta `docker compose up -d redis`. Debes ver: `Container reparto-ms-redis-1 Started`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Rate limiting con Redis (429)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si todas responden 200, el filtro `RequestRateLimiter` quedó en otra ruta o con otra sangría. Si el gateway no arranca porque no encuentra el bean `porDireccionIp`, el nombre en `key-resolver: "#{@porDireccionIp}"` no coincide con el del método `@Bean`.

### Tema 6: El patrón BFF (Backend for Frontend) · Integración · 25 min

#### Explicación

**Qué es:** un **BFF** (Backend for Frontend) es una API hecha a la medida de una pantalla o de un tipo de cliente. Es como el mesero que arma la bandeja completa en vez de mandarte a tres ventanillas: llama a varios servicios y entrega una sola respuesta con justo lo que esa pantalla necesita.

**Para qué sirve:** la app móvil de Reparto muestra «tu pedido va con Carlos Ruiz». Sin BFF tendría que pedir el pedido, leer el `conductorId` y hacer otra llamada para el nombre, con datos móviles lentos. Con BFF hace una sola llamada y recibe tres campos.

**Cómo se hace:** en el mismo `gateway` agregas un `WebClient.Builder` con `@LoadBalanced` y un `@RestController` en `/movil` que consulta a `pedidos-service`, después a `conductores-service`, y arma el record `PedidoMovil`. Solo junta datos: las reglas del negocio siguen en los servicios.

#### Ejemplos

```animacion
ms05-bff
```

**Ejemplo 1 · Sin BFF: dos llamadas**

```salida
$ curl -s localhost:8080/api/pedidos/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1}

$ curl -s localhost:8080/api/conductores/1
{"id":1,"nombre":"Carlos Ruiz","placa":"ABC123"}
```

**Ejemplo 2 · Con BFF: una llamada**

`gateway/src/main/java/co/reparto/gateway/movil/ClientesConfig.java`

```java
package co.reparto.gateway.movil;

import org.springframework.cloud.client.loadbalancer.LoadBalanced;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.reactive.function.client.WebClient;

@Configuration
public class ClientesConfig {

    @Bean
    // Permite resolver lb://servicio usando Eureka antes de disparar la llamada reactiva
    @LoadBalanced
    WebClient.Builder webClientBuilder() {
        return WebClient.builder();
    }
}
```

`gateway/src/main/java/co/reparto/gateway/movil/MovilController.java`

```java
package co.reparto.gateway.movil;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/movil")
public class MovilController {

    record Pedido(long id, String estado, Long conductorId) {
    }

    record Conductor(String nombre) {
    }

    record PedidoMovil(long pedido, String estado, String conductor) {
    }

    private final WebClient pedidos;
    private final WebClient conductores;

    public MovilController(WebClient.Builder builder) {
        this.pedidos = builder.baseUrl("http://pedidos-service").build();
        this.conductores = builder.baseUrl("http://conductores-service").build();
    }

    @GetMapping("/pedidos/{id}")
    public Mono<PedidoMovil> pedido(@PathVariable long id) {
        return pedidos.get().uri("/pedidos/{id}", id).retrieve().bodyToMono(Pedido.class)
                .flatMap(pedido -> pedido.conductorId() == null
                        ? Mono.just(new PedidoMovil(pedido.id(), pedido.estado(), null))
                        : conductores.get().uri("/conductores/{id}", pedido.conductorId()).retrieve()
                                .bodyToMono(Conductor.class)
                                .map(conductor -> new PedidoMovil(pedido.id(), pedido.estado(), conductor.nombre())));
    }
}
```

```salida
$ curl -s localhost:8080/movil/pedidos/1
{"pedido":1,"estado":"ASIGNADO","conductor":"Carlos Ruiz"}

$ curl -s localhost:8080/movil/pedidos/9
{"pedido":9,"estado":"CREADO","conductor":null}
```

El pedido 1 llega con el nombre del conductor; el 9, que nadie ha asignado, llega con `"conductor":null` y sin llamar a conductores.

#### Comprueba que funciona

1. Empaqueta y reinicia el gateway; ejecuta `curl -s localhost:8080/movil/pedidos/1`. Debes ver: `{"pedido":1,"estado":"ASIGNADO","conductor":"Carlos Ruiz"}`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El patrón BFF (Backend for Frontend)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si responde 500, mira el log del gateway: lo más común es que el servicio aún no esté en Eureka (espera 30 segundos) o que al `WebClient.Builder` le falte `@LoadBalanced` y no pueda resolver el nombre `pedidos-service`.

### Tema 7: El error más común: la ruta no coincide (404 del gateway) · Integración · 15 min

#### Explicación

**Qué es:** el predicado `Path=/api/pedidos` solo acepta exactamente esa dirección. `/api/pedidos/1` no coincide, ninguna ruta la recibe y el gateway responde 404 sin llamar a ningún servicio.

**Para qué sirve:** es el error que más tiempo quita con un gateway, porque parece que el servicio perdió el pedido. La pista está en quién responde: el 404 del gateway trae `requestId`; el 404 de un servicio de Reparto trae `detail`.

**Cómo se hace:** miras el cuerpo del 404, compruebas que el servicio sí responde por su puerto y corriges el predicado con `/**`, que acepta todo lo que venga después.

#### Ejemplos

```animacion
ms05-ruta-no-coincide
```

**Ejemplo 1 · El error**

La ruta de pedidos sin `/**`:

`gateway/src/main/resources/application.yml`

```yaml
spring:
  application:
    name: gateway
  data:
    redis:
      host: localhost
      port: 6379
  cloud:
    gateway:
      server:
        webflux:
          default-filters:
            - AddResponseHeader=X-Reparto-Gateway, reparto-ms
          routes:
            - id: pedidos
              uri: lb://pedidos-service
              predicates:
                - Path=/api/pedidos
              filters:
                - StripPrefix=1
                - name: RequestRateLimiter
                  args:
                    redis-rate-limiter.replenishRate: 1
                    redis-rate-limiter.burstCapacity: 3
                    key-resolver: "#{@porDireccionIp}"
            - id: conductores-lectura
              uri: lb://conductores-service
              predicates:
                - Path=/api/conductores/**
                - Method=GET
              filters:
                - StripPrefix=1

server:
  port: 8080

eureka:
  client:
    service-url:
      defaultZone: http://localhost:8761/eureka
```

```salida
$ curl -s -o /dev/null -w '%{http_code}\n' localhost:8080/api/pedidos
200

$ curl -s localhost:8080/api/pedidos/1
{"timestamp":"2026-12-09T08:35:00.754Z","path":"/api/pedidos/1","status":404,"error":"Not Found","requestId":"64056946-2"}

$ curl -s localhost:8081/pedidos/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1}

$ java -jar gateway/build/libs/gateway-0.0.1-SNAPSHOT.jar
2026-12-09T03:35:00.571-05:00  INFO 12082 --- [gateway] [or-http-epoll-4] c.reparto.gateway.RegistroDePeticiones   : GET /pedidos -> 200 en 586 ms
```

La lista (`/api/pedidos`) funciona, pero el pedido 1 da 404 en el gateway mientras `pedidos-service` lo entrega sin problema. En el log solo quedó la primera petición: la segunda nunca entró a una ruta.

**Ejemplo 2 · El arreglo**

`gateway/src/main/resources/application.yml`

```yaml
spring:
  application:
    name: gateway
  data:
    redis:
      host: localhost
      port: 6379
  cloud:
    gateway:
      server:
        webflux:
          default-filters:
            - AddResponseHeader=X-Reparto-Gateway, reparto-ms
          routes:
            - id: pedidos
              uri: lb://pedidos-service
              predicates:
                - Path=/api/pedidos/**
              filters:
                - StripPrefix=1
                - name: RequestRateLimiter
                  args:
                    redis-rate-limiter.replenishRate: 1
                    redis-rate-limiter.burstCapacity: 3
                    key-resolver: "#{@porDireccionIp}"
            - id: conductores-lectura
              uri: lb://conductores-service
              predicates:
                - Path=/api/conductores/**
                - Method=GET
              filters:
                - StripPrefix=1

server:
  port: 8080

eureka:
  client:
    service-url:
      defaultZone: http://localhost:8761/eureka
```

```salida
$ curl -s localhost:8080/api/pedidos/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1}

$ java -jar gateway/build/libs/gateway-0.0.1-SNAPSHOT.jar
2026-12-09T03:35:46.319-05:00  INFO 16810 --- [gateway] [or-http-epoll-4] c.reparto.gateway.RegistroDePeticiones   : GET /pedidos/1 -> 200 en 440 ms
```

#### Comprueba que funciona

1. Quita `/**` del `Path` de pedidos, empaqueta, reinicia y ejecuta `curl -s localhost:8080/api/pedidos/1`. Debes ver: `"path":"/api/pedidos/1","status":404,"error":"Not Found","requestId":"…"`.
2. Ejecuta `curl -s localhost:8081/pedidos/1`. Debes ver: el pedido 1 completo: el servicio está bien.
3. Vuelve a `Path=/api/pedidos/**`, empaqueta, reinicia y repite el paso 1. Debes ver: el pedido 1 y, en el log del gateway, `GET /pedidos/1 -> 200 en … ms`.

**Rompe y comprueba · 2 min:** quita `/**` del predicado `Path` de pedidos en `gateway/src/main/resources/application.yml` y pide `/api/pedidos/1`. El gateway devolverá `404 Not Found`; restaura `/**` y comprueba.

**Si no ves eso:** si después del arreglo sigue el 404, arrancaste el `.jar` viejo: corre `./gradlew :gateway:bootJar` antes de `java -jar`. Si el 404 trae `detail`, la ruta sí coincidió y el que no encuentra el pedido es `pedidos-service`.


## Autoevaluación del capítulo

```practica
id: ms5-gateway
pregunta: ¿Qué es un API Gateway?
opciones:
- Una base de datos compartida
- [x] Un punto de entrada único que recibe las peticiones y las enruta al servicio correcto
- Un servicio de correo
- Un balanceador de disco
pista: La puerta de entrada al sistema.
paso: Sin gateway, el cliente tendría que conocer cada servicio.
paso: El gateway centraliza entrada, enrutado y preocupaciones transversales.
```

```practica
id: ms5-transversal
pregunta: ¿Qué tarea transversal suele vivir en el API Gateway?
opciones:
- La lógica de negocio de cada dominio
- [x] Autenticación, límite de peticiones (rate limiting) y enrutado
- El esquema de la base de datos
- Las pruebas unitarias
pista: Lo común a todas las peticiones, en un solo sitio.
paso: Validar token o limitar peticiones en cada servicio se duplicaría.
paso: El gateway lo hace una vez, en la entrada.
```
