# Módulo 5: Atascos en la base de datos

**Objetivo:** encontrar y corregir los cuatro atascos más habituales de una base de datos: consultas sin índice, consultas en bucle, falta de conexiones y filas bloqueadas.

**Para practicar:** una carpeta nueva, `~/labs/carga-bd`, con Docker. Si la tienda de los capítulos anteriores sigue encendida, apágala (`docker compose down` en `~/labs/carga`), porque usa el mismo puerto 8080.

**Vienes de:** [Módulo 4: JMeter](/curso/pruebas-carga/4).

## Aprende construyendo

### Tema 1: Una base de datos de verdad · Aplicación · 35 min

#### Explicación

Hasta ahora la tienda fingía trabajar esperando 100 milisegundos. En las aplicaciones reales, gran parte de esa espera ocurre en la **base de datos**.

Vas a levantar **PostgreSQL** con un millón de pedidos y una aplicación Java que lo consulta. La aplicación usa una extensión llamada `pg_stat_statements`, que anota cuánto tarda cada consulta.

A la base se le limita a **un procesador** (`cpus: 1`). Así los atascos aparecen con poca carga y tu computador no se queda sin recursos.

#### Ejemplos

```animacion
pc05-medir
```

**Ejemplo 1 · Los archivos**

```bash
mkdir -p ~/labs/carga-bd/db ~/labs/carga-bd/pruebas
cd ~/labs/carga-bd
```

Guarda esto como `db/inicio.sql`. Crea las tablas y las llena la primera vez que arranca la base:

```sql
CREATE EXTENSION pg_stat_statements;

CREATE TABLE clientes (id int PRIMARY KEY, nombre text NOT NULL);
INSERT INTO clientes SELECT g, 'cliente ' || g FROM generate_series(1, 20000) g;

CREATE TABLE pedidos (id int PRIMARY KEY, cliente_id int NOT NULL, total int NOT NULL);
INSERT INTO pedidos
SELECT g, 1 + (g::bigint * 7919) % 20000, 1000 + g % 9000 FROM generate_series(1, 1000000) g;

CREATE TABLE productos (id int PRIMARY KEY, stock int NOT NULL);
INSERT INTO productos SELECT g, 1000000 FROM generate_series(1, 100) g;

ANALYZE;
```

Guarda esto como `Datos.java`:

<details>
<summary>Red de seguridad: ver código completo (124 líneas)</summary>

