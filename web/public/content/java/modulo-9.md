# Módulo 9: Concurrencia y red: hilos, hilos virtuales y HttpClient

Ejecutas trabajo en paralelo sin fugas ni carreras, usas hilos virtuales para E/S masiva y consumes APIs HTTP con timeouts. Cierra con el **Taller 7**: consultar varios servicios en paralelo y medir la diferencia.

## Aprende construyendo

### Tema 1: ExecutorService y cierre ordenado sin fugas de hilos · Intermedio · 50 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- reemplazar `new Thread(...)` manual por pools gestionados con `ExecutorService`
- recibir resultados tipados mediante `Callable<T>` y `Future<T>`
- cerrar siempre el ejecutor con `try-with-resources` (Java 19+) para evitar que la JVM quede colgada

**Problema real:** Un servicio crea un `ExecutorService`, termina `main` sin llamar a `shutdown()`, y el proceso Java jamás se cierra porque los hilos del pool siguen esperando tareas indefinidamente.

**Modelo mental:** Un `ExecutorService` es una flotilla fija de repartidores (`newFixedThreadPool(4)`): llegan 100 pedidos a la cola y los 4 repartidores los despachan en orden sin saturar la ciudad.

#### Cómo funciona

```mermaid
flowchart LR
  Tasks["3 tareas Callable"] --> Pool["ExecutorService (2 hilos)"]
  Pool --> F1["Future<Integer> stock"]
  Pool --> F2["Future<Long> envio"]
  F1 & F2 --> Close["try-with-resources -> close()"]
```

1. **Crear pool acotado:** `Executors.newFixedThreadPool(2)` limita la concurrencia máxima.
2. **Enviar trabajo con retorno:** `pool.submit(() -> ...)` devuelve un `Future<T>` que puedes consultar con `.get()`.
3. **Garantizar cierre:** Desde Java 19 `ExecutorService` implementa `AutoCloseable`, así que `try (var pool = ...)` espera las tareas y apaga el pool automáticamente.

#### Conceptos clave
- **`ExecutorService`:** Gestor de hilos que separa el envío de tareas de su ejecución física y administra su ciclo de vida.
- **`Future<T>`:** Promesa del resultado futuro de una tarea enviada a un ejecutor.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y Crea `DemoExecutor.java` en `~/labs/java/tienda-aurora` para consultar inventario y costo de envío en paralelo:

```java
import java.util.concurrent.*;

public class DemoExecutor {
    public static void main(String[] args) throws Exception {
        try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
            Future<Integer> stock = pool.submit(() -> {
                Thread.sleep(100);
                return 18;
            });
            Future<Long> envio = pool.submit(() -> {
                Thread.sleep(100);
                return 500L;
            });

            System.out.println("Stock disponible: " + stock.get(2, TimeUnit.SECONDS));
            System.out.println("Costo envío     : " + envio.get(2, TimeUnit.SECONDS) + " centavos");
        }
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
javac DemoExecutor.java && java DemoExecutor
```

Ambas tareas duermen `100 ms` en paralelo (tardan ~100 ms en total, no 200 ms). Pasar un timeout a `.get(2, TimeUnit.SECONDS)` evita bloqueos eternos si una tarea se cuelga.

**Salida esperada:**
```text
Stock disponible: 18
Costo envío     : 500 centavos
```

> **Trampa común:** Llamar a `future.get()` sin timeout en llamadas de red: si el servicio remoto no responde, tu hilo queda congelado para siempre.

**Si algo falla:**
- **`ExecutorService` no compila en `try (...)`:** Requiere JDK 19+; en versiones anteriores llama a `pool.shutdown()` dentro de un `finally`.

#### Ejercicio verificable 1
¿Por qué conviene usar `future.get(2, TimeUnit.SECONDS)` en vez de `future.get()` sin parámetros?

**Respuesta esperada:** Para acotar la espera máxima y evitar que el hilo quede bloqueado indefinidamente si la tarea no termina

</details>

