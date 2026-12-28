# Módulo 10: El dominio paso a paso

**Objetivo:** escribir el dominio de Reparto pieza por pieza: la entidad `Pedido` con su identidad `PedidoId`, los objetos de valor `Dinero` y `Direccion`, las invariantes, el estado del pedido y las excepciones del dominio, ejecutando cada paso.

**Vienes de:** [Módulo 9: Tu primera hexagonal en un solo archivo](/curso/clean-code/9).

**Sigues con:** [Módulo 11: Casos de uso y puertos paso a paso](/curso/clean-code/11).

**Para practicar:** crea la carpeta `dominio`. `Main.java` va directo en ella y las clases del dominio en `dominio/co/reparto/pedidos/domain/`. Cada ejemplo dice qué archivos cambian; ejecuta `java Main.java` desde la carpeta `dominio`. Al final del capítulo tendrás los siete archivos que el capítulo 11 lleva a Gradle.

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 5 min

#### Explicación

En el capítulo 9, `Pedido` era un record de cuatro líneas dentro de `Reparto.java`. Ahora el centro del hexágono crece: cada pieza del dominio va en su propio archivo, dentro del paquete `co.reparto.pedidos.domain`, y la ejecutas con `java Main.java`. Estos son exactamente los archivos del servicio final de Reparto.

```mermaid
flowchart LR
    main["Main.java<br/>(quien usa el dominio)"] --> pedido
    subgraph dominio["co.reparto.pedidos.domain"]
        pedido["Pedido<br/>entidad"] --> id["PedidoId"]
        pedido --> dinero["Dinero"]
        pedido --> direccion["Direccion"]
        pedido --> estado["EstadoPedido"]
        pedido --> regla["ReglaDeNegocioException"]
    end
```

#### Ejemplos

```animacion
cc10-donde-estamos
```

**Ejemplo 1 · La carpeta del dominio**

Crea la carpeta `dominio` y, dentro, las carpetas `co/reparto/pedidos/domain` (el paquete). `Main.java` va en `dominio`, afuera del paquete: es quien usa el dominio.

`Main.java`

```java
// Punto de entrada fuera del paquete para probar el dominio desde la raíz
public class Main {

    public static void main(String[] args) {
        System.out.println("Dominio de Reparto: listo");
    }
}
```

```salida
$ java Main.java
Dominio de Reparto: listo
```

Desde Java 22, `java Main.java` también compila los otros archivos `.java` que `Main` use, buscándolos por su paquete. Así trabajas con varios archivos sin Gradle.

#### Comprueba que funciona

1. Si vienes del capítulo 9, antes de seguir ejecuta `java Reparto.java` en tu carpeta `hexagonal` (con el arreglo del tema 6, donde el servicio recibe el puerto); si empiezas aquí, sáltate este paso: este capítulo crea su propia carpeta. Debes ver: `Ana Gómez paga $9000`, `Luis Peña paga $21000` y `Guardados: 2`.
2. Crea la carpeta `dominio` con sus subcarpetas `co/reparto/pedidos/domain`, guarda `Main.java` directo en `dominio` y, desde ahí, ejecuta `java Main.java`. Debes ver: `Dominio de Reparto: listo`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si en el paso 1 sale `cannot find symbol` con `PedidoRepositoryEnMemoria`, quedó la versión rota del tema 6 → vuelve al código del tema 4, ejemplo 1. Si en el paso 2 Java no encuentra `Main.java`, la guardaste dentro de `co/...` → muévela a la carpeta `dominio`.


### Tema 2: Entidades: Pedido y su identidad PedidoId · Fundamentos · 15 min

#### Explicación

**Qué es:** dos gemelos pueden llamarse igual y vestirse igual, pero son dos personas: los distingue la cédula. Una **entidad** (entity) es un objeto que se reconoce por su identidad, no por sus datos. En Reparto, `Pedido` es una entidad y su identidad es `PedidoId`.

**Para qué sirve:** Ana puede pedir dos envíos de 2 kg el mismo día. Si `Pedido` se comparara por sus datos, el sistema creería que es uno solo y podría perder el segundo.

**Cómo se hace:** escribes el record `PedidoId` con un `UUID` adentro, y la clase `Pedido` con un constructor privado, un método `crear` que le da un id nuevo, y `equals` y `hashCode` que miran solo el id.

#### Ejemplos

```animacion
cc10-entidad
```

**Ejemplo 1 · Dos pedidos con los mismos datos**

Se agregan el id (`PedidoId`) y la entidad `Pedido`. Su `equals` compara solo el id.

`co/reparto/pedidos/domain/PedidoId.java`

```java
package co.reparto.pedidos.domain;

import java.util.UUID;

/** La identidad de un pedido: no cambia nunca. */
public record PedidoId(UUID valor) {

    public PedidoId {
        if (valor == null) {
            throw new IllegalArgumentException("El id del pedido es obligatorio");
        }
    }

    public static PedidoId nuevo() {
        return new PedidoId(UUID.randomUUID());
    }

    public static PedidoId de(String texto) {
        return new PedidoId(UUID.fromString(texto));
    }

    @Override
    public String toString() {
        return valor.toString();
    }
}
```

`co/reparto/pedidos/domain/Pedido.java`

```java
package co.reparto.pedidos.domain;

import java.util.Objects;

/** Entidad: un pedido de Reparto. Se reconoce por su id, no por sus datos. */
public class Pedido {

    private final PedidoId id;
    private final String cliente;
    private final int pesoKg;

    private Pedido(PedidoId id, String cliente, int pesoKg) {
        this.id = id;
        this.cliente = cliente;
        this.pesoKg = pesoKg;
    }

    /** Un pedido nuevo recibe un id nuevo. */
    public static Pedido crear(String cliente, int pesoKg) {
        return new Pedido(PedidoId.nuevo(), cliente, pesoKg);
    }

    public PedidoId id() { return id; }
    public String cliente() { return cliente; }
    public int pesoKg() { return pesoKg; }

    @Override
    public boolean equals(Object otro) {
        return otro instanceof Pedido p && id.equals(p.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
}
```

`Main.java`

