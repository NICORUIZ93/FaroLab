# Módulo 0: Tus primeros programas: variables, decisiones, bucles y métodos

**Objetivo:** pasar de cero experiencia a escribir, compilar y ejecutar programas reales en **Java 25 LTS** que guardan datos tipados, operan dinero con exactitud en centavos, toman decisiones limpias, repiten tareas con bucles, organizan lógica en métodos reutilizables y protegen arreglos contra mutaciones accidentales.

**Sigues con:** [Módulo 1: Objetos y modelado del dominio: clases, records, interfaces, sealed y enum](/curso/java/1).


**Si usas Mac (una sola vez en todo el curso):** para que la Terminal ignore comentarios `#` al pegar comandos en cualquier ventana futura, ejecuta una vez:

```bash
echo 'setopt interactivecomments' >> ~/.zshrc && source ~/.zshrc
```

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#java)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este curso usa **Java**. Escribes el código en VS Code o **IntelliJ IDEA**, en archivos `.java` (nunca `.txt`), y lo compilas y ejecutas con el JDK. Lo que debes instalar está más abajo en este módulo.

## Aprende construyendo

### Tema 1: Qué es un programa y tu primer saludo en pantalla · Fundamentos · 35 min

#### Explicación

Un **programa** es una receta precisa escrita en un archivo de texto que tu computadora sigue línea por línea. En Java ese proceso ocurre en dos pasos: primero el compilador **`javac`** revisa tu archivo `.java` para detectar errores antes de arrancar, y luego la máquina virtual **`java`** (JVM) ejecuta las instrucciones traducidas.

![Ciclo de compilación y ejecución en Java y la JVM](/content/figures/editorial/java-ciclo-jvm.svg)

Observa las tres etapas: escribes .java, javac lo traduce a bytecode .class y la JVM lo ejecuta en cualquier sistema operativo.

Regla fundamental desde el minuto uno: si dentro del archivo escribes `public class Hola`, el archivo en disco debe llamarse exactamente **`Hola.java`** (respetando mayúsculas y minúsculas). Todo lo que escribas dentro de `main` se ejecuta en orden.

Antes de programar, instala **JDK 25 LTS (Eclipse Temurin)** según tu sistema operativo:

| Sistema operativo | Comando oficial de instalación |
|---|---|
| **Windows 11/10** (PowerShell) | `winget install -e --id EclipseAdoptium.Temurin.25.JDK` |
| **macOS** (Terminal + Homebrew) | `brew install --cask temurin@25` |
| **Linux** (Ubuntu / Debian) | `sudo apt update && sudo apt install -y curl zip && curl -s "https://get.sdkman.io" \| bash` |

#### Ejemplos

**Recorrido interactivo — del error típico de nombre de archivo a tu primer saludo real:**

```animacion
j00-primer-saludo
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Src["1. Escribes Hola.java"] -->|"javac Hola.java"| Byte["2. Bytecode Hola.class"]
  Byte -->|"java Hola"| Out["3. Salida en pantalla"]
```

[Laboratorio visual interactivo: Cómo Java compila y ejecuta tu código en la JVM](/visuals/temas/java/modulo-0-jvm-pipeline.html)

**Archivo — `~/labs/java/tienda-aurora/Hola.java`**

```java
// El nombre de la clase pública DEBE coincidir exactamente con el archivo Hola.java
public class Hola {
    // Punto de entrada estándar desde donde la JVM arranca la ejecución
    public static void main(String[] args) {
        System.out.println("Hola, bienvenido a Tienda Aurora");
    }
}
```

```bash
mkdir -p ~/labs/java/tienda-aurora && cd ~/labs/java/tienda-aurora
javac Hola.java && java Hola
```

```salida
Hola, bienvenido a Tienda Aurora
```

**Nombres que aparecen aquí por primera vez:**

- `mkdir`: crea carpetas; con `-p` crea también las intermedias.

#### Comprueba que funciona

1. Ejecuta `java --version` y `javac --version` en tu terminal. **Debes ver:** versión `25` (o `21+`) sin mensajes de comando no encontrado.
2. **Si no ves eso:** cierra y vuelve a abrir la terminal tras instalar Temurin para recargar la variable `PATH`.