### Tema 2: Coordinación asíncrona con CompletableFuture · Intermedio · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- combinar dos operaciones asíncronas independientes con `thenCombine`
- manejar fallos de forma declarativa con `exceptionally` y `orTimeout`
- evitar bloquear hilos innecesariamente mientras compones resultados

**Problema real:** Consultas precio y descuento en paralelo; si el servicio de descuentos tarda demasiado, toda la página del carrito falla en vez de continuar con descuento `0`.

**Modelo mental:** `CompletableFuture` es un contrato con cláusulas: «trae el precio, trae el descuento; si el descuento falla usa 0; cuando tengas ambos, súmalos».

#### Cómo funciona

```mermaid
flowchart LR
  P["precioAsync (14900)"] --> Comb["thenCombine"]
  D["descuentoAsync (falla -> exceptionally 0)"] --> Comb
  Comb --> Out["Total final sin caer la petición"]
```

1. **Lanzar operaciones en paralelo:** `CompletableFuture.supplyAsync(...)` ejecuta cada consulta en un ejecutor.
2. **Proteger con timeout y respaldo:** `.orTimeout(1, TimeUnit.SECONDS).exceptionally(ex -> 0L)` degrada elegantemente en caso de fallo.
3. **Combinar ambos resultados:** `precioF.thenCombine(descF, (p, d) -> p - d).join()` une ambos valores cuando están listos.

#### Conceptos clave
- **`CompletableFuture<T>`:** Futuro componible que soporta encadenamiento (`thenApply`, `thenCombine`), timeouts y recuperación de errores (`exceptionally`).

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y Crea `DemoCompletableFuture.java` para combinar precio y un servicio de descuentos que falla con respaldo seguro:

```java
import java.util.concurrent.*;

public class DemoCompletableFuture {
    public static void main(String[] args) {
        try (ExecutorService ioPool = Executors.newFixedThreadPool(2)) {
            CompletableFuture<Long> precio = CompletableFuture.supplyAsync(() -> 14900L, ioPool);

            CompletableFuture<Long> descuento = CompletableFuture.<Long>supplyAsync(() -> {
                throw new IllegalStateException("Servicio de cupones caído");
            }, ioPool).exceptionally(ex -> 0L);

            long total = precio.thenCombine(descuento, (p, d) -> p - d).join();
            System.out.println("Total con degradación segura: " + total + " centavos");
        }
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
javac DemoCompletableFuture.java && java DemoCompletableFuture
```

Cuando `descuento` lanza `IllegalStateException`, `.exceptionally(ex -> 0L)` absorbe el fallo devolviendo `0L` y `thenCombine` entrega el total sin tirar la compra.

**Salida esperada:**
```text
Total con degradación segura: 14900 centavos
```

> **Trampa común:** Usar `supplyAsync(fn)` sin pasar un ejecutor propio para llamadas lentas de red: satura el `ForkJoinPool.commonPool()` compartido por toda la JVM.

**Si algo falla:**
- **`CompletionException` al llamar `.join()`:** Significa que una etapa falló y no tenía `.exceptionally(...)` o `.handle(...)`.

#### Ejercicio verificable 2
¿Qué método de `CompletableFuture` te permite devolver un valor de respaldo si una etapa asíncrona lanza una excepción?

**Respuesta esperada:** exceptionally

</details>

### Tema 3: Virtual Threads (Java 21+): alta concurrencia en E/S con código simple · Intermedio · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- lanzar miles de tareas concurrentes de E/S con `Executors.newVirtualThreadPerTaskExecutor()`
- entender la diferencia entre hilos de plataforma (SO) e hilos virtuales montados por la JVM
- saber cuándo Virtual Threads brillan (E/S bloqueante) y cuándo no aceleran (cálculo intensivo de CPU)

**Problema real:** Un servidor recibe 5,000 peticiones HTTP que esperan a la base de datos; con 200 hilos de plataforma, 4,800 usuarios quedan haciendo cola aunque la CPU esté al 5 %.

