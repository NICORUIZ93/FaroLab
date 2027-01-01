# Módulo 16: Proyecto final integrador: Tienda Aurora de cero a producción

**Al terminar podrás** unir lo aprendido en una tienda que guarda en base de datos, atiende por HTTP y no vende más de lo que tiene.

**Vienes de:** [Módulo 15: Logging profesional con SLF4J y Logback](/curso/java/15).

## Aprende construyendo

### Tema 1: Organizar la tienda en capas: reglas, interfaces y base de datos · Experto · 60 min

#### Explicación

El proyecto separa las **reglas del negocio** de lo que habla con el exterior (base de datos y HTTP).

Las reglas usan tipos que ya conoces: `Producto` es un `record`, y `ResultadoReserva` es una `sealed interface` con dos casos, `Aprobada` y `Rechazada` (capítulo 1).

Así la parte HTTP responde con un `switch`: `201 Created` si se aprobó o `409 Conflict` si no, y el compilador exige atender los dos.

#### Ejemplos

```animacion
j15-arquitectura-capas
```

[Laboratorio visual interactivo: Arquitectura en capas y fronteras limpias](/visuals/temas/java/modulo-13-arquitectura.html)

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

Guarda cada `record` e interfaz en su propio archivo dentro de `src/com/aurora/finalapp/` y compila:

```bash
javac -d out src/com/aurora/finalapp/*.java
```

```salida
(sin mensajes: compiló)
```

Si no imprime nada, compiló. La aplicación que los usa la copias en el tema 2.

#### Comprueba que funciona

1. Comprueba que ningún método SQL devuelve objetos HTTP (`HttpExchange`) ni los endpoints conocen tablas SQL.
2. **Rompe y comprueba · 2 min:** añade temporalmente `record Pendiente(String sku) implements ResultadoReserva {}` al `permits` de `ResultadoReserva`, compila y observa cómo `javac` te obliga inmediatamente a cubrir `Pendiente` en ambos `switch` de `TiendaAuroraFinalApp`.

---

### Tema 2: Persistencia transaccional H2 y control concurrente de inventario sin sobreventa · Experto · 65 min

#### Explicación

**Sobreventa**: quedan 3 bolsas, llegan 5 compradores a la vez, todos leen «3» y a todos se les vende.

Se evita con tres cosas que ya viste:

1. La tabla no admite valores negativos: `CHECK (stock >= 0)`.
2. La venta va en una **transacción** (`commit` o `rollback`).
3. Se comprueba y descuenta en un solo paso: **`UPDATE productos SET stock = stock - ? WHERE sku = ? AND stock >= ?`**.

Para probarlo se lanzan 5 hilos virtuales a la vez. `CountDownLatch` es la señal de salida que los libera juntos. El resultado debe ser 3 aprobadas, 2 rechazadas y stock 0.

#### Ejemplos

```animacion
j15-concurrencia-h2
```

**Paso 1. La aplicación completa.** Guárdala como `src/com/aurora/finalapp/TiendaAuroraFinalApp.java`:

`TiendaAuroraFinalApp.java`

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

**Paso 2.** Baja el driver de H2, guarda su ruta en la variable `H2`, compila y empaqueta:

```bash
curl -L -o h2.jar https://repo.maven.apache.org/maven2/com/h2database/h2/2.5.252/h2-2.5.252.jar
H2=h2.jar
javac -d out src/com/aurora/finalapp/*.java
jar --create --file tienda-aurora-final.jar --main-class com.aurora.finalapp.TiendaAuroraFinalApp -C out .
```

En Windows usa Git Bash y separa las rutas de `-cp` con `;` en lugar de `:`. La variable `H2` vive solo en esa terminal: si abres otra, repite `H2=h2.jar`.

```bash
java -cp tienda-aurora-final.jar:$H2 com.aurora.finalapp.TiendaAuroraFinalApp --solo-concurrencia
```

```salida
Prueba concurrente (5 hilos vs stock 3 CAF-001) -> aprobadas=3, rechazadas=2, stockFinal=0
```

#### Comprueba que funciona

