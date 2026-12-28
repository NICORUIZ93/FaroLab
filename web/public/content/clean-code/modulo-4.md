# Módulo 4: Manejo de errores

**Objetivo:** usar excepciones en vez de códigos de error, crear excepciones propias del dominio de Reparto, evitar `null` con `Optional` y `Objects.requireNonNull`, cerrar recursos con try-with-resources y escribir mensajes de error que digan qué pasó.

**Vienes de:** [Módulo 3: Comentarios y formato](/curso/clean-code/3).

**Sigues con:** [Módulo 5: Clases y principios SOLID](/curso/clean-code/5).

**Para practicar:** en tu carpeta `reparto`, copia el código completo de cada ejemplo en `Reparto.java` y ejecuta `java Reparto.java`. Debe salir lo mismo que en el bloque de salida, también cuando la salida es una excepción. Las líneas `at ...` de una traza dicen en qué método y en qué línea ocurrió el error.

## Aprende construyendo

### Tema 1: Excepciones en vez de códigos de error · Fundamentos · 15 min

#### Explicación

Cuando un cajero automático no puede entregarte la plata, no te da un papelito con «-1»: se detiene y te muestra un aviso que no puedes pasar por alto. Un **código de error** es un valor especial (como `-1`) que un método devuelve cuando falla. Una **excepción** es un objeto que Java lanza con `throw` y que detiene el programa hasta que alguien la atrapa con `try`/`catch`.

En Reparto, si `registrarEnvio` devuelve `-1` y quien lo llama no lo revisa, la factura sale aunque el envío nunca se registró.

Primero ves el código de error ignorado. Después el método lanza una excepción, y por último quien sabe qué hacer la atrapa con `try`/`catch`.

#### Ejemplos

```animacion
cc04-excepciones
```

**Ejemplo 1 · El código de error que nadie revisa**

`registrarEnvio` devuelve `-1` si el peso no es válido. `main` no lo revisa.

`Reparto.java`

```java
public class Reparto {
    // Devolver -1 delega la validación al llamador y permite que el fallo pase inadvertido
    static int registrarEnvio(long kilos) {
        if (kilos <= 0) {
            return -1;
        }
        System.out.println("Envío registrado: " + kilos + " kg");
        return 0;
    }

    public static void main(String[] args) {
        // Ignora el código de retorno y emite factura aunque el registro haya fallado
        registrarEnvio(-3);
        System.out.println("Factura enviada al cliente");
    }
}
```

```salida
$ java Reparto.java
Factura enviada al cliente
```

El envío no se registró, pero la factura salió igual. El error pasó en silencio.

**Ejemplo 2 · Lanzar una excepción**

Ahora el método lanza `IllegalArgumentException` (la excepción de Java para «argumento inválido») y es `void`.

`Reparto.java`

```java
public class Reparto {
    static void registrarEnvio(long kilos) {
        if (kilos <= 0) {
            throw new IllegalArgumentException("El peso debe ser mayor que cero: " + kilos + " kg"); // Interrumpe el flujo ante pesos inválidos para impedir facturar sin registro
        }
        System.out.println("Envío registrado: " + kilos + " kg");
    }

    public static void main(String[] args) {
        registrarEnvio(-3); // Lanza excepción sin atrapar; detiene el programa antes de facturar
        System.out.println("Factura enviada al cliente");
    }
}
```

```salida
$ java Reparto.java
Exception in thread "main" java.lang.IllegalArgumentException: El peso debe ser mayor que cero: -3 kg
    at Reparto.registrarEnvio(Reparto.java:4)
    at Reparto.main(Reparto.java:10)
```

El programa se detuvo y la factura no salió. La traza dice dónde: `registrarEnvio` en la línea 4, llamado desde `main` en la línea 10.

**Ejemplo 3 · Atrapar la excepción con try/catch**

`main` sabe qué hacer con el error: avisar y no facturar.

`Reparto.java`

```java
public class Reparto {
    static void registrarEnvio(long kilos) {
        if (kilos <= 0) {
            throw new IllegalArgumentException("El peso debe ser mayor que cero: " + kilos + " kg"); // Protege la invariante de peso positivo antes de registrar
        }
        System.out.println("Envío registrado: " + kilos + " kg");
    }

    public static void main(String[] args) {
        try {
            registrarEnvio(-3); // Si falla aquí, salta al catch y omite la facturación
            System.out.println("Factura enviada al cliente");
        } catch (IllegalArgumentException e) { // Recupera el error en la capa que sabe informar al usuario
            System.out.println("No se registró: " + e.getMessage());
        }
    }
}
```

