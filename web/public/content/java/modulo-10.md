# Módulo 10: Diseño profesional: patrones, APIs públicas y módulos

Aplicas los patrones que de verdad se usan en Java moderno, diseñas APIs que pueden evolucionar sin romper a nadie y encapsulas con módulos. Cierra con el **Taller 8**: un sistema de reglas de precio extensible con plugins.

## Aprende construyendo

### Tema 1: Builder fluido para configuraciones con múltiples parámetros opcionales · Intermedio · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- reemplazar constructores telescópicos ilegibles de 7 argumentos por un `Builder` con nombres claros
- validar todas las reglas de consistencia dentro de `.build()` antes de devolver un objeto inmutable
- saber cuándo un `record` simple basta y cuándo realmente conviene un `Builder`

**Problema real:** Alguien llama `new Envio(true, false, 500, 1200, "CO", "BOG")` y confunde el primer `boolean` (`asegurado`) con el segundo (`fragil`).

**Modelo mental:** Un `Builder` es un formulario por pasos que vas llenando con etiquetas claras (`.asegurado(true).ciudad("BOG")`) y que al pulsar `.build()` revisa todo y te entrega una copia inmutable sellada.

#### Cómo funciona

```mermaid
flowchart LR
  B["ConfigEnvio.builder('CAF-001')"] --> S1[".prioritario(true)"]
  S1 --> S2[".seguroCentavos(400)"]
  S2 --> Build[".build() -> valida e inmutabiliza"]
```

1. **Exigir obligatorios en `builder(sku)`:** Así es imposible construir el objeto sin los campos mínimos requeridos.
2. **Usar `static class Builder`:** Recuerda el Módulo 1: `static` evita referencias ocultas.
3. **Validar en `build()`:** Todas las invariantes cruzadas se comprueban en un único punto antes de instanciar el `record`.

#### Conceptos clave
- **Constructor telescópico:** Antipatrón de sobrecargar muchos constructores con largas listas de parámetros difíciles de leer.
- **Patrón Builder:** Objeto auxiliar fluido que construye paso a paso una instancia compleja e inmutable.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y Crea `DemoBuilder.java` en `~/labs/java/tienda-aurora` implementando un Builder limpio sobre un `record`:

```java
record ConfigEnvio(String sku, boolean prioritario, long seguroCentavos, String destino) {
    static Builder builder(String sku) { return new Builder(sku); }

    static final class Builder {
        private final String sku;
        private boolean prioritario = false;
        private long seguroCentavos = 0L;
        private String destino = "LOCAL";

        private Builder(String sku) { this.sku = sku; }
        Builder prioritario(boolean v) { this.prioritario = v; return this; }
        Builder seguroCentavos(long v) { this.seguroCentavos = v; return this; }
        Builder destino(String v) { this.destino = v; return this; }

        ConfigEnvio build() {
            if (sku == null || sku.isBlank()) throw new IllegalArgumentException("SKU obligatorio");
            if (seguroCentavos < 0) throw new IllegalArgumentException("Seguro inválido");
            return new ConfigEnvio(sku, prioritario, seguroCentavos, destino);
        }
    }
}

public class DemoBuilder {
    public static void main(String[] args) {
        ConfigEnvio envio = ConfigEnvio.builder("CAF-001")
            .prioritario(true)
            .seguroCentavos(450L)
            .destino("BOGOTA")
            .build();
        System.out.println(envio);
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
javac DemoBuilder.java && java DemoBuilder
```

El código que construye `ConfigEnvio` se lee como una frase, no permite olvidar `sku` ni poner un seguro negativo, y devuelve un `record` inmutable.

**Salida esperada:**
```text
ConfigEnvio[sku=CAF-001, prioritario=true, seguroCentavos=450, destino=BOGOTA]
```

> **Trampa común:** Crear un Builder para un `record` de 2 campos: solo añade código inútil donde `new Dinero(1490, "USD")` ya es cristalino.

**Si algo falla:**
- **Campos obligatorios quedaron en `null`:** Muévelos como parámetros del método estático `builder(obligatorio1, obligatorio2)`.

#### Ejercicio verificable 1
¿Dónde deben ubicarse las validaciones de consistencia entre campos dentro del patrón Builder?

**Respuesta esperada:** Dentro del método build() antes de construir y devolver la instancia inmutable

</details>

### Tema 2: Strategy y Factory idiomáticos con lambdas y Map · Intermedio · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- implementar el patrón Strategy con interfaces funcionales sin crear decenas de archivos innecesarios
- seleccionar implementaciones dinámicamente mediante una Factory respaldada por `Map`
- abrir el diseño a nuevas estrategias sin modificar el despachador central (principio Open/Closed)

