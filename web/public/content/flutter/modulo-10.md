# Módulo 10: Testing completo en Flutter: unitarias, `testWidgets`, `mocktail` y cobertura

> **Objetivo del módulo:** Blindar `aurora_app` con la pirámide completa de pruebas sobre Dart 3.14 y Flutter 3.50: lógica de negocio con **`mocktail 1.0.5`**, providers aislados con **`ProviderContainer`**, interfaz real con **`WidgetTester`** y medición objetiva con **`flutter test --coverage`** (`coverage/lcov.info`).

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

**Prueba unitaria completa con `mocktail` en `test/aurora_m10_testing_test.dart`:**

```dart
import 'package:aurora_app/domain/calculadora_descuento.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class MockServicioCupones extends Mock implements ServicioCupones {}

void main() {
  test('M10: CalculadoraDescuento valida tope 50% y verifica llamada exacta con mocktail', () async {
    final mockCupones = MockServicioCupones();
    when(() => mockCupones.obtenerPorcentaje('AURORA20')).thenAnswer((_) async => 20);
    when(() => mockCupones.obtenerPorcentaje('MEGA90')).thenAnswer((_) async => 90);

    final calc = CalculadoraDescuento(mockCupones);

    expect(await calc.calcularTotalCentavos(subtotalCentavos: 2000, codigoCupon: 'aurora20'), 1600);
    // Aunque el servidor responda 90%, la regla de dominio acota el máximo al 50%
    expect(await calc.calcularTotalCentavos(subtotalCentavos: 2000, codigoCupon: 'mega90'), 1000);

    verify(() => mockCupones.obtenerPorcentaje('AURORA20')).called(1);
    verify(() => mockCupones.obtenerPorcentaje('MEGA90')).called(1);
  });
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m1_m3_test.dart
```

```salida
00:00 +5: All tests passed!
```

#### Comprueba que funciona

1. Confirma el uso de `find.byTooltip('Aumentar')` en `aurora_m1_m3_test.dart` y `pump(Duration)` en `aurora_m9_animaciones_test.dart`.
2. **Rompe y comprueba · 2 min:** cambia `tester.pump(const Duration(milliseconds: 100))` por `tester.pumpAndSettle()` mientras `PulsoOferta` sigue montado y observa el timeout exacto del runner.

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

```bash
cd ~/labs/flutter/aurora-app/aurora_app
flutter analyze
flutter test --coverage
grep -E "^(SF|LF|LH):" coverage/lcov.info | head -n 16
```

```salida
Analyzing aurora_app...
No issues found! (ran in 3.9s)
00:02 +19: All tests passed!
SF:lib/nativo/dispositivo_channel.dart
LF:7
LH:6
SF:lib/nativo/dispositivo_pigeon_contrato.dart
LF:7
LH:7
SF:lib/widgets/boton_accesible.dart
LF:12
LH:12
SF:lib/widgets/badge_animado.dart
LF:14
LH:14
SF:lib/widgets/pulso_oferta.dart
LF:18
LH:18
```

#### Comprueba que funciona

1. Ejecuta `flutter test --coverage` en `aurora_app` y confirma la creación de `coverage/lcov.info` con los `19/19` tests pasando.
2. **Rompe y comprueba · 2 min:** añade un test en `aurora_m10_testing_test.dart` para `subtotalCentavos: 0` (`throwsArgumentError`) y observa cómo sube `LH:` en `calculadora_descuento.dart` al volver a correr `flutter test --coverage`.
