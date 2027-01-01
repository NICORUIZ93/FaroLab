# Módulo 17: Datos en la nube: Athena, Glue, Kinesis y Firehose

**Objetivo:** guardar los eventos de la tienda en S3 y consultarlos con SQL sin encender una base de datos; ordenar una transmisión de eventos con Kinesis y dejarla en S3 con Firehose, lista para consultar.

**Vienes de:** [Módulo 16: Proyecto integrador: una tienda de pedidos en la nube](/curso/cloud/16).

**Sigues con:** [Módulo 18: El mapa completo: todos los servicios de AWS en Floci](/curso/cloud/18).

Con el proyecto integrador terminaste la primera parte del curso. Aquí empieza la segunda: servicios que aparecen cuando la tienda crece. Todo lo de este módulo se ejecuta en Floci. Athena usa por dentro un motor SQL real (DuckDB), y al final de cada tema verás qué cambia en AWS.

## Punto de partida

`datos/docker-compose.yml`

```yaml
# Fija la versión de Floci para evitar cambios entre sesiones y unifica la API en 4566.
# docker.sock deja que Floci lance contenedores reales (ej. Lambda); evitar en producción por privilegios de host.
name: aurora-datos
services:
  floci:
    image: floci/floci:2.7.0
    container_name: floci
    ports: ["4566:4566"]
    volumes: ["/var/run/docker.sock:/var/run/docker.sock"]
```

```bash
cd ~/labs/cloud/aurora/datos
docker rm -f floci > /dev/null 2>&1   # quita el Floci que haya quedado de otro módulo
docker compose up -d > /dev/null 2>&1
for i in $(seq 40); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
export AWS_ENDPOINT_URL=http://localhost:4566 AWS_DEFAULT_REGION=us-east-1 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test AWS_PAGER=
aws s3 mb s3://aurora-lago
```

```salida
make_bucket: aurora-lago
```

## Aprende construyendo

### Tema 1: Un lago de datos: SQL sobre archivos con Athena · Integración · 45 min

#### Explicación

Un **lago de datos** es un bucket de S3 con archivos: ventas, visitas, registros. Guardarlos ahí cuesta mucho menos que en una base de datos encendida todo el día. El problema es preguntarles algo.

**Athena** resuelve eso: escribes SQL y lee los archivos directamente. No hay servidor que administrar. En AWS se paga por los datos que cada consulta lee, no por tiempo encendido.

Para saber que `ventas.csv` tiene una columna `valor` de tipo entero, Athena consulta el **catálogo de Glue**: una lista de tablas que solo describe archivos. Borrar una tabla **externa** borra la descripción, no los datos.

¿Cuándo no usarlo? Para atender a un cliente que espera. Athena tarda segundos y no sirve para modificar un pedido; para eso están DynamoDB y RDS. Athena es para reportes y análisis.

#### Ejemplos

```animacion
cl17-athena
```

**Ejemplo 1 · Subir un archivo y describirlo**

`datos/ventas.csv`

```text
id,ciudad,valor
1,Bogotá,45000
2,Cali,30000
3,Bogotá,15000
4,Medellín,52000
5,Cali,18000
```

`datos/consultar.sh`

```bash
#!/bin/bash
# consultar.sh "<SQL>": envía la consulta, espera a que termine y muestra las filas separadas por |
id=$(aws athena start-query-execution --query-string "$1" --query-execution-context Database=tienda \
  --result-configuration OutputLocation=s3://aurora-lago/resultados/ --query QueryExecutionId --output text) || exit 1
for i in $(seq 60); do
  estado=$(aws athena get-query-execution --query-execution-id "$id" --query QueryExecution.Status.State --output text)
  case $estado in SUCCEEDED|FAILED|CANCELLED) break ;; esac
  sleep 1
done
if [ "$estado" != SUCCEEDED ]; then
  echo "$estado: $(aws athena get-query-execution --query-execution-id "$id" --query QueryExecution.Status.StateChangeReason --output text | grep -oE '(Table|Referenced column|Scalar Function)[^!]*' | head -1)"
  exit 1
fi
aws athena get-query-results --query-execution-id "$id" --query 'ResultSet.Rows[].[join(`|`, Data[].VarCharValue)]' --output text
```

