# Módulo 7: Refactorizar paso a paso

**Objetivo:** reconocer los olores de código más comunes (método largo, clase dios, duplicación, obsesión por los primitivos y condicionales repetidos), proteger el código con pruebas de caracterización y aplicar refactorizaciones seguras hasta limpiar por completo una clase heredada de Reparto sin cambiar lo que hace.

**Vienes de:** [Módulo 6: Pruebas limpias con JUnit 5](/curso/clean-code/6).

**Sigues con:** [Módulo 8: Qué es la arquitectura hexagonal (desde cero)](/curso/clean-code/8).

**Para practicar:** los temas 1 a 4, 6 y 7 usan `Reparto.java` en tu carpeta `reparto`: copia el código completo de cada ejemplo y ejecuta `java Reparto.java`. Los temas 5 y 8 usan el proyecto `reparto-pruebas` del capítulo 6: cada archivo va en la ruta que dice arriba de su bloque, y se ejecuta `./gradlew test`. Debe salir lo mismo que en el bloque de salida.

## Aprende construyendo

### Tema 1: Olores de código: método largo y clase dios · Aplicación · 15 min

#### Explicación

Un olor raro en la cocina no es un incendio, pero avisa que algo se está dañando. Un **olor de código** (code smell) es igual: el programa funciona, pero algo en su forma hará que cambiarlo cueste. El **método largo** hace varias cosas a la vez. La **clase dios** (god class) sabe y hace de todo.

En Reparto, `GestorDeReparto` procesa pedidos, liquida la nómina y exporta reportes: un cambio en la nómina obliga a abrir la clase que factura. Y `procesarPedido` mezcla validar, facturar, avisar y asignar conductor en un solo bloque.

Primero se **extrae método**: cada parte de `procesarPedido` pasa a un método con nombre. Después se **mueven** los métodos de cada tema a su propia clase (`Pedidos`, `Nomina`, `Reportes`). La salida no cambia en ningún paso.

#### Ejemplos

```animacion
cc07-metodo-largo
```

**Ejemplo 1 · Antes: un método largo en una clase dios**

`procesarPedido` hace cuatro cosas, y la misma clase también liquida la nómina y exporta el reporte.

`Reparto.java`

```java
class GestorDeReparto { // Clase dios: factura, liquida nómina y exporta reportes; cualquier cambio obliga a abrirla
    void procesarPedido(String codigo, long kilos, String celular) { // Método largo: valida, factura, avisa y asigna conductor en un solo bloque
        if (kilos <= 0) {
            throw new IllegalArgumentException("Peso inválido: " + kilos);
        }
        long tarifa = 5000 + kilos * 1200; // Precio fijo escrito a mano: si cambia, hay que buscarlo dentro de este método
        System.out.println("Factura " + codigo + ": " + tarifa);
        System.out.println("SMS a " + celular + ": pedido " + codigo + " recibido");
        System.out.println("Conductor C-7 asignado a " + codigo);
    }

    long liquidarNomina(String conductor) { // La nómina no tiene nada que ver con un pedido, pero vive en la misma clase
        return 2_800_000;
    }

    String exportarReporteMensual() {
        return "reporte-diciembre.xlsx";
    }
}

public class Reparto {
    public static void main(String[] args) {
        GestorDeReparto gestor = new GestorDeReparto();
        gestor.procesarPedido("P-104", 3, "3001234567");
        System.out.println("Nómina de C-7: " + gestor.liquidarNomina("C-7"));
        System.out.println("Reporte: " + gestor.exportarReporteMensual());
    }
}
```

```salida
$ java Reparto.java
Factura P-104: 8600
SMS a 3001234567: pedido P-104 recibido
Conductor C-7 asignado a P-104
Nómina de C-7: 2800000
Reporte: reporte-diciembre.xlsx
```

Anota esta salida: los dos ejemplos siguientes deben dar exactamente lo mismo.

**Ejemplo 2 · Extraer método**

Cada parte de `procesarPedido` pasa a un método con nombre. `procesarPedido` queda como un índice de cuatro líneas.

`Reparto.java`

```java
class GestorDeReparto {
    void procesarPedido(String codigo, long kilos, String celular) { // Tras «extraer método», procesarPedido se lee como un índice de cuatro pasos con nombre
        validarPeso(kilos);
        facturar(codigo, kilos);
        notificar(codigo, celular);
        asignarConductor(codigo);
    }

    void validarPeso(long kilos) { // Cada paso es un método pequeño que se puede leer y probar por separado
        if (kilos <= 0) {
            throw new IllegalArgumentException("Peso inválido: " + kilos);
        }
    }

    void facturar(String codigo, long kilos) {
        System.out.println("Factura " + codigo + ": " + (5000 + kilos * 1200));
    }

    void notificar(String codigo, String celular) {
        System.out.println("SMS a " + celular + ": pedido " + codigo + " recibido");
    }

    void asignarConductor(String codigo) {
        System.out.println("Conductor C-7 asignado a " + codigo);
    }

    long liquidarNomina(String conductor) { // Nómina y reporte siguen aquí: el siguiente paso es moverlos a su propia clase
        return 2_800_000;
    }

    String exportarReporteMensual() {
        return "reporte-diciembre.xlsx";
    }
}

public class Reparto {
    public static void main(String[] args) {
        GestorDeReparto gestor = new GestorDeReparto();
        gestor.procesarPedido("P-104", 3, "3001234567");
        System.out.println("Nómina de C-7: " + gestor.liquidarNomina("C-7"));
        System.out.println("Reporte: " + gestor.exportarReporteMensual());
    }
}
```

```salida
$ java Reparto.java
Factura P-104: 8600
SMS a 3001234567: pedido P-104 recibido
Conductor C-7 asignado a P-104
Nómina de C-7: 2800000
Reporte: reporte-diciembre.xlsx
```

Misma salida. El método largo se arregló, pero la clase sigue sabiendo de todo.

**Ejemplo 3 · Mover cada tema a su clase**

Los pedidos, la nómina y los reportes se separan en tres clases. `GestorDeReparto` desaparece.

`Reparto.java`

<details>
<summary>Red de seguridad: ver código completo (46 líneas)</summary>

```java
class Pedidos { // Pedidos solo sabe procesar pedidos; los pasos internos son private porque nadie más los usa
    void procesar(String codigo, long kilos, String celular) {
        validarPeso(kilos);
        facturar(codigo, kilos);
        notificar(codigo, celular);
        asignarConductor(codigo);
    }

    private void validarPeso(long kilos) {
        if (kilos <= 0) {
            throw new IllegalArgumentException("Peso inválido: " + kilos);
        }
    }

    private void facturar(String codigo, long kilos) {
        System.out.println("Factura " + codigo + ": " + (5000 + kilos * 1200));
    }

    private void notificar(String codigo, String celular) {
        System.out.println("SMS a " + celular + ": pedido " + codigo + " recibido");
    }

    private void asignarConductor(String codigo) {
        System.out.println("Conductor C-7 asignado a " + codigo);
    }
}

class Nomina { // «Mover método»: la nómina tiene su propia clase y un cambio aquí no toca la facturación
    long liquidar(String conductor) {
        return 2_800_000;
    }
}

class Reportes { // Reportes queda aislado del resto; la salida del programa es la misma que al principio
    String exportarMensual() {
        return "reporte-diciembre.xlsx";
    }
}

public class Reparto {
    public static void main(String[] args) {
        new Pedidos().procesar("P-104", 3, "3001234567");
        System.out.println("Nómina de C-7: " + new Nomina().liquidar("C-7"));
        System.out.println("Reporte: " + new Reportes().exportarMensual());
    }
}
```

