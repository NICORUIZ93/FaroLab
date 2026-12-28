# Módulo 29: Google Cloud: archivos, mensajes, documentos y permisos

**Objetivo:** reconocer las piezas de Google Cloud y practicar archivos con versiones, mensajería con reintentos, documentos y permisos mínimos.

**Vienes de:** [Módulo 28: Azure](/curso/cloud/28).

Usas **Floci GCP**, un emulador local en el puerto 4588, con las librerías oficiales de Google. No necesitas cuenta ni tarjeta.

| En AWS | En Google Cloud |
| --- | --- |
| Cuenta | Proyecto |
| S3 | Cloud Storage |
| SNS y SQS | Pub/Sub |
| DynamoDB | Firestore |
| Secrets Manager | Secret Manager |
| Roles de IAM | Cuentas de servicio y roles |

Necesitas Docker y Python 3.

## Punto de partida

```bash
mkdir -p ~/labs/cloud/aurora/google && cd ~/labs/cloud/aurora/google
```

`google/docker-compose.yml`

```yaml
# Puerto 4588 aislado de otros emuladores; inicia sin enforcement IAM para probar recursos primero.
# Al definir PERMISOS=enforce se obliga al emulador a validar permisos reales en cada llamada.
name: aurora-google
services:
  floci-gcp:
    image: floci/floci-gcp:0.16.0
    container_name: floci-gcp
    ports: ["4588:4588"]
    environment:
      FLOCI_GCP_SERVICES_IAM_AUTHORIZATION_MODE: ${PERMISOS:-disabled}
```

La variable `PERMISOS` empieza en `disabled`. En el tema 4 la cambias a `enforce` para que el emulador **aplique los permisos**.

`google/entorno.py`

```python
# Apunta las librerías de Google al emulador. Se importa antes que ellas.
import os

from google.auth.credentials import AnonymousCredentials

PROYECTO = "floci-local"
ANONIMO = AnonymousCredentials()
os.environ.update(STORAGE_EMULATOR_HOST="http://localhost:4588",
                  PUBSUB_EMULATOR_HOST="localhost:4588",
                  FIRESTORE_EMULATOR_HOST="localhost:4588")
```

```bash
docker compose up -d > /dev/null 2>&1
for i in $(seq 40); do curl -s -o /dev/null localhost:4588 && break; sleep 1; done
python3 -m venv venv && venv/bin/pip install -q google-cloud-storage==3.18.2 \
  google-cloud-pubsub==2.44.1 google-cloud-firestore==2.34.3 && echo listo
```

```salida
listo
```

## Aprende construyendo

### Tema 1: Cloud Storage: versiones y escrituras sin pisarse · Integración · 35 min

#### Explicación

En Google Cloud todo pertenece a un **proyecto**, que agrupa recursos, permisos y factura.

**Cloud Storage** guarda **objetos** en **buckets**. Con versiones activadas, sobrescribir no borra: cada contenido recibe un número llamado **generación**.

Si dos programas editan el mismo archivo, el último pisa al otro. Para evitarlo se escribe **con condición**: «solo si la generación sigue siendo la que leí».

#### Ejemplos

```animacion
cl29-generacion
```

**Ejemplo 1 · Dos versiones y una escritura rechazada**

`google/archivos.py`

```python
# Guarda dos versiones de un precio y rechaza una escritura basada en la antigua
from entorno import ANONIMO, PROYECTO

from google.api_core.exceptions import PreconditionFailed
from google.cloud import storage

bucket = storage.Client(project=PROYECTO, credentials=ANONIMO).create_bucket("aurora-precios")
bucket.versioning_enabled = True
bucket.patch()

archivo = bucket.blob("precio.txt")
archivo.upload_from_string("100")
leida = archivo.generation
archivo.upload_from_string("120")

print("actual:", bucket.blob("precio.txt").download_as_text())
print("anterior:", bucket.blob("precio.txt", generation=leida).download_as_text())
try:
    bucket.blob("precio.txt").upload_from_string("90", if_generation_match=leida)
except PreconditionFailed:
    print("rechazado: alguien cambió el archivo desde que lo leíste")
```

```bash
venv/bin/python archivos.py
```

```salida
actual: 120
anterior: 100
rechazado: alguien cambió el archivo desde que lo leíste
```

El precio `90` se calculó mirando el `100`, que ya no era el vigente. Sin la condición, habría borrado el cambio a `120`.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Cambia `if_generation_match=leida` por `if_generation_match=bucket.get_blob("precio.txt").generation`, reinicia con `docker compose restart` y repite. Ahora la escritura pasa y no se imprime el rechazo.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Cloud Storage: versiones y escrituras sin pisarse», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el bucket ya existe, reinicia el emulador antes de repetir.

### Tema 2: Pub/Sub: un aviso, varios receptores · Experto · 45 min

#### Explicación

En **Pub/Sub** se publica en un **tema** y cada **suscripción** recibe su propia copia. Une lo que en AWS hacen SNS y SQS.

Una suscripción puede tener un **filtro** y recibir solo lo que le interesa.