`datos/ventas.sql`

```sql
-- Tabla EXTERNAL para conservar los CSV en S3 al borrarla; skip.header evita cargar el encabezado como fila.
CREATE EXTERNAL TABLE ventas (id int, ciudad string, valor int)
ROW FORMAT DELIMITED FIELDS TERMINATED BY ','
LOCATION 's3://aurora-lago/ventas/'
TBLPROPERTIES ('skip.header.line.count' = '1')
```

```bash
aws s3 cp ventas.csv s3://aurora-lago/ventas/ventas.csv > /dev/null
aws glue create-database --database-input Name=tienda
bash consultar.sh "$(cat ventas.sql)"
aws glue get-table --database-name tienda --name ventas --query 'Table.StorageDescriptor.[Location, Columns[].Name]' --output json | tr -d ' \n'; echo
```

```salida
["s3://aurora-lago/ventas/",["id","ciudad","valor"]]
```

`LOCATION` apunta a una **carpeta**, no a un archivo: todo lo que pongas ahí forma parte de la tabla.

**Ejemplo 2 · Preguntar**

```bash
bash consultar.sh "SELECT ciudad, count(*) AS ventas, sum(valor) AS total FROM ventas GROUP BY ciudad ORDER BY total DESC"
```

```salida
ciudad|ventas|total
Bogotá|2|60000
Medellín|1|52000
Cali|2|48000
```

**Ejemplo 3 · Un archivo más y un error**

Subes otro archivo a la misma carpeta y la siguiente consulta ya lo incluye, sin importar nada:

```bash
printf 'id,ciudad,valor\n6,Cali,100000\n' | aws s3 cp - s3://aurora-lago/ventas/ventas-2.csv
bash consultar.sh "SELECT count(*) AS ventas, sum(valor) AS total FROM ventas"
bash consultar.sh "SELECT * FROM clientes" || true
```

```salida
ventas|total
6|260000
FAILED: Table with name clientes does not exist
```

Una consulta con error no falla al enviarla: queda en estado `FAILED` y el motivo se lee después. Por eso el guion espera y revisa el estado.

#### Comprueba que funciona

1. Mira los resultados guardados con `aws s3 ls s3://aurora-lago/resultados/`: cada `SELECT` deja un CSV.

2. **Rompe y comprueba · 3 min:** predice qué pasa con los archivos si borras la tabla con `aws glue delete-table --database-name tienda --name ventas`. Bórrala, lista `s3://aurora-lago/ventas/` y vuelve a crearla con `ventas.sql`: los datos siguen ahí y la consulta funciona de nuevo.

**Si no ves eso:** la primera consulta tarda más, porque Floci descarga y arranca el motor SQL. Si se queda esperando, mira `docker logs floci`.

### Tema 2: Particiones: leer solo lo necesario · Integración · 40 min

#### Explicación

Si guardas tres años de pedidos y preguntas por ayer, Athena lee los tres años y los pagas. Una **partición** es una carpeta con el valor en el nombre, como `dia=2026-12-01/`. Cuando la consulta filtra por esa columna, las demás carpetas ni se abren.

La columna de partición no está dentro de los archivos: sale del nombre de la carpeta. Se declara aparte, en `PARTITIONED BY`.

El catálogo no vigila el bucket. Si aparece una carpeta nueva, hay que **registrarla**: con `MSCK REPAIR TABLE`, que las busca todas, o con `ALTER TABLE … ADD PARTITION`, que agrega una. Olvidarlo es el error más común de Athena: la consulta termina bien y devuelve cero filas.

