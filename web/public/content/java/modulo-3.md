# Módulo 3: Lambdas, Streams y Optional

**Al terminar podrás** escribir reglas cortas, filtrar y sumar listas sin bucles a mano y expresar que un dato puede no existir.

**Vienes de:** [Módulo 2: Colecciones, genéricos y manejo de errores](/curso/java/2).

**Sigues con:** [Módulo 4: Archivos, fechas, dinero y texto con la librería estándar](/curso/java/4).

## Aprende construyendo

### Tema 1: Lambdas e interfaces funcionales: Predicate, Function, Consumer y Supplier · Integración · 40 min

#### Explicación

Una **lambda** es un método corto sin nombre, que puedes guardar en una variable o entregar a otro método. `centavos -> centavos >= 10_000L` se lee «recibe `centavos` y responde si son 10 000 o más».

Una lambda siempre cumple una **interfaz funcional**: una interfaz con un solo método por escribir. Java ya trae las cuatro más comunes:

| Interfaz | Recibe | Devuelve | Para |
|---|---|---|---|
| `Predicate<T>` | un dato | `true` o `false` | preguntar |
| `Function<T, R>` | un dato | otro dato | transformar |
| `Consumer<T>` | un dato | nada | hacer algo, como imprimir |
| `Supplier<T>` | nada | un dato | producir un valor |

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
### Tema 2: Composición funcional con and, negate y andThen · Integración · 35 min

#### Explicación

Puedes unir reglas pequeñas para formar una más grande.

Con preguntas (`Predicate`): `a.and(b)` exige las dos, `a.or(b)` una cualquiera y `a.negate()` la contraria.

Con transformaciones (`Function`) importa el orden:

- `f1.andThen(f2)`: primero `f1` y después `f2`.
- `f1.compose(f2)`: primero `f2` y después `f1`.

En un cobro no da igual restar el cupón antes o después del impuesto.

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
### Tema 3: Tuberías Stream: filter, map, sorted y toList · Integración · 45 min

#### Explicación

Un **`Stream`** es una cadena de pasos que se aplica a los datos de una lista. No guarda nada y no modifica la lista original.

1. Empieza con `lista.stream()`.
2. Pasos intermedios: `filter` (quedarse con algunos), `map` (transformar cada uno), `sorted` (ordenar).
3. Un paso final que entrega el resultado: `toList()`, `count()` o `sum()`.

Hasta que no llega el paso final, no se ejecuta nada. Y cada `Stream` se usa **una sola vez**: repetirlo da `IllegalStateException`. Para volver a procesar, llama otra vez a `.stream()`.

#### Ejemplos

**Recorrido interactivo — construir tuberías `filter -> sorted -> map -> toList` y ver el cierre:**

```animacion
j03-streams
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
### Tema 4: Agrupaciones y reportes con Collectors.groupingBy y summarizingLong · Integración · 45 min

#### Explicación

Para un reporte como «ventas por categoría», **`Collectors.groupingBy`** arma los grupos: tú le dices por qué dato agrupar y devuelve un mapa de categoría a sus ventas.

Además puedes pedirle un resumen de cada grupo. Con **`Collectors.summarizingLong`** obtienes, de una vez, cuántas hay (`getCount()`), cuánto suman (`getSum()`), la menor (`getMin()`) y la mayor (`getMax()`).

`TreeMap::new` pide que el mapa salga ordenado por nombre.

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
### Tema 5: Optional sin abusos: ausencia explícita en retornos · Integración · 40 min

#### Explicación

**`Optional<Long>`** es una caja que puede traer un número o estar vacía. Se usa en lo que **devuelve** un método, como `buscarPrecio(sku)`, para que quien lo llama tenga que decidir qué hacer si no hay precio. No se usa en datos guardados de una clase ni en parámetros.

Para sacar el valor no uses `.get()` sin comprobar. Usa:

- `orElse(valor)`: si está vacía, ese valor. El valor se calcula siempre, aunque no se use.
- `orElseGet(() -> ...)`: solo lo calcula si de verdad está vacía.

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

`map`, `filter` y `sorted` trabajan elemento por elemento. Para trabajar por grupos está **`gather`** (desde Java 24), con operaciones listas en **`Gatherers`**:

- `windowFixed(100)`: parte en lotes de 100.
- `windowSliding(3)`: ventanas que avanzan de uno en uno, útil para promedios.
- `scan`: entrega el acumulado después de cada elemento, como un saldo.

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
