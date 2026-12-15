import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 5 de Cloud (Floci): IAM, STS y KMS. Probado el 15 dic 2026 con Floci 2.7.0 y AWS CLI v2: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const FL05_USUARIOS: LiveCodeConfig = {
  title: 'IAM: usuarios, grupos y claves',
  steps: [
    {
      caption: 'Un usuario es una identidad permanente con su ARN.',
      files: [f('terminal.sh', 'aws iam create-user --user-name ana', 'aws iam create-group --group-name analistas')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['ana\tarn:aws:iam::000000000000:user/ana', 'analistas'] },
    },
    {
      caption: 'Los permisos se dan al grupo y los heredan sus miembros.',
      files: [f('terminal.sh', 'aws iam add-user-to-group --user-name ana --group-name analistas', 'aws iam get-group --group-name analistas --query "Users[].UserName"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['ana'] },
    },
    {
      caption: 'La clave de acceso son un ID de 20 caracteres y un secreto de 40, visto una sola vez.',
      files: [f('terminal.sh', 'aws iam create-access-key --user-name ana')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['20\t40\tActive'] },
    },
  ],
};

export const FL05_POLITICAS: LiveCodeConfig = {
  title: 'IAM: políticas y simulador',
  steps: [
    {
      caption: 'Una política dice efecto, acciones y recursos.',
      files: [f('politica.json', '{', '  "Version": "2012-10-17",', '  "Statement": [{', '    "Effect": "Allow",', '    "Action": ["s3:GetObject", "s3:ListBucket"],', '    "Resource": ["arn:aws:s3:::reportes", "arn:aws:s3:::reportes/*"]', '  }]', '}')],
      active: 'politica.json',
      output: { cmd: 'aws iam attach-user-policy --user-name ana --policy-arn $pa', lines: ['adjuntada'] },
    },
    {
      caption: 'Lo que nadie permite está denegado por defecto.',
      files: [f('terminal.sh', 'aws iam simulate-principal-policy \\', '  --policy-source-arn arn:aws:iam::000000000000:user/ana \\', '  --action-names s3:GetObject s3:PutObject s3:DeleteObject \\', '  --resource-arns arn:aws:s3:::reportes/informe.pdf')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['s3:GetObject\tallowed', 's3:PutObject\timplicitDeny', 's3:DeleteObject\timplicitDeny'] },
    },
    {
      caption: 'Un Deny explícito gana sobre cualquier Allow.',
      files: [f('prohibir.json', '{', '  "Effect": "Deny",', '  "Action": "s3:GetObject",', '  "Resource": "arn:aws:s3:::reportes/secreto.pdf"', '}')],
      active: 'prohibir.json',
      output: { cmd: 'simulador: GetObject en reportes/secreto.pdf', lines: ['explicitDeny'] },
    },
  ],
};

export const FL05_ROLES: LiveCodeConfig = {
  title: 'STS: asumir un rol',
  steps: [
    {
      caption: 'La política de confianza dice quién puede asumir el rol.',
      files: [f('confianza-cuenta.json', '{', '  "Effect": "Allow",', '  "Principal": { "AWS": "arn:aws:iam::000000000000:root" },', '  "Action": "sts:AssumeRole"', '}')],
      active: 'confianza-cuenta.json',
      output: { cmd: 'aws iam create-role --role-name auditor --assume-role-policy-document file://confianza-cuenta.json', lines: ['auditor'] },
    },
    {
      caption: 'assume-role entrega credenciales temporales con token de sesión.',
      files: [f('terminal.sh', 'aws sts assume-role \\', '  --role-arn arn:aws:iam::000000000000:role/auditor \\', '  --role-session-name sesion-prueba --duration-seconds 900')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['20\tTrue\tarn:aws:sts::000000000000:assumed-role/auditor/sesion-prueba'] },
    },
    {
      caption: 'Con esas credenciales la CLI actúa como el rol.',
      files: [f('terminal.sh', 'AWS_ACCESS_KEY_ID=... AWS_SECRET_ACCESS_KEY=... AWS_SESSION_TOKEN=... \\', '  aws sts get-caller-identity --query Arn')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['arn:aws:sts::000000000000:assumed-role/auditor/sesion-dos'] },
    },
  ],
};

export const FL05_KMS: LiveCodeConfig = {
  title: 'KMS: cifrar y descifrar',
  steps: [
    {
      caption: 'La clave maestra vive en KMS y se llama por su alias.',
      files: [f('terminal.sh', 'k=$(aws kms create-key --description "clave de la tienda" --query KeyMetadata.KeyId --output text)', 'aws kms create-alias --alias-name alias/tienda --target-key-id $k')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['alias-creado'] },
    },
    {
      caption: 'Se cifra un texto corto y se recupera idéntico.',
      files: [f('terminal.sh', 'aws kms encrypt --key-id alias/tienda --plaintext fileb://texto.txt \\', '  --query CiphertextBlob --output text | base64 -d > texto.enc', 'aws kms decrypt --ciphertext-blob fileb://texto.enc \\', '  --query Plaintext --output text | base64 -d')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['secreto123'] },
    },
    {
      caption: 'Para archivos grandes se pide una clave de datos: una copia en claro y una cifrada.',
      files: [f('terminal.sh', 'aws kms generate-data-key --key-id alias/tienda --key-spec AES_256')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Plaintext: 44 caracteres (la usas y la tiras)', 'CiphertextBlob: 188 caracteres (se guarda junto al archivo)'] },
    },
  ],
};
