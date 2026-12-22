# Módulo 21: Spring Security II

**Objetivo:** entender OAuth2 y OpenID Connect, levantar un servidor de autorización propio con Spring Authorization Server, proteger `reparto-api` como resource server que valida sus tokens, controlar cada método con `@PreAuthorize`, sacar los secretos del código y reconocer el error de un `issuer-uri` que no coincide.

**Punto de partida:** este capítulo empieza un proyecto nuevo desde cero (tema 1), así que no necesitas los capítulos anteriores. Necesitas JDK 25 (capítulo 0, tema 1) y Docker (capítulo 3).

**Para practicar:** dos proyectos nuevos, uno al lado del otro: `reparto-auth` (el servidor de autorización) y `reparto-api` (la API, mismo nombre y paquete del curso), generados como dice el tema 1; guarda el `reparto-api` del capítulo 12 en otra carpeta. Usa tres terminales: una por aplicación (`./gradlew bootRun` en cada carpeta) y otra para los `curl`. El token dura 5 minutos: si te sale 401 sin razón, pide otro.

**Vienes de:** [Módulo 20: Integración con IA y modelos LLM locales (Ollama)](/curso/spring-boot/20).

**Sigues con:** [Módulo 22: Spring Modulith y despliegue](/curso/spring-boot/22).

## Aprende construyendo

### Tema 1: Dónde estamos · Básico · 5 min

#### Explicación

En el capítulo 6, `reparto-api` firmaba sus propios tokens con una clave compartida. Funciona para una sola aplicación, pero cuando hay varias (la app del cliente, la de los conductores, el panel de la empresa) conviene que un solo servidor entregue los tokens y que cada API solo los verifique. Ese servidor aparte es el **servidor de autorización**; la API pasa a ser un **resource server**.

```mermaid
flowchart LR
    app["app-reparto<br/>(cliente)"] -->|"1. client_id + secreto"| auth["reparto-auth :9000<br/>Spring Authorization Server (nuevo)"]
    auth -->|"2. access_token (JWT)"| app
    app -->|"3. Authorization: Bearer ..."| api["reparto-api :8080<br/>resource server (nuevo)"]
    api -.->|"4. llaves públicas (JWKS)"| auth
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class auth,api nuevo
```

#### Ejemplos

```animacion
sb16-donde-estamos
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · Generar el servidor de autorización**

Un proyecto aparte, `reparto-auth` (paquete `co.reparto.auth`), con la dependencia `oauth2-authorization-server`:

```salida
$ curl -s https://start.spring.io/starter.zip -d type=gradle-project-kotlin -d language=java -d bootVersion=4.2.0 -d groupId=co.reparto -d artifactId=reparto-auth -d name=reparto-auth -d packageName=co.reparto.auth -d javaVersion=25 -d dependencies=oauth2-authorization-server -o reparto-auth.zip && unzip -q reparto-auth.zip -d reparto-auth && cd reparto-auth && find . -type f -not -path "./gradle/*" | sort
./.gitattributes
./.gitignore
./HELP.md
./build.gradle.kts
./gradlew
./gradlew.bat
./settings.gradle.kts
./src/main/java/co/reparto/auth/RepartoAuthApplication.java
./src/main/resources/application.properties
./src/test/java/co/reparto/auth/RepartoAuthApplicationTests.java
```

`reparto-auth/build.gradle.kts`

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
	// Levanta el servidor OAuth2/OIDC emisor de tokens JWT y llaves JWKS
	implementation("org.springframework.boot:spring-boot-starter-security-oauth2-authorization-server")
	// Soporte de pruebas para validar emisión de tokens sin servidor externo
	testImplementation("org.springframework.boot:spring-boot-starter-security-oauth2-authorization-server-test")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.withType<Test> {
	useJUnitPlatform()
}
```

**Ejemplo 2 · Generar la API como resource server**

En otra carpeta, `reparto-api` con `web` y `oauth2-resource-server`:

```salida
$ curl -s https://start.spring.io/starter.zip -d type=gradle-project-kotlin -d language=java -d bootVersion=4.2.0 -d groupId=co.reparto -d artifactId=reparto-api -d name=reparto-api -d packageName=co.reparto.api -d javaVersion=25 -d dependencies=web,oauth2-resource-server -o reparto-api.zip && unzip -q reparto-api.zip -d reparto-api && cd reparto-api && ls
HELP.md
build.gradle.kts
gradle
gradlew
gradlew.bat
settings.gradle.kts
src
```

