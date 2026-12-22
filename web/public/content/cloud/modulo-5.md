# Módulo 5: IAM, STS y KMS: identidad, permisos y cifrado

**Objetivo:** aprender a **controlar quién puede hacer qué** en la nube con **IAM** (usuarios, grupos, políticas), a dar permisos **temporales** con **roles y STS**, y a **cifrar datos** con **KMS**, incluida la técnica de la clave de datos (*envelope encryption*).

Necesitas Docker y la AWS CLI v2 (capítulo 0). El «Punto de partida» levanta Floci desde cero, así que puedes empezar este módulo sin haber hecho otro. Trabajas en `~/labs/cloud/aurora/seguridad`; todos los archivos están completos aquí. Cada salida es la que dio Floci 2.7.0 con la AWS CLI al ejecutar el ejemplo.

**Vienes de:** [Módulo 4: SNS y EventBridge: avisar a muchos a la vez](/curso/cloud/4).

**Sigues con:** [Módulo 6: Secrets Manager y SSM: secretos y configuración](/curso/cloud/6).

## Punto de partida

Crea la carpeta de trabajo, el archivo de Compose de Floci y las cuatro variables de la AWS CLI. Si ya tienes Floci corriendo, el bloque no hace daño: Compose lo deja como está.

`seguridad/docker-compose.yml`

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
cd ~/labs/cloud/aurora/seguridad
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

### Tema 1: IAM: usuarios, grupos y claves de acceso · Básico · 45 min

#### Explicación

**IAM** (*Identity and Access Management*) es el servicio que responde dos preguntas en cada llamada a la nube: **¿quién eres?** (autenticación) y **¿puedes hacer esto?** (autorización). Sus piezas básicas:

- **Usuario**: una identidad permanente para una persona o programa (`ana`). Tiene un **ARN**, su nombre único: `arn:aws:iam::000000000000:user/ana`.
- **Grupo**: un conjunto de usuarios (`analistas`). Los permisos se dan al grupo y todos sus miembros los heredan; así no se asignan uno por uno.
- **Clave de acceso** (*access key*): el par **ID + secreto** con el que un programa se identifica. Es como un usuario y contraseña para la CLI y el código. El **secreto se muestra una sola vez**, al crearla.
- **Cuenta**: el contenedor de todo, identificada por 12 dígitos (`000000000000` en Floci).

Un usuario recién creado **no puede hacer nada**: en IAM todo está denegado hasta que una política lo permita (tema 2).

#### Ejemplos

```animacion
fl05-usuarios
```

