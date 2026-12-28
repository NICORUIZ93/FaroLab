# Módulo 2: Spring Web MVC

**Objetivo:** construir la API de pedidos de `reparto-api` con Spring Web MVC: rutas con `@RequestMapping`, datos en la URL con `@PathVariable` y `@RequestParam`, pedidos nuevos con `@RequestBody` y records, códigos de estado con `ResponseEntity`, validación con `@Valid` y errores claros con `ProblemDetail`.

**Punto de partida:** si vienes del capítulo 1, sigue con tu proyecto. Si empiezas aquí, descarga [`reparto-api-cap1.zip`](/starters/reparto-api-cap1.zip) (el proyecto tal como queda al final del capítulo 1, compilado y comprobado), descomprímelo con `unzip reparto-api-cap1.zip -d ~` y entra con `cd ~/reparto-api`. Necesitas JDK 25 (capítulo 0, tema 1).

**Para practicar:** sigue en `~/reparto-api` (capítulo 1). Arranca siempre con el perfil `dev` para tener los pedidos de ejemplo: `./gradlew bootRun --args='--spring.profiles.active=dev'`. Los `curl` van en otra terminal. En Windows lo más simple es usar Git Bash: los `curl` funcionan tal cual. En PowerShell 7 escribe `curl.exe` y deja lo demás igual. PowerShell 5.1 (el que trae Windows) borra las comillas del JSON: guarda el cuerpo en `pedido.json` y envíalo con `-d '@pedido.json'`. Tu versión sale con `$PSVersionTable.PSVersion`.

**Vienes de:** [Módulo 1: Inversión de control (IoC) y beans](/curso/spring-boot/1).

**Sigues con:** [Módulo 3: Persistencia SQL con JdbcClient](/curso/spring-boot/3).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 5 min

#### Explicación

En el capítulo 1, `PedidoService` guardaba textos sueltos. Ahora guarda pedidos de verdad (con cliente, dirección, valor y estado) y `PedidoController` se vuelve una API completa: listar, filtrar, buscar por número y crear, con códigos de estado correctos y errores en un formato estándar. Lo nuevo está resaltado.

```mermaid
flowchart LR
    curl["curl"] -->|"GET /pedidos?estado=<br/>GET /pedidos/{id}<br/>POST /pedidos"| ctrl["PedidoController"]
    ctrl -->|"@Valid"| req["CrearPedidoRequest<br/>record"]
    ctrl --> serv["PedidoService"]
    serv --> ped["Pedido + EstadoPedido<br/>records"]
    ctrl -.->|"excepciones"| adv["ManejadorDeErrores<br/>ProblemDetail"]
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class ctrl,req,ped,adv nuevo
```

#### Ejemplos

```animacion
sb02-donde-estamos
```

**Ejemplo 1 · A dónde vas a llegar**

Así responde `reparto-api` al final del capítulo: un pedido nuevo se crea con `201`, y un pedido inválido recibe un `400` que dice qué campo falló.

```salida
$ curl -s -i -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Marta Ruiz","direccion":"Calle 26 # 68-35","valor":32000}'
HTTP/1.1 201 
Location: /pedidos/3
Content-Type: application/json
Transfer-Encoding: chunked
Date: Wed, 09 Dec 2026 04:12:48 GMT

{"id":3,"cliente":"Marta Ruiz","direccion":"Calle 26 # 68-35","valor":32000,"estado":"CREADO","creadoEn":"2026-12-08T23:12:48"}

$ curl -s -i -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"","direccion":"Calle 13 # 7-40","valor":0}'
HTTP/1.1 400 
Content-Type: application/problem+json
Transfer-Encoding: chunked
Date: Wed, 09 Dec 2026 04:12:35 GMT
Connection: close

{"detail":"Los datos del pedido no son válidos","status":400,"title":"Bad Request","errores":{"cliente":"el cliente es obligatorio","valor":"el valor debe ser mayor que cero"}}
```

#### Comprueba que funciona

1. Arranca el proyecto del capítulo 1 con `./gradlew bootRun --args='--spring.profiles.active=dev'`. Debes ver: `The following 1 profile is active: "dev"` y `SMS desde 00000 para Ana Gómez: recibimos tu pedido 1`.
2. En otra terminal, ejecuta `curl -s localhost:8080/pedidos`. Debes ver: dos pedidos de texto con la hora, como `["Pedido 1: Ana Gómez (22:59)","Pedido 2: Luis Peña (22:59)"]`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `curl` responde `[]` → arrancaste sin el perfil `dev`; usa el comando con `--args`. No aparece la línea de SMS → `PedidoService` aún tiene `@Qualifier("notificadorSms")` mal escrito o falta; revisa el capítulo 1, tema 6.

### Tema 2: @RestController y @RequestMapping · Fundamentos · 20 min

#### Explicación

**Qué es:** en un edificio, la dirección dice la calle y después el apartamento. **`@RequestMapping("/pedidos")`** sobre la clase pone la parte común de la dirección a todos sus métodos, y `@GetMapping`, `@PostMapping` o `@DeleteMapping` en cada método dicen el resto y el **método HTTP** (GET para leer, POST para crear, DELETE para borrar).

**Para qué sirve:** todo lo de pedidos en `reparto-api` vive bajo `/pedidos`. Si mañana cambia a `/api/pedidos`, se cambia en un solo lugar. Y si alguien usa un método que no existe, Spring responde `405` sin que escribas nada.

**Cómo se hace:** creas el record `Pedido`, cambias el servicio para guardar pedidos y pones `@RequestMapping` en el controlador; luego pruebas un método que no está.

#### Ejemplos

```animacion
sb02-request-mapping
```

**Ejemplo 1 · Una lista de pedidos de verdad**

Un **record** es una clase de Java que solo guarda datos: declaras los campos entre paréntesis y Java crea el constructor y los métodos para leerlos (`pedido.cliente()`). Crea `EstadoPedido`, `Pedido` y `CrearPedidoRequest` (los datos para crear uno), y reemplaza el servicio, los pedidos de ejemplo y el controlador.

`src/main/java/co/reparto/api/pedido/EstadoPedido.java`

```java
package co.reparto.api.pedido;

// Enum acotado para impedir estados arbitrarios escritos como texto libre
public enum EstadoPedido {
    // Jackson lo serializa por nombre para mantener legible el JSON
    CREADO,
    ASIGNADO,
    ENTREGADO
}
```

`src/main/java/co/reparto/api/pedido/Pedido.java`

```java
package co.reparto.api.pedido;

import java.time.LocalDateTime;

// Record inmutable que representa el pedido con constructor y accesores generados
public record Pedido(
        Long id,
        String cliente,
        String direccion,
        int valor,
        EstadoPedido estado,
        // Fecha local sin zona porque el Clock ya fija America/Bogota
        LocalDateTime creadoEn) {
}
```

`src/main/java/co/reparto/api/pedido/CrearPedidoRequest.java`

```java
package co.reparto.api.pedido;

public record CrearPedidoRequest(String cliente, String direccion, int valor) {
}
```

`src/main/java/co/reparto/api/pedido/PedidoService.java`

