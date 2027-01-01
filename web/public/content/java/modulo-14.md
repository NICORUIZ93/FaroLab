# Módulo 14: La JVM en producción: memoria, GC, diagnóstico y empaquetado

**Al terminar podrás** ver cuánta memoria usa un programa Java en marcha, encontrar por qué va mal y empaquetarlo ligero.

**Vienes de:** [Módulo 13: Sistema de módulos (JPMS) y extensibilidad con ServiceLoader](/curso/java/13).

**Sigues con:** [Módulo 15: Logging profesional con SLF4J y Logback](/curso/java/15).

## Aprende construyendo

### Tema 1: La memoria de Java: Stack, Heap y Metaspace (-Xmx y HeapDump) · Experto · 65 min

#### Explicación

La **JVM** es el programa que ejecuta tu código Java. Reparte la memoria en tres zonas:

| Zona | Guarda | Si se llena |
|---|---|---|
| *Stack* (una por hilo) | variables locales y llamadas en curso | `StackOverflowError`, típico de una recursión sin fin |
| *Heap* (compartida) | los objetos creados con `new` | `OutOfMemoryError` |
| *Metaspace* | la información de las clases cargadas | `OutOfMemoryError` |

**`-Xms`** fija el Heap inicial y **`-Xmx`** el máximo. Con **`-XX:+HeapDumpOnOutOfMemoryError`**, si se agota se guarda una copia en un archivo `.hprof` para estudiarla.

#### Ejemplos

```animacion
j14-jvm-memoria
```

[Laboratorio visual interactivo: Stack, Heap generacional, GC y Metaspace](/visuals/temas/java/modulo-11-jvm.html)

Crea una carpeta `m14`, junto a la carpeta `m13`, y guarda en ella este programa. Al arrancar escribe su número de proceso y su memoria máxima, espera unos segundos y termina.

`ServidorDiagnostico.java`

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

**Arranque con límites de memoria:**

```bash
javac ServidorDiagnostico.java
java -Xms64m -Xmx128m -XX:+UseG1GC -XX:+HeapDumpOnOutOfMemoryError ServidorDiagnostico
```

```salida
ServidorDiagnostico activo PID=81807, maxHeapMB=128
Apagado limpio SIGTERM ejecutado (recursos liberados)
```

#### Comprueba que funciona

1. Cambia temporalmente `-Xmx128m` por `-Xmx256m` y confirma que `maxHeapMB` sube a `256`.
2. **Rompe y comprueba · 2 min:** pasa `-Xmx16m` e intenta asignar en bucle `bloques.add(new byte[4 * 1024 * 1024])` sin liberar; observa el `OutOfMemoryError` y el archivo `.hprof` generado por `-XX:+HeapDumpOnOutOfMemoryError` antes de borrar el volcado y restaurar el código.

---

### Tema 2: Garbage Collectors modernos (G1 vs ZGC) y compilación JIT · Experto · 65 min

#### Explicación

Java empieza interpretando el código. Lo que se ejecuta muchas veces lo traduce a instrucciones del procesador el compilador **JIT**, y por eso un programa va más rápido tras «calentar».

El **recolector de basura** (GC) libera los objetos que ya nadie usa. Mientras trabaja puede detener el programa unos instantes.

- **G1** es el normal: equilibra rapidez y pausas cortas.
- **ZGC** (`-XX:+UseZGC`) busca pausas de menos de 1 ms, para servicios donde la demora importa.

#### Ejemplos

```animacion
j14-gc-jit
```

```bash
# Arranca el programa en segundo plano y guarda su número de proceso:
java -Xms64m -Xmx128m -XX:+UseG1GC ServidorDiagnostico --esperar > /tmp/srv_diag.log 2>&1 &
PID=$!
sleep 1
# Inspección de regiones G1:
jcmd $PID GC.heap_info
kill $PID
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

### Tema 3: Mirar un programa encendido con jcmd y apagarlo bien · Experto · 70 min

#### Explicación

Si la aplicación se congela, reiniciarla borra las pistas. **`jcmd`**, incluido en el JDK, se conecta al proceso en marcha usando su **PID** (el número del proceso):

- `GC.heap_info`: cuánta memoria usa.
- `Thread.print`: qué está haciendo cada hilo.

Para apagar, `kill -TERM $PID` pide terminar, y Java ejecuta lo registrado con `addShutdownHook(...)`. Es lo que hace Docker al detener un contenedor. `kill -9` lo mata de golpe, sin ejecutar nada.

#### Ejemplos

```animacion
j14-jcmd-sigterm
```

El programa es el `ServidorDiagnostico.java` del tema 1. Con `--esperar` se queda encendido para poder inspeccionarlo.

```bash
java -Xms64m -Xmx128m -XX:+UseG1GC ServidorDiagnostico --esperar > /tmp/srv_diag.log 2>&1 &
PID=$!
sleep 1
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

