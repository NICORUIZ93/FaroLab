# Módulo 15: Rendimiento nativo: `Isolate.run`, `Isolate.spawn`, `dart:ffi` y perfilado 60/120 FPS

> **Objetivo del módulo:** Mantener la interfaz de `aurora_app` fluida a 60/120 FPS sobre **Flutter 3.50.1** y **Dart 3.14.0**: mover decodificación JSON pesada a otro núcleo con **`Isolate.run`**, orquestar workers con **`Isolate.spawn`**, operar memoria nativa C sin fugas con **`dart:ffi`** + **`ffi 2.2.0`** (`calloc` / `free`) y perfilar en modo **`--profile`**.

**Vienes de:** [Módulo 14: Internacionalización (ARB, plurales, `intl`) y calidad estricta (`analysis_options.yaml`)](/curso/flutter/14).

**Sigues con:** [Módulo 16: Compras dentro de la app (`in_app_purchase`), suscripciones y verificación en servidor](/curso/flutter/16).

---

### Tema 1: Concurrencia sin bloqueos de UI con `Isolate.run` · Experto · 45 min

#### Explicación

Marcar una función como `async` **no crea otro hilo**: sigue corriendo en el isolate principal de interfaz. Si `jsonDecode` procesa 2 000 productos durante más de `16 ms`, el hilo de UI no puede dibujar a tiempo y la animación da saltos (*jank*).

Con **`Isolate.run`**, Dart lanza un isolate secundario con memoria propia (cero *race conditions*), ejecuta **`parsearCatalogoEnSegundoPlano`** en otro núcleo de CPU, devuelve la lista de **`ProductoModelo`** y cierra el worker automáticamente.

#### Ejemplos

```animacion
fl15-isolate-run
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  UI["UI Isolate (16.6 ms @ 60 FPS)"] -->|"Isolate.run(jsonCrudo)"| W1["Isolate secundario (jsonDecode)"]
  W1 -->|"List<ProductoModelo>"| UI
  UI <-->|"ReceivePort / SendPort"| W2["Worker Isolate (Isolate.spawn)"]
  Dart["Código Dart"] -->|"dart:ffi (calloc + free)"| C["Heap nativo C (ffi 2.2.0)"]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `Isolate.run(() { ... })` | Ejecuta trabajo puntual de CPU (>16 ms) en otro núcleo y se autodestruye | El parseo masivo de JSON congela animaciones y gestos en UI |
| `Map<String, dynamic>.from(e as Map)` | Normaliza cada elemento antes de llamar `ProductoModelo.fromJson` | Tipos de mapa genéricos sin parametrizar fallan en `strict-casts` |
| Sin captura de `BuildContext` | Solo datos transferibles pueden cruzar la frontera entre isolates | Capturar widgets o sockets lanza `Invalid argument in isolate message` |

**Decodificación paralela en `lib/core/parser_catalogo_isolate.dart`:**

```dart
import 'dart:convert';
import 'dart:isolate';
import '../features/catalogo/domain/producto_modelo.dart';

