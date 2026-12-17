import { LiveCodeConfig } from './codigo-vivo-model';

export const FL12_PERMISOS_GPS: LiveCodeConfig = {
  title: 'Flutter M12: modelo exhaustivo de permisos GPS con sealed class',
  steps: [
    {
      caption: 'Error típico: reducir el permiso GPS a un bool deja la UI atascada en un spinner cuando el usuario deniega permanentemente.',
      files: [{
        name: 'permiso_booleano.dart',
        code: '// ✘ No distingue denegación temporal, permanente ni servicio apagado\nfinal bool tieneGps = await pedirPermisoSimple();\nif (!tieneGps) {\n  return const Center(child: CircularProgressIndicator());\n}',
      }],
      active: 'permiso_booleano.dart',
      output: {
        cmd: 'Usuario pulsa "No volver a preguntar"',
        lines: ['✘ UI congelada en spinner infinito sin acceso a Ajustes'],
      },
    },
    {
      caption: 'Solución: modelar sealed class EstadoPermisoGps para obligar en compilación a cubrir cada estado con switch exhaustivo.',
      files: [{
        name: 'estado_ubicacion.dart',
        code: 'sealed class EstadoPermisoGps {\n  const EstadoPermisoGps();\n}\nfinal class PermisoConcedido extends EstadoPermisoGps { const PermisoConcedido(); }\nfinal class PermisoDenegadoTemporal extends EstadoPermisoGps { const PermisoDenegadoTemporal(); }\nfinal class PermisoDenegadoPermanente extends EstadoPermisoGps { const PermisoDenegadoPermanente(); }',
      }],
      active: 'estado_ubicacion.dart',
      output: {
        cmd: 'flutter analyze',
        lines: ['✔ Switch exhaustivo garantizado: Ajustes o entrada manual disponibles'],
      },
    },
  ],
};

export const FL12_FLUTTER_MAP: LiveCodeConfig = {
  title: 'Flutter M12: capas en flutter_map y userAgentPackageName obligatorio',
  steps: [
    {
      caption: 'Error típico: omitir userAgentPackageName en TileLayer provoca que OpenStreetMap rechace las teselas con HTTP 403.',
      files: [{
        name: 'mapa_sin_agente.dart',
        code: "// ✘ Falta userAgentPackageName: el servidor OSM bloquea peticiones anónimas\nTileLayer(\n  urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',\n)",
      }],
      active: 'mapa_sin_agente.dart',
      output: {
        cmd: 'Carga de teselas OpenStreetMap',
        lines: ['HttpException: 403 Forbidden (Blocked missing User-Agent)'],
      },
    },
    {
      caption: 'Solución: declarar userAgentPackageName en TileLayer y apilar MarkerLayer usando Coordenada del dominio.',
      files: [{
        name: 'mapa_entrega_page.dart',
        code: "FlutterMap(\n  options: MapOptions(initialCenter: LatLng(coord.latitud, coord.longitud), initialZoom: 15),\n  children: [\n    TileLayer(\n      urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',\n      userAgentPackageName: 'com.aurora.app',\n    ),\n    MarkerLayer(markers: [Marker(point: LatLng(coord.latitud, coord.longitud), child: const Icon(Icons.delivery_dining))]),\n  ],\n)",
      }],
      active: 'mapa_entrega_page.dart',
      captura: '/capturas/flutter/m12/mapa.png',
      output: {
        cmd: 'Renderizado de mapa en aurora_app',
        lines: ['✔ Teselas OSM cargadas y marcador de repartidor posicionado'],
      },
    },
  ],
};

export const FL12_WEBSOCKET_RECONEXION: LiveCodeConfig = {
  title: 'Flutter M12: streaming WebSocket en tiempo real y cierre en finally',
  steps: [
    {
      caption: 'Error típico: abrir un WebSocket sin try/finally deja conexiones fantasma abiertas al cerrar la pantalla o fallar el JSON.',
      files: [{
        name: 'ws_sin_cierre.dart',
        code: '// ✘ Si jsonDecode lanza FormatException, socket.close() nunca se ejecuta\nfinal socket = await WebSocket.connect(url.toString());\nawait for (final trama in socket) {\n  final json = jsonDecode(trama as String);\n  emitir(json);\n}',
      }],
      active: 'ws_sin_cierre.dart',
      output: {
        cmd: 'Desconexión abrupta en túnel móvil',
        lines: ['✘ Descriptor de socket abierto sin liberar en memoria'],
      },
    },
    {
      caption: 'Solución: envolver el bucle await for en try/finally para cerrar el socket y reiniciar backoff ante cada trama válida.',
      files: [{
        name: 'seguimiento_ws_client.dart',
        code: "final socket = await WebSocket.connect(url.toString());\ntry {\n  await for (final trama in socket) {\n    final json = jsonDecode(trama as String) as Map<String, dynamic>;\n    // Cada mensaje válido demuestra enlace sano y reinicia el backoff a 0\n    backoff.reiniciar();\n    yield Coordenada(latitud: (json['lat'] as num).toDouble(), longitud: (json['lng'] as num).toDouble());\n  }\n} finally {\n  await socket.close();\n}",
      }],
      active: 'seguimiento_ws_client.dart',
      output: {
        cmd: 'flutter test test/aurora_m12_mapa_ws_test.dart',
        lines: ['✔ M12: WebSocket en tiempo real recibe coordenadas y reinicia backoff'],
      },
    },
  ],
};

export const FL12_BACKOFF_TECHO: LiveCodeConfig = {
  title: 'Flutter M12: BackoffExponencial con techo de 30s y reinicio limpio',
  steps: [
    {
      caption: 'Error típico: reintentar sin techo hace crecer 2^intentos hasta esperar horas tras una caída temporal de red.',
      files: [{
        name: 'backoff_sin_techo.dart',
        code: '// ✘ Al intento 12 espera 4096 segundos (> 1 hora) sin tope\nfinal espera = Duration(seconds: math.pow(2, intentos++).toInt());',
      }],
      active: 'backoff_sin_techo.dart',
      output: {
        cmd: 'Intento de reconexión #12',
        lines: ['✘ Próximo reintento programado en 4096 s (usuario desconectado)'],
      },
    },
    {
      caption: 'Solución: acotar con math.min al techo de 30 segundos y llamar reiniciar() apenas llegue un mensaje válido.',
      files: [{
        name: 'estado_ubicacion.dart',
        code: '// Limita la espera al techo (ej. 30 s) para no dejar al usuario esperando horas\nDuration siguienteEspera() {\n  final factor = math.pow(2, _intentos).toInt();\n  _intentos++;\n  final calculadoMs = base.inMilliseconds * factor;\n  return Duration(milliseconds: math.min(calculadoMs, techo.inMilliseconds));\n}\nvoid reiniciar() => _intentos = 0;',
      }],
      active: 'estado_ubicacion.dart',
      output: {
        cmd: 'flutter test test/aurora_m12_mapa_ws_test.dart',
        lines: ['✔ Secuencia: 1s → 2s → 4s → 8s → 16s → 30s → 30s (reinicio a 1s)'],
      },
    },
  ],
};
