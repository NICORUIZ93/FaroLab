# Módulo 8: Persistencia SQL directa con JDBC y transacciones ACID

**Objetivo:** conectar **Java 25** directamente con una base de datos relacional real (**H2 2.5** / PostgreSQL) mediante **JDBC**, cerrar conexiones sin fugas, bloquear inyecciones SQL con `PreparedStatement`, encapsular el SQL dentro de un DAO y ejecutar transacciones atómicas (`commit` y `rollback`) en vivo.

**Vienes de:** [Módulo 7: Dobles de prueba y aislamiento con Mockito](/curso/java/7).

**Sigues con:** [Módulo 9: Mapeo objeto-relacional con JPA e Hibernate](/curso/java/9).

## Aprende construyendo

### Tema 1: Conexión JDBC (DriverManager/DataSource) y cierre seguro de recursos · Integración · 60 min

#### Explicación

Todo acceso de Java a una base de datos SQL —incluso cuando luego uses Spring Data JPA— termina hablando a través de **JDBC** (*Java Database Connectivity*). Tu código Java usa interfaces estándar de `java.sql` (`Connection`, `PreparedStatement`, `ResultSet`), y el **driver** de cada motor (H2 en desarrollo/pruebas o PostgreSQL en producción) traduce esas llamadas al protocolo binario de la base de datos.

En desarrollo o herramientas CLI puedes abrir conexiones con `DriverManager.getConnection(url, usuario, clave)`. En servidores web se usa un **`DataSource`** respaldado por un *pool* de conexiones reutilizables (como HikariCP). En ambos casos, `Connection`, `PreparedStatement` y `ResultSet` implementan `AutoCloseable`: deben abrirse dentro de **`try-with-resources`** para evitar fugas de descriptores si ocurre una `SQLException`.

#### Ejemplos

```animacion
j08-jdbc-conexion
```

[Laboratorio visual interactivo: Anatomía de JDBC y transacciones](/visuals/temas/java/modulo-17-jdbc-transaccion.html)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `com.h2database:h2:2.5.252` | Aporta el driver JDBC real en tiempo de ejecución | `DriverManager.getConnection` lanza `No suitable driver found` |
| `try (Connection conn = ...)` | Cierra `ResultSet`, `Statement` y `Connection` en orden inverso incluso ante fallos | Agotas las conexiones permitidas por la BD bajo carga o errores |
| `DB_CLOSE_DELAY=-1` (en H2 en memoria) | Mantiene viva la BD en memoria mientras exista el proceso JVM | H2 destruye tablas y filas al cerrar la primera conexión |

**Archivo — `build.gradle.kts` mínimo para JDBC con H2 2.5 y conexión segura:**

```kotlin
dependencies {
    implementation("com.h2database:h2:2.5.252")
}
```

```java
// DB_CLOSE_DELAY=-1 mantiene la BD H2 en memoria viva entre conexiones mientras viva el proceso
String url = "jdbc:h2:mem:aurora_jdbc;DB_CLOSE_DELAY=-1";
// try-with-resources cierra Statement y Connection en orden inverso incluso si falla el SQL
try (Connection conn = DriverManager.getConnection(url, "sa", "");
     Statement st = conn.createStatement()) {
    st.execute("""
            CREATE TABLE IF NOT EXISTS productos (
                sku VARCHAR(20) PRIMARY KEY,
                nombre VARCHAR(120) NOT NULL,
                precio_centavos BIGINT NOT NULL,
                stock INT NOT NULL CHECK (stock >= 0) -- Barrera final en SQL contra saldos negativos
            )
            """);
}
```

```bash
JAVA_HOME=/opt/homebrew/opt/openjdk@25/libexec/openjdk.jdk/Contents/Home gradle runJdbc
```

