import { LiveCodeConfig } from './codigo-vivo-model';

export const MS13_FINOPS: LiveCodeConfig = {
  title: 'FinOps en reparto-ms: Right-Sizing y control del Observability Tax',
  steps: [
    {
      caption: 'Error típico: muestrear el 100 % de trazas (probability: 1.0) y pedir 4 vCPU por contenedor con 8 % de uso real dispara la factura.',
      files: [{
        name: 'values-caro.yaml',
        code: '# MAL en producción de alto tráfico:\nmanagement.tracing.sampling.probability: 1.0\nresources:\n  requests: { cpu: "4000m", memory: "4Gi" } # uso real: 250m',
      }],
      active: 'values-caro.yaml',
      output: {
        cmd: 'Factura mensual',
        lines: ['✘ Observability Tax > 35 % del costo de cómputo y 80 % de CPU ociosa'],
      },
    },
    {
      caption: 'Solución: Tail Sampling (100 % de errores/lentos + 5 % de tráfico sano) y Right-Sizing con MaxRAMPercentage en contenedores.',
      files: [{
        name: 'otel-tail-sampling.yaml',
        code: 'processors:\n  tail_sampling:\n    policies:\n      - name: errores-siempre\n        type: status_code\n        status_code: { status_codes: [ERROR] }\n      - name: lentos-siempre\n        type: latency\n        latency: { threshold_ms: 500 }\n      - name: trafico-sano-5pct\n        type: probabilistic\n        probabilistic: { sampling_percentage: 5 }',
      }],
      active: 'otel-tail-sampling.yaml',
      output: {
        cmd: 'Impacto FinOps medido',
        lines: [
          '100 % de errores y latencias > 500ms conservados',
          '-85 % en volumen de almacenamiento de trazas',
        ],
      },
    },
  ],
};
