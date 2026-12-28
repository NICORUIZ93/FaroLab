# Módulo 23: Auditoría y permisos de tu aplicación

**Objetivo:** saber quién hizo qué en tu cuenta, decidir en un solo lugar quién puede ver cada pedido y revisar que la configuración cumpla tus reglas.

**Vienes de:** [Módulo 22: El borde: CloudFront, certificados y firewall web](/curso/cloud/22).

El día que algo desaparece, la primera pregunta es quién fue. Si el registro no estaba encendido antes, ya no hay respuesta. Necesitas Docker, la AWS CLI y Python 3.

## Punto de partida

```bash
mkdir -p ~/labs/cloud/aurora/auditoria && cd ~/labs/cloud/aurora/auditoria
```

`auditoria/docker-compose.yml`

```yaml
# Usa bridge para aislar la red del laboratorio y expone solo el endpoint 4566.
# docker.sock permite crear contenedores auxiliares de servicios; no exponer este socket en producción.
name: aurora-auditoria
services:
  floci:
    image: floci/floci:2.7.0
    container_name: floci
    ports: ["4566:4566"]
    network_mode: bridge
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
```

El volumen permite a Floci arrancar otro contenedor para evaluar permisos (tema 3).

Si vienes de otro capítulo, detén antes sus contenedores, porque usan el mismo nombre y puerto.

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

### Tema 1: CloudTrail: quién hizo qué · Integración · 35 min

#### Explicación

Todo lo que se hace en AWS es una llamada: crear, leer o borrar. **CloudTrail** anota cada una como un **evento**: qué operación, quién, desde dónde y a qué hora.

Para que esa anotación sirva, cada persona necesita **su propio usuario**. Si tres comparten una clave, el registro dirá el nombre de la clave, no el de la persona.

Un **rastro** (*trail*) copia los eventos a un bucket de S3 para guardarlos meses o años. Sin rastro, AWS solo conserva los últimos 90 días.

#### Ejemplos

```animacion
cl23-quien
```

**Ejemplo 1 · Encender el registro y provocar un problema**

`auditoria/como.sh`

```bash
#!/bin/bash
# como.sh <usuario> <comando aws...>: ejecuta el comando con las claves de ese usuario
read -r AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY < "claves-$1.txt"; shift
export AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY
aws "$@"
```

Primero el rastro, **antes** de que pase nada. Después, una compañera crea el bucket de facturas y un compañero lo borra.

```bash
aws s3 mb s3://aurora-rastro > /dev/null
aws cloudtrail create-trail --name aurora --s3-bucket-name aurora-rastro --query Name --output text
aws cloudtrail start-logging --name aurora
for u in diana carlos; do
  aws iam create-user --user-name $u > /dev/null
  aws iam create-access-key --user-name $u --query 'AccessKey.[AccessKeyId, SecretAccessKey]' --output text > claves-$u.txt
done
bash como.sh diana s3 mb s3://aurora-facturas
bash como.sh carlos s3 rb s3://aurora-facturas
```

```salida
aurora
make_bucket: aurora-facturas
remove_bucket: aurora-facturas
```

**Ejemplo 2 · Preguntar quién fue**

`auditoria/quien.py`

```python
# quien.py <operación>: quién la hizo y sobre qué bucket
import json
import subprocess
import sys

salida = subprocess.check_output(["aws", "cloudtrail", "lookup-events", "--output", "json",
                                  "--lookup-attributes", f"AttributeKey=EventName,AttributeValue={sys.argv[1]}"])
for evento in reversed(json.loads(salida)["Events"]):
    detalle = json.loads(evento["CloudTrailEvent"])
    identidad = detalle["userIdentity"]
    quien = identidad.get("userName", identidad["type"])
    print(quien, detalle["eventName"], detalle["requestParameters"].get("bucketName", ""))
```

```bash
sleep 5
python3 quien.py CreateBucket
python3 quien.py DeleteBucket
```

```salida
Root CreateBucket aurora-rastro
diana CreateBucket aurora-facturas
carlos DeleteBucket aurora-facturas
```

`Root` es la identidad principal de la cuenta, la que usas con las claves de práctica. En una cuenta real no debe aparecer en el día a día: es la primera alarma que conviene tener.

Cada evento trae además la dirección de origen y el programa usado. En AWS tardan unos minutos en aparecer.

#### Comprueba que funciona

