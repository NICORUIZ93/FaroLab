# Módulo 10: Consumidores idempotentes y deduplicación transaccional

**Objetivo:** que `pagos-service` cobre **una sola vez** cada pedido aunque Kafka le entregue el mismo evento varias veces o la red se corte hablando con la pasarela de pago.

**Para practicar:** el proyecto `reparto-ms` como quedó en el capítulo 9, con Docker encendido, `curl` y `python3`. Cada servicio corre en su propia terminal; al cambiar su código lo detienes con Ctrl+C y lo vuelves a arrancar.

**Vienes de:** [Módulo 9: Patrón Transactional Outbox y Debezium CDC](/curso/spring-microservices/9).

**Sigues con:** [Módulo 11: Patrón Saga y acciones compensatorias](/curso/spring-microservices/11).

## Aprende construyendo

### Tema 1: Dónde estamos · Experto · 30 min

#### Explicación

El outbox del capítulo 9 garantiza que cada evento llega **al menos una vez** (*at-least-once*). A veces llega dos: viste a Ana recibir su aviso repetido al reiniciar Connect. Un aviso doble molesta; un cobro doble es dinero.

Ahora nace `pagos-service`, que cobra cada `PedidoCreado`. Primero lo escribirás sin protección, para ver el fallo con tus propios datos. Un consumidor **idempotente** es el que puede recibir el mismo evento varias veces y producir el efecto una sola.

#### Ejemplos

```animacion
ms10-donde-estamos
```

**Ejemplo 1 · Crear `pagos-service` sin protección**

En `settings.gradle.kts`, agrega `"pagos-service"` a la línea `include(...)`. En `compose.yaml`, su propia base de datos:

```yaml
  postgres-pagos:
    image: 'postgres:17-alpine'
    environment:
      - 'POSTGRES_DB=pagos'
      - 'POSTGRES_USER=pagos'
      - 'POSTGRES_PASSWORD=pagos'
    ports:
      - '5435:5432'
```

`pagos-service/build.gradle.kts`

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
	implementation("org.springframework.boot:spring-boot-starter-jackson")
	implementation("org.springframework.boot:spring-boot-starter-flyway")
	implementation("org.springframework.boot:spring-boot-starter-jdbc")
	implementation("org.springframework.boot:spring-boot-starter-kafka")
	implementation("org.flywaydb:flyway-database-postgresql")
	runtimeOnly("org.postgresql:postgresql")
	testImplementation("org.springframework.boot:spring-boot-starter-flyway-test")
	testImplementation("org.springframework.boot:spring-boot-starter-jdbc-test")
	testImplementation("org.springframework.boot:spring-boot-starter-kafka-test")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.withType<Test> {
	useJUnitPlatform()
	testLogging {
		events("passed", "failed")
		exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.SHORT
	}
}
```

`pagos-service/src/main/resources/application.yml`

```yaml
spring:
  application:
    name: pagos-service
  datasource:
    url: jdbc:postgresql://localhost:5435/pagos
    username: pagos
    password: pagos
  kafka:
    bootstrap-servers: localhost:9092
    consumer:
      group-id: pagos
      auto-offset-reset: earliest
```

`pagos-service/src/main/resources/db/migration/V1__crear_pagos.sql`

```sql
CREATE TABLE pagos (
    id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    pedido_id bigint      NOT NULL,
    valor     int         NOT NULL,
    cobrado_en timestamptz NOT NULL DEFAULT now()
);
```

Además de la clase principal con `@SpringBootApplication` en el paquete `co.reparto.pagos`, son tres archivos:

`pagos-service/src/main/java/co/reparto/pagos/PedidoCreado.java`

```java
package co.reparto.pagos;

/** Solo los campos que pagos necesita; el resto del JSON se ignora. */
public record PedidoCreado(long pedidoId, int valor) {
}
```

`pagos-service/src/main/java/co/reparto/pagos/PagosListener.java`

```java
package co.reparto.pagos;

import java.nio.charset.StandardCharsets;
import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

@Component
public class PagosListener {

    private final PagosService pagos;
    private final JsonMapper json;

    public PagosListener(PagosService pagos, JsonMapper json) {
        this.pagos = pagos;
        this.json = json;
    }

    @KafkaListener(topics = "pedidos")
    public void recibir(ConsumerRecord<String, String> mensaje) {
        // Debezium pone el tipo y el id del evento en las cabeceras
        if (!"pedidoCreado".equals(cabecera(mensaje, "__TypeId__"))) {
            return;
        }
        PedidoCreado evento = json.readValue(mensaje.value(), PedidoCreado.class);
        pagos.cobrar(evento.pedidoId(), evento.valor());
    }

