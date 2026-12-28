# Módulo 5: Clases y principios SOLID

**Objetivo:** escribir clases pequeñas y cohesivas, modelar valores con records inmutables y aplicar los cinco principios SOLID (SRP, OCP, LSP, ISP y DIP) y la composición sobre herencia, viendo en cada uno el error real que evita en el código de Reparto.

**Vienes de:** [Módulo 4: Manejo de errores](/curso/clean-code/4).

**Sigues con:** [Módulo 6: Pruebas limpias con JUnit 5](/curso/clean-code/6).

**Para practicar:** en tu carpeta `reparto`, copia el código completo de cada ejemplo en `Reparto.java` (todas las clases del ejemplo van en ese mismo archivo) y ejecuta `java Reparto.java`. Debe salir lo mismo que en el bloque de salida. En los ejemplos de «antes» y «después», la salida es la misma: se reorganizó el código, no lo que hace.

## Aprende construyendo

### Tema 1: Clases pequeñas y cohesivas · Aplicación · 15 min

#### Explicación

En una caja de herramientas bien armada, cada compartimiento tiene cosas del mismo tipo: tornillos con tornillos, brocas con brocas. Una clase es **cohesiva** cuando sus métodos usan casi todos sus campos: todo en ella trata de lo mismo. Es **pequeña** cuando tiene pocas responsabilidades, no cuando tiene pocas líneas.

En Reparto, una clase `Pedido` que guarda los kilos del paquete y también la placa del conductor mezcla dos cosas: los métodos del pedido no tocan la placa, y los del conductor no tocan los kilos.

Se mira qué campos usa cada método. Los que andan juntos se van a su propia clase (`Conductor`), y la clase original se queda con lo suyo.

#### Ejemplos

```animacion
cc05-cohesion
```

**Ejemplo 1 · Antes: una clase con dos temas**

`Pedido` guarda datos del paquete y del conductor. `describir` usa solo los del paquete; `describirConductor`, solo los del conductor.

`Reparto.java`

```java
// Antipatrón: mezcla datos del paquete y del conductor en una sola clase
class Pedido {
    String codigo;
    long kilos;
    String nombreDelConductor;
    String placa;

    Pedido(String codigo, long kilos, String nombreDelConductor, String placa) {
        this.codigo = codigo;
        this.kilos = kilos;
        this.nombreDelConductor = nombreDelConductor;
        this.placa = placa;
    }

    // Solo usa los campos del paquete (codigo y kilos)
    String describir() {
        return codigo + ": " + (5000 + kilos * 1200);
    }

    // Solo usa los campos del conductor: baja cohesión al convivir en Pedido
    String describirConductor() {
        return "Lo lleva " + nombreDelConductor + " (" + placa + ")";
    }
}

public class Reparto {
    public static void main(String[] args) {
        Pedido pedido = new Pedido("P-104", 3, "Carlos Rojas", "KLM-123");
        System.out.println(pedido.describir());
        System.out.println(pedido.describirConductor());
    }
}
```

```salida
$ java Reparto.java
P-104: 8600
Lo lleva Carlos Rojas (KLM-123)
```

**Ejemplo 2 · Después: cada clase con lo suyo**

Los datos del conductor y su método se van a `Conductor`. `Pedido` tiene un conductor.

`Reparto.java`

```java
// Clase cohesiva: agrupa únicamente los datos y el comportamiento del conductor
class Conductor {
    String nombre;
    String placa;

    Conductor(String nombre, String placa) {
        this.nombre = nombre;
        this.placa = placa;
    }

    String describir() {
        return "Lo lleva " + nombre + " (" + placa + ")";
    }
}

// Clase cohesiva: conserva solo los datos del pedido y delega el detalle del conductor
class Pedido {
    String codigo;
    long kilos;
    Conductor conductor;

    Pedido(String codigo, long kilos, Conductor conductor) {
        this.codigo = codigo;
        this.kilos = kilos;
        this.conductor = conductor;
    }

    String describir() {
        return codigo + ": " + (5000 + kilos * 1200);
    }
}

public class Reparto {
    public static void main(String[] args) {
        Pedido pedido = new Pedido("P-104", 3, new Conductor("Carlos Rojas", "KLM-123"));
        System.out.println(pedido.describir());
        System.out.println(pedido.conductor.describir());
    }
}
```

```salida
$ java Reparto.java
P-104: 8600
Lo lleva Carlos Rojas (KLM-123)
```

Misma salida. Ahora cada método de cada clase usa todos los campos de su clase.

#### Comprueba que funciona

1. Guarda el ejemplo 1 (todas las clases van en el mismo `Reparto.java`) y ejecuta `java Reparto.java`. Debes ver: `P-104: 8600` y `Lo lleva Carlos Rojas (KLM-123)`.
2. Cambia por el ejemplo 2, con la clase `Conductor` aparte, y ejecuta. Debes ver: las mismas dos líneas. Separar la clase no cambió el resultado, solo dónde vive cada dato.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Clases pequeñas y cohesivas», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sale `cannot find symbol` con `describirConductor`, el `main` del paso 2 todavía llama al método viejo → debe ser `pedido.conductor.describir()`. Si sale `NullPointerException`, el `Pedido` se creó sin pasarle el `Conductor`.


