# Módulo 4: Spring Data JPA

**Objetivo:** cambiar el SQL escrito a mano por Spring Data JPA: mapear `Pedido` y `Conductor` como entidades, usar `JpaRepository`, consultas derivadas y `@Query`, paginar con `Pageable`, relacionar pedidos con conductores, detectar el problema N+1 contando las consultas y entender la `LazyInitializationException`.

**Punto de partida:** si vienes del capítulo 3, sigue con tu proyecto. Si empiezas aquí, descarga [`reparto-api-cap3.zip`](/starters/reparto-api-cap3.zip) (el proyecto tal como queda al final del capítulo 3, compilado y comprobado), descomprímelo con `unzip reparto-api-cap3.zip -d ~` y entra con `cd ~/reparto-api`. Necesitas JDK 25 (capítulo 0, tema 1) y Docker abierto (capítulo 3).

**Para practicar:** sigue en `~/reparto-api` (capítulo 3), con Docker abierto. La base conserva los pedidos del capítulo 3; si tus números de pedido son distintos, usa los tuyos en los `curl`.

**Vienes de:** [Módulo 3: Persistencia SQL con JdbcClient](/curso/spring-boot/3).

**Sigues con:** [Módulo 5: Pruebas en Spring Boot](/curso/spring-boot/5).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 5 min

#### Explicación

En el capítulo 3, `PedidoRepository` tenía el SQL escrito a mano con `JdbcClient`. Ahora es una interfaz de Spring Data JPA: Hibernate escribe el SQL a partir de las clases `Pedido` y `Conductor`, que quedan relacionadas (un conductor lleva varios pedidos). Los controladores devuelven records de respuesta. Lo nuevo está resaltado.

```mermaid
flowchart LR
    ctrl["PedidoController<br/>ConductorController"] --> serv["PedidoService<br/>ConductorService"]
    serv --> repo["PedidoRepository<br/>ConductorRepository<br/>JpaRepository"]
    repo --> ent["@Entity Pedido *──1 Conductor"]
    ent --> pg[("PostgreSQL<br/>V3: conductores")]
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class repo,ent nuevo
```

#### Ejemplos

```animacion
sb04-donde-estamos
```

**Ejemplo 1 · A dónde vas a llegar**

Al final del capítulo, cada conductor se lista con sus pedidos en una sola consulta SQL, y cada pedido dice quién lo lleva.

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
Hibernate: select c1_0.id,c1_0.nombre,p1_0.conductor_id,p1_0.id,p1_0.cliente,p1_0.creado_en,p1_0.direccion,p1_0.estado,p1_0.valor,c1_0.placa from conductores c1_0 left join pedidos p1_0 on c1_0.id=p1_0.conductor_id order by c1_0.id
Hibernate: select p1_0.id,p1_0.cliente,p1_0.conductor_id,p1_0.creado_en,p1_0.direccion,p1_0.estado,p1_0.valor from pedidos p1_0 where p1_0.id=?
Hibernate: select c1_0.id,c1_0.nombre,c1_0.placa from conductores c1_0 where c1_0.id=?

$ curl -s localhost:8080/conductores
[{"id":1,"nombre":"Carlos Rojas","placa":"ABC123","pedidos":[1,2]},{"id":2,"nombre":"Diana Mora","placa":"XYZ789","pedidos":[3]},{"id":3,"nombre":"Jorge Peña","placa":"KLM456","pedidos":[4]}]

$ curl -s localhost:8080/pedidos/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","creadoEn":"2026-12-08T23:23:55","conductor":"Carlos Rojas"}
```

Las líneas `Hibernate:` son el SQL que Hibernate escribió y ejecutó: una consulta para todos los conductores con sus pedidos, y dos para el pedido 1 y su conductor.

#### Comprueba que funciona

1. Con Docker abierto, arranca el proyecto del capítulo 3 con `./gradlew bootRun --args='--spring.profiles.active=dev'`. Debes ver: `Schema "public" is up to date. No migration necessary.` y `Started RepartoApiApplication`.
2. **Solo si empezaste con el zip:** tu base está nueva y le faltan dos pedidos del capítulo 3. Créalos con la aplicación encendida; quedan con los números 3 y 4:

```bash
curl -s -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Marta Ruiz","direccion":"Calle 26 # 68-35","valor":32000}'
curl -s -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Pedro Gil","direccion":"Calle 45 # 13-20","valor":15000}'
```

3. En otra terminal, ejecuta `curl -s localhost:8080/pedidos/3`. Debes ver: `{"id":3,"cliente":"Marta Ruiz","direccion":"Calle 26 # 68-35","valor":32000,"estado":"CREADO",…}`, guardado en PostgreSQL desde el capítulo 3.
4. Al final de este capítulo, ejecuta `curl -s localhost:8080/conductores`. Debes ver: `[{"id":1,"nombre":"Carlos Rojas","placa":"ABC123","pedidos":[1,2]},…]`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** el arranque falla al llamar a `docker` → abre Docker Desktop y espera a que esté corriendo. `/pedidos/3` da `404` → en tu base el pedido de Marta tiene otro número; búscalo con `curl -s localhost:8080/pedidos` y usa el tuyo.

### Tema 2: @Entity e @Id · Aplicación · 25 min

#### Explicación

**Qué es:** una ficha que se corresponde, renglón por renglón, con una fila de la tabla. **JPA** (Jakarta Persistence) es el estándar de Java para guardar objetos en bases SQL, y **Hibernate** es quien lo hace en Spring Boot. Una clase con **`@Entity`** representa una tabla; el campo con **`@Id`** es la llave primaria. Este trabajo se llama **ORM** (mapeo objeto-relacional).

**Para qué sirve:** en `reparto-api` ya no escribes `insert` ni `select`: guardas un `Pedido` y Hibernate arma el SQL. Con `ddl-auto: validate`, Hibernate revisa al arrancar que la clase coincida con la tabla que creó Flyway.

**Cómo se hace:** agregas el starter de JPA, conviertes `Pedido` de record a clase con `@Entity`, cambias el repositorio por una interfaz y configuras Hibernate en `application.yml`.

#### Ejemplos

```animacion
sb04-entity
```

**Ejemplo 1 · Pedido como entidad**

Un record no puede ser entidad (JPA necesita un constructor vacío y cambiar campos), así que `Pedido` pasa a ser una clase. `@GeneratedValue(strategy = IDENTITY)` deja que PostgreSQL ponga el `id`; `@Enumerated(STRING)` guarda el estado como texto; `creadoEn` se guarda en la columna `creado_en` por la regla de nombres de Spring Boot. El repositorio ya no tiene código: `JpaRepository` trae los métodos. En `PedidoService` cambian los llamados: `save`, `findAll`, `findById` y los `getXxx()`.

En `PedidoController.java` cambia una línea, dentro de `crear` (sin este cambio el proyecto no compila: `cannot find symbol … method id()`):

```java
return ResponseEntity.created(URI.create("/pedidos/" + pedido.getId())).body(pedido);
```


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
		// Fija el JDK 25 para asegurar compatibilidad en cualquier máquina
		languageVersion = JavaLanguageVersion.of(25)
	}
}

repositories {
	mavenCentral()
}

dependencies {
	// Agrega Hibernate y Spring Data JPA para mapear entidades y generar repositorios
	implementation("org.springframework.boot:spring-boot-starter-data-jpa")
	// Ejecuta migraciones SQL versionadas antes de que JPA valide el esquema
	implementation("org.springframework.boot:spring-boot-starter-flyway")
	implementation("org.springframework.boot:spring-boot-starter-jdbc")
	implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	implementation("org.flywaydb:flyway-database-postgresql")
	// Levanta compose.yaml solo al desarrollar en local; no se empaqueta en producción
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

`src/main/resources/application.yml`

```yaml
spring:
  application:
    name: reparto-api
  mvc:
    problemdetails:
      # Estandariza respuestas de error HTTP según RFC 9457
      enabled: true
  jpa:
    hibernate:
      # Impide que Hibernate altere tablas; exige que coincidan con las migraciones de Flyway
      ddl-auto: validate
    # Cierra la sesión JPA al salir del servicio para detectar cargas perezosas mal ubicadas
    open-in-view: false

reparto:
  sms:
    remitente: "85432"
```

`src/main/java/co/reparto/api/pedido/Pedido.java`

<details>
<summary>Red de seguridad: ver código completo (69 líneas)</summary>

```java
package co.reparto.api.pedido;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

@Entity
// Enlaza explícitamente con la tabla creada por Flyway
@Table(name = "pedidos")
public class Pedido {

    @Id
    // Delega la generación del id a la columna identity de PostgreSQL
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String cliente;

    private String direccion;

    private int valor;

    // Guarda el nombre del enum y no su posición numérica, evitando corrupción si cambia el orden
    @Enumerated(EnumType.STRING)
    private EstadoPedido estado;

    private LocalDateTime creadoEn;

    // Exigido por JPA para instanciar proxies por reflexión; protected evita uso accidental
    protected Pedido() {
    }