```java
package co.reparto.api.pedido;

import co.reparto.api.notificacion.Notificador;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentSkipListMap;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

@Service
public class PedidoService {

    // Mapa ordenado por id y seguro para lecturas/escrituras HTTP concurrentes
    private final Map<Long, Pedido> pedidos = new ConcurrentSkipListMap<>();
    // Genera ids únicos sin colisiones aunque lleguen peticiones simultáneas
    private final AtomicLong secuencia = new AtomicLong();
    private final Notificador notificador;
    private final Clock reloj;

    public PedidoService(@Qualifier("notificadorSms") Notificador notificador, Clock reloj) {
        this.notificador = notificador;
        this.reloj = reloj;
    }

    public Pedido crear(CrearPedidoRequest datos) {
        long id = secuencia.incrementAndGet();
        // Trunca a segundos para mantener un formato ISO limpio y consistente
        LocalDateTime ahora = LocalDateTime.now(reloj).truncatedTo(ChronoUnit.SECONDS);
        Pedido pedido = new Pedido(id, datos.cliente(), datos.direccion(), datos.valor(), EstadoPedido.CREADO, ahora);
        pedidos.put(id, pedido);
        notificador.avisar(pedido.cliente(), "recibimos tu pedido " + id);
        return pedido;
    }

    public List<Pedido> listar() {
        // Copia inmutable para aislar la colección interna del controlador
        return List.copyOf(pedidos.values());
    }
}
```

`src/main/java/co/reparto/api/pedido/PedidosDeEjemplo.java`

```java
package co.reparto.api.pedido;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

@Component
@Profile("dev")
public class PedidosDeEjemplo implements CommandLineRunner {

    private final PedidoService servicio;

    public PedidosDeEjemplo(PedidoService servicio) {
        this.servicio = servicio;
    }

    @Override
    public void run(String... args) {
        servicio.crear(new CrearPedidoRequest("Ana Gómez", "Calle 80 # 15-20", 18000));
        servicio.crear(new CrearPedidoRequest("Luis Peña", "Carrera 7 # 72-10", 25000));
    }
}
```

`src/main/java/co/reparto/api/pedido/PedidoController.java`

```java
package co.reparto.api.pedido;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
// Fija el prefijo común /pedidos para todos los endpoints de este controlador
@RequestMapping("/pedidos")
public class PedidoController {

    private final PedidoService servicio;

    // Delega la lógica al servicio para mantener el controlador libre de estado
    public PedidoController(PedidoService servicio) {
        this.servicio = servicio;
    }

    // Hereda la ruta base /pedidos sin duplicarla en la anotación del método
    @GetMapping
    public List<Pedido> listar() {
        return servicio.listar();
    }
}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T23:08:30.098-05:00  INFO 22227 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : The following 1 profile is active: "dev"
2026-12-08T23:08:31.256-05:00  INFO 22227 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T23:08:31.262-05:00  INFO 22227 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 1.584 seconds (process running for 1.985)
2026-12-08T23:08:31.280-05:00  INFO 22227 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 1
2026-12-08T23:08:31.280-05:00  INFO 22227 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Luis Peña: recibimos tu pedido 2

$ curl -s localhost:8080/pedidos
[{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-08T23:08:31"},{"id":2,"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000,"estado":"CREADO","creadoEn":"2026-12-08T23:08:31"}]
```

Jackson convirtió cada record en un objeto JSON con sus campos, el enum en texto (`"CREADO"`) y la fecha en formato ISO. `ConcurrentSkipListMap` guarda los pedidos ordenados por número; `AtomicLong` entrega el siguiente número sin repetir aunque lleguen dos peticiones a la vez.

**Ejemplo 2 · Un método HTTP que no existe**

No cambia ningún archivo. `-X DELETE` le pide a `curl` usar el método DELETE.

```salida
$ curl -s -i -X DELETE localhost:8080/pedidos
HTTP/1.1 405 
Allow: GET
Content-Type: application/json
Transfer-Encoding: chunked
Date: Wed, 09 Dec 2026 04:08:33 GMT

{"timestamp":"2026-12-09T04:08:33.078Z","status":405,"error":"Method Not Allowed","path":"/pedidos"}
```

`405 Method Not Allowed`: la dirección existe, pero el controlador no tiene un método para DELETE. La cabecera `Allow: GET` dice cuáles sí acepta.

#### Comprueba que funciona

1. Guarda `EstadoPedido`, `Pedido`, `CrearPedidoRequest`, el nuevo `PedidoService`, `PedidosDeEjemplo` y `PedidoController`, y arranca con el perfil `dev`. Ejecuta `curl -s localhost:8080/pedidos`. Debes ver: objetos JSON que empiezan con `{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO"`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «@RestController y @RequestMapping», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** sigue saliendo `"Pedido 1: Ana Gómez (…)"` como texto → no reiniciaste o el servicio todavía guarda `String`; reemplázalo completo. Responde `404` en `/pedidos` → el `@RequestMapping("/pedidos")` de la clase quedó con otra ruta, o el `@GetMapping` repite `/pedidos` y suma `/pedidos/pedidos`.

### Tema 3: @PathVariable y @RequestParam · Fundamentos · 20 min

#### Explicación

**Qué es:** pedir «el pedido 3» o «los pedidos entregados». **`@PathVariable`** toma un valor que va dentro de la ruta (`/pedidos/3`, la ruta se declara como `/pedidos/{id}`). **`@RequestParam`** toma un valor de la **query string**, lo que va después del `?` (`/pedidos?estado=ENTREGADO`).

**Para qué sirve:** la app de Reparto necesita ver un pedido por su número y filtrar la lista por estado. Spring convierte el texto de la URL al tipo del parámetro (`long`, `EstadoPedido`) y, si no puede, responde `400` por ti.

**Cómo se hace:** agregas `buscar` al servicio y `@GetMapping("/{id}")` al controlador; después agregas el filtro opcional `estado` a la lista.

#### Ejemplos

```animacion
sb02-path-param
```

**Ejemplo 1 · Un pedido por su número**

En `PedidoService` se agrega `buscar`, que devuelve un **`Optional`** (una caja que puede venir vacía). En el controlador, `orElseThrow()` saca el pedido o lanza una excepción si la caja está vacía.

`src/main/java/co/reparto/api/pedido/PedidoService.java`

<details>
<summary>Red de seguridad: ver código completo (47 líneas)</summary>

```java
package co.reparto.api.pedido;

import co.reparto.api.notificacion.Notificador;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentSkipListMap;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

@Service
public class PedidoService {

    // Conserva el orden por id y soporta concurrencia entre peticiones HTTP
    private final Map<Long, Pedido> pedidos = new ConcurrentSkipListMap<>();
    // Asigna ids en el servidor para no depender de valores enviados por el cliente
    private final AtomicLong secuencia = new AtomicLong();
    private final Notificador notificador;
    private final Clock reloj;

    public PedidoService(@Qualifier("notificadorSms") Notificador notificador, Clock reloj) {
        this.notificador = notificador;
        this.reloj = reloj;
    }

    public Pedido crear(CrearPedidoRequest datos) {
        long id = secuencia.incrementAndGet();
        LocalDateTime ahora = LocalDateTime.now(reloj).truncatedTo(ChronoUnit.SECONDS);
        Pedido pedido = new Pedido(id, datos.cliente(), datos.direccion(), datos.valor(), EstadoPedido.CREADO, ahora);
        pedidos.put(id, pedido);
        notificador.avisar(pedido.cliente(), "recibimos tu pedido " + id);
        return pedido;
    }

    public List<Pedido> listar() {
        return List.copyOf(pedidos.values());
    }

    public Optional<Pedido> buscar(long id) {
        // Optional evita devolver null y obliga a manejar el caso inexistente
        return Optional.ofNullable(pedidos.get(id));
    }
}
```

</details>

`src/main/java/co/reparto/api/pedido/PedidoController.java`

