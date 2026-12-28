# Módulo 2: Backend seguro con Spring Boot y PostgreSQL

> **Avance del proyecto: 25 % → 45 %** — Construyes los archivos `build.gradle.kts`, las clases principales, `PedidoController`, la configuración completa de Keycloak (`reparto-realm.json`), la seguridad por scopes y la comunicación mTLS entre servicios hasta ver responder las APIs en vivo.

**Vienes de:** [Módulo 1: Dominio y contrato de la API](/curso/farologistica-360/1).

**Sigues con:** [Módulo 3: Portal de operaciones con Angular](/curso/farologistica-360/3).

### Tema 1: Límites de servicio y persistencia · Aplicación · 45 min

#### Explicación

Piensa en un restaurante: el **controlador (`PedidoController`)** es el mesero que atiende peticiones HTTP en la puerta; el **servicio (`PedidoAsignacionService`)** es el cocinero que ejecuta las reglas; y el **repositorio (`PedidoRepository`)** es el encargado de la despensa (PostgreSQL). Separar estas tres capas mantiene el código ordenado y fácil de probar.

Un error muy común al empezar es dejar `@Transactional` encima de un método que llama por red a otro microservicio: sería como mantener cerrada la despensa entera mientras el mesero sale a la calle a preguntar un dato.

Por eso `PedidoController.asignar(...)` primero verifica rápido que el pedido es tuyo (`buscarPropio`), luego consulta a `ConductoresClient` fuera de transacción y finalmente abre una transacción corta en `PedidoAsignacionService` para guardar el cambio.

**Conceptos nuevos en este tema:**
- **`@Transactional`:** abre una transacción en PostgreSQL; si ocurre una excepción, revierte automáticamente todos los cambios para no dejar datos a medias.
- **`open-in-view: false`:** evita que Hibernate mantenga la conexión abierta durante toda la petición HTTP, forzando consultas limpias y explícitas.
- **Pool de conexiones JDBC (HikariCP):** conjunto limitado de conexiones hacia PostgreSQL; nunca debe quedar ocupado esperando llamadas HTTP externas.

#### Ejemplos

**Qué vas a lograr visualmente en este módulo:**

![Pantalla real de inicio de sesión OAuth 2.0 + PKCE en Keycloak para el realm reparto](./figures/02-keycloak-login.png)

**Recorrido interactivo — JWT con Keycloak y mTLS entre microservicios:**

```animacion
fl02-mtls-keycloak
```

```pasos
titulo: Capas de seguridad real que protege el backend
paso: Genera una CA local y certificados individuales para pedidos-service y conductores-service con generate-certs.sh.
paso: Levanta Keycloak con reparto-realm.json para emitir tokens JWT con scopes granulares (pedidos:read, pedidos:write).
paso: Exige autenticación mTLS (client-auth: need) en conductores-service para que ningún proceso externo pueda consultarlo.
paso: Comprueba los 11 controles de seguridad y permisos ejecutando bash scripts/verify-live.sh.
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'actorBkg': '#dbeafe', 'actorBorder': '#2563eb', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'labelBoxBkgColor': '#f8fafc', 'edgeLabelBackground': '#ffffff'}}}%%
sequenceDiagram
    participant Ctrl as PedidoController
    participant Cond as ConductoresClient (mTLS)
    participant Tx as PedidoAsignacionService
    participant DB as PostgreSQL
    Ctrl->>DB: 1. buscarPropio(id, sub)
    Ctrl->>Cond: 2. buscar(conductorId) sin transacción
    Ctrl->>Tx: 3. registrarAsignacion() (@Transactional)
    Tx->>DB: 4. Guarda ASIGNADO + EventoPedido
```

**Paso 1 — Archivos Gradle y clases `@SpringBootApplication` de ambos servicios**

```kotlin
// conductores-service/build.gradle.kts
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
	implementation("org.springframework.boot:spring-boot-starter-security-oauth2-resource-server")
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	testImplementation("org.springframework.boot:spring-boot-starter-actuator-test")
	testImplementation("org.springframework.boot:spring-boot-starter-security-oauth2-resource-server-test")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.withType<Test> {
	useJUnitPlatform()
}
```

<details>
<summary>Red de seguridad: comparar con el archivo completo — pedidos-service/build.gradle.kts (45 líneas)</summary>

```kotlin
// pedidos-service/build.gradle.kts
plugins {
	java
	id("org.springframework.boot") version "4.2.0"
	id("io.spring.dependency-management") version "1.1.7"
}

group = "co.reparto"
version = "0.0.1-SNAPSHOT"

val awsSdkVersion = "2.60.4"

java {
	toolchain {
		languageVersion = JavaLanguageVersion.of(25)
	}
}

repositories {
	mavenCentral()
}

dependencies {
	implementation(platform("software.amazon.awssdk:bom:$awsSdkVersion"))
	implementation("software.amazon.awssdk:s3")
	implementation("software.amazon.awssdk:sqs")
	implementation("org.springframework.boot:spring-boot-starter-actuator")
	implementation("org.springframework.boot:spring-boot-starter-data-jpa")
	implementation("org.springframework.boot:spring-boot-starter-jackson")
	implementation("org.springframework.boot:spring-boot-starter-restclient")
	implementation("org.springframework.boot:spring-boot-starter-security-oauth2-resource-server")
	implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	runtimeOnly("org.postgresql:postgresql")
	testImplementation("org.springframework.boot:spring-boot-starter-actuator-test")
	testImplementation("org.springframework.boot:spring-boot-starter-data-jpa-test")
	testImplementation("org.springframework.boot:spring-boot-starter-security-oauth2-resource-server-test")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testRuntimeOnly("com.h2database:h2")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.withType<Test> {
	useJUnitPlatform()
}
```

