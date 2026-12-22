# Módulo 23: Documentación viva de APIs con OpenAPI 3 y Swagger UI

**Objetivo:** que `reparto-api` publique su propia documentación, siempre al día, generada desde el código con **springdoc-openapi**: un contrato estándar (OpenAPI 3) en `/v3/api-docs` y una página interactiva (Swagger UI) donde se prueba la API desde el navegador. Describir bien cada operación, dejar la API protegida con usuario y contraseña, cerrar la documentación en producción y vigilar el contrato con pruebas automáticas.

**Punto de partida:** este capítulo empieza un proyecto nuevo desde cero (tema 1), así que no necesitas los capítulos anteriores. Necesitas JDK 25 (capítulo 0, tema 1), `curl` y Python 3 (solo para dar formato a un JSON en pantalla).

**Para practicar:** un proyecto nuevo `reparto-api` (mismo nombre y paquete `co.reparto.api`) dentro de una carpeta de trabajo vacía, por ejemplo `~/labs/spring-boot/aurora`.

**Vienes de:** [Módulo 22: Spring Modulith y despliegue](/curso/spring-boot/22).

**Sigues con:** [Módulo 24: Lombok con criterio: qué genera, cuándo usarlo y cuándo preferir un record](/curso/spring-boot/24).

## Aprende construyendo

### Tema 1: Dónde estamos: un proyecto nuevo · Básico · 10 min

#### Explicación

Un documento de Word o una colección de Postman con los endpoints queda desactualizado la primera semana: alguien agrega un campo y la documentación miente. **OpenAPI** es un formato estándar (un JSON) que describe una API: rutas, datos de entrada y de salida, respuestas posibles. **springdoc-openapi** lo genera leyendo tus controladores y tus `record` mientras la aplicación arranca, así que no se puede quedar viejo.

**Para qué sirve:** el equipo de frontend o un cliente externo abre una página, ve cada operación, y la prueba con un botón. Y cualquier herramienta (generadores de clientes, pruebas de contrato) puede leer el JSON.

**Cómo se hace:** vas a generar un proyecto con cuatro dependencias: `web` (el servidor), `validation` (validar los datos de entrada), `security` (proteger la API con usuario y contraseña) y `springdoc-openapi` (la documentación). La seguridad no es un adorno: es lo que hace aparecer el error más común del capítulo (tema 3).

**Por qué funciona:** el generador oficial (`start.spring.io`) devuelve el proyecto Gradle completo con la versión de springdoc que corresponde a Spring Boot 4.

#### Ejemplos

```animacion
sb23-openapi-alta
```

**Ejemplo 1 · Generar el proyecto**

```bash
curl -s https://start.spring.io/starter.zip -d type=gradle-project-kotlin -d language=java -d bootVersion=4.2.0 -d javaVersion=25 -d groupId=co.reparto -d artifactId=reparto-api -d name=reparto-api -d packageName=co.reparto.api -d dependencies=web,validation,security,springdoc-openapi -o reparto-api.zip
unzip -q reparto-api.zip -d reparto-api
cd reparto-api
find . -type f -not -path './gradle/*' | sort
```

```salida
./.gitattributes
./.gitignore
./HELP.md
./build.gradle.kts
./gradlew
./gradlew.bat
./settings.gradle.kts
./src/main/java/co/reparto/api/RepartoApiApplication.java
./src/main/resources/application.properties
./src/test/java/co/reparto/api/RepartoApiApplicationTests.java
```

**Ejemplo 2 · Las dependencias que se generaron**

```bash
sed -n '/^dependencies/,/^}/p' build.gradle.kts
```

```salida
dependencies {
	implementation("org.springframework.boot:spring-boot-starter-security")
	implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	implementation("org.springdoc:springdoc-openapi-starter-webmvc-ui:3.2.1")
	testImplementation("org.springframework.boot:spring-boot-starter-security-test")
	testImplementation("org.springframework.boot:spring-boot-starter-validation-test")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}
```

Entiende cada pieza antes de seguir:

| Dependencia | Para qué existe | Qué pasa si falta |
|---|---|---|
| `spring-boot-starter-webmvc` | El servidor web y los controladores | No hay API que documentar |
| `spring-boot-starter-validation` | Anotaciones como `@NotBlank` y `@Min` | Los datos inválidos pasan sin control |
| `spring-boot-starter-security` | Usuario y contraseña en toda la API | La API queda abierta a cualquiera |
| `springdoc-openapi-starter-webmvc-ui` | Genera `/v3/api-docs` y sirve Swagger UI | No hay contrato ni página interactiva |

La versión de springdoc la eligió el generador: no la copies de un tutorial viejo. La línea 2.x de springdoc es para Spring Boot 3; Spring Boot 4 usa la 3.x.

**Ejemplo 3 · Comprobar que compila**

```bash
./gradlew -q compileJava && echo "compila bien"
```

```salida
compila bien
```

#### Comprueba que funciona

1. Lista los archivos. Debes ver: `./src/main/java/co/reparto/api/RepartoApiApplication.java`.
2. Mira las dependencias. Debes ver: `springdoc-openapi-starter-webmvc-ui` y `spring-boot-starter-security`.
3. Compila. Debes ver: `compila bien`.

**Si no ves eso:** `unzip: command not found` → instala `unzip`. Gradle se queja de la versión de Java → `java -version` debe decir 25; si no, apunta `JAVA_HOME` al JDK 25. Falta la línea de springdoc → generaste sin `springdoc-openapi` en `dependencies`.

### Tema 2: La API de pedidos, con usuario y contraseña · Intermedio · 25 min

#### Explicación

Antes de documentar hace falta algo que documentar: una API pequeña de pedidos con dos operaciones, crear (`POST /pedidos`) y consultar (`GET /pedidos/{id}`), con datos validados y protegida con usuario y contraseña (HTTP Basic).

**Para qué sirve:** es la base real sobre la que springdoc trabajará. También fija el comportamiento que luego quedará descrito: un `201` al crear, un `400` si los datos son malos, un `401` sin credenciales.

**Cómo se hace:** dos `record` (lo que entra y lo que sale), un controlador, una configuración de seguridad, y un usuario de desarrollo en `application.properties`. Esas credenciales son solo de prueba local: en producción irían en variables de entorno, nunca en el repositorio.

**Por qué funciona:** `@Valid` hace que Spring compruebe `@NotBlank` y `@Min(1)` antes de ejecutar el método y responda `400` si fallan; Spring Security exige credenciales en todo lo que no se permita expresamente.

#### Ejemplos

```animacion
sb23-openapi-vivo
```

**Ejemplo 1 · Los dos `record`**

`reparto-api/src/main/java/co/reparto/api/CrearPedido.java`

```java
package co.reparto.api;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

public record CrearPedido(@NotBlank String cliente, @Min(1) int cantidad) {
}
```

`reparto-api/src/main/java/co/reparto/api/PedidoCreado.java`

```java
package co.reparto.api;

public record PedidoCreado(long id, String cliente, int cantidad, String estado) {
}
```

**Ejemplo 2 · El controlador**

`reparto-api/src/main/java/co/reparto/api/PedidoController.java`

```java
package co.reparto.api;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class PedidoController {

	private final Map<Long, PedidoCreado> pedidos = new ConcurrentHashMap<>();
	private final AtomicLong secuencia = new AtomicLong(1000);

	@PostMapping("/pedidos")
	@ResponseStatus(HttpStatus.CREATED)
	public PedidoCreado crear(@Valid @RequestBody CrearPedido pedido) {
		long id = secuencia.incrementAndGet();
		PedidoCreado creado = new PedidoCreado(id, pedido.cliente(), pedido.cantidad(), "RECIBIDO");
		pedidos.put(id, creado);
		return creado;
	}

	@GetMapping("/pedidos/{id}")
	public PedidoCreado consultar(@PathVariable long id) {
		PedidoCreado pedido = pedidos.get(id);
		if (pedido == null) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Pedido no existe");
		}
		return pedido;
	}
}
```

**Ejemplo 3 · La seguridad y el usuario de desarrollo**

`reparto-api/src/main/java/co/reparto/api/SeguridadConfig.java`

```java
package co.reparto.api;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SeguridadConfig {

	@Bean
	SecurityFilterChain cadena(HttpSecurity http) throws Exception {
		return http
				.csrf(csrf -> csrf.disable())
				.authorizeHttpRequests(a -> a.anyRequest().authenticated())
				.httpBasic(Customizer.withDefaults())
				.build();
	}
}
```

