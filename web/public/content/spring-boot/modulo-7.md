# Módulo 7: Configuración tipada y observabilidad

**Objetivo:** leer la configuración de `reparto-api` en un record tipado y validado, y ver por dentro la aplicación encendida: su salud y su información con Actuator, sus métricas con Micrometer (incluido un contador propio) y sus logs en formato JSON.

**Punto de partida:** si vienes del capítulo 6, sigue con tu proyecto. Si empiezas aquí, descarga [`reparto-api-cap6.zip`](/starters/reparto-api-cap6.zip) (el proyecto tal como queda al final del capítulo 6, compilado y comprobado), descomprímelo con `unzip reparto-api-cap6.zip -d ~` y entra con `cd ~/reparto-api`. Necesitas JDK 25 (capítulo 0, tema 1) y Docker abierto (capítulo 3).

**Para practicar:** el proyecto `reparto-api` tal como quedó en el capítulo 6. En cada ejemplo, escribe o reemplaza los archivos que aparecen con su ruta completa, detén la aplicación con Ctrl+C, vuelve a arrancarla con `./gradlew bootRun --args='--spring.profiles.active=dev'` (el perfil `dev` del capítulo 1) y, en otra terminal, ejecuta los `curl` del ejemplo. Las rutas protegidas llevan `-u operador:operador123`: el usuario de HTTP Basic del capítulo 6. Los números de pedido y las horas serán otros en tu equipo.

**Vienes de:** [Módulo 6: Spring Security I](/curso/spring-boot/6).

**Sigues con:** [Módulo 8: AOP, eventos y tareas programadas](/curso/spring-boot/8).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 5 min

#### Explicación

Hasta el capítulo 6, `reparto-api` guarda pedidos en PostgreSQL, valida lo que recibe, tiene pruebas y está protegida. Pero los valores del negocio están metidos en el código y, cuando la aplicación está encendida, no sabes si está sana ni cuántos pedidos ha creado. En este capítulo agregas tres cosas: un record con la configuración, los endpoints de Actuator y logs que una máquina puede leer.

```mermaid
flowchart LR
    yml["application.yml"] -->|"reparto.*"| props["RepartoProperties<br/>(nuevo)"]
    props --> tarifa["TarifaController<br/>(nuevo)"]
    app["reparto-api"] --> act["/actuator/health · info · metrics<br/>(nuevo)"]
    app --> logs["logs en JSON<br/>(nuevo)"]
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class props,tarifa,act,logs nuevo
```

#### Ejemplos

```animacion
sb07-donde-estamos
```

**Ejemplo 1 · El punto de partida**

Arranca el proyecto del capítulo 6 sin cambiar nada y crea un pedido. Este es su `application.yml`; en este capítulo le agregas bloques al final y dentro de `reparto`:

`src/main/resources/application.yml`

```yaml
spring:
  application:
    name: reparto-api
  mvc:
    problemdetails:
      # Activa respuestas de error estándar RFC 9457 en toda la API
      enabled: true
  jpa:
    hibernate:
      # Exige que las tablas de Flyway coincidan con las entidades sin modificar el esquema
      ddl-auto: validate
    # Evita mantener la sesión abierta hasta el controlador para prevenir consultas ocultas
    open-in-view: false
    show-sql: true

reparto:
  jwt:
    # Secreto HS256 de desarrollo; en producción se inyecta desde el entorno
    secreto: "clave-de-desarrollo-de-reparto-api-con-32-bytes-o-mas"
  sms:
    remitente: "85432"
```

```salida
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":3,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-09T00:04:02","conductor":null}
```

La aplicación responde, pero si preguntas por su estado no hay nadie que conteste:

```salida
$ curl -si -u operador:operador123 localhost:8080/actuator | head -1
HTTP/1.1 404
```

`404`, aun con usuario y clave: todavía no existe `/actuator`. Lo agregas en el tema 4.

#### Comprueba que funciona

1. Con Docker abierto, arranca el proyecto del capítulo 6 con `./gradlew bootRun --args='--spring.profiles.active=dev'` y manda el `POST /pedidos` de Ana Gómez del Ejemplo 1. Debes ver: un JSON con `"cliente":"Ana Gómez"` que termina en `"estado":"CREADO","creadoEn":"…","conductor":null}` (tu `id` y tu hora serán otros).


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** la aplicación no arranca y habla de PostgreSQL o de Docker → Docker está cerrado; ábrelo y vuelve a arrancar. El `POST` responde `401` → la clave quedó mal escrita; es `-u operador:operador123`, el usuario del capítulo 6.

### Tema 2: @ConfigurationProperties con records · Fundamentos · 15 min

#### Explicación

**Qué es:** en una empresa de domicilios, la tabla de precios está pegada en la pared, no escrita en cada factura. Las **propiedades de configuración tipadas** (`@ConfigurationProperties`) son esa tabla: un record de Java cuyos campos Spring llena con los valores de `application.yml` que empiezan por un prefijo, como `reparto.`.

**Para qué sirve:** si la tarifa base (5000) y el valor por kilómetro (800) están escritos en el código, subirlos exige compilar y desplegar otra vez. En el record, cambias `application.yml` (o una variable de entorno) y reinicias.

**Cómo se hace:** creas el record `RepartoProperties` con `@ConfigurationProperties(prefix = "reparto")`, pones `@ConfigurationPropertiesScan` en la clase principal, escribes los valores en `application.yml` y pides el record por constructor donde lo necesites.

#### Ejemplos

```animacion
sb07-config-props
```

**Ejemplo 1 · La tarifa sale de application.yml**

Un record con dos valores, la clase principal que lo busca y un controlador que calcula la tarifa de un envío: tarifa base más kilómetros por valor del kilómetro.

`src/main/java/co/reparto/api/config/RepartoProperties.java`

```java
package co.reparto.api.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

// Agrupa propiedades bajo "reparto.*" en un record inmutable y fuertemente tipado
// Evita dispersar @Value sueltos y evita recompilar si cambian las tarifas en el YAML o entorno
@ConfigurationProperties(prefix = "reparto")
public record RepartoProperties(long tarifaBase, long valorKm) {
}
```

`src/main/java/co/reparto/api/RepartoApiApplication.java`

```java
package co.reparto.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
// Registra records @ConfigurationProperties como beans sin tener que marcar cada uno con @Component
@ConfigurationPropertiesScan
public class RepartoApiApplication {

	public static void main(String[] args) {
		// Arranca el contenedor embebido y el contexto de Spring Boot
		SpringApplication.run(RepartoApiApplication.class, args);
	}

}
```