```java
package co.reparto.api.pedido;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
// Centraliza la ruta base para no repetir /pedidos en cada método
@RequestMapping("/pedidos")
public class PedidoController {

    private final PedidoService servicio;

    public PedidoController(PedidoService servicio) {
        this.servicio = servicio;
    }

    @GetMapping
    public List<Pedido> listar() {
        return servicio.listar();
    }

    // @PathVariable vincula el segmento de ruta {id} y Spring responde 400 si no es numérico
    @GetMapping("/{id}")
    public Pedido buscar(@PathVariable long id) {
        // Sin captura explícita, orElseThrow() produce 500 cuando falta el pedido
        return servicio.buscar(id).orElseThrow();
    }
}
```

```salida
$ curl -s localhost:8080/pedidos/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-08T23:08:53"}

$ curl -s -i localhost:8080/pedidos/9
HTTP/1.1 500 
Content-Type: application/json
Transfer-Encoding: chunked
Date: Wed, 09 Dec 2026 04:08:54 GMT
Connection: close

{"timestamp":"2026-12-09T04:08:54.790Z","status":500,"error":"Internal Server Error","path":"/pedidos/9"}
```

El pedido 1 llega bien. El 9 no existe: `orElseThrow()` lanzó `NoSuchElementException` y, como nadie la atrapó, el cliente recibe un `500` (error del servidor) que no explica nada. En el tema 5 se vuelve un `404`.

**Ejemplo 2 · Filtrar por estado con @RequestParam**

`required = false` hace que el parámetro sea opcional: si no viene, `estado` es `null` y se lista todo. El servicio agrega `listarPorEstado`.

`src/main/java/co/reparto/api/pedido/PedidoService.java`

<details>
<summary>Red de seguridad: ver código completo (53 líneas)</summary>

```java
package co.reparto.api.pedido;

import co.reparto.api.notificacion.Notificador;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentSkipListMap;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

@Service
public class PedidoService {

    // Mapa ordenado y seguro para acceso concurrente desde múltiples hilos
    private final Map<Long, Pedido> pedidos = new ConcurrentSkipListMap<>();
    private final AtomicLong secuencia = new AtomicLong();
    private final Notificador notificador;
    private final Clock reloj;

    public PedidoService(@Qualifier("notificadorSms") Notificador notificador, Clock reloj) {
        this.notificador = notificador;
        this.reloj = reloj;
    }

    public Pedido crear(CrearPedidoRequest datos) {
        long id = secuencia.incrementAndGet();
        LocalDateTime ahora = LocalDateTime.now(reloj).truncatedTo(ChronoUnit.SECONDS);
        Pedido pedido = new Pedido(id, datos.cliente(), datos.direccion(), datos.valor(), EstadoPedido.CREADO, ahora);
        pedidos.put(id, pedido);
        notificador.avisar(pedido.cliente(), "recibimos tu pedido " + id);
        return pedido;
    }

    public List<Pedido> listar() {
        return List.copyOf(pedidos.values());
    }

    public List<Pedido> listarPorEstado(EstadoPedido estado) {
        // toList() entrega una lista inmutable sin exponer la colección respaldada
        return pedidos.values().stream()
                .filter(pedido -> pedido.estado() == estado)
                .toList();
    }

    public Optional<Pedido> buscar(long id) {
        // Encapsula la posible ausencia para que el llamador decida el manejo
        return Optional.ofNullable(pedidos.get(id));
    }
}
```

</details>

`src/main/java/co/reparto/api/pedido/PedidoController.java`

```java
package co.reparto.api.pedido;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
// Agrupa todos los endpoints de pedidos bajo una única ruta base
@RequestMapping("/pedidos")
public class PedidoController {

    private final PedidoService servicio;

    public PedidoController(PedidoService servicio) {
        this.servicio = servicio;
    }

    // required = false permite reutilizar el mismo endpoint con o sin filtro de consulta
    @GetMapping
    public List<Pedido> listar(@RequestParam(required = false) EstadoPedido estado) {
        if (estado == null) {
            return servicio.listar();
        }
        return servicio.listarPorEstado(estado);
    }

    // Spring convierte {id} a long y falla con 400 antes de entrar si el formato es inválido
    @GetMapping("/{id}")
    public Pedido buscar(@PathVariable long id) {
        return servicio.buscar(id).orElseThrow();
    }
}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T23:09:06.032-05:00  INFO 24536 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : The following 1 profile is active: "dev"
2026-12-08T23:09:07.216-05:00  INFO 24536 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T23:09:07.220-05:00  INFO 24536 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 1.743 seconds (process running for 2.288)
2026-12-08T23:09:07.236-05:00  INFO 24536 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 1
2026-12-08T23:09:07.236-05:00  INFO 24536 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Luis Peña: recibimos tu pedido 2
2026-12-08T23:09:09.534-05:00  WARN 24536 --- [reparto-api] [nio-8080-exec-3] .w.s.m.s.DefaultHandlerExceptionResolver : Resolved [org.springframework.web.method.annotation.MethodArgumentTypeMismatchException: Method parameter 'estado': Failed to convert value of type 'java.lang.String' to required type 'co.reparto.api.pedido.EstadoPedido'; Failed to convert from type [java.lang.String] to type [@org.springframework.web.bind.annotation.RequestParam co.reparto.api.pedido.EstadoPedido] for value [PERDIDO]]

$ curl -s 'localhost:8080/pedidos?estado=CREADO'
[{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-08T23:09:07"},{"id":2,"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000,"estado":"CREADO","creadoEn":"2026-12-08T23:09:07"}]

$ curl -s 'localhost:8080/pedidos?estado=ENTREGADO'
[]

$ curl -s -i 'localhost:8080/pedidos?estado=PERDIDO'
HTTP/1.1 400 
Content-Type: application/json
Transfer-Encoding: chunked
Date: Wed, 09 Dec 2026 04:09:09 GMT
Connection: close

{"timestamp":"2026-12-09T04:09:09.544Z","status":400,"error":"Bad Request","path":"/pedidos"}
```

`CREADO` devuelve los dos pedidos y `ENTREGADO`, una lista vacía. `PERDIDO` no es un valor de `EstadoPedido`: Spring no pudo convertirlo y respondió `400` antes de llamar al método. La URL va entre comillas simples para que la terminal no interprete el `?`.

#### Comprueba que funciona

1. Agrega `buscar` al servicio y al controlador, reinicia con `dev` y ejecuta `curl -s localhost:8080/pedidos/1`. Debes ver: `{"id":1,"cliente":"Ana Gómez",…}`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «@PathVariable y @RequestParam», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** con `?estado=` la terminal se queda esperando o ignora el filtro → olvidaste las comillas simples alrededor de la URL. `?estado=ENTREGADO` devuelve los dos pedidos → el controlador no pasa `estado` al servicio; llama a `listarPorEstado`.

### Tema 4: @RequestBody con records · Fundamentos · 20 min

#### Explicación

**Qué es:** el formulario que llenas en la ventanilla. **`@RequestBody`** le dice a Spring que convierta el **cuerpo** de la petición (el JSON que manda el cliente) en un objeto de Java. Con un **record** como `CrearPedidoRequest`, cada campo del JSON llena el campo del mismo nombre.

**Para qué sirve:** para crear un pedido, la app manda cliente, dirección y valor. El record dice exactamente qué datos se aceptan: el cliente no puede mandar el `id` ni el `estado`, que los pone el servidor.

**Cómo se hace:** agregas un método con `@PostMapping` que recibe `@RequestBody CrearPedidoRequest`, y lo pruebas con `curl -X POST`, la cabecera `Content-Type: application/json` y el JSON en `-d`.

#### Ejemplos

```animacion
sb02-request-body
```

**Ejemplo 1 · Crear un pedido con POST**

Solo cambia el controlador: se agrega `crear`.

`src/main/java/co/reparto/api/pedido/PedidoController.java`