### Tema 2: Records y objetos de valor inmutables · Aplicación · 20 min

#### Explicación

Un billete de 5000 pesos no se convierte en uno de 9000 si le sumas otro: tienes dos billetes y una cantidad nueva. Un **objeto de valor** (value object) representa un valor del negocio, como una cantidad de dinero: dos con los mismos datos son iguales y no cambian nunca. En Java se modela con un **record**, que es **inmutable** (sus campos no se pueden cambiar) y compara por valor con `equals`.

En Reparto, si `Dinero` fuera una clase con un campo que se puede cambiar, sumar el recargo express a una tarifa podría cambiar sin querer la tarifa base.

Se escribe `Dinero` como record, `sumar` devuelve un `Dinero` nuevo, y el constructor compacto impide que nazca un valor negativo.

#### Ejemplos

```animacion
cc05-records
```

**Ejemplo 1 · El problema: un valor que cambia**

`Dinero` es una clase con un campo que se puede cambiar. `conExpress` y `base` apuntan al mismo objeto.

`Reparto.java`

```java
// Antipatrón: objeto de valor mutable que corrompe referencias compartidas
class Dinero {
    long pesos;

    Dinero(long pesos) {
        this.pesos = pesos;
    }

    // Muta el estado interno y retorna 'this': altera el monto original por efecto secundario
    Dinero sumar(long otros) {
        pesos += otros;
        return this;
    }
}

public class Reparto {
    public static void main(String[] args) {
        Dinero base = new Dinero(5000);
        Dinero conExpress = base.sumar(4000);
        System.out.println("Base: " + base.pesos);
        System.out.println("Con express: " + conExpress.pesos);
    }
}
```

```salida
$ java Reparto.java
Base: 9000
Con express: 9000
```

La base debía seguir en 5000, pero sumarle al express también la cambió.

**Ejemplo 2 · Un record inmutable**

`Dinero` pasa a record. `sumar` devuelve un `Dinero` nuevo y no toca el original.

`Reparto.java`

```java
// Record inmutable: garantiza igualdad por valor y prohíbe mutar la instancia original
record Dinero(long pesos) {
    // Devuelve una nueva instancia para mantener intacto el valor base
    Dinero sumar(Dinero otro) {
        return new Dinero(pesos + otro.pesos);
    }
}

public class Reparto {
    public static void main(String[] args) {
        Dinero base = new Dinero(5000);
        Dinero conExpress = base.sumar(new Dinero(4000));
        System.out.println("Base: " + base.pesos());
        System.out.println("Con express: " + conExpress.pesos());
        System.out.println(conExpress.equals(new Dinero(9000)));
    }
}
```

```salida
$ java Reparto.java
Base: 5000
Con express: 9000
true
```

La base sigue en 5000. La última línea da `true`: dos `Dinero` con los mismos pesos son iguales, porque el record compara por valor.

**Ejemplo 3 · Un valor inválido no puede nacer**

Se agrega un constructor compacto que rechaza los pesos negativos.

`Reparto.java`

```java
record Dinero(long pesos) {
    Dinero { // Constructor compacto: protege la invariante impidiendo montos negativos al instanciar
        if (pesos < 0) {
            throw new IllegalArgumentException("El dinero no puede ser negativo: " + pesos);
        }
    }

    Dinero sumar(Dinero otro) {
        return new Dinero(pesos + otro.pesos);
    }
}

public class Reparto {
    public static void main(String[] args) {
        System.out.println(new Dinero(5000));
        System.out.println(new Dinero(-400));
    }
}
```

```salida
$ java Reparto.java
Dinero[pesos=5000]
Exception in thread "main" java.lang.IllegalArgumentException: El dinero no puede ser negativo: -400
    at Dinero.<init>(Reparto.java:4)
    at Reparto.main(Reparto.java:16)
```

El primero se crea y se imprime con el `toString` que Java le hace al record. El segundo ni siquiera llega a existir.

#### Comprueba que funciona

1. Guarda el ejemplo 1 (`Dinero` como clase con campo cambiable) y ejecuta `java Reparto.java`. Debes ver: `Base: 9000` y `Con express: 9000`. La base se dañó.
2. Cambia por el ejemplo 2, con `Dinero` como record, y ejecuta. Debes ver: `Base: 5000`, `Con express: 9000` y `true`.
3. Cambia por el ejemplo 3, con el constructor compacto, y ejecuta. Debes ver: `Dinero[pesos=5000]` y luego `java.lang.IllegalArgumentException: El dinero no puede ser negativo: -400`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Records y objetos de valor inmutables», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si en el paso 2 sale `cannot find symbol: variable pesos`, escribiste `base.pesos` sin paréntesis → en un record se lee `base.pesos()`. Si en el paso 3 no sale la excepción, el `if` del constructor compacto compara al revés (debe ser `pesos < 0`).


