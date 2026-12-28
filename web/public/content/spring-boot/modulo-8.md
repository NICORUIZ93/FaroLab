# Módulo 8: AOP, eventos y tareas programadas

**Objetivo:** entender el proxy que Spring pone delante de tus beans, escribir un aspecto con `@Around` que mide el tiempo de los métodos, avisar que se creó un pedido con eventos (`@EventListener` y `@TransactionalEventListener`), programar una revisión periódica con `@Scheduled` y reconocer cuándo la autoinvocación salta el proxy.

**Punto de partida:** si vienes del capítulo 7, sigue con tu proyecto. Si empiezas aquí, descarga [`reparto-api-cap7.zip`](/starters/reparto-api-cap7.zip) (el proyecto tal como queda al final del capítulo 7, compilado y comprobado), descomprímelo con `unzip reparto-api-cap7.zip -d ~` y entra con `cd ~/reparto-api`. Necesitas JDK 25 (capítulo 0, tema 1) y Docker abierto (capítulo 3).

**Para practicar:** el proyecto `reparto-api` del capítulo 7. En cada ejemplo, escribe o reemplaza los archivos que aparecen con su ruta completa, reinicia con `./gradlew bootRun --args='--spring.profiles.active=dev'` y ejecuta los `curl` en otra terminal (con `-u operador:operador123`, como en el capítulo 7). De los logs de `bootRun` se muestran solo las líneas que importan.

**Vienes de:** [Módulo 7: Configuración tipada y observabilidad](/curso/spring-boot/7).

**Sigues con:** [Módulo 9: Clientes HTTP y caché](/curso/spring-boot/9).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 5 min

#### Explicación

`reparto-api` ya tiene configuración tipada, Actuator, métricas y logs. Ahora le agregas comportamiento que no vive dentro de un método: medir cuánto tarda cada operación (un **aspecto**), avisar al cliente cuando su pedido se guarda (un **evento**) y revisar cada cierto tiempo los pedidos sin asignar (una **tarea programada**). Las tres cosas funcionan gracias al mismo truco de Spring: el **proxy**.

```mermaid
flowchart LR
    ctrl["PedidoController"] --> proxy["proxy de PedidoService<br/>(transacción, aspecto)"]
    proxy --> svc["PedidoService"]
    svc -->|"publishEvent"| ev["PedidoCreado<br/>(nuevo)"]
    ev --> lis["NotificacionListener<br/>(nuevo)"]
    reloj["@Scheduled<br/>(nuevo)"] --> rev["RevisionPedidos"]
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class proxy,ev,lis,reloj,rev nuevo
```

#### Ejemplos

```animacion
sb08-donde-estamos
```

**Ejemplo 1 · El punto de partida**

Sin cambiar nada del capítulo 7, arranca y crea un pedido:

```salida
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":12,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-09T00:11:42","conductor":null}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:11:39.972-05:00  INFO 11015 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 7.682 seconds (process running for 8.026)
2026-12-09T00:11:42.243-05:00  INFO 11015 --- [reparto-api] [nio-8080-exec-1] co.reparto.api.pedido.PedidoService      : Pedido creado
2026-12-09T00:11:42.244-05:00  INFO 11015 --- [reparto-api] [nio-8080-exec-1] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 12
```

`PedidoService` guarda el pedido, escribe su log y le avisa al cliente por SMS (el `Notificador` del capítulo 1). En este capítulo verás qué hay entre el controlador y ese servicio, y sacarás el aviso a un evento.

#### Comprueba que funciona

1. Manda el `POST /pedidos` de Ana Gómez del Ejemplo 1 y mira la terminal de `bootRun`. Debes ver: en la respuesta, `"estado":"CREADO"`; en el log, `: Pedido creado` y debajo `SMS desde 00000 para Ana Gómez: recibimos tu pedido 12` (con tu número).


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** el log dice `Pedido 7 creado para Ana Gómez` → tu `PedidoService` quedó en el ejemplo 1 del tema 6 del capítulo 7; usa la versión con `addKeyValue`. El log sale en JSON → la variable `LOGGING_STRUCTURED_FORMAT_CONSOLE` sigue en esa terminal; abre una nueva.

### Tema 2: Los proxies de Spring · Aplicación · 15 min

#### Explicación

**Qué es:** cuando llamas a una empresa grande, no hablas directo con el gerente: primero contesta la secretaria, anota la llamada y luego te pasa. Un **proxy** es esa secretaria: un objeto que Spring crea con la misma forma de tu bean, se pone delante de él y hace trabajo extra antes y después de pasarle cada llamada.

**Para qué sirve:** así funciona `@Transactional` en `PedidoService`: el proxy abre la transacción, llama a `crear(...)` y luego confirma (commit) o deshace (rollback). Tu método no escribe ni una línea de transacciones. Los aspectos, `@Async` y `@Cacheable` usan el mismo truco.

**Cómo se hace:** no lo escribes tú. Para verlo, imprimes la clase real del bean (`getClass()`) con un `CommandLineRunner`, y luego activas el log `DEBUG` del administrador de transacciones para ver qué hace el proxy en cada petición.

#### Ejemplos

```animacion
sb08-proxies
```

**Ejemplo 1 · La clase real de PedidoService**

Un archivo nuevo, solo para mirar. Un `CommandLineRunner` se ejecuta una vez, justo después de arrancar.

`src/main/java/co/reparto/api/config/MostrarProxies.java`

```java
package co.reparto.api.config;

import co.reparto.api.pedido.PedidoService;
import co.reparto.api.tarifa.TarifaController;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.aop.support.AopUtils;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

// Se ejecuta una vez al arrancar para inspeccionar si los beans son proxies
@Component
class MostrarProxies implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(MostrarProxies.class);

    private final PedidoService pedidos;
    private final TarifaController tarifas;

    MostrarProxies(PedidoService pedidos, TarifaController tarifas) {
        this.pedidos = pedidos;
        this.tarifas = tarifas;
    }

    @Override
    public void run(String... args) {
        // Comprueba si Spring envolvió el bean en una subclase proxy (por ejemplo, por @Transactional)
        log.info("PedidoService -> {} (proxy: {})", pedidos.getClass().getName(), AopUtils.isAopProxy(pedidos));
        log.info("TarifaController -> {} (proxy: {})", tarifas.getClass().getName(), AopUtils.isAopProxy(tarifas));
    }
}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:12:00.006-05:00  INFO 12048 --- [reparto-api] [           main] co.reparto.api.config.MostrarProxies     : PedidoService -> co.reparto.api.pedido.PedidoService$$SpringCGLIB$$0 (proxy: true)
2026-12-09T00:12:00.007-05:00  INFO 12048 --- [reparto-api] [           main] co.reparto.api.config.MostrarProxies     : TarifaController -> co.reparto.api.tarifa.TarifaController (proxy: false)
```

`PedidoService` no es tu clase: es `PedidoService$$SpringCGLIB$$0`, una subclase que Spring generó al arrancar (con la librería CGLIB) porque tiene `@Transactional` (desde el capítulo 3). `TarifaController` no necesita nada extra, así que es tu clase tal cual.

**Ejemplo 2 · Lo que hace el proxy en cada llamada**

