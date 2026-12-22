# Módulo 1: Dart orientado a objetos, async/await y tu primera pantalla Flutter

> **Objetivo del módulo:** Modelar productos de Tienda Aurora con clases inmutables **`const`** y **`copyWith`**, representar estados de pantalla sin huecos con **`sealed class`**, esperar peticiones con **`async`/`await`** y levantar la app Flutter real **`aurora_app`** probada con `flutter analyze` y `flutter test`.

**Vienes de:** [Módulo 0: Tus primeros pasos en Dart: hablar con la computadora desde cero](/curso/flutter/0).

**Sigues con:** [Módulo 2: Widgets y Layout responsive: restricciones, Row/Column y ListView](/curso/flutter/2).

---

### Tema 1: Clases Dart inmutables, constructores `const` y `copyWith` · Fundamentos · 40 min

#### Explicación

En Flutter los datos fluyen hacia abajo y rara vez se mutan en el sitio. Un modelo inmutable (todos sus campos `final`) habilita constructores **`const`** para que dos objetos idénticos compartan memoria y la interfaz detecte cambios comparando referencias limpias.

Para actualizar un precio sin modificar el producto anterior añadimos **`copyWith(...)`**, devolviendo una instancia nueva con solo los campos cambiados.

#### Ejemplos

```animacion
fl01-const-copywith
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Campos `final` | Garantizan que un producto no cambia tras crearse | El compilador prohíbe usar `const Producto(...)` |
| `const Producto(...)` | Crea instancia canónica en tiempo de compilación | Cada recarga asigna memoria nueva innecesariamente |
| `copyWith(...)` | Clona manteniendo intactos los campos no especificados | Tendrías que reescribir todos los atributos a mano |

**Archivo `modelo_producto.dart` en `~/labs/flutter/aurora-app`:**

```dart
class Producto {
  // Campos final obligatorios para habilitar instancias inmutables y constructor const
  final String sku;
  final String nombre;
  final int precioCentavos;

  const Producto({
    required this.sku,
    required this.nombre,
    required this.precioCentavos,
  });

  // copyWith produce un nuevo objeto alterado sin mutar el estado anterior en UI
  Producto copyWith({String? nombre, int? precioCentavos}) {
    return Producto(
      sku: sku,
      nombre: nombre ?? this.nombre,
      precioCentavos: precioCentavos ?? this.precioCentavos,
    );
  }
}

void main() {
  // Instancia canónica en tiempo de compilación reutilizable entre reconstrucciones
  const cafe = Producto(sku: 'CAF-001', nombre: 'Café de Origen', precioCentavos: 1490);
  final cafeRebajado = cafe.copyWith(precioCentavos: 1290);

  print('Original: ${cafe.sku} (${cafe.precioCentavos} ctv)');
  print('Rebajado: ${cafeRebajado.sku} (${cafeRebajado.precioCentavos} ctv)');
  print('Son la misma referencia: ${identical(cafe, cafeRebajado)}');
}
```

```bash
dart run modelo_producto.dart
```

```salida
Original: CAF-001 (1490 ctv)
Rebajado: CAF-001 (1290 ctv)
Son la misma referencia: false
```

#### Comprueba que funciona

1. Ejecuta `dart run modelo_producto.dart` y confirma `Original: CAF-001 (1490 ctv)`, `Rebajado: CAF-001 (1290 ctv)` y `identical = false`.
2. **Rompe y comprueba · 2 min:** quita `final` de `precioCentavos` en `Producto`; observa el error `Can't define a const constructor for a class with non-final fields`.

---

### Tema 2: Clases selladas (`sealed class`) y `switch` exhaustivo en Dart 3 · Fundamentos · 40 min

#### Explicación

Una pantalla que carga productos suele terminar llena de banderas sueltas (`isLoading`, `hasError`, `items`), creando estados imposibles donde se ve un spinner encima de un mensaje de error.

Con **`sealed class`** en Dart 3 cerramos la jerarquía de estados (`Cargando`, `Listo`, `Fallo`) y dejamos que el **`switch`** exhaustivo nos avise al compilar si olvidamos dibujar algún caso.

#### Ejemplos

```animacion
fl01-sealed-switch
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Est["sealed class EstadoCatalogo"] --> C["Cargando()"]
  Est --> L["Listo(productos)"]
  Est --> F["Fallo(motivo)"]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `sealed class` | Restringe las subclases a este archivo para habilitar chequeo exhaustivo | El compilador no sabría si faltan variantes por cubrir |
| `Listo(:final productos)` | Desestructura el campo directo dentro del `switch` | Obligaría a casts explícitos o variables intermedias |
| Sin rama `default` | Fuerza error de compilación cuando agregas una nueva variante | Un estado nuevo caería en silencio dentro de `default` |

**Archivo `estados_sellados.dart`:**

```dart
// Jerarquía cerrada: el compilador conoce todas las variantes posibles en compilación
sealed class EstadoCatalogo {
  const EstadoCatalogo();
}

