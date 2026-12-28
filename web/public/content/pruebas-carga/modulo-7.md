# Módulo 7: Proyecto final: ¿aguanta 1.000 usuarios?

**Objetivo:** recibir una tienda con varios atascos, comprobar que no cumple la meta, corregirla un problema cada vez guiándote por las medidas y explicar el resultado en un informe.

**Para practicar:** una carpeta nueva, `~/labs/carga-final`, con Docker y unos 2 GB de memoria libre. Apaga antes las aplicaciones de los capítulos anteriores, porque usan el mismo puerto 8080.

**Vienes de:** [Módulo 6: Atascos en procesador, memoria y servicios externos](/curso/pruebas-carga/6).

## Aprende construyendo

### Tema 1: La meta y la primera medida · Integración · 35 min

#### Explicación

«Que aguante mucho» no se puede comprobar. La **meta** de este proyecto es concreta: con 1.000 personas a la vez, cada página responde en menos de 500 ms el 95 % de las veces y falla menos del 1 %.

Una persona no hace clic sin parar: lee. La prueba espera entre 1 y 3 segundos entre páginas, así que 1.000 personas son unas 500 peticiones por segundo.

El reparto imita una tienda: 60 % mira la portada, 30 % sus pedidos y 10 % compra. La mitad de las compras van al mismo producto de moda.

#### Ejemplos

```animacion
pc07-meta
```

**Ejemplo 1 · La tienda**

```bash
mkdir -p ~/labs/carga-final/db ~/labs/carga-final/pruebas
cd ~/labs/carga-final
```

Guarda esto como `db/inicio.sql`:

```sql
CREATE EXTENSION pg_stat_statements;

CREATE TABLE productos (id int PRIMARY KEY, nombre text NOT NULL, stock int NOT NULL);
INSERT INTO productos SELECT g, 'producto ' || g, 1000000 FROM generate_series(1, 100) g;

CREATE TABLE pedidos (id serial PRIMARY KEY, cliente_id int NOT NULL, producto_id int NOT NULL);
INSERT INTO pedidos (cliente_id, producto_id)
SELECT 1 + (g::bigint * 7919) % 20000, 1 + g % 100 FROM generate_series(1, 600000) g;

ANALYZE;
```

Guarda esto como `Final.java`. Tiene problemas puestos a propósito:

<details>
<summary>Red de seguridad: ver código completo (117 líneas)</summary>

