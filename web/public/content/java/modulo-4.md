# Módulo 4: Archivos, fechas, dinero y texto con la librería estándar

**Objetivo:** manipular archivos de texto en **Java 25** sin depender de la codificación del sistema operativo (**NIO.2 + UTF-8**), procesar archivos grandes en memoria constante con `Files.lines`, generar contratos JSON sin romperse por comillas, calcular zonas horarias exactas con **`java.time`**, operar montos decimales con **`BigDecimal`** y validar formatos eficientemente con **`Pattern`** precompilado.

**Vienes de:** [Módulo 3: Lambdas, Streams y Optional](/curso/java/3).

**Sigues con:** [Módulo 5: Construcción de proyectos con Gradle (y contraste con Maven)](/curso/java/5).

## Aprende construyendo

### Tema 1: NIO.2 moderno: Path, Files y UTF-8 explícito · Integración · 35 min

#### Explicación

En sistemas reales un archivo creado en Windows no puede corromper las tildes (`Café Bogotá ñ`) al abrirse en un contenedor Linux. Clases antiguas como `FileWriter` usan el juego de caracteres por defecto de cada sistema operativo si no se lo indicas.

La API moderna **NIO.2** (`java.nio.file`) representa rutas con **`Path.of(...)`** y ofrece métodos directos y limpios en **`Files`** (`Files.writeString`, `Files.readString`) pasando siempre **`StandardCharsets.UTF_8`** de forma explícita.

#### Ejemplos

**Recorrido interactivo — evitar texto corrupto usando NIO.2 y UTF-8 explícito:**

```animacion
j04-nio2
```

[Laboratorio visual interactivo: Lectura y escritura moderna con NIO.2](/visuals/temas/java/modulo-6-io.html)

**Entiende cada herramienta de este módulo antes de programar:**

| Herramienta | Por qué existe | Qué se rompe si usas el equivalente viejo |
|---|---|---|
| `Files` + `StandardCharsets.UTF_8` | Garantiza acentos y eñes portables entre Windows, macOS y Linux | `FileWriter` sin charset corrompe tildes entre servidores |
| `Files.lines` en `try (...)` | Lee archivos gigantes línea a línea en streaming | `Files.readAllLines` carga todo en RAM y provoca `OutOfMemoryError` |
| `BigDecimal("texto")` + `RoundingMode` | Precisión decimal exacta en tasas, impuestos y montos | `double` o `new BigDecimal(0.1)` arrastran error binario |

**Archivo — `DemoNio2.java`**

```java
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

public class DemoNio2 {
    public static void main(String[] args) throws IOException {
        Path directorio = Files.createTempDirectory("aurora-nio");
        // resolve() une segmentos usando el separador nativo del SO (/ o \) sin concatenar Strings
        Path archivo = directorio.resolve("notas.txt");

        // Siempre pasa StandardCharsets.UTF_8 explícito para no depender del encoding del servidor
        Files.writeString(archivo, "Café Bogotá — Pedido #1 (ñ)", StandardCharsets.UTF_8);
        String contenido = Files.readString(archivo, StandardCharsets.UTF_8);

        System.out.println("Archivo leído en UTF-8: " + contenido);
        Files.deleteIfExists(archivo);
        Files.deleteIfExists(directorio);
    }
}
```

```bash
javac DemoNio2.java && java DemoNio2
```

```salida
Archivo leído en UTF-8: Café Bogotá — Pedido #1 (ñ)
```

#### Comprueba que funciona

1. **Si no ves eso:** verifica que pasaste `StandardCharsets.UTF_8` tanto al escribir como al leer.

---

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «NIO.2 moderno: Path, Files y UTF-8 explícito», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 2: Procesar archivos grandes en streaming con Files.lines · Integración · 35 min

#### Explicación

`Files.readString` y `Files.readAllLines` son cómodos para archivos pequeños, pero si intentas leer un archivo CSV de ventas de 2 GB entero en una lista dentro de un contenedor de 512 MB, el programa muere con `OutOfMemoryError`.

**`Files.lines(path, StandardCharsets.UTF_8)`** devuelve un `Stream<String>` perezoso que lee una línea a la vez en memoria constante. Como abre un descriptor de archivo del sistema operativo, es **obligatorio** envolverlo en `try (Stream<String> lineas = Files.lines(...))` para cerrarlo al terminar.

#### Ejemplos

**Recorrido interactivo — sumar un CSV línea por línea sin cargar el archivo entero:**

