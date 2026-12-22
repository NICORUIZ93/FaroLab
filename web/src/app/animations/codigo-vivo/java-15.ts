import { LiveCodeConfig } from './codigo-vivo-model';

export const J15_ARQUITECTURA_CAPAS: LiveCodeConfig = {
  title: 'Java 25 Proyecto Final: dominio sellado e inmutable en Tienda Aurora',
  steps: [
    {
      caption: 'Error típico: devolver null, códigos mágicos (-1) o acoplar respuestas HTTP directamente dentro del método que actualiza la BD.',
      files: [{
        name: 'ReservaAcoplada.java',
        code: '// ✘ Mezcla HTTP status 409 con SQL JDBC en un mismo método sin tipos claros\nif (stock == 0) { exchange.sendResponseHeaders(409, ...); return; }',
      }],
      active: 'ReservaAcoplada.java',
      output: {
        cmd: 'Pruebas unitarias o uso CLI',
        lines: ['✘ Imposible probar la regla de reserva sin levantar HTTP'],
      },
    },
    {
      caption: 'Solución: modelar ResultadoReserva como sealed interface con records Aprobada y Rechazada manejados con switch exhaustivo.',
      files: [{
        name: 'ResultadoReserva.java',
        code: 'public sealed interface ResultadoReserva permits ResultadoReserva.Aprobada, ResultadoReserva.Rechazada {\n    record Aprobada(String sku, int cantidad, int stockRestante) implements ResultadoReserva {}\n    record Rechazada(String sku, String motivo) implements ResultadoReserva {}\n}',
      }],
      active: 'ResultadoReserva.java',
      output: {
        cmd: 'Compilación con Java 25',
        lines: ['✔ El compilador verifica cada caso del switch sin rama default'],
      },
    },
  ],
};

export const J15_CONCURRENCIA_H2: LiveCodeConfig = {
  title: 'Java 25 Proyecto Final: cero sobreventa con H2 transaccional y 5 Virtual Threads',
  steps: [
    {
      caption: 'Error típico: comprobar stock en Java (SELECT stock) y restar después (UPDATE) permite que 5 hilos concurrentes compren cuando solo hay 3 unidades.',
      files: [{
        name: 'SobreventaCarrera.java',
        code: '// ✘ Check-Then-Act sin atomicidad SQL\nif (consultarStock("CAF-001") > 0) restarStockSinGuardia("CAF-001");',
      }],
      active: 'SobreventaCarrera.java',
      output: {
        cmd: '5 hilos compitiendo por stock=3',
        lines: ['✘ Sobreventa: 5 reservas aprobadas para solo 3 bolsas de café'],
      },
    },
    {
      caption: 'Solución: transacción JDBC + UPDATE productos SET stock = stock - ? WHERE sku = ? AND stock >= ? + CHECK (stock >= 0).',
      files: [{
        name: 'TiendaAuroraFinalApp.java',
        code: 'PreparedStatement ps = conn.prepareStatement("UPDATE productos SET stock = stock - ? WHERE sku = ? AND stock >= ?");\n// Prueba real con CountDownLatch y 5 Virtual Threads sobre stock inicial 3',
      }],
      active: 'TiendaAuroraFinalApp.java',
      output: {
        cmd: 'java -cp tienda-aurora-final.jar:h2.jar ... --solo-concurrencia',
        lines: ['Prueba concurrente (5 hilos vs stock 3 CAF-001) -> aprobadas=3, rechazadas=2, stockFinal=0'],
      },
    },
  ],
};