</details>

```java
// conductores-service/src/main/java/co/reparto/conductores/ConductoresServiceApplication.java
package co.reparto.conductores;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class ConductoresServiceApplication {

	public static void main(String[] args) {
		SpringApplication.run(ConductoresServiceApplication.class, args);
	}
}
```

```java
// pedidos-service/src/main/java/co/reparto/pedidos/PedidosServiceApplication.java
package co.reparto.pedidos;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class PedidosServiceApplication {

	public static void main(String[] args) {
		SpringApplication.run(PedidosServiceApplication.class, args);
	}
}
```

**Paso 2 — Crear `pedidos-service/src/main/resources/application.yml` y `PedidoAsignacionService.java`**

<details>
<summary>Red de seguridad: comparar con el archivo completo — pedidos-service/src/main/resources/application.yml (55 líneas)</summary>

```yaml
# pedidos-service/src/main/resources/application.yml
spring:
  application:
    name: pedidos-service
  servlet:
    multipart:
      max-file-size: 10MB
      max-request-size: 11MB
  datasource:
    url: jdbc:postgresql://localhost:5433/pedidos
    username: pedidos
    password: local-only
  jpa:
    hibernate:
      ddl-auto: update
    open-in-view: false
  security:
    oauth2:
      resourceserver:
        jwt:
          issuer-uri: ${REPARTO_JWT_ISSUER_URI:http://localhost:8180/realms/reparto}
          jwk-set-uri: ${REPARTO_JWK_SET_URI:http://localhost:8180/realms/reparto/protocol/openid-connect/certs}

server:
  port: 8081

reparto:
  conductores-url: ${REPARTO_CONDUCTORES_URL:https://localhost:8082}

farologistica:
  aws:
    endpoint: ${FAROLOGISTICA_AWS_ENDPOINT:http://127.0.0.1:4566}
    region: ${FAROLOGISTICA_AWS_REGION:us-east-1}
    access-key: ${FAROLOGISTICA_AWS_ACCESS_KEY:test}
    secret-key: ${FAROLOGISTICA_AWS_SECRET_KEY:test}
    evidence-bucket: ${FAROLOGISTICA_EVIDENCE_BUCKET:farologistica-evidencias}
    evidence-queue: ${FAROLOGISTICA_EVIDENCE_QUEUE:farologistica-procesamiento-evidencias}
    max-evidence-bytes: ${FAROLOGISTICA_MAX_EVIDENCE_BYTES:10485760}
  worker:
    poll-delay: ${FAROLOGISTICA_WORKER_POLL_DELAY:5000}

---
spring:
  config:
    activate:
      on-profile: "!test"
  ssl:
    bundle:
      pem:
        pedidos-mtls:
          keystore:
            certificate: ${PEDIDOS_MTLS_CERTIFICATE:file:../certs/pedidos.crt}
            private-key: ${PEDIDOS_MTLS_PRIVATE_KEY:file:../certs/pedidos.key}
          truststore:
            certificate: ${REPARTO_MTLS_CA_CERTIFICATE:file:../certs/ca.crt}
```

</details>

```java
// pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidoAsignacionService.java
package co.reparto.pedidos.pedido;

import co.reparto.pedidos.conductor.Conductor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Persiste la asignación de conductor en una transacción corta sin retener conexiones JDBC durante llamadas HTTP.
 */
@Service
public class PedidoAsignacionService {

    private final PedidoRepository pedidos;
    private final EventoPedidoRepository eventos;

    public PedidoAsignacionService(PedidoRepository pedidos, EventoPedidoRepository eventos) {
        this.pedidos = pedidos;
        this.eventos = eventos;
    }

    @Transactional
    public PedidoRespuesta registrarAsignacion(Long id, String clienteId, Conductor conductor) {
        Pedido pedido = pedidos.findByIdAndClienteId(id, clienteId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el pedido " + id));
        pedido.asignar(conductor.id(), conductor.nombre());
        eventos.save(new EventoPedido(pedido, clienteId, pedido.getEstado(), null));
        return PedidoRespuesta.desde(pedido);
    }
}
```

**Paso 3 — Crear `PedidoController.java` completo**

<details>
<summary>Red de seguridad: comparar con el archivo completo — pedidos-service/src/main/java/co/reparto/pedidos/pedido/Pedi (179 líneas)</summary>

