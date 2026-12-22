# Módulo 1: Objetos y modelado del dominio: clases, records, interfaces, sealed y enum

**Objetivo:** modelar el negocio de la Tienda Aurora con tipos sólidos en **Java 25**: clases encapsuladas que protegen invariantes, `record` inmutables, composición con interfaces, jerarquías cerradas (`sealed`), *pattern matching* con guardas `when`, `enum` con reglas de negocio, copias defensivas y clases anidadas estáticas sin fugas de memoria.

**Vienes de:** [Módulo 0: Tus primeros programas: variables, decisiones, bucles y métodos](/curso/java/0).

**Sigues con:** [Módulo 2: Colecciones, genéricos y manejo de errores](/curso/java/2).

## Aprende construyendo

### Tema 1: Clases, objetos, constructores y encapsulación real · Aplicación · 45 min

#### Explicación

En el módulo 0 trabajaste con variables sueltas. Cuando un programa crece, necesitas agrupar datos relacionados junto con las reglas que los protegen: eso es una **clase**, y cada ejemplar creado con `new` es un **objeto**.

Si dejas un campo como `public int stock`, cualquier línea del proyecto puede escribir `cafe.stock = -50` y romper el inventario. La **encapsulación real** consiste en declarar los campos `private`, validar las reglas (**invariantes**) en el constructor y permitir cambios únicamente mediante métodos de negocio como `descontarStock(int unidades)`.

#### Ejemplos

**Recorrido interactivo — de campos públicos rotos a invariantes protegidas:**

```animacion
j01-encapsulacion
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Call["cafe.descontarStock(3)"] --> Val{"unidades > 0 y <= stock?"}
  Val -->|"Sí"| Ok["stock pasa de 10 a 7"]
  Val -->|"No"| Err["IllegalArgumentException"]
```

[Laboratorio visual interactivo: Clases, objetos y referencias en memoria](/visuals/temas/java/modulo-1-poo.html)

**Entiende cada pieza antes de compilar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `private final String sku` | Impide cambiar el identificador después de crear el producto | Alguien podría mutar el SKU de un producto ya facturado |
| Validación en el constructor | Rechaza precios negativos o stock inicial inválido al nacer | Existes con objetos corruptos circulando en memoria |
| `descontarStock(int)` | Centraliza la regla `stock >= 0` en un solo método | Cada pantalla repetiría (o olvidaría) validar el stock |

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

1. Compila y ejecuta `DemoProducto.java`. **Debes ver:** `CAF-001 -> stock restante: 7`.
2. Intenta llamar `cafe.descontarStock(20)` y comprueba que el programa detiene la operación con `IllegalArgumentException`.
3. **Si no ves eso:** recuerda que solo la clase que coincide con el nombre del archivo (`DemoProducto`) puede llevar `public`.

---

### Tema 2: Modelos inmutables sin boilerplate con `record` · Aplicación · 40 min

#### Explicación

Para transportar datos que no deben cambiar (como una línea de pedido, una coordenada o una respuesta de API), escribir a mano constructores, getters, `equals`, `hashCode` y `toString` genera decenas de líneas repetitivas y propensas a olvidos.

Un **`record`** de Java declara un tipo inmutable en una sola línea: genera automáticamente los campos `private final`, los accesores (`sku()`, `cantidad()`), `toString()` legible y comparación real por valor (`equals`/`hashCode`). Además, su **constructor compacto** te permite validar los argumentos sin repetir las asignaciones `this.campo = campo`.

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

1. Ejecuta `DemoRecord` y observa que `a.equals(b)` devuelve `true` aunque sean dos instancias distintas creadas con `new`. **Debes ver:** `Subtotal (centavos): 2980`.
2. Prueba crear `new LineaPedido("CAF-001", 0, 1490L)` y comprueba que el constructor compacto lanza `IllegalArgumentException`.
3. **Si no ves eso:** verifica que tu compilador es JDK 16 o superior (`javac --version`, idealmente JDK 25).

---

### Tema 3: Interfaces, polimorfismo y composición sobre herencia · Aplicación · 45 min

#### Explicación

Una **interfaz** define un contrato («qué sabe hacer algo») sin atarte a cómo está implementado por dentro. En vez de heredar de una clase padre rígida (`CajaVip extends Caja`, `CajaBlackFriday extends Caja`), inyectas una interfaz `ReglaDescuento` dentro de `Caja`: eso es **composición sobre herencia**.

Gracias al **polimorfismo**, `Caja.cobrar(...)` funciona con cualquier regla actual o futura (descuento por porcentaje, cupón fijo o una expresión lambda `total -> total`) sin modificar ni una sola línea de `Caja`.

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

```bash
javac DemoComposicion.java && java DemoComposicion
```

```salida
Normal: 10000
VIP 15%: 8500
```

#### Comprueba que funciona

1. Ejecuta `DemoComposicion` y verifica que `cajaVip.cobrar(10000L)` imprime `8500`. **Debes ver:** `Normal: 10000` y `VIP 15%: 8500`.
2. Anota siempre `@Override` al implementar métodos de una interfaz: si escribes mal el nombre del método, el compilador te avisa al instante.
3. **Si no ves eso:** revisa que `DescuentoPorcentaje` usa `implements ReglaDescuento` y que `aplicar` es `public`.

---

### Tema 4: Jerarquías cerradas con `sealed interface` y `record` · Aplicación · 45 min

#### Explicación

A veces una interfaz no debería ser abierta para todo el mundo: en tu dominio de pagos existen exactamente tres medios válidos (`Efectivo`, `Tarjeta` y `Transferencia`). Con **`sealed interface ... permits ...`**, declaras explícitamente qué tipos pueden implementarla.

