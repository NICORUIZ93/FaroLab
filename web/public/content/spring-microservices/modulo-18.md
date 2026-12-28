# Módulo 18: Integración de pasarela de pago en `pagos-service`

**Vienes de:** [Módulo 17: Anti-patrones y migración incremental con Strangler Fig](/curso/spring-microservices/17).

**Sigues con:** [Módulo 19: Capa anticorrupción (ACL): aislar sistemas externos](/curso/spring-microservices/19).

`pagos-service` ya cobra una sola vez por pedido. Falta lo que pasa cuando la pasarela **no contesta**: el cliente puede quedar cobrado sin que tú lo sepas.

**Objetivo:** que ningún cargo se pierda: guardar el intento antes de cobrar, recibir el aviso firmado de la pasarela y conciliar lo que aun así no cuadre.

## Aprende construyendo

### Tema 1: Dónde estamos: el silencio no es un «no» · Experto · 25 min

#### Explicación

`pagos-service` espera 3 segundos la respuesta de la pasarela. Si tarda más, responde `503`. Pero el cargo puede haberse hecho: solo se perdió la respuesta.

El código actual guarda la fila **después** de cobrar, así que en ese caso no queda rastro. Antes de cambiarlo, provócalo y míralo.

La pasarela de práctica gana dos cosas: `POST /modo`, para hacerla lenta sin reiniciarla, y un **aviso** firmado que manda después de cobrar.

#### Ejemplos

```animacion
ms18-hueco
```

Sustituye `pasarela.py` por esta versión:

**Archivo — `pasarela.py`**

<details>
<summary>Red de seguridad: ver código completo (101 líneas)</summary>

```python
# Pasarela de pagos de mentira, para el ejercicio: python3 pasarela.py
# Rechaza (402) los cargos de más de 500000. DEMORA=6 tarda 6 s en responder;
# con LENTAS=2 solo tardan las dos primeras respuestas
# Arranca con FALLAR=1 para que cobre la primera vez pero corte antes de responder
# POST /modo cambia DEMORA y PERDER_AVISOS en marcha. Con AVISOS_URL manda además un aviso firmado; con PERDER_AVISOS=1 ese aviso se pierde
import hashlib, hmac, json, os, sys, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

cargos = []          # todo lo que se le ha cobrado al cliente
por_clave = {}       # Idempotency-Key -> recibo ya entregado
fallos = int(os.environ.get('FALLAR', '0'))
demora = int(os.environ.get('DEMORA', '0'))
lentas = int(os.environ.get('LENTAS', '1000'))

avisos_url = os.environ.get('AVISOS_URL')
secreto = os.environ.get('SECRETO', 'secreto-de-practica')
perder = os.environ.get('PERDER_AVISOS') == '1'

def avisar(cargo):
    time.sleep(1)
    cuerpo = json.dumps({k: cargo[k] for k in ('pedidoId', 'valor', 'recibo')})
    t = int(time.time())
    firma = hmac.new(secreto.encode(), f'{t}.{cuerpo}'.encode(), hashlib.sha256).hexdigest()
    pedido = urllib.request.Request(avisos_url, cuerpo.encode(),
        {'Content-Type': 'application/json', 'X-Firma': f't={t},v1={firma}'})
    try:
        with urllib.request.urlopen(pedido, timeout=5) as respuesta:
            print(f'aviso de {cargo["recibo"]} entregado: {respuesta.status}')
    except OSError as error:
        print(f'aviso de {cargo["recibo"]} fallido: {error}')

class Pasarela(BaseHTTPRequestHandler):
    def do_POST(self):
        global fallos, demora, perder
        datos = json.loads(self.leer())
        if self.path == '/modo':  # solo para practicar: cambia el comportamiento sin reiniciar
            demora = int(datos.get('demora', 0))
            perder = bool(datos.get('perderAvisos', False))
            return self.responder({'demora': demora, 'perderAvisos': perder})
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
        if avisos_url and perder:
            print(f'el aviso de {recibo["recibo"]} se pierde')
        elif avisos_url:
            threading.Thread(target=avisar, args=(cargos[-1],)).start()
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
# En un contenedor hay que escuchar en todas las interfaces, no solo en localhost
ThreadingHTTPServer((os.environ.get('ESCUCHA', 'localhost'), 8099), Pasarela).serve_forever()
```