```java
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import java.net.InetSocketAddress;
import java.sql.Connection;
import java.sql.SQLException;
import java.util.concurrent.Executors;

public class Final {
    static HikariDataSource pool;

    public static void main(String[] args) throws Exception {
        var c = new HikariConfig();
        c.setJdbcUrl("jdbc:postgresql://db:5432/tienda");
        c.setUsername("tienda");
        c.setPassword("solo-para-practicar");
        c.setMaximumPoolSize(10);
        c.setConnectionTimeout(2000);
        pool = new HikariDataSource(c);

        var s = HttpServer.create(new InetSocketAddress(8080), 4000);
        s.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
        s.createContext("/portada", h -> portada(h));
        s.createContext("/mis-pedidos", h -> misPedidos(h));
        s.createContext("/comprar", h -> comprar(h));
        s.start();
        System.out.println("Tienda lista en el puerto 8080");
    }

    // PORTADA: los 5 productos más vendidos
    static void portada(HttpExchange h) throws java.io.IOException {
        atiende(h, Final::masVendidos);
    }

    static String masVendidos(Connection con) throws SQLException {
        var salida = new StringBuilder();
        try (var p = con.prepareStatement("""
                SELECT pr.nombre, count(*) FROM pedidos pe JOIN productos pr ON pr.id = pe.producto_id
                GROUP BY pr.nombre ORDER BY count(*) DESC LIMIT 5""");
             var f = p.executeQuery()) {
            while (f.next()) salida.append(f.getString(1)).append(' ').append(f.getInt(2)).append('\n');
        }
        return salida.toString();
    }

    // MIS PEDIDOS: los últimos 20 pedidos de un cliente
    static void misPedidos(HttpExchange h) throws java.io.IOException {
        var cliente = numero(h);
        atiende(h, con -> {
            var salida = new StringBuilder();
            try (var p = con.prepareStatement(
                    "SELECT id, producto_id FROM pedidos WHERE cliente_id = ? ORDER BY id DESC LIMIT 20")) {
                p.setInt(1, cliente);
                try (var f = p.executeQuery()) {
                    while (f.next()) salida.append(f.getInt(1)).append(' ').append(nombre(con, f.getInt(2))).append('\n');
                }
            }
            return salida.toString();
        });
    }

    static String nombre(Connection con, int producto) throws SQLException {
        try (var p = con.prepareStatement("SELECT nombre FROM productos WHERE id = ?")) {
            p.setInt(1, producto);
            try (var f = p.executeQuery()) {
                return f.next() ? f.getString(1) : "";
            }
        }
    }

    // COMPRAR: descontar, cobrar y guardar el pedido
    static void comprar(HttpExchange h) throws java.io.IOException {
        var producto = numero(h);
        atiende(h, con -> {
            con.setAutoCommit(false);
            ejecuta(con, "UPDATE productos SET stock = stock - 1 WHERE id = ?", producto);
            cobrar();
            ejecuta(con, "INSERT INTO pedidos (cliente_id, producto_id) VALUES (1, ?)", producto);
            con.commit();
            return "comprado";
        });
    }

    static void cobrar() {                                  // finge un banco que tarda 100 ms
        try { Thread.sleep(100); }
        catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    }

    static void ejecuta(Connection con, String sql, int n) throws SQLException {
        try (var p = con.prepareStatement(sql)) {
            p.setInt(1, n);
            p.executeUpdate();
        }
    }

    interface Trabajo { String hacer(Connection con) throws SQLException; }

    static void atiende(HttpExchange h, Trabajo t) throws java.io.IOException {
        try (var con = pool.getConnection()) {
            responde(h, 200, t.hacer(con));
        } catch (SQLException e) {
            responde(h, 503, e.getMessage());
        }
    }

    static int numero(HttpExchange h) {                     // de "n=15" saca 15
        return Integer.parseInt(h.getRequestURI().getQuery().substring(2));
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

Guarda esto como `Dockerfile`:

```dockerfile
# syntax=docker/dockerfile:1.7
FROM eclipse-temurin:25-jdk
ADD --checksum=sha256:73914527305a40cce504b0d3d90b23caf565136912d607ae8ae7c5895512332c \
    https://jdbc.postgresql.org/download/postgresql-42.7.14.jar /lib-app/pg.jar
ADD --checksum=sha256:2be45c641b841e81df87292e181f2c203500c5f0e9a1676f135927387f3cf40b \
    https://repo.maven.apache.org/maven2/com/zaxxer/HikariCP/7.1.0/HikariCP-7.1.0.jar /lib-app/hikari.jar
ADD --checksum=sha256:7e1446499b359675d8aabe6af2de86b85e72ae8a2a932c0b40d0e5ba57097439 \
    https://repo.maven.apache.org/maven2/org/slf4j/slf4j-api/2.0.20/slf4j-api-2.0.20.jar /lib-app/slf4j.jar
COPY Final.java /app/
ENTRYPOINT ["java", "-cp", "/lib-app/*", "/app/Final.java"]
```

Como `compose.yaml`:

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
  tienda:
    build: .
    cpus: 1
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
      tienda: { condition: service_healthy }
```

Y la prueba como `pruebas/mil.js`:

```javascript
import http from 'k6/http';
import { check, sleep } from 'k6';

const META = Number(__ENV.USUARIOS || 1000);

// Sube hasta la meta en 20 segundos y se queda 20 segundos
export const options = {
  stages: [
    { duration: '20s', target: META },
    { duration: '20s', target: META },
  ],
  thresholds: {
    'http_req_failed': ['rate<0.01'],
    'http_req_duration{name:portada}': ['p(95)<500'],
    'http_req_duration{name:mis-pedidos}': ['p(95)<500'],
    'http_req_duration{name:comprar}': ['p(95)<500'],
  },
  summaryTrendStats: ['med', 'p(95)', 'max'],
};

function pide(pagina, n) {
  const r = http.get(`http://tienda:8080/${pagina}?n=${n}`, { tags: { name: pagina } });
  check(r, { 'responde 200': (x) => x.status === 200 });
}

export default function () {
  const dado = Math.random();
  if (dado < 0.6) pide('portada', 1);
  else if (dado < 0.9) pide('mis-pedidos', 1 + Math.floor(Math.random() * 20000));
  else pide('comprar', Math.random() < 0.5 ? 1 : 1 + Math.floor(Math.random() * 100));  // un producto de moda
  sleep(1 + Math.random() * 2);                            // cada persona lee 2 s en promedio
}
```

**Ejemplo 2 · La primera medida**

```bash
docker compose up -d --build --wait
docker compose run --rm k6 run --quiet /pruebas/mil.js
```

```salida
    ✗ 'p(95)<500' p(95)=2.1s
    ✗ 'p(95)<500' p(95)=2.21s
    ✗ 'p(95)<500' p(95)=2.69s
    ✗ 'rate<0.01' rate=92.54%
```

Las tres páginas fallan y 92 de cada 100 peticiones dan error. Anota estas cifras: sin una medida de partida no podrás demostrar ninguna mejora.

#### Comprueba que funciona

La prueba dura unos 40 segundos y termina con los umbrales en rojo.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «La meta y la primera medida», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `k6` se cierra solo, a Docker le falta memoria: cierra otros programas o súbele el límite en sus ajustes.

### Tema 2: Primer arreglo, la portada · Integración · 25 min

#### Explicación

El método es siempre el mismo: **medir, buscar lo que más pesa, cambiar una sola cosa y volver a medir**. Si cambias tres a la vez, no sabrás cuál sirvió.

Las estadísticas muestran que la consulta de la portada se lleva casi todo el tiempo: agrupa 600.000 pedidos en cada visita para mostrar cinco nombres.

Los más vendidos no cambian cada segundo. Se calculan una vez y se reutilizan durante 5 segundos.

#### Ejemplos

```animacion
pc07-portada
```

**Ejemplo 1 · Buscar al culpable**

```bash
docker compose exec db psql -U tienda -d tienda -qc "SELECT pg_stat_statements_reset()"
docker compose run --rm k6 run --quiet /pruebas/mil.js
docker compose exec db psql -U tienda -d tienda -c "SELECT calls, round(mean_exec_time::numeric,1) AS ms_media, round(total_exec_time::numeric) AS ms_total, left(regexp_replace(query,'\s+',' ','g'),55) AS consulta FROM pg_stat_statements ORDER BY total_exec_time DESC LIMIT 4"
```

```salida
 calls | ms_media | ms_total |             consulta
   348 |   1029.2 |   358157 | SELECT pr.nombre, count(*) FROM pedidos pe JOIN product
   185 |    235.2 |    43521 | SELECT id, producto_id FROM pedidos WHERE cliente_id =
```

**Ejemplo 2 · El cambio**

En `Final.java`, sustituye todo desde la línea `// PORTADA` hasta la línea anterior a `static String masVendidos` por esto:

```java
    // PORTADA: se calcula como mucho una vez cada 5 segundos
    static String guardada;
    static long caduca;

    static void portada(HttpExchange h) throws java.io.IOException {
        try {
            responde(h, 200, portadaGuardada());
        } catch (SQLException e) {
            responde(h, 503, e.getMessage());
        }
    }

    // synchronized: cuando caduca, la recalcula uno solo y los demás esperan
    static synchronized String portadaGuardada() throws SQLException {
        if (System.currentTimeMillis() > caduca) {
            try (var con = pool.getConnection()) {
                guardada = masVendidos(con);
            }
            caduca = System.currentTimeMillis() + 5000;
        }
        return guardada;
    }
```

