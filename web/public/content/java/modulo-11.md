# Módulo 11: La JVM en producción: memoria, GC, diagnóstico y empaquetado

Entiendes qué pasa dentro de la JVM, mides rendimiento sin engañarte y empaquetas para producción. Cierra con el **Taller 9**: diagnosticar una aplicación en vivo y crear un runtime mínimo con jlink.

## Aprende construyendo

### Tema 1: Anatomía de memoria JVM: Stack, Heap generacional y Metaspace · Avanzado · 50 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- distinguir qué vive en el **Stack** (marcos de llamada y variables locales por hilo) frente al **Heap** (objetos compartidos)
- comprender la hipótesis generacional (la mayoría de objetos mueren jóvenes en Eden)
- diferenciar `StackOverflowError` de `OutOfMemoryError: Java heap space`

**Problema real:** Un servicio muere con `OutOfMemoryError` y alguien sube `-Xmx` a ciegas sin saber si el problema era una caché sin límite en el Heap o una recursión infinita en el Stack.

**Modelo mental:** El **Stack** es la libreta personal de cada hilo (se borra automáticamente al salir de cada método); el **Heap** es el almacén compartido donde nacen todos los `new ...` y donde pasa el camión recolector (GC); **Metaspace** guarda los planos de las clases cargadas.

#### Cómo funciona

```mermaid
flowchart LR
  Th["Cada Hilo"] --> St["Stack (frames + refs locales)"]
  St -->|"apunta a"| Heap["Heap compartido: Young (Eden/Survivor) -> Old"]
  JVM["JVM"] --> Meta["Metaspace (metadatos de clases)"]
```

1. **Acotar Heap explícitamente en contenedores:** Usa `-Xms` y `-Xmx` (o `-XX:MaxRAMPercentage=75.0`) para que la JVM respete el límite de RAM de Docker/Kubernetes.
2. **Comprender Young GC vs Full GC:** Recoger objetos efímeros en Young Generation toma pocos milisegundos; llenar Old Generation dispara pausas largas.
3. **Diagnosticar `StackOverflowError`:** Casi siempre indica recursión sin caso base (un método llamándose a sí mismo infinitamente).

#### Conceptos clave
- **Heap:** Región de memoria compartida por todos los hilos donde se alojan las instancias de objetos y arreglos.
- **Metaspace:** Memoria nativa fuera del Heap donde la JVM almacena metadatos de clases cargadas.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y Crea `InspeccionMemoria.java` en `~/labs/java/tienda-aurora` para inspeccionar el Heap configurado con `-Xmx64m`:

```java
public class InspeccionMemoria {
    public static void main(String[] args) {
        Runtime rt = Runtime.getRuntime();
        long maxMb = rt.maxMemory() / (1024 * 1024);
        long totalMb = rt.totalMemory() / (1024 * 1024);
        long usadaMb = (rt.totalMemory() - rt.freeMemory()) / (1024 * 1024);

        System.out.println("Heap máximo (-Xmx): " + maxMb + " MB");
        System.out.println("Heap reservado    : " + totalMb + " MB");
        System.out.println("Heap usado aprox. : " + usadaMb + " MB");
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
javac InspeccionMemoria.java && java -Xms32m -Xmx64m InspeccionMemoria
```

Pasar `-Xms32m -Xmx64m` fija el tamaño inicial y máximo del Heap, y `Runtime.getRuntime()` reporta exactamente ese techo de `64 MB`.

**Salida esperada:**
```text
Heap máximo (-Xmx): 64 MB
Heap reservado    : 32 MB
Heap usado aprox. : 2 MB
```

> **Trampa común:** Llamar a `System.gc()` en código de producción esperando "limpiar memoria": suele forzar pausas *Stop-The-World* innecesarias empeorando la latencia.

**Si algo falla:**
- **`java.lang.OutOfMemoryError: Java heap space`:** Captura un heap dump automático añadiendo `-XX:+HeapDumpOnOutOfMemoryError` para ver qué clase acapara la RAM.

#### Ejercicio verificable 1
¿Qué bandera de la JVM fija el tamaño máximo del Heap y qué bandera genera un volcado automático si ocurre un `OutOfMemoryError`?

**Respuesta esperada:** -Xmx y -XX:+HeapDumpOnOutOfMemoryError

</details>

### Tema 2: Garbage Collectors (G1 vs ZGC) y compilación JIT · Avanzado · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- elegir entre G1GC (defecto equilibrado) y Generational ZGC (pausas sub-milisegundo)
- entender cómo el compilador JIT (*Just-In-Time*) calienta y optimiza el código más ejecutado
- observar pausas reales de GC con `-Xlog:gc*`