`reparto-api/build.gradle.kts`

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
	// Protege la API validando Bearer JWT contra el servidor de autorización
	implementation("org.springframework.boot:spring-boot-starter-security-oauth2-resource-server")
	// Expone los endpoints REST protegidos sobre Tomcat
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	testImplementation("org.springframework.boot:spring-boot-starter-security-oauth2-resource-server-test")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.withType<Test> {
	useJUnitPlatform()
}
```

En los dos proyectos se borra `application.properties` y se usa `application.yml`, como en el resto del curso.

#### Comprueba que funciona

1. Guarda el `reparto-api` del capítulo 12 en otra carpeta y genera `reparto-auth` con el `curl` del Ejemplo 1. Debes ver: `./src/main/java/co/reparto/auth/RepartoAuthApplication.java`.
2. Genera el nuevo `reparto-api` con el `curl` del Ejemplo 2, en otra carpeta. Debes ver: `build.gradle.kts`, `gradlew` y `src`.
3. Abre los dos `build.gradle.kts`. Debes ver: `spring-boot-starter-security-oauth2-authorization-server` en `reparto-auth` y `spring-boot-starter-security-oauth2-resource-server` en `reparto-api`, como en los ejemplos.

**Si no ves eso:** el paquete de `reparto-auth` sale como `co.reparto.api` → copiaste el `curl` de la API; usa el del Ejemplo 1, con `packageName=co.reparto.auth`. Los dos proyectos quedaron en la misma carpeta y uno pisó al otro → descomprime cada `.zip` en su propia carpeta.

### Tema 2: OAuth2 y OpenID Connect · Básico · 15 min

#### Explicación

**Qué es:** en un edificio, la recepción revisa tu cédula y te entrega una manilla que dice a qué pisos puedes entrar; los guardias de cada piso solo miran la manilla. **OAuth 2.0** es ese acuerdo: un **servidor de autorización** entrega un **access token** (la manilla) con unos **scopes** (los pisos), y cada API lo revisa. **OpenID Connect** (OIDC) le agrega la identidad de la persona.

**Para qué sirve:** las apps de Reparto ya no guardan claves de la API ni cada API maneja usuarios: piden un token a un solo servidor, que puede revocarlos, renovarlos y publicar sus llaves. En este capítulo se usa el flujo **client credentials**: una aplicación (no una persona) se identifica con su `client_id` y su secreto.

**Cómo se hace:** configuras el cliente `app-reparto` en `reparto-auth`, lo arrancas en el puerto 9000 y lees su **documento de descubrimiento** (`/.well-known/openid-configuration`): el mapa con todas sus direcciones.

#### Ejemplos

```animacion
sb16-oauth2-oidc
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · El cliente app-reparto y el puerto 9000**

Spring Boot configura el servidor de autorización con propiedades: un cliente registrado con su id, su secreto, el tipo de permiso y los scopes. `{noop}` significa que el secreto está sin cifrar (solo para practicar; el tema 6 lo saca del archivo).

`reparto-auth/src/main/resources/application.yml`

```yaml
server:
  # Puerto distinto al 8080 de la API para correr ambos servicios juntos
  port: 9000

spring:
  application:
    name: reparto-auth
  security:
    oauth2:
      authorizationserver:
        client:
          app-reparto:
            registration:
              client-id: app-reparto
              # {noop} indica texto plano sin hash (solo para pruebas locales)
              client-secret: "{noop}secreto-de-prueba"
              client-authentication-methods:
                - client_secret_basic
              # Flujo máquina a máquina sin usuario interactivo
              authorization-grant-types:
                - client_credentials
              # Permisos finos que viajarán dentro del JWT emitido
              scopes:
                - pedidos.leer
                - pedidos.escribir
```

```salida
$ ./gradlew bootRun
2026-12-08T23:14:06.285-05:00  INFO 9347 --- [reparto-auth] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 9000 (http) with context path '/'
2026-12-08T23:14:06.308-05:00  INFO 9347 --- [reparto-auth] [           main] co.reparto.auth.RepartoAuthApplication   : Started RepartoAuthApplication in 5.136 seconds (process running for 6.111)
```

**Ejemplo 2 · El documento de descubrimiento**

En otra terminal:

```salida
$ curl -s localhost:9000/.well-known/openid-configuration | python3 -m json.tool | head -15
{
    "issuer": "http://localhost:9000",
    "authorization_endpoint": "http://localhost:9000/oauth2/authorize",
    "token_endpoint": "http://localhost:9000/oauth2/token",
    "token_endpoint_auth_methods_supported": [
        "client_secret_basic",
        "client_secret_post",
        "client_secret_jwt",
        "private_key_jwt",
        "tls_client_auth",
        "self_signed_tls_client_auth"
    ],
    "jwks_uri": "http://localhost:9000/oauth2/jwks",
    "userinfo_endpoint": "http://localhost:9000/userinfo",
    "end_session_endpoint": "http://localhost:9000/connect/logout",
```

`issuer` es el nombre oficial del servidor: irá dentro de cada token. `token_endpoint` es donde se piden tokens y `jwks_uri` donde publica sus **llaves públicas** (JWKS), con las que cualquiera verifica la firma de un token. `userinfo_endpoint` es la parte de OpenID Connect.

**Ejemplo 3 · Las llaves públicas**

