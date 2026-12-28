# Módulo 3: Comentarios y formato

**Objetivo:** saber cuándo un comentario sobra y cuándo sí vale (el porqué, las advertencias, el Javadoc de la API pública), borrar el código comentado sin miedo y dar formato vertical y horizontal al código, a mano y con un formateador automático.

**Vienes de:** [Módulo 2: Funciones (métodos) pequeñas](/curso/clean-code/2).

**Sigues con:** [Módulo 4: Manejo de errores](/curso/clean-code/4).

**Para practicar:** los temas 1 a 7 usan `Reparto.java` (o `Tarifas.java`) en tu carpeta `reparto`: copia el código completo de cada ejemplo y ejecuta el comando que aparece en su bloque de salida. El tema 8 usa un proyecto Gradle pequeño con los archivos completos que muestra el ejemplo; el capítulo 6 explica Gradle desde cero.

## Aprende construyendo

### Tema 1: Cuándo un comentario sobra · Fundamentos · 10 min

#### Explicación

Un letrero que dice «Puerta» pegado en una puerta no ayuda a nadie. Un **comentario** es texto que el compilador ignora, escrito para quien lee. Sobra cuando repite lo que el código ya dice o cuando tapa un mal nombre.

En Reparto, el código cambia y los comentarios no se actualizan solos. Si alguien sube el precio por kilo y no toca el comentario que dice «1200 por kilo», el comentario **miente** y quien lo lee cobra mal.

Antes de escribir un comentario, intenta decir lo mismo con un nombre: una variable, una constante o un método. Si el nombre lo dice, el comentario se borra.

#### Ejemplos

```animacion
cc03-sobra
```

**Ejemplo 1 · Antes: comentarios que repiten el código**

`Reparto.java`

```java
public class Reparto {
    // calcula la tarifa
    static long calc(long k) {
        // 5000 de base más 1200 por kilo
        return 5000 + k * 1200;
    }

    public static void main(String[] args) {
        // imprime la tarifa de 3 kilos
        System.out.println(calc(3));
    }
}
```

```salida
$ java Reparto.java
8600
```

Cada comentario está tapando un mal nombre (`calc`, `k`) o un número sin nombre.

**Ejemplo 2 · Después: los nombres dicen lo mismo**

`Reparto.java`

```java
// Los nombres explícitos reemplazan los comentarios que antes repetían el código
public class Reparto {
    static final long TARIFA_BASE = 5000;
    static final long PRECIO_POR_KILO = 1200;

    static long calcularTarifa(long kilos) {
        return TARIFA_BASE + kilos * PRECIO_POR_KILO;
    }

    public static void main(String[] args) {
        System.out.println(calcularTarifa(3));
    }
}
```

```salida
$ java Reparto.java
8600
```

Misma salida, sin un solo comentario. Si mañana cambia `PRECIO_POR_KILO`, no queda ningún comentario que pueda mentir.

#### Comprueba que funciona

1. Guarda el ejemplo 1 (con los comentarios que repiten el código) como `Reparto.java` y ejecuta `java Reparto.java`. Debes ver: `8600`.
2. Cambia por el ejemplo 2, sin comentarios y con nombres claros, y ejecuta. Debes ver: `8600` otra vez. Quitar los comentarios no cambió nada porque los nombres ya dicen lo mismo.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Cuándo un comentario sobra», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sale `cannot find symbol` con `calc`, en el `main` quedó el nombre viejo → cámbialo por `calcularTarifa`. Si sale otro número, cambiaste el valor de una constante al copiar.

### Tema 2: Comentarios que explican el porqué · Fundamentos · 10 min

#### Explicación

Una receta dice «deja reposar la masa una hora», y una nota al margen dice «si no, el pan sale duro». La receta dice qué hacer; la nota, por qué. El código dice **qué** se hace y **cómo**, pero no puede decir **por qué** se tomó una decisión. Un **comentario del porqué** explica esa razón.

En Reparto se redondea cada tarifa a la centena. Sin la razón escrita, alguien puede borrar el redondeo creyendo que sobra, y los conductores reciben cobros que no pueden dar de vuelto.

