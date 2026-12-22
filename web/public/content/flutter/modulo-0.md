# Módulo 0: Tus primeros pasos en Dart: hablar con la computadora desde cero

**Sigues con:** [Módulo 1: Dart orientado a objetos, async/await y tu primera pantalla Flutter](/curso/flutter/1).

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#flutter)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este curso usa **Flutter (Dart)**. Escribes el código en **VS Code** o **Android Studio**, en archivos `.dart`, y corres la app con `flutter run`. Lo que debes instalar está más abajo en este módulo.


> **Objetivo del módulo:** Instalar **Flutter 3.50.1 + Dart 3.14.0** desde cero, crear la carpeta viva del curso `~/labs/flutter/aurora-app` y dominar variables, colecciones, funciones con etiquetas y **Null Safety** sin congelarse en errores básicos.

---

### Tema 1: Instalación desde cero y tu primer programa en Dart en 3 líneas · Fundamentos · 30 min

#### Explicación

Abrir de golpe una app Flutter con decenas de archivos bloquea a quien empieza desde cero. Por eso arrancamos comprobando tu entorno **Dart 3.14** y ejecutando un archivo mínimo `hola.dart` de tres líneas directo en terminal.

Cada programa Dart arranca dentro de `void main()` y ejecuta instrucciones de arriba hacia abajo terminadas en `;`.

**Instalación del ambiente desde cero (Windows, macOS y Linux):**

| Sistema Operativo | Comando recomendado |
|---|---|
| **Windows 11/10** (PowerShell) | `winget install -e --id Git.Git Microsoft.VisualStudioCode` (y Flutter SDK desde docs.flutter.dev) |
| **macOS** (Terminal + Homebrew) | `brew install --cask flutter && brew install git` |
| **Linux** (Ubuntu / Debian) | `sudo snap install flutter --classic && sudo apt install -y git curl unzip` |

> **Nota para principiantes:** Es normal que `flutter doctor` muestre avisos en Android Studio o Xcode al principio. Para comenzar el curso basta con tener `dart`, `flutter` y Chrome o desktop disponibles.

#### Ejemplos

