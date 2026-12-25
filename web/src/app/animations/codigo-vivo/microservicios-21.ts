// Capítulo 21 de Microservicios: proyecto final y caos. Salidas de ejecuciones reales sobre reparto-ms (recortadas).
import { LiveCodeConfig } from './codigo-vivo-model';

export const MS21_PUERTAS: LiveCodeConfig = {
  title: "Todas las puertas abiertas",
  steps: [
    {"caption": "Cada ports: es una puerta.", "files": [{"name": "compose.yaml", "code": "postgres-pedidos:\n  ports:\n    - '5433:5432'"}], "active": "compose.yaml", "output": {"cmd": "puertos.py", "lines": ["0.0.0.0:5433"]}},
    {"caption": "Hay diecisiete.", "files": [{"name": "terminal", "code": "docker compose config"}], "active": "terminal", "output": {"cmd": "config", "lines": ["gateway 8080", "pedidos 8081", "kafka 9092", "redis 6379", "..."]}},
  ],
};

export const MS21_UNA: LiveCodeConfig = {
  title: "Cerrar puertos",
  steps: [
    {"caption": "Un archivo encima de otro.", "files": [{"name": "compose.prod.yaml", "code": "ports: !reset []\nrestart: unless-stopped"}], "active": "compose.prod.yaml", "output": {"cmd": "config", "lines": ["4 puertas", "solo 127.0.0.1"]}},
    {"caption": "El canal nace completo.", "files": [{"name": "compose.prod.yaml", "code": "crear-topicos:\n  ... --topic pedidos\n  --partitions 3"}], "active": "compose.prod.yaml", "output": {"cmd": "notificaciones", "lines": ["pedidos-0, -1, -2"]}},
  ],
};

export const MS21_RECORRIDO: LiveCodeConfig = {
  title: "El recorrido completo",
  steps: [
    {"caption": "Se entra solo por delante.", "files": [{"name": "verificar.sh", "code": "curl localhost:8081\n# debe fallar"}], "active": "verificar.sh", "output": {"cmd": "bash verificar.sh", "lines": ["✓ puertos cerrados", "✓ sin token 401"]}},
    {"caption": "Un pedido lo cruza todo.", "files": [{"name": "verificar.sh", "code": "tiene \"saga\" ...\ntiene \"historia\" ..."}], "active": "verificar.sh", "output": {"cmd": "bash verificar.sh", "lines": ["✓ saga", "✓ outbox → Kafka → aviso", "TODO EN ORDEN"]}},
  ],
};

export const MS21_CAOS: LiveCodeConfig = {
  title: "Apagar piezas",
  steps: [
    {"caption": "Sin pagos: pendiente.", "files": [{"name": "caos.sh", "code": "apaga pagos-service\nconfirmar $N $UNO"}], "active": "caos.sh", "output": {"cmd": "caos 1", "lines": ["202 PENDIENTE_PAGO", "reintento 200", "cobros: 1"]}},
    {"caption": "Sin Kafka: el aviso espera.", "files": [{"name": "caos.sh", "code": "apaga kafka\npedido 18000"}], "active": "caos.sh", "output": {"cmd": "caos 2", "lines": ["201 CREADO", "aviso al volver"]}},
    {"caption": "El proceso muere.", "files": [{"name": "caos.sh", "code": "docker compose exec\n  pedidos-service kill 1"}], "active": "caos.sh", "output": {"cmd": "caos 4", "lines": ["reinicios: 0 -> 1", "19 s"]}},
  ],
};

export const MS21_AUDITORIA: LiveCodeConfig = {
  title: "Auditoría final",
  steps: [
    {"caption": "Todas las pruebas.", "files": [{"name": "terminal", "code": "./gradlew test\n  --rerun-tasks"}], "active": "terminal", "output": {"cmd": "gradlew test", "lines": ["32 pruebas", "BUILD SUCCESSFUL"]}},
    {"caption": "Y lo que falta, por escrito.", "files": [{"name": "README", "code": "Claves en archivos\nSin HTTPS\nSin réplicas"}], "active": "README", "output": {"cmd": "revisión", "lines": ["aún no es producción"]}},
  ],
};
