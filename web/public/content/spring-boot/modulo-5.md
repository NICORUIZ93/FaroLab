# Módulo 5: Pruebas en Spring Boot

**Objetivo:** probar `reparto-api` en todas sus capas: reglas con JUnit 6 y AssertJ, la aplicación completa con `@SpringBootTest` y una base real de Testcontainers, los controladores con `@WebMvcTest`, `MockMvcTester` y `@MockitoBean`, y los repositorios con `@DataJpaTest`.

**Punto de partida:** si vienes del capítulo 4, sigue con tu proyecto. Si empiezas aquí, descarga [`reparto-api-cap4.zip`](/starters/reparto-api-cap4.zip) (el proyecto tal como queda al final del capítulo 4, compilado y comprobado), descomprímelo con `unzip reparto-api-cap4.zip -d ~` y entra con `cd ~/reparto-api`. Necesitas JDK 25 (capítulo 0, tema 1) y Docker abierto (capítulo 3).

**Para practicar:** sigue en `~/reparto-api` (capítulo 4), con Docker abierto: Testcontainers lo usa para crear una base de datos nueva en cada ejecución de las pruebas. Las pruebas van en `src/test/java`, en el mismo paquete que la clase que prueban.

**Vienes de:** [Módulo 4: Spring Data JPA](/curso/spring-boot/4).

**Sigues con:** [Módulo 6: Spring Security I](/curso/spring-boot/6).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 5 min

#### Explicación

Desde el capítulo 3, `./gradlew test` fallaba: la prueba `contextLoads` no encontraba base de datos. Ahora cada capa tiene su prueba: el dominio sin Spring, los controladores con un servicio de mentira, los repositorios y la aplicación completa contra un PostgreSQL de verdad que Testcontainers crea y borra solo. Lo nuevo está resaltado.

```mermaid
flowchart LR
    t1["PedidoTest<br/>JUnit + AssertJ"] --> dom["Pedido"]
    t2["PedidoControllerTest<br/>@WebMvcTest"] --> ctrl["PedidoController"]
    t2 -. "@MockitoBean" .-> serv["PedidoService"]
    t3["PedidoRepositoryTest<br/>@DataJpaTest"] --> repo["PedidoRepository"]
    t4["PedidoServiceTest<br/>@SpringBootTest"] --> serv
    repo --> tc[("PostgreSQL de<br/>Testcontainers")]
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class t1,t2,t3,t4,tc nuevo
```

#### Ejemplos

```animacion
sb05-donde-estamos
```

**Ejemplo 1 · A dónde vas a llegar**

Al final del capítulo, todas las pruebas pasan con un solo comando:

```salida
$ ./gradlew test
ConductorControllerTest > listaLosConductores() PASSED
RepartoApiApplicationTests > contextLoads() PASSED
PedidoControllerTest > unPedidoQueNoExisteResponde404() PASSED
PedidoControllerTest > devuelveUnPedidoComoJson() PASSED
PedidoControllerTest > rechazaUnPedidoSinCliente() PASSED
PedidoControllerTest > unPedidoValidoLlegaAlServicio() PASSED
PedidoRepositoryTest > buscaPorEstadoYSumaElValor() PASSED
PedidoServiceTest > creaUnPedidoYLoEncuentraEnLaBase() PASSED
PedidoServiceTest > asignaUnConductor() PASSED
PedidoServiceTest > unPedidoQueNoExisteLanzaExcepcion() PASSED
PedidoTest > asignarPoneElConductorYCambiaElEstado() PASSED
PedidoTest > unPedidoNuevoQuedaCreadoYSinConductor() PASSED
BUILD SUCCESSFUL in 18s
```

Doce pruebas de cuatro tipos. Las que necesitan base de datos usan un PostgreSQL que Testcontainers arranca en Docker y borra al terminar.

#### Comprueba que funciona

1. Con Docker abierto, arranca el proyecto del capítulo 4 con `./gradlew bootRun --args='--spring.profiles.active=dev'` y ejecuta `curl -s localhost:8080/conductores`. Debes ver: `[{"id":1,"nombre":"Carlos Rojas","placa":"ABC123","pedidos":[1,2]},…]`.
2. Detén la aplicación y ejecuta `./gradlew test`. Debes ver: `RepartoApiApplicationTests > contextLoads() FAILED` con `Failed to determine a suitable driver class`. Es el punto de partida: este capítulo lo arregla.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `/conductores` responde `500` → quedó la versión rota del capítulo 4, tema 8; usa el `ConductorService` del arreglo. `./gradlew test` no muestra los nombres de las pruebas → falta el bloque `testLogging` del capítulo 1, tema 8.

### Tema 2: JUnit 6 y AssertJ · Fundamentos · 20 min

#### Explicación

