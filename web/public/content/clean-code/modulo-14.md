# Módulo 14: El adaptador de persistencia paso a paso

**Objetivo:** guardar los pedidos de Reparto en una base de datos con Spring Data JPA y H2: escribir `PedidoJpaEntity` separada de `Pedido`, el repositorio de Spring Data, el adaptador `PedidoPersistenceAdapter` con su mapeo, y cambiar el adaptador en memoria por el de JPA sin tocar el dominio ni el servicio.

**Vienes de:** [Módulo 13: El adaptador web paso a paso](/curso/clean-code/13).

**Sigues con:** [Módulo 15: Un adaptador hacia afuera: el notificador](/curso/clean-code/15).

**Punto de partida:** si vienes del capítulo 13, sigue con tu carpeta. Si empiezas aquí, descarga [`clean-code-reparto-cap13.zip`](/starters/clean-code-reparto-cap13.zip) (la carpeta `reparto` tal como queda al final del capítulo 13, compilada y comprobada) y descomprímela con `unzip clean-code-reparto-cap13.zip -d ~`. Necesitas JDK 25 (capítulo 0).

**Para practicar:** el proyecto `reparto` como quedó en el capítulo 13. Cada ejemplo muestra los archivos completos que cambian; reinicia `./gradlew bootRun` después de guardarlos.

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 5 min

#### Explicación

El servicio ya recibe pedidos por HTTP (capítulo 13), pero los guarda `PedidoRepositoryEnMemoria`, un `HashMap` que se borra cada vez que la aplicación se apaga. En este capítulo escribes otro adaptador para el mismo puerto `PedidoRepository`, uno que guarda en una base de datos, y cambias uno por otro en `PedidoConfig`.

```mermaid
flowchart LR
    web["PedidoController"] --> svc["PedidoService"]
    svc --> puerto(["PedidoRepository<br/>(puerto)"])
    puerto -.antes.-> mem["PedidoRepositoryEnMemoria"]
    puerto -->|ahora| jpa["PedidoPersistenceAdapter<br/>(nuevo)"] --> h2[("H2: tabla pedidos")]
    style jpa fill:#ffe9a8
```

#### Ejemplos

```animacion
cc14-donde-estamos
```

**Ejemplo 1 · Crear, apagar y volver a consultar**

Con el proyecto del capítulo 13, crea un pedido:

```salida
$ curl -s -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","calle":"Calle 80 # 15-20","ciudad":"Bogotá","pesoKg":2}'
{"id":"650533b8-4e56-4313-bb5e-153c788634ae","tarifa":9000}
```

Apaga la aplicación con Ctrl+C, vuelve a ejecutar `./gradlew bootRun` y consulta el mismo id:

```salida
$ curl -s localhost:8080/pedidos/650533b8-4e56-4313-bb5e-153c788634ae
{"detail":"No existe el pedido 650533b8-4e56-4313-bb5e-153c788634ae","status":404,"title":"Not Found"}
```

`404`: el pedido desapareció. El `HashMap` vivía en la memoria del programa y se perdió al apagarlo. El adaptador en memoria sirvió para empezar y servirá para las pruebas, pero Reparto necesita una base de datos.

#### Comprueba que funciona

1. Con el proyecto del capítulo 13 encendido (`./gradlew bootRun`), crea un pedido con el `curl` del ejemplo. Debes ver: `{"id":"<un id>","tarifa":9000}`. Copia el id.
2. Apaga con Ctrl+C, vuelve a ejecutar `./gradlew bootRun` y consulta `curl -s localhost:8080/pedidos/` seguido de tu id. Debes ver: `{"detail":"No existe el pedido <tu id>","status":404,"title":"Not Found"}`. El pedido se perdió con la memoria.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el GET devuelve el pedido, no reiniciaste la aplicación entre los dos pasos → apágala de verdad con Ctrl+C y vuelve a arrancar. Si responde `500` en vez de `404`, falta el `@ExceptionHandler` de `PedidoNoEncontradoException` del tema 5 del capítulo 13.

### Tema 2: Spring Data JPA y la base de datos H2 · Fundamentos · 10 min

#### Explicación

