# Módulo 6: Integración, pruebas y CI

> **Avance del proyecto: 85 % → 93 %** — Escribes la suite completa de pruebas automatizadas en Java y Flutter, implementas los dos scripts de aceptación en vivo contra contenedores reales (`verify-live.sh` y `verify-cloud-local.sh`) y configuras el pipeline CI completo.

**Vienes de:** [Módulo 5: Evidencias y procesamiento con S3, SQS y Floci](/curso/farologistica-360/5).

**Sigues con:** [Módulo 7: Operación y entrega responsable](/curso/farologistica-360/7).

### Tema 1: Pruebas de contrato e integración · Integración · 40 min

#### Explicación

Probar un sistema a mano haciendo clic cada vez que cambias una línea es lento y fácil de olvidar. Por eso construimos una red de seguridad en dos niveles: primero un **simulador rápido** (pruebas unitarias) y luego una **prueba de carretera real** (pruebas de aceptación contra Docker).

- **Nivel 1 — Pruebas rápidas sin Docker (`./gradlew test`, `npm run test:farologistica`, `flutter test`):** sustituyen PostgreSQL por una base temporal en memoria (H2) y las llamadas externas por dobles (`@MockitoBean`), validando todas las reglas en pocos segundos.
- **Nivel 2 — Pruebas en vivo (`verify-live.sh` y `verify-cloud-local.sh`):** atacan por HTTP y mTLS los contenedores reales de Keycloak, Postgres, Floci, `pedidos-service`, `conductores-service` y `evidence-worker`.

**Conceptos nuevos en este tema:**
- **`MockMvc`:** simula peticiones HTTP completas contra los controladores y filtros de Spring Security sin abrir un puerto TCP real.
- **`@MockitoBean`:** reemplaza un cliente externo (`ConductoresClient`, `S3Client`) por un doble controlable durante las pruebas rápidas.
- **H2 en modo PostgreSQL:** base de datos en memoria que se crea y destruye en milisegundos al correr `./gradlew test` (`ddl-auto: create-drop`).

#### Ejemplos

**Qué vas a lograr visualmente en este módulo:**

![Captura real de GitHub Actions CI mostrando los 4 jobs del proyecto en verde](./figures/06b-github-actions-ci.png)

**Recorrido interactivo — de las pruebas locales al pipeline CI de 4 jobs en verde:**

```animacion
fl06-pruebas-ci
```

```pasos
titulo: Estrategia de verificación en 4 niveles
paso: Pruebas rápidas de backend (./gradlew test) validan seguridad, estados HTTP y Outbox en menos de 10 segundos.
paso: Pruebas de portal Angular (npm run test:farologistica) y app móvil (flutter analyze && flutter test) blindan el cliente.
paso: Scripts de aceptación en vivo (verify-live.sh y verify-cloud-local.sh) prueban mTLS, Keycloak, Floci S3 y Worker SQS reales.
paso: GitHub Actions (.github/workflows/ci.yml) ejecuta los 4 jobs en cada push y desmonta contenedores al terminar.
```

**Entiende cada pieza antes de programar (por qué existe y qué se rompe si falta):**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `PedidoAccessTest` en H2 (`MODE=PostgreSQL`) | Valida seguridad y negocio en <3 s sin depender de Docker | Feedback lento: nadie correría pruebas antes de hacer commit |
| `needs: [farologistica-backend]` en CI | Evita construir imágenes Docker si fallan pruebas unitarias básicas | Desperdicio de minutos de CI en código que ni siquiera compila |
| Bucle de salud (`/actuator/health` + OIDC) | Espera a que Keycloak y ambas APIs estén listas antes de probar | Fallos intermitentes (`Connection refused`) en `verify-live.sh` |

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'actorBkg': '#dbeafe', 'actorBorder': '#2563eb', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'labelBoxBkgColor': '#f8fafc', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
    U1[PedidoAccessTest + ConductoresTests] --> L1[verify-live.sh: OIDC + mTLS + scopes]
    U2[app.spec.ts: Angular portal] --> L2[verify-cloud-local.sh: S3 + Outbox + Worker]
    U3[pedido + offline_store + widget tests] --> L1
```

**Archivos completos — Configuración de pruebas y pruebas Java + Flutter**

<details>
<summary>Archivos completos: application-test.yml, TestJwtConfiguration (ambos servicios), ConductoresServiceApplicationTests y widget_test.dart</summary>

```yaml
# pedidos-service/src/test/resources/application-test.yml
spring:
  datasource:
    url: jdbc:h2:mem:pedidos;MODE=PostgreSQL;DB_CLOSE_DELAY=-1
    username: sa
    password:
  jpa:
    hibernate:
      ddl-auto: create-drop
```

```java
// pedidos-service/src/test/java/co/reparto/pedidos/TestJwtConfiguration.java
package co.reparto.pedidos;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;

@TestConfiguration(proxyBeanMethods = false)
class TestJwtConfiguration {