</details>

En `compose.yaml`, deja el bloque de la pasarela así:

```yaml
  pasarela:
    image: 'python:3.14-alpine'
    command: ['python3', '/pasarela.py']
    environment:
      ESCUCHA: 0.0.0.0
      AVISOS_URL: http://pagos-service:8084/avisos/pasarela
    ports:
      - '8099:8099'
    volumes:
      - './pasarela.py:/pasarela.py:ro'
```

Arranca solo lo de pagos, haz la pasarela lenta (6 s) y cobra:

```bash
docker compose down -v
./gradlew bootJar
docker compose up -d --build --wait pagos-service

# Atajos para este capítulo
c() { curl -s -w ' -> %{http_code}\n' -X PUT -H 'Content-Type: application/json' -d "{\"valor\":$2}" localhost:8084/cobros/$1; }
m() { curl -s -w '\n' -d "$1" localhost:8099/modo; }
q() { docker compose exec -T postgres-pagos psql -U pagos -d pagos -c 'select * from pagos order by pedido_id'; }

m '{"demora":6,"perderAvisos":true}'
c 1 18000
```

```salida
{"demora": 6, "perderAvisos": true}
{...,"status":503,"error":"Service Unavailable","path":"/cobros/1"} -> 503
```

Ahora compara lo que sabe cada lado:

```bash
docker compose exec -T postgres-pagos psql -U pagos -d pagos -c 'select pedido_id, valor, recibo from pagos'
curl -s localhost:8099/cargos
```

```salida
 pedido_id | valor | recibo 
-----------+-------+--------
(0 rows)
[{"pedidoId": 1, "valor": 18000, "recibo": "R-1", "clave": "pedido-1"}]
```

La pasarela cobró 18.000 y tu base no tiene nada.

#### Comprueba que funciona

`503`, cero filas en tu base y un cargo en la pasarela.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos: el silencio no es un «no»», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si responde `200`, el modo no quedó puesto: repite la línea `m` y comprueba que devuelve `"demora": 6`.

---

### Tema 2: Guardar el intento antes de cobrar · Experto · 30 min

#### Explicación

La regla: **primero se anota, después se cobra**. La fila nace `PENDIENTE` y cambia a `APROBADO` o `RECHAZADO` cuando se sabe. Un `PENDIENTE` significa «no sé si cobró», que es justo la verdad tras un tiempo de espera agotado.

`cobrar` deja de ser `@Transactional`: si la anotación y la llamada van en la misma transacción, el error la deshace y vuelves al hueco del tema 1.

`aprobar` es idempotente: la llamen una vez o tres, el resultado es el mismo.

#### Ejemplos

```animacion
ms18-pendiente
```

```mermaid
stateDiagram-v2
  [*] --> PENDIENTE: antes de cobrar
  PENDIENTE --> APROBADO: respuesta, aviso o conciliación
  PENDIENTE --> RECHAZADO: la pasarela dice que no
```

**Archivo — `pagos-service/src/main/resources/db/migration/V5__estado_del_pago.sql`**

```sql
-- Los pagos que ya existen se cobraron bien
ALTER TABLE pagos ADD COLUMN estado text NOT NULL DEFAULT 'APROBADO';
-- Desde ahora un pago nace sin confirmar
ALTER TABLE pagos ALTER COLUMN estado SET DEFAULT 'PENDIENTE';
```

**Archivo — `pagos-service/src/main/java/co/reparto/pagos/PagosService.java`**

<details>
<summary>Red de seguridad: ver código completo (54 líneas)</summary>

