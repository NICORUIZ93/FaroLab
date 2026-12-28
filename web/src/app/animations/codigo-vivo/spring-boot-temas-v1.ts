import { LiveCodeConfig } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

export const SBX_VERSION: LiveCodeConfig = {
  "title": "Una ruta, dos contratos",
  "steps": [
    {
      "caption": "Cada método declara su versión.",
      "files": [
        {
          "name": "ProductoController.java",
          "code": "@GetMapping(path = \"/productos/1\", version = \"1\")\n...\n@GetMapping(path = \"/productos/1\", version = \"2\")"
        }
      ],
      "active": "ProductoController.java",
      "output": {
        "cmd": "./gradlew test",
        "lines": [
          "VersionTest > cadaVersionRespondeSuContrato() PASSED",
          "BUILD SUCCESSFUL"
        ]
      }
    },
    {
      "caption": "La cabecera elige.",
      "files": [
        {
          "name": "application.properties",
          "code": "spring.mvc.apiversion.use.header=X-API-Version\nspring.mvc.apiversion.default=1"
        }
      ],
      "active": "application.properties",
      "output": {
        "cmd": "./gradlew test",
        "lines": [
          "VersionTest > cadaVersionRespondeSuContrato() PASSED"
        ]
      }
    }
  ]
};

export const SBX_QUARTZ: LiveCodeConfig = {
  "title": "Qué, con qué y cuándo",
  "steps": [
    {
      "caption": "La tarea y sus datos.",
      "files": [
        {
          "name": "Tareas.java",
          "code": "JobBuilder.newJob(Resumen.class).usingJobData(\"sede\", \"Bosa\")"
        }
      ],
      "active": "Tareas.java",
      "output": {
        "cmd": "./gradlew bootRun",
        "lines": [
          "resumen de Bosa #1"
        ]
      }
    },
    {
      "caption": "El disparador decide cuándo.",
      "files": [
        {
          "name": "Tareas.java",
          "code": "CronScheduleBuilder.cronSchedule(\"* * * * * ?\")"
        }
      ],
      "active": "Tareas.java",
      "output": {
        "cmd": "./gradlew bootRun",
        "lines": [
          "resumen de Bosa #2",
          "resumen de Bosa #3"
        ]
      }
    }
  ]
};

export const SBX_TENANT: LiveCodeConfig = {
  "title": "Cada empresa, sus filas",
  "steps": [
    {
      "caption": "El filtro fija la empresa.",
      "files": [
        {
          "name": "Empresa.java",
          "code": "ScopedValue.where(ACTUAL, empresa).call(...)"
        }
      ],
      "active": "Empresa.java",
      "output": {
        "cmd": "./gradlew test",
        "lines": [
          "AislamientoTest > cadaEmpresaVeSoloLoSuyo() PASSED",
          "BUILD SUCCESSFUL"
        ]
      }
    },
    {
      "caption": "Toda consulta la usa.",
      "files": [
        {
          "name": "PedidoController.java",
          "code": "SELECT detalle FROM pedido WHERE empresa = ?"
        }
      ],
      "active": "PedidoController.java",
      "output": {
        "cmd": "./gradlew test",
        "lines": [
          "AislamientoTest > cadaEmpresaVeSoloLoSuyo() PASSED",
          "BUILD SUCCESSFUL"
        ]
      }
    }
  ]
};

export const SBX_MONGO: LiveCodeConfig = {
  "title": "Documentos y repositorios",
  "steps": [
    {
      "caption": "Cada documento con sus atributos.",
      "files": [
        {
          "name": "ProductosTest.java",
          "code": "new Producto(null, \"Caja\", 1200, Map.of(\"talla\", \"M\"))"
        }
      ],
      "active": "ProductosTest.java",
      "output": {
        "cmd": "./gradlew test",
        "lines": [
          "ProductosTest > guardaYConsulta() PASSED",
          "BUILD SUCCESSFUL"
        ]
      }
    },
    {
      "caption": "El nombre del método es la consulta.",
      "files": [
        {
          "name": "Productos.java",
          "code": "findByPrecioLessThanOrderByPrecio(int tope)"
        }
      ],
      "active": "Productos.java",
      "output": {
        "cmd": "./gradlew test",
        "lines": [
          "ProductosTest > guardaYConsulta() PASSED",
          "BUILD SUCCESSFUL"
        ]
      }
    }
  ]
};

