import 'dart:convert';

import 'package:flutter_appauth/flutter_appauth.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import '../app_config.dart';

abstract interface class AuthRepository {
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
