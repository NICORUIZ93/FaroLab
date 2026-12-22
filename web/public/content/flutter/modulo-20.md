# Módulo 20: Seguridad móvil: OAuth 2.0 + PKCE, `flutter_secure_storage` y biometría (`local_auth`)

> **Objetivo del módulo:** Blindar la autenticación corporativa de `aurora_app` generando retos **OAuth 2.0 + PKCE (`SHA-256`)** reales con `crypto 3.0.8`, encapsulando bóvedas cifradas (**Keychain/Keystore**), evitando carreras en renovación de tokens con **`Completer`** e integrando biometría resiliente (`local_auth`).

**Vienes de:** [Módulo 19: Gestión de estado corporativa con BLoC y Cubit (`flutter_bloc` y `bloc_test`)](/curso/flutter/19).

**Sigues con:** [Módulo 21: Notificaciones Push (FCM + Local Notifications) y Deep Linking nativo](/curso/flutter/21).

---

### Tema 1: Flujo OAuth 2.0 + PKCE con `code_verifier` y `code_challenge` (`SHA-256`) · Experto · 45 min

#### Explicación

Una aplicación móvil distribuida en tiendas es un **cliente público**: cualquiera puede descompilar el APK o IPA y extraer cadenas estáticas. Guardar allí un `client_secret` fijo viola las guías OWASP Mobile y expone tus servidores.

**PKCE** (*Proof Key for Code Exchange*) resuelve esto creando un secreto efímero por cada inicio de sesión: un **`code_verifier`** aleatorio criptográfico y su resumen **SHA-256 Base64URL sin `=`** llamado **`code_challenge`**, enviado al iniciar sesión en navegador externo (Custom Tabs / ASWebAuthenticationSession).

#### Ejemplos

```animacion
fl21-oauth-pkce
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
sequenceDiagram
  participant App as "AuroraApp (PkceHelper)"
  participant Auth as "Servidor OIDC (Keycloak)"
  App->>App: "Genera code_verifier (CSPRNG) y challenge S256"
  App->>Auth: "GET /authorize?code_challenge=...&method=S256"
  Auth-->>App: "Redirect App Link con ?code=XYZ"
  App->>Auth: "POST /token (code + code_verifier en texto)"
  Auth-->>App: "200 OK: access_token + refresh_token"
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `Random.secure()` | Entropía criptográfica del sistema operativo (CSPRNG) | Un `Random()` predecible permite adivinar el verificador |
| `sha256` + `base64UrlEncode` sin `'='` | Cumple RFC 7636 exigido por Keycloak, Auth0 y Entra ID | Relleno `'='` provoca `400 invalid_grant` en servidores estrictos |
| `flutter pub add crypto` | Digest SHA-256 estándar auditado en Dart | Reimplementar algoritmos hash propios introduce errores graves |

**`lib/features/auth/data/pkce_helper.dart` en `aurora_app`:**

```dart
import 'dart:convert';
import 'dart:math';
import 'package:crypto/crypto.dart';

class ParPkce {
  final String codeVerifier;
  final String codeChallenge;

  const ParPkce({required this.codeVerifier, required this.codeChallenge});
}