```java
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import java.net.InetSocketAddress;
import java.sql.Connection;
import java.sql.SQLException;
import java.util.concurrent.Executors;

public class Datos {
    static HikariDataSource pool;

    public static void main(String[] args) throws Exception {
        var c = new HikariConfig();
        c.setJdbcUrl("jdbc:postgresql://db:5432/tienda");
        c.setUsername("tienda");
        c.setPassword("solo-para-practicar");
        c.setMaximumPoolSize(Integer.parseInt(System.getenv().getOrDefault("POOL", "10")));
        c.setConnectionTimeout(2000);
        pool = new HikariDataSource(c);

        var s = HttpServer.create(new InetSocketAddress(8080), 1000);
        s.setExecutor(Executors.newVirtualThreadPerTaskExecutor());

        // 1. Pedidos de un cliente
        ruta(s, "/cliente", (con, n) -> texto(con,
            "SELECT count(*) || ' pedidos, total ' || sum(total) FROM pedidos WHERE cliente_id = ?", n));

        // 2a. Lista con una consulta por cada fila (el problema N+1)
        ruta(s, "/lista-lenta", (con, n) -> {
            var salida = new StringBuilder();
            try (var p = con.prepareStatement("SELECT id, cliente_id FROM pedidos ORDER BY id DESC LIMIT 100");
                 var filas = p.executeQuery()) {
                while (filas.next()) {
                    salida.append(filas.getInt(1)).append(' ')
                          .append(texto(con, "SELECT nombre FROM clientes WHERE id = ?", filas.getInt(2))).append('\n');
                }
            }
            return salida.toString();
        });

        // 2b. La misma lista con una sola consulta
        ruta(s, "/lista", (con, n) -> {
            var salida = new StringBuilder();
            try (var p = con.prepareStatement("""
                    SELECT p.id, c.nombre FROM pedidos p JOIN clientes c ON c.id = p.cliente_id
                    ORDER BY p.id DESC LIMIT 100""");
                 var filas = p.executeQuery()) {
                while (filas.next()) salida.append(filas.getInt(1)).append(' ').append(filas.getString(2)).append('\n');
            }
            return salida.toString();
        });

        // 3a. Comprar: la fila queda bloqueada mientras se espera al banco
        ruta(s, "/comprar-lento", (con, n) -> {
            con.setAutoCommit(false);
            descontar(con, n);
            banco();
            con.commit();
            return "comprado";
        });

        // 3b. Comprar: primero el banco, y la fila se bloquea lo mínimo
        s.createContext("/comprar", h -> {
            banco();
            atiende(h, (con, n) -> {
                descontar(con, n);
                return "comprado";
            });
        });

        s.createContext("/pool", h -> {
            var m = pool.getHikariPoolMXBean();
            responde(h, 200, "en uso " + m.getActiveConnections() + ", esperando " + m.getThreadsAwaitingConnection());
        });
        s.start();
        System.out.println("Datos lista en el puerto 8080");
    }

    interface Trabajo { String hacer(Connection con, int n) throws SQLException; }

    static void ruta(HttpServer s, String camino, Trabajo t) {
        s.createContext(camino, h -> atiende(h, t));
    }

    // Toma una conexión del pool, hace el trabajo y la devuelve
    static void atiende(HttpExchange h, Trabajo t) throws java.io.IOException {
        var q = h.getRequestURI().getQuery();               // por ejemplo n=15
        var n = q == null ? 1 : Integer.parseInt(q.substring(2));
        try (var con = pool.getConnection()) {
            responde(h, 200, t.hacer(con, n));
        } catch (SQLException e) {
            responde(h, 503, e.getMessage());
        }
    }

    static String texto(Connection con, String sql, int n) throws SQLException {
        try (var p = con.prepareStatement(sql)) {
            p.setInt(1, n);
            try (var r = p.executeQuery()) {
                return r.next() ? r.getString(1) : "";
            }
        }
    }

    static void descontar(Connection con, int producto) throws SQLException {
        try (var p = con.prepareStatement("UPDATE productos SET stock = stock - 1 WHERE id = ?")) {
            p.setInt(1, producto);
            p.executeUpdate();
        }
    }

    static void banco() {                                   // finge una llamada de 50 ms
        try { Thread.sleep(50); }
        catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    }

    static void responde(HttpExchange h, int codigo, String cuerpo) throws java.io.IOException {
        var b = cuerpo.getBytes();
        h.sendResponseHeaders(codigo, b.length);
        h.getResponseBody().write(b);
        h.close();
    }
}
```

</details>

Guarda esto como `Dockerfile`. Descarga las tres librerías que la aplicación necesita para hablar con PostgreSQL, y `--checksum` comprueba que sean las esperadas:

```dockerfile
# syntax=docker/dockerfile:1.7
FROM eclipse-temurin:25-jdk
ADD --checksum=sha256:73914527305a40cce504b0d3d90b23caf565136912d607ae8ae7c5895512332c \
    https://jdbc.postgresql.org/download/postgresql-42.7.14.jar /lib-app/pg.jar
ADD --checksum=sha256:2be45c641b841e81df87292e181f2c203500c5f0e9a1676f135927387f3cf40b \
    https://repo.maven.apache.org/maven2/com/zaxxer/HikariCP/7.1.0/HikariCP-7.1.0.jar /lib-app/hikari.jar
ADD --checksum=sha256:7e1446499b359675d8aabe6af2de86b85e72ae8a2a932c0b40d0e5ba57097439 \
    https://repo.maven.apache.org/maven2/org/slf4j/slf4j-api/2.0.20/slf4j-api-2.0.20.jar /lib-app/slf4j.jar
COPY Datos.java /app/
ENTRYPOINT ["java", "-cp", "/lib-app/*", "/app/Datos.java"]
```