```salida
$ java Reparto.java
No se registró: El peso debe ser mayor que cero: -3 kg
```

Si la línea 11 lanza la excepción, la 12 nunca se ejecuta y el programa salta al `catch`. Con `registrarEnvio(3)` saldría el registro y la factura.

#### Comprueba que funciona

1. Guarda el ejemplo 1 (el que devuelve `-1`) y ejecuta `java Reparto.java`. Debes ver: solo `Factura enviada al cliente`. El envío no se registró y nadie se enteró.
2. Cambia por el ejemplo 2, que lanza la excepción, y ejecuta. Debes ver: `Exception in thread "main" java.lang.IllegalArgumentException: El peso debe ser mayor que cero: -3 kg` y ninguna línea de factura.
3. Cambia por el ejemplo 3, con `try/catch`, y ejecuta. Debes ver: `No se registró: El peso debe ser mayor que cero: -3 kg`, y tampoco la factura.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Excepciones en vez de códigos de error», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si en el paso 2 sale la factura, el `main` todavía tiene el `if` del código de error y no llama al método nuevo → copia el ejemplo 2 entero. Si en el paso 3 sale la traza completa, falta el bloque `catch (IllegalArgumentException e)`.


### Tema 2: Excepciones propias del dominio · Aplicación · 15 min

#### Explicación

En un taller, «está dañado» no sirve; «el freno delantero está gastado» sí. Una **excepción propia del dominio** es una clase que extiende `RuntimeException` y nombra un problema del negocio, como `PesoExcedidoException`. Su constructor arma el mensaje con los datos.

En Reparto, un `RuntimeException("Error")` no dice qué pedido falló ni por qué. Y quien llama no puede distinguir un peso excedido de cualquier otro error para, por ejemplo, mandar ese pedido en camión.

Se crea la clase de la excepción con un constructor que recibe los datos, se lanza donde ocurre el problema y quien llama atrapa justo ese tipo. Se extiende `RuntimeException` para no tener que declarar `throws` en cada método.

#### Ejemplos

```animacion
cc04-propias
```

**Ejemplo 1 · La excepción propia**

`PesoExcedidoException` nombra el problema y arma el mensaje con el pedido, el peso y el máximo.

`Reparto.java`

```java
class PesoExcedidoException extends RuntimeException { // Extiende RuntimeException para no ensuciar firmas con throws y modelar el fallo del dominio
    PesoExcedidoException(String pedido, long kilos, long maximo) {
        super("El pedido " + pedido + " pesa " + kilos + " kg y el máximo es " + maximo + " kg");
    }
}

public class Reparto {
    static final long PESO_MAXIMO_EN_MOTO = 50;

    static void despacharEnMoto(String pedido, long kilos) {
        if (kilos > PESO_MAXIMO_EN_MOTO) {
            throw new PesoExcedidoException(pedido, kilos, PESO_MAXIMO_EN_MOTO); // Expone pedido, peso y límite para facilitar diagnóstico y manejo selectivo
        }
        System.out.println(pedido + " despachado en moto");
    }

    public static void main(String[] args) {
        despacharEnMoto("P-104", 3);
        despacharEnMoto("P-105", 80); // Supera el límite de moto y aborta con la excepción propia
    }
}
```

```salida
$ java Reparto.java
P-104 despachado en moto
Exception in thread "main" PesoExcedidoException: El pedido P-105 pesa 80 kg y el máximo es 50 kg
    at Reparto.despacharEnMoto(Reparto.java:12)
    at Reparto.main(Reparto.java:19)
```

La primera línea de la traza ya dice todo: qué excepción, qué pedido, cuánto pesa y cuál es el máximo.

**Ejemplo 2 · Atrapar justo ese problema**

`main` atrapa solo `PesoExcedidoException` y manda el pedido en camión. Las clases quedan igual que en el ejemplo 1; cambia `main`.

`Reparto.java`