**Qué es:** un archivador con cajones y fichas, más un secretario que sabe guardar y buscar fichas. **H2** es una base de datos SQL pequeña escrita en Java que corre dentro de tu aplicación: el archivador. **JPA** (con Hibernate) convierte objetos Java en filas de tablas, y **Spring Data JPA** escribe por ti las consultas comunes: el secretario.

**Para qué sirve:** con ellos, el adaptador de persistencia de Reparto guarda y busca pedidos en tablas sin que escribas SQL a mano, y sin instalar un servidor de base de datos para practicar.

**Cómo se hace:** agregas `spring-boot-starter-data-jpa` y `com.h2database:h2` a `build.gradle`, pones `spring.jpa.open-in-view=false` en `application.properties` y arrancas la aplicación.

#### Ejemplos

```animacion
cc14-dependencias
```

**Ejemplo 1 · Las dependencias**

Cambian `build.gradle` (tres líneas nuevas en `dependencies`) y `application.properties`.

`build.gradle`

```groovy
plugins {
    id 'java'
    id 'org.springframework.boot' version '4.2.0'
    id 'io.spring.dependency-management' version '1.1.7'
}

group = 'co.reparto'
version = '0.0.1-SNAPSHOT'

java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(25)
    }
}

repositories {
    mavenCentral()
}

dependencies {
    implementation 'org.springframework.boot:spring-boot-starter-webmvc'
    // Habilita Spring Data JPA e Hibernate para persistir entidades en tablas SQL
    implementation 'org.springframework.boot:spring-boot-starter-data-jpa'
    // H2 solo se necesita en tiempo de ejecución como base SQL embebida para desarrollo
    runtimeOnly 'com.h2database:h2'

    testImplementation 'org.springframework.boot:spring-boot-starter-webmvc-test'
    // Permite probar repositorios y adaptadores JPA aislados con @DataJpaTest
    testImplementation 'org.springframework.boot:spring-boot-starter-data-jpa-test'
    testRuntimeOnly 'org.junit.platform:junit-platform-launcher'
}

tasks.named('test') {
    useJUnitPlatform()
    testLogging {
        events 'passed', 'failed'
        exceptionFormat = 'full'
    }
}
```

`src/main/resources/application.properties`

```properties
spring.application.name=reparto
spring.jpa.open-in-view=false
```

```salida
$ ./gradlew bootRun
2026-12-08T18:10:40.008-05:00  INFO 26191 --- [reparto] [           main] com.zaxxer.hikari.pool.HikariPool        : HikariPool-1 - Added connection conn0: url=jdbc:h2:mem:ce685481-5c5b-4f06-bc13-94c8670925c4 user=SA
	Database JDBC URL [jdbc:h2:mem:ce685481-5c5b-4f06-bc13-94c8670925c4]
	Database dialect: H2Dialect
	Database version: 2.5.252
2026-12-08T18:10:48.262-05:00  INFO 26191 --- [reparto] [           main] j.LocalContainerEntityManagerFactoryBean : Initialized JPA EntityManagerFactory for persistence unit 'default'
2026-12-08T18:10:52.377-05:00  INFO 26191 --- [reparto] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T18:10:52.450-05:00  INFO 26191 --- [reparto] [           main] co.reparto.pedidos.RepartoApplication    : Started RepartoApplication in 32.564 seconds (process running for 35.601)
```

Al arrancar aparecen líneas nuevas: `HikariPool-1` abre las conexiones a la base H2 en memoria y `Initialized JPA EntityManagerFactory` dice que JPA está listo. `open-in-view=false` hace que la conexión se cierre al terminar cada consulta, en vez de quedar abierta hasta que se envía la respuesta.

**Ejemplo 2 · Todavía se usa la memoria**

```salida
$ curl -s -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","calle":"Calle 80 # 15-20","ciudad":"Bogotá","pesoKg":2}'
{"id":"9f82f212-1892-4f4c-8462-fc77a71c0efb","tarifa":9000}
$ curl -s localhost:8080/pedidos/9f82f212-1892-4f4c-8462-fc77a71c0efb
{"id":"9f82f212-1892-4f4c-8462-fc77a71c0efb","cliente":"Ana Gómez","destino":"Calle 80 # 15-20, Bogotá","pesoKg":2,"tarifa":9000,"estado":"CREADO","conductor":null}
```