Borra `MostrarProxies.java` (ya cumplió) y agrega al final de `application.yml` el log del administrador de transacciones:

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
      ddl-auto: validate
    # Evita mantener la sesión JPA abierta durante la respuesta; fuerza cargar datos en el servicio
    open-in-view: false
    show-sql: true

reparto:
  tarifa-base: 5000
  valor-km: 800
  tiempo-maximo: 1h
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
      # Oculta detalles internos de salud a peticiones sin autenticar
      show-details: when-authorized
  endpoints:
    web:
      exposure:
        include: health,info,metrics,loggers
  info:
    env:
      enabled: true

logging:
  level:
    # Muestra en el log cuándo el proxy transaccional abre y confirma cada transacción
    org.springframework.orm.jpa.JpaTransactionManager: debug
```

```salida
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":13,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-09T00:12:17","conductor":null}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:12:15.694-05:00 DEBUG 13081 --- [reparto-api] [           main] o.s.orm.jpa.JpaTransactionManager        : Creating new transaction with name [co.reparto.api.pedido.PedidoService.listar]: PROPAGATION_REQUIRED,ISOLATION_DEFAULT,readOnly
2026-12-09T00:12:15.809-05:00 DEBUG 13081 --- [reparto-api] [           main] o.s.orm.jpa.JpaTransactionManager        : Initiating transaction commit
2026-12-09T00:12:15.810-05:00 DEBUG 13081 --- [reparto-api] [           main] o.s.orm.jpa.JpaTransactionManager        : Committing JPA transaction on EntityManager [SessionImpl(2072555734<open>)]
2026-12-09T00:12:17.180-05:00 DEBUG 13081 --- [reparto-api] [nio-8080-exec-1] o.s.orm.jpa.JpaTransactionManager        : Creating new transaction with name [co.reparto.api.pedido.PedidoService.crear]: PROPAGATION_REQUIRED,ISOLATION_DEFAULT
2026-12-09T00:12:17.208-05:00 DEBUG 13081 --- [reparto-api] [nio-8080-exec-1] o.s.orm.jpa.JpaTransactionManager        : Initiating transaction commit
2026-12-09T00:12:17.208-05:00 DEBUG 13081 --- [reparto-api] [nio-8080-exec-1] o.s.orm.jpa.JpaTransactionManager        : Committing JPA transaction on EntityManager [SessionImpl(1982018586<open>)]
```

Antes de entrar a `PedidoService.crear`, el proxy crea la transacción; cuando el método termina, la confirma. Todo eso pasa sin que `crear` lo sepa.

#### Comprueba que funciona

1. Borra `MostrarProxies.java`, agrega el log `DEBUG` a `application.yml`, reinicia y crea un pedido. Debes ver: `Creating new transaction with name [co.reparto.api.pedido.PedidoService.crear]`, luego `Initiating transaction commit` y `Committing JPA transaction`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Los proxies de Spring», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** no salen las líneas de `MostrarProxies` → le falta `@Component` o quedó fuera de `co.reparto.api`. No salen líneas `DEBUG` → la clave quedó mal escrita; debe ser `org.springframework.orm.jpa.JpaTransactionManager: debug` dentro de `logging.level`.

### Tema 3: @Aspect y @Around · Aplicación · 20 min

#### Explicación

**Qué es:** en un edificio, el celador anota la hora de entrada y de salida de todos, sin importar a qué oficina van. Un **aspecto** (`@Aspect`) es ese celador: código que se ejecuta alrededor de muchos métodos a la vez. Un **consejo** `@Around` envuelve la llamada: hace algo antes, la deja seguir con `proceed()` y hace algo después.

**Para qué sirve:** medir cuánto tarda cada método de `PedidoService` escribiendo el cronómetro dentro de cada uno sería repetir el mismo código muchas veces. Con un aspecto, la medición está en un solo lugar y los métodos de Reparto siguen limpios.

**Cómo se hace:** agregas `spring-boot-starter-aspectj`, creas `MedirTiempoAspect` con `@Aspect` y `@Component`, y escribes un método `@Around` con una **expresión de corte** (pointcut) que dice a qué métodos aplica. Luego lo afinas con una anotación propia, `@Medido`.

#### Ejemplos

```animacion
sb08-aspecto
```

**Ejemplo 1 · Medir todos los métodos de PedidoService**

En `build.gradle.kts` se agrega una línea en `dependencies`, y `application.yml` vuelve a como estaba en el capítulo 7 (sin el log `DEBUG`). El aspecto es un archivo nuevo.

`build.gradle.kts`

<details>
<summary>Red de seguridad: ver código completo (55 líneas)</summary>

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
		// Fija Java 25 para asegurar compilación reproducible sin depender del JDK del sistema
		languageVersion = JavaLanguageVersion.of(25)
	}
}

repositories {
	mavenCentral()
}

dependencies {
	implementation("org.springframework.boot:spring-boot-starter-actuator")
	// Habilita @Aspect y @Around para interceptar beans mediante proxies AOP
	implementation("org.springframework.boot:spring-boot-starter-aspectj")
	implementation("org.springframework.boot:spring-boot-starter-data-jpa")
	implementation("org.springframework.boot:spring-boot-starter-flyway")
	implementation("org.springframework.boot:spring-boot-starter-jdbc")
	implementation("org.springframework.boot:spring-boot-starter-security")
	implementation("org.springframework.boot:spring-boot-starter-security-oauth2-resource-server")
	implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	implementation("org.flywaydb:flyway-database-postgresql")
	// Arranca servicios de Docker Compose solo en desarrollo sin empaquetarlos en el JAR final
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

`src/main/java/co/reparto/api/aop/MedirTiempoAspect.java`

```java
package co.reparto.api.aop;

import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

// Registra la clase como aspecto AOP dentro del contenedor para interceptar otros beans
@Aspect
@Component
public class MedirTiempoAspect {

    private static final Logger log = LoggerFactory.getLogger(MedirTiempoAspect.class);

