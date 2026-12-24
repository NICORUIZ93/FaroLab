import { LiveCodeConfig } from './codigo-vivo-model';

export const SB29_POSTGIS_COLUMNA: LiveCodeConfig = {
  title: 'Spring M29: columna geography(Point) con PostGIS',
  steps: [
    {
      caption: 'Error típico: guardar lat y lon como dos double sueltos. Sirve para pintar un punto, no para preguntar por cercanía.',
      files: [{
        name: 'conductores.sql',
        code: "-- \u2718 Dos columnas sueltas: no hay índice ni distancias en la BD\nALTER TABLE conductores ADD COLUMN lat double precision;\nALTER TABLE conductores ADD COLUMN lon double precision;",
      }],
      active: 'conductores.sql',
      output: {
        cmd: '¿Quiénes están a menos de 3 km?',
        lines: ['\u2718 Habría que traer todos y calcular en Java'],
      },
    },
    {
      caption: 'Solución: activar PostGIS y usar una columna geography(Point, 4326) con índice GIST.',
      files: [{
        name: 'V8__conductores_ubicacion.sql',
        code: "CREATE EXTENSION IF NOT EXISTS postgis;\nALTER TABLE conductores ADD COLUMN ubicacion geography(Point, 4326);\nCREATE INDEX idx_conductores_ubicacion ON conductores USING GIST (ubicacion);",
      }],
      active: 'V8__conductores_ubicacion.sql',
      output: {
        cmd: './gradlew bootRun',
        lines: ['\u2714 Migrating schema "public" to version "8 - conductores ubicacion"'],
      },
    },
  ],
};

export const SB29_DISTANCIA: LiveCodeConfig = {
  title: 'Spring M29: distancia real en metros con ST_DistanceSphere',
  steps: [
    {
      caption: 'Error típico: restar coordenadas como si fueran un plano. Un grado de longitud no mide lo mismo que uno de latitud.',
      files: [{
        name: 'plano.sql',
        code: "-- \u2718 La diferencia de grados no son metros\nSELECT sqrt(power(lat1-lat2,2) + power(lon1-lon2,2)) AS \"distancia\";",
      }],
      active: 'plano.sql',
      output: {
        cmd: 'Distancia estimada',
        lines: ['\u2718 Un número en grados, sin sentido físico'],
      },
    },
    {
      caption: 'Solución: ST_DistanceSphere devuelve metros reales sobre la esfera terrestre (haversine).',
      files: [{
        name: 'distancias.sql',
        code: "SELECT c.nombre,\n       ROUND(ST_DistanceSphere(\n           c.ubicacion::geometry,\n           ST_SetSRID(ST_MakePoint(-74.0758, 4.5981), 4326))) AS metros\nFROM conductores c\nWHERE c.ubicacion IS NOT NULL\nORDER BY metros;",
      }],
      active: 'distancias.sql',
      output: {
        cmd: 'psql -f distancias.sql',
        lines: ['\u2714 Luis Mesa    |     0', '   Carlos Rojas |  1446', '   Diego Pe\u00f1a   |  3310'],
      },
    },
  ],
};

export const SB29_CERCANOS: LiveCodeConfig = {
  title: 'Spring M29: listar conductores cercanos con ST_DWithin',
  steps: [
    {
      caption: 'Error típico: traer todos los conductores y filtrar por distancia en Java. No usa el índice y no escala.',
      files: [{
        name: 'en_java.java',
        code: "// \u2718 Trae todos y filtra en memoria\nList<Conductor> todos = repo.findAll();\ntodos.stream().filter(c -> distancia(c, cliente) < 3000)...",
      }],
      active: 'en_java.java',
      output: {
        cmd: '10 000 conductores',
        lines: ['\u2718 Trae los 10 000 a memoria en cada búsqueda'],
      },
    },
    {
      caption: 'Solución: ST_DWithin filtra por radio con el índice GIST y ORDER BY ordena por distancia, todo en la BD.',
      files: [{
        name: 'CercaniaController.java',
        code: "return jdbc.sql(\"\"\"\n        select id, nombre,\n               cast(round(ST_Distance(ubicacion,\n                    ST_MakePoint(:lon, :lat)::geography)) as bigint) as metros\n        from conductores\n        where ST_DWithin(ubicacion,\n              ST_MakePoint(:lon, :lat)::geography, :radio)\n        order by metros\n        \"\"\")\n        .param(\"lon\", lon).param(\"lat\", lat).param(\"radio\", radio)\n        .query(ConductorCercano.class).list();",
      }],
      active: 'CercaniaController.java',
      output: {
        cmd: "curl 'localhost:8080/conductores/cercanos?lon=-74.0758&lat=4.5981&radio=3000'",
        lines: ['\u2714 [{"nombre":"Luis Mesa","metros":0},{"nombre":"Carlos Rojas","metros":1440}]'],
      },
    },
  ],
};

