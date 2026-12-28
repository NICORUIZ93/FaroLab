# Módulo 19: Capa anticorrupción (ACL): aislar sistemas externos

**Vienes de:** [Módulo 18: Integración de pasarela de pago en `pagos-service`](/curso/spring-microservices/18).

**Sigues con:** [Módulo 20: Event Sourcing y CQRS](/curso/spring-microservices/20).

La pasarela publicó una «versión nueva»: cambia nombres, manda el valor en centavos y envuelve todo en `data`. Hoy ese formato lo conocen tres clases de `pagos-service`.

**Objetivo:** que un solo paquete sepa cómo habla la pasarela, y que una regla impida saltárselo.

## Aprende construyendo

### Tema 1: Dónde estamos: el formato ajeno se cuela · Experto · 20 min

#### Explicación

Un **ACL** (*Anti-Corruption Layer*) es un traductor entre un sistema externo y tu modelo. Sin él, cada clase que lee la respuesta del proveedor depende de sus nombres.

Antes de construirlo, mira qué pasa cuando el proveedor cambia. La pasarela de práctica habla el formato 2 si se lo pides.

#### Ejemplos

```animacion
ms19-roto
```

Sustituye `pasarela.py` por esta versión:

**Archivo — `pasarela.py`**

<details>
<summary>Red de seguridad: ver código completo (116 líneas)</summary>

```python
# Pasarela de pagos de mentira, para el ejercicio: python3 pasarela.py
# Rechaza (402) los cargos de más de 500000. DEMORA=6 tarda 6 s en responder;
# con LENTAS=2 solo tardan las dos primeras respuestas
# Arranca con FALLAR=1 para que cobre la primera vez pero corte antes de responder
# POST /modo cambia DEMORA, PERDER_AVISOS y formato (1 o 2) en marcha. Con AVISOS_URL manda además un aviso firmado; con PERDER_AVISOS=1 ese aviso se pierde
import hashlib, hmac, json, os, sys, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

cargos = []          # todo lo que se le ha cobrado al cliente
por_clave = {}       # Idempotency-Key -> cargo ya hecho
fallos = int(os.environ.get('FALLAR', '0'))
demora = int(os.environ.get('DEMORA', '0'))
lentas = int(os.environ.get('LENTAS', '1000'))

avisos_url = os.environ.get('AVISOS_URL')
secreto = os.environ.get('SECRETO', 'secreto-de-practica')
perder = os.environ.get('PERDER_AVISOS') == '1'
formato = int(os.environ.get('FORMATO', '1'))  # 2 = la «versión nueva» de la pasarela

def como_ella(cargo):
    # la versión 2 cambia nombres, usa centavos y envuelve todo en "data"
    if formato == 1:
        return {k: cargo[k] for k in ('pedidoId', 'valor', 'recibo')}
    return {'id': cargo['recibo'], 'reference': f"pedido-{cargo['pedidoId']}",
            'amount_in_cents': cargo['valor'] * 100, 'status': 'APPROVED'}

def uno(cargo):
    return como_ella(cargo) if formato == 1 else {'data': como_ella(cargo)}

def respuesta_de(cargo):
    return {'recibo': cargo['recibo']} if formato == 1 else uno(cargo)

def avisar(cargo):
    time.sleep(1)
    cuerpo = json.dumps(uno(cargo))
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
        global fallos, demora, perder, formato
        datos = json.loads(self.leer())
        if self.path == '/modo':  # solo para practicar: cambia el comportamiento sin reiniciar
            demora = int(datos.get('demora', 0))
            perder = bool(datos.get('perderAvisos', False))
            formato = int(datos.get('formato', formato))  # si no viene, se conserva
            return self.responder({'demora': demora, 'perderAvisos': perder, 'formato': formato})
        clave = self.headers.get('Idempotency-Key')
        if clave in por_clave:
            print(f'clave repetida {clave}: devuelvo el recibo {por_clave[clave]["recibo"]}, no cobro')
            self.tardar()
            return self.responder(respuesta_de(por_clave[clave]))
        if datos['valor'] > 500000:
            print(f'RECHAZADO {datos}: fondos insuficientes')
            return self.responder({'motivo': 'fondos insuficientes'}, 402)
        recibo = {'recibo': f'R-{len(cargos) + 1}'}
        cargos.append({**datos, **recibo, 'clave': clave})
        if clave:
            por_clave[clave] = cargos[-1]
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
        self.responder(respuesta_de(por_clave[clave] if clave else cargos[-1]))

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
        self.responder(cargos if formato == 1 else {'data': [como_ella(c) for c in cargos]})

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

```bash
docker compose down -v
./gradlew bootJar
docker compose up -d --build --wait pagos-service