```java
// pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidoController.java
package co.reparto.pedidos.pedido;

import co.reparto.pedidos.conductor.Conductor;
import co.reparto.pedidos.conductor.ConductoresClient;
import co.reparto.pedidos.evidencia.EvidenciaRespuesta;
import co.reparto.pedidos.evidencia.EvidenciaService;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/pedidos")
public class PedidoController {

    private final PedidoRepository pedidos;
    private final EventoPedidoRepository eventos;
    private final ConductoresClient conductores;
    private final EvidenciaService evidencia;
    private final PedidoAsignacionService asignaciones;

    public PedidoController(
            PedidoRepository pedidos,
            EventoPedidoRepository eventos,
            ConductoresClient conductores,
            EvidenciaService evidencia,
            PedidoAsignacionService asignaciones) {
        this.pedidos = pedidos;
        this.eventos = eventos;
        this.conductores = conductores;
        this.evidencia = evidencia;
        this.asignaciones = asignaciones;
    }

    @PostMapping
    @Transactional
    public ResponseEntity<PedidoRespuesta> crear(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CrearPedidoRequest request) {
        Pedido pedido = pedidos.save(new Pedido(
                jwt.getSubject(),
                request.cliente(),
                request.direccion(),
                request.valor()));
        eventos.save(new EventoPedido(pedido, jwt.getSubject(), EstadoPedido.CREADO, null));
        return ResponseEntity.created(URI.create("/pedidos/" + pedido.getId()))
                .body(PedidoRespuesta.desde(pedido));
    }

    @GetMapping
    public List<PedidoRespuesta> listar(@AuthenticationPrincipal Jwt jwt) {
        return pedidos.findAllByClienteIdOrderById(jwt.getSubject())
                .stream()
                .map(PedidoRespuesta::desde)
                .toList();
    }

    @GetMapping("/asignados")
    public List<PedidoRespuesta> listarAsignados(@AuthenticationPrincipal Jwt jwt) {
        long conductorId = conductorId(jwt);
        return pedidos.findAllByConductorIdOrderById(conductorId)
                .stream()
                .map(PedidoRespuesta::desde)
                .toList();
    }

    @GetMapping("/{id}")
    public PedidoRespuesta buscar(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return PedidoRespuesta.desde(buscarAccesible(id, jwt));
    }

    @PutMapping("/{id}/conductor/{conductorId}")
    public PedidoRespuesta asignar(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @PathVariable long conductorId) {
        buscarPropio(id, jwt.getSubject());
        Conductor conductor = conductores.buscar(conductorId);
        return asignaciones.registrarAsignacion(id, jwt.getSubject(), conductor);
    }

    @PatchMapping("/{id}/estado")
    @Transactional
    public PedidoRespuesta cambiarEstado(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @Valid @RequestBody CambiarEstadoRequest request) {
        if (idempotencyKey.isBlank() || idempotencyKey.length() > 120) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Idempotency-Key debe tener entre 1 y 120 caracteres.");
        }

        Pedido pedido = buscarAccesible(id, jwt);
        var eventoPrevio = eventos.findByPedidoIdAndIdempotencyKey(id, idempotencyKey);
        if (eventoPrevio.isPresent()) {
            EventoPedido evento = eventoPrevio.get();
            if (!evento.getActorId().equals(jwt.getSubject()) || evento.getEstado() != request.estado()) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Idempotency-Key ya fue usada para otra operación.");
            }
            return PedidoRespuesta.desde(pedido);
        }

        pedido.cambiarEstado(request.estado());
        eventos.save(new EventoPedido(pedido, jwt.getSubject(), request.estado(), idempotencyKey));
        return PedidoRespuesta.desde(pedido);
    }

    @GetMapping("/{id}/eventos")
    public List<EventoPedidoRespuesta> eventos(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id) {
        buscarAccesible(id, jwt);
        return eventos.findAllByPedidoIdOrderByCreadoEnAsc(id)
                .stream()
                .map(EventoPedidoRespuesta::desde)
                .toList();
    }

    @PostMapping(path = "/{id}/evidencias", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    public ResponseEntity<EvidenciaRespuesta> cargarEvidencia(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @RequestParam("file") MultipartFile archivo) {
        Pedido pedido = buscarAccesible(id, jwt);
        EvidenciaRespuesta respuesta = evidencia.registrar(pedido, jwt.getSubject(), idempotencyKey, archivo);
        return ResponseEntity.accepted().body(respuesta);
    }

    private Pedido buscarPropio(Long id, String clienteId) {
        return pedidos.findByIdAndClienteId(id, clienteId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el pedido " + id));
    }

    private Pedido buscarAccesible(Long id, Jwt jwt) {
        Pedido pedido = pedidos.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el pedido " + id));
        String conductorClaim = jwt.getClaimAsString("conductor_id");
        boolean esPropietario = pedido.getClienteId().equals(jwt.getSubject());
        boolean esConductorAsignado = conductorClaim != null
                && pedido.getConductorId() != null
                && conductorClaim.equals(pedido.getConductorId().toString());
        if (!esPropietario && !esConductorAsignado) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el pedido " + id);
        }
        return pedido;
    }

    private long conductorId(Jwt jwt) {
        String claim = jwt.getClaimAsString("conductor_id");
        if (claim == null || claim.isBlank()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "El usuario no tiene un conductor asignado.");
        }
        try {
            return Long.parseLong(claim);
        } catch (NumberFormatException exception) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "La identidad de conductor no es válida.", exception);
        }
    }
}
```

