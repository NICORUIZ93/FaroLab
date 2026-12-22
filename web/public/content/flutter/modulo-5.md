# Módulo 5: Gestión de estado escalable con `Notifier` y Riverpod 3

> **Objetivo del módulo:** Compartir el carrito y el catálogo remoto en `aurora_app` sin prop drilling mediante **`flutter_riverpod 3.5.0`**: aislar estado en **`ProviderScope`**, escribir **`Notifier`** inmutable, manejar peticiones con **`AsyncNotifier`** y optimizar repintados con **`.select(...)`**.

**Vienes de:** [Módulo 4: Navegación moderna con Navigator y `go_router`](/curso/flutter/4).

**Sigues con:** [Módulo 6: Networking y APIs REST con `Dio`, JSON seguro y errores tipados](/curso/flutter/6).

---

### Tema 1: Por qué Riverpod: `ProviderScope`, `ref.watch` frente a `ref.read` · Aplicación · 40 min

#### Explicación

Pasar callbacks por cinco niveles de widgets (*prop drilling*) vuelve rígida cualquier app en cuanto crecen el carrito, los filtros y la sesión. Con **Riverpod 3**, cualquier widget accede al estado compartido sin depender de `BuildContext` anidados.

La regla de oro es clara: usa **`ref.watch`** dentro de `build()` para suscribirte y redibujar al cambiar los datos, y **`ref.read`** únicamente dentro de eventos (`onPressed`) para disparar acciones sin crear suscripciones permanentes.

#### Ejemplos

```animacion
fl05-provider-scope
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Scope["ProviderScope (raíz de la app)"] --> Prov["carritoProvider (Notifier)"]
  Prov -->|"ref.watch en build()"| Badge["Widget muestra cantidad"]
  Btn["onPressed"] -->|"ref.read(notifier).agregar()"| Prov
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ProviderScope` | Almacena el estado de todos los providers y permite aislar tests | Cualquier widget que use `ref` lanza `Bad state: Tried to use a Provider without ProviderScope` |
| `ref.watch(provider)` | Escucha cambios y agenda `build()` al variar el valor | El widget dibujaría datos viejos y no reaccionaría al carrito |
| `ref.read(provider.notifier)` | Invoca métodos en `onPressed` sin suscribir el botón | Usar `ref.watch` dentro de callbacks dispara aserciones en desarrollo |

**Dependencia en `pubspec.yaml` y regla de lectura vs escritura:**

```yaml
dependencies:
  flutter:
    sdk: flutter
  material_ui: ^1.1.0
  # Gestión de estado reactiva y testable sin depender del árbol BuildContext
  flutter_riverpod: ^3.5.0
```

```dart
Consumer(
  builder: (context, ref, _) {
    // ref.watch en build(): reconstruye automáticamente cuando cambia el mapa
    final carrito = ref.watch(carritoProvider);
    final totalItems = carrito.values.fold<int>(0, (sum, n) => sum + n);
    return FilledButton(
      // ref.read dentro de onPressed: ejecuta la acción sin suscribir al botón
      onPressed: () => ref.read(carritoProvider.notifier).agregar('CAF-001'),
      child: Text('En carrito: $totalItems'),
    );
  },
)
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter pub add flutter_riverpod && flutter analyze
```

```salida
+ flutter_riverpod 3.5.0
Analyzing aurora_app...
No issues found! (ran in 4.0s)
```

#### Comprueba que funciona

1. Instala `flutter_riverpod 3.5.0` y confirma `No issues found!`.
2. **Rompe y comprueba · 2 min:** quita `ProviderScope` alrededor de `MaterialApp` en un test de widget y observa `Bad state: Tried to use a Provider without ProviderScope`.

---

### Tema 2: Estado inmutable de negocio con `Notifier` (`CarritoNotifier`) · Aplicación · 45 min

#### Explicación

Si escribes `state['CAF-001'] = 2` dentro de un notifier, mutas el mismo `Map` en memoria sin cambiar la referencia (`identical(prev, next) == true`). Riverpod compara referencias y asume que nada cambió, dejando la pantalla congelada.

En **`CarritoNotifier`** devolvemos siempre un mapa nuevo con el operador spread: **`state = {...state, sku: actual + 1}`**, y al quitar la última unidad generamos una copia sin esa clave.

#### Ejemplos

```animacion
fl05-notifier-inmutable
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `Notifier<Map<String, int>>` | Reemplazo oficial de `StateNotifier` en Riverpod 3 sin código heredado | APIs antiguas marcan obsolescencia y complican pruebas |
| `state = {...state, sku: actual + 1}` | Crea mapa nuevo cambiando la identidad en memoria | Mutar el mapa en sitio impide que los listeners detecten el cambio |
| `addTearDown(container.dispose)` | Libera el `ProviderContainer` automáticamente al terminar cada test | Estados o timers de pruebas previas contaminan la siguiente |

**Archivo real `lib/state/carrito_notifier.dart`:**

```dart
import 'package:flutter_riverpod/flutter_riverpod.dart';