**Problema real:** Un `switch` gigante de 150 líneas decide cómo calcular impuestos para 12 países y se duplica en facturación y cotización.

**Modelo mental:** La Factory es un tablero de fichas: le das la clave `"CO"` o `"MX"` y te entrega la estrategia exacta (`UnaryOperator<Long>`) lista para aplicar.

#### Cómo funciona

```mermaid
flowchart LR
  Key["Código país: 'CO'"] --> Fac["Map<String, ReglaImpuesto> (Factory)"]
  Fac --> Strat["Estrategia IVA 19%"]
  Strat --> Out["Total con impuesto"]
```

1. **Definir la estrategia como `@FunctionalInterface`:** `interface ReglaImpuesto { long calcular(long base); }` acepta lambdas o clases completas.
2. **Registrar estrategias en un `Map.of(...)`:** Evita `if/else` en cascada y permite consultar en O(1).
3. **Fallar rápido ante clave desconocida:** Si el país no existe en el mapa, lanza `IllegalArgumentException` clara en vez de devolver `null`.

#### Conceptos clave
- **Patrón Strategy:** Patrón que encapsula algoritmos intercambiables detrás de una interfaz común para elegirlos en tiempo de ejecución.
- **Patrón Factory:** Componente encargado de instanciar o devolver la implementación adecuada según un parámetro de entrada.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y Crea `StrategyFactory.java` combinando Strategy funcional y Factory basada en `Map`:

```java
import java.util.Map;

@FunctionalInterface
interface ReglaImpuesto {
    long calcular(long subtotalCentavos);
}

public class StrategyFactory {
    private static final Map<String, ReglaImpuesto> POR_PAIS = Map.of(
        "CO", base -> (base * 19) / 100,
        "MX", base -> (base * 16) / 100,
        "ES", base -> (base * 21) / 100
    );

    static ReglaImpuesto paraPais(String pais) {
        ReglaImpuesto regla = POR_PAIS.get(pais.toUpperCase());
        if (regla == null) throw new IllegalArgumentException("País no soportado: " + pais);
        return regla;
    }

    public static void main(String[] args) {
        long base = 10_000L;
        System.out.println("IVA CO: " + paraPais("CO").calcular(base));
        System.out.println("IVA MX: " + paraPais("MX").calcular(base));
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
javac StrategyFactory.java && java StrategyFactory
```

Añadir un país nuevo solo exige una nueva entrada en `POR_PAIS` sin tocar el código cliente que invoca `paraPais(pais).calcular(base)`.

**Salida esperada:**
```text
IVA CO: 1900
IVA MX: 1600
```

> **Trampa común:** Devolver `null` desde una Factory cuando el código no existe: traslada el fallo lejos con un `NullPointerException` difícil de rastrear.

**Si algo falla:**
- **`NullPointerException` en `pais.toUpperCase()`:** Valida `if (pais == null)` antes de normalizar.

#### Ejercicio verificable 2
¿Qué ventaja tiene usar un `Map<String, ReglaImpuesto>` frente a una cadena larga de `if/else` para despachar estrategias?

**Respuesta esperada:** Desacopla el registro del uso, busca en O(1) y permite añadir estrategias sin crecer una cadena condicional

</details>

### Tema 3: Decorator componible para auditoría, reintentos y métricas · Intermedio · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- añadir responsabilidades transversales (auditoría, tiempo de ejecución, caché) envolviendo una interfaz existente
- combinar múltiples decoradores en tiempo de ejecución sin explosión de subclases
- reconocer este patrón dentro del propio JDK (`BufferedReader`, `Collections.synchronizedList`)

**Problema real:** Mezclar `System.nanoTime()` y trazas de auditoría dentro de la lógica de negocio ensucia las reglas y obliga a duplicar el código en cada implementación.

**Modelo mental:** Un **Decorator** es una capa de abrigo sobre la misma interfaz: por fuera se ve idéntico (`Cotizador`), ejecuta algo antes/después (como medir milisegundos) y delega el trabajo real al objeto envuelto.

#### Cómo funciona

```mermaid
flowchart LR
  Client["Llamador"] --> Dec["CotizadorConAuditoria (Decorator)"]
  Dec -->|"delega"| Core["CotizadorBase (regla pura)"]
```

