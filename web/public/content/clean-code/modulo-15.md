# Módulo 15: Un adaptador hacia afuera: el notificador

**Objetivo:** hacer que Reparto avise al cliente cuando su pedido se entrega: el servicio llama al puerto `Notificador`, `NotificadorEnConsola` escribe el aviso en el log, `NotificadorRestClient` lo envía a otro servicio por HTTP con `RestClient`, y un `@Bean` elige uno u otro con una propiedad.

**Vienes de:** [Módulo 14: El adaptador de persistencia paso a paso](/curso/clean-code/14).

**Sigues con:** [Módulo 16: Separar en módulos y vigilar las reglas](/curso/clean-code/16).

**Punto de partida:** si vienes del capítulo 14, sigue con tu carpeta. Si empiezas aquí, descarga [`clean-code-reparto-cap14.zip`](/starters/clean-code-reparto-cap14.zip) (la carpeta `reparto` tal como queda al final del capítulo 14, compilada y comprobada) y descomprímela con `unzip clean-code-reparto-cap14.zip -d ~`. Necesitas JDK 25 (capítulo 0).

**Para practicar:** el proyecto `reparto` como quedó en el capítulo 14. Para el servicio de mensajes de prueba necesitas Python 3 (el ejemplo 1 del tema 4 trae el archivo).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 5 min

#### Explicación

Reparto ya tiene un adaptador de entrada (web) y uno de salida (JPA). Falta el otro lado conducido: avisarle al cliente. El puerto `Notificador` y su adaptador `NotificadorEnConsola` existen desde los capítulos 11 y 12, pero ningún caso de uso los llama. En este capítulo el servicio aprende a avisar y escribes un segundo adaptador que avisa por HTTP.

```mermaid
flowchart LR
    web["PedidoController"] --> svc["PedidoService"]
    svc --> repo(["PedidoRepository"]) --> jpa["PedidoPersistenceAdapter"]
    svc --> notif(["Notificador<br/>(puerto)"])
    notif --> consola["NotificadorEnConsola"]
    notif --> rest["NotificadorRestClient<br/>(nuevo)"] -->|HTTP| msj["servicio de mensajes"]
    style rest fill:#ffe9a8
```

#### Ejemplos

```animacion
cc15-donde-estamos
```

**Ejemplo 1 · El puerto y su adaptador de consola**

Estos dos archivos no cambian en este capítulo. El puerto dice qué se necesita; el adaptador, cómo se hace en tu computador: desde el capítulo 12 escribe con el log de Spring (SLF4J), así que el aviso sale con fecha, hora y nombre de la clase.

`src/main/java/co/reparto/pedidos/application/port/out/Notificador.java`

```java
package co.reparto.pedidos.application.port.out;

import co.reparto.pedidos.domain.Pedido;

/** Puerto de salida: avisarle al cliente, sin decir cómo. */
// Desacopla la intención de notificar del canal concreto (log, HTTP, correo)
public interface Notificador {

    void avisar(Pedido pedido, String mensaje);
}
```

`src/main/java/co/reparto/pedidos/adapter/out/notificacion/NotificadorEnConsola.java`

```java
package co.reparto.pedidos.adapter.out.notificacion;

import co.reparto.pedidos.application.port.out.Notificador;
import co.reparto.pedidos.domain.Pedido;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/** Adaptador de salida para trabajar en tu computador: escribe el aviso en el log. */
// Implementación local para desarrollo sin depender de servicios externos de mensajería
public class NotificadorEnConsola implements Notificador {

    private static final Logger log = LoggerFactory.getLogger(NotificadorEnConsola.class);

    @Override
    public void avisar(Pedido pedido, String mensaje) {
        log.info("Aviso para {}: {}", pedido.cliente(), mensaje);
    }
}
```

```salida
$ ./gradlew bootRun
2026-12-08T18:13:21.401-05:00  INFO 29403 --- [reparto] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T18:13:21.411-05:00  INFO 29403 --- [reparto] [           main] co.reparto.pedidos.RepartoApplication    : Started RepartoApplication in 7.963 seconds (process running for 9.006)
```

La aplicación arranca igual que en el capítulo 14 y `PedidoConfig` ya entrega `new NotificadorEnConsola()` a `PedidoService`, pero en el log no hay ningún aviso: ningún caso de uso llama a `avisar`. El cliente se entera cuando su pedido llega, así que el aviso va al marcarlo entregado. Ese caso de uso lo escribes en el tema 2, porque el notificador lo necesita; el capítulo 18 completa el ciclo con sus reglas.

#### Comprueba que funciona

