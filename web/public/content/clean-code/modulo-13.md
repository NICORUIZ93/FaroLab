# Módulo 13: El adaptador web paso a paso

**Objetivo:** conectar el servicio de Reparto con HTTP: agregar Spring Web, escribir `PedidoController` con `@RestController`, separar el JSON del dominio con records de request y response, traducir los errores del dominio a respuestas HTTP con `ProblemDetail` y probar todo con `curl`.

**Vienes de:** [Módulo 12: Llevarlo a Spring Boot](/curso/clean-code/12).

**Sigues con:** [Módulo 14: El adaptador de persistencia paso a paso](/curso/clean-code/14).

**Punto de partida:** si vienes del capítulo 12, sigue con tu carpeta. Si empiezas aquí, descarga [`clean-code-reparto-cap12.zip`](/starters/clean-code-reparto-cap12.zip) (la carpeta `reparto` tal como queda al final del capítulo 12, compilada y comprobada) y descomprímela con `unzip clean-code-reparto-cap12.zip -d ~`. Necesitas JDK 25 (capítulo 0).

**Para practicar:** el proyecto `reparto` del capítulo 12. Cada ejemplo muestra los archivos completos que cambian. Después de guardarlos, detén la aplicación con Ctrl+C, vuelve a ejecutar `./gradlew bootRun` y, en otra terminal, la petición `curl` del ejemplo. Tu id será distinto: es un UUID nuevo en cada pedido.

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 5 min

#### Explicación

Al final del capítulo 12, `reparto` es un proyecto de Spring Boot con el dominio, los puertos, `PedidoService`, dos adaptadores de salida (en memoria y en consola) y `PedidoConfig`, que los conecta. Pero nadie de afuera lo puede usar: no hay **adaptador de entrada**. En este capítulo agregas el primero, el adaptador web, a la izquierda del hexágono.

```mermaid
flowchart LR
    curl["curl / navegador"] -->|HTTP| web["PedidoController<br/>(nuevo)"]
    web --> uc["CrearPedidoUseCase<br/>ConsultarPedidoUseCase"]
    subgraph hex["el hexágono (ya existe)"]
        uc --> svc["PedidoService"] --> dom["Pedido"]
    end
    svc --> mem["PedidoRepositoryEnMemoria"]
    style web fill:#ffe9a8
```

#### Ejemplos

```animacion
cc13-donde-estamos
```

**Ejemplo 1 · El proyecto del capítulo 12 arranca y se apaga**

Ejecuta el proyecto tal como quedó en el capítulo 12. Este es su `build.gradle`:

`build.gradle`

```groovy
plugins {
    id 'java'
    // Mantiene la configuración de Spring Boot del capítulo 12
    id 'org.springframework.boot' version '4.2.0'
    id 'io.spring.dependency-management' version '1.1.7'
}

group = 'co.reparto'
version = '0.0.1-SNAPSHOT'

java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(25)
    }
}

repositories {
    mavenCentral()
}

dependencies {
    // Sin starter web aún: la app arranca los beans y se cierra sola al instante
    implementation 'org.springframework.boot:spring-boot-starter'

    testImplementation 'org.springframework.boot:spring-boot-starter-test'
    testRuntimeOnly 'org.junit.platform:junit-platform-launcher'
}

tasks.named('test') {
    useJUnitPlatform()
    testLogging {
        events 'passed', 'failed'
        exceptionFormat = 'full'
    }
}
```

```salida
$ ./gradlew bootRun
2026-12-08T22:02:22.684-05:00  INFO 6658 --- [reparto] [           main] co.reparto.pedidos.RepartoApplication    : Started RepartoApplication in 5.937 seconds (process running for 7.204)
BUILD SUCCESSFUL in 2m 2s
4 actionable tasks: 3 executed, 1 up-to-date
```

La aplicación crea sus beans (`PedidoService`, los adaptadores), dice `Started` y termina: `BUILD SUCCESSFUL`. No se queda esperando porque no hay ningún servidor que escuche peticiones. Eso es lo que agrega este capítulo.

#### Comprueba que funciona

1. En la carpeta `reparto` del capítulo 12 ejecuta `./gradlew bootRun`. Debes ver: `Started RepartoApplication in ...` y, enseguida, `BUILD SUCCESSFUL`. La aplicación se apaga sola porque todavía no tiene servidor web.
2. Ejecuta `./gradlew test`. Debes ver: `RepartoApplicationTests > laAplicacionArranca() PASSED`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sale `APPLICATION FAILED TO START` con `required a bean of type ... PedidoRepository`, quedó sin hacer el arreglo del tema 6 del capítulo 12 → devuelve el `@Bean` `pedidoRepository()` a `PedidoConfig`. Si aparecen líneas de `Pedido ... tarifa`, no borraste `PedidosDeEjemplo.java`.

