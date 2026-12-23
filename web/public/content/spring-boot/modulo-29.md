# Módulo 29: Consultas geoespaciales: encontrar lo más cercano con PostGIS

**Objetivo:** que `reparto-api` responda la pregunta clave de cualquier app con mapa: «¿qué conductores están cerca de este cliente?». Usarás **PostGIS** (la extensión geoespacial de PostgreSQL), guardarás coordenadas en una columna `geography(Point)`, medirás distancias reales en metros y ordenarás por cercanía con `ST_DWithin` y `ST_DistanceSphere`.

**Para practicar:** `reparto-api` con PostgreSQL. Para este capítulo cambia la imagen de Docker a `postgis/postgis:16-3.4` (trae PostGIS listo); el resto del proyecto no cambia. Los `curl` van contra el endpoint; las consultas `SQL` las pruebas con `psql`.

**Vienes de:** [Módulo 28: Subida de archivos con `MultipartFile`](/curso/spring-boot/28).

**Sigues con:** [Módulo 30: Proyecto final](/curso/spring-boot/30).

**Al terminar podrás:**
- Activar PostGIS y entender qué es una columna `geography(Point, 4326)`.
- Guardar la ubicación de conductores y clientes con longitud/latitud.
- Medir la distancia real (en metros, sobre la curvatura de la Tierra) entre dos puntos.
- Listar los conductores dentro de un radio y ordenarlos del más cercano al más lejano.

## Aprende construyendo

### Tema 1: PostGIS y la columna `geography(Point)` · Experto · 35 min

#### Explicación

Guardar `lat` y `lon` como dos `double` sueltos sirve para mostrar un punto, pero no para preguntar «¿cuáles están a menos de 3 km?»: tendrías que traer todos y calcular en Java. PostGIS añade un tipo `geography` que entiende la Tierra como una esfera y permite consultas de distancia **en la base de datos**, con índices. El sistema de referencia `4326` es el de GPS (grados de longitud y latitud, WGS84).

#### Ejemplos

```animacion
sb29-postgis-columna
```

Migración Flyway `V7__conductores_ubicacion.sql` (del [capítulo 27](/curso/spring-boot/27)):

```sql
CREATE EXTENSION IF NOT EXISTS postgis;

ALTER TABLE conductores
    ADD COLUMN ubicacion geography(Point, 4326);

-- La ubicación se arma con longitud y LUEGO latitud (orden X, Y)
UPDATE conductores SET ubicacion = ST_MakePoint(-74.0817, 4.6097)::geography WHERE id = 1;
UPDATE conductores SET ubicacion = ST_MakePoint(-74.0639, 4.6486)::geography WHERE id = 2;

-- Índice espacial: hace que las búsquedas por cercanía sean rápidas
CREATE INDEX idx_conductores_ubicacion ON conductores USING GIST (ubicacion);
```

```bash
docker exec -it reparto-db psql -U postgres -d reparto -c "SELECT id, nombre, ST_AsText(ubicacion) FROM conductores WHERE id = 1;"
```

```salida
 id |   nombre     |      st_astext
----+--------------+----------------------
  1 | Carlos Rojas | POINT(-74.0817 4.6097)
```

#### Comprueba que funciona

1. Aplica la migración (`./gradlew bootRun` corre Flyway) y ejecuta el `psql` de arriba. Debes ver: `POINT(-74.0817 4.6097)` para Carlos Rojas.
2. Confirma el índice: `\d conductores` en `psql` debe listar `idx_conductores_ubicacion ... gist (ubicacion)`.
3. **Si no ves eso:** `type "geography" does not exist` → la imagen de Docker no es PostGIS; cámbiala a `postgis/postgis:16-3.4` y recrea el contenedor. Punto invertido (aparece en el mar) → pusiste latitud antes que longitud; el orden es `ST_MakePoint(lon, lat)`.

### Tema 2: Medir la distancia real entre dos puntos · Experto · 35 min

#### Explicación

