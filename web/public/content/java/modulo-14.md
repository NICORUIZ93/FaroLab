# Módulo 14: Proyecto final integrador: motor aurora-java de cero a producción

Unes todo el curso en un solo proyecto: dominio inmutable y sellado, pruebas, persistencia y empaquetado, listo para pasar a Spring Boot.

## Aprende construyendo

### Tema 1: Arquitectura del núcleo de dominio inmutable y sellado · Avanzado · 50 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- integrar `record`, `sealed interface`, `enum`, `BigDecimal`/`long` y reglas encapsuladas en un núcleo sin dependencias externas
- separar claramente dominio puro de infraestructura (puertos e interfaces)
- validar todas las invariantes de un pedido desde el constructor

**Problema real:** Muchos cursos terminan con fragmentos sueltos sin mostrar cómo encajan realmente `record`, `sealed`, `ConcurrentHashMap`, `ExecutorService` y `Optional` en una sola aplicación limpia.

**Modelo mental:** El núcleo de dominio es el motor del automóvil: funciona y se prueba en el banco de pruebas sin necesidad de conectar el chasis ni la base de datos.

#### Cómo funciona

```mermaid
flowchart LR
  Dom["Núcleo puro (record Pedido + sealed ResultadoPedido)"] --> Port["Puerto InventarioPort"]
  Port -.-> Mem["Adaptador ConcurrentHashMap"]
  Port -.-> Sql["Adaptador JDBC/H2"]
```

1. **Definir tipos de dominio sellados:** `sealed interface ResultadoReserva permits Aprobada, Rechazada` elimina estados ambiguos.
2. **Declarar el puerto de inventario:** Una interfaz pequeña desacopla el motor de si los datos viven en memoria o en PostgreSQL.
3. **Mantener cero librerías en el dominio:** Solo Java estándar (`java.util`, `java.time`, `java.math`).

#### Conceptos clave
- **Arquitectura por puertos y adaptadores:** Separación donde el dominio define interfaces (puertos) y la infraestructura las implementa (adaptadores).
- **Capstone:** Proyecto integrador final que sintetiza y verifica todas las competencias de la ruta.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y Crea `MotorAuroraFinal.java` en `~/labs/java/tienda-aurora` combinando dominio sellado, concurrencia con Virtual Threads y verificación en vivo:

```java
import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;

sealed interface ResultadoReserva permits Aprobada, Rechazada {}
record Aprobada(String pedidoId, String sku, long totalCentavos, Instant en) implements ResultadoReserva {}
record Rechazada(String pedidoId, String motivo) implements ResultadoReserva {}

interface InventarioPort {
    boolean reservar(String sku, int cantidad);
    int stockActual(String sku);
}

final class InventarioEnMemoria implements InventarioPort {
    private final ConcurrentHashMap<String, Integer> stock = new ConcurrentHashMap<>();
    InventarioEnMemoria(Map<String, Integer> inicial) { stock.putAll(inicial); }

    @Override
    public boolean reservar(String sku, int cantidad) {
        boolean[] ok = {false};
        stock.compute(sku, (k, disp) -> {
            if (disp != null && disp >= cantidad) { ok[0] = true; return disp - cantidad; }
            return disp;
        });
        return ok[0];
    }

    @Override
    public int stockActual(String sku) { return stock.getOrDefault(sku, 0); }
}

public class MotorAuroraFinal {
    private final InventarioPort inventario;
    private final Map<String, Long> precios;

    MotorAuroraFinal(InventarioPort inventario, Map<String, Long> precios) {
        this.inventario = inventario;
        this.precios = Map.copyOf(precios);
    }

    ResultadoReserva procesar(String pedidoId, String sku, int cantidad) {
        if (cantidad <= 0) return new Rechazada(pedidoId, "Cantidad inválida");
        Long precio = precios.get(sku);
        if (precio == null) return new Rechazada(pedidoId, "SKU inexistente");
        if (!inventario.reservar(sku, cantidad)) return new Rechazada(pedidoId, "Sin stock");
        return new Aprobada(pedidoId, sku, precio * cantidad, Instant.now());
    }

    public static void main(String[] args) throws Exception {
        InventarioPort inv = new InventarioEnMemoria(Map.of("CAF-001", 3));
        MotorAuroraFinal motor = new MotorAuroraFinal(inv, Map.of("CAF-001", 1490L));

        List<Future<ResultadoReserva>> futuros = new ArrayList<>();
        try (ExecutorService exec = Executors.newVirtualThreadPerTaskExecutor()) {
            for (int i = 1; i <= 5; i++) {
                String id = "PED-" + i;
                futuros.add(exec.submit(() -> motor.procesar(id, "CAF-001", 1)));
            }
        }
        long aprobados = 0, rechazados = 0;
        for (Future<ResultadoReserva> f : futuros) {
            switch (f.get()) {
                case Aprobada a -> aprobados++;
                case Rechazada r -> rechazados++;
            }
        }
        System.out.println("Aprobados=" + aprobados + " | Rechazados=" + rechazados + " | Stock restante=" + inv.stockActual("CAF-001"));
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
javac MotorAuroraFinal.java && java MotorAuroraFinal
```

