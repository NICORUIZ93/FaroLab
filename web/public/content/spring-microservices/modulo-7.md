# Módulo 7: Seguridad en microservicios: JWT, JWKS, BOLA y mTLS

**Objetivo:** cerrar `reparto-ms` para que ningún servicio confíe en la red: entregar tokens con un servidor propio, validarlos en cada servicio, impedir que un usuario toque pedidos ajenos, pasar el token a `conductores-service` y cifrar el canal interno con mTLS.

**Para practicar:** el proyecto `reparto-ms` como quedó en el capítulo 6, con `docker compose up -d` en la raíz. Necesitas `curl`, `python3` y `openssl` (vienen en macOS y Linux; en Windows usa Git Bash). Cada servicio se arranca en su propia terminal, y al cambiar su código lo detienes con Ctrl+C y lo vuelves a arrancar.

**Vienes de:** [Módulo 6: Resiliencia](/curso/spring-microservices/6).

**Sigues con:** [Módulo 8: Observabilidad distribuida: métricas, trazas y logs](/curso/spring-microservices/8).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 10 min

#### Explicación

Hasta ahora `reparto-ms` atiende a cualquiera. Quien alcance el puerto 8081 lee todos los pedidos, con direcciones incluidas, y puede crear o entregar pedidos. No hay usuarios ni permisos.

Poner la clave solo en la puerta de entrada no basta: cualquier programa que esté dentro de la red llama directo al servicio. La idea **Zero-Trust** (confianza cero) es que cada servicio comprueba por sí mismo quién llama.

```mermaid
flowchart LR
    cli["curl"] -->|"Bearer token"| ped["pedidos-service :8081"]
    cli -->|"1. pide el token"| auth["auth-service :9000 (nuevo)"]
    ped -->|"mismo token, por mTLS"| con["conductores-service :8082"]
    ped -.->|"llaves públicas"| auth
    con -.->|"llaves públicas"| auth
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class auth nuevo
```

#### Ejemplos

```animacion
ms07-donde-estamos
```

**Ejemplo 1 · Cualquiera puede leer los pedidos**

Con `conductores-service` y `pedidos-service` arrancados, crea un pedido y lista todos. No envías ninguna identificación.

```salida
$ curl -s -X POST localhost:8081/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","conductorId":null,"conductor":null}

$ curl -s localhost:8081/pedidos
[{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","conductorId":null,"conductor":null}]
```

#### Comprueba que funciona

1. Arranca los dos servicios y ejecuta `curl -s localhost:8081/pedidos`. Debes ver: la lista de pedidos, sin que te hayan pedido nada.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si responde `Connection refused`, el servicio todavía no terminó de arrancar; espera la línea `Started`. Si falla al arrancar por la base de datos, ejecuta `docker compose up -d`.

### Tema 2: OAuth2 Resource Server y JWKS en pedidos-service · Aplicación · 35 min

#### Explicación

**Qué es:** un **token JWT** es un carné firmado. Dice quién eres (`sub`), qué puedes hacer (`scope`), quién lo entregó (`iss`) y hasta cuándo vale (`exp`). El **servidor de autorización** lo firma con una llave privada y publica la llave pública en una dirección llamada **JWKS**.

Un **Resource Server** es un servicio que exige ese token. Comprueba la firma él mismo con la llave pública, sin preguntar al servidor de autorización en cada petición.

**Cómo se hace:** creas `auth-service` con Spring Authorization Server, y en `pedidos-service` agregas el starter de resource server, el `issuer-uri` y una clase que dice qué permiso pide cada ruta. Aquí cada **cliente** (`ana`, `luis`, `consulta`) hace de un usuario, para probar sin pantalla de inicio de sesión. En una aplicación real las personas inician sesión y el token llega igual.

#### Ejemplos

```animacion
ms07-zero-trust
```

**Ejemplo 1 · El servidor que entrega los tokens**

Genera el proyecto dentro de `reparto-ms`:

```bash
curl -s https://start.spring.io/starter.zip -d type=gradle-project-kotlin -d language=java -d bootVersion=4.2.0 -d groupId=co.reparto -d artifactId=auth-service -d name=auth-service -d packageName=co.reparto.auth -d javaVersion=25 -d dependencies=oauth2-authorization-server,actuator -o auth.zip
unzip -q auth.zip -d auth-service && rm auth.zip
rm auth-service/settings.gradle.kts auth-service/src/main/resources/application.properties
```

Haz dos ajustes, como con los otros servicios. En `auth-service/build.gradle.kts` quita `version "..."` de los plugins de Spring, y en `settings.gradle.kts` de la raíz agrega `"auth-service"` al `include`.

