import { LiveCodeConfig } from './codigo-vivo-model';

export const MS14_ANTIPATRONES: LiveCodeConfig = {
  title: 'Anti-patrones en reparto-ms: detectar monolito distribuido y BD compartida',
  steps: [
    {
      caption: 'Error típico: desplegar microservicios que hacen JOIN SQL directo a tablas internas de otro servicio.',
      files: [{
        name: 'diagnostico-malo.sql',
        code: '-- MAL: pedidos-service hace JOIN directo a la tabla interna de conductores-service\nSELECT p.id, c.placa\nFROM pedidos p JOIN conductores_internos c ON p.conductor_id = c.id;',
      }],
      active: 'diagnostico-malo.sql',
      output: {
        cmd: 'Síntoma de monolito distribuido',
        lines: [
          '✘ Renombrar una columna en conductores-service rompe pedidos-service',
          '✘ Todos los equipos deben desplegar coordinados el mismo viernes',
        ],
      },
    },
    {
      caption: 'Solución: cada servicio posee su esquema aislado y conversa solo por API HTTP o eventos de dominio versionados.',
      files: [{
        name: 'docs/diagnostico-antipatrones.md',
        code: '- Monolito distribuido -> contratos versionados y CI independiente por servicio.\n- Base de datos compartida -> Database per Service + eventos Outbox.\n- Nano-servicios -> agrupar por Bounded Context real (pedidos, conductores, pagos).',
      }],
      active: 'docs/diagnostico-antipatrones.md',
      output: {
        cmd: 'Prueba del martes a las 10:00',
        lines: ['OK: conductores-service se despliega solo sin reiniciar pedidos-service'],
      },
    },
  ],
};

export const MS14_STRANGLER_FIG: LiveCodeConfig = {
  title: 'Strangler Fig: extraer conductores-service desde el monolito sin caídas',
  steps: [
    {
      caption: 'Error típico: reescribir todo el monolito durante 10 meses ("Big Bang") y mover el 100 % del tráfico en una sola noche.',
      files: [{
        name: 'big-bang-malo.txt',
        code: '# MAL: corte total sin rollback inmediato\nDNS api.reparto.co -> sistema-nuevo-sin-probar (100 % de golpe)',
      }],
      active: 'big-bang-malo.txt',
      output: {
        cmd: 'Noche de salida a producción',
        lines: ['✘ Errores 500 masivos y rollback manual de 4 horas'],
      },
    },
    {
      caption: 'Solución: interponer gateway-service y desviar /conductores/** gradualmente (10 % -> 100 %) con predicado Weight.',
      files: [{
        name: 'gateway-strangler.yml',
        code: 'spring:\n  cloud:\n    gateway:\n      routes:\n        - id: conductores-nuevo\n          uri: http://conductores-service:8081\n          predicates:\n            - Path=/conductores/**\n            - Weight=conductores, 10\n        - id: monolito-legado\n          uri: http://monolito-reparto:9000\n          predicates:\n            - Path=/conductores/**\n            - Weight=conductores, 90',
      }],
      active: 'gateway-strangler.yml',
      output: {
        cmd: 'Migración incremental en caliente',
        lines: [
          '10 % del tráfico en conductores-service (monitoreando 5xx y p99)',
          'Rollback en segundos: volver Weight a 0',
        ],
      },
    },
  ],
};

export const MS14_COEXISTENCIA_CDC: LiveCodeConfig = {
  title: 'Coexistencia de datos: un único dueño de escritura con CDC',
  steps: [
    {
      caption: 'Error típico: permitir escrituras simultáneas (dual-master) en el monolito y en conductores-service corrompe datos.',
      files: [{
        name: 'dual-master-malo.txt',
        code: '# MAL: dos dueños de escritura sobre el mismo conductor\nMonolito marca conductor #7 = OCUPADO\nconductores-service marca conductor #7 = LIBRE (split-brain)',
      }],
      active: 'dual-master-malo.txt',
      output: {
        cmd: 'Estado corrupto',
        lines: ['✘ Conductor asignado a dos pedidos distintos al mismo tiempo'],
      },
    },
    {
      caption: 'Solución: mantener siempre un único dueño de escritura (monolito + CDC a lectura -> shadow diff 0 -> corte limpio).',
      files: [{
        name: 'plan-corte-datos.txt',
        code: 'Fase 1: Monolito escribe -> Debezium CDC replica a conductores-db (solo lectura)\nFase 2: Shadow compare verifica 0 discrepancias\nFase 3: Corte limpio -> conductores-service asume escritura exclusiva',
      }],
      active: 'plan-corte-datos.txt',
      output: {
        cmd: 'Auditoría de paridad',
        lines: ['Shadow diff: 0 discrepancias en 12.000 conductores -> corte autorizado'],
      },
    },
  ],
};