`reparto-api/src/main/resources/application.properties`

```properties
spring.application.name=reparto-api
spring.security.user.name=reparto
spring.security.user.password=reparto-dev
```

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `@Valid` + `@NotBlank` / `@Min(1)` | Rechaza datos malos con `400` | Se guardan pedidos sin cliente o con cantidad 0 |
| `anyRequest().authenticated()` | Toda ruta exige credenciales | La API queda abierta |
| `httpBasic(...)` | Acepta usuario y contraseña en la cabecera | Nadie puede autenticarse |
| `csrf.disable()` | Una API que usa Basic no necesita tokens de formulario | Los `POST` responden `403` |
| `spring.security.user.*` | Un usuario fijo de desarrollo | Spring inventa una contraseña aleatoria cada vez |

**Ejemplo 4 · Arrancar y probar**

```bash
nohup ./gradlew -q bootRun > ../app.log 2>&1 &
until grep -q "Started RepartoApi\|BUILD FAILED" ../app.log; do sleep 2; done; echo "arrancó"
cab='Content-Type: application/json'
curl -s -o /dev/null -w 'sin credenciales: %{http_code}\n' -H "$cab" -d '{"cliente":"Ana","cantidad":2}' localhost:8080/pedidos
curl -s -u reparto:reparto-dev -H "$cab" -d '{"cliente":"Ana","cantidad":2}' -w '  (HTTP %{http_code})\n' localhost:8080/pedidos
curl -s -u reparto:reparto-dev -o /dev/null -w 'datos inválidos: %{http_code}\n' -H "$cab" -d '{"cliente":"","cantidad":0}' localhost:8080/pedidos
curl -s -u reparto:reparto-dev -o /dev/null -w 'pedido inexistente: %{http_code}\n' localhost:8080/pedidos/1
```

```salida
arrancó
sin credenciales: 401
{"id":1001,"cliente":"Ana","cantidad":2,"estado":"RECIBIDO"}  (HTTP 201)
datos inválidos: 400
pedido inexistente: 404
```

#### Comprueba que funciona

1. Arranca y crea un pedido con credenciales. Debes ver: `"id":1001` y `(HTTP 201)`.
2. Sin credenciales. Debes ver: `sin credenciales: 401`.
3. Rompe y comprueba: envía `{"cliente":"","cantidad":0}`. Debes ver: `datos inválidos: 400`.

**Si no ves eso:** `403` al crear con credenciales → falta `csrf.disable()`. `401` incluso con credenciales → revisa usuario y contraseña de `application.properties` (y que reiniciaste tras cambiarlos). `Port 8080 was already in use` → otra copia sigue corriendo; ciérrala con `pkill -f RepartoApiApplication`.

### Tema 3: El primer contrato: automático y bloqueado por la seguridad · Intermedio · 20 min

#### Explicación

Sin escribir nada más, springdoc ya genera el contrato. Pero acá aparece el error número uno de este capítulo: **Spring Security protege también `/v3/api-docs` y Swagger UI**, y nadie sin credenciales los puede abrir. La documentación existe, solo que está detrás de la puerta cerrada.

**Para qué sirve conocerlo:** el síntoma (`401`) parece un fallo de springdoc, pero es seguridad haciendo su trabajo. Hay que permitir expresamente esas rutas, y solo esas.

**Cómo se hace:** en `SeguridadConfig`, `requestMatchers(...)` con las rutas de la documentación y `permitAll()`, antes de `anyRequest().authenticated()`. El orden importa: Spring Security usa la primera regla que coincida.

**Por qué funciona:** `/v3/api-docs/**` cubre el contrato (y sus variantes), `/swagger-ui/**` los archivos de la página y `/swagger-ui.html` el atajo que redirige a ella.

#### Ejemplos

```animacion
sb23-openapi-errores
```

**Ejemplo 1 · El contrato, ahora bloqueado**

```bash
curl -s -o /dev/null -w 'contrato sin credenciales: %{http_code}\n' localhost:8080/v3/api-docs
curl -s -u reparto:reparto-dev localhost:8080/v3/api-docs | python3 -c "import json,sys; d=json.load(sys.stdin); print(d['openapi'], '|', d['info']['title'], '|', d['info']['version']); print(sorted(d['paths']))"
```

