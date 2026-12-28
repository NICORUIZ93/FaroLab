# Módulo 24: Más bases de datos: cada pregunta, su motor

**Objetivo:** elegir la base de datos según la pregunta que harás, y usar cuatro motores distintos: buscador, documentos, grafos y reportes.

**Vienes de:** [Módulo 23: Auditoría y permisos de tu aplicación](/curso/cloud/23).

La tienda ya guarda pedidos en PostgreSQL. Ahora piden buscar productos aunque se escriban mal, recomendar a quién seguir y un reporte de ventas. Forzar una sola base para todo termina en consultas lentas y enredadas.

Necesitas Docker, la AWS CLI y Python 3. Este laboratorio descarga varios motores: reserva **unos 6 GB de disco** y 6 GB de memoria para Docker.

## Punto de partida

```bash
mkdir -p ~/labs/cloud/aurora/bases && cd ~/labs/cloud/aurora/bases
```

`bases/docker-compose.yml`

```yaml
# Publica 7100 (almacén tipo Redshift) y 8182 (grafo Gremlin/Neptune) además del endpoint AWS 4566.
# Red bridge para aislar el entorno; docker.sock habilita los motores reales en contenedores aparte.
name: aurora-bases
services:
  floci:
    image: floci/floci:2.7.0
    container_name: floci
    ports: ["4566:4566", "7100:7100", "8182:8182"]
    network_mode: bridge
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
```

Floci arranca cada motor en un contenedor aparte; por eso necesita el volumen de Docker. Si vienes de otro capítulo, detén antes sus contenedores.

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

### Tema 1: OpenSearch: buscar como busca una persona · Integración · 35 min

#### Explicación

Con SQL, `LIKE '%cafetra%'` no encuentra «cafetera»: compara letras exactas. **OpenSearch** es un motor de **búsqueda**: parte el texto en palabras, tolera errores y ordena por relevancia.

Cada registro es un **documento** y vive en un **índice**. La tolerancia a errores se llama `fuzziness`.

No reemplaza a tu base principal. Lo normal es copiar en él lo que se quiere buscar; la verdad sigue en la base original.

#### Ejemplos

```animacion
cl24-buscar
```

**Ejemplo 1 · Crear el dominio y cargar el catálogo**

La primera vez tarda varios minutos, porque se descarga el motor.

`bases/catalogo.ndjson`

```json
{"index":{"_id":"1"}}
{"nombre":"Cafetera italiana","categoria":"cocina","precio":89000}
{"index":{"_id":"2"}}
{"nombre":"Cafetera de goteo","categoria":"cocina","precio":150000}
{"index":{"_id":"3"}}
{"nombre":"Lámpara de escritorio","categoria":"oficina","precio":65000}
{"index":{"_id":"4"}}
{"nombre":"Silla de oficina","categoria":"oficina","precio":420000}
```

```bash
aws opensearch create-domain --domain-name catalogo --query DomainStatus.DomainName --output text
for i in $(seq 150); do
  [ "$(aws opensearch describe-domain --domain-name catalogo --query DomainStatus.Processing --output text)" = False ] && break
  sleep 2
done
BUSCADOR=http://$(docker port floci-aws-opensearch-000000000000-us-east-1-catalogo 9200/tcp | head -1 | sed 's/0.0.0.0/localhost/')
for i in $(seq 60); do curl -sf $BUSCADOR > /dev/null && break; sleep 2; done
curl -s -XPOST "$BUSCADOR/productos/_bulk?refresh=true" -H 'content-type: application/x-ndjson' --data-binary @catalogo.ndjson | grep -o '"errors":[a-z]*'
```

```salida
catalogo
"errors":false
```

`"errors":false` significa que los cuatro documentos entraron.

**Ejemplo 2 · Buscar con un error de escritura**

`bases/buscar.py`