**Modelo mental:** Un hilo de plataforma es un mesero contratado por el restaurante; un **Virtual Thread** es una nota de pedido ligera: mientras la cocina (BD o red) prepara un plato, el mesero atiende a cientos de otras mesas sin quedarse quieto mirando la puerta.

#### Cómo funciona

```mermaid
flowchart LR
  V["1,000 Virtual Threads (esperando red/BD)"] --> JVM["Planificador JVM"]
  JVM --> Carrier["Pocos hilos Carrier del SO (ej. 8 núcleos)"]
```

1. **Crear ejecutor virtual:** `Executors.newVirtualThreadPerTaskExecutor()` crea un hilo virtual nuevo por tarea sin necesidad de poolearlos.
2. **Escribir código lineal bloqueante:** Cuando un hilo virtual llama a `sleep`, socket o JDBC, la JVM lo desmonta del hilo carrier y deja correr otro.
3. **Evitar `synchronized` en I/O largo:** En Java 21, un bloqueo largo dentro de `synchronized` podía fijar (*pin*) el hilo carrier; usa `ReentrantLock` si bloqueas en I/O (Java 24 eliminó este pinning).

#### Conceptos clave
- **Virtual Thread:** Hilo ligero gestionado por la JVM (Project Loom, Java 21+) ideal para cargas con mucha espera de red o base de datos.
- **Carrier Thread:** Hilo real del sistema operativo sobre el cual la JVM monta temporalmente hilos virtuales activos.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y Crea `DemoVirtualThreads.java` para ejecutar 500 tareas concurrentes simulando espera de red en menos de medio segundo:

```java
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

public class DemoVirtualThreads {
    public static void main(String[] args) {
        AtomicInteger completadas = new AtomicInteger();
        long inicio = System.currentTimeMillis();

        try (ExecutorService exec = Executors.newVirtualThreadPerTaskExecutor()) {
            for (int i = 0; i < 500; i++) {
                exec.submit(() -> {
                    try { Thread.sleep(50); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
                    completadas.incrementAndGet();
                });
            }
        }

        long ms = System.currentTimeMillis() - inicio;
        System.out.println("Tareas completadas: " + completadas.get() + " en ~" + ms + " ms");
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
javac DemoVirtualThreads.java && java DemoVirtualThreads
```

500 tareas con `50 ms` de espera corren todas en paralelo usando `AtomicInteger` (seguro entre hilos) y terminan casi en los mismos `50–150 ms`.

**Salida esperada:**
```text
Tareas completadas: 500 en ~90 ms
```

**Trampa común:** Agrupar Virtual Threads dentro de un pool fijo (`newFixedThreadPool`): los Virtual Threads NO se poolean; se crea uno por tarea y se limita acceso a recursos externos con `Semaphore`.

**Si algo falla:**
- **`cannot find symbol: newVirtualThreadPerTaskExecutor`:** Asegúrate de compilar y ejecutar con JDK 21 o superior (`java -version`).

#### Ejercicio verificable 3
¿Qué tipo de carga aprovecha realmente los Virtual Threads de Java 21: cómputo puro de CPU o alta concurrencia con espera de E/S (red/BD)?

**Respuesta esperada:** Alta concurrencia con espera de E/S (red/BD)

</details>

#### Detecta el error
Un método llama `optionalUsuario.get().getEmail()` sin verificar `isPresent()` ni usar `orElseThrow()`. ¿Qué excepción rompe la petición cuando no existe el registro?

### Tema 4: Visibilidad entre hilos: volatile y relación happens-before · Avanzado · 50 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- explicar por qué un hilo puede no ver jamás un cambio hecho por otro hilo sobre un `boolean` normal
- garantizar visibilidad inmediata usando `volatile`
- distinguir visibilidad (`volatile`) de atomicidad compuesta (`contador++`)

**Problema real:** Un worker en segundo plano comprueba `while (activo) { ... }`; el hilo principal pone `activo = false` para apagarlo, pero el worker se queda girando en bucle infinito.

