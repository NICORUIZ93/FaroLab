# Módulo 11: Programación de red y APIs HTTP con java.net.http.HttpClient

**Objetivo:** consumir APIs REST con **`java.net.http.HttpClient`** en **Java 25** reutilizando conexiones HTTP/1.1 o HTTP/2 con timeouts estrictos, validar códigos de respuesta en peticiones `GET`/`POST` JSON, paralelizar consultas con Virtual Threads y verificarlo todo en caliente levantando un servidor `HttpServer` real probado con **`ClienteAuroraHttp` y `curl`**.

**Vienes de:** [Módulo 10: Concurrencia moderna: hilos, sincronización y Virtual Threads](/curso/java/10).

**Sigues con:** [Módulo 12: Patrones de diseño y evolución de APIs en Java moderno](/curso/java/12).

## Aprende construyendo

### Tema 1: Anatomía de HttpClient reutilizable: HTTP/2 y timeouts de conexión y petición · Experto · 65 min

#### Explicación

Java estándar incluye desde Java 11 un cliente HTTP moderno no bloqueante y compatible con HTTP/2 en **`java.net.http.HttpClient`**, sin necesidad de añadir librerías pesadas para llamadas sencillas. El error más común al usarlo es instanciar un `newHttpClient()` nuevo en cada método: cada cliente abre su propio pool de sockets y selectores NIO, desperdiciando memoria y conexiones TCP.

En su lugar, construye **un único `HttpClient` reutilizable** (cerrándolo al finalizar con `try-with-resources`, disponible desde Java 21) y fija **dos timeouts obligatorios**: `connectTimeout(...)` al construir el cliente (cuánto espera el *handshake* TCP) y `.timeout(...)` en cada `HttpRequest` (cuánto espera la respuesta HTTP completa antes de lanzar `HttpTimeoutException`).

#### Ejemplos

```animacion
j11-httpclient-timeouts
```

[Laboratorio visual interactivo: Cliente HTTP moderno y timeouts de red](/visuals/temas/java/modulo-18-httpclient.html)

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Cli["HttpClient único (connectTimeout 2s)"] --> Req1["GET /api/productos (timeout 2s)"]
  Cli --> ReqL["GET /api/lento (timeout 150 ms)"]
  Req1 -->|"200 OK"| Json["JSON CAF-001"]
  ReqL -->|"Servidor tarda 600 ms"| Tout["HttpTimeoutException controlada"]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `try (HttpClient client = HttpClient.newBuilder()...)` | Reutiliza sockets y selectores y los cierra limpiamente al salir | Crear clientes en bucle filtra hilos/sockets y agota descriptores TCP |
| `connectTimeout(Duration.ofSeconds(2))` | Corta conexiones contra servidores caídos o puertos filtrados | El intento TCP espera hasta el timeout por defecto del sistema operativo |
| `.timeout(Duration.ofMillis(150))` en `HttpRequest` | Limita la lectura total ante servidores lentos lanzando `HttpTimeoutException` | Un endpoint colgado bloquea indefinidamente al llamador |

**Bloque de timeout controlado frente a `/api/lento` (600 ms):**

```java
HttpRequest lentoReq = HttpRequest.newBuilder()
        .uri(URI.create("http://127.0.0.1:18085/api/lento"))
        .timeout(Duration.ofMillis(150))
        .GET()
        .build();
try {
    client.send(lentoReq, HttpResponse.BodyHandlers.ofString());
} catch (HttpTimeoutException timeout) {
    System.out.println("Timeout controlado (150 ms): " + timeout.getClass().getSimpleName());
}
```

```bash
java ClienteAuroraHttp
```

```salida
Timeout controlado (150 ms): HttpTimeoutException
```

#### Comprueba que funciona

1. Arranca `ServidorAuroraHttp` y ejecuta `ClienteAuroraHttp`.
2. Confirma la línea `Timeout controlado (150 ms): HttpTimeoutException` contra el endpoint `/api/lento` (que duerme `600 ms`).
3. **Rompe y comprueba · 2 min:** sube temporalmente el timeout de `lentoReq` a `Duration.ofSeconds(2)`, vuelve a ejecutar `ClienteAuroraHttp` y observa cómo ahora espera los `600 ms` completos y responde `200`. Restaura `Duration.ofMillis(150)`.