### Tema 3: Principio de responsabilidad única (SRP) · Aplicación · 20 min

#### Explicación

En un restaurante, el cocinero responde por la comida y el cajero por la cuenta. Si el chef cambia la receta, la caja no debería dañarse. El **principio de responsabilidad única** (SRP, Single Responsibility Principle) dice que una clase debe tener **un solo motivo para cambiar**: responder a un solo grupo de personas del negocio.

En Reparto, la tarifa la decide el área comercial, la guía la diseña operaciones y el guardado es de sistemas. Si las tres cosas viven en la clase `Envio`, un cambio de comercial puede dañar la guía.

Se separa cada responsabilidad en su clase (`CalculadoraDeTarifa`, `ImpresoraDeGuias`, `RepositorioDeEnvios`) y `Envio` queda como un record con sus datos.

#### Ejemplos

```animacion
cc05-srp
```

**Ejemplo 1 · Antes: una clase con tres jefes**

`Envio` calcula la tarifa (comercial), arma la guía (operaciones) y prepara el guardado (sistemas).

`Reparto.java`

```java
// Viola SRP: combina reglas comerciales, formato de impresión y persistencia SQL
class Envio {
    String codigo;
    long kilos;

    Envio(String codigo, long kilos) {
        this.codigo = codigo;
        this.kilos = kilos;
    }

    // Motivo de cambio 1: reglas de tarifa del área comercial
    long calcularTarifa() {
        return 5000 + kilos * 1200;
    }

    // Motivo de cambio 2: formato de guía del equipo de operaciones
    String armarGuia() {
        return "GUÍA " + codigo + " | " + kilos + " kg | $" + calcularTarifa();
    }

    // Motivo de cambio 3: esquema de base de datos del equipo de sistemas
    String armarSqlDeGuardado() {
        return "INSERT INTO envios VALUES ('" + codigo + "', " + kilos + ")";
    }
}

public class Reparto {
    public static void main(String[] args) {
        Envio envio = new Envio("P-104", 3);
        System.out.println(envio.armarGuia());
        System.out.println(envio.armarSqlDeGuardado());
    }
}
```

```salida
$ java Reparto.java
GUÍA P-104 | 3 kg | $8600
INSERT INTO envios VALUES ('P-104', 3)
```

**Ejemplo 2 · Después: una clase por responsabilidad**

`Envio` queda como record con sus datos, y cada responsabilidad va a su clase.

`Reparto.java`

```java
// Estructura pura de datos sin lógica acoplada de presentación ni SQL
record Envio(String codigo, long kilos) {}

// SRP: única responsabilidad de aplicar las reglas comerciales de cobro
class CalculadoraDeTarifa {
    long calcular(Envio envio) {
        return 5000 + envio.kilos() * 1200;
    }
}

// SRP: única responsabilidad de formatear la guía física para operaciones
class ImpresoraDeGuias {
    String armar(Envio envio, long tarifa) {
        return "GUÍA " + envio.codigo() + " | " + envio.kilos() + " kg | $" + tarifa;
    }
}

// SRP: única responsabilidad de construir la persistencia en base de datos
class RepositorioDeEnvios {
    String armarSqlDeGuardado(Envio envio) {
        return "INSERT INTO envios VALUES ('" + envio.codigo() + "', " + envio.kilos() + ")";
    }
}

public class Reparto {
    public static void main(String[] args) {
        Envio envio = new Envio("P-104", 3);
        long tarifa = new CalculadoraDeTarifa().calcular(envio);
        System.out.println(new ImpresoraDeGuias().armar(envio, tarifa));
        System.out.println(new RepositorioDeEnvios().armarSqlDeGuardado(envio));
    }
}
```

```salida
$ java Reparto.java
GUÍA P-104 | 3 kg | $8600
INSERT INTO envios VALUES ('P-104', 3)
```

Misma salida. Si comercial sube el kilo, solo se toca `CalculadoraDeTarifa`; la guía y el guardado no se abren.

#### Comprueba que funciona

1. Guarda el ejemplo 1 (la clase `Envio` con tres responsabilidades) y ejecuta `java Reparto.java`. Debes ver: `GUÍA P-104 | 3 kg | $8600` y `INSERT INTO envios VALUES ('P-104', 3)`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Principio de responsabilidad única (SRP)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si la guía sale con `$0` o sin tarifa, en el `main` no se calculó la tarifa antes de pasarla a `ImpresoraDeGuias` → copia el `main` del ejemplo 2. Si sale `envio.codigo` como error, en el record se lee `envio.codigo()` con paréntesis.

### Tema 4: Principio abierto/cerrado (OCP) · Aplicación · 20 min

#### Explicación

Un multitoma tiene espacios para conectar aparatos nuevos sin abrir la pared ni tocar los cables. El **principio abierto/cerrado** (OCP, Open/Closed Principle) dice que el código debe estar **abierto a extenderse y cerrado a modificarse**: agregar un comportamiento nuevo no debería obligar a editar código que ya funciona.

