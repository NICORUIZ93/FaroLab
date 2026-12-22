# Módulo 12: Mapas interactivos (`flutter_map`), permisos GPS y tiempo real con WebSockets

> **Objetivo del módulo:** Integrar mapas en vivo en `aurora_app` sobre **Flutter 3.50.1** y **Dart 3.14.0**: modelar estados de permiso GPS con **`sealed class`**, renderizar teselas OpenStreetMap con **`flutter_map`** y **`MarkerLayer`**, consumir tramas JSON por **`WebSocket`** con cierre garantizado y reconectar usando **`BackoffExponencial`** acotado a `30 s`.

**Vienes de:** [Módulo 11: Integración nativa: `MethodChannel`, `EventChannel` y contratos tipados con Pigeon](/curso/flutter/11).

**Sigues con:** [Módulo 13: Generación de código (`build_runner`, `freezed`, `json_serializable`) y arquitectura por features](/curso/flutter/13).

---

### Tema 1: Permisos de ubicación responsables y modelo sellado de GPS · Experto · 45 min

#### Explicación

Reducir el acceso al GPS a un simple `bool` rompe la experiencia en móviles reales: si el usuario pulsa "No volver a preguntar", una pantalla que solo espera un `true` queda atrapada en un spinner infinito.

Modelando **`EstadoPermisoGps`** como **`sealed class`** de Dart 3, el compilador exige tratar en un `switch` exhaustivo las tres ramas: concedido, denegado temporalmente (explicar y reintentar) y denegado permanentemente (abrir Ajustes o permitir entrada manual de dirección).

#### Ejemplos

```animacion
fl12-permisos-gps
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Perm["EstadoPermisoGps (sealed)"] -->|"PermisoConcedido"| Map["FlutterMap + MarkerLayer"]
  Perm -->|"PermisoDenegadoTemporal"| Re["Explicar y reintentar"]
  Perm -->|"PermisoDenegadoPermanente"| Adj["Abrir Ajustes / Dirección manual"]
  Map <-->|"SeguimientoWsClient + Backoff"| WS["WebSocket (lat, lng)"]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `sealed class EstadoPermisoGps` | Cierra la jerarquía de estados GPS para `switch` exhaustivo en UI | Omitir `PermisoDenegadoPermanente` deja botones muertos o spinners eternos |
| `class Coordenada` (`latitud`, `longitud`) | Desacopla coordenadas puras de Dart respecto a paquetes de mapas | Acoplas el dominio directamente a tipos internos de `flutter_map` |
| `NSLocationWhenInUseUsageDescription` | Texto obligatorio en iOS y permiso fino/aproximado en Android | iOS cierra la app al instante al solicitar la ubicación |

**Modelo de permisos y coordenadas en `lib/mapa/estado_ubicacion.dart`:**

```dart
// Modelo cerrado de permiso GPS para manejar cada caso explícitamente en UI
sealed class EstadoPermisoGps {
  const EstadoPermisoGps();
}

final class PermisoConcedido extends EstadoPermisoGps {
  const PermisoConcedido();
}

final class PermisoDenegadoTemporal extends EstadoPermisoGps {
  const PermisoDenegadoTemporal();
}

final class PermisoDenegadoPermanente extends EstadoPermisoGps {
  const PermisoDenegadoPermanente();
}

class Coordenada {
  final double latitud;
  final double longitud;

