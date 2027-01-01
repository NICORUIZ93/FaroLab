# Módulo 10: CloudFormation: tu infraestructura escrita en un archivo

**Objetivo:** aprender **CloudFormation**, el servicio que crea **recursos de la nube a partir de un archivo**: en vez de teclear diez comandos `aws ...` y acordarte de ellos, escribes una **plantilla** y CloudFormation crea, cambia y borra todo junto como una unidad llamada **pila** (*stack*).

Necesitas Docker y la AWS CLI v2 (capítulo 0). El «Punto de partida» levanta Floci desde cero, así que puedes empezar este módulo sin haber hecho otro. Trabajas en `~/labs/cloud/aurora/plantillas`. Cada salida es la que dio Floci 2.7.0 al ejecutar el ejemplo.

> **Qué hace Floci aquí y qué no:** Floci interpreta las plantillas de verdad: crea los recursos (colas, tablas, buckets, temas, parámetros), resuelve `!Ref`, `!Sub`, `!GetAtt`, `!ImportValue`, condiciones y mapeos, reemplaza lo que haya que reemplazar y hace **rollback** si algo falla. Es más permisivo que AWS en dos cosas que verás: no valida `AllowedValues` de un parámetro y no se queja de una referencia a algo que no existe. En AWS real ambas darían error: valida siempre tus plantillas allí.

**Vienes de:** [Módulo 9: CloudWatch: registros, métricas y alarmas](/curso/cloud/9).

**Sigues con:** [Módulo 11: Step Functions: flujos de trabajo con pasos, decisiones y reintentos](/curso/cloud/11).

## Punto de partida

Crea la carpeta de trabajo, el archivo de Compose de Floci y las cuatro variables de la AWS CLI.

`plantillas/docker-compose.yml`

```yaml
# Fija la versión del emulador para reproducibilidad y expone el gateway único en 4566.
# docker.sock habilita contenedores auxiliares cuando el laboratorio lo requiere; no usar en producción.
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
cd ~/labs/cloud/aurora/plantillas
docker rm -f floci > /dev/null 2>&1   # quita el Floci que haya quedado de otro módulo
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

### Tema 1: Tu primera plantilla y tu primera pila · Fundamentos · 45 min

#### Explicación

Imagina que montas un entorno: un bucket para archivos, una tabla para clientes y una cola para tareas. Con comandos sueltos tienes que recordar el orden, los nombres y cómo deshacerlo. Con CloudFormation lo describes **una vez** en un archivo YAML:

- **Plantilla**: el archivo que dice *qué quieres* (no *cómo* hacerlo).
- **Pila** (*stack*): lo que CloudFormation crea al leer la plantilla: todos los recursos juntos, con un nombre.
- **Recurso**: cada pieza, con un **nombre lógico** (`Bucket`), un **tipo** (`AWS::S3::Bucket`) y sus **propiedades**.
- **Salidas** (*Outputs*): valores que la pila te devuelve al terminar, como el nombre del bucket.

La gran ventaja: **borrar la pila borra todos sus recursos**, y crear la misma plantilla otra vez recrea el mismo entorno. Eso se llama *infraestructura como código*.

#### Ejemplos

```animacion
fl10-primera-pila
```

![Captura real: create-stack crea bucket, tabla y cola; describe-stack-resources lista los tres recursos](./figures/m10-tema1-terminal.png)

**Ejemplo 1 · Escribir la plantilla**

`plantillas/tienda.yaml`

```yaml
# PAY_PER_REQUEST evita provisionar capacidad fija y cobra solo por uso ante cargas impredecibles.
# Outputs con !Ref y !GetAtt exponen nombres y ARNs generados sin codificarlos en otras pilas.
Resources:
  Bucket:
    Type: AWS::S3::Bucket
    Properties:
      BucketName: datos-tienda
  Tabla:
    Type: AWS::DynamoDB::Table
    Properties:
      TableName: clientes
      BillingMode: PAY_PER_REQUEST
      AttributeDefinitions:
        - AttributeName: id
          AttributeType: S
      KeySchema:
        - AttributeName: id
          KeyType: HASH
  Cola:
    Type: AWS::SQS::Queue
    Properties:
      QueueName: tareas
Outputs:
  NombreBucket:
    Value: !Ref Bucket
  ArnTabla:
    Value: !GetAtt Tabla.Arn
