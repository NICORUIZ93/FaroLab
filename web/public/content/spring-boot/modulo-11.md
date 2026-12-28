# Módulo 11: Mensajería con RabbitMQ

**Objetivo:** mandar los pedidos nuevos a otra parte del sistema por medio de RabbitMQ: declarar colas, exchanges y bindings, enviar con `RabbitTemplate`, recibir con `@RabbitListener`, mandar los mensajes en JSON, apartar los que no se pueden procesar en una cola de mensajes muertos y evitar el mensaje que se reintenta sin fin.

**Punto de partida:** si vienes del capítulo 10, sigue con tu proyecto. Si empiezas aquí, descarga [`reparto-api-cap10.zip`](/starters/reparto-api-cap10.zip) (el proyecto tal como queda al final del capítulo 10, compilado y comprobado), descomprímelo con `unzip reparto-api-cap10.zip -d ~` y entra con `cd ~/reparto-api`. El `.zip` trae también la carpeta `servicio-zonas` del capítulo 9, al lado de `reparto-api`. Necesitas JDK 25 (capítulo 0, tema 1) y Docker abierto (capítulo 3).

**Para practicar:** el proyecto `reparto-api` del capítulo 10. RabbitMQ corre en Docker: lo agregas a `compose.yaml` y Spring Boot lo arranca con la aplicación. Los comandos `docker compose exec rabbitmq rabbitmqctl …` se ejecutan desde la carpeta `reparto-api`, con la aplicación encendida (`./gradlew bootRun --args='--spring.profiles.active=dev'`).

**Vienes de:** [Módulo 10: Concurrencia](/curso/spring-boot/10).

**Sigues con:** [Módulo 12: Eventos con Apache Kafka](/curso/spring-boot/12).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 5 min

#### Explicación

El evento `PedidoCreado` del capítulo 8 vive dentro de `reparto-api`: si el sistema de despacho fuera otra aplicación, no se enteraría. Además, si el despacho está apagado cuando se crea un pedido, el aviso se pierde. Un **broker de mensajes** como RabbitMQ resuelve las dos cosas: recibe el mensaje, lo guarda en una cola y se lo entrega al despacho cuando pueda leerlo. Para practicar, el despacho vive en el mismo proyecto, en el paquete `despacho`.

```mermaid
flowchart LR
    svc["PedidoService"] -->|"PedidoCreado"| pub["PedidoPublisher<br/>RabbitTemplate (nuevo)"]
    pub -->|"pedido.creado"| ex["exchange reparto<br/>(nuevo)"]
    ex --> cola[("cola pedidos.creados<br/>(nueva)")]
    cola --> desp["DespachoListener<br/>@RabbitListener (nuevo)"]
    cola -.->|"rechazados"| dlq[("pedidos.creados.dlq<br/>(nueva)")]
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class pub,ex,cola,desp,dlq nuevo
```

#### Ejemplos

```animacion
sb11-donde-estamos
```

**Ejemplo 1 · El punto de partida**

Con el código del capítulo 10, crea un pedido:

```salida
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":39,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-09T00:28:32","conductor":null}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:28:32.454-05:00  INFO [2136cac3] 26056 --- [reparto-api] [omcat-handler-0] co.reparto.api.pedido.PedidoService      : Pedido creado
2026-12-09T00:28:32.471-05:00  INFO [2136cac3] 26056 --- [reparto-api] [omcat-handler-0] c.r.a.notificacion.NotificacionListener  : Pedido 39 recibido; el SMS sale aparte
2026-12-09T00:28:34.475-05:00  INFO [2136cac3] 26056 --- [reparto-api] [         task-1] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 39
```

El pedido se guarda y el SMS sale en otro hilo, pero todo pasa dentro del mismo programa. Si `reparto-api` se apaga en ese momento, el aviso se pierde.

#### Comprueba que funciona

1. Mira la terminal de `bootRun`. Debes ver: `Pedido … recibido; el SMS sale aparte` y luego `SMS desde 00000 para Ana Gómez`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `bootRun` no arranca y nombra un contenedor de Docker, Docker está apagado: arráncalo y repite. Si falta el `SMS desde`, revisa que `AvisoService` del capítulo 10 tenga `@Async` y `@Service`.

### Tema 2: Colas, exchanges y bindings · Fundamentos · 20 min

#### Explicación

**Qué es:** en una oficina de correos, las cartas llegan a una ventanilla que las reparte en casilleros según la dirección. En RabbitMQ, la ventanilla es el **exchange**, el casillero es la **cola** (queue) y la regla «las cartas con este rótulo van a este casillero» es el **binding**. El rótulo de cada mensaje se llama **routing key**.

**Para qué sirve:** quien publica no necesita saber quién lee. `reparto-api` manda los pedidos al exchange `reparto` con la clave `pedido.creado`; si mañana otro sistema también los quiere, se le crea otra cola con su binding, sin tocar el código que publica.

**Cómo se hace:** agregas `spring-boot-starter-rabbitmq` y el servicio `rabbitmq` en `compose.yaml`, y declaras como `@Bean` un `TopicExchange`, una `Queue` y un `Binding`. Spring los crea en RabbitMQ la primera vez que se conecta.

#### Ejemplos

```animacion
sb11-colas
```

**Ejemplo 1 · Declarar el exchange, la cola y el binding**

Cambian `build.gradle.kts` y `compose.yaml`; `RabbitConfig.java` es nuevo.