En Reparto, si cada modalidad de envío (normal, express) es un caso de un `switch`, agregar «mismo día» obliga a abrir y editar ese método, con el riesgo de dañar las modalidades que ya funcionaban.

Se crea una **interfaz** `Modalidad`, cada modalidad es una clase que la implementa y sabe su recargo, y `calcularTarifa` solo le pregunta. Una modalidad nueva es una clase nueva.

#### Ejemplos

```animacion
cc05-ocp
```

**Ejemplo 1 · Antes: un switch que hay que abrir**

`Reparto.java`

```java
public class Reparto {
    static long calcularTarifa(long kilos, String modalidad) { // Viola OCP: agregar una nueva modalidad obliga a editar este switch ya probado
        long recargo = switch (modalidad) {
            case "NORMAL" -> 0;
            case "EXPRESS" -> 4000;
            default -> throw new IllegalArgumentException("Modalidad desconocida: " + modalidad);
        };
        return 5000 + kilos * 1200 + recargo;
    }

    public static void main(String[] args) {
        System.out.println(calcularTarifa(3, "NORMAL"));
        System.out.println(calcularTarifa(3, "EXPRESS"));
        System.out.println(calcularTarifa(3, "MISMO_DIA"));
    }
}
```

```salida
$ java Reparto.java
8600
12600
Exception in thread "main" java.lang.IllegalArgumentException: Modalidad desconocida: MISMO_DIA
    at Reparto.calcularTarifa(Reparto.java:6)
    at Reparto.main(Reparto.java:14)
```

Para que `MISMO_DIA` funcione habría que editar `calcularTarifa`, que ya funcionaba.

**Ejemplo 2 · Una interfaz y una clase por modalidad**

`calcularTarifa` ya no tiene `switch`: le pregunta el recargo a la modalidad.

`Reparto.java`

```java
// Contrato abierto a extensión: cualquier nueva modalidad implementa su propio recargo
interface Modalidad {
    long recargo();
}

class Normal implements Modalidad {
    public long recargo() {
        return 0;
    }
}

class Express implements Modalidad {
    public long recargo() {
        return 4000;
    }
}

public class Reparto {
    // Cerrado a modificación: no usa condicionales ni conoce las implementaciones concretas
    static long calcularTarifa(long kilos, Modalidad modalidad) {
        return 5000 + kilos * 1200 + modalidad.recargo();
    }

    public static void main(String[] args) {
        System.out.println(calcularTarifa(3, new Normal()));
        System.out.println(calcularTarifa(3, new Express()));
    }
}
```

```salida
$ java Reparto.java
8600
12600
```

**Ejemplo 3 · Extender sin modificar**

Se agrega la clase `MismoDia` (líneas 17 a 21) y una línea en `main`. `calcularTarifa` no se toca.

`Reparto.java`

```java
// Contrato estable que permite añadir variantes sin editar la lógica de cálculo
interface Modalidad {
    long recargo();
}

class Normal implements Modalidad {
    public long recargo() {
        return 0;
    }
}

class Express implements Modalidad {
    public long recargo() {
        return 4000;
    }
}

// Extensión limpia bajo OCP: nueva clase sin tocar Normal, Express ni calcularTarifa
class MismoDia implements Modalidad {
    public long recargo() {
        return 9000;
    }
}

public class Reparto {
    static long calcularTarifa(long kilos, Modalidad modalidad) {
        return 5000 + kilos * 1200 + modalidad.recargo();
    }

    public static void main(String[] args) {
        System.out.println(calcularTarifa(3, new Normal()));
        System.out.println(calcularTarifa(3, new Express()));
        System.out.println(calcularTarifa(3, new MismoDia()));
    }
}
```

```salida
$ java Reparto.java
8600
12600
17600
```

Las dos primeras líneas no cambiaron; la nueva modalidad da 8600 + 9000 = 17600.

#### Comprueba que funciona

1. Guarda el ejemplo 1 (con el `switch`) y ejecuta `java Reparto.java`. Debes ver: `8600`, `12600` y la excepción `Modalidad desconocida: MISMO_DIA`.
2. Cambia por el ejemplo 2, con la interfaz `Modalidad`, y ejecuta. Debes ver: `8600` y `12600`.
3. Cambia por el ejemplo 3, que solo agrega la clase `MismoDia` y una línea en `main`, y ejecuta. Debes ver: `8600`, `12600` y `17600`. Las dos primeras no cambiaron y `calcularTarifa` no se tocó.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Principio abierto/cerrado (OCP)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si en el paso 3 el compilador dice que `MismoDia` no es abstracta y no sobrescribe un método, el nombre del método no coincide con el de la interfaz → cópialo igual que en `Express`. Si sale `17600` pero cambió otra línea, editaste `calcularTarifa` y no hacía falta.


### Tema 5: Principio de sustitución de Liskov (LSP) · Integración · 20 min

#### Explicación

Si contratas a un conductor reemplazo, esperas que maneje como el titular; si al subirse dice «yo no manejo carros», el reemplazo no sirvió. El **principio de sustitución de Liskov** (LSP, Liskov Substitution Principle) dice que una subclase debe poder usarse donde se usa su clase padre sin romper nada.