    public Pedido(String cliente, String direccion, int valor, LocalDateTime creadoEn) {
        this.cliente = cliente;
        this.direccion = direccion;
        this.valor = valor;
        this.estado = EstadoPedido.CREADO;
        this.creadoEn = creadoEn;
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

    public LocalDateTime getCreadoEn() {
        return creadoEn;
    }
}
```

</details>

**Nombres que aparecen aquí por primera vez:**

- `@Table`: dice el nombre de esa tabla.

`src/main/java/co/reparto/api/pedido/PedidoRepository.java`

```java
package co.reparto.api.pedido;

import org.springframework.data.jpa.repository.JpaRepository;

// Spring Data genera la implementación CRUD en tiempo de arranque a partir de la entidad y su PK
public interface PedidoRepository extends JpaRepository<Pedido, Long> {
    // Sin métodos extra: hereda save, findById, findAll, existsById y deleteById
}
```

`src/main/java/co/reparto/api/pedido/PedidoService.java`

<details>
<summary>Red de seguridad: ver código completo (59 líneas)</summary>

```java
package co.reparto.api.pedido;

import co.reparto.api.notificacion.Notificador;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PedidoService {

    private final PedidoRepository repositorio;
    private final Notificador notificador;
    private final Clock reloj;

    // Desambigua qué implementación de Notificador inyectar entre varias disponibles
    public PedidoService(PedidoRepository repositorio, @Qualifier("notificadorSms") Notificador notificador,
            Clock reloj) {
        this.repositorio = repositorio;
        this.notificador = notificador;
        this.reloj = reloj;
    }

    public Pedido crear(CrearPedidoRequest datos) {
        LocalDateTime ahora = LocalDateTime.now(reloj).truncatedTo(ChronoUnit.SECONDS);
        Pedido pedido = repositorio.save(new Pedido(datos.cliente(), datos.direccion(), datos.valor(), ahora));
        notificador.avisar(pedido.getCliente(), "recibimos tu pedido " + pedido.getId());
        return pedido;
    }

    // Si falla cualquier pedido del lote, revierte toda la transacción para no dejar lotes parciales
    @Transactional
    public List<Pedido> crearVarios(List<CrearPedidoRequest> lote) {
        return lote.stream()
                .map(this::crear)
                .toList();
    }

    public List<Pedido> listar() {
        // Garantiza un orden estable independiente del plan de ejecución de PostgreSQL
        return repositorio.findAll(Sort.by("id"));
    }

    public List<Pedido> listarPorEstado(EstadoPedido estado) {
        // Enfoque temporal en memoria que trae toda la tabla; se optimiza en el tema 4
        return listar().stream()
                .filter(pedido -> pedido.getEstado() == estado)
                .toList();
    }

    public Pedido buscar(long id) {
        return repositorio.findById(id)
                .orElseThrow(() -> new PedidoNoEncontradoException(id));
    }
}
```

</details>

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T23:29:53.468-05:00  INFO 13295 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : The following 1 profile is active: "dev"
2026-12-08T23:29:57.638-05:00  INFO 13295 --- [reparto-api] [           main] org.hibernate.orm.core                   : HHH000001: Hibernate ORM core version 7.4.15.Final
2026-12-08T23:29:59.334-05:00  INFO 13295 --- [reparto-api] [           main] j.LocalContainerEntityManagerFactoryBean : Initialized JPA EntityManagerFactory for persistence unit 'default'
2026-12-08T23:30:00.053-05:00  INFO 13295 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T23:30:00.059-05:00  INFO 13295 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 7.392 seconds (process running for 7.788)
2026-12-08T23:30:02.283-05:00  INFO 13295 --- [reparto-api] [nio-8080-exec-2] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Camilo Ortiz: recibimos tu pedido 8

$ curl -s localhost:8080/pedidos/1
{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"creadoEn":"2026-12-08T23:23:55","estado":"CREADO","id":1}

$ curl -s -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Camilo Ortiz","direccion":"Avenida 19 # 98-03","valor":21000}'
{"cliente":"Camilo Ortiz","direccion":"Avenida 19 # 98-03","valor":21000,"creadoEn":"2026-12-08T23:30:02","estado":"CREADO","id":8}
```

Hibernate 7.4 arrancó y la API responde igual que antes, ahora con los datos que ya estaban en PostgreSQL. El pedido nuevo es el 8 porque la base gastó números en los lotes fallidos del capítulo 3; si empezaste con el zip es el 5, y ese es el que borras en el tema 3. `open-in-view: false` se explica en el tema 8.

**Ejemplo 2 · validate encuentra una diferencia**

Para ver la revisión de `ddl-auto: validate`, en `Pedido` se renombra el campo `valor` a `precio` (la tabla sigue con `valor`).

`src/main/java/co/reparto/api/pedido/Pedido.java`

<details>
<summary>Red de seguridad: ver código completo (67 líneas)</summary>

```java
package co.reparto.api.pedido;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

@Entity
@Table(name = "pedidos")
public class Pedido {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String cliente;

    private String direccion;

    // Desfase intencional con la columna "valor" para comprobar que ddl-auto: validate detiene el arranque
    private int precio;

    @Enumerated(EnumType.STRING)
    private EstadoPedido estado;

    private LocalDateTime creadoEn;

    // Constructor vacío obligatorio para que Hibernate instancie la entidad al leer filas
    protected Pedido() {
    }

    public Pedido(String cliente, String direccion, int valor, LocalDateTime creadoEn) {
        this.cliente = cliente;
        this.direccion = direccion;
        this.precio = valor;
        this.estado = EstadoPedido.CREADO;
        this.creadoEn = creadoEn;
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
        return precio;
    }

    public EstadoPedido getEstado() {
        return estado;
    }

    public LocalDateTime getCreadoEn() {
        return creadoEn;
    }
}
```

</details>

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-08T23:30:26.650-05:00 ERROR 14288 --- [reparto-api] [           main] o.s.boot.SpringApplication               : Application run failed
Caused by: org.hibernate.tool.schema.spi.SchemaManagementException: Schema validation: missing column [precio] in table [pedidos]
BUILD FAILED in 11s
```

Hibernate no encontró la columna `precio` en la tabla `pedidos` y no dejó arrancar. Es mejor un error al arrancar que un pedido mal guardado. Devuelve el campo a `valor` antes de seguir.

#### Comprueba que funciona

1. Agrega el starter de JPA, cambia `application.yml`, `Pedido`, `PedidoRepository` y `PedidoService`, y arranca con `dev`. Debes ver: `Hibernate ORM core version 7.4` e `Initialized JPA EntityManagerFactory for persistence unit 'default'`.
2. Renombra el campo `valor` a `precio` en `Pedido` y arranca. Debes ver: `Schema validation: missing column [precio] in table [pedidos]`. Devuélvelo a `valor` y la aplicación arranca otra vez.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «@Entity e @Id», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** falla con un error de que la entidad no tiene constructor por defecto → `Pedido` necesita un constructor vacío (`protected Pedido()`); cópialo del ejemplo. No sale el error de `precio` → `ddl-auto` no quedó en `validate` dentro de `spring.jpa.hibernate` en `application.yml`; revisa la sangría.

### Tema 3: JpaRepository · Aplicación · 20 min

#### Explicación

**Qué es:** un archivador que ya viene con sus cajones marcados. **`JpaRepository<Pedido, Long>`** es una interfaz de Spring Data: al extenderla, Spring crea en el arranque una clase que la cumple, con métodos listos como `save`, `findById`, `findAll`, `existsById`, `deleteById` y `count`.

**Para qué sirve:** las operaciones de siempre sobre los pedidos de Reparto (crear, leer, borrar) no necesitan código. Con **`spring.jpa.show-sql`** ves en el log el SQL que Hibernate ejecuta por ti, para saber qué está pasando en la base.

**Cómo se hace:** activas `show-sql`, miras el SQL de dos peticiones y agregas `DELETE /pedidos/{id}` usando `existsById` y `deleteById`.

#### Ejemplos

```animacion
sb04-jpa-repository
```

**Ejemplo 1 · Ver el SQL con show-sql**

Solo cambia `application.yml`: `show-sql: true` dentro de `spring.jpa`. Se piden el pedido 1 y los pedidos `CREADO`.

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
      # Mantiene el esquema protegido contra cambios accidentales desde entidades
      ddl-auto: validate
    # Evita mantener la conexión abierta durante la serialización JSON en el controlador
    open-in-view: false
    # Imprime el SQL generado por Hibernate para auditar consultas ineficientes como N+1 o sin WHERE
    show-sql: true

reparto:
  sms:
    remitente: "85432"
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
Hibernate: select p1_0.id,p1_0.cliente,p1_0.creado_en,p1_0.direccion,p1_0.estado,p1_0.valor from pedidos p1_0 where p1_0.id=?
Hibernate: select p1_0.id,p1_0.cliente,p1_0.creado_en,p1_0.direccion,p1_0.estado,p1_0.valor from pedidos p1_0 order by p1_0.id

$ curl -s localhost:8080/pedidos/1
{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"creadoEn":"2026-12-08T23:23:55","estado":"CREADO","id":1}

$ curl -s 'localhost:8080/pedidos?estado=CREADO' -o /dev/null -w '%{http_code}\n'
200
```

`findById` hizo un `select ... where id=?`; el `?` es el parámetro, que se manda aparte. El filtro por estado trajo **todos** los pedidos (`order by` sin `where`) y los filtró en Java: con miles de pedidos sería lento. Lo arreglas en el tema 4.

**Ejemplo 2 · Borrar un pedido**

`PedidoService` agrega `eliminar` y el controlador, `@DeleteMapping("/{id}")`, que responde `204 No Content` (salió bien y no hay nada que devolver).

`src/main/java/co/reparto/api/pedido/PedidoService.java`

<details>
<summary>Red de seguridad: ver código completo (64 líneas)</summary>

```java
package co.reparto.api.pedido;

import co.reparto.api.notificacion.Notificador;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.domain.Sort;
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
        Pedido pedido = repositorio.save(new Pedido(datos.cliente(), datos.direccion(), datos.valor(), ahora));
        notificador.avisar(pedido.getCliente(), "recibimos tu pedido " + pedido.getId());
        return pedido;
    }

    // Revierte el lote completo si cualquiera de las inserciones falla
    @Transactional
    public List<Pedido> crearVarios(List<CrearPedidoRequest> lote) {
        return lote.stream()
                .map(this::crear)
                .toList();
    }

    public List<Pedido> listar() {
        return repositorio.findAll(Sort.by("id"));
    }

    public List<Pedido> listarPorEstado(EstadoPedido estado) {
        return listar().stream()
                .filter(pedido -> pedido.getEstado() == estado)
                .toList();
    }

    public Pedido buscar(long id) {
        return repositorio.findById(id)
                .orElseThrow(() -> new PedidoNoEncontradoException(id));
    }

    public void eliminar(long id) {
        // Verifica antes porque deleteById ignora en silencio un id inexistente
        if (!repositorio.existsById(id)) {
            throw new PedidoNoEncontradoException(id);
        }
        repositorio.deleteById(id);
    }
}
```

</details>

`src/main/java/co/reparto/api/pedido/PedidoController.java`

<details>
<summary>Red de seguridad: ver código completo (57 líneas)</summary>

```java
package co.reparto.api.pedido;

import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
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

    @PostMapping
    public ResponseEntity<Pedido> crear(@Valid @RequestBody CrearPedidoRequest datos) {
        Pedido pedido = servicio.crear(datos);
        // Devuelve 201 Created con la URI del recurso recién creado en la cabecera Location
        return ResponseEntity.created(URI.create("/pedidos/" + pedido.getId())).body(pedido);
    }

    @PostMapping("/lote")
    public List<Pedido> crearVarios(@RequestBody List<CrearPedidoRequest> lote) {
        return servicio.crearVarios(lote);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable long id) {
        servicio.eliminar(id);
        // 204 No Content indica borrado exitoso sin cuerpo de respuesta que serializar
        return ResponseEntity.noContent().build();
    }
}
```

</details>

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
Hibernate: select count(*) from pedidos p1_0 where p1_0.id=?
Hibernate: select p1_0.id,p1_0.cliente,p1_0.creado_en,p1_0.direccion,p1_0.estado,p1_0.valor from pedidos p1_0 where p1_0.id=?
Hibernate: delete from pedidos where id=?
Hibernate: select count(*) from pedidos p1_0 where p1_0.id=?

$ curl -s -i -X DELETE localhost:8080/pedidos/8
HTTP/1.1 204 
Date: Wed, 09 Dec 2026 04:31:15 GMT


$ curl -s -X DELETE localhost:8080/pedidos/8
{"detail":"No existe el pedido 8","status":404,"title":"Pedido no encontrado"}
```

`existsById` fue un `select count(*)`; `deleteById` primero lee el pedido y después hace el `delete`. La segunda vez el pedido ya no existe y responde el `404` del capítulo 2.

#### Comprueba que funciona

1. Agrega `show-sql: true` dentro de `spring.jpa`, reinicia y ejecuta `curl -s localhost:8080/pedidos/1`. Debes ver: en el log, `Hibernate: select p1_0.id,… from pedidos p1_0 where p1_0.id=?`.
2. Agrega `eliminar` y `@DeleteMapping("/{id}")`, reinicia y ejecuta `curl -s -i -X DELETE localhost:8080/pedidos/8` (usa el número del pedido que creaste en el tema 2). Debes ver: `HTTP/1.1 204` y en el log `Hibernate: delete from pedidos where id=?`.
3. Repite el mismo `DELETE`. Debes ver: `{"detail":"No existe el pedido 8","status":404,"title":"Pedido no encontrado"}` (con tu número).


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «JpaRepository», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** no aparece ninguna línea `Hibernate:` → `show-sql` quedó fuera de `spring.jpa` o con tabulaciones; usa dos espacios. El `DELETE` responde `405` → no reiniciaste después de agregar `@DeleteMapping`.

### Tema 4: Consultas derivadas y @Query · Aplicación · 25 min

#### Explicación

**Qué es:** pedir algo por su nombre exacto: «búsquese por estado, ordenado por id». Una **consulta derivada** (derived query) es un método del repositorio cuyo nombre Spring Data lee para armar la consulta: `findByEstadoOrderByIdAsc`. Cuando el nombre no alcanza, **`@Query`** recibe la consulta escrita en **JPQL**, un SQL que habla de clases y campos (`Pedido p`, `p.valor`) en vez de tablas.

**Para qué sirve:** el filtro por estado de Reparto debe filtrar en la base, no en Java. Y la gerencia quiere saber cuánta plata suma cada estado: eso es un `sum`, que no cabe en un nombre de método.

**Cómo se hace:** declaras los dos métodos en `PedidoRepository`, los usas en el servicio y miras el SQL.

#### Ejemplos

```animacion
sb04-consultas
```

**Ejemplo 1 · Una consulta derivada**

Solo se declara el método: no tiene cuerpo. En el servicio, `listarPorEstado` lo llama en vez de filtrar la lista.

`src/main/java/co/reparto/api/pedido/PedidoRepository.java`

```java
package co.reparto.api.pedido;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PedidoRepository extends JpaRepository<Pedido, Long> {

    // Delega el filtro y el orden a SQL; Spring Data valida la firma contra el campo "estado" al arrancar
    List<Pedido> findByEstadoOrderByIdAsc(EstadoPedido estado);
}
```

`src/main/java/co/reparto/api/pedido/PedidoService.java`

<details>
<summary>Red de seguridad: ver código completo (62 líneas)</summary>

```java
package co.reparto.api.pedido;

import co.reparto.api.notificacion.Notificador;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.domain.Sort;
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
        Pedido pedido = repositorio.save(new Pedido(datos.cliente(), datos.direccion(), datos.valor(), ahora));
        notificador.avisar(pedido.getCliente(), "recibimos tu pedido " + pedido.getId());
        return pedido;
    }

    @Transactional
    public List<Pedido> crearVarios(List<CrearPedidoRequest> lote) {
        return lote.stream()
                .map(this::crear)
                .toList();
    }

    public List<Pedido> listar() {
        return repositorio.findAll(Sort.by("id"));
    }

    public List<Pedido> listarPorEstado(EstadoPedido estado) {
        // Filtra en PostgreSQL en lugar de traer toda la tabla a memoria Java
        return repositorio.findByEstadoOrderByIdAsc(estado);
    }

    public Pedido buscar(long id) {
        return repositorio.findById(id)
                .orElseThrow(() -> new PedidoNoEncontradoException(id));
    }

    public void eliminar(long id) {
        // Valida existencia para responder 404 en vez de ignorar ids inexistentes
        if (!repositorio.existsById(id)) {
            throw new PedidoNoEncontradoException(id);
        }
        repositorio.deleteById(id);
    }
}
```

</details>

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
Hibernate: select p1_0.id,p1_0.cliente,p1_0.creado_en,p1_0.direccion,p1_0.estado,p1_0.valor from pedidos p1_0 where p1_0.estado=? order by p1_0.id

$ curl -s 'localhost:8080/pedidos?estado=CREADO'
[{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"creadoEn":"2026-12-08T23:23:55","estado":"CREADO","id":1},{"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000,"creadoEn":"2026-12-08T23:23:55","estado":"CREADO","id":2},{"cliente":"Marta Ruiz","direccion":"Calle 26 # 68-35","valor":32000,"creadoEn":"2026-12-08T23:23:58","estado":"CREADO","id":3},{"cliente":"Pedro Gil","direccion":"Calle 45 # 13-20","valor":15000,"creadoEn":"2026-12-08T23:24:29","estado":"CREADO","id":4}]
```

