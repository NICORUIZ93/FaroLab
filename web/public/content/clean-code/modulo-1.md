# Módulo 1: Nombres que revelan intención

**Objetivo:** elegir nombres de variables, métodos, clases y booleanos que expliquen el código sin comentarios, cambiar números mágicos por constantes con nombre y seguir las convenciones de nombres de Java.

**Vienes de:** [Módulo 0: Por qué código limpio](/curso/clean-code/0).

**Sigues con:** [Módulo 2: Funciones (métodos) pequeñas](/curso/clean-code/2).

**Para practicar:** en tu carpeta `reparto`, crea `Reparto.java`, copia el código completo de cada ejemplo y ejecuta `java Reparto.java`. Debe salir lo mismo que en el bloque de salida. Cuando un ejemplo muestra un «antes» y un «después», la salida de los dos es la misma: cambiar un nombre no cambia lo que hace el programa.

## Aprende construyendo

### Tema 1: Nombres que revelan intención · Fundamentos · 15 min

#### Explicación

Cuando guardas cosas en cajas y escribes en cada una «Facturas 2026» o «Ropa de invierno», encuentras todo sin abrirlas. Una caja que dice «Varios» obliga a vaciarla. Un nombre **revela intención** cuando dice, sin leer nada más, qué guarda una variable y para qué existe: `pesoEnKilos` en vez de `p`.

En Reparto, una línea como `if (d > l)` no dice si compara días, kilos o pesos. Quien la lee tiene que buscar dónde nacen `d` y `l`, y puede equivocarse al cambiarla.

Se le da a cada variable un nombre con el dato y, si hace falta, la unidad. Si una cuenta intermedia tiene significado, también se guarda en una variable con nombre.

#### Ejemplos

```animacion
cc01-variables
```

**Ejemplo 1 · Del número suelto al nombre**

Dos variables cuyo nombre dice qué guardan y en qué unidad, y una pregunta: ¿el paquete cabe en el peso máximo?

`Reparto.java`

```java
public class Reparto {
    public static void main(String[] args) {
        int pesoEnKilos = 12;
        int pesoMaximoEnKilos = 30;
        // Incluye la unidad en el nombre para evitar comparar magnitudes distintas por error
        System.out.println(pesoEnKilos <= pesoMaximoEnKilos);
    }
}
```

```salida
$ java Reparto.java
true
```

La línea 5 se lee como una frase: «¿el peso en kilos es menor o igual que el peso máximo?». La respuesta es `true`.

**Ejemplo 2 · Una cuenta con nombre**

Ahora el paquete pesa 35 kilos y queremos saber cuántos kilos sobran. La resta se guarda en una variable con nombre.

`Reparto.java`

```java
public class Reparto {
    public static void main(String[] args) {
        int pesoEnKilos = 35;
        int pesoMaximoEnKilos = 30;
        // Nombra el resultado intermedio para explicar el significado de la resta sin comentarios extra
        int kilosDeMas = pesoEnKilos - pesoMaximoEnKilos;
        System.out.println("Sobran " + kilosDeMas + " kilos");
    }
}
```

```salida
$ java Reparto.java
Sobran 5 kilos
```

`kilosDeMas` explica qué es `pesoEnKilos - pesoMaximoEnKilos` sin necesidad de un comentario.

#### Comprueba que funciona

1. Guarda el ejemplo 1 como `Reparto.java` en tu carpeta `reparto` y ejecuta `java Reparto.java`. Debes ver: `true`, la respuesta a «¿el peso en kilos es menor o igual que el peso máximo?».
2. Cambia el archivo por el ejemplo 2, guarda y ejecuta. Debes ver: `Sobran 5 kilos`. El nombre `kilosDeMas` dice qué es esa resta sin que haga falta un comentario.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Nombres que revelan intención», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sale `false` en el paso 1, cambiaste el peso al copiar → revisa los dos números del ejemplo. Si sale `cannot find symbol`, escribiste un nombre distinto en la declaración y en el uso (por ejemplo `kilosdeMas`) → Java distingue mayúsculas: deja los dos iguales.


### Tema 2: Nombres de métodos: verbos · Fundamentos · 10 min

#### Explicación