---

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Qué es un programa y tu primer saludo en pantalla», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 2: Variables: guardar textos y números en cajas con etiqueta · Fundamentos · 40 min

#### Explicación

Una **variable** es una caja con nombre y un **tipo estricto** que guarda un dato en memoria. Java es de **tipado estático**: si declaras una caja `int cantidad`, el compilador jamás te dejará meter un texto `"tres"` dentro por accidente, atrapando errores antes de que lleguen al usuario.

Los cuatro tipos básicos que usarás todos los días en **Tienda Aurora** son `String` (texto entre comillas dobles), `int` (enteros pequeños como cantidades), `long` (enteros grandes con sufijo `L` para centavos o IDs) y `boolean` (`true` o `false` para condiciones).

#### Ejemplos

**Recorrido interactivo — por qué el tipado estático te protege antes de ejecutar:**

```animacion
j00-variables
```

**Archivo — `~/labs/java/tienda-aurora/Variables.java`**

```java
public class Variables {
    public static void main(String[] args) {
        String cliente = "Ana Gómez";
        int cantidad = 3;
        // Usamos `long` con sufijo L para guardar dinero exacto en centavos (evita errores de double)
        long precioCentavos = 1490L;
        boolean envioGratis = cantidad >= 3; // Regla booleana evaluada al asignar
        long totalCentavos = cantidad * precioCentavos;

        System.out.println(cliente + " compra " + cantidad + " uds.");
        System.out.println("Total: " + totalCentavos + " centavos | Envío gratis: " + envioGratis);
    }
}
```

```bash
javac Variables.java && java Variables
```

```salida
Ana Gómez compra 3 uds.
Total: 4470 centavos | Envío gratis: true
```

#### Comprueba que funciona

1. Cambia `cantidad = 2;` y vuelve a compilar y ejecutar. **Debes ver:** `Total: 2980 centavos | Envío gratis: false`.
2. **Si no ves eso:** recuerda volver a ejecutar `javac Variables.java` después de cada edición antes de correr `java Variables`.

---

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Variables: guardar textos y números en cajas con etiqueta», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 3: Centavos exactos, textos limpios y leer datos desde teclado · Fundamentos · 45 min

#### Explicación

Uno de los errores más costosos en software financiero es usar **`double`** para guardar dinero: los números decimales en binario no representan exactamente `0.1` ni `0.2`, por lo que `0.1 + 0.2` da `0.30000000000000004`. La solución profesional desde el primer día es operar dinero en **centavos enteros (`long`)** (o `BigDecimal`, que verás en el Módulo 4).

El segundo fallo clásico de principiantes es comparar `String` con `==`: en Java `==` compara direcciones de memoria, no letras. Para comparar el contenido de dos textos usa siempre **`.equals(...)`** tras limpiar espacios con `.trim()`.

#### Ejemplos

**Recorrido interactivo — ver el error real de `double` y corregirlo con `long` + `.equals()`:**

```animacion
j00-centavos-texto
```

**Archivo — `~/labs/java/tienda-aurora/DineroYTexto.java`**

```java
public class DineroYTexto {
    public static void main(String[] args) {
        // double pierde precisión binaria (0.1 + 0.2 != 0.3 exacto)
        double mal = 0.1 + 0.2;
        long bien = 10L + 20L; // Sumar centavos enteros nunca produce decimales basura
        String entrada = "  café  ";
        String limpio = entrada.trim().toUpperCase(); // Normaliza espacios y mayúsculas antes de comparar

        System.out.println("Con double (impreciso): " + mal);
        System.out.println("Con centavos long (exacto): " + bien + " centavos");
        // Siempre compara contenido de Strings con .equals(), nunca con ==
        System.out.println("Texto limpio: [" + limpio + "] | ¿Igual a CAFÉ?: " + limpio.equals("CAFÉ"));
    }
}
```

```bash
javac DineroYTexto.java && java DineroYTexto
```

```salida
Con double (impreciso): 0.30000000000000004
Con centavos long (exacto): 30 centavos
Texto limpio: [CAFÉ] | ¿Igual a CAFÉ?: true
```

#### Comprueba que funciona

