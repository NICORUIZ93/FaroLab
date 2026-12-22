# Módulo 14: La JVM en producción: memoria, GC, diagnóstico y empaquetado

**Objetivo:** operar aplicaciones **Java 25** con criterio clínico en producción: controlar memoria (`Stack`, `Heap`, `Metaspace`, `-Xmx`, `-XX:+HeapDumpOnOutOfMemoryError`), distinguir recolectores (`G1GC` vs `ZGC`), diagnosticar procesos vivos con **`jcmd`** y **`jfr`**, manejar apagado limpio **`SIGTERM`**, entender por qué medir con **JMH** y empaquetar runtimes mínimos de **42 MB** con **`jdeps` y `jlink`**.

**Vienes de:** [Módulo 13: Sistema de módulos (JPMS) y extensibilidad con ServiceLoader](/curso/java/13).

**Sigues con:** [Módulo 15: Proyecto final integrador: Tienda Aurora de cero a producción](/curso/java/15).

## Aprende construyendo

### Tema 1: Anatomía de memoria JVM: Stack, Heap generacional y Metaspace (-Xmx y HeapDump) · Experto · 65 min

#### Explicación

La JVM divide la memoria en tres regiones principales que conviene distinguir ante cualquier incidente:
1. **Stack (por hilo):** guarda variables locales primitivas, parámetros y marcos de llamadas. Un ciclo recursivo infinito desborda esta zona con `StackOverflowError`.
2. **Heap generacional (compartido):** aquí viven todos los objetos y `record` creados con `new`. El techo máximo se fija con **`-Xmx`**, y el inicial con **`-Xms`**.
3. **Metaspace (nativo):** almacena metadatos de clases compiladas, lambdas e información de módulos cargados.

En producción nunca arranques una JVM a ciegas: fija siempre `-Xms`/`-Xmx` explícitos según tu contenedor y añade **`-XX:+HeapDumpOnOutOfMemoryError`** para conservar la foto exacta `.hprof` del Heap si algún día se agota la memoria.

#### Ejemplos

```animacion
j14-jvm-memoria
```

[Laboratorio visual interactivo: Stack, Heap generacional, GC y Metaspace](/visuals/temas/java/modulo-11-jvm.html)

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  JVM["JVM 25 (-Xms64m -Xmx128m)"] --> Stack["Stack por hilo (marcos y locales)"]
  JVM --> Heap["Heap (-Xmx128m: objetos y arrays)"]
  JVM --> Meta["Metaspace (clases cargadas y JIT)"]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `-Xms64m -Xmx128m` | Preasigna mínimo y fija el límite estricto de Heap en RAM | En contenedores ajustados el proceso puede crecer hasta recibir `OOMKill` del kernel |
| `-XX:+HeapDumpOnOutOfMemoryError` | Escribe un archivo `.hprof` al ocurrir `OutOfMemoryError` | Pierdes la evidencia para descubrir qué colección retuvo memoria |
| `Runtime.getRuntime().maxMemory()` | Permite observar el presupuesto efectivo configurado por la JVM | No verificas si el contenedor respetó tus límites |

**Arranque con límites reales de `ServidorDiagnostico.java`:**

```bash
javac ServidorDiagnostico.java
java -Xms64m -Xmx128m -XX:+UseG1GC -XX:+HeapDumpOnOutOfMemoryError ServidorDiagnostico
```

```salida
ServidorDiagnostico activo PID=81807, maxHeapMB=128
Apagado limpio SIGTERM ejecutado (recursos liberados)
```

#### Comprueba que funciona

1. Compila y ejecuta `ServidorDiagnostico` pasando `-Xms64m -Xmx128m` y verifica `maxHeapMB=128`.
2. Cambia temporalmente `-Xmx128m` por `-Xmx256m` y confirma que `maxHeapMB` sube a `256`.
3. **Rompe y comprueba · 2 min:** pasa `-Xmx16m` e intenta asignar en bucle `bloques.add(new byte[4 * 1024 * 1024])` sin liberar; observa el `OutOfMemoryError` y el archivo `.hprof` generado por `-XX:+HeapDumpOnOutOfMemoryError` antes de borrar el volcado y restaurar el código.

---

### Tema 2: Garbage Collectors modernos (G1 vs ZGC) y compilación JIT · Experto · 65 min

#### Explicación

