# Módulo 17: Server-Sent Events (SSE) con `SseEmitter`

**Objetivo:** empujar actualizaciones de estado de pedidos en vivo sobre **HTTP estándar** (`text/event-stream`) en `reparto-api` con **Spring Boot 4.2** y **Java 25**, probándolo **en caliente** con `./gradlew bootRun` y dos terminales reales (`curl -N` y `POST`), evitando fugas de memoria con callbacks de limpieza y conectando clientes con `EventSource`.

## Aprende construyendo

### Tema 1: Dónde estamos · Experto · 15 min

#### Explicación

En el módulo 16 usaste WebSockets porque conductor y cliente necesitaban comunicación bidireccional. Pero cuando **solo el servidor empuja eventos** (barra de estado `CREADO -> EN_CAMINO -> ENTREGADO`, notificaciones o streaming de respuestas de IA), WebSocket añade complejidad innecesaria.

**Server-Sent Events (SSE)** funciona sobre **HTTP estándar** (`Content-Type: text/event-stream`), atraviesa proxies corporativos sin `Upgrade`, aprovecha HTTP/2 y viene incluido gratis dentro de `spring-boot-starter-webmvc` mediante **`SseEmitter`**.

#### Ejemplos

**Recorrido interactivo — por qué SSE reemplaza al polling y a WebSockets unidireccionales:**

```animacion
sb18-sse
```

**Entiende cada pieza de SSE antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `MediaType.TEXT_EVENT_STREAM_VALUE` | Indica al navegador y a `curl -N` que la respuesta es un flujo continuo | El cliente espera a que se cierre la respuesta completa |
| `onCompletion` / `onTimeout` / `onError` | Retira el `SseEmitter` apenas el cliente cierra la pestaña o vence el timeout | Fuga de memoria creciente y errores `Broken pipe` |
| `id(...)` en cada evento SSE | Permite al navegador enviar `Last-Event-ID` al reconectar | Se pierden actualizaciones tras microcortes de red |

```bash
./gradlew compileJava
```

```salida
> Task :compileJava
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Confirma que `spring-boot-starter-webmvc` ya está en tu `build.gradle.kts` (no necesitas ninguna dependencia extra para `SseEmitter`).
2. Ejecuta `./gradlew compileJava`. **Debes ver:** `BUILD SUCCESSFUL`.
3. **Si no ves eso:** revisa que usas Java 25 y Spring Boot 4.2.0.

---

### Tema 2: `SseEmitter` y limpieza segura en `SeguimientoSseService` · Experto · 25 min

#### Explicación

Para mantener el código limpio y seguro bajo concurrencia, creamos `SeguimientoSseService` con un `ConcurrentHashMap<Long, Set<SseEmitter>>`. Cada vez que un usuario abre el seguimiento de un pedido, registramos los tres callbacks obligatorios (`onCompletion`, `onTimeout`, `onError`) para eliminar su `SseEmitter` automáticamente al desconectarse.

Al publicar un cambio de estado, iteramos sobre una copia (`Set.copyOf(grupo)`) y envolvemos `emitter.send(...)` en `try/catch (IOException | IllegalStateException)` para retirar cualquier conexión muerta al instante.

#### Ejemplos

**Recorrido interactivo — proteger el mapa de suscriptores contra clientes desconectados:**

```animacion
sb18-sse
```

**Archivos — `EstadoPedidoEvento.java` y `SeguimientoSseService.java`**

```java
package co.reparto.api.realtime;

// Sello de tiempo del servidor para ordenar eventos en el cliente
import java.time.Instant;

// Payload inmutable serializado como JSON en cada evento SSE
public record EstadoPedidoEvento(Long pedidoId, String estado, String detalle, Instant ocurridoEn) {
}
```

```java
package co.reparto.api.realtime;

import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@Service
public class SeguimientoSseService {

    // Mapa concurrente porque múltiples hilos HTTP leen y escriben suscriptores
    private final Map<Long, Set<SseEmitter>> suscriptores = new ConcurrentHashMap<>();

    public SseEmitter suscribir(Long pedidoId) {
        // Timeout de 5 minutos para no dejar conexiones SSE abiertas indefinidamente
        SseEmitter emitter = new SseEmitter(300_000L);
        registrar(pedidoId, emitter);
        return emitter;
    }