```salida
> Task :runJdbc
CAF-001 tras rollback (debe seguir en 5): Producto[sku=CAF-001, nombre=Café de Origen 250g, precioCentavos=1490, stock=5]
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Crea el proyecto `tienda-datos` con la dependencia `com.h2database:h2:2.5.252`.
2. Ejecuta `gradle runJdbc` y comprueba que la tabla `productos` se crea con la restricción `CHECK (stock >= 0)`.
3. **Rompe y comprueba · 2 min:** quita `;DB_CLOSE_DELAY=-1` de la URL H2, abre dos `try (Connection ...)` consecutivos creando la tabla en el primero y haciendo `SELECT` en el segundo; verifica el error `Table "PRODUCTOS" not found` antes de restaurar `;DB_CLOSE_DELAY=-1`.

---

### Tema 2: PreparedStatement frente a concatenación: prevención real de SQL Injection · Integración · 60 min

#### Explicación

Nunca construyas sentencias SQL concatenando cadenas que llegan del usuario (`"... WHERE nombre = '" + filtro + "'"`). Si alguien escribe `' OR '1'='1`, modifica la estructura lógica de la consulta y la base de datos devuelve **toda la tabla**, o peor aún, permite manipular registros completos.

Un **`PreparedStatement`** envía primero la plantilla SQL compilada con marcadores posicionales **`?`** (`SELECT ... WHERE sku = ?`) y después vincula los parámetros tipados (`ps.setString(1, entrada)`). El motor de base de datos trata el parámetro estrictamente como un valor literal, nunca como código SQL ejecutable, neutralizando el ataque por diseño.

#### Ejemplos

```animacion
j08-jdbc-sqli
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  In["Entrada maliciosa: ' OR '1'='1"] --> Stmt["Statement concatenado (INSEGURO)"]
  In --> Prep["PreparedStatement con '?' (SEGURO)"]
  Stmt --> Leak["Ejecuta OR '1'='1' -> expone filas=2"]
  Prep --> Safe["Busca SKU literal -> encontrado=false"]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| Marcador `?` en SQL | Separa la gramática SQL de los datos del usuario | La base de datos interpreta comillas y operadores como comandos |
| `ps.setString(1, sku)` / `ps.setInt(...)` | Envía tipo y longitud exactos al driver JDBC | Riesgo de conversión ambigua o inyección |
| `executeQuery()` vs `executeUpdate()` | `SELECT` devuelve cursor `ResultSet`; `INSERT/UPDATE/DELETE` devuelve conteo de filas | Error SQL en tiempo de ejecución si llamas al método equivocado |

**Comparación real incluida en `DemoJdbcTienda.java`:**

```java
String ataque = "' OR '1'='1";
// INSEGURO: concatenar texto altera la consulta y expone todas las filas
List<Producto> expuestos = dao.buscarInseguroPorNombre(conn, ataque);
System.out.println("SQLi con concatenación (' OR '1'='1): filas=" + expuestos.size());

// SEGURO: PreparedStatement con '?' trata el parámetro como valor literal, nunca como SQL
Optional<Producto> seguro = dao.buscarPorSku(conn, ataque);
System.out.println("PreparedStatement con '?': encontrado=" + seguro.isPresent());
```

```bash
gradle runJdbc
```

```salida
SQLi con concatenación (' OR '1'='1): filas=2
PreparedStatement con '?': encontrado=false
```

#### Comprueba que funciona

1. Observa en la salida que la consulta concatenada expuso ambos productos (`filas=2`) ante el texto `' OR '1'='1`.
2. Comprueba que `buscarPorSku` usando `PreparedStatement` devolvió `encontrado=false`.
3. **Rompe y comprueba · 2 min:** pasa `"CAF-001' OR '1'='1"` a `buscarPorSku` y confirma que el `PreparedStatement` sigue devolviendo `encontrado=false` porque busca un SKU literal con comillas.

---

### Tema 3: El patrón DAO: aislar SQL y mapear ResultSet a records del dominio · Integración · 60 min

#### Explicación