En Reparto, si `Bicicleta` hereda de `Vehiculo` pero lanza una excepción al cargar 40 kilos, el método `despachar`, que funcionaba con cualquier `Vehiculo`, se rompe. La señal típica es una subclase que lanza `UnsupportedOperationException`.

Se hace explícito el contrato del padre (todo vehículo dice su capacidad) y quien lo usa pregunta antes, de modo que cualquier vehículo reemplace a otro sin sorpresas.

#### Ejemplos

```animacion
cc05-lsp
```

**Ejemplo 1 · El error: una subclase que no cumple**

`despachar` funciona con cualquier `Vehiculo`… hasta que le pasan una `Bicicleta`.

`Reparto.java`

```java
class Vehiculo { // Clase base cuyo contrato implícito promete poder cargar cualquier peso pasado
    void cargar(long kilos) {
        System.out.println("Cargados " + kilos + " kg");
    }
}

class Bicicleta extends Vehiculo { // Viola LSP: endurece las precondiciones del padre lanzando una excepción inesperada
    @Override
    void cargar(long kilos) {
        if (kilos > 15) {
            throw new UnsupportedOperationException("Una bicicleta no carga " + kilos + " kg");
        }
        System.out.println("Cargados " + kilos + " kg en bicicleta");
    }
}

public class Reparto {
    static void despachar(Vehiculo vehiculo) {
        vehiculo.cargar(40);
    }

    public static void main(String[] args) {
        despachar(new Vehiculo());
        despachar(new Bicicleta());
    }
}
```

```salida
$ java Reparto.java
Cargados 40 kg
Exception in thread "main" java.lang.UnsupportedOperationException: Una bicicleta no carga 40 kg
    at Bicicleta.cargar(Reparto.java:11)
    at Reparto.despachar(Reparto.java:19)
    at Reparto.main(Reparto.java:24)
```

`Bicicleta` no se puede usar donde se usa `Vehiculo`: rompe lo que el padre prometía.

**Ejemplo 2 · El arreglo: un contrato explícito**

Todo vehículo dice su capacidad, y `despachar` pregunta antes de cargar. Ningún vehículo lanza excepciones por sorpresa.

`Reparto.java`

```java
// Contrato LSP explícito: todo vehículo declara su límite antes de intentar cargarlo
interface Vehiculo {
    String nombre();

    long capacidadEnKilos();
}

record Camioneta() implements Vehiculo {
    public String nombre() {
        return "Camioneta";
    }

    public long capacidadEnKilos() {
        return 800;
    }
}

record Bicicleta() implements Vehiculo {
    public String nombre() {
        return "Bicicleta";
    }

    public long capacidadEnKilos() {
        return 15;
    }
}

public class Reparto {
    // Sustituible sin excepciones sorpresa porque verifica la capacidad declarada en la interfaz
    static void despachar(Vehiculo vehiculo, long kilos) {
        if (kilos > vehiculo.capacidadEnKilos()) {
            System.out.println(vehiculo.nombre() + " no puede: su máximo es " + vehiculo.capacidadEnKilos() + " kg");
            return;
        }
        System.out.println(vehiculo.nombre() + " lleva " + kilos + " kg");
    }

    public static void main(String[] args) {
        despachar(new Camioneta(), 40);
        despachar(new Bicicleta(), 40);
        despachar(new Bicicleta(), 5);
    }
}
```

```salida
$ java Reparto.java
Camioneta lleva 40 kg
Bicicleta no puede: su máximo es 15 kg
Bicicleta lleva 5 kg
```

Cualquier `Vehiculo` funciona en `despachar` y el programa termina sin excepciones.

#### Comprueba que funciona

1. Guarda el ejemplo 1 (`Bicicleta extends Vehiculo`) y ejecuta `java Reparto.java`. Debes ver: `Cargados 40 kg` y luego `java.lang.UnsupportedOperationException: Una bicicleta no carga 40 kg`.
2. Cambia por el ejemplo 2, con la interfaz que declara la capacidad, y ejecuta. Debes ver: `Camioneta lleva 40 kg`, `Bicicleta no puede: su máximo es 15 kg` y `Bicicleta lleva 5 kg`, sin ninguna excepción.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Principio de sustitución de Liskov (LSP)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si en el paso 2 el compilador dice que `Bicicleta` no implementa un método, al record le falta `capacidadEnKilos()` o `nombre()` → copia los dos métodos. Si la bicicleta acepta los 40 kg, el `if` de `despachar` compara al revés: debe rechazar cuando `kilos` es mayor que la capacidad.


### Tema 6: Principio de segregación de interfaces (ISP) · Integración · 15 min

#### Explicación

Un formulario que le pide a todo el mundo «número de licencia de conducción», aunque solo vengas a recoger un paquete, te obliga a inventar algo. El **principio de segregación de interfaces** (ISP, Interface Segregation Principle) dice que ninguna clase debe verse obligada a implementar métodos que no usa.

