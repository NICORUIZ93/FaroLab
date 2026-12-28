# Módulo 3: Persistencia SQL con JdbcClient

**Objetivo:** guardar los pedidos de `reparto-api` en PostgreSQL: levantar la base con Docker Compose desde Spring Boot, conectarte con `DataSource` y `JdbcClient`, crear las tablas con migraciones de Flyway, escribir un repositorio con SQL y deshacer cambios con `@Transactional`.

**Punto de partida:** si vienes del capítulo 2, sigue con tu proyecto. Si empiezas aquí, descarga [`reparto-api-cap2.zip`](/starters/reparto-api-cap2.zip) (el proyecto tal como queda al final del capítulo 2, compilado y comprobado), descomprímelo con `unzip reparto-api-cap2.zip -d ~` y entra con `cd ~/reparto-api`. Necesitas JDK 25 (capítulo 0, tema 1).

**Para practicar:** sigue en `~/reparto-api` (capítulo 2). Necesitas Docker: instala **Docker Desktop** (Windows y macOS) o Docker Engine con el plugin de Compose (Linux) y comprueba con `docker compose version`. Docker debe estar abierto cuando arranques la aplicación.

**Vienes de:** [Módulo 2: Spring Web MVC](/curso/spring-boot/2).

**Sigues con:** [Módulo 4: Spring Data JPA](/curso/spring-boot/4).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 5 min

#### Explicación

Hasta el capítulo 2, los pedidos vivían en un mapa en memoria: al detener la aplicación se perdían. Ahora `PedidoService` le pide los pedidos a `PedidoRepository`, que habla SQL con PostgreSQL por medio de `JdbcClient`. La base corre en un contenedor de Docker que Spring Boot arranca solo, y Flyway crea las tablas. Lo nuevo está resaltado.

```mermaid
flowchart LR
    ctrl["PedidoController"] --> serv["PedidoService<br/>@Transactional"]
    serv --> repo["PedidoRepository<br/>JdbcClient"]
    repo --> pg[("PostgreSQL 17<br/>compose.yaml")]
    fly["Flyway<br/>V1, V2"] --> pg
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class repo,pg,fly nuevo
```

#### Ejemplos

```animacion
sb03-donde-estamos
```

**Ejemplo 1 · A dónde vas a llegar**

Así queda al final del capítulo: los pedidos están en una tabla de PostgreSQL y siguen ahí después de reiniciar.

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T23:24:05.634-05:00  INFO 20353 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : The following 1 profile is active: "dev"
2026-12-08T23:24:07.230-05:00  INFO 20353 --- [reparto-api] [utReader-stderr] o.s.boot.docker.compose.core.DockerCli   :  Container reparto-api-postgres-1 Starting 
2026-12-08T23:24:07.552-05:00  INFO 20353 --- [reparto-api] [utReader-stderr] o.s.boot.docker.compose.core.DockerCli   :  Container reparto-api-postgres-1 Started 
2026-12-08T23:24:07.576-05:00  INFO 20353 --- [reparto-api] [utReader-stderr] o.s.boot.docker.compose.core.DockerCli   :  Container reparto-api-postgres-1 Waiting 
2026-12-08T23:24:08.078-05:00  INFO 20353 --- [reparto-api] [utReader-stderr] o.s.boot.docker.compose.core.DockerCli   :  Container reparto-api-postgres-1 Healthy 
2026-12-08T23:24:11.922-05:00  INFO 20353 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T23:24:11.929-05:00  INFO 20353 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 7.046 seconds (process running for 8.001)

$ curl -s localhost:8080/pedidos/3
{"id":3,"cliente":"Marta Ruiz","direccion":"Calle 26 # 68-35","valor":32000,"estado":"CREADO","creadoEn":"2026-12-08T23:23:58"}
```

No hubo SMS al arrancar: los pedidos de ejemplo ya estaban guardados de una ejecución anterior, y el pedido 3 sigue en la base.

#### Comprueba que funciona

1. Arranca el proyecto del capítulo 2 con `./gradlew bootRun --args='--spring.profiles.active=dev'` y crea el pedido de Marta Ruiz con el `POST` del capítulo 2. Debes ver: `HTTP/1.1 201` y `Location: /pedidos/3`.
2. Detén la aplicación con `Ctrl+C`, arráncala otra vez y ejecuta `curl -s -i localhost:8080/pedidos/3`. Debes ver: `HTTP/1.1 404` con el `"title":"Pedido no encontrado"` del capítulo 2: con el mapa en memoria, el pedido se perdió. Eso es lo que este capítulo arregla.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `/pedidos/3` responde `200` → ya estás usando una base de datos; sigue al tema 2. El `POST` responde `400` → revisa las comillas del JSON como en el capítulo 2, tema 8.

### Tema 2: PostgreSQL con Docker Compose y spring-boot-docker-compose · Fundamentos · 20 min

#### Explicación

**Qué es:** en vez de instalar la base de datos en tu computador, la pides en una caja lista para usar. **Docker** corre programas en **contenedores** (cajas aisladas que traen todo lo que necesitan). **Docker Compose** lee un archivo `compose.yaml` que dice qué contenedores levantar. **`spring-boot-docker-compose`** hace que `bootRun` lo levante por ti y se conecte solo.

**Para qué sirve:** cualquiera que clone `reparto-api` tiene el mismo PostgreSQL 17 con un comando, sin instalar ni configurar usuario y clave a mano. Spring Boot lee el usuario, la clave y el puerto del `compose.yaml`.

**Cómo se hace:** agregas las dependencias de JDBC, el driver de PostgreSQL y el soporte de Compose; escribes `compose.yaml` y arrancas.

#### Ejemplos

```animacion
sb03-docker-compose
```

**Ejemplo 1 · compose.yaml y las dependencias**

En `build.gradle.kts` se agregan tres líneas: `spring-boot-starter-jdbc` (para hablar con bases SQL), `spring-boot-docker-compose` como `developmentOnly` (solo en tu computador, nunca en el `.jar` final) y el driver `postgresql` como `runtimeOnly`. `compose.yaml` va en la raíz del proyecto.

`build.gradle.kts`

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
	// Provee DataSource, HikariCP y JdbcClient para ejecutar SQL sin boilerplate
	implementation("org.springframework.boot:spring-boot-starter-jdbc")
	implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	// Solo para desarrollo local: evita empaquetar Docker Compose en el JAR final
	developmentOnly("org.springframework.boot:spring-boot-docker-compose")
	// runtimeOnly porque el código usa JDBC estándar y no importa clases del driver
	runtimeOnly("org.postgresql:postgresql")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.withType<Test> {
	useJUnitPlatform()
	testLogging {
		events("passed", "failed")
		exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL
	}
}
```

`compose.yaml`

