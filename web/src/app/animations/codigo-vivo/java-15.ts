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