Ahora el SQL lleva `where p1_0.estado=?` y `order by`: la base solo devuelve los pedidos que sirven. Si escribes mal el nombre (por ejemplo `findByEstad`), la aplicación no arranca y el error dice qué propiedad no existe.

**Ejemplo 2 · @Query para sumar**

`sumarValorPorEstado` lleva su JPQL; `:estado` toma el valor del parámetro del mismo nombre. `coalesce(..., 0)` devuelve 0 si no hay pedidos. El servicio arma un record `TotalPorEstado` y el controlador lo expone en `GET /pedidos/total`.

`src/main/java/co/reparto/api/pedido/PedidoRepository.java`

```java
package co.reparto.api.pedido;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface PedidoRepository extends JpaRepository<Pedido, Long> {

    List<Pedido> findByEstadoOrderByIdAsc(EstadoPedido estado);

    // coalesce evita devolver null al sumar sin coincidencias, lo que rompería el tipo primitivo long
    @Query("select coalesce(sum(p.valor), 0) from Pedido p where p.estado = :estado")
    long sumarValorPorEstado(EstadoPedido estado);
}
```

`src/main/java/co/reparto/api/pedido/TotalPorEstado.java`

```java
package co.reparto.api.pedido;

public record TotalPorEstado(EstadoPedido estado, long total) {
}
```

`src/main/java/co/reparto/api/pedido/PedidoService.java`

<details>
<summary>Red de seguridad: ver código completo (66 líneas)</summary>

```java
package co.reparto.api.pedido;

import co.reparto.api.notificacion.Notificador;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.domain.Sort;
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
        Pedido pedido = repositorio.save(new Pedido(datos.cliente(), datos.direccion(), datos.valor(), ahora));
        notificador.avisar(pedido.getCliente(), "recibimos tu pedido " + pedido.getId());
        return pedido;
    }

    // Garantiza atomicidad para todo el lote de inserciones
    @Transactional
    public List<Pedido> crearVarios(List<CrearPedidoRequest> lote) {
        return lote.stream()
                .map(this::crear)
                .toList();
    }

    public List<Pedido> listar() {
        return repositorio.findAll(Sort.by("id"));
    }

    public List<Pedido> listarPorEstado(EstadoPedido estado) {
        return repositorio.findByEstadoOrderByIdAsc(estado);
    }

    public TotalPorEstado totalPorEstado(EstadoPedido estado) {
        // Agrega en la base con SUM para evitar traer y recorrer todas las filas en Java
        return new TotalPorEstado(estado, repositorio.sumarValorPorEstado(estado));
    }

    public Pedido buscar(long id) {
        return repositorio.findById(id)
                .orElseThrow(() -> new PedidoNoEncontradoException(id));
    }

    public void eliminar(long id) {
        if (!repositorio.existsById(id)) {
            throw new PedidoNoEncontradoException(id);
        }
        repositorio.deleteById(id);
    }
}
```

</details>

`src/main/java/co/reparto/api/pedido/PedidoController.java`

<details>
<summary>Red de seguridad: ver código completo (62 líneas)</summary>

```java
package co.reparto.api.pedido;

import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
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

    // Ruta literal: Spring la prioriza sobre /{id} evitando conflictos de enrutamiento
    @GetMapping("/total")
    public TotalPorEstado total(@RequestParam EstadoPedido estado) {
        return servicio.totalPorEstado(estado);
    }

    @GetMapping("/{id}")
    public Pedido buscar(@PathVariable long id) {
        return servicio.buscar(id);
    }

    @PostMapping
    public ResponseEntity<Pedido> crear(@Valid @RequestBody CrearPedidoRequest datos) {
        Pedido pedido = servicio.crear(datos);
        return ResponseEntity.created(URI.create("/pedidos/" + pedido.getId())).body(pedido);
    }

    @PostMapping("/lote")
    public List<Pedido> crearVarios(@RequestBody List<CrearPedidoRequest> lote) {
        return servicio.crearVarios(lote);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable long id) {
        servicio.eliminar(id);
        // 204 No Content evita cuerpo vacío innecesario tras eliminar el recurso
        return ResponseEntity.noContent().build();
    }
}
```