    private static String cabecera(ConsumerRecord<?, ?> mensaje, String nombre) {
        var cabecera = mensaje.headers().lastHeader(nombre);
        return cabecera == null ? null : new String(cabecera.value(), StandardCharsets.UTF_8);
    }
}
```

`pagos-service/src/main/java/co/reparto/pagos/PagosService.java`

```java
package co.reparto.pagos;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

@Service
public class PagosService {

    private static final Logger log = LoggerFactory.getLogger(PagosService.class);

    private final JdbcClient jdbc;

    public PagosService(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public void cobrar(long pedidoId, int valor) {
        jdbc.sql("INSERT INTO pagos (pedido_id, valor) VALUES (?, ?)")
                .params(pedidoId, valor)
                .update();
        log.info("Cobrado el pedido {} por {}", pedidoId, valor);
    }
}
```

**Ejemplo 2 · Cobra dos pedidos**

Empieza limpio para que tus números coincidan: esto borra los datos de los capítulos anteriores. Luego arranca los tres servicios, cada uno en su terminal:

```bash
docker compose down -v && docker compose up -d
./gradlew :auth-service:bootRun       # terminal 1
./gradlew :pedidos-service:bootRun    # terminal 2
./gradlew :pagos-service:bootRun      # terminal 3
```

Registra otra vez el conector y pide el token (dura 5 minutos):

```bash
curl -s -X POST localhost:8085/connectors -H 'Content-Type: application/json' -d @pedidos-outbox.json
```

Si `curl` no logra conectar, Connect todavía está arrancando: espera unos segundos y repítelo.

```bash
token() {
  curl -s -u "$1:clave-$1" -d grant_type=client_credentials -d "scope=$2" localhost:9000/oauth2/token |
    python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])'
}
ANA=$(token ana 'pedidos:read pedidos:write')
```

Crea dos pedidos:

```salida
$ curl -s -X POST localhost:8081/pedidos -H "Authorization: Bearer $ANA" -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}' -w ' -> %{http_code} en %{time_total}s\n'
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","conductorId":null,"conductor":null} -> 201 en 0.260160s

$ curl -s -X POST localhost:8081/pedidos -H "Authorization: Bearer $ANA" -H 'Content-Type: application/json' -d '{"cliente":"Luis Peña","direccion":"Calle 80 # 15-20","valor":18000}' -w ' -> %{http_code} en %{time_total}s\n'
{"id":2,"cliente":"Luis Peña","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","conductorId":null,"conductor":null} -> 201 en 0.012872s
```

```salida
$ ./gradlew :pagos-service:bootRun
23:47:16 INFO Cobrado el pedido 2 por 18000
23:47:16 INFO Cobrado el pedido 1 por 18000
```

**Ejemplo 3 · Entrega los mismos eventos otra vez**

Kafka guarda para cada grupo de consumidores hasta dónde leyó: el *offset*. Detén `pagos-service` (Ctrl+C) y devuelve el grupo `pagos` al principio. Así reproduces, a voluntad, una reentrega:

```bash
docker compose exec -T kafka /opt/kafka/bin/kafka-consumer-groups.sh \
  --bootstrap-server kafka:19092 --group pagos --topic pedidos \
  --reset-offsets --to-earliest --execute
```

Arráncalo de nuevo y mira la tabla:

```bash
docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "SELECT pedido_id, valor FROM pagos ORDER BY id"
```

Antes de reentregar y después:

```salida
$ docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "SELECT pedido_id, valor FROM pagos ORDER BY id"
 pedido_id | valor
-----------+-------
         2 | 18000
         1 | 18000
(2 rows)

$ docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "SELECT pedido_id, valor FROM pagos ORDER BY id"
 pedido_id | valor
-----------+-------
         2 | 18000
         1 | 18000
         2 | 18000
         1 | 18000