```

`!Ref Bucket` devuelve el nombre del bucket; `!GetAtt Tabla.Arn` devuelve un atributo (el ARN, la «dirección» completa de la tabla).

**Ejemplo 2 · Crear la pila**

```bash
aws cloudformation create-stack --stack-name tienda --template-body file://tienda.yaml --query 'length(StackId)>`0`' --output text
aws cloudformation wait stack-create-complete --stack-name tienda
aws cloudformation describe-stacks --stack-name tienda --query 'Stacks[0].StackStatus' --output text
```

```salida
True
CREATE_COMPLETE
```

`create-stack` empieza a crear y devuelve enseguida; `wait` espera hasta que termina. El estado `CREATE_COMPLETE` significa que todo se creó.

**Ejemplo 3 · Ver lo que se creó**

```bash
aws cloudformation describe-stack-resources --stack-name tienda --query 'StackResources[].[LogicalResourceId,ResourceType,ResourceStatus]' --output text
aws cloudformation describe-stacks --stack-name tienda --query 'Stacks[0].Outputs[].[OutputKey,OutputValue]' --output text
```

```salida
Bucket	AWS::S3::Bucket	CREATE_COMPLETE
Tabla	AWS::DynamoDB::Table	CREATE_COMPLETE
Cola	AWS::SQS::Queue	CREATE_COMPLETE
NombreBucket	datos-tienda
ArnTabla	arn:aws:dynamodb:us-east-1:000000000000:table/clientes
```

Tres recursos creados y dos salidas. Los recursos existen de verdad: puedes usarlos con los comandos de los módulos 1 a 3.

**Ejemplo 4 · Comprobar los recursos y borrar la pila**

```bash
aws s3 ls | awk '{print $3}'
aws dynamodb list-tables --query 'TableNames' --output text
aws sqs list-queues --query 'QueueUrls' --output text
aws cloudformation delete-stack --stack-name tienda
aws cloudformation wait stack-delete-complete --stack-name tienda
aws dynamodb list-tables --query 'length(TableNames)' --output text
```

```salida
datos-tienda
clientes
http://localhost:4566/000000000000/tareas
0
```

Un solo `delete-stack` borró bucket, tabla y cola. Sin CloudFormation habrías tenido que borrarlos uno a uno y sin olvidar ninguno.

#### Comprueba que funciona

1. Crea una pila `prueba` con una plantilla de **una sola cola** y comprueba que la cola existe.
2. Mira las salidas de la pila `tienda` (créala de nuevo si la borraste).
3. **Rompe y comprueba · 2 min:** predice qué pasa si creas una pila con un nombre que ya existe. CloudFormation responde `AlreadyExistsException`: el nombre de una pila es único. Compruébalo repitiendo `create-stack` con `--stack-name tienda` mientras exista.

**Si no ves eso:** si `describe-stacks` dice que la pila no existe, el nombre está mal escrito; si el estado es `ROLLBACK_COMPLETE`, algo falló al crear (el tema 4 enseña a diagnosticarlo).

### Tema 2: Parámetros y salidas: la misma plantilla en varios entornos · Aplicación · 50 min

#### Explicación

Hay una regla de oro: **no copies la plantilla** para cada entorno (`dev`, `prod`). Escribe **una** plantilla con **parámetros** y crea una pila distinta por entorno. Piezas nuevas:

- **`Parameters`**: valores que decides al crear la pila (`Entorno=prod`), con un valor por defecto opcional.
- **`!Sub "pedidos-${Entorno}"`**: sustituye variables dentro de un texto.
- **`!Ref Parametro`**: el valor del parámetro (o el identificador de un recurso).
- **Exportaciones** (`Export`): una pila publica un valor con un nombre; otra pila lo lee con **`!ImportValue`**. Así una pila de «redes» puede ser usada por una de «aplicación».
- **Pseudoparámetros**: valores que da CloudFormation, como `${AWS::StackName}`, el nombre de la pila.

#### Ejemplos

```animacion
fl10-parametros
```

![Captura real: la misma plantilla crea pedidos-dev y pedidos-prod; la segunda pila importa la cola de la primera](./figures/m10-tema2-terminal.png)

**Ejemplo 1 · Una plantilla con parámetro**

`plantillas/pedidos.yaml`

```yaml
# Parametrizar Entorno evita duplicar plantillas entre dev y prod y previene colisiones de nombres.
# Exportar con ${AWS::StackName} define un contrato estable entre pilas sin acoplar nombres físicos.
Parameters:
  Entorno:
    Type: String
    Default: dev
