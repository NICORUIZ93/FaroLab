# Módulo 15: Proyecto final integrador: Tienda Aurora de cero a producción

**Objetivo:** consolidar todo lo aprendido en **Java 25 (M0–M14)** dentro de **`TiendaAuroraFinalApp`**: dominio inmutable y sellado (`record` + `sealed interface`), persistencia transaccional en **H2 2.5**, cero sobreventa bajo concurrencia de **Virtual Threads**, API HTTP real en vivo probada con **`curl`**, empaquetado ejecutable (`jar --main-class`) e inspección con **`jcmd`** y **`SIGTERM`**, dejando el puente directo hacia **Spring Boot**.

**Vienes de:** [Módulo 14: La JVM en producción: memoria, GC, diagnóstico y empaquetado](/curso/java/14).

## Aprende construyendo

### Tema 1: Arquitectura limpia de Tienda Aurora: dominio inmutable, puertos e infraestructura · Experto · 60 min

#### Explicación

En un proyecto real no mezclas reglas de negocio con JDBC ni con cabeceras HTTP. El dominio de **Tienda Aurora** se apoya en tipos estrictos e inmutables que ya dominas: **`Producto`** (`record`) y **`ResultadoReserva`**, una **`sealed interface`** cerrada con únicamente dos variantes posibles (`Aprobada` y `Rechazada`).

Gracias a esa jerarquía sellada, la capa HTTP maneja cualquier resultado mediante un `switch` con *pattern matching* exhaustivo verificado por el compilador: o devuelve `201 Created` con el stock restante, o devuelve `409 Conflict` sin posibilidad de olvidar casos ni recurrir a `null`.

#### Ejemplos

```animacion
j15-arquitectura-capas
```

[Laboratorio visual interactivo: Arquitectura en capas y fronteras limpias](/visuals/temas/java/modulo-13-arquitectura.html)

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Curl["curl / HttpClient (:18086)"] --> Http["HttpServer + Virtual Threads"]
  Http --> Switch["switch exhaustivo ResultadoReserva (sealed)"]
  Switch --> Repo["JDBC Transaccional + H2 (stock >= ?)"]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `record Producto(...)` | Transporta filas de catálogo inmutables fuera del bloque SQL | Expondrías `ResultSet` o entidades mutables en la capa HTTP |
| `sealed interface ResultadoReserva` | Limita resultados posibles a `Aprobada` o `Rechazada` | Usar `null` o enteros mágicos ocultarían errores de dominio |
| `switch (res)` sin `default` | Obliga en compilación a cubrir cada variante de reserva | Añadir una nueva variante pasaría desapercibido en los endpoints |

**Contratos de dominio — `Producto.java` y `ResultadoReserva.java`:**

```java
package com.aurora.finalapp;

public record Producto(String sku, String nombre, long precioCentavos, int stock) {
}
```

```java
package com.aurora.finalapp;

// Modelo cerrado de respuesta: obliga a manejar éxito y rechazo sin usar excepciones como flujo
public sealed interface ResultadoReserva permits ResultadoReserva.Aprobada, ResultadoReserva.Rechazada {
    record Aprobada(String sku, int cantidad, int stockRestante) implements ResultadoReserva {}
    record Rechazada(String sku, String motivo) implements ResultadoReserva {}
}
```

```bash
javac -d out src/com/aurora/finalapp/*.java
java -cp out:... com.aurora.finalapp.TiendaAuroraFinalApp --solo-concurrencia
```

```salida
Prueba concurrente (5 hilos vs stock 3 CAF-001) -> aprobadas=3, rechazadas=2, stockFinal=0
```

#### Comprueba que funciona

1. Verifica que `ResultadoReserva` únicamente permite `Aprobada` y `Rechazada`.
2. Comprueba que ningún método SQL devuelve objetos HTTP (`HttpExchange`) ni los endpoints conocen tablas SQL.
3. **Rompe y comprueba · 2 min:** añade temporalmente `record Pendiente(String sku) implements ResultadoReserva {}` al `permits` de `ResultadoReserva`, compila y observa cómo `javac` te obliga inmediatamente a cubrir `Pendiente` en ambos `switch` de `TiendaAuroraFinalApp`.