    void registrar(Long pedidoId, SseEmitter emitter) {
        Set<SseEmitter> grupo = suscriptores.computeIfAbsent(pedidoId, id -> ConcurrentHashMap.newKeySet());
        grupo.add(emitter);

        Runnable limpiar = () -> {
            grupo.remove(emitter);
            if (grupo.isEmpty()) {
                suscriptores.remove(pedidoId, grupo);
            }
        };

        // Libera el emitter al cerrar o fallar para evitar fugas de memoria
        emitter.onCompletion(limpiar);
        emitter.onTimeout(limpiar);
        emitter.onError(ex -> limpiar.run());
    }

    public int publicar(Long pedidoId, String estado, String detalle) {
        Set<SseEmitter> grupo = suscriptores.get(pedidoId);
        if (grupo == null || grupo.isEmpty()) {
            return 0;
        }

        EstadoPedidoEvento evento = new EstadoPedidoEvento(pedidoId, estado, detalle, Instant.now());
        int entregados = 0;
        // Itera sobre copia para evitar ConcurrentModificationException al limpiar
        for (SseEmitter emitter : Set.copyOf(grupo)) {
            try {
                emitter.send(SseEmitter.event()
                        .id(pedidoId + "-" + evento.ocurridoEn().toEpochMilli())
                        .name("estado")
                        .data(evento));
                entregados++;
            // Descarta emisores de pestañas cerradas al primer intento fallido de envío
            } catch (IOException | IllegalStateException ex) {
                emitter.complete();
                grupo.remove(emitter);
            }
        }
        if (grupo.isEmpty()) {
            suscriptores.remove(pedidoId, grupo);
        }
        return entregados;
    }

