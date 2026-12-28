# Módulo 1: Dominio y contrato de la API

> **Avance del proyecto: 10 % → 25 %** — Implementas el dominio completo en JPA, las tablas de auditoría e idempotencia, el microservicio mínimo de conductores, los DTOs REST y la traducción centralizada de errores HTTP.

**Vienes de:** [Módulo 0: Producto, operación y alcance](/curso/farologistica-360/0).

**Sigues con:** [Módulo 2: Backend seguro con Spring Boot y PostgreSQL](/curso/farologistica-360/2).

### Tema 1: Modelo de dominio y propiedad de datos · Fundamentos · 35 min

#### Explicación

Piensa en una tabla de Excel llamada `pedidos` donde cada fila es un envío y cada columna guarda un dato (`cliente`, `direccion`, `valor`, `estado`). En Java usamos **JPA** para describir esa tabla con una clase normal (`Pedido.java`), y Spring se encarga de crear la tabla y guardar filas en PostgreSQL automáticamente.

En microservicios cada servicio es dueño exclusivo de sus datos. `pedidos-service` guarda sus tablas en PostgreSQL; `conductores-service` responde por los conductores vía HTTP sin meterse en la base de datos ajena.

**Cómo leer una clase Java si estás empezando:**

- `private`: protege un dato dentro de la clase para que nadie de afuera lo cambie sin permiso.
- `@Entity` y `@Table(name = "pedidos")`: etiquetas (anotaciones) que le dicen a Spring *"esta clase representa una tabla en PostgreSQL"*.
- `public Pedido(...)`: el constructor, es decir, la receta obligatoria para crear un pedido nuevo.
- `@Version`: funciona como un número de turno; si dos personas editan el mismo pedido al mismo segundo, la segunda recibe error en vez de borrar el trabajo de la primera.

Ningún controlador modifica el estado directamente: siempre invoca `pedido.asignar(...)` o `pedido.cambiarEstado(...)`, protegiendo las reglas del negocio dentro del modelo.

**Conceptos nuevos en este tema:**
- **JPA (`@Entity`, `@Table`):** convierte una clase Java en una tabla SQL de PostgreSQL sin escribir `INSERT` ni `SELECT` manuales.
- **Bloqueo optimista (`@Version`):** agrega un contador de versión a cada fila; si dos peticiones editan el mismo pedido a la vez, la segunda falla en vez de sobrescribir datos.
- **Java `record`:** clase compacta e inmutable ideal para transportar datos (`Conductor`, DTOs) sin escribir getters ni constructores repetitivos.

#### Ejemplos

**Qué vas a lograr visualmente en este módulo:**

![Reporte HTML real de Gradle confirmando las 6 pruebas de PedidoAccessTest al 100 % en verde](./figures/01b-gradle-tests-report.png)

**Recorrido interactivo — del dominio JPA al contrato HTTP protegido:**

```animacion
fl01-dominio-api
```

```pasos
titulo: Cómo diseñamos un contrato REST seguro en 4 pasos
paso: Modela Pedido y EventoPedido en JPA protegiendo las transiciones de estado dentro de la propia entidad.
paso: Define DTOs record (PedidoRespuesta, CrearPedidoSolicitud) para no exponer jamás campos internos como clienteId u objectKey.
paso: Traduce errores de dominio a respuestas estándar RFC 9457 (404, 409, 415) en PedidoExceptionHandler.
paso: Valida todas las reglas de acceso y códigos HTTP en segundos con ./gradlew test (PedidoAccessTest).
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'actorBkg': '#dbeafe', 'actorBorder': '#2563eb', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'labelBoxBkgColor': '#f8fafc', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
    Portal[Portal Angular] --> Pedidos[pedidos-service]
    Movil[App Flutter] --> Pedidos
    Pedidos --> DB[(PostgreSQL: pedidos)]
    Pedidos -->|mTLS + JWT| Conductores[conductores-service]
```

**Archivo completo — `pedidos-service/src/main/java/co/reparto/pedidos/pedido/Pedido.java`**

<details>
<summary>Red de seguridad: comparar con el archivo completo — java (102 líneas) (102 líneas)</summary>