```salida
contrato sin credenciales: 401
3.1.0 | OpenAPI definition | v0
['/pedidos', '/pedidos/{id}']
```

Con credenciales el contrato sí existe, y lo generó solo: versión `3.1.0` de OpenAPI, las dos rutas. Pero el título es genérico («OpenAPI definition»), porque nadie le ha dicho nada más (tema 4).

**Ejemplo 2 · Permitir solo la documentación**

`reparto-api/src/main/java/co/reparto/api/SeguridadConfig.java`

```java
package co.reparto.api;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SeguridadConfig {

	@Bean
	SecurityFilterChain cadena(HttpSecurity http) throws Exception {
		return http
				.csrf(csrf -> csrf.disable())
				.authorizeHttpRequests(a -> a
						.requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
						.anyRequest().authenticated())
				.httpBasic(Customizer.withDefaults())
				.build();
	}
}
```

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `/v3/api-docs/**` | El contrato JSON | `401` en el contrato; las herramientas no lo pueden leer |
| `/swagger-ui/**` y `/swagger-ui.html` | La página y su atajo | La página no carga (`401`) |
| `permitAll()` antes de `anyRequest()` | La primera regla que coincide gana | Si va después, nunca se alcanza |

**Ejemplo 3 · Reiniciar y comprobar**

```bash
pkill -f '[R]epartoApiApplication'; sleep 2
nohup ./gradlew -q bootRun > ../app.log 2>&1 &
until grep -q "Started RepartoApi\|BUILD FAILED" ../app.log; do sleep 2; done; echo "arrancó"
curl -s -o /dev/null -w 'contrato sin credenciales: %{http_code}\n' localhost:8080/v3/api-docs
curl -s -o /dev/null -w 'página: %{http_code}\n' localhost:8080/swagger-ui/index.html
curl -s -o /dev/null -w 'atajo: %{http_code} -> %{redirect_url}\n' localhost:8080/swagger-ui.html
curl -s -o /dev/null -w 'la API sigue protegida: %{http_code}\n' localhost:8080/pedidos/1
```

```salida
arrancó
contrato sin credenciales: 200
página: 200
atajo: 302 -> http://localhost:8080/swagger-ui/index.html
la API sigue protegida: 401
```

La documentación ya es pública; la API sigue pidiendo credenciales.

#### Comprueba que funciona

1. Antes del cambio, pide `/v3/api-docs` sin credenciales. Debes ver: `401`.
2. Aplica el cambio, reinicia y repite. Debes ver: `200`.
3. Rompe y comprueba: pide `/pedidos/1` sin credenciales. Debes ver: `401`: solo la documentación quedó abierta, la API no.

**Si no ves eso:** sigue el `401` tras el cambio → no reiniciaste, o dejaste `permitAll()` después de `anyRequest()`. Un `404` en `/swagger-ui/index.html` → falta la dependencia `springdoc-openapi-starter-webmvc-ui` (la versión sin `-ui` solo da el JSON).

### Tema 4: Un contrato bien descrito: `@OpenAPIDefinition`, `@Tag`, `@Operation`, `@Schema` · Intermedio · 30 min

#### Explicación

El contrato automático describe la forma, pero no el sentido: título genérico, grupo llamado `pedido-controller`, ninguna explicación de qué hace cada operación, ningún ejemplo. Las anotaciones de OpenAPI agregan eso sin cambiar el comportamiento de la API.

**Para qué sirve:** es lo que un humano lee. Un `summary` claro, los códigos de respuesta posibles (`201`, `400`) y un valor de ejemplo en cada campo ahorran preguntas.

**Cómo se hace:** `@OpenAPIDefinition` (título, versión, contacto) y `@SecurityScheme` (cómo se autentica) en una clase de configuración; `@Tag`, `@SecurityRequirement`, `@Operation` y `@ApiResponse` en el controlador; `@Schema` en cada campo de los `record`; `@Hidden` en lo que no debe documentarse.

**Por qué funciona:** springdoc lee estas anotaciones al arrancar y las vuelca en el JSON. El `@Schema(example=...)` es lo que Swagger UI usa para rellenar el cuerpo de ejemplo del botón «Try it out».

#### Ejemplos