```animacion
j04-files-lines
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  CSV["ventas.csv en disco"] -->|"try (Files.lines)"| Str["Stream<String> perezoso"]
  Str -->|"skip(1) -> filter -> mapToLong -> sum()"| Tot["3460 centavos (RAM constante)"]
```

**Archivo — `DemoFilesLines.java`**

```java
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.stream.Stream;

public class DemoFilesLines {
    public static void main(String[] args) throws IOException {
        Path csv = Files.createTempFile("ventas-aurora", ".csv");
        Files.writeString(csv, "sku,centavos\nCAF-001,1490\nPAN-002,850\nTE-003,1120\n", StandardCharsets.UTF_8);

        // try-with-resources obligatorio: Files.lines mantiene abierto el descriptor en disco
        try (Stream<String> lineas = Files.lines(csv, StandardCharsets.UTF_8)) {
            long total = lineas.skip(1)                 // Salta la fila de encabezados
                    .filter(l -> !l.isBlank())          // Ignora saltos vacíos al final del archivo
                    .mapToLong(l -> Long.parseLong(l.split(",")[1]))
                    .sum();
            System.out.println("Total CSV procesado en streaming: " + total + " centavos");
        } finally {
            Files.deleteIfExists(csv);
        }
    }
}
```

```bash
javac DemoFilesLines.java && java DemoFilesLines
```

```salida
Total CSV procesado en streaming: 3460 centavos
```

#### Comprueba que funciona

1. Ejecuta `DemoFilesLines` y verifica la suma (`1490 + 850 + 1120 = 3460`). **Debes ver:** `Total CSV procesado en streaming: 3460 centavos`.
2. **Si no ves eso:** revisa que `Files.lines` está dentro del paréntesis de `try (...)` para cerrar el archivo antes de borrarlo.

---

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Procesar archivos grandes en streaming con Files.lines», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 3: Contratos JSON seguros: mapeo limpio y escape de caracteres · Integración · 35 min

#### Explicación

En Java estándar (antes de usar librerías como Jackson en Spring Boot), un error clásico es construir JSON concatenando strings directamente (`"{\"cliente\":\"" + nombre + "\"}"`). Apenas un cliente se llama `Ana "La Jefe"` o incluye un salto de línea `\n`, el JSON queda corrupto y rompe al receptor.

Si construyes JSON manualmente en utilidades sin dependencias externas, debes aplicar siempre una función dedicada que escape comillas (`\"`), barras (`\\`) y caracteres de control (`\n`, `\r`, `\t`).

#### Ejemplos

**Recorrido interactivo — comparar concatenación rota vs contrato JSON escapado:**

```animacion
j04-json-seguro
```

**Archivo — `DemoJsonSeguro.java`**

```java
public class DemoJsonSeguro {
    // Escapa caracteres de control y comillas antes de incrustar texto de usuario en JSON
    static String escaparJson(String texto) {
        if (texto == null) return "";
        StringBuilder sb = new StringBuilder(texto.length() + 8);
        for (int i = 0; i < texto.length(); i++) {
            char c = texto.charAt(i);
            switch (c) {
                case '"' -> sb.append("\\\"");
                case '\\' -> sb.append("\\\\");
                case '\n' -> sb.append("\\n");
                case '\r' -> sb.append("\\r");
                case '\t' -> sb.append("\\t");
                default -> sb.append(c);
            }
        }
        return sb.toString();
    }

    public static void main(String[] args) {
        String clientePeligroso = "Ana \"La Jefe\"\nBogotá";
        String jsonRoto = "{\"cliente\":\"" + clientePeligroso + "\"}";
        String jsonValido = "{\"cliente\":\"" + escaparJson(clientePeligroso) + "\"}";

        System.out.println("Concatenación rota (inválida): " + jsonRoto);
        System.out.println("Contrato JSON seguro: " + jsonValido);
    }
}
```

```bash
javac DemoJsonSeguro.java && java DemoJsonSeguro
```

```salida
Concatenación rota (inválida): {"cliente":"Ana "La Jefe"
Bogotá"}
Contrato JSON seguro: {"cliente":"Ana \"La Jefe\"\nBogotá"}
```

#### Comprueba que funciona

1. Ejecuta `DemoJsonSeguro` y compara ambas líneas. **Debes ver:** la línea sin escapar parte el JSON en dos líneas con comillas sueltas, mientras `escaparJson` produce una sola línea JSON válida.
2. En aplicaciones empresariales (como verás en el curso de Spring Boot), delega siempre este mapeo a **Jackson**.
3. **Si no ves eso:** revisa que escapas la barra invertida `\\` además de las comillas `"`.