    @Bean
    JwtDecoder testJwtDecoder() {
        return token -> Jwt.withTokenValue(token)
                .header("alg", "none")
                .subject("test-user")
                .build();
    }
}
```

```java
// conductores-service/src/test/java/co/reparto/conductores/TestJwtConfiguration.java
package co.reparto.conductores;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;

@TestConfiguration(proxyBeanMethods = false)
class TestJwtConfiguration {

    @Bean
    JwtDecoder testJwtDecoder() {
        return token -> Jwt.withTokenValue(token)
                .header("alg", "none")
                .subject("test-user")
                .build();
    }
}
```

```java
// conductores-service/src/test/java/co/reparto/conductores/ConductoresServiceApplicationTests.java
package co.reparto.conductores;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;

// Prueba de humo: el contexto de conductores-service arranca con la configuración de test
@SpringBootTest
@ActiveProfiles("test")
@Import(TestJwtConfiguration.class)
class ConductoresServiceApplicationTests {

    @Test
    void contextLoads() {
    }
}
```

```dart
// mobile/test/widget_test.dart
import 'package:flutter_test/flutter_test.dart';
import 'package:farologistica360/main.dart';
import 'package:farologistica360/models/pedido.dart';
import 'package:farologistica360/services/auth_service.dart';
import 'package:farologistica360/services/offline_store.dart';
import 'package:farologistica360/services/pedidos_api_service.dart';

class FakeAuth implements AuthRepository {
  @override
  Future<String> accessToken() async => 'token';
  @override
  Future<bool> restoreSession() async => false;
  @override
  Future<void> signIn() async {}
  @override
  Future<void> signOut() async {}
  @override
  Future<String> subject() async => 'test-user';
}

class FakePedidosApi implements PedidosRepository {
  @override
  Future<void> cambiarEstado({
    required int pedidoId,
    required EstadoPedido estado,
    required String idempotencyKey,
  }) async {}
  @override
  Future<void> cargarEvidencia({
    required int pedidoId,
    required List<int> bytes,
    required String nombreArchivo,
    required String idempotencyKey,
  }) async {}
  @override
  Future<List<Pedido>> listar() async => [];
}

void main() {
  testWidgets('shows the FaroLogística sign-in screen', (tester) async {
    await tester.pumpWidget(
      FaroLogisticaApp(
        auth: FakeAuth(),
        api: FakePedidosApi(),
        offlineStore: OfflineStore(storage: MemoryKeyValueStore()),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('FaroLogística 360'), findsOneWidget);
    expect(find.text('Iniciar sesión'), findsOneWidget);
  });
}

class MemoryKeyValueStore implements SecureKeyValueStore {
  final Map<String, String> values = {};
  @override
  Future<void> delete(String key) async => values.remove(key);
  @override
  Future<String?> read(String key) async => values[key];
  @override
  Future<void> write(String key, String value) async => values[key] = value;
}
```

</details>

<details>
<summary>Archivo completo: pedidos-service/src/test/java/co/reparto/pedidos/PedidoAccessTest.java (281 líneas, todas las reglas HTTP y Outbox)</summary>

```java
package co.reparto.pedidos;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import co.reparto.pedidos.conductor.Conductor;
import co.reparto.pedidos.conductor.ConductoresClient;
import co.reparto.pedidos.evidencia.EvidenciaPedidoRepository;
import co.reparto.pedidos.evidencia.EventoOutboxRepository;
import co.reparto.pedidos.pedido.EventoPedidoRepository;
import co.reparto.pedidos.pedido.PedidoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.client.RestClientResponseException;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectResponse;

// Pruebas de integración MVC que validan ownership BOLA/IDOR, idempotencia y Outbox
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestJwtConfiguration.class)
class PedidoAccessTest {

    private static final byte[] PNG_HEADER = {
        (byte) 0x89, 'P', 'N', 'G', 0x0d, 0x0a, 0x1a, 0x0a
    };
    private static final byte[] JPEG_HEADER = {(byte) 0xff, (byte) 0xd8, (byte) 0xff};

    @Autowired MockMvc mvc;
    @Autowired PedidoRepository pedidos;
    @Autowired EventoPedidoRepository eventos;
    @Autowired EvidenciaPedidoRepository evidencias;
    @Autowired EventoOutboxRepository outbox;
    @MockitoBean ConductoresClient conductores;
    @MockitoBean S3Client s3;

    @BeforeEach
    void limpiarPedidos() {
        outbox.deleteAll();
        evidencias.deleteAll();
        eventos.deleteAll();
        pedidos.deleteAll();
    }

    @Test
    void requiereUnJwtParaLeerPedidos() throws Exception {
        mvc.perform(get("/pedidos")).andExpect(status().isUnauthorized());
    }

    @Test
    void aplicaScopesYRestringeCadaPedidoASuPropietario() throws Exception {
        mvc.perform(post("/pedidos")
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:read")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"cliente":"Ana","direccion":"Calle 1","valor":10000}
                                """))
                .andExpect(status().isForbidden());

        mvc.perform(post("/pedidos")
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:write")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"cliente":"Ana","direccion":"Calle 1","valor":10000}
                                """))
                .andExpect(status().isCreated());

