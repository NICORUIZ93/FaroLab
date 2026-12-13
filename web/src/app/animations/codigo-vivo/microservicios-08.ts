import { LiveCodeConfig } from './codigo-vivo-model';

export const MS08_TRACING: LiveCodeConfig = {
  title: 'Trazas distribuidas: por qué usar RestClient.Builder y traceparent W3C',
  steps: [
    {
      caption: 'Error típico: instanciar RestClient.create() a mano omite la instrumentación de Spring y rompe el traceId entre servicios.',
      files: [{
        name: 'CatalogoClienteMalo.java',
        code: '// MAL: RestClient.create() NO lleva el interceptor de Micrometer Tracing\nRestClient client = RestClient.create("http://localhost:8081");\nclient.get().uri("/api/v1/productos/CAF-001").retrieve().body(String.class);',
      }],
      active: 'CatalogoClienteMalo.java',
      output: {
        cmd: 'Logs en pedidos y catalogo',
        lines: [
          'pedidos-service  [traceId=64f1c9a, span=1] Llamando a catalogo',
          '✘ catalogo-service [traceId=99aa21f, span=1] traceId distinto (traza rota)',
        ],
      },
    },
    {
      caption: 'Solución pieza 1: inyectar RestClient.Builder propagará automáticamente la cabecera W3C traceparent.',
      files: [{
        name: 'CatalogoClienteConfig.java',
        code: '@Bean\nRestClient catalogoClient(RestClient.Builder builder) {\n    return builder.baseUrl("http://localhost:8081").build();\n}',
      }],
      active: 'CatalogoClienteConfig.java',
      output: {
        cmd: 'Cabecera HTTP enviada automáticamente',
        lines: ['traceparent: 00-64f1c9a0b3e14d28a91c0e4f7b2a1d88-9a2b1c4d5e6f7a8b-01'],
      },
    },
    {
      caption: 'Solución pieza 2: incluir %X{traceId:-} y %X{spanId:-} en los logs correlaciona cada salto al instante.',
      files: [{
        name: 'application-observabilidad.yml',
        code: 'management:\n  tracing:\n    sampling:\n      probability: 1.0\n  otlp:\n    tracing:\n      endpoint: http://localhost:4318/v1/traces\nlogging:\n  pattern:\n    level: "%5p [${spring.application.name:},%X{traceId:-},%X{spanId:-}]"',
      }],
      active: 'application-observabilidad.yml',
      output: {
        cmd: 'Logs correlacionados',
        lines: [
          'INFO [pedidos-service,64f1c9a,9a2b1c] Consultando CAF-001',
          'INFO [catalogo-service,64f1c9a,4d5e6f] Producto encontrado en 14ms',
        ],
      },
    },
  ],
};

export const MS08_RED_METRICS: LiveCodeConfig = {
  title: 'Métricas RED: por qué el promedio engaña y cómo medir p95/p99',
  steps: [
    {
      caption: 'Error típico: mirar solo la latencia promedio oculta que el 1 % de usuarios espera más de 4 segundos.',
      files: [{
        name: 'promql-malo.txt',
        code: '# MAL: el promedio diluye los picos graves de latencia\nrate(http_server_requests_seconds_sum[5m])\n  / rate(http_server_requests_seconds_count[5m])',
      }],
      active: 'promql-malo.txt',
      output: {
        cmd: 'Resultado engañoso',
        lines: [
          'Promedio: 0.085s (parece verde)',
          '✘ Realidad en p99: 4.20s (clientes abandonando el checkout)',
        ],
      },
    },
    {
      caption: 'Solución: activar percentiles-histogram en Micrometer y calcular histogram_quantile(0.99, ...) en Prometheus.',
      files: [{
        name: 'application.yml',
        code: 'management:\n  endpoints:\n    web:\n      exposure:\n        include: health,prometheus\n  metrics:\n    tags:\n      application: ${spring.application.name}\n    distribution:\n      percentiles-histogram:\n        http.server.requests: true',
      }],
      active: 'application.yml',
      output: {
        cmd: 'curl -s http://localhost:8082/actuator/prometheus | grep http_server_requests_seconds_bucket | head -n 3',
        lines: [
          'http_server_requests_seconds_bucket{application="pedidos-service",le="0.1"} 412.0',
          'http_server_requests_seconds_bucket{application="pedidos-service",le="0.5"} 428.0',
          'http_server_requests_seconds_bucket{application="pedidos-service",le="+Inf"} 430.0',
        ],
      },
    },
  ],
};

export const MS08_LOGS_SLO: LiveCodeConfig = {
  title: 'Logs JSON estructurados y alertas por SLO sin fatiga',
  steps: [
    {
      caption: 'Error típico: alertas por picos breves de CPU despiertan a guardia aunque ningún usuario sufra errores ni lentitud.',
      files: [{
        name: 'alerta-mala.yml',
        code: '# MAL: genera ruido en cada Garbage Collection o despliegue\nalert: HighCpu\nexpr: process_cpu_usage > 0.80\nfor: 1m',
      }],
      active: 'alerta-mala.yml',
      output: {
        cmd: 'Resultado operativo',
        lines: ['✘ 14 alertas falsas de madrugada con 0 % de errores HTTP 5xx'],
      },
    },
    {
      caption: 'Solución: logs JSON nativos de Spring Boot + alerta basada en síntoma real de usuario (tasa 5xx > 1 % o p99 > 500ms).',
      files: [{
        name: 'application.yml',
        code: 'logging:\n  structured:\n    format:\n      console: ecs',
      }],
      active: 'application.yml',
      output: {
        cmd: 'Salida JSON estructurada en consola',
        lines: [
          '{"@timestamp":"2026-12-13T05:00:01Z","log.level":"INFO","service.name":"pedidos-service","trace.id":"64f1c9a","message":"Pedido 101 creado"}',
        ],
      },
    },
  ],
};
