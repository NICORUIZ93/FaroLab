# Módulo 16: WebSockets bidireccionales con STOMP

**Objetivo:** construir telemetría GPS bidireccional en tiempo real en `reparto-api` con **Spring Boot 4.2** y **Java 25** usando **WebSockets y STOMP** (`/ws-reparto`), probándolo **en caliente** desde `./gradlew bootRun` con dos pestañas reales del navegador y blindándolo con pruebas de regresión y control de orígenes CORS.

## Aprende construyendo

### Tema 1: Dónde estamos · Experto · 15 min

#### Explicación

En logística, el repartidor envía coordenadas GPS cada 3 segundos y varios clientes observan el mapa del pedido en vivo. Si cada navegador hace `setInterval(fetch(...), 1000)` (**polling**), 2.000 clientes generan 2.000 peticiones HTTP por segundo aunque el camión esté detenido en un semáforo.

**WebSocket** abre una única conexión TCP persistente y bidireccional donde servidor y cliente intercambian tramas en milisegundos. Agregando `spring-boot-starter-websocket` en `build.gradle.kts` habilitamos WebSocket + el subprotocolo **STOMP** en `reparto-api`.

#### Ejemplos

**Recorrido interactivo — del polling destructivo a la dependencia WebSocket:**

```animacion
sb18-rt-donde-estamos
```

**Entiende cada dependencia antes de empezar:**

| Dependencia | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `spring-boot-starter-websocket` | Trae el servidor WebSocket y el broker STOMP de Spring Messaging | No compilan `@EnableWebSocketMessageBroker` ni `@MessageMapping` |
| `spring-boot-starter-jackson` | Convierte records Java a JSON automáticamente en cada trama STOMP | Los mensajes fallan al serializar o deserializar payloads |
| `spring-boot-starter-webmvc-test` | Permite arrancar el servidor real en pruebas de regresión | No puedes automatizar el flujo WebSocket en CI |

**Archivo — `build.gradle.kts`**

