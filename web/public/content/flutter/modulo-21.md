# Módulo 21: Notificaciones Push (FCM + Local Notifications) y Deep Linking nativo

> **Objetivo del módulo:** Dominar el ciclo completo de notificaciones Push en Flutter (**foreground, background y terminated**), configurar canales Android con **`flutter_local_notifications`**, habilitar enlaces verificados (**App Links / Universal Links**) y blindar cada destino antes de enviarlo a **`go_router`**.

**Vienes de:** [Módulo 20: Seguridad móvil: OAuth 2.0 + PKCE, `flutter_secure_storage` y biometría (`local_auth`)](/curso/flutter/20).

**Sigues con:** [Módulo 22: Flavors (`dev`/`staging`/`prod`), DI con `get_it`/`injectable` y CI/CD móvil](/curso/flutter/22).

---

### Tema 1: Arquitectura de notificaciones Push (FCM) en foreground, background y terminated · Experto · 45 min

#### Explicación

En móvil no existe un único evento para notificaciones Push. El sistema operativo (Android o iOS) entrega el mensaje por rutas totalmente distintas según el estado de `aurora_app` en ese instante: **primer plano (abierta)**, **segundo plano (minimizada)** o **terminada (cerrada en memoria)**.

Cuando la app está abierta en pantalla, ni Android ni iOS dibujan el banner superior automáticamente: tu app debe interceptar `FirebaseMessaging.onMessage` y mostrar una alerta local si corresponde.

#### Ejemplos

