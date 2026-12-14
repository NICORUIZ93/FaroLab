import { LiveCodeConfig } from './codigo-vivo-model';

export const FL04_GO_ROUTER_RUTAS: LiveCodeConfig = {
  title: 'Flutter M4: Navigator imperativo frente a GoRouter declarativo',
  steps: [
    {
      caption: 'Error típico: apilar pantallas con Navigator.push() sin URLs rompe enlaces compartidos y sincronización web/móvil.',
      files: [{
        name: 'navigator_imperativo.dart',
        code: '// ✘ URL en navegador queda pegada en "/" y no soporta enlaces profundos\nNavigator.of(context).push(\n  MaterialPageRoute(builder: (_) => DetalleScreen(sku: sku)),\n);',
      }],
      active: 'navigator_imperativo.dart',
      output: {
        cmd: 'Deep link directo /catalogo/producto/CAF-001',
        lines: ['✘ Sin mapa declarativo de rutas, abre siempre la pantalla raíz'],
      },
    },
    {
      caption: 'Solución: declarar GoRouter con árbol de rutas URL reales y usar MaterialApp.router(routerConfig: router).',
      files: [{
        name: 'app_router.dart',
        code: "GoRouter(\n  initialLocation: '/catalogo',\n  routes: [\n    GoRoute(path: '/catalogo', builder: (_, _) => const CatalogoScreen()),\n  ],\n)",
      }],
      active: 'app_router.dart',
      output: {
        cmd: 'flutter test test/aurora_m4_router_test.dart',
        lines: ['✔ Ruta /catalogo montada mediante MaterialApp.router'],
      },
    },
  ],
};

export const FL04_PARAMETROS_SKU: LiveCodeConfig = {
  title: 'Flutter M4: parámetros tipados en URL (:sku) vs state.extra frágil',
  steps: [
    {
      caption: 'Error típico: pasar el Producto completo dentro de state.extra pierde los datos si el usuario recarga en web o abre deep link.',
      files: [{
        name: 'extra_fragil.dart',
        code: "// ✘ state.extra es null al recargar la página o abrir link externo\nfinal prod = state.extra as Producto;",
      }],
      active: 'extra_fragil.dart',
      output: {
        cmd: 'Recarga en navegador sobre /detalle',
        lines: ["TypeError: null: type 'Null' is not a subtype of type 'Producto'"],
      },
    },
    {
      caption: 'Solución: declarar path: "producto/:sku" y leer state.pathParameters["sku"] para reconstruir el detalle desde fuente segura.',
      files: [{
        name: 'app_router.dart',
        code: "GoRoute(\n  path: 'producto/:sku',\n  builder: (context, state) {\n    final sku = state.pathParameters['sku'] ?? '';\n    return _DetalleProductoScreen(sku: sku, productos: productos);\n  },\n)",
      }],
      active: 'app_router.dart',
      output: {
        cmd: "router.go('/catalogo/producto/CAF-001')",
        lines: ['✔ Detalle CAF-001 -> Café de Origen · CAF-001'],
      },
    },
  ],
};

export const FL04_STATEFUL_SHELL: LiveCodeConfig = {
  title: 'Flutter M4: pestañas persistentes sin perder estado con StatefulShellRoute',
  steps: [
    {
      caption: 'Error típico: cambiar entre Catálogo y Carrito con context.go() destruye el estado y scroll del Catálogo en cada cambio.',
      files: [{
        name: 'tab_destruida.dart',
        code: "// ✘ Al volver desde Carrito, el contador y scroll regresan a cero\nonTap: () => context.go('/carrito')",
      }],
      active: 'tab_destruida.dart',
      output: {
        cmd: 'Cambiar Catálogo (cantidad=2) -> Carrito -> Catálogo',
        lines: ['✘ Cantidad reiniciada a 1 al reconstruirse el árbol completo'],
      },
    },
    {
      caption: 'Solución: usar StatefulShellRoute.indexedStack con branches separados y shell.goBranch(i).',
      files: [{
        name: 'app_router.dart',
        code: "StatefulShellRoute.indexedStack(\n  builder: (context, state, shell) => _MarcoNavegacion(shell: shell),\n  branches: [\n    StatefulShellBranch(routes: [GoRoute(path: '/catalogo', /* ... */)]),\n    StatefulShellBranch(routes: [GoRoute(path: '/carrito', /* ... */)]),\n  ],\n)",
      }],
      active: 'app_router.dart',
      output: {
        cmd: 'flutter test test/aurora_m4_router_test.dart',
        lines: ['✔ M4: StatefulShellRoute conserva pestañas Catálogo y Carrito en IndexedStack'],
      },
    },
  ],
};

export const FL04_REDIRECT_GUARD: LiveCodeConfig = {
  title: 'Flutter M4: guardas de navegación (redirect) para rutas protegidas',
  steps: [
    {
      caption: 'Error típico: ocultar solo el botón del menú sin poner guarda redirect deja accesible /carrito escribiendo la URL.',
      files: [{
        name: 'sin_redirect.dart',
        code: "// ✘ Cualquiera entra a /carrito directamente por enlace sin iniciar sesión\nGoRoute(path: '/carrito', builder: (_, _) => const CarritoScreen())",
      }],
      active: 'sin_redirect.dart',
      output: {
        cmd: "router.go('/carrito') sin sesión",
        lines: ['✘ Pantalla privada mostrada sin usuario autenticado'],
      },
    },
    {
      caption: 'Solución: validar estaAutenticado() dentro de GoRouter.redirect, redirigir a /login o devolver null si tiene permiso.',
      files: [{
        name: 'app_router.dart',
        code: "redirect: (context, state) {\n  if (!estaAutenticado() && state.matchedLocation == '/carrito') {\n    return '/login';\n  }\n  // null deja continuar hacia la ruta solicitada originalmente\n  return null;\n}",
      }],
      active: 'app_router.dart',
      output: {
        cmd: 'flutter test test/aurora_m4_router_test.dart',
        lines: ['✔ Sin sesión -> /login | Tras login -> /carrito permitido'],
      },
    },
  ],
};