class PkceHelper {
  // Genera verificador criptográfico de alta entropía y su reto S256 Base64URL sin padding
  static ParPkce generarPar({Random? random}) {
    final rng = random ?? Random.secure();
    final bytes = List<int>.generate(32, (_) => rng.nextInt(256));
    final verifier = base64UrlEncode(bytes).replaceAll('=', '');
    final digest = sha256.convert(utf8.encode(verifier));
    final challenge = base64UrlEncode(digest.bytes).replaceAll('=', '');
    return ParPkce(codeVerifier: verifier, codeChallenge: challenge);
  }
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app
flutter pub add crypto
flutter test test/aurora_m21_seguridad_test.dart --plain-name "PKCE"
```

```salida
00:00 +0: M21: PKCE S256 genera verificador y reto Base64URL sin padding
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Implementa `PkceHelper` comprobando que `codeVerifier` mide al menos `43` caracteres y `codeChallenge` no contiene `'='` ni coincide en claro con `codeVerifier`.
2. **Rompe y comprueba · 2 min:** quita `.replaceAll('=', '')` en `challenge` y verifica cómo aparece relleno Base64 inválido que los proveedores OIDC estrictos rechazan.

---

### Tema 2: Almacenamiento cifrado en Keychain/Keystore (`flutter_secure_storage`) · Experto · 45 min

#### Explicación

Guardar un `access_token` o `refresh_token` dentro de **`shared_preferences`** equivale a escribirlo en un archivo XML/plist legible en claro desde copias de seguridad o análisis forense. Ese paquete sirve solo para idioma, tema o preferencias no sensibles.

En dispositivos reales usamos **`flutter_secure_storage`**, que delega al **Keychain** en iOS/macOS y al **EncryptedSharedPreferences / Keystore** por hardware en Android. En `aurora_app` abstraemos la bóveda tras la interfaz **`AlmacenSeguro`** para probar toda la lógica en milisegundos sin emulador.

#### Ejemplos

```animacion
fl21-secure-storage
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Interfaz `AlmacenSeguro` | Desacopla dominio de canales nativos (`MethodChannel`) | Tests unitarios fallan con `MissingPluginException` fuera del teléfono |
| `Keychain` / `Android Keystore` | Cifrado respaldado por enclave seguro de hardware | Tokens quedan expuestos en texto plano dentro de respaldos del sistema |
| `eliminar(clave)` al cerrar sesión | Revoca credenciales locales limpiando la bóveda completa | Un nuevo usuario heredaría tokens de la sesión anterior |

**Contrato `AlmacenSeguro` y respaldo en memoria para pruebas (`lib/features/auth/data/almacen_seguro.dart`):**

```dart
import 'dart:async';

// Contrato desacoplado de flutter_secure_storage (Keychain/Keystore en dispositivo)
abstract class AlmacenSeguro {
  Future<void> guardar({required String clave, required String valor});
  Future<String?> leer(String clave);
  Future<void> eliminar(String clave);
}

class AlmacenSeguroMemoria implements AlmacenSeguro {
  final Map<String, String> _boveda = {};

  @override
  Future<void> guardar({required String clave, required String valor}) async {
    _boveda[clave] = valor;
  }

  @override
  Future<String?> leer(String clave) async => _boveda[clave];