  const Coordenada({required this.latitud, required this.longitud});
}
```

```bash
# Verifica la sintaxis y el análisis estático del modelo de ubicación
cd ~/labs/flutter/aurora-app/aurora_app && flutter analyze lib/mapa/estado_ubicacion.dart
```

```salida
Analyzing estado_ubicacion.dart...
No issues found! (ran in 1.8s)
```

#### Comprueba que funciona

1. Crea `lib/mapa/estado_ubicacion.dart` dentro de `~/labs/flutter/aurora-app/aurora_app` con `EstadoPermisoGps` y `Coordenada`.
2. **Rompe y comprueba · 2 min:** escribe una función con `switch (estado)` omitiendo `PermisoDenegadoPermanente` y observa cómo `flutter analyze` reporta de inmediato un error de patrón no exhaustivo.

---

### Tema 2: Mapas interactivos, `TileLayer` y marcadores con `flutter_map` · Experto · 45 min

#### Explicación

Un mapa en **`flutter_map`** funciona como una pila de capas (`children`): la base **`TileLayer`** descarga cuadrículas (*teselas*) de OpenStreetMap, encima **`PolylineLayer`** traza rutas y arriba **`MarkerLayer`** dibuja widgets Flutter normales sobre coordenadas `LatLng`.

Configurar **`userAgentPackageName`** en `TileLayer` es obligatorio para identificar `aurora_app` ante los servidores de teselas; sin él, las peticiones anónimas reciben rechazo HTTP 403 y el mapa aparece gris.

#### Ejemplos

```animacion
fl12-flutter-map
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `TileLayer(userAgentPackageName: ...)` | Identifica la app ante OpenStreetMap según su política de uso | El servidor bloquea las teselas y ves una cuadrícula vacía |
| `MapOptions(initialCenter, initialZoom)` | Define el punto inicial y el nivel de acercamiento al abrir | El mapa abre centrado en `(0, 0)` sobre el océano Atlántico |
| `MarkerLayer` + `Coordenada` | Convierte `Coordenada` del dominio en un `Marker` visual en mapa | No puedes mostrar al repartidor ni la tienda sobre el mapa |

**Vista de seguimiento en `lib/mapa/mapa_entrega_page.dart`:**

```dart
import 'package:aurora_app/mapa/estado_ubicacion.dart';
import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';

class MapaEntregaPage extends StatelessWidget {
  const MapaEntregaPage({super.key, required this.posicion});

  final Coordenada posicion;

  @override
  Widget build(BuildContext context) {
    final punto = LatLng(posicion.latitud, posicion.longitud);
    return Scaffold(
      appBar: AppBar(title: const Text('Seguimiento en vivo')),
      body: FlutterMap(
        options: MapOptions(initialCenter: punto, initialZoom: 15),
        children: [
          TileLayer(
            urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
            // Obligatorio para cumplir la política de OpenStreetMap
            userAgentPackageName: 'com.aurora.app',
          ),
          MarkerLayer(
            markers: [
              Marker(
                point: punto,
                width: 44,
                height: 44,
                child: const Icon(Icons.delivery_dining, size: 36, color: Colors.teal),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter pub add flutter_map latlong2 && flutter analyze
```

```salida
Analyzing aurora_app...
No issues found! (ran in 2.4s)
```

#### Comprueba que funciona

1. Instala `flutter_map` y `latlong2`, crea `lib/mapa/mapa_entrega_page.dart` y verifica `flutter analyze` sin advertencias.
2. **Rompe y comprueba · 2 min:** elimina `userAgentPackageName` de `TileLayer` y comprueba en la vista o logs cómo OpenStreetMap rechaza las descargas de teselas en dispositivos reales.

---

### Tema 3: Tiempo real con `WebSocket` y cierre limpio de recursos · Experto · 45 min

#### Explicación

Consultar la posición del repartidor cada segundo con peticiones HTTP repetidas desperdicia batería y satura el servidor. Un **`WebSocket`** mantiene un canal TCP persistente donde el backend empuja cada nueva coordenada apenas cambia.

En **`SeguimientoWsClient`**, envolver la lectura `await for (final trama in socket)` en un bloque **`try / finally`** garantiza que `await socket.close()` siempre libere el descriptor de red aunque ocurra un corte o un JSON malformado.

#### Ejemplos

```animacion
fl12-websocket-reconexion
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `Stream<Coordenada>` con `async*` | Emite coordenadas tipadas reactivamente conforme llegan del servidor | La UI recibe `dynamic` crudo o requiere callbacks manuales |
| `backoff.reiniciar()` en cada trama | Restablece la espera de reconexión a `1 s` cuando el enlace responde | Tras una caída vieja, el siguiente corte esperaría `30 s` innecesariamente |
| `finally { await socket.close(); }` | Cierra el WebSocket al salir del flujo o producirse una excepción | Se acumulan sockets abiertos en memoria en cada cambio de pantalla |

**Cliente de streaming `lib/mapa/seguimiento_ws_client.dart`:**

```dart
import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'estado_ubicacion.dart';

class SeguimientoWsClient {
  final Uri url;
  final BackoffExponencial backoff;

  SeguimientoWsClient({required this.url, BackoffExponencial? backoff})
      : backoff = backoff ?? BackoffExponencial();