`build.gradle.kts`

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
	implementation("org.springframework.boot:spring-boot-starter-cache")
	implementation("org.springframework.boot:spring-boot-starter-data-redis")
	// Habilita RabbitTemplate, @RabbitListener y declaración automática de colas/exchanges
	implementation("org.springframework.boot:spring-boot-starter-rabbitmq")
	implementation("org.springframework.boot:spring-boot-starter-restclient")
	implementation("org.springframework.boot:spring-boot-starter-data-jpa")
	implementation("org.springframework.boot:spring-boot-starter-flyway")
	implementation("org.springframework.boot:spring-boot-starter-jdbc")
	implementation("org.springframework.boot:spring-boot-starter-security")
	implementation("org.springframework.boot:spring-boot-starter-security-oauth2-resource-server")
	implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	implementation("org.flywaydb:flyway-database-postgresql")
	// Con dev activo, Spring Boot arranca automáticamente los contenedores definidos en compose.yaml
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
      - '5432'
  redis:
    image: 'redis:8-alpine'
    ports:
      - '6379'
  rabbitmq:
    # Incluye el plugin de consola web HTTP además del broker AMQP
    image: 'rabbitmq:4-management-alpine'
    environment:
      - 'RABBITMQ_DEFAULT_USER=reparto'
      - 'RABBITMQ_DEFAULT_PASS=secret'
    ports:
      - '5672'   # Puerto binario AMQP usado por Spring Boot para publicar/consumir
      - '15672'  # Consola web de RabbitMQ Management
```

`src/main/java/co/reparto/api/mensajeria/RabbitConfig.java`

```java
package co.reparto.api.mensajeria;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Topología inicial en RabbitMQ: un exchange tipo Topic, una cola durable y su binding.
 * Spring AMQP los declara automáticamente al abrir la primera conexión contra el broker.
 */
@Configuration
public class RabbitConfig {

    public static final String EXCHANGE = "reparto";
    public static final String COLA_PEDIDOS = "pedidos.creados";
    public static final String CLAVE_CREADO = "pedido.creado";

    // Recibe mensajes con una routing key y los enruta hacia las colas enlazadas
    @Bean
    TopicExchange reparto() {
        return new TopicExchange(EXCHANGE);
    }

    // Cola física donde permanecen guardados los avisos hasta que un consumidor los confirme
    @Bean
    Queue pedidosCreados() {
        return new Queue(COLA_PEDIDOS);
    }

    // Regla de enrutamiento: lo que llegue a "reparto" con "pedido.creado" entra a esta cola
    @Bean
    Binding pedidosCreadosBinding(Queue pedidosCreados, TopicExchange reparto) {
        return BindingBuilder.bind(pedidosCreados).to(reparto).with(CLAVE_CREADO);
    }
}
```

```salida
$ docker compose exec rabbitmq rabbitmqctl list_queues name messages
Timeout: 60.0 seconds ...
Listing queues for vhost / ...
$ curl -s -u operador:operador123 localhost:8080/actuator/health | grep -o '"rabbit":{[^}]*}[^}]*}'
"rabbit":{"details":{"version":"4.4.1"},"status":"UP"}
$ docker compose exec rabbitmq rabbitmqctl list_queues name messages
Timeout: 60.0 seconds ...
Listing queues for vhost / ...
name	messages
pedidos.creados	0
$ docker compose exec rabbitmq rabbitmqctl list_bindings source_name destination_name routing_key
Listing bindings for vhost /...
source_name	destination_name	routing_key
	pedidos.creados	pedidos.creados
reparto	pedidos.creados	pedido.creado
```

Al arrancar, la lista de colas está vacía: nadie se ha conectado todavía. Al pedir `/actuator/health`, Actuator revisa RabbitMQ (`"rabbit":{"status":"UP"…}`); esa primera conexión hace que Spring declare todo. Después aparecen la cola `pedidos.creados` con 0 mensajes y el binding desde `reparto` con la clave `pedido.creado`.

#### Comprueba que funciona

1. Guarda `build.gradle.kts`, `compose.yaml` y `RabbitConfig.java`, y arranca. Debes ver: en el log, el contenedor de `rabbitmq` con `Started`.
2. Ejecuta `docker compose exec rabbitmq rabbitmqctl list_queues name messages`, luego pide `/actuator/health` con `-u`, y vuelve a listar. Debes ver: `"rabbit":{…"status":"UP"}` y después la línea `pedidos.creados	0`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Colas, exchanges y bindings», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si la cola no aparece, todavía nadie se conectó a RabbitMQ: pide `/actuator/health` con usuario. Si `docker compose exec` dice que el servicio no corre, `reparto-api` está apagada.

### Tema 3: RabbitTemplate · Fundamentos · 15 min

#### Explicación

**Qué es:** `RabbitTemplate` es el buzón donde dejas las cartas: le das el exchange, la routing key y el mensaje, y él lo entrega a RabbitMQ. Su método más usado es `convertAndSend(...)`, que convierte tu objeto en bytes antes de enviarlo.

**Para qué sirve:** cada pedido creado debe llegar a la cola del despacho. Con `RabbitTemplate`, `reparto-api` lo publica y sigue con lo suyo; el mensaje queda guardado en RabbitMQ aunque nadie lo esté leyendo todavía.

**Cómo se hace:** creas `PedidoPublisher`, un listener de `PedidoCreado` (después del commit, como en el capítulo 8) que llama a `rabbit.convertAndSend(EXCHANGE, CLAVE_CREADO, mensaje)`. Luego cuentas los mensajes de la cola con `rabbitmqctl`.

#### Ejemplos

```animacion
sb11-rabbit-template
```

**Ejemplo 1 · Dos pedidos, dos mensajes en la cola**

Un archivo nuevo. Por ahora el mensaje es un texto.

`src/main/java/co/reparto/api/mensajeria/PedidoPublisher.java`

```java
package co.reparto.api.mensajeria;