```yaml
services:
  postgres:
    # Fija la versión del motor para evitar diferencias entre entornos del equipo
    image: 'postgres:17-alpine'
    environment:
      # Credenciales locales detectadas automáticamente por spring-boot-docker-compose
      - 'POSTGRES_DB=reparto'
      - 'POSTGRES_USER=reparto'
      - 'POSTGRES_PASSWORD=reparto'
    ports:
      # Deja que Docker asigne un puerto libre del host y evita choques locales
      - '5432'
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T23:21:50.305-05:00  INFO 5963 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : The following 1 profile is active: "dev"
2026-12-08T23:21:50.682-05:00  INFO 5963 --- [reparto-api] [           main] .s.b.d.c.l.DockerComposeLifecycleManager : Using Docker Compose file ~/reparto-api/compose.yaml
2026-12-08T23:21:52.706-05:00  INFO 5963 --- [reparto-api] [utReader-stderr] o.s.boot.docker.compose.core.DockerCli   :  Container reparto-api-postgres-1 Creating 
2026-12-08T23:21:52.771-05:00  INFO 5963 --- [reparto-api] [utReader-stderr] o.s.boot.docker.compose.core.DockerCli   :  Container reparto-api-postgres-1 Created 
2026-12-08T23:21:52.772-05:00  INFO 5963 --- [reparto-api] [utReader-stderr] o.s.boot.docker.compose.core.DockerCli   :  Container reparto-api-postgres-1 Starting 
2026-12-08T23:21:53.038-05:00  INFO 5963 --- [reparto-api] [utReader-stderr] o.s.boot.docker.compose.core.DockerCli   :  Container reparto-api-postgres-1 Started 
2026-12-08T23:21:53.092-05:00  INFO 5963 --- [reparto-api] [utReader-stderr] o.s.boot.docker.compose.core.DockerCli   :  Container reparto-api-postgres-1 Waiting 
2026-12-08T23:21:53.595-05:00  INFO 5963 --- [reparto-api] [utReader-stderr] o.s.boot.docker.compose.core.DockerCli   :  Container reparto-api-postgres-1 Healthy 
2026-12-08T23:21:58.198-05:00  INFO 5963 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T23:21:58.215-05:00  INFO 5963 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 9.413 seconds (process running for 10.415)
2026-12-08T23:21:58.220-05:00  INFO 5963 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 1
2026-12-08T23:21:58.221-05:00  INFO 5963 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Luis Peña: recibimos tu pedido 2
```

Spring Boot encontró `compose.yaml`, creó y arrancó el contenedor `reparto-api-postgres-1` y esperó a que estuviera listo (`Healthy`) antes de seguir. `ports: '5432'` deja que Docker elija un puerto libre del computador: aquí fue el `32856` (cambia en cada arranque), y Spring Boot lo descubre solo.

**Ejemplo 2 · El contenedor se detiene con la aplicación**

Cuando detienes la aplicación con `Ctrl+C`, Spring Boot también detiene el contenedor (sin borrarlo: los datos se quedan). Mientras la aplicación corre, `docker compose ps` lo muestra:

```salida
$ docker compose ps --format 'table {{.Service}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}'
SERVICE    IMAGE                STATUS         PORTS
postgres   postgres:17-alpine   Up 6 seconds   0.0.0.0:32856->5432/tcp
```

El nombre del contenedor sale de la carpeta del proyecto (`reparto-api`) y del servicio (`postgres`). Si quieres mirar la base sin arrancar la aplicación, `docker compose up -d` la levanta y `docker compose stop` la detiene.

#### Comprueba que funciona

1. Agrega las tres dependencias a `build.gradle.kts`, guarda `compose.yaml` en la raíz del proyecto (junto a `build.gradle.kts`) y arranca con `dev`. Debes ver: `Using Docker Compose file ~/reparto-api/compose.yaml`, `Container reparto-api-postgres-1 Healthy` y luego `Started RepartoApiApplication`.

2. Detén la aplicación con `Ctrl+C` y repite `docker compose ps`. Debes ver: la tabla sin la fila de `postgres`: el contenedor se detuvo con la aplicación.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «PostgreSQL con Docker Compose y spring-boot-docker-compose», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** el arranque falla al llamar a `docker` → Docker Desktop está cerrado; ábrelo, espera a que diga que está corriendo y arranca otra vez. Spring no menciona `compose.yaml` → el archivo quedó dentro de `src/` o con otro nombre; muévelo a `~/reparto-api/compose.yaml`.

### Tema 3: DataSource y JdbcClient · Fundamentos · 20 min

#### Explicación

**Qué es:** el teléfono y la llamada. Un **`DataSource`** es el objeto que entrega conexiones a la base de datos; Spring Boot crea uno con **HikariCP**, un **pool** que deja varias conexiones abiertas para reusarlas. **`JdbcClient`** es la forma moderna de Spring para mandar SQL y leer el resultado: `sql(...)`, `param(...)`, `query(...)`.

**Para qué sirve:** `reparto-api` necesita leer y escribir pedidos con SQL. Abrir una conexión nueva por cada petición sería lento; el pool las reutiliza. Con `JdbcClient` escribes la consulta y recibes objetos de Java, sin manejar `ResultSet` a mano.

**Cómo se hace:** pides el `DataSource` en un `CommandLineRunner` para ver a qué se conectó; después cambias a `JdbcClient` y haces dos consultas.

#### Ejemplos

```animacion
sb03-jdbcclient
```

**Ejemplo 1 · ¿A dónde se conectó el DataSource?**

`InfoBaseDeDatos` es una clase de prueba para este tema: pide el `DataSource`, abre una conexión y pregunta su URL. `try (...)` cierra la conexión al terminar.

`src/main/java/co/reparto/api/config/InfoBaseDeDatos.java`

```java
package co.reparto.api.config;

import java.sql.Connection;
import java.sql.SQLException;
import javax.sql.DataSource;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

// Runner temporal para inspeccionar el pool al terminar el arranque
@Component
public class InfoBaseDeDatos implements CommandLineRunner {

    private final DataSource dataSource;

    public InfoBaseDeDatos(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @Override
    public void run(String... args) throws SQLException {
        IO.println("DataSource: " + dataSource.getClass().getName());
        // try-with-resources devuelve la conexión al pool HikariCP apenas termina el bloque
        try (Connection conexion = dataSource.getConnection()) {
            IO.println("Conectado a: " + conexion.getMetaData().getURL());
        }
    }
}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T23:22:17.131-05:00  INFO 9019 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : The following 1 profile is active: "dev"
2026-12-08T23:22:26.287-05:00  INFO 9019 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T23:22:26.307-05:00  INFO 9019 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 10.888 seconds (process running for 12.115)
2026-12-08T23:22:26.321-05:00  INFO 9019 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 1
2026-12-08T23:22:26.321-05:00  INFO 9019 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Luis Peña: recibimos tu pedido 2
DataSource: com.zaxxer.hikari.HikariDataSource
2026-12-08T23:22:26.322-05:00  INFO 9019 --- [reparto-api] [           main] com.zaxxer.hikari.HikariDataSource       : HikariPool-1 - Starting...
2026-12-08T23:22:26.748-05:00  INFO 9019 --- [reparto-api] [           main] com.zaxxer.hikari.HikariDataSource       : HikariPool-1 - Start completed.
Conectado a: jdbc:postgresql://127.0.0.1:32858/reparto?ApplicationName=reparto-api
```

El `DataSource` es un `HikariDataSource`. Al pedir la primera conexión, el pool arrancó (`HikariPool-1 - Start completed`). La URL dice el puerto que eligió Docker y la base `reparto` del `compose.yaml`.

**Ejemplo 2 · Consultas con JdbcClient**

