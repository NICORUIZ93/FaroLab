# Módulo 11: Móvil con Flutter

**Sigues con:** [Módulo 0: repasa el mapa del stack](/curso/stack-aurora/0).

La última cara de Aurora es la aplicación del teléfono. **Flutter** dibuja la interfaz con código **Dart** y la misma base sirve para Android y iOS.

Aquí verificas todo con **pruebas de widgets**, que corren en la terminal sin emulador. Para aprender Flutter a fondo, sigue el [curso de Flutter](/curso/flutter/0).

**Necesitas:** el SDK de Flutter instalado (`flutter doctor`; la instalación está en el [curso de Flutter](/curso/flutter/0)) y el [Módulo 10](/curso/stack-aurora/10).

**Al terminar este módulo podrás:**
- Construir y probar un widget.
- Separar pantalla, reglas y datos.
- Actualizar la pantalla al cambiar el estado y funcionar sin conexión.

## Punto de partida

Crea un proyecto vacío. El capítulo se escribió con Flutter 3.50.4; en esa versión los widgets Material vienen en el paquete `material_ui`, que la plantilla ya incluye.

```bash
mkdir -p ~/labs/stack-aurora/aurora/m11 && cd ~/labs/stack-aurora/aurora/m11
```

```bash
flutter create -e aurora_movil > /dev/null && cd aurora_movil && rm -rf test/*
grep -E "^  (flutter|material_ui|flutter_test):" pubspec.yaml
```

```salida
  flutter:
  material_ui: ^1.1.0
  flutter_test:
```

## Aprende construyendo

### Tema 1: Widgets · Experto · 45 min

#### Explicación

En Flutter todo lo visible es un **widget**: un objeto que describe un trozo de pantalla. Se combinan unos dentro de otros formando un árbol.

Un `StatelessWidget` depende solo de lo que recibe. Cambian los datos, se vuelve a construir.

Una **prueba de widget** lo dibuja en memoria, busca textos y simula toques: compruebas la pantalla sin un teléfono.

#### Ejemplos

```animacion
sav11-widgets
```

Todos los archivos van dentro de `aurora_movil`.

`aurora_movil/lib/dominio/pedido.dart`

```dart
class Pedido {
  const Pedido({required this.id, required this.cliente, required this.total, this.pagado = false});
  final int id;
  final String cliente;
  final int total;
  final bool pagado;

  factory Pedido.desdeJson(Map<String, dynamic> j) => Pedido(
        id: j['id'] as int,
        cliente: j['cliente'] as String,
        total: j['total'] as int,
        pagado: j['estado'] == 'pagado',
      );
}

/// El contrato: la pantalla sabe QUÉ puede pedir, no de dónde sale.
abstract interface class RepositorioPedidos {
  Future<List<Pedido>> listar();
}
```

`aurora_movil/lib/pantalla/tarjeta_pedido.dart`

```dart
import 'package:material_ui/material_ui.dart';
import '../dominio/pedido.dart';

class TarjetaPedido extends StatelessWidget {
  const TarjetaPedido({super.key, required this.pedido, this.alPagar});
  final Pedido pedido;
  final VoidCallback? alPagar;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: ListTile(
        title: Text('Pedido ${pedido.id} · ${pedido.cliente}'),
        subtitle: Text('\$${pedido.total}'),
        trailing: pedido.pagado
            ? const Text('Pagado')
            : FilledButton(onPressed: alPagar, child: const Text('Pagar')),
      ),
    );
  }
}
```

`aurora_movil/test/tarjeta_test.dart`

