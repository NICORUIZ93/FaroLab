# Módulo 1: Objetos y modelado del dominio: clases, records, interfaces, sealed y enum

**Al terminar podrás** agrupar datos y reglas en clases, crear datos que no cambian y hacer que el compilador te avise cuando olvidas un caso.

**Vienes de:** [Módulo 0: Tus primeros programas: variables, decisiones, bucles y métodos](/curso/java/0).

**Sigues con:** [Módulo 2: Colecciones, genéricos y manejo de errores](/curso/java/2).

## Aprende construyendo

### Tema 1: Clases, objetos, constructores y encapsulación real · Aplicación · 45 min

#### Explicación

En el capítulo 0 usaste variables sueltas. Cuando varias van juntas (el código, el precio y las existencias de un producto), se agrupan en una **clase**: un molde con datos y las acciones sobre esos datos. Cada producto creado con ese molde, usando `new`, es un **objeto**.

El problema: si cualquiera puede escribir `cafe.stock = -50`, el inventario queda mal. La solución tiene tres partes:

1. Los datos se declaran `private`: solo la propia clase puede tocarlos.
2. El **constructor** (el bloque que se ejecuta con `new`) rechaza datos imposibles.
3. Para cambiar un dato se ofrece un método, como `descontarStock(3)`, que comprueba antes de cambiar.

A esto se le llama **encapsular**.

#### Ejemplos

**Recorrido interactivo — de campos públicos rotos a invariantes protegidas:**

```animacion
j01-encapsulacion
```

[Laboratorio visual interactivo: Clases, objetos y referencias en memoria](/visuals/temas/java/modulo-1-poo.html)

**Archivo — `DemoProducto.java`**

```java
class Producto {
    // Campos privados: nadie desde fuera puede fijar stock = -50
    private final String sku;
    private final long precioCentavos;
    private int stock;

    // El constructor valida invariantes de negocio desde el nacimiento del objeto
    Producto(String sku, long precioCentavos, int stockInicial) {
        if (sku == null || sku.isBlank()) throw new IllegalArgumentException("SKU obligatorio");
        if (precioCentavos <= 0) throw new IllegalArgumentException("Precio debe ser positivo");
        if (stockInicial < 0) throw new IllegalArgumentException("Stock no puede ser negativo");
        this.sku = sku;
        this.precioCentavos = precioCentavos;
        this.stock = stockInicial;
    }

    // Única puerta segura para mutar stock manteniendo la regla stock >= 0
    public void descontarStock(int unidades) {
        if (unidades <= 0 || unidades > stock) {
            throw new IllegalArgumentException("Sin stock suficiente: pediste " + unidades + ", hay " + stock);
        }
        this.stock -= unidades;
    }

    public String getSku() { return sku; }
    public long getPrecioCentavos() { return precioCentavos; }
    public int getStock() { return stock; }
}

public class DemoProducto {
    public static void main(String[] args) {
        Producto cafe = new Producto("CAF-001", 1490L, 10);
        cafe.descontarStock(3);
        System.out.println(cafe.getSku() + " -> stock restante: " + cafe.getStock());
    }
}
```

```bash
javac DemoProducto.java && java DemoProducto
```

```salida
CAF-001 -> stock restante: 7
```

#### Comprueba que funciona

1. Intenta llamar `cafe.descontarStock(20)` y comprueba que el programa detiene la operación con `IllegalArgumentException`.
2. **Si no ves eso:** recuerda que solo la clase que coincide con el nombre del archivo (`DemoProducto`) puede llevar `public`.

---
### Tema 2: Modelos inmutables sin boilerplate con `record` · Aplicación · 40 min

#### Explicación

Muchas veces solo necesitas guardar unos datos que no van a cambiar, como una línea de pedido: producto y cantidad. Con una clase normal tendrías que escribir a mano el constructor, los métodos para leer cada dato y la comparación.

Un **`record`** lo hace en una línea: `record Linea(String sku, int cantidad) {}`. Java crea por ti:

- el constructor,
- un método para leer cada dato: `linea.sku()` y `linea.cantidad()`,
- un texto legible al imprimirlo,
- la comparación por contenido: dos líneas con los mismos datos son iguales con `.equals`.

Para rechazar datos malos se escribe un **constructor compacto**: el nombre del record y las comprobaciones, sin repetir la asignación de cada dato.

#### Ejemplos

**Recorrido interactivo — de `equals` roto por referencia a `record` inmutable:**