1. Con el proyecto del capítulo 14 (con `PedidoPersistenceAdapter` y sin el `@Bean` del repositorio en memoria), ejecuta `./gradlew bootRun`. Debes ver: `Tomcat started on port 8080 (http)` y `Started RepartoApplication`.
2. Crea un pedido con el `curl` de siempre y revisa la terminal de `bootRun`. Debes ver: `{"id":"<un id>","tarifa":9000}` en el `curl` y ninguna línea `Aviso para` en el log, porque todavía nadie llama a `avisar`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sale `required a single bean, but 2 were found`, quedó el error del tema 5 del capítulo 14 → quita el `@Bean pedidoRepository()` de `PedidoConfig`. Si `bootRun` falla con `Port 8080 was already in use`, apaga la otra aplicación con Ctrl+C.

### Tema 2: El servicio usa el puerto: asignar conductor y marcar entregado · Aplicación · 20 min

#### Explicación

**Qué es:** el jefe de bodega no sabe si el aviso al cliente sale por mensaje de texto o por correo; solo le dice a la secretaria «avísale». En Reparto, **`PedidoService` es el jefe y el puerto `Notificador` es la secretaria**: el servicio decide cuándo avisar y qué decir; el adaptador decide cómo.

**Para qué sirve:** un pedido solo se entrega si tiene conductor (regla de `Pedido` del capítulo 10). Para llegar al aviso hacen falta dos casos de uso: asignar conductor y marcar entregado. Así el aviso nace en el centro y funciona con cualquier adaptador.

**Cómo se hace:** agregas `AsignarConductorCommand`, `AsignarConductorUseCase` y `MarcarEntregadoUseCase`; los implementas en `PedidoService` (el segundo termina con `notificador.avisar(...)`), y abres `PUT /pedidos/{id}/conductor` y `POST /pedidos/{id}/entrega` en el controlador.

#### Ejemplos

```animacion
cc15-servicio-avisa
```

**Ejemplo 1 · Asignar conductor**

Tres archivos nuevos (el comando, el puerto de entrada y el request) y dos que cambian (`PedidoService` y `PedidoController`).

`src/main/java/co/reparto/pedidos/application/port/in/AsignarConductorCommand.java`

```java
package co.reparto.pedidos.application.port.in;

import co.reparto.pedidos.domain.PedidoId;

// Agrupa los datos necesarios para ejecutar el caso de uso sin exponer detalles HTTP
public record AsignarConductorCommand(PedidoId pedidoId, String conductor) {
}
```

`src/main/java/co/reparto/pedidos/application/port/in/AsignarConductorUseCase.java`

```java
package co.reparto.pedidos.application.port.in;

// Puerto de entrada único: el controlador depende de esta interfaz y no del servicio concreto
public interface AsignarConductorUseCase {

    void asignar(AsignarConductorCommand comando);
}
```

`src/main/java/co/reparto/pedidos/application/service/PedidoService.java`

<details>
<summary>Red de seguridad: ver código completo (52 líneas)</summary>

```java
package co.reparto.pedidos.application.service;

import co.reparto.pedidos.application.port.in.AsignarConductorCommand;
import co.reparto.pedidos.application.port.in.AsignarConductorUseCase;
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
public class PedidoService implements CrearPedidoUseCase, AsignarConductorUseCase,
        ConsultarPedidoUseCase {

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
    public void asignar(AsignarConductorCommand comando) {
        Pedido pedido = buscarOFallar(comando.pedidoId());
        // La regla de estado y validación del conductor vive dentro del dominio, no en el servicio
        pedido.asignarConductor(comando.conductor());
        repositorio.guardar(pedido);
    }

    @Override
    public Pedido consultar(PedidoId id) {
        return buscarOFallar(id);
    }

    private Pedido buscarOFallar(PedidoId id) {
        return repositorio.buscar(id).orElseThrow(() -> new PedidoNoEncontradoException(id));
    }
}
```

</details>

`src/main/java/co/reparto/pedidos/adapter/in/web/AsignarConductorRequest.java`

```java
package co.reparto.pedidos.adapter.in.web;

// DTO web que desacopla el formato JSON entrante del comando de aplicación
public record AsignarConductorRequest(String conductor) {
}
```

`src/main/java/co/reparto/pedidos/adapter/in/web/PedidoController.java`

<details>
<summary>Red de seguridad: ver código completo (58 líneas)</summary>

