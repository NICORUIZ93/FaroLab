# Módulo 18: El mapa completo: todos los servicios de AWS en Floci

**Objetivo:** conocer para qué sirve cada servicio de AWS que trae Floci, saber cuáles puedes practicar de verdad en tu computador y elegir el correcto cuando te describan un problema.

**Vienes de:** [Módulo 17: Datos en la nube: Athena, Glue, Kinesis y Firehose](/curso/cloud/17).

**Sigues con:** [Módulo 19: Contenedores en serio: ECR, EKS y autoescalado](/curso/cloud/19).

Nadie se aprende todos los servicios de AWS. En el trabajo se usan a fondo unos veinte, y del resto basta saber que existen. Este capítulo es un mapa: vuelve a él cuando oigas un nombre nuevo.

Probamos cada servicio contra Floci 2.7.0 el 24 de diciembre de 2026. La última columna dice lo que vimos, no lo que promete la publicidad.

## Punto de partida

`mapa/docker-compose.yml`

```yaml
name: aurora-mapa
services:
  floci:
    image: floci/floci:2.7.0
    container_name: floci
    ports: ["4566:4566"]
    volumes: ["/var/run/docker.sock:/var/run/docker.sock"]
    network_mode: bridge   # la red normal de Docker: así Floci arranca sus motores sin preparar una red propia
```

```bash
cd ~/labs/cloud/aurora/mapa
docker rm -f floci > /dev/null 2>&1   # quita el Floci que haya quedado de otro módulo
docker compose up -d > /dev/null 2>&1
for i in $(seq 40); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
export AWS_ENDPOINT_URL=http://localhost:4566 AWS_DEFAULT_REGION=us-east-1 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test AWS_PAGER=
echo listo
```

```salida
listo
```

## Aprende construyendo

### Tema 1: Cómo leer el mapa y cómo probar un servicio nuevo · Integración · 25 min

#### Explicación

Que un emulador «soporte» un servicio puede significar cosas muy distintas. Por eso el mapa usa seis marcas:

| Marca | Qué comprobamos | Servicios |
| --- | --- | --- |
| **Laboratorio** | Tiene un módulo del curso donde lo practicas | 50 |
| **Motor real** | Arranca un contenedor con el programa de verdad | 3 |
| **Actúa** | Hace su trabajo y vimos el efecto | 8 |
| **Guarda** | Creamos un recurso y lo volvimos a leer; no probamos que actúe | 55 |
| **Responde** | Contesta consultas; no creamos nada | 13 |
| **Simulado** | Devuelve una respuesta fija o inventada | 6 |
| **Parcial** | Faltan operaciones que intentamos usar | 5 |

**Guarda** sirve para practicar comandos y plantillas de CloudFormation. No sirve para confirmar que algo protege: un WAF guardado no demuestra que bloquee ataques.

La regla para cualquier servicio nuevo es la misma que usamos aquí: **crea, vuelve a leer y busca el efecto**. Si no hay efecto, no lo des por probado.

#### Ejemplos

```animacion
cl18-crear-leer-efecto
```

**Ejemplo 1 · Qué trae tu versión**

```bash
curl -s localhost:4566/_floci/health > salud.json
python3 -c "import json; s = json.load(open('salud.json')); print(s['version'], '·', len(s['services']), 'servicios')"
```

```salida
2.7.0 · 139 servicios
```

La página de Floci anuncia 138; esta versión reporta uno más. La cifra cambia con cada versión: consulta la tuya.

**Ejemplo 2 · Crear, leer y buscar el efecto**

Cloud Control dice que creó un bucket. ¿S3 también lo ve?

```bash
aws cloudcontrol create-resource --type-name AWS::S3::Bucket --desired-state '{"BucketName":"desde-cloud-control"}' --query ProgressEvent.Operation
sleep 2
aws cloudcontrol get-resource --type-name AWS::S3::Bucket --identifier desde-cloud-control --query ResourceDescription.Identifier
aws s3 ls | grep -o 'desde-cloud-control'
```

```salida
"CREATE"
"desde-cloud-control"
desde-cloud-control
```

El tercer comando es el que cuenta: pregunta a **otro** servicio.

#### Comprueba que funciona

1. Ejecuta los dos ejemplos.
2. Busca un servicio con `grep -o '"bedrock[a-z-]*"' salud.json`.
3. **Rompe y comprueba · 2 min:** predice qué responde un servicio que no está completo. Ejecuta `aws resource-groups list-groups`: `UnknownOperationException`. Ese error significa «Floci no lo tiene», no que tu comando esté mal.

