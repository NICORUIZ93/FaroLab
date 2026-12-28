# Módulo 12: Eventos con Apache Kafka

**Objetivo:** publicar los eventos de pedidos en Apache Kafka: crear un tópico con particiones, enviar con `KafkaTemplate`, leer con `@KafkaListener` en grupos de consumidores distintos, hacer un consumidor idempotente que no factura dos veces, no perder eventos con el patrón Transactional Outbox y sobrevivir a un mensaje que no se puede deserializar.

**Punto de partida:** si vienes del capítulo 11, sigue con tu proyecto. Si empiezas aquí, descarga [`reparto-api-cap11.zip`](/starters/reparto-api-cap11.zip) (el proyecto tal como queda al final del capítulo 11, compilado y comprobado), descomprímelo con `unzip reparto-api-cap11.zip -d ~` y entra con `cd ~/reparto-api`. El `.zip` trae también la carpeta `servicio-zonas` del capítulo 9, al lado de `reparto-api`. Necesitas JDK 25 (capítulo 0, tema 1) y Docker abierto (capítulo 3).

**Para practicar:** el proyecto `reparto-api` del capítulo 11. Kafka se agrega a `compose.yaml`; las herramientas de línea de comandos de Kafka vienen dentro del contenedor y se ejecutan con `docker compose exec kafka /opt/kafka/bin/...` desde la carpeta `reparto-api`.

**Vienes de:** [Módulo 11: Mensajería con RabbitMQ](/curso/spring-boot/11).

**Sigues con:** [Módulo 13: Spring Batch](/curso/spring-boot/13).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 5 min

#### Explicación

Con RabbitMQ, un mensaje que el despacho lee desaparece de la cola. Pero en Reparto ahora hay más interesados en cada pedido: facturación y estadísticas. **Apache Kafka** funciona distinto: guarda los eventos en un registro ordenado (un **log**) durante días, y cada sistema lee a su ritmo, sin borrárselo a los demás; incluso puede volver a leer desde el principio.

```mermaid
flowchart LR
    svc["PedidoService"] -->|"misma transacción"| out[("outbox_evento<br/>(nueva)")]
    out --> relay["OutboxRelay<br/>KafkaTemplate (nuevo)"]
    relay --> top[["tópico pedidos<br/>3 particiones (nuevo)"]]
    top --> fac["grupo facturacion<br/>(nuevo)"]
    top --> est["grupo estadisticas<br/>(nuevo)"]
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class out,relay,top,fac,est nuevo
```

#### Ejemplos

```animacion
sb12-donde-estamos
```

**Ejemplo 1 · El punto de partida**

Con el código del capítulo 11, crea un pedido:

```salida
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":51,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-09T00:34:17","conductor":null}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:34:17.086-05:00  INFO [144c1741] 8702 --- [reparto-api] [omcat-handler-0] c.r.api.mensajeria.PedidoPublisher       : Enviado a RabbitMQ: PedidoCreado[pedidoId=51, cliente=Ana Gómez, direccion=Calle 80 # 15-20]
2026-12-09T00:34:17.106-05:00  INFO [sin-solicitud] 8702 --- [reparto-api] [rabbit-simple-0] c.reparto.api.despacho.DespachoListener  : Despacho recibió el pedido 51 para Ana Gómez (Gómez) en Calle 80 # 15-20
```

El despacho lo lee de RabbitMQ y el mensaje se borra de la cola. Al final de este capítulo, el mismo pedido llegará también a Kafka, donde lo leerán facturación y estadísticas.

#### Comprueba que funciona

1. Mira la terminal de `bootRun`. Debes ver: `Enviado a RabbitMQ: PedidoCreado[…]` y `Despacho recibió el pedido …`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `bootRun` falla con un contenedor, Docker está apagado o el disco está lleno: revisa `docker ps`. Si no aparece `Despacho recibió`, revisa que la cola no haya quedado con mensajes viejos (`rabbitmqctl list_queues`).

### Tema 2: Tópicos y particiones · Fundamentos · 20 min

#### Explicación

**Qué es:** un **tópico** (topic) de Kafka es como un cuaderno donde solo se escribe al final y nunca se borra una línea: cada evento queda con un número de posición, el **offset**. Para repartir el trabajo, el cuaderno se divide en **particiones**: varios cuadernos paralelos. Kafka elige la partición por la **clave** del mensaje.

**Para qué sirve:** con la clave igual al id del pedido, todos los eventos de un mismo pedido caen en la misma partición y se leen en orden. Con tres particiones, hasta tres consumidores del mismo grupo leen en paralelo.

**Cómo se hace:** agregas `spring-boot-starter-kafka` y el servicio `kafka` en `compose.yaml`, y declaras un `@Bean` `NewTopic` con `TopicBuilder`. Spring Boot crea el tópico al arrancar; lo compruebas con `kafka-topics.sh --describe`.

#### Ejemplos

```animacion
sb12-topicos
```

**Ejemplo 1 · El tópico pedidos con 3 particiones**

Cambian `build.gradle.kts` y `compose.yaml`; `KafkaConfig.java` es nuevo. Kafka usa el puerto fijo `9092:9092` porque le dice a sus clientes que lo busquen en `localhost:9092`.

`build.gradle.kts`

<details>
<summary>Red de seguridad: ver código completo (60 líneas)</summary>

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
		// Fija Java 25 para compilar de forma reproducible en cualquier equipo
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
	implementation("org.springframework.boot:spring-boot-starter-rabbitmq")
	// Agrega KafkaTemplate, @KafkaListener y administración automática de tópicos
	implementation("org.springframework.boot:spring-boot-starter-kafka")
	implementation("org.springframework.boot:spring-boot-starter-restclient")
	implementation("org.springframework.boot:spring-boot-starter-data-jpa")
	implementation("org.springframework.boot:spring-boot-starter-flyway")
	implementation("org.springframework.boot:spring-boot-starter-jdbc")
	implementation("org.springframework.boot:spring-boot-starter-security")
	implementation("org.springframework.boot:spring-boot-starter-security-oauth2-resource-server")
	implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	implementation("org.flywaydb:flyway-database-postgresql")
	// Arranca los contenedores locales solo en desarrollo sin incluirlos en el JAR final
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
    image: 'rabbitmq:4-management-alpine'
    environment:
      - 'RABBITMQ_DEFAULT_USER=reparto'
      - 'RABBITMQ_DEFAULT_PASS=secret'
    ports:
      # Puertos dinámicos en el host para evitar conflictos; Spring Boot los descubre vía Docker Compose
      - '5672'
      - '15672'
  kafka:
    image: 'apache/kafka:4.1.1'
    ports:
      # Puerto fijo porque el broker anuncia localhost:9092 a los clientes al conectarse
      - '9092:9092'
```

`src/main/java/co/reparto/api/mensajeria/KafkaConfig.java`

```java
package co.reparto.api.mensajeria;

import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;

@Configuration
public class KafkaConfig {

    public static final String TOPICO_PEDIDOS = "pedidos";