En Reparto, una interfaz `Transporte` con `cargar` y `tanquear` obliga a `Bicicleta` a implementar `tanquear`, y lo hace lanzando una excepción. Quien recorre todos los transportes para tanquearlos se estrella.

Se parte la interfaz grande en dos pequeñas (`Transporte` y `Motorizado`). Cada clase implementa solo las que de verdad cumple; una clase puede implementar varias.

#### Ejemplos

```animacion
cc05-isp
```

**Ejemplo 1 · El error: una interfaz que pide de más**

`Transporte` obliga a todos a tanquear. `Bicicleta` lo «implementa» lanzando una excepción.

`Reparto.java`

```java
import java.util.List;

interface Transporte { // Viola ISP: interfaz obesa que mezcla transporte de carga con uso de combustible
    void cargar(String pedido);

    void tanquear();
}

class Moto implements Transporte {
    public void cargar(String pedido) {
        System.out.println("Moto lleva " + pedido);
    }

    public void tanquear() {
        System.out.println("Moto tanqueada");
    }
}

class Bicicleta implements Transporte {
    public void cargar(String pedido) {
        System.out.println("Bicicleta lleva " + pedido);
    }

    public void tanquear() { // Implementación forzada sin sentido real para una bicicleta
        throw new UnsupportedOperationException("Una bicicleta no se tanquea");
    }
}

public class Reparto {
    public static void main(String[] args) {
        for (Transporte transporte : List.of(new Moto(), new Bicicleta())) {
            transporte.cargar("P-104");
            transporte.tanquear();
        }
    }
}
```

```salida
$ java Reparto.java
Moto lleva P-104
Moto tanqueada
Bicicleta lleva P-104
Exception in thread "main" java.lang.UnsupportedOperationException: Una bicicleta no se tanquea
    at Bicicleta.tanquear(Reparto.java:25)
    at Reparto.main(Reparto.java:33)
```

**Ejemplo 2 · El arreglo: dos interfaces pequeñas**

`Motorizado` tiene solo `tanquear`. `Moto` implementa las dos; `Bicicleta`, solo `Transporte`.

`Reparto.java`

```java
import java.util.List;

// ISP: contrato mínimo común a todo vehículo de reparto
interface Transporte {
    void cargar(String pedido);
}

// ISP: capacidad segregada exclusiva para vehículos con motor
interface Motorizado {
    void tanquear();
}

// Moto cumple ambos roles sin imponer métodos a quien no los tiene
class Moto implements Transporte, Motorizado {
    public void cargar(String pedido) {
        System.out.println("Moto lleva " + pedido);
    }

    public void tanquear() {
        System.out.println("Moto tanqueada");
    }
}

// Bicicleta implementa solo lo que realmente soporta
class Bicicleta implements Transporte {
    public void cargar(String pedido) {
        System.out.println("Bicicleta lleva " + pedido);
    }
}

public class Reparto {
    public static void main(String[] args) {
        Moto moto = new Moto();
        List<Transporte> transportes = List.of(moto, new Bicicleta());
        List<Motorizado> motorizados = List.of(moto);
        for (Transporte transporte : transportes) {
            transporte.cargar("P-104");
        }
        for (Motorizado motorizado : motorizados) {
            motorizado.tanquear();
        }
    }
}
```

```salida
$ java Reparto.java
Moto lleva P-104
Bicicleta lleva P-104
Moto tanqueada
```

Ya no hay métodos falsos: solo se tanquea lo que sí es motorizado.

#### Comprueba que funciona

1. Guarda el ejemplo 1 (la interfaz `Transporte` con `tanquear`) y ejecuta `java Reparto.java`. Debes ver: tres líneas normales y luego `java.lang.UnsupportedOperationException: Una bicicleta no se tanquea`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Principio de segregación de interfaces (ISP)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el compilador dice que `Bicicleta` debe implementar `tanquear()`, sigue escrito `implements Transporte, Motorizado` en la bicicleta → déjale solo `Transporte`. Si dice que no encuentra `tanquear` en un `Transporte`, en el `main` se llama `tanquear` sobre una variable de tipo `Transporte`: declárala como `Moto` o `Motorizado`.

### Tema 7: Principio de inversión de dependencias (DIP) · Integración · 20 min

#### Explicación

Una lámpara no viene soldada a la pared: tiene un enchufe y la conectas a cualquier toma. El **principio de inversión de dependencias** (DIP, Dependency Inversion Principle) dice que las reglas del negocio no deben depender de detalles técnicos (SMS, base de datos), sino de **interfaces**. Pasarle la implementación desde afuera, por el constructor, se llama **inyección de dependencias**.

En Reparto, si `ServicioDeEntregas` crea por dentro un `NotificadorSms`, cambiar a WhatsApp obliga a editar la regla del negocio, y probarla manda SMS reales.

Se crea la interfaz `Notificador`, el servicio la recibe por su constructor y `main` le pasa la implementación. Para probar, se pasa una falsa.

#### Ejemplos

```animacion
cc05-dip
```