---

### Tema 2: Peticiones GET y POST con JSON, cabeceras y validación de códigos HTTP · Experto · 65 min

#### Explicación

`HttpRequest` separa limpiamente la URL, los encabezados (`Accept`, `Content-Type`), el método (`GET`, `POST`) y el cuerpo (`HttpRequest.BodyPublishers.ofString(json)`). Ten siempre presente una trampa clásica: **`HttpClient.send()` NO lanza excepción cuando el servidor responde HTTP `404` o `500`**; te devuelve un `HttpResponse<String>` válido con `statusCode() == 500`.

Por eso, antes de leer o parsear `res.body()`, tu código debe verificar siempre el rango `res.statusCode()` (`200..299`) y declarar explícitamente `Content-Type: application/json` al enviar cargas JSON por `POST`.

#### Ejemplos

```animacion
j11-httpclient-json
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `.header("Content-Type", "application/json")` | Declara el formato exacto del cuerpo enviado en `POST` | APIs estrictas (como Spring Boot) rechazan la petición con `415 Unsupported Media Type` |
| `BodyPublishers.ofString(...)` / `BodyHandlers.ofString()` | Codifica y decodifica el cuerpo HTTP en UTF-8 como `String` | Sin `BodyHandler` Java no sabe si descartar, guardar archivo o leer texto |
| Comprobar `res.statusCode()` | Detecta `4xx` o `5xx` devueltos por el servidor remoto | Parsearías un HTML o mensaje de error creyendo que es una respuesta exitosa |

**Peticiones `GET` y `POST` en `ClienteAuroraHttp.java`:**

```java
HttpRequest getReq = HttpRequest.newBuilder()
        .uri(URI.create("http://127.0.0.1:18085/api/productos"))
        .timeout(Duration.ofSeconds(2))
        .header("Accept", "application/json")
        .GET()
        .build();

HttpResponse<String> getRes = client.send(getReq, HttpResponse.BodyHandlers.ofString());
System.out.println("GET /api/productos -> status=" + getRes.statusCode() + ", body=" + getRes.body());

HttpRequest postReq = HttpRequest.newBuilder()
        .uri(URI.create("http://127.0.0.1:18085/api/pedidos"))
        .timeout(Duration.ofSeconds(2))
        .header("Content-Type", "application/json")
        .POST(HttpRequest.BodyPublishers.ofString("{\"sku\":\"CAF-001\",\"cantidad\":2}"))
        .build();

HttpResponse<String> postRes = client.send(postReq, HttpResponse.BodyHandlers.ofString());
System.out.println("POST /api/pedidos -> status=" + postRes.statusCode() + ", body=" + postRes.body());
```

```bash
java ClienteAuroraHttp
```

```salida
GET /api/productos -> status=200, body={"sku":"CAF-001","precioCentavos":1490}
POST /api/pedidos -> status=201, body={"estado":"CREADO","recibido":{"sku":"CAF-001","cantidad":2}}
```

#### Comprueba que funciona

1. Verifica `status=200` en `GET /api/productos` y `status=201` en `POST /api/pedidos`.
2. Revisa cómo `ServidorAuroraHttp` leyó el cuerpo JSON exacto `{"sku":"CAF-001","cantidad":2}` y lo devolvió envuelto.
3. **Rompe y comprueba · 2 min:** cambia temporalmente `.POST(...)` por `.GET()` apuntando a `/api/pedidos`, ejecuta `ClienteAuroraHttp` y observa que el cliente recibe `405` sin lanzar excepción por sí solo; confirma por qué debes revisar `statusCode()`. Restaura `.POST(...)`.

---

### Tema 3: Consultas paralelas con Virtual Threads y presupuesto global de tiempo · Experto · 70 min

#### Explicación

Un único **`HttpClient` es totalmente seguro para múltiples hilos (*thread-safe*)**. Combinándolo con **`Executors.newVirtualThreadPerTaskExecutor()`** del módulo anterior, puedes lanzar en paralelo decenas de llamadas HTTP usando el código síncrono simple `client.send(...)`: cada Virtual Thread se desmonta mientras espera los paquetes de red y la latencia total pasa a ser la del servidor más lento, no la suma de todos.

#### Ejemplos

```animacion
j11-httpclient-paralelo
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| Compartir un mismo `HttpClient` entre Virtual Threads | Reutiliza el pool interno de conexiones TCP/HTTP2 | Crear un `HttpClient` por Virtual Thread saturaría los puertos locales |
| `exec.submit(() -> client.send(...))` | Despacha todas las peticiones HTTP al mismo tiempo sin callbacks anidados | En un bucle secuencial la latencia sería `N × tiempo de red` |
| Capturar excepciones dentro de cada `Future` | Aíslas fallos parciales y aplicas presupuesto global de espera | Una petición caída abortaría todas las demás |

