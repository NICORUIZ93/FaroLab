# Módulo 4: Aplicación Flutter para conductores

> **Avance del proyecto: 60 % → 75 %** — Creas desde cero la aplicación móvil Flutter (`mobile/`), implementas PKCE con `flutter_appauth` y `FlutterSecureStorage`, construyes el almacén offline cifrado con AES-GCM (`OfflineStore`) y la pantalla completa del conductor.

**Vienes de:** [Módulo 3: Portal de operaciones con Angular](/curso/farologistica-360/3).

**Sigues con:** [Módulo 5: Evidencias y procesamiento con S3, SQS y Floci](/curso/farologistica-360/5).

### Tema 1: Flujo de entrega en el móvil · Integración · 40 min

#### Explicación

En la calle el conductor no carga un portátil: necesita una aplicación móvil rápida y clara. Usamos **Flutter** (con el lenguaje **Dart**) porque con un solo código compilas para **Android** e **iOS**, construyendo pantallas mediante piezas visuales encajables llamadas **Widgets**.

Si nunca has programado una app móvil, ten presente esta regla de oro: **nunca guardes contraseñas ni secretos fijos dentro de una app**, porque cualquiera puede descomprimir el archivo `.apk`. Por eso usamos **PKCE** (`flutter_appauth`), que abre el navegador seguro del sistema para iniciar sesión en Keycloak y guarda el token resultante en el almacén cifrado del teléfono (`FlutterSecureStorage`).

Organizamos la app en cinco bloques simples: `app_config.dart` (URLs), `pedido.dart` (datos y estados), `auth_service.dart` (sesión PKCE), `pedidos_api_service.dart` (red con timeout de 15 s) y `session_gate.dart` + `main.dart` (pantalla inicial).

Observa cómo `AuthService` calcula `allowInsecureConnections: AppConfig.issuer.startsWith('http://')` para permitir HTTP en laboratorio local sin debilitar nunca HTTPS en producción.

**Conceptos nuevos en este tema:**
- **`String.fromEnvironment`:** lee configuración en tiempo de compilación (`--dart-define=API_BASE_URL=...`) con un valor por defecto local.
- **`FlutterSecureStorage`:** guarda los tokens en el Keychain de iOS o Keystore cifrado de Android, nunca en texto plano (`SharedPreferences`).
- **`adb reverse`:** puente de red de Android Emulator que redirige `localhost:8180` y `localhost:8081` dentro del emulador hacia tu computadora.
- **`SessionGate` (`StatefulWidget`):** pantalla guardián que muestra carga mientras comprueba el token, muestra el login si falta sesión o abre `OperationsScreen` si ya estás autenticado.

#### Ejemplos

**Qué vas a lograr visualmente en este módulo:**

![Captura real de la app Flutter mostrando la ruta del conductor y la cola offline sincronizable](./figures/07-flutter-ruta-offline.png)

**Recorrido interactivo — cola offline cifrada con AES-GCM y sincronización idempotente:**

```animacion
fl04-flutter-offline
```

```pasos
titulo: Cómo funciona la app móvil del conductor sin señal
paso: El conductor inicia sesión con PKCE mediante flutter_appauth y sus tokens se guardan en FlutterSecureStorage.
paso: Si pierde cobertura al entregar un paquete, OfflineStore cifra la acción en disco con AES-256-GCM y su Idempotency-Key.
paso: Al recuperar conexión, _synchronize() reenvía la cola en orden exacto y borra cada elemento solo tras recibir HTTP 2xx.
paso: La foto de evidencia se valida y sube con permiso explícito del conductor sin bloquear la interfaz.
```

**Entiende cada pieza antes de programar (por qué existe y qué se rompe si falta):**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `FlutterSecureStorage` + PKCE | Guarda tokens en Keychain/Keystore sin secretos quemados en el APK | Descompilar el APK revelaría credenciales fijas |
| `OfflineStore` con AES-256-GCM | Cifra en disco las entregas pendientes cuando no hay cobertura | Cualquier app con acceso al archivo leería direcciones y estados en texto plano |
| Borrar de cola solo tras HTTP `2xx` | Mantiene el orden y evita perder entregas si la señal vuelve a caer | Un corte a mitad de sincronización borraría entregas sin guardarlas en el servidor |

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'actorBkg': '#dbeafe', 'actorBorder': '#2563eb', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'labelBoxBkgColor': '#f8fafc', 'edgeLabelBackground': '#ffffff'}}}%%
sequenceDiagram
    participant Main as main.dart -> SessionGate
    participant Auth as AuthService (PKCE)
    participant KC as Keycloak (:8180)
    participant API as PedidosApiService
    Main->>Auth: restoreSession() / signIn()
    Auth->>KC: Authorization Code + PKCE
    KC-->>Auth: Access + Refresh Token (SecureStorage)
    Main->>API: GET /pedidos/asignados (timeout 15s)
    API-->>Main: Lista de pedidos del conductor
```

**Paso 1 — Crear la app Flutter y escribir `pubspec.yaml` y `lib/app_config.dart`**

```bash
flutter create --org co.farolab --project-name farologistica360 mobile
cd mobile
```

**Qué hace cada parte de este arranque:**
- `--org co.farolab`: fija el prefijo de paquete nativo Android/iOS (`co.farolab.farologistica360`) donde registrarás el redirect URL de Keycloak.
- `flutter_appauth`: abre el navegador seguro del sistema (Custom Tabs / ASWebAuthenticationSession) para completar PKCE sin ver la contraseña dentro de la app.
- `cryptography` + `connectivity_plus`: aportan cifrado AES-GCM 256 para fotos offline y detección automática de cuándo vuelve Wi-Fi o datos móviles.

```yaml
# mobile/pubspec.yaml (secciones clave)
name: farologistica360
description: "Aplicación móvil local para operación de entregas FaroLogística 360."
publish_to: 'none'
version: 1.0.0+1

environment:
  sdk: ^3.14.0

dependencies:
  flutter:
    sdk: flutter
  cupertino_icons: ^1.0.8
  flutter_appauth: ^13.2.0
  flutter_secure_storage: ^11.2.0
  http: ^1.7.0
  path_provider: ^2.1.6
  path: ^1.9.1
  image_picker: ^1.2.4
  connectivity_plus: ^7.3.2
  uuid: ^4.7.0
  cryptography: ^2.9.0
  http_parser: ^4.1.3
  material_ui: ^1.13.0

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^6.0.0

flutter:
  uses-material-design: true
```

```dart
// mobile/lib/app_config.dart
class AppConfig {
  static const issuer = String.fromEnvironment(
    'KEYCLOAK_ISSUER',
    defaultValue: 'http://localhost:8180/realms/reparto',
  );
  static const apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://localhost:8081',
  );
  static const clientId = 'farologistica-mobile';
  static const redirectUrl = 'co.farolab.farologistica:/oauthredirect';
  static const scopes = ['openid', 'pedidos:read', 'pedidos:write'];
}
```

**Paso 2 — Archivos completos `lib/models/pedido.dart`, `lib/services/auth_service.dart`, `lib/services/pedidos_api_service.dart`, `lib/screens/session_gate.dart` y `lib/main.dart`**

<details>
<summary>Red de seguridad: comparar con el archivo completo — mobile/lib/models/pedido.dart (90 líneas)</summary>

```dart
// mobile/lib/models/pedido.dart
enum EstadoPedido {
  creado,
  asignado,
  enRuta,
  entregado,
  incidencia;