En **Java 25**, el código recién cargado arranca siendo interpretado mientras el compilador **JIT (Just-In-Time)** perfila qué métodos son *calientes* (*hot spots*) para compilarlos a instrucciones nativas optimizadas del procesador. Al mismo tiempo, un **Garbage Collector (GC)** libera los objetos inalcanzables del Heap.

Java 25 trae por defecto **G1GC**, que divide el Heap en regiones (en nuestro caso de `1024K`) equilibrando rendimiento total y pausas cortas. Para servicios sensibles a latencia o Heaps muy grandes donde hasta 10 ms de pausa importan, **ZGC generacional (`-XX:+UseZGC`)** ejecuta casi toda la recolección concurrentemente logrando pausas por debajo de 1 milisegundo.

#### Ejemplos

```animacion
j14-gc-jit
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `-XX:+UseG1GC` (defecto en JDK 25) | Recolector balanceado basado en regiones generacionales | Banderas viejas como `-XX:+UseConcMarkSweepGC` fallan al arrancar Java 25 |
| `-XX:+UseZGC` (ZGC generacional) | Minimiza pausas *Stop-The-World* a sub-milisegundo | Servicios críticos con Heaps grandes sufrirían picos de latencia GC |
| JIT *HotSpot* | Optimiza bucles ejecutados miles de veces tras el calentamiento | Las primeras mil iteraciones siempre son más lentas que el estado estacionario |

```bash
# Inspección de regiones G1 en el servidor activo:
jcmd $PID GC.heap_info
```

```salida
81840:
garbage-first heap   total reserved 131072K, committed 67584K, used 7806K [0x0000000120000000, 0x0000000128000000)
 region size 1024K, 7 young (7168K), 0 survivors (0K)
```

#### Comprueba que funciona

1. Observa en la salida de `GC.heap_info` el colector `garbage-first heap`, el límite reservado (`131072K = 128 MB`) y las regiones de `1024K`.
2. Arranca un momento con `-XX:+UseZGC` y ejecuta `jcmd $PID GC.heap_info` para comparar cómo reporta `ZHeap` en lugar de G1.
3. **Rompe y comprueba · 2 min:** intenta arrancar Java 25 con `-XX:+UseConcMarkSweepGC` y confirma el rechazo inmediato `Unrecognized VM option 'UseConcMarkSweepGC'`.

---

### Tema 3: Diagnóstico clínico en vivo sin reiniciar: jcmd, thread dumps y apagado limpio SIGTERM · Experto · 70 min

#### Explicación

Cuando una aplicación Java en producción se congela o consume demasiada memoria, **no la reinicies a ciegas**: reiniciar destruye las pruebas del problema. Sin instalar nada extra, el JDK incluye **`jcmd`**, la navaja suiza oficial que se conecta al PID en vivo para consultar memoria (`GC.heap_info`) y obtener una fotografía exacta de todos los hilos y locks (`Thread.print`).

Igualmente crítico al desplegar actualizaciones es cerrar ordenadamente: al enviar **`kill -TERM $PID`** (la señal estándar que envían Docker y Kubernetes al parar un contenedor), la JVM dispara los ganchos registrados en **`Runtime.getRuntime().addShutdownHook(...)`** antes de morir. En cambio, `kill -9` (`SIGKILL`) mata al instante sin ejecutar ningún hook.

#### Ejemplos

```animacion
j14-jcmd-sigterm
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `jcmd <pid> GC.heap_info` | Muestra ocupación real del Heap y regiones sin parar el proceso | Operas a ciegas ante fugas lentas de memoria |
| `jcmd <pid> Thread.print` | Imprime la pila exacta de cada hilo (`WAITING`, `BLOCKED`, `RUNNABLE`) | Imposible detectar *deadlocks* o hilos atascados en espera |
| `addShutdownHook(...)` + `SIGTERM` | Libera sockets, pools y bases al apagar ordenadamente | Peticiones en vuelo se cortan a la mitad con `kill -9` |

**Archivo completo — `ServidorDiagnostico.java`:**