c() { curl -s -w ' -> %{http_code}\n' -X PUT -H 'Content-Type: application/json' -d "{\"valor\":$2}" localhost:8084/cobros/$1; }
m() { curl -s -w '\n' -d "$1" localhost:8099/modo; }
q() { docker compose exec -T postgres-pagos psql -U pagos -d pagos -c 'select pedido_id, valor, estado, recibo from pagos order by pedido_id'; }

m '{"formato":2}'
c 1 18000
sleep 3
q
curl -s -w ' -> %{http_code}\n' -X POST localhost:8084/conciliaciones
```

```salida
{"demora": 0, "perderAvisos": false, "formato": 2}
{"pedidoId":1,"recibo":null} -> 200
 pedido_id | valor |  estado  | recibo 
-----------+-------+----------+--------
         1 | 18000 | APROBADO | 
{...,"status":500,...,"path":"/conciliaciones"} -> 500
```

Lo peor no es el `500`: es el `200`. El pago quedó `APROBADO` **sin recibo**, y nadie se enteró.

#### Comprueba que funciona

`"recibo":null` con estado `200`, una fila sin recibo y la conciliación con `500`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos: el formato ajeno se cuela», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sale un recibo `R-1`, la pasarela sigue en formato 1: repite la línea `m` después de `docker compose up`.

---

### Tema 2: El traductor: un solo sitio que sabe · Experto · 30 min

#### Explicación

El **traductor** recibe el texto de la pasarela y devuelve `CargoConfirmado`: pedido, pesos y recibo. No llama a nadie ni guarda nada.

Ante la duda, **falla**: estado desconocido, referencia ajena, centavos sueltos o campos ausentes lanzan `FormatoDePasarelaException`. Un error visible es mejor que un `null` aprobado.

Todo va en un paquete nuevo, `pagos.pasarela`. `Traductor` no es `public`: nadie de fuera puede usarlo.

#### Ejemplos

```animacion
ms19-traductor
```

**Archivo — `pagos-service/src/main/java/co/reparto/pagos/pasarela/CargoConfirmado.java`**

```java
package co.reparto.pagos.pasarela;

/** Un cargo aprobado, dicho con nuestras palabras: pedido, pesos y recibo. */
public record CargoConfirmado(long pedidoId, int valor, String recibo) {
}
```

**Archivo — `pagos-service/src/main/java/co/reparto/pagos/pasarela/FormatoDePasarelaException.java`**

```java
package co.reparto.pagos.pasarela;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/** La pasarela dijo algo que no entendemos: mejor fallar que inventar. */
@ResponseStatus(HttpStatus.BAD_GATEWAY)
public class FormatoDePasarelaException extends RuntimeException {

    public FormatoDePasarelaException(String motivo) {
        super(motivo);
    }
}
```

**Archivo — `pagos-service/src/main/java/co/reparto/pagos/pasarela/Traductor.java`**

<details>
<summary>Red de seguridad: ver código completo (63 líneas)</summary>

```java
package co.reparto.pagos.pasarela;

import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** El único sitio que sabe cómo escribe la pasarela. No llama a nadie: entra texto, sale nuestro modelo. */
final class Traductor {

    private static final Pattern REFERENCIA = Pattern.compile("pedido-(\\d{1,18})");
    private static final JsonMapper JSON = JsonMapper.shared();

    private Traductor() {
    }

    /** Vacío si el cargo existe pero no está aprobado. */
    static Optional<CargoConfirmado> cargo(String texto) {
        return traducir(datos(texto));
    }

    static List<CargoConfirmado> lista(String texto) {
        var datos = datos(texto);
        if (!datos.isArray()) {
            throw new FormatoDePasarelaException("«data» no es una lista");
        }
        return datos.valueStream().map(Traductor::traducir).flatMap(Optional::stream).toList();
    }

    private static JsonNode datos(String texto) {
        try {
            return JSON.readTree(texto).path("data");
        } catch (JacksonException error) {
            throw new FormatoDePasarelaException("no es JSON");
        }
    }