```python
# buscar.py <dirección> <texto>: busca por nombre tolerando errores
import json
import sys
import urllib.request

consulta = {"query": {"match": {"nombre": {"query": sys.argv[2], "fuzziness": "AUTO"}}}}
pedido = urllib.request.Request(sys.argv[1] + "/productos/_search", json.dumps(consulta).encode(),
                                {"content-type": "application/json"})
hallados = json.load(urllib.request.urlopen(pedido))["hits"]["hits"]
for nombre in sorted(h["_source"]["nombre"] for h in hallados):
    print(nombre)
print(len(hallados), "resultado(s)")
```

```bash
python3 buscar.py $BUSCADOR cafetra
```

```salida
Cafetera de goteo
Cafetera italiana
2 resultado(s)
```

Escribiste `cafetra` y aparecieron las dos cafeteras.

#### Comprueba que funciona

1. Ejecuta los dos ejemplos.
2. **Rompe y comprueba · 3 min:** busca `cftr`. Devuelve cero: la tolerancia corrige una o dos letras, no adivina palabras.

**Si no ves eso:** si el dominio no termina de arrancar, revisa con `docker logs floci` que haya disco libre.

### Tema 2: DocumentDB: registros que no son todos iguales · Integración · 30 min

#### Explicación

Una cafetera tiene capacidad en tazas; una silla tiene altura. En una tabla acabarías con decenas de columnas casi siempre vacías.

**DocumentDB** guarda **documentos**: cada uno con sus propios campos, incluso listas y objetos anidados. Se maneja con el mismo lenguaje de **MongoDB**.

La flexibilidad tiene un precio: la base ya no impide que alguien escriba `precio` como texto. Esa revisión pasa a tu programa, o a una regla de validación.

#### Ejemplos

```animacion
cl24-documentos
```

**Ejemplo 1 · Fichas distintas en la misma colección**

`bases/fichas.js`

```js
// Cada producto trae sus propias características
db.fichas.insertMany([
  {nombre: "Cafetera italiana", precio: 89000, tazas: 6, materiales: ["aluminio"]},
  {nombre: "Silla de oficina", precio: 420000, altura: {minima: 90, maxima: 100}},
  {nombre: "Cafetera de goteo", precio: 150000, tazas: 12}
]);
// Las cafeteras para 8 tazas o más
db.fichas.find({tazas: {$gte: 8}}).forEach(f => print("grande:", f.nombre));
// Buscar dentro de un objeto anidado
db.fichas.find({"altura.maxima": {$gte: 100}}).forEach(f => print("alta:", f.nombre));
```

```bash
aws docdb create-db-cluster --db-cluster-identifier fichas --engine docdb --master-username aurora --master-user-password Practica-123 --query DBCluster.Status --output text
aws docdb create-db-instance --db-instance-identifier fichas-1 --db-cluster-identifier fichas --db-instance-class db.t3.medium --engine docdb --query DBInstance.DBInstanceStatus --output text
DOCS=floci-aws-docdb-000000000000-us-east-1-fichas
for i in $(seq 60); do docker exec $DOCS mongosh --quiet -u aurora -p Practica-123 --eval 'db.adminCommand("ping").ok' 2>/dev/null | grep -q 1 && break; sleep 2; done
docker cp fichas.js $DOCS:/tmp/fichas.js
docker exec $DOCS mongosh --quiet -u aurora -p Practica-123 /tmp/fichas.js
```

```salida
available
available
grande: Cafetera de goteo
alta: Silla de oficina
```

La clave `Practica-123` es solo para este laboratorio. En AWS se guarda en Secrets Manager, como viste en el módulo 10.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 3 min:** agrega una ficha con `tazas: "doce"` y repite la búsqueda. Se guarda sin queja, pero no aparece entre las grandes: un texto no se compara como número.

**Si no ves eso:** si `mongosh` no responde, espera unos segundos a que el motor termine de arrancar.

### Tema 3: Neptune: cuando la pregunta es «quién conoce a quién» · Experto · 40 min

#### Explicación

«Sugiere personas que siguen mis seguidos y yo todavía no» exige en SQL unir una tabla consigo misma, y cada salto añade otra unión.