```animacion
j01-record
```

**Archivo — `DemoRecord.java`**

```java
// record genera automáticamente campos final, equals(), hashCode() y toString() por valor
record LineaPedido(String sku, int cantidad, long precioUnitarioCentavos) {
    // Constructor compacto: valida parámetros sin repetir `this.sku = sku;`
    LineaPedido {
        if (sku == null || sku.isBlank()) throw new IllegalArgumentException("SKU obligatorio");
        if (cantidad <= 0) throw new IllegalArgumentException("Cantidad debe ser > 0");
        if (precioUnitarioCentavos <= 0) throw new IllegalArgumentException("Precio debe ser > 0");
    }

    long subtotalCentavos() {
        return cantidad * precioUnitarioCentavos;
    }
}

public class DemoRecord {
    public static void main(String[] args) {
        LineaPedido a = new LineaPedido("CAF-001", 2, 1490L);
        LineaPedido b = new LineaPedido("CAF-001", 2, 1490L);
        System.out.println(a);
        System.out.println("¿Son iguales?: " + a.equals(b));
        System.out.println("Subtotal (centavos): " + a.subtotalCentavos());
    }
}
```

```bash
javac DemoRecord.java && java DemoRecord
```

```salida
LineaPedido[sku=CAF-001, cantidad=2, precioUnitarioCentavos=1490]
¿Son iguales?: true
Subtotal (centavos): 2980
```

#### Comprueba que funciona

1. Prueba crear `new LineaPedido("CAF-001", 0, 1490L)` y comprueba que el constructor compacto lanza `IllegalArgumentException`.
2. **Si no ves eso:** verifica que tu compilador es JDK 16 o superior (`javac --version`, idealmente JDK 25).

---
### Tema 3: Interfaces, polimorfismo y composición sobre herencia · Aplicación · 45 min

#### Explicación

Una **interfaz** es una lista de acciones que una clase promete tener, sin decir cómo las hace. `ReglaDescuento` promete «dame un total y te devuelvo el total con descuento».

La `Caja` recibe una regla y la usa, sin saber cuál es. Puedes darle un descuento por porcentaje o un cupón, y la `Caja` no cambia. Poder usar distintas clases a través de la misma interfaz se llama **polimorfismo**.

La otra forma sería crear `CajaVip`, `CajaDeNavidad`, y así una caja por cada descuento (**herencia**). Entregarle la regla como una pieza (**composición**) evita esa multiplicación.

Verás reglas escritas así: `total -> total`. Es una **lambda**, una forma corta de escribir un método: recibe `total` y devuelve `total`. El capítulo 3 las explica a fondo.

#### Ejemplos

**Recorrido interactivo — reemplazar explosión de subclases por composición:**

```animacion
j01-composicion
```

**Archivo — `DemoComposicion.java`**

```java
// Contrato polimórfico abierto a nuevas estrategias de descuento
interface ReglaDescuento {
    long aplicar(long totalCentavos);
}

class DescuentoPorcentaje implements ReglaDescuento {
    private final int porcentaje;

    DescuentoPorcentaje(int porcentaje) {
        this.porcentaje = porcentaje;
    }

    @Override // Verifica en compilación que sobrescribimos exactamente la firma de la interfaz
    public long aplicar(long totalCentavos) {
        return totalCentavos - (totalCentavos * porcentaje / 100);
    }
}

class Caja {
    // Composición: recibe cualquier implementación sin heredar subclases rígidas
    private final ReglaDescuento regla;

    Caja(ReglaDescuento regla) {
        this.regla = regla;
    }

    long cobrar(long subtotalCentavos) {
        return regla.aplicar(subtotalCentavos);
    }
}

public class DemoComposicion {
    public static void main(String[] args) {
        Caja cajaNormal = new Caja(total -> total); // Estrategia trivial vía lambda sin crear clase extra
        Caja cajaVip = new Caja(new DescuentoPorcentaje(15));
        System.out.println("Normal: " + cajaNormal.cobrar(10000L));
        System.out.println("VIP 15%: " + cajaVip.cobrar(10000L));
    }
}
```

**Nombres que aparecen aquí por primera vez:**

- `@Override`: avisa al compilador que este método reemplaza uno heredado; si no coincide, da error.

```bash
javac DemoComposicion.java && java DemoComposicion
```

```salida
Normal: 10000
VIP 15%: 8500
```

#### Comprueba que funciona

