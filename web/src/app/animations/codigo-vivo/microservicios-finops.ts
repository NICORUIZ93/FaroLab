// Capítulo 16 de Microservicios: FinOps. Cifras de ejecuciones reales sobre reparto-ms (recortadas).
import { LiveCodeConfig } from './codigo-vivo-model';

export const MS16_INICIO: LiveCodeConfig = {
  title: "FinOps: medir antes de tocar",
  steps: [
    {"caption": "Ningún contenedor tiene límite.", "files": [{"name": "terminal", "code": "docker stats --no-stream"}], "active": "terminal", "output": {"cmd": "docker stats --no-stream", "lines": ["pedidos-service      373.7MiB / 7.835GiB", "connect              953.6MiB / 7.835GiB", "redis                5.707MiB / 7.835GiB"]}},
  ],
};

export const MS16_HEAP: LiveCodeConfig = {
  title: "El heap según el límite",
  steps: [
    {"caption": "Sin límite: un cuarto de la máquina.", "files": [{"name": "compose.yaml", "code": "pedidos-service:\n  # sin mem_limit"}], "active": "compose.yaml", "output": {"cmd": "bash memoria.sh", "lines": ["heap usado 120 MiB de 2006 MiB"]}},
    {"caption": "Con límite: un cuarto del límite.", "files": [{"name": "compose.finops.yaml", "code": "pedidos-service:\n  mem_limit: 768m\n  environment:\n    JAVA_TOOL_OPTIONS:\n      \"\""}], "active": "compose.finops.yaml", "output": {"cmd": "bash memoria.sh", "lines": ["heap usado 102 MiB de 186 MiB"]}},
    {"caption": "El porcentaje cambia la proporción.", "files": [{"name": "compose.finops.yaml", "code": "pedidos-service:\n  mem_limit: 768m\n  environment:\n    JAVA_TOOL_OPTIONS:\n      \"-XX:MaxRAMPercentage=60\""}], "active": "compose.finops.yaml", "output": {"cmd": "bash memoria.sh", "lines": ["heap usado 103 MiB de 447 MiB"]}},
  ],
};

export const MS16_CARGA: LiveCodeConfig = {
  title: "1.000 usuarios a la vez",
  steps: [
    {"caption": "Por el gateway responde el limitador.", "files": [{"name": "carga.sh", "code": "bash carga.sh \\\n  http://gateway:8080/api/pedidos"}], "active": "carga.sh", "output": {"cmd": "bash carga.sh ...gateway...", "lines": ["p(95)=30.65ms", "fallos 99.86% (429)"]}},
    {"caption": "La lista completa no cumple.", "files": [{"name": "carga.sh", "code": "bash carga.sh \\\n  http://pedidos-service:8081/pedidos"}], "active": "carga.sh", "output": {"cmd": "bash carga.sh \\\n  http://pedidos-service:8081/pedidos", "lines": ["p(95)=737.66ms  (objetivo: 500ms)", "fallos 0.00%"]}},
    {"caption": "Un solo pedido sí cumple.", "files": [{"name": "carga.sh", "code": "bash carga.sh \\\n  http://pedidos-service:8081/pedidos/1"}], "active": "carga.sh", "output": {"cmd": "bash carga.sh \\\n  http://pedidos-service:8081/pedidos/1", "lines": ["p(95)=69.82ms", "fallos 0.00%"]}},
  ],
};

export const MS16_LIMITE: LiveCodeConfig = {
  title: "El límite bajo carga",
  steps: [
    {"caption": "En reposo parece sobrado.", "files": [{"name": "compose.finops.yaml", "code": "pedidos-service:\n  mem_limit: 768m\n  environment:\n    JAVA_TOOL_OPTIONS:\n      \"-XX:MaxRAMPercentage=60\""}], "active": "compose.finops.yaml", "output": {"cmd": "bash memoria.sh", "lines": ["332.4MiB / 768MiB"]}},
    {"caption": "Con carga, Linux lo mata.", "files": [{"name": "compose.finops.yaml", "code": "pedidos-service:\n  mem_limit: 768m\n  environment:\n    JAVA_TOOL_OPTIONS:\n      \"-XX:MaxRAMPercentage=60\""}], "active": "compose.finops.yaml", "output": {"cmd": "bash carga.sh \\\n  http://pedidos-service:8081/pedidos", "lines": ["fallos 34.45%", "OOMKilled=true"]}},
    {"caption": "Con margen aguanta.", "files": [{"name": "compose.finops.yaml", "code": "pedidos-service:\n  mem_limit: 1g\n  environment:\n    JAVA_TOOL_OPTIONS:\n      \"-XX:MaxRAMPercentage=50\""}], "active": "compose.finops.yaml", "output": {"cmd": "bash carga.sh \\\n  http://pedidos-service:8081/pedidos", "lines": ["pico 803 MiB de 1 GiB", "fallos 0.00%", "OOMKilled=false"]}},
  ],
};

export const MS16_TAIL: LiveCodeConfig = {
  title: "Tail sampling",
  steps: [
    {"caption": "Con 100 % se guarda todo.", "files": [{"name": "otel-collector.yaml", "code": "policies:\n  - name: errores      # todos\n  - name: lentas       # más de 1 s\n  - name: muestra-del-resto   # 100 %"}], "active": "otel-collector.yaml", "output": {"cmd": "bash contar.sh", "lines": ["total 239 | con error 5 | lentas 3 | resto 231"]}},
    {"caption": "Con 5 % quedan las que sirven.", "files": [{"name": "otel-collector.yaml", "code": "policies:\n  - name: errores      # todos\n  - name: lentas       # más de 1 s\n  - name: muestra-del-resto   # 5 %"}], "active": "otel-collector.yaml", "output": {"cmd": "bash contar.sh", "lines": ["total 20 | con error 5 | lentas 3 | resto 12"]}},
  ],
};

export const MS16_ERROR: LiveCodeConfig = {
  title: "Muestrear en la aplicación",
  steps: [
    {"caption": "La app descarta antes de saber.", "files": [{"name": "compose.trazas.yaml", "code": "MANAGEMENT_TRACING_SAMPLING_PROBABILITY:\n  \"0.1\""}], "active": "compose.trazas.yaml", "output": {"cmd": "bash contar.sh", "lines": ["total 2 | con error 1 | lentas 0 | resto 1"]}},
    {"caption": "Sin esa línea decide el collector.", "files": [{"name": "compose.trazas.yaml", "code": "# la app envía todo (1.0)"}], "active": "compose.trazas.yaml", "output": {"cmd": "bash contar.sh", "lines": ["total 20 | con error 5 | lentas 3 | resto 12"]}},
  ],
};

export const MS16_PAGINA: LiveCodeConfig = {
  title: "Paginar la lista",
  steps: [
    {"caption": "Una página, con tope.", "files": [{"name": "PedidoController.java", "code": "@RequestParam\n  (defaultValue = \"20\")\n@Max(100) int tamano"}], "active": "PedidoController.java", "output": {"cmd": "GET ?tamano=1000", "lines": ["400 Bad Request"]}},
    {"caption": "La misma carga, menos datos.", "files": [{"name": "terminal", "code": "bash carga.sh ..."}], "active": "terminal", "output": {"cmd": "segunda corrida", "lines": ["antes   p95 1.06s  1.6 GB", "después p95 41ms   160 MB"]}},
  ],
};
