# Módulo 2: DynamoDB: bases de datos que escalan

**Objetivo:** aprender **DynamoDB**, la base de datos NoSQL de AWS: crear tablas y entender las claves, guardar y leer ítems, consultar con la clave de ordenación, actualizar de forma segura con condiciones y transacciones, y buscar por otros campos con índices secundarios.

Necesitas Docker y la AWS CLI (capítulo 0). El «Punto de partida» levanta Floci desde cero, así que puedes empezar este módulo sin haber hecho otro. Trabajas en `~/labs/cloud/aurora/dynamodb`; todos los archivos están completos aquí. Cada salida es la que dio Floci 2.7.0 con la AWS CLI al ejecutar el ejemplo.

**Vienes de:** [Módulo 1: S3: guardar archivos en la nube](/curso/cloud/1).

**Sigues con:** [Módulo 3: SQS: colas de mensajes](/curso/cloud/3).

## Punto de partida

Crea la carpeta de trabajo, el archivo de Compose de Floci y las cuatro variables de la AWS CLI. Si ya tienes Floci corriendo, el bloque no hace daño: Compose lo deja como está.

`dynamodb/docker-compose.yml`

```yaml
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
cd ~/labs/cloud/aurora/dynamodb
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

### Tema 1: Tablas, claves e ítems · Básico · 45 min

#### Explicación

Una base de datos **relacional** (SQL) guarda filas en tablas con columnas fijas y las une con `JOIN`. **DynamoDB** es **NoSQL** y funciona distinto:

- Una **tabla** guarda **ítems** (lo que en SQL sería una fila). Cada ítem es un conjunto de **atributos** (`nombre: valor`), y **dos ítems de la misma tabla pueden tener atributos distintos**: solo la clave es obligatoria.
- Cada ítem se identifica por su **clave primaria**, que se elige al crear la tabla y no cambia. DynamoDB reparte los ítems entre servidores usando esa clave, y por eso encuentra un ítem por su clave en milisegundos, sea cual sea el tamaño de la tabla.
- No hay `JOIN` ni consultas libres: se piensa **primero cómo vas a leer los datos** y se diseña la tabla para eso (temas 2 y 4).

Cada valor lleva su **tipo** escrito delante, porque la API lo exige: `S` texto (*string*), `N` número (se envía como texto), `BOOL` verdadero o falso, `L` lista y `M` mapa (un objeto). Así, `{"precio": {"N": "189900"}}` es el número 189900.

Al crear la tabla eliges el **modo de cobro**: `PAY_PER_REQUEST` (pagas por cada lectura o escritura, sin planificar nada) o `PROVISIONED` (reservas capacidad). En este curso usamos siempre el primero, el más sencillo.

#### Ejemplos

```animacion
fl02-items
```

![Captura real: se crea la tabla Productos, se guarda un ítem con atributos de varios tipos y get-item lo devuelve](./figures/m02-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Clave primaria | Identifica cada ítem y decide en qué servidor vive | No hay forma de pedir un ítem concreto |
| Tipos (`S`, `N`, `BOOL`…) | La API necesita saber cómo interpretar cada valor | Un número se guardaría como texto y no se podría sumar |
| Modo `PAY_PER_REQUEST` | Cobra por uso sin reservar capacidad | Con `PROVISIONED` hay que calcular cuánto reservar |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Tu primera tabla**

`--attribute-definitions` declara **solo los atributos que son clave**, con su tipo; `--key-schema` dice cuál es la clave y de qué clase (`HASH` es la clave de partición).

```bash
aws dynamodb create-table --table-name Productos \
  --attribute-definitions AttributeName=sku,AttributeType=S \
  --key-schema AttributeName=sku,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST \
  --query 'TableDescription.[TableName,TableStatus]' --output text