### Tema 2: Spring Web: el servidor que escucha HTTP · Fundamentos · 10 min

#### Explicación

**Qué es:** una tienda necesita una puerta abierta y alguien en el mostrador; sin eso, adentro puede estar todo listo, pero nadie entra. **Spring Web MVC** es esa puerta: un servidor web (Tomcat) que escucha peticiones HTTP en el puerto 8080 y se las entrega a tus clases. Llega con la dependencia `spring-boot-starter-webmvc`.

**Para qué sirve:** sin servidor, Reparto no recibe pedidos de ninguna aplicación: ni del celular del cliente ni de la página de la empresa. Con él, `curl localhost:8080/...` llega a tu código.

**Cómo se hace:** en `build.gradle` cambias `spring-boot-starter` por `spring-boot-starter-webmvc` (y el de pruebas por `spring-boot-starter-webmvc-test`), ejecutas `./gradlew bootRun` y lo pruebas con `curl`.

#### Ejemplos

```animacion
cc13-spring-web
```

**Ejemplo 1 · Tomcat en el puerto 8080**

Solo cambia `build.gradle`: dos líneas de `dependencies`.

`build.gradle` <!-- v2 -->

```groovy
plugins {
    id 'java'
    id 'org.springframework.boot' version '4.2.0'
    id 'io.spring.dependency-management' version '1.1.7'
}

group = 'co.reparto'
version = '0.0.1-SNAPSHOT'

java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(25)
    }
}

repositories {
    mavenCentral()
}

dependencies {
    // Incorpora Tomcat y Spring MVC para escuchar peticiones HTTP en el puerto 8080
    implementation 'org.springframework.boot:spring-boot-starter-webmvc'

    // Habilita utilidades de prueba para el adaptador web sin perder el núcleo limpio
    testImplementation 'org.springframework.boot:spring-boot-starter-webmvc-test'
    testRuntimeOnly 'org.junit.platform:junit-platform-launcher'
}

tasks.named('test') {
    useJUnitPlatform()
    testLogging {
        events 'passed', 'failed'
        exceptionFormat = 'full'
    }
}
```

```salida
$ ./gradlew bootRun
> Task :bootRun
2026-12-08T22:24:44.013-05:00  INFO 8501 --- [reparto] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat initialized with port 8080 (http)
2026-12-08T22:24:44.356-05:00  INFO 8501 --- [reparto] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T22:24:44.361-05:00  INFO 8501 --- [reparto] [           main] co.reparto.pedidos.RepartoApplication    : Started RepartoApplication in 1.512 seconds (process running for 1.891)
```

Aparecen dos líneas nuevas: `Tomcat initialized with port 8080` y `Tomcat started on port 8080`. Esta vez la aplicación no termina: Gradle se queda en `bootRun` mientras el servidor espera. Para detenerla, Ctrl+C.

**Ejemplo 2 · La primera petición**

Con la aplicación encendida, abre otra terminal y pide `/pedidos`.

```salida
$ curl -si localhost:8080/pedidos
HTTP/1.1 404 
Content-Type: application/json
Transfer-Encoding: chunked
Date: Wed, 09 Dec 2026 03:24:46 GMT

{"timestamp":"2026-12-09T03:24:46.242Z","status":404,"error":"Not Found","path":"/pedidos"}
```

`-i` muestra también la línea de estado y los encabezados. El servidor responde, pero con `404 Not Found`: todavía no hay ninguna clase que atienda `/pedidos`. Eso es el tema 3.

#### Comprueba que funciona

1. Cambia las dos líneas de `dependencies` en `build.gradle`, guarda y ejecuta `./gradlew bootRun`. Debes ver: `Tomcat initialized with port 8080 (http)`, `Tomcat started on port 8080 (http)` y `Started RepartoApplication`. Esta vez la terminal se queda esperando, sin `BUILD SUCCESSFUL`.
2. Con la aplicación encendida, abre otra terminal y ejecuta `curl -si localhost:8080/pedidos`. Debes ver: `HTTP/1.1 404` y en el cuerpo `"error":"Not Found","path":"/pedidos"`. El servidor responde, aunque aún nadie atiende esa ruta.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Spring Web: el servidor que escucha HTTP», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si la aplicación sigue apagándose sola, Gradle no recargó las dependencias porque el archivo no se guardó → guarda `build.gradle` y vuelve a ejecutar. Si dice `Port 8080 was already in use`, quedó otra aplicación encendida → ciérrala con Ctrl+C en su terminal.

### Tema 3: @RestController y @PostMapping · Fundamentos · 15 min

#### Explicación