```dart
import 'package:aurora_movil/dominio/pedido.dart';
import 'package:aurora_movil/pantalla/tarjeta_pedido.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  testWidgets('un pedido nuevo se puede pagar', (tester) async {
    var toques = 0;
    await tester.pumpWidget(MaterialApp(
      home: TarjetaPedido(
        pedido: const Pedido(id: 1, cliente: 'Ana', total: 45000),
        alPagar: () => toques++,
      ),
    ));

    expect(find.text('Pedido 1 · Ana'), findsOneWidget);
    await tester.tap(find.text('Pagar'));
    expect(toques, 1);
  });

  testWidgets('un pedido pagado no tiene botón', (tester) async {
    await tester.pumpWidget(const MaterialApp(
      home: TarjetaPedido(pedido: Pedido(id: 2, cliente: 'Luis', total: 30000, pagado: true)),
    ));

    expect(find.text('Pagado'), findsOneWidget);
    expect(find.byType(FilledButton), findsNothing);
  });
}
```

```bash
flutter test --no-pub test/tarjeta_test.dart 2>&1 | grep -E '^[0-9]{2}:' | sed -E 's/^[0-9:]+ //' | awk '!v[$0]++'
```

```salida
+0: loading ~/labs/stack-aurora/aurora/m11/aurora_movil/test/tarjeta_test.dart
+0: un pedido nuevo se puede pagar
+1: un pedido pagado no tiene botón
+2: All tests passed!
```

#### Comprueba que funciona

Termina en `All tests passed!`. Cambia `'Pagar'` por `'Cobrar'` en el widget y repite: la primera prueba fallará.

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Widgets», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 2: Arquitectura limpia · Experto · 45 min

#### Explicación

Se separa en capas. **Dominio**: qué es un pedido y qué se puede pedir. **Datos**: de dónde sale (HTTP). **Pantalla**: cómo se ve.

Las dependencias apuntan hacia el dominio, que no conoce ni Flutter ni HTTP. La pantalla usa el contrato `RepositorioPedidos`, así puedes cambiar la fuente o usar una falsa al probar.

El JSON se convierte en objetos en un solo lugar.

#### Ejemplos

```animacion
sav11-capas
```

`aurora_movil/lib/datos/repositorio_api.dart`

```dart
import 'dart:convert';
import 'dart:io';
import '../dominio/pedido.dart';

class RepositorioApi implements RepositorioPedidos {
  RepositorioApi(this.url);
  final Uri url;

  /// El texto tal cual lo envía el servidor (también sirve para guardarlo).
  Future<String> descargar() async {
    final cliente = HttpClient()..connectionTimeout = const Duration(seconds: 3);
    try {
      final respuesta = await (await cliente.getUrl(url)).close();
      if (respuesta.statusCode != 200) throw HttpException('respondió ${respuesta.statusCode}');
      return await respuesta.transform(utf8.decoder).join();
    } finally {
      cliente.close();
    }
  }

  static List<Pedido> leer(String texto) =>
      [for (final j in jsonDecode(texto) as List) Pedido.desdeJson(j as Map<String, dynamic>)];

  @override
  Future<List<Pedido>> listar() async => leer(await descargar());
}
```

La prueba levanta un servidor HTTP propio, así no depende de ningún otro:

`aurora_movil/test/api_test.dart`

```dart
import 'dart:io';
import 'package:aurora_movil/datos/repositorio_api.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  late HttpServer servidor;

  setUp(() async {
    servidor = await HttpServer.bind('localhost', 0); // 0 = un puerto libre
    servidor.listen((peticion) {
      if (peticion.uri.path == '/pedidos') {
        peticion.response.write('[{"id":1,"cliente":"Ana","total":45000,"estado":"pagado"}]');
      } else {
        peticion.response.statusCode = 404;
      }
      peticion.response.close();
    });
  });
  tearDown(() => servidor.close(force: true));

  Uri ruta(String p) => Uri.parse('http://localhost:${servidor.port}$p');

  test('convierte el JSON en pedidos', () async {
    final pedidos = await RepositorioApi(ruta('/pedidos')).listar();
    expect(pedidos.single.cliente, 'Ana');
    expect(pedidos.single.pagado, isTrue);
  });

  test('un 404 es un error, no una lista', () {
    expect(RepositorioApi(ruta('/nada')).listar(), throwsA(isA<HttpException>()));
  });
}
```

```bash
flutter test --no-pub test/api_test.dart 2>&1 | grep -E '^[0-9]{2}:' | sed -E 's/^[0-9:]+ //' | awk '!v[$0]++'
```

