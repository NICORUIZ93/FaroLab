# Módulo 10: Testing completo en Flutter: unitarias, `testWidgets`, `mocktail` y cobertura

> **Objetivo del módulo:** Blindar `aurora_app` con la pirámide completa de pruebas sobre Dart 3.14 y Flutter 3.50: lógica de negocio con **`mocktail 1.0.5`**, providers aislados con **`ProviderContainer`**, interfaz real con **`WidgetTester`** y medición objetiva con **`flutter test --coverage`** (`coverage/lcov.info`).

**Vienes de:** [Módulo 9: Animaciones fluidas (implícitas, Hero, explícitas) y rendimiento a 60 fps](/curso/flutter/9).

**Sigues con:** [Módulo 11: Integración nativa: `MethodChannel`, `EventChannel` y contratos tipados con Pigeon](/curso/flutter/11).

---

### Tema 1: Pruebas unitarias de negocio y dobles tipados con `mocktail` · Integración · 45 min

#### Explicación

Las reglas financieras y de descuentos nunca deben probarse contra un servidor remoto inestable. Extrayendo la dependencia tras una interfaz (`ServicioCupones`), podemos simular sus respuestas en milisegundos con **`mocktail`** (sin generación de código `build_runner`).

Así validamos tanto el caso normal (`AURORA20` = 20 %) como las reglas defensivas de dominio (acotar al máximo de `50 %` aunque el servicio devuelva `90 %`).

#### Ejemplos

```animacion
fl10-unit-mocktail
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  U["Unit Tests + mocktail (< 50 ms)"] --> W["WidgetTester + overrides"]
  W --> I["HttpServer loopback / SQLite FFI"]
  I --> Cov["flutter test --coverage (lcov.info)"]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `abstract interface class ServicioCupones` | Desacopla el cálculo de dominio de la red o caché | Imposible sustituir HTTP sin levantar servidores externos |
| `mocktail` (`1.0.5`) en `dev_dependencies` | Crea dobles tipados con `when` y `verify` sin `build_runner` | Más código boilerplate manual para cada interfaz |
| `.clamp(0, 50)` en dominio | Blinda la tienda contra cupones mal configurados (`90%`) | Errores en backend o BD regalarían productos casi gratis |

**Dependencia de prueba y lógica en `lib/domain/calculadora_descuento.dart`:**

```yaml
dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^6.0.0
  # Dobles de prueba seguros en tiempo de ejecución sin generación de código
  mocktail: ^1.0.5
```

```dart
abstract interface class ServicioCupones {
  Future<int> obtenerPorcentaje(String codigo);
}

class CalculadoraDescuento {
  final ServicioCupones cupones;
  const CalculadoraDescuento(this.cupones);