```animacion
sb23-openapi-schema
```

**Ejemplo 1 · La información general y la forma de autenticarse**

`reparto-api/src/main/java/co/reparto/api/OpenApiConfig.java`

```java
package co.reparto.api;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Contact;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import org.springframework.context.annotation.Configuration;

@Configuration
@OpenAPIDefinition(info = @Info(
		title = "Reparto API",
		version = "1.0.0",
		description = "Creación y consulta de pedidos de Reparto.",
		contact = @Contact(name = "Equipo Reparto", email = "api@reparto.co")))
@SecurityScheme(name = "basicAuth", type = SecuritySchemeType.HTTP, scheme = "basic",
		description = "Usuario y contraseña de la API (en desarrollo: reparto / reparto-dev).")
public class OpenApiConfig {
}
```

**Ejemplo 2 · Los datos, con descripción y ejemplo**

`reparto-api/src/main/java/co/reparto/api/CrearPedido.java`

```java
package co.reparto.api;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

@Schema(description = "Datos para crear un pedido")
public record CrearPedido(
		@Schema(description = "Nombre de quien recibe el pedido", example = "Ana Gómez") @NotBlank String cliente,
		@Schema(description = "Unidades pedidas (mínimo 1)", example = "2") @Min(1) int cantidad) {
}
```

`reparto-api/src/main/java/co/reparto/api/PedidoCreado.java`

```java
package co.reparto.api;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Un pedido ya registrado")
public record PedidoCreado(
		@Schema(description = "Número asignado por el sistema", example = "1001") long id,
		@Schema(description = "Quien recibe el pedido", example = "Ana Gómez") String cliente,
		@Schema(description = "Unidades pedidas", example = "2") int cantidad,
		@Schema(description = "Estado actual", example = "RECIBIDO") String estado) {
}
```

**Ejemplo 3 · El controlador, con cada operación explicada**

`reparto-api/src/main/java/co/reparto/api/PedidoController.java`

```java
package co.reparto.api;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

import io.swagger.v3.oas.annotations.Hidden;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@Tag(name = "Pedidos", description = "Crear y consultar pedidos")
@SecurityRequirement(name = "basicAuth")
public class PedidoController {

	private final Map<Long, PedidoCreado> pedidos = new ConcurrentHashMap<>();
	private final AtomicLong secuencia = new AtomicLong(1000);

	@PostMapping("/pedidos")
	@ResponseStatus(HttpStatus.CREATED)
	@Operation(summary = "Crear un pedido", description = "Registra un pedido nuevo y devuelve el número asignado.")
	@ApiResponse(responseCode = "201", description = "Pedido creado")
	@ApiResponse(responseCode = "400", description = "Datos inválidos (cliente vacío o cantidad menor que 1)", content = @Content)
	public PedidoCreado crear(@Valid @RequestBody CrearPedido pedido) {
		long id = secuencia.incrementAndGet();
		PedidoCreado creado = new PedidoCreado(id, pedido.cliente(), pedido.cantidad(), "RECIBIDO");
		pedidos.put(id, creado);
		return creado;
	}

	@GetMapping("/pedidos/{id}")
	@Operation(summary = "Consultar un pedido por su número")
	@ApiResponse(responseCode = "200", description = "El pedido existe")
	@ApiResponse(responseCode = "404", description = "No existe un pedido con ese número", content = @Content)
	public PedidoCreado consultar(@PathVariable long id) {
		PedidoCreado pedido = pedidos.get(id);
		if (pedido == null) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Pedido no existe");
		}
		return pedido;
	}

	@Hidden // endpoint interno: no aparece en la documentación pública
	@GetMapping("/interno/estado")
	public Map<String, String> estado() {
		return Map.of("estado", "ok");
	}
}
```

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `@OpenAPIDefinition(info = ...)` | Título, versión y contacto de la API | El título sale genérico («OpenAPI definition», versión `v0`) |
| `@SecurityScheme` + `@SecurityRequirement` | Explica cómo autenticarse y marca qué operaciones lo exigen | No hay botón «Authorize» y las pruebas desde la página dan `401` |
| `@Tag` | Nombre y descripción del grupo | El grupo se llama `pedido-controller` |
| `@Operation` y `@ApiResponse` | Qué hace cada operación y qué respuestas tiene | Solo aparece la respuesta de éxito |
| `@Schema(example = ...)` | Descripción y valor de ejemplo por campo | «Try it out» rellena con valores sin sentido |
| `@Hidden` | Oculta un endpoint de la documentación | Un endpoint interno queda publicado |

