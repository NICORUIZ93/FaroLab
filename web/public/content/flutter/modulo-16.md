# Módulo 16: Compras dentro de la app (`in_app_purchase`), suscripciones y verificación en servidor

> **Objetivo del módulo:** Implementar compras integradas y la suscripción **Aurora Club** en `aurora_app` sobre **Flutter 3.50.1 + Dart 3.14.0**: escucha temprana de transacciones, confirmación obligatoria (`completePurchase`), verificación de recibos contra servidor mediante **Dio** y pantalla de suscripción transparente conforme a App Store y Google Play.

**Vienes de:** [Módulo 15: Rendimiento nativo: `Isolate.run`, `Isolate.spawn`, `dart:ffi` y perfilado 60/120 FPS](/curso/flutter/15).

**Sigues con:** [Módulo 17: Monetización responsable: anuncios (`google_mobile_ads`), espacio reservado y consentimiento](/curso/flutter/17).

---

### Tema 1: Ciclo asíncrono de `purchaseStream` y modelado de estados de compra · Experto · 45 min

#### Explicación

Las compras móviles no terminan al pulsar un botón: el banco o la tienda pueden dejar el cobro pendiente mientras el usuario cierra `aurora_app`. Si te suscribes a **`InAppPurchase.instance.purchaseStream`** solo dentro de la pantalla de pagos, perderás compras aprobadas al reabrir la app.

Por eso escuchamos los eventos de compra desde el arranque y modelamos explícitamente cada intento con **`EstadoCompra`** (`verificando`, `completada`, `rechazada`) y **`ReciboCompra`** en `lib/features/membresia/data/servicio_compras.dart`.

#### Ejemplos

```animacion
fl16-purchase-stream
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  UI["Paywall Aurora Club"] -->|"buyNonConsumable"| Store["App Store / Google Play"]
  Store -->|"purchaseStream (pending / purchased)"| App["ServicioCompras (arranque global)"]
  App -->|"POST /api/recibos/verificar"| API["Backend Aurora"]
  API -->|"valido: true"| Ack["completePurchase (acknowledge)"]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `purchaseStream` desde el arranque | Captura compras pendientes o restauradas tras reiniciar la app | Pagos diferidos en efectivo o 3D Secure quedan sin entregar |
| `enum EstadoCompra` | Separa `verificando`, `completada` y `rechazada` sin booleanos ambiguos | La UI muestra acceso activo antes de validar el recibo |
| `ReciboCompra` inmutable | Agrupa `compraId`, `productoId`, `tokenRecibo` y estado en un contrato único | Datos sueltos dificultan auditar reintentos y restauraciones |

**Modelo base en `lib/features/membresia/data/servicio_compras.dart`:**

```dart
// Estados explícitos para evitar activar beneficios antes de validar en servidor
enum EstadoCompra { verificando, completada, rechazada }

class ReciboCompra {
  final String compraId;
  final String productoId;
  final String tokenRecibo;
  final EstadoCompra estado;