class CarritoNotifier extends Notifier<Map<String, int>> {
  @override
  Map<String, int> build() => const {};

  // Crea un mapa nuevo en lugar de mutar state[sku] para notificar a los listeners
  void agregar(String sku) {
    final actual = state[sku] ?? 0;
    state = {...state, sku: actual + 1};
  }

  void quitar(String sku) {
    final actual = state[sku] ?? 0;
    if (actual <= 1) {
      // Copia sin la clave para eliminar SKUs que llegan a cero
      final copia = Map<String, int>.from(state)..remove(sku);
      state = Map.unmodifiable(copia);
      return;
    }
    state = {...state, sku: actual - 1};
  }

  void vaciar() => state = const {};
}

// NotifierProvider reemplaza a StateNotifierProvider en Riverpod 3
final carritoProvider = NotifierProvider<CarritoNotifier, Map<String, int>>(
  CarritoNotifier.new,
);
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m5_riverpod_test.dart --plain-name "CarritoNotifier"
```

```salida
00:00 +1: M5: CarritoNotifier actualiza el estado de forma inmutable con addTearDown
```

#### Comprueba que funciona

1. Ejecuta la prueba de `CarritoNotifier` y comprueba `identical(inicial, despues) == false`.
2. **Rompe y comprueba · 2 min:** cambia `Map<String, int> build() => {};` y haz `state[sku] = actual + 1;` en `agregar()`; verifica que la prueba falla en `expect(identical(inicial, despues), isFalse)`.

---

### Tema 3: Datos asíncronos limpios con `AsyncNotifier` y `AsyncValue.when` · Aplicación · 45 min

#### Explicación

Al cargar el catálogo por red debes cubrir tres estados obligatorios: cargando, datos listos o error recuperable. **`AsyncNotifier<List<Producto>>`** empaqueta automáticamente esa máquina de estados dentro de **`AsyncValue`**.

Además, usando **`AsyncValue.guard(...)`** en recargas y aislando el cargador en un `Provider` separado, sustituimos fácilmente la red en pruebas unitarias mediante **`overrides`** sin levantar servidores reales.

#### Ejemplos

```animacion
fl05-async-notifier
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `AsyncNotifier<List<Producto>>` | Gestiona `AsyncLoading`, `AsyncData` y `AsyncError` automáticamente | Tienes que mantener booleanos manuales propensos a inconsistencias |
| `AsyncValue.guard(...)` | Convierte cualquier excepción lanzada en `AsyncError` segura | Excepciones asíncronas sin `try/catch` romperían el `Future` del botón |
| `cargadorCatalogoProvider` + `overrides` | Permite inyectar datos falsos rápidos en tests | Las pruebas unitarias dependerían de internet o de timeouts lentos |

**Archivo `lib/state/catalogo_async_notifier.dart`:**

```dart
import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/producto.dart';

typedef CargadorCatalogo = Future<List<Producto>> Function();

class CatalogoAsyncNotifier extends AsyncNotifier<List<Producto>> {
  @override
  FutureOr<List<Producto>> build() async {
    final cargador = ref.watch(cargadorCatalogoProvider);
    return cargador();
  }

  // AsyncValue.guard captura errores automáticamente dentro de AsyncError sin try/catch repetido
  Future<void> recargar() async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(() => ref.read(cargadorCatalogoProvider)());
  }
}

// Provider inyectable para sustituir la fuente remota en pruebas unitarias con overrides
final cargadorCatalogoProvider = Provider<CargadorCatalogo>((ref) {
  return () async {
    await Future<void>.delayed(const Duration(milliseconds: 20));
    return const [
      Producto(sku: 'CAF-001', nombre: 'Café de Origen Molido', precioCentavos: 1490),
      Producto(sku: 'PAN-002', nombre: 'Pan Artesanal de Masa Madre', precioCentavos: 850),
      Producto(sku: 'TEE-003', nombre: 'Té Verde Matcha Ceremonial', precioCentavos: 1120),
    ];
  };
});

final catalogoAsyncProvider = AsyncNotifierProvider<CatalogoAsyncNotifier, List<Producto>>(
  CatalogoAsyncNotifier.new,
);
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m5_riverpod_test.dart --plain-name "AsyncNotifier"
```

```salida
00:00 +1: M5: AsyncNotifier transiciona de AsyncLoading a AsyncData con override
```

#### Comprueba que funciona

1. Ejecuta el test de `AsyncNotifier` y verifica la transición `AsyncLoading` -> `AsyncData`.
2. **Rompe y comprueba · 2 min:** haz que el override lance `Exception('Sin red')` y confirma con `flutter test` que `catalogoAsyncProvider` termina en `AsyncError` sin tumbar el proceso.

---

### Tema 4: Evitar reconstrucciones innecesarias con `ref.watch(...select(...))` · Aplicación · 40 min

#### Explicación

Si cada tarjeta del catálogo llama a `ref.watch(carritoProvider)`, agregar un pan (`PAN-002`) reconstruye innecesariamente también la tarjeta del café (`CAF-001`) y las otras 50 filas de la pantalla.

