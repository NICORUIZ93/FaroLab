# Módulo 4: Service Discovery y configuración centralizada

**Objetivo:** dejar de escribir direcciones fijas entre servicios: registrar cada servicio en un Eureka Server, llamar por nombre con balanceo de carga (`@LoadBalanced` y `lb://`), sacar la configuración común a un Spring Cloud Config Server con perfiles por entorno y reconocer cuándo un servicio no quedó registrado.

**Para practicar:** el proyecto `reparto-ms` del capítulo 3, con `docker compose up -d` hecho. Desde este capítulo hay cinco procesos: empaqueta todo con `./gradlew bootJar` y arranca cada uno con `java -jar` en su propia terminal, siempre desde la raíz de `reparto-ms`.

**Vienes de:** [Módulo 3: Comunicación asíncrona con eventos](/curso/spring-microservices/3).

**Sigues con:** [Módulo 5: API Gateway](/curso/spring-microservices/5).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 10 min

#### Explicación

Hasta ahora `pedidos-service` tiene escrita la dirección de conductores: `http://localhost:8082`. Si conductores cambia de puerto, o se arrancan dos copias para aguantar más carga, hay que tocar la configuración de pedidos. Y cada servicio repite ajustes en su propio `application.yml`. Este capítulo agrega dos servicios de infraestructura de **Spring Cloud** (release train 2026.0.0, el compatible con Spring Boot 4.2): un directorio de servicios y un servidor de configuración.

```mermaid
flowchart LR
    ped["pedidos-service"] -->|"se registra / pregunta"| eu["eureka-server :8761<br/>(nuevo)"]
    con["conductores-service<br/>(1 o más copias)"] -->|"se registra"| eu
    ped -->|"lb://conductores-service"| con
    cfg["config-server :8888<br/>(nuevo)"] -.->|"configuración"| ped
    cfg -.-> con
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class eu,cfg nuevo
```

#### Ejemplos

```animacion
ms04-donde-estamos
```

**Ejemplo 1 · El punto de partida**

Con el código del capítulo 3, la dirección de conductores está fija en pedidos:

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
  kafka:
    bootstrap-servers: localhost:9092
    producer:
      value-serializer: org.springframework.kafka.support.serializer.JacksonJsonSerializer
      properties:
        spring.json.type.mapping: pedidoCreado:co.reparto.pedidos.evento.PedidoCreado,pedidoEntregado:co.reparto.pedidos.evento.PedidoEntregado

server:
  port: 8081

management:
  endpoint:
    health:
      show-details: always
```

```salida
$ curl -s -X POST localhost:8081/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Camilo Vera","direccion":"Calle 100 # 19-61","valor":27000}'
{"id":6,"cliente":"Camilo Vera","direccion":"Calle 100 # 19-61","valor":27000,"estado":"CREADO","conductorId":null}

$ curl -s -X PUT localhost:8081/pedidos/6/conductor/1
{"id":6,"cliente":"Camilo Vera","direccion":"Calle 100 # 19-61","valor":27000,"estado":"ASIGNADO","conductorId":1}

$ curl -s -X PUT localhost:8081/pedidos/6/entrega
{"id":6,"cliente":"Camilo Vera","direccion":"Calle 100 # 19-61","valor":27000,"estado":"ENTREGADO","conductorId":1}

