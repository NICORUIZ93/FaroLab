# Módulo 31: Proyecto final

**Objetivo:** terminar `reparto-api` con el flujo completo de un domicilio (crear, listar, asignar y entregar pedidos) con seguridad, persistencia en PostgreSQL, un evento al entregar y una prueba de punta a punta; ver `./gradlew test` en verde, recorrer todo el flujo con `bootRun` y `curl`, y correr la aplicación como imagen Docker.

**Punto de partida:** si vienes del capítulo 12, sigue con tu proyecto (los capítulos 13 a 30 usan proyectos o ejemplos aparte). Si empiezas aquí, descarga [`reparto-api-cap12.zip`](/starters/reparto-api-cap12.zip) (el proyecto al final del capítulo 12, compilado y comprobado), descomprímelo con `unzip reparto-api-cap12.zip -d ~` y entra con `cd ~/reparto-api`. Necesitas JDK 25 (capítulo 0, tema 1) y Docker abierto (capítulo 3).

**Para practicar:** el proyecto `reparto-api` del curso, con Docker corriendo (la base de datos de desarrollo y las pruebas lo usan). Cada ejemplo muestra los archivos completos que cambian. Ejecuta los comandos desde la carpeta del proyecto.

**Vienes de:** [Módulo 30: Pruebas de carga: k6, JMeter y Postman](/curso/spring-boot/30).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 10 min

#### Explicación

Desde el capítulo 6, `reparto-api` guarda pedidos y conductores en PostgreSQL (con Flyway y Docker Compose), protege sus endpoints con usuarios, roles y tokens JWT, y asigna conductores. Los capítulos 13 a 30 te mostraron herramientas para casos especiales (lotes, GraphQL, WebFlux…); el proyecto final no las necesita todas. Lo que falta es cerrar el flujo: **entregar** el pedido, avisar con un **evento**, probarlo de punta a punta y empaquetarlo en **Docker**. Lo nuevo va resaltado.

```mermaid
flowchart LR
    curl["curl con token"] --> ctrl["PedidoController<br/>PUT /entregar (nuevo)"]
    ctrl --> svc["PedidoService"]
    svc --> db[("PostgreSQL")]
    svc -->|"PedidoEntregado (nuevo)"| aviso["AvisoDeEntrega<br/>SMS (nuevo)"]
    prueba["FlujoCompletoTest (nuevo)"] -.-> ctrl
    svc --> img["imagen Docker (nuevo)"]
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class ctrl,aviso,prueba,img nuevo
```

#### Ejemplos

```animacion
sb18-donde-estamos
```

**Ejemplo 1 · El punto de partida: las pruebas en verde**

Antes de cambiar nada, ejecuta todas las pruebas del proyecto. Las que usan la base de datos arrancan un PostgreSQL con Testcontainers, así que Docker debe estar encendido.

```salida
$ ./gradlew test
RepartoApiApplicationTests > contextLoads() PASSED
ConductorControllerTest > listaLosConductores() PASSED
PedidoControllerTest > unPedidoQueNoExisteResponde404() PASSED
PedidoControllerTest > devuelveUnPedidoComoJson() PASSED
PedidoControllerTest > sinCredencialesResponde401() PASSED
PedidoControllerTest > unOperadorNoPuedeBorrarPedidos() PASSED
PedidoControllerTest > rechazaUnPedidoSinCliente() PASSED
PedidoControllerTest > unPedidoValidoLlegaAlServicio() PASSED
PedidoRepositoryTest > buscaPorEstadoYSumaElValor() PASSED
PedidoServiceTest > creaUnPedidoYLoEncuentraEnLaBase() PASSED
PedidoServiceTest > asignaUnConductor() PASSED
PedidoServiceTest > unPedidoQueNoExisteLanzaExcepcion() PASSED
PedidoTest > asignarPoneElConductorYCambiaElEstado() PASSED
PedidoTest > unPedidoNuevoQuedaCreadoYSinConductor() PASSED
PasswordEncoderTest > bcryptNoGuardaLaClaveYCadaHashEsDistinto() PASSED
BUILD SUCCESSFUL in 1m 42s
```

Quince pruebas en verde: el dominio, el controlador con seguridad, el repositorio, el servicio contra PostgreSQL y el cifrado de claves. Es la foto de antes; al final del capítulo serán diecinueve.

**Ejemplo 2 · Lo que ya hace la API**

Arranca con el perfil `dev` (crea dos pedidos de ejemplo) y, en otra terminal, pide un token y lista los pedidos:

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:13:58.036-05:00  INFO 18645 --- [reparto-api] [utReader-stderr] o.s.boot.docker.compose.core.DockerCli   :  Container reparto-api-postgres-1 Started 
2026-12-09T00:13:58.571-05:00  INFO 18645 --- [reparto-api] [utReader-stderr] o.s.boot.docker.compose.core.DockerCli   :  Container reparto-api-postgres-1 Healthy 
2026-12-09T00:14:09.230-05:00  INFO 18645 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 13.641 seconds (process running for 14.085)
```

```salida
$ TOKEN=$(curl -s -u admin:admin123 -X POST localhost:8080/token | python3 -c "import sys, json; print(json.load(sys.stdin)['token'])")
$ curl -s -H "Authorization: Bearer $TOKEN" localhost:8080/pedidos
[{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-09T00:14:09","conductor":null},{"id":2,"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000,"estado":"CREADO","creadoEn":"2026-12-09T00:14:09","conductor":null}]
```

Spring Boot levantó el contenedor de PostgreSQL con Docker Compose, aplicó las migraciones y arrancó. Los dos pedidos están en estado `CREADO`.

#### Comprueba que funciona

1. En otra terminal, pide el token y lista los pedidos como en el ejemplo 2. Debes ver: un JSON con `"id":1,"cliente":"Ana Gómez"` y `"id":2,"cliente":"Luis Peña"`, ambos con `"estado":"CREADO"`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si las pruebas fallan con un error de Docker o de `Testcontainers`, Docker está apagado → enciéndelo y repite. Si `curl` no responde nada, la aplicación aún no terminó de arrancar → espera la línea `Started` antes de pedir el token.

### Tema 2: Entregar un pedido · Aplicación · 20 min

#### Explicación

**Qué es:** el domiciliario solo puede marcar «entregado» un paquete que lleva en la moto. Entregar es una **transición de estado** con una regla: un pedido pasa a `ENTREGADO` solo si está `ASIGNADO`. Si no, se rechaza con **409 Conflict**: la petición es válida, pero choca con el estado actual.

**Para qué sirve:** sin la regla, alguien podría «entregar» un pedido que nadie ha recogido, o entregarlo dos veces, y los reportes de Reparto mentirían. Poniéndola dentro de `Pedido`, ningún controlador ni servicio se la puede saltar.

**Cómo se hace:** agregas el método `entregar()` a `Pedido` con su prueba, el método del servicio, el endpoint `PUT /pedidos/{id}/entregar` y, en `ManejadorDeErrores`, la traducción de `IllegalStateException` a un `ProblemDetail` con estado 409.

#### Ejemplos

```animacion
sb18-entregar
```

**Ejemplo 1 · La regla en el dominio, con su prueba**

`src/main/java/co/reparto/api/pedido/Pedido.java`

<details>
<summary>Red de seguridad: ver código completo (94 líneas)</summary>

```java
package co.reparto.api.pedido;

