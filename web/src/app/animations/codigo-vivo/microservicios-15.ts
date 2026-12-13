import { LiveCodeConfig } from './codigo-vivo-model';

export const MS15_ORQUESTACION: LiveCodeConfig = {
  title: 'Capstone aurora-spring-ms: levantar toda la arquitectura con un comando',
  steps: [
    {
      caption: 'Error típico: arrancar 4 microservicios sin healthchecks ni orden provoca errores de conexión al iniciar antes que Postgres o Kafka.',
      files: [{
        name: 'compose-fragil.yaml',
        code: '# MAL: sin condition: service_healthy\npedidos-service:\n  depends_on:\n    - postgres\n    - kafka',
      }],
      active: 'compose-fragil.yaml',
      output: {
        cmd: 'docker compose up',
        lines: ['✘ pedidos-service exited with code 1 (PostgreSQL aún inicializando)'],
      },
    },
    {
      caption: 'Solución: compose-aurora-ms.yaml define healthchecks y expone únicamente gateway-service (:8080) hacia fuera.',
      files: [{
        name: 'compose-aurora-ms.yaml',
        code: 'services:\n  gateway-service:\n    ports: ["127.0.0.1:8080:8080"]\n    depends_on:\n      catalogo-service: { condition: service_healthy }\n      pedidos-service: { condition: service_healthy }\n  catalogo-service:\n    expose: ["8081"] # solo red interna\n  pedidos-service:\n    expose: ["8082"]\n  pagos-service:\n    expose: ["8083"]',
      }],
      active: 'compose-aurora-ms.yaml',
      output: {
        cmd: 'docker compose -f compose-aurora-ms.yaml ps',
        lines: [
          'gateway-service (:8080) Up (healthy)',
          'catalogo, pedidos, pagos, postgres, redis, kafka -> Up (healthy)',
        ],
      },
    },
  ],
};

export const MS15_CAOS_CONTROLADO: LiveCodeConfig = {
  title: 'Prueba de caos controlada: apagar catalogo-service y verificar resiliencia',
  steps: [
    {
      caption: 'Error típico: sin Circuit Breaker ni fallback, apagar catalogo-service bloquea todos los hilos de pedidos-service en cascada.',
      files: [{
        name: 'Terminal',
        code: '$ docker compose -f compose-aurora-ms.yaml stop catalogo-service\n$ curl -i http://localhost:8080/api/v1/pedidos',
      }],
      active: 'Terminal',
      output: {
        cmd: 'Sin resiliencia',
        lines: ['✘ HTTP/1.1 500 Internal Server Error tras 30s de timeout (efecto dominó)'],
      },
    },
    {
      caption: 'Solución: Resilience4j abre el circuito en milisegundos, responde fallback degradado y al volver catalogo se cierra solo.',
      files: [{
        name: 'Terminal',
        code: '$ docker compose -f compose-aurora-ms.yaml stop catalogo-service\n$ curl -s http://localhost:8080/api/v1/pedidos/resumen/CAF-001\n$ docker compose -f compose-aurora-ms.yaml start catalogo-service',
      }],
      active: 'Terminal',
      output: {
        cmd: 'Caos controlado verificado',
        lines: [
          'Con catalogo caído -> HTTP 200 (fallback degradado en 12ms, circuito OPEN)',
          'Con catalogo arriba -> HALF_OPEN -> CLOSED (recuperación automática)',
        ],
      },
    },
  ],
};

export const MS15_AUDITORIA_CIERRE: LiveCodeConfig = {
  title: 'Auditoría final de portafolio: pruebas, ADRs, observabilidad y runbook',
  steps: [
    {
      caption: 'Error típico: subir un repositorio que "solo compila" sin pruebas automáticas, sin ADRs ni instrucciones de verificación.',
      files: [{
        name: 'README-pobre.md',
        code: '# Mi proyecto\nCorrer en IntelliJ y ya.',
      }],
      active: 'README-pobre.md',
      output: {
        cmd: 'Evaluación técnica en entrevista',
        lines: ['✘ Sin pruebas, sin diagrama C4, sin evidencia de resiliencia ni seguridad'],
      },
    },
    {
      caption: 'Solución: cerrar con suite verde, ArchUnit, ADRs en Git, script de verificación en vivo y CI automatizado.',
      files: [{
        name: 'checklist-portafolio.sh',
        code: './gradlew test\ndocker compose -f compose-aurora-ms.yaml up -d --build\nbash scripts/verify-aurora-ms.sh\ndocker compose -f compose-aurora-ms.yaml down -v',
      }],
      active: 'checklist-portafolio.sh',
      output: {
        cmd: 'Auditoría final superada',
        lines: [
          '✓ Pruebas unitarias + ArchUnit + contratos en verde',
          '✓ Flujo punta a punta + prueba de caos + trazas traceparent OK',
        ],
      },
    },
  ],
};
