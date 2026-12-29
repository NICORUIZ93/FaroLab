import { LiveCodeConfig } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

export const MSX_GRPC: LiveCodeConfig = {
  "title": "Del .proto a la llamada",
  "steps": [
    {
      "caption": "El contrato genera el código.",
      "files": [
        {
          "name": "conductores.proto",
          "code": "service Conductores {\n  rpc Buscar (BuscarRequest) returns (Conductor);\n}"
        }
      ],
      "active": "conductores.proto",
      "output": {
        "cmd": "./gradlew test",
        "lines": [
          "BUILD SUCCESSFUL"
        ]
      }
    },
    {
      "caption": "El error también es parte.",
      "files": [
        {
          "name": "ConductoresServicio.java",
          "code": "salida.onError(Status.NOT_FOUND.withDescription(\"no existe\").asRuntimeException());"
        }
      ],
      "active": "ConductoresServicio.java",
      "output": {
        "cmd": "./gradlew test",
        "lines": [
          "GrpcTest > respondeYAvisaCuandoNoExiste() PASSED"
        ]
      }
    }
  ]
};

export const MSX_PACT: LiveCodeConfig = {
  "title": "Un acuerdo que se comprueba",
  "steps": [
    {
      "caption": "El consumidor pide lo que usa.",
      "files": [
        {
          "name": "ConsumidorTest.java",
          "code": ".body(new PactDslJsonBody().integerType(\"id\", 7).stringType(\"nombre\", \"Lucía\"))"
        }
      ],
      "active": "ConsumidorTest.java",
      "output": {
        "cmd": "./gradlew test",
        "lines": [
          "ConsumidorTest > pedidosLeeElNombre(MockServer) PASSED"
        ]
      }
    },
    {
      "caption": "El proveedor debe cumplirlo.",
      "files": [
        {
          "name": "ProveedorTest.java",
          "code": "@Provider(\"conductores\")\n@PactFolder(\"build/pacts\")"
        }
      ],
      "active": "ProveedorTest.java",
      "output": {
        "cmd": "./gradlew test",
        "lines": [
          "ProveedorTest > cumple(PactVerificationContext) > pedidos - buscar un conductor PASSED"
        ]
      }
    }
  ]
};

export const MSX_SCHEMA: LiveCodeConfig = {
  "title": "El contrato de los eventos",
  "steps": [
    {
      "caption": "Agregar con valor por defecto.",
      "files": [
        {
          "name": "v2.json",
          "code": "{\"name\":\"nota\",\"type\":\"string\",\"default\":\"\"}"
        }
      ],
      "active": "v2.json",
      "output": {
        "cmd": "curl -X POST .../versions -d @v2.json",
        "lines": [
          "{\"id\":2}"
        ]
      }
    },
    {
      "caption": "Obligatorio y nuevo: rechazado.",
      "files": [
        {
          "name": "v3.json",
          "code": "{\"name\":\"total\",\"type\":\"long\"}"
        }
      ],
      "active": "v3.json",
      "output": {
        "cmd": "curl -X POST .../versions -d @v3.json",
        "lines": [
          "{\"error_code\":409,...incompatible"
        ]
      }
    }
  ]
};

export const MSX_FLAGS: LiveCodeConfig = {
  "title": "El interruptor",
  "steps": [
    {
      "caption": "La regla vive fuera del código.",
      "files": [
        {
          "name": "flags.json",
          "code": "\"targeting\": {\n  \"if\": [ { \"==\": [ { \"var\": \"ciudad\" }, \"Bogota\" ] }, \"si\", \"no\" ]\n}"
        }
      ],
      "active": "flags.json",
      "output": {
        "cmd": "preguntar Bogota",
        "lines": [
          "\"value\":true"
        ]
      }
    },
    {
      "caption": "Se apaga en caliente.",
      "files": [
        {
          "name": "flags.json",
          "code": "\"state\": \"DISABLED\""
        }
      ],
      "active": "flags.json",
      "output": {
        "cmd": "preguntar Bogota",
        "lines": [
          "\"reason\":\"DISABLED\""
        ]
      }
    }
  ]
};

export const MSX_CANARY: LiveCodeConfig = {
  "title": "Repartir y cambiar",
  "steps": [
    {
      "caption": "Canary: 1 de cada 10.",
      "files": [
        {
          "name": "default.conf",
          "code": "server azul:5678 weight=9;\nserver verde:5678 weight=1;"
        }
      ],
      "active": "default.conf",
      "output": {
        "cmd": "contar",
        "lines": [
          "     90 v1",
          "     10 v2"
        ]
      }
    },
    {
      "caption": "Cambio total en un reload.",
      "files": [
        {
          "name": "default.conf",
          "code": "server azul:5678 down;"
        }
      ],
      "active": "default.conf",
      "output": {
        "cmd": "nginx -s reload",
        "lines": [
          "    100 v2"
        ]
      }
    }
  ]
};

export const MSX_K8S: LiveCodeConfig = {
  "title": "Copias que se cuidan solas",
  "steps": [
    {
      "caption": "El nombre es la dirección.",
      "files": [
        {
          "name": "conductores.yaml",
          "code": "kind: Service\nmetadata: { name: conductores }"
        }
      ],
      "active": "conductores.yaml",
      "output": {
        "cmd": "wget -qO- http://conductores/conductores/7",
        "lines": [
          "Lucía de Bosa"
        ]
      }
    },
    {
      "caption": "Sin estar listo, no entra.",
      "files": [
        {
          "name": "conductores.yaml",
          "code": "readinessProbe: { httpGet: { path: /actuator/health/readiness, port: 8080 } }"
        }
      ],
      "active": "conductores.yaml",
      "output": {
        "cmd": "kubectl rollout status deploy/conductores",
        "lines": [
          "deployment \"conductores\" successfully rolled out"
        ]
      }
    }
  ]
};
