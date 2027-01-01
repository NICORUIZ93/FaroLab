# Módulo 8: Persistencia SQL directa con JDBC y transacciones ACID

**Al terminar podrás** guardar y consultar datos en una base de datos desde Java, de forma segura.

**Vienes de:** [Módulo 7: Dobles de prueba y aislamiento con Mockito](/curso/java/7).

**Sigues con:** [Módulo 9: Mapeo objeto-relacional con JPA e Hibernate](/curso/java/9).

## Aprende construyendo

### Tema 1: Conexión JDBC (DriverManager/DataSource) y cierre seguro de recursos · Integración · 60 min

#### Explicación

Una **base de datos** guarda la información en tablas y se le habla con el lenguaje **SQL**. **JDBC** es la parte de Java que envía ese SQL. El **driver** es la librería que traduce para un motor concreto: aquí **H2**, una base pequeña para practicar.

Tres objetos hacen el trabajo:

- `Connection`: la conexión.
- `PreparedStatement`: la orden SQL.
- `ResultSet`: las filas que devuelve.

Los tres se cierran solos si se abren con `try (...)`. Para practicar se usa `DriverManager.getConnection(...)`; en un servidor se usa un **`DataSource`**, que reutiliza conexiones ya abiertas.

#### Ejemplos

```animacion
j08-jdbc-conexion
```

[Laboratorio visual interactivo: Anatomía de JDBC y transacciones](/visuals/temas/java/modulo-17-jdbc-transaccion.html)

**Archivos del proyecto `tienda-datos`** (una carpeta nueva; al instalar Gradle queda disponible el comando `gradle`):

`settings.gradle.kts`, en la raíz:

```kotlin
rootProject.name = "tienda-datos"
```

`build.gradle.kts`, en la raíz. El plugin `application` compila el proyecto, `repositories` dice de dónde se baja H2 y la tarea `runJdbc` ejecuta la demo:

```kotlin
plugins {
    application
}

repositories {
    mavenCentral()
}

dependencies {
    implementation("com.h2database:h2:2.5.252")
}

java {
    toolchain { languageVersion = JavaLanguageVersion.of(25) }
}

// Tarea propia: ejecuta la demo con `gradle runJdbc`
tasks.register<JavaExec>("runJdbc") {
    // Ejecuta con el mismo JDK 25 que compila, aunque Gradle use otro
    javaLauncher = javaToolchains.launcherFor(java.toolchain)
    classpath = sourceSets["main"].runtimeClasspath
    mainClass = "com.aurora.jdbc.DemoJdbcTienda"
}
```

El código va en `src/main/java/com/aurora/jdbc/DemoJdbcTienda.java`. El archivo completo está en la «Red de seguridad» del tema 4: cópialo desde el principio y en cada tema mira la parte que se explica.

Así se crea la tabla dentro de ese archivo:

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
gradle runJdbc
```

```salida
> Task :runJdbc
CAF-001 tras rollback (debe seguir en 5): Producto[sku=CAF-001, nombre=Café de Origen 250g, precioCentavos=1490, stock=5]
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Crea el proyecto `tienda-datos` con la dependencia `com.h2database:h2:2.5.252`.
2. **Rompe y comprueba · 2 min:** quita `;DB_CLOSE_DELAY=-1` de la URL H2, abre dos `try (Connection ...)` consecutivos creando la tabla en el primero y haciendo `SELECT` en el segundo; verifica el error `Table "PRODUCTOS" not found` antes de restaurar `;DB_CLOSE_DELAY=-1`.

---

### Tema 2: PreparedStatement frente a concatenación: prevención real de SQL Injection · Integración · 60 min

#### Explicación

Nunca armes el SQL pegando lo que escribió el usuario:

`"... WHERE nombre = '" + filtro + "'"`

Si escribe `' OR '1'='1`, la condición pasa a ser siempre verdadera y salen todas las filas. Esto se llama **inyección SQL**.

Con **`PreparedStatement`** la orden lleva huecos `?` y los datos se entregan aparte: `ps.setString(1, entrada)`. La base de datos los trata como datos, nunca como órdenes.

- `executeQuery()` es para `SELECT` y devuelve filas.
- `executeUpdate()` es para `INSERT`, `UPDATE` y `DELETE` y devuelve cuántas filas cambió.

#### Ejemplos