`auth-service/src/main/resources/application.yml`

```yaml
server:
  port: 9000

spring:
  application:
    name: auth-service
  security:
    oauth2:
      authorizationserver:
        issuer: http://localhost:9000
        client:
          # Cada cliente hace de un usuario distinto: su nombre llega en el claim sub
          ana:
            registration:
              client-id: ana
              client-secret: "{noop}clave-ana"
              client-authentication-methods: client_secret_basic
              authorization-grant-types: client_credentials
              scopes: pedidos:read,pedidos:write
          luis:
            registration:
              client-id: luis
              client-secret: "{noop}clave-luis"
              client-authentication-methods: client_secret_basic
              authorization-grant-types: client_credentials
              scopes: pedidos:read,pedidos:write
          consulta:
            registration:
              client-id: consulta
              client-secret: "{noop}clave-consulta"
              client-authentication-methods: client_secret_basic
              authorization-grant-types: client_credentials
              scopes: pedidos:read
```

Arráncalo con `./gradlew :auth-service:bootRun` y, en otra terminal, pide un token para `ana`:

```salida
$ curl -s -u ana:clave-ana -d grant_type=client_credentials -d 'scope=pedidos:read pedidos:write' localhost:9000/oauth2/token
{"access_token":"eyJraWQiOiJkYzVlNTRjMS04Y2QzLTQ4Y2EtODUyOC00Y2YxMDBjZWIxMmQi…","scope":"pedidos:read pedidos:write","token_type":"Bearer","expires_in":299}
```

El token son tres partes separadas por puntos. La del medio son los datos, legibles por cualquiera: está firmado, no cifrado, así que nunca metas contraseñas en él.

Para no copiar tokens a mano, define esta función en la terminal donde haces los `curl`. Cada token dura 5 minutos: si de repente recibes 401, vuelve a ejecutar el bloque.

```bash
token() {
  curl -s -u "$1:clave-$1" -d grant_type=client_credentials -d "scope=$2" localhost:9000/oauth2/token |
    python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])'
}
ANA=$(token ana 'pedidos:read pedidos:write')
LUIS=$(token luis 'pedidos:read pedidos:write')
CONSULTA=$(token consulta 'pedidos:read')
```

```salida
$ echo "$ANA" | cut -d. -f2 | python3 -c 'import sys,base64,json; t=sys.stdin.read().strip(); print(json.dumps(json.loads(base64.urlsafe_b64decode(t+"="*(-len(t)%4))), indent=1))'
{
 "sub": "ana",
 "aud": "ana",
 "nbf": 1798166598,
 "scope": [
  "pedidos:read",
  "pedidos:write"
 ],
 "iss": "http://localhost:9000",
 "exp": 1798166898,
 "iat": 1798166598,
 "jti": "91fc917d-4b31-49b1-ae10-fb26546201fc"
}
```

**Ejemplo 2 · pedidos-service exige token**

En `pedidos-service/build.gradle.kts` agrega:

```kotlin
implementation("org.springframework.boot:spring-boot-starter-security-oauth2-resource-server")
```

En su `application.yml`, dentro de `spring:`:

```yaml
spring:
  security:
    oauth2:
      resourceserver:
        jwt:
          issuer-uri: http://localhost:9000
```

`pedidos-service/src/main/java/co/reparto/pedidos/seguridad/PedidosSecurityConfig.java`

```java
package co.reparto.pedidos.seguridad;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class PedidosSecurityConfig {

    @Bean
    SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        return http
                // Sin cookies ni sesión no hay CSRF posible: cada petición trae su token
                .csrf(csrf -> csrf.disable())
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/actuator/health/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/pedidos/**").hasAuthority("SCOPE_pedidos:read")
                        .requestMatchers("/pedidos/**").hasAuthority("SCOPE_pedidos:write")
                        .anyRequest().authenticated())
                .oauth2ResourceServer(oauth2 -> oauth2.jwt(Customizer.withDefaults()))
                .build();
    }
}
```

**Nombres que aparecen aquí por primera vez:**

- `SecurityFilterChain`: la lista de reglas que se revisa antes de llegar a tu controlador.
- `SCOPE_pedidos:read`: el permiso `pedidos:read` del token; Spring le antepone `SCOPE_`.

Reinicia `pedidos-service` y prueba sin token, con token y con un token que solo lee:

```salida
$ curl -s -i localhost:8081/pedidos | head -n 3 | tr -d '\r'
HTTP/1.1 401 
WWW-Authenticate: Bearer resource_metadata="http://localhost:8081/.well-known/oauth-protected-resource"
X-Content-Type-Options: nosniff

$ curl -s localhost:8081/pedidos -H "Authorization: Bearer $ANA"
[{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","conductorId":null,"conductor":null}]

$ curl -s -i -X POST localhost:8081/pedidos -H "Authorization: Bearer $CONSULTA" -H 'Content-Type: application/json' -d '{"cliente":"Prueba","direccion":"Calle 1","valor":1000}' | grep -E '^HTTP|WWW-Auth' | tr -d '\r'
HTTP/1.1 403 
WWW-Authenticate: Bearer error="insufficient_scope", error_description="The request requires higher privileges than provided by the access token.", error_uri="https://tools.ietf.org/html/rfc6750#section-3.1"
```

**401** significa «no sé quién eres» y **403** «sé quién eres, pero no tienes permiso».

#### Comprueba que funciona

1. Sin cabecera, `curl -s -i localhost:8081/pedidos`. Debes ver: `HTTP/1.1 401`.
2. Con `$CONSULTA`, intenta crear un pedido. Debes ver: `HTTP/1.1 403` y `insufficient_scope`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «OAuth2 Resource Server y JWKS en pedidos-service», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si con `$ANA` sale 401, el token venció o `auth-service` se reinició (cambia sus llaves): pide otro. Si `echo $ANA` está vacío, `auth-service` no está arrancado.

### Tema 3: Control de propiedad BOLA con jwt.getSubject() · Aplicación · 30 min

#### Explicación

Un token válido no significa que puedas ver **cualquier** pedido. Si `luis` pide el pedido de `ana` y lo recibe, tienes **BOLA** (*Broken Object Level Authorization*): el primer riesgo de la lista OWASP para APIs.

La defensa es guardar quién creó cada pedido y buscar siempre por **id y dueño a la vez**. El dueño sale de `jwt.getSubject()`, que viene firmado, nunca de un campo que envíe el cliente. Si no coincide respondes **404**, para no confirmar que ese id existe.

#### Ejemplos

```animacion
ms07-bola
```

**Ejemplo 1 · Cada pedido tiene dueño**

Una migración agrega la columna. Los pedidos creados antes quedan con `sin-duenio` y dejan de verse.

`pedidos-service/src/main/resources/db/migration/V3__duenio.sql`

```sql
-- Los pedidos creados antes de este capítulo quedan sin dueño: nadie los verá
alter table pedidos add column duenio varchar(100) not null default 'sin-duenio';
```

En `Pedido.java` agrega el campo `private String duenio;` y recíbelo en el constructor:

```java
    public Pedido(String cliente, String direccion, int valor, String duenio) {
        this.duenio = duenio;
        this.cliente = cliente;
        this.direccion = direccion;
        this.valor = valor;
        this.estado = EstadoPedido.CREADO;
    }
```

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidoRepository.java`

```java
package co.reparto.pedidos.pedido;

import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;

// Puerto de persistencia respaldado por PostgreSQL propio del servicio
public interface PedidoRepository extends JpaRepository<Pedido, Long> {

    // El dueño va dentro de la consulta: un pedido ajeno sencillamente no aparece
    Optional<Pedido> findByIdAndDuenio(Long id, String duenio);

    List<Pedido> findByDuenio(String duenio, Sort sort);
}
```

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidoService.java`

<details>
<summary>Red de seguridad: ver código completo (77 líneas)</summary>