**Problema real:** Un microservicio de pagos en tiempo real sufre picos de latencia de 250 ms cada dos minutos por pausas de recolección y nadie sabe si medir GC o cambiar de recolector.

**Modelo mental:** G1GC es un servicio de limpieza general muy eficiente por regiones; **ZGC Generacional** (`-XX:+UseZGC -XX:+ZGenerational` en Java 21+) limpia casi todo en paralelo mientras la aplicación sigue atendiendo, manteniendo pausas por debajo de 1 ms.

#### Cómo funciona

```mermaid
flowchart LR
  BC["Bytecode (.class)"] -->|"Inicio rápido"| Int["Intérprete JVM"]
  Int -->|"Método caliente (>10k llamadas)"| JIT["Compilador JIT C2 -> Código máquina nativo"]
```

1. **Medir antes de tocar flags:** Añade `-Xlog:gc:stdout` para ver frecuencia y duración real de pausas antes de cambiar de GC.
2. **Usar G1GC por defecto:** Para la mayoría de APIs web con heaps de 1–16 GB, G1GC equilibra throughput y latencia.
3. **Considerar ZGC Generacional para p99 estricto:** Cuando tus SLO exigen pausas < 1 ms y cuentas con suficiente CPU libre, prueba `-XX:+UseZGC`.

#### Conceptos clave
- **Compilador JIT:** Compilador *Just-In-Time* de la JVM que traduce métodos ejecutados frecuentemente a código máquina nativo optimizado.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y Crea `CargaGc.java` y observa las pausas de G1GC con `-Xlog:gc`:

```java
import java.util.ArrayList;
import java.util.List;

public class CargaGc {
    public static void main(String[] args) {
        long suma = 0;
        for (int lote = 0; lote < 40; lote++) {
            List<byte[]> temp = new ArrayList<>();
            for (int i = 0; i < 50; i++) temp.add(new byte[64 * 1024]);
            suma += temp.size();
        }
        System.out.println("Lotes procesados sin fugas: " + suma);
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
javac CargaGc.java && java -Xmx64m -Xlog:gc CargaGc
```

Cada iteración asigna ~3.2 MB temporales y los libera al terminar el bloque. `-Xlog:gc` imprime en consola las recolecciones jóvenes (`Pause Young`) y cuántos milisegundos duraron.

**Salida esperada:**
```text
[...] GC(0) Pause Young (Normal) (G1 Evacuation Pause) ...ms
Lotes procesados sin fugas: 2000
```

> **Trampa común:** Copiar 25 flags viejas de GC encontradas en un blog de Java 8: muchas están obsoletas o empeoran la ergonomía moderna de G1/ZGC en Java 21+.

**Si algo falla:**
- **Pausas de GC cada vez más frecuentes sin liberar RAM:** Hay una fuga lógica (por ejemplo una `Map` estática creciendo sin límite).

#### Ejercicio verificable 2
¿Qué bandera de línea de comandos muestra en vivo las pausas del Garbage Collector en Java 21?

**Respuesta esperada:** -Xlog:gc

</details>

### Tema 3: Profiling de bajo impacto en producción con Java Flight Recorder (JFR) · Avanzado · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- grabar un perfil de CPU, asignaciones y bloqueos con `-XX:StartFlightRecording`
- inspeccionar eventos reales desde la terminal usando `jfr summary` y `jfr print`
- medir con evidencia real en vez de adivinar dónde está el cuello de botella

**Problema real:** Un proceso de facturación tarda 8 segundos y el equipo discute si es el SQL, el JSON o un regex, sin ninguna medición objetiva.

**Modelo mental:** JFR es la caja negra de un avión: graba continuamente muestras de CPU, memoria asignada, pausas GC y bloqueos de hilos en un archivo `.jfr` para reconstruir con precisión qué pasó.

#### Cómo funciona

```mermaid
flowchart LR
  Run["java -XX:StartFlightRecording=filename=perfil.jfr"] --> File["perfil.jfr"]
  File -->|"jfr summary perfil.jfr"| Rep["Top eventos: CPU, GC, locks"]
```

1. **Grabar en arranque o en caliente:** Al arrancar usa `-XX:StartFlightRecording=filename=perfil.jfr,dumponexit=true`; en un proceso ya vivo usa `jcmd <pid> JFR.start`.
2. **Resumir eventos en terminal:** `jfr summary perfil.jfr` lista conteos de eventos capturados (muestras CPU, asignaciones, GC).
3. **Abrir visualmente cuando necesites flamas:** JDK Mission Control (JMC) o IntelliJ Profiler abren archivos `.jfr` mostrando flamegraphs exactos.

