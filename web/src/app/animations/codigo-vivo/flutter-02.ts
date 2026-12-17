import { LiveCodeConfig } from './codigo-vivo-model';

export const FL02_CONSTRAINTS_EXPANDED: LiveCodeConfig = {
  title: 'Flutter M2: Constraints go down, Sizes go up y cómo evitar RenderFlex overflow',
  steps: [
    {
      caption: 'Error típico: poner un Text largo directo en un Row sin Expanded provoca franja amarilla/negra de RenderFlex overflowed.',
      files: [{
        name: 'row_overflow.dart',
        code: "// ✘ Text pide todo su ancho natural y rebasa los 320 px de la tarjeta\nRow(children: [\n  const CircleAvatar(child: Icon(Icons.coffee)),\n  Text(producto.nombre),\n  Text('\$24.90'),\n])",
      }],
      active: 'row_overflow.dart',
      output: {
        cmd: 'flutter test (ancho 320px)',
        lines: ['══╡ EXCEPTION: A RenderFlex overflowed by 184 pixels on the right.'],
      },
    },
    {
      caption: 'Solución: envolver el Column del texto con Expanded y fijar maxLines + TextOverflow.ellipsis para ceder el espacio exacto.',
      files: [{
        name: 'tarjeta_producto.dart',
        code: "Row(children: [\n  const CircleAvatar(child: Icon(Icons.coffee)),\n  const SizedBox(width: 12),\n  // Expanded acota el Column al ancho restante tras el avatar y el precio\n  Expanded(\n    child: Text(producto.nombre, maxLines: 1, overflow: TextOverflow.ellipsis),\n  ),\n  Text(precioFormateado),\n])",
      }],
      active: 'tarjeta_producto.dart',
      output: {
        cmd: 'flutter test',
        lines: ['00:00 +1: M2: TarjetaProducto trunca nombres largos sin RenderFlex overflow'],
      },
    },
  ],
};

export const FL02_TARJETA_PRODUCTO: LiveCodeConfig = {
  title: 'Flutter M2: TarjetaProducto componible con Card, InkWell y const',
  steps: [
    {
      caption: 'Error típico: anidar Container dentro de Container con código duplicado en la pantalla principal hace ilegible el build().',
      files: [{
        name: 'pantalla_monolitica.dart',
        code: '// ✘ Todo el layout pegado dentro del ListView sin widget reutilizable ni feedback táctil\nContainer(padding: EdgeInsets.all(14), child: Row(children: [/* 40 líneas */]))',
      }],
      active: 'pantalla_monolitica.dart',
      output: {
        cmd: 'Revisión de mantenibilidad',
        lines: ['✘ Widget acoplado; sin super.key ni InkWell accesible'],
      },
    },
    {
      caption: 'Solución: extraer TarjetaProducto con StatelessWidget, super.key, constructor const e InkWell con borde redondeado.',
      files: [{
        name: 'tarjeta_producto.dart',
        code: "class TarjetaProducto extends StatelessWidget {\n  final Producto producto;\n  final VoidCallback? alSeleccionar;\n  const TarjetaProducto({super.key, required this.producto, this.alSeleccionar});\n  @override\n  Widget build(BuildContext context) => Card(\n    child: InkWell(onTap: alSeleccionar, borderRadius: BorderRadius.circular(12), child: /* Row */ const SizedBox()),\n  );\n}",
      }],
      active: 'tarjeta_producto.dart',
      captura: '/capturas/flutter/m02/tarjeta.png',
      output: {
        cmd: 'flutter analyze',
        lines: ['Analyzing aurora_app... No issues found!'],
      },
    },
  ],
};

export const FL02_LISTVIEW_BUILDER: LiveCodeConfig = {
  title: 'Flutter M2: ListView.builder perezoso frente a Column + SingleChildScrollView',
  steps: [
    {
      caption: 'Error típico: usar Column con miles de hijos o olvidar Expanded alrededor de un ListView dentro de Column.',
      files: [{
        name: 'lista_sin_cota.dart',
        code: "// ✘ ListView dentro de Column sin altura finita falla al calcular viewport\nColumn(children: [\n  ListView(children: productos.map((p) => TarjetaProducto(producto: p)).toList()),\n])",
      }],
      active: 'lista_sin_cota.dart',
      output: {
        cmd: 'flutter test',
        lines: ['══╡ Vertical viewport was given unbounded height.'],
      },
    },
    {
      caption: 'Solución: envolver en Expanded y usar ListView.builder para construir únicamente las tarjetas visibles en pantalla.',
      files: [{
        name: 'catalogo_screen.dart',
        code: "Expanded(\n  // itemBuilder solo instancia los elementos visibles en el viewport actual\n  child: ListView.builder(\n    itemCount: widget.productos.length,\n    itemBuilder: (_, i) => TarjetaProducto(producto: widget.productos[i]),\n  ),\n)",
      }],
      active: 'catalogo_screen.dart',
      captura: '/capturas/flutter/m02/lista.png',
      output: {
        cmd: 'flutter test',
        lines: ['✔ Render perezoso a 60 FPS independientemente del largo del catálogo'],
      },
    },
  ],
};

export const FL02_LAYOUT_BUILDER: LiveCodeConfig = {
  title: 'Flutter M2: LayoutBuilder responsive (móvil 390 px vs tablet 900 px)',
  steps: [
    {
      caption: 'Error típico: fijar una sola columna desperdicia espacio en tablet/web o hardcodear 3 columnas rompe teléfonos estrechos.',
      files: [{
        name: 'layout_rigido.dart',
        code: '// ✘ Siempre 3 columnas incluso en teléfonos de 320 px\nGridView.count(crossAxisCount: 3, children: tarjetas)',
      }],
      active: 'layout_rigido.dart',
      output: {
        cmd: 'Simulación móvil 390x800',
        lines: ['✘ Tarjetas comprimidas a ~115 px con texto ilegible'],
      },
    },
    {
      caption: 'Solución: inspeccionar constraints.maxWidth en LayoutBuilder para elegir ListView (< 700 px) o GridView de 2 columnas (>= 700 px).',
      files: [{
        name: 'catalogo_screen.dart',
        code: "LayoutBuilder(builder: (context, constraints) {\n  if (constraints.maxWidth >= 700) {\n    return GridView.builder(\n      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 2, mainAxisExtent: 92),\n      itemCount: widget.productos.length,\n      itemBuilder: (_, i) => TarjetaProducto(producto: widget.productos[i]),\n    );\n  }\n  return ListView.builder(itemCount: widget.productos.length, itemBuilder: (_, i) => TarjetaProducto(producto: widget.productos[i]));\n})",
      }],
      active: 'catalogo_screen.dart',
      captura: '/capturas/flutter/m02/grid.png',
      output: {
        cmd: 'flutter test',
        lines: ['00:00 +2: M2: LayoutBuilder cambia de ListView en 390px a GridView en 900px'],
      },
    },
  ],
};