**Nombres que aparecen aquí por primera vez:**

- `@RequestParam`: toma un valor de la petición por su nombre.
- `@RequestHeader`: toma un encabezado de la petición.
- `@PostMapping`: atiende las peticiones POST (crear).
- `@Valid`: aplica las validaciones del objeto antes de entrar al método.
- `@PutMapping`: atiende las peticiones PUT (reemplazar o actualizar).
- `@PathVariable`: toma un valor de la dirección, como el id.
- `@PatchMapping`: atiende las peticiones PATCH (cambiar una parte).

</details>

**Línea por línea — cómo trabaja `PedidoController`:**

- `@AuthenticationPrincipal Jwt jwt`: Spring inyecta el token ya verificado; `jwt.getSubject()` da el ID único del usuario autenticado (`ana` o `bruno`).
- `buscarAccesible(id, jwt)`: permite acceso solo si `clienteId == jwt.sub` o si `conductorId == claim("conductor_id")`; de lo contrario responde `404` para no revelar si el ID existe.
- `cambiarEstado(...)`: busca primero `(id, idempotencyKey)` en `pedido_eventos`; si ya existe con igual actor y estado devuelve `200 OK`, si difiere devuelve `409 Conflict`.
- `asignar(...)`: no lleva `@Transactional`, llama a `conductores.buscar(conductorId)` por mTLS y delega el guardado a `PedidoAsignacionService`.

```salida
Gradle multi-proyecto listo:
- :conductores-service (web + actuator + oauth2-resource-server)
- :pedidos-service (web + data-jpa + postgres + restclient + s3/sqs)
- PedidoController + PedidoAsignacionService implementados completos
```

**Evidencia real de compilación y pruebas con JDK 25 (sin carpeta `certs/`):**

```salida
> Task :conductores-service:test
> Task :pedidos-service:compileJava
> Task :pedidos-service:test
BUILD SUCCESSFUL in 13s
```

#### Comprueba que funciona

1. Si cambias el puerto de PostgreSQL local (`5433` en Compose para no chocar con instalaciones previas en `5432`), mantén el mismo puerto en `application.yml`.

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Límites de servicio y persistencia», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 2: Inicio de sesión con OIDC · Aplicación · 45 min

#### Explicación

En lugar de programar contraseñas y pantallas de login a mano (donde es muy fácil cometer fallos de seguridad), delegamos la identidad a **Keycloak**, un servidor especializado que actúa como la oficina de pasaportes del sistema.

Cuando `ana` o `bruno` inician sesión, Keycloak les entrega un **JWT** firmado digitalmente (un texto largo dividido en 3 partes por puntos: cabecera, datos y firma). El backend revisa esa firma con la clave pública de Keycloak sin necesidad de conocer la contraseña del usuario.

En el archivo `reparto-realm.json` definimos tres clientes públicos (`reparto-cli`, `farologistica-web` y `farologistica-mobile`), los permisos `pedidos:read` y `pedidos:write`, y un **Protocol Mapper** que pega `"conductor_id": "1"` dentro del token de `bruno`.

**Conceptos nuevos en este tema:**
- **OIDC + PKCE (`S256`):** flujo estándar de inicio de sesión para apps web y móviles sin contraseña fija ni secreto de cliente en el dispositivo.
- **JWKS (`jwk-set-uri`):** lista de claves públicas que Keycloak expone para que Spring verifique matemáticamente la firma de cada JWT sin pedir permisos en cada petición.
- **`STATELESS`:** la API no guarda sesiones ni cookies en memoria; cada petición trae su propio `Authorization: Bearer <JWT>`.

#### Ejemplos

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'actorBkg': '#dbeafe', 'actorBorder': '#2563eb', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'labelBoxBkgColor': '#f8fafc', 'edgeLabelBackground': '#ffffff'}}}%%
sequenceDiagram
    participant App as Cliente (Web / Móvil / CLI)
    participant KC as Keycloak (:8180)
    participant API as Pedidos API (:8081)
    App->>KC: Login OIDC (PKCE S256)
    KC-->>App: Access Token JWT (sub + scope + conductor_id)
    App->>API: Petición con Authorization: Bearer JWT
    API->>KC: Obtiene claves JWKS (red Docker)
    API-->>App: 200 OK / 401 / 403