        Long pedidoId = pedidos.findAll().getFirst().getId();
        mvc.perform(get("/pedidos/{id}", pedidoId)
                        .with(jwt().jwt(token -> token.subject("bruno").claim("scope", "pedidos:read"))))
                .andExpect(status().isNotFound());
        mvc.perform(get("/pedidos/{id}", pedidoId)
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:read"))))
                .andExpect(status().isOk());
        mvc.perform(get("/pedidos/asignados")
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:read"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void asignarConductorExigeTambienPedidosReadPorqueElTokenSeReenviaAConductores() throws Exception {
        Long pedidoId = crearPedido("ana");

        // Solo write no basta: el JWT viaja a conductores-service, que exige pedidos:read
        mvc.perform(put("/pedidos/{id}/conductor/1", pedidoId)
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:write"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void permiteAlConductorVerYActualizarSoloPedidosAsignados() throws Exception {
        Long pedidoId = crearPedido("ana");
        org.mockito.BDDMockito.given(conductores.buscar(1))
                .willReturn(new Conductor(1, "Carlos Ruiz", "ABC123"));

        mvc.perform(put("/pedidos/{id}/conductor/1", pedidoId)
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:read pedidos:write"))))
                .andExpect(status().isOk());
        mvc.perform(get("/pedidos/asignados")
                        .with(jwt().jwt(token -> token.subject("bruno")
                                .claim("scope", "pedidos:read")
                                .claim("conductor_id", "1"))))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers
                        .jsonPath("$[0].id").value(pedidoId.intValue()));
        mvc.perform(get("/pedidos/{id}", pedidoId)
                        .with(jwt().jwt(token -> token.subject("bruno")
                                .claim("scope", "pedidos:read")
                                .claim("conductor_id", "2"))))
                .andExpect(status().isNotFound());

        mvc.perform(patch("/pedidos/{id}/estado", pedidoId)
                        .with(jwt().jwt(token -> token.subject("bruno")
                                .claim("scope", "pedidos:write")
                                .claim("conductor_id", "1")))
                        .header("Idempotency-Key", "ruta-1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"estado":"EN_RUTA"}
                                """))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.estado").value("EN_RUTA"));
        mvc.perform(patch("/pedidos/{id}/estado", pedidoId)
                        .with(jwt().jwt(token -> token.subject("bruno")
                                .claim("scope", "pedidos:write")
                                .claim("conductor_id", "1")))
                        .header("Idempotency-Key", "ruta-1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"estado":"EN_RUTA"}
                                """))
                .andExpect(status().isOk());
        mvc.perform(patch("/pedidos/{id}/estado", pedidoId)
                        .with(jwt().jwt(token -> token.subject("bruno")
                                .claim("scope", "pedidos:write")
                                .claim("conductor_id", "1")))
                        .header("Idempotency-Key", "ruta-1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"estado":"INCIDENCIA"}
                                """))
                .andExpect(status().isConflict());
        mvc.perform(get("/pedidos/{id}/eventos", pedidoId)
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:read"))))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.length()").value(3));
        mvc.perform(get("/pedidos/{id}/eventos", pedidoId)
                        .with(jwt().jwt(token -> token.subject("bruno").claim("scope", "pedidos:read"))))
                .andExpect(status().isNotFound());
    }

    @Test
    void conductorAsignadoCargaEvidenciaUnaVezYRegistraOutbox() throws Exception {
        Long pedidoId = crearPedido("ana");
        org.mockito.BDDMockito.given(conductores.buscar(1))
                .willReturn(new Conductor(1, "Carlos Ruiz", "ABC123"));
        mvc.perform(put("/pedidos/{id}/conductor/1", pedidoId)
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:read pedidos:write"))))
                .andExpect(status().isOk());
        org.mockito.BDDMockito.given(s3.putObject(
                        org.mockito.ArgumentMatchers.any(PutObjectRequest.class),
                        org.mockito.ArgumentMatchers.any(RequestBody.class)))
                .willReturn(PutObjectResponse.builder().build());
        MockMultipartFile archivo = new MockMultipartFile(
                "file", "entrega.png", "image/png", PNG_HEADER);

        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart("/pedidos/{id}/evidencias", pedidoId)
                        .file(archivo)
                        .with(jwt().jwt(token -> token.subject("bruno")
                                .claim("scope", "pedidos:write")
                                .claim("conductor_id", "2")))
                        .header("Idempotency-Key", "evidencia-1"))
                .andExpect(status().isNotFound());
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart("/pedidos/{id}/evidencias", pedidoId)
                        .file(archivo)
                        .with(jwt().jwt(token -> token.subject("bruno")
                                .claim("scope", "pedidos:write")
                                .claim("conductor_id", "1")))
                        .header("Idempotency-Key", "evidencia-1"))
                .andExpect(status().isAccepted())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.estado").value("RECIBIDA"))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.objectKey").doesNotExist());
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart("/pedidos/{id}/evidencias", pedidoId)
                        .file(archivo)
                        .with(jwt().jwt(token -> token.subject("bruno")
                                .claim("scope", "pedidos:write")
                                .claim("conductor_id", "1")))
                        .header("Idempotency-Key", "evidencia-1"))
                .andExpect(status().isAccepted());

        org.mockito.Mockito.verify(s3, org.mockito.Mockito.times(1)).putObject(
                org.mockito.ArgumentMatchers.any(PutObjectRequest.class),
                org.mockito.ArgumentMatchers.any(RequestBody.class));
        org.assertj.core.api.Assertions.assertThat(evidencias.count()).isEqualTo(1);
        org.assertj.core.api.Assertions.assertThat(outbox.count()).isEqualTo(1);
    }

    @Test
    void rechazaReutilizarClaveConOtroArchivoYTiposNoPermitidos() throws Exception {
        Long pedidoId = crearPedido("ana");
        org.mockito.BDDMockito.given(s3.putObject(
                        org.mockito.ArgumentMatchers.any(PutObjectRequest.class),
                        org.mockito.ArgumentMatchers.any(RequestBody.class)))
                .willReturn(PutObjectResponse.builder().build());

        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart("/pedidos/{id}/evidencias", pedidoId)
                        .file(new MockMultipartFile("file", "ok.jpg", "image/jpeg", JPEG_HEADER))
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:write")))
                        .header("Idempotency-Key", "evidencia-2"))
                .andExpect(status().isAccepted());
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart("/pedidos/{id}/evidencias", pedidoId)
                        .file(new MockMultipartFile("file", "distinto.jpg", "image/jpeg",
                                new byte[] {(byte) 0xff, (byte) 0xd8, (byte) 0xff, 2}))
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:write")))
                        .header("Idempotency-Key", "evidencia-2"))
                .andExpect(status().isConflict());
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart("/pedidos/{id}/evidencias", pedidoId)
                        .file(new MockMultipartFile("file", "script.svg", "image/svg+xml", new byte[] {1}))
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:write")))
                        .header("Idempotency-Key", "evidencia-3"))
                .andExpect(status().isUnsupportedMediaType());
    }

    @Test
    void devuelve409AlReasignarY404SiConductorNoExiste() throws Exception {
        Long pedidoId = crearPedido("ana");
        org.mockito.BDDMockito.given(conductores.buscar(1))
                .willReturn(new Conductor(1, "Carlos Ruiz", "ABC123"));

        mvc.perform(put("/pedidos/{id}/conductor/1", pedidoId)
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:read pedidos:write"))))
                .andExpect(status().isOk());
        mvc.perform(put("/pedidos/{id}/conductor/1", pedidoId)
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:read pedidos:write"))))
                .andExpect(status().isConflict());

        Long segundoPedidoId = crearPedido("ana");
        org.mockito.BDDMockito.given(conductores.buscar(999))
                .willThrow(new RestClientResponseException(
                        "Not Found", HttpStatus.NOT_FOUND, "Not Found", null, null, null));
        mvc.perform(put("/pedidos/{id}/conductor/999", segundoPedidoId)
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:read pedidos:write"))))
                .andExpect(status().isNotFound());
    }

    private Long crearPedido(String propietario) throws Exception {
        mvc.perform(post("/pedidos")
                        .with(jwt().jwt(token -> token.subject(propietario).claim("scope", "pedidos:write")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"cliente":"Ana","direccion":"Calle 1","valor":10000}
                                """))
                .andExpect(status().isCreated());
        return pedidos.findAll().getFirst().getId();
    }
}
```

</details>

<details>
<summary>Scripts completos de aceptación en vivo: scripts/verify-live.sh y scripts/verify-cloud-local.sh</summary>

```bash
# scripts/verify-live.sh
#!/usr/bin/env bash
set -euo pipefail

response_file=$(mktemp)
trap 'rm -f "$response_file"' EXIT

get_token() {
  local username=$1 password=$2 scopes=$3 response
  response=$(curl -sS -X POST 'http://localhost:8180/realms/reparto/protocol/openid-connect/token' \
    -H 'Content-Type: application/x-www-form-urlencoded' \
    --data-urlencode 'grant_type=password' \
    --data-urlencode 'client_id=reparto-cli' \
    --data-urlencode "username=$username" \
    --data-urlencode "password=$password" \
    --data-urlencode "scope=openid $scopes")
  printf '%s' "$response" | jq -er '.access_token // empty' || {
    printf '%s\n' "$response" >&2
    return 1
  }
}

assert_status() {
  local expected=$1 description=$2
  shift 2
  local actual
  actual=$(curl -sS --max-time 10 -o "$response_file" -w '%{http_code}' "$@") || actual=000
  if [[ "$actual" != "$expected" ]]; then
    printf 'FALLÓ: %s; esperado=%s, recibido=%s\n' "$description" "$expected" "$actual" >&2
    cat "$response_file" >&2
    return 1
  fi
  printf 'OK: %s -> %s\n' "$description" "$actual"
}

ana_read=$(get_token ana ana-local-only 'pedidos:read')
ana_all=$(get_token ana ana-local-only 'pedidos:read pedidos:write')
bruno_all=$(get_token bruno bruno-local-only 'pedidos:read pedidos:write')

assert_status 401 'GET /pedidos sin JWT' http://localhost:8081/pedidos
assert_status 403 'POST /pedidos con solo scope de lectura' \
  -X POST http://localhost:8081/pedidos \
  -H "Authorization: Bearer $ana_read" -H 'Content-Type: application/json' \
  -d '{"cliente":"Ana","direccion":"Calle 1","valor":10000}'
assert_status 201 'crear pedido con scope de escritura' \
  -X POST http://localhost:8081/pedidos \
  -H "Authorization: Bearer $ana_all" -H 'Content-Type: application/json' \
  -d '{"cliente":"Ana","direccion":"Calle 1","valor":10000}'

pedido_id=$(jq -er '.id' "$response_file")
assert_status 404 'otro usuario no puede leer el pedido' \
  -H "Authorization: Bearer $bruno_all" "http://localhost:8081/pedidos/$pedido_id"
assert_status 200 'el propietario sí puede leer su pedido' \
  -H "Authorization: Bearer $ana_all" "http://localhost:8081/pedidos/$pedido_id"
assert_status 200 'asignar conductor con relay JWT y mTLS' \
  -X PUT -H "Authorization: Bearer $ana_all" "http://localhost:8081/pedidos/$pedido_id/conductor/1"
assert_status 200 'conductor consulta su ruta asignada' \
  -H "Authorization: Bearer $bruno_all" http://localhost:8081/pedidos/asignados
if ! jq -e --argjson id "$pedido_id" 'any(.[]; .id == $id)' "$response_file" >/dev/null; then
  echo "FALLÓ: el pedido asignado no aparece en la ruta del conductor." >&2
  exit 1
fi
echo 'OK: el conductor solo recibe pedidos asociados a su identidad'
assert_status 200 'conductor inicia la ruta del pedido asignado' \
  -X PATCH -H "Authorization: Bearer $bruno_all" \
  -H 'Idempotency-Key: verify-live-ruta' -H 'Content-Type: application/json' \
  -d '{"estado":"EN_RUTA"}' "http://localhost:8081/pedidos/$pedido_id/estado"

if curl -sS --max-time 5 -o "$response_file" --cacert certs/ca.crt \
  -H "Authorization: Bearer $ana_all" https://localhost:8082/conductores/1 >/dev/null 2>&1; then
  echo "FALLÓ: conductores-service aceptó una conexión sin certificado cliente." >&2
  exit 1
fi
echo 'OK: conductores-service rechaza conexiones sin certificado cliente'

assert_status 200 'acceso mTLS directo con certificado cliente' \
  --cacert certs/ca.crt --cert certs/pedidos.crt --key certs/pedidos.key \
  -H "Authorization: Bearer $ana_all" https://localhost:8082/conductores/1

printf 'Pedido probado: %s\n' "$pedido_id"
```

```bash
# scripts/verify-cloud-local.sh
#!/usr/bin/env bash
set -euo pipefail

for command in aws curl docker jq python3; do
  if ! command -v "$command" >/dev/null 2>&1; then
    echo "Se requiere $command para verificar el flujo local." >&2
    exit 1
  fi
done

endpoint='http://localhost:4566'
bucket='farologistica-evidencias'
response_file=$(mktemp)
image_file=$(mktemp)
trap 'rm -f "$response_file" "$image_file"' EXIT

unset AWS_PROFILE AWS_DEFAULT_PROFILE
export AWS_ACCESS_KEY_ID=test
export AWS_SECRET_ACCESS_KEY=test
export AWS_DEFAULT_REGION=us-east-1
export AWS_EC2_METADATA_DISABLED=true

run_id=$(python3 -c 'import uuid; print(uuid.uuid4())')
token_response=$(curl -fsS -X POST 'http://localhost:8180/realms/reparto/protocol/openid-connect/token' \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  --data-urlencode 'grant_type=password' --data-urlencode 'client_id=reparto-cli' \
  --data-urlencode 'username=ana' --data-urlencode 'password=ana-local-only' \
  --data-urlencode 'scope=openid pedidos:read pedidos:write')
token=$(printf '%s' "$token_response" | jq -er '.access_token')
driver_response=$(curl -fsS -X POST 'http://localhost:8180/realms/reparto/protocol/openid-connect/token' \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  --data-urlencode 'grant_type=password' --data-urlencode 'client_id=reparto-cli' \
  --data-urlencode 'username=bruno' --data-urlencode 'password=bruno-local-only' \
  --data-urlencode 'scope=openid pedidos:read pedidos:write')
driver_token=$(printf '%s' "$driver_response" | jq -er '.access_token')

status=$(curl -sS --max-time 10 -o "$response_file" -w '%{http_code}' \
  -X POST http://localhost:8081/pedidos \
  -H "Authorization: Bearer $token" -H 'Content-Type: application/json' \
  -d "{\"cliente\":\"Prueba local $run_id\",\"direccion\":\"Calle 1\",\"valor\":10000}")
[[ "$status" == 201 ]] || { cat "$response_file" >&2; exit 1; }
pedido_id=$(jq -er '.id' "$response_file")
echo "OK: pedido local creado -> $pedido_id"

status=$(curl -sS --max-time 10 -o "$response_file" -w '%{http_code}' \
  -X PUT "http://localhost:8081/pedidos/$pedido_id/conductor/1" -H "Authorization: Bearer $token")
[[ "$status" == 200 ]] || { cat "$response_file" >&2; exit 1; }
assigned=$(curl -fsS --max-time 10 -H "Authorization: Bearer $driver_token" http://localhost:8081/pedidos/asignados)
printf '%s' "$assigned" | jq -e --argjson id "$pedido_id" 'any(.[]; .id == $id)' >/dev/null

status=$(curl -sS --max-time 10 -o "$response_file" -w '%{http_code}' \
  -X PATCH "http://localhost:8081/pedidos/$pedido_id/estado" \
  -H "Authorization: Bearer $driver_token" -H "Idempotency-Key: farologistica-$run_id-state" \
  -H 'Content-Type: application/json' -d '{"estado":"EN_RUTA"}')
[[ "$status" == 200 ]] || { cat "$response_file" >&2; exit 1; }
echo 'OK: conductor asignado y pedido en ruta'

python3 - "$image_file" <<'PY'
import struct, sys, zlib
def chunk(name, data):
    payload = name + data
    return struct.pack(">I", len(data)) + payload + struct.pack(">I", zlib.crc32(payload) & 0xFFFFFFFF)
png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">2I5B", 1, 1, 8, 6, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(b"\x00\x20\x80\x40\xff")) + chunk(b"IEND", b"")
open(sys.argv[1], "wb").write(png)
PY

evidence_key="farologistica-$run_id-evidence"
status=$(curl -sS --max-time 15 -o "$response_file" -w '%{http_code}' \
  -X POST "http://localhost:8081/pedidos/$pedido_id/evidencias" \
  -H "Authorization: Bearer $driver_token" -H "Idempotency-Key: $evidence_key" \
  -F "file=@$image_file;type=image/png")
[[ "$status" == 202 ]] || { cat "$response_file" >&2; exit 1; }
evidencia_id=$(jq -er '.id' "$response_file")
echo "OK: evidencia aceptada por la API -> $evidencia_id"

status=$(curl -sS --max-time 15 -o "$response_file" -w '%{http_code}' \
  -X POST "http://localhost:8081/pedidos/$pedido_id/evidencias" \
  -H "Authorization: Bearer $driver_token" -H "Idempotency-Key: $evidence_key" \
  -F "file=@$image_file;type=image/png")
[[ "$status" == 202 && "$(jq -er '.id' "$response_file")" == "$evidencia_id" ]]
echo 'OK: reintento con la misma clave no duplicó la evidencia'

evidence_state=''
for attempt in $(seq 1 60); do
  evidence_state=$(docker compose exec -T postgres psql -U pedidos -d pedidos -Atc "SELECT estado FROM pedido_evidencias WHERE id = $evidencia_id")
  [[ "$evidence_state" == 'PROCESADA' ]] && break
  sleep 1
done
[[ "$evidence_state" == 'PROCESADA' ]]
object_key=$(docker compose exec -T postgres psql -U pedidos -d pedidos -Atc "SELECT object_key FROM pedido_evidencias WHERE id = $evidencia_id")
aws --endpoint-url "$endpoint" s3api head-object --bucket "$bucket" --key "$object_key" >/dev/null
echo "OK: objeto S3 existe y worker marcó evidencia PROCESADA -> $object_key"
```

</details>

```bash
(cd projects/farologistica-360 && ./gradlew test)
(cd projects/farologistica-360 && bash scripts/verify-live.sh && bash scripts/verify-cloud-local.sh)
```

```salida
BUILD SUCCESSFUL
OK: GET /pedidos sin JWT -> 401
OK: conductores-service rechaza conexiones sin certificado cliente
OK: objeto S3 existe y worker marcó evidencia PROCESADA
```

#### Comprueba que funciona

1. Verifica que `verify-cloud-local.sh` genera un PNG válido al vuelo con `python3` (`\x89PNG\r\n\x1a\n`), evitando binarios estáticos innecesarios en el repositorio.
2. Comprueba que cada aserción de `PedidoAccessTest` valida código HTTP y efecto en PostgreSQL (`evidencias.count()`, `outbox.count()`).
3. Si falla `./gradlew test`, confirma que está activo JDK 25 y que `application-test.yml` usa H2 con `MODE=PostgreSQL`.

### Tema 2: Pipeline CI/CD reproducible · Integración · 40 min

#### Explicación

**CI (Integración Continua)** es un inspector automático en GitHub Actions que, cada vez que haces `git push` o abres un Pull Request, enciende una máquina limpia en la nube, descarga tu código y ejecuta todas las pruebas sin depender de nada instalado en tu computador.

En `.github/workflows/ci.yml` unimos las cuatro validaciones del proyecto: portal Angular (`web`), backend Java 25 (`farologistica-backend`), móvil (`farologistica-mobile`) y aceptación en vivo (`farologistica-live`). Ningún job usa credenciales de producción ni crea recursos en AWS.

`farologistica-live` depende de `farologistica-backend`, genera certificados efímeros, espera hasta 120 segundos a que Keycloak y las dos APIs estén saludables y siempre desmonta los volúmenes con `docker compose --profile app --profile cloud down -v`.

**Línea por línea — por qué el workflow CI está organizado así:**
- `needs: [farologistica-backend]`: no gasta tiempo construyendo imágenes Docker si fallan las pruebas unitarias rápidas.
- `timeout-minutes: 15`: corta el job automáticamente si un contenedor quedara colgado.
- Bucle de espera `seq 1 60` con `curl -fsS`: evita fallos falsos esperando a que Keycloak importe el realm y Spring termine de arrancar antes de lanzar `verify-live.sh`.
- `if: failure()` + `if: always()`: si algo falla imprime los logs para diagnosticar, y al terminar siempre limpia contenedores y volúmenes.

#### Ejemplos

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'actorBkg': '#dbeafe', 'actorBorder': '#2563eb', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'labelBoxBkgColor': '#f8fafc', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
    Push[Push / PR a main] --> Web[web: Angular test + build + E2E]
    Push --> Back[farologistica-backend: JDK 25 ./gradlew test]
    Push --> Mob[farologistica-mobile: Flutter analyze + test]
    Back --> Live[farologistica-live: Compose + Floci + verify-*.sh]
```

**Fragmento completo del workflow de aceptación en `.github/workflows/ci.yml`**

<details>
<summary>Red de seguridad: comparar con el archivo completo — yaml (50 líneas) (50 líneas)</summary>

```yaml
  farologistica-live:
    # Job de aceptación real contra Docker Compose, Keycloak OIDC, mTLS y Floci
    runs-on: ubuntu-24.04
    needs: [farologistica-backend]
    timeout-minutes: 15
    defaults:
      run:
        working-directory: projects/farologistica-360
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Generate local mTLS certificates
        run: ./scripts/generate-certs.sh

      - name: Start Floci and bootstrap local cloud resources
        run: |
          docker compose --profile cloud up -d floci
          bash scripts/bootstrap-cloud-local.sh

      - name: Start FaroLogistica 360 stack
        run: docker compose --profile app --profile cloud up -d --build

      - name: Wait for Keycloak and backend services
        run: |
          for attempt in $(seq 1 60); do
            if curl -fsS http://localhost:8180/realms/reparto/.well-known/openid-configuration >/dev/null \
              && curl -fsS --cacert certs/ca.crt --cert certs/pedidos.crt --key certs/pedidos.key https://localhost:8082/actuator/health >/dev/null \
              && curl -fsS http://localhost:8081/actuator/health >/dev/null; then
              exit 0
            fi
            sleep 2
          done
          echo "Los servicios no respondieron a tiempo." >&2
          exit 1

      - name: Run live API, mTLS, and evidence acceptance checks
        run: |
          bash scripts/verify-live.sh
          bash scripts/verify-cloud-local.sh

      - name: Dump stack logs on failure
        if: failure()
        run: |
          docker compose --profile app --profile cloud ps
          docker compose --profile app --profile cloud logs --no-color --tail=100

      - name: Tear down local stack
        if: always()
        run: docker compose --profile app --profile cloud down -v
```

</details>

```bash
(cd web && npm run test:farologistica && npm run build:farologistica)
(cd projects/farologistica-360/mobile && flutter analyze && flutter test)
```

```salida
✓ web: test:farologistica y build:farologistica en verde
✓ farologistica-backend: ./gradlew test en verde
✓ farologistica-mobile: flutter analyze y flutter test en verde
✓ farologistica-live: verify-live.sh y verify-cloud-local.sh exit 0
```

**Evidencia real de ejecución completa en GitHub Actions (los 4 jobs en verde):**

| Job de CI | Qué verificó en ejecución real | Resultado |
|---|---|---|
| `web` | `validate:content`, tests FaroLab, `test:farologistica`, builds y Playwright E2E | `success` |
| `farologistica-backend` | JDK 25 + `./gradlew test` (`ConductoresServiceApplicationTests` y `PedidoAccessTest`) | `success` |
| `farologistica-mobile` | Flutter 3.50.1 + `flutter analyze` + `flutter test` | `success` |
| `farologistica-live` | Certificados mTLS + Floci + Docker Compose + `verify-live.sh` + `verify-cloud-local.sh` | `success` |

**Para ir más allá:** consulta los registros reales de la ejecución pública en [GitHub Actions CI (#49063917095)](https://github.com/NICORUIZ93/FaroLab/actions/runs/49063917095).

#### Comprueba que funciona

1. Revisa en `.github/workflows/ci.yml` que `farologistica-live` imprime `docker compose ps` y los últimos logs en `if: failure()` antes de ejecutar `down -v`.
2. Confirma que los cuatro comandos locales (`./gradlew test`, `test:farologistica`, `build:farologistica`, `flutter test`) coinciden exactamente con los comandos de CI.
3. Si en un entorno local corres múltiples veces `bootstrap-cloud-local.sh`, no requiere reiniciar contenedores a menos que hayas destruido volúmenes con `down -v`.

### Tema 3: Verificación de salud y recuperación · Integración · 35 min

#### Explicación

Al diagnosticar un fallo en vivo separa primero la capa afectada. Un `503` o conexión rechazada indica **infraestructura** (Floci sin inicializar, contenedor caído o permiso en `certs/*.key`). Un `401`/`403` indica **identidad/scope**, y un `404`/`409` indica **autorización por recurso o regla de dominio**.

Nunca relajes reglas de seguridad para que pase una prueba. Verifica primero `docker compose ps`, consulta `/actuator/health` y lee el primer error en los logs del contenedor afectado.

#### Ejemplos

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'actorBkg': '#dbeafe', 'actorBorder': '#2563eb', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'labelBoxBkgColor': '#f8fafc', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
    Error[Error en prueba] --> PS[docker compose ps]
    PS --> Health["Salud: /actuator/health :8081 y mTLS :8082"]
    Health --> Logs[docker compose logs --tail=80]
    Logs --> Fix[Corregir causa raíz y re-ejecutar verify]
```

**Diagnóstico rápido de salud y errores reales más frecuentes**

| Síntoma observado | Causa probable | Solución exacta |
|---|---|---|
| `Permission denied` en `/app/certs/*.key` | Llave con `600` del host frente a `USER app` | `chmod 644 certs/conductores.key certs/pedidos.key` y recrear contenedores |
| `401 Unauthorized` en `:8081` | `REPARTO_JWT_ISSUER_URI` distinto de `http://localhost:8180/realms/reparto` | Alinear `issuer-uri` con el token emitido por Keycloak |
| Evidencia atascada en `RECIBIDA` | No se ejecutó `bootstrap-cloud-local.sh` o `evidence-worker` no corre | Ejecutar `bootstrap-cloud-local.sh` y revisar `logs evidence-worker` |
| `503 Service Unavailable` al asignar | `conductores-service` detenido o certificado mTLS faltante | Levantar `--profile app` y validar `/actuator/health` en `:8082` |

```bash
cd projects/farologistica-360
docker compose --profile app --profile cloud ps
curl -fsS http://localhost:8081/actuator/health
curl -fsS --cacert certs/ca.crt --cert certs/pedidos.crt --key certs/pedidos.key \
  https://localhost:8082/actuator/health
```

```salida
{"status":"UP"}
```

#### Comprueba que funciona

1. **Hito 93 % completado:** cuentas con pruebas de unidad, pruebas de integración (`PedidoAccessTest`), scripts en vivo (`verify-live.sh` y `verify-cloud-local.sh`) y CI automatizado en GitHub Actions.
2. Verifica con `curl` tanto `http://localhost:8081/actuator/health` como el endpoint mTLS `https://localhost:8082/actuator/health`.
3. **Siguiente paso (Módulo 7 · 93 % → 100 %):** empaquetarás ambos servicios en `Dockerfile` y `docker-compose.yml` para cerrar el sistema en local con runbook de operación y plan AWS opcional.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si en `PedidoAccessTest` quitas el token `jwt()` de una prueba que espera `201 Created`, ¿falla con `401` o con `403`?
2. **Comprueba:** ejecuta `./gradlew :pedidos-service:test`, verifica la diferencia entre **no autenticado (`401`)** y **autenticado sin permiso (`403`)**, y deja el test restaurado.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fa6-contrato
pregunta: Una prueba de CONTRATO verifica que...
opciones:
- La base de datos es rápida
- [x] La API cumple el formato acordado, para que los clientes (web/móvil) no se rompan
- El servidor tiene memoria
- El diseño es bonito
pista: Protege el acuerdo entre backend y clientes.
paso: Si la API cambia su formato, los clientes fallan.
paso: La prueba de contrato detecta ese cambio antes de romper a los clientes.
```

```practica
id: fa6-ci
pregunta: Que el pipeline de CI sea "reproducible" significa que...
opciones:
- Corre solo una vez
- [x] Da el mismo resultado en cualquier máquina, con versiones y pasos fijos
- No usa pruebas
- Despliega sin probar
pista: Mismo resultado en todos lados.
paso: Un pipeline que depende de la máquina da resultados distintos.
paso: Fijar versiones y pasos lo hace reproducible en cualquier entorno.
```
