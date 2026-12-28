# Módulo 0: Por qué código limpio

**Objetivo:** distinguir código sucio de código limpio en un programa real de Reparto, entender por qué leer cuesta más que escribir, reconocer la deuda técnica, aplicar la regla del boy scout y dejar listo Java 25 para ejecutar cada ejemplo del curso.

**Para practicar:** crea una carpeta `reparto` en tu escritorio, ábrela en tu editor, crea el archivo que diga cada ejemplo (por ejemplo `Reparto.java`), copia el código completo y en la terminal ejecuta `java Reparto.java`. Debe salir lo mismo que en el bloque de salida. El tema 5 explica cómo instalar Java 25 si aún no lo tienes.

**Sigues con:** [Módulo 1: Nombres que revelan intención](/curso/clean-code/1).

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#java)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este curso usa **Java**. Escribes el código en VS Code o **IntelliJ IDEA**, en archivos `.java` (nunca `.txt`), y lo compilas y ejecutas con el JDK. Lo que debes instalar está más abajo en este módulo.

## Aprende construyendo

### Tema 1: Código limpio (clean code) · Fundamentos · 15 min

#### Explicación

Piensa en dos cocinas que sirven el mismo plato: en una todo está rotulado y en su sitio; en la otra hay frascos sin nombre. Las dos cocinan, pero en la segunda el cocinero nuevo pierde horas. Con el código pasa igual. **Código limpio** (clean code) es código que otra persona entiende rápido y puede cambiar sin miedo a dañar algo.

En Reparto, la empresa de envíos de este curso, la tarifa de un envío es 5000 pesos de base, más 1200 por kilo, más 4000 si es express. Si el método que la calcula se llama `c` y recibe `t == 2`, nadie sabe qué cobra sin leerlo entero, y cada cambio de precio es un riesgo.

Se toma un programa que funciona y se le ponen nombres que dicen qué es cada cosa, sin cambiar lo que hace. En los ejemplos verás el programa sucio, el limpio y la misma salida en los dos.

#### Ejemplos

```animacion
cc00-sucio-limpio
```

**Ejemplo 1 · Un programa sucio que funciona**

Un programa que calcula la tarifa de dos envíos: uno normal de 1 kilo y uno express de 10 kilos.

`Reparto.java`

```java
// Versión inicial sin refactorizar: conserva la lógica exacta antes de limpiar nombres
public class Reparto {
    static long c(long p, int t) {
        long r = 5000 + p * 1200;
        // El código mágico 2 oculta la condición de envío express
        if (t == 2) r = r + 4000;
        return r;
    }

    public static void main(String[] args) {
        System.out.println(c(1, 1));
        System.out.println(c(10, 2));
    }
}
```

```salida
$ java Reparto.java
6200
21000
```

Las cuentas están bien: 5000 + 1200 = 6200 y 5000 + 12000 + 4000 = 21000. Pero para saber que `t == 2` significa «express» hay que leer el método por dentro.

**Ejemplo 2 · El mismo programa, limpio**

Lo mismo, con nombres que dicen qué es cada cosa y números con nombre.

`Reparto.java`

```java
// Centraliza las reglas de cobro para que cualquier ajuste de tarifa ocurra en un solo lugar
public class Reparto {
    static final long TARIFA_BASE = 5000;
    static final long PRECIO_POR_KILO = 1200;
    static final long RECARGO_EXPRESS = 4000;

    // Aplica la tarifa lineal por peso y suma el recargo solo cuando el envío es prioritario
    static long calcularTarifa(long kilos, boolean esExpress) {
        long tarifa = TARIFA_BASE + kilos * PRECIO_POR_KILO;
        if (esExpress) {
            tarifa += RECARGO_EXPRESS;
        }
        return tarifa;
    }

    public static void main(String[] args) {
        System.out.println(calcularTarifa(1, false));
        System.out.println(calcularTarifa(10, true));
    }
}
```

```salida
$ java Reparto.java
6200
21000
```

La salida es idéntica a la del ejemplo 1: limpiar no cambió lo que hace el programa. Ahora `calcularTarifa(10, true)` se lee solo: 10 kilos, express.

