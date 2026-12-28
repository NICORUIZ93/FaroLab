# Módulo 10: Concurrencia moderna: hilos, sincronización y Virtual Threads

**Objetivo:** ejecutar trabajo paralelo en **Java 25** sin fugas de hilos, bloqueos infinitos ni condiciones de carrera: cerrar ordenadamente `ExecutorService`, acotar `CompletableFuture` con timeouts, escalar miles de esperas de E/S con **Virtual Threads**, distinguir visibilidad (`volatile`) de atomicidad (`AtomicInteger`, `ConcurrentHashMap`) y proteger invariantes compuestas.

**Vienes de:** [Módulo 9: Mapeo objeto-relacional con JPA e Hibernate](/curso/java/9).

**Sigues con:** [Módulo 11: Programación de red y APIs HTTP con java.net.http.HttpClient](/curso/java/11).

## Aprende construyendo

### Tema 1: ExecutorService y cierre ordenado (shutdown / awaitTermination) sin fugas · Experto · 70 min

#### Explicación

Crear hilos a mano con `new Thread(...).start()` para cada petición no escala ni permite acotar recursos ni recuperar resultados tipados con excepciones controladas. Por eso Java ofrece `ExecutorService` (`Executors.newFixedThreadPool(2)`), al que envías tareas `Callable<T>` y recibes un `Future<T>`.

El fallo más común en servicios y scripts es olvidar cerrar el pool: los hilos de un pool tradicional son hilos no-*daemon*, así que aunque termine `main()`, **la JVM nunca se apaga**. La secuencia correcta siempre va en un `finally`: `pool.shutdown()` (deja terminar lo ya enviado), `pool.awaitTermination(...)` y solo si expira el tiempo límite, `pool.shutdownNow()`.

#### Ejemplos

```animacion
j10-executor-shutdown
```

[Laboratorio visual interactivo: Hilos, pools y Virtual Threads en Java 25](/visuals/temas/java/modulo-5-concurrencia.html)

**Archivo — `DemoExecutorShutdown.java`:**

```java
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

public class DemoExecutorShutdown {
    public static void main(String[] args) throws Exception {
        // Pool acotado a 2 hilos para no saturar CPU ante ráfagas de cotizaciones
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            Callable<String> cotizacion = () -> {
                Thread.sleep(30);
                return "CAF-001 cotizado en " + Thread.currentThread().getName();
            };
            Future<String> futuro = pool.submit(cotizacion);
            // Timeout evita bloqueo infinito si una tarea externa se cuelga
            System.out.println(futuro.get(2, TimeUnit.SECONDS));
        } finally {
            // Rechaza nuevas tareas y espera drenar las activas antes de forzar cierre
            pool.shutdown();
            if (!pool.awaitTermination(2, TimeUnit.SECONDS)) {
                pool.shutdownNow();
            }
            System.out.println("Pool cerrado ordenadamente: " + pool.isTerminated());
        }
    }
}
```

```bash
javac DemoExecutorShutdown.java && java DemoExecutorShutdown
```

```salida
CAF-001 cotizado en pool-1-thread-1
Pool cerrado ordenadamente: true
```

#### Comprueba que funciona

1. **Rompe y comprueba · 2 min:** comenta temporalmente las líneas que están dentro del bloque `finally` en `DemoExecutorShutdown.java` (deja las llaves), vuelve a ejecutar `java DemoExecutorShutdown` y observa que el prompt de la terminal no regresa hasta que canceles el proceso (`Ctrl+C`). Restaura `finally`.

---

### Tema 2: Composición asíncrona con CompletableFuture y timeouts obligatorios · Experto · 70 min

#### Explicación

`Future.get()` bloquea al hilo que llama hasta que termina la tarea. Cuando necesitas consultar **dos proveedores independientes en paralelo** (por ejemplo, el precio en catálogo y la tarifa de envío express) y combinar sus resultados solo cuando ambos estén listos, **`CompletableFuture`** permite encadenar tuberías asíncronas con `supplyAsync`, `thenCombine` y manejo de fallos declarativo.

Toda llamada externa en un sistema productivo necesita un techo máximo de tiempo: **`orTimeout(100, TimeUnit.MILLISECONDS)`** corta la espera si el proveedor externo tarda demasiado, permitiendo que **`exceptionally(...)`** entregue una tarifa estándar de respaldo sin tumbar la compra.

