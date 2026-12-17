import { LiveCodeConfig } from './codigo-vivo-model';

export const FL08_COLOR_SCHEME_SEED: LiveCodeConfig = {
  title: 'Flutter M8: paleta Material 3 accesible con ColorScheme.fromSeed',
  steps: [
    {
      caption: 'Error típico: elegir colores primarios, fondos y textos uno por uno produce contrastes pobres y botones ilegibles.',
      files: [{
        name: 'colores_sueltos.dart',
        code: '// ✘ Azul primario mezclado con texto gris sin contraste garantizado\nContainer(color: Color(0xFF3949AB), child: Text("Pagar", style: TextStyle(color: Colors.grey)))',
      }],
      active: 'colores_sueltos.dart',
      output: {
        cmd: 'Revisión de contraste WCAG AA',
        lines: ['✘ Contraste insuficiente (< 4.5:1) entre fondo y texto'],
      },
    },
    {
      caption: 'Solución: generar todo el ColorScheme desde un color semilla único usando ColorScheme.fromSeed.',
      files: [{
        name: 'aurora_theme.dart',
        code: "final esquema = ColorScheme.fromSeed(\n  seedColor: const Color(0xFF3949AB),\n  brightness: Brightness.light,\n);\n// esquema.primary y esquema.onPrimary garantizan lectura nítida",
      }],
      active: 'aurora_theme.dart',
      captura: '/capturas/flutter/m08/claro.png',
      output: {
        cmd: 'flutter analyze && flutter test test/aurora_m8_theme_a11y_test.dart',
        lines: ['Analyzing aurora_app... No issues found!'],
      },
    },
  ],
};

export const FL08_TEMA_OSCURO: LiveCodeConfig = {
  title: 'Flutter M8: soporte real de modo oscuro sin Colors.black hardcodeado',
  steps: [
    {
      caption: 'Error típico: fijar Colors.black o Colors.white en los textos vuelve invisible el contenido al activar modo oscuro.',
      files: [{
        name: 'negro_fijo.dart',
        code: '// ✘ Texto negro sobre superficie oscura en darkTheme queda ilegible\nText("Café Aurora", style: TextStyle(color: Colors.black))',
      }],
      active: 'negro_fijo.dart',
      output: {
        cmd: 'Cambio del sistema a Brightness.dark',
        lines: ['✘ Texto negro fundido contra fondo #121212'],
      },
    },
    {
      caption: 'Solución: definir darkTheme con Brightness.dark y leer siempre Theme.of(context).colorScheme en los widgets.',
      files: [{
        name: 'boton_accesible.dart',
        code: "final esquema = Theme.of(context).colorScheme;\n// Adapta superficie y texto automáticamente entre tema claro y oscuro\nFilledButton(\n  style: FilledButton.styleFrom(backgroundColor: esquema.primary, foregroundColor: esquema.onPrimary),\n  onPressed: alPresionar,\n  child: Text(etiqueta),\n)",
      }],
      active: 'boton_accesible.dart',
      captura: '/capturas/flutter/m08/oscuro.png',
      output: {
        cmd: 'flutter test test/aurora_m8_theme_a11y_test.dart',
        lines: ['✔ Contraste adaptativo verificado en ambos esquemas'],
      },
    },
  ],
};

export const FL08_ACCESIBILIDAD_SEMANTICS: LiveCodeConfig = {
  title: 'Flutter M8: tamaños táctiles (>= 48 dp), Semantics y androidTapTargetGuideline',
  steps: [
    {
      caption: 'Error típico: crear iconos pequeños de 24x24 px sin Semantics ni etiqueta falla las guías de accesibilidad al probar con dedo.',
      files: [{
        name: 'icono_diminuto.dart',
        code: '// ✘ Área táctil menor a 48x48 dp y sin descripción para lector de pantalla\nGestureDetector(onTap: () {}, child: SizedBox(width: 24, height: 24, child: Icon(Icons.add)))',
      }],
      active: 'icono_diminuto.dart',
      output: {
        cmd: 'expectLater(tester, meetsGuideline(androidTapTargetGuideline))',
        lines: ['Expected: tap target size >= 48x48 | Actual: 24x24'],
      },
    },
    {
      caption: 'Solución: envolver con Semantics(button: true, label: ...) y BoxConstraints(minWidth: 48, minHeight: 48).',
      files: [{
        name: 'boton_accesible.dart',
        code: "Semantics(\n  button: true,\n  label: etiqueta,\n  child: ConstrainedBox(\n    constraints: const BoxConstraints(minWidth: 48, minHeight: 48),\n    child: FilledButton(onPressed: alPresionar, child: Text(etiqueta)),\n  ),\n)",
      }],
      active: 'boton_accesible.dart',
      captura: '/capturas/flutter/m08/a11y.png',
      output: {
        cmd: 'flutter test test/aurora_m8_theme_a11y_test.dart',
        lines: ['✔ androidTapTargetGuideline y labeledTapTargetGuideline en verde'],
      },
    },
  ],
};

export const FL08_THEME_EXTENSION: LiveCodeConfig = {
  title: 'Flutter M8: tokens propios tipados con ThemeExtension<T>',
  steps: [
    {
      caption: 'Error típico: guardar colores de estado (exito, advertencia) en una clase global estática ignora animaciones de cambio de tema.',
      files: [{
        name: 'constantes_estaticas.dart',
        code: '// ✘ No distingue modo claro vs oscuro ni interpola al cambiar tema\nclass MisColores { static const exito = Color(0xFF1B5E20); }',
      }],
      active: 'constantes_estaticas.dart',
      output: {
        cmd: 'Acceso desde Theme.of(context)',
        lines: ['✘ Acoplamiento global fuera de ThemeData'],
      },
    },
    {
      caption: 'Solución: crear AuroraColoresExtension extends ThemeExtension con copyWith y lerp() registrada en extensions.',
      files: [{
        name: 'aurora_theme.dart',
        code: "class AuroraColoresExtension extends ThemeExtension<AuroraColoresExtension> {\n  final Color exito;\n  final Color advertencia;\n  const AuroraColoresExtension({required this.exito, required this.advertencia});\n  @override\n  AuroraColoresExtension lerp(ThemeExtension<AuroraColoresExtension>? other, double t) => /* ... */ this;\n}",
      }],
      active: 'aurora_theme.dart',
      output: {
        cmd: 'flutter test test/aurora_m8_theme_a11y_test.dart',
        lines: ['✔ M8: Theme.of(context).extension<AuroraColoresExtension>() verificado'],
      },
    },
  ],
};