Guarda esto como `compose.yaml`. La contraseña es solo para practicar en tu computador:

```yaml
services:
  db:
    image: postgres:18-alpine
    command: postgres -c shared_preload_libraries=pg_stat_statements
    environment:
      POSTGRES_USER: tienda
      POSTGRES_PASSWORD: solo-para-practicar
      POSTGRES_DB: tienda
    volumes: ['./db:/docker-entrypoint-initdb.d:ro']
    cpus: 1
    healthcheck:
      test: ['CMD', 'pg_isready', '-h', '127.0.0.1', '-U', 'tienda', '-d', 'tienda']
      interval: 2s
      retries: 30
  datos:
    build: .
    environment:
      POOL: ${POOL:-10}
    ports: ['127.0.0.1:8080:8080']
    depends_on:
      db: { condition: service_healthy }
    healthcheck:
      test: ['CMD', 'bash', '-c', 'exec 3<>/dev/tcp/localhost/8080']
      interval: 2s
      retries: 30
  k6:
    image: grafana/k6:2.4.0
    profiles: [carga]
    volumes: ['./pruebas:/pruebas:ro']
    depends_on:
      datos: { condition: service_healthy }
```

Y la prueba de carga como `pruebas/bd.js`:

```javascript
import http from 'k6/http';
import { check } from 'k6';

export const options = {
  vus: Number(__ENV.USUARIOS || 1),
  duration: '10s',
  thresholds: { http_req_failed: ['rate<0.01'], http_req_duration: ['p(95)<300'] },
};

export default function () {
  // IDS dice entre cuántos números distintos elegir
  const n = 1 + Math.floor(Math.random() * Number(__ENV.IDS || 1));
  const r = http.get(`http://datos:8080/${__ENV.RUTA || 'cliente'}?n=${n}`);
  check(r, { 'responde 200': (x) => x.status === 200 });
}
```

**Ejemplo 2 · Encender y medir**

```bash
docker compose build
docker compose up -d --wait
curl -s "localhost:8080/cliente?n=5"; echo
docker compose run --rm -e RUTA=cliente -e USUARIOS=20 -e IDS=20000 k6 run --quiet /pruebas/bd.js
```

```salida
50 pedidos, total 281800
    ✗ 'p(95)<300' p(95)=1.29s
    http_reqs......................: 249   23.636849/s
```

Con 20 usuarios, el 95 % de las respuestas tarda hasta 1,3 segundos y solo salen 24 por segundo. Pedir los pedidos de un cliente debería ser casi instantáneo.

#### Comprueba que funciona

El `curl` responde `50 pedidos, total 281800` y la prueba marca el umbral de tiempo en rojo.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Una base de datos de verdad», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `port is already allocated` significa que otra aplicación ocupa el 8080. Si la base no arranca, mira el motivo con `docker compose logs db`. Para empezar de cero: `docker compose down -v`.

### Tema 2: Encontrar la consulta culpable · Aplicación · 25 min

#### Explicación

No adivines. Pregunta a la base **en qué gastó el tiempo**. `pg_stat_statements` guarda, por cada consulta, cuántas veces se ejecutó y cuánto tardó.

Ordena por el tiempo **total**, no por el promedio. Una consulta rápida ejecutada un millón de veces puede pesar más que una lenta ejecutada dos veces.

Con la consulta localizada, `EXPLAIN ANALYZE` la ejecuta y muestra **cómo** la resolvió. `Seq Scan` significa que leyó la tabla entera, fila por fila.

#### Ejemplos

```animacion
pc05-culpable
```

**Ejemplo 1 · Las consultas que más tiempo consumen**

```bash
docker compose exec db psql -U tienda -d tienda -c "SELECT calls, round(mean_exec_time::numeric,1) AS ms_media, round(total_exec_time::numeric) AS ms_total, left(query,60) AS consulta FROM pg_stat_statements ORDER BY total_exec_time DESC LIMIT 3"
```

```salida
 calls | ms_media | ms_total |                           consulta