Cinco pedidos llegan en paralelo por Virtual Threads por solo 3 unidades de `CAF-001`: exactamente 3 resultan `Aprobada`, 2 `Rechazada("Sin stock")` y el stock termina en `0` sin ninguna condición de carrera.

**Salida esperada:**
```text
Aprobados=3 | Rechazados=2 | Stock restante=0
```

> **Trampa común:** Mezclar `System.out.println` o SQL directo dentro de `procesar(...)`: mantener el método retornando `ResultadoReserva` lo vuelve 100 % testeable.

**Si algo falla:**
- **Error en `switch (f.get())`:** Asegúrate de compilar con JDK 21+ que soporta *pattern matching for switch*.

#### Ejercicio verificable 1
En `MotorAuroraFinal`, si llegan 5 solicitudes simultáneas de 1 unidad para un stock inicial de 3, ¿cuántas se aprueban y cuánto stock queda?

**Respuesta esperada:** 3 aprobadas, 2 rechazadas y 0 de stock restante

</details>

### Tema 2: Auditoría de calidad: pruebas, cobertura y cierre sin fugas · Avanzado · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- verificar la suite completa del proyecto con un solo comando reproducible (`./gradlew clean check`)
- comprobar invariantes de concurrencia, validación de bordes y cierre limpio de recursos
- generar un informe de auditoría listo para portafolio o revisión técnica

**Problema real:** Entregas un repositorio donde el `README` no dice qué JDK usar, faltan pruebas de concurrencia y nadie logra reproducir la ejecución en otra máquina.

**Modelo mental:** La verificación automatizada es la firma de calidad del ingeniero: convierte «creo que funciona» en «estas pruebas reproducibles demuestran que funciona».

#### Cómo funciona

```mermaid
flowchart LR
  Code["aurora-java"] --> Check["./gradlew clean check"]
  Check --> Unit["Pruebas unitarias + concurrencia"]
  Check --> Jfr["Perfil JFR sin fugas"]
```

1. **Probar casos límite y concurrencia:** Verifica cantidad `0`, SKU inexistente y 100 hilos compitiendo por stock limitado.
2. **Documentar en `README.md`:** Incluye versión exacta del JDK (21+), comando de compilación/pruebas y salida esperada.
3. **Revisar salud con `jfr`:** Graba una corrida rápida confirmando memoria acotada y cero hilos colgados al salir.

#### Conceptos clave
- **Build reproducible:** Compilación y verificación que produce resultados consistentes en cualquier equipo siguiendo un único comando documentado.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y Crea `VerificarMotor.java` en `~/labs/java/tienda-aurora` como verificación ejecutable rápida de los 3 casos clave de `MotorAuroraFinal`:

```java
import java.util.Map;

public class VerificarMotor {
    static void check(boolean condicion, String nombre) {
        if (!condicion) throw new AssertionError("Falló verificación: " + nombre);
        System.out.println("[OK] " + nombre);
    }

    public static void main(String[] args) {
        MotorAuroraFinal motor = new MotorAuroraFinal(
            new InventarioEnMemoria(Map.of("CAF-001", 2)),
            Map.of("CAF-001", 1490L)
        );
        check(motor.procesar("P1", "CAF-001", 0) instanceof Rechazada, "Rechaza cantidad cero");
        check(motor.procesar("P2", "NO-EXISTE", 1) instanceof Rechazada, "Rechaza SKU inexistente");
        check(motor.procesar("P3", "CAF-001", 2) instanceof Aprobada a && a.totalCentavos() == 2980L, "Aprueba compra válida con total exacto");
        check(motor.procesar("P4", "CAF-001", 1) instanceof Rechazada, "Rechaza cuando se agota el stock");
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
javac MotorAuroraFinal.java VerificarMotor.java && java VerificarMotor
```

Cuatro aserciones cubren bordes (`0`), SKU inexistente, cálculo exacto (`2980` centavos) y agotamiento de stock.

**Salida esperada:**
```text
[OK] Rechaza cantidad cero
[OK] Rechaza SKU inexistente
[OK] Aprueba compra válida con total exacto
[OK] Rechaza cuando se agota el stock
```

> **Trampa común:** Probar solo el camino feliz: la mayoría de bugs reales viven en entradas inválidas y condiciones límite.

**Si algo falla:**
- **`cannot find symbol: class MotorAuroraFinal`:** Compila ambos archivos juntos (`javac MotorAuroraFinal.java VerificarMotor.java`) dentro de `~/labs/java/tienda-aurora`.

#### Ejercicio verificable 2
¿Qué cuatro escenarios mínimos valida `VerificarMotor` sobre `MotorAuroraFinal`?

**Respuesta esperada:** Cantidad cero, SKU inexistente, compra válida con total exacto y rechazo por stock agotado

</details>

### Tema 3: Empaquetado final y puente directo hacia Spring Boot · Avanzado · 40 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- empaquetar tu aplicación `aurora-java` en un JAR ejecutable reproducible
- identificar qué piezas del núcleo Java se reutilizan tal cual en Spring Boot (`record`, interfaces, `Optional`, `BigDecimal`, JUnit)
- dar el salto natural al curso de Spring Boot sin lagunas de fundamentos

**Problema real:** Muchos desarrolladores saltan a Spring Boot sin dominar Java y ven `@Service`, `@Transactional` o `CompletableFuture` como magia negra incomprensible.

**Modelo mental:** Ahora que construiste tu propio motor con inyección por constructor, decoradores, transacciones JDBC y Virtual Threads, Spring Boot simplemente automatiza el cableado repetitivo alrededor de tu dominio Java limpio.

#### Cómo funciona

```mermaid
flowchart LR
  J["Dominio puro aurora-java (M00–M22)"] --> SB["Spring Boot: expone REST, inyecta beans y gestiona @Transactional"]
  SB --> MS["Microservicios Spring: escala por límites de dominio"]
```

1. **Generar el JAR ejecutable:** `jar cfe aurora-java.jar MotorAuroraFinal *.class` empaqueta todas las clases compiladas con punto de entrada `Main-Class`.
2. **Probar el JAR aislado:** `java -jar aurora-java.jar` verifica que arranca limpio con un único comando.
3. **Continuar hacia Spring Boot:** Tu siguiente paso natural es el curso de [Spring Boot](/curso/spring-boot/0), donde expondrás Tienda Aurora como API REST de producción.