`InfoBaseDeDatos` cambia: ahora pide un `JdbcClient`. `:esquema` es un **parámetro con nombre**: el valor se pasa aparte con `param`, nunca pegado al texto del SQL.

`src/main/java/co/reparto/api/config/InfoBaseDeDatos.java`

```java
package co.reparto.api.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
public class InfoBaseDeDatos implements CommandLineRunner {

    // JdbcClient gestiona apertura/cierre del pool y evita manejar ResultSet a mano
    private final JdbcClient jdbc;

    public InfoBaseDeDatos(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void run(String... args) {
        String version = jdbc.sql("select version()")
                .query(String.class)
                .single();
        IO.println("Base de datos: " + version);

        // Parámetro con nombre (:esquema) para prevenir inyección SQL al no concatenar texto
        Integer tablas = jdbc.sql("select count(*) from information_schema.tables where table_schema = :esquema")
                .param("esquema", "public")
                .query(Integer.class)
                .single();
        IO.println("Tablas en el esquema public: " + tablas);
    }
}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T23:22:44.121-05:00  INFO 11031 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : The following 1 profile is active: "dev"
2026-12-08T23:22:47.148-05:00  INFO 11031 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T23:22:47.153-05:00  INFO 11031 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 3.909 seconds (process running for 4.445)
Base de datos: PostgreSQL 17.12 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit
Tablas en el esquema public: 0
2026-12-08T23:22:47.334-05:00  INFO 11031 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 1
2026-12-08T23:22:47.335-05:00  INFO 11031 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Luis Peña: recibimos tu pedido 2
```

`query(String.class).single()` convierte la única fila en un `String`. La base está vacía: cero tablas. La tabla de pedidos la crea Flyway en el tema 4. Borra `InfoBaseDeDatos.java` antes de seguir.

#### Comprueba que funciona

1. Guarda `InfoBaseDeDatos.java` del Ejemplo 1 y arranca con `dev`. Debes ver: `DataSource: com.zaxxer.hikari.HikariDataSource`, `HikariPool-1 - Start completed.` y `Conectado a: jdbc:postgresql://127.0.0.1:` seguido del puerto y `/reparto?ApplicationName=reparto-api`.
2. Cámbiala por la versión con `JdbcClient` y arranca. Debes ver: `Base de datos: PostgreSQL 17` y `Tablas en el esquema public: 0`.
3. Borra `InfoBaseDeDatos.java` y arranca otra vez. Debes ver: que esas líneas ya no salen y la aplicación arranca normal.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «DataSource y JdbcClient», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** el puerto de la URL no es `32858` → es normal: Docker elige uno libre en cada arranque. No aparece ninguna de las líneas → la clase no tiene `@Component` o quedó fuera de `co.reparto.api`; revisa la línea `package`.

### Tema 4: Migraciones con Flyway · Aplicación · 20 min

#### Explicación

**Qué es:** el historial de remodelaciones de una casa, con fecha y en orden. Una **migración** es un archivo SQL con un cambio a la base (crear una tabla, agregar un índice). **Flyway** ejecuta las migraciones en orden por su número (`V1__`, `V2__`) y anota en la tabla `flyway_schema_history` cuáles ya aplicó, para no repetirlas.

**Para qué sirve:** la base de `reparto-api` en tu computador, en el de tu compañero y en producción debe tener las mismas tablas. Con Flyway, cada uno arranca la aplicación y su base queda al día sola.

**Cómo se hace:** agregas el starter de Flyway y su módulo de PostgreSQL, escribes `V1__crear_pedidos.sql` en `src/main/resources/db/migration` y arrancas; luego miras la tabla con `psql`.

#### Ejemplos

```animacion
sb03-flyway
```

**Ejemplo 1 · La primera migración**

El nombre del archivo importa: `V` mayúscula, el número, **dos** guiones bajos y una descripción. `generated always as identity` hace que PostgreSQL ponga el `id`, y `check (valor > 0)` es una regla que la misma base hace cumplir.

`build.gradle.kts`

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
	// Ejecuta migraciones SQL versionadas al arrancar antes de abrir tráfico
	implementation("org.springframework.boot:spring-boot-starter-flyway")
	implementation("org.springframework.boot:spring-boot-starter-jdbc")
	implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	// Soporte de Flyway específico para sintaxis y bloqueos de PostgreSQL
	implementation("org.flywaydb:flyway-database-postgresql")
	// Excluye el soporte de Docker Compose del artefacto de producción
	developmentOnly("org.springframework.boot:spring-boot-docker-compose")
	runtimeOnly("org.postgresql:postgresql")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.withType<Test> {
	useJUnitPlatform()
	testLogging {
		events("passed", "failed")
		exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL
	}
}
```

`src/main/resources/db/migration/V1__crear_pedidos.sql`

```sql
/* Esquema inicial administrado por Flyway: nunca debe editarse una vez aplicado */
create table pedidos (
    /* La base asigna el id automáticamente para evitar colisiones entre instancias */
    id         bigint generated always as identity primary key,
    cliente    varchar(100) not null,
    direccion  varchar(200) not null,
    /* Regla de integridad en BD como última defensa si falla la validación HTTP */
    valor      integer      not null check (valor > 0),
    estado     varchar(20)  not null,
    creado_en  timestamp    not null
);
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T23:23:03.354-05:00  INFO 12690 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : The following 1 profile is active: "dev"
2026-12-08T23:23:11.863-05:00  INFO 12690 --- [reparto-api] [           main] o.f.c.i.s.JdbcTableSchemaHistory         : Schema history table "public"."flyway_schema_history" does not exist yet
2026-12-08T23:23:11.871-05:00  INFO 12690 --- [reparto-api] [           main] o.f.core.internal.command.DbValidate     : Successfully validated 1 migration (execution time 00:00.025s)
2026-12-08T23:23:11.896-05:00  INFO 12690 --- [reparto-api] [           main] o.f.c.i.s.JdbcTableSchemaHistory         : Creating Schema History table "public"."flyway_schema_history" ...
2026-12-08T23:23:12.051-05:00  INFO 12690 --- [reparto-api] [           main] o.f.core.internal.command.DbMigrate      : Current version of schema "public": << Empty Schema >>
2026-12-08T23:23:12.070-05:00  INFO 12690 --- [reparto-api] [           main] o.f.core.internal.command.DbMigrate      : Migrating schema "public" to version "1 - crear pedidos"
2026-12-08T23:23:12.154-05:00  INFO 12690 --- [reparto-api] [           main] o.f.core.internal.command.DbMigrate      : Successfully applied 1 migration to schema "public", now at version v1 (execution time 00:00.029s)
2026-12-08T23:23:12.354-05:00  INFO 12690 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T23:23:12.373-05:00  INFO 12690 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 10.68 seconds (process running for 11.841)
2026-12-08T23:23:12.381-05:00  INFO 12690 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 1
2026-12-08T23:23:12.383-05:00  INFO 12690 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Luis Peña: recibimos tu pedido 2

$ docker compose exec postgres psql -U reparto -c '\d pedidos'
                                    Table "public.pedidos"
  Column   |            Type             | Collation | Nullable |           Default            
-----------+-----------------------------+-----------+----------+------------------------------
 id        | bigint                      |           | not null | generated always as identity
 cliente   | character varying(100)      |           | not null | 
 direccion | character varying(200)      |           | not null | 
 valor     | integer                     |           | not null | 
 estado    | character varying(20)       |           | not null | 
 creado_en | timestamp without time zone |           | not null | 