**Modelo mental:** `volatile` es un tablón público central: obliga a que toda escritura se publique inmediatamente en memoria principal y toda lectura mire el tablón real en lugar de una nota vieja en el bolsillo del hilo.

#### Cómo funciona

```mermaid
flowchart LR
  T1["Hilo A escribe: volatile detener = true"] -->|"happens-before"| Mem["Memoria principal visible"]
  Mem --> T2["Hilo B lee: detener == true -> sale limpio"]
```

1. **Marcar banderas de estado con `volatile`:** `private static volatile boolean detener = false;` garantiza parada visible en milisegundos.
2. **Recordar el límite de `volatile`:** `volatile int n; n++;` NO es atómico porque son tres pasos (leer, sumar, escribir); para contadores usa `AtomicInteger` o `LongAdder`.
3. **Preferir objetos inmutables:** Los campos `final` correctamente construidos se publican de forma segura sin `volatile`.

#### Conceptos clave
- **Java Memory Model (JMM):** Especificación que define cuándo las escrituras de un hilo son visibles para otros hilos mediante reglas *happens-before*.
- **`volatile`:** Modificador que garantiza visibilidad inmediata entre hilos y prohíbe reordenamientos peligrosos alrededor de esa variable.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y Crea `VisibilidadVolatile.java` en `~/labs/java/tienda-aurora` comprobando parada limpia entre hilos con `volatile`:

```java
public class VisibilidadVolatile {
    private static volatile boolean detener = false;

    public static void main(String[] args) throws InterruptedException {
        Thread worker = new Thread(() -> {
            long vueltas = 0;
            while (!detener) {
                vueltas++;
            }
            System.out.println("Worker detenido limpiamente tras vueltas=" + vueltas);
        });
        worker.start();
        Thread.sleep(50);
        detener = true;
        worker.join(2000);
        System.out.println("¿Worker terminó?: " + !worker.isAlive());
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
javac VisibilidadVolatile.java && java VisibilidadVolatile
```

Gracias a `volatile`, la escritura `detener = true` en `main` establece una relación *happens-before* con la lectura `!detener` en `worker`, terminando de inmediato.

**Salida esperada:**
```text
Worker detenido limpiamente tras vueltas=...
¿Worker terminó?: true
```

> **Trampa común:** Creer que marcar un contador `volatile long total` hace seguro `total++` desde 10 hilos: perderás incrementos por condición de carrera.

**Si algo falla:**
- **Un hilo no sale de `sleep` o bloqueo al cambiar `detener`:** Además de la bandera, invoca `worker.interrupt()` para despertar hilos dormidos.

#### Ejercicio verificable 1
¿Por qué `volatile int contador` NO evita pérdidas de datos cuando varios hilos ejecutan `contador++` simultáneamente?

**Respuesta esperada:** Porque contador++ es una operación compuesta (leer-sumar-escribir) y volatile solo garantiza visibilidad, no atomicidad

</details>

### Tema 5: Concurrencia sin carreras: Atomic, ConcurrentHashMap y ReentrantLock · Avanzado · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- reemplazar sincronización gruesa por clases atómicas (`AtomicLong`) y `ConcurrentHashMap`
- usar operaciones compuestas atómicas como `map.merge(...)` y `computeIfAbsent(...)`
- evitar deadlocks bloqueando siempre recursos en un orden determinista

**Problema real:** Dos hilos ejecutan `int actual = stock.get(sku); stock.put(sku, actual - 1);` al mismo tiempo sobre stock `1` y ambos venden el último producto dejando `-1`.

**Modelo mental:** `ConcurrentHashMap.compute(sku, (k, v) -> ...)` bloquea únicamente la cubeta de ese SKU el microsegundo exacto de leer-validar-actualizar, sin frenar a otros clientes comprando otros productos.

#### Cómo funciona