**Si no ves eso:** si la cifra es otra, tienes otra versión de Floci: revisa la etiqueta de la imagen.

### Tema 2: Cómputo, red y borde · Integración · 35 min

#### Explicación

Para ejecutar código, empieza por la opción con menos cosas que administrar: **Lambda** si dura poco, **ECS con Fargate** si es un servicio que siempre está encendido, **EKS** si la empresa ya trabaja con Kubernetes y **EC2** si necesitas controlar la máquina.

| Servicio | Para qué sirve | En Floci 2.7.0 |
| --- | --- | --- |
| Lambda | Ejecutar una función cuando ocurre algo | [Módulo 7](/curso/cloud/7) |
| ECS | Correr contenedores y reponerlos si caen | [Módulo 15](/curso/cloud/15) |
| EC2 | Máquinas virtuales, redes y grupos de seguridad | [Módulo 14](/curso/cloud/14) |
| ECR | Guardar tus imágenes de contenedor | [Módulo 19](/curso/cloud/19) |
| EKS | Kubernetes administrado | [Módulo 19](/curso/cloud/19) |
| Batch | Trabajos largos por lotes que esperan su turno | **Guarda** |
| Lightsail | Un servidor pequeño con precio fijo | **Guarda** |
| Elastic Beanstalk | Subir una aplicación y que AWS monte lo demás | **Guarda** |
| EC2 Auto Scaling | Agregar o quitar máquinas según la carga | [Módulo 19](/curso/cloud/19) |
| Application Auto Scaling | Lo mismo para ECS, DynamoDB y otros | [Módulo 19](/curso/cloud/19) |
| API Gateway REST | Poner una API delante de tus funciones | [Módulo 8](/curso/cloud/8) |
| API Gateway HTTP y WebSocket | API más simple y barata, o en tiempo real | [Módulo 8](/curso/cloud/8) |
| ELB v2 | Balanceadores ALB y NLB | [Módulo 14](/curso/cloud/14) |
| ELB clásico | El balanceador antiguo; no lo elijas para algo nuevo | **Guarda** |
| Route 53 | DNS: que un nombre lleve a tu servicio | [Módulo 14](/curso/cloud/14) |
| Route 53 Resolver | DNS entre tu oficina y la VPC, y filtro de dominios | **Guarda** |
| CloudFront | Copias de tu contenido cerca del usuario | [Módulo 22](/curso/cloud/22) |
| CloudFront KeyValueStore | Datos pequeños que leen las funciones del borde | **Guarda** |
| Global Accelerator | Dos IP fijas que entran por la red de AWS | **Guarda** |
| Cloud Map | Que un servicio encuentre a otro por nombre | **Guarda** |
| Network Firewall | Filtrar el tráfico de toda una VPC | **Guarda** |

#### Ejemplos

```animacion
cl18-cloudfront
```

**Ejemplo 1 · CloudFront delante de un bucket**

**CloudFront** guarda copias de tus archivos en ciudades de todo el mundo. El usuario recibe la más cercana y tu bucket trabaja menos.

```bash
aws s3 mb s3://aurora-portada > /dev/null
echo "portada de la tienda" | aws s3 cp - s3://aurora-portada/portada.txt
dominio=$(aws cloudfront create-distribution --origin-domain-name aurora-portada.s3.amazonaws.com --query Distribution.DomainName --output text)
curl -s -H "Host: $dominio" localhost:4566/portada.txt
```

```salida
portada de la tienda
```

La petición fue al dominio de CloudFront y llegó el archivo del bucket. En tu computador no hay ciudades cercanas: aquí compruebas la configuración, no la velocidad.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Una tienda recibe pedidos todo el día y otra tarea crea un reporte de 2 horas cada noche. Elige un servicio para cada una y explica por qué. (Respuesta: ECS para la tienda. Para el reporte, ECS o Batch, porque una Lambda se corta a los 15 minutos).
3. **Rompe y comprueba · 2 min:** predice qué llega si pides un archivo que no existe: `curl -s -o /dev/null -w '%{http_code}\n' -H "Host: $dominio" localhost:4566/no-esta.txt`. No es un 200: CloudFront no inventa contenido.

**Si no ves eso:** si `curl` no devuelve nada, revisa que `$dominio` tenga valor con `echo $dominio`.

### Tema 3: Datos: bases, almacenamiento y analítica · Integración · 40 min

#### Explicación

Elige según la **pregunta** que vas a hacer, no según la moda. Buscar por clave: **DynamoDB**. Relacionar tablas: **RDS**. Buscar palabras: **OpenSearch**. Un reporte sobre años de datos: **Athena** o **Redshift**. Ante la duda, PostgreSQL en RDS resuelve casi todo.

