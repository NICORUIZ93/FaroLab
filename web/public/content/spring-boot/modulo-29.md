# Módulo 29: Consultas geoespaciales: encontrar lo más cercano con PostGIS

**Objetivo:** que `reparto-api` responda la pregunta clave de cualquier app con mapa: «¿qué conductores están cerca de este cliente?». Usarás **PostGIS** (la extensión geoespacial de PostgreSQL), guardarás coordenadas en una columna `geography(Point)`, medirás distancias reales en metros y ordenarás por cercanía con `ST_DWithin` y `ST_Distance`.

**Punto de partida:** tu proyecto `reparto-api` del capítulo 12, 28 o 31. Si no lo tienes, descarga [`reparto-api-cap12.zip`](/starters/reparto-api-cap12.zip) y descomprímelo. Necesitas JDK 25 y Docker corriendo.

**Cómo se trabaja:** todas las rutas parten de la carpeta `reparto-api`. La aplicación corre con `./gradlew bootRun` en una terminal. Los demás comandos van en otra, parado en esa misma carpeta.

**Las consultas SQL:** se guardan en archivos dentro de una carpeta `sql` y se ejecutan con `psql`, que viene dentro del contenedor. No tienes que instalar nada más.

**Vienes de:** [Módulo 28: Subida de archivos con `MultipartFile`](/curso/spring-boot/28).

**Sigues con:** [Módulo 30: Pruebas de carga: k6, JMeter y Postman](/curso/spring-boot/30).

**Al terminar podrás:**
- Activar PostGIS y entender qué es una columna `geography(Point, 4326)`.
- Guardar la ubicación de conductores y clientes con longitud/latitud.
- Medir la distancia real (en metros, sobre la curvatura de la Tierra) entre dos puntos.
- Listar los conductores dentro de un radio y ordenarlos del más cercano al más lejano.

## Aprende construyendo

### Tema 1: PostGIS y la columna `geography(Point)` · Experto · 35 min

#### Explicación

Con dos columnas `double` puedes guardar un punto, pero preguntar «¿quién está a menos de 3 km?» te obliga a traer todos los conductores y calcular en Java.

PostGIS agrega a PostgreSQL el tipo `geography`, que mide sobre la Tierra y busca por cercanía dentro de la base. El número `4326` indica coordenadas de GPS: longitud y latitud en grados.

#### Ejemplos

```animacion
sb29-postgis-columna
```

La imagen `postgres:17-alpine` no trae PostGIS. Primero borra la base de desarrollo, porque los datos de una imagen no conviene reutilizarlos en otra. Este comando elimina los datos de prueba:

```bash
docker compose down -v
```

En `compose.yaml`, reemplaza el bloque del servicio `postgres` para que quede así. Deja los demás servicios como están:

```yaml
  postgres:
    image: 'postgis/postgis:17-3.5'
    platform: linux/amd64
    labels:
      org.springframework.boot.service-connection: postgres
    environment:
      - 'POSTGRES_DB=reparto'
      - 'POSTGRES_USER=reparto'
      - 'POSTGRES_PASSWORD=reparto'
    ports:
      - '5432'
```

La etiqueta `service-connection` le dice a Spring Boot que esa imagen es un PostgreSQL. La línea `platform` es porque la imagen solo existe para procesadores Intel/AMD: en un Mac con chip Apple corre emulada.

Las pruebas usan su propio contenedor. En `src/test/java/co/reparto/api/TestcontainersConfiguration.java`, cambia el método `postgresContainer`:

```java
    @Bean
    @ServiceConnection
    PostgreSQLContainer postgresContainer() {
        return new PostgreSQLContainer(DockerImageName.parse("postgis/postgis:17-3.5")
                .asCompatibleSubstituteFor("postgres"));
    }
```

Crea la migración. Lleva el número 8 porque el capítulo 28 usa el 7:

`src/main/resources/db/migration/V8__conductores_ubicacion.sql`

