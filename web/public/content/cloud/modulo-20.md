# Módulo 20: Entrega continua: CodeBuild, CodeDeploy y CodePipeline

**Objetivo:** llevar un cambio desde tu computador hasta producción sin copiar archivos a mano: probarlo, soltarlo a pocos usuarios, devolverlo solo si falla y encadenar todo con una aprobación.

**Vienes de:** [Módulo 19: Contenedores en serio: ECR, EKS y autoescalado](/curso/cloud/19).

La aplicación es pequeña a propósito: una función que calcula el precio de un envío. Lo importante es el camino que recorre cada cambio. Necesitas Docker, la AWS CLI y Python 3.

## Punto de partida

Crea la carpeta del capítulo y entra en ella. Todos los archivos se guardan ahí.

```bash
mkdir -p ~/labs/cloud/aurora/entrega && cd ~/labs/cloud/aurora/entrega
```

`entrega/docker-compose.yml`

```yaml
name: aurora-entrega
services:
  floci:
    image: floci/floci:2.7.0
    container_name: floci
    ports: ["4566:4566"]
    volumes: ["/var/run/docker.sock:/var/run/docker.sock"]   # para que CodeBuild y Lambda abran contenedores
    network_mode: bridge
```

Un **rol** es la identidad con la que actúa un servicio. Aquí uno solo sirve a los cuatro, para no distraer; en tu empresa cada servicio lleva el suyo, con permisos mínimos.

`entrega/confianza.json`

```json
{
  "Version": "2012-10-17",
  "Statement": [{ "Effect": "Allow", "Action": "sts:AssumeRole",
    "Principal": { "Service": ["lambda.amazonaws.com", "codebuild.amazonaws.com", "codedeploy.amazonaws.com", "codepipeline.amazonaws.com"] } }]
}
```

Si vienes del capítulo 19, detén antes sus contenedores, porque usan el mismo nombre y puerto.

```bash
docker compose up -d > /dev/null 2>&1
for i in $(seq 40); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
export AWS_ENDPOINT_URL=http://localhost:4566 AWS_DEFAULT_REGION=us-east-1 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test AWS_PAGER=
export ROL=arn:aws:iam::000000000000:role/entrega
aws iam create-role --role-name entrega --assume-role-policy-document file://confianza.json --query Role.RoleName --output text
```

```salida
entrega
```

Las variables `export` viven solo en esa terminal. Si abres otra, repite esas dos líneas.

## Aprende construyendo

### Tema 1: La aplicación y su puerta de producción · Integración · 25 min

#### Explicación

**Entrega continua** es tener el programa siempre listo para salir, con un camino automático y repetible. Copiar archivos a mano funciona hasta el día en que alguien copia el equivocado y nadie sabe qué había antes.

Para poder volver atrás, cada versión publicada tiene que quedar intacta. En Lambda, **publicar una versión** guarda una foto numerada del código que ya no cambia.

Los clientes no llaman a un número, sino a un **alias**: un nombre, como `prod`, que apunta a una versión. Desplegar es mover el alias. Volver atrás es moverlo de regreso.

#### Ejemplos

```animacion
cl20-alias
```

**Ejemplo 1 · Publicar la versión 1**

`entrega/tarifa.py`

```python
def handler(evento, contexto):
    # Tarifa: 8.000 pesos fijos más 1.500 por kilo
    kg = evento.get("kg", 1)
    return {"precio": 8000 + 1500 * kg}
```

`entrega/probar.sh`

```bash
#!/bin/bash
# Pregunta el precio de 2 kilos a producción
aws lambda invoke --function-name tarifa:prod --cli-binary-format raw-in-base64-out --payload '{"kg": 2}' respuesta.json > /dev/null
cat respuesta.json; echo
```

```bash
python3 -m zipfile -c funcion.zip tarifa.py
aws lambda create-function --function-name tarifa --runtime python3.12 --handler tarifa.handler --role $ROL --zip-file fileb://funcion.zip --query FunctionName --output text
aws lambda wait function-active-v2 --function-name tarifa
aws lambda publish-version --function-name tarifa --query Version --output text
aws lambda create-alias --function-name tarifa --name prod --function-version 1 --query Name --output text
bash probar.sh
```

