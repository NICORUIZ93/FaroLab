# Módulo 27: Costos y respaldo: que ni la factura ni un borrado te sorprendan

**Objetivo:** saber de quién es cada recurso, estimar el costo antes de crearlo y recuperar datos después de un borrado.

**Vienes de:** [Módulo 26: Un asistente que responde con tus documentos](/curso/cloud/26).

Llega una factura alta y nadie sabe qué equipo la generó. La misma semana, alguien borra un pedido por error. Ambas cosas se preparan **antes** de que pasen.

Necesitas Docker, la AWS CLI y Python 3.

## Punto de partida

```bash
mkdir -p ~/labs/cloud/aurora/costos && cd ~/labs/cloud/aurora/costos
```

`costos/docker-compose.yml`

```yaml
# Fija la versión de Floci y usa bridge para aislar la red exponiendo solo el puerto 4566.
# Omite docker.sock porque este laboratorio no lanza contenedores auxiliares, reduciendo privilegios.
name: aurora-costos
services:
  floci:
    image: floci/floci:2.7.0
    container_name: floci
    ports: ["4566:4566"]
    network_mode: bridge
```

Si vienes de otro capítulo, detén antes sus contenedores.

```bash
docker compose up -d > /dev/null 2>&1
for i in $(seq 40); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
export AWS_ENDPOINT_URL=http://localhost:4566 AWS_DEFAULT_REGION=us-east-1 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test AWS_PAGER=
echo listo
```

```salida
listo
```

Las variables `export` viven solo en esa terminal. Si abres otra, repítelas.

## Aprende construyendo

### Tema 1: Etiquetas: cada recurso con dueño · Integración · 30 min

#### Explicación

Una **etiqueta** es un par nombre y valor pegado a un recurso, como `equipo=ventas`. Con ellas la factura se puede repartir.

El problema no es ponerlas una vez, sino que **alguien siempre olvida**. Por eso se revisa con un programa qué recursos no la tienen.

En AWS además hay que **activar** la etiqueta en la consola de facturación para verla en los informes, y no afecta a los gastos pasados.

#### Ejemplos

```animacion
cl27-etiquetas
```

**Ejemplo 1 · Encontrar lo que no tiene dueño**

`costos/sin_dueno.py`

```python
# Lista las colas que no tienen la etiqueta "equipo"
import json
import subprocess


def aws(*args):
    return json.loads(subprocess.check_output(["aws", *args, "--output", "json"]))


etiquetados = {r["ResourceARN"].split(":")[-1]
               for r in aws("resourcegroupstaggingapi", "get-resources",
                            "--tag-filters", "Key=equipo")["ResourceTagMappingList"]}
colas = sorted(u.split("/")[-1] for u in aws("sqs", "list-queues").get("QueueUrls", []))
for cola in colas:
    print("con dueño " if cola in etiquetados else "SIN DUEÑO ", cola)
```

```bash
aws sqs create-queue --queue-name correos --tags equipo=ventas --output text > /dev/null
aws sqs create-queue --queue-name facturas --tags equipo=finanzas --output text > /dev/null
aws sqs create-queue --queue-name pruebas-viejas --output text > /dev/null
python3 sin_dueno.py
```

```salida
con dueño  correos
con dueño  facturas
SIN DUEÑO  pruebas-viejas
```

`pruebas-viejas` es la candidata a borrar o a preguntar de quién es.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Etiqueta la cola olvidada con `aws sqs tag-queue --queue-url $(aws sqs get-queue-url --queue-name pruebas-viejas --query QueueUrl --output text) --tags equipo=ventas` y repite la revisión.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Etiquetas: cada recurso con dueño», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si no aparece ninguna cola, revisa las variables `export`.

### Tema 2: Estimar antes de crear y poner un aviso · Experto · 40 min

#### Explicación

La nube cobra por uso: horas de servidor, gigas guardados, peticiones. Un mes tiene unas **730 horas**.

La **Pricing API** entrega los precios, así que la estimación se puede escribir como un programa y revisar en cada cambio.

**AWS Budgets** avisa cuando el gasto se acerca a un límite. Avisa, **no detiene** nada.

**En Floci los precios son de muestra y el gasto siempre es cero**: el presupuesto se guarda, pero nunca se dispara. Para decidir de verdad, consulta la calculadora de AWS.

