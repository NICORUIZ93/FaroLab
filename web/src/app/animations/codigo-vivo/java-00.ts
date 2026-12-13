import { LiveCodeConfig } from './codigo-vivo-model';

export const J00_PRIMER_SALUDO: LiveCodeConfig = {
  title: 'Java 25: de archivo mal nombrado a tu primer programa en pantalla',
  steps: [
    {
      caption: 'Error típico: llamar al archivo Saludo.java cuando la clase pública se llama Hola hace que el compilador javac lo rechace.',
      files: [{
        name: 'Saludo.java',
        code: 'public class Hola {\n    public static void main(String[] args) {\n        System.out.println("Hola, bienvenido a Tienda Aurora");\n    }\n}',
      }],
      active: 'Saludo.java',
      output: {
        cmd: 'javac Saludo.java',
        lines: [
          'Saludo.java:1: error: class Hola is public, should be declared in a file named Hola.java',
          '1 error',
        ],
      },
    },
    {
      caption: 'Solución: el nombre del archivo (Hola.java) coincide exactamente con el nombre de la clase pública (Hola), respetando mayúsculas.',
      files: [{
        name: 'Hola.java',
        code: 'public class Hola {\n    public static void main(String[] args) {\n        System.out.println("Hola, bienvenido a Tienda Aurora");\n    }\n}',
      }],
      active: 'Hola.java',
      output: {
        cmd: 'javac Hola.java && java Hola',
        lines: ['Hola, bienvenido a Tienda Aurora'],
      },
    },
  ],
};

export const J00_VARIABLES: LiveCodeConfig = {
  title: 'Variables con tipo explícito: evitar desbordamientos y mezclar tipos',
  steps: [
    {
      caption: 'Error típico: asignar un texto entre comillas a una variable entera (int) es detenido por Java antes de ejecutar.',
      files: [{
        name: 'VariablesMalo.java',
        code: 'public class VariablesMalo {\n    public static void main(String[] args) {\n        int cantidad = "3"; // MAL: texto dentro de int\n    }\n}',
      }],
      active: 'VariablesMalo.java',
      output: {
        cmd: 'javac VariablesMalo.java',
        lines: ['VariablesMalo.java:3: error: incompatible types: String cannot be converted to int'],
      },
    },
    {
      caption: 'Solución: usar el tipo adecuado para cada dato (String, int, long con sufijo L y boolean) y calcular el total exacto.',
      files: [{
        name: 'Variables.java',
        code: 'public class Variables {\n    public static void main(String[] args) {\n        String cliente = "Ana Gómez";\n        int cantidad = 3;\n        long precioCentavos = 1490L;\n        boolean envioGratis = cantidad >= 3;\n        long totalCentavos = cantidad * precioCentavos;\n        System.out.println(cliente + " compra " + cantidad + " uds.");\n        System.out.println("Total: " + totalCentavos + " centavos | Envío gratis: " + envioGratis);\n    }\n}',
      }],
      active: 'Variables.java',
      output: {
        cmd: 'javac Variables.java && java Variables',
        lines: [
          'Ana Gómez compra 3 uds.',
          'Total: 4470 centavos | Envío gratis: true',
        ],
      },
    },
  ],
};

export const J00_CENTAVOS_TEXTO: LiveCodeConfig = {
  title: 'Por qué nunca usar double para dinero y cómo comparar String con .equals()',
  steps: [
    {
      caption: 'Error típico: sumar 0.1 + 0.2 con double produce decimales binarios imprecisos (0.30000000000000004) y == falla con textos.',
      files: [{
        name: 'DineroMalo.java',
        code: 'double total = 0.1 + 0.2;\nSystem.out.println("Con double (impreciso): " + total);',
      }],
      active: 'DineroMalo.java',
      output: {
        cmd: 'java DineroMalo',
        lines: ['Con double (impreciso): 0.30000000000000004'],
      },
    },
    {
      caption: 'Solución: guardar dinero en centavos enteros (long) y limpiar/comparar texto con .trim().toUpperCase() y .equals().',
      files: [{
        name: 'DineroYTexto.java',
        code: 'public class DineroYTexto {\n    public static void main(String[] args) {\n        long bien = 10L + 20L;\n        String entrada = "  café  ";\n        String limpio = entrada.trim().toUpperCase();\n        System.out.println("Con centavos long (exacto): " + bien + " centavos");\n        System.out.println("Texto limpio: [" + limpio + "] | ¿Igual a CAFÉ?: " + limpio.equals("CAFÉ"));\n    }\n}',
      }],
      active: 'DineroYTexto.java',
      output: {
        cmd: 'javac DineroYTexto.java && java DineroYTexto',
        lines: [
          'Con centavos long (exacto): 30 centavos',
          'Texto limpio: [CAFÉ] | ¿Igual a CAFÉ?: true',
        ],
      },
    },
  ],
};