#### Comprueba que funciona

1. En tu carpeta `reparto`, guarda el código del ejemplo 1 como `Reparto.java` y ejecuta `java Reparto.java`. Debes ver: `6200` y, en la línea de abajo, `21000`.
2. Borra todo el archivo, pega el ejemplo 2 (el limpio), guarda y ejecuta otra vez `java Reparto.java`. Debes ver: las mismas dos líneas, `6200` y `21000`. Que no cambie nada es justo lo que demuestra que limpiar no alteró el programa.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Código limpio (clean code)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** la terminal no está parada en la carpeta `reparto` → entra con `cd` hasta la carpeta donde guardaste `Reparto.java` y repite. Si salen los números del intento anterior, el archivo no quedó guardado → guarda con Ctrl+S antes de ejecutar.

### Tema 2: El costo de leer frente a escribir · Fundamentos · 10 min

#### Explicación

Una receta se escribe una vez y se lee cada vez que alguien cocina. Si está escrita con abreviaturas que solo entiende quien la escribió, cada lectura cuesta. El código se parece: se escribe una vez y se lee muchas veces, al corregir un error, agregar una regla o revisar un cambio. Por eso el **costo de leer** pesa mucho más que el de escribir.

En Reparto, un llamado como `c(2, 3)` obliga a abrir el método para saber si el envío es express. Quien no lo abre se equivoca y cobra mal, sin que aparezca ningún error en pantalla.

Se compara el mismo envío escrito con el método sucio y con el limpio, y se ve cuál se entiende sin abrir nada.

#### Ejemplos

```animacion
cc00-leer
```

**Ejemplo 1 · Un error que se esconde en un número**

Alguien quiere cobrar un envío express de 2 kilos con el método sucio y escribe `c(2, 3)`, creyendo que el 3 es «express».

`Reparto.java`

```java
public class Reparto {
    static long c(long p, int t) {
        long r = 5000 + p * 1200;
        // Solo el valor 2 activa el recargo; cualquier otro código falla en silencio
        if (t == 2) r = r + 4000;
        return r;
    }

    public static void main(String[] args) {
        // Quien llama asume erróneamente que 3 representa express y no recibe advertencia
        System.out.println(c(2, 3));
    }
}
```

```salida
$ java Reparto.java
7400
```

Sale 7400 = 5000 + 2 × 1200, sin el recargo express. No hay ningún error en pantalla: solo leyendo `c` por dentro se descubre que el único número que activa el recargo es el 2.

**Ejemplo 2 · El mismo envío con nombres**

El mismo envío con el método limpio.

`Reparto.java`

```java
public class Reparto {
    static final long TARIFA_BASE = 5000;
    static final long PRECIO_POR_KILO = 1200;
    static final long RECARGO_EXPRESS = 4000;

    // El booleano evita códigos numéricos ambiguos al indicar si el servicio es express
    static long calcularTarifa(long kilos, boolean esExpress) {
        long tarifa = TARIFA_BASE + kilos * PRECIO_POR_KILO;
        if (esExpress) {
            tarifa += RECARGO_EXPRESS;
        }
        return tarifa;
    }

    public static void main(String[] args) {
        System.out.println(calcularTarifa(2, true));
    }
}
```

```salida
$ java Reparto.java
11400
```

Sale 11400 = 7400 + 4000. Con `esExpress` ya no hay número que adivinar: `true` o `false`.

#### Comprueba que funciona

1. Guarda el ejemplo 1 (el que llama `c(2, 3)`) como `Reparto.java` y ejecuta `java Reparto.java`. Debes ver: `7400`, sin ningún mensaje de error. Ese silencio es el problema: el envío no se cobró como express.
2. Cambia el archivo por el ejemplo 2, guarda y ejecuta. Debes ver: `11400`. La diferencia, 4000, es el recargo express que el número 3 se había saltado.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El costo de leer frente a escribir», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si en el paso 2 sigue saliendo `7400`, el archivo todavía tiene el código del ejemplo 1 → pega el ejemplo 2 completo y guarda. Si sale `7400` en los dos pasos, en el ejemplo 2 quedó `false` en vez de `true` → la llamada debe ser `calcularTarifa(2, true)`.


