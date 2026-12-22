# Módulo 13: Generación de código (`build_runner`, `freezed`, `json_serializable`) y arquitectura por features

> **Objetivo del módulo:** Escalar `aurora_app` con modelos inmutables de igualdad por valor (**`freezed`** / **`copyWith`** + **`Object.hash`**), contratos JSON **`snake_case`** seguros (**`json_serializable`**) y arquitectura ***feature-first*** con una capa **`domain/`** 100 % Dart puro validada en **Flutter 3.50.1** y **Dart 3.14.0**.

**Vienes de:** [Módulo 12: Mapas interactivos (`flutter_map`), permisos GPS y tiempo real con WebSockets](/curso/flutter/12).

**Sigues con:** [Módulo 14: Internacionalización (ARB, plurales, `intl`) y calidad estricta (`analysis_options.yaml`)](/curso/flutter/14).

---

### Tema 1: Modelos inmutables, `copyWith` e igualdad por valor con `freezed` · Experto · 45 min

#### Explicación

En gestores reactivos como Riverpod, actualizar un campo mutando un objeto o comparar instancias por referencia rompe la detección de cambios: o la pantalla nunca se repinta, o se reconstruye en exceso ante datos idénticos.

**`freezed`** automatiza con `build_runner` la inmutabilidad (`final`), **`copyWith`**, **`operator ==`** y **`hashCode`**. Ya sea mediante código generado o implementando la estructura equivalente exacta en `ProductoModelo`, cada nuevo atributo queda cubierto en la igualdad estructural.

#### Ejemplos

```animacion
fl13-freezed-inmutable
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  P["presentation (Widgets)"] --> A["application (Riverpod Notifiers)"]
  A --> D["domain (ProductoModelo puro)"]
  Data["data (Dio / JSON snake_case)"] -->|"implementa / mapea"| D
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Campos `final` + `const` | Impide mutaciones accidentales compartidas entre pantallas | Otra pantalla altera el precio en memoria sin notificar a Riverpod |
| `copyWith(...)` | Crea una copia actualizada sin modificar el objeto original | Tendrías que reescribir todos los campos cada vez que cambia uno |
| `operator ==` + `Object.hash` | Compara por valor y no por puntero de memoria | `ProductoModelo.fromJson(...) == original` devolvería `false` |

**Definición real con `@freezed` en `lib/features/catalogo/domain/producto_modelo.dart`:**

```dart
import 'package:freezed_annotation/freezed_annotation.dart';

part 'producto_modelo.freezed.dart';
part 'producto_modelo.g.dart';

// Enum serializable con respaldo seguro ante valores nuevos del backend
enum EstadoProducto {
  @JsonValue('activo')
  activo,
  @JsonValue('agotado')
  agotado,
  @JsonValue('descontinuado')
  descontinuado,
}

// Capa domain/ pura: build_runner genera copyWith, ==, hashCode y fromJson/toJson
@freezed
abstract class ProductoModelo with _$ProductoModelo {
  const factory ProductoModelo({
    required String sku,
    required String nombre,
    @JsonKey(name: 'precio_centavos') required int precioCentavos,
    @Default(true) bool disponible,
    @JsonKey(unknownEnumValue: EstadoProducto.activo)
    @Default(EstadoProducto.activo)
    EstadoProducto estado,
  }) = _ProductoModelo;