import co.reparto.api.pedido.PedidoCreado;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Escucha eventos internos de dominio y los publica al broker solo si la transacción SQL hizo commit.
 */
@Component
public class PedidoPublisher {

    private static final Logger log = LoggerFactory.getLogger(PedidoPublisher.class);

    // Cliente de Spring AMQP ya configurado hacia el exchange y serializer activo
    private final RabbitTemplate rabbit;

    public PedidoPublisher(RabbitTemplate rabbit) {
        this.rabbit = rabbit;
    }

    // AFTER_COMMIT por defecto: evita mandar mensajes a RabbitMQ si la BD luego hace rollback
    @TransactionalEventListener
    public void publicar(PedidoCreado evento) {
        String mensaje = "Pedido " + evento.pedidoId() + " de " + evento.cliente();
        rabbit.convertAndSend(RabbitConfig.EXCHANGE, RabbitConfig.CLAVE_CREADO, mensaje);
        log.info("Enviado a RabbitMQ: {}", mensaje);
    }
}
```

```salida
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":40,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-09T00:29:31","conductor":null}
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000}'
{"id":41,"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000,"estado":"CREADO","creadoEn":"2026-12-09T00:29:32","conductor":null}
$ docker compose exec rabbitmq rabbitmqctl list_queues name messages
Timeout: 60.0 seconds ...
Listing queues for vhost / ...
name	messages
pedidos.creados	2
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:29:32.038-05:00  INFO [9cacd632] 28612 --- [reparto-api] [omcat-handler-0] c.r.api.mensajeria.PedidoPublisher       : Enviado a RabbitMQ: Pedido 40 de Ana Gómez
2026-12-09T00:29:32.188-05:00  INFO [0d0d1787] 28612 --- [reparto-api] [omcat-handler-1] c.r.api.mensajeria.PedidoPublisher       : Enviado a RabbitMQ: Pedido 41 de Luis Peña
```

La cola tiene 2 mensajes: RabbitMQ los guarda hasta que alguien los lea. Si reinicias `reparto-api`, siguen ahí.

#### Comprueba que funciona

1. Guarda `PedidoPublisher.java`, reinicia y crea dos pedidos. Debes ver: dos líneas `Enviado a RabbitMQ: Pedido … de …` en el log.
2. **Rompe y comprueba · 2 min:** en `PedidoPublisher.java`, cambia temporalmente `RabbitConfig.CLAVE_CREADO` por `"pedido.otro"`, reinicia y crea un pedido; el log imprimirá `Enviado a RabbitMQ`, pero el número de `pedidos.creados` en `rabbitmqctl list_queues name messages` no sube, porque el binding solo enruta `pedido.creado` y RabbitMQ descarta el mensaje sin avisar. Restaura `RabbitConfig.CLAVE_CREADO` y reinicia.

**Si no ves eso:** si la cola queda en 0 y no hay log, `PedidoPublisher` no tiene `@Component` o su método no tiene `@TransactionalEventListener`. Si el log aparece pero la cola sigue en 0, revisa que la clave sea `pedido.creado`, la del binding.

### Tema 4: @RabbitListener · Fundamentos · 15 min

#### Explicación

**Qué es:** **`@RabbitListener`** convierte un método en el lector de una cola: Spring se queda conectado a RabbitMQ y, cada vez que llega un mensaje, llama al método con él. Cuando el método termina sin error, Spring confirma (ack) y RabbitMQ borra el mensaje.

**Para qué sirve:** el despacho de Reparto necesita enterarse de cada pedido para buscarle conductor. Con el listener, los mensajes que estaban esperando se procesan apenas arranca, y los nuevos, en cuanto llegan.

**Cómo se hace:** creas `DespachoListener` en el paquete `despacho`, con un método `@RabbitListener(queues = RabbitConfig.COLA_PEDIDOS)` que recibe el `String` y lo escribe en el log.

#### Ejemplos

```animacion
sb11-rabbit-listener
```

**Ejemplo 1 · Leer los mensajes guardados y los nuevos**

Un archivo nuevo.

`src/main/java/co/reparto/api/despacho/DespachoListener.java`

```java
package co.reparto.api.despacho;

import co.reparto.api.mensajeria.RabbitConfig;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

/**
 * Consumidor del módulo de despacho que reacciona a mensajes entrantes de la cola.
 */
@Component
public class DespachoListener {

    private static final Logger log = LoggerFactory.getLogger(DespachoListener.class);

    // Mantiene un hilo listener suscrito; si termina sin excepción envía ACK al broker
    @RabbitListener(queues = RabbitConfig.COLA_PEDIDOS)
    public void recibir(String mensaje) {
        log.info("Despacho recibió: {}", mensaje);
    }
}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:29:57.045-05:00  INFO [sin-solicitud] 29981 --- [reparto-api] [rabbit-simple-0] c.reparto.api.despacho.DespachoListener  : Despacho recibió: Pedido 40 de Ana Gómez
2026-12-09T00:29:57.050-05:00  INFO [sin-solicitud] 29981 --- [reparto-api] [rabbit-simple-0] c.reparto.api.despacho.DespachoListener  : Despacho recibió: Pedido 41 de Luis Peña
2026-12-09T00:30:02.080-05:00  INFO [sin-solicitud] 29981 --- [reparto-api] [rabbit-simple-0] c.reparto.api.despacho.DespachoListener  : Despacho recibió: Pedido 42 de Ana Gómez
```

```salida
$ docker compose exec rabbitmq rabbitmqctl list_queues name messages
Timeout: 60.0 seconds ...
Listing queues for vhost / ...
name	messages
pedidos.creados	0
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":42,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-09T00:30:02","conductor":null}
$ docker compose exec rabbitmq rabbitmqctl list_queues name messages
Timeout: 60.0 seconds ...
Listing queues for vhost / ...
name	messages
pedidos.creados	0
```

Al arrancar, el despacho leyó los 2 mensajes del tema 3 que esperaban en la cola, y luego el del pedido nuevo. La cola queda en 0. El hilo del listener (`ntContainer#0-1`) es de Spring AMQP, no de Tomcat.

