# Módulo 13: Generación de código (`build_runner`, `freezed`, `json_serializable`) y arquitectura por features

> **Objetivo del módulo:** Escalar `aurora_app` con modelos inmutables de igualdad por valor (**`freezed`** / **`copyWith`** + **`Object.hash`**), contratos JSON **`snake_case`** seguros (**`json_serializable`**) y arquitectura ***feature-first*** con una capa **`domain/`** 100 % Dart puro validada en **Flutter 3.50.1** y **Dart 3.14.0**.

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

**Igualdad estructural y `copyWith` en `lib/features/catalogo/domain/producto_modelo.dart`:**

```dart
// Equivalente exacto al código generado por @freezed para copyWith e igualdad por valor
ProductoModelo copyWith({String? nombre, int? precioCentavos, bool? disponible}) {
  return ProductoModelo(
    sku: sku,
    nombre: nombre ?? this.nombre,
    precioCentavos: precioCentavos ?? this.precioCentavos,
    disponible: disponible ?? this.disponible,
  );
}

// Igualdad estructural indispensable para que Riverpod/Freezed eviten reconstrucciones duplicadas
@override
bool operator ==(Object other) =>
    identical(this, other) ||
    other is ProductoModelo &&
        sku == other.sku &&
        nombre == other.nombre &&
        precioCentavos == other.precioCentavos &&
        disponible == other.disponible;

@override
int get hashCode => Object.hash(sku, nombre, precioCentavos, disponible);
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter analyze lib/features/catalogo/domain/producto_modelo.dart
```

```salida
Analyzing producto_modelo.dart...
No issues found! (ran in 1.7s)
```

#### Comprueba que funciona

1. Crea `lib/features/catalogo/domain/producto_modelo.dart` con todos sus campos `final`, `copyWith`, `operator ==` y `hashCode`.
2. **Rompe y comprueba · 2 min:** quita `precioCentavos == other.precioCentavos` en `operator ==` y comprueba cómo un cambio de precio pasa desapercibido en `equals(original)`.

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

**Mapeo `snake_case` en `ProductoModelo.fromJson` y `toJson`:**

```dart
factory ProductoModelo.fromJson(Map<String, dynamic> json) {
  final sku = json['sku'] as String;
  final nombre = json['nombre'] as String;
  // Simula @JsonKey(name: 'precio_centavos') en contratos snake_case de backend
  final precio = json['precio_centavos'] as int;
  final disponible = (json['disponible'] as bool?) ?? true;
  return ProductoModelo(
    sku: sku,
    nombre: nombre,
    precioCentavos: precio,
    disponible: disponible,
  );
}

Map<String, dynamic> toJson() => {
      'sku': sku,
      'nombre': nombre,
      'precio_centavos': precioCentavos,
      'disponible': disponible,
    };
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m13_features_test.dart --plain-name "snake_case"
```

```salida
00:00 +0: M13: ProductoModelo ofrece igualdad por valor, copyWith y mapeo snake_case
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Verifica en `ProductoModelo` que `toJson()['precio_centavos']` devuelve `1490` y que `ProductoModelo.fromJson(original.toJson())` es igual a `original`.
2. **Rompe y comprueba · 2 min:** cambia `'precio_centavos'` por `'precioCentavos'` en `toJson()` y confirma cómo falla `aurora_m13_features_test.dart` al instante.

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
// Capa domain/ pura: PROHIBIDO importar material_ui, flutter o dio aquí
class ProductoModelo {
  final String sku;
  final String nombre;
  final int precioCentavos;
  final bool disponible;

  const ProductoModelo({
    required this.sku,
    required this.nombre,
    required this.precioCentavos,
    this.disponible = true,
  });

  // Equivalente exacto al código generado por @freezed para copyWith e igualdad por valor
  ProductoModelo copyWith({String? nombre, int? precioCentavos, bool? disponible}) {
    return ProductoModelo(
      sku: sku,
      nombre: nombre ?? this.nombre,
      precioCentavos: precioCentavos ?? this.precioCentavos,
      disponible: disponible ?? this.disponible,
    );
  }

  factory ProductoModelo.fromJson(Map<String, dynamic> json) {
    final sku = json['sku'] as String;
    final nombre = json['nombre'] as String;
    // Simula @JsonKey(name: 'precio_centavos') en contratos snake_case de backend
    final precio = json['precio_centavos'] as int;
    final disponible = (json['disponible'] as bool?) ?? true;
    return ProductoModelo(
      sku: sku,
      nombre: nombre,
      precioCentavos: precio,
      disponible: disponible,
    );
  }

  Map<String, dynamic> toJson() => {
        'sku': sku,
        'nombre': nombre,
        'precio_centavos': precioCentavos,
        'disponible': disponible,
      };

  // Igualdad estructural indispensable para que Riverpod/Freezed eviten reconstrucciones duplicadas
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ProductoModelo &&
          sku == other.sku &&
          nombre == other.nombre &&
          precioCentavos == other.precioCentavos &&
          disponible == other.disponible;

  @override
  int get hashCode => Object.hash(sku, nombre, precioCentavos, disponible);
}
```

```dart
import 'package:aurora_app/features/catalogo/domain/producto_modelo.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('M13: ProductoModelo ofrece igualdad por valor, copyWith y mapeo snake_case', () {
    // Valida inmutabilidad, copia parcial y simetría JSON snake_case en la capa domain/
    const original = ProductoModelo(sku: 'CAF-001', nombre: 'Café', precioCentavos: 1490);
    final copia = original.copyWith(precioCentavos: 1590);
    final identico = ProductoModelo.fromJson(original.toJson());

    expect(identico, equals(original));
    expect(identico.hashCode, original.hashCode);
    expect(copia.precioCentavos, 1590);
    expect(original.precioCentavos, 1490);
    expect(original.toJson()['precio_centavos'], 1490);
  });
}
```

</details>

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m13_features_test.dart --reporter expanded
```

```salida
00:00 +0: M13: ProductoModelo ofrece igualdad por valor, copyWith y mapeo snake_case
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Ejecuta `flutter test test/aurora_m13_features_test.dart --reporter expanded` y confirma `00:00 +1: All tests passed!`.
2. **Rompe y comprueba · 2 min:** omite `disponible` en `hashCode` (`Object.hash(sku, nombre, precioCentavos)`) y explica por qué rompería el contrato `==`/`hashCode` al guardar productos disponibles y agotados en un `Set<ProductoModelo>`.
