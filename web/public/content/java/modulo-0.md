# Módulo 0: Tus primeros programas: variables, decisiones, bucles y métodos

**Al terminar podrás** escribir un programa en Java, ejecutarlo y hacer que guarde datos, calcule, decida y repita tareas. No necesitas haber programado antes.

**Sigues con:** [Módulo 1: Objetos y modelado del dominio: clases, records, interfaces, sealed y enum](/curso/java/1).

## Prepara tu computador (una sola vez)

Necesitas dos cosas:

1. **Un editor**, donde escribes el código: Visual Studio Code (code.visualstudio.com). Si no lo has usado, sigue la guía [Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#java).
2. **El JDK 25**, el programa que entiende Java. Abre la terminal (en Windows se llama PowerShell; en Mac y Linux, Terminal), pega la línea de tu sistema y pulsa Enter:

| Sistema | Línea para instalar |
|---|---|
| Windows 10 u 11 | `winget install -e --id EclipseAdoptium.Temurin.25.JDK` |
| macOS (requiere Homebrew, de brew.sh) | `brew install --cask temurin@25` |
| Linux (Ubuntu o Debian) | `sudo apt update && sudo apt install -y openjdk-25-jdk` |

Cierra la terminal, ábrela de nuevo y escribe `javac --version`. Debe responder algo como `javac 25`. Si responde «comando no encontrado», repite la instalación y vuelve a abrir la terminal.

**Crea la carpeta del curso.** Aquí guardarás todos los archivos:

```bash
mkdir -p ~/labs/java/tienda-aurora
cd ~/labs/java/tienda-aurora
```

`mkdir -p` crea la carpeta y `cd` entra en ella. El símbolo `~` significa «tu carpeta personal». Cada vez que abras una terminal nueva, repite la línea `cd`.

**Solo en Mac:** para poder pegar líneas que tengan comentarios con `#`, ejecuta una vez `echo 'setopt interactivecomments' >> ~/.zshrc && source ~/.zshrc`.

## Aprende construyendo

### Tema 1: Qué es un programa y tu primer saludo en pantalla · Fundamentos · 35 min

#### Explicación

Un **programa** es una lista de instrucciones que escribes en un archivo de texto. El computador las sigue en orden, de arriba abajo.

En Java son dos pasos:

1. `javac Hola.java` **traduce** tu archivo y avisa si hay errores de escritura.
2. `java Hola` **ejecuta** la traducción y ves el resultado.

Tu primer archivo tiene tres partes. Por ahora escríbelas tal cual; las irás entendiendo en el curso:

- `public class Hola { ... }`: el contenedor del programa. El nombre (`Hola`) tiene que ser igual al del archivo (`Hola.java`), con la misma mayúscula.
- `public static void main(String[] args) { ... }`: el punto de arranque. Java empieza a ejecutar aquí.
- `System.out.println("...");`: muestra en pantalla lo que va entre comillas. Cada instrucción termina en `;`.

#### Ejemplos

**Recorrido interactivo — del error típico de nombre de archivo a tu primer saludo real:**

```animacion
j00-primer-saludo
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
javac Hola.java && java Hola
```

```salida
Hola, bienvenido a Tienda Aurora
```

#### Comprueba que funciona

1. Ejecuta `java --version` y `javac --version` en tu terminal. **Debes ver:** versión `25` (o `21+`) sin mensajes de comando no encontrado.
2. **Si no ves eso:** cierra y vuelve a abrir la terminal tras instalar Temurin para recargar la variable `PATH`.

---
### Tema 2: Variables: guardar textos y números en cajas con etiqueta · Fundamentos · 40 min

#### Explicación

Una **variable** es un nombre que guarda un dato para usarlo después. En Java, al crearla dices qué **tipo** de dato va a guardar, y no puede cambiar de tipo.

| Tipo | Guarda | Ejemplo |
|---|---|---|
| `String` | texto, entre comillas dobles | `"Ana"` |
| `int` | número entero | `3` |
| `long` | número entero muy grande; se escribe con `L` al final | `1490L` |
| `boolean` | verdadero o falso | `true` |

Para crearla escribes tipo, nombre, `=` y el valor: `int cantidad = 3;`. Si intentas `int cantidad = "tres";`, `javac` no te deja continuar, y así encuentras el error antes de ejecutar.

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
### Tema 3: Centavos exactos, textos limpios y leer datos desde teclado · Fundamentos · 45 min

#### Explicación

**Dinero.** El tipo para números con decimales se llama `double`, y no es exacto: para Java, `0.1 + 0.2` da `0.30000000000000004`. Por eso aquí el dinero se guarda en **centavos**, con números enteros: $14.90 se guarda como `1490L`.

**Textos.** Para saber si dos textos dicen lo mismo se usa `.equals(...)`, no `==`. El signo `==` pregunta si son el mismo objeto en memoria, y dos textos iguales pueden ser objetos distintos.

**Limpieza.** `.trim()` quita los espacios de las puntas y `.toUpperCase()` pasa a mayúsculas. Así `"  café  "` y `"CAFÉ"` se pueden comparar.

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
### Tema 4: Decisiones claras con if/else y switch expresión · Fundamentos · 45 min

#### Explicación

Un programa **decide** qué hacer según los datos.

**`if`** ejecuta lo que está entre llaves solo si la condición es cierta. `if (subtotal >= 5000L)` se lee «si el subtotal es 5000 o más».

**`switch`** elige un valor según varios casos. Cada caso se escribe `case "NORTE" -> 500L;`: si la zona es NORTE, el resultado es 500. `default` es la respuesta para cualquier otro valor.

Usa `switch` cuando comparas un mismo dato contra una lista de valores, e `if` cuando preguntas por un rango, como «mayor que».

#### Ejemplos

**Recorrido interactivo — por qué el `switch` con flechas elimina bugs de `break` olvidado:**

```animacion
j00-decisiones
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
### Tema 5: Bucles (for, while, for-each) y métodos reutilizables · Fundamentos · 50 min

#### Explicación

Un **bucle** repite instrucciones. `for (long valor : valores)` se lee «para cada valor de la lista `valores`», y funciona igual con 3 precios que con 3000.

Un **método** es un bloque de instrucciones con nombre, que escribes una vez y usas cuando quieras. En `static long sumarCentavos(long[] valores)`:

- `sumarCentavos` es el nombre.
- `long[] valores` es lo que recibe: una lista de números.
- el primer `long` es el tipo de lo que devuelve, y `return` entrega ese resultado.

`static` permite llamarlo directamente desde `main`. El Módulo 1 explica la diferencia.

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
### Tema 6: Arreglos (arrays): índices, recorrido seguro y copias defensivas · Fundamentos · 45 min

#### Explicación

Un **arreglo** es una lista de tamaño fijo. `String[]` es una lista de textos y `long[]` una lista de números.

Cada elemento tiene una posición que **empieza en 0**. En una lista de 3, las posiciones son 0, 1 y 2. Pedir la posición 3 detiene el programa con el error `ArrayIndexOutOfBoundsException`.

Escribir `String[] copia = originales;` **no crea otra lista**: son dos nombres para la misma, y lo que cambies en una se ve en la otra. Para tener una copia de verdad usa `Arrays.copyOf(originales, originales.length)`.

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