Primero se deja el cómo en un método con nombre (`redondearALaCentena`). Después se escribe encima, en una o dos líneas, la razón del negocio.

#### Ejemplos

```animacion
cc03-porque
```

**Ejemplo 1 · Antes: un redondeo sin explicación**

Con 1150 pesos por kilo, 3 kilos dan 8450, y el programa cobra 8500.

`Reparto.java`

```java
public class Reparto {
    static long calcularTarifa(long kilos) {
        long tarifa = 5000 + kilos * 1150;
        // Sin explicar la regla de efectivo, alguien podría borrar el redondeo creyendo que sobra
        return Math.round(tarifa / 100.0) * 100;
    }

    public static void main(String[] args) {
        System.out.println(calcularTarifa(3));
    }
}
```

```salida
$ java Reparto.java
8500
```

¿Por qué se redondea? El código no lo dice, y alguien lo podría borrar.

**Ejemplo 2 · Después: el cómo con nombre y el porqué en un comentario**

`Reparto.java`

```java
public class Reparto {
    static long calcularTarifa(long kilos) {
        long tarifa = 5000 + kilos * 1150;
        return redondearALaCentena(tarifa);
    }

    // Los conductores cobran en efectivo y no llevan monedas de menos de 100 pesos.
    static long redondearALaCentena(long pesos) {
        return Math.round(pesos / 100.0) * 100;
    }

    public static void main(String[] args) {
        System.out.println(calcularTarifa(3));
    }
}
```

```salida
$ java Reparto.java
8500
```

Misma salida. El nombre dice el cómo; el comentario dice algo que el código nunca podría decir: la razón del negocio.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `java Reparto.java`. Debes ver: `8500`, no 8450: el programa redondea.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Comentarios que explican el porqué», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sale `8450`, falta el redondeo (el método o la cuenta que lleva a la centena) → copia el ejemplo completo. Si sale `8400`, escribiste `100` en vez de `100.0` dentro de `Math.round` y la división cortó los decimales → deja `100.0`.

### Tema 3: Comentarios de advertencia y TODO · Fundamentos · 10 min

#### Explicación

Un letrero de «Cuidado: piso mojado» avisa algo que no se ve a simple vista. Una **advertencia** en el código avisa una consecuencia que no es obvia: «no cambies este orden». Un comentario **TODO** (por hacer) marca un trabajo pendiente conocido, y VS Code e IntelliJ IDEA los listan para que no se pierdan.

En Reparto, la tarifa nocturna primero redondea y después suma el 10 %. Si alguien «simplifica» y cambia el orden, el programa compila pero cobra 50 pesos de menos en cada envío.

Se escribe la advertencia justo encima de la línea delicada, diciendo qué no tocar y por qué. El TODO se escribe donde falta el trabajo y se borra cuando se hace.

#### Ejemplos

```animacion
cc03-advertencia
```

**Ejemplo 1 · Antes: un orden que nadie sabe que importa**

La tarifa nocturna redondea 8450 a 8500 y después suma el 10 %: 9350.

`Reparto.java`

```java
public class Reparto {
    static long calcularTarifaNocturna(long kilos) {
        long tarifa = 5000 + kilos * 1150;
        // El orden es crítico: redondear antes que el recargo evita perder 50 pesos por envío
        tarifa = Math.round(tarifa / 100.0) * 100;
        return tarifa + tarifa / 10;
    }

    public static void main(String[] args) {
        System.out.println(calcularTarifaNocturna(3));
    }
}
```

```salida
$ java Reparto.java
9350
```

Si alguien sumara el 10 % antes de redondear, daría 9300: 50 pesos menos en cada envío nocturno.

**Ejemplo 2 · Después: una advertencia y un TODO**

`Reparto.java`

```java
public class Reparto {
    static long calcularTarifaNocturna(long kilos) {
        long tarifa = 5000 + kilos * 1150;
        // Cuidado: redondear ANTES de sumar el recargo nocturno.
        // Al revés se cobran hasta 50 pesos de menos por envío.
        tarifa = Math.round(tarifa / 100.0) * 100;
        // TODO: leer el 10 % nocturno de la configuración en vez de dejarlo fijo.
        return tarifa + tarifa / 10;
    }

    public static void main(String[] args) {
        System.out.println(calcularTarifaNocturna(3));
    }
}
```