aws dynamodb list-tables --query TableNames --output text
```

```salida
Productos	ACTIVE
Productos
```

La tabla queda `ACTIVE` y lista para usar. En AWS real tarda unos segundos en pasar de `CREATING` a `ACTIVE`.

**Ejemplo 2 · Guardar un ítem**

`put-item` crea el ítem, o **reemplaza** el que tenga la misma clave. El ítem va en JSON con los tipos:

```bash
aws dynamodb put-item --table-name Productos --item '{
  "sku": {"S": "ZA-40"},
  "nombre": {"S": "Zapatilla Aurora"},
  "precio": {"N": "189900"},
  "disponible": {"BOOL": true},
  "tallas": {"L": [{"N": "39"}, {"N": "40"}, {"N": "41"}]},
  "detalle": {"M": {"color": {"S": "azul"}, "material": {"S": "malla"}}}
}'
aws dynamodb put-item --table-name Productos --item '{"sku": {"S": "CA-M"}, "nombre": {"S": "Camiseta Faro"}, "precio": {"N": "59900"}}'
aws dynamodb scan --table-name Productos --select COUNT --query Count
```

```salida
2
```

Los dos ítems comparten tabla pero **no** los mismos atributos: la camiseta no tiene `tallas` ni `detalle`. En SQL eso exigiría columnas vacías; aquí no.

**Ejemplo 3 · Leer un ítem por su clave**

```bash
aws dynamodb get-item --table-name Productos --key '{"sku": {"S": "ZA-40"}}' --query 'Item.[nombre.S, precio.N, detalle.M.color.S]' --output text
aws dynamodb get-item --table-name Productos --key '{"sku": {"S": "no-existe"}}' --query Item
```

```salida
Zapatilla Aurora	189900	azul
null
```

`--query` navega la respuesta (`nombre.S` es «el texto del atributo `nombre`»). Pedir una clave que no existe **no es un error**: devuelve `null`.

**Ejemplo 4 · Borrar y los números como texto**

```bash
aws dynamodb delete-item --table-name Productos --key '{"sku": {"S": "CA-M"}}' --return-values ALL_OLD --query 'Attributes.nombre.S' --output text
aws dynamodb get-item --table-name Productos --key '{"sku": {"S": "ZA-40"}}' --query Item.precio
```

```salida
Camiseta Faro
{
    "N": "189900"
}
```

`--return-values ALL_OLD` devuelve cómo era el ítem justo antes de borrarlo. Fíjate en el precio: `{"N": "189900"}`. DynamoDB envía los números **como texto** para no perder precisión; tu código los convierte.

#### Comprueba que funciona

1. Crea una tabla `Clientes` con clave `email` (texto) y guarda dos ítems con atributos distintos.
2. Lee uno con `get-item` y comprueba que `--query` extrae el atributo que quieres.
3. **Rompe y comprueba · 2 min:** predice qué pasa si guardas un ítem **sin** la clave primaria (`put-item` con `{"nombre": {"S": "x"}}`). Ejecútalo: DynamoDB rechaza el ítem con `ValidationException … Missing the key sku`. La clave es lo único obligatorio.

**Si no ves eso:** si `create-table` dice `ResourceInUseException`, la tabla ya existe (bórrala con `aws dynamodb delete-table --table-name Productos`); si el JSON da error de sintaxis, revisa las comillas simples exteriores y las dobles interiores.

### Tema 2: Clave de ordenación: consultar con Query · Intermedio · 50 min

#### Explicación

La clave primaria puede tener **dos partes**:

- **Clave de partición** (`HASH`): decide en qué servidor vive el ítem. Se busca siempre **por igualdad**.
- **Clave de ordenación** (`RANGE`): ordena los ítems que comparten partición y permite pedir **rangos** (`>=`, `BETWEEN`, `begins_with`).

Ejemplo: en una tabla de pedidos, la partición es el `cliente` y la ordenación la `fecha`. Todos los pedidos de Ana quedan juntos y ordenados por fecha.

Hay dos formas de leer varios ítems, y la diferencia es de las más importantes de DynamoDB:

- **`query`**: pide los ítems de **una partición**, opcionalmente en un rango de la clave de ordenación. Es rápida y barata: solo toca esa partición.
- **`scan`**: recorre **toda la tabla** y filtra después. Funciona, pero lee (y cobra) todo, aunque el filtro devuelva un ítem. Se evita en tablas grandes.

Una regla de oro: **un `query` siempre necesita la clave de partición con `=`**.

#### Ejemplos

```animacion
fl02-query
```

![Captura real: query de los pedidos de Ana desde febrero, ordenados de más nuevo a más viejo, frente a un scan que lee toda la tabla](./figures/m02-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Clave de partición | Agrupa y reparte los ítems | No se puede consultar por cliente |
| Clave de ordenación | Ordena dentro de la partición y permite rangos | Pedir «los de este mes» exige leer todos |
| `query` | Lee solo una partición | Con `scan` lees (y pagas) la tabla entera |
| Expression attribute values (`:c`) | Separan el valor de la expresión | Mezclar valores en el texto abre la puerta a errores |

**Ejemplo 1 · Una tabla con dos claves**

```bash
aws dynamodb create-table --table-name Pedidos \
  --attribute-definitions AttributeName=cliente,AttributeType=S AttributeName=fecha,AttributeType=S \
  --key-schema AttributeName=cliente,KeyType=HASH AttributeName=fecha,KeyType=RANGE \
  --billing-mode PAY_PER_REQUEST --query 'TableDescription.KeySchema[].[AttributeName,KeyType]' --output text
