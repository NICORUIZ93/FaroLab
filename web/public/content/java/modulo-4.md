# Módulo 3: Archivos, fechas, dinero y texto con la librería estándar

Lees y escribes archivos con NIO.2, generas JSON, manejas fechas con zonas horarias, dinero exacto con `BigDecimal` y validas texto con expresiones regulares. Cierra con el **Taller 4**: importar un CSV de ventas y producir un resumen en JSON.

## Aprende construyendo

### Tema 1: NIO.2 moderno: Path, Files y UTF-8 explícito · Básico · 40 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- construir rutas portables entre Windows, macOS y Linux con `Path.of(...)`
- leer y escribir texto con `Files.writeString` y `Files.readString` especificando `StandardCharsets.UTF_8`
- crear directorios seguros con `Files.createDirectories` sin depender de separadores manuales

**Problema real:** Un archivo CSV con tildes (`Café`) se guarda en Windows con codificación local y al abrirlo en un servidor Linux aparece corrupto (`CafÃ©`).

**Modelo mental:** `Path` es la dirección postal de un archivo (solo texto estructurado, no abre nada) y `Files` es el mensajero que realmente lee, crea, copia o borra en el disco usando siempre UTF-8.

#### Cómo funciona

```mermaid
flowchart LR
  Path["Path.of('datos', 'catalogo.csv')"] --> Dir["Files.createDirectories(parent)"]
  Dir --> Write["Files.writeString(..., UTF_8)"]
  Write --> Read["Files.readString(..., UTF_8)"]
```

1. **Construir rutas sin `/` fijos:** `Path.of("datos", "catalogo.csv")` funciona igual en Windows y Linux.
2. **Asegurar carpetas padres:** `Files.createDirectories(ruta.getParent())` evita `NoSuchFileException` si la carpeta aún no existe.
3. **Fijar UTF-8 siempre:** Pasar `StandardCharsets.UTF_8` garantiza tildes y `ñ` consistentes en cualquier máquina.

#### Conceptos clave
- **NIO.2 (`java.nio.file`):** API moderna de sistema de archivos en Java centrada en `Path` y métodos estáticos de `Files`.
- **UTF-8:** Codificación universal de texto recomendada para todo archivo, API y base de datos.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y Crea `ExportadorCatalogo.java` en `~/labs/java/tienda-aurora` para escribir y volver a leer un CSV con UTF-8:

```java
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

public class ExportadorCatalogo {
    public static void main(String[] args) throws IOException {
        Path archivo = Path.of("datos", "catalogo.csv");
        Files.createDirectories(archivo.getParent());

        String contenido = """
                sku,nombre,precio_centavos
                CAF-001,Café de origen,1490
                TAZ-002,Taza cerámica,2990
                """;

        Files.writeString(archivo, contenido, StandardCharsets.UTF_8);
        String leido = Files.readString(archivo, StandardCharsets.UTF_8);
        System.out.println("Archivo guardado en: " + archivo.toAbsolutePath().getFileName());
        System.out.print(leido);
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
javac ExportadorCatalogo.java && java ExportadorCatalogo
```

Usamos un *text block* (`"""`) para escribir el CSV sin `
` manuales, creamos la subcarpeta `datos` si no existe y fijamos `StandardCharsets.UTF_8` al escribir y leer.

**Salida esperada:**
```text
Archivo guardado en: catalogo.csv
sku,nombre,precio_centavos
CAF-001,Café de origen,1490
TAZ-002,Taza cerámica,2990
```

> **Trampa común:** Concatenar rutas manualmente con `"datos\" + nombre` rompe la ejecución en Linux y macOS; usa siempre `Path.of(...)` o `ruta.resolve(...)`.

**Si algo falla:**
- **`AccessDeniedException`:** Comprueba que estás ejecutando dentro de tu carpeta de usuario `~/labs/java/tienda-aurora` y no en una carpeta del sistema.

#### Ejercicio verificable 1
¿Por qué es buena práctica pasar `StandardCharsets.UTF_8` al leer y escribir archivos de texto en Java?

