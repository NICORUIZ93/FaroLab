# Módulo 11: Patrón Saga y acciones compensatorias

**Objetivo:** confirmar un pedido en tres pasos (reservar conductor, cobrar y asignar) de modo que, si el pago se rechaza, el conductor quede libre y el pedido cancelado, y que una respuesta perdida no cancele un pedido ya cobrado.

**Para practicar:** el proyecto `reparto-ms` como quedó en el capítulo 10, con Docker encendido, `curl` y `python3`. Cada servicio corre en su propia terminal; al cambiar su código lo detienes con Ctrl+C y lo vuelves a arrancar.

**Vienes de:** [Módulo 10: Consumidores idempotentes y deduplicación transaccional](/curso/spring-microservices/10).

**Sigues con:** [Módulo 12: Evolución de contratos (Expand & Contract) y reproceso DLT](/curso/spring-microservices/12).

## Aprende construyendo

### Tema 1: Dónde estamos · Experto · 25 min

#### Explicación

Cada servicio tiene su propia base. Asignar el conductor ocurre en `pedidos-service` y el cobro en `pagos-service`: ningún `ROLLBACK` abarca los dos. Hoy nadie los coordina.

Vas a verlo: un pedido cuyo pago se rechaza queda igual con conductor, y ese conductor queda además en otro pedido.

#### Ejemplos

```animacion
ms11-donde-estamos
```

**Ejemplo 1 · Una pasarela que sabe decir que no**

Reemplaza `pasarela.py` por esta versión. Rechaza con `402` los cargos de más de 500000, y más adelante la usarás para responder tarde:

`pasarela.py`

<details>
<summary>Red de seguridad: ver código completo (74 líneas)</summary>

```python
# Pasarela de pagos de mentira, para el ejercicio: python3 pasarela.py
# Rechaza (402) los cargos de más de 500000. DEMORA=6 tarda 6 s en responder;
# con LENTAS=2 solo tardan las dos primeras respuestas
# Arranca con FALLAR=1 para que cobre la primera vez pero corte antes de responder
import json, os, sys, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

cargos = []          # todo lo que se le ha cobrado al cliente
por_clave = {}       # Idempotency-Key -> recibo ya entregado
fallos = int(os.environ.get('FALLAR', '0'))
demora = int(os.environ.get('DEMORA', '0'))
lentas = int(os.environ.get('LENTAS', '1000'))

class Pasarela(BaseHTTPRequestHandler):
    def do_POST(self):
        global fallos
        datos = json.loads(self.leer())
        clave = self.headers.get('Idempotency-Key')
        if clave in por_clave:
            print(f'clave repetida {clave}: devuelvo el recibo {por_clave[clave]["recibo"]}, no cobro')
            self.tardar()
            return self.responder(por_clave[clave])
        if datos['valor'] > 500000:
            print(f'RECHAZADO {datos}: fondos insuficientes')
            return self.responder({'motivo': 'fondos insuficientes'}, 402)
        recibo = {'recibo': f'R-{len(cargos) + 1}'}
        cargos.append({**datos, **recibo, 'clave': clave})
        if clave:
            por_clave[clave] = recibo
        print(f'COBRADO {datos} clave={clave} -> {recibo["recibo"]}')
        if fallos > 0:
            fallos -= 1
            print('...y se corta la conexion antes de responder')
            self.close_connection = True
            return
        self.tardar()
        self.responder(recibo)

    def leer(self):
        # Spring puede mandar el JSON de una vez o por trozos (chunked)
        if self.headers.get('Content-Length'):
            return self.rfile.read(int(self.headers['Content-Length']))
        cuerpo = b''
        while tam := int(self.rfile.readline().strip(), 16):
            cuerpo += self.rfile.read(tam)
            self.rfile.readline()
        self.rfile.readline()
        return cuerpo

    def tardar(self):
        global lentas
        if demora and lentas > 0:
            lentas -= 1
            time.sleep(demora)

    def do_GET(self):
        self.responder(cargos)

    def responder(self, cuerpo, estado=200):
        datos = json.dumps(cuerpo).encode()
        self.send_response(estado)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(datos)))
        self.end_headers()
        try:
            self.wfile.write(datos)
        except BrokenPipeError:
            print('el cliente ya no esperaba la respuesta')

    def log_message(self, *args):
        pass

sys.stdout.reconfigure(line_buffering=True)
ThreadingHTTPServer(('localhost', 8099), Pasarela).serve_forever()
```

</details>

**Ejemplo 2 · Un pago rechazado**

Empieza limpio y arranca, cada uno en su terminal, la pasarela y los cuatro servicios:

```bash
docker compose down -v && docker compose up -d
python3 pasarela.py                        # terminal 1
./gradlew :auth-service:bootRun            # terminal 2
./gradlew :conductores-service:bootRun     # terminal 3
./gradlew :pedidos-service:bootRun         # terminal 4
./gradlew :pagos-service:bootRun           # terminal 5
```

