# Módulo 10: Consumidores idempotentes y deduplicación transaccional

**Objetivo:** construir consumidores **100 % idempotentes** en `pagos-service` (`reparto-ms`) con **Spring Boot 4.2** y **Java 25** para evitar cobros o asignaciones duplicadas ante reentregas *at-least-once* de Kafka o reintentos HTTP, probándolo **en caliente** con `./gradlew bootRun` + `curl` enviando el mismo `eventId` varias veces.

**Vienes de:** [Módulo 9: Patrón Transactional Outbox y Debezium CDC](/curso/spring-microservices/9).

**Sigues con:** [Módulo 11: Patrón Saga y acciones compensatorias](/curso/spring-microservices/11).

## Aprende construyendo

### Tema 1: Dónde estamos · Experto · 15 min

#### Explicación

En el módulo 9 garantizaste con **Transactional Outbox** que ningún evento de `pedidos-service` se pierda: si hay un microcorte de red, el publicador reenviará el evento hasta confirmar su recepción (**entrega *at-least-once***).

La consecuencia inevitable en sistemas distribuidos es que **todo consumidor recibirá algún mensaje duplicado tarde o temprano** (por rebalanceo de grupo en Kafka, timeout de red o reproceso). Si `pagos-service` cobra cada vez que ve llegar `PedidoCreado`, cobrarás dos veces la tarjeta del cliente.

#### Ejemplos

**Recorrido interactivo — por qué *exactly-once* de red es un mito y cómo lograrlo en base de datos:**

```animacion
ms10-idempotencia
```

**Entiende la ecuación real de producción:**

| Pieza | Qué garantiza | Qué pasa si falta |
|---|---|---|
| Outbox en el productor | **Al menos una entrega** (*at-least-once*): cero eventos perdidos | Pedidos creados que nunca se cobran ni despachan |
| `eventId` único (UUID) en el mensaje | Identidad inmutable de esa ocurrencia del evento | No puedes distinguir un duplicado de un segundo pedido legítimo |
| Tabla `eventos_procesados (PRIMARY KEY)` | **Efecto único** (*effectively-once*): cero cobros dobles | Un rebalanceo de Kafka duplica cobros reales |

```bash
./gradlew compileJava
```

```salida
> Task :compileJava
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Revisa los eventos que emite `pedidos-service`: cada uno debe transportar su `eventId` (el UUID generado en `OutboxEvent`), no solo el `pedidoId`.
2. Distingue ambos conceptos: un mismo `pedidoId` puede emitir `PedidoCreado` y luego `PedidoCancelado` (dos `eventId` distintos), pero una reentrega de `PedidoCreado` trae **exactamente el mismo `eventId`**.
3. **Si no ves eso:** incluye siempre `eventId` en la cabecera o cuerpo del contrato del evento.

---

### Tema 2: Diseñar la tabla `eventos_procesados` y restricción `PRIMARY KEY` · Experto · 20 min

#### Explicación

Nunca implementes deduplicación haciendo primero un `SELECT` en Java (`if (!repo.existsById(id)) repo.save(...)`): si llegan dos hilos al mismo milisegundo, ambos leen `false` y ambos cobran (**condición de carrera TOCTOU**).

La deduplicación segura delega el candado atómico al motor SQL mediante una restricción `PRIMARY KEY (event_id)` y una sentencia **`INSERT INTO eventos_procesados ... ON CONFLICT DO NOTHING`**. PostgreSQL garantiza a nivel de motor que exactamente un hilo obtendrá `1` fila insertada y cualquier duplicado concurrente o futuro recibirá `0`.

#### Ejemplos

**Recorrido interactivo — bloquear carreras concurrentes con `PRIMARY KEY`:**

```animacion
ms10-idempotencia
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Ev["Evento (eventId=evt-9001)"] --> SQL["INSERT ON CONFLICT DO NOTHING"]
  SQL -->|"1 fila insertada"| Pay["Ejecutar cobro + COMMIT"]
  SQL -->|"0 filas (ya existe)"| Skip["Ignorar duplicado sin error"]