```java
// Excepción de dominio que permite distinguir sobrepeso en moto de otros fallos técnicos
class PesoExcedidoException extends RuntimeException {
    PesoExcedidoException(String pedido, long kilos, long maximo) {
        super("El pedido " + pedido + " pesa " + kilos + " kg y el máximo es " + maximo + " kg");
    }
}

public class Reparto {
    static final long PESO_MAXIMO_EN_MOTO = 50;

    static void despacharEnMoto(String pedido, long kilos) {
        if (kilos > PESO_MAXIMO_EN_MOTO) {
            throw new PesoExcedidoException(pedido, kilos, PESO_MAXIMO_EN_MOTO);
        }
        System.out.println(pedido + " despachado en moto");
    }

    public static void main(String[] args) {
        for (String pedido : new String[] {"P-104", "P-105"}) {
            long kilos = pedido.equals("P-104") ? 3 : 80;
            try {
                despacharEnMoto(pedido, kilos);
            } catch (PesoExcedidoException e) {
                // Captura únicamente sobrepeso para redirigir a camión sin ocultar otros errores
                System.out.println(e.getMessage() + ". Va en camión.");
            }
        }
    }
}
```

```salida
$ java Reparto.java
P-104 despachado en moto
El pedido P-105 pesa 80 kg y el máximo es 50 kg. Va en camión.
```

Otros errores (un `NullPointerException`, por ejemplo) no entran en ese `catch`: siguen subiendo.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `java Reparto.java`. Debes ver: `P-104 despachado en moto` y después `Exception in thread "main" PesoExcedidoException: El pedido P-105 pesa 80 kg y el máximo es 50 kg`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Excepciones propias del dominio», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el compilador dice que no encuentra `PesoExcedidoException`, falta la clase al principio del archivo → cópiala arriba de `Reparto`. Si el mensaje sale vacío (`null`), el constructor de la excepción no le pasa el texto a `super(...)`.

### Tema 3: No devolver null: Optional · Aplicación · 20 min

#### Explicación

Pides un paquete en la portería y te entregan una caja: puede traer el paquete o venir vacía, pero la caja te avisa que hay que mirar. **Optional** es esa caja en Java: un objeto que tiene un valor o está vacío. Devolver `null` (nada) en cambio no avisa, y usar ese `null` produce un **NullPointerException**.

En Reparto, `buscarConductor` devuelve `null` cuando el código no existe, y el programa estalla en la línea que usa el nombre del conductor.

El método devuelve `Optional<Conductor>`. Quien lo llama usa `map` para transformar el valor si existe, `orElse` para dar uno por defecto y `orElseThrow` para lanzar una excepción si está vacío.

#### Ejemplos

```animacion
cc04-optional
```

**Ejemplo 1 · El null que estalla**

`buscarConductor` devuelve `null` si el código no existe.

`Reparto.java`

```java
import java.util.Map;

record Conductor(String codigo, String nombre) {}

public class Reparto {
    static Map<String, Conductor> conductores = Map.of("C-7", new Conductor("C-7", "Carlos Rojas"));

    static Conductor buscarConductor(String codigo) { // Devuelve null si no existe, sin advertirlo en la firma
        return conductores.get(codigo);
    }

    public static void main(String[] args) {
        System.out.println(buscarConductor("C-7").nombre());
        System.out.println(buscarConductor("C-9").nombre()); // Estalla con NullPointerException porque C-9 no está en el mapa
    }
}
```

```salida
$ java Reparto.java
Carlos Rojas
Exception in thread "main" java.lang.NullPointerException: Cannot invoke "Conductor.nombre()" because the return value of "Reparto.buscarConductor(String)" is null
    at Reparto.main(Reparto.java:14)
```

`Map.get` devolvió `null` para `C-9`, y la línea 14 intentó pedirle el nombre a nada.

**Ejemplo 2 · Optional con map y orElse**

Ahora el método devuelve `Optional<Conductor>`. `Optional.ofNullable` mete el resultado en la caja (vacía si era `null`).

`Reparto.java`

```java
import java.util.Map;
import java.util.Optional;

record Conductor(String codigo, String nombre) {}

public class Reparto {
    static Map<String, Conductor> conductores = Map.of("C-7", new Conductor("C-7", "Carlos Rojas"));

    // Obliga en el tipo de retorno a contemplar la ausencia de conductor
    static Optional<Conductor> buscarConductor(String codigo) {
        return Optional.ofNullable(conductores.get(codigo));
    }

    public static void main(String[] args) {
        System.out.println(buscarConductor("C-7").map(Conductor::nombre).orElse("Sin conductor"));
        // Provee un valor seguro cuando el código consultado no existe
        System.out.println(buscarConductor("C-9").map(Conductor::nombre).orElse("Sin conductor"));
    }
}
```