  Stream<Coordenada> conectarEscucharUnaRonda() async* {
    final socket = await WebSocket.connect(url.toString());
    try {
      await for (final trama in socket) {
        final json = jsonDecode(trama as String) as Map<String, dynamic>;
        // Cada mensaje válido demuestra enlace sano y reinicia el backoff a 0
        backoff.reiniciar();
        yield Coordenada(
          latitud: (json['lat'] as num).toDouble(),
          longitud: (json['lng'] as num).toDouble(),
        );
      }
    } finally {
      await socket.close();
    }
  }
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m12_mapa_ws_test.dart --plain-name "WebSocket"
```

```salida
00:00 +0: M12: WebSocket en tiempo real recibe coordenadas y reinicia backoff
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Crea `lib/mapa/seguimiento_ws_client.dart` y ejecuta el test con `HttpServer.bind(InternetAddress.loopbackIPv4, 0)` comprobando la coordenada `(4.6533, -74.0836)`.
2. **Rompe y comprueba · 2 min:** comenta `backoff.reiniciar();` dentro de `conectarEscucharUnaRonda()` y confirma que el test falla en `expect(backoff.siguienteEspera().inSeconds, 1)`.

---

### Tema 4: Reconexión con `BackoffExponencial` acotado y suite de pruebas · Experto · 45 min

#### Explicación

Si el servidor se reinicia y diez mil teléfonos reintentan conectarse al mismo instante cada segundo, provocan una tormenta que vuelve a tumbarlo. **`BackoffExponencial`** duplica el intervalo (`1 s → 2 s → 4 s → 8 s → 16 s`) tras cada fallo.

Acotar ese cálculo con `math.min` a un **`techo` de 30 segundos** evita que tras muchos intentos la espera crezca hasta horas, manteniendo una reconexión ágil apenas vuelve la señal del usuario.

#### Ejemplos

```animacion
fl12-backoff-techo
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `math.pow(2, _intentos)` | Espacia progresivamente los reintentos para proteger el backend | Reintentos fijos de `1 s` tumban el servidor tras un reinicio |
| `math.min(calculadoMs, techo.inMilliseconds)` | Pone un tope máximo (`30 s`) a la espera entre intentos | Al intento 12 la app esperaría más de una hora en reconectar |
| `HttpServer.bind` loopback en test | Prueba `WebSocketTransformer.upgrade` real sin servidores externos | No verificas deserialización ni reinicio de backoff en CI offline |

<details>
<summary>Red de seguridad: lib/mapa/estado_ubicacion.dart, lib/mapa/seguimiento_ws_client.dart y test/aurora_m12_mapa_ws_test.dart completos</summary>

```dart
import 'dart:math' as math;

// Modelo cerrado de permiso GPS para manejar cada caso explícitamente en UI
sealed class EstadoPermisoGps {
  const EstadoPermisoGps();
}

final class PermisoConcedido extends EstadoPermisoGps {
  const PermisoConcedido();
}

final class PermisoDenegadoTemporal extends EstadoPermisoGps {
  const PermisoDenegadoTemporal();
}

final class PermisoDenegadoPermanente extends EstadoPermisoGps {
  const PermisoDenegadoPermanente();
}

class Coordenada {
  final double latitud;
  final double longitud;

  const Coordenada({required this.latitud, required this.longitud});
}

class BackoffExponencial {
  final Duration base;
  final Duration techo;
  int _intentos = 0;

  BackoffExponencial({
    this.base = const Duration(seconds: 1),
    this.techo = const Duration(seconds: 30),
  });

  // Limita la espera al techo (ej. 30 s) para no dejar al usuario esperando horas
  Duration siguienteEspera() {
    final factor = math.pow(2, _intentos).toInt();
    _intentos++;
    final calculadoMs = base.inMilliseconds * factor;
    return Duration(milliseconds: math.min(calculadoMs, techo.inMilliseconds));
  }

  // Reinicia a cero en cuanto llega un mensaje válido por WebSocket
  void reiniciar() => _intentos = 0;
}
```

```dart
import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'estado_ubicacion.dart';

class SeguimientoWsClient {
  final Uri url;
  final BackoffExponencial backoff;

  SeguimientoWsClient({required this.url, BackoffExponencial? backoff})
      : backoff = backoff ?? BackoffExponencial();

