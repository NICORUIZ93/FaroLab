# Módulo 1: Una base de datos por servicio

**Objetivo:** darle a cada servicio su propia base de datos PostgreSQL con Docker Compose, crear sus tablas con Flyway dentro de cada servicio, relacionar pedidos y conductores solo por su id (sin claves foráneas entre bases) y reconocer el error de un servicio que intenta leer la tabla de otro.

**Para practicar:** el proyecto `reparto-ms` del capítulo 0, con Docker corriendo. El `compose.yaml` va en la raíz de `reparto-ms`; los comandos `docker compose` y `./gradlew` se ejecutan desde esa raíz.

**Vienes de:** [Módulo 0: Qué es un microservicio](/curso/spring-microservices/0).

**Sigues con:** [Módulo 2: Comunicación síncrona](/curso/spring-microservices/2).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 10 min

#### Explicación

Al final del capítulo 0, `pedidos-service` y `conductores-service` corren cada uno en su puerto, pero guardan los datos en un mapa en memoria: si reinicias un servicio, sus datos desaparecen. En este capítulo cada servicio recibe su propia base PostgreSQL, que nadie más puede tocar.

```mermaid
flowchart LR
    ped["pedidos-service :8081"] --> dbp[("postgres-pedidos :5433<br/>(nuevo)")]
    con["conductores-service :8082"] --> dbc[("postgres-conductores :5434<br/>(nuevo)")]
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class dbp,dbc nuevo
```

#### Ejemplos

```animacion
ms01-donde-estamos
```

**Ejemplo 1 · Los datos se pierden al reiniciar**

Con el código del capítulo 0, arranca `pedidos-service` (`./gradlew :pedidos-service:bootRun`), crea un pedido y míralo:

```salida
$ curl -s -X POST localhost:8081/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO"}

$ curl -s localhost:8081/pedidos
[{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO"}]
```

Detén el servicio con Ctrl+C, arráncalo otra vez y vuelve a preguntar:

```salida
$ curl -s localhost:8081/pedidos
[]
```

La lista vacía es el problema que resuelve este capítulo.

#### Comprueba que funciona

1. Arranca `pedidos-service` desde la raíz de `reparto-ms` y crea el pedido de Ana Gómez. Debes ver: `{"id":1,"cliente":"Ana Gómez",…,"estado":"CREADO"}`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `curl` dice `Connection refused`, el servicio todavía está arrancando o se detuvo: espera la línea `Started PedidosServiceApplication`. Si después de reiniciar ves el pedido, no reiniciaste ese servicio (revisa la terminal correcta).

### Tema 2: El patrón Database per Service · Fundamentos · 15 min

#### Explicación

**Qué es:** **Database per Service** (una base de datos por servicio) quiere decir que cada servicio guarda sus datos en una base que solo él usa, como cada familia con la llave de su propio apartamento. Los demás servicios piden los datos al dueño por su API, nunca entran a su base.

**Para qué sirve:** si `pedidos-service` y `conductores-service` compartieran tablas, un cambio de columna en conductores podría romper pedidos sin que nadie se entere, y no podrías desplegarlos por separado. Con bases separadas, cada servicio cambia su esquema cuando quiera.

**Cómo se hace:** en el `compose.yaml` de la raíz declaras un contenedor PostgreSQL por servicio, cada uno con su base, su usuario y su puerto (5433 y 5434). Los arrancas con `docker compose up -d`.

#### Ejemplos

```animacion
ms01-database-per-service
```

**Ejemplo 1 · Dos PostgreSQL en compose.yaml**

Crea este archivo en la raíz de `reparto-ms`:

`compose.yaml`

```yaml
services:
  postgres-pedidos:
    image: 'postgres:17-alpine'
    # Credenciales y puerto exclusivo para aislar el almacenamiento de pedidos
    environment:
      - 'POSTGRES_DB=pedidos'
      - 'POSTGRES_USER=pedidos'
      - 'POSTGRES_PASSWORD=pedidos'
    ports:
      - '5433:5432'
  postgres-conductores:
    image: 'postgres:17-alpine'
    # Contenedor y puerto separado: impide consultas cruzadas entre servicios
    environment:
      - 'POSTGRES_DB=conductores'
      - 'POSTGRES_USER=conductores'
      - 'POSTGRES_PASSWORD=conductores'
    ports:
      - '5434:5432'
```

```salida
$ docker compose up -d
 Network reparto-ms_default Creating 
 Network reparto-ms_default Created 
 Container reparto-ms-postgres-pedidos-1 Creating 
 Container reparto-ms-postgres-conductores-1 Creating 
 Container reparto-ms-postgres-pedidos-1 Created 
 Container reparto-ms-postgres-conductores-1 Created 
 Container reparto-ms-postgres-pedidos-1 Starting 
 Container reparto-ms-postgres-conductores-1 Starting 
 Container reparto-ms-postgres-pedidos-1 Started 
 Container reparto-ms-postgres-conductores-1 Started 

$ docker compose ps --format 'table {{.Name}}\t{{.Image}}\t{{.Ports}}'
NAME                                IMAGE                PORTS
reparto-ms-postgres-conductores-1   postgres:17-alpine   0.0.0.0:5434->5432/tcp
reparto-ms-postgres-pedidos-1       postgres:17-alpine   0.0.0.0:5433->5432/tcp
```