```java
package co.reparto.api.pedido;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
// Agrupa lectura y creación sobre el mismo recurso /pedidos
@RequestMapping("/pedidos")
public class PedidoController {

    private final PedidoService servicio;

    public PedidoController(PedidoService servicio) {
        this.servicio = servicio;
    }

    // Parámetro opcional para consultar toda la lista o filtrar por estado
    @GetMapping
    public List<Pedido> listar(@RequestParam(required = false) EstadoPedido estado) {
        if (estado == null) {
            return servicio.listar();
        }
        return servicio.listarPorEstado(estado);
    }

    @GetMapping("/{id}")
    public Pedido buscar(@PathVariable long id) {
        return servicio.buscar(id).orElseThrow();
    }

    // Recibe CrearPedidoRequest y no Pedido para impedir que el cliente fije id o estado
    @PostMapping
    public Pedido crear(@RequestBody CrearPedidoRequest datos) {
        return servicio.crear(datos);
    }
}
```

```salida
$ curl -s -i -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Marta Ruiz","direccion":"Calle 26 # 68-35","valor":32000}'
HTTP/1.1 200 
Content-Type: application/json
Content-Length: 127
Date: Wed, 09 Dec 2026 04:09:37 GMT

{"id":3,"cliente":"Marta Ruiz","direccion":"Calle 26 # 68-35","valor":32000,"estado":"CREADO","creadoEn":"2026-12-08T23:09:37"}
```

El JSON se volvió un `CrearPedidoRequest`, el servicio le puso número 3, estado y fecha, y la respuesta trae el pedido completo. El código es `200`, aunque lo correcto para «creé algo» es `201`: lo arreglas en el tema 5.

**Ejemplo 2 · Un pedido sin cliente también entra**

No cambia ningún archivo. Se manda un cliente vacío y un valor de cero:

```salida
$ curl -s -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"","direccion":"Calle 13 # 7-40","valor":0}'
{"id":4,"cliente":"","direccion":"Calle 13 # 7-40","valor":0,"estado":"CREADO","creadoEn":"2026-12-08T23:09:37"}
```

Se creó el pedido 4 sin cliente y gratis. Java solo revisa que los tipos coincidan, no que los datos tengan sentido: eso es la validación del tema 6.

#### Comprueba que funciona

1. Agrega `crear` con `@PostMapping` al controlador, reinicia con `dev` y manda el `POST` de Marta Ruiz del Ejemplo 1. Debes ver: `HTTP/1.1 200` y `{"id":3,"cliente":"Marta Ruiz","direccion":"Calle 26 # 68-35","valor":32000,"estado":"CREADO"`.
2. Manda el pedido con `"cliente":""` y `"valor":0` del Ejemplo 2. Debes ver: que también se crea, `{"id":4,"cliente":"","direccion":"Calle 13 # 7-40","valor":0,…}`. Eso confirma que todavía no hay validación.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «@RequestBody con records», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** responde `415` → olvidaste `-H 'Content-Type: application/json'`. Responde `405` con `Allow: GET` → no reiniciaste después de agregar `@PostMapping`. Los campos llegan en `null` o `0` → los nombres del JSON no coinciden con los del record (`cliente`, `direccion`, `valor`).

### Tema 5: ResponseEntity y códigos de estado · Aplicación · 20 min

#### Explicación

**Qué es:** el sobre de la respuesta, no solo la carta. **`ResponseEntity`** te deja elegir el **código de estado** y las **cabeceras**, además del cuerpo. Los más usados: `200 OK`, `201 Created` (se creó algo), `404 Not Found` (no existe) y `400 Bad Request` (la petición está mal).

**Para qué sirve:** la app de Reparto decide qué hacer según el código: con `201` lee la cabecera `Location` para saber dónde quedó el pedido nuevo, y con `404` muestra «ese pedido no existe» en vez de un error del servidor.

**Cómo se hace:** `crear` devuelve `ResponseEntity.created(uri).body(pedido)`; después `buscar` devuelve `ResponseEntity.ok(...)` o `ResponseEntity.notFound()`.

#### Ejemplos

```animacion
sb02-response-entity
```

**Ejemplo 1 · 201 Created con la cabecera Location**

Solo cambia `crear` en el controlador.

`src/main/java/co/reparto/api/pedido/PedidoController.java`

<details>
<summary>Red de seguridad: ver código completo (45 líneas)</summary>

```java
package co.reparto.api.pedido;

import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/pedidos")
public class PedidoController {

    private final PedidoService servicio;

    public PedidoController(PedidoService servicio) {
        this.servicio = servicio;
    }

    // Mantiene un único endpoint de colección con filtro opcional
    @GetMapping
    public List<Pedido> listar(@RequestParam(required = false) EstadoPedido estado) {
        if (estado == null) {
            return servicio.listar();
        }
        return servicio.listarPorEstado(estado);
    }

    @GetMapping("/{id}")
    public Pedido buscar(@PathVariable long id) {
        return servicio.buscar(id).orElseThrow();
    }

    // ResponseEntity permite emitir 201 Created en lugar del 200 por defecto
    @PostMapping
    public ResponseEntity<Pedido> crear(@RequestBody CrearPedidoRequest datos) {
        Pedido pedido = servicio.crear(datos);
        // Informa la cabecera Location para que el cliente sepa dónde consultar el nuevo recurso
        return ResponseEntity.created(URI.create("/pedidos/" + pedido.id())).body(pedido);
    }
}
```

</details>

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T23:09:49.908-05:00  INFO 28195 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : The following 1 profile is active: "dev"
2026-12-08T23:09:50.941-05:00  INFO 28195 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T23:09:50.947-05:00  INFO 28195 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 1.495 seconds (process running for 1.733)
2026-12-08T23:09:50.950-05:00  INFO 28195 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 1
2026-12-08T23:09:50.951-05:00  INFO 28195 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Luis Peña: recibimos tu pedido 2
2026-12-08T23:09:52.746-05:00  INFO 28195 --- [reparto-api] [nio-8080-exec-2] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Marta Ruiz: recibimos tu pedido 3

$ curl -s -i -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Marta Ruiz","direccion":"Calle 26 # 68-35","valor":32000}'
HTTP/1.1 201 
Location: /pedidos/3
Content-Type: application/json
Transfer-Encoding: chunked
Date: Wed, 09 Dec 2026 04:09:52 GMT

{"id":3,"cliente":"Marta Ruiz","direccion":"Calle 26 # 68-35","valor":32000,"estado":"CREADO","creadoEn":"2026-12-08T23:09:52"}

$ curl -s localhost:8080/pedidos/3
{"id":3,"cliente":"Marta Ruiz","direccion":"Calle 26 # 68-35","valor":32000,"estado":"CREADO","creadoEn":"2026-12-08T23:09:52"}
```

`201` y `Location: /pedidos/3`: el segundo `curl` usa esa dirección para leer el pedido recién creado.

**Ejemplo 2 · 404 cuando el pedido no existe**

Ahora cambia `buscar`: `map(ResponseEntity::ok)` envuelve el pedido en un `200` si la caja tiene algo, y `orElse` da el `404` si está vacía.

`src/main/java/co/reparto/api/pedido/PedidoController.java`

<details>
<summary>Red de seguridad: ver código completo (46 líneas)</summary>

```java
package co.reparto.api.pedido;

import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/pedidos")
public class PedidoController {

    private final PedidoService servicio;

    public PedidoController(PedidoService servicio) {
        this.servicio = servicio;
    }