1. **Implementar la misma interfaz:** El decorador implementa `Cotizador` y recibe otro `Cotizador` por constructor.
2. **Añadir comportamiento alrededor:** Registra entrada/salida o tiempo y delega `interno.cotizar(subtotal)`.
3. **Apilar capas libremente:** Puedes envolver `new ConAuditoria(new ConDescuento(base))` sin modificar ninguna clase existente.

#### Conceptos clave
- **Patrón Decorator:** Patrón estructural que envuelve un objeto implementando su misma interfaz para añadirle comportamiento dinámico.
- **Explosión de subclases:** Multiplicación inmanejable de clases heredadas al combinar características independientes con `extends`.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y Crea `DemoDecorator.java` envolviendo un cotizador puro con un decorador de auditoría:

```java
interface Cotizador {
    long cotizar(long subtotalCentavos);
}

class CotizadorConAuditoria implements Cotizador {
    private final Cotizador interno;
    CotizadorConAuditoria(Cotizador interno) { this.interno = interno; }

    @Override
    public long cotizar(long subtotalCentavos) {
        long resultado = interno.cotizar(subtotalCentavos);
        System.out.println("[AUDIT] entrada=" + subtotalCentavos + " -> salida=" + resultado);
        return resultado;
    }
}

public class DemoDecorator {
    public static void main(String[] args) {
        Cotizador base = subtotal -> subtotal + (subtotal * 19) / 100;
        Cotizador auditado = new CotizadorConAuditoria(base);
        System.out.println("Resultado final: " + auditado.cotizar(10_000L));
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
javac DemoDecorator.java && java DemoDecorator
```

`base` permanece 100 % puro y fácil de probar; `CotizadorConAuditoria` agrega trazabilidad sin modificar una sola línea de la fórmula del IVA.

**Salida esperada:**
```text
[AUDIT] entrada=10000 -> salida=11900
Resultado final: 11900
```

**Trampa común:** Olvidar delegar en `interno` o alterar parámetros de forma inesperada rompiendo el contrato de la interfaz envuelta.

**Si algo falla:**
- **Orden invertido al apilar decoradores:** El decorador más externo se ejecuta primero a la entrada y último a la salida.

#### Ejercicio verificable 3
¿Qué requisito estructural cumple un Decorator para poder sustituir transparentemente al objeto que envuelve?

**Respuesta esperada:** Implementa la misma interfaz que el objeto envuelto y recibe una instancia de esa interfaz por constructor

</details>

#### Detecta el error
Un endpoint compara tokens con `if (token == "secreto")` y devuelve `false` aunque el texto sea idéntico. ¿Qué compara `==` en objetos Java frente a `.equals()`?

### Tema 4: Minimizar la superficie pública y encapsular paquetes internos · Intermedio · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- mantener clases auxiliares con visibilidad de paquete (sin `public`) por defecto
- separar API pública estable de clases internas (`internal`)
- evitar exponer tipos de librerías de terceros en firmas públicas de tus métodos

**Problema real:** Un método público devuelve `ArrayList<Producto>` en lugar de `List<Producto>`; meses después cambias a una lista inmutable y rompes la compilación de cinco microservicios.

**Modelo mental:** La superficie pública es la fachada de una tienda: puedes reorganizar la bodega trasera cada semana sin molestar a nadie siempre que no muevas la puerta principal.

#### Cómo funciona

```mermaid
flowchart LR
  Pub["API pública mínima (interfaces + records)"] --> Int["Clases package-private (libres de refactorizar)"]
```

1. **Usar visibilidad mínima:** Empieza siempre sin `public` (package-private); solo haz `public` lo que realmente forma parte del contrato.
2. **Aceptar interfaces, devolver tipos estables:** Recibe `Collection`/`List` y devuelve `List`/`Optional` sin filtrar detalles internos.
3. **Validar fronteras con `Objects.requireNonNull`:** Documenta y verifica precondiciones al entrar en la API pública.

#### Conceptos clave
- **Superficie pública:** Conjunto de clases, métodos, campos y excepciones accesibles desde fuera del módulo o librería.
- **Visibilidad package-private:** Visibilidad por defecto en Java (sin modificador) que oculta clases de implementación a otros paquetes.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y Crea `ContratoApi.java` en `~/labs/java/tienda-aurora` separando interfaz pública estable de una implementación oculta:

```java
import java.util.*;

interface CatalogoApi {
    Optional<Long> precioDe(String sku);
    static CatalogoApi enMemoria(Map<String, Long> datos) {
        return new CatalogoInterno(Map.copyOf(datos));
    }
}

final class CatalogoInterno implements CatalogoApi {
    private final Map<String, Long> datos;
    CatalogoInterno(Map<String, Long> datos) { this.datos = datos; }

    @Override
    public Optional<Long> precioDe(String sku) {
        return Optional.ofNullable(datos.get(Objects.requireNonNull(sku, "sku obligatorio")));
    }
}

public class ContratoApi {
    public static void main(String[] args) {
        CatalogoApi api = CatalogoApi.enMemoria(Map.of("CAF-001", 1490L));
        System.out.println("Precio CAF-001: " + api.precioDe("CAF-001").orElse(0L));
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
javac ContratoApi.java && java ContratoApi
```

El cliente solo conoce `CatalogoApi` y el método fábrica estático `CatalogoApi.enMemoria(...)`; puedes cambiar `CatalogoInterno` por completo sin romper a nadie.

**Salida esperada:**
```text
Precio CAF-001: 1490
```

> **Trampa común:** Devolver `HashMap` o `ArrayList` concretos en la firma de una interfaz pública: congela para siempre tu implementación interna.

**Si algo falla:**
- **Un paquete externo no puede instanciar la implementación:** Eso es intencional; expón solo el factory method en la interfaz pública.

#### Ejercicio verificable 1
¿Por qué conviene declarar las clases de implementación sin `public` (package-private) detrás de una interfaz pública?

**Respuesta esperada:** Para poder refactorizar o reemplazar la implementación interna sin romper a los consumidores de la API

</details>

### Tema 5: Evolucionar interfaces con default methods y @Deprecated(since, forRemoval) · Intermedio · 40 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- añadir nuevas capacidades a una interfaz existente usando `default` sin romper implementaciones externas
- anotar reemplazos con `@Deprecated(since = "...", forRemoval = true)` y Javadoc `@deprecated`
- guiar migraciones limpias con avisos del compilador en lugar de eliminaciones bruscas

**Problema real:** Tu interfaz `Notificador` necesita soportar notificaciones con prioridad; agregar el método abstracto rompe las 8 implementaciones personalizadas de clientes.

**Modelo mental:** Un `default method` en una interfaz es un adaptador preinstalado: las implementaciones viejas siguen funcionando delegando al método original, y quien quiera optimizar el comportamiento nuevo puede sobrescribirlo.

#### Cómo funciona

```mermaid
flowchart LR
  Int["interface Notificador"] --> M1["enviar(msg) (v1.0)"]
  Int --> M2["default enviarUrgente(msg) -> enviar('[URG] '+msg) (v1.1)"]
```

1. **Usar `default` al extender interfaces:** Proporciona un comportamiento razonable en términos de los métodos ya existentes.
2. **Marcar retiros con `@Deprecated(since, forRemoval)`:** Informa desde qué versión quedó obsoleto y si se borrará en la próxima versión mayor.
3. **Documentar el reemplazo exacto:** Un `@Deprecated` sin indicar qué usar en su lugar frustra a quien mantiene el código.

#### Conceptos clave
- **`default method`:** Método con implementación concreta dentro de una interfaz que permite evolucionar contratos sin romper implementaciones previas.
- **`@Deprecated(since, forRemoval)`:** Anotación estándar (Java 9+) que marca APIs obsoletas indicando versión y si serán eliminadas.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y Crea `EvolucionInterfaz.java` evolucionando una interfaz con un `default method` y `@Deprecated`:

```java
interface Notificador {
    void enviar(String mensaje);

    default void enviarUrgente(String mensaje) {
        enviar("[URGENTE] " + mensaje);
    }

    @Deprecated(since = "1.2", forRemoval = true)
    default void notificarLegacy(String mensaje) {
        enviar(mensaje);
    }
}

public class EvolucionInterfaz {
    public static void main(String[] args) {
        Notificador consola = msg -> System.out.println("Notificación: " + msg);
        consola.enviar("Pedido recibido");
        consola.enviarUrgente("Pago rechazado");
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
javac EvolucionInterfaz.java && java EvolucionInterfaz
```

La lambda `consola` solo implementa `enviar(String)`, y aun así hereda automáticamente `enviarUrgente` sin romperse.

**Salida esperada:**
```text
Notificación: Pedido recibido
Notificación: [URGENTE] Pago rechazado
```

**Trampa común:** Abusar de `default methods` para meter estado o lógica compleja dentro de interfaces; úsalos para evolución compatible y métodos convenientes (como `Predicate.and`).

**Si algo falla:**
- **Conflicto diamante entre dos interfaces con el mismo `default`:** La clase que implementa ambas debe sobrescribir el método y elegir explícitamente `InterfazA.super.metodo()`.

