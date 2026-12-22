# Módulo 4: Navegación moderna con Navigator y `go_router`

> **Objetivo del módulo:** Sustituir las transiciones imperativas sueltas por un enrutador declarativo con **`go_router 18.2.0`**, pasar parámetros tipados por URL (`/catalogo/producto/:sku`), conservar pestañas activas con **`StatefulShellRoute.indexedStack`** y proteger rutas privadas mediante guardas **`redirect`**.

**Vienes de:** [Módulo 3: Estado local e interacción: StatefulWidget, setState y formularios](/curso/flutter/3).

**Sigues con:** [Módulo 5: Gestión de estado escalable con `Notifier` y Riverpod 3](/curso/flutter/5).

---

### Tema 1: `Navigator` básico frente a rutas declarativas con `go_router` · Aplicación · 40 min

#### Explicación

`Navigator.push()` funciona en prototipos pequeños, pero complica enlaces profundos (*deep links*), botones Atrás del navegador en Flutter Web y redirecciones tras iniciar sesión.

**`GoRouter`** centraliza todas las pantallas en un mapa declarativo único conectado mediante **`MaterialApp.router(routerConfig: router)`**. Así cualquier cambio de pantalla actualiza la URL real y mantiene sincronizado el historial en móvil, escritorio y web.

#### Ejemplos

```animacion
fl04-go-router-rutas
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  App["MaterialApp.router"] --> Router["GoRouter (initialLocation: /catalogo)"]
  Router -->|"redirect"| Guard{"¿Autenticado?"}
  Guard -->|"No en /carrito"| Login["/login"]
  Guard -->|"Sí (return null)"| Shell["StatefulShellRoute: Catálogo / Carrito"]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `flutter pub add go_router` | Instala `go_router: ^18.2.0` como enrutador oficial declarativo | Tendrías que apilar `MaterialPageRoute` manualmente por pantalla |
| `MaterialApp.router` | Conecta el árbol de Flutter con el `routerConfig` de `GoRouter` | Las rutas de URL y botones Atrás del navegador no responden |
| `initialLocation: '/catalogo'` | Fija la ruta de entrada al abrir `aurora_app` | Si `/` no existe en `routes`, `GoRouter` muestra página de error |

**Dependencia instalada en `pubspec.yaml` y arranque base:**

```yaml
dependencies:
  flutter:
    sdk: flutter
  material_ui: ^1.1.0
  # Enrutamiento declarativo con URLs reales, ramas persistentes y guardas redirect
  go_router: ^18.2.0
```

```dart
final router = GoRouter(
  initialLocation: '/catalogo',
  routes: [
    // Ruta raíz declarativa conectada a la pantalla principal de catálogo
    GoRoute(
      path: '/catalogo',
      builder: (context, state) => CatalogoScreen(productos: productos),
    ),
  ],
);
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app
flutter pub add go_router
flutter analyze
```

```salida
+ go_router 18.2.0
Analyzing aurora_app...
No issues found! (ran in 4.0s)
```

#### Comprueba que funciona

1. Añade `go_router` en `~/labs/flutter/aurora-app/aurora_app` y verifica `No issues found!` con `flutter analyze`.
2. **Rompe y comprueba · 2 min:** cambia `initialLocation: '/no-existe'` en un `GoRouter` sin ruta `/` y observa la pantalla de ruta no encontrada al ejecutar `flutter test`.

---

### Tema 2: Parámetros tipados en URL (`/producto/:sku`) frente a `state.extra` · Aplicación · 35 min

#### Explicación

Pasar objetos completos mediante `state.extra` falla en cuanto el usuario abre un enlace profundo desde una notificación o presiona *F5* en Flutter Web, porque ese objeto en memoria desaparece.

La regla profesional es viajar solo con el identificador en la URL (**`path: 'producto/:sku'`**), leer **`state.pathParameters['sku']`** y recuperar los datos del producto desde la fuente de estado segura.

#### Ejemplos

```animacion
fl04-parametros-sku
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Subruta `path: 'producto/:sku'` | Compone `/catalogo/producto/CAF-001` manteniendo botón Atrás automático | Pierdes la jerarquía padre-hijo al navegar al detalle |
| `state.pathParameters['sku']` | Lee el segmento dinámico de URL sin depender de memoria | `state.extra as Producto` lanza `TypeError` tras recargar |
| Búsqueda segura `.firstOrNull` | Evita crash si un usuario escribe un SKU inexistente en la URL | Un `.first` lanzaría `Bad state: No element` |

