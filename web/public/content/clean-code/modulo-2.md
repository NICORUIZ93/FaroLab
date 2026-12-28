# Módulo 2: Funciones (métodos) pequeñas

**Objetivo:** escribir métodos cortos que hagan una sola cosa, con un solo nivel de abstracción, pocos parámetros y sin efectos escondidos; separar comandos de consultas y extraer métodos sin cambiar lo que hace el programa.

**Vienes de:** [Módulo 1: Nombres que revelan intención](/curso/clean-code/1).

**Sigues con:** [Módulo 3: Comentarios y formato](/curso/clean-code/3).

**Para practicar:** en tu carpeta `reparto`, copia el código completo de cada ejemplo en `Reparto.java` y ejecuta `java Reparto.java`. Debe salir lo mismo que en el bloque de salida. En los ejemplos de «antes» y «después», la salida es la misma: mover código a un método nuevo no cambia lo que hace el programa.

## Aprende construyendo

### Tema 1: Funciones pequeñas · Fundamentos · 15 min

#### Explicación

Un libro con capítulos cortos y títulos claros se lee mejor que uno con un solo bloque de cien páginas. En Java las funciones se llaman **métodos**, y un **método pequeño** tiene pocas líneas y un nombre que resume lo que hace.

En Reparto, un `main` que calcula la tarifa, revisa datos e imprime el recibo obliga a leer todo para saber qué hace. Y cuando cambia una sola cosa, hay que buscarla entre todas las demás.

Se identifican los bloques de líneas que hacen una tarea (calcular, imprimir), cada uno pasa a un método con nombre, y `main` queda como un índice que los llama en orden.

#### Ejemplos

```animacion
cc02-pequenas
```

**Ejemplo 1 · Antes: todo dentro de main**

Un programa que calcula la tarifa de un envío y la imprime en un recibo. Todo está en `main`.

`Reparto.java`

```java
public class Reparto {
    public static void main(String[] args) {
        // Mezcla cálculo de tarifa e impresión de salida en un mismo bloque monolítico
        String cliente = "Ana Torres";
        long kilos = 3;
        boolean esExpress = true;
        long tarifa = 5000 + kilos * 1200;
        if (esExpress) {
            tarifa += 4000;
        }
        System.out.println("Cliente: " + cliente);
        System.out.println("Tarifa: " + tarifa);
    }
}
```

```salida
$ java Reparto.java
Cliente: Ana Torres
Tarifa: 12600
```

Para saber qué hace `main` hay que leer las nueve líneas y adivinar cuáles calculan y cuáles imprimen.

**Ejemplo 2 · Después: main como un índice**

El cálculo va a `calcularTarifa` y la impresión a `imprimirRecibo`. `main` solo los llama.

`Reparto.java`

```java
public class Reparto {
    // Orquesta el flujo principal en alto nivel sin mezclar fórmulas ni detalles de formato
    public static void main(String[] args) {
        long tarifa = calcularTarifa(3, true);
        imprimirRecibo("Ana Torres", tarifa);
    }

    // Aísla la regla de cobro para que pueda reutilizarse o cambiar sin afectar la salida
    static long calcularTarifa(long kilos, boolean esExpress) {
        long tarifa = 5000 + kilos * 1200;
        if (esExpress) {
            tarifa += 4000;
        }
        return tarifa;
    }

    static void imprimirRecibo(String cliente, long tarifa) {
        System.out.println("Cliente: " + cliente);
        System.out.println("Tarifa: " + tarifa);
    }
}
```

```salida
$ java Reparto.java
Cliente: Ana Torres
Tarifa: 12600
```

Misma salida. Ahora `main` se lee de corrido: calcular la tarifa e imprimir el recibo. Cada método tiene menos de siete líneas.

#### Comprueba que funciona

1. Guarda el ejemplo 1 (todo dentro de `main`) como `Reparto.java` y ejecuta `java Reparto.java`. Debes ver: `Cliente: Ana Torres` y `Tarifa: 12600`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Funciones pequeñas», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sale `cannot find symbol` con `calcularTarifa` o `imprimirRecibo`, copiaste el `main` pero no el método que llama → copia la clase completa. Si la tarifa cambia, se alteró un número al mover el cálculo → vuelve a pegar el ejemplo entero.