#### Conceptos clave
- **JAR ejecutable:** Archivo comprimido `.jar` cuyo manifiesto (`META-INF/MANIFEST.MF`) declara `Main-Class` para arrancar con `java -jar`.
- **Núcleo agnóstico a frameworks:** Lógica de negocio escrita en Java puro que puede exponerse por consola, REST o eventos sin reescribirse.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/java/tienda-aurora` y Empaqueta y ejecuta `MotorAuroraFinal` como JAR autónomo dentro de `~/labs/java/tienda-aurora`:

```bash
javac MotorAuroraFinal.java
jar cfe aurora-java.jar MotorAuroraFinal *.class
java -jar aurora-java.jar
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
javac MotorAuroraFinal.java && jar cfe aurora-java.jar MotorAuroraFinal *.class && java -jar aurora-java.jar
```

`jar cfe` crea el archivo (`c`), fija el nombre (`f`) y escribe automáticamente `Main-Class: MotorAuroraFinal` en el manifiesto (`e`).

**Salida esperada:**
```text
Aprobados=3 | Rechazados=2 | Stock restante=0
```

**Trampa común:** Intentar correr un JAR que depende de librerías externas sin incluir el classpath o usar el plugin `shadow`/`bootJar`: lanza `NoClassDefFoundError` al arrancar.

**Si algo falla:**
- **`no main manifest attribute`:** Falta la bandera `e` y el nombre de la clase con `main` al invocar `jar cfe`.

#### Ejercicio verificable 3
¿Qué bandera de la herramienta `jar` establece automáticamente la clase principal (`Main-Class`) en el manifiesto?

**Respuesta esperada:** -e (en jar cfe nombre.jar ClasePrincipal ...)

</details>

#### Detecta el error
Un método llama `optionalUsuario.get().getEmail()` sin verificar `isPresent()` ni usar `orElseThrow()`. ¿Qué excepción rompe la petición cuando no existe el registro?

## Taller 10: Entrega final de aurora-java

> **Qué vas a construir:** la versión entregable del proyecto. Unes el dominio y las pruebas del Taller 5, el DAO del Taller 6 y la validación de archivos del Taller 4 en una aplicación que importa el inventario desde un CSV a la base de datos. Cierras con la lista de verificación que un equipo real exige antes de aceptar código.
> **Tiempo:** 90 min · **Probado con:** JDK 21 y 25, Gradle 9.2.1 y H2 2.3.232. Las salidas de este taller son reales.
> **Requisito:** el proyecto `aurora-java` tal como quedó al final del Taller 6.

```mermaid
flowchart LR
  CSV["inventario.csv"] --> IMP["ImportadorInventario<br/>(regex, Taller 4)"]
  IMP --> DAO["ProductoDao<br/>(JDBC, Taller 6)"] --> H2[("H2")]
  APP["AuroraApp (main)"] --> IMP
  T["11 pruebas JUnit"] -.verifican.-> IMP & DAO
```

### Paso 0. El archivo de entrada

En la raíz de `aurora-java`, crea `inventario.csv`. Dos líneas son inválidas a propósito: un SKU en minúscula y un stock negativo.

```text
sku,nombre,stock
TEC-1042,Teclado mecánico,15
MOU-0007,Mouse inalámbrico,40
monitor,Monitor 24,5
AUD-0420,Audífonos,-1
MON-3001,Monitor 27,3
```

```bash
mkdir -p src/main/java/com/aurora/app src/test/java/com/aurora/app
```

### Paso 1. El importador

**Archivo:** `src/main/java/com/aurora/app/ImportadorInventario.java`

```java
package com.aurora.app;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

import com.aurora.datos.ProductoDao;
import com.aurora.datos.ProductoDao.Producto;

public class ImportadorInventario {

    public record Resultado(int importados, List<String> rechazados) {}

    private static final Pattern SKU = Pattern.compile("[A-Z]{3}-\\d{4}");

    private final ProductoDao dao;

