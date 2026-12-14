import { LiveCodeConfig } from './codigo-vivo-model';

export const FL09_ANIMATED_SWITCHER_KEY: LiveCodeConfig = {
  title: 'Flutter M9: AnimatedSwitcher con ValueKey para animar mismo tipo de widget',
  steps: [
    {
      caption: 'Error típico: pasar Text("$cantidad") sin Key a AnimatedSwitcher impide que Flutter detecte que el hijo cambió.',
      files: [{
        name: 'switcher_sin_key.dart',
        code: "// ✘ Mismo tipo Text sin Key: AnimatedSwitcher asume el mismo hijo y NO anima\nAnimatedSwitcher(\n  duration: const Duration(milliseconds: 180),\n  child: Text('$cantidad'),\n)",
      }],
      active: 'switcher_sin_key.dart',
      output: {
        cmd: 'Cambio cantidad 1 -> 2',
        lines: ['✘ El número salta de golpe sin transición cruzada'],
      },
    },
    {
      caption: 'Solución: asignar key: ValueKey<int>(cantidad) al Text para disparar la transición fade/scale en cada cambio.',
      files: [{
        name: 'badge_animado.dart',
        code: "AnimatedSwitcher(\n  duration: const Duration(milliseconds: 180),\n  // ValueKey distingue 1 de 2 aunque ambos widgets sean de tipo Text\n  child: Text('$cantidad', key: ValueKey<int>(cantidad)),\n)",
      }],
      active: 'badge_animado.dart',
      output: {
        cmd: 'flutter test test/aurora_m9_animaciones_test.dart',
        lines: ['✔ M9: AnimatedSwitcher con ValueKey anima cambio de cantidad'],
      },
    },
  ],
};

export const FL09_HERO_TRANSITION: LiveCodeConfig = {
  title: 'Flutter M9: transición compartida entre pantallas con Hero(tag: ...)',
  steps: [
    {
      caption: 'Error típico: usar el mismo tag en dos Hero visibles al mismo tiempo dentro de la pantalla provoca error rojo.',
      files: [{
        name: 'hero_duplicado.dart',
        code: "// ✘ Toda la lista usa tag: 'producto' en el mismo árbol\nListView.builder(itemBuilder: (_, i) => Hero(tag: 'producto', child: icon))",
      }],
      active: 'hero_duplicado.dart',
      output: {
        cmd: 'Navegar al detalle',
        lines: ["There are multiple heroes that share the same tag within a subtree."],
      },
    },
    {
      caption: 'Solución: parametrizar un heroTag único (ej. sku o heroTag exclusivo) coincidente entre origen y detalle.',
      files: [{
        name: 'badge_animado.dart',
        code: "Hero(\n  tag: heroTag,\n  child: AnimatedContainer(\n    duration: const Duration(milliseconds: 220),\n    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),\n    child: /* badge */ const SizedBox(),\n  ),\n)",
      }],
      active: 'badge_animado.dart',
      output: {
        cmd: 'flutter analyze',
        lines: ['Analyzing aurora_app... No issues found!'],
      },
    },
  ],
};

export const FL09_ANIMATION_CONTROLLER: LiveCodeConfig = {
  title: 'Flutter M9: AnimationController, AnimatedBuilder(child: ...) y dispose()',
  steps: [
    {
      caption: 'Error típico: olvidar _ctrl.dispose() en StatefulWidget deja un Ticker corriendo y rompe flutter test al desmontar.',
      files: [{
        name: 'ticker_sin_dispose.dart',
        code: '// ✘ Fuga de Ticker activo cuando el usuario abandona la vista\nclass _PulsoState extends State<PulsoOferta> with SingleTickerProviderStateMixin {\n  late final _ctrl = AnimationController(vsync: this, duration: Duration(ms: 600))..repeat();\n}',
      }],
      active: 'ticker_sin_dispose.dart',
      output: {
        cmd: 'flutter test al desmontar widget',
        lines: ['A Ticker was still active when the widget tree was disposed.'],
      },
    },
    {
      caption: 'Solución: pasar el subárbol estático en child: de AnimatedBuilder y liberar _ctrl.dispose() antes de super.dispose().',
      files: [{
        name: 'pulso_oferta.dart',
        code: "@override\nvoid dispose() {\n  _ctrl.dispose();\n  super.dispose();\n}\n\nAnimatedBuilder(\n  animation: _ctrl,\n  child: widget.child,\n  builder: (context, child) => Transform.scale(scale: 1.0 + (_ctrl.value * 0.08), child: child),\n)",
      }],
      active: 'pulso_oferta.dart',
      output: {
        cmd: 'flutter test test/aurora_m9_animaciones_test.dart',
        lines: ['✔ Desmontaje limpio sin fuga de Ticker'],
      },
    },
  ],
};

export const FL09_PROFILE_REPAINT: LiveCodeConfig = {
  title: 'Flutter M9: aislar repintados con RepaintBoundary y medir en --profile',
  steps: [
    {
      caption: 'Error típico: medir FPS en modo debug (JIT sin optimizar) arroja cuadros lentos irreales e invalida métricas.',
      files: [{
        name: 'medicion_debug.sh',
        code: '# ✘ Debug incluye asserts, hot reload y compilación JIT lenta\nflutter run',
      }],
      active: 'medicion_debug.sh',
      output: {
        cmd: 'DevTools Frame Chart en debug',
        lines: ['✘ Tiempos de build inflados; no representa AOT real de producción'],
      },
    },
    {
      caption: 'Solución: envolver animaciones continuas con RepaintBoundary y perfilar siempre compilado AOT con --profile.',
      files: [{
        name: 'pulso_oferta.dart',
        code: "// RepaintBoundary aísla el repintado animado evitando invalidar el resto de la pantalla\nreturn RepaintBoundary(\n  child: AnimatedBuilder(animation: _ctrl, child: widget.child, builder: /* ... */),\n);",
      }],
      active: 'pulso_oferta.dart',
      output: {
        cmd: 'flutter run --profile',
        lines: ['✔ AOT activado (~16.6 ms por frame en 60 FPS / 8.3 ms en 120 Hz)'],
      },
    },
  ],
};
