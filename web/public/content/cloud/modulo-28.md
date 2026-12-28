# Módulo 28: Azure: lo mismo que ya sabes, con otros nombres

**Objetivo:** moverte por Azure reconociendo las piezas: grupos de recursos y políticas, archivos, colas y secretos.

**Vienes de:** [Módulo 27: Costos y respaldo](/curso/cloud/27).

Tu próximo trabajo puede usar Azure. Las ideas son las de AWS: cambian los nombres y algunas reglas. Aquí usas **Floci AZ**, un emulador local en el puerto 4577, con las librerías oficiales de Azure.

| En AWS | En Azure |
| --- | --- |
| Cuenta | Suscripción |
| Etiquetas y agrupación | Grupo de recursos |
| S3 | Blob Storage |
| SQS | Queue Storage |
| Secrets Manager | Key Vault |
| IAM | Microsoft Entra ID y roles |

Necesitas Docker, Python 3 y `curl`. No necesitas cuenta de Azure.

## Punto de partida

```bash
mkdir -p ~/labs/cloud/aurora/azure && cd ~/labs/cloud/aurora/azure
```

`azure/docker-compose.yml`

```yaml
# Usa el puerto 4577 para evitar colisiones con el emulador AWS (4566) en entornos multi-nube.
name: aurora-azure
services:
  floci-az:
    image: floci/floci-az:0.20.0
    container_name: floci-az
    ports: ["4577:4577"]
```

```bash
docker compose up -d > /dev/null 2>&1
for i in $(seq 40); do curl -sf -o /dev/null localhost:4577/_floci/health && break; sleep 1; done
python3 -m venv entorno && entorno/bin/pip install -q azure-storage-blob==12.31.1 azure-storage-queue==12.18.2 && echo listo
```

```salida
listo
```

## Aprende construyendo

### Tema 1: Grupos de recursos y políticas · Integración · 35 min

#### Explicación

En Azure todo recurso vive dentro de un **grupo de recursos**. Borrar el grupo borra lo que contiene, así que se agrupa lo que nace y muere junto.

Todas las órdenes de administración pasan por **Azure Resource Manager (ARM)**, una API web. Aquí la llamas con `curl`; en Azure real además necesitas iniciar sesión.

**Azure Policy** rechaza **al crear** lo que incumple una regla. Es prevenir, no revisar después.

#### Ejemplos

```animacion
cl28-politica
```

**Ejemplo 1 · Un atajo y un grupo**

`azure/arm.sh`

```bash
#!/bin/bash
# arm.sh <ruta> <json> : crea o actualiza un recurso y muestra el código HTTP y el error
BASE=http://localhost:4577/subscriptions/00000000-0000-0000-0000-000000000001
curl -s -o respuesta.json -w '%{http_code}' -X PUT "$BASE/$1" -H 'content-type: application/json' -d "$2"
grep -o '"code":"[A-Za-z]*"' respuesta.json | head -1 | sed 's/"code":/ /'
echo
```

```bash
bash arm.sh 'resourcegroups/tienda?api-version=2023-04-01' '{"location":"eastus","tags":{"equipo":"ventas"}}'
```

```salida
201
```

`201` significa creado. `eastus` es la **región**.

**Ejemplo 2 · Prohibir recursos sin equipo**

La regla se **define** una vez y se **asigna** a la suscripción para que actúe.

```bash
P=providers/Microsoft.Authorization
bash arm.sh "$P/policyDefinitions/exige-equipo?api-version=2023-04-01" \
  '{"properties":{"mode":"All","policyRule":{"if":{"field":"tags[equipo]","exists":"false"},"then":{"effect":"deny"}}}}'
bash arm.sh "$P/policyAssignments/exige-equipo?api-version=2023-04-01" \
  '{"properties":{"policyDefinitionId":"/subscriptions/00000000-0000-0000-0000-000000000001/providers/Microsoft.Authorization/policyDefinitions/exige-equipo"}}'
bash arm.sh 'resourcegroups/sin-dueno?api-version=2023-04-01' '{"location":"eastus"}'
bash arm.sh 'resourcegroups/con-dueno?api-version=2023-04-01' '{"location":"eastus","tags":{"equipo":"datos"}}'
```

```salida
201
201
403 "RequestDisallowedByPolicy"
201
```

El grupo sin etiqueta **no llegó a existir**. En AWS viste cómo encontrar recursos sin dueño; aquí se impide crearlos.

#### Comprueba que funciona