**Qué es:** el mesero de un restaurante toma tu pedido en la mesa y lo lleva a la cocina; él no cocina. Un **controlador REST** (`@RestController`) hace lo mismo: recibe la petición HTTP, llama al caso de uso y devuelve la respuesta en JSON. `@PostMapping` dice qué método atiende un `POST`.

**Para qué sirve:** en Reparto, `PedidoController` es el **adaptador de entrada** web: traduce HTTP al puerto `CrearPedidoUseCase`. Las reglas siguen en `Pedido` y `PedidoService`; si mañana llegan pedidos por otra vía, el controlador cambia y el hexágono no.

**Cómo se hace:** creas `PedidoController` en `adapter.in.web`, recibes `CrearPedidoUseCase` por el constructor, escribes un método con `@PostMapping` y `@RequestBody`, y le pones `@ResponseStatus(HttpStatus.CREATED)`.

#### Ejemplos

```animacion
cc13-rest-controller
```

**Ejemplo 1 · POST /pedidos llama al caso de uso**

Un archivo nuevo. Spring lo encuentra solo porque está dentro de `co.reparto.pedidos` y tiene `@RestController`; el `CrearPedidoUseCase` que pide en el constructor es el `PedidoService` del `@Bean` de `PedidoConfig`.

`src/main/java/co/reparto/pedidos/adapter/in/web/PedidoController.java`

```java
package co.reparto.pedidos.adapter.in.web;

import co.reparto.pedidos.application.port.in.CrearPedidoCommand;
import co.reparto.pedidos.application.port.in.CrearPedidoUseCase;
import co.reparto.pedidos.application.port.in.PedidoCreado;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Adaptador de entrada: traduce HTTP a casos de uso. */
// @RestController expone métodos HTTP y serializa respuestas a JSON automáticamente
@RestController
// @RequestMapping fija la ruta base del recurso /pedidos para todo el controlador
@RequestMapping("/pedidos")
public class PedidoController {

    private final CrearPedidoUseCase crearPedido;

    // Recibe el puerto de entrada inyectado por Spring desde PedidoConfig
    public PedidoController(CrearPedidoUseCase crearPedido) {
        this.crearPedido = crearPedido;
    }

    // @PostMapping atiende POST /pedidos; @RequestBody convierte el JSON al comando
    @PostMapping
    PedidoCreado crear(@RequestBody CrearPedidoCommand comando) {
        return crearPedido.crear(comando);
    }
}
```

```salida
$ curl -s -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","calle":"Calle 80 # 15-20","ciudad":"Bogotá","pesoKg":2}'
{"id":{"valor":"6fb20212-c96d-49a2-b045-57c793812ca3"},"tarifa":{"pesos":9000}}
```

**Nombres que aparecen aquí por primera vez:**

- `@RequestMapping`: la parte de la dirección común a todos sus métodos.

El caso de uso creó el pedido y respondió su id y su tarifa. Pero mira la forma del JSON: `{"id":{"valor":...}}` y `{"tarifa":{"pesos":9000}}`. Spring convirtió tal cual los records `PedidoId` y `Dinero` del dominio.

**Ejemplo 2 · Responder 201 Created**

Crear algo en HTTP se responde con `201 Created`, no con `200 OK`. Cambia solo `PedidoController.java`:

`src/main/java/co/reparto/pedidos/adapter/in/web/PedidoController.java` <!-- v2 -->

```java
package co.reparto.pedidos.adapter.in.web;

import co.reparto.pedidos.application.port.in.CrearPedidoCommand;
import co.reparto.pedidos.application.port.in.CrearPedidoUseCase;
import co.reparto.pedidos.application.port.in.PedidoCreado;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Adaptador de entrada: traduce HTTP a casos de uso. */
// @RestController convierte este adaptador en un endpoint HTTP gestionado por Spring MVC
@RestController
@RequestMapping("/pedidos")
public class PedidoController {

    private final CrearPedidoUseCase crearPedido;

    public PedidoController(CrearPedidoUseCase crearPedido) {
        this.crearPedido = crearPedido;
    }

    @PostMapping
    // @ResponseStatus devuelve 201 Created en lugar de 200 OK porque se creó un recurso nuevo
    @ResponseStatus(HttpStatus.CREATED)
    PedidoCreado crear(@RequestBody CrearPedidoCommand comando) {
        return crearPedido.crear(comando);
    }
}
```

```salida
$ curl -si -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","calle":"Calle 80 # 15-20","ciudad":"Bogotá","pesoKg":2}'
HTTP/1.1 201 
Content-Type: application/json
Content-Length: 79
Date: Tue, 08 Dec 2026 23:01:10 GMT

{"id":{"valor":"73974e7d-3671-455e-b0b7-1a884527f6ed"},"tarifa":{"pesos":9000}}
```

