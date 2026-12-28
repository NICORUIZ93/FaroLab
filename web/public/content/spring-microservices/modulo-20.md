# Módulo 20: Event Sourcing y CQRS

**Vienes de:** [Módulo 19: Capa anticorrupción (ACL): aislar sistemas externos](/curso/spring-microservices/19).

**Sigues con:** [Módulo 21: Proyecto final: `reparto-ms` en producción y prueba de caos](/curso/spring-microservices/21).

Un cliente llama: «mi pedido estuvo un rato sin conductor, ¿qué pasó?». En la base de datos solo ves `ASIGNADO`. Cada `UPDATE` borró el paso anterior.

**Objetivo:** que `pedidos-service` guarde cada hecho, calcule el estado a partir de ellos y sirva el tablero desde una vista aparte.

## Aprende construyendo

### Tema 1: Dónde estamos: el UPDATE borra la historia · Experto · 20 min

#### Explicación

Hoy la tabla `pedidos` guarda **el presente**. Un pedido puede elegir conductor, ser rechazado y elegir otro: al final queda una sola fila, igual a la de un pedido sin problemas.

Primero reproduce eso. Guarda este archivo con atajos para no repetir `curl` en todo el capítulo.

#### Ejemplos

```animacion
ms20-presente
```

**Archivo — `sesion.sh`**

```bash
# se carga con:  . ./sesion.sh
ANA=$(curl -s -u ana:clave-ana -d grant_type=client_credentials -d 'scope=pedidos:read pedidos:write' localhost:9000/oauth2/token |
  python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])')
api() { curl -s -H "Authorization: Bearer $ANA" -H 'Content-Type: application/json' -w ' -> %{http_code}\n' "$@"; }
conductor() { api -d "{\"nombre\":\"$1\",\"placa\":\"$2\"}" localhost:8082/conductores; }
pedido() { api -d "{\"cliente\":\"Ana\",\"direccion\":\"Calle 80\",\"valor\":$1}" localhost:8081/pedidos; }
confirmar() { api -X PUT localhost:8081/pedidos/$1/confirmacion/$2; }
db() { docker compose exec -T postgres-pedidos psql -U pedidos -d pedidos -c "$1"; }
historia() { curl -s -H "Authorization: Bearer $ANA" localhost:8081/pedidos/$1/historia |
  python3 -c 'import sys,json; [print(p["version"], p["hecho"], "->", p["estado"]) for p in json.load(sys.stdin)]'; }
```

```bash
./gradlew bootJar
docker compose down -v
docker compose up -d --build --wait postgres-pedidos pedidos-service conductores-service pagos-service
. ./sesion.sh

conductor Ana AAA111
conductor Beto BBB222
pedido 18000
confirmar 1 99    # el conductor 99 no existe
confirmar 1 1
db 'select id, estado, conductor_id from pedidos'
```

```salida
{"id":1,"nombre":"Ana","placa":"AAA111"} -> 201
{"id":2,"nombre":"Beto","placa":"BBB222"} -> 201
{"id":1,"cliente":"Ana","direccion":"Calle 80","valor":18000,"estado":"CREADO","conductorId":null,"conductor":null} -> 201
{"detail":"No se pudo reservar ese conductor; elige otro","status":404,"title":"Not Found"} -> 404
{"id":1,"cliente":"Ana","direccion":"Calle 80","valor":18000,"estado":"ASIGNADO","conductorId":1,"conductor":null} -> 200
 id |  estado  | conductor_id
----+----------+--------------
  1 | ASIGNADO |            1
(1 row)
```

Hubo un intento fallido, pero la fila no lo cuenta.

#### Comprueba que funciona

Una fila en `ASIGNADO`, sin rastro del error `404`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos: el UPDATE borra la historia», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** carga los atajos con punto y espacio: `. ./sesion.sh`.

---

### Tema 2: Hechos: el estado se calcula · Experto · 30 min

#### Explicación

**Event Sourcing** es guardar **lo que pasó** (hechos, en pasado) y obtener el estado aplicándolos en orden. `ConductorElegido` y `SinConductor` son hechos; `ASIGNADO` es el resultado.

En `Pedido`, todo cambio pasa ahora por `ocurre(...)`, y solo `aplicar(...)` toca los campos. Así ningún cambio puede ocurrir sin dejar su hecho.

No confundas estos hechos con `PedidoCreado` del capítulo 11: aquel es un aviso para otros servicios; estos son la memoria del propio pedido.

#### Ejemplos

```animacion
ms20-hechos
```

**Archivo — `pedidos-service/src/main/java/co/reparto/pedidos/pedido/HechoPedido.java`**

```java
package co.reparto.pedidos.pedido;

/** Lo que le pasó a un pedido, en pasado. Una vez guardado, no se cambia. */
public sealed interface HechoPedido {

    record Creado(String cliente, String direccion, int valor, String duenio) implements HechoPedido {}
    record ConductorElegido(long conductorId) implements HechoPedido {}
    record ConductorReservado() implements HechoPedido {}
    record Asignado(long conductorId) implements HechoPedido {}
    record Confirmado() implements HechoPedido {}
    record SinConductor() implements HechoPedido {}
    record Cancelado() implements HechoPedido {}
    record Entregado() implements HechoPedido {}

    /** Foto de un pedido que ya existía antes de llevar historia. */
    record Importado(String cliente, String direccion, int valor, String duenio,
            EstadoPedido estado, Long conductorId) implements HechoPedido {}
}
```