</details>

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
Hibernate: select coalesce(sum(p1_0.valor),0) from pedidos p1_0 where p1_0.estado=?
Hibernate: select coalesce(sum(p1_0.valor),0) from pedidos p1_0 where p1_0.estado=?

$ curl -s 'localhost:8080/pedidos/total?estado=CREADO'
{"estado":"CREADO","total":90000}

$ curl -s 'localhost:8080/pedidos/total?estado=ENTREGADO'
{"estado":"ENTREGADO","total":0}
```

Hibernate tradujo `sum(p.valor)` de la clase `Pedido` a `sum(p1_0.valor)` de la tabla `pedidos`. `/pedidos/total` no choca con `/pedidos/{id}`: Spring prefiere la ruta escrita completa.

#### Comprueba que funciona

1. Agrega `@Query`, `TotalPorEstado` y `GET /pedidos/total`, reinicia y ejecuta `curl -s 'localhost:8080/pedidos/total?estado=ENTREGADO'`. Debes ver: `{"estado":"ENTREGADO","total":0}`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Consultas derivadas y @Query», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** la aplicación no arranca y el error menciona una propiedad que no existe → escribiste mal el nombre del método (por ejemplo `findByEstad`); debe coincidir con el campo `estado`. El SQL sigue sin `where` → el servicio aún filtra en Java; cambia `listarPorEstado` para que llame al método nuevo.

### Tema 5: Paginación con Pageable · Aplicación · 20 min

#### Explicación

**Qué es:** un libro se lee por páginas, no todo de una vez. **`Pageable`** es un parámetro que Spring llena con `page` (qué página, desde 0), `size` (cuántos por página) y `sort` (orden). El repositorio devuelve un **`Page`**: los elementos de esa página más el total de elementos y de páginas.

**Para qué sirve:** cuando Reparto tenga cien mil pedidos, `GET /pedidos` sin límite tumbaría la aplicación. La app del celular pide de a 20 y muestra «página 1 de 5000».

**Cómo se hace:** agregas `GET /pedidos/pagina` que recibe un `Pageable`, lo pruebas con `?page=0&size=2&sort=valor,desc` y arreglas el formato del JSON con `@EnableSpringDataWebSupport`.

#### Ejemplos

```animacion
sb04-pageable
```

**Ejemplo 1 · Una página de pedidos**

El servicio agrega `listarPagina` y el controlador, `GET /pedidos/pagina`.

`src/main/java/co/reparto/api/pedido/PedidoService.java`

<details>
<summary>Red de seguridad: ver código completo (72 líneas)</summary>

```java
package co.reparto.api.pedido;

import co.reparto.api.notificacion.Notificador;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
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
        Pedido pedido = repositorio.save(new Pedido(datos.cliente(), datos.direccion(), datos.valor(), ahora));
        notificador.avisar(pedido.getCliente(), "recibimos tu pedido " + pedido.getId());
        return pedido;
    }

    @Transactional
    public List<Pedido> crearVarios(List<CrearPedidoRequest> lote) {
        return lote.stream()
                .map(this::crear)
                .toList();
    }

    public List<Pedido> listar() {
        return repositorio.findAll(Sort.by("id"));
    }

    public Page<Pedido> listarPagina(Pageable pagina) {
        // Aplica LIMIT/OFFSET y cuenta el total en SQL para no cargar tablas grandes en memoria
        return repositorio.findAll(pagina);
    }

    public List<Pedido> listarPorEstado(EstadoPedido estado) {
        return repositorio.findByEstadoOrderByIdAsc(estado);
    }

    public TotalPorEstado totalPorEstado(EstadoPedido estado) {
        return new TotalPorEstado(estado, repositorio.sumarValorPorEstado(estado));
    }

    public Pedido buscar(long id) {
        return repositorio.findById(id)
                .orElseThrow(() -> new PedidoNoEncontradoException(id));
    }

    public void eliminar(long id) {
        // Verifica antes para distinguir un id ausente con 404
        if (!repositorio.existsById(id)) {
            throw new PedidoNoEncontradoException(id);
        }
        repositorio.deleteById(id);
    }
}
```

</details>

`src/main/java/co/reparto/api/pedido/PedidoController.java`

<details>
<summary>Red de seguridad: ver código completo (69 líneas)</summary>

```java
package co.reparto.api.pedido;

import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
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

    @GetMapping("/pagina")
    // Spring Data resuelve automáticamente ?page, ?size y ?sort en un objeto Pageable
    public Page<Pedido> pagina(Pageable pagina) {
        return servicio.listarPagina(pagina);
    }

    @GetMapping("/total")
    public TotalPorEstado total(@RequestParam EstadoPedido estado) {
        return servicio.totalPorEstado(estado);
    }

    @GetMapping("/{id}")
    public Pedido buscar(@PathVariable long id) {
        return servicio.buscar(id);
    }

    @PostMapping
    public ResponseEntity<Pedido> crear(@Valid @RequestBody CrearPedidoRequest datos) {
        Pedido pedido = servicio.crear(datos);
        return ResponseEntity.created(URI.create("/pedidos/" + pedido.getId())).body(pedido);
    }

    @PostMapping("/lote")
    public List<Pedido> crearVarios(@RequestBody List<CrearPedidoRequest> lote) {
        return servicio.crearVarios(lote);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable long id) {
        servicio.eliminar(id);
        // 204 indica eliminación exitosa sin cuerpo JSON
        return ResponseEntity.noContent().build();
    }
}
```

</details>

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
Hibernate: select p1_0.id,p1_0.cliente,p1_0.creado_en,p1_0.direccion,p1_0.estado,p1_0.valor from pedidos p1_0 order by p1_0.valor desc offset ? rows fetch first ? rows only
Hibernate: select count(p1_0.id) from pedidos p1_0
2026-12-08T23:32:18.346-05:00  WARN 24014 --- [reparto-api] [nio-8080-exec-1] ration$PageModule$WarningLoggingModifier : Serializing PageImpl instances as-is is not supported, meaning that there is no guarantee about the stability of the resulting JSON structure!

$ curl -s 'localhost:8080/pedidos/pagina?page=0&size=2&sort=valor,desc'
{"content":[{"cliente":"Marta Ruiz","direccion":"Calle 26 # 68-35","valor":32000,"creadoEn":"2026-12-08T23:23:58","estado":"CREADO","id":3},{"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000,"creadoEn":"2026-12-08T23:23:55","estado":"CREADO","id":2}],"empty":false,"first":true,"last":false,"number":0,"numberOfElements":2,"pageable":{"offset":0,"pageNumber":0,"pageSize":2,"paged":true,"sort":{"empty":false,"sorted":true,"unsorted":false},"unpaged":false},"size":2,"sort":{"empty":false,"sorted":true,"unsorted":false},"totalElements":4,"totalPages":2}
```

Hibernate hizo dos consultas: la página (`offset ? rows fetch first ? rows only`) y el total (`count`). La respuesta funciona, pero el log advierte que el JSON de `PageImpl` puede cambiar entre versiones: trae muchos campos internos (`pageable`, `sort`, `empty`…).

**Ejemplo 2 · Un JSON de página estable**

Se agrega `PaginacionConfig` con `@EnableSpringDataWebSupport(pageSerializationMode = VIA_DTO)`. Se piden las dos páginas.

`src/main/java/co/reparto/api/config/PaginacionConfig.java`

```java
package co.reparto.api.config;

import static org.springframework.data.web.config.EnableSpringDataWebSupport.PageSerializationMode.VIA_DTO;

import org.springframework.context.annotation.Configuration;
import org.springframework.data.web.config.EnableSpringDataWebSupport;

// Se ubica bajo co.reparto.api para que el escaneo de componentes la aplique en el arranque
@Configuration
// Serializa Page mediante PagedModel estable en vez de exponer campos internos de PageImpl
@EnableSpringDataWebSupport(pageSerializationMode = VIA_DTO)
public class PaginacionConfig {
}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'

$ curl -s 'localhost:8080/pedidos/pagina?page=0&size=2&sort=valor,desc'
{"content":[{"cliente":"Marta Ruiz","direccion":"Calle 26 # 68-35","valor":32000,"creadoEn":"2026-12-08T23:23:58","estado":"CREADO","id":3},{"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000,"creadoEn":"2026-12-08T23:23:55","estado":"CREADO","id":2}],"page":{"size":2,"number":0,"totalElements":4,"totalPages":2}}

$ curl -s 'localhost:8080/pedidos/pagina?page=1&size=2&sort=valor,desc'
{"content":[{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"creadoEn":"2026-12-08T23:23:55","estado":"CREADO","id":1},{"cliente":"Pedro Gil","direccion":"Calle 45 # 13-20","valor":15000,"creadoEn":"2026-12-08T23:24:29","estado":"CREADO","id":4}],"page":{"size":2,"number":1,"totalElements":4,"totalPages":2}}
```

Ya no hay advertencia (la primera línea es solo el comando: el log no mostró ningún `WARN`). El JSON quedó en `content` y `page` con `size`, `number`, `totalElements` y `totalPages`: lo que necesita la app para pintar «página 2 de 2».

#### Comprueba que funciona