Todo funciona igual porque `PedidoConfig` sigue entregando `PedidoRepositoryEnMemoria`. Tener la base de datos lista no cambia nada hasta que un adaptador la use.

#### Comprueba que funciona

1. En otra terminal crea un pedido y consúltalo por su id. Debes ver: `{"id":"<tu id>","cliente":"Ana Gómez",...,"estado":"CREADO","conductor":null}`. Todo sigue igual porque aún se usa el adaptador en memoria.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Spring Data JPA y la base de datos H2», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si no aparece ninguna línea de `HikariPool`, Gradle no descargó las dependencias nuevas porque `build.gradle` no se guardó → guárdalo y vuelve a ejecutar `bootRun`. Si el arranque falla con `Failed to determine a suitable driver class`, falta la línea de `runtimeOnly` de H2.

### Tema 3: La entidad JPA separada del dominio: PedidoJpaEntity · Aplicación · 15 min

#### Explicación

**Qué es:** la ficha del archivador no es la persona: tiene casillas con el formato que pide el archivador. Una **entidad JPA** (`@Entity`) es la ficha: una clase cuyos campos son las columnas de una tabla. `PedidoJpaEntity` es la ficha de un `Pedido`, y vive en el adaptador.

**Para qué sirve:** JPA exige cosas que el dominio no quiere: un constructor vacío, campos que se puedan llenar desde afuera y anotaciones de `jakarta.persistence`. Si se las pones a `Pedido`, cualquiera podría crear un pedido sin cliente ni peso, y el dominio quedaría atado a JPA.

**Cómo se hace:** creas `PedidoJpaEntity` en `adapter.out.persistence` con `@Entity`, `@Table(name = "pedidos")`, `@Id`, la dirección partida en `calle` y `ciudad`, y el estado con `@Enumerated(EnumType.STRING)`.

#### Ejemplos

```animacion
cc14-entidad-jpa
```

**Ejemplo 1 · La tabla nace de la clase**

Un archivo nuevo, y una línea nueva en `application.properties` para ver el SQL que escribe Hibernate.

`src/main/java/co/reparto/pedidos/adapter/out/persistence/PedidoJpaEntity.java`

<details>
<summary>Red de seguridad: ver código completo (49 líneas)</summary>

```java
package co.reparto.pedidos.adapter.out.persistence;

import co.reparto.pedidos.domain.EstadoPedido;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;

/** La forma de la tabla. Es del adaptador, no del dominio. */
@Entity
@Table(name = "pedidos")
class PedidoJpaEntity {

    @Id
    private UUID id;
    private String cliente;
    private String calle;
    private String ciudad;
    private int pesoKg;
    // Se guarda el nombre del enum y no su posición para evitar corrupción al reordenar valores
    @Enumerated(EnumType.STRING)
    private EstadoPedido estado;
    private String conductor;

    protected PedidoJpaEntity() {
        // JPA necesita un constructor vacío
    }

    PedidoJpaEntity(UUID id, String cliente, String calle, String ciudad, int pesoKg,
                    EstadoPedido estado, String conductor) {
        this.id = id;
        this.cliente = cliente;
        this.calle = calle;
        this.ciudad = ciudad;
        this.pesoKg = pesoKg;
        this.estado = estado;
        this.conductor = conductor;
    }

    UUID getId() { return id; }
    String getCliente() { return cliente; }
    String getCalle() { return calle; }
    String getCiudad() { return ciudad; }
    int getPesoKg() { return pesoKg; }
    EstadoPedido getEstado() { return estado; }
    String getConductor() { return conductor; }
}
```

</details>

`src/main/resources/application.properties` <!-- v2 -->

```properties
spring.application.name=reparto
# Cierra la sesión de JPA al terminar el servicio; evita consultas ocultas desde la vista
spring.jpa.open-in-view=false
# Muestra el SQL en consola para ver qué hace Hibernate
spring.jpa.show-sql=true
```

```salida
$ ./gradlew bootRun
Hibernate: create table pedidos (peso_kg integer not null, id uuid not null, calle varchar(255), ciudad varchar(255), cliente varchar(255), conductor varchar(255), estado enum ('ASIGNADO','CREADO','ENTREGADO'), primary key (id))
```

