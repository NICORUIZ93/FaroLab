# Módulo 9: Tu primera hexagonal en un solo archivo

**Objetivo:** construir, en un solo archivo de Java y sin Spring, una regla del negocio, un puerto de salida con su adaptador, un puerto de entrada con su servicio, y cambiar el adaptador sin tocar las reglas.

**Vienes de:** [Módulo 8: Qué es la arquitectura hexagonal (desde cero)](/curso/clean-code/8).

**Sigues con:** [Módulo 10: El dominio paso a paso](/curso/clean-code/10).

**Para practicar:** crea la carpeta `hexagonal` con el archivo `Reparto.java`. En cada ejemplo reemplaza todo el contenido del archivo y ejecuta `java Reparto.java` desde esa carpeta. No necesitas Spring, Gradle ni internet.

## Aprende construyendo

### Tema 1: Dónde estamos · Básico · 5 min

#### Explicación

En el capítulo 8 viste la idea: las reglas adentro, la tecnología afuera, y puertos y adaptadores en el borde. Aquí la construyes por primera vez, en un solo archivo `Reparto.java` y sin Spring: primero una regla, luego un puerto de salida, después uno de entrada con su servicio y al final cambias el adaptador sin tocar las reglas. El diagrama muestra lo que tendrás al terminar.

```mermaid
flowchart LR
    consola["main (consola)<br/>adaptador de entrada"] --> uc(["CrearPedidoUseCase<br/>puerto de entrada"])
    uc --> servicio["PedidoService"]
    servicio --> pedido["Pedido<br/>las reglas"]
    servicio --> repo(["PedidoRepository<br/>puerto de salida"])
    mem["PedidoRepositoryEnMemoria"] -.-> repo
    arch["PedidoRepositoryEnArchivo"] -.-> repo
```

#### Ejemplos

```animacion
cc09-donde-estamos
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · El archivo donde vas a trabajar**

Crea una carpeta `hexagonal` y, dentro, el archivo `Reparto.java`. Todo el capítulo vive en este único archivo.

`Reparto.java`

```java
// Punto de entrada único para verificar que Java 25 ejecuta la clase sin configuración extra
public class Reparto {

    public static void main(String[] args) {
        System.out.println("Reparto: aquí va a vivir nuestro hexágono");
    }
}
```

```salida
$ java Reparto.java
Reparto: aquí va a vivir nuestro hexágono
```

Si ves el mensaje, Java 25 ejecuta el archivo directamente, sin compilar aparte ni crear un proyecto. Cada ejemplo del capítulo reemplaza el contenido de este archivo.

#### Comprueba que funciona

1. Si vienes del capítulo 8, antes de empezar ejecuta `java Main.java` en tu carpeta `hexagonal-idea` (si empiezas aquí, sáltate este paso: este capítulo crea su propia carpeta). Debes ver: `[SMS a 300 123 4567] Tu pedido fue entregado, Ana Gómez`. Esa es la versión con las flechas hacia adentro.
2. Crea la carpeta `hexagonal`, guarda dentro `Reparto.java` con el código del ejemplo 1 y, desde esa carpeta, ejecuta `java Reparto.java`. Debes ver: `Reparto: aquí va a vivir nuestro hexágono`.

**Si no ves eso:** si en el paso 1 sale `cannot find symbol` con `enviar`, quedó la versión rota del capítulo 8 → copia los cuatro archivos de su tema 6, ejemplo 3. Si en el paso 2 Java no encuentra `Reparto.java`, la terminal sigue en `hexagonal-idea` → entra a `hexagonal` con `cd`.


### Tema 2: Una regla del negocio: la tarifa · Básico · 10 min

#### Explicación

**Qué es:** es lo que la empresa decide, sin importar el programa. En Reparto, «un envío cuesta $6.000 más $1.500 por kilo» y «no se lleva nada de más de 50 kg» son reglas: valdrían igual si las anotaras en un cuaderno. En código, una **regla del negocio** (business rule) es un método o una clase que solo calcula o decide, sin pantallas ni bases de datos.

**Para qué sirve:** si la tarifa vive dentro de un controlador web, solo se puede usar y probar por internet. Si vive sola, la usa cualquiera: la consola, la web o una prueba.

**Cómo se hace:** primero escribes la regla como un método `tarifa(int pesoKg)`; después la mueves a un `record Pedido` que además se niega a existir si el peso está fuera de 1 a 50 kg.

#### Ejemplos

```animacion
cc09-regla
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · La regla en un método**