```salida
$ curl -s localhost:9000/oauth2/jwks | python3 -m json.tool
{
    "keys": [
        {
            "kty": "RSA",
            "e": "AQAB",
            "kid": "2f90ec12-4f9f-450a-9108-2eb38f734fe4",
            "n": "pMKyAE9SPvGz850iW6VS64t35GSWUfr43cLQ-PmNQ7cjsJk5FFCjhkUG4HMZsnAiSIjt-vAFo-b3VY6HuM7T0MSJN72KEjBPSv-dd2-eBKe86V7CZYcc7gMrXwZny2n9410No-L2roBfMRMqb5cWIZzxOBErePCEsEr3FEEdfgcK1gi18bPT6OVNjMNWAHbD2FBjK_K18HHYsfRBN7LQR0WWVTvYCpotqMkoWX-u6W4oXYysWI2oTcsV9GVuPsJewsWcJYWZfEEPLudrzqYXXQBbasQ5K-6Mx4fTToKudqwt4SPTl3sj2QMknBiLO0n6kABJy8G8DNSXFm661XNoIQ"
        }
    ]
}
```

Una llave RSA con su identificador `kid`. Spring Authorization Server la genera al arrancar (cambia en cada reinicio); en producción se carga una fija. La llave privada nunca sale del servidor.

#### Comprueba que funciona

1. Guarda el `application.yml` de `reparto-auth` y arráncalo. Debes ver: `Tomcat started on port 9000 (http)` y `Started RepartoAuthApplication`.
2. En otra terminal, ejecuta `curl -s localhost:9000/.well-known/openid-configuration | python3 -m json.tool | head -15`. Debes ver: `"issuer": "http://localhost:9000"`, `"token_endpoint": "http://localhost:9000/oauth2/token"` y `"jwks_uri": "http://localhost:9000/oauth2/jwks"`.
3. Ejecuta `curl -s localhost:9000/oauth2/jwks | python3 -m json.tool`. Debes ver: una llave con `"kty": "RSA"`, `"e": "AQAB"` y un `"kid"`.

**Si no ves eso:** arranca en el `8080` → no borraste `application.properties` o `port: 9000` no quedó con dos espacios debajo de `server:`. `python3` no existe → quita `| python3 -m json.tool` y lee el JSON en una sola línea.

### Tema 3: Spring Authorization Server · Intermedio · 20 min

#### Explicación

**Qué es:** la recepción del edificio ya instalada y funcionando. **Spring Authorization Server** es el proyecto de Spring que implementa el servidor de autorización de OAuth 2.1 y OpenID Connect: recibe las peticiones de token, revisa el cliente y su secreto, y firma un **JWT** (JSON Web Token) con su llave privada.

**Para qué sirve:** Reparto obtiene su propio servidor de tokens sin escribir criptografía a mano. Cada token dice quién lo pidió (`sub`), para qué API sirve, sus scopes, quién lo firmó (`iss`) y cuándo vence (`exp`).

**Cómo se hace:** pides el token con `curl` al `/oauth2/token`, enviando el id y el secreto con `-u` (HTTP Basic) y `grant_type=client_credentials`. Después partes el JWT en sus tres pedazos (encabezado, contenido y firma) y lees el del medio.

#### Ejemplos

