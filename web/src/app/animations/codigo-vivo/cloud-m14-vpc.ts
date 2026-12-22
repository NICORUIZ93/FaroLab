import { LiveCodeConfig } from './codigo-vivo-model';

export const CL14_VPC_SUBREDES: LiveCodeConfig = {
  title: 'VPC: subred pública y subred privada',
  steps: [
    {
      caption: 'Error típico: poner la base de datos en una subred con salida directa a internet. Queda expuesta aunque tenga contraseña.',
      files: [{
        name: 'problema.txt',
        code: '# todo en una subred pública:\n#   [ API ]  [ Base de datos ]  <- ambas alcanzables desde internet\n# la base no debería ser accesible desde fuera, nunca',
      }],
      active: 'problema.txt',
      output: {
        cmd: 'escaneo desde internet',
        lines: ['✘ el puerto 5432 de la base responde desde fuera'],
      },
    },
    {
      caption: 'Solución: una VPC con dos subredes. Pública (con ruta a internet vía Internet Gateway) para lo que debe ser accesible; privada (sin ruta de entrada) para la base.',
      files: [{
        name: 'red.txt',
        code: 'VPC 10.0.0.0/16\n├─ subred pública  10.0.1.0/24  -> Internet Gateway (entra/sale)\n│    └─ API / balanceador\n└─ subred privada  10.0.2.0/24  -> sin ruta de entrada\n     └─ Base de datos (solo alcanzable desde la VPC)',
      }],
      active: 'red.txt',
      output: {
        cmd: 'aws ec2 describe-subnets --query "Subnets[].{id:SubnetId,public:MapPublicIpOnLaunch}"',
        lines: [
          '[',
          '  { "id": "subnet-pub", "public": true  },',
          '  { "id": "subnet-priv","public": false }',
          ']',
        ],
      },
    },
  ],
};

export const CL14_VPC_SG: LiveCodeConfig = {
  title: 'Grupos de seguridad: permitir solo lo necesario',
  steps: [
    {
      caption: 'Pregunta: ¿cómo evitas que CUALQUIER cosa dentro de la VPC hable con la base de datos? Estar en subred privada no basta por sí solo.',
      files: [{
        name: 'sg.txt',
        code: '# un grupo de seguridad es un firewall por recurso (stateful)\n# decide QUIÉN puede conectarse y a QUÉ puerto',
      }],
      active: 'sg.txt',
      output: {
        cmd: 'sin reglas afinadas',
        lines: ['cualquier recurso de la VPC podría tocar el 5432'],
      },
    },
    {
      caption: 'Solución: el grupo de la base solo acepta el puerto 5432 DESDE el grupo de la API. Ni siquiera otros recursos de la VPC entran.',
      files: [{
        name: 'sg-db.txt',
        code: 'Grupo "sg-db" (base de datos)\n  entrada: TCP 5432  desde  sg-api   # solo la API\n  (nada más)\nGrupo "sg-api" (API)\n  entrada: TCP 443   desde  0.0.0.0/0 # HTTPS público',
      }],
      active: 'sg-db.txt',
      output: {
        cmd: 'aws ec2 authorize-security-group-ingress ... --source-group sg-api --port 5432',
        lines: [
          'la API se conecta a la base: OK',
          'otro recurso de la VPC intenta el 5432: rechazado',
        ],
      },
    },
  ],
};