La tarifa de Reparto: $6.000 de base más $1.500 por kilo. La regla es un método que recibe un número y devuelve otro.

`Reparto.java`

```java
public class Reparto {

    // Adentro del hexágono: la regla del negocio.
    // No sabe nada de pantallas, de internet ni de bases de datos.
    static long tarifa(int pesoKg) {
        return 6_000 + 1_500L * pesoKg;
    }

    // Afuera del hexágono: quien usa la regla. Por ahora, la consola.
    public static void main(String[] args) {
        System.out.println("2 kg cuestan $" + tarifa(2));
        System.out.println("10 kg cuestan $" + tarifa(10));
    }
}
```

```salida
$ java Reparto.java
2 kg cuestan $9000
10 kg cuestan $21000
```

`tarifa` no imprime nada ni lee nada: solo calcula. Por eso cualquiera la puede usar: hoy la consola, mañana un controlador web. Esa separación es la semilla del hexágono.

**Ejemplo 2 · La regla dentro de un Pedido**

Ahora la regla vive en un `record Pedido`, junto con la regla del peso: entre 1 y 50 kg. Un pedido que rompe la regla ni siquiera se puede crear.

`Reparto.java`

```java
public class Reparto {

    public static void main(String[] args) {
        Pedido pedido = new Pedido("Ana Gómez", 2);
        System.out.println(pedido.cliente() + " paga $" + pedido.tarifa());

        try {
            new Pedido("Luis Peña", 51);
        } catch (IllegalArgumentException error) {
            System.out.println("Rechazado: " + error.getMessage());
        }
    }
}

// ---------- Adentro: el dominio (las reglas) ----------

record Pedido(String cliente, int pesoKg) {

    Pedido {
        if (pesoKg < 1 || pesoKg > 50) {
            throw new IllegalArgumentException("El peso debe estar entre 1 y 50 kg: " + pesoKg);
        }
    }

    long tarifa() {
        return 6_000 + 1_500L * pesoKg;
    }
}
```

```salida
$ java Reparto.java
Ana Gómez paga $9000
Rechazado: El peso debe estar entre 1 y 50 kg: 51
```

El constructor compacto del record (`Pedido { ... }`) revisa el peso antes de crear el objeto. `Pedido` es el **dominio**: el centro del hexágono, en Java puro.

#### Comprueba que funciona

1. Reemplaza el contenido de `Reparto.java` por el ejemplo 1 y ejecuta `java Reparto.java`. Debes ver: `2 kg cuestan $9000` y `10 kg cuestan $21000`.
2. Reemplaza por el ejemplo 2, con el `record Pedido`, y ejecuta. Debes ver: `Ana Gómez paga $9000` y `Rechazado: El peso debe estar entre 1 y 50 kg: 51`. El pedido de 51 kg ni siquiera se creó.

**Si no ves eso:** si en el paso 2 el pedido de 51 kg también paga, el constructor compacto `Pedido { ... }` no quedó dentro del record o la condición dice `> 51` → debe rechazar `pesoKg > 50`. Si la tarifa da otro número, revisa la base `6000` y los `1500` por kilo.


### Tema 3: Puerto de salida y adaptador en memoria · Básico · 15 min

#### Explicación

**Qué es:** piensa en el enchufe de la pared: dice qué forma debe tener lo que se conecta, pero no le importa si es una nevera o un cargador. Un **puerto de salida** (driven port) es una interfaz que dice qué necesita el dominio de afuera; un **adaptador** (adapter) es la clase que la cumple con una tecnología concreta.

**Para qué sirve:** Reparto tiene que guardar pedidos, pero hoy no sabemos si será una lista, un archivo o una base de datos. Con el puerto `PedidoRepository` el resto del código no depende de esa decisión.

**Cómo se hace:** escribes `interface PedidoRepository` con los métodos `guardar` y `todos`, una clase `PedidoRepositoryEnMemoria implements PedidoRepository` que usa una lista, y en `main` eliges ese adaptador.

#### Ejemplos