**Archivo completo en `Red de seguridad` — `ClienteAuroraHttp.java`:**

<details>
<summary>Red de seguridad: comparar con el archivo completo — ClienteAuroraHttp.java</summary>

```java
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class ClienteAuroraHttp {
    public static void main(String[] args) throws Exception {
        try (HttpClient client = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(Duration.ofSeconds(2))
                .build()) {

            HttpRequest getReq = HttpRequest.newBuilder()
                    .uri(URI.create("http://127.0.0.1:18085/api/productos"))
                    .timeout(Duration.ofSeconds(2))
                    .header("Accept", "application/json")
                    .GET()
                    .build();

            HttpResponse<String> getRes = client.send(getReq, HttpResponse.BodyHandlers.ofString());
            System.out.println("GET /api/productos -> status=" + getRes.statusCode() + ", body=" + getRes.body());

            HttpRequest postReq = HttpRequest.newBuilder()
                    .uri(URI.create("http://127.0.0.1:18085/api/pedidos"))
                    .timeout(Duration.ofSeconds(2))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString("{\"sku\":\"CAF-001\",\"cantidad\":2}"))
                    .build();

            HttpResponse<String> postRes = client.send(postReq, HttpResponse.BodyHandlers.ofString());
            System.out.println("POST /api/pedidos -> status=" + postRes.statusCode() + ", body=" + postRes.body());

            HttpRequest lentoReq = HttpRequest.newBuilder()
                    .uri(URI.create("http://127.0.0.1:18085/api/lento"))
                    .timeout(Duration.ofMillis(150))
                    .GET()
                    .build();
            try {
                client.send(lentoReq, HttpResponse.BodyHandlers.ofString());
            } catch (HttpTimeoutException timeout) {
                System.out.println("Timeout controlado (150 ms): " + timeout.getClass().getSimpleName());
            }

            List<Future<Integer>> resultados = new ArrayList<>();
            try (var exec = Executors.newVirtualThreadPerTaskExecutor()) {
                for (int i = 0; i < 3; i++) {
                    resultados.add(exec.submit(() -> client.send(getReq, HttpResponse.BodyHandlers.ofString()).statusCode()));
                }
            }
            System.out.println("3 consultas paralelas Virtual Threads -> statuses="
                    + resultados.stream().map(f -> {
                        try {
                            return f.get();
                        } catch (Exception e) {
                            return -1;
                        }
                    }).toList());
        }
    }
}
```

</details>

```bash
java ClienteAuroraHttp
```

```salida
3 consultas paralelas Virtual Threads -> statuses=[200, 200, 200]
```

#### Comprueba que funciona

1. Verifica en la última línea que las 3 llamadas en paralelo devolvieron `[200, 200, 200]`.
2. Apunta `1` de esas 3 peticiones paralelas a `/api/lento` (con captura de `HttpTimeoutException` devolviendo `504`) y comprueba que las otras 2 responden `200` igualmente.
3. **Rompe y comprueba · 2 min:** detén `ServidorAuroraHttp` antes de lanzar `ClienteAuroraHttp` y observa cómo `connectTimeout` / `ConnectException` corta las peticiones limpiamente devolviendo error inmediato.

