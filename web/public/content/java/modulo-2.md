# Módulo 2: Colecciones, genéricos y manejo de errores

**Objetivo:** dominar las estructuras esenciales del Java Collections Framework (`List`, `Set` y `Map`), proteger los mapas contra claves mutables (`equals`/`hashCode`), diseñar excepciones propias de dominio con cierre automático (`try-with-resources`), y escribir código reutilizable con genéricos y comodines PECS (`? extends` / `? super`) en **Java 25**.

**Vienes de:** [Módulo 1: Objetos y modelado del dominio: clases, records, interfaces, sealed y enum](/curso/java/1).

**Sigues con:** [Módulo 3: Lambdas, Streams y Optional](/curso/java/3).

## Aprende construyendo

### Tema 1: Elegir entre List, Set y Map según el acceso real · Aplicación · 45 min

#### Explicación

En Java raramente trabajas con arreglos de tamaño fijo como en el módulo 0: en su lugar usas colecciones de `java.util`. Elegir la estructura incorrecta vuelve lentas tus búsquedas o permite datos duplicados sin querer.

Una **`List`** (`ArrayList`) conserva el orden de inserción y permite duplicados (ideal para líneas de un carrito). Un **`Set`** (`LinkedHashSet` / `HashSet`) impide repetidos automáticamente. Un **`Map`** (`HashMap`) asocia una clave única (como el SKU) a su valor en tiempo promedio constante **O(1)**.

#### Ejemplos

**Recorrido interactivo — por qué no buscar SKUs con bucles sobre una List:**

```animacion
j02-colecciones
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Need{"¿Cómo accedes a los datos?"} -->|"Por posición y con repetidos"| L["List (ArrayList)"]
  Need -->|"Solo elementos únicos"| S["Set (LinkedHashSet / HashSet)"]
  Need -->|"Por clave -> valor O(1)"| M["Map (HashMap)"]
```

[Laboratorio visual interactivo: List, Set y Map por dentro](/visuals/temas/java/modulo-2-colecciones.html)

**Entiende cada colección antes de programar:**

| Colección | Garantía principal | Caso real en Tienda Aurora |
|---|---|---|
| `ArrayList` (`List`) | Mantiene orden de entrada y admite repetidos | Historial de ítems escaneados en caja |
| `LinkedHashSet` (`Set`) | Unicidad garantizada sin perder el orden | Lista de SKUs distintos de un pedido |
| `HashMap` (`Map`) | Búsqueda y escritura O(1) promedio por clave | Catálogo de precios indexado por SKU |

**Archivo — `DemoColecciones.java`**

```java
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

public class DemoColecciones {
    public static void main(String[] args) {
        // List conserva orden de inserción y admite elementos repetidos (ítems escaneados)
        List<String> carrito = new ArrayList<>(List.of("CAF-001", "PAN-002", "CAF-001"));
        // LinkedHashSet elimina duplicados automáticamente preservando el orden de aparición
        Set<String> skusUnicos = new LinkedHashSet<>(carrito);
        // HashMap asocia cada SKU único a su precio en tiempo promedio O(1)
        Map<String, Long> catalogoPrecios = new HashMap<>(Map.of(
                "CAF-001", 1490L,
                "PAN-002", 850L
        ));

        System.out.println("List (con orden y duplicados): " + carrito);
        System.out.println("Set (SKUs únicos): " + skusUnicos);
        System.out.println("Map O(1) CAF-001: " + catalogoPrecios.get("CAF-001") + " centavos");
    }
}
```

```bash
javac DemoColecciones.java && java DemoColecciones
```

```salida
List (con orden y duplicados): [CAF-001, PAN-002, CAF-001]
Set (SKUs únicos): [CAF-001, PAN-002]
Map O(1) CAF-001: 1490 centavos
```

#### Comprueba que funciona

1. Prueba `catalogoPrecios.getOrDefault("NO-EXISTE", 0L)` para manejar claves faltantes sin recibir `null`.
2. **Si no ves eso:** revisa que usas `LinkedHashSet` si quieres conservar el orden en que entraron los elementos únicos.

---

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Elegir entre List, Set y Map según el acceso real», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 2: El contrato equals y hashCode y el peligro de claves mutables · Aplicación · 45 min

#### Explicación

`HashMap` y `HashSet` calculan primero el `hashCode()` de la clave para decidir en qué cubeta guardarla, y luego usan `equals()` para confirmar coincidencia exacta. Por contrato en Java, si dos objetos son iguales según `equals()`, **obligatoriamente** deben devolver el mismo `hashCode()`.