`src/main/java/co/reparto/api/tarifa/TarifaController.java`

```java
package co.reparto.api.tarifa;

import co.reparto.api.config.RepartoProperties;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class TarifaController {

    // Inyecta la configuración tipada para poder probar el cálculo pasando valores distintos
    private final RepartoProperties propiedades;

    public TarifaController(RepartoProperties propiedades) {
        this.propiedades = propiedades;
    }

    public record Tarifa(int km, long valor) {
    }

    @GetMapping("/tarifas")
    Tarifa calcular(@RequestParam int km) {
        // Lee tarifas externalizadas para ajustar precios sin recompilar la aplicación
        long valor = propiedades.tarifaBase() + km * propiedades.valorKm();
        return new Tarifa(km, valor);
    }
}
```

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
    open-in-view: false
    show-sql: true

reparto:
  # Relaxed binding convierte kebab-case (tarifa-base) a camelCase (tarifaBase) en Java
  tarifa-base: 5000
  valor-km: 800
  jwt:
    # Mínimo 32 bytes requeridos por HS256; sobrescribir con variable de entorno en producción
    secreto: "clave-de-desarrollo-de-reparto-api-con-32-bytes-o-mas"
  sms:
    remitente: "85432"
```

```salida
$ curl -s -u operador:operador123 "localhost:8080/tarifas?km=5"
{"km":5,"valor":9000}
```

5000 + 5 × 800 = 9000. En el YAML las claves van con guiones (`tarifa-base`) y en Java en camelCase (`tarifaBase`): Spring las une solo, y a eso le llama **relaxed binding**.

**Ejemplo 2 · Un valor por defecto con @DefaultValue**

Se agrega un tercer campo, `tiempoMaximo`, de tipo `Duration`, sin escribirlo en `application.yml`. Cambian el record y el controlador.

`src/main/java/co/reparto/api/config/RepartoProperties.java` <!-- v2 -->

```java
package co.reparto.api.config;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

@ConfigurationProperties(prefix = "reparto")
public record RepartoProperties(long tarifaBase, long valorKm,
                                // Respaldo seguro si tiempo-maximo se omite en YAML; Spring convierte "45m" a Duration
                                // Evita que tiempoMaximo quede en null y falle al consultar .toMinutes()
                                @DefaultValue("45m") Duration tiempoMaximo) {
}
```

`src/main/java/co/reparto/api/tarifa/TarifaController.java` <!-- v2 -->

```java
package co.reparto.api.tarifa;

import co.reparto.api.config.RepartoProperties;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class TarifaController {

    private final RepartoProperties propiedades;

    public TarifaController(RepartoProperties propiedades) {
        this.propiedades = propiedades;
    }

    public record Tarifa(int km, long valor, long minutosMaximos) {
    }

    @GetMapping("/tarifas")
    Tarifa calcular(@RequestParam int km) {
        long valor = propiedades.tarifaBase() + km * propiedades.valorKm();
        // Convierte Duration a minutos enteros para mantener un contrato JSON simple en el cliente
        // Si el YAML omite tiempo-maximo, usa el respaldo definido con @DefaultValue
        return new Tarifa(km, valor, propiedades.tiempoMaximo().toMinutes());
    }
}
```

```salida
$ curl -s -u operador:operador123 "localhost:8080/tarifas?km=5"
{"km":5,"valor":9000,"minutosMaximos":45}
```

Como `application.yml` no dice nada de `tiempo-maximo`, Spring usó `@DefaultValue("45m")` y convirtió el texto `45m` en 45 minutos.

**Ejemplo 3 · El YAML manda sobre el valor por defecto**

Solo cambia `application.yml`: agrega `tiempo-maximo: 1h`.

`src/main/resources/application.yml` <!-- v3 -->

```yaml
spring:
  application:
    name: reparto-api
  mvc:
    problemdetails:
      enabled: true
  jpa:
    hibernate:
      # Valida al arranque que el esquema de Flyway coincida con las entidades JPA
      ddl-auto: validate
    open-in-view: false
    show-sql: true

reparto:
  tarifa-base: 5000
  valor-km: 800
  # Sobrescribe @DefaultValue("45m") desde configuración sin recompilar la aplicación
  tiempo-maximo: 1h
  jwt:
    secreto: "clave-de-desarrollo-de-reparto-api-con-32-bytes-o-mas"
  sms:
    remitente: "85432"
```

```salida
$ curl -s -u operador:operador123 "localhost:8080/tarifas?km=5"
{"km":5,"valor":9000,"minutosMaximos":60}
```

Ahora el tiempo máximo es 60 minutos. No compilaste nada distinto: cambió la configuración. Lo mismo lograrías sin tocar el archivo, con la variable de entorno `REPARTO_TIEMPOMAXIMO=1h`.

#### Comprueba que funciona

1. Guarda `RepartoProperties.java`, `RepartoApiApplication.java`, `TarifaController.java` y el `application.yml` del Ejemplo 1, reinicia y ejecuta `curl -s -u operador:operador123 "localhost:8080/tarifas?km=5"`. Debes ver: `{"km":5,"valor":9000}`.
2. Agrega el campo `tiempoMaximo` con `@DefaultValue("45m")` (Ejemplo 2), reinicia y repite el `curl`. Debes ver: `{"km":5,"valor":9000,"minutosMaximos":45}`.
3. Escribe `tiempo-maximo: 1h` dentro de `reparto` en `application.yml`, reinicia y repite. Debes ver: `{"km":5,"valor":9000,"minutosMaximos":60}`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «@ConfigurationProperties con records», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** la aplicación no arranca porque no encuentra un bean `RepartoProperties` → falta `@ConfigurationPropertiesScan` en la clase principal. Sigue saliendo `45` → no reiniciaste (el YAML se lee al arrancar) o `tiempo-maximo` quedó fuera de `reparto:` por la sangría; debe ir dos espacios a la derecha, como `tarifa-base`.

### Tema 3: Validar la configuración con @Validated · Fundamentos · 10 min

#### Explicación

**Qué es:** antes de abrir el local, el administrador revisa que la tabla de precios no tenga un error de digitación. **`@Validated`** sobre el record de propiedades hace esa revisión al arrancar: aplica las mismas anotaciones de Bean Validation del capítulo 2 (`@Min`, `@NotBlank`…) a los valores de la configuración.

**Para qué sirve:** si alguien escribe `tarifa-base: 500` en vez de `5000`, sin validación Reparto cobraría mal cada envío hasta que alguien se diera cuenta. Con validación, la aplicación **no arranca** y te dice qué propiedad está mal, con su línea.

**Cómo se hace:** pones `@Validated` en el record y una anotación en cada campo (`@Min(1000)`, `@Min(1)`), arrancas con un valor malo para ver el error y lo corriges.

#### Ejemplos

```animacion
sb07-validated
```

**Ejemplo 1 · Una tarifa base de 500 no deja arrancar**

El record gana `@Validated` y dos reglas. En `application.yml`, alguien escribió `500`.

`src/main/java/co/reparto/api/config/RepartoProperties.java` <!-- v3 -->

```java
package co.reparto.api.config;