---

### Tema 4: Resiliencia del cliente: reintentos acotados y prueba en caliente con HttpServer y curl · Experto · 65 min

#### Explicación

Para probar clientes HTTP de verdad sin depender de APIs públicas externas ni reinventar respuestas falsas, el JDK incluye **`com.sun.net.httpserver.HttpServer`** en el módulo `jdk.httpserver`. Levantándolo en `127.0.0.1:18085` respaldado por Virtual Threads, obtienes un servidor HTTP real al que puedes pegarle tanto desde tu `ClienteAuroraHttp` como directamente en vivo con **`curl -sS -i`**.

Al diseñar resiliencia sobre llamadas `GET` (idempotentes), puedes aplicar **reintentos acotados** (máximo 2 o 3 con espera exponencial corta) únicamente ante timeouts o `503`, evitando reintentar ciegamente `POST` de cobro o creación si no tienes llave de idempotencia.

#### Ejemplos

```animacion
j11-httpserver-vivo
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Srv["Terminal 1: java ServidorAuroraHttp (:18085)"] -->|"Atiende con Virtual Threads"| Cli["Terminal 2A: java ClienteAuroraHttp"]
  Srv -->|"Responde HTTP/1.1 real"| Curl["Terminal 2B: curl -sS -i http://127.0.0.1:18085/..."]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `ex.sendResponseHeaders(codigo, body.length)` | Envía línea de estado, cabeceras y longitud exacta en **bytes UTF-8** | `curl` aborta con `Empty reply from server` o trunca tildes |
| `Executors.newVirtualThreadPerTaskExecutor()` en `HttpServer` | Atiende peticiones concurrentes sin bloquear el único hilo aceptador | `/api/lento` frenaría también `/api/productos` |
| Prueba dual (`ClienteAuroraHttp` + `curl -sS -i`) | Comprueba cabeceras, UTF-8 y códigos HTTP desde fuera de Java | Errores de codificación o protocolo pasan ocultos si solo pruebas con Java |

**Archivo completo en `Red de seguridad` — `ServidorAuroraHttp.java`:**

<details>
<summary>Red de seguridad: comparar con el archivo completo — ServidorAuroraHttp.java</summary>

```java
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.Executors;

public class ServidorAuroraHttp {
    public static void main(String[] args) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 18085), 0);
        server.setExecutor(Executors.newVirtualThreadPerTaskExecutor());

        server.createContext("/api/productos", ex -> {
            byte[] body = "{\"sku\":\"CAF-001\",\"precioCentavos\":1490}".getBytes(StandardCharsets.UTF_8);
            ex.getResponseHeaders().add("Content-Type", "application/json; charset=utf-8");
            ex.sendResponseHeaders(200, body.length);
            try (OutputStream os = ex.getResponseBody()) {
                os.write(body);
            }
        });

        server.createContext("/api/pedidos", ex -> {
            if (!"POST".equalsIgnoreCase(ex.getRequestMethod())) {
                ex.sendResponseHeaders(405, -1);
                ex.close();
                return;
            }
            String req = new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
            byte[] body = ("{\"estado\":\"CREADO\",\"recibido\":" + req + "}").getBytes(StandardCharsets.UTF_8);
            ex.getResponseHeaders().add("Content-Type", "application/json; charset=utf-8");
            ex.sendResponseHeaders(201, body.length);
            try (OutputStream os = ex.getResponseBody()) {
                os.write(body);
            }
        });

        server.createContext("/api/lento", ex -> {
            try {
                Thread.sleep(600);
            } catch (InterruptedException ignored) {
                Thread.currentThread().interrupt();
            }
            byte[] body = "{\"ok\":true}".getBytes(StandardCharsets.UTF_8);
            ex.sendResponseHeaders(200, body.length);
            try (OutputStream os = ex.getResponseBody()) {
                os.write(body);
            }
        });

        server.start();
        System.out.println("ServidorAuroraHttp listo en http://127.0.0.1:18085");
    }
}
```

</details>

```bash
# Terminal 1:
java ServidorAuroraHttp