#### Conceptos clave
- **JFR (Java Flight Recorder):** Framework de perfilado y diagnóstico integrado en la JVM con sobrecosto mínimo (<1 %).
- **`jcmd`:** Herramienta del JDK para enviar comandos de diagnóstico (JFR, thread dumps, heap dumps) a una JVM en ejecución.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y Reutiliza `CargaGc` del Tema 2 dentro de `~/labs/java/tienda-aurora` grabando un perfil JFR real e inspeccionándolo con `jfr summary`:

```bash
java -Xmx64m -XX:StartFlightRecording=filename=perfil.jfr,dumponexit=true CargaGc
jfr summary perfil.jfr | head -n 20
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
java -Xmx64m -XX:StartFlightRecording=filename=perfil.jfr,dumponexit=true CargaGc && jfr summary perfil.jfr | head -n 15
```

El primer comando ejecuta `CargaGc` escribiendo `perfil.jfr` al finalizar; `jfr summary` muestra inmediatamente el resumen de eventos grabados por la JVM.

**Salida esperada:**
```text
Lotes procesados sin fugas: 2000
Version: 2.1
Chunks: 1
... Event Type ...
```

**Trampa común:** Optimizar micro-detalles (como cambiar un `for-each` por un `for` clásico) antes de mirar JFR: el 90 % del tiempo suele estar en una consulta SQL, serialización o contención de locks.

**Si algo falla:**
- **`jfr: command not found`:** El binario `jfr` viene dentro de `$JAVA_HOME/bin` junto a `javac`.

#### Ejercicio verificable 3
¿Qué herramienta integrada del JDK permite grabar CPU, GC y locks en producción con menos de 1 % de sobrecosto?

**Respuesta esperada:** Java Flight Recorder (JFR)

</details>

#### Detecta el error
Un método llama `optionalUsuario.get().getEmail()` sin verificar `isPresent()` ni usar `orElseThrow()`. ¿Qué excepción rompe la petición cuando no existe el registro?

### Tema 4: Por qué System.nanoTime() engaña y cómo medir con JMH · Avanzado · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- entender las tres trampas de un microbenchmark ingenuo: falta de warmup JIT, eliminación de código muerto (*dead-code elimination*) y *constant folding*
- conocer las anotaciones base de JMH (`@Benchmark`, `@Warmup`, `@Measurement`, `Blackhole`)
- aplicar la regla de medir en condiciones realistas antes de concluir que una variante es más rápida

**Problema real:** Un equipo sustituye Streams por código ilegible tras un benchmark casero que midió en frío (sin warmup JIT) y en producción no mejoró ni un 1 %.

**Modelo mental:** Medir con `System.nanoTime()` en frío es cronometrar a un corredor mientras todavía se está atando los cordones; **JMH** calienta primero el JIT en una JVM aislada (`@Fork`), consume cada resultado con `Blackhole` y entrega promedios estadísticos reales.

#### Cómo funciona

```mermaid
flowchart LR
  Fork["JMH @Fork (JVM limpia)"] --> Warm["@Warmup (JIT compila a nativo)"]
  Warm --> Meas["@Measurement + Blackhole.consume()"]
  Meas --> Stat["ns/op con margen de error"]
```

1. **Consumir siempre el retorno:** En JMH devuelves el valor calculado desde el método `@Benchmark` o lo pasas a `Blackhole.consume(res)` para que el JIT no lo elimine.
2. **Separar warmup de medición:** `@Warmup(iterations = 3)` deja al JIT estabilizarse antes de `@Measurement(iterations = 5)`.
3. **Evitar constantes fijas:** Guarda las entradas en un `@State(Scope.Thread)` para evitar que el JIT precalcule el resultado en compilación (*constant folding*).

#### Conceptos clave
- **JMH (Java Microbenchmark Harness):** Herramienta oficial de OpenJDK para construir y ejecutar microbenchmarks fiables en la JVM.
- **Dead-code elimination (DCE):** Optimización del JIT que elimina cálculos cuyo resultado nunca se observa, invalidando benchmarks ingenuos.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y Crea `BenchmarkGuiaJmh.java` demostrando la diferencia medible entre ejecución en frío (intérprete) y tras warmup JIT (paso conceptual previo a usar JMH en Gradle):