**Subruta de detalle con manejo seguro de SKU ausente:**

```dart
GoRoute(
  path: '/catalogo',
  builder: (context, state) => CatalogoScreen(productos: productos),
  routes: [
    // Parámetro :sku en URL permite deep links sin depender de state.extra
    GoRoute(
      path: 'producto/:sku',
      builder: (context, state) {
        final sku = state.pathParameters['sku'] ?? '';
        return _DetalleProductoScreen(sku: sku, productos: productos);
      },
    ),
  ],
)
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m4_router_test.dart
```

```salida
00:00 +0: M4: go_router navega a /catalogo/producto/:sku y protege /carrito con redirect
```

#### Comprueba que funciona

1. Navega con `router.go('/catalogo/producto/CAF-001')` en la prueba y confirma el texto `Detalle CAF-001`.
2. **Rompe y comprueba · 2 min:** cambia `router.go('/catalogo/producto/NO-EXISTE')` en un test local y verifica que muestra `SKU no encontrado` en lugar de lanzar excepción.

---

### Tema 3: Pestañas persistentes sin perder estado con `StatefulShellRoute` · Aplicación · 45 min

#### Explicación

En una app con barra inferior (*Catálogo* y *Carrito*), usar `context.go(...)` plano destruye toda la pantalla anterior cada vez que cambias de pestaña, perdiendo la posición del scroll o el contador seleccionado.

**`StatefulShellRoute.indexedStack`** envuelve cada pestaña en su propio `StatefulShellBranch` dentro de un `IndexedStack`: ambas vistas permanecen montadas en memoria y mantienen intacto su estado al ir y volver.

#### Ejemplos

```animacion
fl04-stateful-shell
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `StatefulShellRoute.indexedStack` | Mantiene vivas las ramas sin desmontar widgets al alternar tabs | Se reinician contadores y scroll al salir de Catálogo |
| `shell.currentIndex` | Resalta automáticamente la pestaña activa en `NavigationBar` | El icono seleccionado no coincidiría tras navegación programática |
| `shell.goBranch(i, initialLocation: ...)` | Cambia de pestaña o vuelve al inicio si tocas la misma | Tocar dos veces la pestaña activa no devolvería a la raíz del tab |

**Barra inferior persistente conectada al `StatefulNavigationShell`:**

```dart
class _MarcoNavegacion extends StatelessWidget {
  final StatefulNavigationShell shell;
  const _MarcoNavegacion({required this.shell});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      // shell renderiza la rama activa preservando el estado de las demás en IndexedStack
      body: shell,
      bottomNavigationBar: NavigationBar(
        selectedIndex: shell.currentIndex,
        onDestinationSelected: (i) =>
            shell.goBranch(i, initialLocation: i == shell.currentIndex),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.storefront), label: 'Catálogo'),
          NavigationDestination(icon: Icon(Icons.shopping_cart), label: 'Carrito'),
        ],
      ),
    );
  }
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m4_router_test.dart --reporter expanded
```

```salida
00:00 +1: M4: StatefulShellRoute conserva pestañas Catálogo y Carrito en IndexedStack
```

#### Comprueba que funciona

1. Sube la cantidad a `2` en `Catálogo`, cambia a `Carrito` y vuelve a `Catálogo`: el número `2` sigue ahí.
2. **Rompe y comprueba · 2 min:** pasa `initialLocation: true` siempre en `shell.goBranch(i, initialLocation: true)` y comprueba si se reinicia la subruta abierta dentro de la pestaña.

---

### Tema 4: Guardas de navegación (`redirect`) para rutas protegidas · Aplicación · 40 min

#### Explicación

Ocultar un botón en el menú no impide que alguien entre a `/carrito` o `/checkout` mediante un enlace externo. La seguridad de rutas vive en la función **`redirect`** de `GoRouter`, ejecutada antes de construir cualquier vista.

Cuando el usuario no tiene sesión e intenta entrar a `/carrito`, devolvemos `'/login'`; cuando tiene permiso, retornamos **`null`** para que continúe sin interrupciones.

#### Ejemplos

```animacion
fl04-redirect-guard
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `redirect: (context, state)` | Intercepta toda transición antes de construir el destino | Usuarios anónimos entrarían a pantallas privadas vía URL directa |
| `return '/login'` | Desvía de inmediato hacia inicio de sesión si falta token | Mostraría errores `401` tardíos dentro de pantallas protegidas |
| `return null` | Indica explícitamente a `GoRouter` continuar al destino pedido | Devolver siempre la misma ruta causaría bucle infinito de redirecciones |