| Servicio | Para qué sirve | En Floci 2.7.0 |
| --- | --- | --- |
| S3 | Guardar archivos | [Módulo 1](/curso/cloud/1) |
| DynamoDB | Tablas por clave que escalan solas | [Módulo 2](/curso/cloud/2) |
| RDS y Aurora | PostgreSQL y MySQL administrados | [Módulo 12](/curso/cloud/12) |
| ElastiCache | Caché Redis o Valkey | [Módulo 12](/curso/cloud/12) |
| RDS Data API | SQL por HTTP, sin conexión abierta; útil desde Lambda | **Actúa** |
| Aurora DSQL | PostgreSQL distribuido y sin servidor | **Motor real** |
| DocumentDB | Documentos con la interfaz de MongoDB | [Módulo 24](/curso/cloud/24) |
| Neptune | Grafos: quién conoce a quién | [Módulo 24](/curso/cloud/24) |
| MemoryDB | Redis que no pierde datos; sirve de base principal | **Motor real** |
| Timestream para InfluxDB | Mediciones en el tiempo, como temperaturas | **Motor real** |
| Redshift | Almacén para reportes muy grandes | [Módulo 24](/curso/cloud/24) |
| Redshift Data API | Consultar Redshift por HTTP | **Responde** |
| Redshift Serverless | Redshift sin elegir servidores | **Guarda** |
| OpenSearch | Buscar texto y analizar registros | [Módulo 24](/curso/cloud/24) |
| Athena | SQL sobre archivos de S3 | [Módulo 17](/curso/cloud/17) |
| Glue | Catálogo de tablas y trabajos de datos | [Módulo 17](/curso/cloud/17) |
| Lake Formation | Permisos por tabla y columna en el lago | **Guarda** |
| EMR | Spark y Hadoop en un clúster | **Guarda** |
| EMR Serverless | Spark sin clúster | **Guarda** |
| EMR en EKS | Spark dentro de tu Kubernetes | **Responde** |
| QuickSight | Tableros para el negocio | **Guarda** |
| S3 Tables | Tablas Iceberg administradas | **Guarda** |
| S3 Vectors | Buscar por parecido, base de los asistentes con IA | [Módulo 26](/curso/cloud/26) |
| EFS | Carpeta compartida entre varios servidores | **Guarda** |
| AWS Backup | Copias de seguridad de varios servicios en un sitio | **Guarda** ([Módulo 27](/curso/cloud/27)) |
| Data Lifecycle Manager | Copias automáticas de discos | **Guarda** |
| DataSync | Mover muchos archivos hacia o desde AWS | **Guarda** |
| Transfer Family | Recibir archivos por SFTP y dejarlos en S3 | **Guarda** |
| DMS | Migrar una base de datos con poca pausa | **Guarda** |

#### Ejemplos

```animacion
cl18-vectores
```

**Ejemplo 1 · Buscar por parecido con S3 Vectors**

Un **vector** es una lista de números que representa algo. Dos cosas parecidas tienen vectores cercanos. Así encuentra un asistente con IA el documento que responde tu pregunta. Aquí los números los ponemos a mano: el primero indica cuánto tiene de animal y el segundo cuánto de vehículo.

`mapa/vectores.json`

```json
[
  { "key": "gato", "data": { "float32": [1.0, 0.1] } },
  { "key": "perro", "data": { "float32": [0.9, 0.0] } },
  { "key": "carro", "data": { "float32": [0.0, 1.0] } }
]
```

```bash
aws s3vectors create-vector-bucket --vector-bucket-name aurora-vectores > /dev/null
aws s3vectors create-index --vector-bucket-name aurora-vectores --index-name cosas --data-type float32 --dimension 2 --distance-metric cosine > /dev/null
aws s3vectors put-vectors --vector-bucket-name aurora-vectores --index-name cosas --vectors file://vectores.json
buscar() { aws s3vectors query-vectors --vector-bucket-name aurora-vectores --index-name cosas --top-k 1 --query-vector "{\"float32\":$1}" --query 'vectors[0].key' --output text; }; echo "moto: $(buscar '[0.1,0.9]') · gatito: $(buscar '[0.8,0.1]')"
```

```salida
moto: carro · gatito: gato
```

**Ejemplo 2 · SQL por HTTP con Aurora**

RDS Data API ejecuta SQL con una petición web. Sirve en Lambda, donde abrir muchas conexiones agota la base.

