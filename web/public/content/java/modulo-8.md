# Módulo 8: Bases de datos desde Java: JDBC, transacciones y JPA

Conectas Java a una base de datos SQL de forma segura, agrupas operaciones en transacciones y conoces JPA/Hibernate y su trampa más común (N+1). Cierra con el **Taller 6**: un DAO de productos sobre H2 con transacciones que hacen rollback.

## Aprende construyendo

### Tema 1: Conexión JDBC, PreparedStatement y prevención real de SQL Injection · Intermedio · 50 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- abrir conexiones JDBC cerrándolas siempre con `try-with-resources`
- ejecutar `INSERT` y `SELECT` usando `PreparedStatement` con marcadores `?`
- explicar por qué `PreparedStatement` bloquea la inyección SQL frente a `Statement` concatenado

**Problema real:** Una consulta construida con `"SELECT * FROM productos WHERE sku = '" + sku + "'"` permite que un atacante envíe `' OR '1'='1` y extraiga toda la base de datos.

**Modelo mental:** `PreparedStatement` envía primero el plano de la consulta (`WHERE sku = ?`) al motor SQL y después entrega el parámetro por un canal separado de datos: el motor jamás interpreta el texto del usuario como comandos SQL.

#### Cómo funciona

```mermaid
flowchart LR
  App["Java PreparedStatement"] -->|"1. SQL fijo: WHERE sku = ?"| DB["Motor SQL (H2/PostgreSQL)"]
  App -->|"2. Dato puro: 'CAF-001'"| DB
  DB -->|"ResultSet tipado"| Rec["record ProductoFila"]
```

1. **Declarar dependencia H2 en Gradle:** `implementation("com.h2database:h2:2.3.232")` te da una BD SQL embebida en memoria lista sin instalar servidores.
2. **Usar `?` y `setString`/`setLong`:** Nunca concatenes variables dentro del SQL.
3. **Cerrar `Connection`, `PreparedStatement` y `ResultSet`:** Todos implementan `AutoCloseable` y deben vivir dentro de `try (...)`.

#### Conceptos clave
- **`PreparedStatement`:** Sentencia SQL precompilada que separa la estructura del comando de los valores de entrada, previniendo SQL Injection.
- **`ResultSet`:** Cursor que recorre fila por fila los resultados devueltos por una consulta `SELECT`.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

**Paso 1 — Agrega el driver H2 en `build.gradle.kts`** dentro de `dependencies {}`:

```kotlin
implementation("com.h2database:h2:2.3.232")
```

Y crea la carpeta del paquete JDBC:

```bash
mkdir -p src/main/java/com/aurora/jdbc
```

**Paso 2 — Escribe `src/main/java/com/aurora/jdbc/DemoJdbc.java`** dentro de `~/labs/java/tienda-aurora`:

```java
package com.aurora.jdbc;

import java.sql.*;

public class DemoJdbc {
    public static void main(String[] args) throws SQLException {
        String url = "jdbc:h2:mem:aurora;DB_CLOSE_DELAY=-1";
        try (Connection conn = DriverManager.getConnection(url, "sa", "")) {
            try (Statement st = conn.createStatement()) {
                st.execute("CREATE TABLE productos (sku VARCHAR(20) PRIMARY KEY, precio BIGINT NOT NULL)");
            }
            try (PreparedStatement ins = conn.prepareStatement("INSERT INTO productos (sku, precio) VALUES (?, ?)")) {
                ins.setString(1, "CAF-001");
                ins.setLong(2, 1490L);
                ins.executeUpdate();
            }
            String ataque = "' OR '1'='1";
            try (PreparedStatement sel = conn.prepareStatement("SELECT sku, precio FROM productos WHERE sku = ?")) {
                sel.setString(1, ataque);
                try (ResultSet rs = sel.executeQuery()) {
                    System.out.println("¿El ataque devolvió filas?: " + rs.next());
                }
            }
        }
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
gradle run -q -PmainClass=com.aurora.jdbc.DemoJdbc
```

El parámetro `ataque` se trata como texto literal `' OR '1'='1`, no coincide con `"CAF-001"`, y `rs.next()` devuelve `false` demostrando la inmunidad ante SQL Injection.

**Salida esperada:**
```text
¿El ataque devolvió filas?: false
```

> **Trampa común:** Recordar que en JDBC los índices de parámetros `?` y columnas de `ResultSet` empiezan en **`1`**, no en `0`.

**Si algo falla:**
- **`No suitable driver found for jdbc:h2`:** Agrega `implementation("com.h2database:h2:2.3.232")` a `build.gradle.kts`.

#### Ejercicio verificable 1
¿Por qué `PreparedStatement` con `?` impide la inyección SQL incluso si el usuario envía comillas y `OR 1=1`?