```salida
$ java Reparto.java
9350
```

Misma salida. La advertencia dice qué no tocar y por qué; el TODO deja anotado un trabajo pendiente.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `java Reparto.java`. Debes ver: `9350`, que es 8500 más el 10 %.
2. Cambia por el ejemplo 2, con la advertencia y el TODO, y ejecuta. Debes ver: `9350` otra vez.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Comentarios de advertencia y TODO», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sale `9300`, el 10 % se está sumando antes de redondear, justo lo que la advertencia prohíbe → deja primero el redondeo y después el recargo. Si sale un error en la línea del comentario, se perdieron las dos barras `//` al copiar.

### Tema 4: Javadoc para la API pública · Aplicación · 15 min

#### Explicación

El manual de un electrodoméstico te dice cómo usarlo sin abrirlo. **Javadoc** es ese manual para el código: un comentario que empieza con `/**`, que la herramienta `javadoc` del JDK convierte en páginas HTML. Sus **etiquetas** más usadas son `@param` (qué es un parámetro), `@return` (qué devuelve) y `@throws` (qué excepción lanza y cuándo).

En Reparto, otros equipos usan la clase pública `Tarifas` sin leer su código. Sin documentación no saben que el peso debe ser mayor que cero ni en qué moneda sale la tarifa.

Se escribe un `/** */` encima de la clase y de cada método público, con sus etiquetas, y se revisa con `javadoc -Xdoclint:all`, que avisa lo que falta.

#### Ejemplos

```animacion
cc03-javadoc
```

**Ejemplo 1 · Una clase pública sin documentar**

`Tarifas.java`

```java
public class Tarifas {
    private Tarifas() { // Evita instanciar esta clase utilitaria; solo expone métodos estáticos
    }

    public static long calcular(long kilos) {
        return 5000 + kilos * 1200; // Carece de Javadoc, así que otros equipos ignoran rango y moneda
    }
}
```

```salida
$ javadoc -quiet -Xdoclint:all -d docs Tarifas.java
Tarifas.java:1: warning: no comment
public class Tarifas {
       ^
Tarifas.java:5: warning: no comment
    public static long calcular(long kilos) {
                       ^
2 warnings
```

`-Xdoclint:all` revisa la documentación y avisa cada cosa pública sin comentario (`no comment`). `-d docs` dice en qué carpeta se guardan las páginas.

**Ejemplo 2 · Documentada con @param, @return y @throws**

`Tarifas.java`

```java
/**
 * Tarifas de envío de Reparto.
 */
public class Tarifas {
    // Constructor privado para impedir instanciar una clase puramente utilitaria
    private Tarifas() {
    }

    /**
     * Calcula la tarifa de un envío normal.
     *
     * @param kilos peso del paquete en kilos; debe ser mayor que cero
     * @return la tarifa en pesos colombianos
     * @throws IllegalArgumentException si kilos es menor o igual a cero
     */
    public static long calcular(long kilos) {
        // Rechaza pesos no positivos para cumplir el contrato documentado en @throws
        if (kilos <= 0) {
            throw new IllegalArgumentException("El peso debe ser mayor que cero");
        }
        return 5000 + kilos * 1200;
    }
}
```

```salida
$ javadoc -quiet -Xdoclint:all -d docs Tarifas.java
$ ls docs/Tarifas.html
docs/Tarifas.html
```

No sale ningún aviso, y la página `docs/Tarifas.html` existe: ábrela en el navegador para ver la descripción, el parámetro, lo que devuelve y la excepción.

#### Comprueba que funciona