#### Comprueba que funciona

1. Guarda `DespachoListener.java` y reinicia. Debes ver: `Despacho recibió:` con los dos mensajes que esperaban del tema 3.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «@RabbitListener», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si no llega nada, el nombre de la cola en `@RabbitListener(queues = …)` no coincide con `pedidos.creados`: usa la constante `RabbitConfig.COLA_PEDIDOS`.

### Tema 5: Mensajes JSON · Aplicación · 15 min

#### Explicación

**Qué es:** un texto como «Pedido 5 de Ana Gómez» lo entiende una persona, pero el despacho tendría que recortarlo para sacar el número. Un **convertidor de mensajes** (`MessageConverter`) transforma objetos en bytes y de vuelta; el de JSON, `JacksonJsonMessageConverter`, manda el record `PedidoCreado` como JSON y lo reconstruye al otro lado.

**Para qué sirve:** el despacho necesita el id, el cliente y la dirección, cada uno en su campo. Con JSON, cualquier sistema (en Java o en otro lenguaje) puede leer el mensaje.

**Cómo se hace:** primero intentas mandar el record sin convertidor (falla), luego declaras un `@Bean` `JacksonJsonMessageConverter` en `RabbitConfig`: Spring Boot lo usa en `RabbitTemplate` y en los listeners. El listener recibe `PedidoCreado` directamente.

#### Ejemplos

```animacion
sb11-json
```

**Ejemplo 1 · Mandar el record sin convertidor**

Solo cambia `PedidoPublisher.java`: manda el evento tal cual.

`src/main/java/co/reparto/api/mensajeria/PedidoPublisher.java` <!-- v2 -->

```java
package co.reparto.api.mensajeria;

import co.reparto.api.pedido.PedidoCreado;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class PedidoPublisher {

    private static final Logger log = LoggerFactory.getLogger(PedidoPublisher.class);

    private final RabbitTemplate rabbit;

    public PedidoPublisher(RabbitTemplate rabbit) {
        this.rabbit = rabbit;
    }

    // Enviamos el record completo sin convertidor JSON aún para comprobar qué falla con SimpleMessageConverter
    @TransactionalEventListener
    public void publicar(PedidoCreado evento) {
        rabbit.convertAndSend(RabbitConfig.EXCHANGE, RabbitConfig.CLAVE_CREADO, evento);
        log.info("Enviado a RabbitMQ: {}", evento);
    }
}
```

```salida
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":43,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-09T00:30:29","conductor":null}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
java.lang.IllegalArgumentException: SimpleMessageConverter only supports String, byte[] and Serializable payloads, received: co.reparto.api.pedido.PedidoCreado
	at org.springframework.amqp.support.converter.SimpleMessageConverter.createMessage(SimpleMessageConverter.java:129) ~[spring-amqp-4.2.0.jar:4.2.0]
```

El convertidor por defecto, `SimpleMessageConverter`, solo sabe enviar `String`, `byte[]` o clases `Serializable`, y `PedidoCreado` no es ninguna.

**Ejemplo 2 · Con JacksonJsonMessageConverter**

Cambian `RabbitConfig.java` (el `@Bean` del convertidor) y `DespachoListener.java`, que ahora recibe el record `PedidoCreado` del capítulo 8, con su `direccion`.

`src/main/java/co/reparto/api/mensajeria/RabbitConfig.java` <!-- v2 -->

```java
package co.reparto.api.mensajeria;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitConfig {

    public static final String EXCHANGE = "reparto";
    public static final String COLA_PEDIDOS = "pedidos.creados";
    public static final String CLAVE_CREADO = "pedido.creado";

    // Reemplaza SimpleMessageConverter por JSON interoperable para poder enviar records Java
    @Bean
    MessageConverter jsonConverter() {
        return new JacksonJsonMessageConverter();
    }

    @Bean
    TopicExchange reparto() {
        return new TopicExchange(EXCHANGE);
    }

    @Bean
    Queue pedidosCreados() {
        return new Queue(COLA_PEDIDOS);
    }

    @Bean
    Binding pedidosCreadosBinding(Queue pedidosCreados, TopicExchange reparto) {
        return BindingBuilder.bind(pedidosCreados).to(reparto).with(CLAVE_CREADO);
    }
}
```

`src/main/java/co/reparto/api/despacho/DespachoListener.java` <!-- v2 -->