Esparcir sentencias `SELECT` y `ResultSet` por toda la lógica de negocio vuelve imposible probar ni cambiar una tabla más adelante. El patrón **DAO** (*Data Access Object*, como `ProductoDao`) concentra todo el SQL de una entidad en una sola clase: recibe datos del dominio, ejecuta SQL parametrizado y **materializa** cada fila del `ResultSet` en un `record` inmutable (`Producto`) antes de cerrar el cursor.

El resto de la aplicación nunca ve un `ResultSet` ni conoce el nombre de las columnas (`precio_centavos` vs `precioCentavos`): solo trabaja con `Optional<Producto>` y `List<Producto>`.

#### Ejemplos

```animacion
j08-jdbc-dao
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `record Producto(...)` | Transporta una fila inmutable fuera del DAO sin dependencias de `java.sql` | Acoplarías controladores o servicios al ciclo de vida de `ResultSet` |
| `Optional<Producto>` | Expresa explícitamente que un SKU puede no existir en la tabla | Devolver `null` provoca `NullPointerException` en el llamador |
| `mapearLista(ResultSet rs)` | Reutiliza en un único helper la conversión de columnas SQL a Java | Duplicarías `rs.getString(...)` en cada consulta del DAO |

**Mapeo limpio dentro de `ProductoDao`:**

```java
// Convierte el cursor ResultSet en records inmutables ANTES de cerrar el try-with-resources
private List<Producto> mapearLista(ResultSet rs) throws SQLException {
    List<Producto> resultado = new ArrayList<>();
    while (rs.next()) {
        resultado.add(new Producto(
                rs.getString("sku"),
                rs.getString("nombre"),
                rs.getLong("precio_centavos"),
                rs.getInt("stock")
        ));
    }
    return resultado;
}
```

```bash
gradle runJdbc
```

```salida
CAF-001 tras rollback (debe seguir en 5): Producto[sku=CAF-001, nombre=Café de Origen 250g, precioCentavos=1490, stock=5]
```

#### Comprueba que funciona

1. Revisa que `ProductoDao` no devuelve `ResultSet` ni `PreparedStatement` en ningún método público.
2. Verifica que los nombres exactos de columna (`precio_centavos`) coinciden con la definición `CREATE TABLE`.
3. **Rompe y comprueba · 2 min:** cambia temporalmente `"precio_centavos"` por `"precio"` dentro de `mapearLista`, ejecuta `gradle runJdbc` y observa el `JdbcSQLNonTransientException: Column "PRECIO" not found` antes de restaurarlo.

---

### Tema 4: Transacciones ACID en JDBC: setAutoCommit(false), commit y rollback · Integración · 60 min

#### Explicación

Por defecto, JDBC viene con **`autoCommit = true`**: cada sentencia `UPDATE` se confirma en disco inmediatamente. Si un pedido descuenta 2 bolsas de café (`CAF-001`) y luego falla al descontar 99 panes (`PAN-002`), sin transacción el cliente pierde el stock del café aunque el pedido falló.

Para garantizar **atomicidad** (todo o nada), llamas a **`conn.setAutoCommit(false)`**, ejecutas todas las escrituras dentro de `try`, confirmas el lote completo con **`conn.commit()`**, deshaces todo con **`conn.rollback()`** dentro del `catch`, y restauras `autoCommit` en el bloque `finally`.

#### Ejemplos

```animacion
j08-jdbc-tx
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart TD
  Start["conn.setAutoCommit(false)"] --> Op1["UPDATE CAF-001 (-2)"]
  Op1 --> Op2{"UPDATE PAN-002 (-99)"}
  Op2 -->|"Falla sin stock"| Rb["catch -> conn.rollback() (CAF-001 vuelve a 5)"]
  Op2 -->|"Ambas OK"| Cm["conn.commit() (cambios confirmados)"]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `conn.setAutoCommit(false)` | Agrupa múltiples sentencias SQL en una única unidad atómica | Cada `executeUpdate()` queda grabado aunque el siguiente paso falle |