Dos contenedores, dos puertos: 5433 es la base de pedidos y 5434 la de conductores.

**Ejemplo 2 · Cada base tiene su dueño**

```salida
$ docker compose exec postgres-pedidos psql -U pedidos -c '\l pedidos'
                                                 List of databases
  Name   |  Owner  | Encoding | Locale Provider |  Collate   |   Ctype    | Locale | ICU Rules | Access privileges 
---------+---------+----------+-----------------+------------+------------+--------+-----------+-------------------
 pedidos | pedidos | UTF8     | libc            | en_US.utf8 | en_US.utf8 |        |           | 
(1 row)

$ docker compose exec postgres-conductores psql -U conductores -c '\l conductores'
                                                     List of databases
    Name     |    Owner    | Encoding | Locale Provider |  Collate   |   Ctype    | Locale | ICU Rules | Access privileges 
-------------+-------------+----------+-----------------+------------+------------+--------+-----------+-------------------
 conductores | conductores | UTF8     | libc            | en_US.utf8 | en_US.utf8 |        |           | 
(1 row)
```

La base `pedidos` es del usuario `pedidos`; la base `conductores`, del usuario `conductores`.

**Ejemplo 3 · Una base no ve a la otra**

Intenta abrir la base de conductores desde el contenedor de pedidos, y entrar a conductores con el usuario de pedidos:

```salida
$ docker compose exec postgres-pedidos psql -U pedidos -d conductores -c 'select 1'
psql: error: connection to server on socket "/run/postgresql/.s.PGSQL.5432" failed: FATAL:  database "conductores" does not exist

$ docker compose exec postgres-conductores psql -U pedidos -d conductores -c 'select 1'
psql: error: connection to server on socket "/run/postgresql/.s.PGSQL.5432" failed: FATAL:  role "pedidos" does not exist
```

Las dos puertas están cerradas: en el contenedor de pedidos no existe la base `conductores`, y en el de conductores no existe el usuario `pedidos`.

#### Comprueba que funciona

1. Desde la raíz de `reparto-ms`, ejecuta `docker compose up -d` y luego el `docker compose ps` del ejemplo 1. Debes ver: `reparto-ms-postgres-pedidos-1` con `0.0.0.0:5433->5432/tcp` y `reparto-ms-postgres-conductores-1` con `0.0.0.0:5434->5432/tcp`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El patrón Database per Service», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sale `Cannot connect to the Docker daemon`, Docker no está encendido: ábrelo y repite. Si sale `port is already allocated`, otro PostgreSQL usa el 5433 o el 5434: detenlo o cambia el número de la izquierda en `compose.yaml`.

### Tema 3: PostgreSQL por servicio con Docker Compose · Aplicación · 20 min

#### Explicación

**Qué es:** cada servicio necesita saber dónde está su base: la dirección (`url`), el usuario y la clave. Con eso Spring Boot crea un **DataSource**, el objeto que entrega conexiones a la base.

**Para qué sirve:** con el `url` de cada servicio apuntando a un puerto distinto, `pedidos-service` solo puede hablar con `postgres-pedidos` y `conductores-service` solo con `postgres-conductores`. Así el patrón no depende de la buena voluntad: está escrito en la configuración.

**Cómo se hace:** agregas Spring Data JPA y el driver de PostgreSQL en el `build.gradle.kts` de cada servicio, escribes `spring.datasource` en su `application.yml` y miras `/actuator/health/db`, que dice si la conexión funciona.

#### Ejemplos

```animacion
ms01-postgres-por-servicio
```

**Ejemplo 1 · Las dependencias**

En `pedidos-service/build.gradle.kts` (y lo mismo en `conductores-service`) agrega `spring-boot-starter-data-jpa` y `org.postgresql:postgresql`:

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
	// Habilita JPA/Hibernate para persistir el agregado de pedidos en su propia BD
	implementation("org.springframework.boot:spring-boot-starter-data-jpa")
	implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	// Driver JDBC cargado solo en ejecución para conectar con postgres-pedidos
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

**Ejemplo 2 · La conexión de cada servicio**

`pedidos-service/src/main/resources/application.yml`

```yaml
spring:
  application:
    name: pedidos-service
  datasource:
    url: jdbc:postgresql://localhost:5433/pedidos
    username: pedidos
    password: pedidos

server:
  port: 8081

management:
  endpoint:
    health:
      show-details: always
```

`conductores-service/src/main/resources/application.yml`

```yaml
spring:
  application:
    name: conductores-service
  datasource:
    url: jdbc:postgresql://localhost:5434/conductores
    username: conductores
    password: conductores

server:
  port: 8082

management:
  endpoint:
    health:
      show-details: always
```

