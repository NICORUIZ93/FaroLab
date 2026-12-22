# Módulo 14: Internacionalización (ARB, plurales, `intl`) y calidad estricta (`analysis_options.yaml`)

> **Objetivo del módulo:** Preparar `aurora_app` para múltiples idiomas y mercados usando archivos **ARB** con plurales **ICU**, formateo regional de moneda con **`intl 0.20.3`**, reglas estrictas de tipado en **`analysis_options.yaml`** y puerta automática en **CI** sobre **Flutter 3.50.1** y **Dart 3.14.0**.

**Vienes de:** [Módulo 13: Generación de código (`build_runner`, `freezed`, `json_serializable`) y arquitectura por features](/curso/flutter/13).

**Sigues con:** [Módulo 15: Rendimiento nativo: `Isolate.run`, `Isolate.spawn`, `dart:ffi` y perfilado 60/120 FPS](/curso/flutter/15).

---

### Tema 1: Traducciones tipadas con archivos ARB y plurales ICU · Experto · 45 min

#### Explicación

Concatenar cadenas en la UI como `"Tienes " + n + " productos"` produce textos rotos como `"Tienes 1 productos"` y falla por completo en idiomas donde el orden gramatical o las formas plurales cambian.

Usando archivos **ARB** (`app_es.arb` y `app_en.arb`) con sintaxis **ICU** (`{count, plural, =0{...} =1{...} other{...}}`) y **`Intl.plural`** / `flutter gen-l10n`, cada idioma controla sus propias reglas gramaticales con verificación de tipos en compilación.

#### Ejemplos