```java
package co.reparto.pedidos.pedido;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

@Entity
@Table(name = "pedidos")
public class Pedido {

    // Clave primaria generada por PostgreSQL y bloqueo optimista @Version ante concurrencia
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "cliente_id", nullable = false)
    private String clienteId;

    @Column(nullable = false)
    private String cliente;

    @Column(nullable = false)
    private String direccion;

    @Column(nullable = false)
    private long valor;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EstadoPedido estado = EstadoPedido.CREADO;

    private Long conductorId;

    private String conductor;

    @Version
    private long version;

    protected Pedido() {
    }

    public Pedido(String clienteId, String cliente, String direccion, long valor) {
        this.clienteId = clienteId;
        this.cliente = cliente;
        this.direccion = direccion;
        this.valor = valor;
    }

    public Long getId() {
        return id;
    }

    public String getClienteId() {
        return clienteId;
    }

    public String getCliente() {
        return cliente;
    }

    public String getDireccion() {
        return direccion;
    }

    public long getValor() {
        return valor;
    }

    public EstadoPedido getEstado() {
        return estado;
    }

    public Long getConductorId() {
        return conductorId;
    }

    public String getConductor() {
        return conductor;
    }

    public void asignar(long idConductor, String nombreConductor) {
        if (estado != EstadoPedido.CREADO) {
            throw new TransicionPedidoInvalidaException(estado, EstadoPedido.ASIGNADO);
        }
        this.conductorId = idConductor;
        this.conductor = nombreConductor;
        this.estado = EstadoPedido.ASIGNADO;
    }

    public void cambiarEstado(EstadoPedido siguiente) {
        if (!estado.permite(siguiente)) {
            throw new TransicionPedidoInvalidaException(estado, siguiente);
        }
        this.estado = siguiente;
    }
}
```

**Nombres que aparecen aquí por primera vez:**

- `@Column`: ajusta la columna: nombre, largo u obligatoriedad.
- `@Id`: el campo que identifica cada fila.

</details>

**Línea por línea — por qué `Pedido.java` está escrito así:**

- `@GeneratedValue(strategy = GenerationType.IDENTITY)`: deja que PostgreSQL genere el `id` autoincremental al guardar un pedido nuevo.
- `@Enumerated(EnumType.STRING)`: guarda `"ASIGNADO"` o `"EN_RUTA"` como texto legible en la tabla, evitando números frágiles (`0`, `1`, `2`) si cambia el orden del enum.
- `protected Pedido() {}`: constructor vacío exigido por JPA/Hibernate para reconstruir objetos desde la base de datos, pero oculto al resto de tu código.
- `asignar(...)` y `cambiarEstado(...)`: concentran la invariante de negocio; nadie puede cambiar `estado` sin validar antes la transición.

**Archivo completo — `pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidoRepository.java`**

```java
package co.reparto.pedidos.pedido;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PedidoRepository extends JpaRepository<Pedido, Long> {

    // Consultas derivadas aisladas por clienteId o conductorId para proteger acceso entre usuarios
    List<Pedido> findAllByClienteIdOrderById(String clienteId);

    Optional<Pedido> findByIdAndClienteId(Long id, String clienteId);

    List<Pedido> findAllByConductorIdOrderById(Long conductorId);
}
```

**Archivos completos del dominio de conductores (ambos servicios)**

Crea el record `Conductor` en `pedidos-service` (`pedidos-service/src/main/java/co/reparto/pedidos/conductor/Conductor.java`) y el catálogo mínimo en `conductores-service` (mantenido en memoria para aislar el ejemplo de mTLS sin acoplarlo a otra base de datos):

```java
// pedidos-service/src/main/java/co/reparto/pedidos/conductor/Conductor.java
package co.reparto.pedidos.conductor;

public record Conductor(long id, String nombre, String placa) {
}
```

```java
// conductores-service/src/main/java/co/reparto/conductores/conductor/Conductor.java
package co.reparto.conductores.conductor;

public record Conductor(long id, String nombre, String placa) {
}
```

```java
// conductores-service/src/main/java/co/reparto/conductores/conductor/ConductorController.java
package co.reparto.conductores.conductor;

import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/conductores")
public class ConductorController {

    private static final Map<Long, Conductor> CONDUCTORES = Map.of(
            1L, new Conductor(1, "Carlos Ruiz", "ABC123"));

    @GetMapping("/{id}")
    public Conductor buscar(@PathVariable Long id) {
        Conductor conductor = CONDUCTORES.get(id);
        if (conductor == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el conductor " + id);
        }
        return conductor;
    }
}
```