```

```salida
cliente	HASH
fecha	RANGE
```

**Ejemplo 2 · Cargar pedidos con una sola llamada**

`batch-write-item` guarda hasta 25 ítems por llamada. `pedidos.json` declara los ítems de la tabla:

`dynamodb/pedidos.json`

```json
{
  "Pedidos": [
    {"PutRequest": {"Item": {"cliente": {"S": "ana"}, "fecha": {"S": "2026-01-02"}, "estado": {"S": "PAGADO"}, "monto": {"N": "150000"}}}},
    {"PutRequest": {"Item": {"cliente": {"S": "ana"}, "fecha": {"S": "2026-02-03"}, "estado": {"S": "ENVIADO"}, "monto": {"N": "80000"}}}},
    {"PutRequest": {"Item": {"cliente": {"S": "ana"}, "fecha": {"S": "2026-03-10"}, "estado": {"S": "PAGADO"}, "monto": {"N": "45000"}}}},
    {"PutRequest": {"Item": {"cliente": {"S": "luis"}, "fecha": {"S": "2026-01-05"}, "estado": {"S": "PAGADO"}, "monto": {"N": "20000"}}}},
    {"PutRequest": {"Item": {"cliente": {"S": "marta"}, "fecha": {"S": "2026-02-14"}, "estado": {"S": "ENVIADO"}, "monto": {"N": "310000"}}}}
  ]
}
```

```bash
aws dynamodb batch-write-item --request-items file://pedidos.json --query UnprocessedItems
aws dynamodb scan --table-name Pedidos --select COUNT --query Count
```

```salida
5
```

`UnprocessedItems` vacío (`{}`) significa que todo se guardó. Si DynamoDB no alcanza a procesar algo, lo devuelve ahí y debes reintentarlo.

**Ejemplo 3 · Query: los pedidos de un cliente**

```bash
aws dynamodb query --table-name Pedidos \
  --key-condition-expression "cliente = :c" \
  --expression-attribute-values '{":c": {"S": "ana"}}' \
  --query 'Items[].[fecha.S, estado.S, monto.N]' --output text
