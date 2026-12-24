# Módulo 13: Cognito: usuarios, inicio de sesión y tokens

**Objetivo:** aprender **Cognito**, el servicio que se ocupa de **las personas que usan tu aplicación**: registrarse, confirmar la cuenta, iniciar sesión, cambiar la contraseña y recibir un **token** (un «pase» firmado) para demostrar quiénes son. Al final tu API sabrá si quien llama trae un token válido.

Necesitas Docker, la AWS CLI v2, `jq` y `zip` (capítulo 0). El «Punto de partida» levanta Floci desde cero. Trabajas en `~/labs/cloud/aurora/usuarios`. Cada salida es la que dio Floci 2.7.0 al ejecutar el ejemplo.

> **Qué hace Floci aquí y qué no:** Floci implementa Cognito de verdad: aplica la política de contraseñas, exige confirmar la cuenta, rechaza contraseñas malas, emite tokens JWT reales (con `email`, `sub` y `cognito:groups`), refresca sesiones, revoca tokens al cerrar sesión y publica las claves públicas (JWKS). **Una limitación:** el *autorizador JWT* de API Gateway (el que debería filtrar rutas solo con configurarlo) rechazó en las pruebas **incluso tokens válidos**, así que en este módulo la función Lambda comprueba el token ella misma preguntando a Cognito: es un patrón válido también en AWS real.

**Vienes de:** [Módulo 12: RDS y ElastiCache: bases de datos y cachés administradas](/curso/cloud/12).

**Sigues con:** [Módulo 14: Redes en la nube: VPC, grupos de seguridad y balanceadores de carga](/curso/cloud/14).

## Punto de partida

Crea la carpeta de trabajo, el archivo de Compose de Floci y las variables.

`usuarios/docker-compose.yml`

```yaml
services:
  floci:
    image: floci/floci:2.7.0
    container_name: floci
    ports:
      - "4566:4566"
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
```

```bash
cd ~/labs/cloud/aurora/usuarios
docker compose up -d > /dev/null 2>&1
for i in $(seq 30); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
export AWS_ENDPOINT_URL=http://localhost:4566 AWS_DEFAULT_REGION=us-east-1 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test
aws sts get-caller-identity --query Account --output text
```

```salida
000000000000
```

`000000000000` es la cuenta de Floci: la CLI y Floci se entienden y puedes seguir.

## Aprende construyendo

### Tema 1: El grupo de usuarios y el registro · Básico · 45 min

#### Explicación

Guardar usuarios y contraseñas bien es difícil: cifrar contraseñas, enviar correos de confirmación, bloquear ataques... **Cognito** lo hace por ti. Dos piezas:

- **Grupo de usuarios** (*user pool*): el directorio donde viven tus usuarios y sus reglas (largo de la contraseña, si el correo es el nombre de usuario).
- **Cliente de aplicación** (*app client*): la «puerta» por la que tu aplicación (web, móvil) habla con el grupo. Tiene un identificador y define qué formas de iniciar sesión permite.

Un usuario nuevo se **registra** (`sign-up`) y queda **sin confirmar** (`UNCONFIRMED`) hasta que demuestra que el correo es suyo (en AWS real con un código que recibe por correo). Una cuenta sin confirmar **no puede iniciar sesión**.

#### Ejemplos

```animacion
fl13-registro
```