Reconstruye y mide:

```bash
docker compose up -d --build --wait tienda
docker compose exec db psql -U tienda -d tienda -qc "SELECT pg_stat_statements_reset()"
docker compose run --rm k6 run --quiet /pruebas/mil.js
docker compose exec db psql -U tienda -d tienda -c "SELECT calls, round(mean_exec_time::numeric,1) AS ms_media, round(total_exec_time::numeric) AS ms_total, left(regexp_replace(query,'\s+',' ','g'),55) AS consulta FROM pg_stat_statements ORDER BY total_exec_time DESC LIMIT 4"
```

```salida
    ✗ 'p(95)<500' p(95)=4.26s
    ✗ 'rate<0.01' rate=20.07%
  1378 |    197.0 |   271413 | SELECT id, producto_id FROM pedidos WHERE cliente_id =
```

Los errores bajan de 92 % a 20 %. Aún no se cumple, pero ahora hay **otro** primer culpable.

#### Comprueba que funciona

La consulta de la portada deja de ser la primera y los errores caen muchísimo.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Primer arreglo, la portada», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** comprueba que escribiste `--build`; sin él sigue corriendo el código anterior.

### Tema 3: Segundo arreglo, el índice · Integración · 20 min

#### Explicación

La consulta de los pedidos filtra por `cliente_id` y no tiene índice. Es el problema del capítulo 5.

El cambio es en la base, así que no hay que reconstruir la aplicación. Lo que viene después enseña algo importante: **arreglar la consulta culpable no garantiza que las páginas mejoren mucho**.

#### Ejemplos

```animacion
pc07-indice
```

**Ejemplo 1 · Crear el índice y medir**

```bash
docker compose exec db psql -U tienda -d tienda -c "CREATE INDEX CONCURRENTLY pedidos_cliente ON pedidos (cliente_id)"
docker compose exec db psql -U tienda -d tienda -qc "SELECT pg_stat_statements_reset()"
docker compose run --rm k6 run --quiet /pruebas/mil.js
docker compose exec db psql -U tienda -d tienda -c "SELECT calls, round(mean_exec_time::numeric,1) AS ms_media, round(total_exec_time::numeric) AS ms_total, left(regexp_replace(query,'\s+',' ','g'),55) AS consulta FROM pg_stat_statements ORDER BY total_exec_time DESC LIMIT 4"
```

```salida
    ✗ 'rate<0.01' rate=14.05%
   709 |    385.1 |   273013 | UPDATE productos SET stock = stock - 1 WHERE id = $1
```

La consulta pasó de 197 ms a 0,1 ms, pero los errores solo bajaron de 20 % a 14 %. El tiempo se concentra ahora en el `UPDATE` de las compras.

#### Comprueba que funciona

El `UPDATE` aparece primero en las estadísticas.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Segundo arreglo, el índice», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sigue primero el `SELECT` de pedidos, revisa que el índice se creara respondiendo `CREATE INDEX`.

### Tema 4: Tercer arreglo, la consulta en bucle · Integración · 20 min

#### Explicación

`misPedidos` hace una consulta más por cada fila para buscar el nombre del producto: es el problema **N+1**.

Con el índice puesto, cada una de esas consultas es muy rápida, así que aquí la mejora es **pequeña**. Se corrige porque cada petición ocupa la conexión menos tiempo, y conviene anotarlo tal cual.

#### Ejemplos

```animacion
pc07-bucle
```

**Ejemplo 1 · Una sola consulta**

Sustituye desde la línea `// MIS PEDIDOS` hasta la línea anterior a `// COMPRAR`. El método `nombre` desaparece:

```java
    // MIS PEDIDOS: los últimos 20 pedidos de un cliente, en una sola consulta
    static void misPedidos(HttpExchange h) throws java.io.IOException {
        var cliente = numero(h);
        atiende(h, con -> {
            var salida = new StringBuilder();
            try (var p = con.prepareStatement("""
                    SELECT pe.id, pr.nombre FROM pedidos pe JOIN productos pr ON pr.id = pe.producto_id
                    WHERE pe.cliente_id = ? ORDER BY pe.id DESC LIMIT 20""")) {
                p.setInt(1, cliente);
                try (var f = p.executeQuery()) {
                    while (f.next()) salida.append(f.getInt(1)).append(' ').append(f.getString(2)).append('\n');
                }
            }
            return salida.toString();
        });
    }
```

```bash
docker compose up -d --build --wait tienda
docker compose exec db psql -U tienda -d tienda -qc "SELECT pg_stat_statements_reset()"
docker compose run --rm k6 run --quiet /pruebas/mil.js
docker compose exec db psql -U tienda -d tienda -c "SELECT calls, round(mean_exec_time::numeric,1) AS ms_media, round(total_exec_time::numeric) AS ms_total, left(regexp_replace(query,'\s+',' ','g'),55) AS consulta FROM pg_stat_statements ORDER BY total_exec_time DESC LIMIT 4"
```

```salida
    ✗ 'rate<0.01' rate=11.67%
  2295 |      0.2 |      385 | SELECT pe.id, pr.nombre FROM pedidos pe JOIN productos
```

#### Comprueba que funciona

Las consultas `SELECT nombre FROM productos` ya no aparecen.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Tercer arreglo, la consulta en bucle», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** un error de compilación suele indicar que quedó parte del código anterior. Míralo con `docker compose logs tienda`.

### Tema 5: Cuarto arreglo, cobrar fuera · Máster · 30 min

#### Explicación

El `UPDATE` no es lento por sí mismo. Tarda porque **espera la fila** del producto de moda, que otra compra tiene bloqueada mientras habla con el banco.

Además cada compra en espera retiene una de las 10 conexiones. Cuando todas las tienen las compras, **la portada y los pedidos tampoco pueden consultar**.

Por eso fallaban las tres páginas. Basta con cobrar antes de abrir la transacción. En una tienda real hay que prever la devolución del dinero si luego no se puede guardar el pedido.

#### Ejemplos

```animacion
pc07-banco
```

**Ejemplo 1 · El cambio decisivo**

Sustituye desde la línea `// COMPRAR` hasta la línea anterior a `static void cobrar()`:

```java
    // COMPRAR: primero se cobra; la fila se bloquea solo un instante
    static void comprar(HttpExchange h) throws java.io.IOException {
        var producto = numero(h);
        cobrar();
        atiende(h, con -> {
            con.setAutoCommit(false);
            ejecuta(con, "UPDATE productos SET stock = stock - 1 WHERE id = ?", producto);
            ejecuta(con, "INSERT INTO pedidos (cliente_id, producto_id) VALUES (1, ?)", producto);
            con.commit();
            return "comprado";
        });
    }
```

```bash
docker compose up -d --build --wait tienda
docker compose run --rm k6 run --quiet /pruebas/mil.js
```

```salida
    ✓ 'p(95)<500' p(95)=106.93ms
    ✓ 'p(95)<500' p(95)=3.25ms
    ✓ 'p(95)<500' p(95)=2.29ms
    ✓ 'rate<0.01' rate=0.00%
```

Todo en verde. Comprar tarda 107 ms, casi justo lo que tarda el banco.

#### Comprueba que funciona

Los cuatro umbrales quedan en verde con 1.000 usuarios.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Cuarto arreglo, cobrar fuera», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** repite la prueba una vez; la primera tras reconstruir es más lenta porque Java todavía está calentando. Si sigue en rojo, revisa que `cobrar()` esté **antes** de `atiende`.

### Tema 6: Hasta dónde aguanta y el informe · Máster · 30 min

#### Explicación

Cumplida la meta, interesa saber cuánto margen queda. Se suben los usuarios hasta que algún umbral falle.

Cuidado: aquí el **generador de carga corre en el mismo computador** que la tienda. Con muchos usuarios compite por procesador y memoria, y deja de medir solo la tienda.