```java
public class BenchmarkGuiaJmh {
    static long sumarBucle(int n) {
        long s = 0;
        for (int i = 1; i <= n; i++) s += i;
        return s;
    }

    public static void main(String[] args) {
        long tFrio0 = System.nanoTime();
        long r1 = sumarBucle(1_000_000);
        long frioUs = (System.nanoTime() - tFrio0) / 1_000;

        // Calentamiento simple para que JIT compile el método
        long acum = 0;
        for (int w = 0; w < 500; w++) acum += sumarBucle(10_000);

        long tCaliente0 = System.nanoTime();
        long r2 = sumarBucle(1_000_000);
        long calienteUs = (System.nanoTime() - tCaliente0) / 1_000;

        System.out.println("Checksum=" + (r1 + r2 + (acum & 1)) + " | Frío: " + frioUs + " us | Caliente: " + calienteUs + " us");
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
javac BenchmarkGuiaJmh.java && java BenchmarkGuiaJmh
```

Al imprimir el checksum evitamos que el JIT descarte el cálculo, y verás cómo la ejecución caliente tras warmup corre varias veces más rápido que la fría. Para decisiones reales de ingeniería usa el plugin Gradle de JMH.

**Salida esperada:**
```text
Checksum=... | Frío: ... us | Caliente: ... us (significativamente menor tras JIT)
```

**Trampa común:** Sacar conclusiones de rendimiento midiendo una única corrida fría sin warmup ni `Blackhole`.

**Si algo falla:**
- **Resultados muy variables entre corridas:** Cierra aplicaciones pesadas, usa `JMH` con `@Fork(2)` y mide varias iteraciones.

#### Ejercicio verificable 3
¿Qué optimización del compilador JIT puede borrar un cálculo entero en un microbenchmark si el resultado nunca se devuelve ni se consume?

**Respuesta esperada:** Eliminación de código muerto (Dead-Code Elimination)

</details>

#### Detecta el error
Mientras recorres una `List<Pedido>` con `for (Pedido p : pedidos)` llamas `pedidos.remove(p)` y salta `ConcurrentModificationException`. ¿Cómo eliminas de forma segura?

### Tema 5: Crear runtimes mínimos con jdeps y jlink para contenedores ligeros · Avanzado · 50 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- descubrir qué módulos del JDK usa realmente tu JAR mediante `jdeps`
- ensamblar un runtime a medida con `jlink` reduciendo de ~300 MB a ~45 MB
- integrar `jlink` en una etapa multi-stage de Docker

**Problema real:** Tu imagen Docker de Java pesa 480 MB porque copia todo el JDK entero, ralentizando despliegues y ampliando la superficie de vulnerabilidades CVE.

**Modelo mental:** `jdeps` lee la lista exacta de ingredientes que tu app necesita del JDK (`java.base`, `java.sql`, `java.net.http`) y `jlink` fabrica una caja con únicamente esos módulos.

#### Cómo funciona

```mermaid
flowchart LR
  Jar["aurora-app.jar"] -->|"jdeps --print-module-deps"| Mods["java.base,java.logging,java.sql"]
  Mods -->|"jlink --add-modules ..."| Jre["Runtime mínimo (~45 MB)"]
```

1. **Analizar módulos requeridos:** `jdeps --print-module-deps app.jar` lista exactamente los módulos del JDK usados.
2. **Construir el runtime con `jlink`:** `jlink --add-modules java.base --strip-debug --no-man-pages --no-header-files --output runtime-min`
3. **Ejecutar con tu runtime propio:** `./runtime-min/bin/java -version` corre completamente independiente del JDK instalado.

#### Conceptos clave
- **`jlink`:** Herramienta del JDK que ensambla un runtime Java personalizado conteniendo solo los módulos necesarios.
- **`jdeps`:** Analizador estático de dependencias de clases y módulos sobre archivos `.class` y `.jar`.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y En `~/labs/java/tienda-aurora`, genera un runtime mínimo funcional solo con `java.base` usando `jlink` y mide su tamaño:

```bash
rm -rf runtime-min
jlink --add-modules java.base --strip-debug --no-man-pages --no-header-files --output runtime-min
./runtime-min/bin/java -version
du -sh runtime-min
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
rm -rf runtime-min && jlink --add-modules java.base --strip-debug --no-man-pages --no-header-files --output runtime-min && ./runtime-min/bin/java -version && du -sh runtime-min
```

`--strip-debug --no-man-pages --no-header-files` elimina documentación y símbolos de depuración, dejando un runtime completo y portable de unas pocas decenas de megabytes.

**Salida esperada:**
```text
openjdk version "21..." / "25..."
~45M    runtime-min
```