**Respuesta esperada:** Para garantizar que tildes y caracteres especiales se codifiquen igual en cualquier sistema operativo

</details>

### Tema 2: Procesar archivos grandes en streaming con Files.lines · Intermedio · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- leer archivos línea a línea con `Files.lines(path)` dentro de `try-with-resources`
- evitar `OutOfMemoryError` causado por cargar gigabytes completos con `Files.readAllLines`
- combinar `Files.lines` con `Stream` para filtrar y resumir registros en memoria constante

**Problema real:** Un proceso nocturno carga un log de 4 GB con `Files.readAllLines` en un contenedor de 512 MB y el servidor muere instantáneamente con `OutOfMemoryError: Java heap space`.

**Modelo mental:** `readAllLines` intenta meter todo el río en una piscina; `Files.lines` coloca un molino en la orilla y procesa el agua conforme pasa, usando casi la misma memoria para 10 líneas que para 10 millones.

#### Cómo funciona

```mermaid
flowchart LR
  Disk["datos/catalogo.csv"] -->|"try (Stream<String> lineas = Files.lines(...))"| Pipe["skip(1) -> parsear -> sumar"]
  Pipe --> Close["Cierre automático del archivo"]
```

1. **Abrir `Files.lines` dentro de `try (...)`:** Un `Stream` respaldado por disco mantiene un descriptor abierto, así que SIEMPRE va en `try-with-resources`.
2. **Saltar cabecera:** `.skip(1)` ignora la fila `sku,nombre,precio_centavos` sin índices manuales.
3. **Reducir al vuelo:** Parseas cada línea y sumas con `mapToLong(...).sum()` sin construir listas intermedias.

#### Conceptos clave
- **Streaming de I/O:** Procesamiento incremental de datos conforme se leen, con consumo de memoria acotado O(1).

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y Crea `LectorStreaming.java` para procesar en streaming el archivo `datos/catalogo.csv` creado en el Tema 1:

```java
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.stream.Stream;

public class LectorStreaming {
    public static void main(String[] args) throws IOException {
        Path archivo = Path.of("datos", "catalogo.csv");
        try (Stream<String> lineas = Files.lines(archivo, StandardCharsets.UTF_8)) {
            long sumaPrecios = lineas
                .skip(1)
                .filter(l -> !l.isBlank())
                .map(l -> l.split(","))
                .mapToLong(cols -> Long.parseLong(cols[2].trim()))
                .sum();
            System.out.printf("Suma del catálogo leído en streaming: %.2f%n", sumaPrecios / 100.0);
        }
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
javac LectorStreaming.java && java LectorStreaming
```

El bloque `try (Stream<String> lineas = ...)` cierra el archivo al salir aunque ocurra un `NumberFormatException`. Solo existe una línea en RAM a la vez.

**Salida esperada:**
```text
Suma del catálogo leído en streaming: 44.80
```

> **Trampa común:** Llamar a `Files.lines(archivo)` sin `try-with-resources`: deja descriptores abiertos hasta que falle el sistema con `Too many open files`.

**Si algo falla:**
- **`NoSuchFileException: datos/catalogo.csv`:** Ejecuta primero `java ExportadorCatalogo` del Tema 1 en la misma carpeta `~/labs/java/tienda-aurora`.

#### Ejercicio verificable 2
¿Por qué `Files.lines(path)` debe envolverse obligatoriamente en un bloque `try-with-resources`?

**Respuesta esperada:** Porque mantiene abierto un descriptor de archivo del sistema operativo que debe cerrarse al terminar el Stream

</details>

### Tema 3: Contratos JSON seguros: mapeo limpio y escape de caracteres · Intermedio · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- diseñar contratos JSON limpios separados del estado interno de dominio
- entender cómo Jackson serializa `record`s en proyectos Gradle/Spring y cómo escapar caracteres en JSON puro
- evitar inyección de JSON al construir respuestas estructuradas