```java
package co.reparto.pedidos.pedido;

import co.reparto.pedidos.conductor.Conductor;
import co.reparto.pedidos.conductor.ConductoresRemotos;
import co.reparto.pedidos.evento.PedidoCreado;
import co.reparto.pedidos.evento.PedidoEntregado;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class PedidoService {

    private static final Logger log = LoggerFactory.getLogger(PedidoService.class);

    private final PedidoRepository repositorio;
    private final ConductoresRemotos conductores;
    private final ApplicationEventPublisher eventos;

    public PedidoService(PedidoRepository repositorio, ConductoresRemotos conductores,
            ApplicationEventPublisher eventos) {
        this.repositorio = repositorio;
        this.conductores = conductores;
        this.eventos = eventos;
    }

    @Transactional
    public PedidoRespuesta crear(CrearPedidoRequest datos, String duenio) {
        Pedido pedido = repositorio.save(new Pedido(datos.cliente(), datos.direccion(), datos.valor(), duenio));
        // Publica evento de dominio tras guardar sin acoplar lógica secundaria en crear()
        eventos.publishEvent(new PedidoCreado(pedido.getId(), pedido.getCliente(), pedido.getDireccion(), pedido.getValor()));
        return PedidoRespuesta.desde(pedido);
    }

    @Transactional
    public PedidoRespuesta asignar(long id, long conductorId, String duenio) {
        Pedido pedido = buscarEntidad(id, duenio);
        Conductor conductor = conductores.buscar(conductorId);
        pedido.asignar(conductor.id());
        log.info("Pedido {} asignado a {}", id, conductor.nombre());
        return PedidoRespuesta.desde(pedido, conductor.nombre());
    }

    @Transactional
    public PedidoRespuesta entregar(long id, String duenio) {
        Pedido pedido = buscarEntidad(id, duenio);
        pedido.entregar();
        // Emite evento de entrega para auditoría y notificaciones desacopladas
        eventos.publishEvent(new PedidoEntregado(pedido.getId(), pedido.getConductorId()));
        return PedidoRespuesta.desde(pedido);
    }

    public List<PedidoRespuesta> listar(String duenio) {
        return repositorio.findByDuenio(duenio, Sort.by("id")).stream()
                .map(PedidoRespuesta::desde)
                .toList();
    }

    public PedidoRespuesta buscar(long id, String duenio) {
        Pedido pedido = buscarEntidad(id, duenio);
        // Solo llama a conductores si el pedido ya tiene uno; si falla, responde el fallback
        String conductor = pedido.getConductorId() == null ? null : conductores.nombre(pedido.getConductorId()).join();
        return PedidoRespuesta.desde(pedido, conductor);
    }

    private Pedido buscarEntidad(long id, String duenio) {
        return repositorio.findByIdAndDuenio(id, duenio)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el pedido " + id));
    }
}
```

</details>

`pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidoController.java`

<details>
<summary>Red de seguridad: ver código completo (55 líneas)</summary>

```java
package co.reparto.pedidos.pedido;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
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
    public PedidoRespuesta crear(@Valid @RequestBody CrearPedidoRequest datos,
            @AuthenticationPrincipal Jwt jwt) {
        return servicio.crear(datos, jwt.getSubject());
    }

    @GetMapping
    public List<PedidoRespuesta> listar(@AuthenticationPrincipal Jwt jwt) {
        return servicio.listar(jwt.getSubject());
    }

    @GetMapping("/{id}")
    public PedidoRespuesta buscar(@PathVariable long id, @AuthenticationPrincipal Jwt jwt) {
        return servicio.buscar(id, jwt.getSubject());
    }

    @PutMapping("/{id}/conductor/{conductorId}")
    public PedidoRespuesta asignar(@PathVariable long id, @PathVariable long conductorId,
            @AuthenticationPrincipal Jwt jwt) {
        return servicio.asignar(id, conductorId, jwt.getSubject());
    }

    @PutMapping("/{id}/entrega")
    // Transición explícita de estado vía PUT para mantener idempotencia del recurso
    public PedidoRespuesta entregar(@PathVariable long id, @AuthenticationPrincipal Jwt jwt) {
        return servicio.entregar(id, jwt.getSubject());
    }
}
```

</details>

**Nombres que aparecen aquí por primera vez:**

- `@AuthenticationPrincipal Jwt jwt`: Spring entrega al método el token ya verificado.

Reinicia `pedidos-service`. `ana` crea un pedido y `luis` intenta verlo y entregarlo:

```salida
$ curl -s -X POST localhost:8081/pedidos -H "Authorization: Bearer $ANA" -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":2,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","conductorId":null,"conductor":null}

$ curl -s localhost:8081/pedidos -H "Authorization: Bearer $ANA"
[{"id":2,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","conductorId":null,"conductor":null}]

$ curl -s localhost:8081/pedidos -H "Authorization: Bearer $LUIS"
[]

$ curl -s localhost:8081/pedidos/2 -H "Authorization: Bearer $LUIS"
{"detail":"No existe el pedido 2","status":404,"title":"Not Found"}

$ curl -s -X PUT localhost:8081/pedidos/2/entrega -H "Authorization: Bearer $LUIS"
{"detail":"No existe el pedido 2","status":404,"title":"Not Found"}
```

`ana` solo ve su pedido (el número 1 quedó sin dueño). Para `luis`, el pedido 2 no existe.

#### Comprueba que funciona

