# Módulo 23: Documentación viva de APIs con OpenAPI 3 y Swagger UI (springdoc-openapi)

**Objetivo:** generar documentación viva e interactiva directamente desde el código de **Spring Boot 4.2** con **`springdoc-openapi` 3.1.1**, configurar metadatos globales (`@OpenAPIDefinition`), anotar contratos (`@Tag`, `@Operation`, `@Schema`), añadir autenticación Bearer JWT en **Swagger UI**, cerrarlo en producción y verificarlo todo en caliente en `/v3/api-docs` y `/swagger-ui/index.html`.

## Aprende construyendo

### Tema 1: Por qué OpenAPI 3 reemplaza documentos Word/Postman y alta de springdoc-openapi 3 · Experto · 25 min

#### Explicación

En equipos reales, un documento Word o una colección Postman exportada manualmente queda obsoleta la primera semana: alguien agrega un campo al `record` o cambia una ruta y la documentación queda mintiendo al equipo de Frontend o a clientes externos. **OpenAPI 3** resuelve el problema definiendo un contrato estándar JSON/YAML que **`springdoc-openapi`** genera **automáticamente desde tus controladores y records DTO** al arrancar la aplicación.

Para **Spring Boot 4.2** (sobre Spring Framework 7) debes usar la línea **3.x** (`org.springdoc:springdoc-openapi-starter-webmvc-ui:3.1.1`), porque la rama 2.x corresponde únicamente a Spring Boot 3.

#### Ejemplos

```animacion
sb23-openapi-alta
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Ctrl["@RestController + DTO records + @Valid"] -->|"Escaneo automático en arranque"| Doc["springdoc-openapi 3.1.1"]
  Doc -->|"JSON estándar"| Json["/v3/api-docs (OpenAPI 3.1.0)"]
  Doc -->|"Interfaz interactiva"| Ui["/swagger-ui/index.html"]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `springdoc-openapi-starter-webmvc-ui:3.1.1` | Genera `/v3/api-docs` y sirve los estáticos HTML/JS de Swagger UI | No existe endpoint de contrato ni interfaz gráfica en el navegador |
| `spring-boot-starter-validation` | Las restricciones `@NotBlank` y `@Positive` se exportan al esquema OpenAPI | Los campos pierden `required` y límites mínimos en la documentación |
| Rama 3.x en Spring Boot 4.2 | Compatible con Spring Framework 7 y Jakarta Servlet 6.1 | La rama 2.x falla al arrancar el contexto web de Spring Boot 4 |

**Bloque comentado en `build.gradle.kts`:**

```kotlin
dependencies {
    // Servidor web embebido (Tomcat) + Spring MVC + Jackson
    implementation("org.springframework.boot:spring-boot-starter-webmvc")
    // Validación Bean Validation (@NotBlank, @Positive) leída también por OpenAPI para marcar campos requeridos
    implementation("org.springframework.boot:spring-boot-starter-validation")
    // Línea 3.x compatible con Spring Boot 4.2: expone /v3/api-docs y /swagger-ui/index.html
    implementation("org.springdoc:springdoc-openapi-starter-webmvc-ui:3.1.1")
}
```

```bash
JAVA_HOME=/opt/homebrew/opt/openjdk@25/libexec/openjdk.jdk/Contents/Home ./gradlew bootJar
java -jar build/libs/reparto-corporativo-0.0.1-SNAPSHOT.jar
```

```salida
INFO --- c.r.corp.RepartoCorporativoApplication : Started RepartoCorporativoApplication in 0.774 seconds
INFO --- o.springdoc.api.AbstractOpenApiResource : Init duration for springdoc-openapi is: 88 ms
```

#### Comprueba que funciona

1. Agrega `springdoc-openapi-starter-webmvc-ui:3.1.1` a `build.gradle.kts` y arranca la aplicación.
2. Verifica en consola el log `Init duration for springdoc-openapi` cuando llega la primera petición.
3. **Rompe y comprueba · 2 min:** cambia temporalmente la versión `3.1.1` por `2.8.0` en Spring Boot 4.2, ejecuta `./gradlew compileJava` o arranca y observa la incompatibilidad con Spring Framework 7 antes de restaurar `3.1.1`.

---

### Tema 2: Metadatos globales (@OpenAPIDefinition) y contratos con @Tag, @Operation y @Schema · Experto · 25 min

#### Explicación

Sin anotaciones descriptivas, Swagger UI muestra títulos genéricos (`OpenAPI definition`) y no explica reglas de negocio como que el valor monetario viaja en centavos. Para convertirlo en un contrato claro de equipo:
- **`@OpenAPIDefinition`** fija el título, versión SemVer, descripción y contacto responsable de la API.
- **`@Tag`**, **`@Operation`** y **`@ApiResponses`** documentan cada controlador y sus códigos HTTP posibles (`201 Created`, `400 Bad Request`).
- **`@Schema`** dentro de tus `record` DTO añade descripción legible y valores reales en `example = "18500"` para probar desde Swagger UI con un clic.

#### Ejemplos

```animacion
sb23-openapi-schema
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `@OpenAPIDefinition(info = @Info(...))` | Identifica nombre, versión y responsable del servicio en `/v3/api-docs` | Aparece texto genérico sin propietario ni versión de contrato |
| `@Operation` + `@ApiResponses` | Documenta intención de negocio y códigos HTTP esperados (`201`, `400`) | El consumidor desconoce qué errores debe manejar su cliente |
| `@Schema(description = ..., example = ...)` | Explica unidades (centavos) y rellena ejemplos válidos en Swagger UI | El frontend envía pesos en decimales o valores de prueba vacíos |