```animacion
cc09-puerto-salida
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · El puerto y un adaptador en memoria**

El dominio necesita guardar pedidos. Se agrega el puerto `PedidoRepository` (una interfaz) y un adaptador que guarda en una lista.

`Reparto.java`

```java
import java.util.ArrayList;
import java.util.List;

public class Reparto {

    public static void main(String[] args) {
        PedidoRepository repositorio = new PedidoRepositoryEnMemoria();

        repositorio.guardar(new Pedido("Ana Gómez", 2));
        repositorio.guardar(new Pedido("Luis Peña", 10));

        System.out.println("Guardados: " + repositorio.todos());
    }
}

// ---------- Adentro: el dominio (las reglas) ----------

record Pedido(String cliente, int pesoKg) {

    Pedido {
        if (pesoKg < 1 || pesoKg > 50) {
            throw new IllegalArgumentException("El peso debe estar entre 1 y 50 kg: " + pesoKg);
        }
    }

    long tarifa() {
        return 6_000 + 1_500L * pesoKg;
    }
}

// ---------- Puerto de salida: lo que el dominio necesita de afuera ----------

interface PedidoRepository {

    void guardar(Pedido pedido);

    List<Pedido> todos();
}

// ---------- Afuera: un adaptador que cumple el puerto ----------

class PedidoRepositoryEnMemoria implements PedidoRepository {

    private final List<Pedido> pedidos = new ArrayList<>();

    @Override
    public void guardar(Pedido pedido) {
        pedidos.add(pedido);
    }

    @Override
    public List<Pedido> todos() {
        return List.copyOf(pedidos);
    }
}
```

```salida
$ java Reparto.java
Guardados: [Pedido[cliente=Ana Gómez, pesoKg=2], Pedido[cliente=Luis Peña, pesoKg=10]]
```

`main` declara la variable con el tipo del puerto (`PedidoRepository`) y elige el adaptador con `new PedidoRepositoryEnMemoria()`. Es la única línea que nombra la tecnología.

**Ejemplo 2 · Un puerto solo no hace nada**

¿Y si se crea el puerto directamente, sin adaptador? Cambia solo la línea 7 por `new PedidoRepository();`.

El resto de `Reparto.java` queda igual que en el ejemplo 1.

```salida
$ java Reparto.java
Reparto.java:7: error: PedidoRepository is abstract; cannot be instantiated
        PedidoRepository repositorio = new PedidoRepository();
                                       ^
1 error
error: compilation failed
```

Una interfaz es un enchufe sin cables: dice qué se puede hacer, pero no lo hace. Siempre hace falta un adaptador que la cumpla (`implements PedidoRepository`).

#### Comprueba que funciona

1. Reemplaza el contenido por el ejemplo 1 y ejecuta `java Reparto.java`. Debes ver: `Guardados: [Pedido[cliente=Ana Gómez, pesoKg=2], Pedido[cliente=Luis Peña, pesoKg=10]]`.
2. Cambia solo la línea 7 por `PedidoRepository repositorio = new PedidoRepository();` y ejecuta. Debes ver: `error: PedidoRepository is abstract; cannot be instantiated`. Un puerto solo no hace nada.
3. Vuelve a poner `new PedidoRepositoryEnMemoria()` y ejecuta. Debes ver: otra vez la línea `Guardados: [...]` del paso 1.

**Si no ves eso:** si sale `Guardados: []`, el `main` no llama a `guardar` antes de imprimir → copia el `main` completo. Si el compilador dice que `PedidoRepositoryEnMemoria` no sobrescribe `guardar`, al método le falta `public`.


### Tema 4: Puerto de entrada y el servicio · Básico · 15 min

#### Explicación

**Qué es:** es como la ventanilla de un banco: tú no entras a la bóveda, pides «consignar» y adentro hacen el trabajo. Un **puerto de entrada** (driving port o caso de uso) es una interfaz con lo que la aplicación ofrece, como `CrearPedidoUseCase`. El **servicio de aplicación** (application service) es la clase que la cumple.

**Para qué sirve:** quien usa Reparto (la consola hoy, la web en el capítulo 13) solo conoce la ventanilla. Así puedes cambiar cómo se crea un pedido por dentro sin que la consola ni la web se enteren.

**Cómo se hace:** defines los datos de entrada con `record CrearPedidoCommand`, la interfaz `CrearPedidoUseCase` con el método `crear`, y `PedidoService`, que recibe el puerto de salida en su constructor, crea el `Pedido` y lo guarda.

#### Ejemplos

```animacion
cc09-puerto-entrada
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · El caso de uso Crear pedido**