1. Ejecuta los dos ejemplos.
2. Borra un usuario con `aws iam delete-access-key` y `aws iam delete-user`, y vuelve a consultar. Sus eventos siguen ahí: el registro no depende de que el usuario exista.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «CloudTrail: quién hizo qué», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si la consulta sale vacía, espera unos segundos y repítela.

### Tema 2: El rastro guardado: investigar semanas después · Experto · 35 min

#### Explicación

La consulta rápida solo mira lo reciente. Para investigar algo de hace meses, o entregárselo a un auditor, se leen los archivos que el rastro dejó en S3.

Son archivos **JSON comprimidos**, organizados por cuenta, región y fecha. Cada uno trae una lista `Records` de eventos.

El bucket del rastro es la prueba. Quien pueda borrarlo puede borrar sus huellas, así que en una empresa vive en **otra cuenta**, con versiones y bloqueo contra borrado.

#### Ejemplos

```animacion
cl23-rastro
```

**Ejemplo 1 · Buscar todos los borrados**

`auditoria/investigar.py`

```python
# Recorre los archivos del rastro y lista todo lo que borró algo
import glob
import gzip
import json

vistos = set()
for ruta in glob.glob("copia/**/*.json.gz", recursive=True):
    for e in json.load(gzip.open(ruta))["Records"]:
        if e["eventName"].startswith("Delete") and e["eventID"] not in vistos:
            vistos.add(e["eventID"])
            quien = e["userIdentity"].get("userName", e["userIdentity"]["type"])
            print(f'{quien}: {e["eventName"]} en {e["eventSource"]}')
```

```bash
for i in $(seq 40); do   # el rastro se entrega por tandas: espera hasta un par de minutos
  aws s3 sync s3://aurora-rastro copia > /dev/null
  python3 investigar.py | grep -q DeleteBucket && break
  sleep 5
done
find copia -name '*.json.gz' | head -1 | grep -o 'CloudTrail/us-east-1'
python3 investigar.py
```

```salida
CloudTrail/us-east-1
carlos: DeleteBucket en s3.amazonaws.com
```

La respuesta tiene nombre y operación. Con esto se habla con la persona, se revisan sus permisos y se corrige la causa: ¿por qué podía borrar facturas?

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 3 min:** predice qué se registra si ejecutas `aws cloudtrail stop-logging --name aurora`, creas un bucket y consultas el rastro. Ese bucket no queda en los archivos nuevos. Por eso detener el registro es otra alarma obligatoria; vuelve a encenderlo después.

**Si no ves eso:** si `copia` está vacía, el archivo aún no se entregó; espera un minuto y repite el `sync`.

### Tema 3: Verified Permissions: quién puede ver cada pedido · Experto · 45 min

#### Explicación

IAM decide qué puede hacer alguien con los **servicios de AWS**. Pero «¿puede Luis ver el pedido 1?» es una pregunta de **tu aplicación**, y suele acabar repartida en condiciones por todo el código.

**Amazon Verified Permissions** saca esas reglas a un solo sitio. Se escriben en **Cedar**, un lenguaje pensado para permisos: `permit` permite y `forbid` prohíbe.

Tu programa pregunta: quién (**principal**), qué quiere hacer (**acción**) y sobre qué (**recurso**). Recibe `ALLOW` o `DENY`.

Dos reglas mandan: lo que nadie permite está prohibido, y **un `forbid` gana** sobre cualquier `permit`.

#### Ejemplos

```animacion
cl23-permisos
```

**Ejemplo 1 · Tres reglas**

La primera vez tarda más, porque Floci descarga el evaluador de Cedar.

`auditoria/reglas.py`

```python
# Crea el almacén de políticas y las tres reglas de la tienda
import json
import subprocess


def aws(*args):
    return subprocess.check_output(["aws", "verifiedpermissions", *args, "--output", "text"], text=True).strip()


almacen = aws("create-policy-store", "--validation-settings", "mode=OFF", "--query", "policyStoreId")
reglas = [
    # la dueña del pedido puede verlo
    'permit(principal, action == Action::"ver", resource) when { resource.duenio == principal };',
    # el equipo de soporte puede ver cualquiera
    'permit(principal in Grupo::"soporte", action == Action::"ver", resource);',
    # un pedido archivado no lo ve nadie
    'forbid(principal, action, resource) when { resource.archivado };',
]
for regla in reglas:
    aws("create-policy", "--policy-store-id", almacen, "--definition", json.dumps({"static": {"statement": regla}}))
open("almacen.txt", "w").write(almacen)
print(len(reglas), "reglas creadas")
```

`auditoria/puede.py`