1. Con `$LUIS`, pide el pedido que creó `ana`. Debes ver: `"status":404` y `No existe el pedido`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Control de propiedad BOLA con jwt.getSubject()», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `luis` lo ve, algún método sigue usando `findById`: todos deben pasar por `findByIdAndDuenio`. Si el arranque dice `Schema validation: missing column`, falta el archivo `V3__duenio.sql`.

### Tema 4: Token Relay en RestClient hacia conductores-service · Aplicación · 35 min

#### Explicación

`conductores-service` tampoco debe confiar en la red, así que también se vuelve resource server. Pero entonces `pedidos-service` tiene que presentarse.

**Token Relay** es reenviar el token que llegó en la petición a la llamada que sale. Se hace con un **interceptor**: código que Spring ejecuta antes de enviar cada petición HTTP. Hay una trampa: el token vive en el **hilo** que atiende la petición, y el método `nombre` del capítulo 6 llama desde otro hilo.

#### Ejemplos

```animacion
ms07-token-relay
```

**Ejemplo 1 · Proteger conductores-service rompe la asignación**

Agrega a `conductores-service` la misma dependencia y el mismo bloque `issuer-uri` del tema 2, y esta clase:

`conductores-service/src/main/java/co/reparto/conductores/seguridad/ConductoresSecurityConfig.java`

```java
package co.reparto.conductores.seguridad;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class ConductoresSecurityConfig {

    @Bean
    SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        return http
                // Sin cookies ni sesión no hay CSRF posible: cada petición trae su token
                .csrf(csrf -> csrf.disable())
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/actuator/health/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/conductores/**").hasAuthority("SCOPE_pedidos:read")
                        .requestMatchers("/conductores/**").hasAuthority("SCOPE_pedidos:write")
                        .anyRequest().authenticated())
                .oauth2ResourceServer(oauth2 -> oauth2.jwt(Customizer.withDefaults()))
                .build();
    }
}
```

Reinicia `conductores-service`. Ahora rechaza a quien no trae token, incluido `pedidos-service`:

```salida
$ curl -s -i localhost:8082/conductores/1 | head -n 1 | tr -d '\r'
HTTP/1.1 401

$ curl -s -X PUT localhost:8081/pedidos/2/conductor/1 -H "Authorization: Bearer $ANA"
{"detail":"conductores-service no responde; intenta de nuevo en unos segundos","status":503,"title":"Service Unavailable"}
```

```salida
$ ./gradlew :pedidos-service:bootRun
2026-12-24T21:44:06.648-05:00  WARN 27102 --- [pedidos-service] [nio-8081-exec-1] c.r.p.conductor.ConductoresRemotos       : Fallback: no se pudo consultar el conductor 1: org.springframework.web.client.HttpClientErrorException$Unauthorized: 401 Unauthorized: [no body]
```

**Ejemplo 2 · Reenviar el token**

`pedidos-service/src/main/java/co/reparto/pedidos/seguridad/TokenRelayConfig.java`

```java
package co.reparto.pedidos.seguridad;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.ClientHttpRequestInterceptor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.client.support.RestClientHttpServiceGroupConfigurer;

@Configuration
public class TokenRelayConfig {

    /** Copia el token de la petición que está entrando en la petición que sale. */
    static ClientHttpRequestInterceptor tokenRelay() {
        return (request, body, execution) -> {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth instanceof JwtAuthenticationToken jwt) {
                request.getHeaders().setBearerAuth(jwt.getToken().getTokenValue());
            }
            return execution.execute(request, body);
        };
    }

    // Se aplica solo al grupo «conductores»: el token no se envía a otros destinos
    @Bean
    RestClientHttpServiceGroupConfigurer relayHaciaConductores() {
        return groups -> groups.filterByName("conductores")
                .forEachClient((group, builder) -> builder.requestInterceptor(tokenRelay()));
    }
}
```

Reinicia `pedidos-service`. La asignación funciona, pero al consultar el pedido el nombre no aparece:

```salida
$ curl -s -X PUT localhost:8081/pedidos/2/conductor/1 -H "Authorization: Bearer $ANA"
{"id":2,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1,"conductor":"Carlos Ruiz"}

$ curl -s localhost:8081/pedidos/2 -H "Authorization: Bearer $ANA"
{"id":2,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1,"conductor":"(no disponible)"}
```

```salida
$ ./gradlew :pedidos-service:bootRun
2026-12-24T21:44:23.392-05:00  WARN 27276 --- [pedidos-service] [onPool-worker-1] c.r.p.conductor.ConductoresRemotos       : Fallback: nombre del conductor 1 no disponible: org.springframework.web.client.HttpClientErrorException$Unauthorized: 401 Unauthorized: [no body]
```