**Archivo — `pedidos-service/src/main/java/co/reparto/pedidos/pedido/Pedido.java`**

<details>
<summary>Red de seguridad: ver código completo (173 líneas)</summary>

```java
package co.reparto.pedidos.pedido;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "pedidos")
public class Pedido {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String cliente;

    private String direccion;

    private int valor;

    @Enumerated(EnumType.STRING)
    private EstadoPedido estado;

    private Long conductorId;

    private String duenio;

    private int version;   // cuántos hechos le han pasado

    @Transient
    private final List<HechoPedido> pendientes = new ArrayList<>();   // aún sin guardar

    protected Pedido() {
    }

    public Pedido(String cliente, String direccion, int valor, String duenio) {
        ocurre(new HechoPedido.Creado(cliente, direccion, valor, duenio));
    }

    /** El estado actual es el resultado de aplicar toda la historia, en orden. */
    public static Pedido reconstruir(List<HechoPedido> historia) {
        Pedido pedido = new Pedido();
        historia.forEach(pedido::aplicar);
        return pedido;
    }

    private void ocurre(HechoPedido hecho) {
        aplicar(hecho);
        pendientes.add(hecho);
    }

    // El ÚNICO sitio donde cambia un pedido
    private void aplicar(HechoPedido hecho) {
        switch (hecho) {
            case HechoPedido.Creado h -> {
                datos(h.cliente(), h.direccion(), h.valor(), h.duenio());
                estado = EstadoPedido.CREADO;
            }
            case HechoPedido.Importado h -> {
                datos(h.cliente(), h.direccion(), h.valor(), h.duenio());
                estado = h.estado();
                conductorId = h.conductorId();
            }
            case HechoPedido.ConductorElegido h -> {
                conductorId = h.conductorId();
                estado = EstadoPedido.PENDIENTE_CONDUCTOR;
            }
            case HechoPedido.ConductorReservado h -> estado = EstadoPedido.PENDIENTE_PAGO;
            case HechoPedido.Asignado h -> {
                conductorId = h.conductorId();
                estado = EstadoPedido.ASIGNADO;
            }
            case HechoPedido.Confirmado h -> estado = EstadoPedido.ASIGNADO;
            case HechoPedido.SinConductor h -> {
                conductorId = null;
                estado = EstadoPedido.CREADO;
            }
            case HechoPedido.Cancelado h -> {
                conductorId = null;
                estado = EstadoPedido.CANCELADO;
            }
            case HechoPedido.Entregado h -> estado = EstadoPedido.ENTREGADO;
        }
        version++;
    }

    private void datos(String cliente, String direccion, int valor, String duenio) {
        this.cliente = cliente;
        this.direccion = direccion;
        this.valor = valor;
        this.duenio = duenio;
    }

    List<HechoPedido> pendientes() {
        return List.copyOf(pendientes);
    }

    void guardados() {
        pendientes.clear();
    }

    public int getVersion() {
        return version;
    }

    public String getDuenio() {
        return duenio;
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

    public Long getConductorId() {
        return conductorId;
    }

    public void asignar(Long conductorId) {
        ocurre(new HechoPedido.Asignado(conductorId));
    }

    // Transiciones de la saga: cada una se guarda antes de dar el paso siguiente
    public void reservando(Long conductorId) {
        ocurre(new HechoPedido.ConductorElegido(conductorId));
    }

    public void pendienteDePago() {
        ocurre(new HechoPedido.ConductorReservado());
    }

    public void confirmar() {
        ocurre(new HechoPedido.Confirmado());
    }

    public void sinConductor() {
        ocurre(new HechoPedido.SinConductor());
    }

    public void cancelar() {
        ocurre(new HechoPedido.Cancelado());
    }

    public void entregar() {
        // Protege invariante de negocio: solo un pedido ASIGNADO puede marcarse entregado
        if (estado != EstadoPedido.ASIGNADO) {
            throw new PedidoNoAsignadoException(id);
        }
        ocurre(new HechoPedido.Entregado());
    }
}
```

</details>

**Archivo — `pedidos-service/src/test/java/co/reparto/pedidos/pedido/PedidoHistoriaTest.java`**