### Tema 3: Deuda técnica · Fundamentos · 15 min

#### Explicación

Es como pagar el arriendo con la tarjeta de crédito: hoy sales del problema, pero el mes siguiente pagas más por los intereses. En programación eso se llama **deuda técnica**: el costo futuro de un atajo de hoy, como copiar y pegar una fórmula o dejar un nombre de una letra.

En Reparto, si la fórmula de la tarifa está copiada en `tarifaEnvio` y en `tarifaDevolucion`, el día que sube la tarifa base alguien cambia solo una. Desde ese día las devoluciones se cobran mal y nadie se entera: ese es el interés.

Primero se mide la deuda (la diferencia entre las dos tarifas). Después se paga: la fórmula pasa a un solo método que los dos usan.

#### Ejemplos

```animacion
cc00-deuda
```

**Ejemplo 1 · Medir el interés de la deuda**

La fórmula de la tarifa está copiada en dos métodos. La base subió a 5500, pero alguien la cambió solo en `tarifaEnvio`. La última línea resta las dos tarifas para ver la diferencia.

`Reparto.java`

```java
public class Reparto {
    static long tarifaEnvio(long kilos) {
        return 5500 + kilos * 1200;
    }

    // Duplica la fórmula original con base 5000 y provoca cobros desfasados tras actualizar envíos
    static long tarifaDevolucion(long kilos) {
        return 5000 + kilos * 1200;
    }

    public static void main(String[] args) {
        System.out.println("Envío: " + tarifaEnvio(10));
        System.out.println("Devolución: " + tarifaDevolucion(10));
        // Hace visible la brecha silenciosa causada por la fórmula duplicada
        System.out.println("Diferencia: " + (tarifaEnvio(10) - tarifaDevolucion(10)));
    }
}
```

```salida
$ java Reparto.java
Envío: 17500
Devolución: 17000
Diferencia: 500
```

Cada devolución se cobra 500 pesos de menos. El programa no falla: ese es el interés de la deuda, y nadie lo ve.

**Ejemplo 2 · Pagar la deuda**

La fórmula pasa a un solo método, `tarifaPorPeso`, y los dos lo usan.

`Reparto.java`

```java
public class Reparto {
    static final long TARIFA_BASE = 5500;
    static final long PRECIO_POR_KILO = 1200;

    // Única fuente de verdad para el cálculo por peso, compartida entre envíos y devoluciones
    static long tarifaPorPeso(long kilos) {
        return TARIFA_BASE + kilos * PRECIO_POR_KILO;
    }

    static long tarifaEnvio(long kilos) {
        return tarifaPorPeso(kilos);
    }

    static long tarifaDevolucion(long kilos) {
        return tarifaPorPeso(kilos);
    }

    public static void main(String[] args) {
        System.out.println("Envío: " + tarifaEnvio(10));
        System.out.println("Devolución: " + tarifaDevolucion(10));
        // Verifica que ambas operaciones convergen a la misma tarifa
        System.out.println("Diferencia: " + (tarifaEnvio(10) - tarifaDevolucion(10)));
    }
}
```

```salida
$ java Reparto.java
Envío: 17500
Devolución: 17500
Diferencia: 0
```

La diferencia es 0. El próximo cambio de tarifa se hace en una sola línea (`TARIFA_BASE`) y llega a los dos métodos.

#### Comprueba que funciona

1. Guarda el ejemplo 1 como `Reparto.java` y ejecuta `java Reparto.java`. Debes ver: `Envío: 17500`, `Devolución: 17000` y `Diferencia: 500`. Esos 500 son el interés de la deuda.
2. Reemplaza el archivo por el ejemplo 2, guarda y ejecuta. Debes ver: `Envío: 17500`, `Devolución: 17500` y `Diferencia: 0`. Con la fórmula en un solo método, las dos tarifas ya no pueden separarse.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Deuda técnica», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si en el paso 2 la diferencia sigue en 500, quedó una fórmula copiada dentro de `tarifaDevolucion` → ese método debe tener solo `return tarifaPorPeso(kilos);`. Si las tildes de «Envío» y «Devolución» salen como símbolos raros, es la codificación de la consola de Windows → los números siguen siendo válidos para comparar.


