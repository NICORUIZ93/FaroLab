// Curso de pruebas de carga, capítulo 6 (recursos). Salidas de ejecuciones reales (recortadas).
import { LiveCodeConfig } from './codigo-vivo-model';

export const PC06_CPU: LiveCodeConfig = {
  title: "Procesador lleno",
  steps: [{"caption": "Calcula en cada petición.", "files": [{"name": "Recursos.java", "code": "/informe → calcula()"}], "active": "Recursos.java", "output": {"cmd": "docker stats", "lines": ["app 99.84%", "103/s"]}}, {"caption": "El doble de procesador.", "files": [{"name": "compose.yaml", "code": "CPUS=2"}], "active": "compose.yaml", "output": {"cmd": "k6 run", "lines": ["203/s"]}}, {"caption": "Sin repetir el cálculo.", "files": [{"name": "Recursos.java", "code": "/informe-guardado"}], "active": "Recursos.java", "output": {"cmd": "k6 run", "lines": ["12877/s"]}}],
};

export const PC06_PERFIL: LiveCodeConfig = {
  title: "Buscar al culpable",
  steps: [{"caption": "Grabar con carga.", "files": [{"name": "terminal", "code": "jcmd 1 JFR.start\n  duration=10s"}], "active": "terminal", "output": {"cmd": "jcmd", "lines": ["Started recording 1."]}}, {"caption": "Un método se lleva casi todo.", "files": [{"name": "terminal", "code": "jfr view hot-methods"}], "active": "terminal", "output": {"cmd": "jfr", "lines": ["esPrimo 97.63%"]}}],
};

export const PC06_MEMORIA: LiveCodeConfig = {
  title: "La fuga",
  steps: [{"caption": "Solo añade.", "files": [{"name": "Recursos.java", "code": "historial.add(\n  new byte[100_000])"}], "active": "Recursos.java", "output": {"cmd": "histograma", "lines": ["22 MB", "42 MB"]}}, {"caption": "Se llena y muere.", "files": [{"name": "Recursos.java", "code": "-Xmx128m"}], "active": "Recursos.java", "output": {"cmd": "logs", "lines": ["OutOfMemoryError", "exited (3)"]}}, {"caption": "Con límite.", "files": [{"name": "Recursos.java", "code": "return size() > 200"}], "active": "Recursos.java", "output": {"cmd": "k6 run", "lines": ["59267 sin errores"]}}],
};

export const PC06_EXTERNO: LiveCodeConfig = {
  title: "El banco lento",
  steps: [{"caption": "Todo normal.", "files": [{"name": "mezcla.js", "code": "banco: 100 ms"}], "active": "mezcla.js", "output": {"cmd": "k6 run", "lines": ["productos 5 ms"]}}, {"caption": "El banco tarda.", "files": [{"name": "mezcla.js", "code": "banco: 3000 ms"}], "active": "mezcla.js", "output": {"cmd": "k6 run", "lines": ["productos 3.04 s"]}}],
};

export const PC06_CORTE: LiveCodeConfig = {
  title: "Protegerse",
  steps: [{"caption": "No esperar para siempre.", "files": [{"name": "Recursos.java", "code": "timeout 300 ms"}], "active": "Recursos.java", "output": {"cmd": "k6 run", "lines": ["productos 149 ms"]}}, {"caption": "Dejar de insistir.", "files": [{"name": "Recursos.java", "code": "5 fallos →\n  2 s sin llamar"}], "active": "Recursos.java", "output": {"cmd": "k6 run", "lines": ["335 por segundo"]}}],
};
