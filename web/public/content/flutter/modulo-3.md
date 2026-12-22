# Módulo 3: Estado local e interacción: StatefulWidget, setState y formularios

> **Objetivo del módulo:** Dar vida a `aurora_app` gestionando ciclo de vida (`initState` y `dispose`), actualizar contadores sin romper el rendimiento mediante `setState`, validar altas reales con `Form` + `GlobalKey<FormState>` y elevar estado (*Lifting State Up*) manteniendo totales derivados sin duplicación.

**Vienes de:** [Módulo 2: Widgets y Layout responsive: restricciones, Row/Column y ListView](/curso/flutter/2).

**Sigues con:** [Módulo 4: Navegación moderna con Navigator y `go_router`](/curso/flutter/4).

---

### Tema 1: `StatelessWidget` vs `StatefulWidget` y ciclo de vida (`initState` / `dispose`) · Aplicación · 40 min

#### Explicación

Un `StatelessWidget` solo dibuja lo que recibe por constructor. Cuando un componente necesita recordar un contador propio o controlar campos de texto, usamos **`StatefulWidget`**, cuya lógica mutable vive en su clase compañera **`State<T>`**.

Todo recurso creado dentro de `State` (como `TextEditingController`, `FocusNode` o `ScrollController`) se prepara en **`initState()`** y **debe cerrarse en `dispose()`** para evitar fugas de memoria al abandonar la pantalla.

#### Ejemplos

```animacion
fl03-stateful-ciclo-vida
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Init["initState() · 1 vez"] --> Build["build() · cada setState"]
  Build -->|"Cambio usuario"| Build
  Build -->|"Sale de pantalla"| Disp["dispose() · libera controllers"]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `initState()` | Inicializa valores dependientes de `widget` una sola vez | Reinicializar dentro de `build()` borraría ediciones en cada repintado |
| `dispose()` | Libera controladores nativos y listeners al cerrar el widget | Fugas de memoria y listeners disparándose tras desmontar la vista |
| `super.dispose()` al final | Completa la limpieza de la clase base `State` tras limpiar tus campos | Advertencias o aserciones en tiempo de prueba al desmontar |

**Ciclo de vida real en `SelectorCantidad` y `NuevoProductoScreen`:**

```dart
class _SelectorCantidadState extends State<SelectorCantidad> {
  late int _cantidad;

  @override
  void initState() {
    super.initState();
    // initState lee widget.inicial una sola vez antes del primer build
    _cantidad = widget.inicial;
  }