**Archivo — `src/main/java/co/reparto/corp/CrearPedidoRequest.java` y `PedidoController.java`:**

```java
package co.reparto.corp;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

/**
 * DTO de entrada modelado como record nativo de Java 25.
 * @Schema documenta cada campo y @NotBlank/@Positive alimentan las reglas en OpenAPI.
 */
@Schema(description = "Datos requeridos para registrar un nuevo pedido en Reparto")
public record CrearPedidoRequest(
        @Schema(description = "Nombre completo del cliente", example = "Ana Gómez")
        @NotBlank(message = "El nombre del cliente es obligatorio") // Impide cadenas vacías o solo espacios
        String cliente,

        @Schema(description = "Valor total en centavos enteros para evitar decimales binarios", example = "18500")
        @Positive(message = "El total debe ser mayor que cero") // Exige importe estrictamente positivo
        long totalCentavos
) {
}
```

```java
package co.reparto.corp;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Controlador REST documentado directamente sobre el código fuente para evitar desfases.
 */
@Tag(name = "Pedidos", description = "Operaciones del ciclo de vida de pedidos") // Agrupa endpoints en Swagger UI
@RestController
@RequestMapping("/api/pedidos")
@RequiredArgsConstructor // Genera el constructor con `pedidoService` para inyección automática
public class PedidoController {

    private final PedidoService pedidoService;

    @Operation(
            summary = "Crear un pedido nuevo",
            description = "Valida el cuerpo JSON, asigna moneda COP con MapStruct y devuelve HTTP 201.",
            security = @SecurityRequirement(name = "bearerAuth") // Muestra el candado JWT en este endpoint
    )
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Pedido creado exitosamente"),
            @ApiResponse(responseCode = "400", description = "Datos inválidos en la petición")
    })
    @PostMapping
    public ResponseEntity<PedidoResponse> crear(@Valid @RequestBody CrearPedidoRequest request) {
        // @Valid activa Bean Validation antes de entrar al método; si falla devuelve HTTP 400
        return ResponseEntity.status(HttpStatus.CREATED).body(pedidoService.crear(request));
    }
}
```

```bash
curl -sS http://127.0.0.1:18090/v3/api-docs | head -c 520
```