Por eso un resultado de tu portátil no es la capacidad en producción. Allí cambian la red, los datos y las máquinas: la prueba se repite en un entorno parecido.

#### Ejemplos

```animacion
pc07-limite
```

**Ejemplo 1 · Subir usuarios**

```bash
docker compose run --rm -e USUARIOS=3000 k6 run --quiet /pruebas/mil.js
docker compose run --rm -e USUARIOS=6000 k6 run --quiet /pruebas/mil.js
```

| Usuarios | Peor p95 | Errores | Peticiones por segundo |
|---|---|---|---|
| 3.000 | 107 ms | 0 | 1.081 |
| 6.000 | 342 ms (al repetir, 511 ms) | 0 | 2.082 |

```salida
    ✓ 'p(95)<500' p(95)=342.08ms
    http_req_failed................: 0.00%  0 out of 89450
    http_reqs......................: 89450  2082.004885/s
```

Con 6.000 el p95 sube con fuerza: es el límite. Al repetir esa misma prueba, una página llegó a **511 ms** y falló la meta. En la primera medida `k6` usaba 1,5 GB de memoria y cerca de un procesador: parte de la lentitud puede ser suya.

**Ejemplo 2 · El informe**

Un buen informe cabe en media página. Este es el del proyecto:

| Cambio | Errores con 1.000 usuarios |
|---|---|
| Sin cambios | 92,5 % |
| Portada calculada cada 5 s | 20,1 % |
| Índice en `pedidos.cliente_id` | 14,1 % |
| Una consulta en vez de N+1 | 11,7 % |
| Cobrar fuera de la transacción | 0 % |

**Meta:** cumplida. **Límites:** todo en un solo computador, pruebas de 40 segundos, banco simulado. **Pendiente:** prueba de resistencia de varias horas y repetirla en un entorno como el real.

#### Comprueba que funciona

Puedes explicar cada fila: qué medida señaló el problema, qué cambiaste y cuánto mejoró.

**Si no ves eso:** repite el proyecto desde `Final.java` original y anota cada medida antes de tocar nada. Al terminar, apaga todo con `docker compose down -v`.

**Rompe y comprueba · 2 min:** revierte uno solo de los arreglos aplicados sobre `Final.java` y corre `pruebas/mil.js` de nuevo. El cuello de botella asociado reaparece en las métricas, demostrando con números que esa mejora puntual era necesaria; luego vuelve a aplicarlo.

---

## Autoevaluación del capítulo

```practica
id: pc07-orden
pregunta: Tienes cuatro problemas sospechosos. ¿En qué orden los corriges?
opciones:
- Por lo fácil que sea cada uno
- [x] Primero el que las medidas señalan como más pesado, y vuelves a medir
- Todos a la vez
- Empezando por el último archivo
pista: Cada cambio puede destapar otro.
paso: Se cambia una sola cosa.
paso: La nueva medida dice cuál sigue.
```

```practica
id: pc07-juntos
pregunta: La portada no usa las compras, pero fallaba. ¿Por qué?
opciones:
- [x] Las compras en espera retenían todas las conexiones
- La portada escribe en la misma fila
- El navegador las mezclaba
- k6 estaba mal configurado
pista: Qué recurso comparten.
paso: Solo hay 10 conexiones.
paso: Sin conexión libre no hay consulta.
```

```practica
id: pc07-portatil
pregunta: Tu portátil aguantó 6.000 usuarios. ¿Qué puedes prometer para producción?
opciones:
- 6.000 usuarios
- El doble, porque el servidor es mejor
- [x] Nada todavía: hay que repetir la prueba en un entorno como el real
- 3.000 para ir sobre seguro
pista: Qué es distinto allí.
paso: Cambian red, datos y máquinas.
paso: El generador además compartía computador.
```

## Qué sigue

Has terminado el curso. Para seguir: repite el método con una aplicación tuya, ejecuta una prueba de resistencia de varias horas y añade una prueba corta a tu integración continua que falle si el p95 empeora.