final class Cargando extends EstadoCatalogo {
  const Cargando();
}

final class Listo extends EstadoCatalogo {
  final List<String> productos;
  const Listo(this.productos);
}

final class Fallo extends EstadoCatalogo {
  final String motivo;
  const Fallo(this.motivo);
}

// switch exhaustivo sin default: si mañana agregas otro estado, Dart avisa al compilar
String describirEstado(EstadoCatalogo estado) => switch (estado) {
  Cargando() => 'Cargando catálogo...',
  Listo(:final productos) => 'Catálogo listo (${productos.length} productos)',
  Fallo(:final motivo) => 'Error al cargar: $motivo',
};

void main() {
  print(describirEstado(const Cargando()));
  print(describirEstado(const Listo(['CAF-001 · Café de Origen', 'PAN-002 · Masa Madre'])));
  print(describirEstado(const Fallo('Sin conexión con aurora-api')));
}
```

```bash
dart run estados_sellados.dart
```

```salida
Cargando catálogo...
Catálogo listo (2 productos)
Error al cargar: Sin conexión con aurora-api
```

#### Comprueba que funciona

1. Ejecuta `dart run estados_sellados.dart` y valida los tres estados impresos en orden.
2. **Rompe y comprueba · 2 min:** añade `final class Vacio extends EstadoCatalogo {}` sin agregarla al `switch` y comprueba el error de exhaustividad del compilador de Dart.

---

### Tema 3: Asincronía sin congelar pantallas: `Future`, `async`, `await` y `try/catch` · Fundamentos · 45 min

#### Explicación

Consultar un catálogo por HTTP o leer disco lleva decenas o cientos de milisegundos. Si el código detuviera el hilo de interfaz, las animaciones de Flutter caerían por debajo de 60 FPS dando sensación de app trabada.

Marcando la función como **`async`** y esperando con **`await`**, el programa cede el control mientras llega el **`Future`** y captura fallos de red limpiamente dentro de **`try/catch`**.

#### Ejemplos

```animacion
fl01-future-async
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `Future<List<String>>` | Representa un resultado que llegará después sin bloquear | Congelaría la UI esperando I/O |
| `await` | Desenvuelve el resultado real dentro de un bloque `async` | Imprime `Instance of 'Future<...>'` en vez de los datos |
| `try / catch` | Atrapa excepciones asíncronas para mostrar un respaldo amigable | Excepción no capturada termina la app o rompe la pantalla |

**Archivo `catalogo_async.dart`:**

```dart
// Simula latencia de red sin congelar el hilo principal de Flutter
Future<List<String>> consultarCatalogo({bool simularFallo = false}) async {
  await Future<void>.delayed(const Duration(milliseconds: 60));
  if (simularFallo) {
    throw Exception('Timeout de 5000 ms al conectar con /api/catalogo');
  }
  return ['CAF-001', 'PAN-002', 'TEE-003'];
}

Future<void> main() async {
  print('1. Solicitando catálogo sin bloquear UI...');
  try {
    // await suspende solo esta función y reanuda cuando llega la respuesta
    final items = await consultarCatalogo();
    print('2. Recibidos ${items.length} SKUs: ${items.join(', ')}');
  } catch (error) {
    print('2. Capturado error de red: $error');
  }

  try {
    await consultarCatalogo(simularFallo: true);
  } catch (error) {
    // Capturar la excepción evita caídas silenciosas y permite mostrar botón Reintentar
    print('3. Respaldo activado tras fallo controlado -> $error');
  }
}
```

```bash
dart run catalogo_async.dart
```

```salida
1. Solicitando catálogo sin bloquear UI...
2. Recibidos 3 SKUs: CAF-001, PAN-002, TEE-003
3. Respaldo activado tras fallo controlado -> Exception: Timeout de 5000 ms al conectar con /api/catalogo
```

#### Comprueba que funciona

1. Ejecuta `dart run catalogo_async.dart` y confirma que primero llegan los 3 SKUs y luego se captura el timeout sin abortar la ejecución.
2. **Rompe y comprueba · 2 min:** quita temporalmente `await` en `final items = await consultarCatalogo();` y observa `Instance of 'Future<List<String>>'`.

---

