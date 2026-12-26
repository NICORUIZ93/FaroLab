// Curso de pruebas de carga, capítulo 5 (base de datos). Salidas de ejecuciones reales (recortadas).
import { LiveCodeConfig } from './codigo-vivo-model';

export const PC05_MEDIR: LiveCodeConfig = {
  title: "La base lenta",
  steps: [{"caption": "Un millón de pedidos.", "files": [{"name": "inicio.sql", "code": "pedidos: 1.000.000"}], "active": "inicio.sql", "output": {"cmd": "psql", "lines": ["listo"]}}, {"caption": "20 usuarios y se arrastra.", "files": [{"name": "bd.js", "code": "/cliente?n=…"}], "active": "bd.js", "output": {"cmd": "k6 run", "lines": ["23.6/s", "p95 1.29s"]}}],
};

export const PC05_CULPABLE: LiveCodeConfig = {
  title: "La culpable",
  steps: [{"caption": "¿En qué se fue el tiempo?", "files": [{"name": "psql", "code": "ORDER BY total_exec_time DESC"}], "active": "psql", "output": {"cmd": "pg_stat_statements", "lines": ["249 veces", "101243 ms"]}}, {"caption": "Leyó toda la tabla.", "files": [{"name": "psql", "code": "EXPLAIN ANALYZE ..."}], "active": "psql", "output": {"cmd": "plan", "lines": ["Seq Scan", "32 ms"]}}],
};

export const PC05_INDICE: LiveCodeConfig = {
  title: "El índice",
  steps: [{"caption": "Se crea sobre el filtro.", "files": [{"name": "psql", "code": "CREATE INDEX CONCURRENTLY\n  pedidos_cliente\n  ON pedidos (cliente_id)"}], "active": "psql", "output": {"cmd": "psql", "lines": ["CREATE INDEX"]}}, {"caption": "Misma máquina.", "files": [{"name": "bd.js", "code": "/cliente?n=…"}], "active": "bd.js", "output": {"cmd": "k6 run", "lines": ["3845/s", "p95 11ms"]}}],
};

export const PC05_BUCLE: LiveCodeConfig = {
  title: "Consultas en bucle",
  steps: [{"caption": "Una consulta por fila.", "files": [{"name": "Datos.java", "code": "while (filas.next())\n  SELECT nombre ..."}], "active": "Datos.java", "output": {"cmd": "calls", "lines": ["251200", "249/s"]}}, {"caption": "Una sola con JOIN.", "files": [{"name": "Datos.java", "code": "JOIN clientes c"}], "active": "Datos.java", "output": {"cmd": "k6 run", "lines": ["1739/s"]}}],
};

export const PC05_POOL: LiveCodeConfig = {
  title: "El pool",
  steps: [{"caption": "Dos conexiones.", "files": [{"name": "compose.yaml", "code": "POOL=2"}], "active": "compose.yaml", "output": {"cmd": "k6 run", "lines": ["37/s", "p95 1.39s"]}}, {"caption": "Diez.", "files": [{"name": "compose.yaml", "code": "POOL=10"}], "active": "compose.yaml", "output": {"cmd": "k6 run", "lines": ["182/s"]}}, {"caption": "Cincuenta.", "files": [{"name": "compose.yaml", "code": "POOL=50"}], "active": "compose.yaml", "output": {"cmd": "k6 run", "lines": ["718/s"]}}],
};

export const PC05_BLOQUEO: LiveCodeConfig = {
  title: "Fila bloqueada",
  steps: [{"caption": "El banco dentro de la transacción.", "files": [{"name": "Datos.java", "code": "UPDATE productos\nbanco()\ncommit"}], "active": "Datos.java", "output": {"cmd": "k6 run", "lines": ["20/s", "errores 5%"]}}, {"caption": "Nueve esperan una fila.", "files": [{"name": "psql", "code": "pg_stat_activity"}], "active": "psql", "output": {"cmd": "pg_stat_activity", "lines": ["Lock: 9", "idle in transaction: 1"]}}, {"caption": "El banco fuera.", "files": [{"name": "Datos.java", "code": "banco()\nUPDATE productos\ncommit"}], "active": "Datos.java", "output": {"cmd": "k6 run", "lines": ["963/s", "errores 0"]}}],
};