**Qué es:** la lista de chequeo del mecánico: cada punto se revisa y se marca bien o mal. **JUnit** es la librería que ejecuta las pruebas: cada método con **`@Test`** es una prueba. **AssertJ** escribe las revisiones como frases: `assertThat(estado).isEqualTo(ASIGNADO)`. Las dos vienen en `spring-boot-starter-webmvc-test`.

**Para qué sirve:** la regla «asignar un conductor cambia el estado a ASIGNADO» está en `Pedido`. Una prueba sin Spring la revisa en milisegundos cada vez que cambias algo, y si alguien la daña, falla con un mensaje claro.

**Cómo se hace:** escribes `PedidoTest` con dos pruebas, la ejecutas con `./gradlew test --tests`, y la haces fallar a propósito para leer el mensaje.

#### Ejemplos

```animacion
sb05-junit
```

**Ejemplo 1 · Probar la regla de asignar**

Cada prueba sigue tres pasos: preparar (crear el pedido), actuar (asignar) y revisar (`assertThat`). El nombre del método dice qué se espera. `--tests '*PedidoTest'` ejecuta solo esa clase.

`src/test/java/co/reparto/api/pedido/PedidoTest.java`

```java
package co.reparto.api.pedido;

import static org.assertj.core.api.Assertions.assertThat;

import co.reparto.api.conductor.Conductor;
import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;

class PedidoTest {

    private final LocalDateTime ahora = LocalDateTime.of(2026, 12, 8, 12, 30);

    @Test
    void unPedidoNuevoQuedaCreadoYSinConductor() {
        Pedido pedido = new Pedido("Ana Gómez", "Calle 80 # 15-20", 18000, ahora);

        assertThat(pedido.getEstado()).isEqualTo(EstadoPedido.CREADO);
        assertThat(pedido.getConductor()).isNull();
    }

    @Test
    void asignarPoneElConductorYCambiaElEstado() {
        Pedido pedido = new Pedido("Ana Gómez", "Calle 80 # 15-20", 18000, ahora);
        Conductor carlos = new Conductor("Carlos Rojas", "ABC123");

        pedido.asignar(carlos);

        assertThat(pedido.getEstado()).isEqualTo(EstadoPedido.ASIGNADO);
        assertThat(pedido.getConductor().getNombre()).isEqualTo("Carlos Rojas");
    }
}
```

```salida
$ ./gradlew test --tests '*PedidoTest'
PedidoTest > asignarPoneElConductorYCambiaElEstado() PASSED

PedidoTest > unPedidoNuevoQuedaCreadoYSinConductor() PASSED

BUILD SUCCESSFUL in 4s

$ ./gradlew -q dependencies --configuration testRuntimeClasspath | grep -E "junit-jupiter-api|assertj-core" | sort -u | head -3
|    |         +--- org.assertj:assertj-core:3.27.7
|    |         |         \--- org.junit.jupiter:junit-jupiter-api:6.1.3 (*)
|    |         |    +--- org.junit.jupiter:junit-jupiter-api:6.1.3 (*)
```

Las dos pruebas pasan sin arrancar Spring ni la base: `Pedido` y `Conductor` son clases normales de Java. El árbol de dependencias confirma JUnit 6.1.3 y AssertJ 3.27.7.

**Ejemplo 2 · Leer una prueba que falla**

Para ver cómo se ve un fallo, en `asignarPoneElConductorYCambiaElEstado` se espera `ENTREGADO` en vez de `ASIGNADO` (línea 28).

```salida
$ ./gradlew test --tests '*PedidoTest'
> Task :test FAILED
PedidoTest > asignarPoneElConductorYCambiaElEstado() FAILED
    org.opentest4j.AssertionFailedError: 
    expected: ENTREGADO
     but was: ASIGNADO
        at app//co.reparto.api.pedido.PedidoTest.asignarPoneElConductorYCambiaElEstado(PedidoTest.java:28)
PedidoTest > unPedidoNuevoQuedaCreadoYSinConductor() PASSED
2 tests completed, 1 failed
BUILD FAILED in 3s
```

AssertJ dice qué esperaba (`ENTREGADO`), qué encontró (`ASIGNADO`) y en qué línea. La otra prueba siguió pasando: cada prueba es independiente. Devuelve el `ASIGNADO` antes de seguir.

#### Comprueba que funciona

1. Guarda `PedidoTest.java` en `src/test/java/co/reparto/api/pedido` y ejecuta `./gradlew test --tests '*PedidoTest'`. Debes ver: `PedidoTest > asignarPoneElConductorYCambiaElEstado() PASSED`, `PedidoTest > unPedidoNuevoQuedaCreadoYSinConductor() PASSED` y `BUILD SUCCESSFUL`.
2. Cambia `ASIGNADO` por `ENTREGADO` en la línea 28 y ejecuta otra vez. Debes ver: `expected: ENTREGADO`, `but was: ASIGNADO` y `2 tests completed, 1 failed`.
3. Devuelve `ASIGNADO` y ejecuta otra vez. Debes ver: las dos pruebas en `PASSED`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «JUnit 6 y AssertJ», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** dice que no encontró pruebas para `*PedidoTest` → guardaste el archivo en `src/main/java` y no en `src/test/java`, o el nombre de la clase no coincide con el del archivo. No compila `assertThat` → falta el `import static org.assertj.core.api.Assertions.assertThat`.