export const SB29_INDICE: LiveCodeConfig = {
  title: 'Spring M29: el índice GIST y por qué acelera',
  steps: [
    { caption: 'Error típico: creer que ST_DWithin siempre es rápido. Sin índice, revisa toda la tabla.',
      files: [{ name: 'sin-indice.sql', code: "-- \u2718 Sin indice GIST sobre ubicacion\nEXPLAIN ANALYZE\nSELECT * FROM conductores\nWHERE ST_DWithin(ubicacion, :punto, 3000);" }],
      active: 'sin-indice.sql',
      output: { cmd: 'EXPLAIN ANALYZE', lines: ['\u2718 Seq Scan on conductores (recorre las 10 000 filas)'] } },
    { caption: 'Solución: con el índice GIST y suficientes filas, el plan usa el índice y filtra por caja antes de medir.',
      files: [{ name: 'con-indice.sql', code: "CREATE INDEX idx_ubic ON conductores USING GIST (ubicacion);\nEXPLAIN ANALYZE\nSELECT * FROM conductores\nWHERE ST_DWithin(ubicacion, :punto, 3000);" }],
      active: 'con-indice.sql',
      output: { cmd: 'EXPLAIN ANALYZE', lines: ['\u2714 Bitmap Index Scan on idx_ubic (solo las candidatas cercanas)'] } },
  ],
};

export const SB29_AREA: LiveCodeConfig = {
  title: 'Spring M29: filtrar por un área (polígono)',
  steps: [
    { caption: 'Necesidad: no "a X metros de un punto" sino "dentro de esta zona de reparto".',
      files: [{ name: 'radio.sql', code: "-- Un radio es un circulo; una zona real es un poligono\nST_DWithin(ubicacion, :centro, 3000)" }],
      active: 'radio.sql',
      output: { cmd: 'Zona de reparto irregular', lines: ['Un circulo no describe un barrio'] } },
    { caption: 'Solución: ST_Within con un polígono (la zona) definido por sus vértices.',
      files: [{ name: 'zona.sql', code: "SELECT nombre FROM conductores\nWHERE ST_Within(\n  ubicacion::geometry,\n  ST_GeomFromText('POLYGON((-74.09 4.59,-74.06 4.59,-74.06 4.63,-74.09 4.63,-74.09 4.59))', 4326)\n);" }],
      active: 'zona.sql',
      output: { cmd: 'psql -f zona.sql', lines: ['\u2714 Carlos Rojas', '   Diego Pe\u00f1a', '   Luis Mesa  (solo los de dentro del poligono)'] } },
  ],
};

export const SB29_KNN: LiveCodeConfig = {
  title: 'Spring M29: los N más cercanos con el operador <->',
  steps: [
    { caption: 'Error típico: calcular la distancia a todos y ordenar. No aprovecha el índice para el "top N".',
      files: [{ name: 'orden.sql', code: "-- \u2718 Ordena todas las filas por distancia\nSELECT nombre FROM conductores\nORDER BY ST_DistanceSphere(ubicacion::geometry, :punto)\nLIMIT 3;" }],
      active: 'orden.sql',
      output: { cmd: 'con muchas filas', lines: ['\u2718 Calcula la distancia a todas antes de limitar'] } },
    { caption: 'Solución: el operador KNN <-> usa el índice GIST para traer los N más cercanos directo.',
      files: [{ name: 'knn.sql', code: "SELECT nombre\nFROM conductores\nORDER BY ubicacion <-> :punto\nLIMIT 3;" }],
      active: 'knn.sql',
      output: { cmd: 'EXPLAIN: Index Scan (KNN)', lines: ['\u2714 Luis Mesa, Carlos Rojas, Diego Pe\u00f1a (los 3 mas cercanos, via indice)'] } },
  ],
};