1. Ejecuta `ls docs/Tarifas.html` (en Windows, `dir docs\Tarifas.html`) y abre ese archivo en el navegador. Debes ver: `docs/Tarifas.html` en la terminal y, en el navegador, la descripción, el parámetro, lo que devuelve y la excepción.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Javadoc para la API pública», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si la terminal no reconoce `javadoc`, tienes un JRE y no el JDK → instala el JDK 25 (módulo 0, tema 5). Si en el ejemplo 2 sigue saliendo un aviso, falta la etiqueta que nombra ese aviso o el comentario no empieza con `/**`.


### Tema 5: Código comentado: se borra · Aplicación · 10 min

#### Explicación

Guardar ropa vieja «por si acaso» llena el clóset hasta que no se encuentra nada. El **código comentado** son líneas viejas que alguien desactivó con `//` en vez de borrarlas: nadie sabe si son importantes, así que nadie las borra.

En Reparto, unas líneas comentadas con una fórmula vieja de tarifa confunden a quien llega: ¿es la buena? ¿hay que volver a ella? No hacen nada, pero se leen.

Se borran sin miedo y se comprueba que la salida no cambia. **git** (el programa que guarda cada versión de tus archivos) permite recuperar cualquier línea borrada con `git show`.

#### Ejemplos

```animacion
cc03-codigo-comentado
```

**Ejemplo 1 · Antes: una fórmula vieja comentada**

`Reparto.java`

```java
public class Reparto {
    // El código comentado permanece como ruido muerto aunque el historial ya esté en git
    static long calcularTarifa(long kilos) {
        // long tarifa = 4500 + kilos * 1000;
        // if (kilos > 20) {
        //     tarifa = tarifa * 2;
        // }
        long tarifa = 5000 + kilos * 1200;
        return tarifa;
    }

    public static void main(String[] args) {
        System.out.println(calcularTarifa(3));
    }
}
```

```salida
$ java Reparto.java
8600
```

**Ejemplo 2 · Después: se borra**

`Reparto.java`

```java
public class Reparto {
    // Elimina el código muerto comentado; si hiciera falta, se recupera desde el historial de git
    static long calcularTarifa(long kilos) {
        return 5000 + kilos * 1200;
    }

    public static void main(String[] args) {
        System.out.println(calcularTarifa(3));
    }
}
```

```salida
$ java Reparto.java
8600
```

Misma salida: esas líneas comentadas no hacían nada.

**Ejemplo 3 · Recuperar lo borrado con git**

Si las dos versiones anteriores se guardaron en git (una en cada `git commit`), la vieja sigue ahí. `git log` lista los cambios guardados y `git show HEAD~1:Reparto.java` muestra el archivo como estaba un cambio antes del último.

```salida
$ git log --format=%s
Borra el código comentado
Tarifa con código comentado
$ git show HEAD~1:Reparto.java
public class Reparto {
    static long calcularTarifa(long kilos) {
        // long tarifa = 4500 + kilos * 1000;
        // if (kilos > 20) {
        //     tarifa = tarifa * 2;
        // }
        long tarifa = 5000 + kilos * 1200;
        return tarifa;
    }

    public static void main(String[] args) {
        System.out.println(calcularTarifa(3));
    }
}
```

Ahí está la fórmula vieja completa. Por eso el código comentado no hace falta: git lo guarda por ti.

#### Comprueba que funciona

1. Guarda el ejemplo 1 (con la fórmula vieja comentada) y ejecuta `java Reparto.java`. Debes ver: `8600`.
2. Cambia por el ejemplo 2, sin las líneas comentadas, y ejecuta. Debes ver: `8600` otra vez: lo comentado nunca se ejecutaba.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Código comentado: se borra», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `git` dice `not a git repository`, la carpeta no es un repositorio → ejecuta `git init` y haz los dos commits antes. Si `HEAD~1` falla, solo hay un commit → guarda primero la versión con comentarios y luego la limpia, cada una con su `git commit`.

### Tema 6: Formato vertical · Aplicación · 10 min

#### Explicación

Un periódico tiene el titular arriba, los párrafos separados y los detalles al final. El **formato vertical** es ese orden de arriba hacia abajo en un archivo: las líneas en blanco separan ideas como párrafos, y lo que va junto se pone cerca.

En Reparto, una clase con las constantes al final y los métodos en desorden obliga a saltar de arriba abajo para seguir un cálculo.