$ ./gradlew :notificaciones-service:bootRun
2026-12-09T02:59:18.196-05:00  INFO 27170 --- [notificaciones-service] [ntainer#0-0-C-1] c.r.n.NotificacionesListener             : Aviso a Camilo Vera: recibimos tu pedido 6 para Calle 100 # 19-61
2026-12-09T02:59:18.325-05:00  INFO 27170 --- [notificaciones-service] [ntainer#0-0-C-1] c.r.n.NotificacionesListener             : Aviso: el pedido 6 fue entregado por el conductor 1
```

Todo funciona, pero solo mientras conductores viva exactamente en `localhost:8082`.

#### Comprueba que funciona

1. Con Kafka y las bases arriba, arranca los tres servicios del capítulo 3 y crea un pedido. Debes ver: en la terminal de notificaciones, `Aviso a <cliente>: recibimos tu pedido <id> …`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si no llega el aviso, Kafka no está arriba (`docker compose ps`) o notificaciones no tiene su `spring.json.type.mapping`. Si el arranque de pedidos falla con `Connection to localhost:5433 refused`, faltó `docker compose up -d`.

### Tema 2: Service Discovery (Eureka Server y cliente) · Aplicación · 30 min

#### Explicación

**Qué es:** **Service Discovery** (descubrimiento de servicios) es un directorio telefónico vivo: cada servicio, al arrancar, se anota con su nombre y su dirección, y renueva la anotación cada 30 segundos. **Eureka Server** es ese directorio; cada servicio usa el **cliente de Eureka** para anotarse y para buscar a los demás.

**Para qué sirve:** `pedidos-service` ya no necesita saber en qué máquina ni en qué puerto vive conductores: pregunta por el nombre `conductores-service`. Si arrancas otra copia o cambias el puerto, el directorio se actualiza solo.

**Cómo se hace:** generas `eureka-server` con start.spring.io, le pones `@EnableEurekaServer` y el puerto 8761. En los tres servicios agregas `spring-cloud-starter-netflix-eureka-client`, el BOM de Spring Cloud y la dirección del directorio (`defaultZone`).

#### Ejemplos

```animacion
ms04-eureka
```

**Ejemplo 1 · El servidor**

Desde la raíz de `reparto-ms`:

```salida
$ curl -s https://start.spring.io/starter.zip -d type=gradle-project-kotlin -d language=java -d bootVersion=4.2.0 -d javaVersion=25 -d groupId=co.reparto -d artifactId=eureka-server -d name=eureka-server -d packageName=co.reparto.eureka -d baseDir=eureka-server -d dependencies=cloud-eureka-server -o eureka-server.zip && unzip -q eureka-server.zip && rm eureka-server.zip

$ rm -r eureka-server/gradlew eureka-server/gradlew.bat eureka-server/gradle eureka-server/settings.gradle.kts eureka-server/HELP.md eureka-server/src/main/resources/application.properties
```

Quita las versiones de los plugins en su `build.gradle.kts` (como siempre) y agrégalo al `include`. start.spring.io ya trae el BOM de Spring Cloud 2026.0.0:

`settings.gradle.kts`

```kotlin
rootProject.name = "reparto-ms"

include("pedidos-service", "conductores-service", "notificaciones-service", "eureka-server")
```

`eureka-server/build.gradle.kts`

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

// BOM centralizado para alinear versiones compatibles de Eureka y Spring Boot
extra["springCloudVersion"] = "2026.0.0"

dependencies {
	// Convierte esta app en el servidor de registro y descubrimiento de instancias
	implementation("org.springframework.cloud:spring-cloud-starter-netflix-eureka-server")
	testImplementation("org.springframework.boot:spring-boot-starter-test")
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

`eureka-server/src/main/java/co/reparto/eureka/EurekaServerApplication.java`

```java
package co.reparto.eureka;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.netflix.eureka.server.EnableEurekaServer;

@SpringBootApplication
// Activa el tablero y endpoints REST del directorio Eureka Server
@EnableEurekaServer
public class EurekaServerApplication {

	public static void main(String[] args) {
		SpringApplication.run(EurekaServerApplication.class, args);
	}

}
```

**Nombres que aparecen aquí por primera vez:**

- `@SpringBootApplication`: marca la clase que arranca la aplicación.

`eureka-server/src/main/resources/application.yml`

```yaml
spring:
  application:
    name: eureka-server

server:
  port: 8761

eureka:
  instance:
    hostname: localhost
  client:
    register-with-eureka: false
    fetch-registry: false
    service-url:
      defaultZone: http://localhost:8761/eureka
```

`register-with-eureka: false` y `fetch-registry: false` le dicen que es el directorio, no un servicio más.

**Ejemplo 2 · Los clientes**

En `pedidos-service`, `conductores-service` y `notificaciones-service` cambia lo mismo: el `build.gradle.kts` y el final del `application.yml`.

`conductores-service/build.gradle.kts`

<details>
<summary>Red de seguridad: ver código completo (46 líneas)</summary>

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
	// Registra el servicio en Eureka y refresca el catálogo local de instancias
	implementation("org.springframework.cloud:spring-cloud-starter-netflix-eureka-client")
	implementation("org.springframework.boot:spring-boot-starter-actuator")
	implementation("org.springframework.boot:spring-boot-starter-data-jpa")
	implementation("org.springframework.boot:spring-boot-starter-flyway")
	implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	implementation("org.flywaydb:flyway-database-postgresql")
	runtimeOnly("org.postgresql:postgresql")
	testImplementation("org.springframework.boot:spring-boot-starter-actuator-test")
	testImplementation("org.springframework.boot:spring-boot-starter-validation-test")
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

eureka:
  client:
    service-url:
      defaultZone: http://localhost:8761/eureka
```

Empaqueta todo y arranca el directorio y dos servicios, cada uno en su terminal:

```salida
$ ./gradlew bootJar

BUILD SUCCESSFUL in 4s

$ ls */build/libs/*-SNAPSHOT.jar
conductores-service/build/libs/conductores-service-0.0.1-SNAPSHOT.jar
eureka-server/build/libs/eureka-server-0.0.1-SNAPSHOT.jar
notificaciones-service/build/libs/notificaciones-service-0.0.1-SNAPSHOT.jar
pedidos-service/build/libs/pedidos-service-0.0.1-SNAPSHOT.jar

$ java -jar eureka-server/build/libs/eureka-server-0.0.1-SNAPSHOT.jar
2026-12-09T03:05:31.970-05:00  INFO 17870 --- [eureka-server] [       Thread-9] e.s.EurekaServerInitializerConfiguration : Started Eureka Server
2026-12-09T03:05:31.974-05:00  INFO 17870 --- [eureka-server] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8761 (http) with context path '/'
2026-12-09T03:05:50.059-05:00  INFO 17870 --- [eureka-server] [nio-8761-exec-1] c.n.e.registry.AbstractInstanceRegistry  : Registered instance CONDUCTORES-SERVICE/192.0.2.2:conductores-service:8082 with status UP (replication=false)
2026-12-09T03:05:59.617-05:00  INFO 17870 --- [eureka-server] [nio-8761-exec-5] c.n.e.registry.AbstractInstanceRegistry  : Registered instance PEDIDOS-SERVICE/192.0.2.2:pedidos-service:8081 with status UP (replication=false)

$ java -jar pedidos-service/build/libs/pedidos-service-0.0.1-SNAPSHOT.jar
2026-12-09T03:04:59.483-05:00  INFO 15280 --- [pedidos-service] [           main] o.s.c.n.e.s.EurekaServiceRegistry        : Registering application PEDIDOS-SERVICE with eureka with status UP
2026-12-09T03:04:59.505-05:00  INFO 15280 --- [pedidos-service] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8081 (http) with context path '/'
2026-12-09T03:04:59.562-05:00  INFO 15280 --- [pedidos-service] [foReplicator-%d] com.netflix.discovery.DiscoveryClient    : DiscoveryClient_PEDIDOS-SERVICE/192.0.2.2:pedidos-service:8081 - registration status: 204
```

**Ejemplo 3 · Leer el directorio**

```salida
$ curl -s localhost:8761/eureka/apps | grep -E '<instanceId>|<status>'
      <instanceId>192.0.2.2:conductores-service:8082</instanceId>
      <status>UP</status>
      <instanceId>192.0.2.2:pedidos-service:8081</instanceId>
      <status>UP</status>
```

Cada servicio aparece con su nombre, su dirección y `UP`. El identificador empieza por el nombre o la IP de tu máquina, así que el tuyo será distinto. También puedes abrir `http://localhost:8761` en el navegador para ver el tablero de Eureka.

#### Comprueba que funciona

1. Ejecuta el `curl` del ejemplo 3. Debes ver: una línea `<instanceId>…:pedidos-service:8081</instanceId>` seguida de `<status>UP</status>`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Service Discovery (Eureka Server y cliente)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el servicio repite `registration failed Cannot execute request on any known server`, Eureka no está arriba o el `defaultZone` está mal escrito (tema 6). Si Gradle no encuentra `spring-cloud-starter-netflix-eureka-client`, falta el bloque `dependencyManagement` con el BOM.

### Tema 3: Balanceo con @LoadBalanced · Aplicación · 25 min

#### Explicación

**Qué es:** el **balanceo de carga del lado del cliente** reparte las llamadas entre todas las copias de un servicio, como un cajero que manda a cada cliente a la ventanilla que sigue. **`@LoadBalanced`** marca un `RestClient.Builder` para que, en vez de buscar una máquina llamada `conductores-service`, le pida a Eureka las copias registradas y elija una por turnos.

**Para qué sirve:** si conductores recibe mucha carga, arrancas otra copia en otro puerto y pedidos empieza a usar las dos sin cambiar nada. Si una copia se cae, las llamadas siguen yendo a la otra.

**Cómo se hace:** primero con un `RestClient.Builder` anotado con `@LoadBalanced` y la dirección `http://conductores-service`. Después, la forma corta para la HTTP Interface del capítulo 2: dejar `@ImportHttpServices` y escribir `base-url: lb://conductores-service`; Spring Cloud agrega el balanceo al ver el esquema `lb`.

#### Ejemplos

```animacion
ms04-loadbalanced
```

**Ejemplo 1 · @LoadBalanced en un RestClient.Builder**

`ClientesHttpConfig` arma el cliente a mano con un builder balanceado (y se quita el bloque `spring.http.serviceclient` del `application.yml`):

`pedidos-service/src/main/java/co/reparto/pedidos/conductor/ClientesHttpConfig.java`

```java
package co.reparto.pedidos.conductor;

import org.springframework.cloud.client.loadbalancer.LoadBalanced;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.support.RestClientAdapter;
import org.springframework.web.service.invoker.HttpServiceProxyFactory;

@Configuration
public class ClientesHttpConfig {

    @Bean
    @LoadBalanced
    RestClient.Builder restClientBuilder() {
        return RestClient.builder();
    }

    @Bean
    ConductoresClient conductoresClient(RestClient.Builder builder) {
        RestClient http = builder.baseUrl("http://conductores-service").build();
        return HttpServiceProxyFactory.builderFor(RestClientAdapter.create(http))
                .build()
                .createClient(ConductoresClient.class);
    }
}
```

Vuelve a empaquetar (`./gradlew bootJar`), reinicia pedidos y asigna:

```salida
$ curl -s -X PUT localhost:8081/pedidos/1/conductor/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1}

$ java -jar pedidos-service/build/libs/pedidos-service-0.0.1-SNAPSHOT.jar
2026-12-09T03:07:54.434-05:00  INFO 28834 --- [pedidos-service] [nio-8081-exec-1] c.reparto.pedidos.pedido.PedidoService   : Pedido 1 asignado a Carlos Ruiz
```

`http://conductores-service` no es una máquina real: el builder balanceado lo cambió por la dirección que dio Eureka.

**Ejemplo 2 · La forma corta: lb:// en el grupo**

`ClientesHttpConfig` vuelve a ser el del capítulo 2 y el `application.yml` conserva los timeouts; solo cambia `base-url`:

`pedidos-service/src/main/java/co/reparto/pedidos/conductor/ClientesHttpConfig.java` <!-- c4-lb-2 -->

```java
package co.reparto.pedidos.conductor;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.service.registry.ImportHttpServices;

@Configuration
// Vuelve al proxy declarativo estándar: lb:// en application.yml resuelve el balanceo
@ImportHttpServices(group = "conductores", types = ConductoresClient.class)
public class ClientesHttpConfig {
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
  http:
    serviceclient:
      conductores:
        base-url: lb://conductores-service
        connect-timeout: 1s
        read-timeout: 2s
  kafka:
    bootstrap-servers: localhost:9092
    producer:
      value-serializer: org.springframework.kafka.support.serializer.JacksonJsonSerializer
      properties:
        spring.json.type.mapping: pedidoCreado:co.reparto.pedidos.evento.PedidoCreado,pedidoEntregado:co.reparto.pedidos.evento.PedidoEntregado

server:
  port: 8081

management:
  endpoint:
    health:
      show-details: always

eureka:
  client:
    service-url:
      defaultZone: http://localhost:8761/eureka
```

**Ejemplo 3 · Dos copias de conductores**

Para ver quién atiende, `ConductorController` escribe en el log el puerto de su copia:

`conductores-service/src/main/java/co/reparto/conductores/conductor/ConductorController.java`

<details>
<summary>Red de seguridad: ver código completo (54 líneas)</summary>

```java
package co.reparto.conductores.conductor;

import jakarta.validation.Valid;
import java.time.Duration;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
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

    private static final Logger log = LoggerFactory.getLogger(ConductorController.class);

    private final ConductorService servicio;
    private final Duration demora;
    private final int puerto;

    public ConductorController(ConductorService servicio, @Value("${conductores.demora:0s}") Duration demora,
            @Value("${server.port}") int puerto) {
        this.servicio = servicio;
        this.demora = demora;
        // Captura el puerto real de esta réplica para comprobar el balanceo en los logs
        this.puerto = puerto;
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
        Thread.sleep(demora);
        // Evidencia visual en consola de qué instancia atendió cada petición
        log.info("Conductor {} consultado en la instancia del puerto {}", id, puerto);
        return servicio.buscar(id);
    }
}
```

</details>

**Nombres que aparecen aquí por primera vez:**

- `@Value`: inyecta un valor de la configuración.

Empaqueta, arranca una copia normal y otra con `--server.port=8092`, espera unos 30 segundos (lo que tarda pedidos en refrescar su copia del directorio) y haz cuatro asignaciones:

```salida
$ curl -s localhost:8761/eureka/apps/CONDUCTORES-SERVICE | grep -E '<instanceId>|<status>'
    <instanceId>192.0.2.2:conductores-service:8082</instanceId>
    <status>UP</status>
    <instanceId>192.0.2.2:conductores-service:8092</instanceId>
    <status>UP</status>

$ for i in 1 2 3 4; do curl -s -o /dev/null -w '%{http_code}\n' -X PUT localhost:8081/pedidos/1/conductor/1; done
200
200
200
200

$ java -jar conductores-service/build/libs/conductores-service-0.0.1-SNAPSHOT.jar
2026-12-09T03:10:06.724-05:00  INFO 1509 --- [conductores-service] [nio-8082-exec-1] c.r.c.conductor.ConductorController      : Conductor 1 consultado en la instancia del puerto 8082
2026-12-09T03:10:07.460-05:00  INFO 1509 --- [conductores-service] [nio-8082-exec-2] c.r.c.conductor.ConductorController      : Conductor 1 consultado en la instancia del puerto 8082

$ java -jar conductores-service/build/libs/conductores-service-0.0.1-SNAPSHOT.jar --server.port=8092
2026-12-09T03:10:07.193-05:00  INFO 2146 --- [conductores-service] [nio-8092-exec-2] c.r.c.conductor.ConductorController      : Conductor 1 consultado en la instancia del puerto 8092
2026-12-09T03:10:07.487-05:00  INFO 2146 --- [conductores-service] [nio-8092-exec-3] c.r.c.conductor.ConductorController      : Conductor 1 consultado en la instancia del puerto 8092
```

Dos llamadas para cada copia: el balanceador las reparte por turnos (round robin).

#### Comprueba que funciona

1. Arranca la segunda copia con `--server.port=8092` y ejecuta `curl -s localhost:8761/eureka/apps/CONDUCTORES-SERVICE | grep -E '<instanceId>|<status>'`. Debes ver: dos `<instanceId>`, uno terminado en `:8082` y otro en `:8092`.
2. Espera 30 segundos, haz cuatro asignaciones y mira las dos terminales de conductores. Debes ver: `Conductor 1 consultado en la instancia del puerto 8082` en una y `… del puerto 8092` en la otra.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Balanceo con @LoadBalanced», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si pedidos responde 503 con `conductores-service no responde`, quedó `http://conductores-service` sin balanceo: usa `lb://` o el builder con `@LoadBalanced`. Si todas las llamadas van a una sola copia, pedidos aún no refrescó el directorio: espera y repite.

### Tema 4: Spring Cloud Config Server · Aplicación · 30 min

#### Explicación

**Qué es:** **Spring Cloud Config Server** es un servicio que guarda la configuración de todos los demás y se la entrega por HTTP cuando arrancan. Es como la cartelera de la administración del edificio: una sola hoja con las reglas, en vez de una copia pegada en cada puerta.

**Para qué sirve:** ajustes que hoy tendrías que repetir en tres `application.yml` (qué endpoints de Actuator se exponen, el correo de soporte) viven en un solo lugar. Cambias un archivo y todos los servicios lo reciben al reiniciar.

**Cómo se hace:** generas `config-server` (puerto 8888) con `@EnableConfigServer` y el perfil `native`, que lee archivos de la carpeta `config/` de la raíz (en producción suele ser un repositorio Git). En cada servicio agregas `spring-cloud-starter-config` y `spring.config.import: "optional:configserver:http://localhost:8888"`.

#### Ejemplos

```animacion
ms04-config-server
```

**Ejemplo 1 · El servidor y la carpeta config**

```salida
$ curl -s https://start.spring.io/starter.zip -d type=gradle-project-kotlin -d language=java -d bootVersion=4.2.0 -d javaVersion=25 -d groupId=co.reparto -d artifactId=config-server -d name=config-server -d packageName=co.reparto.config -d baseDir=config-server -d dependencies=cloud-config-server -o config-server.zip && unzip -q config-server.zip && rm config-server.zip

$ rm -r config-server/gradlew config-server/gradlew.bat config-server/gradle config-server/settings.gradle.kts config-server/HELP.md config-server/src/main/resources/application.properties
```

Agrega `"config-server"` al `include` de `settings.gradle.kts`, quita las versiones de los plugins y escribe:

`config-server/src/main/java/co/reparto/config/ConfigServerApplication.java`

```java
package co.reparto.config;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.config.server.EnableConfigServer;

@SpringBootApplication
// Levanta el servidor centralizado de propiedades consumido al arranque de cada servicio
@EnableConfigServer
public class ConfigServerApplication {

	public static void main(String[] args) {
		SpringApplication.run(ConfigServerApplication.class, args);
	}

}
```

`config-server/src/main/resources/application.yml`

```yaml
spring:
  application:
    name: config-server
  profiles:
    # Modo native lee archivos locales en vez de exigir un repositorio Git remoto
    active: native
  cloud:
    config:
      server:
        native:
          search-locations: file:./config

server:
  # Puerto estándar de Spring Cloud Config Server para que los clientes lo ubiquen
  port: 8888
```

`config/application.yml` vale para todos los servicios; `config/<nombre>.yml`, solo para el servicio con ese `spring.application.name`:

`config/application.yml`

```yaml
management:
  endpoints:
    web:
      exposure:
        # Expone /actuator/info globalmente sin duplicarlo en cada microservicio
        include: health,info
  info:
    env:
      enabled: true

# Bloque compartido por todos los servicios que consultan este Config Server
info:
  sistema: reparto-ms
```

`config/pedidos-service.yml`

```yaml
info:
  entorno: desarrollo
  soporte: soporte-pedidos@reparto.co
```

`config/conductores-service.yml`

```yaml
info:
  entorno: desarrollo
  soporte: soporte-conductores@reparto.co
```

Empaqueta y arráncalo desde la raíz (por eso `file:./config` encuentra la carpeta):

```salida
$ java -jar config-server/build/libs/config-server-0.0.1-SNAPSHOT.jar
2026-12-09T03:12:15.222-05:00  INFO 18239 --- [config-server] [           main] c.r.config.ConfigServerApplication       : The following 1 profile is active: "native"
2026-12-09T03:12:20.453-05:00  INFO 18239 --- [config-server] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8888 (http) with context path '/'
2026-12-09T03:12:20.495-05:00  INFO 18239 --- [config-server] [           main] c.r.config.ConfigServerApplication       : Started ConfigServerApplication in 6.927 seconds (process running for 8.024)

$ curl -s localhost:8888/pedidos-service/default
{"name":"pedidos-service","profiles":["default"],"label":null,"version":null,"state":null,"propertySources":[{"name":"file:config/pedidos-service.yml","source":{"info.entorno":"desarrollo","info.soporte":"soporte-pedidos@reparto.co"}},{"name":"file:config/application.yml","source":{"management.endpoints.web.exposure.include":"health,info","management.info.env.enabled":true,"info.sistema":"reparto-ms"}}]}
```

La respuesta junta lo propio de `pedidos-service` con lo común de `application.yml`.

**Ejemplo 2 · Los clientes**

En los tres servicios: la dependencia y una línea en el `application.yml`.

`pedidos-service/build.gradle.kts`

<details>
<summary>Red de seguridad: ver código completo (49 líneas)</summary>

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
	// Cliente de configuración remota: descarga propiedades antes de inicializar beans
	implementation("org.springframework.cloud:spring-cloud-starter-config")
	implementation("org.springframework.cloud:spring-cloud-starter-netflix-eureka-client")
	implementation("org.springframework.boot:spring-boot-starter-actuator")
	implementation("org.springframework.boot:spring-boot-starter-data-jpa")
	implementation("org.springframework.boot:spring-boot-starter-flyway")
	implementation("org.springframework.boot:spring-boot-starter-kafka")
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

`pedidos-service/src/main/resources/application.yml`

```yaml
spring:
  application:
    name: pedidos-service
  config:
    import: "optional:configserver:http://localhost:8888"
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
        base-url: lb://conductores-service
        connect-timeout: 1s
        read-timeout: 2s
  kafka:
    bootstrap-servers: localhost:9092
    producer:
      value-serializer: org.springframework.kafka.support.serializer.JacksonJsonSerializer
      properties:
        spring.json.type.mapping: pedidoCreado:co.reparto.pedidos.evento.PedidoCreado,pedidoEntregado:co.reparto.pedidos.evento.PedidoEntregado

server:
  port: 8081

management:
  endpoint:
    health:
      show-details: always

eureka:
  client:
    service-url:
      defaultZone: http://localhost:8761/eureka
```

Empaqueta y reinicia pedidos y conductores:

```salida
$ java -jar pedidos-service/build/libs/pedidos-service-0.0.1-SNAPSHOT.jar
2026-12-09T03:21:34.334-05:00  INFO 26442 --- [pedidos-service] [           main] o.s.c.c.c.ConfigServerConfigDataLoader   : Located environment: name=application, profiles=[default], label=null, version=null, state=null
2026-12-09T03:21:34.358-05:00  INFO 26442 --- [pedidos-service] [           main] o.s.c.c.c.ConfigServerConfigDataLoader   : Located environment: name=pedidos-service, profiles=[default], label=null, version=null, state=null
2026-12-09T03:21:57.307-05:00  INFO 26442 --- [pedidos-service] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8081 (http) with context path '/'

$ curl -s localhost:8081/actuator/info
{"entorno":"desarrollo","soporte":"soporte-pedidos@reparto.co","sistema":"reparto-ms"}

$ curl -s localhost:8082/actuator/info
{"entorno":"desarrollo","soporte":"soporte-conductores@reparto.co","sistema":"reparto-ms"}
```

Ningún `application.yml` de los servicios dice `info.entorno` ni expone `/actuator/info`: todo llegó del Config Server. `optional:` deja arrancar al servicio aunque el Config Server esté apagado.

#### Comprueba que funciona

1. Arranca `config-server` desde la raíz y ejecuta `curl -s localhost:8888/pedidos-service/default`. Debes ver: un JSON con `"name":"file:config/pedidos-service.yml"` y `"info.entorno":"desarrollo"`.
2. Reinicia `pedidos-service`. Debes ver: `Located environment: name=pedidos-service, profiles=[default]`.
3. Ejecuta `curl -s localhost:8081/actuator/info`. Debes ver: `{"entorno":"desarrollo","soporte":"soporte-pedidos@reparto.co","sistema":"reparto-ms"}`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Spring Cloud Config Server», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el paso 1 devuelve `"propertySources":[]`, arrancaste `config-server` desde otra carpeta y `file:./config` no encontró los archivos: arráncalo desde la raíz. Si `/actuator/info` responde 404, el servicio arrancó antes que el Config Server: reinícialo.

### Tema 5: Perfiles por entorno · Aplicación · 20 min

#### Explicación

**Qué es:** un **perfil** (profile) es un nombre para un entorno: `dev`, `prod`. El Config Server busca, además de `pedidos-service.yml`, el archivo `pedidos-service-<perfil>.yml`, y lo que diga ese archivo gana.

**Para qué sirve:** el mismo `.jar` corre en tu computador y en producción; lo único que cambia es el perfil con el que arranca. En producción quieres menos ruido en el log y otros datos de contacto, sin recompilar nada.

**Cómo se hace:** creas `config/pedidos-service-prod.yml` con solo lo que cambia, lo consultas en `/pedidos-service/prod` y arrancas el servicio con `--spring.profiles.active=prod`.

#### Ejemplos

```animacion
ms04-perfiles
```

**Ejemplo 1 · El archivo del perfil prod**

`config/pedidos-service-prod.yml`

```yaml
info:
  entorno: produccion

# Reduce ruido de logs en producción sobrescribiendo la configuración base sin tocar el JAR
logging:
  level:
    co.reparto: WARN
```

El Config Server lee la carpeta en cada consulta, así que no hay que reiniciarlo:

```salida
$ curl -s localhost:8888/pedidos-service/prod
{"name":"pedidos-service","profiles":["prod"],"label":null,"version":null,"state":null,"propertySources":[{"name":"file:config/pedidos-service-prod.yml","source":{"info.entorno":"produccion","logging.level.co.reparto":"WARN"}},{"name":"file:config/pedidos-service.yml","source":{"info.entorno":"desarrollo","info.soporte":"soporte-pedidos@reparto.co"}},{"name":"file:config/application.yml","source":{"management.endpoints.web.exposure.include":"health,info","management.info.env.enabled":true,"info.sistema":"reparto-ms"}}]}
```

Tres fuentes, de la más fuerte a la más débil: el perfil, el servicio y lo común.

**Ejemplo 2 · Arrancar con el perfil**

```salida
$ java -jar pedidos-service/build/libs/pedidos-service-0.0.1-SNAPSHOT.jar --spring.profiles.active=prod
2026-12-09T03:13:54.187-05:00  INFO 24012 --- [pedidos-service] [           main] o.s.c.c.c.ConfigServerConfigDataLoader   : Located environment: name=application, profiles=[default], label=null, version=null, state=null
2026-12-09T03:13:54.214-05:00  INFO 24012 --- [pedidos-service] [           main] o.s.c.c.c.ConfigServerConfigDataLoader   : Located environment: name=pedidos-service, profiles=[prod], label=null, version=null, state=null
2026-12-09T03:13:54.214-05:00  INFO 24012 --- [pedidos-service] [           main] o.s.c.c.c.ConfigServerConfigDataLoader   : Located environment: name=pedidos-service, profiles=[default], label=null, version=null, state=null
2026-12-09T03:14:20.690-05:00  INFO 24012 --- [pedidos-service] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8081 (http) with context path '/'

$ curl -s localhost:8081/actuator/info
{"entorno":"produccion","soporte":"soporte-pedidos@reparto.co","sistema":"reparto-ms"}

$ curl -s -X PUT localhost:8081/pedidos/1/conductor/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1}
```

`entorno` ahora es `produccion`; `soporte` y `sistema` se heredan. Y como `logging.level.co.reparto` quedó en `WARN`, al asignar un pedido ya no sale la línea `Pedido 1 asignado a Carlos Ruiz` en el log.

#### Comprueba que funciona

1. Crea `config/pedidos-service-prod.yml` y ejecuta `curl -s localhost:8888/pedidos-service/prod`. Debes ver: `"profiles":["prod"]` y `"info.entorno":"produccion"`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Perfiles por entorno», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sigue saliendo `desarrollo`, el archivo no se llama exactamente `pedidos-service-prod.yml` o arrancaste sin `--spring.profiles.active=prod`. Vuelve a arrancar pedidos sin el perfil antes de seguir con el tema 6.

### Tema 6: El error más común: el servicio no aparece registrado · Aplicación · 15 min

#### Explicación

**Qué es:** el servicio arranca, responde en su puerto, pero no está en el directorio. Casi siempre es la dirección de Eureka mal escrita: un número cambiado en el puerto de `defaultZone`. El servicio no se cae: solo avisa con un `WARN` cada 30 segundos.

**Para qué sirve:** es traicionero porque el servicio «funciona» si lo llamas directo. El que falla es otro: `pedidos-service`, que pregunta por `conductores-service` y recibe una lista vacía.

**Cómo se hace:** miras el directorio (`/eureka/apps`), buscas `registration failed` en el log del servicio que falta y corriges su `defaultZone`. Después de arrancarlo bien, quien lo llama tarda hasta 30 segundos en enterarse.

#### Ejemplos

```animacion
ms04-no-registrado
```

**Ejemplo 1 · El error**

El `application.yml` de conductores con el puerto de Eureka al revés (8671 en vez de 8761):

`conductores-service/src/main/resources/application.yml`

```yaml
spring:
  application:
    name: conductores-service
  config:
    import: "optional:configserver:http://localhost:8888"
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

eureka:
  client:
    service-url:
      defaultZone: http://localhost:8671/eureka
```

```salida
$ java -jar conductores-service/build/libs/conductores-service-0.0.1-SNAPSHOT.jar
2026-12-09T03:20:17.953-05:00  INFO 19607 --- [conductores-service] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8082 (http) with context path '/'
2026-12-09T03:20:18.188-05:00  INFO 19607 --- [conductores-service] [           main] c.r.c.ConductoresServiceApplication      : Started ConductoresServiceApplication in 31.549 seconds (process running for 33.984)
2026-12-09T03:20:18.353-05:00  WARN 19607 --- [conductores-service] [foReplicator-%d] com.netflix.discovery.DiscoveryClient    : DiscoveryClient_CONDUCTORES-SERVICE/192.0.2.2:conductores-service:8082 - registration failed Cannot execute request on any known server
2026-12-09T03:20:48.384-05:00  WARN 19607 --- [conductores-service] [foReplicator-%d] com.netflix.discovery.DiscoveryClient    : DiscoveryClient_CONDUCTORES-SERVICE/192.0.2.2:conductores-service:8082 - registration failed Cannot execute request on any known server

$ curl -s localhost:8761/eureka/apps | grep -E '<instanceId>|<status>'
      <instanceId>192.0.2.2:pedidos-service:8081</instanceId>
      <status>UP</status>
```

Conductores arrancó, pero en el directorio solo está pedidos. Un minuto después (cuando pedidos refresca su copia), asignar falla:

```salida
$ curl -s -X PUT localhost:8081/pedidos/1/conductor/1
{"timestamp":"2026-12-09T08:22:05.952Z","status":500,"error":"Internal Server Error","path":"/pedidos/1/conductor/1"}

$ java -jar pedidos-service/build/libs/pedidos-service-0.0.1-SNAPSHOT.jar
2026-12-09T03:22:05.879-05:00  WARN 26442 --- [pedidos-service] [nio-8081-exec-4] o.s.c.l.core.RoundRobinLoadBalancer      : No servers available for service: conductores-service
2026-12-09T03:22:05.905-05:00 ERROR 26442 --- [pedidos-service] [nio-8081-exec-4] o.a.c.c.C.[.[.[/].[dispatcherServlet]    : Servlet.service() for servlet [dispatcherServlet] in context with path [] threw exception [Request processing failed: java.lang.IllegalStateException: No instances available for conductores-service] with root cause
java.lang.IllegalStateException: No instances available for conductores-service
```

`No instances available for conductores-service`: el balanceador no tiene a quién mandar la llamada.

**Ejemplo 2 · El arreglo**

`conductores-service/src/main/resources/application.yml`

```yaml
spring:
  application:
    name: conductores-service
  config:
    import: "optional:configserver:http://localhost:8888"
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

eureka:
  client:
    service-url:
      defaultZone: http://localhost:8761/eureka
```

Empaqueta y reinicia conductores:

```salida
$ java -jar conductores-service/build/libs/conductores-service-0.0.1-SNAPSHOT.jar
2026-12-09T03:22:57.664-05:00  INFO 29866 --- [conductores-service] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8082 (http) with context path '/'
2026-12-09T03:22:58.081-05:00  INFO 29866 --- [conductores-service] [foReplicator-%d] com.netflix.discovery.DiscoveryClient    : DiscoveryClient_CONDUCTORES-SERVICE/192.0.2.2:conductores-service:8082 - registration status: 204

$ curl -s localhost:8761/eureka/apps | grep -E '<instanceId>|<status>'
      <instanceId>192.0.2.2:conductores-service:8082</instanceId>
      <status>UP</status>
      <instanceId>192.0.2.2:pedidos-service:8081</instanceId>
      <status>UP</status>

$ curl -s -X PUT localhost:8081/pedidos/1/conductor/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1}
```

En el laboratorio, pedidos tardó unos 30 segundos en volver a ver a conductores después de que se registró.

#### Comprueba que funciona

1. Cambia el puerto de `defaultZone` a `8671` en conductores, empaqueta y arráncalo. Debes ver: `registration failed Cannot execute request on any known server`.
2. Ejecuta `curl -s localhost:8761/eureka/apps | grep -E '<instanceId>|<status>'`. Debes ver: que no hay ninguna línea con `conductores-service`.
3. Corrige a `8761`, empaqueta, reinicia y repite el `curl`. Debes ver: `<instanceId>…:conductores-service:8082</instanceId>` y `<status>UP</status>`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El error más común: el servicio no aparece registrado», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si después del arreglo pedidos sigue respondiendo 500, espera 30 segundos y repite: su copia del directorio se refresca sola. Si en el paso 2 conductores sigue apareciendo, Eureka todavía no venció el registro viejo: tarda cerca de un minuto y medio.

### Tema 7: Elegir a qué copia llamar: salud y pesos · Integración · 40 min

#### Explicación

**Qué es:** en el tema 3, el balanceador repartía por turnos sin mirar nada más. Spring Cloud LoadBalancer trae otras reglas que se activan con una propiedad: `health-check` pregunta a cada copia si está sana y `weighted` reparte según un peso.

**Para qué sirve:** la salud evita llamar a una copia caída. Eureka también la borra, pero solo cuando deja de recibir sus avisos, y eso tarda más de un minuto. Los pesos sirven para el **lanzamiento canario**: la versión nueva recibe una parte pequeña del tráfico mientras confirmas que funciona.

**Cómo se hace:** con `spring.cloud.loadbalancer.configurations`. Aquí usas un proyecto aparte, sin base de datos ni Eureka, para ver solo la decisión. El mismo programa hace dos papeles: copia de conductores (`/quien`) y cliente que llama por nombre (`/llamar/{n}`).

**Por qué funciona:** el reparto ocurre **dentro del cliente**. No hay un servidor en medio, como Nginx o un ALB: se ahorra un salto y un punto único de falla, pero cada cliente necesita la librería y su propia configuración.

#### Ejemplos

```animacion
ms04-salud-pesos
```

**Ejemplo 1 · El proyecto y el reparto por turnos**

Crea la carpeta `balanceo` junto a `reparto-ms` y copia en ella `gradlew` y la carpeta `gradle` de ese proyecto. Luego agrega estos archivos:

`balanceo/settings.gradle.kts`

```kotlin
rootProject.name = "balanceo"
```

`balanceo/build.gradle.kts`

```kotlin
plugins {
	java
	id("org.springframework.boot") version "4.2.0"
}

java { toolchain { languageVersion = JavaLanguageVersion.of(25) } }

repositories { mavenCentral() }

dependencies {
	implementation(platform("org.springframework.boot:spring-boot-dependencies:4.2.0"))
	implementation(platform("org.springframework.cloud:spring-cloud-dependencies:2026.0.0"))
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	implementation("org.springframework.boot:spring-boot-starter-restclient")
	implementation("org.springframework.boot:spring-boot-starter-actuator")
	implementation("org.springframework.cloud:spring-cloud-starter-loadbalancer")
}
```

`balanceo/src/main/java/co/reparto/balanceo/BalanceoApplication.java`

<details>
<summary>Red de seguridad: ver código completo (67 líneas)</summary>

```java
package co.reparto.balanceo;

import java.util.Map;
import java.util.TreeMap;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.loadbalancer.LoadBalanced;
import org.springframework.context.annotation.Bean;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;

@SpringBootApplication
public class BalanceoApplication {

    public static void main(String[] args) {
        SpringApplication.run(BalanceoApplication.class, args);
    }

    @Bean
    @LoadBalanced
    RestClient.Builder clienteBalanceado() {
        return RestClient.builder();
    }

    // Cliente simple, sin balanceo: con él se pregunta por la salud de cada copia
    @Bean
    RestClient clienteDeSalud() {
        return RestClient.create();
    }
}

@RestController
class Reparto {

    private final RestClient conductores;
    private final int puerto;

    Reparto(RestClient.Builder balanceado, @Value("${server.port}") int puerto) {
        this.conductores = balanceado.baseUrl("http://conductores-service").build();
        this.puerto = puerto;
    }

    // Lo que hace una copia de conductores: decir quién es
    @GetMapping("/quien")
    String quien() {
        return "copia-" + puerto;
    }

    // Lo que hace pedidos: llamar n veces por nombre y contar quién respondió
    @GetMapping("/llamar/{n}")
    Map<String, Integer> llamar(@PathVariable int n) {
        Map<String, Integer> cuenta = new TreeMap<>();
        for (int i = 0; i < n; i++) {
            String quien;
            try {
                quien = conductores.get().uri("/quien").retrieve().body(String.class);
            } catch (RuntimeException e) {
                quien = "FALLO";
            }
            cuenta.merge(quien, 1, Integer::sum);
        }
        return cuenta;
    }
}
```

</details>

`balanceo/src/main/resources/application.yml`

```yaml
spring:
  application:
    name: pedidos-service
  cloud:
    discovery:
      client:
        simple:
          instances:
            conductores-service:
              - { uri: "http://localhost:8182", metadata: { weight: 9 } }
              - { uri: "http://localhost:8192", metadata: { weight: 1 } }
    loadbalancer:
      health-check:
        interval: 2s
        path: { default: /actuator/health }
server:
  port: 8181
```

La lista `simple.instances` reemplaza a Eureka: dos copias con direcciones fijas y un peso cada una. Este guion arranca un proceso y espera a que responda:

`balanceo/arrancar.sh`

```bash
#!/bin/bash
# arrancar.sh <puerto> [opciones]: detiene lo que haya en ese puerto, arranca y espera a que esté listo
bash detener.sh "$1"
nohup java -jar build/libs/balanceo.jar --server.port="$1" "${@:2}" > "salida-$1.log" 2>&1 &
echo $! > "pid-$1"
for i in $(seq 60); do curl -sf "localhost:$1/actuator/health" > /dev/null && exit 0; sleep 1; done
echo "no arrancó: mira salida-$1.log"; exit 1
```

**Nombres que aparecen aquí por primera vez:**

- `nohup`: deja un programa corriendo aunque cierres la terminal.

`balanceo/detener.sh`

```bash
#!/bin/bash
# detener.sh <puerto>: detiene el proceso que arrancó arrancar.sh
[ -f "pid-$1" ] || exit 0
kill "$(cat "pid-$1")" 2> /dev/null
for i in $(seq 20); do kill -0 "$(cat "pid-$1")" 2> /dev/null || break; sleep 0.5; done
rm -f "pid-$1"
```

**Nombres que aparecen aquí por primera vez:**

- `kill`: detiene el programa que tenga ese número de proceso.

```bash
cd balanceo
./gradlew -q bootJar
bash arrancar.sh 8182
bash arrancar.sh 8192
bash arrancar.sh 8181
curl -s localhost:8181/llamar/20; echo
```

```salida
{"copia-8182":10,"copia-8192":10}
```

**Ejemplo 2 · Se cae una copia y nadie avisa**

```bash
bash detener.sh 8192
curl -s localhost:8181/llamar/20; echo
```

```salida
{"FALLO":10,"copia-8182":10}
```

La mitad de las llamadas falla: por turnos, la copia caída sigue en la lista. Es lo que pasa en `reparto-ms` hasta que Eureka la retira.

**Ejemplo 3 · Con comprobación de salud**

```bash
bash arrancar.sh 8181 --spring.cloud.loadbalancer.configurations=health-check
curl -s localhost:8181/llamar/1 > /dev/null; sleep 5
echo "con una caída: $(curl -s localhost:8181/llamar/20)"
bash arrancar.sh 8192; sleep 6
curl -s localhost:8181/llamar/20 | grep -q 'copia-8192' && echo "la copia recuperada volvió a recibir llamadas"
```

```salida
con una caída: {"copia-8182":20}
la copia recuperada volvió a recibir llamadas
```

Ningún fallo. Cada 2 segundos (`health-check.interval`) el cliente pregunta a `/actuator/health` y solo llama a las que responden bien. El primer `curl` pone en marcha las comprobaciones, que empiezan con la primera llamada.

**Ejemplo 4 · Canario con pesos**

```bash
bash arrancar.sh 8181 --spring.cloud.loadbalancer.configurations=weighted
curl -s localhost:8181/llamar/100; echo
```

```salida
{"copia-8182":90,"copia-8192":10}
```

Los pesos 9 y 1 dan 90 y 10 llamadas. Para subir el canario cambias los pesos, no el código.

**En `reparto-ms`** la propiedad va en el `application.yml` de pedidos y el peso lo declara cada copia de conductores con `eureka.instance.metadata-map.weight`. En este capítulo se ejecutó el proyecto `balanceo`; esa variante con Eureka queda como práctica tuya.

#### Comprueba que funciona

1. Ejecuta el ejemplo 1. Debes ver 10 llamadas por copia.
2. Repite los ejemplos 2 y 3. Los `FALLO` del segundo desaparecen en el tercero.

3. **Rompe y comprueba · 5 min:** predice qué pasa si borras el bean `clienteDeSalud`, empaquetas y repites el ejemplo 3. Todas las llamadas fallan, aunque haya una copia sana, y `salida-8181.log` dice `No servers available for service: conductores-service`. La regla `health-check` necesita un bean `RestClient` ya construido; el `RestClient.Builder` no le sirve, y Spring no avisa al arrancar.

4. Al terminar: `for p in 8181 8182 8192; do bash detener.sh $p; done`.

**Si no ves eso:** si `arrancar.sh` dice que no arrancó, mira el puerto: `Port 8181 was already in use` significa que quedó un proceso anterior. Si ves `FALLO` en el ejemplo 3, espera 5 segundos y repite: la primera comprobación aún no terminaba.

**Para ir más allá:** [Spring Cloud LoadBalancer](https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/loadbalancer.html)

### Tema 8: Feature flags: activar sin desplegar · Experto · 40 min

#### Explicación

Desplegar y **activar** pueden ser momentos distintos. Una **feature flag** es un interruptor que se lee al ejecutar: publicas el código apagado, lo enciendes para un grupo y lo apagas en segundos si falla, sin volver a desplegar.

**OpenFeature** es el estándar para consultarlas y **flagd** un servidor sencillo que lee las reglas de un archivo. Cada flag temporal deja código con dos caminos: bórrala cuando la función quede definitiva.

#### Ejemplos

```animacion
msx-flags
```

**Preparación**

```bash
mkdir -p ~/ms-extra/flags && cd ~/ms-extra/flags
```

`flags.json`

```json
{
  "$schema": "https://flagd.dev/schema/v0/flags.json",
  "flags": {
    "pago-nuevo": {
      "state": "ENABLED",
      "variants": { "si": true, "no": false },
      "defaultVariant": "no",
      "targeting": {
        "if": [ { "==": [ { "var": "ciudad" }, "Bogota" ] }, "si", "no" ]
      }
    }
  }
}
```

```bash
docker run -d --name flagd -p 8016:8016 -v $PWD:/etc/flagd ghcr.io/open-feature/flagd:latest start --uri file:/etc/flagd/flags.json
sleep 6
preguntar(){ curl -s -X POST localhost:8016/ofrep/v1/evaluate/flags/pago-nuevo -H 'Content-Type: application/json' -d "{\"context\":{\"ciudad\":\"$1\"}}"; echo; }
preguntar Bogota
preguntar Cali
sed 's/"ENABLED"/"DISABLED"/' flags.json > tmp && cat tmp > flags.json
sleep 3
preguntar Bogota
```

```salida
{"value":true,"key":"pago-nuevo","reason":"TARGETING_MATCH","variant":"si","metadata":{}}
{"value":false,"key":"pago-nuevo","reason":"TARGETING_MATCH","variant":"no","metadata":{}}
{"key":"pago-nuevo","reason":"DISABLED","metadata":{}}
```

En Spring se consulta con el SDK de OpenFeature (`client.getBooleanValue("pago-nuevo", false, contexto)`); el segundo argumento es el valor si el servidor no responde. Al terminar: `docker rm -f flagd`.

#### Comprueba que funciona

1. Bogotá recibe `true`, Cali `false`, y al deshabilitar ya no hay valor.
2. **Rompe y comprueba · 3 min:** pregunta con `Bogotá` (con tilde): responde `false`. La comparación es exacta, así que normaliza los datos del contexto.

**Si no ves eso:** si no cambia al editar, confirma que montaste la carpeta, no un solo archivo.

## Autoevaluación del capítulo

```practica
id: ms4-discovery
pregunta: ¿Para qué sirve el Service Discovery?
opciones:
- Para documentar la API
- [x] Para que un servicio encuentre las instancias de otro sin direcciones fijas escritas a mano
- Para cifrar mensajes
- Para guardar logs
pista: Las instancias cambian de IP y escalan; no se pueden fijar a mano.
paso: En la nube las instancias aparecen y desaparecen con IP variable.
paso: El discovery las registra y resuelve por nombre, sin hardcodear direcciones.
```

```practica
id: ms4-config
pregunta: La configuración centralizada permite...
opciones:
- Compilar más rápido
- [x] Cambiar la configuración de los servicios en un solo lugar, sin re-desplegar cada uno
- Eliminar la base de datos
- Evitar el API Gateway
pista: Un solo origen de configuración para todos.
paso: Configurar cada servicio por separado es frágil y disperso.
paso: Un servidor de config central la gestiona y la propaga.
```

```practica
id: ms04-salud-pesos
pregunta: Tienes dos copias y quieres que la versión nueva reciba solo una décima parte de las llamadas. ¿Qué configuras?
opciones:
- La regla health-check
- [x] La regla weighted, con pesos 9 y 1
- Un tiempo de espera más corto
- Una tercera copia
pista: ¿Qué regla reparte en proporciones distintas?
paso: health-check decide si una copia puede recibir llamadas, no cuántas.
paso: weighted reparte según el peso de cada copia: 9 y 1 dan 90 y 10 de cada 100.
```