1. **Si no ves eso:** revisa que `DescuentoPorcentaje` usa `implements ReglaDescuento` y que `aplicar` es `public`.

---
### Tema 4: Jerarquías cerradas con `sealed interface` y `record` · Aplicación · 45 min

#### Explicación

Normalmente cualquier clase puede cumplir una interfaz. A veces no quieres eso: la tienda acepta exactamente efectivo, tarjeta y transferencia.

**`sealed interface MedioPago permits Efectivo, Tarjeta, Transferencia`** significa «solo estas tres pueden ser un medio de pago».

La ventaja aparece en el `switch`: como Java conoce todos los casos, no hace falta `default`. Si mañana agregas un cuarto medio, cada `switch` que no lo atienda **deja de compilar**, y así no se te olvida ninguno.

#### Ejemplos

**Recorrido interactivo — exhaustividad verificada por el compilador con `sealed`:**

```animacion
j01-sealed
```

**Archivo — `DemoSealed.java`**

```java
// sealed restringe los únicos subtipos permitidos; así switch verifica exhaustividad en javac
sealed interface MetodoPago permits Efectivo, Tarjeta, Transferencia {}
record Efectivo(long montoRecibido) implements MetodoPago {}
record Tarjeta(String ultimosCuatro, int cuotas) implements MetodoPago {}
record Transferencia(String banco, String referencia) implements MetodoPago {}

public class DemoSealed {
    static String describir(MetodoPago pago) {
        // Sin rama default: si mañana agregas PSE a permits, el compilador avisa aquí
        return switch (pago) {
            case Efectivo e -> "Efectivo recibido: " + e.montoRecibido() + " centavos";
            case Tarjeta t -> "Tarjeta ****" + t.ultimosCuatro() + " en " + t.cuotas() + " cuotas";
            case Transferencia tr -> "Transferencia " + tr.banco() + " ref " + tr.referencia();
        };
    }

    public static void main(String[] args) {
        System.out.println(describir(new Tarjeta("4242", 3)));
        System.out.println(describir(new Transferencia("Nequi", "TX-901")));
    }
}
```

```bash
javac DemoSealed.java && java DemoSealed
```

```salida
Tarjeta ****4242 en 3 cuotas
Transferencia Nequi ref TX-901
```

#### Comprueba que funciona

1. Borra temporalmente la línea `case Transferencia tr -> ...` y compila: verás el error real `the switch expression does not cover all possible input values`.
2. **Si no ves eso:** asegúrate de no haber agregado una rama `default` que oculte el chequeo de exhaustividad.

---
### Tema 5: Pattern matching con guardas (`when`) y desestructuración de records · Aplicación · 45 min

#### Explicación

En un `switch` puedes preguntar de qué tipo es un objeto y, a la vez, sacar sus datos:

`case Tarjeta(String franquicia, int cuotas, long monto)` se lee «si es una Tarjeta, guarda sus tres datos en estas variables».

Con **`when`** agregas una condición: `case Tarjeta(...) when cuotas > 1` solo entra si además paga a varias cuotas.

Java revisa los casos de arriba abajo, así que el caso con `when` va **antes** del caso sin condición. Al revés no compila, porque el segundo nunca se alcanzaría.

#### Ejemplos

**Recorrido interactivo — de `instanceof` + casts a desestructuración con `when`:**

```animacion
j01-pattern-matching
```

**Archivo — `DemoPatternMatching.java`**

```java
sealed interface Pago permits PagoEfectivo, PagoTarjeta {}
record PagoEfectivo(long centavos) implements Pago {}
record PagoTarjeta(String franquicia, int cuotas, long centavos) implements Pago {}

public class DemoPatternMatching {
    static long calcularComision(Pago pago) {
        // Desestructura el record directo en el case; los casos con guarda `when` van primero
        return switch (pago) {
            case PagoEfectivo(long c) when c >= 50_000 -> 0L; // Específico antes del caso general
            case PagoEfectivo(long c) -> 100L;
            case PagoTarjeta(String f, int cuotas, long c) when cuotas > 6 -> (c * 5) / 100;
            case PagoTarjeta(String f, int cuotas, long c) -> (c * 2) / 100;
        };
    }

    public static void main(String[] args) {
        System.out.println("Efectivo alto: " + calcularComision(new PagoEfectivo(60_000)));
        System.out.println("Tarjeta 12 cuotas: " + calcularComision(new PagoTarjeta("VISA", 12, 100_000)));
        System.out.println("Tarjeta 3 cuotas: " + calcularComision(new PagoTarjeta("VISA", 3, 100_000)));
    }
}
```