```java
import co.reparto.pedidos.domain.Pedido;

public class Main {

    public static void main(String[] args) {
        // Dos pedidos con datos idénticos siguen siendo entidades distintas por su PedidoId
        Pedido primero = Pedido.crear("Ana Gómez", 2);
        Pedido segundo = Pedido.crear("Ana Gómez", 2);

        System.out.println("Mismo cliente y mismo peso: "
                + (primero.cliente().equals(segundo.cliente()) && primero.pesoKg() == segundo.pesoKg()));
        System.out.println("¿Son el mismo pedido? " + primero.equals(segundo));
        System.out.println("¿El primero es él mismo? " + primero.equals(primero));
    }
}
```

```salida
$ java Main.java
Mismo cliente y mismo peso: true
¿Son el mismo pedido? false
¿El primero es él mismo? true
```

Los dos pedidos tienen el mismo cliente y el mismo peso, pero son dos envíos distintos: cada uno nació con su propio `PedidoId.nuevo()`. Eso es una **entidad**: la reconoces por su id, como a una persona por su cédula.

**Ejemplo 2 · El id se compara por su valor**

`PedidoId` es un record: dos ids con el mismo texto son iguales. Solo cambia `Main.java`.

`Main.java`

```java
import co.reparto.pedidos.domain.PedidoId;

public class Main {

    public static void main(String[] args) {
        // PedidoId es un record: dos instancias con el mismo UUID representan la misma identidad
        PedidoId leido = PedidoId.de("7c9e6679-7425-40de-944b-e07fc1f90ae7");
        PedidoId otraVez = PedidoId.de("7c9e6679-7425-40de-944b-e07fc1f90ae7");

        System.out.println("Id: " + leido);
        System.out.println("¿Mismo id? " + leido.equals(otraVez));
        System.out.println("¿Un id nuevo es igual? " + leido.equals(PedidoId.nuevo()));
    }
}
```

```salida
$ java Main.java
Id: 7c9e6679-7425-40de-944b-e07fc1f90ae7
¿Mismo id? true
¿Un id nuevo es igual? false
```

`PedidoId.de(texto)` sirve para leer un id que ya existía (por ejemplo, de una URL en el capítulo 13); `PedidoId.nuevo()` crea uno al azar que nunca se repite.

#### Comprueba que funciona

1. Guarda `PedidoId.java` y `Pedido.java` en `dominio/co/reparto/pedidos/domain/`, cambia `Main.java` por el del ejemplo 1 y ejecuta `java Main.java`. Debes ver: `Mismo cliente y mismo peso: true`, `¿Son el mismo pedido? false` y `¿El primero es él mismo? true`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Entidades: Pedido y su identidad PedidoId», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sale `package co.reparto.pedidos.domain does not exist`, los archivos no están en `co/reparto/pedidos/domain/` o ejecutaste desde otra carpeta → ejecuta desde `dominio`. Si `¿Son el mismo pedido?` sale `true`, el `equals` de `Pedido` compara cliente y peso en vez del id.

### Tema 3: Objetos de valor: Dinero · Fundamentos · 15 min

#### Explicación

**Qué es:** un billete de $2.000 vale lo mismo que otro de $2.000; no te importa cuál te den. Un **objeto de valor** (value object) es un objeto que se reconoce por sus datos y no cambia nunca. En Java se escribe con un `record`.

**Para qué sirve:** si la tarifa es un `long`, nada impide sumarle un peso en kilos o un número de teléfono. Con `Dinero`, el compilador solo deja sumar dinero con dinero, y el precio siempre se muestra como `$9.000`.

**Cómo se hace:** escribes `record Dinero(long pesos)` con los métodos `sumar`, `por` y `toString`; después `Pedido` calcula su `tarifa()` con `Dinero` en vez de con números sueltos.

#### Ejemplos

```animacion
cc10-dinero
```

**Ejemplo 1 · Dinero que sabe sumar y multiplicar**

Se agrega el record `Dinero`. Sabe sumar, multiplicar y mostrarse como pesos colombianos.

`co/reparto/pedidos/domain/Dinero.java`

```java
package co.reparto.pedidos.domain;

import java.util.Locale;

/** Objeto de valor: una cantidad de pesos colombianos. */
public record Dinero(long pesos) {

    public static Dinero pesos(long pesos) {
        return new Dinero(pesos);
    }

    public Dinero sumar(Dinero otro) {
        return new Dinero(pesos + otro.pesos);
    }

    public Dinero por(int veces) {
        return new Dinero(pesos * veces);
    }

    @Override
    public String toString() {
        return "$" + String.format(Locale.of("es", "CO"), "%,d", pesos);
    }
}
```

`Main.java`

```java
import co.reparto.pedidos.domain.Dinero;

public class Main {

    public static void main(String[] args) {
        // Dinero encapsula la aritmética en pesos y se compara por valor, no por referencia
        Dinero base = Dinero.pesos(6_000);
        Dinero porKilo = Dinero.pesos(1_500);

        Dinero tarifa = base.sumar(porKilo.por(2));

        System.out.println("Tarifa de 2 kg: " + tarifa);
        System.out.println("¿Es igual a $9.000? " + tarifa.equals(Dinero.pesos(9_000)));
    }
}
```

```salida
$ java Main.java
Tarifa de 2 kg: $9.000
¿Es igual a $9.000? true
```

`Locale.of("es", "CO")` pone el punto de los miles: `$9.000`. Y dos `Dinero` con los mismos pesos son iguales porque un record compara sus datos: eso es un **objeto de valor**.

**Ejemplo 2 · El pedido calcula su tarifa con Dinero**

`Pedido` gana el método `tarifa()`, que devuelve `Dinero` en vez de un `long`.

`co/reparto/pedidos/domain/Pedido.java`

```java
package co.reparto.pedidos.domain;

import java.util.Objects;

/** Entidad: un pedido de Reparto. Se reconoce por su id, no por sus datos. */
public class Pedido {

    private static final Dinero TARIFA_BASE = Dinero.pesos(6_000);
    private static final Dinero POR_KILO = Dinero.pesos(1_500);

    private final PedidoId id;
    private final String cliente;
    private final int pesoKg;

    private Pedido(PedidoId id, String cliente, int pesoKg) {
        this.id = id;
        this.cliente = cliente;
        this.pesoKg = pesoKg;
    }

    /** Un pedido nuevo recibe un id nuevo. */
    public static Pedido crear(String cliente, int pesoKg) {
        return new Pedido(PedidoId.nuevo(), cliente, pesoKg);
    }

    /** Tarifa: $6.000 de base más $1.500 por kilo. */
    public Dinero tarifa() {
        return TARIFA_BASE.sumar(POR_KILO.por(pesoKg));
    }

    public PedidoId id() { return id; }
    public String cliente() { return cliente; }
    public int pesoKg() { return pesoKg; }

    @Override
    public boolean equals(Object otro) {
        return otro instanceof Pedido p && id.equals(p.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
}
```