</details>

```salida
$ java Reparto.java
Factura P-104: 8600
SMS a 3001234567: pedido P-104 recibido
Conductor C-7 asignado a P-104
Nómina de C-7: 2800000
Reporte: reporte-diciembre.xlsx
```

Misma salida otra vez. Ahora un cambio en la nómina solo toca `Nomina`, y los métodos de ayuda de `Pedidos` son `private`: nadie de afuera los necesita.

#### Comprueba que funciona

1. Guarda el ejemplo 1 (la clase `GestorDeReparto`) como `Reparto.java` y ejecuta `java Reparto.java`. Debes ver: cinco líneas, de `Factura P-104: 8600` a `Reporte: reporte-diciembre.xlsx`. Anótalas.
2. Cambia por el ejemplo 2 (métodos extraídos) y ejecuta. Debes ver: las mismas cinco líneas, en el mismo orden.
3. Cambia por el ejemplo 3 (clases `Pedidos`, `Nomina` y `Reportes`) y ejecuta. Debes ver: otra vez las mismas cinco líneas. Si alguna cambia, ese paso alteró el comportamiento.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Olores de código: método largo y clase dios», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si en el paso 3 sale `cannot find symbol: class GestorDeReparto`, el `main` todavía crea el gestor viejo → usa las tres clases nuevas como en el ejemplo. Si sale `has private access`, desde `main` llamas a un método de ayuda `private` → llama solo a `procesar`.


### Tema 2: Olor: código duplicado · Aplicación · 10 min

#### Explicación

Si la lista de precios está fotocopiada en tres oficinas y cambia un precio, alguna fotocopia queda vieja. El **código duplicado** es la misma lógica copiada en varios lugares del programa. Mientras las copias son iguales no pasa nada; el problema llega el día que la regla cambia.

En Reparto, la fórmula de la tarifa está en `cotizar` y en `facturar`. Comercial sube el kilo a 1300, alguien cambia solo la cotización, y el cliente recibe una factura distinta de lo que le cotizaron.

Se **extrae** la lógica repetida a un solo método (`calcularTarifa`) y los dos lugares lo llaman. Desde ahí, cambiar la regla es cambiar una sola línea.

#### Ejemplos

```animacion
cc07-duplicacion
```

**Ejemplo 1 · Dos copias que ya no son iguales**

La fórmula está copiada en los dos métodos. El precio por kilo subió a 1300, pero solo se cambió en `cotizar`.

`Reparto.java`

```java
public class Reparto {
    static void cotizar(String codigo, long kilos) {
        long tarifa = 5000 + kilos * 1300; // Duplicación con diferencia: cotizar cobra 1300 por kilo…
        System.out.println("Cotización " + codigo + ": " + tarifa);
    }

    static void facturar(String codigo, long kilos) {
        long tarifa = 5000 + kilos * 1200; // …y facturar 1200: el cliente ve un precio y paga otro
        System.out.println("Factura " + codigo + ": " + tarifa);
    }

    public static void main(String[] args) {
        cotizar("P-104", 3);
        facturar("P-104", 3);
    }
}
```

```salida
$ java Reparto.java
Cotización P-104: 8900
Factura P-104: 8600
```

Al cliente le cotizaron 8900 y le cobran 8600. Compila y corre sin errores: el olor solo se ve en los números.

**Ejemplo 2 · Una sola fórmula**

La fórmula se extrae a `calcularTarifa`, y los dos métodos la llaman.

`Reparto.java`

```java
public class Reparto {
    static long calcularTarifa(long kilos) { // Una sola fórmula: cotizar y facturar ya no pueden dar valores distintos
        return 5000 + kilos * 1300;
    }

    static void cotizar(String codigo, long kilos) {
        System.out.println("Cotización " + codigo + ": " + calcularTarifa(kilos)); // Ambos métodos llaman a la misma función en vez de copiar el cálculo
    }

    static void facturar(String codigo, long kilos) {
        System.out.println("Factura " + codigo + ": " + calcularTarifa(kilos));
    }

    public static void main(String[] args) {
        cotizar("P-104", 3);
        facturar("P-104", 3);
    }
}
```

```salida
$ java Reparto.java
Cotización P-104: 8900
Factura P-104: 8900
```

Cotización y factura ya no pueden diferir: las dos salen del mismo método.

**Ejemplo 3 · El próximo cambio es una línea**

El kilo sube a 1400. Solo cambia `PRECIO_POR_KILO`.

`Reparto.java`

```java
public class Reparto {
    static final long TARIFA_BASE = 5000; // Constantes con nombre: la regla de precio se lee y se cambia en un solo sitio
    static final long PRECIO_POR_KILO = 1400; // Subir el precio a 1400 solo exige tocar esta línea; cotización y factura cambian juntas

    static long calcularTarifa(long kilos) {
        return TARIFA_BASE + kilos * PRECIO_POR_KILO;
    }

    static void cotizar(String codigo, long kilos) {
        System.out.println("Cotización " + codigo + ": " + calcularTarifa(kilos));
    }

    static void facturar(String codigo, long kilos) {
        System.out.println("Factura " + codigo + ": " + calcularTarifa(kilos));
    }

    public static void main(String[] args) {
        cotizar("P-104", 3);
        facturar("P-104", 3);
    }
}
```

```salida
$ java Reparto.java
Cotización P-104: 9200
Factura P-104: 9200
```

Un cambio, un lugar, y los dos resultados se mueven juntos.

#### Comprueba que funciona

1. Guarda el ejemplo 1 (la fórmula copiada en dos métodos) y ejecuta `java Reparto.java`. Debes ver: `Cotización P-104: 8900` y `Factura P-104: 8600`. Los dos números distintos son el olor.
2. Cambia por el ejemplo 2, con `calcularTarifa`, y ejecuta. Debes ver: `Cotización P-104: 8900` y `Factura P-104: 8900`.
3. Cambia por el ejemplo 3, con el kilo en 1400, y ejecuta. Debes ver: `Cotización P-104: 9200` y `Factura P-104: 9200`. Cambiaste una línea y se movieron los dos.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Olor: código duplicado», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si en el paso 2 siguen distintos, uno de los dos métodos todavía tiene su propia cuenta → los dos deben llamar a `calcularTarifa(kilos)`. Si en el paso 3 sigue en 8900, cambiaste un número suelto y no la constante `PRECIO_POR_KILO`.


### Tema 3: Olor: obsesión por los primitivos · Aplicación · 15 min

#### Explicación

Si en una bodega todas las cajas son iguales y sin etiqueta, es fácil mandar los repuestos donde iban los documentos. La **obsesión por los primitivos** (primitive obsession) es representar datos del negocio con tipos básicos: los kilos y el dinero como `long`, el celular como `String`. Para Java, un `long` es igual a cualquier otro.