-------+----------+----------+--------------------------------------------------------------
   249 |    406.6 |   101243 | SELECT count(*) || $2 || sum(total) FROM pedidos WHERE clien
```

Las 249 ejecuciones sumaron 101 segundos de trabajo en una prueba de unos 10. Hubo unas diez consultas a la vez peleando por el procesador.

**Ejemplo 2 · Cómo la resuelve**

```bash
docker compose exec db psql -U tienda -d tienda -c "EXPLAIN ANALYZE SELECT count(*), sum(total) FROM pedidos WHERE cliente_id = 5"
```

```salida
->  Parallel Seq Scan on pedidos
      Filter: (cliente_id = 5)
      Rows Removed by Filter: 333317
Execution Time: 32.171 ms
```

Para encontrar 50 pedidos leyó el millón entero (la cifra de filas descartadas es por cada uno de los tres procesos que se la repartieron). Sola tarda 32 ms; con 20 personas a la vez, cientos.

#### Comprueba que funciona

La consulta de `pedidos` sale la primera y el plan contiene `Seq Scan`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Encontrar la consulta culpable», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si la tabla de estadísticas sale vacía, repite la prueba de carga antes de consultarla. `relation "pg_stat_statements" does not exist` indica que falta la línea `CREATE EXTENSION`: corrígela y usa `docker compose down -v`.

### Tema 3: Poner el índice · Integración · 20 min

#### Explicación

Un **índice** es como el índice alfabético de un libro: permite ir directo a las filas sin leer todas las páginas.

Se crea sobre las columnas que aparecen en el `WHERE`. En una base en producción se usa `CONCURRENTLY`, que tarda más pero no impide escribir en la tabla mientras se crea.

No pongas índices en todo: cada uno ocupa espacio y hace un poco más lentas las escrituras.

#### Ejemplos

```animacion
pc05-indice
```

**Ejemplo 1 · Crear y volver a medir**

```bash
docker compose exec db psql -U tienda -d tienda -c "CREATE INDEX CONCURRENTLY pedidos_cliente ON pedidos (cliente_id)"
docker compose exec db psql -U tienda -d tienda -c "EXPLAIN ANALYZE SELECT count(*), sum(total) FROM pedidos WHERE cliente_id = 5"
docker compose run --rm -e RUTA=cliente -e USUARIOS=20 -e IDS=20000 k6 run --quiet /pruebas/bd.js
```

```salida
->  Bitmap Index Scan on pedidos_cliente
Execution Time: 0.331 ms
    ✓ 'p(95)<300' p(95)=11.02ms
    http_reqs......................: 38466  3845.474699/s
```

La misma máquina y el mismo código pasan de **24 a 3.845** respuestas por segundo, y el p95 baja de 1,3 segundos a 11 milisegundos.

#### Comprueba que funciona

El plan dice `Index Scan` y el umbral queda en verde.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Poner el índice», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si aún aparece `Seq Scan`, el índice no se creó sobre `cliente_id`. Compruébalo con `\d pedidos` dentro de `psql`.

### Tema 4: Consultas en bucle (N+1) · Integración · 25 min

#### Explicación

A veces cada consulta es rapidísima y la pantalla sigue lenta. Ocurre cuando el código pide una lista y después hace **una consulta más por cada fila**.

Se llama problema **N+1**: una consulta para la lista y N para los detalles. Las librerías que generan SQL solas (ORM) lo producen con facilidad.

No se descubre mirando consultas lentas, sino mirando **cuántas veces** se ejecuta cada una.

#### Ejemplos

```animacion
pc05-bucle
```

**Ejemplo 1 · La misma lista, de dos formas**

```bash
docker compose exec db psql -U tienda -d tienda -c "SELECT pg_stat_statements_reset()"
docker compose run --rm -e RUTA=lista-lenta -e USUARIOS=20 -e IDS=1 k6 run --quiet /pruebas/bd.js
docker compose exec db psql -U tienda -d tienda -c "SELECT calls, left(query,50) FROM pg_stat_statements ORDER BY calls DESC LIMIT 3"
docker compose run --rm -e RUTA=lista -e USUARIOS=20 -e IDS=1 k6 run --quiet /pruebas/bd.js
```

```salida
    http_reqs......................: 2512   249.600885/s
 calls  |                        left