1. Cambia temporalmente el stock inicial de `CAF-001` a `1` y comprueba que responde `aprobadas=1, rechazadas=4, stockFinal=0`.
2. **Rompe y comprueba · 2 min:** quita temporalmente `AND stock >= ?` del `UPDATE` dejando solo `WHERE sku = ?` y borra también la línea `ps.setInt(3, cantidad);` (ya no hay tercer `?`), ejecuta `--solo-concurrencia` y observa cómo la restricción `CHECK (stock >= 0)` de H2 atrapa los dos intentos sobrantes con `JdbcSQLIntegrityConstraintViolationException`. Restaura `AND stock >= ?`.

---

### Tema 3: La API de la tienda con HttpServer, probada con curl · Experto · 65 min

#### Explicación

El programa levanta un `HttpServer` en `http://127.0.0.1:18086` con dos direcciones:

- `GET /api/catalogo`: los productos y su stock.
- `POST /api/reservas?sku=...`: reserva uno. Responde `201` si hay y `409` si se agotó.

Pruébalo desde otra terminal con `curl -sS -i` y comprueba que el stock cambia.

#### Ejemplos

```animacion
j15-http-caliente
```

El programa es el `TiendaAuroraFinalApp.java` que copiaste en el tema 2. Déjalo corriendo y llámalo desde otra terminal:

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

### Tema 4: Comprobar antes de entregar: prueba de concurrencia, JAR ejecutable y memoria limitada · Experto · 60 min

#### Explicación

Antes de dar algo por terminado, tres comprobaciones que cualquiera puede repetir:

1. La prueba de concurrencia da el resultado esperado (`--solo-concurrencia`).
2. Se empaqueta en un **JAR** que sabe qué clase arrancar (`--main-class`).
3. Corre con la memoria limitada: `-Xms64m -Xmx128m`.

#### Ejemplos

```animacion
j15-jar-calidad
```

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
2. **Rompe y comprueba · 2 min:** genera un JAR temporal sin `--main-class`, intenta arrancarlo con `java -jar sin-main.jar` y observa el error exacto `no main manifest attribute, in sin-main.jar`.

---

### Tema 5: Diagnóstico en producción con jcmd y puente directo hacia Spring Boot · Experto · 60 min

#### Explicación

Con la tienda en marcha, mira su memoria con `jcmd $PID GC.heap_info` y apágala con `kill -TERM $PID`: debe avisar que cerró limpiamente.

Lo que hiciste a mano es lo que **Spring Boot** hace por ti:

| Aquí | En Spring Boot |
|---|---|
| `HttpServer` y rutas | `@RestController` |
| `commit` y `rollback` | `@Transactional` |
| abrir conexiones | un grupo de conexiones (HikariCP) |
| `ResultadoReserva` rechazada | un error HTTP estándar (`ProblemDetail`) |

#### Ejemplos

```animacion
j15-puente-spring
```

```bash
# Busca el número de proceso de la tienda (debe estar corriendo):
PID=$(jps | grep TiendaAuroraFinalApp | cut -d' ' -f1)
jcmd $PID GC.heap_info
kill -TERM $PID
```

```salida
81880:
garbage-first heap   total reserved 131072K, committed 67584K, used 26238K [0x0000000129000000, 0x0000000131000000)
 region size 1024K, 25 young (25600K), 0 survivors (0K)
Prueba concurrente (5 hilos vs stock 3 CAF-001) -> aprobadas=3, rechazadas=2, stockFinal=0
TiendaAuroraFinalApp PID=81880 escuchando en http://127.0.0.1:18086
Apagado limpio de TiendaAuroraFinalApp (SIGTERM)
```

#### Comprueba que funciona

1. **Rompe y comprueba · 2 min:** si intentas volver a consultar `curl http://127.0.0.1:18086/api/catalogo` después de `SIGTERM`, confirma que el puerto ya quedó liberado (`Failed to connect`) tras completar el apagado limpio.

---

## Taller 16: Entrega final de Tienda Aurora de cero a producción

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
# Busca el número de proceso de la tienda (debe estar corriendo):
PID=$(jps | grep TiendaAuroraFinalApp | cut -d' ' -f1)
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
