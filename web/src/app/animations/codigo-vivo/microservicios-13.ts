import { LiveCodeConfig } from './codigo-vivo-model';

export const MS13_ARCHUNIT: LiveCodeConfig = {
  title: 'Fitness Functions con ArchUnit 1.4.1 en Java 25 (reparto-ms)',
  steps: [
    {
      caption: 'Error típico en Java 25: usar archunit-junit5:1.4.0 o anterior falla al leer bytecode class version 69 (Java 25).',
      files: [{
        name: 'build.gradle.kts',
        code: '// MAL en Java 25: ASM antiguo no soporta major version 69\ntestImplementation("com.tngtech.archunit:archunit-junit5:1.4.0")',
      }],
      active: 'build.gradle.kts',
      output: {
        cmd: './gradlew test',
        lines: ['✘ IllegalArgumentException: Unsupported class file major version 69'],
      },
    },
    {
      caption: 'Solución: usar archunit-junit5:1.4.1+ y verificar que ..domain.. jamás importe ..web.. ni org.springframework.web..',
      files: [{
        name: 'ArchitectureFitnessTest.java',
        code: '@AnalyzeClasses(packages = "co.reparto.pedidos")\nclass ArchitectureFitnessTest {\n    @ArchTest\n    static final ArchRule dominioSinDependenciasWeb =\n            noClasses().that().resideInAPackage("..domain..")\n                    .should().dependOnClassesThat()\n                    .resideInAnyPackage("..web..", "org.springframework.web..");\n}',
      }],
      active: 'ArchitectureFitnessTest.java',
      output: {
        cmd: './gradlew test',
        lines: ['ArchitectureFitnessTest > dominioSinDependenciasWeb PASSED', 'BUILD SUCCESSFUL in 8s'],
      },
    },
  ],
};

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
