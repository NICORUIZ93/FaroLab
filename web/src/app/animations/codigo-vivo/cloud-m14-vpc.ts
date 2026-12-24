import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CL14_VPC_SUBREDES: LiveCodeConfig = {
  title: 'Pública o privada: lo decide la tabla de rutas',
  steps: [
    {
      caption: 'Mirar MapPublicIpOnLaunch engaña: las cuatro dicen lo mismo, aunque dos salen a internet.',
      files: [f('terminal', 'aws ec2 describe-subnets \\', '  --query \'Subnets[].MapPublicIpOnLaunch\'')],
      active: 'terminal',
      output: { cmd: 'casilla de cada subred', lines: ['False False False False'] },
    },
    {
      caption: 'Lo que cuenta es la ruta 0.0.0.0/0 hacia un Internet Gateway.',
      files: [f('crear_red.sh', 'aws ec2 create-route --route-table-id "$rutas" \\', '  --destination-cidr-block 0.0.0.0/0 --gateway-id "$puerta"', 'aws ec2 associate-route-table \\', '  --route-table-id "$rutas" --subnet-id "$pub1"')],
      active: 'crear_red.sh',
      output: { cmd: 'python3 publicas.py $vpc', lines: ['publica-a  PÚBLICA', 'privada-a  privada'] },
    },
  ],
};

export const CL14_VPC_SG: LiveCodeConfig = {
  title: 'Grupos de seguridad: las reglas se suman',
  steps: [
    {
      caption: 'Cadena correcta: la base solo acepta al grupo de la API, no a direcciones IP.',
      files: [f('crear_grupos.sh', 'aws ec2 authorize-security-group-ingress \\', '  --group-id "$sg_base" --protocol tcp \\', '  --port 5432 --source-group "$sg_api"')],
      active: 'crear_grupos.sh',
      output: { cmd: 'python3 quien_entra.py $vpc', lines: ['base  <- grupo api, puerto 5432', 'revisión aprobada'] },
    },
    {
      caption: 'Alguien la abre «un momento». La regla buena sigue ahí y ya no sirve de nada.',
      files: [f('terminal', 'aws ec2 authorize-security-group-ingress \\', '  --group-id $sg_base --protocol tcp \\', '  --port 5432 --cidr 0.0.0.0/0')],
      active: 'terminal',
      output: { cmd: 'python3 quien_entra.py $vpc', lines: ['base  <- 0.0.0.0/0, puerto 5432', '   PELIGRO: abierto a todo internet', 'revisión rechazada'] },
    },
  ],
};

export const CL14_ALB: LiveCodeConfig = {
  title: 'ALB: salud, reparto y canario',
  steps: [
    {
      caption: 'Dos copias sanas detrás del balanceador: el tráfico se reparte por turnos.',
      files: [f('terminal', 'bash contar.sh 8080 20')],
      active: 'terminal',
      output: { cmd: 'reparto', lines: ['healthy healthy', 'web1=10 web2=10'] },
    },
    {
      caption: 'Una copia se cae: la comprobación de salud la saca y ninguna petición falla.',
      files: [f('terminal', 'docker stop web2')],
      active: 'terminal',
      output: { cmd: 'reparto cuando la saca', lines: ['healthy unhealthy', 'web1=20'] },
    },
    {
      caption: 'Lanzamiento canario: una parte pequeña del tráfico prueba la versión nueva.',
      files: [f('terminal', '"TargetGroups": [', '  { "TargetGroupArn": "$estable", "Weight": 90 },', '  { "TargetGroupArn": "$canario", "Weight": 10 }', ']')],
      active: 'terminal',
      output: { cmd: '200 peticiones', lines: ['la versión nueva recibió cerca del 10 %'] },
    },
  ],
};

export const CL14_NLB: LiveCodeConfig = {
  title: 'Capa 7 contra capa 4',
  steps: [
    {
      caption: 'El ALB abre la petición: puede agregar los datos del cliente y decidir por ruta.',
      files: [f('terminal', 'aws elbv2 create-load-balancer --type application …')],
      active: 'terminal',
      output: { cmd: 'cabeceras que recibe la aplicación', lines: ['ALB: 3 cabeceras del cliente original'] },
    },
    {
      caption: 'El NLB reenvía la conexión sin abrirla: sirve para cualquier protocolo TCP, sin rutas ni cabeceras.',
      files: [f('terminal', 'aws elbv2 create-load-balancer --type network …')],
      active: 'terminal',
      output: { cmd: 'cabeceras que recibe la aplicación', lines: ['NLB: 0 cabeceras del cliente original'] },
    },
  ],
};