```animacion
sb16-authorization-server
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · Pedir un token**

Con `reparto-auth` corriendo:

```salida
$ curl -s -u app-reparto:secreto-de-prueba -d grant_type=client_credentials -d scope=pedidos.leer localhost:9000/oauth2/token | python3 -m json.tool
{
    "access_token": "eyJraWQiOiIyZjkwZWMxMi00ZjlmLTQ1MGEtOTEwOC0yZWIzOGY3MzRmZTQiLCJhbGciOiJSUzI1NiJ9.eyJzdWIiOiJhcHAtcmVwYXJ0byIsImF1ZCI6ImFwcC1yZXBhcnRvIiwibmJmIjoxNzk2Nzg5NjQ4LCJzY29wZSI6WyJwZWRpZG9zLmxlZXIiXSwiaXNzIjoiaHR0cDovL2xvY2FsaG9zdDo5MDAwIiwiZXhwIjoxNzk2Nzg5OTQ4LCJpYXQiOjE3OTY3ODk2NDgsImp0aSI6ImFhMDZhZmM3LThhOWItNDQ4YS1iNDNjLWQyM2E2ZjczZTkzOCJ9.hGFtLW6ieDcHsekhjGFiuld4PVh3FV3HOe59x46EfcM-jwwRRYbiX1gdQ4IUuiuAkt9eDyytpOlfT7-hx3D5_VumvmTRbBF4cge7ygbkiJHuZghyCKbFx3-EJRTfM65CGL6UCAhJGueraTyNPJ_zhg6alxgxpr9rjEJh4TlnCW1wXSFKE21dsma42wiawI7gJhgOq4-0jVcLvUa-NZAX7-6QAsfm1TDHjf6UiunFRn2jAeSr1Av9rIP3uAEXP2ROBh9ul7Z5YjBfd5sM4VUJFASqkSEAi3mFAB6bk4tV7PmAHHjlN2TfBgS0lA8Q4yvqJ6my3xml_EkHwWqQcmxDow",
    "scope": "pedidos.leer",
    "token_type": "Bearer",
    "expires_in": 299
}
```

El token es un texto largo en tres partes separadas por puntos. `expires_in: 299`: vence en 5 minutos. `scope` repite lo que pediste.

**Ejemplo 2 · Leer lo que hay adentro del JWT**

Guarda el token en la variable `TOKEN` (pidiendo ahora los dos scopes) y decodifica la parte del medio, que es JSON en Base64:

```salida
$ TOKEN=$(curl -s -u app-reparto:secreto-de-prueba -d grant_type=client_credentials --data-urlencode "scope=pedidos.leer pedidos.escribir" localhost:9000/oauth2/token | python3 -c "import sys, json; print(json.load(sys.stdin)['access_token'])")
$ python3 -c "import sys, base64, json; p = sys.argv[1].split('.')[1]; print(json.dumps(json.loads(base64.urlsafe_b64decode(p + '==')), indent=2))" $TOKEN
{
  "sub": "app-reparto",
  "aud": "app-reparto",
  "nbf": 1796789648,
  "scope": [
    "pedidos.leer",
    "pedidos.escribir"
  ],
  "iss": "http://localhost:9000",
  "exp": 1796789948,
  "iat": 1796789648,
  "jti": "ee75749b-abc7-4e7f-9ee5-8fd1c3e12868"
}
```

Cualquiera puede leer un JWT: no es secreto. Lo que no se puede es cambiarlo, porque la firma (tercera parte) ya no coincidiría. `iss` es el `issuer` del tema 2.

**Ejemplo 3 · Un secreto equivocado**

```salida
$ curl -s -u app-reparto:otra-clave -d grant_type=client_credentials -d scope=pedidos.leer localhost:9000/oauth2/token -w "\nHTTP %{http_code}\n"
{"error":"invalid_client"}
HTTP 401
```

El servidor no dice si falló el id o el secreto: solo `invalid_client` con estado 401.

#### Comprueba que funciona

1. Con `reparto-auth` corriendo, pide un token con `-u app-reparto:secreto-de-prueba` y `scope=pedidos.leer`. Debes ver: `"access_token": "eyJ…"`, `"scope": "pedidos.leer"`, `"token_type": "Bearer"` y `"expires_in": 299`.
2. Guarda el token con los dos scopes en `TOKEN` y decodifica su parte del medio. Debes ver: `"sub": "app-reparto"`, `"pedidos.leer"`, `"pedidos.escribir"` e `"iss": "http://localhost:9000"`.
3. Pide un token con `-u app-reparto:otra-clave`. Debes ver: `{"error":"invalid_client"}` y `HTTP 401`.

**Si no ves eso:** responde `invalid_client` con la clave correcta → en el YAML el secreto no lleva `{noop}` delante, o el `client-id` no es `app-reparto`. Responde `invalid_scope` → pediste un scope que no está en la lista del cliente; cópialo igual (`pedidos.leer`).

### Tema 4: La API como resource server (OAuth2 Resource Server) · Intermedio · 20 min

#### Explicación

**Qué es:** el guardia del piso, que no emite manillas, solo las revisa. Un **resource server** es una API que acepta un **Bearer token** en el encabezado `Authorization` y lo valida: firma, fecha de vencimiento y emisor. **issuer-uri** le dice cuál es el servidor de autorización en el que confía.

**Para qué sirve:** `reparto-api` deja de manejar usuarios y claves: solo confía en los tokens firmados por `reparto-auth`. Con una sola propiedad, Spring Boot descarga las llaves públicas y protege todos los endpoints.

**Cómo se hace:** en `application.yml` de la API pones `spring.security.oauth2.resourceserver.jwt.issuer-uri`, escribes el controlador y lo llamas con y sin token. Con `@AuthenticationPrincipal Jwt` lees el contenido del token dentro de un método.

#### Ejemplos

```animacion
sb16-resource-server
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · Sin token: 401**

`reparto-api/src/main/resources/application.yml`

```yaml
spring:
  application:
    name: reparto-api
  security:
    oauth2:
      resourceserver:
        jwt:
          issuer-uri: http://localhost:9000
```

`reparto-api/src/main/java/co/reparto/api/pedido/PedidoController.java`

```java
package co.reparto.api.pedido;

import java.util.List;
import java.util.Map;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

// Protegido automáticamente por el filtro Resource Server al incluir el starter
@RestController
class PedidoController {

    @GetMapping("/pedidos")
    List<String> listar() {
        return List.of("Pedido 1 de Ana Gómez", "Pedido 2 de Luis Peña");
    }

    // Inyecta los claims del JWT ya verificado por Spring Security
    @GetMapping("/yo")
    Map<String, Object> yo(@AuthenticationPrincipal Jwt jwt) {
        return Map.of("sub", jwt.getSubject(), "scope", jwt.getClaimAsStringList("scope"),
                "iss", jwt.getIssuer().toString());
    }
}
```

Con `reparto-auth` corriendo en el 9000 y `reparto-api` en el 8080:

```salida
$ curl -s -i localhost:8080/pedidos | grep -E "HTTP/|WWW-Authenticate"
HTTP/1.1 401 
WWW-Authenticate: Bearer resource_metadata="http://localhost:8080/.well-known/oauth-protected-resource"
```

