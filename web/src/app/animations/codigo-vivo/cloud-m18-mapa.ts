import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CL18_CREAR_LEER_EFECTO: LiveCodeConfig = {
  title: 'Crear, volver a leer y buscar el efecto',
  steps: [
    {
      caption: 'Crear sin error solo dice que el comando es válido.',
      files: [f('terminal', 'aws cloudcontrol create-resource \\', '  --type-name AWS::S3::Bucket \\', '  --desired-state \'{"BucketName":"desde-cloud-control"}\'')],
      active: 'terminal',
      output: { cmd: 'operación', lines: ['CREATE'] },
    },
    {
      caption: 'La prueba de verdad es preguntarle a otro servicio.',
      files: [f('terminal', 'aws s3 ls')],
      active: 'terminal',
      output: { cmd: 'S3 también lo ve', lines: ['desde-cloud-control'] },
    },
  ],
};

export const CL18_CLOUDFRONT: LiveCodeConfig = {
  title: 'CloudFront delante de un bucket',
  steps: [
    {
      caption: 'La distribución apunta al bucket como origen.',
      files: [f('terminal', 'aws cloudfront create-distribution \\', '  --origin-domain-name aurora-portada.s3.amazonaws.com')],
      active: 'terminal',
      output: { cmd: 'curl -H "Host: $dominio" …/portada.txt', lines: ['portada de la tienda'] },
    },
    {
      caption: 'Un archivo que no existe sigue sin existir.',
      files: [f('terminal', 'curl … localhost:4566/no-esta.txt')],
      active: 'terminal',
      output: { cmd: 'código', lines: ['404'] },
    },
  ],
};

export const CL18_VECTORES: LiveCodeConfig = {
  title: 'Buscar por parecido',
  steps: [
    {
      caption: 'Cada cosa es una lista de números. Cerca significa parecido.',
      files: [f('vectores.json', '{ "key": "gato",  "float32": [1.0, 0.1] }', '{ "key": "carro", "float32": [0.0, 1.0] }')],
      active: 'vectores.json',
      output: { cmd: 'el más cercano', lines: ['moto: carro', 'gatito: gato'] },
    },
    {
      caption: 'El índice tiene una dimensión fija: tres números no caben donde van dos.',
      files: [f('terminal', 'query-vectors --query-vector \\', '  \'{"float32":[0.1,0.9,0.5]}\'')],
      active: 'terminal',
      output: { cmd: 'error', lines: ['Query vector dimension 3 does not', 'match index dimension 2'] },
    },
  ],
};

export const CL18_CODEBUILD: LiveCodeConfig = {
  title: 'Una compilación necesita un rol',
  steps: [
    {
      caption: 'Sin el rol, la compilación ni empieza.',
      files: [f('proyecto.json', '"serviceRole":', '  "arn:aws:iam::000000000000:role/compilador"')],
      active: 'proyecto.json',
      output: { cmd: 'bash compilar.sh', lines: ['FAILED', 'CodeBuild is not authorized to', 'perform: sts:AssumeRole'] },
    },
    {
      caption: 'Con el rol creado, ejecuta tus comandos en un contenedor limpio.',
      files: [f('terminal', 'aws iam create-role --role-name compilador \\', '  --assume-role-policy-document \\', '  file://confianza.json')],
      active: 'terminal',
      output: { cmd: 'bash compilar.sh', lines: ['SUCCEEDED', 'pruebas en verde'] },
    },
  ],
};

export const CL18_PERMISOS: LiveCodeConfig = {
  title: 'Verified Permissions: lo no permitido queda negado',
  steps: [
    {
      caption: 'Una sola regla: Ana puede cancelar.',
      files: [f('regla.json', 'permit(principal == User::"ana",', '  action == Action::"cancelar",', '  resource);')],
      active: 'regla.json',
      output: { cmd: 'decisiones', lines: ['ana cancela: ALLOW', 'luis cancela: DENY', 'ana borra: DENY'] },
    },
    {
      caption: 'Una prohibición le gana a cualquier permiso.',
      files: [f('regla.json', 'forbid(principal == User::"ana",', '  action, resource);')],
      active: 'regla.json',
      output: { cmd: 'ana cancela', lines: ['DENY'] },
    },
  ],
};

export const CL18_IA_SIMULADA: LiveCodeConfig = {
  title: 'Cómo descubrir una respuesta simulada',
  steps: [
    {
      caption: 'Dos frases opuestas reciben la misma respuesta: nadie las analizó.',
      files: [f('terminal', 'aws comprehend detect-sentiment \\', '  --language-code es --text "$frase"')],
      active: 'terminal',
      output: { cmd: 'sentimiento', lines: ['excelente, me encanta -> NEUTRAL', 'horrible, lo odio -> NEUTRAL'] },
    },
    {
      caption: 'El traductor devuelve el mismo texto. Sirve para probar la llamada, no el resultado.',
      files: [f('terminal', 'aws translate translate-text \\', '  --text "hola mundo" …')],
      active: 'terminal',
      output: { cmd: 'traducción', lines: ['hola mundo'] },
    },
  ],
};