> **Trampa común:** Olvidar incluir `jdk.crypto.ec` cuando tu app hace llamadas HTTPS/TLS con `HttpClient`: las conexiones TLS fallan por falta de algoritmos elípticos.

**Si algo falla:**
- **`Error: directory already exists: runtime-min`:** Borra la carpeta destino (`rm -rf runtime-min`) antes de volver a correr `jlink`.

#### Ejercicio verificable 1
¿Qué herramienta del JDK analiza un JAR para indicarte exactamente qué módulos pasar a `jlink`?

**Respuesta esperada:** jdeps

</details>

### Tema 6: Acelerar el arranque con AppCDS (Class Data Sharing) · Avanzado · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- entender por qué el arranque de Java dedica tiempo a cargar y verificar miles de clases
- generar un archivo compartido `.jsa` con `-XX:ArchiveClassesAtExit`
- arrancar más rápido y compartir memoria entre réplicas con `-XX:SharedArchiveFile`

**Problema real:** Un microservicio autoescalado en Kubernetes tarda 6 segundos en levantar nuevas réplicas bajo un pico de tráfico.

**Modelo mental:** Arrancar sin CDS es desempacar todas las cajas de una mudanza cada mañana; con **AppCDS** dejas los muebles ya armados en una foto de memoria lista para mapear al instante.

#### Cómo funciona

```mermaid
flowchart LR
  Train["1. Corrida entrenamiento (-XX:ArchiveClassesAtExit=app.jsa)"] --> Jsa["app.jsa (clases preprocesadas)"]
  Jsa -->|"2. Arranque producción (-XX:SharedArchiveFile=app.jsa)"| Fast["Arranque 20–40 % más rápido"]
```

1. **Empaquetar clases en JAR:** AppCDS archiva clases cargadas desde archivos `.jar` (no carpetas sueltas `.class`).
2. **Generar el archivo `.jsa` en el build:** Corres un entrenamiento rápido con `-XX:ArchiveClassesAtExit=aurora.jsa`.
3. **Activar en producción:** Arrancas con `java -XX:SharedArchiveFile=aurora.jsa -jar aurora.jar` usando el mismo JDK exacto.

#### Conceptos clave
- **AppCDS (Application Class-Data Sharing):** Tecnología del JDK que preprocesa metadatos de clases en un archivo `.jsa` para reducir tiempo de arranque y consumo de RAM.
- **AOT Cache (Project Leyden / JDK 24+):** Evolución moderna de CDS que además pre-cachea perfiles y enlaces para arranques aún más veloces.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y Crea `DemoCds.java`, empaquétalo en `demo-cds.jar` y genera su archivo AppCDS `demo.jsa`:

```java
public class DemoCds {
    public static void main(String[] args) {
        System.out.println("Aurora arrancado con AppCDS listo.");
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
javac DemoCds.java && jar cfe demo-cds.jar DemoCds DemoCds.class && java -XX:ArchiveClassesAtExit=demo.jsa -jar demo-cds.jar && java -XX:SharedArchiveFile=demo.jsa -jar demo-cds.jar
```

La primera ejecución genera `demo.jsa` al salir; la segunda lo carga directamente desde disco mapeado en memoria sin volver a parsear las clases archivadas.

**Salida esperada:**
```text
Aurora arrancado con AppCDS listo.
Aurora arrancado con AppCDS listo.
```

> **Trampa común:** Generar el `.jsa` con un JDK (ej. macOS arm64) e intentar cargarlo dentro de un contenedor Linux x86_64: el archivo `.jsa` debe crearse dentro del mismo `Dockerfile` y con el mismo JDK exacto del runtime.

**Si algo falla:**
- **`Unable to use shared archive`:** Confirma que tanto el entrenamiento como la ejecución usan exactamente la misma versión de Java y el mismo `-cp`/`-jar`.

#### Ejercicio verificable 2
¿Por qué el archivo `.jsa` de AppCDS debe generarse en la misma imagen/arquitectura donde correrá producción?

**Respuesta esperada:** Porque el archivo CDS depende de la versión exacta de la JVM, arquitectura y classpath

</details>

### Tema 7: Diagnóstico clínico en vivo: jcmd, thread dumps y apagado limpio SIGTERM · Avanzado · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- capturar un *thread dump* en vivo para localizar deadlocks o hilos bloqueados en E/S
- registrar un `ShutdownHook` para cerrar recursos ordenadamente ante `SIGTERM`
- aplicar un checklist sistemático ante CPU al 100 % o latencia degradada

**Problema real:** Kubernetes reinicia un pod enviando `SIGTERM`; la app muere en seco a mitad de un pago porque no registró cierre ordenado.