```kotlin
dependencies {
    implementation("org.springframework.boot:spring-boot-starter-webmvc")
    // Habilita el servidor WebSocket y el broker STOMP
    implementation("org.springframework.boot:spring-boot-starter-websocket")
    // Serializa records Java a JSON dentro de las tramas STOMP
    implementation("org.springframework.boot:spring-boot-starter-jackson")
    // Necesario para levantar el servidor en pruebas de integración
    testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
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

1. Agrega `spring-boot-starter-websocket` a `build.gradle.kts` y ejecuta `./gradlew compileJava`. **Debes ver:** `BUILD SUCCESSFUL`.
2. Comprueba que `java --version` muestra **Java 25** y tu plugin de Spring Boot es **4.2.0**.
3. **Si no ves eso:** ejecuta `./gradlew --refresh-dependencies` y revisa tu `JAVA_HOME`.

---

### Tema 2: Configurar el broker STOMP en Spring Boot (`/ws-reparto`) · Experto · 20 min

#### Explicación

WebSocket crudo solo mueve texto o bytes: no conoce conceptos de salas, tópicos ni suscripciones. **STOMP** (*Simple Text Oriented Messaging Protocol*) corre encima de WebSocket y define comandos claros (`CONNECT`, `SUBSCRIBE`, `SEND`, `DISCONNECT`).

Con `@EnableWebSocketMessageBroker` configuramos dos prefijos: los mensajes enviados por clientes a `/app/**` entran a tus controladores Java (`@MessageMapping`), y el broker difunde las respuestas a todos los suscriptores de `/topic/**`.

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

1. Revisa que `WebSocketConfig` registra el endpoint `/ws-reparto` con `setAllowedOriginPatterns("http://localhost:*")`.
2. Confirma que `enableSimpleBroker("/topic")` y `setApplicationDestinationPrefixes("/app")` están ambos declarados.
3. **Si no ves eso:** revisa que la clase lleva `@Configuration` dentro del paquete escaneado por `@SpringBootApplication`.

---

### Tema 3: `@MessageMapping` y `@SendTo`: telemetría GPS en vivo · Experto · 25 min

#### Explicación

Ahora creamos los dos `record` inmutables (`UbicacionDriver` para la entrada y `UbicacionEvento` para el evento enriquecido con `pedidoId` y marca de tiempo del servidor) y el controlador `TelemetriaController`.

Fíjate en la anotación `@DestinationVariable Long id`: en STOMP **no** se usa `@PathVariable` (que pertenece a HTTP/MVC), sino `@DestinationVariable` para extraer `{id}` del destino `/pedidos/{id}/ubicacion`.

#### Ejemplos

**Recorrido interactivo — controlador STOMP y conversión JSON:**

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

// Marca temporal generada en servidor para evitar desfaces del reloj del móvil
import java.time.Instant;

// DTO inmutable enriquecido con pedidoId que se difunde a los clientes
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

// Los controladores STOMP usan @Controller (no @RestController)
@Controller
public class TelemetriaController {

    // Escucha mensajes entrantes enviados al prefijo /app/pedidos/{id}/ubicacion
    @MessageMapping("/pedidos/{id}/ubicacion")
    // Difunde el evento resultante a todos los suscriptores del tópico
    @SendTo("/topic/pedidos/{id}")
    public UbicacionEvento actualizarUbicacion(
            // Extrae {id} del destino STOMP (equivalente a @PathVariable en HTTP)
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

```bash
./gradlew compileJava
```

```salida
> Task :compileJava
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Confirma que `TelemetriaController` está anotado con `@Controller` (no hace falta `@RestController` para `@MessageMapping`).
2. Verifica que el destino enviado por el cliente lleva el prefijo `/app` (`/app/pedidos/42/ubicacion`) y `@SendTo` publica en `/topic/pedidos/{id}`.
3. **Si no ves eso:** revisa que usaste `@DestinationVariable` y no `@PathVariable`.

---

### Tema 4: Prueba en caliente: `./gradlew bootRun` y cliente en el navegador · Experto · 25 min

#### Explicación

Una prueba unitaria valida tu lógica en CI, pero **la prueba de verdad ocurre en caliente**: arrancas el servidor real con `./gradlew bootRun`, abres una página HTML servida por tu propio Spring Boot en **dos pestañas del navegador**, envías una coordenada desde la pestaña del conductor y ves aparecer el JSON al instante en la pestaña del cliente sin recargar.

Spring Boot sirve automáticamente cualquier archivo que coloques en `src/main/resources/static/`. Crea `mapa-en-vivo.html` y pruébalo en directo en `http://localhost:8080/mapa-en-vivo.html`.

#### Ejemplos

**Recorrido interactivo — arrancar `./gradlew bootRun` y probar en vivo con el navegador:**

```animacion
sb16-ws-vivo
```

**Archivo — `src/main/resources/static/mapa-en-vivo.html`**

```html
<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Tracking en vivo — reparto-api</title>
  <script src="https://cdn.jsdelivr.net/npm/@stomp/stompjs@7.0.0/bundles/stomp.umd.min.js"></script>
</head>
<body style="font-family: system-ui; max-width: 640px; margin: 2rem auto;">
  <h1>Seguimiento GPS en vivo (Pedido #42)</h1>
  <button id="btn-enviar">Enviar coordenada del conductor</button>
  <pre id="log" style="background:#0f172a;color:#e2e8f0;padding:1rem;border-radius:8px;"></pre>
  <script>
    const log = document.getElementById('log');
    const escribir = (msg) => { log.textContent += msg + '\n'; };

    const client = new StompJs.Client({
      brokerURL: 'ws://localhost:8080/ws-reparto',
      onConnect: () => {
        escribir('CONNECTED ws://localhost:8080/ws-reparto');
        client.subscribe('/topic/pedidos/42', (frame) => {
          escribir('PUSH /topic/pedidos/42 -> ' + frame.body);
        });
      }
    });
    client.activate();

    document.getElementById('btn-enviar').onclick = () => {
      client.publish({
        destination: '/app/pedidos/42/ubicacion',
        body: JSON.stringify({ latitud: 4.6533, longitud: -74.0836, conductor: 'Carlos Rojas' })
      });
    };
  </script>
</body>
</html>
```

```bash
./gradlew bootRun
```

```salida
Started RepartoApiApplication in 1.9 seconds
CONNECTED ws://localhost:8080/ws-reparto
PUSH /topic/pedidos/42 -> {"pedidoId":42,"latitud":4.6533,"longitud":-74.0836,"conductor":"Carlos Rojas","registradoEn":"2026-12-13T15:45:05Z"}
```

#### Comprueba que funciona

1. Arranca el servidor real con `./gradlew bootRun` y abre `http://localhost:8080/mapa-en-vivo.html` en **dos pestañas lado a lado**.
2. Haz clic en **Enviar coordenada del conductor** en la pestaña 1. **Debes ver:** la trama JSON aparecer al instante en ambas pestañas y en DevTools (Network -> WS -> Messages).
3. **Si no ves eso:** abre la consola del navegador (F12) y verifica que no hay bloqueo CORS ni otro proceso ocupando el puerto `8080`.

---

### Tema 5: Prueba automatizada de regresión con `WebSocketStompClient` · Experto · 20 min

#### Explicación

Una vez verificado en caliente, protege el flujo con una prueba automatizada que corra en cada commit de CI. En **Spring Boot 4.2**, el conversor JSON para `WebSocketStompClient` es **`JacksonJsonMessageConverter`** (Jackson 3), en reemplazo del antiguo `MappingJackson2MessageConverter` de Boot 3.

#### Ejemplos

**Recorrido interactivo — automatizar el flujo STOMP en Spring Boot 4.2:**

```animacion
sb18-rt-telemetria
```

**Archivo — `src/test/java/co/reparto/api/realtime/TelemetriaWebSocketTest.java`**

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

1. Ejecuta `./gradlew test --tests co.reparto.api.realtime.TelemetriaWebSocketTest`. **Debes ver:** `PASSED` y `BUILD SUCCESSFUL`.
2. Observa que `RANDOM_PORT` arranca un Tomcat real en un puerto libre para validar el *handshake* TCP.
3. **Si no ves eso:** verifica que `cliente.setMessageConverter(new JacksonJsonMessageConverter())` está configurado antes de `connectAsync`.

---

### Tema 6: El error más común: dejar CORS abierto (`*`) en WebSockets · Experto · 15 min

#### Explicación

A diferencia de `fetch()`, los navegadores **no** aplican la misma política *Same-Origin* por defecto al abrir un WebSocket. Si dejas `.setAllowedOrigins("*")` en `WebSocketConfig` y tu app usa cookies de sesión, cualquier sitio malicioso puede abrir `new WebSocket("wss://tu-api.com/ws-reparto")` con las cookies de tu usuario (**Cross-Site WebSocket Hijacking**).

Restringe siempre los orígenes con `.setAllowedOriginPatterns(...)` leyendo tus dominios permitidos desde propiedades externas (`${reparto.cors.origins}`).

#### Ejemplos

**Recorrido interactivo — cerrar la brecha CSWSH en `WebSocketConfig`:**

```animacion
sb18-rt-error-fugas
```

```bash
./gradlew test
```

```salida
> Task :test

TelemetriaWebSocketTest > publicaYRecibeUbicacionPorStompEnTiempoReal() PASSED

BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Revisa `WebSocketConfig.java` y confirma que nunca queda `.setAllowedOrigins("*")` en producción.
2. Verifica en el navegador que abrir el WebSocket desde `http://localhost:8080` conecta con `101 Switching Protocols`.
3. **Si no ves eso:** revisa la cabecera `Origin` en la pestaña Network de DevTools.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si en `WebSocketConfig` cambias `"http://localhost:*"` por `"https://otro-dominio.com"`, reinicias `./gradlew bootRun` y recargas `http://localhost:8080/mapa-en-vivo.html`, ¿qué código HTTP devolverá el *handshake*?
2. **Comprueba:** el navegador recibirá **`403 Forbidden`** al intentar el `Upgrade: websocket`; restaura `"http://localhost:*"` y comprueba que vuelve a conectar.

**Para ir más allá:** consulta la documentación oficial de [Spring WebSocket STOMP](https://docs.spring.io/spring-framework/reference/web/websocket/stomp.html).