```sql
create extension if not exists postgis;

alter table conductores add column ubicacion geography(Point, 4326);

create index idx_conductores_ubicacion on conductores using gist (ubicacion);
```

Y este archivo, que inserta cinco conductores con su ubicación:

`sql/conductores.sql`

```sql
delete from conductores where placa like 'GEO%';

-- ST_MakePoint recibe primero la longitud y después la latitud
insert into conductores (nombre, placa, ubicacion) values
  ('Luis Mesa',    'GEO001', ST_MakePoint(-74.0758, 4.5981)::geography),
  ('Carlos Rojas', 'GEO002', ST_MakePoint(-74.0817, 4.6097)::geography),
  ('Diego Peña',   'GEO003', ST_MakePoint(-74.0639, 4.6254)::geography),
  ('Marta Ruiz',   'GEO004', ST_MakePoint(-74.0639, 4.6486)::geography),
  ('Ana Gómez',    'GEO005', ST_MakePoint(-74.0300, 4.7000)::geography);

select nombre, ST_AsText(ubicacion) as punto from conductores where placa like 'GEO%' order by placa;
```

Arranca la aplicación. En el registro aparece la migración:

```salida
Migrating schema "public" to version "8 - conductores ubicacion"
```

Con la aplicación arriba, carga los datos:

```salida
$ docker compose exec -T postgres psql -U reparto -d reparto < sql/conductores.sql
DELETE 0
INSERT 0 5
    nombre    |         punto          
--------------+------------------------
 Luis Mesa    | POINT(-74.0758 4.5981)
 Carlos Rojas | POINT(-74.0817 4.6097)
 Diego Peña   | POINT(-74.0639 4.6254)
 Marta Ruiz   | POINT(-74.0639 4.6486)
 Ana Gómez    | POINT(-74.03 4.7)
(5 rows)
```

#### Comprueba que funciona

1. Arranca y busca la línea de la migración. Debes ver: `version "8 - conductores ubicacion"`.
2. Carga los datos. Debes ver: `INSERT 0 5` y cinco puntos.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «PostGIS y la columna `geography(Point)`», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `type "geography" does not exist` → el contenedor sigue con la imagen anterior; repite `docker compose down -v`. La aplicación dice que no sabe qué base usar (`Failed to determine a suitable driver class`) → falta la etiqueta `service-connection`.

### Tema 2: Medir la distancia real entre dos puntos · Experto · 35 min

#### Explicación

`ST_DistanceSphere(a, b)` devuelve la distancia en metros entre dos puntos, tratando la Tierra como una esfera. Recibe el tipo `geometry`, por eso conviertes la columna con `::geometry`.

El cliente está en la Plaza de Bolívar: longitud `-74.0758`, latitud `4.5981`.

#### Ejemplos

```animacion
sb29-distancia
```

`sql/distancias.sql`

```sql
select nombre,
       round(ST_DistanceSphere(ubicacion::geometry,
             ST_SetSRID(ST_MakePoint(-74.0758, 4.5981), 4326))) as metros
from conductores
where ubicacion is not null
order by metros;
```

```salida
$ docker compose exec -T postgres psql -U reparto -d reparto < sql/distancias.sql
    nombre    | metros 
--------------+--------
 Luis Mesa    |      0
 Carlos Rojas |   1446
 Diego Peña   |   3310
 Marta Ruiz   |   5768
 Ana Gómez    |  12416
(5 rows)
```

#### Comprueba que funciona

1. Ejecuta la consulta. Debes ver: Luis Mesa a `0` metros y Carlos Rojas a `1446`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Medir la distancia real entre dos puntos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** cifras de miles de kilómetros → escribiste la latitud antes que la longitud.

### Tema 3: Listar los conductores cercanos, del más próximo al más lejano · Experto · 40 min

#### Explicación

Para la app se combinan tres cosas: filtrar por radio con `ST_DWithin`, calcular la distancia con `ST_Distance` y ordenar.