  @override
  Future<void> eliminar(String clave) async {
    _boveda.remove(clave);
  }
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter analyze lib/features/auth/data/almacen_seguro.dart
```

```salida
Analyzing almacen_seguro.dart...
No issues found! (ran in 1.4s)
```

#### Comprueba que funciona

1. Separa en `aurora_app` el contrato `AlmacenSeguro` (que en móvil implementa `FlutterSecureStorage`) y verifica que `PreferenciasRepo` (`M7`) jamás almacena credenciales.
2. **Rompe y comprueba · 2 min:** intenta leer `'refresh_token'` cuando el almacén está vacío y verifica que `GestorRefreshToken` lanza `StateError('Sesión ausente...')` para redirigir limpiamente al login.

---

### Tema 3: Renovación de tokens sin condiciones de carrera (`Completer` + interceptor Dio) · Experto · 50 min

#### Explicación

Al abrir una pantalla corporativa es habitual disparar tres peticiones paralelas (`/catalogo`, `/pedidos`, `/perfil`). Si el `access_token` caducó, las tres reciben **HTTP 401** simultáneamente. Sin coordinación, las tres llaman a `/oauth/token` al mismo tiempo.

Como los servidores modernos aplican **rotación de refresh token** (un uso por token), la segunda y tercera petición fallan provocando cierre abrupto de sesión. Encapsular un único **`Completer<String>? _enProgreso`** asegura que tres respuestas `401` ejecuten **exactamente 1** llamada al servidor.

#### Ejemplos

```animacion
fl21-refresh-mutex
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `Completer<String>? _enProgreso` | Comparte el mismo `Future` entre llamadas concurrentes | Múltiples `POST /token` paralelos invalidan la sesión rotada |
| `try / catch` + `completer.completeError` | Propaga fallo de red a todos los llamadores esperando | Las peticiones secundarias quedarían colgadas para siempre |
| `finally { _enProgreso = null; }` | Libera el cerrojo lógico al terminar éxito o fallo | Futuras renovaciones tras vencer el nuevo token reutilizarían el token viejo |

**`GestorRefreshToken` en `lib/features/auth/data/almacen_seguro.dart`:**

```dart
// Coordina múltiples 401 concurrentes para ejecutar un único refresh_token atómico
class GestorRefreshToken {
  final AlmacenSeguro almacen;
  final Future<String> Function(String refreshToken) renovarEnServidor;
  Completer<String>? _enProgreso;

  GestorRefreshToken({
    required this.almacen,
    required this.renovarEnServidor,
  });

  Future<String> obtenerAccessTokenValido() async {
    final existente = _enProgreso;
    if (existente != null) {
      // Todas las peticiones simultáneas esperan el mismo Completer sin duplicar /refresh
      return existente.future;
    }

    final completer = Completer<String>();
    _enProgreso = completer;
    try {
      final refresh = await almacen.leer('refresh_token');
      if (refresh == null || refresh.isEmpty) {
        throw StateError('Sesión ausente: falta refresh_token cifrado');
      }
      final nuevoAccess = await renovarEnServidor(refresh);
      await almacen.guardar(clave: 'access_token', valor: nuevoAccess);
      completer.complete(nuevoAccess);
      return nuevoAccess;
    } catch (e, st) {
      completer.completeError(e, st);
      rethrow;
    } finally {
      _enProgreso = null;
    }
  }
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m21_seguridad_test.dart --plain-name "serializa"
```

```salida
00:00 +0: M21: GestorRefreshToken serializa 3 llamadas 401 concurrentes en 1 solo refresh
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Ejecuta el test de concurrencia con `Future.wait([...])` de 3 llamadas y verifica `expect(llamadasServidor, 1)` y las 3 recibiendo `'jwt-nuevo-1'`.
2. **Rompe y comprueba · 2 min:** comenta el `if (existente != null) return existente.future;` y observa cómo `llamadasServidor` salta inmediatamente a `3` rompiendo la rotación del token.

---

### Tema 4: Autenticación biométrica (`local_auth`), fallback PIN y manejo de `PlatformException` · Experto · 45 min

#### Explicación

Aprobar un pago corporativo o desbloquear datos sensibles requiere confirmar presencia física mediante FaceID o huella dactilar (**`local_auth`**). Nunca confíes solo en biometría sin contemplar el mundo real: sensores bloqueados (`LockedOut`) tras varios fallos o usuarios sin huella registrada.

Modelando **`ResultadoBiometria`** con una `sealed class` y capturando **`PlatformException`**, garantizamos que un error hardware derive limpiamente hacia **PIN corporativo** (`BiometriaFallbackPin`) sin cerrar ni colgar la aplicación.

#### Ejemplos

```animacion
fl21-biometria-gate
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `estaDisponible()` previo | Detecta teléfonos sin sensor ni biometría configurada | Mostraría diálogo roto o denegaría acceso permanente sin alternativa |
| `on PlatformException catch (e)` | Atrapa códigos nativos como `LockedOut` o `NotEnrolled` | Excepción no capturada bloquea botones críticos de pago |
| `BiometriaFallbackPin` | Fuerza paso explícito a PIN/contraseña cuando falla el hardware | El usuario queda encerrado fuera de su propia cuenta |

**`lib/features/auth/data/biometria_gate.dart` y prueba completa en `Red de seguridad`:**

<details>
<summary>Red de seguridad: biometria_gate.dart y test/aurora_m21_seguridad_test.dart completos</summary>

```dart
import 'package:flutter/services.dart';

// Resultado tipado para decidir si abrir sesión o ofrecer respaldo con PIN/contraseña
sealed class ResultadoBiometria {
  const ResultadoBiometria();
}

class BiometriaAutorizada extends ResultadoBiometria {
  const BiometriaAutorizada();
}

class BiometriaFallbackPin extends ResultadoBiometria {
  final String motivo;
  const BiometriaFallbackPin(this.motivo);
}

class BiometriaDenegada extends ResultadoBiometria {
  const BiometriaDenegada();
}

abstract class ProveedorBiometrico {
  Future<bool> estaDisponible();
  Future<bool> autenticar({required String motivo});
}

class BiometriaGate {
  final ProveedorBiometrico _proveedor;
  const BiometriaGate(this._proveedor);

  Future<ResultadoBiometria> verificarAcceso() async {
    try {
      final disponible = await _proveedor.estaDisponible();
      if (!disponible) {
        return const BiometriaFallbackPin('Sensor no configurado; usa PIN corporativo');
      }
      final ok = await _proveedor.autenticar(
        motivo: 'Confirma tu identidad para aprobar pagos en Tienda Aurora',
      );
      return ok ? const BiometriaAutorizada() : const BiometriaDenegada();
    } on PlatformException catch (e) {
      // Errores hardware como LockedOut o NotEnrolled derivan a fallback seguro sin crashear
      return BiometriaFallbackPin(e.code);
    }
  }
}
```

```dart
import 'dart:math';
import 'package:aurora_app/features/auth/data/almacen_seguro.dart';
import 'package:aurora_app/features/auth/data/biometria_gate.dart';
import 'package:aurora_app/features/auth/data/pkce_helper.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

class _BiometriaFake implements ProveedorBiometrico {
  // Simula respuestas hardware deterministas sin requerir FaceID o huella real
  final bool disponible;
  final bool lanzarLockedOut;
  final bool aprueba;

  _BiometriaFake({this.disponible = true, this.lanzarLockedOut = false, this.aprueba = true});

  @override
  Future<bool> estaDisponible() async => disponible;

  @override
  Future<bool> autenticar({required String motivo}) async {
    if (lanzarLockedOut) throw PlatformException(code: 'LockedOut');
    return aprueba;
  }
}

void main() {
  test('M21: PKCE S256 genera verificador y reto Base64URL sin padding', () {
    final par = PkceHelper.generarPar(random: Random(42));
    expect(par.codeVerifier.length, greaterThanOrEqualTo(43));
    expect(par.codeChallenge.contains('='), isFalse);
    expect(par.codeVerifier == par.codeChallenge, isFalse);
  });

  test('M21: GestorRefreshToken serializa 3 llamadas 401 concurrentes en 1 solo refresh', () async {
    final almacen = AlmacenSeguroMemoria();
    await almacen.guardar(clave: 'refresh_token', valor: 'rt-inicial');
    var llamadasServidor = 0;

    final gestor = GestorRefreshToken(
      almacen: almacen,
      renovarEnServidor: (rt) async {
        llamadasServidor++;
        await Future<void>.delayed(const Duration(milliseconds: 20));
        return 'jwt-nuevo-$llamadasServidor';
      },
    );

    final resultados = await Future.wait([
      gestor.obtenerAccessTokenValido(),
      gestor.obtenerAccessTokenValido(),
      gestor.obtenerAccessTokenValido(),
    ]);

    expect(llamadasServidor, 1);
    expect(resultados, ['jwt-nuevo-1', 'jwt-nuevo-1', 'jwt-nuevo-1']);
    expect(await almacen.leer('access_token'), 'jwt-nuevo-1');
  });

  test('M21: BiometriaGate degrada con seguridad a PIN ante LockedOut y sensor ausente', () async {
    final gateBloqueado = BiometriaGate(_BiometriaFake(lanzarLockedOut: true));
    final resBloqueado = await gateBloqueado.verificarAcceso();
    expect(resBloqueado, isA<BiometriaFallbackPin>());
    expect((resBloqueado as BiometriaFallbackPin).motivo, 'LockedOut');

    final gateSinSensor = BiometriaGate(_BiometriaFake(disponible: false));
    expect(await gateSinSensor.verificarAcceso(), isA<BiometriaFallbackPin>());

    final gateDenegado = BiometriaGate(_BiometriaFake(aprueba: false));
    expect(await gateDenegado.verificarAcceso(), isA<BiometriaDenegada>());
  });
}
```

</details>

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m21_seguridad_test.dart --reporter expanded
```

```salida
00:00 +0: M21: PKCE S256 genera verificador y reto Base64URL sin padding
00:00 +1: M21: GestorRefreshToken serializa 3 llamadas 401 concurrentes en 1 solo refresh
00:00 +2: M21: BiometriaGate degrada con seguridad a PIN ante LockedOut y sensor ausente
00:00 +3: All tests passed!
```

#### Comprueba que funciona

1. Ejecuta `flutter test test/aurora_m21_seguridad_test.dart --reporter expanded` confirmando `00:00 +3: All tests passed!`.
2. **Prueba en caliente · 2 min:** ejecuta `flutter run -d chrome` abriendo la consola de **Flutter DevTools → Network** sobre `/login` del router y comprueba que ninguna contraseña ni token viaja sin parámetros PKCE o se escribe en `shared_preferences`.
3. **Rompe y comprueba · 2 min:** quita el bloque `on PlatformException catch` de `BiometriaGate` y observa cómo la simulación de `LockedOut` deja escapar una excepción sin controlar.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fl20-pkce
pregunta: ¿Por qué OAuth 2.0 con PKCE es el flujo recomendado en apps móviles?
opciones:
- Es más rápido
- [x] Protege el intercambio del código de autorización en clientes públicos que no guardan secretos
- No necesita servidor
- Evita el login
pista: Las apps móviles no pueden guardar un secreto de cliente a salvo.
paso: Una app móvil es un cliente "público": su secreto se puede extraer.
paso: PKCE añade una prueba dinámica que impide robar el código de autorización.
```

```practica
id: fl20-securestorage
pregunta: ¿Dónde se guardan tokens y datos sensibles en el móvil?
opciones:
- En SharedPreferences en texto plano
- [x] En almacenamiento seguro (flutter_secure_storage: Keychain/Keystore)
- En un archivo .txt
- En la imagen de la app
pista: El almacenamiento normal no está cifrado.
paso: SharedPreferences guarda en claro.
paso: flutter_secure_storage usa Keychain (iOS)/Keystore (Android), cifrado.
```