Arranca los dos servicios (cada uno en su terminal):

```salida
$ ./gradlew :pedidos-service:bootRun
2026-12-09T01:20:58.776-05:00  INFO 18475 --- [pedidos-service] [           main] c.r.pedidos.PedidosServiceApplication    : No active profile set, falling back to 1 default profile: "default"
2026-12-09T01:21:04.667-05:00  INFO 18475 --- [pedidos-service] [           main] com.zaxxer.hikari.pool.HikariPool        : HikariPool-1 - Added connection org.postgresql.jdbc.PgConnection@7c950b3b
2026-12-09T01:21:04.670-05:00  INFO 18475 --- [pedidos-service] [           main] com.zaxxer.hikari.HikariDataSource       : HikariPool-1 - Start completed.
2026-12-09T01:21:06.592-05:00  WARN 18475 --- [pedidos-service] [           main] JpaBaseConfiguration$JpaWebConfiguration : spring.jpa.open-in-view is enabled by default. Therefore, database queries may be performed during view rendering. Explicitly configure spring.jpa.open-in-view to disable this warning
2026-12-09T01:21:07.534-05:00  INFO 18475 --- [pedidos-service] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8081 (http) with context path '/'
2026-12-09T01:21:07.546-05:00  INFO 18475 --- [pedidos-service] [           main] c.r.pedidos.PedidosServiceApplication    : Started PedidosServiceApplication in 23.61 seconds (process running for 24.693)
```

`HikariPool-1 - Start completed.` quiere decir que el servicio ya abrió conexiones con su base.

**Ejemplo 3 · Preguntarle a Actuator**

```salida
$ curl -s localhost:8081/actuator/health/db
{"details":{"database":"PostgreSQL","validationQuery":"isValid()"},"status":"UP"}

$ curl -s localhost:8082/actuator/health/db
{"details":{"database":"PostgreSQL","validationQuery":"isValid()"},"status":"UP"}
```

`show-details: always` deja ver el detalle: cada servicio tiene su propia base PostgreSQL y está `UP`.

#### Comprueba que funciona

1. Con `docker compose up -d` hecho, arranca `pedidos-service`. Debes ver: `HikariPool-1 - Start completed.` y `Tomcat started on port 8081`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «PostgreSQL por servicio con Docker Compose», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el arranque dice `Connection to localhost:5433 refused`, los contenedores no están arriba: corre `docker compose up -d`. Si dice `FATAL: password authentication failed for user "pedidos"`, el usuario o la clave del `application.yml` no son los del `compose.yaml`.

### Tema 4: Flyway en cada servicio · Aplicación · 25 min

#### Explicación

**Qué es:** **Flyway** guarda la historia de la base como archivos SQL numerados (`V1__…`, `V2__…`) y, al arrancar, aplica los que falten. En microservicios cada servicio trae su propia carpeta `db/migration` y su propia tabla `flyway_schema_history`.

**Para qué sirve:** el dueño de la tabla es el único que la cambia. Si conductores agrega una columna, lo hace con una migración en `conductores-service`, y pedidos ni se entera. Y como los datos ya están en PostgreSQL, sobreviven a los reinicios.

**Cómo se hace:** agregas `spring-boot-starter-flyway` y `flyway-database-postgresql`, escribes `V1__crear_pedidos.sql` en pedidos y `V1__crear_conductores.sql` en conductores, conviertes `Pedido` y `Conductor` en entidades JPA con su repositorio y pones `ddl-auto: validate` para que Hibernate revise que la clase y la tabla coinciden.

#### Ejemplos

```animacion
ms01-flyway
```

**Ejemplo 1 · La primera migración de cada servicio**

Las dos dependencias nuevas, en los dos `build.gradle.kts`:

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
	// Flyway ejecuta migraciones SQL versionadas al arrancar antes de abrir tráfico
	implementation("org.springframework.boot:spring-boot-starter-flyway")
	implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	// Módulo específico para dialecto y bloqueos transaccionales en PostgreSQL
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

`pedidos-service/src/main/resources/db/migration/V1__crear_pedidos.sql`

```sql
/* Esquema inicial propiedad exclusiva de pedidos-service (cero llaves foráneas externas) */
create table pedidos (
    id         bigint generated always as identity primary key,
    cliente    varchar(100) not null,
    direccion  varchar(200) not null,
    valor      integer      not null check (valor > 0),
    estado     varchar(20)  not null
);
```

`conductores-service/src/main/resources/db/migration/V1__crear_conductores.sql`

```sql
create table conductores (
    id      bigint generated always as identity primary key,
    nombre  varchar(100) not null,
    placa   varchar(10)  not null unique
);
```

En los dos `application.yml` se agrega el bloque `jpa`:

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

server:
  port: 8081

management:
  endpoint:
    health:
      show-details: always
```

**Ejemplo 2 · Las entidades de pedidos-service**

`Pedido` deja de ser un record en memoria: ahora es una entidad. `PedidoRespuesta` es lo que el servicio devuelve en JSON.

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/Pedido.java`