Las constantes van al principio de la clase, se deja una línea en blanco entre métodos y cada método de ayuda va justo debajo del que lo usa. Después se ejecuta para comprobar que la salida no cambió.

#### Ejemplos

```animacion
cc03-vertical
```

**Ejemplo 1 · Antes: todo pegado y en desorden**

`Reparto.java`

```java
public class Reparto {
    // Desorden vertical: obliga a saltar hasta el fondo para ver constantes y métodos auxiliares
    static long calcularTarifa(long kilos) {
        long tarifa = TARIFA_BASE + kilos * PRECIO_POR_KILO;
        return redondear(tarifa);
    }
    public static void main(String[] args) {
        System.out.println(calcularTarifa(3));
    }
    static long redondear(long pesos) {
        return Math.round(pesos / 100.0) * 100;
    }
    static final long PRECIO_POR_KILO = 1150;
    static final long TARIFA_BASE = 5000;
}
```

```salida
$ java Reparto.java
8500
```

Las constantes están al final y `redondear` queda lejos de `calcularTarifa`, que es quien la usa.

**Ejemplo 2 · Después: de lo general al detalle**

Las constantes suben, una línea en blanco separa cada método y `redondear` queda justo debajo de `calcularTarifa`.

`Reparto.java`

```java
public class Reparto {
    // Constantes al inicio para exponer las reglas de tarifa antes de leer la lógica
    static final long TARIFA_BASE = 5000;
    static final long PRECIO_POR_KILO = 1150;

    static long calcularTarifa(long kilos) {
        long tarifa = TARIFA_BASE + kilos * PRECIO_POR_KILO;
        return redondear(tarifa);
    }

    // Ubicado justo debajo de quien lo invoca para mantener lectura descendente sin saltos
    static long redondear(long pesos) {
        return Math.round(pesos / 100.0) * 100;
    }

    public static void main(String[] args) {
        System.out.println(calcularTarifa(3));
    }
}
```

```salida
$ java Reparto.java
8500
```

Misma salida: el orden de los métodos no cambia lo que hace el programa, solo lo fácil que es leerlo.

#### Comprueba que funciona

1. Guarda el ejemplo 1 (todo pegado y en desorden) y ejecuta `java Reparto.java`. Debes ver: `8500`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Formato vertical», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si aparece `class, interface, enum, or record expected`, al reordenar quedó una llave `}` de más o de menos → cada método debe cerrar su llave antes de que empiece el siguiente. Si la salida cambia, se modificó un número al mover la constante.

### Tema 7: Formato horizontal · Aplicación · 10 min

#### Explicación

Un texto sin espacios entre palabras se puede leer, peroescansadoleerlo. El **formato horizontal** es lo que pasa dentro de cada línea: la **sangría** (4 espacios por nivel) muestra qué está dentro de qué, y los espacios alrededor de los operadores y después de las comas separan las piezas.

En Reparto, un método escrito en una sola línea funciona, pero cuesta ver dónde termina el `if` y qué se suma con qué.

Se pone una instrucción por línea con su sangría, luego espacios alrededor de `=`, `+` y `*` y después de cada coma, y llaves también en los `if` de una línea. Una línea muy larga se parte antes de un operador.

#### Ejemplos

```animacion
cc03-horizontal
```

**Ejemplo 1 · Antes: un método en una sola línea**

`Reparto.java`

```java
public class Reparto{
// Compactar todo en una línea oculta el alcance del condicional aunque compile sin errores
static long calcularTarifa(long kilos,boolean esExpress){long tarifa=5000+kilos*1200;if(esExpress)tarifa+=4000;return tarifa;}
public static void main(String[] args){System.out.println("Ana Torres, express: "+calcularTarifa(3,true)+" pesos");}
}
```

```salida
$ java Reparto.java
Ana Torres, express: 12600 pesos
```

Java lo acepta, pero hay que leer con lupa para ver dónde termina el `if`.

**Ejemplo 2 · Después: sangría, espacios y llaves**

`Reparto.java`