```animacion
fl22-fcm-ciclo
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart TD
  Push["Push FCM entrante"] --> Estado{"¿Estado de AuroraApp?"}
  Estado -->|"Terminated (cerrada)"| Init["getInitialMessage() al arrancar"]
  Estado -->|"Background (minimizada)"| Open["onMessageOpenedApp.listen"]
  Estado -->|"Foreground (en pantalla)"| Local["onMessage -> flutter_local_notifications"]
  Init --> Valid["EnrutadorNotificaciones (lista blanca)"]
  Open --> Valid
  Local --> Valid
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `getInitialMessage()` | Recupera la notificación que despertó a la app cerrada | Tocar un aviso en frío abre la pantalla principal ignorando el producto |
| `onMessageOpenedApp` | Captura el toque cuando la app estaba en segundo plano | Navegar desde background deja al usuario en la pantalla anterior |
| `@pragma('vm:entry-point')` | Protege el handler background contra *tree-shaking* en release AOT | En builds release el manejador segundo plano desaparece y falla en silencio |

**Contrato de arranque FCM en el Composition Root:**

```dart
// Tres ganchos complementarios cubren primer plano, segundo plano y app cerrada
Future<void> suscribirCicloPush({
  required Future<Map<String, Object?>?> Function() leerMensajeInicial,
  required Stream<Map<String, Object?>> alAbrirDesdeBackground,
  required Stream<Map<String, Object?>> enPrimerPlano,
  required void Function(String ruta) navegar,
  required void Function(Map<String, Object?> data) mostrarBannerLocal,
}) async {
  // 1. App terminada: revisa si arrancó por toque sobre una notificación
  final inicial = await leerMensajeInicial();
  if (inicial != null) navegar(EnrutadorNotificaciones.resolverRutaDesdeFcmData(inicial));

  // 2. App minimizada: navega cuando el usuario pulsa el aviso del sistema
  alAbrirDesdeBackground.listen((data) {
    navegar(EnrutadorNotificaciones.resolverRutaDesdeFcmData(data));
  });

  // 3. Primer plano: el SO no muestra banner automático; delegamos a notificación local
  enPrimerPlano.listen(mostrarBannerLocal);
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m22_push_deeplink_test.dart --plain-name "FCM"
```

```salida
00:00 +0: M22: Payload FCM redirige al producto promocionado o al catálogo seguro
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Verifica en `EnrutadorNotificaciones.resolverRutaDesdeFcmData` cómo `'oferta_producto'` + `'tee-003'` normaliza el SKU y apunta a `/catalogo/producto/TEE-003`.
2. **Rompe y comprueba · 2 min:** pasa `{'tipo': 'externo'}` y confirma que cae de forma segura en `/catalogo` sin lanzar excepciones de mapa nulo.

---

### Tema 2: Canales Android y notificaciones locales con `flutter_local_notifications` · Experto · 45 min

#### Explicación

Desde Android 8+, cada notificación exige un **Notification Channel** con un identificador y nivel de importancia concretos (`Importance.max` / `Importance.defaultImportance`). Usar un canal único genérico impide que el usuario silencie promociones comerciales sin apagar alertas críticas de pedidos.

Declarar explícitamente **`aurora_pedidos_alta`** y **`aurora_promos_normal`** da control real al usuario, y evita también el error silencioso en iOS si olvidas solicitar permisos con `requestPermissions`.

#### Ejemplos

```animacion
fl22-local-channels
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `aurora_pedidos_alta` (`importanciaAlta: true`) | Muestra alerta emergente (*heads-up*) cuando el repartidor llega | Alertas urgentes quedan ocultas silenciosamente en la bandeja |
| `aurora_promos_normal` | Permite al usuario silenciar ofertas sin perder avisos de compra | El usuario desactiva todas las notificaciones de la app por spam |
| Permiso explícito Android 13+ / iOS | Requerido por `POST_NOTIFICATIONS` antes de emitir avisos locales | El sistema descarta silenciosamente cualquier notificación enviada |

**Definición tipada de canales Android en `lib/features/notificaciones/notificacion_router.dart`:**

```dart
// Modela el destino seguro al abrir la app desde notificación Push o App/Universal Link
class CanalNotificacionAurora {
  final String id;
  final String nombre;
  final bool importanciaAlta;

  const CanalNotificacionAurora({
    required this.id,
    required this.nombre,
    this.importanciaAlta = false,
  });
}

// Canales declarados una sola vez en el registro inicial de AndroidNotificationChannel
const canalesAndroidAurora = [
  CanalNotificacionAurora(
    id: 'aurora_pedidos_alta',
    nombre: 'Estado de pedidos en tiempo real',
    importanciaAlta: true,
  ),
  CanalNotificacionAurora(
    id: 'aurora_promos_normal',
    nombre: 'Novedades del catálogo',
  ),
];
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter analyze lib/features/notificaciones/notificacion_router.dart
```

```salida
Analyzing notificacion_router.dart...
No issues found! (ran in 1.2s)
```

#### Comprueba que funciona

1. Confirma en `test/aurora_m22_push_deeplink_test.dart` que `EnrutadorNotificaciones.canalesAndroid.first.importanciaAlta` es `true`.
2. **Rompe y comprueba · 2 min:** cambia el `id` del canal promocional e imagina qué ocurre si un payload backend sigue referenciando el canal antiguo en Android 13+: el sistema cae al canal por defecto o descarta la prioridad esperada.

---

### Tema 3: App Links (Android `assetlinks.json`) y Universal Links (iOS `apple-app-site-association`) · Experto · 45 min

#### Explicación

Los enlaces personalizados con esquema inventado (`aurora://producto/CAF-001`) son frágiles: no funcionan en correos si el usuario no instaló la app y cualquier otra aplicación maliciosa puede registrar el mismo esquema para interceptar tokens OAuth o enlaces.

Los estándares corporativos usan URLs **HTTPS reales** verificadas criptográficamente por tu servidor mediante **`/.well-known/assetlinks.json`** (Android App Links con huella SHA-256 de firma) y **`/.well-known/apple-app-site-association`** (iOS Universal Links). Si no hay app instalada, abren limpio en navegador.

#### Ejemplos

```animacion
fl22-app-universal-links
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `/.well-known/assetlinks.json` | Demuestra a Android que el dominio `tienda-aurora.app` autoriza al certificado del APK | Muestra selector ambiguo *"Abrir con Chrome / Aurora"* o ignora el link |
| `/.well-known/apple-app-site-association` | Declara `<TEAM_ID>.<BUNDLE_ID>` sin extensión `.json` para iOS | Safari abre la página web y nunca salta a la aplicación |
| `content-type: application/json` | iOS y Android exigen MIME JSON exacto y sin redirecciones HTTP 301 | La verificación del dominio falla durante días hasta el siguiente caché CDN |

**Descriptores reales en tu servidor web `https://tienda-aurora.app`:**

```json
// Archivo público en https://tienda-aurora.app/.well-known/assetlinks.json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "co.aurora.aurora_app",
      "sha256_cert_fingerprints": [
        "AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99"
      ]
    }
  }
]
```

```json
// Archivo público sin extensión en https://tienda-aurora.app/.well-known/apple-app-site-association
{
  "applinks": {
    "details": [
      {
        "appIDs": ["TEAM123456.co.aurora.auroraApp"],
        "components": [
          { "/": "/catalogo/producto/*", "comment": "Ficha pública de producto" },
          { "/": "/carrito", "comment": "Carrito autenticado (protegido por redirect)" }
        ]
      }
    ]
  }
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m22_push_deeplink_test.dart
```

```salida
00:00 +2: All tests passed!
```

#### Comprueba que funciona

1. Revisa que `assetlinks.json` declara el mismo `package_name` (`co.aurora.aurora_app`) que tu proyecto Android.
2. **Rompe y comprueba · 2 min:** pasa la URL con esquema falso `http://tienda-aurora.app/catalogo/producto/CAF-001` (sin TLS `https`) a `resolverRutaDesdeDeepLink` y observa cómo la regla estricta la rechaza hacia `/catalogo`.

---

### Tema 4: Enrutamiento seguro de payloads y deep links hacia `go_router` · Experto · 45 min

#### Explicación

Nunca pases directamente a `router.go(...)` una cadena leída desde un QR, un parámetro URL o un campo libre dentro de una notificación. Un atacante puede enviar `../admin` o un dominio externo `https://phishing.evil/catalogo/producto/CAF-001`.

**`EnrutadorNotificaciones`** actúa como aduana de lista blanca antes de **`go_router`**: verifica esquema `https`, host exacto `tienda-aurora.app` y expresión regular estricta `^[A-Z0-9\-]{3,16}$` para el SKU; cualquier anomalía cae sin excepción en `/catalogo`.

#### Ejemplos

```animacion
fl22-deeplink-router
```

**`lib/features/notificaciones/notificacion_router.dart` y pruebas en `Red de seguridad`:**

<details>
<summary>Red de seguridad: notificacion_router.dart y test/aurora_m22_push_deeplink_test.dart completos</summary>

```dart
class EnrutadorNotificaciones {
  static const String hostOficial = 'tienda-aurora.app';

  static const canalesAndroid = [
    CanalNotificacionAurora(
      id: 'aurora_pedidos_alta',
      nombre: 'Estado de pedidos en tiempo real',
      importanciaAlta: true,
    ),
    CanalNotificacionAurora(
      id: 'aurora_promos_normal',
      nombre: 'Novedades del catálogo',
    ),
  ];

  // Valida esquema, host y patrón permitido para evitar Open Redirect desde links externos
  static String resolverRutaDesdeDeepLink(Uri uri) {
    final esquemaValido = uri.scheme == 'https' && uri.host == hostOficial;
    if (!esquemaValido) return '/catalogo';

    final segmentos = uri.pathSegments;
    if (segmentos.length == 3 &&
        segmentos[0] == 'catalogo' &&
        segmentos[1] == 'producto' &&
        RegExp(r'^[A-Z0-9\-]{3,16}$').hasMatch(segmentos[2])) {
      return '/catalogo/producto/${segmentos[2]}';
    }
    if (segmentos.length == 1 && segmentos[0] == 'carrito') {
      return '/carrito';
    }
    return '/catalogo';
  }

  // Extrae la ruta interna a partir del payload data de FCM
  static String resolverRutaDesdeFcmData(Map<String, Object?> data) {
    final tipo = data['tipo'];
    final sku = data['sku'];
    if (tipo == 'oferta_producto' && sku is String) {
      return resolverRutaDesdeDeepLink(
        Uri.https(hostOficial, '/catalogo/producto/${sku.trim().toUpperCase()}'),
      );
    }
    if (tipo == 'carrito_abandonado') {
      return '/carrito';
    }
    return '/catalogo';
  }
}
```

```dart
import 'package:aurora_app/features/notificaciones/notificacion_router.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('M22: EnrutadorNotificaciones valida App Links oficiales y bloquea hosts ajenos', () {
    // Lista blanca estricta: solo tienda-aurora.app y SKUs válidos entran directo al detalle
    final linkValido = Uri.parse('https://tienda-aurora.app/catalogo/producto/CAF-001');
    final linkMalicioso = Uri.parse('https://phishing.evil/catalogo/producto/CAF-001');
    final skuInvalido = Uri.parse('https://tienda-aurora.app/catalogo/producto/..%2Fadmin');

    expect(EnrutadorNotificaciones.resolverRutaDesdeDeepLink(linkValido), '/catalogo/producto/CAF-001');
    expect(EnrutadorNotificaciones.resolverRutaDesdeDeepLink(linkMalicioso), '/catalogo');
    expect(EnrutadorNotificaciones.resolverRutaDesdeDeepLink(skuInvalido), '/catalogo');
  });

  test('M22: Payload FCM redirige al producto promocionado o al catálogo seguro', () {
    final rutaOferta = EnrutadorNotificaciones.resolverRutaDesdeFcmData({
      'tipo': 'oferta_producto',
      'sku': 'tee-003',
    });
    final rutaDesconocida = EnrutadorNotificaciones.resolverRutaDesdeFcmData({
      'tipo': 'externo',
    });

    expect(rutaOferta, '/catalogo/producto/TEE-003');
    expect(rutaDesconocida, '/catalogo');
    expect(EnrutadorNotificaciones.canalesAndroid.first.importanciaAlta, isTrue);
  });
}
```

</details>

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m22_push_deeplink_test.dart --reporter expanded
```

```salida
00:00 +0: M22: EnrutadorNotificaciones valida App Links oficiales y bloquea hosts ajenos
00:00 +1: M22: Payload FCM redirige al producto promocionado o al catálogo seguro
00:00 +2: All tests passed!
```

#### Comprueba que funciona

1. Ejecuta `flutter test test/aurora_m22_push_deeplink_test.dart --reporter expanded` confirmando `00:00 +2: All tests passed!`.
2. **Prueba en caliente · 2 min:** arranca `flutter run -d chrome` abriendo `?modo=bootstrap&ruta=/catalogo/producto/CAF-001` para verificar cómo `GoRouter` aterriza directo en `Detalle CAF-001` manteniendo la barra inferior de `StatefulShellRoute`.
3. **Rompe y comprueba · 2 min:** cambia el límite de la expresión regular `^[A-Z0-9\-]{3,16}$` eliminando el anclaje `^...$` y explica qué caracteres ocultos podrían colarse en el segmento `:sku`.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fl21-fcm
pregunta: ¿Qué servicio envía notificaciones push a los dispositivos?
texto: FCM
texto: Firebase Cloud Messaging
pista: El servicio de mensajería de Firebase.
paso: Las push las entrega la plataforma, no tu servidor directo.
paso: FCM recibe el mensaje de tu backend y lo entrega al dispositivo.
```

```practica
id: fl21-deeplink
pregunta: Un deep link permite que...
opciones:
- La app sea más rápida
- [x] Un enlace externo abra la app directamente en una pantalla concreta
- Se cifren los datos
- Se reduzca el tamaño
pista: Un enlace que entra a una pantalla específica.
paso: Un enlace normal abriría el navegador o la home.
paso: El deep link abre la app en la pantalla concreta (p. ej. un pedido).
```