**Ejemplo 4 · Reiniciar y leer el contrato**

```bash
pkill -f '[R]epartoApiApplication'; sleep 2
nohup ./gradlew -q bootRun > ../app.log 2>&1 &
until grep -q "Started RepartoApi\|BUILD FAILED" ../app.log; do sleep 2; done; echo "arrancó"
curl -s localhost:8080/v3/api-docs | python3 -c "import json,sys; d=json.load(sys.stdin); print(d['info']['title'], '|', d['info']['version']); print(sorted(d['paths'])); print('respuestas de POST /pedidos:', sorted(d['paths']['/pedidos']['post']['responses'])); print('ejemplo de cliente:', d['components']['schemas']['CrearPedido']['properties']['cliente']['example']); print('seguridad:', d['components']['securitySchemes']['basicAuth']['scheme'])"
curl -s localhost:8080/v3/api-docs | grep -c "interno"
curl -s -u reparto:reparto-dev -o /dev/null -w 'el endpoint oculto sigue funcionando: %{http_code}\n' localhost:8080/interno/estado
```

```salida
arrancó
Reparto API | 1.0.0
['/pedidos', '/pedidos/{id}']
respuestas de POST /pedidos: ['201', '400']
ejemplo de cliente: Ana Gómez
seguridad: basic
0
el endpoint oculto sigue funcionando: 200
```

`@Hidden` solo lo quita de la documentación: el endpoint sigue existiendo y protegido (si se necesita cerrarlo de verdad, es tarea de la seguridad, no de la documentación).

**Ejemplo 5 · Swagger UI en el navegador**

Abre `http://localhost:8080/swagger-ui/index.html`. Esto es lo que se ve al expandir «POST /pedidos» (captura real, con el título, el botón «Authorize», el grupo «Pedidos» y la descripción de la operación):

![Swagger UI de Reparto API con el grupo Pedidos y la operación POST /pedidos expandida](./figures/m23-tema4-swagger.png)

Con «Authorize» se escriben el usuario y la contraseña una sola vez, y «Try it out» → «Execute» envía la petición real, con el ejemplo ya rellenado.

#### Comprueba que funciona

1. Lee el contrato. Debes ver: `Reparto API | 1.0.0` y `['/pedidos', '/pedidos/{id}']`.
2. Mira las respuestas de `POST /pedidos`. Debes ver: `['201', '400']`.
3. Rompe y comprueba: quita `@Hidden` del endpoint interno y reinicia. Debes ver: `/interno/estado` aparece en la lista de rutas del contrato. Devuélvelo.

**Si no ves eso:** el título sigue siendo «OpenAPI definition» → `OpenApiConfig` no está en el paquete `co.reparto.api` o le falta `@Configuration`. Falta el botón «Authorize» → no está el `@SecurityScheme` o el nombre de `@SecurityRequirement` no coincide con el suyo (`basicAuth`).

### Tema 5: El contrato como red de seguridad: pruebas automáticas · Avanzado · 25 min

#### Explicación

El contrato publicado es una promesa a quien consume la API. Si alguien renombra un campo, quita una respuesta o borra un `@Operation` sin querer, la promesa se rompe en silencio. Una prueba que lee `/v3/api-docs` lo detecta antes de publicar.

**Para qué sirve:** es una prueba de contrato barata: no necesita navegador ni servidor real, y falla con un mensaje claro cuando el contrato cambia.

**Cómo se hace:** `@SpringBootTest` con `@AutoConfigureMockMvc` y `jsonPath` sobre `/v3/api-docs`: se comprueban el título, el resumen de una operación, que exista la respuesta `400` y que un campo tenga su ejemplo; y que el endpoint interno **no** esté.

**Por qué funciona:** `MockMvc` ejecuta la aplicación completa en memoria; springdoc genera el contrato igual que en producción.

#### Ejemplos

```animacion
sb23-openapi-vivo
```

**Ejemplo 1 · Dos pruebas de contrato**