### Tema 2: Hacer una sola cosa · Fundamentos · 15 min

#### Explicación

En un restaurante el cocinero cocina y el mesero atiende la mesa. Si el cocinero también sale a cobrar, la cocina se para. Un método debe **hacer una sola cosa**. Una prueba sencilla: si puedes sacar de él otro método con un nombre que no repita el suyo, hacía más de una.

En Reparto, `despachar` que marca el pedido y además manda un SMS hace dos cosas. Si un pedido interno entre bodegas no debe llevar SMS, no hay forma de marcarlo sin mandar el mensaje.

Se saca cada cosa a su propio método (`marcarComoDespachado`, `avisarAlCliente`), el método original solo los llama, y cada parte se puede usar por separado.

#### Ejemplos

```animacion
cc02-una-cosa
```

**Ejemplo 1 · Antes: un método que hace dos cosas**

`despachar` marca el pedido como despachado y además le manda un mensaje al cliente.

`Reparto.java`

```java
import java.util.ArrayList;
import java.util.List;

public class Reparto {
    static List<String> despachados = new ArrayList<>();

    // Acopla el registro de estado con la notificación SMS e impide reutilizarlos por separado
    static void despachar(String codigoDelPedido, String celular) {
        despachados.add(codigoDelPedido);
        System.out.println("SMS a " + celular + ": tu pedido " + codigoDelPedido + " va en camino");
    }

    public static void main(String[] args) {
        despachar("P-104", "3001234567");
        System.out.println("Despachados: " + despachados);
    }
}
```

```salida
$ java Reparto.java
SMS a 3001234567: tu pedido P-104 va en camino
Despachados: [P-104]
```

**Ejemplo 2 · Después: una cosa por método**

Cada cosa sale a un método con su nombre. `despachar` queda coordinando los dos pasos.

`Reparto.java`

```java
import java.util.ArrayList;
import java.util.List;

public class Reparto {
    static List<String> despachados = new ArrayList<>();

    // Coordina el despacho completo delegando cada responsabilidad a un método independiente
    static void despachar(String codigoDelPedido, String celular) {
        marcarComoDespachado(codigoDelPedido);
        avisarAlCliente(codigoDelPedido, celular);
    }

    static void marcarComoDespachado(String codigoDelPedido) {
        despachados.add(codigoDelPedido);
    }

    static void avisarAlCliente(String codigoDelPedido, String celular) {
        System.out.println("SMS a " + celular + ": tu pedido " + codigoDelPedido + " va en camino");
    }

    public static void main(String[] args) {
        despachar("P-104", "3001234567");
        System.out.println("Despachados: " + despachados);
    }
}
```

```salida
$ java Reparto.java
SMS a 3001234567: tu pedido P-104 va en camino
Despachados: [P-104]
```

Misma salida que el ejemplo 1.

**Ejemplo 3 · La ganancia: usar una parte sola**

Un pedido interno entre bodegas no lleva SMS. Como marcar ya es un método aparte, se usa solo. `Reparto.java` es el del ejemplo 2 con una línea más en `main`:

`Reparto.java`

```java
import java.util.ArrayList;
import java.util.List;

public class Reparto {
    static List<String> despachados = new ArrayList<>();

    static void despachar(String codigoDelPedido, String celular) {
        marcarComoDespachado(codigoDelPedido);
        avisarAlCliente(codigoDelPedido, celular);
    }

    static void marcarComoDespachado(String codigoDelPedido) {
        despachados.add(codigoDelPedido);
    }

    static void avisarAlCliente(String codigoDelPedido, String celular) {
        System.out.println("SMS a " + celular + ": tu pedido " + codigoDelPedido + " va en camino");
    }

    public static void main(String[] args) {
        despachar("P-104", "3001234567");
        // Traslado interno entre bodegas: reutiliza el registro sin enviar notificación SMS
        marcarComoDespachado("INT-7");
        System.out.println("Despachados: " + despachados);
    }
}
```

```salida
$ java Reparto.java
SMS a 3001234567: tu pedido P-104 va en camino
Despachados: [P-104, INT-7]
```