(4 rows)
```

Cuatro cobros para dos pedidos. No hubo ningún error: el código hizo exactamente lo que dice.

#### Comprueba que funciona

1. Cuenta las filas de `pagos` antes y después de reentregar. Debes ver: el doble.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el comando de offsets responde que el grupo está activo (`Stable`), `pagos-service` sigue corriendo: deténlo y espera unos segundos.

### Tema 2: Diseñar la tabla `eventos_procesados` y restricción `PRIMARY KEY` · Experto · 25 min

#### Explicación

Para no repetir hay que recordar. Cada evento trae un identificador propio: Debezium pone en la cabecera `id` el `id` de la fila del outbox. Si reenvía el evento, el `id` es el mismo.

No confundas `eventId` con `pedidoId`: un pedido genera varios eventos distintos (creado, entregado), pero cada reentrega de uno de ellos repite su `id`.

La tabla tiene ese `id` como **clave primaria**, y `ON CONFLICT DO NOTHING` convierte el repetido en «0 filas» en vez de un error.

#### Ejemplos

```animacion
ms10-tabla
```

**Ejemplo 1 · La migración**

`pagos-service/src/main/resources/db/migration/V2__crear_eventos_procesados.sql`

```sql
CREATE TABLE eventos_procesados (
    event_id     uuid        PRIMARY KEY,
    procesado_en timestamptz NOT NULL DEFAULT now()
);
```

Reinicia `pagos-service` y apunta dos veces el mismo identificador a mano:

```salida
$ docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "INSERT INTO eventos_procesados (event_id) VALUES ('11111111-1111-1111-1111-111111111111') ON CONFLICT DO NOTHING"
INSERT 0 1

$ docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "INSERT INTO eventos_procesados (event_id) VALUES ('11111111-1111-1111-1111-111111111111') ON CONFLICT DO NOTHING"
INSERT 0 0
```

`INSERT 0 1`: entró una fila. `INSERT 0 0`: ya estaba.

**Ejemplo 2 · Dos a la vez**

El caso difícil es que dos procesos apunten el mismo evento **al mismo tiempo**. La sesión A apunta y tarda 5 segundos en confirmar; la sesión B intenta lo mismo un segundo después:

```bash
docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "DELETE FROM eventos_procesados"
ID="INSERT INTO eventos_procesados (event_id) VALUES ('11111111-1111-1111-1111-111111111111') ON CONFLICT DO NOTHING"
(docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "BEGIN" -c "$ID" -c "SELECT pg_sleep(5)" -c "COMMIT" | sed 's/^/A| /') &
sleep 1
docker compose exec -T postgres-pagos psql -U pagos -d pagos -c '\timing on' -c "$ID" | sed 's/^/B| /'
wait
```

```salida
A| BEGIN
A| INSERT 0 1
A| COMMIT
B| INSERT 0 0
B| Time: 3996.653 ms (00:03.997)
```

B esperó casi 4 segundos a que A confirmara y después recibió `0`. La base de datos decide quién gana, sin código tuyo. Si A hubiera hecho `ROLLBACK`, B habría insertado.

#### Comprueba que funciona

1. Ejecuta las dos sesiones. Debes ver: un `INSERT 0 1` en A y un `INSERT 0 0` en B.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Diseñar la tabla `eventos_procesados` y restricción `PRIMARY KEY`», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si B también inserta, `event_id` no quedó como `PRIMARY KEY`: compruébalo con `\d eventos_procesados`.

### Tema 3: Deduplicación y efecto de negocio en la misma transacción `@Transactional` · Experto · 30 min

#### Explicación

Ahora el servicio hace dos cosas: apuntar el evento y cobrar. Las dos van en **una transacción**. Si el cobro falla, el apunte también se deshace y el siguiente intento empieza de cero.

Sin esa unión ocurre algo peor que cobrar doble: el evento queda apuntado, el cobro no existe y cada reintento lo descarta por «repetido». El pedido no se cobra nunca.

#### Ejemplos

```animacion
ms10-transaccion
```

**Ejemplo 1 · El servicio protegido**

`pagos-service/src/main/java/co/reparto/pagos/PagosService.java`

```java
package co.reparto.pagos;

import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PagosService {

    private static final Logger log = LoggerFactory.getLogger(PagosService.class);

    private final JdbcClient jdbc;
    private final Counter duplicados;

    public PagosService(JdbcClient jdbc, MeterRegistry registro) {
        this.jdbc = jdbc;
        this.duplicados = registro.counter("reparto.eventos.duplicados");
    }

    @Transactional
    public void cobrar(UUID eventId, long pedidoId, int valor) {
        // 1. Apuntar el evento. Si ya estaba, la base de datos inserta 0 filas
        int nuevas = jdbc.sql("INSERT INTO eventos_procesados (event_id) VALUES (?) ON CONFLICT DO NOTHING")
                .param(eventId)
                .update();
        if (nuevas == 0) {
            duplicados.increment();
            log.info("Evento repetido del pedido {}: no se cobra otra vez", pedidoId);
            return;
        }
        // 2. El efecto, en la MISMA transacción que el apunte
        jdbc.sql("INSERT INTO pagos (pedido_id, valor) VALUES (?, ?)")
                .params(pedidoId, valor)
                .update();
        log.info("Cobrado el pedido {} por {}", pedidoId, valor);
    }
}
```

En `PagosListener`, lee el `id` de la cabecera y pásalo (agrega `import java.util.UUID;`):

```java
        UUID eventId = UUID.fromString(cabecera(mensaje, "id"));
        pagos.cobrar(eventId, evento.pedidoId(), evento.valor());