import co.reparto.api.conductor.Conductor;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

// Entidad JPA: encapsula estado y reglas de negocio del agregado
@Entity
@Table(name = "pedidos")
public class Pedido {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String cliente;

    private String direccion;

    private int valor;

    // Guarda el nombre del enum y no su índice para resistir reordenamientos
    @Enumerated(EnumType.STRING)
    private EstadoPedido estado;

    private LocalDateTime creadoEn;

    // Carga perezosa para evitar consultas extra de conductor si no se usa
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "conductor_id")
    private Conductor conductor;

    // Constructor sin argumentos exigido por JPA; protected impide usarlo fuera
    protected Pedido() {
    }

    public Pedido(String cliente, String direccion, int valor, LocalDateTime creadoEn) {
        this.cliente = cliente;
        this.direccion = direccion;
        this.valor = valor;
        this.estado = EstadoPedido.CREADO;
        this.creadoEn = creadoEn;
    }

    public Long getId() {
        return id;
    }

    public String getCliente() {
        return cliente;
    }

    public String getDireccion() {
        return direccion;
    }

    public int getValor() {
        return valor;
    }

    public EstadoPedido getEstado() {
        return estado;
    }

    public LocalDateTime getCreadoEn() {
        return creadoEn;
    }

    public Conductor getConductor() {
        return conductor;
    }

    public void asignar(Conductor conductor) {
        this.conductor = conductor;
        this.estado = EstadoPedido.ASIGNADO;
    }

    public void entregar() {
        // Invariante de dominio: protege la transición de estado dentro de la entidad
        if (estado != EstadoPedido.ASIGNADO) {
            throw new IllegalStateException("El pedido " + id + " está " + estado + " y solo se entrega si está ASIGNADO");
        }
        this.estado = EstadoPedido.ENTREGADO;
    }
}
```

</details>

`src/test/java/co/reparto/api/pedido/PedidoTest.java`

<details>
<summary>Red de seguridad: ver código completo (51 líneas)</summary>

```java
package co.reparto.api.pedido;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import co.reparto.api.conductor.Conductor;
import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;

class PedidoTest {

    private final LocalDateTime ahora = LocalDateTime.of(2026, 12, 8, 12, 30);

    @Test
    void unPedidoNuevoQuedaCreadoYSinConductor() {
        Pedido pedido = new Pedido("Ana Gómez", "Calle 80 # 15-20", 18000, ahora);

        assertThat(pedido.getEstado()).isEqualTo(EstadoPedido.CREADO);
        assertThat(pedido.getConductor()).isNull();
    }

    @Test
    void asignarPoneElConductorYCambiaElEstado() {
        Pedido pedido = new Pedido("Ana Gómez", "Calle 80 # 15-20", 18000, ahora);
        Conductor carlos = new Conductor("Carlos Rojas", "ABC123");

        pedido.asignar(carlos);

        assertThat(pedido.getEstado()).isEqualTo(EstadoPedido.ASIGNADO);
        assertThat(pedido.getConductor().getNombre()).isEqualTo("Carlos Rojas");
    }

    @Test
    void entregarUnPedidoAsignadoLoDejaEntregado() {
        Pedido pedido = new Pedido("Ana Gómez", "Calle 80 # 15-20", 18000, ahora);
        pedido.asignar(new Conductor("Carlos Rojas", "ABC123"));

        pedido.entregar();

        assertThat(pedido.getEstado()).isEqualTo(EstadoPedido.ENTREGADO);
    }

    @Test
    void noSeEntregaUnPedidoSinConductor() {
        Pedido pedido = new Pedido("Ana Gómez", "Calle 80 # 15-20", 18000, ahora);

        assertThatThrownBy(pedido::entregar)
                .isInstanceOf(IllegalStateException.class)
                .hasMessage("El pedido null está CREADO y solo se entrega si está ASIGNADO");
    }
}
```

</details>

```salida
$ ./gradlew test --tests co.reparto.api.pedido.PedidoTest
PedidoTest > asignarPoneElConductorYCambiaElEstado() PASSED
PedidoTest > entregarUnPedidoAsignadoLoDejaEntregado() PASSED
PedidoTest > unPedidoNuevoQuedaCreadoYSinConductor() PASSED
PedidoTest > noSeEntregaUnPedidoSinConductor() PASSED
BUILD SUCCESSFUL in 11s
```

Estas pruebas no necesitan Spring ni base de datos: corren en milisegundos. La segunda nueva comprueba el mensaje exacto (el `id` es `null` porque el pedido nunca se guardó).

**Ejemplo 2 · El endpoint y el error 409**

`src/main/java/co/reparto/api/pedido/PedidoService.java`

<details>
<summary>Red de seguridad: ver código completo (105 líneas)</summary>

```java
package co.reparto.api.pedido;

import co.reparto.api.conductor.Conductor;
import co.reparto.api.conductor.ConductorRepository;
import co.reparto.api.notificacion.Notificador;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
// Por defecto las lecturas omiten dirty checking para mayor rendimiento
@Transactional(readOnly = true)
public class PedidoService {

    private final PedidoRepository repositorio;
    private final ConductorRepository conductores;
    private final Notificador notificador;
    private final Clock reloj;

    public PedidoService(PedidoRepository repositorio, ConductorRepository conductores,
            // Desambigua qué implementación de Notificador inyectar
            @Qualifier("notificadorSms") Notificador notificador, Clock reloj) {
        this.repositorio = repositorio;
        this.conductores = conductores;
        this.notificador = notificador;
        this.reloj = reloj;
    }

    @Transactional
    public PedidoRespuesta crear(CrearPedidoRequest datos) {
        // Usa Clock inyectado para poder fijar el tiempo en las pruebas
        LocalDateTime ahora = LocalDateTime.now(reloj).truncatedTo(ChronoUnit.SECONDS);
        Pedido pedido = repositorio.save(new Pedido(datos.cliente(), datos.direccion(), datos.valor(), ahora));
        notificador.avisar(pedido.getCliente(), "recibimos tu pedido " + pedido.getId());
        return PedidoRespuesta.desde(pedido);
    }

    @Transactional
    public List<PedidoRespuesta> crearVarios(List<CrearPedidoRequest> lote) {
        return lote.stream()
                .map(this::crear)
                .toList();
    }

    @Transactional
    public PedidoRespuesta asignar(long id, long conductorId) {
        Pedido pedido = buscarEntidad(id);
        Conductor conductor = conductores.findById(conductorId)
                .orElseThrow(() -> new IllegalArgumentException("No existe el conductor " + conductorId));
        pedido.asignar(conductor);
        return PedidoRespuesta.desde(pedido);
    }

    // Sobrescribe readOnly = true para persistir el cambio de estado al hacer commit
    @Transactional
    public PedidoRespuesta entregar(long id) {
        Pedido pedido = buscarEntidad(id);
        pedido.entregar();
        return PedidoRespuesta.desde(pedido);
    }

    public List<PedidoRespuesta> listar() {
        return repositorio.findAll(Sort.by("id")).stream()
                .map(PedidoRespuesta::desde)
                .toList();
    }

    public Page<PedidoRespuesta> listarPagina(Pageable pagina) {
        return repositorio.findAll(pagina).map(PedidoRespuesta::desde);
    }