---

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Contratos JSON seguros: mapeo limpio y escape de caracteres», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 4: Fechas y zonas horarias sin errores con java.time · Integración · 40 min

#### Explicación

Guardar `LocalDateTime.now()` para un pago o una entrega es una trampa: `LocalDateTime` no sabe si son las `18:30` en Bogotá, en Madrid o en el servidor en Virginia (UTC). Cuando cruzas servidores en distintas zonas, los eventos aparecen desordenados cinco horas en el pasado o futuro.

La regla de oro en **`java.time`** es clara: persiste y transmite los instantes globales con **`Instant`** (UTC exacto, terminado en `Z`), y conviértelos a **`ZonedDateTime`** mediante un **`ZoneId`** oficial (`America/Bogota`, `Europe/Madrid`) únicamente en la interfaz del usuario.

#### Ejemplos

**Recorrido interactivo — almacenar `Instant` (UTC) y proyectar con `ZoneId`:**

```animacion
j04-java-time
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  UTC["Instant UTC: 2026-12-13T18:30:00Z"] -->|"atZone(America/Bogota)"| Bog["13:30:00-05:00"]
  UTC -->|"atZone(Europe/Madrid)"| Mad["19:30:00+01:00"]
```

**Archivo — `DemoFechas.java`**

```java
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;

public class DemoFechas {
    public static void main(String[] args) {
        // Instant guarda un punto único en la línea temporal UTC (terminado en Z), ideal para BD
        Instant pagoUtc = Instant.parse("2026-12-13T18:30:00Z");
        // Solo proyectamos a zona horaria IANA al mostrar al usuario final
        ZonedDateTime bogota = pagoUtc.atZone(ZoneId.of("America/Bogota"));
        ZonedDateTime madrid = pagoUtc.atZone(ZoneId.of("Europe/Madrid"));

        System.out.println("Instante guardado en BD (UTC): " + pagoUtc);
        System.out.println("Hora cliente Bogotá: " + bogota.format(DateTimeFormatter.ISO_OFFSET_DATE_TIME));
        System.out.println("Hora operador Madrid: " + madrid.format(DateTimeFormatter.ISO_OFFSET_DATE_TIME));
    }
}
```

```bash
javac DemoFechas.java && java DemoFechas
```

```salida
Instante guardado en BD (UTC): 2026-12-13T18:30:00Z
Hora cliente Bogotá: 2026-12-13T13:30:00-05:00
Hora operador Madrid: 2026-12-13T19:30:00+01:00
```

#### Comprueba que funciona

1. Ejecuta `DemoFechas` y observa que el mismo `Instant` corresponde simultáneamente a `13:30-05:00` en Bogotá y `19:30+01:00` en Madrid. **Debes ver:** las tres líneas de salida.
2. **Si no ves eso:** revisa que `pagoUtc` termina en `Z` para poder ser parseado por `Instant.parse(...)`.

---

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Fechas y zonas horarias sin errores con java.time», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 5: Dinero y tasas exactas con BigDecimal y RoundingMode · Integración · 40 min

#### Explicación

Para centavos enteros en una tienda local usamos `long`, pero cuando debes aplicar tasas porcentuales exactas (`0.19` de IVA, tipos de cambio o intereses) necesitas **`BigDecimal`**. Nunca pases un número `double` al constructor: `new BigDecimal(0.1)` hereda la aproximación binaria de IEEE 754 con decenas de decimales ocultos.

Construye siempre desde texto (`new BigDecimal("0.1")`) y aplica redondeo explícito con **`setScale(2, RoundingMode.HALF_EVEN)`** (redondeo bancario). Recuerda que `BigDecimal` es **inmutable**: `add()` y `multiply()` devuelven un objeto nuevo.

#### Ejemplos

**Recorrido interactivo — comparar `new BigDecimal(0.1)` frente a `new BigDecimal("0.1")`:**

```animacion
j04-bigdecimal
```

**Archivo — `DemoBigDecimal.java`**