  String get wireValue => switch (this) {
    creado => 'CREADO',
    asignado => 'ASIGNADO',
    enRuta => 'EN_RUTA',
    entregado => 'ENTREGADO',
    incidencia => 'INCIDENCIA',
  };

  String get label => switch (this) {
    creado => 'Creado',
    asignado => 'Asignado',
    enRuta => 'En ruta',
    entregado => 'Entregado',
    incidencia => 'Incidencia',
  };

  List<EstadoPedido> get siguientes => switch (this) {
    asignado => [enRuta],
    enRuta => [entregado, incidencia],
    incidencia => [enRuta],
    creado || entregado => [],
  };

  static EstadoPedido fromWireValue(String value) => switch (value) {
    'CREADO' => creado,
    'ASIGNADO' => asignado,
    'EN_RUTA' => enRuta,
    'ENTREGADO' => entregado,
    'INCIDENCIA' => incidencia,
    _ => throw FormatException('Estado de pedido desconocido: $value'),
  };
}

class Pedido {
  const Pedido({
    required this.id,
    required this.cliente,
    required this.direccion,
    required this.valor,
    required this.estado,
    this.conductorId,
    this.conductor,
  });

  final int id;
  final String cliente;
  final String direccion;
  final int valor;
  final EstadoPedido estado;
  final int? conductorId;
  final String? conductor;

  factory Pedido.fromJson(Map<String, dynamic> json) => Pedido(
    id: json['id'] as int,
    cliente: json['cliente'] as String,
    direccion: json['direccion'] as String,
    valor: json['valor'] as int,
    estado: EstadoPedido.fromWireValue(json['estado'] as String),
    conductorId: json['conductorId'] as int?,
    conductor: json['conductor'] as String?,
  );

  Map<String, Object?> toJson() => {
    'id': id,
    'cliente': cliente,
    'direccion': direccion,
    'valor': valor,
    'estado': estado.wireValue,
    'conductorId': conductorId,
    'conductor': conductor,
  };

  Pedido conEstado(EstadoPedido nuevoEstado) => Pedido(
    id: id,
    cliente: cliente,
    direccion: direccion,
    valor: valor,
    estado: nuevoEstado,
    conductorId: conductorId,
    conductor: conductor,
  );
}
```

</details>

<details>
<summary>Archivo completo: mobile/lib/services/auth_service.dart (PKCE + FlutterSecureStorage + lectura del claim sub)</summary>

```dart
import 'dart:convert';

import 'package:flutter_appauth/flutter_appauth.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import '../app_config.dart';

abstract interface class AuthRepository {
  // Contrato OIDC/PKCE desacoplado de Keychain/Keystore para permitir dobles en pruebas
  Future<bool> restoreSession();
  Future<void> signIn();
  Future<void> signOut();
  Future<String> accessToken();
  Future<String> subject();
}

class SessionUnavailableException implements Exception {
  const SessionUnavailableException();
}

class AuthService implements AuthRepository {
  AuthService({
    this._appAuth = const FlutterAppAuth(),
    this._storage = const FlutterSecureStorage(),
  });

  static const _accessTokenKey = 'farologistica.access-token';
  static const _refreshTokenKey = 'farologistica.refresh-token';
  static const _expirationKey = 'farologistica.access-token-expiration';

  final FlutterAppAuth _appAuth;
  final FlutterSecureStorage _storage;

  @override
  Future<bool> restoreSession() async {
    try {
      await accessToken();
      return true;
    } on SessionUnavailableException {
      return false;
    }
  }

  @override
  Future<void> signIn() async {
    final response = await _appAuth.authorizeAndExchangeCode(
      AuthorizationTokenRequest(
        AppConfig.clientId,
        AppConfig.redirectUrl,
        issuer: AppConfig.issuer,
        scopes: AppConfig.scopes,
        allowInsecureConnections: AppConfig.issuer.startsWith('http://'),
      ),
    );
    final token = response.accessToken;
    if (token == null) {
      throw StateError(
        'El proveedor de identidad no devolvió un token de acceso.',
      );
    }
    await _saveTokens(
      accessToken: token,
      refreshToken: response.refreshToken,
      expiresAt: response.accessTokenExpirationDateTime,
    );
  }

  @override
  Future<void> signOut() async {
    await _storage.delete(key: _accessTokenKey);
    await _storage.delete(key: _refreshTokenKey);
    await _storage.delete(key: _expirationKey);
  }

  @override
  Future<String> accessToken() async {
    final token = await _storage.read(key: _accessTokenKey);
    final expiration = int.tryParse(
      await _storage.read(key: _expirationKey) ?? '',
    );
    if (token != null &&
        expiration != null &&
        expiration >
            DateTime.now()
                .add(const Duration(minutes: 1))
                .millisecondsSinceEpoch) {
      return token;
    }

    final refreshToken = await _storage.read(key: _refreshTokenKey);
    if (refreshToken == null) {
      throw const SessionUnavailableException();
    }

    final response = await _appAuth.token(
      TokenRequest(
        AppConfig.clientId,
        AppConfig.redirectUrl,
        issuer: AppConfig.issuer,
        scopes: AppConfig.scopes,
        refreshToken: refreshToken,
        allowInsecureConnections: AppConfig.issuer.startsWith('http://'),
      ),
    );
    final refreshedToken = response.accessToken;
    if (refreshedToken == null) {
      await signOut();
      throw const SessionUnavailableException();
    }
    await _saveTokens(
      accessToken: refreshedToken,
      refreshToken: response.refreshToken ?? refreshToken,
      expiresAt: response.accessTokenExpirationDateTime,
    );
    return refreshedToken;
  }

  @override
  Future<String> subject() async {
    final token = await accessToken();
    final parts = token.split('.');
    if (parts.length != 3) {
      throw const FormatException(
        'El token de acceso no tiene un formato JWT válido.',
      );
    }
    final payload = jsonDecode(
      utf8.decode(base64Url.decode(base64Url.normalize(parts[1]))),
    );
    if (payload is! Map<String, dynamic> || payload['sub'] is! String) {
      throw const FormatException(
        'El token de acceso no contiene el identificador del usuario.',
      );
    }
    return payload['sub'] as String;
  }

  Future<void> _saveTokens({
    required String accessToken,
    required String? refreshToken,
    required DateTime? expiresAt,
  }) async {
    await _storage.write(key: _accessTokenKey, value: accessToken);
    if (refreshToken != null) {
      await _storage.write(key: _refreshTokenKey, value: refreshToken);
    }
    if (expiresAt != null) {
      await _storage.write(
        key: _expirationKey,
        value: expiresAt.millisecondsSinceEpoch.toString(),
      );
    }
  }
}
```

</details>

<details>
<summary>Archivos completos: pedidos_api_service.dart, session_gate.dart y main.dart</summary>

```dart
// mobile/lib/services/pedidos_api_service.dart
import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:http/http.dart' as http;
import 'package:http_parser/http_parser.dart';

import '../app_config.dart';
import '../models/pedido.dart';
import 'auth_service.dart';

