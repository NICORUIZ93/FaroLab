# Módulo 3: Lambdas, Streams y Optional

**Objetivo:** transformar colecciones de manera declarativa y legible en **Java 25** usando expresiones **lambda** con las interfaces estándar de `java.util.function`, composición funcional (`and`, `negate`, `andThen`), tuberías **`Stream`** de un solo uso, agregaciones estadísticas con **`Collectors`** y retornos seguros con **`Optional`** (`orElse` vs `orElseGet`).

**Vienes de:** [Módulo 2: Colecciones, genéricos y manejo de errores](/curso/java/2).

**Sigues con:** [Módulo 4: Archivos, fechas, dinero y texto con la librería estándar](/curso/java/4).

## Aprende construyendo

### Tema 1: Lambdas e interfaces funcionales: Predicate, Function, Consumer y Supplier · Integración · 40 min

#### Explicación

Antes de Java 8, pasar una regla pequeña como parámetro exigía escribir clases anónimas de seis líneas. Una expresión **lambda** (`centavos -> centavos >= 10_000L`) es simplemente una implementación concisa de una **interfaz funcional** (una interfaz con un único método abstracto).

En lugar de inventar interfaces propias, `java.util.function` ya cubre los cuatro roles fundamentales del día a día: **`Predicate<T>`** (evalúa condición booleana), **`Function<T, R>`** (transforma `T` en `R`), **`Consumer<T>`** (ejecuta acción sin retorno) y **`Supplier<T>`** (produce o calcula un valor).

#### Ejemplos

**Recorrido interactivo — usar las cuatro interfaces estándar de `java.util.function`:**

```animacion
j03-lambdas
```

[Laboratorio visual interactivo: Interfaces funcionales en Java](/visuals/temas/java/modulo-20-interfaces-funcionales.html)

**Entiende los cuatro contratos estándar:**

| Interfaz | Método abstracto | Para qué se usa en Streams/Optional |
|---|---|---|
| `Predicate<T>` | `boolean test(T t)` | `stream.filter(...)`, `optional.filter(...)` |
| `Function<T, R>` | `R apply(T t)` | `stream.map(...)`, `optional.map(...)` |
| `Consumer<T>` | `void accept(T t)` | `stream.forEach(...)`, `optional.ifPresent(...)` |
| `Supplier<T>` | `T get()` | `optional.orElseGet(...)`, `Stream.generate(...)` |

**Archivo — `DemoLambdas.java`**

```java
import java.util.function.Consumer;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.function.Supplier;

public class DemoLambdas {
    public static void main(String[] args) {
        Predicate<Long> esVentaAlta = centavos -> centavos >= 10_000L;            // T -> boolean
        Function<Long, String> formatear = c -> String.format("$%.2f", c / 100.0); // T -> R
        Consumer<String> imprimir = msg -> System.out.println("Ticket -> " + msg); // T -> void
        Supplier<String> moneda = () -> "COP";                                     // () -> T

        long total = 14_900L;
        System.out.println("¿Venta alta?: " + esVentaAlta.test(total));
        imprimir.accept(formatear.apply(total) + " " + moneda.get());
    }
}
```

```bash
javac DemoLambdas.java && java DemoLambdas
```

```salida
¿Venta alta?: true
Ticket -> $149,00 COP
```

La coma decimal depende del idioma de tu computador: en español sale `$149,00` y en inglés `$149.00`.

#### Comprueba que funciona

1. Fíjate en que ninguna interfaz llevó una clase auxiliar separada: cada lambda implementa directamente el método único de la interfaz estándar.
2. **Si no ves eso:** revisa que importaste todas las interfaces desde `java.util.function.*` (el formato decimal `,` o `.` depende de la configuración regional de tu sistema).

---

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Lambdas e interfaces funcionales: Predicate, Function, Consumer y Supplier», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 2: Composición funcional con and, negate y andThen · Integración · 35 min

#### Explicación

Las interfaces funcionales traen métodos por defecto para combinarse como piezas de Lego. En `Predicate`, **`and()`**, `or()` y **`negate()`** permiten armar reglas legibles en español (`esPositivo.and(menorQueTope)`) sin duplicar condiciones booleanas.

En `Function`, ten mucho cuidado con el orden: **`f1.andThen(f2).apply(x)`** ejecuta primero `f1` y luego `f2` sobre ese resultado; en cambio, **`f1.compose(f2).apply(x)`** ejecuta primero `f2` y después `f1`. En un cobro real, restar un cupón antes o después del IVA produce resultados distintos.

#### Ejemplos

**Recorrido interactivo — combinar predicados y comparar `andThen` frente a `compose`:**

```animacion
j03-composicion
```

**Archivo — `DemoComposicionFuncional.java`**