```java
public class Reparto {
    static long calcularTarifa(long kilos, boolean esExpress) {
        long tarifa = 5000 + kilos * 1200;
        // Llaves y sangría delimitan explícitamente el bloque condicional para evitar errores al editar
        if (esExpress) {
            tarifa += 4000;
        }
        return tarifa;
    }

    public static void main(String[] args) {
        System.out.println("Ana Torres, express: " + calcularTarifa(3, true) + " pesos");
    }
}
```

```salida
$ java Reparto.java
Ana Torres, express: 12600 pesos
```

Misma salida. La sangría muestra que `tarifa += 4000;` está dentro del `if`, y los espacios separan cada pieza de la cuenta.

#### Comprueba que funciona

1. Guarda el ejemplo 1 (el método en una sola línea) y ejecuta `java Reparto.java`. Debes ver: `Ana Torres, express: 12600 pesos`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Formato horizontal», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sale `Ana Torres, express: 8600 pesos`, al separar en líneas el `tarifa += 4000;` quedó fuera del `if` o el `true` se volvió `false` → revisa las llaves del `if`. Si sale `reached end of file while parsing`, falta una llave de cierre.

### Tema 8: Formateador automático · Aplicación · 15 min

#### Explicación

Un corrector de ortografía arregla las tildes siempre igual, sin discutir. Un **formateador** hace lo mismo con la sangría, los espacios y los saltos de línea. En el editor: Shift+Alt+F en VS Code y Ctrl+Alt+L en IntelliJ IDEA. En un proyecto Gradle, el plugin **Spotless** aplica **google-java-format** a todos los archivos.

En Reparto trabajan varias personas, y sin un formato automático cada revisión de código se llena de comentarios sobre espacios.

Se agrega Spotless a `build.gradle`. `./gradlew spotlessCheck` revisa y falla si un archivo no cumple; `./gradlew spotlessApply` lo reescribe con el formato correcto.

#### Ejemplos

```animacion
cc03-formateador
```

**Ejemplo 1 · Spotless encuentra el formato equivocado**

Un proyecto Gradle mínimo con tres archivos. `build.gradle` agrega el plugin Spotless y le dice que use google-java-format con estilo AOSP (sangría de 4 espacios). `Tarifas.java` está todo pegado.

`settings.gradle`

```groovy
// Configura repositorios de plugins para resolver Spotless desde Gradle Plugin Portal
pluginManagement {
    repositories {
        mavenCentral()
        gradlePluginPortal()
    }
}

rootProject.name = 'reparto-formato'
```

`build.gradle`

```groovy
plugins {
    id 'java'
    // Automatiza la verificación y corrección de estilo para evitar debates manuales en revisiones
    id 'com.diffplug.spotless' version '8.12.0'
}

repositories {
    mavenCentral()
}

spotless {
    java {
        // Variante AOSP mantiene sangría de 4 espacios acorde con las convenciones de Java
        googleJavaFormat().aosp()
    }
}
```

`src/main/java/co/reparto/Tarifas.java`

```java
package co.reparto;

// Formato comprimido intencionalmente para que spotlessJavaCheck detecte las violaciones
public class Tarifas{
static long calcular(long kilos,boolean esExpress){long tarifa=5000+kilos*1200;if(esExpress)tarifa+=4000;return tarifa;}
}
```

```salida
$ ./gradlew spotlessCheck
FAILURE: Build failed with an exception.

* What went wrong:
Execution failed for task ':spotlessJavaCheck'.
> The following files had format violations:
      src/main/java/co/reparto/Tarifas.java
          @@ -1,5 +1,9 @@
           package·co.reparto;
           
          -public·class·Tarifas{
          -static·long·calcular(long·kilos,boolean·esExpress){long·tarifa=5000+kilos*1200;if(esExpress)tarifa+=4000;return·tarifa;}
          +public·class·Tarifas·{
          +····static·long·calcular(long·kilos,·boolean·esExpress)·{
          +········long·tarifa·=·5000·+·kilos·*·1200;
          +········if·(esExpress)·tarifa·+=·4000;
          +········return·tarifa;
          +····}
           }
  Run './gradlew spotlessApply' to fix all violations.

BUILD FAILED in 2s
```