En una lista de tareas escribes «pagar el arriendo» o «llamar a mamá», no «cosa del martes». Cada tarea empieza con lo que vas a hacer. Un **método** es una acción del programa, así que su nombre empieza con un **verbo**: `calcularTarifa`, `asignarConductor`, `describirEstado`. Si responde sí o no, su nombre es una pregunta: `estaRetrasado()`.

En Reparto, un llamado como `manejar("P-104", true)` no dice qué pasa. Hay que abrir el método para saber si guarda, imprime o borra el pedido.

Se cambia el nombre vago por un verbo que diga qué hace, y los parámetros por nombres que digan qué reciben. Los métodos que devuelven `boolean` se nombran con `esta`, `es`, `tiene` o `puede`.

#### Ejemplos

```animacion
cc01-metodos
```

**Ejemplo 1 · Antes: un método que no dice qué hace**

Un método que arma el texto del estado de un pedido, con un nombre vago.

`Reparto.java`

```java
public class Reparto {
    // El nombre genérico "manejar" oculta si el método persiste, notifica o solo formatea texto
    static String manejar(String c, boolean ok) {
        if (ok) {
            return c + " entregado";
        }
        return c + " pendiente";
    }

    public static void main(String[] args) {
        System.out.println(manejar("P-104", true));
        System.out.println(manejar("P-105", false));
    }
}
```

```salida
$ java Reparto.java
P-104 entregado
P-105 pendiente
```

Leyendo solo `manejar("P-104", true)` no se sabe qué pasa: hay que abrir el método.

**Ejemplo 2 · Después: un verbo que lo dice**

El mismo método, con un verbo que dice qué hace y parámetros que dicen qué reciben.

`Reparto.java`

```java
public class Reparto {
    // El verbo "describirEstado" deja explícito que el método solo construye texto sin modificar estado
    static String describirEstado(String codigoDelPedido, boolean fueEntregado) {
        if (fueEntregado) {
            return codigoDelPedido + " entregado";
        }
        return codigoDelPedido + " pendiente";
    }

    public static void main(String[] args) {
        System.out.println(describirEstado("P-104", true));
        System.out.println(describirEstado("P-105", false));
    }
}
```

```salida
$ java Reparto.java
P-104 entregado
P-105 pendiente
```

Misma salida que el ejemplo 1. Solo cambiaron los nombres.

**Ejemplo 3 · Un método que responde sí o no**

Un método que devuelve `boolean` se nombra como pregunta.

`Reparto.java`

```java
public class Reparto {
    static final int DIAS_LIMITE_DE_ENTREGA = 3;

    // Nombra el predicado como pregunta para que las condiciones se lean de forma natural
    static boolean estaRetrasado(int diasDesdeDespacho) {
        return diasDesdeDespacho > DIAS_LIMITE_DE_ENTREGA;
    }

    public static void main(String[] args) {
        System.out.println(estaRetrasado(5));
        System.out.println(estaRetrasado(2));
    }
}
```

```salida
$ java Reparto.java
true
false
```

`estaRetrasado(5)` se lee «¿está retrasado un pedido de 5 días?»: sí (`true`). Con 2 días, no.

#### Comprueba que funciona

1. Guarda el ejemplo 1 (con `manejar`) y ejecuta `java Reparto.java`. Debes ver: `P-104 entregado` y `P-105 pendiente`.
2. Cambia el archivo por el ejemplo 2 (con `describirEstado`), guarda y ejecuta. Debes ver: exactamente las mismas dos líneas. Solo cambió el nombre, no el comportamiento.
3. Cambia por el ejemplo 3 y ejecuta. Debes ver: `true` y debajo `false`: con 5 días el pedido está retrasado; con 2, no.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Nombres de métodos: verbos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el paso 2 da `cannot find symbol`, renombraste el método en su declaración pero no en una de las dos llamadas del `main` → usa el mismo nombre en los tres lugares. Si en el paso 3 los dos valores salen iguales, cambiaste el límite de días al copiar → copia el ejemplo completo.


### Tema 3: Nombres de clases: sustantivos · Fundamentos · 10 min

#### Explicación