```bash
base=$(aws rds create-db-cluster --db-cluster-identifier aurora-mapa --engine aurora-postgresql --master-username aurora --master-user-password Laboratorio2026 --database-name tienda --enable-http-endpoint --query DBCluster.DBClusterArn --output text)
secreto=$(aws secretsmanager create-secret --name base-mapa --secret-string '{"username":"aurora","password":"Laboratorio2026"}' --query ARN --output text)
for i in $(seq 40); do aws rds-data execute-statement --resource-arn $base --secret-arn $secreto --database tienda --sql 'SELECT 1' > /dev/null 2>&1 && break; sleep 3; done
aws rds-data execute-statement --resource-arn $base --secret-arn $secreto --database tienda --sql 'SELECT 40 + 2' --query 'records[0][0].longValue'
```

```salida
42
```

La cuenta la hizo un PostgreSQL real que Floci arrancó en un contenedor.

#### Comprueba que funciona

1. Ejecuta los dos ejemplos.
2. Mira el contenedor de la base con `docker ps`: su nombre empieza por `floci-aws-rds`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si buscas con tres números, `'[0.1,0.9,0.5]'`. Falla: el índice se creó con `--dimension 2`. Al cambiar de modelo de IA cambia la dimensión, y hay que crear el índice de nuevo.

**Si no ves eso:** si la base tarda, la primera vez Floci descarga la imagen de PostgreSQL.

### Tema 4: Integración, automatización y entrega · Integración · 45 min

#### Explicación

Aquí están las piezas que unen sistemas. Una regla simple: **SQS** si hay una tarea por hacer, **SNS** o **EventBridge** si hay un aviso para varios, **Kinesis** o **MSK** si importa el historial en orden, y **Step Functions** si hay varios pasos.

| Servicio | Para qué sirve | En Floci 2.7.0 |
| --- | --- | --- |
| SQS | Colas de mensajes | [Módulo 3](/curso/cloud/3) |
| SNS | Avisar a muchos a la vez | [Módulo 4](/curso/cloud/4) |
| EventBridge | Reglas que dirigen eventos | [Módulo 4](/curso/cloud/4) |
| EventBridge (API nueva) | El mismo servicio con otra interfaz | **Responde**: Floci la lista; no la probamos por separado |
| EventBridge Scheduler | Ejecutar algo a cierta hora | [Módulo 21](/curso/cloud/21) |
| EventBridge Pipes | Unir un origen y un destino sin escribir una función | [Módulo 21](/curso/cloud/21) |
| Kinesis Data Streams | Eventos en orden para varios lectores | [Módulo 17](/curso/cloud/17) |
| Data Firehose | Llevar eventos a S3 por lotes | [Módulo 17](/curso/cloud/17) |
| Managed Flink | Calcular sobre eventos en vivo | **Guarda** |
| Kinesis Video Streams | Recibir video de cámaras | **Guarda** |
| MSK | Kafka administrado | [Módulo 25](/curso/cloud/25) |
| Amazon MQ | RabbitMQ o ActiveMQ administrados | [Módulo 25](/curso/cloud/25) |
| SES | Enviar correos desde tu aplicación | [Módulo 21](/curso/cloud/21) |
| IoT Core | Registrar y conectar dispositivos | **Guarda** |
| IoT Data | El último estado conocido de un dispositivo | **Actúa** |
| Amazon Connect | Centro de llamadas | **Guarda** |
| AppIntegrations | Unir Connect con otras aplicaciones | **Guarda** |
| AppSync | API GraphQL administrada | [Módulo 25](/curso/cloud/25) |
| Step Functions | Flujos con pasos y reintentos | [Módulo 11](/curso/cloud/11) |
| SWF | El antecesor de Step Functions; no para algo nuevo | **Guarda** |
| MWAA | Airflow administrado: tareas de datos por horario | **Responde** |
| CloudFormation | Infraestructura en un archivo | [Módulo 10](/curso/cloud/10) |
| Cloud Control API | Una sola interfaz para crear muchos recursos | **Actúa** |
| AppConfig | Configuración que cambia sin desplegar | **Actúa** |
| AppConfig Data | Lo que tu programa usa para leerla | **Actúa** |
| CodeBuild | Compilar y probar en un contenedor | **Actúa** |
| CodeDeploy | Desplegar poco a poco | [Módulo 20](/curso/cloud/20) |
| CodePipeline | Encadenar compilar, probar y desplegar | [Módulo 20](/curso/cloud/20) |
| CodeArtifact | Repositorio privado de paquetes | **Guarda** |
| CodeGuru Reviewer | Revisión automática de código | **Responde** |
| Fault Injection Service | Provocar fallas a propósito para probar resistencia | **Guarda** |