![Captura real: se crea el grupo de usuarios y el cliente, ana se registra y queda sin confirmar, y después se confirma](./figures/m13-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Grupo de usuarios | Guarda usuarios y reglas | No hay dónde registrar a nadie |
| Política de contraseñas | Impide contraseñas débiles | Cualquiera pone «1234» |
| Cliente de aplicación | Puerta de entrada de tu app | Tu app no puede registrar ni autenticar |
| Confirmación | Prueba que el correo es real | Cuentas falsas o con correos ajenos |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Crear el grupo y el cliente**

```bash
u=$(aws cognito-idp create-user-pool --pool-name tienda --policies 'PasswordPolicy={MinimumLength=8,RequireUppercase=true,RequireLowercase=true,RequireNumbers=true,RequireSymbols=false}' --auto-verified-attributes email --username-attributes email --query UserPool.Id --output text)
c=$(aws cognito-idp create-user-pool-client --user-pool-id $u --client-name web --explicit-auth-flows ALLOW_USER_PASSWORD_AUTH ALLOW_REFRESH_TOKEN_AUTH --query UserPoolClient.ClientId --output text)
aws cognito-idp describe-user-pool --user-pool-id $u --query 'UserPool.[Name,Policies.PasswordPolicy.MinimumLength]' --output text
```

```salida
tienda	8
```

`--username-attributes email` hace que el **correo** sea el nombre de usuario. La política exige 8 caracteres con mayúscula, minúscula y número. Los identificadores son aleatorios: los guardamos en `u` y `c`.

**Ejemplo 2 · Registrar a un usuario**

```bash
aws cognito-idp sign-up --client-id $c --username ana@ejemplo.com --password 'Clave1234' --query UserConfirmed --output text
aws cognito-idp admin-get-user --user-pool-id $u --username ana@ejemplo.com --query UserStatus --output text
```

```salida
False
UNCONFIRMED
```

`sign-up` devuelve `False` en `UserConfirmed`: ana existe pero está `UNCONFIRMED`.

**Ejemplo 3 · Las reglas se hacen cumplir**

```bash
aws cognito-idp sign-up --client-id $c --username bob@ejemplo.com --password 'corta' 2>&1 | grep -o InvalidPasswordException
aws cognito-idp sign-up --client-id $c --username ana@ejemplo.com --password 'Clave1234' 2>&1 | grep -o UsernameExistsException
```

```salida
InvalidPasswordException
UsernameExistsException
```

Una contraseña débil se rechaza (`InvalidPasswordException`) y no se puede registrar dos veces el mismo correo (`UsernameExistsException`).

**Ejemplo 4 · Confirmar la cuenta**

En AWS real el usuario introduce un código que le llega por correo. Como administrador puedes confirmarla directamente:

```bash
aws cognito-idp admin-confirm-sign-up --user-pool-id $u --username ana@ejemplo.com
aws cognito-idp admin-get-user --user-pool-id $u --username ana@ejemplo.com --query UserStatus --output text
```

```salida
CONFIRMED
```

Ahora ana está `CONFIRMED` y podrá iniciar sesión.

#### Comprueba que funciona

1. Registra a `luis@ejemplo.com` con una contraseña válida y comprueba que queda `UNCONFIRMED`.
2. Lista los usuarios con `aws cognito-idp list-users --user-pool-id $u` y cuenta cuántos hay.
3. **Rompe y comprueba · 2 min:** predice qué pasa si registras a alguien con una contraseña **sin números** (`ClaveSinNumeros`). Se rechaza con `InvalidPasswordException`: la política exige un número. Compruébalo.

**Si no ves eso:** si `$u` o `$c` salen vacíos, crea de nuevo el grupo (el ejemplo 1) o recupéralos con `aws cognito-idp list-user-pools --max-results 10`; si `sign-up` falla con un error de cliente, revisa que `$c` es el identificador del cliente, no del grupo.

### Tema 2: Iniciar sesión y los tokens · Intermedio · 55 min

#### Explicación

Tras iniciar sesión, Cognito te da **tres tokens** (cadenas largas con tres partes separadas por puntos, llamadas **JWT**):

- **Token de identidad** (*ID token*): dice **quién eres** (correo, `sub` = identificador único, grupos).
- **Token de acceso** (*access token*): el «pase» que presentas para pedir cosas a tu API o a Cognito.
- **Token de refresco** (*refresh token*): vive mucho más y sirve para **conseguir tokens nuevos** sin pedir otra vez la contraseña.

Los tokens de acceso e identidad **caducan** (aquí en 3600 segundos = 1 hora). Un JWT lleva su contenido (`claims`) en la parte central, codificada en base64: **cualquiera puede leerlo**, pero **no puede modificarlo** porque está firmado. Por eso nunca pongas secretos dentro.

#### Ejemplos

```animacion
fl13-tokens
```

![Captura real: initiate-auth devuelve los tres tokens, se decodifica el contenido del token de identidad y get-user con el token de acceso devuelve el correo](./figures/m13-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| ID token | Identifica a la persona | Tu app no sabe quién es |
| Access token | Prueba de acceso a tu API | Cualquiera llamaría a tu API |
| Refresh token | Renovar sin pedir la contraseña | El usuario inicia sesión cada hora |
| Caducidad | Limita el daño si un token se filtra | Un token robado valdría para siempre |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Iniciar sesión**

```bash
u=$(aws cognito-idp list-user-pools --max-results 10 --query 'UserPools[0].Id' --output text)
c=$(aws cognito-idp list-user-pool-clients --user-pool-id $u --query 'UserPoolClients[0].ClientId' --output text)
aws cognito-idp initiate-auth --client-id $c --auth-flow USER_PASSWORD_AUTH --auth-parameters USERNAME=ana@ejemplo.com,PASSWORD=Clave1234 --query 'AuthenticationResult.[TokenType,ExpiresIn,length(IdToken)>`100`,length(AccessToken)>`100`,length(RefreshToken)>`10`]' --output text
```

```salida
Bearer	3600	True	True	True
```

Los tres tokens llegaron (los mostramos como «es largo» para no llenar la pantalla) y caducan en 3600 s.

**Ejemplo 2 · Leer el contenido del token de identidad**

```bash
id=$(aws cognito-idp initiate-auth --client-id $c --auth-flow USER_PASSWORD_AUTH --auth-parameters USERNAME=ana@ejemplo.com,PASSWORD=Clave1234 --query 'AuthenticationResult.IdToken' --output text)
echo $id | cut -d. -f2 | tr '_-' '/+' | awk '{while(length($0)%4)$0=$0"=";print}' | base64 -d | jq -c '{email,token_use}'
```

```salida
{"email":"ana@ejemplo.com","token_use":"id"}
```

La parte central del JWT se decodifica (base64) y muestra el correo y que es un token de identidad. Cambia `-d` por `-D` en `base64` si tu Mac lo exige.

**Ejemplo 3 · Usar el token de acceso**

```bash
ac=$(aws cognito-idp initiate-auth --client-id $c --auth-flow USER_PASSWORD_AUTH --auth-parameters USERNAME=ana@ejemplo.com,PASSWORD=Clave1234 --query 'AuthenticationResult.AccessToken' --output text)
aws cognito-idp get-user --access-token $ac --query 'UserAttributes[?Name==`email`].Value' --output text
```

```salida
ana@ejemplo.com
```

Con el token de acceso, Cognito te dice quién es el dueño: así **un servidor comprueba** que un token es auténtico.

**Ejemplo 4 · Renovar sin contraseña**

```bash
rf=$(aws cognito-idp initiate-auth --client-id $c --auth-flow USER_PASSWORD_AUTH --auth-parameters USERNAME=ana@ejemplo.com,PASSWORD=Clave1234 --query 'AuthenticationResult.RefreshToken' --output text)
aws cognito-idp initiate-auth --client-id $c --auth-flow REFRESH_TOKEN_AUTH --auth-parameters REFRESH_TOKEN=$rf --query 'AuthenticationResult.[TokenType,length(IdToken)>`100`]' --output text
```

```salida
Bearer	True
```

Con el token de refresco se consiguen tokens nuevos **sin** la contraseña. Y la contraseña mala:

```bash
aws cognito-idp initiate-auth --client-id $c --auth-flow USER_PASSWORD_AUTH --auth-parameters USERNAME=ana@ejemplo.com,PASSWORD=mala 2>&1 | grep -o NotAuthorizedException
```

```salida
NotAuthorizedException
```

#### Comprueba que funciona

1. Decodifica el token de **acceso** (en lugar del de identidad) y mira cuál es su `token_use` (`access`).
2. Pide tokens para `ana@ejemplo.com` dos veces y comprueba que los tokens son **distintos** cada vez.
3. **Rompe y comprueba · 2 min:** predice qué pasa si un usuario **sin confirmar** intenta iniciar sesión. Falla con `UserNotConfirmedException`. Compruébalo registrando a `luis@ejemplo.com` (sin confirmar) y probando `initiate-auth`.

**Si no ves eso:** si `base64 -d` da error, el token no tiene el relleno `=`: usa el filtro con `awk` del ejemplo; si `initiate-auth` falla con `NotAuthorizedException`, la contraseña no coincide o el cliente no permite `ALLOW_USER_PASSWORD_AUTH`.

### Tema 3: Grupos, contraseñas temporales y administración · Intermedio · 55 min

#### Explicación

Como administrador de la aplicación haces tareas sobre los usuarios:

- **Grupos** (`admins`, `clientes`): sirven para dar permisos por rol. El token de identidad lleva el campo `cognito:groups` con los grupos del usuario y tu aplicación decide qué le deja hacer.
- **Crear un usuario tú** (`admin-create-user`) con una **contraseña temporal**: el usuario queda en `FORCE_CHANGE_PASSWORD` y debe elegir una definitiva en su primer inicio de sesión (con un *desafío* `NEW_PASSWORD_REQUIRED`).
- **Desactivar** a un usuario (`admin-disable-user`) sin borrarlo.
- **Cerrar sesión en todas partes** (`global-sign-out`): **revoca** los tokens: dejan de valer aunque no hayan caducado.

#### Ejemplos

```animacion
fl13-administrar
```

![Captura real: ana en el grupo admins con el campo en su token; bob nace con contraseña temporal y debe cambiarla; una cuenta desactivada no entra](./figures/m13-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Grupos | Permisos por rol | Todos pueden hacer todo |
| Contraseña temporal | El admin crea la cuenta sin conocer la clave final | Habría que compartir una contraseña real |
| `disable-user` | Bloquear sin perder datos | Borrar es irreversible |
| `global-sign-out` | Revocar sesiones robadas | Un token robado vale hasta que caduque |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Un grupo y el campo en el token**

```bash
u=$(aws cognito-idp list-user-pools --max-results 10 --query 'UserPools[0].Id' --output text)
c=$(aws cognito-idp list-user-pool-clients --user-pool-id $u --query 'UserPoolClients[0].ClientId' --output text)
aws cognito-idp create-group --user-pool-id $u --group-name admins --query Group.GroupName --output text
aws cognito-idp admin-add-user-to-group --user-pool-id $u --username ana@ejemplo.com --group-name admins
id=$(aws cognito-idp initiate-auth --client-id $c --auth-flow USER_PASSWORD_AUTH --auth-parameters USERNAME=ana@ejemplo.com,PASSWORD=Clave1234 --query 'AuthenticationResult.IdToken' --output text)
echo $id | cut -d. -f2 | tr '_-' '/+' | awk '{while(length($0)%4)$0=$0"=";print}' | base64 -d | jq -c '{grupos: .["cognito:groups"]}'
```

```salida
admins
{"grupos":["admins"]}
```

El token de ana ahora dice `admins`. Tu aplicación puede dejar entrar a un panel solo a quien tenga ese grupo.

**Ejemplo 2 · Un usuario con contraseña temporal**

```bash
aws cognito-idp admin-create-user --user-pool-id $u --username bob@ejemplo.com --temporary-password 'Temp1234' --query User.UserStatus --output text
aws cognito-idp initiate-auth --client-id $c --auth-flow USER_PASSWORD_AUTH --auth-parameters USERNAME=bob@ejemplo.com,PASSWORD=Temp1234 --query ChallengeName --output text
```

```salida
FORCE_CHANGE_PASSWORD
NEW_PASSWORD_REQUIRED
```

Bob nace en `FORCE_CHANGE_PASSWORD`; su primer inicio de sesión **no da tokens**, da un desafío: debe elegir una contraseña nueva.

**Ejemplo 3 · Responder al desafío**

```bash
s=$(aws cognito-idp initiate-auth --client-id $c --auth-flow USER_PASSWORD_AUTH --auth-parameters USERNAME=bob@ejemplo.com,PASSWORD=Temp1234 --query Session --output text)
aws cognito-idp respond-to-auth-challenge --client-id $c --challenge-name NEW_PASSWORD_REQUIRED --session "$s" --challenge-responses USERNAME=bob@ejemplo.com,NEW_PASSWORD=Nueva1234 --query 'AuthenticationResult.TokenType' --output text
aws cognito-idp admin-get-user --user-pool-id $u --username bob@ejemplo.com --query UserStatus --output text
```

```salida
Bearer
CONFIRMED
```

Con la contraseña nueva, bob recibe sus tokens y queda `CONFIRMED`.

**Ejemplo 4 · Desactivar y revocar**

```bash
aws cognito-idp admin-disable-user --user-pool-id $u --username bob@ejemplo.com
aws cognito-idp initiate-auth --client-id $c --auth-flow USER_PASSWORD_AUTH --auth-parameters USERNAME=bob@ejemplo.com,PASSWORD=Nueva1234 2>&1 | grep -o "User is disabled"
ac=$(aws cognito-idp initiate-auth --client-id $c --auth-flow USER_PASSWORD_AUTH --auth-parameters USERNAME=ana@ejemplo.com,PASSWORD=Clave1234 --query 'AuthenticationResult.AccessToken' --output text)
aws cognito-idp global-sign-out --access-token $ac
aws cognito-idp get-user --access-token $ac 2>&1 | grep -o NotAuthorizedException
```

```salida
User is disabled
NotAuthorizedException
```

Bob, desactivado, ya no entra. Y el token de ana, que **no había caducado**, dejó de valer tras `global-sign-out`: un token filtrado se puede revocar.

#### Comprueba que funciona

1. Crea el grupo `clientes`, añade a bob y comprueba con `admin-list-groups-for-user`.
2. Reactiva a bob con `admin-enable-user` y comprueba que vuelve a entrar.
3. **Rompe y comprueba · 2 min:** predice qué pasa si bob intenta cambiar a una contraseña que no cumple la política (`corta`) al responder el desafío. Se rechaza con `InvalidPasswordException` y bob sigue pendiente de elegir una válida. Compruébalo con un usuario temporal nuevo.

**Si no ves eso:** si `respond-to-auth-challenge` dice que la sesión caducó, repite `initiate-auth` para obtener una `Session` nueva (duran unos minutos); si el campo `cognito:groups` no aparece, el usuario no está en el grupo **o** el token es anterior a añadirlo: pide uno nuevo.

### Tema 4: Proteger una API con los tokens · Experto · 60 min

#### Explicación

Juntamos todo: una API con una ruta **que solo responde a quien trae un token válido**. La función Lambda recibe la cabecera `Authorization: Bearer <token de acceso>`, y **pregunta a Cognito** (`get-user`) si el token es auténtico y no está revocado. Si Cognito dice que no, responde **401 No autorizado**.

Reglas del patrón:

- El token viaja siempre en la cabecera `Authorization` (nunca en la dirección web: queda en los registros).
- **Nunca confíes en un token solo porque lo puedas leer**: cualquiera puede inventar un JWT con el contenido que quiera. Solo vale si **Cognito lo valida**.
- Sin token → 401. Token falso → 401. Token revocado → 401.

#### Ejemplos

```animacion
fl13-api-protegida
```

![Captura real: la ruta responde 401 sin token y con un token falso, 200 con el correo de ana con un token válido, y 401 de nuevo tras cerrar sesión](./figures/m13-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Cabecera `Authorization` | Lleva el token | La función no sabe quién llama |
| Validar con Cognito | Comprueba autenticidad y revocación | Aceptarías un token inventado |
| 401 | Respuesta estándar de «no autenticado» | El cliente no distingue el fallo |
| Token de acceso | El pase que Cognito reconoce | Usar el token equivocado da 401 |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La función que valida**

`usuarios/quien.py`

```python
import json
import boto3

cognito = boto3.client("cognito-idp")


def handler(event, context):
    cabecera = event.get("headers", {}).get("authorization", "")
    if not cabecera.startswith("Bearer "):
        return {"statusCode": 401, "body": json.dumps({"error": "falta el token"})}
    try:
        usuario = cognito.get_user(AccessToken=cabecera[7:])
    except Exception:
        return {"statusCode": 401, "body": json.dumps({"error": "token no valido"})}
    atributos = {a["Name"]: a["Value"] for a in usuario["UserAttributes"]}
    return {"statusCode": 200, "body": json.dumps({"email": atributos["email"]})}
```

Lee la cabecera, quita `Bearer ` y le pregunta a Cognito. Dentro de Lambda en Floci, `boto3` ya sabe hablar con Floci (módulo 7).

**Ejemplo 2 · La API y la función**

`usuarios/confianza.json`

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": { "Service": "lambda.amazonaws.com" },
      "Action": "sts:AssumeRole"
    }
  ]
}
```

```bash
u=$(aws cognito-idp list-user-pools --max-results 10 --query 'UserPools[0].Id' --output text)
c=$(aws cognito-idp list-user-pool-clients --user-pool-id $u --query 'UserPoolClients[0].ClientId' --output text)
aws iam create-role --role-name rol-lambda --assume-role-policy-document file://confianza.json --query Role.RoleName --output text
zip -q quien.zip quien.py
aws lambda create-function --function-name quien --runtime python3.12 --handler quien.handler --zip-file fileb://quien.zip --role arn:aws:iam::000000000000:role/rol-lambda --query FunctionName --output text
api=$(aws apigatewayv2 create-api --name privada --protocol-type HTTP --query ApiId --output text)
i=$(aws apigatewayv2 create-integration --api-id $api --integration-type AWS_PROXY --integration-uri arn:aws:lambda:us-east-1:000000000000:function:quien --payload-format-version 2.0 --query IntegrationId --output text)
aws apigatewayv2 create-route --api-id $api --route-key 'GET /yo' --target integrations/$i --query RouteKey --output text
aws apigatewayv2 create-stage --api-id $api --stage-name v1 --auto-deploy > /dev/null
```

```salida
rol-lambda
quien
GET /yo
```

La ruta `GET /yo` apunta a la función. (El módulo 8 explica cada paso de la API.) La dirección es `http://localhost:4566/restapis/<id>/v1/_user_request_/yo`.

**Ejemplo 3 · Sin token y con un token falso**

```bash
url=http://localhost:4566/restapis/$api/v1/_user_request_/yo
curl -s -w " %{http_code}\n" $url
curl -s -w " %{http_code}\n" -H "Authorization: Bearer falso" $url
```

```salida
{"error": "falta el token"} 401
{"error": "token no valido"} 401
```

Ambas dan **401**: la primera sin token y la segunda con un token inventado que Cognito no reconoce.

**Ejemplo 4 · Con un token válido y tras cerrar sesión**

```bash
aws cognito-idp admin-create-user --user-pool-id $u --username eva@ejemplo.com --temporary-password 'Temp1234' > /dev/null
aws cognito-idp admin-set-user-password --user-pool-id $u --username eva@ejemplo.com --password 'Eva12345' --permanent
ac=$(aws cognito-idp initiate-auth --client-id $c --auth-flow USER_PASSWORD_AUTH --auth-parameters USERNAME=eva@ejemplo.com,PASSWORD=Eva12345 --query 'AuthenticationResult.AccessToken' --output text)
curl -s -w " %{http_code}\n" -H "Authorization: Bearer $ac" $url
aws cognito-idp global-sign-out --access-token $ac
curl -s -w " %{http_code}\n" -H "Authorization: Bearer $ac" $url
```

```salida
{"email": "eva@ejemplo.com"} 200
{"error": "token no valido"} 401
```

Con el token de eva la API responde **200** con su correo. Tras `global-sign-out`, el **mismo token** da **401**: revocado.

#### Comprueba que funciona

1. Llama a la ruta con el token de **identidad** en vez del de acceso y anota el resultado.
2. Cambia la función para devolver también el campo `sub` del usuario y vuelve a probar.
3. **Rompe y comprueba · 2 min:** predice qué pasa si llamas a la ruta con la cabecera `Authorization: <token>` **sin** la palabra `Bearer`. La función responde 401 («falta el token») porque exige el prefijo. Compruébalo.

**Si no ves eso:** si siempre da 401 con un token bueno, mira si usaste el de **acceso** y que `$ac` no está vacío; si `curl` no conecta, la API o el stage no existen (repite el ejemplo 2) y la primera llamada a la función tarda unos segundos (arranque en frío).

**Para ir más allá:** [Guía de Cognito](https://docs.aws.amazon.com/cognito/latest/developerguide/what-is-amazon-cognito.html) · [Tokens de los grupos de usuarios](https://docs.aws.amazon.com/cognito/latest/developerguide/amazon-cognito-user-pools-using-tokens-with-identity-providers.html) · [Autorizadores JWT en API Gateway](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-jwt-authorizer.html) · [Referencia de la API de Cognito](https://docs.aws.amazon.com/cognito-user-identity-pools/latest/APIReference/Welcome.html)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: cl13-cognito
pregunta: Cognito gestiona...
opciones:
- La red
- [x] Usuarios, inicio de sesión y emisión de tokens (autenticación como servicio)
- El almacenamiento
- Las métricas
pista: Login y usuarios administrados.
paso: Construir login seguro desde cero es difícil y arriesgado.
paso: Cognito maneja registro, login y tokens por ti.
```

```practica
id: cl13-token
pregunta: Tras iniciar sesión con Cognito, la app recibe...
opciones:
- La contraseña del usuario
- [x] Tokens (JWT) que prueban la identidad en cada petición, sin reenviar la contraseña
- Un bucket
- Una cola
pista: Lo mismo que viste con JWT.
paso: Reenviar la contraseña en cada petición es inseguro.
paso: Cognito entrega tokens firmados que la app presenta en cada llamada.
```
