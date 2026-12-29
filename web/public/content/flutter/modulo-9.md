# Módulo 9: Animaciones fluidas (implícitas, Hero, explícitas) y rendimiento a 60 fps

> **Objetivo del módulo:** Aportar fluidez visual en `aurora_app` sin sacrificar FPS: usar animaciones implícitas (`AnimatedContainer` y `AnimatedSwitcher` con `ValueKey`), transiciones compartidas **`Hero`**, animaciones explícitas con **`AnimationController`** + **`dispose()`**, y aislar repintados con **`RepaintBoundary`** midiendo siempre en modo **`--profile`**.

**Vienes de:** [Módulo 8: Diseño Material 3, temas claro/oscuro y accesibilidad real](/curso/flutter/8).

**Sigues con:** [Módulo 10: Testing completo en Flutter: unitarias, `testWidgets`, `mocktail` y cobertura](/curso/flutter/10).

---

### Tema 1: Animaciones implícitas: `AnimatedContainer` y `AnimatedSwitcher` con `ValueKey` · Integración · 40 min

#### Explicación

Para cambios simples de tamaño, color o contenido no hace falta escribir controladores manuales: los widgets `Animated*` interpolan automáticamente entre el valor viejo y el nuevo durante `duration`.

Sin embargo, **`AnimatedSwitcher`** tiene una trampa clásica: si sustituyes `Text('1')` por `Text('2')`, ambos son del mismo tipo `Text` y Flutter asume que no cambiaron. Pasarle **`key: ValueKey<int>(cantidad)`** le avisa al motor que son hijos distintos y dispara la transición.

#### Ejemplos

```animacion
fl09-animated-switcher-key
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Cambio["cantidad: 1 -> 2"] --> Key{"¿Tiene ValueKey(cantidad)?"}
  Key -->|"No (solo Text)"| Salto["Reemplazo brusco sin animar"]
  Key -->|"Sí (ValueKey(1) != ValueKey(2))"| Anim["AnimatedSwitcher anima transición"]
```

**Badge reactivo en `lib/widgets/badge_animado.dart`:**

```dart
AnimatedContainer(
  duration: const Duration(milliseconds: 220),
  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
  decoration: BoxDecoration(
    color: cantidad > 0 ? colores.primaryContainer : colores.surfaceContainerHighest,
    borderRadius: BorderRadius.circular(20),
  ),
  child: AnimatedSwitcher(
    duration: const Duration(milliseconds: 180),
    // ValueKey obliga a AnimatedSwitcher a distinguir cada valor numérico aunque ambos sean Text
    child: Text(
      '$cantidad',
      key: ValueKey<int>(cantidad),
      style: Theme.of(context).textTheme.labelLarge,
    ),
  ),
)
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m9_animaciones_test.dart
```

```salida
00:00 +0: M9: AnimatedSwitcher con ValueKey anima cambio de cantidad y PulsoOferta libera Ticker
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Crea `BadgeAnimado` y confirma en el test que `ValueKey<int>(1)` cambia a `ValueKey<int>(2)`.
2. **Rompe y comprueba · 2 min:** quita `key: ValueKey<int>(cantidad)` en `Text` y observa cómo `AnimatedSwitcher` deja de cruzar dos widgets durante `pump(Duration(milliseconds: 100))`.

---

### Tema 2: Transiciones compartidas con `Hero` entre catálogo y detalle · Integración · 35 min

#### Explicación

Al tocar un producto en el catálogo y abrir su pantalla de detalle, **`Hero(tag: ...)`** vuela automáticamente el icono o badge desde la posición de origen hasta la posición de destino conectando visualmente ambas rutas.

La única regla crítica es que **el `tag` debe ser único entre todos los `Hero` visibles simultáneamente** en pantalla; si dos tarjetas de la misma lista comparten `tag: 'producto'`, Flutter lanza excepción en tiempo de ejecución.

#### Ejemplos

```animacion
fl09-hero-transition
```

**Archivo completo `lib/widgets/badge_animado.dart`:**

```dart
import 'package:material_ui/material_ui.dart';