---

### Tema 2: Persistencia transaccional H2 y control concurrente de inventario sin sobreventa · Experto · 65 min

#### Explicación

Uno de los bugs más graves en comercio electrónico es la **sobreventa** (*overselling*): hay 3 bolsas de café (`CAF-001`), entran 5 compradores simultáneos, los 5 leen `stock = 3` y los 5 reciben confirmación de compra dejando el inventario en `-2`.

En `TiendaAuroraFinalApp`, combinamos tres defensas reales vistas en el curso:
1. Restricción DDL `CHECK (stock >= 0)` en **H2 2.5**.
2. Transacción JDBC (`conn.setAutoCommit(false)` / `commit()` / `rollback()`).
3. Actualización condicional atómica en base de datos: **`UPDATE productos SET stock = stock - ? WHERE sku = ? AND stock >= ?`**.

Al ejecutar **5 Virtual Threads** simultáneos liberados exactamente al mismo instante con un `CountDownLatch`, H2 serializa los bloqueos de fila y garantiza matemáticamente **`aprobadas=3, rechazadas=2, stockFinal=0`**.

#### Ejemplos

```animacion
j15-concurrencia-h2
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `CountDownLatch(1)` | Dispara los 5 Virtual Threads al unísono simulando tráfico concurrente real | Los hilos terminarían escalonados antes de competir de verdad |
| `WHERE sku = ? AND stock >= ?` | Garantiza comprobación y descuento atómicos dentro del motor SQL | Múltiples hilos podrían pasar un `SELECT` previo y sobrevender |
| `CHECK (stock >= 0)` | Defensa final en el esquema de base de datos | Un fallo en SQL podría grabar saldos negativos |

**Prueba concurrente integrada en `TiendaAuroraFinalApp.java`:**

```bash
java -cp tienda-aurora-final.jar:$H2 com.aurora.finalapp.TiendaAuroraFinalApp --solo-concurrencia
```

```salida
Prueba concurrente (5 hilos vs stock 3 CAF-001) -> aprobadas=3, rechazadas=2, stockFinal=0
```

#### Comprueba que funciona

1. Ejecuta `--solo-concurrencia` tres veces seguidas y confirma que en todas se obtiene exactamente `aprobadas=3, rechazadas=2, stockFinal=0`.
2. Cambia temporalmente el stock inicial de `CAF-001` a `1` y comprueba que responde `aprobadas=1, rechazadas=4, stockFinal=0`.
3. **Rompe y comprueba · 2 min:** quita temporalmente `AND stock >= ?` del `UPDATE` dejando solo `WHERE sku = ?`, ejecuta `--solo-concurrencia` y observa cómo la restricción `CHECK (stock >= 0)` de H2 atrapa los dos intentos sobrantes con `JdbcSQLIntegrityConstraintViolationException`. Restaura `AND stock >= ?`.

---

### Tema 3: API HTTP nativa (HttpServer) y prueba en caliente con curl y HttpClient · Experto · 65 min

#### Explicación

Tras validar el núcleo concurrente contra H2, `TiendaAuroraFinalApp` levanta un **`HttpServer`** real en `http://127.0.0.1:18086` respaldado por Virtual Threads con dos endpoints productivos:
- `GET /api/catalogo`: lista productos vigentes y su stock real en H2 (`200 OK`).
- `POST /api/reservas?sku=...`: ejecuta una reserva transaccional atómica y responde `201 Created` si aprueba (`PAN-002` baja de `5` a `4`) o `409 Conflict` si el SKU se agotó (`CAF-001` quedó en `0` tras la prueba concurrente).