Fíjate en el hilo (`onPool-worker-1`): el `TimeLimiter` hace la llamada en otro hilo, y ese hilo no tiene el token.

**Ejemplo 3 · Llevar el token al otro hilo**

En `ConductoresRemotos.java`, cambia el método `nombre`:

```java
    @TimeLimiter(name = "conductores")
    @CircuitBreaker(name = "conductores", fallbackMethod = "nombreNoDisponible")
    public CompletableFuture<String> nombre(long id) {
        // El token vive en el hilo de la petición; este ejecutor lo pasa al hilo nuevo
        return CompletableFuture.supplyAsync(() -> conductores.buscar(id).nombre(),
                new DelegatingSecurityContextExecutor(ForkJoinPool.commonPool()));
    }
```

Agrega los imports de `java.util.concurrent.ForkJoinPool` y `org.springframework.security.concurrent.DelegatingSecurityContextExecutor`. Reinicia y repite la consulta:

```salida
$ curl -s localhost:8081/pedidos/2 -H "Authorization: Bearer $ANA"
{"id":2,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1,"conductor":"Carlos Ruiz"}
```

#### Comprueba que funciona

1. Con `$ANA`, asigna un conductor a tu pedido y consúltalo. Debes ver: `"conductor":"Carlos Ruiz"`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Token Relay en RestClient hacia conductores-service», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si la asignación da 503, el log dirá `401 Unauthorized`: revisa que el grupo del interceptor se llame `conductores`. Si asigna pero el nombre sale `(no disponible)`, falta el `DelegatingSecurityContextExecutor`.

### Tema 5: mTLS entre servicios con SslBundles y reload-on-update · Integración · 35 min

#### Explicación

El token dice qué **usuario** pide algo, pero viaja sin cifrar y no dice qué **servicio** llama. Con **mTLS** (TLS mutuo) ambos lados muestran un certificado firmado por tu propia **CA** (autoridad certificadora), y todo va cifrado.

Spring agrupa certificado, llave y CA en un **SSL bundle** (paquete) con nombre. Con `reload-on-update`, si cambias los archivos en disco el servidor usa el nuevo certificado sin reiniciarse.

#### Ejemplos

```animacion
ms07-mtls
```

**Ejemplo 1 · Crear la CA y los certificados**

En la raíz de `reparto-ms`:

```bash
mkdir -p certs
# 1. La autoridad certificadora (CA) interna de reparto
openssl req -x509 -newkey rsa:2048 -nodes -days 365 -subj "/CN=CA reparto" -keyout certs/ca.key -out certs/ca.crt 2>/dev/null
# 2. Un certificado por servicio, firmado por esa CA
for s in conductores pedidos; do
  openssl req -newkey rsa:2048 -nodes -subj "/CN=$s-service" -addext "subjectAltName=DNS:$s-service,DNS:localhost" \
    -keyout certs/$s.key -out certs/$s.csr 2>/dev/null
  openssl x509 -req -in certs/$s.csr -CA certs/ca.crt -CAkey certs/ca.key -CAcreateserial -copy_extensions copy \
    -days 90 -out certs/$s.crt 2>/dev/null
done
```

```bash
openssl verify -CAfile certs/ca.crt certs/conductores.crt certs/pedidos.crt
```

```salida
$ openssl verify -CAfile certs/ca.crt certs/conductores.crt certs/pedidos.crt
certs/conductores.crt: OK
certs/pedidos.crt: OK
```

Agrega `certs/` a tu `.gitignore`: las llaves no se suben al repositorio, y `ca.key` no se copia a ningún servidor.

**Ejemplo 2 · Exigir certificado**

`conductores-service/src/main/resources/application-mtls.yml`

```yaml
server:
  ssl:
    bundle: interno
    client-auth: need          # sin certificado de cliente no hay conversación

spring:
  ssl:
    bundle:
      pem:
        interno:
          reload-on-update: true   # al cambiar los archivos, se recargan sin reiniciar
          keystore:
            certificate: file:../certs/conductores.crt
            private-key: file:../certs/conductores.key
          truststore:
            certificate: file:../certs/ca.crt
```

`pedidos-service/src/main/resources/application-mtls.yml`

```yaml
spring:
  ssl:
    bundle:
      pem:
        interno:
          keystore:
            certificate: file:../certs/pedidos.crt
            private-key: file:../certs/pedidos.key
          truststore:
            certificate: file:../certs/ca.crt
  http:
    serviceclient:
      conductores:
        base-url: https://localhost:8082
        ssl:
          bundle: interno
```