**Modelo mental:** Un `ShutdownHook` es la señal de «último pedido, cerramos en 5 minutos»: detiene entradas nuevas, deja terminar los pedidos en curso y cierra conexiones limpiamente antes de apagar las luces.

#### Cómo funciona

```mermaid
flowchart LR
  Sig["SIGTERM (Ctrl+C / K8s)"] --> Hook["Runtime.addShutdownHook(...)"]
  Hook --> Drain["Cerrar pool y volcar pendientes"]
  Drain --> Exit["Salida limpia código 0"]
```

1. **Registrar `ShutdownHook` breve:** No hagas trabajos eternos dentro del hook; Kubernetes envía `SIGKILL` tras `terminationGracePeriodSeconds` (por defecto 30 s).
2. **Inspeccionar hilos vivos con `jcmd`:** `jcmd <pid> Thread.print` muestra el estado (`RUNNABLE`, `BLOCKED`, `WAITING`) y stack trace de cada hilo.
3. **Correlacionar CPU con hilos:** Identifica el hilo en `RUNNABLE` consumiendo CPU o el candado que mantiene a otros en `BLOCKED`.

#### Conceptos clave
- **Thread dump:** Fotografía instantánea del estado y pila de llamadas de todos los hilos vivos dentro de la JVM.
- **Shutdown Hook:** Hilo registrado con `Runtime.getRuntime().addShutdownHook` que la JVM ejecuta al recibir una señal de apagado limpio (`SIGTERM`).

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y Crea `ApagadoOrdenado.java` demostrando cómo capturar un cierre limpio con `ShutdownHook`:

```java
public class ApagadoOrdenado {
    public static void main(String[] args) {
        Runtime.getRuntime().addShutdownHook(new Thread(() ->
            System.out.println("[SHUTDOWN] Cerrando pools y guardando estado pendiente...")
        ));
        System.out.println("Servicio Aurora operativo (finalizando demo limpiamente).");
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
javac ApagadoOrdenado.java && java ApagadoOrdenado
```

Al terminar `main` (o al recibir `SIGTERM` / `Ctrl+C`), la JVM dispara automáticamente el `ShutdownHook` antes de salir.

**Salida esperada:**
```text
Servicio Aurora operativo (finalizando demo limpiamente).
[SHUTDOWN] Cerrando pools y guardando estado pendiente...
```

**Trampa común:** Llamar a `Runtime.getRuntime().halt(1)` o enviar `kill -9` (`SIGKILL`): salta todos los shutdown hooks dejando recursos y archivos a medias.

**Si algo falla:**
- **El hook no se ejecuta en `kill -9`:** Es el comportamiento del sistema operativo (`SIGKILL` no se puede interceptar); usa siempre `kill -15` (`SIGTERM`).

#### Ejercicio verificable 3
¿Qué comando del JDK imprime la pila de llamadas de todos los hilos de un proceso Java activo dado su PID?

**Respuesta esperada:** jcmd <pid> Thread.print (o jstack <pid>)

</details>

#### Detecta el error
Un endpoint compara tokens con `if (token == "secreto")` y devuelve `false` aunque el texto sea idéntico. ¿Qué compara `==` en objetos Java frente a `.equals()`?

## Taller 9: Diagnosticar una aplicación en vivo y empaquetarla con jlink

> **Qué vas a construir:** un servidor con dos defectos escondidos (una caché que crece sin límite y un hilo bloqueado). Los encontrarás **sin tocar el código**, con las herramientas del JDK sobre el proceso en ejecución: `jcmd`, Java Flight Recorder y un volcado de memoria. Después lo apagarás limpiamente con SIGTERM y lo empaquetarás en un runtime de 55 MB con `jlink`.
> **Tiempo:** 75 min · **Probado con:** JDK 25 en Linux (los comandos son iguales en macOS; en Windows, mira las notas). Las salidas de este taller son reales; tus números de memoria y PID serán otros.

```mermaid
flowchart LR
  A["Servidor en ejecución"] --> B["jcmd: heap, histograma, hilos"]
  A --> C["JFR: grabación de GC"]
  A --> D["OOM → volcado .hprof"]
  A --> E["SIGTERM → shutdown hook"]
  F["jdeps + jlink"] --> G["runtime mínimo 55 MB"]
```

### Paso 0. El servidor con defectos

En `~/labs/java/tienda-aurora/taller-jvm/src`, crea:

**Archivo:** `src/ServidorPrecios.java`