Probarlo en caliente desde otra terminal con `curl -sS -i` confirma códigos HTTP, `Content-Type: application/json; charset=utf-8` y cambios reales en H2.

#### Ejemplos

```animacion
j15-http-caliente
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart TD
  Srv["TiendaAuroraFinalApp (:18086)"] -->|"GET /api/catalogo"| R200["200 OK (CAF-001 stock=0, PAN-002 stock=5)"]
  Srv -->|"POST /api/reservas?sku=PAN-002"| R201["201 Created (stockRestante=4)"]
  Srv -->|"POST /api/reservas?sku=CAF-001"| R409["409 Conflict (Sin stock suficiente)"]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `GET /api/catalogo` | Expone el estado real de inventario tras operaciones concurrentes | No puedes inspeccionar el saldo desde clientes externos |
| `201 Created` vs `409 Conflict` | Traduce `ResultadoReserva.Aprobada` y `Rechazada` a semántica HTTP estándar | Devolver siempre `200` ocultaría rechazos de stock al consumidor |
| Prueba real con `curl -sS -i` | Verifica protocolo, cabeceras UTF-8 y JSON en red real | Bugs de codificación o método HTTP pasarían invisibles sin tráfico real |

**Archivo completo en `Red de seguridad` — `TiendaAuroraFinalApp.java`:**

<details>
<summary>Red de seguridad: comparar con el archivo completo — TiendaAuroraFinalApp.java</summary>

```java
package com.aurora.finalapp;

import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicInteger;

public class TiendaAuroraFinalApp {
    private static final String JDBC_URL = "jdbc:h2:mem:aurora_final;DB_CLOSE_DELAY=-1";

    static void inicializarBd() throws SQLException {
        try (Connection conn = DriverManager.getConnection(JDBC_URL, "sa", "");
             Statement st = conn.createStatement()) {
            st.execute("""
                    CREATE TABLE IF NOT EXISTS productos (
                        sku VARCHAR(20) PRIMARY KEY,
                        nombre VARCHAR(120) NOT NULL,
                        precio_centavos BIGINT NOT NULL,
                        stock INT NOT NULL CHECK (stock >= 0)
                    )
                    """);
            st.execute("DELETE FROM productos");
            try (PreparedStatement ps = conn.prepareStatement(
                    "INSERT INTO productos (sku, nombre, precio_centavos, stock) VALUES (?, ?, ?, ?)")) {
                ps.setString(1, "CAF-001");
                ps.setString(2, "Café de Origen 250g");
                ps.setLong(3, 1490L);
                ps.setInt(4, 3);
                ps.executeUpdate();

                ps.setString(1, "PAN-002");
                ps.setString(2, "Pan de Masa Madre");
                ps.setLong(3, 850L);
                ps.setInt(4, 5);
                ps.executeUpdate();
            }
        }
    }

    static ResultadoReserva reservarAtomico(String sku, int cantidad) throws SQLException {
        if (cantidad <= 0) {
            return new ResultadoReserva.Rechazada(sku, "Cantidad inválida");
        }
        try (Connection conn = DriverManager.getConnection(JDBC_URL, "sa", "")) {
            // Desactiva autocommit para agrupar UPDATE condicional y lectura en una transacción
            conn.setAutoCommit(false);
            try {
                try (PreparedStatement ps = conn.prepareStatement(
                        "UPDATE productos SET stock = stock - ? WHERE sku = ? AND stock >= ?")) {
                    ps.setInt(1, cantidad);
                    ps.setString(2, sku);
                    ps.setInt(3, cantidad);
                    // El filtro stock >= ? en SQL garantiza cero sobreventa sin locks de aplicación
                    if (ps.executeUpdate() == 0) {
                        conn.rollback();
                        return new ResultadoReserva.Rechazada(sku, "Sin stock suficiente");
                    }
                }
                int restante = 0;
                try (PreparedStatement ps = conn.prepareStatement("SELECT stock FROM productos WHERE sku = ?")) {
                    ps.setString(1, sku);
                    try (ResultSet rs = ps.executeQuery()) {
                        if (rs.next()) {
                            restante = rs.getInt("stock");
                        }
                    }
                }
                conn.commit();
                return new ResultadoReserva.Aprobada(sku, cantidad, restante);
            } catch (SQLException error) {
                conn.rollback();
                throw error;
            }
        }
    }

