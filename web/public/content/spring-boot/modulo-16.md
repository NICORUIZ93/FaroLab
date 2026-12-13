# Módulo 16: Integraciones en tiempo real: WebSockets y Server-Sent Events (SSE)

**Objetivo:** incorporar seguimiento y notificaciones en vivo a `reparto-api` con **Spring Boot 4.2** y **Java 25**, usando **WebSockets con STOMP** para telemetría GPS bidireccional y **Server-Sent Events (SSE)** con `SseEmitter` para empujar cambios de estado sobre HTTP estándar, todo verificado con pruebas de integración reales.

## Aprende construyendo

### Tema 1: Dónde estamos · Experto · 15 min

#### Explicación

Hasta el capítulo 15, `reparto-api` responde cuando un cliente pregunta (REST, WebFlux o GraphQL). Pero en logística el usuario no quiere presionar F5 para saber si su pedido ya salió de bodega o en qué esquina va el repartidor.

Si resuelves eso con `setInterval(fetch(...), 1000)` (**polling**), 2.000 clientes generan 2.000 consultas por segundo aunque el pedido no haya cambiado. En este capítulo agregamos `spring-boot-starter-websocket` para habilitar STOMP y usamos `SseEmitter` (ya incluido en `spring-boot-starter-webmvc`) para transmitir eventos reales solo cuando ocurre un cambio.

#### Ejemplos

**Recorrido interactivo — del polling destructivo a la dependencia de tiempo real:**

```animacion
sb18-rt-donde-estamos
```

**Entiende cada pieza antes de empezar (por qué existe y qué se rompe si falta):**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `spring-boot-starter-websocket` | Trae el servidor WebSocket y el soporte STOMP de Spring Messaging | No compilan `@EnableWebSocketMessageBroker` ni `@MessageMapping` |
| `spring-boot-starter-webmvc` | Incluye `SseEmitter` sobre Tomcat/Servlet sin dependencias extra | No puedes exponer endpoints `text/event-stream` con Spring MVC |
| `spring-boot-starter-jackson` | Serializa records Java a JSON tanto en STOMP como en SSE | Los clientes reciben errores de conversión al enviar o leer payloads |

**Archivo — `build.gradle.kts` (dependencias mínimas verificadas en Spring Boot 4.2)**

```kotlin
dependencies {
    implementation("org.springframework.boot:spring-boot-starter-webmvc")
    implementation("org.springframework.boot:spring-boot-starter-websocket")
    implementation("org.springframework.boot:spring-boot-starter-jackson")
    testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}
```

```bash
./gradlew compileJava
```

```salida
> Task :compileJava
BUILD SUCCESSFUL in 4s
```

#### Comprueba que funciona

1. Agrega `org.springframework.boot:spring-boot-starter-websocket` a tu `build.gradle.kts` y ejecuta `./gradlew compileJava`. **Debes ver:** `BUILD SUCCESSFUL` sin conflictos de versiones.
2. Verifica que `java --version` devuelve **Java 25** y tu plugin de Spring Boot es **4.2.0**.
3. **Si no ves eso:** ejecuta `./gradlew --refresh-dependencies` o revisa tu `JAVA_HOME`.

---

### Tema 2: WebSockets y STOMP: configurar el broker (`/ws-reparto`) · Experto · 25 min

#### Explicación

Un **WebSocket** inicia como una petición HTTP normal con cabecera `Upgrade: websocket` y, tras el *handshake*, mantiene una única conexión TCP abierta y bidireccional. Sin embargo, WebSocket crudo solo mueve texto o bytes: no sabe qué es un tópico, una sala ni una suscripción.

Por eso usamos **STOMP** (*Simple Text Oriented Messaging Protocol*) encima de WebSocket. STOMP define comandos claros (`CONNECT`, `SUBSCRIBE`, `SEND`, `DISCONNECT`) y destinos por prefijo: los mensajes que llegan a `/app/**` van a tus controladores Java, y el broker difunde las respuestas hacia `/topic/**`.

#### Ejemplos

**Recorrido interactivo — de sesiones manuales a broker STOMP declarativo:**