```bash
javac DemoPatternMatching.java && java DemoPatternMatching
```

```salida
Efectivo alto: 0
Tarjeta 12 cuotas: 5000
Tarjeta 3 cuotas: 2000
```

#### Comprueba que funciona

1. **Si no ves eso:** revisa que usas Java 21+ (en Java 25 incluso puedes usar `_` en lugar de `String f` si no usas la variable).

---
### Tema 6: Enums enriquecidos con atributos y reglas de negocio · Aplicación · 35 min

#### Explicación

El estado de un pedido solo puede ser uno de unos pocos valores. Si lo guardas como texto, alguien puede escribir `"ENTREGDO"` y nadie avisa.

Un **`enum`** es un tipo con una lista fija de valores: `CREADO`, `PAGADO`, `ENTREGADO`. Un valor mal escrito no compila.

Además cada valor puede tener datos y métodos. Así la respuesta a «¿se puede cancelar?» vive junto a cada estado (`estado.esCancelable()`), en vez de repartirse en muchos `if` por el programa.

#### Ejemplos

**Recorrido interactivo — de `String` frágiles a `enum` con comportamiento:**

```animacion
j01-enum
```

**Archivo — `DemoEnum.java`**

```java
enum EstadoPedido {
    // Cada constante fija sus propias reglas de negocio en lugar de repartir `if` por el código
    CREADO(true, false),
    PAGADO(true, true),
    ENVIADO(false, true),
    ENTREGADO(false, false);

    private final boolean cancelable;
    private final boolean reembolsable;

    // Constructor implícitamente privado en enum: nadie puede crear estados nuevos fuera de aquí
    EstadoPedido(boolean cancelable, boolean reembolsable) {
        this.cancelable = cancelable;
        this.reembolsable = reembolsable;
    }

    boolean esCancelable() { return cancelable; }
    boolean requiereReembolso() { return reembolsable; }
}

public class DemoEnum {
    public static void main(String[] args) {
        for (EstadoPedido estado : EstadoPedido.values()) {
            System.out.println(estado + " -> cancelable=" + estado.esCancelable()
                    + ", reembolso=" + estado.requiereReembolso());
        }
    }
}
```

```bash
javac DemoEnum.java && java DemoEnum
```

```salida
CREADO -> cancelable=true, reembolso=false
PAGADO -> cancelable=true, reembolso=true
ENVIADO -> cancelable=false, reembolso=true
ENTREGADO -> cancelable=false, reembolso=false
```

#### Comprueba que funciona

1. **Si no ves eso:** revisa que pusiste `;` al final de la lista de constantes (`ENTREGADO(false, false);`) antes de declarar los campos.

---
### Tema 7: Inmutabilidad real en records que contienen colecciones · Aplicación · 35 min

#### Explicación

Un `record` no deja reemplazar sus datos, pero si uno de ellos es una lista, **lo que hay dentro de la lista sí puede cambiar**. Quien creó el pedido conserva la lista original; si le agrega algo, el pedido también cambia.

Se arregla en el constructor compacto con `items = List.copyOf(items);`. Así el pedido se queda con su propia copia, que no admite cambios y rechaza valores `null` (vacíos, sin objeto).

#### Ejemplos

**Recorrido interactivo — blindar un `record` con `List.copyOf`:**

```animacion
j01-inmutabilidad
```

**Archivo — `DemoInmutabilidad.java`**

```java
import java.util.ArrayList;
import java.util.List;

record PedidoInmutable(String id, List<String> items) {
    PedidoInmutable {
        // Copia defensiva inmodificable: impide mutar el pedido si cambian la lista original afuera
        items = List.copyOf(items);
    }
}

public class DemoInmutabilidad {
    public static void main(String[] args) {
        List<String> carrito = new ArrayList<>(List.of("CAF-001", "PAN-002"));
        PedidoInmutable pedido = new PedidoInmutable("PED-10", carrito);
        carrito.add("HACK-999"); // Solo afecta a la lista externa, ya no a `pedido`
        System.out.println("Carrito externo: " + carrito);
        System.out.println("Pedido protegido: " + pedido.items());
    }
}
```

```bash
javac DemoInmutabilidad.java && java DemoInmutabilidad
```

```salida
Carrito externo: [CAF-001, PAN-002, HACK-999]
Pedido protegido: [CAF-001, PAN-002]
```

