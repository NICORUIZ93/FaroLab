import { LiveCodeConfig } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

export const CLX_DISCOS: LiveCodeConfig = {
  "title": "Un disco, una zona",
  "steps": [
    {
      "caption": "El disco se conecta en su zona.",
      "files": [
        {
          "name": "discos.sh",
          "code": "aws ec2 attach-volume --volume-id $V --instance-id $I --device /dev/sdf"
        }
      ],
      "active": "discos.sh",
      "output": {
        "cmd": "aws ec2 attach-volume",
        "lines": [
          "attaching"
        ]
      }
    },
    {
      "caption": "La instantánea lo lleva a otra.",
      "files": [
        {
          "name": "discos.sh",
          "code": "aws ec2 create-volume --availability-zone us-east-1b --snapshot-id $S"
        }
      ],
      "active": "discos.sh",
      "output": {
        "cmd": "aws ec2 create-volume ...",
        "lines": [
          "us-east-1b"
        ]
      }
    }
  ]
};

export const CLX_SPOT: LiveCodeConfig = {
  "title": "Barato pero interrumpible",
  "steps": [
    {
      "caption": "Se pide con una opción.",
      "files": [
        {
          "name": "spot.sh",
          "code": "--instance-market-options MarketType=spot"
        }
      ],
      "active": "spot.sh",
      "output": {
        "cmd": "aws ec2 run-instances ... MarketType=spot",
        "lines": [
          "spot\trunning"
        ]
      }
    },
    {
      "caption": "El precio varía por zona.",
      "files": [
        {
          "name": "precio.sh",
          "code": "aws ec2 describe-spot-price-history --instance-types t3.micro"
        }
      ],
      "active": "precio.sh",
      "output": {
        "cmd": "aws ec2 describe-spot-price-history",
        "lines": [
          "t3.micro\tus-east-1a"
        ]
      }
    }
  ]
};

export const CLX_ORG: LiveCodeConfig = {
  "title": "El techo de permisos",
  "steps": [
    {
      "caption": "Primero se habilita el tipo.",
      "files": [
        {
          "name": "org.sh",
          "code": "aws organizations enable-policy-type --root-id $ROOT --policy-type SERVICE_CONTROL_POLICY"
        }
      ],
      "active": "org.sh",
      "output": {
        "cmd": "aws organizations enable-policy-type",
        "lines": [
          "ENABLED"
        ]
      }
    },
    {
      "caption": "La SCP cuelga de la OU.",
      "files": [
        {
          "name": "scp.json",
          "code": "{\"Effect\":\"Deny\",\"Action\":\"s3:DeleteBucket\",\"Resource\":\"*\"}"
        }
      ],
      "active": "scp.json",
      "output": {
        "cmd": "aws organizations list-policies-for-target",
        "lines": [
          "FullAWSAccess"
        ]
      }
    }
  ]
};

export const CLX_TGW: LiveCodeConfig = {
  "title": "Un centro, muchas redes",
  "steps": [
    {
      "caption": "La red se cuelga del concentrador.",
      "files": [
        {
          "name": "redes.sh",
          "code": "aws ec2 create-transit-gateway-vpc-attachment --transit-gateway-id $T --vpc-id $VPC"
        }
      ],
      "active": "redes.sh",
      "output": {
        "cmd": "aws ec2 create-transit-gateway-vpc-attachment",
        "lines": [
          "available"
        ]
      }
    },
    {
      "caption": "La ruta dirige el tráfico.",
      "files": [
        {
          "name": "redes.sh",
          "code": "--destination-cidr-block 10.2.0.0/16 --transit-gateway-id $T"
        }
      ],
      "active": "redes.sh",
      "output": {
        "cmd": "aws ec2 describe-route-tables",
        "lines": [
          "10.1.0.0/16\tactive",
          "10.2.0.0/16\tactive"
        ]
      }
    }
  ]
};

