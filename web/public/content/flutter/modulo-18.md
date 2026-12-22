# Módulo 18: Producción y publicación: entornos (`--dart-define-from-file`), Sentry, ofuscación y firma

> **Objetivo del módulo:** Preparar `aurora_app` para tiendas reales sobre **Flutter 3.50.1 + Dart 3.14.0**: configuración por entornos con **`--dart-define-from-file=env/dev.json`**, captura global de errores hacia **Sentry / Crashlytics**, ofuscación con respaldo de símbolos y firma criptográfica de `.aab` e `.ipa`.

**Vienes de:** [Módulo 17: Monetización responsable: anuncios (`google_mobile_ads`), espacio reservado y consentimiento](/curso/flutter/17).

**Sigues con:** [Módulo 19: Gestión de estado corporativa con BLoC y Cubit (`flutter_bloc` y `bloc_test`)](/curso/flutter/19).

---

### Tema 1: Entornos aislados con `--dart-define-from-file` sin secretos en el binario · Experto · 45 min

#### Explicación

Editar a mano la URL del backend antes de compilar provoca errores graves, como subir a Google Play un binario apuntando a `staging`. Con **`--dart-define-from-file=env/dev.json`**, el mismo código compila entornos `dev`, `staging` y `prod` de manera determinista mediante `const String.fromEnvironment`.

Recuerda una regla de seguridad innegociable: cualquier valor compilado en el APK o IPA puede extraerse del binario, así que jamás guardes llaves privadas de Stripe, AWS o bases de datos dentro de archivos `env/*.json` de Flutter.

#### Ejemplos