En Reparto, `registrarEnvio(codigo, kilos, valorDeclarado)` recibe dos `long`. Si se pasan en el orden equivocado, compila y registra un paquete de 250000 kilos que vale 3 pesos.

Se **reemplaza el primitivo por un objeto de valor**: un record `Kilos` y un record `Dinero`. Cruzarlos ya no compila, y cada record valida su propia regla (los kilos deben ser mayores que cero).

#### Ejemplos

```animacion
cc07-primitivos
```

**Ejemplo 1 · Dos long cruzados**

Los kilos y el valor declarado son `long`. En `main` se pasan al revés.

`Reparto.java`

```java
public class Reparto {
    static void registrarEnvio(String codigo, long kilos, long valorDeclarado) { // Obsesión por los primitivos: kilos y valor declarado son long, el compilador no los distingue
        System.out.println(codigo + ": " + kilos + " kg, valor declarado $" + valorDeclarado);
    }

    public static void main(String[] args) {
        long kilos = 3;
        long valorDeclarado = 250000; // En la llamada siguiente los argumentos van invertidos: compila y corre, pero registra 250000 kg y $3
        registrarEnvio("P-104", valorDeclarado, kilos);
    }
}
```

```salida
$ java Reparto.java
P-104: 250000 kg, valor declarado $3
```

Java no se queja: los dos son `long`. El error llega hasta la guía del envío.

**Ejemplo 2 · Un tipo para cada dato**

`Kilos` y `Dinero` son records. El llamado sigue cruzado, igual que en el ejemplo 1.

`Reparto.java`

```java
record Kilos(long valor) { // Kilos es un tipo propio: un peso ya no se confunde con un valor en dinero
    Kilos { // Constructor compacto: valida al crear, así no existe un Kilos inválido
        if (valor <= 0) {
            throw new IllegalArgumentException("El peso debe ser mayor que cero: " + valor);
        }
    }
}

record Dinero(long pesos) {} // Dinero también es su propio tipo, aunque por dentro siga siendo un long

public class Reparto {
    static void registrarEnvio(String codigo, Kilos kilos, Dinero valorDeclarado) {
        System.out.println(codigo + ": " + kilos.valor() + " kg, valor declarado $" + valorDeclarado.pesos());
    }

    public static void main(String[] args) {
        Kilos kilos = new Kilos(3);
        Dinero valorDeclarado = new Dinero(250000); // La llamada siguiente invierte el orden como antes, pero ahora el compilador lo rechaza
        registrarEnvio("P-104", valorDeclarado, kilos);
    }
}
```

```salida
$ java Reparto.java
Reparto.java:19: error: method registrarEnvio in class Reparto cannot be applied to given types;
        registrarEnvio("P-104", valorDeclarado, kilos);
        ^
  required: String,Kilos,Dinero
  found:    String,Dinero,Kilos
  reason: argument mismatch; Dinero cannot be converted to Kilos
1 error
error: compilation failed
```

Ahora el error sale al compilar: `found: String,Dinero,Kilos` donde se esperaba `String,Kilos,Dinero`.

**Ejemplo 3 · En orden, y con su regla**

Se corrige el orden del llamado. Además se intenta crear un peso de cero kilos.

`Reparto.java`

```java
record Kilos(long valor) {
    Kilos {
        if (valor <= 0) {
            throw new IllegalArgumentException("El peso debe ser mayor que cero: " + valor);
        }
    }
}

record Dinero(long pesos) {}

public class Reparto {
    static void registrarEnvio(String codigo, Kilos kilos, Dinero valorDeclarado) {
        System.out.println(codigo + ": " + kilos.valor() + " kg, valor declarado $" + valorDeclarado.pesos());
    }

    public static void main(String[] args) {
        Kilos kilos = new Kilos(3);
        Dinero valorDeclarado = new Dinero(250000);
        registrarEnvio("P-104", kilos, valorDeclarado); // Orden correcto: Kilos primero y Dinero después, como pide la firma
        Kilos vacio = new Kilos(0); // Un peso de cero ni siquiera se puede crear: falla en el constructor de Kilos
    }
}
```

```salida
$ java Reparto.java
P-104: 3 kg, valor declarado $250000
Exception in thread "main" java.lang.IllegalArgumentException: El peso debe ser mayor que cero: 0
    at Kilos.<init>(Reparto.java:4)
    at Reparto.main(Reparto.java:20)
```

El envío se registra bien, y `new Kilos(0)` se rechaza: la regla vive en el tipo y se cumple en todo el programa.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `java Reparto.java`. Debes ver: `P-104: 250000 kg, valor declarado $3`, sin ningún error de Java.
2. Cambia por el ejemplo 2, con los records `Kilos` y `Dinero` y el llamado aún cruzado, y ejecuta. Debes ver: `error: method registrarEnvio in class Reparto cannot be applied to given types;` y `reason: argument mismatch; Dinero cannot be converted to Kilos`.
3. Cambia por el ejemplo 3, con el orden corregido, y ejecuta. Debes ver: `P-104: 3 kg, valor declarado $250000` y luego `java.lang.IllegalArgumentException: El peso debe ser mayor que cero: 0`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Olor: obsesión por los primitivos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el paso 2 compila, los parámetros de `registrarEnvio` siguen siendo `long` → deben ser `Kilos kilos, Dinero valorDeclarado`. Si en el paso 3 no sale la excepción, al record `Kilos` le falta el constructor compacto que revisa el valor.


### Tema 4: Olor: condicionales repetidos · Aplicación · 10 min

#### Explicación

Si cada vez que abre una sucursal hay que actualizar a mano cinco listas distintas, tarde o temprano una queda sin actualizar. Los **condicionales repetidos** son el mismo `switch` (o la misma cadena de `if`) sobre un tipo, como la modalidad de envío, copiado en varios métodos.

En Reparto, `recargo` y `textoDeGuia` preguntan los dos por la modalidad. Al agregar «NOCTURNO» en uno y olvidarlo en el otro, el programa compila y falla en ejecución, frente al cliente.

Primero se reconoce el olor: buscar `switch` en el archivo (Ctrl+F) y contar cuántos preguntan por lo mismo. El arreglo, **reemplazar el condicional por polimorfismo**, se ve en el tema 7.

#### Ejemplos

```animacion
cc07-condicionales
```

**Ejemplo 1 · Dos switch sobre la misma modalidad**

`recargo` y `textoDeGuia` tienen cada uno su `switch` con los mismos casos.

`Reparto.java`

```java
public class Reparto {
    static long recargo(String modalidad) {
        switch (modalidad) {
            case "NORMAL": return 0;
            case "EXPRESS": return 4000;
            default: throw new IllegalArgumentException("Modalidad desconocida: " + modalidad);
        }
    }

    static String textoDeGuia(String modalidad) {
        switch (modalidad) { // Segundo switch con las mismas opciones: es el olor de condicional repetido
            case "NORMAL": return "Entrega en 3 días";
            case "EXPRESS": return "Entrega mañana";
            default: throw new IllegalArgumentException("Modalidad desconocida: " + modalidad);
        }
    }

    public static void main(String[] args) {
        System.out.println("EXPRESS: recargo " + recargo("EXPRESS") + ", " + textoDeGuia("EXPRESS"));
    }
}
```

