import { LiveCodeConfig } from './codigo-vivo-model';

export const MS15_ORQUESTACION: LiveCodeConfig = {
  title: 'Capstone reparto-ms: levantar toda la arquitectura con un comando',
  steps: [
    {
      caption: 'Error típico: arrancar los microservicios sin condition: service_healthy ni aislamiento de puertos internos.',
      files: [{
        name: 'compose-fragil.yaml',
        code: '# MAL: expone puertos internos al exterior y no espera a PostgreSQL\npedidos-service:\n  ports: ["8082:8082"]\n  depends_on: [postgres]',
      }],
      active: 'compose-fragil.yaml',
      output: {
        cmd: 'docker compose up',
        lines: ['✘ Connection refused al iniciar + puerto 8082 salta el API Gateway'],
      },
    },
    {
      caption: 'Solución: compose.yaml con healthchecks estrictos y solo gateway-service (:8080) publicado al host.',
      files: [{
        name: 'compose.yaml',
        code: 'services:\n  gateway-service:\n    ports: ["127.0.0.1:8080:8080"]\n    depends_on:\n      conductores-service: { condition: service_healthy }\n      pedidos-service: { condition: service_healthy }\n  conductores-service:\n    expose: ["8081"]\n  pedidos-service:\n    expose: ["8082"]\n  pagos-service:\n    expose: ["8083"]',
      }],
      active: 'compose.yaml',
      output: {
        cmd: 'docker compose ps',
        lines: [
          'gateway-service (:8080) Up (healthy)',
          'conductores, pedidos, pagos, postgres, redis, kafka -> Up (healthy)',
        ],
      },
    },
  ],
};

export const MS15_CAOS_CONTROLADO: LiveCodeConfig = {
  title: 'Prueba de caos en caliente: apagar conductores-service y verificar resiliencia',
  steps: [
    {
      caption: 'Error típico: sin Circuit Breaker ni fallback, apagar conductores-service bloquea pedidos-service en cascada.',
      files: [{
        name: 'Terminal',
        code: '$ docker compose stop conductores-service\n$ curl -i http://localhost:8080/pedidos/101',
      }],
      active: 'Terminal',
      output: {
        cmd: 'Sin resiliencia',
        lines: ['✘ HTTP/1.1 500 Internal Server Error tras 30s de espera'],
      },
    },
    {
      caption: 'Solución en caliente: Resilience4j abre el circuito en milisegundos, responde fallback degradado y al encender conductores se recupera solo.',
      files: [{
        name: 'Terminal',
        code: '$ docker compose stop conductores-service\n$ curl -s http://localhost:8080/pedidos/101/resumen\n$ docker compose start conductores-service',
      }],
      active: 'Terminal',
      output: {
        cmd: 'Caos controlado en vivo',
        lines: [
          'Con conductores-service apagado -> HTTP 200 {"conductor":"PENDIENTE_ASIGNACION","circuito":"OPEN"}',
          'Al encender conductores-service -> HALF_OPEN -> CLOSED automáticamente',
        ],
      },
    },
  ],
};

export const MS15_AUDITORIA_CIERRE: LiveCodeConfig = {
  title: 'Auditoría final de reparto-ms: pruebas, ADRs, caos en vivo y cierre limpio',
  steps: [
    {
      caption: 'Error típico: entregar un proyecto que "solo compila en el IDE" sin scripts de prueba en vivo ni ADRs.',
      files: [{
        name: 'README-incompleto.md',
        code: '# Proyecto\nAbrir en el IDE y darle Run.',
      }],
      active: 'README-incompleto.md',
      output: {
        cmd: 'Revisión técnica',
        lines: ['✘ Sin pruebas reproducibles, sin ADRs, sin evidencia de operación real'],
      },
    },
    {
      caption: 'Solución: suite automatizada + ArchUnit 1.4.1 + verificación en caliente por Gateway + desmontaje limpio.',
      files: [{
        name: 'verify-reparto-ms.sh',
        code: './gradlew test\ndocker compose up -d --build\nbash scripts/verify-reparto-ms.sh\ndocker compose down -v',
      }],
      active: 'verify-reparto-ms.sh',
      output: {
        cmd: 'bash scripts/verify-reparto-ms.sh',
        lines: [
          '✓ Pruebas unitarias + ArchUnit Java 25 en verde',
          '✓ Outbox + Idempotencia + Saga + Caos en vivo verificados por :8080',
        ],
      },
    },
  ],
};