**401 Unauthorized**: no hay token. El encabezado `WWW-Authenticate: Bearer` le dice al cliente qué tipo de credencial espera.

**Ejemplo 2 · Con token: 200**

```salida
$ TOKEN=$(curl -s -u app-reparto:secreto-de-prueba -d grant_type=client_credentials --data-urlencode "scope=pedidos.leer" localhost:9000/oauth2/token | python3 -c "import sys, json; print(json.load(sys.stdin)['access_token'])")
$ curl -s -H "Authorization: Bearer $TOKEN" localhost:8080/pedidos
["Pedido 1 de Ana Gómez","Pedido 2 de Luis Peña"]
$ curl -s -H "Authorization: Bearer $TOKEN" localhost:8080/yo
{"scope":["pedidos.leer"],"iss":"http://localhost:9000","sub":"app-reparto"}
```

La API aceptó el token y, en `/yo`, muestra lo que leyó de él: quién lo pidió, sus scopes y quién lo firmó. No le preguntó a `reparto-auth` si el token era válido: lo comprobó con la llave pública que descargó de él.

**Ejemplo 3 · Un token inventado**

```salida
$ curl -s -i -H "Authorization: Bearer abc.def.ghi" localhost:8080/pedidos | grep -E "HTTP/|WWW-Authenticate"
HTTP/1.1 401 
WWW-Authenticate: Bearer error="invalid_token", error_description="An error occurred while attempting to decode the Jwt: Malformed token", error_uri="https://tools.ietf.org/html/rfc6750#section-3.1", resource_metadata="http://localhost:8080/.well-known/oauth-protected-resource"
```

Otra vez 401, pero ahora con `error="invalid_token"` y la razón: el texto no es un JWT.

#### Comprueba que funciona

1. Pon `issuer-uri` en el `application.yml` de `reparto-api`, guarda `PedidoController`, arranca la API en el 8080 y ejecuta `curl -s -i localhost:8080/pedidos`. Debes ver: `HTTP/1.1 401` y `WWW-Authenticate: Bearer`.
2. Pide un token con `scope=pedidos.leer` y llama a `/pedidos` con `Authorization: Bearer $TOKEN`. Debes ver: `["Pedido 1 de Ana Gómez","Pedido 2 de Luis Peña"]`.
3. Llama a `/yo` con el mismo token. Debes ver: `{"scope":["pedidos.leer"],"iss":"http://localhost:9000","sub":"app-reparto"}`. Con `Bearer abc.def.ghi`, `error="invalid_token"`.

**Si no ves eso:** la API no arranca porque no puede leer el `issuer-uri` → arranca primero `reparto-auth` en el 9000. Con token sigue el `401` → el token venció (dura 5 minutos); pide otro.

### Tema 5: @PreAuthorize y seguridad por método · Intermedio · 20 min

#### Explicación

**Qué es:** dentro del piso, algunas puertas piden además una tarjeta especial. **@PreAuthorize** pone una regla sobre un método: antes de ejecutarlo, Spring evalúa una expresión, por ejemplo si el token tiene un scope. Cada scope llega como una **autoridad** con el prefijo `SCOPE_`.

**Para qué sirve:** en Reparto, la app de seguimiento solo puede leer pedidos y la de ventas puede crearlos. Con `@PreAuthorize` cada método declara el permiso que necesita, al lado del código, y un token sin ese scope recibe **403 Forbidden**.

**Cómo se hace:** activas la seguridad por método con `@EnableMethodSecurity` en una clase `@Configuration`, y pones `@PreAuthorize("hasAuthority('SCOPE_pedidos.escribir')")` en el método. Lo pruebas con un token de cada tipo.

#### Ejemplos

```animacion
sb16-pre-authorize
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · Un token que solo puede leer**

`reparto-api/src/main/java/co/reparto/api/seguridad/SeguridadConfig.java`

```java
package co.reparto.api.seguridad;

import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;

// Configuración dedicada para habilitar reglas de autorización en métodos
@Configuration
// Activa @PreAuthorize; sin esto las anotaciones en controladores se ignoran
@EnableMethodSecurity
class SeguridadConfig {
}
```

`reparto-api/src/main/java/co/reparto/api/pedido/PedidoController.java` <!-- sb16-373 -->

```java
package co.reparto.api.pedido;

import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
class PedidoController {

    // Spring antepone SCOPE_ a cada scope del claim para evaluar permisos
    @GetMapping("/pedidos")
    @PreAuthorize("hasAuthority('SCOPE_pedidos.leer')")
    List<String> listar() {
        return List.of("Pedido 1 de Ana Gómez", "Pedido 2 de Luis Peña");
    }

    // Exige scope de escritura; un token de solo lectura recibe 403
    @PostMapping("/pedidos")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('SCOPE_pedidos.escribir')")
    String crear(@RequestBody String cliente) {
        return "Pedido creado para " + cliente;
    }