```salida
$ java Reparto.java
EXPRESS: recargo 4000, Entrega mañana
```

Funciona. El olor todavía no hace daño: lo hará con la próxima modalidad.

**Ejemplo 2 · Una modalidad nueva, olvidada en un switch**

Se agrega `NOCTURNO` a `recargo`, pero no a `textoDeGuia`.

`Reparto.java`

```java
public class Reparto {
    static long recargo(String modalidad) {
        switch (modalidad) {
            case "NORMAL": return 0;
            case "EXPRESS": return 4000;
            case "NOCTURNO": return 2500; // Se agregó NOCTURNO aquí…
            default: throw new IllegalArgumentException("Modalidad desconocida: " + modalidad);
        }
    }

    static String textoDeGuia(String modalidad) {
        switch (modalidad) { // …pero se olvidó en este segundo switch: falla solo cuando se pide la guía
            case "NORMAL": return "Entrega en 3 días";
            case "EXPRESS": return "Entrega mañana";
            default: throw new IllegalArgumentException("Modalidad desconocida: " + modalidad);
        }
    }

    public static void main(String[] args) {
        System.out.println("EXPRESS: recargo " + recargo("EXPRESS") + ", " + textoDeGuia("EXPRESS"));
        System.out.println("NOCTURNO: recargo " + recargo("NOCTURNO") + ", " + textoDeGuia("NOCTURNO")); // Esta llamada termina en la excepción de textoDeGuia
    }
}
```

```salida
$ java Reparto.java
EXPRESS: recargo 4000, Entrega mañana
Exception in thread "main" java.lang.IllegalArgumentException: Modalidad desconocida: NOCTURNO
    at Reparto.textoDeGuia(Reparto.java:15)
    at Reparto.main(Reparto.java:21)
```

Compiló sin problema y falló en ejecución, en `textoDeGuia`. Con diez métodos así, serían diez lugares para acordarse.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `java Reparto.java`. Debes ver: `EXPRESS: recargo 4000, Entrega mañana`.
2. Cambia por el ejemplo 2, donde `NOCTURNO` solo se agregó a `recargo`, y ejecuta. Debes ver: la línea de `EXPRESS` y luego `java.lang.IllegalArgumentException: Modalidad desconocida: NOCTURNO` con `at Reparto.textoDeGuia`. Compiló bien y falló al ejecutar: ese es el daño del olor.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Olor: condicionales repetidos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si en el paso 2 no aparece la excepción, agregaste `NOCTURNO` también en `textoDeGuia` → el ejemplo lo deja fuera a propósito. Si la excepción nombra `recargo` en vez de `textoDeGuia`, falta el caso `NOCTURNO` en el `switch` de `recargo`.


### Tema 5: Red de seguridad: pruebas de caracterización · Aplicación · 20 min

#### Explicación

Antes de remodelar una casa vieja se toman fotos de cómo está todo, para comparar después. **Refactorizar** es cambiar la estructura del código sin cambiar lo que hace. Las **pruebas de caracterización** son esas fotos: describen lo que el código heredado (legacy) hace hoy, aunque parezca raro, y forman la **red de seguridad**.

En Reparto nadie sabe bien qué devuelve `Liquidador.calc` en cada caso, y no tiene pruebas. Sin red, un cambio puede dañar la tarifa rural y nadie se entera hasta que llega la queja.

Se escribe una prueba con un valor esperado cualquiera, se ejecuta, se lee el valor real en la línea `but was:` y se copia a la prueba. Se repite, con una tabla, hasta cubrir cada rama.

#### Ejemplos

```animacion
cc07-red-de-seguridad
```

**Ejemplo 1 · Preguntarle al código con un valor cualquiera**

`Liquidador` es la clase heredada. La prueba espera `0.0` a propósito: no sabemos el valor real.

`src/main/java/co/reparto/Liquidador.java`

```java
package co.reparto;

// Código heredado: nombres de una letra y reglas repetidas en cada rama
public class Liquidador {
    // t = modalidad, k = kilos, z = zona, f = frágil; nada en la firma lo dice
    public double calc(String t, double k, int z, boolean f) {
        double r = 0;
        if (t.equals("N")) {
            r = 5000 + k * 1200;
            // Los recargos de zona y fragilidad se repiten en las tres ramas
            if (z == 2) r = r + 3000;
            if (f) r = r + 2500;
        } else if (t.equals("E")) {
            r = 5000 + k * 1200 + 4000;
            if (z == 2) r = r + 3000;
            if (f) r = r + 2500;
        } else if (t.equals("M")) {
            r = 5000 + k * 1200 + 9000;
            if (z == 2) r = r + 3000;
            if (f) r = r + 2500;
        }
        // Una modalidad desconocida devuelve 0 en silencio, sin avisar
        return r;
    }
}
```

`src/test/java/co/reparto/LiquidadorTest.java`

```java
package co.reparto;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

// Prueba de caracterización: registra lo que el código hace hoy, sin juzgarlo
class LiquidadorTest {
    Liquidador liquidador = new Liquidador();

    @Test
    void normalUrbanoDe3Kilos() {
        // 0.0 es una suposición a propósito: el fallo mostrará el valor real
        assertThat(liquidador.calc("N", 3, 1, false)).isEqualTo(0.0);
    }
}
```

```salida
$ ./gradlew test
LiquidadorTest > normalUrbanoDe3Kilos() FAILED
    org.opentest4j.AssertionFailedError: 
    expected: 0.0
     but was: 8600.0
1 test completed, 1 failed

FAILURE: Build failed with an exception.

* What went wrong:
Execution failed for task ':test'.
> There were failing tests. See the report at: file:///home/tu-usuario/reparto-pruebas/build/reports/tests/test/index.html

BUILD FAILED in 24s
```

La línea `but was: 8600.0` es la respuesta: eso devuelve hoy el código.

**Ejemplo 2 · Copiar el valor real**

Se cambia `0.0` por `8600.0`. `Liquidador.java` queda igual que en el ejemplo 1.

`src/test/java/co/reparto/LiquidadorTest.java`

```java
package co.reparto;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class LiquidadorTest {
    Liquidador liquidador = new Liquidador();

    @Test
    void normalUrbanoDe3Kilos() {
        // 8600 es lo que el código devolvió de verdad (5000 + 3 × 1200); ahora queda fijado
        assertThat(liquidador.calc("N", 3, 1, false)).isEqualTo(8600.0);
    }
}
```

```salida
$ ./gradlew test
LiquidadorTest > normalUrbanoDe3Kilos() PASSED

BUILD SUCCESSFUL in 1m 54s
```

En verde. La prueba no dice si 8600 es correcto: dice que eso es lo que el código hace hoy.

**Ejemplo 3 · Una tabla que cubre cada rama**

Con el mismo truco se averiguó el valor de cada caso: cada modalidad, zona rural (`2`), frágil y un código que no existe. `Liquidador.java` queda igual que en el ejemplo 1.