<details>
<summary>Red de seguridad: ver código completo (59 líneas)</summary>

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

    // Constructor sin argumentos requerido por JPA para hidratar registros desde SQL
    protected Pedido() {
    }

    public Pedido(String cliente, String direccion, int valor) {
        this.cliente = cliente;
        this.direccion = direccion;
        this.valor = valor;
        // Todo pedido nace en CREADO hasta que el dominio procese una asignación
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
}
```

</details>

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidoRespuesta.java`

```java
package co.reparto.pedidos.pedido;

// DTO de salida para desacoplar el contrato HTTP del modelo interno JPA
public record PedidoRespuesta(Long id, String cliente, String direccion, int valor, EstadoPedido estado) {

    static PedidoRespuesta desde(Pedido pedido) {
        return new PedidoRespuesta(pedido.getId(), pedido.getCliente(), pedido.getDireccion(), pedido.getValor(),
                pedido.getEstado());
    }
}
```

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidoRepository.java`

```java
package co.reparto.pedidos.pedido;

import org.springframework.data.jpa.repository.JpaRepository;

// Puerto de persistencia respaldado por PostgreSQL propio del servicio
public interface PedidoRepository extends JpaRepository<Pedido, Long> {
}
```

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidoService.java`

```java
package co.reparto.pedidos.pedido;

import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
// readOnly optimiza lecturas por defecto evitando dirty checking en Hibernate
@Transactional(readOnly = true)
public class PedidoService {

    private final PedidoRepository repositorio;

    public PedidoService(PedidoRepository repositorio) {
        this.repositorio = repositorio;
    }

    // Sobrescribe a escritura solo donde se muta estado en BD
    @Transactional
    public PedidoRespuesta crear(CrearPedidoRequest datos) {
        Pedido pedido = repositorio.save(new Pedido(datos.cliente(), datos.direccion(), datos.valor()));
        return PedidoRespuesta.desde(pedido);
    }

    public List<PedidoRespuesta> listar() {
        return repositorio.findAll(Sort.by("id")).stream()
                .map(PedidoRespuesta::desde)
                .toList();
    }
}
```

**Nombres que aparecen aquí por primera vez:**

- `@Transactional`: todo lo del método se guarda junto o no se guarda nada.

En `PedidoController.java`, los métodos devuelven `PedidoRespuesta` y `List<PedidoRespuesta>`. En `conductores-service` se hace lo mismo con `Conductor`, `ConductorRespuesta`, `ConductorRepository` y `ConductorService`:

`conductores-service/src/main/java/co/reparto/conductores/conductor/Conductor.java`

```java
package co.reparto.conductores.conductor;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "conductores")
public class Conductor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nombre;

    private String placa;

    // Requerido por JPA para materializar filas de la tabla conductores
    protected Conductor() {
    }

    public Conductor(String nombre, String placa) {
        this.nombre = nombre;
        this.placa = placa;
    }

    public Long getId() {
        return id;
    }

    public String getNombre() {
        return nombre;
    }

    public String getPlaca() {
        return placa;
    }
}
```

`conductores-service/src/main/java/co/reparto/conductores/conductor/ConductorRepository.java`

```java
package co.reparto.conductores.conductor;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ConductorRepository extends JpaRepository<Conductor, Long> {
}
```

`conductores-service/src/main/java/co/reparto/conductores/conductor/ConductorRespuesta.java`

```java
package co.reparto.conductores.conductor;

public record ConductorRespuesta(Long id, String nombre, String placa) {

    static ConductorRespuesta desde(Conductor conductor) {
        return new ConductorRespuesta(conductor.getId(), conductor.getNombre(), conductor.getPlaca());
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
}
```

`conductores-service/src/main/java/co/reparto/conductores/conductor/ConductorService.java`

```java
package co.reparto.conductores.conductor;

import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
// Consultas en modo solo lectura por defecto; las mutaciones declaran @Transactional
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

    public List<ConductorRespuesta> listar() {
        return repositorio.findAll(Sort.by("id")).stream()
                .map(ConductorRespuesta::desde)
                .toList();
    }
}
```