1. Ejecuta `jcmd $PID GC.heap_info` y `jcmd $PID Thread.print`, comprobando el estado `WAITING (parking)` en `CountDownLatch.await`.
2. Envía `kill -TERM $PID` y verifica en `/tmp/srv_diag.log` la impresión `Apagado limpio SIGTERM ejecutado (recursos liberados)`. **Rompe y comprueba · 2 min:** repite lanzando y usando `kill -9 $PID` y confirma que el `ShutdownHook` nunca alcanza a imprimirse.

---

### Tema 4: Grabar lo que hace el programa con Java Flight Recorder (jfr) · Experto · 65 min

#### Explicación

**Java Flight Recorder** (`jfr`) graba lo que hace el programa (qué métodos trabajan más, cuánta memoria se pide) casi sin frenarlo.

Se activa al arrancar con `-XX:StartFlightRecording=...` o sobre un proceso en marcha con `jcmd $PID JFR.start`. El archivo se revisa con `jfr summary` o con JDK Mission Control.

#### Ejemplos

```animacion
j14-jfr-profiling
```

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

1. **Rompe y comprueba · 2 min:** pasa una ruta en un directorio inexistente (`/no-existe/aurora.jfr`) y observa que la JVM ni siquiera arranca: `Could not start recording, not able to write to file /no-existe/aurora.jfr` seguido de `Failure when starting JFR`.

---

### Tema 5: Medición honesta de rendimiento: por qué System.nanoTime() engaña y el rol de JMH · Experto · 60 min

#### Explicación

Medir con `System.nanoTime()` dentro de `main` suele engañar:

1. Las primeras vueltas miden código todavía sin optimizar.
2. Si no usas el resultado, el JIT puede borrar la llamada y marcar casi cero.
3. Una pausa del recolector se mezcla en la medida.

**JMH** es la librería que lo evita: calienta antes (`@Warmup`), mide aparte (`@Measurement`) y consume el resultado (`Blackhole`). Y antes de optimizar, comprueba que esa parte importe.

#### Ejemplos

```animacion
j14-jmh-benchmark
```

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
2. **Rompe y comprueba · 2 min:** escribe una prueba rápida cronometrando la primera llamada vs la llamada número `50_000` de un método matemático y observa la enorme diferencia antes y después del calentamiento JIT.

---

### Tema 6: Una Java más pequeña para contenedores: jdeps, jlink y AppCDS · Experto · 65 min

#### Explicación

Un JDK completo trae compilador y herramientas que tu aplicación no necesita para ejecutarse.

1. **`jdeps --print-module-deps`** dice qué módulos de Java usa tu JAR.
2. **`jlink`** arma una Java reducida solo con esos módulos.

El resultado ocupa mucho menos, algo útil en contenedores.

**AppCDS** guarda las clases ya preparadas en un archivo para que el siguiente arranque sea más rápido.

#### Ejemplos

```animacion
j14-jlink-appcds
```

[Laboratorio visual interactivo: JRE mínimo con jdeps y jlink](/visuals/temas/java/modulo-14-jvm-runtime.html)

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

El tamaño que da `du` cambia según el sistema (en Mac unos 42M, en Linux unos 55M).

**Nombres que aparecen aquí por primera vez:**

- `du`: dice cuánto espacio ocupa algo.

#### Comprueba que funciona

1. Arranca `MotorPreciosApp` usando `./runtime-minimo/bin/java` y confirma `1615 centavos`. **Rompe y comprueba · 2 min:** si un programa usa `java.net.http.HttpClient` e intentas correrlo en un `runtime-minimo` creado solo con `java.base`, observa el fallo `java.lang.NoClassDefFoundError: java/net/http/HttpClient`; en ese caso `jdeps` te indica incluir `java.base,java.net.http`.