#### Ejemplos

```animacion
cl27-costo
```

**Ejemplo 1 · Estimar el mes**

`costos/estimar.py`

```python
# Estima el mes: servidores t3.micro y gigas en S3, con los precios de la Pricing API
import json
import subprocess
import sys

SERVIDORES, GIGAS, HORAS = int(sys.argv[1]), int(sys.argv[2]), 730


def precio(servicio, atributo, valor):
    salida = subprocess.check_output(["aws", "pricing", "get-products", "--service-code", servicio, "--output", "json"])
    for texto in json.loads(salida)["PriceList"]:
        producto = json.loads(texto)
        if producto["product"]["attributes"].get(atributo) == valor:
            oferta = next(iter(producto["terms"]["OnDemand"].values()))
            return float(next(iter(oferta["priceDimensions"].values()))["pricePerUnit"]["USD"])
    raise SystemExit(f"sin precio para {valor}")


computo = SERVIDORES * HORAS * precio("AmazonEC2", "instanceType", "t3.micro")
almacen = GIGAS * precio("AmazonS3", "storageClass", "General Purpose")
print(f"servidores: {computo:.2f} USD")
print(f"almacenamiento: {almacen:.2f} USD")
print(f"total al mes: {computo + almacen:.2f} USD")
```

```bash
python3 estimar.py 2 100
```

```salida
servidores: 15.18 USD
almacenamiento: 2.30 USD
total al mes: 17.48 USD
```

No están el tráfico, el balanceador ni la base de datos: una estimación debe decir **qué dejó fuera**.

**Ejemplo 2 · El aviso**

```bash
aws budgets create-budget --account-id 000000000000 \
  --budget 'BudgetName=mensual,BudgetType=COST,TimeUnit=MONTHLY,BudgetLimit={Amount=20,Unit=USD}'
aws budgets describe-budgets --account-id 000000000000 --output text \
  --query 'Budgets[].[BudgetName, BudgetLimit.Amount, CalculatedSpend.ActualSpend.Amount]'
```

```salida
mensual	20	0
```

Límite 20, gastado 0. En una cuenta real añade un aviso por correo al 80 %, con tiempo para reaccionar.

#### Comprueba que funciona

1. Ejecuta los dos ejemplos.
2. Estima 4 servidores y 500 GB. ¿Supera el presupuesto de 20 USD?
3. **Rompe y comprueba · 2 min:** cambia `"t3.micro"` por `"t3.inexistente"` en `costos/estimar.py` y corre `python3 estimar.py 2 100`: la función `precio()` no encuentra coincidencias en `PriceList` y aborta con `sin precio para t3.inexistente` antes de calcular el mes; restaura `"t3.micro"` y confirma que vuelva a mostrar `17.48 USD`.

**Si no ves eso:** el primer número del comando son servidores y el segundo gigas.

### Tema 3: Recuperar lo borrado en DynamoDB · Experto · 40 min

#### Explicación

Las copias internas que hace AWS te protegen de un disco dañado, no de **tu propio programa** borrando datos.

Un **respaldo** es una foto de la tabla en un momento. La **recuperación a un punto en el tiempo** (PITR) permite volver a cualquier instante de los últimos 35 días, si la activaste antes.

Restaurar **crea otra tabla**; no toca la original. Luego copias de vuelta lo que falte.

Un respaldo que nunca restauraste es solo una esperanza.

#### Ejemplos

```animacion
cl27-recuperar
```

**Ejemplo 1 · Borrar y recuperar**

```bash
aws dynamodb create-table --table-name pedidos --billing-mode PAY_PER_REQUEST \
  --attribute-definitions AttributeName=id,AttributeType=S \
  --key-schema AttributeName=id,KeyType=HASH --query TableDescription.TableName --output text
aws dynamodb update-continuous-backups --table-name pedidos \
  --point-in-time-recovery-specification PointInTimeRecoveryEnabled=true \
  --query ContinuousBackupsDescription.PointInTimeRecoveryDescription.PointInTimeRecoveryStatus --output text
for id in p1 p2 p3; do aws dynamodb put-item --table-name pedidos --item "{\"id\":{\"S\":\"$id\"}}"; done
sleep 3; ANTES=$(date -u +%s); sleep 3
aws dynamodb delete-item --table-name pedidos --key '{"id":{"S":"p2"}}'
echo "ahora: $(aws dynamodb scan --table-name pedidos --query 'sort(Items[].id.S)' --output text)"
aws dynamodb restore-table-to-point-in-time --source-table-name pedidos --target-table-name pedidos-antes \
  --restore-date-time $ANTES --query TableDescription.TableName --output text
aws dynamodb wait table-exists --table-name pedidos-antes
echo "restaurada: $(aws dynamodb scan --table-name pedidos-antes --query 'sort(Items[].id.S)' --output text)"
```