`spotlessCheck` no cambia nada: muestra con `-` las líneas actuales y con `+` cómo deberían quedar. Los `·` son espacios.

**Ejemplo 2 · Spotless lo arregla**

Los mismos tres archivos. `spotlessApply` reescribe `Tarifas.java`; `cat` muestra cómo quedó y `spotlessCheck` ya pasa.

```salida
$ ./gradlew spotlessApply
BUILD SUCCESSFUL in 2s
$ cat src/main/java/co/reparto/Tarifas.java
package co.reparto;

public class Tarifas {
    static long calcular(long kilos, boolean esExpress) {
        long tarifa = 5000 + kilos * 1200;
        if (esExpress) tarifa += 4000;
        return tarifa;
    }
}
$ ./gradlew spotlessCheck
BUILD SUCCESSFUL in 1s
```

El formateador no le agrega llaves al `if` de una línea: esa decisión es tuya.

#### Comprueba que funciona

1. Ejecuta `./gradlew spotlessApply`. Debes ver: `BUILD SUCCESSFUL`.

2. Abre `Tarifas.java` (o ejecuta `cat src/main/java/co/reparto/Tarifas.java`) y luego `./gradlew spotlessCheck` otra vez. Debes ver: el método con sangría de 4 espacios, `long tarifa = 5000 + kilos * 1200;` en su propia línea, y `BUILD SUCCESSFUL`.

**Rompe y comprueba · 2 min:** rompe la indentación de `src/main/java/co/reparto/Tarifas.java` y ejecuta `./gradlew spotlessCheck`. El build fallará marcando las líneas desalineadas; corre `./gradlew spotlessApply` para comprobar la corrección automática.

**Si no ves eso:** si la terminal dice que no existe `./gradlew`, al proyecto le falta el wrapper de Gradle → créalo como explica el capítulo 6. Si `spotlessCheck` pasa en el ejemplo 1, el archivo no quedó en la ruta `src/main/java/co/reparto/` → muévelo ahí, con esa misma ruta.

### Tema 9: Revisión de código (Code Review) efectiva y lista de verificación · Aplicación · 35 min

#### Explicación

La **revisión de código** (*Code Review*) atrapa errores de diseño, casos borde y nombres confusos antes de llegar a `main`, y reparte el conocimiento del sistema en el equipo.

Para que funcione sin fricción, automatiza primero lo mecánico (formato, tamaño del PR, `System.out.println` olvidados) y reserva los comentarios humanos para la claridad y las reglas de negocio, siempre opinando sobre el código y nunca sobre la persona.

#### Ejemplos

```animacion
cc3-code-review
```

`RevisionPR.java`

```java
import java.util.*;

public class RevisionPR {
    record PullRequest(int lineasCambiadas, boolean tienePruebas, boolean tienePrintln) {}

    static List<String> revisar(PullRequest pr) {
        List<String> notas = new ArrayList<>();
        if (pr.lineasCambiadas() > 400) notas.add("PR demasiado grande (>400 lineas): dividir antes de revisar");
        if (!pr.tienePruebas()) notas.add("Faltan pruebas automatizadas para el cambio");
        if (pr.tienePrintln()) notas.add("Eliminar System.out.println de depuracion");
        return notas;
    }

    public static void main(String[] args) {
        var bueno = revisar(new PullRequest(120, true, false));
        var grande = revisar(new PullRequest(520, false, true));
        System.out.println("PR limpio: " + (bueno.isEmpty() ? "APROBADO" : bueno));
        System.out.println("PR con problemas (" + grande.size() + "): " + grande);
    }
}
```

```bash
java RevisionPR.java
```

```salida
PR limpio: APROBADO
PR con problemas (3): [PR demasiado grande (>400 lineas): dividir antes de revisar, Faltan pruebas automatizadas para el cambio, Eliminar System.out.println de depuracion]
```

#### Comprueba que funciona