En una ferretería los cajones dicen «Tornillos» o «Bisagras», no «Cosas» ni «Material». Una **clase** representa una cosa del negocio, así que su nombre es un **sustantivo**: `Pedido`, `Conductor`, `Vehiculo`, `RevisorDeCarga`.

En Reparto, clases llamadas `Info`, `Datos`, `Manager` o `Procesador` no dicen qué guardan ni qué hacen. Cuando una clase solo se puede nombrar así, suele estar mezclando varias cosas distintas.

Te preguntas cómo se llama esa cosa en el lenguaje de Reparto (un vehículo, una asignación) y ese sustantivo es el nombre de la clase. Lo que la clase hace va en métodos con verbo.

#### Ejemplos

```animacion
cc01-clases
```

**Ejemplo 1 · Antes: Info y Procesador**

Dos clases que revisan si un vehículo puede llevar una carga, con nombres que no dicen nada del negocio.

`Reparto.java`

```java
// Sustantivos genéricos que esconden el rol real dentro del dominio de envíos
class Info {
    String placa;
    int capacidadEnKilos;
}

class Procesador {
    boolean revisar(Info info, int kilos) {
        return kilos <= info.capacidadEnKilos;
    }
}

public class Reparto {
    public static void main(String[] args) {
        Info info = new Info();
        info.placa = "KLM-123";
        info.capacidadEnKilos = 500;
        System.out.println(info.placa + " puede llevar 40 kg: " + new Procesador().revisar(info, 40));
    }
}
```

```salida
$ java Reparto.java
KLM-123 puede llevar 40 kg: true
```

`Info` puede ser cualquier cosa, y `Procesador` también.

**Ejemplo 2 · Después: sustantivos del negocio**

En Reparto, lo que tiene placa y capacidad es un **vehículo**, y quien revisa la carga es un **revisor de carga**.

`Reparto.java`

```java
// Modela la entidad física del negocio para alinear el código con el lenguaje de Reparto
class Vehiculo {
    String placa;
    int capacidadEnKilos;
}

// Separa la validación de capacidad en un rol específico del dominio
class RevisorDeCarga {
    boolean puedeLlevar(Vehiculo vehiculo, int kilos) {
        return kilos <= vehiculo.capacidadEnKilos;
    }
}

public class Reparto {
    public static void main(String[] args) {
        Vehiculo vehiculo = new Vehiculo();
        vehiculo.placa = "KLM-123";
        vehiculo.capacidadEnKilos = 500;
        System.out.println(vehiculo.placa + " puede llevar 40 kg: " + new RevisorDeCarga().puedeLlevar(vehiculo, 40));
    }
}
```

```salida
$ java Reparto.java
KLM-123 puede llevar 40 kg: true
```

Misma salida. Las clases son sustantivos (`Vehiculo`, `RevisorDeCarga`) y el método es una pregunta con verbo (`puedeLlevar`).

#### Comprueba que funciona

1. Guarda el ejemplo 1 (clases `Info` y `Procesador`) y ejecuta `java Reparto.java`. Debes ver: `KLM-123 puede llevar 40 kg: true`.
2. Cambia el archivo por el ejemplo 2 (clases `Vehiculo` y `RevisorDeCarga`), guarda y ejecuta. Debes ver: la misma línea, `KLM-123 puede llevar 40 kg: true`. Los nombres del negocio no cambiaron el resultado.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Nombres de clases: sustantivos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si aparece un error que nombra `Info` o `Procesador` en el paso 2, quedó un uso viejo en el `main` → cámbialo por `Vehiculo` o `RevisorDeCarga`. Si dice `false`, cambiaste la capacidad del vehículo → vuelve a copiar el ejemplo.


### Tema 4: Evitar abreviaturas y codificaciones · Fundamentos · 10 min

#### Explicación

Un mensaje lleno de abreviaturas («q mñn t llmo x lo dl pdd») se entiende solo si conoces a quien lo escribió. Las **abreviaturas** en el código (`cntPaq`, `dirEnt`) cortan palabras, y las **codificaciones** pegan el tipo al nombre (`strNombre`, `intCantidad`), algo que Java ya dice a la izquierda.

En Reparto, `intNumInt` puede ser «número de intentos» o «número interno». Además, si buscas «intentos» con Ctrl+F no encuentras nada, y en una reunión nadie sabe cómo pronunciarlo.