```mermaid
flowchart LR
  T1["Hilo 1: compute('CAF-001')"] --> Lock["Cubeta CAF-001 atómica"]
  T2["Hilo 2: compute('CAF-001')"] --> Lock
  Lock --> Res["Stock exacto, cero sobreventa"]
```

1. **Usar `ConcurrentHashMap.compute`:** Agrupa lectura, validación y actualización en un solo paso atómico por clave.
2. **Evitar `check-then-act` manual:** Nunca escribas `if (!map.containsKey(k)) map.put(k, v)` en mapas concurrentes; usa `putIfAbsent` o `computeIfAbsent`.
3. **Prevenir deadlocks:** Si alguna vez tomas dos `ReentrantLock`, adquiérelos siempre en el mismo orden (ej. por ID ascendente) y libéralos en `finally`.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y Crea `StockConcurrente.java` probando 100 compras concurrentes sobre 10 unidades reales de stock sin sobreventa:

```java
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

public class StockConcurrente {
    public static void main(String[] args) {
        ConcurrentHashMap<String, Integer> stock = new ConcurrentHashMap<>();
        stock.put("CAF-001", 10);
        AtomicInteger vendidos = new AtomicInteger();

        try (ExecutorService exec = Executors.newVirtualThreadPerTaskExecutor()) {
            for (int i = 0; i < 100; i++) {
                exec.submit(() -> stock.compute("CAF-001", (sku, disp) -> {
                    if (disp != null && disp > 0) {
                        vendidos.incrementAndGet();
                        return disp - 1;
                    }
                    return disp;
                }));
            }
        }

        System.out.println("Unidades vendidas: " + vendidos.get() + " | Stock final: " + stock.get("CAF-001"));
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
javac StockConcurrente.java && java StockConcurrente
```

Aunque 100 hilos compiten por el mismo SKU, `stock.compute(...)` serializa únicamente las operaciones sobre `"CAF-001"`, vendiendo exactamente `10` unidades y dejando `0` en stock.

**Salida esperada:**
```text
Unidades vendidas: 10 | Stock final: 0
```

> **Trampa común:** Hacer llamadas HTTP o lentas dentro de la lambda de `ConcurrentHashMap.compute`: mantienes bloqueada esa cubeta del mapa impidiendo que otros hilos accedan.

**Si algo falla:**
- **Stock negativo o mayor a 10 vendidos:** Revisa que tanto la lectura (`disp > 0`) como la resta (`disp - 1`) ocurran dentro de la misma llamada `.compute(...)`.

#### Ejercicio verificable 2
¿Qué método de `ConcurrentHashMap` permite leer, validar y actualizar el valor de una clave de forma atómica?

**Respuesta esperada:** compute (o merge / computeIfAbsent según el caso)

</details>

### Tema 6: Consumir APIs con java.net.http.HttpClient y timeouts obligatorios · Intermedio · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- construir un `HttpClient` reutilizable con `connectTimeout` explícito
- configurar `timeout` por petición en `HttpRequest` y comprobar el código HTTP antes de parsear
- evitar crear un `HttpClient` nuevo por cada llamada (desperdicio de conexiones y sockets)

**Problema real:** Un cliente HTTP sin `connectTimeout` ni `timeout` de lectura llama a un proveedor caído y bloquea todos los hilos del servidor durante minutos.

**Modelo mental:** `HttpClient` es tu central telefónica reutilizable (se crea una sola vez); cada `HttpRequest` es una llamada con un reloj despertador (`timeout(Duration.ofSeconds(3))`) que cuelga si nadie responde.

#### Cómo funciona

```mermaid
flowchart LR
  Cli["HttpClient (connectTimeout 3s)"] --> Req["HttpRequest (timeout 5s + headers)"]
  Req -->|"200..299"| Ok["Procesar body"]
  Req -->|"4xx / 5xx / Timeout"| Err["Manejar error controlado"]
```