Resources:
  Cola:
    Type: AWS::SQS::Queue
    Properties:
      QueueName: !Sub "pedidos-${Entorno}"
  Tema:
    Type: AWS::SNS::Topic
    Properties:
      TopicName: !Sub "avisos-${Entorno}"
Outputs:
  Cola:
    Value: !GetAtt Cola.Arn
    Export:
      Name: !Sub "${AWS::StackName}-cola"
```

**Ejemplo 2 · Dos pilas, una plantilla**

```bash
aws cloudformation create-stack --stack-name web-dev --template-body file://pedidos.yaml > /dev/null
aws cloudformation create-stack --stack-name web-prod --template-body file://pedidos.yaml --parameters ParameterKey=Entorno,ParameterValue=prod > /dev/null
aws cloudformation wait stack-create-complete --stack-name web-dev
aws cloudformation wait stack-create-complete --stack-name web-prod
aws sqs list-queues --query 'QueueUrls' --output text | tr '\t' '\n' | sort
aws sns list-topics --query 'Topics[].TopicArn' --output text | tr '\t' '\n' | sort
```

```salida
http://localhost:4566/000000000000/pedidos-dev
http://localhost:4566/000000000000/pedidos-prod
arn:aws:sns:us-east-1:000000000000:avisos-dev
arn:aws:sns:us-east-1:000000000000:avisos-prod
```

La pila `web-dev` usó el valor por defecto (`dev`) y `web-prod` recibió `prod`. Mismo archivo, dos entornos separados.

**Ejemplo 3 · Ver lo exportado**

```bash
aws cloudformation list-exports --query 'Exports[].[Name,Value]' --output text | sort
```

```salida
web-dev-cola	arn:aws:sqs:us-east-1:000000000000:pedidos-dev
web-prod-cola	arn:aws:sqs:us-east-1:000000000000:pedidos-prod
```

Cada pila exportó su cola con un nombre propio (`web-dev-cola`, `web-prod-cola`) gracias a `${AWS::StackName}`.

**Ejemplo 4 · Usar lo exportado desde otra pila**

`plantillas/consumidor.yaml`

```yaml
# !ImportValue crea una dependencia explícita: CloudFormation impide borrar el export mientras esté en uso.
Resources:
  Consumidor:
    Type: AWS::SQS::Queue
    Properties:
      QueueName: consumidor
      Tags:
        - Key: origen
          Value: !ImportValue web-dev-cola
```

```bash
aws cloudformation create-stack --stack-name uso --template-body file://consumidor.yaml > /dev/null
aws cloudformation wait stack-create-complete --stack-name uso
aws sqs list-queue-tags --queue-url http://localhost:4566/000000000000/consumidor --query Tags.origen --output text
```

```salida
arn:aws:sqs:us-east-1:000000000000:pedidos-dev
```

La pila `uso` leyó el ARN de la cola de `web-dev` sin que lo copiaras a mano. En AWS real, una pila no se puede borrar mientras otra importe uno de sus valores exportados.

#### Comprueba que funciona

1. Crea una tercera pila `web-qa` con `Entorno=qa` y comprueba que aparece su cola `pedidos-qa`.
2. Lista las exportaciones y comprueba que hay tres (`web-dev-cola`, `web-prod-cola`, `web-qa-cola`).
3. **Rompe y comprueba · 2 min:** predice qué pasa si borras `web-dev` mientras `uso` importa su cola. Floci la borra sin quejarse: la cola `pedidos-dev` y la exportación `web-dev-cola` desaparecen. **En AWS real no te dejaría**: una pila no puede borrarse mientras otra use sus exportaciones. Compruébalo con `list-exports` y `list-queues`; por eso, en AWS real, se borra primero la pila que **usa** y después la que **exporta**.

**Si no ves eso:** si falta una cola, espera con `wait stack-create-complete`; si `!ImportValue` falla, la pila exportadora aún no existe o el nombre de la exportación no coincide letra por letra.

### Tema 3: Cambiar una pila: actualizaciones y conjuntos de cambios · Aplicación · 50 min

#### Explicación

Tu infraestructura **cambia**: añades un recurso, quitas otro, renombras algo. Con CloudFormation editas la plantilla y se la entregas a la pila, que calcula **qué hay que cambiar**:

- **`update-stack`**: aplica la plantilla nueva directamente.
- **Conjunto de cambios** (*change set*): una **vista previa** antes de aplicar. Te dice qué se va a **Add** (añadir), **Modify** (modificar) o **Remove** (quitar), y si un cambio exige **reemplazar** el recurso (borrarlo y crearlo de nuevo con otro nombre). Se revisa y, si todo está bien, se **ejecuta**.
- **Reemplazo**: algunas propiedades (como el **nombre de una cola**) no se pueden cambiar en sitio; para cambiarlas hay que crear un recurso nuevo y borrar el viejo. Con datos dentro, eso puede significar **perderlos**: por eso existe la vista previa.

#### Ejemplos

```animacion
fl10-cambios
```

![Captura real: el conjunto de cambios anuncia Cola Modify, Reg Add, Tema Remove; al ejecutarlo la cola se renombra y el tema desaparece](./figures/m10-tema3-terminal.png)

**Ejemplo 1 · La plantilla nueva**

Usamos las pilas del tema 2. La versión 2 cambia el nombre de la cola, **quita** el tema y **añade** un parámetro de SSM (módulo 6):

`plantillas/pedidos-v2.yaml`

```yaml
# Mantiene el Export con el mismo nombre para no romper pilas consumidoras al aplicar el change set.
# Renombrar la cola implica reemplazo; por eso conviene previsualizar el impacto antes de desplegar.
Parameters:
  Entorno:
    Type: String
    Default: dev
