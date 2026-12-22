# Módulo 7: Persistencia local y arquitectura offline-first con SQLite

> **Objetivo del módulo:** Elegir el almacén móvil correcto (`shared_preferences` vs `SecureStorage` vs SQLite), gestionar esquemas y migraciones **`onUpgrade`** con **`sqflite 2.4.7`** + **`sqflite_common_ffi 2.4.8`**, guardar catálogos de forma atómica con transacciones y sincronizar pedidos pendientes solo tras confirmar **HTTP 2xx** usando **`Idempotency-Key`**.

**Vienes de:** [Módulo 6: Networking y APIs REST con `Dio`, JSON seguro y errores tipados](/curso/flutter/6).

**Sigues con:** [Módulo 8: Diseño Material 3, temas claro/oscuro y accesibilidad real](/curso/flutter/8).

---

### Tema 1: Elegir almacenamiento correcto: `shared_preferences` vs `SecureStorage` vs SQLite · Integración · 35 min

#### Explicación

En móvil no todo va al mismo lugar. **`shared_preferences`** guarda archivos XML o plist **sin cifrar**: sirve únicamente para moneda, tema oscuro o banderas simples de interfaz, jamás para contraseñas ni tokens `refresh_token`.

Los secretos de sesión pertenecen al almacén cifrado nativo del sistema (**`flutter_secure_storage`**: Keychain en iOS y EncryptedSharedPreferences/Keystore en Android), mientras que catálogos consultables y colas de pedidos van en **SQLite (`sqflite`)**.

#### Ejemplos

```animacion
fl07-storage-criterio
```

**Entiende cada pieza antes de programar:**

| Almacén | Cifrado hardware | Uso correcto en `aurora_app` |
|---|---|---|
| `shared_preferences` (`2.5.6`) | No (texto plano) | Moneda seleccionada (`USD`/`COP`), tema claro/oscuro |
| `flutter_secure_storage` | Sí (Keychain / Keystore) | `access_token`, `refresh_token`, claves privadas |
| SQLite (`sqflite` `2.4.7`) | No por defecto | Caché estructurado de catálogo y cola `cola_pedidos_pendientes` |

**Archivo real `lib/data/preferencias_repo.dart`:**

```dart
import 'package:shared_preferences/shared_preferences.dart';

class PreferenciasRepo {
  static const _claveMoneda = 'aurora_moneda';
  static const _claveModoOscuro = 'aurora_modo_oscuro';

  final SharedPreferences prefs;
  const PreferenciasRepo(this.prefs);

  // Solo ajustes no sensibles (tema/moneda); los tokens secretos van en FlutterSecureStorage
  String leerMoneda() => prefs.getString(_claveMoneda) ?? 'USD';
  bool leerModoOscuro() => prefs.getBool(_claveModoOscuro) ?? false;

  Future<void> guardarAjustes({required String moneda, required bool modoOscuro}) async {
    await prefs.setString(_claveMoneda, moneda);
    await prefs.setBool(_claveModoOscuro, modoOscuro);
  }
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app
flutter pub add shared_preferences sqflite sqflite_common_ffi
flutter test test/aurora_m7_offline_test.dart --plain-name "PreferenciasRepo"
```

```salida
+ shared_preferences 2.5.6
+ sqflite 2.4.7
+ sqflite_common_ffi 2.4.8
00:00 +0: M7: PreferenciasRepo guarda moneda y tema no sensibles
```

#### Comprueba que funciona

1. Instala las dependencias y verifica que `PreferenciasRepo` lee `'USD'` por defecto y persiste `'COP'` + `modoOscuro: true`.
2. **Rompe y comprueba · 2 min:** omite `await prefs.setString(...)` en `guardarAjustes` dentro del test y comprueba cómo falla la aserción de moneda esperada.

---

### Tema 2: SQLite local con `sqflite` y migraciones versionadas `onUpgrade` · Integración · 50 min

#### Explicación

Cuando la versión 1 de `aurora_app` solo guardaba `productos_cache` y la versión 2 introduce pedidos offline (`cola_pedidos_pendientes`), borrar y recrear la base haría perder datos locales del usuario.

Incrementando `version` de `1` a `2` e implementando **`onUpgrade(db, oldVersion, newVersion)`**, SQLite añade la nueva tabla de forma incremental conservando intactos los productos ya almacenados. Además, **`sqflite_common_ffi`** permite correr pruebas SQLite reales en memoria dentro de `flutter test`.

#### Ejemplos