```java
package co.reparto.pedidos.adapter.in.web;

import co.reparto.pedidos.application.port.in.AsignarConductorCommand;
import co.reparto.pedidos.application.port.in.AsignarConductorUseCase;
import co.reparto.pedidos.application.port.in.ConsultarPedidoUseCase;
import co.reparto.pedidos.application.port.in.CrearPedidoCommand;
import co.reparto.pedidos.application.port.in.CrearPedidoUseCase;
import co.reparto.pedidos.application.port.in.PedidoCreado;
import co.reparto.pedidos.domain.PedidoId;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Adaptador de entrada: traduce HTTP a casos de uso. */
@RestController
@RequestMapping("/pedidos")
public class PedidoController {

    private final CrearPedidoUseCase crearPedido;
    private final AsignarConductorUseCase asignarConductor;
    private final ConsultarPedidoUseCase consultarPedido;

    // Inyecta puertos de entrada por interfaz para no acoplar la capa web a PedidoService
    public PedidoController(CrearPedidoUseCase crearPedido,
                            AsignarConductorUseCase asignarConductor,
                            ConsultarPedidoUseCase consultarPedido) {
        this.crearPedido = crearPedido;
        this.asignarConductor = asignarConductor;
        this.consultarPedido = consultarPedido;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    PedidoCreadoResponse crear(@RequestBody CrearPedidoRequest request) {
        var comando = new CrearPedidoCommand(
                request.cliente(), request.calle(), request.ciudad(), request.pesoKg());
        PedidoCreado creado = crearPedido.crear(comando);
        return PedidoCreadoResponse.desde(creado);
    }

    @GetMapping("/{id}")
    PedidoResponse consultar(@PathVariable String id) {
        return PedidoResponse.desde(consultarPedido.consultar(PedidoId.de(id)));
    }

    @PutMapping("/{id}/conductor")
    PedidoResponse asignar(@PathVariable String id, @RequestBody AsignarConductorRequest request) {
        PedidoId pedidoId = PedidoId.de(id);
        asignarConductor.asignar(new AsignarConductorCommand(pedidoId, request.conductor()));
        return PedidoResponse.desde(consultarPedido.consultar(pedidoId));
    }
}
```

</details>

```salida
$ curl -s -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","calle":"Calle 80 # 15-20","ciudad":"Bogotá","pesoKg":2}'
{"id":"e71a5931-8b8c-434d-bdc0-fa8d1a5474b7","tarifa":9000}
$ curl -s -X PUT localhost:8080/pedidos/e71a5931-8b8c-434d-bdc0-fa8d1a5474b7/conductor -H 'Content-Type: application/json' -d '{"conductor":"Carlos Ruiz"}'
{"id":"e71a5931-8b8c-434d-bdc0-fa8d1a5474b7","cliente":"Ana Gómez","destino":"Calle 80 # 15-20, Bogotá","pesoKg":2,"tarifa":9000,"estado":"ASIGNADO","conductor":"Carlos Ruiz"}
```

**Nombres que aparecen aquí por primera vez:**

- `@PutMapping`: atiende las peticiones PUT (reemplazar o actualizar).

El pedido pasó a `ASIGNADO` con su conductor. El servicio busca el pedido, le pide a `Pedido` que cambie (la regla vive allá) y lo guarda. `buscarOFallar` reúne la búsqueda que ya hacía `consultar`.

**Ejemplo 2 · Marcar entregado y avisar**

Un archivo nuevo (`MarcarEntregadoUseCase`) y los mismos dos que cambian.

`src/main/java/co/reparto/pedidos/application/port/in/MarcarEntregadoUseCase.java`

```java
package co.reparto.pedidos.application.port.in;

import co.reparto.pedidos.domain.PedidoId;

// Puerto de entrada dedicado para marcar la entrega sin acoplar al controlador con el servicio
public interface MarcarEntregadoUseCase {

    void marcarEntregado(PedidoId id);
}
```

`src/main/java/co/reparto/pedidos/application/service/PedidoService.java` <!-- v2 -->

<details>
<summary>Red de seguridad: ver código completo (62 líneas)</summary>

```java
package co.reparto.pedidos.application.service;

import co.reparto.pedidos.application.port.in.AsignarConductorCommand;
import co.reparto.pedidos.application.port.in.AsignarConductorUseCase;
import co.reparto.pedidos.application.port.in.ConsultarPedidoUseCase;
import co.reparto.pedidos.application.port.in.CrearPedidoCommand;
import co.reparto.pedidos.application.port.in.CrearPedidoUseCase;
import co.reparto.pedidos.application.port.in.MarcarEntregadoUseCase;
import co.reparto.pedidos.application.port.in.PedidoCreado;
import co.reparto.pedidos.application.port.out.Notificador;
import co.reparto.pedidos.application.port.out.PedidoRepository;
import co.reparto.pedidos.domain.Direccion;
import co.reparto.pedidos.domain.Pedido;
import co.reparto.pedidos.domain.PedidoId;
import co.reparto.pedidos.domain.PedidoNoEncontradoException;

/** Servicio de aplicación: coordina el dominio y los puertos de salida. */
public class PedidoService implements CrearPedidoUseCase, AsignarConductorUseCase,
        MarcarEntregadoUseCase, ConsultarPedidoUseCase {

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
    public void asignar(AsignarConductorCommand comando) {
        Pedido pedido = buscarOFallar(comando.pedidoId());
        // La regla de estado y validación del conductor vive dentro del dominio, no en el servicio
        pedido.asignarConductor(comando.conductor());
        repositorio.guardar(pedido);
    }

    @Override
    public void marcarEntregado(PedidoId id) {
        Pedido pedido = buscarOFallar(id);
        pedido.marcarEntregado();
        // Se persiste primero el nuevo estado para no perder la entrega si el envío externo falla
        repositorio.guardar(pedido);
        notificador.avisar(pedido, "Tu pedido fue entregado en " + pedido.destino());
    }

    @Override
    public Pedido consultar(PedidoId id) {
        return buscarOFallar(id);
    }

    private Pedido buscarOFallar(PedidoId id) {
        return repositorio.buscar(id).orElseThrow(() -> new PedidoNoEncontradoException(id));
    }
}
```