```java
import java.util.function.Function;
import java.util.function.Predicate;

public class DemoComposicionFuncional {
    public static void main(String[] args) {
        Predicate<Long> esPositivo = monto -> monto > 0;
        Predicate<Long> menorQueTope = monto -> monto <= 50_000L;
        Predicate<Long> rangoValido = esPositivo.and(menorQueTope); // Combina reglas sin duplicar condiciones

        Function<Long, Long> aplicarIva19 = c -> (c * 119) / 100;
        Function<Long, Long> restarCupon500 = c -> c - 500L;

        System.out.println("¿10000 en rango?: " + rangoValido.test(10_000L));
        System.out.println("Fuera de rango (negate): " + rangoValido.negate().test(80_000L));
        // andThen ejecuta en orden de lectura (IVA -> cupón); compose invierte el orden (cupón -> IVA)
        System.out.println("andThen (primero IVA, luego cupón): " + aplicarIva19.andThen(restarCupon500).apply(10_000L));
        System.out.println("compose (primero cupón, luego IVA): " + aplicarIva19.compose(restarCupon500).apply(10_000L));
    }
}
```

```bash
javac DemoComposicionFuncional.java && java DemoComposicionFuncional
```

```salida
¿10000 en rango?: true
Fuera de rango (negate): true
andThen (primero IVA, luego cupón): 11400
compose (primero cupón, luego IVA): 11305
```

#### Comprueba que funciona

1. Ejecuta `DemoComposicionFuncional` y compara `11400` frente a `11305`. **Debes ver:** en `andThen`, primero sube a `11900` (IVA) y luego resta `500`; en `compose`, primero baja a `9500` y sobre eso aplica el 19 %.
2. **Si no ves eso:** revisa que usas multiplicación entera `(c * 119) / 100` en centavos antes de redondear.

---

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Composición funcional con and, negate y andThen», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 3: Tuberías Stream: filter, map, sorted y toList · Integración · 45 min

#### Explicación

Un **`Stream`** no es una colección que guarde datos, sino una tubería declarativa de transformaciones que lee desde una fuente (`List`), aplica pasos perezosos (**operaciones intermedias** como `filter`, `sorted`, `map`) y produce el resultado final solo cuando llamas a una **operación terminal** (`toList()`, `count()`, `sum()`).

Regla clave: un `Stream` es de **un solo uso**. Apenas ejecutas una operación terminal, el flujo queda consumido y cerrado; si intentas volver a llamarle `toList()`, lanza `IllegalStateException`. Para volver a procesar la lista llamas de nuevo `.stream()`.

#### Ejemplos

**Recorrido interactivo — construir tuberías `filter -> sorted -> map -> toList` y ver el cierre:**

```animacion
j03-streams
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Src["ventas.stream()"] --> F["filter(Bebidas)"]
  F --> S["sorted(mayor a menor)"]
  S --> M["map(SKU + precio)"]
  M --> T["toList() [terminal]"]
```

[Laboratorio visual interactivo: Pipeline funcional de Java Streams](/visuals/temas/java/modulo-4-streams.html)

**Archivo — `DemoStreams.java`**

```java
import java.util.Comparator;
import java.util.List;
import java.util.stream.Stream;

record VentaAurora(String sku, String categoria, long centavos) {}

public class DemoStreams {
    public static void main(String[] args) {
        List<VentaAurora> ventas = List.of(
                new VentaAurora("CAF-001", "Bebidas", 14_900L),
                new VentaAurora("PAN-002", "Panadería", 4_500L),
                new VentaAurora("TE-003", "Bebidas", 11_200L)
        );

        // filter antes de sorted evita ordenar elementos que luego serán descartados
        List<String> bebidasOrdenadas = ventas.stream()
                .filter(v -> v.categoria().equals("Bebidas"))
                .sorted(Comparator.comparingLong(VentaAurora::centavos).reversed())
                .map(v -> v.sku() + " ($" + (v.centavos() / 100) + ")")
                .toList();

        System.out.println("Bebidas de mayor a menor: " + bebidasOrdenadas);

        // Un Stream solo admite una operación terminal; reutilizarlo lanza IllegalStateException
        Stream<VentaAurora> flujo = ventas.stream();
        System.out.println("Conteo inicial: " + flujo.count());
        try {
            flujo.toList();
        } catch (IllegalStateException ex) {
            System.out.println("Error al reutilizar Stream: " + ex.getMessage());
        }
    }
}
```

```bash
javac DemoStreams.java && java DemoStreams
```

```salida
Bebidas de mayor a menor: [CAF-001 ($149), TE-003 ($112)]
Conteo inicial: 3
Error al reutilizar Stream: stream has already been operated upon or closed
```

#### Comprueba que funciona