`ST_DistanceSphere(a, b)` devuelve la distancia en **metros** entre dos puntos sobre la esfera terrestre (la fórmula del *haversine*). Es lo que necesitas para decir «este conductor está a 1,4 km del cliente», no en línea de píxeles sino en metros reales.

#### Ejemplos

```animacion
sb29-distancia
```

Cliente en la Plaza de Bolívar (`lon -74.0758, lat 4.5981`); distancia a cada conductor:

```sql
SELECT c.nombre,
       ROUND(ST_DistanceSphere(
           c.ubicacion::geometry,
           ST_MakePoint(-74.0758, 4.5981)
       )) AS metros
FROM conductores c
ORDER BY metros;
```

```bash
docker exec -it reparto-db psql -U postgres -d reparto -f distancias.sql
```

```salida
    nombre     | metros
---------------+--------
 Luis Mesa     |      0
 Carlos Rojas  |   1446
 Diego Peña    |   3581
 Marta Ruiz    |   5768
 Ana Gómez     |  12561
```

#### Comprueba que funciona

1. Inserta los cinco conductores con sus coordenadas y corre la consulta. Debes ver: Carlos Rojas a **1446 m** y Diego Peña a **3581 m** del cliente (distancias reales verificadas con la fórmula del haversine).
2. Mueve el cliente a la ubicación exacta de un conductor: su distancia debe dar `0`.
3. **Si no ves eso:** todas las distancias enormes o iguales → invertiste lon/lat en el cliente; recuerda `ST_MakePoint(lon, lat)`. `function st_distancesphere does not exist` → la extensión PostGIS no está activa (tema 1).

### Tema 3: Listar los conductores cercanos, del más próximo al más lejano · Experto · 40 min

#### Explicación

La consulta útil para la app combina tres cosas: filtrar por un radio (`ST_DWithin`, que aprovecha el índice GIST), calcular la distancia y ordenar por ella. La expones como un endpoint que la app Flutter llama con la ubicación del cliente.

#### Ejemplos

```animacion
sb29-cercanos
```

Repositorio con consulta nativa, en `ConductorRepository.java`:

```java
public interface ConductorRepository extends JpaRepository<Conductor, Long> {

    @Query(value = """
        SELECT c.id, c.nombre,
               ROUND(ST_DistanceSphere(c.ubicacion::geometry,
                     ST_MakePoint(:lon, :lat))) AS metros
        FROM conductores c
        WHERE ST_DWithin(c.ubicacion,
              ST_MakePoint(:lon, :lat)::geography, :radio)
        ORDER BY metros
        """, nativeQuery = true)
    List<ConductorCercano> cercanos(double lon, double lat, double radio);
}
```

Endpoint en `ConductorController.java`:

```java
@GetMapping("/conductores/cercanos")
public List<ConductorCercano> cercanos(
        @RequestParam double lon,
        @RequestParam double lat,
        @RequestParam(defaultValue = "3000") double radio) {
    return repo.cercanos(lon, lat, radio);
}
```

```bash
curl -s 'localhost:8080/conductores/cercanos?lon=-74.0758&lat=4.5981&radio=3000'
```

```salida
[{"id":5,"nombre":"Luis Mesa","metros":0},{"id":1,"nombre":"Carlos Rojas","metros":1446}]
```

#### Comprueba que funciona

1. Llama al endpoint con radio `3000`. Debes ver: solo **Luis Mesa (0 m)** y **Carlos Rojas (1446 m)** — los que están dentro de 3 km, ordenados por cercanía.
2. Sube el radio a `6000`. Debes ver: ahora aparece también **Diego Peña (3581 m)** y **Marta Ruiz (5768 m)**.
3. **Si no ves eso:** devuelve todos sin filtrar → `ST_DWithin` necesita el tipo `geography` (sin `::geometry`) para que el radio se interprete en metros; revisa los casts.

### Tema 4: El índice GIST y por qué acelera · Experto · 30 min

#### Explicación

`ST_DWithin` no es mágico: sin un **índice espacial GIST**, PostgreSQL recorre toda la tabla (Seq Scan) midiendo distancia a cada fila. El índice GIST organiza los puntos por regiones, así que primero descarta por «caja» y solo mide los pocos candidatos cercanos. Se comprueba con `EXPLAIN ANALYZE`.