Registra el conector (si `curl` no conecta, espera unos segundos y repite):

```bash
curl -s -X POST localhost:8085/connectors -H 'Content-Type: application/json' -d @pedidos-outbox.json
```

Prepara el token (dura 5 minutos) y dos atajos para no repetir las cabeceras:

```bash
token() {
  curl -s -u "$1:clave-$1" -d grant_type=client_credentials -d "scope=$2" localhost:9000/oauth2/token |
    python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])'
}
ANA=$(token ana 'pedidos:read pedidos:write')
auth() { curl -s -H "Authorization: Bearer $ANA" -H 'Content-Type: application/json' -w ' -> %{http_code}\n' "$@"; }
crear() { auth -X POST localhost:8081/pedidos -d "{\"cliente\":\"$1\",\"direccion\":\"Calle 80 # 15-20\",\"valor\":$2}"; }
```

Crea un conductor, un pedido que será rechazado y otro normal. Espera unos segundos y asigna el mismo conductor a los dos:

```bash
auth -X POST localhost:8082/conductores -d '{"nombre":"Carlos Ruiz","placa":"ABC123"}'
crear 'Ana Gómez' 999000
crear 'Luis Peña' 18000
sleep 8
auth -X PUT localhost:8081/pedidos/1/conductor/1
auth -X PUT localhost:8081/pedidos/2/conductor/1
```

```salida
$ curl -s -X PUT localhost:8081/pedidos/1/conductor/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":999000,"estado":"ASIGNADO","conductorId":1,"conductor":"Carlos Ruiz"} -> 200

$ curl -s -X PUT localhost:8081/pedidos/2/conductor/1
{"id":2,"cliente":"Luis Peña","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1,"conductor":"Carlos Ruiz"} -> 200
```

En la pasarela y en `pagos-service` (líneas recortadas):

```salida
$ python3 pasarela.py
COBRADO {'pedidoId': 2, 'valor': 18000} clave=pedido-2 -> R-1
RECHAZADO {'pedidoId': 1, 'valor': 999000}: fondos insuficientes
... (la misma línea 10 veces en total)
```

```salida
$ ./gradlew :pagos-service:bootRun
INFO Cobrado el pedido 2 por 18000, recibo R-1
ERROR Backoff FixedBackOffExecution[interval=0, currentAttempts=10, maxAttempts=9] exhausted for pedidos-0@0
```

```salida
$ docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "SELECT pedido_id, valor FROM pagos"
 pedido_id | valor
-----------+-------
         2 | 18000
(1 row)

$ docker compose exec -T postgres-pedidos psql -U pedidos -d pedidos -c "SELECT id, valor, estado, conductor_id FROM pedidos ORDER BY id"
 id | valor  |  estado  | conductor_id
----+--------+----------+--------------
  1 | 999000 | ASIGNADO |            1
  2 |  18000 | ASIGNADO |            1
(2 rows)
```

Ana no pagó, tiene conductor, y Carlos está en dos pedidos. Además, un «no» se reintentó diez veces, como si fuera una avería.

#### Comprueba que funciona

1. Compara las dos tablas. Debes ver: un solo pago y dos pedidos `ASIGNADO` con el conductor 1.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si Ana tiene un pago, sigue corriendo la pasarela anterior: deténla y arranca la nueva.

### Tema 2: Coreografía vs Orquestación: cuándo usar cada una · Experto · 30 min

#### Explicación

Una **saga** es una cadena de transacciones locales. Cada paso que se pueda deshacer tiene su **acción compensatoria**: a «reservar conductor» le corresponde «liberar conductor». Compensar no borra la historia: hace la operación contraria.

En **coreografía** cada servicio reacciona a eventos de otros; no hay jefe, y con muchos pasos cuesta saber en qué punto va cada pedido. En **orquestación** una clase dirige los pasos y guarda el avance. Con dinero de por medio, usa orquestación.

#### Ejemplos

```animacion
ms11-reservas
```

| Paso | Tipo | Si falla después |
|---|---|---|
| 1. Reservar conductor | Compensable | Liberar la reserva |
| 2. Cobrar | **Pivote**: si sale bien, no se vuelve atrás | |
| 3. Marcar `ASIGNADO` | Reintentable | Se repite hasta lograrlo |

**Ejemplo 1 · El paso compensable**

Un conductor se ocupa con una **reserva** ligada al pedido. Dos restricciones de la tabla impiden que tenga dos:

`conductores-service/src/main/resources/db/migration/V2__crear_reservas.sql`

