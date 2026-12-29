# Módulo 3: Comunicación asíncrona con eventos

**Objetivo:** hacer que `pedidos-service` cuente lo que pasa con eventos de dominio (`PedidoCreado`, `PedidoEntregado`), publicarlos en Kafka, consumirlos en un servicio nuevo, `notificaciones-service`, tratar el JSON del evento como un contrato con versión y reconocer el error del consumidor que no conoce el tipo del mensaje.

**Para practicar:** el proyecto `reparto-ms` del capítulo 2. Kafka se agrega al `compose.yaml` de la raíz; sus herramientas vienen dentro del contenedor y se ejecutan con `docker compose exec kafka /opt/kafka/bin/...` desde la raíz de `reparto-ms`.

**Vienes de:** [Módulo 2: Comunicación síncrona](/curso/spring-microservices/2).

**Sigues con:** [Módulo 4: Service Discovery y configuración centralizada](/curso/spring-microservices/4).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 10 min

#### Explicación

En el capítulo 2, `pedidos-service` llama a `conductores-service` y espera su respuesta: si conductores está apagado, la asignación falla. Eso está bien cuando necesitas la respuesta ya. Pero avisarle al cliente que su pedido llegó no debería frenar nada. En este capítulo `pedidos-service` solo anuncia lo que pasó y sigue; `notificaciones-service` se entera cuando pueda. Eso es comunicación **asíncrona**.

```mermaid
flowchart LR
    ped["pedidos-service :8081"] -->|"PedidoCreado<br/>PedidoEntregado"| k[["Kafka: tópico pedidos<br/>(nuevo)"]]
    k --> notif["notificaciones-service :8083<br/>(nuevo)"]
    ped -->|"HTTP"| con["conductores-service :8082"]
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class k,notif nuevo
```

#### Ejemplos

```animacion
ms03-donde-estamos
```

**Ejemplo 1 · El punto de partida**

Con el código del capítulo 2 y los dos servicios arriba, asignar un pedido funciona porque conductores responde en el momento:

```salida
$ curl -s -X PUT localhost:8081/pedidos/1/conductor/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1}
```

Y con conductores apagado, no:

```salida
$ curl -s -i -X PUT localhost:8081/pedidos/1/conductor/1
HTTP/1.1 503 
Content-Type: application/problem+json
Transfer-Encoding: chunked
Date: Wed, 09 Dec 2026 06:33:51 GMT
Connection: close

{"detail":"conductores-service no responde; intenta de nuevo en unos segundos","status":503,"title":"Servicio no disponible"}
```

Al final de este capítulo, crear un pedido producirá un aviso en otro servicio, aunque ese servicio esté apagado en ese instante.

#### Comprueba que funciona

1. Con `docker compose up -d` y los dos servicios del capítulo 2 arriba, ejecuta `curl -s -X PUT localhost:8081/pedidos/1/conductor/1`. Debes ver: `"estado":"ASIGNADO","conductorId":1`.
2. Detén `conductores-service` y repite con `-i`. Debes ver: `HTTP/1.1 503`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el paso 2 responde 500, falta el `@ExceptionHandler(ResourceAccessException.class)` del capítulo 2. Si el paso 1 responde 404, el pedido 1 no existe en tu base: créalo con el `POST`.

### Tema 2: Eventos de dominio · Fundamentos · 20 min

#### Explicación

**Qué es:** un **evento de dominio** es un hecho del negocio que ya pasó, con nombre en pasado: `PedidoCreado`, `PedidoEntregado`. Es como el timbre de una cocina cuando un plato está listo: la cocina no sabe quién lo va a recoger, solo avisa.

**Para qué sirve:** `PedidoService` deja de conocer a todos los interesados (notificaciones hoy, facturación mañana). Solo publica el hecho; quien quiera reaccionar, escucha. Agregar un interesado nuevo no toca el código de pedidos.

**Cómo se hace:** escribes cada evento como un record con los datos mínimos, lo publicas con `ApplicationEventPublisher` dentro del método del servicio y, para verlo, lo escuchas con `@EventListener` en la misma aplicación. Para tener algo que entregar, se agrega `PUT /pedidos/{id}/entrega`.

#### Ejemplos

```animacion
ms03-eventos-de-dominio
```

**Ejemplo 1 · Los dos eventos**

`pedidos-service/src/main/java/co/reparto/pedidos/evento/PedidoCreado.java`

```java
package co.reparto.pedidos.evento;

public record PedidoCreado(long pedidoId, String cliente, String direccion) {
}
```

`pedidos-service/src/main/java/co/reparto/pedidos/evento/PedidoEntregado.java`

```java
package co.reparto.pedidos.evento;

public record PedidoEntregado(long pedidoId, long conductorId) {
}
```

`pedidos-service/src/main/java/co/reparto/pedidos/evento/RegistroDeEventos.java`

```java
package co.reparto.pedidos.evento;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

@Component
public class RegistroDeEventos {

    private static final Logger log = LoggerFactory.getLogger(RegistroDeEventos.class);

    // Escucha eventos internos de Spring antes de introducir un broker externo
    @EventListener
    public void alCrear(PedidoCreado evento) {
        log.info("Ocurrió: {}", evento);
    }

    // Desacopla la reacción de entrega sin que PedidoService conozca notificaciones
    @EventListener
    public void alEntregar(PedidoEntregado evento) {
        log.info("Ocurrió: {}", evento);
    }
}
```