```salida
+0: loading ~/labs/stack-aurora/aurora/m11/aurora_movil/test/api_test.dart
+0: convierte el JSON en pedidos
+1: un 404 es un error, no una lista
+2: All tests passed!
```

#### Comprueba que funciona

Dos pruebas pasan. `dominio/pedido.dart` no tiene ningún `import`: esa es la señal de que no depende de nadie.

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Arquitectura limpia», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 3: Estado reactivo y uso sin conexión · Experto · 40 min

#### Explicación

El **estado** son los datos que cambian mientras usas la app. Un `ChangeNotifier` los guarda y avisa con `notifyListeners`; `ListenableBuilder` vuelve a dibujar solo esa parte.

En el móvil la red se pierde a menudo. Tras cada descarga buena se guarda una copia; si la siguiente falla, se muestra esa copia **avisando** que puede estar vieja.

Solo se capturan errores de red y archivo: un fallo de programación debe verse.

#### Ejemplos

```animacion
sav11-offline
```

`aurora_movil/lib/estado/pedidos_store.dart`

```dart
import 'dart:io';
import 'package:material_ui/material_ui.dart';
import '../datos/repositorio_api.dart';
import '../dominio/pedido.dart';

class PedidosStore extends ChangeNotifier {
  PedidosStore({required this.descargar, required this.cache});
  final Future<String> Function() descargar;
  final File cache;

  List<Pedido> pedidos = [];
  bool cargando = false;
  bool sinConexion = false;

  Future<void> cargar() async {
    cargando = true;
    notifyListeners();
    try {
      final texto = await descargar();
      pedidos = RepositorioApi.leer(texto);
      cache.writeAsStringSync(texto); // última copia buena
      sinConexion = false;
    } on IOException {
      sinConexion = true;
      if (cache.existsSync()) pedidos = RepositorioApi.leer(cache.readAsStringSync());
    } finally {
      cargando = false;
      notifyListeners(); // la pantalla se vuelve a dibujar
    }
  }
}
```

`aurora_movil/lib/pantalla/pantalla_pedidos.dart`

```dart
import 'package:material_ui/material_ui.dart';
import '../estado/pedidos_store.dart';
import 'tarjeta_pedido.dart';

class PantallaPedidos extends StatelessWidget {
  const PantallaPedidos({super.key, required this.store});
  final PedidosStore store;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Pedidos')),
      body: ListenableBuilder(
        listenable: store,
        builder: (context, _) {
          if (store.cargando) return const Center(child: CircularProgressIndicator());
          return Column(children: [
            if (store.sinConexion) const Text('Sin conexión: datos guardados'),
            if (store.pedidos.isEmpty) const Text('No hay pedidos'),
            Expanded(
              child: ListView(children: [
                for (final p in store.pedidos)
                  TarjetaPedido(
                    pedido: p,
                    alPagar: () => ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text('Pedido ${p.id}: aquí va el cobro del Módulo 6')),
                    ),
                  ),
              ]),
            ),
          ]);
        },
      ),
      floatingActionButton: FloatingActionButton(onPressed: store.cargar, child: const Icon(Icons.refresh)),
    );
  }
}
```

`aurora_movil/lib/main.dart`

```dart
import 'dart:io';
import 'package:material_ui/material_ui.dart';
import 'datos/repositorio_api.dart';
import 'estado/pedidos_store.dart';
import 'pantalla/pantalla_pedidos.dart';

void main() {
  // En el emulador de Android, tu computador es 10.0.2.2, no localhost.
  const base = String.fromEnvironment('API', defaultValue: 'http://localhost:3000');
  final api = RepositorioApi(Uri.parse('$base/pedidos'));
  // Carpeta temporal para aprender; una app publicada usa el paquete path_provider.
  final cache = File('${Directory.systemTemp.path}/pedidos.json');
  final store = PedidosStore(descargar: api.descargar, cache: cache)..cargar();
  runApp(MaterialApp(home: PantallaPedidos(store: store)));
}
```

