import { LiveCodeConfig } from './codigo-vivo-model';

export const FL13_FREEZED_INMUTABLE: LiveCodeConfig = {
  title: 'Flutter M13: inmutabilidad, copyWith e igualdad estructural estilo freezed',
  steps: [
    {
      caption: 'Error típico: agregar un campo nuevo pero olvidarlo en operator == impide que Riverpod detecte cambios en la UI.',
      files: [{
        name: 'igualdad_incompleta.dart',
        code: '// ✘ Si cambia precioCentavos pero == solo compara sku, Riverpod ignora el nuevo precio\n@override\nbool operator ==(Object other) => other is ProductoModelo && sku == other.sku;',
      }],
      active: 'igualdad_incompleta.dart',
      output: {
        cmd: 'Actualización de precio 1490 → 1590',
        lines: ['✘ Selector Riverpod reporta igualdad: UI muestra precio viejo'],
      },
    },
    {
      caption: 'Solución: generar (o implementar con @freezed) copyWith, operator == y Object.hash cubriendo todos los campos inmutables.',
      files: [{
        name: 'producto_modelo.dart',
        code: 'ProductoModelo copyWith({String? nombre, int? precioCentavos, bool? disponible}) => ProductoModelo(\n  sku: sku,\n  nombre: nombre ?? this.nombre,\n  precioCentavos: precioCentavos ?? this.precioCentavos,\n  disponible: disponible ?? this.disponible,\n);\n@override\nbool operator ==(Object other) => identical(this, other) || other is ProductoModelo && sku == other.sku && nombre == other.nombre && precioCentavos == other.precioCentavos && disponible == other.disponible;\n@override\nint get hashCode => Object.hash(sku, nombre, precioCentavos, disponible);',
      }],
      active: 'producto_modelo.dart',
      output: {
        cmd: 'flutter test test/aurora_m13_features_test.dart',
        lines: ['✔ Igualdad estructural y copyWith inmutable verificados'],
      },
    },
  ],
};

export const FL13_JSON_SERIALIZABLE: LiveCodeConfig = {
  title: 'Flutter M13: mapeo snake_case y respaldo en enums con json_serializable',
  steps: [
    {
      caption: 'Error típico: leer json["precioCentavos"] cuando el backend envía snake_case lanza TypeError en producción.',
      files: [{
        name: 'json_desalineado.dart',
        code: "// ✘ El servidor envía 'precio_centavos', no 'precioCentavos'\nfinal precio = json['precioCentavos'] as int;",
      }],
      active: 'json_desalineado.dart',
      output: {
        cmd: 'Deserialización de respuesta REST',
        lines: ["TypeError: type 'Null' is not a subtype of type 'int' in type cast"],
      },
    },
    {
      caption: 'Solución: mapear explícitamente snake_case (@JsonKey / fromJson) con valores por defecto seguros y probar ida y vuelta.',
      files: [{
        name: 'producto_modelo.dart',
        code: "factory ProductoModelo.fromJson(Map<String, dynamic> json) {\n  // Simula @JsonKey(name: 'precio_centavos') en contratos snake_case de backend\n  return ProductoModelo(\n    sku: json['sku'] as String,\n    nombre: json['nombre'] as String,\n    precioCentavos: json['precio_centavos'] as int,\n    disponible: (json['disponible'] as bool?) ?? true,\n  );\n}",
      }],
      active: 'producto_modelo.dart',
      output: {
        cmd: 'flutter test test/aurora_m13_features_test.dart',
        lines: ['✔ M13: ProductoModelo ofrece igualdad por valor, copyWith y mapeo snake_case'],
      },
    },
  ],
};

export const FL13_FEATURE_FIRST: LiveCodeConfig = {
  title: 'Flutter M13: organización feature-first frente a carpetas por tipo global',
  steps: [
    {
      caption: 'Error típico: mezclar todas las pantallas, modelos y providers en carpetas globales genera conflictos constantes de Git.',
      files: [{
        name: 'estructura_por_capa.txt',
        code: '# ✘ Cada nueva feature obliga a tocar 4 carpetas gigantes compartidas\nlib/\n  models/ (45 archivos)\n  providers/ (38 archivos)\n  screens/ (52 archivos)',
      }],
      active: 'estructura_por_capa.txt',
      output: {
        cmd: 'Revisión de PR en equipo',
        lines: ['✘ Conflictos diarios en providers/ y acoplamiento entre módulos'],
      },
    },
    {
      caption: 'Solución: agrupar por funcionalidad (features/catalogo/) con subcapas presentation, application, domain y data.',
      files: [{
        name: 'estructura_feature_first.txt',
        code: '# ✔ Cada módulo de negocio encapsula sus 4 capas en un solo árbol\nlib/\n  core/\n  features/\n    catalogo/\n      presentation/\n      application/\n      domain/producto_modelo.dart\n      data/',
      }],
      active: 'estructura_feature_first.txt',
      output: {
        cmd: 'Navegación por dominio en aurora_app',
        lines: ['✔ Cambios del catálogo aislados dentro de lib/features/catalogo/'],
      },
    },
  ],
};

export const FL13_DOMINIO_PURO: LiveCodeConfig = {
  title: 'Flutter M13: mantener domain/ libre de Flutter, Material y Dio',
  steps: [
    {
      caption: 'Error típico: importar flutter/material.dart o dio dentro de domain/ acopla las reglas de negocio al framework visual.',
      files: [{
        name: 'dominio_acoplado.dart',
        code: "// ✘ La entidad de negocio no debe conocer Widgets ni clientes HTTP\nimport 'package:flutter/material.dart';\nimport 'package:dio/dio.dart';\n\nclass ProductoModelo {\n  Color get colorBadge => Colors.green;\n}",
      }],
      active: 'dominio_acoplado.dart',
      output: {
        cmd: 'Pruebas unitarias rápidas en Dart VM',
        lines: ['✘ Imposible reutilizar lógica pura en CLI o backend Dart'],
      },
    },
    {
      caption: 'Solución: dejar domain/ en Dart puro definiendo entidades e interfaces de repositorio sin dependencias externas.',
      files: [{
        name: 'producto_modelo.dart',
        code: '// Capa domain/ pura: PROHIBIDO importar material_ui, flutter o dio aquí\nclass ProductoModelo {\n  final String sku;\n  final String nombre;\n  final int precioCentavos;\n  final bool disponible;\n  const ProductoModelo({required this.sku, required this.nombre, required this.precioCentavos, this.disponible = true});\n}',
      }],
      active: 'producto_modelo.dart',
      output: {
        cmd: 'flutter test test/aurora_m13_features_test.dart',
        lines: ['✔ 00:00 +1: All tests passed!'],
      },
    },
  ],
};
