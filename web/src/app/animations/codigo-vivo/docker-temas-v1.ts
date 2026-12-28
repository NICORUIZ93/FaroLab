import { LiveCodeConfig } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

export const DKX_DLESS: LiveCodeConfig = {
  "title": "Solo lo necesario",
  "steps": [
    {
      "caption": "Dos etapas: compilar y correr.",
      "files": [
        {
          "name": "Dockerfile",
          "code": "FROM gcr.io/distroless/java25-debian13:nonroot\nCOPY --from=compila /app/Hola.class /app/"
        }
      ],
      "active": "Dockerfile",
      "output": {
        "cmd": "docker run --rm tienda-mini",
        "lines": [
          "hola desde distroless, usuario nonroot"
        ]
      }
    },
    {
      "caption": "No hay shell que atacar.",
      "files": [
        {
          "name": "Dockerfile",
          "code": "ENTRYPOINT [\"java\", \"-cp\", \"/app\", \"Hola\"]"
        }
      ],
      "active": "Dockerfile",
      "output": {
        "cmd": "docker run --rm --entrypoint sh tienda-mini",
        "lines": [
          "exec: \"sh\": executable file not found in $PATH"
        ]
      }
    }
  ]
};

export const DKX_TC: LiveCodeConfig = {
  "title": "Una base de usar y tirar",
  "steps": [
    {
      "caption": "El contenedor nace en la prueba.",
      "files": [
        {
          "name": "db.test.js",
          "code": "contenedor = await new PostgreSqlContainer('postgres:18-alpine').start();"
        }
      ],
      "active": "db.test.js",
      "output": {
        "cmd": "node --test",
        "lines": [
          "# pass 1"
        ]
      }
    },
    {
      "caption": "Se prueba una regla real de la base.",
      "files": [
        {
          "name": "db.test.js",
          "code": "await assert.rejects(cliente.query(\"INSERT ...\"), /duplicate key/);"
        }
      ],
      "active": "db.test.js",
      "output": {
        "cmd": "node --test",
        "lines": [
          "# tests 1",
          "# pass 1"
        ]
      }
    }
  ]
};

export const DKX_SWARM: LiveCodeConfig = {
  "title": "El servicio se mantiene solo",
  "steps": [
    {
      "caption": "Tres réplicas declaradas.",
      "files": [
        {
          "name": "stack.yaml",
          "code": "deploy:\n  replicas: 3\n  update_config: { order: start-first, failure_action: pause }"
        }
      ],
      "active": "stack.yaml",
      "output": {
        "cmd": "docker service ls",
        "lines": [
          "tienda_web 3/3"
        ]
      }
    },
    {
      "caption": "Una imagen mala no tumba el servicio.",
      "files": [
        {
          "name": "stack.yaml",
          "code": "docker service update --image nginx:no-existe tienda_web"
        }
      ],
      "active": "stack.yaml",
      "output": {
        "cmd": "docker service ps tienda_web",
        "lines": [
          "nginx:no-existe  Rejected",
          "nginx:1.30-alpine  Running"
        ]
      }
    }
  ]
};

export const DKX_DEVC: LiveCodeConfig = {
  "title": "El mismo entorno para todos",
  "steps": [
    {
      "caption": "El entorno queda escrito.",
      "files": [
        {
          "name": "devcontainer.json",
          "code": "\"image\": \"node:26-alpine\",\n\"containerEnv\": { \"APP_ENV\": \"desarrollo\" }"
        }
      ],
      "active": "devcontainer.json",
      "output": {
        "cmd": "devcontainer up",
        "lines": [
          "\"outcome\":\"success\""
        ]
      }
    },
    {
      "caption": "Los comandos corren dentro.",
      "files": [
        {
          "name": "devcontainer.json",
          "code": "\"postCreateCommand\": \"npm --version\""
        }
      ],
      "active": "devcontainer.json",
      "output": {
        "cmd": "devcontainer exec ... node --version",
        "lines": [
          "v26.15.1",
          "desarrollo"
        ]
      }
    }
  ]
};

export const DKX_POD: LiveCodeConfig = {
  "title": "Un grupo, una red",
  "steps": [
    {
      "caption": "El puerto es del pod.",
      "files": [
        {
          "name": "crear.sh",
          "code": "podman pod create --name tienda -p 8089:80\npodman run -d --pod tienda nginx"
        }
      ],
      "active": "crear.sh",
      "output": {
        "cmd": "curl http://127.0.0.1:8089",
        "lines": [
          "200"
        ]
      }
    },
    {
      "caption": "De pod a YAML de Kubernetes.",
      "files": [
        {
          "name": "exportar.sh",
          "code": "podman generate kube tienda"
        }
      ],
      "active": "exportar.sh",
      "output": {
        "cmd": "podman generate kube tienda",
        "lines": [
          "kind: Pod",
          "image: docker.io/library/nginx:1.30-alpine"
        ]
      }
    }
  ]
};