```salida
{"openapi":"3.1.0","info":{"title":"API Corporativa Reparto","description":"Contrato vivo de pedidos documentado con springdoc-openapi 3","contact":{"name":"Equipo Reparto","email":"arquitectura@reparto.co"},"version":"1.0.0"},"servers":[{"url":"http://127.0.0.1:18090","description":"Generated server url"}],"tags":[{"name":"Pedidos","description":"Operaciones del ciclo de vida de pedidos"}],"paths":{"/api/pedidos":{"post":{"tags":["Pedidos"],"summary":"Crear un pedido nuevo","description":"Valida el cuerpo JSON, as...
```

#### Comprueba que funciona

1. Consulta `/v3/api-docs` y confirma `"openapi":"3.1.0"`, el título `"API Corporativa Reparto"` y el tag `"Pedidos"`.
2. Revisa que `CrearPedidoRequest` incluye `"example": "18500"` dentro del esquema JSON.
3. **Rompe y comprueba · 2 min:** quita `@Valid` delante de `@RequestBody CrearPedidoRequest request`, envía `{"cliente":"","totalCentavos":-5}` y observa cómo el controlador deja pasar los datos inválidos en lugar de responder `400 Bad Request`. Restaura `@Valid`.

---

### Tema 3: Seguridad Bearer JWT en Swagger UI y desactivación segura en producción · Experto · 25 min

#### Explicación

Cuando el backend exige JWT (`Authorization: Bearer ...`), probar endpoints desde Swagger UI sería incómodo sin declarar **`@SecurityScheme(name = "bearerAuth", type = SecuritySchemeType.HTTP, scheme = "bearer", bearerFormat = "JWT")`**. Esa anotación agrega el botón **Authorize** arriba de la interfaz para pegar el token una sola vez y adjuntarlo automáticamente a cada prueba.

Además, fíjate en el aviso real que imprime SpringDoc al arrancar: `To disable it in production, set the property 'springdoc.api-docs.enabled=false'`. En **producción** debes apagar tanto `api-docs` como `swagger-ui` en un perfil `prod`, evitando publicar el inventario completo de rutas y esquemas internos en internet.

#### Ejemplos

```animacion
sb23-openapi-jwt
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart TB
  Env{"Perfil Spring activo"} -->|"dev / local"| On["/v3/api-docs + Swagger UI + botón Authorize JWT"]
  Env -->|"prod"| Off["springdoc.api-docs.enabled=false + swagger-ui.enabled=false (404)"]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `@SecurityScheme(name = "bearerAuth", ...)` | Añade el botón *Authorize* para pegar tokens Bearer JWT en Swagger UI | No puedes enviar `Authorization: Bearer ...` desde Swagger UI |
| `on-profile: prod` desactivando `springdoc` | Cierra `/v3/api-docs` y `/swagger-ui.html` en ambientes productivos | Expones el mapa completo de endpoints, DTOs y cabeceras a cualquier atacante |
| `operationsSorter: method` | Ordena visualmente `GET`, `POST`, `PUT`, `DELETE` | Endpoints largos aparecen desordenados al abrir un tag |

**Archivos comentados — `OpenApiConfig.java` y `application.yml`:**

```java
package co.reparto.corp;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Contact;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import org.springframework.context.annotation.Configuration;

/**
 * Metadatos globales del contrato OpenAPI 3 y esquema de autenticación Bearer JWT en Swagger UI.
 */
@Configuration
@OpenAPIDefinition(
        info = @Info(
                title = "API Corporativa Reparto",
                version = "1.0.0",
                description = "Contrato vivo de pedidos documentado con springdoc-openapi 3",
                contact = @Contact(name = "Equipo Reparto", email = "arquitectura@reparto.co")
        )
)
// Registra el esquema "bearerAuth" referido por @SecurityRequirement en los endpoints protegidos
@SecurityScheme(
        name = "bearerAuth",
        type = SecuritySchemeType.HTTP,
        scheme = "bearer",
        bearerFormat = "JWT"
)
public class OpenApiConfig {
}
```

```yaml
server:
  # Puerto aislado del laboratorio para no chocar con otros servicios en 8080
  port: 18090

spring:
  application:
    name: reparto-corporativo

