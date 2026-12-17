import { LiveCodeConfig } from './codigo-vivo-model';

export const FL01_CONST_COPYWITH: LiveCodeConfig = {
  title: 'Flutter M1: clases inmutables, constructor const y copyWith',
  steps: [
    {
      caption: 'Error típico: declarar campos mutables sin final impide usar const y permite alterar un producto compartido en toda la UI.',
      files: [{
        name: 'producto_mutable.dart',
        code: '// ✘ Campo sin final: rompe constructor const y produce efectos secundarios al mutar\nclass Producto {\n  String sku;\n  int precioCentavos;\n  const Producto(this.sku, this.precioCentavos);\n}',
      }],
      active: 'producto_mutable.dart',
      output: {
        cmd: 'dart run producto_mutable.dart',
        lines: ["Error: Can't define a const constructor for a class with non-final fields."],
      },
    },
    {
      caption: 'Solución: campos final + constructor const + método copyWith para crear copias actualizadas sin mutar la original.',
      files: [{
        name: 'modelo_producto.dart',
        code: "class Producto {\n  final String sku;\n  final String nombre;\n  final int precioCentavos;\n  const Producto({required this.sku, required this.nombre, required this.precioCentavos});\n\n  // copyWith devuelve una nueva copia cambiando solo los campos enviados\n  Producto copyWith({String? nombre, int? precioCentavos}) => Producto(\n    sku: sku,\n    nombre: nombre ?? this.nombre,\n    precioCentavos: precioCentavos ?? this.precioCentavos,\n  );\n}",
      }],
      active: 'modelo_producto.dart',
      output: {
        cmd: 'dart run modelo_producto.dart',
        lines: [
          'Original: CAF-001 (1490 ctv)',
          'Rebajado: CAF-001 (1290 ctv)',
          'Son la misma referencia: false',
        ],
      },
    },
  ],
};

export const FL01_SEALED_SWITCH: LiveCodeConfig = {
  title: 'Flutter M1: sealed class y switch exhaustivo en Dart 3',
  steps: [
    {
      caption: 'Error típico: modelar la pantalla con booleanos sueltos (cargando + hayError + datos) genera estados imposibles combinados.',
      files: [{
        name: 'booleanos_sueltos.dart',
        code: '// ✘ 3 booleanos = 8 combinaciones; puedes mostrar spinner y error a la vez\nbool cargando = true;\nbool hayError = true;\nList<String>? items;',
      }],
      active: 'booleanos_sueltos.dart',
      output: {
        cmd: 'Estado inconsistente en pantalla',
        lines: ['✘ cargando=true y hayError=true simultáneamente'],
      },
    },
    {
      caption: 'Solución: sealed class obliga al compilador a verificar cada variante en un switch exhaustivo sin necesidad de default.',
      files: [{
        name: 'estados_sellados.dart',
        code: "sealed class EstadoCatalogo { const EstadoCatalogo(); }\nfinal class Cargando extends EstadoCatalogo { const Cargando(); }\nfinal class Listo extends EstadoCatalogo {\n  final List<String> productos;\n  const Listo(this.productos);\n}\nfinal class Fallo extends EstadoCatalogo {\n  final String motivo;\n  const Fallo(this.motivo);\n}\n\nString describirEstado(EstadoCatalogo e) => switch (e) {\n  Cargando() => 'Cargando catálogo...',\n  Listo(:final productos) => 'Catálogo listo (${productos.length} productos)',\n  Fallo(:final motivo) => 'Error al cargar: $motivo',\n};",
      }],
      active: 'estados_sellados.dart',
      output: {
        cmd: 'dart run estados_sellados.dart',
        lines: [
          'Cargando catálogo...',
          'Catálogo listo (2 productos)',
          'Error al cargar: Sin conexión con aurora-api',
        ],
      },
    },
  ],
};

export const FL01_FUTURE_ASYNC: LiveCodeConfig = {
  title: 'Flutter M1: Future, async/await y manejo real de errores con try/catch',
  steps: [
    {
      caption: 'Error típico: olvidar await sobre un Future<List<String>> imprime "Instance of Future" en lugar de los datos.',
      files: [{
        name: 'sin_await.dart',
        code: "// ✘ Sin await obtienes la promesa pendiente, no la lista de SKUs\nvoid main() {\n  final items = consultarCatalogo();\n  print('Recibido: $items');\n}",
      }],
      active: 'sin_await.dart',
      output: {
        cmd: 'dart run sin_await.dart',
        lines: ["Recibido: Instance of 'Future<List<String>>'"],
      },
    },
    {
      caption: 'Solución: marcar main como async, esperar con await sin bloquear el hilo UI y capturar errores de red con try/catch.',
      files: [{
        name: 'catalogo_async.dart',
        code: "Future<void> main() async {\n  try {\n    final items = await consultarCatalogo();\n    print('2. Recibidos ${items.length} SKUs: ${items.join(', ')}');\n  } catch (error) {\n    print('Error capturado: $error');\n  }\n}",
      }],
      active: 'catalogo_async.dart',
      output: {
        cmd: 'dart run catalogo_async.dart',
        lines: [
          '1. Solicitando catálogo sin bloquear UI...',
          '2. Recibidos 3 SKUs: CAF-001, PAN-002, TEE-003',
          '3. Respaldo activado tras fallo controlado -> Exception: Timeout de 5000 ms al conectar con /api/catalogo',
        ],
      },
    },
  ],
};

export const FL01_PRIMERA_APP_SCAFFOLD: LiveCodeConfig = {
  title: 'Flutter M1: MaterialApp + Scaffold con material_ui (Flutter 3.50)',
  steps: [
    {
      caption: 'Error típico: pasar un Text directo a runApp() sin MaterialApp ni Directionality lanza error rojo de contexto.',
      files: [{
        name: 'main_sin_material.dart',
        code: "// ✘ Falta Directionality / MediaQuery / tema de Material\nimport 'package:material_ui/material_ui.dart';\nvoid main() => runApp(const Text('Tienda Aurora'));",
      }],
      active: 'main_sin_material.dart',
      output: {
        cmd: 'flutter test',
        lines: ['══╡ EXCEPTION CAUGHT BY WIDGETS LIBRARY: No Directionality widget found.'],
      },
    },
    {
      caption: 'Solución: envolver la aplicación en MaterialApp (material_ui en Flutter 3.50) y estructurar cada pantalla con Scaffold.',
      files: [{
        name: 'main.dart',
        code: "import 'package:material_ui/material_ui.dart';\n\nvoid main() {\n  // MaterialApp aporta navegación, idioma, MediaQuery y tema Material 3\n  runApp(const AuroraApp());\n}\n\nclass AuroraApp extends StatefulWidget {\n  const AuroraApp({super.key});\n  @override\n  State<AuroraApp> createState() => _AuroraAppState();\n}",
      }],
      active: 'main.dart',
      captura: '/capturas/flutter/m01/catalogo.png',
      output: {
        cmd: 'flutter analyze && flutter test',
        lines: ['No issues found!', '✔ M1: AuroraApp renderiza MaterialApp, AppBar y catálogo inicial'],
      },
    },
  ],
};