```java
package co.reparto.pagos;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

@Service
public class PagosService {

    private static final Logger log = LoggerFactory.getLogger(PagosService.class);

    private final JdbcClient jdbc;
    private final PasarelaClient pasarela;

    public PagosService(JdbcClient jdbc, PasarelaClient pasarela) {
        this.jdbc = jdbc;
        this.pasarela = pasarela;
    }

    // Sin @Transactional: el PENDIENTE debe quedar guardado antes de llamar a la pasarela
    public String cobrar(long pedidoId, int valor) {
        jdbc.sql("INSERT INTO pagos (pedido_id, valor) VALUES (?, ?) ON CONFLICT DO NOTHING")
                .params(pedidoId, valor)
                .update();
        var anterior = jdbc.sql("SELECT recibo FROM pagos WHERE pedido_id = ? AND estado = 'APROBADO'")
                .param(pedidoId).query(String.class).optional();
        if (anterior.isPresent()) {
            return anterior.get();
        }
        try {
            String recibo = pasarela.cobrar(pedidoId, valor);
            aprobar(pedidoId, valor, recibo);
            return recibo;
        } catch (PagoRechazadoException error) {
            jdbc.sql("UPDATE pagos SET estado = 'RECHAZADO' WHERE pedido_id = ? AND estado = 'PENDIENTE'")
                    .param(pedidoId).update();
            throw error;
        }
    }

    /** Lo usan el cobro, el aviso de la pasarela y la conciliación. Repetirlo no cambia nada. */
    public boolean aprobar(long pedidoId, int valor, String recibo) {
        int filas = jdbc.sql("""
                        UPDATE pagos SET estado = 'APROBADO', recibo = ?, cobrado_en = now()
                        WHERE pedido_id = ? AND valor = ? AND estado <> 'APROBADO'""")
                .params(recibo, pedidoId, valor)
                .update();
        if (filas == 1) {
            log.info("Cobrado el pedido {} por {}, recibo {}", pedidoId, valor, recibo);
        }
        return filas == 1;
    }
}
```

</details>

**Archivo — `pagos-service/src/main/java/co/reparto/pagos/PasarelaClient.java`**

```java
package co.reparto.pagos;

import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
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

    public List<Cargo> cargos() {
        return http.get().uri("/cargos").retrieve()
                .body(new ParameterizedTypeReference<List<Cargo>>() {
                });
    }

    public record Cargo(long pedidoId, int valor, String recibo) {
    }

    record Recibo(String recibo) {
    }
}
```

**Archivo — `pagos-service/src/test/java/co/reparto/pagos/PagosIdempotentesTest.java`**

<details>
<summary>Red de seguridad: ver código completo (72 líneas)</summary>

```java
package co.reparto.pagos;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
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
import org.springframework.web.client.ResourceAccessException;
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

    @Test
    void sinRespuestaQuedaPendienteYElAvisoLoAprueba() {
        when(pasarela.cobrar(88, 18000)).thenThrow(new ResourceAccessException("sin respuesta"));
        assertThatThrownBy(() -> pagos.cobrar(88, 18000)).isInstanceOf(ResourceAccessException.class);
        assertThat(estado(88)).isEqualTo("PENDIENTE");

        assertThat(pagos.aprobar(88, 1, "R-88")).isFalse(); // otro valor no aprueba
        assertThat(pagos.aprobar(88, 18000, "R-88")).isTrue();
        assertThat(pagos.aprobar(88, 18000, "R-88")).isFalse(); // aviso repetido
        assertThat(estado(88)).isEqualTo("APROBADO");
    }

    private String estado(long pedidoId) {
        return jdbc.sql("SELECT estado FROM pagos WHERE pedido_id = ?")
                .param(pedidoId).query(String.class).single();
    }
}
```

</details>

```bash
./gradlew :pagos-service:test --rerun
```

```salida
PagosIdempotentesTest > ochoPeticionesSimultaneasDelMismoPedidoDejanUnPago() PASSED
PagosIdempotentesTest > sinRespuestaQuedaPendienteYElAvisoLoAprueba() PASSED
BUILD SUCCESSFUL in 12s
```

#### Comprueba que funciona

Dos pruebas en `PASSED`: ocho peticiones a la vez dejan una fila, y un cobro sin respuesta queda `PENDIENTE` hasta que se aprueba.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Guardar el intento antes de cobrar», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** comprueba que Docker esté encendido: las pruebas levantan su propio PostgreSQL.

---

### Tema 3: El aviso firmado de la pasarela · Experto · 30 min