    static List<Producto> listarCatalogo() throws SQLException {
        List<Producto> lista = new ArrayList<>();
        try (Connection conn = DriverManager.getConnection(JDBC_URL, "sa", "");
             PreparedStatement ps = conn.prepareStatement("SELECT sku, nombre, precio_centavos, stock FROM productos ORDER BY sku");
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                lista.add(new Producto(
                        rs.getString("sku"),
                        rs.getString("nombre"),
                        rs.getLong("precio_centavos"),
                        rs.getInt("stock")
                ));
            }
        }
        return lista;
    }

    static void probarConcurrenciaCeroSobreventa() throws Exception {
        // Barrera de arranque para disparar los 5 virtual threads al mismo milisegundo
        CountDownLatch salidaSimultanea = new CountDownLatch(1);
        AtomicInteger aprobadas = new AtomicInteger();
        AtomicInteger rechazadas = new AtomicInteger();

        try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {
            List<Future<?>> futuros = new ArrayList<>();
            for (int i = 0; i < 5; i++) {
                futuros.add(pool.submit(() -> {
                    salidaSimultanea.await();
                    ResultadoReserva res = reservarAtomico("CAF-001", 1);
                    // Switch exhaustivo sobre sealed interface evita olvidar variantes
                    switch (res) {
                        case ResultadoReserva.Aprobada a -> aprobadas.incrementAndGet();
                        case ResultadoReserva.Rechazada r -> rechazadas.incrementAndGet();
                    }
                    return null;
                }));
            }
            salidaSimultanea.countDown();
            for (Future<?> f : futuros) {
                f.get();
            }
        }
        int stockFinal = listarCatalogo().stream()
                .filter(p -> p.sku().equals("CAF-001"))
                .findFirst().orElseThrow().stock();
        System.out.println("Prueba concurrente (5 hilos vs stock 3 CAF-001) -> aprobadas="
                + aprobadas.get() + ", rechazadas=" + rechazadas.get() + ", stockFinal=" + stockFinal);
    }

    static void enviarJson(com.sun.net.httpserver.HttpExchange ex, int status, String json) throws IOException {
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().add("Content-Type", "application/json; charset=utf-8");
        ex.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = ex.getResponseBody()) {
            os.write(bytes);
        }
    }

    public static void main(String[] args) throws Exception {
        inicializarBd();
        probarConcurrenciaCeroSobreventa();

        if (args.length > 0 && "--solo-concurrencia".equals(args[0])) {
            return;
        }

        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 18086), 0);
        // Un virtual thread por petición HTTP evita bloquear el pool bajo I/O JDBC
        server.setExecutor(Executors.newVirtualThreadPerTaskExecutor());

        server.createContext("/api/catalogo", ex -> {
            try {
                List<Producto> productos = listarCatalogo();
                StringBuilder sb = new StringBuilder("[");
                for (int i = 0; i < productos.size(); i++) {
                    Producto p = productos.get(i);
                    if (i > 0) sb.append(",");
                    sb.append("{\"sku\":\"").append(p.sku())
                            .append("\",\"precioCentavos\":").append(p.precioCentavos())
                            .append(",\"stock\":").append(p.stock()).append("}");
                }
                sb.append("]");
                enviarJson(ex, 200, sb.toString());
            } catch (SQLException e) {
                enviarJson(ex, 500, "{\"error\":\"BD\"}");
            }
        });

        server.createContext("/api/reservas", ex -> {
            if (!"POST".equalsIgnoreCase(ex.getRequestMethod())) {
                enviarJson(ex, 405, "{\"error\":\"Método no permitido\"}");
                return;
            }
            String sku = "PAN-002";
            String q = ex.getRequestURI().getQuery();
            if (q != null && q.startsWith("sku=")) {
                sku = q.substring(4);
            }
            try {
                ResultadoReserva res = reservarAtomico(sku, 1);
                switch (res) {
                    case ResultadoReserva.Aprobada a -> enviarJson(ex, 201,
                            "{\"estado\":\"APROBADA\",\"sku\":\"" + a.sku() + "\",\"stockRestante\":" + a.stockRestante() + "}");
                    case ResultadoReserva.Rechazada r -> enviarJson(ex, 409,
                            "{\"estado\":\"RECHAZADA\",\"sku\":\"" + r.sku() + "\",\"motivo\":\"" + r.motivo() + "\"}");
                }
            } catch (SQLException e) {
                enviarJson(ex, 500, "{\"error\":\"BD\"}");
            }
        });

        // Apaga el servidor HTTP ordenadamente al recibir SIGTERM
        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            server.stop(1);
            System.out.println("Apagado limpio de TiendaAuroraFinalApp (SIGTERM)");
        }));

        server.start();
        System.out.println("TiendaAuroraFinalApp PID=" + ProcessHandle.current().pid() + " escuchando en http://127.0.0.1:18086");
    }
}
```

</details>

```bash
curl -sS -i http://127.0.0.1:18086/api/catalogo
curl -sS -i -X POST "http://127.0.0.1:18086/api/reservas?sku=PAN-002"
curl -sS -i -X POST "http://127.0.0.1:18086/api/reservas?sku=CAF-001"
```

```salida
HTTP/1.1 200 OK
Content-type: application/json; charset=utf-8
Content-length: 100