El receptor **confirma** (*ack*) cada mensaje. Si un mensaje falla una y otra vez, una **cola de mensajes muertos** lo aparta después de varios intentos, para que no bloquee ni cueste para siempre.

#### Ejemplos

```animacion
cl29-pubsub
```

**Ejemplo 1 · Filtro y mensajes muertos**

`google/mensajes.py`

<details>
<summary>Red de seguridad: ver código completo (45 líneas)</summary>

```python
# Dos suscripciones a los pedidos y un mensaje que nunca se procesa bien
from entorno import PROYECTO

from google.api_core.exceptions import DeadlineExceeded
from google.cloud import pubsub_v1

publica, recibe = pubsub_v1.PublisherClient(), pubsub_v1.SubscriberClient()
tema = publica.topic_path(PROYECTO, "pedidos")
muertos = publica.topic_path(PROYECTO, "muertos")
for t in (tema, muertos):
    publica.create_topic(name=t)


def suscribir(nombre, origen=tema, **opciones):
    ruta = recibe.subscription_path(PROYECTO, nombre)
    recibe.create_subscription(request={"name": ruta, "topic": origen, **opciones})
    return ruta


def recibir(ruta):
    try:
        return recibe.pull(subscription=ruta, max_messages=10, timeout=3).received_messages
    except DeadlineExceeded:
        return []


correo = suscribir("correo", filter='attributes.estado="pagado"')
analitica = suscribir("analitica")
publica.publish(tema, b"p1", estado="creado").result()
publica.publish(tema, b"p2", estado="pagado").result()
for nombre, ruta in [("correo", correo), ("analitica", analitica)]:
    mensajes = recibir(ruta)
    recibe.acknowledge(subscription=ruta, ack_ids=[m.ack_id for m in mensajes])
    print(nombre, "recibió", sorted(m.message.data.decode() for m in mensajes))

fragil = suscribir("fragil", dead_letter_policy={"dead_letter_topic": muertos, "max_delivery_attempts": 5})
revisar = suscribir("revisar", origen=muertos)
publica.publish(tema, b"dato-roto").result()
intentos = []
while mensajes := recibir(fragil):
    intentos.append(mensajes[0].delivery_attempt)
    # plazo 0: "no pude, entrégalo otra vez"
    recibe.modify_ack_deadline(subscription=fragil, ack_ids=[mensajes[0].ack_id], ack_deadline_seconds=0)
print("intentos:", intentos)
print("apartado:", [m.message.data.decode() for m in recibir(revisar)])
```

</details>

```bash
venv/bin/python mensajes.py
```

```salida
correo recibió ['p2']
analitica recibió ['p1', 'p2']
intentos: [1, 2, 3, 4, 5]
apartado: ['dato-roto']
```

`correo` solo recibió el pedido pagado. El mensaje roto se entregó cinco veces y terminó apartado para revisarlo.

En Google Cloud, además, la cuenta del servicio Pub/Sub necesita permiso para publicar en el tema de muertos.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 3 min:** quita el filtro de `correo`, reinicia el emulador y repite. Ahora recibe `['p1', 'p2']`: enviaría correos de pedidos sin pagar.

**Si no ves eso:** si el tema ya existe, ejecuta `docker compose restart`.

### Tema 3: Firestore: documentos que se consultan · Experto · 30 min

#### Explicación

**Firestore** guarda **documentos** dentro de **colecciones**. No hay esquema fijo ni servidor que administrar.

Se consulta filtrando por campos. La operación `create` falla si el documento ya existe: sirve para **no procesar dos veces** el mismo pedido.

#### Ejemplos

```animacion
cl29-firestore
```

**Ejemplo 1 · Guardar, filtrar y no duplicar**

`google/pedidos.py`

```python
# Guarda dos pedidos, filtra los grandes y evita registrar dos veces un pago
from entorno import ANONIMO, PROYECTO

from google.api_core.exceptions import AlreadyExists
from google.cloud import firestore

base = firestore.Client(project=PROYECTO, credentials=ANONIMO)
pedidos = base.collection("pedidos")
pedidos.document("p1").set({"cliente": "ana", "total": 50000})
pedidos.document("p2").set({"cliente": "luis", "total": 8000})

grandes = pedidos.where(filter=firestore.FieldFilter("total", ">", 10000)).stream()
print("grandes:", [d.to_dict()["cliente"] for d in grandes])

for intento in (1, 2):
    try:
        base.collection("pagos").document("p1").create({"estado": "cobrado"})
        print("intento", intento, "cobrado")
    except AlreadyExists:
        print("intento", intento, "ya estaba cobrado")
```

```bash
venv/bin/python pedidos.py
```

```salida
grandes: ['ana']
intento 1 cobrado
intento 2 ya estaba cobrado
```

El segundo intento no cobró otra vez. La base decide, aunque dos programas lleguen a la vez.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Cambia `create` por `set` y repite: los dos intentos dicen «cobrado». `set` sobrescribe sin preguntar.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Firestore: documentos que se consultan», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el primer intento ya aparece cobrado, reinicia el emulador.

### Tema 4: Cuentas de servicio y secretos, y cierre · Experto · 40 min

#### Explicación