```

```salida
2026-01-02	PAGADO	150000
2026-02-03	ENVIADO	80000
2026-03-10	PAGADO	45000
```

Salen los tres pedidos de Ana **ordenados por fecha** (la clave de ordenación). `:c` es un marcador cuyo valor va aparte, en `--expression-attribute-values`.

**Ejemplo 4 · Rangos, orden inverso y límite**

```bash
aws dynamodb query --table-name Pedidos --key-condition-expression "cliente = :c AND fecha >= :f" \
  --expression-attribute-values '{":c": {"S": "ana"}, ":f": {"S": "2026-02-01"}}' --query 'Items[].fecha.S' --output text
aws dynamodb query --table-name Pedidos --key-condition-expression "cliente = :c" \
  --expression-attribute-values '{":c": {"S": "ana"}}' --no-scan-index-forward --limit 1 --query 'Items[0].fecha.S' --output text
aws dynamodb query --table-name Pedidos --key-condition-expression "cliente = :c AND begins_with(fecha, :m)" \
  --expression-attribute-values '{":c": {"S": "ana"}, ":m": {"S": "2026-03"}}' --query 'Items[].fecha.S' --output text
```

```salida
2026-02-03	2026-03-10
2026-03-10
2026-03-10
```

La primera consulta pide «desde el 1 de febrero»; la segunda, con `--no-scan-index-forward`, invierte el orden y con `--limit 1` trae solo **el pedido más reciente**; la tercera usa `begins_with` para «los de marzo». Estas tres preguntas se responden sin leer toda la tabla: por eso la clave de ordenación se elige pensando en ellas.

**Ejemplo 5 · Query frente a Scan**

```bash
aws dynamodb query --table-name Pedidos --key-condition-expression "cliente = :c" \
  --expression-attribute-values '{":c": {"S": "luis"}}' --query '[Count, ScannedCount]' --output text
aws dynamodb scan --table-name Pedidos --filter-expression "cliente = :c" \
  --expression-attribute-values '{":c": {"S": "luis"}}' --query '[Count, ScannedCount]' --output text
```

```salida
1	1
1	5
```

Los dos devuelven **1** ítem, pero el `scan` **examinó 5** (toda la tabla) y descartó 4 después. `ScannedCount` es el costo real. Con cinco ítems da igual; con cien millones, el `scan` es inviable.

#### Comprueba que funciona

1. Consulta los pedidos de `marta` y los de un cliente que no existe: el segundo devuelve una lista vacía, sin error.
2. Pide los pedidos de `ana` entre `2026-01-01` y `2026-02-28` con `fecha BETWEEN :a AND :b`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si haces un `query` **sin** la clave de partición (`--key-condition-expression "fecha >= :f"`). Ejecútalo: DynamoDB lo rechaza con `ValidationException … Query condition missed key schema element: cliente`. Un `query` siempre empieza por la partición.

**Si no ves eso:** si la CLI dice `Invalid KeyConditionExpression`, revisa que cada marcador (`:c`) esté definido en `--expression-attribute-values`; si el resultado sale vacío, comprueba que el tipo del valor coincide con el de la clave (`S` frente a `N`).

### Tema 3: Escrituras seguras: update, condiciones y transacciones · Experto · 50 min

#### Explicación

`put-item` reemplaza el ítem entero. Para cambiar **un solo atributo** sin tocar el resto (y sin leerlo antes) se usa `update-item` con una **expresión de actualización**:

- `SET atributo = valor` crea o cambia un atributo; `SET total = total + :n` suma.
- `REMOVE atributo` lo elimina.
- `ADD contador :n` suma a un número (y lo crea si no existe).

Varias personas o procesos pueden escribir al mismo tiempo. Para que no se pisen existen las **condiciones**: `--condition-expression` hace que la escritura **solo ocurra si** se cumple algo (por ejemplo, «solo si el pedido sigue PAGADO»). Si no se cumple, falla con `ConditionalCheckFailedException` y no cambia nada.

Cuando varias escrituras deben ocurrir **todas o ninguna** (restar stock y crear el pedido), se usa una **transacción** (`transact-write-items`).

Un detalle que sorprende: DynamoDB tiene una lista de **palabras reservadas** (`total`, `name`, `status`, `date`…). Si tu atributo se llama así, no puedes escribirlo directo en una expresión: lo renombras con un marcador `#nombre` declarado en `--expression-attribute-names`.