`Main.java`

```java
import co.reparto.pedidos.domain.Pedido;

public class Main {

    public static void main(String[] args) {
        Pedido pedido = Pedido.crear("Ana Gómez", 2);
        Pedido pesado = Pedido.crear("Luis Peña", 50);

        // La regla tarifaria vive en el dominio y devuelve un objeto de valor Dinero
        System.out.println(pedido.cliente() + " paga " + pedido.tarifa());
        System.out.println(pesado.cliente() + " paga " + pesado.tarifa());
    }
}
```

```salida
$ java Main.java
Ana Gómez paga $9.000
Luis Peña paga $81.000
```

La regla de la tarifa quedó en un solo lugar, con nombres: `TARIFA_BASE` y `POR_KILO`. Un `long` suelto podría ser pesos, gramos o un teléfono; `Dinero` solo puede ser plata.

#### Comprueba que funciona

1. Guarda `Dinero.java`, cambia `Main.java` por el del ejemplo 1 y ejecuta. Debes ver: `Tarifa de 2 kg: $9.000` y `¿Es igual a $9.000? true`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Objetos de valor: Dinero», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sale `$9,000` con coma o `COP`, el formato no usa `Locale.of("es", "CO")` → copia esa línea de `Dinero.java`. Si `Pedido.java` no compila con `cannot find symbol: class Dinero`, `Dinero.java` no tiene la línea `package co.reparto.pedidos.domain;`.

### Tema 4: Objeto de valor: Direccion · Fundamentos · 10 min

#### Explicación

**Qué es:** el sobre de una carta lleva calle y ciudad juntas: separadas no sirven. `Direccion` es otro **objeto de valor**: agrupa los datos que van juntos y se revisa a sí mismo al nacer.

**Para qué sirve:** en Reparto, un pedido sin calle no se puede entregar. Si la revisión vive en `Direccion`, ningún pedido puede tener una dirección vacía, venga de donde venga.

**Cómo se hace:** escribes `record Direccion(String calle, String ciudad)` con un constructor compacto que revisa y limpia los textos, y luego `Pedido` guarda su `destino`.

#### Ejemplos

```animacion
cc10-direccion
```

**Ejemplo 1 · Una dirección que se revisa sola**

Se agrega el record `Direccion`. Quita los espacios de sobra y no acepta una calle vacía.

`co/reparto/pedidos/domain/Direccion.java`

```java
package co.reparto.pedidos.domain;

/** Objeto de valor: a dónde se lleva el pedido. */
public record Direccion(String calle, String ciudad) {

    public Direccion {
        // Invariantes: una dirección válida siempre tiene calle y ciudad no vacías
        if (calle == null || calle.isBlank()) {
            throw new IllegalArgumentException("La calle es obligatoria");
        }
        if (ciudad == null || ciudad.isBlank()) {
            throw new IllegalArgumentException("La ciudad es obligatoria");
        }
        // Normalización al nacer para que la igualdad por valor ignore espacios extra
        calle = calle.strip();
        ciudad = ciudad.strip();
    }

    @Override
    public String toString() {
        return calle + ", " + ciudad;
    }
}
```

`Main.java`

```java
import co.reparto.pedidos.domain.Direccion;

public class Main {

    public static void main(String[] args) {
        // Al normalizar espacios al crearse, ambas direcciones valen lo mismo
        Direccion destino = new Direccion("  Calle 80 # 15-20 ", "Bogotá");
        System.out.println("Destino: " + destino);
        System.out.println("¿Igual a otra con los mismos datos? "
                + destino.equals(new Direccion("Calle 80 # 15-20", "Bogotá")));

        try {
            new Direccion("", "Cali");
        } catch (IllegalArgumentException error) {
            System.out.println("Rechazada: " + error.getMessage());
        }
    }
}
```

```salida
$ java Main.java
Destino: Calle 80 # 15-20, Bogotá
¿Igual a otra con los mismos datos? true
Rechazada: La calle es obligatoria
```

En el constructor compacto, `calle = calle.strip();` cambia el valor antes de guardarlo. Por eso las dos direcciones son iguales aunque una traía espacios.

**Ejemplo 2 · El pedido tiene destino**

`Pedido` guarda su `Direccion` de destino y `crear` la recibe.

`co/reparto/pedidos/domain/Pedido.java`

<details>
<summary>Red de seguridad: ver código completo (47 líneas)</summary>

```java
package co.reparto.pedidos.domain;

import java.util.Objects;

/** Entidad: un pedido de Reparto. Se reconoce por su id, no por sus datos. */
public class Pedido {

    private static final Dinero TARIFA_BASE = Dinero.pesos(6_000);
    private static final Dinero POR_KILO = Dinero.pesos(1_500);

    private final PedidoId id;
    private final String cliente;
    private final Direccion destino;
    private final int pesoKg;

    private Pedido(PedidoId id, String cliente, Direccion destino, int pesoKg) {
        this.id = id;
        this.cliente = cliente;
        this.destino = destino;
        this.pesoKg = pesoKg;
    }

    /** Un pedido nuevo recibe un id nuevo. */
    public static Pedido crear(String cliente, Direccion destino, int pesoKg) {
        return new Pedido(PedidoId.nuevo(), cliente, destino, pesoKg);
    }

    /** Tarifa: $6.000 de base más $1.500 por kilo. */
    public Dinero tarifa() {
        return TARIFA_BASE.sumar(POR_KILO.por(pesoKg));
    }

    public PedidoId id() { return id; }
    public String cliente() { return cliente; }
    public Direccion destino() { return destino; }
    public int pesoKg() { return pesoKg; }

    @Override
    public boolean equals(Object otro) {
        return otro instanceof Pedido p && id.equals(p.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
}
```

</details>

`Main.java`