El fallo silencioso más peligroso ocurre al usar un objeto mutable como clave: si guardas la clave y luego modificas el campo que participa en `hashCode()`, el objeto queda encerrado en la cubeta vieja y `map.get(clave)` devuelve `null` aunque la entrada sigue ahí. Usa siempre `String` o `record` inmutables como clave.

#### Ejemplos

**Recorrido interactivo — perder una entrada en `HashMap` al mutar su clave:**

```animacion
j02-equals-hashcode
```

**Archivo — `DemoClaveMutable.java`**

```java
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;

class ClaveMutable {
    String codigo;

    ClaveMutable(String codigo) {
        this.codigo = codigo;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof ClaveMutable that)) return false;
        return Objects.equals(codigo, that.codigo);
    }

    @Override
    public int hashCode() {
        return Objects.hash(codigo);
    }
}

// Clave inmutable: su equals() y hashCode() nunca cambian tras guardarla en HashMap
record ClaveSku(String codigo) {}

public class DemoClaveMutable {
    public static void main(String[] args) {
        Map<ClaveMutable, Long> mapaRoto = new HashMap<>();
        ClaveMutable clave = new ClaveMutable("CAF-001");
        mapaRoto.put(clave, 1490L);
        clave.codigo = "CAF-999"; // ¡Error! Cambia el hashCode después de insertar y el Map ya no la halla
        System.out.println("Tras mutar la clave (hashCode cambió): " + mapaRoto.get(clave));

        Map<ClaveSku, Long> mapaSeguro = new HashMap<>();
        ClaveSku claveFija = new ClaveSku("CAF-001");
        mapaSeguro.put(claveFija, 1490L);
        System.out.println("Con record inmutable: " + mapaSeguro.get(new ClaveSku("CAF-001")));
    }
}
```

```bash
javac DemoClaveMutable.java && java DemoClaveMutable
```

```salida
Tras mutar la clave (hashCode cambió): null
Con record inmutable: 1490
```

#### Comprueba que funciona

1. **Si no ves eso:** revisa que sobrescribiste tanto `equals` como `hashCode` en clases que no sean `record`.

---

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El contrato equals y hashCode y el peligro de claves mutables», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 3: Excepciones, excepciones de dominio y try-with-resources · Aplicación · 45 min

#### Explicación

En aplicaciones profesionales no devuelves códigos numéricos ambiguos (`-1`) cuando falla una operación: lanzas una **excepción de dominio** con contexto preciso (`StockInsuficienteException`), y nunca capturas `Exception` solo para ignorarla en silencio.

Además, todo recurso externo (archivos, conexiones JDBC, sockets) implementa **`AutoCloseable`**. Declararlo dentro de `try (LectorInventario lector = ...)` (**try-with-resources**) garantiza que Java invoca `close()` automáticamente al salir del bloque, incluso si ocurre una excepción en mitad del proceso.

#### Ejemplos

**Recorrido interactivo — excepción propia de dominio + cierre garantizado:**

```animacion
j02-excepciones
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Open["try (LectorInventario lector)"] --> Run["lector.despachar(10, 4)"]
  Run -->|"throw StockInsuficienteException"| Close["1. lector.close() automático"]
  Close --> Catch["2. catch captura el mensaje exacto"]
```

[Laboratorio visual interactivo: Flujo de excepciones y try-with-resources](/visuals/temas/java/modulo-3-excepciones.html)

**Archivo — `DemoExcepciones.java`**

```java
// Excepción propia de dominio: transporta SKU, pedido y disponible con claridad
class StockInsuficienteException extends Exception {
    StockInsuficienteException(String sku, int pedido, int disponible) {
        super("Sin stock para " + sku + ": pediste " + pedido + ", disponible " + disponible);
    }
}

// AutoCloseable permite cerrar el recurso automáticamente al salir del try-with-resources
class LectorInventario implements AutoCloseable {
    private final String origen;

    LectorInventario(String origen) {
        this.origen = origen;
        System.out.println("Abriendo recurso: " + origen);
    }

    void despachar(String sku, int pedido, int disponible) throws StockInsuficienteException {
        if (pedido > disponible) {
            throw new StockInsuficienteException(sku, pedido, disponible);
        }
        System.out.println("Despachado " + sku + " x" + pedido);
    }

    @Override
    public void close() {
        System.out.println("Cerrando recurso automáticamente: " + origen);
    }
}

public class DemoExcepciones {
    public static void main(String[] args) {
        // close() se ejecuta automáticamente antes de entrar al bloque catch
        try (LectorInventario lector = new LectorInventario("bodega-norte")) {
            lector.despachar("CAF-001", 10, 4);
        } catch (StockInsuficienteException ex) {
            System.out.println("Error de dominio capturado: " + ex.getMessage());
        }
    }
}
```