![Captura real: se crea el usuario ana, el grupo analistas, se añade ana y se crea su clave de acceso](./figures/m05-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Usuario | Identifica a quien llama | Todo se haría con la cuenta raíz, sin control |
| Grupo | Reparte permisos a muchos de una vez | Habría que repetir los permisos usuario por usuario |
| Clave de acceso | Permite que un programa se identifique | El código no puede firmar sus llamadas |
| ARN | Nombre único que aparece en las políticas | No se puede referir a un recurso concreto |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Saber quién eres**

`get-caller-identity` es el «¿quién soy?» de la nube: lo primero que se ejecuta cuando algo no funciona.

```bash
aws sts get-caller-identity --query '[Account,Arn]' --output text
```

```salida
000000000000	arn:aws:iam::000000000000:root
```

Hasta ahora has usado la cuenta **raíz** (el dueño de todo). En AWS real se evita usarla a diario.

**Ejemplo 2 · Crear un usuario y un grupo**

```bash
aws iam create-user --user-name ana --query 'User.[UserName,Arn]' --output text
aws iam create-group --group-name analistas --query Group.GroupName --output text
aws iam add-user-to-group --user-name ana --group-name analistas && echo anadida
aws iam get-group --group-name analistas --query 'Users[].UserName' --output text
```

```salida
ana	arn:aws:iam::000000000000:user/ana
analistas
anadida
ana
```

**Ejemplo 3 · Crear una clave de acceso**

La respuesta trae el ID y el secreto. Aquí solo mostramos su largo y su estado, porque **un secreto nunca se pega en un chat ni en un repositorio**:

```bash
aws iam create-access-key --user-name ana --query 'AccessKey.[length(AccessKeyId),length(SecretAccessKey),Status]' --output text
aws iam list-access-keys --user-name ana --query 'AccessKeyMetadata[].Status' --output text
```

```salida
20	40	Active
Active
```

El ID mide 20 caracteres y el secreto 40. Las claves se pueden desactivar (`update-access-key --status Inactive`) y borrar sin eliminar al usuario. `list-access-keys` nunca vuelve a mostrar el secreto: si lo pierdes, creas otra clave.

**Ejemplo 4 · Una segunda clave**

```bash
aws iam create-access-key --user-name ana --query AccessKey.Status --output text
aws iam list-access-keys --user-name ana --query 'length(AccessKeyMetadata)' --output text
```

```salida
Active
2
```

Un usuario puede tener como máximo **dos** claves a la vez, para poder rotarlas (crear la nueva, cambiar el programa, borrar la vieja).

#### Comprueba que funciona

1. Crea el usuario `luis` y añádelo al grupo `analistas`; comprueba con `get-group` que ahora son dos.
2. Crea una clave de acceso para `luis` y comprueba que su estado es `Active`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si intentas crear un usuario con un nombre que ya existe. IAM lo rechaza con `EntityAlreadyExists`. Los nombres de usuario son únicos dentro de la cuenta.

**Si no ves eso:** si `add-user-to-group` dice `NoSuchEntity`, el usuario o el grupo no existe (revisa con `list-users` y `list-groups`); si `create-access-key` dice `LimitExceeded`, el usuario ya tiene dos claves: borra una con `delete-access-key`.

### Tema 2: Políticas: permitir y denegar · Intermedio · 50 min

#### Explicación

Una **política** es un documento JSON que dice qué se permite o se deniega. Cada regla (*statement*) tiene cuatro campos:

- **`Effect`**: `Allow` (permitir) o `Deny` (denegar).
- **`Action`**: qué operaciones, con el formato `servicio:operación` (`s3:GetObject`). El comodín `*` abarca varias (`s3:*`).
- **`Resource`**: sobre qué recursos, por su ARN (`arn:aws:s3:::reportes/*`).
- Opcionalmente **`Condition`**: cuándo aplica la regla.

Tres reglas para razonar cualquier política:

1. **Por defecto todo está denegado** (denegación implícita).
2. Un `Allow` lo permite.
3. Un `Deny` **explícito gana siempre**, aunque otra política permita.

Las políticas se **adjuntan** a usuarios, grupos o roles. El **principio del mínimo privilegio** dice: da solo lo que hace falta, sobre los recursos que hacen falta, y nada más.

> **Dónde termina el parecido con AWS:** en AWS real, un usuario sin permiso recibe `AccessDenied`. **Floci 2.7.0 no aplica los permisos al ejecutar**: acepta la llamada aunque la política no la permita. Lo que sí hace bien es **evaluar** una política con `simulate-principal-policy`, y es lo que usamos para aprender: te dice si una acción **sería** permitida o denegada.

#### Ejemplos

```animacion
fl05-politicas
```

![Captura real: se crea una política de solo lectura, se adjunta a ana y el simulador permite GetObject pero deniega PutObject](./figures/m05-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `Effect` | Decide si la regla permite o deniega | La regla no tiene sentido |
| `Action` | Limita las operaciones | Permitirías todo el servicio sin querer |
| `Resource` | Limita sobre qué recursos | La regla valdría para todos los buckets |
| Denegación implícita | Seguridad por defecto | Un usuario nuevo podría hacer de todo |
| `Deny` explícito | Cierra una puerta sin importar otros permisos | No hay forma de garantizar una prohibición |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Escribir una política de solo lectura**

Permite leer y listar **solo** el bucket `reportes`. Para listar se necesita el ARN del bucket; para leer objetos, el de su contenido (`/*`):

`seguridad/politica.json`

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:ListBucket"],
      "Resource": ["arn:aws:s3:::reportes", "arn:aws:s3:::reportes/*"]
    }
  ]
}
```

```bash
pa=$(aws iam create-policy --policy-name SoloLeerReportes --policy-document file://politica.json --query Policy.Arn --output text)
echo $pa
aws iam attach-user-policy --user-name ana --policy-arn $pa && echo adjuntada
aws iam list-attached-user-policies --user-name ana --query 'AttachedPolicies[].PolicyName' --output text
```

```salida
arn:aws:iam::000000000000:policy/SoloLeerReportes
adjuntada
SoloLeerReportes
```

(Si saltaste el tema 1, crea antes el usuario: `aws iam create-user --user-name ana`.)

**Ejemplo 2 · Preguntar al simulador**

`simulate-principal-policy` responde, para un usuario, qué pasaría con cada acción:

```bash
aws iam simulate-principal-policy --policy-source-arn arn:aws:iam::000000000000:user/ana --action-names s3:GetObject s3:PutObject s3:DeleteObject --resource-arns arn:aws:s3:::reportes/informe.pdf --query 'EvaluationResults[].[EvalActionName,EvalDecision]' --output text
```

```salida
s3:GetObject	allowed
s3:PutObject	implicitDeny
s3:DeleteObject	implicitDeny
```

`GetObject` se permite porque la política lo dice. `PutObject` y `DeleteObject` son **`implicitDeny`**: nadie los permitió. Con esta herramienta compruebas tus políticas **antes** de usarlas.

**Ejemplo 3 · Otro recurso, otra respuesta**

La política solo habla del bucket `reportes`. Si ana lee en otro bucket:

```bash
aws iam simulate-principal-policy --policy-source-arn arn:aws:iam::000000000000:user/ana --action-names s3:GetObject --resource-arns arn:aws:s3:::finanzas/balance.xlsx --query 'EvaluationResults[].EvalDecision' --output text
```

```salida
implicitDeny
```

El mismo permiso (`GetObject`) pero sobre `finanzas` se deniega: el `Resource` lo acota.

**Ejemplo 4 · Un Deny explícito gana**

Añadimos al grupo una política que **prohíbe** leer un archivo concreto, aunque otra política lo permita:

`seguridad/prohibir.json`

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Deny",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::reportes/secreto.pdf"
    }
  ]
}
```

```bash
aws iam put-user-policy --user-name ana --policy-name ProhibirSecreto --policy-document file://prohibir.json
aws iam simulate-principal-policy --policy-source-arn arn:aws:iam::000000000000:user/ana --action-names s3:GetObject --resource-arns arn:aws:s3:::reportes/secreto.pdf --query 'EvaluationResults[].EvalDecision' --output text
aws iam simulate-principal-policy --policy-source-arn arn:aws:iam::000000000000:user/ana --action-names s3:GetObject --resource-arns arn:aws:s3:::reportes/informe.pdf --query 'EvaluationResults[].EvalDecision' --output text
```

```salida
explicitDeny
allowed
```

`secreto.pdf` queda en **`explicitDeny`** aunque la primera política permitía leer todo `reportes/*`. `informe.pdf` sigue permitido. `put-user-policy` crea una política **en línea** (*inline*): vive dentro del usuario y desaparece con él, a diferencia de la política administrada del ejemplo 1, que se puede adjuntar a muchos.

#### Comprueba que funciona

1. Crea una política que permita solo `s3:ListBucket` sobre el bucket `reportes` y adjúntala a `luis`.
2. Con el simulador, comprueba que `luis` puede listar pero no leer objetos.
3. **Rompe y comprueba · 2 min:** predice qué pasa si en `Action` pones `"s3:*"` y en `Resource` pones `"*"`. El simulador responde `allowed` para `s3:PutObject`, `s3:DeleteBucket` y toda otra acción de S3 sobre cualquier recurso (y `implicitDeny` para `ec2:RunInstances`, que no mencionaste): es el permiso total sobre S3, lo contrario del mínimo privilegio. Compruébalo y, después, vuelve a una política acotada.

**Si no ves eso:** si el simulador responde `implicitDeny` y esperabas `allowed`, revisa que el `Resource` coincida con el recurso consultado (el bucket y su contenido llevan ARN distintos) y que la política esté adjunta (`list-attached-user-policies`); si `create-policy` dice `MalformedPolicyDocument`, el JSON tiene un error de sintaxis o falta `Version`.

### Tema 3: Roles y STS: permisos temporales · Experto · 50 min

#### Explicación

Las claves de acceso de un usuario **duran para siempre**: si se filtran, sirven hasta que alguien las revoque. Para que un programa o una persona tenga permisos **solo por un rato**, AWS usa **roles**.

Un **rol** es una identidad **sin contraseña ni claves** a la que otros pueden **asumir** (ponerse su sombrero) temporalmente. Tiene dos políticas distintas:

- **Política de confianza** (*trust policy*): dice **quién puede asumir** el rol. Es una política con `Principal` (por ejemplo, el servicio Lambda, o tu cuenta).
- **Políticas de permisos**: dicen **qué puede hacer** quien lo asume (como en el tema 2).

Para asumir un rol se llama a **STS** (*Security Token Service*) con `assume-role`. Devuelve **credenciales temporales**: ID, secreto y un **token de sesión**, que **caducan** (de 15 minutos a 12 horas). Cuando vencen dejan de servir solas; no hay nada que revocar.

Los roles son la forma correcta de dar permisos a servicios de AWS: una función Lambda no lleva claves, **asume un rol** (módulo 7).

#### Ejemplos

```animacion
fl05-roles
```

![Captura real: se crea el rol auditor con su política de confianza y assume-role devuelve credenciales temporales y el ARN de la sesión](./figures/m05-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Política de confianza | Dice quién puede asumir el rol | Cualquiera, o nadie, podría asumirlo |
| Política de permisos | Dice qué puede hacer el rol | Asumirlo no serviría de nada |
| `assume-role` | Entrega credenciales temporales | Habría que repartir claves permanentes |
| Token de sesión | Acompaña a las credenciales temporales | Las credenciales temporales no se aceptan |
| Caducidad | Limita el daño si se filtran | Una filtración dura para siempre |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Crear un rol para un servicio**

La política de confianza dice que **el servicio Lambda** puede asumir este rol:

`seguridad/confianza-lambda.json`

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
aws iam create-role --role-name rol-lambda --assume-role-policy-document file://confianza-lambda.json --query Role.Arn --output text
aws iam attach-role-policy --role-name rol-lambda --policy-arn arn:aws:iam::000000000000:policy/SoloLeerReportes && echo adjuntada
aws iam list-attached-role-policies --role-name rol-lambda --query 'AttachedPolicies[].PolicyName' --output text
```

```salida
arn:aws:iam::000000000000:role/rol-lambda
adjuntada
SoloLeerReportes
```

Este es el rol que usará una función Lambda para leer el bucket `reportes`, y nada más.

**Ejemplo 2 · Un rol que puede asumir la propia cuenta**

Para practicar `assume-role` creamos un rol cuya confianza es **la cuenta** (cualquier identidad de ella, con permiso para asumir):

`seguridad/confianza-cuenta.json`

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": { "AWS": "arn:aws:iam::000000000000:root" },
      "Action": "sts:AssumeRole"
    }
  ]
}
```

```bash
aws iam create-role --role-name auditor --assume-role-policy-document file://confianza-cuenta.json --query Role.RoleName --output text
aws iam list-roles --query 'Roles[].RoleName' --output text | tr '\t' '\n' | sort
```

```salida
auditor
auditor
rol-lambda
```

**Ejemplo 3 · Asumir el rol**

`assume-role` pide el ARN del rol y un nombre para la sesión (se usa para saber quién actuó, en los registros):

```bash
aws sts assume-role --role-arn arn:aws:iam::000000000000:role/auditor --role-session-name sesion-prueba --duration-seconds 900 --query '[length(Credentials.AccessKeyId),length(Credentials.SessionToken)>`0`,AssumedRoleUser.Arn]' --output text
```

```salida
20	True	arn:aws:sts::000000000000:assumed-role/auditor/sesion-prueba
```

Recibiste un ID de 20 caracteres, un token de sesión y un ARN nuevo: `assumed-role/auditor/sesion-prueba`. Esa es la identidad temporal.

**Ejemplo 4 · Usar las credenciales temporales**

Las tres credenciales (ID, secreto, token) se exportan y la CLI pasa a actuar como el rol:

```bash
cred=$(aws sts assume-role --role-arn arn:aws:iam::000000000000:role/auditor --role-session-name sesion-dos --query 'Credentials.[AccessKeyId,SecretAccessKey,SessionToken]' --output text)
AWS_ACCESS_KEY_ID=$(echo "$cred" | cut -f1) AWS_SECRET_ACCESS_KEY=$(echo "$cred" | cut -f2) AWS_SESSION_TOKEN=$(echo "$cred" | cut -f3) aws sts get-caller-identity --query Arn --output text
aws sts get-caller-identity --query Arn --output text
```

```salida
arn:aws:sts::000000000000:assumed-role/auditor/sesion-dos
arn:aws:iam::000000000000:root
```

La primera llamada, con las credenciales temporales, dice que eres el rol `auditor` (sesión `sesion-dos`). La segunda, sin ellas, vuelve a ser la cuenta raíz. En AWS real, esas credenciales dejan de funcionar solas al caducar.

#### Comprueba que funciona

1. Crea un rol `lector` cuya política de confianza permita a tu cuenta asumirlo.
2. Asúmelo con `assume-role` y comprueba con `get-caller-identity` que actúas como `assumed-role/lector/…`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si asumes un rol que no existe. STS responde `AccessDenied` y no entrega credenciales. Compruébalo con `--role-arn arn:aws:iam::000000000000:role/fantasma --role-session-name sesion`.

**Si no ves eso:** si `assume-role` falla, revisa que el ARN del rol esté bien escrito y que la política de confianza permita a tu identidad (el `Principal`); si `get-caller-identity` sigue mostrando `root`, las variables temporales no se aplicaron al comando: deben ir en la **misma línea**, antes de `aws`.

### Tema 4: KMS: cifrar con claves administradas · Experto · 50 min

#### Explicación

**Cifrar** es convertir datos legibles en un galimatías que solo se puede leer con una **clave**. **KMS** (*Key Management Service*) es el servicio que **crea y guarda las claves de cifrado**, de modo que **nunca salen** de él: tu programa le pasa los datos, KMS cifra o descifra y devuelve el resultado. Quien no tenga permiso sobre la clave (tema 2) no puede descifrar, aunque robe los datos.

Conceptos:

- **Clave KMS** (*CMK*): la clave maestra. Se identifica por un **ID** (un UUID de 36 caracteres) y se le pueden poner **alias** legibles (`alias/tienda`).
- **`encrypt` / `decrypt`**: cifran y descifran datos pequeños (hasta 4 KB). Sirven para secretos cortos.
- **Clave de datos** (*data key*) y **cifrado de sobre** (*envelope encryption*): para archivos grandes no se manda todo a KMS. Se pide una **clave de datos**: KMS entrega dos copias, una **en claro** y otra **cifrada** con tu clave maestra. Cifras el archivo localmente con la copia en claro, la **tiras**, y guardas junto al archivo la copia cifrada. Para leerlo, KMS descifra la clave de datos y con ella abres el archivo.
- Una clave se puede **desactivar** (se deja de poder usar, reversible) o programar su **borrado** (con un plazo de 7 a 30 días antes de ser definitivo).

#### Ejemplos

```animacion
fl05-kms
```

![Captura real: se crea la clave con alias, se cifra un texto, se descifra y se pide una clave de datos de 32 bytes](./figures/m05-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Clave KMS | Guarda la clave maestra fuera de tu código | La clave viviría en tu programa y podría filtrarse |
| Alias | Nombre estable y legible | Habría que recordar un UUID |
| Clave de datos | Permite cifrar archivos grandes localmente | Todo el archivo viajaría a KMS (límite 4 KB) |
| Copia cifrada de la clave | Se guarda junto al archivo | No podrías recuperar la clave para abrirlo |
| Desactivar la clave | Corta el acceso sin borrar | La única opción sería el borrado |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Crear una clave con alias**

```bash
k=$(aws kms create-key --description "clave de la tienda" --query KeyMetadata.KeyId --output text)
echo ${#k}
aws kms create-alias --alias-name alias/tienda --target-key-id $k && echo alias-creado
aws kms list-aliases --query "Aliases[?AliasName=='alias/tienda'].AliasName" --output text
```

```salida
36
alias-creado
alias/tienda
```

`${#k}` cuenta los caracteres del ID: 36, un UUID. Ya puedes llamar a la clave por su alias.

**Ejemplo 2 · Cifrar y descifrar**

`encrypt` recibe los datos (en un archivo, con `fileb://`, que significa «binario») y devuelve el texto cifrado en base64. `decrypt` lo revierte; no hay que decirle qué clave usar, porque el texto cifrado ya la lleva dentro:

```bash
printf 'secreto123' > texto.txt
aws kms encrypt --key-id alias/tienda --plaintext fileb://texto.txt --query CiphertextBlob --output text | base64 -d > texto.enc
aws kms decrypt --ciphertext-blob fileb://texto.enc --query Plaintext --output text | base64 -d; echo
wc -c < texto.txt | tr -d ' '
```

```salida
secreto123
10
```

Se cifró `secreto123` (10 bytes) y se recuperó idéntico. El archivo `texto.enc` es ilegible: sin acceso a la clave no se puede abrir.

**Ejemplo 3 · Una clave de datos (cifrado de sobre)**

```bash
aws kms generate-data-key --key-id alias/tienda --key-spec AES_256 --query '[length(Plaintext),length(CiphertextBlob)]' --output text
```

```salida
44	188
```

Devuelve **dos copias** de una clave AES de 256 bits (32 bytes): la de `Plaintext` (44 caracteres en base64) para cifrar tu archivo y tirarla, y la `CiphertextBlob` (cifrada por KMS) para guardarla junto al archivo. Con este patrón, KMS maneja claves pequeñas y tú cifras archivos de cualquier tamaño.

**Ejemplo 4 · Desactivar la clave**

```bash
aws kms disable-key --key-id $k && echo desactivada
aws kms encrypt --key-id alias/tienda --plaintext fileb://texto.txt 2>&1 | grep -o "DisabledException"
aws kms enable-key --key-id $k && echo reactivada
aws kms encrypt --key-id alias/tienda --plaintext fileb://texto.txt --query 'length(CiphertextBlob)>`0`' --output text
```

```salida
desactivada
DisabledException
reactivada
True
```

`disable-key` y `enable-key` piden el **ID** de la clave, no el alias. Con la clave desactivada, nadie cifra con ella: `DisabledException`. Es reversible. Esto es útil si sospechas que una clave está en riesgo: la apagas, investigas y decides. El borrado definitivo (`schedule-key-deletion`) exige esperar 7 días como mínimo.

#### Comprueba que funciona

1. Crea una clave con alias `alias/respaldos` y cifra un archivo de texto pequeño.
2. Descífralo y comprueba que el contenido es idéntico con `diff`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si modificas un solo byte del archivo cifrado y lo descifras. KMS lo rechaza (`InvalidCiphertextException`): el texto cifrado está protegido contra alteraciones. Compruébalo con `printf 'x' >> texto.enc`.

**Si no ves eso:** si `encrypt` dice `NotFoundException`, el alias no existe o está mal escrito (debe empezar por `alias/`); si `decrypt` imprime algo ilegible, olvidaste el `| base64 -d` final (KMS devuelve el texto en base64).

**Para ir más allá:** [Guía de IAM](https://docs.aws.amazon.com/IAM/latest/UserGuide/introduction.html) · [Elementos de una política](https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_elements.html) · [Roles y STS](https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles.html) · [Guía de KMS](https://docs.aws.amazon.com/kms/latest/developerguide/overview.html)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: cl5-iam
pregunta: IAM en AWS gestiona...
opciones:
- El almacenamiento
- [x] Identidades y permisos: quién puede hacer qué sobre qué recursos
- La red solamente
- Las facturas
pista: Identity and Access Management.
paso: Todo acceso en AWS pasa por permisos.
paso: IAM define identidades (usuarios, roles) y políticas de permisos.
```

```practica
id: cl5-minimo
pregunta: El principio que debe guiar los permisos IAM es...
opciones:
- Dar acceso total por comodidad
- [x] Mínimo privilegio: solo los permisos estrictamente necesarios
- Sin permisos a nadie
- Permisos por antigüedad
pista: Ni más ni menos de lo necesario.
paso: Permisos de más amplían el daño de una credencial filtrada.
paso: El mínimo privilegio concede solo lo que cada identidad necesita.
```