1. **Si no ves eso:** revisa que el archivo esté guardado en codificación UTF-8 para conservar tildes como `É`.

---

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Centavos exactos, textos limpios y leer datos desde teclado», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 4: Decisiones claras con if/else y switch expresión · Fundamentos · 45 min

#### Explicación

Para elegir entre varias tarifas o estados, Java moderno ofrece **`switch` como expresión con flechas (`->`)**. A diferencia del `switch` antiguo con dos puntos (`:`), la forma con flechas **nunca cae al caso siguiente por accidente (*fall-through*)**, devuelve un valor directamente a una variable y el compilador te obliga a cubrir todos los casos con `default`.

Combina `switch` expresión para tablas de reglas discretas (como zonas de envío) con `if` claros y planos para condiciones de umbral (como envío gratis a partir de `$50.00`).

#### Ejemplos

**Recorrido interactivo — por qué el `switch` con flechas elimina bugs de `break` olvidado:**

```animacion
j00-decisiones
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Zona["Zona = SUR"] --> Sw{"switch (zona)"}
  Sw -->|"CENTRO"| C["300 centavos"]
  Sw -->|"NORTE, SUR"| NS["500 centavos"]
  Sw -->|"default"| D["800 centavos"]
```

**Archivo — `~/labs/java/tienda-aurora/Decisiones.java`**

```java
public class Decisiones {
    public static void main(String[] args) {
        String zona = "SUR";
        long subtotal = 4200L;
        // switch expresión con flechas (->): devuelve un valor y no requiere break (sin fall-through)
        long envio = switch (zona) {
            case "CENTRO" -> 300L;
            case "NORTE", "SUR" -> 500L; // Múltiples etiquetas en una sola rama
            default -> 800L;              // Obligatorio para cubrir cualquier otro valor
        };
        // Beneficio comercial sobre umbral mínimo de compra
        if (subtotal >= 5000L) {
            envio = 0L;
        }
        System.out.println("Zona: " + zona + " | Envío: " + envio + " | Total: " + (subtotal + envio));
    }
}
```

```bash
javac Decisiones.java && java Decisiones
```

```salida
Zona: SUR | Envío: 500 | Total: 4700
```

#### Comprueba que funciona

1. Cambia `subtotal = 5500L;` y re-ejecuta. **Debes ver:** `Envío: 0 | Total: 5500`.
2. **Si no ves eso:** revisa que la rama `default -> 800L;` termine con punto y coma después de la llave de cierre `};` del `switch`.

---

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Decisiones claras con if/else y switch expresión», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 5: Bucles (for, while, for-each) y métodos reutilizables · Fundamentos · 50 min

#### Explicación

Cuando una lista tiene 3 o 3.000 precios, no copias y pegas sumas: usas un bucle **`for-each`** (`for (long valor : valores)`) que recorre cada elemento de forma legible sin riesgo de equivocarte con los índices.

Para que `main` no se convierta en un muro ilegible, divide cada tarea en un **método** con un nombre claro, parámetros explícitos y un único resultado (`sumarCentavos`, `aplicarDescuento`, `formatearPesos`). Así puedes leer `main` como un resumen en español y reutilizar cada método donde haga falta.

#### Ejemplos

**Recorrido interactivo — construir el cotizador en 3 métodos limpios:**

```animacion
j00-bucles-metodos
```

**Archivo — `~/labs/java/tienda-aurora/BuclesYMetodos.java`**

```java
public class BuclesYMetodos {
    public static void main(String[] args) {
        long[] precios = {1490L, 2500L, 990L};
        // main lee como una historia clara delegando el detalle a métodos pequeños
        long subtotal = sumarCentavos(precios);
        long total = aplicarDescuento(subtotal, 10);

        System.out.println("Subtotal: " + formatearPesos(subtotal));
        System.out.println("Total con 10% dto: " + formatearPesos(total));
    }

    // for-each recorre todos los precios sin riesgo de desbordar índices
    static long sumarCentavos(long[] valores) {
        long suma = 0L;
        for (long valor : valores) {
            suma += valor;
        }
        return suma;
    }

    // Opera enteros antes de dividir para evitar pérdida prematura de precisión
    static long aplicarDescuento(long centavos, int porcentaje) {
        return centavos - (centavos * porcentaje / 100);
    }

    static String formatearPesos(long centavos) {
        return String.format("$%d.%02d", centavos / 100, centavos % 100);
    }
}
```