Se agregan el puerto de entrada `CrearPedidoUseCase`, los datos que recibe (`CrearPedidoCommand`) y el servicio que lo cumple. `main` hace de adaptador de entrada.

`Reparto.java`

```java
import java.util.ArrayList;
import java.util.List;

public class Reparto {

    public static void main(String[] args) {
        // 1. Elegir el adaptador de salida.
        PedidoRepository repositorio = new PedidoRepositoryEnMemoria();
        // 2. Conectarlo al servicio por su puerto.
        CrearPedidoUseCase crearPedido = new PedidoService(repositorio);

        // 3. La consola es el adaptador de entrada: solo conoce CrearPedidoUseCase.
        long tarifa = crearPedido.crear(new CrearPedidoCommand("Ana Gómez", 2));
        System.out.println("Ana Gómez paga $" + tarifa);
        tarifa = crearPedido.crear(new CrearPedidoCommand("Luis Peña", 10));
        System.out.println("Luis Peña paga $" + tarifa);

        System.out.println("Guardados: " + repositorio.todos().size());
    }
}

// ---------- Adentro: el dominio (las reglas) ----------

record Pedido(String cliente, int pesoKg) {

    Pedido {
        if (pesoKg < 1 || pesoKg > 50) {
            throw new IllegalArgumentException("El peso debe estar entre 1 y 50 kg: " + pesoKg);
        }
    }

    long tarifa() {
        return 6_000 + 1_500L * pesoKg;
    }
}

// ---------- Puerto de salida: lo que el dominio necesita de afuera ----------

interface PedidoRepository {

    void guardar(Pedido pedido);

    List<Pedido> todos();
}

// ---------- Puerto de entrada: lo que la aplicación ofrece ----------

record CrearPedidoCommand(String cliente, int pesoKg) {
}

interface CrearPedidoUseCase {

    long crear(CrearPedidoCommand comando);
}

// ---------- El servicio: cumple el puerto de entrada usando el de salida ----------

class PedidoService implements CrearPedidoUseCase {

    private final PedidoRepository repositorio;

    PedidoService(PedidoRepository repositorio) {
        this.repositorio = repositorio;
    }

    @Override
    public long crear(CrearPedidoCommand comando) {
        Pedido pedido = new Pedido(comando.cliente(), comando.pesoKg());
        repositorio.guardar(pedido);
        return pedido.tarifa();
    }
}

// ---------- Afuera: un adaptador que cumple el puerto ----------

class PedidoRepositoryEnMemoria implements PedidoRepository {

    private final List<Pedido> pedidos = new ArrayList<>();

    @Override
    public void guardar(Pedido pedido) {
        pedidos.add(pedido);
    }

    @Override
    public List<Pedido> todos() {
        return List.copyOf(pedidos);
    }
}
```

```salida
$ java Reparto.java
Ana Gómez paga $9000
Luis Peña paga $21000
Guardados: 2
```

`PedidoService` recibe el puerto `PedidoRepository` en su constructor: no sabe si guarda en memoria o en otro lado. Quien decide es `main`, en las líneas 8 y 10.

**Ejemplo 2 · Un pedido que rompe la regla**

El adaptador de entrada procesa la lista de pedidos del día. El segundo pesa 51 kg.

`Reparto.java`