```java
package co.reparto.pedidos.pedido;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;

// Sin Spring ni base de datos: la historia basta
class PedidoHistoriaTest {

    @Test
    void elEstadoSaleDeLaHistoria() {
        Pedido pedido = Pedido.reconstruir(List.of(
                new HechoPedido.Creado("Ana", "Calle 80", 18000, "ana"),
                new HechoPedido.ConductorElegido(1),
                new HechoPedido.SinConductor(),
                new HechoPedido.ConductorElegido(2),
                new HechoPedido.ConductorReservado(),
                new HechoPedido.Confirmado()));

        assertThat(pedido.getEstado()).isEqualTo(EstadoPedido.ASIGNADO);
        assertThat(pedido.getConductorId()).isEqualTo(2);
        assertThat(pedido.getVersion()).isEqualTo(6);
    }

    @Test
    void cadaCambioDejaUnHecho() {
        Pedido pedido = new Pedido("Ana", "Calle 80", 18000, "ana");
        pedido.asignar(1L);
        pedido.entregar();

        assertThat(pedido.pendientes()).extracting(h -> h.getClass().getSimpleName())
                .containsExactly("Creado", "Asignado", "Entregado");
    }
}
```

```bash
./gradlew :pedidos-service:test --tests '*PedidoHistoriaTest'
```

```salida
PedidoHistoriaTest > cadaCambioDejaUnHecho() PASSED
PedidoHistoriaTest > elEstadoSaleDeLaHistoria() PASSED
```

#### Comprueba que funciona

Dos pruebas en `PASSED`, sin base de datos ni contenedores.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Hechos: el estado se calcula», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si falta un `case` en `aplicar`, Java no compila: `sealed` obliga a tratar todos los hechos.

---

### Tema 3: Guardar la historia en la misma transacción · Experto · 40 min

#### Explicación

La tabla `eventos_pedido` solo crece. `AlmacenDePedidos` guarda la fila **y** los hechos en una transacción: si falla uno, no queda ninguno.

Decisión honesta: la fila de `pedidos` se conserva como **foto** para que las consultas actuales no cambien. La historia basta para reconstruirla.

Los pedidos que ya existían no tienen pasado: la migración les pone un hecho `Importado` con su estado de hoy. No inventa lo que no sabe.

#### Ejemplos

```animacion
ms20-guardar
```

**Archivo — `pedidos-service/src/main/resources/db/migration/V5__historia.sql`**

```sql
-- La historia: solo crece
create table eventos_pedido (
    pedido_id bigint      not null,
    version   integer     not null,
    tipo      varchar(40) not null,
    datos     jsonb       not null,
    ocurrido  timestamptz not null default now(),
    primary key (pedido_id, version)   -- dos escritores no pueden ocupar la misma versión
);

-- La base de datos rechaza cambiar o borrar el pasado
create function historia_inmutable() returns trigger language plpgsql as $$
begin
    raise exception 'eventos_pedido solo admite inserciones';
end $$;
create trigger sin_reescribir before update or delete or truncate on eventos_pedido
    for each statement execute function historia_inmutable();

-- Cola de trabajo del proyector
create table por_proyectar (
    pedido_id bigint  not null,
    version   integer not null,
    primary key (pedido_id, version)
);

-- Lado de lectura: se puede borrar y volver a construir
create table vista_pedidos (
    pedido_id           bigint       primary key,
    duenio              varchar(100) not null,
    estado              varchar(20)  not null,
    valor               integer      not null,
    veces_sin_conductor integer      not null,
    version             integer      not null
);
create index on vista_pedidos (duenio, estado);

-- Los pedidos que ya existían entran en la historia con una foto de hoy
alter table pedidos add column version integer not null default 0;
insert into eventos_pedido (pedido_id, version, tipo, datos)
select id, 1, 'Importado', jsonb_build_object('cliente', cliente, 'direccion', direccion, 'valor', valor,
       'duenio', duenio, 'estado', estado, 'conductorId', conductor_id)
from pedidos;
update pedidos set version = 1;
insert into por_proyectar select pedido_id, version from eventos_pedido;
```

**Archivo — `pedidos-service/src/main/java/co/reparto/pedidos/pedido/Historia.java`**

<details>
<summary>Red de seguridad: ver código completo (60 líneas)</summary>

```java
package co.reparto.pedidos.pedido;

import java.time.Instant;
import java.util.List;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

/** La tabla eventos_pedido: solo se le agregan filas. */
@Component
public class Historia {

    public record Entrada(int version, Instant ocurrido, HechoPedido hecho) {}

    private final JdbcClient sql;
    private final JsonMapper json;

    public Historia(JdbcClient sql, JsonMapper json) {
        this.sql = sql;
        this.json = json;
    }

    void agregar(long pedidoId, int version, HechoPedido hecho) {
        try {
            sql.sql("insert into eventos_pedido (pedido_id, version, tipo, datos) values (?, ?, ?, ?::jsonb)")
                    .params(pedidoId, version, hecho.getClass().getSimpleName(), json.writeValueAsString(hecho))
                    .update();
        } catch (DuplicateKeyException otroLlegoAntes) {
            // Otro escribió esa versión: lo que leímos ya no es verdad
            throw new HistoriaCambiadaException(pedidoId);
        }
        sql.sql("insert into por_proyectar (pedido_id, version) values (?, ?)").params(pedidoId, version).update();
    }

    public List<Entrada> de(long pedidoId) {
        return sql.sql("select version, tipo, datos, ocurrido from eventos_pedido where pedido_id = ? order by version")
                .param(pedidoId)
                .query((fila, n) -> new Entrada(fila.getInt("version"), fila.getTimestamp("ocurrido").toInstant(),
                        leer(fila.getString("tipo"), fila.getString("datos"))))
                .list();
    }

    // Los nombres guardados son un contrato: si renombras una clase, aquí sigue el nombre viejo
    private HechoPedido leer(String tipo, String datos) {
        Class<? extends HechoPedido> clase = switch (tipo) {
            case "Creado" -> HechoPedido.Creado.class;
            case "ConductorElegido" -> HechoPedido.ConductorElegido.class;
            case "ConductorReservado" -> HechoPedido.ConductorReservado.class;
            case "Asignado" -> HechoPedido.Asignado.class;
            case "Confirmado" -> HechoPedido.Confirmado.class;
            case "SinConductor" -> HechoPedido.SinConductor.class;
            case "Cancelado" -> HechoPedido.Cancelado.class;
            case "Entregado" -> HechoPedido.Entregado.class;
            case "Importado" -> HechoPedido.Importado.class;
            default -> throw new IllegalStateException("Hecho desconocido: " + tipo);
        };
        return json.readValue(datos, clase);
    }
}
```