Se quitan los prefijos de tipo (`str`, `int`) y se escriben las palabras completas: `numeroDeIntentos`, `direccionDeEntrega`.

#### Ejemplos

```animacion
cc01-abreviaturas
```

**Ejemplo 1 · Antes: abreviaturas y prefijos**

Los datos de un intento de entrega, con nombres cortados y con el tipo pegado al nombre.

`Reparto.java`

```java
public class Reparto {
    public static void main(String[] args) {
        // Prefijos de tipo y abreviaturas dificultan la lectura y las búsquedas en el proyecto
        String strCodPed = "P-104";
        int intNumInt = 2;
        String dirEnt = "Carrera 7 # 72-41";
        System.out.println(strCodPed + ": intento " + intNumInt + " en " + dirEnt);
    }
}
```

```salida
$ java Reparto.java
P-104: intento 2 en Carrera 7 # 72-41
```

¿`intNumInt` es «número de intentos» o «número interno»? Cada quien lo lee distinto.

**Ejemplo 2 · Después: palabras completas**

Sin prefijos de tipo (`str`, `int`) y con palabras completas.

`Reparto.java`

```java
public class Reparto {
    public static void main(String[] args) {
        // Nombres completos permiten buscar conceptos del dominio y evitan redundar en el tipo
        String codigoDelPedido = "P-104";
        int numeroDeIntentos = 2;
        String direccionDeEntrega = "Carrera 7 # 72-41";
        System.out.println(codigoDelPedido + ": intento " + numeroDeIntentos + " en " + direccionDeEntrega);
    }
}
```

```salida
$ java Reparto.java
P-104: intento 2 en Carrera 7 # 72-41
```

Misma salida. Ahora, si buscas «intentos» con Ctrl+F, lo encuentras.

#### Comprueba que funciona

1. En el editor, busca «intentos» con Ctrl+F. Debes ver: que encuentra `numeroDeIntentos`, cosa que con `intNumInt` no pasaba.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Evitar abreviaturas y codificaciones», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si la salida en el ejemplo 2 pierde un espacio o el `#`, el texto entre comillas se dañó al copiar → copia de nuevo la línea del `println`. Si da `cannot find symbol`, una de las tres variables quedó con el nombre viejo en el `println` → cámbiala.


### Tema 5: Números mágicos y constantes con nombre · Fundamentos · 15 min

#### Explicación

Si en la nevera hay una nota que solo dice «30», nadie sabe si son días, grados o pesos. Un **número mágico** es un valor escrito suelto en el código, sin decir qué significa. Se reemplaza por una **constante con nombre**: un campo `static final` que no cambia mientras corre el programa, como `static final long RECARGO_SOBREPESO = 8000;`.

En Reparto, el 30 es el peso máximo sin recargo y también los días que un paquete puede estar en bodega. Si cambia una regla y tocas el 30 equivocado, se daña la otra.

Se busca cada número suelto, se le da un nombre en MAYÚSCULAS arriba de la clase y se usa ese nombre donde estaba el número.

#### Ejemplos

```animacion
cc01-numeros-magicos
```

**Ejemplo 1 · Antes: números sueltos**

La tarifa con recargo por sobrepeso y la regla de devolver paquetes que llevan mucho tiempo en bodega. Las dos usan un 30, pero significan cosas distintas.

`Reparto.java`

```java
public class Reparto {
    static long calcularTarifa(long kilos) {
        long tarifa = 5000 + kilos * 1200;
        // El 30 representa un umbral de peso, pero aparece sin contexto igual que el de bodega
        if (kilos > 30) {
            tarifa += 8000;
        }
        return tarifa;
    }

    static boolean debeDevolverse(int diasEnBodega) {
        return diasEnBodega > 30;
    }

    public static void main(String[] args) {
        System.out.println(calcularTarifa(31));
        System.out.println(debeDevolverse(31));
    }
}
```

```salida
$ java Reparto.java
50200
true
```

50200 = 5000 + 31 × 1200 + 8000. Pero si mañana el peso máximo cambia, ¿cuál de los dos 30 hay que tocar?

**Ejemplo 2 · Después: constantes con nombre**