1. Agrega `listarPagina` y `GET /pedidos/pagina`, reinicia y ejecuta `curl -s 'localhost:8080/pedidos/pagina?page=0&size=2&sort=valor,desc'`. Debes ver: `{"content":[{"cliente":"Marta Ruiz",…"valor":32000,…` y en el log `offset ? rows fetch first ? rows only` y la advertencia `Serializing PageImpl instances as-is is not supported`.
2. Guarda `PaginacionConfig`, reinicia y repite el `curl`. Debes ver: el mismo `content` y ya ninguna línea `WARN` en el log.
3. Pide `page=1` con el mismo tamaño y orden. Debes ver: `{"content":[{"cliente":"Ana Gómez",…"valor":18000,…`.
4. **Rompe y comprueba · 2 min:** reemplaza `sort=valor,desc` por `sort=precio,desc` en la URL del `curl` hacia `/pedidos/pagina`; Spring Data lanzará `PropertyReferenceException` al no existir ese atributo en la entidad `Pedido` y recibirás un error `500` en la respuesta. Restaura `sort=valor,desc` para obtener la página ordenada.

**Si no ves eso:** la terminal ignora `&size=2` y trae todo → faltan las comillas simples alrededor de la URL; sin ellas, `&` corta el comando. La advertencia no se va → `PaginacionConfig` no tiene `@Configuration` o quedó fuera de `co.reparto.api`.

### Tema 6: Relaciones @ManyToOne y @OneToMany · Aplicación · 30 min

#### Explicación

**Qué es:** cada pedido lleva escrito el nombre de su conductor, y cada conductor tiene su lista de pedidos. **`@ManyToOne`** dice «muchos pedidos tienen un conductor» y se guarda como la columna `conductor_id`. **`@OneToMany(mappedBy = "conductor")`** es el otro lado: la lista de pedidos del conductor, sin columna propia. Con **`FetchType.LAZY`**, el conductor se carga solo cuando lo usas.

**Para qué sirve:** Reparto asigna cada pedido a un conductor y necesita ver qué lleva cada uno. Sin relaciones tendrías que cruzar los `id` a mano.

**Cómo se hace:** creas la tabla con `V3`, la entidad `Conductor` y su API; agregas `@ManyToOne` con el método `asignar`; y al final la lista `@OneToMany`.

#### Ejemplos

```animacion
sb04-relaciones
```

**Ejemplo 1 · La entidad Conductor**

Se crea el paquete `conductor` con la entidad, su repositorio, un record para crearlo y su controlador. `@ResponseStatus(HttpStatus.CREATED)` hace que el POST responda `201` sin `ResponseEntity`. `V3` crea la tabla y la columna `conductor_id` en `pedidos`.

`src/main/resources/db/migration/V3__crear_conductores.sql`

```sql
create table conductores (
    /* Usa identity estándar de PostgreSQL en lugar de serial legado */
    id      bigint generated always as identity primary key,
    nombre  varchar(100) not null,
    /* Restricción unique en BD para evitar placas duplicadas incluso bajo concurrencia */
    placa   varchar(10)  not null unique
);

/* Llave foránea opcional al crear pedido; garantiza integridad referencial al asignar conductor */
alter table pedidos add column conductor_id bigint references conductores (id);
```

`src/main/java/co/reparto/api/conductor/Conductor.java`

```java
package co.reparto.api.conductor;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
// Mapea explícitamente con la tabla creada en V3
@Table(name = "conductores")
public class Conductor {

    @Id
    // Delega la secuencia de claves primarias a PostgreSQL
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nombre;

    private String placa;

    // Constructor sin argumentos requerido por JPA; protected impide instanciación incompleta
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

`src/main/java/co/reparto/api/conductor/ConductorRepository.java`

```java
package co.reparto.api.conductor;

import org.springframework.data.jpa.repository.JpaRepository;

// Spring Data genera la implementación en tiempo de ejecución para ahorrar código repetitivo
public interface ConductorRepository extends JpaRepository<Conductor, Long> {
    // Hereda las operaciones CRUD estándar sobre Conductor
}
```

`src/main/java/co/reparto/api/conductor/CrearConductorRequest.java`

```java
package co.reparto.api.conductor;

import jakarta.validation.constraints.NotBlank;

// DTO inmutable separado de la entidad para validar la entrada antes de tocar JPA
// @NotBlank rechaza cadenas vacías o solo con espacios antes de llegar a la base de datos
public record CrearConductorRequest(@NotBlank String nombre, @NotBlank String placa) {
}
```

`src/main/java/co/reparto/api/conductor/ConductorController.java`

```java
package co.reparto.api.conductor;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.data.domain.Sort;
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

    private final ConductorRepository repositorio;

    public ConductorController(ConductorRepository repositorio) {
        this.repositorio = repositorio;
    }

    @PostMapping
    // Devuelve 201 Created sin necesidad de envolver la respuesta en ResponseEntity
    @ResponseStatus(HttpStatus.CREATED)
    // @Valid activa las restricciones del record y devuelve 400 si falta nombre o placa
    public Conductor crear(@Valid @RequestBody CrearConductorRequest datos) {
        return repositorio.save(new Conductor(datos.nombre(), datos.placa()));
    }

    @GetMapping
    public List<Conductor> listar() {
        // Orden determinista para evitar variaciones entre ejecuciones de PostgreSQL
        return repositorio.findAll(Sort.by("id"));
    }
}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T23:33:01.997-05:00  INFO 28775 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : The following 1 profile is active: "dev"
2026-12-08T23:33:06.618-05:00  INFO 28775 --- [reparto-api] [           main] o.f.core.internal.command.DbValidate     : Successfully validated 3 migrations (execution time 00:00.020s)
2026-12-08T23:33:06.650-05:00  INFO 28775 --- [reparto-api] [           main] o.f.core.internal.command.DbMigrate      : Current version of schema "public": 2
2026-12-08T23:33:06.661-05:00  INFO 28775 --- [reparto-api] [           main] o.f.core.internal.command.DbMigrate      : Migrating schema "public" to version "3 - crear conductores"
2026-12-08T23:33:06.685-05:00  INFO 28775 --- [reparto-api] [           main] o.f.core.internal.command.DbMigrate      : Successfully applied 1 migration to schema "public", now at version v3 (execution time 00:00.014s)
2026-12-08T23:33:11.347-05:00  INFO 28775 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T23:33:11.362-05:00  INFO 28775 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 10.048 seconds (process running for 10.758)

$ curl -s -X POST localhost:8080/conductores -H 'Content-Type: application/json' -d '{"nombre":"Carlos Rojas","placa":"ABC123"}'
{"nombre":"Carlos Rojas","placa":"ABC123","id":1}

$ curl -s -X POST localhost:8080/conductores -H 'Content-Type: application/json' -d '{"nombre":"Diana Mora","placa":"XYZ789"}'
{"nombre":"Diana Mora","placa":"XYZ789","id":2}

$ curl -s -X POST localhost:8080/conductores -H 'Content-Type: application/json' -d '{"nombre":"Jorge Peña","placa":"KLM456"}'
{"nombre":"Jorge Peña","placa":"KLM456","id":3}

$ curl -s localhost:8080/conductores
[{"nombre":"Carlos Rojas","placa":"ABC123","id":1},{"nombre":"Diana Mora","placa":"XYZ789","id":2},{"nombre":"Jorge Peña","placa":"KLM456","id":3}]
```

Flyway aplicó la versión 3 y se crearon tres conductores. `references conductores (id)` es una **llave foránea**: la base no deja poner en `conductor_id` un conductor que no existe.

**Ejemplo 2 · @ManyToOne: asignar un pedido**

`Pedido` gana el campo `conductor` y el método `asignar`, que también cambia el estado. Como el conductor es `LAZY`, devolver la entidad como JSON ya no sirve; el record `PedidoRespuesta` saca solo el nombre del conductor. El servicio devuelve `PedidoRespuesta` en todos sus métodos y lleva `@Transactional(readOnly = true)` en la clase: cada lectura corre en una transacción. El controlador agrega `PUT /pedidos/{id}/conductor/{conductorId}`.

`src/main/java/co/reparto/api/pedido/Pedido.java`

<details>
<summary>Red de seguridad: ver código completo (84 líneas)</summary>

```java
package co.reparto.api.pedido;

import co.reparto.api.conductor.Conductor;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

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

    private LocalDateTime creadoEn;

    // @ManyToOne es EAGER por defecto; LAZY evita cargar el conductor cuando no se necesita
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "conductor_id")
    private Conductor conductor;

    protected Pedido() {
    }

    public Pedido(String cliente, String direccion, int valor, LocalDateTime creadoEn) {
        this.cliente = cliente;
        this.direccion = direccion;
        this.valor = valor;
        this.estado = EstadoPedido.CREADO;
        this.creadoEn = creadoEn;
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

    public LocalDateTime getCreadoEn() {
        return creadoEn;
    }

    public Conductor getConductor() {
        return conductor;
    }

    // Encapsula la transición de estado para garantizar que todo pedido asignado cambie a ASIGNADO
    public void asignar(Conductor conductor) {
        this.conductor = conductor;
        this.estado = EstadoPedido.ASIGNADO;
    }
}
```

</details>

**Nombres que aparecen aquí por primera vez:**

- `@JoinColumn`: la columna que guarda la referencia a la otra tabla.

`src/main/java/co/reparto/api/pedido/PedidoRespuesta.java`

```java
package co.reparto.api.pedido;

import java.time.LocalDateTime;

// DTO de salida que desacopla el contrato JSON de la entidad JPA y evita serializar proxies LAZY
public record PedidoRespuesta(
        Long id,
        String cliente,
        String direccion,
        int valor,
        EstadoPedido estado,
        LocalDateTime creadoEn,
        String conductor) {

    static PedidoRespuesta desde(Pedido pedido) {
        // Resuelve la relación LAZY dentro de la transacción del servicio y tolera pedidos sin asignar
        String conductor = pedido.getConductor() == null ? null : pedido.getConductor().getNombre();
        return new PedidoRespuesta(pedido.getId(), pedido.getCliente(), pedido.getDireccion(), pedido.getValor(),
                pedido.getEstado(), pedido.getCreadoEn(), conductor);
    }
}
```

`src/main/java/co/reparto/api/pedido/PedidoService.java`

<details>
<summary>Red de seguridad: ver código completo (96 líneas)</summary>

```java
package co.reparto.api.pedido;

import co.reparto.api.conductor.Conductor;
import co.reparto.api.conductor.ConductorRepository;
import co.reparto.api.notificacion.Notificador;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
// Mantiene la sesión abierta durante el mapeo a PedidoRespuesta y optimiza lecturas sin dirty checking
@Transactional(readOnly = true)
public class PedidoService {