    // Expone identidad y scopes del token ya validado
    @GetMapping("/yo")
    Map<String, Object> yo(@AuthenticationPrincipal Jwt jwt) {
        return Map.of("sub", jwt.getSubject(), "scope", jwt.getClaimAsStringList("scope"),
                "iss", jwt.getIssuer().toString());
    }
}
```

```salida
$ TOKEN=$(curl -s -u app-reparto:secreto-de-prueba -d grant_type=client_credentials --data-urlencode "scope=pedidos.leer" localhost:9000/oauth2/token | python3 -c "import sys, json; print(json.load(sys.stdin)['access_token'])")
$ curl -s -H "Authorization: Bearer $TOKEN" localhost:8080/pedidos
["Pedido 1 de Ana Gómez","Pedido 2 de Luis Peña"]
$ curl -s -i -H "Authorization: Bearer $TOKEN" -H "Content-Type: text/plain" -d "Marta Ríos" localhost:8080/pedidos | grep -E "HTTP/|WWW-Authenticate"
HTTP/1.1 403 
WWW-Authenticate: Bearer error="insufficient_scope", error_description="The request requires higher privileges than provided by the access token.", error_uri="https://tools.ietf.org/html/rfc6750#section-3.1"
```

Leer funciona; crear da **403 Forbidden** con `error="insufficient_scope"`. No es 401: la API sabe quién eres, pero no tienes permiso.

**Ejemplo 2 · Un token que también puede escribir**

```salida
$ TOKEN=$(curl -s -u app-reparto:secreto-de-prueba -d grant_type=client_credentials --data-urlencode "scope=pedidos.leer pedidos.escribir" localhost:9000/oauth2/token | python3 -c "import sys, json; print(json.load(sys.stdin)['access_token'])")
$ curl -s -i -H "Authorization: Bearer $TOKEN" -H "Content-Type: text/plain" -d "Marta Ríos" localhost:8080/pedidos | grep -E "HTTP/|Pedido"
HTTP/1.1 201 
Pedido creado para Marta Ríos
```

El mismo cliente pidió los dos scopes y el `POST` respondió **201 Created**.

#### Comprueba que funciona

1. Guarda `SeguridadConfig` con `@EnableMethodSecurity` y el `@PreAuthorize` en el `POST`. Con un token solo de `pedidos.leer`, crea a Marta Ríos. Debes ver: `HTTP/1.1 403` y `error="insufficient_scope"`.
2. Pide un token con `scope=pedidos.leer pedidos.escribir` y repite el `POST`. Debes ver: `HTTP/1.1 201` y `Pedido creado para Marta Ríos`.

**Si no ves eso:** el `POST` responde `201` con el token de solo lectura → falta `@EnableMethodSecurity` o la clase no tiene `@Configuration`. Con los dos scopes sigue `403` → escribiste la autoridad sin el prefijo; debe ser `SCOPE_pedidos.escribir`.

### Tema 6: Secretos fuera del código (variables de entorno) · Intermedio · 15 min

#### Explicación

**Qué es:** no pegar la clave del cajero en la tarjeta. Un **secreto** (contraseña, clave de cliente, llave) no va escrito en los archivos del proyecto, porque esos archivos se suben a Git y los lee todo el equipo. Va en una **variable de entorno** del sistema donde corre la aplicación, y el código solo la nombra con `${...}`.

**Para qué sirve:** si `secreto-de-prueba` llega a GitHub, cualquiera puede pedir tokens de `app-reparto`. Con la variable de entorno, cada ambiente (tu computador, pruebas, producción) tiene su propio secreto y cambiarlo no exige tocar el código.

**Cómo se hace:** en el `application.yml` cambias el valor por `${REPARTO_CLIENT_SECRET}`, defines la variable antes de arrancar y compruebas que exista: si falta, Spring deja el texto `${...}` tal cual, sin avisar.

#### Ejemplos

```animacion
sb16-secretos
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · El secreto viene de una variable**

`reparto-auth/src/main/resources/application.yml` <!-- sb16-448 -->

```yaml
server:
  # Separa el servidor de autorización de la API en el puerto 8080
  port: 9000

spring:
  application:
    name: reparto-auth
  security:
    oauth2:
      authorizationserver:
        client:
          app-reparto:
            registration:
              client-id: app-reparto
              # Lee el secreto desde variable de entorno para no exponerlo en Git
              client-secret: "{noop}${REPARTO_CLIENT_SECRET}"
              # Acepta credenciales por cabecera HTTP Basic en /oauth2/token
              client-authentication-methods:
                - client_secret_basic
              authorization-grant-types:
                - client_credentials
              scopes:
                - pedidos.leer
                - pedidos.escribir
```

Arranca `reparto-auth` con la variable definida (en Windows PowerShell: `$env:REPARTO_CLIENT_SECRET="..."` antes de `gradlew bootRun`):

```salida
$ export REPARTO_CLIENT_SECRET=k7Qm2vX9pLr4Tz8W
$ ./gradlew bootRun
```

Y en la terminal de los `curl`, con la misma variable definida:

```salida
$ curl -s -u app-reparto:secreto-de-prueba -d grant_type=client_credentials -d scope=pedidos.leer localhost:9000/oauth2/token -w "\nHTTP %{http_code}\n"
{"error":"invalid_client"}
HTTP 401

$ curl -s -u app-reparto:$REPARTO_CLIENT_SECRET -d grant_type=client_credentials -d scope=pedidos.leer localhost:9000/oauth2/token -w "\nHTTP %{http_code}\n" | cut -c1-60
{"access_token":"eyJraWQiOiI3ZmIxNWQyYi00MWUzLTRlNDAtOTkzNi0
HTTP 200
```

El secreto viejo ya no sirve. El nuevo funciona y no aparece en ningún archivo del proyecto.

**Ejemplo 2 · El peligro: arrancar sin la variable**

Arranca `reparto-auth` en una terminal donde no definiste `REPARTO_CLIENT_SECRET`. Arranca sin errores, y pasa esto:

```salida
$ curl -s -u 'app-reparto:${REPARTO_CLIENT_SECRET}' -d grant_type=client_credentials -d scope=pedidos.leer localhost:9000/oauth2/token -w '\nHTTP %{http_code}\n' | cut -c1-60
{"access_token":"eyJraWQiOiIyZWY5Y2YxMC1mMTMyLTQyZjctODcwMC0
HTTP 200
```

Como no encontró la variable, Spring dejó el texto `${REPARTO_CLIENT_SECRET}` como secreto, y cualquiera que lea el `application.yml` en Git lo puede usar.

**Ejemplo 3 · Negarse a arrancar sin el secreto**

Antes de arrancar Spring, el `main` comprueba que la variable exista:

`reparto-auth/src/main/java/co/reparto/auth/RepartoAuthApplication.java`

```java
package co.reparto.auth;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class RepartoAuthApplication {

	public static void main(String[] args) {
		// Falla rápido al arrancar si falta el secreto y evita que quede literal "${...}"
		if (System.getenv("REPARTO_CLIENT_SECRET") == null) {
			throw new IllegalStateException("Falta la variable de entorno REPARTO_CLIENT_SECRET");
		}
		// Solo inicia el contexto tras confirmar que el secreto está presente
		SpringApplication.run(RepartoAuthApplication.class, args);
	}

}
```

```salida
$ ./gradlew bootRun
> Task :bootRun FAILED
Exception in thread "main" java.lang.IllegalStateException: Falta la variable de entorno REPARTO_CLIENT_SECRET
BUILD FAILED in 1s
```

Ahora el olvido se nota al instante y con un mensaje claro, en vez de dejar abierta la puerta.

#### Comprueba que funciona

1. Cambia el secreto del YAML por `${REPARTO_CLIENT_SECRET}`, define la variable con `export` y arranca `reparto-auth`. En otra terminal, con la variable definida, pide un token con `secreto-de-prueba`. Debes ver: `{"error":"invalid_client"}` y `HTTP 401`.
2. Pide el token con `-u app-reparto:$REPARTO_CLIENT_SECRET`. Debes ver: `{"access_token":"eyJ` y `HTTP 200`.
3. Guarda el `main` del Ejemplo 3, abre una terminal sin la variable y arranca. Debes ver: `IllegalStateException: Falta la variable de entorno REPARTO_CLIENT_SECRET` y `BUILD FAILED`.

**Si no ves eso:** el secreto nuevo da `invalid_client` → definiste la variable solo en la terminal de `curl` y no en la de `bootRun` (o al revés); defínela en las dos. En Windows `export` no existe → usa `$env:REPARTO_CLIENT_SECRET="..."` en PowerShell.

### Tema 7: El error más común: el issuer-uri no coincide · Intermedio · 15 min

#### Explicación

**Qué es:** el guardia espera manillas de «Recepción Torre A» y la tuya dice «Recepción Torre A, entrada norte»: es la misma recepción, pero el texto no es igual y no te deja pasar. El resource server compara el `iss` del token, letra por letra, con su `issuer-uri`. Si no son idénticos, responde 401 con **The iss claim is not valid**.

**Para qué sirve reconocerlo:** en Reparto pasa al escribir `127.0.0.1` en un lado y `localhost` en el otro, o al cambiar de puerto o de dominio en producción. Todo parece bien configurado y aun así cada petición da 401.

**Cómo se hace:** provocas el error poniendo `127.0.0.1` en la API, comparas el `issuer` que anuncia el servidor según cómo lo llames, y lo arreglas fijando el `issuer` en `reparto-auth` y usando exactamente ese valor en la API.

#### Ejemplos

```animacion
sb16-error-issuer
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · 127.0.0.1 en vez de localhost**

`reparto-api/src/main/resources/application.yml` <!-- sb16-553 -->

```yaml
spring:
  application:
    name: reparto-api
  security:
    oauth2:
      resourceserver:
        jwt:
          issuer-uri: http://127.0.0.1:9000