</details>

`src/main/java/co/reparto/pedidos/adapter/in/web/PedidoController.java` <!-- v2 -->

<details>
<summary>Red de seguridad: ver código completo (69 líneas)</summary>

```java
package co.reparto.pedidos.adapter.in.web;

import co.reparto.pedidos.application.port.in.AsignarConductorCommand;
import co.reparto.pedidos.application.port.in.AsignarConductorUseCase;
import co.reparto.pedidos.application.port.in.ConsultarPedidoUseCase;
import co.reparto.pedidos.application.port.in.CrearPedidoCommand;
import co.reparto.pedidos.application.port.in.CrearPedidoUseCase;
import co.reparto.pedidos.application.port.in.MarcarEntregadoUseCase;
import co.reparto.pedidos.application.port.in.PedidoCreado;
import co.reparto.pedidos.domain.PedidoId;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Adaptador de entrada: traduce HTTP a casos de uso. */
@RestController
@RequestMapping("/pedidos")
public class PedidoController {

    private final CrearPedidoUseCase crearPedido;
    private final AsignarConductorUseCase asignarConductor;
    private final MarcarEntregadoUseCase marcarEntregado;
    private final ConsultarPedidoUseCase consultarPedido;

    public PedidoController(CrearPedidoUseCase crearPedido,
                            AsignarConductorUseCase asignarConductor,
                            MarcarEntregadoUseCase marcarEntregado,
                            ConsultarPedidoUseCase consultarPedido) {
        this.crearPedido = crearPedido;
        this.asignarConductor = asignarConductor;
        this.marcarEntregado = marcarEntregado;
        this.consultarPedido = consultarPedido;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    PedidoCreadoResponse crear(@RequestBody CrearPedidoRequest request) {
        var comando = new CrearPedidoCommand(
                request.cliente(), request.calle(), request.ciudad(), request.pesoKg());
        PedidoCreado creado = crearPedido.crear(comando);
        return PedidoCreadoResponse.desde(creado);
    }

    @GetMapping("/{id}")
    PedidoResponse consultar(@PathVariable String id) {
        return PedidoResponse.desde(consultarPedido.consultar(PedidoId.de(id)));
    }

    @PutMapping("/{id}/conductor")
    PedidoResponse asignar(@PathVariable String id, @RequestBody AsignarConductorRequest request) {
        PedidoId pedidoId = PedidoId.de(id);
        asignarConductor.asignar(new AsignarConductorCommand(pedidoId, request.conductor()));
        return PedidoResponse.desde(consultarPedido.consultar(pedidoId));
    }

    // Expone el caso de uso de entrega como endpoint HTTP sin contener reglas de negocio
    @PostMapping("/{id}/entrega")
    PedidoResponse entregar(@PathVariable String id) {
        PedidoId pedidoId = PedidoId.de(id);
        marcarEntregado.marcarEntregado(pedidoId);
        return PedidoResponse.desde(consultarPedido.consultar(pedidoId));
    }
}
```

</details>

```salida
$ curl -s -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","calle":"Calle 80 # 15-20","ciudad":"Bogotá","pesoKg":2}'
{"id":"edaea801-a2a6-4028-b673-a8cf5142019f","tarifa":9000}
$ curl -s -X PUT localhost:8080/pedidos/edaea801-a2a6-4028-b673-a8cf5142019f/conductor -H 'Content-Type: application/json' -d '{"conductor":"Carlos Ruiz"}'
{"id":"edaea801-a2a6-4028-b673-a8cf5142019f","cliente":"Ana Gómez","destino":"Calle 80 # 15-20, Bogotá","pesoKg":2,"tarifa":9000,"estado":"ASIGNADO","conductor":"Carlos Ruiz"}
$ curl -s -X POST localhost:8080/pedidos/edaea801-a2a6-4028-b673-a8cf5142019f/entrega
{"id":"edaea801-a2a6-4028-b673-a8cf5142019f","cliente":"Ana Gómez","destino":"Calle 80 # 15-20, Bogotá","pesoKg":2,"tarifa":9000,"estado":"ENTREGADO","conductor":"Carlos Ruiz"}
```