```animacion
fl00-hola-dart
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Setup["Instalar Flutter + Dart"] --> Carpeta["mkdir -p ~/labs/flutter/aurora-app"]
  Carpeta --> Archivo["hola.dart (void main)"]
  Archivo -->|"dart run hola.dart"| Salida["Hola, Tienda Aurora"]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `void main()` | Punto de entrada único donde inicia la VM de Dart | `dart run` falla con `Expected a declaration` |
| `print(...)` | Envía texto a la salida estándar para depurar al instante | El programa corre en silencio sin mostrar evidencia |
| Punto y coma `;` | Cierra explícitamente cada sentencia de Dart | Error de compilación en la línea siguiente |

**Vista previa interactiva del árbol básico de widgets:**

```preview
<style>
  .app { max-width: 280px; border: 2px solid var(--border); border-radius: 14px; overflow: hidden; background: var(--card); }
  .appbar { background: var(--accent); color: #fff; padding: 9px 12px; font-weight: 700; font-size: 13px; display: flex; justify-content: space-between; }
  .col { padding: 12px; display: grid; gap: 8px; }
  .tile { padding: 8px 10px; border-radius: 8px; border: 1px solid var(--border); background: var(--bg); font-size: 12px; display: flex; justify-content: space-between; }
  .fab { margin: 0 12px 12px auto; display: block; padding: 6px 12px; border-radius: 99px; border: 0; background: var(--accent); color: #fff; cursor: pointer; font-weight: 700; }
</style>
<div class="app">
  <div class="appbar"><span>Aurora Flutter</span><span id="cnt">2 items</span></div>
  <div class="col" id="col"></div>
  <button class="fab" id="add">+ Agregar widget</button>
</div>
<script>
  const items = ['CAF-001 · Listo', 'PAN-002 · En camino'];
  function build() {
    document.getElementById('cnt').textContent = items.length + ' items';
    document.getElementById('col').innerHTML = items.map(t => `<div class="tile"><span>${t}</span><span>→</span></div>`).join('');
  }
  document.getElementById('add').onclick = () => { items.push('SKU-' + (101 + items.length) + ' · Nuevo'); build(); };
  build();
</script>
```

**Archivo `hola.dart` dentro de `~/labs/flutter/aurora-app`:**

```dart
// Puerta de entrada obligatoria: toda app Dart arranca ejecutando main()
void main() {
  // Imprime el saludo inicial para comprobar el SDK antes de crear pantallas
  print('Hola, Tienda Aurora');
}
```

```bash
mkdir -p ~/labs/flutter/aurora-app && cd ~/labs/flutter/aurora-app
dart --version
dart run hola.dart
```

```salida
Dart SDK version: 3.14.0 (stable) (Wed Nov 4 16:28:39 2026 -0800) on "macos_arm64"
Hola, Tienda Aurora
```

[Laboratorio visual interactivo: Arquitectura Móvil (UDF, Ciclo de Vida y Offline-First)](/visuals/temas/mobile/ciclo-vida-estado-ui-lab.html)

#### Comprueba que funciona

1. Ejecuta `dart --version` y confirma una versión `Dart SDK version: 3.x`.
2. Corre `dart run hola.dart` dentro de `~/labs/flutter/aurora-app` y verifica `Hola, Tienda Aurora`.
3. **Rompe y comprueba · 2 min:** quita el punto y coma `;` al final de `print(...)` y ejecuta `dart run hola.dart`; observa el mensaje exacto del compilador antes de restaurarlo.

---

### Tema 2: Variables (`final`, `const`, `var`) y tipos seguros en Dart 3 · Fundamentos · 35 min

#### Explicación

En una app móvil cada variable comunica intención. Usar **`final`** cuando un dato no cambiará después de asignarse evita reescrituras accidentales, mientras **`const`** reserva constantes fijas desde compilación (clave para que Flutter no reconstruya widgets sin motivo).

Para precios e impuestos, usar **`int` en centavos** elimina errores clásicos de punto flotante (`0.1 + 0.2 = 0.30000000000000004`).

#### Ejemplos

```animacion
fl00-variables-final
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `const` | Crea valores inmutables en compilación y reutiliza memoria | Flutter recrea objetos idénticos en cada `build()` |
| `final` | Permite asignar una sola vez en ejecución (ej. lectura de API) | Cualquier método posterior puede sobrescribir la variable |
| `int precioCentavos` | Aritmética exacta sin decimales binarios | Descuadres de centavos al multiplicar cantidades |

**Archivo `variables_aurora.dart`:**

```dart
// const reserva constantes conocidas desde compilación y ahorra memoria
const double tasaIva = 0.19;

void main() {
  // final impide reasignar el nombre del comercio tras la lectura inicial
  final String tienda = 'Tienda Aurora';
  // Enteros en centavos evitan errores binarios de redondeo como 0.1 + 0.2
  final int precioCentavos = 1490;
  var unidades = 2;

  unidades = unidades + 1;
  final int subtotal = precioCentavos * unidades;
  final int totalConIva = (subtotal * (1 + tasaIva)).round();

  print('$tienda | unidades=$unidades | subtotal=$subtotal | totalConIva=$totalConIva');
}
```

```bash
dart run variables_aurora.dart
```

```salida
Tienda Aurora | unidades=3 | subtotal=4470 | totalConIva=5319
```

#### Comprueba que funciona

1. Ejecuta `dart run variables_aurora.dart` y verifica `subtotal=4470 | totalConIva=5319`.
2. **Rompe y comprueba · 2 min:** cambia `var unidades = 2;` por `final unidades = 2;` e intenta reasignar `unidades = unidades + 1;` para confirmar que el compilador bloquea la mutación.

---

### Tema 3: Listas, mapas y funciones con parámetros nombrados (`required`) · Fundamentos · 35 min

#### Explicación

Los widgets de Flutter reciben casi todos sus argumentos entre llaves (`{required this.nombre, ...}`) para que nadie invierta el orden de dos textos o dos números. Aprender esta sintaxis desde Dart puro vuelve transparente leer cualquier componente visual.

Combinamos **`List<String>`** para mantener el orden del catálogo y **`Map<String, int>`** para consultar precios en `O(1)` por SKU.

#### Ejemplos

```animacion
fl00-colecciones-funciones
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `{required String sku}` | Obliga a nombrar el parámetro en cada llamada | Argumentos posicionales intercambiados sin aviso |
| `int unidades = 1` | Define un valor por defecto claro cuando se omite | Exige repetir siempre `unidades: 1` en llamadas comunes |
| `Map<String, int>` | Busca el precio exacto a partir de la clave `sku` | Tendrías que recorrer toda la lista en un bucle |

**Archivo `catalogo_basico.dart`:**

```dart
// Parámetros nombrados evitan confundir el orden al enviar varios datos iguales
String formatearLinea({required String sku, required int centavos, int unidades = 1}) {
  final totalDolares = ((centavos * unidades) / 100).toStringAsFixed(2);
  return '$sku x$unidades -> \$$totalDolares';
}

void main() {
  // Lista tipada: impide mezclar números o nulos por accidente en el catálogo
  final List<String> skus = ['CAF-001', 'PAN-002', 'TEE-003'];
  // Mapa clave-valor para consultar precio en centavos en O(1) por SKU
  final Map<String, int> precios = {
    'CAF-001': 1490,
    'PAN-002': 850,
    'TEE-003': 1120,
  };

  for (final sku in skus) {
    final precio = precios[sku] ?? 0;
    print(formatearLinea(sku: sku, centavos: precio, unidades: 2));
  }
}
```

```bash
dart run catalogo_basico.dart
```

```salida
CAF-001 x2 -> $29.80
PAN-002 x2 -> $17.00
TEE-003 x2 -> $22.40
```

#### Comprueba que funciona

1. Ejecuta `dart run catalogo_basico.dart` y confirma los tres precios formateados.
2. **Rompe y comprueba · 2 min:** quita `sku:` en la llamada a `formatearLinea(...)` y comprueba cómo Dart exige la etiqueta obligatoria al compilar.

---

### Tema 4: Null Safety sin sorpresas (`?`, `??`, `?.`) y el peligro de `!` · Fundamentos · 35 min

#### Explicación

Uno de los fallos más frecuentes en apps móviles es intentar leer un campo que aún no llega de red. Dart activa **Null Safety** estricto: un `String` jamás puede valer `null`; si un dato es opcional (como un cupón), debe declararse explícitamente como `String?`.

Para operar sin accidentes combinamos **`?.`** (acceso seguro) y **`??`** (valor de respaldo), evitando el operador **`!`** salvo certeza matemática.

#### Ejemplos

```animacion
fl00-null-safety
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `String?` | Declara que una variable admite `null` explícitamente | El compilador rechaza asignar `null` a un `String` |
| `?.` | Solo ejecuta `.toUpperCase()` si no es `null` | Lanzaría error al intentar invocar un método sobre `null` |
| `?? 'SIN_CUPON'` | Sustituye `null` por un texto seguro listo para UI | Propaga `null` hacia etiquetas visuales |
| Operador `!` | Desactiva la protección confiando en el programador | Si llega `null`, rompe en vivo con `Null check operator used on a null value` |

**Archivo `null_safety.dart`:**

```dart
void main(List<String> args) {
  // String? indica explícitamente al compilador que el cupón puede venir ausente
  String? cuponAplicado;

  if (args.contains('--forzar-crash')) {
    // Error típico: el operador ! promete un valor no nulo y revienta en ejecución
    print(cuponAplicado!.toUpperCase());
    return;
  }

  // ?. solo invoca toUpperCase si existe cupón; ?? entrega respaldo seguro
  final String textoSeguro = cuponAplicado?.toUpperCase() ?? 'SIN_CUPON';
  cuponAplicado = 'aurora10';
  final String textoActivo = cuponAplicado.toUpperCase();

  print('Estado inicial: $textoSeguro');
  print('Estado con cupón: $textoActivo');
}
```

```bash
dart run null_safety.dart
dart run null_safety.dart --forzar-crash
```

```salida
Estado inicial: SIN_CUPON
Estado con cupón: AURORA10

Unhandled exception:
Null check operator used on a null value
#0      main (file:///.../null_safety.dart:7:24)
```

[Laboratorio visual interactivo: Árbol de Widgets y Layout Row/Column en vivo](/visuals/temas/flutter/widgets-estado-layout.html)

#### Comprueba que funciona

1. Ejecuta `dart run null_safety.dart` y verifica `Estado inicial: SIN_CUPON` y `Estado con cupón: AURORA10`.
2. **Rompe y comprueba · 2 min:** ejecuta `dart run null_safety.dart --forzar-crash` para observar el stacktrace real producido por `!` sobre un `null`.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fl0-const
pregunta: En Dart, para declarar un valor que NO se reasigna, ¿qué usas?
opciones:
- var
- [x] final (o const para constantes de compilación)
- dynamic
- let
pista: Dart no usa let.
paso: var permite reasignar.
paso: final guarda un valor que no se reasigna; const es constante en compilación.
```

```practica
id: fl0-main
pregunta: ¿Cuál es el punto de entrada de todo programa Dart?
texto: main
texto: main()
pista: Es la función que se ejecuta primero.
paso: El runtime busca una función concreta para arrancar.
paso: Esa función es main().
```
