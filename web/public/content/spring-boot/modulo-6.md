# Módulo 6: Spring Security I

**Objetivo:** proteger `reparto-api` con Spring Security: reglas con `SecurityFilterChain`, usuarios con claves en BCrypt, HTTP Basic, tokens JWT firmados por la misma aplicación con el resource server de OAuth2, CSRF y CORS bien configurados, y saber leer la diferencia entre un `401` y un `403`.

**Punto de partida:** si vienes del capítulo 5, sigue con tu proyecto. Si empiezas aquí, descarga [`reparto-api-cap5.zip`](/starters/reparto-api-cap5.zip) (el proyecto tal como queda al final del capítulo 5, compilado y comprobado), descomprímelo con `unzip reparto-api-cap5.zip -d ~` y entra con `cd ~/reparto-api`. Necesitas JDK 25 (capítulo 0, tema 1) y Docker abierto (capítulo 3).

**Para practicar:** sigue en `~/reparto-api` (capítulo 5), con Docker abierto. En el tema 6 se usa `jq` para sacar el token del JSON (instálalo con `winget install jqlang.jq`, `brew install jq` o `sudo apt install jq`).

**Vienes de:** [Módulo 5: Pruebas en Spring Boot](/curso/spring-boot/5).

**Sigues con:** [Módulo 7: Configuración tipada y observabilidad](/curso/spring-boot/7).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 5 min

#### Explicación

Hasta el capítulo 5, cualquiera podía crear o borrar pedidos. Ahora cada petición pasa primero por los filtros de Spring Security: `/hola` sigue abierto, el resto pide usuario y clave (HTTP Basic) o un token JWT, y crear conductores o borrar pedidos es solo para administradores. Lo nuevo está resaltado.

```mermaid
flowchart LR
    cliente["curl o la app<br/>(localhost:4200)"] --> filtros["SecurityFilterChain<br/>CORS · Basic · JWT"]
    filtros -->|"POST /token"| token["TokenController<br/>firma el JWT"]
    filtros -->|"reglas por rol"| ctrl["PedidoController<br/>ConductorController"]
    filtros -.-> usuarios["UserDetailsService<br/>BCrypt"]
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class filtros,token,usuarios nuevo
```

#### Ejemplos

```animacion
sb06-donde-estamos
```

**Ejemplo 1 · A dónde vas a llegar**

Al final del capítulo, la misma petición recibe `401`, `403` o `201` según quién la haga:

```salida
$ curl -s -i -X POST localhost:8080/conductores -H 'Content-Type: application/json' -d '{"nombre":"Rosa Vargas","placa":"DEF321"}' | head -1
HTTP/1.1 401 

$ curl -s -i -u operador:operador123 -X POST localhost:8080/conductores -H 'Content-Type: application/json' -d '{"nombre":"Rosa Vargas","placa":"DEF321"}' | head -1
HTTP/1.1 403 

$ curl -s -u admin:admin123 -X POST localhost:8080/conductores -H 'Content-Type: application/json' -d '{"nombre":"Rosa Vargas","placa":"DEF321"}'
{"id":4,"nombre":"Rosa Vargas","placa":"DEF321","pedidos":[]}

$ TOKEN=$(curl -s -X POST -u operador:operador123 localhost:8080/token | jq -r .token)

$ curl -s -i -H "Authorization: Bearer $TOKEN" -X DELETE localhost:8080/pedidos/9 | grep -E "^HTTP|WWW"
HTTP/1.1 403 
WWW-Authenticate: Bearer error="insufficient_scope", error_description="The request requires higher privileges than provided by the access token.", error_uri="https://tools.ietf.org/html/rfc6750#section-3.1"
```

Sin credenciales, `401`. El operador se identificó, pero no tiene permiso: `403`. El administrador sí: `201`. Con un token JWT de operador, borrar un pedido también da `403`.

#### Comprueba que funciona

1. Con Docker abierto, ejecuta `./gradlew test` en el proyecto del capítulo 5. Debes ver: las doce pruebas con `PASSED` y `BUILD SUCCESSFUL`.

2. Arranca con `./gradlew bootRun --args='--spring.profiles.active=dev'` y ejecuta `curl -s -o /dev/null -w '%{http_code}\n' localhost:8080/pedidos`. Debes ver: `200`: hoy cualquiera entra sin identificarse.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** fallan las pruebas con base de datos → Docker está cerrado; ábrelo y repite. Si `jq` no existe como comando → instálalo como dice el «Para practicar»; lo necesitas en el tema 6.

### Tema 2: SecurityFilterChain · Aplicación · 20 min

#### Explicación

**Qué es:** el portero del edificio, con una lista de qué puertas abre a quién. Spring Security pone una cadena de **filtros** (filters) delante de los controladores: cada petición pasa por ellos antes de llegar a tu código. Un bean **`SecurityFilterChain`** dice qué hacen esos filtros: qué rutas son públicas, cuáles piden identificarse y cómo.

**Para qué sirve:** al agregar el starter de seguridad, `reparto-api` se cierra completa, incluso `/hola`. Con tu propia `SecurityFilterChain` decides: `/hola` abierto, todo lo demás con usuario.

**Cómo se hace:** agregas el starter y miras lo que hace solo; después escribes `SeguridadConfig` con las reglas en `authorizeHttpRequests`.

#### Ejemplos

```animacion
sb06-filter-chain
```

**Ejemplo 1 · El starter cierra todo**