`INT-7` quedó despachado y no salió ningún SMS para él.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `java Reparto.java`. Debes ver: `SMS a 3001234567: tu pedido P-104 va en camino` y `Despachados: [P-104]`.
2. Cambia por el ejemplo 2 (con `marcarComoDespachado` y `avisarAlCliente`) y ejecuta. Debes ver: las mismas dos líneas.
3. Cambia por el ejemplo 3 y ejecuta. Debes ver: una sola línea de SMS (la de `P-104`) y `Despachados: [P-104, INT-7]`. Que `INT-7` aparezca sin su SMS es la prueba de que ya puedes usar cada parte sola.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Hacer una sola cosa», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si en el paso 3 aparece un SMS para `INT-7`, llamaste a `despachar` en vez de `marcarComoDespachado` en la línea nueva del `main` → cambia esa llamada. Si sale `cannot find symbol: variable despachados`, falta la lista declarada arriba en la clase.


### Tema 3: Un nivel de abstracción por función · Aplicación · 15 min

#### Explicación

Unas instrucciones para llegar a tu casa dicen «toma la Calle 26 y gira en la 68», no «pisa el acelerador 30 segundos». El **nivel de abstracción** es qué tan cerca del negocio o del detalle está una línea: `validarDireccion(direccion)` dice qué se hace; `direccion.replace("#", "No.")` dice cómo. Un método debe tener **un solo nivel**.

En Reparto, `imprimirGuia` que mezcla «revisar que haya dirección» con cambios de letras obliga a saltar entre ideas grandes y detalles en cada línea.

Los detalles bajan a métodos con nombre, el método de arriba queda con pasos del mismo nivel, y los métodos que usa se escriben debajo, en el orden en que se llaman.

#### Ejemplos

```animacion
cc02-nivel
```

**Ejemplo 1 · Antes: alto y bajo nivel mezclados**

`imprimirGuia` mezcla una idea de negocio (revisar que haya dirección) con detalles de texto (`toUpperCase`, `replace`).

`Reparto.java`

```java
public class Reparto {
    static void imprimirGuia(String codigo, String direccion) {
        // Mezcla validación de regla de negocio con transformación de cadenas de bajo nivel
        if (direccion.isBlank()) {
            throw new IllegalArgumentException("Falta la dirección");
        }
        String guia = "Guía: " + codigo.toUpperCase() + " | " + direccion.replace("#", "No.");
        System.out.println(guia);
    }

    public static void main(String[] args) {
        imprimirGuia("p-104", "Calle 26 # 68-35");
    }
}
```

```salida
$ java Reparto.java
Guía: P-104 | Calle 26 No. 68-35
```

**Ejemplo 2 · Después: cada método en un solo nivel**

`imprimirGuia` queda con dos pasos del mismo nivel; los detalles bajan a métodos que van debajo, en el orden en que se llaman.

`Reparto.java`

```java
public class Reparto {
    // Mantiene un único nivel de abstracción delegando validación y formato en métodos inferiores
    static void imprimirGuia(String codigo, String direccion) {
        validarDireccion(direccion);
        System.out.println(armarGuia(codigo, direccion));
    }

    // Garantiza que nunca se emita una guía sin dirección de entrega válida
    static void validarDireccion(String direccion) {
        if (direccion.isBlank()) {
            throw new IllegalArgumentException("Falta la dirección");
        }
    }

    static String armarGuia(String codigo, String direccion) {
        return "Guía: " + codigo.toUpperCase() + " | " + direccion.replace("#", "No.");
    }

    public static void main(String[] args) {
        imprimirGuia("p-104", "Calle 26 # 68-35");
    }
}
```

```salida
$ java Reparto.java
Guía: P-104 | Calle 26 No. 68-35
```

Misma salida. Quien lee `imprimirGuia` entiende el qué; quien necesita el cómo baja a `armarGuia`.

#### Comprueba que funciona