    public List<PedidoRespuesta> listarPorEstado(EstadoPedido estado) {
        return repositorio.findByEstadoOrderByIdAsc(estado).stream()
                .map(PedidoRespuesta::desde)
                .toList();
    }

    public TotalPorEstado totalPorEstado(EstadoPedido estado) {
        return new TotalPorEstado(estado, repositorio.sumarValorPorEstado(estado));
    }

    public PedidoRespuesta buscar(long id) {
        return PedidoRespuesta.desde(buscarEntidad(id));
    }

    @Transactional
    public void eliminar(long id) {
        if (!repositorio.existsById(id)) {
            throw new PedidoNoEncontradoException(id);
        }
        repositorio.deleteById(id);
    }

    private Pedido buscarEntidad(long id) {
        return repositorio.findById(id)
                .orElseThrow(() -> new PedidoNoEncontradoException(id));
    }
}
```

</details>

`src/main/java/co/reparto/api/pedido/PedidoController.java`

<details>
<summary>Red de seguridad: ver código completo (82 líneas)</summary>

```java
package co.reparto.api.pedido;

import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

// Expone recursos HTTP delegando toda regla de negocio al servicio
@RestController
@RequestMapping("/pedidos")
public class PedidoController {

    private final PedidoService servicio;

    public PedidoController(PedidoService servicio) {
        this.servicio = servicio;
    }

    @GetMapping
    public List<PedidoRespuesta> listar(@RequestParam(required = false) EstadoPedido estado) {
        if (estado == null) {
            return servicio.listar();
        }
        return servicio.listarPorEstado(estado);
    }

    @GetMapping("/pagina")
    public Page<PedidoRespuesta> pagina(Pageable pagina) {
        return servicio.listarPagina(pagina);
    }

    @GetMapping("/total")
    public TotalPorEstado total(@RequestParam EstadoPedido estado) {
        return servicio.totalPorEstado(estado);
    }

    @GetMapping("/{id}")
    public PedidoRespuesta buscar(@PathVariable long id) {
        return servicio.buscar(id);
    }

    @PostMapping
    public ResponseEntity<PedidoRespuesta> crear(@Valid @RequestBody CrearPedidoRequest datos) {
        PedidoRespuesta pedido = servicio.crear(datos);
        // Devuelve 201 Created con la cabecera Location del nuevo recurso
        return ResponseEntity.created(URI.create("/pedidos/" + pedido.id())).body(pedido);
    }

    @PostMapping("/lote")
    public List<PedidoRespuesta> crearVarios(@RequestBody List<CrearPedidoRequest> lote) {
        return servicio.crearVarios(lote);
    }

    @PutMapping("/{id}/conductor/{conductorId}")
    public PedidoRespuesta asignar(@PathVariable long id, @PathVariable long conductorId) {
        return servicio.asignar(id, conductorId);
    }

    // Endpoint de transición de estado; retorna 409 si la regla de dominio falla
    @PutMapping("/{id}/entregar")
    public PedidoRespuesta entregar(@PathVariable long id) {
        return servicio.entregar(id);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable long id) {
        servicio.eliminar(id);
        // Responde 204 sin cuerpo tras eliminar el recurso
        return ResponseEntity.noContent().build();
    }
}
```

</details>

`src/main/java/co/reparto/api/error/ManejadorDeErrores.java`

<details>
<summary>Red de seguridad: ver código completo (47 líneas)</summary>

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

// Centraliza traducción de excepciones a ProblemDetail RFC 9457
@RestControllerAdvice
public class ManejadorDeErrores extends ResponseEntityExceptionHandler {

    @ExceptionHandler(PedidoNoEncontradoException.class)
    public ProblemDetail pedidoNoEncontrado(PedidoNoEncontradoException error) {
        ProblemDetail problema = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, error.getMessage());
        problema.setTitle("Pedido no encontrado");
        return problema;
    }

    // Traduce violaciones de transición de estado a HTTP 409 Conflict
    @ExceptionHandler(IllegalStateException.class)
    public ProblemDetail estadoNoPermitido(IllegalStateException error) {
        ProblemDetail problema = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, error.getMessage());
        problema.setTitle("Cambio de estado no permitido");
        return problema;
    }

    // Enriquece los errores de Bean Validation con mapa campo -> mensaje
    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException error,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        Map<String, String> errores = new TreeMap<>();
        error.getFieldErrors().forEach(campo -> errores.put(campo.getField(), campo.getDefaultMessage()));
        ProblemDetail problema = error.getBody();
        problema.setDetail("Los datos del pedido no son válidos");
        problema.setProperty("errores", errores);
        return handleExceptionInternal(error, problema, headers, status, request);
    }
}
```

</details>

Con la aplicación corriendo y un conductor asignado al pedido 3 (el tema 5 muestra cómo crearlos), entrégalo dos veces:

```salida
$ curl -s -H "Authorization: Bearer $TOKEN" -X PUT localhost:8080/pedidos/3/entregar
{"id":3,"cliente":"Marta Ríos","direccion":"Avenida 68 # 22-31","valor":15000,"estado":"ENTREGADO","creadoEn":"2026-12-09T00:14:12","conductor":"Carlos Rojas"}
$ curl -s -H "Authorization: Bearer $TOKEN" -X PUT localhost:8080/pedidos/3/entregar
{"detail":"El pedido 3 está ENTREGADO y solo se entrega si está ASIGNADO","status":409,"title":"Cambio de estado no permitido"}
```

La primera vez pasa a `ENTREGADO`. La segunda, la regla de `Pedido` lanza la excepción y el manejador la convierte en 409 con el mensaje en `detail`.

#### Comprueba que funciona

1. Reinicia la aplicación y entrega un pedido asignado con `curl -X PUT .../pedidos/3/entregar`. Debes ver: `"estado":"ENTREGADO"`.
2. Repite la misma petición. Debes ver: `"status":409` y `"title":"Cambio de estado no permitido"`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Entregar un pedido», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el `PUT` responde 404 con cuerpo vacío o `No static resource`, la aplicación sigue con el código viejo → detenla con Ctrl+C y vuelve a ejecutar `bootRun`. Si la segunda entrega responde 500 en vez de 409, falta el método `estadoNoPermitido` en `ManejadorDeErrores`.

### Tema 3: El evento PedidoEntregado · Aplicación · 20 min

#### Explicación

**Qué es:** cuando el domiciliario entrega, suena una campana y quien necesite saberlo se entera (el cliente, la facturación). Un **evento de aplicación** es un record que el servicio publica con `ApplicationEventPublisher`; **@TransactionalEventListener** lo recibe solo si la transacción se confirmó.

**Para qué sirve:** `PedidoService` no tiene que saber a quién avisar. Y como el aviso espera al commit, en Reparto nunca se manda un SMS de «entregado» para una entrega que la base de datos deshizo.

**Cómo se hace:** creas el record `PedidoEntregado`, lo publicas en `entregar`, escribes el escuchador en el paquete `notificacion` y compruebas con `@RecordApplicationEvents` que el evento salió con los datos correctos.

#### Ejemplos

```animacion
sb18-evento
```

**Ejemplo 1 · Publicar y escuchar**

`src/main/java/co/reparto/api/pedido/PedidoEntregado.java`