export const J15_HTTP_CALIENTE: LiveCodeConfig = {
  title: 'Java 25 Proyecto Final: API HTTP en vivo probada con curl (200, 201 y 409)',
  steps: [
    {
      caption: 'Error típico: dar por terminado un backend solo porque compila o pasa mocks en memoria, sin comprobar rutas, headers y códigos HTTP reales.',
      files: [{
        name: 'SoloCompilacion.sh',
        code: '# ✘ Compilar no demuestra que GET /api/catalogo o POST /api/reservas respondan en puerto real\njavac *.java',
      }],
      active: 'SoloCompilacion.sh',
      output: {
        cmd: 'Sin prueba en caliente',
        lines: ['✘ Desconocido si Content-Length, UTF-8 o el mapeo JSON/HTTP 409 funcionan en red'],
      },
    },
    {
      caption: 'Solución: levantar TiendaAuroraFinalApp en :18086 y verificar con curl GET /api/catalogo (200), POST PAN-002 (201) y POST CAF-001 agotado (409).',
      files: [{
        name: 'PruebasCurl.sh',
        code: 'curl -sS -i http://127.0.0.1:18086/api/catalogo\ncurl -sS -i -X POST "http://127.0.0.1:18086/api/reservas?sku=PAN-002"\ncurl -sS -i -X POST "http://127.0.0.1:18086/api/reservas?sku=CAF-001"',
      }],
      active: 'PruebasCurl.sh',
      output: {
        cmd: 'curl contra :18086',
        lines: [
          'HTTP/1.1 200 OK -> [{"sku":"CAF-001",...,"stock":0},{"sku":"PAN-002",...,"stock":5}]',
          'HTTP/1.1 201 Created -> {"estado":"APROBADA","sku":"PAN-002","stockRestante":4}',
          'HTTP/1.1 409 Conflict -> {"estado":"RECHAZADA","sku":"CAF-001","motivo":"Sin stock suficiente"}',
        ],
      },
    },
  ],
};

export const J15_JAR_CALIDAD: LiveCodeConfig = {
  title: 'Java 25 Proyecto Final: empaquetado con jar --main-class y verificación',
  steps: [
    {
      caption: 'Error típico: empaquetar un JAR olvidando --main-class obliga a escribir el paquete largo o falla al intentar ejecutarlo como artefacto principal.',
      files: [{
        name: 'JarSinManifiesto.sh',
        code: 'jar --create --file app.jar -C out .\njava -jar app.jar # ✘ Falla porque META-INF/MANIFEST.MF no tiene Main-Class',
      }],
      active: 'JarSinManifiesto.sh',
      output: {
        cmd: 'java -jar app.jar',
        lines: ['✘ no main manifest attribute, in app.jar'],
      },
    },
    {
      caption: 'Solución: generar el artefacto con jar --create --file tienda-aurora-final.jar --main-class com.aurora.finalapp.TiendaAuroraFinalApp -C out .',
      files: [{
        name: 'EmpaquetadoFinal.sh',
        code: 'jar --create --file tienda-aurora-final.jar \\\n  --main-class com.aurora.finalapp.TiendaAuroraFinalApp -C out .',
      }],
      active: 'EmpaquetadoFinal.sh',
      output: {
        cmd: 'java -Xms64m -Xmx128m -cp tienda-aurora-final.jar:h2-2.5.252.jar ...',
        lines: ['✔ TiendaAuroraFinalApp PID=81880 escuchando en http://127.0.0.1:18086'],
      },
    },
  ],
};

export const J15_PUENTE_SPRING: LiveCodeConfig = {
  title: 'Java 25 Proyecto Final: diagnóstico jcmd y salto natural a Spring Boot',
  steps: [
    {
      caption: 'Lo que construiste a mano en Java puro: servidor HTTP embebido, rutas manuales, DriverManager H2, JSON por StringBuilder y ShutdownHook.',
      files: [{
        name: 'JavaPuro.java',
        code: '// En Tienda Aurora (Java 25 puro):\nHttpServer.create(...) + DriverManager.getConnection(...) + switch(res) { ... }',
      }],
      active: 'JavaPuro.java',
      output: {
        cmd: 'jcmd 81880 GC.heap_info + kill -TERM 81880',
        lines: [
          'garbage-first heap total reserved 131072K, committed 67584K, used 26238K',
          'Apagado limpio de TiendaAuroraFinalApp (SIGTERM)',
        ],
      },
    },
    {
      caption: 'Puente a Spring Boot: exactamente la misma arquitectura, automatizando Tomcat (@RestController), HikariCP/JPA y @Transactional.',
      files: [{
        name: 'EquivalenciaSpringBoot.txt',
        code: 'Java 25 (M0–M15)              -> Spring Boot 4\nHttpServer + VirtualThreads   -> Tomcat + spring.threads.virtual.enabled=true\nsetAutoCommit(false)/rollback -> @Transactional\nProducto / ResultadoReserva   -> Records DTO + @RestControllerAdvice',
      }],
      active: 'EquivalenciaSpringBoot.txt',
      output: {
        cmd: 'Listo para el curso de Spring Boot',
        lines: ['✔ Entiendes qué hace Spring debajo porque ya lo construiste desde cero en Java'],
      },
    },
  ],
};