```java
import java.util.ArrayList;
import java.util.List;

public class Reparto {

    public static void main(String[] args) {
        PedidoRepository repositorio = new PedidoRepositoryEnMemoria();
        CrearPedidoUseCase crearPedido = new PedidoService(repositorio);

        List<CrearPedidoCommand> pedidosDelDia = List.of(
                new CrearPedidoCommand("Ana Gómez", 2),
                new CrearPedidoCommand("Luis Peña", 51),
                new CrearPedidoCommand("Marta Ríos", 10));

        for (CrearPedidoCommand comando : pedidosDelDia) {
            try {
                long tarifa = crearPedido.crear(comando);
                System.out.println(comando.cliente() + " paga $" + tarifa);
            } catch (IllegalArgumentException error) {
                System.out.println(comando.cliente() + ": rechazado. " + error.getMessage());
            }
        }

        System.out.println("Guardados: " + repositorio.todos().size());
    }
}

// ---------- Adentro: el dominio (las reglas) ----------

record Pedido(String cliente, int pesoKg) {

    Pedido {
        if (pesoKg < 1 || pesoKg > 50) {
            throw new IllegalArgumentException("El peso debe estar entre 1 y 50 kg: " + pesoKg);
        }
    }

    long tarifa() {
        return 6_000 + 1_500L * pesoKg;
    }
}

// ---------- Puerto de salida: lo que el dominio necesita de afuera ----------

interface PedidoRepository {

    void guardar(Pedido pedido);

    List<Pedido> todos();
}

// ---------- Puerto de entrada: lo que la aplicación ofrece ----------

record CrearPedidoCommand(String cliente, int pesoKg) {
}

interface CrearPedidoUseCase {

    long crear(CrearPedidoCommand comando);
}

// ---------- El servicio: cumple el puerto de entrada usando el de salida ----------

class PedidoService implements CrearPedidoUseCase {

    private final PedidoRepository repositorio;

    PedidoService(PedidoRepository repositorio) {
        this.repositorio = repositorio;
    }

    @Override
    public long crear(CrearPedidoCommand comando) {
        Pedido pedido = new Pedido(comando.cliente(), comando.pesoKg());
        repositorio.guardar(pedido);
        return pedido.tarifa();
    }
}

// ---------- Afuera: un adaptador que cumple el puerto ----------

class PedidoRepositoryEnMemoria implements PedidoRepository {

    private final List<Pedido> pedidos = new ArrayList<>();

    @Override
    public void guardar(Pedido pedido) {
        pedidos.add(pedido);
    }

    @Override
    public List<Pedido> todos() {
        return List.copyOf(pedidos);
    }
}
```

```salida
$ java Reparto.java
Ana Gómez paga $9000
Luis Peña: rechazado. El peso debe estar entre 1 y 50 kg: 51
Marta Ríos paga $21000
Guardados: 2
```

La regla del peso se revisa en `Pedido`, aunque el pedido llegó por el servicio. El adaptador de entrada traduce el error a un mensaje para la consola, y el pedido rechazado no se guardó: `Guardados: 2`.

#### Comprueba que funciona

1. Reemplaza el contenido por el ejemplo 1 y ejecuta `java Reparto.java`. Debes ver: `Ana Gómez paga $9000`, `Luis Peña paga $21000` y `Guardados: 2`.
2. Reemplaza por el ejemplo 2, con el pedido de 51 kg en medio, y ejecuta. Debes ver: `Luis Peña: rechazado. El peso debe estar entre 1 y 50 kg: 51`, `Marta Ríos paga $21000` y `Guardados: 2`. El rechazado no se guardó y los demás siguieron.

**Si no ves eso:** si el programa se detiene con la traza de `IllegalArgumentException` en vez del mensaje «rechazado», falta el `try/catch` alrededor de la llamada a `crear` en el `main`. Si sale `Guardados: 3`, el servicio guarda antes de crear el `Pedido` → primero se crea el pedido (que valida) y después se guarda.


### Tema 5: Cambiar el adaptador sin tocar las reglas · Intermedio · 15 min

#### Explicación

**Qué es:** es lo que hace un adaptador de viaje: el mismo cargador sirve en otro país cambiando solo la pieza que va a la pared. Aquí escribes un segundo adaptador para el mismo puerto. Esta es la prueba de que la **arquitectura hexagonal** (hexagonal architecture) funciona: cambiar una tecnología no toca el dominio ni el servicio.

**Para qué sirve:** en Reparto, los pedidos en memoria se pierden al cerrar el programa. Pasar a un archivo (y en el capítulo 14 a una base de datos) no debe obligarte a revisar la tarifa ni el servicio.

**Cómo se hace:** escribes `PedidoRepositoryEnArchivo implements PedidoRepository`, cambias en `main` la línea que elige el adaptador y ejecutas: la salida es la misma.

#### Ejemplos

```animacion
cc09-cambiar-adaptador
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · De memoria a un archivo de texto**

Un segundo adaptador, `PedidoRepositoryEnArchivo`, cumple el mismo puerto guardando cada pedido como una línea de `pedidos.txt`. En `main` cambia una sola línea: la 13.

`Reparto.java`

```java
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.ArrayList;
import java.util.List;