#### Ejemplos

```animacion
j10-completable-future
```

**Archivo — `DemoCompletableFuture.java`:**

```java
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

public class DemoCompletableFuture {
    public static void main(String[] args) {
        // Consulta precio base en paralelo mientras se cotiza el envío externo
        CompletableFuture<Long> precioCatalogo = CompletableFuture.supplyAsync(() -> 1490L);
        CompletableFuture<Long> envioExpress = CompletableFuture.supplyAsync(() -> {
            try {
                Thread.sleep(300);
            } catch (InterruptedException ignored) {
                // Restaura flag de interrupción para cooperar con cancelaciones
                Thread.currentThread().interrupt();
            }
            return 500L;
        // Corta la espera a 100 ms para no degradar latencia del checkout
        }).orTimeout(100, TimeUnit.MILLISECONDS)
                // Fallback seguro: usa tarifa estándar si el proveedor vence o falla
                .exceptionally(err -> {
                    System.out.println("Timeout proveedor envío -> usando tarifa estándar");
                    return 300L;
                });

        // Combina ambas ramas al completarse sin bloquear hilos manualmente
        long total = precioCatalogo.thenCombine(envioExpress, Long::sum).join();
        System.out.println("Total combinado con respaldo: " + total + " centavos");
    }
}
```

```bash
javac DemoCompletableFuture.java && java DemoCompletableFuture
```

```salida
Timeout proveedor envío -> usando tarifa estándar
Total combinado con respaldo: 1790 centavos
```

#### Comprueba que funciona

1. Reduce temporalmente el `Thread.sleep(300)` del proveedor a `20` ms y confirma que ahora toma la tarifa express (`1990 centavos`).
2. **Rompe y comprueba · 2 min:** quita `.exceptionally(...)` dejando `orTimeout(100, MILLISECONDS)` frente a `sleep(300)`, ejecuta y observa la `CompletionException` envolviendo a `TimeoutException`. Restaura el fallback.

---

### Tema 3: Virtual Threads en Java 25: concurrencia masiva en E/S sin complejidad · Experto · 75 min

#### Explicación

Los hilos tradicionales (`Platform Thread`) están ligados 1 a 1 a hilos del sistema operativo: consumen alrededor de 1 MB de stack cada uno y crear decenas de miles colapsa la memoria. Sin embargo, en microservicios Java el 95 % del tiempo cada hilo está **esperando E/S** (una respuesta de PostgreSQL o un API HTTP), no usando la CPU.

Los **Virtual Threads** (definitivos desde Java 21 y mejorados en Java 25) son hilos ultraligeros gestionados por la propia JVM. Cuando un Virtual Thread llega a una operación bloqueante (`Thread.sleep`, JDBC o `HttpClient.send`), la JVM lo desmonta automáticamente del hilo del sistema operativo (*carrier thread*) para que otro ejecute trabajo útil. Así escribes código imperativo fácil de depurar con capacidad para **miles de esperas simultáneas**.

#### Ejemplos

```animacion
j10-virtual-threads
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  VT["200 Virtual Threads (Thread.sleep 50 ms)"] -->|"Se desmontan al esperar E/S"| Carrier["Pocos Carrier Threads del SO"]
  Carrier -->|"Completa casi en paralelo"| Total["Tiempo real en Java 25: ~64 ms"]
```

**Archivo — `DemoVirtualThreads.java`:**

```java
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class DemoVirtualThreads {
    public static void main(String[] args) throws Exception {
        Instant inicio = Instant.now();
        List<Future<Boolean>> tareas = new ArrayList<>();

        // try-with-resources espera a que terminen todos los virtual threads antes de salir
        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            // Un hilo virtual por tarea bloqueante evita crear cientos de hilos de SO
            for (int i = 0; i < 200; i++) {
                tareas.add(executor.submit(() -> {
                    Thread.sleep(50);
                    return Thread.currentThread().isVirtual();
                }));
            }
        }

        // Recopila confirmación de que cada tarea corrió en un virtual thread real
        long virtuales = 0;
        for (Future<Boolean> f : tareas) {
            if (f.get()) {
                virtuales++;
            }
        }
        long ms = Duration.between(inicio, Instant.now()).toMillis();
        System.out.println("200 tareas I/O con Virtual Threads: virtuales=" + virtuales + ", tiempo=" + ms + " ms");
    }
}
```