1. Guarda el ejemplo 1 (con `toUpperCase` y `replace` dentro de `imprimirGuia`) y ejecuta `java Reparto.java`. Debes ver: `Guía: P-104 | Calle 26 No. 68-35`.
2. Cambia por el ejemplo 2, donde los detalles bajan a otros métodos, y ejecuta. Debes ver: la misma línea, `Guía: P-104 | Calle 26 No. 68-35`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Un nivel de abstracción por función», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sale `# ` en vez de `No. `, falta el `replace` dentro del método que arma la guía → cópialo del ejemplo. Si el código sale en minúsculas, se perdió el `toUpperCase()` al mover el detalle a su método.

### Tema 4: Pocos parámetros: objeto parámetro con record · Aplicación · 20 min

#### Explicación

Cuando mandas un paquete no le dictas al mensajero diez datos sueltos: llenas una guía con casillas para remitente, destino y peso. Agrupar datos que viajan juntos en un objeto se llama **objeto parámetro** (introduce parameter object), y en Java se hace con un **record**: una clase corta e inmutable para datos, a la que Java le crea sola el constructor y los métodos de acceso.

En Reparto, un método con cinco parámetros, tres de ellos `String`, deja cruzar la dirección con la ciudad sin que Java avise: la etiqueta sale mal y el paquete se pierde.

Se agrupan los datos que andan juntos en records (`Destino`, `Paquete`) y el método recibe esos records en vez de los datos sueltos.

#### Ejemplos

```animacion
cc02-parametros
```

**Ejemplo 1 · Cinco parámetros**

Un método que arma la etiqueta de un paquete con cinco datos.

`Reparto.java`

```java
public class Reparto {
    // Recibe demasiados parámetros posicionales del mismo tipo, propenso a intercambios silenciosos
    static String crearEtiqueta(String cliente, String direccion, String ciudad, long kilos, boolean esExpress) {
        return cliente + " | " + direccion + ", " + ciudad + " | " + kilos + " kg" + (esExpress ? " | EXPRESS" : "");
    }

    public static void main(String[] args) {
        System.out.println(crearEtiqueta("Ana Torres", "Calle 26 # 68-35", "Bogotá", 3, true));
    }
}
```

```salida
$ java Reparto.java
Ana Torres | Calle 26 # 68-35, Bogotá | 3 kg | EXPRESS
```

**Ejemplo 2 · El problema: cruzar dos parámetros**

En la línea 7, `ciudad` y `direccion` quedaron al revés. Los dos son `String`, así que Java compila igual.

`Reparto.java`

```java
public class Reparto {
    static String crearEtiqueta(String cliente, String direccion, String ciudad, long kilos, boolean esExpress) {
        return cliente + " | " + direccion + ", " + ciudad + " | " + kilos + " kg" + (esExpress ? " | EXPRESS" : "");
    }

    public static void main(String[] args) {
        // Error silencioso: ciudad y dirección comparten tipo String y el compilador no detecta el cruce
        System.out.println(crearEtiqueta("Ana Torres", "Bogotá", "Calle 26 # 68-35", 3, true));
    }
}
```

```salida
$ java Reparto.java
Ana Torres | Bogotá, Calle 26 # 68-35 | 3 kg | EXPRESS
```

No hay ningún error: la etiqueta sale mal y el paquete se pierde.

**Ejemplo 3 · El arreglo: objetos parámetro con record**

Los datos que andan juntos se agrupan en dos records: `Destino` (dirección y ciudad) y `Paquete` (kilos y si es express). `crearEtiqueta` pasa de cinco parámetros a tres.

`Reparto.java`

```java
// Agrupa los datos geográficos cohesivos en un tipo inmutable para evitar cruces por posición
record Destino(String direccion, String ciudad) {}

// Agrupa atributos físicos y de prioridad propios del envío
record Paquete(long kilos, boolean esExpress) {}

public class Reparto {
    // Reduce la aridad usando tipos distintos que impiden confundir argumentos al compilar
    static String crearEtiqueta(String cliente, Destino destino, Paquete paquete) {
        return cliente + " | " + destino.direccion() + ", " + destino.ciudad() + " | " + paquete.kilos() + " kg"
                + (paquete.esExpress() ? " | EXPRESS" : "");
    }

    public static void main(String[] args) {
        Destino destino = new Destino("Calle 26 # 68-35", "Bogotá");
        Paquete paquete = new Paquete(3, true);
        System.out.println(crearEtiqueta("Ana Torres", destino, paquete));
    }
}
```