**Respuesta esperada:** Porque separa la estructura SQL de los datos y el motor trata los parámetros estrictamente como valores literales

</details>

### Tema 2: El patrón DAO: aislar el SQL del resto de tu aplicación · Intermedio · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- encapsular todas las consultas SQL de una tabla dentro de una clase DAO (*Data Access Object*)
- mapear filas de `ResultSet` a `record`s inmutables de dominio
- recibir un `DataSource` (pool de conexiones) en lugar de llamar a `DriverManager` en cada método

**Problema real:** Doce clases distintas tienen copiado el mismo `SELECT sku, precio FROM productos`; cuando renombras una columna, rompes doce archivos.

**Modelo mental:** Un **DAO** es la ventanilla única de archivos: tu lógica de negocio solo pide `dao.buscarPorSku("CAF-001")` y recibe `Optional<ProductoFila>` sin saber nada de SQL ni `ResultSet`.

#### Cómo funciona

```mermaid
flowchart LR
  Svc["Servicio de dominio"] -->|"Optional<ProductoFila>"| Dao["ProductoDao"]
  Dao -->|"PreparedStatement"| DS["DataSource / BD"]
```

1. **Definir el `record` de retorno:** `record ProductoFila(String sku, long precio)` desacopla el dominio del `ResultSet`.
2. **Inyectar `DataSource`:** En producción un pool como HikariCP implementa `DataSource` y reutiliza conexiones sin abrir TCP en cada consulta.
3. **Traducir `ResultSet` dentro del DAO:** Nunca devuelvas un `ResultSet` abierto fuera del método DAO porque su conexión se cerrará al salir del `try`.

#### Conceptos clave
- **DAO (Data Access Object):** Objeto que abstrae el acceso SQL a una tabla exponiendo métodos de dominio (`guardar`, `buscarPorSku`).
- **`DataSource`:** Fábrica estándar de conexiones JDBC respaldada normalmente por un pool de conexiones como HikariCP.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

**Paso 1 — Agrega el driver H2 en `build.gradle.kts`** dentro de `dependencies {}`:

```kotlin
implementation("com.h2database:h2:2.3.232")
```

Y crea la carpeta del paquete JDBC:

```bash
mkdir -p src/main/java/com/aurora/jdbc
```

**Paso 2 — Escribe `src/main/java/com/aurora/jdbc/ProductoDao.java`** dentro de `~/labs/java/tienda-aurora`:

```java
package com.aurora.jdbc;

import java.sql.*;
import java.util.Optional;
import javax.sql.DataSource;

public class ProductoDao {
    public record ProductoFila(String sku, long precioCentavos) {}

    private final DataSource dataSource;
    public ProductoDao(DataSource dataSource) { this.dataSource = dataSource; }

    public Optional<ProductoFila> buscarPorSku(String sku) throws SQLException {
        String sql = "SELECT sku, precio FROM productos WHERE sku = ?";
        try (Connection c = dataSource.getConnection();
             PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, sku);
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) return Optional.empty();
                return Optional.of(new ProductoFila(rs.getString("sku"), rs.getLong("precio")));
            }
        }
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
gradle compileJava
```

Si la fila existe, `buscarPorSku` la convierte en `ProductoFila` y cierra `ResultSet`, `PreparedStatement` y `Connection` en orden inverso antes de retornar.

**Salida esperada:**
```text
BUILD SUCCESSFUL (ProductoDao compilado limpio y listo para pruebas)
```

> **Trampa común:** Devolver el `ResultSet` directo desde el DAO: provoca `SQLException: ResultSet is closed` o fugas permanentes de conexiones del pool.

**Si algo falla:**
- **Pool agotado bajo carga:** Verifica que TODA llamada `dataSource.getConnection()` esté dentro de un bloque `try (...)`.

#### Ejercicio verificable 2
¿Por qué un método DAO debe mapear el `ResultSet` a un `record` antes de salir del bloque `try-with-resources`?

**Respuesta esperada:** Porque al salir del try-with-resources el ResultSet y la conexión se cierran y ya no pueden leerse

</details>

### Tema 3: Transacciones ACID en JDBC: autoCommit(false), commit y rollback · Avanzado · 50 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- desactivar `autoCommit` para agrupar múltiples escrituras en una unidad atómica
- hacer `commit()` solo si todos los pasos tienen éxito y `rollback()` ante cualquier error
- entender cómo `READ COMMITTED` protege contra lecturas sucias

**Problema real:** Se descuenta el stock de la bodega central, la red falla antes de registrar el pedido y las unidades desaparecen del inventario para siempre.

**Modelo mental:** Una transacción es un carrito de supermercado: puedes meter o sacar cambios mientras `autoCommit` está apagado; nada se vuelve visible ni definitivo hasta que pasas por caja (`commit()`), y si cancelas (`rollback()`), todo vuelve intacto a los estantes.