```sql
-- Un pedido tiene como mucho una reserva y un conductor, como mucho un pedido
CREATE TABLE reservas (
    pedido_id    bigint PRIMARY KEY,
    conductor_id bigint NOT NULL UNIQUE REFERENCES conductores(id),
    creada_en    timestamptz NOT NULL DEFAULT now()
);
```

`conductores-service/src/main/java/co/reparto/conductores/conductor/ReservaController.java`

<details>
<summary>Red de seguridad: ver código completo (48 líneas)</summary>

```java
package co.reparto.conductores.conductor;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/conductores/{conductorId}/reservas/{pedidoId}")
public class ReservaController {

    private final JdbcClient jdbc;

    public ReservaController(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /** Idempotente: repetir la misma reserva responde igual que la primera vez. */
    @PutMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reservar(@PathVariable long conductorId, @PathVariable long pedidoId) {
        int existe = jdbc.sql("SELECT count(*) FROM conductores WHERE id = ?")
                .param(conductorId).query(Integer.class).single();
        if (existe == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el conductor " + conductorId);
        }
        jdbc.sql("INSERT INTO reservas (pedido_id, conductor_id) VALUES (?, ?) ON CONFLICT DO NOTHING")
                .params(pedidoId, conductorId).update();
        int mia = jdbc.sql("SELECT count(*) FROM reservas WHERE pedido_id = ? AND conductor_id = ?")
                .params(pedidoId, conductorId).query(Integer.class).single();
        if (mia == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El conductor " + conductorId + " está ocupado");
        }
    }

    /** La compensación: si ya no hay nada que liberar, no es un error. */
    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void liberar(@PathVariable long conductorId, @PathVariable long pedidoId) {
        jdbc.sql("DELETE FROM reservas WHERE pedido_id = ? AND conductor_id = ?")
                .params(pedidoId, conductorId).update();
    }
}
```

</details>

Reinicia `conductores-service` y pruébalo con el pedido imaginario 101 (la base conserva a Carlos):

```salida
$ curl -s -X PUT localhost:8082/conductores/1/reservas/101
 -> 204

$ curl -s -X PUT localhost:8082/conductores/1/reservas/101
 -> 204

$ curl -s -X PUT localhost:8082/conductores/1/reservas/102
{"detail":"El conductor 1 está ocupado","status":409,"title":"Conflict"} -> 409

$ docker compose exec -T postgres-conductores psql -U conductores -d conductores -c "SELECT pedido_id, conductor_id FROM reservas"
 pedido_id | conductor_id
-----------+--------------
       101 |            1
(1 row)

$ curl -s -X DELETE localhost:8082/conductores/1/reservas/101
 -> 204

$ curl -s -X DELETE localhost:8082/conductores/1/reservas/101
 -> 204
```

En esos comandos se omite la cabecera del token: usa `auth`. Repetir la reserva o la liberación da lo mismo que hacerla una vez: son **idempotentes**, así que el orquestador puede reintentarlas sin miedo. El `409` es un «no» de negocio.

#### Comprueba que funciona

1. Reserva el mismo conductor para dos pedidos. Debes ver: `204` y luego `409`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Coreografía vs Orquestación: cuándo usar cada una», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el segundo da `204`, falta `UNIQUE` en `conductor_id`: revisa la migración y empieza limpio.

### Tema 3: Implementar `PedidoSagaOrquestador` en `pedidos-service` · Experto · 45 min

#### Explicación

El cobro deja de ser una reacción al evento `PedidoCreado`: ahora es un paso que el orquestador pide y cuya respuesta necesita. Por eso se borra el consumidor de Kafka de `pagos-service`; dejarlo sería cobrar por dos caminos.

El avance de la saga es el `estado` del pedido, guardado **antes** de cada paso. Si el proceso se cae, al pedir de nuevo la confirmación continúa desde ahí.

#### Ejemplos

```animacion
ms11-orquestador
```

**Ejemplo 1 · `pagos-service` cobra cuando se lo piden**

Borra `PagosListener.java` y `PedidoCreado.java`. Un pedido se cobra una vez, y la base lo impone:

`pagos-service/src/main/resources/db/migration/V4__un_cobro_por_pedido.sql`

```sql
ALTER TABLE pagos ADD CONSTRAINT un_cobro_por_pedido UNIQUE (pedido_id);
```

`pagos-service/src/main/java/co/reparto/pagos/PagosService.java`