```salida
Archivos creados:
- Pedido.java (@Entity "pedidos" con @Version)
- PedidoRepository.java (filtros por clienteId y conductorId)
- Conductor.java (en ambos microservicios)
- ConductorController.java (catálogo en memoria: conductor 1 = Carlos Ruiz)
```

**Nombres que aparecen aquí por primera vez:**

- `@RestController`: la clase recibe peticiones web y responde datos.
- `@GetMapping`: ese método atiende las peticiones GET (leer).
- `@RequestMapping`: la parte de la dirección común a todos sus métodos.

#### Comprueba que funciona

1. Verifica que `Pedido` no expone métodos `setEstado`, `setConductorId` ni `setClienteId`; toda mutación pasa por el constructor, `asignar(...)` o `cambiarEstado(...)`.
2. Comprueba que `ConductorController` devuelve `HttpStatus.NOT_FOUND` (`404`) si consultas un identificador distinto de `1`, por ejemplo `999`.
3. Si más adelante agregas un segundo conductor de prueba, añádelo tanto al mapa de `ConductorController` como al claim `conductor_id` del nuevo usuario en Keycloak.

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Modelo de dominio y propiedad de datos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 2: Estados, idempotencia y auditoría · Fundamentos · 35 min

#### Explicación

Imagina que pagas en una tienda con datáfono, se va el internet justo al final y vuelves a pasar la tarjeta: nadie quiere que le cobren dos veces. En programación evitar ese duplicado se llama **idempotencia**.

El cliente genera un código único irrepetible (la cabecera **`Idempotency-Key`**, por ejemplo `"ruta-1"`) y lo envía con su petición `PATCH /pedidos/42/estado`. El servidor guarda ese código en la tabla `pedido_eventos` con una regla única sobre `(pedido_id, idempotency_key)`: si llega repetido con el mismo usuario y estado, responde `200 OK` sin duplicar nada; si cambia el estado, responde **`409 Conflict`**.

**Guía rápida de códigos HTTP que usarás en todo el proyecto:**

- `200 OK` / `201 Created` / `202 Accepted`: todo salió bien (consulta, creación o tarea recibida para procesar en segundo plano).
- `400 Bad Request`: faltó un dato obligatorio o el formato enviado es inválido.
- `401 Unauthorized` / `403 Forbidden`: no trajiste token de sesión (`401`) o tu token no tiene permiso/scope (`403`).
- `404 Not Found`: el pedido o conductor no existe (o pertenece a otra persona y no revelamos su existencia).
- `409 Conflict`: regla de negocio rota (por ejemplo reasignar un pedido ya asignado o reusar una `Idempotency-Key` con otro estado).
- `503 Service Unavailable`: otro servicio interno (`conductores-service` o Floci) está apagado o inaccesible.

Si un usuario reutiliza esa clave para un estado distinto o si dos hilos chocan por la clave única o `@Version`, `PedidoExceptionHandler` traduce todo a **`409 Conflict`** con formato `ProblemDetail`.

**Conceptos nuevos en este tema:**
- **Idempotencia (`Idempotency-Key`):** propiedad que garantiza que repetir la misma petición HTTP produce el mismo resultado sin duplicar filas.
- **Restricción única (`@UniqueConstraint`):** regla física en PostgreSQL que impide insertar dos eventos con el mismo `(pedido_id, idempotency_key)` incluso bajo concurrencia.
- **`@RestControllerAdvice` + `ProblemDetail`:** interceptor global de Spring que convierte excepciones Java en respuestas JSON estándar RFC 9457 con su código HTTP exacto.

#### Ejemplos

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'actorBkg': '#dbeafe', 'actorBorder': '#2563eb', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'labelBoxBkgColor': '#f8fafc', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
    Req[PATCH estado + Idempotency-Key] --> Check{¿Existe en pedido_eventos?}
    Check -->|No| Save[Valida transición y guarda evento]
    Check -->|Sí, mismo actor y estado| Ok[200 OK idempotente]
    Check -->|Sí, distinto actor o estado| Conflict[409 Conflict]
    Save -->|Race condition DB| Handler[PedidoExceptionHandler -> 409]