Indexes:
    "pedidos_pkey" PRIMARY KEY, btree (id)
Check constraints:
    "pedidos_valor_check" CHECK (valor > 0)


$ docker compose exec postgres psql -U reparto -c 'select version, description, success from flyway_schema_history'
 version |  description  | success 
---------+---------------+---------
 1       | crear pedidos | t
(1 row)
```

Flyway vio la base vacía, creó su tabla de historial, aplicó la versión 1 y quedó «now at version v1». `\d pedidos` (un comando de `psql`) muestra la tabla con sus columnas y la regla del valor. Los pedidos de ejemplo aún van a la memoria: el servicio cambia en el tema 5.

**Ejemplo 2 · Arrancar otra vez no repite nada**

No cambia ningún archivo. En el siguiente arranque, Flyway compara los archivos con su historial:

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T23:23:26.472-05:00  INFO 15296 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : The following 1 profile is active: "dev"
2026-12-08T23:23:34.020-05:00  INFO 15296 --- [reparto-api] [           main] o.f.core.internal.command.DbValidate     : Successfully validated 1 migration (execution time 00:00.040s)
2026-12-08T23:23:34.087-05:00  INFO 15296 --- [reparto-api] [           main] o.f.core.internal.command.DbMigrate      : Current version of schema "public": 1
2026-12-08T23:23:34.096-05:00  INFO 15296 --- [reparto-api] [           main] o.f.core.internal.command.DbMigrate      : Schema "public" is up to date. No migration necessary.
2026-12-08T23:23:34.258-05:00  INFO 15296 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T23:23:34.288-05:00  INFO 15296 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 9.086 seconds (process running for 10.369)
2026-12-08T23:23:34.302-05:00  INFO 15296 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 1
2026-12-08T23:23:34.303-05:00  INFO 15296 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Luis Peña: recibimos tu pedido 2
```

«Schema "public" is up to date. No migration necessary.»: la versión 1 ya estaba aplicada, así que no la ejecutó otra vez.

#### Comprueba que funciona

1. Agrega Flyway a `build.gradle.kts`, guarda `V1__crear_pedidos.sql` en `src/main/resources/db/migration` y arranca con `dev`. Debes ver: `Migrating schema "public" to version "1 - crear pedidos"` y `now at version v1`.
2. Detén y arranca otra vez. Debes ver: `Schema "public" is up to date. No migration necessary.`


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Migraciones con Flyway», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** Flyway no aplica nada ni menciona migraciones → el archivo está en otra carpeta o el nombre tiene un solo guion bajo (`V1_crear`); debe ser `V1__crear_pedidos.sql`. `psql` dice que no encuentra el servicio → ejecuta el comando desde `~/reparto-api`, donde está `compose.yaml`.

### Tema 5: Consultas con JdbcClient: el repositorio de pedidos · Aplicación · 25 min

#### Explicación

**Qué es:** el archivador de la oficina: solo él sabe en qué cajón va cada papel. Un **repositorio** es la clase que guarda y busca objetos en la base. **`@Repository`** es como `@Service`, pero dice que la clase habla con la base de datos, y Spring traduce sus errores de SQL a excepciones propias.

**Para qué sirve:** `PedidoService` no debe saber SQL. `PedidoRepository` lo esconde: el servicio pide `guardar` o `buscar` y recibe un `Pedido`. Ahora los pedidos de Reparto sobreviven a un reinicio.

**Cómo se hace:** escribes `PedidoRepository` con `JdbcClient`, cambias el servicio para usarlo en vez del mapa y compruebas que los datos siguen después de reiniciar.

#### Ejemplos

```animacion
sb03-repositorio
```

**Ejemplo 1 · PedidoRepository con JdbcClient**

`query(Pedido.class)` convierte cada fila en un `Pedido`: la columna `creado_en` llena el campo `creadoEn` y el texto `CREADO` se vuelve el enum. `KeyHolder` recibe el `id` que generó PostgreSQL. `PedidosDeEjemplo` ahora solo crea pedidos si la tabla está vacía.

`src/main/java/co/reparto/api/pedido/PedidoRepository.java`

<details>
<summary>Red de seguridad: ver código completo (60 líneas)</summary>

```java
package co.reparto.api.pedido;

import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

// Marca la capa de persistencia y traduce excepciones SQL a jerarquía de Spring
@Repository
public class PedidoRepository {

    // Lista explícita de columnas para evitar rupturas si la tabla crece después
    private static final String COLUMNAS = "select id, cliente, direccion, valor, estado, creado_en from pedidos";

    private final JdbcClient jdbc;

    public PedidoRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public Pedido guardar(Pedido pedido) {
        // KeyHolder captura el id autogenerado por PostgreSQL en el mismo insert
        KeyHolder llave = new GeneratedKeyHolder();
        jdbc.sql("""
                insert into pedidos (cliente, direccion, valor, estado, creado_en)
                values (:cliente, :direccion, :valor, :estado, :creadoEn)
                """)
                .param("cliente", pedido.cliente())
                .param("direccion", pedido.direccion())
                .param("valor", pedido.valor())
                // Guarda el enum como texto explícito para no depender de su orden numérico
                .param("estado", pedido.estado().name())
                .param("creadoEn", pedido.creadoEn())
                .update(llave, "id");
        Long id = llave.getKeyAs(Long.class);
        return new Pedido(id, pedido.cliente(), pedido.direccion(), pedido.valor(), pedido.estado(), pedido.creadoEn());
    }

    public List<Pedido> listar() {
        return jdbc.sql(COLUMNAS + " order by id")
                .query(Pedido.class)
                .list();
    }

    public List<Pedido> listarPorEstado(EstadoPedido estado) {
        return jdbc.sql(COLUMNAS + " where estado = :estado order by id")
                .param("estado", estado.name())
                .query(Pedido.class)
                .list();
    }

    public Optional<Pedido> buscar(long id) {
        return jdbc.sql(COLUMNAS + " where id = :id")
                .param("id", id)
                .query(Pedido.class)
                .optional();
    }
}
```

</details>

`src/main/java/co/reparto/api/pedido/PedidoService.java`

<details>
<summary>Red de seguridad: ver código completo (49 líneas)</summary>

```java
package co.reparto.api.pedido;

import co.reparto.api.notificacion.Notificador;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

@Service
public class PedidoService {

    // Delega el acceso a PostgreSQL para mantener el servicio libre de SQL
    private final PedidoRepository repositorio;
    private final Notificador notificador;
    private final Clock reloj;

    public PedidoService(PedidoRepository repositorio, @Qualifier("notificadorSms") Notificador notificador,
            Clock reloj) {
        this.repositorio = repositorio;
        this.notificador = notificador;
        this.reloj = reloj;
    }

    public Pedido crear(CrearPedidoRequest datos) {
        LocalDateTime ahora = LocalDateTime.now(reloj).truncatedTo(ChronoUnit.SECONDS);
        // Pasa id null porque PostgreSQL genera la llave primaria al insertar
        Pedido nuevo = new Pedido(null, datos.cliente(), datos.direccion(), datos.valor(), EstadoPedido.CREADO, ahora);
        Pedido pedido = repositorio.guardar(nuevo);
        // Notifica después de guardar para disponer del id asignado por la base
        notificador.avisar(pedido.cliente(), "recibimos tu pedido " + pedido.id());
        return pedido;
    }

    public List<Pedido> listar() {
        return repositorio.listar();
    }

    public List<Pedido> listarPorEstado(EstadoPedido estado) {
        return repositorio.listarPorEstado(estado);
    }

    public Pedido buscar(long id) {
        // Traduce la ausencia en BD a excepción de dominio sin exponer Optional
        return repositorio.buscar(id)
                .orElseThrow(() -> new PedidoNoEncontradoException(id));
    }
}
```

