# Módulo 6: Networking y APIs REST con `Dio`, JSON seguro y errores tipados

> **Objetivo del módulo:** Conectar `aurora_app` a `aurora-api` usando **`dio 5.11.1`** con timeouts estrictos en `BaseOptions`, interceptores de autenticación, deserialización estricta **`factory ProductoDto.fromJson`** y traducción sellada de **`DioException`** más cancelación con **`CancelToken`**.

**Vienes de:** [Módulo 5: Gestión de estado escalable con `Notifier` y Riverpod 3](/curso/flutter/5).

**Sigues con:** [Módulo 7: Persistencia local y arquitectura offline-first con SQLite](/curso/flutter/7).

---

### Tema 1: Configurar `Dio` con `BaseOptions` y timeouts reales (`connectTimeout` / `receiveTimeout`) · Aplicación · 40 min

#### Explicación

En redes móviles reales (túneles, 3G intermitente o servidores saturados), una petición sin límites de tiempo deja la pantalla congelada mostrando un spinner eterno.

Con **`BaseOptions`** en `Dio` fijamos la URL base (`http://10.0.2.2:8080` desde emulador Android hacia tu equipo local o `http://127.0.0.1:8080` en macOS/iOS) y acotamos tanto **`connectTimeout`** como **`receiveTimeout`** para fallar rápido y ofrecer reintento.

#### Ejemplos

```animacion
fl06-dio-timeouts
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  UI["Pantalla Catálogo"] -->|"CancelToken + GET"| Repo["CatalogoRepository"]
  Repo -->|"BaseOptions + Interceptor Bearer"| Dio["Dio 5.11.1"]
  Dio -->|"HTTP loopback / aurora-api"| API["GET /api/catalogo"]
  API -->|"200 / Timeout / 500"| Seal["ResultadoRed (Exito / Cancelado / Error)"]
```

**Dependencia en `pubspec.yaml` y configuración base de `Dio`:**

```yaml
dependencies:
  flutter:
    sdk: flutter
  material_ui: ^1.1.0
  # Cliente HTTP robusto con interceptores, timeouts y cancelación CancelToken
  dio: ^5.11.1
```

```dart
final dio = Dio(
  // BaseOptions fija URL raíz y timeouts estrictos evitando esperas infinitas en móvil
  BaseOptions(
    baseUrl: baseUrl,
    connectTimeout: const Duration(seconds: 3),
    receiveTimeout: const Duration(seconds: 5),
    headers: const {'Accept': 'application/json'},
  ),
);
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter pub add dio && flutter analyze
```

```salida
+ dio 5.11.1
Analyzing aurora_app...
No issues found! (ran in 4.0s)
```

#### Comprueba que funciona

1. **Rompe y comprueba · 2 min:** en `test/aurora_m6_dio_test.dart`, reduce `receiveTimeout` a `10 ms` frente a un `HttpServer` que demora `250 ms` y confirma el salto automático a `ErrorRed`.

---

### Tema 2: Interceptores de autenticación y trazabilidad sin repetir cabeceras · Aplicación · 40 min

#### Explicación

Añadir manualmente `Authorization: Bearer ...` y cabeceras de cliente en cada llamada del repositorio termina siempre en endpoints olvidados que fallan con `401 Unauthorized`.

Un **`InterceptorsWrapper`** intercepta cada petición en **`onRequest`**, consulta el token vigente e inyecta `Authorization` y `X-Client-App: aurora-flutter` en un solo lugar antes de salir por la red.

#### Ejemplos

```animacion
fl06-interceptor-auth
```

**Archivo completo `lib/data/dio_client.dart`:**