#### Ejemplos

```animacion
sb29-indice
```

```sql
CREATE INDEX IF NOT EXISTS idx_conductores_ubicacion ON conductores USING GIST (ubicacion);

EXPLAIN ANALYZE
SELECT nombre FROM conductores
WHERE ST_DWithin(ubicacion, ST_MakePoint(-74.0758, 4.5981)::geography, 3000);
```

```bash
docker exec -it reparto-db psql -U postgres -d reparto -f plan.sql
```

```salida
Index Scan using idx_conductores_ubicacion on conductores
  Index Cond: (ubicacion && ...)
  Rows Removed by Filter: 2
Planning Time: 0.2 ms
Execution Time: 0.4 ms
```

#### Comprueba que funciona

1. Corre el `EXPLAIN ANALYZE` con el índice creado. Debes ver: **Index Scan** (no `Seq Scan`).
2. Borra el índice (`DROP INDEX idx_conductores_ubicacion;`) y repite: ahora aparece `Seq Scan`.
3. **Si no ves eso:** sigue en `Seq Scan` con el índice creado → la tabla es tan pequeña que el planificador prefiere escanear; prueba con más filas o `SET enable_seqscan = off;` para comprobarlo.

### Tema 5: Filtrar por un área, no solo por radio · Experto · 30 min

#### Explicación

«A 3 km de un punto» es un círculo (`ST_DWithin`). Pero una **zona de reparto** real es un polígono irregular (un barrio, una comuna). Para «¿qué conductores están dentro de esta zona?» se usa `ST_Within` con un polígono definido por sus vértices.

#### Ejemplos

```animacion
sb29-area
```

```sql
SELECT nombre FROM conductores
WHERE ST_Within(
  ubicacion::geometry,
  ST_GeomFromText('POLYGON((-74.09 4.59,-74.06 4.59,-74.06 4.62,-74.09 4.62,-74.09 4.59))', 4326)
);
```

```bash
docker exec -it reparto-db psql -U postgres -d reparto -f zona.sql
```

```salida
   nombre
--------------
 Carlos Rojas
 Luis Mesa
```

#### Comprueba que funciona

1. Define el polígono de una zona y corre la consulta. Debes ver: solo los conductores **dentro** de esos vértices.
2. Mueve un vértice para encoger la zona: alguno debería dejar de aparecer.
3. **Si no ves eso:** error de geometría → el polígono debe **cerrarse** (el último punto igual al primero) y llevar el SRID `4326`.

### Tema 6: Los N más cercanos con el operador `<->` (KNN) · Experto · 30 min

#### Explicación

Para «los 3 conductores más cercanos», ordenar toda la tabla por distancia y luego `LIMIT 3` no aprovecha el índice. PostGIS tiene el operador **KNN** `<->` que, combinado con `ORDER BY ... LIMIT`, usa el índice GIST para traer directamente los más cercanos: es la consulta que de verdad escala para una app tipo Uber.

#### Ejemplos

```animacion
sb29-knn
```

```sql
SELECT nombre
FROM conductores
ORDER BY ubicacion <-> ST_MakePoint(-74.0758, 4.5981)::geography
LIMIT 3;
```

```bash
docker exec -it reparto-db psql -U postgres -d reparto -f knn.sql
```

```salida
   nombre
--------------
 Luis Mesa
 Carlos Rojas
 Diego Peña
```

#### Comprueba que funciona

1. Pide los 3 más cercanos con `<->` y `LIMIT 3`. Debes ver: los tres en orden de cercanía (Luis Mesa, Carlos Rojas, Diego Peña con los datos del tema 3).
2. `EXPLAIN` sobre esa consulta: debe usar el índice GIST (Index Scan KNN).
3. **Si no ves eso:** usa `Seq Scan` → asegúrate de ordenar por el operador `<->` (no por `ST_Distance...`) y de tener el índice GIST.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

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