</details>

`src/main/java/co/reparto/api/pedido/PedidosDeEjemplo.java`

```java
package co.reparto.api.pedido;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

@Component
@Profile("dev")
public class PedidosDeEjemplo implements CommandLineRunner {

    private final PedidoService servicio;

    public PedidosDeEjemplo(PedidoService servicio) {
        this.servicio = servicio;
    }

    @Override
    public void run(String... args) {
        if (!servicio.listar().isEmpty()) {
            return;
        }
        servicio.crear(new CrearPedidoRequest("Ana Gómez", "Calle 80 # 15-20", 18000));
        servicio.crear(new CrearPedidoRequest("Luis Peña", "Carrera 7 # 72-10", 25000));
    }
}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T23:23:51.734-05:00  INFO 17700 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : The following 1 profile is active: "dev"
2026-12-08T23:23:55.832-05:00  INFO 17700 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T23:23:55.838-05:00  INFO 17700 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 4.838 seconds (process running for 5.532)
2026-12-08T23:23:55.896-05:00  INFO 17700 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 1
2026-12-08T23:23:55.898-05:00  INFO 17700 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Luis Peña: recibimos tu pedido 2
2026-12-08T23:23:58.033-05:00  INFO 17700 --- [reparto-api] [nio-8080-exec-2] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Marta Ruiz: recibimos tu pedido 3

$ curl -s localhost:8080/pedidos
[{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-08T23:23:55"},{"id":2,"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000,"estado":"CREADO","creadoEn":"2026-12-08T23:23:55"}]

$ curl -s -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Marta Ruiz","direccion":"Calle 26 # 68-35","valor":32000}'
{"id":3,"cliente":"Marta Ruiz","direccion":"Calle 26 # 68-35","valor":32000,"estado":"CREADO","creadoEn":"2026-12-08T23:23:58"}

$ docker compose exec postgres psql -U reparto -c 'select id, cliente, valor, estado from pedidos'
 id |  cliente   | valor | estado 
----+------------+-------+--------
  1 | Ana Gómez  | 18000 | CREADO
  2 | Luis Peña  | 25000 | CREADO
  3 | Marta Ruiz | 32000 | CREADO
(3 rows)
```

`psql` muestra los tres pedidos en la tabla. Las comillas triples (`"""`) son un **bloque de texto** de Java: el SQL se escribe en varias líneas, tal como se lee.

**Ejemplo 2 · Los datos sobreviven al reinicio**

Detén la aplicación con `Ctrl+C` y vuelve a arrancarla. No cambia ningún archivo.

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T23:24:05.634-05:00  INFO 20353 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : The following 1 profile is active: "dev"
2026-12-08T23:24:07.230-05:00  INFO 20353 --- [reparto-api] [utReader-stderr] o.s.boot.docker.compose.core.DockerCli   :  Container reparto-api-postgres-1 Starting 
2026-12-08T23:24:07.552-05:00  INFO 20353 --- [reparto-api] [utReader-stderr] o.s.boot.docker.compose.core.DockerCli   :  Container reparto-api-postgres-1 Started 
2026-12-08T23:24:07.576-05:00  INFO 20353 --- [reparto-api] [utReader-stderr] o.s.boot.docker.compose.core.DockerCli   :  Container reparto-api-postgres-1 Waiting 
2026-12-08T23:24:08.078-05:00  INFO 20353 --- [reparto-api] [utReader-stderr] o.s.boot.docker.compose.core.DockerCli   :  Container reparto-api-postgres-1 Healthy 
2026-12-08T23:24:11.922-05:00  INFO 20353 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T23:24:11.929-05:00  INFO 20353 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 7.046 seconds (process running for 8.001)

$ curl -s localhost:8080/pedidos/3
{"id":3,"cliente":"Marta Ruiz","direccion":"Calle 26 # 68-35","valor":32000,"estado":"CREADO","creadoEn":"2026-12-08T23:23:58"}
```

No hay SMS al arrancar: `PedidosDeEjemplo` vio que la tabla ya tenía pedidos. El pedido 3, creado en la ejecución anterior, sigue ahí.

#### Comprueba que funciona

1. Guarda `PedidoRepository`, el nuevo `PedidoService` y `PedidosDeEjemplo`, arranca con `dev` y crea el pedido de Marta Ruiz. Debes ver: `{"id":3,"cliente":"Marta Ruiz",…}`.
2. Detén la aplicación, arráncala otra vez y ejecuta `curl -s localhost:8080/pedidos/3`. Debes ver: el pedido de `"Marta Ruiz"`, y ningún SMS al arrancar.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Consultas con JdbcClient: el repositorio de pedidos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** después de reiniciar, `/pedidos/3` da `404` → el servicio todavía usa el mapa en memoria; reemplázalo completo por la versión que recibe `PedidoRepository`. Al arrancar salen otra vez los SMS de Ana y Luis → `PedidosDeEjemplo` no revisa si la tabla está vacía; usa la versión del Ejemplo 1.

### Tema 6: @Transactional y el rollback · Aplicación · 25 min

#### Explicación

**Qué es:** una transferencia bancaria: o se descuenta de una cuenta y se suma a la otra, o no pasa nada. Una **transacción** agrupa varias operaciones de la base para que se guarden todas o ninguna. **`@Transactional`** en un método hace que Spring abra una transacción al entrar y la confirme al salir; si sale una excepción, hace **rollback** (deshace todo).

**Para qué sirve:** un restaurante manda un lote de pedidos a `reparto-api`. Si el segundo está mal, el primero no debe quedar guardado a medias: el restaurante reintentaría y lo duplicaría.

**Cómo se hace:** agregas `POST /pedidos/lote` sin `@Transactional`, mandas un lote con un pedido malo y miras la tabla; luego pones `@Transactional` y repites.

#### Ejemplos

```animacion
sb03-transactional
```

**Ejemplo 1 · Sin transacción: se guarda la mitad**

El servicio agrega `crearVarios` y el controlador, `POST /pedidos/lote`. Este método no lleva `@Valid` a propósito: así el pedido de valor 0 llega hasta la base y la regla `check` lo rechaza.

`src/main/java/co/reparto/api/pedido/PedidoService.java`

<details>
<summary>Red de seguridad: ver código completo (54 líneas)</summary>

```java
package co.reparto.api.pedido;

import co.reparto.api.notificacion.Notificador;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

@Service
public class PedidoService {

    private final PedidoRepository repositorio;
    private final Notificador notificador;
    private final Clock reloj;

    public PedidoService(PedidoRepository repositorio, @Qualifier("notificadorSms") Notificador notificador,
            Clock reloj) {
        this.repositorio = repositorio;
        this.notificador = notificador;
        this.reloj = reloj;
    }

