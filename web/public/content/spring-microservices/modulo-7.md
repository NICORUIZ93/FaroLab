# Módulo 7: Seguridad en microservicios: JWT, JWKS, BOLA y mTLS

**Objetivo:** blindar `reparto-ms` (`pedidos-service` y `conductores-service`) con arquitectura **Zero-Trust** en **Spring Boot 4.2** y **Java 25**: cada microservicio valida su propio JWT con JWKS, bloquea lecturas cruzadas entre usuarios (BOLA), propaga el token con Token Relay en `RestClient` y cifra el tráfico interno con mTLS recargable en caliente.

**Vienes de:** [Módulo 6: Resiliencia](/curso/spring-microservices/6).

**Sigues con:** [Módulo 8: Observabilidad distribuida: métricas, trazas y logs](/curso/spring-microservices/8).

## Aprende construyendo

### Tema 1: Dónde estamos · Integración · 20 min

#### Explicación

En los capítulos 5 y 6 pusimos `gateway-service` como puerta de entrada y protegimos las llamadas con Resilience4j. Si dejas la seguridad únicamente en el Gateway («perímetro duro, interior blando»), cualquier fallo SSRF o un contenedor comprometido dentro de la red Docker puede llamar directo a `pedidos-service:8082` sin autenticarse.

**Zero-Trust** parte de una regla simple: la red interna nunca es de confianza. En este capítulo convertimos `pedidos-service` en un **OAuth2 Resource Server** autónomo y verificamos cada defensa con pruebas automatizadas de Spring Security (`MockMvc` + `jwt()`).

#### Ejemplos

**Recorrido interactivo — por qué el Gateway solo no basta y dependencias de `reparto-ms`:**

```animacion
ms07-donde-estamos
```

**Entiende cada dependencia antes de compilar:**

| Dependencia | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `spring-boot-starter-security-oauth2-resource-server` | Activa el filtro `BearerTokenAuthenticationFilter` y la verificación JWT/JWKS | Los endpoints quedan abiertos al público |
| `spring-boot-starter-security-oauth2-resource-server-test` | Aporta `SecurityMockMvcRequestPostProcessors.jwt()` para probar tokens en JUnit | No puedes simular claims (`sub`, `scope`) sin levantar Keycloak |
| `spring-boot-starter-restclient` | Permite adjuntar un `ClientHttpRequestInterceptor` para Token Relay | Las llamadas a `conductores-service` salen sin cabecera `Authorization` |

**Archivo — `pedidos-service/build.gradle.kts`**

```kotlin
dependencies {
    implementation("org.springframework.boot:spring-boot-starter-webmvc")
    implementation("org.springframework.boot:spring-boot-starter-actuator")
    implementation("org.springframework.boot:spring-boot-starter-restclient")
    // Valida tokens JWT entrantes contra el JWKS sin consultar a un auth-server en cada request
    implementation("org.springframework.boot:spring-boot-starter-security-oauth2-resource-server")
    implementation("org.springframework.boot:spring-boot-starter-jackson")
    testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
    testImplementation("org.springframework.boot:spring-boot-starter-security-oauth2-resource-server-test")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}
```

```bash
./gradlew :pedidos-service:compileJava
```

