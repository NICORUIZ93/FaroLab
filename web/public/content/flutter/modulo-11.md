# Módulo 11: Integración nativa: `MethodChannel`, `EventChannel` y contratos tipados con Pigeon

> **Objetivo del módulo:** Conectar Dart con código nativo Kotlin (Android) y Swift (iOS) cuando no existe un plugin listo: llamadas asíncronas con **`MethodChannel`**, manejo seguro de **`PlatformException`** / **`MissingPluginException`**, flujos continuos con **`EventChannel`** y contratos tipados estilo **Pigeon** probados contra el **`BinaryMessenger`** real.

**Vienes de:** [Módulo 10: Testing completo en Flutter: unitarias, `testWidgets`, `mocktail` y cobertura](/curso/flutter/10).

**Sigues con:** [Módulo 12: Mapas interactivos (`flutter_map`), permisos GPS y tiempo real con WebSockets](/curso/flutter/12).

---

### Tema 1: Arquitectura de Platform Channels y llamadas con `MethodChannel` · Experto · 45 min

#### Explicación

Flutter dibuja píxeles por su cuenta, pero cuando necesitas un API exclusivo de Android o iOS (como sensores propietarios, SDK de pago físico o estado de batería sin plugin) usas **Platform Channels**, enviando mensajes binarios asíncronos entre Dart y el hilo nativo mediante un identificador de canal compartido.

Recuerda siempre: **Hot Reload solo actualiza código Dart**. Si editas Kotlin o Swift detrás de un canal, debes detener y recompilar la app nativa por completo.

#### Ejemplos

```animacion
fl11-method-channel
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Dart["Dart: DispositivoChannel"] <-->|"MethodChannel / StandardMethodCodec"| Host["Android (Kotlin) / iOS (Swift)"]
  Host -->|"EventChannel stream"| Dart
  Pigeon["Pigeon @HostApi (gen)"] -.->|"Evita claves String manuales"| Dart
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `MethodChannel('co.aurora/dispositivo')` | Define el identificador único de petición-respuesta con nativo | Nombres distintos entre Dart y Kotlin causan `MissingPluginException` |
| `invokeMethod<int>('obtenerBateria')` | Invoca un método concreto y tipa la respuesta esperada | Retornos sin tipo propician fallos de cast en tiempo de ejecución |
| `StandardMethodCodec` | Serializa tipos estándar (`int`, `String`, `List`, `Map`) en bytes | Estructuras complejas arbitrarias fallan al cruzar al lado nativo |

**Declaración base del canal en `lib/nativo/dispositivo_channel.dart`:**

```dart
class DispositivoChannel {
  // Identificador único compartido exactamente entre Dart, Kotlin y Swift
  static const MethodChannel _metodo = MethodChannel('co.aurora/dispositivo');
  static const EventChannel _eventos = EventChannel('co.aurora/conectividad');

  final MethodChannel metodo;
  final EventChannel eventos;

  const DispositivoChannel({
    this.metodo = _metodo,
    this.eventos = _eventos,
  });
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

1. Crea `lib/nativo/dispositivo_channel.dart` con nombres de canal constantes (`co.aurora/dispositivo` y `co.aurora/conectividad`).
2. **Rompe y comprueba · 2 min:** pasa un `MethodChannel('nombre-equivocado')` en el test y observa cómo responde `MissingPluginException` al invocar `obtenerBateria`.

---

### Tema 2: Manejo seguro de `PlatformException`, `MissingPluginException` y pruebas con `BinaryMessenger` · Experto · 40 min

#### Explicación

En una app real, el hardware nativo puede denegar permisos (`PlatformException`), o tu código puede correr en Flutter Web / tests unitarios donde el plugin móvil no está registrado (`MissingPluginException`).

Envolviendo `invokeMethod` dentro de un `try/catch` específico degradamos con elegancia retornando `null`, y en pruebas unitarias interceptamos los mensajes binarios reales con **`TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger`**.

#### Ejemplos

```animacion
fl11-platform-exception
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `on PlatformException` | Captura fallos devueltos por Kotlin/Swift sin romper la UI | Permisos denegados o sensores rotos crashean la pantalla |
| `on MissingPluginException` | Protege cuando la plataforma (Web o test) no implementa el canal | Ejecutar en navegador o desktop sin código nativo lanzaría excepción |
| `setMockMethodCallHandler` | Simula respuestas y errores reales a nivel de `BinaryMessenger` | Tendrías que envolver cada canal en interfaces extra solo para probarlo |

**Archivo completo `lib/nativo/dispositivo_channel.dart`:**

```dart
import 'package:flutter/services.dart';

class DispositivoChannel {
  static const MethodChannel _metodo = MethodChannel('co.aurora/dispositivo');
  static const EventChannel _eventos = EventChannel('co.aurora/conectividad');