```bash
javac DemoVirtualThreads.java && java DemoVirtualThreads
```

```salida
200 tareas I/O con Virtual Threads: virtuales=200, tiempo=64 ms
```

#### Comprueba que funciona

1. Ejecuta `DemoVirtualThreads`: 200 tareas durmiendo `50 ms` cada una completan juntas en `~64 ms` (no `200 * 50 ms = 10.000 ms`).
2. **Rompe y comprueba · 2 min:** sustituye temporalmente `newVirtualThreadPerTaskExecutor()` por `Executors.newFixedThreadPool(4)` y mide cómo el tiempo real salta por encima de `2.500 ms`. Restaura los Virtual Threads.

---

### Tema 4: Visibilidad entre hilos: volatile y relación happens-before · Experto · 70 min

#### Explicación

Cada núcleo de CPU guarda copias locales de variables en sus registros o cachés L1/L2. Si el hilo A modifica `activo = false`, el hilo B puede seguir leyendo `true` desde su caché durante milisegundos o para siempre.

El modificador **`volatile`** establece una relación **`happens-before`** en el modelo de memoria de Java (JMM): toda escritura a una variable `volatile` se vacía inmediatamente a memoria principal y toda lectura posterior ve ese cambio. Sin embargo, **`volatile` NO vuelve atómica una operación compuesta** como `contador++` (que en bytecode son tres pasos: leer, sumar `1` y escribir).

- **Diferencia lectura-escritura:** `contador++` son 3 instrucciones separadas en CPU.

#### Ejemplos

```animacion
j10-volatile-visibilidad
```

**Resultado real verificado ejecutando `DemoCarreraVsAtomico` (8 hilos × 5.000 = 40.000 esperados):**

```bash
javac DemoCarreraVsAtomico.java && java DemoCarreraVsAtomico
```

```salida
Esperado exacto: 40000
volatile contador++ (condición de carrera): 39783
AtomicInteger.incrementAndGet(): 40000
ConcurrentHashMap.merge CAF-001: 40000
```

#### Comprueba que funciona

1. **Rompe y comprueba · 2 min:** sube el ciclo a `50_000` iteraciones por hilo en `DemoCarreraVsAtomico` y observa cómo la pérdida crece proporcionalmente mientras los contadores seguros siguen en `400000`.

---

### Tema 5: Concurrencia sin carreras: AtomicInteger, ConcurrentHashMap y ReentrantLock · Experto · 75 min

#### Explicación

Para contar, acumular o coordinar estado compartido entre hilos de forma correcta y veloz, la librería `java.util.concurrent` ofrece tres herramientas principales:

1. **`AtomicInteger` / `AtomicLong`:** ejecutan `incrementAndGet()` mediante instrucciones atómicas de hardware (*Compare-And-Swap*, CAS) sin bloquear hilos.
2. **`ConcurrentHashMap`:** permite escrituras concurrentes particionadas y actualizaciones atómicas por clave usando `merge(clave, 1, Integer::sum)` o `computeIfAbsent(...)`.
3. **`ReentrantLock`:** cuando necesitas proteger **varios campos relacionados a la vez** (por ejemplo, comprobar stock y descontarlo junto con registrar auditoría en una invariante única), usa un lock explícito con `lock.lock()` dentro de `try { ... } finally { lock.unlock(); }` (nunca dentro de `synchronized` si vas a realizar operaciones largas con Virtual Threads en versiones previas a Java 24, aunque `ReentrantLock` siempre es limpio y flexible con `tryLock(timeout)`).

#### Ejemplos

```animacion
j10-atomic-lock
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart TB
  Need{"¿Qué vas a compartir entre hilos?"} -->|"Una bandera booleana simple"| Vol["volatile boolean"]
  Need -->|"Un contador numérico independiente"| Atom["AtomicInteger / LongAdder"]
  Need -->|"Mapa clave -> valor / conteos"| Chm["ConcurrentHashMap.merge"]
  Need -->|"Invariante compuesta de varios pasos"| Lock["ReentrantLock + try/finally unlock"]
```