| `conn.rollback()` en `catch` | Revierte la BD al estado exacto previo al inicio de la transacción | Quedan escrituras a medias (`CAF-001` descontado sin pedido) |
| `finally { conn.setAutoCommit(...) }` | Devuelve la conexión en su estado original si proviene de un pool | Siguientes usuarios de la conexión heredarían transacciones abiertas |

**Archivo completo en `Red de seguridad` — `DemoJdbcTienda.java`:**

<details>
<summary>Red de seguridad: comparar con el archivo completo — DemoJdbcTienda.java</summary>

```java
package com.aurora.jdbc;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

public class DemoJdbcTienda {

    public record Producto(String sku, String nombre, long precioCentavos, int stock) {
    }

    static class ProductoDao {
        void inicializarEsquemaYDatos(Connection conn) throws SQLException {
            try (Statement st = conn.createStatement()) {
                st.execute("""
                        CREATE TABLE IF NOT EXISTS productos (
                            sku VARCHAR(20) PRIMARY KEY,
                            nombre VARCHAR(120) NOT NULL,
                            precio_centavos BIGINT NOT NULL,
                            stock INT NOT NULL CHECK (stock >= 0)
                        )
                        """);
                st.execute("DELETE FROM productos");
            }
            String insertSql = "INSERT INTO productos (sku, nombre, precio_centavos, stock) VALUES (?, ?, ?, ?)";
            try (PreparedStatement ps = conn.prepareStatement(insertSql)) {
                ps.setString(1, "CAF-001");
                ps.setString(2, "Café de Origen 250g");
                ps.setLong(3, 1490L);
                ps.setInt(4, 5);
                ps.executeUpdate();

                ps.setString(1, "PAN-002");
                ps.setString(2, "Pan de Masa Madre");
                ps.setLong(3, 850L);
                ps.setInt(4, 2);
                ps.executeUpdate();
            }
        }

        List<Producto> buscarInseguroPorNombre(Connection conn, String filtro) throws SQLException {
            String sql = "SELECT sku, nombre, precio_centavos, stock FROM productos WHERE nombre = '" + filtro + "'";
            try (Statement st = conn.createStatement();
                 ResultSet rs = st.executeQuery(sql)) {
                return mapearLista(rs);
            }
        }

        Optional<Producto> buscarPorSku(Connection conn, String sku) throws SQLException {
            String sql = "SELECT sku, nombre, precio_centavos, stock FROM productos WHERE sku = ?";
            try (PreparedStatement ps = conn.prepareStatement(sql)) {
                ps.setString(1, sku);
                try (ResultSet rs = ps.executeQuery()) {
                    List<Producto> lista = mapearLista(rs);
                    return lista.isEmpty() ? Optional.empty() : Optional.of(lista.getFirst());
                }
            }
        }

        void descontarStock(Connection conn, String sku, int cantidad) throws SQLException {
            // AND stock >= ? valida y descuenta atómicamente en BD evitando lecturas obsoletas
            String sql = "UPDATE productos SET stock = stock - ? WHERE sku = ? AND stock >= ?";
            try (PreparedStatement ps = conn.prepareStatement(sql)) {
                ps.setInt(1, cantidad);
                ps.setString(2, sku);
                ps.setInt(3, cantidad);
                int actualizadas = ps.executeUpdate();
                if (actualizadas == 0) {
                    throw new IllegalStateException("Sin stock suficiente para " + sku + " (pedido=" + cantidad + ")");
                }
            }
        }

        void transferirPedidoAtomico(Connection conn, String sku1, int cant1, String sku2, int cant2) throws SQLException {
            boolean autoCommitOriginal = conn.getAutoCommit();
            conn.setAutoCommit(false); // Agrupa ambos UPDATE en una sola transacción ACID
            try {
                descontarStock(conn, sku1, cant1);
                descontarStock(conn, sku2, cant2);
                conn.commit(); // Solo persiste cambios si ambos productos tuvieron stock
            } catch (RuntimeException | SQLException error) {
                conn.rollback(); // Revierte CAF-001 si falló PAN-002
                throw error;
            } finally {
                conn.setAutoCommit(autoCommitOriginal); // Deja la conexión limpia para reutilizarla
            }
        }

        private List<Producto> mapearLista(ResultSet rs) throws SQLException {
            List<Producto> resultado = new ArrayList<>();
            while (rs.next()) {
                resultado.add(new Producto(
                        rs.getString("sku"),
                        rs.getString("nombre"),
                        rs.getLong("precio_centavos"),
                        rs.getInt("stock")
                ));
            }
            return resultado;
        }
    }

    public static void main(String[] args) throws SQLException {
        String url = "jdbc:h2:mem:aurora_jdbc;DB_CLOSE_DELAY=-1";
        ProductoDao dao = new ProductoDao();

        try (Connection conn = DriverManager.getConnection(url, "sa", "")) {
            dao.inicializarEsquemaYDatos(conn);

            String ataque = "' OR '1'='1";
            List<Producto> expuestos = dao.buscarInseguroPorNombre(conn, ataque);
            System.out.println("SQLi con concatenación (' OR '1'='1): filas=" + expuestos.size());

            Optional<Producto> seguro = dao.buscarPorSku(conn, ataque);
            System.out.println("PreparedStatement con '?': encontrado=" + seguro.isPresent());

            try {
                dao.transferirPedidoAtomico(conn, "CAF-001", 2, "PAN-002", 99);
            } catch (IllegalStateException error) {
                System.out.println("Rollback ejecutado: " + error.getMessage());
            }
            System.out.println("CAF-001 tras rollback (debe seguir en 5): " + dao.buscarPorSku(conn, "CAF-001").orElseThrow());

            dao.transferirPedidoAtomico(conn, "CAF-001", 2, "PAN-002", 1);
            System.out.println("CAF-001 tras commit válido (debe bajar a 3): " + dao.buscarPorSku(conn, "CAF-001").orElseThrow());
            System.out.println("PAN-002 tras commit válido (debe bajar a 1): " + dao.buscarPorSku(conn, "PAN-002").orElseThrow());
        }
    }
}
```