#### Ejemplos

```animacion
cl18-codebuild
```

**Ejemplo 1 · Apagar una función sin desplegar**

Una **bandera** es un interruptor en la configuración. Con AppConfig la cambias y tu programa la lee, sin publicar código. `leer_bandera.sh` pide la configuración como lo haría la aplicación:

`mapa/crear_bandera.sh`

```bash
#!/bin/bash
# Crea la aplicación, el entorno y el perfil; guarda los identificadores en bandera.env
set -e
app=$(aws appconfig create-application --name tienda --query Id --output text)
entorno=$(aws appconfig create-environment --application-id "$app" --name prod --query Id --output text)
perfil=$(aws appconfig create-configuration-profile --application-id "$app" --name banderas --location-uri hosted --query Id --output text)
plan=$(aws appconfig create-deployment-strategy --name inmediato --deployment-duration-in-minutes 0 --growth-factor 100 --final-bake-time-in-minutes 0 --replicate-to NONE --query Id --output text)
printf 'app=%s\nentorno=%s\nperfil=%s\nplan=%s\n' "$app" "$entorno" "$perfil" "$plan" > bandera.env
```

`mapa/publicar_bandera.sh`

```bash
#!/bin/bash
# publicar_bandera.sh '<json>': crea una versión y la despliega
set -e
. ./bandera.env
echo "$1" > bandera.json
v=$(aws appconfig create-hosted-configuration-version --application-id "$app" --configuration-profile-id "$perfil" --content-type application/json --content fileb://bandera.json --query VersionNumber --output text /dev/null)
aws appconfig start-deployment --application-id "$app" --environment-id "$entorno" --deployment-strategy-id "$plan" --configuration-profile-id "$perfil" --configuration-version "${v:-1}" --query '[ConfigurationVersion, State]' --output text
```

`mapa/leer_bandera.sh`

```bash
#!/bin/bash
# Lo que hace tu aplicación: abrir una sesión y pedir la configuración vigente
. ./bandera.env
ficha=$(aws appconfigdata start-configuration-session --application-identifier "$app" --environment-identifier "$entorno" --configuration-profile-identifier "$perfil" --query InitialConfigurationToken --output text)
aws appconfigdata get-latest-configuration --configuration-token "$ficha" leido.json > /dev/null; cat leido.json
```

```bash
bash crear_bandera.sh
bash publicar_bandera.sh '{"descuento": true}'
bash leer_bandera.sh
bash publicar_bandera.sh '{"descuento": false}'
bash leer_bandera.sh
```

```salida
1	COMPLETE
{"descuento": true}
2	COMPLETE
{"descuento": false}
```

**Ejemplo 2 · Una compilación que falla por permisos**

CodeBuild ejecuta tus comandos en un contenedor limpio y actúa con el rol que le indiques. Empezamos olvidando crear ese rol:

`mapa/proyecto.json`

```json
{
  "name": "pruebas",
  "source": { "type": "NO_SOURCE", "buildspec": "version: 0.2\nphases:\n  build:\n    commands:\n      - echo pruebas en verde" },
  "artifacts": { "type": "NO_ARTIFACTS" },
  "environment": { "type": "LINUX_CONTAINER", "image": "ubuntu:24.04", "computeType": "BUILD_GENERAL1_SMALL" },
  "serviceRole": "arn:aws:iam::000000000000:role/compilador"
}
```

`mapa/compilar.sh`

```bash
#!/bin/bash
# Lanza la compilación, espera y muestra el resultado y el motivo si falló
id=$(aws codebuild start-build --project-name pruebas --query build.id --output text)
for i in $(seq 60); do
  estado=$(aws codebuild batch-get-builds --ids "$id" --query 'builds[0].buildStatus' --output text)
  [ "$estado" != IN_PROGRESS ] && break; sleep 2
done
echo "$estado"
aws codebuild batch-get-builds --ids "$id" --query 'builds[0].phases[].contexts[].message' --output text
```

`mapa/confianza.json`

```json
{
  "Version": "2012-10-17",
  "Statement": [{ "Effect": "Allow", "Principal": { "Service": "codebuild.amazonaws.com" }, "Action": "sts:AssumeRole" }]
}
```

```bash
aws codebuild create-project --cli-input-json file://proyecto.json > /dev/null
bash compilar.sh
aws iam create-role --role-name compilador --assume-role-policy-document file://confianza.json > /dev/null
bash compilar.sh
aws logs filter-log-events --log-group-name /aws/codebuild/pruebas --query 'events[].message' --output text
```