```java
package co.reparto.api.despacho;

import co.reparto.api.mensajeria.RabbitConfig;
import co.reparto.api.pedido.PedidoCreado;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Component
public class DespachoListener {

    private static final Logger log = LoggerFactory.getLogger(DespachoListener.class);

    // Spring deserializa automáticamente el JSON entrante de vuelta al record PedidoCreado
    @RabbitListener(queues = RabbitConfig.COLA_PEDIDOS)
    public void recibir(PedidoCreado evento) {
        log.info("Despacho recibió el pedido {} para {} en {}",
                evento.pedidoId(), evento.cliente(), evento.direccion());
    }
}
```

```salida
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":44,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-09T00:30:54","conductor":null}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:30:54.342-05:00  INFO [24ec9f6b] 32690 --- [reparto-api] [omcat-handler-0] c.r.api.mensajeria.PedidoPublisher       : Enviado a RabbitMQ: PedidoCreado[pedidoId=44, cliente=Ana Gómez, direccion=Calle 80 # 15-20]
2026-12-09T00:30:54.357-05:00  INFO [sin-solicitud] 32690 --- [reparto-api] [rabbit-simple-0] c.reparto.api.despacho.DespachoListener  : Despacho recibió el pedido 44 para Ana Gómez en Calle 80 # 15-20
```

El despacho recibe un objeto con sus tres campos. Por dentro, el mensaje viaja como JSON con el encabezado `__TypeId__`, que le dice al otro lado en qué clase convertirlo.

#### Comprueba que funciona

1. Agrega el `@Bean` `JacksonJsonMessageConverter` y el `DespachoListener.java` del ejemplo 2, reinicia y crea un pedido. Debes ver: `Despacho recibió el pedido … para Ana Gómez en Calle 80 # 15-20`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Mensajes JSON», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el listener falla al convertir el mensaje, quedaron mensajes de texto de los temas anteriores en la cola: vacíala con `rabbitmqctl purge_queue pedidos.creados` y repite.

### Tema 6: Cola de mensajes muertos (DLQ) · Aplicación · 20 min

#### Explicación

**Qué es:** las cartas con dirección imposible no se botan: van a un casillero de «devueltas» para que alguien las revise. Una **cola de mensajes muertos** (dead letter queue, DLQ) es ese casillero: cuando un mensaje se rechaza, RabbitMQ lo manda al **dead letter exchange** configurado en la cola, y de ahí a la DLQ.

**Para qué sirve:** Reparto no despacha a Soacha. Ese pedido no se puede procesar, pero tampoco se debe perder: queda en `pedidos.creados.dlq` para que una persona lo atienda, y la cola principal sigue fluyendo.

**Cómo se hace:** declaras la cola con `QueueBuilder.durable(...).deadLetterExchange(...)`, el exchange `reparto.dlx` y la cola `pedidos.creados.dlq` con su binding. En el listener, lanzas `AmqpRejectAndDontRequeueException` para rechazar sin devolver a la cola.

#### Ejemplos

```animacion
sb11-dlq
```

**Ejemplo 1 · Cambiar una cola que ya existe**

Cambian `RabbitConfig.java` (la cola con su dead letter exchange, y tres beans nuevos) y `DespachoListener.java` (la regla de Soacha).

`src/main/java/co/reparto/api/mensajeria/RabbitConfig.java` <!-- v3 -->

<details>
<summary>Red de seguridad: ver código completo (63 líneas)</summary>

```java
package co.reparto.api.mensajeria;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitConfig {

    public static final String EXCHANGE = "reparto";
    public static final String COLA_PEDIDOS = "pedidos.creados";
    public static final String CLAVE_CREADO = "pedido.creado";
    public static final String EXCHANGE_MUERTOS = "reparto.dlx";
    public static final String COLA_MUERTOS = "pedidos.creados.dlq";

    @Bean
    MessageConverter jsonConverter() {
        return new JacksonJsonMessageConverter();
    }

    @Bean
    TopicExchange reparto() {
        return new TopicExchange(EXCHANGE);
    }

    // Cola principal durable enlazada al exchange de mensajes muertos (DLX)
    @Bean
    Queue pedidosCreados() {
        return QueueBuilder.durable(COLA_PEDIDOS)
                .deadLetterExchange(EXCHANGE_MUERTOS)      // A dónde van los mensajes rechazados sin requeue
                .deadLetterRoutingKey(COLA_MUERTOS)        // Clave fija para caer en la DLQ
                .build();
    }

    @Bean
    Binding pedidosCreadosBinding(Queue pedidosCreados, TopicExchange reparto) {
        return BindingBuilder.bind(pedidosCreados).to(reparto).with(CLAVE_CREADO);
    }

    // Exchange directo exclusivo para mensajes fallidos
    @Bean
    DirectExchange repartoDlx() {
        return new DirectExchange(EXCHANGE_MUERTOS);
    }

    // Cola apartada para auditoría humana o reprocesamiento posterior
    @Bean
    Queue pedidosMuertos() {
        return new Queue(COLA_MUERTOS);
    }

    @Bean
    Binding pedidosMuertosBinding(Queue pedidosMuertos, DirectExchange repartoDlx) {
        return BindingBuilder.bind(pedidosMuertos).to(repartoDlx).with(COLA_MUERTOS);
    }
}
```

</details>

`src/main/java/co/reparto/api/despacho/DespachoListener.java` <!-- v3 -->