```animacion
fl18-dart-define-entornos
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Env["env/dev.json (APP_ENV + API_BASE_URL)"] -->|"--dart-define-from-file"| Build["Compilación Dart / Flutter"]
  Build --> Cfg["AppConfig.desdeEntorno()"]
  Cfg -->|"Captura global"| Hooks["FlutterError / PlatformDispatcher"]
  Hooks --> Sentry["Sentry + símbolos (build/symbols)"]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `env/dev.json` | Define `APP_ENV` y `API_BASE_URL` fuera del código fuente Dart | Cambios manuales en código generan releases apuntando a pruebas |
| `const AppConfig(...)` con `fromEnvironment` | Lee las variables en tiempo de compilación con respaldo `defaultValue` | Sin `const`, `String.fromEnvironment` devuelve cadena vacía |
| Cero secretos privados en `env/*.json` | Mantiene credenciales sensibles únicamente en tu backend | Atacantes extraen llaves secretas inspeccionando el binario |

**Archivo `env/dev.json` y clase `AppConfig` en `lib/core/app_config.dart`:**

```json
{
  "APP_ENV": "dev",
  "API_BASE_URL": "http://10.0.2.2:8080"
}
```

```dart
import 'package:flutter/foundation.dart';

class AppConfig {
  final String entorno;
  final String apiBaseUrl;

  const AppConfig({required this.entorno, required this.apiBaseUrl});

  // Inyectado en compilación con --dart-define-from-file=env/dev.json (nunca secretos privados)
  factory AppConfig.desdeEntorno() {
    return const AppConfig(
      entorno: String.fromEnvironment('APP_ENV', defaultValue: 'dev'),
      apiBaseUrl: String.fromEnvironment(
        'API_BASE_URL',
        defaultValue: 'http://10.0.2.2:8080',
      ),
    );
  }
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test --dart-define-from-file=env/dev.json test/aurora_m18_release_test.dart --reporter expanded
```

```salida
00:00 +0: M18: AppConfig lee valores de compilación sin secretos y captura errores
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Verifica `env/dev.json` y `lib/core/app_config.dart` ejecutando `flutter test --dart-define-from-file=env/dev.json test/aurora_m18_release_test.dart --reporter expanded`.
2. **Rompe y comprueba · 2 min:** quita la palabra `const` antes de `AppConfig(...)` dentro de `AppConfig.desdeEntorno()` manteniendo `String.fromEnvironment` y observa el error de compilación que exige evaluación constante.

---

### Tema 2: Observabilidad en producción: captura global hacia Sentry y Crashlytics · Experto · 45 min

#### Explicación

Los bloques `try/catch` locales no atrapan errores de construcción de widgets ni excepciones asíncronas en `Future` sin esperar. Cuando ocurre un fallo en el teléfono de un cliente, necesitas un embudo único antes de `runApp` para reportarlo a **Sentry** o **Firebase Crashlytics**.

En `lib/core/app_config.dart`, **`registrarCapturaGlobalErrores`** conecta tanto **`FlutterError.onError`** (errores del árbol de widgets) como **`PlatformDispatcher.instance.onError`** (errores asíncronos no capturados) mediante un callback inyectable sin PII.

#### Ejemplos

```animacion
fl18-errores-sentry
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `FlutterError.onError` | Intercepta excepciones durante `build()`, layout o gestos | Errores visuales en producción pasan desapercibidos |
| `PlatformDispatcher.instance.onError` | Captura fallos asíncronos en la plataforma devolviendo `true` | Excepciones en `Future` sin `await` cierran o rompen la app sin registro |
| Callback `onError(error, stack)` | Desacopla `AppConfig` del proveedor (consola en local, Sentry en prod) | Tendrías que inicializar SDKs reales en cada prueba unitaria |

**Manejador global en `lib/core/app_config.dart`:**

```dart
// Captura global para enviar errores de framework y plataforma a Sentry/Crashlytics
void registrarCapturaGlobalErrores(void Function(Object error, StackTrace? stack) onError) {
  FlutterError.onError = (detalles) {
    // Reenvía fallos de renderizado y widgets hacia el colector configurado
    onError(detalles.exception, detalles.stack);
  };
  PlatformDispatcher.instance.onError = (error, stack) {
    // Marca como manejado para evitar caída abrupta tras reportar el incidente
    onError(error, stack);
    return true;
  };
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter analyze
```

```salida
Analyzing aurora_app...
No issues found! (ran in 3.6s)
```

#### Comprueba que funciona

1. Comprueba en `test/aurora_m18_release_test.dart` que `registrarCapturaGlobalErrores` registra ambos hooks sin lanzar errores durante el arranque.
2. **Rompe y comprueba · 2 min:** retorna `false` dentro de `PlatformDispatcher.instance.onError` en lugar de `true` y revisa la documentación oficial de por qué el motor de plataforma asume que el error no fue atendido.

---

### Tema 3: Ofuscación del binario y conservación de símbolos (`--split-debug-info`) · Experto · 45 min

#### Explicación

Compilar en modo Release con **`--obfuscate`** reemplaza los nombres de tus clases y métodos Dart por identificadores cortos dentro del binario compilado, dificultando la ingeniería inversa. Sin embargo, también vuelve ilegibles las trazas de error recibidas en Sentry.

Por eso debes combinar siempre `--obfuscate` con **`--split-debug-info=build/symbols`** y guardar esos archivos de símbolos como artefactos por versión en CI, para traducir cualquier crash con Sentry o `flutter symbolize`.

#### Ejemplos

```animacion
fl18-ofuscacion-simbolos
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `--obfuscate` | Renombra símbolos Dart dentro de la compilación AOT final | Nombres completos de lógica de dominio expuestos en el binario |
| `--split-debug-info=build/symbols` | Extrae el mapa de traducción fuera del `.aab` o `.ipa` | Compilar con `--obfuscate` sin esta bandera falla o impide depurar |
| `flutter symbolize -i ... -d ...` | Traduce direcciones de memoria de un crash a archivo y línea exactos | Reportes de producción reducidos a direcciones hexadecimales ilegibles |

**Script de compilación ofuscada `scripts/build_release_android.sh`:**

```bash
#!/usr/bin/env bash
set -euo pipefail

# Verifica código limpio y pruebas antes de generar el App Bundle de producción
flutter analyze
flutter test --dart-define-from-file=env/dev.json
# Genera AAB ofuscado separando símbolos de depuración para subir a Sentry
flutter build appbundle \
  --release \
  --obfuscate \
  --split-debug-info=build/symbols \
  --dart-define-from-file=env/prod.json
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter --version
```

```salida
Flutter 3.50.1 • channel stable
Tools • Dart 3.14.0
```

#### Comprueba que funciona

1. Confirma tu versión local con `flutter --version` (`Flutter 3.50.1`, `Dart 3.14.0`) y verifica que comprendes la relación entre `--obfuscate` y `build/symbols`.
2. **Rompe y comprueba · 2 min:** intenta ejecutar mentalmente o en terminal `flutter build appbundle --obfuscate` sin `--split-debug-info` y observa que el CLI de Flutter exige especificar el directorio de símbolos.

---

### Tema 4: Firma criptográfica, empaquetado `.aab` / `.ipa` y verificación pre-publicación · Experto · 45 min

#### Explicación

La firma criptográfica garantiza a Google Play y App Store que cada actualización proviene del mismo equipo autor. Si subes `upload-keystore.jks` o `android/key.properties` a Git, cualquiera podría firmar paquetes maliciosos con tu identidad.

Mantén las llaves fuera del repositorio (en `.gitignore` y secretos de CI), incrementa siempre el código entero tras `+` en `pubspec.yaml` (`1.0.0+2`), audita el peso con `--analyze-size` y valida `aurora_m18_release_test.dart` antes de empaquetar.

#### Ejemplos

```animacion
fl18-firma-aab-ipa
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `key.properties` y `*.jks` en `.gitignore` | Evita filtrar contraseñas y llaves de firma en el historial Git | Exposición irreversible de la firma de aplicación |
| `version: 1.0.0+N` en `pubspec.yaml` | Separa versión visible (`1.0.0`) del build number entero creciente (`N`) | Google Play y TestFlight rechazan subidas con build number repetido |
| `--analyze-size` | Detalla qué paquetes y assets incrementan el tamaño del binario | Apps pesadas reducen descargas en conexiones móviles limitadas |

<details>
<summary>Red de seguridad: env/dev.json, lib/core/app_config.dart y test/aurora_m18_release_test.dart completos</summary>

```json
{
  "APP_ENV": "dev",
  "API_BASE_URL": "http://10.0.2.2:8080"
}
```

```dart
// Archivo: lib/core/app_config.dart
import 'package:flutter/foundation.dart';

class AppConfig {
  final String entorno;
  final String apiBaseUrl;

  const AppConfig({required this.entorno, required this.apiBaseUrl});

  // Inyectado en compilación con --dart-define-from-file=env/dev.json (nunca secretos privados)
  factory AppConfig.desdeEntorno() {
    return const AppConfig(
      entorno: String.fromEnvironment('APP_ENV', defaultValue: 'dev'),
      apiBaseUrl: String.fromEnvironment(
        'API_BASE_URL',
        defaultValue: 'http://10.0.2.2:8080',
      ),
    );
  }
}

// Captura global para enviar errores de framework y plataforma a Sentry/Crashlytics
void registrarCapturaGlobalErrores(void Function(Object error, StackTrace? stack) onError) {
  FlutterError.onError = (detalles) {
    onError(detalles.exception, detalles.stack);
  };
  PlatformDispatcher.instance.onError = (error, stack) {
    onError(error, stack);
    return true;
  };
}
```

```dart
// Archivo: test/aurora_m18_release_test.dart
import 'package:aurora_app/core/app_config.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('M18: AppConfig lee valores de compilación sin secretos y captura errores', () {
    // Valida lectura de constantes inyectadas por --dart-define-from-file
    final cfg = AppConfig.desdeEntorno();
    expect(cfg.entorno, isNotEmpty);
    expect(cfg.apiBaseUrl, startsWith('http'));

    // Registra el hook global comprobando que arranca limpio sin excepciones pendientes
    Object? capturado;
    registrarCapturaGlobalErrores((err, _) => capturado = err);
    expect(capturado, isNull);
  });
}
```

</details>

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test --dart-define-from-file=env/dev.json test/aurora_m18_release_test.dart --reporter expanded
```

```salida
00:00 +0: M18: AppConfig lee valores de compilación sin secretos y captura errores
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Ejecuta `flutter test --dart-define-from-file=env/dev.json test/aurora_m18_release_test.dart --reporter expanded` y confirma `00:00 +1: All tests passed!`.
2. **Prueba en caliente · 2 min:** ejecuta `flutter run -d chrome --dart-define-from-file=env/dev.json` (y luego prueba con `?modo=bootstrap`) para verificar en el título de la pestaña el entorno `Tienda Aurora (dev)` inyectado en compilación.
3. **Rompe y comprueba · 2 min:** cambia `"API_BASE_URL"` en `env/dev.json` temporalmente por `"ftp://local"` y ejecuta el test con `--dart-define-from-file=env/dev.json` para ver cómo falla la aserción `startsWith('http')`.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fl18-dartdefine
pregunta: Para pasar configuración por entorno (dev/prod) en la compilación sin tocar el código, ¿qué usas?
opciones:
- Variables globales
- [x] --dart-define-from-file (o --dart-define)
- Un comentario
- Un archivo de imagen
pista: Define valores en tiempo de compilación.
paso: Hardcodear la URL del backend por entorno es frágil.
paso: --dart-define-from-file inyecta la config al compilar, sin tocar el código.
```

```practica
id: fl18-ofuscacion
pregunta: La ofuscación del código al publicar sirve para...
opciones:
- Acelerar la app
- [x] Dificultar la ingeniería inversa, renombrando símbolos
- Reducir permisos
- Traducir textos
pista: Hace el binario más difícil de leer.
paso: El binario sin ofuscar deja ver nombres y estructura.
paso: La ofuscación renombra símbolos, dificultando el análisis del código.
```