    // Intercepta todos los métodos de PedidoService sin ensuciar su código de negocio
    @Around("execution(* co.reparto.api.pedido.PedidoService.*(..))")
    public Object medir(ProceedingJoinPoint punto) throws Throwable {
        long inicio = System.nanoTime();
        try {
            return punto.proceed();
        } finally {
            // Registra el tiempo incluso si el método interceptado lanza una excepción
            long ms = (System.nanoTime() - inicio) / 1_000_000;
            log.info("{} tardó {} ms", punto.getSignature().toShortString(), ms);
        }
    }
}
```

```salida
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":14,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-09T00:12:44","conductor":null}
$ curl -s -u operador:operador123 localhost:8080/pedidos | head -c 120; echo
[{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-09T00
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:12:42.588-05:00  INFO 14172 --- [reparto-api] [           main] co.reparto.api.aop.MedirTiempoAspect     : PedidoService.listar() tardó 92 ms
2026-12-09T00:12:44.355-05:00  INFO 14172 --- [reparto-api] [nio-8080-exec-1] co.reparto.api.aop.MedirTiempoAspect     : PedidoService.crear(..) tardó 39 ms
2026-12-09T00:12:44.655-05:00  INFO 14172 --- [reparto-api] [nio-8080-exec-2] co.reparto.api.aop.MedirTiempoAspect     : PedidoService.listar() tardó 5 ms
```

`execution(* co.reparto.api.pedido.PedidoService.*(..))` significa «cualquier método de `PedidoService`, devuelva lo que devuelva y reciba lo que reciba». Por eso se midieron `crear` y `listar`; el primer `listar` lo hizo `PedidosDeEjemplo` al arrancar.

**Ejemplo 2 · Solo los métodos marcados con @Medido**

Una anotación nueva, `@Medido`. El aspecto cambia su expresión a `@annotation(...)`, y se marcan dos métodos: `crear` en `PedidoService` y `calcular` en `TarifaController`.

`src/main/java/co/reparto/api/aop/Medido.java`

```java
package co.reparto.api.aop;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** Marca un método para que MedirTiempoAspect registre cuánto tardó. */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface Medido {
}
```

**Nombres que aparecen aquí por primera vez:**

- `@Retention`: dice hasta cuándo se conserva una anotación propia.
- `@Target`: dice dónde se puede poner una anotación propia.

`src/main/java/co/reparto/api/aop/MedirTiempoAspect.java` <!-- v2 -->

```java
package co.reparto.api.aop;

import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

// Aspecto gestionado por Spring para aplicar mediciones transversales mediante proxies
@Aspect
@Component
public class MedirTiempoAspect {

    private static final Logger log = LoggerFactory.getLogger(MedirTiempoAspect.class);

    // Limita el corte únicamente a métodos marcados con @Medido en cualquier bean
    @Around("@annotation(co.reparto.api.aop.Medido)")
    public Object medir(ProceedingJoinPoint punto) throws Throwable {
        long inicio = System.nanoTime();
        try {
            // Delega la llamada al método objetivo y devuelve su resultado intacto
            return punto.proceed();
        } finally {
            // Garantiza el registro de duración aunque el método lance una excepción
            long ms = (System.nanoTime() - inicio) / 1_000_000;
            log.info("{} tardó {} ms", punto.getSignature().toShortString(), ms);
        }
    }
}
```

`src/main/java/co/reparto/api/pedido/PedidoService.java`

<details>
<summary>Red de seguridad: ver código completo (116 líneas)</summary>

```java
package co.reparto.api.pedido;

import co.reparto.api.aop.Medido;
import co.reparto.api.conductor.Conductor;
import co.reparto.api.conductor.ConductorRepository;
import co.reparto.api.notificacion.Notificador;
import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
// Usa transacciones de solo lectura por defecto para proteger y optimizar las consultas
@Transactional(readOnly = true)
public class PedidoService {

    private static final Logger log = LoggerFactory.getLogger(PedidoService.class);

    private final PedidoRepository repositorio;
    private final ConductorRepository conductores;
    private final Notificador notificador;
    private final Clock reloj;
    private final Counter pedidosCreados;

    // @Qualifier elige explícitamente la implementación SMS entre varios posibles Notificador
    public PedidoService(PedidoRepository repositorio, ConductorRepository conductores,
            @Qualifier("notificadorSms") Notificador notificador, Clock reloj,
            MeterRegistry registro) {
        this.repositorio = repositorio;
        this.conductores = conductores;
        this.notificador = notificador;
        this.reloj = reloj;
        this.pedidosCreados = Counter.builder("reparto.pedidos.creados")
                .description("Pedidos creados desde que arrancó la aplicación")
                .register(registro);
    }

    // Sobrescribe readOnly = true para permitir escritura y activa la medición vía proxy
    @Medido
    @Transactional
    public PedidoRespuesta crear(CrearPedidoRequest datos) {
        LocalDateTime ahora = LocalDateTime.now(reloj).truncatedTo(ChronoUnit.SECONDS);
        Pedido pedido = repositorio.save(new Pedido(datos.cliente(), datos.direccion(), datos.valor(), ahora));
        pedidosCreados.increment();
        log.atInfo()
                .addKeyValue("pedidoId", pedido.getId())
                .addKeyValue("cliente", pedido.getCliente())
                .log("Pedido creado");
        notificador.avisar(pedido.getCliente(), "recibimos tu pedido " + pedido.getId());
        return PedidoRespuesta.desde(pedido);
    }

    @Transactional
    public List<PedidoRespuesta> crearVarios(List<CrearPedidoRequest> lote) {
        return lote.stream()
                // Autoinvocación sobre this: salta el proxy AOP, por lo que @Medido no actúa aquí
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

`src/main/java/co/reparto/api/tarifa/TarifaController.java`

```java
package co.reparto.api.tarifa;

import co.reparto.api.aop.Medido;
import co.reparto.api.config.RepartoProperties;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

// Serializa directamente los retornos a JSON sin renderizar vistas HTML
@RestController
public class TarifaController {

    private final RepartoProperties propiedades;

    public TarifaController(RepartoProperties propiedades) {
        this.propiedades = propiedades;
    }

    public record Tarifa(int km, long valor, long minutosMaximos) {
    }

    // Marca el endpoint para que MedirTiempoAspect registre su latencia automáticamente
    @Medido
    @GetMapping("/tarifas")
    Tarifa calcular(@RequestParam int km) {
        long valor = propiedades.tarifaBase() + km * propiedades.valorKm();
        return new Tarifa(km, valor, propiedades.tiempoMaximo().toMinutes());
    }
}
```

```salida
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":15,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-09T00:13:06","conductor":null}
$ curl -s -u operador:operador123 localhost:8080/pedidos | head -c 120; echo
[{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-09T00
$ curl -s -u operador:operador123 "localhost:8080/tarifas?km=5"
{"km":5,"valor":9000,"minutosMaximos":60}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:13:07.026-05:00  INFO 15433 --- [reparto-api] [nio-8080-exec-1] co.reparto.api.aop.MedirTiempoAspect     : PedidoService.crear(..) tardó 38 ms
2026-12-09T00:13:07.343-05:00  INFO 15433 --- [reparto-api] [nio-8080-exec-3] co.reparto.api.aop.MedirTiempoAspect     : TarifaController.calcular(..) tardó 0 ms
```

Hubo tres peticiones y dos mediciones: `listar` ya no se mide porque no tiene `@Medido`. Ahora el aspecto aplica a lo que tú marcas, en cualquier clase.

#### Comprueba que funciona

1. Agrega `spring-boot-starter-aspectj` y `MedirTiempoAspect` (Ejemplo 1), reinicia, crea un pedido y lista los pedidos. Debes ver: `PedidoService.crear(..) tardó` y `PedidoService.listar() tardó`, cada uno con sus `ms`.
2. Con `@Medido` en `crear` y en `calcular` (Ejemplo 2), reinicia y repite los tres `curl`. Debes ver: solo dos mediciones, `PedidoService.crear(..) tardó` y `TarifaController.calcular(..) tardó`; ninguna de `listar`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «@Aspect y @Around», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** no sale ninguna línea `tardó` → al aspecto le falta `@Aspect` o `@Component`, o no reiniciaste después de cambiar `build.gradle.kts`. Se sigue midiendo `listar` → el `@Around` aún tiene la expresión `execution(...)`; cámbiala por `@annotation(co.reparto.api.aop.Medido)`.

### Tema 4: Eventos con ApplicationEventPublisher y @EventListener · Aplicación · 20 min

#### Explicación

**Qué es:** en el restaurante, el cocinero toca la campana cuando un plato está listo; no sabe quién lo va a llevar. Un **evento** de Spring es esa campana: un objeto (aquí, el record `PedidoCreado`) que un bean publica con `ApplicationEventPublisher`, y que reciben los métodos marcados con `@EventListener`.

**Para qué sirve:** hoy `PedidoService` llama directo al `Notificador` para mandar el SMS; si mañana también hay que avisar a facturación y a estadísticas, cada cosa nueva lo obliga a cambiar. Con el evento, `PedidoService` solo avisa «se creó el pedido 9»; quien quiera enterarse escucha.

**Cómo se hace:** creas el record `PedidoCreado`, lo publicas en `crear(...)` con `eventos.publishEvent(...)` en vez de llamar al `Notificador`, y escribes `NotificacionListener` con un método `@EventListener` que recibe `PedidoCreado` y manda el SMS.

#### Ejemplos

```animacion
sb08-eventos
```

**Ejemplo 1 · Publicar y escuchar PedidoCreado**

Dos archivos nuevos. `PedidoService.java` cambia el `Notificador` por el `ApplicationEventPublisher` y publica después de guardar.

`src/main/java/co/reparto/api/pedido/PedidoCreado.java`

```java
package co.reparto.api.pedido;

/** Evento: se creó un pedido. Es un record: solo datos, sin lógica. */
public record PedidoCreado(Long pedidoId, String cliente, String direccion) {
}
```

`src/main/java/co/reparto/api/pedido/PedidoService.java` <!-- v2 -->

<details>
<summary>Red de seguridad: ver código completo (115 líneas)</summary>

```java
package co.reparto.api.pedido;

import co.reparto.api.aop.Medido;
import co.reparto.api.conductor.Conductor;
import co.reparto.api.conductor.ConductorRepository;
import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
// Transacciones de solo lectura por defecto para proteger consultas frente a escrituras accidentales
@Transactional(readOnly = true)
public class PedidoService {

    private static final Logger log = LoggerFactory.getLogger(PedidoService.class);

    private final PedidoRepository repositorio;
    private final ConductorRepository conductores;
    // Publicador de eventos para desacoplar la creación del pedido de los envíos de notificación
    private final ApplicationEventPublisher eventos;
    private final Clock reloj;
    private final Counter pedidosCreados;

    public PedidoService(PedidoRepository repositorio, ConductorRepository conductores,
            ApplicationEventPublisher eventos, Clock reloj,
            MeterRegistry registro) {
        this.repositorio = repositorio;
        this.conductores = conductores;
        this.eventos = eventos;
        this.reloj = reloj;
        this.pedidosCreados = Counter.builder("reparto.pedidos.creados")
                .description("Pedidos creados desde que arrancó la aplicación")
                .register(registro);
    }

    @Medido
    @Transactional
    public PedidoRespuesta crear(CrearPedidoRequest datos) {
        LocalDateTime ahora = LocalDateTime.now(reloj).truncatedTo(ChronoUnit.SECONDS);
        Pedido pedido = repositorio.save(new Pedido(datos.cliente(), datos.direccion(), datos.valor(), ahora));
        pedidosCreados.increment();
        log.atInfo()
                .addKeyValue("pedidoId", pedido.getId())
                .addKeyValue("cliente", pedido.getCliente())
                .log("Pedido creado");
        // Emite el evento sin conocer quién reacciona a él ni cuántos listeners existen
        eventos.publishEvent(new PedidoCreado(pedido.getId(), pedido.getCliente(), pedido.getDireccion()));
        return PedidoRespuesta.desde(pedido);
    }

    @Transactional
    public List<PedidoRespuesta> crearVarios(List<CrearPedidoRequest> lote) {
        return lote.stream()
                // Llamada interna sobre this: omite el proxy de Spring y no activa @Medido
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

`src/main/java/co/reparto/api/notificacion/NotificacionListener.java`

```java
package co.reparto.api.notificacion;

import co.reparto.api.pedido.PedidoCreado;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

@Component
public class NotificacionListener {

    private final Notificador notificador;

    // Selecciona explícitamente el canal SMS frente a otras implementaciones de Notificador
    public NotificacionListener(@Qualifier("notificadorSms") Notificador notificador) {
        this.notificador = notificador;
    }

    // Se ejecuta de inmediato dentro de la misma transacción; si luego falla, el SMS ya habrá salido
    @EventListener
    public void alCrear(PedidoCreado evento) {
        notificador.avisar(evento.cliente(), "recibimos tu pedido " + evento.pedidoId());
    }
}
```

```salida
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":16,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-09T00:13:28","conductor":null}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:13:28.540-05:00  INFO 16552 --- [reparto-api] [nio-8080-exec-1] co.reparto.api.pedido.PedidoService      : Pedido creado
2026-12-09T00:13:28.541-05:00  INFO 16552 --- [reparto-api] [nio-8080-exec-1] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 16
```

El SMS sale igual que antes, pero ahora lo manda el listener: `PedidoService` ya no conoce al `Notificador`. Mira el hilo: los dos logs dicen el mismo (`nio-8080-exec-…`). `@EventListener` se ejecuta **dentro** de la misma llamada, antes de que `crear` termine.

**Ejemplo 2 · El problema: avisar de un pedido que no se guardó**

Sin cambiar código, usa `POST /pedidos/lote` (el lote del capítulo 2): el segundo pedido trae `valor` 0, y la tabla `pedidos` tiene la regla `check (valor > 0)` desde el capítulo 3.

```salida
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos/lote -H 'Content-Type: application/json' -d '[{"cliente":"Marta Díaz","direccion":"Calle 26 # 68-35","valor":22000},{"cliente":"Pedro Ruiz","direccion":"Carrera 15 # 93-60","valor":0}]'
{"timestamp":"2026-12-09T05:13:51.283Z","status":500,"error":"Internal Server Error","path":"/pedidos/lote"}
$ curl -s -u operador:operador123 localhost:8080/pedidos | grep -o 'Marta Díaz' | wc -l
0
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:13:50.780-05:00  INFO 17639 --- [reparto-api] [nio-8080-exec-1] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Marta Díaz: recibimos tu pedido 17
2026-12-09T00:13:51.110-05:00  WARN 17639 --- [reparto-api] [nio-8080-exec-1] org.hibernate.orm.jdbc.error             : ERROR: new row for relation "pedidos" violates check constraint "pedidos_valor_check"
2026-12-09T00:13:51.224-05:00 ERROR 17639 --- [reparto-api] [nio-8080-exec-1] o.a.c.c.C.[.[.[/].[dispatcherServlet]    : Servlet.service() for servlet [dispatcherServlet] in context with path [] threw exception [Request processing failed: org.springframework.dao.DataIntegrityViolationException: could not execute statement [ERROR: new row for relation "pedidos" violates check constraint "pedidos_valor_check"
org.postgresql.util.PSQLException: ERROR: new row for relation "pedidos" violates check constraint "pedidos_valor_check"
```

El lote falló en la base de datos y la transacción se deshizo: Marta Díaz no quedó guardada (`0`). Pero el listener ya le había mandado el SMS de que su pedido fue recibido. El tema 5 lo arregla.

#### Comprueba que funciona

1. Crea `PedidoCreado` y `NotificacionListener`, cambia `PedidoService` (Ejemplo 1), reinicia y crea un pedido. Debes ver: `: Pedido creado` y `SMS desde 00000 para Ana Gómez: recibimos tu pedido 16` (con tu número), los dos con el mismo hilo `nio-8080-exec-…`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Eventos con ApplicationEventPublisher y @EventListener», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** no sale ningún SMS → a `NotificacionListener` le falta `@Component` o su método no recibe `PedidoCreado`. Sale el SMS dos veces → `PedidoService` todavía llama al `Notificador`; quita esa llamada y deja solo `publishEvent`.

### Tema 5: @TransactionalEventListener · Aplicación · 15 min

#### Explicación

**Qué es:** el mensajero no sale a entregar hasta que la caja confirma el pago. **`@TransactionalEventListener`** es un listener que espera: el evento se guarda y el método se ejecuta solo cuando la transacción termina bien (fase `AFTER_COMMIT`, la de por defecto). Si hay rollback, el evento se descarta.

**Para qué sirve:** en Reparto no se debe avisar a un cliente de un pedido que no existe. Con este listener, el correo sale solo si el pedido de verdad quedó en PostgreSQL.

**Cómo se hace:** en `NotificacionListener` cambias `@EventListener` por `@TransactionalEventListener`. Repites el lote que falla (nadie recibe SMS) y luego un lote bueno, con el log `DEBUG` de transacciones para ver que el aviso llega después del commit.

#### Ejemplos

```animacion
sb08-tx-listener
```

**Ejemplo 1 · El lote que falla ya no avisa**

Solo cambia `NotificacionListener.java`: la anotación y su `import`.

`src/main/java/co/reparto/api/notificacion/NotificacionListener.java` <!-- v2 -->

```java
package co.reparto.api.notificacion;

import co.reparto.api.pedido.PedidoCreado;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class NotificacionListener {

    private final Notificador notificador;

    // Desambigua qué bean Notificador inyectar cuando hay múltiples canales configurados
    public NotificacionListener(@Qualifier("notificadorSms") Notificador notificador) {
        this.notificador = notificador;
    }

    // Espera a AFTER_COMMIT para garantizar que solo se envíe el SMS si el pedido quedó guardado
    @TransactionalEventListener
    public void alCrear(PedidoCreado evento) {
        notificador.avisar(evento.cliente(), "recibimos tu pedido " + evento.pedidoId());
    }
}
```

```salida
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos/lote -H 'Content-Type: application/json' -d '[{"cliente":"Marta Díaz","direccion":"Calle 26 # 68-35","valor":22000},{"cliente":"Pedro Ruiz","direccion":"Carrera 15 # 93-60","valor":0}]'
{"timestamp":"2026-12-09T05:14:12.869Z","status":500,"error":"Internal Server Error","path":"/pedidos/lote"}
$ curl -s -u operador:operador123 localhost:8080/pedidos | grep -o 'Marta Díaz' | wc -l
0
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:14:12.838-05:00  WARN 19083 --- [reparto-api] [nio-8080-exec-2] org.hibernate.orm.jdbc.error             : ERROR: new row for relation "pedidos" violates check constraint "pedidos_valor_check"
2026-12-09T00:14:12.853-05:00 ERROR 19083 --- [reparto-api] [nio-8080-exec-2] o.a.c.c.C.[.[.[/].[dispatcherServlet]    : Servlet.service() for servlet [dispatcherServlet] in context with path [] threw exception [Request processing failed: org.springframework.dao.DataIntegrityViolationException: could not execute statement [ERROR: new row for relation "pedidos" violates check constraint "pedidos_valor_check"
org.postgresql.util.PSQLException: ERROR: new row for relation "pedidos" violates check constraint "pedidos_valor_check"
```

La misma falla, pero ningún SMS: el evento de Marta Díaz se descartó con el rollback.

**Ejemplo 2 · El lote bueno avisa después del commit**

Vuelve a poner en `application.yml` el log `DEBUG` del tema 2 y manda un lote con los dos clientes.

`src/main/resources/application.yml` <!-- v2 -->

```yaml
spring:
  application:
    name: reparto-api
  mvc:
    problemdetails:
      enabled: true
  jpa:
    hibernate:
      ddl-auto: validate
    # Mantiene las consultas JPA dentro del servicio para evitar carga perezosa en controladores
    open-in-view: false
    show-sql: true

reparto:
  tarifa-base: 5000
  valor-km: 800
  tiempo-maximo: 1h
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
      # Protege el detalle del estado de salud frente a peticiones anónimas
      show-details: when-authorized
  endpoints:
    web:
      exposure:
        include: health,info,metrics,loggers
  info:
    env:
      enabled: true

logging:
  level:
    # Permite comprobar en el log que el listener se dispara tras confirmar la transacción
    org.springframework.orm.jpa.JpaTransactionManager: debug
```

```salida
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos/lote -H 'Content-Type: application/json' -d '[{"cliente":"Marta Díaz","direccion":"Calle 26 # 68-35","valor":22000},{"cliente":"Pedro Ruiz","direccion":"Carrera 15 # 93-60","valor":30000}]'
[{"id":21,"cliente":"Marta Díaz","direccion":"Calle 26 # 68-35","valor":22000,"estado":"CREADO","creadoEn":"2026-12-09T00:14:31","conductor":null},{"id":22,"cliente":"Pedro Ruiz","direccion":"Carrera 15 # 93-60","valor":30000,"estado":"CREADO","creadoEn":"2026-12-09T00:14:31","conductor":null}]
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:14:29.746-05:00 DEBUG 20223 --- [reparto-api] [           main] o.s.orm.jpa.JpaTransactionManager        : Creating new transaction with name [co.reparto.api.pedido.PedidoService.listar]: PROPAGATION_REQUIRED,ISOLATION_DEFAULT,readOnly
2026-12-09T00:14:29.848-05:00 DEBUG 20223 --- [reparto-api] [           main] o.s.orm.jpa.JpaTransactionManager        : Committing JPA transaction on EntityManager [SessionImpl(624995697<open>)]
2026-12-09T00:14:31.137-05:00 DEBUG 20223 --- [reparto-api] [nio-8080-exec-2] o.s.orm.jpa.JpaTransactionManager        : Creating new transaction with name [co.reparto.api.pedido.PedidoService.crearVarios]: PROPAGATION_REQUIRED,ISOLATION_DEFAULT
2026-12-09T00:14:31.186-05:00 DEBUG 20223 --- [reparto-api] [nio-8080-exec-2] o.s.orm.jpa.JpaTransactionManager        : Committing JPA transaction on EntityManager [SessionImpl(1015419907<open>)]
2026-12-09T00:14:31.352-05:00  INFO 20223 --- [reparto-api] [nio-8080-exec-2] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Marta Díaz: recibimos tu pedido 21
2026-12-09T00:14:31.353-05:00  INFO 20223 --- [reparto-api] [nio-8080-exec-2] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Pedro Ruiz: recibimos tu pedido 22
```

Primero `Committing JPA transaction` y después los dos SMS. El listener esperó a que los dos pedidos estuvieran guardados de verdad.

#### Comprueba que funciona

1. Cambia `@EventListener` por `@TransactionalEventListener`, reinicia y manda el lote con `valor` 0. Debes ver: `"status":500`, luego `0`, y en el log `violates check constraint "pedidos_valor_check"` sin ninguna línea `SMS desde`.
2. **Rompe y comprueba · 2 min:** comenta `@Transactional` en `PedidoLoteService.crearVarios`, reinicia y manda un lote con Marta Díaz válida y Pedro Ruiz con `"valor":0`. La respuesta es `500`, pero Marta queda guardada y su log `SMS desde` sale: cada pedido se confirmó por separado. Con la anotación no se guarda ninguno ni sale SMS. Restáurala.

**Si no ves eso:** sigue saliendo el SMS de Marta en el lote que falla → no reiniciaste, o la anotación no es `org.springframework.transaction.event.TransactionalEventListener`. No sale ningún SMS en el lote bueno → `crearVarios` perdió su `@Transactional`; sin transacción, este listener no se ejecuta.

### Tema 6: Tareas programadas con @Scheduled · Aplicación · 15 min

#### Explicación

**Qué es:** la alarma del celular suena cada mañana sin que la actives a mano. **`@Scheduled`** es esa alarma para un método: Spring lo ejecuta solo, cada cierto tiempo (`fixedRate`, `fixedDelay`) o a ciertas horas (`cron`), en un hilo aparte.

**Para qué sirve:** el jefe de despacho de Reparto quiere saber cada pocos segundos cuántos pedidos siguen sin conductor. En vez de que alguien llame a la API, la aplicación lo revisa y lo deja en el log.

**Cómo se hace:** pones `@EnableScheduling` en la clase principal, agregas `countByEstado` a `PedidoRepository` y creas `RevisionPedidos` con un método `@Scheduled`. Después sacas el intervalo a `application.yml`.

#### Ejemplos

```animacion
sb08-scheduled
```

**Ejemplo 1 · Cada 10 segundos**

`application.yml` vuelve a estar sin el log `DEBUG`. Cambian la clase principal y el repositorio; `RevisionPedidos` es nueva.

`src/main/java/co/reparto/api/RepartoApiApplication.java`

```java
package co.reparto.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
// Registra automáticamente los records @ConfigurationProperties del proyecto
@ConfigurationPropertiesScan
// Enciende el planificador para que Spring ejecute los métodos anotados con @Scheduled
@EnableScheduling
public class RepartoApiApplication {

	public static void main(String[] args) {
		SpringApplication.run(RepartoApiApplication.class, args);
	}

}
```

`src/main/java/co/reparto/api/pedido/PedidoRepository.java`

```java
package co.reparto.api.pedido;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface PedidoRepository extends JpaRepository<Pedido, Long> {

    List<Pedido> findByEstadoOrderByIdAsc(EstadoPedido estado);

    // Cuenta directamente en base de datos para evitar cargar entidades innecesarias en memoria
    long countByEstado(EstadoPedido estado);

    // coalesce asegura devolver 0 en lugar de null cuando no existen pedidos en ese estado
    @Query("select coalesce(sum(p.valor), 0) from Pedido p where p.estado = :estado")
    long sumarValorPorEstado(EstadoPedido estado);
}
```

`src/main/java/co/reparto/api/pedido/RevisionPedidos.java`

```java
package co.reparto.api.pedido;

import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

// Bean necesario para que Spring descubra y programe la tarea periódica
@Component
class RevisionPedidos {

    private static final Logger log = LoggerFactory.getLogger(RevisionPedidos.class);

    private final PedidoRepository repositorio;

    RevisionPedidos(PedidoRepository repositorio) {
        this.repositorio = repositorio;
    }

    // Corre en un hilo propio de scheduling sin bloquear peticiones HTTP entrantes
    @Scheduled(fixedRate = 10, timeUnit = TimeUnit.SECONDS)
    void revisar() {
        long sinAsignar = repositorio.countByEstado(EstadoPedido.CREADO);
        log.info("Pedidos sin asignar: {}", sinAsignar);
    }
}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:14:48.404-05:00  INFO 21209 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 9.16 seconds (process running for 9.46)
2026-12-09T00:14:48.540-05:00  INFO 21209 --- [reparto-api] [   scheduling-1] co.reparto.api.pedido.RevisionPedidos    : Pedidos sin asignar: 18
2026-12-09T00:14:58.406-05:00  INFO 21209 --- [reparto-api] [   scheduling-1] co.reparto.api.pedido.RevisionPedidos    : Pedidos sin asignar: 18
2026-12-09T00:15:08.405-05:00  INFO 21209 --- [reparto-api] [   scheduling-1] co.reparto.api.pedido.RevisionPedidos    : Pedidos sin asignar: 18
```

La primera revisión sale apenas arranca y las demás cada 10 segundos (mira los segundos de la hora). El hilo se llama `scheduling-1`: no es el de ninguna petición.

**Ejemplo 2 · El intervalo en application.yml**

`fixedRateString` acepta un texto con `${...}`. Cambian `RevisionPedidos.java` y `application.yml` (`revision-cada: 5s`).

`src/main/java/co/reparto/api/pedido/RevisionPedidos.java` <!-- v2 -->

```java
package co.reparto.api.pedido;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

// Bean gestionado por Spring para registrar el método programado
@Component
class RevisionPedidos {

    private static final Logger log = LoggerFactory.getLogger(RevisionPedidos.class);

    private final PedidoRepository repositorio;

    RevisionPedidos(PedidoRepository repositorio) {
        this.repositorio = repositorio;
    }

    // Externaliza la cadencia a application.yml para ajustarla según el entorno sin recompilar
    @Scheduled(fixedRateString = "${reparto.revision-cada}")
    void revisar() {
        long sinAsignar = repositorio.countByEstado(EstadoPedido.CREADO);
        log.info("Pedidos sin asignar: {}", sinAsignar);
    }
}
```

`src/main/resources/application.yml` <!-- v3 -->

```yaml
spring:
  application:
    name: reparto-api
  mvc:
    problemdetails:
      # Estandariza las respuestas de error HTTP siguiendo el formato RFC 9457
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
  # Intervalo leído por RevisionPedidos para no fijar tiempos en el código fuente
  revision-cada: 5s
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
      # Restringe información sensible del estado de salud a clientes autenticados
      show-details: when-authorized
  endpoints:
    web:
      exposure:
        include: health,info,metrics,loggers
  info:
    env:
      enabled: true
```

```salida
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000}'
{"id":23,"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000,"estado":"CREADO","creadoEn":"2026-12-09T00:15:36","conductor":null}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:15:28.341-05:00  INFO 22258 --- [reparto-api] [   scheduling-1] co.reparto.api.pedido.RevisionPedidos    : Pedidos sin asignar: 18
2026-12-09T00:15:33.142-05:00  INFO 22258 --- [reparto-api] [   scheduling-1] co.reparto.api.pedido.RevisionPedidos    : Pedidos sin asignar: 18
2026-12-09T00:15:38.142-05:00  INFO 22258 --- [reparto-api] [   scheduling-1] co.reparto.api.pedido.RevisionPedidos    : Pedidos sin asignar: 19
```

Ahora revisa cada 5 segundos, y después del pedido de Luis Peña el número sube en uno. Cambiar el intervalo ya no exige compilar.

#### Comprueba que funciona

1. Pon `@EnableScheduling` en la clase principal, agrega `countByEstado` y `RevisionPedidos`, arranca y espera 20 segundos. Debes ver: `Pedidos sin asignar: 18` (con tu número) cada 10 segundos, en el hilo `scheduling-1`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Tareas programadas con @Scheduled», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** no sale ninguna línea → falta `@EnableScheduling` en la clase principal o `@Component` en `RevisionPedidos`. La aplicación no arranca por `${reparto.revision-cada}` → `revision-cada` quedó fuera de `reparto:` en `application.yml` o con otro nombre.

### Tema 7: El error más común: la autoinvocación salta el proxy · Aplicación · 15 min

#### Explicación

**Qué es:** si el gerente se llama a sí mismo por la línea interna, la secretaria no se entera y no anota nada. Cuando un método de un bean llama a otro método **del mismo bean** (`this.crear(...)`), la llamada no pasa por el proxy: es una **autoinvocación** (self-invocation). Ni aspectos, ni `@Async`, ni `@Cacheable` se aplican.

**Para qué sirve:** reconocerlo te ahorra horas de pensar que una anotación «no funciona». En Reparto, `crearVarios` llama a `crear` dentro de `PedidoService` (con `this::crear`), y por eso `@Medido` no mide nada en los lotes.

**Cómo se hace:** compara el log de un pedido suelto con el de un lote. El arreglo es llamar a través de otro bean: mueves `crearVarios` a `PedidoLoteService`, que recibe `PedidoService` por constructor y así llama al proxy. La prueba del controlador (capítulo 5) también se entera del cambio.

#### Ejemplos

```animacion
sb08-autoinvocacion
```

**Ejemplo 1 · El lote no se mide**

Con el código del tema 6, crea un pedido suelto y luego un lote de dos:

```salida
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":24,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-09T00:15:58","conductor":null}
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos/lote -H 'Content-Type: application/json' -d '[{"cliente":"Marta Díaz","direccion":"Calle 26 # 68-35","valor":22000},{"cliente":"Pedro Ruiz","direccion":"Carrera 15 # 93-60","valor":30000}]'
[{"id":25,"cliente":"Marta Díaz","direccion":"Calle 26 # 68-35","valor":22000,"estado":"CREADO","creadoEn":"2026-12-09T00:15:59","conductor":null},{"id":26,"cliente":"Pedro Ruiz","direccion":"Carrera 15 # 93-60","valor":30000,"estado":"CREADO","creadoEn":"2026-12-09T00:15:59","conductor":null}]
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:15:58.952-05:00  INFO 23197 --- [reparto-api] [nio-8080-exec-1] co.reparto.api.aop.MedirTiempoAspect     : PedidoService.crear(..) tardó 31 ms
2026-12-09T00:15:58.960-05:00  INFO 23197 --- [reparto-api] [nio-8080-exec-1] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 24
2026-12-09T00:15:59.116-05:00  INFO 23197 --- [reparto-api] [nio-8080-exec-2] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Marta Díaz: recibimos tu pedido 25
2026-12-09T00:15:59.116-05:00  INFO 23197 --- [reparto-api] [nio-8080-exec-2] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Pedro Ruiz: recibimos tu pedido 26
```

Tres pedidos creados y solo una medición: la del pedido suelto, que llegó desde el controlador a través del proxy. Las dos llamadas a `crear` dentro de `crearVarios` usan `this` y saltan el proxy.

**Ejemplo 2 · El lote en otro bean**

`crearVarios` sale de `PedidoService` (bórralo de ahí) y pasa a `PedidoLoteService`, un bean nuevo. El controlador lo recibe por constructor.

`src/main/java/co/reparto/api/pedido/PedidoLoteService.java`

```java
package co.reparto.api.pedido;

import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

// Bean separado para evitar autoinvocación y pasar por el proxy de PedidoService
@Service
public class PedidoLoteService {

    private final PedidoService pedidos;

    public PedidoLoteService(PedidoService pedidos) {
        this.pedidos = pedidos;
    }

    @Transactional
    public List<PedidoRespuesta> crearVarios(List<CrearPedidoRequest> lote) {
        return lote.stream()
                // Invoca al proxy inyectado en lugar de this, activando @Medido en cada pedido
                .map(pedidos::crear)
                .toList();
    }
}
```

`src/main/java/co/reparto/api/pedido/PedidoController.java`

<details>
<summary>Red de seguridad: ver código completo (78 líneas)</summary>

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
    // Inyecta el servicio de lotes aparte para no romper el proxy AOP de PedidoService
    private final PedidoLoteService lotes;

    public PedidoController(PedidoService servicio, PedidoLoteService lotes) {
        this.servicio = servicio;
        this.lotes = lotes;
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
    // @Valid rechaza entradas inválidas con 400 antes de abrir transacción en el servicio
    public ResponseEntity<PedidoRespuesta> crear(@Valid @RequestBody CrearPedidoRequest datos) {
        PedidoRespuesta pedido = servicio.crear(datos);
        // Devuelve 201 Created con la cabecera Location apuntando al recurso recién creado
        return ResponseEntity.created(URI.create("/pedidos/" + pedido.id())).body(pedido);
    }

    @PostMapping("/lote")
    public List<PedidoRespuesta> crearVarios(@RequestBody List<CrearPedidoRequest> lote) {
        return lotes.crearVarios(lote);
    }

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
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos/lote -H 'Content-Type: application/json' -d '[{"cliente":"Marta Díaz","direccion":"Calle 26 # 68-35","valor":22000},{"cliente":"Pedro Ruiz","direccion":"Carrera 15 # 93-60","valor":30000}]'
[{"id":27,"cliente":"Marta Díaz","direccion":"Calle 26 # 68-35","valor":22000,"estado":"CREADO","creadoEn":"2026-12-09T00:16:20","conductor":null},{"id":28,"cliente":"Pedro Ruiz","direccion":"Carrera 15 # 93-60","valor":30000,"estado":"CREADO","creadoEn":"2026-12-09T00:16:20","conductor":null}]
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:16:20.137-05:00  INFO 24190 --- [reparto-api] [nio-8080-exec-1] co.reparto.api.aop.MedirTiempoAspect     : PedidoService.crear(..) tardó 39 ms
2026-12-09T00:16:20.141-05:00  INFO 24190 --- [reparto-api] [nio-8080-exec-1] co.reparto.api.aop.MedirTiempoAspect     : PedidoService.crear(..) tardó 3 ms
2026-12-09T00:16:20.150-05:00  INFO 24190 --- [reparto-api] [nio-8080-exec-1] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Marta Díaz: recibimos tu pedido 27
2026-12-09T00:16:20.150-05:00  INFO 24190 --- [reparto-api] [nio-8080-exec-1] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Pedro Ruiz: recibimos tu pedido 28
```

Ahora cada `crear` del lote pasa por el proxy: dos líneas `tardó`, una por pedido. El `@Transactional` de `crearVarios` sigue envolviendo los dos pedidos en una sola transacción: `crear` se une a ella.

**Ejemplo 3 · La prueba del controlador**

`PedidoControllerTest` (capítulo 5) usa `@WebMvcTest`, que solo crea el controlador y los mocks que le declares. Ahora el controlador pide un `PedidoLoteService` que nadie crea:

```salida
$ ./gradlew test --tests PedidoControllerTest
PedidoControllerTest > unPedidoQueNoExisteResponde404() FAILED
            org.springframework.beans.factory.NoSuchBeanDefinitionException: No qualifying bean of type 'co.reparto.api.pedido.PedidoLoteService' available: expected at least 1 bean which qualifies as autowire candidate. Dependency annotations: {}
PedidoControllerTest > devuelveUnPedidoComoJson() FAILED
PedidoControllerTest > sinCredencialesResponde401() FAILED
PedidoControllerTest > unOperadorNoPuedeBorrarPedidos() FAILED
PedidoControllerTest > rechazaUnPedidoSinCliente() FAILED
PedidoControllerTest > unPedidoValidoLlegaAlServicio() FAILED
> Task :test FAILED
6 tests completed, 6 failed
BUILD FAILED in 8s
```

Se arregla con un mock más en la prueba:

`src/test/java/co/reparto/api/pedido/PedidoControllerTest.java`

<details>
<summary>Red de seguridad: ver código completo (95 líneas)</summary>

```java
package co.reparto.api.pedido;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;

import co.reparto.api.seguridad.SeguridadConfig;
import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithAnonymousUser;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@WebMvcTest(PedidoController.class)
@Import(SeguridadConfig.class)
@WithMockUser
class PedidoControllerTest {

    @Autowired
    private MockMvcTester mvc;

    @MockitoBean
    private PedidoService servicio;

    @MockitoBean
    private PedidoLoteService lotes;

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

    @Test
    @WithAnonymousUser
    void sinCredencialesResponde401() {
        assertThat(mvc.get().uri("/pedidos/1")).hasStatus(401);
    }

    @Test
    @WithMockUser(roles = "OPERADOR")
    void unOperadorNoPuedeBorrarPedidos() {
        assertThat(mvc.delete().uri("/pedidos/1")).hasStatus(403);
    }
}
```

</details>

```salida
$ ./gradlew test --tests PedidoControllerTest
BUILD SUCCESSFUL in 8s
```

#### Comprueba que funciona

1. Con el código del tema 6, crea un pedido suelto y luego el lote de Marta Díaz y Pedro Ruiz. Debes ver: una sola línea `PedidoService.crear(..) tardó`, aunque salen tres `SMS desde 00000`.
2. Mueve `crearVarios` a `PedidoLoteService`, cambia `PedidoController`, reinicia y manda el lote otra vez. Debes ver: dos líneas `PedidoService.crear(..) tardó` y los dos SMS.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El error más común: la autoinvocación salta el proxy», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** sigue saliendo una sola medición → `PedidoLoteService` no llama a `pedidos::crear` (el `PedidoService` que recibe por constructor) o el controlador sigue usando el `crearVarios` viejo. No compila → borraste `crearVarios` de `PedidoService` pero `PedidoController` aún lo llama.

### Tema 8: Tareas programadas con Quartz · Experto · 45 min

#### Explicación

`@Scheduled` basta para una tarea simple en **una** instancia. **Quartz** es un planificador completo: tareas con datos propios, que se crean, pausan o reprograman mientras la app corre, con reintentos y calendarios.

Sus tres piezas: **Job** (qué hacer), **JobDetail** (una tarea concreta con sus datos) y **Trigger** (cuándo). Por defecto guarda todo en memoria; con `spring.quartz.job-store-type=jdbc` lo guarda en la base de datos y, en modo clúster, solo una instancia ejecuta cada disparo.

#### Ejemplos

```animacion
sbx-quartz
```

**Preparación** (proyecto aparte; usa el Gradle Wrapper de tu `reparto-api`)

```bash
mkdir -p ~/spring-extra/quartz/src/main/java/demo && cd ~/spring-extra/quartz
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
    implementation("org.springframework.boot:spring-boot-starter-quartz")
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

`src/main/java/demo/Tareas.java`

```java
package demo;

import java.util.concurrent.atomic.AtomicInteger;
import org.quartz.*;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.quartz.QuartzJobBean;

@Configuration
public class Tareas {
    static final AtomicInteger EJECUCIONES = new AtomicInteger();

    public static class Resumen extends QuartzJobBean {
        @Override
        protected void executeInternal(JobExecutionContext contexto) {
            var sede = contexto.getMergedJobDataMap().getString("sede");
            System.out.println("resumen de " + sede + " #" + EJECUCIONES.incrementAndGet());
        }
    }

    @Bean
    JobDetail resumen() {
        return JobBuilder.newJob(Resumen.class).withIdentity("resumen")
            .usingJobData("sede", "Bosa").storeDurably().build();
    }

    @Bean
    Trigger cadaSegundo(JobDetail resumen) {
        return TriggerBuilder.newTrigger().forJob(resumen)
            .withSchedule(CronScheduleBuilder.cronSchedule("* * * * * ?"))
            .build();
    }
}
```

`src/test/java/demo/TareasTest.java`

```java
package demo;

import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
class TareasTest {
    @Test
    void seEjecutaSola() throws InterruptedException {
        Thread.sleep(3500);
        assertTrue(Tareas.EJECUCIONES.get() >= 2, "ejecuciones: " + Tareas.EJECUCIONES.get());
    }
}
```

```bash
./gradlew test
```

```salida
TareasTest > seEjecutaSola() PASSED

BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. La prueba espera 3,5 segundos y exige al menos dos ejecuciones.
2. **Rompe y comprueba · 3 min:** cambia la expresión por `"0 0 3 * * ?"` (las 3 a. m.): en 3 segundos no se ejecuta y la prueba falla.

**Si no ves eso:** las expresiones cron de Quartz empiezan por los **segundos** y usan `?` en uno de los dos campos de día.

## Autoevaluación del capítulo

```practica
id: sb8-scheduled
pregunta: ¿Qué anotación ejecuta un método de forma periódica (una tarea programada)?
texto: @Scheduled
texto: Scheduled
pista: Acepta fixedRate o una expresión cron.
paso: Una tarea periódica no la dispara una petición.
paso: @Scheduled la ejecuta según un intervalo o un cron.
```

```practica
id: sb8-aop
pregunta: La Programación Orientada a Aspectos (AOP) sirve para...
opciones:
- Acelerar la base de datos
- [x] Aplicar lógica transversal (logging, métricas, seguridad) sin repetirla en cada método
- Reemplazar los controladores
- Generar entidades
pista: "Transversal": cruza muchas clases.
paso: Repetir logging en cada método ensucia el código.
paso: Un aspecto lo aplica alrededor de los métodos, sin tocarlos.
```
