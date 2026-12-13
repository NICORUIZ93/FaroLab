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