  @override
  void dispose() {
    // En formularios con TextEditingController se liberan antes de super.dispose()
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Text('$_cantidad');
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter analyze
```

```salida
Analyzing aurora_app...
No issues found! (ran in 3.5s)
```

#### Comprueba que funciona

1. Verifica que todos los `TextEditingController` de `NuevoProductoScreen` se cierran dentro de `dispose()`.
2. **Rompe y comprueba · 2 min:** asigna `_cantidad = widget.inicial;` directamente al inicio de `build()` en lugar de `initState()` y comprueba que al incrementar siempre vuelve al valor inicial.

---

### Tema 2: Interacción con `setState` en `SelectorCantidad` y prueba con `WidgetTester` · Aplicación · 45 min

#### Explicación

Un fallo clásico al empezar con Flutter es cambiar `_cantidad++` fuera de **`setState(...)`**: la variable cambia en memoria pero la pantalla nunca se entera. **`setState`** es el aviso explícito que agenda la re-ejecución de `build()` únicamente en ese subárbol.

Para probar interacciones sin abrir emuladores lentos usamos **`WidgetTester`**: simula toques reales (`tester.tap`) y avanza cuadros (`tester.pump`).

#### Ejemplos

```animacion
fl03-selector-setstate
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `.clamp(1, 10)` | Acota unidades en un paso evitando cero o desbordes | Tendrías `if` separados susceptibles a olvidos en `-1` o `+1` |
| `setState(() => ...)` | Marca el widget como sucio para repintar solo su subárbol | El número mostrado en pantalla queda congelado aunque cambie `_cantidad` |
| `tooltip: 'Aumentar'` | Aporta accesibilidad en lectores de pantalla y selectores limpios en tests | Tests ambiguos cuando existen varios `Icons.add` en la misma vista |

**Archivo completo en `Red de seguridad` — `lib/widgets/selector_cantidad.dart`:**

<details>
<summary>Red de seguridad: lib/widgets/selector_cantidad.dart</summary>

```dart
import 'package:material_ui/material_ui.dart';

class SelectorCantidad extends StatefulWidget {
  // Callback hacia el padre (Lifting State Up) para que el resumen calcule el total real
  final ValueChanged<int> alCambiar;
  final int inicial;

  const SelectorCantidad({
    super.key,
    required this.alCambiar,
    this.inicial = 1,
  });

  @override
  State<SelectorCantidad> createState() => _SelectorCantidadState();
}

class _SelectorCantidadState extends State<SelectorCantidad> {
  late int _cantidad;

  @override
  void initState() {
    super.initState();
    // initState lee widget.inicial una sola vez antes del primer build
    _cantidad = widget.inicial;
  }

  void _actualizar(int delta) {
    final nueva = (_cantidad + delta).clamp(1, 10);
    if (nueva == _cantidad) return;
    // setState notifica a Flutter que solo este subárbol requiere reconstrucción
    setState(() => _cantidad = nueva);
    widget.alCambiar(_cantidad);
  }

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        IconButton(
          tooltip: 'Disminuir',
          onPressed: _cantidad > 1 ? () => _actualizar(-1) : null,
          icon: const Icon(Icons.remove),
        ),
        Text('$_cantidad', style: Theme.of(context).textTheme.titleMedium),
        IconButton(
          tooltip: 'Aumentar',
          onPressed: _cantidad < 10 ? () => _actualizar(1) : null,
          icon: const Icon(Icons.add),
        ),
      ],
    );
  }
}
```

</details>

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test --plain-name "SelectorCantidad"
```

```salida
00:00 +1: M3: SelectorCantidad eleva estado y actualiza subtotal derivado
```

#### Comprueba que funciona

1. Crea `lib/widgets/selector_cantidad.dart` y ejecuta `flutter test --plain-name "SelectorCantidad"`.
2. **Rompe y comprueba · 2 min:** modifica `_actualizar` para asignar `_cantidad = nueva;` fuera de `setState(...)` y verifica que el test falla porque el texto `2` nunca aparece en pantalla.

---

### Tema 3: Formularios reales con `Form`, `GlobalKey<FormState>` y `TextFormField` · Aplicación · 50 min

#### Explicación

Leer campos de entrada y convertir precios con `int.parse` sin validar antes termina en `FormatException` en cuanto alguien pulsa *Guardar* con datos vacíos. El widget **`Form`** coordina todos sus hijos **`TextFormField`** mediante una única **`GlobalKey<FormState>`**.

Al llamar `_formKey.currentState?.validate()`, Flutter ejecuta cada función `validator` al mismo tiempo y dibuja mensajes de error rojos debajo de cada caja inválida sin escribir lógica manual de errores.

#### Ejemplos

```animacion
fl03-form-globalkey
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `GlobalKey<FormState>` | Permite disparar validación conjunta desde el botón Guardar | Tendrías que validar manualmente cada controlador uno por uno |
| `TextFormField(validator: ...)` | Muestra feedback visual automático bajo el campo inválido | Aceptaría SKU vacío o precios negativos hasta fallar al parsear |
| `int.tryParse` en el validador | Verifica enteros sin lanzar excepción en letras vacías o texto | `int.parse` rompería la UI en medio de la validación |

**Archivo completo en `Red de seguridad` — `lib/screens/nuevo_producto_screen.dart`:**

<details>
<summary>Red de seguridad: lib/screens/nuevo_producto_screen.dart</summary>

```dart
import 'package:material_ui/material_ui.dart';
import '../models/producto.dart';

class NuevoProductoScreen extends StatefulWidget {
  final ValueChanged<Producto> alGuardar;

  const NuevoProductoScreen({super.key, required this.alGuardar});

  @override
  State<NuevoProductoScreen> createState() => _NuevoProductoScreenState();
}

class _NuevoProductoScreenState extends State<NuevoProductoScreen> {
  // GlobalKey permite validar todos los TextFormField de una sola vez
  final _formKey = GlobalKey<FormState>();
  final _skuCtrl = TextEditingController();
  final _nombreCtrl = TextEditingController();
  final _precioCtrl = TextEditingController();

  @override
  void dispose() {
    // Liberar controladores en dispose evita fugas de memoria y listeners colgados
    _skuCtrl.dispose();
    _nombreCtrl.dispose();
    _precioCtrl.dispose();
    super.dispose();
  }

  void _enviar() {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    final producto = Producto(
      sku: _skuCtrl.text.trim().toUpperCase(),
      nombre: _nombreCtrl.text.trim(),
      precioCentavos: int.parse(_precioCtrl.text.trim()),
    );
    widget.alGuardar(producto);
  }

  @override
  Widget build(BuildContext context) {
    return Form(
      key: _formKey,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          TextFormField(
            controller: _skuCtrl,
            decoration: const InputDecoration(labelText: 'SKU (ej. CAF-004)'),
            validator: (v) =>
                (v == null || v.trim().length < 3) ? 'Mínimo 3 caracteres' : null,
          ),
          const SizedBox(height: 12),
          TextFormField(
            controller: _nombreCtrl,
            decoration: const InputDecoration(labelText: 'Nombre del producto'),
            validator: (v) =>
                (v == null || v.trim().isEmpty) ? 'El nombre es obligatorio' : null,
          ),
          const SizedBox(height: 12),
          TextFormField(
            controller: _precioCtrl,
            decoration: const InputDecoration(labelText: 'Precio en centavos'),
            keyboardType: TextInputType.number,
            validator: (v) {
              final centavos = int.tryParse(v ?? '');
              return (centavos == null || centavos <= 0)
                  ? 'Ingresa centavos > 0'
                  : null;
            },
          ),
          const SizedBox(height: 20),
          FilledButton(
            onPressed: _enviar,
            child: const Text('Guardar producto'),
          ),
        ],
      ),
    );
  }
}
```

</details>

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test --plain-name "Form rechaza"
```

```salida
00:00 +1: M3: Form rechaza campos vacíos y guarda producto válido en el catálogo
```

#### Comprueba que funciona

1. Ejecuta el test de formulario y comprueba que campos vacíos muestran `Mínimo 3 caracteres` y `El nombre es obligatorio`, y luego guarda `CHO-004`.
2. **Rompe y comprueba · 2 min:** comenta la línea `if (!(_formKey.currentState?.validate() ?? false)) return;` en `_enviar()` y observa `FormatException` al pulsar guardar sin texto.

---

### Tema 4: Elevar estado (*Lifting State Up*) y valores derivados sin estado duplicado · Aplicación · 40 min

#### Explicación

Cuando el contador está dentro de `SelectorCantidad` pero el subtotal debe actualizarse en la barra inferior de `CatalogoScreen`, ambos componentes necesitan compartir información. En lugar de duplicar contadores o totales en dos sitios, aplicamos **Lifting State Up**: el hijo emite **`alCambiar(valor)`** hacia el padre.

Aún más importante: **`totalCentavos` nunca se guarda como campo mutable**; se calcula al vuelo dentro de `build()` (`activo.precioCentavos * _unidadesSeleccionadas`) haciendo imposible cualquier desincronización al cambiar de producto.

#### Ejemplos

```animacion
fl03-lifting-state
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `_unidadesSeleccionadas` en `CatalogoScreen` | Única fuente de verdad compartida con el resumen | El subtotal quedaría ciego a los taps sobre `+` y `-` |
| `totalCentavos = precio * _unidades` | Dato derivado puro calculado en `build()` | Guardar un `_total` aparte se desincroniza al tocar otro producto |
| Test integral `aurora_m1_m3_test.dart` | Verifica M1, M2 y M3 completos en segundos con SDK real | Cambios futuros romperían overflow, LayoutBuilder o Form sin aviso |

<details>
<summary>Red de seguridad: lib/screens/catalogo_screen.dart, lib/main.dart y test/aurora_m1_m3_test.dart completos</summary>

```dart
import 'package:material_ui/material_ui.dart';
import '../models/producto.dart';
import '../widgets/selector_cantidad.dart';
import '../widgets/tarjeta_producto.dart';

class CatalogoScreen extends StatefulWidget {
  final List<Producto> productos;
  final void Function(Producto nuevo)? alAgregarProducto;

  const CatalogoScreen({
    super.key,
    required this.productos,
    this.alAgregarProducto,
  });

  @override
  State<CatalogoScreen> createState() => _CatalogoScreenState();
}

class _CatalogoScreenState extends State<CatalogoScreen> {
  int _unidadesSeleccionadas = 1;
  int _indiceActivo = 0;

  @override
  Widget build(BuildContext context) {
    final activo = widget.productos[_indiceActivo];
    // Valor derivado directamente de estado existente; evita duplicar una variable _total
    final totalCentavos = activo.precioCentavos * _unidadesSeleccionadas;

    return Column(
      children: [
        // LayoutBuilder consulta el ancho real del contenedor, no toda la ventana
        Expanded(
          child: LayoutBuilder(
            builder: (context, constraints) {
              final esPantallaAncha = constraints.maxWidth >= 700;
              if (esPantallaAncha) {
                // GridView.builder renderiza solo tarjetas visibles en tablet/escritorio
                return GridView.builder(
                  padding: const EdgeInsets.all(8),
                  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: 2,
                    mainAxisExtent: 92,
                  ),
                  itemCount: widget.productos.length,
                  itemBuilder: (_, i) => TarjetaProducto(
                    producto: widget.productos[i],
                    alSeleccionar: () => setState(() => _indiceActivo = i),
                  ),
                );
              }
              // ListView.builder crea widgets bajo demanda al hacer scroll en móvil
              return ListView.builder(
                padding: const EdgeInsets.symmetric(vertical: 8),
                itemCount: widget.productos.length,
                itemBuilder: (_, i) => TarjetaProducto(
                  producto: widget.productos[i],
                  alSeleccionar: () => setState(() => _indiceActivo = i),
                ),
              );
            },
          ),
        ),
        Material(
          elevation: 4,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    '${activo.nombre} · Subtotal: \$${(totalCentavos / 100).toStringAsFixed(2)}',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
                SelectorCantidad(
                  alCambiar: (valor) => setState(() => _unidadesSeleccionadas = valor),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
```

```dart
import 'package:material_ui/material_ui.dart';
import 'models/producto.dart';
import 'screens/catalogo_screen.dart';
import 'screens/nuevo_producto_screen.dart';

void main() {
  // runApp infla el widget raíz dentro de MaterialApp con soporte Material 3
  runApp(const AuroraApp());
}

class AuroraApp extends StatefulWidget {
  const AuroraApp({super.key});

  @override
  State<AuroraApp> createState() => _AuroraAppState();
}

class _AuroraAppState extends State<AuroraApp> {
  final List<Producto> _productos = [
    const Producto(sku: 'CAF-001', nombre: 'Café de Origen Molido', precioCentavos: 1490),
    const Producto(sku: 'PAN-002', nombre: 'Pan Artesanal de Masa Madre', precioCentavos: 850),
    const Producto(sku: 'TEE-003', nombre: 'Té Verde Matcha Ceremonial', precioCentavos: 1120),
  ];

  bool _mostrandoFormulario = false;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Tienda Aurora',
      theme: ThemeData(colorSchemeSeed: Colors.indigo, useMaterial3: true),
      home: Scaffold(
        appBar: AppBar(
          title: const Text('Tienda Aurora'),
          actions: [
            IconButton(
              tooltip: _mostrandoFormulario ? 'Ver catálogo' : 'Nuevo producto',
              icon: Icon(_mostrandoFormulario ? Icons.list : Icons.add),
              onPressed: () => setState(() => _mostrandoFormulario = !_mostrandoFormulario),
            ),
          ],
        ),
        body: _mostrandoFormulario
            ? NuevoProductoScreen(
                alGuardar: (nuevo) => setState(() {
                  _productos.add(nuevo);
                  _mostrandoFormulario = false;
                }),
              )
            : CatalogoScreen(productos: _productos),
      ),
    );
  }
}
```

```dart
import 'package:aurora_app/main.dart';
import 'package:aurora_app/models/producto.dart';
import 'package:aurora_app/screens/catalogo_screen.dart';
import 'package:aurora_app/screens/nuevo_producto_screen.dart';
import 'package:aurora_app/widgets/tarjeta_producto.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  testWidgets('M1: AuroraApp renderiza MaterialApp, AppBar y catálogo inicial', (tester) async {
    await tester.pumpWidget(const AuroraApp());
    expect(find.text('Tienda Aurora'), findsOneWidget);
    expect(find.text('CAF-001'), findsOneWidget);
  });

  testWidgets('M2: TarjetaProducto trunca nombres largos sin RenderFlex overflow', (tester) async {
    const largo = Producto(
      sku: 'CAF-999',
      nombre: 'Café Especial Edición Limitada Tostión Media Bolsa Familiar Extra Grande',
      precioCentavos: 2490,
    );
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: SizedBox(width: 320, child: TarjetaProducto(producto: largo)),
        ),
      ),
    );
    expect(tester.takeException(), isNull);
    expect(find.text('\$24.90'), findsOneWidget);
  });

  testWidgets('M2: LayoutBuilder cambia de ListView en 390px a GridView en 900px', (tester) async {
    const items = [
      Producto(sku: 'A-1', nombre: 'Producto A', precioCentavos: 500),
      Producto(sku: 'B-2', nombre: 'Producto B', precioCentavos: 900),
    ];

    // Vista móvil estrecha (< 700px) -> ListView.builder
    tester.view.physicalSize = const Size(390, 800);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);

    await tester.pumpWidget(const MaterialApp(home: Scaffold(body: CatalogoScreen(productos: items))));
    expect(find.byType(ListView), findsOneWidget);
    expect(find.byType(GridView), findsNothing);

    // Vista tablet ancha (>= 700px) -> GridView.builder
    tester.view.physicalSize = const Size(900, 800);
    await tester.pump();
    expect(find.byType(GridView), findsOneWidget);
  });

  testWidgets('M3: SelectorCantidad eleva estado y actualiza subtotal derivado', (tester) async {
    await tester.pumpWidget(const AuroraApp());
    expect(find.textContaining('Subtotal: \$14.90'), findsOneWidget);

    await tester.tap(find.byTooltip('Aumentar'));
    await tester.pump();

    expect(find.text('2'), findsOneWidget);
    expect(find.textContaining('Subtotal: \$29.80'), findsOneWidget);
  });

  testWidgets('M3: Form rechaza campos vacíos y guarda producto válido en el catálogo', (tester) async {
    await tester.pumpWidget(const AuroraApp());

    await tester.tap(find.byTooltip('Nuevo producto'));
    await tester.pump();

    await tester.tap(find.text('Guardar producto'));
    await tester.pump();
    expect(find.text('Mínimo 3 caracteres'), findsOneWidget);
    expect(find.text('El nombre es obligatorio'), findsOneWidget);

    final campos = find.byType(TextFormField);
    await tester.enterText(campos.at(0), 'CHO-004');
    await tester.enterText(campos.at(1), 'Chocolate Oscuro 70%');
    await tester.enterText(campos.at(2), '990');
    await tester.tap(find.text('Guardar producto'));
    await tester.pump();

    expect(find.byType(NuevoProductoScreen), findsNothing);
    expect(find.text('Chocolate Oscuro 70%'), findsOneWidget);
  });
}
```

</details>

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter analyze && flutter test
```

```salida
Analyzing aurora_app...
No issues found! (ran in 3.5s)
00:00 +0: loading test/aurora_m1_m3_test.dart
00:00 +0: M1: AuroraApp renderiza MaterialApp, AppBar y catálogo inicial
00:00 +1: M2: TarjetaProducto trunca nombres largos sin RenderFlex overflow
00:00 +2: M2: LayoutBuilder cambia de ListView en 390px a GridView en 900px
00:00 +3: M3: SelectorCantidad eleva estado y actualiza subtotal derivado
00:00 +4: M3: Form rechaza campos vacíos y guarda producto válido en el catálogo
00:00 +5: All tests passed!
```

[Laboratorio visual interactivo: Prueba MainAxisAlignment y composición Flutter](/visuals/temas/flutter/widgets-estado-layout.html)

#### Comprueba que funciona

1. Ejecuta `flutter analyze && flutter test` y confirma `No issues found!` y `00:00 +5: All tests passed!`.
2. **Prueba en caliente · 2 min:** arranca `flutter run -d chrome`, pulsa `+` en la barra inferior varias veces, abre `+ Nuevo producto`, intenta guardar vacío para ver las validaciones rojas en pantalla y luego agrega un producto real.
3. **Rompe y comprueba · 2 min:** pasa una función vacía `alCambiar: (_) {}` en `SelectorCantidad` dentro de `CatalogoScreen` y verifica que al tocar `+` el contador cambia a `2` pero `Subtotal: $14.90` deja de actualizarse.

![Captura real del formulario NuevoProductoScreen renderizado en Flutter Material 3](./figures/03-aurora-formulario-nuevo.png)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fl3-setstate
pregunta: En un StatefulWidget, ¿qué método avisa a Flutter de que el estado cambió para repintar?
texto: setState
texto: setState()
pista: Envuelve el cambio de estado.
paso: Cambiar una variable sin avisar no repinta la UI.
paso: setState(() => ...) marca el widget para reconstruirse.
```

```practica
id: fl3-stateless
pregunta: ¿Cuándo basta un StatelessWidget en vez de uno con estado?
opciones:
- Nunca
- [x] Cuando el widget solo depende de sus datos de entrada y no cambia por sí mismo
- Cuando tiene animaciones
- Cuando maneja formularios
pista: Sin estado interno que cambie.
paso: Si el widget solo pinta lo que recibe, no necesita estado.
paso: StatelessWidget basta; si cambia por interacción, va Stateful.
```