Elige la partición según cómo preguntas; casi siempre es la fecha. No partas por `id_cliente`: quedarían millones de carpetas con archivos diminutos, y abrirlos cuesta más que leerlos.

#### Ejemplos

```animacion
cl17-particiones
```

**Ejemplo 1 · Datos partidos por día**

`datos/generar.py`

```python
# Escribe pedidos/dia=AAAA-MM-DD/pedidos.json con un pedido por línea. Siempre genera los mismos datos
import json, pathlib, random

azar = random.Random(7)
for dia in ("2026-12-01", "2026-12-02", "2026-12-03"):
    carpeta = pathlib.Path(f"pedidos/dia={dia}")
    carpeta.mkdir(parents=True, exist_ok=True)
    with open(carpeta / "pedidos.json", "w") as f:
        for n in range(100):
            f.write(json.dumps({"id": f"{dia}-{n}", "ciudad": azar.choice(["Bogotá", "Cali", "Medellín"]),
                                "valor": azar.randrange(10, 90) * 1000}) + "\n")
```

`datos/pedidos.sql`

```sql
-- Particionar por dia permite podar carpetas en S3, reduciendo datos escaneados, latencia y costo en Athena.
CREATE EXTERNAL TABLE pedidos (id string, ciudad string, valor int)
PARTITIONED BY (dia string)
ROW FORMAT SERDE 'org.openx.data.jsonserde.JsonSerDe'
LOCATION 's3://aurora-lago/pedidos/'
```

```bash
python3 generar.py
aws s3 sync pedidos s3://aurora-lago/pedidos/ > /dev/null
aws s3 ls s3://aurora-lago/pedidos/
bash consultar.sh "$(cat pedidos.sql)"
echo "filas: $(bash consultar.sh 'SELECT count(*) FROM pedidos' | tail -1)"
```

```salida
                           PRE dia=2026-12-01/
                           PRE dia=2026-12-02/
                           PRE dia=2026-12-03/
filas: 0
```

Hay 300 pedidos en S3 y la tabla dice cero. Ningún mensaje de error.

**Ejemplo 2 · Registrar las particiones**

```bash
bash consultar.sh "MSCK REPAIR TABLE pedidos"
bash consultar.sh "SELECT dia, count(*) AS pedidos, sum(valor) AS total FROM pedidos GROUP BY dia ORDER BY dia"
```

```salida
dia|pedidos|total
2026-12-01|100|4912000
2026-12-02|100|4954000
2026-12-03|100|4592000
```

**Ejemplo 3 · Filtrar por la partición**

```bash
bash consultar.sh "SELECT ciudad, sum(valor) AS total FROM pedidos WHERE dia = '2026-12-02' GROUP BY ciudad ORDER BY ciudad"
total=$(cat pedidos/*/pedidos.json | wc -c); un_dia=$(wc -c < pedidos/dia=2026-12-02/pedidos.json)
echo "por leer: $((un_dia * 100 / total)) % de los datos"
```

```salida
ciudad|total
Bogotá|1681000
Cali|1564000
Medellín|1709000
por leer: 33 % de los datos
```

En AWS verías ese ahorro en `DataScannedInBytes`, el dato con el que se cobra. Floci no lo calcula (siempre dice 0); por eso aquí lo medimos con el tamaño de los archivos. El otro gran ahorro es guardar en **Parquet**, un formato por columnas y comprimido: si pides dos columnas, solo se leen esas dos. En AWS se convierte con `CREATE TABLE … AS SELECT`; Floci 2.7.0 lo rechaza.

#### Comprueba que funciona

1. Ejecuta el ejemplo 1 y confirma el cero.
2. Ejecuta el ejemplo 2: 100 pedidos por día.
3. **Rompe y comprueba · 3 min:** predice qué cuenta la tabla si subes un cuarto día y no lo registras: `aws s3 cp pedidos/dia=2026-12-01/pedidos.json s3://aurora-lago/pedidos/dia=2026-12-04/pedidos.json`. Cuenta, registra con `MSCK REPAIR TABLE` y cuenta de nuevo: de 300 pasa a 400.