```dart
import 'package:dio/dio.dart';

Dio crearDioAurora({
  required String baseUrl,
  required String? Function() obtenerToken,
  Duration connectTimeout = const Duration(seconds: 3),
  Duration receiveTimeout = const Duration(seconds: 5),
}) {
  // BaseOptions fija URL raíz y timeouts estrictos evitando esperas infinitas en móvil
  final dio = Dio(
    BaseOptions(
      baseUrl: baseUrl,
      connectTimeout: connectTimeout,
      receiveTimeout: receiveTimeout,
      headers: const {'Accept': 'application/json'},
    ),
  );

  // Interceptor centralizado: agrega trazabilidad y JWT sin repetir lógica por endpoint
  dio.interceptors.add(
    InterceptorsWrapper(
      onRequest: (options, handler) {
        final token = obtenerToken();
        if (token != null && token.isNotEmpty) {
          options.headers['Authorization'] = 'Bearer $token';
        }
        options.headers['X-Client-App'] = 'aurora-flutter';
        handler.next(options);
      },
    ),
  );

  return dio;
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m6_dio_test.dart --plain-name "Interceptor"
```

```salida
00:00 +1: M6: Interceptor inyecta Bearer + X-Client-App y parsea DTOs reales sobre HTTP loopback
```

#### Comprueba que funciona

1. Ejecuta la prueba contra `HttpServer` loopback real y confirma que el servidor recibe `authorization: Bearer jwt-demo-aurora` y `x-client-app: aurora-flutter`.
2. **Rompe y comprueba · 2 min:** comenta la línea `handler.next(options);` dentro del interceptor y observa cómo la petición queda esperando hasta disparar timeout o colgar el test.

---

### Tema 3: Deserialización JSON segura con `factory fromJson` y validación de tipos · Aplicación · 45 min

#### Explicación

Hacer cast ciego con `json['precioCentavos'] as int` oculta errores hasta que un cambio en el backend manda `'gratis'` o `null`, rompiendo la UI con un `TypeError` difícil de rastrear.

Un **`factory ProductoDto.fromJson`** valida explícitamente cada campo en la frontera HTTP (`is! String`, `is! int`, `precio <= 0`) y lanza una **`FormatException`** clara antes de convertir el DTO a entidad de dominio `Producto`.

#### Ejemplos

```animacion
fl06-from-json-seguro
```

**Archivo real `lib/data/producto_dto.dart`:**

```dart
import '../models/producto.dart';

class ProductoDto {
  final String sku;
  final String nombre;
  final int precioCentavos;

  const ProductoDto({
    required this.sku,
    required this.nombre,
    required this.precioCentavos,
  });

  // Valida tipos y rangos explícitamente al borde de red para fallar rápido con mensaje claro
  factory ProductoDto.fromJson(Map<String, dynamic> json) {
    final sku = json['sku'];
    final nombre = json['nombre'];
    final precio = json['precioCentavos'];

    if (sku is! String || sku.trim().isEmpty) {
      throw const FormatException('Campo "sku" inválido o ausente en JSON');
    }
    if (nombre is! String || nombre.trim().isEmpty) {
      throw const FormatException('Campo "nombre" inválido o ausente en JSON');
    }
    if (precio is! int || precio <= 0) {
      throw const FormatException('Campo "precioCentavos" debe ser entero positivo');
    }

    return ProductoDto(sku: sku, nombre: nombre, precioCentavos: precio);
  }

  Producto aDominio() => Producto(sku: sku, nombre: nombre, precioCentavos: precioCentavos);
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m6_dio_test.dart --plain-name "Traduce timeout"
```

```salida
00:00 +1: M6: Traduce timeout real, HTTP 500, CancelToken y JSON corrupto sin crashear
```

#### Comprueba que funciona

1. Verifica que pasar `{'precioCentavos': 'gratis'}` a `ProductoDto.fromJson(...)` lanza exactamente `FormatException`.
2. **Rompe y comprueba · 2 min:** pasa `precioCentavos: -100` y confirma que la guardia `precio <= 0` rechaza valores negativos inválidos desde el parseo.

---

### Tema 4: `CancelToken` y traducción de `DioException` a errores de dominio · Aplicación · 45 min

#### Explicación

Si el usuario escribe en un buscador o navega atrás antes de que termine una petición, `Dio` aborta la solicitud usando un **`CancelToken`** y lanza `DioException` con tipo `DioExceptionType.cancel`. Mostrar eso como un banner rojo asusta sin razón.