Un **grafo** guarda las **relaciones** como datos: **vértices** (las personas) y **aristas** (quién sigue a quién). **Neptune** permite recorrerlas con el lenguaje **Gremlin**.

Úsalo cuando el recorrido es la pregunta: recomendaciones, fraude entre cuentas, dependencias. Para listar pedidos, una tabla es mejor.

#### Ejemplos

```animacion
cl24-grafo
```

**Ejemplo 1 · Recomendar a quién seguir**

`bases/grafo.py`

```python
# Carga quién sigue a quién y recomienda personas a Ana
from gremlin_python.driver import client

SIGUE = [("ana", "luis"), ("ana", "sofia"), ("luis", "marta"), ("sofia", "marta"), ("sofia", "pedro")]
g = client.Client("ws://localhost:8182/gremlin", "g")


def pedir(consulta, **datos):
    return g.submit(consulta, datos).all().result()


pedir("g.V().drop()")
for nombre in sorted({n for par in SIGUE for n in par}):
    pedir("g.addV('persona').property('nombre', n)", n=nombre)
for a, b in SIGUE:
    pedir("g.V().has('nombre', a).addE('sigue').to(__.V().has('nombre', b))", a=a, b=b)

# Dos saltos desde Ana, sin contar a quien ya sigue
caminos = pedir("g.V().has('nombre','ana').out('sigue').aggregate('ya')"
                ".out('sigue').where(without('ya')).values('nombre').groupCount()")[0]
for nombre, comunes in sorted(caminos.items(), key=lambda x: (-x[1], x[0])):
    print(f"{nombre}: {comunes} en común")
g.close()
```

```bash
aws neptune create-db-cluster --db-cluster-identifier red --engine neptune --query DBCluster.Status --output text
aws neptune create-db-instance --db-instance-identifier red-1 --db-cluster-identifier red --db-instance-class db.t3.medium --engine neptune --query DBInstance.DBInstanceStatus --output text
python3 -m venv entorno && entorno/bin/pip install -q gremlinpython==3.7.3
sleep 10
entorno/bin/python grafo.py
```

```salida
available
available
marta: 2 en común
pedro: 1 en común
```

Marta va primero porque la siguen dos de las personas que Ana sigue. Toda la lógica cabe en una línea de recorrido.

`entorno` es un **entorno virtual**: instala la librería solo para este proyecto.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Agrega a `SIGUE` el par `("ana", "marta")` y vuelve a ejecutar: Marta deja de recomendarse, porque Ana ya la sigue.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Neptune: cuando la pregunta es «quién conoce a quién»», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si la conexión falla, el motor aún arranca; espera y repite la última orden.

### Tema 4: Redshift: reportes sobre muchos datos, y cierre · Experto · 40 min

#### Explicación

Un reporte que suma millones de ventas compite con los pedidos que entran en ese momento. Por eso los datos se copian a un **almacén** aparte: **Amazon Redshift**.

Guarda por **columnas**, así que sumar `precio` no obliga a leer lo demás. Se carga desde archivos en S3 con la orden `COPY`, que usa un **rol** con permiso de lectura.

En Floci el motor de debajo es **PostgreSQL**: el SQL y el `COPY` funcionan, pero **no medirás la velocidad** de un almacén real.

#### Ejemplos

```animacion
cl24-reporte
```

**Ejemplo 1 · Cargar desde S3 y sacar el reporte**

`bases/ventas.csv`

```text
2026-01-05,Cafetera italiana,2,89000
2026-01-20,Silla de oficina,1,420000
2026-02-03,Cafetera italiana,3,89000
2026-02-11,Lámpara de escritorio,4,65000
```

`bases/reporte.sql`