```bash
javac DemoExcepciones.java && java DemoExcepciones
```

```salida
Abriendo recurso: bodega-norte
Cerrando recurso automáticamente: bodega-norte
Error de dominio capturado: Sin stock para CAF-001: pediste 10, disponible 4
```

#### Comprueba que funciona

1. Prueba llamar `lector.despachar("CAF-001", 2, 4)` y comprueba que `close()` también se ejecuta al terminar normalmente.
2. **Si no ves eso:** revisa que `LectorInventario` declara `implements AutoCloseable`.

---

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Excepciones, excepciones de dominio y try-with-resources», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 4: Genéricos seguros: clases, métodos y comodines (? extends / ? super) · Aplicación · 50 min

#### Explicación

Los **genéricos** (`<T>`) te permiten escribir un algoritmo una vez (por ejemplo `primeroOError(List<T>)`) con seguridad de tipos comprobada al compilar, evitando casts peligrosos en tiempo de ejecución.

Sin embargo, `List<Integer>` **no** es subtipo de `List<Number>` porque los genéricos son invariantes. Para escribir métodos flexibles aplicas la regla **PECS** (*Producer Extends, Consumer Super*): si un método solo **lee** valores numéricos de la lista usa `List<? extends Number>`; si el método solo **escribe** enteros dentro de ella usa `List<? super Integer>`.

#### Ejemplos

**Recorrido interactivo — dominar PECS (`? extends` / `? super`) sin errores de compilación:**

```animacion
j02-genericos
```

**Archivo — `DemoGenericosPecs.java`**

```java
import java.util.ArrayList;
import java.util.List;

public class DemoGenericosPecs {
    static <T> T primeroOError(List<T> lista) {
        if (lista.isEmpty()) throw new IllegalArgumentException("Lista vacía");
        return lista.getFirst();
    }

    // Producer Extends: solo leemos valores numéricos
    static double sumar(List<? extends Number> numeros) {
        double total = 0;
        for (Number n : numeros) {
            total += n.doubleValue();
        }
        return total;
    }

    // Consumer Super: insertamos enteros de forma segura
    static void agregarEnteros(List<? super Integer> destino) {
        destino.add(10);
        destino.add(20);
    }

    public static void main(String[] args) {
        List<Integer> cantidades = new ArrayList<>(List.of(2, 5));
        agregarEnteros(cantidades);
        System.out.println("Primero: " + primeroOError(cantidades));
        System.out.println("Cantidades actualizadas: " + cantidades);
        System.out.println("Suma (Integer): " + sumar(cantidades));
        System.out.println("Suma (Double): " + sumar(List.of(14.9, 8.5)));
    }
}
```

```bash
javac DemoGenericosPecs.java && java DemoGenericosPecs
```

```salida
Primero: 2
Cantidades actualizadas: [2, 5, 10, 20]
Suma (Integer): 37.0
Suma (Double): 23.4
```

#### Comprueba que funciona

1. Ejecuta `DemoGenericosPecs` y observa cómo `sumar` acepta tanto `List<Integer>` como `List<Double>`. **Debes ver:** `Suma (Integer): 37.0` y `Suma (Double): 23.4`.
2. Intenta agregar `numeros.add(1);` dentro de `sumar(List<? extends Number> numeros)` y compila: Java lo bloqueará para proteger la seguridad de tipos de un `List<Double>`.
3. **Si no ves eso:** recuerda PECS: `? extends` produce valores para leer; `? super` consume valores que insertas.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si en `DemoColecciones.java` reemplazas la línea `Set<String> skusUnicos = new LinkedHashSet<>(carrito);` por `List<String> skusUnicos = new ArrayList<>(carrito);`, ¿seguirá eliminando `"CAF-001"` repetido?
2. **Comprueba:** imprimirá tres elementos (`[CAF-001, PAN-002, CAF-001]`) porque `List` permite duplicados mientras `Set` garantiza unicidad; restaura `LinkedHashSet`.