El repositorio debe capturar **`DioException`** y devolver un tipo sellado **`ResultadoRed<T>`** (`ExitoRed`, `CanceladoRed`, `ErrorRed`) traduciendo códigos HTTP 5xx y timeouts a mensajes humanos claros.

#### Ejemplos

```animacion
fl06-dio-exception-cancel
```


<details>
<summary>Red de seguridad: lib/data/catalogo_repository.dart y test/aurora_m6_dio_test.dart completos</summary>

```dart
import 'package:dio/dio.dart';
import '../models/producto.dart';
import 'producto_dto.dart';

// Resultado sellado para manejar red, cancelaciones y fallos sin excepciones crudas en UI
sealed class ResultadoRed<T> {
  const ResultadoRed();
}

final class ExitoRed<T> extends ResultadoRed<T> {
  final T datos;
  const ExitoRed(this.datos);
}

final class CanceladoRed<T> extends ResultadoRed<T> {
  const CanceladoRed();
}

final class ErrorRed<T> extends ResultadoRed<T> {
  final String mensajeAmigable;
  final int? codigoHttp;
  const ErrorRed(this.mensajeAmigable, {this.codigoHttp});
}

class CatalogoRepository {
  final Dio dio;
  const CatalogoRepository(this.dio);

  Future<ResultadoRed<List<Producto>>> listarCatalogo({CancelToken? cancelToken}) async {
    try {
      final resp = await dio.get<List<dynamic>>(
        '/api/catalogo',
        cancelToken: cancelToken,
      );
      final listaCruda = resp.data ?? const [];
      final productos = listaCruda
          .map((e) => ProductoDto.fromJson(Map<String, dynamic>.from(e as Map)).aDominio())
          .toList();
      return ExitoRed(productos);
    } on DioException catch (e) {
      // Cancelación voluntaria (ej. el usuario salió de la pantalla): nunca mostrar error visual
      if (e.type == DioExceptionType.cancel) {
        return const CanceladoRed();
      }
      if (e.type == DioExceptionType.connectionTimeout || e.type == DioExceptionType.receiveTimeout) {
        return const ErrorRed('El servidor tardó demasiado en responder');
      }
      final status = e.response?.statusCode;
      if (status != null && status >= 500) {
        return ErrorRed('Servicio temporalmente no disponible', codigoHttp: status);
      }
      return ErrorRed('No se pudo consultar el catálogo', codigoHttp: status);
    } on FormatException catch (e) {
      return ErrorRed('Respuesta inesperada del servidor: ${e.message}');
    }
  }
}
```