1. Ejecuta `java RevisionPR.java` y comprueba que el PR pequeño pasa como `APROBADO` y el grande lista los 3 problemas.
2. **Rompe y comprueba · 2 min:** cambia `120` por `450` en `bueno` y vuelve a ejecutar. El PR dejará de aprobarse y sugerirá dividirlo.

**Si no ves eso:** comprueba que ejecutas `java` (JDK 21 o superior) desde la carpeta donde guardaste `RevisionPR.java`.

### Tema 10: Análisis estático de calidad con SonarQube y Quality Gates · Aplicación · 40 min

#### Explicación

El **análisis estático** inspecciona el código fuente sin ejecutarlo para detectar fallos probables (*bugs*), olores de código, complejidad cognitiva alta, bloques duplicados y puntos calientes de seguridad.

**SonarQube** reúne esas métricas en una **Quality Gate** (puerta de calidad) que corre en CI sobre el código nuevo: si aparecen bugs críticos, baja la cobertura por debajo del umbral o se dispara la complejidad, el Pull Request queda bloqueado automáticamente.

#### Ejemplos

```animacion
cc3-sonarqube
```

Levantar un servidor SonarQube completo requiere contenedor dedicado; este programa modela exactamente la evaluación de una **Quality Gate** estándar sobre las métricas de una rama.

`PuertaCalidad.java`

```java
import java.util.*;

public class PuertaCalidad {
    record MetricasSonar(int bugsCriticos, double coberturaPct, int complejidadMax) {}

    static String evaluar(MetricasSonar m) {
        List<String> fallos = new ArrayList<>();
        if (m.bugsCriticos() > 0) fallos.add("bugs criticos=" + m.bugsCriticos());
        if (m.coberturaPct() < 80.0) fallos.add("cobertura " + m.coberturaPct() + "% < 80.0%");
        if (m.complejidadMax() > 10) fallos.add("complejidad " + m.complejidadMax() + " > 10");
        return fallos.isEmpty() ? "QUALITY GATE: PASSED" : "QUALITY GATE: FAILED (" + String.join(", ", fallos) + ")";
    }

    public static void main(String[] args) {
        System.out.println("Rama limpia -> " + evaluar(new MetricasSonar(0, 86.5, 6)));
        System.out.println("Rama rota   -> " + evaluar(new MetricasSonar(1, 72.0, 14)));
    }
}
```

```bash
java PuertaCalidad.java
```

```salida
Rama limpia -> QUALITY GATE: PASSED
Rama rota   -> QUALITY GATE: FAILED (bugs criticos=1, cobertura 72.0% < 80.0%, complejidad 14 > 10)
```

#### Comprueba que funciona

1. Ejecuta `java PuertaCalidad.java` y confirma `PASSED` en la rama limpia y `FAILED` en la rama rota.
2. **Rompe y comprueba · 2 min:** cambia `86.5` por `79.9` en la rama limpia y vuelve a ejecutar. Debe pasar a `QUALITY GATE: FAILED (cobertura 79.9% < 80.0%)`.

**Si no ves eso:** en un proyecto Gradle real se conecta con el plugin `org.sonarqube` ejecutando `./gradlew sonar` con la URL del servidor y el token en variable de entorno.

## Autoevaluación del capítulo

```practica
id: cc3-porque
pregunta: Un buen comentario explica sobre todo...
opciones:
- Qué hace la línea (eso ya lo dice el código)
- [x] Por qué se hizo así (la razón que el código no puede expresar)
- El nombre del autor
- La fecha
pista: El código dice el "qué"; el comentario aporta el "porqué".
paso: Comentar el "qué" duplica lo que el código ya muestra.
paso: El valor está en el "porqué": la decisión o el contexto no obvio.
```

```practica
id: cc3-comentado
pregunta: ¿Qué se hace con un bloque de código viejo que quedó comentado "por si acaso"?
opciones:
- Se deja comentado para siempre
- [x] Se borra: el control de versiones (Git) guarda el historial
- Se mueve a otro archivo
- Se convierte en Javadoc
pista: Git ya recuerda lo que existió.
paso: El código comentado confunde y nadie se atreve a borrarlo.
paso: Se elimina; si hace falta, está en el historial de Git.
```