```salida
$ ./gradlew bootRun
2026-12-08T18:14:04.681-05:00  INFO 29941 --- [reparto] [nio-8080-exec-4] c.r.p.a.o.n.NotificadorEnConsola         : Aviso para Ana Gómez: Tu pedido fue entregado en Calle 80 # 15-20, Bogotá
```

La tercera petición dejó el pedido `ENTREGADO` y en la terminal de `bootRun` apareció el aviso. Lo escribió `NotificadorEnConsola`, el adaptador que `PedidoConfig` conectó al puerto.

#### Comprueba que funciona

1. Guarda los cinco archivos del ejemplo 1, reinicia, crea un pedido y asígnale conductor con el `curl -X PUT .../conductor`. Debes ver: `"estado":"ASIGNADO","conductor":"Carlos Ruiz"`.
2. Guarda los archivos del ejemplo 2, reinicia y repite los tres `curl`: crear, asignar y `POST .../entrega`. Debes ver: en la última respuesta `"estado":"ENTREGADO"` y, en la terminal de `bootRun`, `Aviso para Ana Gómez: Tu pedido fue entregado en Calle 80 # 15-20, Bogotá`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El servicio usa el puerto: asignar conductor y marcar entregado», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el `PUT` responde `404`, usaste el id de un pedido creado antes de reiniciar → crea uno nuevo y usa su id. Si el pedido queda `ENTREGADO` pero no sale el aviso, `marcarEntregado` del servicio no llama a `notificador.avisar(...)` después de guardar.

### Tema 3: Un adaptador HTTP con RestClient: NotificadorRestClient · Aplicación · 20 min

#### Explicación

**Qué es:** para mandar una carta usas la oficina de correos: le entregas el sobre con la dirección y ella lo lleva. **`RestClient`** es la oficina de correos de Spring: con él tu código hace peticiones HTTP (`post()`, `uri(...)`, `body(...)`, `retrieve()`) a otro servicio y convierte los objetos a JSON.

**Para qué sirve:** en producción, Reparto no escribe avisos en un log: los envía a un servicio de mensajes de la empresa por HTTP. `NotificadorRestClient` es el adaptador que habla con ese servicio; el resto de Reparto no cambia.

**Cómo se hace:** escribes `NotificadorRestClient` en `adapter.out.notificacion`, que implementa `Notificador` y recibe un `RestClient` por el constructor, con un record `MensajeSaliente` para el JSON; y en `PedidoConfig` lo entregas con `RestClient.create("http://localhost:9090")`.

#### Ejemplos

```animacion
cc15-restclient
```

**Ejemplo 1 · Un servicio de mensajes de prueba**

Para no depender de un servicio real, este programa de Python escucha en el puerto que le digas e imprime lo que recibe. Guárdalo fuera del proyecto, como `mensajes.py`, y déjalo corriendo en otra terminal.

`mensajes.py`

```python
# Servicio de mensajes de mentira para probar el adaptador RestClient: imprime lo que recibe.
import http.server, sys
class H(http.server.BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def leer(self):
        if self.headers.get('Transfer-Encoding') == 'chunked':
            datos = b''
            while True:
                n = int(self.rfile.readline().strip(), 16)
                if n == 0:
                    self.rfile.readline(); return datos
                datos += self.rfile.read(n); self.rfile.readline()
        return self.rfile.read(int(self.headers.get('Content-Length', 0)))
    def do_POST(self):
        cuerpo = self.leer().decode()
        print(f"{self.command} {self.path} {self.headers.get('Content-Type')} {cuerpo}", flush=True)
        self.send_response(202); self.send_header('Content-Length', '0'); self.end_headers()
    def log_message(self, *a): pass
http.server.HTTPServer(('127.0.0.1', int(sys.argv[1])), H).serve_forever()
```

```salida
$ python3 mensajes.py 9090
```

No imprime nada hasta que alguien le envíe un mensaje.

**Ejemplo 2 · El adaptador y su conexión**

Un archivo nuevo y `PedidoConfig.java` cambia: el `@Bean` del notificador ahora entrega el adaptador HTTP.

`src/main/java/co/reparto/pedidos/adapter/out/notificacion/NotificadorRestClient.java`

```java
package co.reparto.pedidos.adapter.out.notificacion;

import co.reparto.pedidos.application.port.out.Notificador;
import co.reparto.pedidos.domain.Pedido;
import org.springframework.web.client.RestClient;

/** Adaptador de salida: avisa por medio de un servicio de mensajes externo (HTTP). */
public class NotificadorRestClient implements Notificador {

    private final RestClient http;

    // Recibe RestClient ya configurado para poder sustituirlo en pruebas con MockRestServiceServer
    public NotificadorRestClient(RestClient http) {
        this.http = http;
    }

    @Override
    public void avisar(Pedido pedido, String mensaje) {
        // Traduce el objeto de dominio al contrato JSON que espera el servicio externo
        http.post()
                .uri("/mensajes")
                .body(new MensajeSaliente(pedido.cliente(), mensaje))
                .retrieve()
                .toBodilessEntity();
    }

    // Record privado del adaptador para no filtrar la estructura de Pedido hacia la API externa
    record MensajeSaliente(String destinatario, String texto) {
    }
}
```

