// Capítulo 18 de Microservicios: pasarela de pago. Salidas de ejecuciones reales sobre reparto-ms (recortadas).
import { LiveCodeConfig } from './codigo-vivo-model';

export const MS18_HUECO: LiveCodeConfig = {
  title: "Cobrado sin rastro",
  steps: [
    {"caption": "La pasarela tarda 6 s; se esperan 3.", "files": [{"name": "terminal", "code": "m '{\"demora\":6}'\nc 1 18000"}], "active": "terminal", "output": {"cmd": "c 1 18000", "lines": ["503 Service Unavailable"]}},
    {"caption": "Ella cobró; tu base no lo sabe.", "files": [{"name": "terminal", "code": "select ... from pagos\ncurl .../cargos"}], "active": "terminal", "output": {"cmd": "comparar", "lines": ["pagos: 0 filas", "pasarela: R-1 18000"]}},
  ],
};

export const MS18_PENDIENTE: LiveCodeConfig = {
  title: "Anotar antes de cobrar",
  steps: [
    {"caption": "Primero la fila.", "files": [{"name": "PagosService.java", "code": "INSERT INTO pagos\n  (pedido_id, valor)\nON CONFLICT DO NOTHING"}], "active": "PagosService.java", "output": {"cmd": "estado", "lines": ["PENDIENTE"]}},
    {"caption": "Después la llamada.", "files": [{"name": "PagosService.java", "code": "recibo =\n  pasarela.cobrar(...);\naprobar(...);"}], "active": "PagosService.java", "output": {"cmd": "estado", "lines": ["APROBADO"]}},
    {"caption": "Sin respuesta, la fila se queda.", "files": [{"name": "PagosService.java", "code": "// sin @Transactional"}], "active": "PagosService.java", "output": {"cmd": "estado", "lines": ["PENDIENTE (no sé si cobró)"]}},
  ],
};

export const MS18_AVISO: LiveCodeConfig = {
  title: "El aviso firmado",
  steps: [
    {"caption": "La firma cubre hora y cuerpo.", "files": [{"name": "pasarela.py", "code": "hmac(secreto,\n  f'{t}.{cuerpo}')"}], "active": "pasarela.py", "output": {"cmd": "cabecera", "lines": ["X-Firma: t=...,v1=..."]}},
    {"caption": "503 al cliente, pero aprobado.", "files": [{"name": "terminal", "code": "c 2 18000\nq"}], "active": "terminal", "output": {"cmd": "c 2 18000", "lines": ["503", "pedido 2  APROBADO  R-2"]}},
  ],
};

export const MS18_FALSO: LiveCodeConfig = {
  title: "Rechazar avisos falsos",
  steps: [
    {"caption": "Otro secreto.", "files": [{"name": "terminal", "code": "bash avisar.sh \"$B\"\n  otro-secreto"}], "active": "terminal", "output": {"cmd": "respuesta", "lines": ["401"]}},
    {"caption": "Firma buena, pero vieja.", "files": [{"name": "VerificadorDeFirma.java", "code": "if (Math.abs(edad)\n    > 300) return false;"}], "active": "VerificadorDeFirma.java", "output": {"cmd": "avisar.sh ... 3600", "lines": ["401"]}},
    {"caption": "El auténtico.", "files": [{"name": "terminal", "code": "bash avisar.sh \"$B1\"\n  secreto-de-practica"}], "active": "terminal", "output": {"cmd": "respuesta", "lines": ["200"]}},
  ],
};

export const MS18_CONCILIAR: LiveCodeConfig = {
  title: "Conciliación",
  steps: [
    {"caption": "Aviso perdido: queda pendiente.", "files": [{"name": "terminal", "code": "c 3 18000\nq"}], "active": "terminal", "output": {"cmd": "estado", "lines": ["pedido 3  PENDIENTE"]}},
    {"caption": "La lista de la pasarela lo resuelve.", "files": [{"name": "terminal", "code": "POST /conciliaciones"}], "active": "terminal", "output": {"cmd": "informe", "lines": ["corregidos:", "pedido 3 -> APROBADO"]}},
    {"caption": "Lo dudoso no se toca.", "files": [{"name": "terminal", "code": "POST /conciliaciones"}], "active": "terminal", "output": {"cmd": "informe", "lines": ["revisar:", "pedido 99 sin cargo"]}},
  ],
};