```animacion
fl07-sqlite-migracion
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `onCreateV1` vs `onUpgrade` | Instala esquema limpio para usuarios nuevos y migra sin pérdida a los antiguos | Usuarios previos perderían su base o fallaría por tabla faltante |
| `idempotency_key TEXT UNIQUE` | Impide encolar dos veces exactamente el mismo intento offline | Reintentos locales podrían duplicar la fila en SQLite |
| `sqflite_common_ffi` (`inMemoryDatabasePath`) | Ejecuta SQL real (`sqlite3 3.9.3`) sin emulador Android/iOS | Mocks falsos ocultarían errores reales de sintaxis SQL o constraints |

**Métodos de creación y migración en `lib/data/aurora_db.dart`:**

```dart
static Future<void> onCreateV1(Database db, int version) async {
  await db.execute('''
    CREATE TABLE $tablaProductos (
      sku TEXT PRIMARY KEY,
      nombre TEXT NOT NULL,
      precio_centavos INTEGER NOT NULL
    )
  ''');
}

// Migración incremental v1 -> v2: conserva productos_cache intacta y añade la cola offline
static Future<void> onUpgrade(Database db, int oldVersion, int newVersion) async {
  if (oldVersion < 2) {
    await _crearTablaCola(db);
  }
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m7_offline_test.dart --plain-name "SQLite migra"
```

```salida
00:00 +1: M7: SQLite migra v1 -> v2 sin perder datos, guarda atómico y sincroniza solo tras HTTP 201
```

#### Comprueba que funciona

1. Comprueba en la prueba que tras insertar `CAF-001` en esquema `v1` y correr `AuroraDb.onUpgrade(db, 1, 2)`, el registro sobrevive intacto y la tabla de cola acepta inserciones.
2. **Rompe y comprueba · 2 min:** comenta `if (oldVersion < 2)` dejando `onUpgrade` vacío y observa la excepción real `SqliteException: no such table: cola_pedidos_pendientes`.

---

### Tema 3: Consistencia local con transacciones atómicas en SQLite · Integración · 40 min

#### Explicación

Al refrescar todo el catálogo desde la API, ejecutar `await db.delete(tablaProductos)` y luego insertar producto por producto fuera de una transacción deja la tabla vacía o incompleta si el usuario cierra la app o ocurre un fallo a mitad del bucle.

Envolver todo el bloque en **`db.transaction((txn) async { ... })`** garantiza atomicidad completa: o se guarda todo el catálogo nuevo o se revierte intacto al catálogo anterior.

#### Ejemplos

```animacion
fl07-sqlite-transaccion
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `db.transaction((txn) => ...)` | Agrupa borrado e inserciones en una unidad atómica de SQLite | Un corte intermedio deja la caché local vacía o truncada |
| Usar `txn` y NO `db` dentro | Todas las sentencias usan la misma transacción abierta sin deadlock | Llamar `db.insert` dentro de `db.transaction` bloquea SQLite en espera mutua |

**Archivo completo `lib/data/aurora_db.dart`:**

```dart
import 'package:sqflite/sqflite.dart';
import '../models/producto.dart';

class AuroraDb {
  static const String tablaProductos = 'productos_cache';
  static const String tablaCola = 'cola_pedidos_pendientes';

  static Future<void> onCreateV1(Database db, int version) async {
    await db.execute('''
      CREATE TABLE $tablaProductos (
        sku TEXT PRIMARY KEY,
        nombre TEXT NOT NULL,
        precio_centavos INTEGER NOT NULL
      )
    ''');
  }

  static Future<void> onCreateV2(Database db, int version) async {
    await onCreateV1(db, 1);
    await _crearTablaCola(db);
  }

  // Migración incremental v1 -> v2: conserva productos_cache intacta y añade la cola offline
  static Future<void> onUpgrade(Database db, int oldVersion, int newVersion) async {
    if (oldVersion < 2) {
      await _crearTablaCola(db);
    }
  }

  static Future<void> _crearTablaCola(Database db) async {
    await db.execute('''
      CREATE TABLE IF NOT EXISTS $tablaCola (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        idempotency_key TEXT NOT NULL UNIQUE,
        sku TEXT NOT NULL,
        unidades INTEGER NOT NULL,
        creado_en TEXT NOT NULL
      )
    ''');
  }

  // Reemplaza caché en una sola transacción atómica evitando pantallas vacías a mitad de escritura
  static Future<void> guardarCatalogoAtomico(Database db, List<Producto> productos) async {
    await db.transaction((txn) async {
      await txn.delete(tablaProductos);
      for (final p in productos) {
        await txn.insert(tablaProductos, {
          'sku': p.sku,
          'nombre': p.nombre,
          'precio_centavos': p.precioCentavos,
        });
      }
    });
  }

  static Future<List<Producto>> leerCatalogoLocal(Database db) async {
    final filas = await db.query(tablaProductos, orderBy: 'sku ASC');
    return filas
        .map(
          (f) => Producto(
            sku: f['sku'] as String,
            nombre: f['nombre'] as String,
            precioCentavos: f['precio_centavos'] as int,
          ),
        )
        .toList();
  }
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter analyze
```

```salida
Analyzing aurora_app...
No issues found! (ran in 4.0s)
```

#### Comprueba que funciona

1. Verifica `AuroraDb.guardarCatalogoAtomico` y `leerCatalogoLocal` usando `txn` exclusivamente dentro del bloque transaccional.
2. **Rompe y comprueba · 2 min:** lanza un `throw StateError('corte simulado')` tras `txn.delete(tablaProductos)` dentro de `guardarCatalogoAtomico` y verifica que las filas previas siguen intactas gracias al rollback automático.

---

### Tema 4: Patrón Offline-First: caché local primero y cola con `Idempotency-Key` · Integración · 50 min

#### Explicación

En campo o en metro sin señal, el usuario debe poder seguir leyendo su catálogo caché y registrando pedidos. La regla de oro en sincronización offline es **nunca borrar la operación local hasta recibir confirmación explícita `HTTP 2xx` del backend**.

Si la red cae justo cuando el servidor ya procesó la petición, reintentar con la misma cabecera **`Idempotency-Key`** permite que la API devuelva la respuesta original sin cobrar dos veces.

#### Ejemplos

```animacion
fl07-offline-idempotency
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  User["Pedido sin red"] --> Q["INSERT SQLite (idempotency_key)"]
  Q -->|"Vuelve Wi-Fi: POST + Idempotency-Key"| API["aurora-api"]
  API -->|"503 / timeout"| Keep["Conserva en SQLite (reintento)"]
  API -->|"201 Created"| Del["DELETE de cola SQLite"]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ConflictAlgorithm.ignore` | Ignora duplicados locales con la misma `idempotency_key` | Doble toque del botón lanzaría error de unicidad en SQLite |
| Cabecera `Idempotency-Key` | Identifica el pedido de forma determinista ante reintentos de red | Pérdida de respuesta HTTP duplicaría órdenes al reenviar |
| `db.delete(...)` solo tras `2xx` | Garantiza durabilidad local ante errores `503` o cortes | Borrar antes de llamar al servidor pierde ventas offline |

<details>
<summary>Red de seguridad: lib/data/cola_offline_sync.dart y test/aurora_m7_offline_test.dart completos</summary>

```dart
import 'package:dio/dio.dart';
import 'package:sqflite/sqflite.dart';
import 'aurora_db.dart';

class ColaOfflineSync {
  final Database db;
  final Dio dio;

  const ColaOfflineSync({required this.db, required this.dio});

  // Encola el pedido localmente con Idempotency-Key antes de intentar cualquier red
  Future<void> encolarPedido({
    required String idempotencyKey,
    required String sku,
    required int unidades,
  }) async {
    await db.insert(
      AuroraDb.tablaCola,
      {
        'idempotency_key': idempotencyKey,
        'sku': sku,
        'unidades': unidades,
        'creado_en': DateTime.now().toIso8601String(),
      },
      conflictAlgorithm: ConflictAlgorithm.ignore,
    );
  }

  Future<int> sincronizarPendientes() async {
    final pendientes = await db.query(AuroraDb.tablaCola, orderBy: 'id ASC');
    var enviados = 0;

    for (final fila in pendientes) {
      final id = fila['id'] as int;
      final key = fila['idempotency_key'] as String;
      try {
        final resp = await dio.post<void>(
          '/api/pedidos',
          data: {'sku': fila['sku'], 'unidades': fila['unidades']},
          // Clave idempotente: evita órdenes duplicadas si el ACK HTTP se pierde
          options: Options(headers: {'Idempotency-Key': key}),
        );
        // Solo elimina de SQLite cuando el servidor confirma explícitamente HTTP 2xx
        if (resp.statusCode != null && resp.statusCode! >= 200 && resp.statusCode! < 300) {
          await db.delete(AuroraDb.tablaCola, where: 'id = ?', whereArgs: [id]);
          enviados++;
        }
      } on DioException {
        // Conserva el registro local pendiente para el siguiente reintento con red
      }
    }
    return enviados;
  }
}
```

```dart
import 'dart:io';
import 'package:aurora_app/data/aurora_db.dart';
import 'package:aurora_app/data/cola_offline_sync.dart';
import 'package:aurora_app/data/dio_client.dart';
import 'package:aurora_app/data/preferencias_repo.dart';
import 'package:aurora_app/models/producto.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:sqflite_common_ffi/sqflite_ffi.dart';

void main() {
  setUpAll(() {
    sqfliteFfiInit();
  });

  test('M7: PreferenciasRepo guarda moneda y tema no sensibles', () async {
    SharedPreferences.setMockInitialValues({});
    final prefs = await SharedPreferences.getInstance();
    final repo = PreferenciasRepo(prefs);

    expect(repo.leerMoneda(), 'USD');
    await repo.guardarAjustes(moneda: 'COP', modoOscuro: true);
    expect(repo.leerMoneda(), 'COP');
    expect(repo.leerModoOscuro(), isTrue);
  });

  test('M7: SQLite migra v1 -> v2 sin perder datos, guarda atómico y sincroniza solo tras HTTP 201', () async {
    final dbFactory = databaseFactoryFfi;
    final db = await dbFactory.openDatabase(
      inMemoryDatabasePath,
      options: OpenDatabaseOptions(version: 1, onCreate: AuroraDb.onCreateV1),
    );

    // Inserta caché en versión 1
    await AuroraDb.guardarCatalogoAtomico(db, const [
      Producto(sku: 'CAF-001', nombre: 'Café de Origen', precioCentavos: 1490),
    ]);
    // Simula actualización de esquema v1 -> v2
    await AuroraDb.onUpgrade(db, 1, 2);

    final catalogoLocal = await AuroraDb.leerCatalogoLocal(db);
    expect(catalogoLocal.single.sku, 'CAF-001');

    // Servidor HTTP real en loopback: primero falla con 503 y luego responde 201 leyendo Idempotency-Key
    final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
    addTearDown(() async {
      await db.close();
      await server.close(force: true);
    });

    var responder201 = false;
    String? claveRecibida;
    server.listen((req) async {
      claveRecibida = req.headers.value('idempotency-key');
      req.response.statusCode = responder201 ? 201 : 503;
      await req.response.close();
    });

    final dio = crearDioAurora(
      baseUrl: 'http://127.0.0.1:${server.port}',
      obtenerToken: () => null,
    );
    final sync = ColaOfflineSync(db: db, dio: dio);
    await sync.encolarPedido(idempotencyKey: 'pedido-local-001', sku: 'CAF-001', unidades: 2);

    // Intento 1 (503): NO borra de la cola local
    expect(await sync.sincronizarPendientes(), 0);
    expect((await db.query(AuroraDb.tablaCola)).length, 1);

    // Intento 2 (201): envía Idempotency-Key y vacía la cola
    responder201 = true;
    expect(await sync.sincronizarPendientes(), 1);
    expect(claveRecibida, 'pedido-local-001');
    expect(await db.query(AuroraDb.tablaCola), isEmpty);
  });
}
```

</details>

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m7_offline_test.dart --reporter expanded
```

```salida
00:00 +0: (setUpAll)
00:00 +0: M7: PreferenciasRepo guarda moneda y tema no sensibles
00:00 +1: M7: SQLite migra v1 -> v2 sin perder datos, guarda atómico y sincroniza solo tras HTTP 201
00:00 +2: (tearDownAll)
00:00 +2: All tests passed!
```

#### Comprueba que funciona

1. Ejecuta `flutter test test/aurora_m7_offline_test.dart --reporter expanded` y verifica `00:00 +2: All tests passed!`.
2. **Prueba en caliente · 2 min:** ejecuta `flutter run -d macos` (escritorio nativo con SQLite real), guarda una preferencia en `PreferenciasRepo`, pulsa **`R` (Hot Restart)** en consola y comprueba que el valor persiste tras reiniciar.
3. **Rompe y comprueba · 2 min:** borra el `where: 'id = ?'` antes del `dio.post` en `ColaOfflineSync` y confirma con la prueba `503` cómo desaparece erróneamente la fila local sin haber llegado al backend.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fl7-offline
pregunta: Una arquitectura "offline-first" con SQLite significa que la app...
opciones:
- Solo funciona con internet
- [x] Muestra y guarda datos localmente primero, y sincroniza con la red cuando hay conexión
- No guarda nada
- Borra los datos al cerrar
pista: Local primero, red después.
paso: Depender de la red deja la app inútil sin señal.
paso: Offline-first lee/escribe local (SQLite) y sincroniza al reconectar.
```

```practica
id: fl7-sqlite
pregunta: SQLite en el móvil es...
opciones:
- Un servidor en la nube
- [x] Una base de datos relacional embebida en el propio dispositivo
- Una cola de mensajes
- Un archivo de imagen
pista: Embebida, en el teléfono.
paso: No es un servidor externo.
paso: SQLite vive dentro del dispositivo, ideal para datos locales.
```
