// Curso de pruebas de carga, capítulo 7 (proyecto final). Salidas de ejecuciones reales (recortadas).
import { LiveCodeConfig } from './codigo-vivo-model';

export const PC07_META: LiveCodeConfig = {
  title: "La meta",
  steps: [{"caption": "1.000 personas, 500 ms.", "files": [{"name": "mil.js", "code": "p(95)<500\nerrores < 1%"}], "active": "mil.js", "output": {"cmd": "k6 run", "lines": ["meta definida"]}}, {"caption": "Primera medida.", "files": [{"name": "mil.js", "code": "USUARIOS=1000"}], "active": "mil.js", "output": {"cmd": "k6 run", "lines": ["errores 92.54%"]}}],
};

export const PC07_PORTADA: LiveCodeConfig = {
  title: "La portada",
  steps: [{"caption": "La que más pesa.", "files": [{"name": "psql", "code": "ORDER BY total_exec_time"}], "active": "psql", "output": {"cmd": "estadísticas", "lines": ["358157 ms portada"]}}, {"caption": "Calcular cada 5 s.", "files": [{"name": "Final.java", "code": "caduca = ahora + 5000"}], "active": "Final.java", "output": {"cmd": "k6 run", "lines": ["errores 20.07%"]}}],
};

export const PC07_INDICE: LiveCodeConfig = {
  title: "El índice",
  steps: [{"caption": "El siguiente culpable.", "files": [{"name": "psql", "code": "CREATE INDEX ...\n  (cliente_id)"}], "active": "psql", "output": {"cmd": "k6 run", "lines": ["errores 14.05%"]}}, {"caption": "Ahora pesa otro.", "files": [{"name": "psql", "code": "UPDATE productos ..."}], "active": "psql", "output": {"cmd": "estadísticas", "lines": ["273013 ms"]}}],
};

export const PC07_BUCLE: LiveCodeConfig = {
  title: "Mejora pequeña",
  steps: [{"caption": "Una sola consulta.", "files": [{"name": "Final.java", "code": "JOIN productos pr"}], "active": "Final.java", "output": {"cmd": "k6 run", "lines": ["errores 11.67%"]}}],
};

export const PC07_BANCO: LiveCodeConfig = {
  title: "El tapón",
  steps: [{"caption": "El banco dentro bloquea.", "files": [{"name": "Final.java", "code": "UPDATE\ncobrar()\ncommit"}], "active": "Final.java", "output": {"cmd": "k6 run", "lines": ["errores 11.67%"]}}, {"caption": "El banco fuera.", "files": [{"name": "Final.java", "code": "cobrar()\nUPDATE\ncommit"}], "active": "Final.java", "output": {"cmd": "k6 run", "lines": ["errores 0.00%", "p95 107 ms"]}}],
};

export const PC07_LIMITE: LiveCodeConfig = {
  title: "El margen",
  steps: [{"caption": "3.000 usuarios.", "files": [{"name": "mil.js", "code": "USUARIOS=3000"}], "active": "mil.js", "output": {"cmd": "k6 run", "lines": ["p95 107 ms", "1081/s"]}}, {"caption": "6.000 usuarios.", "files": [{"name": "mil.js", "code": "USUARIOS=6000"}], "active": "mil.js", "output": {"cmd": "k6 run", "lines": ["p95 342 ms", "2082/s"]}}],
};