**Ejemplo 2 · Publicarlos desde el servicio**

`Pedido` suma `entregar()`, que solo acepta pedidos asignados (si no, lanza `PedidoNoAsignadoException`); `PedidoService` publica los eventos; el controlador y el manejador de errores suman lo suyo:

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidoNoAsignadoException.java`

```java
package co.reparto.pedidos.pedido;

// Excepción de dominio para señalar transición de estado inválida (HTTP 409 Conflict)
public class PedidoNoAsignadoException extends RuntimeException {

    public PedidoNoAsignadoException(long id) {
        super("El pedido " + id + " no está asignado a un conductor");
    }
}
```

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/Pedido.java`

<details>
<summary>Red de seguridad: ver código completo (76 líneas)</summary>

```java
package co.reparto.pedidos.pedido;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "pedidos")
public class Pedido {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String cliente;

    private String direccion;

    private int valor;

    @Enumerated(EnumType.STRING)
    private EstadoPedido estado;

    private Long conductorId;

    protected Pedido() {
    }

    public Pedido(String cliente, String direccion, int valor) {
        this.cliente = cliente;
        this.direccion = direccion;
        this.valor = valor;
        this.estado = EstadoPedido.CREADO;
    }

    public Long getId() {
        return id;
    }

    public String getCliente() {
        return cliente;
    }

    public String getDireccion() {
        return direccion;
    }

    public int getValor() {
        return valor;
    }

    public EstadoPedido getEstado() {
        return estado;
    }

    public Long getConductorId() {
        return conductorId;
    }

    public void asignar(Long conductorId) {
        this.conductorId = conductorId;
        this.estado = EstadoPedido.ASIGNADO;
    }

    public void entregar() {
        // Protege invariante de negocio: solo un pedido ASIGNADO puede marcarse entregado
        if (estado != EstadoPedido.ASIGNADO) {
            throw new PedidoNoAsignadoException(id);
        }
        this.estado = EstadoPedido.ENTREGADO;
    }
}
```

</details>

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidoService.java`

<details>
<summary>Red de seguridad: ver código completo (74 líneas)</summary>

```java
package co.reparto.pedidos.pedido;

import co.reparto.pedidos.conductor.Conductor;
import co.reparto.pedidos.conductor.ConductoresClient;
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
    private final ConductoresClient conductores;
    private final ApplicationEventPublisher eventos;

    public PedidoService(PedidoRepository repositorio, ConductoresClient conductores,
            ApplicationEventPublisher eventos) {
        this.repositorio = repositorio;
        this.conductores = conductores;
        this.eventos = eventos;
    }

    @Transactional
    public PedidoRespuesta crear(CrearPedidoRequest datos) {
        Pedido pedido = repositorio.save(new Pedido(datos.cliente(), datos.direccion(), datos.valor()));
        // Publica evento de dominio tras guardar sin acoplar lógica secundaria en crear()
        eventos.publishEvent(new PedidoCreado(pedido.getId(), pedido.getCliente(), pedido.getDireccion()));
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

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidoController.java`

<details>
<summary>Red de seguridad: ver código completo (51 líneas)</summary>

```java
package co.reparto.pedidos.pedido;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/pedidos")
public class PedidoController {

    private final PedidoService servicio;

    public PedidoController(PedidoService servicio) {
        this.servicio = servicio;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PedidoRespuesta crear(@Valid @RequestBody CrearPedidoRequest datos) {
        return servicio.crear(datos);
    }

    @GetMapping
    public List<PedidoRespuesta> listar() {
        return servicio.listar();
    }

    @GetMapping("/{id}")
    public PedidoRespuesta buscar(@PathVariable long id) {
        return servicio.buscar(id);
    }

    @PutMapping("/{id}/conductor/{conductorId}")
    public PedidoRespuesta asignar(@PathVariable long id, @PathVariable long conductorId) {
        return servicio.asignar(id, conductorId);
    }

    @PutMapping("/{id}/entrega")
    // Transición explícita de estado vía PUT para mantener idempotencia del recurso
    public PedidoRespuesta entregar(@PathVariable long id) {
        return servicio.entregar(id);
    }
}
```

</details>

`pedidos-service/src/main/java/co/reparto/pedidos/error/ManejadorDeErrores.java`

```java
package co.reparto.pedidos.error;

import co.reparto.pedidos.pedido.PedidoNoAsignadoException;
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

    @ExceptionHandler(PedidoNoAsignadoException.class)
    public ProblemDetail pedidoNoAsignado(PedidoNoAsignadoException error) {
        // 409 Conflict expresa que la petición chocó contra el estado actual del recurso
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, error.getMessage());
    }

    @ExceptionHandler(ResourceAccessException.class)
    public ProblemDetail conductoresNoResponde(ResourceAccessException error) {
        ProblemDetail problema = ProblemDetail.forStatusAndDetail(HttpStatus.SERVICE_UNAVAILABLE,
                "conductores-service no responde; intenta de nuevo en unos segundos");
        problema.setTitle("Servicio no disponible");
        return problema;
    }
}
```

```salida
$ curl -s -X POST localhost:8081/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Marta Díaz","direccion":"Calle 26 # 68-35","valor":22000}'
{"id":3,"cliente":"Marta Díaz","direccion":"Calle 26 # 68-35","valor":22000,"estado":"CREADO","conductorId":null}