</details>

```bash
gradle runJdbc
```

```salida
Rollback ejecutado: Sin stock suficiente para PAN-002 (pedido=99)
CAF-001 tras rollback (debe seguir en 5): Producto[sku=CAF-001, nombre=Café de Origen 250g, precioCentavos=1490, stock=5]
```

#### Comprueba que funciona

1. Observa cómo tras fallar `PAN-002 (pedido=99)`, la consulta posterior confirma que `CAF-001` volvió intacto a `stock=5`.
2. Revisa que `conn.setAutoCommit(autoCommitOriginal)` se ejecuta siempre en `finally`.
3. **Rompe y comprueba · 2 min:** comenta temporalmente `conn.rollback();` dentro del `catch`, vuelve a ejecutar `gradle runJdbc` y comprueba cómo `CAF-001` queda en `stock=3` a pesar del error en `PAN-002`. Restaura `conn.rollback();`.

---

### Tema 5: Prueba en caliente contra H2 real: alta, consulta y rollback ante falta de stock · Integración · 60 min

#### Explicación

Al ejecutar operaciones contra un motor SQL real (y no contra mocks en RAM), validas restricciones reales de tabla (`CHECK (stock >= 0)`, llaves primarias `PRIMARY KEY`), la atomicidad en el motor (`UPDATE ... WHERE sku = ? AND stock >= ?` evaluado atómicamente por fila) y el comportamiento exacto de tu código JDBC.

Con `AND stock >= ?` dentro del propio `UPDATE`, evitas condiciones de carrera (*race conditions*) que ocurrirían si leyeras el stock en Java con un `SELECT` antes de actualizar.

#### Ejemplos