public class Reparto {

    public static void main(String[] args) {
        // 1. Elegir el adaptador de salida.
        PedidoRepository repositorio = new PedidoRepositoryEnArchivo();
        // 2. Conectarlo al servicio por su puerto.
        CrearPedidoUseCase crearPedido = new PedidoService(repositorio);

        // 3. La consola es el adaptador de entrada: solo conoce CrearPedidoUseCase.
        long tarifa = crearPedido.crear(new CrearPedidoCommand("Ana Gómez", 2));
        System.out.println("Ana Gómez paga $" + tarifa);
        tarifa = crearPedido.crear(new CrearPedidoCommand("Luis Peña", 10));
        System.out.println("Luis Peña paga $" + tarifa);

        System.out.println("Guardados: " + repositorio.todos().size());
    }
}

// ---------- Adentro: el dominio (las reglas) ----------

record Pedido(String cliente, int pesoKg) {

    Pedido {
        if (pesoKg < 1 || pesoKg > 50) {
            throw new IllegalArgumentException("El peso debe estar entre 1 y 50 kg: " + pesoKg);
        }
    }

    long tarifa() {
        return 6_000 + 1_500L * pesoKg;
    }
}

// ---------- Puerto de salida: lo que el dominio necesita de afuera ----------

interface PedidoRepository {

    void guardar(Pedido pedido);

    List<Pedido> todos();
}

// ---------- Puerto de entrada: lo que la aplicación ofrece ----------

record CrearPedidoCommand(String cliente, int pesoKg) {
}

interface CrearPedidoUseCase {

    long crear(CrearPedidoCommand comando);
}

// ---------- El servicio: cumple el puerto de entrada usando el de salida ----------

class PedidoService implements CrearPedidoUseCase {

    private final PedidoRepository repositorio;

    PedidoService(PedidoRepository repositorio) {
        this.repositorio = repositorio;
    }

    @Override
    public long crear(CrearPedidoCommand comando) {
        Pedido pedido = new Pedido(comando.cliente(), comando.pesoKg());
        repositorio.guardar(pedido);
        return pedido.tarifa();
    }
}

// ---------- Afuera: un adaptador que cumple el puerto ----------

class PedidoRepositoryEnMemoria implements PedidoRepository {

    private final List<Pedido> pedidos = new ArrayList<>();

    @Override
    public void guardar(Pedido pedido) {
        pedidos.add(pedido);
    }

    @Override
    public List<Pedido> todos() {
        return List.copyOf(pedidos);
    }
}

// ---------- Afuera: otro adaptador para el mismo puerto ----------

class PedidoRepositoryEnArchivo implements PedidoRepository {

    private final Path archivo = Path.of("pedidos.txt");

    @Override
    public void guardar(Pedido pedido) {
        String linea = pedido.cliente() + ";" + pedido.pesoKg() + System.lineSeparator();
        try {
            Files.writeString(archivo, linea, StandardOpenOption.CREATE, StandardOpenOption.APPEND);
        } catch (IOException error) {
            throw new UncheckedIOException(error);
        }
    }

    @Override
    public List<Pedido> todos() {
        if (!Files.exists(archivo)) {
            return List.of();
        }
        try {
            return Files.readAllLines(archivo).stream()
                    .map(linea -> linea.split(";"))
                    .map(partes -> new Pedido(partes[0], Integer.parseInt(partes[1])))
                    .toList();
        } catch (IOException error) {
            throw new UncheckedIOException(error);
        }
    }
}
```

```salida
$ java Reparto.java
Ana Gómez paga $9000
Luis Peña paga $21000
Guardados: 2

$ cat pedidos.txt
Ana Gómez;2
Luis Peña;10

