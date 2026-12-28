# Módulo 30: Oracle Cloud: compartimentos, archivos, colas y NoSQL

**Objetivo:** reconocer las piezas de Oracle Cloud (OCI) y practicar enlaces que vencen, una cola con mensajes muertos, una tabla NoSQL y una prohibición de borrado.

**Vienes de:** [Módulo 29: Google Cloud](/curso/cloud/29).

Usas **Floci OCI**, un emulador local en el puerto 4599, con la librería oficial de Python. No necesitas cuenta ni tarjeta.

| En AWS | En Oracle Cloud |
| --- | --- |
| Cuenta | Tenencia (*tenancy*) |
| Carpetas de cuentas | Compartimentos |
| S3 | Object Storage |
| SQS | Queue |
| DynamoDB | NoSQL Database |
| Políticas de IAM | Políticas con frases |

Necesitas Docker y Python 3.

## Punto de partida

```bash
mkdir -p ~/labs/cloud/aurora/oracle && cd ~/labs/cloud/aurora/oracle
```

`oracle/docker-compose.yml`

```yaml
# Puerto 4599 separado de otros emuladores para evitar conflictos en prácticas multi-nube.
# Fuerza la evaluación de políticas IAM desde el arranque para fallar cerrado ante accesos no autorizados.
name: aurora-oracle
services:
  floci-oci:
    image: floci/floci-oci:0.9.1
    container_name: floci-oci
    ports: ["4599:4599"]
    environment:
      FLOCI_OCI_AUTH_POLICY_ENFORCEMENT: "true"
```

La variable activa la comprobación de políticas que usarás en el tema 4.

`oracle/entorno.py`

```python
# Crea una clave desechable y conecta las librerías de Oracle con el emulador
from pathlib import Path

import oci
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa

TENENCIA = "ocid1.tenancy.oc1..flocilocaltenancy" + "0" * 40
ADMIN = "ocid1.user.oc1..admin"
URL = "http://localhost:4599"
CLAVE = Path("clave-falsa.pem")

if not CLAVE.exists():
    privada = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    CLAVE.write_bytes(privada.private_bytes(serialization.Encoding.PEM,
                                            serialization.PrivateFormat.PKCS8,
                                            serialization.NoEncryption()))


def cliente(tipo, usuario=ADMIN):
    config = {"user": usuario, "tenancy": TENENCIA, "region": "us-ashburn-1",
              "fingerprint": ":".join(["aa"] * 16), "key_file": str(CLAVE)}
    return tipo(config, service_endpoint=URL, retry_strategy=oci.retry.NoneRetryStrategy())
```

El emulador acepta esta clave sin registrarla. **Oracle Cloud no:** allí subes la parte pública a tu usuario.

```bash
docker compose up -d > /dev/null 2>&1
for i in $(seq 40); do curl -s -o /dev/null localhost:4599/n/ && break; sleep 1; done
python3 -m venv venv && venv/bin/pip install -q oci==2.195.1 && echo listo
```

```salida
listo
```

## Aprende construyendo

### Tema 1: Compartimentos y Object Storage · Integración · 40 min

#### Explicación

Tu cuenta de Oracle es la **tenencia**. Dentro se crean **compartimentos**: cajas que agrupan recursos y sobre las que se dan permisos.

**Object Storage** guarda objetos en buckets, dentro de un **espacio de nombres** propio de la tenencia.

Para prestar un archivo se crea una **solicitud preautenticada**: un enlace a un solo objeto, con fecha de vencimiento. Quien tenga el enlace puede usarlo, así que dale poco tiempo.

#### Ejemplos

```animacion
cl30-enlace
```

**Ejemplo 1 · Un archivo protegido y un enlace de dos segundos**

`oracle/archivos.py`

```python
# Crea un compartimento y un bucket, evita pisar un archivo y lo presta un momento
import datetime as dt
import time
import urllib.error
import urllib.request

import oci
from entorno import TENENCIA, URL, cliente

identidad = cliente(oci.identity.IdentityClient)
tienda = identidad.create_compartment(oci.identity.models.CreateCompartmentDetails(
    compartment_id=TENENCIA, name="tienda", description="Recursos de la tienda")).data

archivos = cliente(oci.object_storage.ObjectStorageClient)
espacio = archivos.get_namespace().data
modelos = oci.object_storage.models
archivos.create_bucket(espacio, modelos.CreateBucketDetails(name="facturas", compartment_id=tienda.id))
archivos.put_object(espacio, "facturas", "f1.txt", b"total 50000")
try:
    archivos.put_object(espacio, "facturas", "f1.txt", b"total 1", if_none_match="*")
except oci.exceptions.ServiceError as error:
    print("no se sobrescribió:", error.status)

vence = dt.datetime.now(dt.timezone.utc) + dt.timedelta(seconds=2)
enlace = archivos.create_preauthenticated_request(
    espacio, "facturas", modelos.CreatePreauthenticatedRequestDetails(
        name="prestamo", object_name="f1.txt", access_type="ObjectRead", time_expires=vence)).data
url = URL + enlace.access_uri
print("con el enlace:", urllib.request.urlopen(url).read().decode())
time.sleep(3)
try:
    urllib.request.urlopen(url)
except urllib.error.HTTPError as error:
    print("enlace vencido:", error.code)
```