#### Explicación

Un **webhook** o aviso es una petición HTTP que la pasarela te hace cuando el pago se resuelve. Llega aunque tu llamada se haya cortado.

Cualquiera puede enviar un POST a tu URL, así que viene **firmado**: la cabecera trae la hora y un HMAC-SHA256 de «hora.cuerpo» con un secreto que solo conocen la pasarela y tú.

La firma se calcula sobre el texto tal como llegó. Si conviertes a objeto y vuelves a escribir el JSON, ya no coincide.

#### Ejemplos

```animacion
ms18-aviso
```

**Archivo — `pagos-service/src/main/java/co/reparto/pagos/VerificadorDeFirma.java`**

<details>
<summary>Red de seguridad: ver código completo (59 líneas)</summary>

```java
package co.reparto.pagos;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Clock;
import java.time.Duration;
import java.util.HexFormat;
import java.util.regex.Pattern;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** Comprueba la cabecera X-Firma: t=segundos,v1=HMAC-SHA256(t.cuerpo) */
@Component
public class VerificadorDeFirma {

    private static final Pattern FORMATO = Pattern.compile("t=(\\d{1,12}),v1=([0-9a-f]{64})");
    private static final Duration TOLERANCIA = Duration.ofMinutes(5);

    private final SecretKeySpec clave;
    private final Clock reloj;

    @Autowired
    public VerificadorDeFirma(@Value("${pasarela.secreto-avisos}") String secreto) {
        this(secreto, Clock.systemUTC());
    }

    VerificadorDeFirma(String secreto, Clock reloj) {
        this.clave = new SecretKeySpec(secreto.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        this.reloj = reloj;
    }

    public boolean esValida(String cabecera, String cuerpo) {
        var partes = FORMATO.matcher(cabecera == null ? "" : cabecera);
        if (!partes.matches()) {
            return false;
        }
        long edad = reloj.instant().getEpochSecond() - Long.parseLong(partes.group(1));
        if (Math.abs(edad) > TOLERANCIA.toSeconds()) {
            return false; // un aviso viejo, aunque su firma sea buena
        }
        byte[] esperada = firmar(partes.group(1) + "." + cuerpo);
        // isEqual tarda lo mismo acierte o no en el primer byte
        return MessageDigest.isEqual(esperada, HexFormat.of().parseHex(partes.group(2)));
    }

    byte[] firmar(String texto) {
        try {
            var mac = Mac.getInstance("HmacSHA256");
            mac.init(clave);
            return mac.doFinal(texto.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException error) {
            throw new IllegalStateException(error);
        }
    }
}
```

</details>

**Archivo — `pagos-service/src/main/java/co/reparto/pagos/AvisosController.java`**

```java
package co.reparto.pagos;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.json.JsonMapper;

@RestController
public class AvisosController {

    private static final Logger log = LoggerFactory.getLogger(AvisosController.class);

    private final VerificadorDeFirma firma;
    private final PagosService pagos;
    private final JsonMapper json;

    public AvisosController(VerificadorDeFirma firma, PagosService pagos, JsonMapper json) {
        this.firma = firma;
        this.pagos = pagos;
        this.json = json;
    }

    // El cuerpo llega como texto: la firma se calcula sobre esos bytes, no sobre el objeto
    @PostMapping("/avisos/pasarela")
    public ResponseEntity<Void> recibir(@RequestHeader(value = "X-Firma", required = false) String cabecera,
            @RequestBody String cuerpo) {
        if (!firma.esValida(cabecera, cuerpo)) {
            log.warn("Aviso rechazado: firma no válida");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        var aviso = json.readValue(cuerpo, Aviso.class);
        boolean cambio = pagos.aprobar(aviso.pedidoId(), aviso.valor(), aviso.recibo());
        log.info("Aviso del pedido {}: {}", aviso.pedidoId(), cambio ? "aprobado" : "sin cambios");
        return ResponseEntity.ok().build(); // 200 también si es repetido
    }

    record Aviso(long pedidoId, int valor, String recibo) {
    }
}
```

**Archivo — `pagos-service/src/main/java/co/reparto/pagos/ConciliacionController.java`**