```salida
$ java Reparto.java
Ana Torres | Calle 26 # 68-35, Bogotá | 3 kg | EXPRESS
```

Misma salida que el ejemplo 1. `destino.direccion()` es el método de acceso que Java crea solo en cada record. Si ahora cruzas `destino` y `paquete`, Java no compila: son tipos distintos.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `java Reparto.java`. Debes ver: `Ana Torres | Calle 26 # 68-35, Bogotá | 3 kg | EXPRESS`.
2. Cambia por el ejemplo 2 (ciudad y dirección cruzadas) y ejecuta. Debes ver: `Ana Torres | Bogotá, Calle 26 # 68-35 | 3 kg | EXPRESS`, sin ningún error. Java no te avisa porque los dos son `String`.
3. Cambia por el ejemplo 3 (con los records `Destino` y `Paquete`) y ejecuta. Debes ver: otra vez la etiqueta correcta del paso 1.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Pocos parámetros: objeto parámetro con record», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el paso 3 dice `cannot find symbol` con `direccion`, escribiste `destino.direccion` sin paréntesis → en un record se lee con `destino.direccion()`. Si dice que no encuentra `Destino`, falta la línea `record Destino(...)` arriba del archivo.


### Tema 5: Sin efectos secundarios ocultos · Aplicación · 15 min

#### Explicación

Si preguntas el precio de algo en una tienda y te lo cobran sin comprarlo, hubo una sorpresa. Un **efecto secundario** es un cambio que un método hace fuera de sí mismo: modificar un campo, una lista o imprimir. Es **oculto** cuando el nombre no lo anuncia. Un método sin efectos se llama **función pura**: se puede llamar las veces que quieras sin cambiar nada.

En Reparto, si `calcularTarifa` también cuenta un cobro, cada cotización se registra como si el cliente hubiera pagado y los reportes quedan mal.

Se deja el cálculo puro y el cambio pasa a un método cuyo nombre lo diga, como `registrarCobro`.

#### Ejemplos

```animacion
cc02-efectos
```

**Ejemplo 1 · Antes: cotizar cuenta como cobro**

`calcularTarifa` también suma 1 a `cobrosRegistrados`, aunque su nombre no lo dice. El cliente solo pidió una cotización y luego pagó una vez.

`Reparto.java`

```java
public class Reparto {
    static int cobrosRegistrados = 0;

    // Efecto secundario oculto: muta el contador global cada vez que alguien solo cotiza
    static long calcularTarifa(long kilos) {
        cobrosRegistrados++;
        return 5000 + kilos * 1200;
    }

    public static void main(String[] args) {
        System.out.println("Cotización: " + calcularTarifa(3));
        System.out.println("Cobro: " + calcularTarifa(3));
        System.out.println("Cobros registrados: " + cobrosRegistrados);
    }
}
```

```salida
$ java Reparto.java
Cotización: 8600
Cobro: 8600
Cobros registrados: 2
```

Hubo un solo cobro, pero el programa cuenta 2: la cotización también contó.

**Ejemplo 2 · Después: calcular sin efectos y cobrar con nombre**

`calcularTarifa` solo calcula. El conteo pasa a `registrarCobro`, que lo dice en su nombre.

`Reparto.java`

```java
public class Reparto {
    static int cobrosRegistrados = 0;

    // Función pura: cotizar no altera ningún estado externo y puede repetirse sin riesgo
    static long calcularTarifa(long kilos) {
        return 5000 + kilos * 1200;
    }

    // Expone explícitamente en el nombre la mutación del contador de cobros
    static long registrarCobro(long kilos) {
        cobrosRegistrados++;
        return calcularTarifa(kilos);
    }

    public static void main(String[] args) {
        System.out.println("Cotización: " + calcularTarifa(3));
        System.out.println("Cobro: " + registrarCobro(3));
        System.out.println("Cobros registrados: " + cobrosRegistrados);
    }
}
```

```salida
$ java Reparto.java
Cotización: 8600
Cobro: 8600
Cobros registrados: 1
```