```bash
venv/bin/python archivos.py
```

```salida
no se sobrescribió: 412
con el enlace: total 50000
enlace vencido: 404
```

`if_none_match="*"` significa «escribe solo si no existe». El enlace funcionó sin clave y dejó de funcionar al vencer.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Cambia `seconds=2` por `seconds=60`, ejecuta `docker compose down` y `docker compose up -d`, y repite. El enlace sigue vivo tras la pausa y no se imprime «vencido».


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Compartimentos y Object Storage», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el compartimento o el bucket ya existen, reinicia con esos dos comandos.

### Tema 2: Queue: reintentos y mensajes muertos · Experto · 35 min

#### Explicación

Una **cola** guarda tareas hasta que alguien las procesa. Al leer un mensaje, queda **invisible** unos segundos.

Si lo procesas, lo **borras**. Si no, reaparece con el contador de entregas más alto.

Al superar el máximo de entregas pasa a la **cola de mensajes muertos** (*dead letter queue*), donde se revisa sin bloquear a los demás.

#### Ejemplos

```animacion
cl30-cola
```

**Ejemplo 1 · Un mensaje que nunca se confirma**

`oracle/cola.py`

```python
# Lee sin borrar hasta que la cola aparta el mensaje
import time

import oci
from entorno import TENENCIA, cliente

admin = cliente(oci.queue.QueueAdminClient)
admin.create_queue(oci.queue.models.CreateQueueDetails(
    display_name="correos", compartment_id=TENENCIA, dead_letter_queue_delivery_count=2))
cola_id = admin.list_queues(compartment_id=TENENCIA).data.items[0].id

cola = cliente(oci.queue.QueueClient)
modelos = oci.queue.models
cola.put_messages(cola_id, modelos.PutMessagesDetails(
    messages=[modelos.PutMessagesDetailsEntry(content="correo para ana")]))

for lectura in range(1, 4):
    mensajes = cola.get_messages(cola_id, visibility_in_seconds=2, timeout_in_seconds=1).data.messages
    print("lectura", lectura, [(m.content, m.delivery_count) for m in mensajes])
    time.sleep(3)

estado = cola.get_stats(cola_id).data
print("en la cola:", estado.queue.visible_messages, "| apartados:", estado.dlq.visible_messages)
```

```bash
venv/bin/python cola.py
```

```salida
lectura 1 [('correo para ana', 1)]
lectura 2 [('correo para ana', 2)]
lectura 3 []
en la cola: 0 | apartados: 1
```

Tras dos entregas sin confirmar, la tercera lectura llegó vacía. El mensaje no se perdió: está apartado.

En Oracle Cloud cada cola indica además su propia dirección para leer y escribir mensajes.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 3 min:** cambia `dead_letter_queue_delivery_count=2` por `5`, reinicia el emulador y repite. La tercera lectura vuelve a traer el mensaje.

**Si no ves eso:** ejecuta `docker compose down` y `docker compose up -d` antes de repetir.

### Tema 3: NoSQL Database: tablas con SQL · Experto · 30 min

#### Explicación

**NoSQL Database** guarda filas identificadas por una **clave primaria**. La tabla se define con una frase DDL parecida a SQL y se indica su capacidad.

Se consulta con `SELECT`. La opción `IF_ABSENT` escribe **solo si la clave no existe**: así un pago repetido no pisa al primero.

#### Ejemplos

```animacion
cl30-nosql
```

**Ejemplo 1 · Guardar, consultar y no duplicar**

`oracle/pedidos.py`

```python
# Crea una tabla, filtra con SQL y protege un pedido ya guardado
import time

import oci
from entorno import TENENCIA, cliente

nosql = cliente(oci.nosql.NosqlClient)
modelos = oci.nosql.models
nosql.create_table(modelos.CreateTableDetails(
    name="pedidos", compartment_id=TENENCIA,
    ddl_statement="CREATE TABLE pedidos (id STRING, cliente STRING, total INTEGER, PRIMARY KEY(id))",
    table_limits=modelos.TableLimits(max_read_units=10, max_write_units=10, max_storage_in_g_bs=1)))
time.sleep(1)  # la creación es asíncrona


def guardar(id_, cliente_, total, **opciones):
    fila = {"id": id_, "cliente": cliente_, "total": total}
    detalle = modelos.UpdateRowDetails(value=fila, compartment_id=TENENCIA, **opciones)
    return "guardado" if nosql.update_row("pedidos", detalle).data.version else "ya existía"


print("p1:", guardar("p1", "ana", 50000))
print("p2:", guardar("p2", "luis", 8000))
print("p1 otra vez:", guardar("p1", "ana", 1, option="IF_ABSENT"))
consulta = modelos.QueryDetails(compartment_id=TENENCIA,
                                statement="SELECT cliente, total FROM pedidos WHERE total > 10000")
print("grandes:", nosql.query(consulta).data.items)
```