```salida
tarifa
1
prod
{"precio": 11000}
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: producción cobra `11000` por 2 kilos.
2. Publica dos veces seguidas sin cambiar nada y lista con `aws lambda list-versions-by-function --function-name tarifa --query 'Versions[].Version'`: Lambda no crea una versión nueva si el código es igual.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «La aplicación y su puerta de producción», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `ResourceConflictException` significa que la función ya existe de un intento anterior; bórrala con `aws lambda delete-function --function-name tarifa`.

### Tema 2: CodeBuild: las pruebas deciden · Integración · 35 min

#### Explicación

Antes de que un cambio avance, alguien debe probarlo en una máquina limpia. En tu computador puede pasar por algo que instalaste hace un año y olvidaste.

**CodeBuild** abre un contenedor nuevo, descarga tu código desde S3, ejecuta las órdenes del **buildspec** y lo destruye. Si una orden termina con error, la compilación queda `FAILED`.

El código se sube como un solo archivo comprimido a un **bucket** con versiones activadas: cada subida conserva la anterior.

#### Ejemplos

```animacion
cl20-codebuild
```

**Ejemplo 1 · La prueba y el proyecto**

`entrega/test_tarifa.py`

```python
# Prueba de contrato del precio esperado para frenar el pipeline antes de desplegar una regresión.
import unittest
import tarifa


class PruebaTarifa(unittest.TestCase):
    def test_dos_kilos(self):
        self.assertEqual(tarifa.handler({"kg": 2}, None)["precio"], 11000)
```

`entrega/subir.sh`

```bash
#!/bin/bash
# Empaqueta el código y las pruebas y los sube
python3 -m zipfile -c app.zip tarifa.py test_tarifa.py
aws s3 cp app.zip s3://aurora-entrega/app.zip > /dev/null && echo "subido"
```

`entrega/pruebas.json`

```json
{
  "name": "pruebas",
  "source": { "type": "S3", "location": "aurora-entrega/app.zip",
    "buildspec": "version: 0.2\nphases:\n  build:\n    commands:\n      - python3 -m unittest" },
  "artifacts": { "type": "NO_ARTIFACTS" },
  "environment": { "type": "LINUX_CONTAINER", "computeType": "BUILD_GENERAL1_SMALL",
    "image": "public.ecr.aws/docker/library/python:3.12-alpine" },
  "serviceRole": "arn:aws:iam::000000000000:role/entrega"
}
```

`entrega/compilar.sh`

```bash
#!/bin/bash
# Lanza las pruebas, espera y muestra el veredicto
id=$(aws codebuild start-build --project-name pruebas --query build.id --output text)
for i in $(seq 90); do
  estado=$(aws codebuild batch-get-builds --ids "$id" --query 'builds[0].buildStatus' --output text)
  [ "$estado" != IN_PROGRESS ] && break; sleep 2
done
echo "$estado"
```

```bash
aws s3 mb s3://aurora-entrega > /dev/null
aws s3api put-bucket-versioning --bucket aurora-entrega --versioning-configuration Status=Enabled
bash subir.sh
aws codebuild create-project --cli-input-json file://pruebas.json --query project.name --output text
bash compilar.sh
```

```salida
subido
pruebas
SUCCEEDED
```

**Ejemplo 2 · Un error que las pruebas atrapan**

Alguien escribe 150 donde iba 1500. El programa no se rompe: simplemente cobra mal.

```bash
sed -i.bak 's/1500 \* kg/150 * kg/' tarifa.py
bash subir.sh
bash compilar.sh
aws logs filter-log-events --log-group-name /aws/codebuild/pruebas --filter-pattern AssertionError --query 'events[-1].message' --output text
mv tarifa.py.bak tarifa.py
```

```salida
subido
FAILED
AssertionError: 8300 != 11000
```

#### Comprueba que funciona

1. Ejecuta los dos ejemplos.
2. **Rompe y comprueba · 3 min:** predice el resultado si borras `test_tarifa.py` del comando de `subir.sh`. Con Python 3.12, `unittest` termina con error cuando no encuentra pruebas, así que la compilación falla.

**Si no ves eso:** la primera compilación tarda más porque descarga la imagen de Python.

### Tema 3: CodeDeploy: soltar el cambio a unos pocos · Integración · 35 min

#### Explicación

Las pruebas solo revisan lo que alguien pensó en probar. Por eso no conviene entregar la versión nueva a todos de golpe.

**CodeDeploy** mueve el alias por partes. Un despliegue **canario** manda primero una porción pequeña del tráfico a la versión nueva, espera, y solo después manda el resto.

La configuración `LambdaCanary10Percent5Minutes` significa 10 % durante 5 minutos. **Floci acorta esa espera a unos segundos**; en AWS tardará los 5 minutos completos.

Qué mover se describe en un documento llamado **AppSpec**: qué función, qué alias, de cuál versión a cuál.

#### Ejemplos

```animacion
cl20-canario
```

**Ejemplo 1 · Preparar el despliegue**

`entrega/desplegar.sh`

```bash
#!/bin/bash
# desplegar.sh <versión actual> <versión nueva> [validador]
python3 - "$@" <<'PY'
import json, sys
actual, nueva = sys.argv[1], sys.argv[2]
spec = {"version": 0.0, "Resources": [{"tarifa": {"Type": "AWS::Lambda::Function",
        "Properties": {"Name": "tarifa", "Alias": "prod", "CurrentVersion": actual, "TargetVersion": nueva}}}]}