Un programa no debe usar la identidad de una persona. Usa una **cuenta de servicio**, a la que se le dan solo los **roles** necesarios.

El permiso puede darse **sobre un solo recurso**: leer *este* secreto, no todos.

**Secret Manager** guarda versiones. `latest` apunta a la más nueva, aunque esté deshabilitada: revisa eso antes de apagar una.

**Límite del emulador:** algunas peticiones **sin ninguna credencial pasan**, como las que preparan este ejemplo. En Google Cloud se rechazan. Comprueba los permisos con el token de la cuenta de servicio.

#### Ejemplos

```animacion
cl29-permisos
```

**Ejemplo 1 · Permiso mínimo comprobado**

`google/secretos.py`

<details>
<summary>Red de seguridad: ver código completo (45 líneas)</summary>

```python
# La aplicación solo puede leer su secreto, ni más ni menos
import base64
import json
import urllib.error
import urllib.request

BASE = "http://localhost:4588/v1/projects/floci-local"
CUENTA = "tienda-app@floci-local.iam.gserviceaccount.com"


def pedir(url, cuerpo=None, token=None):
    cabeceras = {"content-type": "application/json"}
    if token:
        cabeceras["authorization"] = f"Bearer {token}"
    datos = None if cuerpo is None else json.dumps(cuerpo).encode()
    try:
        with urllib.request.urlopen(urllib.request.Request(url, datos, cabeceras)) as r:
            return r.status, json.load(r)
    except urllib.error.HTTPError as error:
        return error.code, json.load(error)


def version(texto):
    return {"payload": {"data": base64.b64encode(texto.encode()).decode()}}


secreto = f"{BASE}/secrets/clave-bd"
pedir(f"{BASE}/secrets?secretId=clave-bd", {"replication": {"automatic": {}}})
pedir(f"{secreto}:addVersion", version("primera"))
pedir(f"{BASE}/serviceAccounts", {"accountId": "tienda-app"})
_, respuesta = pedir(f"http://localhost:4588/v1/projects/-/serviceAccounts/{CUENTA}:generateAccessToken",
                     {"scope": ["https://www.googleapis.com/auth/cloud-platform"]})
token = respuesta["accessToken"]

leer = f"{secreto}/versions/latest:access"
print("sin rol, leer:", pedir(leer, token=token)[0])
pedir(f"{secreto}:setIamPolicy", {"policy": {"bindings": [
    {"role": "roles/secretmanager.secretAccessor", "members": [f"serviceAccount:{CUENTA}"]}]}})
codigo, datos = pedir(leer, token=token)
print("con rol, leer:", codigo, base64.b64decode(datos["payload"]["data"]).decode())
print("con rol, escribir:", pedir(f"{secreto}:addVersion", version("intruso"), token)[0])

pedir(f"{secreto}:addVersion", version("segunda"))
pedir(f"{secreto}/versions/2:disable", {})
print("latest deshabilitada:", pedir(leer, token=token)[0])
```

</details>

```bash
PERMISOS=enforce docker compose up -d > /dev/null 2>&1
for i in $(seq 40); do curl -s -o /dev/null localhost:4588 && break; sleep 1; done
venv/bin/python secretos.py
```

```salida
sin rol, leer: 403
con rol, leer: 200 primera
con rol, escribir: 403
latest deshabilitada: 400
```

La aplicación puede leer, pero no escribir. Y al deshabilitar la versión más nueva, `latest` **no retrocede** a la anterior: falla.

**Ejemplo 2 · Limpiar**

```bash
docker compose down -v > /dev/null 2>&1 && echo "apagado"
```

```salida
apagado
```

#### Comprueba que funciona

1. Ejecuta los dos ejemplos en orden.
2. Explica cómo leerías la clave mientras la versión 2 sigue deshabilitada: pidiendo `versions/1` en lugar de `latest`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Cuentas de servicio y secretos, y cierre», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si «sin rol» responde `200`, el emulador no arrancó con `PERMISOS=enforce`.

## Autoevaluación del capítulo

```practica
id: cl29-generacion
pregunta: Dos procesos actualizan el mismo archivo y uno borra sin querer el cambio del otro. ¿Qué añades?
opciones:
- [x] Escribir solo si la generación sigue siendo la leída
- Activar un bucket más grande
- Hacer que ambos reintenten siempre
solucion: La condición convierte el pisado silencioso en un error que se puede tratar.
paso: Cada escritura produce una generación nueva.
paso: Si cambió, el servidor rechaza y vuelves a leer.
```

```practica
id: cl29-minimo
pregunta: Una aplicación necesita leer un único secreto. ¿Qué rol y dónde?
opciones:
- [x] secretAccessor solo sobre ese secreto
- Propietario del proyecto
- Administrador de Secret Manager en el proyecto
solucion: Se da la operación mínima sobre el recurso mínimo.
paso: Leer no requiere administrar.
paso: Asignarlo en el secreto evita que lea los demás.
```

## Qué sigue

El [módulo 30](/curso/cloud/30) repite la práctica en Oracle Cloud.

En el [módulo 16](/curso/cloud/16) puedes comparar cómo resolvería Google Cloud cada pieza del proyecto integrador.