    private static Optional<CargoConfirmado> traducir(JsonNode cargo) {
        switch (cargo.path("status").asString("")) {
            case "APPROVED" -> {
            }
            case "PENDING", "DECLINED" -> {
                return Optional.empty();
            }
            default -> throw new FormatoDePasarelaException("estado desconocido: " + cargo.path("status"));
        }
        var referencia = REFERENCIA.matcher(cargo.path("reference").asString(""));
        if (!referencia.matches()) {
            throw new FormatoDePasarelaException("referencia que no es nuestra: " + cargo.path("reference"));
        }
        long centavos = cargo.path("amount_in_cents").asLong(0);
        if (centavos <= 0 || centavos % 100 != 0 || centavos / 100 > Integer.MAX_VALUE) {
            throw new FormatoDePasarelaException("valor no válido: " + cargo.path("amount_in_cents"));
        }
        String recibo = cargo.path("id").asString("");
        if (recibo.isBlank()) {
            throw new FormatoDePasarelaException("cargo sin id");
        }
        return Optional.of(new CargoConfirmado(Long.parseLong(referencia.group(1)), (int) (centavos / 100), recibo));
    }
}
```

</details>

Sus pruebas usan ejemplos copiados de lo que manda la pasarela. No arrancan Spring ni usan la red:

**Archivo — `pagos-service/src/test/java/co/reparto/pagos/pasarela/TraductorTest.java`**

<details>
<summary>Red de seguridad: ver código completo (45 líneas)</summary>

```java
package co.reparto.pagos.pasarela;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

// Ejemplos copiados de lo que de verdad manda la pasarela. Sin Spring, sin red
class TraductorTest {

    private static String aviso(String estado, long centavos, String referencia) {
        return """
                {"data":{"id":"R-7","reference":"%s","amount_in_cents":%d,"status":"%s"}}"""
                .formatted(referencia, centavos, estado);
    }

    @Test
    void traduceCentavosYReferencia() {
        assertThat(Traductor.cargo(aviso("APPROVED", 1800000, "pedido-7")))
                .contains(new CargoConfirmado(7, 18000, "R-7"));
    }

    @Test
    void unRechazoNoEsUnCargo() {
        assertThat(Traductor.cargo(aviso("DECLINED", 1800000, "pedido-7"))).isEmpty();
    }

    @Test
    void unEstadoNuevoNoSeAdivina() {
        assertThatThrownBy(() -> Traductor.cargo(aviso("REVERSED", 1800000, "pedido-7")))
                .isInstanceOf(FormatoDePasarelaException.class);
    }

    @Test
    void elFormatoViejoFallaEnVezDeDevolverNulos() {
        assertThatThrownBy(() -> Traductor.cargo("{\"recibo\":\"R-7\"}"))
                .isInstanceOf(FormatoDePasarelaException.class);
    }

    @Test
    void noRedondeaCentavosSueltos() {
        assertThatThrownBy(() -> Traductor.cargo(aviso("APPROVED", 1800050, "pedido-7")))
                .isInstanceOf(FormatoDePasarelaException.class);
    }
}
```

</details>

```bash
./gradlew :pagos-service:test --tests '*TraductorTest'
```

```salida
TraductorTest > unRechazoNoEsUnCargo() PASSED
TraductorTest > traduceCentavosYReferencia() PASSED
TraductorTest > elFormatoViejoFallaEnVezDeDevolverNulos() PASSED
TraductorTest > noRedondeaCentavosSueltos() PASSED
TraductorTest > unEstadoNuevoNoSeAdivina() PASSED
```

#### Comprueba que funciona

Cinco pruebas en `PASSED`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El traductor: un solo sitio que sabe», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si no compila, revisa que la primera línea de cada archivo sea `package co.reparto.pagos.pasarela;`.

---

### Tema 3: La puerta del ACL · Experto · 35 min

#### Explicación

El traductor no basta: también hay que llevar detrás de la puerta la llamada HTTP, la firma y los **errores**. Si `PagosController` sigue capturando `ResourceAccessException`, todavía sabe cómo se habla con la pasarela.

`PasarelaClient` es la puerta: hacia dentro solo salen tipos y excepciones nuestros. El resto del servicio cambia poco: importa del paquete nuevo y deja de leer JSON.

#### Ejemplos

```animacion
ms19-puerta
```

```mermaid
flowchart LR
  p[pasarela] <-->|JSON con su formato| acl[paquete pagos.pasarela]
  acl <-->|CargoConfirmado| s[servicio y controladores]
  s --> db[(tabla pagos)]
