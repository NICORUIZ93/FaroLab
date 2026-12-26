// Curso de pruebas de carga, capítulo 3. Salidas de ejecuciones reales (recortadas).
import { LiveCodeConfig } from './codigo-vivo-model';

export const PC03_TOKEN: LiveCodeConfig = {
  title: "Iniciar sesión",
  steps: [{"caption": "Entra y recibe un token.", "files": [{"name": "recorrido.js", "code": "http.post(/login)"}], "active": "recorrido.js", "output": {"cmd": "POST /login", "lines": ["{\"token\":\"t-ana\"}"]}}, {"caption": "Lo envía en cada paso.", "files": [{"name": "recorrido.js", "code": "Authorization:\n  Bearer t-ana"}], "active": "recorrido.js", "output": {"cmd": "POST /pedidos", "lines": ["200"]}}],
};

export const PC03_CORRELACION: LiveCodeConfig = {
  title: "Correlación",
  steps: [{"caption": "El servidor inventa el número.", "files": [{"name": "recorrido.js", "code": "creado.json('id')"}], "active": "recorrido.js", "output": {"cmd": "POST /pedidos", "lines": ["{\"id\":1}"]}}, {"caption": "Se usa en el paso siguiente.", "files": [{"name": "recorrido.js", "code": "/pedidos/${id}"}], "active": "recorrido.js", "output": {"cmd": "GET", "lines": ["✓ ve su pedido"]}}],
};

export const PC03_MEZCLA: LiveCodeConfig = {
  title: "Mezcla",
  steps: [{"caption": "Muchos miran, pocos compran.", "files": [{"name": "recorrido.js", "code": "miran: 16\ncompran: 4"}], "active": "recorrido.js", "output": {"cmd": "k6 run", "lines": ["dos escenarios"]}}, {"caption": "Cada grupo con su meta.", "files": [{"name": "recorrido.js", "code": "{scenario:compran}"}], "active": "recorrido.js", "output": {"cmd": "k6 run", "lines": ["compran 17.9ms", "miran 87.71ms"]}}],
};

export const PC03_SIN_CHECK: LiveCodeConfig = {
  title: "Rápido y roto",
  steps: [{"caption": "El token no sirve.", "files": [{"name": "recorrido.js", "code": "Bearer viejo"}], "active": "recorrido.js", "output": {"cmd": "TOKEN_MALO=1", "lines": ["p(95)=3.98ms"]}}, {"caption": "Nadie pudo comprar.", "files": [{"name": "recorrido.js", "code": "checks: rate>0.99"}], "active": "recorrido.js", "output": {"cmd": "TOKEN_MALO=1", "lines": ["✗ 68.00%"]}}],
};

export const PC03_CACHE: LiveCodeConfig = {
  title: "La caché engaña",
  steps: [{"caption": "Siempre lo mismo.", "files": [{"name": "buscar.js", "code": "q = 'caja'"}], "active": "buscar.js", "output": {"cmd": "k6 run", "lines": ["12411 por segundo"]}}, {"caption": "Datos distintos.", "files": [{"name": "buscar.js", "code": "q = usuario-vuelta"}], "active": "buscar.js", "output": {"cmd": "VARIADO=1", "lines": ["39 por segundo"]}}],
};