```salida
pedidos
ENABLED
ahora: p1	p3
pedidos-antes
restaurada: p1	p2	p3
```

El pedido `p2` sigue en la copia de hace un momento. La tabla en producción no se tocó.

**Ejemplo 2 · Un respaldo con nombre**

```bash
COPIA=$(aws dynamodb create-backup --table-name pedidos --backup-name antes-del-cambio \
  --query BackupDetails.BackupArn --output text)
aws dynamodb delete-item --table-name pedidos --key '{"id":{"S":"p1"}}'
aws dynamodb restore-table-from-backup --target-table-name pedidos-copia --backup-arn $COPIA \
  --query TableDescription.TableName --output text
aws dynamodb wait table-exists --table-name pedidos-copia
echo "copia: $(aws dynamodb scan --table-name pedidos-copia --query 'sort(Items[].id.S)' --output text)"
```

```salida
pedidos-copia
copia: p1	p3
```

Haz uno antes de cada cambio arriesgado, como una migración.

#### Comprueba que funciona

1. Ejecuta los dos ejemplos.
2. Explica por qué la copia con nombre tiene `p1` pero no `p2`: se tomó después de borrar `p2` y antes de borrar `p1`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Recuperar lo borrado en DynamoDB», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si la restauración falla porque la tabla existe, usa otro nombre de destino.

### Tema 4: Copias que nadie puede borrar, y cierre · Experto · 35 min

#### Explicación

Quien roba unas credenciales suele borrar primero los respaldos. Contra eso sirve **S3 Object Lock**: durante un plazo, una versión **no se puede borrar**.

En modo `COMPLIANCE` no hay excepción, ni para el administrador principal. Pruébalo con plazos cortos: en una cuenta real pagarás ese almacenamiento hasta que venza.

El servicio **AWS Backup** reúne las copias de varios servicios. **En Floci solo anota el trabajo**: no copia datos ni permite restaurar, así que no lo uses para practicar recuperación.

#### Ejemplos

```animacion
cl27-candado
```

**Ejemplo 1 · Intentar borrar una copia protegida**

```bash
aws s3api create-bucket --bucket aurora-respaldos --object-lock-enabled-for-bucket > /dev/null
aws s3api put-object-lock-configuration --bucket aurora-respaldos --object-lock-configuration \
  '{"ObjectLockEnabled":"Enabled","Rule":{"DefaultRetention":{"Mode":"COMPLIANCE","Days":1}}}'
echo "pedidos del mes" > copia.txt
VERSION=$(aws s3api put-object --bucket aurora-respaldos --key copia.txt --body copia.txt --query VersionId --output text)
aws s3 rm s3://aurora-respaldos/copia.txt
aws s3 ls s3://aurora-respaldos
echo "--- la versión sigue ahí:"
aws s3api get-object --bucket aurora-respaldos --key copia.txt --version-id $VERSION recuperada.txt > /dev/null
cat recuperada.txt
aws s3api delete-object --bucket aurora-respaldos --key copia.txt --version-id $VERSION 2>&1 | grep -o 'object protected by object lock'
```

```salida
delete: s3://aurora-respaldos/copia.txt
--- la versión sigue ahí:
pedidos del mes
object protected by object lock
```

El borrado normal solo puso una **marca**: el listado sale vacío, pero la versión se recupera. Borrar la versión de verdad se rechaza.

**Ejemplo 2 · El plan en una tabla, y limpiar**

| Pregunta | Ejemplo de respuesta |
| --- | --- |
| Cuántos datos puedo perder (**RPO**) | 5 minutos: PITR |
| Cuánto puedo tardar en volver (**RTO**) | 1 hora, medida en un ensayo |
| Quién puede borrar las copias | Nadie durante 30 días |
| Cuándo se ensaya la restauración | Cada trimestre |