```java
package co.reparto.api.despacho;

import co.reparto.api.mensajeria.RabbitConfig;
import co.reparto.api.pedido.PedidoCreado;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpRejectAndDontRequeueException;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Component
public class DespachoListener {

    private static final Logger log = LoggerFactory.getLogger(DespachoListener.class);

    @RabbitListener(queues = RabbitConfig.COLA_PEDIDOS)
    public void recibir(PedidoCreado evento) {
        // AmqpRejectAndDontRequeueException evita devolver el mensaje a la cola principal y lo envía directo a la DLQ
        if (evento.direccion().contains("Soacha")) {
            throw new AmqpRejectAndDontRequeueException("Fuera de cobertura: " + evento.direccion());
        }
        log.info("Despacho recibió el pedido {} para {} en {}",
                evento.pedidoId(), evento.cliente(), evento.direccion());
    }
}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:31:16.978-05:00 ERROR [sin-solicitud] 1638 --- [reparto-api] [127.0.0.1:33097] o.s.a.r.c.CachingConnectionFactory       : Shutdown Signal: channel error; protocol method: #method<channel.close>(reply-code=406, reply-text=PRECONDITION_FAILED - inequivalent arg 'x-dead-letter-exchange' for queue 'pedidos.creados' in vhost '/': received the value 'reparto.dlx' of type 'longstr' but current is none, class-id=50, method-id=10)
2026-12-09T00:31:17.991-05:00 ERROR [sin-solicitud] 1638 --- [reparto-api] [127.0.0.1:33097] o.s.a.r.c.CachingConnectionFactory       : Shutdown Signal: channel error; protocol method: #method<channel.close>(reply-code=406, reply-text=PRECONDITION_FAILED - inequivalent arg 'x-dead-letter-exchange' for queue 'pedidos.creados' in vhost '/': received the value 'reparto.dlx' of type 'longstr' but current is none, class-id=50, method-id=10)
2026-12-09T00:31:19.998-05:00 ERROR [sin-solicitud] 1638 --- [reparto-api] [127.0.0.1:33097] o.s.a.r.c.CachingConnectionFactory       : Shutdown Signal: channel error; protocol method: #method<channel.close>(reply-code=406, reply-text=PRECONDITION_FAILED - inequivalent arg 'x-dead-letter-exchange' for queue 'pedidos.creados' in vhost '/': received the value 'reparto.dlx' of type 'longstr' but current is none, class-id=50, method-id=10)
2026-12-09T00:31:24.005-05:00 ERROR [sin-solicitud] 1638 --- [reparto-api] [127.0.0.1:33097] o.s.a.r.c.CachingConnectionFactory       : Shutdown Signal: channel error; protocol method: #method<channel.close>(reply-code=406, reply-text=PRECONDITION_FAILED - inequivalent arg 'x-dead-letter-exchange' for queue 'pedidos.creados' in vhost '/': received the value 'reparto.dlx' of type 'longstr' but current is none, class-id=50, method-id=10)
2026-12-09T00:31:29.013-05:00 ERROR [sin-solicitud] 1638 --- [reparto-api] [127.0.0.1:33097] o.s.a.r.c.CachingConnectionFactory       : Shutdown Signal: channel error; protocol method: #method<channel.close>(reply-code=406, reply-text=PRECONDITION_FAILED - inequivalent arg 'x-dead-letter-exchange' for queue 'pedidos.creados' in vhost '/': received the value 'reparto.dlx' of type 'longstr' but current is none, class-id=50, method-id=10)
2026-12-09T00:31:34.021-05:00 ERROR [sin-solicitud] 1638 --- [reparto-api] [127.0.0.1:33097] o.s.a.r.c.CachingConnectionFactory       : Shutdown Signal: channel error; protocol method: #method<channel.close>(reply-code=406, reply-text=PRECONDITION_FAILED - inequivalent arg 'x-dead-letter-exchange' for queue 'pedidos.creados' in vhost '/': received the value 'reparto.dlx' of type 'longstr' but current is none, class-id=50, method-id=10)
```

La cola `pedidos.creados` ya existe en RabbitMQ sin dead letter exchange, y una cola no se puede redeclarar con otros argumentos: `PRECONDITION_FAILED`. Hay que borrarla (en desarrollo) para que Spring la cree de nuevo:

```salida
$ docker compose exec rabbitmq rabbitmqctl delete_queue pedidos.creados
Deleting queue 'pedidos.creados' on vhost '/' ...
Queue was successfully deleted with 0 ready messages
```

**Ejemplo 2 · El pedido de Soacha termina en la DLQ**

Sin cambiar código, reinicia y crea un pedido normal y uno en Soacha:

```salida
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":45,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-09T00:32:13","conductor":null}
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Sofía Pardo","direccion":"Calle 13 # 7-20, Soacha","valor":21000}'
{"id":46,"cliente":"Sofía Pardo","direccion":"Calle 13 # 7-20, Soacha","valor":21000,"estado":"CREADO","creadoEn":"2026-12-09T00:32:13","conductor":null}
$ docker compose exec rabbitmq rabbitmqctl list_queues name messages
Timeout: 60.0 seconds ...
Listing queues for vhost / ...
name	messages
pedidos.creados	0
pedidos.creados.dlq	1
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:32:13.775-05:00  INFO [sin-solicitud] 3201 --- [reparto-api] [rabbit-simple-0] c.reparto.api.despacho.DespachoListener  : Despacho recibió el pedido 45 para Ana Gómez en Calle 80 # 15-20
Caused by: org.springframework.amqp.AmqpRejectAndDontRequeueException: Fuera de cobertura: Calle 13 # 7-20, Soacha
```

Ana Gómez se despachó; el pedido de Sofía Pardo se rechazó y quedó en `pedidos.creados.dlq` (1 mensaje), listo para revisar.

