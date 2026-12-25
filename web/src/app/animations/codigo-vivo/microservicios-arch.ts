// Capítulo 15 de Microservicios: ArchUnit. Salidas de ejecuciones reales sobre reparto-ms (recortadas).
import { LiveCodeConfig } from './codigo-vivo-model';

export const MS15_INICIO: LiveCodeConfig = {
  title: "ArchUnit: el punto de partida",
  steps: [
    {"caption": "El compilador acepta esta dependencia.", "files": [{"name": "ClientesHttpConfig.java", "code": "package co.reparto.pedidos.conductor;\n\n// conductor usa saga\nimport co.reparto.pedidos.saga.PagosClient;"}], "active": "ClientesHttpConfig.java", "output": {"cmd": "./gradlew :pedidos-service:compileJava", "lines": ["BUILD SUCCESSFUL"]}},
    {"caption": "Y saga también usa conductor: es un ciclo.", "files": [{"name": "PedidoSagaOrquestador.java", "code": "package co.reparto.pedidos.saga;\n\n// saga usa conductor\nimport co.reparto.pedidos\n        .conductor.ConductoresClient;"}], "active": "PedidoSagaOrquestador.java", "output": {"cmd": "./gradlew :pedidos-service:compileJava", "lines": ["BUILD SUCCESSFUL"]}},
  ],
};

export const MS15_REGLA: LiveCodeConfig = {
  title: "ArchUnit: la regla sin ciclos",
  steps: [
    {"caption": "Una carpeta, un trozo. Sin ciclos entre ellos.", "files": [{"name": "ArquitecturaTest.java", "code": "@AnalyzeClasses(\n        packages = \"co.reparto.pedidos\")\nclass ArquitecturaTest {\n\n    @ArchTest\n    static final ArchRule sinCiclosEntrePaquetes =\n            slices()\n            .matching(\"co.reparto.pedidos.(*)..\")\n            .should().beFreeOfCycles();\n}"}], "active": "ArquitecturaTest.java", "output": {"cmd": "./gradlew :pedidos-service:test --tests co.reparto.pedidos.ArquitecturaTest", "lines": ["ArquitecturaTest > sinCiclosEntrePaquetes FAILED", "... was violated (3 times)", "BUILD FAILED"]}},
  ],
};

export const MS15_CICLOS: LiveCodeConfig = {
  title: "ArchUnit: romper los ciclos",
  steps: [
    {"caption": "PagosClient pasa a su propia carpeta.", "files": [{"name": "PagosClient.java", "code": "// antes: ...pedidos.saga\npackage co.reparto.pedidos.pago;"}], "active": "PagosClient.java", "output": {"cmd": "ls pedidos-service/src/main/java/co/reparto/pedidos/pago", "lines": ["PagosClient.java"]}},
    {"caption": "El controlador pasa a web.", "files": [{"name": "PedidoController.java", "code": "// antes: ...pedidos.pedido\npackage co.reparto.pedidos.web;\n\nimport co.reparto.pedidos\n        .pedido.PedidoService;"}], "active": "PedidoController.java", "output": {"cmd": "ls pedidos-service/src/main/java/co/reparto/pedidos/web", "lines": ["PedidoController.java"]}},
    {"caption": "Misma regla, ahora en verde.", "files": [{"name": "ArquitecturaTest.java", "code": "slices()\n    .matching(\"co.reparto.pedidos.(*)..\")\n    .should().beFreeOfCycles();"}], "active": "ArquitecturaTest.java", "output": {"cmd": "./gradlew :pedidos-service:test --tests co.reparto.pedidos.ArquitecturaTest", "lines": ["ArquitecturaTest > sinCiclosEntrePaquetes PASSED", "BUILD SUCCESSFUL"]}},
  ],
};