Ahora sale 1, el número correcto. Aquí la salida sí cambia a propósito: se corrigió un error.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `java Reparto.java`. Debes ver: `Cotización: 8600`, `Cobro: 8600` y `Cobros registrados: 2`. Ese 2 es el error: la cotización también contó.
2. Cambia por el ejemplo 2 (con `registrarCobro`) y ejecuta. Debes ver: las dos primeras líneas iguales y `Cobros registrados: 1`. Aquí la salida cambia a propósito, porque se corrigió el efecto escondido.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Sin efectos secundarios ocultos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si en el paso 2 sigue saliendo `2`, quedó el `cobrosRegistrados++` dentro de `calcularTarifa` → debe estar solo en `registrarCobro`. Si sale `0`, en el `main` la línea del cobro llama a `calcularTarifa` en vez de a `registrarCobro`.


### Tema 6: Separar comandos de consultas (CQS) · Aplicación · 15 min

#### Explicación

En el banco, preguntar el saldo no debería mover tu plata. Preguntar y hacer son cosas distintas. **CQS** (Command-Query Separation, separación de comandos y consultas) dice que un método hace una de dos cosas: una **consulta** responde y no cambia nada; un **comando** cambia algo y no devuelve nada (`void`).

En Reparto, si `asignar` agrega un pedido y además responde si cabe otro, una línea que parece solo preguntar termina asignando un pedido que nadie pidió.

Se parte el método en dos: una consulta (`puedeRecibirOtraEntrega`) que solo responde, y un comando (`asignar`) que solo cambia.

#### Ejemplos

```animacion
cc02-cqs
```

**Ejemplo 1 · Antes: una pregunta que cambia cosas**

`asignar` agrega el pedido y además responde si todavía cabe otro. La línea 16 parece solo preguntar, pero asigna `P-105` sin querer.

`Reparto.java`

```java
import java.util.ArrayList;
import java.util.List;

public class Reparto {
    static final int MAXIMO_DE_ENTREGAS = 12;
    static List<String> entregasDeCarlos = new ArrayList<>();

    static boolean asignar(String codigoDelPedido) { // Viola CQS: modifica la lista y responde a la vez
        entregasDeCarlos.add(codigoDelPedido);
        return entregasDeCarlos.size() < MAXIMO_DE_ENTREGAS;
    }

    public static void main(String[] args) {
        asignar("P-104");
        System.out.println("Asignados: " + entregasDeCarlos);
        System.out.println("¿Cabe otro? " + asignar("P-105")); // Termina asignando P-105 al consultar capacidad
        System.out.println("Asignados: " + entregasDeCarlos);
    }
}
```

```salida
$ java Reparto.java
Asignados: [P-104]
¿Cabe otro? true
Asignados: [P-104, P-105]
```

Entre la primera y la última línea apareció `P-105`, y nadie lo pidió.

**Ejemplo 2 · Después: una consulta y un comando**

`puedeRecibirOtraEntrega` solo responde. `asignar` solo cambia y es `void`.

`Reparto.java`

```java
import java.util.ArrayList;
import java.util.List;

public class Reparto {
    static final int MAXIMO_DE_ENTREGAS = 12;
    static List<String> entregasDeCarlos = new ArrayList<>();

    // Consulta pura (CQS): verifica el límite de entregas sin alterar la lista
    static boolean puedeRecibirOtraEntrega() {
        return entregasDeCarlos.size() < MAXIMO_DE_ENTREGAS;
    }

    // Comando puro (CQS): cambia el estado de asignaciones sin devolver valores
    static void asignar(String codigoDelPedido) {
        entregasDeCarlos.add(codigoDelPedido);
    }

    public static void main(String[] args) {
        asignar("P-104");
        System.out.println("Asignados: " + entregasDeCarlos);
        System.out.println("¿Cabe otro? " + puedeRecibirOtraEntrega());
        System.out.println("Asignados: " + entregasDeCarlos);
    }
}
```

```salida
$ java Reparto.java
Asignados: [P-104]
¿Cabe otro? true
Asignados: [P-104]
```