`src/test/java/co/reparto/LiquidadorTest.java`

```java
package co.reparto;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;

class LiquidadorTest {
    Liquidador liquidador = new Liquidador();

    // Prueba parametrizada: una fila por caso, el nombre muestra los datos de cada fila
    @ParameterizedTest(name = "{0}, {1} kg, zona {2}, frágil {3} -> {4}")
    @CsvSource({
            // modalidad, kilos, zona, frágil y tarifa esperada, en ese orden
            "N, 3, 1, false, 8600",
            "E, 3, 1, false, 12600",
            "M, 3, 1, false, 17600",
            "N, 3, 2, false, 11600",
            "E, 2.5, 2, true, 17500",
            "M, 3, 2, true, 23100",
            // Incluso el comportamiento raro (0 para una modalidad desconocida) queda protegido
            "X, 3, 1, false, 0"
    })
    // Si una refactorización cambia una sola tarifa, esta prueba falla y dice cuál
    void caracterizaLaTarifa(String modalidad, double kilos, int zona, boolean fragil, double esperada) {
        assertThat(liquidador.calc(modalidad, kilos, zona, fragil)).isEqualTo(esperada);
    }
}
```

```salida
$ ./gradlew test
LiquidadorTest > caracterizaLaTarifa(String, double, int, boolean, double) > N, 3 kg, zona 1, frágil false -> 8600 PASSED
LiquidadorTest > caracterizaLaTarifa(String, double, int, boolean, double) > E, 3 kg, zona 1, frágil false -> 12600 PASSED
LiquidadorTest > caracterizaLaTarifa(String, double, int, boolean, double) > M, 3 kg, zona 1, frágil false -> 17600 PASSED
LiquidadorTest > caracterizaLaTarifa(String, double, int, boolean, double) > N, 3 kg, zona 2, frágil false -> 11600 PASSED
LiquidadorTest > caracterizaLaTarifa(String, double, int, boolean, double) > E, 2.5 kg, zona 2, frágil true -> 17500 PASSED
LiquidadorTest > caracterizaLaTarifa(String, double, int, boolean, double) > M, 3 kg, zona 2, frágil true -> 23100 PASSED
LiquidadorTest > caracterizaLaTarifa(String, double, int, boolean, double) > X, 3 kg, zona 1, frágil false -> 0 PASSED

BUILD SUCCESSFUL in 23s
```

Siete casos en verde. El código `X` devuelve 0, aunque parezca un error: la red lo anota tal cual, y arreglarlo será un cambio aparte (tema 8).

#### Comprueba que funciona

1. En `reparto-pruebas`, guarda `Liquidador.java` y la prueba del ejemplo 1 (que espera `0.0`) y ejecuta `./gradlew test`. Debes ver: `normalUrbanoDe3Kilos() FAILED`, `expected: 0.0` y `but was: 8600.0`. Ese `8600.0` es lo que hace hoy el código.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Red de seguridad: pruebas de caracterización», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sale `expected: 8600` pero `but was: 8600.0` y falla, escribiste `8600` y no `8600.0` → `calc` devuelve `double`. Si Gradle no encuentra `LiquidadorTest`, la prueba no está en `src/test/java/co/reparto/` o le falta `package co.reparto;`.

### Tema 6: Refactorizaciones seguras: renombrar, extraer método e introducir objeto parámetro · Aplicación · 20 min

#### Explicación

Un mecánico que cambia una pieza a la vez y prende el carro después de cada cambio sabe exactamente qué lo dañó. Una **refactorización segura** es un cambio pequeño, con nombre conocido, que no altera el comportamiento. Las más usadas: **renombrar** (Rename), **extraer método** (Extract Method) e **introducir objeto parámetro** (Introduce Parameter Object).

En Reparto, `calc(String t, double k, int z, boolean f)` es difícil de leer y tiene recargos repetidos. Arreglarlo todo de una vez es arriesgado: si la tarifa cambia, no se sabe cuál cambio la dañó.

Se anota la salida, se hace una refactorización, se ejecuta y se compara: si cambió, Ctrl+Z. Luego la siguiente. Aquí, en orden: renombrar, extraer `recargosAdicionales` y agrupar los datos en el record `Envio`.

#### Ejemplos

```animacion
cc07-seguras
```

**Ejemplo 1 · Renombrar**

Se parte del primer paso de la animación (`calc`, `t`, `k`, `z`, `f`, `r`), cuya salida es `18100.0` y `8600.0`. Con el IDE (F2 en VS Code, Shift+F6 en IntelliJ) cada nombre pasa a uno que se lee.

`Reparto.java`

```java
public class Reparto {
    static double calcularTarifa(String modalidad, double kilos, int zona, boolean esFragil) {
        double tarifa = 5000 + kilos * 1200;
        if (modalidad.equals("E")) { // Condicional duplicado: las dos ramas repiten los mismos recargos
            tarifa = tarifa + 4000;
            if (zona == 2) tarifa = tarifa + 3000;
            if (esFragil) tarifa = tarifa + 2500;
        } else {
            if (zona == 2) tarifa = tarifa + 3000; // Copia exacta de las líneas 6 y 7: cambiar un recargo exige tocar dos sitios
            if (esFragil) tarifa = tarifa + 2500;
        }
        return tarifa;
    }

    public static void main(String[] args) {
        System.out.println(calcularTarifa("E", 3, 2, true));
        System.out.println(calcularTarifa("N", 3, 1, false));
    }
}
```

```salida
$ java Reparto.java
18100.0
8600.0
```

La misma salida que antes de renombrar: el cambio fue seguro.

**Ejemplo 2 · Extraer método**

Los recargos de zona y frágil estaban repetidos en las dos ramas del `if`. Salen a `recargosAdicionales`.

`Reparto.java`

```java
public class Reparto {
    static double calcularTarifa(String modalidad, double kilos, int zona, boolean esFragil) {
        double tarifa = 5000 + kilos * 1200;
        if (modalidad.equals("E")) { // La rama solo decide lo que de verdad cambia: el recargo de la modalidad express
            tarifa = tarifa + 4000;
        }
        return tarifa + recargosAdicionales(zona, esFragil);
    }

    static double recargosAdicionales(int zona, boolean esFragil) { // «Consolidar fragmentos duplicados»: los recargos comunes viven en un solo método
        double recargos = 0;
        if (zona == 2) recargos = recargos + 3000;
        if (esFragil) recargos = recargos + 2500;
        return recargos;
    }

    public static void main(String[] args) {
        System.out.println(calcularTarifa("E", 3, 2, true));
        System.out.println(calcularTarifa("N", 3, 1, false));
    }
}
```

```salida
$ java Reparto.java
18100.0
8600.0
```

Sigue igual. El `else` desapareció porque los dos caminos hacían lo mismo.

**Ejemplo 3 · Introducir objeto parámetro**

Los cuatro datos del envío viajan siempre juntos: se agrupan en el record `Envio`.

`Reparto.java`