    private final PedidoRepository repositorio;
    private final ConductorRepository conductores;
    private final Notificador notificador;
    private final Clock reloj;

    public PedidoService(PedidoRepository repositorio, ConductorRepository conductores,
            @Qualifier("notificadorSms") Notificador notificador, Clock reloj) {
        this.repositorio = repositorio;
        this.conductores = conductores;
        this.notificador = notificador;
        this.reloj = reloj;
    }

    // Sobrescribe readOnly = true para permitir escritura en base de datos
    @Transactional
    public PedidoRespuesta crear(CrearPedidoRequest datos) {
        LocalDateTime ahora = LocalDateTime.now(reloj).truncatedTo(ChronoUnit.SECONDS);
        Pedido pedido = repositorio.save(new Pedido(datos.cliente(), datos.direccion(), datos.valor(), ahora));
        notificador.avisar(pedido.getCliente(), "recibimos tu pedido " + pedido.getId());
        return PedidoRespuesta.desde(pedido);
    }

    @Transactional
    public List<PedidoRespuesta> crearVarios(List<CrearPedidoRequest> lote) {
        return lote.stream()
                .map(this::crear)
                .toList();
    }

    @Transactional
    public PedidoRespuesta asignar(long id, long conductorId) {
        Pedido pedido = buscarEntidad(id);
        Conductor conductor = conductores.findById(conductorId)
                .orElseThrow(() -> new IllegalArgumentException("No existe el conductor " + conductorId));
        pedido.asignar(conductor);
        return PedidoRespuesta.desde(pedido);
    }

    public List<PedidoRespuesta> listar() {
        return repositorio.findAll(Sort.by("id")).stream()
                .map(PedidoRespuesta::desde)
                .toList();
    }

    public Page<PedidoRespuesta> listarPagina(Pageable pagina) {
        return repositorio.findAll(pagina).map(PedidoRespuesta::desde);
    }

    public List<PedidoRespuesta> listarPorEstado(EstadoPedido estado) {
        return repositorio.findByEstadoOrderByIdAsc(estado).stream()
                .map(PedidoRespuesta::desde)
                .toList();
    }

    public TotalPorEstado totalPorEstado(EstadoPedido estado) {
        return new TotalPorEstado(estado, repositorio.sumarValorPorEstado(estado));
    }

    public PedidoRespuesta buscar(long id) {
        return PedidoRespuesta.desde(buscarEntidad(id));
    }

    @Transactional
    public void eliminar(long id) {
        if (!repositorio.existsById(id)) {
            throw new PedidoNoEncontradoException(id);
        }
        repositorio.deleteById(id);
    }

    private Pedido buscarEntidad(long id) {
        return repositorio.findById(id)
                .orElseThrow(() -> new PedidoNoEncontradoException(id));
    }
}
```

</details>

`src/main/java/co/reparto/api/pedido/PedidoController.java`

<details>
<summary>Red de seguridad: ver código completo (75 líneas)</summary>

```java
package co.reparto.api.pedido;

import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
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
    public List<PedidoRespuesta> listar(@RequestParam(required = false) EstadoPedido estado) {
        if (estado == null) {
            return servicio.listar();
        }
        return servicio.listarPorEstado(estado);
    }

    @GetMapping("/pagina")
    public Page<PedidoRespuesta> pagina(Pageable pagina) {
        return servicio.listarPagina(pagina);
    }

    @GetMapping("/total")
    public TotalPorEstado total(@RequestParam EstadoPedido estado) {
        return servicio.totalPorEstado(estado);
    }

    @GetMapping("/{id}")
    public PedidoRespuesta buscar(@PathVariable long id) {
        return servicio.buscar(id);
    }

    @PostMapping
    public ResponseEntity<PedidoRespuesta> crear(@Valid @RequestBody CrearPedidoRequest datos) {
        PedidoRespuesta pedido = servicio.crear(datos);
        // Devuelve DTO en lugar de la entidad para evitar filtrar relaciones LAZY a Jackson
        return ResponseEntity.created(URI.create("/pedidos/" + pedido.id())).body(pedido);
    }

    @PostMapping("/lote")
    public List<PedidoRespuesta> crearVarios(@RequestBody List<CrearPedidoRequest> lote) {
        return servicio.crearVarios(lote);
    }

    // PUT representa la asignación idempotente del conductor como subrecurso del pedido
    @PutMapping("/{id}/conductor/{conductorId}")
    public PedidoRespuesta asignar(@PathVariable long id, @PathVariable long conductorId) {
        return servicio.asignar(id, conductorId);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable long id) {
        servicio.eliminar(id);
        return ResponseEntity.noContent().build();
    }
}
```

</details>

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
Hibernate: select p1_0.id,p1_0.cliente,p1_0.conductor_id,p1_0.creado_en,p1_0.direccion,p1_0.estado,p1_0.valor from pedidos p1_0 where p1_0.id=?
Hibernate: select c1_0.id,c1_0.nombre,c1_0.placa from conductores c1_0 where c1_0.id=?
Hibernate: update pedidos set cliente=?,conductor_id=?,creado_en=?,direccion=?,estado=?,valor=? where id=?

$ curl -s -X PUT localhost:8080/pedidos/1/conductor/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","creadoEn":"2026-12-08T23:23:55","conductor":"Carlos Rojas"}

$ curl -s -X PUT localhost:8080/pedidos/2/conductor/1
{"id":2,"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000,"estado":"ASIGNADO","creadoEn":"2026-12-08T23:23:55","conductor":"Carlos Rojas"}

$ curl -s -X PUT localhost:8080/pedidos/3/conductor/2
{"id":3,"cliente":"Marta Ruiz","direccion":"Calle 26 # 68-35","valor":32000,"estado":"ASIGNADO","creadoEn":"2026-12-08T23:23:58","conductor":"Diana Mora"}

$ curl -s -X PUT localhost:8080/pedidos/4/conductor/3
{"id":4,"cliente":"Pedro Gil","direccion":"Calle 45 # 13-20","valor":15000,"estado":"ASIGNADO","creadoEn":"2026-12-08T23:24:29","conductor":"Jorge Peña"}
```

**Nombres que aparecen aquí por primera vez:**

- `@PutMapping`: atiende las peticiones PUT (reemplazar o actualizar).

Mira el SQL de la primera asignación: un `select` del pedido, uno del conductor y un `update`. El servicio nunca llamó `save`: dentro de una transacción, Hibernate nota que la entidad cambió y la guarda al terminar. Eso se llama **dirty checking**.

**Ejemplo 3 · @OneToMany: los pedidos de cada conductor**

`Conductor` gana la lista `pedidos`. `ConductorService` arma un `ConductorRespuesta` con los números de sus pedidos, dentro de una transacción de solo lectura, y el controlador lo usa.

`src/main/java/co/reparto/api/conductor/Conductor.java`

<details>
<summary>Red de seguridad: ver código completo (53 líneas)</summary>

```java
package co.reparto.api.conductor;

import co.reparto.api.pedido.Pedido;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "conductores")
public class Conductor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nombre;

    private String placa;

    // mappedBy señala al dueño de la FK en Pedido para no crear una tabla intermedia innecesaria
    @OneToMany(mappedBy = "conductor")
    // Inicializa la lista para evitar NullPointerException en conductores recién creados
    private List<Pedido> pedidos = new ArrayList<>();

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

    public List<Pedido> getPedidos() {
        return pedidos;
    }
}
```

</details>

`src/main/java/co/reparto/api/conductor/ConductorRespuesta.java`

```java
package co.reparto.api.conductor;

import co.reparto.api.pedido.Pedido;
import java.util.List;

// Proyecta solo los ids de pedidos para cortar ciclos de serialización bidireccional en JSON
public record ConductorRespuesta(Long id, String nombre, String placa, List<Long> pedidos) {

    static ConductorRespuesta desde(Conductor conductor) {
        // Al ser @OneToMany LAZY, exige sesión activa o carga previa para no fallar con LazyInitializationException
        List<Long> pedidos = conductor.getPedidos().stream()
                .map(Pedido::getId)
                .toList();
        return new ConductorRespuesta(conductor.getId(), conductor.getNombre(), conductor.getPlaca(), pedidos);
    }
}
```

`src/main/java/co/reparto/api/conductor/ConductorService.java`

```java
package co.reparto.api.conductor;

import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ConductorService {

    private final ConductorRepository repositorio;

    public ConductorService(ConductorRepository repositorio) {
        this.repositorio = repositorio;
    }

    @Transactional
    public ConductorRespuesta crear(CrearConductorRequest datos) {
        return ConductorRespuesta.desde(repositorio.save(new Conductor(datos.nombre(), datos.placa())));
    }

    // Mantiene viva la sesión mientras ConductorRespuesta.desde lee la colección LAZY de pedidos
    // Provoca 1 + N consultas mientras no se use @EntityGraph o JOIN FETCH
    @Transactional(readOnly = true)
    public List<ConductorRespuesta> listar() {
        return repositorio.findAll(Sort.by("id")).stream()
                .map(ConductorRespuesta::desde)
                .toList();
    }
}
```

`src/main/java/co/reparto/api/conductor/ConductorController.java` <!-- c4-onetomany -->