```java
package co.reparto.api.pedido;

/** Evento: un pedido acaba de entregarse. */
public record PedidoEntregado(Long id, String cliente, String conductor) {
}
```

`src/main/java/co/reparto/api/pedido/PedidoService.java` <!-- sb18-550 -->

<details>
<summary>Red de seguridad: ver código completo (110 líneas)</summary>

```java
package co.reparto.api.pedido;

import co.reparto.api.conductor.Conductor;
import co.reparto.api.conductor.ConductorRepository;
import co.reparto.api.notificacion.Notificador;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
// Optimiza lecturas desactivando seguimiento de cambios en JPA
@Transactional(readOnly = true)
public class PedidoService {

    private final PedidoRepository repositorio;
    private final ConductorRepository conductores;
    private final Notificador notificador;
    private final Clock reloj;
    // Publica eventos de dominio sin acoplar PedidoService con notificadores
    private final ApplicationEventPublisher eventos;

    public PedidoService(PedidoRepository repositorio, ConductorRepository conductores,
            @Qualifier("notificadorSms") Notificador notificador, Clock reloj, ApplicationEventPublisher eventos) {
        this.repositorio = repositorio;
        this.conductores = conductores;
        this.notificador = notificador;
        this.reloj = reloj;
        this.eventos = eventos;
    }

    @Transactional
    public PedidoRespuesta crear(CrearPedidoRequest datos) {
        LocalDateTime ahora = LocalDateTime.now(reloj).truncatedTo(ChronoUnit.SECONDS);
        Pedido pedido = repositorio.save(new Pedido(datos.cliente(), datos.direccion(), datos.valor(), ahora));
        notificador.avisar(pedido.getCliente(), "recibimos tu pedido " + pedido.getId());
        return PedidoRespuesta.desde(pedido);
    }

    @Transactional
    public List<PedidoRespuesta> crearVarios(List<CrearPedidoRequest> lote) {
        return lote.stream()
                .map(this::crear)
                .toList();
    }

    @Transactional
    public PedidoRespuesta asignar(long id, long conductorId) {
        Pedido pedido = buscarEntidad(id);
        Conductor conductor = conductores.findById(conductorId)
                .orElseThrow(() -> new IllegalArgumentException("No existe el conductor " + conductorId));
        pedido.asignar(conductor);
        return PedidoRespuesta.desde(pedido);
    }

    @Transactional
    public PedidoRespuesta entregar(long id) {
        Pedido pedido = buscarEntidad(id);
        pedido.entregar();
        // Se entrega a listeners @TransactionalEventListener solo tras el commit
        eventos.publishEvent(new PedidoEntregado(pedido.getId(), pedido.getCliente(),
                pedido.getConductor().getNombre()));
        return PedidoRespuesta.desde(pedido);
    }

    public List<PedidoRespuesta> listar() {
        return repositorio.findAll(Sort.by("id")).stream()
                .map(PedidoRespuesta::desde)
                .toList();
    }

    public Page<PedidoRespuesta> listarPagina(Pageable pagina) {
        return repositorio.findAll(pagina).map(PedidoRespuesta::desde);
    }

    public List<PedidoRespuesta> listarPorEstado(EstadoPedido estado) {
        return repositorio.findByEstadoOrderByIdAsc(estado).stream()
                .map(PedidoRespuesta::desde)
                .toList();
    }

    public TotalPorEstado totalPorEstado(EstadoPedido estado) {
        return new TotalPorEstado(estado, repositorio.sumarValorPorEstado(estado));
    }

    public PedidoRespuesta buscar(long id) {
        return PedidoRespuesta.desde(buscarEntidad(id));
    }

    @Transactional
    public void eliminar(long id) {
        // Evita deleteById silencioso y garantiza respuesta 404 si no existe
        if (!repositorio.existsById(id)) {
            throw new PedidoNoEncontradoException(id);
        }
        repositorio.deleteById(id);
    }

    private Pedido buscarEntidad(long id) {
        return repositorio.findById(id)
                .orElseThrow(() -> new PedidoNoEncontradoException(id));
    }
}
```

</details>

`src/main/java/co/reparto/api/notificacion/AvisoDeEntrega.java`

```java
package co.reparto.api.notificacion;

import co.reparto.api.pedido.PedidoEntregado;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

// Escuchador desacoplado en el paquete notificacion
@Component
class AvisoDeEntrega {

    private final Notificador notificador;

    // Selecciona el canal SMS explícitamente entre los beans Notificador
    AvisoDeEntrega(@Qualifier("notificadorSms") Notificador notificador) {
        this.notificador = notificador;
    }

    // Solo envía el SMS si la transacción de entrega hizo commit exitosamente
    @TransactionalEventListener
    void alEntregar(PedidoEntregado evento) {
        notificador.avisar(evento.cliente(),
                "tu pedido " + evento.id() + " fue entregado por " + evento.conductor());
    }
}
```

Al entregar el pedido 3 (tema 5), el log de la aplicación muestra el SMS de creación y, después, el de entrega:

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:14:12.613-05:00  INFO 18645 --- [reparto-api] [nio-8080-exec-5] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Marta Ríos: recibimos tu pedido 3
2026-12-09T00:14:13.351-05:00  INFO 18645 --- [reparto-api] [nio-8080-exec-7] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Marta Ríos: tu pedido 3 fue entregado por Carlos Rojas
```

**Ejemplo 2 · Probar que el evento sale**

`@RecordApplicationEvents` guarda los eventos publicados durante cada prueba, y `ApplicationEvents` permite revisarlos:

`src/test/java/co/reparto/api/pedido/PedidoServiceTest.java`

<details>
<summary>Red de seguridad: ver código completo (71 líneas)</summary>

```java
package co.reparto.api.pedido;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import co.reparto.api.TestcontainersConfiguration;
import co.reparto.api.conductor.ConductorRespuesta;
import co.reparto.api.conductor.ConductorService;
import co.reparto.api.conductor.CrearConductorRequest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
@RecordApplicationEvents
class PedidoServiceTest {

    @Autowired
    private ApplicationEvents eventos;

    @Autowired
    private PedidoService pedidos;

    @Autowired
    private ConductorService conductores;

    @Test
    void creaUnPedidoYLoEncuentraEnLaBase() {
        PedidoRespuesta creado = pedidos.crear(new CrearPedidoRequest("Ana Gómez", "Calle 80 # 15-20", 18000));

        PedidoRespuesta leido = pedidos.buscar(creado.id());

        assertThat(leido.cliente()).isEqualTo("Ana Gómez");
        assertThat(leido.estado()).isEqualTo(EstadoPedido.CREADO);
    }

    @Test
    void asignaUnConductor() {
        PedidoRespuesta creado = pedidos.crear(new CrearPedidoRequest("Luis Peña", "Carrera 7 # 72-10", 25000));
        ConductorRespuesta carlos = conductores.crear(new CrearConductorRequest("Carlos Rojas", "ABC123"));

        PedidoRespuesta asignado = pedidos.asignar(creado.id(), carlos.id());

        assertThat(asignado.estado()).isEqualTo(EstadoPedido.ASIGNADO);
        assertThat(asignado.conductor()).isEqualTo("Carlos Rojas");
    }

    @Test
    void unPedidoQueNoExisteLanzaExcepcion() {
        assertThatThrownBy(() -> pedidos.buscar(999))
                .isInstanceOf(PedidoNoEncontradoException.class)
                .hasMessage("No existe el pedido 999");
    }