<details>
<summary>Red de seguridad: ver código completo (54 líneas)</summary>

```java
package co.reparto.pagos;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

/** Compara los cargos de la pasarela con nuestra tabla. Uso interno: no se publica en el gateway. */
@RestController
public class ConciliacionController {

    private final JdbcClient jdbc;
    private final PasarelaClient pasarela;
    private final PagosService pagos;

    public ConciliacionController(JdbcClient jdbc, PasarelaClient pasarela, PagosService pagos) {
        this.jdbc = jdbc;
        this.pasarela = pasarela;
        this.pagos = pagos;
    }

    @PostMapping("/conciliaciones")
    public Informe conciliar() {
        var corregidos = new ArrayList<String>();
        var revisar = new ArrayList<String>();
        var cargos = pasarela.cargos();
        for (var cargo : cargos) {
            var mio = jdbc.sql("SELECT valor, estado FROM pagos WHERE pedido_id = ?")
                    .param(cargo.pedidoId()).query(Fila.class).optional();
            if (mio.isEmpty()) {
                revisar.add("pedido " + cargo.pedidoId() + ": cobrado en la pasarela y sin fila");
            } else if (mio.get().valor() != cargo.valor()) {
                revisar.add("pedido " + cargo.pedidoId() + ": valor distinto, nosotros "
                        + mio.get().valor() + ", pasarela " + cargo.valor());
            } else if (pagos.aprobar(cargo.pedidoId(), cargo.valor(), cargo.recibo())) {
                corregidos.add("pedido " + cargo.pedidoId() + ": " + mio.get().estado() + " -> APROBADO");
            }
        }
        var cobrados = cargos.stream().map(PasarelaClient.Cargo::pedidoId).collect(Collectors.toSet());
        jdbc.sql("SELECT pedido_id FROM pagos WHERE estado = 'APROBADO' ORDER BY pedido_id")
                .query(Long.class).list().stream()
                .filter(pedido -> !cobrados.contains(pedido))
                .forEach(pedido -> revisar.add("pedido " + pedido + ": aprobado aquí y sin cargo en la pasarela"));
        return new Informe(corregidos, revisar);
    }

    record Fila(int valor, String estado) {
    }

    public record Informe(List<String> corregidos, List<String> revisar) {
    }
}
```

</details>

La conciliación se explica en el tema 5. En `application.yml`, el bloque `pasarela` queda así:

```yaml
pasarela:
  url: http://localhost:8099
  # Solo de práctica. En producción llega por PASARELA_SECRETO_AVISOS
  secreto-avisos: secreto-de-practica
```

Compila, arranca de cero y cobra con la pasarela normal:

```bash
docker compose down -v
./gradlew bootJar
docker compose up -d --build --wait pagos-service

# Atajos para este capítulo
c() { curl -s -w ' -> %{http_code}\n' -X PUT -H 'Content-Type: application/json' -d "{\"valor\":$2}" localhost:8084/cobros/$1; }
m() { curl -s -w '\n' -d "$1" localhost:8099/modo; }
q() { docker compose exec -T postgres-pagos psql -U pagos -d pagos -c 'select pedido_id, valor, estado, recibo from pagos order by pedido_id'; }

c 1 18000
sleep 3
docker compose logs pasarela | grep -E 'COBRADO|aviso'
docker compose logs pagos-service | grep -E 'Cobrado|Aviso'
```

```salida
{"pedidoId":1,"recibo":"R-1"} -> 200
COBRADO {'pedidoId': 1, 'valor': 18000} clave=pedido-1 -> R-1
aviso de R-1 entregado: 200
Cobrado el pedido 1 por 18000, recibo R-1
Aviso del pedido 1: sin cambios
```

El aviso llegó cuando ya estaba aprobado: no cambia nada. Ahora con la pasarela lenta:

```bash
m '{"demora":6}'
c 2 18000
q
c 2 18000
```

```salida
{"demora": 6, "perderAvisos": false}
{...,"status":503,...} -> 503
 pedido_id | valor |  estado  | recibo 
-----------+-------+----------+--------
         1 | 18000 | APROBADO | R-1
         2 | 18000 | APROBADO | R-2
{"pedidoId":2,"recibo":"R-2"} -> 200
```