--------+----------------------------------------------------
 251200 | SELECT nombre FROM clientes WHERE id = $1
   2512 | SELECT id, cliente_id FROM pedidos ORDER BY id DES
    http_reqs......................: 17404  1739.728059/s
```

La versión lenta ejecutó 100 consultas de nombres por cada lista. Con un solo `JOIN` salen **siete veces más** respuestas. Con la base en otro servidor la diferencia crece, porque cada consulta viaja por la red.

#### Comprueba que funciona

`calls` de la consulta de clientes es exactamente 100 veces el de la lista.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Consultas en bucle (N+1)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** ejecuta el `reset` justo antes de la prueba, para no sumar pruebas anteriores.

### Tema 5: El pool de conexiones · Integración · 25 min

#### Explicación

Abrir una conexión a la base cuesta, así que la aplicación mantiene unas cuantas abiertas y las presta. Ese conjunto es el **pool**.

Si todas están prestadas, las demás peticiones esperan en fila. La base puede estar descansando mientras los usuarios esperan.

La cuenta es sencilla: si cada compra retiene una conexión 50 ms, una conexión da 20 compras por segundo y 10 conexiones dan 200.

Agrandar el pool no crea más procesadores. Pasado cierto punto solo aumenta la pelea dentro de la base.

#### Ejemplos

```animacion
pc05-pool
```

**Ejemplo 1 · Compras con 2, 10 y 50 conexiones**

`comprar-lento` llama al banco (50 ms fingidos) **con la conexión tomada**. Repite la prueba cambiando `POOL`:

```bash
export POOL=2
docker compose up -d --wait datos
docker compose run --rm -e RUTA=comprar-lento -e USUARIOS=50 -e IDS=100 k6 run --quiet /pruebas/bd.js
```

Cambia el 2 por 10 y por 50 y anota cada resultado. Al terminar, vuelve al valor normal:

```bash
unset POOL
docker compose up -d --wait datos
```

Con `POOL=2` la prueba muestra:

```salida
    ✗ 'p(95)<300' p(95)=1.39s
    http_reqs......................: 418    36.776296/s
```

| POOL | Compras por segundo | p95 | Cuenta teórica |
|---|---|---|---|
| 2 | 37 | 1,39 s | 40 |
| 10 | 182 | 313 ms | 200 |
| 50 | 718 | 127 ms | 1.000 |

Con 50 ya no se cumple la cuenta: el procesador de la base empieza a ser el límite. En consultas rápidas como `cliente`, pasar de 10 a 50 conexiones casi no cambia nada, y con 200 el p95 subió de 24 a 107 ms.

Usa `export`: si escribes `POOL=2` solo delante del primer comando, el siguiente `docker compose run` recrea la aplicación con 10.

#### Comprueba que funciona

Las compras por segundo suben al agrandar el pool de 2 a 10.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El pool de conexiones», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** comprueba el valor con `docker compose exec datos printenv POOL`. Los errores con `POOL=2` son peticiones que esperaron más de 2 segundos una conexión.

### Tema 6: Filas bloqueadas · Máster · 30 min

#### Explicación

Cuando una transacción modifica una fila, la **bloquea** hasta que termina. Si otra quiere cambiar la misma fila, espera.

Si todos compran el mismo producto y la transacción espera al banco, las compras pasan **de una en una**. Ni el índice ni un pool grande lo arreglan.

La solución es acortar el tiempo con la fila bloqueada: llamar a servicios lentos **fuera** de la transacción. En una tienda real además hay que devolver el producto si el pago falla.

#### Ejemplos

```animacion
pc05-bloqueo
```

**Ejemplo 1 · Todos compran el producto 1**

```bash
docker compose run --rm -e RUTA=comprar-lento -e USUARIOS=50 -e IDS=1 k6 run --quiet /pruebas/bd.js
```

**Ejemplo 2 · Mirar el bloqueo mientras ocurre**

Lanza otra vez la prueba anterior y, **desde otra terminal** en la misma carpeta, ejecuta:

```bash
curl -s localhost:8080/pool; echo
docker compose exec db psql -U tienda -d tienda -c "SELECT wait_event_type, wait_event, state, count(*) FROM pg_stat_activity WHERE datname='tienda' AND pid <> pg_backend_pid() GROUP BY 1,2,3 ORDER BY 4 DESC"
```

```salida
en uso 10, esperando 40
 wait_event_type |  wait_event   |        state        | count