---

### Tema 7: Binario nativo con GraalVM · Experto · 50 min

#### Explicación

**GraalVM Native Image** compila todo por adelantado a un **ejecutable** del sistema: arranca en milisegundos, usa menos memoria y no necesita Java instalado. Sirve para funciones en la nube y herramientas de consola.

A cambio, compilar tarda más, el archivo solo sirve para el sistema para el que se creó (aquí Linux, por eso se usa Docker) y lo que se carga por reflexión hay que declararlo en la configuración.

#### Ejemplos

```animacion
jx-graalvm
```

`Cargar.java`

```java
public class Cargar {
    public static class Pago {}

    public static void main(String[] args) throws Exception {
        var nombre = args.length > 0 ? args[0] : "Cargar$Pago";
        System.out.println("cargada: " + Class.forName(nombre).getSimpleName());
    }
}
```

```bash
docker run --rm -v "$PWD":/app -w /app --entrypoint bash ghcr.io/graalvm/native-image-community:25 -c \
  'javac Cargar.java && native-image -o cargar Cargar && ./cargar'
```

```salida
Exception in thread "main" java.lang.ClassNotFoundException: Cargar$Pago
```

**Cómo se arregla:** declara la clase que se carga por reflexión y vuelve a ejecutar el mismo comando; ahora imprime `cargada: Pago`.

`META-INF/native-image/reachability-metadata.json`

```json
{ "reflection": [ { "type": "Cargar$Pago" } ] }
```

#### Comprueba que funciona

1. La compilación tarda uno o dos minutos y el programa **falla**: la clase se pide por un nombre que solo se conoce al ejecutar, así que no quedó en el binario.
2. **Rompe y comprueba · 3 min:** dentro del comando cambia `./cargar` por `java Cargar`: en la JVM imprime `cargada: Pago`. El mismo código, dos resultados.

**Si no ves eso:** Docker debe estar encendido y con al menos 4 GB de memoria.

## Taller 14: Diagnóstico en vivo con jcmd/JFR y runtime mínimo con jlink

**Objetivo:** ejecutar de principio a fin las herramientas clínicas de producción incluidas en OpenJDK 25 sobre `ServidorDiagnostico` y `MotorPreciosApp`.

1. Graba una traza JFR real de 2 segundos con límites de Heap y resúmela:

```bash
java -Xms64m -Xmx128m -XX:+UseG1GC -XX:+HeapDumpOnOutOfMemoryError \
  -XX:StartFlightRecording=filename=aurora.jfr,duration=2s ServidorDiagnostico
jfr summary aurora.jfr
```

2. Inspecciona el proceso vivo con `jcmd`, prueba `SIGTERM` y construye el runtime mínimo con `jlink` (unos 40 a 60 MB, según tu sistema):

```bash
java -Xms64m -Xmx128m -XX:+UseG1GC ServidorDiagnostico --esperar > /tmp/srv_diag.log 2>&1 &
PID=$!
sleep 1
jcmd $PID GC.heap_info
jcmd $PID Thread.print
kill -TERM $PID
sleep 1
cat /tmp/srv_diag.log
jlink --add-modules java.base --strip-debug --no-man-pages --no-header-files --output runtime-minimo
./runtime-minimo/bin/java --module-path ../m13/mods_all --module aurora.app/com.aurora.app.MotorPreciosApp
```

```salida
garbage-first heap   total reserved 131072K, committed 67584K, used 7806K
Apagado limpio SIGTERM ejecutado (recursos liberados)
 42M	runtime-minimo
Precio final Tienda Aurora: 1615 centavos
```

**Para ir más allá:** consulta la guía oficial de [JDK 25 Troubleshooting Tools (`jcmd`, `jfr`, `jlink`)](https://docs.oracle.com/en/java/javase/25/troubleshoot/diagnostic-tools.html).

## Autoevaluación del capítulo

```practica
id: jv14-heap
pregunta: ¿Qué bandera de la JVM fija el tamaño máximo del heap?
texto: -Xmx
texto: Xmx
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