```salida
$ java Reparto.java
Carlos Rojas
Sin conductor
```

`map(Conductor::nombre)` saca el nombre si hay conductor; `orElse` da el texto por defecto si la caja está vacía. Ya no hay `NullPointerException`.

**Ejemplo 3 · orElseThrow cuando faltar es un error**

Para asignar un pedido, no tener conductor sí es un error. Cambia solo `main`.

`Reparto.java`

```java
import java.util.Map;
import java.util.Optional;

record Conductor(String codigo, String nombre) {}

public class Reparto {
    static Map<String, Conductor> conductores = Map.of("C-7", new Conductor("C-7", "Carlos Rojas"));

    static Optional<Conductor> buscarConductor(String codigo) { // Hace explícita en la firma la posible ausencia del conductor
        return Optional.ofNullable(conductores.get(codigo));
    }

    public static void main(String[] args) {
        Conductor conductor = buscarConductor("C-9")
                .orElseThrow(() -> new IllegalArgumentException("No existe el conductor C-9")); // Convierte la ausencia en error de negocio claro porque asignar requiere conductor
        System.out.println("P-104 asignado a " + conductor.nombre());
    }
}
```

```salida
$ java Reparto.java
Exception in thread "main" java.lang.IllegalArgumentException: No existe el conductor C-9
    at Reparto.lambda$main$0(Reparto.java:15)
    at java.base/java.util.Optional.orElseThrow(Optional.java:403)
    at Reparto.main(Reparto.java:15)
```

El error sale con un mensaje que dice qué faltó, en vez de un `NullPointerException` sin contexto.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `java Reparto.java`. Debes ver: `Carlos Rojas` y luego `Exception in thread "main" java.lang.NullPointerException: Cannot invoke "Conductor.nombre()"`.
2. Cambia por el ejemplo 2, con `Optional`, `map` y `orElse`, y ejecuta. Debes ver: `Carlos Rojas` y `Sin conductor`, sin ninguna excepción.
3. Cambia por el ejemplo 3, con `orElseThrow`, y ejecuta. Debes ver: `java.lang.IllegalArgumentException: No existe el conductor C-9`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «No devolver null: Optional», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sale `cannot find symbol: class Optional`, falta la línea `import java.util.Optional;` arriba del archivo → cópiala del ejemplo. Si en el paso 2 sigue la `NullPointerException`, el método devuelve el `get` del mapa sin envolverlo en `Optional.ofNullable(...)`.


### Tema 4: No pasar null: Objects.requireNonNull · Aplicación · 15 min

#### Explicación

En una notaría no te reciben un formulario con casillas obligatorias en blanco: te lo devuelven en la ventanilla, no un mes después. `Objects.requireNonNull(valor, "mensaje")` hace eso en Java: si el valor es `null`, lanza el error en ese mismo momento con tu mensaje. En un record se pone en el **constructor compacto**, el bloque `Entrega { ... }` que se ejecuta antes de guardar los campos.

En Reparto, una entrega creada sin dirección no falla al crearse, sino después, al imprimir la guía, lejos del origen del problema.

Se agrega `Objects.requireNonNull` al constructor compacto del record, para cada campo obligatorio.

#### Ejemplos

```animacion
cc04-no-pasar-null
```

**Ejemplo 1 · El null que falla lejos**

Se crea una entrega sin dirección. Crearla funciona; el error aparece después, al usar la dirección.

`Reparto.java`

```java
record Entrega(String pedido, String direccion) {}

public class Reparto {
    public static void main(String[] args) {
        Entrega entrega = new Entrega("P-104", null); // Permite construir un objeto inválido sin fallar al instante
        System.out.println("Creada: " + entrega);
        System.out.println(entrega.direccion().toUpperCase()); // El fallo explota lejos del punto donde nació el null
    }
}
```

```salida
$ java Reparto.java
Creada: Entrega[pedido=P-104, direccion=null]
Exception in thread "main" java.lang.NullPointerException: Cannot invoke "String.toUpperCase()" because the return value of "Entrega.direccion()" is null
    at Reparto.main(Reparto.java:7)
```