```java
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;

public class ServidorDiagnostico {
    public static void main(String[] args) throws InterruptedException {
        boolean modoEspera = args.length > 0 && "--esperar".equals(args[0]);
        CountDownLatch apagado = new CountDownLatch(1);

        // Registra apagado ordenado para drenar recursos antes de recibir SIGTERM
        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            System.out.println("Apagado limpio SIGTERM ejecutado (recursos liberados)");
            apagado.countDown();
        }, "aurora-shutdown-hook"));

        // Mantiene ventana acotada de 8 bloques para evitar fuga artificial de heap
        List<byte[]> bloques = new ArrayList<>();
        for (int i = 0; i < 64; i++) {
            bloques.add(new byte[64 * 1024]);
            if (bloques.size() > 8) {
                bloques.removeFirst();
            }
        }
        System.out.println("ServidorDiagnostico activo PID=" + ProcessHandle.current().pid()
                + ", maxHeapMB=" + (Runtime.getRuntime().maxMemory() / (1024 * 1024)));

        // Bloquea indefinidamente en modo inspección para perfilar con jcmd/jstat
        if (modoEspera) {
            apagado.await();
        } else {
            Thread.sleep(2200);
        }
    }
}
```

```bash
java -Xms64m -Xmx128m -XX:+UseG1GC ServidorDiagnostico --esperar > /tmp/srv_diag.log 2>&1 &
PID=$!
jcmd $PID GC.heap_info
jcmd $PID Thread.print | head -n 20
kill -TERM $PID
```

```salida
81840:
garbage-first heap   total reserved 131072K, committed 67584K, used 7806K [0x0000000120000000, 0x0000000128000000)
 region size 1024K, 7 young (7168K), 0 survivors (0K)

"main" #3 [4611] prio=5 os_prio=31 cpu=19.82ms elapsed=0.81s tid=0x000000010158adc0 nid=4611 waiting on condition
   java.lang.Thread.State: WAITING (parking)
	- parking to wait for  <0x0000000123f181f8> (a java.util.concurrent.CountDownLatch$Sync)

Apagado limpio SIGTERM ejecutado (recursos liberados)
```

#### Comprueba que funciona

1. Arranca `ServidorDiagnostico --esperar` en segundo plano y captura su `$PID`.
2. Ejecuta `jcmd $PID GC.heap_info` y `jcmd $PID Thread.print`, comprobando el estado `WAITING (parking)` en `CountDownLatch.await`.
3. Envía `kill -TERM $PID` y verifica en `/tmp/srv_diag.log` la impresión `Apagado limpio SIGTERM ejecutado (recursos liberados)`. **Rompe y comprueba · 2 min:** repite lanzando y usando `kill -9 $PID` y confirma que el `ShutdownHook` nunca alcanza a imprimirse.

---

### Tema 4: Profiling de bajo impacto en producción con Java Flight Recorder (jfr) · Experto · 65 min

#### Explicación

Cuando necesitas saber qué métodos asignan más objetos o qué eventos del sistema están ocurriendo en producción sin frenar a tus usuarios, **Java Flight Recorder (`jfr`)** viene integrado en la propia JVM con un sobrecosto típico inferior al **1 %**.

Puedes activarlo al arranque con `-XX:StartFlightRecording=filename=aurora.jfr,duration=2s` o dispararlo dinámicamente sobre un PID vivo con `jcmd $PID JFR.start`, y después analizar el archivo binario resultante con la herramienta **`jfr summary`** o **JDK Mission Control**.

#### Ejemplos

```animacion
j14-jfr-profiling
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `-XX:StartFlightRecording=filename=...,duration=2s` | Graba eventos nativos de hilos, asignaciones, flags y GC en disco | Quedas sin trazabilidad temporal de latencias o picos |
| `jfr summary aurora.jfr` | Resume tipos de eventos grabados directamente en terminal | Tendrías que abrir herramientas gráficas para una primera inspección |
| Sobrecosto < 1 % integrado en HotSpot | Permite grabar directamente en tráfico real sin falsear tiempos | Profilers externos intrusivos multiplican tiempos reales |

```bash
java -Xms64m -Xmx128m -XX:+UseG1GC -XX:+HeapDumpOnOutOfMemoryError \
  -XX:StartFlightRecording=filename=aurora.jfr,duration=2s ServidorDiagnostico
jfr summary aurora.jfr | head -n 22
```

```salida
 Version: 2.1
 Chunks: 1
 Start: 2026-12-14 13:41:33 (UTC)
 Duration: 2 s

 Event Type                              Count  Size (bytes) 
=============================================================
 jdk.NativeLibrary                         956         80818
 jdk.SystemProcess                         827         87959
 jdk.BooleanFlag                           485         14402
 jdk.ActiveSetting                         376          9345
 jdk.ModuleRequire                         156          1560
 jdk.LongFlag                              138          4295
 ...
 jdk.ThreadAllocationStatistics             28           252
