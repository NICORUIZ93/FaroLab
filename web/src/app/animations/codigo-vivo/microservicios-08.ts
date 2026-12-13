import { LiveCodeConfig } from './codigo-vivo-model';

export const MS08_DONDE_ESTAMOS: LiveCodeConfig = {
  title: 'Observabilidad en reparto-ms: el punto de partida',
  steps: [
    {
      caption: 'Error típico: revisar archivos .log locales por separado en gateway-service, pedidos-service y conductores-service sin un ID común.',
      files: [{
        name: 'diagnostico-ciego.txt',
        code: 'gateway-service:     "200 OK en 2850ms"\npedidos-service:     "Pedido creado en 45ms"\nconductores-service: "Conductor consultado en 18ms"\n# ¿Dónde se perdieron los otros 2.787 ms?',
      }],
      active: 'diagnostico-ciego.txt',
      output: {
        cmd: 'Incidente en producción',
        lines: ['✘ Cada equipo ve su servicio rápido y nadie encuentra el cuello de botella'],
      },
    },
    {
      caption: 'Solución: unir los 3 pilares en reparto-ms — trazas (traceparent W3C), métricas RED/negocio con Micrometer y logs ECS JSON.',
      files: [{
        name: 'pedidos-service/build.gradle.kts',
        code: 'dependencies {\n    implementation("org.springframework.boot:spring-boot-starter-webmvc")\n    implementation("org.springframework.boot:spring-boot-starter-actuator")\n    testImplementation("org.springframework.boot:spring-boot-starter-actuator-test")\n}',
      }],
      active: 'pedidos-service/build.gradle.kts',
      output: {
        cmd: './gradlew test',
        lines: [
          'ObservabilidadTest > registraMetricaConCardinalidadAcotadaYExponeActuator() PASSED',
          'BUILD SUCCESSFUL in 6s',
        ],
      },
    },
  ],
};