La traza señala la línea 7, pero el problema nació en la línea 5.

**Ejemplo 2 · Fallar al crear, con requireNonNull**

El constructor compacto del record revisa cada campo antes de guardarlo.

`Reparto.java`

```java
import java.util.Objects;

record Entrega(String pedido, String direccion) {
    Entrega {
        Objects.requireNonNull(pedido, "El pedido es obligatorio");
        Objects.requireNonNull(direccion, "La dirección es obligatoria"); // Garantiza la invariante en construcción (fail-fast) antes de guardar null
    }
}

public class Reparto {
    public static void main(String[] args) {
        Entrega entrega = new Entrega("P-104", null); // Falla de inmediato en el origen del dato inválido
        System.out.println("Creada: " + entrega);
        System.out.println(entrega.direccion().toUpperCase());
    }
}
```

```salida
$ java Reparto.java
Exception in thread "main" java.lang.NullPointerException: La dirección es obligatoria
    at java.base/java.util.Objects.requireNonNull(Objects.java:246)
    at Entrega.<init>(Reparto.java:6)
    at Reparto.main(Reparto.java:12)
```

Ahora la traza apunta al constructor (línea 6) y a la línea 12, donde se intentó crear la entrega. Y el mensaje es el tuyo.

**Ejemplo 3 · Con datos completos**

El mismo record; en `main` la entrega lleva dirección.

`Reparto.java`

```java
import java.util.Objects;

record Entrega(String pedido, String direccion) {
    // Constructor compacto: asegura que toda Entrega válida tenga campos obligatorios no nulos
    Entrega {
        Objects.requireNonNull(pedido, "El pedido es obligatorio");
        Objects.requireNonNull(direccion, "La dirección es obligatoria");
    }
}

public class Reparto {
    public static void main(String[] args) {
        Entrega entrega = new Entrega("P-104", "Calle 26 # 68-35");
        System.out.println("Creada: " + entrega);
        System.out.println(entrega.direccion().toUpperCase());
    }
}
```

```salida
$ java Reparto.java
Creada: Entrega[pedido=P-104, direccion=Calle 26 # 68-35]
CALLE 26 # 68-35
```

Una entrega que existe siempre está completa.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `java Reparto.java`. Debes ver: `Creada: Entrega[pedido=P-104, direccion=null]` y una `NullPointerException` que apunta a la línea 7, lejos de donde nació el problema.
2. Cambia por el ejemplo 2, con `requireNonNull` en el constructor del record, y ejecuta. Debes ver: `java.lang.NullPointerException: La dirección es obligatoria` y la línea `at Entrega.<init>(Reparto.java:6)`. La entrega ya no se alcanza a crear.
3. Cambia por el ejemplo 3, con la dirección completa, y ejecuta. Debes ver: `Creada: Entrega[pedido=P-104, direccion=Calle 26 # 68-35]` y `CALLE 26 # 68-35`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «No pasar null: Objects.requireNonNull», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si en el paso 2 sigue saliendo `Creada: ...direccion=null`, el constructor compacto no quedó dentro de las llaves del record → copia el record completo. Si sale `cannot find symbol: variable Objects`, falta `import java.util.Objects;`.


### Tema 5: try-with-resources · Aplicación · 15 min

#### Explicación

Algunas puertas se cierran solas al pasar: no importa si sales con prisa o tropiezas, quedan cerradas. Un **recurso** es algo que se abre y se debe cerrar, como un archivo o una conexión a la base de datos. **try-with-resources** (`try (Recurso r = ...) { }`) lo cierra solo al salir del bloque, haya error o no. Sirve con cualquier clase que implemente `AutoCloseable`.

En Reparto, si el registro de una ruta se abre y falla una anotación antes de `close()`, el registro queda abierto y lo que se escribió puede perderse.

Primero ves el recurso que queda abierto. Después lo abres dentro de los paréntesis del `try` y compruebas que se cierra aunque haya error.

#### Ejemplos

```animacion
cc04-try-with-resources
```

**Ejemplo 1 · El recurso que queda abierto**

`RegistroDeRuta` imprime cuándo se abre y cuándo se cierra. La segunda anotación está vacía y lanza una excepción antes de `close()`.

`Reparto.java`