```

`micrometer` necesita Actuator, y para consultar la métrica hace falta un puerto web. En `build.gradle.kts`:

```kotlin
    implementation("org.springframework.boot:spring-boot-starter-actuator")
    implementation("org.springframework.boot:spring-boot-starter-webmvc")
```

Y en `application.yml`, junto a `spring:`:

```yaml
server:
  port: 8084
management:
  endpoints:
    web:
      exposure:
        include: health,metrics
```

**Ejemplo 2 · Quita `@Transactional` y provoca un fallo**

Borra la anotación `@Transactional` y empieza limpio otra vez (los mismos pasos del tema 1). Antes de crear el pedido, obliga a que todo `INSERT` en `pagos` falle:

```salida
$ docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "ALTER TABLE pagos ADD CONSTRAINT fallo_de_prueba CHECK (valor < 0) NOT VALID"
ALTER TABLE
```

Crea el pedido de Ana. Kafka reintenta solo y el primer reintento ya lo da por hecho:

```salida
$ ./gradlew :pagos-service:bootRun
23:53:09 INFO Evento repetido del pedido 1: no se cobra otra vez
```

```salida
$ docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "SELECT (SELECT count(*) FROM eventos_procesados) AS eventos, (SELECT count(*) FROM pagos) AS pagos"
 eventos | pagos
---------+-------
       1 |     0
(1 row)
```

Un evento apuntado, cero cobros. Quita el fallo, detén `pagos-service`, reentrega con el comando de offsets y arráncalo:

```salida
$ docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "ALTER TABLE pagos DROP CONSTRAINT fallo_de_prueba"
ALTER TABLE
```

```salida
$ ./gradlew :pagos-service:bootRun
23:53:31 INFO Evento repetido del pedido 1: no se cobra otra vez
```

El dinero se perdió en silencio: el sistema cree que ya cobró.

**Ejemplo 3 · La misma prueba con `@Transactional`**

Repón la anotación, empieza limpio y repite el fallo:

```salida
$ ./gradlew :pagos-service:bootRun
23:55:15 ERROR Backoff FixedBackOffExecution[interval=0, currentAttempts=10, maxAttempts=9] exhausted for pedidos-0@0
```

```salida
$ docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "SELECT (SELECT count(*) FROM eventos_procesados) AS eventos, (SELECT count(*) FROM pagos) AS pagos"
 eventos | pagos
---------+-------
       0 |     0
(1 row)
```

Cero y cero: nada quedó a medias. Mira la primera línea: por defecto, Spring Kafka intenta 10 veces **sin espera** y luego salta el mensaje. El capítulo 12 lo enviará a un tópico de errores. Aquí, quita el fallo y reentrega:

```salida
$ docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "ALTER TABLE pagos DROP CONSTRAINT fallo_de_prueba"
ALTER TABLE
```

```salida
$ ./gradlew :pagos-service:bootRun
23:55:33 INFO Cobrado el pedido 1 por 18000
```

```salida
$ docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "SELECT (SELECT count(*) FROM eventos_procesados) AS eventos, (SELECT count(*) FROM pagos) AS pagos"
 eventos | pagos
---------+-------
       1 |     1
(1 row)
```

#### Comprueba que funciona

1. Con `@Transactional` y el fallo puesto, las dos cuentas dan 0. Al quitarlo y reentregar, las dos dan 1.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Deduplicación y efecto de negocio en la misma transacción `@Transactional`», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si queda el apunte sin cobro, falta la anotación o importaste otra: debe ser `org.springframework.transaction.annotation.Transactional`.

### Tema 4: Prueba en caliente: la misma entrega dos veces y una prueba automática · Experto · 25 min

#### Explicación

Repite el experimento del tema 1 con el servicio protegido. La reentrega llega igual, porque eso no lo puedes impedir; lo que cambia es que ya no tiene efecto.

Kafka entrega los eventos de un pedido en orden a un solo consumidor, así que dos copias simultáneas son raras: ocurren, por ejemplo, cuando el grupo se reorganiza y el consumidor anterior aún no terminó. Para ese caso sirve una prueba automática con hilos.

#### Ejemplos

```animacion
ms10-entrega
```

**Ejemplo 1 · Reentrega con protección**

Empieza limpio, crea los pedidos de Ana y Luis, detén `pagos-service`, devuelve los offsets y arráncalo:

```salida
$ ./gradlew :pagos-service:bootRun
23:57:34 INFO Evento repetido del pedido 2: no se cobra otra vez
23:57:34 INFO Evento repetido del pedido 1: no se cobra otra vez
```

```salida
$ docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "SELECT (SELECT count(*) FROM eventos_procesados) AS eventos, (SELECT count(*) FROM pagos) AS pagos"
 eventos | pagos