#### Cómo funciona

```mermaid
flowchart TD
  Beg["conn.setAutoCommit(false)"] --> U1["1. Descontar stock bodega A"]
  U1 --> U2["2. Insertar pedido"]
  U2 -->|"OK"| Com["conn.commit()"]
  U2 -->|"Error"| Rol["conn.rollback() -> todo intacto"]
```

1. **Apagar `autoCommit`:** `conn.setAutoCommit(false);` abre la transacción en la misma conexión `conn`.
2. **Ejecutar todos los pasos sobre la misma `Connection`:** Dos conexiones distintas nunca comparten transacción local.
3. **Confirmar o revertir siempre:** `conn.commit();` al final del `try` y `conn.rollback();` dentro del `catch`, restaurando `autoCommit(true)` en `finally`.

#### Conceptos clave
- **Atomicidad (A de ACID):** Garantía de que todas las operaciones de una transacción se confirman juntas o ninguna surte efecto.
- **`rollback()`:** Instrucción que deshace todos los cambios pendientes de la transacción actual ante un fallo.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

**Paso 1 — Agrega el driver H2 en `build.gradle.kts`** dentro de `dependencies {}`:

```kotlin
implementation("com.h2database:h2:2.3.232")
```

Y crea la carpeta del paquete JDBC:

```bash
mkdir -p src/main/java/com/aurora/jdbc
```

**Paso 2 — Escribe `src/main/java/com/aurora/jdbc/DemoTransaccion.java`** dentro de `~/labs/java/tienda-aurora`:

```java
package com.aurora.jdbc;

import java.sql.*;

public class DemoTransaccion {
    public static void main(String[] args) throws SQLException {
        try (Connection c = DriverManager.getConnection("jdbc:h2:mem:txdemo", "sa", "")) {
            try (Statement st = c.createStatement()) {
                st.execute("CREATE TABLE stock (sku VARCHAR(20) PRIMARY KEY, qty INT CHECK (qty >= 0))");
                st.execute("INSERT INTO stock VALUES ('CAF-001', 5)");
            }
            c.setAutoCommit(false);
            try (PreparedStatement ps = c.prepareStatement("UPDATE stock SET qty = qty - ? WHERE sku = ?")) {
                ps.setInt(1, 3); ps.setString(2, "CAF-001"); ps.executeUpdate();
                // Simulamos un segundo paso que falla por regla de negocio
                throw new IllegalStateException("Fallo en pasarela de pago");
            } catch (RuntimeException ex) {
                c.rollback();
                System.out.println("Rollback aplicado por: " + ex.getMessage());
            } finally {
                c.setAutoCommit(true);
            }
            try (Statement st = c.createStatement(); ResultSet rs = st.executeQuery("SELECT qty FROM stock WHERE sku='CAF-001'")) {
                rs.next();
                System.out.println("Stock conservado tras rollback: " + rs.getInt(1));
            }
        }
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
gradle run -q -PmainClass=com.aurora.jdbc.DemoTransaccion
```

El primer `UPDATE` descontó 3 unidades dentro de la transacción, pero al fallar el pago `c.rollback()` devolvió el stock exactamente a `5`.

**Salida esperada:**
```text
Rollback aplicado por: Fallo en pasarela de pago
Stock conservado tras rollback: 5
```

**Trampa común:** Abrir una segunda `Connection` para el segundo `UPDATE`: cada conexión tiene su propia transacción y el `rollback()` de la primera no deshace lo confirmado en la segunda.

**Si algo falla:**
- **Cambios guardados a pesar del error:** Verifica que llamaste a `conn.setAutoCommit(false)` ANTES del primer `executeUpdate()`.

#### Ejercicio verificable 3
¿Qué método de `java.sql.Connection` debes llamar antes de varias escrituras para que no se confirmen individualmente?

**Respuesta esperada:** setAutoCommit(false)

</details>

#### Detecta el error
Un método llama `optionalUsuario.get().getEmail()` sin verificar `isPresent()` ni usar `orElseThrow()`. ¿Qué excepción rompe la petición cuando no existe el registro?

### Tema 4: Entidades JPA, @Id y ciclo de vida del EntityManager · Intermedio · 50 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- anotar una clase entidad con `@Entity`, `@Table`, `@Id` y `@GeneratedValue`
- distinguir los 4 estados de una entidad: *transient*, *managed*, *detached* y *removed*
- entender cómo el *dirty checking* de Hibernate genera `UPDATE` automáticos al hacer commit

**Problema real:** Un desarrollador usa `record` para una `@Entity` o confunde cuándo hace falta llamar a `persist()` vs `merge()`, provocando errores de mapeo o actualizaciones perdidas.

**Modelo mental:** El `EntityManager` es una libreta de seguimiento: mientras una entidad está en estado *managed* dentro de una transacción, Hibernate compara su estado al inicio y al final y genera automáticamente el `UPDATE` SQL solo para los campos que cambiaron (*dirty checking*).