**Archivo — `DemoCarreraVsAtomico.java`:**

```java
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

public class DemoCarreraVsAtomico {
    // volatile garantiza visibilidad entre hilos, pero ++ sigue sin ser atómico
    private static volatile int contadorVolatile = 0;
    // AtomicInteger usa CAS en hardware para incrementos sin lock ni pérdida de updates
    private static final AtomicInteger contadorAtomico = new AtomicInteger(0);

    public static void main(String[] args) throws InterruptedException {
        ConcurrentHashMap<String, Integer> ventasPorSku = new ConcurrentHashMap<>();
        List<Thread> hilos = new ArrayList<>();

        for (int h = 0; h < 8; h++) {
            Thread t = Thread.ofPlatform().start(() -> {
                for (int i = 0; i < 5000; i++) {
                    // Lectura-modificación-escritura no atómica: perderá incrementos bajo contención
                    contadorVolatile++;
                    contadorAtomico.incrementAndGet();
                    // merge ejecuta suma atómica por clave dentro del segmento bloqueado
                    ventasPorSku.merge("CAF-001", 1, Integer::sum);
                }
            });
            hilos.add(t);
        }
        for (Thread t : hilos) {
            t.join();
        }

        System.out.println("Esperado exacto: 40000");
        System.out.println("volatile contador++ (condición de carrera): " + contadorVolatile);
        System.out.println("AtomicInteger.incrementAndGet(): " + contadorAtomico.get());
        System.out.println("ConcurrentHashMap.merge CAF-001: " + ventasPorSku.get("CAF-001"));
    }
}
```

```bash
javac DemoCarreraVsAtomico.java && java DemoCarreraVsAtomico
```

```salida
Esperado exacto: 40000
volatile contador++ (condición de carrera): 39783
AtomicInteger.incrementAndGet(): 40000
ConcurrentHashMap.merge CAF-001: 40000
```

#### Comprueba que funciona

1. **Rompe y comprueba · 2 min:** reemplaza temporalmente `ventasPorSku.merge(...)` por `ventasPorSku.put("CAF-001", ventasPorSku.getOrDefault("CAF-001", 0) + 1);` (que aunque el mapa sea concurrente, hace lectura y escritura en dos pasos separados), ejecuta el programa y comprueba cómo pierde conteos. Restaura `merge(...)`.

---

### Tema 6: Scoped Values · Experto · 40 min

#### Explicación

A veces un dato (el usuario de la petición, un identificador de rastreo) lo necesitan métodos muy abajo, y pasarlo como parámetro por todos ensucia el código. `ThreadLocal` lo resolvía, pero es mutable y hay que acordarse de limpiarlo.

Un **`ScopedValue`** (estable desde Java 25) se **liga a un bloque**: `where(CLAVE, valor).run(...)`. Todo lo que se llame dentro lo lee; al salir desaparece solo y nadie puede cambiarlo a mitad de camino. Encaja con los hilos virtuales, que pueden ser miles.

#### Ejemplos

```animacion
jx-scoped
```

`Contexto.java`

```java
public class Contexto {
    static final ScopedValue<String> USUARIO = ScopedValue.newInstance();

    static void registrar(String accion) {
        System.out.println(USUARIO.get() + " -> " + accion);
    }

    public static void main(String[] args) {
        ScopedValue.where(USUARIO, "ana").run(() -> registrar("compra"));
        ScopedValue.where(USUARIO, "luis").run(() -> registrar("devolución"));
        System.out.println("fuera del alcance, ¿hay usuario? " + USUARIO.isBound());
    }
}
```

```bash
java Contexto.java
```

```salida
ana -> compra
luis -> devolución
fuera del alcance, ¿hay usuario? false
```

#### Comprueba que funciona

1. Cada llamada ve su propio usuario y fuera del bloque no queda ninguno.
2. **Rompe y comprueba · 3 min:** agrega `registrar("sin alcance");` al inicio de `main`: `NoSuchElementException: ScopedValue not bound`.

**Si no ves eso:** antes de Java 25 era una función de vista previa; revisa `java -version`.

### Tema 7: Concurrencia estructurada · Experto · 45 min

#### Explicación