```

Con las dos aplicaciones reiniciadas (y `REPARTO_CLIENT_SECRET` definida):

```salida
$ TOKEN=$(curl -s -u app-reparto:$REPARTO_CLIENT_SECRET -d grant_type=client_credentials -d scope=pedidos.leer localhost:9000/oauth2/token | python3 -c "import sys, json; print(json.load(sys.stdin)['access_token'])")
$ curl -s -i -H "Authorization: Bearer $TOKEN" localhost:8080/pedidos | grep -E "HTTP/|WWW-Authenticate"
HTTP/1.1 401 
WWW-Authenticate: Bearer error="invalid_token", error_description="An error occurred while attempting to decode the Jwt: The iss claim is not valid", error_uri="https://tools.ietf.org/html/rfc6750#section-3.1", resource_metadata="http://localhost:8080/.well-known/oauth-protected-resource"
```

La API arrancó bien, el token es válido y aun así: `The iss claim is not valid`. La causa se ve al preguntar por el `issuer` de dos formas:

```salida
$ curl -s localhost:9000/.well-known/openid-configuration | python3 -m json.tool | head -2
{
    "issuer": "http://localhost:9000",
$ curl -s 127.0.0.1:9000/.well-known/openid-configuration | python3 -m json.tool | head -2
{
    "issuer": "http://127.0.0.1:9000",
```

Sin un `issuer` fijo, el servidor lo arma con la dirección por la que lo llamaron. El token se pidió por `localhost` y la API confía en `127.0.0.1`: no coinciden.

**Ejemplo 2 · El arreglo: un issuer fijo y el mismo en los dos lados**

`reparto-auth/src/main/resources/application.yml` <!-- sb16-582 -->

```yaml
server:
  port: 9000

spring:
  application:
    name: reparto-auth
  security:
    oauth2:
      authorizationserver:
        issuer: http://localhost:9000
        client:
          app-reparto:
            registration:
              client-id: app-reparto
              client-secret: "{noop}${REPARTO_CLIENT_SECRET}"
              client-authentication-methods:
                - client_secret_basic
              authorization-grant-types:
                - client_credentials
              scopes:
                - pedidos.leer
                - pedidos.escribir
```

`reparto-api/src/main/resources/application.yml` <!-- sb16-609 -->

```yaml
spring:
  application:
    name: reparto-api
  security:
    oauth2:
      resourceserver:
        jwt:
          issuer-uri: http://localhost:9000
```

```salida
$ TOKEN=$(curl -s -u app-reparto:$REPARTO_CLIENT_SECRET -d grant_type=client_credentials -d scope=pedidos.leer localhost:9000/oauth2/token | python3 -c "import sys, json; print(json.load(sys.stdin)['access_token'])")
$ curl -s -i -H "Authorization: Bearer $TOKEN" localhost:8080/pedidos | grep -E "HTTP/|Pedido"
HTTP/1.1 200 
["Pedido 1 de Ana Gómez","Pedido 2 de Luis Peña"]

$ curl -s 127.0.0.1:9000/.well-known/openid-configuration | python3 -m json.tool | head -2
{
    "issuer": "http://localhost:9000",
```

Ahora el servidor responde `http://localhost:9000` aunque lo llamen por `127.0.0.1`, y la API usa ese mismo texto: 200. Regla: copia el `issuer-uri` del campo `issuer` del documento de descubrimiento, sin cambiarle nada.

#### Comprueba que funciona

1. Pon `issuer-uri: http://127.0.0.1:9000` en la API, reinicia las dos aplicaciones, pide un token por `localhost` y llama a `/pedidos`. Debes ver: `HTTP/1.1 401` y `The iss claim is not valid`.
2. Pide el documento de descubrimiento por `localhost` y por `127.0.0.1`. Debes ver: `"issuer": "http://localhost:9000"` y `"issuer": "http://127.0.0.1:9000"`.
3. Fija el `issuer` en `reparto-auth`, usa ese mismo valor en la API, reinicia y repite la llamada. Debes ver: `HTTP/1.1 200` y `["Pedido 1 de Ana Gómez","Pedido 2 de Luis Peña"]`; por `127.0.0.1`, el documento ahora dice `"issuer": "http://localhost:9000"`.

**Si no ves eso:** sigue `The iss claim is not valid` → reiniciaste solo una aplicación o el token es viejo; reinicia las dos y pide un token nuevo. Sale con `/` al final en un lado y sin ella en el otro → copia el `issuer` exacto del documento de descubrimiento.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: sb21-preauthorize
pregunta: ¿Qué anotación autoriza un método según el rol o permiso del usuario?
texto: @PreAuthorize
texto: PreAuthorize
pista: Se evalúa ANTES de ejecutar el método.
paso: La seguridad por método evita repetir checks en el código.
paso: @PreAuthorize("hasRole('ADMIN')") bloquea el método si no cumple.
```

```practica
id: sb21-jwt
pregunta: Con JWT, el servidor valida al usuario en cada petición...
opciones:
- Consultando la base de datos siempre
- [x] Verificando la firma del token, sin guardar sesión en el servidor (stateless)
- Pidiendo la contraseña otra vez
- Con una cookie de sesión obligatoria
pista: El token lleva la identidad firmada.
paso: El token firmado viaja en cada petición.
paso: El servidor verifica la firma sin mantener estado de sesión.
```