```salida
$ ./gradlew :pedidos-service:bootRun
2026-12-09T01:22:39.744-05:00  INFO 23203 --- [pedidos-service] [           main] c.r.pedidos.PedidosServiceApplication    : No active profile set, falling back to 1 default profile: "default"
2026-12-09T01:22:43.294-05:00  INFO 23203 --- [pedidos-service] [           main] org.flywaydb.core.FlywayExecutor         : Database: jdbc:postgresql://localhost:5433/pedidos (PostgreSQL 17.12)
2026-12-09T01:22:43.358-05:00  INFO 23203 --- [pedidos-service] [           main] o.f.core.internal.command.DbValidate     : Successfully validated 1 migration (execution time 00:00.020s)
2026-12-09T01:22:43.438-05:00  INFO 23203 --- [pedidos-service] [           main] o.f.core.internal.command.DbMigrate      : Current version of schema "public": << Empty Schema >>
2026-12-09T01:22:43.451-05:00  INFO 23203 --- [pedidos-service] [           main] o.f.core.internal.command.DbMigrate      : Migrating schema "public" to version "1 - crear pedidos"
2026-12-09T01:22:43.505-05:00  INFO 23203 --- [pedidos-service] [           main] o.f.core.internal.command.DbMigrate      : Successfully applied 1 migration to schema "public", now at version v1 (execution time 00:00.026s)
2026-12-09T01:22:46.636-05:00  INFO 23203 --- [pedidos-service] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8081 (http) with context path '/'
2026-12-09T01:22:46.648-05:00  INFO 23203 --- [pedidos-service] [           main] c.r.pedidos.PedidosServiceApplication    : Started PedidosServiceApplication in 7.699 seconds (process running for 8.265)

$ ./gradlew :conductores-service:bootRun
2026-12-09T01:23:04.706-05:00  INFO 24462 --- [conductores-service] [           main] c.r.c.ConductoresServiceApplication      : No active profile set, falling back to 1 default profile: "default"
2026-12-09T01:23:09.553-05:00  INFO 24462 --- [conductores-service] [           main] org.flywaydb.core.FlywayExecutor         : Database: jdbc:postgresql://localhost:5434/conductores (PostgreSQL 17.12)
2026-12-09T01:23:09.758-05:00  INFO 24462 --- [conductores-service] [           main] o.f.core.internal.command.DbValidate     : Successfully validated 1 migration (execution time 00:00.066s)
2026-12-09T01:23:09.893-05:00  INFO 24462 --- [conductores-service] [           main] o.f.core.internal.command.DbMigrate      : Current version of schema "public": << Empty Schema >>
2026-12-09T01:23:09.906-05:00  INFO 24462 --- [conductores-service] [           main] o.f.core.internal.command.DbMigrate      : Migrating schema "public" to version "1 - crear conductores"
2026-12-09T01:23:10.005-05:00  INFO 24462 --- [conductores-service] [           main] o.f.core.internal.command.DbMigrate      : Successfully applied 1 migration to schema "public", now at version v1 (execution time 00:00.035s)
2026-12-09T01:23:15.031-05:00  INFO 24462 --- [conductores-service] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8082 (http) with context path '/'
2026-12-09T01:23:15.049-05:00  INFO 24462 --- [conductores-service] [           main] c.r.c.ConductoresServiceApplication      : Started ConductoresServiceApplication in 11.327 seconds (process running for 11.953)
```

Cada servicio aplica su propia versión 1 en su propia base.

**Ejemplo 3 · Las tablas y los datos que sobreviven**

```salida
$ curl -s -X POST localhost:8081/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO"}

$ curl -s -X POST localhost:8082/conductores -H 'Content-Type: application/json' -d '{"nombre":"Carlos Ruiz","placa":"ABC123"}'
{"id":1,"nombre":"Carlos Ruiz","placa":"ABC123"}

$ docker compose exec postgres-pedidos psql -U pedidos -c '\dt'
                List of relations
 Schema |         Name          | Type  |  Owner  
--------+-----------------------+-------+---------
 public | flyway_schema_history | table | pedidos
 public | pedidos               | table | pedidos
(2 rows)

$ docker compose exec postgres-conductores psql -U conductores -c '\dt'
                  List of relations
 Schema |         Name          | Type  |    Owner    
--------+-----------------------+-------+-------------
 public | conductores           | table | conductores
 public | flyway_schema_history | table | conductores
(2 rows)
```

Cada base tiene su tabla y su `flyway_schema_history`. Reinicia `pedidos-service` y pregunta otra vez:

```salida
$ curl -s localhost:8081/pedidos
[{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO"}]
```

El pedido sigue ahí: ya no vive en memoria.

#### Comprueba que funciona

1. Arranca los dos servicios. Debes ver: en cada uno, `Successfully applied 1 migration to schema "public", now at version v1`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Flyway en cada servicio», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el arranque dice `Schema validation: missing table [pedidos]`, Flyway no corrió: falta `spring-boot-starter-flyway` o el archivo no está en `src/main/resources/db/migration`. Si dice `Unsupported Database: PostgreSQL 17.12`, falta `flyway-database-postgresql`.

### Tema 5: Referencias entre servicios por id · Aplicación · 20 min

#### Explicación

**Qué es:** cuando un pedido se asigna a un conductor, `pedidos-service` guarda solo el número del conductor (`conductor_id`), como quien anota el número de cédula de alguien en vez de guardar a la persona. Esa columna no tiene **clave foránea** (foreign key): la base no puede comprobar que el conductor existe, porque está en otra base.

**Para qué sirve:** así cada base es independiente. Puedes borrar, mover o reemplazar la base de conductores sin que la de pedidos se rompa.

**Cómo se hace:** con una migración `V2` agregas la columna `conductor_id bigint` sin `references`, agregas `conductorId` a `Pedido` y un `PUT /pedidos/{id}/conductor/{conductorId}`. Quién valida que el conductor exista lo resuelve el capítulo 2, preguntándole a `conductores-service` por HTTP.