### Tema 4: La regla del boy scout · Fundamentos · 10 min

#### Explicación

Los boy scouts tienen una costumbre: dejar el campamento un poco más limpio de lo que lo encontraron. En el código, la **regla del boy scout** es la misma idea: cada vez que pasas por un archivo, lo dejas un poco mejor, por ejemplo renombrando una variable o dándole nombre a un número.

En Reparto nadie tiene tiempo de reescribir todo el sistema. Con mejoras pequeñas cada vez que alguien toca un método, el código mejora poco a poco en vez de empeorar con cada cambio.

Antes de tocar nada, ejecutas el programa y anotas la salida. Luego haces una sola mejora y compruebas que la salida es la misma. Solo entonces agregas la regla nueva que te pidieron.

#### Ejemplos

```animacion
cc00-boy-scout
```

**Ejemplo 1 · Antes: el método que encuentras**

Te piden agregar un recargo por sobrepeso y encuentras esto. Antes de tocar nada, lo ejecutas y anotas la salida.

`Reparto.java`

```java
public class Reparto {
    // Código heredado con abreviaturas: se ejecuta primero para fijar la salida de referencia
    static long t(long k, boolean e) {
        long r = 5000 + k * 1200;
        if (e) r += 4000;
        return r;
    }

    public static void main(String[] args) {
        System.out.println(t(3, true));
    }
}
```

```salida
$ java Reparto.java
12600
```

**Ejemplo 2 · Después: solo renombrar**

La única mejora: `t` pasa a `calcularTarifa`, `k` a `kilos`, `e` a `esExpress` y `r` a `tarifa`.

`Reparto.java`

```java
public class Reparto {
    // Mejora incremental (boy scout): clarifica intención sin alterar el comportamiento previo
    static long calcularTarifa(long kilos, boolean esExpress) {
        long tarifa = 5000 + kilos * 1200;
        if (esExpress) tarifa += 4000;
        return tarifa;
    }

    public static void main(String[] args) {
        System.out.println(calcularTarifa(3, true));
    }
}
```

```salida
$ java Reparto.java
12600
```

La salida es la misma del ejemplo 1: limpiaste sin cambiar el comportamiento.

**Ejemplo 3 · Ahora sí, la regla nueva**

Sobre el código ya limpio agregas el recargo: más de 30 kilos paga 8000 extra.

`Reparto.java`

```java
public class Reparto {
    static final long PESO_MAXIMO_SIN_RECARGO = 30;
    static final long RECARGO_SOBREPESO = 8000;

    // Incorpora el recargo por sobrepeso solo después de haber limpiado el método base
    static long calcularTarifa(long kilos, boolean esExpress) {
        long tarifa = 5000 + kilos * 1200;
        if (esExpress) tarifa += 4000;
        if (kilos > PESO_MAXIMO_SIN_RECARGO) tarifa += RECARGO_SOBREPESO;
        return tarifa;
    }

    public static void main(String[] args) {
        System.out.println(calcularTarifa(3, true));
        System.out.println(calcularTarifa(35, false));
    }
}
```

```salida
$ java Reparto.java
12600
55000
```

El envío de 3 kilos sigue en 12600. El de 35 kilos paga 5000 + 42000 + 8000 = 55000.

#### Comprueba que funciona