```java
import co.reparto.pedidos.domain.Direccion;
import co.reparto.pedidos.domain.Pedido;

public class Main {

    public static void main(String[] args) {
        // El pedido recibe el objeto de valor Direccion ya validado
        Direccion destino = new Direccion("Calle 80 # 15-20", "Bogotá");
        Pedido pedido = Pedido.crear("Ana Gómez", destino, 2);

        System.out.println(pedido.cliente() + " recibe en " + pedido.destino()
                + " y paga " + pedido.tarifa());
    }
}
```

```salida
$ java Main.java
Ana Gómez recibe en Calle 80 # 15-20, Bogotá y paga $9.000
```

`pedido.destino()` se imprime con el `toString` de `Direccion`: `calle, ciudad`. El pedido no sabe cómo se arma ese texto; se lo pide a la dirección.

#### Comprueba que funciona

1. Guarda `Direccion.java`, cambia `Main.java` por el del ejemplo 1 y ejecuta. Debes ver: `Destino: Calle 80 # 15-20, Bogotá`, `¿Igual a otra con los mismos datos? true` y `Rechazada: La calle es obligatoria`.
2. Cambia `Pedido.java` y `Main.java` por los del ejemplo 2 y ejecuta. Debes ver: `Ana Gómez recibe en Calle 80 # 15-20, Bogotá y paga $9.000`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Objeto de valor: Direccion», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si la segunda línea sale `false`, falta `calle = calle.strip();` en el constructor compacto → sin ella, los espacios de sobra hacen distintas las dos direcciones. Si en el paso 2 sale `Direccion[calle=..., ciudad=...]`, a `Direccion` le falta su `toString`.


### Tema 5: Invariantes en el constructor · Aplicación · 15 min

#### Explicación

**Qué es:** el portero de un edificio revisa en la entrada; adentro ya nadie pregunta. Una **invariante** (invariant) es una regla que un objeto cumple siempre, desde que nace. Se revisa en el único lugar por donde se crean los objetos: el constructor o el método `crear`.

**Para qué sirve:** si la regla «de 1 a 50 kg» se revisa en cada pantalla, basta con olvidarla en una para tener un pedido de 80 kg. Si se revisa al crear el `Pedido`, ese pedido no puede existir.

**Cómo se hace:** pones los `if` que lanzan el error dentro de `Pedido.crear` (cliente y peso) y del constructor compacto de `Dinero` (no negativo), y pruebas con datos buenos y malos.

#### Ejemplos

```animacion
cc10-invariantes
```

**Ejemplo 1 · Un pedido no nace roto**

`Pedido.crear` revisa dos reglas antes de crear el objeto: hay cliente y el peso está entre 1 y 50 kg.

`co/reparto/pedidos/domain/Pedido.java`

<details>
<summary>Red de seguridad: ver código completo (57 líneas)</summary>

```java
package co.reparto.pedidos.domain;

import java.util.Objects;

/** Entidad: un pedido de Reparto. Se reconoce por su id, no por sus datos. */
public class Pedido {

    public static final int PESO_MAXIMO_KG = 50;
    private static final Dinero TARIFA_BASE = Dinero.pesos(6_000);
    private static final Dinero POR_KILO = Dinero.pesos(1_500);

    private final PedidoId id;
    private final String cliente;
    private final Direccion destino;
    private final int pesoKg;

    // Constructor privado: obliga a usar crear() para asegurar que ningún Pedido nazca inválido
    private Pedido(PedidoId id, String cliente, Direccion destino, int pesoKg) {
        this.id = id;
        this.cliente = cliente;
        this.destino = destino;
        this.pesoKg = pesoKg;
    }

    /** Un pedido nuevo siempre nace cumpliendo las reglas. */
    public static Pedido crear(String cliente, Direccion destino, int pesoKg) {
        // Invariantes del dominio protegidas en el punto único de creación
        if (cliente == null || cliente.isBlank()) {
            throw new IllegalArgumentException("El cliente es obligatorio");
        }
        if (pesoKg < 1 || pesoKg > PESO_MAXIMO_KG) {
            throw new IllegalArgumentException(
                    "El peso debe estar entre 1 y " + PESO_MAXIMO_KG + " kg: " + pesoKg);
        }
        return new Pedido(PedidoId.nuevo(), cliente.strip(), destino, pesoKg);
    }

    /** Tarifa: $6.000 de base más $1.500 por kilo. */
    public Dinero tarifa() {
        return TARIFA_BASE.sumar(POR_KILO.por(pesoKg));
    }

    public PedidoId id() { return id; }
    public String cliente() { return cliente; }
    public Direccion destino() { return destino; }
    public int pesoKg() { return pesoKg; }

    @Override
    public boolean equals(Object otro) {
        return otro instanceof Pedido p && id.equals(p.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
}
```

</details>

`Main.java`

```java
import co.reparto.pedidos.domain.Direccion;
import co.reparto.pedidos.domain.Pedido;

public class Main {

    public static void main(String[] args) {
        Direccion destino = new Direccion("Calle 80 # 15-20", "Bogotá");

        // Comprueba que las invariantes de Pedido rechazan pesos fuera de rango y clientes vacíos
        intentar("Ana Gómez", destino, 2);
        intentar("Luis Peña", destino, 51);
        intentar("Marta Ríos", destino, 0);
        intentar("   ", destino, 3);
    }

    static void intentar(String cliente, Direccion destino, int pesoKg) {
        try {
            Pedido pedido = Pedido.crear(cliente, destino, pesoKg);
            System.out.println("Creado: " + pedido.cliente() + ", " + pedido.tarifa());
        } catch (IllegalArgumentException error) {
            System.out.println("Rechazado: " + error.getMessage());
        }
    }
}
```

```salida
$ java Main.java
Creado: Ana Gómez, $9.000
Rechazado: El peso debe estar entre 1 y 50 kg: 51
Rechazado: El peso debe estar entre 1 y 50 kg: 0
Rechazado: El cliente es obligatorio
```

Solo el primero se crea. Como el constructor es `private`, no hay otra forma de hacer un `Pedido` que pasar por `crear`: es imposible tener en la mano un pedido de 51 kg.

**Ejemplo 2 · No existe dinero negativo**

La misma idea en `Dinero`: el constructor compacto rechaza los pesos negativos.

`co/reparto/pedidos/domain/Dinero.java`

