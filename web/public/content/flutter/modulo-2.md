# Módulo 2: Widgets y Layout responsive: restricciones, Row/Column y ListView

> **Objetivo del módulo:** Dominar el algoritmo de layout de Flutter (**Constraints go down, Sizes go up**), crear el componente reutilizable `TarjetaProducto` sin `RenderFlex overflow`, renderizar catálogos con `ListView.builder` y adaptar la interfaz entre móvil y tablet con `LayoutBuilder`.

**Vienes de:** [Módulo 1: Dart orientado a objetos, async/await y tu primera pantalla Flutter](/curso/flutter/1).

**Sigues con:** [Módulo 3: Estado local e interacción: StatefulWidget, setState y formularios](/curso/flutter/3).

---

### Tema 1: La regla de oro del layout (`Constraints go down, Sizes go up`) y `Expanded` · Fundamentos · 45 min

#### Explicación

En CSS o HTML muchos tamaños se ajustan solos; en Flutter todo sigue una negociación estricta en tres pasos: **el padre pasa restricciones máximas hacia abajo (`BoxConstraints`), el hijo elige su tamaño dentro de ellas y el padre decide las coordenadas donde dibujarlo**.

Cuando colocas un texto largo dentro de un **`Row`** sin acotar su ancho, el texto exige su ancho completo y provoca la clásica franja amarilla y negra **`A RenderFlex overflowed`**. Envolver el bloque flexible en **`Expanded`** entrega exactamente el espacio sobrante.

#### Ejemplos

```animacion
fl02-constraints-expanded
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart TD
  P["Padre (ej. tarjeta 320px)"] -->|"1. Constraints go down (maxWidth=320)"| R["Row"]
  R -->|"2. Expanded cede resto tras avatar + precio"| E["Column (Text ellipsis)"]
  E -->|"3. Size goes up dentro del límite"| P
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `Expanded` | Fuerza a un hijo de `Row`/`Column` a usar solo el espacio sobrante | Un texto largo desborda la pantalla por la derecha (`RenderFlex overflow`) |
| `maxLines: 1` + `TextOverflow.ellipsis` | Trunca con `...` en lugar de crecer verticalmente sin límite | Nombres extensos deforman la altura uniforme de las tarjetas |
| `SizedBox` | Espaciado ligero y constante sin envoltorios extra | Usar `Container` vacío añade nodos y código innecesario |

**Fragmento clave dentro de `TarjetaProducto` (`Row` seguro en 320 px):**

```dart
Row(
  children: [
    const CircleAvatar(child: Icon(Icons.coffee)),
    const SizedBox(width: 12),
    // Expanded acota el ancho al sobrante entre avatar y precio evitando RenderFlex overflow
    Expanded(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(producto.nombre, maxLines: 1, overflow: TextOverflow.ellipsis),
          Text(producto.sku, style: Theme.of(context).textTheme.bodySmall),
        ],
      ),
    ),
    const SizedBox(width: 8),
    Text(precioFormateado),
  ],
)
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test
```

```salida
00:00 +1: M2: TarjetaProducto trunca nombres largos sin RenderFlex overflow
```

#### Comprueba que funciona

1. Confirma en la prueba unitaria de ancho estrecho (`320 px`) que `tester.takeException()` devuelve `null`.
2. **Rompe y comprueba · 2 min:** quita temporalmente `Expanded(...)` dejando el `Column` directo dentro del `Row` y ejecuta `flutter test` para provocar el fallo real `A RenderFlex overflowed on the right`.

---

### Tema 2: Tarjetas componibles con `Card`, `Row`, `Column` y `const` · Fundamentos · 40 min

#### Explicación

Mantener todo el marcado visual dentro de una sola pantalla hace que `build()` crezca a cientos de líneas difíciles de depurar. La práctica idiomática en Flutter es extraer piezas pequeñas como **`StatelessWidget`** independientes con **`super.key`** y constructor **`const`**.

Para que toda la tarjeta responda al toque con efecto Material e incluya callback opcional (`VoidCallback?`), combinamos **`Card`** con **`InkWell`**.

#### Ejemplos

```animacion
fl02-tarjeta-producto
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `super.key` | Identifica cada tarjeta si la lista se filtra o reordena | Flutter podría reutilizar estados equivocados al animar |
| `InkWell` | Da respuesta visual táctil respetando los bordes de la tarjeta | El usuario toca la tarjeta sin feedback ni acción |
| `Producto` en `models/producto.dart` | Comparte el mismo modelo inmutable entre catálogo y formulario | Duplicarías `sku`/`nombre`/`precioCentavos` en cada widget |