```java
package co.reparto.pagos;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PagosService {

    private static final Logger log = LoggerFactory.getLogger(PagosService.class);

    private final JdbcClient jdbc;
    private final PasarelaClient pasarela;

    public PagosService(JdbcClient jdbc, PasarelaClient pasarela) {
        this.jdbc = jdbc;
        this.pasarela = pasarela;
    }

    @Transactional
    public String cobrar(long pedidoId, int valor) {
        var anterior = jdbc.sql("SELECT recibo FROM pagos WHERE pedido_id = ?")
                .param(pedidoId).query(String.class).optional();
        if (anterior.isPresent()) {
            return anterior.get();
        }
        String recibo = pasarela.cobrar(pedidoId, valor);
        // Si otro hilo llegó primero, la restricción UNIQUE evita la segunda fila
        jdbc.sql("INSERT INTO pagos (pedido_id, valor, recibo) VALUES (?, ?, ?) ON CONFLICT DO NOTHING")
                .params(pedidoId, valor, recibo)
                .update();
        log.info("Cobrado el pedido {} por {}, recibo {}", pedidoId, valor, recibo);
        return recibo;
    }
}
```

`pagos-service/src/main/java/co/reparto/pagos/PagosController.java`

```java
package co.reparto.pagos;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class PagosController {

    private final PagosService pagos;

    public PagosController(PagosService pagos) {
        this.pagos = pagos;
    }

    // PUT con el id del pedido en la ruta: pedirlo dos veces es pedir lo mismo
    @PutMapping("/cobros/{pedidoId}")
    public Cobro cobrar(@PathVariable long pedidoId, @RequestBody Peticion peticion) {
        try {
            return new Cobro(pedidoId, pagos.cobrar(pedidoId, peticion.valor()));
        } catch (ResourceAccessException error) {
            // No se sabe si cobró: se dice «no disponible», nunca «rechazado»
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "La pasarela no respondió");
        }
    }

    public record Peticion(int valor) {
    }

    public record Cobro(long pedidoId, String recibo) {
    }
}
```

`pagos-service/src/main/java/co/reparto/pagos/PagoRechazadoException.java`

```java
package co.reparto.pagos;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/** La pasarela contestó que no: se sabe con certeza que no hubo cargo. */
@ResponseStatus(HttpStatus.UNPROCESSABLE_CONTENT)
public class PagoRechazadoException extends RuntimeException {
}
```

`pagos-service/src/main/java/co/reparto/pagos/PasarelaClient.java`

```java
package co.reparto.pagos;

import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class PasarelaClient {

    private final RestClient http;

    public PasarelaClient(RestClient.Builder builder, @Value("${pasarela.url}") String url) {
        this.http = builder.baseUrl(url).build();
    }

    public String cobrar(long pedidoId, int valor) {
        return http.post()
                .uri("/cargos")
                // La misma clave en cada reintento del mismo pedido
                .header("Idempotency-Key", "pedido-" + pedidoId)
                .body(Map.of("pedidoId", pedidoId, "valor", valor))
                .retrieve()
                .onStatus(estado -> estado.value() == 402, (peticion, respuesta) -> {
                    throw new PagoRechazadoException();
                })
                .body(Recibo.class)
                .recibo();
    }

    record Recibo(String recibo) {
    }
}
```

La prueba del capítulo 10 cambia con la firma del servicio:

`pagos-service/src/test/java/co/reparto/pagos/PagosIdempotentesTest.java`

<details>
<summary>Red de seguridad: ver código completo (53 líneas)</summary>

```java
package co.reparto.pagos;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import java.util.ArrayList;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

// El servicio contra un PostgreSQL real
@SpringBootTest
@Testcontainers
class PagosIdempotentesTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17-alpine");

    // La pasarela se sustituye por un doble: aquí no hay red
    @MockitoBean PasarelaClient pasarela;
    @Autowired PagosService pagos;
    @Autowired JdbcClient jdbc;

    @Test
    void ochoPeticionesSimultaneasDelMismoPedidoDejanUnPago() throws Exception {
        when(pasarela.cobrar(77, 18000)).thenReturn("R-test");
        var entregas = new ArrayList<Callable<Void>>();
        for (int i = 0; i < 8; i++) {
            entregas.add(() -> {
                pagos.cobrar(77, 18000);
                return null;
            });
        }

        try (var hilos = Executors.newFixedThreadPool(8)) {
            for (var resultado : hilos.invokeAll(entregas)) {
                resultado.get(); // ningún hilo debe terminar en error
            }
        }

        assertThat(jdbc.sql("SELECT count(*) FROM pagos WHERE pedido_id = 77")
                .query(Integer.class).single()).isEqualTo(1);
    }
}
```

</details>

**Ejemplo 2 · Los estados del pedido**

En `EstadoPedido`:

```java
public enum EstadoPedido {
    CREADO,
    PENDIENTE_CONDUCTOR,   // saga en curso
    PENDIENTE_PAGO,        // saga en curso
    CANCELADO,
    ASIGNADO,
    ENTREGADO
}
```

En `Pedido`, antes de `entregar()`:

```java
    // Transiciones de la saga: cada una se guarda antes de dar el paso siguiente
    public void reservando(Long conductorId) {
        this.conductorId = conductorId;
        this.estado = EstadoPedido.PENDIENTE_CONDUCTOR;
    }

    public void pendienteDePago() {
        this.estado = EstadoPedido.PENDIENTE_PAGO;
    }

    public void confirmar() {
        this.estado = EstadoPedido.ASIGNADO;
    }

    public void sinConductor() {
        this.conductorId = null;
        this.estado = EstadoPedido.CREADO;
    }

    public void cancelar() {
        this.conductorId = null;
        this.estado = EstadoPedido.CANCELADO;
    }
```

**Ejemplo 3 · Los clientes HTTP**

En `ConductoresClient`, agrega (con los `import` de `PutExchange` y `DeleteExchange`):

```java
    @PutExchange("/{conductorId}/reservas/{pedidoId}")
    void reservar(@PathVariable long conductorId, @PathVariable long pedidoId);

    @DeleteExchange("/{conductorId}/reservas/{pedidoId}")
    void liberar(@PathVariable long conductorId, @PathVariable long pedidoId);
```

`pedidos-service/src/main/java/co/reparto/pedidos/saga/PagosClient.java`

```java
package co.reparto.pedidos.saga;

import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.service.annotation.PutExchange;

public interface PagosClient {

    @PutExchange("/cobros/{pedidoId}")
    void cobrar(@PathVariable long pedidoId, @RequestBody Peticion peticion);

    record Peticion(int valor) {
    }
}
```

`pedidos-service/src/main/java/co/reparto/pedidos/conductor/ClientesHttpConfig.java`

```java
package co.reparto.pedidos.conductor;

import co.reparto.pedidos.saga.PagosClient;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.service.registry.ImportHttpServices;

@Configuration
// Vuelve al proxy declarativo estándar: lb:// en application.yml resuelve el balanceo
@ImportHttpServices(group = "conductores", types = ConductoresClient.class)
@ImportHttpServices(group = "pagos", types = PagosClient.class)
public class ClientesHttpConfig {
}
```

En `application.yml` de `pedidos-service`, dentro de `spring.http.serviceclient`:

```yaml
      pagos:
        base-url: http://localhost:8084
        connect-timeout: 1s
        read-timeout: 5s   # más largo que el de pagos hacia la pasarela (3 s)
```

**Ejemplo 4 · El orquestador**

`pedidos-service/src/main/java/co/reparto/pedidos/saga/PedidoSagaOrquestador.java`

<details>
<summary>Red de seguridad: ver código completo (89 líneas)</summary>

```java
package co.reparto.pedidos.saga;

import co.reparto.pedidos.conductor.ConductoresClient;
import co.reparto.pedidos.pedido.EstadoPedido;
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
 * cada save() confirma por su cuenta y deja anotado hasta dónde se llegó.
 */
@Component
public class PedidoSagaOrquestador {

    private static final Logger log = LoggerFactory.getLogger(PedidoSagaOrquestador.class);

    private final PedidoRepository repositorio;
    private final ConductoresClient conductores;
    private final PagosClient pagos;

    public PedidoSagaOrquestador(PedidoRepository repositorio, ConductoresClient conductores, PagosClient pagos) {
        this.repositorio = repositorio;
        this.conductores = conductores;
        this.pagos = pagos;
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
        return repositorio.save(pedido);
    }
}
```

</details>

En `PedidoController`, recibe el orquestador en el constructor y agrega (con los `import` de `ResponseEntity` y del orquestador):

```java
    @PutMapping("/{id}/confirmacion/{conductorId}")
    public ResponseEntity<PedidoRespuesta> confirmar(@PathVariable long id, @PathVariable long conductorId,
            @AuthenticationPrincipal Jwt jwt) {
        PedidoRespuesta pedido = saga.confirmar(id, conductorId, jwt.getSubject());
        boolean pendiente = pedido.estado().name().startsWith("PENDIENTE");
        // 202: aceptado, pero la saga aún no ha terminado
        return ResponseEntity.status(pendiente ? HttpStatus.ACCEPTED : HttpStatus.OK).body(pedido);
    }
```

El controlador está en otro paquete que el orquestador: en `PedidoRespuesta`, haz `public` el método `desde(Pedido pedido)`. En `PedidosSecurityTest`, que solo carga la capa web, agrega el doble:

```java
    @MockitoBean
    PedidoSagaOrquestador saga;
```

```bash
docker compose up -d
./gradlew :pagos-service:test :pedidos-service:test
```

```salida
$ ./gradlew :pagos-service:test :pedidos-service:test
PagosIdempotentesTest > ochoPeticionesSimultaneasDelMismoPedidoDejanUnPago() PASSED
PedidosServiceApplicationTests > contextLoads() PASSED
PedidosSecurityTest > elDuenioSaleDelTokenNoDeUnaCabecera() PASSED
PedidosSecurityTest > conSoloLecturaNoPuedeCrear() PASSED
PedidosSecurityTest > sinTokenResponde401() PASSED
PedidosMetricasTest > milClientesDistintosNoCreanMilSeries() PASSED
TokenRelayConfigTest > copiaElTokenEnLaLlamadaSaliente() PASSED
BUILD SUCCESSFUL
```