#### Ejemplos

```animacion
ms01-referencias-por-id
```

**Ejemplo 1 · La columna conductor_id**

`pedidos-service/src/main/resources/db/migration/V2__agregar_conductor_id.sql`

```sql
alter table pedidos add column conductor_id bigint;
```

En `Pedido.java` se agregan el campo, su getter y el método `asignar`; `PedidoRespuesta` suma `conductorId`; el servicio y el controlador suman `buscar` y `asignar`:

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/Pedido.java` <!-- c1-final-2 -->

<details>
<summary>Red de seguridad: ver código completo (70 líneas)</summary>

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

    // Solo guarda el ID remoto sin @ManyToOne ni FK entre bases de datos distintas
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
        // Registra la asignación y transiciona el estado de forma atómica en el agregado
        this.conductorId = conductorId;
        this.estado = EstadoPedido.ASIGNADO;
    }
}
```

</details>

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidoRespuesta.java` <!-- c1-final-2 -->

```java
package co.reparto.pedidos.pedido;

// Expone únicamente el identificador del conductor asignado sin exponer entidad ajena
public record PedidoRespuesta(Long id, String cliente, String direccion, int valor, EstadoPedido estado,
        Long conductorId) {

    static PedidoRespuesta desde(Pedido pedido) {
        return new PedidoRespuesta(pedido.getId(), pedido.getCliente(), pedido.getDireccion(), pedido.getValor(),
                pedido.getEstado(), pedido.getConductorId());
    }
}
```

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidoService.java` <!-- c1-final-2 -->

<details>
<summary>Red de seguridad: ver código completo (49 líneas)</summary>

```java
package co.reparto.pedidos.pedido;

import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class PedidoService {

    private final PedidoRepository repositorio;

    public PedidoService(PedidoRepository repositorio) {
        this.repositorio = repositorio;
    }

    @Transactional
    public PedidoRespuesta crear(CrearPedidoRequest datos) {
        Pedido pedido = repositorio.save(new Pedido(datos.cliente(), datos.direccion(), datos.valor()));
        return PedidoRespuesta.desde(pedido);
    }

    @Transactional
    public PedidoRespuesta asignar(long id, long conductorId) {
        Pedido pedido = buscarEntidad(id);
        // Dirty checking de JPA persiste el cambio al cerrar la transacción sin save explícito
        pedido.asignar(conductorId);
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
        // Traduce ausencia a HTTP 404 explícito en lugar de filtrar NullPointerException
        return repositorio.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el pedido " + id));
    }
}
```

</details>

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidoController.java`

<details>
<summary>Red de seguridad: ver código completo (47 líneas)</summary>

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
    // Expone el estado persistido del pedido para consultas puntuales por ID
    public PedidoRespuesta buscar(@PathVariable long id) {
        return servicio.buscar(id);
    }

    @PutMapping("/{id}/conductor/{conductorId}")
    // Endpoint idempotente de asignación usando solo la referencia numérica del conductor
    public PedidoRespuesta asignar(@PathVariable long id, @PathVariable long conductorId) {
        return servicio.asignar(id, conductorId);
    }
}
```

</details>

```salida
$ ./gradlew :pedidos-service:bootRun
2026-12-09T01:24:15.800-05:00  INFO 27691 --- [pedidos-service] [           main] c.r.pedidos.PedidosServiceApplication    : No active profile set, falling back to 1 default profile: "default"
2026-12-09T01:24:19.742-05:00  INFO 27691 --- [pedidos-service] [           main] o.f.core.internal.command.DbMigrate      : Current version of schema "public": 1
2026-12-09T01:24:19.778-05:00  INFO 27691 --- [pedidos-service] [           main] o.f.core.internal.command.DbMigrate      : Migrating schema "public" to version "2 - agregar conductor id"
2026-12-09T01:24:19.834-05:00  INFO 27691 --- [pedidos-service] [           main] o.f.core.internal.command.DbMigrate      : Successfully applied 1 migration to schema "public", now at version v2 (execution time 00:00.031s)
2026-12-09T01:24:23.124-05:00  INFO 27691 --- [pedidos-service] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8081 (http) with context path '/'
2026-12-09T01:24:23.139-05:00  INFO 27691 --- [pedidos-service] [           main] c.r.pedidos.PedidosServiceApplication    : Started PedidosServiceApplication in 8.622 seconds (process running for 9.77)

$ curl -s -X PUT localhost:8081/pedidos/1/conductor/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1}

$ curl -s -X POST localhost:8081/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000}'
{"id":2,"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000,"estado":"CREADO","conductorId":null}

$ curl -s -X PUT localhost:8081/pedidos/2/conductor/99
{"id":2,"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000,"estado":"ASIGNADO","conductorId":99}
```

**Nombres que aparecen aquí por primera vez:**

- `@PutMapping`: atiende las peticiones PUT (reemplazar o actualizar).

