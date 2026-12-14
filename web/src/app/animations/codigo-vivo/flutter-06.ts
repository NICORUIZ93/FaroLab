import { LiveCodeConfig } from './codigo-vivo-model';

export const FL06_DIO_TIMEOUTS: LiveCodeConfig = {
  title: 'Flutter M6: BaseOptions con connectTimeout y receiveTimeout en Dio 5',
  steps: [
    {
      caption: 'Error típico: instanciar Dio() sin timeouts deja peticiones colgadas indefinidamente en redes móviles inestables.',
      files: [{
        name: 'dio_sin_timeouts.dart',
        code: "// ✘ Timeout por defecto abierto/largo congela la espera si el backend no responde\nfinal dio = Dio(BaseOptions(baseUrl: 'http://10.0.2.2:8080'));",
      }],
      active: 'dio_sin_timeouts.dart',
      output: {
        cmd: 'Backend lento sin límite de espera',
        lines: ['✘ El usuario espera decenas de segundos viendo spinner infinito'],
      },
    },
    {
      caption: 'Solución: configurar connectTimeout y receiveTimeout explícitos en BaseOptions antes de registrar interceptores.',
      files: [{
        name: 'dio_client.dart',
        code: "final dio = Dio(\n  BaseOptions(\n    baseUrl: baseUrl,\n    connectTimeout: const Duration(seconds: 3),\n    receiveTimeout: const Duration(seconds: 5),\n    headers: const {'Accept': 'application/json'},\n  ),\n);",
      }],
      active: 'dio_client.dart',
      output: {
        cmd: 'flutter test test/aurora_m6_dio_test.dart',
        lines: ['✔ Timeout controlado -> ErrorRed("El servidor tardó demasiado en responder")'],
      },
    },
  ],
};

export const FL06_INTERCEPTOR_AUTH: LiveCodeConfig = {
  title: 'Flutter M6: interceptor centralizado para Authorization y trazabilidad',
  steps: [
    {
      caption: 'Error típico: copiar manualmente el header Authorization: Bearer en cada dio.get(...) provoca olvidos y código duplicado.',
      files: [{
        name: 'headers_repetidos.dart',
        code: "// ✘ Duplicado en cada método del repositorio\ndio.get('/api/catalogo', options: Options(headers: {'Authorization': 'Bearer $token'}));",
      }],
      active: 'headers_repetidos.dart',
      output: {
        cmd: 'Nueva ruta sin copiar Options',
        lines: ['HTTP 401 Unauthorized por olvidar cabecera en un endpoint'],
      },
    },
    {
      caption: 'Solución: añadir InterceptorsWrapper que inyecta Bearer y X-Client-App automáticamente en onRequest.',
      files: [{
        name: 'dio_client.dart',
        code: "dio.interceptors.add(\n  InterceptorsWrapper(\n    onRequest: (options, handler) {\n      final token = obtenerToken();\n      if (token != null && token.isNotEmpty) {\n        options.headers['Authorization'] = 'Bearer $token';\n      }\n      options.headers['X-Client-App'] = 'aurora-flutter';\n      handler.next(options);\n    },\n  ),\n);",
      }],
      active: 'dio_client.dart',
      output: {
        cmd: 'flutter test test/aurora_m6_dio_test.dart',
        lines: ['✔ Authorization: Bearer jwt-demo-aurora y X-Client-App: aurora-flutter recibidos'],
      },
    },
  ],
};

export const FL06_FROM_JSON_SEGURO: LiveCodeConfig = {
  title: 'Flutter M6: deserialización segura con factory ProductoDto.fromJson',
  steps: [
    {
      caption: 'Error típico: hacer cast ciego json["precioCentavos"] as int produce TypeError opaco cuando la API devuelve un String.',
      files: [{
        name: 'cast_ciego.dart',
        code: "// ✘ Si llega 'gratis' en lugar de entero, revienta con cast críptico en UI\nprecioCentavos: json['precioCentavos'] as int,",
      }],
      active: 'cast_ciego.dart',
      output: {
        cmd: "fromJson({'precioCentavos': 'gratis'})",
        lines: ["TypeError: type 'String' is not a subtype of type 'int' in type cast"],
      },
    },
    {
      caption: 'Solución: validar tipos con "is!" dentro de ProductoDto.fromJson y lanzar FormatException descriptiva al borde de red.',
      files: [{
        name: 'producto_dto.dart',
        code: "factory ProductoDto.fromJson(Map<String, dynamic> json) {\n  final precio = json['precioCentavos'];\n  if (precio is! int || precio <= 0) {\n    throw const FormatException('Campo \"precioCentavos\" debe ser entero positivo');\n  }\n  return ProductoDto(sku: json['sku'] as String, nombre: json['nombre'] as String, precioCentavos: precio);\n}",
      }],
      active: 'producto_dto.dart',
      output: {
        cmd: 'flutter test test/aurora_m6_dio_test.dart',
        lines: ['✔ FormatException capturada y traducida a ErrorRed controlada'],
      },
    },
  ],
};

export const FL06_DIO_EXCEPTION_CANCEL: LiveCodeConfig = {
  title: 'Flutter M6: CancelToken y traducción sellada de DioException',
  steps: [
    {
      caption: 'Error típico: mostrar un banner rojo de error cuando una petición se canceló porque el usuario cerró la pantalla.',
      files: [{
        name: 'cancel_como_error.dart',
        code: "// ✘ Trata cancelación voluntaria igual que una caída del servidor\ncatch (e) { mostrarBannerError('Fallo grave: $e'); }",
      }],
      active: 'cancel_como_error.dart',
      output: {
        cmd: 'Cerrar pantalla durante petición lenta',
        lines: ['✘ Parpadea mensaje de error rojo innecesario al navegar atrás'],
      },
    },
    {
      caption: 'Solución: distinguir DioExceptionType.cancel -> CanceladoRed() separado de timeout o HTTP 500 -> ErrorRed.',
      files: [{
        name: 'catalogo_repository.dart',
        code: "} on DioException catch (e) {\n  if (e.type == DioExceptionType.cancel) return const CanceladoRed();\n  if (e.type == DioExceptionType.receiveTimeout) {\n    return const ErrorRed('El servidor tardó demasiado en responder');\n  }\n  return ErrorRed('Servicio temporalmente no disponible', codigoHttp: e.response?.statusCode);\n}",
      }],
      active: 'catalogo_repository.dart',
      output: {
        cmd: 'flutter test test/aurora_m6_dio_test.dart',
        lines: ['✔ M6: Traduce timeout real, HTTP 500, CancelToken y JSON corrupto sin crashear'],
      },
    },
  ],
};
