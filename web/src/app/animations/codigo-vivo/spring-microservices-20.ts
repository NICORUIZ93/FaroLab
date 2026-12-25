// Capítulo 20 de Microservicios: Event Sourcing y CQRS. Salidas de ejecuciones reales sobre reparto-ms (recortadas).
import { LiveCodeConfig } from './codigo-vivo-model';

export const MS20_PRESENTE: LiveCodeConfig = {
  title: "El UPDATE borra la historia",
  steps: [
    {"caption": "Dos intentos de reservar.", "files": [{"name": "terminal", "code": "confirmar 1 99\nconfirmar 1 1"}], "active": "terminal", "output": {"cmd": "confirmar", "lines": ["404", "200 ASIGNADO"]}},
    {"caption": "La fila solo recuerda el final.", "files": [{"name": "psql", "code": "select id, estado\n  from pedidos"}], "active": "psql", "output": {"cmd": "db", "lines": ["1 | ASIGNADO"]}},
  ],
};

export const MS20_HECHOS: LiveCodeConfig = {
  title: "El estado sale de los hechos",
  steps: [
    {"caption": "Todo cambio es un hecho.", "files": [{"name": "Pedido.java", "code": "public void cancelar() {\n  ocurre(new\n    Cancelado());\n}"}], "active": "Pedido.java", "output": {"cmd": "PedidoHistoriaTest", "lines": ["2 PASSED"]}},
    {"caption": "Solo aplicar() toca los campos.", "files": [{"name": "Pedido.java", "code": "case SinConductor h -> {\n  conductorId = null;\n  estado = CREADO;\n}"}], "active": "Pedido.java", "output": {"cmd": "reconstruir", "lines": ["6 hechos -> ASIGNADO"]}},
  ],
};

export const MS20_GUARDAR: LiveCodeConfig = {
  title: "Guardar fila e historia juntas",
  steps: [
    {"caption": "Lo viejo entra como Importado.", "files": [{"name": "V5__historia.sql", "code": "insert into eventos_pedido\nselect id, 1,\n  'Importado', ..."}], "active": "V5__historia.sql", "output": {"cmd": "db", "lines": ["1 | 1 | Importado"]}},
    {"caption": "Lo nuevo se cuenta entero.", "files": [{"name": "terminal", "code": "historia 2"}], "active": "terminal", "output": {"cmd": "historia 2", "lines": ["1 Creado", "2 ConductorElegido", "3 SinConductor", "4 ConductorElegido", "5 ConductorReservado", "6 Confirmado"]}},
  ],
};

export const MS20_VISTA: LiveCodeConfig = {
  title: "Una vista para leer",
  steps: [
    {"caption": "El proyector vacía la cola.", "files": [{"name": "Proyector.java", "code": "@Scheduled(\n  fixedDelayString =\n  \"500ms\")"}], "active": "Proyector.java", "output": {"cmd": "por_proyectar", "lines": ["se procesa cada 0,5 s"]}},
    {"caption": "La respuesta ya está armada.", "files": [{"name": "terminal", "code": "api .../pedidos/resumen"}], "active": "terminal", "output": {"cmd": "GET resumen", "lines": ["ASIGNADO 2, sin conductor 1", "CANCELADO 1"]}},
  ],
};

export const MS20_CANDADO: LiveCodeConfig = {
  title: "La versión es el candado",
  steps: [
    {"caption": "Dos quieren la misma versión.", "files": [{"name": "V5__historia.sql", "code": "primary key\n  (pedido_id, version)"}], "active": "V5__historia.sql", "output": {"cmd": "guardar otraCopia", "lines": ["HistoriaCambiadaException", "409 Conflict"]}},
    {"caption": "El pasado no se borra.", "files": [{"name": "psql", "code": "delete from\n  eventos_pedido"}], "active": "psql", "output": {"cmd": "db", "lines": ["ERROR: solo admite", "inserciones"]}},
  ],
};

export const MS20_REHACER: LiveCodeConfig = {
  title: "Reconstruir la vista",
  steps: [
    {"caption": "Se tira la vista.", "files": [{"name": "psql", "code": "truncate vista_pedidos"}], "active": "psql", "output": {"cmd": "GET resumen", "lines": ["[]"]}},
    {"caption": "Vuelve desde la historia.", "files": [{"name": "psql", "code": "insert into por_proyectar\nselect pedido_id, version\n  from eventos_pedido"}], "active": "psql", "output": {"cmd": "GET resumen", "lines": ["ASIGNADO 2", "CANCELADO 1"]}},
  ],
};