#### Ejemplos

```animacion
fl02-escrituras
```

![Captura real: una actualización condicional falla con ConditionalCheckFailedException y una transacción escribe dos ítems a la vez](./figures/m02-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `update-item` | Cambia un atributo sin reescribir el ítem | Tendrías que leer, modificar y reescribir (y otro proceso podría pisarte) |
| Condición | Hace la escritura segura ante concurrencia | Dos procesos sobrescriben el trabajo del otro |
| Transacción | Todas las escrituras o ninguna | Un fallo a la mitad deja los datos incoherentes |
| `#nombre` | Escribe atributos que son palabras reservadas | DynamoDB rechaza la expresión |

**Ejemplo 1 · Actualizar un atributo**

```bash
aws dynamodb update-item --table-name Pedidos \
  --key '{"cliente": {"S": "ana"}, "fecha": {"S": "2026-03-10"}}' \
  --update-expression "SET estado = :e" --expression-attribute-values '{":e": {"S": "ENVIADO"}}' \
  --return-values ALL_NEW --query 'Attributes.[estado.S, monto.N]' --output text
```

```salida
ENVIADO	45000
```

Cambió `estado` y el resto del ítem (`monto`) quedó intacto. `ALL_NEW` devuelve cómo quedó el ítem tras el cambio.

**Ejemplo 2 · Una palabra reservada**

```bash
aws dynamodb update-item --table-name Pedidos \
  --key '{"cliente": {"S": "luis"}, "fecha": {"S": "2026-01-05"}}' \
  --update-expression "SET status = :s" --expression-attribute-values '{":s": {"S": "ENVIADO"}}' 2>&1 | sed -E 's/.*ValidationException\) when calling the UpdateItem operation: //' | cut -c1-110
aws dynamodb update-item --table-name Pedidos \
  --key '{"cliente": {"S": "luis"}, "fecha": {"S": "2026-01-05"}}' \
  --update-expression "SET #s = :s" --expression-attribute-names '{"#s": "status"}' --expression-attribute-values '{":s": {"S": "ENVIADO"}}'
aws dynamodb get-item --table-name Pedidos --key '{"cliente": {"S": "luis"}, "fecha": {"S": "2026-01-05"}}' --query Item.status.S --output text
```

```salida

1 validation error detected: Invalid UpdateExpression: Attribute name is a reserved keyword; reserved keyword:
ENVIADO
```

`status` es palabra reservada y DynamoDB la rechaza; con el alias `#s` (declarado en `--expression-attribute-names`) funciona. Es uno de los errores más frecuentes al empezar.

**Ejemplo 3 · Sumar con ADD y un contador atómico**

```bash
for i in 1 2 3; do aws dynamodb update-item --table-name Pedidos --key '{"cliente": {"S": "marta"}, "fecha": {"S": "2026-02-14"}}' --update-expression "ADD visitas :uno" --expression-attribute-values '{":uno": {"N": "1"}}'; done
aws dynamodb get-item --table-name Pedidos --key '{"cliente": {"S": "marta"}, "fecha": {"S": "2026-02-14"}}' --query Item.visitas.N --output text
```

```salida
3
```

`ADD` crea `visitas` en la primera llamada y suma en las siguientes. Como la suma ocurre **dentro de DynamoDB**, dos procesos sumando a la vez no se pierden ninguna.

**Ejemplo 4 · Solo si se cumple la condición**

```bash
aws dynamodb put-item --table-name Pedidos \
  --item '{"cliente": {"S": "ana"}, "fecha": {"S": "2026-01-02"}, "estado": {"S": "PISADO"}}' \
  --condition-expression "attribute_not_exists(cliente)" 2>&1 | sed -E 's/.*\(ConditionalCheckFailedException\) when calling the PutItem operation: //'
aws dynamodb get-item --table-name Pedidos --key '{"cliente": {"S": "ana"}, "fecha": {"S": "2026-01-02"}}' --query Item.estado.S --output text
```

```salida

The conditional request failed
PAGADO
```

La condición `attribute_not_exists(cliente)` significa «solo crea si **no existe** ya un ítem con esa clave». Como existía, la escritura se rechazó y el pedido de Ana sigue `PAGADO`. Es la forma de crear algo sin pisar a nadie.

**Ejemplo 5 · Una transacción**

`dynamodb/transaccion.json`

```json
[
  {"Put": {"TableName": "Pedidos", "Item": {"cliente": {"S": "zoe"}, "fecha": {"S": "2026-04-01"}, "estado": {"S": "NUEVO"}}}},
  {"Put": {"TableName": "Pedidos", "Item": {"cliente": {"S": "zoe"}, "fecha": {"S": "2026-04-02"}, "estado": {"S": "NUEVO"}}}},
  {"ConditionCheck": {"TableName": "Pedidos", "Key": {"cliente": {"S": "luis"}, "fecha": {"S": "2026-01-05"}}, "ConditionExpression": "attribute_exists(cliente)"}}
]
```

```bash
aws dynamodb transact-write-items --transact-items file://transaccion.json && echo "transacción aplicada"
aws dynamodb query --table-name Pedidos --key-condition-expression "cliente = :c" --expression-attribute-values '{":c": {"S": "zoe"}}' --select COUNT --query Count
sed -i.bak 's/"luis"/"nadie"/; s/2026-04-01/2026-04-09/' transaccion.json && rm transaccion.json.bak
aws dynamodb transact-write-items --transact-items file://transaccion.json 2>&1 | sed -E 's/.*\(TransactionCanceledException\) when calling the TransactWriteItems operation: //' | cut -c1-120
aws dynamodb get-item --table-name Pedidos --key '{"cliente": {"S": "zoe"}, "fecha": {"S": "2026-04-09"}}' --query Item
```

```salida
transacción aplicada
2

Transaction cancelled, please refer cancellation reasons for specific reasons [None, None, ConditionalCheckFailed]
null
```

Las dos escrituras y la comprobación se aplican **juntas**. En el último intento la comprobación falla (`nadie` no existe) y la transacción se cancela entera: el pedido nuevo de `zoe` (`2026-04-09`) tampoco se crea y `get-item` devuelve `null`. Todo o nada.

#### Comprueba que funciona

1. Cambia el `estado` de un pedido con `update-item` y confirma con `get-item` que `monto` no cambió.
2. Intenta crear dos veces el mismo ítem con `attribute_not_exists(cliente)`: la segunda falla.
3. **Rompe y comprueba · 2 min:** predice qué pasa si usas `SET total = :t` (la palabra reservada `total`). Ejecútalo y lee el error `Attribute name is a reserved keyword`. Arréglalo con `#t` en `--expression-attribute-names`.

**Si no ves eso:** si `update-item` crea un ítem nuevo en lugar de cambiar el existente, la clave que enviaste no coincide (revisa mayúsculas y tipos); si una transacción falla sin explicación, el error `TransactionCanceledException` lista el motivo de cada operación.

### Tema 4: Índices secundarios y diseño de tablas · Experto · 50 min

#### Explicación

Con la clave `cliente` + `fecha` sabes buscar los pedidos de un cliente. Pero ¿y «todos los pedidos ENVIADOS»? Con la tabla tal cual solo puedes hacer un `scan`. La solución es un **índice secundario global** (*GSI*): una **segunda vista** de la tabla con **otra clave** de partición y ordenación. DynamoDB la mantiene sola cada vez que escribes.

- Se declara al crear la tabla (o después) con su propia clave (`estado` + `fecha`).
- Se consulta con `query --index-name …`, igual que la tabla.
- `Projection` decide qué atributos copia el índice: `ALL` (todo), `KEYS_ONLY` o una lista.
- Las lecturas del índice son **eventualmente consistentes**: un cambio tarda unos milisegundos en aparecer.

Reglas de diseño que resumen el módulo:

1. **Primero las preguntas**, luego las claves: lista cómo vas a leer los datos y elige la clave para la más frecuente.
2. Para cada otra pregunta, un **índice**; nunca un `scan`.
3. Sin `JOIN`: se **duplican** datos si hace falta, porque guardar es barato y leer lento es caro.

Por último, **TTL** (*time to live*): si un atributo numérico contiene una fecha (en segundos desde 1970), DynamoDB puede borrar el ítem cuando esa fecha pase. Sirve para sesiones, cachés y datos temporales.

#### Ejemplos

```animacion
fl02-indices
```

![Captura real: query al índice por-estado devuelve los pedidos enviados de todos los clientes sin hacer scan](./figures/m02-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| GSI | Permite otra forma de buscar sin `scan` | La segunda pregunta sobre los datos exige leer toda la tabla |
| `Projection` | Controla cuánto se copia al índice | Copiar todo cuesta almacenamiento; copiar poco obliga a leer la tabla |
| TTL | Borra datos caducados sin código | Los datos temporales se acumulan |

**Ejemplo 1 · Añadir un índice a una tabla existente**

```bash
aws dynamodb update-table --table-name Pedidos \
  --attribute-definitions AttributeName=estado,AttributeType=S AttributeName=fecha,AttributeType=S \
  --global-secondary-index-updates '[{"Create": {"IndexName": "por-estado", "KeySchema": [{"AttributeName": "estado", "KeyType": "HASH"}, {"AttributeName": "fecha", "KeyType": "RANGE"}], "Projection": {"ProjectionType": "ALL"}}}]' \
  --query 'TableDescription.GlobalSecondaryIndexes[0].IndexName' --output text
aws dynamodb describe-table --table-name Pedidos --query 'Table.GlobalSecondaryIndexes[0].[IndexName, IndexStatus]' --output text
```

```salida
por-estado
por-estado	ACTIVE
```

Un índice se puede añadir a una tabla ya creada: DynamoDB lo llena con los ítems que ya existen.

**Ejemplo 2 · Consultar por otra clave**

```bash
aws dynamodb query --table-name Pedidos --index-name por-estado \
  --key-condition-expression "estado = :e" --expression-attribute-values '{":e": {"S": "ENVIADO"}}' \
  --query 'Items[].[cliente.S, fecha.S]' --output text
```

```salida
ana	2026-02-03
marta	2026-02-14
ana	2026-03-10
```

Una sola consulta devuelve los pedidos enviados **de todos los clientes**, ordenados por fecha, sin leer los demás. Eso era imposible de forma eficiente con la clave de la tabla.

**Ejemplo 3 · El índice se mantiene solo**

```bash
aws dynamodb put-item --table-name Pedidos --item '{"cliente": {"S": "luis"}, "fecha": {"S": "2026-05-01"}, "estado": {"S": "ENVIADO"}, "monto": {"N": "9000"}}'
aws dynamodb query --table-name Pedidos --index-name por-estado \
  --key-condition-expression "estado = :e" --expression-attribute-values '{":e": {"S": "ENVIADO"}}' \
  --select COUNT --query Count
aws dynamodb query --table-name Pedidos --index-name por-estado \
  --key-condition-expression "estado = :e AND fecha >= :f" --expression-attribute-values '{":e": {"S": "ENVIADO"}, ":f": {"S": "2026-03-01"}}' \
  --query 'Items[].cliente.S' --output text
```

```salida
4
ana	luis
```

El pedido nuevo apareció en el índice sin que hicieras nada, y el índice también admite rangos sobre su clave de ordenación (`fecha`).

**Ejemplo 4 · Ítems que caducan solos (TTL)**

```bash
aws dynamodb update-time-to-live --table-name Pedidos --time-to-live-specification Enabled=true,AttributeName=expira > /dev/null
aws dynamodb describe-time-to-live --table-name Pedidos --query 'TimeToLiveDescription.[AttributeName, TimeToLiveStatus]' --output text
aws dynamodb put-item --table-name Pedidos --item '{"cliente": {"S": "sesion-1"}, "fecha": {"S": "2026-06-01"}, "expira": {"N": "1893456000"}}'
aws dynamodb get-item --table-name Pedidos --key '{"cliente": {"S": "sesion-1"}, "fecha": {"S": "2026-06-01"}}' --query Item.expira.N --output text
```

```salida
expira	ENABLED
1893456000
```

`expira` guarda una fecha en **segundos desde 1970** (1893456000 es el 1 de enero de 2030). En AWS real, DynamoDB borra el ítem poco después de esa fecha, gratis. Floci guarda la configuración, pero **no ejecuta el borrado**: no esperes ver desaparecer el ítem.

**Ejemplo 5 · Cuánto se «lee» de verdad y limpiar**

```bash
aws dynamodb query --table-name Pedidos --key-condition-expression "cliente = :c" --expression-attribute-values '{":c": {"S": "ana"}}' --select COUNT --return-consumed-capacity TOTAL --query 'ConsumedCapacity.CapacityUnits'
aws dynamodb delete-table --table-name Pedidos --query TableDescription.TableStatus --output text
aws dynamodb delete-table --table-name Productos --query TableDescription.TableStatus --output text
aws dynamodb list-tables --query 'length(TableNames)'
docker compose down > /dev/null 2>&1; true
```

```salida
0.5
DELETING
DELETING
0
```

`ConsumedCapacity` mide el costo de la consulta en unidades de lectura: es lo que se paga en `PAY_PER_REQUEST`. Verlo antes de poner algo en producción evita sorpresas en la factura.

#### Comprueba que funciona

1. Consulta `por-estado` con `PAGADO` y compara con los pedidos que sabes que tienen ese estado.
2. Cambia el estado de un pedido con `update-item` y vuelve a consultar el índice: el pedido cambió de grupo.
3. **Rompe y comprueba · 2 min:** predice qué pasa si consultas el índice con `--key-condition-expression "cliente = :c"`. Ejecútalo: DynamoDB dice que la condición no usa la clave del índice (`estado`). Un índice solo se consulta por **su** clave.

**Si no ves eso:** si `update-table` falla con `One or more parameter values were invalid`, declara en `--attribute-definitions` **todos** los atributos que son clave del índice; si el índice no devuelve ítems recién escritos, espera un instante y repite (consistencia eventual).

**Para ir más allá:** [Guía de DynamoDB](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Introduction.html) · [Palabras reservadas](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/ReservedWords.html) · [Diseño con claves](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-general-nosql-design.html) · [Índices secundarios](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/GSI.html)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: cl2-dynamo
pregunta: DynamoDB es una base de datos...
opciones:
- Relacional con JOINs
- [x] NoSQL de clave-valor/documento, que escala con rendimiento predecible
- En memoria solamente
- De archivos
pista: NoSQL administrada y muy escalable.
paso: No es relacional ni hace JOINs como SQL.
paso: Es NoSQL clave-valor/documento, pensada para escalar.
```

```practica
id: cl2-pk
pregunta: En DynamoDB, el diseño gira en torno a...
opciones:
- Las columnas
- [x] La clave de partición (y de ordenación): se modela según los patrones de acceso
- Los triggers
- Las vistas
pista: Se modela por cómo vas a consultar, no por normalización.
paso: En SQL normalizas; en DynamoDB piensas en cómo consultarás.
paso: La clave de partición define cómo se distribuyen y acceden los datos.
```