import jakarta.validation.constraints.Min;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;
import org.springframework.validation.annotation.Validated;

// Falla rápido al arrancar (fail-fast) si alguna propiedad de configuración es inválida o falta
@Validated
@ConfigurationProperties(prefix = "reparto")
// Impide cobrar tarifas erróneas o nulas por errores de digitación en YAML o variables de entorno
public record RepartoProperties(@Min(1000) long tarifaBase, @Min(1) long valorKm,
                                @DefaultValue("45m") Duration tiempoMaximo) {
}
```

`src/main/resources/application.yml` <!-- v4 -->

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
    open-in-view: false
    show-sql: true

reparto:
  # Valor erróneo intencional (< 1000) para probar que @Validated detiene el arranque
  tarifa-base: 500
  valor-km: 800
  tiempo-maximo: 1h
  jwt:
    # Clave de desarrollo; debe reemplazarse por variable de entorno en producción
    secreto: "clave-de-desarrollo-de-reparto-api-con-32-bytes-o-mas"
  sms:
    remitente: "85432"
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
APPLICATION FAILED TO START
***************************

Description:

Binding to target co.reparto.api.config.RepartoProperties failed:

    Property: reparto.tarifaBase
    Value: "500"
    Origin: class path resource [application.yml] - 14:16
    Reason: must be greater than or equal to 1000


Action:

Update your application's configuration
```

El mensaje dice la propiedad (`reparto.tarifaBase`), el valor (`"500"`), el archivo con su línea y columna (`Origin`) y la regla rota. El texto de la regla sale en inglés porque viene de Hibernate Validator.

**Ejemplo 2 · Una propiedad que falta**

Ahora `application.yml` tiene la tarifa bien, pero se borró `valor-km`.

`src/main/resources/application.yml` <!-- v5 -->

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
    open-in-view: false
    show-sql: true

reparto:
  tarifa-base: 5000
  # Se omite valor-km a propósito: el primitivo long vale 0 y @Min(1) impide arrancar sin él
  tiempo-maximo: 1h
  jwt:
    # Secreto simétrico solo para entorno local
    secreto: "clave-de-desarrollo-de-reparto-api-con-32-bytes-o-mas"
  sms:
    remitente: "85432"
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
APPLICATION FAILED TO START
***************************

Description:

Binding to target co.reparto.api.config.RepartoProperties failed:

    Property: reparto.valorKm
    Value: "0"
    Reason: must be greater than or equal to 1


Action:

Update your application's configuration
```

Un `long` que nadie llena vale `0`, y `@Min(1)` lo atrapa. Sin la regla, todos los envíos costarían solo la tarifa base.

**Ejemplo 3 · Con los valores correctos arranca**

`src/main/resources/application.yml` <!-- v6 -->

```yaml
spring:
  application:
    name: reparto-api
  mvc:
    problemdetails:
      enabled: true
  jpa:
    hibernate:
      # Protege el esquema verificando contra Flyway sin alterarlo
      ddl-auto: validate
    open-in-view: false
    show-sql: true

reparto:
  # Valores válidos que satisfacen @Min(1000) y @Min(1) en RepartoProperties
  tarifa-base: 5000
  valor-km: 800
  tiempo-maximo: 1h
  jwt:
    secreto: "clave-de-desarrollo-de-reparto-api-con-32-bytes-o-mas"
  sms:
    remitente: "85432"
```

```salida
$ curl -s -u operador:operador123 "localhost:8080/tarifas?km=5"
{"km":5,"valor":9000,"minutosMaximos":60}
```

Las reglas siguen ahí; simplemente se cumplen.

#### Comprueba que funciona

1. Agrega `@Validated` y las dos reglas `@Min` al record, escribe `tarifa-base: 500` y arranca. Debes ver: `APPLICATION FAILED TO START` con `Property: reparto.tarifaBase`, `Value: "500"` y `Reason: must be greater than or equal to 1000`.
2. Pon la tarifa bien, borra la línea `valor-km` y arranca. Debes ver: `Property: reparto.valorKm`, `Value: "0"` y `Reason: must be greater than or equal to 1`.
3. **Rompe y comprueba · 2 min:** escribe `tiempo-maximo: una-hora` en `application.yml` y arranca la aplicación; el enlace de `RepartoProperties` fallará con `APPLICATION FAILED TO START` y `Failed to convert from type [java.lang.String] to type [java.time.Duration]` al no poder interpretar ese texto como duración. Restaura `tiempo-maximo: 1h` y arranca de nuevo.

**Si no ves eso:** con `500` la aplicación arranca igual → falta `@Validated` en el record, o importaste `Validated` de otro paquete; debe ser `org.springframework.validation.annotation.Validated`. Las reglas no se aplican → `@Min` debe venir de `jakarta.validation.constraints.Min`.

### Tema 4: Spring Boot Actuator: /actuator/health e /actuator/info · Fundamentos · 20 min

#### Explicación

**Qué es:** un carro tiene tablero: velocidad, gasolina y luces de alerta, sin abrir el motor. **Spring Boot Actuator** le pone ese tablero a la aplicación: endpoints HTTP bajo `/actuator` que dicen si está sana (`/actuator/health`), qué es (`/actuator/info`) y mucho más.

**Para qué sirve:** cuando `reparto-api` corre en un servidor, el sistema que la vigila (Docker, Kubernetes o un balanceador) pregunta cada pocos segundos a `/actuator/health`. Si PostgreSQL se cae, la respuesta pasa a `DOWN` y el vigilante deja de mandarle pedidos.

**Cómo se hace:** agregas `spring-boot-starter-actuator`, abres `/actuator/health` e `/actuator/info` en `SeguridadConfig` (el vigilante no tiene usuario), muestras los detalles solo a quien inicia sesión (`show-details: when-authorized`) y expones `info` con `management.endpoints.web.exposure.include`.

#### Ejemplos

```animacion
sb07-actuator
```

**Ejemplo 1 · Agregar Actuator**

Solo cambia `build.gradle.kts`: una línea nueva en `dependencies`.

`build.gradle.kts`

<details>
<summary>Red de seguridad: ver código completo (49 líneas)</summary>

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
	// Expone endpoints operativos (/actuator/health, /metrics, etc.) para monitoreo en producción
	implementation("org.springframework.boot:spring-boot-starter-actuator")
	implementation("org.springframework.boot:spring-boot-starter-data-jpa")
	implementation("org.springframework.boot:spring-boot-starter-flyway")
	implementation("org.springframework.boot:spring-boot-starter-jdbc")
	implementation("org.springframework.boot:spring-boot-starter-security")
	implementation("org.springframework.boot:spring-boot-starter-security-oauth2-resource-server")
	implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	implementation("org.flywaydb:flyway-database-postgresql")
	// Solo aplica en entorno local; en pruebas lo sustituye Testcontainers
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

tasks.withType<Test> {
	useJUnitPlatform()
	testLogging {
		events("passed", "failed")
		exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL
	}
}
```