```java
package co.reparto.pedidos.domain;

import java.util.Locale;

/** Objeto de valor: una cantidad de pesos colombianos. */
public record Dinero(long pesos) {

    public Dinero { // Invariante: ningún dinero puede nacer negativo
        if (pesos < 0) {
            throw new IllegalArgumentException("El dinero no puede ser negativo: " + pesos);
        }
    }

    public static Dinero pesos(long pesos) {
        return new Dinero(pesos);
    }

    public Dinero sumar(Dinero otro) {
        return new Dinero(pesos + otro.pesos);
    }

    public Dinero por(int veces) {
        return new Dinero(pesos * veces);
    }

    @Override
    public String toString() {
        return "$" + String.format(Locale.of("es", "CO"), "%,d", pesos);
    }
}
```

`Main.java`

```java
import co.reparto.pedidos.domain.Dinero;

public class Main {

    public static void main(String[] args) {
        System.out.println("Descuento válido: " + Dinero.pesos(2_000));

        // La invariante en el constructor compacto impide crear dinero negativo
        try {
            Dinero.pesos(-2_000);
        } catch (IllegalArgumentException error) {
            System.out.println("Rechazado: " + error.getMessage());
        }
    }
}
```

```salida
$ java Main.java
Descuento válido: $2.000
Rechazado: El dinero no puede ser negativo: -2000
```

Las líneas 8 a 12 de `Dinero.java` son la invariante. Todos los `Dinero` del programa, incluidos los que calculan `sumar` y `por`, pasan por ahí.

#### Comprueba que funciona

1. Cambia `Pedido.java` y `Main.java` por los del ejemplo 1 y ejecuta. Debes ver: `Creado: Ana Gómez, $9.000` y tres rechazos: los dos del peso (`51` y `0`) y `Rechazado: El cliente es obligatorio`.
2. Cambia `Dinero.java` y `Main.java` por los del ejemplo 2 y ejecuta. Debes ver: `Descuento válido: $2.000` y `Rechazado: El dinero no puede ser negativo: -2000`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Invariantes en el constructor», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el pedido de 51 kg sale como `Creado`, el `Main` usa `new Pedido(...)` en vez de `Pedido.crear(...)`, o el constructor no es `private` → deja el constructor `private` y crea siempre con `crear`. Si el paso 2 no rechaza nada, falta el constructor compacto de `Dinero`.


### Tema 6: EstadoPedido: el pedido cambia por sus métodos · Aplicación · 15 min

#### Explicación

**Qué es:** un paquete pasa por recibido, en camino y entregado, y no puede saltarse pasos. Un **enum** (`EstadoPedido`) lista los estados posibles, y los métodos de la entidad son los únicos que los cambian.

**Para qué sirve:** en Reparto, un pedido sin conductor no se puede entregar. Si existiera `setEstado`, cualquiera podría marcarlo `ENTREGADO` sin conductor. Con `asignarConductor` y `marcarEntregado`, el orden se cumple siempre.

**Cómo se hace:** escribes `enum EstadoPedido { CREADO, ASIGNADO, ENTREGADO }`, agregas a `Pedido` los campos `estado` y `conductor` y los dos métodos que revisan el estado antes de cambiarlo.

#### Ejemplos

```animacion
cc10-estado
```

**Ejemplo 1 · Un pedido que avanza de estado**

Se agrega el enum `EstadoPedido` y `Pedido` gana estado, conductor y dos métodos que lo hacen avanzar.

`co/reparto/pedidos/domain/EstadoPedido.java`

```java
package co.reparto.pedidos.domain;

/** Estados posibles del ciclo de vida de un pedido; solo Pedido controla las transiciones. */
public enum EstadoPedido {
    CREADO, ASIGNADO, ENTREGADO
}
```

`co/reparto/pedidos/domain/Pedido.java`

<details>
<summary>Red de seguridad: ver código completo (91 líneas)</summary>

```java
package co.reparto.pedidos.domain;

import java.util.Objects;

/** Entidad: un pedido de Reparto. Se reconoce por su id, no por sus datos. */
public class Pedido {

    public static final int PESO_MAXIMO_KG = 50;
    private static final Dinero TARIFA_BASE = Dinero.pesos(6_000);
    private static final Dinero POR_KILO = Dinero.pesos(1_500);

    private final PedidoId id;
    private final String cliente;
    private final Direccion destino;
    private final int pesoKg;
    private EstadoPedido estado;
    private String conductor;

    private Pedido(PedidoId id, String cliente, Direccion destino, int pesoKg,
                   EstadoPedido estado, String conductor) {
        this.id = id;
        this.cliente = cliente;
        this.destino = destino;
        this.pesoKg = pesoKg;
        this.estado = estado;
        this.conductor = conductor;
    }

    /** Un pedido nuevo siempre nace CREADO y cumpliendo las reglas. */
    public static Pedido crear(String cliente, Direccion destino, int pesoKg) {
        if (cliente == null || cliente.isBlank()) {
            throw new IllegalArgumentException("El cliente es obligatorio");
        }
        if (pesoKg < 1 || pesoKg > PESO_MAXIMO_KG) {
            throw new IllegalArgumentException(
                    "El peso debe estar entre 1 y " + PESO_MAXIMO_KG + " kg: " + pesoKg);
        }
        return new Pedido(PedidoId.nuevo(), cliente.strip(), destino, pesoKg,
                EstadoPedido.CREADO, null);
    }

    /** Vuelve a armar un pedido que ya existía (por ejemplo, leído de la base de datos). */
    public static Pedido reconstruir(PedidoId id, String cliente, Direccion destino, int pesoKg,
                                     EstadoPedido estado, String conductor) {
        return new Pedido(id, cliente, destino, pesoKg, estado, conductor);
    }

    public void asignarConductor(String conductor) {
        // Protege el ciclo de vida: no permite asignar conductor si ya avanzó de CREADO
        if (estado != EstadoPedido.CREADO) {
            throw new IllegalArgumentException(
                    "Solo se asigna conductor a un pedido CREADO; este está " + estado);
        }
        if (conductor == null || conductor.isBlank()) {
            throw new IllegalArgumentException("El conductor es obligatorio");
        }
        this.conductor = conductor.strip();
        this.estado = EstadoPedido.ASIGNADO;
    }

    public void marcarEntregado() {
        // Protege la invariante: ningún pedido se entrega sin haber pasado por ASIGNADO
        if (estado != EstadoPedido.ASIGNADO) {
            throw new IllegalArgumentException(
                    "Solo se entrega un pedido ASIGNADO; este está " + estado);
        }
        this.estado = EstadoPedido.ENTREGADO;
    }

    /** Tarifa: $6.000 de base más $1.500 por kilo. */
    public Dinero tarifa() {
        return TARIFA_BASE.sumar(POR_KILO.por(pesoKg));
    }

    public PedidoId id() { return id; }
    public String cliente() { return cliente; }
    public Direccion destino() { return destino; }
    public int pesoKg() { return pesoKg; }
    public EstadoPedido estado() { return estado; }
    public String conductor() { return conductor; }

    @Override
    public boolean equals(Object otro) {
        return otro instanceof Pedido p && id.equals(p.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
}
```