El pedido 2 quedó asignado al conductor 99, que no existe. Nadie lo revisó todavía.

**Ejemplo 2 · Sin clave foránea**

```salida
$ docker compose exec postgres-pedidos psql -U pedidos -c '\d pedidos'
                                   Table "public.pedidos"
    Column    |          Type          | Collation | Nullable |           Default            
--------------+------------------------+-----------+----------+------------------------------
 id           | bigint                 |           | not null | generated always as identity
 cliente      | character varying(100) |           | not null | 
 direccion    | character varying(200) |           | not null | 
 valor        | integer                |           | not null | 
 estado       | character varying(20)  |           | not null | 
 conductor_id | bigint                 |           |          | 
Indexes:
    "pedidos_pkey" PRIMARY KEY, btree (id)
Check constraints:
    "pedidos_valor_check" CHECK (valor > 0)

$ docker compose exec postgres-pedidos psql -U pedidos -c 'select id, cliente, estado, conductor_id from pedidos order by id'
 id |  cliente  |  estado  | conductor_id 
----+-----------+----------+--------------
  1 | Ana Gómez | ASIGNADO |            1
  2 | Luis Peña | ASIGNADO |           99
(2 rows)
```

`conductor_id` es un número cualquiera: no hay ninguna línea `Foreign-key constraints`.

**Ejemplo 3 · Por qué no se puede poner la clave foránea**

Si intentas una migración `V3` que apunte a la tabla de conductores:

`pedidos-service/src/main/resources/db/migration/V3__fk_conductor.sql`

```sql
alter table pedidos add constraint pedidos_conductor_fk foreign key (conductor_id) references conductores (id);
```

```salida
$ ./gradlew :pedidos-service:bootRun
2026-12-09T01:24:42.141-05:00  INFO 29827 --- [pedidos-service] [           main] c.r.pedidos.PedidosServiceApplication    : No active profile set, falling back to 1 default profile: "default"
2026-12-09T01:24:47.920-05:00  INFO 29827 --- [pedidos-service] [           main] o.f.core.internal.command.DbMigrate      : Current version of schema "public": 2
2026-12-09T01:24:47.976-05:00  INFO 29827 --- [pedidos-service] [           main] o.f.core.internal.command.DbMigrate      : Migrating schema "public" to version "3 - fk conductor"
2026-12-09T01:24:48.026-05:00 ERROR 29827 --- [pedidos-service] [           main] o.f.core.internal.command.DbMigrate      : Migration of schema "public" to version "3 - fk conductor" failed! Changes successfully rolled back.
Message    : ERROR: relation "conductores" does not exist
2026-12-09T01:24:48.201-05:00 ERROR 29827 --- [pedidos-service] [           main] o.s.boot.SpringApplication               : Application run failed
Caused by: org.postgresql.util.PSQLException: ERROR: relation "conductores" does not exist
BUILD FAILED in 11s
```

La tabla `conductores` está en otra base: no hay forma de enlazarlas. Borra ese `V3` (Flyway deshizo el cambio, así que no queda rastro).

#### Comprueba que funciona

1. Arranca `pedidos-service` con la `V2`. Debes ver: `Successfully applied 1 migration to schema "public", now at version v2`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Referencias entre servicios por id», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el `PUT` responde `404` con `"path":"/pedidos/1/conductor/1"`, no existe el pedido 1 en tu base: créalo primero. Si el arranque falla con `relation "conductores" does not exist`, quedó el archivo `V3__fk_conductor.sql`: bórralo.

### Tema 6: El error más común: un servicio lee la tabla de otro · Aplicación · 15 min

#### Explicación

**Qué es:** es el atajo tentador: «para saber el nombre del conductor, hago un `select` a la tabla `conductores`». En el monolito funcionaba porque todo estaba en una base. En microservicios, esa tabla está en otra base y la consulta falla.

**Para qué sirve:** reconocerlo evita volver a pegar los servicios por la base de datos, que es justo lo que este capítulo separó. Y si algún día las dos tablas quedaran en el mismo servidor, la consulta funcionaría… y tendrías un monolito distribuido.

**Cómo se hace:** lees el error `relation "conductores" does not exist`, quitas la consulta y dejas solo el `conductorId`. Para obtener el nombre, `pedidos-service` le preguntará a `conductores-service` por HTTP en el capítulo 2.

#### Ejemplos

```animacion
ms01-tabla-de-otro
```

**Ejemplo 1 · El atajo**

`PedidoService` con un `JdbcClient` que consulta la tabla de conductores:

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidoService.java` <!-- c1-error-3 -->

<details>
<summary>Red de seguridad: ver código completo (60 líneas)</summary>

```java
package co.reparto.pedidos.pedido;