export const J15_SLF4J_NIVELES: LiveCodeConfig = {
  title: 'Logging con SLF4J: niveles en vez de System.out.println',
  steps: [
    {
      caption: 'Error típico: registrar con System.out.println. No tiene niveles, no se puede silenciar en producción ni redirigir a un archivo.',
      files: [{
        name: 'PedidoService.java',
        code: 'public void crear(long monto) {\n  // MAL: siempre imprime, sin nivel ni control\n  System.out.println("creando pedido monto=" + monto);\n  System.out.println("DEBUG estado interno=" + estado);\n}',
      }],
      active: 'PedidoService.java',
      output: {
        cmd: 'en produccion',
        lines: ['\u2718 el detalle de DEBUG inunda la consola y no se puede apagar sin recompilar'],
      },
    },
    {
      caption: 'Solución: SLF4J como fachada + niveles (debug/info/warn/error). Con el nivel raíz en INFO, el debug no sale sin tocar el código.',
      files: [{
        name: 'PedidoService.java',
        code: 'import org.slf4j.*;\nstatic final Logger log = LoggerFactory.getLogger("pedidos");\n\npublic void crear(long monto) {\n  log.debug("estado interno={}", estado); // NO sale con nivel INFO\n  log.info("servicio arrancado puerto=8080");\n  log.info("pedido recibido monto={}", monto);\n}',
      }],
      active: 'PedidoService.java',
      output: {
        cmd: 'java -cp ... (root level=info)',
        lines: [
          '10:30:00 INFO  pedidos - servicio arrancado puerto=8080',
          '10:30:00 INFO  pedidos - pedido recibido monto=45000',
          '(la línea debug no aparece: el nivel raíz es INFO)',
        ],
      },
    },
  ],
};

export const J15_MDC_CONTEXTO: LiveCodeConfig = {
  title: 'MDC: adjuntar contexto (pedidoId) a cada línea de log',
  steps: [
    {
      caption: 'Problema: con muchos pedidos en paralelo, "pedido recibido" no dice de CUÁL pedido. Imposible seguir una traza.',
      files: [{
        name: 'PedidoService.java',
        code: 'log.info("pedido recibido monto={}", monto);\nlog.error("fallo al parsear monto", e);\n// ¿de qué pedido? no hay forma de saberlo',
      }],
      active: 'PedidoService.java',
      output: {
        cmd: 'dos pedidos a la vez',
        lines: ['\u2718 las líneas se mezclan y no se puede reconstruir qué pasó con P-100'],
      },
    },
    {
      caption: 'Solución: MDC.put("pedidoId", id) mete el id en el contexto del hilo; el patrón %X{pedidoId} lo imprime en cada línea. Al terminar, MDC.clear().',
      files: [{
        name: 'PedidoService.java',
        code: 'import org.slf4j.MDC;\nMDC.put("pedidoId", "P-100");\nlog.info("pedido recibido monto={}", 45000);\ntry { Integer.parseInt("x"); }\ncatch (Exception e) { log.error("fallo al parsear monto", e); }\nMDC.clear();\nlog.warn("sin pedidoId en contexto");',
      }],
      active: 'PedidoService.java',
      output: {
        cmd: 'patrón: %-5level [%X{pedidoId:-sin-ctx}] %logger - %msg',
        lines: [
          '10:30:00 INFO  [P-100] pedidos - pedido recibido monto=45000',
          '10:30:00 ERROR [P-100] pedidos - fallo al parsear monto',
          'java.lang.NumberFormatException: For input string: "x"',
          '10:30:00 WARN  [sin-ctx] pedidos - sin pedidoId en contexto',
        ],
      },
    },
  ],
};