```java
record Envio(String modalidad, double kilos, int zona, boolean esFragil) {}

public class Reparto {
    static double calcularTarifa(Envio envio) { // La firma pasa de cuatro parámetros a uno; agregar un dato no cambia la firma
        double tarifa = 5000 + envio.kilos() * 1200;
        if (envio.modalidad().equals("E")) {
            tarifa = tarifa + 4000;
        }
        return tarifa + recargosAdicionales(envio);
    }

    static double recargosAdicionales(Envio envio) { // recargosAdicionales también recibe el Envio completo
        double recargos = 0;
        if (envio.zona() == 2) recargos = recargos + 3000;
        if (envio.esFragil()) recargos = recargos + 2500;
        return recargos;
    }

    public static void main(String[] args) {
        System.out.println(calcularTarifa(new Envio("E", 3, 2, true)));
        System.out.println(calcularTarifa(new Envio("N", 3, 1, false)));
    }
}
```

```salida
$ java Reparto.java
18100.0
8600.0
```

Tres refactorizaciones, la misma salida en cada una. Si una hubiera cambiado un número, sabrías exactamente cuál fue.

#### Comprueba que funciona

1. Guarda el ejemplo 1 (nombres ya renombrados) y ejecuta `java Reparto.java`. Debes ver: `18100.0` y `8600.0`.
2. Cambia por el ejemplo 2, con `recargosAdicionales`, y ejecuta. Debes ver: `18100.0` y `8600.0` otra vez.
3. Cambia por el ejemplo 3, con el record `Envio`, y ejecuta. Debes ver: de nuevo `18100.0` y `8600.0`. Tres refactorizaciones, la misma salida en cada una.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Refactorizaciones seguras: renombrar, extraer método e introducir objeto parámetro», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si la primera línea cambia en el paso 2, los recargos se están sumando dos veces o en una sola rama → copia el método `calcularTarifa` completo del ejemplo. Si en el paso 3 sale `cannot find symbol` con `kilos`, dentro del método se lee `envio.kilos()`, no `kilos`.


### Tema 7: Reemplazar condicional por polimorfismo · Integración · 20 min

#### Explicación

En un hospital, la recepcionista no sabe tratar cada enfermedad: manda al paciente con el especialista, y cada especialista atiende lo suyo. **Reemplazar condicional por polimorfismo** (Replace Conditional with Polymorphism) convierte cada caso del `switch` en una clase que implementa una interfaz y responde sus propias preguntas. Una **interfaz sellada** (`sealed interface ... permits ...`) le dice a Java la lista completa de clases.

En Reparto, cada modalidad nueva obligaba a buscar todos los `switch`. Con una clase por modalidad, «Nocturno» es una clase nueva, y si le falta un método, el error aparece al compilar y no frente al cliente.

Se crea la interfaz `Modalidad` con un método por pregunta (`recargo`, `diasDeEntrega`) y un record por modalidad que la implementa; cada `switch` se cambia por una llamada, como `modalidad.recargo()`.

#### Ejemplos

```animacion
cc07-polimorfismo
```

**Ejemplo 1 · Una interfaz y una clase por modalidad**

`Normal` y `Express` implementan `Modalidad`. En `main` no hay ningún `switch`.

`Reparto.java`

```java
interface Modalidad { // «Reemplazar condicional con polimorfismo»: cada modalidad responde por sí misma
    long recargo();
    int diasDeEntrega();
}

record Normal() implements Modalidad {
    public long recargo() { return 0; }
    public int diasDeEntrega() { return 3; }
}

record Express() implements Modalidad {
    public long recargo() { return 4000; }
    public int diasDeEntrega() { return 1; }
}

public class Reparto {
    public static void main(String[] args) {
        for (Modalidad modalidad : java.util.List.of(new Normal(), new Express())) { // El bucle no pregunta qué modalidad es: llama al método y cada una responde
            System.out.println(modalidad + ": recargo " + modalidad.recargo() + ", días de entrega: " + modalidad.diasDeEntrega());
        }
    }
}
```

```salida
$ java Reparto.java
Normal[]: recargo 0, días de entrega: 3
Express[]: recargo 4000, días de entrega: 1
```

Cada record responde sus dos preguntas. `Normal[]` es como Java imprime un record sin campos.

**Ejemplo 2 · Sellada, y una modalidad incompleta**

La interfaz pasa a `sealed` con la lista completa. Se agrega `Nocturno`, pero se olvidó `diasDeEntrega`.

`Reparto.java`

```java
sealed interface Modalidad permits Normal, Express, Nocturno { // sealed: solo estas tres modalidades pueden implementar la interfaz
    long recargo();
    int diasDeEntrega();
}

record Normal() implements Modalidad {
    public long recargo() { return 0; }
    public int diasDeEntrega() { return 3; }
}

record Express() implements Modalidad {
    public long recargo() { return 4000; }
    public int diasDeEntrega() { return 1; }
}

record Nocturno() implements Modalidad {
    public long recargo() { return 2500; }
}

public class Reparto {
    public static void main(String[] args) {
        for (Modalidad modalidad : java.util.List.of(new Normal(), new Express(), new Nocturno())) {
            System.out.println(modalidad + ": recargo " + modalidad.recargo() + ", días de entrega: " + modalidad.diasDeEntrega());
        }
    }
}
```

```salida
$ java Reparto.java
Reparto.java:16: error: Nocturno is not abstract and does not override abstract method diasDeEntrega() in Modalidad
record Nocturno() implements Modalidad {
^
1 error
error: compilation failed
```

Con el `switch`, este olvido fallaba en ejecución (tema 4). Ahora Java no deja ni compilar, y dice qué método falta.

**Ejemplo 3 · La modalidad completa**

Se escribe `diasDeEntrega` en `Nocturno`. Nada más cambia.

`Reparto.java`

```java
sealed interface Modalidad permits Normal, Express, Nocturno {
    long recargo();
    int diasDeEntrega();
}

record Normal() implements Modalidad {
    public long recargo() { return 0; }
    public int diasDeEntrega() { return 3; }
}

record Express() implements Modalidad {
    public long recargo() { return 4000; }
    public int diasDeEntrega() { return 1; }
}

// Nocturno completa los dos métodos; el olvido del switch ya no es posible
record Nocturno() implements Modalidad {
    public long recargo() { return 2500; }
    // Si falta un método en una modalidad nueva, el programa no compila
    public int diasDeEntrega() { return 1; }
}

public class Reparto {
    public static void main(String[] args) {
        for (Modalidad modalidad : java.util.List.of(new Normal(), new Express(), new Nocturno())) {
            System.out.println(modalidad + ": recargo " + modalidad.recargo() + ", días de entrega: " + modalidad.diasDeEntrega());
        }
    }
}
```

```salida
$ java Reparto.java
Normal[]: recargo 0, días de entrega: 3
Express[]: recargo 4000, días de entrega: 1
Nocturno[]: recargo 2500, días de entrega: 1
```

Agregar una modalidad fue escribir una clase y sumarla a `permits`, sin buscar `switch` por todo el código.

#### Comprueba que funciona

