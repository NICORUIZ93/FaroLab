// Curso de pruebas de carga, capítulo 0. Salidas de ejecuciones reales (recortadas).
import { LiveCodeConfig } from './codigo-vivo-model';

export const PC00_TIENDA: LiveCodeConfig = {
  title: "La tienda",
  steps: [{"caption": "Una tienda con dos direcciones.", "files": [{"name": "Tienda.java", "code": "/productos -> al instante\n/reporte   -> 100 ms"}], "active": "Tienda.java", "output": {"cmd": "curl /productos", "lines": ["[\"caja\",\"sobre\"]"]}}, {"caption": "Solo hay 4 cupos.", "files": [{"name": "Tienda.java", "code": "new Semaphore(CUPOS)\n// CUPOS = 4"}], "active": "Tienda.java", "output": {"cmd": "logs tienda", "lines": ["Tienda lista con 4 cupos"]}}],
};

export const PC00_UNO: LiveCodeConfig = {
  title: "Un usuario",
  steps: [{"caption": "k6 repite esta función.", "files": [{"name": "carga.js", "code": "http.get(url);\ncheck(r, ...);"}], "active": "carga.js", "output": {"cmd": "k6 run", "lines": ["p(95)=305.39µs", "4944 por segundo"]}}, {"caption": "El reporte tarda 100 ms.", "files": [{"name": "carga.js", "code": "RUTA=reporte\nvus: 1"}], "active": "carga.js", "output": {"cmd": "k6 run", "lines": ["p(95)=102.04ms", "9.8 por segundo"]}}],
};

export const PC00_ATASCO: LiveCodeConfig = {
  title: "El atasco",
  steps: [{"caption": "Llegan 50 a la vez.", "files": [{"name": "carga.js", "code": "vus: 50\n// cupos: 4"}], "active": "carga.js", "output": {"cmd": "k6 run", "lines": ["✗ p(95)=1.3s"]}}, {"caption": "El techo lo ponen los cupos.", "files": [{"name": "cuenta", "code": "4 cupos / 0,1 s\n= 40 por segundo"}], "active": "cuenta", "output": {"cmd": "k6 run", "lines": ["39.5 por segundo", "446 de 446 correctas"]}}],
};

export const PC00_ARREGLO: LiveCodeConfig = {
  title: "El arreglo",
  steps: [{"caption": "Cambia una sola cosa.", "files": [{"name": "terminal", "code": "export CUPOS=50"}], "active": "terminal", "output": {"cmd": "logs tienda", "lines": ["Tienda lista con 50 cupos"]}}, {"caption": "Repite la misma prueba.", "files": [{"name": "cuenta", "code": "50 cupos / 0,1 s\n= 500 por segundo"}], "active": "cuenta", "output": {"cmd": "k6 run", "lines": ["✓ p(95)=108.48ms", "482 por segundo"]}}],
};