</details>

`Main.java`

```java
import co.reparto.pedidos.domain.Direccion;
import co.reparto.pedidos.domain.Pedido;

public class Main {

    public static void main(String[] args) {
        // Recorre el flujo válido de estados usando métodos de negocio en lugar de setters
        Pedido pedido = Pedido.crear("Ana Gómez", new Direccion("Calle 80 # 15-20", "Bogotá"), 2);
        System.out.println("Nace: " + pedido.estado());

        pedido.asignarConductor("Carlos Ruiz");
        System.out.println("Con conductor: " + pedido.estado() + " (" + pedido.conductor() + ")");

        pedido.marcarEntregado();
        System.out.println("Al final: " + pedido.estado());
    }
}
```

```salida
$ java Main.java
Nace: CREADO
Con conductor: ASIGNADO (Carlos Ruiz)
Al final: ENTREGADO
```

No hay `setEstado`: el estado solo cambia con `asignarConductor` y `marcarEntregado`, que revisan el orden. `reconstruir` sirve para volver a armar un pedido guardado (lo usa la base de datos en el capítulo 14).

**Ejemplo 2 · Entregar sin conductor**

Se intenta entregar un pedido recién creado. Solo cambia `Main.java`.

`Main.java`

```java
import co.reparto.pedidos.domain.Direccion;
import co.reparto.pedidos.domain.Pedido;

public class Main {

    public static void main(String[] args) {
        Pedido pedido = Pedido.crear("Ana Gómez", new Direccion("Calle 80 # 15-20", "Bogotá"), 2);

        // Verifica que la entidad rechaza entregar un pedido que aún no tiene conductor
        try {
            pedido.marcarEntregado();
        } catch (IllegalArgumentException error) {
            System.out.println("No se pudo: " + error.getMessage());
        }
        System.out.println("Sigue: " + pedido.estado());
    }
}
```

```salida
$ java Main.java
No se pudo: Solo se entrega un pedido ASIGNADO; este está CREADO
Sigue: CREADO
```

El pedido se negó y su estado no cambió. La regla «primero conductor, después entrega» vive en `Pedido`, así que se cumple llegue la orden de la consola, de la web o de una prueba.

#### Comprueba que funciona

1. Guarda `EstadoPedido.java`, cambia `Pedido.java` y `Main.java` por los del ejemplo 1 y ejecuta. Debes ver: `Nace: CREADO`, `Con conductor: ASIGNADO (Carlos Ruiz)` y `Al final: ENTREGADO`.
2. Cambia solo `Main.java` por el del ejemplo 2 y ejecuta. Debes ver: `No se pudo: Solo se entrega un pedido ASIGNADO; este está CREADO` y `Sigue: CREADO`. El pedido se negó y su estado no cambió.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «EstadoPedido: el pedido cambia por sus métodos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si en el paso 2 sale `Sigue: ENTREGADO`, `marcarEntregado` cambia el estado antes de revisar → la revisión va primero. Si sale `cannot find symbol: class EstadoPedido`, el enum no está en la carpeta del paquete o le falta su línea `package`.


### Tema 7: Excepciones del dominio · Aplicación · 15 min

#### Explicación

**Qué es:** en un hospital no dicen «algo salió mal», dicen «falta la orden médica». Una **excepción del dominio** es una excepción propia, con nombre del negocio: `ReglaDeNegocioException` cuando se rompe una regla y `PedidoNoEncontradoException` cuando un pedido no existe.

**Para qué sirve:** `IllegalArgumentException` la lanza también Java por mil motivos. Con una excepción propia, el adaptador web del capítulo 13 distingue «el cliente pidió algo prohibido» (400) de «se dañó algo» (500).

**Cómo se hace:** creas las dos clases que extienden `RuntimeException`, cambias `IllegalArgumentException` por `ReglaDeNegocioException` en los cuatro archivos del dominio y atrapas la nueva excepción en `Main`.

#### Ejemplos

```animacion
cc10-excepciones
```

**Ejemplo 1 · Una excepción con nombre de negocio**

Se crea `ReglaDeNegocioException` y se usa en lugar de `IllegalArgumentException` en los cuatro archivos que la lanzaban. Así quedan los archivos completos.

`co/reparto/pedidos/domain/ReglaDeNegocioException.java`

```java
package co.reparto.pedidos.domain;

/** Se lanza cuando una operación rompe una regla del negocio. */
public class ReglaDeNegocioException extends RuntimeException {

    public ReglaDeNegocioException(String mensaje) {
        super(mensaje);
    }
}
```

`co/reparto/pedidos/domain/PedidoId.java`

```java
package co.reparto.pedidos.domain;

import java.util.UUID;

/** La identidad de un pedido: no cambia nunca. */
public record PedidoId(UUID valor) {

    public PedidoId {
        if (valor == null) {
            throw new ReglaDeNegocioException("El id del pedido es obligatorio");
        }
    }

    public static PedidoId nuevo() {
        return new PedidoId(UUID.randomUUID());
    }

    public static PedidoId de(String texto) {
        return new PedidoId(UUID.fromString(texto));
    }

    @Override
    public String toString() {
        return valor.toString();
    }
}
```

`co/reparto/pedidos/domain/Dinero.java`