class BadgeAnimado extends StatelessWidget {
  final int cantidad;
  final String heroTag;

  const BadgeAnimado({
    super.key,
    required this.cantidad,
    this.heroTag = 'badge-carrito',
  });

  @override
  Widget build(BuildContext context) {
    final colores = Theme.of(context).colorScheme;
    // Hero anima el elemento compartido cuando navegas entre Catálogo y Detalle
    return Hero(
      tag: heroTag,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 220),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        decoration: BoxDecoration(
          color: cantidad > 0 ? colores.primaryContainer : colores.surfaceContainerHighest,
          borderRadius: BorderRadius.circular(20),
        ),
        child: AnimatedSwitcher(
          duration: const Duration(milliseconds: 180),
          // ValueKey obliga a AnimatedSwitcher a distinguir cada valor numérico aunque ambos sean Text
          child: Text(
            '$cantidad',
            key: ValueKey<int>(cantidad),
            style: Theme.of(context).textTheme.labelLarge,
          ),
        ),
      ),
    );
  }
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter analyze
```

```salida
Analyzing aurora_app...
No issues found! (ran in 3.9s)
```

#### Comprueba que funciona

1. Verifica que `BadgeAnimado` permite pasar un `heroTag` único por producto (`'hero-${producto.sku}'`).
2. **Rompe y comprueba · 2 min:** coloca dos `BadgeAnimado(cantidad: 1)` dentro de la misma `Column` sin cambiar su `heroTag` y navega a otra ruta para provocar el error de tag duplicado.

---

### Tema 3: Animaciones explícitas con `AnimationController`, `AnimatedBuilder` y `dispose()` · Integración · 45 min

#### Explicación

Para animaciones continuas (como un pulso de oferta `..repeat(reverse: true)` o progreso sincronizado por cuadro), usamos **`AnimationController`** junto a **`SingleTickerProviderStateMixin`** y **`AnimatedBuilder`**.

Dos reglas blindan el rendimiento y la estabilidad: pasar el subárbol estático en **`child:` de `AnimatedBuilder`** para no reconstruirlo 60/120 veces por segundo, y llamar siempre **`_ctrl.dispose()`** antes de `super.dispose()`.

#### Ejemplos

```animacion
fl09-animation-controller
```

**Archivo real `lib/widgets/pulso_oferta.dart`:**

<details>
<summary>Red de seguridad: ver código completo (46 líneas)</summary>

```dart
import 'package:material_ui/material_ui.dart';

class PulsoOferta extends StatefulWidget {
  final Widget child;
  const PulsoOferta({super.key, required this.child});

  @override
  State<PulsoOferta> createState() => _PulsoOfertaState();
}

// SingleTickerProviderStateMixin sincroniza el controlador con el VSync de la pantalla
class _PulsoOfertaState extends State<PulsoOferta> with SingleTickerProviderStateMixin {
  late final AnimationController _ctrl;

  @override
  void initState() {
    super.initState();
    _ctrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 600),
    )..repeat(reverse: true);
  }

  @override
  void dispose() {
    // Obligatorio liberar el Ticker antes de super.dispose() para evitar fugas y aserciones
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    // RepaintBoundary aísla el repintado animado evitando invalidar el resto de la pantalla
    return RepaintBoundary(
      child: AnimatedBuilder(
        animation: _ctrl,
        // Pasa child preconstruido para no recrear el subárbol interno en cada frame (60/120 FPS)
        child: widget.child,
        builder: (context, child) {
          final escala = 1.0 + (_ctrl.value * 0.08);
          return Transform.scale(scale: escala, child: child);
        },
      ),
    );
  }
}
```

</details>

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m9_animaciones_test.dart --reporter expanded
```