**Problema real:** Un código concatena `"{"nombre":"" + nombre + ""}"`; un cliente escribe `Taza "Pro"` con comillas dobles y rompe el JSON de toda la respuesta HTTP.

**Modelo mental:** Serializar a JSON no es pegar texto: es traducir tipos estructurados (`String`, números, booleanos) respetando reglas estrictas de comillas y escapes (`"`, `\`, `\n`), trabajo que delegamos a un serializador bien diseñado.

#### Cómo funciona

```mermaid
flowchart LR
  Rec["record ProductoDto(sku, nombre, precio)"] --> Esc["Serializador / Jackson ObjectMapper"]
  Esc --> Json["JSON: sku=CAF-001, nombre=Taza Pro, precio=2990"]
```

1. **Usar DTOs inmutables:** Un `record ProductoDto` define exactamente qué campos salen al exterior sin filtrar campos internos.
2. **Escapar caracteres especiales:** Las comillas `"` y barras `\` dentro de textos deben escaparse siempre (`\"` y `\\`).
3. **Adoptar Jackson en proyectos Gradle:** En cuanto uses Gradle (Módulo 5) `new ObjectMapper().writeValueAsString(dto)` maneja mapas, fechas ISO-8601 y `record`s automáticamente.

#### Conceptos clave
- **DTO (Data Transfer Object):** Objeto inmutable (`record`) que define el contrato exacto enviado o recibido en formato JSON.
- **Serialización:** Conversión de un objeto en memoria a una secuencia de texto o bytes (como JSON) para guardarlo o transmitirlo.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y Crea `SerializadorJson.java` para comprobar cómo escapar correctamente comillas y saltos de línea al serializar un DTO sin dependencias externas:

```java
record ProductoDto(String sku, String nombre, long precioCentavos) {}

public class SerializadorJson {
    static String escapar(String texto) {
        return texto.replace("\\", "\\\\")
                    .replace("\"", "\\\"")
                    .replace("\n", "\\n");
    }

    static String aJson(ProductoDto dto) {
        return "{\"sku\":\"" + escapar(dto.sku())
             + "\",\"nombre\":\"" + escapar(dto.nombre())
             + "\",\"precioCentavos\":" + dto.precioCentavos() + "}";
    }

    public static void main(String[] args) {
        ProductoDto taza = new ProductoDto("TAZ-002", "Taza \"Aurora\" Pro", 2990L);
        System.out.println(aJson(taza));
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
javac SerializadorJson.java && java SerializadorJson
```

La función `escapar` protege `\`, `"` y `\n` para que el JSON generado sea siempre sintácticamente válido. En el Módulo 5 sustituirás esta función manual por Jackson (`com.fasterxml.jackson.databind.ObjectMapper`).

**Salida esperada:**
```text
{"sku":"TAZ-002","nombre":"Taza \"Aurora\" Pro","precioCentavos":2990}
```

**Trampa común:** Serializar directamente entidades de base de datos o usar `ObjectMapper` en producción sin registrar `JavaTimeModule` para `LocalDate`/`Instant`.

**Si algo falla:**
- **Comillas mal escapadas al compilar:** Recuerda que dentro de una cadena Java `"` produce una comilla literal y `\` produce una barra literal.

#### Ejercicio verificable 3
¿Por qué es peligroso construir JSON concatenando cadenas sin escapar los textos que provienen del usuario?

**Respuesta esperada:** Porque comillas o saltos de línea en la entrada rompen la sintaxis JSON o permiten inyectar campos

</details>

#### Detecta el error
Un endpoint compara tokens con `if (token == "secreto")` y devuelve `false` aunque el texto sea idéntico. ¿Qué compara `==` en objetos Java frente a `.equals()`?

### Tema 4: Fechas y zonas horarias sin errores con java.time · Básico · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- elegir entre `LocalDate`, `Instant` y `ZonedDateTime` según el dato de negocio
- sumar días laborables saltando sábados y domingos sin tocar las APIs obsoletas `Date`/`Calendar`
- almacenar eventos de auditoría siempre en UTC (`Instant`) y formatear a zona local solo al mostrar

**Problema real:** Un pedido hecho a las 23:30 en Bogotá se guarda como fecha local del servidor en UTC y aparece facturado al día siguiente rompiendo el cierre contable.

**Modelo mental:** `LocalDate` es un día en el calendario de pared (sin hora ni zona, ej. cumpleaños); `Instant` es un punto exacto universal en la línea del tiempo (UTC); `ZonedDateTime` es ese instante visto desde el reloj de una ciudad concreta (`America/Bogota`).

#### Cómo funciona

```mermaid
flowchart LR
  Ins["Instant (UTC universal)"] -->|"atZone(America/Bogota)"| Zon["ZonedDateTime local"]
  Loc["LocalDate (2026-12-04)"] -->|"sumarDiasHabiles(3)"| Ent["2026-12-09 (sin fin de semana)"]
```

1. **Escoger el tipo correcto:** Fecha de entrega -> `LocalDate`; momento de pago -> `Instant`; cita en ciudad -> `ZonedDateTime`.
2. **Sumar días hábiles:** Iteras avanzando `.plusDays(1)` y solo cuentas cuando el día no es `SATURDAY` ni `SUNDAY`.
3. **Inyectar `Clock` al testear:** En producción usas `Clock.systemUTC()` y en pruebas `Clock.fixed(...)` para resultados deterministas.

#### Conceptos clave
- **`Instant`:** Instante exacto en la escala UTC independiente de husos horarios, ideal para marcas de tiempo en BD.
- **`LocalDate`:** Fecha de calendario (año-mes-día) sin hora ni zona horaria.

[Laboratorio visual interactivo: Concurrencia, hilos y sincronización en Java](/visuals/temas/java/modulo-5-concurrencia.html)

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y Crea `FechasEntrega.java` en `~/labs/java/tienda-aurora` para calcular entregas en días hábiles y convertir `Instant` a zona horaria:

```java
import java.time.*;

public class FechasEntrega {
    static LocalDate sumarDiasHabiles(LocalDate inicio, int diasHabiles) {
        LocalDate fecha = inicio;
        int sumados = 0;
        while (sumados < diasHabiles) {
            fecha = fecha.plusDays(1);
            DayOfWeek d = fecha.getDayOfWeek();
            if (d != DayOfWeek.SATURDAY && d != DayOfWeek.SUNDAY) sumados++;
        }
        return fecha;
    }

    public static void main(String[] args) {
        LocalDate compra = LocalDate.of(2026, 12, 4); // Viernes
        LocalDate entrega = sumarDiasHabiles(compra, 3);
        ZonedDateTime horaBogota = Instant.parse("2026-12-05T04:30:00Z")
            .atZone(ZoneId.of("America/Bogota"));

        System.out.println("Compra viernes -> entrega (+3 hábiles): " + entrega);
        System.out.println("UTC 04:30 en Bogotá                   : " + horaBogota.toLocalDateTime());
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
javac FechasEntrega.java && java FechasEntrega
```

Del viernes 4 de diciembre sumando 3 días hábiles se salta sábado 5 y domingo 6, entregando el miércoles 9. Además `04:30Z` equivale a `23:30` del día anterior en Bogotá (UTC-5).

**Salida esperada:**
```text
Compra viernes -> entrega (+3 hábiles): 2026-12-09
UTC 04:30 en Bogotá                   : 2026-12-04T23:30
```

> **Trampa común:** Usar `LocalDateTime.now()` para guardar timestamps en base de datos: pierde la zona horaria y falla en cambios de horario de verano o servidores en distinta región.

**Si algo falla:**
- **`ZoneRulesException: Unknown time-zone ID`:** Usa identificadores IANA oficiales como `America/Bogota`, `America/Mexico_City` o `Europe/Madrid`, nunca abreviaturas ambiguas como `CST`.

#### Ejercicio verificable 1
¿Qué clase de `java.time` debes usar para guardar el instante exacto en UTC en que se procesó un pago?

**Respuesta esperada:** Instant

</details>

### Tema 5: Dinero y tasas exactas con BigDecimal y RoundingMode · Intermedio · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- construir `BigDecimal` desde `String` y nunca desde `double`
- especificar escala y `RoundingMode.HALF_EVEN` al dividir para evitar `ArithmeticException`
- comparar montos con `compareTo(...) == 0` en lugar de `equals(...)`

**Problema real:** Un desarrollador escribe `new BigDecimal(0.1)` (pasando `double`) y compara `new BigDecimal("10.0").equals(new BigDecimal("10.00"))` obteniendo `false` porque tienen diferente escala.

**Modelo mental:** `BigDecimal` recuerda tanto los dígitos como la cantidad de decimales (`scale`). Por eso `new BigDecimal("10.0")` y `new BigDecimal("10.00")` tienen distinto `equals()`, pero `compareTo` devuelve `0` (iguales numéricamente).

#### Cómo funciona

```mermaid
flowchart LR
  Str["new BigDecimal('100.00')"] --> Div["divide(3, 2, RoundingMode.HALF_EVEN)"]
  Div --> Res["33.33 exacto sin ArithmeticException"]
```

1. **Construir desde texto:** Usa siempre `new BigDecimal("19.99")` o `BigDecimal.valueOf(1999, 2)`.
2. **Fijar redondeo al dividir:** `monto.divide(cuotas, 2, RoundingMode.HALF_EVEN)` evita error por decimales periódicos (`10 / 3`).
3. **Comparar con `compareTo`:** `a.compareTo(b) == 0` compara valor numérico ignorando ceros a la derecha.

#### Conceptos clave
- **`RoundingMode.HALF_EVEN`:** Redondeo bancario que redondea mitades exactas hacia el número par más cercano, minimizando sesgo acumulado.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y Crea `FinanzasBigDecimal.java` para calcular impuestos, cuotas con redondeo bancario y comparación segura:

```java
import java.math.BigDecimal;
import java.math.RoundingMode;

public class FinanzasBigDecimal {
    public static void main(String[] args) {
        BigDecimal subtotal = new BigDecimal("100.00");
        BigDecimal tasaIva = new BigDecimal("0.19");
        BigDecimal total = subtotal.add(subtotal.multiply(tasaIva)).setScale(2, RoundingMode.HALF_EVEN);
        BigDecimal cuota = total.divide(new BigDecimal("3"), 2, RoundingMode.HALF_EVEN);

        BigDecimal a = new BigDecimal("119.0");
        BigDecimal b = new BigDecimal("119.00");

        System.out.println("Total con IVA: " + total + " | Cuota (1/3): " + cuota);
        System.out.println("equals(119.0 vs 119.00)   : " + a.equals(b));
        System.out.println("compareTo == 0            : " + (a.compareTo(b) == 0));
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
javac FinanzasBigDecimal.java && java FinanzasBigDecimal
```

Fíjate en la salida: `equals` devuelve `false` por diferencia de escala (`1` vs `2` decimales), mientras `compareTo == 0` confirma que ambos valen exactamente `119`.

**Salida esperada:**
```text
Total con IVA: 119.00 | Cuota (1/3): 39.67
equals(119.0 vs 119.00)   : false
compareTo == 0            : true
```

> **Trampa común:** Llamar `a.divide(b)` sin `RoundingMode` en divisiones inexactas como `10 / 3`: lanza `ArithmeticException: Non-terminating decimal expansion`.

**Si algo falla:**
- **`new BigDecimal(0.1)` imprime `0.10000000000000000555...`:** Pasa siempre `"0.1"` entre comillas como `String`.

#### Ejercicio verificable 2
¿Por qué `new BigDecimal("10.0").equals(new BigDecimal("10.00"))` devuelve `false` y cómo se comparan correctamente por valor numérico?

**Respuesta esperada:** Porque equals compara también la escala; por valor numérico se comparan con compareTo(...) == 0

</details>

### Tema 6: Expresiones regulares eficientes con Pattern precompilado · Intermedio · 40 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- precompilar expresiones regulares en constantes `private static final Pattern`
- extraer grupos nombrados con `Matcher` de forma legible
- evitar expresiones con retroceso catastrófico (*ReDoS*) sobre entradas de usuario

**Problema real:** Un filtro valida SKUs y extrae prefijo + número usando `substring(0, 3)` y `substring(4)`, rompiéndose apenas un código cambia de longitud o llega mal formado.

**Modelo mental:** `Pattern` es el molde troquelado una sola vez (inmutable y seguro entre hilos) y `Matcher` es la inspección individual de cada cadena contra ese molde.

#### Cómo funciona

```mermaid
flowchart LR
  Pat["static final Pattern SKU = ^[A-Z]{3}-(?<num>\d{3,5})$"] --> Mat["SKU.matcher('CAF-0042')"]
  Mat -->|"matches() == true"| Grp["group('num') -> '0042'"]
```

1. **Precompilar como constante:** `private static final Pattern SKU = Pattern.compile("^(?<prefijo>[A-Z]{3})-(?<num>\\d{3,5})$");`
2. **Usar grupos con nombre:** `(?<prefijo>...)` evita depender de números mágicos como `group(1)`.
3. **Anclar y acotar longitudes:** Anclar con `^...$` y acotar `{3,5}` previene ataques ReDoS por backtracking exponencial.

#### Conceptos clave
- **`Pattern`:** Representación compilada e inmutable de una expresión regular en Java, segura para compartir entre hilos.
- **ReDoS:** Denegación de servicio causada por expresiones regulares ambiguas (`(a+)+`) que tardan segundos o minutos en evaluar una entrada maliciosa.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y Crea `ValidadorRegex.java` para validar y desarmar SKUs usando un `Pattern` precompilado con grupos nombrados:

```java
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class ValidadorRegex {
    private static final Pattern SKU_PATTERN =
        Pattern.compile("^(?<prefijo>[A-Z]{3})-(?<numero>\\d{3,5})$");

    static void inspeccionar(String candidato) {
        Matcher m = SKU_PATTERN.matcher(candidato);
        if (m.matches()) {
            System.out.println("Válido   -> prefijo=" + m.group("prefijo") + ", numero=" + m.group("numero"));
        } else {
            System.out.println("Inválido -> " + candidato);
        }
    }

    public static void main(String[] args) {
        inspeccionar("CAF-0042");
        inspeccionar("caf-42");
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
javac ValidadorRegex.java && java ValidadorRegex
```

`SKU_PATTERN` se compila una única vez al cargar la clase. `m.matches()` exige que TODA la cadena cumpla el patrón y extrae `prefijo` y `numero` por nombre.

**Salida esperada:**
```text
Válido   -> prefijo=CAF, numero=0042
Inválido -> caf-42
```

**Trampa común:** Olvidar llamar a `m.matches()` o `m.find()` antes de invocar `m.group(...)`: lanza `IllegalStateException: No match found`.

**Si algo falla:**
- **`illegal escape character` al escribir `\d`:** Dentro de cadenas Java la barra invertida se escribe doble (`"\\d"`), tal como en nuestro patrón `SKU_PATTERN`.

#### Ejercicio verificable 3
¿Por qué conviene declarar un `Pattern` como `static final` en lugar de llamar a `String.matches(regex)` dentro de un bucle?

**Respuesta esperada:** Porque Pattern.compile compila la expresión una sola vez y es thread-safe, evitando recompilarla en cada iteración

</details>

#### Detecta el error
Un método llama `optionalUsuario.get().getEmail()` sin verificar `isPresent()` ni usar `orElseThrow()`. ¿Qué excepción rompe la petición cuando no existe el registro?

## Taller 4: Importar un CSV de ventas y producir un resumen JSON

> **Qué vas a construir:** un importador que lee `ventas.csv`, descarta las líneas con SKU inválido usando una expresión regular, convierte la hora UTC al **día de Bogotá**, suma con `BigDecimal` sin perder centavos, calcula el IVA y escribe `resumen.json`.
> **Tiempo:** 60 min · **Probado con:** JDK 25. Las salidas de este taller son reales.

```mermaid
flowchart LR
  CSV["ventas.csv"] -->|"Files.lines"| V{"¿SKU válido?<br/>(regex)"}
  V -- "no" --> R["rechazadas"]
  V -- "sí" --> T["Instant UTC → día Bogotá<br/>precio × cantidad (BigDecimal)"]
  T --> A["TreeMap por día"] --> J["resumen.json<br/>(Files.writeString)"]
```

### Paso 0. Crea el archivo de entrada

En `~/labs/java/tienda-aurora`, crea `ventas.csv` con este contenido exacto. La cuarta venta tiene un SKU mal escrito a propósito.

```text
fecha_utc,sku,cantidad,precio_unitario
2026-03-01T14:20:00Z,TEC-1042,2,45.00
2026-03-01T23:30:00Z,MOU-0007,3,19.90
2026-03-02T03:15:00Z,MON-3001,1,899.00
2026-03-02T15:00:00Z,teclado,1,45.00
2026-03-02T16:45:00Z,AUD-0420,2,129.50
```

Las fechas terminan en `Z`: están en UTC, como las guardan casi todos los servidores. Bogotá está 5 horas atrás, así que la venta del Monitor (`2026-03-02T03:15Z`) ocurrió en Bogotá el **1 de marzo a las 22:15**. El reporte debe contarla en el día 1.

### Paso 1. Constantes que se crean una sola vez

Crea `ImportarVentas.java`:

```java
import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.regex.Pattern;
import java.util.stream.Stream;

public class ImportarVentas {

    static final Pattern SKU = Pattern.compile("[A-Z]{3}-\\d{4}");
    static final ZoneId BOGOTA = ZoneId.of("America/Bogota");
    static final BigDecimal IVA = new BigDecimal("0.19");

    record Linea(LocalDate dia, String sku, BigDecimal total) {}

    public static void main(String[] args) throws IOException {
        // Pasos 2 a 4
    }
}
```

| Constante | Por qué así |
|---|---|
| `Pattern.compile(...)` en `static final` | Compilar una regex es costoso; se hace una vez y se reutiliza en cada línea. `[A-Z]{3}-\d{4}` exige 3 mayúsculas, guion y 4 dígitos. |
| `ZoneId.of("America/Bogota")` | Usa la zona por nombre, nunca `-05:00` fijo: así funciona igual en países con horario de verano. |
| `new BigDecimal("0.19")` con **texto** | `new BigDecimal(0.19)` (con `double`) guarda `0.1899999999999999911...`. |

### Paso 2. Lee y clasifica cada línea

```java
        Path entrada = Path.of("ventas.csv");
        Path salida = Path.of("resumen.json");

        List<Linea> validas = new ArrayList<>();
        List<String> rechazadas = new ArrayList<>();

        try (Stream<String> lineas = Files.lines(entrada, StandardCharsets.UTF_8)) {
            lineas.skip(1).forEach(texto -> {
                String[] c = texto.split(",");
                if (!SKU.matcher(c[1]).matches()) {
                    rechazadas.add(texto);
                    return;
                }
                LocalDate dia = Instant.parse(c[0]).atZone(BOGOTA).toLocalDate();
                BigDecimal total = new BigDecimal(c[3]).multiply(new BigDecimal(c[2]));
                validas.add(new Linea(dia, c[1], total));
            });
        }
```

`Files.lines` lee el archivo **línea por línea** sin cargarlo entero en memoria (sirve igual para 5 líneas que para 5 millones). Va en `try (...)` porque mantiene el archivo abierto mientras se recorre. `skip(1)` salta el encabezado. El `return` dentro de la lambda solo termina esa línea, no el programa.

### Paso 3. Suma por día y calcula el IVA

```java
        Map<LocalDate, BigDecimal> porDia = new TreeMap<>();
        for (Linea l : validas) {
            porDia.merge(l.dia(), l.total(), BigDecimal::add);
        }
        BigDecimal subtotal = porDia.values().stream().reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal iva = subtotal.multiply(IVA).setScale(2, RoundingMode.HALF_EVEN);
```

`1307.70 × 0.19 = 248.4630`. `setScale(2, HALF_EVEN)` lo deja en `248.46` con el redondeo bancario, el que usan los sistemas contables: en un empate (…5) redondea al par más cercano para no inflar sistemáticamente los totales.

### Paso 4. Escribe el JSON

```java
        StringBuilder json = new StringBuilder("{\n  \"ventasPorDia\": {\n");
        int i = 0;
        for (var e : porDia.entrySet()) {
            json.append("    \"").append(e.getKey()).append("\": ").append(e.getValue().toPlainString());
            json.append(++i < porDia.size() ? ",\n" : "\n");
        }
        json.append("  },\n")
            .append("  \"subtotal\": ").append(subtotal.toPlainString()).append(",\n")
            .append("  \"iva\": ").append(iva.toPlainString()).append(",\n")
            .append("  \"total\": ").append(subtotal.add(iva).toPlainString()).append(",\n")
            .append("  \"lineasRechazadas\": ").append(rechazadas.size()).append("\n}\n");

        Files.writeString(salida, json, StandardCharsets.UTF_8);

        System.out.println("Líneas válidas: " + validas.size() + " | rechazadas: " + rechazadas);
        System.out.println("Escrito " + salida.toAbsolutePath().getFileName() + " (" + Files.size(salida) + " bytes)");
```

Aquí armas el JSON a mano para ver qué es por dentro. En el Capítulo 5 lo reemplazarás por Jackson, que además escapa comillas y caracteres especiales.

### Paso 5. Ejecuta y revisa

```bash
java ImportarVentas.java
cat resumen.json
```

En Windows (PowerShell) usa `type resumen.json` en lugar de `cat`.

**Salida real:**
```text
Líneas válidas: 4 | rechazadas: [2026-03-02T15:00:00Z,teclado,1,45.00]
Escrito resumen.json (165 bytes)
```

**Contenido real de `resumen.json`:**
```json
{
  "ventasPorDia": {
    "2026-03-01": 1048.70,
    "2026-03-02": 259.00
  },
  "subtotal": 1307.70,
  "iva": 248.46,
  "total": 1556.16,
  "lineasRechazadas": 1
}
```

**Comprueba el día 1:** Teclado `90.00` + Mouse `59.70` + Monitor `899.00` = `1048.70`. El Monitor está ahí porque en Bogotá aún era 1 de marzo. Si te sale `149.70` en el día 1 y `1158.00` en el día 2, olvidaste convertir a la zona de Bogotá.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| `NoSuchFileException: ventas.csv` | Ejecutas `java` desde otra carpeta | `cd ~/labs/java/tienda-aurora` y vuelve a ejecutar; `Path.of("ventas.csv")` es relativo a donde estás. |
| `DateTimeParseException` | La fecha del CSV no termina en `Z` o tiene espacios | `Instant.parse` exige el formato ISO completo `2026-03-01T14:20:00Z`. |
| `NumberFormatException` en `BigDecimal` | El precio usa coma decimal (`45,00`) | El CSV usa punto decimal; la coma es el separador de columnas. |
| Totales como `1048.7000000001` | Usaste `double` en algún paso | Todo el cálculo debe ir en `BigDecimal`, creado desde texto. |
| `unreported exception IOException` | Falta `throws IOException` en `main` | Las operaciones de archivo declaran esa excepción verificada. |

### Retos para afianzar

1. Escribe las líneas rechazadas en `rechazadas.csv` con `Files.write(Path, List<String>)`.
2. Añade al JSON el SKU más vendido por unidades.
3. Acepta también SKU en minúscula convirtiéndolos con `toUpperCase()` **antes** de validar, y explica por qué eso cambia el número de rechazadas.