// Isolate.run mueve decodificación JSON pesada a otro núcleo sin congelar el hilo UI
Future<List<ProductoModelo>> parsearCatalogoEnSegundoPlano(String jsonCrudo) {
  return Isolate.run(() {
    final lista = jsonDecode(jsonCrudo) as List<dynamic>;
    return lista
        .map((e) => ProductoModelo.fromJson(Map<String, dynamic>.from(e as Map)))
        .toList();
  });
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter analyze lib/core/parser_catalogo_isolate.dart
```

```salida
Analyzing parser_catalogo_isolate.dart...
No issues found! (ran in 1.8s)
```

#### Comprueba que funciona

1. Implementa `parsearCatalogoEnSegundoPlano` en `lib/core/parser_catalogo_isolate.dart` reutilizando `ProductoModelo.fromJson`.
2. **Rompe y comprueba · 2 min:** intenta capturar un `ReceivePort` externo o un `Socket` dentro del closure de `Isolate.run` y comprueba el error inmediato en ejecución por objeto no transferible.

---

### Tema 2: Workers persistentes con `Isolate.spawn`, `SendPort` y `ReceivePort` · Experto · 45 min

#### Explicación

Levantar un isolate nuevo cuesta un par de milisegundos. Si necesitas enviar múltiples mensajes o mantener un estado pesado en memoria, **`Isolate.spawn`** abre un trabajador persistente comunicado mediante puertos **`ReceivePort`** y **`SendPort`**.

Cerrar siempre **`puertoRespuesta.close()`** y ejecutar **`isolate.kill(priority: Isolate.immediate)`** dentro de un bloque **`finally`** garantiza que ningún puerto abierto mantenga colgado el proceso ni filtre memoria al terminar.

#### Ejemplos

```animacion
fl15-isolate-spawn
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `Isolate.spawn(_puntoEntradaWorker, ...)` | Inicia un isolate con función de nivel superior o `static` | Métodos de instancia no pueden ser punto de entrada del worker |
| `ReceivePort` / `SendPort` | Establecen el *handshake* y el canal de respuesta por solicitud | El isolate principal no sabe a qué buzón enviar las tareas |
| `finally { close(); kill(); }` | Garantiza liberación inmediata tras recibir el resultado o fallar | Puertos abiertos impiden finalizar tests y dejan isolates zombis |

**Worker bidireccional en `lib/core/parser_catalogo_isolate.dart`:**

```dart
// Worker persistente con Isolate.spawn para múltiples mensajes sin recrear el isolate
Future<int> ejecutarWorkerSuma(List<int> valores) async {
  final puertoRespuesta = ReceivePort();
  final isolate = await Isolate.spawn(_puntoEntradaWorker, puertoRespuesta.sendPort);
  try {
    final canalEnvio = await puertoRespuesta.first as SendPort;
    final receptorResultado = ReceivePort();
    canalEnvio.send([valores, receptorResultado.sendPort]);
    return await receptorResultado.first as int;
  } finally {
    puertoRespuesta.close();
    isolate.kill(priority: Isolate.immediate);
  }
}

void _puntoEntradaWorker(SendPort padre) {
  final entrada = ReceivePort();
  padre.send(entrada.sendPort);
  entrada.listen((mensaje) {
    final partes = mensaje as List<dynamic>;
    final numeros = partes[0] as List<int>;
    final responder = partes[1] as SendPort;
    final total = numeros.fold<int>(0, (acc, n) => acc + n);
    responder.send(total);
    entrada.close();
  });
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m15_isolates_ffi_test.dart --plain-name "Isolate.spawn"
```

```salida
00:00 +0: M15: Isolate.run, Isolate.spawn y dart:ffi (calloc + free) ejecutan sin bloquear
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Añade `ejecutarWorkerSuma` y `_puntoEntradaWorker` en `lib/core/parser_catalogo_isolate.dart` verificando el resultado `700` para `[100, 250, 350]`.
2. **Rompe y comprueba · 2 min:** quita `entrada.close();` dentro de `_puntoEntradaWorker` y observa por qué el bloque `finally` con `isolate.kill(priority: Isolate.immediate)` evita que el worker quede vivo.

---

### Tema 3: Enlace directo C/Rust con `dart:ffi`, `calloc` y `free` (`ffi 2.2.0`) · Experto · 45 min

#### Explicación

Cuando una app invoca algoritmos criptográficos, de audio o compresión en C/Rust miles de veces por segundo, serializar mensajes por `MethodChannel` resulta demasiado lento. **`dart:ffi`** enlaza bibliotecas nativas y lee memoria C directamente.

El recolector de basura de Dart **no gestiona memoria nativa**: todo bloque reservado con **`calloc<ffi.Int32>(2)`** del paquete **`ffi 2.2.0`** debe liberarse explícitamente con **`calloc.free(puntero)`** dentro de **`finally`**.

#### Ejemplos

```animacion
fl15-dart-ffi-calloc
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `import 'dart:ffi' as ffi;` | Expone tipos nativos (`Int32`, `Pointer`) sin colisión de nombres | No puedes describir estructuras ni firmas binarias C en Dart |
| `calloc<ffi.Int32>(2)` (`ffi 2.2.0`) | Reserva y limpia a cero un arreglo contiguo en el heap nativo C | Sin reservar memoria nativa no puedes pasar punteros a librerías C |
| `finally { calloc.free(puntero); }` | Libera el puntero nativo incluso si ocurre una excepción previa | Fugas crecientes de RAM invisibles para el Garbage Collector |

**Reserva y liberación segura en `sumarEnMemoriaNativaFfi`:**

```dart
// Enlace nativo directo con dart:ffi asegurando liberación en finally (cero fugas C heap)
int sumarEnMemoriaNativaFfi(int a, int b) {
  final puntero = calloc<ffi.Int32>(2);
  try {
    puntero[0] = a;
    puntero[1] = b;
    return puntero[0] + puntero[1];
  } finally {
    // Obligatorio: la memoria nativa NO la recoge el Garbage Collector de Dart
    calloc.free(puntero);
  }
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter pub add ffi && flutter analyze lib/core/parser_catalogo_isolate.dart
```

```salida
+ ffi 2.2.0
Analyzing parser_catalogo_isolate.dart...
No issues found! (ran in 1.9s)
```

#### Comprueba que funciona

1. Agrega `ffi` (`2.2.0`) y verifica que `sumarEnMemoriaNativaFfi(1490, 510)` devuelve `2000` liberando el puntero en `finally`.
2. **Rompe y comprueba · 2 min:** pasa `calloc<ffi.Int32>(1)` mientras escribes `puntero[1] = b` en una prueba aislada para entender por qué los límites de memoria en C deben respetarse estrictamente sin protección del VM.

---

### Tema 4: Diagnóstico de frames (60/120 FPS), DevTools CPU Profiler y pruebas · Experto · 45 min

#### Explicación

Medir fluidez en modo Debug engaña porque ejecuta código JIT sin optimizar y aserciones activas. El perfilado real siempre se hace en dispositivo físico compilado con **`flutter run --profile`** observando el presupuesto de frame: **`16.6 ms`** para **60 FPS** u **`8.3 ms`** para **120 FPS**.

Usa el **Frame Rendering Chart** y **CPU Profiler** de Flutter DevTools para identificar qué función supera el presupuesto, y valida con la suite automatizada que `Isolate.run`, `Isolate.spawn` y `dart:ffi` responden sin bloqueos.

#### Ejemplos

```animacion
fl15-fps-cpu
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `flutter run --profile` | Compila AOT manteniendo observabilidad de DevTools sin sobrecarga Debug | Optimizas cuellos de botella ficticios que no existen en producción |
| Presupuesto `16.6 ms` / `8.3 ms` | Límite estricto por cuadro para UI y rasterizado sin saltos visuales | Cualquier cálculo síncrono mayor provoca barras rojas en DevTools |
| Suite `aurora_m15_isolates_ffi_test.dart` | Comprueba 2 000 objetos en isolate, worker y `calloc`/`free` en CI | Regresiones en puertos o FFI pasan inadvertidas sin probar en conjunto |

<details>
<summary>Red de seguridad: lib/core/parser_catalogo_isolate.dart y test/aurora_m15_isolates_ffi_test.dart completos</summary>

```dart
import 'dart:convert';
import 'dart:ffi' as ffi;
import 'dart:isolate';
import 'package:ffi/ffi.dart';
import '../features/catalogo/domain/producto_modelo.dart';

// Isolate.run mueve decodificación JSON pesada a otro núcleo sin congelar el hilo UI
Future<List<ProductoModelo>> parsearCatalogoEnSegundoPlano(String jsonCrudo) {
  return Isolate.run(() {
    final lista = jsonDecode(jsonCrudo) as List<dynamic>;
    return lista
        .map((e) => ProductoModelo.fromJson(Map<String, dynamic>.from(e as Map)))
        .toList();
  });
}

// Worker persistente con Isolate.spawn para múltiples mensajes sin recrear el isolate
Future<int> ejecutarWorkerSuma(List<int> valores) async {
  final puertoRespuesta = ReceivePort();
  final isolate = await Isolate.spawn(_puntoEntradaWorker, puertoRespuesta.sendPort);
  try {
    final canalEnvio = await puertoRespuesta.first as SendPort;
    final receptorResultado = ReceivePort();
    canalEnvio.send([valores, receptorResultado.sendPort]);
    return await receptorResultado.first as int;
  } finally {
    puertoRespuesta.close();
    isolate.kill(priority: Isolate.immediate);
  }
}

void _puntoEntradaWorker(SendPort padre) {
  final entrada = ReceivePort();
  padre.send(entrada.sendPort);
  entrada.listen((mensaje) {
    final partes = mensaje as List<dynamic>;
    final numeros = partes[0] as List<int>;
    final responder = partes[1] as SendPort;
    final total = numeros.fold<int>(0, (acc, n) => acc + n);
    responder.send(total);
    entrada.close();
  });
}

// Enlace nativo directo con dart:ffi asegurando liberación en finally (cero fugas C heap)
int sumarEnMemoriaNativaFfi(int a, int b) {
  final puntero = calloc<ffi.Int32>(2);
  try {
    puntero[0] = a;
    puntero[1] = b;
    return puntero[0] + puntero[1];
  } finally {
    // Obligatorio: la memoria nativa NO la recoge el Garbage Collector de Dart
    calloc.free(puntero);
  }
}
```

```dart
import 'dart:convert';
import 'package:aurora_app/core/parser_catalogo_isolate.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('M15: Isolate.run, Isolate.spawn y dart:ffi (calloc + free) ejecutan sin bloquear', () async {
    // Genera un catálogo sintético de 2000 productos para verificar concurrencia real
    final masivo = List.generate(
      2000,
      (i) => {'sku': 'SKU-$i', 'nombre': 'Producto $i', 'precio_centavos': 1000 + i},
    );
    final parseados = await parsearCatalogoEnSegundoPlano(jsonEncode(masivo));
    expect(parseados.length, 2000);
    expect(parseados.last.sku, 'SKU-1999');

    final sumaWorker = await ejecutarWorkerSuma([100, 250, 350]);
    expect(sumaWorker, 700);

    expect(sumarEnMemoriaNativaFfi(1490, 510), 2000);
  });
}
```

</details>

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m15_isolates_ffi_test.dart --reporter expanded
```