```

**Archivo completo — `keycloak/reparto-realm.json`**

<details>
<summary>Archivo completo: keycloak/reparto-realm.json (realm reparto, 3 clientes, scopes y usuarios ana/bruno)</summary>

```json
{
  "realm": "reparto",
  "enabled": true,
  "clients": [
    {
      "clientId": "reparto-cli",
      "enabled": true,
      "protocol": "openid-connect",
      "publicClient": true,
      "directAccessGrantsEnabled": true,
      "standardFlowEnabled": false,
      "defaultClientScopes": [
        "basic"
      ],
      "optionalClientScopes": [
        "pedidos:read",
        "pedidos:write"
      ]
    },
    {
      "clientId": "farologistica-web",
      "enabled": true,
      "protocol": "openid-connect",
      "publicClient": true,
      "standardFlowEnabled": true,
      "directAccessGrantsEnabled": false,
      "redirectUris": [
        "http://localhost:4200/*"
      ],
      "webOrigins": [
        "http://localhost:4200"
      ],
      "attributes": {
        "pkce.code.challenge.method": "S256"
      },
      "defaultClientScopes": [
        "basic",
        "pedidos:read",
        "pedidos:write"
      ]
    },
    {
      "clientId": "farologistica-mobile",
      "enabled": true,
      "protocol": "openid-connect",
      "publicClient": true,
      "standardFlowEnabled": true,
      "directAccessGrantsEnabled": false,
      "redirectUris": [
        "co.farolab.farologistica:/oauthredirect"
      ],
      "webOrigins": [],
      "attributes": {
        "pkce.code.challenge.method": "S256"
      },
      "defaultClientScopes": [
        "basic",
        "pedidos:read",
        "pedidos:write"
      ]
    }
  ],
  "clientScopes": [
    {
      "name": "basic",
      "protocol": "openid-connect",
      "protocolMappers": [
        {
          "name": "sub",
          "protocol": "openid-connect",
          "protocolMapper": "oidc-sub-mapper",
          "consentRequired": false,
          "config": {
            "access.token.claim": "true",
            "introspection.token.claim": "true"
          }
        },
        {
          "name": "conductor_id",
          "protocol": "openid-connect",
          "protocolMapper": "oidc-usermodel-attribute-mapper",
          "consentRequired": false,
          "config": {
            "user.attribute": "conductor_id",
            "claim.name": "conductor_id",
            "jsonType.label": "String",
            "id.token.claim": "false",
            "access.token.claim": "true",
            "userinfo.token.claim": "false"
          }
        }
      ]
    },
    {
      "name": "pedidos:read",
      "protocol": "openid-connect"
    },
    {
      "name": "pedidos:write",
      "protocol": "openid-connect"
    }
  ],
  "users": [
    {
      "username": "ana",
      "firstName": "Ana",
      "lastName": "Rojas",
      "email": "ana@example.test",
      "enabled": true,
      "emailVerified": true,
      "requiredActions": [],
      "credentials": [
        {
          "type": "password",
          "value": "ana-local-only",
          "temporary": false
        }
      ]
    },
    {
      "username": "bruno",
      "firstName": "Bruno",
      "lastName": "Díaz",
      "email": "bruno@example.test",
      "enabled": true,
      "emailVerified": true,
      "attributes": {
        "conductor_id": ["1"]
      },
      "requiredActions": [],
      "credentials": [
        {
          "type": "password",
          "value": "bruno-local-only",
          "temporary": false
        }
      ]
    }
  ]
}
```

</details>

**Archivos completos — Seguridad Spring en ambos servicios**

<details>
<summary>Red de seguridad: comparar con el archivo completo — pedidos-service/src/main/java/co/reparto/pedidos/seguridad/P (65 líneas)</summary>

```java
// pedidos-service/src/main/java/co/reparto/pedidos/seguridad/PedidosSecurityConfig.java
package co.reparto.pedidos.seguridad;

import static org.springframework.security.config.Customizer.withDefaults;

import jakarta.servlet.DispatcherType;
import java.util.List;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authorization.AuthorityAuthorizationManager;
import org.springframework.security.authorization.AuthorizationManagers;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
public class PedidosSecurityConfig {

    @Bean
    SecurityFilterChain pedidosFilterChain(HttpSecurity http) throws Exception {
        return http
                .csrf(csrf -> csrf.disable())
                .cors(withDefaults())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(authorize -> authorize
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        .requestMatchers("/actuator/health/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/pedidos").hasAuthority("SCOPE_pedidos:write")
                        .requestMatchers(HttpMethod.POST, "/pedidos/*/evidencias")
                        .hasAuthority("SCOPE_pedidos:write")
                        .requestMatchers(HttpMethod.GET, "/pedidos", "/pedidos/*")
                        .hasAuthority("SCOPE_pedidos:read")
                        // Asignar reenvía el JWT a conductores-service (exige pedidos:read): se piden ambos scopes
                        .requestMatchers(HttpMethod.PUT, "/pedidos/*/conductor/*")
                        .access(AuthorizationManagers.allOf(
                                AuthorityAuthorizationManager.hasAuthority("SCOPE_pedidos:write"),
                                AuthorityAuthorizationManager.hasAuthority("SCOPE_pedidos:read")))
                        .requestMatchers(HttpMethod.PATCH, "/pedidos/*/estado")
                        .hasAuthority("SCOPE_pedidos:write")
                        .requestMatchers(HttpMethod.GET, "/pedidos/*/eventos")
                        .hasAuthority("SCOPE_pedidos:read")
                        .anyRequest().denyAll())
                .oauth2ResourceServer(resourceServer -> resourceServer.jwt(withDefaults()))
                .build();
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration cors = new CorsConfiguration();
        cors.setAllowedOrigins(List.of("http://localhost:4200", "http://127.0.0.1:4200"));
        cors.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "OPTIONS"));
        cors.setAllowedHeaders(List.of("Authorization", "Content-Type", "Idempotency-Key"));
        cors.setExposedHeaders(List.of("Location"));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", cors);
        return source;
    }
}
```

**Nombres que aparecen aquí por primera vez:**

- `@Bean`: lo que devuelve este método queda disponible para toda la aplicación.
- `@Configuration`: la clase declara piezas que Spring debe crear.

</details>

```java
// conductores-service/src/main/java/co/reparto/conductores/seguridad/ConductoresSecurityConfig.java
package co.reparto.conductores.seguridad;