El cliente vio un `503`, pero el aviso ya había aprobado el pago. Al reintentar recibe su recibo sin un segundo cargo.

#### Comprueba que funciona

El pedido 2 queda `APROBADO` aunque la primera llamada fallara.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El aviso firmado de la pasarela», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** mira `docker compose logs pasarela`: `aviso ... fallido` indica que no llegó a `pagos-service`; revisa `AVISOS_URL`.

---

### Tema 4: Rechazar avisos falsos · Experto · 20 min

#### Explicación

Se rechazan tres cosas: un aviso sin firma, uno firmado con otro secreto y uno **viejo**, aunque su firma sea buena. Lo último impide que alguien capture un aviso real y lo reenvíe mañana.

La comparación usa `MessageDigest.isEqual`, que no revela por el tiempo de respuesta cuántos bytes acertaste.

Cada pasarela firma a su manera. Este formato imita el de Stripe. Wompi, muy usada en Colombia, calcula un SHA-256 de ciertos campos, la hora y tu secreto de eventos: lee siempre su documentación.

#### Ejemplos

```animacion
ms18-falso
```

**Archivo — `avisar.sh`**

```bash
# manda un aviso como lo haría la pasarela: bash avisar.sh '<json>' <secreto> [segundos de antigüedad]
t=$(( $(date +%s) - ${3:-0} ))
firma=$(printf '%s' "$t.$1" | openssl dgst -sha256 -hmac "$2" | awk '{print $NF}')
curl -s -o /dev/null -w '%{http_code}\n' -H 'Content-Type: application/json' \
  -H "X-Firma: t=$t,v1=$firma" -d "$1" localhost:8084/avisos/pasarela
```

```bash
B='{"pedidoId":4,"valor":900000,"recibo":"R-FALSO"}'
curl -s -o /dev/null -w '%{http_code}\n' -H 'Content-Type: application/json' -d "$B" localhost:8084/avisos/pasarela
bash avisar.sh "$B" otro-secreto
bash avisar.sh "$B" secreto-de-practica 3600
bash avisar.sh '{"pedidoId":1,"valor":18000,"recibo":"R-1"}' secreto-de-practica
```

```salida
401
401
401
200
```

Sin firma, con otro secreto y con una hora de antigüedad: `401`. El auténtico: `200`.

**Archivo — `pagos-service/src/test/java/co/reparto/pagos/VerificadorDeFirmaTest.java`**

```java
package co.reparto.pagos;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.HexFormat;
import org.junit.jupiter.api.Test;

class VerificadorDeFirmaTest {

    // Reloj quieto: la prueba no depende de cuándo se ejecute
    private final VerificadorDeFirma firma =
            new VerificadorDeFirma("secreto", Clock.fixed(Instant.ofEpochSecond(1000), ZoneOffset.UTC));
    private final String cuerpo = "{\"pedidoId\":7,\"valor\":18000,\"recibo\":\"R-1\"}";

    private String cabecera(long t, String texto) {
        return "t=" + t + ",v1=" + HexFormat.of().formatHex(firma.firmar(t + "." + texto));
    }

    @Test
    void aceptaLaFirmaBuena() {
        assertThat(firma.esValida(cabecera(1000, cuerpo), cuerpo)).isTrue();
    }

    @Test
    void rechazaUnCuerpoCambiado() {
        assertThat(firma.esValida(cabecera(1000, cuerpo), cuerpo.replace("18000", "1"))).isFalse();
    }

    @Test
    void rechazaUnAvisoViejo() {
        assertThat(firma.esValida(cabecera(100, cuerpo), cuerpo)).isFalse();
    }

    @Test
    void rechazaSiNoHayCabecera() {
        assertThat(firma.esValida(null, cuerpo)).isFalse();
    }
}
```

```bash
./gradlew :pagos-service:test --rerun
```