export const SBX_ELASTIC: LiveCodeConfig = {
  "title": "Buscar por la raíz",
  "steps": [
    {
      "caption": "El campo declara su analizador.",
      "files": [
        {
          "name": "Articulos.java",
          "code": "@Field(type = FieldType.Text, analyzer = \"spanish\") String texto"
        }
      ],
      "active": "Articulos.java",
      "output": {
        "cmd": "./gradlew test",
        "lines": [
          "BusquedaTest > encuentraOtraFormaDeLaPalabra() PASSED",
          "BUILD SUCCESSFUL"
        ]
      }
    },
    {
      "caption": "Otra forma de la palabra coincide.",
      "files": [
        {
          "name": "BusquedaTest.java",
          "code": "articulos.findByTexto(\"reforzado\")"
        }
      ],
      "active": "BusquedaTest.java",
      "output": {
        "cmd": "./gradlew test",
        "lines": [
          "BusquedaTest > encuentraOtraFormaDeLaPalabra() PASSED",
          "BUILD SUCCESSFUL"
        ]
      }
    }
  ]
};

export const SBX_OTEL: LiveCodeConfig = {
  "title": "Dónde se fue el tiempo",
  "steps": [
    {
      "caption": "Un tramo propio.",
      "files": [
        {
          "name": "PedidoController.java",
          "code": "Observation.createNotStarted(\"consultar-inventario\", registro).observe(...)"
        }
      ],
      "active": "PedidoController.java",
      "output": {
        "cmd": "curl localhost:8080/pedidos",
        "lines": [
          "3 pedidos"
        ]
      }
    },
    {
      "caption": "Se envía al colector.",
      "files": [
        {
          "name": "application.properties",
          "code": "management.opentelemetry.tracing.export.otlp.endpoint=http://localhost:4318/v1/traces"
        }
      ],
      "active": "application.properties",
      "output": {
        "cmd": "curl localhost:16686/api/traces",
        "lines": [
          "http get /pedidos",
          "consultar-inventario"
        ]
      }
    }
  ]
};

export const SBX_AI: LiveCodeConfig = {
  "title": "Del código al modelo",
  "steps": [
    {
      "caption": "El rol y la pregunta.",
      "files": [
        {
          "name": "AsistenteController.java",
          "code": "chat.prompt().user(q).call().content()"
        }
      ],
      "active": "AsistenteController.java",
      "output": {
        "cmd": "./gradlew test",
        "lines": [
          "AsistenteTest > enviaElRolYLaPregunta() PASSED",
          "BUILD SUCCESSFUL"
        ]
      }
    },
    {
      "caption": "El modelo falso responde.",
      "files": [
        {
          "name": "AsistenteTest.java",
          "code": "falso.createContext(\"/api/chat\", ...)"
        }
      ],
      "active": "AsistenteTest.java",
      "output": {
        "cmd": "./gradlew test",
        "lines": [
          "AsistenteTest > enviaElRolYLaPregunta() PASSED",
          "BUILD SUCCESSFUL"
        ]
      }
    }
  ]
};

export const SBX_NATIVE: LiveCodeConfig = {
  "title": "Arrancar en centésimas",
  "steps": [
    {
      "caption": "AOT prepara el jar.",
      "files": [
        {
          "name": "build.gradle.kts",
          "code": "id(\"org.graalvm.buildtools.native\") version \"1.1.21\""
        }
      ],
      "active": "build.gradle.kts",
      "output": {
        "cmd": "./gradlew bootJar",
        "lines": [
          "build/libs/extra.jar"
        ]
      }
    },
    {
      "caption": "Se compila y arranca.",
      "files": [
        {
          "name": "Dockerfile",
          "code": "native-image -o /app/tienda -cp ... demo.App"
        }
      ],
      "active": "Dockerfile",
      "output": {
        "cmd": "docker run",
        "lines": [
          "Finished generating 'tienda'",
          "Started App in 0.074 seconds"
        ]
      }
    }
  ]
};