  factory ProductoModelo.fromJson(Map<String, dynamic> json) =>
      _$ProductoModeloFromJson(json);
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app
flutter pub add freezed_annotation json_annotation dev:build_runner dev:freezed dev:json_serializable
dart run build_runner build --delete-conflicting-outputs
flutter analyze lib/features/catalogo/domain/producto_modelo.dart
```

```salida
  0s freezed on 48 inputs: 1 output
  3s json_serializable on 96 inputs: 1 output
  Built with build_runner/aot in 17s; wrote 3 outputs.
Analyzing producto_modelo.dart...
No issues found! (ran in 1.7s)
```

#### Comprueba que funciona

1. Verifica que `dart run build_runner build --delete-conflicting-outputs` creó los archivos reales `producto_modelo.freezed.dart` y `producto_modelo.g.dart`.
2. **Prueba en caliente · 2 min:** ejecuta `flutter run -d chrome`, agrega un nuevo campo con `@Default(...)` en `ProductoModelo`, corre `build_runner` y presiona **`R` (Hot Restart)** en la consola para ver reflejada la estructura sin reinstalar la app.
3. **Rompe y comprueba · 2 min:** borra `part 'producto_modelo.freezed.dart';` y observa el error inmediato de compilación sobre `_$ProductoModelo`.

---

### Tema 2: Contratos JSON `snake_case` y enums seguros con `json_serializable` · Experto · 45 min

#### Explicación

Los backends en Python, Go o PostgreSQL suelen enviar claves en **`snake_case`** (`precio_centavos`), mientras Dart usa **`camelCase`** (`precioCentavos`). Leer el nombre equivocado o confiar en valores `enum` rígidos provoca `TypeError` y `ArgumentError` en producción.

Con **`@JsonSerializable(fieldRename: FieldRename.snake)`**, **`@JsonKey(name: 'precio_centavos')`** y **`unknownEnumValue`**, o manteniendo un contrato explícito `fromJson`/`toJson` en `ProductoModelo`, verificamos ida y vuelta exacta sin sorpresas al evolucionar la API.

#### Ejemplos

```animacion
fl13-json-serializable
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `@JsonKey(name: 'precio_centavos')` / `fromJson` | Traduce el formato `snake_case` del backend a `camelCase` en Dart | `json['precioCentavos']` llega `null` y rompe el cast `as int` |
| `(json['disponible'] as bool?) ?? true` | Aplica valor por defecto cuando un campo opcional no viene | Respuestas parciales de versiones viejas de API lanzan excepción |
| `toJson()` simétrico | Emite las mismas claves `snake_case` al enviar o cachear datos | El ciclo `fromJson(modelo.toJson())` pierde datos o falla |

**Contrato `snake_case` y enum resiliente generados en `producto_modelo.dart`:**

```dart
// Enum con respaldo seguro: si la API añade un estado nuevo, no rompe deserialización
enum EstadoProducto {
  @JsonValue('activo')
  activo,
  @JsonValue('agotado')
  agotado,
  @JsonValue('descontinuado')
  descontinuado,
}

// Cada @JsonKey indica a json_serializable la clave exacta y el valor fallback
const factory ProductoModelo({
  required String sku,
  required String nombre,
  @JsonKey(name: 'precio_centavos') required int precioCentavos,
  @Default(true) bool disponible,
  @JsonKey(unknownEnumValue: EstadoProducto.activo)
  @Default(EstadoProducto.activo)
  EstadoProducto estado,
}) = _ProductoModelo;
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m13_features_test.dart --plain-name "snake_case"
```

```salida
00:00 +0: M13: ProductoModelo (@freezed) ofrece igualdad por valor, copyWith, enum seguro y snake_case
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Verifica en `producto_modelo.g.dart` generado que `toJson()['precio_centavos']` emite `snake_case` y que un estado desconocido como `'edicion_navidad'` cae limpiamente a `EstadoProducto.activo`.
2. **Rompe y comprueba · 2 min:** cambia `@JsonKey(name: 'precio_centavos')` por `'precioCentavos'` sin regenerar o regenerando con `build_runner` y confirma cómo falla `aurora_m13_features_test.dart` al instante.

---

### Tema 3: Arquitectura feature-first (`presentation`, `application`, `domain`, `data`) · Experto · 45 min

#### Explicación

Organizar un proyecto mediano en carpetas globales (`lib/models/`, `lib/providers/`, `lib/screens/`) obliga a saltar entre cuatro directorios lejanos para editar una sola funcionalidad y dispara conflictos de Git cuando dos personas trabajan en paralelo.

La arquitectura ***feature-first*** encapsula cada capacidad del negocio bajo **`lib/features/<feature>/`** con cuatro capas claras (`presentation`, `application`, `domain`, `data`), dejando en `lib/core/` únicamente piezas transversales como tema, router o isolates.

#### Ejemplos

```animacion
fl13-feature-first
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `presentation/` | Aloja páginas y widgets visuales que consumen estado | Widgets mezclados con lógica SQL o HTTP imposibles de mantener |
| `application/` | Contiene notifiers/providers que orquestan casos de uso | La UI llama repositorios directamente y duplica estados de carga |
| `domain/` + `data/` | Separa entidades puras (`domain`) de adaptadores Dio/SQLite (`data`) | Cambiar de proveedor HTTP obliga a reescribir reglas de negocio |

**Estructura verificada por capas en `aurora_app`:**

```yaml
# Árbol feature-first: cada funcionalidad agrupa sus 4 capas independientes
lib:
  core:
    - parser_catalogo_isolate.dart # Transversal: concurrencia y FFI
  features:
    catalogo:
      presentation: []             # Widgets de catálogo
      application: []              # Providers / Notifiers Riverpod
      domain:
        - producto_modelo.dart     # Entidad pura sin Flutter ni Dio
      data: []                     # Implementación HTTP / caché local
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter analyze
```

```salida
Analyzing aurora_app...
No issues found! (ran in 2.1s)
```

#### Comprueba que funciona

1. Revisa la ubicación exacta `lib/features/catalogo/domain/producto_modelo.dart` dentro de `~/labs/flutter/aurora-app/aurora_app`.
2. **Rompe y comprueba · 2 min:** mueve mentalmente o en una copia temporal un archivo de `presentation` dentro de `domain` y verifica qué dependencias de `material.dart` contaminarían la capa pura.

---

### Tema 4: Capa `domain/` pura e inversión de dependencias · Experto · 45 min

#### Explicación

La regla de oro del diseño *feature-first* es la dirección de dependencias: **`presentation → application → domain ← data`**. La capa **`domain/`** nunca importa `package:flutter/material.dart` ni clientes HTTP como `dio`.

Al mantener **`ProductoModelo`** y las interfaces de repositorio en Dart puro, puedes ejecutar pruebas unitarias en milisegundos, reutilizar reglas de precios en servidores Dart y cambiar la fuente de datos sin tocar la lógica central.

#### Ejemplos

```animacion
fl13-dominio-puro
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Cero imports de `flutter` o `dio` | Mantiene entidades y reglas de negocio agnósticas del framework | Un cambio en UI o librería HTTP rompe modelos de negocio |
| `equals` + `hashCode` verificados | Asegura que reconstruir desde JSON produce la misma clave hash | Colecciones `Set`/`Map` y `Provider` pierden coincidencia de entidades |

<details>
<summary>Red de seguridad: lib/features/catalogo/domain/producto_modelo.dart y test/aurora_m13_features_test.dart completos</summary>

```dart
import 'package:freezed_annotation/freezed_annotation.dart';

part 'producto_modelo.freezed.dart';
part 'producto_modelo.g.dart';

// Enum serializable con respaldo seguro ante valores nuevos del backend
enum EstadoProducto {
  @JsonValue('activo')
  activo,
  @JsonValue('agotado')
  agotado,
  @JsonValue('descontinuado')
  descontinuado,
}

// Capa domain/ pura: PROHIBIDO importar material_ui, flutter o dio aquí
@freezed
abstract class ProductoModelo with _$ProductoModelo {
  const factory ProductoModelo({
    required String sku,
    required String nombre,
    @JsonKey(name: 'precio_centavos') required int precioCentavos,
    @Default(true) bool disponible,
    @JsonKey(unknownEnumValue: EstadoProducto.activo)
    @Default(EstadoProducto.activo)
    EstadoProducto estado,
  }) = _ProductoModelo;