### Tema 4: Tu primera app Flutter real (`aurora_app`): `MaterialApp`, `Scaffold` y `flutter test` · Fundamentos · 50 min

#### Explicación

Ahora damos el salto a Flutter real creando el proyecto **`aurora_app`**, que evolucionará durante todo el curso. En **Flutter 3.50.1**, `flutter create` incorpora **`package:material_ui/material_ui.dart`** (`material_ui: ^1.1.0` en `pubspec.yaml`), señalando el import clásico `package:flutter/material.dart` como obsoleto en `flutter analyze`.

Todo árbol visual necesita un widget raíz **`MaterialApp`** (navegación, idioma, tema Material 3) y un **`Scaffold`** por pantalla (`appBar` + `body`).

#### Ejemplos

```animacion
fl01-primera-app-scaffold
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `material_ui/material_ui.dart` | Import Material 3 vigente en Flutter 3.50 sin advertencias en analyze | `flutter/material.dart` arroja `deprecated_member_use` |
| `MaterialApp` | Provee `Directionality`, `MediaQuery`, tema y enrutador base | Lanzaría `No Directionality widget found` con un `Text` |
| `Scaffold` | Estructura barra superior (`appBar`), cuerpo (`body`) y lienzo Material | Los widgets Material quedan sin superficie ni tipografía coherente |

**`lib/main.dart` mínimo de arranque en `aurora_app`:**

```dart
import 'package:material_ui/material_ui.dart';

void main() {
  // runApp infla el widget raíz dentro de MaterialApp con soporte Material 3
  runApp(const AuroraApp());
}

class AuroraApp extends StatelessWidget {
  const AuroraApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Tienda Aurora',
      // colorSchemeSeed genera paleta accesible Material 3 a partir de un color base
      theme: ThemeData(colorSchemeSeed: Colors.indigo, useMaterial3: true),
      home: Scaffold(
        appBar: AppBar(title: const Text('Tienda Aurora')),
        body: const Center(child: Text('CAF-001 · Café de Origen')),
      ),
    );
  }
}
```

<details>
<summary>Red de seguridad: dependencias vigentes en pubspec.yaml y prueba inicial de widgets</summary>

```yaml
dependencies:
  flutter:
    sdk: flutter
  # Paquete Material desacoplado oficial que flutter create 3.50 incluye por defecto
  material_ui: ^1.1.0
  cupertino_icons: ^1.0.8
```

```dart
import 'package:aurora_app/main.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('M1: AuroraApp renderiza MaterialApp, AppBar y catálogo inicial', (tester) async {
    // pumpWidget monta el árbol en memoria para verificar texto y layout sin emulador
    await tester.pumpWidget(const AuroraApp());
    expect(find.text('Tienda Aurora'), findsOneWidget);
    expect(find.text('CAF-001'), findsOneWidget);
  });
}
```

</details>

```bash
cd ~/labs/flutter/aurora-app
flutter create --org co.aurora --platforms=macos,web aurora_app
cd aurora_app && rm -f test/widget_test.dart
flutter analyze && flutter test
```

```salida
Analyzing aurora_app...
No issues found! (ran in 3.5s)
00:00 +1: M1: AuroraApp renderiza MaterialApp, AppBar y catálogo inicial
```

#### Comprueba que funciona

1. Crea `aurora_app`, sustituye `lib/main.dart`, ejecuta `flutter analyze && flutter test` y confirma `No issues found!`.
2. **Prueba en caliente · 2 min:** ejecuta `flutter run -d chrome` (o `-d macos`), cambia el título `'Tienda Aurora'` por `'Aurora Café'`, guarda el archivo y presiona **`r` (Hot Reload)** en la terminal para ver la pantalla actualizada sin reiniciar el estado.
3. **Rompe y comprueba · 2 min:** pasa `const Text('Tienda Aurora')` directo a `runApp(...)` sin `MaterialApp` ni `Scaffold` y observa la excepción real `No Directionality widget found` al correr `flutter test`.

![Captura real de aurora_app corriendo en navegador con AppBar y tarjetas Material 3](./figures/01-aurora-catalogo-movil.png)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fl1-await
pregunta: Dentro de una función async, ¿qué palabra espera el resultado de un Future sin bloquear la UI?
texto: await
pista: Va junto a async.
paso: Un Future representa un valor que llegará después.
paso: await espera ese resultado sin congelar la aplicación.
```

```practica
id: fl1-widget
pregunta: En Flutter, ¿cuál es la pieza básica de la interfaz?
texto: Widget
pista: Todo lo visible es uno.
paso: Flutter no usa HTML.
paso: Construye la UI componiendo Widgets.
```