```java
package co.reparto.pedidos.domain;

import java.util.Locale;

/** Objeto de valor: una cantidad de pesos colombianos. */
public record Dinero(long pesos) {

    public Dinero {
        // Invariante: impide construir cantidades negativas y señala regla de negocio rota
        if (pesos < 0) {
            throw new ReglaDeNegocioException("El dinero no puede ser negativo: " + pesos);
        }
    }

    public static Dinero pesos(long pesos) {
        return new Dinero(pesos);
    }

    public Dinero sumar(Dinero otro) {
        return new Dinero(pesos + otro.pesos);
    }

    public Dinero por(int veces) {
        return new Dinero(pesos * veces);
    }

    @Override
    public String toString() {
        return "$" + String.format(Locale.of("es", "CO"), "%,d", pesos);
    }
}
```

`co/reparto/pedidos/domain/Direccion.java`

```java
package co.reparto.pedidos.domain;

/** Objeto de valor: a dónde se lleva el pedido. */
public record Direccion(String calle, String ciudad) {

    public Direccion {
        // Invariantes y normalización: exige datos válidos y elimina espacios sobrantes
        if (calle == null || calle.isBlank()) {
            throw new ReglaDeNegocioException("La calle es obligatoria");
        }
        if (ciudad == null || ciudad.isBlank()) {
            throw new ReglaDeNegocioException("La ciudad es obligatoria");
        }
        calle = calle.strip();
        ciudad = ciudad.strip();
    }

    @Override
    public String toString() {
        return calle + ", " + ciudad;
    }
}
```

`co/reparto/pedidos/domain/Pedido.java`

<details>
<summary>Red de seguridad: ver código completo (91 líneas)</summary>

```java
package co.reparto.pedidos.domain;

import java.util.Objects;

/** Entidad: un pedido de Reparto. Se reconoce por su id, no por sus datos. */
public class Pedido {

    public static final int PESO_MAXIMO_KG = 50;
    private static final Dinero TARIFA_BASE = Dinero.pesos(6_000);
    private static final Dinero POR_KILO = Dinero.pesos(1_500);

    private final PedidoId id;
    private final String cliente;
    private final Direccion destino;
    private final int pesoKg;
    private EstadoPedido estado;
    private String conductor;

    private Pedido(PedidoId id, String cliente, Direccion destino, int pesoKg,
                   EstadoPedido estado, String conductor) {
        this.id = id;
        this.cliente = cliente;
        this.destino = destino;
        this.pesoKg = pesoKg;
        this.estado = estado;
        this.conductor = conductor;
    }

    /** Un pedido nuevo siempre nace CREADO y cumpliendo las reglas. */
    public static Pedido crear(String cliente, Direccion destino, int pesoKg) {
        if (cliente == null || cliente.isBlank()) {
            throw new ReglaDeNegocioException("El cliente es obligatorio");
        }
        if (pesoKg < 1 || pesoKg > PESO_MAXIMO_KG) {
            throw new ReglaDeNegocioException(
                    "El peso debe estar entre 1 y " + PESO_MAXIMO_KG + " kg: " + pesoKg);
        }
        return new Pedido(PedidoId.nuevo(), cliente.strip(), destino, pesoKg,
                EstadoPedido.CREADO, null);
    }

    /** Vuelve a armar un pedido que ya existía (por ejemplo, leído de la base de datos). */
    public static Pedido reconstruir(PedidoId id, String cliente, Direccion destino, int pesoKg,
                                     EstadoPedido estado, String conductor) {
        return new Pedido(id, cliente, destino, pesoKg, estado, conductor);
    }

    public void asignarConductor(String conductor) {
        // Protege el ciclo de vida con una excepción propia del dominio
        if (estado != EstadoPedido.CREADO) {
            throw new ReglaDeNegocioException(
                    "Solo se asigna conductor a un pedido CREADO; este está " + estado);
        }
        if (conductor == null || conductor.isBlank()) {
            throw new ReglaDeNegocioException("El conductor es obligatorio");
        }
        this.conductor = conductor.strip();
        this.estado = EstadoPedido.ASIGNADO;
    }

    public void marcarEntregado() {
        // Impide completar la entrega sin pasar antes por ASIGNADO
        if (estado != EstadoPedido.ASIGNADO) {
            throw new ReglaDeNegocioException(
                    "Solo se entrega un pedido ASIGNADO; este está " + estado);
        }
        this.estado = EstadoPedido.ENTREGADO;
    }

    /** Tarifa: $6.000 de base más $1.500 por kilo. */
    public Dinero tarifa() {
        return TARIFA_BASE.sumar(POR_KILO.por(pesoKg));
    }

    public PedidoId id() { return id; }
    public String cliente() { return cliente; }
    public Direccion destino() { return destino; }
    public int pesoKg() { return pesoKg; }
    public EstadoPedido estado() { return estado; }
    public String conductor() { return conductor; }

    @Override
    public boolean equals(Object otro) {
        return otro instanceof Pedido p && id.equals(p.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
}
```

</details>

`Main.java`

```java
import co.reparto.pedidos.domain.Direccion;
import co.reparto.pedidos.domain.Pedido;
import co.reparto.pedidos.domain.ReglaDeNegocioException;

public class Main {

    public static void main(String[] args) {
        Pedido pedido = Pedido.crear("Ana Gómez", new Direccion("Calle 80 # 15-20", "Bogotá"), 2);

        // Capturar ReglaDeNegocioException distingue fallos de negocio de errores técnicos
        try {
            pedido.marcarEntregado();
        } catch (ReglaDeNegocioException error) {
            System.out.println("Regla de Reparto: " + error.getMessage());
        }

        try {
            Pedido.crear("Luis Peña", new Direccion("Carrera 7 # 72-10", "Bogotá"), 51);
        } catch (ReglaDeNegocioException error) {
            System.out.println("Regla de Reparto: " + error.getMessage());
        }
    }
}
```

```salida
$ java Main.java
Regla de Reparto: Solo se entrega un pedido ASIGNADO; este está CREADO
Regla de Reparto: El peso debe estar entre 1 y 50 kg: 51
```

`catch (ReglaDeNegocioException error)` atrapa solo las reglas de Reparto. En el capítulo 13, el adaptador web convierte esta excepción en una respuesta HTTP 400 sin conocer cada regla.

**Ejemplo 2 · El pedido que no existe**

La segunda excepción del dominio: `PedidoNoEncontradoException`. Su mensaje incluye el id que se buscó.