```salida
00:00 +0: M9: AnimatedSwitcher con ValueKey anima cambio de cantidad y PulsoOferta libera Ticker
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Ejecuta `flutter test test/aurora_m9_animaciones_test.dart` y confirma que desmontar con `SizedBox.shrink()` no deja ningún `Ticker` activo.
2. **Rompe y comprueba · 2 min:** comenta `_ctrl.dispose();` dentro de `dispose()` y corre `flutter test test/aurora_m9_animaciones_test.dart` para observar el error real `A Ticker was still active`.

---

### Tema 4: Medir cuadros en `--profile`, `RepaintBoundary` y eliminar jank · Integración · 40 min

#### Explicación

Jamás midas FPS ni caídas de cuadros (*jank*) corriendo Flutter en modo `debug`: en debug se ejecuta compilación JIT con aserciones activas que inflan el tiempo por frame. Las métricas reales de UI/Raster se toman compilando AOT con **`flutter run --profile`** y observando el timeline en **Flutter DevTools**.

Además, envolver widgets que pulsan continuamente con **`RepaintBoundary`** crea su propia capa gráfica, evitando que toda la página vuelva a rasterizarse en cada fotograma.

- **Umbral `16.6 ms` (`60 Hz`) / `8.3 ms` (`120 Hz`):** presupuesto máximo de cuadro para movimiento fluido.

#### Ejemplos

```animacion
fl09-profile-repaint
```

<details>
<summary>Red de seguridad: test completo test/aurora_m9_animaciones_test.dart</summary>

```dart
import 'package:aurora_app/widgets/badge_animado.dart';
import 'package:aurora_app/widgets/pulso_oferta.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  testWidgets('M9: AnimatedSwitcher con ValueKey anima cambio de cantidad y PulsoOferta libera Ticker', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: Column(
            children: [
              BadgeAnimado(cantidad: 1),
              PulsoOferta(child: Text('Oferta Aurora')),
            ],
          ),
        ),
      ),
    );

    expect(find.byKey(const ValueKey<int>(1)), findsOneWidget);

    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: Column(
            children: [
              BadgeAnimado(cantidad: 2),
              PulsoOferta(child: Text('Oferta Aurora')),
            ],
          ),
        ),
      ),
    );
    await tester.pump(const Duration(milliseconds: 100));
    expect(find.byKey(const ValueKey<int>(2)), findsOneWidget);

    // Desmontar verifica que _ctrl.dispose() detiene el Ticker sin lanzar aserción de fuga
    await tester.pumpWidget(const SizedBox.shrink());
    await tester.pumpAndSettle();
  });
}
```

</details>

```bash
flutter run --profile
flutter test test/aurora_m9_animaciones_test.dart
```

```salida
00:00 +0: M9: AnimatedSwitcher con ValueKey anima cambio de cantidad y PulsoOferta libera Ticker
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Confirma en `PulsoOferta` la presencia de `RepaintBoundary` rodeando `AnimatedBuilder(child: widget.child, ...)`.
2. **Rompe y comprueba · 2 min:** en un dispositivo real o desktop, ejecuta primero `flutter run` (debug) y luego `flutter run --profile` abriendo el gráfico *Performance* de DevTools para comparar tiempos de build/raster.

### Tema 5: Dibujo personalizado con CustomPainter y Canvas · Integración · 45 min

#### Explicación

Cuando necesitas un gráfico radial, una firma a mano alzada o un indicador de progreso a medida que no existe en Material, usas `CustomPaint` junto con una subclase de **`CustomPainter`**. En `paint(Canvas canvas, Size size)` dibujas primitivas (`drawCircle`, `drawArc`, `drawPath`) usando pinceles `Paint`.

El método **`shouldRepaint`** decide si Flutter debe volver a ejecutar `paint`: devolver siempre `true` malgasta batería y cuadros; devolver `false` cuando los datos no cambiaron mantiene los 60/120 FPS.

#### Ejemplos

```animacion
flt9-custompainter
```

**Antes de empezar (una sola vez).** Este tema usa un paquete de práctica llamado `aurora_extra`. Créalo así y guarda dentro los archivos de abajo:

```bash
flutter create --template=package aurora_extra
cd aurora_extra
```

`lib/anillo_progreso.dart`