    public int suscriptoresActivos(Long pedidoId) {
        Set<SseEmitter> grupo = suscriptores.get(pedidoId);
        return grupo == null ? 0 : grupo.size();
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

1. Revisa que `registrar(...)` configura `onCompletion`, `onTimeout` y `onError` antes de devolver el `SseEmitter`.
2. Observa `suscriptores.remove(pedidoId, grupo)`: evita dejar entradas vacías en el mapa cuando sale el último cliente de un pedido.
3. **Si no ves eso:** revisa que usaste `ConcurrentHashMap.newKeySet()` y no un `HashSet` no seguro para hilos.

---

### Tema 3: Exponer `/pedidos/{id}/stream` y publicar cambios de estado · Experto · 20 min

#### Explicación

`SeguimientoSseController` expone dos endpoints claros: `GET /pedidos/{id}/stream` (con `produces = MediaType.TEXT_EVENT_STREAM_VALUE`) para que clientes web o `curl -N` se suscriban, y `POST /pedidos/{id}/estado` para disparar una actualización real y saber exactamente cuántos suscriptores la recibieron.

#### Ejemplos

**Recorrido interactivo — conectar el controlador HTTP con `SeguimientoSseService`:**

```animacion
sb17-sse-vivo
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  T2["Terminal 2 / Navegador"] -->|"GET /pedidos/7/stream"| Svc["SeguimientoSseService"]
  T3["Terminal 3 (Operador)"] -->|"POST /pedidos/7/estado"| Svc
  Svc -->|"id + event:estado + data JSON"| T2
```

**Archivo — `src/main/java/co/reparto/api/realtime/SeguimientoSseController.java`**

```java
package co.reparto.api.realtime;

import java.util.Map;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

// Expone suscripción SSE y disparo de eventos sobre HTTP estándar
@RestController
@RequestMapping("/pedidos")
public class SeguimientoSseController {

    private final SeguimientoSseService sseService;

    public SeguimientoSseController(SeguimientoSseService sseService) {
        this.sseService = sseService;
    }

    // Indica al navegador que mantenga abierto el flujo EventSource
    @GetMapping(value = "/{id}/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter seguirPedido(@PathVariable Long id) {
        return sseService.suscribir(id);
    }

    // Devuelve cuántos suscriptores activos recibieron la notificación
    @PostMapping("/{id}/estado")
    public Map<String, Object> cambiarEstado(
            @PathVariable Long id,
            @RequestBody CambioEstadoRequest cuerpo) {
        int notificados = sseService.publicar(id, cuerpo.estado(), cuerpo.detalle());
        return Map.of("pedidoId", id, "estado", cuerpo.estado(), "notificados", notificados);
    }

    public record CambioEstadoRequest(String estado, String detalle) {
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

1. Verifica que `@GetMapping` declara explícitamente `produces = MediaType.TEXT_EVENT_STREAM_VALUE`.
2. Confirma que `POST /pedidos/{id}/estado` devuelve `notificados` para comprobar cuántos clientes estaban conectados.
3. **Si no ves eso:** revisa que la clase está anotada con `@RestController` y `@RequestMapping("/pedidos")`.

---

### Tema 4: Prueba en caliente: `bootRun` + dos terminales reales con `curl -N` · Experto · 25 min

#### Explicación

Aquí comprobamos el sistema **en caliente** (servidor real corriendo + dos terminales vivas interactuando en tiempo real, no un test simulado):

1. En **Terminal 1** arrancas `reparto-api` con `./gradlew bootRun`.
2. En **Terminal 2** abres la suscripción en vivo con `curl -N http://localhost:8080/pedidos/7/stream` (la bandera `-N` desactiva el buffering de `curl` para ver cada evento al instante).
3. En **Terminal 3** envías el cambio de estado con `curl -X POST` y ves el evento aparecer en vivo en Terminal 2.

#### Ejemplos

**Recorrido interactivo — flujo real en caliente con `./gradlew bootRun` y `curl -N`:**

```animacion
sb17-sse-vivo
```

```bash
# Terminal 1: arranca el servidor real
./gradlew bootRun

# Terminal 2: suscríbete al stream en vivo (queda escuchando)
curl -N http://localhost:8080/pedidos/7/stream

# Terminal 3: dispara un cambio de estado real
curl -s -X POST http://localhost:8080/pedidos/7/estado \
  -H "Content-Type: application/json" \
  -d '{"estado":"EN_CAMINO","detalle":"Salió de bodega norte"}'
```

```salida
=== Respuesta en Terminal 3 ===
{"estado":"EN_CAMINO","notificados":1,"pedidoId":7}

=== Stream recibido en vivo en Terminal 2 ===
id:7-1797176705748
event:estado
data: {"pedidoId":7,"estado":"EN_CAMINO","detalle":"Salió de bodega norte","ocurridoEn":"2026-12-13T15:45:05.748214Z"}
```

#### Comprueba que funciona

1. Ejecuta las 3 terminales en tu computador. **Debes ver:** `notificados: 1` en Terminal 3 y las 3 líneas `id:`, `event:estado`, `data:` aparecer instantáneamente en Terminal 2.
2. Cierra Terminal 2 con `Ctrl+C` y vuelve a lanzar el `POST` en Terminal 3. **Debes ver:** `notificados: 0` porque el servidor limpió el suscriptor desconectado.
3. **Si no ves eso:** asegúrate de pasar `-N` (`--no-buffer`) a `curl` y, si estás detrás de Nginx, configura `proxy_buffering off;`.

---

### Tema 5: Cliente navegador con `EventSource` y criterio REST vs SSE vs WebSocket · Experto · 20 min

#### Explicación

En el navegador no necesitas ninguna librería para consumir SSE: el estándar **`EventSource`** viene integrado, abre la conexión HTTP, escucha eventos por nombre (`addEventListener('estado', ...)`) y **reconecta automáticamente** enviando la cabecera `Last-Event-ID` tras cualquier corte breve de red.

Como regla de arquitectura: usa **REST** para comandos y consultas; **SSE** cuando solo el servidor empuja datos; y **WebSocket** únicamente cuando ambos lados envían mensajes frecuentes y bidireccionales.

#### Ejemplos

**Recorrido interactivo — matriz práctica de decisión y cliente `EventSource`:**

```animacion
sb18-elegir-rt
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Need{"¿Quién envía eventos?"} -->|"Solo petición/respuesta"| REST["REST HTTP"]
  Need -->|"Solo servidor -> cliente"| SSE["SSE (EventSource)"]
  Need -->|"Ambos sentidos frecuentes"| WS["WebSocket (STOMP)"]
```

**Cliente nativo en navegador (`EventSource`):**

```typescript
const source = new EventSource('/pedidos/7/stream');
source.addEventListener('estado', (ev) => {
  const evento = JSON.parse((ev as MessageEvent).data);
  console.log('Estado en vivo:', evento.estado, evento.detalle);
});
```

```bash
curl -i -N http://localhost:8080/pedidos/7/stream | head -n 4
```

```salida
HTTP/1.1 200
Content-Type: text/event-stream;charset=UTF-8
Transfer-Encoding: chunked
```

#### Comprueba que funciona

1. Abre DevTools (pestaña Network -> EventStream) sobre tu página con `EventSource`. **Debes ver:** cada evento `estado` listado en tiempo real.
2. Reinicia `./gradlew bootRun` durante 2 segundos y observa que `EventSource` reconecta solo sin escribir código de reintento.
3. **Si no ves eso:** revisa que la respuesta incluye `Content-Type: text/event-stream`.

---

### Tema 6: El error más común: fugas de memoria y apagado colgado por `SseEmitter` · Experto · 20 min

#### Explicación

En producción, omitir los callbacks de limpieza o ignorar `IOException` al escribir en un `SseEmitter` muerto provoca dos problemas: primero, la memoria heap crece sin parar por cada pestaña cerrada; segundo, al detener el servidor (*graceful shutdown*), Tomcat espera hasta 30 segundos intentando cerrar conexiones SSE abiertas.

Protege tu servicio limpiando siempre en `catch (IOException | IllegalStateException)` y agrega una prueba de regresión (`SeguimientoSseTest`) para impedir que alguien borre esa limpieza en el futuro.

#### Ejemplos

**Recorrido interactivo — reproducir y sellar la fuga de `SseEmitter`:**

```animacion
sb18-rt-error-fugas
```

**Prueba de regresión — `emitterMuertoSeLimpiaAlFallarElEnvio` en `SeguimientoSseTest.java`**

```java
@Test
void emitterMuertoSeLimpiaAlFallarElEnvio() {
    SseEmitter emitterRoto = new SseEmitter(1000L) {
        @Override
        public void send(SseEventBuilder builder) throws IOException {
            // Simula una conexión cerrada por el navegador durante el envío
            throw new IOException("Broken pipe: cliente cerró la pestaña");
        }
    };

    // Registra el emitter defectuoso para verificar su conteo inicial
    sseService.registrar(99L, emitterRoto);
    assertThat(sseService.suscriptoresActivos(99L)).isEqualTo(1);

    int entregados = sseService.publicar(99L, "ENTREGADO", "Firma digital");

    assertThat(entregados).isZero();
    // Protege contra regresiones que dejarían emitters muertos en memoria
    assertThat(sseService.suscriptoresActivos(99L)).isZero();
}
```

```bash
./gradlew test --tests co.reparto.api.realtime.SeguimientoSseTest
```

```salida
> Task :test

SeguimientoSseTest > emitterMuertoSeLimpiaAlFallarElEnvio() PASSED
SeguimientoSseTest > empujaEventoSseAlClienteConectado() PASSED

BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Ejecuta `./gradlew test --tests co.reparto.api.realtime.SeguimientoSseTest`. **Debes ver:** 2/2 pruebas en verde.
2. Si notas que el apagado del servidor espera 30 s por conexiones SSE abiertas, configura `spring.lifecycle.timeout-per-shutdown-phase=5s` en `application.properties`.
3. **Si no ves eso:** revisa que el `catch` llama tanto a `emitter.complete()` como a `grupo.remove(emitter)`.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si en `SeguimientoSseService.publicar(...)` comentas `grupo.remove(emitter);` dentro del `catch` y ejecutas `./gradlew test`, ¿qué aserción fallará?
2. **Comprueba:** `emitterMuertoSeLimpiaAlFallarElEnvio()` fallará esperando `0` suscriptores activos porque quedó `1` zombi retenido; restaura la línea y verifica verde de nuevo.

**Para ir más allá:** consulta la documentación oficial de [HTTP Streaming y SseEmitter en Spring MVC](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-ann-async.html#mvc-ann-async-http-streaming).