`reparto-api/src/test/java/co/reparto/api/ContratoOpenApiTests.java`

```java
package co.reparto.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class ContratoOpenApiTests {

	@Autowired
	MockMvc mvc;

	@Test
	void elContratoDescribeLaApi() throws Exception {
		mvc.perform(get("/v3/api-docs"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.openapi").value("3.1.0"))
				.andExpect(jsonPath("$.info.title").value("Reparto API"))
				.andExpect(jsonPath("$.paths['/pedidos'].post.summary").value("Crear un pedido"))
				.andExpect(jsonPath("$.paths['/pedidos'].post.responses['400']").exists())
				.andExpect(jsonPath("$.components.schemas.CrearPedido.properties.cliente.example").value("Ana Gómez"));
	}

	@Test
	void elEndpointInternoNoSeDocumenta() throws Exception {
		mvc.perform(get("/v3/api-docs"))
				.andExpect(jsonPath("$.paths['/interno/estado']").doesNotExist());
	}
}
```

**Ejemplo 2 · Correrlas**

```bash
pkill -f '[R]epartoApiApplication'; sleep 2
./gradlew -q test > ../test.log 2>&1 && echo "las pruebas pasan"
grep -o 'tests="[0-9]*" skipped="[0-9]*" failures="[0-9]*"' build/test-results/test/TEST-co.reparto.api.ContratoOpenApiTests.xml
```

```salida
las pruebas pasan
tests="2" skipped="0" failures="0"
```

**Ejemplo 3 · Una prueba que atrapa un cambio de verdad**

Se borra el `summary` de una operación (un cambio fácil de hacer sin querer), se corre y se restaura:

```bash
cp src/main/java/co/reparto/api/PedidoController.java ../controlador.guardado
sed -i 's/@Operation(summary = "Crear un pedido", /@Operation(/' src/main/java/co/reparto/api/PedidoController.java
./gradlew test --console=plain > ../test.log 2>&1 || echo "la prueba falla"
grep -o "ContratoOpenApiTests > [A-Za-z]*() FAILED" ../test.log
cp ../controlador.guardado src/main/java/co/reparto/api/PedidoController.java
./gradlew -q test > ../test.log 2>&1 && echo "las pruebas pasan otra vez"
```

```salida
la prueba falla
ContratoOpenApiTests > elContratoDescribeLaApi() FAILED
las pruebas pasan otra vez
```

#### Comprueba que funciona

1. Crea la clase y corre `./gradlew test`. Debes ver: `BUILD SUCCESSFUL`.
2. Mira el reporte. Debes ver: `tests="2"` y `failures="0"`.
3. Rompe y comprueba: cambia el título en `OpenApiConfig` y corre. Debes ver: falla `elContratoDescribeLaApi`.

**Si no ves eso:** `package org.springframework.boot.webmvc.test.autoconfigure does not exist` → en Spring Boot 4 `@AutoConfigureMockMvc` vive en ese paquete (en Boot 3 estaba en `...boot.test.autoconfigure.web.servlet`); los ejemplos viejos de internet usan el paquete anterior. Las pruebas dan `401` → falta el `permitAll()` del tema 3.

### Tema 6: Cerrar la documentación en producción · Avanzado · 20 min

#### Explicación

Un contrato público ayuda en desarrollo, pero en producción le muestra a cualquiera cada ruta, cada campo y cada código de error de tu API. En un sistema real se publica solo donde hace falta (desarrollo, staging) y se apaga en producción.

**Para qué sirve:** reduce lo que un atacante puede descubrir y evita que una documentación pensada para tu equipo quede en internet.

**Cómo se hace:** un archivo `application-prod.properties`, que Spring lee **solo** cuando el perfil `prod` está activo, con dos propiedades: `springdoc.api-docs.enabled=false` y `springdoc.swagger-ui.enabled=false`. Se activa con la variable de entorno `SPRING_PROFILES_ACTIVE=prod` (o `--spring.profiles.active=prod`).

**Por qué funciona:** con esas propiedades springdoc ni siquiera registra sus rutas; el contrato deja de existir, no solo de mostrarse.

#### Ejemplos

```animacion
sb23-openapi-jwt
```

**Ejemplo 1 · El perfil de producción**

`reparto-api/src/main/resources/application-prod.properties`