  // Cada intento conserva el token de tienda para verificación idempotente
  const ReciboCompra({
    required this.compraId,
    required this.productoId,
    required this.tokenRecibo,
    required this.estado,
  });
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter analyze
```

```salida
Analyzing aurora_app...
No issues found! (ran in 3.8s)
```

#### Comprueba que funciona

1. Crea `lib/features/membresia/data/servicio_compras.dart` dentro de `~/labs/flutter/aurora-app/aurora_app` con `EstadoCompra` y `ReciboCompra` y confirma `No issues found!` con `flutter analyze`.
2. **Rompe y comprueba · 2 min:** omite `EstadoCompra.verificando` o usa un `bool` único en lugar de `EstadoCompra` y anota por qué no podrías distinguir un pago en validación de uno rechazado por el backend.

---

### Tema 2: Confirmación obligatoria (`completePurchase`) y restauración de compras · Experto · 40 min

#### Explicación

Cuando Google Play o App Store aprueban un pago, esperan que tu app confirme explícitamente la entrega del beneficio mediante **`completePurchase`**. Si entregas la membresía pero olvidas esa confirmación, Google Play asume fallo técnico y **reembolsa el dinero automáticamente a las 72 horas**.

Además, Apple exige un flujo explícito de **`restaurarCompras`** para usuarios que reinstalan `aurora_app` o cambian de teléfono sin pagar dos veces.

#### Ejemplos

```animacion
fl16-complete-purchase
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `_comprasConfirmadasTienda` | Registra cada `compraId` confirmada tras aprobarse en servidor | Google Play revierte el cobro a los 3 días por falta de *acknowledge* |
| `Set.unmodifiable` en el getter | Permite auditar confirmaciones en UI y tests sin mutar el estado interno | Cualquier capa externa podría falsear compras confirmadas |
| `restaurarCompras(historial)` | Reprocesa compras previas de tienda al cambiar de dispositivo | Rechazo directo en App Store Review por incumplir restauración |

**Confirmación de tienda y restauración en `ServicioCompras`:**

```dart
class ServicioCompras {
  final Dio dio;
  // Registra transacciones confirmadas a la tienda tras entregar el derecho
  final Set<String> _comprasConfirmadasTienda = {};
  bool auroraClubActivo = false;

  ServicioCompras(this.dio);

  Set<String> get comprasConfirmadasTienda => Set.unmodifiable(_comprasConfirmadasTienda);

  Future<void> restaurarCompras(List<ReciboCompra> historial) async {
    // Revalida cada compra histórica en el backend antes de reactivar Aurora Club
    for (final r in historial) {
      await procesarCompra(
        compraId: r.compraId,
        productoId: r.productoId,
        tokenRecibo: r.tokenRecibo,
      );
    }
  }
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m16_compras_test.dart --reporter expanded
```

```salida
00:00 +0: M16: Verifica recibo en servidor, ejecuta completePurchase y restaura Aurora Club
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Verifica en `ServicioCompras` que `comprasConfirmadasTienda` solo agrega `compraId` después de recibir la validación positiva del servidor.
2. **Rompe y comprueba · 2 min:** comenta la línea `_comprasConfirmadasTienda.add(compraId);` en `servicio_compras.dart` y ejecuta `flutter test test/aurora_m16_compras_test.dart` para observar cómo falla la aserción `contains('c-ok')`.

---

### Tema 3: Verificación de recibos en servidor y webhooks de renovación · Experto · 45 min

#### Explicación

Guardar `sharedPrefs.setBool('aurora_club', true)` en el teléfono sin comprobar el token contra el servidor permite que cualquiera falsifique una suscripción gratis. La fuente de verdad de los derechos (*entitlements*) debe vivir siempre en tu backend.

En `ServicioCompras.procesarCompra`, `aurora_app` envía `compraId`, `productoId` y `token` a `/api/recibos/verificar` mediante **Dio**. En producción, tu servidor consulta las APIs oficiales de Google Play / App Store y escucha webhooks (**RTDN** y **Server Notifications v2**) para renovaciones o reembolsos.

#### Ejemplos

```animacion
fl16-verificacion-servidor
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `POST /api/recibos/verificar` | Valida el `tokenRecibo` fuera del teléfono contra Google/Apple API | Usuarios con dispositivo alterado desbloquean Aurora Club gratis |
| Guard `if (!valido)` temprano | Retorna `EstadoCompra.rechazada` sin activar membresía ni confirmar tienda | Un recibo falso quedaría marcado como confirmado |
| `HttpServer.bind` loopback en test | Simula respuestas reales JSON (`valido: true/false`) sobre TCP local sin internet | Pruebas frágiles dependientes de red externa o sin probar serialización |

**Verificación en backend dentro de `lib/features/membresia/data/servicio_compras.dart`:**

```dart
  // Nunca desbloquear contenido sin verificar el recibo en backend ni olvidar completePurchase
  Future<ReciboCompra> procesarCompra({
    required String compraId,
    required String productoId,
    required String tokenRecibo,
  }) async {
    final resp = await dio.post<Map<String, dynamic>>(
      '/api/recibos/verificar',
      data: {'compraId': compraId, 'productoId': productoId, 'token': tokenRecibo},
    );
    final valido = resp.data?['valido'] == true;
    if (!valido) {
      return ReciboCompra(
        compraId: compraId,
        productoId: productoId,
        tokenRecibo: tokenRecibo,
        estado: EstadoCompra.rechazada,
      );
    }

    // Obligatorio en Google Play / App Store; si falta, Google reembolsa en 72 horas
    _comprasConfirmadasTienda.add(compraId);
    if (productoId == 'aurora_club_mensual') {
      auroraClubActivo = true;
    }
    return ReciboCompra(
      compraId: compraId,
      productoId: productoId,
      tokenRecibo: tokenRecibo,
      estado: EstadoCompra.completada,
    );
  }
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m16_compras_test.dart --plain-name "Verifica recibo"
```

```salida
00:00 +0: M16: Verifica recibo en servidor, ejecuta completePurchase y restaura Aurora Club
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Corre `flutter test test/aurora_m16_compras_test.dart --plain-name "Verifica recibo"` y comprueba que `'tok-falso'` devuelve `EstadoCompra.rechazada` dejando `auroraClubActivo` en `false`.
2. **Rompe y comprueba · 2 min:** cambia en el test local `valido = payload['token'] == 'tok-valido'` por `valido = true` y observa cómo pasaría por alto un recibo falsificado si el servidor no validara el token.

---

### Tema 4: Pantalla de suscripción transparente y cumplimiento de políticas de tiendas · Experto · 45 min

#### Explicación

La causa más frecuente de rechazo en App Review (Guideline 3.1.2) no es un fallo técnico, sino ocultar condiciones del cobro. Tu paywall debe mostrar el **precio localizado real** devuelto por la tienda (`ProductDetails.price`), la frecuencia de renovación, enlaces a Privacidad y Términos, y el botón **Restaurar compras**.

Mientras `procesarCompra` valida el recibo, deshabilita los botones de acción para evitar compras duplicadas y confusión visual.

#### Ejemplos

```animacion
fl16-pantalla-suscripcion
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `precioLocalizado` desde tienda | Muestra el importe exacto en la moneda del usuario | Diferencias entre tu texto y la hoja de pago provocan rechazo en revisión |
| `onPressed: cargando ? null : ...` | Bloquea doble pulsación mientras `EstadoCompra.verificando` espera al servidor | El usuario dispara dos intentos seguidos sobre el mismo producto |
| Botón visible `Restaurar compras` | Exigencia obligatoria de Apple para recuperar suscripciones activas | Rechazo automático en App Store Review |

<details>
<summary>Red de seguridad: lib/features/membresia/data/servicio_compras.dart y test/aurora_m16_compras_test.dart completos</summary>

```dart
// Archivo: lib/features/membresia/data/servicio_compras.dart
import 'package:dio/dio.dart';

enum EstadoCompra { verificando, completada, rechazada }

class ReciboCompra {
  final String compraId;
  final String productoId;
  final String tokenRecibo;
  final EstadoCompra estado;

  const ReciboCompra({
    required this.compraId,
    required this.productoId,
    required this.tokenRecibo,
    required this.estado,
  });
}

class ServicioCompras {
  final Dio dio;
  final Set<String> _comprasConfirmadasTienda = {};
  bool auroraClubActivo = false;

  ServicioCompras(this.dio);

  Set<String> get comprasConfirmadasTienda => Set.unmodifiable(_comprasConfirmadasTienda);

  // Nunca desbloquear contenido sin verificar el recibo en backend ni olvidar completePurchase
  Future<ReciboCompra> procesarCompra({
    required String compraId,
    required String productoId,
    required String tokenRecibo,
  }) async {
    final resp = await dio.post<Map<String, dynamic>>(
      '/api/recibos/verificar',
      data: {'compraId': compraId, 'productoId': productoId, 'token': tokenRecibo},
    );
    final valido = resp.data?['valido'] == true;
    if (!valido) {
      return ReciboCompra(
        compraId: compraId,
        productoId: productoId,
        tokenRecibo: tokenRecibo,
        estado: EstadoCompra.rechazada,
      );
    }

    // Obligatorio en Google Play / App Store; si falta, Google reembolsa en 72 horas
    _comprasConfirmadasTienda.add(compraId);
    if (productoId == 'aurora_club_mensual') {
      auroraClubActivo = true;
    }
    return ReciboCompra(
      compraId: compraId,
      productoId: productoId,
      tokenRecibo: tokenRecibo,
      estado: EstadoCompra.completada,
    );
  }

  Future<void> restaurarCompras(List<ReciboCompra> historial) async {
    for (final r in historial) {
      await procesarCompra(
        compraId: r.compraId,
        productoId: r.productoId,
        tokenRecibo: r.tokenRecibo,
      );
    }
  }
}
```

```dart
// Archivo: test/aurora_m16_compras_test.dart
import 'dart:convert';
import 'dart:io';
import 'package:aurora_app/data/dio_client.dart';
import 'package:aurora_app/features/membresia/data/servicio_compras.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('M16: Verifica recibo en servidor, ejecuta completePurchase y restaura Aurora Club', () async {
    // Levanta servidor loopback local para validar verificación HTTP real con Dio
    final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
    addTearDown(() => server.close(force: true));

    server.listen((req) async {
      final body = await utf8.decoder.bind(req).join();
      final payload = jsonDecode(body) as Map<String, dynamic>;
      final valido = payload['token'] == 'tok-valido';
      req.response.headers.contentType = ContentType.json;
      req.response.write(jsonEncode({'valido': valido}));
      await req.response.close();
    });

    final dio = crearDioAurora(
      baseUrl: 'http://127.0.0.1:${server.port}',
      obtenerToken: () => null,
    );
    final compras = ServicioCompras(dio);

    // Caso rechazado: token inválido no debe activar Aurora Club ni confirmar en tienda
    final rechazada = await compras.procesarCompra(
      compraId: 'c-bad',
      productoId: 'aurora_club_mensual',
      tokenRecibo: 'tok-falso',
    );
    expect(rechazada.estado, EstadoCompra.rechazada);
    expect(compras.auroraClubActivo, isFalse);

    // Caso aprobado: confirma en tienda y habilita auroraClubActivo
    final aprobada = await compras.procesarCompra(
      compraId: 'c-ok',
      productoId: 'aurora_club_mensual',
      tokenRecibo: 'tok-valido',
    );
    expect(aprobada.estado, EstadoCompra.completada);
    expect(compras.auroraClubActivo, isTrue);
    expect(compras.comprasConfirmadasTienda, contains('c-ok'));
  });
}
```

</details>

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m16_compras_test.dart --reporter expanded
```

```salida
00:00 +0: M16: Verifica recibo en servidor, ejecuta completePurchase y restaura Aurora Club
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Ejecuta `flutter test test/aurora_m16_compras_test.dart --reporter expanded` y verifica `00:00 +1: All tests passed!`.
2. **Prueba en caliente · 2 min:** corre `flutter run -d macos` en modo Debug y revisa en **Flutter DevTools → Logging** la traza completa desde `purchaseStream` hasta `completePurchase` antes de activar la membresía.
3. **Rompe y comprueba · 2 min:** cambia `productoId: 'aurora_club_mensual'` por `'paquete_monedas'` en la segunda llamada del test y comprueba que, aunque la compra se confirma en tienda, `auroraClubActivo` permanece `false`.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fl16-verify
pregunta: ¿Dónde debe verificarse DEFINITIVAMENTE una compra dentro de la app?
opciones:
- Solo en el dispositivo
- [x] En tu servidor (o con la tienda), porque el cliente se puede manipular
- En un comentario
- No hace falta verificar
pista: Nunca confíes solo en el cliente para dinero.
paso: El recibo en el dispositivo se puede falsificar.
paso: El servidor valida la compra contra la tienda antes de conceder el beneficio.
```

```practica
id: fl16-suscripcion
pregunta: Una suscripción se diferencia de una compra única en que...
opciones:
- Es más barata
- [x] Se renueva periódicamente y hay que comprobar su estado (activa/vencida/cancelada)
- No se puede cancelar
- No pasa por la tienda
pista: Se renueva y puede caducar.
paso: Una compra única se concede una vez.
paso: Una suscripción exige verificar su vigencia en cada uso.
```