if len(sys.argv) > 3:
    spec["Hooks"] = [{"BeforeAllowTraffic": sys.argv[3]}]
json.dump({"revisionType": "AppSpecContent", "appSpecContent": {"content": json.dumps(spec)}}, open("revision.json", "w"))
PY
aws deploy create-deployment --application-name tarifa --deployment-group-name prod --revision file://revision.json --query deploymentId --output text > despliegue.txt
echo "despliegue creado"
```

`entrega/alias.sh`

```bash
#!/bin/bash
# Versión principal de prod y, si hay canario, qué parte va a la nueva
aws lambda get-alias --function-name tarifa --name prod --query '[FunctionVersion, RoutingConfig.AdditionalVersionWeights]' --output json | tr -d ' \n'; echo
```

La tarifa fija sube a 9.000. Se cambian el código y su prueba, se publica la versión 2 y todavía nadie la recibe.

```bash
sed -i.bak 's/8000 +/9000 +/' tarifa.py; sed -i.bak 's/11000)/12000)/' test_tarifa.py; rm *.bak
python3 -m zipfile -c funcion.zip tarifa.py
aws lambda update-function-code --function-name tarifa --zip-file fileb://funcion.zip --query FunctionName --output text
aws lambda wait function-updated-v2 --function-name tarifa
aws lambda publish-version --function-name tarifa --query Version --output text
aws deploy create-application --application-name tarifa --compute-platform Lambda > /dev/null
aws deploy create-deployment-group --application-name tarifa --deployment-group-name prod --service-role-arn $ROL --deployment-config-name CodeDeployDefault.LambdaCanary10Percent5Minutes --deployment-style deploymentType=BLUE_GREEN,deploymentOption=WITH_TRAFFIC_CONTROL > /dev/null
bash probar.sh
```

```salida
tarifa
2
{"precio": 11000}
```

**Ejemplo 2 · Ver pasar el canario**

```bash
bash desplegar.sh 1 2
sleep 2; bash alias.sh
sleep 30; bash alias.sh
bash probar.sh
```

```salida
despliegue creado
["1",{"2":0.1}]
["2",null]
{"precio": 12000}
```

La segunda línea es el canario: la versión 1 sigue siendo la principal y el 10 % va a la 2. Después, todo pasa a la 2.

#### Comprueba que funciona

1. Ejecuta los dos ejemplos.
2. Mira el veredicto: `aws deploy get-deployment --deployment-id $(cat despliegue.txt) --query deploymentInfo.status --output text` responde `Succeeded`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «CodeDeploy: soltar el cambio a unos pocos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si la segunda línea ya muestra `["2",null]`, pasaron varios segundos antes de mirar; es el tiempo acortado de Floci.

### Tema 4: El validador: volver atrás solo · Experto · 35 min

#### Explicación

Mirar el canario a mano no sirve a las tres de la mañana. CodeDeploy puede preguntarle a un programa tuyo antes de mover el tráfico.

Ese programa es un **hook** (gancho): otra función Lambda. CodeDeploy la llama en el momento `BeforeAllowTraffic`, y ella responde `Succeeded` o `Failed`.

Si responde `Failed`, el despliegue se cancela y el alias no se mueve. Nadie tuvo que despertarse.

#### Ejemplos

```animacion
cl20-validador
```

**Ejemplo 1 · Instalar el validador**

`entrega/validar.py`

```python
import json
import boto3