**Archivo completo en `Red de seguridad` — `lib/router/app_router.dart` y `test/aurora_m4_router_test.dart`:**

<details>
<summary>Red de seguridad: lib/router/app_router.dart y test/aurora_m4_router_test.dart</summary>

```dart
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import '../models/producto.dart';
import '../screens/catalogo_screen.dart';

GoRouter crearAuroraRouter({
  required List<Producto> productos,
  required bool Function() estaAutenticado,
  VoidCallback? alIniciarSesion,
}) {
  return GoRouter(
    initialLocation: '/catalogo',
    // Guarda declarativa centralizada: protege rutas privadas antes de construir pantallas
    redirect: (context, state) {
      final enLogin = state.matchedLocation == '/login';
      final vaACarrito = state.matchedLocation == '/carrito';
      if (!estaAutenticado() && vaACarrito) {
        return '/login';
      }
      if (estaAutenticado() && enLogin) {
        return '/catalogo';
      }
      // Retornar null deja continuar hacia la ruta solicitada originalmente
      return null;
    },
    routes: [
      // StatefulShellRoute mantiene vivo el estado e historial de cada pestaña
      StatefulShellRoute.indexedStack(
        builder: (context, state, shell) => _MarcoNavegacion(shell: shell),
        branches: [
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/catalogo',
                builder: (context, state) => CatalogoScreen(productos: productos),
                routes: [
                  // Parámetro :sku en URL permite deep links sin depender de state.extra
                  GoRoute(
                    path: 'producto/:sku',
                    builder: (context, state) {
                      final sku = state.pathParameters['sku'] ?? '';
                      return _DetalleProductoScreen(sku: sku, productos: productos);
                    },
                  ),
                ],
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/carrito',
                builder: (context, state) => const _CarritoProtegidoScreen(),
              ),
            ],
          ),
        ],
      ),
      GoRoute(
        path: '/login',
        builder: (context, state) => Scaffold(
          appBar: AppBar(title: const Text('Iniciar sesión')),
          body: Center(
            child: FilledButton(
              onPressed: alIniciarSesion,
              child: const Text('Entrar a Tienda Aurora'),
            ),
          ),
        ),
      ),
    ],
  );
}

class _MarcoNavegacion extends StatelessWidget {
  final StatefulNavigationShell shell;
  const _MarcoNavegacion({required this.shell});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: shell,
      bottomNavigationBar: NavigationBar(
        selectedIndex: shell.currentIndex,
        onDestinationSelected: (i) => shell.goBranch(i, initialLocation: i == shell.currentIndex),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.storefront), label: 'Catálogo'),
          NavigationDestination(icon: Icon(Icons.shopping_cart), label: 'Carrito'),
        ],
      ),
    );
  }
}

class _DetalleProductoScreen extends StatelessWidget {
  final String sku;
  final List<Producto> productos;
  const _DetalleProductoScreen({required this.sku, required this.productos});

  @override
  Widget build(BuildContext context) {
    final encontrado = productos.where((p) => p.sku == sku).firstOrNull;
    return Scaffold(
      appBar: AppBar(title: Text('Detalle $sku')),
      body: Center(
        child: Text(encontrado != null ? '${encontrado.nombre} · ${encontrado.sku}' : 'SKU no encontrado'),
      ),
    );
  }
}

class _CarritoProtegidoScreen extends StatelessWidget {
  const _CarritoProtegidoScreen();

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Carrito Aurora')),
      body: const Center(child: Text('Checkout autenticado listo')),
    );
  }
}
```