Reinicia los dos con el perfil `mtls`, cada uno en su terminal:

```bash
./gradlew :conductores-service:bootRun --args='--spring.profiles.active=mtls'
./gradlew :pedidos-service:bootRun --args='--spring.profiles.active=mtls'
```

Prueba sin TLS, sin certificado de cliente y con él. Luego consulta el pedido:

```salida
$ curl -sS http://localhost:8082/actuator/health 2>&1 | head -c 200
Bad Request
This combination of host and port requires TLS.

$ curl -sS --cacert certs/ca.crt https://localhost:8082/actuator/health 2>&1
curl: (56) OpenSSL SSL_read: OpenSSL/3.0.13: error:0A00045C:SSL routines::tlsv13 alert certificate required, errno 0

$ curl -sS --cacert certs/ca.crt --cert certs/pedidos.crt --key certs/pedidos.key https://localhost:8082/actuator/health | grep -o '"status":"UP"' | head -1
"status":"UP"

$ curl -s localhost:8081/pedidos/2 -H "Authorization: Bearer $ANA"
{"id":2,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1,"conductor":"Carlos Ruiz"}
```

**Ejemplo 3 · Cambiar el certificado sin reiniciar**

Mira el número de serie del certificado que entrega el servidor, firma uno nuevo, espera 20 segundos y míralo otra vez:

```salida
$ openssl s_client -connect localhost:8082 -cert certs/pedidos.crt -key certs/pedidos.key -CAfile certs/ca.crt </dev/null 2>/dev/null | openssl x509 -noout -serial
serial=3953DE9F791C5C888BD607A9586B19AD758EF3AE

$ openssl x509 -req -in certs/conductores.csr -CA certs/ca.crt -CAkey certs/ca.key -CAcreateserial -copy_extensions copy -days 90 -out certs/conductores.crt 2>/dev/null
$ openssl x509 -in certs/conductores.crt -noout -serial
serial=3953DE9F791C5C888BD607A9586B19AD758EF3B0

$ openssl s_client -connect localhost:8082 -cert certs/pedidos.crt -key certs/pedidos.key -CAfile certs/ca.crt </dev/null 2>/dev/null | openssl x509 -noout -serial
serial=3953DE9F791C5C888BD607A9586B19AD758EF3B0
```

El proceso no se reinició y ya entrega el certificado nuevo.

#### Comprueba que funciona

1. Llama a `https://localhost:8082/actuator/health` sin `--cert`. Debes ver: `certificate required`.
2. Repite con `--cert` y `--key`. Debes ver: `"status":"UP"`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «mTLS entre servicios con SslBundles y reload-on-update», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el arranque no encuentra los archivos, `certs` debe estar en la raíz de `reparto-ms` (la ruta `../certs` sale desde la carpeta del servicio). Si el número de serie no cambia, espera unos segundos más.

### Tema 6: El error más común: confiar en X-User-Id · Integración · 25 min

#### Explicación

El error clásico es leer al usuario de una cabecera como `X-User-Id`, pensando que solo la puerta de entrada la envía. Una cabecera la escribe cualquiera: basta con poner el nombre de otro.

La identidad sale **solo** del token verificado. Y para que nadie vuelva a meter el error sin darse cuenta, lo dejas cubierto con una prueba automática.

#### Ejemplos

```animacion
ms07-error-cabecera-llave
```

**Ejemplo 1 · El error**

Cambia por un momento el método `listar` de `PedidoController` (importa `RequestHeader`):

```java
    @GetMapping
    public List<PedidoRespuesta> listar(@RequestHeader("X-User-Id") String usuario) {
        return servicio.listar(usuario);
    }
```

Reinicia `pedidos-service`. `luis`, con su propio token válido, dice ser `ana`:

```salida
$ curl -s localhost:8081/pedidos -H "Authorization: Bearer $LUIS" -H "X-User-Id: ana"
[{"id":2,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1,"conductor":null}]
```

Le llegaron los pedidos de `ana`. Devuelve `listar` a como estaba, reinicia y repite:

```salida
$ curl -s localhost:8081/pedidos -H "Authorization: Bearer $LUIS" -H "X-User-Id: ana"
[]
```

**Ejemplo 2 · Pruebas que lo vigilan**

En `pedidos-service/build.gradle.kts` agrega el starter de pruebas y haz que Gradle muestre cada prueba:

```kotlin
testImplementation("org.springframework.boot:spring-boot-starter-security-oauth2-resource-server-test")
```