```bash
venv/bin/python pedidos.py
```

```salida
p1: guardado
p2: guardado
p1 otra vez: ya existía
grandes: [{'cliente': 'ana', 'total': 50000}]
```

El total de `p1` sigue en `50000`: la segunda escritura no hizo nada y **no lanzó un error**. Por eso hay que mirar la respuesta.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Quita `option="IF_ABSENT"`, reinicia el emulador y repite. Ahora dice «guardado» y la consulta ya no devuelve a `ana`: su total quedó en `1`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «NoSQL Database: tablas con SQL», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si dice que la tabla ya existe, reinicia el emulador y vuelve a ejecutar.

### Tema 4: Políticas: prohibir el borrado, y cierre · Experto · 35 min

#### Explicación

En Oracle las políticas son **frases**: `Allow group X to manage object-family in compartment Y`. Se dan a **grupos**, no a usuarios sueltos.

Una frase `Deny` **prohíbe** y gana sobre los permisos. Sirve para proteger operaciones que no tienen vuelta atrás, como borrar.

**Límite del emulador:** solo evalúa las frases `Deny` y solo en Object Storage. No rechaza nada por falta de un `Allow`. En Oracle Cloud, sin `Allow` no se puede hacer nada.

#### Ejemplos

```animacion
cl30-deny
```

**Ejemplo 1 · La aplicación lee, pero no borra**

`oracle/politica.py`

```python
# Crea un usuario de aplicación y le prohíbe borrar archivos
import oci
from entorno import TENENCIA, cliente

identidad = cliente(oci.identity.IdentityClient)
modelos = oci.identity.models
usuario = identidad.create_user(modelos.CreateUserDetails(
    compartment_id=TENENCIA, name="app", description="Aplicación", email="app@example.com")).data
grupo = identidad.create_group(modelos.CreateGroupDetails(
    compartment_id=TENENCIA, name="apps", description="Aplicaciones")).data
identidad.add_user_to_group(modelos.AddUserToGroupDetails(user_id=usuario.id, group_id=grupo.id))
identidad.create_policy(modelos.CreatePolicyDetails(
    compartment_id=TENENCIA, name="sin-borrar", description="Las apps no borran",
    statements=["Deny group apps to {OBJECT_DELETE} in tenancy"]))

app = cliente(oci.object_storage.ObjectStorageClient, usuario.id)
espacio = app.get_namespace().data
print("leer:", app.get_object(espacio, "facturas", "f1.txt").data.content.decode())
try:
    app.delete_object(espacio, "facturas", "f1.txt")
except oci.exceptions.ServiceError as error:
    print("borrar:", error.status, error.code)
```

```bash
venv/bin/python politica.py
```

```salida
leer: total 50000
borrar: 404 BucketNotFound
```

La respuesta es «no encontrado», no «prohibido»: así no se revela qué existe. Ante un `404` en Oracle, revisa también los permisos.

**Ejemplo 2 · Limpiar**

```bash
docker compose down -v > /dev/null 2>&1 && echo "apagado"
```

```salida
apagado
```

#### Comprueba que funciona

1. Ejecuta los dos ejemplos en orden. El primero necesita el archivo creado en el tema 1.
2. Explica por qué la frase `Deny` se escribe sobre el grupo `apps` y no sobre el usuario `app`: un usuario nuevo del grupo queda protegido sin tocar la política.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Políticas: prohibir el borrado, y cierre», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si no encuentra el archivo al leer, ejecuta antes `archivos.py`.

## Autoevaluación del capítulo

```practica
id: cl30-enlace
pregunta: Un cliente necesita descargar una sola factura hoy, sin tener usuario en tu cuenta. ¿Qué creas?
opciones:
- [x] Una solicitud preautenticada a ese objeto con vencimiento corto
- Un bucket público
- Un usuario administrador temporal
solucion: El enlace da acceso a un solo archivo y caduca solo.
paso: Limita el objeto y la operación.
paso: Pon el vencimiento más corto que sirva.
```

```practica
id: cl30-nosql
pregunta: Guardas un pago con IF_ABSENT y la respuesta llega sin versión. ¿Qué pasó?
opciones:
- [x] La clave ya existía y no se escribió nada
- El pago se guardó dos veces
- La tabla se borró
solucion: La escritura condicional no lanza error; lo dice la respuesta.
paso: Revisa si la respuesta trae versión.
paso: Sin versión, trata el pago como repetido.
```

## Qué sigue

El [módulo 31](/curso/cloud/31) es el proyecto final del curso.

En el [módulo 16](/curso/cloud/16) puedes comparar cómo resolvería Oracle Cloud cada pieza del proyecto integrador.