```animacion
sb18-websockets
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Driver["App Conductor"] -->|"STOMP SEND /app/pedidos/42/ubicacion"| Ctrl["TelemetriaController"]
  Ctrl -->|"@SendTo /topic/pedidos/42"| Broker["SimpleBroker (/topic)"]
  Broker -->|"PUSH JSON en vivo"| Portal["Portal Cliente"]
```

**Entiende cada línea de `WebSocketConfig`:**

| Método / Anotación | Qué hace | Qué pasa si falta |
|---|---|---|
| `@EnableWebSocketMessageBroker` | Activa el pipeline STOMP y el broker de mensajes en Spring | Los endpoints WebSocket nunca se registran |
| `enableSimpleBroker("/topic")` | Crea el broker en memoria que entrega mensajes a suscriptores | Las respuestas de `@SendTo` no llegan a ningún cliente |
| `setApplicationDestinationPrefixes("/app")` | Dirige mensajes `/app/...` a métodos `@MessageMapping` | El servidor ignora los `SEND` del cliente |
| `setAllowedOriginPatterns("http://localhost:*")` | Limita qué orígenes pueden abrir el *handshake* WebSocket | Bloquea al navegador por CORS o, si pones `*`, abre CSWSH |

**Archivo — `src/main/java/co/reparto/api/realtime/WebSocketConfig.java`**

```java
package co.reparto.api.realtime;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        registry.enableSimpleBroker("/topic");
        registry.setApplicationDestinationPrefixes("/app");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws-reparto")
                .setAllowedOriginPatterns("http://localhost:*");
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

1. Revisa que `WebSocketConfig` implementa `WebSocketMessageBrokerConfigurer` y declara ambos prefijos (`/topic` y `/app`). **Debes ver:** el proyecto compila limpio con `./gradlew compileJava`.
2. Confirma que en producción reemplazarías `"http://localhost:*"` por una propiedad externa (`${reparto.cors.origins}`) con tu dominio real.
3. **Si no ves eso:** revisa que la clase está anotada con `@Configuration` dentro del paquete base `co.reparto.api`.

---

### Tema 3: `@MessageMapping` y `@SendTo`: telemetría GPS en vivo · Experto · 35 min

#### Explicación

Con el broker listo, construimos el controlador que recibe las coordenadas del repartidor y las difunde a todos los clientes que observan ese pedido. Usamos dos `record` inmutables: `UbicacionDriver` (entrada del conductor) y `UbicacionEvento` (salida enriquecida con `pedidoId` y marca de tiempo del servidor).

En Spring Boot 4.2, el conversor JSON para `WebSocketStompClient` en pruebas es **`JacksonJsonMessageConverter`** (basado en Jackson 3), reemplazando al antiguo `MappingJackson2MessageConverter` de Spring Boot 3. Probar con `@SpringBootTest(webEnvironment = RANDOM_PORT)` valida el *handshake* TCP y la serialización real.

#### Ejemplos

**Recorrido interactivo — controlador STOMP y migración a `JacksonJsonMessageConverter` en Boot 4.2:**

```animacion
sb18-rt-telemetria
```

**Archivos — `UbicacionDriver.java`, `UbicacionEvento.java` y `TelemetriaController.java`**

```java
package co.reparto.api.realtime;

public record UbicacionDriver(double latitud, double longitud, String conductor) {
}
```

```java
package co.reparto.api.realtime;

import java.time.Instant;

public record UbicacionEvento(Long pedidoId, double latitud, double longitud, String conductor, Instant registradoEn) {
}
```

```java
package co.reparto.api.realtime;

import java.time.Instant;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.stereotype.Controller;

@Controller
public class TelemetriaController {

    @MessageMapping("/pedidos/{id}/ubicacion")
    @SendTo("/topic/pedidos/{id}")
    public UbicacionEvento actualizarUbicacion(
            @DestinationVariable Long id,
            UbicacionDriver entrada) {
        return new UbicacionEvento(
                id,
                entrada.latitud(),
                entrada.longitud(),
                entrada.conductor(),
                Instant.now());
    }
}
```

**Prueba real de punta a punta — `src/test/java/co/reparto/api/realtime/TelemetriaWebSocketTest.java`**

```java
package co.reparto.api.realtime;