```java
class RegistroDeRuta implements AutoCloseable {
    RegistroDeRuta() {
        System.out.println("Registro abierto");
    }

    void anotar(String texto) {
        if (texto.isBlank()) {
            throw new IllegalArgumentException("Anotación vacía"); // Rechaza entradas vacías y aborta la ejecución antes de cerrar manualmente
        }
        System.out.println("Anotado: " + texto);
    }

    @Override
    public void close() {
        System.out.println("Registro cerrado");
    }
}

public class Reparto {
    public static void main(String[] args) {
        RegistroDeRuta registro = new RegistroDeRuta();
        registro.anotar("Salida de bodega");
        registro.anotar(""); // Lanza excepción y salta el cierre manual de la línea siguiente
        registro.close(); // Nunca se alcanza cuando anotar falla; fuga de recurso
    }
}
```

```salida
$ java Reparto.java
Registro abierto
Anotado: Salida de bodega
Exception in thread "main" java.lang.IllegalArgumentException: Anotación vacía
    at RegistroDeRuta.anotar(Reparto.java:8)
    at Reparto.main(Reparto.java:23)
```

**Nombres que aparecen aquí por primera vez:**

- `@Override`: avisa al compilador que este método reemplaza uno heredado; si no coincide, da error.

Nunca salió «Registro cerrado»: la excepción saltó la línea 24.

**Ejemplo 2 · try-with-resources**

La clase `RegistroDeRuta` queda igual. En `main`, el registro se abre dentro de los paréntesis del `try`.

`Reparto.java`

```java
// Implementa AutoCloseable para que try-with-resources garantice el cierre automático
class RegistroDeRuta implements AutoCloseable {
    RegistroDeRuta() {
        System.out.println("Registro abierto");
    }

    void anotar(String texto) {
        if (texto.isBlank()) {
            throw new IllegalArgumentException("Anotación vacía");
        }
        System.out.println("Anotado: " + texto);
    }

    @Override
    public void close() {
        System.out.println("Registro cerrado");
    }
}

public class Reparto {
    public static void main(String[] args) {
        // Abre el recurso en try-with-resources para asegurar close() incluso si ocurre excepción
        try (RegistroDeRuta registro = new RegistroDeRuta()) {
            registro.anotar("Salida de bodega");
            registro.anotar("");
        } catch (IllegalArgumentException e) {
            System.out.println("Error: " + e.getMessage());
        }
    }
}
```

```salida
$ java Reparto.java
Registro abierto
Anotado: Salida de bodega
Registro cerrado
Error: Anotación vacía
```

Fíjate en el orden: primero «Registro cerrado» y después «Error». Java cierra el recurso antes de entrar al `catch`.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `java Reparto.java`. Debes ver: `Registro abierto`, `Anotado: Salida de bodega` y la excepción `Anotación vacía`, pero nunca `Registro cerrado`.
2. Cambia por el ejemplo 2, con try-with-resources, y ejecuta. Debes ver: `Registro abierto`, `Anotado: Salida de bodega`, `Registro cerrado` y `Error: Anotación vacía`, en ese orden. Que «cerrado» salga antes que «Error» es la prueba de que Java cerró el recurso.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «try-with-resources», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si en el paso 2 no sale `Registro cerrado`, el registro se creó dentro de las llaves del `try` y no dentro de sus paréntesis → debe ser `try (RegistroDeRuta registro = new RegistroDeRuta())`. Si el compilador se queja del `try`, falta `implements AutoCloseable` en la clase.


### Tema 6: Mensajes de error útiles · Aplicación · 10 min

#### Explicación

«Su trámite no se pudo hacer» no ayuda; «falta la firma en la página 2 del formulario 104» sí. Un **mensaje de error útil** responde tres cosas: qué se intentó, con qué datos y por qué no se pudo. Cuando atrapas un error técnico para lanzar uno con contexto, pasas el original como **causa** (el último argumento del constructor).

En Reparto, `IllegalStateException: Error` obliga a abrir el código y buscar qué pedido y qué conductor fallaron.

Se arma el mensaje con `formatted` y los datos del caso. Si envuelves otra excepción, la pasas como causa y la traza muestra las dos, unidas por `Caused by`.

#### Ejemplos

```animacion
cc04-mensajes
```

**Ejemplo 1 · Antes: «Error»**

`Reparto.java`