`src/main/java/co/reparto/pedidos/config/PedidoConfig.java`

```java
package co.reparto.pedidos.config;

import co.reparto.pedidos.adapter.out.notificacion.NotificadorRestClient;
import co.reparto.pedidos.application.port.out.Notificador;
import co.reparto.pedidos.application.port.out.PedidoRepository;
import co.reparto.pedidos.application.service.PedidoService;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

/** Aquí se conectan los puertos con sus adaptadores. El dominio no sabe que Spring existe. */
@Configuration
class PedidoConfig {

    @Bean
    PedidoService pedidoService(PedidoRepository repositorio, Notificador notificador) {
        return new PedidoService(repositorio, notificador);
    }

    // Conecta el adaptador HTTP en lugar del de consola sin tocar PedidoService
    @Bean
    Notificador notificador() {
        return new NotificadorRestClient(RestClient.create("http://localhost:9090"));
    }
}
```

```salida
$ curl -s -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","calle":"Calle 80 # 15-20","ciudad":"Bogotá","pesoKg":2}'
{"id":"38dbfd0d-392e-48eb-9898-2bf6cfc001ae","tarifa":9000}
$ curl -s -X PUT localhost:8080/pedidos/38dbfd0d-392e-48eb-9898-2bf6cfc001ae/conductor -H 'Content-Type: application/json' -d '{"conductor":"Carlos Ruiz"}'
{"id":"38dbfd0d-392e-48eb-9898-2bf6cfc001ae","cliente":"Ana Gómez","destino":"Calle 80 # 15-20, Bogotá","pesoKg":2,"tarifa":9000,"estado":"ASIGNADO","conductor":"Carlos Ruiz"}
$ curl -s -X POST localhost:8080/pedidos/38dbfd0d-392e-48eb-9898-2bf6cfc001ae/entrega
{"id":"38dbfd0d-392e-48eb-9898-2bf6cfc001ae","cliente":"Ana Gómez","destino":"Calle 80 # 15-20, Bogotá","pesoKg":2,"tarifa":9000,"estado":"ENTREGADO","conductor":"Carlos Ruiz"}
```

Esto apareció en la terminal de `mensajes.py`:

```salida
$ python3 mensajes.py 9090
POST /mensajes application/json {"destinatario":"Ana Gómez","texto":"Tu pedido fue entregado en Calle 80 # 15-20, Bogotá"}
```

El aviso viajó por HTTP: `POST /mensajes` con un JSON que armó `RestClient` desde el record `MensajeSaliente`. `PedidoService` es el mismo del tema 2: llamó a `avisar` sin saber que ahora el aviso sale de la aplicación.

#### Comprueba que funciona

1. Guarda `mensajes.py` fuera del proyecto y, en una terminal aparte, ejecuta `python3 mensajes.py 9090`. Debes ver: que la terminal se queda esperando, sin imprimir nada.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Un adaptador HTTP con RestClient: NotificadorRestClient», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `python3` no se reconoce, en Windows usa `python mensajes.py 9090` o instala Python 3. Si la entrega responde `500`, `mensajes.py` no está corriendo o lo arrancaste con otro puerto → debe ser `9090`, el mismo de la URL del adaptador.

### Tema 4: Elegir el adaptador con @Bean y una propiedad · Aplicación · 15 min

#### Explicación

**Qué es:** un enchufe con un interruptor de dos posiciones. Una **propiedad** de configuración (`reparto.notificaciones.url`) es el interruptor, y un método **`@Bean`** que la lee con **`@Value`** decide qué adaptador conectar al puerto.

**Para qué sirve:** en tu computador quieres ver los avisos en la consola, sin levantar otro servicio; en producción, que salgan por HTTP. Escribir la URL dentro del código (como en el tema 3) obliga a cambiar código y recompilar para pasar de un lugar al otro.

**Cómo se hace:** el `@Bean notificador` recibe `@Value("${reparto.notificaciones.url:}") String url`; si está vacía devuelve `NotificadorEnConsola`, si no, `NotificadorRestClient`. La URL se da al arrancar con `--args`.

#### Ejemplos

```animacion
cc15-elegir-bean
```

**Ejemplo 1 · Sin la propiedad: consola**

Solo cambia `PedidoConfig.java`. Los dos puntos al final de `${reparto.notificaciones.url:}` dicen «si nadie la configura, usa un texto vacío».

`src/main/java/co/reparto/pedidos/config/PedidoConfig.java` <!-- v2 -->