```python
# puede.py <archivado: si|no>: pregunta por las tres personas sobre el pedido 1
import json
import subprocess
import sys


def entidad(tipo, nombre):
    return {"entityType": tipo, "entityId": nombre}


datos = {"entityList": [
    {"identifier": entidad("Usuario", "sofia"), "parents": [entidad("Grupo", "soporte")]},
    {"identifier": entidad("Pedido", "1"), "attributes": {
        "duenio": {"entityIdentifier": entidad("Usuario", "ana")},
        "archivado": {"boolean": sys.argv[1] == "si"}}},
]}
for persona in ["ana", "luis", "sofia"]:
    respuesta = subprocess.check_output([
        "aws", "verifiedpermissions", "is-authorized", "--output", "text", "--query", "decision",
        "--policy-store-id", open("almacen.txt").read(),
        "--principal", f"entityType=Usuario,entityId={persona}",
        "--action", "actionType=Action,actionId=ver",
        "--resource", "entityType=Pedido,entityId=1",
        "--entities", json.dumps(datos)], text=True).strip()
    print(persona, respuesta)
```

```bash
python3 reglas.py
echo "pedido activo"; python3 puede.py no
echo "pedido archivado"; python3 puede.py si
```

```salida
3 reglas creadas
pedido activo
ana ALLOW
luis DENY
sofia ALLOW
pedido archivado
ana DENY
luis DENY
sofia DENY
```

Luis no tiene ninguna regla que lo permita. Al archivar el pedido, el `forbid` anula incluso a la dueña. Cambiar quién ve qué ya no exige tocar el programa.

El programa debe enviar **datos verdaderos**: si el navegador pudiera decir quién es el dueño, cualquiera se autorizaría solo.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 3 min:** predice qué cambia si agregas a Luis al grupo `soporte` en `puede.py`. Pasa a `ALLOW` en el pedido activo y sigue en `DENY` en el archivado.

**Si no ves eso:** si todo responde `DENY`, revisa que `almacen.txt` exista y que las reglas se hayan creado.

### Tema 4: Config: revisar que todo cumpla, y cierre · Experto · 35 min

#### Explicación

Las reglas de una empresa («todo bucket guarda versiones») se incumplen con el tiempo, sin mala intención.

**AWS Config** registra cómo está configurado cada recurso y lo compara con reglas. Lo que no cumple aparece como `NON_COMPLIANT`.

**Floci guarda la regla pero no la evalúa**: siempre responde que faltan datos. Para practicar la idea, escribe tú la comprobación; es útil además en cualquier entorno.

#### Ejemplos

```animacion
cl23-cumplimiento
```

**Ejemplo 1 · La regla que no se evalúa**

```bash
aws configservice put-config-rule --config-rule '{"ConfigRuleName":"buckets-con-versiones","Source":{"Owner":"AWS","SourceIdentifier":"S3_BUCKET_VERSIONING_ENABLED"}}'
aws configservice start-config-rules-evaluation --config-rule-names buckets-con-versiones
sleep 5
aws configservice describe-compliance-by-config-rule --query 'ComplianceByConfigRules[0].Compliance.ComplianceType' --output text
```

```salida
INSUFFICIENT_DATA
```

No digas que un recurso cumple porque no hay incumplimientos: puede que nadie lo haya mirado.

**Ejemplo 2 · Tu propia comprobación**

`auditoria/cumple.sh`

```bash
#!/bin/bash
# Revisa que cada bucket guarde versiones; termina con error si alguno no
fallos=0
for b in $(aws s3api list-buckets --query 'Buckets[].Name' --output text | tr '\t' '\n' | sort); do
  estado=$(aws s3api get-bucket-versioning --bucket "$b" --query Status --output text)
  if [ "$estado" = Enabled ]; then echo "cumple    $b"; else echo "NO CUMPLE $b"; fallos=1; fi
done
exit $fallos
```

```bash
aws s3 mb s3://aurora-fotos > /dev/null
bash cumple.sh || echo "hay incumplimientos"
for b in aurora-fotos aurora-rastro; do aws s3api put-bucket-versioning --bucket $b --versioning-configuration Status=Enabled; done
bash cumple.sh && echo "todo en orden"
```

```salida
NO CUMPLE aurora-fotos
NO CUMPLE aurora-rastro
hay incumplimientos
cumple    aurora-fotos
cumple    aurora-rastro
todo en orden
```

Fíjate en que el bucket del rastro tampoco cumplía: la prueba de tu auditoría estaba sin protección. Como el guion termina con error, puede frenar una entrega en CodeBuild.