```salida
FAILED
CodeBuild is not authorized to perform: sts:AssumeRole on arn:aws:iam::000000000000:role/compilador
SUCCEEDED
pruebas en verde
```

El archivo `confianza.json` es la **política de confianza**: dice quién puede asumir el rol. En AWS verás el mismo error si el rol existe pero su política no menciona a CodeBuild. Floci 2.7.0 no revisa eso: le basta con que el rol exista, así que ese segundo caso solo se nota en AWS.

#### Comprueba que funciona

1. Ejecuta los dos ejemplos.
2. Agrega otra línea a `commands` y compílala de nuevo con `aws codebuild update-project --cli-input-json file://proyecto.json`.
3. **Rompe y comprueba · 3 min:** predice el resultado si uno de los comandos es `exit 1`. La compilación termina en `FAILED`: así una prueba rota detiene la entrega.

**Si no ves eso:** si la compilación tarda, CodeBuild está descargando la imagen `ubuntu:24.04`.

### Tema 5: Seguridad, identidad y cuentas · Integración · 35 min

#### Explicación

Los servicios de seguridad se dividen por momento. **Antes**: IAM, KMS, Secrets Manager y WAF impiden. **Durante**: GuardDuty, Inspector y Macie detectan. **Después**: CloudTrail, Config y Detective explican qué pasó.

En Floci, los de detección solo guardan que están encendidos: no generan hallazgos por sí mismos. Para practicar ataque y defensa de verdad está el curso de Ciberseguridad.

| Servicio | Para qué sirve | En Floci 2.7.0 |
| --- | --- | --- |
| IAM | Quién puede hacer qué | [Módulo 5](/curso/cloud/5) |
| STS | Credenciales temporales | [Módulo 5](/curso/cloud/5) |
| KMS | Claves para cifrar | [Módulo 5](/curso/cloud/5) |
| Secrets Manager | Contraseñas que se cambian solas | [Módulo 6](/curso/cloud/6) |
| Systems Manager | Parámetros y administración de servidores | [Módulo 6](/curso/cloud/6) |
| Cognito User Pools | Usuarios e inicio de sesión de tu app | [Módulo 13](/curso/cloud/13) |
| Cognito Identity Pools | Dar permisos de AWS a un usuario de tu app | **Guarda** |
| IAM Identity Center | Un solo ingreso para los empleados | **Guarda** |
| Identity Center OIDC | El ingreso desde la terminal | **Responde** |
| Identity Store | El directorio de esos empleados | **Guarda** |
| Organizations | Varias cuentas con reglas comunes | **Guarda** |
| Account | Contactos y regiones de la cuenta | **Guarda** |
| Resource Access Manager | Compartir recursos entre cuentas | **Guarda** |
| IAM Access Analyzer | Encontrar recursos abiertos a extraños | **Guarda** |
| Verified Permissions | Permisos dentro de tu propia aplicación | [Módulo 23](/curso/cloud/23) |
| ACM | Certificados HTTPS que se renuevan solos | [Módulo 22](/curso/cloud/22) |
| WAF | Bloquear peticiones web maliciosas | **Guarda** |
| GuardDuty | Detectar comportamientos sospechosos | **Guarda** |
| Inspector | Buscar vulnerabilidades en máquinas e imágenes | **Guarda** |
| Macie | Encontrar datos personales en S3 | **Guarda** |
| Security Hub | Reunir los hallazgos de seguridad | **Guarda** |
| Detective | Investigar un incidente | **Parcial**: no permite crear el grafo |
| CloudHSM | Claves en un equipo físico solo tuyo | **Guarda** |
| Signer | Firmar código para saber que no cambió | **Guarda** |
| Payment Cryptography | Claves para pagos con tarjeta | **Guarda** |
| Payment Cryptography Data | Usar esas claves | **Actúa** |

#### Ejemplos

```animacion
cl18-permisos
```

**Ejemplo 1 · Permisos dentro de tu aplicación**

IAM decide quién usa AWS. **Verified Permissions** decide qué puede hacer cada cliente dentro de **tu** programa. Las reglas se escriben en un lenguaje llamado Cedar, fuera del código:

`mapa/regla.json`

```json
{ "static": { "statement": "permit(principal == User::\"ana\", action == Action::\"cancelar\", resource);" } }
```

`mapa/puede.sh`

```bash
#!/bin/bash
# puede.sh <usuario> <acción>: pregunta si está permitido
aws verifiedpermissions is-authorized --policy-store-id "$(cat almacen.txt)" --principal "entityType=User,entityId=$1" \
  --action "actionType=Action,actionId=$2" --resource entityType=Pedido,entityId=7 --query decision --output text
```