1. **Fijar dos timeouts distintos:** `connectTimeout` limita abrir TCP/TLS; `request.timeout(...)` limita esperar la respuesta completa.
2. **Validar el status code:** Un `404` o `500` NO lanza excepción en `HttpClient`; debes inspeccionar `response.statusCode()`.
3. **Reutilizar la instancia `HttpClient`:** Es thread-safe y mantiene el pool de conexiones HTTP/2 vivo.

#### Conceptos clave
- **`connectTimeout`:** Tiempo máximo permitido para establecer la conexión TCP/TLS con el servidor remoto.
- **`HttpResponse<String>`:** Objeto inmutable devuelto por `HttpClient.send` que contiene `statusCode()`, `headers()` y `body()`.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y Crea `ClienteHttpSeguro.java` en `~/labs/java/tienda-aurora` levantando un micro-servidor local `HttpServer` del propio JDK para probar `HttpClient` sin depender de internet:

```java
import com.sun.net.httpserver.HttpServer;
import java.net.*;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

public class ClienteHttpSeguro {
    public static void main(String[] args) throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/api/estado", ex -> {
            byte[] body = "{\"servicio\":\"aurora\",\"ok\":true}".getBytes(StandardCharsets.UTF_8);
            ex.getResponseHeaders().add("Content-Type", "application/json");
            ex.sendResponseHeaders(200, body.length);
            ex.getResponseBody().write(body);
            ex.close();
        });
        server.start();
        try (HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(2)).build()) {
            URI uri = URI.create("http://127.0.0.1:" + server.getAddress().getPort() + "/api/estado");
            HttpRequest req = HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(3)).GET().build();
            HttpResponse<String> resp = client.send(req, HttpResponse.BodyHandlers.ofString());
            System.out.println("HTTP " + resp.statusCode() + " -> " + resp.body());
        } finally {
            server.stop(0);
        }
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
javac ClienteHttpSeguro.java && java ClienteHttpSeguro
```

Usar puerto `0` hace que el SO elija un puerto libre en `127.0.0.1`, así el ejemplo corre 100 % offline y determinista probando `HttpClient` real con timeouts.

**Salida esperada:**
```text
HTTP 200 -> {"servicio":"aurora","ok":true}
```

> **Trampa común:** Asumir que `client.send(...)` lanza excepción ante un `500 Internal Server Error`: siempre devuelve un `HttpResponse` válido cuyo `statusCode()` debes verificar.

**Si algo falla:**
- **`HttpTimeoutException`:** El servidor tardó más que `Duration` configurado; decide si reintentar (solo en operaciones idempotentes) o devolver fallback.

#### Ejercicio verificable 1
¿Lanza excepción `HttpClient.send(...)` cuando el servidor responde con código HTTP 500?

**Respuesta esperada:** No, devuelve un HttpResponse normal y tu código debe comprobar response.statusCode()

</details>

## Taller 7: Consultar servicios en paralelo con hilos virtuales

> **Qué vas a construir:** un programa que pide el precio de 6 productos a un servicio HTTP lento (400 ms por respuesta, y uno que tarda 3 s). Primero lo harás en secuencia y después en paralelo con hilos virtuales, con un `timeout` que impide que el servicio lento bloquee todo. Al final provocarás una condición de carrera y la corregirás con `AtomicInteger`.
> **Tiempo:** 60 min · **Probado con:** JDK 25 (sirve desde JDK 21). Las salidas de este taller son reales; tus milisegundos variarán un poco.

```mermaid
gantt
  dateFormat X
  axisFormat %L ms
  section Secuencial
  5 consultas de 400 ms + timeout de 1 s :0, 3000
  section Hilos virtuales
  6 consultas al mismo tiempo (manda la más lenta) :0, 1000
```

### Paso 0. Qué vas a ejecutar

Todo vive en `ConsultaParalela.java` dentro de `~/labs/java/tienda-aurora`. El mismo archivo levanta un **servidor HTTP falso** en el puerto 8089 (con `com.sun.net.httpserver`, incluido en el JDK) para que no dependas de internet.

### Paso 1. El programa completo