</details>

```salida
$ curl -si localhost:8080/actuator/health
HTTP/1.1 401 
Vary: Origin
Vary: Access-Control-Request-Method
Vary: Access-Control-Request-Headers
WWW-Authenticate: Basic realm="Realm", charset="UTF-8"
X-Content-Type-Options: nosniff
X-XSS-Protection: 0
Cache-Control: no-cache, no-store, max-age=0, must-revalidate
Pragma: no-cache
Expires: 0
X-Frame-Options: DENY
Content-Length: 0
Date: Wed, 09 Dec 2026 05:06:18 GMT
```

Actuator ya está, pero Spring Security del capítulo 6 protege todo lo que no esté permitido: `401 Unauthorized`. Un vigilante como Kubernetes no manda usuario y clave.

**Ejemplo 2 · Abrir health e info en SeguridadConfig**

Solo cambia una línea de `SeguridadConfig.java`: el primer `requestMatchers`.

`src/main/java/co/reparto/api/seguridad/SeguridadConfig.java`

<details>
<summary>Red de seguridad: ver código completo (105 líneas)</summary>

```java
package co.reparto.api.seguridad;

import static org.springframework.security.config.Customizer.withDefaults;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.nio.charset.StandardCharsets;
import java.util.List;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
public class SeguridadConfig {

    private final SecretKey llave;

    public SeguridadConfig(@Value("${reparto.jwt.secreto}") String secreto) {
        this.llave = new SecretKeySpec(secreto.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
    }

    @Bean
    public SecurityFilterChain filtros(HttpSecurity http) throws Exception {
        http
                .authorizeHttpRequests(reglas -> reglas
                        .requestMatchers("/hola", "/actuator/health", "/actuator/info").permitAll()
                        .requestMatchers(HttpMethod.POST, "/conductores").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/pedidos/**").hasRole("ADMIN")
                        .anyRequest().authenticated())
                .httpBasic(withDefaults())
                .cors(withDefaults())
                .oauth2ResourceServer(recurso -> recurso.jwt(jwt -> jwt.jwtAuthenticationConverter(rolesDelToken())))
                .csrf(csrf -> csrf.disable())
                .sessionManagement(sesion -> sesion.sessionCreationPolicy(SessionCreationPolicy.STATELESS));
        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration permitido = new CorsConfiguration();
        permitido.setAllowedOrigins(List.of("http://localhost:4200"));
        permitido.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE"));
        permitido.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        UrlBasedCorsConfigurationSource fuente = new UrlBasedCorsConfigurationSource();
        fuente.registerCorsConfiguration("/**", permitido);
        return fuente;
    }

    @Bean
    public JwtEncoder jwtEncoder() {
        return new NimbusJwtEncoder(new ImmutableSecret<>(llave));
    }

    @Bean
    public JwtDecoder jwtDecoder() {
        return NimbusJwtDecoder.withSecretKey(llave).macAlgorithm(MacAlgorithm.HS256).build();
    }

    private JwtAuthenticationConverter rolesDelToken() {
        JwtGrantedAuthoritiesConverter roles = new JwtGrantedAuthoritiesConverter();
        roles.setAuthoritiesClaimName("roles");
        roles.setAuthorityPrefix("ROLE_");
        JwtAuthenticationConverter convertidor = new JwtAuthenticationConverter();
        convertidor.setJwtGrantedAuthoritiesConverter(roles);
        return convertidor;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public UserDetailsService usuarios(PasswordEncoder encoder) {
        return new InMemoryUserDetailsManager(
                User.withUsername("operador")
                        .password(encoder.encode("operador123"))
                        .roles("OPERADOR")
                        .build(),
                User.withUsername("admin")
                        .password(encoder.encode("admin123"))
                        .roles("ADMIN", "OPERADOR")
                        .build());
    }
}
```

</details>

```salida
$ curl -s localhost:8080/actuator/health
{"groups":["liveness","readiness"],"status":"UP"}
$ curl -si localhost:8080/actuator/info
HTTP/1.1 404 
Vary: Origin
Vary: Access-Control-Request-Method
Vary: Access-Control-Request-Headers
X-Content-Type-Options: nosniff
X-XSS-Protection: 0
Cache-Control: no-cache, no-store, max-age=0, must-revalidate
Pragma: no-cache
Expires: 0
X-Frame-Options: DENY
Content-Type: application/problem+json
Transfer-Encoding: chunked
Date: Wed, 09 Dec 2026 05:06:37 GMT

{"detail":"No static resource actuator/info.","status":404,"title":"Not Found"}
```

`/actuator/health` responde `UP` sin usuario. `/actuator/info` ya pasa la seguridad, pero responde `404`: por seguridad, Spring Boot expone en la web solo `health`. Lo arreglas en el ejemplo 4.

**Ejemplo 3 · Los detalles, solo para quien inicia sesión**

Solo cambia `application.yml`: al final, el bloque `management`.

`src/main/resources/application.yml` <!-- v7 -->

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

management:
  endpoint:
    health:
      # Oculta detalles internos (BD, disco, rutas) a peticiones anónimas por seguridad
      # Quien se autentica sí ve el desglose para diagnosticar fallos
      show-details: when-authorized
