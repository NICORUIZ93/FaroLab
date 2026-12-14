import { LiveCodeConfig } from './codigo-vivo-model';

export const FL14_ARB_PLURALES: LiveCodeConfig = {
  title: 'Flutter M14: plurales ICU en archivos ARB frente a concatenación manual',
  steps: [
    {
      caption: 'Error típico: concatenar texto con if (n == 1) produce errores gramaticales ("1 productos") y falla al traducir orden de palabras.',
      files: [{
        name: 'plural_concatenado.dart',
        code: '// ✘ Rígido en español y roto en idiomas con múltiples formas plurales\nfinal texto = n == 1 ? "Tienes 1 producto" : "Tienes $n productos";',
      }],
      active: 'plural_concatenado.dart',
      output: {
        cmd: 'Traducción a polaco, árabe o inglés',
        lines: ['✘ Reglas de pluralización incompatibles e imposibles de mantener'],
      },
    },
    {
      caption: 'Solución: declarar sintaxis ICU en app_es.arb / app_en.arb y delegar las reglas gramaticales a Intl.plural / gen-l10n.',
      files: [{
        name: 'app_es.arb',
        code: '{\n  "@@locale": "es",\n  "tituloApp": "Tienda Aurora",\n  "itemsEnCarrito": "{count, plural, =0{Carrito vacío} =1{1 producto en tu carrito} other{{count} productos en tu carrito}}",\n  "@itemsEnCarrito": { "placeholders": { "count": { "type": "int" } } }\n}',
      }],
      active: 'app_es.arb',
      output: {
        cmd: 'flutter test test/aurora_m14_i18n_test.dart',
        lines: ['✔ 0 → "Carrito vacío" | 1 → "1 producto en tu carrito" | 3 → "3 productos en tu carrito"'],
      },
    },
  ],
};

export const FL14_INTL_MONEDA: LiveCodeConfig = {
  title: 'Flutter M14: formato regional de moneda con intl 0.20.3 desde centavos',
  steps: [
    {
      caption: 'Error típico: formatear dinero manualmente con toStringAsFixed(2) ignora comas decimales, separadores de miles y posición del símbolo.',
      files: [{
        name: 'precio_hardcodeado.dart',
        code: "// ✘ Siempre imprime '\$14.90' incluso en locales europeos o sin separador de miles\nfinal etiqueta = '\$${(centavos / 100).toStringAsFixed(2)}';",
      }],
      active: 'precio_hardcodeado.dart',
      output: {
        cmd: 'Renderizado para clientes en distintas regiones',
        lines: ['✘ Formato inconsistente y errores de precisión si se suman doubles'],
      },
    },
    {
      caption: 'Solución: guardar centavos como int y convertir solo al mostrar usando NumberFormat.currency(locale: ..., symbol: ...).',
      files: [{
        name: 'formateador_local.dart',
        code: "static String monedaDesdeCentavos({\n  required int centavos,\n  required String locale,\n  required String simbolo,\n}) {\n  final formato = NumberFormat.currency(locale: locale, symbol: simbolo, decimalDigits: 2);\n  return formato.format(centavos / 100);\n}",
      }],
      active: 'formateador_local.dart',
      output: {
        cmd: 'flutter test test/aurora_m14_i18n_test.dart',
        lines: ['✔ en_US (1490 centavos) → "$14.90"'],
      },
    },
  ],
};

export const FL14_ANALYSIS_OPTIONS: LiveCodeConfig = {
  title: 'Flutter M14: modo estricto y detección de fugas en analysis_options.yaml',
  steps: [
    {
      caption: 'Error típico: dejar dynamic implícitos y olvidar await en un Future hace que errores asíncronos pasen desapercibidos hasta producción.',
      files: [{
        name: 'fuga_silenciosa.dart',
        code: '// ✘ Future lanzado sin await ni unawaited(): si falla nadie se entera\nvoid alPulsarPagar() {\n  repositorio.confirmarPago();\n}',
      }],
      active: 'fuga_silenciosa.dart',
      output: {
        cmd: 'flutter analyze (configuración por defecto)',
        lines: ['No issues found! (pero el bug asíncrono sigue oculto)'],
      },
    },
    {
      caption: 'Solución: activar strict-casts/inference/raw-types y elevar unawaited_futures y cancel_subscriptions a error en analysis_options.yaml.',
      files: [{
        name: 'analysis_options.yaml',
        code: 'analyzer:\n  exclude:\n    - "**/*.g.dart"\n    - "**/*.freezed.dart"\n  language:\n    strict-casts: true\n    strict-inference: true\n    strict-raw-types: true\n  errors:\n    unawaited_futures: error\n    cancel_subscriptions: error',
      }],
      active: 'analysis_options.yaml',
      output: {
        cmd: 'flutter analyze --fatal-infos',
        lines: ['error • The Future returned by confirmarPago is not awaited • unawaited_futures'],
      },
    },
  ],
};

export const FL14_DART_FIX_CI: LiveCodeConfig = {
  title: 'Flutter M14: automatizar dart fix, format, analyze y tests en CI',
  steps: [
    {
      caption: 'Error típico: ignorar advertencias acumuladas o reformatear manualmente cientos de archivos antes de cada entrega.',
      files: [{
        name: 'ci_sin_puerta.sh',
        code: '# ✘ Solo correr flutter test deja pasar código sin formato o con warnings\nflutter test',
      }],
      active: 'ci_sin_puerta.sh',
      output: {
        cmd: 'Merge a rama principal',
        lines: ['✘ Diffs ruidosos por formato y deuda técnica creciente'],
      },
    },
    {
      caption: 'Solución: aplicar correcciones seguras con dart fix --apply y exigir format + analyze --fatal-infos + test en CI.',
      files: [{
        name: 'puerta_ci.sh',
        code: '# Corrige lints automáticos localmente y valida puerta estricta en CI\ndart fix --apply\ndart format --output=none --set-exit-if-changed .\nflutter analyze --fatal-infos\nflutter test test/aurora_m14_i18n_test.dart',
      }],
      active: 'puerta_ci.sh',
      output: {
        cmd: 'flutter test test/aurora_m14_i18n_test.dart',
        lines: ['✔ 00:00 +1: All tests passed!'],
      },
    },
  ],
};