```

**Archivo completo — `pedidos-service/src/main/java/co/reparto/pedidos/pedido/EventoPedido.java`**

<details>
<summary>Red de seguridad: comparar con el archivo completo — java (68 líneas) (68 líneas)</summary>

```java
package co.reparto.pedidos.pedido;

import jakarta.persistence.Column;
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
import jakarta.persistence.UniqueConstraint;
import java.time.Instant;

@Entity
@Table(
        name = "pedido_eventos",
        // Restricción única física en BD para impedir eventos duplicados si reintentan con misma clave
        uniqueConstraints = @UniqueConstraint(
                name = "uk_pedido_evento_idempotencia",
                columnNames = {"pedido_id", "idempotency_key"}))
public class EventoPedido {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pedido_id", nullable = false)
    private Pedido pedido;

    @Column(name = "actor_id", nullable = false)
    private String actorId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EstadoPedido estado;

    @Column(name = "idempotency_key", length = 120)
    private String idempotencyKey;

    @Column(name = "creado_en", nullable = false)
    private Instant creadoEn = Instant.now();

    protected EventoPedido() {
    }

    public EventoPedido(Pedido pedido, String actorId, EstadoPedido estado, String idempotencyKey) {
        this.pedido = pedido;
        this.actorId = actorId;
        this.estado = estado;
        this.idempotencyKey = idempotencyKey;
    }

    public String getActorId() {
        return actorId;
    }

    public EstadoPedido getEstado() {
        return estado;
    }

    public Instant getCreadoEn() {
        return creadoEn;
    }
}
```

**Nombres que aparecen aquí por primera vez:**

- `@JoinColumn`: la columna que guarda la referencia a la otra tabla.
- `@ManyToOne`: muchas filas de esta tabla apuntan a una de otra.

</details>

**Archivo completo — `pedidos-service/src/main/java/co/reparto/pedidos/pedido/EventoPedidoRepository.java`**

```java
package co.reparto.pedidos.pedido;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EventoPedidoRepository extends JpaRepository<EventoPedido, Long> {

    // Histórico ordenado e inspección idempotente por (pedidoId, idempotencyKey)
    List<EventoPedido> findAllByPedidoIdOrderByCreadoEnAsc(Long pedidoId);

    Optional<EventoPedido> findByPedidoIdAndIdempotencyKey(Long pedidoId, String idempotencyKey);
}
```

**Archivo completo — `pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidoExceptionHandler.java`**

<details>
<summary>Red de seguridad: comparar con el archivo completo — java (46 líneas) (46 líneas)</summary>

```java
package co.reparto.pedidos.pedido;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClientResponseException;

/**
 * Traduce fallos de dominio, concurrencia y dependencias HTTP a respuestas HTTP explícitas.
 */
@RestControllerAdvice
public class PedidoExceptionHandler {