def handler(evento, contexto):
    # Prueba la versión recién publicada: un paquete pesado nunca puede costar menos
    lam = boto3.client("lambda")

    def precio(kg):
        r = lam.invoke(FunctionName="tarifa", Payload=json.dumps({"kg": kg}))
        return json.load(r["Payload"]).get("precio", 0)

    sano = 0 < precio(1) < precio(10)
    print("precios coherentes" if sano else "precios sin sentido")
    boto3.client("codedeploy").put_lifecycle_event_hook_execution_status(
        deploymentId=evento["DeploymentId"],
        lifecycleEventHookExecutionId=evento["LifecycleEventHookExecutionId"],
        status="Succeeded" if sano else "Failed",
    )
```

```bash
python3 -m zipfile -c validar.zip validar.py
aws lambda create-function --function-name CodeDeployHook_validar --runtime python3.12 --handler validar.handler --role $ROL --timeout 30 --zip-file fileb://validar.zip --query FunctionName --output text
aws lambda wait function-active-v2 --function-name CodeDeployHook_validar
```

```salida
CodeDeployHook_validar
```

**Ejemplo 2 · Una versión rota intenta salir**

Alguien pone un menos donde iba un más y publica sin correr las pruebas.

```bash
sed 's/9000 + 1500/9000 - 1500/' tarifa.py > rota.py && mkdir -p rota && mv rota.py rota/tarifa.py
(cd rota && python3 -m zipfile -c ../funcion.zip tarifa.py)
aws lambda update-function-code --function-name tarifa --zip-file fileb://funcion.zip --query FunctionName --output text
aws lambda wait function-updated-v2 --function-name tarifa
aws lambda publish-version --function-name tarifa --query Version --output text
bash desplegar.sh 2 3 CodeDeployHook_validar
sleep 20
aws deploy get-deployment --deployment-id $(cat despliegue.txt) --query deploymentInfo.status --output text
aws deploy get-deployment --deployment-id $(cat despliegue.txt) --query deploymentInfo.errorInformation.message --output text
bash alias.sh
bash probar.sh
```

```salida
tarifa
3
despliegue creado
Failed
Hook function reported failure: BeforeAllowTraffic
["2",null]
{"precio": 12000}
```

La versión 3 existe, pero ningún cliente la usó: producción sigue en la 2.

#### Comprueba que funciona

1. Ejecuta los dos ejemplos.
2. Lee lo que dijo el validador: `aws logs filter-log-events --log-group-name /aws/lambda/CodeDeployHook_validar --filter-pattern precios --query 'events[].message' --output text` muestra `precios sin sentido`.
3. **Rompe y comprueba · 3 min:** predice qué pasa si el validador nunca responde. En AWS el despliegue espera hasta una hora y luego falla; no lo des por aprobado.

**Si no ves eso:** si el estado sigue `InProgress`, espera unos segundos y consulta otra vez.

### Tema 5: CodePipeline: todo el camino, y cierre · Experto · 50 min

#### Explicación

Ya tienes las piezas, pero alguien tiene que ejecutarlas en orden. **CodePipeline** las encadena en **etapas**: si una falla, las siguientes no corren.

Este tendrá cuatro: **Fuente** (el archivo en S3), **Pruebas** (CodeBuild), **Aprobación** (una persona dice sí) y **Despliegue** (una Lambda que publica y llama a CodeDeploy).

En AWS cada etapa entrega sus archivos a la siguiente. **Floci 2.7.0 no los entrega**: por eso CodeBuild y la Lambda leen el mismo archivo directamente de S3.

#### Ejemplos

```animacion
cl20-pipeline
```

**Ejemplo 1 · La función que despliega**

`entrega/desplegador.py`

```python
import json
import time
import boto3