[{"sku":"CAF-001","precioCentavos":1490,"stock":0},{"sku":"PAN-002","precioCentavos":850,"stock":5}]

HTTP/1.1 201 Created
Content-type: application/json; charset=utf-8
Content-length: 55

{"estado":"APROBADA","sku":"PAN-002","stockRestante":4}

HTTP/1.1 409 Conflict
Content-type: application/json; charset=utf-8
Content-length: 70

{"estado":"RECHAZADA","sku":"CAF-001","motivo":"Sin stock suficiente"}
```

#### Comprueba que funciona

1. Arranca `TiendaAuroraFinalApp` y verifica las tres respuestas HTTP reales (`200`, `201` y `409`).
2. Vuelve a ejecutar `GET /api/catalogo` y confirma que `PAN-002` bajó a `stock:4`.
3. **Rompe y comprueba · 2 min:** envía un `GET` en lugar de `POST` a `/api/reservas` con `curl -sS -i http://127.0.0.1:18086/api/reservas` y comprueba la respuesta `HTTP/1.1 405 Method Not Allowed`.

---

### Tema 4: Calidad verificable: batería JUnit 5 + Mockito, JAR ejecutable (jar --main-class) y jlink · Experto · 60 min

#### Explicación

Un entregable profesional de Java combina tres evidencias reproducibles antes de salir a producción:
1. Pruebas automáticas rápidas en verde (**`./gradlew :dominio:test`** con JUnit 5 + Mockito de los módulos 6 y 7).
2. Empaquetado limpio declarando el punto de entrada en el manifiesto mediante **`jar --create --file tienda-aurora-final.jar --main-class com.aurora.finalapp.TiendaAuroraFinalApp -C out .`**.
3. Capacidad de ejecutarse sobre un runtime acotado (`jlink`) con memoria explícita (`-Xms64m -Xmx128m`).

#### Ejemplos