**Archivo completo en `Red de seguridad` — `lib/widgets/tarjeta_producto.dart`:**

<details>
<summary>Red de seguridad: lib/models/producto.dart y lib/widgets/tarjeta_producto.dart</summary>

```dart
class Producto {
  // Campos final permiten instancias const canónicas reutilizables en el árbol de widgets
  final String sku;
  final String nombre;
  final int precioCentavos;

  const Producto({
    required this.sku,
    required this.nombre,
    required this.precioCentavos,
  });

  // copyWith devuelve una nueva instancia para actualizar estado sin mutar objetos previos
  Producto copyWith({String? nombre, int? precioCentavos}) {
    return Producto(
      sku: sku,
      nombre: nombre ?? this.nombre,
      precioCentavos: precioCentavos ?? this.precioCentavos,
    );
  }
}
```

```dart
import 'package:material_ui/material_ui.dart';
import '../models/producto.dart';

class TarjetaProducto extends StatelessWidget {
  final Producto producto;
  final VoidCallback? alSeleccionar;

  // super.key preserva identidad del elemento al reordenar listas dinámicas
  const TarjetaProducto({
    super.key,
    required this.producto,
    this.alSeleccionar,
  });

  @override
  Widget build(BuildContext context) {
    final precioFormateado = '\$${(producto.precioCentavos / 100).toStringAsFixed(2)}';
    return Card(
      margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      child: InkWell(
        onTap: alSeleccionar,
        borderRadius: BorderRadius.circular(12),
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Row(
            children: [
              const CircleAvatar(child: Icon(Icons.coffee)),
              const SizedBox(width: 12),
              // Expanded limita el ancho del texto al espacio sobrante para evitar RenderFlex overflow
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      producto.nombre,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    Text(
                      producto.sku,
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Text(
                precioFormateado,
                style: Theme.of(context)
                    .textTheme
                    .titleMedium
                    ?.copyWith(fontWeight: FontWeight.bold),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
```

</details>

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter analyze
```

```salida
Analyzing aurora_app...
No issues found! (ran in 3.5s)
```

#### Comprueba que funciona

1. Crea `lib/models/producto.dart` y `lib/widgets/tarjeta_producto.dart` en `aurora_app`.
2. Ejecuta `flutter analyze` y confirma `No issues found!`.
3. **Rompe y comprueba · 2 min:** cambia `borderRadius: BorderRadius.circular(12)` o quita `const` en `CircleAvatar` y verifica cómo `flutter analyze` sugiere mantener constructores `const`.

---

### Tema 3: Listas de alto rendimiento con `ListView.builder` (render perezoso) · Fundamentos · 45 min

#### Explicación

Construir un `Column` dentro de `SingleChildScrollView` instancia de golpe cada producto aunque haya miles fuera de la pantalla, disparando memoria y tiempo de arranque.

**`ListView.builder`** construye bajo demanda únicamente los elementos visibles en el viewport actual (más un pequeño colchón de scroll), manteniendo 60 FPS tanto con 3 productos como con 10.000. Al ir dentro de una `Column`, necesita **`Expanded`** para recibir una altura finita.

#### Ejemplos

```animacion
fl02-listview-builder
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `ListView.builder` | Instancia tarjetas perezosamente según desplazamiento | Construye toda la lista en memoria al abrir la pantalla |
| `Expanded` envolviendo la lista | Entrega altura acotada cuando comparte pantalla con una barra inferior | `Column` + `ListView` lanza `Vertical viewport was given unbounded height` |
| `itemCount` | Indica a Flutter exactamente cuándo termina el scroll | Si falta, `itemBuilder` intentaría leer índices fuera de rango |

**Uso dentro de `lib/screens/catalogo_screen.dart`:**