1. Verifica que `toList()` (Java 16+) devuelve directamente una lista inmodificable sin escribir `.collect(Collectors.toList())`.
2. **Si no ves eso:** revisa que `filter` va **antes** de `sorted` y `map` para no ordenar ni transformar elementos descartados.

---

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Tuberías Stream: filter, map, sorted y toList», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 4: Agrupaciones y reportes con Collectors.groupingBy y summarizingLong · Integración · 45 min

#### Explicación

Para generar reportes de ventas sin llenar el código de mapas mutables ni acumuladores manuales, usamos **`Collectors.groupingBy(...)`** junto con colectores de resumen (**downstream collectors**) como **`Collectors.summarizingLong(...)`**.

En una sola pasada sobre el `Stream`, obtienes agrupado y ordenado alfabéticamente (`TreeMap::new`) el conteo (`getCount()`), suma total (`getSum()`), mínimo y máximo (`getMax()`) de cada categoría de la Tienda Aurora.

#### Ejemplos

**Recorrido interactivo — generar un reporte agregado completo en una sola pasada:**

```animacion
j03-collectors
```

**Archivo — `DemoCollectors.java`**

```java
import java.util.List;
import java.util.LongSummaryStatistics;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

record VentaCategoria(String sku, String categoria, long centavos) {}

public class DemoCollectors {
    public static void main(String[] args) {
        List<VentaCategoria> ventas = List.of(
                new VentaCategoria("CAF-001", "Bebidas", 14_900L),
                new VentaCategoria("PAN-002", "Panadería", 4_500L),
                new VentaCategoria("TE-003", "Bebidas", 11_200L),
                new VentaCategoria("CRO-004", "Panadería", 6_500L)
        );

        // TreeMap::new ordena las categorías alfabéticamente mientras summarizingLong calcula conteo, suma y máximo
        Map<String, LongSummaryStatistics> reporte = ventas.stream()
                .collect(Collectors.groupingBy(
                        VentaCategoria::categoria,
                        TreeMap::new,
                        Collectors.summarizingLong(VentaCategoria::centavos)
                ));

        reporte.forEach((cat, stats) -> System.out.println(
                cat + " -> ventas=" + stats.getCount()
                        + ", total=" + stats.getSum()
                        + " centavos, max=" + stats.getMax()
        ));
    }
}
```

```bash
javac DemoCollectors.java && java DemoCollectors
```

```salida
Bebidas -> ventas=2, total=26100 centavos, max=14900
Panadería -> ventas=2, total=11000 centavos, max=6500
```

#### Comprueba que funciona

1. Ejecuta `DemoCollectors` y comprueba las métricas calculadas por categoría. **Debes ver:** `Bebidas` con `26100` y `Panadería` con `11000` en orden alfabético gracias a `TreeMap::new`.
2. Prueba añadir otra categoría (`"Snacks"`) en la lista para comprobar que aparece automáticamente ordenada sin tocar la lógica del reporte.
3. **Si no ves eso:** revisa que pasaste `TreeMap::new` como segundo argumento de `groupingBy`.

---

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Agrupaciones y reportes con Collectors.groupingBy y summarizingLong», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 5: Optional sin abusos: ausencia explícita en retornos · Integración · 40 min

#### Explicación

`Optional<T>` nació con un propósito claro: expresar en el **tipo de retorno** de un método (`Optional<Long> buscarPrecio(String sku)`) que el valor puede no existir, obligando a quien llama a decidir qué hacer sin provocar un `NullPointerException` sorpresa. Nunca lo uses en campos de entidades JPA ni como parámetro de métodos.

Al leer un `Optional`, evita llamar `.get()` sin comprobar antes, y distingue **`orElse(valor)`** (evalúa el argumento siempre, incluso si el valor existe) de **`orElseGet(() -> ...)`** (solo evalúa el `Supplier` cuando realmente está vacío).

#### Ejemplos

**Recorrido interactivo — diferencia real entre `orElse` ansioso y `orElseGet` perezoso:**

```animacion
j03-optional
```

**Archivo — `DemoOptional.java`**

```java
import java.util.Map;
import java.util.Optional;

public class DemoOptional {
    private static final Map<String, Long> PRECIOS = Map.of("CAF-001", 1490L);

    static Optional<Long> buscarPrecio(String sku) {
        return Optional.ofNullable(PRECIOS.get(sku));
    }

    static long calcularPorDefecto(String motivo) {
        System.out.println("  [evaluado fallback -> " + motivo + "]");
        return 990L;
    }

    public static void main(String[] args) {
        // orElse evalúa calcularPorDefecto SIEMPRE, incluso cuando "CAF-001" sí existe
        long presenteOrElse = buscarPrecio("CAF-001").orElse(calcularPorDefecto("orElse ansioso"));
        // orElseGet solo ejecuta el Supplier si el Optional realmente está vacío
        long presenteOrElseGet = buscarPrecio("CAF-001").orElseGet(() -> calcularPorDefecto("orElseGet perezoso"));
        long ausente = buscarPrecio("INEXISTENTE").orElseGet(() -> calcularPorDefecto("SKU faltante"));

        System.out.println("Con orElse: " + presenteOrElse);
        System.out.println("Con orElseGet (presente): " + presenteOrElseGet);
        System.out.println("Con orElseGet (ausente): " + ausente);
    }
}
```