export const MS15_REGLAS: LiveCodeConfig = {
  title: "ArchUnit: provocar una infracción",
  steps: [
    {"caption": "La regla: un controlador no usa repositorios.", "files": [{"name": "ArquitecturaTest.java", "code": "noClasses()\n  .that().areAnnotatedWith(RestController.class)\n  .should().dependOnClassesThat()\n  .areAssignableTo(Repository.class);"}], "active": "ArquitecturaTest.java", "output": {"cmd": "./gradlew :pedidos-service:test --tests co.reparto.pedidos.ArquitecturaTest", "lines": ["controladoresSinRepositorios PASSED", "BUILD SUCCESSFUL"]}},
    {"caption": "Un campo sin usar ya rompe la regla.", "files": [{"name": "PedidoController.java", "code": "private final PedidoSagaOrquestador saga;\nprivate co.reparto.pedidos\n        .pedido.PedidoRepository atajo;"}], "active": "PedidoController.java", "output": {"cmd": "./gradlew :pedidos-service:test --tests co.reparto.pedidos.ArquitecturaTest", "lines": ["controladoresSinRepositorios FAILED", "Field <...PedidoController.atajo> has type <...PedidoRepository>", "BUILD FAILED"]}},
    {"caption": "Al borrarlo vuelve a verde.", "files": [{"name": "PedidoController.java", "code": "private final PedidoSagaOrquestador saga;"}], "active": "PedidoController.java", "output": {"cmd": "./gradlew :pedidos-service:test --tests co.reparto.pedidos.ArquitecturaTest", "lines": ["controladoresSinRepositorios PASSED", "BUILD SUCCESSFUL"]}},
  ],
};

export const MS15_CI: LiveCodeConfig = {
  title: "ArchUnit en CI",
  steps: [
    {"caption": "El CI ejecuta el mismo comando que tú.", "files": [{"name": "arquitectura.yml", "code": "name: arquitectura\non: [push, pull_request]\n\njobs:\n  arquitectura:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v7\n      - uses: actions/setup-java@v6\n        with:\n          distribution: temurin\n          java-version: '25'\n          cache: gradle\n      # Sin bases de datos ni Kafka: estas pruebas solo leen clases compiladas\n      - run: ./gradlew :pedidos-service:test --tests co.reparto.pedidos.ArquitecturaTest"}], "active": "arquitectura.yml", "output": {"cmd": "./gradlew :pedidos-service:test --tests co.reparto.pedidos.ArquitecturaTest > /dev/null 2>&1; echo \"código $?\"", "lines": ["código 0"]}},
    {"caption": "Con una infracción, el código cambia y el trabajo falla.", "files": [{"name": "PedidoController.java", "code": "private co.reparto.pedidos\n        .pedido.PedidoRepository atajo;"}], "active": "PedidoController.java", "output": {"cmd": "./gradlew :pedidos-service:test --tests co.reparto.pedidos.ArquitecturaTest > /dev/null 2>&1; echo \"código $?\"", "lines": ["código 1"]}},
  ],
};

export const MS15_ERROR: LiveCodeConfig = {
  title: "ArchUnit: no revisó ninguna clase",
  steps: [
    {"caption": "Falta una letra en el paquete.", "files": [{"name": "ArquitecturaTest.java", "code": "@AnalyzeClasses(packages = \"co.reparto.pedido\")"}], "active": "ArquitecturaTest.java", "output": {"cmd": "./gradlew :pedidos-service:test --tests co.reparto.pedidos.ArquitecturaTest", "lines": ["... failed to check any classes ...", "BUILD FAILED"]}},
    {"caption": "Con la 1.4.0 y Java 25 pasa lo mismo.", "files": [{"name": "build.gradle.kts", "code": "testImplementation(\n  \"com.tngtech.archunit:archunit-junit5:1.4.0\")"}], "active": "build.gradle.kts", "output": {"cmd": "./gradlew :pedidos-service:test --tests co.reparto.pedidos.ArquitecturaTest", "lines": ["Unsupported class file major version 69", "... failed to check any classes ...", "BUILD FAILED"]}},
    {"caption": "Paquete correcto y versión actual.", "files": [{"name": "build.gradle.kts", "code": "testImplementation(\n  \"com.tngtech.archunit:archunit-junit5:1.5.1\")"}], "active": "build.gradle.kts", "output": {"cmd": "./gradlew :pedidos-service:test --tests co.reparto.pedidos.ArquitecturaTest", "lines": ["3 pruebas PASSED", "BUILD SUCCESSFUL"]}},
  ],
};