```animacion
j15-jar-calidad
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `--main-class` en `jar` | Escribe `Main-Class:` dentro de `META-INF/MANIFEST.MF` | `java -jar app.jar` falla con `no main manifest attribute` |
| Separar `:dominio` de pruebas y app | Mantiene las reglas puras probables en milisegundos con JUnit 5 + Mockito | Cada cambio exigiría levantar H2 y red para probar una regla |
| Flags `-Xms64m -Xmx128m` al arrancar JAR | Asegura huella predecible en cualquier servidor o contenedor | Riesgo de uso excesivo de RAM por defecto |

```bash
jar --create --file tienda-aurora-final.jar --main-class com.aurora.finalapp.TiendaAuroraFinalApp -C out .
java -Xms64m -Xmx128m -cp tienda-aurora-final.jar:$H2 com.aurora.finalapp.TiendaAuroraFinalApp
```

```salida
Prueba concurrente (5 hilos vs stock 3 CAF-001) -> aprobadas=3, rechazadas=2, stockFinal=0
TiendaAuroraFinalApp PID=81880 escuchando en http://127.0.0.1:18086
```

#### Comprueba que funciona

1. Genera `tienda-aurora-final.jar` usando `--main-class` y verifica con `jar --describe-module` o `unzip -p tienda-aurora-final.jar META-INF/MANIFEST.MF` que aparece `Main-Class: com.aurora.finalapp.TiendaAuroraFinalApp`.
2. Ejecuta el servidor empaquetado con `-Xms64m -Xmx128m`.
3. **Rompe y comprueba · 2 min:** genera un JAR temporal sin `--main-class`, intenta arrancarlo con `java -jar sin-main.jar` y observa el error exacto `no main manifest attribute, in sin-main.jar`.

---

### Tema 5: Diagnóstico en producción con jcmd y puente directo hacia Spring Boot · Experto · 60 min

#### Explicación

Mientras `TiendaAuroraFinalApp` está atendiendo peticiones HTTP en `:18086`, inspeccionamos su Heap real con **`jcmd $PID GC.heap_info`** y verificamos que al enviar **`kill -TERM $PID`** ejecuta el `ShutdownHook` cerrando el servidor HTTP limpiamente (`Apagado limpio de TiendaAuroraFinalApp (SIGTERM)`).

Con todo lo construido desde cero en **Java (M0–M15)** ya dominas los mismos cimientos internos sobre los que trabaja **Spring Boot**: donde antes escribías `HttpServer` y rutas manuales usarás `@RestController` con Tomcat + Virtual Threads; donde escribías `Connection.setAutoCommit(false)` y `rollback()` usarás `@Transactional` y HikariCP; y donde devolvías `ResultadoReserva` sellado traducirás errores a `ProblemDetail` RFC 9457.

#### Ejemplos

```animacion
j15-puente-spring
```

**Entiende cada pieza antes de programar:**

| Lo construido en Java 25 puro (M0–M15) | Equivalente directo en el curso de Spring Boot | Qué entiendes ahora por dentro |
|---|---|---|
| `HttpServer` + `newVirtualThreadPerTaskExecutor()` | Embedded Tomcat + `spring.threads.virtual.enabled=true` | Cómo atiende Spring miles de peticiones de red sin bloquear hilos SO |
| `setAutoCommit(false)` / `commit()` / `rollback()` + `PreparedStatement` | `@Transactional` + JdbcClient / Spring Data JPA + HikariCP | Por qué las transacciones y el SQL parametrizado previenen corrupción y SQLi |
| `ResultadoReserva` sellado + `switch` -> `201`/`409` + `ShutdownHook` | `@RestController` + `@RestControllerAdvice` + *Graceful Shutdown* | Cómo mapear errores de dominio a HTTP y apagar sin cortar peticiones |

```bash
jcmd $PID GC.heap_info
kill -TERM $PID
```

```salida
---JCMD---
81880:
garbage-first heap   total reserved 131072K, committed 67584K, used 26238K [0x0000000129000000, 0x0000000131000000)
 region size 1024K, 25 young (25600K), 0 survivors (0K)
