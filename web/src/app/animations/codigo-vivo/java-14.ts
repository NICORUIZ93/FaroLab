import { LiveCodeConfig } from './codigo-vivo-model';

export const J14_JVM_MEMORIA: LiveCodeConfig = {
  title: 'Java 25 + JVM: límites -Xms/-Xmx y volcado automático ante OutOfMemoryError',
  steps: [
    {
      caption: 'Error típico: arrancar en contenedor sin -Xmx o sin -XX:+HeapDumpOnOutOfMemoryError deja a la JVM caer sin evidencia post-mortem.',
      files: [{
        name: 'ArranqueCiego.sh',
        code: '# ✘ Sin techo explícito ni volcado de memoria si colapsa\njava ServidorDiagnostico',
      }],
      active: 'ArranqueCiego.sh',
      output: {
        cmd: 'Bajo fuga de memoria en producción',
        lines: ['✘ OutOfMemoryError o OOMKiller del contenedor sin archivo .hprof para analizar qué objeto llenó el Heap'],
      },
    },
    {
      caption: 'Solución: fijar explícitamente -Xms64m -Xmx128m y habilitar -XX:+HeapDumpOnOutOfMemoryError.',
      files: [{
        name: 'ArranqueSeguro.sh',
        code: 'java -Xms64m -Xmx128m -XX:+UseG1GC -XX:+HeapDumpOnOutOfMemoryError ServidorDiagnostico',
      }],
      active: 'ArranqueSeguro.sh',
      output: {
        cmd: 'java -Xms64m -Xmx128m -XX:+UseG1GC ...',
        lines: ['✔ ServidorDiagnostico activo PID=81807, maxHeapMB=128'],
      },
    },
  ],
};

export const J14_GC_JIT: LiveCodeConfig = {
  title: 'Java 25 + JVM: recolectores modernos (G1GC vs ZGC) y compilador JIT',
  steps: [
    {
      caption: 'Error típico: elegir banderas de GC obsoletas de Java 8 o asumir que un método corre igual en la iteración 1 que tras 10.000 invocaciones.',
      files: [{
        name: 'BanderasAntiguas.sh',
        code: '# ✘ CMS fue eliminado hace años; Java 25 usa G1 por defecto o ZGC generacional\njava -XX:+UseConcMarkSweepGC MiApp',
      }],
      active: 'BanderasAntiguas.sh',
      output: {
        cmd: 'java -XX:+UseConcMarkSweepGC MiApp',
        lines: ['✘ Unrecognized VM option \'UseConcMarkSweepGC\''],
      },
    },
    {
      caption: 'Solución: usar G1GC (rendimiento equilibrado, defecto) o ZGC generacional (-XX:+UseZGC) para pausas sub-milisegundo en Heaps grandes.',
      files: [{
        name: 'RecolectoresModernos.sh',
        code: '# G1 (por defecto en Java 25): regiones de 1024K/2048K\njava -XX:+UseG1GC MiApp\n# ZGC generacional: pausas < 1 ms en servicios sensibles a latencia\njava -XX:+UseZGC MiApp',
      }],
      active: 'RecolectoresModernos.sh',
      output: {
        cmd: 'jcmd $PID GC.heap_info',
        lines: ['garbage-first heap total reserved 131072K, committed 67584K, used 7806K'],
      },
    },
  ],
};

export const J14_JCMD_SIGTERM: LiveCodeConfig = {
  title: 'Java 25 + JVM: diagnóstico en vivo con jcmd y apagado limpio SIGTERM',
  steps: [
    {
      caption: 'Error típico: matar el servicio con kill -9 (SIGKILL) o reiniciar a ciegas ante lentitud sin inspeccionar primero qué están haciendo los hilos.',
      files: [{
        name: 'OperacionBrusca.sh',
        code: '# ✘ SIGKILL no ejecuta ShutdownHooks y destruye la evidencia de bloqueo\nkill -9 $PID',
      }],
      active: 'OperacionBrusca.sh',
      output: {
        cmd: 'Consecuencia en producción',
        lines: ['✘ Conexiones sin cerrar ni thread dump de diagnóstico previo'],
      },
    },
    {
      caption: 'Solución: inspeccionar en vivo con jcmd ($PID GC.heap_info y Thread.print) y detener con kill -TERM activando addShutdownHook.',
      files: [{
        name: 'DiagnosticoVivo.sh',
        code: 'jcmd $PID GC.heap_info\njcmd $PID Thread.print | head -n 20\nkill -TERM $PID',
      }],
      active: 'DiagnosticoVivo.sh',
      output: {
        cmd: 'jcmd 81840 + kill -TERM 81840',
        lines: [
          'garbage-first heap total reserved 131072K, committed 67584K, used 7806K',
          '"main" ... java.lang.Thread.State: WAITING (parking)',
          'Apagado limpio SIGTERM ejecutado (recursos liberados)',
        ],
      },
    },
  ],
};