import static org.assertj.core.api.Assertions.assertThat;

import java.lang.reflect.Type;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.messaging.converter.JacksonJsonMessageConverter;
import org.springframework.messaging.simp.stomp.StompFrameHandler;
import org.springframework.messaging.simp.stomp.StompHeaders;
import org.springframework.messaging.simp.stomp.StompSession;
import org.springframework.messaging.simp.stomp.StompSessionHandlerAdapter;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.messaging.WebSocketStompClient;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class TelemetriaWebSocketTest {

    @LocalServerPort
    private int puerto;

    @Test
    void publicaYRecibeUbicacionPorStompEnTiempoReal() throws Exception {
        WebSocketStompClient cliente = new WebSocketStompClient(new StandardWebSocketClient());
        cliente.setMessageConverter(new JacksonJsonMessageConverter());

        CompletableFuture<UbicacionEvento> recibido = new CompletableFuture<>();
        StompSession sesion = cliente
                .connectAsync("ws://localhost:" + puerto + "/ws-reparto", new StompSessionHandlerAdapter() { })
                .get(5, TimeUnit.SECONDS);

        sesion.subscribe("/topic/pedidos/42", new StompFrameHandler() {
            @Override
            public Type getPayloadType(StompHeaders headers) {
                return UbicacionEvento.class;
            }

            @Override
            public void handleFrame(StompHeaders headers, Object payload) {
                recibido.complete((UbicacionEvento) payload);
            }
        });

        sesion.send("/app/pedidos/42/ubicacion", new UbicacionDriver(4.6533, -74.0836, "Carlos Rojas"));

        UbicacionEvento evento = recibido.get(5, TimeUnit.SECONDS);
        assertThat(evento.pedidoId()).isEqualTo(42L);
        assertThat(evento.conductor()).isEqualTo("Carlos Rojas");
        assertThat(evento.latitud()).isEqualTo(4.6533);

        sesion.disconnect();
    }
}
```

```bash
./gradlew test --tests co.reparto.api.realtime.TelemetriaWebSocketTest
```

```salida
> Task :test

TelemetriaWebSocketTest > publicaYRecibeUbicacionPorStompEnTiempoReal() PASSED

BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Ejecuta `./gradlew test --tests co.reparto.api.realtime.TelemetriaWebSocketTest`. **Debes ver:** `publicaYRecibeUbicacionPorStompEnTiempoReal() PASSED` con `BUILD SUCCESSFUL`.
2. Observa que `@DestinationVariable` (y no `@PathVariable`) es la anotación obligatoria para leer `{id}` en un mensaje STOMP.
3. **Si no ves eso:** verifica que el destino enviado lleva el prefijo `/app` (`/app/pedidos/42/ubicacion`) mientras `@MessageMapping` solo declara `/pedidos/{id}/ubicacion`.

---

### Tema 4: Server-Sent Events (SSE) con `SseEmitter` y publicación en vivo · Experto · 35 min

#### Explicación

Cuando el cliente **solo escucha** actualizaciones del servidor (por ejemplo el cambio de estado `CREADO -> EN_CAMINO -> ENTREGADO`), abrir un WebSocket es innecesario. **Server-Sent Events (SSE)** mantiene una respuesta HTTP estándar con cabecera `Content-Type: text/event-stream` y envía líneas `id:`, `event:` y `data:` conforme ocurren los eventos.

Para mantener la arquitectura limpia, separamos el registro y envío en `SeguimientoSseService` (usando `ConcurrentHashMap<Long, Set<SseEmitter>>`) y dejamos al controlador `SeguimientoSseController` exponiendo `GET /pedidos/{id}/stream` y `POST /pedidos/{id}/estado`.

#### Ejemplos

**Recorrido interactivo — `SseEmitter` seguro frente a desconexiones:**

```animacion
sb18-sse
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Nav["Navegador / curl -N"] -->|"GET /pedidos/7/stream"| Svc["SeguimientoSseService"]
  Op["Operador"] -->|"POST /pedidos/7/estado"| Svc
  Svc -->|"event: estado (text/event-stream)"| Nav
```