**Ejemplo 1 · Antes: la regla crea su detalle técnico**

`ServicioDeEntregas` crea por dentro un `NotificadorSms`.

`Reparto.java`

```java
class NotificadorSms {
    void enviar(String mensaje) {
        System.out.println("SMS: " + mensaje);
    }
}

class ServicioDeEntregas {
    // Viola DIP: la regla de negocio instancia directamente un detalle técnico concreto
    private final NotificadorSms notificador = new NotificadorSms();

    void entregar(String pedido) {
        notificador.enviar("Tu pedido " + pedido + " fue entregado");
    }
}

public class Reparto {
    public static void main(String[] args) {
        new ServicioDeEntregas().entregar("P-104");
    }
}
```

```salida
$ java Reparto.java
SMS: Tu pedido P-104 fue entregado
```

**Ejemplo 2 · Después: depender de una interfaz**

`Notificador` es una interfaz. El servicio la recibe por el constructor y `main` decide cuál usar.

`Reparto.java`

```java
// Abstracción (DIP): el negocio define qué necesita sin acoplarse al canal de envío
interface Notificador {
    void enviar(String mensaje);
}

class NotificadorSms implements Notificador {
    public void enviar(String mensaje) {
        System.out.println("SMS: " + mensaje);
    }
}

class NotificadorWhatsApp implements Notificador {
    public void enviar(String mensaje) {
        System.out.println("WhatsApp: " + mensaje);
    }
}

class ServicioDeEntregas {
    private final Notificador notificador;

    // Inyección por constructor: el exterior decide qué implementación concreta usar
    ServicioDeEntregas(Notificador notificador) {
        this.notificador = notificador;
    }

    void entregar(String pedido) {
        notificador.enviar("Tu pedido " + pedido + " fue entregado");
    }
}

public class Reparto {
    public static void main(String[] args) {
        new ServicioDeEntregas(new NotificadorSms()).entregar("P-104");
        new ServicioDeEntregas(new NotificadorWhatsApp()).entregar("P-105");
    }
}
```

```salida
$ java Reparto.java
SMS: Tu pedido P-104 fue entregado
WhatsApp: Tu pedido P-105 fue entregado
```

Pasar a WhatsApp fue escribir otra clase; `ServicioDeEntregas` no cambió ni una línea.

**Ejemplo 3 · Un notificador falso para probar**

Para revisar la regla sin mandar mensajes reales, se pasa un notificador que solo guarda los mensajes en una lista. `ServicioDeEntregas` es el mismo del ejemplo 2.

`Reparto.java`

```java
import java.util.ArrayList;
import java.util.List;

interface Notificador {
    void enviar(String mensaje);
}

// Doble de prueba en memoria (Fake): evita envíos reales al verificar el servicio
class NotificadorFalso implements Notificador {
    final List<String> mensajes = new ArrayList<>();

    public void enviar(String mensaje) {
        mensajes.add(mensaje);
    }
}

class ServicioDeEntregas {
    private final Notificador notificador;

    // Recibe la abstracción para poder probar la regla de entrega de forma aislada
    ServicioDeEntregas(Notificador notificador) {
        this.notificador = notificador;
    }

    void entregar(String pedido) {
        notificador.enviar("Tu pedido " + pedido + " fue entregado");
    }
}

public class Reparto {
    public static void main(String[] args) {
        NotificadorFalso falso = new NotificadorFalso();
        new ServicioDeEntregas(falso).entregar("P-104");
        System.out.println("Mensajes guardados: " + falso.mensajes);
    }
}
```

```salida
$ java Reparto.java
Mensajes guardados: [Tu pedido P-104 fue entregado]
```

No salió ningún «SMS:»; el mensaje quedó guardado para revisarlo. Así se prueban los servicios en el capítulo 6.

#### Comprueba que funciona

1. Guarda el ejemplo 1 y ejecuta `java Reparto.java`. Debes ver: `SMS: Tu pedido P-104 fue entregado`.
2. Cambia por el ejemplo 2, con la interfaz `Notificador`, y ejecuta. Debes ver: `SMS: Tu pedido P-104 fue entregado` y `WhatsApp: Tu pedido P-105 fue entregado`.
3. Cambia por el ejemplo 3, con `NotificadorFalso`, y ejecuta. Debes ver: `Mensajes guardados: [Tu pedido P-104 fue entregado]` y ninguna línea que empiece con `SMS:`. Esa es la prueba de que el servicio ya no depende del SMS.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Principio de inversión de dependencias (DIP)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si en el paso 3 aparece `SMS:`, en el `main` le pasaste al servicio un `NotificadorSms` en vez del falso → crea el servicio con `falso`. Si la lista sale vacía (`[]`), el `main` no llamó a `entregar` antes de imprimir.


### Tema 8: Composición sobre herencia · Integración · 20 min

#### Explicación

Un computador de escritorio se arma con piezas: si quieres más memoria, agregas una tarjeta, no compras otro computador. **Herencia** (`extends`) dice «es un»: un `EnvioExpress` es un `Envio`. **Composición** dice «tiene un»: un envío tiene una lista de recargos. **Composición sobre herencia** significa preferir armar con piezas.