```

Borra el `PasarelaClient.java` anterior y mueve `PagoRechazadoException.java`, `VerificadorDeFirma.java` y su prueba a la carpeta `pasarela` (cambiando la línea `package`):

**Archivo — `pagos-service/src/main/java/co/reparto/pagos/pasarela/PasarelaClient.java`**

<details>
<summary>Red de seguridad: ver código completo (54 líneas)</summary>

```java
package co.reparto.pagos.pasarela;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Supplier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;

/** La puerta del ACL: hacia dentro solo salen tipos y errores nuestros. */
@Component
public class PasarelaClient {

    private final RestClient http;

    public PasarelaClient(RestClient.Builder builder, @Value("${pasarela.url}") String url) {
        this.http = builder.baseUrl(url).build();
    }

    public String cobrar(long pedidoId, int valor) {
        String texto = sinRed(() -> http.post()
                .uri("/cargos")
                // La misma clave en cada reintento del mismo pedido
                .header("Idempotency-Key", "pedido-" + pedidoId)
                .body(Map.of("pedidoId", pedidoId, "valor", valor))
                .retrieve()
                .onStatus(estado -> estado.value() == 402, (peticion, respuesta) -> {
                    throw new PagoRechazadoException();
                })
                .body(String.class));
        return Traductor.cargo(texto)
                .orElseThrow(() -> new PasarelaSinRespuestaException("cargo sin aprobar todavía", null))
                .recibo();
    }

    public List<CargoConfirmado> cargos() {
        return Traductor.lista(sinRed(() -> http.get().uri("/cargos").retrieve().body(String.class)));
    }

    /** El cuerpo de un aviso ya verificado. Vacío si no es una aprobación. */
    public Optional<CargoConfirmado> leerAviso(String cuerpo) {
        return Traductor.cargo(cuerpo);
    }

    private static <T> T sinRed(Supplier<T> llamada) {
        try {
            return llamada.get();
        } catch (ResourceAccessException error) {
            throw new PasarelaSinRespuestaException("la pasarela no respondió", error);
        }
    }
}
```

</details>

**Archivo — `pagos-service/src/main/java/co/reparto/pagos/pasarela/PasarelaSinRespuestaException.java`**

```java
package co.reparto.pagos.pasarela;

/** No se sabe si cobró. */
public class PasarelaSinRespuestaException extends RuntimeException {

    public PasarelaSinRespuestaException(String motivo, Throwable causa) {
        super(motivo, causa);
    }
}
```

**Archivo — `pagos-service/src/main/java/co/reparto/pagos/AvisosController.java`**

```java
package co.reparto.pagos;