**Ejemplo 5 · Entregar también libera**

La reserva no solo se deshace cuando falla el pago. Si al entregar nadie la borra, el conductor queda ocupado para siempre y su siguiente pedido recibe `409`. Esta clase escucha el evento `PedidoEntregado` y llama a `liberar`.

`pedidos-service/src/main/java/co/reparto/pedidos/saga/LiberarAlEntregar.java`

```java
package co.reparto.pedidos.saga;

import co.reparto.pedidos.conductor.ConductoresClient;
import co.reparto.pedidos.evento.PedidoEntregado;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.client.RestClientException;

/** Un pedido entregado deja libre a su conductor. */
@Component
public class LiberarAlEntregar {

    private static final Logger log = LoggerFactory.getLogger(LiberarAlEntregar.class);

    private final ConductoresClient conductores;

    public LiberarAlEntregar(ConductoresClient conductores) {
        this.conductores = conductores;
    }

    // Corre después del commit: solo se libera si la entrega quedó guardada
    @TransactionalEventListener
    public void alEntregar(PedidoEntregado evento) {
        try {
            conductores.liberar(evento.conductorId(), evento.pedidoId());
        } catch (RestClientException fallo) {
            // La entrega ya está guardada: se avisa y la reserva queda por limpiar
            log.warn("Pedido {} entregado, pero no se pudo liberar al conductor {}",
                    evento.pedidoId(), evento.conductorId());
        }
    }
}
```

Con los servicios encendidos, confirma un pedido, entrégalo y confirma otro con el mismo conductor. Tus números de pedido serán otros:

```salida
$ auth -X PUT localhost:8081/pedidos/1/confirmacion/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1,"conductor":null} -> 200
$ auth -X PUT localhost:8081/pedidos/1/entrega
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ENTREGADO","conductorId":1,"conductor":null} -> 200
$ auth -X PUT localhost:8081/pedidos/2/confirmacion/1
{"id":2,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1,"conductor":null} -> 200
```

Si `conductores-service` está caído al entregar, la entrega se guarda igual y el log avisa `no se pudo liberar al conductor`. Esa reserva queda pendiente de limpiar a mano: un sistema real la reintentaría.

#### Comprueba que funciona

1. Ejecuta las pruebas. Debes ver: todas en `PASSED`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Implementar `PedidoSagaOrquestador` en `pedidos-service`», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `PedidosSecurityTest` falla al arrancar, falta el `@MockitoBean` del orquestador.

### Tema 4: Prueba en caliente: confirmar y compensar con curl · Experto · 20 min

#### Explicación

Dos pedidos, dos conductores: uno que se puede cobrar y otro que la pasarela rechazará. El resultado correcto es un pedido `ASIGNADO` y otro `CANCELADO` con su conductor libre.

#### Ejemplos

```animacion
ms11-compensa
```

**Ejemplo 1 · Confirmar los dos**

Empieza limpio y arranca otra vez los cinco procesos del tema 1. Ya no hace falta el conector. Pide un token nuevo:

```bash
auth -X POST localhost:8082/conductores -d '{"nombre":"Carlos Ruiz","placa":"ABC123"}'
auth -X POST localhost:8082/conductores -d '{"nombre":"Marta Díaz","placa":"XYZ789"}'
crear 'Ana Gómez' 18000
crear 'Luis Peña' 999000
auth -X PUT localhost:8081/pedidos/1/confirmacion/1
auth -X PUT localhost:8081/pedidos/2/confirmacion/2
```

```salida
$ curl -s -X PUT localhost:8081/pedidos/1/confirmacion/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1,"conductor":null} -> 200

$ curl -s -X PUT localhost:8081/pedidos/2/confirmacion/2
{"id":2,"cliente":"Luis Peña","direccion":"Calle 80 # 15-20","valor":999000,"estado":"CANCELADO","conductorId":null,"conductor":null} -> 200
```

```salida
$ python3 pasarela.py
COBRADO {'valor': 18000, 'pedidoId': 1} clave=pedido-1 -> R-1
RECHAZADO {'valor': 999000, 'pedidoId': 2}: fondos insuficientes
```