La primera línea ahora dice `201`. El cuerpo sigue mostrando el dominio por dentro; el tema 4 lo separa.

#### Comprueba que funciona

1. Guarda `PedidoController.java` del ejemplo 1, detén la aplicación con Ctrl+C, vuelve a ejecutar `./gradlew bootRun` y, en otra terminal, envía el `curl` del ejemplo. Debes ver: `{"id":{"valor":"<un id>"},"tarifa":{"pesos":9000}}`. Spring devolvió los records del dominio tal cual.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «@RestController y @PostMapping», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sigues recibiendo `404`, no reiniciaste `bootRun` después de guardar → Ctrl+C y vuelve a arrancar. Si el `curl` responde `415`, falta `-H 'Content-Type: application/json'`. En Windows, si el JSON da error de comillas, ejecuta el `curl` desde Git Bash.

### Tema 4: DTOs de request y response y su mapeo · Fundamentos · 20 min

#### Explicación

**Qué es:** en una ventanilla del banco llenas un formulario; el banco no te deja escribir en su libro de cuentas. Un **DTO** (objeto de transferencia de datos) es ese formulario: un record con la forma exacta del JSON. El **request** es el que llega; el **response**, el que sale. **Mapear** es copiar los datos de una forma a la otra.

**Para qué sirve:** si el JSON es el dominio, cambiar `Dinero` o `PedidoId` rompe a todos los clientes de la API, y un cliente podría mandar campos que el dominio no debe aceptar. Con DTOs, el dominio y el JSON cambian por separado.

**Cómo se hace:** creas `CrearPedidoRequest` y `PedidoCreadoResponse` en `adapter.in.web`, y en el controlador mapeas request → `CrearPedidoCommand` y `PedidoCreado` → response. Para consultar, agregas `ConsultarPedidoUseCase` y `PedidoResponse`.

#### Ejemplos

```animacion
cc13-dtos
```

**Ejemplo 1 · El JSON deja de ser el dominio**

Dos records nuevos y el controlador que los usa.

`src/main/java/co/reparto/pedidos/adapter/in/web/CrearPedidoRequest.java`

```java
package co.reparto.pedidos.adapter.in.web;

/** El JSON que llega en POST /pedidos. */
public record CrearPedidoRequest(String cliente, String calle, String ciudad, int pesoKg) {
}
```

`src/main/java/co/reparto/pedidos/adapter/in/web/PedidoCreadoResponse.java`

```java
package co.reparto.pedidos.adapter.in.web;

import co.reparto.pedidos.application.port.in.PedidoCreado;

/** DTO de respuesta para POST /pedidos: desacopla el JSON público de los tipos del dominio. */
public record PedidoCreadoResponse(String id, long tarifa) {

    // Traduce los objetos de valor (PedidoId y Dinero) a tipos simples para la API HTTP
    static PedidoCreadoResponse desde(PedidoCreado creado) {
        return new PedidoCreadoResponse(creado.id().toString(), creado.tarifa().pesos());
    }
}
```

`src/main/java/co/reparto/pedidos/adapter/in/web/PedidoController.java` <!-- v3 -->

```java
package co.reparto.pedidos.adapter.in.web;

import co.reparto.pedidos.application.port.in.CrearPedidoCommand;
import co.reparto.pedidos.application.port.in.CrearPedidoUseCase;
import co.reparto.pedidos.application.port.in.PedidoCreado;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Adaptador de entrada: traduce HTTP a casos de uso. */
@RestController
@RequestMapping("/pedidos")
public class PedidoController {

    private final CrearPedidoUseCase crearPedido;

    public PedidoController(CrearPedidoUseCase crearPedido) {
        this.crearPedido = crearPedido;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    PedidoCreadoResponse crear(@RequestBody CrearPedidoRequest request) {
        // Mapea el DTO HTTP al comando del puerto de entrada para aislar el núcleo de la web
        var comando = new CrearPedidoCommand(
                request.cliente(), request.calle(), request.ciudad(), request.pesoKg());
        PedidoCreado creado = crearPedido.crear(comando);
        // Convierte la respuesta del caso de uso al DTO JSON externo
        return PedidoCreadoResponse.desde(creado);
    }
}
```

```salida
$ curl -si -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","calle":"Calle 80 # 15-20","ciudad":"Bogotá","pesoKg":2}'
HTTP/1.1 201 
Content-Type: application/json
Content-Length: 59
Date: Tue, 08 Dec 2026 23:02:14 GMT

{"id":"9285d117-ae8c-4798-bbb2-57594c1743c9","tarifa":9000}
```

Ahora `id` es un texto y `tarifa` un número. `PedidoCreadoResponse.desde(...)` es el único lugar que sabe convertir el resultado del caso de uso en JSON; el dominio no se enteró.