Con el tipo `geography`, el radio va en metros. `ST_Distance` usa la forma achatada de la Tierra, así que da cifras un poco distintas a las del tema 2.

Escribes la consulta con `JdbcClient` en un paquete nuevo, sin tocar las clases de conductores que ya tienes.

#### Ejemplos

```animacion
sb29-cercanos
```

Crea la carpeta `src/main/java/co/reparto/api/cercania`. Primero, la forma de cada fila de la respuesta:

`src/main/java/co/reparto/api/cercania/ConductorCercano.java`

```java
package co.reparto.api.cercania;

public record ConductorCercano(long id, String nombre, long metros) {
}
```

Y el controlador con la consulta:

`src/main/java/co/reparto/api/cercania/CercaniaController.java`

```java
package co.reparto.api.cercania;

import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class CercaniaController {

    private final JdbcClient jdbc;

    public CercaniaController(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/conductores/cercanos")
    public List<ConductorCercano> cercanos(
            @RequestParam double lon,
            @RequestParam double lat,
            @RequestParam(defaultValue = "3000") double radio) {
        return jdbc.sql("""
                select id, nombre,
                       cast(round(ST_Distance(ubicacion, ST_MakePoint(:lon, :lat)::geography)) as bigint) as metros
                from conductores
                where ST_DWithin(ubicacion, ST_MakePoint(:lon, :lat)::geography, :radio)
                order by metros
                """)
                .param("lon", lon)
                .param("lat", lat)
                .param("radio", radio)
                .query(ConductorCercano.class)
                .list();
    }
}
```

Reinicia la aplicación y pregunta, primero con el radio por defecto de 3 km y después con 6 km:

```salida
$ curl -s -u operador:operador123 'localhost:8080/conductores/cercanos?lon=-74.0758&lat=4.5981'
[{"id":1,"nombre":"Luis Mesa","metros":0},{"id":2,"nombre":"Carlos Rojas","metros":1440}]
$ curl -s -u operador:operador123 'localhost:8080/conductores/cercanos?lon=-74.0758&lat=4.5981&radio=6000'
[{"id":1,"nombre":"Luis Mesa","metros":0},{"id":2,"nombre":"Carlos Rojas","metros":1440},{"id":3,"nombre":"Diego Peña","metros":3295},{"id":4,"nombre":"Marta Ruiz","metros":5738}]
```

Los `id` pueden ser otros en tu base.

#### Comprueba que funciona

1. Ejecuta los dos `curl`. Debes ver: dos conductores con 3 km y cuatro con 6 km.
2. **Rompe y comprueba · 2 min:** invierte los parámetros de la consulta pidiendo `'localhost:8080/conductores/cercanos?lon=4.5981&lat=-74.0758&radio=6000'`; PostGIS no lanza error pero busca lejos de Bogotá y responde `[]` vacío. Vuelve a enviar `lon=-74.0758&lat=4.5981` para recuperar los cuatro conductores ordenados por distancia.

**Si no ves eso:** `401` → falta `-u operador:operador123`. `[]` → no cargaste `sql/conductores.sql`, o cambiaste de orden `lon` y `lat`.

### Tema 4: El índice GIST y por qué acelera · Experto · 30 min

#### Explicación

Sin índice, PostgreSQL mide la distancia a cada fila de la tabla (`Seq Scan`). El índice GIST, que creó la migración, agrupa los puntos por zonas y solo revisa los cercanos.

Con cinco filas no se nota: leer toda la tabla es lo más barato. Por eso el ejemplo agrega 20.000 conductores dentro de una transacción y al final la deshace con `rollback`.

#### Ejemplos

```animacion
sb29-indice
```

`sql/plan.sql`

