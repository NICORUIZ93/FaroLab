// Curso de pruebas de carga, capítulo 2. Salidas de ejecuciones reales (recortadas).
import { LiveCodeConfig } from './codigo-vivo-model';

export const PC02_HUMO: LiveCodeConfig = {
  title: "Humo",
  steps: [{"caption": "Un usuario, diez segundos.", "files": [{"name": "tipos.js", "code": "humo: vus 1"}], "active": "tipos.js", "output": {"cmd": "TIPO=humo", "lines": ["0.00% errores"]}}, {"caption": "Si esto falla, no sigas.", "files": [{"name": "tipos.js", "code": "http.get(url)"}], "active": "tipos.js", "output": {"cmd": "TIPO=humo", "lines": ["p(95)=103ms"]}}],
};

export const PC02_CARGA: LiveCodeConfig = {
  title: "Carga",
  steps: [{"caption": "Subir, sostener, bajar.", "files": [{"name": "tipos.js", "code": "10s -> 4\n20s -> 4\n 5s -> 0"}], "active": "tipos.js", "output": {"cmd": "TIPO=carga", "lines": ["p(95)=102ms"]}}, {"caption": "Es el día normal.", "files": [{"name": "tipos.js", "code": "ramping-vus"}], "active": "tipos.js", "output": {"cmd": "TIPO=carga", "lines": ["31 por segundo"]}}],
};

export const PC02_ESTRES: LiveCodeConfig = {
  title: "Estrés",
  steps: [{"caption": "Debajo del límite, tranquilo.", "files": [{"name": "tipos.js", "code": "RITMO=38"}], "active": "tipos.js", "output": {"cmd": "TIPO=ritmo", "lines": ["p(95)=101ms"]}}, {"caption": "Encima, la fila crece.", "files": [{"name": "tipos.js", "code": "RITMO=50"}], "active": "tipos.js", "output": {"cmd": "TIPO=ritmo", "lines": ["p(95)=3.08s", "dropped: 79"]}}],
};

export const PC02_PICO: LiveCodeConfig = {
  title: "Picos",
  steps: [{"caption": "De 20 a 120 de golpe.", "files": [{"name": "tipos.js", "code": "target: 120"}], "active": "tipos.js", "output": {"cmd": "TIPO=pico", "lines": ["pico p(95)=7.01s"]}}, {"caption": "El daño sigue después.", "files": [{"name": "tipos.js", "code": "fase: cola"}], "active": "tipos.js", "output": {"cmd": "TIPO=pico", "lines": ["cola p(95)=6.75s"]}}],
};

export const PC02_RESISTENCIA: LiveCodeConfig = {
  title: "Resistencia",
  steps: [{"caption": "Los tiempos se ven bien.", "files": [{"name": "Tienda.java", "code": "basura.add(...)"}], "active": "Tienda.java", "output": {"cmd": "TIPO=resistencia", "lines": ["0 errores"]}}, {"caption": "Pero la memoria crece.", "files": [{"name": "terminal", "code": "curl /fuga"}], "active": "terminal", "output": {"cmd": "curl", "lines": ["unos 300 MB más"]}}],
};