Cada número pasa a una constante `static final` con un nombre que dice qué es.

`Reparto.java`

```java
public class Reparto {
    static final long TARIFA_BASE = 5000;
    static final long PRECIO_POR_KILO = 1200;
    // Desacopla el límite de sobrepeso del límite de permanencia aunque ambos valgan 30
    static final long PESO_MAXIMO_SIN_RECARGO = 30;
    static final long RECARGO_SOBREPESO = 8000;
    static final int DIAS_MAXIMOS_EN_BODEGA = 30;

    static long calcularTarifa(long kilos) {
        long tarifa = TARIFA_BASE + kilos * PRECIO_POR_KILO;
        if (kilos > PESO_MAXIMO_SIN_RECARGO) {
            tarifa += RECARGO_SOBREPESO;
        }
        return tarifa;
    }

    static boolean debeDevolverse(int diasEnBodega) {
        return diasEnBodega > DIAS_MAXIMOS_EN_BODEGA;
    }

    public static void main(String[] args) {
        System.out.println(calcularTarifa(31));
        System.out.println(debeDevolverse(31));
    }
}
```

```salida
$ java Reparto.java
50200
true
```

Misma salida que el ejemplo 1. Ahora los dos 30 tienen nombres distintos y cada uno se cambia sin tocar el otro.

#### Comprueba que funciona

1. Guarda el ejemplo 1 (con los dos `30` sueltos) y ejecuta `java Reparto.java`. Debes ver: `50200` y debajo `true`.
2. Cambia el archivo por el ejemplo 2, con las constantes `static final`, guarda y ejecuta. Debes ver: `50200` y `true` otra vez. Las constantes no cambian el resultado; solo le ponen nombre a cada número.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Números mágicos y constantes con nombre», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si la primera línea sale `42200`, falta sumar el recargo por sobrepeso → revisa que esté la línea que suma la constante del recargo. Si sale `error: cannot find symbol` con el nombre de una constante, la escribiste distinto en la declaración y en el uso → déjalas idénticas, con mayúsculas.

### Tema 6: Nombres de booleanos · Fundamentos · 10 min

#### Explicación

Un interruptor solo tiene dos posiciones, y su etiqueta dice qué pasa si está arriba: «Luz cocina». Un **booleano** guarda `true` o `false`, así que su nombre es una pregunta de sí o no: `esExpress`, `fueEntregado`, `tieneSobrepeso`.

En Reparto, nombres como `flag`, `ok` o `estado` no dicen qué significa `true`. Y un nombre en negativo, como `noFueEntregado`, obliga a leer `!noFueEntregado` como una doble negación.

Se guarda la condición en una variable con forma de pregunta, y se nombra en positivo para que el `if` se lea de corrido.

#### Ejemplos

```animacion
cc01-booleanos
```

**Ejemplo 1 · Una condición guardada con nombre**

La condición «pesa más de 30 kilos» se guarda en un booleano cuyo nombre es la pregunta.

`Reparto.java`

```java
public class Reparto {
    public static void main(String[] args) {
        int kilos = 35;
        // Extrae la regla de negocio a un booleano con forma de pregunta
        boolean tieneSobrepeso = kilos > 30;
        System.out.println(tieneSobrepeso);
    }
}
```

```salida
$ java Reparto.java
true
```

Sale `true`: 35 kilos sí tiene sobrepeso.

**Ejemplo 2 · Antes: un booleano en negativo**

Un pedido se cierra cuando fue entregado, pero el booleano se llama al revés.

`Reparto.java`

```java
public class Reparto {
    public static void main(String[] args) {
        // Nombrar en negativo fuerza una doble negación al verificar la condición positiva
        boolean noFueEntregado = false;
        if (!noFueEntregado) {
            System.out.println("Cerrar el pedido P-104");
        }
    }
}
```

```salida
$ java Reparto.java
Cerrar el pedido P-104
```

Para entender `!noFueEntregado` hay que pensar dos veces: «no es cierto que no fue entregado».

**Ejemplo 3 · Después: el mismo booleano en positivo**

`Reparto.java`

```java
public class Reparto {
    public static void main(String[] args) {
        // El nombre positivo elimina la doble negación y expresa directamente la regla de cierre
        boolean fueEntregado = true;
        if (fueEntregado) {
            System.out.println("Cerrar el pedido P-104");
        }
    }
}
```