  Stream<Coordenada> conectarEscucharUnaRonda() async* {
    final socket = await WebSocket.connect(url.toString());
    try {
      await for (final trama in socket) {
        final json = jsonDecode(trama as String) as Map<String, dynamic>;
        // Cada mensaje válido demuestra enlace sano y reinicia el backoff a 0
        backoff.reiniciar();
        yield Coordenada(
          latitud: (json['lat'] as num).toDouble(),
          longitud: (json['lng'] as num).toDouble(),
        );
      }
    } finally {
      await socket.close();
    }
  }
}
```

```dart
import 'dart:convert';
import 'dart:io';
import 'package:aurora_app/mapa/estado_ubicacion.dart';
import 'package:aurora_app/mapa/seguimiento_ws_client.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('M12: BackoffExponencial respeta techo de 30s y se reinicia tras mensaje válido', () {
    final backoff = BackoffExponencial();
    // Verifica la progresión exponencial hasta quedarse fijada en el techo de 30 s
    expect(backoff.siguienteEspera().inSeconds, 1);
    expect(backoff.siguienteEspera().inSeconds, 2);
    expect(backoff.siguienteEspera().inSeconds, 4);
    expect(backoff.siguienteEspera().inSeconds, 8);
    expect(backoff.siguienteEspera().inSeconds, 16);
    expect(backoff.siguienteEspera().inSeconds, 30);
    expect(backoff.siguienteEspera().inSeconds, 30);

    backoff.reiniciar();
    expect(backoff.siguienteEspera().inSeconds, 1);
  });

  test('M12: WebSocket en tiempo real recibe coordenadas y reinicia backoff', () async {
    final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
    addTearDown(() => server.close(force: true));

    server.listen((req) async {
      final ws = await WebSocketTransformer.upgrade(req);
      ws.add(jsonEncode({'lat': 4.6533, 'lng': -74.0836}));
      await ws.close();
    });

    final backoff = BackoffExponencial();
    backoff.siguienteEspera();
    backoff.siguienteEspera();

    final cliente = SeguimientoWsClient(
      url: Uri.parse('ws://127.0.0.1:${server.port}'),
      backoff: backoff,
    );
    final coords = await cliente.conectarEscucharUnaRonda().toList();
    expect(coords.single.latitud, closeTo(4.6533, 0.0001));
    expect(backoff.siguienteEspera().inSeconds, 1);
  });
}
```

</details>

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m12_mapa_ws_test.dart --reporter expanded
```

```salida
00:00 +0: M12: BackoffExponencial respeta techo de 30s y se reinicia tras mensaje válido
00:00 +1: M12: WebSocket en tiempo real recibe coordenadas y reinicia backoff
00:00 +2: All tests passed!
```

#### Comprueba que funciona

1. Ejecuta `flutter test test/aurora_m12_mapa_ws_test.dart --reporter expanded` y confirma `00:00 +2: All tests passed!`.
2. **Prueba en caliente · 2 min:** corre `flutter run -d macos`, abre **Flutter DevTools → Network / Logging** y verifica el cierre ordenado de canales WebSocket tras navegar fuera de la pantalla o ejecutar **`R` (Hot Restart)**.
3. **Rompe y comprueba · 2 min:** cambia `math.min(calculadoMs, techo.inMilliseconds)` por `calculadoMs` sin tope y verifica que el test falla en la sexta llamada esperando `32` segundos en vez de `30`.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fl12-websocket
pregunta: Para recibir actualizaciones en tiempo real (p. ej. la posición de un repartidor), ¿qué usas?
opciones:
- Preguntar por HTTP cada segundo
- [x] Un WebSocket, un canal abierto por el que el servidor empuja los cambios
- Una base de datos local
- Un archivo
pista: Canal abierto, el servidor empuja.
paso: Preguntar cada segundo (polling) es ineficiente.
paso: El WebSocket mantiene un canal y recibe los cambios al instante.
```

```practica
id: fl12-permiso
pregunta: Antes de usar el GPS del teléfono, la app debe...
opciones:
- Nada, es automático
- [x] Solicitar el permiso de ubicación al usuario y manejar su negativa
- Comprar una licencia
- Reiniciar el dispositivo
pista: El usuario concede o niega el permiso.
paso: El sistema exige consentimiento para la ubicación.
paso: La app pide el permiso y debe funcionar aun si lo niegan.
```