    // Declara el tópico como bean para que Spring lo cree automáticamente al arrancar si no existe
    @Bean
    NewTopic pedidos() {
        return TopicBuilder.name(TOPICO_PEDIDOS)
                // Tres particiones permiten escalar hasta tres consumidores en paralelo por grupo
                .partitions(3)
                // Una sola réplica en desarrollo por tener un único broker; en producción se replica más
                .replicas(1)
                .build();
    }
}
```

```salida
$ docker compose exec kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:9092 --describe --topic pedidos
Topic: pedidos	TopicId: _qMskjtNR52b-6cOVUrTqg	PartitionCount: 3	ReplicationFactor: 1	Configs: min.insync.replicas=1,segment.bytes=1073741824
	Topic: pedidos	Partition: 0	Leader: 1	Replicas: 1	Isr: 1	Elr: 	LastKnownElr: 
	Topic: pedidos	Partition: 1	Leader: 1	Replicas: 1	Isr: 1	Elr: 	LastKnownElr: 
	Topic: pedidos	Partition: 2	Leader: 1	Replicas: 1	Isr: 1	Elr: 	LastKnownElr:
```

`PartitionCount: 3`: las particiones 0, 1 y 2. `Leader: 1` y `Replicas: 1` dicen que las tiene el único broker de este Kafka de desarrollo; en producción cada partición se copia en varios brokers.

#### Comprueba que funciona

1. Guarda `build.gradle.kts`, `compose.yaml` y `KafkaConfig.java`, y arranca. Debes ver: el contenedor de `kafka` con `Started` en el log.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Tópicos y particiones», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `bootRun` dice que el puerto `9092` ya está en uso, otro Kafka está encendido en tu computador: apágalo. Si el tópico no existe, `KafkaConfig` no tiene `@Configuration` o el método no tiene `@Bean`.

### Tema 3: KafkaTemplate · Fundamentos · 15 min

#### Explicación

**Qué es:** **`KafkaTemplate`** es el lapicero que escribe al final del cuaderno: `send(tópico, clave, valor)` manda el evento y devuelve un `CompletableFuture` con el resultado, que dice en qué partición y en qué offset quedó.

**Para qué sirve:** cada pedido creado debe quedar en el tópico `pedidos`, en JSON, con su id como clave. Así facturación y estadísticas lo encontrarán, y los eventos de un mismo pedido irán siempre a la misma partición.

**Cómo se hace:** configuras el serializador JSON del productor (`JacksonJsonSerializer`) en `application.yml` y creas `PedidoKafkaPublisher`, un listener de `PedidoCreado` después del commit que llama a `kafka.send(...)`. Luego lees el tópico con `kafka-console-consumer.sh`.

#### Ejemplos

```animacion
sb12-kafka-template
```

**Ejemplo 1 · Tres pedidos en el tópico**

Cambia `application.yml` (el bloque `spring.kafka.producer`) y `PedidoKafkaPublisher.java` es nuevo.

`src/main/resources/application.yml`

<details>
<summary>Red de seguridad: ver código completo (63 líneas)</summary>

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
  kafka:
    producer:
      value-serializer: org.springframework.kafka.support.serializer.JacksonJsonSerializer
  rabbitmq:
    listener:
      simple:
        retry:
          enabled: true
          max-attempts: 3
          initial-interval: 500ms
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

`src/main/java/co/reparto/api/mensajeria/PedidoKafkaPublisher.java`

```java
package co.reparto.api.mensajeria;

