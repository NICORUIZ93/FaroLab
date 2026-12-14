import { LiveCodeConfig } from './codigo-vivo-model';

export const FL21_OAUTH_PKCE: LiveCodeConfig = {
  title: 'Flutter M21: OAuth 2.0 + PKCE con code_verifier y reto SHA-256',
  steps: [
    {
      caption: 'Error típico: incrustar un client_secret fijo dentro del binario Flutter o enviar usuario/contraseña directo sin PKCE.',
      files: [{
        name: 'login_inseguro.dart',
        code: "// ✘ Cualquiera extrae CLIENT_SECRET descomprimiendo el APK/IPA\nconst clientSecret = 'aurora-secret-prod-9981';",
      }],
      active: 'login_inseguro.dart',
      output: {
        cmd: 'Análisis de seguridad móvil (OWASP M1)',
        lines: ['✘ Crítico: credencial estática expuesta en el binario cliente'],
      },
    },
    {
      caption: 'Solución: generar por sesión un code_verifier aleatorio CSPRNG y su code_challenge S256 Base64URL sin padding.',
      files: [{
        name: 'pkce_helper.dart',
        code: "// Genera verificador criptográfico de alta entropía y su reto S256 Base64URL sin padding\nstatic ParPkce generarPar({Random? random}) {\n  final rng = random ?? Random.secure();\n  final bytes = List<int>.generate(32, (_) => rng.nextInt(256));\n  final verifier = base64UrlEncode(bytes).replaceAll('=', '');\n  final digest = sha256.convert(utf8.encode(verifier));\n  final challenge = base64UrlEncode(digest.bytes).replaceAll('=', '');\n  return ParPkce(codeVerifier: verifier, codeChallenge: challenge);\n}",
      }],
      active: 'pkce_helper.dart',
      output: {
        cmd: 'flutter test test/aurora_m21_seguridad_test.dart',
        lines: ['✔ PKCE S256 verificado: verificador >= 43 chars y challenge sin "="'],
      },
    },
  ],
};

export const FL21_SECURE_STORAGE: LiveCodeConfig = {
  title: 'Flutter M21: almacenamiento cifrado en Keychain/Keystore (flutter_secure_storage)',
  steps: [
    {
      caption: 'Error típico: guardar access_token y refresh_token en SharedPreferences en texto plano legible desde backup o root.',
      files: [{
        name: 'prefs_inseguro.dart',
        code: "// ✘ SharedPreferences escribe XML/plist sin cifrado por hardware\nawait prefs.setString('refresh_token', token);",
      }],
      active: 'prefs_inseguro.dart',
      output: {
        cmd: 'Inspección de /data/data/.../shared_prefs',
        lines: ['✘ Token de larga duración legible en claro en archivo XML'],
      },
    },
    {
      caption: 'Solución: encapsular flutter_secure_storage tras la interfaz AlmacenSeguro respaldada por iOS Keychain y Android Keystore.',
      files: [{
        name: 'almacen_seguro.dart',
        code: "// Contrato desacoplado de flutter_secure_storage (Keychain/Keystore en dispositivo)\nabstract class AlmacenSeguro {\n  Future<void> guardar({required String clave, required String valor});\n  Future<String?> leer(String clave);\n  Future<void> eliminar(String clave);\n}",
      }],
      active: 'almacen_seguro.dart',
      output: {
        cmd: 'Auditoría de almacenamiento seguro',
        lines: ['✔ Secretos cifrados en enclave hardware y testeables en memoria'],
      },
    },
  ],
};

export const FL21_REFRESH_MUTEX: LiveCodeConfig = {
  title: 'Flutter M21: renovación de tokens sin condiciones de carrera usando Completer',
  steps: [
    {
      caption: 'Error típico: 3 pantallas reciben HTTP 401 a la vez y disparan 3 llamadas paralelas a /oauth/token rotando el refresh token.',
      files: [{
        name: 'refresh_sin_lock.dart',
        code: '// ✘ La segunda llamada usa el refresh_token ya invalidado por la primera\nfinal res = await dio.post("/refresh", data: {"token": rt});',
      }],
      active: 'refresh_sin_lock.dart',
      output: {
        cmd: '3 peticiones 401 simultáneas al abrir el dashboard',
        lines: ['✘ HTTP 401 Invalid Refresh Token -> sesión cerrada por error'],
      },
    },
    {
      caption: 'Solución: compartir un único Completer<String>? _enProgreso en GestorRefreshToken para ejecutar 1 solo /refresh atómico.',
      files: [{
        name: 'almacen_seguro.dart',
        code: "// Coordina múltiples 401 concurrentes para ejecutar un único refresh_token atómico\nfinal existente = _enProgreso;\nif (existente != null) return existente.future;\nfinal completer = Completer<String>();\n_enProgreso = completer;\ntry {\n  final nuevo = await renovarEnServidor(refresh);\n  completer.complete(nuevo);\n  return nuevo;\n} finally {\n  _enProgreso = null;\n}",
      }],
      active: 'almacen_seguro.dart',
      output: {
        cmd: 'flutter test test/aurora_m21_seguridad_test.dart',
        lines: ["✔ 3 llamadas 401 simultáneas ejecutaron 1 refresh -> 'jwt-nuevo-1'"],
      },
    },
  ],
};

export const FL21_BIOMETRIA_GATE: LiveCodeConfig = {
  title: 'Flutter M21: puerta biométrica (local_auth) con fallback seguro a PIN',
  steps: [
    {
      caption: 'Error típico: asumir que todo teléfono tiene huella registrada y no capturar PlatformException(code: LockedOut).',
      files: [{
        name: 'biometria_fragil.dart',
        code: '// ✘ Lanza excepción sin atrapar si el usuario falló 5 intentos de huella\nfinal ok = await auth.authenticate(localizedReason: "Pagar");',
      }],
      active: 'biometria_fragil.dart',
      output: {
        cmd: '5 intentos fallidos de FaceID / huella',
        lines: ['✘ Unhandled PlatformException(LockedOut): botón Pagar congelado'],
      },
    },
    {
      caption: 'Solución: modelar ResultadoBiometria sellado para derivar limpiamente LockedOut o sensor ausente hacia PIN corporativo.',
      files: [{
        name: 'biometria_gate.dart',
        code: "// Errores hardware como LockedOut o NotEnrolled derivan a fallback seguro sin crashear\ntry {\n  if (!await _proveedor.estaDisponible()) {\n    return const BiometriaFallbackPin('Sensor no configurado; usa PIN corporativo');\n  }\n  final ok = await _proveedor.autenticar(motivo: 'Confirma tu identidad...');\n  return ok ? const BiometriaAutorizada() : const BiometriaDenegada();\n} on PlatformException catch (e) {\n  return BiometriaFallbackPin(e.code);\n}",
      }],
      active: 'biometria_gate.dart',
      output: {
        cmd: 'flutter test test/aurora_m21_seguridad_test.dart',
        lines: ['✔ LockedOut y sensor ausente degradan con seguridad a BiometriaFallbackPin'],
      },
    },
  ],
};