```java
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Executors;

public class ServidorPrecios {

    static final List<byte[]> CACHE_SIN_LIMITE = new ArrayList<>();

    public static void main(String[] args) throws IOException {
        HttpServer servidor = HttpServer.create(new InetSocketAddress("127.0.0.1", 8090), 0);
        servidor.setExecutor(Executors.newFixedThreadPool(4));

        servidor.createContext("/precio", intercambio -> {
            CACHE_SIN_LIMITE.add(new byte[512 * 1024]);
            byte[] cuerpo = ("{\"precio\":4500,\"cache\":" + CACHE_SIN_LIMITE.size() + "}")
                    .getBytes(StandardCharsets.UTF_8);
            intercambio.sendResponseHeaders(200, cuerpo.length);
            try (OutputStream salida = intercambio.getResponseBody()) {
                salida.write(cuerpo);
            }
        });

        Thread trabajoBloqueado = new Thread(() -> {
            synchronized (ServidorPrecios.class) {
                try {
                    Thread.sleep(Long.MAX_VALUE);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                }
            }
        }, "sincronizador-inventario");
        trabajoBloqueado.setDaemon(true);
        trabajoBloqueado.start();

        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            System.out.println("SIGTERM recibido: cerrando conexiones...");
            servidor.stop(1);
            System.out.println("Servidor detenido limpiamente. Entradas en caché: " + CACHE_SIN_LIMITE.size());
        }, "apagado-limpio"));

        servidor.start();
        System.out.println("Escuchando en http://127.0.0.1:8090/precio (PID " + ProcessHandle.current().pid() + ")");
    }
}
```

Los dos defectos están a propósito: cada petición agrega 512 KB a `CACHE_SIN_LIMITE` y nunca se borra, y `sincronizador-inventario` toma un candado y se duerme para siempre. El **shutdown hook** es correcto: es la forma estándar de cerrar recursos cuando el sistema operativo pide terminar.

```bash
cd ~/labs/java/tienda-aurora/taller-jvm
javac -d out src/ServidorPrecios.java
```

### Paso 1. Arranca con memoria limitada y grabación activa

Abre **dos terminales** en la misma carpeta. En la primera:

```bash
java -Xmx64m -XX:StartFlightRecording=filename=aurora.jfr,dumponexit=true -cp out ServidorPrecios
```

| Opción | Para qué |
|---|---|
| `-Xmx64m` | Limita el heap a 64 MB para que el problema aparezca rápido. |
| `-XX:StartFlightRecording=...` | Activa Java Flight Recorder desde el arranque (consume ~1 % de CPU) y guarda la grabación al salir. |

En la segunda terminal, envía 40 peticiones:

```bash
for i in $(seq 1 40); do curl -s -o /dev/null http://127.0.0.1:8090/precio; done
```

En Windows (PowerShell): `1..40 | % { curl.exe -s -o NUL http://127.0.0.1:8090/precio }`.

### Paso 2. Encuentra el proceso e inspecciona la memoria

```bash
jcmd
jcmd <PID> GC.heap_info
```

`jcmd` sin argumentos lista los procesos Java; usa el número de `ServidorPrecios` como `<PID>`.

**Salida real (resumida):**
```text
2652 ServidorPrecios
garbage-first heap   total reserved 65536K, committed 65536K, used 47869K
 region size 1024K, 7 young (7168K), 4 survivors (4096K)
```

Casi 47 MB usados de 64 tras solo 40 peticiones. ¿Qué los ocupa?

```bash
jcmd <PID> GC.class_histogram | head -6
```

**Salida real:**
```text
 num     #instances         #bytes  class name (module)
-------------------------------------------------------
   1:         21681       22200072  [B (java.base@25.0.5.1)
   2:           117       21007872  [Ljdk.internal.vm.FillerElement; (java.base@25.0.5.1)
   3:         20643         495432  java.lang.String (java.base@25.0.5.1)
```

`[B` significa `byte[]`: 22 MB en arreglos de bytes. En una aplicación real buscarías en el código quién crea `byte[]` grandes y los guarda. Aquí es `CACHE_SIN_LIMITE`.

### Paso 3. Encuentra el hilo bloqueado

```bash
jcmd <PID> Thread.print
```

Busca en la salida el hilo con el nombre que le diste:

**Salida real (fragmento):**
```text
"sincronizador-inventario" #22 daemon prio=5 os_prio=0 cpu=0.25ms elapsed=2.88s
   java.lang.Thread.State: TIMED_WAITING (sleeping)
	at java.lang.Thread.sleep(java.base@25.0.5.1/Thread.java:540)
```

Por eso es tan importante **nombrar** los hilos: en un volcado con 200 hilos, `Thread-17` no dice nada; `sincronizador-inventario` te lleva directo al código.