export const CLX_TERRAFORM: LiveCodeConfig = {
  "title": "El estado deseado, por escrito",
  "steps": [
    {
      "caption": "Declara y aplica.",
      "files": [
        {
          "name": "main.tf",
          "code": "resource \"aws_sqs_queue\" \"pedidos\" {\n  name = \"aurora-pedidos\"\n  visibility_timeout_seconds = 30\n}"
        }
      ],
      "active": "main.tf",
      "output": {
        "cmd": "terraform apply",
        "lines": [
          "Apply complete! Resources: 2 added, 0 changed, 0 destroyed."
        ]
      }
    },
    {
      "caption": "El plan delata el cambio a mano.",
      "files": [
        {
          "name": "main.tf",
          "code": "visibility_timeout_seconds = 30"
        }
      ],
      "active": "main.tf",
      "output": {
        "cmd": "terraform plan",
        "lines": [
          "~ visibility_timeout_seconds        = 90 -> 30",
          "Plan: 0 to add, 1 to change, 0 to destroy."
        ]
      }
    }
  ]
};

export const CLX_CDK: LiveCodeConfig = {
  "title": "Código que genera plantillas",
  "steps": [
    {
      "caption": "Un bucle crea dos colas.",
      "files": [
        {
          "name": "app.js",
          "code": "for (const nombre of ['pedidos', 'correos']) {\n  new sqs.Queue(stack, nombre, { queueName: `cdk-${nombre}` });\n}"
        }
      ],
      "active": "app.js",
      "output": {
        "cmd": "cdk synth",
        "lines": [
          "QueueName: cdk-pedidos",
          "QueueName: cdk-correos"
        ]
      }
    },
    {
      "caption": "Se despliega como CloudFormation.",
      "files": [
        {
          "name": "app.js",
          "code": "const app = new App();"
        }
      ],
      "active": "app.js",
      "output": {
        "cmd": "cdk deploy",
        "lines": [
          "ColasAurora.urlpedidos = http://localhost:4566/000000000000/cdk-pedidos"
        ]
      }
    }
  ]
};

export const CLX_XRAY: LiveCodeConfig = {
  "title": "Dónde se fue el tiempo",
  "steps": [
    {
      "caption": "Un segmento con inicio y fin.",
      "files": [
        {
          "name": "traza.sh",
          "code": "{\"name\":\"api\",\"trace_id\":\"1-...\",\"start_time\":T,\"end_time\":T+1}"
        }
      ],
      "active": "traza.sh",
      "output": {
        "cmd": "aws xray get-trace-summaries",
        "lines": [
          "1.0"
        ]
      }
    },
    {
      "caption": "El mapa sale de las trazas.",
      "files": [
        {
          "name": "traza.sh",
          "code": "\"name\":\"api\""
        }
      ],
      "active": "traza.sh",
      "output": {
        "cmd": "aws xray get-service-graph",
        "lines": [
          "api"
        ]
      }
    }
  ]
};

export const CLX_WA: LiveCodeConfig = {
  "title": "Revisar, corregir, repetir",
  "steps": [
    {
      "caption": "Cada pregunta, una comprobación.",
      "files": [
        {
          "name": "revisar.sh",
          "code": "V=$(aws s3api get-bucket-versioning --bucket \"$1\" --query Status --output text)"
        }
      ],
      "active": "revisar.sh",
      "output": {
        "cmd": "bash revisar.sh",
        "lines": [
          "RIESGO versionado: revision-aurora"
        ]
      }
    },
    {
      "caption": "Se corrige y se repite.",
      "files": [
        {
          "name": "revisar.sh",
          "code": "aws s3api put-bucket-versioning --versioning-configuration Status=Enabled"
        }
      ],
      "active": "revisar.sh",
      "output": {
        "cmd": "bash revisar.sh",
        "lines": [
          "OK versionado: revision-aurora",
          "RIESGO sin cola de muertos: revision-cobros"
        ]
      }
    }
  ]
};
