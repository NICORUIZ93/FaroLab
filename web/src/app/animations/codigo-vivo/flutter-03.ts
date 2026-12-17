import { LiveCodeConfig } from './codigo-vivo-model';

export const FL03_STATEFUL_CICLO_VIDA: LiveCodeConfig = {
  title: 'Flutter M3: StatefulWidget, initState y liberación segura en dispose()',
  steps: [
    {
      caption: 'Error típico: crear TextEditingController sin liberarlo en dispose() deja listeners vivos y fuga de memoria al cerrar pantallas.',
      files: [{
        name: 'controller_sin_dispose.dart',
        code: "// ✘ Falta @override dispose(): el TextEditingController queda huérfano\nclass _FormState extends State<NuevoProductoScreen> {\n  final _skuCtrl = TextEditingController();\n}",
      }],
      active: 'controller_sin_dispose.dart',
      output: {
        cmd: 'Inspección de memoria al navegar atrás',
        lines: ['✘ Fuga de listeners activos cuando el usuario sale del formulario'],
      },
    },
    {
      caption: 'Solución: inicializar valores una sola vez en initState() y cerrar cada controlador antes de super.dispose().',
      files: [{
        name: 'nuevo_producto_screen.dart',
        code: "@override\nvoid dispose() {\n  // Libera recursos nativos antes de desmontar definitivamente el State\n  _skuCtrl.dispose();\n  _nombreCtrl.dispose();\n  _precioCtrl.dispose();\n  super.dispose();\n}",
      }],
      active: 'nuevo_producto_screen.dart',
      output: {
        cmd: 'flutter analyze',
        lines: ['Analyzing aurora_app... No issues found!'],
      },
    },
  ],
};

export const FL03_SELECTOR_SETSTATE: LiveCodeConfig = {
  title: 'Flutter M3: actualizar estado con setState y límites clamp(1, 10)',
  steps: [
    {
      caption: 'Error típico: mutar _cantidad++ fuera de setState() cambia la variable en memoria pero nunca redibuja la pantalla.',
      files: [{
        name: 'mutar_sin_setstate.dart',
        code: '// ✘ Flutter no sabe que _cantidad cambió porque nadie llamó setState()\nvoid _actualizar(int delta) {\n  _cantidad = (_cantidad + delta).clamp(1, 10);\n}',
      }],
      active: 'mutar_sin_setstate.dart',
      output: {
        cmd: 'Tap en botón +',
        lines: ['✘ La UI sigue mostrando "1" aunque _cantidad valga 2 en memoria'],
      },
    },
    {
      caption: 'Solución: validar rango, actualizar dentro de setState(() => ...) y notificar al padre tras redibujar.',
      files: [{
        name: 'selector_cantidad.dart',
        code: "void _actualizar(int delta) {\n  final nueva = (_cantidad + delta).clamp(1, 10);\n  if (nueva == _cantidad) return;\n  // Marca este widget como sucio para re-ejecutar build() en el siguiente frame\n  setState(() => _cantidad = nueva);\n  widget.alCambiar(_cantidad);\n}",
      }],
      active: 'selector_cantidad.dart',
      captura: '/capturas/flutter/m03/selector.png',
      output: {
        cmd: 'flutter test',
        lines: ['00:00 +3: M3: SelectorCantidad eleva estado y actualiza subtotal derivado'],
      },
    },
  ],
};

export const FL03_FORM_GLOBALKEY: LiveCodeConfig = {
  title: 'Flutter M3: Form, GlobalKey<FormState> y TextFormField validado',
  steps: [
    {
      caption: 'Error típico: guardar los campos directo sin validar permite enviar SKUs vacíos o precios negativos con crash en int.parse().',
      files: [{
        name: 'sin_validacion.dart',
        code: "// ✘ int.parse('') lanza FormatException cuando el usuario presiona Guardar vacío\nfinal centavos = int.parse(_precioCtrl.text);",
      }],
      active: 'sin_validacion.dart',
      output: {
        cmd: 'Tap en Guardar con formulario vacío',
        lines: ['Unhandled Exception: FormatException: Invalid number (at character 1)'],
      },
    },
    {
      caption: 'Solución: asociar GlobalKey<FormState> a Form y comprobar validate() antes de parsear los campos.',
      files: [{
        name: 'nuevo_producto_screen.dart',
        code: "void _enviar() {\n  // Ejecuta todos los validator() y muestra errores debajo de cada TextFormField\n  if (!(_formKey.currentState?.validate() ?? false)) return;\n  final producto = Producto(\n    sku: _skuCtrl.text.trim().toUpperCase(),\n    nombre: _nombreCtrl.text.trim(),\n    precioCentavos: int.parse(_precioCtrl.text.trim()),\n  );\n  widget.alGuardar(producto);\n}",
      }],
      active: 'nuevo_producto_screen.dart',
      captura: '/capturas/flutter/m03/form.png',
      output: {
        cmd: 'flutter test',
        lines: ['00:00 +4: M3: Form rechaza campos vacíos y guarda producto válido en el catálogo'],
      },
    },
  ],
};

export const FL03_LIFTING_STATE: LiveCodeConfig = {
  title: 'Flutter M3: Lifting State Up y valores derivados sin estado duplicado',
  steps: [
    {
      caption: 'Error típico: guardar una segunda variable mutable _total además de _unidades provoca desincronización al cambiar de producto.',
      files: [{
        name: 'estado_duplicado.dart',
        code: '// ✘ Al tocar otro producto en el catálogo, _total queda con el precio viejo\nint _unidades = 2;\nint _total = 2980;',
      }],
      active: 'estado_duplicado.dart',
      output: {
        cmd: 'Cambio de producto CAF-001 -> PAN-002',
        lines: ['✘ Muestra "Pan Masa Madre · Subtotal: $29.80" en vez de $17.00'],
      },
    },
    {
      caption: 'Solución: elevar solo _unidadesSeleccionadas al padre y derivar totalCentavos directamente dentro de build().',
      files: [{
        name: 'catalogo_screen.dart',
        code: "final activo = widget.productos[_indiceActivo];\n// Cálculo derivado puro: imposible desincronizar al cambiar producto o cantidad\nfinal totalCentavos = activo.precioCentavos * _unidadesSeleccionadas;\n// ...\nSelectorCantidad(alCambiar: (valor) => setState(() => _unidadesSeleccionadas = valor))",
      }],
      active: 'catalogo_screen.dart',
      output: {
        cmd: 'flutter test',
        lines: ['00:00 +5: All tests passed!'],
      },
    },
  ],
};