En `build.gradle.kts` se agregan `spring-boot-starter-security` y, para las pruebas, `spring-boot-starter-security-test`. Nada más.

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
	// Activa la cadena de filtros: por defecto bloquea todos los endpoints hasta definir reglas
	implementation("org.springframework.boot:spring-boot-starter-security")
	implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	implementation("org.flywaydb:flyway-database-postgresql")
	// Solo para desarrollo local; en pruebas automatizadas se usa Testcontainers
	developmentOnly("org.springframework.boot:spring-boot-docker-compose")
	runtimeOnly("org.postgresql:postgresql")
	testImplementation("org.springframework.boot:spring-boot-starter-data-jpa-test")
	// Aporta @WithMockUser y utilidades para simular identidades en pruebas MVC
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
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T23:42:58.096-05:00  INFO 14572 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : The following 1 profile is active: "dev"
2026-12-08T23:43:05.215-05:00  WARN 14572 --- [reparto-api] [           main] .s.a.UserDetailsServiceAutoConfiguration : 
Using generated security password: 0ca02c93-f429-4017-b30f-5108259d3a08
This generated password is for development use only. Your security configuration must be updated before running your application in production.
2026-12-08T23:43:05.485-05:00  INFO 14572 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T23:43:05.510-05:00  INFO 14572 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 8.109 seconds (process running for 8.698)

$ curl -s -i localhost:8080/pedidos
HTTP/1.1 401 
Set-Cookie: JSESSIONID=1EAC654C4593C58EC1BE29B5B9C4EBC3; Path=/; HttpOnly
WWW-Authenticate: Basic realm="Realm", charset="UTF-8"
X-Content-Type-Options: nosniff
X-XSS-Protection: 0
Cache-Control: no-cache, no-store, max-age=0, must-revalidate
Pragma: no-cache
Expires: 0
X-Frame-Options: DENY
Content-Length: 0
Date: Wed, 09 Dec 2026 04:43:06 GMT
```

Spring Boot creó un usuario `user` con una clave al azar que imprime en el log, y responde `401 Unauthorized` a todo, con la cabecera `WWW-Authenticate: Basic`. También agregó cabeceras de protección (`X-Frame-Options`, `Cache-Control`…). `/hola` responde igual: `401`.

**Ejemplo 2 · Tus propias reglas**

`SeguridadConfig` en el paquete `seguridad`. `requestMatchers("/hola").permitAll()` abre esa ruta; `anyRequest().authenticated()` pide identificarse para el resto. El orden importa: la primera regla que coincide gana.

`src/main/java/co/reparto/api/seguridad/SeguridadConfig.java`

```java
package co.reparto.api.seguridad;

import static org.springframework.security.config.Customizer.withDefaults;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SeguridadConfig {

    // Reemplaza la cadena por defecto para decidir qué rutas son públicas y cómo autenticar
    @Bean
    public SecurityFilterChain filtros(HttpSecurity http) throws Exception {
        http
                .authorizeHttpRequests(reglas -> reglas
                        // Se evalúa en orden: la ruta específica debe ir antes de anyRequest()
                        .requestMatchers("/hola").permitAll()
                        // Cierra por defecto cualquier ruta nueva no listada arriba
                        .anyRequest().authenticated())
                .httpBasic(withDefaults());
        return http.build();
    }
}
```

```salida
$ curl -s -i localhost:8080/hola
HTTP/1.1 200 
X-Content-Type-Options: nosniff
X-XSS-Protection: 0
Cache-Control: no-cache, no-store, max-age=0, must-revalidate
Pragma: no-cache
Expires: 0
X-Frame-Options: DENY
Content-Type: text/plain;charset=UTF-8
Content-Length: 22
Date: Wed, 09 Dec 2026 04:43:35 GMT

Hola desde reparto-api

$ curl -s -o /dev/null -w '%{http_code}\n' localhost:8080/pedidos
401
```

`/hola` volvió a responder sin credenciales, con las cabeceras de seguridad. `/pedidos` sigue pidiendo usuario: `401`.

#### Comprueba que funciona

1. Agrega `spring-boot-starter-security` y arranca con `dev`. Debes ver: en el log, `Using generated security password:` seguido de una clave al azar.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «SecurityFilterChain», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `/hola` sigue en `401` → la clase no tiene `@Configuration`, o el método `@Bean` no devuelve `http.build()`; cópialo del ejemplo y reinicia. `/pedidos` responde `200` → pusiste `anyRequest().authenticated()` antes de `/hola` o escribiste `permitAll()` en `anyRequest`.

### Tema 3: Usuarios y PasswordEncoder (BCrypt) · Aplicación · 20 min

#### Explicación

**Qué es:** el banco no guarda tu clave, guarda una huella que no se puede devolver a la clave. Un **`PasswordEncoder`** convierte la clave en un **hash** (esa huella); **BCrypt** es el algoritmo recomendado: lento a propósito y con una **sal** al azar, así que la misma clave da un hash distinto cada vez. Un **`UserDetailsService`** es el que busca usuarios por nombre.

**Para qué sirve:** `reparto-api` tiene un operador y un administrador. Si alguien roba la lista de usuarios, solo ve hashes. Los **roles** (`OPERADOR`, `ADMIN`) dicen qué puede hacer cada uno.

**Cómo se hace:** declaras el bean `BCryptPasswordEncoder`, creas dos usuarios en memoria con sus roles y compruebas BCrypt con una prueba.

#### Ejemplos

```animacion
sb06-usuarios
```

**Ejemplo 1 · Dos usuarios en memoria**

`InMemoryUserDetailsManager` guarda los usuarios en memoria: sirve para aprender y para pruebas. En una aplicación real vendrían de la base de datos.

`src/main/java/co/reparto/api/seguridad/SeguridadConfig.java` <!-- c6-usuarios -->

<details>
<summary>Red de seguridad: ver código completo (48 líneas)</summary>

```java
package co.reparto.api.seguridad;