def handler(evento, contexto):
    trabajo = evento["CodePipeline.job"]["id"]
    lam = boto3.client("lambda")
    cd = boto3.client("codedeploy")
    pipeline = boto3.client("codepipeline")

    # 1. Publicar como versión nueva el mismo código que pasó las pruebas
    lam.update_function_code(FunctionName="tarifa", S3Bucket="aurora-entrega", S3Key="app.zip")
    lam.get_waiter("function_updated_v2").wait(FunctionName="tarifa")
    nueva = lam.publish_version(FunctionName="tarifa")["Version"]
    actual = lam.get_alias(FunctionName="tarifa", Name="prod")["FunctionVersion"]

    # 2. Canario con validador
    spec = {"version": 0.0, "Resources": [{"tarifa": {"Type": "AWS::Lambda::Function", "Properties": {
        "Name": "tarifa", "Alias": "prod", "CurrentVersion": actual, "TargetVersion": nueva}}}],
        "Hooks": [{"BeforeAllowTraffic": "CodeDeployHook_validar"}]}
    despliegue = cd.create_deployment(applicationName="tarifa", deploymentGroupName="prod", revision={
        "revisionType": "AppSpecContent", "appSpecContent": {"content": json.dumps(spec)}})["deploymentId"]

    # 3. Contarle el resultado al pipeline
    estado = "InProgress"
    for _ in range(40):
        estado = cd.get_deployment(deploymentId=despliegue)["deploymentInfo"]["status"]
        if estado in ("Succeeded", "Failed", "Stopped"):
            break
        time.sleep(2)
    try:
        if estado == "Succeeded":
            pipeline.put_job_success_result(jobId=trabajo)
        else:
            pipeline.put_job_failure_result(jobId=trabajo, failureDetails={"type": "JobFailed", "message": "Despliegue " + estado})
    except pipeline.exceptions.JobNotFoundException:
        # Floci 2.7.0 no registra el trabajo: decide según si la función termina con error
        if estado != "Succeeded":
            raise RuntimeError("Despliegue " + estado)