#### Cómo funciona

```mermaid
flowchart LR
  New["new Pedido() (Transient)"] -->|"persist()"| Man["Managed (en EntityManager)"]
  Man -->|"commit / close"| Det["Detached (fuera de sesión)"]
  Man -->|"remove()"| Rem["Removed (DELETE en commit)"]
```

1. **Incluir constructor vacío `protected`:** Hibernate instancia entidades mediante reflexión y requiere un constructor sin argumentos.
2. **Evitar `record` como `@Entity`:** Las entidades tienen identidad mutable y proxies; usa `class` para `@Entity` y `record` para DTOs de lectura.
3. **Configurar `ddl-auto` seguro:** En pruebas locales sirve `create-drop`, pero en producción usa siempre migraciones (Flyway) con `validate`.

#### Conceptos clave
- **Dirty checking:** Detección automática de cambios en entidades *managed* al cerrar la transacción para emitir el `UPDATE` sin código manual.
- **Persistence Context:** Caché de primer nivel dentro de un `EntityManager` que garantiza una sola instancia Java por fila cargada en esa transacción.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

**Paso 1 — Agrega Jakarta Persistence API en `build.gradle.kts`** dentro de `dependencies {}`:

```kotlin
implementation("jakarta.persistence:jakarta.persistence-api:3.1.0")
```

Y crea la carpeta del paquete JPA:

```bash
mkdir -p src/main/java/com/aurora/jpa
```

**Paso 2 — Escribe `src/main/java/com/aurora/jpa/PedidoEntity.java`** dentro de `~/labs/java/tienda-aurora`:

```java
package com.aurora.jpa;

import jakarta.persistence.*;

@Entity
@Table(name = "pedidos")
public class PedidoEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 32)
    private String codigo;

    @Column(nullable = false)
    private long totalCentavos;

    protected PedidoEntity() {} // requerido por JPA

    public PedidoEntity(String codigo, long totalCentavos) {
        this.codigo = codigo;
        this.totalCentavos = totalCentavos;
    }

    public Long getId() { return id; }
    public String getCodigo() { return codigo; }
    public long getTotalCentavos() { return totalCentavos; }
    public void actualizarTotal(long nuevoTotal) { this.totalCentavos = nuevoTotal; }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
gradle compileJava
```

El constructor `protected PedidoEntity()` permite que Hibernate cree proxies sin exponer un constructor sin validar a otros paquetes. `actualizarTotal` disparará un `UPDATE` automático en una transacción activa.

**Salida esperada:**
```text
BUILD SUCCESSFUL (PedidoEntity válida para Hibernate 6 / Jakarta Persistence 3.1)
```

> **Trampa común:** Usar `equals`/`hashCode` basados en el campo `@Id` autogenerado sin cuidado: antes de `persist()`, `id` es `null` y después cambia, rompiendo `HashSet`.

**Si algo falla:**
- **`No default constructor for entity`:** Añade `protected PedidoEntity() {}` a tu clase `@Entity`.

#### Ejercicio verificable 1
¿Por qué JPA no permite usar un `record` de Java como clase `@Entity`?

**Respuesta esperada:** Porque las entidades JPA requieren constructor sin argumentos y campos mutables/proxies para su ciclo de vida

</details>

### Tema 5: Relaciones (@ManyToOne / @OneToMany) y FetchType.LAZY por defecto · Intermedio · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- marcar siempre `@ManyToOne(fetch = FetchType.LAZY)` porque JPA lo deja `EAGER` por defecto
- mantener sincronizados ambos lados de una relación bidireccional con métodos auxiliares
- comprender qué causa `LazyInitializationException` y cómo evitarla con diseño limpio

**Problema real:** Al cargar una lista de 500 líneas de pedido, JPA dispara 500 consultas extra innecesarias a la tabla `pedidos` porque `@ManyToOne` quedó en modo `EAGER`.

**Modelo mental:** `LAZY` significa «trae los hijos solo si te los pido explícitamente en esta consulta»; `EAGER` significa «trae siempre todo el árbol relacionado aunque solo quieras contar filas».

#### Cómo funciona

```mermaid
flowchart LR
  Ped["PedidoEntity (1)"] -->|"OneToMany(mappedBy='pedido', LAZY)"| Lin["LineaEntity (N)"]
  Lin -->|"@ManyToOne(fetch = FetchType.LAZY)"| Ped
```

1. **Fijar `FetchType.LAZY` en todo `@ManyToOne`:** Es una regla de oro en cualquier proyecto Hibernate profesional.
2. **Proyectar a DTO dentro de la transacción:** Mapea las entidades a un `record` DTO antes de cerrar el `EntityManager` para evitar `LazyInitializationException`.
3. **Evitar `CascadeType.ALL` en `@ManyToOne`:** Borrar una línea jamás debe borrar el pedido padre; `cascade` solo va del padre hacia sus hijos dependientes.

