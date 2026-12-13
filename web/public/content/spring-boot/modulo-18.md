# Módulo 18: Integraciones en tiempo real: WebSockets y Server-Sent Events (SSE)

**Objetivo:** construir notificaciones y seguimiento en vivo en `reparto-api` con Spring Boot usando **WebSockets (STOMP)** para comunicación bidireccional y **Server-Sent Events (SSE)** con `SseEmitter` para streaming HTTP unidireccional sin saturar el servidor con polling.

## Aprende construyendo

### Tema 1: WebSockets bidireccionales con STOMP en Spring Boot · Experto · 50 min

#### Explicación

Preguntar al servidor cada segundo con `setInterval(fetch(...), 1000)` (**polling**) genera miles de peticiones vacías cuando nada ha cambiado. **WebSocket** establece una única conexión TCP persistente y bidireccional donde servidor y cliente intercambian mensajes en milisegundos.

Sobre WebSocket usamos el subprotocolo **STOMP** (`spring-boot-starter-websocket`) para enrutar mensajes por tópicos (`/topic/pedidos/{id}`) con suscripciones limpias, *heartbeats* y control explícito de orígenes permitidos.

#### Ejemplos

**Qué vas a lograr visualmente en este módulo:**

![Evidencia de tiempo real en Spring Boot: STOMP WebSocket sobre /ws-reparto y streaming SSE text/event-stream](./figures/sb18-websockets-sse.png)

**Recorrido interactivo — de polling destructivo a WebSockets con STOMP:**

```animacion
sb18-websockets
```

**Entiende cada pieza antes de programar (por qué existe y qué se rompe si falta):**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `@EnableWebSocketMessageBroker` + STOMP | Enruta mensajes por tópicos (`/topic/...`) en una conexión persistente | Tienes que gestionar sesiones y broadcast manualmente o caer en polling |
| `onCompletion` / `onTimeout` / `onError` en `SseEmitter` | Libera la referencia del cliente apenas cierra la pestaña | Fuga de memoria y `AsyncRequestNotUsableException` en cada evento |
| Elegir SSE vs WebSocket según dirección | Evita complejidad innecesaria cuando solo el servidor empuja datos | Mantienes un protocolo bidireccional y proxies complejos sin necesitarlo |

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Cond["App Conductor"] -->|"STOMP SEND /app/ubicacion"| Broker["Spring MessageBroker (/topic)"]
  Broker -->|"PUSH /topic/pedidos/1"| Web["Portal Cliente en vivo"]
```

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
STOMP endpoint activo en ws://localhost:8080/ws-reparto
```

#### Comprueba que funciona

1. Conecta un cliente STOMP a `ws://localhost:8080/ws-reparto` y suscríbete a `/topic/pedidos/1`. **Debes ver:** trama `CONNECTED` y los mensajes de ubicación apenas se publiquen.
2. Verifica que `setAllowedOriginPatterns` nunca queda abierto con `*` sin control de sesión en producción.
3. **Si no ves eso:** revisa que agregaste `org.springframework.boot:spring-boot-starter-websocket` en `build.gradle.kts`.

---

### Tema 2: Server-Sent Events (SSE) con SseEmitter · Experto · 45 min

#### Explicación

**Server-Sent Events (SSE)** permite que el servidor empuje actualizaciones en vivo al navegador sobre **HTTP estándar** (`Content-Type: text/event-stream`), sin cambiar de protocolo. Es ideal para barras de progreso, alertas de estado de un pedido o respuestas en streaming de modelos de IA.

En Spring MVC usas **`SseEmitter`** con un tiempo de expiración explícito y registras siempre los tres callbacks de limpieza (`onCompletion`, `onTimeout`, `onError`) para eliminar conexiones cerradas y evitar fugas de memoria.

#### Ejemplos

**Recorrido interactivo — evitar fugas de memoria en `SseEmitter`:**

```animacion
sb18-sse
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Nav["Navegador (EventSource)"] -->|"GET /pedidos/1/stream"| API["Spring SseEmitter"]
  API -->|"event: estado (text/event-stream)"| Nav
```

**Archivo — `src/main/java/co/reparto/api/realtime/EventosSseController.java`**

```java
package co.reparto.api.realtime;

import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
public class EventosSseController {

    private final Map<Long, Set<SseEmitter>> suscriptores = new ConcurrentHashMap<>();

    @GetMapping(value = "/pedidos/{id}/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter seguirPedido(@PathVariable Long id) {
        SseEmitter emitter = new SseEmitter(300_000L);
        Set<SseEmitter> grupo = suscriptores.computeIfAbsent(id, k -> ConcurrentHashMap.newKeySet());
        grupo.add(emitter);
        Runnable limpiar = () -> grupo.remove(emitter);
        emitter.onCompletion(limpiar);
        emitter.onTimeout(limpiar);
        emitter.onError(ex -> limpiar.run());
        return emitter;
    }
}
```

```bash
curl -N http://localhost:8080/pedidos/1/stream
```

```salida
Content-Type: text/event-stream;charset=UTF-8
event: estado
data: {"pedidoId":1,"estado":"ENTREGADO"}
```

#### Comprueba que funciona

1. Abre una terminal con `curl -N http://localhost:8080/pedidos/1/stream` y dispara un cambio de estado en el pedido `1`. **Debes ver:** el evento `data: {...}` impreso al instante sin cerrar la conexión.
2. Cancela el `curl` con `Ctrl+C` y verifica que el callback `limpiar` retira el `SseEmitter` del mapa.
3. **Si no ves eso:** revisa que ningún proxy intermedio (Nginx) tenga `proxy_buffering on;` reteniendo los chunks SSE.

---

### Tema 3: Criterio de arquitectura: REST vs SSE vs WebSockets · Experto · 35 min

#### Explicación

Elegir el protocolo correcto ahorra meses de mantenimiento. Usa **REST** para comandos y consultas clásicas (crear pedido, cobrar, consultar catálogo); usa **SSE** cuando solo el servidor empuja eventos (seguimiento de entrega, notificaciones, streaming de IA) porque funciona sobre HTTP/2 con reconexión nativa (`EventSource`); reserva **WebSockets** únicamente cuando ambos extremos envían mensajes frecuentes y bidireccionales (chat, pizarras colaborativas o telemetría en vivo).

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

**Ejemplo cliente nativo en navegador (`EventSource`)**

```typescript
const source = new EventSource('/pedidos/1/stream');
source.addEventListener('estado', (ev) => {
  console.log('Actualización en vivo:', JSON.parse((ev as MessageEvent).data));
});
```

```bash
echo "EventSource reconecta automáticamente con Last-Event-ID tras cortes breves."
```

```salida
Actualización en vivo: { pedidoId: 1, estado: "ENTREGADO" }
```

#### Comprueba que funciona

1. Identifica un caso de `reparto-api` donde SSE reemplaza limpiamente a WebSocket (por ejemplo notificar cambios de estado al cliente web).
2. Comprueba que `EventSource` reconecta automáticamente si reinicias `reparto-api` durante 2 segundos.
3. **Si no ves eso:** revisa la pestaña Network (EventStream) de DevTools para confirmar `200 OK` y `text/event-stream`.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si en `EventosSseController` comentas los callbacks `onCompletion`, `onTimeout` y `onError` y abres y cierras `curl -N` cinco veces, ¿qué pasará con el tamaño del `Set<SseEmitter>` en memoria?
2. **Comprueba:** los 5 emitters muertos permanecerán en el mapa lanzando excepciones al próximo broadcast; restaura la limpieza `limpiar` para mantener memoria constante.