abstract interface class PedidosRepository {
  Future<List<Pedido>> listar();
  Future<void> cambiarEstado({
    required int pedidoId,
    required EstadoPedido estado,
    required String idempotencyKey,
  });
  Future<void> cargarEvidencia({
    required int pedidoId,
    required Uint8List bytes,
    required String nombreArchivo,
    required String idempotencyKey,
  });
}

class PedidosApiService implements PedidosRepository {
  PedidosApiService({required this.auth, http.Client? client})
    : _client = client ?? http.Client();

  static const _timeout = Duration(seconds: 15);

  final AuthRepository auth;
  final http.Client _client;

  @override
  Future<List<Pedido>> listar() async {
    final response = await _client
        .get(
          Uri.parse('${AppConfig.apiBaseUrl}/pedidos/asignados'),
          headers: await _headers(),
        )
        .timeout(_timeout);
    _ensureSuccessful(response);
    final body = jsonDecode(response.body);
    if (body is! List<dynamic>) {
      throw const FormatException(
        'La API devolvió una lista de pedidos inválida.',
      );
    }
    return body
        .map((item) => Pedido.fromJson(item as Map<String, dynamic>))
        .toList();
  }

  @override
  Future<void> cambiarEstado({
    required int pedidoId,
    required EstadoPedido estado,
    required String idempotencyKey,
  }) async {
    final response = await _client
        .patch(
          Uri.parse('${AppConfig.apiBaseUrl}/pedidos/$pedidoId/estado'),
          headers: {
            ...await _headers(),
            'Content-Type': 'application/json',
            'Idempotency-Key': idempotencyKey,
          },
          body: jsonEncode({'estado': estado.wireValue}),
        )
        .timeout(_timeout);
    _ensureSuccessful(response);
  }

  @override
  Future<void> cargarEvidencia({
    required int pedidoId,
    required Uint8List bytes,
    required String nombreArchivo,
    required String idempotencyKey,
  }) async {
    final request =
        http.MultipartRequest(
            'POST',
            Uri.parse('${AppConfig.apiBaseUrl}/pedidos/$pedidoId/evidencias'),
          )
          ..headers.addAll(await _headers())
          ..headers['Idempotency-Key'] = idempotencyKey
          ..files.add(
            http.MultipartFile.fromBytes(
              'file',
              bytes,
              filename: nombreArchivo,
              contentType: MediaType('image', _mediaSubtype(nombreArchivo)),
            ),
          );
    final response = await http.Response.fromStream(
      await _client.send(request).timeout(_timeout),
    );
    _ensureSuccessful(response);
  }

  Future<Map<String, String>> _headers() async => {
    'Authorization': 'Bearer ${await auth.accessToken()}',
  };

  String _mediaSubtype(String name) {
    final extension = name.split('.').last.toLowerCase();
    return switch (extension) {
      'png' => 'png',
      'jpg' || 'jpeg' => 'jpeg',
      _ => throw FormatException('Tipo de imagen no admitido: $extension'),
    };
  }

  void _ensureSuccessful(http.Response response) {
    if (response.statusCode < 200 || response.statusCode >= 300) {
      final detail = response.body.trim();
      throw HttpException(
        detail.isEmpty
            ? 'La API respondió HTTP ${response.statusCode}.'
            : 'HTTP ${response.statusCode}: ${detail.substring(0, detail.length.clamp(0, 240).toInt())}',
      );
    }
  }
}
```

```dart
// mobile/lib/screens/session_gate.dart
import 'package:material_ui/material_ui.dart';

import '../services/auth_service.dart';
import '../services/offline_store.dart';
import '../services/pedidos_api_service.dart';
import 'operations_screen.dart';

class SessionGate extends StatefulWidget {
  const SessionGate({
    required this.auth,
    required this.api,
    required this.offlineStore,
    super.key,
  });

  final AuthRepository auth;
  final PedidosRepository api;
  final OfflineStore offlineStore;

  @override
  State<SessionGate> createState() => _SessionGateState();
}