En Reparto, con herencia, «express y refrigerado a la vez» pide otra subclase, con los montos repetidos. Cada combinación nueva es otra clase.

Se cambia cada subclase por una pieza (un `Recargo`), y el envío recibe la lista de recargos que necesite. Cualquier combinación se arma sin clases nuevas.

#### Ejemplos

```animacion
cc05-composicion
```

**Ejemplo 1 · Antes: una subclase por combinación**

`EnvioExpressRefrigerado` repite los 4000 del express y los 6000 del refrigerado.

`Reparto.java`

<details>
<summary>Red de seguridad: ver código completo (50 líneas)</summary>

```java
class Envio {
    long kilos;

    Envio(long kilos) {
        this.kilos = kilos;
    }

    long tarifa() {
        return 5000 + kilos * 1200;
    }
}

class EnvioExpress extends Envio {
    EnvioExpress(long kilos) {
        super(kilos);
    }

    long tarifa() {
        return super.tarifa() + 4000;
    }
}

class EnvioRefrigerado extends Envio {
    EnvioRefrigerado(long kilos) {
        super(kilos);
    }

    long tarifa() {
        return super.tarifa() + 6000;
    }
}

// Explosión combinatoria por herencia: cada cruce de recargos exige duplicar valores en otra subclase
class EnvioExpressRefrigerado extends Envio {
    EnvioExpressRefrigerado(long kilos) {
        super(kilos);
    }

    long tarifa() {
        return super.tarifa() + 4000 + 6000;
    }
}

public class Reparto {
    public static void main(String[] args) {
        System.out.println(new EnvioExpress(3).tarifa());
        System.out.println(new EnvioRefrigerado(3).tarifa());
        System.out.println(new EnvioExpressRefrigerado(3).tarifa());
    }
}
```

</details>

```salida
$ java Reparto.java
12600
14600
18600
```

Con un tercer recargo harían falta siete subclases.

**Ejemplo 2 · Después: un envío tiene recargos**

Cada recargo es un record con nombre y pesos. El envío recibe la lista que necesite.

`Reparto.java`

```java
import java.util.List;

// Pieza componible e inmutable para modelar cualquier recargo independiente
record Recargo(String nombre, long pesos) {}

// Composición sobre herencia: el envío recibe una lista de recargos en vez de crear subclases por combinación
record Envio(long kilos, List<Recargo> recargos) {
    long tarifa() {
        long total = 5000 + kilos * 1200;
        for (Recargo recargo : recargos) {
            total += recargo.pesos();
        }
        return total;
    }
}

public class Reparto {
    static final Recargo EXPRESS = new Recargo("Express", 4000);
    static final Recargo REFRIGERADO = new Recargo("Refrigerado", 6000);

    public static void main(String[] args) {
        System.out.println(new Envio(3, List.of(EXPRESS)).tarifa());
        System.out.println(new Envio(3, List.of(REFRIGERADO)).tarifa());
        System.out.println(new Envio(3, List.of(EXPRESS, REFRIGERADO)).tarifa());
    }
}
```

```salida
$ java Reparto.java
12600
14600
18600
```

Misma salida, con dos clases en vez de cuatro. Un recargo nuevo es una constante más, no una familia de subclases.

#### Comprueba que funciona

1. Cambia por el ejemplo 2, con el record `Recargo` y la lista de recargos, y ejecuta. Debes ver: los mismos tres números, `12600`, `14600` y `18600`, ahora con dos clases en vez de cuatro.

**Rompe y comprueba · 2 min:** quita un recargo de la lista de `Recargo` en `Reparto.java` y vuelve a ejecutar. Verás cambiar únicamente el total afectado sin tener que tocar la lógica de cálculo; restaura la lista original.

**Si no ves eso:** si sale `cannot find symbol: class List`, falta `import java.util.List;` arriba del archivo. Si la tercera línea sale `8600`, la tarifa no suma la lista de recargos → copia el método `tarifa()` del record `Envio` completo.

## Autoevaluación del capítulo

```practica
id: cc5-srp
pregunta: El Principio de Responsabilidad Única (SRP) dice que una clase debe tener...
opciones:
- Un solo método
- [x] Una sola razón para cambiar (una única responsabilidad)
- Un solo atributo
- Herencia obligatoria
pista: No cuenta métodos, cuenta motivos de cambio.
paso: Si una clase cambia por varios motivos distintos, hace demasiado.
paso: SRP pide una única responsabilidad, una sola razón para cambiar.
```

```practica
id: cc5-dip
pregunta: El Principio de Inversión de Dependencias (DIP) dice que los módulos deben depender de...
opciones:
- Clases concretas
- [x] Abstracciones (interfaces), no de implementaciones concretas
- La base de datos
- El framework
pista: Depender del "qué", no del "cómo".
paso: Depender de una clase concreta acopla y dificulta el cambio y las pruebas.
paso: DIP invierte eso: se depende de interfaces, y las implementaciones se inyectan.
```