```bash
aws verifiedpermissions create-policy-store --validation-settings mode=OFF --query policyStoreId --output text > almacen.txt
aws verifiedpermissions create-policy --policy-store-id $(cat almacen.txt) --definition file://regla.json --query policyType --output text
echo "ana cancela: $(bash puede.sh ana cancelar)"
echo "luis cancela: $(bash puede.sh luis cancelar)"
echo "ana borra: $(bash puede.sh ana borrar)"
```

```salida
STATIC
ana cancela: ALLOW
luis cancela: DENY
ana borra: DENY
```

Lo que ninguna regla permite queda negado. Nadie escribió «Luis no puede».

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Agrega una regla para que Luis pueda `ver` y compruébala.
3. **Rompe y comprueba · 3 min:** predice qué gana si agregas `forbid(principal == User::"ana", action, resource);`. Ana pierde también `cancelar`: en Cedar, igual que en IAM, una prohibición le gana a cualquier permiso.

**Si no ves eso:** la primera pregunta tarda porque Floci arranca el motor de Cedar en un contenedor.

### Tema 6: Observabilidad, costos, inteligencia artificial y gobierno · Integración · 35 min

#### Explicación

Este grupo tiene la mayor distancia entre Floci y AWS. Los servicios de **IA** responden con texto fijo: sirven para comprobar que tu programa los llama bien, no la calidad de la respuesta. Los de **costos** devuelven cifras de ejemplo: nunca los uses para calcular un presupuesto.

Para IA de verdad en tu computador, el módulo 18 de Ciberseguridad usa un modelo local.

| Servicio | Para qué sirve | En Floci 2.7.0 |
| --- | --- | --- |
| CloudWatch Logs | Registros de tus programas | [Módulo 9](/curso/cloud/9) |
| CloudWatch | Métricas y alarmas | [Módulo 9](/curso/cloud/9) |
| X-Ray | Seguir una petición por varios servicios | **Guarda** |
| CloudTrail | Quién hizo qué en la cuenta | [Módulo 23](/curso/cloud/23) |
| AWS Config | Historial y reglas de tus recursos | **Guarda** ([Módulo 23](/curso/cloud/23)) |
| Prometheus administrado | Métricas de Kubernetes | **Guarda** |
| CloudWatch RUM | Medir lo que vive el usuario en su navegador | **Guarda** |
| CloudWatch OAM | Ver métricas de varias cuentas juntas | **Guarda** |
| Observability Admin | Activar la telemetría en toda la organización | **Parcial**: las operaciones que probamos no existen todavía |
| Budgets | Avisar antes de gastar de más | **Guarda** ([Módulo 27](/curso/cloud/27)) |
| Cost Explorer | Ver en qué se gasta | **Simulado**: devuelve cifras de ejemplo |
| Cost and Usage Report | El detalle completo de la factura | **Guarda** |
| BCM Data Exports | Exportar ese detalle a S3 | **Responde** |
| Pricing Calculator | Estimar un costo antes de crear | **Parcial**: las operaciones que probamos no existen todavía |
| Price List | Consultar precios desde un programa | **Responde** |
| Marketplace | Comprar programas de terceros | **Responde** |
| Bedrock | Catálogo de modelos de IA | **Responde** |
| Bedrock Runtime | Hacerle preguntas a un modelo | **Simulado**: siempre el mismo texto de prueba ([Módulo 26](/curso/cloud/26)) |
| Bedrock AgentCore (control) | Crear memoria y herramientas para agentes | **Guarda** |
| Bedrock AgentCore | Usarlas mientras el agente trabaja | **Responde** |
| SageMaker | Entrenar y publicar modelos propios | **Guarda** |
| Comprehend | Sentimiento y temas de un texto | **Simulado** |
| Translate | Traducir texto | **Simulado** |
| Textract | Leer texto de una imagen o PDF | **Simulado** |
| Transcribe | Pasar audio a texto | **Simulado**: termina sin escuchar el audio |
| Rekognition | Reconocer objetos en imágenes | **Guarda**: creamos una colección; no probamos el análisis |
| Service Catalog | Un menú de recursos aprobados por la empresa | **Guarda** |
| Service Quotas | Ver y pedir más límite | **Responde** |
| Control Tower | Montar muchas cuentas con reglas de base | **Responde** |
| Control Catalog | Lista de controles de seguridad | **Parcial**: solo la lista de controles |
| Resource Explorer | Buscar un recurso en toda la cuenta | **Actúa** |
| Resource Groups | Agrupar recursos por etiqueta | **Parcial**: no admite grupos por etiqueta |
| Tagging | Consultar etiquetas de muchos recursos | [Módulo 27](/curso/cloud/27) |