**Si no ves eso:** si `MSCK` no encuentra nada, revisa el nombre de las carpetas: tiene que ser `columna=valor`, igual que en `PARTITIONED BY`.

### Tema 3: Kinesis: eventos en orden y para varios lectores · Integración · 50 min

#### Explicación

**Kinesis Data Streams** recibe eventos sin parar y los guarda en orden durante un tiempo: 24 horas si no cambias nada. Se parece a SQS, con una diferencia que lo decide todo: **leer no borra**. Varios programas leen lo mismo, cada uno a su ritmo, y se puede volver atrás.

Una transmisión se divide en **shards** (fragmentos). Cada evento lleva una **clave de partición**, y su hash decide el shard. La misma clave cae siempre en el mismo, y **el orden solo se garantiza dentro de un shard**. Si la clave es el pedido, sus eventos llegan en orden: creado, pagado, enviado.

Cada shard admite hasta 1 MB o 1000 eventos por segundo. Si una clave recibe casi todo, satura el suyo mientras los demás descansan: es un **shard caliente**. Agregar shards no ayuda, porque una clave no se divide.

| | SQS | Kinesis |
| --- | --- | --- |
| Después de leer | Borras el mensaje | Sigue ahí hasta que vence |
| Lectores | Se reparten el trabajo | Cada uno lee todo |
| Orden | Solo en colas FIFO | Por clave |
| Úsalo para | Tareas por hacer | Historial de lo que pasó |

#### Ejemplos

```animacion
cl17-kinesis
```

**Ejemplo 1 · La clave decide el shard**

`datos/enviar.sh`

```bash
#!/bin/bash
# enviar.sh <clave> <evento>: publica y dice en qué shard quedó
s=$(aws kinesis put-record --stream-name pedidos --partition-key "$1" --data "$(printf '%s:%s' "$1" "$2" | base64)" --query ShardId --output text)
echo "$1 $2 -> shard ${s: -1}"
```

```bash
aws kinesis create-stream --stream-name pedidos --shard-count 2
aws kinesis wait stream-exists --stream-name pedidos
for e in creado pagado enviado; do for p in pedido-1 pedido-2 pedido-3; do bash enviar.sh $p $e; done; done
```

```salida
pedido-1 creado -> shard 0
pedido-2 creado -> shard 0
pedido-3 creado -> shard 1
pedido-1 pagado -> shard 0
pedido-2 pagado -> shard 0
pedido-3 pagado -> shard 1
pedido-1 enviado -> shard 0
pedido-2 enviado -> shard 0
pedido-3 enviado -> shard 1
```

**Ejemplo 2 · Leer desde el principio, dos veces**

`datos/leer.sh`

```bash
#!/bin/bash
# leer.sh <número de shard>: lee desde el evento más antiguo que siga guardado
it=$(aws kinesis get-shard-iterator --stream-name pedidos --shard-id "shardId-00000000000$1" --shard-iterator-type TRIM_HORIZON --query ShardIterator --output text)
aws kinesis get-records --shard-iterator "$it" --query 'Records[].[Data]' --output text | while read -r d; do [ "$d" = None ] || echo "$(echo "$d" | base64 -d)"; done
```

```bash
echo "facturación, shard 0:"; bash leer.sh 0
echo "analítica, shard 0:"; bash leer.sh 0 | wc -l
echo "shard 1:"; bash leer.sh 1
```

```salida
facturación, shard 0:
pedido-1:creado
pedido-2:creado
pedido-1:pagado
pedido-2:pagado
pedido-1:enviado
pedido-2:enviado
analítica, shard 0:
6
shard 1:
pedido-3:creado
pedido-3:pagado
pedido-3:enviado
```