#### Ejercicio verificable 3
¿Qué palabra clave permite añadir un método nuevo a una interfaz pública sin romper las clases que ya la implementaban?

**Respuesta esperada:** default

</details>

#### Detecta el error
Mientras recorres una `List<Pedido>` con `for (Pedido p : pedidos)` llamas `pedidos.remove(p)` y salta `ConcurrentModificationException`. ¿Cómo eliminas de forma segura?

### Tema 6: Encapsulación fuerte: module-info.java, exports y requires · Intermedio · 50 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- escribir un descriptor `module-info.java` con `exports` y `requires`
- entender la diferencia entre el *classpath* plano tradicional y el *module-path* de JPMS
- verificar que un paquete no exportado queda inaccesible incluso si sus clases son `public`

**Problema real:** Un equipo importa una clase `public` de `com.aurora.interno.Parser` que pensabas mantener privada; al cambiarla rompes sus builds.

**Modelo mental:** Un módulo JPMS es una aduana: `exports com.aurora.api;` abre solo la ventanilla oficial; el resto de paquetes (`com.aurora.interno`) quedan sellados detrás del muro aunque tengan clases `public`.

#### Cómo funciona

```mermaid
flowchart LR
  App["module com.aurora.app (requires com.aurora.dominio)"] -->|"Solo paquetes exportados"| Exp["exports com.aurora.dominio.api"]
  App -.->|"BLOQUEADO"| Int["com.aurora.dominio.interno"]
```

1. **Declarar el descriptor:** Creas `module-info.java` en la raíz del código fuente del módulo.
2. **Exportar únicamente la API:** `exports com.aurora.dominio.api;` oculta automáticamente los demás paquetes.
3. **Declarar dependencias explícitas:** `requires java.sql;` o `requires com.aurora.dominio;` verifica que nada falte al arrancar la JVM.

#### Conceptos clave
- **JPMS (Java Platform Module System):** Sistema nativo de módulos del JDK (Java 9+) basado en `module-info.java`.
- **Encapsulación fuerte:** Regla de JPMS que impide acceder a paquetes no exportados incluso a sus clases `public`.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

**Paso 1 — Prepara la carpeta o dependencia** (ejecuta en tu terminal):

```bash
mkdir -p src/com.aurora.dominio
```

**Paso 2 — Escribe `src/com.aurora.dominio/module-info.java`** dentro de `~/labs/java/tienda-aurora`:

```java
// src/com.aurora.dominio/module-info.java
module com.aurora.dominio {
    exports com.aurora.dominio.api;
}
```

**Paso 3 — Escribe `src/com.aurora.dominio/com/aurora/dominio/api/SaludoModulo.java`**:

```java
// src/com.aurora.dominio/com/aurora/dominio/api/SaludoModulo.java
package com.aurora.dominio.api;

public class SaludoModulo {
    public static void main(String[] args) {
        System.out.println("Ejecutando dentro del módulo: " + SaludoModulo.class.getModule().getName());
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
mkdir -p src/com.aurora.dominio/com/aurora/dominio/api out && javac -d out --module-source-path src -m com.aurora.dominio && java --module-path out -m com.aurora.dominio/com.aurora.dominio.api.SaludoModulo
```

Al arrancar con `--module-path` y `-m`, `SaludoModulo.class.getModule().getName()` confirma que corre como módulo nombrado `com.aurora.dominio`, no en el módulo anónimo del classpath.

**Salida esperada:**
```text
Ejecutando dentro del módulo: com.aurora.dominio
```

> **Trampa común:** Tener el mismo paquete (`com.aurora.util`) repartido en dos módulos distintos (*split package*): JPMS lo prohíbe y rechaza el arranque.

**Si algo falla:**
- **`package ... is not visible`:** El paquete no fue listado con `exports` en el `module-info.java` del módulo proveedor.

#### Ejercicio verificable 1
En JPMS, ¿puede otro módulo importar una clase `public` ubicada en un paquete que NO está declarado en `exports`?

**Respuesta esperada:** No, JPMS bloquea el acceso a paquetes no exportados aunque sus clases sean public

</details>

### Tema 7: Desacoplamiento con ServiceLoader (provides / uses) · Avanzado · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- descubrir implementaciones desacopladas en tiempo de ejecución usando `java.util.ServiceLoader`
- declarar proveedores y consumidores de servicios con `provides ... with` y `uses`
- entender cómo JDBC carga drivers automáticamente sin `Class.forName`