### Tema 3: Testcontainers con @ServiceConnection · Aplicación · 25 min

#### Explicación

**Qué es:** un simulacro de incendio en un edificio de verdad, no en una maqueta. **Testcontainers** es una librería que arranca contenedores de Docker desde las pruebas (aquí, PostgreSQL 17) y los borra al terminar. **`@ServiceConnection`** le dice a Spring Boot que tome de ese contenedor la URL, el usuario y la clave de la base.

**Para qué sirve:** las pruebas de `reparto-api` necesitan una base con las mismas tablas, los mismos tipos y las mismas reglas (`check (valor > 0)`) que producción. Docker Compose no se arranca en las pruebas, y una base en memoria no se comporta igual que PostgreSQL.

**Cómo se hace:** ves el error actual, agregas las dependencias, escribes `TestcontainersConfiguration` y la importas en la prueba con `@Import`.

#### Ejemplos

```animacion
sb05-testcontainers
```

**Ejemplo 1 · La prueba de arranque falla**

No cambia ningún archivo. `./gradlew test` ejecuta todas las pruebas:

```salida
$ ./gradlew test
PedidoTest > asignarPoneElConductorYCambiaElEstado() PASSED
PedidoTest > unPedidoNuevoQuedaCreadoYSinConductor() PASSED
RepartoApiApplicationTests > contextLoads() FAILED
                            org.springframework.boot.jdbc.autoconfigure.DataSourceProperties$DataSourceBeanCreationException: Failed to determine a suitable driver class
3 tests completed, 1 failed
> Task :test FAILED
BUILD FAILED in 5s
```

`contextLoads` (la prueba que trajo start.spring.io) arranca la aplicación completa y no encuentra base de datos: «Failed to determine a suitable driver class». En las pruebas, `spring-boot-docker-compose` no levanta el `compose.yaml`.

**Ejemplo 2 · Un PostgreSQL para las pruebas**

En `build.gradle.kts` se agregan las dependencias de prueba de JPA y de Testcontainers. `TestcontainersConfiguration` es la misma clase que genera start.spring.io con la opción Testcontainers, con la imagen `postgres:17-alpine`. La prueba lleva `@Import`.

`build.gradle.kts`

<details>
<summary>Red de seguridad: ver código completo (48 líneas)</summary>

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
		// Fija el JDK del proyecto para evitar diferencias entre entornos
		languageVersion = JavaLanguageVersion.of(25)
	}
}

repositories {
	mavenCentral()
}