Dentro de cada shard, los eventos de un mismo pedido conservan el orden. El segundo lector recibió lo mismo que el primero: nadie los borró.

**Ejemplo 3 · Un shard caliente**

```bash
for i in $(seq 20); do bash enviar.sh bogota venta; done | sort | uniq -c
for i in $(seq 20); do bash enviar.sh "bogota-$i" venta; done | grep -oE 'shard [0-9]' | sort | uniq -c | wc -l
```

```salida
     20 bogota venta -> shard 0
2
```

Con `bogota` como clave, los 20 eventos van a un solo shard. Con una clave más variada se usan los 2. Pierdes el orden entre pedidos distintos, que casi nunca importa.

#### Comprueba que funciona

1. Agrega el evento `entregado` y léelo: aparece después de `enviado`.

2. **Rompe y comprueba · 3 min:** predice qué lee un iterador `LATEST`. Cambia `TRIM_HORIZON` por `LATEST` en `leer.sh` y ejecútalo: no sale nada, porque solo muestra lo que llegue **después** de pedirlo. Es la causa habitual de «mi consumidor no recibe eventos».

**Si no ves eso:** si dice `ResourceNotFoundException`, la transmisión aún no existe: repite el `wait`.

### Tema 4: Firehose: de los eventos al lago, y cierre · Integración · 40 min

#### Explicación

Leer Kinesis y escribir en S3 es tan común que hay un servicio para eso. **Firehose** recibe eventos, los junta y escribe un archivo cuando se cumple lo primero de dos cosas: cierto tamaño o cierto tiempo. No programas nada.

Juntarlos importa. Un archivo por evento dejaría millones de archivos diminutos, lentos y caros de leer. Más espera significa archivos mejores, pero datos menos frescos.

Dos detalles evitan los problemas habituales. En AWS, Firehose **no agrega saltos de línea** si no se lo pides: si los omites, los eventos quedan pegados en una sola línea y Athena no los lee bien. Floci 2.7.0 sí los agrega, así que aquí no verías el error; ponlos siempre. Y entrega **al menos una vez**, así que puede haber repetidos: guarda un identificador y cuenta con `count(DISTINCT id)`.

Así queda el recorrido completo, con cada pieza en su papel:

```mermaid
flowchart LR
  T["Tienda"] --> F["Firehose<br/>junta eventos"]
  F --> S[("S3<br/>el lago")]
  S --> A["Athena<br/>SQL"]
  G["Catálogo de Glue"] -.-> A
```

#### Ejemplos

```animacion
cl17-firehose
```

**Ejemplo 1 · Enviar visitas**

`datos/destino.json`

```json
{
  "RoleARN": "arn:aws:iam::000000000000:role/firehose",
  "BucketARN": "arn:aws:s3:::aurora-lago",
  "Prefix": "visitas/",
  "BufferingHints": { "SizeInMBs": 1, "IntervalInSeconds": 5 }
}
```

`datos/visitas.py`

```python
# Escribe un lote de Firehose con 50 visitas. Cada una termina en salto de línea y la última va repetida
import base64, json

visitas = [{"id": n, "pagina": "/producto" if n % 5 else "/pago"} for n in range(50)]
visitas.append(visitas[-1])
lineas = [json.dumps(v) + "\n" for v in visitas]
json.dump([{"Data": base64.b64encode(l.encode()).decode()} for l in lineas], open("lote.json", "w"))
```

```bash
aws firehose create-delivery-stream --delivery-stream-name visitas --extended-s3-destination-configuration file://destino.json > /dev/null
python3 visitas.py
aws firehose put-record-batch --delivery-stream-name visitas --records file://lote.json --query FailedPutCount
sleep 10
echo "archivos: $(aws s3 ls s3://aurora-lago/visitas/ --recursive | wc -l)"
```

```salida
0
archivos: 1
```