```salida
$ docker compose exec -T postgres-pedidos psql -U pedidos -d pedidos -c "SELECT id, valor, estado, conductor_id FROM pedidos ORDER BY id"
 id | valor  |  estado   | conductor_id
----+--------+-----------+--------------
  1 |  18000 | ASIGNADO  |            1
  2 | 999000 | CANCELADO |
(2 rows)

$ docker compose exec -T postgres-conductores psql -U conductores -d conductores -c "SELECT pedido_id, conductor_id FROM reservas"
 pedido_id | conductor_id
-----------+--------------
         1 |            1
(1 row)

$ docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "SELECT pedido_id, valor, recibo FROM pagos"
 pedido_id | valor | recibo
-----------+-------+--------
         1 | 18000 | R-1
(1 row)
```

```salida
$ ./gradlew :pedidos-service:bootRun
INFO Pedido 1 confirmado
INFO Pedido 2 cancelado: pago rechazado, conductor liberado
```

Solo queda la reserva del pedido 1. Repetir la confirmación del pedido 2 devuelve lo mismo, `CANCELADO`, sin tocar nada.

#### Comprueba que funciona

1. Consulta `reservas`. Debes ver: una sola fila, la del pedido 1.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Prueba en caliente: confirmar y compensar con curl», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si hay dos, la rama de rechazo no llamó a `liberar`.

### Tema 5: Aislamiento semántico (estados intermedios visibles) · Experto · 25 min

#### Explicación

Una saga no está aislada: entre un paso y otro, cualquiera puede leer el pedido. Si lo mostraras como `ASIGNADO` antes de cobrar, el cliente vería una promesa que quizá retires.

Por eso hay estados `PENDIENTE_…`. Dicen la verdad en pantalla y actúan como candado: lo que exige un pedido confirmado se rechaza mientras tanto.

#### Ejemplos

```animacion
ms11-aislamiento
```

**Ejemplo 1 · Mirar en mitad de la saga**

Empieza limpio. Arranca la pasarela con `DEMORA=2 python3 pasarela.py`, crea a Carlos y dos pedidos de 18000. Lanza la confirmación en segundo plano y, un segundo después, pregunta:

```bash
auth -X PUT localhost:8081/pedidos/1/confirmacion/1 &
sleep 1
auth localhost:8081/pedidos/1
auth -X PUT localhost:8081/pedidos/1/entrega
auth -X PUT localhost:8081/pedidos/2/confirmacion/1
wait
```

```salida
$ curl -s -X GET localhost:8081/pedidos/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"PENDIENTE_PAGO","conductorId":1,"conductor":"Carlos Ruiz"} -> 200

$ curl -s -X PUT localhost:8081/pedidos/1/entrega
{"detail":"El pedido 1 no está asignado a un conductor","status":409,"title":"Conflict"} -> 409

$ curl -s -X PUT localhost:8081/pedidos/2/confirmacion/1
{"detail":"No se pudo reservar ese conductor; elige otro","status":409,"title":"Conflict"} -> 409
```

Mientras el cobro está en curso, el pedido dice `PENDIENTE_PAGO`, no se puede entregar y Carlos no se puede reservar para otro. Al terminar:

```salida
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1,"conductor":null} -> 200
```

#### Comprueba que funciona

1. Consulta el pedido durante la demora. Debes ver: `PENDIENTE_PAGO`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Aislamiento semántico (estados intermedios visibles)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si ya dice `ASIGNADO`, la pasarela no tiene la demora, o tardaste más de 2 segundos: pon `DEMORA=2` y repite.

### Tema 6: El error más común: confundir un timeout de red con un rechazo de negocio · Experto · 35 min

#### Explicación

Un rechazo (`422`) significa que **no** se cobró: se compensa. Un tiempo agotado significa que **no se sabe**: la pasarela pudo cobrar y perderse la respuesta. Compensar ahí cancela pedidos pagados.

Ante la duda, la saga deja el pedido en `PENDIENTE_PAGO` y contesta `202`. Más tarde se repite la confirmación: el cobro es idempotente, así que preguntar otra vez es seguro.

#### Ejemplos

```animacion
ms11-timeout
```

**Ejemplo 1 · La versión equivocada**

En el `catch` de la duda, cambia el `log.warn` y el `return pedido` por la compensación:

```java
            conductores.liberar(pedido.getConductorId(), pedido.getId());
            pedido.cancelar();
            return guardar(pedido);
```

Empieza limpio. La pasarela tardará 6 segundos en sus dos primeras respuestas, más que los 3 que espera `pagos-service`:

```bash
DEMORA=6 LENTAS=2 python3 pasarela.py
```

Crea a Carlos y un pedido de 18000, confírmalo y espera unos segundos:

```salida
$ curl -s -X PUT localhost:8081/pedidos/1/confirmacion/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CANCELADO","conductorId":null,"conductor":null} -> 200
```

```salida
$ DEMORA=6 LENTAS=2 python3 pasarela.py
COBRADO {'valor': 18000, 'pedidoId': 1} clave=pedido-1 -> R-1
clave repetida pedido-1: devuelvo el recibo R-1, no cobro
el cliente ya no esperaba la respuesta
```