#### Conceptos clave
- **`FetchType.LAZY`:** Estrategia que retrasa la carga de asociaciones hasta que la consulta o código las solicita explícitamente.
- **`LazyInitializationException`:** Excepción lanzada cuando accedes a una relación `LAZY` después de que se cerró la sesión/`EntityManager`.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

**Paso 1 — Agrega Jakarta Persistence API en `build.gradle.kts`** dentro de `dependencies {}`:

```kotlin
implementation("jakarta.persistence:jakarta.persistence-api:3.1.0")
```

Y crea la carpeta del paquete JPA:

```bash
mkdir -p src/main/java/com/aurora/jpa
```

**Paso 2 — Escribe `src/main/java/com/aurora/jpa/LineaEntity.java`** dentro de `~/labs/java/tienda-aurora`:

```java
package com.aurora.jpa;

import jakarta.persistence.*;

@Entity
@Table(name = "lineas_pedido")
public class LineaEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pedido_id", nullable = false)
    private PedidoEntity pedido;

    @Column(nullable = false, length = 20)
    private String sku;

    @Column(nullable = false)
    private int cantidad;

    protected LineaEntity() {}

    public LineaEntity(PedidoEntity pedido, String sku, int cantidad) {
        this.pedido = pedido;
        this.sku = sku;
        this.cantidad = cantidad;
    }

    public String getSku() { return sku; }
    public int getCantidad() { return cantidad; }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
gradle compileJava
```

`@ManyToOne(fetch = FetchType.LAZY, optional = false)` evita consultas ocultas y declara que toda línea pertenece obligatoriamente a un `pedido_id` no nulo.

**Salida esperada:**
```text
BUILD SUCCESSFUL (relación ManyToOne configurada en modo LAZY)
```

> **Trampa común:** Activar `open-in-view=true` para esconder `LazyInitializationException`: mantiene conexiones de base de datos abiertas mientras se renderiza la respuesta HTTP, agotando el pool en producción.

**Si algo falla:**
- **`LazyInitializationException`:** Carga la asociación explícitamente en la consulta JPQL con `JOIN FETCH` dentro de la transacción.

#### Ejercicio verificable 2
¿Cuál es el modo de carga (`FetchType`) por defecto de `@ManyToOne` en JPA y a cuál debemos cambiarlo siempre?

**Respuesta esperada:** Por defecto es EAGER y debemos cambiarlo explícitamente a FetchType.LAZY

</details>

### Tema 6: El problema N+1 y su solución con JOIN FETCH y proyecciones DTO · Avanzado · 50 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- identificar el problema N+1 activando el log SQL de Hibernate
- resolverlo en una sola consulta usando `JOIN FETCH` en JPQL o `@EntityGraph`
- usar proyecciones directas a `record` DTO (`SELECT new ...`) para listados de solo lectura

**Problema real:** Una pantalla que en tu portátil con 5 pedidos tardaba 12 ms pasa a tardar 4 segundos en producción con 800 pedidos por ejecutar 801 queries secuenciales.

**Modelo mental:** El problema N+1 es ir al supermercado a comprar una lista de 50 ingredientes haciendo 50 viajes en coche de uno en uno; `JOIN FETCH` mete todos los ingredientes en un solo viaje.

#### Cómo funciona

```mermaid
flowchart LR
  Bad["Sin JOIN FETCH: 1 query pedidos + 100 queries líneas = 101 viajes"] -.-> Slow["Latencia alta"]
  Good["Con JOIN FETCH: 1 sola query SQL con JOIN"] --> Fast["Latencia mínima"]
```

1. **Medir siempre el número de queries:** Habilita estadísticas SQL en tests para detectar regresiones N+1 antes de desplegar.
2. **Aplicar `JOIN FETCH` para grafos pequeños:** `SELECT DISTINCT p FROM PedidoEntity p JOIN FETCH p.lineas WHERE p.codigo = :cod` carga todo en 1 SQL.
3. **Usar proyección DTO para listados paginados:** `SELECT new com.aurora.jpa.PedidoResumen(p.codigo, p.totalCentavos) FROM PedidoEntity p` evita cargar entidades pesadas y el *dirty checking*.

#### Conceptos clave
- **Problema N+1:** Antipatrón ORM donde 1 consulta inicial trae N filas y luego se ejecutan N consultas adicionales para cargar una relación de cada fila.
- **Proyección DTO (`SELECT new`):** Consulta JPQL que instancia directamente un `record` liviano sin registrar entidades en el Persistence Context.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

**Paso 1 — Agrega Jakarta Persistence API en `build.gradle.kts`** dentro de `dependencies {}`:

```kotlin
implementation("jakarta.persistence:jakarta.persistence-api:3.1.0")
```

Y crea la carpeta del paquete JPA:

```bash
mkdir -p src/main/java/com/aurora/jpa
```

**Paso 2 — Escribe `src/main/java/com/aurora/jpa/ConsultasPedido.java`** dentro de `~/labs/java/tienda-aurora`:

```java
package com.aurora.jpa;

import jakarta.persistence.EntityManager;
import java.util.List;

public class ConsultasPedido {
    public record PedidoResumen(String codigo, long totalCentavos) {}

    public List<PedidoResumen> listarResumenes(EntityManager em, int limite) {
        return em.createQuery(
            "SELECT new com.aurora.jpa.ConsultasPedido$PedidoResumen(p.codigo, p.totalCentavos) " +
            "FROM PedidoEntity p ORDER BY p.id DESC",
            PedidoResumen.class
        ).setMaxResults(limite).getResultList();
    }
}
```

Ejecuta en tu terminal dentro de `~/labs/java/tienda-aurora`:

```bash
gradle compileJava
```

`SELECT new ...` pide a PostgreSQL/H2 únicamente las dos columnas `codigo` y `total_centavos`, saltándose el *dirty checking* de Hibernate y devolviendo `record`s inmutables.

**Salida esperada:**
```text
BUILD SUCCESSFUL (proyección JPQL sin N+1 lista)
```

**Trampa común:** Combinar `JOIN FETCH` sobre una colección `@OneToMany` junto con `.setMaxResults(20)`: Hibernate avisa `HHH90003004: firstResult/maxResults specified with collection fetch; applying in memory` y trae TODA la tabla a RAM.

**Si algo falla:**
- **`Unable to locate appropriate constructor` en `SELECT new`:** Verifica que el nombre completo del `record` (con `$` si es anidado) y el orden exacto de tipos coincidan con la cláusula `SELECT`.

#### Ejercicio verificable 3
Si una consulta carga 50 pedidos y luego un bucle dispara 1 consulta por cada pedido para leer sus líneas, ¿cuántas consultas SQL en total se ejecutaron?

**Respuesta esperada:** 51 consultas (1 inicial + 50 adicionales: problema N+1)

</details>

#### Detecta el error
Mientras recorres una `List<Pedido>` con `for (Pedido p : pedidos)` llamas `pedidos.remove(p)` y salta `ConcurrentModificationException`. ¿Cómo eliminas de forma segura?

## Taller 6: Productos en una base de datos real con JDBC y transacciones

> **Qué vas a construir:** un `ProductoDao` sobre la base de datos H2 que inserta y busca con `PreparedStatement` (inmune a inyección SQL) y traslada stock entre bodegas dentro de una **transacción**. Lo comprobarás con pruebas automáticas y verás, quitando la transacción, cómo aparecen 50 unidades de la nada.
> **Tiempo:** 60–75 min · **Probado con:** JDK 21 y 25, Gradle 9.2.1 y H2 2.3.232. Las salidas de este taller son reales.
> **Requisito:** el proyecto `aurora-java` del Taller 5.

```mermaid
sequenceDiagram
  participant D as ProductoDao
  participant B as H2
  D->>B: setAutoCommit(false)
  D->>B: UPDATE BOD-B stock + 50
  D->>B: UPDATE BOD-A stock - 50
  B-->>D: ERROR: stock_no_negativo
  D->>B: rollback()
  Note over B: BOD-B vuelve a su valor anterior
```

### Paso 0. Añade H2 al proyecto

H2 es una base de datos SQL escrita en Java que corre **dentro** de tu programa: no instalas ningún servidor. En `build.gradle.kts`, cambia el plugin `java` por `application`, agrega la dependencia y el bloque `application` al final:

```kotlin
plugins {
    application
}

// ... repositories y java { toolchain } quedan igual ...

dependencies {
    implementation("com.h2database:h2:2.3.232")
    testImplementation("org.junit.jupiter:junit-jupiter:5.11.4")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
    testImplementation("org.mockito:mockito-core:5.21.0")
}

// ... tasks.test queda igual ...

application {
    mainClass = "com.aurora.datos.DemoDatos"
}
```

El plugin `application` incluye todo lo de `java` y añade la tarea `./gradlew run`.

```bash
mkdir -p src/main/java/com/aurora/datos src/test/java/com/aurora/datos
```

### Paso 1. La tabla protege la regla

**Archivo:** `src/main/java/com/aurora/datos/ProductoDao.java`