```bash
docker compose down -v > /dev/null 2>&1 && echo "apagado"
```

```salida
apagado
```

#### Comprueba que funciona

1. Ejecuta los dos ejemplos.
2. Escribe el RPO y el RTO de un proyecto tuyo y di con qué mecanismo cumples cada uno.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Copias que nadie puede borrar, y cierre», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el borrado de la versión funciona, el bucket no se creó con Object Lock.

### Tema 5: Well-Architected: revisar antes de publicar · Experto · 40 min

#### Explicación

El marco **Well-Architected** de AWS es una lista de preguntas agrupada en seis pilares: **excelencia operativa, seguridad, fiabilidad, eficiencia del rendimiento, optimización de costos y sostenibilidad**. No es un examen: ayuda a ver riesgos y decidir cuáles aceptar.

AWS ofrece una herramienta en la consola para registrar la revisión. Lo que se puede comprobar con un programa conviene automatizarlo; aquí revisarás dos preguntas de fiabilidad.

#### Ejemplos

```animacion
clx-wa
```

**Preparación**

```bash
mkdir -p ~/labs/cloud/extra/wa && cd ~/labs/cloud/extra/wa
docker start floci 2>/dev/null || docker run -d --name floci -p 4566:4566 floci/floci:2.7.0
for i in $(seq 30); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
export AWS_ENDPOINT_URL=http://localhost:4566 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test AWS_DEFAULT_REGION=us-east-1
```

`revisar.sh`

```bash
#!/usr/bin/env bash
# Uso: bash revisar.sh BUCKET COLA
V=$(aws s3api get-bucket-versioning --bucket "$1" --query Status --output text)
if [ "$V" = "Enabled" ]; then echo "OK versionado: $1"; else echo "RIESGO versionado: $1"; fi

URL=$(aws sqs get-queue-url --queue-name "$2" --query QueueUrl --output text)
D=$(aws sqs get-queue-attributes --queue-url "$URL" --attribute-names RedrivePolicy --query Attributes.RedrivePolicy --output text)
if [ "$D" != "None" ]; then echo "OK cola de muertos: $2"; else echo "RIESGO sin cola de muertos: $2"; fi
```

```bash
aws s3 mb s3://revision-aurora
aws sqs create-queue --queue-name revision-cobros > /dev/null
bash revisar.sh revision-aurora revision-cobros
aws s3api put-bucket-versioning --bucket revision-aurora --versioning-configuration Status=Enabled
bash revisar.sh revision-aurora revision-cobros
```

```salida
RIESGO versionado: revision-aurora
RIESGO sin cola de muertos: revision-cobros
OK versionado: revision-aurora
RIESGO sin cola de muertos: revision-cobros
```

#### Comprueba que funciona

1. Una respuesta pasa a `OK` y la otra queda pendiente para que la resuelvas con una DLQ.
2. **Rompe y comprueba · 3 min:** suspende el versionado con `Status=Suspended` y ejecuta otra vez: vuelve a salir `RIESGO`.

**Si no ves eso:** si `mb` dice que el bucket existe, sigue adelante.

## Autoevaluación del capítulo

```practica
id: cl27-pitr
pregunta: Un programa borró pedidos hace una hora y la tabla no tenía PITR ni respaldos. Lo activas ahora. ¿Recuperas los pedidos?
opciones:
- [x] No: solo se puede volver a momentos posteriores a la activación
- Sí, PITR guarda siempre 35 días
- Sí, con las copias internas de AWS
solucion: La recuperación hay que activarla antes del incidente.
paso: PITR empieza a registrar cuando se activa.
paso: Antes de ese momento no hay historia que restaurar.
```

```practica
id: cl27-presupuesto
pregunta: Tu presupuesto de 20 USD se supera a mitad de mes. ¿Qué hace AWS Budgets por sí solo, sin acciones configuradas?
opciones:
- [x] Envía el aviso, pero los recursos siguen funcionando
- Apaga los servidores
- Rechaza nuevas peticiones
solucion: Un presupuesto informa; detener recursos requiere acciones aparte.
paso: Budgets compara el gasto con el límite.
paso: Sin una acción configurada solo notifica.
```

## Qué sigue

En el [módulo 16](/curso/cloud/16) añade al proyecto integrador etiquetas, una estimación y un ensayo de restauración.