---------+-------
       2 |     2
(1 row)

$ curl -s localhost:8084/actuator/metrics/reparto.eventos.duplicados
{"availableTags":[],"measurements":[{"statistic":"COUNT","value":2.0}],"name":"reparto.eventos.duplicados"}
```

Dos eventos, dos pagos, y la métrica `reparto.eventos.duplicados` cuenta las dos reentregas. No respondas con un error ante un repetido: provocarías reintentos de algo que ya está resuelto.

**Ejemplo 2 · Ocho entregas a la vez**

Agrega a las dependencias de prueba de `build.gradle.kts`:

```kotlin
    testImplementation("org.testcontainers:testcontainers-postgresql")
    testImplementation("org.testcontainers:testcontainers-junit-jupiter")
    testImplementation("org.springframework.boot:spring-boot-testcontainers")
```

Borra la prueba `contextLoads` generada y crea esta:

`pagos-service/src/test/java/co/reparto/pagos/PagosIdempotentesTest.java`

<details>
<summary>Red de seguridad: ver código completo (50 líneas)</summary>

```java
package co.reparto.pagos;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

// Sin listener de Kafka: aquí solo se prueba el servicio contra un PostgreSQL real
@SpringBootTest(properties = "spring.kafka.listener.auto-startup=false")
@Testcontainers
class PagosIdempotentesTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17-alpine");

    @Autowired PagosService pagos;
    @Autowired JdbcClient jdbc;

    @Test
    void ochoEntregasSimultaneasDelMismoEventoCobranUnaVez() throws Exception {
        UUID eventId = UUID.randomUUID();
        var entregas = new ArrayList<Callable<Void>>();
        for (int i = 0; i < 8; i++) {
            entregas.add(() -> {
                pagos.cobrar(eventId, 77, 18000);
                return null;
            });
        }

        try (var hilos = Executors.newFixedThreadPool(8)) {
            for (var resultado : hilos.invokeAll(entregas)) {
                resultado.get(); // ningún hilo debe terminar en error
            }
        }

        assertThat(jdbc.sql("SELECT count(*) FROM pagos WHERE pedido_id = 77")
                .query(Integer.class).single()).isEqualTo(1);
    }
}
```

</details>

```bash
./gradlew :pagos-service:test
```

```salida
$ ./gradlew :pagos-service:test
PagosIdempotentesTest > ochoEntregasSimultaneasDelMismoEventoCobranUnaVez() PASSED
BUILD SUCCESSFUL
```

Comprueba que la prueba sirve: cambia `if (nuevas == 0) {` por `if (nuevas == 0 && false) {` y ejecútala otra vez:

```salida
$ ./gradlew :pagos-service:test
PagosIdempotentesTest > ochoEntregasSimultaneasDelMismoEventoCobranUnaVez() FAILED
    org.opentest4j.AssertionFailedError at PagosIdempotentesTest.java:48
1 test completed, 1 failed
```

Falla, como debe. Deja el `if` como estaba.

#### Comprueba que funciona

1. La prueba pasa con el `if` original y falla sin él.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Prueba en caliente: la misma entrega dos veces y una prueba automática», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si falla al arrancar con un error de Docker, Docker no está encendido: la prueba levanta un PostgreSQL real.

### Tema 5: Claves de idempotencia (`Idempotency-Key`) hacia pasarelas externas · Experto · 35 min

#### Explicación

El dinero real lo mueve una **pasarela** externa, y tu `ROLLBACK` no la alcanza. Si cobra y la conexión se corta antes de responder, para ti falló; para ella, no. Al reintentar, cobra otra vez.

La solución la pone la pasarela: envías una cabecera `Idempotency-Key` con un valor que sea **igual en cada reintento**. Si ya vio esa clave, devuelve el recibo original sin cobrar. Aquí es `pedido-1`, porque cada pedido se cobra una vez.

#### Ejemplos

```animacion
ms10-pasarela
```

**Ejemplo 1 · Una pasarela de mentira**

Guárdala en la raíz de `reparto-ms`. Imita lo único que importa: recordar claves, y cortar la conexión después de cobrar.

`pasarela.py`

<details>
<summary>Red de seguridad: ver código completo (56 líneas)</summary>

```python
# Pasarela de pagos de mentira, para el ejercicio: python3 pasarela.py
# Arranca con FALLAR=1 para que cobre la primera vez pero corte antes de responder
import json, os, sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

cargos = []          # todo lo que se le ha cobrado al cliente
por_clave = {}       # Idempotency-Key -> recibo ya entregado
fallos = int(os.environ.get('FALLAR', '0'))

class Pasarela(BaseHTTPRequestHandler):
    def do_POST(self):
        global fallos
        datos = json.loads(self.leer())
        clave = self.headers.get('Idempotency-Key')
        if clave in por_clave:
            print(f'clave repetida {clave}: devuelvo el recibo {por_clave[clave]["recibo"]}, no cobro')
            return self.responder(por_clave[clave])
        recibo = {'recibo': f'R-{len(cargos) + 1}'}
        cargos.append({**datos, **recibo, 'clave': clave})
        if clave:
            por_clave[clave] = recibo
        print(f'COBRADO {datos} clave={clave} -> {recibo["recibo"]}')
        if fallos > 0:
            fallos -= 1
            print('...y se corta la conexion antes de responder')
            self.close_connection = True
            return
        self.responder(recibo)

    def leer(self):
        # Spring puede mandar el JSON de una vez o por trozos (chunked)
        if self.headers.get('Content-Length'):
            return self.rfile.read(int(self.headers['Content-Length']))
        cuerpo = b''
        while tam := int(self.rfile.readline().strip(), 16):
            cuerpo += self.rfile.read(tam)
            self.rfile.readline()
        self.rfile.readline()
        return cuerpo

    def do_GET(self):
        self.responder(cargos)

    def responder(self, cuerpo):
        datos = json.dumps(cuerpo).encode()
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(datos)))
        self.end_headers()
        self.wfile.write(datos)

    def log_message(self, *args):
        pass