**Problema real:** Quieres soportar nuevos proveedores de envío (DHL, FedEx, Local) instalando un JAR adicional sin recompilar ni editar el núcleo de `aurora-java`.

**Modelo mental:** `uses` publica un anuncio de trabajo («necesito implementaciones de `Transportista`»); `provides ... with` entrega la hoja de vida; y `ServiceLoader.load(...)` realiza la conexión automática.

#### Cómo funciona

```mermaid
flowchart LR
  Core["Núcleo (uses Transportista)"] --> SL["ServiceLoader.load(Transportista.class)"]
  SL --> P1["Plugin A (provides Transportista with EnviosLocal)"]
  SL --> P2["Plugin B (provides Transportista with EnviosExpress)"]
```

1. **Definir la interfaz SPI:** Una interfaz pública en el módulo de API (`Transportista`).
2. **Registrar proveedor en `module-info.java`:** `provides com.aurora.spi.Transportista with com.aurora.local.EnvioLocal;` (o en `META-INF/services/` en classpath).
3. **Iterar proveedores con `ServiceLoader`:** `ServiceLoader.load(Transportista.class).stream()` carga implementaciones de forma perezosa.

#### Conceptos clave
- **SPI (Service Provider Interface):** Interfaz diseñada para ser implementada por plugins externos descubiertos en runtime.
- **`ServiceLoader`:** Utilidad estándar del JDK que localiza e instancia implementaciones de una SPI.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y Crea `DemoSpi.java` para comprobar cómo el JDK mismo descubre servicios con `ServiceLoader` (por ejemplo, proveedores de `ToolProvider` como `javac`):

```java
import java.util.ServiceLoader;
import java.util.spi.ToolProvider;

public class DemoSpi {
    public static void main(String[] args) {
        System.out.println("Herramientas descubiertas vía ServiceLoader en este JDK:");
        ServiceLoader.load(ToolProvider.class).stream()
            .map(p -> p.get().name())
            .sorted()
            .limit(6)
            .forEach(nombre -> System.out.println(" - " + nombre));
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
javac DemoSpi.java && java DemoSpi
```

Sin importar clases internas del compilador, `ServiceLoader` descubre dinámicamente herramientas del JDK como `jar`, `javac`, `javadoc` o `javap` registradas como proveedores `ToolProvider`.

**Salida esperada:**
```text
Herramientas descubiertas vía ServiceLoader en este JDK:
 - jar
 - javac
 - javadoc
 - javap
 - jdeps
 - jlink
```

**Trampa común:** Olvidar `uses MiInterfaz;` en el `module-info.java` del consumidor al trabajar en `--module-path`: `ServiceLoader` devuelve cero proveedores silenciosamente.

**Si algo falla:**
- **Lista vacía en classpath:** Asegúrate de tener el archivo `META-INF/services/<nombre.completo.Interfaz>` con el nombre de la clase proveedora dentro.

#### Ejercicio verificable 3
¿Qué clase estándar del JDK descubre implementaciones de una interfaz (SPI) registradas en `module-info.java` o `META-INF/services/`?

**Respuesta esperada:** ServiceLoader

</details>

#### Detecta el error
Un endpoint compara tokens con `if (token == "secreto")` y devuelve `false` aunque el texto sea idéntico. ¿Qué compara `==` en objetos Java frente a `.equals()`?

## Taller 8: Reglas de precio extensibles con plugins

> **Qué vas a construir:** un núcleo de precios (`nucleo.jar`) que combina cuatro patrones: **Strategy** (una regla por nivel de cliente), **Builder** (armar la cotización paso a paso), **Decorator** (auditar cada regla sin tocarla) y **ServiceLoader** (descubrir reglas nuevas que vienen en otro `.jar`). Al final, añadirás un descuento de Black Friday **sin recompilar** el núcleo.
> **Tiempo:** 75–90 min · **Probado con:** JDK 25 (sirve desde JDK 21). Las salidas de este taller son reales.

```mermaid
flowchart LR
  subgraph N["nucleo.jar (no cambia)"]
    CA["Caja"] --> CO["Cotizacion.Builder"]
    CO --> RP["ReglaPrecio (interfaz pública)"]
    RE["Reglas: ORO, PLATA, BASE, IVA"] -.implementa.-> RP
  end
  subgraph P["blackfriday.jar (plugin)"]
    BF["DescuentoBlackFriday"] -.implementa.-> RP
  end
  CA -->|"ServiceLoader.load"| BF
```

### Paso 0. Estructura de carpetas