Hibernate leyó `PedidoJpaEntity` y creó la tabla `pedidos`: `pesoKg` se volvió la columna `peso_kg`, el `UUID` una columna `uuid` y el estado un `enum` de texto con sus tres valores. Con H2 en memoria, la tabla se crea en cada arranque.

#### Comprueba que funciona

1. Guarda `PedidoJpaEntity.java` y el `application.properties` con `spring.jpa.show-sql=true`, y ejecuta `./gradlew bootRun`. Debes ver: una línea que empieza con `Hibernate: create table pedidos (`.
2. En esa misma línea, busca cómo quedaron los campos de la clase. Debes ver: `peso_kg integer not null` (el campo `pesoKg`), `id uuid not null`, `estado enum ('ASIGNADO','CREADO','ENTREGADO')` y al final `primary key (id)`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «La entidad JPA separada del dominio: PedidoJpaEntity», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si no sale ninguna línea `Hibernate:`, falta `spring.jpa.show-sql=true` o el archivo de propiedades no quedó guardado. Si sale pero sin la tabla `pedidos`, a la clase le falta `@Entity` o `@Table(name = "pedidos")`, o quedó fuera del paquete `co.reparto.pedidos` y Spring no la ve.


### Tema 4: El adaptador de persistencia y su mapeo · Aplicación · 20 min

#### Explicación

**Qué es:** el adaptador de viaje tiene por un lado las patas de tu enchufe y por el otro las del tomacorriente del país. **`PedidoPersistenceAdapter`** tiene por un lado el puerto `PedidoRepository` (lo que el servicio pide) y por el otro `PedidoJpaRepository` (lo que Spring Data ofrece). En el medio, el **mapeo**: `Pedido` ↔ `PedidoJpaEntity`.

**Para qué sirve:** `PedidoService` sigue llamando `repositorio.guardar(pedido)` sin saber que existe una tabla. Mañana podrías cambiar H2 por PostgreSQL o por otro sistema y solo cambiaría este adaptador.

**Cómo se hace:** escribes la interfaz `PedidoJpaRepository extends JpaRepository<PedidoJpaEntity, UUID>`, la clase `PedidoPersistenceAdapter` con `@Component` que implementa el puerto, sus métodos `aEntidad` y `aDominio` (con `Pedido.reconstruir`), y quitas el `@Bean` en memoria de `PedidoConfig`.

#### Ejemplos

```animacion
cc14-adaptador-jpa
```

**Ejemplo 1 · El repositorio de Spring Data**

Una interfaz sin código: Spring Data escribe la clase cuando arranca la aplicación.

`src/main/java/co/reparto/pedidos/adapter/out/persistence/PedidoJpaRepository.java`

```java
package co.reparto.pedidos.adapter.out.persistence;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

// Visibilidad de paquete: es detalle interno del adaptador JPA, invisible para el servicio
interface PedidoJpaRepository extends JpaRepository<PedidoJpaEntity, UUID> {
}
```

```salida
$ ./gradlew bootRun
2026-12-08T18:12:23.500-05:00  INFO 28358 --- [reparto] [           main] .s.d.r.c.RepositoryConfigurationDelegate : Bootstrapping Spring Data JPA repositories in DEFAULT mode.
2026-12-08T18:12:23.817-05:00  INFO 28358 --- [reparto] [           main] .s.d.r.c.RepositoryConfigurationDelegate : Finished Spring Data repository scanning in 279 ms. Found 1 JPA repository interface.
```

`Found 1 JPA repository interface`: Spring encontró tu interfaz y le dará `save`, `findById`, `findAll` y más. Es una herramienta del adaptador; el servicio nunca la verá.

**Ejemplo 2 · El adaptador y el cambio en PedidoConfig**

Un archivo nuevo, `PedidoPersistenceAdapter.java`. En `PedidoConfig.java` se borra el `@Bean pedidoRepository()`, y `PedidoRepositoryEnMemoria.java` ya no se usa: bórralo (en el capítulo 17 vuelve como adaptador falso para las pruebas).

`src/main/java/co/reparto/pedidos/adapter/out/persistence/PedidoPersistenceAdapter.java`