**Ejemplo 2 · GET /pedidos/{id}: consultar un pedido**

Para leer un pedido hace falta otro puerto de entrada, `ConsultarPedidoUseCase`, que `PedidoService` implementa. Cambian `PedidoService.java` y `PedidoController.java`; los otros dos archivos son nuevos.

`src/main/java/co/reparto/pedidos/application/port/in/ConsultarPedidoUseCase.java`

```java
package co.reparto.pedidos.application.port.in;

import co.reparto.pedidos.domain.Pedido;
import co.reparto.pedidos.domain.PedidoId;

/** Puerto de entrada: contrato para consultar un pedido sin acoplar la web al servicio. */
public interface ConsultarPedidoUseCase {

    Pedido consultar(PedidoId id);
}
```

`src/main/java/co/reparto/pedidos/application/service/PedidoService.java`

```java
package co.reparto.pedidos.application.service;

import co.reparto.pedidos.application.port.in.ConsultarPedidoUseCase;
import co.reparto.pedidos.application.port.in.CrearPedidoCommand;
import co.reparto.pedidos.application.port.in.CrearPedidoUseCase;
import co.reparto.pedidos.application.port.in.PedidoCreado;
import co.reparto.pedidos.application.port.out.Notificador;
import co.reparto.pedidos.application.port.out.PedidoRepository;
import co.reparto.pedidos.domain.Direccion;
import co.reparto.pedidos.domain.Pedido;
import co.reparto.pedidos.domain.PedidoId;
import co.reparto.pedidos.domain.PedidoNoEncontradoException;

/** Servicio de aplicación: coordina el dominio y los puertos de salida. */
public class PedidoService implements CrearPedidoUseCase, ConsultarPedidoUseCase {

    private final PedidoRepository repositorio;
    private final Notificador notificador;

    public PedidoService(PedidoRepository repositorio, Notificador notificador) {
        this.repositorio = repositorio;
        this.notificador = notificador;
    }

    @Override
    public PedidoCreado crear(CrearPedidoCommand comando) {
        Direccion destino = new Direccion(comando.calle(), comando.ciudad());
        Pedido pedido = Pedido.crear(comando.cliente(), destino, comando.pesoKg());
        repositorio.guardar(pedido);
        return new PedidoCreado(pedido.id(), pedido.tarifa());
    }

    @Override
    public Pedido consultar(PedidoId id) {
        // Traduce un Optional vacío en excepción de dominio para no devolver null ni códigos HTTP
        return repositorio.buscar(id).orElseThrow(() -> new PedidoNoEncontradoException(id));
    }
}
```

`src/main/java/co/reparto/pedidos/adapter/in/web/PedidoResponse.java`

```java
package co.reparto.pedidos.adapter.in.web;

import co.reparto.pedidos.domain.Pedido;

/** El JSON que sale: solo lo que el cliente necesita ver. */
public record PedidoResponse(String id, String cliente, String destino, int pesoKg,
                             long tarifa, String estado, String conductor) {

    static PedidoResponse desde(Pedido pedido) {
        return new PedidoResponse(
                pedido.id().toString(),
                pedido.cliente(),
                pedido.destino().toString(),
                pedido.pesoKg(),
                pedido.tarifa().pesos(),
                pedido.estado().name(),
                pedido.conductor());
    }
}
```

`src/main/java/co/reparto/pedidos/adapter/in/web/PedidoController.java` <!-- v4 -->

<details>
<summary>Red de seguridad: ver código completo (48 líneas)</summary>

```java
package co.reparto.pedidos.adapter.in.web;

import co.reparto.pedidos.application.port.in.ConsultarPedidoUseCase;
import co.reparto.pedidos.application.port.in.CrearPedidoCommand;
import co.reparto.pedidos.application.port.in.CrearPedidoUseCase;
import co.reparto.pedidos.application.port.in.PedidoCreado;
import co.reparto.pedidos.domain.PedidoId;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Adaptador de entrada: traduce HTTP a casos de uso. */
@RestController
@RequestMapping("/pedidos")
public class PedidoController {

    private final CrearPedidoUseCase crearPedido;
    private final ConsultarPedidoUseCase consultarPedido;

    public PedidoController(CrearPedidoUseCase crearPedido,
                            ConsultarPedidoUseCase consultarPedido) {
        this.crearPedido = crearPedido;
        this.consultarPedido = consultarPedido;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    PedidoCreadoResponse crear(@RequestBody CrearPedidoRequest request) {
        // Mapea el DTO HTTP al comando del puerto de entrada para aislar el núcleo de la web
        var comando = new CrearPedidoCommand(
                request.cliente(), request.calle(), request.ciudad(), request.pesoKg());
        PedidoCreado creado = crearPedido.crear(comando);
        // Convierte la respuesta del caso de uso al DTO JSON externo
        return PedidoCreadoResponse.desde(creado);
    }

    // @GetMapping expone GET /pedidos/{id}; @PathVariable extrae el id de la URL
    @GetMapping("/{id}")
    PedidoResponse consultar(@PathVariable String id) {
        // Convierte el texto de la URL al tipo de identidad PedidoId antes de entrar al núcleo
        return PedidoResponse.desde(consultarPedido.consultar(PedidoId.de(id)));
    }
}
```

