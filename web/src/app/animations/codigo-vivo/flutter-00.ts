import { LiveCodeConfig } from './codigo-vivo-model';

export const FL00_HOLA_DART: LiveCodeConfig = {
  title: 'Flutter M0: tu primer programa Dart en 3 líneas (main y print)',
  steps: [
    {
      caption: 'Error típico: olvidar la función de entrada void main() o el punto y coma ; al final de print(...).',
      files: [{
        name: 'hola_roto.dart',
        code: "// ✘ Error: instrucciones sueltas fuera de main() y sin ';'\nprint('Hola, Tienda Aurora')",
      }],
      active: 'hola_roto.dart',
      output: {
        cmd: 'dart run hola_roto.dart',
        lines: ["Error: Expected a declaration, but got '('."],
      },
    },
    {
      caption: 'Solución: envolver la instrucción dentro de void main() y cerrar con punto y coma para ejecutar en menos de 1 segundo.',
      files: [{
        name: 'hola.dart',
        code: "// Puerta de entrada obligatoria: toda app Dart arranca ejecutando main()\nvoid main() {\n  print('Hola, Tienda Aurora');\n}",
      }],
      active: 'hola.dart',
      output: {
        cmd: 'dart run hola.dart',
        lines: ['Hola, Tienda Aurora'],
      },
    },
  ],
};

export const FL00_VARIABLES_FINAL: LiveCodeConfig = {
  title: 'Flutter M0: final vs const vs var y dinero exacto en centavos',
  steps: [
    {
      caption: 'Error típico: guardar precios en double genera errores de redondeo binario y declarar tasas fijas con var permite mutarlas.',
      files: [{
        name: 'precio_double.dart',
        code: '// ✘ double 0.1 + 0.2 produce imprecisión binaria en totales\nvar precio = 14.90;\nvar unidades = 3;\nprint(0.1 + 0.2);',
      }],
      active: 'precio_double.dart',
      output: {
        cmd: 'dart run precio_double.dart',
        lines: ['0.30000000000000004'],
      },
    },
    {
      caption: 'Solución: usar const para constantes de compilación, final para valores de un solo uso y enteros en centavos.',
      files: [{
        name: 'variables_aurora.dart',
        code: "const double tasaIva = 0.19;\n\nvoid main() {\n  // final impide reasignar; int en centavos garantiza exactitud financiera\n  final String tienda = 'Tienda Aurora';\n  final int precioCentavos = 1490;\n  var unidades = 2;\n  unidades = unidades + 1;\n  final int totalConIva = ((precioCentavos * unidades) * (1 + tasaIva)).round();\n  print('$tienda | totalConIva=$totalConIva');\n}",
      }],
      active: 'variables_aurora.dart',
      output: {
        cmd: 'dart run variables_aurora.dart',
        lines: ['Tienda Aurora | unidades=3 | subtotal=4470 | totalConIva=5319'],
      },
    },
  ],
};

export const FL00_COLECCIONES_FUNCIONES: LiveCodeConfig = {
  title: 'Flutter M0: List, Map y funciones con parámetros nombrados (required)',
  steps: [
    {
      caption: 'Error típico: pasar varios int/String posicionales sin etiqueta hace fácil intercambiar precio por unidades.',
      files: [{
        name: 'posicional_confuso.dart',
        code: "// ✘ ¿Cuál número es el precio y cuál la cantidad?\nString linea(String sku, int a, int b) => '$sku x$b -> $a';\nfinal out = linea('CAF-001', 2, 1490);",
      }],
      active: 'posicional_confuso.dart',
      output: {
        cmd: 'dart run posicional_confuso.dart',
        lines: ['CAF-001 x1490 -> 2  (argumentos invertidos en silencio)'],
      },
    },
    {
      caption: 'Solución: usar llaves {required ...} como hacen todos los widgets de Flutter para volver autoexplicativa cada llamada.',
      files: [{
        name: 'catalogo_basico.dart',
        code: "String formatearLinea({required String sku, required int centavos, int unidades = 1}) {\n  final totalDolares = ((centavos * unidades) / 100).toStringAsFixed(2);\n  return '$sku x$unidades -> \\$$totalDolares';\n}\n\nvoid main() {\n  final precios = {'CAF-001': 1490, 'PAN-002': 850};\n  print(formatearLinea(sku: 'CAF-001', centavos: precios['CAF-001'] ?? 0, unidades: 2));\n}",
      }],
      active: 'catalogo_basico.dart',
      output: {
        cmd: 'dart run catalogo_basico.dart',
        lines: ['CAF-001 x2 -> $29.80', 'PAN-002 x2 -> $17.00', 'TEE-003 x2 -> $22.40'],
      },
    },
  ],
};

export const FL00_NULL_SAFETY: LiveCodeConfig = {
  title: 'Flutter M0: Null Safety seguro (?, ??, ?.) frente al operador !',
  steps: [
    {
      caption: 'Error típico: usar el operador ! sobre una variable nula (cuponAplicado!) rompe la aplicación en tiempo de ejecución.',
      files: [{
        name: 'null_safety_crash.dart',
        code: "// ✘ ! promete al compilador que nunca será null y revienta al ejecutarse\nString? cuponAplicado;\nprint(cuponAplicado!.toUpperCase());",
      }],
      active: 'null_safety_crash.dart',
      output: {
        cmd: 'dart run null_safety.dart --forzar-crash',
        lines: ['Unhandled exception:', 'Null check operator used on a null value'],
      },
    },
    {
      caption: 'Solución: encadenar ?. con ?? para transformar solo si hay dato y ofrecer un valor por defecto limpio.',
      files: [{
        name: 'null_safety.dart',
        code: "void main() {\n  String? cuponAplicado;\n  // ?. evita crash si es null; ?? entrega un respaldo legible\n  final String textoSeguro = cuponAplicado?.toUpperCase() ?? 'SIN_CUPON';\n  cuponAplicado = 'aurora10';\n  print('Estado inicial: $textoSeguro');\n  print('Estado con cupón: ${cuponAplicado.toUpperCase()}');\n}",
      }],
      active: 'null_safety.dart',
      output: {
        cmd: 'dart run null_safety.dart',
        lines: ['Estado inicial: SIN_CUPON', 'Estado con cupón: AURORA10'],
      },
    },
  ],
};