export const J14_JFR_PROFILING: LiveCodeConfig = {
  title: 'Java 25 + JVM: profiling de bajo impacto con Java Flight Recorder (jfr)',
  steps: [
    {
      caption: 'Error típico: activar profilers externos pesados en producción que distorsionan la latencia real o exigen reiniciar todo el clúster.',
      files: [{
        name: 'ProfilerPesado.txt',
        code: '// ✘ Instrumentación agresiva añade +30% de latencia en el entorno real',
      }],
      active: 'ProfilerPesado.txt',
      output: {
        cmd: 'Sobrecosto bajo tráfico real',
        lines: ['✘ Latencias artificialmente infladas y mediciones irreales'],
      },
    },
    {
      caption: 'Solución: grabar directamente con JFR integrado en el JDK (<1% de impacto) y resumir los eventos con jfr summary.',
      files: [{
        name: 'GrabarJfr.sh',
        code: 'java -XX:StartFlightRecording=filename=aurora.jfr,duration=2s ServidorDiagnostico\njfr summary aurora.jfr',
      }],
      active: 'GrabarJfr.sh',
      output: {
        cmd: 'jfr summary aurora.jfr',
        lines: [
          'Version: 2.1 | Duration: 2 s',
          'jdk.NativeLibrary 956 | jdk.ThreadAllocationStatistics 28',
        ],
      },
    },
  ],
};

export const J14_JMH_BENCHMARK: LiveCodeConfig = {
  title: 'Java 25 + JVM: por qué System.nanoTime() engaña en microbenchmarks y uso de JMH',
  steps: [
    {
      caption: 'Error típico: medir un bucle con nanoTime() en la primera corrida captura código interpretado (sin JIT) o eliminado por Dead-Code Elimination.',
      files: [{
        name: 'BenchmarkIngenuo.java',
        code: 'long t0 = System.nanoTime();\nfor (int i = 0; i < 1000; i++) calcularPrecio(1000); // ✘ El resultado no se usa y JIT puede eliminarlo\nlong dt = System.nanoTime() - t0;',
      }],
      active: 'BenchmarkIngenuo.java',
      output: {
        cmd: 'Medición sin warmup ni Blackhole',
        lines: ['✘ Cifras engañosas (0 ns por dead-code elimination o ruido de GC/warmup)'],
      },
    },
    {
      caption: 'Solución: usar JMH (Java Microbenchmark Harness) con iteraciones de @Warmup, @Measurement y Blackhole para evitar optimizaciones falsas.',
      files: [{
        name: 'BenchmarkJmhConcepto.java',
        code: '@Warmup(iterations = 3)\n@Measurement(iterations = 5)\npublic long medirCalculo(Blackhole bh) {\n    return calculadora.calcularTotalConIva(1490L);\n}',
      }],
      active: 'BenchmarkJmhConcepto.java',
      output: {
        cmd: 'Microbenchmark en JVM caliente',
        lines: ['✔ JIT compiló el camino caliente antes de medir nanosegundos reales'],
      },
    },
  ],
};

export const J14_JLINK_APPCDS: LiveCodeConfig = {
  title: 'Java 25 + JVM: runtimes mínimos con jdeps, jlink y AppCDS',
  steps: [
    {
      caption: 'Error típico: copiar el JDK completo (~300+ MB) dentro de un contenedor Docker cuando la aplicación solo usa java.base.',
      files: [{
        name: 'ContenedorPesado.txt',
        code: '# ✘ Incluye javac, jconsole, java.desktop, etc. sin usarlos en producción\nFROM eclipse-temurin:25-jdk  # >300 MB innecesarios',
      }],
      active: 'ContenedorPesado.txt',
      output: {
        cmd: 'Imagen resultante',
        lines: ['✘ Mayor superficie de vulnerabilidades y arranque más lento'],
      },
    },
    {
      caption: 'Solución: consultar módulos reales con jdeps y generar un runtime mínimo autosuficiente de 42 MB con jlink.',
      files: [{
        name: 'CrearRuntime.sh',
        code: 'jdeps --print-module-deps aurora-api.jar\njlink --add-modules java.base --strip-debug --no-man-pages --no-header-files --output runtime-minimo\n./runtime-minimo/bin/java --module-path mods_all --module aurora.app/com.aurora.app.MotorPreciosApp',
      }],
      active: 'CrearRuntime.sh',
      output: {
        cmd: 'du -sh runtime-minimo && ./runtime-minimo/bin/java ...',
        lines: [
          '42M    runtime-minimo',
          'Plugins detectados vía ServiceLoader: 2',
          'Precio final Tienda Aurora: 1615 centavos',
        ],
      },
    },
  ],
};