```sql
begin;

-- 20.000 conductores de mentira repartidos por Bogotá; al final se deshace todo
insert into conductores (nombre, placa, ubicacion)
select 'Prueba ' || n, 'P' || n,
       ST_MakePoint(-74.20 + random() * 0.18, 4.50 + random() * 0.30)::geography
from generate_series(1, 20000) as n;
analyze conductores;

explain (analyze, costs off, timing off, buffers off)
select nombre from conductores
where ST_DWithin(ubicacion, ST_MakePoint(-74.0758, 4.5981)::geography, 500);

drop index idx_conductores_ubicacion;

explain (analyze, costs off, timing off, buffers off)
select nombre from conductores
where ST_DWithin(ubicacion, ST_MakePoint(-74.0758, 4.5981)::geography, 500);

rollback;
```

```salida
$ docker compose exec -T postgres psql -U reparto -d reparto < sql/plan.sql
BEGIN
INSERT 0 20000
ANALYZE
                                                               QUERY PLAN                                                                
-----------------------------------------------------------------------------------------------------------------------------------------
 Bitmap Heap Scan on conductores (actual rows=20 loops=1)
   Filter: st_dwithin(ubicacion, '0101000020E61000005B423EE8D98452C04DF38E5374641240'::geography, '500'::double precision, true)
   Rows Removed by Filter: 5
   Heap Blocks: exact=22
   ->  Bitmap Index Scan on idx_conductores_ubicacion (actual rows=25 loops=1)
         Index Cond: (ubicacion && _st_expand('0101000020E61000005B423EE8D98452C04DF38E5374641240'::geography, '500'::double precision))
 Planning Time: 1.065 ms
 Execution Time: 7.497 ms
(8 rows)

DROP INDEX
                                                           QUERY PLAN                                                            
---------------------------------------------------------------------------------------------------------------------------------
 Seq Scan on conductores (actual rows=20 loops=1)
   Filter: st_dwithin(ubicacion, '0101000020E61000005B423EE8D98452C04DF38E5374641240'::geography, '500'::double precision, true)
   Rows Removed by Filter: 19985
 Planning Time: 0.073 ms
 Execution Time: 54.879 ms
(5 rows)

ROLLBACK
```

El primer plan usa el índice. El segundo, sin él, descarta 19.985 filas una por una. Los tiempos cambian de un computador a otro.

#### Comprueba que funciona

1. Ejecuta el archivo. Debes ver: `Bitmap Index Scan` en el primer plan y `Seq Scan` en el segundo.
2. Ejecuta después `sql/distancias.sql`. Debes ver: otra vez solo los cinco conductores, porque el `rollback` deshizo todo, también el `drop index`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El índice GIST y por qué acelera», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** quedaron miles de filas → no se ejecutó el `rollback`; repite la carga desde el tema 1 borrando antes las placas que empiezan por `P`.

### Tema 5: Filtrar por un área, no solo por radio · Experto · 30 min

#### Explicación

Un radio es un círculo, pero una zona de reparto suele ser un polígono. `ST_Within` dice si un punto está dentro.

El polígono se escribe como una lista de vértices «longitud latitud», y el último repite el primero para cerrarlo.

#### Ejemplos

```animacion
sb29-area
```

`sql/zona.sql`

```sql
select nombre from conductores
where ST_Within(
  ubicacion::geometry,
  ST_GeomFromText('POLYGON((-74.09 4.59, -74.06 4.59, -74.06 4.63, -74.09 4.63, -74.09 4.59))', 4326))
order by nombre;
```

```salida
$ docker compose exec -T postgres psql -U reparto -d reparto < sql/zona.sql
    nombre    
--------------
 Carlos Rojas
 Diego Peña
 Luis Mesa
(3 rows)
```

#### Comprueba que funciona

1. Ejecuta la consulta. Debes ver: tres nombres.
2. Cambia los dos `4.63` por `4.62` y repite. Debes ver: que Diego Peña (latitud `4.6254`) ya no aparece.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Filtrar por un área, no solo por radio», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `geometries must be closed` → el primer y el último vértice no son iguales.