**Entiende cada pieza de `SeguimientoSseService`:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `ConcurrentHashMap` + `newKeySet()` | Soporta suscripciones y envíos concurrentes sin `ConcurrentModificationException` | La app falla al conectar dos clientes al mismo tiempo |
| `Set.copyOf(grupo)` al iterar | Evita modificar el conjunto mientras se recorre si un emitter falla | Excepciones de concurrencia al limpiar clientes muertos |
| `onCompletion` / `onTimeout` / `onError` | Retira el `SseEmitter` apenas el cliente cierra o expira el timeout | Fuga de memoria en el heap |
| `id(...)` en `SseEmitter.event()` | Permite que el navegador envíe `Last-Event-ID` al reconectar | El cliente pierde eventos durante un microcorte de red |

**Archivo — `src/main/java/co/reparto/api/realtime/SeguimientoSseService.java`**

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

    private final Map<Long, Set<SseEmitter>> suscriptores = new ConcurrentHashMap<>();

    public SseEmitter suscribir(Long pedidoId) {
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
        for (SseEmitter emitter : Set.copyOf(grupo)) {
            try {
                emitter.send(SseEmitter.event()
                        .id(pedidoId + "-" + evento.ocurridoEn().toEpochMilli())
                        .name("estado")
                        .data(evento));
                entregados++;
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

@RestController
@RequestMapping("/pedidos")
public class SeguimientoSseController {

    private final SeguimientoSseService sseService;

    public SeguimientoSseController(SeguimientoSseService sseService) {
        this.sseService = sseService;
    }

    @GetMapping(value = "/{id}/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter seguirPedido(@PathVariable Long id) {
        return sseService.suscribir(id);
    }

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
./gradlew test --tests co.reparto.api.realtime.SeguimientoSseTest
```

```salida
> Task :test

SeguimientoSseTest > emitterMuertoSeLimpiaAlFallarElEnvio() PASSED
SeguimientoSseTest > empujaEventoSseAlClienteConectado() PASSED

BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Ejecuta `./gradlew test --tests co.reparto.api.realtime.SeguimientoSseTest`. **Debes ver:** las 2 pruebas en verde (`empujaEventoSseAlClienteConectado` y `emitterMuertoSeLimpiaAlFallarElEnvio`).
2. Si levantas `./gradlew bootRun`, abre una terminal con `curl -N http://localhost:8080/pedidos/7/stream` y en otra dispara `POST /pedidos/7/estado`. **Debes ver:** las líneas `id:`, `event:estado` y `data:{...}` al instante.
3. **Si no ves eso:** detrás de Nginx recuerda desactivar el buffering (`proxy_buffering off;`) o los chunks quedarán retenidos en memoria.

---

### Tema 5: Criterio de arquitectura: REST vs SSE vs WebSockets · Experto · 25 min

#### Explicación

Elegir mal el protocolo añade meses de mantenimiento en balanceadores, firewalls y sesiones. **REST** sigue siendo la mejor opción para comandos y consultas puntuales (crear un pedido, cobrar, consultar historial).

Usa **SSE** cuando solo el servidor empuja datos al cliente (seguimiento de entrega, alertas, streaming de tokens de IA): funciona sobre HTTP/2 multiplexado, atraviesa proxies corporativos sin fricción y el navegador reconecta automáticamente con `EventSource`. Reserva **WebSockets** únicamente cuando ambos lados envían mensajes frecuentes y de baja latencia (telemetría GPS continua, chat en vivo o edición colaborativa).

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

**Comparativa directa en producción:**

| Criterio | REST HTTP | SSE (`SseEmitter`) | WebSocket (STOMP) |
|---|---|---|---|
| Dirección | Petición -> Respuesta | Servidor -> Cliente | Bidireccional |
| Reconexión automática | Manual | Nativa (`EventSource` + `Last-Event-ID`) | Manual o librería cliente |
| Proxies y HTTP/2 | Nativo | Nativo (sin `Upgrade`) | Requiere soporte `Upgrade` |
| Caso ideal en `reparto-api` | `POST /pedidos` | `GET /pedidos/{id}/stream` | `/ws-reparto` (GPS del conductor) |

**Cliente nativo en navegador (sin dependencias extra):**

```typescript
const source = new EventSource('/pedidos/7/stream');
source.addEventListener('estado', (ev) => {
  const evento = JSON.parse((ev as MessageEvent).data);
  console.log('Estado en vivo:', evento.estado, evento.detalle);
});
```

```bash
curl -N http://localhost:8080/pedidos/7/stream
```

```salida
id:7-1797172867120
event:estado
data:{"pedidoId":7,"estado":"EN_CAMINO","detalle":"Salió de bodega norte"}
```

#### Comprueba que funciona

1. Revisa los dos flujos de `reparto-api`: el mapa del cliente recibiendo GPS usa WebSocket/STOMP, mientras la barra de estado del pedido usa SSE.
2. Verifica en DevTools (pestaña Network -> EventStream) que `EventSource` recibe `200 OK` con `Content-Type: text/event-stream`.
3. **Si no ves eso:** revisa que la respuesta no pasa por un filtro que comprima o almacene el cuerpo completo antes de enviarlo.

---

### Tema 6: El error más común: fugas de `SseEmitter` y CORS abierto en WebSockets · Experto · 25 min

#### Explicación

En producción, dos descuidos convierten el tiempo real en un incidente grave. El primero es guardar `SseEmitter` en un mapa sin retirar las conexiones muertas ni capturar `IOException`: cada pestaña cerrada deja un objeto retenido en memoria y además retrasa el apagado limpio de Tomcat (*graceful shutdown*) hasta 30 segundos esperando conexiones colgadas.

El segundo error es configurar `.setAllowedOrigins("*")` en el endpoint STOMP: si tu aplicación usa cookies de sesión, cualquier página externa maliciosa puede abrir un WebSocket en nombre del usuario (**Cross-Site WebSocket Hijacking**). La solución es restringir siempre con `.setAllowedOriginPatterns(...)` y proteger la limpieza con una prueba automatizada.

#### Ejemplos

**Recorrido interactivo — reproducir y sellar ambos fallos con prueba de regresión:**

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
            throw new IOException("Broken pipe: cliente cerró la pestaña");
        }
    };

    sseService.registrar(99L, emitterRoto);
    assertThat(sseService.suscriptoresActivos(99L)).isEqualTo(1);

    int entregados = sseService.publicar(99L, "ENTREGADO", "Firma digital");

    assertThat(entregados).isZero();
    assertThat(sseService.suscriptoresActivos(99L)).isZero();
}
```

```bash
./gradlew test
```

```salida
> Task :test

SeguimientoSseTest > emitterMuertoSeLimpiaAlFallarElEnvio() PASSED
SeguimientoSseTest > empujaEventoSseAlClienteConectado() PASSED
TelemetriaWebSocketTest > publicaYRecibeUbicacionPorStompEnTiempoReal() PASSED

BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Ejecuta `./gradlew test` y confirma que las 3 pruebas de tiempo real (`TelemetriaWebSocketTest` y `SeguimientoSseTest`) pasan juntas. **Debes ver:** `BUILD SUCCESSFUL` con 3 `PASSED`.
2. Revisa `WebSocketConfig`: nunca debe quedar `.setAllowedOrigins("*")` en producción.
3. **Si no ves eso:** revisa si el apagado del servidor espera 30 s por conexiones SSE abiertas; en `application.properties` puedes ajustar `spring.lifecycle.timeout-per-shutdown-phase=5s` y completar los emitters activos al detener la aplicación.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si en `SeguimientoSseService.publicar(...)` comentas la línea `grupo.remove(emitter);` dentro del `catch (IOException | IllegalStateException ex)` y vuelves a ejecutar `./gradlew test`, ¿qué aserción fallará exactamente?
2. **Comprueba:** `emitterMuertoSeLimpiaAlFallarElEnvio()` fallará en `assertThat(sseService.suscriptoresActivos(99L)).isZero()` porque encontró `1` suscriptor zombi en memoria; restaura la línea y vuelve a ver verde.

**Para ir más allá:** consulta la documentación oficial de [Spring WebSocket STOMP](https://docs.spring.io/spring-framework/reference/web/websocket/stomp.html) y [SseEmitter en Spring MVC](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-ann-async.html#mvc-ann-async-http-streaming).