    @ExceptionHandler(TransicionPedidoInvalidaException.class)
    ProblemDetail handleTransicionInvalida(TransicionPedidoInvalidaException exception) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, exception.getMessage());
    }

    @ExceptionHandler({DataIntegrityViolationException.class, OptimisticLockingFailureException.class})
    ProblemDetail handleConcurrencia(RuntimeException exception) {
        return ProblemDetail.forStatusAndDetail(
                HttpStatus.CONFLICT,
                "Conflicto de concurrencia o idempotencia al actualizar el pedido.");
    }

    @ExceptionHandler(RestClientResponseException.class)
    ProblemDetail handleConductoresHttp(RestClientResponseException exception) {
        if (exception.getStatusCode().value() == HttpStatus.NOT_FOUND.value()) {
            return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, "No existe el conductor solicitado.");
        }
        return ProblemDetail.forStatusAndDetail(
                HttpStatus.BAD_GATEWAY,
                "Error al consultar el servicio de conductores.");
    }

    @ExceptionHandler(ResourceAccessException.class)
    ProblemDetail handleConductoresNoDisponible(ResourceAccessException exception) {
        return ProblemDetail.forStatusAndDetail(
                HttpStatus.SERVICE_UNAVAILABLE,
                "El servicio de conductores no está disponible.");
    }
}
```

**Nombres que aparecen aquí por primera vez:**

- `@ExceptionHandler`: ese método convierte una excepción en una respuesta.

</details>

**Línea por línea — qué atrapa `PedidoExceptionHandler`:**
- `TransicionPedidoInvalidaException` → `409 Conflict`: el cliente pidió un salto de estado ilegal (por ejemplo reasignar un pedido ya asignado).
- `DataIntegrityViolationException` / `OptimisticLockingFailureException` → `409 Conflict`: dos peticiones simultáneas chocaron en la restricción única o en `@Version`.
- `RestClientResponseException` → `404` o `502`: `conductores-service` respondió que el conductor no existe (`404`) o devolvió otro error (`502 Bad Gateway`).
- `ResourceAccessException` → `503 Service Unavailable`: `conductores-service` está caído o falló la conexión de red/mTLS.

```salida
TransicionPedidoInvalidaException   -> HTTP 409 Conflict (ProblemDetail)
DataIntegrityViolationException     -> HTTP 409 Conflict (ProblemDetail)
Conductor 999 en conductores-service -> HTTP 404 Not Found
conductores-service caído           -> HTTP 503 Service Unavailable
```

#### Comprueba que funciona

1. Revisa por qué `idempotencyKey` en `EventoPedido` permite `null` en los eventos `CREADO` y `ASIGNADO`, y se exige obligatoria únicamente en `PATCH /estado` y `POST /evidencias`.
2. Si alguna transición inválida devolviera `500` en lugar de `409`, revisa que `PedidoExceptionHandler` esté en el paquete `co.reparto.pedidos.pedido` (escaneado por `@SpringBootApplication`).

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Estados, idempotencia y auditoría», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 3: Contrato REST para los clientes · Fundamentos · 40 min

#### Explicación

Cuando el navegador o la app móvil hablan con el servidor, intercambian mensajes de texto en formato **JSON** (pares `"clave": valor` entre llaves `{}`) usando **verbos HTTP**: `GET` para leer, `POST` para crear, `PUT` para reemplazar/asignar y `PATCH` para modificar un campo puntual como el estado.

Exponer directamente la tabla interna `Pedido` en las respuestas sería peligroso porque podría filtrar datos privados como `clienteId` o rutas internas de archivos en S3. Por eso creamos sobres cerrados llamados **DTOs** usando **`record` de Java**, que solo incluyen los campos exactos que el cliente necesita.

Las entradas validan restricciones básicas con Jakarta Validation (`@NotBlank` impide textos vacíos, `@Positive` exige valor mayor a cero, `@NotNull` impide campos nulos). De esta forma, Angular y Flutter comparten un contrato fijo sobre siete rutas REST:

| Operación | Ruta | Scope y regla de acceso | Código |
|---|---|---|---|
| Crear pedido | `POST /pedidos` | `pedidos:write` (dueño = `jwt.sub`) | `201 Created` |
| Listar mis pedidos | `GET /pedidos` | `pedidos:read` (solo dueño) | `200 OK` |
| Ver ruta del conductor | `GET /pedidos/asignados` | `pedidos:read` + claim `conductor_id` | `200 OK` o `403` |
| Consultar detalle | `GET /pedidos/{id}` | `pedidos:read` + dueño o asignado | `200 OK` o `404` |
| Asignar conductor | `PUT /pedidos/{id}/conductor/{conductorId}` | `pedidos:write` + dueño | `200 OK` o `409` |
| Cambiar estado | `PATCH /pedidos/{id}/estado` | `pedidos:write` + dueño/asignado + `Idempotency-Key` | `200 OK` o `409` |
| Historial / Evidencia | `GET .../eventos`, `POST .../evidencias` | Dueño o asignado (`write` en `POST`) | `200 OK` / `202` |

#### Ejemplos

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'actorBkg': '#dbeafe', 'actorBorder': '#2563eb', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'labelBoxBkgColor': '#f8fafc', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
    Cliente -->|JSON o Multipart + JWT| Ctrl[PedidoController]
    Ctrl -->|"Valida entrada + Scope + Acceso"| Entidad["Pedido + EventoPedido"]
    Entidad -->|PedidoRespuesta / EventoPedidoRespuesta| Cliente
```

**Archivos completos — los cuatro `record` DTO en `pedidos-service/src/main/java/co/reparto/pedidos/pedido/`**