export const J00_DECISIONES: LiveCodeConfig = {
  title: 'Decisiones sin bugs: switch expresión con flechas (->) y guardas if',
  steps: [
    {
      caption: 'Error típico: en el switch clásico con ":" olvidar un break hace que se ejecute el caso siguiente por accidente (fall-through).',
      files: [{
        name: 'SwitchViejo.java',
        code: 'long envio = 0;\nswitch (zona) {\n    case "CENTRO": envio = 300L; // ¡faltó break!\n    case "SUR": envio = 500L; break;\n}',
      }],
      active: 'SwitchViejo.java',
      output: {
        cmd: 'Resultado erróneo para zona = "CENTRO"',
        lines: ['✘ envio termina valiendo 500L en lugar de 300L'],
      },
    },
    {
      caption: 'Solución: switch expresión con flechas (->) devuelve un valor directo, nunca hace fall-through y obliga a cubrir default.',
      files: [{
        name: 'Decisiones.java',
        code: 'public class Decisiones {\n    public static void main(String[] args) {\n        String zona = "SUR";\n        long subtotal = 4200L;\n        long envio = switch (zona) {\n            case "CENTRO" -> 300L;\n            case "NORTE", "SUR" -> 500L;\n            default -> 800L;\n        };\n        if (subtotal >= 5000L) envio = 0L;\n        System.out.println("Zona: " + zona + " | Envío: " + envio + " | Total: " + (subtotal + envio));\n    }\n}',
      }],
      active: 'Decisiones.java',
      output: {
        cmd: 'javac Decisiones.java && java Decisiones',
        lines: ['Zona: SUR | Envío: 500 | Total: 4700'],
      },
    },
  ],
};

export const J00_BUCLES_METODOS: LiveCodeConfig = {
  title: 'Bucles for-each y métodos pequeños reutilizables en Tienda Aurora',
  steps: [
    {
      caption: 'Dividimos el cotizador en 3 métodos con una sola responsabilidad: sumarCentavos, aplicarDescuento y formatearPesos.',
      files: [{
        name: 'BuclesYMetodos.java',
        code: 'public class BuclesYMetodos {\n    public static void main(String[] args) {\n        long[] precios = {1490L, 2500L, 990L};\n        long subtotal = sumarCentavos(precios);\n        long total = aplicarDescuento(subtotal, 10);\n        System.out.println("Subtotal: " + formatearPesos(subtotal));\n        System.out.println("Total con 10% dto: " + formatearPesos(total));\n    }\n\n    static long sumarCentavos(long[] valores) {\n        long suma = 0L;\n        for (long valor : valores) suma += valor;\n        return suma;\n    }\n\n    static long aplicarDescuento(long centavos, int porcentaje) {\n        return centavos - (centavos * porcentaje / 100);\n    }\n\n    static String formatearPesos(long centavos) {\n        return String.format("$%d.%02d", centavos / 100, centavos % 100);\n    }\n}',
      }],
      active: 'BuclesYMetodos.java',
      output: {
        cmd: 'javac BuclesYMetodos.java && java BuclesYMetodos',
        lines: [
          'Subtotal: $49.80',
          'Total con 10% dto: $44.82',
        ],
      },
    },
  ],
};

export const J00_ARREGLOS: LiveCodeConfig = {
  title: 'Arreglos seguros: índice fuera de rango y copia defensiva con Arrays.copyOf',
  steps: [
    {
      caption: 'Error típico: pedir el índice 2 en un arreglo de 2 elementos (índices válidos: 0 y 1) detiene el programa al instante.',
      files: [{
        name: 'IndiceMalo.java',
        code: 'public class IndiceMalo {\n    public static void main(String[] args) {\n        String[] items = {"Café", "Taza"};\n        System.out.println(items[2]);\n    }\n}',
      }],
      active: 'IndiceMalo.java',
      output: {
        cmd: 'javac IndiceMalo.java && java IndiceMalo',
        lines: [
          'Exception in thread "main" java.lang.ArrayIndexOutOfBoundsException: Index 2 out of bounds for length 2',
          '  at IndiceMalo.main(IndiceMalo.java:4)',
        ],
      },
    },
    {
      caption: 'Solución: recorrer siempre con índice < arreglo.length (o for-each) y duplicar con Arrays.copyOf para no mutar el original.',
      files: [{
        name: 'ArreglosSeguros.java',
        code: 'import java.util.Arrays;\n\npublic class ArreglosSeguros {\n    public static void main(String[] args) {\n        String[] originales = {"Café 500g", "Taza Pro", "Filtro V60"};\n        String[] copia = Arrays.copyOf(originales, originales.length);\n        copia[0] = "MODIFICADO";\n        System.out.println("Original intacto: " + Arrays.toString(originales));\n        System.out.println("Copia modificada: " + Arrays.toString(copia));\n    }\n}',
      }],
      active: 'ArreglosSeguros.java',
      output: {
        cmd: 'javac ArreglosSeguros.java && java ArreglosSeguros',
        lines: [
          'Original intacto: [Café 500g, Taza Pro, Filtro V60]',
          'Copia modificada: [MODIFICADO, Taza Pro, Filtro V60]',
        ],
      },
    },
  ],
};