#### Comprueba que funciona

1. Guarda `RabbitConfig.java` y `DespachoListener.java` del ejemplo 1 y arranca. Debes ver: `PRECONDITION_FAILED` y `inequivalent arg 'x-dead-letter-exchange'` en el log.
2. Detén la aplicación, ejecuta `rabbitmqctl delete_queue pedidos.creados` (antes enciende los contenedores con `docker compose up -d`) y arranca otra vez. Debes ver: ningún `PRECONDITION_FAILED`.
3. Crea el pedido de Ana Gómez y el de Soacha, y lista las colas. Debes ver: `Despacho recibió el pedido … para Ana Gómez`, `Fuera de cobertura: Calle 13 # 7-20, Soacha` y `pedidos.creados.dlq	1`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Cola de mensajes muertos (DLQ)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `delete_queue` dice que el servicio no corre, enciende los contenedores con `docker compose up -d`, todos y no solo RabbitMQ, y espera unos 15 segundos. Si el pedido de Soacha no llega a la DLQ, revisa que la excepción sea `AmqpRejectAndDontRequeueException`.

### Tema 7: El error más común: el mensaje que se reintenta sin fin · Aplicación · 15 min

#### Explicación

**Qué es:** si el cartero no puede entregar una carta y la vuelve a poner encima de la pila, la vuelve a tomar enseguida, y otra vez, para siempre. Eso hace Spring AMQP por defecto cuando un listener lanza una excepción cualquiera: rechaza el mensaje **devolviéndolo a la cola** (requeue), y RabbitMQ se lo entrega de nuevo al instante.

**Para qué sirve:** un solo mensaje con un dato raro llena el log con miles de errores por segundo y gasta CPU, y los mensajes que vienen detrás esperan. Reconocerlo a tiempo evita que una falla pequeña tumbe al despacho.

**Cómo se hace:** activas los reintentos de Spring con un máximo (`spring.rabbitmq.listener.simple.retry`): después del último intento, el mensaje se rechaza sin requeue y, como la cola tiene dead letter exchange, termina en la DLQ. Y arreglas el error del código.

#### Ejemplos

```animacion
sb11-reintento-sin-fin
```

**Ejemplo 1 · Un cliente sin apellido**

El despacho quiere el apellido del cliente y lo toma con `split(" ")[1]`. Funciona con «Ana Gómez»; con «Shakira», no.

`src/main/java/co/reparto/api/despacho/DespachoListener.java` <!-- v4 -->

```java
package co.reparto.api.despacho;

import co.reparto.api.mensajeria.RabbitConfig;
import co.reparto.api.pedido.PedidoCreado;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpRejectAndDontRequeueException;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Component
public class DespachoListener {

    private static final Logger log = LoggerFactory.getLogger(DespachoListener.class);

    @RabbitListener(queues = RabbitConfig.COLA_PEDIDOS)
    public void recibir(PedidoCreado evento) {
        if (evento.direccion().contains("Soacha")) {
            throw new AmqpRejectAndDontRequeueException("Fuera de cobertura: " + evento.direccion());
        }
        // Error intencional para demostrar bucle infinito: falla si el cliente solo tiene una palabra ("Shakira")
        String apellido = evento.cliente().split(" ")[1];
        log.info("Despacho recibió el pedido {} para {} ({}) en {}",
                evento.pedidoId(), evento.cliente(), apellido, evento.direccion());
    }
}
```

```salida
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":47,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-09T00:32:42","conductor":null}
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Shakira","direccion":"Carrera 11 # 82-71","valor":40000}'
{"id":48,"cliente":"Shakira","direccion":"Carrera 11 # 82-71","valor":40000,"estado":"CREADO","creadoEn":"2026-12-09T00:32:42","conductor":null}
$ # en 5 segundos (contado en el log de bootRun)
3798 veces: ArrayIndexOutOfBoundsException
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:32:42.844-05:00  INFO [sin-solicitud] 4530 --- [reparto-api] [rabbit-simple-0] c.reparto.api.despacho.DespachoListener  : Despacho recibió el pedido 47 para Ana Gómez (Gómez) en Calle 80 # 15-20
Caused by: java.lang.ArrayIndexOutOfBoundsException: Index 1 out of bounds for length 1
Caused by: java.lang.ArrayIndexOutOfBoundsException: Index 1 out of bounds for length 1
Caused by: java.lang.ArrayIndexOutOfBoundsException: Index 1 out of bounds for length 1
Caused by: java.lang.ArrayIndexOutOfBoundsException: Index 1 out of bounds for length 1
Caused by: java.lang.ArrayIndexOutOfBoundsException: Index 1 out of bounds for length 1
Caused by: java.lang.ArrayIndexOutOfBoundsException: Index 1 out of bounds for length 1
... (repetido 3.798 veces en 5 segundos hasta detener la aplicación)
```

La excepción `ArrayIndexOutOfBoundsException` se repitió miles de veces en 5 segundos: el mismo mensaje vuelve a la cola y se lee otra vez sin pausa. Para detener el ciclo, apaga la aplicación. Al apagarse, también detiene sus contenedores, así que vuelve a encenderlos, espera unos 15 segundos y vacía la cola. Enciéndelos todos y no solo uno: si Spring encuentra algún contenedor del proyecto encendido, no arranca los que falten y `bootRun` falla.

```bash
docker compose up -d
```