class _SessionGateState extends State<SessionGate> {
  bool _checkingSession = true;
  bool _authenticated = false;
  bool _signingIn = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _restoreSession();
  }

  Future<void> _restoreSession() async {
    try {
      final authenticated = await widget.auth.restoreSession();
      if (mounted) setState(() => _authenticated = authenticated);
    } on Exception catch (error) {
      if (mounted) setState(() => _error = error.toString());
    } finally {
      if (mounted) setState(() => _checkingSession = false);
    }
  }

  Future<void> _signIn() async {
    setState(() {
      _signingIn = true;
      _error = null;
    });
    try {
      await widget.auth.signIn();
      if (mounted) setState(() => _authenticated = true);
    } on Exception catch (error) {
      if (mounted) setState(() => _error = error.toString());
    } finally {
      if (mounted) setState(() => _signingIn = false);
    }
  }

  Future<void> _signOut() async {
    try {
      await widget.auth.signOut();
      if (mounted) setState(() => _authenticated = false);
    } on Exception catch (error) {
      if (mounted) setState(() => _error = error.toString());
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_checkingSession) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    if (_authenticated) {
      return OperationsScreen(
        auth: widget.auth,
        api: widget.api,
        offlineStore: widget.offlineStore,
        onSignOut: _signOut,
      );
    }

    return Scaffold(
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 420),
            child: Padding(
              padding: const EdgeInsets.all(28),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Icon(Icons.local_shipping_outlined, size: 56),
                  const SizedBox(height: 18),
                  Text(
                    'FaroLogística 360',
                    textAlign: TextAlign.center,
                    style: Theme.of(context).textTheme.headlineMedium
                        ?.copyWith(fontWeight: FontWeight.w800),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Tu ruta, tus entregas y sus evidencias en un solo lugar.',
                    textAlign: TextAlign.center,
                    style: Theme.of(context).textTheme.bodyLarge,
                  ),
                  const SizedBox(height: 28),
                  FilledButton.icon(
                    onPressed: _signingIn ? null : _signIn,
                    icon: _signingIn
                        ? const SizedBox.square(
                            dimension: 18,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : const Icon(Icons.login),
                    label: Text(
                      _signingIn ? 'Conectando...' : 'Iniciar sesión',
                    ),
                  ),
                  if (_error != null) ...[
                    const SizedBox(height: 16),
                    Text(
                      _error!,
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        color: Theme.of(context).colorScheme.error,
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
```

```dart
// mobile/lib/main.dart
import 'package:material_ui/material_ui.dart';

import 'screens/session_gate.dart';
import 'services/auth_service.dart';
import 'services/offline_store.dart';
import 'services/pedidos_api_service.dart';

void main() {
  runApp(FaroLogisticaApp());
}

class FaroLogisticaApp extends StatelessWidget {
  factory FaroLogisticaApp({
    Key? key,
    AuthRepository? auth,
    PedidosRepository? api,
    OfflineStore? offlineStore,
  }) {
    final authService = auth ?? AuthService();
    return FaroLogisticaApp._(
      key: key,
      auth: authService,
      api: api ?? PedidosApiService(auth: authService),
      offlineStore: offlineStore ?? OfflineStore(),
    );
  }

  const FaroLogisticaApp._({
    required this.auth,
    required this.api,
    required this.offlineStore,
    super.key,
  });

  final AuthRepository auth;
  final PedidosRepository api;
  final OfflineStore offlineStore;

  @override
  Widget build(BuildContext context) => MaterialApp(
    title: 'FaroLogística 360',
    debugShowCheckedModeBanner: false,
    theme: ThemeData(
      colorScheme: ColorScheme.fromSeed(
        seedColor: const Color(0xFF176B63),
        brightness: Brightness.light,
      ),
      useMaterial3: true,
      scaffoldBackgroundColor: const Color(0xFFF7F8F5),
      cardTheme: const CardThemeData(
        elevation: 0,
        color: Colors.white,
        margin: EdgeInsets.zero,
      ),
    ),
    home: SessionGate(auth: auth, api: api, offlineStore: offlineStore),
  );
}
```

</details>

```bash
flutter pub get
adb reverse tcp:8180 tcp:8180
adb reverse tcp:8081 tcp:8081
flutter test test/pedido_test.dart
```

```salida
00:01 +2: All tests passed!
```

**Así se ve la pantalla de acceso (`SessionGate`) al abrir la app Flutter:**

![Pantalla inicial SessionGate de la app móvil Flutter antes de iniciar sesión por PKCE](./figures/06-flutter-login.png)

#### Comprueba que funciona

1. Comprueba que `FaroLogisticaApp` recibe dependencias opcionales por constructor para permitir dobles de prueba en `widget_test.dart` sin tocar red real.
2. Verifica en Android Emulator que `adb reverse` reenvía los puertos `:8180` y `:8081` para que `localhost` dentro del emulador llegue al backend del host.
3. Si cambias de usuario entre pruebas, confirma que `signOut()` borra los tres registros del almacenamiento seguro (`accessToken`, `refreshToken`, `expiration`).

### Tema 2: Cambios offline y sincronización idempotente · Integración · 50 min

#### Explicación

Imagina que el conductor entra a un sótano sin señal y marca un pedido como `EN_RUTA` o toma la foto de entrega. Si la app dependiera siempre de internet, perdería el trabajo. En cambio, aplicamos **Offline-First**: primero anotamos la acción en una libreta local segura (`OfflineStore`) y la enviamos automáticamente en cuanto regresa la señal.

Cada usuario tiene su propia caché separada por su `ownerId` (`sub` del JWT) y todas las escrituras pasan en fila ordenada (`_withQueueLock`) para evitar que dos toques rápidos sobrescriban la lista.

Además, nunca dejamos fotos de clientes sueltas en la memoria del teléfono: `OfflineStore` cifra cada imagen con **AES-GCM de 256 bits** (como meter la foto en una caja fuerte sellada `.enc`) y borra inmediatamente el archivo temporal original (`await source.delete()`).

**Conceptos nuevos en este tema:**
- **AES-GCM 256:** cifrado autenticado moderno; cada archivo `.enc` guarda un *nonce* único de 12 bytes, el texto cifrado y un *MAC* de 16 bytes que detecta cualquier alteración.
- **Cola serializada (`_withQueueLock`):** encadena futuros (`Completer`) para que dos toques rápidos en la pantalla nunca sobrescriban la lista JSON al mismo tiempo.
- **Aislamiento por `ownerId`:** la clave de caché usa el `sub` del JWT en base64url; si otro conductor inicia sesión en el mismo teléfono, no ve los pedidos del anterior.

#### Ejemplos

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'actorBkg': '#dbeafe', 'actorBorder': '#2563eb', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'labelBoxBkgColor': '#f8fafc', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
    Accion[Tap EN_RUTA / Evidencia] --> Lock[_withQueueLock]
    Lock --> Dupe{¿Ya hay transición pendiente?}
    Dupe -->|Sí| Err[Lanza StateError]
    Dupe -->|No| Save[Guarda JSON en SecureKeyValueStore]
    Ev[Foto cámara] --> AES[AesGcm.with256bits -> .enc + delete original]
```

**Archivo completo — `mobile/lib/services/offline_store.dart`**

<details>
<summary>Archivo completo: mobile/lib/services/offline_store.dart (298 líneas: cola serializada, lock y cifrado AES-GCM)</summary>

```dart
import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:cryptography/cryptography.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:path/path.dart' as path;
import 'package:path_provider/path_provider.dart';
import 'package:uuid/uuid.dart';

import '../models/pedido.dart';

abstract interface class SecureKeyValueStore {
  // Abstrae la bóveda cifrada para guardar la clave AES-GCM sin tocar hardware en tests
  Future<String?> read(String key);
  Future<void> write(String key, String value);
  Future<void> delete(String key);
}

class FlutterKeyValueStore implements SecureKeyValueStore {
  FlutterKeyValueStore([FlutterSecureStorage? storage])
    : _storage = storage ?? const FlutterSecureStorage();

  final FlutterSecureStorage _storage;

  @override
  Future<String?> read(String key) => _storage.read(key: key);

  @override
  Future<void> write(String key, String value) =>
      _storage.write(key: key, value: value);

  @override
  Future<void> delete(String key) => _storage.delete(key: key);
}

enum PendingOperationKind { transition, evidence }

class PendingOperation {
  const PendingOperation({
    required this.id,
    required this.ownerId,
    required this.pedidoId,
    required this.kind,
    required this.idempotencyKey,
    required this.createdAt,
    this.estado,
    this.encryptedFilePath,
    this.fileName,
  });

  final String id;
  final String ownerId;
  final int pedidoId;
  final PendingOperationKind kind;
  final String idempotencyKey;
  final int createdAt;
  final EstadoPedido? estado;
  final String? encryptedFilePath;
  final String? fileName;

  factory PendingOperation.fromJson(Map<String, dynamic> json) =>
      PendingOperation(
        id: json['id'] as String,
        ownerId: json['ownerId'] as String,
        pedidoId: json['pedidoId'] as int,
        kind: PendingOperationKind.values.byName(json['kind'] as String),
        idempotencyKey: json['idempotencyKey'] as String,
        createdAt: json['createdAt'] as int,
        estado: json['estado'] == null
            ? null
            : EstadoPedido.fromWireValue(json['estado'] as String),
        encryptedFilePath: json['encryptedFilePath'] as String?,
        fileName: json['fileName'] as String?,
      );

  Map<String, Object?> toJson() => {
    'id': id,
    'ownerId': ownerId,
    'pedidoId': pedidoId,
    'kind': kind.name,
    'idempotencyKey': idempotencyKey,
    'createdAt': createdAt,
    'estado': estado?.wireValue,
    'encryptedFilePath': encryptedFilePath,
    'fileName': fileName,
  };
}

class OfflineStore {
  OfflineStore({SecureKeyValueStore? storage, this._documentsDirectory})
    : _storage = storage ?? FlutterKeyValueStore();

  static const _queueKey = 'farologistica.offline-queue';
  static const _encryptionKey = 'farologistica.evidence-key';
  static const _maxEvidenceBytes = 10 * 1024 * 1024;
  static const _uuid = Uuid();

  final SecureKeyValueStore _storage;
  final Directory? _documentsDirectory;
  final AesGcm _cipher = AesGcm.with256bits();
  Future<void> _queueLock = Future<void>.value();
  Future<SecretKey>? _secretKey;

  Future<List<Pedido>> cachedOrders(String ownerId) async {
    final encoded = await _storage.read(_cacheKey(ownerId));
    if (encoded == null) return [];
    final data = jsonDecode(encoded);
    if (data is! List<dynamic>) {
      throw const FormatException('La caché local de pedidos no es válida.');
    }
    return data
        .map((item) => Pedido.fromJson(item as Map<String, dynamic>))
        .toList();
  }

  Future<void> cacheOrders(String ownerId, List<Pedido> orders) async {
    await _storage.write(
      _cacheKey(ownerId),
      jsonEncode(orders.map((order) => order.toJson()).toList()),
    );
  }

  Future<List<PendingOperation>> pendingOperations(String ownerId) =>
      _withQueueLock(() async {
        final operations = await _readQueue();
        return operations
            .where((operation) => operation.ownerId == ownerId)
            .toList()
          ..sort((a, b) => a.createdAt.compareTo(b.createdAt));
      });

  Future<PendingOperation> enqueueTransition({
    required String ownerId,
    required int pedidoId,
    required EstadoPedido estado,
    required String idempotencyKey,
  }) => _withQueueLock(() async {
    final operations = await _readQueue();
    if (operations.any(
      (operation) =>
          operation.ownerId == ownerId &&
          operation.pedidoId == pedidoId &&
          operation.kind == PendingOperationKind.transition,
    )) {
      throw StateError(
        'Este pedido ya tiene un cambio pendiente de sincronización.',
      );
    }
    final operation = PendingOperation(
      id: _uuid.v4(),
      ownerId: ownerId,
      pedidoId: pedidoId,
      kind: PendingOperationKind.transition,
      idempotencyKey: idempotencyKey,
      createdAt: DateTime.now().millisecondsSinceEpoch,
      estado: estado,
    );
    await _writeQueue([...operations, operation]);
    return operation;
  });

  Future<PendingOperation> enqueueEvidence({
    required String ownerId,
    required int pedidoId,
    required File source,
    required String idempotencyKey,
  }) async {
    final extension = path.extension(source.path).toLowerCase();
    if (!const ['.jpg', '.jpeg', '.png'].contains(extension)) {
      throw const FormatException('Solo se aceptan imágenes JPEG o PNG.');
    }

    final id = _uuid.v4();
    final outputName = 'evidencia_$id$extension';
    final bytes = await source.readAsBytes();
    if (bytes.isEmpty || bytes.length > _maxEvidenceBytes) {
      throw const FormatException(
        'La evidencia debe pesar entre 1 byte y 10 MB.',
      );
    }
    final destination = await _evidenceDirectory();
    final encryptedFile = File(path.join(destination.path, '$id.enc'));
    final box = await _cipher.encrypt(bytes, secretKey: await _getSecretKey());
    await encryptedFile.writeAsBytes(box.concatenation(), flush: true);

    try {
      await source.delete();
      final operation = PendingOperation(
        id: id,
        ownerId: ownerId,
        pedidoId: pedidoId,
        kind: PendingOperationKind.evidence,
        idempotencyKey: idempotencyKey,
        createdAt: DateTime.now().millisecondsSinceEpoch,
        encryptedFilePath: encryptedFile.path,
        fileName: outputName,
      );
      await _withQueueLock(() async {
        final operations = await _readQueue();
        await _writeQueue([...operations, operation]);
      });
      return operation;
    } catch (error) {
      if (await encryptedFile.exists()) {
        await encryptedFile.delete();
      }
      rethrow;
    }
  }

  Future<Uint8List> evidenceBytes(PendingOperation operation) async {
    final filePath = operation.encryptedFilePath;
    if (filePath == null) {
      throw StateError('La operación de evidencia no contiene un archivo.');
    }
    final encryptedBytes = await File(filePath).readAsBytes();
    final box = SecretBox.fromConcatenation(
      encryptedBytes,
      nonceLength: 12,
      macLength: 16,
    );
    return Uint8List.fromList(
      await _cipher.decrypt(box, secretKey: await _getSecretKey()),
    );
  }

  Future<void> remove(PendingOperation operation) async {
    await _withQueueLock(() async {
      final operations = await _readQueue();
      await _writeQueue(
        operations.where((item) => item.id != operation.id).toList(),
      );
    });
    final filePath = operation.encryptedFilePath;
    if (filePath != null) {
      final file = File(filePath);
      if (await file.exists()) await file.delete();
    }
  }

  Future<SecretKey> _getSecretKey() => _secretKey ??= _loadSecretKey();

  Future<SecretKey> _loadSecretKey() async {
    final encoded = await _storage.read(_encryptionKey);
    if (encoded != null) {
      return SecretKey(base64Url.decode(encoded));
    }
    final key = await _cipher.newSecretKey();
    await _storage.write(
      _encryptionKey,
      base64UrlEncode(await key.extractBytes()),
    );
    return key;
  }

  Future<List<PendingOperation>> _readQueue() async {
    final encoded = await _storage.read(_queueKey);
    if (encoded == null) return [];
    final data = jsonDecode(encoded);
    if (data is! List<dynamic>) {
      throw const FormatException('La cola local de operaciones no es válida.');
    }
    return data
        .map((item) => PendingOperation.fromJson(item as Map<String, dynamic>))
        .toList();
  }

  Future<void> _writeQueue(List<PendingOperation> operations) => _storage.write(
    _queueKey,
    jsonEncode(operations.map((operation) => operation.toJson()).toList()),
  );

  Future<Directory> _evidenceDirectory() async {
    final root =
        _documentsDirectory ?? await getApplicationDocumentsDirectory();
    final directory = Directory(path.join(root.path, 'pending-evidence'));
    await directory.create(recursive: true);
    return directory;
  }

  String _cacheKey(String ownerId) =>
      'farologistica.orders.${base64UrlEncode(utf8.encode(ownerId))}';

  Future<T> _withQueueLock<T>(Future<T> Function() action) {
    final previous = _queueLock;
    final completer = Completer<void>();
    _queueLock = completer.future;
    return () async {
      await previous;
      try {
        return await action();
      } finally {
        completer.complete();
      }
    }();
  }
}
```

</details>

**Archivos completos de prueba — `test/pedido_test.dart` y `test/offline_store_test.dart`**

<details>
<summary>Pruebas completas: mobile/test/pedido_test.dart y mobile/test/offline_store_test.dart</summary>

```dart
// mobile/test/pedido_test.dart
import 'package:farologistica360/models/pedido.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('matches the server order-state transition graph', () {
    expect(EstadoPedido.asignado.siguientes, [EstadoPedido.enRuta]);
    expect(EstadoPedido.enRuta.siguientes, [
      EstadoPedido.entregado,
      EstadoPedido.incidencia,
    ]);
    expect(EstadoPedido.incidencia.siguientes, [EstadoPedido.enRuta]);
    expect(EstadoPedido.creado.siguientes, isEmpty);
    expect(EstadoPedido.entregado.siguientes, isEmpty);
  });

  test('round-trips the API order representation', () {
    final order = Pedido.fromJson({
      'id': 42,
      'cliente': 'Ana',
      'direccion': 'Calle 1',
      'valor': 10000,
      'estado': 'EN_RUTA',
      'conductorId': 1,
      'conductor': 'Conductor local',
    });

    expect(Pedido.fromJson(order.toJson()).estado, EstadoPedido.enRuta);
    expect(order.conductorId, 1);
  });
}
```

```dart
// mobile/test/offline_store_test.dart
import 'dart:io';

import 'package:farologistica360/models/pedido.dart';
import 'package:farologistica360/services/offline_store.dart';
import 'package:flutter_test/flutter_test.dart';

class MemoryKeyValueStore implements SecureKeyValueStore {
  final Map<String, String> values = {};

  @override
  Future<void> delete(String key) async {
    values.remove(key);
  }

  @override
  Future<String?> read(String key) async => values[key];

  @override
  Future<void> write(String key, String value) async {
    values[key] = value;
  }
}

void main() {
  late Directory directory;
  late MemoryKeyValueStore storage;

  setUp(() async {
    directory = await Directory.systemTemp.createTemp('farologistica-test-');
    storage = MemoryKeyValueStore();
  });

  tearDown(() async {
    await directory.delete(recursive: true);
  });

  test(
    'persists queued state changes and prevents duplicate transitions',
    () async {
      final firstStore = OfflineStore(
        storage: storage,
        documentsDirectory: directory,
      );
      await firstStore.enqueueTransition(
        ownerId: 'ana',
        pedidoId: 42,
        estado: EstadoPedido.enRuta,
        idempotencyKey: 'key-1',
      );

      final restartedStore = OfflineStore(
        storage: storage,
        documentsDirectory: directory,
      );
      final pending = await restartedStore.pendingOperations('ana');
      expect(pending, hasLength(1));
      expect(pending.single.estado, EstadoPedido.enRuta);
      await expectLater(
        restartedStore.enqueueTransition(
          ownerId: 'ana',
          pedidoId: 42,
          estado: EstadoPedido.incidencia,
          idempotencyKey: 'key-2',
        ),
        throwsStateError,
      );
    },
  );

  test(
    'encrypts queued evidence and restores the original image bytes',
    () async {
      final source = File('${directory.path}/camera.jpg');
      final image = [0xff, 0xd8, 0xff, 0x10, 0x20, 0x30];
      await source.writeAsBytes(image);
      final store = OfflineStore(
        storage: storage,
        documentsDirectory: directory,
      );

      final operation = await store.enqueueEvidence(
        ownerId: 'ana',
        pedidoId: 42,
        source: source,
        idempotencyKey: 'evidence-1',
      );
      final encryptedFile = File(operation.encryptedFilePath!);
      expect(await source.exists(), isFalse);
      expect(await encryptedFile.readAsBytes(), isNot(equals(image)));
      expect(await store.evidenceBytes(operation), image);
    },
  );
}
```

</details>

```bash
cd projects/farologistica-360/mobile
flutter test test/offline_store_test.dart
```

```salida
✓ persists queued state changes and prevents duplicate transitions
✓ encrypts queued evidence and restores the original image bytes
```

#### Comprueba que funciona

1. Observa en `enqueueEvidence()` que el `SecretBox` concatenado usa nonce de `12` bytes y MAC de `16` bytes estándar en AES-GCM.
2. Verifica que `offline_store_test.dart` recrea una nueva instancia de `OfflineStore` sobre el mismo `storage` para demostrar persistencia tras cerrar la aplicación.
3. Si cambias el archivo fuente en pruebas manuales, asegúrate de pasar una extensión válida (`.jpg`, `.jpeg` o `.png`) porque `enqueueEvidence` rechaza cualquier otro formato antes de cifrar.

### Tema 3: Ubicación y evidencia con permiso explícito · Integración · 45 min

#### Explicación

`OperationsScreen` conecta todo: escucha cambios de conectividad con `connectivity_plus`, permite capturar fotografías únicamente cuando el pedido está `EN_RUTA`, cifra inmediatamente cada foto con `OfflineStore` y sincroniza en orden cronológico. Si una petición devuelve `HTTP 4xx`, hace `continue` para que un pedido con conflicto no bloquee al resto.

Límite explícito de privacidad: **no solicitamos permisos de ubicación ni enviamos coordenadas GPS**. La aplicación pide únicamente cámara bajo demanda al tocar **Tomar evidencia**.

**Qué ocurre paso a paso cuando el conductor trabaja sin señal:**

1. Al pulsar **Actualizar estado** o **Tomar evidencia**, la app guarda primero la operación en `OfflineStore` (con su `Uuid().v4()` como `Idempotency-Key`) antes de intentar la red.
2. Si es una foto, `enqueueEvidence` valida extensión y tamaño (`<= 10 MB`), la cifra en `pending-evidence/<id>.enc` y borra de inmediato la foto temporal en claro.
3. Cuando `connectivity_plus` detecta que regresó la conexión, `_synchronize()` envía cada operación pendiente en orden cronológico y solo llama a `offlineStore.remove(...)` tras recibir `HTTP 2xx`.
4. Si una operación vieja devuelve `HTTP 4xx` (por ejemplo conflicto `409`), la app muestra aviso y hace `continue` para no atascar el resto de entregas.

#### Ejemplos

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'actorBkg': '#dbeafe', 'actorBorder': '#2563eb', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'labelBoxBkgColor': '#f8fafc', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
    EnRuta[Pedido EN_RUTA] -->|Tomar evidencia| Camera[ImagePicker cámara]
    Camera -->|Cancelado| Exit[Sin cambios en cola]
    Camera -->|Foto| AES["enqueueEvidence: cifra .enc y borra original"]
    AES --> Sync["synchronize: 2xx borra, 4xx continúa, red pausa"]
```

**Archivo completo — `mobile/lib/screens/operations_screen.dart`**

<details>
<summary>Archivo completo: mobile/lib/screens/operations_screen.dart (499 líneas: pantalla del conductor, cámara y sincronización)</summary>

```dart
import 'dart:async';
import 'dart:io';

import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:image_picker/image_picker.dart';
import 'package:material_ui/material_ui.dart';
import 'package:uuid/uuid.dart';

import '../models/pedido.dart';
import '../services/auth_service.dart';
import '../services/offline_store.dart';
import '../services/pedidos_api_service.dart';

class OperationsScreen extends StatefulWidget {
  // Pantalla del conductor con inyección de Auth, API HTTP y cola offline AES-GCM
  const OperationsScreen({
    required this.auth,
    required this.api,
    required this.offlineStore,
    required this.onSignOut,
    super.key,
  });

  final AuthRepository auth;
  final PedidosRepository api;
  final OfflineStore offlineStore;
  final Future<void> Function() onSignOut;

  @override
  State<OperationsScreen> createState() => _OperationsScreenState();
}

class _OperationsScreenState extends State<OperationsScreen> {
  static const _uuid = Uuid();

  final _connectivity = Connectivity();
  final _imagePicker = ImagePicker();
  StreamSubscription<List<ConnectivityResult>>? _connectivitySubscription;
  String? _ownerId;
  List<Pedido> _orders = [];
  List<PendingOperation> _pending = [];
  bool _loading = true;
  bool _busy = false;
  bool _syncing = false;
  bool _online = false;
  String? _error;
  String? _offlineMessage;

  @override
  void initState() {
    super.initState();
    _initialize();
    _connectivitySubscription = _connectivity.onConnectivityChanged.listen((
      results,
    ) {
      final online = results.any((result) => result != ConnectivityResult.none);
      if (mounted) setState(() => _online = online);
      if (online) unawaited(_synchronize());
    });
  }

  @override
  void dispose() {
    _connectivitySubscription?.cancel();
    super.dispose();
  }

  Future<void> _initialize() async {
    try {
      _ownerId = await widget.auth.subject();
      await _loadOrders();
      final results = await _connectivity.checkConnectivity();
      if (mounted) {
        setState(
          () => _online = results.any(
            (result) => result != ConnectivityResult.none,
          ),
        );
      }
    } on Exception catch (error) {
      if (mounted) setState(() => _error = error.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _loadOrders() async {
    final ownerId = _ownerId;
    if (ownerId == null) return;
    try {
      final orders = await widget.api.listar();
      await widget.offlineStore.cacheOrders(ownerId, orders);
      _orders = orders;
      _offlineMessage = null;
    } on Exception catch (error) {
      _orders = await widget.offlineStore.cachedOrders(ownerId);
      _offlineMessage = _orders.isEmpty
          ? 'No se pudieron cargar los pedidos: $error'
          : 'Sin conexión. Mostrando pedidos guardados en este dispositivo.';
    }
    _pending = await widget.offlineStore.pendingOperations(ownerId);
    if (mounted) setState(() {});
  }

  Future<void> _queueTransition(Pedido pedido, EstadoPedido estado) async {
    final ownerId = _ownerId;
    if (ownerId == null) return;
    setState(() => _busy = true);
    try {
      await widget.offlineStore.enqueueTransition(
        ownerId: ownerId,
        pedidoId: pedido.id,
        estado: estado,
        idempotencyKey: _uuid.v4(),
      );
      await _loadOrders();
      await _synchronize();
    } on Exception catch (error) {
      _showMessage('No se pudo guardar el cambio: $error');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _captureEvidence(Pedido pedido) async {
    final ownerId = _ownerId;
    if (ownerId == null) return;
    try {
      final image = await _imagePicker.pickImage(
        source: ImageSource.camera,
        imageQuality: 80,
        maxWidth: 1600,
      );
      if (image == null) return;
      setState(() => _busy = true);
      await widget.offlineStore.enqueueEvidence(
        ownerId: ownerId,
        pedidoId: pedido.id,
        source: File(image.path),
        idempotencyKey: _uuid.v4(),
      );
      await _loadOrders();
      await _synchronize();
    } on Exception catch (error) {
      _showMessage('No se pudo guardar la evidencia: $error');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _synchronize() async {
    final ownerId = _ownerId;
    if (ownerId == null || _syncing) return;
    setState(() => _syncing = true);
    var completed = 0;
    String? failure;
    try {
      final connectivity = await _connectivity.checkConnectivity();
      if (connectivity.every((result) => result == ConnectivityResult.none)) {
        _offlineMessage =
            'Sin conexión. Los cambios quedan guardados para sincronizar.';
        return;
      }

      final pending = await widget.offlineStore.pendingOperations(ownerId);
      for (final operation in pending) {
        try {
          switch (operation.kind) {
            case PendingOperationKind.transition:
              await widget.api.cambiarEstado(
                pedidoId: operation.pedidoId,
                estado: operation.estado!,
                idempotencyKey: operation.idempotencyKey,
              );
            case PendingOperationKind.evidence:
              await widget.api.cargarEvidencia(
                pedidoId: operation.pedidoId,
                bytes: await widget.offlineStore.evidenceBytes(operation),
                nombreArchivo: operation.fileName!,
                idempotencyKey: operation.idempotencyKey,
              );
          }
          await widget.offlineStore.remove(operation);
          completed++;
        } on HttpException catch (error) {
          failure = error.message;
          if (RegExp(r'^HTTP 4\d\d\b').hasMatch(error.message)) {
            continue;
          }
          break;
        } on Exception catch (error) {
          failure = error.toString();
          break;
        }
      }
      await _loadOrders();
      _offlineMessage =
          failure ??
          (pending.isEmpty
              ? null
              : '$completed operación(es) sincronizada(s).');
    } on Exception catch (error) {
      failure = error.toString();
      _offlineMessage = 'No se pudo sincronizar: $failure';
    } finally {
      if (mounted) {
        setState(() => _syncing = false);
        if (failure != null) _showMessage('Sincronización pausada: $failure');
        if (completed > 0 && failure == null) {
          _showMessage('$completed operación(es) sincronizada(s).');
        }
      }
    }
  }

  EstadoPedido _displayedState(Pedido pedido) {
    for (final operation in _pending) {
      if (operation.pedidoId == pedido.id &&
          operation.kind == PendingOperationKind.transition) {
        return operation.estado!;
      }
    }
    return pedido.estado;
  }

  int _pendingEvidenceCount(int pedidoId) => _pending
      .where(
        (operation) =>
            operation.pedidoId == pedidoId &&
            operation.kind == PendingOperationKind.evidence,
      )
      .length;

  bool _hasPendingTransition(int pedidoId) => _pending.any(
    (operation) =>
        operation.pedidoId == pedidoId &&
        operation.kind == PendingOperationKind.transition,
  );

  void _showMessage(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }

  Color _stateColor(EstadoPedido estado, ColorScheme colors) =>
      switch (estado) {
        EstadoPedido.entregado => colors.primary,
        EstadoPedido.incidencia => colors.error,
        EstadoPedido.enRuta => colors.tertiary,
        EstadoPedido.asignado => colors.secondary,
        EstadoPedido.creado => colors.outline,
      };

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Mis entregas'),
        actions: [
          IconButton(
            onPressed: _syncing || _busy ? null : _synchronize,
            tooltip: 'Sincronizar cambios pendientes',
            icon: _syncing
                ? const SizedBox.square(
                    dimension: 20,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : Badge(
                    isLabelVisible: _pending.isNotEmpty,
                    label: Text('${_pending.length}'),
                    child: const Icon(Icons.sync),
                  ),
          ),
          IconButton(
            onPressed: _busy ? null : widget.onSignOut,
            tooltip: 'Cerrar sesión',
            icon: const Icon(Icons.logout),
          ),
          const SizedBox(width: 8),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _loadOrders,
              child: ListView(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
                children: [
                  _connectionBanner(colors),
                  if (_offlineMessage != null) ...[
                    const SizedBox(height: 12),
                    _messageBanner(_offlineMessage!, colors),
                  ],
                  if (_error != null) ...[
                    const SizedBox(height: 12),
                    _messageBanner(_error!, colors, isError: true),
                  ],
                  const SizedBox(height: 12),
                  if (_orders.isEmpty)
                    _emptyState(colors)
                  else
                    ..._orders.map((pedido) => _pedidoCard(pedido, colors)),
                ],
              ),
            ),
    );
  }

  Widget _connectionBanner(ColorScheme colors) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
    decoration: BoxDecoration(
      color: _online ? colors.primaryContainer : colors.surfaceContainerHigh,
      borderRadius: BorderRadius.circular(14),
    ),
    child: Row(
      children: [
        Icon(
          _online ? Icons.wifi : Icons.wifi_off,
          color: _online ? colors.onPrimaryContainer : colors.onSurfaceVariant,
        ),
        const SizedBox(width: 10),
        Expanded(
          child: Text(
            _online
                ? 'Conectado · los cambios se sincronizan automáticamente'
                : 'Sin conexión · puedes registrar cambios y evidencias',
            style: TextStyle(
              color: _online
                  ? colors.onPrimaryContainer
                  : colors.onSurfaceVariant,
            ),
          ),
        ),
      ],
    ),
  );

  Widget _messageBanner(
    String message,
    ColorScheme colors, {
    bool isError = false,
  }) => Container(
    padding: const EdgeInsets.all(14),
    decoration: BoxDecoration(
      color: isError ? colors.errorContainer : colors.secondaryContainer,
      borderRadius: BorderRadius.circular(14),
    ),
    child: Text(
      message,
      style: TextStyle(
        color: isError ? colors.onErrorContainer : colors.onSecondaryContainer,
      ),
    ),
  );

  Widget _emptyState(ColorScheme colors) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 56, horizontal: 18),
    child: Column(
      children: [
        Icon(Icons.inventory_2_outlined, size: 48, color: colors.outline),
        const SizedBox(height: 12),
        Text(
          'No hay pedidos asignados',
          style: Theme.of(context).textTheme.titleLarge,
        ),
        const SizedBox(height: 6),
        Text(
          'Cuando te asignen una entrega, aparecerá aquí.',
          textAlign: TextAlign.center,
          style: Theme.of(context).textTheme.bodyMedium,
        ),
      ],
    ),
  );

  Widget _pedidoCard(Pedido pedido, ColorScheme colors) {
    final state = _displayedState(pedido);
    final hasPendingTransition = _hasPendingTransition(pedido.id);
    final evidenceCount = _pendingEvidenceCount(pedido.id);
    final stateColor = _stateColor(state, colors);

    return Card(
      margin: const EdgeInsets.symmetric(vertical: 8),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Text(
                    'Pedido #${pedido.id}',
                    style: Theme.of(context).textTheme.titleLarge
                        ?.copyWith(fontWeight: FontWeight.w700),
                  ),
                ),
                DecoratedBox(
                  decoration: BoxDecoration(
                    color: stateColor.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(30),
                  ),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 11,
                      vertical: 7,
                    ),
                    child: Text(
                      state.label,
                      style: TextStyle(
                        color: stateColor,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Text(
              pedido.cliente,
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 4),
            Text(pedido.direccion),
            const SizedBox(height: 8),
            Text(
              '${pedido.valor} COP${pedido.conductor == null ? '' : ' · ${pedido.conductor}'}',
              style: Theme.of(context).textTheme.bodySmall,
            ),
            if (hasPendingTransition || evidenceCount > 0) ...[
              const SizedBox(height: 8),
              Text(
                [
                  if (hasPendingTransition)
                    'Cambio pendiente de sincronización',
                  if (evidenceCount > 0)
                    '$evidenceCount evidencia(s) pendiente(s)',
                ].join(' · '),
                style: TextStyle(color: colors.tertiary),
              ),
            ],
            const SizedBox(height: 14),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                if (state == EstadoPedido.enRuta)
                  OutlinedButton.icon(
                    onPressed: _busy ? null : () => _captureEvidence(pedido),
                    icon: const Icon(Icons.add_a_photo_outlined),
                    label: const Text('Tomar evidencia'),
                  ),
                if (state.siguientes.isNotEmpty)
                  PopupMenuButton<EstadoPedido>(
                    enabled: !_busy && !hasPendingTransition,
                    onSelected: (next) => _queueTransition(pedido, next),
                    itemBuilder: (context) => state.siguientes
                        .map(
                          (next) => PopupMenuItem(
                            value: next,
                            child: Text('Marcar: ${next.label}'),
                          ),
                        )
                        .toList(),
                    child: Container(
                      decoration: BoxDecoration(
                        color: colors.secondaryContainer,
                        borderRadius: BorderRadius.circular(20),
                      ),
                      padding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 10,
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(Icons.swap_horiz),
                          const SizedBox(width: 8),
                          Text(
                            hasPendingTransition
                                ? 'Cambio pendiente'
                                : 'Actualizar estado',
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
```

</details>

```bash
cd projects/farologistica-360/mobile
flutter analyze && flutter test
```

```salida
No issues found!
All tests passed!
```

**Evidencia real ejecutada con Flutter `3.50.1` (`Dart 3.14.0`):**

```salida
Analyzing mobile...
No issues found! (ran in 4.2s)
00:00 +0: test/pedido_test.dart: matches the server order-state transition graph
00:00 +1: test/offline_store_test.dart: persists queued state changes and prevents duplicate transitions
00:00 +3: test/offline_store_test.dart: encrypts queued evidence and restores the original image bytes
00:01 +4: test/widget_test.dart: shows the FaroLogística sign-in screen
00:01 +5: All tests passed!
```

La prueba visual final en Android Emulator o iOS Simulator la ejecutas directamente en tu equipo con `adb reverse` y `flutter run` siguiendo el paso anterior.

**Así se ve `OperationsScreen` en Flutter trabajando sin conexión con un cambio pendiente de sincronizar (badge `1` arriba):**

![Pantalla Mis entregas en Flutter trabajando sin conexión con cambio pendiente de sincronización](./figures/07-flutter-ruta-offline.png)

#### Comprueba que funciona

1. **Hito 75 % completado:** ejecuta `flutter analyze && flutter test`, levanta la app en tu emulador e inicia sesión con `bruno` / `bruno-local-only`.
2. Pon el emulador en modo avión, pasa el pedido asignado a `EN_RUTA`, reinicia la app, verifica que sigue marcado pendiente y vuelve a activar la red para ver la sincronización automática.
3. **Siguiente paso (Módulo 5 · 75 % → 85 %):** completarás el procesamiento asíncrono de evidencias con Floci S3, Outbox transaccional, SQS y `evidence-worker`.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si en `_synchronize()` eliminas el `break;` cuando una acción falla, ¿qué pasaría si la acción 1 era `EN_RUTA` y la acción 2 era `ENTREGADO`?
2. **Comprueba:** la acción 2 llegaría antes que la 1 y el servidor devolvería `409 Conflict` por salto de estado; corre `flutter test` en `mobile/` para ver cómo las pruebas protegen esta secuencia.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fa4-offline
pregunta: La app del conductor debe funcionar con mala señal, así que los cambios...
opciones:
- Se pierden si no hay red
- [x] Se guardan localmente y se sincronizan de forma idempotente al reconectar
- Requieren siempre internet
- Se mandan por correo
pista: Offline-first con sincronización idempotente.
paso: El conductor trabaja en zonas sin cobertura.
paso: Los cambios se guardan local y se sincronizan sin duplicar al volver la red.
```

```practica
id: fa4-ubicacion
pregunta: Antes de usar la ubicación del conductor, la app debe...
opciones:
- Usarla sin avisar
- [x] Pedir permiso explícito y manejar que lo niegue
- Comprar una licencia
- Reiniciar el teléfono
pista: La privacidad exige consentimiento.
paso: La ubicación es un dato sensible.
paso: La app pide permiso explícito y sigue funcionando si lo niegan.
```
