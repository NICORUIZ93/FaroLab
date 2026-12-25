// Capítulo 19 de Microservicios: ACL. Salidas de ejecuciones reales sobre reparto-ms (recortadas).
import { LiveCodeConfig } from './codigo-vivo-model';

export const MS19_ROTO: LiveCodeConfig = {
  title: "El proveedor cambia de formato",
  steps: [
    {"caption": "El formato nuevo llega a código viejo.", "files": [{"name": "terminal", "code": "m '{\"formato\":2}'\nc 1 18000"}], "active": "terminal", "output": {"cmd": "c 1 18000", "lines": ["\"recibo\":null -> 200"]}},
    {"caption": "Aprobado sin recibo.", "files": [{"name": "terminal", "code": "q"}], "active": "terminal", "output": {"cmd": "q", "lines": ["1 | APROBADO | (vacío)", "conciliaciones -> 500"]}},
  ],
};

export const MS19_TRADUCTOR: LiveCodeConfig = {
  title: "El traductor",
  steps: [
    {"caption": "Su idioma entra.", "files": [{"name": "pasarela", "code": "\"reference\": \"pedido-7\",\n\"amount_in_cents\":\n  1800000"}], "active": "pasarela", "output": {"cmd": "GET /cargos", "lines": ["status: APPROVED"]}},
    {"caption": "El nuestro sale.", "files": [{"name": "Traductor.java", "code": "new CargoConfirmado(\n  7, 18000, \"R-7\")"}], "active": "Traductor.java", "output": {"cmd": "TraductorTest", "lines": ["5 PASSED"]}},
    {"caption": "Ante la duda, falla.", "files": [{"name": "Traductor.java", "code": "default -> throw new\n  FormatoDe..."}], "active": "Traductor.java", "output": {"cmd": "estado REVERSED", "lines": ["FormatoDePasarelaException"]}},
  ],
};

export const MS19_PUERTA: LiveCodeConfig = {
  title: "La puerta del ACL",
  steps: [
    {"caption": "Los errores también se traducen.", "files": [{"name": "PasarelaClient.java", "code": "catch (ResourceAccess\n    Exception e) {\n  throw new PasarelaSin\n    Respuesta..."}], "active": "PasarelaClient.java", "output": {"cmd": "c 2 18000", "lines": ["503"]}},
    {"caption": "Formato raro: no se guarda nada falso.", "files": [{"name": "terminal", "code": "m '{\"formato\":1}'\nc 4 18000"}], "active": "terminal", "output": {"cmd": "q", "lines": ["502", "4 | PENDIENTE"]}},
  ],
};

export const MS19_REGLA: LiveCodeConfig = {
  title: "La regla que protege la puerta",
  steps: [
    {"caption": "Fuera del paquete, sin cliente HTTP.", "files": [{"name": "FronteraTest.java", "code": "noClasses()\n  .that().resideOutside\n    OfPackage(\"..pasarela..\")"}], "active": "FronteraTest.java", "output": {"cmd": "gradlew test", "lines": ["PASSED"]}},
    {"caption": "Un atajo la rompe.", "files": [{"name": "Conciliacion...java", "code": "private RestClient atajo;"}], "active": "Conciliacion...java", "output": {"cmd": "gradlew test", "lines": ["FAILED", "Field ...atajo"]}},
  ],
};

export const MS19_PRUEBAS: LiveCodeConfig = {
  title: "Pruebas que no necesitan nada encendido",
  steps: [
    {"caption": "Con todo apagado, fallan.", "files": [{"name": "terminal", "code": "./gradlew test"}], "active": "terminal", "output": {"cmd": "gradlew test", "lines": ["contextLoads() FAILED", "Connection refused"]}},
    {"caption": "Cada prueba trae su base.", "files": [{"name": "...Tests.java", "code": "@Container\n@ServiceConnection\nstatic PostgreSQLContainer"}], "active": "...Tests.java", "output": {"cmd": "gradlew test", "lines": ["BUILD SUCCESSFUL", "27 pruebas, 0 fallos"]}},
  ],
};