```animacion
j08-jdbc-sqli
```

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

1. **Rompe y comprueba · 2 min:** pasa `"CAF-001' OR '1'='1"` a `buscarPorSku` y confirma que el `PreparedStatement` sigue devolviendo `encontrado=false` porque busca un SKU literal con comillas.

---

### Tema 3: El patrón DAO: aislar SQL y mapear ResultSet a records del dominio · Integración · 60 min

#### Explicación

Si el SQL está repartido por todo el programa, cambiar una tabla obliga a buscar en muchos sitios. Un **DAO** (*Data Access Object*) es una clase que reúne todo el SQL de una cosa, como `ProductoDao`.

El DAO lee cada fila del `ResultSet` y la convierte en un `record` `Producto`. El resto del programa trabaja con productos, no con filas ni nombres de columnas.

#### Ejemplos

```animacion
j08-jdbc-dao
```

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
3. **Rompe y comprueba · 2 min:** cambia temporalmente `"precio_centavos"` por `"precio"` dentro de `mapearLista`, ejecuta `gradle runJdbc` y observa el `JdbcSQLSyntaxErrorException: Column "precio" not found` antes de restaurarlo.

---

### Tema 4: Transacciones ACID en JDBC: setAutoCommit(false), commit y rollback · Integración · 60 min

#### Explicación

Una **transacción** es un grupo de cambios que se hacen todos o ninguno. Sin ella, si un pedido descuenta el café y falla al descontar el pan, el café queda descontado.

Por defecto cada orden se guarda sola (*autocommit*). Para agruparlas:

1. `conn.setAutoCommit(false)`
2. ejecuta los cambios dentro de `try`
3. `conn.commit()` si todo salió bien
4. `conn.rollback()` en el `catch` para deshacer
5. `conn.setAutoCommit(true)` en `finally`

#### Ejemplos

```animacion
j08-jdbc-tx
```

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

1. **Rompe y comprueba · 2 min:** comenta temporalmente `conn.rollback();` dentro del `catch`, vuelve a ejecutar `gradle runJdbc` y comprueba cómo `CAF-001` queda en `stock=3` a pesar del error en `PAN-002`. Restaura `conn.rollback();`.

---

### Tema 5: Prueba en caliente contra H2 real: alta, consulta y rollback ante falta de stock · Integración · 60 min

#### Explicación

Ahora lo pruebas contra una base H2 real, no contra un mock. Así actúan las reglas de la tabla, como `CHECK (stock >= 0)` o la **clave primaria** (la columna que no se puede repetir).

Fíjate en `UPDATE ... WHERE sku = ? AND stock >= ?`: comprueba y descuenta en un solo paso. Si primero leyeras el stock y después descontaras, dos compras al mismo tiempo podrían vender la misma última unidad.

#### Ejemplos

```animacion
j08-jdbc-h2-vivo
```

```bash
gradle runJdbc
```

```salida
CAF-001 tras commit válido (debe bajar a 3): Producto[sku=CAF-001, nombre=Café de Origen 250g, precioCentavos=1490, stock=3]
PAN-002 tras commit válido (debe bajar a 1): Producto[sku=PAN-002, nombre=Pan de Masa Madre, precioCentavos=850, stock=1]
```

#### Comprueba que funciona

1. Verifica las dos últimas líneas de `gradle runJdbc`: tras el pedido válido `(CAF-001: 2, PAN-002: 1)`, los saldos quedan exactamente en `3` y `1`.
2. **Rompe y comprueba · 2 min:** intenta insertar un producto inicial con stock `-1` en `inicializarEsquemaYDatos` y confirma que H2 rechaza la fila lanzando `Check constraint violation`. Restaura el valor positivo.

---

## Taller 8: ProductoDao sobre H2 con transacciones y rollback en vivo

**Objetivo:** ejecutar de extremo a extremo la demostración real de `DemoJdbcTienda` contra **H2 2.5** y validar las tres propiedades críticas: seguridad frente a SQLi, rollback tras fallo y commit atómico.

1. Compila y ejecuta el laboratorio `tienda-datos`:

```bash
gradle runJdbc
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

```practica
id: jv8-prepared
pregunta: ¿Qué previene el ataque de SQL Injection al pasar datos a una consulta?
texto: PreparedStatement
texto: consultas parametrizadas
texto: consultas preparadas
texto: prepared statements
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