```kotlin
tasks.withType<Test> {
	useJUnitPlatform()
	testLogging {
		events("passed", "failed")   // muestra el nombre de cada prueba
	}
}
```

`pedidos-service/src/test/java/co/reparto/pedidos/seguridad/PedidosSecurityTest.java`

<details>
<summary>Red de seguridad: ver código completo (56 líneas)</summary>

```java
package co.reparto.pedidos.seguridad;

import static org.mockito.Mockito.verify;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import co.reparto.pedidos.pedido.PedidoController;
import co.reparto.pedidos.pedido.PedidoService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

// Solo la capa web: no necesita base de datos, Kafka ni auth-service
@WebMvcTest(PedidoController.class)
@Import(PedidosSecurityConfig.class)
class PedidosSecurityTest {

    @Autowired
    MockMvc mockMvc;

    @MockitoBean
    PedidoService servicio;

    @MockitoBean
    JwtDecoder decodificador;

    @Test
    void sinTokenResponde401() throws Exception {
        mockMvc.perform(get("/pedidos")).andExpect(status().isUnauthorized());
    }

    @Test
    void conSoloLecturaNoPuedeCrear() throws Exception {
        mockMvc.perform(post("/pedidos")
                        .with(jwt().authorities(new SimpleGrantedAuthority("SCOPE_pedidos:read"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void elDuenioSaleDelTokenNoDeUnaCabecera() throws Exception {
        mockMvc.perform(get("/pedidos")
                        .with(jwt().jwt(j -> j.subject("luis"))
                                .authorities(new SimpleGrantedAuthority("SCOPE_pedidos:read")))
                        .header("X-User-Id", "ana"))
                .andExpect(status().isOk());

        verify(servicio).listar("luis");
    }
}
```

</details>

`pedidos-service/src/test/java/co/reparto/pedidos/seguridad/TokenRelayConfigTest.java`

```java
package co.reparto.pedidos.seguridad;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.mock.http.client.MockClientHttpRequest;
import org.springframework.mock.http.client.MockClientHttpResponse;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

class TokenRelayConfigTest {

    @AfterEach
    void limpiar() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void copiaElTokenEnLaLlamadaSaliente() throws Exception {
        Jwt jwt = Jwt.withTokenValue("token-de-prueba").header("alg", "RS256").subject("ana").build();
        SecurityContextHolder.getContext().setAuthentication(new JwtAuthenticationToken(jwt, List.of()));
        var saliente = new MockClientHttpRequest(HttpMethod.GET, URI.create("http://localhost:8082/conductores/1"));

        TokenRelayConfig.tokenRelay().intercept(saliente, new byte[0],
                (peticion, cuerpo) -> new MockClientHttpResponse(new byte[0], HttpStatus.OK));

        assertThat(saliente.getHeaders().getFirst("Authorization")).isEqualTo("Bearer token-de-prueba");
    }
}
```

```salida
$ ./gradlew :pedidos-service:test --tests "*SecurityTest" --tests "*TokenRelay*" --console=plain
> Task :pedidos-service:test
PedidosSecurityTest > elDuenioSaleDelTokenNoDeUnaCabecera() PASSED
PedidosSecurityTest > conSoloLecturaNoPuedeCrear() PASSED
PedidosSecurityTest > sinTokenResponde401() PASSED
TokenRelayConfigTest > copiaElTokenEnLaLlamadaSaliente() PASSED
BUILD SUCCESSFUL in 6s
```

Con el error del ejemplo 1 puesto, `elDuenioSaleDelTokenNoDeUnaCabecera` falla: esperaba `listar("luis")` y recibió `listar("ana")`.

#### Comprueba que funciona

1. Ejecuta las pruebas. Debes ver: cuatro líneas `PASSED` y `BUILD SUCCESSFUL`.
2. Pon otra vez el `listar` con `X-User-Id` y repite. Debes ver: `FAILED` en `elDuenioSaleDelTokenNoDeUnaCabecera`. Después deja el código correcto.

**Rompe y comprueba · 2 min:** llama a un endpoint protegido quitando el token JWT (o usando `X-User-Id` sin autenticar) y corre las pruebas. El acceso debe rechazarse; restaura el token válido para volver a verde.

**Si no ves eso:** si las pruebas no compilan, falta el `testImplementation` del resource server. Si el paso 2 pasa en verde, no guardaste el controlador.

**Para ir más allá:** la documentación de [Spring Security Resource Server](https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html) y de [SSL Bundles](https://docs.spring.io/spring-boot/reference/features/ssl.html).

## Autoevaluación del capítulo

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