import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class PedidoService {

    private static final Logger log = LoggerFactory.getLogger(PedidoService.class);

    private final PedidoRepository repositorio;
    private final JdbcClient jdbc;

    public PedidoService(PedidoRepository repositorio, JdbcClient jdbc) {
        this.repositorio = repositorio;
        this.jdbc = jdbc;
    }

    @Transactional
    public PedidoRespuesta crear(CrearPedidoRequest datos) {
        Pedido pedido = repositorio.save(new Pedido(datos.cliente(), datos.direccion(), datos.valor()));
        return PedidoRespuesta.desde(pedido);
    }

    @Transactional
    public PedidoRespuesta asignar(long id, long conductorId) {
        Pedido pedido = buscarEntidad(id);
        // Antipatrón intencional: consulta SQL directa a tabla de otro microservicio (fallará en BD)
        String nombre = jdbc.sql("select nombre from conductores where id = :id")
                .param("id", conductorId)
                .query(String.class)
                .single();
        log.info("Asignando el pedido {} a {}", id, nombre);
        pedido.asignar(conductorId);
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

```salida
$ curl -s -X PUT localhost:8081/pedidos/1/conductor/1
{"timestamp":"2026-12-09T06:25:21.421Z","status":500,"error":"Internal Server Error","path":"/pedidos/1/conductor/1"}

$ ./gradlew :pedidos-service:bootRun
2026-12-09T01:25:21.408-05:00 ERROR 341 --- [pedidos-service] [nio-8081-exec-1] o.a.c.c.C.[.[.[/].[dispatcherServlet]    : Servlet.service() for servlet [dispatcherServlet] in context with path [] threw exception [Request processing failed: org.springframework.jdbc.BadSqlGrammarException: PreparedStatementCallback; bad SQL grammar [select nombre from conductores where id = ?]] with root cause
org.postgresql.util.PSQLException: ERROR: relation "conductores" does not exist
```

El cliente recibe un 500 y el log dice exactamente qué pasó: en la base de pedidos no hay tabla `conductores`.

**Ejemplo 2 · El arreglo**

Vuelve al `PedidoService` del tema 5 (sin `JdbcClient`):

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidoService.java` <!-- c1-final-4 -->

<details>
<summary>Red de seguridad: ver código completo (48 líneas)</summary>

```java
package co.reparto.pedidos.pedido;

import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class PedidoService {

    private final PedidoRepository repositorio;

    public PedidoService(PedidoRepository repositorio) {
        this.repositorio = repositorio;
    }

    @Transactional
    public PedidoRespuesta crear(CrearPedidoRequest datos) {
        Pedido pedido = repositorio.save(new Pedido(datos.cliente(), datos.direccion(), datos.valor()));
        return PedidoRespuesta.desde(pedido);
    }

    @Transactional
    public PedidoRespuesta asignar(long id, long conductorId) {
        Pedido pedido = buscarEntidad(id);
        // Preserva autonomía: guarda el ID remoto sin cruzar límites de base de datos
        pedido.asignar(conductorId);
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

```salida
$ curl -s -X PUT localhost:8081/pedidos/1/conductor/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1}

$ docker compose exec postgres-conductores psql -U conductores -c 'select id, nombre from conductores where id = 1'
 id |   nombre    
----+-------------
  1 | Carlos Ruiz
(1 row)
```

El nombre de Carlos Ruiz existe, pero solo en la base de su dueño, `conductores-service`.

#### Comprueba que funciona

1. Mira el log del servicio. Debes ver: `org.postgresql.util.PSQLException: ERROR: relation "conductores" does not exist`.

2. Vuelve al `PedidoService` del tema 5, reinicia y repite el `curl`. Debes ver: `"estado":"ASIGNADO","conductorId":1`.

**Rompe y comprueba · 2 min:** intenta consultar la tabla `conductores` desde la base de datos de `pedidos-service` antes del ajuste. Verás `ERROR: relation "conductores" does not exist`, confirmando el aislamiento de datos por servicio.

**Si no ves eso:** si en el ejemplo 1 el `PUT` funciona, no reiniciaste el servicio después de guardar. Si en el paso 2 sigue el 500, quedó el `JdbcClient` en el archivo o no reiniciaste el servicio.


## Autoevaluación del capítulo

```practica
id: ms1-bd
pregunta: El patrón "una base de datos por servicio" existe para...
opciones:
- Ahorrar dinero
- [x] Evitar que los servicios se acoplen compartiendo tablas, y poder evolucionar cada esquema por separado
- Tener menos datos
- Usar NoSQL obligatorio
pista: Compartir BD acopla servicios por el esquema.
paso: Si dos servicios comparten tablas, un cambio de esquema rompe a ambos.
paso: Una BD por servicio desacopla y da autonomía a cada equipo.
```

```practica
id: ms1-consulta
pregunta: Si el servicio A necesita datos que son del servicio B, ¿qué NO debe hacer?
opciones:
- Pedirlos por la API de B
- [x] Entrar directamente a la base de datos de B
- Suscribirse a eventos de B
- Guardar una copia por eventos
pista: La BD de otro servicio es privada.
paso: Entrar a la BD de B lo acopla a su esquema interno.
paso: A debe pedir por la API de B o reaccionar a sus eventos.
```