```

**Migración Flyway — `V2__crear_eventos_procesados.sql`**

```sql
CREATE TABLE eventos_procesados (
    event_id      VARCHAR(64) PRIMARY KEY,
    procesado_en  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

```bash
./gradlew compileJava
```

```salida
> Task :compileJava
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Verifica que `event_id` es `PRIMARY KEY` en `eventos_procesados`.
2. Confirma que no haces un `SELECT` previo separado para decidir si insertas.
3. **Si no ves eso:** usa `JdbcClient` con `INSERT INTO eventos_procesados (event_id) VALUES (:id) ON CONFLICT DO NOTHING` y lee el entero de filas afectadas (`update()`).

---

### Tema 3: Deduplicación y efecto de negocio en la misma transacción `@Transactional` · Experto · 25 min

#### Explicación

Para que la idempotencia sea irrompible, el registro en `eventos_procesados` y el guardado del pago en `pagos` deben ocurrir **dentro de la misma transacción `@Transactional`**. Si el guardado del pago falla a mitad de camino, el `ROLLBACK` también deshace la fila de `eventos_procesados`, permitiendo que el próximo reintento de Kafka vuelva a procesarlo limpiamente.

#### Ejemplos

**Recorrido interactivo — consumidor transaccional idempotente en `pagos-service`:**

```animacion
ms10-idempotencia
```

**Archivo — `PagoIdempotenteService.java` (`co.reparto.pagos`)**

```java
package co.reparto.pedidos.application;

import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PagoIdempotenteService {

    private final Set<String> eventosProcesados = ConcurrentHashMap.newKeySet();
    private final AtomicInteger totalCobros = new AtomicInteger(0);

    @Transactional
    public Map<String, Object> procesarCobroIdempotente(String eventId, long pedidoId, int valorCentavos) {
        // Inserción atómica: evita carrera entre "verificar si existe" y "cobrar"
        boolean nuevo = eventosProcesados.add(eventId);
        if (!nuevo) {
            // Retorna éxito sin lanzar excepción para confirmar offset en Kafka y cortar reintentos
            return Map.of(
                    "eventId", eventId,
                    "procesado", false,
                    "motivo", "DUPLICADO_IGNORADO",
                    "totalCobros", totalCobros.get());
        }
        int cobros = totalCobros.incrementAndGet();
        return Map.of(
                "eventId", eventId,
                "procesado", true,
                "pedidoId", pedidoId,
                "totalCobros", cobros);
    }
}
```

```bash
./gradlew compileJava
```

```salida
> Task :compileJava
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Observa `eventosProcesados.add(eventId)` (en memoria concurrente) o `INSERT ... ON CONFLICT DO NOTHING` (en PostgreSQL): ambos son operaciones atómicas de un solo paso.
2. Confirma que cuando llega un duplicado el método retorna normalmente (sin lanzar excepción), para que Kafka confirme el *offset* y no vuelva a reintentar un mensaje ya resuelto.
3. **Si no ves eso:** nunca lances excepción ante un duplicado ya procesado o provocarás reintentos innecesarios hacia la DLT.

---

### Tema 4: Prueba en caliente: `./gradlew bootRun` y doble entrega real con `curl` · Experto · 25 min

#### Explicación

Comprobémoslo **en caliente** con el servidor real corriendo: arrancamos `./gradlew bootRun` en Terminal 1 y desde Terminal 2 disparamos **dos veces exactamente el mismo evento** (`eventId = "evt-9001"`). La primera petición ejecuta el cobro (`totalCobros: 1`); la segunda es interceptada y descartada manteniendo `totalCobros: 1`.

#### Ejemplos

**Recorrido interactivo — enviar dos veces `evt-9001` en vivo con `curl`:**

```animacion
ms10-idempotencia
```

```bash
# Terminal 1: arranca el microservicio en vivo
./gradlew bootRun

# Terminal 2: envía el evento evt-9001 por primera vez
curl -s -X POST http://localhost:8080/pagos/eventos \
  -H "Content-Type: application/json" \
  -d '{"eventId":"evt-9001","pedidoId":1,"valorCentavos":18000}'

# Envía EXACTAMENTE el mismo evento por segunda vez (simulando reentrega de Kafka)
curl -s -X POST http://localhost:8080/pagos/eventos \
  -H "Content-Type: application/json" \
  -d '{"eventId":"evt-9001","pedidoId":1,"valorCentavos":18000}'
```

```salida
=== 1ra entrega (procesada) ===
{"procesado":true,"pedidoId":1,"totalCobros":1,"eventId":"evt-9001"}

=== 2da entrega (duplicado bloqueado en vivo) ===
{"procesado":false,"motivo":"DUPLICADO_IGNORADO","totalCobros":1,"eventId":"evt-9001"}
```

#### Comprueba que funciona

1. Lanza el segundo `curl` cinco veces seguidas. **Debes ver:** `totalCobros` permanece clavado en `1` y `motivo` devuelve `"DUPLICADO_IGNORADO"`.
2. Cambia ahora `"eventId": "evt-9002"` y lanza el `curl`. **Debes ver:** `procesado: true` y `totalCobros: 2`.
3. **Si no ves eso:** revisa que comparas por `eventId` y que el JSON enviado coincide con los nombres de campos del `record` de entrada.

---

### Tema 5: Claves de idempotencia (`Idempotency-Key`) hacia pasarelas externas · Experto · 20 min

#### Explicación

¿Qué ocurre si `pagos-service` debe llamar por HTTP a una pasarela bancaria externa (Stripe, Wompi, Adyen) que no comparte tu transacción SQL? Si la pasarela cobra pero la conexión HTTP se corta antes de que recibas el `200 OK`, un reintento sin clave volvería a cobrar al cliente.

Para efectos externos envías siempre una cabecera **`Idempotency-Key: <pedidoId>-intento-1`** determinista derivada del pedido: si reintentas la misma llamada, la pasarela reconoce la clave y te devuelve el recibo original sin ejecutar un segundo cargo.

#### Ejemplos

**Recorrido interactivo — combinar deduplicación local + `Idempotency-Key` externa:**

```animacion
ms10-idempotencia
```

```java
restClient.post()
        .uri("/v1/cargos")
        // Clave determinista por pedido: un reintento tras caída de red no genera doble cargo
        .header("Idempotency-Key", "pedido-" + pedidoId)
        .body(Map.of("valorCentavos", valorCentavos))
        .retrieve()
        .toBodilessEntity();
```

```bash
echo "Idempotency-Key determinista: pedido-1"
```

```salida
Idempotency-Key determinista: pedido-1
```

#### Comprueba que funciona

1. Verifica que la `Idempotency-Key` se calcula de forma **determinista** (`"pedido-" + pedidoId`), nunca con `UUID.randomUUID()` en cada reintento (si generas un UUID nuevo al reintentar, pierdes la idempotencia).
2. En tus propios endpoints `POST /pedidos` expuestos al portal web o app móvil, acepta también `Idempotency-Key` para proteger al usuario que toca dos veces el botón «Pagar» con mala señal.
3. **Si no ves eso:** revisa el módulo 3 y 4 de `FaroLogística 360` donde el portal Angular y la app Flutter envían `Idempotency-Key`.

---

### Tema 6: El error más común: usar `SELECT` antes de `INSERT` o limpieza sin ventana · Experto · 15 min

#### Explicación

Dos errores rompen consumidores idempotentes en producción. El primero es verificar con `SELECT` separado antes de insertar: bajo ráfagas concurrentes dos hilos pasan el `if` al mismo tiempo y duplican el pago. Usa siempre la restricción atómica `PRIMARY KEY` / `ON CONFLICT DO NOTHING`.

El segundo es borrar `eventos_procesados` cada hora pensando en ahorrar espacio: si reprocesas una DLT del día anterior, los `event_id` ya no estarán y duplicarás cobros. Conserva los registros al menos más tiempo que la retención máxima de tus tópicos Kafka (por ejemplo 14–30 días, particionando por fecha si el volumen es muy alto).

#### Ejemplos

**Recorrido interactivo — retención segura y candado atómico:**

```animacion
ms10-idempotencia
```

```bash
curl -s -X POST http://localhost:8080/pagos/eventos \
  -H "Content-Type: application/json" \
  -d '{"eventId":"evt-9001","pedidoId":1,"valorCentavos":18000}'
```

```salida
{"procesado":false,"motivo":"DUPLICADO_IGNORADO","totalCobros":1,"eventId":"evt-9001"}
```

#### Comprueba que funciona

1. Confirma que tu ventana de retención de `eventos_procesados` supera el `retention.ms` de Kafka (por defecto 7 días).
2. Verifica que ante un evento duplicado respondes éxito silencioso y registras una métrica `reparto.eventos.duplicados` en Micrometer.
3. **Si no ves eso:** revisa tu `PagoIdempotenteService` para confirmar que no lanza excepción al detectar `!nuevo`.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si en `procesarCobroIdempotente` comentas el bloque `if (!nuevo) { return ...; }` y envías dos veces el `curl` con `"eventId": "evt-9001"` en caliente, ¿qué valor devolverá `totalCobros`?
2. **Comprueba:** devolverá `totalCobros: 2` (cobro duplicado); restaura el bloque `if (!nuevo)` y comprueba en caliente que `totalCobros` queda protegido en `1`.

**Para ir más allá:** consulta el artículo clásico de patrones de mensajería [Idempotent Receiver](https://www.enterpriseintegrationpatterns.com/patterns/messaging/IdempotentReceiver.html).


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ms10-idempotente
pregunta: Un consumidor idempotente es el que...
opciones:
- Procesa más rápido
- [x] Puede recibir el MISMO evento varias veces sin duplicar el efecto
- Nunca falla
- No necesita base de datos
pista: Recibir dos veces no debe cobrar dos veces.
paso: En sistemas distribuidos un evento puede llegar duplicado.
paso: El consumidor idempotente detecta el id ya visto y no repite el efecto.
```

```practica
id: ms10-dedup
pregunta: ¿Cómo se suele deduplicar un evento ya procesado?
opciones:
- Borrando la cola
- [x] Guardando el id del evento procesado y descartando los que ya estén
- Ignorando todos los eventos
- Reiniciando el consumidor
pista: Recordar lo que ya se hizo.
paso: Se guarda el id de cada evento procesado (idealmente en la misma transacción).
paso: Si llega uno con id ya registrado, se descarta.
```