  final MethodChannel metodo;
  final EventChannel eventos;

  const DispositivoChannel({
    this.metodo = _metodo,
    this.eventos = _eventos,
  });

  // Captura PlatformException y MissingPluginException para degradar limpio si el plugin falta
  Future<int?> leerNivelBateria() async {
    try {
      return await metodo.invokeMethod<int>('obtenerBateria');
    } on PlatformException {
      return null;
    } on MissingPluginException {
      return null;
    }
  }

  Stream<String> streamConectividad() {
    // EventChannel expone flujo continuo desde Android/iOS sin hacer polling repetido
    return eventos.receiveBroadcastStream().map((evento) => evento.toString());
  }
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m11_canales_test.dart --plain-name "PlatformException"
```

```salida
00:00 +0: M11: DispositivoChannel maneja éxito y PlatformException sobre BinaryMessenger real
```

#### Comprueba que funciona

1. Ejecuta el test de `BinaryMessenger` comprobando que retorna `87` en éxito y `null` cuando el handler nativo lanza `PlatformException`.
2. **Rompe y comprueba · 2 min:** quita `on PlatformException` en `leerNivelBateria()` y verifica que `flutter test` falla exponiendo la excepción `PlatformException(SIN_PERMISO, ...)`.

---

### Tema 3: Flujos continuos desde código nativo con `EventChannel` · Experto · 45 min

#### Explicación

Consultar cada medio segundo mediante un `Timer` y `MethodChannel` si volvió el Wi-Fi desperdicia batería despertando innecesariamente el sistema nativo.

**`EventChannel`** invierte la relación mediante un `Stream`: Flutter escucha **`receiveBroadcastStream()`** y Android/iOS empujan eventos únicamente cuando cambia la red, la ubicación o la lectura de un escáner Bluetooth.

#### Ejemplos

```animacion
fl11-event-channel
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `EventChannel.receiveBroadcastStream()` | Suscribe un `Stream` reactivo alimentado por el sistema operativo | Sondeo con `Timer` agotaría batería en dispositivos reales |
| `StandardMethodCodec` en tests | Codifica eventos binarios (`listen`, `encodeSuccessEnvelope`) reales | Sin probar el sobre binario nunca verificas la deserialización real |
| `map((evento) => evento.toString())` | Normaliza los paquetes `dynamic` recibidos al tipo seguro esperado | Expondrías `Stream<dynamic>` propenso a errores de tipo en la UI |

**Suscripción reactiva al flujo nativo en `aurora_m11_canales_test.dart`:**

```dart
messenger.setMockMessageHandler(canal.eventos.name, (message) async {
  final call = codec.decodeMethodCall(message);
  if (call.method == 'listen') {
    // Simula un evento empujado desde Android/iOS hacia Dart vía StandardMethodCodec
    await messenger.handlePlatformMessage(
      canal.eventos.name,
      codec.encodeSuccessEnvelope('WIFI'),
      (_) {},
    );
  }
  return codec.encodeSuccessEnvelope(null);
});
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m11_canales_test.dart --plain-name "EventChannel"
```

```salida
00:00 +1: M11: EventChannel recibe eventos nativos y InfoDispositivo (Pigeon) codifica/decodifica
```

#### Comprueba que funciona

1. Verifica que `canal.streamConectividad().first` recibe `'WIFI'` emitido desde el mensajero binario simulado.
2. **Rompe y comprueba · 2 min:** emite un mapa sin convertir o `null` desde el lado nativo para comprobar cómo conviene filtrar o validar el payload antes de propagarlo a la UI.

---

### Tema 4: Contratos nativos con tipado seguro en compilación usando Pigeon · Experto · 45 min

#### Explicación

Escribir canales manuales con strings (`'obtenerBateria'`) y mapas sin esquema (`Map<String, dynamic>`) funciona al inicio, pero un simple cambio de nombre en Swift rompe la app en silencio hasta que un usuario abre esa pantalla.

**Pigeon** genera en compilación interfaces tipadas idénticas para **Dart, Kotlin y Swift** a partir de un contrato único, eliminando errores tipográficos y serializando campos mediante arreglos posicionales rápidos.

#### Ejemplos

```animacion
fl11-pigeon-contrato
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Clase `InfoDispositivo` (`encode`/`decode`) | Contrato compartido con campos fijos y tipos comprobados en compilación | Claves de texto (`'bateria'` vs `'nivelBateria'`) fallan solo en ejecución |
| `abstract interface class DispositivoHostApi` | Define la firma exacta que debe implementar Kotlin y Swift | Desincronización silenciosa de argumentos al evolucionar el API |

<details>
<summary>Red de seguridad: lib/nativo/dispositivo_pigeon_contrato.dart y test/aurora_m11_canales_test.dart completos</summary>

```dart
// Contrato tipado estilo Pigeon (@HostApi) generado para eliminar claves String mágicas
class InfoDispositivo {
  final String modelo;
  final int nivelBateria;
  final bool modoAhorro;