Resources:
  Cola:
    Type: AWS::SQS::Queue
    Properties:
      QueueName: !Sub "pedidos2-${Entorno}"
  Reg:
    Type: AWS::SSM::Parameter
    Properties:
      Name: /web/modo
      Type: String
      Value: v1
Outputs:
  Cola:
    Value: !GetAtt Cola.Arn
    Export:
      Name: !Sub "${AWS::StackName}-cola"
```

**Ejemplo 2 · Crear la vista previa**

```bash
aws cloudformation create-change-set --stack-name web-dev --change-set-name v2 --template-body file://pedidos-v2.yaml --query 'length(Id)>`0`' --output text
aws cloudformation wait change-set-create-complete --stack-name web-dev --change-set-name v2
aws cloudformation describe-change-set --stack-name web-dev --change-set-name v2 --query 'Changes[].ResourceChange.[LogicalResourceId,Action,Replacement]' --output text | sort
```

```salida
True
Cola	Modify	True
Reg	Add	None
Tema	Remove	None
```

La vista previa dice: `Cola` se **modifica** con reemplazo (nombre nuevo), `Reg` se **añade**, `Tema` se **quita**. **Todavía no ha cambiado nada:** comprobémoslo.

**Ejemplo 3 · Nada ha cambiado aún**

```bash
aws sqs list-queues --query 'QueueUrls' --output text | tr '\t' '\n' | sort | grep dev
aws sns list-topics --query 'Topics[].TopicArn' --output text | tr '\t' '\n' | sort | grep dev
```

```salida
http://localhost:4566/000000000000/pedidos-dev
arn:aws:sns:us-east-1:000000000000:avisos-dev
```

Sigue la cola vieja (`pedidos-dev`) y el tema `avisos-dev`. El conjunto de cambios es solo una propuesta.

**Ejemplo 4 · Ejecutar el cambio**

```bash
aws cloudformation execute-change-set --stack-name web-dev --change-set-name v2
aws cloudformation wait stack-update-complete --stack-name web-dev
aws sqs list-queues --query 'QueueUrls' --output text | tr '\t' '\n' | sort | grep dev
aws sns list-topics --query 'Topics[].TopicArn' --output text | tr '\t' '\n' | sort | grep -c dev
aws ssm get-parameter --name /web/modo --query Parameter.Value --output text
```

```salida
http://localhost:4566/000000000000/pedidos2-dev
0
v1
```

Ahora existe `pedidos2-dev` (la vieja desapareció), el tema `avisos-dev` ya no está (cuenta 0) y apareció el parámetro `/web/modo`. Todo salió de editar un archivo.

#### Comprueba que funciona

1. Crea otro conjunto de cambios que **solo cambie el valor** de `/web/modo` a `v2`: la acción debería ser `Modify` **sin** reemplazo.
2. **Rompe y comprueba · 2 min:** predice qué pasa con los recursos de `web-prod`, que **no** tocaste. No cambian: cada pila es independiente. Compruébalo listando las colas: `pedidos-prod` sigue igual.

**Si no ves eso:** si `execute-change-set` falla, el conjunto de cambios aún no está listo (usa `wait change-set-create-complete`); si no ves un reemplazo donde lo esperabas, mira la columna `Replacement`: solo es `True` cuando la propiedad no se puede cambiar en sitio.

### Tema 4: Condiciones, mapeos y qué hacer cuando algo falla · Experto · 55 min

#### Explicación

Plantillas de verdad necesitan decisiones y gestionar fallos:

- **Mapeos** (`Mappings`): una tabla de valores fija dentro de la plantilla (`dev` → 120, `prod` → 600), que se lee con `!FindInMap`.
- **Condiciones** (`Conditions`): decisiones de sí/no a partir de parámetros (`EsProd`). Un recurso con `Condition: EsProd` **solo se crea en producción**.
- **Rollback**: si **un solo recurso** falla al crear la pila, CloudFormation **deshace todo** lo que ya había creado y deja la pila en `ROLLBACK_COMPLETE`. Nunca queda una pila a medias.
- Una pila en `ROLLBACK_COMPLETE` **no se puede reutilizar**: hay que borrarla y crearla de nuevo con la plantilla corregida.

#### Ejemplos

```animacion
fl10-condiciones
```

![Captura real: la pila en dev crea una cola y en prod crea además extra-prod; una plantilla con una cola inválida termina en ROLLBACK_COMPLETE](./figures/m10-tema4-terminal.png)

**Ejemplo 1 · Plantilla con mapeo y condición**

`plantillas/entornos.yaml`

```yaml
# Mappings y Conditions evitan mantener plantillas distintas por entorno y limitan recursos extra a prod.
# Mayor retención en prod protege mensajes ante fallos; en dev se acorta para pruebas rápidas.
Parameters:
  Entorno:
    Type: String