```

```salida
$ curl -s localhost:8080/actuator/health
{"groups":["liveness","readiness"],"status":"UP"}
$ curl -s -u operador:operador123 localhost:8080/actuator/health
{"components":{"db":{"details":{"database":"PostgreSQL","validationQuery":"isValid()"},"status":"UP"},"diskSpace":{"details":{"total":270553174016,"free":5777039360,"threshold":10485760,"path":"~/reparto-api/.","exists":true},"status":"UP"},"livenessState":{"status":"UP"},"ping":{"status":"UP"},"readinessState":{"status":"UP"},"ssl":{"details":{"expiringChains":[],"invalidChains":[],"validChains":[]},"status":"UP"}},"groups":["liveness","readiness"],"status":"UP"}
```

Sin usuario, solo el estado general. Con `-u`, cada pieza que Spring revisa: `db` (PostgreSQL contesta), `diskSpace`, `ping`, `livenessState` y `readinessState`. Si una sola está `DOWN`, el `status` general es `DOWN`.

**Ejemplo 4 · /actuator/info con datos de la aplicación y del build**

Cambian dos archivos. En `application.yml`, el bloque `info.app` y la exposición de `info`; en `build.gradle.kts`, el bloque `springBoot { buildInfo() }`, que genera la versión y la hora del build.

`src/main/resources/application.yml` <!-- v8 -->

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
      show-details: when-authorized
  endpoints:
    web:
      exposure:
        # Expone solo lo necesario en HTTP; por defecto Spring Boot oculta todo salvo health
        include: health,info
  info:
    env:
      # Desactivado por defecto para no filtrar variables; aquí habilita leer info.* del YAML
      enabled: true
```

`build.gradle.kts` <!-- v2 -->

<details>
<summary>Red de seguridad: ver código completo (53 líneas)</summary>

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
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

springBoot {
	// Genera META-INF/build-info.properties para identificar qué versión exacta corre en /actuator/info
	buildInfo()
}