import co.reparto.api.pedido.PedidoCreado;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.support.SendResult;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class PedidoKafkaPublisher {

    private static final Logger log = LoggerFactory.getLogger(PedidoKafkaPublisher.class);

    private final KafkaTemplate<String, Object> kafka;

    public PedidoKafkaPublisher(KafkaTemplate<String, Object> kafka) {
        this.kafka = kafka;
    }

    // Publica después del commit en PostgreSQL para no emitir eventos de pedidos revertidos
    @TransactionalEventListener
    public void publicar(PedidoCreado evento) {
        // Usa el id como clave para garantizar orden por pedido en la misma partición
        String clave = String.valueOf(evento.pedidoId());
        // Espera el acuse del broker (.join) para obtener partición y offset reales
        SendResult<String, Object> resultado = kafka.send(KafkaConfig.TOPICO_PEDIDOS, clave, evento).join();
        log.info("Pedido {} enviado a Kafka: partición {}, offset {}", evento.pedidoId(),
                resultado.getRecordMetadata().partition(), resultado.getRecordMetadata().offset());
    }
}
```

```salida
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":52,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-09T00:35:21","conductor":null}
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000}'
{"id":53,"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000,"estado":"CREADO","creadoEn":"2026-12-09T00:35:21","conductor":null}
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Marta Díaz","direccion":"Calle 26 # 68-35","valor":22000}'
{"id":54,"cliente":"Marta Díaz","direccion":"Calle 26 # 68-35","valor":22000,"estado":"CREADO","creadoEn":"2026-12-09T00:35:21","conductor":null}
$ docker compose exec kafka /opt/kafka/bin/kafka-console-consumer.sh --bootstrap-server localhost:9092 --topic pedidos --from-beginning --property print.key=true --property print.partition=true --timeout-ms 5000
Partition:0	52	{"pedidoId":52,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20"}
Partition:0	54	{"pedidoId":54,"cliente":"Marta Díaz","direccion":"Calle 26 # 68-35"}
Partition:1	53	{"pedidoId":53,"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10"}
[2026-12-09 05:35:34,201] ERROR Error processing message, terminating consumer process:  (org.apache.kafka.tools.consumer.ConsoleConsumer)
org.apache.kafka.common.errors.TimeoutException: null
Processed a total of 3 messages
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:35:21.501-05:00  INFO [4f2aad24] 12665 --- [reparto-api] [omcat-handler-0] c.r.api.mensajeria.PedidoKafkaPublisher  : Pedido 52 enviado a Kafka: partición 0, offset 0
2026-12-09T00:35:21.680-05:00  INFO [1457681a] 12665 --- [reparto-api] [omcat-handler-1] c.r.api.mensajeria.PedidoKafkaPublisher  : Pedido 53 enviado a Kafka: partición 1, offset 0
2026-12-09T00:35:21.818-05:00  INFO [b19131ee] 12665 --- [reparto-api] [omcat-handler-2] c.r.api.mensajeria.PedidoKafkaPublisher  : Pedido 54 enviado a Kafka: partición 0, offset 1
```

```salida
$ docker compose exec kafka /opt/kafka/bin/kafka-console-consumer.sh --bootstrap-server localhost:9092 --topic pedidos --from-beginning --property print.key=true --property print.partition=true --timeout-ms 5000
Partition:0	52	{"pedidoId":52,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20"}
Partition:0	54	{"pedidoId":54,"cliente":"Marta Díaz","direccion":"Calle 26 # 68-35"}
Partition:1	53	{"pedidoId":53,"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10"}
[2026-12-09 05:35:34,201] ERROR Error processing message, terminating consumer process:  (org.apache.kafka.tools.consumer.ConsoleConsumer)
org.apache.kafka.common.errors.TimeoutException: null
Processed a total of 3 messages
```

Cada pedido quedó en una partición según su clave, con su offset. El consumidor de consola muestra la partición, la clave y el JSON; leyó `--from-beginning` y no borró nada: cualquiera puede volver a leerlo. Como no recibe nada nuevo en 5 segundos (`--timeout-ms 5000`), termina con un `TimeoutException`: así se cierra, no es una falla.

#### Comprueba que funciona

1. Guarda el bloque `spring.kafka.producer` y `PedidoKafkaPublisher.java`, reinicia y crea tres pedidos. Debes ver: tres líneas `Pedido … enviado a Kafka: partición …, offset …`.
2. Lee el tópico con `kafka-console-consumer.sh … --from-beginning --property print.key=true --property print.partition=true --timeout-ms 5000`. Debes ver: `Partition:` con la clave (el id del pedido) y el JSON con `"cliente"` de cada pedido.
3. **Rompe y comprueba · 2 min:** comenta la línea `value-serializer: org.springframework.kafka.support.serializer.JacksonJsonSerializer` en `application.yml`, reinicia y crea un pedido; el envío falla con `SerializationException` porque `StringSerializer` (el serializador por defecto) rechaza el record `PedidoCreado`, y no entra nada nuevo al tópico `pedidos`. Descomenta la línea y reinicia.

**Si no ves eso:** si el envío falla al convertir `PedidoCreado`, falta el `value-serializer` `JacksonJsonSerializer` o quedó fuera de `spring.kafka.producer` (revisa la sangría).

### Tema 4: @KafkaListener y grupos de consumidores · Aplicación · 20 min

#### Explicación

**Qué es:** **`@KafkaListener`** convierte un método en lector de un tópico. Cada lector pertenece a un **grupo de consumidores** (`groupId`): Kafka guarda, por grupo, hasta qué offset leyó cada partición. Dos grupos distintos reciben **todos** los eventos; dentro de un grupo, las particiones se reparten entre sus consumidores.

**Para qué sirve:** facturación y estadísticas necesitan ver cada pedido: van en grupos distintos. Y si facturación se atrasa, le pones más consumidores (`concurrency`) en su grupo y se reparten las tres particiones.

**Cómo se hace:** configuras el deserializador JSON del consumidor y los paquetes de confianza (`spring.json.trusted.packages`), creas `FacturacionListener` con `groupId = "facturacion"`, luego `EstadisticasListener` con su propio grupo, y le das `concurrency = "3"` a facturación.

#### Ejemplos

```animacion
sb12-kafka-listener
```

**Ejemplo 1 · El grupo facturacion lee todo desde el principio**

Cambia `application.yml` (el bloque `spring.kafka.consumer`) y `FacturacionListener.java` es nuevo.

`src/main/resources/application.yml` <!-- v2 -->

<details>
<summary>Red de seguridad: ver código completo (68 líneas)</summary>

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
  kafka:
    producer:
      value-serializer: org.springframework.kafka.support.serializer.JacksonJsonSerializer
    consumer:
      auto-offset-reset: earliest
      value-deserializer: org.springframework.kafka.support.serializer.JacksonJsonDeserializer
      properties:
        spring.json.trusted.packages: co.reparto.api.pedido
  rabbitmq:
    listener:
      simple:
        retry:
          enabled: true
          max-attempts: 3
          initial-interval: 500ms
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

`src/main/java/co/reparto/api/facturacion/FacturacionListener.java`

```java
package co.reparto.api.facturacion;

import co.reparto.api.mensajeria.KafkaConfig;
import co.reparto.api.pedido.PedidoCreado;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

// Bean necesario para que Spring registre e inicie el contenedor de escucha Kafka
@Component
public class FacturacionListener {

    private static final Logger log = LoggerFactory.getLogger(FacturacionListener.class);

    // groupId propio para llevar su propio cursor de offsets independiente de otros servicios
    @KafkaListener(topics = KafkaConfig.TOPICO_PEDIDOS, groupId = "facturacion")
    public void facturar(PedidoCreado evento) {
        log.info("Facturación: pedido {} de {}", evento.pedidoId(), evento.cliente());
    }
}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:36:03.852-05:00  INFO [sin-solicitud] 15322 --- [reparto-api] [        kafka-1] o.s.k.l.KafkaMessageListenerContainer    : facturacion: partitions assigned: [pedidos-0, pedidos-1, pedidos-2]
2026-12-09T00:36:03.932-05:00  INFO [sin-solicitud] 15322 --- [reparto-api] [        kafka-1] c.r.api.facturacion.FacturacionListener  : Facturación: pedido 52 de Ana Gómez
2026-12-09T00:36:03.936-05:00  INFO [sin-solicitud] 15322 --- [reparto-api] [        kafka-1] c.r.api.facturacion.FacturacionListener  : Facturación: pedido 54 de Marta Díaz
2026-12-09T00:36:03.937-05:00  INFO [sin-solicitud] 15322 --- [reparto-api] [        kafka-1] c.r.api.facturacion.FacturacionListener  : Facturación: pedido 53 de Luis Peña
2026-12-09T00:36:10.949-05:00  INFO [sin-solicitud] 15322 --- [reparto-api] [        kafka-1] c.r.api.facturacion.FacturacionListener  : Facturación: pedido 55 de Pedro Ruiz
```

El grupo `facturacion` es nuevo, así que `auto-offset-reset: earliest` lo hace empezar en el offset 0: factura los pedidos que ya estaban en el tópico y luego el de Pedro Ruiz. `trusted.packages` le permite convertir el JSON en `co.reparto.api.pedido.PedidoCreado`.

**Ejemplo 2 · Otro grupo y tres consumidores**

`EstadisticasListener.java` es nuevo; en `FacturacionListener.java` solo cambia la anotación: `concurrency = "3"`.

`src/main/java/co/reparto/api/estadisticas/EstadisticasListener.java`

```java
package co.reparto.api.estadisticas;

import co.reparto.api.mensajeria.KafkaConfig;
import co.reparto.api.pedido.PedidoCreado;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

// Registra el consumidor en el contexto para suscribirse al tópico al iniciar
@Component
public class EstadisticasListener {

    private static final Logger log = LoggerFactory.getLogger(EstadisticasListener.class);

    // Grupo distinto al de facturación para recibir una copia completa de todos los pedidos
    @KafkaListener(topics = KafkaConfig.TOPICO_PEDIDOS, groupId = "estadisticas")
    public void contar(PedidoCreado evento) {
        log.info("Estadísticas: un pedido más en {}", evento.direccion());
    }
}
```

`src/main/java/co/reparto/api/facturacion/FacturacionListener.java` <!-- v2 -->

```java
package co.reparto.api.facturacion;

import co.reparto.api.mensajeria.KafkaConfig;
import co.reparto.api.pedido.PedidoCreado;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
public class FacturacionListener {

    private static final Logger log = LoggerFactory.getLogger(FacturacionListener.class);

    // Mantiene su propio grupo y crea 3 hilos consumidores para repartir las 3 particiones
    @KafkaListener(topics = KafkaConfig.TOPICO_PEDIDOS, groupId = "facturacion", concurrency = "3")
    public void facturar(PedidoCreado evento) {
        // Procesa eventos en paralelo según la partición asignada a cada hilo
        log.info("Facturación: pedido {} de {}", evento.pedidoId(), evento.cliente());
    }
}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:36:41.388-05:00  INFO [sin-solicitud] 17574 --- [reparto-api] [        kafka-1] o.s.k.l.KafkaMessageListenerContainer    : estadisticas: partitions assigned: [pedidos-0, pedidos-1, pedidos-2]
2026-12-09T00:36:41.493-05:00  INFO [sin-solicitud] 17574 --- [reparto-api] [        kafka-1] c.r.a.estadisticas.EstadisticasListener  : Estadísticas: un pedido más en Calle 80 # 15-20
2026-12-09T00:36:41.494-05:00  INFO [sin-solicitud] 17574 --- [reparto-api] [        kafka-1] c.r.a.estadisticas.EstadisticasListener  : Estadísticas: un pedido más en Calle 26 # 68-35
2026-12-09T00:36:41.494-05:00  INFO [sin-solicitud] 17574 --- [reparto-api] [        kafka-1] c.r.a.estadisticas.EstadisticasListener  : Estadísticas: un pedido más en Carrera 15 # 93-60
2026-12-09T00:36:41.494-05:00  INFO [sin-solicitud] 17574 --- [reparto-api] [        kafka-1] c.r.a.estadisticas.EstadisticasListener  : Estadísticas: un pedido más en Carrera 7 # 72-10
2026-12-09T00:36:44.357-05:00  INFO [sin-solicitud] 17574 --- [reparto-api] [        kafka-4] o.s.k.l.KafkaMessageListenerContainer    : facturacion: partitions assigned: [pedidos-2]
2026-12-09T00:36:44.373-05:00  INFO [sin-solicitud] 17574 --- [reparto-api] [        kafka-2] o.s.k.l.KafkaMessageListenerContainer    : facturacion: partitions assigned: [pedidos-0]
2026-12-09T00:36:44.375-05:00  INFO [sin-solicitud] 17574 --- [reparto-api] [        kafka-3] o.s.k.l.KafkaMessageListenerContainer    : facturacion: partitions assigned: [pedidos-1]
2026-12-09T00:36:48.332-05:00  INFO [sin-solicitud] 17574 --- [reparto-api] [        kafka-2] c.r.api.facturacion.FacturacionListener  : Facturación: pedido 56 de Sofía Pardo
2026-12-09T00:36:48.338-05:00  INFO [sin-solicitud] 17574 --- [reparto-api] [        kafka-1] c.r.a.estadisticas.EstadisticasListener  : Estadísticas: un pedido más en Calle 13 # 7-20
```

```salida
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Sofía Pardo","direccion":"Calle 13 # 7-20","valor":27000}'
{"id":56,"cliente":"Sofía Pardo","direccion":"Calle 13 # 7-20","valor":27000,"estado":"CREADO","creadoEn":"2026-12-09T00:36:48","conductor":null}
$ docker compose exec kafka /opt/kafka/bin/kafka-consumer-groups.sh --bootstrap-server localhost:9092 --describe --group facturacion

GROUP           TOPIC           PARTITION  CURRENT-OFFSET  LOG-END-OFFSET  LAG             CONSUMER-ID                                                 HOST            CLIENT-ID
facturacion     pedidos         0          4               4               0               consumer-facturacion-2-826dc582-dd14-4ad6-b5c7-5483cb7f5613 /172.21.0.1     consumer-facturacion-2
facturacion     pedidos         1          1               1               0               consumer-facturacion-3-d26820d0-74a0-495a-a016-8f32b7b6fa36 /172.21.0.1     consumer-facturacion-3
facturacion     pedidos         2          -               0               -               consumer-facturacion-4-78365a2c-7190-4db5-a172-5718f9e757ac /172.21.0.1     consumer-facturacion-4
```

`facturacion` ahora tiene tres consumidores, uno por partición; `estadisticas`, uno solo con las tres. Estadísticas, grupo nuevo, leyó todos los pedidos desde el principio; facturación solo el nuevo, porque ya había leído los demás. `kafka-consumer-groups.sh` muestra el offset de cada partición y el `LAG` (lo que falta por leer): 0 en las particiones 0 y 1. La 2 todavía no tiene mensajes (`-`): con tan pocos pedidos, ninguna clave cayó ahí.

#### Comprueba que funciona

1. Guarda el bloque `spring.kafka.consumer` y `FacturacionListener.java`, y reinicia. Debes ver: `facturacion: partitions assigned: [pedidos-0, pedidos-1, pedidos-2]` y una línea `Facturación: pedido …` por cada pedido que ya estaba en el tópico.
2. Agrega `EstadisticasListener.java` y `concurrency = "3"`, reinicia y crea un pedido. Debes ver: tres líneas `facturacion: partitions assigned` con una partición cada una, las líneas `Estadísticas: un pedido más en …` y un solo `Facturación: pedido …` nuevo.
3. Ejecuta `kafka-consumer-groups.sh … --describe --group facturacion`. Debes ver: `LAG` en `0` en las particiones que tienen mensajes (una partición sin mensajes muestra `-`).


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «@KafkaListener y grupos de consumidores», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el consumidor repite sin parar `is not in the trusted packages`, falta `spring.json.trusted.packages: co.reparto.api.pedido` bajo `spring.kafka.consumer.properties`.

### Tema 5: Consumidor idempotente · Integración · 25 min

#### Explicación

**Qué es:** Kafka garantiza que cada evento llega **al menos una vez**, no exactamente una: si un consumidor se cae antes de guardar su offset, al volver lee otra vez lo mismo. Un **consumidor idempotente** es uno al que procesar dos veces el mismo evento le da el mismo resultado que procesarlo una.

**Para qué sirve:** si facturación crea una factura por cada mensaje, un evento repetido es un cobro doble al cliente de Reparto. Con un consumidor idempotente, el repetido se reconoce y se ignora.

**Cómo se hace:** guardas las facturas en PostgreSQL (tabla `facturas`), simulas la repetición devolviendo el grupo al offset 0 con `kafka-consumer-groups.sh --reset-offsets`, y luego agregas la regla: si el pedido ya tiene factura, se ignora; y en la base, `UNIQUE (pedido_id)` como última defensa.

#### Ejemplos

```animacion
sb12-idempotente
```

**Ejemplo 1 · Facturas en la base de datos**

Una migración nueva, `Factura` y `FacturaRepository`; `FacturacionListener.java` ahora guarda cada factura.

`src/main/resources/db/migration/V4__crear_facturas.sql`

```sql
/* Tabla dedicada para persistir cada factura emitida y detectar eventos repetidos. */
CREATE TABLE facturas (
    id        BIGSERIAL PRIMARY KEY,
    pedido_id BIGINT       NOT NULL,
    cliente   VARCHAR(100) NOT NULL,
    /* TIMESTAMPTZ conserva la zona horaria exacta de creación para auditoría. */
    creada    TIMESTAMPTZ  NOT NULL
);
```

`src/main/java/co/reparto/api/facturacion/Factura.java`

```java
package co.reparto.api.facturacion;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "facturas")
public class Factura {

    @Id
    // Delega la generación del identificador a la secuencia BIGSERIAL de PostgreSQL
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long pedidoId;

    private String cliente;

    private Instant creada;

    // Constructor sin argumentos exigido por JPA para hidratar entidades desde base de datos
    protected Factura() {
    }

    public Factura(Long pedidoId, String cliente) {
        this.pedidoId = pedidoId;
        this.cliente = cliente;
        this.creada = Instant.now();
    }

    public Long getId() { return id; }
    public Long getPedidoId() { return pedidoId; }
    public String getCliente() { return cliente; }
    public Instant getCreada() { return creada; }
}
```

`src/main/java/co/reparto/api/facturacion/FacturaRepository.java`

```java
package co.reparto.api.facturacion;

import org.springframework.data.jpa.repository.JpaRepository;

// Repositorio JPA para persistir facturas sin escribir sentencias SQL manuales
public interface FacturaRepository extends JpaRepository<Factura, Long> {
    // Punto de extensión para agregar consultas de verificación idempotente
}
```

`src/main/java/co/reparto/api/facturacion/FacturacionListener.java` <!-- v3 -->

```java
package co.reparto.api.facturacion;

import co.reparto.api.mensajeria.KafkaConfig;
import co.reparto.api.pedido.PedidoCreado;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
public class FacturacionListener {

    private static final Logger log = LoggerFactory.getLogger(FacturacionListener.class);

    private final FacturaRepository facturas;

    public FacturacionListener(FacturaRepository facturas) {
        this.facturas = facturas;
    }

    // Tres hilos procesan las tres particiones en paralelo dentro del mismo grupo
    @KafkaListener(topics = KafkaConfig.TOPICO_PEDIDOS, groupId = "facturacion", concurrency = "3")
    public void facturar(PedidoCreado evento) {
        // Sin verificar si ya existe factura, un reintento o reset de offsets cobra dos veces
        facturas.save(new Factura(evento.pedidoId(), evento.cliente()));
        log.info("Facturación: factura creada para el pedido {} de {}", evento.pedidoId(), evento.cliente());
    }
}
```

Reinicia y crea el pedido de Camilo Vera:

```salida
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Camilo Vera","direccion":"Calle 100 # 19-61","valor":27000}'
{"id":57,"cliente":"Camilo Vera","direccion":"Calle 100 # 19-61","valor":27000,"estado":"CREADO","creadoEn":"2026-12-09T00:37:28","conductor":null}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:37:28.307-05:00  INFO [sin-solicitud] 20228 --- [reparto-api] [        kafka-4] c.r.api.facturacion.FacturacionListener  : Facturación: factura creada para el pedido 57 de Camilo Vera
```

**Ejemplo 2 · El mismo evento dos veces**

Detén la aplicación (un grupo no se puede mover mientras está conectado) y devuelve `facturacion` al principio del tópico. Al apagarse, la aplicación también detiene sus contenedores: vuelve a encenderlos con `docker compose up -d` y espera unos 10 segundos. Enciéndelos todos y no solo uno: si Spring encuentra algún contenedor del proyecto encendido, no arranca los que falten y `bootRun` falla.

```salida
$ docker compose exec kafka /opt/kafka/bin/kafka-consumer-groups.sh --bootstrap-server localhost:9092 --group facturacion --reset-offsets --to-earliest --topic pedidos --execute

GROUP                          TOPIC                          PARTITION  NEW-OFFSET     
facturacion                    pedidos                        2          0              
facturacion                    pedidos                        0          0              
facturacion                    pedidos                        1          0
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:38:11.594-05:00  INFO [sin-solicitud] 23971 --- [reparto-api] [        kafka-3] c.r.api.facturacion.FacturacionListener  : Facturación: factura creada para el pedido 53 de Luis Peña
2026-12-09T00:38:11.595-05:00  INFO [sin-solicitud] 23971 --- [reparto-api] [        kafka-4] c.r.api.facturacion.FacturacionListener  : Facturación: factura creada para el pedido 57 de Camilo Vera
2026-12-09T00:38:11.599-05:00  INFO [sin-solicitud] 23971 --- [reparto-api] [        kafka-2] c.r.api.facturacion.FacturacionListener  : Facturación: factura creada para el pedido 52 de Ana Gómez
2026-12-09T00:38:11.603-05:00  INFO [sin-solicitud] 23971 --- [reparto-api] [        kafka-2] c.r.api.facturacion.FacturacionListener  : Facturación: factura creada para el pedido 54 de Marta Díaz
2026-12-09T00:38:11.615-05:00  INFO [sin-solicitud] 23971 --- [reparto-api] [        kafka-2] c.r.api.facturacion.FacturacionListener  : Facturación: factura creada para el pedido 55 de Pedro Ruiz
2026-12-09T00:38:11.624-05:00  INFO [sin-solicitud] 23971 --- [reparto-api] [        kafka-2] c.r.api.facturacion.FacturacionListener  : Facturación: factura creada para el pedido 56 de Sofía Pardo
```

```salida
$ docker compose exec postgres psql -U reparto -d reparto -c "select pedido_id, count(*) from facturas group by pedido_id having count(*) > 1 order by pedido_id"
 pedido_id | count 
-----------+-------
        57 |     2
(1 row)
```

Al arrancar, facturación leyó todo otra vez y creó una factura por cada evento. El pedido de Camilo Vera, que ya tenía factura del ejemplo 1, quedó con 2: un cobro doble. Esto mismo pasa en producción cuando un consumidor se reinicia en mal momento.

**Ejemplo 3 · Reconocer el repetido**

Una migración nueva borra las repetidas y agrega la regla `UNIQUE`; el repositorio gana `existsByPedidoId` y el listener la usa.

`src/main/resources/db/migration/V5__factura_unica_por_pedido.sql`

```sql
/* Antes de crear la restricción, elimina duplicados previos conservando la primera factura de cada pedido. */
DELETE FROM facturas f
 USING facturas g
 WHERE f.pedido_id = g.pedido_id
   AND f.id > g.id;

/* Última línea de defensa en base de datos contra entregas duplicadas o condiciones de carrera. */
ALTER TABLE facturas ADD CONSTRAINT factura_pedido_unico UNIQUE (pedido_id);
```

`src/main/java/co/reparto/api/facturacion/FacturaRepository.java` <!-- v2 -->

```java
package co.reparto.api.facturacion;

import org.springframework.data.jpa.repository.JpaRepository;

// Hereda CRUD estándar para gestionar facturas en PostgreSQL
public interface FacturaRepository extends JpaRepository<Factura, Long> {

    // Consulta ligera de existencia para descartar eventos repetidos antes de insertar
    boolean existsByPedidoId(Long pedidoId);
}
```

`src/main/java/co/reparto/api/facturacion/FacturacionListener.java` <!-- v4 -->

```java
package co.reparto.api.facturacion;

import co.reparto.api.mensajeria.KafkaConfig;
import co.reparto.api.pedido.PedidoCreado;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class FacturacionListener {

    private static final Logger log = LoggerFactory.getLogger(FacturacionListener.class);

    private final FacturaRepository facturas;

    public FacturacionListener(FacturaRepository facturas) {
        this.facturas = facturas;
    }

    // Mantiene verificación y guardado dentro de una transacción atómica
    @Transactional
    @KafkaListener(topics = KafkaConfig.TOPICO_PEDIDOS, groupId = "facturacion", concurrency = "3")
    public void facturar(PedidoCreado evento) {
        // Guardia idempotente: ignora entregas repetidas de Kafka sin duplicar el cobro
        if (facturas.existsByPedidoId(evento.pedidoId())) {
            log.info("Facturación: el pedido {} ya tiene factura; mensaje repetido, se ignora", evento.pedidoId());
            return;
        }
        facturas.save(new Factura(evento.pedidoId(), evento.cliente()));
        log.info("Facturación: factura creada para el pedido {} de {}", evento.pedidoId(), evento.cliente());
    }
}
```

Vuelve a mover el grupo al principio y arranca:

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:38:45.493-05:00  INFO [sin-solicitud] 27880 --- [reparto-api] [           main] o.f.core.internal.command.DbMigrate      : Migrating schema "public" to version "5 - factura unica por pedido"
2026-12-09T00:38:57.509-05:00  INFO [sin-solicitud] 27880 --- [reparto-api] [        kafka-4] c.r.api.facturacion.FacturacionListener  : Facturación: el pedido 57 ya tiene factura; mensaje repetido, se ignora
2026-12-09T00:38:57.515-05:00  INFO [sin-solicitud] 27880 --- [reparto-api] [        kafka-2] c.r.api.facturacion.FacturacionListener  : Facturación: el pedido 52 ya tiene factura; mensaje repetido, se ignora
2026-12-09T00:38:57.519-05:00  INFO [sin-solicitud] 27880 --- [reparto-api] [        kafka-3] c.r.api.facturacion.FacturacionListener  : Facturación: el pedido 53 ya tiene factura; mensaje repetido, se ignora
2026-12-09T00:38:57.529-05:00  INFO [sin-solicitud] 27880 --- [reparto-api] [        kafka-2] c.r.api.facturacion.FacturacionListener  : Facturación: el pedido 54 ya tiene factura; mensaje repetido, se ignora
2026-12-09T00:38:57.537-05:00  INFO [sin-solicitud] 27880 --- [reparto-api] [        kafka-2] c.r.api.facturacion.FacturacionListener  : Facturación: el pedido 55 ya tiene factura; mensaje repetido, se ignora
2026-12-09T00:38:57.542-05:00  INFO [sin-solicitud] 27880 --- [reparto-api] [        kafka-2] c.r.api.facturacion.FacturacionListener  : Facturación: el pedido 56 ya tiene factura; mensaje repetido, se ignora
```

```salida
$ docker compose exec postgres psql -U reparto -d reparto -c "select pedido_id, count(*) from facturas group by pedido_id having count(*) > 1 order by pedido_id"
 pedido_id | count 
-----------+-------
(0 rows)
$ docker compose exec postgres psql -U reparto -d reparto -c "select count(*) as facturas from facturas"
 facturas 
----------
        6
(1 row)
```

Los mismos eventos llegaron otra vez, y cada uno se reconoció como repetido. Ningún pedido tiene dos facturas.

#### Comprueba que funciona

1. Detén la aplicación, enciende los contenedores con `docker compose up -d`, ejecuta el `--reset-offsets --to-earliest … --execute` y arranca. Debes ver: en la consulta de `psql`, el pedido que ya tenía factura con `count` igual a `2`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Consumidor idempotente», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el reset dice que el grupo está activo, `reparto-api` sigue encendida: detenla primero. Si Flyway falla al agregar `UNIQUE`, no se ejecutó el `DELETE` de la misma migración: revisa que estén en el mismo archivo.

### Tema 6: Patrón Transactional Outbox · Integración · 25 min

#### Explicación

**Qué es:** guardar el pedido en PostgreSQL y enviarlo a Kafka son dos escrituras en dos sistemas distintos; ninguna transacción las cubre a las dos. El patrón **Transactional Outbox** lo resuelve así: en la **misma transacción** del pedido se guarda el evento en una tabla, la **bandeja de salida** (outbox), y un proceso aparte (el **relay**) la lee y la envía a Kafka.

**Para qué sirve:** si Kafka está caído cuando se crea un pedido, con el envío directo el evento se pierde y facturación nunca se entera. Con la outbox, el evento queda guardado junto al pedido y sale cuando Kafka vuelva.

**Cómo se hace:** primero ves el problema apagando Kafka. Luego creas la tabla `outbox_evento`, un `@EventListener` que guarda el evento dentro de la transacción, y `OutboxRelay`, un `@Scheduled` que envía lo pendiente y lo marca como enviado.

#### Ejemplos

```animacion
sb12-outbox
```

**Ejemplo 1 · Kafka caído: el evento se pierde**

Solo cambia `application.yml`: `max.block.ms: 5000` hace que el productor se rinda a los 5 segundos (por defecto espera 60). Con la aplicación encendida, apaga Kafka y crea un pedido.

`src/main/resources/application.yml` <!-- v3 -->

<details>
<summary>Red de seguridad: ver código completo (70 líneas)</summary>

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
  kafka:
    producer:
      value-serializer: org.springframework.kafka.support.serializer.JacksonJsonSerializer
      properties:
        max.block.ms: 5000
    consumer:
      auto-offset-reset: earliest
      value-deserializer: org.springframework.kafka.support.serializer.JacksonJsonDeserializer
      properties:
        spring.json.trusted.packages: co.reparto.api.pedido
  rabbitmq:
    listener:
      simple:
        retry:
          enabled: true
          max-attempts: 3
          initial-interval: 500ms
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
$ docker compose stop kafka
 Container sbb-reparto-kafka-1 Stopping 
 Container sbb-reparto-kafka-1 Stopped
$ time curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Laura Mejía","direccion":"Calle 53 # 10-60","valor":24000}'
{"id":58,"cliente":"Laura Mejía","direccion":"Calle 53 # 10-60","valor":24000,"estado":"CREADO","creadoEn":"2026-12-09T00:39:36","conductor":null}
real	0m5.475s
user	0m0.000s
sys	0m0.007s
$ docker compose exec postgres psql -U reparto -d reparto -c "select id, cliente from pedidos where cliente = 'Laura Mejía'"
 id |   cliente   
----+-------------
 58 | Laura Mejía
(1 row)
$ docker compose start kafka
 Container sbb-reparto-kafka-1 Starting 
 Container sbb-reparto-kafka-1 Started
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
org.apache.kafka.common.errors.TimeoutException: Topic pedidos not present in metadata after 5000 ms.
Caused by: org.apache.kafka.common.errors.TimeoutException: Topic pedidos not present in metadata after 5000 ms.
```

La respuesta tardó 5 segundos (lo que esperó el productor) y el pedido de Laura Mejía quedó guardado en PostgreSQL, pero su evento no llegó a Kafka (`Topic pedidos not present in metadata after 5000 ms`), y cuando Kafka volvió nadie lo reenvió: facturación no se enteró. La base y Kafka quedaron en desacuerdo.

**Ejemplo 2 · La bandeja de salida**

Una migración, `OutboxEvento`, `OutboxRepository`, `OutboxListener` y `OutboxRelay` son nuevos. Se borra `PedidoKafkaPublisher.java`: el relay lo reemplaza.

`src/main/resources/db/migration/V6__crear_outbox.sql`

```sql
/* Bandeja de salida persistida en la misma transacción del pedido para evitar pérdida si Kafka cae. */
CREATE TABLE outbox_eventos (
    id      BIGSERIAL PRIMARY KEY,
    topico  VARCHAR(100) NOT NULL,
    clave   VARCHAR(100) NOT NULL,
    payload TEXT         NOT NULL,
    creado  TIMESTAMPTZ  NOT NULL,
    /* NULL indica evento pendiente; el relay lo rellena solo tras confirmar el envío en Kafka. */
    enviado TIMESTAMPTZ
);
```

`src/main/java/co/reparto/api/outbox/OutboxEvento.java`

<details>
<summary>Red de seguridad: ver código completo (50 líneas)</summary>

```java
package co.reparto.api.outbox;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/** Un mensaje que debe salir a Kafka. Se guarda en la misma transacción que el pedido. */
@Entity
@Table(name = "outbox_eventos")
public class OutboxEvento {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String topico;

    private String clave;

    @Column(columnDefinition = "text")
    private String payload;

    private Instant creado;

    private Instant enviado;

    protected OutboxEvento() {
    }

    public OutboxEvento(String topico, String clave, String payload) {
        this.topico = topico;
        this.clave = clave;
        this.payload = payload;
        this.creado = Instant.now();
    }

    public void marcarEnviado() {
        this.enviado = Instant.now();
    }

    public Long getId() { return id; }
    public String getTopico() { return topico; }
    public String getClave() { return clave; }
    public String getPayload() { return payload; }
    public Instant getEnviado() { return enviado; }
}
```

</details>

`src/main/java/co/reparto/api/outbox/OutboxRepository.java`

```java
package co.reparto.api.outbox;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

// Repositorio JPA para consultar y marcar los mensajes pendientes de la bandeja de salida
public interface OutboxRepository extends JpaRepository<OutboxEvento, Long> {

    // Filtra los no enviados ordenados por id para publicar los eventos en orden FIFO
    List<OutboxEvento> findByEnviadoIsNullOrderById();
}
```

`src/main/java/co/reparto/api/outbox/OutboxListener.java`

```java
package co.reparto.api.outbox;

import co.reparto.api.mensajeria.KafkaConfig;
import co.reparto.api.pedido.PedidoCreado;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

/** Guarda el evento en la tabla outbox_evento, dentro de la transacción de PedidoService.crear. */
@Component
public class OutboxListener {

    private final OutboxRepository outbox;
    private final JsonMapper json;

    public OutboxListener(OutboxRepository outbox, JsonMapper json) {
        this.outbox = outbox;
        this.json = json;
    }

    @EventListener
    public void guardar(PedidoCreado evento) {
        String payload = json.writeValueAsString(evento);
        outbox.save(new OutboxEvento(KafkaConfig.TOPICO_PEDIDOS, String.valueOf(evento.pedidoId()), payload));
    }
}
```

`src/main/java/co/reparto/api/outbox/OutboxRelay.java`

```java
package co.reparto.api.outbox;

import co.reparto.api.pedido.PedidoCreado;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

/** Cada 2 segundos envía a Kafka lo pendiente de la tabla outbox_evento. */
@Component
public class OutboxRelay {

    private static final Logger log = LoggerFactory.getLogger(OutboxRelay.class);

    private final OutboxRepository outbox;
    private final KafkaTemplate<String, Object> kafka;
    private final JsonMapper json;

    public OutboxRelay(OutboxRepository outbox, KafkaTemplate<String, Object> kafka, JsonMapper json) {
        this.outbox = outbox;
        this.kafka = kafka;
        this.json = json;
    }

    @Transactional
    @Scheduled(fixedDelay = 2, timeUnit = TimeUnit.SECONDS)
    public void enviarPendientes() {
        for (OutboxEvento pendiente : outbox.findByEnviadoIsNullOrderById()) {
            PedidoCreado evento = json.readValue(pendiente.getPayload(), PedidoCreado.class);
            try {
                kafka.send(pendiente.getTopico(), pendiente.getClave(), evento).get(5, TimeUnit.SECONDS);
            } catch (Exception e) {
                log.warn("Kafka no disponible; el evento {} sigue pendiente: {}", pendiente.getId(), e.getMessage());
                return;
            }
            pendiente.marcarEnviado();
            log.info("Outbox: evento {} (pedido {}) enviado a Kafka", pendiente.getId(), evento.pedidoId());
        }
    }
}
```

```salida
$ docker compose stop kafka
 Container sbb-reparto-kafka-1 Stopping 
 Container sbb-reparto-kafka-1 Stopped
$ time curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Laura Mejía","direccion":"Calle 53 # 10-60","valor":26000}'
{"id":59,"cliente":"Laura Mejía","direccion":"Calle 53 # 10-60","valor":26000,"estado":"CREADO","creadoEn":"2026-12-09T00:40:28","conductor":null}
real	0m0.480s
user	0m0.000s
sys	0m0.007s
$ docker compose exec postgres psql -U reparto -d reparto -c "select id, clave, enviado from outbox_eventos where enviado is null"
 id | clave | enviado 
----+-------+---------
  1 | 59    | 
(1 row)
$ docker compose start kafka
 Container sbb-reparto-kafka-1 Starting 
 Container sbb-reparto-kafka-1 Started
$ docker compose exec postgres psql -U reparto -d reparto -c "select id, clave, enviado is not null as enviado from outbox_eventos order by id desc limit 1"
 id | clave | enviado 
----+-------+---------
  1 | 59    | t
(1 row)
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:40:35.418-05:00  WARN [sin-solicitud] 1105 --- [reparto-api] [   scheduling-2] co.reparto.api.outbox.OutboxRelay        : Kafka no disponible; el evento 1 sigue pendiente: Send failed
2026-12-09T00:40:38.661-05:00  INFO [sin-solicitud] 1105 --- [reparto-api] [   scheduling-2] co.reparto.api.outbox.OutboxRelay        : Outbox: evento 1 (pedido 59) enviado a Kafka
2026-12-09T00:40:38.734-05:00  INFO [sin-solicitud] 1105 --- [reparto-api] [        kafka-2] c.r.api.facturacion.FacturacionListener  : Facturación: factura creada para el pedido 59 de Laura Mejía
```

Con Kafka apagado, el pedido se creó y su evento quedó en `outbox_evento` con `enviado` vacío; el relay lo intentó y lo dejó pendiente. Cuando Kafka volvió, el relay lo envió y facturación creó la factura. Ningún evento se perdió.

#### Comprueba que funciona

1. Guarda la migración y las clases de la outbox, borra `PedidoKafkaPublisher.java`, reinicia, apaga Kafka y crea un pedido. Debes ver: la respuesta en menos de un segundo y una fila en `outbox_eventos` con `enviado` vacío.
2. Enciende Kafka con `docker compose start kafka` y espera unos segundos. Debes ver: `Outbox: evento … (pedido …) enviado a Kafka` y `Facturación: factura creada para el pedido …`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Patrón Transactional Outbox», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si al arrancar Hibernate se queja del tipo de la columna `payload`, falta `@Column(columnDefinition = "text")` en ese campo (el capítulo 4 dejó `ddl-auto: validate`). Si el relay nunca escribe, falta `@EnableScheduling` en la clase principal (capítulo 8).

### Tema 7: El error más común: el error de deserialización · Integración · 15 min

#### Explicación

**Qué es:** si en el cuaderno alguien escribe una línea en otro idioma, el lector se queda atascado en ella. Un mensaje que el deserializador no puede convertir (un **poison pill**, «píldora venenosa») hace eso: el consumidor falla **antes** de llegar a tu método, no avanza el offset y lo vuelve a leer sin fin.

**Para qué sirve:** basta un mensaje mal formado, enviado por un sistema viejo o por una prueba manual, para que facturación deje de procesar esa partición entera mientras el log se llena de errores. Reconocerlo y blindar al consumidor es obligatorio en producción.

**Cómo se hace:** mandas un texto que no es JSON con `kafka-console-producer.sh` y miras el ciclo. Luego envuelves el deserializador con `ErrorHandlingDeserializer`: el error llega al manejador de Spring, que lo registra una vez y sigue con el siguiente mensaje.

#### Ejemplos

```animacion
sb12-deserializacion
```

**Ejemplo 1 · Un «hola» en el tópico**

Con el código del tema 6, manda un texto plano al tópico y luego crea un pedido:

```salida
$ echo 'hola' | docker compose exec -T kafka /opt/kafka/bin/kafka-console-producer.sh --bootstrap-server localhost:9092 --topic pedidos

$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Andrés Gil","direccion":"Carrera 30 # 45-03","valor":19000}'
{"id":60,"cliente":"Andrés Gil","direccion":"Carrera 30 # 45-03","valor":19000,"estado":"CREADO","creadoEn":"2026-12-09T00:41:31","conductor":null}
```

Durante los cinco segundos de la prueba, `bootRun` repite `No type information in headers and no default type provided`; el bloque siguiente muestra una aparición representativa.

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
Caused by: org.apache.kafka.common.errors.RecordDeserializationException: Error deserializing VALUE for partition pedidos-0 at offset 5. If needed, please seek past the record to continue consumption.
Caused by: java.lang.IllegalStateException: No type information in headers and no default type provided
[El mismo error se repite en cada intento; se omiten las líneas repetidas.]
```

El mismo error, miles de veces en 5 segundos: el consumidor que tiene esa partición no puede pasar del «hola». El JSON de Spring necesita el encabezado de tipo (`__TypeId__`), y un texto de consola no lo trae.

**Ejemplo 2 · ErrorHandlingDeserializer**

Solo cambia `application.yml`: el deserializador del consumidor pasa a `ErrorHandlingDeserializer`, que delega en el de JSON (`spring.deserializer.value.delegate.class`).

`src/main/resources/application.yml` <!-- v4 -->

<details>
<summary>Red de seguridad: ver código completo (71 líneas)</summary>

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
  kafka:
    producer:
      value-serializer: org.springframework.kafka.support.serializer.JacksonJsonSerializer
      properties:
        max.block.ms: 5000
    consumer:
      auto-offset-reset: earliest
      value-deserializer: org.springframework.kafka.support.serializer.ErrorHandlingDeserializer
      properties:
        spring.deserializer.value.delegate.class: org.springframework.kafka.support.serializer.JacksonJsonDeserializer
        spring.json.trusted.packages: co.reparto.api.pedido
  rabbitmq:
    listener:
      simple:
        retry:
          enabled: true
          max-attempts: 3
          initial-interval: 500ms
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
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:42:06.128-05:00 ERROR [sin-solicitud] 7114 --- [reparto-api] [        kafka-1] o.s.kafka.listener.DefaultErrorHandler   : Backoff FixedBackOffExecution[interval=0, currentAttempts=1, maxAttempts=0] exhausted for pedidos-0@5
2026-12-09T00:42:06.652-05:00  INFO [sin-solicitud] 7114 --- [reparto-api] [        kafka-1] c.r.a.estadisticas.EstadisticasListener  : Estadísticas: un pedido más en Carrera 30 # 45-03
2026-12-09T00:42:09.114-05:00 ERROR [sin-solicitud] 7114 --- [reparto-api] [        kafka-2] o.s.kafka.listener.DefaultErrorHandler   : Backoff FixedBackOffExecution[interval=0, currentAttempts=1, maxAttempts=0] exhausted for pedidos-0@5
2026-12-09T00:42:09.669-05:00  INFO [sin-solicitud] 7114 --- [reparto-api] [        kafka-2] c.r.api.facturacion.FacturacionListener  : Facturación: factura creada para el pedido 60 de Andrés Gil
2026-12-09T00:42:17.566-05:00  INFO [sin-solicitud] 7114 --- [reparto-api] [        kafka-1] c.r.a.estadisticas.EstadisticasListener  : Estadísticas: un pedido más en Carrera 30 # 45-03
2026-12-09T00:42:17.586-05:00  INFO [sin-solicitud] 7114 --- [reparto-api] [        kafka-2] c.r.api.facturacion.FacturacionListener  : Facturación: factura creada para el pedido 61 de Andrés Gil
```

Ahora el «hola» produce un solo error por grupo (`DefaultErrorHandler`: no hay reintentos para un mensaje que nunca se podrá leer), se salta y el consumidor sigue: se facturan los pedidos que estaban atascados detrás.

**Ejemplo 3 · Las pruebas con los brokers**

Las pruebas `@SpringBootTest` del capítulo 5 levantan la aplicación entera, y ahora esta usa Redis, RabbitMQ y Kafka. Igual que con PostgreSQL, Testcontainers los arranca para las pruebas: dos dependencias nuevas en `build.gradle.kts` y tres `@Bean` en `TestcontainersConfiguration`.

`build.gradle.kts` <!-- v2 -->

<details>
<summary>Red de seguridad: ver código completo (61 líneas)</summary>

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
	implementation("org.springframework.boot:spring-boot-starter-rabbitmq")
	// Cliente productor y consumidor de Kafka autoconfigurado por Spring Boot
	implementation("org.springframework.boot:spring-boot-starter-kafka")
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
	// Contenedores reales de RabbitMQ y Kafka para validar @SpringBootTest sin mocks
	testImplementation("org.testcontainers:testcontainers-rabbitmq")
	testImplementation("org.testcontainers:testcontainers-kafka")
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

`src/test/java/co/reparto/api/TestcontainersConfiguration.java`

```java
package co.reparto.api;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.kafka.KafkaContainer;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.rabbitmq.RabbitMQContainer;
import org.testcontainers.utility.DockerImageName;

// Desactiva proxy CGLIB entre métodos @Bean para acelerar el arranque del contexto de pruebas
@TestConfiguration(proxyBeanMethods = false)
public class TestcontainersConfiguration {

    @Bean
    @ServiceConnection
    PostgreSQLContainer postgresContainer() {
        return new PostgreSQLContainer(DockerImageName.parse("postgres:17-alpine"));
    }

    @Bean
    // Indica a Spring Boot que este contenedor genérico es Redis para inyectar host y puerto solos
    @ServiceConnection(name = "redis")
    GenericContainer<?> redisContainer() {
        return new GenericContainer<>(DockerImageName.parse("redis:8-alpine")).withExposedPorts(6379);
    }

    @Bean
    @ServiceConnection
    RabbitMQContainer rabbitContainer() {
        return new RabbitMQContainer(DockerImageName.parse("rabbitmq:4-management-alpine"));
    }

    @Bean
    // Configura automáticamente bootstrap-servers hacia el broker efímero creado para el test
    @ServiceConnection
    KafkaContainer kafkaContainer() {
        return new KafkaContainer(DockerImageName.parse("apache/kafka:4.1.1"));
    }
}
```

```salida
$ ./gradlew test
BUILD SUCCESSFUL in 48s
```

Las 15 pruebas del capítulo 5 siguen en verde. `@ServiceConnection(name = "redis")` le dice a Spring Boot que ese contenedor genérico es un Redis; los de RabbitMQ y Kafka tienen su propia clase.

#### Comprueba que funciona

1. Cambia el deserializador a `ErrorHandlingDeserializer` con su `delegate.class` y reinicia. Debes ver: una línea `Backoff … exhausted for pedidos-…` por grupo y, enseguida, `Facturación: factura creada…` de los pedidos que estaban atascados.

2. Agrega las dependencias y los contenedores de `TestcontainersConfiguration` y ejecuta `./gradlew test` (con Docker encendido). Debes ver: `BUILD SUCCESSFUL`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El error más común: el error de deserialización», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el error sigue repitiéndose, la propiedad `spring.deserializer.value.delegate.class` quedó fuera de `properties` o mal escrita. Si la aplicación no arranca, revisa el nombre completo `org.springframework.kafka.support.serializer.JacksonJsonDeserializer`.

## Autoevaluación del capítulo

```practica
id: sb12-topic
pregunta: En Apache Kafka, los mensajes se publican en...
opciones:
- Tablas
- [x] Topics (temas), de los que leen los grupos de consumidores
- Archivos CSV
- Vistas SQL
pista: Es la unidad de organización de Kafka.
paso: Un productor escribe en un topic con nombre.
paso: Los grupos de consumidores leen de ese topic.
```

```practica
id: sb12-grupo
pregunta: Dentro del MISMO grupo de consumidores, cada mensaje de un topic lo procesa...
opciones:
- Todos los consumidores
- [x] Una sola instancia del grupo (reparto de carga)
- Ninguno
- El productor
pista: Mismo grupo = reparto; grupos distintos = todos reciben.
paso: Dentro de un grupo, Kafka reparte las particiones entre instancias.
paso: Así cada mensaje lo procesa una sola instancia del grupo.
```