```java
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class ConsultaParalela {

    static final List<String> SKUS = List.of("TEC-1042", "MOU-0007", "MON-3001", "AUD-0420", "CAM-0099", "LEN-5000");

    static final Map<String, Integer> PRECIOS = Map.of(
            "TEC-1042", 4500, "MOU-0007", 1990, "MON-3001", 89900,
            "AUD-0420", 12950, "CAM-0099", 7400, "LEN-5000", 3200);

    static HttpServer iniciarServidorFalso() throws IOException {
        HttpServer servidor = HttpServer.create(new InetSocketAddress("127.0.0.1", 8089), 0);
        servidor.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
        servidor.createContext("/precio/", intercambio -> {
            String sku = intercambio.getRequestURI().getPath().substring("/precio/".length());
            dormir(sku.equals("LEN-5000") ? 3000 : 400);
            byte[] cuerpo = ("{\"sku\":\"" + sku + "\",\"precio\":" + PRECIOS.get(sku) + "}")
                    .getBytes(StandardCharsets.UTF_8);
            intercambio.sendResponseHeaders(200, cuerpo.length);
            try (var salida = intercambio.getResponseBody()) {
                salida.write(cuerpo);
            }
        });
        servidor.start();
        return servidor;
    }

    static final HttpClient CLIENTE = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(2))
            .build();

    static String consultar(String sku) {
        HttpRequest peticion = HttpRequest.newBuilder(URI.create("http://127.0.0.1:8089/precio/" + sku))
                .timeout(Duration.ofSeconds(1))
                .GET()
                .build();
        try {
            HttpResponse<String> respuesta = CLIENTE.send(peticion, HttpResponse.BodyHandlers.ofString());
            return respuesta.statusCode() + " " + respuesta.body();
        } catch (HttpTimeoutException e) {
            return "TIMEOUT " + sku;
        } catch (IOException e) {
            return "ERROR " + sku + ": " + e.getMessage();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return "INTERRUMPIDO " + sku;
        }
    }

    public static void main(String[] args) throws Exception {
        HttpServer servidor = iniciarServidorFalso();
        try {
            long inicio = System.nanoTime();
            for (String sku : SKUS) {
                consultar(sku);
            }
            System.out.printf("Secuencial:     %d ms%n", (System.nanoTime() - inicio) / 1_000_000);

            inicio = System.nanoTime();
            List<String> resultados = new ArrayList<>();
            try (ExecutorService hilos = Executors.newVirtualThreadPerTaskExecutor()) {
                List<Future<String>> futuros = new ArrayList<>();
                for (String sku : SKUS) {
                    futuros.add(hilos.submit(() -> consultar(sku)));
                }
                for (Future<String> f : futuros) {
                    resultados.add(f.get());
                }
            }
            System.out.printf("Hilos virtuales: %d ms%n", (System.nanoTime() - inicio) / 1_000_000);
            resultados.forEach(r -> System.out.println("  " + r));
        } finally {
            servidor.stop(0);
        }
    }

    static void dormir(long ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
```

### Paso 2. Lee las piezas clave

| Pieza | Qué hace |
|---|---|
| `HttpClient` en `static final` | Se crea **uno** y se reutiliza: mantiene conexiones abiertas y es seguro entre hilos. Crear uno por petición desperdicia recursos. |
| `.timeout(Duration.ofSeconds(1))` | Si el servidor no responde en 1 s, `send` lanza `HttpTimeoutException`. Sin timeout, un servicio caído puede dejar tu programa esperando para siempre. |
| `catch (InterruptedException e)` + `interrupt()` | Restaura la señal de interrupción para que quien gestione el hilo se entere. Nunca la ignores. |
| `Executors.newVirtualThreadPerTaskExecutor()` | Un hilo virtual por tarea. Son tan baratos que puedes crear miles: mientras uno espera la red, la JVM usa el hilo real para otro. |
| `try (ExecutorService hilos = ...)` | Desde JDK 21 el executor es `AutoCloseable`: al cerrar el bloque espera a que terminen las tareas y libera los hilos. Sin esto, quedan hilos colgados. |
| `Future<String>` y `f.get()` | `submit` devuelve al instante una promesa; `get()` espera su resultado. Se recogen en el mismo orden en que se enviaron. |