Conditions:
  EsProd: !Equals [!Ref Entorno, prod]
Mappings:
  Retencion:
    dev:
      Segundos: 120
    prod:
      Segundos: 600
Resources:
  Cola:
    Type: AWS::SQS::Queue
    Properties:
      QueueName: !Sub "q-${Entorno}"
      MessageRetentionPeriod: !FindInMap [Retencion, !Ref Entorno, Segundos]
  Extra:
    Type: AWS::SQS::Queue
    Condition: EsProd
    Properties:
      QueueName: extra-prod
```

`MessageRetentionPeriod` es cuánto tiempo guarda la cola los mensajes; su valor sale del mapeo según el entorno.

**Ejemplo 2 · En desarrollo**

```bash
aws cloudformation create-stack --stack-name ent --template-body file://entornos.yaml --parameters ParameterKey=Entorno,ParameterValue=dev > /dev/null
aws cloudformation wait stack-create-complete --stack-name ent
aws sqs list-queues --query 'QueueUrls' --output text | tr '\t' '\n' | sort | grep -E 'q-|extra'
aws sqs get-queue-attributes --queue-url http://localhost:4566/000000000000/q-dev --attribute-names MessageRetentionPeriod --query Attributes.MessageRetentionPeriod --output text
```

```salida
http://localhost:4566/000000000000/q-dev
120
```

En `dev` solo existe `q-dev`, con retención 120 (el valor del mapeo). La condición `EsProd` es falsa, así que `extra-prod` **no se creó**.

**Ejemplo 3 · Pasar a producción**

```bash
aws cloudformation update-stack --stack-name ent --template-body file://entornos.yaml --parameters ParameterKey=Entorno,ParameterValue=prod > /dev/null
aws cloudformation wait stack-update-complete --stack-name ent
aws sqs list-queues --query 'QueueUrls' --output text | tr '\t' '\n' | sort | grep -E 'q-|extra'
```

```salida
http://localhost:4566/000000000000/extra-prod
http://localhost:4566/000000000000/q-prod
```

Con `Entorno=prod` la condición es verdadera: aparece `extra-prod`, y la cola principal se reemplaza por `q-prod`. Una sola plantilla, dos formas.

**Ejemplo 4 · Cuando falla: rollback**

`plantillas/mala.yaml`

```yaml
# Retención inválida intencional (SQS exige mínimo 60 s) para forzar y observar el rollback atómico.
Resources:
  Cola:
    Type: AWS::SQS::Queue
    Properties:
      QueueName: mala
      MessageRetentionPeriod: 5