```dart
// Expanded da altura finita al ListView dentro de una Column con pie fijo
Expanded(
  // ListView.builder solo construye tarjetas visibles en pantalla (render perezoso)
  child: ListView.builder(
    padding: const EdgeInsets.symmetric(vertical: 8),
    itemCount: widget.productos.length,
    itemBuilder: (_, i) => TarjetaProducto(
      producto: widget.productos[i],
      alSeleccionar: () => setState(() => _indiceActivo = i),
    ),
  ),
)
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test --plain-name "AuroraApp renderiza"
```

```salida
00:00 +0: M1: AuroraApp renderiza MaterialApp, AppBar y catálogo inicial
```

[Laboratorio visual interactivo: Árbol de Widgets y Layout Row/Column en vivo](/visuals/temas/flutter/widgets-estado-layout.html)

#### Comprueba que funciona

1. Verifica que la lista inicial carga `CAF-001` dentro de `ListView.builder`.
2. **Rompe y comprueba · 2 min:** quita `Expanded` alrededor de `LayoutBuilder` en `CatalogoScreen` y corre `flutter test` para observar `Vertical viewport was given unbounded height`.

---

### Tema 4: Diseño adaptativo con `LayoutBuilder` (móvil 390 px vs tablet 900 px) · Aplicación · 45 min

#### Explicación

En un teléfono de `390 px`, una sola columna se lee cómoda; en una tablet o navegador de `900 px`, ver tarjetas anchísimas de lado a lado desperdicia pantalla.

**`LayoutBuilder`** consulta **`constraints.maxWidth`** del contenedor padre real (no toda la ventana global) y alterna automáticamente entre **`ListView.builder`** (`< 700 px`) y **`GridView.builder`** de `2` columnas (`>= 700 px`).

#### Ejemplos

```animacion
fl02-layout-builder
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `LayoutBuilder` | Mide el espacio disponible real para el widget, incluso dividido | Usar `MediaQuery` global falla si el widget vive en un panel lateral |
| `constraints.maxWidth >= 700` | Umbral claro para cambiar entre 1 columna y cuadrícula | Muestra diseño móvil estirado en tablet/web |
| `mainAxisExtent: 92` | Fija altura exacta de cada celda del `GridView` sin distorsión | Relación de aspecto variable haría tarjetas altísimas en monitores grandes |

**Fragmento adaptativo de `CatalogoScreen`:**

```dart
LayoutBuilder(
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
    return ListView.builder(
      padding: const EdgeInsets.symmetric(vertical: 8),
      itemCount: widget.productos.length,
      itemBuilder: (_, i) => TarjetaProducto(
        producto: widget.productos[i],
        alSeleccionar: () => setState(() => _indiceActivo = i),
      ),
    );
  },
)
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test --plain-name "LayoutBuilder"
```

```salida
00:00 +1: M2: LayoutBuilder cambia de ListView en 390px a GridView en 900px
```

#### Comprueba que funciona

1. Ejecuta la prueba de `LayoutBuilder` simulando `390x800` y `900x800` y verifica que cambia entre `ListView` y `GridView`.
2. **Prueba en caliente · 2 min:** arranca `flutter run -d chrome`, abre Chrome DevTools y arrastra el ancho de la vista entre `412 px` (lista móvil) y `960 px` (grilla tablet) para ver `LayoutBuilder` reorganizar las columnas al instante.
3. **Rompe y comprueba · 2 min:** sube el umbral de `700` a `1200` y verifica en `flutter test` que la prueba de tablet a `900 px` detecta la falta del `GridView`.

![Captura real en ancho móvil 412 px usando ListView.builder](./figures/01-aurora-catalogo-movil.png)

![Captura real en ancho tablet 960 px usando GridView.builder de dos columnas](./figures/02-aurora-catalogo-tablet.png)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fl2-rowcolumn
pregunta: Para acomodar widgets en una COLUMNA (uno debajo de otro), ¿qué widget usas?
texto: Column
pista: Row es en fila; Column en columna.
paso: Row coloca en horizontal.
paso: Column los apila en vertical.
```

```practica
id: fl2-listview
pregunta: Para una lista larga y desplazable que solo construye lo visible, ¿qué usas?
opciones:
- Column con muchos hijos
- [x] ListView (builder), que construye los elementos bajo demanda
- Row
- Container
pista: Column no hace scroll ni recicla.
paso: Una Column con miles de hijos los construye todos y satura.
paso: ListView.builder crea solo los visibles y recicla al desplazar.
```