```java
package com.aurora.datos;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.Optional;

public class ProductoDao {

    public record Producto(String sku, String nombre, int stock) {}

    private final Connection conexion;

    public ProductoDao(Connection conexion) {
        this.conexion = conexion;
    }

    public void crearTabla() throws SQLException {
        try (Statement st = conexion.createStatement()) {
            st.execute("""
                    CREATE TABLE producto (
                        sku    VARCHAR(8)  PRIMARY KEY,
                        nombre VARCHAR(80) NOT NULL,
                        stock  INT NOT NULL CONSTRAINT stock_no_negativo CHECK (stock >= 0)
                    )""");
        }
    }

    // Pasos 2 y 3
}
```

`CHECK (stock >= 0)` hace que **la base de datos** rechace cualquier stock negativo, venga de tu código o de otro sistema. Le pones nombre (`stock_no_negativo`) para que el error diga qué regla se violó.

### Paso 2. Insertar y buscar con PreparedStatement

Pega estos métodos en `ProductoDao`:

```java
    public void insertar(Producto p) throws SQLException {
        String sql = "INSERT INTO producto (sku, nombre, stock) VALUES (?, ?, ?)";
        try (PreparedStatement ps = conexion.prepareStatement(sql)) {
            ps.setString(1, p.sku());
            ps.setString(2, p.nombre());
            ps.setInt(3, p.stock());
            ps.executeUpdate();
        }
    }

    public Optional<Producto> buscar(String sku) throws SQLException {
        String sql = "SELECT sku, nombre, stock FROM producto WHERE sku = ?";
        try (PreparedStatement ps = conexion.prepareStatement(sql)) {
            ps.setString(1, sku);
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) {
                    return Optional.empty();
                }
                return Optional.of(new Producto(rs.getString("sku"), rs.getString("nombre"), rs.getInt("stock")));
            }
        }
    }
```

Cada `?` es un hueco que el driver rellena **como dato**, nunca como parte del SQL. Por eso un texto como `BOD-A' OR '1'='1` se busca literalmente y no devuelve todos los productos. Nunca armes SQL concatenando: `"... WHERE sku = '" + sku + "'"` es la puerta de entrada de la inyección SQL.

### Paso 3. Trasladar stock en una transacción

```java
    public void trasladar(String desde, String hacia, int unidades) throws SQLException {
        String sql = "UPDATE producto SET stock = stock + ? WHERE sku = ?";
        boolean autoCommitPrevio = conexion.getAutoCommit();
        conexion.setAutoCommit(false);
        try (PreparedStatement ps = conexion.prepareStatement(sql)) {
            ps.setInt(1, unidades);
            ps.setString(2, hacia);
            ps.executeUpdate();

            ps.setInt(1, -unidades);
            ps.setString(2, desde);
            ps.executeUpdate();

            conexion.commit();
        } catch (SQLException e) {
            conexion.rollback();
            throw e;
        } finally {
            conexion.setAutoCommit(autoCommitPrevio);
        }
    }
```

| Línea | Qué garantiza |
|---|---|
| `setAutoCommit(false)` | Los dos `UPDATE` quedan pendientes; nadie más los ve todavía. |
| `commit()` | Solo si ambos funcionaron, se guardan juntos. |
| `rollback()` en el `catch` | Si cualquiera falla, se deshacen **los dos**. |
| `throw e` | Quien llamó se entera del error; tragárselo ocultaría el problema. |
| `finally` | Deja la conexión como estaba, pase lo que pase. |

### Paso 4. Pruebas automáticas contra una base en memoria

`jdbc:h2:mem:prueba` crea una base nueva en memoria que desaparece al cerrar la conexión: cada prueba empieza limpia.

**Archivo:** `src/test/java/com/aurora/datos/ProductoDaoTest.java`

```java
package com.aurora.datos;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.aurora.datos.ProductoDao.Producto;

class ProductoDaoTest {

    private Connection conexion;
    private ProductoDao dao;

    @BeforeEach
    void abrir() throws SQLException {
        conexion = DriverManager.getConnection("jdbc:h2:mem:prueba;DB_CLOSE_DELAY=0", "sa", "");
        dao = new ProductoDao(conexion);
        dao.crearTabla();
        dao.insertar(new Producto("BOD-A", "Teclado A", 10));
        dao.insertar(new Producto("BOD-B", "Teclado B", 2));
    }

    @AfterEach
    void cerrar() throws SQLException {
        conexion.close();
    }

    @Test
    void trasladoValidoMueveLasUnidades() throws SQLException {
        dao.trasladar("BOD-A", "BOD-B", 3);
        assertEquals(7, dao.buscar("BOD-A").orElseThrow().stock());
        assertEquals(5, dao.buscar("BOD-B").orElseThrow().stock());
    }

    @Test
    void trasladoInvalidoNoDejaNadaAMedias() throws SQLException {
        assertThrows(SQLException.class, () -> dao.trasladar("BOD-A", "BOD-B", 50));
        assertEquals(10, dao.buscar("BOD-A").orElseThrow().stock());
        assertEquals(2, dao.buscar("BOD-B").orElseThrow().stock());
    }

    @Test
    void laInyeccionSqlNoDevuelveNada() throws SQLException {
        assertTrue(dao.buscar("BOD-A' OR '1'='1").isEmpty());
    }
}
```