1. Guarda el ejemplo 1 (el método `t`) y ejecuta `java Reparto.java`. Debes ver: `12600`. Anótalo: es la salida que no debe cambiar.
2. Cambia el archivo por el ejemplo 2 (solo renombrado), guarda y ejecuta. Debes ver: otra vez `12600`. Así compruebas que limpiaste sin cambiar el comportamiento.
3. Cambia por el ejemplo 3 (con el recargo por sobrepeso), guarda y ejecuta. Debes ver: `12600` y debajo `55000`. La primera línea demuestra que lo viejo sigue igual; la segunda, que la regla nueva funciona.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «La regla del boy scout», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si en el paso 3 la segunda línea es `47000`, falta la línea del `if (kilos > PESO_MAXIMO_SIN_RECARGO)` → cópiala de nuevo. Si el paso 2 da otro número, cambiaste algo más que los nombres → vuelve a copiar el ejemplo 2 tal cual.


### Tema 5: Preparar el entorno: JDK 25 y el editor · Fundamentos · 20 min

#### Explicación

Para cocinar necesitas estufa y ollas; para programar en Java necesitas el **JDK** (Java Development Kit), el paquete que trae el compilador `javac` y el programa `java`, y un **editor** donde escribir, como **VS Code** o **IntelliJ IDEA** (la edición Community es gratis). Este curso usa **Java 25**.

Con Java 25 instalado, `java Archivo.java` compila y ejecuta un archivo suelto en un solo paso, sin crear un proyecto. Así pruebas cada ejemplo de Reparto de los capítulos 0 a 5 y de buena parte del 7.

Instalas el JDK 25, compruebas la versión con `java -version`, escribes tu primer programa y lo ejecutas desde la terminal o desde el editor.

#### Ejemplos

```animacion
cc00-entorno
```

**Ejemplo 1 · Instalar el JDK 25**

1. En el navegador busca «Temurin 25» (la distribución gratuita de Eclipse Adoptium) y descarga el instalador de tu sistema.
2. Ejecuta el instalador. En Windows, marca las opciones que agregan Java al PATH y crean JAVA_HOME.
3. En macOS el instalador es un archivo `.pkg`: ábrelo y sigue los pasos. En Linux (Ubuntu) también sirve `sudo apt install openjdk-25-jdk`.
4. Abre una terminal nueva (las que ya estaban abiertas no ven el cambio).
5. Escribe `java -version`.

```salida
$ java -version
openjdk version "25.0.5.1" 2026-11-17
OpenJDK Runtime Environment (build 25.0.5.1+2-1-24.04.1-Ubuntu)
OpenJDK 64-Bit Server VM (build 25.0.5.1+2-1-24.04.1-Ubuntu, mixed mode, sharing)
```

La primera línea debe decir `25`. El resto cambia según quién empaquetó tu JDK (aquí, Ubuntu; en Temurin dirá `Temurin`).

**Ejemplo 2 · Tu primer programa**

Crea `Hola.java` en tu carpeta `reparto`, copia esto y guarda.

`Hola.java`

```java
// Programa mínimo de verificación para confirmar que el JDK 25 compila y ejecuta en un paso
public class Hola {
    public static void main(String[] args) {
        System.out.println("Reparto listo para despachar");
    }
}
```

```salida
$ java Hola.java
Reparto listo para despachar
```

`java Hola.java` compila el archivo en memoria y lo ejecuta, en un solo paso.

**Ejemplo 3 · Ejecutarlo desde el editor**

1. En VS Code, abre Extensiones (Ctrl+Shift+X) e instala «Extension Pack for Java».
2. Abre tu carpeta `reparto` con File → Open Folder.
3. Abre la terminal de VS Code (View → Terminal) y ejecuta `java Hola.java`: sale lo mismo del ejemplo 2.
4. En IntelliJ IDEA: New Project, elige el JDK 25, crea la clase `Hola` dentro de `src` y presiona el botón verde junto a `main`.

#### Comprueba que funciona

1. Abre una terminal nueva y escribe `java -version`. Debes ver: una primera línea con el número 25, como `openjdk version "25.0.5.1"`. Las otras dos líneas cambian según quién empaquetó tu JDK.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Preparar el entorno: JDK 25 y el editor», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si la terminal dice que no reconoce `java`, la abriste antes de instalar → ciérrala y abre una nueva; en Windows, si sigue igual, reinstala marcando la opción que agrega Java al PATH. Si la versión dice 17 o 21, hay un JDK viejo primero en el PATH → desinstálalo o pon el 25 antes.

