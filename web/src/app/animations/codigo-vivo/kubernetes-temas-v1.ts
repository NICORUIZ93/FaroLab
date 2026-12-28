import { LiveCodeConfig } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

export const K8X_VPA: LiveCodeConfig = {
  "title": "Medir antes de adivinar",
  "steps": [
    {
      "caption": "Pide poco y consume mucho.",
      "files": [
        {
          "name": "vpa.yaml",
          "code": "resources:\n  requests: { cpu: 10m, memory: 16Mi }"
        }
      ],
      "active": "vpa.yaml",
      "output": {
        "cmd": "kubectl apply -f vpa.yaml",
        "lines": [
          "verticalpodautoscaler.autoscaling.k8s.io/calculo created"
        ]
      }
    },
    {
      "caption": "El VPA recomienda lo real.",
      "files": [
        {
          "name": "vpa.yaml",
          "code": "updatePolicy: { updateMode: \"Off\" }"
        }
      ],
      "active": "vpa.yaml",
      "output": {
        "cmd": "kubectl get vpa calculo",
        "lines": [
          "calculo   Off   247m   100Mi   True"
        ]
      }
    }
  ]
};

export const K8X_KEDA: LiveCodeConfig = {
  "title": "Trabajo pendiente, no CPU",
  "steps": [
    {
      "caption": "La cola manda.",
      "files": [
        {
          "name": "escala.yaml",
          "code": "triggers:\n  - type: redis\n    metadata: { listName: pedidos, listLength: \"5\" }"
        }
      ],
      "active": "escala.yaml",
      "output": {
        "cmd": "redis-cli rpush pedidos 1 2 ... 30",
        "lines": [
          "(integer) 30"
        ]
      }
    },
    {
      "caption": "Sube a 5 y vuelve a 0.",
      "files": [
        {
          "name": "escala.yaml",
          "code": "minReplicaCount: 0\nmaxReplicaCount: 5"
        }
      ],
      "active": "escala.yaml",
      "output": {
        "cmd": "kubectl get deploy trabajador",
        "lines": [
          "trabajador   5/5"
        ]
      }
    }
  ]
};

export const K8X_NODOS: LiveCodeConfig = {
  "title": "La señal del autoescalado",
  "steps": [
    {
      "caption": "Pide más de lo que hay.",
      "files": [
        {
          "name": "grande.yaml",
          "code": "resources: { requests: { cpu: \"100\" } }"
        }
      ],
      "active": "grande.yaml",
      "output": {
        "cmd": "kubectl get pod enorme",
        "lines": [
          "enorme   0/1   Pending"
        ]
      }
    },
    {
      "caption": "El evento explica por qué.",
      "files": [
        {
          "name": "grande.yaml",
          "code": "image: alpine:3.25"
        }
      ],
      "active": "grande.yaml",
      "output": {
        "cmd": "kubectl describe pod enorme",
        "lines": [
          "1 Insufficient cpu"
        ]
      }
    }
  ]
};

export const K8X_LOKI: LiveCodeConfig = {
  "title": "Del Pod a una consulta",
  "steps": [
    {
      "caption": "Alloy descubre y envía.",
      "files": [
        {
          "name": "config.alloy",
          "code": "loki.source.kubernetes \"pods\" {\n  targets = discovery.relabel.pods.output\n}"
        }
      ],
      "active": "config.alloy",
      "output": {
        "cmd": "helm install alloy grafana/alloy -n logs -f alloy.yaml",
        "lines": [
          "STATUS: deployed"
        ]
      }
    },
    {
      "caption": "Se busca en todos a la vez.",
      "files": [
        {
          "name": "consulta.logql",
          "code": "{app=\"tienda\"} |= \"ERROR\""
        }
      ],
      "active": "consulta.logql",
      "output": {
        "cmd": "curl .../query_range",
        "lines": [
          "\"ERROR sin stock\\n\""
        ]
      }
    }
  ]
};

export const K8X_MESH: LiveCodeConfig = {
  "title": "Cifrado sin tocar el código",
  "steps": [
    {
      "caption": "El proxy se inyecta solo.",
      "files": [
        {
          "name": "malla.yaml",
          "code": "annotations:\n  linkerd.io/inject: enabled"
        }
      ],
      "active": "malla.yaml",
      "output": {
        "cmd": "kubectl -n tienda get pods",
        "lines": [
          "2/2     Running"
        ]
      }
    },
    {
      "caption": "Fuera de la malla no pasa.",
      "files": [
        {
          "name": "malla.yaml",
          "code": "config.linkerd.io/default-inbound-policy: all-authenticated"
        }
      ],
      "active": "malla.yaml",
      "output": {
        "cmd": "kubectl exec intruso -- wget -qO- http://web.tienda",
        "lines": [
          "HTTP/1.1 403 Forbidden"
        ]
      }
    }
  ]
};

export const K8X_VELERO: LiveCodeConfig = {
  "title": "Restaurar es la prueba",
  "steps": [
    {
      "caption": "La copia va a S3.",
      "files": [
        {
          "name": "backup.sh",
          "code": "velero backup create antes --include-namespaces tienda"
        }
      ],
      "active": "backup.sh",
      "output": {
        "cmd": "velero backup create antes --wait",
        "lines": [
          "Backup completed with status: Completed."
        ]
      }
    },
    {
      "caption": "Borrar y recuperar.",
      "files": [
        {
          "name": "restore.sh",
          "code": "velero restore create --from-backup antes"
        }
      ],
      "active": "restore.sh",
      "output": {
        "cmd": "kubectl -n tienda get configmap precios",
        "lines": [
          "12000"
        ]
      }
    }
  ]
};

export const K8X_KUBEADM: LiveCodeConfig = {
  "title": "El orden de una actualización",
  "steps": [
    {
      "caption": "Primero el plano de control.",
      "files": [
        {
          "name": "plano.sh",
          "code": "kubeadm upgrade plan\nkubeadm upgrade apply v1.35.x"
        }
      ],
      "active": "plano.sh",
      "output": {
        "cmd": "kubectl get nodes",
        "lines": []
      }
    },
    {
      "caption": "Luego cada nodo, vaciado.",
      "files": [
        {
          "name": "nodo.sh",
          "code": "kubectl drain nodo-1 --ignore-daemonsets\nkubeadm upgrade node"
        }
      ],
      "active": "nodo.sh",
      "output": {
        "cmd": "kubectl uncordon nodo-1",
        "lines": []
      }
    }
  ]
};