```properties
springdoc.api-docs.enabled=false
springdoc.swagger-ui.enabled=false
```

**Ejemplo 2 · Arrancar en producción y pedir la documentación**

```bash
SPRING_PROFILES_ACTIVE=prod nohup ./gradlew -q bootRun > ../prod.log 2>&1 &
until grep -q "Started RepartoApi\|BUILD FAILED" ../prod.log; do sleep 2; done; echo "arrancó en producción"
curl -s -u reparto:reparto-dev -o /dev/null -w 'contrato con credenciales: %{http_code}\n' localhost:8080/v3/api-docs
curl -s -u reparto:reparto-dev -o /dev/null -w 'página con credenciales: %{http_code}\n' localhost:8080/swagger-ui/index.html
curl -s -o /dev/null -w 'contrato sin credenciales: %{http_code}\n' localhost:8080/v3/api-docs
```

```salida
arrancó en producción
contrato con credenciales: 404
página con credenciales: 404
contrato sin credenciales: 401
```

Con credenciales el contrato ya **no existe** (`404`). Sin credenciales sale `401` y no `404`: al no encontrar la ruta, Spring pasa por su página de error, y esa también exige autenticarse. Para quien intenta entrar sin permiso el resultado práctico es el mismo: no ve nada.

**Ejemplo 3 · Una prueba que lo vigila**

`reparto-api/src/test/java/co/reparto/api/DocumentacionEnProduccionTests.java`

```java
package co.reparto.api;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.httpBasic;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("prod")
class DocumentacionEnProduccionTests {

	@Autowired
	MockMvc mvc;

	@Test
	void enProduccionNoSePublicaElContrato() throws Exception {
		mvc.perform(get("/v3/api-docs").with(httpBasic("reparto", "reparto-dev"))).andExpect(status().isNotFound());
	}
}
```

```bash
pkill -f '[R]epartoApiApplication'; sleep 2
./gradlew -q test > ../test.log 2>&1 && echo "las pruebas pasan"
grep -o 'tests="[0-9]*" skipped="[0-9]*" failures="[0-9]*"' build/test-results/test/TEST-co.reparto.api.DocumentacionEnProduccionTests.xml
```

```salida
las pruebas pasan
tests="1" skipped="0" failures="0"
```

Si alguien borra `application-prod.properties` por error, esta prueba falla antes de que la documentación se publique.

#### Comprueba que funciona

1. Arranca con `SPRING_PROFILES_ACTIVE=prod` y pide el contrato con credenciales. Debes ver: `404`.
2. Arranca sin el perfil y repite. Debes ver: `200` (la documentación sí existe en desarrollo).
3. Rompe y comprueba: borra `application-prod.properties` y corre las pruebas. Debes ver: falla `DocumentacionEnProduccionTests`, porque el contrato volvió a publicarse.

**Si no ves eso:** el perfil `prod` no se activa → el nombre del archivo debe ser exactamente `application-prod.properties` y la variable `SPRING_PROFILES_ACTIVE` debe estar en el mismo comando que arranca la aplicación. Aparece `profile is active: "prod"` en `../prod.log` cuando sí se activó.

**Para ir más allá:** [Documentación de springdoc-openapi](https://springdoc.org/) · [Especificación OpenAPI 3.1](https://spec.openapis.org/oas/v3.1.0) · [Swagger UI](https://swagger.io/tools/swagger-ui/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: sb23-openapi
pregunta: ¿Qué genera Swagger UI a partir de OpenAPI en una API Spring?
opciones:
- La base de datos
- [x] Documentación interactiva donde se pueden probar los endpoints desde el navegador
- El código de los controladores
- Las entidades JPA
pista: Documentación "viva" que se prueba en el navegador.
paso: OpenAPI describe la API en un formato estándar.
paso: Swagger UI lo muestra como documentación navegable y probable.
```

```practica
id: sb23-viva
pregunta: ¿Por qué se llama documentación "viva"?
opciones:
- Porque tiene animaciones
- [x] Porque se genera del código real, así no se desactualiza como un documento aparte
- Porque la escribe un humano cada día
- Porque usa IA
pista: Nace del código, no de un Word paralelo.
paso: Un documento manual se desactualiza cuando el código cambia.
paso: La doc viva se genera del código, siempre reflejando la API real.
```