**Ejemplo 3 · Limpiar**

```bash
rm -f claves-*.txt
docker rm -f floci-aws-cedar > /dev/null 2>&1
docker compose down -v > /dev/null 2>&1 && echo "apagado"
```

```salida
apagado
```

#### Comprueba que funciona

1. Ejecuta los tres ejemplos en orden.
2. Explica por qué los archivos `claves-*.txt` se borran al final: son credenciales. Nunca se suben a un repositorio.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Config: revisar que todo cumpla, y cierre», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si aparecen otros buckets, son de una práctica anterior que no limpiaste.

### Tema 5: AWS Organizations y políticas de control (SCP) · Experto · 45 min

#### Explicación

Las empresas separan producción, pruebas y equipos en **cuentas distintas**: un error o un gasto no afecta al resto. **Organizations** las agrupa en **unidades organizativas (OU)** y cobra todo en una factura.

Una **SCP** fija el **techo** de permisos de las cuentas de una OU: aunque alguien sea administrador, lo denegado por la SCP queda denegado. Una SCP no concede permisos, solo limita, y no aplica a la cuenta principal.

#### Ejemplos

```animacion
clx-org
```

**Preparación**

```bash
mkdir -p ~/labs/cloud/extra/org && cd ~/labs/cloud/extra/org
docker start floci 2>/dev/null || docker run -d --name floci -p 4566:4566 floci/floci:2.7.0
for i in $(seq 30); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
export AWS_ENDPOINT_URL=http://localhost:4566 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test AWS_DEFAULT_REGION=us-east-1
```

```bash
aws organizations create-organization --query Organization.FeatureSet --output text
ROOT=$(aws organizations list-roots --query 'Roots[0].Id' --output text)
OU=$(aws organizations create-organizational-unit --parent-id $ROOT --name pruebas-$RANDOM --query OrganizationalUnit.Id --output text)
aws organizations enable-policy-type --root-id $ROOT --policy-type SERVICE_CONTROL_POLICY --query 'Root.PolicyTypes[0].Status' --output text
echo '{"Version":"2012-10-17","Statement":[{"Effect":"Deny","Action":"s3:DeleteBucket","Resource":"*"}]}' > scp.json
P=$(aws organizations create-policy --name sin-borrar-$RANDOM --description "no borrar buckets" --type SERVICE_CONTROL_POLICY --content file://scp.json --query Policy.PolicySummary.Id --output text)
aws organizations attach-policy --policy-id $P --target-id $OU
aws organizations list-policies-for-target --target-id $OU --filter SERVICE_CONTROL_POLICY --query 'Policies[].Name' --output text
```

```salida
ALL
ENABLED
FullAWSAccess	sin-borrar-...
```

Si la organización ya existe, la primera orden avisa y puedes seguir. El emulador guarda la política; la denegación real se comprueba en AWS con una cuenta miembro.

#### Comprueba que funciona

1. La OU muestra `FullAWSAccess` más tu política de denegación.
2. **Rompe y comprueba · 3 min:** en un emulador recién creado, ejecuta `create-policy` **sin** habilitar antes el tipo: `PolicyTypeNotEnabledException`.

**Si no ves eso:** `AlreadyInOrganizationException` o `DuplicatePolicyException`: ya lo habías creado; puedes continuar.

## Autoevaluación del capítulo

```practica
id: cl23-quien
pregunta: Tres personas comparten la misma clave de acceso. Alguien borra un bucket. ¿Qué podrá decir CloudTrail?
opciones:
- [x] Qué clave se usó, pero no cuál de las tres personas
- El nombre real de la persona
- Nada, porque no registra borrados
solucion: El registro identifica credenciales; si se comparten, no se puede atribuir a nadie.
paso: Cada evento guarda la identidad de las credenciales usadas.
paso: Con un usuario por persona, la identidad señala a una sola.
```

```practica
id: cl23-forbid
pregunta: Una regla permite ver el pedido a su dueña y otra prohíbe ver pedidos archivados. ¿Qué pasa con un pedido archivado?
opciones:
- [x] La dueña no puede verlo
- La dueña puede verlo porque su regla es más específica
- Depende de qué regla se creó primero
solucion: En Cedar un forbid gana siempre, sin importar el orden.
paso: Se evalúan todas las reglas que coinciden.
paso: Si alguna es forbid, la decisión es DENY.
```

## Qué sigue

En el [módulo 16](/curso/cloud/16) puedes añadir al proyecto integrador un rastro y una comprobación de cumplimiento.