```

#### Comprueba que funciona

1. Ejecuta `ServidorDiagnostico` con `-XX:StartFlightRecording=filename=aurora.jfr,duration=2s` y confirma que crea `aurora.jfr`.
2. Ejecuta `jfr summary aurora.jfr` y revisa las columnas `Count` y `Size (bytes)`.
3. **Rompe y comprueba · 2 min:** pasa una ruta en un directorio inexistente (`/no-existe/aurora.jfr`) y observa el aviso inmediato de JFR al fallar al escribir la grabación.

---

### Tema 5: Medición honesta de rendimiento: por qué System.nanoTime() engaña y el rol de JMH · Experto · 60 min

#### Explicación

Medir cuánto tarda un método en Java escribiendo `long t0 = System.nanoTime(); ...` dentro de `main()` casi siempre produce conclusiones falsas. Hay tres razones técnicas: primero, las iteraciones iniciales miden código aún **interpretado** (sin compilar por JIT); segundo, si no consumes el valor devuelto, el compilador JIT puede eliminar la llamada entera (*Dead-Code Elimination*) dando `0 ns`; y tercero, mezclas el costo del método con pausas esporádicas de GC.

Por eso en Java profesional las micro-mediciones se hacen con **JMH** (*Java Microbenchmark Harness*): ejecuta rondas automáticas de calentamiento (`@Warmup`) hasta estabilizar el JIT, mide en iteraciones separadas (`@Measurement`) y consume resultados vía `Blackhole` para impedir optimizaciones artificiales.

#### Ejemplos

```animacion
j14-jmh-benchmark
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `@Warmup` en JMH | Permite que HotSpot compile a nativo los métodos calientes antes de medir | Mides el arranque lento del intérprete en lugar del código optimizado |
| `Blackhole` / retorno explícito | Consume el cálculo evitando que el JIT elimine código muerto | Un bucle cuyo retorno se ignora puede reducirse a `0 ns` irreales |
| Comparar contra métricas reales de negocio | Evita micro-optimizar código irrelevante | Optimizas nanosegundos en RAM cuando el cuello real está en una query N+1 SQL |

```java
// Esquema estándar de benchmark con JMH (dependencia org.openjdk.jmh:jmh-core)
@Warmup(iterations = 3)
@Measurement(iterations = 5)
public long medirCalculoTotal(org.openjdk.jmh.infra.Blackhole bh) {
    return 1490L * 119L / 100L;
}
```

```bash
# Flujo real: diagnosticar primero E/S y GC con jcmd/JFR antes de micro-optimizar con JMH
jfr summary aurora.jfr | grep -E "Allocation|Duration"
```

```salida
 Duration: 2 s
 jdk.ThreadAllocationStatistics             28           252
```

#### Comprueba que funciona

1. Explica con tus palabras por qué un bucle de prueba en `main()` sin consumir el resultado engaña al medir con `System.nanoTime()`.
2. Verifica con JFR (`jdk.ThreadAllocationStatistics`) dónde está realmente la presión de memoria antes de tocar código.
3. **Rompe y comprueba · 2 min:** escribe una prueba rápida cronometrando la primera llamada vs la llamada número `50_000` de un método matemático y observa la enorme diferencia antes y después del calentamiento JIT.

---

### Tema 6: Empaquetado ligero para contenedores: jdeps, runtime mínimo con jlink y AppCDS · Experto · 65 min

#### Explicación

Al llevar Java a contenedores Docker o servidores ARM ligeros, copiar un JDK completo (con compilador, herramientas de escritorio y librerías que no usas) desperdicia más de 250 MB de disco y aumenta tu superficie de seguridad. Gracias al sistema modular JPMS (Módulo 13), **`jdeps --print-module-deps`** analiza tus JARs para listar exactamente qué módulos del JDK necesitas (`java.base`), y **`jlink`** construye un runtime a medida sin páginas man ni símbolos de depuración.

Si además buscas arranques aún más veloces (por ejemplo en funciones *serverless* o escalado rápido), **AppCDS** (*Application Class Data Sharing*, `-XX:ArchiveClassesAtExit` / `-XX:SharedArchiveFile`) guarda pre-enlazadas las clases ya verificadas para reutilizarlas entre arranques.

#### Ejemplos

```animacion
j14-jlink-appcds
```

