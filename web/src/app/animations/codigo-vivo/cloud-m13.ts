import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 13 de Cloud (Floci): Cognito. Probado el 15 dic 2026 con Floci 2.7.0 y AWS CLI v2: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const FL13_REGISTRO: LiveCodeConfig = {
  title: 'Cognito: el grupo de usuarios y el registro',
  steps: [
    {
      caption: 'El grupo de usuarios guarda a las personas y sus reglas de contraseña.',
      files: [f('terminal.sh', 'aws cognito-idp create-user-pool --pool-name tienda \\', '  --policies PasswordPolicy={MinimumLength=8,RequireUppercase=true,...} \\', '  --username-attributes email')],
      active: 'terminal.sh',
      output: { cmd: 'describe-user-pool', lines: ['tienda\t8'] },
    },
    {
      caption: 'Quien se registra queda sin confirmar y no puede iniciar sesión.',
      files: [f('terminal.sh', 'aws cognito-idp sign-up --client-id $c --username ana@ejemplo.com --password Clave1234')],
      active: 'terminal.sh',
      output: { cmd: 'admin-get-user', lines: ['False', 'UNCONFIRMED'] },
    },
    {
      caption: 'Las reglas se cumplen: contraseña débil y correo repetido se rechazan.',
      files: [f('terminal.sh', 'aws cognito-idp sign-up ... --password corta', 'aws cognito-idp sign-up ... --username ana@ejemplo.com')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['InvalidPasswordException', 'UsernameExistsException'] },
    },
  ],
};

export const FL13_TOKENS: LiveCodeConfig = {
  title: 'Cognito: iniciar sesión y tokens',
  steps: [
    {
      caption: 'Iniciar sesión devuelve tres tokens y su caducidad.',
      files: [f('terminal.sh', 'aws cognito-idp initiate-auth --client-id $c \\', '  --auth-flow USER_PASSWORD_AUTH \\', '  --auth-parameters USERNAME=ana@ejemplo.com,PASSWORD=Clave1234')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Bearer\t3600\tIdToken, AccessToken, RefreshToken'] },
    },
    {
      caption: 'La parte central de un JWT se lee (base64) pero no se puede modificar.',
      files: [f('terminal.sh', 'echo $id | cut -d. -f2 | ... | base64 -d | jq -c \'{email,token_use}\'')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['{"email":"ana@ejemplo.com","token_use":"id"}'] },
    },
    {
      caption: 'Con el token de acceso, Cognito confirma quién es: así valida un servidor.',
      files: [f('terminal.sh', 'aws cognito-idp get-user --access-token $ac')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['ana@ejemplo.com'] },
    },
  ],
};

export const FL13_ADMINISTRAR: LiveCodeConfig = {
  title: 'Cognito: grupos, contraseña temporal y revocar',
  steps: [
    {
      caption: 'El grupo aparece en el token de identidad como cognito:groups.',
      files: [f('terminal.sh', 'aws cognito-idp create-group --user-pool-id $u --group-name admins', 'aws cognito-idp admin-add-user-to-group ... --username ana@ejemplo.com')],
      active: 'terminal.sh',
      output: { cmd: 'decodificar token', lines: ['{"grupos":["admins"]}'] },
    },
    {
      caption: 'Un usuario creado por el administrador debe cambiar su contraseña temporal.',
      files: [f('terminal.sh', 'aws cognito-idp admin-create-user ... --username bob@ejemplo.com --temporary-password Temp1234')],
      active: 'terminal.sh',
      output: { cmd: 'initiate-auth', lines: ['FORCE_CHANGE_PASSWORD', 'NEW_PASSWORD_REQUIRED'] },
    },
    {
      caption: 'global-sign-out revoca los tokens aunque no hayan caducado.',
      files: [f('terminal.sh', 'aws cognito-idp global-sign-out --access-token $ac', 'aws cognito-idp get-user --access-token $ac')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['NotAuthorizedException'] },
    },
  ],
};

export const FL13_API_PROTEGIDA: LiveCodeConfig = {
  title: 'Cognito: proteger una API con tokens',
  steps: [
    {
      caption: 'La función lee la cabecera Authorization y pregunta a Cognito.',
      files: [f('quien.py', 'cabecera = event["headers"].get("authorization", "")', 'if not cabecera.startswith("Bearer "):', '    return {"statusCode": 401, ...}', 'usuario = cognito.get_user(AccessToken=cabecera[7:])')],
      active: 'quien.py',
      output: { cmd: 'curl $url', lines: ['{"error": "falta el token"} 401'] },
    },
    {
      caption: 'Un token inventado no pasa: Cognito no lo reconoce.',
      files: [f('terminal.sh', 'curl -H "Authorization: Bearer falso" $url')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['{"error": "token no valido"} 401'] },
    },
    {
      caption: 'Con un token válido responde 200; tras cerrar sesión, el mismo token da 401.',
      files: [f('terminal.sh', 'curl -H "Authorization: Bearer $ac" $url', 'aws cognito-idp global-sign-out --access-token $ac', 'curl -H "Authorization: Bearer $ac" $url')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['{"email": "eva@ejemplo.com"} 200', '{"error": "token no valido"} 401'] },
    },
  ],
};