$ curl -s -X PUT localhost:8081/pedidos/3/entrega
{"detail":"El pedido 3 no está asignado a un conductor","status":409,"title":"Conflict"}

$ curl -s -X PUT localhost:8081/pedidos/3/conductor/1
{"id":3,"cliente":"Marta Díaz","direccion":"Calle 26 # 68-35","valor":22000,"estado":"ASIGNADO","conductorId":1}

$ curl -s -X PUT localhost:8081/pedidos/3/entrega
{"id":3,"cliente":"Marta Díaz","direccion":"Calle 26 # 68-35","valor":22000,"estado":"ENTREGADO","conductorId":1}

$ ./gradlew :pedidos-service:bootRun
2026-12-09T02:56:18.945-05:00  INFO 13107 --- [pedidos-service] [nio-8081-exec-1] c.r.pedidos.evento.RegistroDeEventos     : Ocurrió: PedidoCreado[pedidoId=3, cliente=Marta Díaz, direccion=Calle 26 # 68-35]
2026-12-09T02:56:19.692-05:00  INFO 13107 --- [pedidos-service] [nio-8081-exec-5] c.r.pedidos.evento.RegistroDeEventos     : Ocurrió: PedidoEntregado[pedidoId=3, conductorId=1]
```

Un pedido sin conductor no se puede entregar (409). Cada hecho que sí pasó dejó su línea `Ocurrió:` en el log.

#### Comprueba que funciona

1. Reinicia `pedidos-service` y crea un pedido. Debes ver: en el log, `Ocurrió: PedidoCreado[pedidoId=…, cliente=…, direccion=…]`.
2. Ejecuta `curl -s -X PUT localhost:8081/pedidos/<id>/entrega` sin haberlo asignado. Debes ver: `"status":409` y `no está asignado a un conductor`.
3. Asígnale el conductor 1 y repite la entrega. Debes ver: `"estado":"ENTREGADO"` y en el log `Ocurrió: PedidoEntregado[pedidoId=…, conductorId=1]`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Eventos de dominio», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si no aparece ninguna línea `Ocurrió:`, a `RegistroDeEventos` le falta `@Component` o a sus métodos `@EventListener`. Si la entrega sin asignar responde 500, falta el `@ExceptionHandler(PedidoNoAsignadoException.class)`.

### Tema 3: Publicar con Kafka desde pedidos-service · Aplicación · 25 min

#### Explicación

**Qué es:** **Apache Kafka** es un registro compartido donde los servicios escriben eventos en un **tópico** y otros los leen después, cada uno a su ritmo. Es como la cartelera de un edificio: quien publica pega el aviso y se va; los vecinos lo leen cuando pasan.

**Para qué sirve:** con `@EventListener` el evento no sale de `pedidos-service`. Con Kafka sale del proceso y queda guardado: si `notificaciones-service` está apagado, el evento lo espera en el tópico.

**Cómo se hace:** agregas `kafka` a `compose.yaml` y `spring-boot-starter-kafka` a pedidos, declaras el tópico `pedidos` con `NewTopic`, y un `PublicadorKafka` envía cada evento con `KafkaTemplate` después del commit (`@TransactionalEventListener`). El valor viaja como JSON y cada tipo de evento recibe un nombre corto con `spring.json.type.mapping`.

#### Ejemplos

```animacion
ms03-publicar-kafka
```

**Ejemplo 1 · Kafka en compose.yaml y el tópico**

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
    # Broker único en modo KRaft (sin ZooKeeper) para eventos asíncronos locales
    image: 'apache/kafka:4.1.1'
    ports:
      - '9092:9092'
```

```salida
$ docker compose up -d
 Container reparto-ms-postgres-pedidos-1 Running 
 Container reparto-ms-postgres-conductores-1 Running 
 Container reparto-ms-kafka-1 Creating 
 Container reparto-ms-kafka-1 Created 
 Container reparto-ms-kafka-1 Starting 
 Container reparto-ms-kafka-1 Started 
```

En `pedidos-service/build.gradle.kts` se agrega `implementation("org.springframework.boot:spring-boot-starter-kafka")`. El tópico se declara como un bean:

`pedidos-service/src/main/java/co/reparto/pedidos/evento/KafkaConfig.java`

```java
package co.reparto.pedidos.evento;

import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;

@Configuration
public class KafkaConfig {

    public static final String TOPICO_PEDIDOS = "pedidos";

    @Bean
    NewTopic pedidos() {
        // 3 particiones permiten paralelizar hasta 3 consumidores en el mismo grupo
        return TopicBuilder.name(TOPICO_PEDIDOS)
                .partitions(3)
                .replicas(1)
                .build();
    }
}
```

**Nombres que aparecen aquí por primera vez:**

- `@Bean`: lo que devuelve este método queda disponible para toda la aplicación.

**Ejemplo 2 · El publicador**

`RegistroDeEventos` se borra; lo reemplaza esta clase. La clave del mensaje es el id del pedido, para que todos los eventos de un mismo pedido queden en la misma partición y en orden.

`pedidos-service/src/main/java/co/reparto/pedidos/evento/PublicadorKafka.java`

```java
package co.reparto.pedidos.evento;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.support.SendResult;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class PublicadorKafka {

    private static final Logger log = LoggerFactory.getLogger(PublicadorKafka.class);

    private final KafkaTemplate<String, Object> kafka;

    public PublicadorKafka(KafkaTemplate<String, Object> kafka) {
        this.kafka = kafka;
    }

    // TransactionalEventListener garantiza publicar en Kafka solo tras commit exitoso en BD
    @TransactionalEventListener
    public void publicar(PedidoCreado evento) {
        enviar(evento.pedidoId(), evento);
    }

    @TransactionalEventListener
    public void publicar(PedidoEntregado evento) {
        enviar(evento.pedidoId(), evento);
    }

    private void enviar(long pedidoId, Object evento) {
        SendResult<String, Object> resultado = kafka.send(KafkaConfig.TOPICO_PEDIDOS, String.valueOf(pedidoId), evento)
                .join();
        log.info("Publicado en Kafka: {} (partición {}, offset {})", evento,
                resultado.getRecordMetadata().partition(), resultado.getRecordMetadata().offset());
    }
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

Reinicia `pedidos-service` y recorre la vida de un pedido:

```salida
$ curl -s -X POST localhost:8081/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Pedro Ruiz","direccion":"Carrera 15 # 93-60","valor":30000}'
{"id":4,"cliente":"Pedro Ruiz","direccion":"Carrera 15 # 93-60","valor":30000,"estado":"CREADO","conductorId":null}

$ curl -s -X PUT localhost:8081/pedidos/4/conductor/1
{"id":4,"cliente":"Pedro Ruiz","direccion":"Carrera 15 # 93-60","valor":30000,"estado":"ASIGNADO","conductorId":1}

$ curl -s -X PUT localhost:8081/pedidos/4/entrega
{"id":4,"cliente":"Pedro Ruiz","direccion":"Carrera 15 # 93-60","valor":30000,"estado":"ENTREGADO","conductorId":1}

$ ./gradlew :pedidos-service:bootRun
2026-12-09T02:57:26.002-05:00  INFO 18613 --- [pedidos-service] [nio-8081-exec-1] c.r.pedidos.evento.PublicadorKafka       : Publicado en Kafka: PedidoCreado[pedidoId=4, cliente=Pedro Ruiz, direccion=Carrera 15 # 93-60] (partición 1, offset 0)
2026-12-09T02:57:26.345-05:00  INFO 18613 --- [pedidos-service] [nio-8081-exec-4] c.r.pedidos.evento.PublicadorKafka       : Publicado en Kafka: PedidoEntregado[pedidoId=4, conductorId=1] (partición 1, offset 1)
```

**Ejemplo 3 · Mirar el tópico**

```salida
$ docker compose exec kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:9092 --describe --topic pedidos
Topic: pedidos	TopicId: N6hnDhBvTB-teHtX7h9KBw	PartitionCount: 3	ReplicationFactor: 1	Configs: min.insync.replicas=1
	Topic: pedidos	Partition: 0	Leader: 1	Replicas: 1	Isr: 1	Elr: 	LastKnownElr: 
	Topic: pedidos	Partition: 1	Leader: 1	Replicas: 1	Isr: 1	Elr: 	LastKnownElr: 
	Topic: pedidos	Partition: 2	Leader: 1	Replicas: 1	Isr: 1	Elr: 	LastKnownElr: 

$ docker compose exec kafka /opt/kafka/bin/kafka-console-consumer.sh --bootstrap-server localhost:9092 --topic pedidos --from-beginning --property print.key=true --timeout-ms 5000
4	{"pedidoId":4,"cliente":"Pedro Ruiz","direccion":"Carrera 15 # 93-60"}
4	{"pedidoId":4,"conductorId":1}
[2026-12-09 07:58:09,492] ERROR Error processing message, terminating consumer process:  (org.apache.kafka.tools.consumer.ConsoleConsumer)
org.apache.kafka.common.errors.TimeoutException: null
Processed a total of 2 messages
```

Los dos eventos del pedido 4 están guardados en Kafka, con la clave `4`, aunque todavía nadie los lea.

#### Comprueba que funciona

1. Reinicia `pedidos-service`, crea un pedido y mira su log. Debes ver: `Publicado en Kafka: PedidoCreado[…] (partición …, offset …)`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Publicar con Kafka desde pedidos-service», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el log repite `Bootstrap broker localhost:9092 (id: -1 rack: null isFenced: false) disconnected`, Kafka no está arriba: revisa `docker compose ps`. El `ERROR … TimeoutException` al final del consumidor de consola es normal: es `--timeout-ms` cerrándolo.

### Tema 4: Consumir en notificaciones-service · Aplicación · 25 min

#### Explicación

**Qué es:** `notificaciones-service` es el tercer servicio de `reparto-ms` (puerto 8083). No tiene API de negocio ni base de datos: solo escucha el tópico `pedidos` con **`@KafkaListener`** y avisa al cliente (aquí, con una línea en el log).

**Para qué sirve:** el aviso al cliente ya no depende de `pedidos-service`. Si notificaciones se cae, los pedidos se siguen creando; cuando vuelve, Kafka le entrega lo que se perdió, porque recuerda hasta dónde leyó su **grupo de consumidores**.

**Cómo se hace:** generas el servicio con start.spring.io (Web, Actuator y Kafka), lo agregas al `include` de la raíz, copias los records de los eventos a su propio paquete y escribes una clase con `@KafkaListener` y un método `@KafkaHandler` por tipo de evento. En su `application.yml`, `spring.json.type.mapping` une cada nombre corto con su record.

#### Ejemplos

```animacion
ms03-consumir
```

**Ejemplo 1 · El servicio nuevo**

Desde la raíz de `reparto-ms`:

```salida
$ curl -s https://start.spring.io/starter.zip -d type=gradle-project-kotlin -d language=java -d bootVersion=4.2.0 -d javaVersion=25 -d groupId=co.reparto -d artifactId=notificaciones-service -d name=notificaciones-service -d packageName=co.reparto.notificaciones -d baseDir=notificaciones-service -d dependencies=web,actuator,kafka -o notificaciones-service.zip && unzip -q notificaciones-service.zip && rm notificaciones-service.zip

$ rm -r notificaciones-service/gradlew notificaciones-service/gradlew.bat notificaciones-service/gradle notificaciones-service/settings.gradle.kts notificaciones-service/HELP.md notificaciones-service/src/main/resources/application.properties
```

**Nombres que aparecen aquí por primera vez:**

- `rm`: borra archivos; con `-r` borra carpetas enteras y no hay papelera.

En su `build.gradle.kts` quita las versiones de los dos plugins (como en el capítulo 0) y agrégalo a la raíz:

`settings.gradle.kts`

```kotlin
rootProject.name = "reparto-ms"

include("pedidos-service", "conductores-service", "notificaciones-service")
```

**Ejemplo 1 · Configuración de notificaciones-service**

`notificaciones-service/src/main/resources/application.yml`

```yaml
spring:
  application:
    name: notificaciones-service
  kafka:
    bootstrap-servers: localhost:9092
    consumer:
      # Lee desde el inicio del tópico si es un grupo nuevo sin offsets guardados
      auto-offset-reset: earliest
      value-deserializer: org.springframework.kafka.support.serializer.JacksonJsonDeserializer
      properties:
        # Traduce alias cortos de __TypeId__ a los DTOs locales del consumidor sin compartir JARs
        spring.json.type.mapping: pedidoCreado:co.reparto.notificaciones.evento.PedidoCreado,pedidoEntregado:co.reparto.notificaciones.evento.PedidoEntregado

server:
  port: 8083
```

`notificaciones-service` no importa clases de `pedidos-service`: tiene su copia de cada evento, con los campos que le interesan.

`notificaciones-service/src/main/java/co/reparto/notificaciones/evento/PedidoCreado.java`

```java
package co.reparto.notificaciones.evento;

public record PedidoCreado(long pedidoId, String cliente, String direccion) {
}
```

`notificaciones-service/src/main/java/co/reparto/notificaciones/evento/PedidoEntregado.java`

```java
package co.reparto.notificaciones.evento;

public record PedidoEntregado(long pedidoId, long conductorId) {
}
```

`notificaciones-service/src/main/java/co/reparto/notificaciones/NotificacionesListener.java`

```java
package co.reparto.notificaciones;

import co.reparto.notificaciones.evento.PedidoCreado;
import co.reparto.notificaciones.evento.PedidoEntregado;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaHandler;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
// Escucha el tópico compartiendo carga con cualquier otra réplica del grupo "notificaciones"
@KafkaListener(topics = "pedidos", groupId = "notificaciones")
public class NotificacionesListener {

    private static final Logger log = LoggerFactory.getLogger(NotificacionesListener.class);

    // Enruta mensajes deserializados según su tipo concreto sin if/instanceof manuales
    @KafkaHandler
    public void alCrear(PedidoCreado evento) {
        log.info("Aviso a {}: recibimos tu pedido {} para {}", evento.cliente(), evento.pedidoId(),
                evento.direccion());
    }

    @KafkaHandler
    public void alEntregar(PedidoEntregado evento) {
        log.info("Aviso: el pedido {} fue entregado por el conductor {}", evento.pedidoId(),
                evento.conductorId());
    }
}
```

```salida
$ ./gradlew :notificaciones-service:bootRun
2026-12-09T02:59:08.558-05:00  INFO 27170 --- [notificaciones-service] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8083 (http) with context path '/'
2026-12-09T02:59:08.909-05:00  INFO 27170 --- [notificaciones-service] [           main] c.r.n.NotificacionesServiceApplication   : Started NotificacionesServiceApplication in 3.782 seconds (process running for 4.263)
2026-12-09T02:59:09.342-05:00  INFO 27170 --- [notificaciones-service] [ntainer#0-0-C-1] o.s.k.l.KafkaMessageListenerContainer    : notificaciones: partitions assigned: [pedidos-0, pedidos-1, pedidos-2]
2026-12-09T02:59:09.474-05:00  INFO 27170 --- [notificaciones-service] [ntainer#0-0-C-1] c.r.n.NotificacionesListener             : Aviso a Sofía Pardo: recibimos tu pedido 5 para Calle 13 # 7-20
2026-12-09T02:59:09.475-05:00  INFO 27170 --- [notificaciones-service] [ntainer#0-0-C-1] c.r.n.NotificacionesListener             : Aviso a Pedro Ruiz: recibimos tu pedido 4 para Carrera 15 # 93-60
2026-12-09T02:59:09.475-05:00  INFO 27170 --- [notificaciones-service] [ntainer#0-0-C-1] c.r.n.NotificacionesListener             : Aviso: el pedido 4 fue entregado por el conductor 1
```

Al arrancar por primera vez leyó todo lo que ya había en el tópico (`auto-offset-reset: earliest`), incluidos los eventos del pedido 4 que se publicaron cuando este servicio ni existía.

**Ejemplo 3 · En vivo**

Con los tres servicios arriba:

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

`pedidos-service` respondió sin esperar a nadie; el aviso salió en el otro servicio.

#### Comprueba que funciona

1. Crea un pedido en `pedidos-service` y mira la terminal de notificaciones. Debes ver: `Aviso a <cliente>: recibimos tu pedido <id> para <dirección>`.
2. Detén notificaciones, crea otro pedido y vuelve a arrancarlo. Debes ver: el `Aviso a …` del pedido que se creó mientras estaba apagado.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Consumir en notificaciones-service», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si Gradle dice `project 'notificaciones-service' not found`, falta en el `include` de `settings.gradle.kts`. Si arranca pero no llega ningún aviso, revisa que `topics = "pedidos"` esté escrito igual que el tópico de `KafkaConfig`.

### Tema 5: El contrato del evento (JSON versionado) · Aplicación · 20 min

#### Explicación

**Qué es:** el **contrato del evento** es lo que de verdad viaja por Kafka: el nombre del tipo (la cabecera `__TypeId__`) y el JSON con sus campos. Es como el formato de una factura: quien la emite y quien la lee deben estar de acuerdo, aunque no compartan código.

**Para qué sirve:** productor y consumidor se despliegan por separado. Si pedidos renombra un campo, notificaciones se rompe sin que el compilador avise. Con un campo `version` y la regla de solo agregar campos (nunca quitar ni renombrar), los consumidores viejos siguen funcionando.

**Cómo se hace:** miras el mensaje con `print.headers=true`, agregas a `PedidoCreado` los campos `version` y `valor` en el productor, y compruebas que el consumidor, sin tocarlo, sigue leyendo.

#### Ejemplos

```animacion
ms03-contrato
```

**Ejemplo 1 · Lo que viaja**

```salida
$ docker compose exec kafka /opt/kafka/bin/kafka-console-consumer.sh --bootstrap-server localhost:9092 --topic pedidos --from-beginning --property print.key=true --property print.headers=true --timeout-ms 5000
__TypeId__:pedidoCreado	4	{"pedidoId":4,"cliente":"Pedro Ruiz","direccion":"Carrera 15 # 93-60"}
__TypeId__:pedidoEntregado	4	{"pedidoId":4,"conductorId":1}
[2026-12-09 07:57:43,907] ERROR Error processing message, terminating consumer process:  (org.apache.kafka.tools.consumer.ConsoleConsumer)
org.apache.kafka.common.errors.TimeoutException: null
Processed a total of 2 messages
```

El tipo viaja como `pedidoCreado`, no como `co.reparto.pedidos.evento.PedidoCreado`: el nombre corto de `spring.json.type.mapping` es parte del contrato y no ata al consumidor a los paquetes del productor.

**Ejemplo 2 · La versión 2 de PedidoCreado**

El productor agrega `version` y `valor`. En `PedidoService.crear`, el evento ahora se arma con `new PedidoCreado(pedido.getId(), pedido.getCliente(), pedido.getDireccion(), pedido.getValor())`.

`pedidos-service/src/main/java/co/reparto/pedidos/evento/PedidoCreado.java` <!-- c3-v2-2 -->

```java
package co.reparto.pedidos.evento;

// Contrato v2 aditivo: mantiene campos v1 y suma version y valor sin romper consumidores viejos
public record PedidoCreado(int version, long pedidoId, String cliente, String direccion, int valor) {

    public PedidoCreado(long pedidoId, String cliente, String direccion, int valor) {
        this(2, pedidoId, cliente, direccion, valor);
    }
}
```

Reinicia solo `pedidos-service`; notificaciones sigue con su record de tres campos:

```salida
$ curl -s -X POST localhost:8081/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Laura Mesa","direccion":"Carrera 50 # 10-12","valor":21000}'
{"id":7,"cliente":"Laura Mesa","direccion":"Carrera 50 # 10-12","valor":21000,"estado":"CREADO","conductorId":null}

$ docker compose exec kafka /opt/kafka/bin/kafka-console-consumer.sh --bootstrap-server localhost:9092 --topic pedidos --from-beginning --property print.headers=true --timeout-ms 5000 2>/dev/null | grep version
__TypeId__:pedidoCreado	{"version":2,"pedidoId":7,"cliente":"Laura Mesa","direccion":"Carrera 50 # 10-12","valor":21000}

$ ./gradlew :notificaciones-service:bootRun
2026-12-09T02:59:50.970-05:00  INFO 27170 --- [notificaciones-service] [ntainer#0-0-C-1] c.r.n.NotificacionesListener             : Aviso a Laura Mesa: recibimos tu pedido 7 para Carrera 50 # 10-12
```

El JSON nuevo trae `"version":2` y `"valor":21000`; el consumidor viejo ignora los campos que no conoce y sigue avisando. Agregar campos es un cambio compatible.

#### Comprueba que funciona

1. Mira el log de notificaciones (sin haberlo reiniciado). Debes ver: `Aviso a <cliente>: recibimos tu pedido <id> para <dirección>`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El contrato del evento (JSON versionado)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `__TypeId__` muestra el nombre completo de la clase, falta `spring.json.type.mapping` en el productor. Si pedidos no compila, quedó el `new PedidoCreado(...)` de tres argumentos en `PedidoService`.

### Tema 6: El error más común: el consumidor no conoce el tipo del mensaje · Aplicación · 15 min

#### Explicación

**Qué es:** el consumidor recibe un mensaje cuya cabecera dice `pedidoCreado` y no sabe a qué clase suya corresponde. El deserializador intenta tratar ese nombre como una clase de Java, no la acepta y falla antes de que tu método se ejecute.

**Para qué sirve:** es el error más frecuente al conectar dos servicios con JSON. Y es peligroso: el consumidor no avanza, vuelve a leer el mismo mensaje y falla otra vez, miles de veces por segundo, sin procesar nada de lo que viene detrás.

**Cómo se hace:** buscas en el log `is not in the trusted packages`, y pones en el consumidor `spring.json.type.mapping` con cada nombre corto y su record. Al reiniciar, el mensaje atascado se procesa.

#### Ejemplos

```animacion
ms03-tipo-desconocido
```

**Ejemplo 1 · El error**

El `application.yml` de notificaciones sin el bloque `properties`:

`notificaciones-service/src/main/resources/application.yml`

```yaml
spring:
  application:
    name: notificaciones-service
  kafka:
    bootstrap-servers: localhost:9092
    consumer:
      auto-offset-reset: earliest
      # Sin type.mapping, Jackson rechaza el alias "pedidoCreado" por seguridad de paquetes
      value-deserializer: org.springframework.kafka.support.serializer.JacksonJsonDeserializer

server:
  port: 8083
```

Reinícialo y crea un pedido:

```salida
$ curl -s -X POST localhost:8081/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Diego Rojas","direccion":"Calle 45 # 13-40","valor":19000}'
{"id":8,"cliente":"Diego Rojas","direccion":"Calle 45 # 13-40","valor":19000,"estado":"CREADO","conductorId":null}

$ ./gradlew :notificaciones-service:bootRun
2026-12-09T03:00:45.072-05:00 ERROR 1522 --- [notificaciones-service] [ntainer#0-0-C-1] o.s.k.l.KafkaMessageListenerContainer    : Consumer exception
java.lang.IllegalStateException: This error handler cannot process 'SerializationException's directly; please consider configuring an 'ErrorHandlingDeserializer' in the value and/or key deserializer
Caused by: org.apache.kafka.common.errors.RecordDeserializationException: Error deserializing VALUE for partition pedidos-0 at offset 2. If needed, please seek past the record to continue consumption.
Caused by: java.lang.IllegalArgumentException: The class 'pedidoCreado' is not in the trusted packages: [java.util, java.lang]. If you believe this class is safe to deserialize, add its package via the 'spring.json.trusted.packages' property or the 'addTrustedPackages()' method. Trusting all packages with '*' allows any type on the classpath to be deserialized, so list the specific packages you need instead.
```

`pedidos-service` respondió bien, pero el aviso nunca salió. En el laboratorio, `Consumer exception` se repitió más de 6000 veces en cuatro segundos: detén el servicio con Ctrl+C.

**Ejemplo 2 · El arreglo**

Vuelve al `application.yml` del tema 4:

`notificaciones-service/src/main/resources/application.yml`

```yaml
spring:
  application:
    name: notificaciones-service
  kafka:
    bootstrap-servers: localhost:9092
    consumer:
      auto-offset-reset: earliest
      value-deserializer: org.springframework.kafka.support.serializer.JacksonJsonDeserializer
      properties:
        # Mapea explícitamente los alias seguros para destrabar el consumo del offset atascado
        spring.json.type.mapping: pedidoCreado:co.reparto.notificaciones.evento.PedidoCreado,pedidoEntregado:co.reparto.notificaciones.evento.PedidoEntregado

server:
  port: 8083
```

```salida
$ ./gradlew :notificaciones-service:bootRun
2026-12-09T03:01:09.627-05:00  INFO 3726 --- [notificaciones-service] [ntainer#0-0-C-1] o.s.k.l.KafkaMessageListenerContainer    : notificaciones: partitions assigned: [pedidos-0, pedidos-1, pedidos-2]
2026-12-09T03:01:09.798-05:00  INFO 3726 --- [notificaciones-service] [ntainer#0-0-C-1] c.r.n.NotificacionesListener             : Aviso a Diego Rojas: recibimos tu pedido 8 para Calle 45 # 13-40
```

El pedido 8, que estaba atascado, recibe su aviso: Kafka lo guardó hasta que el consumidor supo leerlo.

#### Comprueba que funciona

1. Quita el bloque `properties` del consumidor, reinicia notificaciones y crea un pedido. Debes ver: `The class 'pedidoCreado' is not in the trusted packages: [java.util, java.lang]`.
2. Detén notificaciones, restaura `spring.json.type.mapping` y arráncalo. Debes ver: `Aviso a <cliente>: recibimos tu pedido <id> …` para el pedido que se había quedado sin aviso.

**Rompe y comprueba · 2 min:** quita el bloque `properties` del consumidor (ahí está `spring.json.type.mapping`), reinicia notificaciones y crea un pedido. Verás el rechazo de deserialización de `pedidoCreado`; restáurala para que notificaciones vuelva a consumir eventos.

**Si no ves eso:** si después del arreglo sigue el error, el nombre corto del consumidor no es igual al del productor (`pedidoCreado`, con la misma mayúscula) o la clase de la derecha no existe en `co.reparto.notificaciones.evento`.

### Tema 7: Schema Registry: eventos que no rompen consumidores · Experto · 45 min

#### Explicación

Un evento de Kafka es solo bytes: si el productor cambia su forma, los consumidores fallan al leerlo, quizá horas después. Un **Schema Registry** guarda cada versión del esquema (Avro, Protobuf o JSON Schema) y **rechaza** las incompatibles antes de publicarlas.

Con compatibilidad **BACKWARD** (la habitual) el consumidor nuevo puede leer datos viejos: se pueden agregar campos **con valor por defecto**, no obligatorios. Aquí usas Redpanda, que habla el protocolo de Kafka e incluye el registro.

#### Ejemplos

```animacion
msx-schema
```

**Preparación**

```bash
mkdir -p ~/ms-extra/schema && cd ~/ms-extra/schema
docker run -d --name rp -p 8081:8081 docker.redpanda.com/redpandadata/redpanda:v25.3.1 redpanda start --mode dev-container --smp 1
sleep 20
```

Crea tres versiones del esquema y envíalas:

```bash
mk(){ python3 -c 'import json,sys;print(json.dumps({"schema":json.dumps({"type":"record","name":"Pedido","fields":json.loads(sys.argv[1])})}))' "$1" > $2; }
mk '[{"name":"id","type":"long"}]' v1.json
mk '[{"name":"id","type":"long"},{"name":"nota","type":"string","default":""}]' v2.json
mk '[{"name":"id","type":"long"},{"name":"total","type":"long"}]' v3.json
for f in v1 v2 v3; do curl -s -X POST localhost:8081/subjects/pedidos-value/versions -H 'Content-Type: application/vnd.schemaregistry.v1+json' -d @$f.json | cut -c1-120; echo; done
curl -s localhost:8081/subjects/pedidos-value/versions
```

```salida
{"id":1}
{"id":2}
{"error_code":409,"message":"Schema being registered is incompatible ...
[1,2]
```

Al terminar: `docker rm -f rp`.

#### Comprueba que funciona

1. Quedan las versiones `[1,2]`: la incompatible nunca entró.
2. **Rompe y comprueba · 3 min:** lee el mensaje de `v3`: `READER_FIELD_MISSING_DEFAULT_VALUE`. Añade `"default":0` a `total` y se acepta como versión 3.

**Si no ves eso:** `Connection refused`: Redpanda aún está arrancando; espera y repite.

## Autoevaluación del capítulo

```practica
id: ms3-async
pregunta: La comunicación asíncrona con eventos permite que el productor...
opciones:
- Espere a todos los consumidores
- [x] Publique el evento y siga, sin saber ni esperar quién lo procesa
- Llame uno por uno a los demás
- Acceda a sus bases de datos
pista: Desacople en el tiempo y en el conocimiento.
paso: El productor publica "pasó esto" en un bus o topic.
paso: Sigue su trabajo; los consumidores reaccionan a su ritmo.
```

```practica
id: ms3-eventual
pregunta: Con eventos, los datos entre servicios quedan en consistencia...
opciones:
- Inmediata y fuerte
- [x] Eventual: se ponen al día en poco tiempo, no al instante
- Nunca consistente
- Solo en la BD
pista: El consumidor procesa el evento un momento después.
paso: El evento viaja y se procesa con una pequeña demora.
paso: Por eso los datos quedan consistentes "eventualmente", no al instante.
```