`co/reparto/pedidos/domain/PedidoNoEncontradoException.java`

```java
package co.reparto.pedidos.domain;

/** Se lanza cuando se busca un pedido por su id y no existe; permite responder 404 en la web. */
public class PedidoNoEncontradoException extends RuntimeException {

    public PedidoNoEncontradoException(PedidoId id) {
        super("No existe el pedido " + id);
    }
}
```

`Main.java`

```java
import co.reparto.pedidos.domain.PedidoId;
import co.reparto.pedidos.domain.PedidoNoEncontradoException;
import co.reparto.pedidos.domain.ReglaDeNegocioException;

public class Main {

    public static void main(String[] args) {
        // Verifica ambas excepciones de dominio: ausencia de recurso vs. regla violada
        PedidoId inventado = PedidoId.de("00000000-0000-0000-0000-000000000001");
        RuntimeException error = new PedidoNoEncontradoException(inventado);
        System.out.println(error.getMessage());

        try {
            new PedidoId(null);
        } catch (ReglaDeNegocioException e) {
            System.out.println("Regla de Reparto: " + e.getMessage());
        }
    }
}
```

```salida
$ java Main.java
No existe el pedido 00000000-0000-0000-0000-000000000001
Regla de Reparto: El id del pedido es obligatorio

$ find co -name "*.java" | sort
co/reparto/pedidos/domain/Dinero.java
co/reparto/pedidos/domain/Direccion.java
co/reparto/pedidos/domain/EstadoPedido.java
co/reparto/pedidos/domain/Pedido.java
co/reparto/pedidos/domain/PedidoId.java
co/reparto/pedidos/domain/PedidoNoEncontradoException.java
co/reparto/pedidos/domain/ReglaDeNegocioException.java
```

La usará el servicio del capítulo 11 cuando busque un pedido que no está guardado. El `find` muestra el dominio completo: siete archivos de Java puro, sin una sola línea de Spring.

#### Comprueba que funciona

1. Ejecuta `find co -name "*.java" | sort` (en PowerShell, `dir co -Recurse -Filter *.java -Name`). Debes ver: los siete archivos, de `Dinero.java` a `ReglaDeNegocioException.java`.

**Rompe y comprueba · 2 min:** añade como primera línea de `main` `System.out.println(co.reparto.pedidos.domain.Dinero.pesos(-100));` y ejecuta: `ReglaDeNegocioException: El dinero no puede ser negativo: -100`. Ahora borra el `if` de `Dinero.java` y repite: imprime `$-100`. Restaura el `if` y quita la línea.

**Si no ves eso:** si el programa termina con una traza de `IllegalArgumentException`, uno de los cuatro archivos todavía lanza la excepción vieja y el `catch (ReglaDeNegocioException ...)` no la atrapa → busca `IllegalArgumentException` en la carpeta `co` y cámbiala. Si el `find` muestra menos de siete, falta guardar alguno.

### Tema 8: Diseño guiado por el dominio (DDD): lenguaje ubicuo, agregados y contextos delimitados · Aplicación · 45 min

#### Explicación

**DDD** (*Domain-Driven Design*) alinea el código con el negocio usando tres ideas prácticas: **lenguaje ubicuo** (las clases usan las mismas palabras que el equipo de operaciones: `Guia`, `Bodega`, `Pedido`), **contextos delimitados** (un `Pedido` en Facturación no comparte tabla ni reglas con un `Envio` en Logística) y **agregados**.

Un **agregado** agrupa entidades y objetos de valor detrás de una **raíz** que garantiza sus invariantes: nadie puede modificar su lista interna desde afuera ni saltarse una transición de estado.

#### Ejemplos

```animacion
cc10-ddd
```

`AgregadoPedido.java`

```java
import java.util.*;

public class AgregadoPedido {
    private final List<String> items = new ArrayList<>();
    private boolean confirmado = false;

    void agregarItem(String sku) {
        if (confirmado) throw new IllegalStateException("No se puede modificar un pedido confirmado");
        items.add(sku);
    }

    void confirmar() {
        if (items.isEmpty()) throw new IllegalStateException("Un pedido vacio no puede confirmarse");
        confirmado = true;
    }

    List<String> items() { return List.copyOf(items); }

    public static void main(String[] args) {
        var pedido = new AgregadoPedido();
        pedido.agregarItem("CAJA-01");
        pedido.confirmar();
        System.out.println("Confirmado con items: " + pedido.items());
        try {
            pedido.agregarItem("CAJA-02");
        } catch (IllegalStateException e) {
            System.out.println("Invariante protegida: " + e.getMessage());
        }
    }
}
```

```bash
java AgregadoPedido.java
```

```salida
Confirmado con items: [CAJA-01]
Invariante protegida: No se puede modificar un pedido confirmado
```

#### Comprueba que funciona

1. Ejecuta `java AgregadoPedido.java` y confirma que el agregado bloquea `agregarItem` tras `confirmar()`.
2. **Rompe y comprueba · 2 min:** intenta llamar a `pedido.items().add("INTRUSO")` en `main`. `List.copyOf` lanzará `UnsupportedOperationException`, impidiendo que el exterior rompa la encapsulación del agregado.

**Si no ves eso:** evita exponer `getItems()` devolviendo la `ArrayList` original; devuelve siempre una copia inmutable.

## Autoevaluación del capítulo

```practica
id: cc10-valor
pregunta: Un objeto de valor como Dinero debe ser...
opciones:
- Mutable, para cambiarlo rápido
- [x] Inmutable, y se compara por su valor, no por identidad
- Una clase con setters
- Un tipo primitivo
pista: Dos billetes de 1000 son equivalentes por su valor.
paso: Un objeto de valor no tiene identidad propia: vale por su contenido.
paso: Se hace inmutable y se compara por valor (equals por campos).
```

```practica
id: cc10-invariante
pregunta: ¿Dónde se validan las invariantes de una entidad (p. ej. que el monto no sea negativo)?
opciones:
- En el controlador web
- [x] En el constructor, para que no exista un objeto en estado inválido
- En la base de datos solamente
- En un comentario
pista: Un objeto nunca debe nacer inválido.
paso: Si se valida afuera, puede crearse un objeto inconsistente.
paso: Validar en el constructor garantiza que todo objeto creado es válido.
```