import static org.springframework.security.config.Customizer.withDefaults;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class ConductoresSecurityConfig {

    @Bean
    SecurityFilterChain conductoresFilterChain(HttpSecurity http) throws Exception {
        return http
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(authorize -> authorize
                        .requestMatchers("/actuator/health/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/conductores/**")
                        .hasAuthority("SCOPE_pedidos:read")
                        .anyRequest().denyAll())
                .oauth2ResourceServer(resourceServer -> resourceServer.jwt(withDefaults()))
                .build();
    }
}
```

```bash
curl -fsS http://localhost:8180/realms/reparto/.well-known/openid-configuration | jq '{issuer, jwks_uri}'
```

```salida
{
  "issuer": "http://localhost:8180/realms/reparto",
  "jwks_uri": "http://localhost:8180/realms/reparto/protocol/openid-connect/certs"
}
```

**Así se ve el inicio de sesión real en Keycloak (`http://localhost:8180/realms/reparto`):**

![Pantalla real de inicio de sesión OIDC en Keycloak con el realm reparto](./figures/02-keycloak-login.png)

#### Comprueba que funciona

1. Observa en `PedidosSecurityConfig` la anotación `@ConditionalOnWebApplication(SERVLET)`: así el futuro `evidence-worker` (que corre sin servidor web) reutiliza el mismo JAR sin intentar crear filtros HTTP.
2. Si Keycloak dentro de Docker emite tokens con `iss = http://localhost:8180/realms/reparto`, los contenedores deben validar `REPARTO_JWT_ISSUER_URI=http://localhost:8180/realms/reparto` mientras descargan llaves desde `REPARTO_JWK_SET_URI=http://keycloak:8080/...`.

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Inicio de sesión con OIDC», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 3: Autorización por recurso y comunicación segura · Aplicación · 50 min

#### Explicación

Cuando entras a un banco en internet usas HTTPS: solo el servidor te demuestra quién es mediante un certificado digital. Entre microservicios internos vamos un paso más allá con **mTLS (TLS mutuo)**: es como una puerta blindada donde **ambos lados** deben mostrar una cédula digital firmada por el mismo notario (nuestra **CA local** `ca.crt`).

Así, si alguien en la red intenta llamar directamente a `https://localhost:8082/conductores/1` sin el certificado cliente `pedidos.crt`, el servidor corta la conexión antes siquiera de leer la petición HTTP.

Además aplicamos **JWT Relay**: `TokenRelayInterceptor` reenvía el token del usuario original dentro de la llamada interna para tener doble capa de seguridad (identidad del servidor + identidad del usuario).

**Conceptos nuevos en este tema:**
- **CA local (`ca.crt` / `ca.key`):** autoridad certificadora propia del laboratorio que firma los certificados de ambos microservicios.
- **mTLS (`client-auth: need`):** TLS bidireccional donde tanto el servidor (`conductores-service`) como el cliente (`pedidos-service`) demuestran su identidad con certificados firmados por la misma CA.
- **Perfil `"!test"`:** activa la carga de certificados mTLS en ejecución normal y Docker, pero la desactiva en pruebas unitarias donde `certs/` no existe en disco.

#### Ejemplos

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'actorBkg': '#dbeafe', 'actorBorder': '#2563eb', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'labelBoxBkgColor': '#f8fafc', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
    P[pedidos-service] -->|SSL Bundle pedidos-mtls + Bearer JWT| C[conductores-service :8082]
    C -->|Valida cert cliente contra ca.crt| TLS[Handshake mTLS OK]
    Anon[Cliente sin cert cliente] -. rechazado en TLS .-> C
```

**Paso 1 — Extensiones X.509 y script `scripts/generate-certs.sh` completo**

```ini
# scripts/conductores-cert.ext
basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature,keyEncipherment
extendedKeyUsage=serverAuth
subjectAltName=DNS:localhost,DNS:conductores-service,IP:127.0.0.1
```

```ini
# scripts/pedidos-cert.ext
basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature,keyEncipherment
extendedKeyUsage=clientAuth
```

```bash
# scripts/generate-certs.sh
#!/usr/bin/env bash
set -euo pipefail