```bash
javac BuclesYMetodos.java && java BuclesYMetodos
```

```salida
Subtotal: $49.80
Total con 10% dto: $44.82
```

#### Comprueba que funciona

1. Agrega un cuarto precio `1020L` al arreglo `precios` y vuelve a ejecutar sin tocar ningún método. **Debes ver:** `Subtotal: $60.00` y `Total con 10% dto: $54.00`.
2. **Si no ves eso:** revisa que `precios` use el sufijo `L` en los literales `long`.

---

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Bucles (for, while, for-each) y métodos reutilizables», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 6: Arreglos (arrays): índices, recorrido seguro y copias defensivas · Fundamentos · 45 min

#### Explicación

Un **arreglo** (`String[]`, `long[]`) guarda una secuencia fija de elementos numerados desde **`0`** hasta **`arreglo.length - 1`**. Pedir la posición `arreglo.length` provoca inmediatamente una excepción **`ArrayIndexOutOfBoundsException`**.

Además, asignar `String[] otro = originales;` **no duplica** el arreglo: ambas variables apuntan a la misma memoria y modificar `otro[0]` altera `originales[0]`. Cuando quieras proteger tus datos originales, crea siempre una **copia defensiva** con **`Arrays.copyOf(originales, originales.length)`**.

#### Ejemplos

**Recorrido interactivo — del error `ArrayIndexOutOfBoundsException` a la copia defensiva:**

```animacion
j00-arreglos
```

**Archivo — `~/labs/java/tienda-aurora/ArreglosSeguros.java`**

```java
import java.util.Arrays;

public class ArreglosSeguros {
    public static void main(String[] args) {
        String[] originales = {"Café 500g", "Taza Pro", "Filtro V60"};
        // Arrays.copyOf duplica el arreglo en memoria para aislar mutaciones posteriores
        String[] copia = Arrays.copyOf(originales, originales.length);
        copia[0] = "MODIFICADO"; // Solo altera la copia, nunca `originales`

        System.out.println("Original intacto: " + Arrays.toString(originales));
        System.out.println("Copia modificada: " + Arrays.toString(copia));
    }
}
```

```bash
javac ArreglosSeguros.java && java ArreglosSeguros
```

```salida
Original intacto: [Café 500g, Taza Pro, Filtro V60]
Copia modificada: [MODIFICADO, Taza Pro, Filtro V60]
```

#### Comprueba que funciona

1. Comprueba que la última posición válida de un arreglo de 3 elementos es el índice `2` (`originales.length - 1`).
2. **Si no ves eso:** confirma el `import java.util.Arrays;` en la primera línea del archivo.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

3. **Predice:** si cambias `Arrays.copyOf(originales, originales.length)` por `String[] copia = originales;` y luego ejecutas `copia[0] = "MODIFICADO";`, ¿qué imprimirá `Original intacto`?
4. **Comprueba:** haz el cambio, compila y ejecuta; verás que `originales[0]` también cambió a `MODIFICADO` porque compartían referencia en memoria. Restaura `Arrays.copyOf(...)` para proteger el arreglo original.

## Autoevaluación del capítulo

```practica
id: jv0-indice
pregunta: En int[] a = new int[5], ¿cuál es el índice del ÚLTIMO elemento válido?
respuesta: 4
tolerancia: 0
pista: Los índices empiezan en 0.
paso: Un arreglo de tamaño 5 tiene índices de 0 a 4.
paso: El último válido es 4; a[5] lanzaría una excepción.
```

```practica
id: jv0-dinero
pregunta: Para manejar dinero con centavos exactos, ¿qué conviene usar en vez de double?
opciones:
- float
- [x] enteros de centavos (long) o BigDecimal
- double con redondeo manual
- String
pista: double tiene errores de redondeo binario.
paso: double no representa exactamente 0.10 ni 0.20.
paso: Se usan centavos en long o BigDecimal para exactitud.
```