  factory ProductoModelo.fromJson(Map<String, dynamic> json) =>
      _$ProductoModeloFromJson(json);
}
```

```dart
import 'package:aurora_app/features/catalogo/domain/producto_modelo.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('M13: ProductoModelo (@freezed) ofrece igualdad por valor, copyWith, enum seguro y snake_case', () {
    const original = ProductoModelo(
      sku: 'CAF-001',
      nombre: 'Café de Origen',
      precioCentavos: 1490,
    );
    final copia = original.copyWith(precioCentavos: 1590);
    final identico = ProductoModelo.fromJson(original.toJson());
    // Simula un valor nuevo enviado por backend antes de actualizar la app móvil
    final conEnumNuevo = ProductoModelo.fromJson({
      'sku': 'TEE-003',
      'nombre': 'Matcha',
      'precio_centavos': 1120,
      'estado': 'edicion_navidad',
    });

    expect(identico, equals(original));
    expect(identico.hashCode, original.hashCode);
    expect(copia.precioCentavos, 1590);
    expect(original.precioCentavos, 1490);
    expect(original.toJson()['precio_centavos'], 1490);
    expect(conEnumNuevo.estado, EstadoProducto.activo);
  });
}
```

</details>

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m13_features_test.dart --reporter expanded
```

```salida
00:00 +0: M13: ProductoModelo (@freezed) ofrece igualdad por valor, copyWith, enum seguro y snake_case
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Ejecuta `flutter test test/aurora_m13_features_test.dart --reporter expanded` y confirma `00:00 +1: All tests passed!`.
2. **Rompe y comprueba · 2 min:** quita `@Default(true)` en `disponible` dentro de `ProductoModelo`, corre `dart run build_runner build` y observa qué exige ahora el constructor `const factory`.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fl13-freezed
pregunta: ¿Qué resuelve la generación de código con freezed?
opciones:
- La navegación
- [x] Genera modelos inmutables con copyWith, igualdad y (de)serialización, sin escribirlos a mano
- Las animaciones
- El GPS
pista: Menos boilerplate en modelos.
paso: Escribir equals, copyWith y fromJson a mano es tedioso y propenso a errores.
paso: freezed los genera a partir de una definición concisa.
```

```practica
id: fl13-buildrunner
pregunta: ¿Qué comando ejecuta los generadores de código (freezed, json_serializable)?
opciones:
- flutter run
- [x] dart run build_runner build
- flutter test
- dart compile
pista: build_runner orquesta la generación.
paso: Los generadores no corren solos.
paso: build_runner los ejecuta y produce los archivos .g.dart/.freezed.dart.
```