import co.reparto.pagos.pasarela.PasarelaClient;
import co.reparto.pagos.pasarela.VerificadorDeFirma;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AvisosController {

    private static final Logger log = LoggerFactory.getLogger(AvisosController.class);

    private final VerificadorDeFirma firma;
    private final PagosService pagos;
    private final PasarelaClient pasarela;

    public AvisosController(VerificadorDeFirma firma, PagosService pagos, PasarelaClient pasarela) {
        this.firma = firma;
        this.pagos = pagos;
        this.pasarela = pasarela;
    }

    // El cuerpo llega como texto: la firma se calcula sobre esos bytes, no sobre el objeto
    @PostMapping("/avisos/pasarela")
    public ResponseEntity<Void> recibir(@RequestHeader(value = "X-Firma", required = false) String cabecera,
            @RequestBody String cuerpo) {
        if (!firma.esValida(cabecera, cuerpo)) {
            log.warn("Aviso rechazado: firma no válida");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        pasarela.leerAviso(cuerpo).ifPresent(cargo -> {
            boolean cambio = pagos.aprobar(cargo.pedidoId(), cargo.valor(), cargo.recibo());
            log.info("Aviso del pedido {}: {}", cargo.pedidoId(), cambio ? "aprobado" : "sin cambios");
        });
        return ResponseEntity.ok().build(); // 200 también si es repetido
    }
}
```

**Archivo — `pagos-service/src/main/java/co/reparto/pagos/PagosService.java`**

<details>
<summary>Red de seguridad: ver código completo (56 líneas)</summary>

```java
package co.reparto.pagos;

import co.reparto.pagos.pasarela.PagoRechazadoException;
import co.reparto.pagos.pasarela.PasarelaClient;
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

**Archivo — `pagos-service/src/main/java/co/reparto/pagos/PagosController.java`**

```java
package co.reparto.pagos;

import co.reparto.pagos.pasarela.PasarelaSinRespuestaException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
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
        } catch (PasarelaSinRespuestaException error) {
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

**Archivo — `pagos-service/src/main/java/co/reparto/pagos/ConciliacionController.java`**

<details>
<summary>Red de seguridad: ver código completo (56 líneas)</summary>

```java
package co.reparto.pagos;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;
import co.reparto.pagos.pasarela.CargoConfirmado;
import co.reparto.pagos.pasarela.PasarelaClient;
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
        var cobrados = cargos.stream().map(CargoConfirmado::pedidoId).collect(Collectors.toSet());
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

**Archivo — `pagos-service/src/test/java/co/reparto/pagos/PagosIdempotentesTest.java`**

<details>
<summary>Red de seguridad: ver código completo (73 líneas)</summary>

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
import co.reparto.pagos.pasarela.PasarelaClient;
import co.reparto.pagos.pasarela.PasarelaSinRespuestaException;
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
        when(pasarela.cobrar(88, 18000)).thenThrow(new PasarelaSinRespuestaException("sin respuesta", null));
        assertThatThrownBy(() -> pagos.cobrar(88, 18000)).isInstanceOf(PasarelaSinRespuestaException.class);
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

En `compose.yaml`, la pasarela queda en el formato nuevo. Añade en su `environment`:

```yaml
      FORMATO: '2'
```

```bash
docker compose down -v
./gradlew bootJar
docker compose up -d --build --wait pagos-service

c 1 18000
sleep 3
q
curl -s localhost:8099/cargos
```

```salida
{"pedidoId":1,"recibo":"R-1"} -> 200
 pedido_id | valor |  estado  | recibo 
-----------+-------+----------+--------
         1 | 18000 | APROBADO | R-1
{"data": [{"id": "R-1", "reference": "pedido-1", "amount_in_cents": 1800000, "status": "APPROVED"}]}
```

```bash
m '{"demora":6,"perderAvisos":true}'
c 2 18000
curl -s -X POST localhost:8084/conciliaciones
```

```salida
{"demora": 6, "perderAvisos": true, "formato": 2}
{...,"status":503,...} -> 503
{"corregidos":["pedido 2: PENDIENTE -> APROBADO"],"revisar":[]}
```

Y si la pasarela vuelve a hablar de otra forma, ahora se nota y no se guarda nada falso:

```bash
m '{"formato":1}'
c 4 18000
q
```

```salida
{"demora": 0, "perderAvisos": false, "formato": 1}
{...,"status":502,...} -> 502
 ...
         4 |  18000 | PENDIENTE | 
```

#### Comprueba que funciona

Recibos presentes con el formato 2, y `502` con fila `PENDIENTE` con el formato 1.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «La puerta del ACL», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** un `500` al arrancar suele ser una clase que quedó repetida en el paquete viejo: borra la antigua.

---

### Tema 4: Que nadie se salte el ACL · Experto · 20 min

#### Explicación

Un ACL dura lo que dure la disciplina. ArchUnit, que ya usaste en el capítulo 15, la convierte en una prueba: fuera de `pagos.pasarela`, nadie puede usar el cliente HTTP ni leer JSON a mano.

#### Ejemplos

```animacion
ms19-regla
```

Añade en `pagos-service/build.gradle.kts`, dentro de `dependencies`:

```kotlin
	testImplementation("com.tngtech.archunit:archunit-junit5:1.5.1")
```

**Archivo — `pagos-service/src/test/java/co/reparto/pagos/FronteraTest.java`**

```java
package co.reparto.pagos;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

@AnalyzeClasses(packages = "co.reparto.pagos", importOptions = ImportOption.DoNotIncludeTests.class)
class FronteraTest {

    @ArchTest
    static final ArchRule soloElAclHablaConElExterior = noClasses()
            .that().resideOutsideOfPackage("co.reparto.pagos.pasarela..")
            .should().dependOnClassesThat()
            .resideInAnyPackage("org.springframework.web.client..", "tools.jackson..");
}
```

```bash
./gradlew :pagos-service:test --rerun
```

```salida
FronteraTest > soloElAclHablaConElExterior PASSED
...
BUILD SUCCESSFUL in 15s
```

Pruébala rompiéndola: añade a `ConciliacionController` el campo `private org.springframework.web.client.RestClient atajo;`

```bash
./gradlew :pagos-service:test --tests '*FronteraTest'
```

```salida
FronteraTest > soloElAclHablaConElExterior FAILED
BUILD FAILED in 3s
```

El informe en `build/reports/tests` nombra al culpable: `Field <co.reparto.pagos.ConciliacionController.atajo> has type <...RestClient>`.

#### Comprueba que funciona

Pasa sin el campo y falla con él. Quítalo al terminar.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Que nadie se salte el ACL», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si pasa con el campo puesto, comprueba el paquete de `@AnalyzeClasses`.

---

### Tema 5: Que las pruebas corran solas · Experto · 20 min

#### Explicación

Si ejecutas `./gradlew test` con todo apagado, fallan las pruebas `contextLoads` de `conductores` y `pedidos`: buscan la base de datos en tu máquina.

Una prueba que depende de lo que tengas encendido falla en CI y en el equipo de tu compañero. Con Testcontainers, cada una levanta su propio PostgreSQL.

#### Ejemplos

```animacion
ms19-pruebas
```

Añade en los `build.gradle.kts` de `conductores-service` y `pedidos-service`:

```kotlin
	testImplementation("org.springframework.boot:spring-boot-testcontainers")
	testImplementation("org.testcontainers:testcontainers-junit-jupiter")
	testImplementation("org.testcontainers:testcontainers-postgresql")
```

**Archivo — `conductores-service/src/test/java/co/reparto/conductores/ConductoresServiceApplicationTests.java`**

```java
package co.reparto.conductores;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

@SpringBootTest
@Testcontainers
class ConductoresServiceApplicationTests {

	// Un PostgreSQL propio para la prueba: no depende de lo que tengas encendido
	@Container
	@ServiceConnection
	static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17-alpine");

	@Test
	void contextLoads() {
	}

}
```

**Archivo — `pedidos-service/src/test/java/co/reparto/pedidos/PedidosServiceApplicationTests.java`**

```java
package co.reparto.pedidos;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

@SpringBootTest
@Testcontainers
class PedidosServiceApplicationTests {

	// Un PostgreSQL propio para la prueba: no depende de lo que tengas encendido
	@Container
	@ServiceConnection
	static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17-alpine");

	@Test
	void contextLoads() {
	}

}
```

```bash
docker compose down
./gradlew test --rerun-tasks --continue
```

```salida
...
BUILD SUCCESSFUL in 3m 12s
```

#### Comprueba que funciona

Con Docker encendido pero sin ningún contenedor tuyo, las 27 pruebas pasan.

**Rompe y comprueba · 2 min:** cambia el nombre de un campo en la respuesta JSON que procesa `Traductor.java` y ejecuta `TraductorTest`. El adaptador anticorrupción debe lanzar `FormatoDePasarelaException` en lugar de contaminar el dominio.

**Si no ves eso:** un `Could not find a valid Docker environment` significa que Docker no está encendido.

---

## Autoevaluación del capítulo

```practica
id: ms19-acl
pregunta: Cuando el proveedor externo cambia su formato (p. ej. el estado numérico pasa a texto), gracias al ACL hay que tocar...
opciones:
- Todo el dominio
- [x] Solo el adaptador (ACL); el dominio y los reportes no cambian
- La base de datos
- Los controladores
pista: El ACL contiene el cambio en un punto.
paso: El dominio solo conoce el modelo interno limpio.
paso: El cambio del proveedor se traduce en el ACL; el resto no se entera.
```

```practica
id: ms19-filtra
pregunta: ¿Qué problema evita el ACL al no dejar que el modelo externo "se filtre" por el sistema?
opciones:
- Que la app sea lenta
- [x] Que el formato ajeno (centavos, códigos) acople a todo el código y un cambio suyo rompa en muchos sitios
- Que falten pruebas
- Que no haya logs
pista: Sin ACL, el formato externo contamina el dominio.
paso: Si el objeto externo viaja por todas partes, cada capa depende de su formato.
paso: El ACL lo traduce una vez, aislando ese acoplamiento.
```