```java
public class Reparto {
    static final int MAXIMO_DE_ENTREGAS = 12;

    static void asignar(String pedido, String conductor, int entregasDelConductor) {
        if (entregasDelConductor >= MAXIMO_DE_ENTREGAS) {
            throw new IllegalStateException("Error"); // Mensaje genérico sin datos impide saber qué pedido o límite falló
        }
        System.out.println(pedido + " asignado a " + conductor);
    }

    public static void main(String[] args) {
        asignar("P-104", "C-7", 12);
    }
}
```

```salida
$ java Reparto.java
Exception in thread "main" java.lang.IllegalStateException: Error
    at Reparto.asignar(Reparto.java:6)
    at Reparto.main(Reparto.java:12)
```

¿Qué pedido? ¿Qué conductor? ¿Por qué? Hay que abrir el código.

**Ejemplo 2 · Después: qué, con qué datos y por qué**

Solo cambia la línea 6: el mensaje se arma con `formatted`, que reemplaza cada `%s` y `%d` por los datos, en orden.

`Reparto.java`

```java
public class Reparto {
    static final int MAXIMO_DE_ENTREGAS = 12;

    static void asignar(String pedido, String conductor, int entregasDelConductor) {
        if (entregasDelConductor >= MAXIMO_DE_ENTREGAS) {
            throw new IllegalStateException("No se puede asignar %s a %s: ya tiene %d entregas (máximo %d)"
                    .formatted(pedido, conductor, entregasDelConductor, MAXIMO_DE_ENTREGAS)); // Incluye acción, entidades afectadas y regla violada para diagnosticar sin leer código
        }
        System.out.println(pedido + " asignado a " + conductor);
    }

    public static void main(String[] args) {
        asignar("P-104", "C-7", 12);
    }
}
```

```salida
$ java Reparto.java
Exception in thread "main" java.lang.IllegalStateException: No se puede asignar P-104 a C-7: ya tiene 12 entregas (máximo 12)
    at Reparto.asignar(Reparto.java:7)
    at Reparto.main(Reparto.java:13)
```

**Ejemplo 3 · Envolver un error técnico con su causa**

`Long.parseLong("tres")` lanza `NumberFormatException`, que no dice de qué pedido viene. Se atrapa y se lanza otra con contexto, pasando `e` como causa.

`Reparto.java`

```java
public class Reparto {
    static long leerKilos(String pedido, String texto) {
        try {
            return Long.parseLong(texto);
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("El peso del pedido " + pedido + " no es un número: " + texto, e);
        }
    }

    public static void main(String[] args) {
        System.out.println(leerKilos("P-104", "tres"));
    }
}
```

```salida
$ java Reparto.java
Exception in thread "main" java.lang.IllegalArgumentException: El peso del pedido P-104 no es un número: tres
    at Reparto.leerKilos(Reparto.java:6)
    at Reparto.main(Reparto.java:11)
Caused by: java.lang.NumberFormatException: For input string: "tres"
    at java.base/java.lang.NumberFormatException.forInputString(NumberFormatException.java:67)
    at java.base/java.lang.Long.parseLong(Long.java:594)
    at java.base/java.lang.Long.parseLong(Long.java:698)
    at Reparto.leerKilos(Reparto.java:4)
    at Reparto.main(Reparto.java:11)
```

La traza muestra primero tu mensaje y, después de `Caused by`, el error original de Java.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `java Reparto.java`. Debes ver: `java.lang.IllegalStateException: Error`, un mensaje que no dice nada.
2. Cambia por el ejemplo 2 y ejecuta. Debes ver: `No se puede asignar P-104 a C-7: ya tiene 12 entregas (máximo 12)`.
3. Cambia por el ejemplo 3 y ejecuta. Debes ver: `El peso del pedido P-104 no es un número: tres` y, más abajo, `Caused by: java.lang.NumberFormatException: For input string: "tres"`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Mensajes de error útiles», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si en el paso 2 sale literalmente `%s` en el mensaje, falta llamar `.formatted(...)` con los datos → agrégalo al final del texto. Si en el paso 3 no aparece `Caused by`, al lanzar la excepción nueva no pasaste `e` como segundo argumento.


### Tema 7: El error más común: el catch vacío · Aplicación · 10 min

#### Explicación

Es como tapar con cinta el bombillo del tablero que dice «poco aceite»: la alarma desaparece, el problema sigue. Un **catch vacío** atrapa la excepción y no hace nada: el error desaparece y el programa sigue con datos equivocados.