```dart
import 'dart:convert';
import 'dart:io';
import 'package:aurora_app/data/catalogo_repository.dart';
import 'package:aurora_app/data/dio_client.dart';
import 'package:aurora_app/data/producto_dto.dart';
import 'package:aurora_app/models/producto.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('M6: Interceptor inyecta Bearer + X-Client-App y parsea DTOs reales sobre HTTP loopback', () async {
    String? authRecibido;
    String? clienteRecibido;

    // Servidor HTTP efímero real para verificar cabeceras e interceptores sin dependencias externas
    final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
    addTearDown(() => server.close(force: true));

    server.listen((req) async {
      authRecibido = req.headers.value('authorization');
      clienteRecibido = req.headers.value('x-client-app');
      req.response.headers.contentType = ContentType.json;
      req.response.write(jsonEncode([
        {'sku': 'CAF-001', 'nombre': 'Café Aurora', 'precioCentavos': 1490},
      ]));
      await req.response.close();
    });

    final dio = crearDioAurora(
      baseUrl: 'http://127.0.0.1:${server.port}',
      obtenerToken: () => 'jwt-demo-aurora',
    );
    final repo = CatalogoRepository(dio);
    final res = await repo.listarCatalogo();

    expect(res, isA<ExitoRed<List<Producto>>>());
    expect((res as ExitoRed<List<Producto>>).datos.single.sku, 'CAF-001');
    expect(authRecibido, 'Bearer jwt-demo-aurora');
    expect(clienteRecibido, 'aurora-flutter');
  });

  test('M6: Traduce timeout real, HTTP 500, CancelToken y JSON corrupto sin crashear', () async {
    final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
    addTearDown(() => server.close(force: true));

    var modo = 'lento';
    server.listen((req) async {
      if (modo == 'lento') {
        await Future<void>.delayed(const Duration(milliseconds: 250));
      }
      req.response.statusCode = modo == '500' ? 500 : 200;
      req.response.write('[]');
      await req.response.close();
    });

    final dio = crearDioAurora(
      baseUrl: 'http://127.0.0.1:${server.port}',
      obtenerToken: () => null,
      receiveTimeout: const Duration(milliseconds: 80),
    );
    final repo = CatalogoRepository(dio);

    final timeoutRes = await repo.listarCatalogo();
    expect(timeoutRes, isA<ErrorRed<List<Producto>>>());
    expect((timeoutRes as ErrorRed).mensajeAmigable, contains('tardó demasiado'));

    modo = '500';
    final error500 = await repo.listarCatalogo();
    expect(error500, isA<ErrorRed<List<Producto>>>());
    expect((error500 as ErrorRed).codigoHttp, 500);

    final token = CancelToken()..cancel('usuario cambió de pantalla');
    final cancelado = await repo.listarCatalogo(cancelToken: token);
    expect(cancelado, isA<CanceladoRed<List<Producto>>>());

    expect(
      () => ProductoDto.fromJson({'sku': 'CAF-001', 'nombre': 'Café', 'precioCentavos': 'gratis'}),
      throwsFormatException,
    );
  });
}
```

</details>

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m6_dio_test.dart --reporter expanded
```

```salida
00:00 +0: M6: Interceptor inyecta Bearer + X-Client-App y parsea DTOs reales sobre HTTP loopback
00:00 +1: M6: Traduce timeout real, HTTP 500, CancelToken y JSON corrupto sin crashear
00:00 +2: All tests passed!
```

#### Comprueba que funciona

1. **Prueba en caliente · 2 min:** ejecuta `flutter run -d chrome` y abre **Flutter DevTools → Network** para inspeccionar cabeceras `Authorization` / `X-Client-App`, tiempos de respuesta y cancelaciones en vivo.
2. **Rompe y comprueba · 2 min:** quita la rama `if (e.type == DioExceptionType.cancel)` en `CatalogoRepository` y verifica que `CancelToken.cancel()` devuelve un `ErrorRed` indeseado en lugar de `CanceladoRed`.

### Tema 5: Consultas y mutaciones GraphQL desde Flutter · Aplicación · 45 min

#### Explicación

En una API REST cada pantalla suele necesitar varias rutas o recibir campos que no dibuja. **GraphQL** expone un único endpoint (`POST /graphql`) donde el cliente declara exactamente qué campos pide en una consulta (`query`) o qué dato modifica en una mutación (`mutation`), siempre pasando entradas como `variables` separadas para no interpolar cadenas.

Una trampa clásica en Flutter: GraphQL devuelve **HTTP 200** incluso cuando falla un campo, colocando el detalle en la lista JSON `errors`. Tu cliente debe comprobar `errors` antes de leer `data`.

#### Ejemplos

```animacion
flt6-graphql
```

**Antes de empezar (una sola vez).** Este tema usa un paquete de práctica llamado `aurora_extra`. Créalo así y guarda dentro los archivos de abajo:

```bash
flutter create --template=package aurora_extra
cd aurora_extra
```

`lib/graphql_client.dart`

```dart
import 'dart:convert';
import 'dart:io';

class GraphQLException implements Exception {
  final String mensaje;
  const GraphQLException(this.mensaje);
  @override
  String toString() => 'GraphQLException: $mensaje';
}

class ClienteGraphQL {
  final Uri endpoint;
  const ClienteGraphQL(this.endpoint);