    public Pedido crear(CrearPedidoRequest datos) {
        LocalDateTime ahora = LocalDateTime.now(reloj).truncatedTo(ChronoUnit.SECONDS);
        // Delega la generación del id a la secuencia de PostgreSQL
        Pedido nuevo = new Pedido(null, datos.cliente(), datos.direccion(), datos.valor(), EstadoPedido.CREADO, ahora);
        Pedido pedido = repositorio.guardar(nuevo);
        notificador.avisar(pedido.cliente(), "recibimos tu pedido " + pedido.id());
        return pedido;
    }

    // Sin @Transactional cada insert hace commit aparte y deja el lote a medias si falla uno
    public List<Pedido> crearVarios(List<CrearPedidoRequest> lote) {
        return lote.stream()
                .map(this::crear)
                .toList();
    }

    public List<Pedido> listar() {
        return repositorio.listar();
    }

    public List<Pedido> listarPorEstado(EstadoPedido estado) {
        return repositorio.listarPorEstado(estado);
    }

    public Pedido buscar(long id) {
        // Lanza excepción de dominio para que @RestControllerAdvice responda 404
        return repositorio.buscar(id)
                .orElseThrow(() -> new PedidoNoEncontradoException(id));
    }
}
```

</details>

`src/main/java/co/reparto/api/pedido/PedidoController.java`

<details>
<summary>Red de seguridad: ver código completo (50 líneas)</summary>

```java
package co.reparto.api.pedido;

import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/pedidos")
public class PedidoController {

    private final PedidoService servicio;

    public PedidoController(PedidoService servicio) {
        this.servicio = servicio;
    }

    @GetMapping
    public List<Pedido> listar(@RequestParam(required = false) EstadoPedido estado) {
        if (estado == null) {
            return servicio.listar();
        }
        return servicio.listarPorEstado(estado);
    }

    @GetMapping("/{id}")
    public Pedido buscar(@PathVariable long id) {
        return servicio.buscar(id);
    }

    // Valida el pedido unitario antes de delegar y devuelve 201 con su Location
    @PostMapping
    public ResponseEntity<Pedido> crear(@Valid @RequestBody CrearPedidoRequest datos) {
        Pedido pedido = servicio.crear(datos);
        return ResponseEntity.created(URI.create("/pedidos/" + pedido.id())).body(pedido);
    }

    // Omite @Valid aquí a propósito para demostrar cómo el check en BD detiene el lote
    @PostMapping("/lote")
    public List<Pedido> crearVarios(@RequestBody List<CrearPedidoRequest> lote) {
        return servicio.crearVarios(lote);
    }
}
```

</details>

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T23:24:24.279-05:00  INFO 21647 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : The following 1 profile is active: "dev"
2026-12-08T23:24:28.204-05:00  INFO 21647 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T23:24:28.211-05:00  INFO 21647 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 4.674 seconds (process running for 5.199)
2026-12-08T23:24:29.816-05:00  INFO 21647 --- [reparto-api] [nio-8080-exec-1] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Pedro Gil: recibimos tu pedido 4
2026-12-08T23:24:29.826-05:00 ERROR 21647 --- [reparto-api] [nio-8080-exec-1] o.a.c.c.C.[.[.[/].[dispatcherServlet]    : Servlet.service() for servlet [dispatcherServlet] in context with path [] threw exception [Request processing failed: org.springframework.dao.DataIntegrityViolationException: PreparedStatementCallback; SQL [insert into pedidos (cliente, direccion, valor, estado, creado_en)
]; ERROR: new row for relation "pedidos" violates check constraint "pedidos_valor_check"
org.postgresql.util.PSQLException: ERROR: new row for relation "pedidos" violates check constraint "pedidos_valor_check"

$ curl -s -i -X POST localhost:8080/pedidos/lote -H 'Content-Type: application/json' -d '[{"cliente":"Pedro Gil","direccion":"Calle 45 # 13-20","valor":15000},{"cliente":"Sara Díaz","direccion":"Calle 72 # 10-07","valor":0}]'
HTTP/1.1 500 
Content-Type: application/json
Transfer-Encoding: chunked
Date: Wed, 09 Dec 2026 04:24:29 GMT
Connection: close

{"timestamp":"2026-12-09T04:24:29.837Z","status":500,"error":"Internal Server Error","path":"/pedidos/lote"}

$ docker compose exec postgres psql -U reparto -c 'select id, cliente, valor from pedidos'
 id |  cliente   | valor 
----+------------+-------
  1 | Ana Gómez  | 18000
  2 | Luis Peña  | 25000
  3 | Marta Ruiz | 32000
  4 | Pedro Gil  | 15000
(4 rows)
```

La respuesta es `500`, pero Pedro Gil quedó guardado (pedido 4): cada `insert` se confirmó apenas se ejecutó. El lote quedó a medias.

**Ejemplo 2 · Con @Transactional: todo o nada**

Solo cambia `crearVarios`: lleva `@Transactional`. Se manda otro lote con el mismo error.

`src/main/java/co/reparto/api/pedido/PedidoService.java`

<details>
<summary>Red de seguridad: ver código completo (56 líneas)</summary>

```java
package co.reparto.api.pedido;

import co.reparto.api.notificacion.Notificador;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PedidoService {

    private final PedidoRepository repositorio;
    private final Notificador notificador;
    private final Clock reloj;

    public PedidoService(PedidoRepository repositorio, @Qualifier("notificadorSms") Notificador notificador,
            Clock reloj) {
        this.repositorio = repositorio;
        this.notificador = notificador;
        this.reloj = reloj;
    }

    public Pedido crear(CrearPedidoRequest datos) {
        LocalDateTime ahora = LocalDateTime.now(reloj).truncatedTo(ChronoUnit.SECONDS);
        Pedido nuevo = new Pedido(null, datos.cliente(), datos.direccion(), datos.valor(), EstadoPedido.CREADO, ahora);
        Pedido pedido = repositorio.guardar(nuevo);
        // Efecto externo fuera de la BD: no se revierte ante rollback SQL
        notificador.avisar(pedido.cliente(), "recibimos tu pedido " + pedido.id());
        return pedido;
    }

    // Envuelve todo el lote en una transacción: ante RuntimeException revierte todos los insert
    @Transactional
    public List<Pedido> crearVarios(List<CrearPedidoRequest> lote) {
        return lote.stream()
                .map(this::crear)
                .toList();
    }

    public List<Pedido> listar() {
        return repositorio.listar();
    }

    public List<Pedido> listarPorEstado(EstadoPedido estado) {
        return repositorio.listarPorEstado(estado);
    }

    public Pedido buscar(long id) {
        // Excepción de dominio manejada centralmente como 404
        return repositorio.buscar(id)
                .orElseThrow(() -> new PedidoNoEncontradoException(id));
    }
}
```