```salida
00:00 +0: M15: Isolate.run, Isolate.spawn y dart:ffi (calloc + free) ejecutan sin bloquear
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Ejecuta `flutter test test/aurora_m15_isolates_ffi_test.dart --reporter expanded` y confirma `00:00 +1: All tests passed!`.
2. **Rompe y comprueba · 2 min:** pasa una cadena JSON corrupta (`'{invalido'`) a `parsearCatalogoEnSegundoPlano` y observa cómo la excepción `FormatException` se propaga limpiamente de vuelta al `Future` del isolate principal sin colgar la aplicación.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fl15-isolate
pregunta: Para un cálculo pesado sin congelar la interfaz, ¿qué usas en Dart?
texto: Isolate
pista: Dart es de un solo hilo por isolate.
paso: Un cálculo pesado en el hilo de UI la congela.
paso: Un Isolate corre en paralelo, sin bloquear la interfaz.
```

```practica
id: fl15-ffi
pregunta: dart:ffi sirve para...
opciones:
- Hacer peticiones HTTP
- [x] Llamar a librerías nativas en C desde Dart
- Animar widgets
- Navegar
pista: Foreign Function Interface.
paso: A veces se necesita una librería nativa en C de alto rendimiento.
paso: dart:ffi permite invocarla directamente desde Dart.
```