```

En AWS la función avisa el resultado con `put_job_success_result`. Floci 2.7.0 no recibe ese aviso y mira si la función terminó con error, así que el código cubre los dos casos.

Esperar dentro de la función sirve aquí porque Floci acorta los tiempos. En AWS, con un canario de 5 minutos, la función responde con un *token de continuación* y el pipeline la vuelve a llamar.

**Ejemplo 2 · Definir las cuatro etapas**

`entrega/pipeline.json`

```json
{
  "name": "entrega",
  "roleArn": "arn:aws:iam::000000000000:role/entrega",
  "artifactStore": { "type": "S3", "location": "aurora-entrega" },
  "stages": [
    { "name": "Fuente", "actions": [{ "name": "codigo",
      "actionTypeId": { "category": "Source", "owner": "AWS", "provider": "S3", "version": "1" },
      "configuration": { "S3Bucket": "aurora-entrega", "S3ObjectKey": "app.zip", "PollForSourceChanges": "false" },
      "outputArtifacts": [{ "name": "fuente" }] }] },
    { "name": "Pruebas", "actions": [{ "name": "unitarias",
      "actionTypeId": { "category": "Build", "owner": "AWS", "provider": "CodeBuild", "version": "1" },
      "configuration": { "ProjectName": "pruebas" },
      "inputArtifacts": [{ "name": "fuente" }] }] },
    { "name": "Aprobacion", "actions": [{ "name": "visto-bueno",
      "actionTypeId": { "category": "Approval", "owner": "AWS", "provider": "Manual", "version": "1" } }] },
    { "name": "Despliegue", "actions": [{ "name": "canario",
      "actionTypeId": { "category": "Invoke", "owner": "AWS", "provider": "Lambda", "version": "1" },
      "configuration": { "FunctionName": "desplegador" },
      "inputArtifacts": [{ "name": "fuente" }] }] }
  ]
}
```

`entrega/etapas.sh`

```bash
#!/bin/bash
# Estado de cada etapa
aws codepipeline get-pipeline-state --name entrega --query 'stageStates[].[stageName, latestExecution.status]' --output text
```

```bash
python3 -m zipfile -c desplegador.zip desplegador.py
aws lambda create-function --function-name desplegador --runtime python3.12 --handler desplegador.handler --role $ROL --timeout 120 --zip-file fileb://desplegador.zip --query FunctionName --output text
aws lambda wait function-active-v2 --function-name desplegador
aws codepipeline create-pipeline --pipeline file://pipeline.json --query pipeline.name --output text
```

```salida
desplegador
entrega
```

**Ejemplo 3 · Un cambio con error no pasa**

La tarifa fija subirá a 9.500, pero quien la cambió olvidó actualizar la prueba. Para el pipeline, eso es un error.

```bash
sed -i.bak 's/9000 +/9500 +/' tarifa.py; rm tarifa.py.bak
bash subir.sh
aws codepipeline start-pipeline-execution --name entrega > /dev/null
sleep 40; bash etapas.sh
bash probar.sh
```

```salida
subido
Fuente	Succeeded
Pruebas	Failed
Aprobacion	None
Despliegue	None
{"precio": 12000}
```

**Ejemplo 4 · Corregir, aprobar y llegar a producción**

```bash
sed -i.bak 's/12000)/12500)/' test_tarifa.py; rm test_tarifa.py.bak
bash subir.sh
aws codepipeline start-pipeline-execution --name entrega > /dev/null
sleep 40; bash etapas.sh
```

```salida
subido
Fuente	Succeeded
Pruebas	Succeeded
Aprobacion	InProgress
Despliegue	None
```

El pipeline se detuvo a esperar. Aprobar necesita una ficha que identifica esa ejecución, para no aprobar por error otra.

```bash
ficha=$(aws codepipeline get-pipeline-state --name entrega --query "stageStates[?stageName=='Aprobacion'].actionStates[0].latestExecution.token" --output text)
aws codepipeline put-approval-result --pipeline-name entrega --stage-name Aprobacion --action-name visto-bueno --token "$ficha" --result summary=revisado,status=Approved > /dev/null
sleep 45; bash etapas.sh
bash probar.sh
```

```salida
Fuente	Succeeded
Pruebas	Succeeded
Aprobacion	Succeeded
Despliegue	Succeeded
{"precio": 12500}
```

**Ejemplo 5 · Limpiar**

```bash
docker compose down -v > /dev/null 2>&1 && echo "apagado"
```

```salida
apagado
```

#### Comprueba que funciona

1. Ejecuta los cinco ejemplos en orden.
2. **Rompe y comprueba · 5 min:** antes de limpiar, sube un código con la resta del tema 4 **y** una prueba que la acepte, y apruébalo. Predice dónde se detiene: en Despliegue, porque el validador no confía en tus pruebas.

**Si no ves eso:** si una etapa sigue `InProgress`, espera y ejecuta `bash etapas.sh` otra vez. Para ver por qué falló, usa `aws codepipeline list-action-executions --pipeline-name entrega`.

## Autoevaluación del capítulo

```practica
id: cl20-alias
pregunta: Los clientes llaman a tarifa:prod. La versión nueva cobra mal. ¿Qué es lo más rápido y seguro?
opciones:
- [x] Mover el alias prod a la versión anterior
- Corregir el código y publicar encima de la versión rota
- Borrar la función y crearla otra vez
solucion: Las versiones publicadas no cambian, así que la anterior sigue intacta y basta con apuntar el alias a ella.
paso: La versión publicada antes no cambió: sigue siendo la que funcionaba.
paso: El alias es solo un puntero, así que moverlo no requiere construir nada.
```

```practica
id: cl20-canario
pregunta: ¿Para qué sirve enviar primero el 10 % del tráfico a la versión nueva?
opciones:
- [x] Para que un fallo que las pruebas no vieron afecte a pocos
- Para que la función responda más rápido
- Para pagar solo el 10 % del despliegue
solucion: El canario limita cuántos clientes sufren un error que nadie pensó en probar.
paso: Las pruebas solo cubren los casos que alguien escribió.
paso: Si el fallo aparece con tráfico real, solo lo sufre la porción del canario.
```

## Qué sigue

En el [módulo 16](/curso/cloud/16) puedes repasar el proyecto integrador de la primera parte y agregarle esta cadena de entrega.