    public ImportadorInventario(ProductoDao dao) {
        this.dao = dao;
    }

    public Resultado importar(Path csv) throws IOException, SQLException {
        int importados = 0;
        List<String> rechazados = new ArrayList<>();
        List<String> lineas = Files.readAllLines(csv, StandardCharsets.UTF_8);
        for (String linea : lineas.subList(1, lineas.size())) {
            String[] c = linea.split(",");
            if (c.length != 3 || !SKU.matcher(c[0]).matches() || !c[2].matches("\\d+")) {
                rechazados.add(linea);
                continue;
            }
            dao.insertar(new Producto(c[0], c[1], Integer.parseInt(c[2])));
            importados++;
        }
        return new Resultado(importados, rechazados);
    }
}
```

El importador **no** sabe de bases de datos: solo conoce `ProductoDao`. Valida cada línea antes de tocar la base y devuelve un `Resultado` con lo que importó y lo que rechazó, para que quien lo use decida qué hacer con los rechazados.

### Paso 2. La prueba antes que el main

`@TempDir` le pide a JUnit una carpeta temporal que se borra al terminar: la prueba crea su propio CSV y no depende de archivos sueltos en tu disco.

**Archivo:** `src/test/java/com/aurora/app/ImportadorInventarioTest.java`

```java
package com.aurora.app;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import com.aurora.datos.ProductoDao;

class ImportadorInventarioTest {

    @Test
    void importaLasValidasYReportaLasMalas(@TempDir Path carpeta) throws Exception {
        Path csv = carpeta.resolve("inv.csv");
        Files.write(csv, List.of(
                "sku,nombre,stock",
                "TEC-1042,Teclado,15",
                "mouse,Mouse,40",
                "MON-3001,Monitor,-2",
                "MON-3002,Monitor 27,3"));

        try (Connection c = DriverManager.getConnection("jdbc:h2:mem:imp;DB_CLOSE_DELAY=0", "sa", "")) {
            ProductoDao dao = new ProductoDao(c);
            dao.crearTabla();

            ImportadorInventario.Resultado r = new ImportadorInventario(dao).importar(csv);

            assertEquals(2, r.importados());
            assertEquals(List.of("mouse,Mouse,40", "MON-3001,Monitor,-2"), r.rechazados());
            assertEquals(15, dao.buscar("TEC-1042").orElseThrow().stock());
        }
    }
}
```

### Paso 3. El punto de entrada

**Archivo:** `src/main/java/com/aurora/app/AuroraApp.java`

```java
package com.aurora.app;

import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;

import com.aurora.datos.ProductoDao;

public class AuroraApp {
    public static void main(String[] args) throws Exception {
        Path csv = Path.of(args.length > 0 ? args[0] : "inventario.csv");
        try (Connection c = DriverManager.getConnection("jdbc:h2:mem:aurora", "sa", "")) {
            ProductoDao dao = new ProductoDao(c);
            dao.crearTabla();
            ImportadorInventario.Resultado r = new ImportadorInventario(dao).importar(csv);
            System.out.println("Importados: " + r.importados());
            System.out.println("Rechazados: " + r.rechazados());
            System.out.println("TEC-1042 -> " + dao.buscar("TEC-1042").orElseThrow());
        }
    }
}
```

Y en `build.gradle.kts`, apunta la aplicación a la nueva clase:

```kotlin
application {
    mainClass = "com.aurora.app.AuroraApp"
}
```

### Paso 4. Construye desde cero y ejecuta

```bash
./gradlew clean build --console=plain
./gradlew run --args="inventario.csv" -q
```

`clean` borra todo lo compilado antes: así compruebas que el proyecto se construye desde cero, como lo haría un servidor de integración continua.

**Salida real (resumida):**
```text
ImportadorInventarioTest > importaLasValidasYReportaLasMalas(Path) PASSED
ProductoDaoTest > laInyeccionSqlNoDevuelveNada() PASSED
ProductoDaoTest > trasladoInvalidoNoDejaNadaAMedias() PASSED
ProductoDaoTest > trasladoValidoMueveLasUnidades() PASSED
NivelClienteTest > calculaElDescuento(NivelCliente, long, long) > ORO sobre 98900 centavos descuenta 14835 PASSED
NivelClienteTest > calculaElDescuento(NivelCliente, long, long) > PLATA sobre 98900 centavos descuenta 7912 PASSED
NivelClienteTest > calculaElDescuento(NivelCliente, long, long) > BASE sobre 98900 centavos descuenta 0 PASSED
NivelClienteTest > calculaElDescuento(NivelCliente, long, long) > ORO sobre 1 centavos descuenta 0 PASSED
ServicioPedidosTest > rechazaCantidadCero() PASSED
ServicioPedidosTest > confirmaYRetiraDelInventario() PASSED
ServicioPedidosTest > sinStockNoRetiraNada() PASSED
BUILD SUCCESSFUL in 8s