```java
package co.reparto.api.conductor;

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

    // Delega en el servicio para que la conversión a DTO ocurra dentro de la transacción
    private final ConductorService servicio;

    public ConductorController(ConductorService servicio) {
        this.servicio = servicio;
    }

    @PostMapping
    // Responde 201 Created tras persistir el nuevo conductor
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

```salida
$ curl -s localhost:8080/conductores
[{"id":1,"nombre":"Carlos Rojas","placa":"ABC123","pedidos":[1,2]},{"id":2,"nombre":"Diana Mora","placa":"XYZ789","pedidos":[3]},{"id":3,"nombre":"Jorge Peña","placa":"KLM456","pedidos":[4]}]
```

Carlos lleva los pedidos 1 y 2; Diana, el 3; Jorge, el 4. La respuesta es correcta, pero el log esconde un problema: lo ves en el tema 7.

#### Comprueba que funciona

1. Agrega `@ManyToOne`, `PedidoRespuesta` y el `PUT`, reinicia y ejecuta `curl -s -X PUT localhost:8080/pedidos/1/conductor/1`. Debes ver: `"estado":"ASIGNADO"` y `"conductor":"Carlos Rojas"`, y en el log `Hibernate: update pedidos set …`.
2. Asigna los pedidos 2, 3 y 4 como en el ejemplo, agrega `@OneToMany` y `ConductorService`, reinicia y ejecuta `curl -s localhost:8080/conductores`. Debes ver: `[{"id":1,"nombre":"Carlos Rojas","placa":"ABC123","pedidos":[1,2]},{"id":2,…,"pedidos":[3]},{"id":3,…,"pedidos":[4]}]`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Relaciones @ManyToOne y @OneToMany», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** al arrancar sale `Schema validation: missing column` (como en el tema 2) con la columna `conductor_id` → Flyway no aplicó `V3`; revisa el nombre del archivo y los dos guiones bajos. Un pedido sale con `"pedidos":[]` en su conductor → el `PUT` usó otro número; repítelo con los `id` que te devolvieron.

### Tema 7: El problema N+1 y @EntityGraph / JOIN FETCH · Integración · 25 min

#### Explicación

**Qué es:** el domiciliario que va a la bodega por cada paquete, en vez de cargar todos en un viaje. El **problema N+1** pasa cuando una consulta trae N filas (los conductores) y después, por cada una, sale otra consulta (sus pedidos): 1 + N consultas. **`@EntityGraph`** y **`JOIN FETCH`** le piden a Hibernate traer la relación en la misma consulta.

**Para qué sirve:** con 3 conductores son 4 consultas y no se nota; con 500 conductores serían 501 por cada `GET /conductores`. Contar las líneas `Hibernate:` del log es la forma de detectarlo antes de producción.

**Cómo se hace:** cuentas las consultas del tema 6, agregas un método con `@EntityGraph`, cuentas otra vez, y ves la versión con `JOIN FETCH`.

#### Ejemplos

```animacion
sb04-n-mas-1
```

**Ejemplo 1 · Contar las consultas**

No cambia ningún archivo. Estas son las líneas `Hibernate:` que salieron durante un solo `GET /conductores`:

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
Hibernate: select c1_0.id,c1_0.nombre,c1_0.placa from conductores c1_0 order by c1_0.id
Hibernate: select p1_0.conductor_id,p1_0.id,p1_0.cliente,p1_0.creado_en,p1_0.direccion,p1_0.estado,p1_0.valor from pedidos p1_0 where p1_0.conductor_id=?
Hibernate: select p1_0.conductor_id,p1_0.id,p1_0.cliente,p1_0.creado_en,p1_0.direccion,p1_0.estado,p1_0.valor from pedidos p1_0 where p1_0.conductor_id=?
Hibernate: select p1_0.conductor_id,p1_0.id,p1_0.cliente,p1_0.creado_en,p1_0.direccion,p1_0.estado,p1_0.valor from pedidos p1_0 where p1_0.conductor_id=?
```

Una consulta para los 3 conductores y 3 más, una por conductor (`where p1_0.conductor_id=?`): 1 + 3. Cada `conductor.getPedidos()` dentro de `ConductorRespuesta.desde` disparó la suya.

**Ejemplo 2 · @EntityGraph**

`ConductorRepository` declara `findAllByOrderByIdAsc` con `@EntityGraph(attributePaths = "pedidos")`, y el servicio lo usa en vez de `findAll`.

`src/main/java/co/reparto/api/conductor/ConductorRepository.java` <!-- c4-entitygraph -->

```java
package co.reparto.api.conductor;

import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ConductorRepository extends JpaRepository<Conductor, Long> {

    // Carga conductores y sus pedidos en un único LEFT JOIN para eliminar las N consultas extra
    // Mantiene la relación LAZY en la entidad y la vuelve EAGER solo en este caso de uso
    @EntityGraph(attributePaths = "pedidos")
    List<Conductor> findAllByOrderByIdAsc();
}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
Hibernate: select c1_0.id,c1_0.nombre,p1_0.conductor_id,p1_0.id,p1_0.cliente,p1_0.creado_en,p1_0.direccion,p1_0.estado,p1_0.valor,c1_0.placa from conductores c1_0 left join pedidos p1_0 on c1_0.id=p1_0.conductor_id order by c1_0.id

$ curl -s localhost:8080/conductores
[{"id":1,"nombre":"Carlos Rojas","placa":"ABC123","pedidos":[1,2]},{"id":2,"nombre":"Diana Mora","placa":"XYZ789","pedidos":[3]},{"id":3,"nombre":"Jorge Peña","placa":"KLM456","pedidos":[4]}]
```

Una sola consulta con `left join pedidos`: trae los conductores y sus pedidos juntos. La respuesta es la misma.

**Ejemplo 3 · JOIN FETCH con @Query**

Lo mismo escrito en JPQL: `left join fetch c.pedidos`. `distinct` evita repetir al conductor que tiene dos pedidos. El servicio llama `listarConPedidos`.

`src/main/java/co/reparto/api/conductor/ConductorRepository.java` <!-- c4-joinfetch -->

```java
package co.reparto.api.conductor;

import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ConductorRepository extends JpaRepository<Conductor, Long> {

    @EntityGraph(attributePaths = "pedidos")
    List<Conductor> findAllByOrderByIdAsc();

    // distinct deduplica referencias de Conductor cuando el JOIN devuelve varias filas por sus pedidos
    @Query("select distinct c from Conductor c left join fetch c.pedidos order by c.id")
    List<Conductor> listarConPedidos();
}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
Hibernate: select distinct c1_0.id,c1_0.nombre,p1_0.conductor_id,p1_0.id,p1_0.cliente,p1_0.creado_en,p1_0.direccion,p1_0.estado,p1_0.valor,c1_0.placa from conductores c1_0 left join pedidos p1_0 on c1_0.id=p1_0.conductor_id order by c1_0.id
```

Otra vez una sola consulta. Las dos formas sirven; `@EntityGraph` evita escribir JPQL. El proyecto sigue con `@EntityGraph`: en el servicio, vuelve a llamar `findAllByOrderByIdAsc`.

#### Comprueba que funciona

1. Con `show-sql` activo, ejecuta `curl -s localhost:8080/conductores` y cuenta las líneas `Hibernate:` del log. Debes ver: una consulta a `conductores` y tres con `where p1_0.conductor_id=?` (1 + 3).
2. Agrega `findAllByOrderByIdAsc` con `@EntityGraph`, úsalo en el servicio, reinicia y repite el `curl`. Debes ver: una sola línea, con `left join pedidos p1_0 on c1_0.id=p1_0.conductor_id`, y la misma respuesta.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El problema N+1 y @EntityGraph / JOIN FETCH», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** siguen saliendo cuatro consultas → el servicio todavía llama `findAll`; cámbialo por el método nuevo y reinicia. Conductor 1 aparece dos veces con `JOIN FETCH` → falta `distinct` en la consulta.

### Tema 8: El error más común: LazyInitializationException · Integración · 15 min

#### Explicación

**Qué es:** pedir un paquete a la bodega cuando ya cerró. Una relación `LAZY` se carga cuando la usas, pero solo si la **sesión** de Hibernate (la conexión con su transacción) sigue abierta. Si la usas después, sale **LazyInitializationException**: «no session».

**Para qué sirve reconocerlo:** en `reparto-api` pasa al quitar `@Transactional` de un método que recorre una relación, o al recorrerla en el controlador. Con `spring.jpa.open-in-view: false` (tema 2) la sesión no se queda abierta durante toda la petición, y el error aparece apenas lo escribes, no en producción.

**Cómo se hace:** quitas la transacción y el `@EntityGraph` de `listar`, ves el error, y lo arreglas trayendo los pedidos en la misma consulta.

#### Ejemplos

```animacion
sb04-lazy
```

**Ejemplo 1 · Sin transacción y sin EntityGraph**

`listar` pierde `@Transactional` y vuelve a usar `findAll`.

`src/main/java/co/reparto/api/conductor/ConductorService.java` <!-- c4-lazy -->

```java
package co.reparto.api.conductor;

import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ConductorService {

    private final ConductorRepository repositorio;

    public ConductorService(ConductorRepository repositorio) {
        this.repositorio = repositorio;
    }

    @Transactional
    public ConductorRespuesta crear(CrearConductorRequest datos) {
        return ConductorRespuesta.desde(repositorio.save(new Conductor(datos.nombre(), datos.placa())));
    }

    // Sin @Transactional ni @EntityGraph: al cerrar findAll la sesión se cierra (open-in-view: false)
    // y getPedidos() falla con LazyInitializationException al mapear a ConductorRespuesta
    public List<ConductorRespuesta> listar() {
        return repositorio.findAll(Sort.by("id")).stream()
                .map(ConductorRespuesta::desde)
                .toList();
    }
}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-08T23:35:20.745-05:00 ERROR 5506 --- [reparto-api] [nio-8080-exec-1] o.a.c.c.C.[.[.[/].[dispatcherServlet]    : Servlet.service() for servlet [dispatcherServlet] in context with path [] threw exception [Request processing failed: org.hibernate.LazyInitializationException: Cannot lazily initialize collection of role 'co.reparto.api.conductor.Conductor.pedidos' with key '1' (no session)] with root cause
org.hibernate.LazyInitializationException: Cannot lazily initialize collection of role 'co.reparto.api.conductor.Conductor.pedidos' with key '1' (no session)

$ curl -s -i localhost:8080/conductores
HTTP/1.1 500 
Content-Type: application/json
Transfer-Encoding: chunked
Date: Wed, 09 Dec 2026 04:35:20 GMT
Connection: close

{"timestamp":"2026-12-09T04:35:20.762Z","status":500,"error":"Internal Server Error","path":"/conductores"}
```

`findAll` terminó y cerró su sesión. Después, `getPedidos()` quiso cargar la lista del conductor 1 y ya no había sesión: «Cannot lazily initialize collection … (no session)». El cliente recibe un `500`.