```java
import java.math.BigDecimal;
import java.math.RoundingMode;

public class DemoBigDecimal {
    public static void main(String[] args) {
        // BigDecimal(0.1) hereda basura binaria de double; SIEMPRE construye desde String
        BigDecimal desdeDouble = new BigDecimal(0.1);
        BigDecimal desdeString = new BigDecimal("0.1");

        BigDecimal base = new BigDecimal("149.90");
        BigDecimal tasaIva = new BigDecimal("0.19");
        // BigDecimal es inmutable: fija escala de 2 decimales con redondeo bancario HALF_EVEN
        BigDecimal iva = base.multiply(tasaIva).setScale(2, RoundingMode.HALF_EVEN);
        BigDecimal total = base.add(iva);

        System.out.println("new BigDecimal(0.1):   " + desdeDouble);
        System.out.println("new BigDecimal(\"0.1\"): " + desdeString);
        System.out.println("IVA 19% (HALF_EVEN):   " + iva);
        System.out.println("Total exacto:          " + total);
    }
}
```

```bash
javac DemoBigDecimal.java && java DemoBigDecimal
```

```salida
new BigDecimal(0.1):   0.1000000000000000055511151231257827021181583404541015625
new BigDecimal("0.1"): 0.1
IVA 19% (HALF_EVEN):   28.48
Total exacto:          178.38
```

#### Comprueba que funciona

1. Para comparar montos iguales (`10.0` vs `10.00`), usa `a.compareTo(b) == 0` en lugar de `a.equals(b)`, porque `equals` exige también la misma escala decimal.
2. **Si no ves eso:** revisa que guardas el resultado de `base.add(iva)` en una variable porque `BigDecimal` no muta `this`.

---

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dinero y tasas exactas con BigDecimal y RoundingMode», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 6: Expresiones regulares eficientes con Pattern precompilado · Integración · 30 min

#### Explicación

Validar formatos como un código SKU (`^[A-Z]{3}-\d{3}$`: tres mayúsculas, guion y tres dígitos) con `texto.matches(...)` dentro de un bucle es ineficiente porque recompila la expresión regular en cada llamada.

La forma profesional en Java es compilar el patrón una única vez en una constante **`private static final Pattern`** (que es inmutable y segura entre múltiples hilos) y reutilizar `SKU_PATTERN.matcher(candidato).matches()`.

#### Ejemplos

**Recorrido interactivo — validar SKUs con `Pattern` precompilado:**

```animacion
j04-regex
```

**Archivo — `DemoRegex.java`**

```java
import java.util.List;
import java.util.regex.Pattern;

public class DemoRegex {
    // Precompilar el Pattern en constante static final evita recompilar la regex dentro de cada iteración
    private static final Pattern SKU_PATTERN = Pattern.compile("^[A-Z]{3}-\\d{3}$");

    public static void main(String[] args) {
        for (String candidato : List.of("CAF-001", "PAN-120", "caf-001", "CAF001")) {
            boolean valido = SKU_PATTERN.matcher(candidato).matches();
            System.out.println(candidato + " -> " + (valido ? "VÁLIDO" : "RECHAZADO"));
        }
    }
}
```

```bash
javac DemoRegex.java && java DemoRegex
```

```salida
CAF-001 -> VÁLIDO
PAN-120 -> VÁLIDO
caf-001 -> RECHAZADO
CAF001 -> RECHAZADO
```

#### Comprueba que funciona

1. **Si no ves eso:** revisa que incluiste los anclajes `^` (inicio) y `$` (fin) si deseas coincidir toda la cadena.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

2. **Predice:** si en `DemoBigDecimal.java` quitas `.setScale(2, RoundingMode.HALF_EVEN)` de `base.multiply(tasaIva)` e imprimes `iva`, ¿cuántos decimales devolverá `149.90 * 0.19`?
3. **Comprueba:** devolverá `28.4810` (4 decimales sin redondear), demostrando por qué todo impuesto y prorrateo financiero debe definir explícitamente su escala y modo de redondeo.

**Para ir más allá:** consulta la guía oficial de [java.nio.file.Files](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/nio/file/Files.html) y [java.time](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/time/package-summary.html).

## Autoevaluación del capítulo

```practica
id: jv4-bigdecimal
pregunta: Para sumar precios con exactitud (sin errores de redondeo), ¿qué tipo usas?
texto: BigDecimal
pista: double no sirve para dinero.
paso: double arrastra errores binarios al sumar decimales.
paso: BigDecimal representa los decimales con exactitud.
```

```practica
id: jv4-time
pregunta: Para manejar fechas con zonas horarias sin errores, ¿qué API moderna de Java usas?
texto: java.time
pista: Reemplazó a la antigua Date/Calendar.
paso: Date y Calendar eran propensos a errores y mutables.
paso: java.time (LocalDate, ZonedDateTime) es la API moderna e inmutable.
```