```animacion
j08-jdbc-h2-vivo
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `WHERE sku = ? AND stock >= ?` | Valida y descuenta en una única operación atómica del motor SQL | Dos sesiones concurrentes podrían leer `stock=2` y dejarlo en negativo |
| `if (actualizadas == 0) throw ...` | Detecta que el SKU no existe o no tuvo stock suficiente | La transacción seguiría y confirmaría un descuento inexistente |
| `CHECK (stock >= 0)` | Última barrera en el esquema DDL contra datos corruptos | Un bug externo o manual podría insertar saldos negativos en BD |

```bash
gradle runJdbc
```

```salida
CAF-001 tras commit válido (debe bajar a 3): Producto[sku=CAF-001, nombre=Café de Origen 250g, precioCentavos=1490, stock=3]
PAN-002 tras commit válido (debe bajar a 1): Producto[sku=PAN-002, nombre=Pan de Masa Madre, precioCentavos=850, stock=1]
```

#### Comprueba que funciona

1. Verifica las dos últimas líneas de `gradle runJdbc`: tras el pedido válido `(CAF-001: 2, PAN-002: 1)`, los saldos quedan exactamente en `3` y `1`.
2. Prueba cambiar el segundo pedido a `PAN-002` con `2` unidades (quedando justo `0` disponibles) y valida que `CHECK (stock >= 0)` lo acepta.
3. **Rompe y comprueba · 2 min:** intenta insertar un producto inicial con stock `-1` en `inicializarEsquemaYDatos` y confirma que H2 rechaza la fila lanzando `Check constraint violation`. Restaura el valor positivo.

---

## Taller 8: ProductoDao sobre H2 con transacciones y rollback en vivo

**Objetivo:** ejecutar de extremo a extremo la demostración real de `DemoJdbcTienda` contra **H2 2.5** y validar las tres propiedades críticas: seguridad frente a SQLi, rollback tras fallo y commit atómico.

1. Compila y ejecuta el laboratorio `tienda-datos`:

```bash
JAVA_HOME=/opt/homebrew/opt/openjdk@25/libexec/openjdk.jdk/Contents/Home gradle runJdbc
```

2. Verifica la salida completa obtenida en laboratorio:

```salida
> Task :runJdbc
SQLi con concatenación (' OR '1'='1): filas=2
PreparedStatement con '?': encontrado=false
Rollback ejecutado: Sin stock suficiente para PAN-002 (pedido=99)
CAF-001 tras rollback (debe seguir en 5): Producto[sku=CAF-001, nombre=Café de Origen 250g, precioCentavos=1490, stock=5]
CAF-001 tras commit válido (debe bajar a 3): Producto[sku=CAF-001, nombre=Café de Origen 250g, precioCentavos=1490, stock=3]
PAN-002 tras commit válido (debe bajar a 1): Producto[sku=PAN-002, nombre=Pan de Masa Madre, precioCentavos=850, stock=1]

BUILD SUCCESSFUL
```

**Para ir más allá:** consulta el tutorial oficial de [Oracle JDBC Basics](https://docs.oracle.com/javase/tutorial/jdbc/basics/index.html) y el manual de [H2 Database SQL Grammar](https://h2database.com/html/grammar.html).

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: jv8-prepared
pregunta: ¿Qué previene el ataque de SQL Injection al pasar datos a una consulta?
texto: PreparedStatement
pista: Lo contrario de concatenar texto en el SQL.
paso: Concatenar la entrada del usuario en el SQL permite inyección.
paso: PreparedStatement envía los datos como parámetros separados, no como SQL.
```

```practica
id: jv8-tx
pregunta: Para que varias operaciones SQL sean todo-o-nada en JDBC, ¿qué haces primero?
opciones:
- Nada, JDBC ya es transaccional por defecto
- [x] setAutoCommit(false), y luego commit() o rollback()
- Abrir dos conexiones
- Usar Statement en vez de PreparedStatement
pista: Por defecto cada sentencia se confirma sola (autocommit).
paso: Con autocommit en true cada sentencia se confirma por separado.
paso: setAutoCommit(false) agrupa; commit confirma todo o rollback deshace todo.
```
