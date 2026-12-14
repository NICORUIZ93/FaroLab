import { LiveCodeConfig } from './codigo-vivo-model';

export const J12_BUILDER_INVARIANTES: LiveCodeConfig = {
  title: 'Java 25 + Patrones: Builder fluido con validación de invariantes en build()',
  steps: [
    {
      caption: 'Error típico: constructores telescópicos con 4 enteros seguidos o un Builder que no valida en build() dejan pasar timeoutMs=-100.',
      files: [{
        name: 'BuilderSinValidar.java',
        code: '// ✘ Permite construir objetos inválidos en memoria\nConfiguracionEnvio.builder("Bogotá").timeoutMs(-100).build();',
      }],
      active: 'BuilderSinValidar.java',
      output: {
        cmd: 'Ejecución posterior en red',
        lines: ['✘ IllegalArgumentException tardío al usar HttpClient o comportamiento errático'],
      },
    },
    {
      caption: 'Solución: centralizar todas las reglas de consistencia dentro de build() antes de invocar el constructor privado.',
      files: [{
        name: 'DemoPatronesAurora.java',
        code: 'public ConfiguracionEnvio build() {\n    if (destino == null || destino.isBlank()) throw new IllegalStateException("El destino es obligatorio");\n    if (timeoutMs <= 0) throw new IllegalStateException("timeoutMs debe ser > 0, recibido=" + timeoutMs);\n    return new ConfiguracionEnvio(this);\n}',
      }],
      active: 'DemoPatronesAurora.java',
      output: {
        cmd: 'javac DemoPatronesAurora.java && java DemoPatronesAurora',
        lines: [
          'Invariante rechazada en build(): timeoutMs debe ser > 0, recibido=-100',
          'Builder válido: ConfiguracionEnvio[destino=Bogotá, timeoutMs=800, reintentos=3]',
        ],
      },
    },
  ],
};

export const J12_STRATEGY_FACTORY: LiveCodeConfig = {
  title: 'Java 25 + Patrones: Strategy y Factory idiomáticos con Map y lambdas',
  steps: [
    {
      caption: 'Error típico: crear 5 archivos/clases ceremoniales o una cadena creciente de if/else cada vez que marketing agrega un descuento.',
      files: [{
        name: 'DescuentoIfElse.java',
        code: '// ✘ Lógica de tarifas acoplada a un switch gigante difícil de extender\nif ("VIP".equals(nivel)) return Math.round(m * 0.85);\nelse if ("MAYORISTA".equals(nivel)) return Math.round(m * 0.75);',
      }],
      active: 'DescuentoIfElse.java',
      output: {
        cmd: 'Extensibilidad de negocio',
        lines: ['✘ Cada nueva campaña obliga a abrir y tocar la función central'],
      },
    },
    {
      caption: 'Solución: registrar estrategias en un Map<String, UnaryOperator<Long>> inmutable con fallback seguro.',
      files: [{
        name: 'DemoPatronesAurora.java',
        code: 'Map<String, UnaryOperator<Long>> estrategias = Map.of(\n        "ESTANDAR", m -> m,\n        "VIP", m -> Math.round(m * 0.85),\n        "MAYORISTA", m -> Math.round(m * 0.75)\n);\nlong trasEstrategia = estrategias.getOrDefault("VIP", estrategias.get("ESTANDAR")).apply(1495L);',
      }],
      active: 'DemoPatronesAurora.java',
      output: {
        cmd: 'java DemoPatronesAurora',
        lines: ['Strategy VIP sobre 1495: 1271'],
      },
    },
  ],
};