### Tema 6: El error más común: ejecutar el archivo equivocado · Fundamentos · 10 min

#### Explicación

Es como pedir en una tienda un producto por su nombre de catálogo cuando todavía no ha llegado a la bodega: no te lo pueden entregar. `java Hola` (sin extensión) pide un **archivo compilado** `Hola.class`, y si nadie lo creó con `javac`, Java dice que no lo encuentra. `java Hola.java` (con extensión) compila en memoria y ejecuta de una vez.

Es el primer error que casi todos ven al probar los ejemplos de Reparto, y el mensaje en inglés asusta si no se sabe leer.

Primero ves el error real con `java Hola`. Después lo arreglas de dos formas: con la extensión, o compilando antes con `javac`.

#### Ejemplos

```animacion
cc00-error-comun
```

**Ejemplo 1 · El error: `java Hola` sin compilar**

En la carpeta solo está `Hola.java` y se ejecuta sin la extensión.

`Hola.java`

```java
// Programa mínimo de verificación para confirmar que el JDK 25 compila y ejecuta en un paso
public class Hola {
    public static void main(String[] args) {
        System.out.println("Reparto listo para despachar");
    }
}
```

```salida
$ java Hola
Error: Could not find or load main class Hola
Caused by: java.lang.ClassNotFoundException: Hola
```

`ClassNotFoundException: Hola` quiere decir que Java buscó `Hola.class` (el archivo compilado) y no lo encontró.

**Ejemplo 2 · El arreglo**

El mismo `Hola.java`. Hay dos arreglos: agregar la extensión, o compilar primero con `javac` y luego ejecutar sin extensión.

```salida
$ java Hola.java
Reparto listo para despachar
$ javac Hola.java
$ java Hola
Reparto listo para despachar
```

`javac` creó `Hola.class`; por eso el segundo `java Hola` ya funciona.

#### Comprueba que funciona

1. En una carpeta donde solo esté `Hola.java` (sin ningún `Hola.class`), ejecuta `java Hola`. Debes ver: `Error: Could not find or load main class Hola` y debajo `Caused by: java.lang.ClassNotFoundException: Hola`.
2. Ahora ejecuta `java Hola.java`, con la extensión. Debes ver: `Reparto listo para despachar`.
3. Ejecuta `javac Hola.java` (no imprime nada) y después `java Hola`, sin extensión. Debes ver: `Reparto listo para despachar`, porque `javac` ya creó `Hola.class`.

**Rompe y comprueba · 2 min:** renombra la clase dentro de `Hola.java` sin cambiar el nombre del archivo y compila con `javac Hola.java`. El compilador rechazará el archivo porque una clase pública debe coincidir con su nombre; luego restáuralo.

**Si no ves eso:** si en el paso 1 el programa funciona en vez de fallar, ya había un `Hola.class` de antes en la carpeta → bórralo y repite. Si `javac` dice que no lo reconoce, instalaste solo el JRE y no el JDK → instala el JDK 25 del tema 5.


## Autoevaluación del capítulo

```practica
id: cc0-deuda
pregunta: ¿Qué es la deuda técnica?
opciones:
- Dinero que se le debe a un proveedor
- [x] El costo futuro de atajos o código desordenado que habrá que pagar al mantenerlo
- Un error de compilación
- Una librería sin pagar
pista: "Deuda" porque se paga más tarde, con intereses.
paso: Un atajo hoy ahorra tiempo ahora.
paso: Pero encarece cada cambio futuro: esa es la deuda técnica.
```

```practica
id: cc0-boyscout
pregunta: ¿Qué dice la regla del boy scout aplicada al código?
opciones:
- Nunca tocar código que funciona
- [x] Dejar el código un poco más limpio de como lo encontraste
- Reescribir todo desde cero
- Comentar cada línea
pista: Mejoras pequeñas y constantes al pasar por el código.
paso: No hace falta una gran limpieza de una vez.
paso: Cada vez que tocas un archivo, lo dejas algo mejor.
```