Preguntar ya no cambia nada: la lista sigue con solo `P-104`.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `java Reparto.java`. Debes ver: `Asignados: [P-104]`, `¿Cabe otro? true` y `Asignados: [P-104, P-105]`. La pregunta cambió la lista.
2. Cambia por el ejemplo 2 (con `puedeRecibirOtraEntrega`) y ejecuta. Debes ver: `Asignados: [P-104]` tanto al principio como al final. Preguntar ya no asigna nada.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Separar comandos de consultas (CQS)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si en el paso 2 la última línea sigue mostrando `P-105`, el `main` todavía llama a `asignar("P-105")` dentro del `println` → esa línea debe llamar a `puedeRecibirOtraEntrega()`. Si dice `'void' type not allowed here`, metiste el comando `asignar` dentro de un `println`.


### Tema 7: Extraer método (Extract Method) · Aplicación · 15 min

#### Explicación

Cuando un párrafo de un documento se repite, lo pones en un anexo con título y escribes «ver anexo». **Extraer método** (Extract Method) es lo mismo en el código: mover unas líneas a un método nuevo con nombre y dejar en su lugar el llamado. Es la **refactorización** (cambio de forma sin cambiar lo que hace) más usada.

En Reparto, un recibo con el cálculo de la tarifa metido en un `println` y una línea de separación repetida es difícil de leer y de cambiar.

Seleccionas las líneas, presionas Ctrl+Alt+M en IntelliJ IDEA (en VS Code, Ctrl+. y «Extract to method»), escribes el nombre y compruebas que la salida no cambió. Se hace de a una extracción.

#### Ejemplos

```animacion
cc02-extraer
```

**Ejemplo 1 · Antes: el cálculo metido en el recibo**

`Reparto.java`

```java
public class Reparto {
    public static void main(String[] args) {
        // El cálculo de la tarifa y el borde visual están incrustados directamente en la impresión
        System.out.println("========================");
        System.out.println("Cliente: Ana Torres");
        System.out.println("Tarifa: " + (5000 + 3 * 1200));
        System.out.println("========================");
    }
}
```

```salida
$ java Reparto.java
========================
Cliente: Ana Torres
Tarifa: 8600
========================
```

**Ejemplo 2 · Extraer el cálculo**

Selecciona `5000 + 3 * 1200`, presiona Ctrl+Alt+M en IntelliJ IDEA (en VS Code, Ctrl+. y «Extract to method») y escribe el nombre `calcularTarifa`. El editor crea el método y deja el llamado.

`Reparto.java`

```java
public class Reparto {
    public static void main(String[] args) {
        System.out.println("========================");
        System.out.println("Cliente: Ana Torres");
        System.out.println("Tarifa: " + calcularTarifa());
        System.out.println("========================");
    }

    // Extrae la expresión aritmética para nombrar la intención sin alterar la salida
    static int calcularTarifa() {
        return 5000 + 3 * 1200;
    }
}
```

```salida
$ java Reparto.java
========================
Cliente: Ana Torres
Tarifa: 8600
========================
```

Misma salida. Extraer no cambia lo que hace el programa.

**Ejemplo 3 · Extraer la línea repetida**

La línea de iguales aparece dos veces. Se extrae una vez a `imprimirSeparador` y se llama en los dos lugares.

`Reparto.java`

```java
public class Reparto {
    public static void main(String[] args) {
        imprimirSeparador();
        System.out.println("Cliente: Ana Torres");
        System.out.println("Tarifa: " + calcularTarifa());
        imprimirSeparador();
    }

    // Centraliza el formato del borde repetido para ajustarlo en un único sitio
    static void imprimirSeparador() {
        System.out.println("========================");
    }

    static int calcularTarifa() {
        return 5000 + 3 * 1200;
    }
}
```

```salida
$ java Reparto.java
========================
Cliente: Ana Torres
Tarifa: 8600
========================
```

Otra vez la misma salida. Si mañana el separador cambia, se cambia en una sola línea.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `java Reparto.java`. Debes ver: la línea de iguales, `Cliente: Ana Torres`, `Tarifa: 8600` y otra vez la línea de iguales.
2. Extrae la línea de iguales a `imprimirSeparador`, como en el ejemplo 3, y ejecuta. Debes ver: otra vez las mismas cuatro líneas.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Extraer método (Extract Method)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el editor no ofrece «Extract to method», el archivo no está abierto dentro de una carpeta con la extensión de Java activa → abre la carpeta `reparto` con File → Open Folder. Si sale `Tarifa: 50003600`, faltan los paréntesis alrededor de la cuenta y Java pegó los números como texto.