[Laboratorio visual interactivo: JRE mínimo con jdeps y jlink](/visuals/temas/java/modulo-14-jvm-runtime.html)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `jdeps --print-module-deps` | Descubre la lista exacta de módulos JDK usados por tu JAR | O bien sobran módulos pesados o falta alguno en runtime (`NoClassDefFoundError`) |
| `jlink --add-modules java.base ...` | Empaqueta un mini-runtime autosuficiente de apenas `42 MB` | Despliegas el JDK entero (>300 MB) en cada contenedor |
| `--strip-debug --no-man-pages` | Recorta metadatos de ayuda no usados en producción | La imagen queda innecesariamente más pesada |

**Construcción y ejecución real verificada con módulos de Tienda Aurora:**

```bash
jdeps --print-module-deps ../m13/mods_all/aurora-api.jar
jlink --add-modules java.base --strip-debug --no-man-pages --no-header-files --output runtime-minimo
du -sh runtime-minimo
./runtime-minimo/bin/java --module-path ../m13/mods_all --module aurora.app/com.aurora.app.MotorPreciosApp
```

```salida
java.base
 42M	runtime-minimo
Plugins detectados vía ServiceLoader: 2
 - Aplicada [NAVIDAD-100] -> 1900 centavos
 - Aplicada [VIP-15%] -> 1615 centavos
Precio final Tienda Aurora: 1615 centavos
```

#### Comprueba que funciona

1. Comprueba con `jdeps` que el módulo base requerido es `java.base`.
2. Ejecuta `jlink` y mide el tamaño resultante con `du -sh runtime-minimo` (`42M`).
3. Arranca `MotorPreciosApp` usando `./runtime-minimo/bin/java` y confirma `1615 centavos`. **Rompe y comprueba · 2 min:** si un programa usa `java.net.http.HttpClient` e intentas correrlo en un `runtime-minimo` creado solo con `java.base`, observa el fallo `Module java.net.http not found`; en ese caso `jdeps` te indica incluir `java.base,java.net.http`.

---

## Taller 14: Diagnóstico en vivo con jcmd/JFR y runtime mínimo con jlink

**Objetivo:** ejecutar de principio a fin las herramientas clínicas de producción incluidas en OpenJDK 25 sobre `ServidorDiagnostico` y `MotorPreciosApp`.

1. Graba una traza JFR real de 2 segundos con límites de Heap y resúmela:

```bash
java -Xms64m -Xmx128m -XX:+UseG1GC -XX:+HeapDumpOnOutOfMemoryError \
  -XX:StartFlightRecording=filename=aurora.jfr,duration=2s ServidorDiagnostico
jfr summary aurora.jfr
```

2. Inspecciona el proceso vivo con `jcmd`, prueba `SIGTERM` y construye el runtime mínimo de `42M` con `jlink`:

```bash
jcmd $PID GC.heap_info
jcmd $PID Thread.print
kill -TERM $PID
jlink --add-modules java.base --strip-debug --no-man-pages --no-header-files --output runtime-minimo
./runtime-minimo/bin/java --module-path ../m13/mods_all --module aurora.app/com.aurora.app.MotorPreciosApp
```

```salida
---GC.heap_info---
garbage-first heap   total reserved 131072K, committed 67584K, used 7806K
---LOG SIGTERM---
Apagado limpio SIGTERM ejecutado (recursos liberados)
---JLINK---
 42M	runtime-minimo
Precio final Tienda Aurora: 1615 centavos
```

**Para ir más allá:** consulta la guía oficial de [JDK 25 Troubleshooting Tools (`jcmd`, `jfr`, `jlink`)](https://docs.oracle.com/en/java/javase/25/troubleshoot/diagnostic-tools.html).

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: jv14-heap
pregunta: ¿Qué bandera de la JVM fija el tamaño máximo del heap?
texto: -Xmx
pista: x-max.
paso: El heap es donde viven los objetos.
paso: -Xmx define su tamaño máximo (por ejemplo -Xmx512m).
```

```practica
id: jv14-jmh
pregunta: ¿Por qué no se mide el rendimiento de un método solo con System.nanoTime() en un bucle?
opciones:
- Porque nanoTime no existe
- [x] Porque el JIT y el calentamiento engañan; se usa una herramienta como JMH
- Porque es demasiado preciso
- Porque consume mucha memoria
pista: El JIT optimiza el código tras varias ejecuciones.
paso: Las primeras iteraciones corren sin optimizar (sin calentar el JIT).
paso: JMH calienta y aísla el benchmark para una medición honesta.
```