```bash
javac DemoOptional.java && java DemoOptional
```

```salida
  [evaluado fallback -> orElse ansioso]
  [evaluado fallback -> SKU faltante]
Con orElse: 1490
Con orElseGet (presente): 1490
Con orElseGet (ausente): 990
```

#### Comprueba que funciona

1. Ejecuta `DemoOptional` y revisa las líneas `[evaluado fallback -> ...]`. **Debes ver:** `orElse` ejecutó `calcularPorDefecto("orElse ansioso")` aunque `"CAF-001"` sí existía, mientras `orElseGet` solo se ejecutó para `"INEXISTENTE"`.
2. Para lanzar una excepción de dominio cuando un recurso obligatorio no existe, usa `.orElseThrow(() -> new NoSuchElementException(...))`.
3. **Si no ves eso:** usa `orElse` únicamente con constantes ya en memoria (`orElse(0L)`), y `orElseGet` siempre que el valor por defecto llame a un método o consulte algo.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si en `DemoStreams.java` borras el bloque `try/catch` y llamas directamente `flujo.toList()` después de `flujo.count()`, ¿compilará Java o lanzará error al ejecutar?
2. **Comprueba:** compila sin errores, pero al ejecutar lanza `IllegalStateException: stream has already been operated upon or closed`; restaura el flujo limpio obteniendo un nuevo `ventas.stream()`.

**Para ir más allá:** consulta la guía oficial de [java.util.stream](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/stream/package-summary.html) y [java.util.Optional](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Optional.html).

### Tema 6: Gatherers: agrupar y acumular en un Stream · Experto · 40 min

#### Explicación

Un `Stream` trae operaciones intermedias fijas: `map`, `filter`, `sorted`. Para partir en lotes, mirar ventanas de elementos o llevar un acumulado había que salirse del stream. Desde Java 24, **`gather`** acepta operaciones intermedias propias, y **`Gatherers`** trae las más pedidas.

`windowFixed(n)` corta en lotes (enviar de 100 en 100), `windowSliding(n)` desliza una ventana (promedios móviles) y `scan` entrega cada acumulado parcial (el saldo tras cada venta).

#### Ejemplos

```animacion
jx-gatherers
```

`Lotes.java`

```java
import java.util.List;
import java.util.stream.Gatherers;
import java.util.stream.Stream;

public class Lotes {
    public static void main(String[] args) {
        List<Integer> ventas = List.of(10, 20, 30, 40, 50);

        System.out.println("lotes:    " + ventas.stream().gather(Gatherers.windowFixed(2)).toList());
        System.out.println("ventanas: " + ventas.stream().gather(Gatherers.windowSliding(3)).toList());
        System.out.println("acumulado: " + ventas.stream().gather(Gatherers.scan(() -> 0, Integer::sum)).toList());
    }
}
```

```bash
java Lotes.java
```

```salida
lotes:    [[10, 20], [30, 40], [50]]
ventanas: [[10, 20, 30], [20, 30, 40], [30, 40, 50]]
acumulado: [10, 30, 60, 100, 150]
```

#### Comprueba que funciona

1. Compara las tres líneas: el último lote queda incompleto y las ventanas se solapan.
2. **Rompe y comprueba · 3 min:** cambia `windowFixed(2)` por `windowFixed(0)`: `IllegalArgumentException: 'windowSize' must be greater than zero`.

**Si no ves eso:** `gather` necesita Java 24 o superior: revisa `java -version`.

## Autoevaluación del capítulo

```practica
id: jv3-filter
pregunta: En un Stream, ¿qué operación deja pasar solo los elementos que cumplen una condición?
texto: filter
texto: filter()
pista: Recibe un Predicate.
paso: map transforma cada elemento; filter decide cuáles pasan.
paso: filter(x -> x > 0) deja solo los que cumplen la condición.
```

```practica
id: jv3-optional
pregunta: ¿Para qué se usa Optional<T> en un valor de retorno?
opciones:
- Para acelerar el método
- [x] Para expresar explícitamente que el resultado puede estar ausente, en vez de devolver null
- Para lanzar excepciones
- Para guardar varios valores
pista: Hace visible la ausencia en la firma del método.
paso: Devolver null oculta que puede no haber valor y causa NullPointerException.
paso: Optional<T> obliga a quien llama a manejar el caso vacío.
```