    @Test
    void entregarPublicaPedidoEntregado() {
        PedidoRespuesta creado = pedidos.crear(new CrearPedidoRequest("Marta Ríos", "Avenida 68 # 22-31", 15000));
        ConductorRespuesta lucia = conductores.crear(new CrearConductorRequest("Lucía Mora", "XYZ789"));
        pedidos.asignar(creado.id(), lucia.id());

        PedidoRespuesta entregado = pedidos.entregar(creado.id());

        assertThat(entregado.estado()).isEqualTo(EstadoPedido.ENTREGADO);
        assertThat(eventos.stream(PedidoEntregado.class))
                .containsExactly(new PedidoEntregado(creado.id(), "Marta Ríos", "Lucía Mora"));
    }
}
```

</details>

```salida
$ ./gradlew test
PedidoServiceTest > entregarPublicaPedidoEntregado() PASSED
PedidoServiceTest > creaUnPedidoYLoEncuentraEnLaBase() PASSED
PedidoServiceTest > asignaUnConductor() PASSED
PedidoServiceTest > unPedidoQueNoExisteLanzaExcepcion() PASSED
BUILD SUCCESSFUL in 56s
```

`containsExactly` comprueba que hubo un solo `PedidoEntregado` y que trae el id, el cliente y el conductor correctos (los records se comparan por sus valores).

#### Comprueba que funciona

1. Ejecuta `./gradlew test` con Docker encendido. Debes ver: `PedidoServiceTest > entregarPublicaPedidoEntregado() PASSED`.
2. **Rompe y comprueba · 2 min:** quita temporalmente `@Qualifier("notificadorSms")` del constructor de `AvisoDeEntrega.java` y ejecuta `./gradlew test --tests co.reparto.api.pedido.PedidoServiceTest`: pasa igual, porque `NotificadorCorreo` es `@Primary` y el aviso de entrega saldría por correo en vez de SMS sin que nada falle. Quita también `@Primary` de `NotificadorCorreo.java` y vuelve a ejecutar: ahora el arranque falla con `NoUniqueBeanDefinitionException`. Restaura las dos anotaciones.

**Si no ves eso:** si la entrega responde bien pero no aparece el SMS, a `AvisoDeEntrega` le falta `@Component` o está fuera de `co.reparto.api` → revisa la anotación y el paquete. Si la prueba falla con `No qualifying bean of type 'ApplicationEvents'`, falta `@RecordApplicationEvents` sobre la clase.

### Tema 4: La prueba de punta a punta · Integración · 25 min

#### Explicación

**Qué es:** el ensayo general antes del estreno: todo el elenco, en el escenario real. Una **prueba de punta a punta** (end-to-end) arranca la aplicación completa en un puerto libre (`RANDOM_PORT`), con PostgreSQL de verdad en Testcontainers, y le habla por HTTP como lo haría un cliente.

**Para qué sirve:** las pruebas de cada pieza no detectan que la seguridad bloquee un endpoint nuevo o que el JSON cambie de forma. Esta recorre el flujo de Reparto (token, conductor, pedido, asignar, entregar dos veces) y falla si cualquier eslabón se rompe.

**Cómo se hace:** anotas la clase con `@SpringBootTest(webEnvironment = RANDOM_PORT)` y la configuración de Testcontainers, recibes el puerto con `@LocalServerPort` y usas `RestClient` con el token en cada petición.

#### Ejemplos

```animacion
sb18-punta-a-punta
```

**Ejemplo 1 · El flujo completo en una prueba**

`defaultStatusHandler` evita que `RestClient` lance una excepción con el 409, para poder revisar el código de estado.

`src/test/java/co/reparto/api/flujo/FlujoCompletoTest.java`

<details>
<summary>Red de seguridad: ver código completo (54 líneas)</summary>

```java
package co.reparto.api.flujo;

import static org.assertj.core.api.Assertions.assertThat;

import co.reparto.api.TestcontainersConfiguration;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.web.client.RestClient;