export const MS08_TRACING: LiveCodeConfig = {
  title: 'Trazas distribuidas: RestClient.Builder y cabecera W3C traceparent',
  steps: [
    {
      caption: 'Error típico: instanciar RestClient.create() a mano omite la instrumentación de Spring y rompe el traceId entre pedidos-service y conductores-service.',
      files: [{
        name: 'ConductoresClienteMalo.java',
        code: '// MAL: RestClient.create() NO lleva el interceptor de Micrometer Tracing\nRestClient client = RestClient.create("http://localhost:8081");\nclient.get().uri("/conductores/1").retrieve().body(String.class);',
      }],
      active: 'ConductoresClienteMalo.java',
      output: {
        cmd: 'Logs en pedidos y conductores',
        lines: [
          'pedidos-service     [traceId=64f1c9a, span=1] Consultando conductor',
          '✘ conductores-service [traceId=99aa21f, span=1] traceId distinto (traza rota)',
        ],
      },
    },
    {
      caption: 'Solución: inyectar RestClient.Builder propagará automáticamente la cabecera W3C traceparent y correlacionará los logs.',
      files: [{
        name: 'application-observabilidad.yml',
        code: 'management:\n  tracing:\n    sampling:\n      probability: 1.0\n  otlp:\n    tracing:\n      endpoint: http://localhost:4318/v1/traces\nlogging:\n  pattern:\n    level: "%5p [${spring.application.name:},%X{traceId:-},%X{spanId:-}]"',
      }],
      active: 'application-observabilidad.yml',
      output: {
        cmd: 'Logs correlacionados en reparto-ms',
        lines: [
          'INFO [pedidos-service,64f1c9a,9a2b1c] Asignando conductor al pedido 101',
          'INFO [conductores-service,64f1c9a,4d5e6f] Conductor Carlos disponible en 14ms',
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
          '✘ Realidad en p99: 4.20s (clientes abandonando el pedido)',
        ],
      },
    },
    {
      caption: 'Solución: activar percentiles-histogram en Micrometer y exponer solo health y prometheus en Actuator.',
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

export const MS08_METRICAS_NEGOCIO: LiveCodeConfig = {
  title: 'Métricas de negocio con MeterRegistry y cardinalidad acotada',
  steps: [
    {
      caption: 'Error típico: poner pedidoId o email como tag de Prometheus crea millones de series temporales y tumba el servidor de métricas por OOM.',
      files: [{
        name: 'MetricaPeligrosa.java',
        code: '// MAL: cada pedido crea una serie nueva en RAM para siempre\nCounter.builder("reparto.pedidos.creados")\n    .tag("pedido_id", String.valueOf(pedidoId))\n    .register(registry).increment();',
      }],
      active: 'MetricaPeligrosa.java',
      output: {
        cmd: 'Impacto en Prometheus',
        lines: ['✘ 1.000.000 pedidos = 1.000.000 series activas -> OutOfMemoryError'],
      },
    },
    {
      caption: 'Solución: acotar los tags a un conjunto pequeño y conocido (NORTE, CENTRO, SUR, OTRA) y verificarlo con ObservabilidadTest.',
      files: [{
        name: 'MetricasPedidosService.java',
        code: 'private static final Set<String> ZONAS_PERMITIDAS = Set.of("NORTE", "CENTRO", "SUR");\n\npublic void registrarPedidoCreado(String zona) {\n    String zonaSegura = ZONAS_PERMITIDAS.contains(zona) ? zona : "OTRA";\n    Counter.builder("reparto.pedidos.creados")\n            .tag("zona", zonaSegura)\n            .register(registry)\n            .increment();\n}',
      }],
      active: 'MetricasPedidosService.java',
      output: {
        cmd: './gradlew test --tests co.reparto.pedidos.ObservabilidadTest',
        lines: [
          'ObservabilidadTest > registraMetricaConCardinalidadAcotadaYExponeActuator() PASSED',
          'Máximo 4 series en memoria sin importar cuántos millones de pedidos existan',
        ],
      },
    },
  ],
};

export const MS08_LOGS_SLO: LiveCodeConfig = {
  title: 'Logs JSON estructurados (ECS) y alertas por SLO sin fatiga',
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
      caption: 'Solución: activar logging.structured.format.console: ecs en Spring Boot y alertar solo ante síntomas de SLO (5xx > 1 % o p99 > 500 ms).',
      files: [{
        name: 'application.yml',
        code: 'logging:\n  structured:\n    format:\n      console: ecs',
      }],
      active: 'application.yml',
      output: {
        cmd: 'Salida JSON estructurada en consola',
        lines: [
          '{"@timestamp":"2026-12-13T09:50:01Z","log.level":"INFO","service.name":"pedidos-service","trace.id":"64f1c9a","message":"Pedido 101 creado"}',
        ],
      },
    },
  ],
};

export const MS08_ERROR_CARDINALIDAD: LiveCodeConfig = {
  title: 'El error más común: RestClient.create() y tags sin límite en métricas',
  steps: [
    {
      caption: 'Error típico: exponer include: "*" en Actuator publica env y heapdump hacia la red y filtrar texto libre a tags rompe Prometheus.',
      files: [{
        name: 'ActuatorPeligroso.yml',
        code: '# MAL: expone secretos de entorno y dumps de memoria\nmanagement:\n  endpoints:\n    web:\n      exposure:\n        include: "*"',
      }],
      active: 'ActuatorPeligroso.yml',
      output: {
        cmd: 'Auditoría de seguridad',
        lines: ['✘ /actuator/heapdump permite descargar contraseñas y tokens de la RAM'],
      },
    },
    {
      caption: 'Solución: exponer únicamente health y prometheus/metrics en red interna, usar RestClient.Builder y acotar tags con whitelist.',
      files: [{
        name: 'ObservabilidadTest.java',
        code: '@Test\nvoid registraMetricaConCardinalidadAcotadaYExponeActuator() throws Exception {\n    mockMvc.perform(post("/pedidos?zona=NORTE")).andExpect(status().isOk());\n    mockMvc.perform(post("/pedidos?zona=ZONA-LIBRE-9999")).andExpect(status().isOk());\n    assertThat(registry.get("reparto.pedidos.creados").tag("zona", "OTRA").counter().count()).isEqualTo(1.0);\n}',
      }],
      active: 'ObservabilidadTest.java',
      output: {
        cmd: './gradlew test',
        lines: ['ObservabilidadTest > registraMetricaConCardinalidadAcotadaYExponeActuator() PASSED', 'BUILD SUCCESSFUL in 6s'],
      },
    },
  ],
};