springdoc:
  api-docs:
    path: /v3/api-docs          # Ruta JSON estándar consumida para generar clientes Angular/TS
  swagger-ui:
    operationsSorter: method    # Ordena por verbo HTTP dentro de cada grupo @Tag

---
# Segundo documento YAML: solo se activa cuando arrancas con --spring.profiles.active=prod
spring:
  config:
    activate:
      on-profile: prod
springdoc:
  api-docs:
    enabled: false              # Bloquea /v3/api-docs en producción
  swagger-ui:
    enabled: false              # Bloquea /swagger-ui/index.html en producción
```

```bash
# Arranque normal (dev) vs arranque con perfil prod:
java -jar build/libs/reparto-corporativo-0.0.1-SNAPSHOT.jar
```

```salida
WARN --- o.s.core.events.SpringDocAppInitializer : SpringDoc /v3/api-docs endpoint is enabled by default. To disable it in production, set the property 'springdoc.api-docs.enabled=false'
WARN --- o.s.core.events.SpringDocAppInitializer : SpringDoc /swagger-ui.html endpoint is enabled by default. To disable it in production, set the property 'springdoc.swagger-ui.enabled=false'
```

#### Comprueba que funciona

1. Revisa en el log de arranque los avisos exactos de `SpringDocAppInitializer`.
2. Arranca un instante con `--spring.profiles.active=prod` y confirma que `curl -i http://127.0.0.1:18090/v3/api-docs` devuelve `404` y no se emiten los avisos.
3. **Rompe y comprueba · 2 min:** cambia el parámetro `name = "bearerAuth"` de `@SecurityScheme` por `"jwt"`, dejando `@SecurityRequirement(name = "bearerAuth")` en `PedidoController`, recarga `/v3/api-docs` y observa cómo queda desvinculado el botón de seguridad del endpoint antes de restaurar `"bearerAuth"`.

---

### Tema 4: Prueba en caliente: ./gradlew bootRun, /v3/api-docs y /swagger-ui/index.html · Experto · 25 min

#### Explicación

Nunca des por bueno un contrato OpenAPI solo porque compiló: levanta el servidor real en caliente y verifica tanto la página HTML de **Swagger UI** como el contrato JSON **`/v3/api-docs`** y una invocación `POST /api/pedidos` válida e inválida (`400 Bad Request`). Así validas en vivo serialización JSON, códigos HTTP y reglas `@Valid`.

#### Ejemplos

```animacion
sb23-openapi-vivo
```

```bash
curl -sS -i http://127.0.0.1:18090/swagger-ui/index.html | head -n 8
curl -sS -i -X POST http://127.0.0.1:18090/api/pedidos -H "Content-Type: application/json" -d '{"cliente":"Ana Gómez","totalCentavos":18500}'
curl -sS -i -X POST http://127.0.0.1:18090/api/pedidos -H "Content-Type: application/json" -d '{"cliente":"","totalCentavos":-5}'
```

```salida
---SWAGGER UI HEAD---
HTTP/1.1 200 
Cache-Control: no-store
Content-Type: text/html
Content-Length: 734
<!-- HTML for static distribution bundle build -->

---POST 201---
HTTP/1.1 201 
Content-Type: application/json
{"id":1,"cliente":"Ana Gómez","totalCentavos":18500,"moneda":"COP","estado":"CREADO"}

---POST 400---
HTTP/1.1 400 
Content-Type: application/json
{"timestamp":"2026-12-14T14:10:14.001Z","status":400,"error":"Bad Request","path":"/api/pedidos"}
```

#### Comprueba que funciona

1. Abre `http://127.0.0.1:18090/swagger-ui/index.html` en tu navegador y expande `POST /api/pedidos` → *Try it out* → *Execute*.
2. Confirma `201` con `"moneda":"COP"` en el cuerpo válido y `400` en el cuerpo inválido.
3. **Rompe y comprueba · 2 min:** envía `{"cliente":"Ana Gómez","totalCentavos":18500}` omitiendo la cabecera `-H "Content-Type: application/json"` en `curl` y observa el error `415 Unsupported Media Type`.

