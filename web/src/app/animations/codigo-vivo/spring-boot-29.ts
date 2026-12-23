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
        name: 'V7__conductores_ubicacion.sql',
        code: "CREATE EXTENSION IF NOT EXISTS postgis;\nALTER TABLE conductores ADD COLUMN ubicacion geography(Point, 4326);\nUPDATE conductores SET ubicacion = ST_MakePoint(-74.0817, 4.6097)::geography WHERE id = 1;\nCREATE INDEX idx_conductores_ubicacion ON conductores USING GIST (ubicacion);",
      }],
      active: 'V7__conductores_ubicacion.sql',
      output: {
        cmd: "psql -c \"SELECT ST_AsText(ubicacion) FROM conductores WHERE id=1;\"",
        lines: ['\u2714 POINT(-74.0817 4.6097)'],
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
        code: "SELECT c.nombre,\n       ROUND(ST_DistanceSphere(\n           c.ubicacion::geometry,\n           ST_MakePoint(-74.0758, 4.5981))) AS metros\nFROM conductores c\nORDER BY metros;",
      }],
      active: 'distancias.sql',
      output: {
        cmd: 'psql -f distancias.sql',
        lines: ['\u2714 Carlos Rojas | 1446    (metros reales desde el cliente)', '   Diego Pe\u00f1a   | 3581'],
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
      caption: 'Solución: ST_DWithin filtra por radio con el índice GIST y ORDER BY la distancia, todo en la BD.',
      files: [{
        name: 'ConductorRepository.java',
        code: "@Query(value = \"\"\"\n    SELECT c.id, c.nombre,\n           ROUND(ST_DistanceSphere(c.ubicacion::geometry,\n                 ST_MakePoint(:lon, :lat))) AS metros\n    FROM conductores c\n    WHERE ST_DWithin(c.ubicacion,\n          ST_MakePoint(:lon, :lat)::geography, :radio)\n    ORDER BY metros\n    \"\"\", nativeQuery = true)\nList<ConductorCercano> cercanos(double lon, double lat, double radio);",
      }],
      active: 'ConductorRepository.java',
      output: {
        cmd: "curl 'localhost:8080/conductores/cercanos?lon=-74.0758&lat=4.5981&radio=3000'",
        lines: ['\u2714 [{"nombre":"Luis Mesa","metros":0},{"nombre":"Carlos Rojas","metros":1446}]'],
      },
    },
  ],
};