dependencies {
	implementation("org.springframework.boot:spring-boot-starter-data-jpa")
	implementation("org.springframework.boot:spring-boot-starter-flyway")
	implementation("org.springframework.boot:spring-boot-starter-jdbc")
	implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	implementation("org.flywaydb:flyway-database-postgresql")
	// Solo aplica en bootRun local; durante ./gradlew test lo sustituye Testcontainers
	developmentOnly("org.springframework.boot:spring-boot-docker-compose")
	runtimeOnly("org.postgresql:postgresql")
	// Starters por slice para probar JPA y MVC de forma aislada
	testImplementation("org.springframework.boot:spring-boot-starter-data-jpa-test")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	// Levanta PostgreSQL real en Docker en lugar de usar una base en memoria distinta a producción
	testImplementation("org.springframework.boot:spring-boot-testcontainers")
	testImplementation("org.testcontainers:testcontainers-junit-jupiter")
	testImplementation("org.testcontainers:testcontainers-postgresql")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.withType<Test> {
	useJUnitPlatform()
	testLogging {
		events("passed", "failed")
		// Muestra la traza completa en consola para diagnosticar fallos rápido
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
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;

// Evita proxies CGLIB porque este bean no se inyecta en otros métodos de configuración
@TestConfiguration(proxyBeanMethods = false)
public class TestcontainersConfiguration {

    @Bean
    // Conecta automáticamente el DataSource de Spring Boot con la URL y credenciales del contenedor
    @ServiceConnection
    PostgreSQLContainer postgresContainer() {
        // Misma versión mayor de PostgreSQL que en desarrollo/producción para validar SQL real
        return new PostgreSQLContainer(DockerImageName.parse("postgres:17-alpine"));
    }
}
```

**Nombres que aparecen aquí por primera vez:**

- `@TestConfiguration`: piezas que solo existen en las pruebas.

`src/test/java/co/reparto/api/RepartoApiApplicationTests.java`

```java
package co.reparto.api;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

// Provee el PostgreSQL efímero antes de que Flyway e Hibernate validen el esquema
@Import(TestcontainersConfiguration.class)
// Levanta el contexto completo para detectar errores de cableado o migraciones al iniciar
@SpringBootTest
class RepartoApiApplicationTests {

	@Test
	void contextLoads() {
		// Prueba de humo: basta con que Spring Boot arranque sin lanzar excepciones
	}

}
```

```salida
$ ./gradlew test
RepartoApiApplicationTests > contextLoads() PASSED
PedidoTest > asignarPoneElConductorYCambiaElEstado() PASSED
PedidoTest > unPedidoNuevoQuedaCreadoYSinConductor() PASSED
BUILD SUCCESSFUL in 25s
```

`contextLoads` pasa: Testcontainers creó un PostgreSQL vacío, Flyway le aplicó las migraciones V1 a V3 y Hibernate validó las entidades contra esas tablas. La primera vez tarda más porque Docker prepara la imagen.

#### Comprueba que funciona

1. Agrega las dependencias de prueba, guarda `TestcontainersConfiguration.java` y pon `@Import(TestcontainersConfiguration.class)` en `RepartoApiApplicationTests`. Ejecuta `./gradlew test`. Debes ver: `RepartoApiApplicationTests > contextLoads() PASSED` y `BUILD SUCCESSFUL`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Testcontainers con @ServiceConnection», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** sigue fallando con un error de que no encuentra Docker → Docker Desktop está cerrado; ábrelo y repite. Sigue el `driver class` → falta el `@Import` en la prueba o `@ServiceConnection` en el método que crea el contenedor. La primera vez tarda: Docker está descargando la imagen.

### Tema 4: @SpringBootTest · Aplicación · 20 min

#### Explicación

**Qué es:** el ensayo general con la obra completa, escenario y luces incluidos. **`@SpringBootTest`** arranca toda la aplicación (todos los beans, la configuración y la base) dentro de la prueba. Con **`@Autowired`** en un campo, la prueba pide al contenedor los beans que va a usar.

**Para qué sirve:** en `reparto-api`, crear un pedido pasa por el servicio, el repositorio, Hibernate, Flyway y PostgreSQL. Solo una prueba con todo junto demuestra que las piezas encajan: que el estado se guarda como texto, que la relación con el conductor funciona y que la excepción sale cuando debe.

**Cómo se hace:** escribes `PedidoServiceTest` con `@SpringBootTest` e `@Import(TestcontainersConfiguration.class)`, pides `PedidoService` y `ConductorService` y pruebas tres casos.

#### Ejemplos

```animacion
sb05-springboottest
```

**Ejemplo 1 · El servicio contra la base real**

`assertThatThrownBy` revisa que una acción lance una excepción del tipo y con el mensaje esperados.

`src/test/java/co/reparto/api/pedido/PedidoServiceTest.java`

<details>
<summary>Red de seguridad: ver código completo (52 líneas)</summary>

```java
package co.reparto.api.pedido;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import co.reparto.api.TestcontainersConfiguration;
import co.reparto.api.conductor.ConductorRespuesta;
import co.reparto.api.conductor.ConductorService;
import co.reparto.api.conductor.CrearConductorRequest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
class PedidoServiceTest {

    @Autowired
    private PedidoService pedidos;

    @Autowired
    private ConductorService conductores;

    @Test
    void creaUnPedidoYLoEncuentraEnLaBase() {
        PedidoRespuesta creado = pedidos.crear(new CrearPedidoRequest("Ana Gómez", "Calle 80 # 15-20", 18000));

        PedidoRespuesta leido = pedidos.buscar(creado.id());

        assertThat(leido.cliente()).isEqualTo("Ana Gómez");
        assertThat(leido.estado()).isEqualTo(EstadoPedido.CREADO);
    }

    @Test
    void asignaUnConductor() {
        PedidoRespuesta creado = pedidos.crear(new CrearPedidoRequest("Luis Peña", "Carrera 7 # 72-10", 25000));
        ConductorRespuesta carlos = conductores.crear(new CrearConductorRequest("Carlos Rojas", "ABC123"));

        PedidoRespuesta asignado = pedidos.asignar(creado.id(), carlos.id());

        assertThat(asignado.estado()).isEqualTo(EstadoPedido.ASIGNADO);
        assertThat(asignado.conductor()).isEqualTo("Carlos Rojas");
    }

    @Test
    void unPedidoQueNoExisteLanzaExcepcion() {
        assertThatThrownBy(() -> pedidos.buscar(999))
                .isInstanceOf(PedidoNoEncontradoException.class)
                .hasMessage("No existe el pedido 999");
    }
}
```

</details>

```salida
$ ./gradlew test --tests '*PedidoServiceTest'
PedidoServiceTest > creaUnPedidoYLoEncuentraEnLaBase() PASSED
PedidoServiceTest > asignaUnConductor() PASSED
PedidoServiceTest > unPedidoQueNoExisteLanzaExcepcion() PASSED
BUILD SUCCESSFUL in 14s
```

Las tres pruebas usaron el mismo contexto de Spring y el mismo contenedor: Spring guarda en caché el contexto entre pruebas con la misma configuración. Como la base se comparte, cada prueba busca sus propios datos por `id` y no supone que la tabla está vacía.

#### Comprueba que funciona

1. Guarda `PedidoServiceTest.java` y ejecuta `./gradlew test --tests '*PedidoServiceTest'`. Debes ver: `creaUnPedidoYLoEncuentraEnLaBase() PASSED`, `asignaUnConductor() PASSED` y `unPedidoQueNoExisteLanzaExcepcion() PASSED`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «@SpringBootTest», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** falla con `Failed to determine a suitable driver class` → a esta clase le falta `@Import(TestcontainersConfiguration.class)`. Una prueba falla porque espera el pedido número 1 → la base se comparte entre pruebas; busca el pedido por el `id` que devolvió `crear`, como en el ejemplo.

### Tema 5: @WebMvcTest con MockMvcTester · Aplicación · 25 min

#### Explicación

**Qué es:** probar el mostrador sin abrir la cocina. **`@WebMvcTest(PedidoController.class)`** arranca solo la capa web: ese controlador, la conversión a JSON, la validación y `ManejadorDeErrores`; ni servicios ni base de datos. **`MockMvcTester`** hace peticiones de mentira al controlador, sin servidor, y revisa la respuesta con AssertJ.

**Para qué sirve:** las reglas web de `reparto-api` (que `/pedidos/1` responda JSON, que un pedido sin cliente dé `400` con el mensaje en español) se prueban en segundos, sin Docker. Como el servicio no existe en esta prueba, se reemplaza por un **mock**: un objeto de mentira que responde lo que tú le digas.

**Cómo se hace:** escribes `PedidoControllerTest`, declaras el servicio con **`@MockitoBean`**, le dices qué devolver con `given(...)` y revisas estado y JSON.

#### Ejemplos

```animacion
sb05-webmvctest
```

**Ejemplo 1 · Un GET y un POST inválido**

`extractingPath("$.cliente")` lee un campo del JSON con **JsonPath** (`$` es la raíz). La segunda prueba no necesita el mock: la validación rechaza el pedido antes de llegar al servicio.

`src/test/java/co/reparto/api/pedido/PedidoControllerTest.java`

<details>
<summary>Red de seguridad: ver código completo (45 líneas)</summary>

```java
package co.reparto.api.pedido;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;

import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@WebMvcTest(PedidoController.class)
class PedidoControllerTest {

    @Autowired
    private MockMvcTester mvc;

    @MockitoBean
    private PedidoService servicio;

    @Test
    void devuelveUnPedidoComoJson() {
        given(servicio.buscar(1)).willReturn(new PedidoRespuesta(1L, "Ana Gómez", "Calle 80 # 15-20", 18000,
                EstadoPedido.CREADO, LocalDateTime.of(2026, 12, 8, 12, 30), null));

        assertThat(mvc.get().uri("/pedidos/1"))
                .hasStatusOk()
                .bodyJson()
                .extractingPath("$.cliente").isEqualTo("Ana Gómez");
    }

    @Test
    void rechazaUnPedidoSinCliente() {
        assertThat(mvc.post().uri("/pedidos")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"cliente": "", "direccion": "Calle 13 # 7-40", "valor": 15000}
                        """))
                .hasStatus(400)
                .bodyJson()
                .extractingPath("$.errores.cliente").isEqualTo("el cliente es obligatorio");
    }
}
```

</details>

```salida
$ ./gradlew test --tests '*PedidoControllerTest'
PedidoControllerTest > devuelveUnPedidoComoJson() PASSED
PedidoControllerTest > rechazaUnPedidoSinCliente() PASSED
BUILD SUCCESSFUL in 7s
```

Las dos pruebas pasan sin base de datos ni Docker. El `400` y el mensaje «el cliente es obligatorio» salen de `@Valid` y de `ManejadorDeErrores` del capítulo 2, que `@WebMvcTest` sí carga.

#### Comprueba que funciona

1. Guarda `PedidoControllerTest.java` y, con Docker cerrado si quieres comprobarlo, ejecuta `./gradlew test --tests '*PedidoControllerTest'`. Debes ver: `devuelveUnPedidoComoJson() PASSED` y `rechazaUnPedidoSinCliente() PASSED`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «@WebMvcTest con MockMvcTester», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** falla con `NoSuchBeanDefinitionException` por `PedidoService` → falta el campo con `@MockitoBean`. `devuelveUnPedidoComoJson` falla con un `404` → olvidaste el `given(...)` que le dice al mock qué pedido devolver.

### Tema 6: @MockitoBean · Aplicación · 20 min

#### Explicación

**Qué es:** el actor de reemplazo que dice exactamente las líneas que le das. **`@MockitoBean`** pone en el contenedor de la prueba un mock de **Mockito** en lugar del bean real. Con `given(...).willReturn(...)` o `willThrow(...)` decides qué responde, y con `then(...).should()` revisas cómo lo llamaron.

**Para qué sirve:** con un mock pruebas casos difíciles de armar en `reparto-api`, como que el servicio lance `PedidoNoEncontradoException`, y compruebas que el controlador le pasó al servicio los datos correctos.

**Cómo se hace:** agregas dos pruebas a `PedidoControllerTest`: una con `willThrow` que espera el `404`, y otra que revisa el `201`, la cabecera `Location` y la llamada al servicio.

#### Ejemplos

```animacion
sb05-mockito-bean
```

**Ejemplo 1 · willThrow y then().should()**

`any()` acepta cualquier argumento. `shouldHaveNoMoreInteractions()` falla si el controlador llamó al servicio algo más que `crear`.

`src/test/java/co/reparto/api/pedido/PedidoControllerTest.java` <!-- c5-mockito -->

<details>
<summary>Red de seguridad: ver código completo (74 líneas)</summary>

```java
package co.reparto.api.pedido;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;

import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@WebMvcTest(PedidoController.class)
class PedidoControllerTest {

    @Autowired
    private MockMvcTester mvc;

    @MockitoBean
    private PedidoService servicio;

    @Test
    void devuelveUnPedidoComoJson() {
        given(servicio.buscar(1)).willReturn(new PedidoRespuesta(1L, "Ana Gómez", "Calle 80 # 15-20", 18000,
                EstadoPedido.CREADO, LocalDateTime.of(2026, 12, 8, 12, 30), null));

        assertThat(mvc.get().uri("/pedidos/1"))
                .hasStatusOk()
                .bodyJson()
                .extractingPath("$.cliente").isEqualTo("Ana Gómez");
    }

    @Test
    void rechazaUnPedidoSinCliente() {
        assertThat(mvc.post().uri("/pedidos")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"cliente": "", "direccion": "Calle 13 # 7-40", "valor": 15000}
                        """))
                .hasStatus(400)
                .bodyJson()
                .extractingPath("$.errores.cliente").isEqualTo("el cliente es obligatorio");
    }

    @Test
    void unPedidoQueNoExisteResponde404() {
        given(servicio.buscar(9)).willThrow(new PedidoNoEncontradoException(9));

        assertThat(mvc.get().uri("/pedidos/9"))
                .hasStatus(404)
                .bodyJson()
                .extractingPath("$.detail").isEqualTo("No existe el pedido 9");
    }

    @Test
    void unPedidoValidoLlegaAlServicio() {
        given(servicio.crear(any())).willReturn(new PedidoRespuesta(5L, "Marta Ruiz", "Calle 26 # 68-35", 32000,
                EstadoPedido.CREADO, LocalDateTime.of(2026, 12, 8, 12, 30), null));

        assertThat(mvc.post().uri("/pedidos")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"cliente": "Marta Ruiz", "direccion": "Calle 26 # 68-35", "valor": 32000}
                        """))
                .hasStatus(201)
                .headers().hasValue("Location", "/pedidos/5");

        then(servicio).should().crear(new CrearPedidoRequest("Marta Ruiz", "Calle 26 # 68-35", 32000));
        then(servicio).shouldHaveNoMoreInteractions();
    }
}
```

</details>

```salida
$ ./gradlew test --tests '*PedidoControllerTest'
PedidoControllerTest > unPedidoQueNoExisteResponde404() PASSED
PedidoControllerTest > devuelveUnPedidoComoJson() PASSED
PedidoControllerTest > rechazaUnPedidoSinCliente() PASSED
PedidoControllerTest > unPedidoValidoLlegaAlServicio() PASSED
BUILD SUCCESSFUL in 6s
```

La prueba del `404` demuestra que `ManejadorDeErrores` convierte la excepción en `ProblemDetail`. La del `201` demuestra que el JSON llegó al servicio como el `CrearPedidoRequest` correcto: los records se comparan por sus valores.

#### Comprueba que funciona

1. Agrega las dos pruebas del Ejemplo 1 a `PedidoControllerTest` y ejecuta `./gradlew test --tests '*PedidoControllerTest'`. Debes ver: `unPedidoQueNoExisteResponde404() PASSED` y `unPedidoValidoLlegaAlServicio() PASSED`.
2. **Rompe y comprueba · 2 min:** en `unPedidoValidoLlegaAlServicio()` cambia el monto esperado `32000` dentro de `should().crear(...)` por `31000` y lanza `./gradlew test --tests '*PedidoControllerTest'`; Mockito fallará la prueba con `ArgumentsAreDifferent` mostrando el `CrearPedidoRequest` real frente al esperado. Devuelve el valor a `32000` y repite el comando.

**Si no ves eso:** `unPedidoValidoLlegaAlServicio` falla en `should()` → el JSON de la prueba no coincide con el `CrearPedidoRequest` esperado (un espacio o una letra distinta en el cliente); cópialo igual. No compila `any()` → falta `import static org.mockito.ArgumentMatchers.any`.

### Tema 7: @DataJpaTest · Aplicación · 20 min

#### Explicación

**Qué es:** probar solo el archivador, sin oficina alrededor. **`@DataJpaTest`** arranca solo la capa de datos: entidades, repositorios, Hibernate y Flyway. Cada prueba corre dentro de una transacción que se deshace al final, así que no deja datos.

**Para qué sirve:** en `reparto-api`, las consultas derivadas y los `@Query` pueden fallar por un nombre o un JPQL mal escrito. Esta prueba los ejecuta contra PostgreSQL, más rápido que `@SpringBootTest` porque no carga la web ni los servicios.

**Cómo se hace:** escribes `PedidoRepositoryTest` con `@DataJpaTest` y el mismo `@Import` de Testcontainers, guardas dos pedidos y revisas las dos consultas del capítulo 4.

#### Ejemplos

```animacion
sb05-datajpatest
```

**Ejemplo 1 · Las consultas del repositorio contra PostgreSQL**

`extracting(Pedido::getCliente)` saca el cliente de cada pedido de la lista; `containsExactly` revisa los valores y su orden.

`src/test/java/co/reparto/api/pedido/PedidoRepositoryTest.java`

```java
package co.reparto.api.pedido;

import static org.assertj.core.api.Assertions.assertThat;

import co.reparto.api.TestcontainersConfiguration;
import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.context.annotation.Import;

@DataJpaTest
@Import(TestcontainersConfiguration.class)
class PedidoRepositoryTest {

    @Autowired
    private PedidoRepository repositorio;

    private final LocalDateTime ahora = LocalDateTime.of(2026, 12, 8, 12, 30);

    @Test
    void buscaPorEstadoYSumaElValor() {
        repositorio.save(new Pedido("Ana Gómez", "Calle 80 # 15-20", 18000, ahora));
        repositorio.save(new Pedido("Luis Peña", "Carrera 7 # 72-10", 25000, ahora));

        assertThat(repositorio.findByEstadoOrderByIdAsc(EstadoPedido.CREADO))
                .extracting(Pedido::getCliente)
                .containsExactly("Ana Gómez", "Luis Peña");
        assertThat(repositorio.sumarValorPorEstado(EstadoPedido.CREADO)).isEqualTo(43000);
        assertThat(repositorio.sumarValorPorEstado(EstadoPedido.ENTREGADO)).isZero();
    }
}
```

```salida
$ ./gradlew test --tests '*PedidoRepositoryTest'
PedidoRepositoryTest > buscaPorEstadoYSumaElValor() PASSED
BUILD SUCCESSFUL in 11s
```

La prueba usó el PostgreSQL de Testcontainers, no una base en memoria: en el reporte de la prueba (`build/test-results`) el log dice «Database: jdbc:postgresql://localhost:32916/test … (PostgreSQL 17.12)» y que Flyway aplicó las versiones 1, 2 y 3. No hizo falta `@AutoConfigureTestDatabase`: `@DataJpaTest` usó la base que da `@ServiceConnection`.

#### Comprueba que funciona

1. Abre el reporte en `build/test-results` y busca la palabra `Database`. Debes ver: `jdbc:postgresql://localhost:` con un puerto, y `PostgreSQL 17.12`: la prueba usó PostgreSQL y no una base en memoria.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «@DataJpaTest», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** falla diciendo que no puede reemplazar el `DataSource` por una base en memoria → falta `@Import(TestcontainersConfiguration.class)`. La suma no coincide → la prueba cuenta pedidos que no guardó; filtra solo los que crea ella, como el ejemplo.

### Tema 8: El error más común: el contexto de pruebas no arranca · Aplicación · 15 min

#### Explicación

**Qué es:** el ensayo se cancela porque falta un actor. «Failed to load ApplicationContext» quiere decir que Spring no pudo armar el contenedor de la prueba, y ninguna prueba de esa clase se ejecuta. La causa real está más abajo, en el último **Caused by**.

**Para qué sirve reconocerlo:** en `reparto-api` ya lo viste en el tema 3 (sin base de datos). El otro caso típico: un `@WebMvcTest` carga solo el controlador, y si el controlador pide un servicio que nadie reemplazó con `@MockitoBean`, sale `NoSuchBeanDefinitionException`.

**Cómo se hace:** escribes una prueba de `ConductorController` sin el mock, lees el error y la arreglas.

#### Ejemplos

```animacion
sb05-contexto-no-arranca
```

**Ejemplo 1 · Falta el @MockitoBean**

`ConductorController` necesita un `ConductorService`, y `@WebMvcTest` no carga servicios.

`src/test/java/co/reparto/api/conductor/ConductorControllerTest.java`

```java
package co.reparto.api.conductor;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

// Carga solo el slice web de este controlador; no registra servicios ni repositorios reales
@WebMvcTest(ConductorController.class)
class ConductorControllerTest {

    @Autowired
    // Simula peticiones HTTP en memoria sin levantar el servidor Tomcat completo
    private MockMvcTester mvc;

    // Falta declarar @MockitoBean ConductorService: sin él, Spring falla por dependencia ausente
    @Test
    void listaLosConductores() {
        assertThat(mvc.get().uri("/conductores")).hasStatusOk();
    }
}
```

```salida
$ ./gradlew test --tests '*ConductorControllerTest'
ConductorControllerTest > listaLosConductores() FAILED
            org.springframework.beans.factory.NoSuchBeanDefinitionException: No qualifying bean of type 'co.reparto.api.conductor.ConductorService' available: expected at least 1 bean which qualifies as autowire candidate. Dependency annotations: {}
1 test completed, 1 failed
> Task :test FAILED
BUILD FAILED in 4s
```

La causa de fondo es la misma del capítulo 1: no hay un bean de tipo `ConductorService`. En una prueba de capa web, eso se arregla con un mock, no agregando el servicio real.

**Ejemplo 2 · El arreglo y todas las pruebas en verde**

Se agrega `@MockitoBean ConductorService` y la prueba le dice qué devolver.

`src/test/java/co/reparto/api/conductor/ConductorControllerTest.java` <!-- c5-final -->

```java
package co.reparto.api.conductor;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

// Aísla la capa HTTP del controlador sin arrancar base de datos ni servicios reales
@WebMvcTest(ConductorController.class)
class ConductorControllerTest {

    @Autowired
    private MockMvcTester mvc;

    // Satisface la dependencia del controlador con un doble controlado en la prueba
    @MockitoBean
    private ConductorService servicio;

    @Test
    void listaLosConductores() {
        // Fija la respuesta del servicio para verificar únicamente el ruteo y el JSON generado
        given(servicio.listar()).willReturn(List.of(new ConductorRespuesta(1L, "Carlos Rojas", "ABC123", List.of(1L, 2L))));

        assertThat(mvc.get().uri("/conductores"))
                .hasStatusOk()
                .bodyJson()
                .extractingPath("$[0].pedidos").asArray().hasSize(2);
    }
}
```

```salida
$ ./gradlew test
ConductorControllerTest > listaLosConductores() PASSED
RepartoApiApplicationTests > contextLoads() PASSED
PedidoControllerTest > unPedidoQueNoExisteResponde404() PASSED
PedidoControllerTest > devuelveUnPedidoComoJson() PASSED
PedidoControllerTest > rechazaUnPedidoSinCliente() PASSED
PedidoControllerTest > unPedidoValidoLlegaAlServicio() PASSED
PedidoRepositoryTest > buscaPorEstadoYSumaElValor() PASSED
PedidoServiceTest > creaUnPedidoYLoEncuentraEnLaBase() PASSED
PedidoServiceTest > asignaUnConductor() PASSED
PedidoServiceTest > unPedidoQueNoExisteLanzaExcepcion() PASSED
PedidoTest > asignarPoneElConductorYCambiaElEstado() PASSED
PedidoTest > unPedidoNuevoQuedaCreadoYSinConductor() PASSED
BUILD SUCCESSFUL in 18s
```

Las doce pruebas pasan. Este es el proyecto con el que empieza el capítulo 6, donde llega la seguridad.

#### Comprueba que funciona

1. Guarda `ConductorControllerTest.java` sin el `@MockitoBean` y ejecuta `./gradlew test --tests '*ConductorControllerTest'`. Debes ver: `listaLosConductores() FAILED` y `No qualifying bean of type 'co.reparto.api.conductor.ConductorService' available`.
2. Agrega `@MockitoBean ConductorService` con su `given(...)` y ejecuta otra vez. Debes ver: `ConductorControllerTest > listaLosConductores() PASSED`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El error más común: el contexto de pruebas no arranca», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** al agregar el mock sigue el mismo error → el campo es del tipo equivocado (por ejemplo `ConductorRepository`); debe ser `ConductorService`. Fallan las pruebas con base de datos → Docker está cerrado; ábrelo y repite.

## Autoevaluación del capítulo

```practica
id: sb5-slice
pregunta: Para probar SOLO la capa web sin levantar toda la aplicación, ¿qué anotación usas?
texto: @WebMvcTest
texto: WebMvcTest
pista: Es una "slice test" (prueba de rebanada).
paso: @SpringBootTest levanta todo el contexto (lento).
paso: @WebMvcTest carga solo la capa web, más rápido y enfocado.
```

```practica
id: sb5-springboottest
pregunta: @SpringBootTest, ¿qué levanta?
opciones:
- Solo un controlador
- [x] El contexto completo de la aplicación (integración real)
- Nada, es un mock
- Solo la base de datos
pista: Es la prueba de integración más amplia.
paso: Las slice tests cargan una parte.
paso: @SpringBootTest arranca todo el contexto para pruebas de integración.
```