sys.stdout.reconfigure(line_buffering=True)
ThreadingHTTPServer(('localhost', 8099), Pasarela).serve_forever()
```

</details>

**Ejemplo 2 · El cliente y el servicio**

En `build.gradle.kts`:

```kotlin
    implementation("org.springframework.boot:spring-boot-starter-restclient")
```

En `application.yml`, la dirección y unos límites de tiempo para no esperar para siempre:

```yaml
pasarela:
  url: http://localhost:8099
spring:
  http:
    clients:
      connect-timeout: 1s
      read-timeout: 3s
```

Agrega esas claves de `spring:` dentro del bloque que ya tienes.

`pagos-service/src/main/resources/db/migration/V3__recibo_de_la_pasarela.sql`

```sql
ALTER TABLE pagos ADD COLUMN recibo text;
```

`pagos-service/src/main/java/co/reparto/pagos/PasarelaClient.java`

```java
package co.reparto.pagos;

import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class PasarelaClient {

    private final RestClient http;

    public PasarelaClient(RestClient.Builder builder, @Value("${pasarela.url}") String url) {
        this.http = builder.baseUrl(url).build();
    }

    public String cobrar(long pedidoId, int valor) {
        return http.post()
                .uri("/cargos")
                // La misma clave en cada reintento del mismo pedido
                .header("Idempotency-Key", "pedido-" + pedidoId)
                .body(Map.of("pedidoId", pedidoId, "valor", valor))
                .retrieve()
                .body(Recibo.class)
                .recibo();
    }

    record Recibo(String recibo) {
    }
}
```

`pagos-service/src/main/java/co/reparto/pagos/PagosService.java`

<details>
<summary>Red de seguridad: ver código completo (46 líneas)</summary>

```java
package co.reparto.pagos;