  const InfoDispositivo({
    required this.modelo,
    required this.nivelBateria,
    required this.modoAhorro,
  });

  // Codificación posicional compacta equivalente a la generada por Pigeon
  List<Object?> encode() => <Object?>[modelo, nivelBateria, modoAhorro];

  static InfoDispositivo decode(List<Object?> raw) {
    return InfoDispositivo(
      modelo: raw[0]! as String,
      nivelBateria: raw[1]! as int,
      modoAhorro: raw[2]! as bool,
    );
  }
}

abstract interface class DispositivoHostApi {
  Future<InfoDispositivo> obtenerInfoDispositivo();
}
```

```dart
import 'package:aurora_app/nativo/dispositivo_channel.dart';
import 'package:aurora_app/nativo/dispositivo_pigeon_contrato.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('M11: DispositivoChannel maneja éxito y PlatformException sobre BinaryMessenger real', () async {
    const canal = DispositivoChannel();
    final messenger = TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;

    var simularError = false;
    // Simula el lado nativo interceptando mensajes binarios sin abrir emulador
    messenger.setMockMethodCallHandler(canal.metodo, (call) async {
      if (call.method == 'obtenerBateria') {
        if (simularError) {
          throw PlatformException(code: 'SIN_PERMISO', message: 'Sensor no disponible');
        }
        return 87;
      }
      return null;
    });
    addTearDown(() => messenger.setMockMethodCallHandler(canal.metodo, null));

    expect(await canal.leerNivelBateria(), 87);
    simularError = true;
    expect(await canal.leerNivelBateria(), isNull);
  });

  test('M11: EventChannel recibe eventos nativos y InfoDispositivo (Pigeon) codifica/decodifica', () async {
    const canal = DispositivoChannel();
    final messenger = TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;
    const codec = StandardMethodCodec();

    // Emite un evento nativo real sobre el sobre StandardMethodCodec
    messenger.setMockMessageHandler(canal.eventos.name, (message) async {
      final call = codec.decodeMethodCall(message);
      if (call.method == 'listen') {
        await messenger.handlePlatformMessage(
          canal.eventos.name,
          codec.encodeSuccessEnvelope('WIFI'),
          (_) {},
        );
      }
      return codec.encodeSuccessEnvelope(null);
    });
    addTearDown(() => messenger.setMockMessageHandler(canal.eventos.name, null));

    final evento = await canal.streamConectividad().first;
    expect(evento, 'WIFI');

    const info = InfoDispositivo(modelo: 'Pixel 9', nivelBateria: 92, modoAhorro: false);
    final decodificado = InfoDispositivo.decode(info.encode());
    expect(decodificado.modelo, 'Pixel 9');
    expect(decodificado.nivelBateria, 92);
    expect(decodificado.modoAhorro, isFalse);
  });
}
```

</details>

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m11_canales_test.dart --reporter expanded
```

```salida
00:00 +0: M11: DispositivoChannel maneja éxito y PlatformException sobre BinaryMessenger real
00:00 +1: M11: EventChannel recibe eventos nativos y InfoDispositivo (Pigeon) codifica/decodifica
00:00 +2: All tests passed!
```

#### Comprueba que funciona

1. Ejecuta `flutter test test/aurora_m11_canales_test.dart --reporter expanded` y confirma `00:00 +2: All tests passed!`.
2. **Rompe y comprueba · 2 min:** intercambia la posición `0` y `1` en `encode()` dentro del contrato y comprueba cómo falla inmediatamente el tipo fuerte al decodificar en `InfoDispositivo.decode`.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fl11-methodchannel
pregunta: Para llamar a código NATIVO (Kotlin/Swift) desde Dart, ¿qué mecanismo se usa?
texto: MethodChannel
pista: Un "canal de métodos" entre Dart y lo nativo.
paso: Dart no accede directo a APIs nativas del teléfono.
paso: Un MethodChannel envía la llamada al lado nativo y trae la respuesta.
```

```practica
id: fl11-pigeon
pregunta: ¿Qué ventaja da Pigeon frente a usar MethodChannel a mano?
opciones:
- Es más lento
- [x] Genera código tipado para el puente Dart-nativo, evitando errores de strings sueltos
- No necesita código nativo
- Cifra los datos
pista: Contrato tipado generado.
paso: Con MethodChannel pelado, los nombres y tipos van como strings frágiles.
paso: Pigeon genera el puente tipado desde una definición, con seguridad de tipos.
```