/** Prueba de punta a punta: servidor real en un puerto libre, PostgreSQL en Testcontainers y HTTP de verdad. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(TestcontainersConfiguration.class)
class FlujoCompletoTest {

    @LocalServerPort
    private int puerto;

    @Test
    void crearAsignarYEntregarUnPedido() {
        RestClient sinToken = RestClient.create("http://localhost:" + puerto);
        Map<?, ?> token = sinToken.post().uri("/token")
                .headers(h -> h.setBasicAuth("admin", "admin123"))
                .retrieve().body(Map.class);
        RestClient api = RestClient.builder()
                .baseUrl("http://localhost:" + puerto)
                .defaultHeaders(h -> h.setBearerAuth((String) token.get("token")))
                .defaultStatusHandler(HttpStatusCode::isError, (peticion, respuesta) -> { })
                .build();

        Map<?, ?> conductor = api.post().uri("/conductores").contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("nombre", "Carlos Rojas", "placa", "ABC123"))
                .retrieve().body(Map.class);
        Map<?, ?> pedido = api.post().uri("/pedidos").contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("cliente", "Ana Gómez", "direccion", "Calle 80 # 15-20", "valor", 18000))
                .retrieve().body(Map.class);
        Object id = pedido.get("id");

        Map<?, ?> asignado = api.put().uri("/pedidos/{id}/conductor/{c}", id, conductor.get("id"))
                .retrieve().body(Map.class);
        Map<?, ?> entregado = api.put().uri("/pedidos/{id}/entregar", id).retrieve().body(Map.class);
        var otraVez = api.put().uri("/pedidos/{id}/entregar", id).retrieve().toEntity(Map.class);

        assertThat(pedido.get("estado")).isEqualTo("CREADO");
        assertThat(asignado.get("estado")).isEqualTo("ASIGNADO");
        assertThat(entregado.get("estado")).isEqualTo("ENTREGADO");
        assertThat(entregado.get("conductor")).isEqualTo("Carlos Rojas");
        assertThat(otraVez.getStatusCode().value()).isEqualTo(409);
    }
}
```

</details>

```salida
$ ./gradlew test --tests co.reparto.api.flujo.FlujoCompletoTest
FlujoCompletoTest > crearAsignarYEntregarUnPedido() PASSED
BUILD SUCCESSFUL in 56s
```

**Ejemplo 2 · Toda la suite en verde**

```salida
$ ./gradlew test
RepartoApiApplicationTests > contextLoads() PASSED
ConductorControllerTest > listaLosConductores() PASSED
FlujoCompletoTest > crearAsignarYEntregarUnPedido() PASSED
PedidoControllerTest > unPedidoQueNoExisteResponde404() PASSED
PedidoControllerTest > devuelveUnPedidoComoJson() PASSED
PedidoControllerTest > sinCredencialesResponde401() PASSED
PedidoControllerTest > unOperadorNoPuedeBorrarPedidos() PASSED
PedidoControllerTest > rechazaUnPedidoSinCliente() PASSED
PedidoControllerTest > unPedidoValidoLlegaAlServicio() PASSED
PedidoRepositoryTest > buscaPorEstadoYSumaElValor() PASSED
PedidoServiceTest > entregarPublicaPedidoEntregado() PASSED
PedidoServiceTest > creaUnPedidoYLoEncuentraEnLaBase() PASSED
PedidoServiceTest > asignaUnConductor() PASSED
PedidoServiceTest > unPedidoQueNoExisteLanzaExcepcion() PASSED
PedidoTest > asignarPoneElConductorYCambiaElEstado() PASSED
PedidoTest > entregarUnPedidoAsignadoLoDejaEntregado() PASSED
PedidoTest > unPedidoNuevoQuedaCreadoYSinConductor() PASSED
PedidoTest > noSeEntregaUnPedidoSinConductor() PASSED
PasswordEncoderTest > bcryptNoGuardaLaClaveYCadaHashEsDistinto() PASSED
BUILD SUCCESSFUL in 56s
```

Diecinueve pruebas: las quince del principio, dos del dominio, una del evento y la de punta a punta. Es la red de seguridad del proyecto final.

#### Comprueba que funciona

1. Comenta en `Pedido.entregar()` la línea `throw new IllegalStateException(...)` y vuelve a ejecutar la prueba de punta a punta. Debes ver: `FAILED` en `crearAsignarYEntregarUnPedido()`, porque la segunda entrega ya no da 409. Quita el comentario y debe volver a `PASSED`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «La prueba de punta a punta», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si falla con `401` al crear el conductor, el usuario del token no es `admin` (solo ADMIN crea conductores) → usa `admin`/`admin123`. Si tarda mucho y falla al conectar con Docker, Docker está apagado o sin la imagen `postgres:17-alpine` → enciéndelo; la primera vez la descarga.

### Tema 5: Todo el flujo con bootRun y curl · Integración · 20 min

#### Explicación

**Qué es:** después del ensayo, la función con público: tú haces de cliente con `curl`. Es el **recorrido manual** del flujo: pedir un token, crear un conductor, crear un pedido, asignarlo, entregarlo y consultar el resultado.

**Para qué sirve:** ver con tus ojos cada respuesta JSON y cada línea del log ayuda a entender el sistema completo de Reparto, y es lo que harás cuando algo falle en producción y quieras reproducirlo.

**Cómo se hace:** arrancas con el perfil `dev`, guardas el token en la variable `TOKEN` y mandas cada petición con `Authorization: Bearer $TOKEN`. El conductor lo crea `admin`, porque solo ADMIN puede hacerlo.

#### Ejemplos

```animacion
sb18-flujo-curl
```

**Ejemplo 1 · Token, conductor y pedido**

Con `./gradlew bootRun --args='--spring.profiles.active=dev'` corriendo:

```salida
$ TOKEN=$(curl -s -u admin:admin123 -X POST localhost:8080/token | python3 -c "import sys, json; print(json.load(sys.stdin)['token'])")
$ curl -s -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d '{"nombre":"Carlos Rojas","placa":"ABC123"}' localhost:8080/conductores
{"id":1,"nombre":"Carlos Rojas","placa":"ABC123","pedidos":[]}
$ curl -s -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d '{"cliente":"Marta Ríos","direccion":"Avenida 68 # 22-31","valor":15000}' localhost:8080/pedidos
{"id":3,"cliente":"Marta Ríos","direccion":"Avenida 68 # 22-31","valor":15000,"estado":"CREADO","creadoEn":"2026-12-09T00:14:12","conductor":null}
```

El conductor recibe el id 1 y el pedido el 3 (el perfil `dev` ya había creado el 1 y el 2).

**Ejemplo 2 · Asignar, entregar y consultar**

```salida
$ curl -s -H "Authorization: Bearer $TOKEN" -X PUT localhost:8080/pedidos/3/conductor/1
{"id":3,"cliente":"Marta Ríos","direccion":"Avenida 68 # 22-31","valor":15000,"estado":"ASIGNADO","creadoEn":"2026-12-09T00:14:12","conductor":"Carlos Rojas"}
$ curl -s -H "Authorization: Bearer $TOKEN" -X PUT localhost:8080/pedidos/3/entregar
{"id":3,"cliente":"Marta Ríos","direccion":"Avenida 68 # 22-31","valor":15000,"estado":"ENTREGADO","creadoEn":"2026-12-09T00:14:12","conductor":"Carlos Rojas"}
$ curl -s -H "Authorization: Bearer $TOKEN" -X PUT localhost:8080/pedidos/3/entregar
{"detail":"El pedido 3 está ENTREGADO y solo se entrega si está ASIGNADO","status":409,"title":"Cambio de estado no permitido"}
$ curl -s -H "Authorization: Bearer $TOKEN" 'localhost:8080/pedidos?estado=ENTREGADO'
[{"id":3,"cliente":"Marta Ríos","direccion":"Avenida 68 # 22-31","valor":15000,"estado":"ENTREGADO","creadoEn":"2026-12-09T00:14:12","conductor":"Carlos Rojas"}]
```

Y el log de la aplicación cuenta lo mismo desde adentro:

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:14:12.613-05:00  INFO 18645 --- [reparto-api] [nio-8080-exec-5] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Marta Ríos: recibimos tu pedido 3
2026-12-09T00:14:13.351-05:00  INFO 18645 --- [reparto-api] [nio-8080-exec-7] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Marta Ríos: tu pedido 3 fue entregado por Carlos Rojas
```

El pedido 3 recorrió `CREADO` → `ASIGNADO` → `ENTREGADO`, la segunda entrega fue rechazada y el cliente recibió dos avisos.

#### Comprueba que funciona

1. Crea el pedido de Marta Ríos y asígnale el conductor con `PUT /pedidos/3/conductor/1`. Debes ver: `"estado":"ASIGNADO"` y `"conductor":"Carlos Rojas"`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Todo el flujo con bootRun y curl», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si los ids son otros, la base ya tenía datos de una ejecución anterior → usa los ids que te devolvió cada respuesta. Si una petición responde 401, el token venció (dura una hora) o la variable `TOKEN` está vacía porque se pidió en otra terminal → vuelve a pedirlo en la misma terminal.

### Tema 6: La imagen Docker del proyecto · Integración · 25 min

#### Explicación

**Qué es:** mandar la aplicación en un contenedor sellado que funciona igual en cualquier servidor. La **imagen Docker** de `reparto-api` lleva Java 25 y el jar por capas (capítulo 22). PostgreSQL, Redis, RabbitMQ y Kafka van en otros contenedores, y una **red de Docker** los conecta por nombre.

**Para qué sirve:** en producción no hay `bootRun` ni Docker Compose de desarrollo (esa dependencia es `developmentOnly` y no entra al jar). La aplicación recibe la dirección de cada servicio con variables de entorno, como los secretos del capítulo 21.

**Cómo se hace:** construyes el jar y la imagen, describes los cinco contenedores en `despliegue.yaml` y los arrancas con un solo comando. Docker Compose crea la red. Después pruebas con `curl`.

#### Ejemplos

```animacion
sb18-docker
```

**Ejemplo 1 · Construir la imagen**

El mismo `Dockerfile` por capas del capítulo 22, en la raíz del proyecto:

`Dockerfile`

```dockerfile
FROM eclipse-temurin:25-jre AS builder
WORKDIR /builder
COPY build/libs/reparto-api-0.0.1-SNAPSHOT.jar application.jar
RUN java -Djarmode=tools -jar application.jar extract --layers --destination extracted

FROM eclipse-temurin:25-jre
WORKDIR /application
COPY --from=builder /builder/extracted/dependencies/ ./
COPY --from=builder /builder/extracted/spring-boot-loader/ ./
COPY --from=builder /builder/extracted/snapshot-dependencies/ ./
COPY --from=builder /builder/extracted/application/ ./
ENTRYPOINT ["java", "-jar", "application.jar"]
```

Construye el jar con `./gradlew bootJar` y después la imagen:

```salida
$ docker build --progress=plain -t reparto-api:final .
#4 [builder 1/4] FROM docker.io/library/eclipse-temurin:25-jre
#5 [stage-1 2/6] WORKDIR /application
#7 [builder 2/4] WORKDIR /builder
#8 [builder 3/4] COPY build/libs/reparto-api-0.0.1-SNAPSHOT.jar application.jar
#9 [builder 4/4] RUN java -Djarmode=tools -jar application.jar extract --layers --destination extracted
#10 [stage-1 3/6] COPY --from=builder /builder/extracted/dependencies/ ./
#11 [stage-1 4/6] COPY --from=builder /builder/extracted/spring-boot-loader/ ./
#12 [stage-1 5/6] COPY --from=builder /builder/extracted/snapshot-dependencies/ ./
#13 [stage-1 6/6] COPY --from=builder /builder/extracted/application/ ./
#14 naming to docker.io/library/reparto-api:final done
```

**Ejemplo 2 · La aplicación y sus servicios en la misma red**

`reparto-api` usa cuatro servicios: PostgreSQL (capítulo 3), Redis (capítulo 9), RabbitMQ (capítulo 11) y Kafka (capítulo 12). Se describen todos en un archivo aparte, para no mezclarlo con el `compose.yaml` de desarrollo:

`despliegue.yaml`

<details>
<summary>Red de seguridad: ver código completo (49 líneas)</summary>

```yaml
name: reparto
services:
  reparto-db:
    image: postgres:17-alpine
    container_name: reparto-db
    environment: { POSTGRES_DB: reparto, POSTGRES_USER: reparto, POSTGRES_PASSWORD: reparto }
    # La aplicación solo arranca cuando la base ya acepta conexiones
    healthcheck: { test: ["CMD-SHELL", "pg_isready -U reparto"], interval: 2s, retries: 30 }

  redis:
    image: redis:8-alpine

  rabbitmq:
    image: rabbitmq:4-management-alpine
    environment: { RABBITMQ_DEFAULT_USER: reparto, RABBITMQ_DEFAULT_PASS: secret }
    healthcheck: { test: ["CMD", "rabbitmq-diagnostics", "-q", "check_port_connectivity"], interval: 5s, timeout: 10s, retries: 30 }

  kafka:
    image: apache/kafka:4.1.1
    environment:
      KAFKA_NODE_ID: 1
      KAFKA_PROCESS_ROLES: broker,controller
      KAFKA_LISTENERS: PLAINTEXT://:9092,CONTROLLER://:9093
      # En desarrollo anunciaba localhost:9092; aquí los clientes están en otros contenedores
      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://kafka:9092
      KAFKA_CONTROLLER_LISTENER_NAMES: CONTROLLER
      KAFKA_LISTENER_SECURITY_PROTOCOL_MAP: CONTROLLER:PLAINTEXT,PLAINTEXT:PLAINTEXT
      KAFKA_CONTROLLER_QUORUM_VOTERS: 1@localhost:9093
      KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 1

  reparto-api:
    image: reparto-api:final
    container_name: reparto-api
    ports: ["8080:8080"]
    environment:
      # El nombre de cada servicio es su dirección dentro de la red
      SPRING_DATASOURCE_URL: jdbc:postgresql://reparto-db:5432/reparto
      SPRING_DATASOURCE_USERNAME: reparto
      SPRING_DATASOURCE_PASSWORD: reparto
      SPRING_DATA_REDIS_HOST: redis
      SPRING_RABBITMQ_HOST: rabbitmq
      SPRING_RABBITMQ_USERNAME: reparto
      SPRING_RABBITMQ_PASSWORD: secret
      SPRING_KAFKA_BOOTSTRAP_SERVERS: kafka:9092
    depends_on:
      reparto-db: { condition: service_healthy }
      rabbitmq: { condition: service_healthy }
      kafka: { condition: service_started }
      redis: { condition: service_started }
```

</details>

**Lo nuevo de este archivo:**
- `container_name`: fija el nombre del contenedor; así `docker logs reparto-api` siempre lo encuentra.
- `healthcheck` y `depends_on`: la aplicación espera a que la base y RabbitMQ respondan.
- `KAFKA_ADVERTISED_LISTENERS`: la dirección que Kafka les da a sus clientes. Con `localhost`, la aplicación se buscaría a sí misma. Al escribir una variable de Kafka se pierden sus valores de fábrica, por eso están las demás.

Detén el `bootRun` y sus contenedores (`docker compose stop`), y arranca:

```salida
$ docker compose -f despliegue.yaml up -d
 Container reparto-kafka-1 Started 
 Container reparto-db Started 
 Container reparto-rabbitmq-1 Started 
 Container reparto-redis-1 Started 
 Container reparto-api Started 

$ docker logs reparto-api 2>&1 | grep -E 'Migrating|Successfully applied|Started'
2026-12-26T17:24:42.298Z  INFO [sin-solicitud] 1 --- [reparto-api] [           main] o.f.core.internal.command.DbMigrate      : Migrating schema "public" to version "1 - crear pedidos"
2026-12-26T17:24:42.317Z  INFO [sin-solicitud] 1 --- [reparto-api] [           main] o.f.core.internal.command.DbMigrate      : Migrating schema "public" to version "2 - indice estado"
2026-12-26T17:24:42.335Z  INFO [sin-solicitud] 1 --- [reparto-api] [           main] o.f.core.internal.command.DbMigrate      : Migrating schema "public" to version "3 - crear conductores"
2026-12-26T17:24:42.357Z  INFO [sin-solicitud] 1 --- [reparto-api] [           main] o.f.core.internal.command.DbMigrate      : Migrating schema "public" to version "4 - crear facturas"
2026-12-26T17:24:42.373Z  INFO [sin-solicitud] 1 --- [reparto-api] [           main] o.f.core.internal.command.DbMigrate      : Migrating schema "public" to version "5 - factura unica por pedido"
2026-12-26T17:24:42.389Z  INFO [sin-solicitud] 1 --- [reparto-api] [           main] o.f.core.internal.command.DbMigrate      : Migrating schema "public" to version "6 - crear outbox"
2026-12-26T17:24:42.411Z  INFO [sin-solicitud] 1 --- [reparto-api] [           main] o.f.core.internal.command.DbMigrate      : Successfully applied 6 migrations to schema "public", now at version v6 (execution time 00:00.045s)
2026-12-26T17:24:49.216Z  INFO [sin-solicitud] 1 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 12.006 seconds (process running for 12.418)

$ TOKEN=$(curl -s -u operador:operador123 -X POST localhost:8080/token | python3 -c "import sys, json; print(json.load(sys.stdin)['token'])")
$ curl -s -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}' localhost:8080/pedidos
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-26T12:24:51","conductor":null}
$ curl -s -H "Authorization: Bearer $TOKEN" localhost:8080/pedidos
[{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-26T12:24:51","conductor":null}]
```

Flyway aplicó las seis migraciones en la base nueva y la API respondió con el usuario `operador`. Dentro de la red, cada servicio se llama como en el archivo: `reparto-db`, `redis`, `rabbitmq`, `kafka`. Al terminar, bórralos con `docker compose -f despliegue.yaml down`. Las claves están a la vista porque es una práctica; en un servidor van en variables de entorno, como en el capítulo 21.

#### Comprueba que funciona

1. Ejecuta `./gradlew bootJar` y `docker build --progress=plain -t reparto-api:final .`. Debes ver al final: `naming to docker.io/library/reparto-api:final done`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «La imagen Docker del proyecto», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `docker build` dice que no encuentra `build/libs/reparto-api-0.0.1-SNAPSHOT.jar`, faltó `./gradlew bootJar`. Si `docker compose` dice que el puerto 8080 ya está en uso, detén el `bootRun` que dejaste corriendo. Si la aplicación no arranca, mira el tema 7.

### Tema 7: El error más común: la aplicación en Docker no encuentra la base de datos · Integración · 15 min

#### Explicación

**Qué es:** mudarte y seguir dando la dirección de la casa vieja. Con `bootRun`, Docker Compose le decía a Spring dónde estaba PostgreSQL. Dentro del contenedor esa ayuda no existe y, además, **localhost** es el propio contenedor, no tu computador.

**Para qué sirve reconocerlo:** es el primer error de casi todos al llevar Reparto a Docker. Aparece de dos formas: sin URL, **Failed to configure a DataSource**; con `localhost`, **Connection to localhost:5432 refused**.

**Cómo se hace:** provocas los dos errores arrancando la imagen sin datos de conexión y luego con `localhost`, y los arreglas con la red de Docker y el nombre del contenedor de la base, como en el tema 6.

#### Ejemplos

```animacion
sb18-error-docker
```

**Ejemplo 1 · Sin datos de conexión**

```salida
$ docker run --name rapi-err reparto-api:final
APPLICATION FAILED TO START
***************************
Description:
Failed to configure a DataSource: 'url' attribute is not specified and no embedded datasource could be configured.
Reason: Failed to determine a suitable driver class
```

El jar no trae `spring-boot-docker-compose` (es `developmentOnly`), así que nadie le dijo a Spring cuál es la URL de la base.

**Ejemplo 2 · Con localhost**

```salida
$ docker run --name rapi-err2 -e SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/reparto -e SPRING_DATASOURCE_USERNAME=reparto -e SPRING_DATASOURCE_PASSWORD=reparto reparto-api:final
Message    : Connection to localhost:5432 refused. Check that the hostname and port are correct and that the postmaster is accepting TCP/IP connections.
Caused by: org.postgresql.util.PSQLException: Connection to localhost:5432 refused. Check that the hostname and port are correct and that the postmaster is accepting TCP/IP connections.
```

Ahora sí hay URL, pero `localhost` dentro del contenedor es el contenedor mismo, donde no hay ningún PostgreSQL. Flyway es el primero en intentar conectarse y falla.

**Ejemplo 3 · El arreglo**

La URL usa el nombre del contenedor de la base, `reparto-db`, y todos los contenedores están en la misma red: es el `despliegue.yaml` del tema 6.

```salida
$ docker logs reparto-api 2>&1 | grep -E 'Migrating|Successfully applied|Started'
2026-12-26T17:24:42.298Z  INFO [sin-solicitud] 1 --- [reparto-api] [           main] o.f.core.internal.command.DbMigrate      : Migrating schema "public" to version "1 - crear pedidos"
2026-12-26T17:24:42.317Z  INFO [sin-solicitud] 1 --- [reparto-api] [           main] o.f.core.internal.command.DbMigrate      : Migrating schema "public" to version "2 - indice estado"
2026-12-26T17:24:42.335Z  INFO [sin-solicitud] 1 --- [reparto-api] [           main] o.f.core.internal.command.DbMigrate      : Migrating schema "public" to version "3 - crear conductores"
2026-12-26T17:24:42.357Z  INFO [sin-solicitud] 1 --- [reparto-api] [           main] o.f.core.internal.command.DbMigrate      : Migrating schema "public" to version "4 - crear facturas"
2026-12-26T17:24:42.373Z  INFO [sin-solicitud] 1 --- [reparto-api] [           main] o.f.core.internal.command.DbMigrate      : Migrating schema "public" to version "5 - factura unica por pedido"
2026-12-26T17:24:42.389Z  INFO [sin-solicitud] 1 --- [reparto-api] [           main] o.f.core.internal.command.DbMigrate      : Migrating schema "public" to version "6 - crear outbox"
2026-12-26T17:24:42.411Z  INFO [sin-solicitud] 1 --- [reparto-api] [           main] o.f.core.internal.command.DbMigrate      : Successfully applied 6 migrations to schema "public", now at version v6 (execution time 00:00.045s)
2026-12-26T17:24:49.216Z  INFO [sin-solicitud] 1 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 12.006 seconds (process running for 12.418)
```

Con eso termina el proyecto final: `reparto-api` crea, asigna y entrega pedidos con seguridad, persistencia y eventos, tiene diecinueve pruebas en verde y corre en Docker.

#### Comprueba que funciona

1. Arráncala con `docker compose -f despliegue.yaml up -d`, que usa `jdbc:postgresql://reparto-db:5432/reparto`. Debes ver: `Started RepartoApiApplication` en `docker logs reparto-api`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El error más común: la aplicación en Docker no encuentra la base de datos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si al repetir sale `Conflict. The container name "/rapi-err" is already in use`, borra el intento anterior con `docker rm rapi-err`. Si con `reparto-db` aún falla la conexión, el contenedor de la base no está en la misma red o aún está arrancando → arráncala con `despliegue.yaml` y espera unos segundos.

## Autoevaluación del capítulo

```practica
id: sb27-integra
pregunta: En una aplicación Spring Boot con arquitectura en paquetes (como el proyecto final), ¿cuál es el papel de `Pedido` (`@Entity`) frente a los controladores y servicios?
opciones:
- Atender directamente las peticiones HTTP y devolver códigos de estado
- [x] Representar los datos persistidos en la tabla `pedidos` (y en arquitectura hexagonal pura, estudiada en Clean Code, el dominio se separa de `@Entity`)
- Reemplazar a Flyway al crear migraciones SQL
- Configurar el broker de Kafka y RabbitMQ
pista: Distingue entre el enfoque práctico por paquetes de este curso y la separación estricta del curso Clean Code.
paso: En este proyecto final, `Pedido` usa `@Entity` y `@Table(name = "pedidos")` para mapearse con JPA.
paso: Si necesitas un dominio totalmente desacoplado de Spring y JPA, esa separación hexagonal se desarrolla en el curso Clean Code.
```

```practica
id: sb27-stateless
pregunta: Para que una API REST escale horizontalmente (varias instancias), conviene que sea...
opciones:
- Con sesión guardada en memoria del servidor
- [x] Stateless: no guardar estado de sesión en el servidor (p. ej. usar JWT)
- Con una sola instancia
- Sin seguridad
pista: Si no hay estado pegado a una instancia, cualquier instancia atiende.
paso: La sesión en memoria ata al usuario a una instancia concreta.
paso: Sin estado (stateless), cualquier instancia atiende cualquier petición.
```