import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PagosService {

    private static final Logger log = LoggerFactory.getLogger(PagosService.class);

    private final JdbcClient jdbc;
    private final Counter duplicados;
    private final PasarelaClient pasarela;

    public PagosService(JdbcClient jdbc, MeterRegistry registro, PasarelaClient pasarela) {
        this.jdbc = jdbc;
        this.pasarela = pasarela;
        this.duplicados = registro.counter("reparto.eventos.duplicados");
    }

    @Transactional
    public void cobrar(UUID eventId, long pedidoId, int valor) {
        // 1. Apuntar el evento. Si ya estaba, la base de datos inserta 0 filas
        int nuevas = jdbc.sql("INSERT INTO eventos_procesados (event_id) VALUES (?) ON CONFLICT DO NOTHING")
                .param(eventId)
                .update();
        if (nuevas == 0) {
            duplicados.increment();
            log.info("Evento repetido del pedido {}: no se cobra otra vez", pedidoId);
            return;
        }
        // 2. El efecto externo: la pasarela lo reconoce por su Idempotency-Key
        String recibo = pasarela.cobrar(pedidoId, valor);
        // 3. El efecto propio, en la MISMA transacción que el apunte
        jdbc.sql("INSERT INTO pagos (pedido_id, valor, recibo) VALUES (?, ?, ?)")
                .params(pedidoId, valor, recibo)
                .update();
        log.info("Cobrado el pedido {} por {}, recibo {}", pedidoId, valor, recibo);
    }
}
```

</details>

En la prueba, la pasarela se sustituye por un doble:

`pagos-service/src/test/java/co/reparto/pagos/PagosIdempotentesTest.java`

<details>
<summary>Red de seguridad: ver código completo (58 líneas)</summary>

```java
package co.reparto.pagos;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.ArrayList;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

// Sin listener de Kafka: aquí solo se prueba el servicio contra un PostgreSQL real
@SpringBootTest(properties = "spring.kafka.listener.auto-startup=false")
@Testcontainers
class PagosIdempotentesTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17-alpine");

    // La pasarela se sustituye por un doble: aquí no hay red
    @MockitoBean PasarelaClient pasarela;
    @Autowired PagosService pagos;
    @Autowired JdbcClient jdbc;

    @Test
    void ochoEntregasSimultaneasDelMismoEventoCobranUnaVez() throws Exception {
        when(pasarela.cobrar(77, 18000)).thenReturn("R-test");
        UUID eventId = UUID.randomUUID();
        var entregas = new ArrayList<Callable<Void>>();
        for (int i = 0; i < 8; i++) {
            entregas.add(() -> {
                pagos.cobrar(eventId, 77, 18000);
                return null;
            });
        }

        try (var hilos = Executors.newFixedThreadPool(8)) {
            for (var resultado : hilos.invokeAll(entregas)) {
                resultado.get(); // ningún hilo debe terminar en error
            }
        }

        verify(pasarela, times(1)).cobrar(77, 18000);
        assertThat(jdbc.sql("SELECT count(*) FROM pagos WHERE pedido_id = 77")
                .query(Integer.class).single()).isEqualTo(1);
    }
}
```

</details>

**Ejemplo 3 · El corte, sin clave y con clave**

Comenta la línea `.header("Idempotency-Key", ...)`, empieza limpio y arranca la pasarela en otra terminal para que corte la primera respuesta:

```bash
FALLAR=1 python3 pasarela.py
```

Crea el pedido de Ana:

```salida
$ FALLAR=1 python3 pasarela.py
COBRADO {'valor': 18000, 'pedidoId': 1} clave=None -> R-1
...y se corta la conexion antes de responder
COBRADO {'valor': 18000, 'pedidoId': 1} clave=None -> R-2
```

```salida
$ curl -s localhost:8099
[{"valor": 18000, "pedidoId": 1, "recibo": "R-1", "clave": null}, {"valor": 18000, "pedidoId": 1, "recibo": "R-2", "clave": null}]

$ docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "SELECT pedido_id, valor, recibo FROM pagos"
 pedido_id | valor | recibo
-----------+-------+--------
         1 | 18000 | R-2
(1 row)
```

Al cliente le cobraron dos veces y tu tabla solo muestra una: ni siquiera te enteras. Descomenta la línea, empieza limpio (reinicia también la pasarela) y repite:

```salida
$ FALLAR=1 python3 pasarela.py
COBRADO {'pedidoId': 1, 'valor': 18000} clave=pedido-1 -> R-1
...y se corta la conexion antes de responder
clave repetida pedido-1: devuelvo el recibo R-1, no cobro
```

```salida
$ curl -s localhost:8099
[{"pedidoId": 1, "valor": 18000, "recibo": "R-1", "clave": "pedido-1"}]

$ docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "SELECT pedido_id, valor, recibo FROM pagos"
 pedido_id | valor | recibo
-----------+-------+--------
         1 | 18000 | R-1
