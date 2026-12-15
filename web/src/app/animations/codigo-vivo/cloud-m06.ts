import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 6 de Cloud (Floci): Secrets Manager y SSM. Probado el 15 dic 2026 con Floci 2.7.0 y AWS CLI v2: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const FL06_SECRETOS: LiveCodeConfig = {
  title: 'Secrets Manager: guardar y leer',
  steps: [
    {
      caption: 'El secreto se guarda cifrado, con un JSON dentro.',
      files: [f('terminal.sh', 'aws secretsmanager create-secret --name tienda/db \\', "  --secret-string '{\"usuario\":\"app\",\"clave\":\"s3cr3to\"}'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['tienda/db'] },
    },
    {
      caption: 'get-secret-value lo entrega con su etapa AWSCURRENT.',
      files: [f('terminal.sh', 'aws secretsmanager get-secret-value --secret-id tienda/db \\', "  --query '[SecretString,VersionStages[0]]' --output text")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['{"usuario":"app","clave":"s3cr3to"}\tAWSCURRENT'] },
    },
    {
      caption: 'Un programa saca solo el campo que necesita.',
      files: [f('terminal.sh', 'aws secretsmanager get-secret-value --secret-id tienda/db \\', '  --query SecretString --output text | jq -r .usuario')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['app'] },
    },
  ],
};

export const FL06_VERSIONES: LiveCodeConfig = {
  title: 'Secrets Manager: versiones y borrado',
  steps: [
    {
      caption: 'put-secret-value agrega una versión; la nueva pasa a AWSCURRENT.',
      files: [f('terminal.sh', 'aws secretsmanager put-secret-value --secret-id tienda/db \\', "  --secret-string '{\"usuario\":\"app\",\"clave\":\"nueva-clave\"}'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['AWSCURRENT'] },
    },
    {
      caption: 'La anterior queda como AWSPREVIOUS y se puede recuperar.',
      files: [f('terminal.sh', 'aws secretsmanager get-secret-value --secret-id tienda/db \\', '  --version-stage AWSPREVIOUS --query SecretString --output text')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['{"usuario":"app","clave":"s3cr3to"}'] },
    },
    {
      caption: 'Borrar deja una ventana de recuperación: no se puede leer, pero se restaura.',
      files: [f('terminal.sh', 'aws secretsmanager delete-secret --secret-id tienda/db --recovery-window-in-days 7', 'aws secretsmanager restore-secret --secret-id tienda/db')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['(marcado para borrado)', 'tienda/db  (restaurado)'] },
    },
  ],
};

export const FL06_PARAMETROS: LiveCodeConfig = {
  title: 'SSM: parámetros jerárquicos',
  steps: [
    {
      caption: 'El nombre es una ruta: aplicación, entorno, dato.',
      files: [f('terminal.sh', 'aws ssm put-parameter --name /tienda/dev/url --value http://api.dev --type String', 'aws ssm put-parameter --name /tienda/dev/timeout --value 30 --type String', 'aws ssm put-parameter --name /tienda/prod/url --value https://api.prod --type String')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['1', '1', '1'] },
    },
    {
      caption: 'Se lee un entorno entero pidiendo su prefijo.',
      files: [f('terminal.sh', 'aws ssm get-parameters-by-path --path /tienda/dev')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['/tienda/dev/timeout', '/tienda/dev/url'] },
    },
    {
      caption: 'SecureString se guarda cifrado y se lee en claro solo con permiso.',
      files: [f('terminal.sh', 'aws ssm put-parameter --name /tienda/dev/clave --value hunter2 --type SecureString', 'aws ssm get-parameter --name /tienda/dev/clave --with-decryption --query Parameter.Value')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['hunter2'] },
    },
  ],
};

export const FL06_APLICACION: LiveCodeConfig = {
  title: 'Una aplicación sin secretos en el código',
  steps: [
    {
      caption: 'El script solo contiene rutas y nombres, ningún valor.',
      files: [f('arranque.sh', '#!/bin/bash', 'set -e', 'entorno=$1', 'url=$(aws ssm get-parameter --name /web/$entorno/url ...)', 'timeout=$(aws ssm get-parameter --name /web/$entorno/timeout ...)', 'usuario=$(aws secretsmanager get-secret-value --secret-id web/db ... | jq -r .usuario)', 'echo "usara: url=$url timeout=${timeout}s usuario=$usuario"')],
      active: 'arranque.sh',
      output: { cmd: 'bash arranque.sh dev', lines: ['usara: url=http://api.dev timeout=30s usuario=app'] },
    },
    {
      caption: 'Se cambia el valor en la nube, sin tocar el script.',
      files: [f('terminal.sh', 'aws ssm put-parameter --name /web/dev/timeout --value 60 --type String --overwrite')],
      active: 'terminal.sh',
      output: { cmd: 'bash arranque.sh dev', lines: ['usara: url=http://api.dev timeout=60s usuario=app'] },
    },
    {
      caption: 'El historial permite volver al valor anterior.',
      files: [f('terminal.sh', 'aws ssm get-parameter-history --name /web/dev/timeout')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['1\t30', '2\t60'] },
    },
  ],
};