</details>

```salida
$ curl -s -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","calle":"Calle 80 # 15-20","ciudad":"Bogotá","pesoKg":2}'
{"id":"46362ee0-2ac3-4ed8-a562-0b8c19204b79","tarifa":9000}
$ curl -s localhost:8080/pedidos/46362ee0-2ac3-4ed8-a562-0b8c19204b79
{"id":"46362ee0-2ac3-4ed8-a562-0b8c19204b79","cliente":"Ana Gómez","destino":"Calle 80 # 15-20, Bogotá","pesoKg":2,"tarifa":9000,"estado":"CREADO","conductor":null}
```

**Nombres que aparecen aquí por primera vez:**

- `@GetMapping`: ese método atiende las peticiones GET (leer).

El primer `curl` crea el pedido; el segundo usa su id (el tuyo será otro). `PedidoResponse` decide qué se muestra: el destino como texto, el estado como `CREADO` y el conductor en `null` porque todavía no tiene uno.

#### Comprueba que funciona

1. Guarda `CrearPedidoRequest.java`, `PedidoCreadoResponse.java` y el controlador del ejemplo 1, reinicia y envía el `curl` del ejemplo. Debes ver: `HTTP/1.1 201` y `{"id":"<un id>","tarifa":9000}`, ya sin `valor` ni `pesos`.
2. Guarda los cuatro archivos del ejemplo 2, reinicia y crea un pedido con el primer `curl`. Debes ver: `{"id":"<un id>","tarifa":9000}`. Copia ese id.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «DTOs de request y response y su mapeo», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el GET responde `404` o `500`, usaste un id de antes de reiniciar → el repositorio está en memoria y se vacía en cada arranque; crea el pedido otra vez y usa ese id. Si `PedidoService` no compila, le falta `implements ConsultarPedidoUseCase` o su método `consultar`.

### Tema 5: Errores del dominio a HTTP con ProblemDetail · Aplicación · 20 min

#### Explicación

**Qué es:** cuando un trámite no se puede hacer, la ventanilla te devuelve una nota con el motivo, no un «error del sistema». **`ProblemDetail`** es esa nota en HTTP: un JSON estándar con `status`, `title` y `detail`. Una clase con **`@RestControllerAdvice`** atrapa las excepciones de todos los controladores y las convierte en esa respuesta.

**Para qué sirve:** sin ella, un pedido de 80 kg (`ReglaDeNegocioException`) o un id que no existe (`PedidoNoEncontradoException`) responden `500 Internal Server Error`, y el cliente no sabe qué corregir. Con ella, responden `422` y `404` con el mensaje de la regla.

**Cómo se hace:** creas `ErroresWeb` en `adapter.in.web` con `@RestControllerAdvice` y un método `@ExceptionHandler` por cada excepción del dominio, que devuelve `ProblemDetail.forStatusAndDetail(...)`.

#### Ejemplos

```animacion
cc13-problem-detail
```

**Ejemplo 1 · Sin manejo de errores: 500**

Con el código del tema 4, pide un pedido de 80 kg y un pedido que no existe.

```salida
$ curl -si -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","calle":"Calle 80 # 15-20","ciudad":"Bogotá","pesoKg":80}'
HTTP/1.1 500 
Content-Type: application/json
Transfer-Encoding: chunked
Date: Tue, 08 Dec 2026 23:08:12 GMT
Connection: close

{"timestamp":"2026-12-08T23:08:12.328Z","status":500,"error":"Internal Server Error","path":"/pedidos"}
$ curl -si localhost:8080/pedidos/00000000-0000-0000-0000-000000000001
HTTP/1.1 500 
Content-Type: application/json
Transfer-Encoding: chunked
Date: Tue, 08 Dec 2026 23:08:12 GMT
Connection: close

{"timestamp":"2026-12-08T23:08:12.807Z","status":500,"error":"Internal Server Error","path":"/pedidos/00000000-0000-0000-0000-000000000001"}
```

Las dos respuestas dicen `500` y ninguna dice por qué. El motivo solo aparece en la terminal de `bootRun`:

```salida
$ ./gradlew bootRun
co.reparto.pedidos.domain.ReglaDeNegocioException: El peso debe estar entre 1 y 50 kg: 80
co.reparto.pedidos.domain.PedidoNoEncontradoException: No existe el pedido 00000000-0000-0000-0000-000000000001
```

**Ejemplo 2 · La regla rota responde 422**

Un archivo nuevo, `ErroresWeb.java`, con el primer `@ExceptionHandler`.

`src/main/java/co/reparto/pedidos/adapter/in/web/ErroresWeb.java`

```java
package co.reparto.pedidos.adapter.in.web;

import co.reparto.pedidos.domain.ReglaDeNegocioException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** Traduce las excepciones del dominio a respuestas HTTP. */
// @RestControllerAdvice intercepta excepciones de cualquier @RestController en un único lugar
@RestControllerAdvice
class ErroresWeb {

    // Mapea una regla de negocio violada a 422 ProblemDetail sin acoplar el dominio a HTTP
    @ExceptionHandler(ReglaDeNegocioException.class)
    ProblemDetail reglaRota(ReglaDeNegocioException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.UNPROCESSABLE_CONTENT, e.getMessage());
    }
}
```

```salida
$ curl -si -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","calle":"Calle 80 # 15-20","ciudad":"Bogotá","pesoKg":80}'
HTTP/1.1 422 
Content-Type: application/problem+json
Transfer-Encoding: chunked
Date: Tue, 08 Dec 2026 23:09:24 GMT

{"detail":"El peso debe estar entre 1 y 50 kg: 80","status":422,"title":"Unprocessable Content"}
$ curl -si localhost:8080/pedidos/00000000-0000-0000-0000-000000000001
HTTP/1.1 500 
Content-Type: application/json
Transfer-Encoding: chunked
Date: Tue, 08 Dec 2026 23:09:24 GMT
Connection: close

{"timestamp":"2026-12-08T23:09:24.827Z","status":500,"error":"Internal Server Error","path":"/pedidos/00000000-0000-0000-0000-000000000001"}
```

El pedido de 80 kg ahora responde `422 Unprocessable Content` y `detail` trae el mensaje exacto de `Pedido`: el cliente sabe qué corregir. El pedido que no existe sigue en `500`: esa excepción todavía no tiene su traducción.

**Ejemplo 3 · El pedido que no existe responde 404**

Se agrega el segundo método en `ErroresWeb.java`:

`src/main/java/co/reparto/pedidos/adapter/in/web/ErroresWeb.java` <!-- v2 -->

```java
package co.reparto.pedidos.adapter.in.web;

import co.reparto.pedidos.domain.PedidoNoEncontradoException;
import co.reparto.pedidos.domain.ReglaDeNegocioException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** Traduce las excepciones del dominio a respuestas HTTP. */
// @RestControllerAdvice centraliza el mapeo de errores del dominio a códigos HTTP
@RestControllerAdvice
class ErroresWeb {

    // Convierte violaciones de invariantes en HTTP 422 Unprocessable Content
    @ExceptionHandler(ReglaDeNegocioException.class)
    ProblemDetail reglaRota(ReglaDeNegocioException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.UNPROCESSABLE_CONTENT, e.getMessage());
    }

    // Convierte la ausencia de un pedido en HTTP 404 Not Found con detalle legible
    @ExceptionHandler(PedidoNoEncontradoException.class)
    ProblemDetail noExiste(PedidoNoEncontradoException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, e.getMessage());
    }
}
```

```salida
$ curl -si localhost:8080/pedidos/00000000-0000-0000-0000-000000000001
HTTP/1.1 404 
Content-Type: application/problem+json
Transfer-Encoding: chunked
Date: Tue, 08 Dec 2026 23:10:14 GMT

{"detail":"No existe el pedido 00000000-0000-0000-0000-000000000001","status":404,"title":"Not Found"}
```

Cada excepción del dominio tiene su código HTTP en un solo lugar del adaptador web. `Pedido` y `PedidoService` siguen sin saber que existe HTTP.

#### Comprueba que funciona

1. Con el código del tema 4, envía el pedido de 80 kg y luego el GET al id `00000000-0000-0000-0000-000000000001`. Debes ver: `HTTP/1.1 500` en los dos, y en la terminal de `bootRun` las líneas `ReglaDeNegocioException: El peso debe estar entre 1 y 50 kg: 80` y `PedidoNoEncontradoException: No existe el pedido ...`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Errores del dominio a HTTP con ProblemDetail», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si después de agregar `ErroresWeb` sigue el `500`, a la clase le falta `@RestControllerAdvice` o quedó fuera del paquete `co.reparto.pedidos` → revisa la anotación y la ruta. Si el `Content-Type` no dice `application/problem+json`, el método no devuelve un `ProblemDetail`.