### Paso 5. Un programa para verlo funcionar

**Archivo:** `src/main/java/com/aurora/datos/DemoDatos.java`

```java
package com.aurora.datos;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

import com.aurora.datos.ProductoDao.Producto;

public class DemoDatos {
    public static void main(String[] args) throws SQLException {
        try (Connection c = DriverManager.getConnection("jdbc:h2:mem:aurora", "sa", "")) {
            ProductoDao dao = new ProductoDao(c);
            dao.crearTabla();
            dao.insertar(new Producto("BOD-A", "Teclado (bodega A)", 10));
            dao.insertar(new Producto("BOD-B", "Teclado (bodega B)", 2));

            dao.trasladar("BOD-A", "BOD-B", 3);
            System.out.println("Tras trasladar 3: " + dao.buscar("BOD-A").orElseThrow() + " | " + dao.buscar("BOD-B").orElseThrow());

            try {
                dao.trasladar("BOD-A", "BOD-B", 50);
            } catch (SQLException e) {
                System.out.println("Traslado de 50 rechazado: " + e.getMessage().lines().findFirst().orElse(""));
            }
            System.out.println("Después del rollback: " + dao.buscar("BOD-A").orElseThrow() + " | " + dao.buscar("BOD-B").orElseThrow());

            String ataque = "BOD-A' OR '1'='1";
            System.out.println("Búsqueda con inyección SQL: " + dao.buscar(ataque));
        }
    }
}
```

```bash
./gradlew test run --console=plain
```

**Salida real (resumida):**
```text
ProductoDaoTest > laInyeccionSqlNoDevuelveNada() PASSED
ProductoDaoTest > trasladoInvalidoNoDejaNadaAMedias() PASSED
ProductoDaoTest > trasladoValidoMueveLasUnidades() PASSED

> Task :run
Tras trasladar 3: Producto[sku=BOD-A, nombre=Teclado (bodega A), stock=7] | Producto[sku=BOD-B, nombre=Teclado (bodega B), stock=5]
Traslado de 50 rechazado: Check constraint violation: "STOCK_NO_NEGATIVO: "; SQL statement:
Después del rollback: Producto[sku=BOD-A, nombre=Teclado (bodega A), stock=7] | Producto[sku=BOD-B, nombre=Teclado (bodega B), stock=5]
Búsqueda con inyección SQL: Optional.empty

BUILD SUCCESSFUL in 6s
```

### Paso 6. Compruébalo sin transacción

Para ver por qué existe la transacción, comenta temporalmente tres líneas de `trasladar`: `conexion.setAutoCommit(false);`, `conexion.commit();` y `conexion.rollback();`. Ejecuta de nuevo:

```bash
./gradlew test run --console=plain
```

**Salida real (resumida):**
```text
ProductoDaoTest > trasladoInvalidoNoDejaNadaAMedias() FAILED
Después del rollback: Producto[sku=BOD-A, nombre=Teclado (bodega A), stock=7] | Producto[sku=BOD-B, nombre=Teclado (bodega B), stock=55]
```

La bodega B ganó 50 teclados que nunca salieron de la bodega A: el primer `UPDATE` se guardó solo y el segundo falló. En un sistema real eso es inventario fantasma o dinero duplicado. Quita los comentarios y confirma que las pruebas vuelven a pasar.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| `No suitable driver found for jdbc:h2:mem:...` | Falta la dependencia de H2 | Revisa `implementation("com.h2database:h2:2.3.232")` y vuelve a ejecutar. |
| `Table "PRODUCTO" already exists` | Dos pruebas comparten la misma base en memoria | Usa `DB_CLOSE_DELAY=0` y cierra la conexión en `@AfterEach`. |
| `Task 'run' not found` | Sigues con el plugin `java` | Cambia a `application` y añade el bloque `application { mainClass = ... }`. |
| `Parameter "#1" is not set` | Un `?` sin su `setString`/`setInt` | Cuenta los `?` del SQL y los `set...` que haces: deben coincidir en número y orden (empiezan en 1). |
| `unreported exception SQLException` | Falta `throws SQLException` | JDBC declara esa excepción verificada en casi todos sus métodos. |

### Retos para afianzar

1. Añade `List<Producto> conStockBajo(int minimo)` con `WHERE stock < ?` y una prueba.
2. Haz que `trasladar` lance `IllegalArgumentException` si `desde` y `hacia` son el mismo SKU, **antes** de abrir la transacción.
3. Cambia la URL a `jdbc:h2:./aurora` (archivo en disco), ejecuta dos veces `./gradlew run` y explica el error que aparece la segunda vez.