# Terminal 2:
curl -sS -i http://127.0.0.1:18085/api/productos
curl -sS -i -X POST -H "Content-Type: application/json" -d '{"sku":"PAN-002","cantidad":1}' http://127.0.0.1:18085/api/pedidos
```

```salida
HTTP/1.1 200 OK
Content-type: application/json; charset=utf-8
Content-length: 39

{"sku":"CAF-001","precioCentavos":1490}

HTTP/1.1 201 Created
Content-type: application/json; charset=utf-8
Content-length: 61

{"estado":"CREADO","recibido":{"sku":"PAN-002","cantidad":1}}
```

#### Comprueba que funciona

1. En la Terminal 1 deja corriendo `java ServidorAuroraHttp`.
2. En la Terminal 2 ejecuta tanto `java ClienteAuroraHttp` como los comandos `curl -sS -i` de `GET` y `POST`.
3. **Rompe y comprueba · 2 min:** pasa `"café"` con tilde modificando `body` para enviar `texto.length()` en lugar de `body.length` (longitud en caracteres en vez de bytes UTF-8) y observa cómo `curl` corta el último carácter por desacuerdo en `Content-Length`. Restaura `body.length`.

---

## Taller 11: Servidor HTTP de Tienda Aurora probado en caliente con HttpClient y curl

**Objetivo:** ejecutar la arquitectura cliente-servidor HTTP completa en vivo sobre **OpenJDK 25** verificando `GET`, `POST` JSON, `HttpTimeoutException`, concurrencia con Virtual Threads y peticiones externas desde `curl`.

1. Compila servidor y cliente:

```bash
javac ServidorAuroraHttp.java ClienteAuroraHttp.java
```

2. En Terminal 1 levanta el servidor HTTP real:

```bash
java ServidorAuroraHttp
```

3. En Terminal 2 ejecuta el cliente Java y las comprobaciones en vivo con `curl`:

```bash
java ClienteAuroraHttp
curl -sS -i http://127.0.0.1:18085/api/productos
curl -sS -i -X POST -H "Content-Type: application/json" -d '{"sku":"PAN-002","cantidad":1}' http://127.0.0.1:18085/api/pedidos
```

4. Salida real verificada en laboratorio:

```salida
GET /api/productos -> status=200, body={"sku":"CAF-001","precioCentavos":1490}
POST /api/pedidos -> status=201, body={"estado":"CREADO","recibido":{"sku":"CAF-001","cantidad":2}}
Timeout controlado (150 ms): HttpTimeoutException
3 consultas paralelas Virtual Threads -> statuses=[200, 200, 200]
```

**Para ir más allá:** consulta la documentación oficial de [`java.net.http.HttpClient`](https://docs.oracle.com/en/java/javase/25/docs/api/java.net.http/java/net/http/HttpClient.html).

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: jv11-reuse
pregunta: Con java.net.http.HttpClient, ¿conviene crear uno por petición o reutilizarlo?
opciones:
- Uno nuevo por cada petición
- [x] Reutilizar una sola instancia (maneja HTTP/2 y el pool de conexiones)
- Uno por clase
- No importa
pista: Crear uno por petición desperdicia conexiones.
paso: HttpClient es pensado para reutilizarse.
paso: Una instancia compartida aprovecha HTTP/2 y el pool de conexiones.
```

```practica
id: jv11-timeout
pregunta: ¿Por qué toda petición HTTP debe tener timeout?
opciones:
- Para ir más rápido
- [x] Para no quedar bloqueada para siempre si el servidor no responde
- Porque lo exige el compilador
- Para usar menos memoria
pista: Una espera infinita cuelga la aplicación.
paso: Sin timeout, una petición puede esperar indefinidamente.
paso: El timeout la corta y permite reaccionar al fallo.
```