</details>

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T23:24:41.315-05:00  INFO 24195 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : The following 1 profile is active: "dev"
2026-12-08T23:24:45.558-05:00  INFO 24195 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T23:24:45.565-05:00  INFO 24195 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 4.964 seconds (process running for 5.615)
2026-12-08T23:24:47.115-05:00  INFO 24195 --- [reparto-api] [nio-8080-exec-1] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Nora Vélez: recibimos tu pedido 6
2026-12-08T23:24:47.129-05:00 ERROR 24195 --- [reparto-api] [nio-8080-exec-1] o.a.c.c.C.[.[.[/].[dispatcherServlet]    : Servlet.service() for servlet [dispatcherServlet] in context with path [] threw exception [Request processing failed: org.springframework.dao.DataIntegrityViolationException: PreparedStatementCallback; SQL [insert into pedidos (cliente, direccion, valor, estado, creado_en)
]; ERROR: new row for relation "pedidos" violates check constraint "pedidos_valor_check"
org.postgresql.util.PSQLException: ERROR: new row for relation "pedidos" violates check constraint "pedidos_valor_check"

$ curl -s -i -X POST localhost:8080/pedidos/lote -H 'Content-Type: application/json' -d '[{"cliente":"Nora Vélez","direccion":"Calle 45 # 13-20","valor":15000},{"cliente":"Sara Díaz","direccion":"Calle 72 # 10-07","valor":0}]'
HTTP/1.1 500 
Content-Type: application/json
Transfer-Encoding: chunked
Date: Wed, 09 Dec 2026 04:24:47 GMT
Connection: close

{"timestamp":"2026-12-09T04:24:47.144Z","status":500,"error":"Internal Server Error","path":"/pedidos/lote"}

$ docker compose exec postgres psql -U reparto -c 'select id, cliente, valor from pedidos'
 id |  cliente   | valor 
----+------------+-------
  1 | Ana Gómez  | 18000
  2 | Luis Peña  | 25000
  3 | Marta Ruiz | 32000
  4 | Pedro Gil  | 15000
(4 rows)
```

Nora Vélez no está en la tabla: al fallar el segundo `insert`, Spring deshizo el primero. Fíjate en el log: su SMS sí salió («pedido 6»), porque el aviso no es parte de la base. Ese problema se resuelve con eventos en el capítulo 8.

#### Comprueba que funciona

1. Agrega `crearVarios` sin `@Transactional` y `POST /pedidos/lote`, reinicia y manda el lote de Pedro Gil y Sara Díaz. Debes ver: `HTTP/1.1 500`, y en `psql`, `4 | Pedro Gil  | 15000` en la tabla: el lote quedó a medias.
2. Pon `@Transactional` en `crearVarios`, reinicia y manda el lote de Nora Vélez y Sara Díaz. Debes ver: `HTTP/1.1 500` otra vez.
3. Repite la consulta `select id, cliente, valor from pedidos`. Debes ver: `(4 rows)` y ninguna fila de Nora Vélez: Spring deshizo su `insert`.
4. **Rompe y comprueba · 2 min:** comenta la línea `@Transactional` de `crearVarios` en `PedidoService.java`, reinicia y reenvía el lote con `"valor":0` en el segundo elemento; la API seguirá respondiendo `HTTP/1.1 500` por `pedidos_valor_check`, pero el primer cliente sí quedará persistido en PostgreSQL. Descomenta `@Transactional`, reinicia y limpia la fila sobrante en `psql`.

**Si no ves eso:** Nora Vélez sí quedó guardada → falta el `import org.springframework.transaction.annotation.Transactional`, el método no es `public`, o lo llamaste desde otro método de la misma clase; llámalo desde el controlador como en el ejemplo. Responde `400` en vez de `500` → pusiste `@Valid` en el lote; quítalo para este ejemplo.

### Tema 7: El error más común: Flyway «checksum mismatch» · Aplicación · 15 min

#### Explicación

**Qué es:** reescribir a escondidas una página del historial de la remodelación. Flyway guarda un **checksum** (un número calculado con el contenido) de cada migración aplicada. Si cambias un archivo que ya se aplicó, el número no coincide y Flyway detiene el arranque con **Migration checksum mismatch**.

**Para qué sirve reconocerlo:** en `reparto-api` pasa cuando agregas algo a `V1__crear_pedidos.sql` en vez de crear una migración nueva. Las bases que ya tenían la versión 1 nunca recibirían el cambio, por eso Flyway se niega a seguir.

**Cómo se hace:** editas `V1`, lees el error, devuelves `V1` como estaba y pones el cambio en `V2__indice_estado.sql`.

#### Ejemplos

```animacion
sb03-checksum
```

**Ejemplo 1 · Editar una migración ya aplicada**

Se agrega un índice al final de `V1__crear_pedidos.sql` (un **índice** acelera las búsquedas por esa columna).

`src/main/resources/db/migration/V1__crear_pedidos.sql`

```sql
create table pedidos (
    /* Secuencia gestionada por PostgreSQL para asegurar unicidad entre peticiones */
    id         bigint generated always as identity primary key,
    cliente    varchar(100) not null,
    direccion  varchar(200) not null,
    /* Protege la invariante de negocio directamente en el motor relacional */
    valor      integer      not null check (valor > 0),
    estado     varchar(20)  not null,
    creado_en  timestamp    not null
);

/* Editado sobre V1 ya aplicado: provoca checksum mismatch porque cambia su huella */
create index pedidos_estado_idx on pedidos (estado);
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-08T23:24:59.808-05:00 ERROR 25776 --- [reparto-api] [           main] o.s.boot.SpringApplication               : Application run failed
Caused by: org.flywaydb.core.api.exception.FlywayValidateException: Validate failed: Migrations have failed validation
Migration checksum mismatch for migration version 1
-> Applied to database : 229376540
-> Resolved locally    : -97438911
Either revert the changes to the migration, or run repair to update the schema history.
BUILD FAILED in 10s
```

El checksum guardado en la base (`Applied to database`) no es el del archivo (`Resolved locally`). La última línea da las dos salidas: devolver el archivo o `repair`. `repair` solo sirve si el cambio no importa: le dice a Flyway que acepte el archivo nuevo sin ejecutarlo.

**Ejemplo 2 · El arreglo: una migración nueva**

`V1__crear_pedidos.sql` vuelve a ser el del tema 4 y el índice va en un archivo nuevo:

`src/main/resources/db/migration/V2__indice_estado.sql`

```sql
create index pedidos_estado_idx on pedidos (estado);
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T23:25:11.810-05:00  INFO 28437 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : The following 1 profile is active: "dev"
2026-12-08T23:25:18.800-05:00  INFO 28437 --- [reparto-api] [           main] o.f.core.internal.command.DbValidate     : Successfully validated 2 migrations (execution time 00:00.071s)
2026-12-08T23:25:18.873-05:00  INFO 28437 --- [reparto-api] [           main] o.f.core.internal.command.DbMigrate      : Current version of schema "public": 1
2026-12-08T23:25:18.896-05:00  INFO 28437 --- [reparto-api] [           main] o.f.core.internal.command.DbMigrate      : Migrating schema "public" to version "2 - indice estado"
2026-12-08T23:25:18.943-05:00  INFO 28437 --- [reparto-api] [           main] o.f.core.internal.command.DbMigrate      : Successfully applied 1 migration to schema "public", now at version v2 (execution time 00:00.026s)
2026-12-08T23:25:19.691-05:00  INFO 28437 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T23:25:19.700-05:00  INFO 28437 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 9.044 seconds (process running for 9.93)

$ docker compose exec postgres psql -U reparto -c 'select version, description, success from flyway_schema_history order by installed_rank'
 version |  description  | success 
---------+---------------+---------
 1       | crear pedidos | t
 2       | indice estado | t
(2 rows)


$ curl -s 'localhost:8080/pedidos?estado=CREADO'
[{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-08T23:23:55"},{"id":2,"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000,"estado":"CREADO","creadoEn":"2026-12-08T23:23:55"},{"id":3,"cliente":"Marta Ruiz","direccion":"Calle 26 # 68-35","valor":32000,"estado":"CREADO","creadoEn":"2026-12-08T23:23:58"},{"id":4,"cliente":"Pedro Gil","direccion":"Calle 45 # 13-20","valor":15000,"estado":"CREADO","creadoEn":"2026-12-08T23:24:29"}]
```

Flyway validó la versión 1 (otra vez coincide) y aplicó la 2. Regla de oro: una migración aplicada no se toca; cada cambio es una migración nueva. Este es el proyecto con el que empieza el capítulo 4. Si ejecutas `./gradlew test` ahora, la prueba `contextLoads` falla («Failed to determine a suitable driver class»): en las pruebas Docker Compose no se arranca. Lo resuelves en el capítulo 5.

#### Comprueba que funciona

1. Agrega el índice al final de `V1__crear_pedidos.sql` y arranca. Debes ver: `Migration checksum mismatch for migration version 1` y `BUILD FAILED`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El error más común: Flyway «checksum mismatch»», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** el error de checksum sigue después de devolver `V1` → el archivo no quedó idéntico (un espacio o una línea en blanco de más también cuenta); cópialo otra vez del tema 4. `V2` no se aplica → revisa los dos guiones bajos del nombre y que esté en la misma carpeta que `V1`.

### Tema 8: Multi-empresa (multi-tenant) · Experto · 50 min

#### Explicación

Una aplicación **multi-tenant** atiende a varias empresas con el mismo despliegue, y **ninguna puede ver datos de otra**. Hay tres formas de separarlas: una columna `empresa` en cada tabla (barata), un esquema por empresa o una base de datos por empresa (más aislamiento, más costo).

Aquí se usa la columna. Un filtro lee la empresa de la petición y la guarda en un `ScopedValue`. En producción la empresa sale del **token de sesión**, nunca de una cabecera que el cliente pueda inventar, y conviene reforzar con seguridad por filas en la base.

#### Ejemplos

```animacion
sbx-tenant
```

**Preparación** (proyecto aparte; usa el Gradle Wrapper de tu `reparto-api`)

```bash
mkdir -p ~/spring-extra/tenant/src/main/java/demo && cd ~/spring-extra/tenant
cp -r ~/reparto-api/gradle ~/reparto-api/gradlew .
```

`settings.gradle.kts`

```kotlin
rootProject.name = "extra"
```

`build.gradle.kts`

```kotlin
plugins {
    java
    id("org.springframework.boot") version "4.2.0"
    id("io.spring.dependency-management") version "1.1.7"
}

java { toolchain { languageVersion = JavaLanguageVersion.of(25) } }
repositories { mavenCentral() }

dependencies {
    implementation("org.springframework.boot:spring-boot-starter-webmvc")
    testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
    implementation("org.springframework.boot:spring-boot-starter-jdbc")
    runtimeOnly("com.h2database:h2")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.test {
    useJUnitPlatform()
    testLogging { showStandardStreams = false; events("passed", "failed") }
}
```

`src/main/java/demo/App.java`

```java
package demo;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class App {
    public static void main(String[] args) {
        SpringApplication.run(App.class, args);
    }
}
```

`src/main/resources/schema.sql`

```sql
CREATE TABLE pedido (id INT PRIMARY KEY, empresa VARCHAR(20) NOT NULL, detalle VARCHAR(50));
```

`src/main/resources/data.sql`

```sql
INSERT INTO pedido VALUES (1, 'acme', 'cajas'), (2, 'globex', 'cintas'), (3, 'acme', 'sellos');
```

`src/main/java/demo/Empresa.java`

```java
package demo;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/** Saca la empresa de la petición y la deja disponible mientras dura. */
@Component
public class Empresa extends OncePerRequestFilter {
    static final ScopedValue<String> ACTUAL = ScopedValue.newInstance();

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain cadena)
            throws ServletException, IOException {
        var empresa = req.getHeader("X-Empresa");
        if (empresa == null) {
            res.sendError(400, "falta X-Empresa");
            return;
        }
        ScopedValue.where(ACTUAL, empresa).<Void, RuntimeException>call(() -> {
            try {
                cadena.doFilter(req, res);
            } catch (IOException | ServletException e) {
                throw new IllegalStateException(e);
            }
            return null;
        });
    }
}
```

`src/main/java/demo/PedidoController.java`

```java
package demo;

import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PedidoController {
    private final JdbcClient jdbc;

    PedidoController(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/pedidos")
    List<String> pedidos() {
        return jdbc.sql("SELECT detalle FROM pedido WHERE empresa = ? ORDER BY id")
            .param(Empresa.ACTUAL.get())
            .query(String.class).list();
    }
}
```

`src/test/java/demo/AislamientoTest.java`

```java
package demo;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@SpringBootTest
@AutoConfigureMockMvc
class AislamientoTest {
    @Autowired MockMvcTester mvc;

    @Test
    void cadaEmpresaVeSoloLoSuyo() {
        assertThat(mvc.get().uri("/pedidos").header("X-Empresa", "acme"))
            .bodyText().isEqualTo("[\"cajas\",\"sellos\"]");
        assertThat(mvc.get().uri("/pedidos").header("X-Empresa", "globex"))
            .bodyText().isEqualTo("[\"cintas\"]");
        assertThat(mvc.get().uri("/pedidos")).hasStatus(400);
    }
}
```

```bash
./gradlew test
```

```salida
AislamientoTest > cadaEmpresaVeSoloLoSuyo() PASSED

BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Cada empresa recibe solo sus pedidos y sin cabecera la respuesta es 400.
2. **Rompe y comprueba · 3 min:** en `PedidoController` cambia `WHERE empresa = ?` por `WHERE ? IS NOT NULL`: `acme` ve pedidos ajenos y la prueba lo detecta.

**Si no ves eso:** `schema.sql` y `data.sql` van en `src/main/resources`.

## Autoevaluación del capítulo

```practica
id: sb3-params
pregunta: Con JdbcClient, para evitar SQL Injection, los datos del usuario se pasan como...
opciones:
- Texto concatenado en el SQL
- [x] Parámetros (placeholders), no concatenados en la cadena SQL
- Comentarios
- Variables globales
pista: Nunca pegar la entrada del usuario dentro del SQL.
paso: Concatenar la entrada permite inyectar SQL malicioso.
paso: Los parámetros se envían aparte, así el texto nunca se interpreta como SQL.
```

```practica
id: sb3-jdbcclient
pregunta: JdbcClient frente a un ORM como JPA, ¿qué ofrece?
opciones:
- Mapeo automático de entidades
- [x] Control directo del SQL que escribes tú, con una API fluida
- Migraciones automáticas
- Caché de segundo nivel
pista: Es SQL directo, no mapeo objeto-relacional.
paso: JPA genera el SQL por ti a partir de entidades.
paso: JdbcClient te deja escribir el SQL y mapear el resultado a mano.
```
