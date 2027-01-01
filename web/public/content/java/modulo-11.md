# Módulo 11: Programación de red y APIs HTTP con java.net.http.HttpClient

**Al terminar podrás** llamar a un servicio web desde Java y comportarte bien cuando responde lento o con error.

**Vienes de:** [Módulo 10: Concurrencia moderna: hilos, sincronización y Virtual Threads](/curso/java/10).

**Sigues con:** [Módulo 12: Patrones de diseño y evolución de APIs en Java moderno](/curso/java/12).

## Aprende construyendo

### Tema 1: Un HttpClient reutilizable y sus tiempos máximos de espera · Experto · 65 min

#### Explicación

Una **API** es un servicio al que otro programa le pide datos. Muchas se usan por **HTTP**, el protocolo de la web, y responden en JSON. Java trae un cliente para llamarlas: **`HttpClient`**.

Crea **uno solo y reutilízalo**: cada cliente nuevo abre sus propias conexiones.

Pon dos tiempos máximos (*timeouts*), para no quedarte esperando:

- `connectTimeout(...)` en el cliente: cuánto esperar para conectar.
- `.timeout(...)` en cada petición: cuánto esperar la respuesta.

#### Ejemplos

```animacion
j11-httpclient-timeouts
```

[Laboratorio visual interactivo: Cliente HTTP moderno y timeouts de red](/visuals/temas/java/modulo-18-httpclient.html)

**Paso 1. El servidor de práctica.** Para tener a quién llamar, crea una carpeta `aurora-http` y guarda en ella este archivo. Por ahora solo cópialo y arráncalo; en el tema 4 se explica.

`ServidorAuroraHttp.java`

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

En una terminal (déjala abierta):

```bash
java ServidorAuroraHttp.java
```

```salida
ServidorAuroraHttp listo en http://127.0.0.1:18085
```

**Paso 2. El cliente.** Guarda este archivo en la misma carpeta. Llama a `/api/lento`, que tarda 600 ms, pero solo espera 150 ms.

`ClienteAuroraHttp.java`

```java
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.time.Duration;

public class ClienteAuroraHttp {
    public static void main(String[] args) throws Exception {
        try (HttpClient client = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(Duration.ofSeconds(2))
                .build()) {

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

        }
    }
}
```

En otra terminal:

```bash
java ClienteAuroraHttp.java
```

```salida
Timeout controlado (150 ms): HttpTimeoutException
```

#### Comprueba que funciona

1. Arranca `ServidorAuroraHttp` y ejecuta `ClienteAuroraHttp`.
2. **Rompe y comprueba · 2 min:** sube temporalmente el timeout de `lentoReq` a `Duration.ofSeconds(2)`, vuelve a ejecutar `ClienteAuroraHttp` y observa cómo ahora espera los `600 ms` completos y responde `200`. Restaura `Duration.ofMillis(150)`.

---

### Tema 2: Peticiones GET y POST con JSON, cabeceras y validación de códigos HTTP · Experto · 65 min

#### Explicación

Una petición (`HttpRequest`) tiene una dirección, un **método** (`GET` para pedir, `POST` para enviar), **cabeceras** (datos sobre el mensaje, como `Content-Type`) y, a veces, un cuerpo.

Cuidado: `send()` **no lanza excepción** si el servidor responde `404` (no existe) o `500` (error del servidor). Revisa siempre `res.statusCode()` antes de usar `res.body()`: del 200 al 299 es éxito.

Al enviar JSON, indica `Content-Type: application/json`.

#### Ejemplos

```animacion
j11-httpclient-json
```

Reemplaza todo el contenido de `ClienteAuroraHttp.java` por este (con el servidor encendido):

```java
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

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
        }
    }
}
```

```bash
java ClienteAuroraHttp.java
```

```salida
GET /api/productos -> status=200, body={"sku":"CAF-001","precioCentavos":1490}
POST /api/pedidos -> status=201, body={"estado":"CREADO","recibido":{"sku":"CAF-001","cantidad":2}}
```

#### Comprueba que funciona

1. Revisa cómo `ServidorAuroraHttp` leyó el cuerpo JSON exacto `{"sku":"CAF-001","cantidad":2}` y lo devolvió envuelto.
2. **Rompe y comprueba · 2 min:** cambia temporalmente `.POST(...)` por `.GET()` apuntando a `/api/pedidos`, ejecuta `ClienteAuroraHttp` y observa que el cliente recibe `405` sin lanzar excepción por sí solo; confirma por qué debes revisar `statusCode()`. Restaura `.POST(...)`.

---

### Tema 3: Consultas paralelas con Virtual Threads y presupuesto global de tiempo · Experto · 70 min

#### Explicación

Un `HttpClient` puede usarse desde muchos hilos a la vez. Con un hilo virtual por llamada (capítulo 10) escribes `client.send(...)` normal y las llamadas esperan en paralelo: el total tarda lo que la más lenta, no la suma de todas.

#### Ejemplos

```animacion
j11-httpclient-paralelo
```

Ahora el cliente junta lo de los temas 1 y 2 y, al final, lanza tres consultas a la vez. Reemplaza `ClienteAuroraHttp.java` por este:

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

```bash
java ClienteAuroraHttp.java
```

```salida
GET /api/productos -> status=200, body={"sku":"CAF-001","precioCentavos":1490}
POST /api/pedidos -> status=201, body={"estado":"CREADO","recibido":{"sku":"CAF-001","cantidad":2}}
Timeout controlado (150 ms): HttpTimeoutException
3 consultas paralelas Virtual Threads -> statuses=[200, 200, 200]
```

#### Comprueba que funciona

1. Apunta `1` de esas 3 peticiones paralelas a `/api/lento` (con captura de `HttpTimeoutException` devolviendo `504`) y comprueba que las otras 2 responden `200` igualmente.
2. **Rompe y comprueba · 2 min:** detén `ServidorAuroraHttp` antes de lanzar `ClienteAuroraHttp` y observa cómo `connectTimeout` / `ConnectException` corta las peticiones limpiamente devolviendo error inmediato.

---

### Tema 4: Reintentar cuando falla y probar con HttpServer y curl · Experto · 65 min

#### Explicación

El JDK trae un servidor pequeño, **`HttpServer`**, para probar sin depender de internet. Lo levantas en tu computador y lo llamas desde tu cliente o desde la terminal con **`curl -sS -i`**.

Si una llamada falla por tiempo o con `503` (servicio no disponible), puedes **reintentar** dos o tres veces, esperando cada vez un poco más.

Hazlo con un `GET`, que solo lee. No reintentes a ciegas un `POST` de cobro: podrías cobrar dos veces.

#### Ejemplos

```animacion
j11-httpserver-vivo
```

El servidor es el `ServidorAuroraHttp.java` que creaste en el tema 1. Ahora léelo por partes: cada `createContext` atiende una dirección. Deja ese programa corriendo y pruébalo desde la terminal.

```bash
# Terminal 1 (si no sigue corriendo):
java ServidorAuroraHttp.java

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

1. **Rompe y comprueba · 2 min:** pon `café` en el JSON de `/api/productos` y declara el largo en caracteres en vez de bytes: `ex.sendResponseHeaders(200, new String(body, StandardCharsets.UTF_8).length());`. `curl` responde `(52) Empty reply from server`, porque el servidor se niega a escribir más bytes de los que anunció. Restaura `body.length`.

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