  Future<Map<String, dynamic>> ejecutar(
    String query, {
    Map<String, dynamic> variables = const {},
  }) async {
    final http = HttpClient();
    try {
      final req = await http.postUrl(endpoint);
      req.headers.contentType = ContentType.json;
      req.write(jsonEncode({'query': query, 'variables': variables}));
      final resp = await req.close();
      final cuerpo = jsonDecode(await utf8.decodeStream(resp)) as Map<String, dynamic>;
      final errores = cuerpo['errors'] as List<dynamic>?;
      if (errores != null && errores.isNotEmpty) {
        throw GraphQLException((errores.first as Map<String, dynamic>)['message'] as String);
      }
      return cuerpo['data'] as Map<String, dynamic>;
    } finally {
      http.close();
    }
  }
}
```

`test/aurora_m6_graphql_test.dart`

```dart
import 'dart:convert';
import 'dart:io';
import 'package:flutter_test/flutter_test.dart';
import 'package:aurora_extra/graphql_client.dart';

void main() {
  test('M6 GraphQL: consulta tipada y captura de errors con HTTP 200', () async {
    final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
    server.listen((req) async {
      final body = jsonDecode(await utf8.decodeStream(req)) as Map<String, dynamic>;
      final query = body['query'] as String;
      req.response.headers.contentType = ContentType.json;
      if (query.contains('campoInvalido')) {
        req.response.write(jsonEncode({
          'data': null,
          'errors': [{'message': 'Campo desconocido: campoInvalido'}],
        }));
      } else {
        req.response.write(jsonEncode({
          'data': {'producto': {'sku': body['variables']['sku'], 'nombre': 'Cafetera', 'precio': 60}},
        }));
      }
      await req.response.close();
    });
    addTearDown(server.close);

    final cliente = ClienteGraphQL(Uri.parse('http://127.0.0.1:${server.port}/graphql'));
    final data = await cliente.ejecutar(
      'query(\$sku: ID!) { producto(sku: \$sku) { sku nombre precio } }',
      variables: {'sku': 'CAF-01'},
    );
    expect(data['producto']['nombre'], 'Cafetera');

    await expectLater(
      cliente.ejecutar('query { campoInvalido }'),
      throwsA(isA<GraphQLException>().having((e) => e.mensaje, 'mensaje', contains('campoInvalido'))),
    );
  });
}
```

```bash
flutter test test/aurora_m6_graphql_test.dart --reporter expanded
```

```salida
00:00 +0: /private/tmp/flutter-labs/aurora_extra/test/aurora_m6_graphql_test.dart: M6 GraphQL: consulta tipada y captura de errors con HTTP 200
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Ejecuta `flutter test test/aurora_m6_graphql_test.dart --reporter expanded` y verifica que pasa en verde.
2. **Rompe y comprueba · 2 min:** comenta el `if (errores != null && errores.isNotEmpty)` en `ClienteGraphQL` y repite la prueba. Fallará con un `TypeError` al castear `data: null` en lugar de lanzar `GraphQLException`.

**Si no ves eso:** no mezcles este test de red con `testWidgets` en el mismo archivo sin liberar `HttpOverrides`, porque `TestWidgetsFlutterBinding` bloquea `HttpClient` por defecto.

## Autoevaluación del capítulo

```practica
id: fl6-dio
pregunta: ¿Qué paquete popular hace peticiones HTTP con interceptores y manejo de errores en Flutter?
texto: Dio
texto: package:dio
pista: Cliente HTTP muy usado.
paso: El cliente básico es limitado para interceptores y timeouts.
paso: Dio añade interceptores, timeouts y manejo de errores cómodo.
```

```practica
id: fl6-json
pregunta: Al recibir JSON de una API, ¿qué conviene para no trabajar con mapas sueltos propensos a errores?
opciones:
- Usar el Map<String,dynamic> directo en toda la app
- [x] Deserializarlo a modelos tipados (clases) con fromJson
- Guardarlo como texto
- Ignorar los tipos
pista: Tipos > mapas dinámicos.
paso: Acceder a json['campo'] por todos lados es frágil y sin tipos.
paso: Un modelo con fromJson da seguridad de tipos y errores tempranos.
```