#### Comprueba que funciona

1. Ejecuta `DemoInmutabilidad` y comprueba que `pedido.items()` conserva solo `[CAF-001, PAN-002]` aunque `carrito` fue modificado después. **Debes ver:** ambas líneas diferentes.
2. Prueba llamar `pedido.items().add("OTRO")`: verás `UnsupportedOperationException` porque `List.copyOf` devuelve una vista inmodificable.
3. **Si no ves eso:** revisa que asignaste `items = List.copyOf(items);` (sin escribir `this.items = ...`, ya que el constructor compacto asigna el parámetro al campo al finalizar).

---
### Tema 8: Clases anidadas estáticas frente a internas (fuga de `this$0`) · Aplicación · 35 min

#### Explicación

Puedes declarar una clase dentro de otra. Hay dos formas:

- `static class Resumen`: es una clase normal, escrita dentro de otra para tenerlas juntas.
- `class Resumen` (sin `static`): cada objeto `Resumen` guarda, sin que lo veas, una referencia al objeto que lo creó.

Esa referencia oculta (el compilador la llama `this$0`) hace que, mientras guardes el resumen, Java no pueda liberar de la memoria el objeto grande que lo creó.

Regla práctica: escribe `static`, salvo que la clase interna necesite usar los datos del objeto que la contiene.

#### Ejemplos

**Recorrido interactivo — eliminar el puntero oculto `this$0` con `static class`:**

```animacion
j01-anidadas
```

**Archivo — `DemoAnidadas.java`**

```java
class PedidoConAnidada {
    private final String id;

    PedidoConAnidada(String id) {
        this.id = id;
    }

    // `static class` NO guarda referencia oculta `this$0` hacia PedidoConAnidada (evita retener memoria)
    static class Resumen {
        private final String texto;

        Resumen(String id, long totalCentavos) {
            this.texto = id + " -> " + totalCentavos + " centavos";
        }

        String texto() { return texto; }
    }

    Resumen crearResumen(long totalCentavos) {
        return new Resumen(this.id, totalCentavos);
    }
}

public class DemoAnidadas {
    public static void main(String[] args) {
        PedidoConAnidada.Resumen r = new PedidoConAnidada("PED-55").crearResumen(29800L);
        System.out.println(r.texto());
        System.out.println("Campos declarados en Resumen: " + PedidoConAnidada.Resumen.class.getDeclaredFields().length);
    }
}
```

```bash
javac DemoAnidadas.java && java DemoAnidadas
```

```salida
PED-55 -> 29800 centavos
Campos declarados en Resumen: 1
```

#### Comprueba que funciona

1. Verifica con reflexión (`getDeclaredFields()`) qué ocurre si quitas la palabra `static` de `class Resumen`.
2. **Si no ves eso:** revisa que `Resumen` recibe `this.id` como parámetro explícito en su constructor.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

3. **Predice:** si en `DemoInmutabilidad.java` borras la línea `items = List.copyOf(items);` y vuelves a ejecutar `javac DemoInmutabilidad.java && java DemoInmutabilidad`, ¿qué imprimirá `Pedido protegido:`?
4. **Comprueba:** imprimirá `[CAF-001, PAN-002, HACK-999]` porque el `record` compartió la misma lista mutable externa; restaura `List.copyOf(items)` para sellar la inmutabilidad.

**Para ir más allá:** consulta la guía oficial de [Records en Java](https://docs.oracle.com/en/java/javase/25/language/records.html) y [Sealed Classes](https://docs.oracle.com/en/java/javase/25/language/sealed-classes-and-interfaces.html).

## Autoevaluación del capítulo

```practica
id: jv1-record
pregunta: ¿Qué tipo de Java crea un modelo inmutable con equals, hashCode y toString sin escribirlos a mano?
texto: record
pista: Palabra clave introducida para datos inmutables.
paso: Una clase normal exige escribir ese código repetitivo.
paso: Un record lo genera automáticamente y sus campos son finales.
```

```practica
id: jv1-sealed
pregunta: ¿Para qué sirve una sealed interface?
opciones:
- Para ocultar todos sus métodos
- [x] Para cerrar la jerarquía: solo los tipos permitidos pueden implementarla
- Para hacerla más rápida
- Para evitar escribir métodos
pista: "Sealed" = sellada, lista cerrada de implementaciones.
paso: Una interface normal la puede implementar cualquiera.
paso: sealed limita quién la implementa, habilitando pattern matching exhaustivo.
```