Si lanzas dos tareas en paralelo y una falla, con un `ExecutorService` la otra sigue corriendo sin dueño. La **concurrencia estructurada** trata las tareas como una sola unidad: viven dentro de un bloque `try`, `join()` las espera y, si una falla, **cancela las demás**.

En Java 25 sigue en **vista previa** (su API puede cambiar), por eso se ejecuta con `--enable-preview`.

#### Ejemplos

```animacion
jx-estructurada
```

`Ficha.java`

```java
import java.util.concurrent.StructuredTaskScope;

public class Ficha {
    static String precio() throws InterruptedException { Thread.sleep(300); return "1200"; }
    static String stock() throws InterruptedException { Thread.sleep(300); return "8"; }

    public static void main(String[] args) throws Exception {
        long inicio = System.nanoTime();
        try (var scope = StructuredTaskScope.open()) {
            var p = scope.fork(Ficha::precio);
            var s = scope.fork(Ficha::stock);
            scope.join();   // espera a las dos; si una falla, cancela la otra
            System.out.println("precio " + p.get() + ", stock " + s.get());
        }
        System.out.println("en menos de 500 ms: " + ((System.nanoTime() - inicio) / 1_000_000 < 500));
    }
}
```

```bash
java --enable-preview --source 25 Ficha.java
```

```salida
precio 1200, stock 8
en menos de 500 ms: true
```

#### Comprueba que funciona

1. Cada tarea tarda 300 ms y el total queda por debajo de 500: corrieron a la vez.
2. **Rompe y comprueba · 3 min:** haz que `stock()` lance `new IllegalStateException("sin inventario")`: `join()` falla con `FailedException` y no se imprime la ficha.

**Si no ves eso:** si dice que la API es de vista previa, falta `--enable-preview`; el código es para JDK 25.

## Taller 10: Motor concurrente de inventario con Virtual Threads y AtomicInteger

**Objetivo:** compilar y ejecutar los cuatro programas de concurrencia en OpenJDK 25 demostrando cierre limpio de pools, timeouts con fallback, 200 Virtual Threads en ~64 ms y eliminación total de condiciones de carrera.

1. Compila y ejecuta la batería del taller:

```bash
javac *.java
java DemoExecutorShutdown
java DemoCompletableFuture
java DemoVirtualThreads
java DemoCarreraVsAtomico
```

2. Verifica exactamente estas salidas observadas en OpenJDK 25:

```salida
CAF-001 cotizado en pool-1-thread-1
Pool cerrado ordenadamente: true
Timeout proveedor envío -> usando tarifa estándar
Total combinado con respaldo: 1790 centavos
200 tareas I/O con Virtual Threads: virtuales=200, tiempo=64 ms
Esperado exacto: 40000
volatile contador++ (condición de carrera): 39783
AtomicInteger.incrementAndGet(): 40000
ConcurrentHashMap.merge CAF-001: 40000
```

**Para ir más allá:** consulta la guía oficial de [Java 25 Virtual Threads (JEP 444 / 491)](https://docs.oracle.com/en/java/javase/25/core/virtual-threads.html) y el paquete `java.util.concurrent`.

## Autoevaluación del capítulo

```practica
id: jv10-vthreads
pregunta: ¿Para qué brillan los Virtual Threads de Java 25?
opciones:
- Para cálculos matemáticos intensivos en CPU
- [x] Para manejar muchísima concurrencia de E/S (red, disco) de forma barata
- Para reemplazar los records
- Para compilar más rápido
pista: Su ventaja es la espera de E/S, no la CPU.
paso: Los hilos de plataforma son costosos; miles saturan la memoria.
paso: Los virtuales son baratos y escalan la E/S concurrente masivamente.
```

```practica
id: jv10-volatile
pregunta: ¿Qué garantiza marcar un campo como volatile?
opciones:
- Que sea inmutable
- [x] Visibilidad: un hilo ve el último valor escrito por otro (happens-before)
- Que sea más rápido
- Exclusión mutua total
pista: Resuelve el problema de visibilidad entre hilos, no el de atomicidad compuesta.
paso: Sin volatile, un hilo puede leer un valor cacheado y desactualizado.
paso: volatile asegura que la escritura de un hilo sea visible para los demás.
```