#### Ejemplos

```animacion
cl18-ia-simulada
```

**Ejemplo 1 · Descubrir una respuesta simulada**

Haz dos preguntas con respuestas opuestas. Si contesta lo mismo, no está analizando nada:

```bash
for frase in "excelente, me encanta" "horrible, lo odio"; do echo "$frase -> $(aws comprehend detect-sentiment --language-code es --text "$frase" --query Sentiment --output text)"; done
aws translate translate-text --text "hola mundo" --source-language-code es --target-language-code en --query TranslatedText --output text
```

```salida
excelente, me encanta -> NEUTRAL
horrible, lo odio -> NEUTRAL
hola mundo
```

**Ejemplo 2 · Quién hizo qué**

CloudTrail sí registra lo que ocurre. Es lo primero que se mira cuando algo desaparece:

```bash
aws s3 mb s3://prueba-auditoria > /dev/null
aws cloudtrail lookup-events --lookup-attributes AttributeKey=EventName,AttributeValue=CreateBucket --query 'Events[].EventName' --output text | tr '\t' '\n' | sort -u
aws resource-explorer-2 search --query-string prueba-auditoria --query 'Resources[].Arn' --output text
```

```salida
CreateBucket
arn:aws:s3:::prueba-auditoria
```

**Ejemplo 3 · Cerrar**

```bash
docker compose down > /dev/null 2>&1
docker rm -f $(docker ps -aq --filter name=floci-aws) > /dev/null 2>&1
docker ps -a --format '{{.Names}}' | grep -c floci || true
```

```salida
0
```

Floci arrancó contenedores aparte para la base de datos y otros motores; el segundo comando los elimina.

#### Comprueba que funciona

1. Ejecuta los ejemplos 1 y 2.
2. Sin mirar las tablas, di qué servicio usarías para: buscar palabras en un catálogo, programar una tarea a las 2 de la mañana y saber quién borró un bucket. (OpenSearch, EventBridge Scheduler y CloudTrail).
3. **Rompe y comprueba · 2 min:** predice qué dice Bedrock si le preguntas cuánto es 2 + 2: `aws bedrock-runtime converse --model-id amazon.nova-lite-v1:0 --messages '[{"role":"user","content":[{"text":"cuánto es 2+2"}]}]' --query output.message.content`. Contesta `Floci stub response`, sin el 4. Hazlo antes del ejemplo 3.

**Si no ves eso:** si CloudTrail no muestra nada, espera unos segundos: en AWS tarda hasta 15 minutos.

**Para ir más allá:** [Floci para AWS](https://floci.io/aws/) · [Todos los productos de AWS](https://aws.amazon.com/products/) · [Lenguaje Cedar](https://docs.cedarpolicy.com/)

## Autoevaluación del capítulo

```practica
id: cl18-guarda
pregunta: Creaste una regla de WAF en Floci y al listarla aparece. ¿Qué comprobaste?
opciones:
- Que bloquea ataques
- [x] Que la configuración es válida y quedó guardada
- Que en AWS costará lo mismo
- Que CloudFront la usa
pista: ¿Enviaste algún ataque y viste que no pasó?
paso: Crear y volver a leer demuestra que se guardó.
paso: Para saber si bloquea hay que enviar una petición maliciosa y ver el resultado.
```

```practica
id: cl18-confianza
pregunta: En AWS, CodeBuild falla con «not authorized to perform sts:AssumeRole» y el rol existe. ¿Qué revisas?
opciones:
- La imagen del contenedor
- El archivo buildspec
- [x] La política de confianza del rol
- La región
pista: Existe el rol, pero ¿quién puede usarlo?
paso: Los permisos del rol dicen qué puede hacer.
paso: La política de confianza dice quién puede asumirlo; debe incluir codebuild.amazonaws.com.
```

```practica
id: cl18-elegir
pregunta: La tienda necesita que los clientes encuentren productos aunque escriban mal el nombre. ¿Qué servicio eliges?
opciones:
- SQS
- DynamoDB
- [x] OpenSearch
- Athena
pista: Es una búsqueda de texto, y el cliente está esperando.
paso: DynamoDB busca por clave exacta.
paso: Athena tarda segundos y sirve para reportes.
paso: OpenSearch está hecho para buscar texto y tolera errores de escritura.
```