### Paso 3. Ejecuta y compara

```bash
java ConsultaParalela.java
```

**Salida real:**
```text
Secuencial:     3137 ms
Hilos virtuales: 1005 ms
  200 {"sku":"TEC-1042","precio":4500}
  200 {"sku":"MOU-0007","precio":1990}
  200 {"sku":"MON-3001","precio":89900}
  200 {"sku":"AUD-0420","precio":12950}
  200 {"sku":"CAM-0099","precio":7400}
  TIMEOUT LEN-5000
```

**Comprueba los números:**
- **Secuencial ≈ 3 s:** 5 consultas × 400 ms = 2 s, más 1 s esperando a `LEN-5000` hasta el timeout.
- **En paralelo ≈ 1 s:** todas empiezan a la vez; el tiempo total es el de la **más lenta**, que se corta a 1 s por el timeout. Sin timeout serían 3 s.

### Paso 4. Provoca una condición de carrera

Crea `Carrera.java`. 100 000 tareas incrementan dos contadores desde 8 hilos a la vez:

```java
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;

public class Carrera {
    static int contadorInseguro = 0;
    static final AtomicInteger contadorSeguro = new AtomicInteger();

    public static void main(String[] args) {
        try (ExecutorService hilos = Executors.newFixedThreadPool(8)) {
            for (int i = 0; i < 100_000; i++) {
                hilos.submit(() -> {
                    contadorInseguro++;
                    contadorSeguro.incrementAndGet();
                });
            }
        }
        System.out.println("Esperado:         100000");
        System.out.println("int con ++:       " + contadorInseguro);
        System.out.println("AtomicInteger:    " + contadorSeguro.get());
    }
}
```

```bash
java Carrera.java
```

**Salida real (tres ejecuciones seguidas):**
```text
Esperado:         100000
int con ++:       99999
AtomicInteger:    100000

Esperado:         100000
int con ++:       99999
AtomicInteger:    100000

Esperado:         100000
int con ++:       99994
AtomicInteger:    100000
```

`contadorInseguro++` parece una sola operación pero son tres: leer, sumar 1 y escribir. Si dos hilos leen el mismo valor a la vez, uno de los incrementos se pierde. El número cambia en cada ejecución y en cada máquina (con más núcleos se pierden más). `AtomicInteger.incrementAndGet()` hace las tres cosas como una sola operación indivisible, por eso siempre da 100000.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| `BindException: Address already in use` | Otro programa usa el puerto 8089 o quedó una ejecución anterior abierta | Cambia `8089` por otro puerto en los dos sitios donde aparece, o cierra el proceso anterior. |
| `newVirtualThreadPerTaskExecutor` no existe | Tu JDK es menor que 21 | Instala JDK 21 o superior. |
| El programa no termina | Quitaste `servidor.stop(0)` o el `try` del executor | El `finally` detiene el servidor; el `try (...)` cierra el executor. |
| Todos los resultados son `ERROR ... Connection refused` | El servidor no arrancó antes de las consultas | `iniciarServidorFalso()` debe llamarse antes del primer `consultar`. |
| `int con ++` siempre da 100000 | Tu máquina tiene muy pocos núcleos | Sube el ciclo a 1 000 000 o el pool a 16 hilos; la carrera sigue existiendo aunque no la veas. |

### Retos para afianzar

1. Cambia el timeout a 4 segundos y explica el nuevo tiempo de la versión en paralelo.
2. Reemplaza el bucle de `Future` por `CompletableFuture.supplyAsync(() -> consultar(sku), hilos)` y une los resultados con `CompletableFuture.allOf`.
3. Sube la lista a 200 SKU (todos de 400 ms). Mide la versión secuencial y la paralela, y explica por qué la paralela casi no crece.