---SERVER LOG---
Prueba concurrente (5 hilos vs stock 3 CAF-001) -> aprobadas=3, rechazadas=2, stockFinal=0
TiendaAuroraFinalApp PID=81880 escuchando en http://127.0.0.1:18086
Apagado limpio de TiendaAuroraFinalApp (SIGTERM)
```

#### Comprueba que funciona

1. Con `TiendaAuroraFinalApp` corriendo en `:18086`, inspecciona memoria viva con `jcmd $PID GC.heap_info`.
2. Detén el proceso ordenadamente con `kill -TERM $PID` y comprueba en logs el mensaje `Apagado limpio de TiendaAuroraFinalApp (SIGTERM)`.
3. **Rompe y comprueba · 2 min:** si intentas volver a consultar `curl http://127.0.0.1:18086/api/catalogo` después de `SIGTERM`, confirma que el puerto ya quedó liberado (`Failed to connect`) tras completar el apagado limpio.

---

## Taller 15: Entrega final de Tienda Aurora de cero a producción

**Objetivo:** ejecutar el flujo completo de punta a punta del proyecto final integrador en **OpenJDK 25 + H2 2.5**: compilación, empaquetado JAR, estrés concurrente sin sobreventa, servidor HTTP vivo probado con `curl`, diagnóstico `jcmd` y apagado `SIGTERM`.

1. Compila, empaqueta con `--main-class` y arranca con `-Xms64m -Xmx128m`:

```bash
javac -d out src/com/aurora/finalapp/*.java
jar --create --file tienda-aurora-final.jar --main-class com.aurora.finalapp.TiendaAuroraFinalApp -C out .
java -Xms64m -Xmx128m -cp tienda-aurora-final.jar:$H2 com.aurora.finalapp.TiendaAuroraFinalApp
```

2. Desde otra terminal ejecuta las comprobaciones en caliente:

```bash
curl -sS -i http://127.0.0.1:18086/api/catalogo
curl -sS -i -X POST "http://127.0.0.1:18086/api/reservas?sku=PAN-002"
curl -sS -i -X POST "http://127.0.0.1:18086/api/reservas?sku=CAF-001"
jcmd $PID GC.heap_info
kill -TERM $PID
```

3. Resultado integral verificado:

```salida
Prueba concurrente (5 hilos vs stock 3 CAF-001) -> aprobadas=3, rechazadas=2, stockFinal=0
GET /api/catalogo -> 200 OK
POST /api/reservas?sku=PAN-002 -> 201 Created (stockRestante=4)
POST /api/reservas?sku=CAF-001 -> 409 Conflict (Sin stock suficiente)
jcmd GC.heap_info -> used 26238K / region size 1024K
SIGTERM -> Apagado limpio de TiendaAuroraFinalApp (SIGTERM)
```

**Para ir más allá:** continúa directamente con el curso de **Spring Boot**, donde transformarás **Tienda Aurora** en un backend completo con Tomcat embebido, Spring Data JPA, Flyway, seguridad JWT y Observabilidad.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: jv15-puertos
pregunta: En arquitectura limpia, ¿qué NO debe conocer el dominio?
opciones:
- Sus propias reglas de negocio
- [x] Los detalles de infraestructura (la base de datos, el framework HTTP)
- Sus entidades
- Sus casos de uso
pista: Las dependencias apuntan hacia el dominio, no al revés.
paso: El dominio define puertos (interfaces) que la infraestructura implementa.
paso: Así el dominio no depende de la BD ni del framework; se puede probar aislado.
```

```practica
id: jv15-sobreventa
pregunta: Para que dos compras simultáneas no vendan más stock del que hay (sobreventa), ¿qué se necesita?
opciones:
- Más memoria
- [x] Control concurrente: una transacción con bloqueo o verificación atómica del stock
- Un mock del inventario
- Más hilos
pista: El problema es la condición de carrera sobre el stock.
paso: Sin control, dos hilos leen el mismo stock y ambos venden.
paso: Una transacción con bloqueo del registro impide la sobreventa.
```