```salida
$ java Reparto.java
Cerrar el pedido P-104
```

Misma salida que el ejemplo 2, y la condición se lee de una: «si fue entregado».

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `java Reparto.java`. Debes ver: `true`, porque 35 kilos sí tiene sobrepeso.
2. Cambia por el ejemplo 2 (con `!noFueEntregado`) y ejecuta. Debes ver: `Cerrar el pedido P-104`.
3. Cambia por el ejemplo 3 (con `fueEntregado`) y ejecuta. Debes ver: la misma línea, `Cerrar el pedido P-104`. Pasar el booleano a positivo no cambió la decisión.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Nombres de booleanos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si en el paso 3 no sale nada, invertiste el valor al pasarlo a positivo → con el nombre `fueEntregado` el valor debe ser `true` y el `if` sin `!`. Si el paso 2 no imprime, falta el `!` delante de `noFueEntregado`.


### Tema 7: Convenciones de nombres en Java · Fundamentos · 10 min

#### Explicación

En la calle, la forma de una señal te dice qué es antes de leerla: el octágono rojo es «Pare». Java tiene **convenciones de nombres** que hacen lo mismo: **PascalCase** para clases (`Conductor`), **camelCase** para variables, campos y métodos (`conductorAsignado`, `describirCapacidad()`) y **MAYÚSCULAS_CON_GUION_BAJO** para constantes (`MAXIMO_DE_ENTREGAS`). Los paquetes van en minúsculas: `co.reparto.envios`.

En Reparto trabajan varias personas y todas leen el código de las demás. Si cada una nombra a su manera, cuesta saber si `Codigo` es una clase o un campo.

Se escribe cada nombre según lo que es, y así se reconoce de una mirada.

#### Ejemplos

```animacion
cc01-convenciones
```

**Ejemplo 1 · Las cuatro formas en un solo programa**

Una clase, un campo, un método y una constante, cada uno con su convención.

`Reparto.java`

```java
class Conductor {
    static final int MAXIMO_DE_ENTREGAS = 12;
    String nombreCompleto;

    Conductor(String nombreCompleto) {
        this.nombreCompleto = nombreCompleto;
    }

    String describirCapacidad() {
        return nombreCompleto + " puede llevar " + MAXIMO_DE_ENTREGAS + " entregas";
    }
}

public class Reparto {
    public static void main(String[] args) {
        Conductor conductorAsignado = new Conductor("Carlos Rojas");
        System.out.println(conductorAsignado.describirCapacidad());
    }
}
```

```salida
$ java Reparto.java
Carlos Rojas puede llevar 12 entregas
```

`Conductor` (PascalCase) es una clase. `nombreCompleto` y `conductorAsignado` (camelCase) son un campo y una variable. `describirCapacidad()` (camelCase con paréntesis) es un método. `MAXIMO_DE_ENTREGAS` (mayúsculas) es una constante.

#### Comprueba que funciona

1. Guarda el ejemplo y ejecuta `java Reparto.java`. Debes ver: `Carlos Rojas puede llevar 12 entregas`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Convenciones de nombres en Java», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si da `cannot find symbol` con `conductor` o `Conductor`, cambiaste una mayúscula al copiar → en Java `Conductor` y `conductor` son nombres distintos. Si dice otro número de entregas, cambiaste el valor de `MAXIMO_DE_ENTREGAS`.

### Tema 8: El error más común: renombrar a mano · Fundamentos · 10 min

#### Explicación

Es como cambiarte de casa y avisarle solo al banco: el resto de tu correo sigue llegando a la dirección vieja. Al **renombrar a mano** es fácil cambiar la declaración y olvidar algún uso. Java no compila y dice `cannot find symbol` (no encuentro el símbolo), con la línea y el nombre que falta.

En Reparto, una variable aparece en varias líneas, a veces lejos de donde nace. Si se escapa un uso, el programa no arranca.

Primero ves el error real cuando se renombra solo la declaración. Después usas la acción **Rename** del editor (F2 en VS Code, Shift+F6 en IntelliJ IDEA), que cambia todos los usos a la vez.