tasks.withType<Test> {
	useJUnitPlatform()
	testLogging {
		events("passed", "failed")
		// Ayuda a diagnosticar errores de pruebas mostrando la traza completa en consola
		exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL
	}
}
```

</details>

```salida
$ curl -s localhost:8080/actuator/info
{"app":{"nombre":"Reparto API","descripcion":"Pedidos de la empresa de domicilios"},"build":{"artifact":"reparto-api","name":"reparto-api","time":"2026-12-09T05:07:06.844Z","version":"0.0.1-SNAPSHOT","group":"co.reparto"}}
```

`app` sale de `application.yml` (por `management.info.env.enabled`) y `build` del archivo que generó `buildInfo()`. Así sabes qué versión exacta está corriendo en cada servidor.

#### Comprueba que funciona

1. Agrega `spring-boot-starter-actuator` a `build.gradle.kts`, reinicia y ejecuta `curl -si localhost:8080/actuator/health`. Debes ver: `HTTP/1.1 401` y `WWW-Authenticate: Basic realm="Realm", charset="UTF-8"`.

2. Con el `info` expuesto y `springBoot { buildInfo() }`, reinicia y ejecuta `curl -s localhost:8080/actuator/info`. Debes ver: `{"app":{"nombre":"Reparto API","descripcion":"Pedidos de la empresa de domicilios"},"build":{"artifact":"reparto-api"` (la hora del build será otra).


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Spring Boot Actuator: /actuator/health e /actuator/info», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `/actuator/health` sigue en `401` → no reiniciaste, o la ruta en `requestMatchers` quedó mal escrita. `/actuator/info` responde `404` → falta `info` en `management.endpoints.web.exposure.include`. El `status` sale `DOWN` → PostgreSQL está apagado; abre Docker y reinicia.

### Tema 5: Métricas con Micrometer · Aplicación · 15 min

#### Explicación

**Qué es:** el contador de un torniquete del TransMilenio dice cuántas personas han pasado, sin que nadie las cuente a mano. **Micrometer** es la librería de métricas de Spring Boot: mide solo cuántas peticiones llegan, cuánto tardan y cuánta memoria se usa, y te deja crear tus propios contadores (`Counter`).

**Para qué sirve:** a la gerencia de Reparto le importa cuántos pedidos se crean por hora. Con un contador `reparto.pedidos.creados`, ese número queda en `/actuator/metrics` (y de ahí en un tablero como Grafana), sin escribir consultas a la base de datos.

**Cómo se hace:** expones `metrics`, consultas `/actuator/metrics/http.server.requests` filtrando con `tag`, y en `PedidoService` registras un `Counter` con el `MeterRegistry` que Spring te inyecta y lo incrementas al crear.

#### Ejemplos

```animacion
sb07-metricas
```

**Ejemplo 1 · Las métricas que ya existen**

Solo cambia `application.yml`: `metrics` se suma a la lista de `include`.

`src/main/resources/application.yml` <!-- v9 -->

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
      # Protege detalles internos exigiendo autenticación
      show-details: when-authorized
  endpoints:
    web:
      exposure:
        # Suma metrics para consultar contadores HTTP y métricas propias vía HTTP
        include: health,info,metrics
  info:
    env:
      enabled: true
```

```salida
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":4,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-09T00:07:43","conductor":null}
$ curl -s -u operador:operador123 localhost:8080/actuator/metrics | head -c 300; echo
{"names":["application.ready.time","application.started.time","disk.free","disk.total","executor.active","executor.completed","executor.pool.core","executor.pool.max","executor.pool.size","executor.queue.remaining","executor.queued","hikaricp.connections","hikaricp.connections.acquire","hikaricp.con
$ curl -s -u operador:operador123 "localhost:8080/actuator/metrics/http.server.requests?tag=uri:/pedidos&tag=method:POST"
{"availableTags":[{"tag":"exception","values":["none"]},{"tag":"error","values":["none"]},{"tag":"outcome","values":["SUCCESS"]},{"tag":"status","values":["201"]}],"baseUnit":"seconds","measurements":[{"statistic":"COUNT","value":1.0},{"statistic":"TOTAL_TIME","value":0.302616559},{"statistic":"MAX","value":0.302616559}],"name":"http.server.requests"}
```

`/actuator/metrics` lista los nombres (aquí cortados a 300 caracteres con `head -c`). `http.server.requests`, con los filtros `tag=uri:/pedidos` y `tag=method:POST`, dice que hubo 1 petición, que respondió `201` y cuántos segundos tardó (`TOTAL_TIME`).

**Ejemplo 2 · Un contador propio: reparto.pedidos.creados**

Solo cambia `PedidoService.java` (el del capítulo 6): recibe el `MeterRegistry`, crea el contador en el constructor y lo incrementa después de guardar.

`src/main/java/co/reparto/api/pedido/PedidoService.java`

<details>
<summary>Red de seguridad: ver código completo (104 líneas)</summary>

```java
package co.reparto.api.pedido;

import co.reparto.api.conductor.Conductor;
import co.reparto.api.conductor.ConductorRepository;
import co.reparto.api.notificacion.Notificador;
import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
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
@Transactional(readOnly = true)
public class PedidoService {

    private final PedidoRepository repositorio;
    private final ConductorRepository conductores;
    private final Notificador notificador;
    private final Clock reloj;
    private final Counter pedidosCreados;

    public PedidoService(PedidoRepository repositorio, ConductorRepository conductores,
            @Qualifier("notificadorSms") Notificador notificador, Clock reloj,
            MeterRegistry registro) {
        this.repositorio = repositorio;
        this.conductores = conductores;
        this.notificador = notificador;
        this.reloj = reloj;
        // Registra el contador una sola vez en el constructor para reutilizar la misma instancia
        this.pedidosCreados = Counter.builder("reparto.pedidos.creados")
                .description("Pedidos creados desde que arrancó la aplicación")
                .register(registro);
    }

    @Transactional
    public PedidoRespuesta crear(CrearPedidoRequest datos) {
        LocalDateTime ahora = LocalDateTime.now(reloj).truncatedTo(ChronoUnit.SECONDS);
        Pedido pedido = repositorio.save(new Pedido(datos.cliente(), datos.direccion(), datos.valor(), ahora));
        // Incrementa solo después de save() para no contar intentos que fallen antes de persistir
        pedidosCreados.increment();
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

```salida
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":5,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-09T00:08:01","conductor":null}
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000}'
{"id":6,"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000,"estado":"CREADO","creadoEn":"2026-12-09T00:08:01","conductor":null}
$ curl -s -u operador:operador123 localhost:8080/actuator/metrics/reparto.pedidos.creados
{"availableTags":[],"description":"Pedidos creados desde que arrancó la aplicación","measurements":[{"statistic":"COUNT","value":2.0}],"name":"reparto.pedidos.creados"}
```

Dos pedidos, `COUNT` 2.0. El contador vive en memoria: al reiniciar la aplicación vuelve a cero. Guardar la historia es trabajo del sistema que lee las métricas, no de la aplicación.

#### Comprueba que funciona

1. Agrega `metrics` a `include`, reinicia, crea un pedido y ejecuta `curl -s -u operador:operador123 "localhost:8080/actuator/metrics/http.server.requests?tag=uri:/pedidos&tag=method:POST"`. Debes ver: `{"tag":"status","values":["201"]}` y `{"statistic":"COUNT","value":1.0}`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Métricas con Micrometer», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `/actuator/metrics` responde `404` → falta `metrics` en la lista `include`, o no reiniciaste. El `COUNT` es mayor → ya habías creado pedidos desde el último arranque; el contador vive en memoria, así que reinicia y repite solo los dos `POST`.

### Tema 6: Logs estructurados (logging.structured.format.console) · Aplicación · 10 min

#### Explicación

**Qué es:** una nota escrita a mano la entiende una persona; un formulario con casillas lo entiende también una máquina. Un **log estructurado** es el formulario: cada línea del log es un objeto JSON con campos fijos (`@timestamp`, `log.level`, `message`…) en vez de una frase.

**Para qué sirve:** cuando `reparto-api` corre en varios servidores, los logs se juntan en una herramienta (Elasticsearch, Loki) que busca por campos: «todos los logs del pedido 7». Con texto libre esa búsqueda falla; con JSON es exacta.

**Cómo se hace:** escribes un log normal con SLF4J, cambias el formato con `logging.structured.format.console: ecs` y agregas campos propios con `log.atInfo().addKeyValue(...)`.

#### Ejemplos

```animacion
sb07-logs
```

**Ejemplo 1 · Un log de texto normal**

`PedidoService.java` gana un `Logger` y una línea después de incrementar el contador.

`src/main/java/co/reparto/api/pedido/PedidoService.java` <!-- v2 -->

<details>
<summary>Red de seguridad: ver código completo (109 líneas)</summary>

```java
package co.reparto.api.pedido;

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
@Transactional(readOnly = true)
public class PedidoService {

    // Usa la fachada SLF4J para permitir cambiar formato o backend de logs desde configuración
    private static final Logger log = LoggerFactory.getLogger(PedidoService.class);

    private final PedidoRepository repositorio;
    private final ConductorRepository conductores;
    private final Notificador notificador;
    private final Clock reloj;
    private final Counter pedidosCreados;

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

    @Transactional
    public PedidoRespuesta crear(CrearPedidoRequest datos) {
        LocalDateTime ahora = LocalDateTime.now(reloj).truncatedTo(ChronoUnit.SECONDS);
        Pedido pedido = repositorio.save(new Pedido(datos.cliente(), datos.direccion(), datos.valor(), ahora));
        pedidosCreados.increment();
        // Placeholders {} evitan concatenar cadenas cuando el nivel INFO está desactivado
        log.info("Pedido {} creado para {}", pedido.getId(), pedido.getCliente());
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

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:08:17.923-05:00  INFO 4336 --- [reparto-api] [nio-8080-exec-1] co.reparto.api.pedido.PedidoService      : Pedido 7 creado para Ana Gómez
2026-12-09T00:08:17.923-05:00  INFO 4336 --- [reparto-api] [nio-8080-exec-1] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 7
```

Una línea de texto: fecha, nivel, PID, nombre de la aplicación, hilo, clase y el mensaje. Debajo, el SMS que `PedidoService` ya enviaba desde el capítulo 1.

**Ejemplo 2 · El mismo log en JSON (formato ECS)**

Solo cambia `application.yml`: al final, el bloque `logging`.

`src/main/resources/application.yml` <!-- v10 -->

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
      show-details: when-authorized
  endpoints:
    web:
      exposure:
        # Limita la superficie HTTP expuesta a los endpoints operativos necesarios
        include: health,info,metrics
  info:
    env:
      enabled: true

logging:
  structured:
    format:
      # Emite logs en JSON (Elastic Common Schema) para indexarlos y filtrarlos por campo
      console: ecs
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
{"@timestamp":"2026-12-09T05:08:33.910613486Z","log":{"level":"INFO","logger":"co.reparto.api.pedido.PedidoService"},"process":{"pid":5202,"thread":{"name":"http-nio-8080-exec-1"}},"service":{"name":"reparto-api"},"message":"Pedido 8 creado para Ana Gómez","ecs":{"version":"8.11"}}
```

Ahora cada log es un objeto JSON en el formato **ECS** (Elastic Common Schema). Spring Boot trae también `logstash` y `gelf`. El mensaje sigue igual; lo que cambió es la forma.

**Ejemplo 3 · Campos propios con addKeyValue**

Solo cambia el log en `PedidoService.java`: en vez de meter el id dentro del texto, lo manda como campo.

`src/main/java/co/reparto/api/pedido/PedidoService.java` <!-- v3 -->

<details>
<summary>Red de seguridad: ver código completo (112 líneas)</summary>

```java
package co.reparto.api.pedido;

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
@Transactional(readOnly = true)
public class PedidoService {

    private static final Logger log = LoggerFactory.getLogger(PedidoService.class);

    private final PedidoRepository repositorio;
    private final ConductorRepository conductores;
    private final Notificador notificador;
    private final Clock reloj;
    private final Counter pedidosCreados;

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

    @Transactional
    public PedidoRespuesta crear(CrearPedidoRequest datos) {
        LocalDateTime ahora = LocalDateTime.now(reloj).truncatedTo(ChronoUnit.SECONDS);
        Pedido pedido = repositorio.save(new Pedido(datos.cliente(), datos.direccion(), datos.valor(), ahora));
        pedidosCreados.increment();
        // API fluida de SLF4J 2: separa atributos consultables del mensaje en JSON estructurado
        // Permite filtrar por pedidoId en agregadores como Elastic o Loki sin parsear texto libre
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

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
{"@timestamp":"2026-12-09T05:08:50.016755788Z","log":{"level":"INFO","logger":"co.reparto.api.pedido.PedidoService"},"process":{"pid":6096,"thread":{"name":"http-nio-8080-exec-1"}},"service":{"name":"reparto-api"},"message":"Pedido creado","pedidoId":9,"cliente":"Ana Gómez","ecs":{"version":"8.11"}}
```

`"pedidoId"` y `"cliente"` son campos del JSON. Una herramienta de logs ya puede filtrar por `pedidoId` sin adivinar dónde está el número dentro de la frase.

**Ejemplo 4 · El formato se elige al arrancar**

En tu computador, el texto se lee mejor; en el servidor conviene el JSON. Saca el bloque `logging` de `application.yml` (vuelve el texto) y pide el JSON solo cuando lo necesites, con una variable de entorno.

`src/main/resources/application.yml` <!-- v11 -->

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

# Sin bloque logging.structured aquí: mantiene texto legible en local y activa ECS por entorno en servidor
management:
  endpoint:
    health:
      show-details: when-authorized
  endpoints:
    web:
      exposure:
        include: health,info,metrics
  info:
    env:
      # Permite exponer las propiedades bajo info.* en /actuator/info
      enabled: true
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:09:06.001-05:00  INFO 6971 --- [reparto-api] [nio-8080-exec-1] co.reparto.api.pedido.PedidoService      : Pedido creado
```

```salida
$ LOGGING_STRUCTURED_FORMAT_CONSOLE=ecs ./gradlew bootRun --args='--spring.profiles.active=dev'
{"@timestamp":"2026-12-09T05:09:21.953931906Z","log":{"level":"INFO","logger":"co.reparto.api.pedido.PedidoService"},"process":{"pid":7833,"thread":{"name":"http-nio-8080-exec-1"}},"service":{"name":"reparto-api"},"message":"Pedido creado","pedidoId":11,"cliente":"Ana Gómez","ecs":{"version":"8.11"}}
```

Sin la variable, el log es texto y dice solo `Pedido creado`: los campos de `addKeyValue` no salen en el formato de texto, solo en los formatos estructurados. Con `LOGGING_STRUCTURED_FORMAT_CONSOLE=ecs`, el mismo código escribe JSON con `pedidoId` y `cliente`. En el resto del curso los logs se muestran en texto.

#### Comprueba que funciona

1. Agrega el bloque `logging` con `format.console: ecs`, reinicia y crea otro pedido. Debes ver: una línea que empieza con `{"@timestamp":` y trae `"message":"Pedido 8 creado para Ana Gómez"`.

2. Quita el bloque `logging`, arranca con `LOGGING_STRUCTURED_FORMAT_CONSOLE=ecs ./gradlew bootRun --args='--spring.profiles.active=dev'` y crea un pedido. Debes ver: el JSON con `"pedidoId"`; sin la variable, solo el texto `: Pedido creado`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Logs estructurados (logging.structured.format.console)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** sigue saliendo texto en el paso 1 → no reiniciaste, o `structured` quedó mal sangrado debajo de `logging:`. En el paso 2 sale JSON aun sin la variable → la dejaste con `export` en esa terminal; abre una nueva.

### Tema 7: El error más común: el endpoint de Actuator no está expuesto · Aplicación · 10 min

#### Explicación

**Qué es:** el tablero del carro tiene el indicador, pero si está tapado con cinta no lo ves. Un endpoint de Actuator puede existir y estar **activo** (enabled) pero **no expuesto** (exposed) por HTTP; entonces la respuesta es `404 Not Found`, como si no existiera.

**Para qué sirve:** reconocerlo evita buscar el problema donde no está (no es Spring Security: con usuario y clave también da `404`). El endpoint `loggers`, que cambia el nivel de los logs sin reiniciar, es útil para investigar un error de Reparto en producción, pero no sale en la web hasta que lo expones.

**Cómo se hace:** si `/actuator/<algo>` responde `404`, mira `/actuator` (la lista de lo expuesto) y agrega el nombre en `management.endpoints.web.exposure.include`.

#### Ejemplos

```animacion
sb07-error-expuesto
```

**Ejemplo 1 · /actuator/loggers responde 404**

Con el código del tema 6, pide el nivel de log del paquete `co.reparto.api`:

```salida
$ curl -si -u operador:operador123 localhost:8080/actuator/loggers/co.reparto.api
HTTP/1.1 404 
Vary: Origin
Vary: Access-Control-Request-Method
Vary: Access-Control-Request-Headers
Content-Disposition: inline;filename=f.txt
X-Content-Type-Options: nosniff
X-XSS-Protection: 0
Cache-Control: no-cache, no-store, max-age=0, must-revalidate
Pragma: no-cache
Expires: 0
X-Frame-Options: DENY
Content-Type: application/problem+json
Transfer-Encoding: chunked
Date: Wed, 09 Dec 2026 05:09:37 GMT

{"detail":"No static resource actuator/loggers/co.reparto.api.","status":404,"title":"Not Found"}
```

`404`, el mismo que para una ruta que no existe. Pero `loggers` sí existe: falta exponerlo.

**Ejemplo 2 · Exponerlo y cambiar el nivel en caliente**

Solo cambia una línea de `application.yml`: `loggers` se suma a `include`.

`src/main/resources/application.yml` <!-- v12 -->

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
      show-details: when-authorized
  endpoints:
    web:
      exposure:
        # Expone loggers para ajustar niveles en caliente sin reiniciar el servicio
        # Requiere estar protegido tras autenticación en SeguridadConfig para evitar abusos
        include: health,info,metrics,loggers
  info:
    env:
      enabled: true
```

```salida
$ curl -s -u operador:operador123 localhost:8080/actuator/loggers/co.reparto.api
{"effectiveLevel":"INFO"}
$ curl -si -u operador:operador123 -X POST localhost:8080/actuator/loggers/co.reparto.api -H 'Content-Type: application/json' -d '{"configuredLevel":"DEBUG"}'
HTTP/1.1 204 
Vary: Origin
Vary: Access-Control-Request-Method
Vary: Access-Control-Request-Headers
X-Content-Type-Options: nosniff
X-XSS-Protection: 0
Cache-Control: no-cache, no-store, max-age=0, must-revalidate
Pragma: no-cache
Expires: 0
X-Frame-Options: DENY
Date: Wed, 09 Dec 2026 05:09:54 GMT
$ curl -s -u operador:operador123 localhost:8080/actuator/loggers/co.reparto.api
{"configuredLevel":"DEBUG","effectiveLevel":"DEBUG"}
```

Ahora responde. El primer `curl` dice que el nivel efectivo es `INFO`; el `POST` lo cambia a `DEBUG` (respuesta `204`, sin cuerpo) y el último lo confirma, sin reiniciar. Por eso `loggers` no está en la lista pública de `SeguridadConfig`: solo un usuario con sesión puede cambiar la aplicación por HTTP.

#### Comprueba que funciona

1. Con el código del tema 6, ejecuta `curl -si -u operador:operador123 localhost:8080/actuator/loggers/co.reparto.api`. Debes ver: `HTTP/1.1 404` y `"detail":"No static resource actuator/loggers/co.reparto.api."`.
2. Agrega `loggers` a `include`, reinicia y repite sin `-i`. Debes ver: `{"effectiveLevel":"INFO"}`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El error más común: el endpoint de Actuator no está expuesto», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** sigue el `404` → escribiste `logger` en vez de `loggers`, o lo pusiste fuera de `management.endpoints.web.exposure.include`. Responde `401` → olvidaste `-u operador:operador123`: `loggers` no es público en `SeguridadConfig`.

### Tema 8: Trazas con OpenTelemetry · Experto · 50 min

#### Explicación

Cuando una petición va lenta, los registros dicen qué pasó pero no **dónde se fue el tiempo**. Una **traza** es el recorrido completo de una petición, formado por **tramos** (*spans*) con su duración. **OpenTelemetry** es el estándar abierto para producirlas y enviarlas; **Jaeger** las muestra.

Spring Boot crea el tramo de cada petición solo; con `Observation` agregas los tuyos. La probabilidad `1.0` guarda todo: en producción se guarda una muestra.

#### Ejemplos

```animacion
sbx-otel
```

**Preparación** (proyecto aparte; usa el Gradle Wrapper de tu `reparto-api`)

```bash
mkdir -p ~/spring-extra/otel/src/main/java/demo && cd ~/spring-extra/otel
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
    implementation("org.springframework.boot:spring-boot-starter-opentelemetry")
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

`src/main/java/demo/PedidoController.java`

```java
package demo;

import io.micrometer.observation.Observation;
import io.micrometer.observation.ObservationRegistry;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PedidoController {
    private final ObservationRegistry registro;

    PedidoController(ObservationRegistry registro) {
        this.registro = registro;
    }

    @GetMapping("/pedidos")
    String pedidos() {
        // Un tramo propio dentro de la traza de la petición
        return Observation.createNotStarted("consultar-inventario", registro).observe(() -> {
            try {
                Thread.sleep(120);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            return "3 pedidos";
        });
    }
}
```

`src/main/resources/application.properties`

```properties
spring.application.name=tienda
management.tracing.sampling.probability=1.0
management.opentelemetry.tracing.export.otlp.endpoint=http://localhost:4318/v1/traces
management.otlp.metrics.export.enabled=false
```

```bash
docker run -d --rm --name ex-jaeger -p 16686:16686 -p 4318:4318 jaegertracing/jaeger:2.19.0
./gradlew bootRun
```

En otra terminal:

```bash
curl -s localhost:8080/pedidos
sleep 8
curl -s 'localhost:16686/api/traces?service=tienda&limit=1' | grep -oE '"operationName":"[^"]*"'
```

```salida
3 pedidos
"operationName":"http get /pedidos"
"operationName":"consultar-inventario"
```

#### Comprueba que funciona

1. Abre http://localhost:16686, elige el servicio `tienda` y mira los dos tramos: casi todo el tiempo está en `consultar-inventario`.
2. **Rompe y comprueba · 3 min:** sube el `Thread.sleep(120)` a `900`, reinicia y repite: el tramo del inventario crece y señala al culpable.

**Si no ves eso:** las trazas se envían por lotes; espera unos segundos y revisa que Jaeger siga corriendo con `docker ps`. Al terminar: `docker stop ex-jaeger`.

## Autoevaluación del capítulo

```practica
id: sb7-configprops
pregunta: Para leer un grupo de propiedades de configuración en un objeto tipado, ¿qué anotación usas?
texto: @ConfigurationProperties
texto: ConfigurationProperties
pista: Enlaza un prefijo de properties a los campos de una clase.
paso: @Value lee una propiedad suelta.
paso: @ConfigurationProperties enlaza un grupo entero a un objeto tipado.
```

```practica
id: sb7-actuator
pregunta: ¿Qué módulo expone endpoints de salud, métricas e información de la app (observabilidad)?
opciones:
- Spring Data
- [x] Spring Boot Actuator
- Spring Security
- Lombok
pista: /actuator/health es su endpoint más conocido.
paso: Observabilidad = ver el estado de la app desde afuera.
paso: Actuator expone health, metrics e info listos para monitoreo.
```