-----------------+---------------+---------------------+-------
 Lock            | transactionid | active              |     9
 Client          | ClientRead    | idle in transaction |     1
```

Una compra tiene la fila y está esperando al banco (`idle in transaction`). Nueve esperan esa fila (`Lock`) y otras 40 peticiones ni siquiera consiguen conexión.

**Ejemplo 3 · La versión corregida**

```bash
docker compose run --rm -e RUTA=comprar -e USUARIOS=50 -e IDS=1 k6 run --quiet /pruebas/bd.js
```

| Prueba | Compras por segundo | p95 | Errores |
|---|---|---|---|
| `comprar-lento`, un producto | 20 | 3,13 s | 5 % |
| `comprar`, un producto | 963 | 54 ms | 0 |

#### Comprueba que funciona

La versión lenta queda cerca de 20 por segundo (una compra cada 50 ms) y la corregida la multiplica por decenas.

**Si no ves eso:** si la consulta de bloqueos sale vacía, la prueba ya había terminado; dura 10 segundos. Al acabar la práctica, apaga todo con `docker compose down -v`.

**Rompe y comprueba · 2 min:** vuelve a ejecutar `pruebas/bd.js` con la versión lenta sin optimizar el bloqueo o la consulta y mira los bloqueos mientras corre. El rendimiento cae cerca de 20 por segundo (unos 50 ms por compra) hasta restaurar el arreglo.

---

## Autoevaluación del capítulo

```practica
id: pc05-total
pregunta: ¿Qué consulta conviene mirar primero en las estadísticas?
opciones:
- La de mayor tiempo promedio
- [x] La de mayor tiempo total acumulado
- La más larga de escribir
- La última ejecutada
pista: Cuenta también las repeticiones.
paso: Tiempo total es veces por duración.
paso: Es la que más recursos ha consumido.
```

```practica
id: pc05-pool
pregunta: La base está casi desocupada y las peticiones esperan. Cada una retiene la conexión mientras llama a otro servicio. ¿Qué haces primero?
opciones:
- [x] Sacar la llamada externa del tiempo en que se tiene la conexión
- Añadir un índice
- Subir los usuarios de la prueba
- Poner 500 conexiones
pista: La conexión está ocupada sin trabajar.
paso: Se presta, espera 50 ms y no consulta nada.
paso: Liberarla antes multiplica lo que rinde el mismo pool.
```

```practica
id: pc05-bucle
pregunta: Ninguna consulta es lenta, pero una se ejecuta 100 veces por cada página. ¿Qué es?
opciones:
- Un bloqueo
- [x] Un problema N+1
- Un índice de más
- Falta de memoria
pista: Una para la lista y muchas para los detalles.
paso: El código consulta dentro de un bucle.
paso: Se resuelve trayendo todo con una consulta.
```

## Qué sigue

Continúa con [Módulo 6: Atascos en procesador, memoria y servicios externos](/curso/pruebas-carga/6).