```java
package co.reparto.pedidos.config;

import co.reparto.pedidos.adapter.out.notificacion.NotificadorEnConsola;
import co.reparto.pedidos.adapter.out.notificacion.NotificadorRestClient;
import co.reparto.pedidos.application.port.out.Notificador;
import co.reparto.pedidos.application.port.out.PedidoRepository;
import co.reparto.pedidos.application.service.PedidoService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

/** Aquí se conectan los puertos con sus adaptadores. El dominio no sabe que Spring existe. */
@Configuration
class PedidoConfig {

    @Bean
    PedidoService pedidoService(PedidoRepository repositorio, Notificador notificador) {
        return new PedidoService(repositorio, notificador);
    }

    // El sufijo ":" define texto vacío por defecto para elegir consola o HTTP sin recompilar
    @Bean
    Notificador notificador(@Value("${reparto.notificaciones.url:}") String url) {
        if (url.isBlank()) {
            return new NotificadorEnConsola();
        }
        return new NotificadorRestClient(RestClient.create(url));
    }
}
```

```salida
$ curl -s -X POST localhost:8080/pedidos/2bd5cba6-874f-4fc2-b58f-f3ba35235d44/entrega
{"id":"2bd5cba6-874f-4fc2-b58f-f3ba35235d44","cliente":"Ana Gómez","destino":"Calle 80 # 15-20, Bogotá","pesoKg":2,"tarifa":9000,"estado":"ENTREGADO","conductor":"Carlos Ruiz"}
```

```salida
$ ./gradlew bootRun
2026-12-08T18:14:26.627-05:00  INFO 30246 --- [reparto] [nio-8080-exec-3] c.r.p.a.o.n.NotificadorEnConsola         : Aviso para Ana Gómez: Tu pedido fue entregado en Calle 80 # 15-20, Bogotá
```

Sin la propiedad, el aviso sale en el log, como en el tema 2.

**Ejemplo 2 · Con la propiedad: HTTP**

Con `mensajes.py 9090` corriendo, arranca así:

```salida
$ ./gradlew bootRun --args='--reparto.notificaciones.url=http://localhost:9090'
2026-12-08T18:14:35.532-05:00  INFO 30358 --- [reparto] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T18:14:35.542-05:00  INFO 30358 --- [reparto] [           main] co.reparto.pedidos.RepartoApplication    : Started RepartoApplication in 4.197 seconds (process running for 4.641)
```

```salida
$ curl -s -X POST localhost:8080/pedidos/3259f7cf-b94e-4b03-bac1-f01866b3d7c7/entrega
{"id":"3259f7cf-b94e-4b03-bac1-f01866b3d7c7","cliente":"Ana Gómez","destino":"Calle 80 # 15-20, Bogotá","pesoKg":2,"tarifa":9000,"estado":"ENTREGADO","conductor":"Carlos Ruiz"}
```

```salida
$ python3 mensajes.py 9090
POST /mensajes application/json {"destinatario":"Ana Gómez","texto":"Tu pedido fue entregado en Calle 80 # 15-20, Bogotá"}
```

El mismo código, otro adaptador. En un servidor, la propiedad se pone en `application.properties` o en la variable de entorno `REPARTO_NOTIFICACIONES_URL`.

#### Comprueba que funciona

1. Con `mensajes.py 9090` corriendo, apaga y arranca con `./gradlew bootRun --args='--reparto.notificaciones.url=http://localhost:9090'`. Crea, asigna y entrega otro pedido. Debes ver: el mensaje `POST /mensajes application/json {...}` en la terminal de `mensajes.py` y ningún `Aviso para` en el log.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Elegir el adaptador con @Bean y una propiedad», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si en el paso 1 el aviso sigue saliendo en el log, la propiedad no llegó → revisa que el nombre sea exactamente `reparto.notificaciones.url` y que esté dentro de `--args='...'`. Si en el ejemplo 1 la aplicación no arranca, quitaste los dos puntos de `${reparto.notificaciones.url:}`.

### Tema 5: El error más común: el servicio de afuera está apagado · Aplicación · 15 min

#### Explicación

**Qué es:** mandas la carta y la oficina de correos está cerrada. Cuando `RestClient` no puede conectarse, lanza **`ResourceAccessException`** («I/O error on POST request»), y como nadie la atrapa, el controlador responde `500`.

**Para qué sirve:** un adaptador hacia afuera depende de algo que no controlas. Ver el error real te enseña dos cosas: dónde buscar la causa (el log de `bootRun`) y que el pedido ya quedó guardado antes del fallo, porque `marcarEntregado` guarda primero y avisa después.

**Cómo se hace:** lees la excepción en el log; confirmas con `GET` en qué estado quedó el pedido; arrancas el servicio de mensajes (o quitas la propiedad para usar la consola) y vuelves a probar.

#### Ejemplos

```animacion
cc15-servicio-caido
```

**Ejemplo 1 · Entregar con el servicio de mensajes apagado**