```

La retención mínima de una cola es 60 segundos, así que `5` es inválido:

```bash
aws cloudformation create-stack --stack-name falla --template-body file://mala.yaml > /dev/null
for i in $(seq 20); do s=$(aws cloudformation describe-stacks --stack-name falla --query 'Stacks[0].StackStatus' --output text); [ "$s" = ROLLBACK_COMPLETE ] && break; sleep 1; done; echo $s
aws cloudformation describe-stack-events --stack-name falla --query 'StackEvents[?ResourceStatus==`CREATE_FAILED`].ResourceStatusReason' --output text
aws sqs list-queues --query 'length(QueueUrls || `[]`)' --output text | grep -c mala
```

```salida
ROLLBACK_COMPLETE
Invalid value for the parameter MessageRetentionPeriod.
0
```

`describe-stack-events` dice la causa exacta del fallo. La cola `mala` no existe: el rollback lo deshizo todo. Para corregir, **borra la pila** y créala otra vez con la plantilla arreglada:

```bash
aws cloudformation delete-stack --stack-name falla
aws cloudformation wait stack-delete-complete --stack-name falla
aws cloudformation list-stacks --stack-status-filter ROLLBACK_COMPLETE --query 'length(StackSummaries)' --output text
```

```salida
0
```

#### Comprueba que funciona

1. Borra la pila `ent`, créala de nuevo con `Entorno=prod` y comprueba que existen **dos** colas (`q-prod` y `extra-prod`) en `list-queues`.
2. **Rompe y comprueba · 2 min:** predice qué pasa si borras la pila `ent` con `delete-stack`. Se borran **todos** sus recursos (`q-prod`, `extra-prod`) y desaparece la pila. Compruébalo con `list-queues`.

**Si no ves eso:** si una pila queda en `ROLLBACK_COMPLETE`, lee la causa en `describe-stack-events` (busca `CREATE_FAILED`), corrige la plantilla, borra la pila y créala de nuevo; si una condición no se cumple, comprueba que el parámetro llega con el valor exacto (`prod`, en minúsculas).

**Para ir más allá:** [Guía de CloudFormation](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/Welcome.html) · [Referencia de tipos de recursos](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-template-resource-type-ref.html) · [Funciones intrínsecas](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/intrinsic-function-reference.html) · [Conjuntos de cambios](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/using-cfn-updating-stacks-changesets.html)

### Tema 5: Terraform: infraestructura para cualquier nube · Experto · 50 min

#### Explicación

CloudFormation solo sirve en AWS. **Terraform** describe infraestructura en archivos `.tf` y sirve para muchas nubes y servicios. `init` descarga el proveedor, `plan` **muestra** qué cambiaría y `apply` lo hace.

Guarda lo que creó en un archivo de **estado**; en equipo va en un almacenamiento remoto con bloqueo, nunca en Git porque puede contener secretos. `plan` detecta además la **deriva**: cambios hechos a mano. OpenTofu es su alternativa de código abierto.

#### Ejemplos

```animacion
clx-terraform
```

**Preparación**

```bash
mkdir -p ~/labs/cloud/extra/terraform && cd ~/labs/cloud/extra/terraform
docker start floci 2>/dev/null || docker run -d --name floci -p 4566:4566 floci/floci:2.7.0
for i in $(seq 30); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
export AWS_ENDPOINT_URL=http://localhost:4566 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test AWS_DEFAULT_REGION=us-east-1
```

Instala Terraform desde developer.hashicorp.com y crea `main.tf`:

`main.tf`

```hcl
terraform {
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 6.0" }
  }
}

provider "aws" {
  region                      = "us-east-1"
  access_key                  = "test"
  secret_key                  = "test"
  s3_use_path_style           = true
  skip_credentials_validation = true
  skip_metadata_api_check     = true
  skip_requesting_account_id  = true
  endpoints {
    s3  = "http://localhost:4566"
    sqs = "http://localhost:4566"
  }
}

resource "aws_s3_bucket" "fotos" {
  bucket = "aurora-fotos"
}