### Tema 6: Los N más cercanos con el operador `<->` (KNN) · Experto · 30 min

#### Explicación

Para «los 3 más cercanos» no quieres medir la distancia a todos y después cortar. El operador `<->` dentro de `order by`, junto con `limit`, recorre el índice GIST del más cercano al más lejano. Esta técnica se llama KNN.

#### Ejemplos

```animacion
sb29-knn
```

`sql/knn.sql`

```sql
select nombre
from conductores
where ubicacion is not null
order by ubicacion <-> ST_MakePoint(-74.0758, 4.5981)::geography
limit 3;

explain (costs off)
select nombre
from conductores
order by ubicacion <-> ST_MakePoint(-74.0758, 4.5981)::geography
limit 3;
```

```salida
$ docker compose exec -T postgres psql -U reparto -d reparto < sql/knn.sql
    nombre    
--------------
 Luis Mesa
 Carlos Rojas
 Diego Peña
(3 rows)

                                            QUERY PLAN                                             
---------------------------------------------------------------------------------------------------
 Limit
   ->  Index Scan using idx_conductores_ubicacion on conductores
         Order By: (ubicacion <-> '0101000020E61000005B423EE8D98452C04DF38E5374641240'::geography)
(3 rows)
```

#### Comprueba que funciona

1. Ejecuta el archivo. Debes ver: tres nombres y un plan con `Index Scan` y `Order By`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Los N más cercanos con el operador `<->` (KNN)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** el plan dice `Seq Scan` → la tabla es muy pequeña para que PostgreSQL prefiera el índice; la lista de nombres sigue siendo correcta.

## Autoevaluación del capítulo

```practica
id: sb29-geography
pregunta: ¿Qué extensión de PostgreSQL añade el tipo geography y las funciones de distancia?
texto: PostGIS
pista: Se activa con CREATE EXTENSION.
paso: PostgreSQL por sí solo no entiende de distancias sobre la Tierra.
paso: PostGIS añade el tipo geography, ST_DistanceSphere, ST_DWithin y los índices GIST.
```

```practica
id: sb29-orden
pregunta: Al crear un punto con ST_MakePoint, ¿en qué orden van las coordenadas?
opciones:
- Latitud y luego longitud
- [x] Longitud y luego latitud (X, Y)
- Da igual el orden
- Primero la altitud
pista: Es el orden X, Y de un plano.
paso: Un punto es (X, Y); en geografía X es la longitud y Y la latitud.
paso: Por eso ST_MakePoint(lon, lat); invertirlo coloca el punto en otro continente.
```

```practica
id: sb29-dwithin
pregunta: ¿Qué función filtra los registros que están dentro de un radio y aprovecha el índice espacial?
texto: ST_DWithin
pista: D de "distance within".
paso: Calcular la distancia a todos y luego filtrar no usa el índice.
paso: ST_DWithin(a, b, radio) sobre geography usa el índice GIST y filtra en metros antes de ordenar.
```

```practica
id: sb29-indice-q
pregunta: ¿Qué tipo de índice hace que las búsquedas por cercanía sean rápidas en PostGIS?
opciones:
- [x] GIST
- B-Tree
- Hash
- Ninguno, siempre es rápido
pista: Es el que organiza puntos por regiones.
paso: Sin índice, PostgreSQL recorre toda la tabla (Seq Scan) midiendo distancia a cada fila.
paso: Un índice GIST organiza los puntos por regiones, así el plan usa Index Scan y solo mide los cercanos.
```

```practica
id: sb29-knn-q
pregunta: ¿Qué operador de PostGIS trae los N más cercanos aprovechando el índice?
texto: <->
pista: Dos símbolos y una flecha; se usa en ORDER BY.
paso: Ordenar por ST_Distance y luego LIMIT calcula la distancia a todas las filas.
paso: El operador `<->` en ORDER BY ... LIMIT aprovecha el índice GIST para traer los N más cercanos directo.
```