1. Cambia por el ejemplo 2 (`Nocturno` sin `diasDeEntrega`) y ejecuta. Debes ver: `error: Nocturno is not abstract and does not override abstract method diasDeEntrega() in Modalidad`. El olvido ahora se detecta al compilar.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Reemplazar condicional por polimorfismo», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el compilador dice que `Nocturno` no puede implementar una interfaz sellada, falta `Nocturno` en la lista `permits` → agrégalo. Si sale `class, interface, enum, or record expected` con `sealed`, tu Java es anterior al 17 → revisa con `java -version` que sea el 25.

### Tema 8: Refactor completo de una clase heredada de Reparto · Integración · 30 min

#### Explicación

Una cocina vieja se remodela por etapas: primero las fotos del antes, luego una pared a la vez, revisando que el agua y la luz sigan funcionando. El **refactor completo** de una clase heredada junta todo el capítulo: la red de pruebas de caracterización y una serie de refactorizaciones seguras, con `./gradlew test` en verde después de cada una.

En Reparto, `Liquidador` ya quedó limpio en la animación, pero conserva algo raro: una modalidad desconocida cobra 0. Arreglarlo cambia lo que el código hace, así que no es refactor: es un cambio aparte, con su propia prueba.

Se cambia primero la prueba (rojo), luego el código (verde), y cada paso en verde se guarda con git, para poder volver atrás si el siguiente sale mal.

#### Ejemplos

```animacion
cc07-refactor-completo
```

**Ejemplo 1 · Rojo: la regla nueva, primero en la prueba**

Es el código del «Paso 3» de la animación (el enum `Modalidad`). En la prueba se quita la fila de `X` y se agrega `modalidadDesconocidaSeRechaza`.

`src/main/java/co/reparto/Modalidad.java`

```java
package co.reparto;

import java.util.Arrays;
import java.util.Optional;

// Enum: cada modalidad guarda su código corto y su recargo en un solo lugar
enum Modalidad {
    NORMAL("N", 0),
    EXPRESS("E", 4000),
    MISMO_DIA("M", 9000);

    final String codigo;
    final double recargo;

    Modalidad(String codigo, double recargo) {
        this.codigo = codigo;
        this.recargo = recargo;
    }

    // Busca por código; Optional dice en la firma que puede no encontrar nada
    static Optional<Modalidad> desdeCodigo(String codigo) {
        return Arrays.stream(values()).filter(m -> m.codigo.equals(codigo)).findFirst();
    }
}
```

`src/main/java/co/reparto/Liquidador.java`

```java
package co.reparto;

public class Liquidador {
    // Los números mágicos del código heredado ahora tienen nombre
    static final double TARIFA_BASE = 5000;
    static final double PRECIO_POR_KILO = 1200;
    static final double RECARGO_RURAL = 3000;
    static final double RECARGO_FRAGIL = 2500;
    static final int ZONA_RURAL = 2;

    public double calcularTarifa(String codigoModalidad, double kilos, int zona, boolean esFragil) {
        // La modalidad aporta su recargo; ya no hay una rama por cada una
        return Modalidad.desdeCodigo(codigoModalidad)
                .map(modalidad -> TARIFA_BASE + kilos * PRECIO_POR_KILO + modalidad.recargo
                        + recargosAdicionales(zona, esFragil))
                // orElse(0.0) conserva el comportamiento viejo: la prueba de caracterización sigue en verde
                .orElse(0.0);
    }

    private double recargosAdicionales(int zona, boolean esFragil) {
        double recargos = 0;
        if (zona == ZONA_RURAL) recargos = recargos + RECARGO_RURAL;
        if (esFragil) recargos = recargos + RECARGO_FRAGIL;
        return recargos;
    }
}
```

`src/test/java/co/reparto/LiquidadorTest.java`

```java
package co.reparto;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LiquidadorTest {
    Liquidador liquidador = new Liquidador();

    @ParameterizedTest(name = "{0}, {1} kg, zona {2}, frágil {3} -> {4}")
    @CsvSource({
            "N, 3, 1, false, 8600",
            "E, 3, 1, false, 12600",
            "M, 3, 1, false, 17600",
            "N, 3, 2, false, 11600",
            "E, 2.5, 2, true, 17500",
            "M, 3, 2, true, 23100"
    })
    void caracterizaLaTarifa(String modalidad, double kilos, int zona, boolean fragil, double esperada) {
        assertThat(liquidador.calcularTarifa(modalidad, kilos, zona, fragil)).isEqualTo(esperada);
    }

    // Cambio de comportamiento deliberado: primero se escribe la prueba de la regla nueva
    @Test
    void modalidadDesconocidaSeRechaza() {
        // Antes una modalidad desconocida devolvía 0; ahora debe rechazarse con un mensaje claro
        assertThatThrownBy(() -> liquidador.calcularTarifa("X", 3, 1, false))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("Modalidad desconocida: X");
    }
}
```

```salida
$ ./gradlew test
LiquidadorTest > caracterizaLaTarifa(String, double, int, boolean, double) > N, 3 kg, zona 1, frágil false -> 8600 PASSED
LiquidadorTest > caracterizaLaTarifa(String, double, int, boolean, double) > E, 3 kg, zona 1, frágil false -> 12600 PASSED
LiquidadorTest > caracterizaLaTarifa(String, double, int, boolean, double) > M, 3 kg, zona 1, frágil false -> 17600 PASSED
LiquidadorTest > caracterizaLaTarifa(String, double, int, boolean, double) > N, 3 kg, zona 2, frágil false -> 11600 PASSED
LiquidadorTest > caracterizaLaTarifa(String, double, int, boolean, double) > E, 2.5 kg, zona 2, frágil true -> 17500 PASSED
LiquidadorTest > caracterizaLaTarifa(String, double, int, boolean, double) > M, 3 kg, zona 2, frágil true -> 23100 PASSED
LiquidadorTest > modalidadDesconocidaSeRechaza() FAILED
    java.lang.AssertionError: 
    Expecting code to raise a throwable.
7 tests completed, 1 failed

FAILURE: Build failed with an exception.

* What went wrong:
Execution failed for task ':test'.
> There were failing tests. See the report at: file:///home/tu-usuario/reparto-pruebas/build/reports/tests/test/index.html

BUILD FAILED in 39s
```

Rojo: `Expecting code to raise a throwable` quiere decir que se esperaba una excepción y el código no lanzó ninguna (devolvió 0).

**Ejemplo 2 · Verde: el arreglo en el código**

`desdeCodigo` lanza la excepción si no encuentra la modalidad, y `Liquidador` ya no necesita el `orElse(0.0)`. La prueba queda igual que en el ejemplo 1.

`src/main/java/co/reparto/Modalidad.java`

```java
package co.reparto;

enum Modalidad {
    NORMAL("N", 0),
    EXPRESS("E", 4000),
    MISMO_DIA("M", 9000);

    final String codigo;
    final double recargo;

    Modalidad(String codigo, double recargo) {
        this.codigo = codigo;
        this.recargo = recargo;
    }

    // Ya no devuelve Optional: si el código no existe, falla con un mensaje que dice cuál
    static Modalidad desdeCodigo(String codigo) {
        for (Modalidad modalidad : values()) {
            if (modalidad.codigo.equals(codigo)) {
                return modalidad;
            }
        }
        // Reemplaza el 0 silencioso por un error que se ve en el primer intento
        throw new IllegalArgumentException("Modalidad desconocida: " + codigo);
    }
}
```