### Tema 8: El error más común: cambiar un parámetro dentro del método · Aplicación · 10 min

#### Explicación

Si le prestas a alguien una fotocopia de tu cuaderno y la raya, tu cuaderno sigue igual. Java pasa a los métodos una **copia del valor** de cada variable. Si un método cambia su parámetro (`tarifa = tarifa - 1000`), cambia la copia, y la variable de afuera queda igual.

En Reparto, al extraer el descuento a un método que cambia su parámetro, no hay error de compilación: el programa simplemente cobra sin el descuento.

Primero ves el resultado equivocado. Después el arreglo: el método **devuelve** el valor nuevo (`return tarifa - 1000`) y quien lo llama lo guarda en una variable.

#### Ejemplos

```animacion
cc02-error-parametro
```

**Ejemplo 1 · El error: el método cambia su parámetro**

Se extrajo el descuento de 1000 pesos a un método que cambia su parámetro `tarifa`. Se espera 7600.

`Reparto.java`

```java
public class Reparto {
    // Error común: Java pasa primitivos por valor, así que modificar el parámetro no afecta a quien llama
    static void aplicarDescuento(long tarifa) {
        tarifa = tarifa - 1000;
    }

    public static void main(String[] args) {
        long tarifa = 8600;
        aplicarDescuento(tarifa);
        System.out.println("Tarifa con descuento: " + tarifa);
    }
}
```

```salida
$ java Reparto.java
Tarifa con descuento: 8600
```

Sale 8600. El método restó sobre una copia de `tarifa`; la variable de `main` nunca cambió.

**Ejemplo 2 · El arreglo: devolver el valor nuevo**

El método devuelve el resultado y `main` lo guarda.

`Reparto.java`

```java
public class Reparto {
    // Devuelve el nuevo monto en lugar de mutar el parámetro local para propagar el descuento
    static long aplicarDescuento(long tarifa) {
        return tarifa - 1000;
    }

    public static void main(String[] args) {
        long tarifa = 8600;
        long tarifaConDescuento = aplicarDescuento(tarifa);
        System.out.println("Tarifa con descuento: " + tarifaConDescuento);
    }
}
```

```salida
$ java Reparto.java
Tarifa con descuento: 7600
```

Ahora sale 7600, lo esperado.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `java Reparto.java`. Debes ver: `Tarifa con descuento: 8600`. Esperabas 7600: el método restó sobre una copia.
2. Cambia por el ejemplo 2, donde el método devuelve el valor y `main` lo guarda, y ejecuta. Debes ver: `Tarifa con descuento: 7600`.

**Rompe y comprueba · 2 min:** haz que el método en `Reparto.java` vuelva a modificar una copia local sin devolver el nuevo valor y ejecuta. El descuento volverá a mostrar `8600` en lugar de `7600`; restaura la versión corregida.

**Si no ves eso:** si en el paso 2 sigue saliendo `8600`, el `main` llama al método pero no guarda lo que devuelve → asigna el resultado a `tarifaConDescuento` e imprime esa variable. Si dice `missing return statement`, al método le falta la línea `return`.


## Autoevaluación del capítulo

```practica
id: cc2-unacosa
pregunta: El principio central de una buena función (método) es que debe...
opciones:
- Tener muchos parámetros
- [x] Hacer una sola cosa, y hacerla bien
- Ser lo más larga posible
- Modificar variables globales
pista: Una responsabilidad clara por función.
paso: Una función que hace varias cosas es difícil de nombrar y probar.
paso: Hacer una sola cosa la vuelve pequeña, clara y reutilizable.
```

```practica
id: cc2-cqs
pregunta: El principio CQS (Command Query Separation) dice que un método...
opciones:
- Debe ser público
- [x] O cambia el estado (comando) o devuelve un dato (consulta), pero no ambos
- Siempre devuelve void
- No puede tener parámetros
pista: Separar lo que modifica de lo que pregunta.
paso: Un método que consulta Y modifica sorprende a quien lo usa.
paso: CQS separa comandos (cambian) de consultas (devuelven) para evitarlo.
```