mkdir -p certs
if [[ -e certs/ca.key || -e certs/conductores.key || -e certs/pedidos.key ]]; then
  echo "Ya hay certificados. No se sobrescribieron; inspecciona certs/ antes de regenerarlos." >&2
  exit 1
fi

openssl req -x509 -newkey rsa:2048 -nodes -sha256 -days 365 \
  -keyout certs/ca.key \
  -out certs/ca.crt \
  -subj "/CN=reparto-local-ca" \
  -addext "basicConstraints=critical,CA:TRUE,pathlen:0" \
  -addext "keyUsage=critical,keyCertSign,cRLSign"

openssl req -new -newkey rsa:2048 -nodes \
  -keyout certs/conductores.key \
  -out certs/conductores.csr \
  -subj "/CN=localhost"
openssl x509 -req -in certs/conductores.csr \
  -CA certs/ca.crt -CAkey certs/ca.key -CAcreateserial \
  -out certs/conductores.crt -days 365 -sha256 \
  -extfile scripts/conductores-cert.ext

openssl req -new -newkey rsa:2048 -nodes \
  -keyout certs/pedidos.key \
  -out certs/pedidos.csr \
  -subj "/CN=pedidos-service"
openssl x509 -req -in certs/pedidos.csr \
  -CA certs/ca.crt -CAkey certs/ca.key -CAserial certs/ca.srl \
  -out certs/pedidos.crt -days 365 -sha256 \
  -extfile scripts/pedidos-cert.ext

chmod 600 certs/ca.key
# Llaves efímeras de laboratorio local montadas en solo lectura para el usuario no-root `app` en Docker.
chmod 644 certs/conductores.key certs/pedidos.key