51 eventos, un solo archivo. `FailedPutCount` importa: el comando termina bien aunque fallen algunos eventos, y hay que reenviar esos.

**Ejemplo 2 · Consultarlas**

```bash
bash consultar.sh "CREATE EXTERNAL TABLE visitas (id int, pagina string) ROW FORMAT SERDE 'org.openx.data.jsonserde.JsonSerDe' LOCATION 's3://aurora-lago/visitas/'"
bash consultar.sh "SELECT count(*) AS recibidas, count(DISTINCT id) AS reales FROM visitas"
bash consultar.sh "SELECT pagina, count(DISTINCT id) AS visitas FROM visitas GROUP BY pagina ORDER BY pagina"
```

```salida
recibidas|reales
51|50
pagina|visitas
/pago|10
/producto|40
```

La repetida se nota en la primera cuenta y no en la segunda.

**Ejemplo 3 · Cerrar**

```bash
aws firehose delete-delivery-stream --delivery-stream-name visitas
aws kinesis delete-stream --stream-name pedidos
aws s3 rb s3://aurora-lago --force > /dev/null && echo "lago borrado"
docker compose down > /dev/null 2>&1
```

```salida
lago borrado
```

En AWS esto no es un detalle: un shard cobra por hora aunque nadie envíe nada.

#### Comprueba que funciona

1. Ejecuta los ejemplos 1 y 2. Deben salir 51 recibidas y 50 reales.
2. Explica con tus palabras por qué aquí no hizo falta una base de datos, y cuándo sí haría falta.
3. **Rompe y comprueba · 3 min:** antes del ejemplo 3, predice qué dan las dos cuentas si envías el mismo lote otra vez, como haría un reintento. Repite `put-record-batch`, espera 10 segundos y consulta: 102 recibidas y siguen siendo 50 reales.

**Si no ves eso:** si hay cero archivos, espera 5 segundos más: Firehose escribe cuando vence el intervalo.

**Para ir más allá:** [Particiones en Athena](https://docs.aws.amazon.com/athena/latest/ug/partitions.html) · [Conceptos de Kinesis](https://docs.aws.amazon.com/streams/latest/dev/key-concepts.html) · [Entrega de Firehose](https://docs.aws.amazon.com/firehose/latest/dev/basic-deliver.html)

## Autoevaluación del capítulo

```practica
id: cl17-cero-filas
pregunta: Subiste el archivo de hoy a dia=2026-12-24/ y Athena devuelve cero filas para ese día, sin error. ¿Qué falta?
opciones:
- Reiniciar Athena
- [x] Registrar la partición en el catálogo
- Convertir el archivo a CSV
- Crear otra base de datos
pista: ¿Quién le dice a Athena qué carpetas existen?
paso: Athena no revisa el bucket: consulta el catálogo de Glue.
paso: MSCK REPAIR TABLE o ALTER TABLE ADD PARTITION agregan la carpeta nueva.
```

```practica
id: cl17-clave
pregunta: Los eventos de cada pedido deben procesarse en orden. ¿Qué usas como clave de partición en Kinesis?
opciones:
- La ciudad
- La fecha
- [x] El número de pedido
- Un valor al azar
pista: El orden se garantiza dentro de un shard, y la clave decide el shard.
paso: Todos los eventos de un pedido deben caer en el mismo shard.
paso: La ciudad también lo lograría, pero concentraría casi todo en uno; el número de pedido reparte mejor.
```

```practica
id: cl17-sqs-kinesis
pregunta: Facturación y analítica necesitan leer los mismos eventos, cada una a su ritmo. ¿Qué eliges?
opciones:
- Una cola SQS compartida
- [x] Kinesis
- Una tabla temporal
- Un correo
pista: ¿En cuál de los dos leer no borra?
paso: En una cola compartida, el mensaje que toma una no lo ve la otra.
paso: En Kinesis el evento sigue disponible y cada lector guarda su posición.
```