$ java Reparto.java
Ana Gómez paga $9000
Luis Peña paga $21000
Guardados: 4
```

La primera ejecución imprime lo mismo que el tema 4. `Pedido`, `PedidoService` y los dos puertos no cambiaron ni una letra. La segunda ejecución dice `Guardados: 4`: el archivo sigue en el disco, así que los pedidos de antes siguen ahí.

#### Comprueba que funciona

1. Borra `pedidos.txt` si ya existe en la carpeta, reemplaza el contenido por el ejemplo 1 y ejecuta `java Reparto.java`. Debes ver: `Ana Gómez paga $9000`, `Luis Peña paga $21000` y `Guardados: 2`, igual que en el tema 4.
2. Ejecuta `cat pedidos.txt` (en Windows, `type pedidos.txt`). Debes ver: `Ana Gómez;2` y `Luis Peña;10`.
3. Ejecuta otra vez `java Reparto.java`. Debes ver: `Guardados: 4`. Los pedidos de la primera vez siguen en el disco.

**Si no ves eso:** si en el paso 1 sale `Guardados: 4` o más, `pedidos.txt` ya tenía pedidos de una prueba anterior → bórralo y repite. Si `pedidos.txt` no aparece, la línea 13 del `main` todavía crea `PedidoRepositoryEnMemoria` → cámbiala por el adaptador de archivo.


### Tema 6: El error más común: el servicio crea su propio adaptador · Básico · 10 min

#### Explicación

**Qué es:** es como un cargador con el enchufe soldado: funciona, pero solo en un país. El error es que el servicio haga `new PedidoRepositoryEnMemoria()` adentro, en vez de recibir el puerto. Se llama **acoplamiento a una clase concreta** (coupling).

**Para qué sirve reconocerlo:** en Reparto, el día que cambias de adaptador tienes que abrir `PedidoService`, la clase de las reglas, y el compilador falla ahí aunque la regla no cambió.

**Cómo se hace:** primero ves la versión con el error funcionando; después borras el adaptador en memoria y lees el error real. El arreglo es recibir `PedidoRepository` en el constructor, como en el tema 4.

#### Ejemplos

```animacion
cc09-error-new
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · Un servicio que crea su propio adaptador**

Una versión muy común: `PedidoService` hace `new PedidoRepositoryEnMemoria()` adentro, en vez de recibir el puerto. Funciona.

`Reparto.java`

```java
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.ArrayList;
import java.util.List;

public class Reparto {

    public static void main(String[] args) {
        CrearPedidoUseCase crearPedido = new PedidoService();

        System.out.println("Ana Gómez paga $" + crearPedido.crear(new CrearPedidoCommand("Ana Gómez", 2)));
        System.out.println("Luis Peña paga $" + crearPedido.crear(new CrearPedidoCommand("Luis Peña", 10)));
    }
}

// ---------- Adentro: el dominio (las reglas) ----------

record Pedido(String cliente, int pesoKg) {

    Pedido {
        if (pesoKg < 1 || pesoKg > 50) {
            throw new IllegalArgumentException("El peso debe estar entre 1 y 50 kg: " + pesoKg);
        }
    }

    long tarifa() {
        return 6_000 + 1_500L * pesoKg;
    }
}

// ---------- Puerto de salida: lo que el dominio necesita de afuera ----------

interface PedidoRepository {

    void guardar(Pedido pedido);

    List<Pedido> todos();
}

// ---------- Puerto de entrada: lo que la aplicación ofrece ----------

record CrearPedidoCommand(String cliente, int pesoKg) {
}

interface CrearPedidoUseCase {

    long crear(CrearPedidoCommand comando);
}

// ---------- El servicio: crea su propio adaptador (el error) ----------

class PedidoService implements CrearPedidoUseCase {

    private final PedidoRepositoryEnMemoria repositorio = new PedidoRepositoryEnMemoria();

    @Override
    public long crear(CrearPedidoCommand comando) {
        Pedido pedido = new Pedido(comando.cliente(), comando.pesoKg());
        repositorio.guardar(pedido);
        return pedido.tarifa();
    }
}

// ---------- Afuera: un adaptador que cumple el puerto ----------

class PedidoRepositoryEnMemoria implements PedidoRepository {

    private final List<Pedido> pedidos = new ArrayList<>();

    @Override
    public void guardar(Pedido pedido) {
        pedidos.add(pedido);
    }

    @Override
    public List<Pedido> todos() {
        return List.copyOf(pedidos);
    }
}

// ---------- Afuera: otro adaptador para el mismo puerto ----------

class PedidoRepositoryEnArchivo implements PedidoRepository {

    private final Path archivo = Path.of("pedidos.txt");

    @Override
    public void guardar(Pedido pedido) {
        String linea = pedido.cliente() + ";" + pedido.pesoKg() + System.lineSeparator();
        try {
            Files.writeString(archivo, linea, StandardOpenOption.CREATE, StandardOpenOption.APPEND);
        } catch (IOException error) {
            throw new UncheckedIOException(error);
        }
    }

    @Override
    public List<Pedido> todos() {
        if (!Files.exists(archivo)) {
            return List.of();
        }
        try {
            return Files.readAllLines(archivo).stream()
                    .map(linea -> linea.split(";"))
                    .map(partes -> new Pedido(partes[0], Integer.parseInt(partes[1])))
                    .toList();
        } catch (IOException error) {
            throw new UncheckedIOException(error);
        }
    }
}
```