Aquí no usas Gradle: compilarás a mano para **ver** qué es un `.jar` y cómo se arma un classpath. En `~/labs/java/tienda-aurora`:

```bash
mkdir -p taller-precios && cd taller-precios
mkdir -p nucleo/src/aurora/precios plugin/src/aurora/blackfriday plugin/src/META-INF/services
```

### Paso 1. La única interfaz pública (y un Decorator)

`ReglaPrecio` es el **contrato** entre el núcleo y cualquier plugin. Mantenlo pequeño: cada método público es una promesa que no podrás romper sin afectar a quienes lo usan.

**Archivo:** `nucleo/src/aurora/precios/ReglaPrecio.java`

```java
package aurora.precios;

public interface ReglaPrecio {
    String nombre();

    long aplicar(long centavos);

    default ReglaPrecio auditada() {
        ReglaPrecio original = this;
        return new ReglaPrecio() {
            public String nombre() {
                return original.nombre();
            }

            public long aplicar(long centavos) {
                long resultado = original.aplicar(centavos);
                System.out.printf("  [auditoría] %-14s %8d -> %8d%n", nombre(), centavos, resultado);
                return resultado;
            }
        };
    }
}
```

`auditada()` es un **Decorator**: devuelve otra `ReglaPrecio` que envuelve a la original, hace lo mismo y además imprime el antes y el después. Como es un método `default`, se añadió a la interfaz sin obligar a cambiar ninguna implementación existente: así se evoluciona una API pública.

### Paso 2. Builder para la cotización

**Archivo:** `nucleo/src/aurora/precios/Cotizacion.java`

```java
package aurora.precios;

import java.util.ArrayList;
import java.util.List;

public final class Cotizacion {
    private final long precioBase;
    private final List<ReglaPrecio> reglas;

    private Cotizacion(Builder b) {
        this.precioBase = b.precioBase;
        this.reglas = List.copyOf(b.reglas);
    }

    public static Builder builder(long precioBase) {
        return new Builder(precioBase);
    }

    public long total() {
        long valor = precioBase;
        for (ReglaPrecio regla : reglas) {
            valor = regla.aplicar(valor);
        }
        return valor;
    }

    public static final class Builder {
        private final long precioBase;
        private final List<ReglaPrecio> reglas = new ArrayList<>();

        private Builder(long precioBase) {
            if (precioBase <= 0) {
                throw new IllegalArgumentException("Precio base inválido: " + precioBase);
            }
            this.precioBase = precioBase;
        }

        public Builder regla(ReglaPrecio regla) {
            reglas.add(regla);
            return this;
        }

        public Cotizacion build() {
            return new Cotizacion(this);
        }
    }
}
```

El constructor de `Cotizacion` es `private`: la única forma de crearla es el `Builder`, que valida el precio y acumula reglas. Cada `regla(...)` devuelve `this`, por eso se pueden encadenar llamadas.

### Paso 3. Strategy con lambdas

**Archivo:** `nucleo/src/aurora/precios/Reglas.java`

```java
package aurora.precios;

import java.util.Map;
import java.util.function.LongUnaryOperator;

public final class Reglas {
    private Reglas() {}

    public static ReglaPrecio de(String nombre, LongUnaryOperator calculo) {
        return new ReglaPrecio() {
            public String nombre() {
                return nombre;
            }

            public long aplicar(long centavos) {
                return calculo.applyAsLong(centavos);
            }
        };
    }

    public static final Map<String, ReglaPrecio> POR_NIVEL = Map.of(
            "ORO", de("nivel ORO", c -> c - c * 15 / 100),
            "PLATA", de("nivel PLATA", c -> c - c * 8 / 100),
            "BASE", de("nivel BASE", c -> c));

    public static final ReglaPrecio IVA = de("IVA 19 %", c -> c + c * 19 / 100);
}
```

Antes, una regla nueva era una clase nueva o un `case` más en un `switch`. Con `Reglas.de(nombre, lambda)` una estrategia cabe en una línea, y `POR_NIVEL` elige la correcta por clave sin un solo `if`.

### Paso 4. La caja que descubre plugins

**Archivo:** `nucleo/src/aurora/precios/Caja.java`

```java
package aurora.precios;

import java.util.ServiceLoader;

public class Caja {
    public static void main(String[] args) {
        String nivel = args.length > 0 ? args[0] : "BASE";

        Cotizacion.Builder cotizacion = Cotizacion.builder(98900)
                .regla(Reglas.POR_NIVEL.get(nivel).auditada());

        for (ReglaPrecio extra : ServiceLoader.load(ReglaPrecio.class)) {
            System.out.println("Plugin encontrado: " + extra.nombre());
            cotizacion.regla(extra.auditada());
        }

        long total = cotizacion.regla(Reglas.IVA.auditada()).build().total();
        System.out.printf("Total para %s: $%d.%02d%n", nivel, total / 100, total % 100);
    }
}
```