    @GetMapping
    public List<Pedido> listar(@RequestParam(required = false) EstadoPedido estado) {
        if (estado == null) {
            return servicio.listar();
        }
        return servicio.listarPorEstado(estado);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Pedido> buscar(@PathVariable long id) {
        // Traduce la ausencia de Optional a 404 Not Found en lugar de propagar 500
        return servicio.buscar(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Pedido> crear(@RequestBody CrearPedidoRequest datos) {
        Pedido pedido = servicio.crear(datos);
        // Sigue la convención REST devolviendo 201 y la URI del recurso creado
        return ResponseEntity.created(URI.create("/pedidos/" + pedido.id())).body(pedido);
    }
}
```

</details>

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T23:09:59.226-05:00  INFO 29109 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : The following 1 profile is active: "dev"
2026-12-08T23:10:00.906-05:00  INFO 29109 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T23:10:00.910-05:00  INFO 29109 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 2.317 seconds (process running for 3.02)
2026-12-08T23:10:00.912-05:00  INFO 29109 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 1
2026-12-08T23:10:00.913-05:00  INFO 29109 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Luis Peña: recibimos tu pedido 2

$ curl -s -i localhost:8080/pedidos/1
HTTP/1.1 200 
Content-Type: application/json
Transfer-Encoding: chunked
Date: Wed, 09 Dec 2026 04:10:02 GMT

{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-08T23:10:00"}

$ curl -s -i localhost:8080/pedidos/9
HTTP/1.1 404 
Content-Length: 0
Date: Wed, 09 Dec 2026 04:10:02 GMT
```

El pedido 9 ya no es un `500`: es un `404` sin cuerpo (`Content-Length: 0`). El cliente sabe que el pedido no existe, aunque todavía sin explicación: llega en el tema 7.

#### Comprueba que funciona

1. Cambia `crear` para que devuelva `ResponseEntity.created(...)`, reinicia con `dev` y manda el `POST` de Marta Ruiz. Debes ver: `HTTP/1.1 201` y `Location: /pedidos/3`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «ResponseEntity y códigos de estado», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** sigue saliendo `200` en el `POST` → el método aún devuelve `Pedido`; cambia el tipo a `ResponseEntity<Pedido>`. `/pedidos/3` responde `404` → reiniciaste entre el `POST` y el `GET`: los pedidos viven en memoria y se pierden al reiniciar; crea el pedido otra vez.

### Tema 6: Bean Validation con @Valid · Aplicación · 20 min

#### Explicación

**Qué es:** el portero que revisa la boleta antes de dejar entrar. **Bean Validation** es el estándar de Java para escribir reglas sobre los campos con anotaciones: **`@NotBlank`** (texto no vacío), **`@Positive`** (número mayor que cero). **`@Valid`** delante de `@RequestBody` le pide a Spring revisar esas reglas antes de llamar a tu método.

**Para qué sirve:** en el tema 4 entró un pedido sin cliente y gratis. Con las reglas en `CrearPedidoRequest`, un pedido así se rechaza con `400` y nunca llega a `PedidoService`.

**Cómo se hace:** agregas el starter de validación a `build.gradle.kts`, anotas los campos del record, pones `@Valid` en el controlador y escribes los mensajes en español.

#### Ejemplos

```animacion
sb02-valid
```

**Ejemplo 1 · Las reglas y @Valid**

Se agrega `spring-boot-starter-validation` en `dependencies`. El record lleva las reglas y el controlador, `@Valid`.

`build.gradle.kts`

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
		// Fija Java 25 para mantener el mismo compilador en todo el equipo
		languageVersion = JavaLanguageVersion.of(25)
	}
}

repositories {
	mavenCentral()
}

dependencies {
	// Agrega el motor de Bean Validation para activar @Valid en controladores
	implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.withType<Test> {
	useJUnitPlatform()
	// Muestra detalle completo de excepciones para diagnosticar fallos en pruebas
	testLogging {
		events("passed", "failed")
		exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL
	}
}
```

`src/main/java/co/reparto/api/pedido/CrearPedidoRequest.java` <!-- c2-valid -->

```java
package co.reparto.api.pedido;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

// DTO de entrada separado de Pedido para proteger campos controlados por el servidor
public record CrearPedidoRequest(
        // Rechaza nulos, textos vacíos o solo espacios en blanco antes del servicio
        @NotBlank String cliente,
        @NotBlank String direccion,
        // Impide registrar pedidos gratuitos o con montos negativos
        @Positive int valor) {
}
```

`src/main/java/co/reparto/api/pedido/PedidoController.java`

<details>
<summary>Red de seguridad: ver código completo (47 líneas)</summary>

```java
package co.reparto.api.pedido;

import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/pedidos")
public class PedidoController {

    private final PedidoService servicio;

    public PedidoController(PedidoService servicio) {
        this.servicio = servicio;
    }

    @GetMapping
    public List<Pedido> listar(@RequestParam(required = false) EstadoPedido estado) {
        if (estado == null) {
            return servicio.listar();
        }
        return servicio.listarPorEstado(estado);
    }

    // Mantiene 404 explícito cuando el Optional regresa vacío
    @GetMapping("/{id}")
    public ResponseEntity<Pedido> buscar(@PathVariable long id) {
        return servicio.buscar(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // @Valid ejecuta las reglas de CrearPedidoRequest y responde 400 si fallan
    @PostMapping
    public ResponseEntity<Pedido> crear(@Valid @RequestBody CrearPedidoRequest datos) {
        Pedido pedido = servicio.crear(datos);
        return ResponseEntity.created(URI.create("/pedidos/" + pedido.id())).body(pedido);
    }
}
```

</details>

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T23:10:21.892-05:00  INFO 30668 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : The following 1 profile is active: "dev"
2026-12-08T23:10:23.519-05:00  INFO 30668 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T23:10:23.524-05:00  INFO 30668 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 2.206 seconds (process running for 3.488)
2026-12-08T23:10:23.527-05:00  INFO 30668 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 1
2026-12-08T23:10:23.527-05:00  INFO 30668 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Luis Peña: recibimos tu pedido 2
2026-12-08T23:10:24.823-05:00  WARN 30668 --- [reparto-api] [nio-8080-exec-1] .w.s.m.s.DefaultHandlerExceptionResolver : Resolved [org.springframework.web.bind.MethodArgumentNotValidException: Validation failed for argument [0] in public org.springframework.http.ResponseEntity<co.reparto.api.pedido.Pedido> co.reparto.api.pedido.PedidoController.crear(co.reparto.api.pedido.CrearPedidoRequest) with 2 errors: [Field error in object 'crearPedidoRequest' on field 'cliente': rejected value []; codes [NotBlank.crearPedidoRequest.cliente,NotBlank.cliente,NotBlank.java.lang.String,NotBlank]; arguments [org.springframework.context.support.DefaultMessageSourceResolvable: codes [crearPedidoRequest.cliente,cliente]; arguments []; default message [cliente]]; default message [must not be blank]] [Field error in object 'crearPedidoRequest' on field 'valor': rejected value [0]; codes [Positive.crearPedidoRequest.valor,Positive.valor,Positive.int,Positive]; arguments [org.springframework.context.support.DefaultMessageSourceResolvable: codes [crearPedidoRequest.valor,valor]; arguments []; default message [valor]]; default message [must be greater than 0]] ]

$ curl -s -i -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"","direccion":"Calle 13 # 7-40","valor":0}'
HTTP/1.1 400 
Content-Type: application/json
Transfer-Encoding: chunked
Date: Wed, 09 Dec 2026 04:10:24 GMT
Connection: close

{"timestamp":"2026-12-09T04:10:24.831Z","status":400,"error":"Bad Request","path":"/pedidos"}
```

El pedido inválido recibe `400` y el servicio no lo crea (no hay SMS para él). La línea `WARN` del log dice qué falló: «with 2 errors», el campo `cliente` («must not be blank») y el campo `valor` («must be greater than 0»).

**Ejemplo 2 · Mensajes en español**

Solo cambia el record: cada regla lleva su `message`. Se manda el mismo pedido inválido y luego uno bueno (`-w '%{http_code}'` imprime solo el código).

`src/main/java/co/reparto/api/pedido/CrearPedidoRequest.java` <!-- c2-mensajes -->

```java
package co.reparto.api.pedido;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

// Contrato de entrada con mensajes en español listos para exponerse en la API
public record CrearPedidoRequest(
        // Personaliza el mensaje para no depender del texto en inglés por defecto
        @NotBlank(message = "el cliente es obligatorio") String cliente,
        @NotBlank(message = "la dirección es obligatoria") String direccion,
        // Protege el dominio contra valores en cero o negativos antes del servicio
        @Positive(message = "el valor debe ser mayor que cero") int valor) {
}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T23:11:17.015-05:00  INFO 1494 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : The following 1 profile is active: "dev"
2026-12-08T23:11:18.428-05:00  INFO 1494 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T23:11:18.433-05:00  INFO 1494 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 1.907 seconds (process running for 2.275)
2026-12-08T23:11:18.437-05:00  INFO 1494 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 1
2026-12-08T23:11:18.437-05:00  INFO 1494 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Luis Peña: recibimos tu pedido 2
2026-12-08T23:11:20.282-05:00  WARN 1494 --- [reparto-api] [nio-8080-exec-1] .w.s.m.s.DefaultHandlerExceptionResolver : Resolved [org.springframework.web.bind.MethodArgumentNotValidException: Validation failed for argument [0] in public org.springframework.http.ResponseEntity<co.reparto.api.pedido.Pedido> co.reparto.api.pedido.PedidoController.crear(co.reparto.api.pedido.CrearPedidoRequest) with 2 errors: [Field error in object 'crearPedidoRequest' on field 'valor': rejected value [0]; codes [Positive.crearPedidoRequest.valor,Positive.valor,Positive.int,Positive]; arguments [org.springframework.context.support.DefaultMessageSourceResolvable: codes [crearPedidoRequest.valor,valor]; arguments []; default message [valor]]; default message [el valor debe ser mayor que cero]] [Field error in object 'crearPedidoRequest' on field 'cliente': rejected value []; codes [NotBlank.crearPedidoRequest.cliente,NotBlank.cliente,NotBlank.java.lang.String,NotBlank]; arguments [org.springframework.context.support.DefaultMessageSourceResolvable: codes [crearPedidoRequest.cliente,cliente]; arguments []; default message [cliente]]; default message [el cliente es obligatorio]] ]
2026-12-08T23:11:20.356-05:00  INFO 1494 --- [reparto-api] [nio-8080-exec-2] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Marta Ruiz: recibimos tu pedido 3

$ curl -s -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"","direccion":"Calle 13 # 7-40","valor":0}'
{"timestamp":"2026-12-09T04:11:20.292Z","status":400,"error":"Bad Request","path":"/pedidos"}

$ curl -s -o /dev/null -w '%{http_code}\n' -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Marta Ruiz","direccion":"Calle 26 # 68-35","valor":32000}'
201
```

Los mensajes en español están en el log (en la parte `default message`), pero el cliente sigue recibiendo un `400` genérico que no dice qué campo corregir. Eso se arregla en el tema 7. El pedido bueno sí pasa: `201`.

#### Comprueba que funciona

1. Agrega `spring-boot-starter-validation` a `build.gradle.kts`, las reglas al record y `@Valid` al controlador. Reinicia con `dev` y manda el pedido inválido (`"cliente":""`, `"valor":0`). Debes ver: `HTTP/1.1 400` y, en el log, una línea `WARN` con `MethodArgumentNotValidException`.
2. **Rompe y comprueba · 2 min:** quita temporalmente `@Valid` del parámetro `datos` en `PedidoController.crear`, reinicia y reenvía el JSON con `"cliente":""` y `"valor":0`; el controlador omitirá las anotaciones del record, creará el pedido inválido y devolverá `201`. Vuelve a añadir `@Valid` y reinicia.

**Si no ves eso:** el pedido inválido sigue creándose → falta `@Valid` antes de `@RequestBody`, o no reiniciaste la aplicación tras agregar el starter. No compila `jakarta.validation` → la dependencia no quedó en `dependencies` o tiene un error de escritura; cópiala del ejemplo.

### Tema 7: @RestControllerAdvice y ProblemDetail (RFC 9457) · Aplicación · 25 min

#### Explicación

**Qué es:** una oficina de quejas con un formulario único. **`ProblemDetail`** es el formato estándar para errores de una API (el RFC 9457): un JSON con `status`, `title` y `detail`, con el tipo `application/problem+json`. Un **`@RestControllerAdvice`** es una clase que atrapa las excepciones de todos los controladores, con un método **`@ExceptionHandler`** por cada tipo.

**Para qué sirve:** la app de Reparto lee los errores siempre igual: `404` con «No existe el pedido 9», `400` con la lista de campos que fallaron. El controlador queda limpio, sin `if` para cada error.

**Cómo se hace:** activas el formato con una propiedad, creas `PedidoNoEncontradoException` con su manejador y, al final, agregas los errores de validación por campo.

#### Ejemplos

```animacion
sb02-problem-detail
```

**Ejemplo 1 · Activar ProblemDetail en los errores de Spring**

Solo cambia `application.yml`: `spring.mvc.problemdetails.enabled: true`.

`src/main/resources/application.yml`

```yaml
spring:
  application:
    # Identifica la aplicación en logs y métricas
    name: reparto-api
  mvc:
    problemdetails:
      # Activa respuestas estándar RFC 9457 (application/problem+json) para errores HTTP
      enabled: true

reparto:
  sms:
    # Mantiene el remitente configurable fuera del código fuente
    remitente: "85432"
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T23:11:48.932-05:00  INFO 3098 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : The following 1 profile is active: "dev"
2026-12-08T23:11:52.125-05:00  INFO 3098 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T23:11:52.132-05:00  INFO 3098 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 3.665 seconds (process running for 4.521)
2026-12-08T23:11:52.138-05:00  INFO 3098 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 1
2026-12-08T23:11:52.139-05:00  INFO 3098 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Luis Peña: recibimos tu pedido 2

$ curl -s -i -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"","direccion":"Calle 13 # 7-40","valor":0}'
HTTP/1.1 400 
Content-Type: application/problem+json
Transfer-Encoding: chunked
Date: Wed, 09 Dec 2026 04:11:57 GMT
Connection: close

{"detail":"Invalid request content.","status":400,"title":"Bad Request"}
```

El `400` de la validación ya llega en el formato estándar: `Content-Type: application/problem+json`, con `title` y `detail`. Todavía no dice qué campos fallaron.

**Ejemplo 2 · Un error propio: el pedido no existe**

`PedidoService.buscar` ya no devuelve un `Optional`: lanza `PedidoNoEncontradoException`. El controlador vuelve a ser de una línea, y `ManejadorDeErrores` convierte la excepción en un `404`.

`src/main/java/co/reparto/api/pedido/PedidoNoEncontradoException.java`

```java
package co.reparto.api.pedido;

// Excepción de negocio no verificada para no acoplar el servicio a códigos HTTP
public class PedidoNoEncontradoException extends RuntimeException {

    public PedidoNoEncontradoException(long id) {
        // Conserva el id faltante para exponerlo como detalle útil en el ProblemDetail
        super("No existe el pedido " + id);
    }
}
```

`src/main/java/co/reparto/api/pedido/PedidoService.java`

<details>
<summary>Red de seguridad: ver código completo (55 líneas)</summary>

```java
package co.reparto.api.pedido;

import co.reparto.api.notificacion.Notificador;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentSkipListMap;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

@Service
public class PedidoService {

    // Almacenamiento en memoria ordenado por id y seguro para concurrencia
    private final Map<Long, Pedido> pedidos = new ConcurrentSkipListMap<>();
    private final AtomicLong secuencia = new AtomicLong();
    private final Notificador notificador;
    private final Clock reloj;

    public PedidoService(@Qualifier("notificadorSms") Notificador notificador, Clock reloj) {
        this.notificador = notificador;
        this.reloj = reloj;
    }

    public Pedido crear(CrearPedidoRequest datos) {
        long id = secuencia.incrementAndGet();
        LocalDateTime ahora = LocalDateTime.now(reloj).truncatedTo(ChronoUnit.SECONDS);
        Pedido pedido = new Pedido(id, datos.cliente(), datos.direccion(), datos.valor(), EstadoPedido.CREADO, ahora);
        pedidos.put(id, pedido);
        notificador.avisar(pedido.cliente(), "recibimos tu pedido " + id);
        return pedido;
    }

    public List<Pedido> listar() {
        return List.copyOf(pedidos.values());
    }

    public List<Pedido> listarPorEstado(EstadoPedido estado) {
        return pedidos.values().stream()
                .filter(pedido -> pedido.estado() == estado)
                .toList();
    }

    public Pedido buscar(long id) {
        Pedido pedido = pedidos.get(id);
        if (pedido == null) {
            // Falla rápido en dominio para que @RestControllerAdvice responda 404
            throw new PedidoNoEncontradoException(id);
        }
        return pedido;
    }
}
```

</details>

`src/main/java/co/reparto/api/pedido/PedidoController.java`

<details>
<summary>Red de seguridad: ver código completo (45 líneas)</summary>

```java
package co.reparto.api.pedido;

import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/pedidos")
public class PedidoController {

    private final PedidoService servicio;

    public PedidoController(PedidoService servicio) {
        this.servicio = servicio;
    }

    @GetMapping
    public List<Pedido> listar(@RequestParam(required = false) EstadoPedido estado) {
        if (estado == null) {
            return servicio.listar();
        }
        return servicio.listarPorEstado(estado);
    }

    // Queda en una línea: los casos 404 se delegan al manejador global de errores
    @GetMapping("/{id}")
    public Pedido buscar(@PathVariable long id) {
        return servicio.buscar(id);
    }

    // Valida la entrada antes de crear y devuelve 201 con cabecera Location
    @PostMapping
    public ResponseEntity<Pedido> crear(@Valid @RequestBody CrearPedidoRequest datos) {
        Pedido pedido = servicio.crear(datos);
        return ResponseEntity.created(URI.create("/pedidos/" + pedido.id())).body(pedido);
    }
}
```

</details>

`src/main/java/co/reparto/api/error/ManejadorDeErrores.java`

```java
package co.reparto.api.error;

import co.reparto.api.pedido.PedidoNoEncontradoException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

// Centraliza el formato de errores HTTP de todos los controladores en un solo lugar
@RestControllerAdvice
public class ManejadorDeErrores {

    // Traduce la excepción de negocio a 404 Not Found con formato RFC 9457
    @ExceptionHandler(PedidoNoEncontradoException.class)
    public ProblemDetail pedidoNoEncontrado(PedidoNoEncontradoException error) {
        ProblemDetail problema = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, error.getMessage());
        // Define un título de dominio más claro que el genérico "Not Found"
        problema.setTitle("Pedido no encontrado");
        return problema;
    }
}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T23:12:12.425-05:00  INFO 4580 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : The following 1 profile is active: "dev"
2026-12-08T23:12:14.152-05:00  INFO 4580 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T23:12:14.163-05:00  INFO 4580 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 2.066 seconds (process running for 2.388)
2026-12-08T23:12:14.168-05:00  INFO 4580 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 1
2026-12-08T23:12:14.169-05:00  INFO 4580 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Luis Peña: recibimos tu pedido 2

$ curl -s -i localhost:8080/pedidos/9
HTTP/1.1 404 
Content-Type: application/problem+json
Transfer-Encoding: chunked
Date: Wed, 09 Dec 2026 04:12:15 GMT

{"detail":"No existe el pedido 9","status":404,"title":"Pedido no encontrado"}
```

`@RestControllerAdvice` atrapó la excepción que salió del controlador. `forStatusAndDetail` arma el `ProblemDetail` con el estado y el mensaje, y `setTitle` le pone un título propio.

**Ejemplo 3 · Los errores de validación, campo por campo**

`ManejadorDeErrores` ahora extiende **`ResponseEntityExceptionHandler`**, la clase de Spring que convierte sus excepciones en `ProblemDetail`. Se reemplaza su método para la validación: arma un mapa campo → mensaje y lo agrega como la propiedad `errores`.

`src/main/java/co/reparto/api/error/ManejadorDeErrores.java`

```java
package co.reparto.api.error;

import co.reparto.api.pedido.PedidoNoEncontradoException;
import java.util.Map;
import java.util.TreeMap;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

@RestControllerAdvice
public class ManejadorDeErrores extends ResponseEntityExceptionHandler {

    @ExceptionHandler(PedidoNoEncontradoException.class)
    public ProblemDetail pedidoNoEncontrado(PedidoNoEncontradoException error) {
        ProblemDetail problema = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, error.getMessage());
        problema.setTitle("Pedido no encontrado");
        return problema;
    }

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException error,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        // TreeMap ordena alfabéticamente los campos para garantizar salidas deterministas
        Map<String, String> errores = new TreeMap<>();
        error.getFieldErrors().forEach(campo -> errores.put(campo.getField(), campo.getDefaultMessage()));
        ProblemDetail problema = error.getBody();
        problema.setDetail("Los datos del pedido no son válidos");
        // Extiende el ProblemDetail estándar con el mapa de fallos por campo
        problema.setProperty("errores", errores);
        return handleExceptionInternal(error, problema, headers, status, request);
    }
}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T23:12:30.620-05:00  INFO 5904 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : The following 1 profile is active: "dev"
2026-12-08T23:12:33.041-05:00  INFO 5904 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T23:12:33.049-05:00  INFO 5904 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 3.425 seconds (process running for 4.042)
2026-12-08T23:12:33.055-05:00  INFO 5904 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 1
2026-12-08T23:12:33.056-05:00  INFO 5904 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Luis Peña: recibimos tu pedido 2

$ curl -s -i -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"","direccion":"Calle 13 # 7-40","valor":0}'
HTTP/1.1 400 
Content-Type: application/problem+json
Transfer-Encoding: chunked
Date: Wed, 09 Dec 2026 04:12:35 GMT
Connection: close

{"detail":"Los datos del pedido no son válidos","status":400,"title":"Bad Request","errores":{"cliente":"el cliente es obligatorio","valor":"el valor debe ser mayor que cero"}}

$ curl -s localhost:8080/pedidos/9
{"detail":"No existe el pedido 9","status":404,"title":"Pedido no encontrado"}
```

El cliente ya sabe qué corregir: `cliente` y `valor`, con los mensajes en español. `TreeMap` ordena los campos por nombre para que la respuesta salga siempre igual. Como esta clase ya convierte todos los errores de Spring, la propiedad del ejemplo 1 sobra, pero no estorba.

#### Comprueba que funciona

1. Agrega `spring.mvc.problemdetails.enabled: true` a `application.yml`, reinicia y manda el pedido inválido. Debes ver: `Content-Type: application/problem+json` y `{"detail":"Invalid request content.","status":400,"title":"Bad Request"}`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «@RestControllerAdvice y ProblemDetail (RFC 9457)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `/pedidos/9` sigue respondiendo `404` sin cuerpo → `ManejadorDeErrores` no tiene `@RestControllerAdvice` o quedó fuera de `co.reparto.api`. La respuesta no trae `errores` → el método reemplazado no tiene `@Override` con la firma exacta del ejemplo; cópialo completo.

### Tema 8: El error más común: 400 por JSON mal formado · Aplicación · 15 min

#### Explicación

**Qué es:** entregar el formulario con un renglón tachado: el portero no lo puede ni leer. Si el cuerpo no es un JSON válido (una coma de más, una comilla sin cerrar), Jackson no puede convertirlo y Spring responde **400** con «Failed to read request», antes de revisar ninguna regla. Si falta la cabecera `Content-Type: application/json`, la respuesta es **415**.

**Para qué sirve reconocerlo:** en `reparto-api` es el error más frecuente al probar con `curl` o Postman. El código del controlador está bien: el problema es lo que se mandó.

**Cómo se hace:** mandas un JSON con una coma de más, luego uno bueno sin la cabecera, y al final la petición correcta.

#### Ejemplos

```animacion
sb02-json-mal-formado
```

**Ejemplo 1 · Una coma de más**

No cambia ningún archivo. Mira el final del JSON: `32000,}`.

```salida
$ curl -s -i -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Marta Ruiz","direccion":"Calle 26 # 68-35","valor":32000,}'
HTTP/1.1 400 
Content-Type: application/problem+json
Transfer-Encoding: chunked
Date: Wed, 09 Dec 2026 04:12:48 GMT
Connection: close

{"detail":"Failed to read request","status":400,"title":"Bad Request"}
```

`Failed to read request`: Jackson encontró `}` donde esperaba otro campo. Ni la validación ni el controlador llegaron a ejecutarse. Revisa comas, comillas y llaves.

**Ejemplo 2 · Falta la cabecera Content-Type**

El JSON está bien, pero falta `-H 'Content-Type: application/json'`. Sin ella, `curl -d` dice que manda un formulario web.

```salida
$ curl -s -i -X POST localhost:8080/pedidos -d '{"cliente":"Marta Ruiz","direccion":"Calle 26 # 68-35","valor":32000}'
HTTP/1.1 415 
Accept: application/json, application/*+json
Content-Type: application/problem+json
Transfer-Encoding: chunked
Date: Wed, 09 Dec 2026 04:12:48 GMT

{"detail":"Content-Type 'application/x-www-form-urlencoded;charset=UTF-8' is not supported.","status":415,"title":"Unsupported Media Type"}
```

`415 Unsupported Media Type`: el controlador solo acepta JSON. La cabecera `Accept` de la respuesta dice qué tipos sí recibe.

**Ejemplo 3 · La petición correcta**

JSON válido y con su cabecera. Al final, las pruebas siguen en verde.

```salida
$ curl -s -i -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Marta Ruiz","direccion":"Calle 26 # 68-35","valor":32000}'
HTTP/1.1 201 
Location: /pedidos/3
Content-Type: application/json
Transfer-Encoding: chunked
Date: Wed, 09 Dec 2026 04:12:48 GMT

{"id":3,"cliente":"Marta Ruiz","direccion":"Calle 26 # 68-35","valor":32000,"estado":"CREADO","creadoEn":"2026-12-08T23:12:48"}

$ ./gradlew test
RepartoApiApplicationTests > contextLoads() PASSED

BUILD SUCCESSFUL in 11s
```

`201` con el pedido creado. Este es el proyecto con el que empieza el capítulo 3, donde los pedidos dejan la memoria y pasan a PostgreSQL.

#### Comprueba que funciona

1. Manda el `POST` con la coma de más (`32000,}`). Debes ver: `HTTP/1.1 400` y `{"detail":"Failed to read request","status":400,"title":"Bad Request"}`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El error más común: 400 por JSON mal formado», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** en Windows (PowerShell) el JSON llega roto → usa Git Bash, o `curl.exe` con el JSON en un archivo (`-d '@pedido.json'`), como dice el «Para practicar» del capítulo. Sale `Location: /pedidos/4` u otro número → ya habías creado pedidos; reinicia con `dev` para empezar desde el 3.

### Tema 9: Versionado de API · Experto · 40 min

#### Explicación

Cambiar la forma de una respuesta rompe a los clientes que ya la usan, y una app móvil instalada no se actualiza sola. **Versionar** permite ofrecer el contrato nuevo sin quitar el anterior.

Desde Spring Framework 7 el versionado viene incluido: cada método declara su `version`, y en la configuración dices dónde viaja el número (aquí la cabecera `X-API-Version`; también puede ir en la ruta o en un parámetro). Sin cabecera se usa la versión por defecto.

#### Ejemplos

```animacion
sbx-version
```

**Preparación** (proyecto aparte; usa el Gradle Wrapper de tu `reparto-api`)

```bash
mkdir -p ~/spring-extra/version/src/main/java/demo && cd ~/spring-extra/version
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

`src/main/java/demo/ProductoController.java`

```java
package demo;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ProductoController {
    record ProductoV1(String nombre, int precio) {}
    record ProductoV2(String nombre, Dinero precio) {}
    record Dinero(int valor, String moneda) {}

    @GetMapping(path = "/productos/1", version = "1")
    ProductoV1 uno() {
        return new ProductoV1("Caja", 1200);
    }

    @GetMapping(path = "/productos/1", version = "2")
    ProductoV2 dos() {
        return new ProductoV2("Caja", new Dinero(1200, "COP"));
    }
}
```

`src/main/resources/application.properties`

```properties
spring.mvc.apiversion.use.header=X-API-Version
spring.mvc.apiversion.default=1
```

`src/test/java/demo/VersionTest.java`

```java
package demo;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@SpringBootTest
@AutoConfigureMockMvc
class VersionTest {
    @Autowired MockMvcTester mvc;

    @Test
    void cadaVersionRespondeSuContrato() {
        assertThat(mvc.get().uri("/productos/1"))
            .bodyText().isEqualTo("{\"nombre\":\"Caja\",\"precio\":1200}");
        assertThat(mvc.get().uri("/productos/1").header("X-API-Version", "2"))
            .bodyText().contains("\"moneda\":\"COP\"");
        assertThat(mvc.get().uri("/productos/1").header("X-API-Version", "9"))
            .hasStatus(400);
    }
}
```

```bash
./gradlew test
```

```salida
VersionTest > cadaVersionRespondeSuContrato() PASSED

BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. La prueba pide la misma ruta sin cabecera, con versión 2 y con una versión inexistente (400).
2. **Rompe y comprueba · 3 min:** cambia `spring.mvc.apiversion.default=1` por `2`: quien no envía cabecera recibe el formato nuevo y la prueba falla.

**Si no ves eso:** si responde 404, revisa que la propiedad `spring.mvc.apiversion.use.header` esté escrita igual.

## Autoevaluación del capítulo

```practica
id: sb2-mapping
pregunta: ¿Qué anotación mapea un método a una petición HTTP GET?
texto: @GetMapping
texto: GetMapping
pista: Hay una por verbo HTTP: GET, POST, PUT, DELETE.
paso: @RequestMapping es genérica; las específicas son más claras.
paso: @GetMapping atiende peticiones GET en una ruta.
```

```practica
id: sb2-restcontroller
pregunta: ¿Qué anotación hace que los métodos devuelvan el cuerpo de la respuesta (JSON) en vez de una vista?
texto: @RestController
texto: RestController
pista: Combina @Controller y @ResponseBody.
paso: @Controller devuelve nombres de vista.
paso: @RestController escribe el valor devuelto directo en el cuerpo (JSON).
```
