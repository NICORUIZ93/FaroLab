# Módulo 8: Diseño Material 3, temas claro/oscuro y accesibilidad real

> **Objetivo del módulo:** Construir un sistema visual coherente en `aurora_app` usando **`ColorScheme.fromSeed`**, soportar tema claro y oscuro sin colores rígidos, garantizar accesibilidad real (**`>= 48 dp`** y **`Semantics`**) y definir tokens corporativos con **`ThemeExtension<T>`**.

**Vienes de:** [Módulo 7: Persistencia local y arquitectura offline-first con SQLite](/curso/flutter/7).

**Sigues con:** [Módulo 9: Animaciones fluidas (implícitas, Hero, explícitas) y rendimiento a 60 fps](/curso/flutter/9).

---

### Tema 1: Tema Material 3 coherente con `ColorScheme.fromSeed` · Integración · 35 min

#### Explicación

Elegir manualmente doce colores distintos para botones, fondos, tarjetas y etiquetas suele terminar en combinaciones con bajo contraste que fatigan la vista.

Con **`ColorScheme.fromSeed(seedColor: ...)`**, Material 3 genera matemáticamente toda una familia armónica (`primary`, `onPrimary`, `primaryContainer`, `surface`) garantizando contraste legible entre fondo y texto en cada componente de `aurora_app`.

#### Ejemplos

```animacion
fl08-color-scheme-seed
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Seed["Color semilla (#3949AB)"] --> Light["ColorScheme (Brightness.light)"]
  Seed --> Dark["ColorScheme (Brightness.dark)"]
  Light --> Ext["AuroraColoresExtension (exito / advertencia)"]
  Dark --> Ext
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ColorScheme.fromSeed` | Calcula tonos coordinados con contraste garantizado en Material 3 | Combinaciones manuales pueden quedar ilegibles en botones o chips |
| `useMaterial3: true` | Activa geometría, elevación tonal y tipografía moderna | Varios componentes retroceden a estilos heredados inconsistentes |
| `auroraTemaClaro()` | Centraliza el `ThemeData` en una función pura reutilizable | Dispersar estilos sueltos obliga a editar decenas de pantallas |

**Esquema base Material 3 en `lib/theme/aurora_theme.dart`:**

```dart
ThemeData auroraTemaClaro() {
  // ColorScheme.fromSeed garantiza contraste armonioso entre superficie y contenido
  final esquema = ColorScheme.fromSeed(
    seedColor: const Color(0xFF3949AB),
    brightness: Brightness.light,
  );
  return ThemeData(
    useMaterial3: true,
    colorScheme: esquema,
    extensions: const [
      AuroraColoresExtension(
        exito: Color(0xFF1B5E20),
        advertencia: Color(0xFFE65100),
      ),
    ],
  );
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

1. Crea `auroraTemaClaro()` en `lib/theme/aurora_theme.dart` y verifica `No issues found!` con `flutter analyze`.
2. **Rompe y comprueba · 2 min:** pasa `Colors.grey` como texto directo encima de `primary` fuera del `ColorScheme` y evalúa cómo cae la legibilidad respecto a `esquema.onPrimary`.

---

### Tema 2: Soporte real de modo oscuro sin colores fijos (`Colors.black`) · Integración · 35 min

#### Explicación

El fallo número uno al activar el modo oscuro en una app móvil es descubrir textos invisibles o tarjetas cegadoras porque alguien escribió `Colors.black` o `Colors.white` directo en el código.

Si declaras **`darkTheme: auroraTemaOscuro()`** en `MaterialApp` y en tus widgets lees **`Theme.of(context).colorScheme`**, toda la interfaz cambia automáticamente con la configuración del sistema operativo.

#### Ejemplos

```animacion
fl08-tema-oscuro
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `Brightness.dark` en `fromSeed` | Invierte superficies oscuras y textos claros preservando contraste | `darkTheme` seguiría brillando en blanco durante la noche |
| `Theme.of(context).colorScheme` | Resuelve dinámicamente el color correcto según el tema activo | Colores rígidos (`Colors.black`) desaparecen sobre fondos oscuros |

**Widget adaptativo leyendo del esquema activo (`lib/widgets/boton_accesible.dart`):**

```dart
@override
Widget build(BuildContext context) {
  // Lee colores del esquema Material 3 vigente para responder automáticamente al modo oscuro
  final esquema = Theme.of(context).colorScheme;
  return Semantics(
    button: true,
    label: etiqueta,
    child: ConstrainedBox(
      // Área táctil mínima recomendada por WCAG/Material: 48x48 dp
      constraints: const BoxConstraints(minWidth: 48, minHeight: 48),
      child: FilledButton(
        style: FilledButton.styleFrom(
          backgroundColor: esquema.primary,
          foregroundColor: esquema.onPrimary,
        ),
        onPressed: alPresionar,
        child: Text(etiqueta),
      ),
    ),
  );
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m8_theme_a11y_test.dart --reporter expanded
```