Importados: 3
Rechazados: [monitor,Monitor 24,5, AUD-0420,Audífonos,-1]
TEC-1042 -> Producto[sku=TEC-1042, nombre=Teclado mecánico, stock=15]
```

### Paso 5. Lista de verificación de entrega

Antes de dar el proyecto por terminado, comprueba cada punto. Todos se verifican con un comando o mirando un archivo:

| # | Criterio | Cómo lo compruebas |
|---|---|---|
| 1 | Construye desde cero sin errores | `./gradlew clean build` termina en `BUILD SUCCESSFUL`. |
| 2 | Todas las pruebas pasan | 11 pruebas `PASSED`, 0 `FAILED`. |
| 3 | El Wrapper está versionado | `git status` muestra `gradlew`, `gradlew.bat` y `gradle/wrapper/` como archivos del repositorio. |
| 4 | Nada de SQL concatenado | Buscar `" + ` dentro de cadenas SQL no devuelve nada; todo usa `?`. |
| 5 | Dinero en centavos o `BigDecimal` | No hay `double` para precios en `src/main`. |
| 6 | Recursos cerrados | Cada `Connection`, `PreparedStatement`, `ResultSet` y archivo está en un `try (...)`. |
| 7 | Entradas inválidas rechazadas con mensaje | `inventario.csv` con datos malos produce `Rechazados: [...]`, no una excepción sin explicar. |
| 8 | El jar existe | `build/libs/aurora-java.jar` está generado. |

Con esto el curso de Java está completo. El siguiente paso natural es **Spring Boot**: hará por ti la inyección de dependencias que hiciste a mano en `ServicioPedidos`, la gestión de conexiones y transacciones del Taller 6, y expondrá este mismo dominio como una API HTTP.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| `NoSuchFileException: inventario.csv` | `./gradlew run` se ejecuta desde la carpeta del proyecto | El CSV debe estar en la raíz de `aurora-java`, junto a `build.gradle.kts`. |
| `Unique index or primary key violation` | El CSV tiene un SKU repetido | Es correcto que falle: la clave primaria protege los datos. Como reto, cuéntalo como rechazado. |
| Las tildes salen mal en la salida de `run` | La consola no está en UTF-8 | En Windows, `chcp 65001` antes de ejecutar. |
| Solo pasan 8 pruebas | No copiaste las pruebas del Taller 6 | `ProductoDaoTest` debe estar en `src/test/java/com/aurora/datos`. |

### Retos para afianzar

1. Haz que el importador trate los SKU duplicados como rechazados en lugar de lanzar la excepción, y escribe la prueba primero.
2. Genera una distribución instalable con `./gradlew installDist` y ejecútala desde `build/install/aurora-java/bin/`.
3. Construye un runtime con `jlink` para esta aplicación, como en el Taller 9. Pista: `jdeps --print-module-deps` necesita ver también el jar de H2.