```salida
$ docker compose exec -T postgres-pedidos psql -U pedidos -d pedidos -c "SELECT id, valor, estado, conductor_id FROM pedidos ORDER BY id"
 id | valor |  estado   | conductor_id
----+-------+-----------+--------------
  1 | 18000 | CANCELADO |
(1 row)

$ docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "SELECT pedido_id, valor, recibo FROM pagos"
 pedido_id | valor | recibo
-----------+-------+--------
(0 rows)
```

El cliente pagó (`R-1` en la pasarela) y su pedido está cancelado; tu base ni siquiera sabe del cobro.

La pasarela recibió **dos** peticiones con una sola confirmación: el cliente HTTP de `pedidos-service` (Apache HttpClient) repite una vez un `PUT` que responde `503`. Un motivo más para que todo paso sea idempotente.

**Ejemplo 2 · La versión correcta**

Repón el `catch` original, empieza limpio y repite:

```salida
$ curl -s -X PUT localhost:8081/pedidos/1/confirmacion/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"PENDIENTE_PAGO","conductorId":1,"conductor":null} -> 202
```

```salida
$ docker compose exec -T postgres-pedidos psql -U pedidos -d pedidos -c "SELECT id, valor, estado, conductor_id FROM pedidos ORDER BY id"
 id | valor |     estado     | conductor_id
----+-------+----------------+--------------
  1 | 18000 | PENDIENTE_PAGO |            1
(1 row)

$ docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "SELECT pedido_id, valor, recibo FROM pagos"
 pedido_id | valor | recibo
-----------+-------+--------
(0 rows)
```

```salida
$ ./gradlew :pedidos-service:bootRun
WARN Pedido 1: no se sabe si se cobró (ServiceUnavailable)
```

Cuando la pasarela vuelve a responder a tiempo, repite la misma confirmación:

```salida
$ curl -s -X PUT localhost:8081/pedidos/1/confirmacion/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1,"conductor":null} -> 200

$ docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "SELECT pedido_id, valor, recibo FROM pagos"
 pedido_id | valor | recibo
-----------+-------+--------
         1 | 18000 | R-1
(1 row)

$ docker compose exec -T postgres-conductores psql -U conductores -d conductores -c "SELECT pedido_id, conductor_id FROM reservas"
 pedido_id | conductor_id
-----------+--------------
         1 |            1
(1 row)
```

```salida
$ DEMORA=6 LENTAS=2 python3 pasarela.py
COBRADO {'pedidoId': 1, 'valor': 18000} clave=pedido-1 -> R-1
clave repetida pedido-1: devuelvo el recibo R-1, no cobro
el cliente ya no esperaba la respuesta
el cliente ya no esperaba la respuesta
clave repetida pedido-1: devuelvo el recibo R-1, no cobro
```

Un solo cargo y el mismo recibo. Aquí reintentas tú; en producción lo hace una tarea programada, con su propio token, que busca pedidos `PENDIENTE_…` antiguos. Si la compensación falla porque `conductores-service` está caído, el pedido sigue pendiente y el mismo reintento la completa.

#### Comprueba que funciona

1. Con la pasarela lenta, confirma un pedido. Debes ver: `202` y `PENDIENTE_PAGO`; al reintentar, `200` y `ASIGNADO`.

**Rompe y comprueba · 2 min:** pon lenta `pasarela.py` y confirma un pedido. Debe responder `202` en estado `PENDIENTE_PAGO` en lugar de quedarse colgado o duplicar la reserva; al reintentar pasa a `200` y `ASIGNADO`.

**Si no ves eso:** si responde `200` a la primera, la pasarela no está lenta: revisa `DEMORA` y `LENTAS`.

**Para ir más allá:** el [patrón Saga en microservices.io](https://microservices.io/patterns/data/saga.html).

## Autoevaluación del capítulo

```practica
id: ms11-saga
pregunta: Un patrón Saga coordina una operación que cruza varios servicios usando...
opciones:
- Una transacción ACID global
- [x] Una serie de pasos locales, cada uno con su acción COMPENSATORIA si algo falla
- Un bloqueo de toda la BD
- Un único servicio
pista: No hay transacción distribuida; se compensa.
paso: No se puede hacer un commit atómico entre varias BD.
paso: La saga ejecuta pasos y, si uno falla, deshace los previos con compensaciones.
```

```practica
id: ms11-compensacion
pregunta: Si en una saga ya se cobró pero falla el envío, la acción compensatoria sería...
opciones:
- Cobrar otra vez
- [x] Reembolsar el cobro
- Ignorar el error
- Borrar el pedido de la BD de otro servicio
pista: Deshacer lo ya hecho.
paso: El cobro fue un paso completado.
paso: Su compensación para revertirlo es el reembolso.
```