export const J12_DECORATOR: LiveCodeConfig = {
  title: 'Java 25 + Patrones: Decorator componible sobre CotizadorPrecio',
  steps: [
    {
      caption: 'Error típico: usar herencia para combinar características crea explosión de clases (CotizadorConAuditoriaYRedondeo, etc.).',
      files: [{
        name: 'HerenciaRigida.java',
        code: '// ✘ Explosión combinatoria de subclases por cada mezcla\nclass CotizadorConRedondeoYAuditoria extends CotizadorConRedondeo { ... }',
      }],
      active: 'HerenciaRigida.java',
      output: {
        cmd: 'Mantenimiento de combinaciones',
        lines: ['✘ 3 preocupaciones transversales generan hasta 6 o más subclases rígidas'],
      },
    },
    {
      caption: 'Solución: implementar la misma interfaz CotizadorPrecio envolviendo otra instancia recibida por constructor.',
      files: [{
        name: 'DemoPatronesAurora.java',
        code: 'CotizadorPrecio cadena = new CotizadorConAuditoria(\n        new CotizadorConRedondeo(CotizadorPrecio.base())\n);\ncadena.calcularConIva(1271L);',
      }],
      active: 'DemoPatronesAurora.java',
      output: {
        cmd: 'java DemoPatronesAurora',
        lines: [
          '[AUDITORIA] entrada=1271 -> salida=1270',
          'Decorator con IVA: 1511',
        ],
      },
    },
  ],
};

export const J12_SUPERFICIE_PUBLICA: LiveCodeConfig = {
  title: 'Java 25 + Diseño: minimizar superficie pública con clases package-private',
  steps: [
    {
      caption: 'Error típico: marcar toda clase como public permite que consumidores externos dependan de tus detalles internos y luego no puedas refactorizar.',
      files: [{
        name: 'ImplementacionExpuesta.java',
        code: '// ✘ Al hacerla public, clientes externos llaman new CotizadorBase() directamente\npublic class CotizadorBase implements CotizadorPrecio { ... }',
      }],
      active: 'ImplementacionExpuesta.java',
      output: {
        cmd: 'Refactorización interna futura',
        lines: ['✘ Cambiar el constructor o nombre de CotizadorBase rompe compilaciones ajenas'],
      },
    },
    {
      caption: 'Solución: declarar la implementación sin public (package-private) y exponer solo la fábrica estática en la interfaz pública.',
      files: [{
        name: 'DemoPatronesAurora.java',
        code: 'public interface CotizadorPrecio {\n    long calcular(long montoCentavos);\n    static CotizadorPrecio base() { return new CotizadorBase(); }\n}\nstatic final class CotizadorBase implements CotizadorPrecio { ... }',
      }],
      active: 'DemoPatronesAurora.java',
      output: {
        cmd: 'Contrato público limpio',
        lines: ['✔ El cliente solo acopla contra CotizadorPrecio.base()'],
      },
    },
  ],
};

export const J12_EVOLUCION_API: LiveCodeConfig = {
  title: 'Java 25 + Diseño: evolucionar APIs sin romper con default methods y @Deprecated',
  steps: [
    {
      caption: 'Error típico: añadir un método abstracto nuevo a una interfaz pública existente rompe inmediatamente a todas las clases que la implementan.',
      files: [{
        name: 'InterfazRota.java',
        code: 'public interface CotizadorPrecio {\n    long calcular(long montoCentavos);\n    long calcularConIva(long montoCentavos); // ✘ Rompe CotizadorBase y mocks existentes\n}',
      }],
      active: 'InterfazRota.java',
      output: {
        cmd: 'javac DemoPatronesAurora.java',
        lines: ['✘ error: CotizadorConRedondeo is not abstract and does not override abstract method calcularConIva(long)'],
      },
    },
    {
      caption: 'Solución: proporcionar implementación por defecto con default y avisar retiro gradual con @Deprecated(since = "2.0", forRemoval = true).',
      files: [{
        name: 'DemoPatronesAurora.java',
        code: '@Deprecated(since = "2.0", forRemoval = true)\ndefault double calcularPesos(long montoCentavos) { return calcular(montoCentavos) / 100.0; }\n\ndefault long calcularConIva(long montoCentavos) { return Math.round(calcular(montoCentavos) * 1.19); }',
      }],
      active: 'DemoPatronesAurora.java',
      output: {
        cmd: 'java DemoPatronesAurora',
        lines: ['✔ Todos los decoradores compilan sin cambios y Decorator con IVA: 1511'],
      },
    },
  ],
};