(1 row)
```

Un cargo y un pago con el mismo recibo, `R-1`. La llamada va dentro de la transacción y ocupa una conexión a la base mientras espera: por eso los límites de tiempo son obligatorios.

#### Comprueba que funciona

1. Consulta `curl -s localhost:8099` con la clave puesta. Debes ver: un solo cargo aunque hubo dos intentos.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Claves de idempotencia (`Idempotency-Key`) hacia pasarelas externas», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si hay dos cargos, la clave cambia en cada intento (por ejemplo, un `UUID.randomUUID()`) o la cabecera sigue comentada.

### Tema 6: El error más común: usar `SELECT` antes de `INSERT` o limpieza sin ventana · Experto · 20 min

#### Explicación

El primer error: preguntar «¿ya lo procesé?» con un `SELECT` y, si no, insertar. Entre la pregunta y la respuesta cabe otro proceso. Sin restricción única, los dos pasan.

El segundo: vaciar `eventos_procesados` para ahorrar espacio. Lo que borres deja de estar protegido. Conserva los apuntes más tiempo del que un evento puede reaparecer: la retención del tópico (7 días por defecto en Kafka) y el plazo en que reprocesarías errores.

#### Ejemplos

```animacion
ms10-error
```

**Ejemplo 1 · `SELECT` y luego `INSERT`**

Dos sesiones sobre una tabla **sin** clave primaria:

```bash
docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "CREATE TABLE vistos (event_id text)"
probar() {
  docker compose exec -T postgres-pagos psql -U pagos -d pagos -c BEGIN \
    -c "SELECT count(*) AS ya_estaba FROM vistos WHERE event_id = 'evt-1'" \
    -c "SELECT pg_sleep(3)" -c "INSERT INTO vistos VALUES ('evt-1')" -c COMMIT | sed "s/^/$1| /"
}
probar A & sleep 1; probar B; wait
docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "SELECT event_id, count(*) FROM vistos GROUP BY event_id"
docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "DROP TABLE vistos"
```

```salida
A|  ya_estaba
A|          0
A| INSERT 0 1
A| COMMIT
B|  ya_estaba
B|          0
B| INSERT 0 1
B| COMMIT
```

```salida
$ docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "SELECT event_id, count(*) FROM vistos GROUP BY event_id"
 event_id | count
----------+-------
 evt-1    |     2
(1 row)
```

Las dos leyeron 0 y las dos insertaron. Con `PRIMARY KEY` e `ON CONFLICT`, preguntar y apuntar es un solo paso.

**Ejemplo 2 · Borrar los apuntes**

Con la pasarela encendida (sin `FALLAR`) y los pedidos de Ana y Luis ya cobrados, detén `pagos-service`, borra los apuntes, devuelve los offsets y arráncalo:

```salida
$ docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "DELETE FROM eventos_procesados"
DELETE 2

$ docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "SELECT pedido_id, count(*) AS cobros FROM pagos GROUP BY pedido_id ORDER BY pedido_id"
 pedido_id | cobros
-----------+--------
         1 |      2
         2 |      2
(2 rows)
```

Cada pedido aparece cobrado dos veces en tu tabla. En la pasarela no: reconoció las claves y devolvió los mismos recibos. Si tu efecto tiene una clave natural, como un cobro por pedido, un `UNIQUE (pedido_id)` añade una segunda barrera.

#### Comprueba que funciona

1. Ejecuta las dos sesiones. Debes ver: `count` igual a 2.

**Rompe y comprueba · 2 min:** lanza dos cobros simultáneos sin la restricción de idempotencia y cuenta las filas en la tabla de pagos. Verás `count` igual a 2 (cobro duplicado); restaura la protección para garantizar 1 solo registro.

**Si no ves eso:** si da 1, la sesión B empezó después de que A confirmara: lánzala antes.

**Para ir más allá:** el patrón [Idempotent Receiver](https://www.enterpriseintegrationpatterns.com/patterns/messaging/IdempotentReceiver.html).

## Autoevaluación del capítulo

```practica
id: ms10-idempotente
pregunta: Un consumidor idempotente es el que...
opciones:
- Procesa más rápido
- [x] Puede recibir el MISMO evento varias veces sin duplicar el efecto
- Nunca falla
- No necesita base de datos
pista: Recibir dos veces no debe cobrar dos veces.
paso: En sistemas distribuidos un evento puede llegar duplicado.
paso: El consumidor idempotente detecta el id ya visto y no repite el efecto.
```

```practica
id: ms10-dedup
pregunta: ¿Cómo se suele deduplicar un evento ya procesado?
opciones:
- Borrando la cola
- [x] Guardando el id del evento procesado y descartando los que ya estén
- Ignorando todos los eventos
- Reiniciando el consumidor
pista: Recordar lo que ya se hizo.
paso: Se guarda el id de cada evento procesado (idealmente en la misma transacción).
paso: Si llega uno con id ya registrado, se descarta.
```