```sql
-- COPY con IAM_ROLE evita incrustar credenciales estáticas en el SQL y restringe el acceso al bucket por rol.
CREATE TABLE ventas (fecha date, producto varchar(60), unidades int, precio int);
COPY ventas FROM 's3://aurora-ventas/ventas.csv'
  IAM_ROLE 'arn:aws:iam::000000000000:role/lector-ventas' FORMAT AS CSV;
SELECT to_char(fecha, 'YYYY-MM') AS mes, sum(unidades * precio) AS total
FROM ventas GROUP BY 1 ORDER BY 1;
```

```bash
aws iam create-role --role-name lector-ventas --query Role.RoleName --output text --assume-role-policy-document \
  '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"redshift.amazonaws.com"},"Action":"sts:AssumeRole"}]}'
aws s3 mb s3://aurora-ventas > /dev/null
aws s3 cp ventas.csv s3://aurora-ventas/ventas.csv > /dev/null
aws redshift create-cluster --cluster-identifier almacen --node-type dc2.large --cluster-type single-node \
  --master-username aurora --master-user-password Practica-123 \
  --iam-roles arn:aws:iam::000000000000:role/lector-ventas --query Cluster.ClusterStatus --output text
HOST=$(aws redshift describe-clusters --query 'Clusters[0].Endpoint.Address' --output text)
ALMACEN=floci-aws-redshift-000000000000-almacen
sleep 8
docker exec -i -e PGPASSWORD=Practica-123 $ALMACEN psql -q -tA -h $HOST -p 7100 -U aurora -d dev < reporte.sql
```

```salida
lector-ventas
available
2026-01|598000
2026-02|527000
```

Dos meses, dos totales, sin tocar la base de los pedidos. Compruébalo: enero es 2 × 89000 + 420000 = 598000.

**Ejemplo 2 · Elegir y limpiar**

| La pregunta | Motor |
| --- | --- |
| Guardar pedidos y relacionarlos | RDS o Aurora |
| Buscar por clave a gran escala | DynamoDB |
| Buscar texto con errores | OpenSearch |
| Fichas con campos distintos | DocumentDB |
| Recorrer relaciones | Neptune |
| Reportes sobre historia | Redshift o Athena |

Cada motor extra es algo más que pagar, respaldar y vigilar. Empieza con uno y añade otro cuando una pregunta real lo pida.

```bash
docker ps -aq --filter name=floci-aws- | xargs docker rm -f > /dev/null
docker compose down -v > /dev/null 2>&1 && echo "apagado"
```

```salida
apagado
```

#### Comprueba que funciona

1. Ejecuta los dos ejemplos en orden.
2. Quita `--iam-roles` al crear otro clúster y repite el `COPY`: falla diciendo que el rol no está asociado. Sin rol, el almacén no puede leer tu bucket.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Redshift: reportes sobre muchos datos, y cierre», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `psql` no conecta, espera unos segundos y repite la orden.

## Autoevaluación del capítulo

```practica
id: cl24-buscar
pregunta: Los clientes escriben mal los nombres de los productos y no encuentran nada. ¿Qué añades?
opciones:
- [x] Un índice de búsqueda en OpenSearch alimentado desde la base principal
- Cambiar toda la tienda a una base de grafos
- Más memoria a PostgreSQL
solucion: El problema es de búsqueda de texto, no de capacidad.
paso: OpenSearch tolera errores y ordena por relevancia.
paso: La base principal sigue guardando la verdad.
```

```practica
id: cl24-reporte
pregunta: El reporte anual hace lenta la tienda cada vez que se ejecuta. ¿Qué conviene?
opciones:
- [x] Copiar los datos a un almacén y hacer el reporte allí
- Ejecutar el reporte varias veces para que quede en memoria
- Borrar las ventas antiguas
solucion: Separar los reportes de las ventas evita que compitan por los mismos recursos.
paso: Los datos se exportan a S3.
paso: El almacén los carga con COPY y ejecuta las sumas.
```

## Qué sigue

En el [módulo 12](/curso/cloud/12) están las bases relacionales y en el [módulo 8](/curso/cloud/8), DynamoDB. Para el proyecto integrador, justifica en una línea cada base que uses.
