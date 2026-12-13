import { LiveCodeConfig } from './codigo-vivo-model';

export const MS14_ANTIPATRONES: LiveCodeConfig = {
  title: 'Anti-patrones: detectar el monolito distribuido y la BD compartida',
  steps: [
    {
      caption: 'Error típico: desplegar 4 microservicios que comparten las mismas tablas SQL y obligan a desplegarse todos a la vez.',
      files: [{
        name: 'diagnostico-malo.sql',
        code: '-- MAL: pedidos-service hace JOIN directo a la tabla interna de catalogo\nSELECT p.id, c.precio_interno\nFROM pedidos p JOIN catalogo_productos c ON p.sku = c.sku;',
      }],
      active: 'diagnostico-malo.sql',
      output: {
        cmd: 'Síntoma de monolito distribuido',
        lines: [
          '✘ Cambiar una columna en catalogo rompe pedidos en producción',
          '✘ Todos los equipos deben coordinar despliegues en el mismo release',
        ],
      },
    },
    {
      caption: 'Solución: cada servicio posee su esquema y se comunica solo por API HTTP o eventos de dominio versionados.',
      files: [{
        name: 'docs/diagnostico-antipatrones.md',
        code: '- Monolito distribuido -> desacoplar con contratos versionados y CI independiente.\n- Base de datos compartida -> Database per Service + proyección local por eventos.\n- Nano-servicios -> fusionar servicios que siempre cambian juntos.',
      }],
      active: 'docs/diagnostico-antipatrones.md',
      output: {
        cmd: 'Prueba de autonomía real',
        lines: ['OK: catalogo-service se despliega solo sin tocar pedidos ni pagos'],
      },
    },
  ],
};

export const MS14_STRANGLER_FIG: LiveCodeConfig = {
  title: 'Strangler Fig: migrar del monolito a catalogo-service sin caídas',
  steps: [
    {
      caption: 'Error típico: reescribir todo el monolito durante 10 meses ("Big Bang") y cambiar todo el tráfico en una sola noche.',
      files: [{
        name: 'big-bang-malo.txt',
        code: '# MAL: corte total sin rollback inmediato\nDNS api.aurora.com -> nuevo-sistema-sin-trafico-real (100 % de golpe)',
      }],
      active: 'big-bang-malo.txt',
      output: {
        cmd: 'Noche de salida a producción',
        lines: ['✘ Bugs de borde en producción y rollback de 4 horas con pérdida de ventas'],
      },
    },
    {
      caption: 'Solución: interceptar en gateway-service y migrar solo /api/v1/productos/** gradualmente (10 % -> 100 %) con rollback en segundos.',
      files: [{
        name: 'gateway-strangler.yml',
        code: 'spring:\n  cloud:\n    gateway:\n      routes:\n        - id: catalogo-nuevo-10pct\n          uri: http://catalogo-service:8081\n          predicates:\n            - Path=/api/v1/productos/**\n            - Weight=catalogo, 10\n        - id: monolito-legado-90pct\n          uri: http://monolito-legacy:9000\n          predicates:\n            - Path=/api/v1/productos/**\n            - Weight=catalogo, 90',
      }],
      active: 'gateway-strangler.yml',
      output: {
        cmd: 'Migración incremental activa',
        lines: [
          '10 % del tráfico de productos en catalogo-service (monitoreando 5xx y p99)',
          'Rollback instantáneo: cambiar Weight a 0 sin redesplegar',
        ],
      },
    },
  ],
};

export const MS14_COEXISTENCIA_CDC: LiveCodeConfig = {
  title: 'Coexistencia de datos: un solo dueño de escritura a la vez con CDC',
  steps: [
    {
      caption: 'Error típico: permitir escrituras simultáneas en el monolito y en el microservicio nuevo genera conflictos imposibles de reconciliar.',
      files: [{
        name: 'dual-master-malo.txt',
        code: '# MAL: dos dueños de escritura a la vez sobre el mismo SKU\nMonolito actualiza precio CAF-001 = 1500\ncatalogo-service actualiza precio CAF-001 = 1490 (carrera de escritura)',
      }],
      active: 'dual-master-malo.txt',
      output: {
        cmd: 'Estado de datos corrupto',
        lines: ['✘ Inconsistencia silenciosa entre bases de datos (split-brain)'],
      },
    },
    {
      caption: 'Solución: mantener un único dueño de escritura (primero el monolito + CDC hacia el nuevo, luego corte limpio al nuevo).',
      files: [{
        name: 'plan-corte-datos.txt',
        code: 'Fase 1: Monolito escribe -> Debezium CDC replica a catalogo-db (solo lectura)\nFase 2: Verificar 0 diferencias (shadow compare)\nFase 3: Corte de escritura -> catalogo-service pasa a ser el único dueño',
      }],
      active: 'plan-corte-datos.txt',
      output: {
        cmd: 'Verificación de paridad',
        lines: ['Shadow diff: 0 discrepancias en 50.000 productos -> corte seguro'],
      },
    },
  ],
};
