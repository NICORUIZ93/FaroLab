import { LiveCodeConfig } from './codigo-vivo-model';

export const FL07_STORAGE_CRITERIO: LiveCodeConfig = {
  title: 'Flutter M7: SharedPreferences vs SecureStorage vs SQLite (sqflite)',
  steps: [
    {
      caption: 'Error típico: guardar el JWT o refresh_token en SharedPreferences (XML/plist sin cifrar) expone sesiones ante backups o root.',
      files: [{
        name: 'token_inseguro.dart',
        code: "// ✘ SharedPreferences se guarda en texto plano en disco del dispositivo\nawait prefs.setString('refresh_token', jwtSecreto);",
      }],
      active: 'token_inseguro.dart',
      output: {
        cmd: 'Auditoría de seguridad móvil (MASVS)',
        lines: ['✘ Credencial legible en archivo XML/plist sin Keychain ni Keystore'],
      },
    },
    {
      caption: 'Solución: usar SharedPreferences solo para moneda/tema, SecureStorage para secretos y SQLite para catálogo/cola offline.',
      files: [{
        name: 'preferencias_repo.dart',
        code: "class PreferenciasRepo {\n  final SharedPreferences prefs;\n  const PreferenciasRepo(this.prefs);\n  // Solo ajustes no sensibles (tema/moneda); los tokens secretos van en FlutterSecureStorage\n  Future<void> guardarAjustes({required String moneda, required bool modoOscuro}) async {\n    await prefs.setString('aurora_moneda', moneda);\n    await prefs.setBool('aurora_modo_oscuro', modoOscuro);\n  }\n}",
      }],
      active: 'preferencias_repo.dart',
      output: {
        cmd: 'flutter test test/aurora_m7_offline_test.dart',
        lines: ['✔ M7: PreferenciasRepo guarda moneda y tema no sensibles'],
      },
    },
  ],
};

export const FL07_SQLITE_MIGRACION: LiveCodeConfig = {
  title: 'Flutter M7: migraciones versionadas en SQLite con onUpgrade(v1 -> v2)',
  steps: [
    {
      caption: 'Error típico: borrar la base local al lanzar versión 2 hace perder pedidos pendientes sin sincronizar del usuario.',
      files: [{
        name: 'borrar_db.dart',
        code: '// ✘ Eliminar la base en actualización borra datos guardados offline\nawait deleteDatabase(path);',
      }],
      active: 'borrar_db.dart',
      output: {
        cmd: 'Actualización v1 -> v2 con datos locales',
        lines: ['✘ Pérdida irreversible del catálogo caché y pedidos offline'],
      },
    },
    {
      caption: 'Solución: implementar onUpgrade(db, oldVersion, newVersion) creando cola_pedidos_pendientes sin tocar productos_cache.',
      files: [{
        name: 'aurora_db.dart',
        code: "static Future<void> onUpgrade(Database db, int oldVersion, int newVersion) async {\n  if (oldVersion < 2) {\n    // Añade nueva tabla preservando filas existentes en productos_cache\n    await _crearTablaCola(db);\n  }\n}",
      }],
      active: 'aurora_db.dart',
      output: {
        cmd: 'flutter test test/aurora_m7_offline_test.dart',
        lines: ['✔ CAF-001 conservado tras migrar esquema v1 -> v2'],
      },
    },
  ],
};

export const FL07_SQLITE_TRANSACCION: LiveCodeConfig = {
  title: 'Flutter M7: consistencia en caché con db.transaction',
  steps: [
    {
      caption: 'Error típico: borrar todos los productos y luego insertar uno a uno sin transacción deja la tabla vacía si falla a mitad.',
      files: [{
        name: 'escritura_sin_tx.dart',
        code: "// ✘ Si la app se cierra tras delete(), el catálogo local queda vacío\nawait db.delete(tablaProductos);\nfor (final p in productos) { await db.insert(tablaProductos, p); }",
      }],
      active: 'escritura_sin_tx.dart',
      output: {
        cmd: 'Fallo durante sincronización de 500 filas',
        lines: ['✘ Catálogo corrupto a medias en SQLite'],
      },
    },
    {
      caption: 'Solución: envolver delete + inserts dentro de db.transaction((txn) => ...) para garantizar todo-o-nada.',
      files: [{
        name: 'aurora_db.dart',
        code: "static Future<void> guardarCatalogoAtomico(Database db, List<Producto> productos) async {\n  await db.transaction((txn) async {\n    await txn.delete(tablaProductos);\n    for (final p in productos) {\n      await txn.insert(tablaProductos, {'sku': p.sku, 'nombre': p.nombre, 'precio_centavos': p.precioCentavos});\n    }\n  });\n}",
      }],
      active: 'aurora_db.dart',
      output: {
        cmd: 'flutter test test/aurora_m7_offline_test.dart',
        lines: ['✔ Guardado atómico verificado con sqflite_common_ffi'],
      },
    },
  ],
};

export const FL07_OFFLINE_IDEMPOTENCY: LiveCodeConfig = {
  title: 'Flutter M7: cola Offline-First con confirmación HTTP 2xx e Idempotency-Key',
  steps: [
    {
      caption: 'Error típico: borrar de la cola local antes de recibir HTTP 2xx hace perder el pedido si el servidor responde 503 o cae el Wi-Fi.',
      files: [{
        name: 'borrar_antes_2xx.dart',
        code: '// ✘ Si POST falla con 503, el pedido desaparece para siempre\nawait db.delete(tablaCola, where: "id = ?", whereArgs: [id]);\nawait dio.post("/api/pedidos", data: payload);',
      }],
      active: 'borrar_antes_2xx.dart',
      output: {
        cmd: 'POST /api/pedidos -> HTTP 503',
        lines: ['✘ Pedido perdido en servidor Y borrado de SQLite'],
      },
    },
    {
      caption: 'Solución: enviar cabecera Idempotency-Key y borrar la fila local únicamente tras confirmar statusCode 2xx.',
      files: [{
        name: 'cola_offline_sync.dart',
        code: "final resp = await dio.post<void>(\n  '/api/pedidos',\n  data: {'sku': fila['sku'], 'unidades': fila['unidades']},\n  options: Options(headers: {'Idempotency-Key': key}),\n);\n// Solo elimina de SQLite cuando el servidor confirma explícitamente HTTP 2xx\nif (resp.statusCode != null && resp.statusCode! >= 200 && resp.statusCode! < 300) {\n  await db.delete(AuroraDb.tablaCola, where: 'id = ?', whereArgs: [id]);\n}",
      }],
      active: 'cola_offline_sync.dart',
      output: {
        cmd: 'flutter test test/aurora_m7_offline_test.dart',
        lines: ['✔ Ante 503 conserva cola (1 fila) | Ante 201 con Idempotency-Key vacía cola'],
      },
    },
  ],
};