```java
package co.reparto.pedidos.adapter.out.persistence;

import co.reparto.pedidos.application.port.out.PedidoRepository;
import co.reparto.pedidos.domain.Direccion;
import co.reparto.pedidos.domain.Pedido;
import co.reparto.pedidos.domain.PedidoId;
import java.util.Optional;
import org.springframework.stereotype.Component;

/** Adaptador de salida: cumple el puerto PedidoRepository con Spring Data JPA. */
@Component
class PedidoPersistenceAdapter implements PedidoRepository {

    private final PedidoJpaRepository jpa;

    PedidoPersistenceAdapter(PedidoJpaRepository jpa) {
        this.jpa = jpa;
    }

    @Override
    public void guardar(Pedido pedido) {
        jpa.save(aEntidad(pedido));
    }

    @Override
    public Optional<Pedido> buscar(PedidoId id) {
        return jpa.findById(id.valor()).map(this::aDominio);
    }

    // Traduce el agregado de dominio a ficha JPA sin acoplar Pedido a Hibernate
    private PedidoJpaEntity aEntidad(Pedido p) {
        return new PedidoJpaEntity(p.id().valor(), p.cliente(), p.destino().calle(),
                p.destino().ciudad(), p.pesoKg(), p.estado(), p.conductor());
    }

    // Reconstruye un pedido existente desde la tabla sin regenerar un id nuevo
    private Pedido aDominio(PedidoJpaEntity e) {
        return Pedido.reconstruir(new PedidoId(e.getId()), e.getCliente(),
                new Direccion(e.getCalle(), e.getCiudad()), e.getPesoKg(),
                e.getEstado(), e.getConductor());
    }
}
```

`src/main/java/co/reparto/pedidos/config/PedidoConfig.java`

```java
package co.reparto.pedidos.config;

import co.reparto.pedidos.adapter.out.notificacion.NotificadorEnConsola;
import co.reparto.pedidos.application.port.out.Notificador;
import co.reparto.pedidos.application.port.out.PedidoRepository;
import co.reparto.pedidos.application.service.PedidoService;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Aquí se conectan los puertos con sus adaptadores. El dominio no sabe que Spring existe. */
@Configuration
class PedidoConfig {

    // Se quitó el @Bean en memoria para que Spring inyecte PedidoPersistenceAdapter (@Component)
    @Bean
    PedidoService pedidoService(PedidoRepository repositorio, Notificador notificador) {
        return new PedidoService(repositorio, notificador);
    }

    @Bean
    Notificador notificador() {
        return new NotificadorEnConsola();
    }
}
```

```salida
$ curl -s -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","calle":"Calle 80 # 15-20","ciudad":"Bogotá","pesoKg":2}'
{"id":"0eb97911-862e-47d3-8da6-9d529e2df428","tarifa":9000}
$ curl -s localhost:8080/pedidos/0eb97911-862e-47d3-8da6-9d529e2df428
{"id":"0eb97911-862e-47d3-8da6-9d529e2df428","cliente":"Ana Gómez","destino":"Calle 80 # 15-20, Bogotá","pesoKg":2,"tarifa":9000,"estado":"CREADO","conductor":null}
```

```salida
$ ./gradlew bootRun
Hibernate: select pje1_0.id,pje1_0.calle,pje1_0.ciudad,pje1_0.cliente,pje1_0.conductor,pje1_0.estado,pje1_0.peso_kg from pedidos pje1_0 where pje1_0.id=?
Hibernate: insert into pedidos (calle,ciudad,cliente,conductor,estado,peso_kg,id) values (?,?,?,?,?,?,?)
Hibernate: select pje1_0.id,pje1_0.calle,pje1_0.ciudad,pje1_0.cliente,pje1_0.conductor,pje1_0.estado,pje1_0.peso_kg from pedidos pje1_0 where pje1_0.id=?
```

El `curl` responde igual que antes, pero ahora Hibernate escribe un `select` (JPA revisa si el id ya existe), un `insert` y, al consultar, otro `select`. `aDominio` usa `Pedido.reconstruir`, que arma un pedido que ya existía sin volver a generar su id.

**Ejemplo 3 · Que sobreviva a un reinicio (opcional)**

Por defecto H2 vive en la memoria. Para verlo guardar de verdad, cambia `application.properties` para que use un archivo dentro de `build/`:

`src/main/resources/application.properties` <!-- v3 -->

