import { LiveCodeConfig } from './codigo-vivo-model';

export const J10_EXECUTOR_SHUTDOWN: LiveCodeConfig = {
  title: 'Java 25 + Concurrencia: ExecutorService y cierre ordenado sin fugas',
  steps: [
    {
      caption: 'Error típico: olvidar pool.shutdown() en un ExecutorService deja hilos no-daemon vivos e impide que la JVM termine al finalizar main().',
      files: [{
        name: 'PoolSinCerrar.java',
        code: 'ExecutorService pool = Executors.newFixedThreadPool(2);\nFuture<String> futuro = pool.submit(() -> "CAF-001 cotizado");\nSystem.out.println(futuro.get());\n// ✘ Nunca llamó shutdown(): la JVM se queda colgada indefinidamente',
      }],
      active: 'PoolSinCerrar.java',
      output: {
        cmd: 'java PoolSinCerrar',
        lines: ['✘ Proceso JVM sigue vivo consumiendo hilos tras terminar main()'],
      },
    },
    {
      caption: 'Solución: cerrar en finally con shutdown(), awaitTermination(...) y shutdownNow() como último recurso (o try-with-resources en Java 19+).',
      files: [{
        name: 'DemoExecutorShutdown.java',
        code: 'try {\n    Future<String> futuro = pool.submit(cotizacion);\n    System.out.println(futuro.get(2, TimeUnit.SECONDS));\n} finally {\n    pool.shutdown();\n    if (!pool.awaitTermination(2, TimeUnit.SECONDS)) pool.shutdownNow();\n}',
      }],
      active: 'DemoExecutorShutdown.java',
      output: {
        cmd: 'javac DemoExecutorShutdown.java && java DemoExecutorShutdown',
        lines: [
          'CAF-001 cotizado en pool-1-thread-1',
          'Pool cerrado ordenadamente: true',
        ],
      },
    },
  ],
};

export const J10_COMPLETABLE_FUTURE: LiveCodeConfig = {
  title: 'Java 25 + Concurrencia: CompletableFuture con orTimeout y respaldo',
  steps: [
    {
      caption: 'Error típico: llamar join() sin orTimeout() sobre un servicio lento deja bloqueado el flujo para siempre si el proveedor no responde.',
      files: [{
        name: 'FuturoSinLimite.java',
        code: '// ✘ Si envioExpress tarda 60 segundos o cuelga, join() bloquea indefinidamente\nCompletableFuture<Long> envio = CompletableFuture.supplyAsync(() -> servicioLento());\nenvio.join();',
      }],
      active: 'FuturoSinLimite.java',
      output: {
        cmd: 'Servicio lento (300 ms sin timeout)',
        lines: ['✘ Bloqueo sin límite de tiempo ni tarifa de respaldo'],
      },
    },
    {
      caption: 'Solución: acotar con orTimeout(100, MILLISECONDS), capturar fallo con exceptionally(...) y combinar con thenCombine().',
      files: [{
        name: 'DemoCompletableFuture.java',
        code: 'CompletableFuture<Long> envioExpress = CompletableFuture.supplyAsync(() -> { Thread.sleep(300); return 500L; })\n        .orTimeout(100, TimeUnit.MILLISECONDS)\n        .exceptionally(err -> {\n            System.out.println("Timeout proveedor envío -> usando tarifa estándar");\n            return 300L;\n        });\nlong total = precioCatalogo.thenCombine(envioExpress, Long::sum).join();',
      }],
      active: 'DemoCompletableFuture.java',
      output: {
        cmd: 'javac DemoCompletableFuture.java && java DemoCompletableFuture',
        lines: [
          'Timeout proveedor envío -> usando tarifa estándar',
          'Total combinado con respaldo: 1790 centavos',
        ],
      },
    },
  ],
};