`aurora_movil/test/offline_test.dart`

```dart
import 'dart:io';
import 'package:aurora_movil/estado/pedidos_store.dart';
import 'package:aurora_movil/pantalla/pantalla_pedidos.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  const json = '[{"id":1,"cliente":"Ana","total":45000,"estado":"nuevo"}]';

  testWidgets('sin red muestra la última copia y lo avisa', (tester) async {
    final carpeta = Directory.systemTemp.createTempSync();
    addTearDown(() => carpeta.deleteSync(recursive: true));
    var hayRed = true;
    final store = PedidosStore(
      cache: File('${carpeta.path}/pedidos.json'),
      descargar: () async => hayRed ? json : throw const SocketException('sin red'),
    );
    await tester.pumpWidget(MaterialApp(home: PantallaPedidos(store: store)));
    expect(find.text('No hay pedidos'), findsOneWidget);

    await store.cargar();
    await tester.pump();
    expect(find.text('Pedido 1 · Ana'), findsOneWidget);
    expect(find.text('Sin conexión: datos guardados'), findsNothing);

    hayRed = false;
    await store.cargar();
    await tester.pump();
    expect(find.text('Pedido 1 · Ana'), findsOneWidget);
    expect(find.text('Sin conexión: datos guardados'), findsOneWidget);

    await tester.tap(find.text('Pagar'));
    await tester.pump();
    expect(find.text('Pedido 1: aquí va el cobro del Módulo 6'), findsOneWidget);
  });
}
```

```bash
flutter test --no-pub test/offline_test.dart 2>&1 | grep -E '^[0-9]{2}:' | sed -E 's/^[0-9:]+ //' | awk '!v[$0]++'
```

```salida
+0: loading ~/labs/stack-aurora/aurora/m11/aurora_movil/test/offline_test.dart
+0: sin red muestra la última copia y lo avisa
+1: All tests passed!
```

Revisa todo el proyecto con el analizador:

```bash
flutter analyze --no-pub 2>&1 | grep -E 'No issues|error|warning|info •' | sed -E 's/ \(ran in .*\)//'
```

```salida
No issues found!
```

Para verla en pantalla: genera la carpeta de Android con `flutter create --platforms=android .`, arranca cualquier API que responda `GET /pedidos` en el puerto 3000 y ejecuta `flutter run` con un emulador o teléfono conectado. En el emulador de Android usa `flutter run --dart-define=API=http://10.0.2.2:3000`: `10.0.2.2` es tu computador visto desde el emulador.

En el simulador de iPhone (solo en Mac) genera la carpeta con `flutter create --platforms=ios .` y usa `flutter run` sin `--dart-define`.

La app se probó en un emulador de Android 15 (Pixel 6) y en el simulador de iPhone 17, con la API respondiendo; **no** se probó en un teléfono físico.

#### Comprueba que funciona

La prueba pasa y el analizador no reporta problemas. La app usa `dart:io`, así que no funciona compilada para la web.

**Rompe y comprueba · 2 min:** altera el JSON que devuelve el doble de pruebas en `aurora_movil/test/api_test.dart` (por ejemplo quitando un campo obligatorio) y corre `flutter test`. La prueba debe detectar el contrato roto en vez de fallar silenciosamente; luego restáuralo.

## Autoevaluación del capítulo

```practica
id: sa11-widget
pregunta: En Flutter, la pieza básica de la interfaz es el...
texto: widget
pista: Todo es uno.
paso: Flutter no usa HTML.
paso: La UI se compone de widgets.
```

```practica
id: sa11-offline
pregunta: Para que la app móvil abra con contenido aun sin señal, usa una estrategia...
texto: offline-first
pista: Lee lo local primero, sincroniza después.
paso: Depender de la red deja la app inútil sin cobertura.
paso: Offline-first muestra lo guardado en local y sincroniza al reconectar.
```

## Qué sigue

Terminaste el recorrido. Vuelve al [Módulo 0](/curso/stack-aurora/0) y explica cada caja del mapa con lo que construiste.