#### Ejemplos

```animacion
cc01-error-renombrar
```

**Ejemplo 1 · El error: renombrar solo la declaración**

Se quiso renombrar `d` a `diasDesdeDespacho`, pero solo se cambió la línea 3. Las líneas 5 y 6 siguen usando `d`.

`Reparto.java`

```java
public class Reparto {
    public static void main(String[] args) {
        int diasDesdeDespacho = 5; // Solo se actualizó la declaración al renombrar manualmente
        int diasLimite = 3; // En la línea siguiente «d» falla al compilar: ya no existe en este alcance
        if (d > diasLimite) {
            System.out.println("Retrasado " + (d - diasLimite) + " días");
        }
    }
}
```

```salida
$ java Reparto.java
Reparto.java:5: error: cannot find symbol
        if (d > diasLimite) {
            ^
  symbol:   variable d
  location: class Reparto
Reparto.java:6: error: cannot find symbol
            System.out.println("Retrasado " + (d - diasLimite) + " días");
                                               ^
  symbol:   variable d
  location: class Reparto
2 errors
error: compilation failed
```

`cannot find symbol` («no encuentro el símbolo») dice el archivo y la línea (`Reparto.java:5`), y `symbol: variable d` dice qué nombre falta.

**Ejemplo 2 · El arreglo: renombrar con el editor**

Pon el cursor sobre la `d` original, presiona F2 en VS Code (Shift+F6 en IntelliJ IDEA), escribe `diasDesdeDespacho` y presiona Enter. El editor cambia los tres lugares a la vez.

`Reparto.java`

```java
public class Reparto {
    public static void main(String[] args) {
        // Rename del editor actualiza declaración y referencias de forma atómica sin romper compilación
        int diasDesdeDespacho = 5;
        int diasLimite = 3;
        if (diasDesdeDespacho > diasLimite) {
            System.out.println("Retrasado " + (diasDesdeDespacho - diasLimite) + " días");
        }
    }
}
```

```salida
$ java Reparto.java
Retrasado 2 días
```

Compila y sale lo que el programa hacía antes de renombrar.

#### Comprueba que funciona

1. Guarda el ejemplo 1 (solo la línea 3 renombrada) y ejecuta `java Reparto.java`. Debes ver: `Reparto.java:5: error: cannot find symbol`, la línea `symbol:   variable d` y al final `2 errors`.
2. Pon el cursor sobre la `d` original, presiona F2 en VS Code (Shift+F6 en IntelliJ IDEA), escribe `diasDesdeDespacho` y presiona Enter. Debes ver: que la palabra cambia en los tres lugares a la vez.
3. Guarda y ejecuta otra vez. Debes ver: `Retrasado 2 días`, sin ningún error.

**Rompe y comprueba · 2 min:** renombra una variable al declararla en `Reparto.java` dejando una referencia vieja sin actualizar y ejecuta `java Reparto.java`. Verás `cannot find symbol` señalando la línea exacta que quedó desfasada; restáurala.

**Si no ves eso:** si F2 no hace nada en VS Code, falta la extensión de Java → instala «Extension Pack for Java» (tema 5 del módulo 0). Si el error persiste, el archivo no quedó guardado después de renombrar → guarda con Ctrl+S y vuelve a ejecutar.

## Autoevaluación del capítulo

```practica
id: cc1-metodos
pregunta: Según las convenciones, ¿con qué se nombra un MÉTODO?
opciones:
- Con un sustantivo
- [x] Con un verbo (una acción), como calcularTotal
- Con un adjetivo
- En mayúsculas
pista: Un método hace algo.
paso: Las clases se nombran con sustantivos (son cosas).
paso: Los métodos, con verbos, porque representan acciones.
```

```practica
id: cc1-magico
pregunta: Un "número mágico" como 0.19 suelto en el código, ¿cómo se limpia?
opciones:
- Comentándolo
- [x] Dándole nombre en una constante, como IVA = 0.19
- Borrándolo
- Pasándolo a String
pista: Un valor sin nombre no explica qué significa.
paso: 0.19 suelto no dice qué representa ni dónde más se usa.
paso: Una constante con nombre (IVA) revela intención y centraliza el valor.
```