```animacion
fl14-arb-plurales
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  ARB["app_es.arb + app_en.arb (ICU)"] -->|"gen-l10n / Intl"| L10n["FormateadorLocal tipado"]
  Code["Código Dart"] -->|"analysis_options.yaml (strict)"| Lint["flutter analyze --fatal-infos"]
  Lint --> CI["dart format + flutter test (CI)"]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `"@@locale": "es"` / `"en"` | Declara el idioma oficial de cada diccionario ARB | `gen-l10n` no puede asociar traducciones ni validar cobertura |
| `{count, plural, =0{...} =1{...} other{...}}` | Expresa todas las variantes numéricas según gramática local | Aparecen frases rotas como `"0 productos"` o `"1 productos"` |
| `@itemsEnCarrito.placeholders` | Tipa `count` como `int` para el generador de métodos Dart | El generador trata el parámetro como `Object` sin seguridad |

**Diccionario español `lib/l10n/app_es.arb` (5 líneas válidas):**

```json
{
  "@@locale": "es", "tituloApp": "Tienda Aurora",
  "itemsEnCarrito": "{count, plural, =0{Carrito vacío} =1{1 producto en tu carrito} other{{count} productos en tu carrito}}",
  "@itemsEnCarrito": { "placeholders": { "count": { "type": "int" } } }
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m14_i18n_test.dart --plain-name "plurales"
```

```salida
00:00 +0: M14: ARB locales validan plurales ICU y FormateadorLocal formatea con intl
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Crea `lib/l10n/app_es.arb` y `lib/l10n/app_en.arb` verificando que ambos declaran `@@locale` y la clave `itemsEnCarrito` con placeholders tipados.
2. **Rompe y comprueba · 2 min:** cambia `one: '1 producto en tu carrito'` en `FormateadorLocal.resumenCarritoEs` por `'1 productos'` y confirma cómo lo detecta la prueba unitaria.

---

### Tema 2: Formateo regional de moneda y fechas con `intl 0.20.3` · Experto · 45 min

#### Explicación

Almacenar precios como `double` provoca errores de redondeo binario y formatearlos con `toStringAsFixed(2)` ignora si el país usa punto o coma decimal. La regla profesional es guardar precios en **centavos (`int`)** y fechas en **UTC**.

En la capa de presentación, **`FormateadorLocal`** usa **`NumberFormat.currency`** del paquete **`intl 0.20.3`** y **`initializeDateFormatting`** para adaptar separadores de miles, símbolo monetario y fechas exactas al `locale` del cliente.

#### Ejemplos

```animacion
fl14-intl-moneda
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `centavos / 100` al final | Mantiene aritmética exacta en `int` hasta el renderizado visual | Sumas en coma flotante generan centavos fantasma (`14.899999`) |
| `NumberFormat.currency(locale, symbol)` | Aplica formato de miles, decimales y posición del símbolo | Precios en inglés o español muestran separadores invertidos |
| `await initializeDateFormatting('es_CO')` | Carga tablas regionales antes de usar `DateFormat` fuera de `MaterialApp` | Lanzaría `LocaleDataException` en pruebas unitarias headless |

**Helper de formato `lib/l10n/formateador_local.dart`:**

```dart
import 'package:intl/intl.dart';

class FormateadorLocal {
  // Intl adapta separador de miles, símbolo monetario y decimales según región exacta
  static String monedaDesdeCentavos({
    required int centavos,
    required String locale,
    required String simbolo,
  }) {
    final formato = NumberFormat.currency(
      locale: locale,
      symbol: simbolo,
      decimalDigits: 2,
    );
    return formato.format(centavos / 100);
  }

  // Plural ICU oficial evita concatenar "if (n == 1)" que falla en idiomas complejos
  static String resumenCarritoEs(int count) {
    return Intl.plural(
      count,
      zero: 'Carrito vacío',
      one: '1 producto en tu carrito',
      other: '$count productos en tu carrito',
    );
  }
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter pub add intl && flutter analyze lib/l10n/formateador_local.dart
```

```salida
+ intl 0.20.3
Analyzing formateador_local.dart...
No issues found! (ran in 1.9s)
```

#### Comprueba que funciona

1. Instala `intl` (`0.20.3`), crea `lib/l10n/formateador_local.dart` y verifica que `monedaDesdeCentavos(centavos: 1490, locale: 'en_US', simbolo: '\$')` devuelve `'$14.90'`.
2. **Rompe y comprueba · 2 min:** pasa `decimalDigits: 0` en `NumberFormat.currency` y observa cómo falla la aserción de `$14.90` al truncar los centavos.

---

### Tema 3: Reglas estrictas de tipado y fugas en `analysis_options.yaml` · Experto · 45 min

#### Explicación

Sin reglas estrictas, Dart infiere `dynamic` silenciosamente en colecciones vacías y permite llamar funciones `async` sin `await`, ocultando fallos silenciosos y fugas de `StreamSubscription` hasta que llegan a producción.

Configurando **`strict-casts`**, **`strict-inference`**, **`strict-raw-types`** y elevando **`unawaited_futures`** y **`cancel_subscriptions`** a `error` en **`analysis_options.yaml`** (excluyendo `**/*.g.dart` y `**/*.freezed.dart`), el analizador frena estos bugs antes del commit.

#### Ejemplos

```animacion
fl14-analysis-options
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `strict-casts` / `strict-inference` | Prohíbe conversiones implícitas desde `dynamic` y tipos crudos | Mapas o listas sin tipo propagan errores de cast en ejecución |
| `unawaited_futures: error` | Exige `await` o `unawaited(...)` en toda llamada asíncrona | Errores en operaciones asíncronas olvidadas fallan en silencio |
| `exclude: ["**/*.g.dart", "**/*.freezed.dart"]` | Evita falsos avisos sobre archivos generados por `build_runner` | La salida de análisis se llena de ruido fuera de tu control |

**Configuración estricta en `analysis_options.yaml`:**

```yaml
include: package:flutter_lints/flutter.yaml

analyzer:
  # Evita analizar código generado automáticamente por build_runner
  exclude:
    - "build/**"
    - "**/*.g.dart"
    - "**/*.freezed.dart"
  language:
    strict-casts: true
    strict-inference: true
    strict-raw-types: true
  errors:
    unawaited_futures: error
    cancel_subscriptions: error

linter:
  rules:
    prefer_const_constructors: true
    prefer_final_locals: true
    unawaited_futures: true
    cancel_subscriptions: true
    avoid_print: true
    always_declare_return_types: true
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter analyze --fatal-infos
```

```salida
Analyzing aurora_app...
No issues found! (ran in 2.3s)
```

#### Comprueba que funciona

1. Configura `analysis_options.yaml` en la raíz de `~/labs/flutter/aurora-app/aurora_app` y valida que `flutter analyze --fatal-infos` termina sin incidencias.
2. **Rompe y comprueba · 2 min:** agrega un `Future<void>.delayed(Duration.zero);` sin `await` dentro de una función en un archivo temporal y observa el error inmediato por `unawaited_futures`.

---

### Tema 4: Puerta de calidad automatizada con `dart fix` y CI · Experto · 45 min

#### Explicación

Mantener reglas estrictas manualmente en un equipo es tedioso si cada desarrollador formatea distinto o corrige lints uno por uno. **`dart fix --apply`** resuelve automáticamente cientos de mejoras seguras como `prefer_const_constructors` y `prefer_final_locals`.

Combinado en integración continua (CI) con **`dart format --output=none --set-exit-if-changed .`**, **`flutter analyze --fatal-infos`** y **`flutter test`**, ningún cambio con advertencias o formato roto entra a la rama principal.

#### Ejemplos

```animacion
fl14-dart-fix-ci
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `dart fix --apply` | Aplica automáticamente correcciones seguras de lints nuevos | Migrar proyectos a reglas estrictas consume horas manuales |
| `dart format --set-exit-if-changed .` | Falla el CI si alguien olvidó formatear antes de subir su PR | Los diffs futuros se ensucian con cambios de espacios ajenos |
| `flutter analyze --fatal-infos` | Trata incluso avisos `info` como fallo bloqueante en CI | Se acumulan advertencias ignoradas hasta ocultar bugs reales |

<details>
<summary>Red de seguridad: lib/l10n/app_es.arb, lib/l10n/app_en.arb, lib/l10n/formateador_local.dart y test/aurora_m14_i18n_test.dart completos</summary>

```json
{
  "@@locale": "es", "tituloApp": "Tienda Aurora",
  "itemsEnCarrito": "{count, plural, =0{Carrito vacío} =1{1 producto en tu carrito} other{{count} productos en tu carrito}}",
  "@itemsEnCarrito": { "placeholders": { "count": { "type": "int" } } }
}
```

```json
{
  "@@locale": "en", "tituloApp": "Aurora Store",
  "itemsEnCarrito": "{count, plural, =0{Empty cart} =1{1 item in your cart} other{{count} items in your cart}}",
  "@itemsEnCarrito": { "placeholders": { "count": { "type": "int" } } }
}
```

```dart
import 'package:intl/intl.dart';

class FormateadorLocal {
  // Intl adapta separador de miles, símbolo monetario y decimales según región exacta
  static String monedaDesdeCentavos({
    required int centavos,
    required String locale,
    required String simbolo,
  }) {
    final formato = NumberFormat.currency(
      locale: locale,
      symbol: simbolo,
      decimalDigits: 2,
    );
    return formato.format(centavos / 100);
  }

  // Plural ICU oficial evita concatenar "if (n == 1)" que falla en idiomas complejos
  static String resumenCarritoEs(int count) {
    return Intl.plural(
      count,
      zero: 'Carrito vacío',
      one: '1 producto en tu carrito',
      other: '$count productos en tu carrito',
    );
  }
}
```

```dart
import 'dart:convert';
import 'dart:io';
import 'package:aurora_app/l10n/formateador_local.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';

void main() {
  test('M14: ARB locales validan plurales ICU y FormateadorLocal formatea con intl', () async {
    // Inicializa tablas regionales antes de validar formatos y plurales
    await initializeDateFormatting('es_CO');
    final esArb = jsonDecode(File('lib/l10n/app_es.arb').readAsStringSync()) as Map<String, dynamic>;
    final enArb = jsonDecode(File('lib/l10n/app_en.arb').readAsStringSync()) as Map<String, dynamic>;

    expect(esArb['@@locale'], 'es');
    expect(enArb['@@locale'], 'en');
    expect(FormateadorLocal.resumenCarritoEs(0), 'Carrito vacío');
    expect(FormateadorLocal.resumenCarritoEs(1), '1 producto en tu carrito');
    expect(FormateadorLocal.resumenCarritoEs(3), '3 productos en tu carrito');

    final precioUsd = FormateadorLocal.monedaDesdeCentavos(
      centavos: 1490,
      locale: 'en_US',
      simbolo: '\$',
    );
    expect(precioUsd, '\$14.90');
  });
}
```

</details>

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m14_i18n_test.dart --reporter expanded
```

```salida
00:00 +0: M14: ARB locales validan plurales ICU y FormateadorLocal formatea con intl
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Ejecuta `flutter test test/aurora_m14_i18n_test.dart --reporter expanded` y confirma `00:00 +1: All tests passed!`.
2. **Prueba en caliente · 2 min:** arranca `flutter run -d chrome`, modifica una cadena en `lib/l10n/app_es.arb` (o alterna `locale` a `'en'`) y presiona **`r` (Hot Reload)** para ver el cambio de idioma instantáneo sin perder pantalla.
3. **Rompe y comprueba · 2 min:** cambia `"@@locale": "en"` en `lib/l10n/app_en.arb` por `"fr"` y confirma cómo `aurora_m14_i18n_test.dart` atrapa de inmediato el desajuste de idioma.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fl14-arb
pregunta: Para traducir la app a varios idiomas, los textos se guardan en archivos...
texto: ARB
texto: .arb
pista: Application Resource Bundle.
paso: Los textos no se dejan fijos en el código.
paso: Se guardan en archivos ARB por idioma y se cargan con intl.
```

```practica
id: fl14-analysis
pregunta: ¿Qué archivo configura las reglas de análisis estático (linter) del proyecto?
texto: analysis_options.yaml
pista: "analysis options".
paso: El linter avisa de errores y malas prácticas.
paso: analysis_options.yaml define qué reglas se aplican y su severidad.
```