### Tema 6: El error más común: el JSON no coincide con el request · Aplicación · 10 min

#### Explicación

**Qué es:** si en el formulario del banco escribes tu cédula en la casilla del teléfono, el cajero no la encuentra donde la busca. Jackson, la librería que convierte JSON en objetos, busca cada dato por su **nombre exacto**: el nombre del componente del record `CrearPedidoRequest`.

**Para qué sirve:** reconocer este error te ahorra horas. Si el JSON dice `"peso"` y el record dice `pesoKg`, el dato no llega; como `pesoKg` es un `int`, que no puede quedar vacío, Spring responde `400 Bad Request`.

**Cómo se hace:** compara letra por letra los nombres del JSON con los del record, mira el `WARN` en la terminal de `bootRun` y corrige el lado que esté mal (normalmente, quien envía el JSON).

#### Ejemplos

```animacion
cc13-json-campos
```

**Ejemplo 1 · "peso" en vez de "pesoKg"**

El código es el del tema 5. Solo cambia el JSON que envías:

```salida
$ curl -si -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","calle":"Calle 80 # 15-20","ciudad":"Bogotá","peso":2}'
HTTP/1.1 400 
Content-Type: application/json
Transfer-Encoding: chunked
Date: Tue, 08 Dec 2026 23:10:57 GMT
Connection: close

{"timestamp":"2026-12-08T23:10:57.654Z","status":400,"error":"Bad Request","path":"/pedidos"}
```

La respuesta es `400` y no dice mucho. La pista está en la terminal de `bootRun`:

```salida
$ ./gradlew bootRun
2026-12-08T18:10:57.558-05:00  WARN 26502 --- [reparto] [nio-8080-exec-1] .w.s.m.s.DefaultHandlerExceptionResolver : Resolved [org.springframework.http.converter.HttpMessageNotReadableException: JSON parse error: Cannot map `null` into type `int` (set `DeserializationFeature.FAIL_ON_NULL_FOR_PRIMITIVES` to 'false' to allow)]
```

`Cannot map null into type int`: Jackson no encontró `pesoKg` en el JSON y no puede dejar un `int` en `null`.

**Ejemplo 2 · El nombre correcto**

```salida
$ curl -si -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","calle":"Calle 80 # 15-20","ciudad":"Bogotá","pesoKg":2}'
HTTP/1.1 201 
Content-Type: application/json
Content-Length: 59
Date: Tue, 08 Dec 2026 23:10:58 GMT

{"id":"32f7d573-8c99-44a8-af5e-344ab880a708","tarifa":9000}
```

Con `"pesoKg"`, el mismo pedido responde `201`. El record `CrearPedidoRequest` es el contrato de tu API: quien la use debe enviar exactamente esos nombres.

#### Comprueba que funciona

1. Con el código del tema 5, envía el pedido con `"peso":2` en vez de `"pesoKg":2`. Debes ver: `HTTP/1.1 400` y, en la terminal de `bootRun`, `JSON parse error: Cannot map `null` into type `int``.
2. Envía el mismo pedido con `"pesoKg":2`. Debes ver: `HTTP/1.1 201` y `{"id":"<un id>","tarifa":9000}`. El nombre del campo es el contrato.

**Rompe y comprueba · 2 min:** envía `"peso":2` en lugar de `"pesoKg":2` al endpoint de `PedidoController` con `curl`. La API responderá `400 Bad Request` rechazando el contrato inválido; repite con `"pesoKg":2` para verlo aprobar.

**Si no ves eso:** si en el paso 1 responde `201`, escribiste `pesoKg` sin querer → el ejemplo usa `peso` a propósito. Si no encuentras el mensaje de Jackson, búscalo en la terminal donde corre `bootRun`, no en la del `curl`: aparece en una línea `WARN`.


## Autoevaluación del capítulo

```practica
id: cc13-controller
pregunta: ¿Qué anotación marca una clase como adaptador web que responde peticiones HTTP con JSON?
texto: @RestController
texto: RestController
pista: Combina @Controller con respuestas en el cuerpo.
paso: @Controller devuelve vistas; @RestController devuelve el cuerpo (JSON).
paso: Es el adaptador web de entrada en Spring.
```

```practica
id: cc13-problemdetail
pregunta: Para traducir un error del dominio a una respuesta HTTP estándar, Spring usa...
opciones:
- Un println
- [x] ProblemDetail (formato estándar de error RFC 7807)
- Un comentario
- El código 200
pista: Formato estándar para cuerpos de error.
paso: Un error del dominio debe convertirse en una respuesta HTTP clara.
paso: ProblemDetail da un cuerpo de error estandarizado con status y detalle.
```