1. Ejecuta los dos ejemplos.
2. **Rompe y comprueba · 3 min:** predice qué pasa si creas un grupo con la etiqueta `area` en lugar de `equipo`. Responde `403`: la regla busca ese nombre exacto.

**Si no ves eso:** abre `respuesta.json` para leer el mensaje completo.

### Tema 2: Blob Storage y enlaces temporales · Experto · 40 min

#### Explicación

Una **cuenta de almacenamiento** contiene **contenedores**, y dentro van los **blobs**: tus archivos. Es el equivalente de S3.

La clave de la cuenta abre **todo**. Para dejar ver un solo archivo se genera una **firma de acceso compartido (SAS)**: un enlace con permisos y fecha de vencimiento.

El emulador trae una cuenta de prueba, `devstoreaccount1`, con una clave **pública y conocida**. Solo sirve en tu computador.

#### Ejemplos

```animacion
cl28-sas
```

**Ejemplo 1 · Subir un archivo y compartirlo un rato**

`azure/conexion.py`

```python
# Datos de la cuenta de prueba del emulador (públicos: no sirven en Azure)
CUENTA = "devstoreaccount1"
CLAVE = "Eby8vdM02xNOcqFlqUwJPLlmEtlCDXJ1OUzFT50uSRZ6IFsuFq2UVErCz4I6tq/K1SZFPTOtr/KBHBeksoGMGw=="
CONEXION = (f"DefaultEndpointsProtocol=http;AccountName={CUENTA};AccountKey={CLAVE};"
            f"BlobEndpoint=http://localhost:4577/{CUENTA};"
            f"QueueEndpoint=http://localhost:4577/{CUENTA}-queue;")
```

`azure/factura.py`

```python
# Sube una factura y prueba un enlace vigente y uno vencido
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone

from azure.storage.blob import BlobSasPermissions, BlobServiceClient, generate_blob_sas

from conexion import CLAVE, CONEXION, CUENTA

contenedor = BlobServiceClient.from_connection_string(CONEXION).create_container("facturas")
blob = contenedor.upload_blob("f-001.txt", b"total 50000")
print("subidos:", [b.name for b in contenedor.list_blobs()])


def abrir(minutos):
    vence = datetime.now(timezone.utc) + timedelta(minutes=minutos)
    firma = generate_blob_sas(CUENTA, "facturas", "f-001.txt", account_key=CLAVE,
                              permission=BlobSasPermissions(read=True), expiry=vence)
    try:
        return urllib.request.urlopen(f"{blob.url}?{firma}").read().decode()
    except urllib.error.HTTPError as error:
        return f"rechazado ({error.code})"


print("enlace de 5 minutos:", abrir(5))
print("enlace vencido:", abrir(-5))
```

```bash
entorno/bin/python factura.py
```

```salida
subidos: ['f-001.txt']
enlace de 5 minutos: total 50000
enlace vencido: rechazado (403)
```

La firma se comprueba de verdad: si cambias un carácter, falla.

**Cuidado:** este emulador **sí entrega el archivo a quien pide la dirección sin firma**. Azure rechaza esa petición si el contenedor es privado, que es lo normal. No uses el emulador para probar quién puede entrar sin credenciales.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Cambia el permiso a `BlobSasPermissions(write=True)` y repite. El enlace vigente responde `403`: permite escribir, no leer. Restaura `read=True`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Blob Storage y enlaces temporales», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si dice que el contenedor ya existe, reinicia con `docker compose restart` y repite.

### Tema 3: Queue Storage: tareas que esperan su turno · Experto · 35 min

#### Explicación

**Queue Storage** es la cola sencilla de Azure. Quien recibe un mensaje lo **esconde** un tiempo, el **visibility timeout**, igual que en SQS.

Si termina, lo borra. Si se cae, el mensaje **reaparece** y el contador `dequeue_count` sube. Con ese contador puedes apartar las tareas que fallan siempre.

Para temas, suscripciones u orden garantizado existe **Azure Service Bus**.

#### Ejemplos

```animacion
cl28-cola
```

**Ejemplo 1 · Esconder, reaparecer, borrar**

`azure/cola.py`

```python
# Recibe un correo pendiente, "se cae", y lo recupera cuando vuelve a ser visible
import time

from azure.storage.queue import QueueClient

from conexion import CONEXION

cola = QueueClient.from_connection_string(CONEXION, "correos")
cola.create_queue()
cola.send_message("correo para ana")

tarea = cola.receive_message(visibility_timeout=2)
print("recibido:", tarea.content, "| intento", tarea.dequeue_count)
print("mientras tanto:", cola.receive_message())

time.sleep(3)   # no se borró a tiempo: vuelve a aparecer
tarea = cola.receive_message()
print("de nuevo:", tarea.content, "| intento", tarea.dequeue_count)
cola.delete_message(tarea)
print("al final:", cola.receive_message())
```