`ServiceLoader.load(ReglaPrecio.class)` busca en el classpath archivos `META-INF/services/aurora.precios.ReglaPrecio` y crea las clases que nombran. El núcleo **no sabe** que existe Black Friday.

### Paso 5. Compila y ejecuta el núcleo solo

```bash
javac -d nucleo/out $(find nucleo/src -name '*.java')
jar --create --file nucleo.jar -C nucleo/out .
java -cp nucleo.jar aurora.precios.Caja ORO
```

En Windows (PowerShell), compila con `javac -d nucleo/out (Get-ChildItem -Recurse nucleo/src -Filter *.java).FullName`.

**Salida real:**
```text
  [auditoría] nivel ORO         98900 ->    84065
  [auditoría] IVA 19 %          84065 ->   100037
Total para ORO: $1000.37
```

### Paso 6. Crea el plugin en otro jar

**Archivo:** `plugin/src/aurora/blackfriday/DescuentoBlackFriday.java`

```java
package aurora.blackfriday;

import aurora.precios.ReglaPrecio;

public class DescuentoBlackFriday implements ReglaPrecio {
    @Override
    public String nombre() {
        return "Black Friday";
    }

    @Override
    public long aplicar(long centavos) {
        return Math.max(0, centavos - 10000);
    }
}
```

Y el archivo de registro, que es lo que `ServiceLoader` lee. Su **nombre** es el de la interfaz y su **contenido** es la clase que la implementa:

**Archivo:** `plugin/src/META-INF/services/aurora.precios.ReglaPrecio`

```text
aurora.blackfriday.DescuentoBlackFriday
```

Compila el plugin contra el núcleo y empaquétalo:

```bash
javac -cp nucleo.jar -d plugin/out $(find plugin/src -name '*.java')
cp -r plugin/src/META-INF plugin/out/
jar --create --file blackfriday.jar -C plugin/out .
```

### Paso 7. Ejecuta con el plugin

El núcleo es **el mismo** `nucleo.jar` de antes; solo cambia el classpath. En Windows el separador es `;` en lugar de `:`.

```bash
java -cp nucleo.jar:blackfriday.jar aurora.precios.Caja ORO
```

**Salida real:**
```text
Plugin encontrado: Black Friday
  [auditoría] nivel ORO         98900 ->    84065
  [auditoría] Black Friday      84065 ->    74065
  [auditoría] IVA 19 %          74065 ->    88137
Total para ORO: $881.37
```

**Comprueba:** el descuento de $100.00 (10000 centavos) se aplicó entre el nivel y el IVA, en el orden en que el `Builder` recibió las reglas. Quita `blackfriday.jar` del classpath y vuelves a `$1000.37`: activar o desactivar la promoción es desplegar o retirar un archivo.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| No aparece `Plugin encontrado` | El archivo de `META-INF/services` no quedó dentro del jar, o su nombre tiene un error | Revisa con `jar --list --file blackfriday.jar`; debe aparecer `META-INF/services/aurora.precios.ReglaPrecio`. |
| `ServiceConfigurationError: ... not a subtype` | La clase del plugin no implementa `ReglaPrecio` | Añade `implements ReglaPrecio`. |
| `ServiceConfigurationError: ... Provider ... not found` | El nombre de clase del archivo de servicios no coincide con el paquete real | Debe ser el nombre completo: `aurora.blackfriday.DescuentoBlackFriday`. |
| `package aurora.precios does not exist` al compilar el plugin | Falta `-cp nucleo.jar` | El plugin necesita ver la interfaz para compilar. |
| `NullPointerException` en `Caja` | Pasaste un nivel que no existe (por ejemplo `oro` en minúscula) | Usa `ORO`, `PLATA` o `BASE`; como reto, valida el argumento. |

### Retos para afianzar

1. Crea un segundo plugin, `EnvioGratis`, en su propio jar, y ejecuta con los dos plugins a la vez.
2. Añade a `ReglaPrecio` un método `default int prioridad() { return 100; }` y ordena los plugins por prioridad antes de agregarlos. Comprueba que el plugin de Black Friday sigue compilando sin cambios.
3. Haz que `Caja` responda con un mensaje claro si el nivel no existe, en lugar de lanzar `NullPointerException`.