export const J10_VIRTUAL_THREADS: LiveCodeConfig = {
  title: 'Java 25: Virtual Threads para miles de tareas con espera de E/S',
  steps: [
    {
      caption: 'Error típico: atender 200 esperas de 50 ms con un pool de 4 hilos de plataforma serializa las tandas y tarda más de 2.500 ms.',
      files: [{
        name: 'PoolPlataformaChico.java',
        code: '// ✘ Solo 4 hilos SO para 200 tareas de 50 ms => 50 rondas * 50 ms ≈ 2500 ms\ntry (var executor = Executors.newFixedThreadPool(4)) { ... }',
      }],
      active: 'PoolPlataformaChico.java',
      output: {
        cmd: 'Ejecución secuenciada por lotes de 4',
        lines: ['✘ ~2500 ms esperando en cola por falta de hilos de plataforma'],
      },
    },
    {
      caption: 'Solución: usar Executors.newVirtualThreadPerTaskExecutor(); cada Thread.sleep/I/O desmonta el carrier thread de forma barata.',
      files: [{
        name: 'DemoVirtualThreads.java',
        code: 'try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {\n    for (int i = 0; i < 200; i++) {\n        tareas.add(executor.submit(() -> { Thread.sleep(50); return Thread.currentThread().isVirtual(); }));\n    }\n}',
      }],
      active: 'DemoVirtualThreads.java',
      output: {
        cmd: 'javac DemoVirtualThreads.java && java DemoVirtualThreads',
        lines: ['200 tareas I/O con Virtual Threads: virtuales=200, tiempo=64 ms'],
      },
    },
  ],
};

export const J10_VOLATILE_VISIBILIDAD: LiveCodeConfig = {
  title: 'Java 25 + Concurrencia: qué garantiza volatile (visibilidad) vs atomicidad',
  steps: [
    {
      caption: 'Error típico: creer que volatile hace seguro a contador++ cuando 8 hilos leen, suman 1 y escriben al mismo tiempo.',
      files: [{
        name: 'CarreraVolatile.java',
        code: 'private static volatile int contadorVolatile = 0;\n// ✘ En 8 hilos x 5000 veces, contador++ NO es una sola operación atómica',
      }],
      active: 'CarreraVolatile.java',
      output: {
        cmd: 'javac DemoCarreraVsAtomico.java && java DemoCarreraVsAtomico',
        lines: [
          'Esperado exacto: 40000',
          '✘ volatile contador++ (condición de carrera): 39783 (se perdieron 217)',
        ],
      },
    },
    {
      caption: 'Solución: usar volatile únicamente para banderas simples (apagar = true) con garantía happens-before, nunca para leer-modificar-escribir.',
      files: [{
        name: 'BanderaSegura.java',
        code: '// ✔ volatile garantiza que cualquier hilo vea el nuevo valor sin quedar cacheado en registro CPU\nprivate volatile boolean servidorActivo = true;',
      }],
      active: 'BanderaSegura.java',
      output: {
        cmd: 'Lectura tras cambio desde hilo controlador',
        lines: ['✔ Todos los hilos trabajadores ven servidorActivo=false de inmediato'],
      },
    },
  ],
};

export const J10_ATOMIC_LOCK: LiveCodeConfig = {
  title: 'Java 25 + Concurrencia: AtomicInteger, ConcurrentHashMap y ReentrantLock',
  steps: [
    {
      caption: 'Error típico: usar HashMap o int normal entre múltiples hilos pierde actualizaciones o corrompe estructuras internas.',
      files: [{
        name: 'MapaInseguro.java',
        code: '// ✘ HashMap sin sincronizar sufre pérdida de conteos o ConcurrentModificationException\nventas.put("CAF-001", ventas.getOrDefault("CAF-001", 0) + 1);',
      }],
      active: 'MapaInseguro.java',
      output: {
        cmd: '8 hilos x 5000 escrituras',
        lines: ['✘ Conteo incompleto (p. ej. 39783 en vez de 40000)'],
      },
    },
    {
      caption: 'Solución: AtomicInteger.incrementAndGet(), ConcurrentHashMap.merge() o ReentrantLock para invariantes compuestas.',
      files: [{
        name: 'DemoCarreraVsAtomico.java',
        code: 'contadorAtomico.incrementAndGet();\nventasPorSku.merge("CAF-001", 1, Integer::sum);',
      }],
      active: 'DemoCarreraVsAtomico.java',
      output: {
        cmd: 'javac DemoCarreraVsAtomico.java && java DemoCarreraVsAtomico',
        lines: [
          'Esperado exacto: 40000',
          '✔ AtomicInteger.incrementAndGet(): 40000',
          '✔ ConcurrentHashMap.merge CAF-001: 40000',
        ],
      },
    },
  ],
};
