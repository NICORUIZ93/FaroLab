// Curso de pruebas de carga, capítulo 4 (JMeter). Salidas de ejecuciones reales (recortadas).
import { LiveCodeConfig } from './codigo-vivo-model';

export const PC04_PLAN: LiveCodeConfig = {
  title: "El plan es un árbol",
  steps: [{"caption": "Un grupo de usuarios.", "files": [{"name": "basico.jmx", "code": "ThreadGroup\n  usuarios: 1\n  10 segundos"}], "active": "basico.jmx", "output": {"cmd": "jmeter -n", "lines": ["Usuarios 1-1"]}}, {"caption": "Dentro, lo que hacen.", "files": [{"name": "basico.jmx", "code": "ThreadGroup\n  HTTP GET /productos\n    Assertion: caja"}], "active": "basico.jmx", "output": {"cmd": "jmeter -n", "lines": ["1659.1/s  Err: 0"]}}],
};

export const PC04_RESUMEN: LiveCodeConfig = {
  title: "Mismo atasco",
  steps: [{"caption": "Un usuario, sin pausa.", "files": [{"name": "basico.jmx", "code": "-Jusuarios=1\n/productos"}], "active": "basico.jmx", "output": {"cmd": "summary", "lines": ["1659.1/s"]}}, {"caption": "50 usuarios al reporte.", "files": [{"name": "basico.jmx", "code": "-Jusuarios=50\n-Jruta=reporte"}], "active": "basico.jmx", "output": {"cmd": "summary", "lines": ["38.9/s", "p95 1308 ms"]}}],
};

export const PC04_AFIRMACION: LiveCodeConfig = {
  title: "Falló y salió 0",
  steps: [{"caption": "Todo falla.", "files": [{"name": "basico.jmx", "code": "-Jespera=zapato"}], "active": "basico.jmx", "output": {"cmd": "summary", "lines": ["Err: 100.00%"]}}, {"caption": "El comando dice 0.", "files": [{"name": "terminal", "code": "echo $?"}], "active": "terminal", "output": {"cmd": "salida", "lines": ["0"]}}, {"caption": "Hay que contar.", "files": [{"name": "terminal", "code": "awk ... mal.jtl"}], "active": "terminal", "output": {"cmd": "awk", "lines": ["31248 errores"]}}],
};

export const PC04_CORRELACION: LiveCodeConfig = {
  title: "Cadena de pasos",
  steps: [{"caption": "Se guarda el token.", "files": [{"name": "compra.jmx", "code": "JSON extractor\n  $.token"}], "active": "compra.jmx", "output": {"cmd": "1 entrar", "lines": ["200"]}}, {"caption": "Si el primero falla, caen todos.", "files": [{"name": "roto.jmx", "code": "/noexiste"}], "active": "roto.jmx", "output": {"cmd": "resultados", "lines": ["404", "401", "401  /NO_ENCONTRADO"]}}],
};

export const PC04_RITMO: LiveCodeConfig = {
  title: "El ritmo logrado",
  steps: [{"caption": "Pide 30 y cumple.", "files": [{"name": "ritmo.jmx", "code": "porminuto=1800"}], "active": "ritmo.jmx", "output": {"cmd": "summary", "lines": ["31.9/s"]}}, {"caption": "Pide 50 y no llega.", "files": [{"name": "ritmo.jmx", "code": "porminuto=3000"}], "active": "ritmo.jmx", "output": {"cmd": "summary", "lines": ["38.6/s"]}}],
};

export const PC04_LIMITE429: LiveCodeConfig = {
  title: "El límite responde 429",
  steps: [{"caption": "Pide 30 por segundo.", "files": [{"name": "Tienda.java", "code": "LIMITE = 20"}], "active": "Tienda.java", "output": {"cmd": "cut", "lines": ["207 200", "95 429"]}}, {"caption": "Por debajo, nada falla.", "files": [{"name": "ritmo.jmx", "code": "porminuto=900"}], "active": "ritmo.jmx", "output": {"cmd": "summary", "lines": ["15.7/s  Err: 0"]}}],
};

export const PC04_POSTMAN: LiveCodeConfig = {
  title: "Sin pausas y con pausas",
  steps: [{"caption": "Sin pausas se pasa.", "files": [{"name": "limite.json", "code": "newman run -n 60"}], "active": "limite.json", "output": {"cmd": "assertions", "lines": ["80 hechas", "20 fallidas"]}}, {"caption": "Con pausas cumple.", "files": [{"name": "limite.json", "code": "--delay-request 100"}], "active": "limite.json", "output": {"cmd": "assertions", "lines": ["60 hechas", "0 fallidas"]}}],
};
