# Módulo 10: Concurrencia moderna: hilos, sincronización y Virtual Threads

**Al terminar podrás** hacer varias cosas a la vez sin que los datos compartidos se dañen.

**Vienes de:** [Módulo 9: Mapeo objeto-relacional con JPA e Hibernate](/curso/java/9).

**Sigues con:** [Módulo 11: Programación de red y APIs HTTP con java.net.http.HttpClient](/curso/java/11).

## Aprende construyendo

### Tema 1: ExecutorService y cierre ordenado (shutdown / awaitTermination) sin fugas · Experto · 70 min

#### Explicación

Un **hilo** es una línea de ejecución. Con varios, el programa hace varias cosas a la vez.

En lugar de crear hilos a mano se usa un **`ExecutorService`**: un grupo de hilos al que le entregas tareas. Cada una devuelve un **`Future`**, una promesa del resultado.

Hay que **cerrarlo**; si no, el programa no termina nunca:

1. `pool.shutdown()`: no acepta más tareas y termina las que hay.
2. `pool.awaitTermination(...)`: espera un tiempo máximo.
3. `pool.shutdownNow()`: si se pasa ese tiempo, las interrumpe.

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

`Future.get()` detiene a quien llama hasta que llega el resultado. Con **`CompletableFuture`** describes qué hacer cuando llegue:

- `supplyAsync`: empieza una tarea en paralelo.
- `thenCombine`: une dos resultados cuando ambos están.
- `orTimeout(100, TimeUnit.MILLISECONDS)`: deja de esperar pasado ese tiempo.
- `exceptionally`: entrega un valor de respaldo si algo falló.

Toda llamada a un servicio externo necesita un tiempo máximo.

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

### Tema 3: Virtual Threads: miles de esperas a la vez con código normal · Experto · 75 min

#### Explicación

Un hilo normal ocupa memoria del sistema operativo (del orden de 1 MB), así que no puedes tener cientos de miles. Y un servidor pasa casi todo el tiempo **esperando**: a la base de datos o a otro servicio.

Los **hilos virtuales** son hilos muy ligeros que maneja Java. Cuando uno se queda esperando, Java lo aparta y usa ese hilo del sistema para otro trabajo. Puedes tener miles, escribiendo el código normal.

Ayudan cuando se espera mucho, no cuando se calcula mucho.

#### Ejemplos

```animacion
j10-virtual-threads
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

Cada procesador puede guardar su propia copia de una variable. Por eso un hilo puede cambiar `activo = false` y otro seguir viendo `true`.

**`volatile`** obliga a que el cambio lo vean los demás hilos.

Pero no basta para `contador++`, que son tres pasos: leer, sumar y escribir. Dos hilos pueden leer el mismo número y perderse una suma.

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

Cuando varios hilos cambian lo mismo, usa una de estas tres herramientas:

| Herramienta | Para |
|---|---|
| `AtomicInteger`, `AtomicLong` | sumar a un número en un solo paso |
| `ConcurrentHashMap` | un mapa compartido; con `merge` o `computeIfAbsent` |
| `ReentrantLock` | proteger varios pasos juntos, como comprobar stock y descontar |

Con el *lock*, llama a `lock()` antes del `try` y a `unlock()` en el `finally`, para que se libere aunque haya un error.

#### Ejemplos

```animacion
j10-atomic-lock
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

A veces un dato, como el usuario de la petición, lo necesitan métodos muy internos, y pasarlo como parámetro por todos ensucia el código.

Un **`ScopedValue`** (estable desde Java 25) vale solo **dentro de un bloque**: `where(CLAVE, valor).run(...)`. Todo lo que se llame dentro puede leerlo, nadie puede cambiarlo y al salir desaparece.

Antes se usaba `ThreadLocal`, que se puede modificar y hay que acordarse de limpiar.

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

Si lanzas dos tareas y una falla, con un `ExecutorService` la otra sigue corriendo aunque ya no sirva.

La **concurrencia estructurada** trata las dos como un solo trabajo: viven dentro de un bloque `try`, `join()` las espera y, si una falla, **se cancela la otra**.

En Java 25 todavía está en **vista previa** (puede cambiar), por eso se ejecuta con `--enable-preview`.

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
javac DemoExecutorShutdown.java DemoCompletableFuture.java DemoVirtualThreads.java DemoCarreraVsAtomico.java
java DemoExecutorShutdown
java DemoCompletableFuture
java DemoVirtualThreads
java DemoCarreraVsAtomico
```

2. Compara con esta salida. El tiempo en milisegundos y el número de la línea con condición de carrera cambian en cada ejecución (a veces la carrera no se ve y sale 40000); el resto debe coincidir:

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