resource "aws_sqs_queue" "pedidos" {
  name                       = "aurora-pedidos"
  visibility_timeout_seconds = 30
}
```

```bash
terraform init -no-color > init.log
terraform apply -auto-approve -no-color | tail -1
aws sqs set-queue-attributes --queue-url http://localhost:4566/000000000000/aurora-pedidos --attributes VisibilityTimeout=90
terraform plan -no-color | grep -E 'visibility|Plan:'
```

```salida
Apply complete! Resources: 2 added, 0 changed, 0 destroyed.
      ~ visibility_timeout_seconds        = 90 -> 30
Plan: 0 to add, 1 to change, 0 to destroy.
```

Para borrar lo creado: `terraform destroy`.

#### Comprueba que funciona

1. Terraform avisa de la diferencia antes de tocar nada.
2. **Rompe y comprueba · 3 min:** cambia la cola a mano con `aws sqs set-queue-attributes` y mira `plan`: propone devolverla a `30`.

**Si no ves eso:** si `apply` dice que el bucket ya existe, lo creó otra lección: cambia el nombre.

### Tema 6: AWS CDK: infraestructura con un lenguaje de programación · Experto · 45 min

#### Explicación

Escribir plantillas largas a mano cansa. Con **CDK** describes la infraestructura con TypeScript, JavaScript, Python o Java, con bucles y funciones; `synth` la traduce a **CloudFormation** y `deploy` la publica.

Los **constructos** traen valores seguros por defecto y permiten reutilizar piezas. Antes del primer despliegue, `bootstrap` crea los recursos que CDK necesita en la cuenta.

#### Ejemplos

```animacion
clx-cdk
```

**Preparación**

```bash
mkdir -p ~/labs/cloud/extra/cdk && cd ~/labs/cloud/extra/cdk
docker start floci 2>/dev/null || docker run -d --name floci -p 4566:4566 floci/floci:2.7.0
for i in $(seq 30); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
export AWS_ENDPOINT_URL=http://localhost:4566 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test AWS_DEFAULT_REGION=us-east-1
```

```bash
npm init -y > /dev/null
npm i aws-cdk-lib@2 constructs@10 aws-cdk@2
```

`app.js`

```js
const { App, Stack, CfnOutput } = require('aws-cdk-lib');
const sqs = require('aws-cdk-lib/aws-sqs');

const app = new App();
const stack = new Stack(app, 'ColasAurora');
for (const nombre of ['pedidos', 'correos']) {
  const cola = new sqs.Queue(stack, nombre, { queueName: `cdk-${nombre}` });
  new CfnOutput(stack, `url-${nombre}`, { value: cola.queueUrl });
}
```

```bash
npx cdk synth --app "node app.js" | grep QueueName
npx cdk bootstrap --app "node app.js"
npx cdk deploy --app "node app.js" --require-approval never
aws sqs list-queues --query QueueUrls --output text
```

```salida
      QueueName: cdk-pedidos
      QueueName: cdk-correos
... http://localhost:4566/000000000000/cdk-correos  http://localhost:4566/000000000000/cdk-pedidos
```

#### Comprueba que funciona

1. Dos colas salen de un solo bloque de código.
2. **Rompe y comprueba · 3 min:** añade `'pedidos'` repetido a la lista y ejecuta `synth`: falla con `There is already a Construct with name 'pedidos'`.

**Si no ves eso:** sin `AWS_ENDPOINT_URL`, CDK intentaría usar tu cuenta real.

## Autoevaluación del capítulo

```practica
id: cl10-cfn
pregunta: CloudFormation permite...
opciones:
- Crear recursos solo a mano en la consola
- [x] Definir la infraestructura como código en una plantilla, reproducible y versionable
- Escribir funciones Lambda
- Consultar DynamoDB
pista: Infraestructura como código (IaC).
paso: Crear recursos a clicks no es reproducible ni auditable.
paso: CloudFormation los declara en una plantilla que se versiona y aplica.
```

```practica
id: cl10-idempotente
pregunta: Aplicar la misma plantilla de CloudFormation dos veces...
opciones:
- Duplica todos los recursos
- [x] No crea duplicados: ajusta el stack al estado declarado (declarativo)
- Borra todo
- Falla siempre
pista: Declaras el estado final, no pasos.
paso: La plantilla describe el estado deseado del stack.
paso: Aplicarla de nuevo solo reconcilia diferencias, sin duplicar.
```