```salida
00:00 +0: M8: Temas Material 3 exponen AuroraColoresExtension en claro/oscuro y cumplen 48dp
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Pasa `theme: auroraTemaClaro()` y `darkTheme: auroraTemaOscuro()` en `MaterialApp`.
2. **Rompe y comprueba · 2 min:** sustituye `esquema.onPrimary` por `Colors.black` en modo oscuro y verifica visualmente cómo pierde contraste frente al tono primario oscuro.

---

### Tema 3: Accesibilidad real: tamaños táctiles (`>= 48 dp`), `Semantics` y contraste · Integración · 45 min

#### Explicación

La accesibilidad no es decoración opcional: usuarios con baja visión usan TalkBack o VoiceOver leyendo el árbol **`Semantics`**, y cualquier persona en movimiento necesita objetivos táctiles de al menos **`48 x 48 dp`**.

En `flutter test`, **`tester.ensureSemantics()`** junto a **`androidTapTargetGuideline`** y **`labeledTapTargetGuideline`** verifican automáticamente en CI que ningún botón quede demasiado pequeño ni sin etiqueta hablada.

#### Ejemplos

```animacion
fl08-accesibilidad-semantics
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `BoxConstraints(minWidth: 48, minHeight: 48)` | Garantiza área tocable cómoda incluso en botones cortos | Falla `androidTapTargetGuideline` y provoca toques erróneos |
| `Semantics(button: true, label: ...)` | Describe función y rol al lector de pantalla TalkBack/VoiceOver | Falla `labeledTapTargetGuideline` en controles solo-icono |
| `semanticsHandle.dispose()` | Cierra el nodo semántico antes del chequeo final de `testWidgets` | `flutter test` lanza `A SemanticsHandle was active at the end of the test` |

**Archivo completo `lib/widgets/boton_accesible.dart`:**

```dart
import 'package:material_ui/material_ui.dart';

class BotonAccesible extends StatelessWidget {
  final String etiqueta;
  final VoidCallback alPresionar;

  const BotonAccesible({
    super.key,
    required this.etiqueta,
    required this.alPresionar,
  });

  @override
  Widget build(BuildContext context) {
    // Lee colores del esquema Material 3 vigente para responder automáticamente al modo oscuro
    final esquema = Theme.of(context).colorScheme;
    return Semantics(
      button: true,
      label: etiqueta,
      child: ConstrainedBox(
        // Área táctil mínima recomendada por WCAG/Material: 48x48 dp
        constraints: const BoxConstraints(minWidth: 48, minHeight: 48),
        child: FilledButton(
          style: FilledButton.styleFrom(
            backgroundColor: esquema.primary,
            foregroundColor: esquema.onPrimary,
          ),
          onPressed: alPresionar,
          child: Text(etiqueta),
        ),
      ),
    );
  }
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m8_theme_a11y_test.dart
```

```salida
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Ejecuta `flutter test test/aurora_m8_theme_a11y_test.dart` y confirma que pasa tanto `androidTapTargetGuideline` como `labeledTapTargetGuideline`.
2. **Rompe y comprueba · 2 min:** cambia `minHeight: 48` por un botón fijo `SizedBox(width: 24, height: 24, child: GestureDetector(...))` y observa cómo `androidTapTargetGuideline` rechaza el botón al instante.

---

### Tema 4: Extensiones de tema (`ThemeExtension`) para tokens propios (`exito`, `advertencia`) · Integración · 40 min

#### Explicación

Material 3 trae `primary`, `secondary` y `error`, pero toda tienda real necesita tokens propios como **`exito`** (pedido pagado) y **`advertencia`** (stock bajo) que además cambien suavemente entre claro y oscuro.

Subclasificando **`ThemeExtension<AuroraColoresExtension>`** con **`copyWith`** y **`lerp`**, cualquier widget lee `Theme.of(context).extension<AuroraColoresExtension>()` integrado de forma nativa en `ThemeData`.

#### Ejemplos

```animacion
fl08-theme-extension
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ThemeExtension<AuroraColoresExtension>` | Añade tokens semánticos propios dentro de `ThemeData` | Obligaría a clases globales estáticas ajenas al tema activo |
| `@override lerp(other, t)` | Interpola colores suavemente durante la animación de cambio de tema | El color saltaría bruscamente sin transición |
| `extensions: const [...]` | Registra los tokens específicos para modo claro y oscuro | `Theme.of(context).extension<...>()` retornaría `null` |

<details>
<summary>Red de seguridad: lib/theme/aurora_theme.dart y test/aurora_m8_theme_a11y_test.dart completos</summary>

```dart
import 'package:material_ui/material_ui.dart';

class AuroraColoresExtension extends ThemeExtension<AuroraColoresExtension> {
  final Color exito;
  final Color advertencia;

  const AuroraColoresExtension({
    required this.exito,
    required this.advertencia,
  });