```salida
> Task :compileJava
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Agrega las dependencias de Resource Server y su starter de pruebas en `pedidos-service/build.gradle.kts`. **Debes ver:** `BUILD SUCCESSFUL` al compilar.
2. Verifica que tu proyecto usa el paquete `co.reparto.pedidos` y **Spring Boot 4.2** sobre **Java 25**.
3. **Si no ves eso:** revisa que `spring-boot-starter-security-oauth2-resource-server-test` está en `testImplementation` y no en `implementation`.

---

### Tema 2: OAuth2 Resource Server y JWKS en `pedidos-service` · Integración · 35 min

#### Explicación

En un **OAuth2 Resource Server**, el microservicio recibe un JWT firmado con clave asimétrica (RS256/ES256) y lo verifica **localmente en microsegundos** usando la clave pública publicada en `jwk-set-uri` (**JWKS**). Spring cachea esas claves públicas y solo vuelve a consultarlas si llega un `kid` nuevo tras una rotación.

Configuramos `SessionCreationPolicy.STATELESS` (cero sesiones en RAM para escalar horizontalmente) y política **deny-by-default**: solo `/actuator/health/**` queda abierto para probes, `POST /pedidos` exige `SCOPE_pedidos:write` y `GET /pedidos/**` exige `SCOPE_pedidos:read`.

#### Ejemplos

**Recorrido interactivo — Resource Server con scopes granulares y JWKS:**

```animacion
ms07-zero-trust
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  GW["gateway-service (:8080)"] -->|"Reenvía Bearer JWT"| Ped["pedidos-service (:8082) valida JWKS + scopes"]
  Ped -->|"Token Relay + mTLS"| Cond["conductores-service (:8081) valida JWKS"]
```

**Entiende cada pieza de `PedidosSecurityConfig`:**

| Regla | Por qué existe | Qué pasa si la quitas |
|---|---|---|
| `SessionCreationPolicy.STATELESS` | Impide crear `JSESSIONID` en memoria | El servicio consume RAM por usuario y falla detrás de varias réplicas |
| `hasAuthority("SCOPE_pedidos:write")` | Separa permisos de escritura y lectura por verbo HTTP | Un token de solo lectura podría crear pedidos |
| `.anyRequest().authenticated()` | Regla *deny-by-default* para cualquier ruta futura | Un nuevo endpoint olvidado quedaría expuesto sin querer |

**Archivo — `pedidos-service/src/main/java/co/reparto/pedidos/PedidosSecurityConfig.java`**

```java
package co.reparto.pedidos;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
@EnableMethodSecurity
public class PedidosSecurityConfig {

    @Bean
    SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        return http
                .csrf(csrf -> csrf.disable())
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/actuator/health/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/pedidos").hasAuthority("SCOPE_pedidos:write")
                        .requestMatchers(HttpMethod.GET, "/pedidos/**").hasAuthority("SCOPE_pedidos:read")
                        .anyRequest().authenticated())
                .oauth2ResourceServer(oauth2 -> oauth2.jwt(Customizer.withDefaults()))
                .build();
    }
}
```

**Archivo — `pedidos-service/src/main/resources/application.yml`**

```yaml
spring:
  security:
    oauth2:
      resourceserver:
        jwt:
          jwk-set-uri: http://localhost:8180/realms/reparto/protocol/openid-connect/certs
```

```bash
# Prueba en caliente — Terminal 1: arranca pedidos-service real en :8082
./gradlew :pedidos-service:bootRun

# Terminal 2: verifica /actuator/health abierto y POST /pedidos bloqueado con 401
curl -s http://localhost:8082/actuator/health
curl -si -X POST http://localhost:8082/pedidos -H "Content-Type: application/json" \
  -d '{"direccion":"Calle 80 # 15-20","valor":18000}' | head -n 3
```

```salida
=== GET /actuator/health (público para probes) ===
{"groups":["liveness","readiness"],"status":"UP"}

=== POST /pedidos sin token (rechazo 401 real en vivo) ===
HTTP/1.1 401
WWW-Authenticate: Bearer resource_metadata="http://127.0.0.1:8082/.well-known/oauth-protected-resource"
```

#### Comprueba que funciona

1. Ejecuta `PedidosSecurityTest` y confirma que `sinTokenResponde401()` y `conScopeSoloLecturaResponde403AlCrear()` pasan en verde. **Debes ver:** `PASSED` y `BUILD SUCCESSFUL`.
2. Recuerda que Spring Security convierte cada entrada del claim `scope` añadiendo el prefijo `SCOPE_` automáticamente.
3. **Si no ves eso:** revisa que `PedidosSecurityConfig` está anotada con `@Configuration` y que el test usa `jwt().authorities(new SimpleGrantedAuthority("SCOPE_pedidos:read"))`.

---

### Tema 3: Control de propiedad BOLA con `jwt.getSubject()` · Integración · 35 min

#### Explicación

Que un JWT sea auténtico y tenga `SCOPE_pedidos:read` **no** significa que el usuario pueda ver cualquier pedido del sistema. Si `user-b` pide `GET /pedidos/101` y obtiene el pedido de `user-a`, tienes una vulnerabilidad **BOLA** (*Broken Object Level Authorization*, el puesto #1 en OWASP API Security).

La solución es inyectar `@AuthenticationPrincipal Jwt jwt` en el controlador: al crear estampas `clienteId = jwt.getSubject()`, y al consultar comparas siempre contra `jwt.getSubject()`. Si no coincide, devuelves **`404 Not Found`** (nunca `200` y preferiblemente no `403`, para no confirmar a un atacante que ese ID existe).

#### Ejemplos

**Recorrido interactivo — del fallo BOLA a la verificación por `sub`:**

```animacion
ms07-bola
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  UserB["Usuario B (sub=user-b)"] -->|"GET /pedidos/101"| Ped["pedidos-service"]
  Ped -->|"clienteId == user-b?"| Check{"¿Es dueño?"}
  Check -->|"No (dueño = user-a)"| R404["404 Not Found (sin fuga BOLA)"]
```

**Archivo — `pedidos-service/src/main/java/co/reparto/pedidos/PedidoSeguroController.java`**

```java
package co.reparto.pedidos;

import java.net.URI;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/pedidos")
public class PedidoSeguroController {

    private final AtomicLong secuencia = new AtomicLong(100);
    private final Map<Long, PedidoSeguro> almacen = new ConcurrentHashMap<>();

    @PostMapping
    public ResponseEntity<PedidoSeguro> crear(
            @RequestBody CrearPedidoEntrada entrada,
            @AuthenticationPrincipal Jwt jwt) {
        long id = secuencia.incrementAndGet();
        // Vincula dueño usando el claim sub verificado en el JWT, nunca un userId del JSON
        PedidoSeguro pedido = new PedidoSeguro(id, jwt.getSubject(), entrada.direccion(), entrada.valor(), "CREADO");
        almacen.put(id, pedido);
        return ResponseEntity.created(URI.create("/pedidos/" + id)).body(pedido);
    }

    @GetMapping("/{id}")
    public PedidoSeguro buscar(
            @PathVariable long id,
            @AuthenticationPrincipal Jwt jwt) {
        PedidoSeguro pedido = almacen.get(id);
        // Bloquea BOLA: responde 404 también cuando el pedido pertenece a otro usuario
        if (pedido == null || !pedido.clienteId().equals(jwt.getSubject())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Pedido no encontrado");
        }
        return pedido;
    }

    public record CrearPedidoEntrada(String direccion, int valor) {
    }

    public record PedidoSeguro(long id, String clienteId, String direccion, int valor, String estado) {
    }
}
```

**Prueba real BOLA — fragmento de `PedidosSecurityTest.java`**

```java
@Test
void usuarioBNoPuedeLeerPedidoDeUsuarioA() throws Exception {
    String cuerpo = mockMvc.perform(post("/pedidos")
                    .with(jwt().jwt(j -> j.subject("user-a"))
                            .authorities(new SimpleGrantedAuthority("SCOPE_pedidos:write")))
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"direccion\":\"Calle 80 # 15-20\",\"valor\":18000}"))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.clienteId").value("user-a"))
            .andReturn().getResponse().getContentAsString();

    long idCreado = objectMapper.readTree(cuerpo).get("id").asLong();

    mockMvc.perform(get("/pedidos/" + idCreado)
                    .with(jwt().jwt(j -> j.subject("user-b"))
                            .authorities(new SimpleGrantedAuthority("SCOPE_pedidos:read"))))
            .andExpect(status().isNotFound());
}
```

```bash
./gradlew test --tests "*usuarioBNoPuedeLeerPedidoDeUsuarioA"
```

```salida
> Task :test

PedidosSecurityTest > usuarioBNoPuedeLeerPedidoDeUsuarioA() PASSED

BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Ejecuta la prueba `usuarioBNoPuedeLeerPedidoDeUsuarioA`. **Debes ver:** `user-a` recibe `201 Created` y `200 OK`, mientras `user-b` recibe `404 Not Found`.
2. Cuando uses Spring Data JPA en PostgreSQL, lleva esta misma regla directo a la consulta: `findByIdAndClienteId(id, jwt.getSubject())`.
3. **Si no ves eso:** revisa que nunca tomas `clienteId` del JSON enviado por el cliente; siempre debe salir de `jwt.getSubject()`.

---

### Tema 4: Token Relay en `RestClient` hacia `conductores-service` · Integración · 30 min

#### Explicación

Cuando `pedidos-service` consulta a `conductores-service` para asignar un repartidor, `conductores-service` también es un Resource Server Zero-Trust y exigirá un token válido. Si usas un `RestClient` sin interceptor, la cabecera `Authorization` se pierde y la llamada falla con `401 Unauthorized`.

Con **Token Relay** registramos un `ClientHttpRequestInterceptor` que lee el `JwtAuthenticationToken` activo del `SecurityContextHolder` y adjunta `Authorization: Bearer <token>` en cada petición saliente, preservando la identidad y trazabilidad del usuario real de extremo a extremo.

#### Ejemplos

**Recorrido interactivo — propagar el Bearer JWT con `ClientHttpRequestInterceptor`:**

```animacion
ms07-token-relay
```

**Archivo — `pedidos-service/src/main/java/co/reparto/pedidos/TokenRelayConfig.java`**

```java
package co.reparto.pedidos;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.ClientHttpRequestInterceptor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.client.RestClient;

@Configuration
public class TokenRelayConfig {

    @Bean
    ClientHttpRequestInterceptor tokenRelayInterceptor() {
        return (request, body, execution) -> {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth instanceof JwtAuthenticationToken jwtAuth) {
                request.getHeaders().setBearerAuth(jwtAuth.getToken().getTokenValue());
            }
            return execution.execute(request, body);
        };
    }

    @Bean
    RestClient conductoresClient(
            RestClient.Builder builder,
            ClientHttpRequestInterceptor tokenRelayInterceptor,
            @Value("${reparto.conductores.url:http://localhost:8081}") String baseUrl) {
        return builder
                .baseUrl(baseUrl)
                .requestInterceptor(tokenRelayInterceptor)
                .build();
    }
}
```

**Prueba unitaria — `pedidos-service/src/test/java/co/reparto/pedidos/TokenRelayInterceptorTest.java`**

```java
package co.reparto.pedidos;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.ClientHttpRequestInterceptor;
import org.springframework.mock.http.client.MockClientHttpRequest;
import org.springframework.mock.http.client.MockClientHttpResponse;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

class TokenRelayInterceptorTest {

    @AfterEach
    void limpiarContexto() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void propagaElBearerJwtEnLaLlamadaSaliente() throws Exception {
        Jwt jwt = new Jwt(
                "eyJhbGciOiJSUzI1NiJ9.token-real-de-prueba.firma",
                Instant.now(),
                Instant.now().plusSeconds(300),
                Map.of("alg", "RS256"),
                Map.of("sub", "user-a", "scope", "pedidos:read"));
        SecurityContextHolder.getContext().setAuthentication(new JwtAuthenticationToken(jwt, List.of()));

        ClientHttpRequestInterceptor interceptor = new TokenRelayConfig().tokenRelayInterceptor();
        MockClientHttpRequest saliente = new MockClientHttpRequest(
                HttpMethod.GET, URI.create("http://localhost:8081/conductores/1"));

        interceptor.intercept(saliente, new byte[0],
                (req, body) -> new MockClientHttpResponse(new byte[0], HttpStatus.OK));

        assertThat(saliente.getHeaders().getFirst("Authorization"))
                .isEqualTo("Bearer eyJhbGciOiJSUzI1NiJ9.token-real-de-prueba.firma");
    }
}
```

```bash
./gradlew test --tests co.reparto.pedidos.TokenRelayInterceptorTest
```

```salida
> Task :test

TokenRelayInterceptorTest > propagaElBearerJwtEnLaLlamadaSaliente() PASSED

BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Ejecuta `./gradlew test --tests co.reparto.pedidos.TokenRelayInterceptorTest`. **Debes ver:** `propagaElBearerJwtEnLaLlamadaSaliente() PASSED`.
2. Observa `@AfterEach void limpiarContexto()`: limpiar `SecurityContextHolder` en pruebas unitarias evita que el usuario de un test contamine al siguiente.
3. **Si no ves eso:** verifica que la llamada saliente se ejecuta en el mismo hilo de la petición HTTP (si usas `@Async`, propaga el contexto con `DelegatingSecurityContextExecutor`).

---

### Tema 5: mTLS entre servicios con `SslBundles` y `reload-on-update` · Integración · 35 min

#### Explicación

JWT autentica al **usuario**, pero **mTLS** (*mutual TLS*) autentica a los **servicios** y cifra el canal interno. Con TLS normal solo el servidor demuestra su identidad; con `client-auth: need` en mTLS, `conductores-service` exige que `pedidos-service` presente también un certificado firmado por la autoridad certificadora (**CA**) interna de `reparto-ms`.

Si un contenedor no autorizado intenta conectarse sin certificado válido, el *handshake* TLS se corta antes siquiera de llegar a Spring MVC. Además, con **Spring Boot SSL Bundles** (`reload-on-update: true`), cuando rotas los archivos `.crt` y `.key` en disco, Spring recarga el contexto SSL en caliente sin reiniciar los pods.

#### Ejemplos

**Recorrido interactivo — activar mTLS recargable en `conductores-service`:**

```animacion
ms07-mtls
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Ped["pedidos-service (pedidos.crt + pedidos.key)"] -->|"Handshake mTLS (CA compartida)"| Cond["conductores-service (client-auth: need)"]
  Ext["Cliente sin certificado"] -->|"Rechazado en capa TLS"| Err["SSL alert: certificate_required"]
```

**Archivo — `conductores-service/src/main/resources/application-mtls.yml`**

```yaml
server:
  port: 8081
  ssl:
    bundle: interno-mtls
    # Exige certificado de cliente válido en cada conexión TLS entre microservicios
    client-auth: need

spring:
  ssl:
    bundle:
      pem:
        interno-mtls:
          # Recarga certificados en caliente al rotar archivos PEM sin reiniciar el JVM
          reload-on-update: true
          keystore:
            certificate: file:/app/certs/conductores.crt
            private-key: file:/app/certs/conductores.key
          truststore:
            certificate: file:/app/certs/ca.crt
```

```bash
curl -s --cacert certs/ca.crt --cert certs/pedidos.crt --key certs/pedidos.key \
  https://localhost:8081/actuator/health
```

```salida
{"status":"UP"}
```

#### Comprueba que funciona

1. Activa el perfil `mtls` en `conductores-service` con tus certificados generados y ejecuta `curl` pasando `--cacert`, `--cert` y `--key`. **Debes ver:** `{"status":"UP"}`.
2. Reemplaza el par `conductores.crt` / `conductores.key` con el servicio corriendo y observa en los logs que `SslBundles` recarga el bundle sin caída.
3. **Si no ves eso:** revisa que el certificado del servidor incluye `SAN=DNS:conductores-service,DNS:localhost` para que la verificación de hostname pase.

---

### Tema 6: El error más común: confiar en `X-User-Id` o permisos de llave en Docker · Integración · 25 min

#### Explicación

Hay dos errores clásicos al llevar Zero-Trust a contenedores. El primero es leer una cabecera HTTP plana como `@RequestHeader("X-User-Id")` pensando que solo el Gateway puede enviarla: si existe cualquier ruta interna expuesta o un SSRF, un atacante envía `X-User-Id: admin` y toma control total sin necesidad de romper ninguna firma criptográfica.

El segundo error ocurre al montar certificados mTLS en Docker con usuario no-root (`USER app`): si dejas `conductores.key` con `chmod 600` propiedad de `root`, Java falla al arrancar con `Permission denied`. La regla segura es mantener `ca.key` estrictamente en `chmod 600` **fuera** del contenedor, y montar la llave del servicio como secreto de solo lectura legible por el usuario de la aplicación (`chmod 640` / `644`).

#### Ejemplos

**Recorrido interactivo — los dos fallos típicos y su solución en producción:**

```animacion
ms07-error-cabecera-llave
```

```bash
./gradlew test
```

```salida
> Task :test

PedidosSecurityTest > conScopeSoloLecturaResponde403AlCrear() PASSED
PedidosSecurityTest > usuarioBNoPuedeLeerPedidoDeUsuarioA() PASSED
PedidosSecurityTest > sinTokenResponde401() PASSED
TokenRelayInterceptorTest > propagaElBearerJwtEnLaLlamadaSaliente() PASSED

BUILD SUCCESSFUL in 8s
```

#### Comprueba que funciona

1. Ejecuta la suite completa (`./gradlew test`) y verifica las 4 pruebas de seguridad en verde (`401`, `403`, BOLA `404` y Token Relay). **Debes ver:** `BUILD SUCCESSFUL`.
2. Confirma que ningún controlador de `reparto-ms` lee `X-User-Id` ni `clienteId` desde cabeceras o cuerpos sin validar contra `jwt.getSubject()`.
3. **Si no ves eso:** revisa si algún test falla por `403` inesperado; en pruebas `MockMvc` con `POST`, recuerda que `csrf.disable()` es necesario para APIs `STATELESS` con Bearer JWT.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si en `PedidoSeguroController.buscar(...)` quitas la condición `!pedido.clienteId().equals(jwt.getSubject())` y ejecutas `./gradlew test`, ¿qué código HTTP devolverá a `user-b` y qué prueba fallará?
2. **Comprueba:** `usuarioBNoPuedeLeerPedidoDeUsuarioA()` fallará esperando `404` porque el endpoint devolvió `200 OK` filtrando los datos de `user-a`; restaura la comprobación y verifica verde de nuevo.

**Para ir más allá:** consulta la guía oficial de [Spring Security OAuth2 Resource Server](https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html) y [Spring Boot SSL Bundles](https://docs.spring.io/spring-boot/reference/features/ssl.html).


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ms7-jwks
pregunta: ¿Para qué sirve el endpoint JWKS de un proveedor de identidad?
opciones:
- Para guardar contraseñas
- [x] Para publicar las claves públicas con que los servicios verifican la firma de los JWT
- Para emitir facturas
- Para balancear carga
pista: Las claves públicas para validar tokens.
paso: Cada servicio debe verificar la firma del token sin el secreto privado.
paso: JWKS publica las claves públicas para esa verificación.
```

```practica
id: ms7-bola
pregunta: El fallo BOLA (Broken Object Level Authorization) ocurre cuando...
opciones:
- El token está vencido
- [x] Un usuario autenticado accede a objetos de OTRO usuario porque no se valida la pertenencia
- No hay HTTPS
- El servicio está caído
pista: Autenticado sí, pero sin comprobar de quién es el dato.
paso: Verificar solo que el usuario esté logueado no basta.
paso: Hay que comprobar que el objeto pedido le pertenece; si no, es BOLA.
```