### Paso 4. Apágalo limpiamente y lee la grabación

```bash
kill -TERM <PID>
```

En Windows no existe `kill -TERM`: pulsa `Ctrl+C` en la primera terminal, que también ejecuta el shutdown hook.

**Salida real en la primera terminal:**
```text
SIGTERM recibido: cerrando conexiones...
Servidor detenido limpiamente. Entradas en caché: 40
```

Docker y Kubernetes envían exactamente esta señal antes de detener un contenedor. Al salir, la JVM escribió `aurora.jfr`. Léelo:

```bash
jfr view gc aurora.jfr
```

**Salida real:**
```text
                                Garbage Collections

Start    GC ID Type                     Heap Before GC Heap After GC Longest Pause
-------- ----- ------------------------ -------------- ------------- -------------
13:15:10     1 Young Garbage Collection        36.3 MB       30.5 MB       4.19 ms
13:15:10     2 Old Garbage Collection          30.5 MB       32.5 MB       2.16 ms
```

Esta es la firma de una fuga de memoria: después de una recolección **completa** (Old) el heap no baja, sube. El recolector no puede liberar lo que tu código sigue referenciando.

### Paso 5. Déjalo caer y captura la evidencia

Arranca de nuevo, ahora con las opciones que **todo servicio en producción** debería llevar:

```bash
java -Xmx64m -XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=volcado.hprof -XX:+ExitOnOutOfMemoryError -cp out ServidorPrecios
```

Envía 120 peticiones desde la segunda terminal (el mismo bucle del Paso 1 con `120`).

**Salida real en la primera terminal:**
```text
java.lang.OutOfMemoryError: Java heap space
Dumping heap to volcado.hprof ...
Heap dump file created [71743257 bytes in 0.084 secs]
Terminating due to java.lang.OutOfMemoryError: Java heap space
```

| Opción | Por qué en producción |
|---|---|
| `HeapDumpOnOutOfMemoryError` | Guarda una foto de la memoria en el momento del fallo. Ábrela con Eclipse MAT o VisualVM para ver quién retiene los objetos. |
| `ExitOnOutOfMemoryError` | Tras un OOM la JVM queda en estado impredecible. Es mejor morir y que Docker o Kubernetes reinicien el contenedor. |

### Paso 6. Un runtime mínimo con jlink

Empaqueta el servidor y pregunta qué módulos del JDK usa de verdad:

```bash
jar --create --file servidor.jar --main-class ServidorPrecios -C out .
jdeps --print-module-deps servidor.jar
```

**Salida real:**
```text
java.base,jdk.httpserver
```

Construye un Java que solo tenga esos dos módulos:

```bash
jlink --add-modules java.base,jdk.httpserver --strip-debug --no-header-files --no-man-pages --output runtime-aurora
du -sh runtime-aurora
runtime-aurora/bin/java -jar servidor.jar
```

**Salida real:**
```text
55M	runtime-aurora
Escuchando en http://127.0.0.1:8090/precio (PID 3143)
```

En el mismo equipo, el JDK completo ocupaba 330 MB. `runtime-aurora` es lo que copiarías en una imagen de contenedor: menos tamaño, arranque más rápido y menos código expuesto a vulnerabilidades.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| `jcmd` no lista el proceso | Lo ejecutas con otro usuario, o desde un JRE sin herramientas | Usa el mismo usuario y el `jcmd` del mismo JDK que ejecuta la app. |
| `AttachNotSupportedException` | En contenedores o con `/tmp` montado distinto | Ejecuta `jcmd` dentro del mismo contenedor que la JVM. |
| `aurora.jfr` vacío | El proceso murió con `kill -9` o por `ExitOnOutOfMemoryError` | `dumponexit` solo funciona en apagados normales; para fallos, usa `jcmd <PID> JFR.dump` mientras vive. |
| `jlink: ... module not found: jdk.httpserver` | Usas un JRE, no un JDK | `jlink` requiere un JDK completo. |
| `Error: Unable to access jarfile` | Ejecutas el runtime desde otra carpeta | Usa rutas relativas a donde está `servidor.jar`. |

### Retos para afianzar

1. Corrige la fuga limitando la caché a 20 entradas (borra la más vieja). Repite los Pasos 1–4 y comprueba que el heap baja tras el GC.
2. Ejecuta `jcmd <PID> VM.flags` y localiza el recolector y el tamaño máximo de heap que usó la JVM.
3. Añade `-XX:+UseZGC` al arranque, repite el Paso 4 y compara las pausas de GC.