<details>
<summary>Red de seguridad: ver código completo (58 líneas)</summary>

```dart
import 'dart:math' as math;
import 'package:flutter/material.dart';

class AnilloProgreso extends StatelessWidget {
  final double progreso;
  final Color color;

  const AnilloProgreso({
    super.key,
    required this.progreso,
    this.color = Colors.teal,
  }) : assert(progreso >= 0.0 && progreso <= 1.0, 'progreso debe estar entre 0.0 y 1.0');

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 96,
      height: 96,
      child: CustomPaint(
        painter: AnilloPainter(progreso: progreso, color: color),
      ),
    );
  }
}

class AnilloPainter extends CustomPainter {
  final double progreso;
  final Color color;

  const AnilloPainter({required this.progreso, required this.color});

  @override
  void paint(Canvas canvas, Size size) {
    final centro = Offset(size.width / 2, size.height / 2);
    final radio = math.min(size.width, size.height) / 2 - 6;
    final fondo = Paint()
      ..color = color.withValues(alpha: 0.2)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 8;
    final arco = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round
      ..strokeWidth = 8;
    canvas.drawCircle(centro, radio, fondo);
    canvas.drawArc(
      Rect.fromCircle(center: centro, radius: radio),
      -math.pi / 2,
      2 * math.pi * progreso,
      false,
      arco,
    );
  }

  @override
  bool shouldRepaint(covariant AnilloPainter oldDelegate) =>
      oldDelegate.progreso != progreso || oldDelegate.color != color;
}
```

</details>

`test/aurora_m9_custom_painter_test.dart`

```dart
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:aurora_extra/anillo_progreso.dart';

void main() {
  testWidgets('M9 CustomPainter: dibuja AnilloProgreso y controla shouldRepaint', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: Scaffold(body: AnilloProgreso(progreso: 0.75))));
    expect(find.byType(AnilloProgreso), findsOneWidget);
    const p1 = AnilloPainter(progreso: 0.75, color: Colors.teal);
    const p2 = AnilloPainter(progreso: 0.75, color: Colors.teal);
    const p3 = AnilloPainter(progreso: 0.90, color: Colors.teal);
    expect(p1.shouldRepaint(p2), isFalse);
    expect(p1.shouldRepaint(p3), isTrue);
    expect(() => AnilloProgreso(progreso: 1.5), throwsAssertionError);
  });
}
```

```bash
flutter test test/aurora_m9_custom_painter_test.dart --reporter expanded
```

```salida
00:00 +0: /private/tmp/flutter-labs/aurora_extra/test/aurora_m9_custom_painter_test.dart: M9 CustomPainter: dibuja AnilloProgreso y controla shouldRepaint
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Ejecuta `flutter test test/aurora_m9_custom_painter_test.dart --reporter expanded` y confirma que pasa.
2. **Rompe y comprueba · 2 min:** cambia `shouldRepaint` para que devuelva `true` siempre y repite la prueba. Fallará `expect(p1.shouldRepaint(p2), isFalse)`, demostrando repintados innecesarios.

**Si no ves eso:** envuelve `CustomPaint` en un `SizedBox` o pasa el parámetro `size:` explícito; sin tamaño, el lienzo mide `0x0` y no se ve nada.

## Autoevaluación del capítulo

```practica
id: fl9-hero
pregunta: ¿Qué widget anima un elemento que "vuela" de una pantalla a otra compartiendo identidad?
texto: Hero
pista: El elemento es el "héroe" de la transición.
paso: Dos widgets con el mismo tag Hero en distintas pantallas.
paso: Flutter anima la transición de uno a otro automáticamente.
```

```practica
id: fl9-60fps
pregunta: Para que una animación se sienta fluida, debe correr idealmente a...
respuesta: 60
tolerancia: 0
pista: Fotogramas por segundo estándar (o 120 en pantallas rápidas).
paso: Pocos fotogramas se ven a tirones.
paso: 60 FPS (o 120 en pantallas ProMotion) se siente fluido.
```