  Future<int> calcularTotalCentavos({
    required int subtotalCentavos,
    String? codigoCupon,
  }) async {
    if (subtotalCentavos <= 0) {
      throw ArgumentError.value(subtotalCentavos, 'subtotalCentavos', 'Debe ser positivo');
    }
    if (codigoCupon == null || codigoCupon.trim().isEmpty) {
      return subtotalCentavos;
    }
    // Tope de seguridad de negocio: nunca permitir descuentos mayores al 50%
    final pct = (await cupones.obtenerPorcentaje(codigoCupon.trim().toUpperCase())).clamp(0, 50);
    final descuento = (subtotalCentavos * pct) ~/ 100;
    return subtotalCentavos - descuento;
  }
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app
flutter pub add --dev mocktail
flutter test test/aurora_m10_testing_test.dart --reporter expanded
```

```salida
+ mocktail 1.0.5
00:00 +0: M10: CalculadoraDescuento valida tope 50% y verifica llamada exacta con mocktail
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Instala `mocktail`, implementa `CalculadoraDescuento` y confirma que `flutter test test/aurora_m10_testing_test.dart` pasa en verde.
2. **Rompe y comprueba · 2 min:** quita `.clamp(0, 50)` de `CalculadoraDescuento` y comprueba cómo falla la aserción `MEGA90` (esperaba `1000` centavos y devolvió `200`).

---

### Tema 2: Probar providers de Riverpod aislados con `ProviderContainer` y `overrides` · Integración · 40 min

#### Explicación

Una ventaja clave de Riverpod es probar lógica asíncrona de pantallas sin necesidad de montar widgets visuales. Instanciando un **`ProviderContainer`** nuevo en cada caso y pasándole **`overrides`**, inyectas respuestas instantáneas sin tocar la red.

Registrar siempre **`addTearDown(container.dispose)`** justo después de crear el contenedor garantiza que, incluso si el test falla a mitad, sus suscripciones se cierran sin ensuciar la siguiente prueba.

#### Ejemplos

```animacion
fl10-riverpod-test
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ProviderContainer` por test | Aísla por completo el estado entre pruebas paralelas o secuenciales | Tests dependientes del orden contaminan al siguiente |
| `addTearDown(container.dispose)` | Destruye timers y providers aunque falle una aserción intermedia | Pérdida silenciosa de recursos entre casos de prueba |
| `overrides: [cargador.overrideWithValue(...)]` | Sustituye la fuente real por datos deterministas en memoria | Las pruebas tardarían lo que demore una API externa |

**Fragmento real probado en `test/aurora_m5_riverpod_test.dart`:**

```dart
final container = ProviderContainer(
  overrides: [
    // Sustituye la red por una lista determinista sin tocar HTTP real
    cargadorCatalogoProvider.overrideWithValue(() async {
      return const [Producto(sku: 'TEE-003', nombre: 'Matcha', precioCentavos: 1120)];
    }),
  ],
);
// Garantiza destrucción limpia incluso si una aserción falla antes del final
addTearDown(container.dispose);

expect(container.read(catalogoAsyncProvider), isA<AsyncLoading<List<Producto>>>());
final productos = await container.read(catalogoAsyncProvider.future);
expect(productos.single.sku, 'TEE-003');
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m5_riverpod_test.dart --reporter expanded
```

```salida
00:00 +0: M5: CarritoNotifier actualiza el estado de forma inmutable con addTearDown
00:00 +1: M5: AsyncNotifier transiciona de AsyncLoading a AsyncData con override
00:00 +2: M5: select() evita reconstruir widgets cuando cambia otro SKU distinto
00:00 +3: All tests passed!
```

#### Comprueba que funciona

1. Confirma en `test/aurora_m5_riverpod_test.dart` el uso de `addTearDown(container.dispose)` en ambos tests unitarios de `ProviderContainer`.
2. **Rompe y comprueba · 2 min:** quita el `overrideWithValue` y añade un `throw Exception('Fallo')` en el proveedor por defecto para observar cómo `catalogoAsyncProvider.future` propaga el fallo esperado.

---

### Tema 3: Pruebas de widgets con `testWidgets`, `Finder`, `pump` y `pumpAndSettle` · Integración · 45 min

#### Explicación

Al probar interfaz con **`testWidgets`**, el reloj no avanza solo: tú controlas exactamente cada cuadro de renderizado. Llamar **`tester.pump()`** avanza un frame puntual (o una duración concreta como `100 ms`), mientras **`tester.pumpAndSettle()`** avanza hasta que terminan todas las animaciones finitas.

Regla crítica: nunca uses `pumpAndSettle()` si hay un `CircularProgressIndicator` o un `AnimationController.repeat()` infinito corriendo, porque la espera vencerá por timeout.

#### Ejemplos

```animacion
fl10-widget-tester-pump
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `tester.pump(Duration)` | Avanza tiempo exacto en animaciones continuas o infinitas | `pumpAndSettle()` en animaciones `.repeat()` produce timeout |
| `tester.pumpAndSettle()` | Espera al final de transiciones de rutas finitas (`go_router`) | Leer la nueva pantalla antes de terminar la transición falla |
| Selectores `byTooltip` / `byKey` | Identifican un botón específico cuando hay varios iconos iguales | `find.byIcon(Icons.add)` falla por ambigüedad con 2 botones `+` |

**Prueba de widgets real (`testWidgets`, `Finder` y `pumpAndSettle`) en `test/aurora_m10_testing_test.dart`:**

```dart
import 'package:aurora_app/main.dart';
import 'package:aurora_app/screens/nuevo_producto_screen.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  testWidgets('M10: testWidgets interactúa con SelectorCantidad y formulario usando Finder y pumpAndSettle',
      (tester) async {
    // Monta AuroraApp completa para probar el flujo visual real en memoria
    await tester.pumpWidget(const AuroraApp());

    // Localiza el botón por tooltip semántico para evitar ambigüedad con otros IconButton
    await tester.tap(find.byTooltip('Aumentar'));
    await tester.pump();
    expect(find.textContaining('Subtotal: \$29.80'), findsOneWidget);

    // Navega al formulario, ingresa valores válidos y espera a que cierre la vista
    await tester.tap(find.byTooltip('Nuevo producto'));
    await tester.pumpAndSettle();

    final campos = find.byType(TextFormField);
    await tester.enterText(campos.at(0), 'MOL-010');
    await tester.enterText(campos.at(1), 'Molinillo Manual Acero');
    await tester.enterText(campos.at(2), '4500');
    await tester.tap(find.text('Guardar producto'));
    await tester.pumpAndSettle();

    expect(find.byType(NuevoProductoScreen), findsNothing);
    expect(find.text('Molinillo Manual Acero'), findsOneWidget);
  });
}
```

**Golden Test visual píxel a píxel en `test/aurora_m10_golden_test.dart`:**

```dart
import 'package:aurora_app/models/producto.dart';
import 'package:aurora_app/theme/aurora_theme.dart';
import 'package:aurora_app/widgets/tarjeta_producto.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  testWidgets('M10 Golden: TarjetaProducto mantiene fidelidad visual píxel a píxel', (tester) async {
    const producto = Producto(sku: 'CAF-001', nombre: 'Café de Origen Molido', precioCentavos: 1490);

    // Fijamos ancho determinista para comparar contra la captura dorada en CI
    await tester.pumpWidget(
      MaterialApp(
        theme: auroraTemaClaro(),
        home: const Scaffold(
          body: Center(child: SizedBox(width: 380, child: TarjetaProducto(producto: producto))),
        ),
      ),
    );
    await tester.pumpAndSettle();

    // Compara los píxeles renderizados contra el archivo base test/goldens/tarjeta_producto.png
    await expectLater(find.byType(TarjetaProducto), matchesGoldenFile('goldens/tarjeta_producto.png'));
  });
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app
flutter test test/aurora_m10_testing_test.dart
flutter test --update-goldens test/aurora_m10_golden_test.dart
flutter test test/aurora_m10_golden_test.dart
```

```salida
00:00 +2: All tests passed!
00:00 +1: All tests passed!
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Confirma el uso de `find.byTooltip('Aumentar')` en `aurora_m10_testing_test.dart`, `pump(Duration)` en `aurora_m9_animaciones_test.dart` y genera tu baseline visual con `flutter test --update-goldens test/aurora_m10_golden_test.dart`.
2. **Prueba en caliente · 3 min:** ejecuta `flutter run -d chrome` y comprueba manualmente los mismos toques sobre `+` y `+ Nuevo producto`, verificando luego con **Flutter DevTools → Widget Inspector** el árbol vivo de `TarjetaProducto`.
3. **Rompe y comprueba · 2 min:** cambia temporalmente el tamaño de fuente o color en `TarjetaProducto` y corre `flutter test test/aurora_m10_golden_test.dart` para observar cómo el Golden Test reporta el porcentaje exacto de píxeles distintos.