</details>

**Archivo — `pedidos-service/src/main/java/co/reparto/pedidos/pedido/HistoriaCambiadaException.java`**

```java
package co.reparto.pedidos.pedido;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(HttpStatus.CONFLICT)
public class HistoriaCambiadaException extends RuntimeException {

    public HistoriaCambiadaException(long pedidoId) {
        super("El pedido " + pedidoId + " cambió mientras lo modificabas");
    }
}
```

**Archivo — `pedidos-service/src/main/java/co/reparto/pedidos/pedido/AlmacenDePedidos.java`**

```java
package co.reparto.pedidos.pedido;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Guarda la fila del pedido y sus hechos nuevos en la misma transacción: o todo o nada. */
@Component
public class AlmacenDePedidos {

    private final PedidoRepository repositorio;
    private final Historia historia;

    public AlmacenDePedidos(PedidoRepository repositorio, Historia historia) {
        this.repositorio = repositorio;
        this.historia = historia;
    }

    @Transactional
    public Pedido guardar(Pedido pedido) {
        var nuevos = pedido.pendientes();
        int version = pedido.getVersion() - nuevos.size();
        Pedido guardado = repositorio.save(pedido);   // la fila: una foto para consultar rápido
        for (HechoPedido hecho : nuevos) {
            historia.agregar(guardado.getId(), ++version, hecho);
        }
        pedido.guardados();
        return guardado;
    }
}
```

**Archivo — `pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidoConsultas.java`**

<details>
<summary>Red de seguridad: ver código completo (52 líneas)</summary>

```java
package co.reparto.pedidos.pedido;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class PedidoConsultas {

    public record Paso(int version, Instant ocurrido, String hecho, EstadoPedido estado) {}

    public record Resumen(String estado, int pedidos, long valor, int vecesSinConductor) {}

    private final PedidoRepository repositorio;
    private final Historia historia;
    private final JdbcClient sql;

    public PedidoConsultas(PedidoRepository repositorio, Historia historia, JdbcClient sql) {
        this.repositorio = repositorio;
        this.historia = historia;
        this.sql = sql;
    }

    /** La historia y cómo quedaba el pedido después de cada hecho. */
    public List<Paso> historia(long id, String duenio) {
        if (repositorio.findByIdAndDuenio(id, duenio).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el pedido " + id);
        }
        List<HechoPedido> hasta = new ArrayList<>();
        return historia.de(id).stream().map(entrada -> {
            hasta.add(entrada.hecho());
            return new Paso(entrada.version(), entrada.ocurrido(), entrada.hecho().getClass().getSimpleName(),
                    Pedido.reconstruir(hasta).getEstado());
        }).toList();
    }

    public List<Resumen> resumen(String duenio) {
        return sql.sql("""
                select estado, count(*) as pedidos, sum(valor) as valor,
                       sum(veces_sin_conductor) as veces_sin_conductor
                from vista_pedidos where duenio = ? group by estado order by estado""")
                .param(duenio)
                .query(Resumen.class)
                .list();
    }
}
```

</details>

En `PedidoService`, `PedidoSagaOrquestador` y `PedidoController` cambia solo quién guarda y se añaden dos consultas:

**Archivo — `pedidos-service/src/main/java/co/reparto/pedidos/pedido/PedidoService.java`**