```dart
import 'package:aurora_app/models/producto.dart';
import 'package:aurora_app/router/app_router.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  const productos = [
    Producto(sku: 'CAF-001', nombre: 'Café de Origen', precioCentavos: 1490),
    Producto(sku: 'PAN-002', nombre: 'Pan Masa Madre', precioCentavos: 850),
  ];

  testWidgets('M4: go_router navega a /catalogo/producto/:sku y protege /carrito con redirect', (tester) async {
    var autenticado = false;
    late final router = crearAuroraRouter(
      productos: productos,
      estaAutenticado: () => autenticado,
      alIniciarSesion: () {
        autenticado = true;
      },
    );

    await tester.pumpWidget(MaterialApp.router(routerConfig: router));
    await tester.pumpAndSettle();
    expect(find.text('CAF-001'), findsOneWidget);

    // Parámetro :sku en URL permite deep-link directo sin state.extra
    router.go('/catalogo/producto/CAF-001');
    await tester.pumpAndSettle();
    expect(find.text('Detalle CAF-001'), findsOneWidget);
    expect(find.text('Café de Origen · CAF-001'), findsOneWidget);

    // Sin sesión, intentar entrar a /carrito redirige automáticamente a /login
    router.go('/carrito');
    await tester.pumpAndSettle();
    expect(find.text('Iniciar sesión'), findsOneWidget);

    // Tras iniciar sesión y refrescar, /carrito queda permitido (redirect retorna null)
    autenticado = true;
    router.go('/carrito');
    await tester.pumpAndSettle();
    expect(find.text('Checkout autenticado listo'), findsOneWidget);
  });

  testWidgets('M4: StatefulShellRoute conserva pestañas Catálogo y Carrito en IndexedStack', (tester) async {
    final router = crearAuroraRouter(
      productos: productos,
      estaAutenticado: () => true,
    );

    await tester.pumpWidget(MaterialApp.router(routerConfig: router));
    await tester.pumpAndSettle();

    // Cambia cantidad en pestaña Catálogo
    await tester.tap(find.byTooltip('Aumentar'));
    await tester.pump();
    expect(find.text('2'), findsOneWidget);

    // Cambia a pestaña Carrito y regresa a Catálogo verificando que el contador sigue en 2
    await tester.tap(find.text('Carrito'));
    await tester.pumpAndSettle();
    expect(find.text('Checkout autenticado listo'), findsOneWidget);

    await tester.tap(find.text('Catálogo'));
    await tester.pumpAndSettle();
    expect(find.text('2'), findsOneWidget);
  });
}
```

</details>

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m4_router_test.dart --reporter expanded
```

```salida
00:00 +0: M4: go_router navega a /catalogo/producto/:sku y protege /carrito con redirect
00:00 +1: M4: StatefulShellRoute conserva pestañas Catálogo y Carrito en IndexedStack
00:00 +2: All tests passed!
```

#### Comprueba que funciona

1. Ejecuta `flutter test test/aurora_m4_router_test.dart --reporter expanded` y verifica `00:00 +2: All tests passed!`.
2. **Prueba en caliente · 2 min:** arranca `flutter run -d chrome` (usando `AuroraBootstrapApp`) y navega directo a la URL `/?modo=bootstrap&ruta=/catalogo/producto/CAF-001` para comprobar el *deep link* y la barra persistente de `StatefulShellRoute`.
3. **Rompe y comprueba · 2 min:** cambia el `return null;` final de `redirect` por `return '/login';` y observa el error de redirección en bucle reportado por `GoRouter`.

![Captura real de la ruta /catalogo/producto/CAF-001 en GoRouter con StatefulShellRoute](./figures/04-aurora-detalle-router.png)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fl4-gorouter
pregunta: ¿Qué paquete da navegación declarativa basada en rutas/URLs en Flutter?
texto: go_router
pista: Su nombre lo dice.
paso: El Navigator imperativo se vuelve difícil con muchas rutas.
paso: go_router define las rutas de forma declarativa, con soporte de deep links.
```

```practica
id: fl4-push
pregunta: Abrir una pantalla encima de la actual (y poder volver con "atrás") es...
opciones:
- Reemplazar la pila
- [x] Apilar (push) una ruta sobre la pila de navegación
- Cerrar la app
- Borrar el estado
pista: Es una pila: push apila, pop desapila.
paso: La navegación es una pila de pantallas.
paso: push apila una nueva; el botón atrás hace pop.
```