```salida
PagosIdempotentesTest > ochoPeticionesSimultaneasDelMismoPedidoDejanUnPago() PASSED
PagosIdempotentesTest > sinRespuestaQuedaPendienteYElAvisoLoAprueba() PASSED
VerificadorDeFirmaTest > rechazaSiNoHayCabecera() PASSED
VerificadorDeFirmaTest > rechazaUnAvisoViejo() PASSED
VerificadorDeFirmaTest > rechazaUnCuerpoCambiado() PASSED
VerificadorDeFirmaTest > aceptaLaFirmaBuena() PASSED
BUILD SUCCESSFUL in 12s
```

#### Comprueba que funciona

Tres `401`, un `200` y seis pruebas en `PASSED`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Rechazar avisos falsos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el aviso auténtico da `401`, el secreto de `avisar.sh` no es el de `application.yml`.

---

### Tema 5: Conciliar: la última red · Experto · 25 min

#### Explicación

Un aviso también se puede perder: tu servicio estaba caído o la red falló. **Conciliar** es pedir a la pasarela su lista de cargos y compararla con tu tabla.

Solo se corrige lo que no tiene duda: un cargo con el mismo pedido y el mismo valor. Lo demás se **informa** para que lo revise una persona.

En producción corre sola cada cierto tiempo (`@Scheduled`), pide la lista por fechas y su endpoint no se publica en el gateway.

#### Ejemplos

```animacion
ms18-conciliar
```

Pasarela lenta **y** avisos perdidos:

```bash
m '{"demora":6,"perderAvisos":true}'
c 3 18000
q
curl -s -X POST localhost:8084/conciliaciones
```

```salida
{"demora": 6, "perderAvisos": true}
{...,"status":503,...} -> 503
 ...
         3 | 18000 | PENDIENTE | 
{"corregidos":["pedido 3: PENDIENTE -> APROBADO"],"revisar":[]}
```

Un rechazo queda anotado como tal:

```bash
m '{}'
c 4 900000
q
```

```salida
{"demora": 0, "perderAvisos": false}
{...,"status":422,...} -> 422
 ...
         4 | 900000 | RECHAZADO | 
```

Y si tu base afirma algo que la pasarela no conoce, sale en `revisar`:

```bash
docker compose exec -T postgres-pagos psql -U pagos -d pagos -c "insert into pagos (pedido_id, valor, estado, recibo) values (99, 5000, 'APROBADO', 'R-X')"
curl -s -X POST localhost:8084/conciliaciones
```

```salida
INSERT 0 1
{"corregidos":[],"revisar":["pedido 99: aprobado aquí y sin cargo en la pasarela"]}
```

#### Comprueba que funciona

1. El pedido 3 pasa de `PENDIENTE` a `APROBADO`.
2. El 99 aparece en `revisar` y no se modifica.
3. Para terminar: `docker compose down -v`.

**Rompe y comprueba · 2 min:** altera el estado simulado de un pedido en `pasarela.py` sin cambiar `PagosService` y corre la conciliación. El caso discrepante aparecerá en `revisar` sin modificarse a ciegas; luego restáuralo.

**Si no ves eso:** la pasarela de práctica olvida sus cargos al reiniciarse; si la reiniciaste, todos tus aprobados saldrán en `revisar`.

---

## Autoevaluación del capítulo

```practica
id: ms18-idem
pregunta: Con una clave de idempotencia, si llega dos veces el mismo cobro, ¿cuántos cargos reales ocurren?
respuesta: 1
tolerancia: 0
pista: Lo viste con el pedido 2: reintentó y recibió el mismo R-2.
paso: El primer intento cobra y guarda el resultado por su clave.
paso: El segundo con la misma clave devuelve el guardado sin volver a cobrar: 1 cargo.
```

```practica
id: ms18-webhook
pregunta: ¿Cómo sabe tu servicio que un webhook vino de verdad de la pasarela y no de un atacante?
opciones:
- Porque llega por HTTPS
- [x] Verificando la firma HMAC del cuerpo con el secreto compartido
- Porque trae un id
- Porque el estado dice "aprobado"
pista: La pasarela firma el cuerpo con un secreto.
paso: Cualquiera puede enviar un POST a tu URL.
paso: Solo quien tiene el secreto produce la firma HMAC correcta, que tú verificas.
```