import static org.springframework.security.config.Customizer.withDefaults;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SeguridadConfig {

    @Bean
    public SecurityFilterChain filtros(HttpSecurity http) throws Exception {
        http
                .authorizeHttpRequests(reglas -> reglas
                        .requestMatchers("/hola").permitAll()
                        .anyRequest().authenticated())
                .httpBasic(withDefaults());
        return http.build();
    }

    // Usa BCrypt con sal aleatoria y costo adaptativo para resistir ataques de fuerza bruta
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    // Reemplaza el usuario generado al arrancar por cuentas fijas de desarrollo en memoria
    @Bean
    public UserDetailsService usuarios(PasswordEncoder encoder) {
        return new InMemoryUserDetailsManager(
                User.withUsername("operador")
                        // Nunca se almacena la clave en claro; se guarda solo su hash BCrypt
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
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T23:44:08.413-05:00  INFO 19916 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : The following 1 profile is active: "dev"
2026-12-08T23:44:16.016-05:00  INFO 19916 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T23:44:16.024-05:00  INFO 19916 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 8.015 seconds (process running for 8.314)

$ curl -s -o /dev/null -w '%{http_code}\n' -u operador:operador123 localhost:8080/pedidos
200
```

Ya no aparece la clave generada (hay un `UserDetailsService` propio) y el operador entra con su clave: `200`.

**Ejemplo 2 · Cómo se ve un hash de BCrypt**

Esta prueba no necesita Spring: crea el `BCryptPasswordEncoder` y revisa lo que produce.

`src/test/java/co/reparto/api/seguridad/PasswordEncoderTest.java`

```java
package co.reparto.api.seguridad;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

class PasswordEncoderTest {

    // No requiere levantar Spring porque BCrypt es determinista en formato e independiente del contexto
    private final PasswordEncoder encoder = new BCryptPasswordEncoder();

    @Test
    void bcryptNoGuardaLaClaveYCadaHashEsDistinto() {
        String hash1 = encoder.encode("operador123");
        String hash2 = encoder.encode("operador123");

        // Garantiza formato estándar BCrypt ($2a$, costo 10) sin exponer texto plano
        assertThat(hash1).startsWith("$2a$10$").hasSize(60).doesNotContain("operador123");
        // La sal única por llamada impide detectar claves repetidas comparando hashes
        assertThat(hash1).isNotEqualTo(hash2);
        assertThat(encoder.matches("operador123", hash1)).isTrue();
        assertThat(encoder.matches("otra", hash1)).isFalse();
    }
}
```

```salida
$ ./gradlew test --tests '*PasswordEncoderTest'
PasswordEncoderTest > bcryptNoGuardaLaClaveYCadaHashEsDistinto() PASSED
BUILD SUCCESSFUL in 14s
```

Un hash de BCrypt empieza con `$2a$10$` (versión y costo 10), mide 60 caracteres y no contiene la clave. Dos hashes de la misma clave son distintos por la sal, y aun así `matches` reconoce la clave correcta.

#### Comprueba que funciona

1. Agrega el `BCryptPasswordEncoder` y los dos usuarios en memoria, reinicia y mira el log. Debes ver: que ya no aparece `Using generated security password`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Usuarios y PasswordEncoder (BCrypt)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** el operador recibe `401` con la clave correcta → creaste el usuario con la clave sin pasarla por el `PasswordEncoder`; usa `encoder.encode("operador123")` como en el ejemplo. Sigue saliendo la clave generada → el bean de usuarios no es un `UserDetailsService` o no tiene `@Bean`.

### Tema 4: HTTP Basic · Aplicación · 15 min

#### Explicación

**Qué es:** mostrar la cédula en cada ventanilla. Con **HTTP Basic**, el cliente manda en cada petición la cabecera `Authorization: Basic ...` con `usuario:clave` codificado en **Base64**. Base64 no cifra nada: cualquiera lo decodifica, por eso Basic solo se usa con **HTTPS**.

**Para qué sirve:** es la forma más simple de probar `reparto-api` con `curl -u usuario:clave`, y la que usaremos para pedir el token JWT en el tema 6.

**Cómo se hace:** miras qué manda `curl -u`, pides un pedido sin credenciales, con una clave mala y con la buena.

#### Ejemplos

```animacion
sb06-http-basic
```

**Ejemplo 1 · Sin credenciales, mal y bien**

No cambia ningún archivo.

```salida
$ echo -n operador:operador123 | base64
b3BlcmFkb3I6b3BlcmFkb3IxMjM=

$ curl -s -i localhost:8080/pedidos/1 | head -3
HTTP/1.1 401 
Set-Cookie: JSESSIONID=9E70C667CDF8FAB2B958507DC70F6FF6; Path=/; HttpOnly
WWW-Authenticate: Basic realm="Realm", charset="UTF-8"

$ curl -s -o /dev/null -w '%{http_code}\n' -u operador:clavemala localhost:8080/pedidos/1
401

$ curl -s -u operador:operador123 localhost:8080/pedidos/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","creadoEn":"2026-12-08T23:23:55","conductor":"Carlos Rojas"}

$ curl -s -H 'Authorization: Basic b3BlcmFkb3I6b3BlcmFkb3IxMjM=' localhost:8080/pedidos/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","creadoEn":"2026-12-08T23:23:55","conductor":"Carlos Rojas"}
```

`curl -u operador:operador123` manda exactamente la cabecera del último comando: `b3BlcmFk...` es `operador:operador123` en Base64. La clave mala da `401`, igual que no mandar nada: Spring no dice si falló el usuario o la clave, para no darle pistas a un atacante.

#### Comprueba que funciona

1. Ejecuta `echo -n operador:operador123 | base64`. Debes ver: `b3BlcmFkb3I6b3BlcmFkb3IxMjM=`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «HTTP Basic», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** el Base64 termina distinto → olvidaste el `-n` de `echo` y se codificó también el salto de línea. Con la cabecera escrita a mano da `401` → copiaste el texto con un espacio o sin el `=` final.

### Tema 5: CSRF · Aplicación · 15 min

#### Explicación

**Qué es:** alguien te hace firmar un papel escondido entre otros. Un ataque **CSRF** (Cross-Site Request Forgery) usa la sesión que tu navegador ya tiene abierta para mandar, desde otra página, una petición que tú no pediste. Spring Security lo bloquea por defecto: todo `POST`, `PUT` o `DELETE` debe traer un **token CSRF**.

**Para qué sirve:** la protección importa cuando el navegador manda credenciales solo (cookies de sesión). `reparto-api` es una API sin sesión: cada petición trae su usuario o su token. Para ella, CSRF solo estorba y se desactiva, junto con la sesión.

**Cómo se hace:** intentas crear un pedido con Basic, ves que lo rechaza, y desactivas CSRF con la sesión en `STATELESS`.

#### Ejemplos

```animacion
sb06-csrf
```

**Ejemplo 1 · El POST se rechaza**

`SeguridadConfig` es la del tema 3. Usuario y clave correctos:

```salida
$ curl -s -i -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Camilo Ortiz","direccion":"Avenida 19 # 98-03","valor":21000}' | head -1
HTTP/1.1 401 
```

`401`, aunque la clave es buena. El filtro CSRF corre antes que el de Basic: rechaza la petición por no traer el token CSRF y, como todavía no sabe quién eres, responde como a un desconocido.

**Ejemplo 2 · Una API sin sesión no necesita CSRF**

Se agregan `csrf(csrf -> csrf.disable())` y `SessionCreationPolicy.STATELESS` (Spring no crea sesiones ni la cookie `JSESSIONID`).

`src/main/java/co/reparto/api/seguridad/SeguridadConfig.java` <!-- c6-sincsrf -->

<details>
<summary>Red de seguridad: ver código completo (49 líneas)</summary>

```java
package co.reparto.api.seguridad;

import static org.springframework.security.config.Customizer.withDefaults;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SeguridadConfig {

    @Bean
    public SecurityFilterChain filtros(HttpSecurity http) throws Exception {
        http
                .authorizeHttpRequests(reglas -> reglas
                        .requestMatchers("/hola").permitAll()
                        .anyRequest().authenticated())
                .httpBasic(withDefaults())
                .csrf(csrf -> csrf.disable())
                // Evita crear JSESSIONID; cada petición debe traer sus credenciales explícitas
                .sessionManagement(sesion -> sesion.sessionCreationPolicy(SessionCreationPolicy.STATELESS));
        return http.build();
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
$ curl -s -i -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Camilo Ortiz","direccion":"Avenida 19 # 98-03","valor":21000}'
HTTP/1.1 201 
Location: /pedidos/9
X-Content-Type-Options: nosniff
X-XSS-Protection: 0
Cache-Control: no-cache, no-store, max-age=0, must-revalidate
Pragma: no-cache
Expires: 0
X-Frame-Options: DENY
Content-Type: application/json
Transfer-Encoding: chunked
Date: Wed, 09 Dec 2026 04:45:15 GMT

{"id":9,"cliente":"Camilo Ortiz","direccion":"Avenida 19 # 98-03","valor":21000,"estado":"CREADO","creadoEn":"2026-12-08T23:45:15","conductor":null}
```

`201` y ya no llega `Set-Cookie: JSESSIONID`. Nunca desactives CSRF en una aplicación que use cookies de sesión con formularios en el navegador.

#### Comprueba que funciona

1. Con la `SeguridadConfig` del tema 3, manda el `POST` de Camilo Ortiz con `-u operador:operador123`. Debes ver: `HTTP/1.1 401`, aunque la clave es buena.
2. Agrega `csrf(csrf -> csrf.disable())` y `SessionCreationPolicy.STATELESS`, reinicia y repite el `POST` con `-i`. Debes ver: `HTTP/1.1 201`, `Location: /pedidos/9` (o tu número) y ninguna línea `Set-Cookie: JSESSIONID`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «CSRF», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** sigue el `401` → no reiniciaste, o el `.csrf(...)` quedó en otro bean que no es la `SecurityFilterChain` que usas. Sale `400` → el JSON tiene un error de comillas; cópialo del ejemplo.

### Tema 6: JWT con spring-boot-starter-oauth2-resource-server · Integración · 30 min

#### Explicación

**Qué es:** la manilla de un evento: la muestras y entras, sin volver a la taquilla. Un **JWT** (JSON Web Token) es un texto en tres partes separadas por puntos: cabecera, datos (**claims**: quién es, qué roles tiene, cuándo vence) y una **firma**. Un **resource server** es una API que acepta tokens y revisa su firma antes de atender.

**Para qué sirve:** la app de Reparto pide el token una vez con usuario y clave, y después manda solo el token, que vence en una hora. Aquí `reparto-api` firma sus propios tokens con una clave secreta (HS256); en el capítulo 21 los firmará un servidor de autorización aparte.

**Cómo se hace:** agregas el starter, declaras `JwtEncoder` y `JwtDecoder` con el secreto de `application.yml`, activas `oauth2ResourceServer` y escribes `POST /token`.

#### Ejemplos

```animacion
sb06-jwt
```

**Ejemplo 1 · Firmar un token**

`spring-boot-starter-security-oauth2-resource-server` en `build.gradle.kts` y el secreto en `application.yml` (HS256 pide 32 bytes o más; en producción va en una variable de entorno). En `SeguridadConfig`, `rolesDelToken()` le dice a Spring que los roles vienen en el claim `roles` y les pone el prefijo `ROLE_`. `TokenController` arma los claims con el usuario que entró por Basic.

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
	implementation("org.springframework.boot:spring-boot-starter-security")
	// Habilita JwtEncoder, JwtDecoder y el filtro Bearer para validar tokens en cada petición
	implementation("org.springframework.boot:spring-boot-starter-security-oauth2-resource-server")
	implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	implementation("org.flywaydb:flyway-database-postgresql")
	// Solo aplica en local; Testcontainers provee la base durante las pruebas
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

`src/main/resources/application.yml`

```yaml
spring:
  application:
    name: reparto-api
  mvc:
    problemdetails:
      # Expone errores HTTP en formato RFC 9457 uniforme para el cliente
      enabled: true
  jpa:
    hibernate:
      # Delega los cambios de esquema a Flyway y falla si una entidad no coincide con la tabla
      ddl-auto: validate
    # Evita consultas tardías ocultas en el controlador al cerrar la sesión en el servicio
    open-in-view: false
    show-sql: true

reparto:
  jwt:
    # HS256 exige mínimo 32 bytes; en producción debe inyectarse por variable de entorno
    secreto: "clave-de-desarrollo-de-reparto-api-con-32-bytes-o-mas"
  sms:
    remitente: "85432"
```

`src/main/java/co/reparto/api/seguridad/SeguridadConfig.java` <!-- c6-jwt -->

<details>
<summary>Red de seguridad: ver código completo (91 líneas)</summary>

```java
package co.reparto.api.seguridad;

import static org.springframework.security.config.Customizer.withDefaults;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.nio.charset.StandardCharsets;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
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

@Configuration
public class SeguridadConfig {

    private final SecretKey llave;

    public SeguridadConfig(@Value("${reparto.jwt.secreto}") String secreto) {
        // Comparte la misma clave simétrica HMAC entre firma y validación en esta fase monolítica
        this.llave = new SecretKeySpec(secreto.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
    }

    @Bean
    public SecurityFilterChain filtros(HttpSecurity http) throws Exception {
        http
                .authorizeHttpRequests(reglas -> reglas
                        .requestMatchers("/hola").permitAll()
                        .anyRequest().authenticated())
                // Mantiene Basic solo para emitir el token inicial en POST /token
                .httpBasic(withDefaults())
                // Valida tokens Bearer y traduce el claim "roles" a autoridades de Spring Security
                .oauth2ResourceServer(recurso -> recurso.jwt(jwt -> jwt.jwtAuthenticationConverter(rolesDelToken())))
                .csrf(csrf -> csrf.disable())
                .sessionManagement(sesion -> sesion.sessionCreationPolicy(SessionCreationPolicy.STATELESS));
        return http.build();
    }

    @Bean
    public JwtEncoder jwtEncoder() {
        return new NimbusJwtEncoder(new ImmutableSecret<>(llave));
    }

    @Bean
    public JwtDecoder jwtDecoder() {
        // Fija HS256 explícitamente para rechazar tokens firmados con algoritmos inesperados
        return NimbusJwtDecoder.withSecretKey(llave).macAlgorithm(MacAlgorithm.HS256).build();
    }

    private JwtAuthenticationConverter rolesDelToken() {
        JwtGrantedAuthoritiesConverter roles = new JwtGrantedAuthoritiesConverter();
        // Por defecto Spring lee el claim "scope" con prefijo "SCOPE_"; aquí usamos "roles" y "ROLE_"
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

`src/main/java/co/reparto/api/seguridad/TokenController.java`

<details>
<summary>Red de seguridad: ver código completo (53 líneas)</summary>

```java
package co.reparto.api.seguridad;

import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class TokenController {

    private final JwtEncoder encoder;
    // Inyectar Clock permite probar la expiración del JWT sin depender del reloj del sistema
    private final Clock reloj;

    public TokenController(JwtEncoder encoder, Clock reloj) {
        this.encoder = encoder;
        this.reloj = reloj;
    }

    @PostMapping("/token")
    public TokenRespuesta token(Authentication usuario) {
        Instant ahora = Instant.now(reloj);
        List<String> roles = usuario.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                // Excluye autoridades técnicas como FACTOR_PASSWORD que añade Spring Security 7
                .filter(rol -> rol.startsWith("ROLE_"))
                .map(rol -> rol.replace("ROLE_", ""))
                .toList();
        JwtClaimsSet datos = JwtClaimsSet.builder()
                .issuer("reparto-api")
                .subject(usuario.getName())
                .issuedAt(ahora)
                // Limita la vigencia del token a una hora para acotar el impacto si se filtra
                .expiresAt(ahora.plus(1, ChronoUnit.HOURS))
                .claim("roles", roles)
                .build();
        JwsHeader cabecera = JwsHeader.with(MacAlgorithm.HS256).build();
        String token = encoder.encode(JwtEncoderParameters.from(cabecera, datos)).getTokenValue();
        return new TokenRespuesta(token, 3600);
    }

    public record TokenRespuesta(String token, long expiraEnSegundos) {
    }
}
```

</details>

```salida
$ curl -s -X POST -u admin:admin123 localhost:8080/token
{"token":"eyJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJyZXBhcnRvLWFwaSIsInN1YiI6ImFkbWluIiwiZXhwIjoxNzk2Nzk1MjA4LCJpYXQiOjE3OTY3OTE2MDgsInJvbGVzIjpbIkFETUlOIiwiT1BFUkFET1IiXX0.34az5ztrRNdJoj4aAO3sFeZ_8O29RhUEIZvuaK2QySg","expiraEnSegundos":3600}
```

El token empieza con `eyJ`: es JSON en Base64. En Spring Security 7 el usuario también trae la autoridad `FACTOR_PASSWORD` (cómo se identificó); por eso `TokenController` deja pasar solo las que empiezan por `ROLE_`.

**Ejemplo 2 · Usar el token**

`jq -r .token` saca el token del JSON y lo guarda en la variable `TOKEN`. La segunda parte del token se puede leer con `base64 -d`; la firma no se puede falsificar sin el secreto.

```salida
$ TOKEN=$(curl -s -X POST -u admin:admin123 localhost:8080/token | jq -r .token)

$ echo $TOKEN | cut -d. -f2 | base64 -d 2>/dev/null; echo
{"iss":"reparto-api","sub":"admin","exp":1796795208,"iat":1796791608,"roles":["ADMIN","OPERADOR"]}

$ curl -s -H "Authorization: Bearer $TOKEN" localhost:8080/pedidos/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","creadoEn":"2026-12-08T23:23:55","conductor":"Carlos Rojas"}

$ curl -s -i -H 'Authorization: Bearer token.falso.123' localhost:8080/pedidos/1 | grep -E 'HTTP|WWW'
HTTP/1.1 401 
WWW-Authenticate: Bearer error="invalid_token", error_description="An error occurred while attempting to decode the Jwt: Malformed token", error_uri="https://tools.ietf.org/html/rfc6750#section-3.1", resource_metadata="http://localhost:8080/.well-known/oauth-protected-resource"
```

Los claims dicen quién es (`sub`), quién lo firmó (`iss`), cuándo vence (`exp`, en segundos desde 1970) y sus `roles`. Con `Authorization: Bearer` la API responde sin pedir clave. Un token inventado da `401` con `error="invalid_token"`.

#### Comprueba que funciona

1. Agrega el starter, el secreto en `application.yml`, `JwtEncoder`, `JwtDecoder` y `TokenController`; reinicia y ejecuta `curl -s -X POST -u admin:admin123 localhost:8080/token`. Debes ver: `{"token":"eyJ` y al final `"expiraEnSegundos":3600}`.
2. Guarda el token con `TOKEN=$(…| jq -r .token)` y lee su segunda parte con `base64 -d`. Debes ver: `"iss":"reparto-api","sub":"admin"` y `"roles":["ADMIN","OPERADOR"]`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «JWT con spring-boot-starter-oauth2-resource-server», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `/token` falla → revisa que el secreto de `application.yml` tenga 32 caracteres o más (HS256 lo exige). El `curl` con `$TOKEN` da `401` → la variable quedó vacía porque `jq` no está instalado o el `/token` falló; ejecuta `echo $TOKEN` y revisa.

### Tema 7: CORS · Integración · 20 min

#### Explicación

**Qué es:** el navegador es un guardia desconfiado: si una página de `localhost:4200` quiere llamar a una API en `localhost:8080` (otro **origen**), primero pregunta si puede, con una petición `OPTIONS` llamada **preflight**. **CORS** (Cross-Origin Resource Sharing) son las cabeceras con las que la API responde «sí, a ese origen».

**Para qué sirve:** la app web de Reparto (hecha en Angular, en el puerto 4200) no podría leer las respuestas de `reparto-api` sin CORS. `curl` no hace esta revisión: solo los navegadores.

**Cómo se hace:** simulas el preflight con `curl`, declaras un bean `corsConfigurationSource` con el origen permitido y activas `cors` en la cadena.

#### Ejemplos

```animacion
sb06-cors
```

**Ejemplo 1 · El preflight sin CORS**

`SeguridadConfig` es la del tema 6. Se manda la pregunta del navegador: origen `http://localhost:4200`, quiere hacer un `GET`.

```salida
$ curl -s -i -X OPTIONS localhost:8080/pedidos -H 'Origin: http://localhost:4200' -H 'Access-Control-Request-Method: GET' | grep -E '^(HTTP|Access-Control)'
HTTP/1.1 401 
```

`401` y ninguna cabecera `Access-Control`: el navegador bloquearía la respuesta.

**Ejemplo 2 · Permitir el origen de la app**

Se agregan `.cors(withDefaults())` y el bean. El nombre del método importa: Spring Security busca el bean llamado `corsConfigurationSource`. (Con otro nombre, en esta prueba el preflight respondió `200` pero sin cabeceras `Access-Control`.)

`src/main/java/co/reparto/api/seguridad/SeguridadConfig.java` <!-- c6-cors -->

<details>
<summary>Red de seguridad: ver código completo (102 líneas)</summary>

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
                        .requestMatchers("/hola").permitAll()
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
$ curl -s -i -X OPTIONS localhost:8080/pedidos -H 'Origin: http://localhost:4200' -H 'Access-Control-Request-Method: GET' | grep -E '^(HTTP|Access-Control)'
HTTP/1.1 200 
Access-Control-Allow-Origin: http://localhost:4200
Access-Control-Allow-Methods: GET,POST,PUT,DELETE

$ curl -s -i -X OPTIONS localhost:8080/pedidos -H 'Origin: http://sitio-malo.com' -H 'Access-Control-Request-Method: GET' | grep -E '^HTTP|CORS'
HTTP/1.1 403 
Invalid CORS request
```

El origen permitido recibe `Access-Control-Allow-Origin` y los métodos aceptados. Un origen que no está en la lista recibe `403` con «Invalid CORS request».

#### Comprueba que funciona

1. Con la `SeguridadConfig` del tema 6, manda el preflight `OPTIONS` con `Origin: http://localhost:4200`. Debes ver: `HTTP/1.1 401` y ninguna línea `Access-Control`.
2. Agrega `.cors(withDefaults())` y el bean `corsConfigurationSource`, reinicia y repite. Debes ver: `HTTP/1.1 200`, `Access-Control-Allow-Origin: http://localhost:4200` y `Access-Control-Allow-Methods: GET,POST,PUT,DELETE`.
3. Repite con `Origin: http://sitio-malo.com`. Debes ver: `HTTP/1.1 403` e `Invalid CORS request`.
4. **Rompe y comprueba · 2 min:** en `SeguridadConfig.java`, cambia `http://localhost:4200` por `http://localhost:4201` en `permitido.setAllowedOrigins(...)`, reinicia y reenvía el preflight `OPTIONS` con `Origin: http://localhost:4200`: obtendrás `HTTP/1.1 403` e `Invalid CORS request`, porque otro puerto es otro origen. Restaura `4200` y reinicia.

**Si no ves eso:** responde `200` pero sin cabeceras `Access-Control` → el método del bean no se llama exactamente `corsConfigurationSource`. El origen permitido recibe `403` → escribiste el origen con `/` al final o con otro puerto; debe ser `http://localhost:4200`.

### Tema 8: El error más común: 401 frente a 403 · Integración · 20 min

#### Explicación

**Qué es:** en la portería, «¿usted quién es?» no es lo mismo que «usted no puede pasar a este piso». **401 Unauthorized** significa que la API no sabe quién eres (no mandaste credenciales, o están mal o vencidas). **403 Forbidden** significa que sí sabe quién eres, pero tu rol no tiene permiso.

**Para qué sirve reconocerlo:** en `reparto-api`, un `401` se arregla revisando el usuario, la clave o el token; un `403` se arregla con otro usuario o cambiando la regla. Confundirlos hace perder horas.

**Cómo se hace:** agregas reglas por rol con `hasRole`, haces la misma petición como desconocido, operador y administrador, y arreglas las pruebas del capítulo 5, que ahora reciben `401`.

#### Ejemplos

```animacion
sb06-401-403
```

**Ejemplo 1 · Reglas por rol**

Crear conductores y borrar pedidos queda solo para `ADMIN`. `hasRole("ADMIN")` busca la autoridad `ROLE_ADMIN`, que tienen el usuario de Basic y el token (por `rolesDelToken`).

`src/main/java/co/reparto/api/seguridad/SeguridadConfig.java` <!-- c6-roles -->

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
                        .requestMatchers("/hola").permitAll()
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
$ curl -s -i -X POST localhost:8080/conductores -H 'Content-Type: application/json' -d '{"nombre":"Rosa Vargas","placa":"DEF321"}' | head -1
HTTP/1.1 401 

$ curl -s -i -u operador:operador123 -X POST localhost:8080/conductores -H 'Content-Type: application/json' -d '{"nombre":"Rosa Vargas","placa":"DEF321"}' | head -1
HTTP/1.1 403 

$ curl -s -u admin:admin123 -X POST localhost:8080/conductores -H 'Content-Type: application/json' -d '{"nombre":"Rosa Vargas","placa":"DEF321"}'
{"id":4,"nombre":"Rosa Vargas","placa":"DEF321","pedidos":[]}

$ TOKEN=$(curl -s -X POST -u operador:operador123 localhost:8080/token | jq -r .token)

$ curl -s -i -H "Authorization: Bearer $TOKEN" -X DELETE localhost:8080/pedidos/9 | grep -E "^HTTP|WWW"
HTTP/1.1 403 
WWW-Authenticate: Bearer error="insufficient_scope", error_description="The request requires higher privileges than provided by the access token.", error_uri="https://tools.ietf.org/html/rfc6750#section-3.1"
```

`401`: nadie se identificó. `403`: el operador sí, pero le falta el rol. `201`: el administrador. Con el token del operador pasa lo mismo: `403` con `error="insufficient_scope"`.

**Ejemplo 2 · Las pruebas del capítulo 5 ahora fallan**

No cambia ningún archivo de pruebas. `./gradlew test` (se muestran las pruebas que fallan):

```salida
$ ./gradlew test
ConductorControllerTest > listaLosConductores() FAILED
    expected: 200
     but was: 401
PedidoControllerTest > unPedidoQueNoExisteResponde404() FAILED
    expected: 404
     but was: 401
PedidoControllerTest > devuelveUnPedidoComoJson() FAILED
    expected: 200
     but was: 401
PedidoControllerTest > rechazaUnPedidoSinCliente() FAILED
    expected: 400
     but was: 403
PedidoControllerTest > unPedidoValidoLlegaAlServicio() FAILED
    expected: 201
     but was: 403
> Task :test FAILED
13 tests completed, 5 failed
BUILD FAILED in 19s
```

Las pruebas `@WebMvcTest` no se identifican: los GET reciben `401`. Los POST reciben `403` porque la prueba no carga `SeguridadConfig` y usa la seguridad por defecto, que tiene CSRF activo.

**Ejemplo 3 · @WithMockUser y las pruebas en verde**

Las dos clases de prueba web llevan `@Import(SeguridadConfig.class)` (nuestras reglas) y `@WithMockUser` (un usuario de mentira ya identificado). Se agregan dos pruebas para el `401` y el `403`.

`src/test/java/co/reparto/api/pedido/PedidoControllerTest.java`

<details>
<summary>Red de seguridad: ver código completo (92 líneas)</summary>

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

**Nombres que aparecen aquí por primera vez:**

- `@WithAnonymousUser`: la prueba se ejecuta como alguien sin iniciar sesión.

`src/test/java/co/reparto/api/conductor/ConductorControllerTest.java`

```java
package co.reparto.api.conductor;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;

import co.reparto.api.seguridad.SeguridadConfig;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@WebMvcTest(ConductorController.class)
// @WebMvcTest no escanea SeguridadConfig; importarla valida nuestras reglas reales y CSRF desactivado
@Import(SeguridadConfig.class)
// Simula una identidad autenticada para probar el controlador sin enviar Basic ni JWT
@WithMockUser
class ConductorControllerTest {

    @Autowired
    private MockMvcTester mvc;

    // Reemplaza el servicio real para aislar la capa web y devolver datos deterministas
    @MockitoBean
    private ConductorService servicio;

    @Test
    void listaLosConductores() {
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
PedidoControllerTest > unPedidoQueNoExisteResponde404() PASSED
PedidoControllerTest > devuelveUnPedidoComoJson() PASSED
PedidoControllerTest > sinCredencialesResponde401() PASSED
PedidoControllerTest > unOperadorNoPuedeBorrarPedidos() PASSED
PedidoControllerTest > rechazaUnPedidoSinCliente() PASSED
PedidoControllerTest > unPedidoValidoLlegaAlServicio() PASSED
RepartoApiApplicationTests > contextLoads() PASSED
PedidoRepositoryTest > buscaPorEstadoYSumaElValor() PASSED
PedidoServiceTest > creaUnPedidoYLoEncuentraEnLaBase() PASSED
PedidoServiceTest > asignaUnConductor() PASSED
PedidoServiceTest > unPedidoQueNoExisteLanzaExcepcion() PASSED
PedidoTest > asignarPoneElConductorYCambiaElEstado() PASSED
PedidoTest > unPedidoNuevoQuedaCreadoYSinConductor() PASSED
PasswordEncoderTest > bcryptNoGuardaLaClaveYCadaHashEsDistinto() PASSED
BUILD SUCCESSFUL in 18s
```

Quince pruebas en verde, incluidas las que demuestran el `401` y el `403`. Este es el proyecto con el que empieza el capítulo 7.

#### Comprueba que funciona

1. Agrega las reglas con `hasRole("ADMIN")`, reinicia y manda el `POST /conductores` de Rosa Vargas sin credenciales, como operador y como admin. Debes ver: `HTTP/1.1 401`, luego `HTTP/1.1 403`, y al final `{"id":4,"nombre":"Rosa Vargas","placa":"DEF321","pedidos":[]}`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El error más común: 401 frente a 403», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** el admin también recibe `403` → escribiste `hasRole("ROLE_ADMIN")`; `hasRole` agrega `ROLE_` solo. Las pruebas `POST` siguen en `403` → falta `@Import(SeguridadConfig.class)` y la prueba usa la seguridad por defecto, con CSRF activo.

## Autoevaluación del capítulo

```practica
id: sb6-filter
pregunta: En Spring Security, las peticiones pasan primero por...
opciones:
- El controlador directamente
- [x] Una cadena de filtros de seguridad que autentica y autoriza antes de llegar al controlador
- La base de datos
- La vista
pista: La seguridad actúa antes que tu código de negocio.
paso: Cada petición cruza la cadena de filtros de seguridad.
paso: Allí se autentica y autoriza antes de llegar al controlador.
```

```practica
id: sb6-authn-authz
pregunta: ¿Qué diferencia hay entre autenticación y autorización?
opciones:
- Son lo mismo
- [x] Autenticación es QUIÉN eres; autorización es QUÉ puedes hacer
- Autenticación es más rápida
- La autorización va primero
pista: Primero te identificas, luego se decide qué permisos tienes.
paso: Autenticar verifica la identidad (login).
paso: Autorizar decide, ya identificado, a qué recursos puedes acceder.
```