En Reparto, si leer el peso «3,5» falla y el `catch` vacío devuelve 0, el envío se cobra como si no pesara nada y nadie se entera.

Primero ves el cobro equivocado. Después el arreglo: atrapar solo si sabes qué hacer; si no, lanzar una excepción con contexto que detenga el cobro.

#### Ejemplos

```animacion
cc04-catch-vacio
```

**Ejemplo 1 · El error: un catch vacío**

`leerKilos` recibe «3,5» (con coma), que no es un número entero. El `catch` no hace nada y el método devuelve 0.

`Reparto.java`

```java
public class Reparto {
    static long leerKilos(String texto) {
        try {
            return Long.parseLong(texto);
        } catch (NumberFormatException e) {
            // Antipatrón: silenciar la excepción oculta el formato inválido y continúa con 0 kg
        }
        return 0;
    }

    public static void main(String[] args) {
        long kilos = leerKilos("3,5");
        System.out.println("Tarifa: " + (5000 + kilos * 1200));
    }
}
```

```salida
$ java Reparto.java
Tarifa: 5000
```

Se cobraron 5000 pesos, como si el paquete no pesara nada, y no apareció ningún error.

**Ejemplo 2 · El arreglo: lanzar con contexto**

El `catch` lanza una excepción con un mensaje claro y la causa. El cobro equivocado nunca ocurre.

`Reparto.java`

```java
public class Reparto {
    static long leerKilos(String texto) {
        try {
            return Long.parseLong(texto);
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("El peso «" + texto + "» no es un número entero de kilos", e); // Detiene el flujo con causa explícita para evitar cobrar con peso cero
        }
    }

    public static void main(String[] args) {
        long kilos = leerKilos("3,5");
        System.out.println("Tarifa: " + (5000 + kilos * 1200));
    }
}
```

```salida
$ java Reparto.java
Exception in thread "main" java.lang.IllegalArgumentException: El peso «3,5» no es un número entero de kilos
    at Reparto.leerKilos(Reparto.java:6)
    at Reparto.main(Reparto.java:11)
Caused by: java.lang.NumberFormatException: For input string: "3,5"
    at java.base/java.lang.NumberFormatException.forInputString(NumberFormatException.java:67)
    at java.base/java.lang.Long.parseLong(Long.java:594)
    at java.base/java.lang.Long.parseLong(Long.java:698)
    at Reparto.leerKilos(Reparto.java:4)
    at Reparto.main(Reparto.java:11)
```

La línea «Tarifa» ya no sale. Para encontrar `catch` vacíos en tu proyecto, busca `catch (` en toda la carpeta (Ctrl+Shift+F) y revisa cada uno.

#### Comprueba que funciona

1. En tu editor busca `catch (` en toda la carpeta (Ctrl+Shift+F). Debes ver: la lista de todos los `catch` del proyecto, para revisar que ninguno quede vacío.

**Rompe y comprueba · 2 min:** en `Reparto.java`, cambia el `throw` del `catch` por `return 0;` y ejecuta. El error desaparece en silencio y sale `Tarifa: 5000`, un cobro sin el peso. Restaura el `throw`.

**Si no ves eso:** si en el ejemplo 2 todavía sale `Tarifa: 5000`, quedó un `return 0;` dentro del `catch` → reemplázalo por el `throw new IllegalArgumentException(...)` del ejemplo. Si no aparece `Caused by`, al lanzar no pasaste `e` como segundo argumento.


## Autoevaluación del capítulo

```practica
id: cc4-null
pregunta: En vez de devolver null cuando algo puede no existir, ¿qué conviene devolver?
texto: Optional
pista: Hace explícita la ausencia en la firma.
paso: Devolver null provoca NullPointerException y oculta el caso vacío.
paso: Optional<T> obliga a manejar la ausencia de forma visible.
```

```practica
id: cc4-catch
pregunta: ¿Cuál es el error más grave al manejar excepciones?
opciones:
- Lanzar una excepción propia
- [x] El catch vacío: atrapar el error y no hacer nada, ocultándolo
- Usar try-with-resources
- Poner un mensaje en la excepción
pista: Tragarse el error lo hace invisible.
paso: Un catch vacío oculta el fallo y deja el sistema en estado inconsistente.
paso: Hay que registrar, relanzar o manejar el error, nunca silenciarlo.
```