<details>
<summary>Red de seguridad: ver código completo (81 líneas)</summary>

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
import org.springframework.data.domain.Pageable;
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
    private final AlmacenDePedidos almacen;

    public PedidoService(PedidoRepository repositorio, ConductoresRemotos conductores,
            ApplicationEventPublisher eventos, AlmacenDePedidos almacen) {
        this.repositorio = repositorio;
        this.conductores = conductores;
        this.eventos = eventos;
        this.almacen = almacen;
    }

    @Transactional
    public PedidoRespuesta crear(CrearPedidoRequest datos, String duenio) {
        Pedido pedido = almacen.guardar(new Pedido(datos.cliente(), datos.direccion(), datos.valor(), duenio));
        // Publica evento de dominio tras guardar sin acoplar lógica secundaria en crear()
        eventos.publishEvent(new PedidoCreado(pedido.getId(), pedido.getCliente(), pedido.getDireccion(), pedido.getValor()));
        return PedidoRespuesta.desde(pedido);
    }

    @Transactional
    public PedidoRespuesta asignar(long id, long conductorId, String duenio) {
        Pedido pedido = buscarEntidad(id, duenio);
        Conductor conductor = conductores.buscar(conductorId);
        pedido.asignar(conductor.id());
        almacen.guardar(pedido);
        log.info("Pedido {} asignado a {}", id, conductor.nombre());
        return PedidoRespuesta.desde(pedido, conductor.nombre());
    }

    @Transactional
    public PedidoRespuesta entregar(long id, String duenio) {
        Pedido pedido = buscarEntidad(id, duenio);
        pedido.entregar();
        almacen.guardar(pedido);
        // Emite evento de entrega para auditoría y notificaciones desacopladas
        eventos.publishEvent(new PedidoEntregado(pedido.getId(), pedido.getConductorId()));
        return PedidoRespuesta.desde(pedido);
    }

    public List<PedidoRespuesta> listar(String duenio, Pageable pagina) {
        return repositorio.findByDuenio(duenio, pagina).stream()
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

**Archivo — `pedidos-service/src/main/java/co/reparto/pedidos/saga/PedidoSagaOrquestador.java`**

<details>
<summary>Red de seguridad: ver código completo (95 líneas)</summary>

```java
package co.reparto.pedidos.saga;

import co.reparto.pedidos.pago.PagosClient;

import co.reparto.pedidos.conductor.ConductoresClient;
import co.reparto.pedidos.pedido.EstadoPedido;
import co.reparto.pedidos.pedido.AlmacenDePedidos;
import co.reparto.pedidos.pedido.Pedido;
import co.reparto.pedidos.pedido.PedidoRepository;
import co.reparto.pedidos.pedido.PedidoRespuesta;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.server.ResponseStatusException;

/**
 * Reservar conductor, cobrar y confirmar. Sin @Transactional a propósito:
 * cada guardar() confirma por su cuenta y deja anotado hasta dónde se llegó.
 */
@Component
public class PedidoSagaOrquestador {

    private static final Logger log = LoggerFactory.getLogger(PedidoSagaOrquestador.class);

    private final PedidoRepository repositorio;
    private final ConductoresClient conductores;
    private final PagosClient pagos;
    private final AlmacenDePedidos almacen;

    public PedidoSagaOrquestador(PedidoRepository repositorio, ConductoresClient conductores, PagosClient pagos,
            AlmacenDePedidos almacen) {
        this.repositorio = repositorio;
        this.conductores = conductores;
        this.pagos = pagos;
        this.almacen = almacen;
    }

    /** Llamarlo otra vez con el mismo pedido reanuda la saga donde quedó. */
    public PedidoRespuesta confirmar(long pedidoId, long conductorId, String duenio) {
        Pedido pedido = repositorio.findByIdAndDuenio(pedidoId, duenio)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el pedido " + pedidoId));
        if (pedido.getEstado() == EstadoPedido.CREADO) {
            pedido.reservando(conductorId);
            pedido = guardar(pedido);
        }
        if (pedido.getEstado() == EstadoPedido.PENDIENTE_CONDUCTOR) {
            pedido = reservarConductor(pedido);
        }
        if (pedido.getEstado() == EstadoPedido.PENDIENTE_PAGO) {
            pedido = cobrar(pedido);
        }
        return PedidoRespuesta.desde(pedido);
    }

    // Paso 1, compensable
    private Pedido reservarConductor(Pedido pedido) {
        try {
            conductores.reservar(pedido.getConductorId(), pedido.getId());
        } catch (HttpClientErrorException.Conflict | HttpClientErrorException.NotFound rechazo) {
            pedido.sinConductor();
            guardar(pedido);
            throw new ResponseStatusException(rechazo.getStatusCode(), "No se pudo reservar ese conductor; elige otro");
        }
        pedido.pendienteDePago();
        return guardar(pedido);
    }

    // Paso 2, el pivote: si sale bien ya no se deshace nada
    private Pedido cobrar(Pedido pedido) {
        try {
            pagos.cobrar(pedido.getId(), new PagosClient.Peticion(pedido.getValor()));
        } catch (HttpClientErrorException.UnprocessableContent rechazo) {
            // Certeza de que no se cobró: se compensa
            conductores.liberar(pedido.getConductorId(), pedido.getId());
            pedido.cancelar();
            log.info("Pedido {} cancelado: pago rechazado, conductor liberado", pedido.getId());
            return guardar(pedido);
        } catch (ResourceAccessException | HttpServerErrorException duda) {
            // No se sabe si se cobró: no se compensa; se deja pendiente para reintentar
            log.warn("Pedido {}: no se sabe si se cobró ({})", pedido.getId(), duda.getClass().getSimpleName());
            return pedido;
        }
        pedido.confirmar();
        log.info("Pedido {} confirmado", pedido.getId());
        return guardar(pedido);
    }

    private Pedido guardar(Pedido pedido) {
        return almacen.guardar(pedido);
    }
}
```

</details>

**Archivo — `pedidos-service/src/main/java/co/reparto/pedidos/web/PedidoController.java`**

<details>
<summary>Red de seguridad: ver código completo (94 líneas)</summary>

```java
package co.reparto.pedidos.web;

import co.reparto.pedidos.pedido.PedidoConsultas;
import co.reparto.pedidos.pedido.CrearPedidoRequest;
import co.reparto.pedidos.pedido.PedidoRespuesta;
import co.reparto.pedidos.pedido.PedidoService;

import co.reparto.pedidos.saga.PedidoSagaOrquestador;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/pedidos")
public class PedidoController {

    private final PedidoService servicio;
    private final PedidoSagaOrquestador saga;
    private final PedidoConsultas consultas;

    public PedidoController(PedidoService servicio, PedidoSagaOrquestador saga,
            PedidoConsultas consultas) {
        this.servicio = servicio;
        this.saga = saga;
        this.consultas = consultas;
    }

    @PutMapping("/{id}/confirmacion/{conductorId}")
    public ResponseEntity<PedidoRespuesta> confirmar(@PathVariable long id, @PathVariable long conductorId,
            @AuthenticationPrincipal Jwt jwt) {
        PedidoRespuesta pedido = saga.confirmar(id, conductorId, jwt.getSubject());
        boolean pendiente = pedido.estado().name().startsWith("PENDIENTE");
        // 202: aceptado, pero la saga aún no ha terminado
        return ResponseEntity.status(pendiente ? HttpStatus.ACCEPTED : HttpStatus.OK).body(pedido);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PedidoRespuesta crear(@Valid @RequestBody CrearPedidoRequest datos,
            @AuthenticationPrincipal Jwt jwt) {
        return servicio.crear(datos, jwt.getSubject());
    }

    @GetMapping
    public List<PedidoRespuesta> listar(@AuthenticationPrincipal Jwt jwt,
            @RequestParam(defaultValue = "0") @Min(0) int pagina,
            // Con tope: nadie puede pedir un millón de filas de una vez
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int tamano) {
        return servicio.listar(jwt.getSubject(), PageRequest.of(pagina, tamano, Sort.by("id")));
    }

    @GetMapping("/{id}/historia")
    public List<PedidoConsultas.Paso> historia(@PathVariable long id, @AuthenticationPrincipal Jwt jwt) {
        return consultas.historia(id, jwt.getSubject());
    }

    @GetMapping("/resumen")
    public List<PedidoConsultas.Resumen> resumen(@AuthenticationPrincipal Jwt jwt) {
        return consultas.resumen(jwt.getSubject());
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

En `PedidosSecurityTest.java`, añade junto a los otros dobles:

```java
    @MockitoBean
    co.reparto.pedidos.pedido.PedidoConsultas consultas;
```

Actualiza **sin borrar los datos**, para ver la migración:

```bash
./gradlew bootJar
docker compose up -d --build --wait pedidos-service
db 'select pedido_id, version, tipo from eventos_pedido'
pedido 25000
confirmar 2 99
confirmar 2 2
historia 2
```

```salida
 pedido_id | version |   tipo
-----------+---------+-----------
         1 |       1 | Importado
(1 row)
{"id":2,"cliente":"Ana","direccion":"Calle 80","valor":25000,"estado":"CREADO","conductorId":null,"conductor":null} -> 201
{"detail":"No se pudo reservar ese conductor; elige otro","status":404,"title":"Not Found"} -> 404
{"id":2,"cliente":"Ana","direccion":"Calle 80","valor":25000,"estado":"ASIGNADO","conductorId":2,"conductor":null} -> 200
1 Creado -> CREADO
2 ConductorElegido -> PENDIENTE_CONDUCTOR
3 SinConductor -> CREADO
4 ConductorElegido -> PENDIENTE_CONDUCTOR
5 ConductorReservado -> PENDIENTE_PAGO
6 Confirmado -> ASIGNADO
```

#### Comprueba que funciona

El pedido 1 con un solo hecho `Importado` y el 2 con su intento fallido a la vista.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Guardar la historia en la misma transacción», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** un error `Schema validation: missing column [version]` significa que falta la migración `V5`.

---

### Tema 4: CQRS: una vista para el tablero · Experto · 30 min

#### Explicación

**CQRS** separa escribir de leer. Se escribe en la historia; para leer se construye una tabla con la forma exacta de la pregunta: «¿cuántos pedidos tengo en cada estado y cuántas veces quedaron sin conductor?».

El `Proyector` recoge la cola `por_proyectar` cada medio segundo y recalcula la fila de cada pedido pendiente. La vista va **un poco atrasada**: se llama consistencia eventual.

Recalcular la fila entera permite repetir el trabajo sin contar dos veces.

#### Ejemplos

```animacion
ms20-vista
```

```mermaid
flowchart LR
  c[comando] --> h[(eventos_pedido)]
  h --> q[(por_proyectar)]
  q --> p[Proyector]
  p --> v[(vista_pedidos)]
  v --> r[GET /pedidos/resumen]
```

**Archivo — `pedidos-service/src/main/java/co/reparto/pedidos/pedido/Proyector.java`**

<details>
<summary>Red de seguridad: ver código completo (47 líneas)</summary>

```java
package co.reparto.pedidos.pedido;

import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Lado de lectura: mantiene la tabla vista_pedidos a partir de la historia. */
@Component
public class Proyector {

    private final JdbcClient sql;
    private final Historia historia;

    public Proyector(JdbcClient sql, Historia historia) {
        this.sql = sql;
        this.historia = historia;
    }

    @Scheduled(fixedDelayString = "${proyector.cada:500ms}")
    @Transactional
    public void proyectar() {
        List<Long> ids = sql.sql("""
                delete from por_proyectar where (pedido_id, version) in (
                    select pedido_id, version from por_proyectar limit 200 for update skip locked)
                returning pedido_id""").query(Long.class).list();
        ids.stream().distinct().forEach(this::recalcular);
    }

    // Recalcula la fila entera: repetirlo da lo mismo y el orden de llegada no importa
    private void recalcular(long pedidoId) {
        var entradas = historia.de(pedidoId);
        var hechos = entradas.stream().map(Historia.Entrada::hecho).toList();
        Pedido pedido = Pedido.reconstruir(hechos);
        long sinConductor = hechos.stream().filter(HechoPedido.SinConductor.class::isInstance).count();
        sql.sql("""
                insert into vista_pedidos (pedido_id, duenio, estado, valor, veces_sin_conductor, version)
                values (?, ?, ?, ?, ?, ?)
                on conflict (pedido_id) do update set estado = excluded.estado,
                    veces_sin_conductor = excluded.veces_sin_conductor, version = excluded.version
                where vista_pedidos.version <= excluded.version""")
                .params(pedidoId, pedido.getDuenio(), pedido.getEstado().name(), pedido.getValor(),
                        sinConductor, pedido.getVersion())
                .update();
    }
}
```

</details>

**Archivo — `pedidos-service/src/main/java/co/reparto/pedidos/pedido/ProyeccionConfig.java`**

```java
package co.reparto.pedidos.pedido;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

@Configuration
@EnableScheduling
class ProyeccionConfig {
}
```

```bash
./gradlew bootJar
docker compose up -d --build --wait pedidos-service
pedido 900000     # la pasarela lo rechaza
conductor Caro CCC333
confirmar 3 3
sleep 2
api localhost:8081/pedidos/resumen
```

```salida
{"id":3,"cliente":"Ana","direccion":"Calle 80","valor":900000,"estado":"CREADO","conductorId":null,"conductor":null} -> 201
{"id":3,"nombre":"Caro","placa":"CCC333"} -> 201
{"id":3,"cliente":"Ana","direccion":"Calle 80","valor":900000,"estado":"CANCELADO","conductorId":null,"conductor":null} -> 200
[{"estado":"ASIGNADO","pedidos":2,"valor":43000,"vecesSinConductor":1},{"estado":"CANCELADO","pedidos":1,"valor":900000,"vecesSinConductor":0}] -> 200
```

#### Comprueba que funciona

Dos pedidos `ASIGNADO` (con un intento sin conductor) y uno `CANCELADO`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «CQRS: una vista para el tablero», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si responde `[]`, espera un segundo; si sigue vacío, falta `ProyeccionConfig`.

---

### Tema 5: Dos a la vez: la versión es el candado · Experto · 30 min

#### Explicación

Dos peticiones leen el pedido en versión 1 y ambas quieren escribir la 2. La clave primaria `(pedido_id, version)` solo deja entrar a una; la otra recibe `409 Conflict` y su transacción se deshace entera.

Y el pasado no se edita: un disparador de la base rechaza `UPDATE`, `DELETE` y `TRUNCATE` sobre la historia. Para corregir un error se **agrega** otro hecho.

#### Ejemplos

```animacion
ms20-candado
```

**Archivo — `pedidos-service/src/test/java/co/reparto/pedidos/pedido/AlmacenDePedidosTest.java`**

<details>
<summary>Red de seguridad: ver código completo (70 líneas)</summary>

```java
package co.reparto.pedidos.pedido;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

// El proyector se llama a mano para que la prueba no dependa del reloj
@SpringBootTest(properties = "proyector.cada=1h")
@Testcontainers
class AlmacenDePedidosTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17-alpine");

    @Autowired AlmacenDePedidos almacen;
    @Autowired PedidoRepository repositorio;
    @Autowired Proyector proyector;
    @Autowired PedidoConsultas consultas;
    @Autowired JdbcClient sql;

    @Test
    void dosEscritoresNoPisanLaHistoria() {
        Long id = almacen.guardar(new Pedido("Ana", "Calle 80", 18000, "ana")).getId();
        Pedido unaCopia = repositorio.findById(id).orElseThrow();
        Pedido otraCopia = repositorio.findById(id).orElseThrow();

        unaCopia.asignar(1L);
        almacen.guardar(unaCopia);
        otraCopia.cancelar();

        assertThatThrownBy(() -> almacen.guardar(otraCopia)).isInstanceOf(HistoriaCambiadaException.class);
        // La transacción entera se deshizo: la fila tampoco cambió
        assertThat(repositorio.findById(id).orElseThrow().getEstado()).isEqualTo(EstadoPedido.ASIGNADO);
    }

    @Test
    void laHistoriaNoSeReescribe() {
        almacen.guardar(new Pedido("Ana", "Calle 80", 18000, "ana"));

        assertThatThrownBy(() -> sql.sql("delete from eventos_pedido").update())
                .hasMessageContaining("solo admite inserciones");
    }

    @Test
    void laVistaSeBorraYSeReconstruye() {
        Pedido pedido = new Pedido("Luis", "Carrera 7", 25000, "luis");
        pedido.reservando(1L);
        pedido.sinConductor();
        almacen.guardar(pedido);
        proyector.proyectar();
        var antes = consultas.resumen("luis");

        sql.sql("truncate vista_pedidos").update();
        sql.sql("insert into por_proyectar select pedido_id, version from eventos_pedido on conflict do nothing").update();
        proyector.proyectar();
        proyector.proyectar();

        assertThat(consultas.resumen("luis")).isEqualTo(antes)
                .containsExactly(new PedidoConsultas.Resumen("CREADO", 1, 25000, 1));
    }
}
```

</details>

```bash
./gradlew :pedidos-service:test --tests '*AlmacenDePedidosTest'
```

```salida
AlmacenDePedidosTest > laHistoriaNoSeReescribe() PASSED
AlmacenDePedidosTest > laVistaSeBorraYSeReconstruye() PASSED
AlmacenDePedidosTest > dosEscritoresNoPisanLaHistoria() PASSED
```

```bash
db 'delete from eventos_pedido'
```

```salida
ERROR:  eventos_pedido solo admite inserciones
CONTEXT:  PL/pgSQL function historia_inmutable() line 3 at RAISE
```

#### Comprueba que funciona

Tres pruebas en `PASSED` y el `DELETE` rechazado.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dos a la vez: la versión es el candado», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** las pruebas necesitan Docker encendido, porque levantan su propio PostgreSQL.

---

### Tema 6: Borrar la vista y reconstruirla · Experto · 20 min

#### Explicación

Como la vista sale de la historia, puedes tirarla. Para una pregunta nueva: creas la tabla, encolas la historia completa y el proyector la llena, con datos desde el primer día.

**El error más común:** meter datos personales en hechos que no se pueden borrar. Aquí `Creado` guarda nombre y dirección. Si alguien pide suprimirlos, chocas con la inmutabilidad: en producción guárdalos aparte y deja en el hecho solo una referencia.

#### Ejemplos

```animacion
ms20-rehacer
```

```bash
db 'truncate vista_pedidos'
api localhost:8081/pedidos/resumen
db 'insert into por_proyectar select pedido_id, version from eventos_pedido on conflict do nothing'
sleep 2
api localhost:8081/pedidos/resumen
```

```salida
TRUNCATE TABLE
[] -> 200
INSERT 0 11
[{"estado":"ASIGNADO","pedidos":2,"valor":43000,"vecesSinConductor":1},{"estado":"CANCELADO","pedidos":1,"valor":900000,"vecesSinConductor":0}] -> 200
```

#### Comprueba que funciona

Primero `[]` y, dos segundos después, el mismo resumen de antes.

**Rompe y comprueba · 2 min:** vacía temporalmente la proyección de lectura y vuelve a consultar la historia del pedido. Gracias al registro de hechos en `V5__historia.sql`, la vista se reconstruye con el mismo resumen; deja correr el replay.

**Si no ves eso:** si no vuelve, revisa los registros con `docker compose logs pedidos-service`.

---

## Autoevaluación del capítulo

```practica
id: ms20-plegar
pregunta: En Event Sourcing, si el log tiene 3 eventos (Creado, Pagado, Enviado), ¿cuántos eventos se recorren para reconstruir el estado actual?
respuesta: 3
tolerancia: 0
paso: El estado no se guarda: se calcula plegando el log completo desde el inicio.
paso: Se aplican los 3 eventos en orden. Respuesta: 3.
```

```practica
id: ms20-corregir
pregunta: En Event Sourcing, un pedido quedó mal registrado. ¿Cómo se corrige?
opciones:
- Se edita el evento viejo
- Se borra el evento viejo
- [x] Se agrega un evento nuevo que lo corrige
- Se borra el pedido completo
paso: El log es append-only: los eventos del pasado son inmutables.
paso: La corrección se hace agregando un evento compensatorio, nunca reescribiendo el pasado.
```

## Qué sigue

En el **Módulo 21** llevas `reparto-ms` completo a producción y lo sometes a una prueba de caos.