La recompensa aparece al usar `switch`: como el compilador conoce el conjunto cerrado de subtipos, **no necesitas rama `default`**. Si el mes que viene agregas un cuarto medio de pago (`PSE`) a `permits`, el compilador marcará como error cada `switch` del proyecto donde olvidaste manejarlo.

#### Ejemplos

**Recorrido interactivo — exhaustividad verificada por el compilador con `sealed`:**

```animacion
j01-sealed
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart TD
  MP["sealed interface MetodoPago"] --> Ef["record Efectivo"]
  MP --> Ta["record Tarjeta"]
  MP --> Tr["record Transferencia"]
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

1. Compila y ejecuta `DemoSealed.java`. **Debes ver:** las dos descripciones sin necesidad de escribir `default` en el `switch`.
2. Borra temporalmente la línea `case Transferencia tr -> ...` y compila: verás el error real `the switch expression does not cover all possible input values`.
3. **Si no ves eso:** asegúrate de no haber agregado una rama `default` que oculte el chequeo de exhaustividad.

---

### Tema 5: Pattern matching con guardas (`when`) y desestructuración de records · Aplicación · 45 min

#### Explicación

Desde Java 21+, `switch` puede **desestructurar** directamente los componentes de un `record` dentro del `case` (`case PagoTarjeta(String f, int cuotas, long c)`) y añadir condiciones adicionales con **`when`** (guardas). Esto elimina bloques verbosos de `instanceof`, casts manuales y `if` anidados.

La regla de oro es el **orden de especificidad**: los casos con guarda `when` siempre deben ir antes del caso general del mismo tipo, o el compilador rechazará la rama inalcanzable (*dominated pattern*).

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

1. Ejecuta `DemoPatternMatching` y comprueba las tres comisiones (`0`, `5000`, `2000`). **Debes ver:** la salida exacta arriba.
2. Invierte las dos líneas de `PagoEfectivo` y compila: el compilador te avisará que el caso con `when` quedó dominado por el caso general.
3. **Si no ves eso:** revisa que usas Java 21+ (en Java 25 incluso puedes usar `_` en lugar de `String f` si no usas la variable).

---

### Tema 6: Enums enriquecidos con atributos y reglas de negocio · Aplicación · 35 min

#### Explicación

Guardar estados de un pedido como `String` (`"CREADO"`, `"PAGADO"`) abre la puerta a errores tipográficos invisibles (`"ENTREGDO"`) y obliga a repartir `if` por todo el sistema para saber si un pedido puede cancelarse o reembolsarse.

En Java, un **`enum`** es una clase real con un número fijo de constantes. Puedes darle atributos `private final`, un constructor y métodos propios (`esCancelable()`, `requiereReembolso()`), concentrando la lógica de cada estado junto a su definición.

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

1. Ejecuta `DemoEnum` y verifica la tabla de reglas para los 4 estados. **Debes ver:** solo `CREADO` y `PAGADO` son cancelables.
2. Observa que los constructores de un `enum` son implícitamente privados: nadie puede instanciar un quinto estado en tiempo de ejecución.
3. **Si no ves eso:** revisa que pusiste `;` al final de la lista de constantes (`ENTREGADO(false, false);`) antes de declarar los campos.

---

### Tema 7: Inmutabilidad real en records que contienen colecciones · Aplicación · 35 min

#### Explicación

Un error muy frecuente es creer que poner `List<String>` dentro de un `record` lo vuelve automáticamente inmutable. El `record` solo hace `final` la **referencia** a la lista, no su contenido: si quien llamó al constructor conserva la referencia a su `ArrayList` y ejecuta `carrito.add("HACK-999")`, acaba de mutar tu pedido por detrás.

Para lograr **inmutabilidad real** (*deep/defensive copy*), reasignas el componente dentro del constructor compacto usando `List.copyOf(items)` (que crea una lista inmodificable y además rechaza `null`).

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

Cuando defines una clase dentro de otra en Java, tienes dos opciones: **clase anidada estática** (`static class Resumen`) o **clase interna no estática** (`class Resumen`). La diferencia parece cosmética, pero en memoria es enorme.

Una clase interna **sin `static`** recibe un campo oculto generado por el compilador llamado `this$0` que apunta al objeto contenedor completo. Si devuelves ese `Resumen` a una caché, retienes en RAM el objeto padre entero aunque ya no lo necesites. Por regla profesional: declara tus clases anidadas siempre como **`static`** salvo que realmente necesiten acceder a los campos de instancia del padre.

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

1. Ejecuta `DemoAnidadas` y observa `Campos declarados en Resumen: 1` (solo `texto`, sin `this$0`). **Debes ver:** la salida exacta arriba.
2. Verifica con reflexión (`getDeclaredFields()`) qué ocurre si quitas la palabra `static` de `class Resumen`.
3. **Si no ves eso:** revisa que `Resumen` recibe `this.id` como parámetro explícito en su constructor.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si en `DemoInmutabilidad.java` borras la línea `items = List.copyOf(items);` y vuelves a ejecutar `javac DemoInmutabilidad.java && java DemoInmutabilidad`, ¿qué imprimirá `Pedido protegido:`?
2. **Comprueba:** imprimirá `[CAF-001, PAN-002, HACK-999]` porque el `record` compartió la misma lista mutable externa; restaura `List.copyOf(items)` para sellar la inmutabilidad.

**Para ir más allá:** consulta la guía oficial de [Records en Java](https://docs.oracle.com/en/java/javase/25/language/records.html) y [Sealed Classes](https://docs.oracle.com/en/java/javase/25/language/sealed-classes-and-interfaces.html).

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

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