**Para ir más allá:** consulta la guía oficial de [Java Collections Framework](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/doc-files/coll-index.html) y [Java Generics Wildcards](https://docs.oracle.com/javase/tutorial/java/generics/wildcards.html).

### Tema 5: Nulos bajo control con JSpecify · Experto · 50 min

#### Explicación

`NullPointerException` es el fallo más común en Java porque el tipo `String` no dice si puede ser `null`. **JSpecify** son anotaciones estándar para decirlo: con `@NullMarked` nada es `null` salvo lo marcado con `@Nullable`.

Las anotaciones por sí solas no revisan nada: una herramienta las lee. Aquí es **NullAway**, que corre dentro del compilador y convierte el posible fallo en un error **antes de ejecutar**. En un proyecto real se configura en Gradle o Maven.

#### Ejemplos

```animacion
jx-jspecify
```

**Preparación** (descarga las herramientas en la carpeta del ejercicio)

```bash
mkdir -p lib
curl -sSfLo lib/error_prone_core.jar https://repo1.maven.org/maven2/com/google/errorprone/error_prone_core/2.54.0/error_prone_core-2.54.0-with-dependencies.jar
curl -sSfLo lib/nullaway.jar https://repo1.maven.org/maven2/com/uber/nullaway/nullaway/0.14.4/nullaway-0.14.4.jar
curl -sSfLo lib/jspecify.jar https://repo1.maven.org/maven2/org/jspecify/jspecify/1.0.0/jspecify-1.0.0.jar
curl -sSfLo lib/dataflow.jar https://repo1.maven.org/maven2/org/checkerframework/dataflow-nullaway/4.5.0/dataflow-nullaway-4.5.0.jar
curl -sSfLo lib/checker-qual.jar https://repo1.maven.org/maven2/org/checkerframework/checker-qual/4.0.0/checker-qual-4.0.0.jar
```

`Cliente.java`

```java
import org.jspecify.annotations.NullMarked;
import org.jspecify.annotations.Nullable;

@NullMarked   // aquí nada es null salvo que se diga
public class Cliente {
    static @Nullable String buscarCorreo(int id) {
        return id == 1 ? "ana@aurora.co" : null;
    }

    public static void main(String[] args) {
        String correo = buscarCorreo(1);
        System.out.println(correo.length());
    }
}
```

`revisar.sh`

```bash
#!/bin/sh
# Compila con Error Prone + NullAway: los fallos de null salen al compilar
P=jdk.compiler/com.sun.tools.javac
javac \
  -J--add-exports=$P.api=ALL-UNNAMED -J--add-exports=$P.file=ALL-UNNAMED \
  -J--add-exports=$P.main=ALL-UNNAMED -J--add-exports=$P.model=ALL-UNNAMED \
  -J--add-exports=$P.parser=ALL-UNNAMED -J--add-exports=$P.processing=ALL-UNNAMED \
  -J--add-exports=$P.tree=ALL-UNNAMED -J--add-exports=$P.util=ALL-UNNAMED \
  -J--add-opens=$P.code=ALL-UNNAMED -J--add-opens=$P.comp=ALL-UNNAMED \
  -XDcompilePolicy=simple --should-stop=ifError=FLOW -XDaddTypeAnnotationsToSymbol=true \
  -processorpath lib/error_prone_core.jar:lib/nullaway.jar:lib/dataflow.jar:lib/checker-qual.jar \
  -cp lib/jspecify.jar -d out \
  "-Xplugin:ErrorProne -XepDisableAllChecks -Xep:NullAway:ERROR -XepOpt:NullAway:OnlyNullMarked=true" \
  "$@"
```

```bash
sh revisar.sh Cliente.java
```

```salida
Cliente.java:12: error: [NullAway] dereferenced expression 'correo' is @Nullable
```

#### Comprueba que funciona

1. El compilador señala la línea donde usas `correo` sin comprobarlo.
2. **Rompe y comprueba · 3 min:** envuelve la línea en `if (correo != null) { ... }` y repite: ya no hay error. Cambiar `buscarCorreo(2)` por `(1)` no basta, porque el tipo sigue diciendo que puede ser `null`.

**Si no ves eso:** los cinco `.jar` deben estar en `lib/`; `ls -l lib` no debe mostrar archivos vacíos.

## Autoevaluación del capítulo

```practica
id: jv2-set
pregunta: ¿Qué colección NO permite elementos duplicados?
texto: Set
pista: Modela un conjunto matemático.
paso: List permite duplicados y mantiene orden de inserción.
paso: Set rechaza duplicados; por eso sirve para elementos únicos.
```

```practica
id: jv2-equals
pregunta: ¿Por qué es peligroso usar un objeto MUTABLE como clave de un HashMap?
opciones:
- Ocupa más memoria
- [x] Si cambia tras insertarlo, su hashCode cambia y ya no se encuentra
- Es más lento siempre
- No compila
pista: El HashMap ubica por hashCode al insertar.
paso: El mapa guarda la clave en el bucket de su hashCode actual.
paso: Si la clave muta, su nuevo hashCode apunta a otro bucket y se pierde.
```