```properties
spring.application.name=reparto
spring.jpa.open-in-view=false
spring.jpa.show-sql=true
# Base H2 en archivo dentro de build/: los datos sobreviven a reinicios
spring.datasource.url=jdbc:h2:file:./build/reparto-db
# update crea o ajusta tablas solas; sirve para aprender, no para producción
spring.jpa.hibernate.ddl-auto=update
```

```salida
$ curl -s -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","calle":"Calle 80 # 15-20","ciudad":"Bogotá","pesoKg":2}'
{"id":"fcf556ea-d323-4488-8d4b-b9da7596a33d","tarifa":9000}
```

Apaga con Ctrl+C, vuelve a ejecutar `./gradlew bootRun` y consulta el mismo id:

```salida
$ curl -s localhost:8080/pedidos/fcf556ea-d323-4488-8d4b-b9da7596a33d
{"id":"fcf556ea-d323-4488-8d4b-b9da7596a33d","cliente":"Ana Gómez","destino":"Calle 80 # 15-20, Bogotá","pesoKg":2,"tarifa":9000,"estado":"CREADO","conductor":null}
```

Esta vez el pedido sigue ahí: se leyó del archivo. Después de probarlo, deja `application.properties` como en el tema 2 (sin `show-sql` ni el archivo): es como sigue el curso, y en el capítulo 17 probarás el adaptador contra PostgreSQL.

#### Comprueba que funciona

1. Guarda `PedidoPersistenceAdapter.java`, cambia `PedidoConfig.java` por el del ejemplo 2, borra `PedidoRepositoryEnMemoria.java`, reinicia y crea y consulta un pedido. Debes ver: las mismas respuestas de antes y, en la terminal de `bootRun`, `Hibernate: insert into pedidos (calle,ciudad,cliente,conductor,estado,peso_kg,id) values (?,?,?,?,?,?,?)`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El adaptador de persistencia y su mapeo», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si al arrancar sale `required a single bean, but 2 were found`, no borraste el `@Bean pedidoRepository()` de `PedidoConfig` → es justo el error del tema 5. Si `Found 0 JPA repository interface`, la interfaz no extiende `JpaRepository<PedidoJpaEntity, UUID>`.

### Tema 5: El error más común: dos adaptadores para el mismo puerto · Aplicación · 10 min

#### Explicación

**Qué es:** si en la mesa hay dos meseros esperando tu pedido, no sabes a quién dárselo. Cuando hay dos beans que cumplen el mismo puerto, Spring tampoco sabe cuál pasarle a `PedidoService`, y la aplicación **no arranca**.

**Para qué sirve:** pasa siempre que agregas un adaptador nuevo con `@Component` y olvidas quitar el viejo de `PedidoConfig`. Reconocer el mensaje te dice exactamente qué sobra.

**Cómo se hace:** lees el bloque `APPLICATION FAILED TO START`, que nombra el método que pide el puerto y los dos beans que lo cumplen; dejas solo uno, borrando el `@Bean` que sobra.

#### Ejemplos

```animacion
cc14-dos-adaptadores
```

**Ejemplo 1 · El adaptador nuevo sin quitar el viejo**

Es el proyecto del tema 4 con `PedidoPersistenceAdapter.java` ya escrito, pero con `PedidoConfig.java` todavía como en el capítulo 12:

`src/main/java/co/reparto/pedidos/config/PedidoConfig.java` <!-- v2 -->

```java
package co.reparto.pedidos.config;

import co.reparto.pedidos.adapter.out.notificacion.NotificadorEnConsola;
import co.reparto.pedidos.adapter.out.persistence.PedidoRepositoryEnMemoria;
import co.reparto.pedidos.application.port.out.Notificador;
import co.reparto.pedidos.application.port.out.PedidoRepository;
import co.reparto.pedidos.application.service.PedidoService;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Aquí se conectan los puertos con sus adaptadores. El dominio no sabe que Spring existe. */
@Configuration
class PedidoConfig {

    // Se quitó el @Bean en memoria para que Spring inyecte PedidoPersistenceAdapter (@Component)
    @Bean
    PedidoService pedidoService(PedidoRepository repositorio, Notificador notificador) {
        return new PedidoService(repositorio, notificador);
    }

    // Conflicto intencional: declara un segundo bean para PedidoRepository junto al @Component JPA
    @Bean
    PedidoRepository pedidoRepository() {
        return new PedidoRepositoryEnMemoria();
    }

    @Bean
    Notificador notificador() {
        return new NotificadorEnConsola();
    }
}
```