```bash
entorno/bin/python cola.py
```

```salida
recibido: correo para ana | intento 1
mientras tanto: None
de nuevo: correo para ana | intento 2
al final: None
```

Mientras estaba escondido nadie más lo vio. Al no borrarlo, volvió con el intento 2.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 3 min:** sube `visibility_timeout` a `60` y reinicia el emulador. Tras la espera no hay nada que recibir y el programa falla al leer `content` de `None`. Restaura `2`.

**Si no ves eso:** si quedan mensajes de antes, ejecuta `docker compose restart`.

### Tema 4: Key Vault: secretos con historia, y cierre · Experto · 35 min

#### Explicación

**Azure Key Vault** guarda secretos, claves y certificados. Cada cambio crea una **versión**; las anteriores se conservan.

Pide una identidad: primero obtienes un **token** de Microsoft Entra ID y lo envías en la cabecera. En Azure, tu aplicación usa una **identidad administrada** y no guarda ninguna clave.

**El emulador exige el token pero no comprueba la contraseña ni los permisos**: aquí aprendes el flujo, no la seguridad.

#### Ejemplos

```animacion
cl28-secreto
```

**Ejemplo 1 · Guardar, rotar y leer**

`azure/secreto.sh`

```bash
#!/bin/bash
# Sin token se rechaza; con token se guardan dos versiones de un secreto
URL=http://localhost:4577/devstoreaccount1-keyvault/secrets/clave-bd
V='api-version=7.4'
echo "sin token: $(curl -s -o /dev/null -w '%{http_code}' "$URL?$V")"

TOKEN=$(curl -s http://localhost:4577/00000000-0000-0000-0000-000000000002/oauth2/v2.0/token \
  -d 'grant_type=client_credentials&client_id=11111111-1111-1111-1111-111111111111' \
  -d 'client_secret=local&scope=https://vault.azure.net/.default' \
  | python3 -c 'import json,sys; print(json.load(sys.stdin)["access_token"])')

llamar() { curl -s -H "authorization: Bearer $TOKEN" -H 'content-type: application/json' "$@"; }
for valor in primera segunda; do
  llamar -X PUT "$URL?$V" -d "{\"value\":\"$valor\"}" > /dev/null
done
llamar "$URL?$V" | python3 -c 'import json,sys; print("vigente:", json.load(sys.stdin)["value"])'
llamar "$URL/versions?$V" | python3 -c 'import json,sys; print("versiones:", len(json.load(sys.stdin)["value"]))'
```

```bash
bash secreto.sh
```

```salida
sin token: 401
vigente: segunda
versiones: 2
```

La versión anterior sigue disponible para volver atrás si la rotación sale mal.

**Ejemplo 2 · Limpiar**

```bash
rm -f respuesta.json
docker compose down -v > /dev/null 2>&1 && echo "apagado"
```

```salida
apagado
```

#### Comprueba que funciona

1. Ejecuta los dos ejemplos en orden.
2. Sin mirar la tabla inicial, di el equivalente en Azure de S3, SQS y Secrets Manager.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Key Vault: secretos con historia, y cierre», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el token sale vacío, comprueba que el emulador siga encendido con `docker compose ps`.

## Autoevaluación del capítulo

```practica
id: cl28-policy
pregunta: Quieres que sea imposible crear recursos sin la etiqueta equipo. ¿Qué usas en Azure?
opciones:
- [x] Una política con efecto deny, asignada a la suscripción
- Un informe mensual de recursos sin etiqueta
- Un grupo de recursos llamado equipo
solucion: La política actúa en el momento de crear; el informe llega tarde.
paso: La definición describe la regla y su efecto.
paso: La asignación decide dónde se aplica.
```

```practica
id: cl28-sas
pregunta: Un cliente debe descargar solo su factura durante diez minutos. ¿Qué le entregas?
opciones:
- [x] Un enlace SAS de solo lectura con vencimiento
- La clave de la cuenta de almacenamiento
- Un contenedor público
solucion: La SAS limita el archivo, la operación y el tiempo.
paso: La clave de la cuenta daría acceso a todo.
paso: La SAS caduca sola.
```

## Qué sigue

El [módulo 29](/curso/cloud/29) repite la práctica en Google Cloud.

En el [módulo 16](/curso/cloud/16) puedes comparar cómo resolvería Azure cada pieza del proyecto integrador.