El código es el del tema 4, arrancado con la propiedad, pero sin `mensajes.py` corriendo:

```salida
$ curl -si -X POST localhost:8080/pedidos/b307d4ff-6eff-4bed-8072-877ee8546933/entrega
HTTP/1.1 500 
Content-Type: application/json
Transfer-Encoding: chunked
Date: Tue, 08 Dec 2026 23:14:48 GMT
Connection: close

{"timestamp":"2026-12-08T23:14:48.381Z","status":500,"error":"Internal Server Error","path":"/pedidos/b307d4ff-6eff-4bed-8072-877ee8546933/entrega"}
```

```salida
$ ./gradlew bootRun
2026-12-08T18:14:48.368-05:00 ERROR 30475 --- [reparto] [nio-8080-exec-4] o.a.c.c.C.[.[.[/].[dispatcherServlet]    : Servlet.service() for servlet [dispatcherServlet] in context with path [] threw exception [Request processing failed: org.springframework.web.client.ResourceAccessException: I/O error on POST request for "http://localhost:9090/mensajes": null] with root cause
java.nio.channels.ClosedChannelException
```

`ResourceAccessException: I/O error on POST request for "http://localhost:9090/mensajes"`: `RestClient` no pudo abrir la conexión (la causa de abajo, `ClosedChannelException`, viene del cliente HTTP de Java). En `localhost:9090` no había nadie escuchando.

**Ejemplo 2 · En qué estado quedó el pedido**

```salida
$ curl -s localhost:8080/pedidos/b307d4ff-6eff-4bed-8072-877ee8546933
{"id":"b307d4ff-6eff-4bed-8072-877ee8546933","cliente":"Ana Gómez","destino":"Calle 80 # 15-20, Bogotá","pesoKg":2,"tarifa":9000,"estado":"ENTREGADO","conductor":"Carlos Ruiz"}
```

El cliente recibió un `500`, pero el pedido quedó `ENTREGADO` y el aviso se perdió. La arquitectura no lo resuelve sola: es una decisión del negocio (reintentar, guardar el aviso para después). Lo que sí logra es que esa decisión se tome en un solo lugar: `PedidoService` o el adaptador, sin tocar el resto.

#### Comprueba que funciona

1. Arranca con `--args='--reparto.notificaciones.url=http://localhost:9090'` pero sin `mensajes.py` corriendo. Crea y asigna un pedido, y envía `curl -si -X POST .../entrega`. Debes ver: `HTTP/1.1 500` y, en la terminal de `bootRun`, `ResourceAccessException: I/O error on POST request for "http://localhost:9090/mensajes"`.
2. Consulta ese pedido con `curl -s localhost:8080/pedidos/` y su id. Debes ver: `"estado":"ENTREGADO"`. El cliente recibió un error, pero el pedido sí quedó entregado y el aviso se perdió.
3. Arranca `python3 mensajes.py 9090` y repite crear, asignar y entregar con un pedido nuevo. Debes ver: `"estado":"ENTREGADO"` y el `POST /mensajes` en la terminal de `mensajes.py`.

**Rompe y comprueba · 2 min:** arranca con `--reparto.notificaciones.url=http://localhost:9090` sin levantar `mensajes.py`, crea un pedido y asígnalo: responde bien porque asignar no avisa a nadie. Ahora pide `POST /pedidos/{id}/entrega`: responde `500`, pero el `GET` del pedido muestra `"estado":"ENTREGADO"`. El cambio se guardó y el aviso se perdió.

**Si no ves eso:** si en el paso 1 la entrega responde bien, `mensajes.py` seguía abierto en alguna terminal → ciérralo con Ctrl+C. Si en el paso 1 no aparece el `500` sino `422`, el pedido no tenía conductor: asígnalo antes de entregar.


## Autoevaluación del capítulo

```practica
id: cc15-restclient
pregunta: Para que el servicio llame a otro sistema por HTTP sin acoplarse, el adaptador de salida usa...
opciones:
- new URL().openConnection() a mano
- [x] Un cliente HTTP (RestClient) detrás de un puerto del dominio
- Una consulta SQL
- Un println
pista: El dominio solo conoce el puerto; el adaptador usa el cliente.
paso: El dominio define un puerto (p. ej. Notificador).
paso: El adaptador lo implementa con RestClient, aislando el detalle HTTP.
```

```practica
id: cc15-apagado
pregunta: Si el servicio externo al que notificamos está apagado, el diseño debe...
opciones:
- Caerse toda la aplicación
- [x] Manejar el fallo del adaptador sin romper las reglas del dominio
- Ignorar el error en silencio
- Reiniciar el servidor
pista: El fallo externo no debe tumbar el núcleo.
paso: La llamada externa puede fallar (servicio caído).
paso: El adaptador maneja ese error; el dominio sigue consistente.
```