```salida
$ ./gradlew bootRun
APPLICATION FAILED TO START
***************************

Description:

Parameter 0 of method pedidoService in co.reparto.pedidos.config.PedidoConfig required a single bean, but 2 were found:
	- pedidoPersistenceAdapter: defined in file [~/reparto/build/classes/java/main/co/reparto/pedidos/adapter/out/persistence/PedidoPersistenceAdapter.class]
	- pedidoRepository: defined by method 'pedidoRepository' in class path resource [co/reparto/pedidos/config/PedidoConfig.class]

This may be due to missing parameter name information

Action:

Consider marking one of the beans as @Primary, updating the consumer to accept multiple beans, or using @Qualifier to identify the bean that should be consumed
```

Spring lo dice con todas las letras: el parámetro 0 del método `pedidoService` de `PedidoConfig` (el `repositorio`) pide **un** bean y encontró **dos**: `pedidoPersistenceAdapter`, el `@Component` nuevo, y `pedidoRepository`, el `@Bean` viejo.

**Ejemplo 2 · Un solo adaptador**

Con `PedidoConfig.java` como en el tema 4 (sin el `@Bean pedidoRepository()`), la aplicación arranca:

```salida
$ ./gradlew bootRun
2026-12-08T18:13:21.401-05:00  INFO 29403 --- [reparto] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T18:13:21.411-05:00  INFO 29403 --- [reparto] [           main] co.reparto.pedidos.RepartoApplication    : Started RepartoApplication in 7.963 seconds (process running for 9.006)
```

En todo el capítulo no cambió ni una línea de `Pedido`, de `PedidoService` ni del controlador. Eso es lo que promete la arquitectura hexagonal: cambiar la tecnología de afuera cambiando solo un adaptador.

#### Comprueba que funciona

1. Deja `PedidoPersistenceAdapter.java` escrito, pon `PedidoConfig.java` como en el ejemplo 1 (con el `@Bean pedidoRepository()` viejo) y ejecuta `./gradlew bootRun`. Debes ver: `APPLICATION FAILED TO START` y `required a single bean, but 2 were found:` con `pedidoPersistenceAdapter` y `pedidoRepository`.
2. Devuelve `PedidoConfig.java` a la versión del tema 4, sin ese `@Bean`, y ejecuta otra vez. Debes ver: `Tomcat started on port 8080` y `Started RepartoApplication`.

**Rompe y comprueba · 2 min:** deja activo el `@Bean` antiguo de memoria en `PedidoConfig.java` junto con `PedidoPersistenceAdapter` y arranca con `./gradlew bootRun`. Spring marcará ambigüedad por dos beans del mismo puerto; deja solo el adaptador JPA.

**Si no ves eso:** si en el ejemplo 1 el error dice `cannot find symbol: class PedidoRepositoryEnMemoria`, ya borraste esa clase → para provocar el error, recupérala del capítulo 12 o sáltate este paso. Si en el paso 1 sigue el error de dos beans, quedó otra clase con `@Component` que implementa `PedidoRepository`.


## Autoevaluación del capítulo

```practica
id: cc14-entidad
pregunta: ¿Por qué la entidad JPA (PedidoJpaEntity) se mantiene SEPARADA de la entidad del dominio (Pedido)?
opciones:
- Por capricho
- [x] Para que el dominio no dependa de JPA ni de anotaciones de persistencia
- Para usar más memoria
- Porque JPA no permite records
pista: El dominio debe quedar limpio de infraestructura.
paso: Mezclar anotaciones JPA en el dominio lo ata a la persistencia.
paso: Una entidad JPA aparte, mapeada en el adaptador, mantiene limpio el dominio.
```

```practica
id: cc14-dos-adaptadores
pregunta: ¿Cuál es el error común en el adaptador de persistencia?
opciones:
- Usar H2
- [x] Tener dos adaptadores para el mismo puerto sin indicar a Spring cuál usar
- Mapear ResultSet
- Usar una interface
pista: Spring no sabe cuál inyectar si hay dos.
paso: Un puerto puede tener varias implementaciones.
paso: Si hay dos sin @Primary ni perfil, Spring falla por ambigüedad.
```