```salida
$ java Reparto.java
Ana Gómez paga $9000
Luis Peña paga $21000
```

La salida es correcta, pero mira la línea del campo `repositorio`: el servicio nombra una tecnología concreta. Ya no hay forma de elegir el adaptador desde afuera.

**Ejemplo 2 · El precio: cambiar el adaptador rompe el servicio**

Se decide guardar solo en archivo y se borra la clase `PedidoRepositoryEnMemoria` completa. Nada más cambia.

`Reparto.java` es el del ejemplo 1 sin la clase `PedidoRepositoryEnMemoria`.

```salida
$ java Reparto.java
Reparto.java:57: error: cannot find symbol
    private final PedidoRepositoryEnMemoria repositorio = new PedidoRepositoryEnMemoria();
                  ^
  symbol:   class PedidoRepositoryEnMemoria
  location: class PedidoService
Reparto.java:57: error: cannot find symbol
    private final PedidoRepositoryEnMemoria repositorio = new PedidoRepositoryEnMemoria();
                                                              ^
  symbol:   class PedidoRepositoryEnMemoria
  location: class PedidoService
2 errors
error: compilation failed
```

El error está en `PedidoService`, la clase de las reglas, aunque el cambio fue de tecnología. El arreglo es el del tema 4: el servicio recibe `PedidoRepository` en su constructor y `main` elige el adaptador.

#### Comprueba que funciona

1. Reemplaza el contenido por el ejemplo 1 (el servicio hace su propio `new`) y ejecuta `java Reparto.java`. Debes ver: `Ana Gómez paga $9000` y `Luis Peña paga $21000`. Funciona, y por eso el error pasa desapercibido.
2. Borra la clase `PedidoRepositoryEnMemoria` completa y ejecuta. Debes ver: `error: cannot find symbol`, `symbol:   class PedidoRepositoryEnMemoria` y `location: class PedidoService`. Se rompió la clase de las reglas.
3. Aplica el arreglo: vuelve al código del tema 4, ejemplo 1, donde el servicio recibe `PedidoRepository` en su constructor, y ejecuta. Debes ver: `Ana Gómez paga $9000`, `Luis Peña paga $21000` y `Guardados: 2`.

**Si no ves eso:** si en el paso 2 compila sin error, borraste otra clase o quedó una copia de `PedidoRepositoryEnMemoria` más abajo → búscala con Ctrl+F. Si en el paso 3 sale `constructor PedidoService in class PedidoService cannot be applied`, en `main` falta pasarle el repositorio al crear el servicio.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: cc9-crea-adaptador
pregunta: ¿Cuál es el error que ROMPE la hexagonal cuando un servicio del dominio crea su propio adaptador con new?
opciones:
- Que es más lento
- [x] Que el dominio pasa a depender de la infraestructura concreta, violando la regla de dependencias
- Que usa demasiada memoria
- No es un error
pista: El dominio no debe conocer la implementación concreta.
paso: Si el servicio hace new AdaptadorBD(), queda atado a esa implementación.
paso: Debe recibir el puerto inyectado, no crear el adaptador.
```

```practica
id: cc9-cambiar
pregunta: Gracias a los puertos, cambiar de un adaptador en memoria a uno real implica...
opciones:
- Reescribir el dominio
- [x] Cambiar solo el adaptador; las reglas del dominio no se tocan
- Cambiar las pruebas del dominio
- Nada funciona
pista: Ese es el beneficio central de la hexagonal.
paso: El dominio depende del puerto (interface), no del adaptador.
paso: Se enchufa otro adaptador que implemente el mismo puerto, sin tocar las reglas.
```