```java
// CrearPedidoRequest.java
package co.reparto.pedidos.pedido;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

public record CrearPedidoRequest(
        @NotBlank String cliente,
        @NotBlank String direccion,
        @Positive long valor) {
}
```

```java
// CambiarEstadoRequest.java
package co.reparto.pedidos.pedido;

import jakarta.validation.constraints.NotNull;

public record CambiarEstadoRequest(@NotNull EstadoPedido estado) {
}
```

```java
// PedidoRespuesta.java
package co.reparto.pedidos.pedido;

public record PedidoRespuesta(
        Long id,
        String cliente,
        String direccion,
        long valor,
        String estado,
        Long conductorId,
        String conductor) {

    public static PedidoRespuesta desde(Pedido pedido) {
        return new PedidoRespuesta(
                pedido.getId(),
                pedido.getCliente(),
                pedido.getDireccion(),
                pedido.getValor(),
                pedido.getEstado().name(),
                pedido.getConductorId(),
                pedido.getConductor());
    }
}
```

```java
// EventoPedidoRespuesta.java
package co.reparto.pedidos.pedido;

import java.time.Instant;

public record EventoPedidoRespuesta(String estado, Instant creadoEn) {

    public static EventoPedidoRespuesta desde(EventoPedido evento) {
        return new EventoPedidoRespuesta(evento.getEstado().name(), evento.getCreadoEn());
    }
}
```

```json
{
  "id": 1,
  "cliente": "Ana",
  "direccion": "Calle 1",
  "valor": 10000,
  "estado": "ASIGNADO",
  "conductorId": 1,
  "conductor": "Carlos Ruiz"
}
```

```salida
HTTP/1.1 200 OK
Contrato REST definido con 4 DTOs record sin exponer clienteId ni objectKey.
```

**Evidencia real del contrato comprobado en pruebas automáticas (`PedidoAccessTest`):**

- `GET /pedidos` sin token → `401 Unauthorized`
- `POST /pedidos` con solo `pedidos:read` → `403 Forbidden`
- `POST /pedidos` con `pedidos:write` → `201 Created`
- `GET /pedidos/{id}` desde otro usuario → `404 Not Found`
- `PUT /pedidos/{id}/conductor/1` repetido → `409 Conflict`
- `POST /pedidos/{id}/evidencias` con SVG falso → `415 Unsupported Media Type`

#### Comprueba que funciona

1. **Hito 25 % completado:** ya tienes creadas las entidades JPA (`Pedido`, `EventoPedido`), ambos repositorios, `ConductorController`, `PedidoExceptionHandler` y los 4 DTOs de entrada/salida.
2. **Siguiente paso (Módulo 2 · 25 % → 45 %):** conectarás Spring Boot con PostgreSQL, levantarás Keycloak (`reparto-realm.json`), escribirás los controladores y configurarás mTLS entre microservicios para probar el backend en vivo.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

3. **Predice:** si comentas el `if (this.conductorId != null)` en `Pedido.java` y corres `./gradlew :pedidos-service:test`, ¿qué prueba exacta de `PedidoAccessTest` debe ponerse en rojo?
4. **Comprueba:** haz el cambio, corre `./gradlew :pedidos-service:test`, observa fallar `devuelve409AlReasignarY404SiConductorNoExiste()` y restaura la línea con `git checkout`.

## Autoevaluación del capítulo

```practica
id: fa1-idempotencia
pregunta: ¿Por qué la creación/actualización de pedidos debe ser idempotente?
opciones:
- Para ir más rápido
- [x] Porque el móvil puede reintentar por mala señal, y no debe duplicar el pedido
- Para ahorrar disco
- Por estética
pista: Reintentos sin duplicar.
paso: Con mala conexión, el cliente reintenta la misma operación.
paso: La idempotencia hace que el reintento no cree un segundo pedido.
```

```practica
id: fa1-contrato
pregunta: El "contrato REST" para los clientes define...
opciones:
- La base de datos interna
- [x] Las rutas, formatos de entrada/salida y códigos de estado que web y móvil pueden esperar
- El diseño visual
- El pipeline de CI
pista: Es el acuerdo entre backend y clientes.
paso: Web y móvil necesitan saber qué pedir y qué recibir.
paso: El contrato REST fija rutas, formatos y códigos, estable para los clientes.
```