**Ejemplo 2 · El arreglo**

`listar` usa `findAllByOrderByIdAsc` (con `@EntityGraph`, los pedidos llegan en la misma consulta) y vuelve a tener `@Transactional(readOnly = true)`.

`src/main/java/co/reparto/api/conductor/ConductorService.java` <!-- c4-final -->

```java
package co.reparto.api.conductor;

import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ConductorService {

    private final ConductorRepository repositorio;

    public ConductorService(ConductorRepository repositorio) {
        this.repositorio = repositorio;
    }

    @Transactional
    public ConductorRespuesta crear(CrearConductorRequest datos) {
        return ConductorRespuesta.desde(repositorio.save(new Conductor(datos.nombre(), datos.placa())));
    }

    // Combina @Transactional(readOnly = true) con @EntityGraph: evita LazyInitializationException y N+1
    @Transactional(readOnly = true)
    public List<ConductorRespuesta> listar() {
        // Trae conductores y pedidos en una sola consulta antes de mapear el DTO
        return repositorio.findAllByOrderByIdAsc().stream()
                .map(ConductorRespuesta::desde)
                .toList();
    }
}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
Hibernate: select c1_0.id,c1_0.nombre,p1_0.conductor_id,p1_0.id,p1_0.cliente,p1_0.creado_en,p1_0.direccion,p1_0.estado,p1_0.valor,c1_0.placa from conductores c1_0 left join pedidos p1_0 on c1_0.id=p1_0.conductor_id order by c1_0.id
Hibernate: select p1_0.id,p1_0.cliente,p1_0.conductor_id,p1_0.creado_en,p1_0.direccion,p1_0.estado,p1_0.valor from pedidos p1_0 where p1_0.id=?
Hibernate: select c1_0.id,c1_0.nombre,c1_0.placa from conductores c1_0 where c1_0.id=?

$ curl -s localhost:8080/conductores
[{"id":1,"nombre":"Carlos Rojas","placa":"ABC123","pedidos":[1,2]},{"id":2,"nombre":"Diana Mora","placa":"XYZ789","pedidos":[3]},{"id":3,"nombre":"Jorge Peña","placa":"KLM456","pedidos":[4]}]

$ curl -s localhost:8080/pedidos/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","creadoEn":"2026-12-08T23:23:55","conductor":"Carlos Rojas"}
```

Responde bien con una consulta para los conductores. Regla práctica: recorre las relaciones dentro del servicio, en una transacción, y trae juntas las que vas a usar. Este es el proyecto con el que empieza el capítulo 5.

#### Comprueba que funciona

1. Quita `@Transactional` de `listar` y vuelve a `findAll`, reinicia y ejecuta `curl -s -i localhost:8080/conductores`. Debes ver: `HTTP/1.1 500` y en el log `LazyInitializationException: Cannot lazily initialize collection of role 'co.reparto.api.conductor.Conductor.pedidos' with key '1' (no session)`.

2. Ejecuta `curl -s localhost:8080/pedidos/1`. Debes ver: `"conductor":"Carlos Rojas"`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El error más común: LazyInitializationException», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** el error no sale en el paso 1 → `open-in-view` no está en `false` en `application.yml`, y la sesión sigue abierta; revísalo (tema 2). Sigue el `500` después del arreglo → el `import` de `@Transactional` es de `jakarta.transaction` y no de `org.springframework.transaction.annotation`; cámbialo.

### Tema 9: Spring Data MongoDB · Integración · 40 min

#### Explicación

**MongoDB** guarda **documentos** parecidos a JSON en colecciones, y cada documento puede tener campos distintos. Sirve cuando la forma de los datos varía (atributos de productos, eventos). Para datos muy relacionados y transacciones complejas sigue siendo mejor SQL.

Spring Data funciona igual que con JPA: declaras un repositorio y el nombre del método se convierte en la consulta.

#### Ejemplos

```animacion
sbx-mongo
```

**Preparación** (proyecto aparte; usa el Gradle Wrapper de tu `reparto-api`)

```bash
mkdir -p ~/spring-extra/mongo/src/main/java/demo && cd ~/spring-extra/mongo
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
    implementation("org.springframework.boot:spring-boot-starter-data-mongodb")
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

`src/main/java/demo/Productos.java`

```java
package demo;

import java.util.List;
import java.util.Map;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface Productos extends MongoRepository<Productos.Producto, String> {
    // Cada documento puede traer atributos distintos
    record Producto(@Id String id, String nombre, int precio, Map<String, String> atributos) {}

    List<Producto> findByPrecioLessThanOrderByPrecio(int tope);
}
```

`src/main/resources/application.properties`

```properties
spring.mongodb.uri=mongodb://localhost:27017/tienda
```

`src/test/java/demo/ProductosTest.java`

```java
package demo;

import static org.assertj.core.api.Assertions.assertThat;

import demo.Productos.Producto;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
class ProductosTest {
    @Autowired Productos productos;

    @Test
    void guardaYConsulta() {
        productos.deleteAll();
        productos.save(new Producto(null, "Caja", 1200, Map.of("talla", "M")));
        productos.save(new Producto(null, "Cinta", 800, Map.of("color", "gris")));
        productos.save(new Producto(null, "Estante", 90000, Map.of()));

        assertThat(productos.findByPrecioLessThanOrderByPrecio(5000))
            .extracting(Producto::nombre).containsExactly("Cinta", "Caja");
    }
}
```

```bash
docker run -d --rm --name ex-mongo -p 27017:27017 mongo:8
sleep 5
./gradlew test
docker stop ex-mongo
```

```salida
ProductosTest > guardaYConsulta() PASSED

BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. La consulta devuelve Cinta y Caja, ordenadas por precio.
2. **Rompe y comprueba · 3 min:** en la prueba cambia `(5000)` por `(100000)`: entra el estante y la prueba falla.

**Si no ves eso:** en Spring Boot 4 la propiedad es `spring.mongodb.uri` (antes `spring.data.mongodb.uri`).

### Tema 10: Búsqueda con Elasticsearch · Experto · 50 min

#### Explicación

Un `LIKE '%caja%'` no entiende el idioma y se vuelve lento con muchos textos. **Elasticsearch** es un motor de búsqueda: antes de guardar, un **analizador** parte el texto en palabras, quita las vacías y las reduce a su raíz, así «reforzadas» y «reforzado» coinciden.

Normalmente no reemplaza a tu base de datos: es una copia preparada para buscar, que hay que mantener al día.

#### Ejemplos

```animacion
sbx-elastic
```

**Preparación** (otro proyecto nuevo, separado del de MongoDB)

```bash
mkdir -p ~/spring-extra/elastic/src/main/java/demo && cd ~/spring-extra/elastic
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
    implementation("org.springframework.boot:spring-boot-starter-data-elasticsearch")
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

`src/main/java/demo/Articulos.java`

```java
package demo;

import java.util.List;
import org.springframework.data.annotation.Id;
import org.springframework.data.elasticsearch.annotations.Document;
import org.springframework.data.elasticsearch.annotations.Field;
import org.springframework.data.elasticsearch.annotations.FieldType;
import org.springframework.data.elasticsearch.repository.ElasticsearchRepository;

public interface Articulos extends ElasticsearchRepository<Articulos.Articulo, String> {
    @Document(indexName = "articulos")
    record Articulo(@Id String id, @Field(type = FieldType.Text, analyzer = "spanish") String texto) {}

    List<Articulo> findByTexto(String palabra);
}
```

`src/main/resources/application.properties`

```properties
spring.elasticsearch.uris=http://localhost:9200
```

`src/test/java/demo/BusquedaTest.java`

```java
package demo;

import static org.assertj.core.api.Assertions.assertThat;

import demo.Articulos.Articulo;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.elasticsearch.core.ElasticsearchOperations;

@SpringBootTest
class BusquedaTest {
    @Autowired Articulos articulos;
    @Autowired ElasticsearchOperations operaciones;

    @Test
    void encuentraOtraFormaDeLaPalabra() {
        var indice = operaciones.indexOps(Articulo.class);
        indice.delete();
        indice.createWithMapping();           // índice limpio en cada prueba
        articulos.saveAll(List.of(
            new Articulo("1", "Cajas de cartón reforzadas"),
            new Articulo("2", "Cinta para sellar")));
        indice.refresh();   // hace visible lo recién guardado

        assertThat(articulos.findByTexto("reforzado")).extracting(Articulo::id).containsExactly("1");
    }
}
```

```bash
docker run -d --rm --name ex-es -p 9200:9200 -e discovery.type=single-node \
  -e xpack.security.enabled=false -e ES_JAVA_OPTS="-Xms512m -Xmx512m" \
  -e cluster.routing.allocation.disk.threshold_enabled=false \
  docker.elastic.co/elasticsearch/elasticsearch:9.3.0
until curl -s localhost:9200 >/dev/null; do sleep 3; done
./gradlew test
docker stop ex-es
```

```salida
BusquedaTest > encuentraOtraFormaDeLaPalabra() PASSED

BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Buscas «reforzado» y aparece el artículo que dice «reforzadas».
2. **Rompe y comprueba · 3 min:** cambia `analyzer = "spanish"` por `"standard"`: ya no reduce a la raíz y no encuentra nada.

**Si no ves eso:** la seguridad está apagada solo para practicar; en un servidor real nunca se expone así.

## Autoevaluación del capítulo

```practica
id: sb4-jparepository
pregunta: Al extender JpaRepository, ¿de dónde salen métodos como findByEmail(...) sin que los implementes?
opciones:
- De copiar y pegar
- [x] Spring Data los deriva del NOMBRE del método en tiempo de ejecución
- De la base de datos
- De un archivo XML
pista: El nombre del método describe la consulta.
paso: Spring Data analiza el nombre findByEmail.
paso: Genera la consulta "where email = ?" automáticamente.
```

```practica
id: sb4-entity
pregunta: ¿Qué anotación marca una clase como entidad persistente de JPA?
texto: @Entity
texto: Entity
pista: Representa una tabla.
paso: JPA mapea clases a tablas.
paso: @Entity marca la clase; @Id marca su clave primaria.
```