---

### Tema 5: El error más común: olvidar permitir /v3/api-docs en SecurityFilterChain o exponer entidades JPA · Experto · 20 min

#### Explicación

Al integrar `springdoc-openapi` en `reparto-api` junto con Spring Security (Módulo 6/21), ocurren dos tropiezos clásicos:
1. **Olvidar abrir las rutas de Swagger en `SecurityFilterChain`:** el navegador carga `/swagger-ui/index.html` y falla con `401 Unauthorized` al pedir `/v3/api-docs` en segundo plano. La solución es permitir `/v3/api-docs/**`, `/swagger-ui/**` y `/swagger-ui.html` en desarrollo (y mantenerlos desactivados en `prod`).
2. **Devolver `@Entity` JPA en lugar de `record` DTO:** Swagger recorre relaciones `@OneToMany` / `@ManyToOne`, provocando esquemas circulares enormes o errores `LazyInitializationException`. Expón siempre DTOs dedicados (`PedidoResponse`).

#### Ejemplos

```animacion
sb23-openapi-errores
```

```java
/**
 * Regla recomendada al combinar springdoc-openapi con Spring Security:
 * habilita la ruta del contrato en dev, pero recuerda apagar springdoc en prod vía YAML.
 */
@Bean
SecurityFilterChain filtroSeguridad(HttpSecurity http) throws Exception {
    return http
            .authorizeHttpRequests(auth -> auth
                    // Permite consultar el contrato y la UI interactiva sin login previo
                    .requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                    // El resto de endpoints de negocio exige JWT Bearer válido
                    .anyRequest().authenticated()
            )
            .build();
}
```

```bash
# Verificación esperada en dev cuando SecurityFilterChain permite /v3/api-docs/**:
curl -sS -I http://127.0.0.1:18090/v3/api-docs | head -n 3
```

```salida
HTTP/1.1 200 
Content-Type: application/json
```

#### Comprueba que funciona

1. Revisa que `PedidoController` solo recibe y retorna `record` DTOs (`CrearPedidoRequest` y `PedidoResponse`), nunca `@Entity`.
2. Comprueba que cuando uses Spring Security en tu proyecto real, `/v3/api-docs/**` y `/swagger-ui/**` están en `permitAll()` en desarrollo y deshabilitados por perfil `prod`.
3. **Rompe y comprueba · 2 min:** quita temporalmente `/v3/api-docs/**` de `.permitAll()` en un servicio protegido con Security y confirma cómo la UI de Swagger muestra `Fetch error: Unauthorized /v3/api-docs`. Restáuralo.

---

## Taller 23: Contrato vivo OpenAPI 3 y Swagger UI en caliente

**Objetivo:** arrancar `reparto-corporativo` con Spring Boot 4.2 + OpenJDK 25 y comprobar desde consola y navegador el contrato JSON OpenAPI 3.1.0, la interfaz Swagger UI y las respuestas `201` / `400`.

```bash
JAVA_HOME=/opt/homebrew/opt/openjdk@25/libexec/openjdk.jdk/Contents/Home ./gradlew bootJar
java -jar build/libs/reparto-corporativo-0.0.1-SNAPSHOT.jar
curl -sS http://127.0.0.1:18090/v3/api-docs | head -c 520
curl -sS -i -X POST http://127.0.0.1:18090/api/pedidos -H "Content-Type: application/json" -d '{"cliente":"Ana Gómez","totalCentavos":18500}'
```

```salida
{"openapi":"3.1.0","info":{"title":"API Corporativa Reparto",...}}
HTTP/1.1 200 (Swagger UI activo en /swagger-ui/index.html)
HTTP/1.1 201 -> {"id":1,"cliente":"Ana Gómez","totalCentavos":18500,"moneda":"COP","estado":"CREADO"}
```

**Para ir más allá:** consulta la documentación oficial de [springdoc-openapi](https://springdoc.org/) y la especificación [OpenAPI 3.1](https://spec.openapis.org/oas/latest.html).