echo "Certificados de laboratorio creados en certs/."
```

**Nombres que aparecen aquí por primera vez:**

- `chmod`: cambia quién puede leer, escribir o ejecutar un archivo.

**Paso 2 — Configurar `conductores-service/src/main/resources/application.yml` y el cliente mTLS en `pedidos-service`**

```yaml
# conductores-service/src/main/resources/application.yml
spring:
  application:
    name: conductores-service
  security:
    oauth2:
      resourceserver:
        jwt:
          issuer-uri: ${REPARTO_JWT_ISSUER_URI:http://localhost:8180/realms/reparto}
          jwk-set-uri: ${REPARTO_JWK_SET_URI:http://localhost:8180/realms/reparto/protocol/openid-connect/certs}

server:
  port: 8082

---
spring:
  config:
    activate:
      on-profile: "!test"
  ssl:
    bundle:
      pem:
        conductores-mtls:
          reload-on-update: true
          keystore:
            certificate: ${CONDUCTORES_MTLS_CERTIFICATE:file:../certs/conductores.crt}
            private-key: ${CONDUCTORES_MTLS_PRIVATE_KEY:file:../certs/conductores.key}
          truststore:
            certificate: ${REPARTO_MTLS_CA_CERTIFICATE:file:../certs/ca.crt}

server:
  ssl:
    bundle: conductores-mtls
    client-auth: need
```

```java
// pedidos-service/src/main/java/co/reparto/pedidos/seguridad/TokenRelayInterceptor.java
package co.reparto.pedidos.seguridad;

import java.io.IOException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpRequest;
import org.springframework.http.client.ClientHttpRequestExecution;
import org.springframework.http.client.ClientHttpRequestInterceptor;
import org.springframework.http.client.ClientHttpResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

public class TokenRelayInterceptor implements ClientHttpRequestInterceptor {

    @Override
    public ClientHttpResponse intercept(
            HttpRequest request,
            byte[] body,
            ClientHttpRequestExecution execution) throws IOException {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (!(authentication instanceof JwtAuthenticationToken jwtAuthentication)) {
            throw new IllegalStateException("La llamada interna requiere una autenticación JWT.");
        }
        request.getHeaders().set(HttpHeaders.AUTHORIZATION, "Bearer " + jwtAuthentication.getToken().getTokenValue());
        return execution.execute(request, body);
    }
}
```

**Nombres que aparecen aquí por primera vez:**

- `@Override`: avisa al compilador que este método reemplaza uno heredado; si no coincide, da error.

```java
// pedidos-service/src/main/java/co/reparto/pedidos/config/ConductoresHttpConfig.java
package co.reparto.pedidos.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.restclient.autoconfigure.RestClientSsl;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.web.client.RestClient;
import co.reparto.pedidos.seguridad.TokenRelayInterceptor;

@Configuration(proxyBeanMethods = false)
@Profile("!test")
public class ConductoresHttpConfig {

    @Bean
    RestClient conductoresRestClient(
            RestClient.Builder builder,
            RestClientSsl ssl,
            @Value("${reparto.conductores-url}") String conductoresUrl) {
        return builder
                .baseUrl(conductoresUrl)
                .apply(ssl.fromBundle("pedidos-mtls"))
                .requestInterceptor(new TokenRelayInterceptor())
                .build();
    }
}
```

**Nombres que aparecen aquí por primera vez:**

- `@Value`: inyecta un valor de la configuración.
- `@Profile`: la pieza solo existe cuando ese perfil está activo.

```java
// pedidos-service/src/main/java/co/reparto/pedidos/conductor/ConductoresClient.java
package co.reparto.pedidos.conductor;

import java.util.Objects;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class ConductoresClient {

    private final RestClient conductores;

    public ConductoresClient(RestClient conductoresRestClient) {
        this.conductores = conductoresRestClient;
    }

    public Conductor buscar(long id) {
        Conductor conductor = conductores.get()
                .uri("/conductores/{id}", id)
                .retrieve()
                .body(Conductor.class);
        return Objects.requireNonNull(conductor, "conductores-service devolvió una respuesta vacía.");
    }
}
```

**Nombres que aparecen aquí por primera vez:**

- `@Component`: Spring crea un objeto de la clase y lo entrega a quien lo pida.

**Qué ocurre paso a paso cuando `ana` asigna el conductor `1`:**
1. `PedidoController.asignar` comprueba en PostgreSQL que el pedido existe y pertenece a `ana`.
2. `ConductoresClient.buscar(1)` usa el `RestClient` configurado en `ConductoresHttpConfig` con el bundle `pedidos-mtls`.
3. `TokenRelayInterceptor` toma el JWT de `ana` del `SecurityContextHolder` y lo añade en `Authorization: Bearer ...`.
4. `conductores-service` valida primero el certificado cliente (`pedidos.crt`) contra `ca.crt`, luego valida el JWT con `SCOPE_pedidos:read` y devuelve `{"id":1,"nombre":"Carlos Ruiz","placa":"ABC123"}`.
5. `PedidoAsignacionService` abre una transacción corta, marca el pedido `ASIGNADO` y registra el evento en `pedido_eventos`.

```bash
chmod +x scripts/generate-certs.sh && ./scripts/generate-certs.sh
curl -sS --cacert certs/ca.crt --cert certs/pedidos.crt --key certs/pedidos.key \
  -H "Authorization: Bearer $TOKEN" https://localhost:8082/conductores/1
```

```salida
{"id":1,"nombre":"Carlos Ruiz","placa":"ABC123"}
(Sin --cert y --key, la conexión es rechazada en el handshake TLS)
```

**Evidencia real en ejecución viva (`bash scripts/verify-live.sh`):**

```salida
OK: GET /pedidos sin JWT -> 401
OK: POST /pedidos con solo scope de lectura -> 403
OK: crear pedido con scope de escritura -> 201
OK: otro usuario no puede leer el pedido -> 404
OK: el propietario sí puede leer su pedido -> 200
OK: asignar conductor con relay JWT y mTLS -> 200
OK: conductor consulta su ruta asignada -> 200
OK: el conductor solo recibe pedidos asociados a su identidad
OK: conductor inicia la ruta del pedido asignado -> 200
OK: conductores-service rechaza conexiones sin certificado cliente
OK: acceso mTLS directo con certificado cliente -> 200
Pedido probado: 1
```

#### Comprueba que funciona

1. **Hito 45 % completado:** tienes completos ambos microservicios (`conductores-service` y `pedidos-service`), Keycloak (`reparto-realm.json`) y la infraestructura mTLS (`generate-certs.sh`).
2. Comprueba que `certs/` contiene `ca.crt`, `ca.key` (`600`), `conductores.{crt,key}` y `pedidos.{crt,key}` (`644` para contenedores no-root) y exclúyelo siempre de Git.
3. **Siguiente paso (Módulo 3 · 45 % → 60 %):** crearás el portal web de operaciones en Angular desde cero, conectarás Keycloak PKCE `S256` y gestionarás pedidos en pantalla.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

4. **Predice:** si ejecutas `curl -k https://localhost:8082/actuator/health` **sin** pasar `--cert` ni `--key`, ¿responderá `401` HTTP o cortará antes la conexión TLS?
5. **Comprueba:** corre el comando con el stack encendido y observa que TLS rechaza el handshake antes siquiera de llegar a Spring MVC.

## Autoevaluación del capítulo

```practica
id: fa2-oidc
pregunta: OIDC (OpenID Connect) se usa en el inicio de sesión para...
opciones:
- Guardar archivos
- [x] Autenticar al usuario y obtener su identidad mediante tokens estándar
- Balancear carga
- Cifrar la base de datos
pista: Capa de identidad sobre OAuth 2.0.
paso: El login necesita verificar quién es el usuario de forma estándar y segura.
paso: OIDC autentica y entrega tokens con la identidad.
```

```practica
id: fa2-recurso
pregunta: La "autorización por recurso" asegura que un conductor...
opciones:
- Vea todos los pedidos
- [x] Solo acceda a SUS pedidos asignados, no a los de otros (evita el fallo BOLA)
- No inicie sesión
- Use HTTP
pista: Autenticado no basta: hay que validar la pertenencia del dato.
paso: Verificar solo que esté logueado permitiría ver pedidos ajenos.
paso: La autorización por recurso comprueba que el pedido le pertenece.
```