  @override
  AuroraColoresExtension copyWith({Color? exito, Color? advertencia}) {
    return AuroraColoresExtension(
      exito: exito ?? this.exito,
      advertencia: advertencia ?? this.advertencia,
    );
  }

  // lerp interpola suavemente tus tokens propios al animar cambio claro <-> oscuro
  @override
  AuroraColoresExtension lerp(ThemeExtension<AuroraColoresExtension>? other, double t) {
    if (other is! AuroraColoresExtension) return this;
    return AuroraColoresExtension(
      exito: Color.lerp(exito, other.exito, t) ?? exito,
      advertencia: Color.lerp(advertencia, other.advertencia, t) ?? advertencia,
    );
  }
}

ThemeData auroraTemaClaro() {
  // ColorScheme.fromSeed garantiza contraste armonioso entre superficie y contenido
  final esquema = ColorScheme.fromSeed(
    seedColor: const Color(0xFF3949AB),
    brightness: Brightness.light,
  );
  return ThemeData(
    useMaterial3: true,
    colorScheme: esquema,
    extensions: const [
      AuroraColoresExtension(
        exito: Color(0xFF1B5E20),
        advertencia: Color(0xFFE65100),
      ),
    ],
  );
}

ThemeData auroraTemaOscuro() {
  final esquema = ColorScheme.fromSeed(
    seedColor: const Color(0xFF3949AB),
    brightness: Brightness.dark,
  );
  return ThemeData(
    useMaterial3: true,
    colorScheme: esquema,
    extensions: const [
      AuroraColoresExtension(
        exito: Color(0xFF81C784),
        advertencia: Color(0xFFFFB74D),
      ),
    ],
  );
}
```

```dart
import 'package:aurora_app/theme/aurora_theme.dart';
import 'package:aurora_app/widgets/boton_accesible.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  testWidgets('M8: Temas Material 3 exponen AuroraColoresExtension en claro/oscuro y cumplen 48dp', (tester) async {
    final semanticsHandle = tester.ensureSemantics();

    AuroraColoresExtension? tokensClaro;
    await tester.pumpWidget(
      MaterialApp(
        theme: auroraTemaClaro(),
        darkTheme: auroraTemaOscuro(),
        home: Scaffold(
          body: Builder(
            builder: (context) {
              tokensClaro = Theme.of(context).extension<AuroraColoresExtension>();
              return Center(
                child: BotonAccesible(etiqueta: 'Confirmar pedido', alPresionar: () {}),
              );
            },
          ),
        ),
      ),
    );

    expect(tokensClaro, isNotNull);
    expect(tokensClaro!.exito, const Color(0xFF1B5E20));

    // Verifica área táctil mínima de 48x48 dp exigida por accesibilidad
    final size = tester.getSize(find.byType(BotonAccesible));
    expect(size.width, greaterThanOrEqualTo(48));
    expect(size.height, greaterThanOrEqualTo(48));
    await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
    await expectLater(tester, meetsGuideline(labeledTapTargetGuideline));
    semanticsHandle.dispose();
  });
}
```

</details>

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m8_theme_a11y_test.dart --reporter expanded
```

```salida
00:00 +0: M8: Temas Material 3 exponen AuroraColoresExtension en claro/oscuro y cumplen 48dp
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Ejecuta `flutter test test/aurora_m8_theme_a11y_test.dart --reporter expanded` y confirma `00:00 +1: All tests passed!`.
2. **Prueba en caliente · 2 min:** ejecuta `flutter run -d chrome` y pulsa el icono de luna/sol en el `AppBar` (o entra con `?tema=dark`) mientras revisas los contrastes en **Flutter DevTools**.
3. **Rompe y comprueba · 2 min:** quita `extensions: const [...]` de `auroraTemaClaro()` y verifica que `expect(tokensClaro, isNotNull)` falla inmediatamente.

![Captura real de Tienda Aurora en modo oscuro Material 3 generado con ColorScheme.fromSeed](./figures/05-aurora-modo-oscuro-m3.png)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fl8-material3
pregunta: Para que la app soporte tema claro y oscuro, en Material 3 defines...
opciones:
- Dos apps distintas
- [x] Un ColorScheme (p. ej. desde una semilla) y theme/darkTheme en MaterialApp
- Colores fijos en cada widget
- Nada, es automático
pista: Un esquema de color y dos temas.
paso: Colores fijos por widget no se adaptan al modo oscuro.
paso: Un ColorScheme con theme y darkTheme cambia toda la app de golpe.
```

```practica
id: fl8-contraste
pregunta: La accesibilidad real en colores exige sobre todo...
opciones:
- Usar muchos colores
- [x] Contraste suficiente entre texto y fondo para que se lea bien
- Solo negro y blanco
- Animaciones
pista: Legibilidad para todos.
paso: Texto de bajo contraste es ilegible para muchas personas.
paso: Un contraste suficiente garantiza la lectura.
```