```salida
$ docker compose exec rabbitmq rabbitmqctl purge_queue pedidos.creados
Purging queue 'pedidos.creados' in vhost '/' ...
```

**Ejemplo 2 · Reintentos con límite**

Solo cambia `application.yml`: el bloque `spring.rabbitmq.listener.simple.retry`.

`src/main/resources/application.yml`

<details>
<summary>Red de seguridad: ver código completo (60 líneas)</summary>

```yaml
spring:
  application:
    name: reparto-api
  threads:
    virtual:
      enabled: true
  http:
    clients:
      connect-timeout: 1s
      read-timeout: 2s
  rabbitmq:
    listener:
      simple:
        retry:
          enabled: true            # Limita reintentos antes de rechazar hacia la DLQ
          max-attempts: 3          # 1 intento inicial + 2 reintentos
          initial-interval: 500ms  # Pausa corta entre fallos transitorios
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

logging:
  pattern:
    level: "%5p [%X{solicitud:-sin-solicitud}]"
```

</details>

```salida
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Shakira","direccion":"Carrera 11 # 82-71","valor":40000}'
{"id":49,"cliente":"Shakira","direccion":"Carrera 11 # 82-71","valor":40000,"estado":"CREADO","creadoEn":"2026-12-09T00:33:23","conductor":null}
$ docker compose exec rabbitmq rabbitmqctl list_queues name messages
Timeout: 60.0 seconds ...
Listing queues for vhost / ...
name	messages
pedidos.creados	0
pedidos.creados.dlq	2
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
Caused by: java.lang.ArrayIndexOutOfBoundsException: Index 1 out of bounds for length 1
org.springframework.amqp.rabbit.support.ListenerExecutionFailedException: Retry Policy Exhausted
Caused by: java.lang.ArrayIndexOutOfBoundsException: Index 1 out of bounds for length 1
```

Tres intentos (separados por medio segundo) y el mensaje se rechazó sin requeue: está en la DLQ, y el despacho sigue atendiendo los demás.

**Ejemplo 3 · Arreglar el código**

El límite evita el desastre, pero el error sigue. Solo cambia `DespachoListener.java`: el apellido es opcional.

`src/main/java/co/reparto/api/despacho/DespachoListener.java` <!-- v5 -->

```java
package co.reparto.api.despacho;

import co.reparto.api.mensajeria.RabbitConfig;
import co.reparto.api.pedido.PedidoCreado;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpRejectAndDontRequeueException;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Component
public class DespachoListener {

    private static final Logger log = LoggerFactory.getLogger(DespachoListener.class);

    @RabbitListener(queues = RabbitConfig.COLA_PEDIDOS)
    public void recibir(PedidoCreado evento) {
        if (evento.direccion().contains("Soacha")) {
            throw new AmqpRejectAndDontRequeueException("Fuera de cobertura: " + evento.direccion());
        }
        // Guarda defensiva: si no hay espacio, evita IndexOutOfBounds y asigna etiqueta segura
        String[] partes = evento.cliente().split(" ");
        String apellido = partes.length > 1 ? partes[1] : "(sin apellido)";
        log.info("Despacho recibió el pedido {} para {} ({}) en {}",
                evento.pedidoId(), evento.cliente(), apellido, evento.direccion());
    }
}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:33:52.963-05:00  INFO [sin-solicitud] 7457 --- [reparto-api] [rabbit-simple-0] c.reparto.api.despacho.DespachoListener  : Despacho recibió el pedido 50 para Shakira ((sin apellido)) en Carrera 11 # 82-71
```

Ahora el pedido de Shakira se despacha. El orden correcto es: siempre un límite de reintentos con DLQ, y además corregir lo que llegue a la DLQ.

#### Comprueba que funciona

1. Guarda el `DespachoListener.java` del ejemplo 1 y crea el pedido de Shakira. Debes ver: `ArrayIndexOutOfBoundsException: Index 1 out of bounds for length 1` repetido sin parar en la terminal de `bootRun`.
2. Detén la aplicación, enciende los contenedores con `docker compose up -d`, vacía la cola con `rabbitmqctl purge_queue pedidos.creados`, agrega el bloque `retry` y repite. Debes ver: `Retry Policy Exhausted` una vez y, al listar las colas, un mensaje más en `pedidos.creados.dlq`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El error más común: el mensaje que se reintenta sin fin», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el error sigue repitiéndose con el bloque `retry`, el bloque quedó bajo `spring.rabbitmq.listener.direct` o con otra sangría: debe ser `spring.rabbitmq.listener.simple.retry`.

## Autoevaluación del capítulo

```practica
id: sb11-cola
pregunta: En mensajería con RabbitMQ, ¿qué desacopla al productor del consumidor?
opciones:
- Una llamada HTTP directa
- [x] Una cola: el productor publica y el consumidor procesa a su ritmo
- Una tabla SQL
- Un archivo
pista: El productor no espera al consumidor.
paso: Con una llamada directa, el productor espera la respuesta.
paso: La cola guarda el mensaje; el consumidor lo toma cuando puede.
```

```practica
id: sb11-ack
pregunta: El "acuse de recibo" (ack) en una cola sirve para...
opciones:
- Acelerar el envío
- [x] Confirmar que el mensaje se procesó; si no, la cola puede reintregarlo
- Borrar la cola
- Cifrar el mensaje
pista: Sin confirmación, un mensaje podría perderse si el consumidor cae.
paso: El consumidor confirma (ack) tras procesar con éxito.
paso: Sin ack, el broker reentrega el mensaje para no perderlo.
```