Con **`ref.watch(carritoProvider.select((m) => m['CAF-001'] ?? 0))`**, Riverpod compara el entero devuelto y solo reconstruye este widget cuando cambia exactamente ese SKU.

#### Ejemplos

```animacion
fl05-select-rebuilds
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `.select((m) => m['CAF-001'] ?? 0)` | Proyecta el mapa completo al campo puntual que interesa al widget | Toda la pantalla repinta cada vez que cambia cualquier otro SKU |
| Contador `rebuildsCafe` en test | Demuestra cuantitativamente que otros cambios provocan `0` repintados | Asumirías optimización sin medirla de verdad en `WidgetTester` |

<details>
<summary>Red de seguridad: test completo test/aurora_m5_riverpod_test.dart</summary>

```dart
import 'package:aurora_app/models/producto.dart';
import 'package:aurora_app/state/carrito_notifier.dart';
import 'package:aurora_app/state/catalogo_async_notifier.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  test('M5: CarritoNotifier actualiza el estado de forma inmutable con addTearDown', () {
    final container = ProviderContainer();
    addTearDown(container.dispose);

    final inicial = container.read(carritoProvider);
    container.read(carritoProvider.notifier).agregar('CAF-001');
    final despues = container.read(carritoProvider);

    expect(inicial, isEmpty);
    expect(despues, {'CAF-001': 1});
    expect(identical(inicial, despues), isFalse);
  });

  test('M5: AsyncNotifier transiciona de AsyncLoading a AsyncData con override', () async {
    final container = ProviderContainer(
      overrides: [
        cargadorCatalogoProvider.overrideWithValue(() async {
          return const [Producto(sku: 'TEE-003', nombre: 'Matcha', precioCentavos: 1120)];
        }),
      ],
    );
    addTearDown(container.dispose);

    expect(container.read(catalogoAsyncProvider), isA<AsyncLoading<List<Producto>>>());
    final productos = await container.read(catalogoAsyncProvider.future);
    expect(productos.single.sku, 'TEE-003');
    expect(container.read(catalogoAsyncProvider).hasValue, isTrue);
  });

  testWidgets('M5: select() evita reconstruir widgets cuando cambia otro SKU distinto', (tester) async {
    var rebuildsCafe = 0;

    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          home: Scaffold(
            body: Consumer(
              builder: (context, ref, _) {
                rebuildsCafe++;
                final cantCafe = ref.watch(carritoProvider.select((m) => m['CAF-001'] ?? 0));
                return Column(
                  children: [
                    Text('Café: $cantCafe'),
                    ElevatedButton(
                      onPressed: () => ref.read(carritoProvider.notifier).agregar('PAN-002'),
                      child: const Text('Sumar PAN'),
                    ),
                    ElevatedButton(
                      onPressed: () => ref.read(carritoProvider.notifier).agregar('CAF-001'),
                      child: const Text('Sumar CAF'),
                    ),
                  ],
                );
              },
            ),
          ),
        ),
      ),
    );

    expect(rebuildsCafe, 1);

    // Cambiar PAN-002 NO reconstruye el widget que solo vigila CAF-001
    await tester.tap(find.text('Sumar PAN'));
    await tester.pump();
    expect(rebuildsCafe, 1);

    // Cambiar CAF-001 sí dispara exactamente 1 reconstrucción adicional
    await tester.tap(find.text('Sumar CAF'));
    await tester.pump();
    expect(rebuildsCafe, 2);
    expect(find.text('Café: 1'), findsOneWidget);
  });
}
```

</details>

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

1. Ejecuta `flutter test test/aurora_m5_riverpod_test.dart --reporter expanded` y confirma `00:00 +3: All tests passed!`.
2. **Prueba en caliente · 2 min:** ejecuta `flutter run -d chrome -- ?modo=bootstrap`, abre **Flutter DevTools → Provider** (o el Inspector) y confirma que `ProviderScope` mantiene viva la aplicación tras presionar **`r` (Hot Reload)**.
3. **Rompe y comprueba · 2 min:** quita `.select(...)` dejando `ref.watch(carritoProvider)['CAF-001'] ?? 0` y observa cómo falla `expect(rebuildsCafe, 1)` tras pulsar `Sumar PAN`.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fl5-riverpod
pregunta: ¿Para qué sirve Riverpod?
opciones:
- Para dibujar
- [x] Para gestionar estado compartido y sus dependencias de forma testeable, fuera de los widgets
- Para hacer peticiones HTTP
- Para animar
pista: Estado escalable e inyección.
paso: setState solo sirve para el estado local de un widget.
paso: Riverpod gestiona estado compartido y dependencias, fácil de probar.
```

```practica
id: fl5-rebuild
pregunta: Con Riverpod, cuando un provider cambia, los widgets que lo observan...
opciones:
- No se enteran
- [x] Se reconstruyen automáticamente con el nuevo valor
- Hay que llamarlos a mano
- Se borran
pista: Reactivo, como los signals.
paso: El widget "observa" (watch) el provider.
paso: Al cambiar el provider, Flutter reconstruye solo los que lo observan.
```