---

### Tema 4: Cobertura real con `flutter test --coverage` (`lcov.info`) y pruebas de integración · Integración · 45 min

#### Explicación

Tener pruebas en verde no basta si dejaste sin ejercitar validaciones de error o contratos clave. Ejecutar **`flutter test --coverage`** genera **`coverage/lcov.info`**, donde cada archivo aparece con sus líneas instrumentadas (`LF`) y cubiertas (`LH`).

Así detectamos de inmediato huecos concretos (por ejemplo, si olvidaste probar la rama negativa de `subtotalCentavos <= 0` en `CalculadoraDescuento`) antes de subir cambios al repositorio.

#### Ejemplos

```animacion
fl10-coverage-lcov
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `flutter test --coverage` | Genera el reporte estándar LCOV durante la ejecución real | No tienes visibilidad real de qué ramas de negocio quedaron sin probar |
| `LF:` vs `LH:` en `lcov.info` | Mide líneas ejecutables frente a líneas tocadas por los tests | Un módulo crítico en `0` pasaría desapercibido en CI |
| `integration_test` | Corre la app completa en dispositivo/emulador para flujos punta a punta | Complementa `testWidgets` verificando plugins nativos reales |

**Prueba de integración punta a punta en `integration_test/app_test.dart`:**

```dart
import 'package:aurora_app/main.dart' as app;
import 'package:aurora_app/screens/nuevo_producto_screen.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  // Inicializa el enlace nativo/web para ejecutar pruebas punta a punta reales
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('M10 E2E: flujo completo de catálogo y alta de producto en AuroraApp', (tester) async {
    app.main();
    await tester.pumpAndSettle();

    expect(find.text('CAF-001'), findsOneWidget);

    await tester.tap(find.byTooltip('Nuevo producto'));
    await tester.pumpAndSettle();

    final campos = find.byType(TextFormField);
    await tester.enterText(campos.at(0), 'E2E-777');
    await tester.enterText(campos.at(1), 'Prensa Francesa Cristal');
    await tester.enterText(campos.at(2), '3200');
    await tester.tap(find.text('Guardar producto'));
    await tester.pumpAndSettle();

    expect(find.byType(NuevoProductoScreen), findsNothing);
    expect(find.text('Prensa Francesa Cristal'), findsOneWidget);
  });
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app
flutter analyze integration_test/app_test.dart
flutter test --coverage
grep -E "^(SF|LF|LH):" coverage/lcov.info | head -n 16
```

```salida
Analyzing app_test.dart...
No issues found! (ran in 0.8s)
00:05 +39: All tests passed!
SF:lib/features/auth/data/almacen_seguro.dart
LF:20
LH:16
SF:lib/features/auth/data/biometria_gate.dart
LF:10
LH:10
SF:lib/core/parser_catalogo_isolate.dart
LF:28
LH:28
SF:lib/features/catalogo/domain/producto_modelo.g.dart
LF:15
LH:15
```

#### Comprueba que funciona

1. Ejecuta `flutter test --coverage` en `aurora_app` y confirma la creación de `coverage/lcov.info` con los `39/39` tests pasando.
2. **Prueba en caliente · 3 min:** ejecuta `flutter test integration_test/app_test.dart -d macos` (o `-d chrome` con `chromedriver` activo) para observar el robot interactuando en pantalla real con `AuroraApp`.
3. **Rompe y comprueba · 2 min:** añade un test en `aurora_m10_testing_test.dart` para `subtotalCentavos: 0` (`throwsArgumentError`) y observa cómo sube `LH:` en `calculadora_descuento.dart` al volver a correr `flutter test --coverage`.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fl10-testwidgets
pregunta: ¿Qué función prueba un widget renderizándolo en un entorno de prueba?
texto: testWidgets
pista: Prueba de "widgets".
paso: test() prueba lógica pura.
paso: testWidgets() monta el widget y permite interactuar y verificar la UI.
```

```practica
id: fl10-mocktail
pregunta: ¿Para qué sirve mocktail en las pruebas?
opciones:
- Para animar
- [x] Para crear dobles (mocks) de dependencias y aislar lo que se prueba
- Para compilar
- Para navegar
pista: Simula dependencias externas.
paso: Probar contra la red real es lento y frágil.
paso: mocktail crea un doble de esa dependencia para aislar la prueba.
```