`src/main/java/co/reparto/Liquidador.java`

```java
package co.reparto;

public class Liquidador {
    static final double TARIFA_BASE = 5000;
    static final double PRECIO_POR_KILO = 1200;
    static final double RECARGO_RURAL = 3000;
    static final double RECARGO_FRAGIL = 2500;
    static final int ZONA_RURAL = 2;

    public double calcularTarifa(String codigoModalidad, double kilos, int zona, boolean esFragil) {
        // Si la modalidad no existe, desdeCodigo lanza la excepción y aquí no se calcula nada
        Modalidad modalidad = Modalidad.desdeCodigo(codigoModalidad);
        // El cálculo queda en una sola expresión que se lee igual que la regla de negocio
        return TARIFA_BASE + kilos * PRECIO_POR_KILO + modalidad.recargo
                + recargosAdicionales(zona, esFragil);
    }

    private double recargosAdicionales(int zona, boolean esFragil) {
        double recargos = 0;
        if (zona == ZONA_RURAL) recargos = recargos + RECARGO_RURAL;
        if (esFragil) recargos = recargos + RECARGO_FRAGIL;
        return recargos;
    }
}
```

```salida
$ ./gradlew test
LiquidadorTest > caracterizaLaTarifa(String, double, int, boolean, double) > N, 3 kg, zona 1, frágil false -> 8600 PASSED
LiquidadorTest > caracterizaLaTarifa(String, double, int, boolean, double) > E, 3 kg, zona 1, frágil false -> 12600 PASSED
LiquidadorTest > caracterizaLaTarifa(String, double, int, boolean, double) > M, 3 kg, zona 1, frágil false -> 17600 PASSED
LiquidadorTest > caracterizaLaTarifa(String, double, int, boolean, double) > N, 3 kg, zona 2, frágil false -> 11600 PASSED
LiquidadorTest > caracterizaLaTarifa(String, double, int, boolean, double) > E, 2.5 kg, zona 2, frágil true -> 17500 PASSED
LiquidadorTest > caracterizaLaTarifa(String, double, int, boolean, double) > M, 3 kg, zona 2, frágil true -> 23100 PASSED
LiquidadorTest > modalidadDesconocidaSeRechaza() PASSED

BUILD SUCCESSFUL in 13s
```

Las 7 pruebas en verde: los seis casos de siempre siguen iguales y el código desconocido ahora se rechaza.

**Ejemplo 3 · Guardar el paso en verde con git**

Con todo en verde, se guarda una foto del proyecto (un commit). Los archivos quedan iguales que en el ejemplo 2. La carpeta ya era un repositorio de git (`git init`, una sola vez).

```salida
$ git add .
$ git commit -m "Rechazar modalidades desconocidas en Liquidador"
[master (root-commit) 0f6e5c6] Rechazar modalidades desconocidas en Liquidador
 3 files changed, 78 insertions(+)
 create mode 100644 src/main/java/co/reparto/Liquidador.java
 create mode 100644 src/main/java/co/reparto/Modalidad.java
 create mode 100644 src/test/java/co/reparto/LiquidadorTest.java
```

Un commit por paso en verde. Si el paso siguiente sale mal, `git restore .` vuelve los archivos a este punto.

#### Comprueba que funciona

1. Ejecuta `git add .` y `git commit -m "Rechazar modalidades desconocidas en Liquidador"`. Debes ver: una línea entre corchetes que termina con `Rechazar modalidades desconocidas en Liquidador`, seguida del resumen de archivos cambiados.

**Rompe y comprueba · 2 min:** en `Modalidad.java`, cambia el `throw` del final de `desdeCodigo` por `return NORMAL;` y corre `./gradlew test`. `modalidadDesconocidaSeRechaza` queda en rojo: la prueba atrapó la regresión. Restaura el `throw`.

**Si no ves eso:** si `git commit` dice `not a git repository`, falta ejecutar `git init` una vez en `reparto-pruebas`. Si git pide tu nombre y correo, configúralos con `git config --global user.name` y `git config --global user.email` y repite el commit. Si en el ejemplo 2 sigue el rojo, `desdeCodigo` todavía devuelve vacío en vez de lanzar la excepción.

### Tema 9: Trabajar con código heredado: costuras (seams) y estrangulador · Integración · 40 min

#### Explicación

En ingeniería de software, **código heredado** (*legacy code*) es simplemente código en producción **sin pruebas automáticas**. Reescribirlo todo desde cero suele fallar porque se pierden reglas escondidas durante años.

En su lugar se usan dos técnicas seguras: introducir una **costura (*seam*)** —un punto donde sustituyes una dependencia fija como `LocalTime.now()` por una interfaz para poder probar— y el **patrón estrangulador**, que migra rutas una por una al módulo limpio mientras el viejo sigue operando.

#### Ejemplos

```animacion
cc7-codigo-heredado
```

`CosturaHeredada.java`

```java
import java.time.LocalTime;

public class CosturaHeredada {
    interface Reloj { LocalTime ahora(); }

    static int calcularRecargoNocturno(Reloj reloj) {
        return reloj.ahora().getHour() >= 20 ? 1500 : 0;
    }

    public static void main(String[] args) {
        int dia = calcularRecargoNocturno(() -> LocalTime.of(10, 0));
        int noche = calcularRecargoNocturno(() -> LocalTime.of(22, 0));
        System.out.println("10:00 -> recargo=" + dia);
        System.out.println("22:00 -> recargo=" + noche);
    }
}
```

```bash
java CosturaHeredada.java
```

```salida
10:00 -> recargo=0
22:00 -> recargo=1500
```

#### Comprueba que funciona

1. Ejecuta `java CosturaHeredada.java` y verifica que ambos horarios producen siempre el mismo resultado sin importar a qué hora corras la prueba.
2. **Rompe y comprueba · 2 min:** cambia `>= 20` por `> 22` y repite la ejecución. `22:00` bajará erróneamente a `recargo=0`, mostrando cómo la costura permite detectar regresiones al instante.

**Si no ves eso:** en producción se inyecta `LocalTime::now` como implementación real de `Reloj` sin tocar la firma del método.

## Autoevaluación del capítulo

```practica
id: cc7-diosa
pregunta: Una "clase dios" (God class) es un olor de código porque...
opciones:
- Tiene pocos métodos
- [x] Concentra demasiadas responsabilidades; sabe y hace de todo
- Usa records
- No tiene estado
pista: Lo contrario del SRP.
paso: Una clase que lo hace todo es difícil de entender, probar y cambiar.
paso: Se divide en clases pequeñas con una responsabilidad cada una.
```

```practica
id: cc7-polimorfismo
pregunta: Una cadena larga de if/switch sobre un "tipo" se puede limpiar...
opciones:
- Agregando más casos
- [x] Reemplazando el condicional por polimorfismo (cada tipo con su propia clase/método)
- Comentando cada caso
- Con una variable global
pista: Que cada tipo sepa comportarse por sí mismo.
paso: El condicional repetido sobre un tipo se duplica por todo el código.
paso: Con polimorfismo, cada subtipo implementa su comportamiento y el if desaparece.
```
