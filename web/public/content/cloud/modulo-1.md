# Módulo 1: S3: guardar archivos en la nube

**Objetivo:** dominar **S3** (*Simple Storage Service*), el servicio más usado de AWS: crear buckets y subir objetos, organizarlos con prefijos, sincronizar carpetas, proteger tus archivos del borrado con el versionado, compartir un archivo con una URL temporal y publicar una página web estática.

Necesitas Docker y la AWS CLI (capítulo 0). El «Punto de partida» levanta Floci desde cero, así que puedes empezar este módulo sin haber hecho otro. Trabajas en `~/labs/cloud/aurora/s3`; todos los archivos están completos aquí. Cada salida es la que dio Floci 2.7.0 con la AWS CLI al ejecutar el ejemplo.

**Vienes de:** [Módulo 0: La nube en tu computador: Floci, AWS CLI y tu primer servicio](/curso/cloud/0).

**Sigues con:** [Módulo 2: DynamoDB: bases de datos que escalan](/curso/cloud/2).

## Punto de partida

Crea la carpeta de trabajo, el archivo de Compose de Floci y las cuatro variables de la AWS CLI. Si ya tienes Floci corriendo, el bloque no hace daño: Compose lo deja como está.

`s3/docker-compose.yml`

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
cd ~/labs/cloud/aurora/s3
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

### Tema 1: Buckets y objetos: la base de S3 · Básico · 40 min

#### Explicación

S3 no es un disco con carpetas: es un almacén de **objetos**. Solo hay dos conceptos:

- **Bucket**: un contenedor con nombre. El nombre es **único en todo el mundo** (en AWS real nadie más puede usar el mismo), solo admite minúsculas, números y guiones, y tiene entre 3 y 63 caracteres.
- **Objeto**: un archivo guardado dentro de un bucket, identificado por su **clave** (*key*), que es su nombre completo, por ejemplo `catalogo/zapatos.json`. Además del contenido lleva **metadatos**: tipo de contenido, tamaño, fecha, una huella (`ETag`) y los que tú agregues.

Los comandos de la CLI vienen en dos niveles:

- `aws s3 …`: comandos cómodos y de alto nivel (`mb`, `cp`, `ls`, `rm`, `sync`), parecidos a los de una terminal.
- `aws s3api …`: una orden por cada operación de la API de S3. Más largos, pero dan acceso a todo (metadatos, versiones, políticas).

Un objeto puede pesar de 0 bytes a 5 TB. Su contenido no se edita: para cambiarlo se **sube de nuevo** con la misma clave y S3 reemplaza el objeto entero.

#### Ejemplos

```animacion
fl01-objetos
```

![Captura real: se crea un bucket, se sube un archivo y head-object muestra su tipo de contenido y su metadato](./figures/m01-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Bucket | Agrupa objetos y es la unidad de permisos y configuración | No hay dónde guardar nada |
| Clave (*key*) | El nombre único de cada objeto dentro del bucket | No puedes pedir ni reemplazar un objeto concreto |
| Metadatos | Describen el objeto (tipo, tamaño, datos propios) | El navegador no sabe si es HTML, imagen o texto |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Tu primer bucket y tu primer objeto**

```bash
aws s3 mb s3://tienda-aurora
echo "Zapatillas Aurora, talla 40" > zapatillas.txt
aws s3 cp zapatillas.txt s3://tienda-aurora/zapatillas.txt --no-progress
aws s3 ls s3://tienda-aurora/
```

```salida
make_bucket: tienda-aurora
upload: ./zapatillas.txt to s3://tienda-aurora/zapatillas.txt
2026-12-15 16:07:04         28 zapatillas.txt
```

`mb` (*make bucket*) crea el bucket, `cp` copia un archivo local a S3 y `ls` lista el contenido: la fecha, el tamaño en bytes y la clave. `--no-progress` quita la barra de avance, que ensucia la salida.

**Ejemplo 2 · Bajar, leer y borrar**

```bash
aws s3 cp s3://tienda-aurora/zapatillas.txt copia.txt --no-progress
cat copia.txt
aws s3 rm s3://tienda-aurora/zapatillas.txt
aws s3 ls s3://tienda-aurora/ | wc -l
```

```salida
download: s3://tienda-aurora/zapatillas.txt to ./copia.txt
Zapatillas Aurora, talla 40
delete: s3://tienda-aurora/zapatillas.txt
0
```

`cp` funciona en los dos sentidos: del disco a S3, de S3 al disco o entre buckets. Después de `rm`, el bucket queda vacío y `wc -l` cuenta cero líneas.

**Ejemplo 3 · Los metadatos de un objeto**

`aws s3api put-object` sube un objeto y deja fijar su tipo de contenido y metadatos propios (`--metadata`). `head-object` los lee **sin descargar** el contenido:

```bash
echo '{"sku": "ZA-40", "precio": 189900}' > zapatillas.json
aws s3api put-object --bucket tienda-aurora --key catalogo/zapatillas.json --body zapatillas.json --content-type application/json --metadata proyecto=aurora,origen=taller > /dev/null
aws s3api head-object --bucket tienda-aurora --key catalogo/zapatillas.json --query '{tipo: ContentType, bytes: ContentLength, metadatos: Metadata}'
```

```salida
{
    "tipo": "application/json",
    "bytes": 35,
    "metadatos": {
        "origen": "taller",
        "proyecto": "aurora"
    }
}
```

El **tipo de contenido** (`ContentType`) es lo que el navegador usa para decidir cómo mostrar el archivo, y los metadatos propios son pares `clave=valor` que tú inventas. Los listados por `ls` no los muestran; hay que pedirlos con `head-object`.

**Ejemplo 4 · Las reglas de los nombres**

```bash
aws s3 mb s3://Tienda_Aurora
aws s3 rb s3://Tienda_Aurora
aws s3 mb s3://tienda-aurora 2>&1 | cut -c1-60
aws s3 ls | awk '{print $3}'
```

```salida
make_bucket: Tienda_Aurora
remove_bucket: Tienda_Aurora
make_bucket: tienda-aurora
tienda-aurora
```

En AWS real, `Tienda_Aurora` se rechaza (`InvalidBucketName`: nada de mayúsculas ni guion bajo). **Floci es más permisivo y lo acepta**: no valida los nombres. Cuídalos tú desde el principio (minúsculas, números y guiones) para que tu código funcione también contra AWS. Repetir el nombre de un bucket que ya es tuyo no da error en `us-east-1`; en AWS real, el nombre debe ser único en todo el planeta, por eso se suele añadir el número de cuenta o el nombre de la empresa.

#### Comprueba que funciona

1. Crea un bucket con tu propio nombre, sube un archivo y confirma con `aws s3 ls s3://tu-bucket/` que aparece.
2. Ejecuta `head-object` sobre el archivo y localiza su `ContentType`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si borras un bucket que todavía tiene objetos (`aws s3 rb s3://tienda-aurora`). Ejecútalo: S3 se niega con `BucketNotEmpty`. Vacíalo con `aws s3 rm s3://tienda-aurora --recursive` y bórralo de nuevo.

**Si no ves eso:** si `mb` dice `Could not connect to the endpoint URL`, Floci no está corriendo (`docker compose up -d`); si dice `Unable to locate credentials`, repite los `export` del Punto de partida en esta terminal.

### Tema 2: Prefijos, sincronización y listados grandes · Intermedio · 45 min

#### Explicación

En S3 **no existen las carpetas**. La clave `catalogo/zapatillas.json` es un solo texto largo; la barra `/` es un carácter más. La consola y la CLI *simulan* carpetas agrupando las claves que empiezan igual: ese comienzo común se llama **prefijo**. Por eso crear una carpeta «vacía» no es necesario y borrar una carpeta es borrar todos los objetos que comparten el prefijo.

Tres herramientas para trabajar con muchos objetos:

- **`sync`**: compara una carpeta local con un prefijo de S3 y copia solo lo que cambió. Es la forma de subir un sitio web o respaldar una carpeta.
- **`--recursive`**: aplica `cp`, `rm` o `ls` a todo lo que cuelga de un prefijo.
- **Paginación**: S3 devuelve como máximo 1000 objetos por consulta. Con `--max-items` pides trozos y con el *token* de continuación pides el siguiente.

#### Ejemplos

```animacion
fl01-prefijos
```

![Captura real: sync sube una carpeta con subcarpetas y ls --recursive muestra las claves con prefijo y el total de objetos](./figures/m01-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Prefijo | Agrupa claves sin necesitar carpetas reales | Todo queda en una lista plana inmanejable |
| `sync` | Copia solo las diferencias | Subes todo cada vez, aunque nada cambió |
| `--delimiter /` | Pide el nivel de «carpeta» y no todo el árbol | Un listado trae miles de claves de golpe |

**Ejemplo 1 · Una carpeta de catálogo para subir**

```bash
mkdir -p catalogo/zapatos catalogo/camisetas
echo "Zapatilla Aurora" > catalogo/zapatos/aurora.txt
echo "Bota Montaña" > catalogo/zapatos/montana.txt
echo "Camiseta Faro" > catalogo/camisetas/faro.txt
echo "Catalogo 2026" > catalogo/indice.txt
aws s3 sync catalogo s3://tienda-aurora/catalogo/ --no-progress | sort
aws s3 ls s3://tienda-aurora/catalogo/ --recursive --summarize | tail -n 2
```

```salida
upload: catalogo/camisetas/faro.txt to s3://tienda-aurora/catalogo/camisetas/faro.txt
upload: catalogo/indice.txt to s3://tienda-aurora/catalogo/indice.txt
upload: catalogo/zapatos/aurora.txt to s3://tienda-aurora/catalogo/zapatos/aurora.txt
upload: catalogo/zapatos/montana.txt to s3://tienda-aurora/catalogo/zapatos/montana.txt
Total Objects: 5
   Total Size: 94
```

`sync` recorre la carpeta `catalogo` y sube cada archivo con su ruta como prefijo. La opción `--summarize` añade al final el total de objetos y de bytes.

**Ejemplo 2 · Solo lo que cambió**

```bash
aws s3 sync catalogo s3://tienda-aurora/catalogo/ --no-progress | wc -l
echo "Chaqueta Cumbre" > catalogo/camisetas/cumbre.txt
aws s3 sync catalogo s3://tienda-aurora/catalogo/ --no-progress
```

```salida
4
upload: catalogo/camisetas/cumbre.txt to s3://tienda-aurora/catalogo/camisetas/cumbre.txt
```

La segunda ejecución no sube nada (`0` líneas: todo ya estaba igual) y la tercera sube **solo** el archivo nuevo. Esa es la gracia de `sync`.

**Ejemplo 3 · «Carpetas» con delimitador**

```bash
aws s3 ls s3://tienda-aurora/catalogo/
aws s3api list-objects-v2 --bucket tienda-aurora --prefix catalogo/zapatos/ --query 'Contents[].Key' --output text
```

```salida
                           PRE camisetas/
                           PRE zapatos/
2026-12-15 16:07:09         14 indice.txt
2026-12-15 16:07:06         35 zapatillas.json
catalogo/zapatos/aurora.txt	catalogo/zapatos/montana.txt
```

`ls` sin `--recursive` muestra un nivel: las «carpetas» aparecen como `PRE` (prefijo) y los objetos sueltos con su tamaño. `--prefix` pide solo las claves que empiezan por ese texto.

**Ejemplo 4 · Listados por páginas**

```bash
aws s3api list-objects-v2 --bucket tienda-aurora --prefix catalogo/ --max-keys 2 --query '[IsTruncated, length(Contents)]' --output text
token=$(aws s3api list-objects-v2 --bucket tienda-aurora --prefix catalogo/ --max-keys 2 --query NextContinuationToken --output text)
aws s3api list-objects-v2 --bucket tienda-aurora --prefix catalogo/ --max-keys 2 --continuation-token "$token" --query 'Contents[].Key' --output text
aws s3api list-objects-v2 --bucket tienda-aurora --prefix catalogo/ --query 'length(Contents)'
```

```salida
True	2
catalogo/indice.txt	catalogo/zapatillas.json
6
```

`--max-keys 2` pide como máximo dos objetos por página; `IsTruncated` en `True` avisa de que **hay más** y `NextContinuationToken` es el marcador para pedir la siguiente página. La CLI de alto nivel (`aws s3 ls`) hace este trámite sola; con `s3api` y en tu propio código lo haces tú.

**Ejemplo 5 · Copiar, mover y borrar por prefijo**

```bash
aws s3 cp s3://tienda-aurora/catalogo/indice.txt s3://tienda-aurora/respaldo/indice.txt --no-progress
aws s3 mv s3://tienda-aurora/respaldo/indice.txt s3://tienda-aurora/respaldo/indice-viejo.txt --no-progress
aws s3 rm s3://tienda-aurora/catalogo/zapatos/ --recursive | sort
aws s3 ls s3://tienda-aurora/ --recursive | awk '{print $4}'
```

```salida
copy: s3://tienda-aurora/catalogo/indice.txt to s3://tienda-aurora/respaldo/indice.txt
move: s3://tienda-aurora/respaldo/indice.txt to s3://tienda-aurora/respaldo/indice-viejo.txt
delete: s3://tienda-aurora/catalogo/zapatos/aurora.txt
delete: s3://tienda-aurora/catalogo/zapatos/montana.txt
catalogo/camisetas/cumbre.txt
catalogo/camisetas/faro.txt
catalogo/indice.txt
catalogo/zapatillas.json
respaldo/indice-viejo.txt
```

`mv` copia y luego borra el original. `rm --recursive` sobre un prefijo borra todo lo que cuelga de él: ya no queda `catalogo/zapatos/`, aunque nunca existió como carpeta.

#### Comprueba que funciona

1. Haz `sync` de una carpeta tuya a un prefijo nuevo y ejecuta `aws s3 ls … --recursive --summarize`: el total de objetos coincide con tus archivos.
2. Ejecuta `sync` otra vez sin tocar nada y confirma que no imprime líneas.
3. **Rompe y comprueba · 2 min:** predice qué pasa con `aws s3 sync s3://tienda-aurora/catalogo/ bajada --no-progress` y la carpeta `bajada`, que no existe. Ejecútalo: `sync` crea la carpeta y baja todo, con la misma estructura de prefijos.

**Si no ves eso:** si `sync` no sube un archivo, revisa que no esté oculto (empieza con punto) o excluido; si `ls` no muestra nada, revisa que el prefijo termine en `/`.

### Tema 3: Versionado: no perder nunca un archivo · Intermedio · 40 min

#### Explicación

Por defecto, subir un objeto con una clave que ya existe **lo reemplaza** y lo anterior se pierde. Un `rm` equivocado también es definitivo. El **versionado** del bucket lo evita: S3 guarda **cada versión** del objeto con un identificador propio (`VersionId`).

Con el versionado activado:

- Subir de nuevo la misma clave crea una **versión nueva**; la anterior sigue guardada.
- `rm` no borra nada: añade un **marcador de borrado** (*delete marker*) que hace que el objeto «parezca» eliminado. Las versiones siguen ahí.
- Para recuperar un archivo borrado basta con **quitar el marcador**; para volver a una versión vieja, se pide por su `VersionId` o se copia encima de la actual.
- Borrar de verdad una versión exige nombrar su `VersionId`.

El costo: cada versión ocupa espacio. En AWS real se combina con reglas de ciclo de vida que borran versiones viejas (tema 4).

#### Ejemplos

```animacion
fl01-versionado
```

![Captura real: dos versiones de un archivo, el marcador de borrado tras rm y la recuperación al quitarlo](./figures/m01-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Versionado | Conserva todas las versiones de cada objeto | Una subida o un `rm` equivocado pierde el dato para siempre |
| `VersionId` | Nombra una versión concreta | No puedes pedir ni borrar una versión específica |
| Marcador de borrado | Oculta el objeto sin destruirlo | Un `rm` sería irreversible |

**Ejemplo 1 · Activar el versionado**

```bash
aws s3 mb s3://precios-aurora
aws s3api put-bucket-versioning --bucket precios-aurora --versioning-configuration Status=Enabled
aws s3api get-bucket-versioning --bucket precios-aurora --query Status --output text
```

```salida
make_bucket: precios-aurora
Enabled
```

El versionado se activa por bucket. Una vez `Enabled`, solo se puede *suspender*, nunca quitar del todo.

**Ejemplo 2 · Dos versiones del mismo archivo**

```bash
echo "precio: 100" > precios.txt
aws s3 cp precios.txt s3://precios-aurora/precios.txt --no-progress
echo "precio: 120" > precios.txt
aws s3 cp precios.txt s3://precios-aurora/precios.txt --no-progress
aws s3api list-object-versions --bucket precios-aurora --query 'Versions[].[Key,IsLatest]' --output text
aws s3 cp s3://precios-aurora/precios.txt - --no-progress
```

```salida
upload: ./precios.txt to s3://precios-aurora/precios.txt
upload: ./precios.txt to s3://precios-aurora/precios.txt
precios.txt	True
precios.txt	False
precio: 120
```

Hay **dos** versiones de `precios.txt` (la actual es `True`, la anterior `False`). Al leer sin pedir versión, S3 entrega la más reciente: `precio: 120`.

**Ejemplo 3 · Borrar no destruye**

```bash
aws s3 rm s3://precios-aurora/precios.txt
aws s3 ls s3://precios-aurora/ | wc -l
aws s3api list-object-versions --bucket precios-aurora --query 'length(Versions)'
aws s3api list-object-versions --bucket precios-aurora --query 'DeleteMarkers[].[Key,IsLatest]' --output text
```

```salida
delete: s3://precios-aurora/precios.txt
0
2
precios.txt	True
```

Para `ls` el archivo ya no existe (0 líneas), pero las dos versiones siguen guardadas y hay un **marcador de borrado** como versión más reciente.

**Ejemplo 4 · Recuperar el archivo borrado**

```bash
marca=$(aws s3api list-object-versions --bucket precios-aurora --query 'DeleteMarkers[0].VersionId' --output text)
aws s3api delete-object --bucket precios-aurora --key precios.txt --version-id "$marca" > /dev/null
aws s3 ls s3://precios-aurora/ | wc -l
aws s3 cp s3://precios-aurora/precios.txt - --no-progress
```

```salida
1
precio: 120
```

Borrar **el marcador** (nombrándolo por su `VersionId`) hace reaparecer el objeto. Recuperaste el archivo sin restaurar ninguna copia de seguridad.

**Ejemplo 5 · Volver a una versión anterior**

```bash
vieja=$(aws s3api list-object-versions --bucket precios-aurora --query 'Versions[?IsLatest==`false`].VersionId | [0]' --output text)
aws s3api get-object --bucket precios-aurora --key precios.txt --version-id "$vieja" vieja.txt > /dev/null
cat vieja.txt
```

```salida
precio: 100
```

Pedir una versión por su `VersionId` entrega `precio: 100`, el contenido original, aunque la versión actual diga otra cosa. `Versions[?IsLatest==\`false\`]` es un filtro de `--query` que elige las que no son la actual.

#### Comprueba que funciona

1. Activa el versionado en un bucket tuyo, sube tres veces el mismo archivo con contenidos distintos y cuenta las versiones con `list-object-versions`.
2. Borra el archivo con `rm` y recupéralo quitando el marcador de borrado.
3. **Rompe y comprueba · 2 min:** predice si `aws s3 rb s3://precios-aurora --force` puede borrar un bucket con versiones. Ejecútalo: da `BucketNotEmpty … You must delete all versions`. Un bucket con versionado solo se borra después de eliminar **todas** las versiones y marcadores.

**Si no ves eso:** si `list-object-versions` no muestra versiones, el versionado no estaba activado cuando subiste el archivo (los objetos anteriores quedan con versión `null`).

### Tema 4: Compartir, proteger y publicar · Experto · 45 min

#### Explicación

Por defecto un bucket es **privado**: solo tu cuenta puede leer sus objetos. Hay tres formas de abrirlo a otras personas, de más a menos controlada:

1. **URL prefirmada** (*presigned URL*): un enlace temporal que firma tu cuenta para **un objeto concreto**. Quien lo tenga puede descargarlo hasta que venza, sin tener cuenta ni credenciales. Es la forma correcta de compartir un archivo privado.
2. **Política de bucket** (*bucket policy*): un documento JSON que declara quién puede hacer qué sobre el bucket (`Principal`, `Action`, `Resource`). Una política con `"Principal": "*"` lo hace público.
3. **Hosting de sitio web estático**: S3 sirve el bucket como una página web (`index.html`).

Encima de todo eso, **Block Public Access** es un interruptor de seguridad: mientras esté activo, S3 rechaza las políticas que dejarían el bucket público. Para publicar un sitio hay que apagarlo **a propósito**.

Además, el **ciclo de vida** (*lifecycle*) automatiza la limpieza: «borra los objetos del prefijo `tmp/` a los 30 días».

> **Dónde termina el parecido:** Floci acepta y guarda todas estas configuraciones y rechaza las políticas públicas con Block Public Access, igual que AWS. Pero **no hace cumplir** el vencimiento de las URL prefirmadas ni impide leer objetos privados sin firma; en AWS real sí. Úsalo para aprender la configuración, no para probar que algo es seguro.

#### Ejemplos

```animacion
fl01-compartir
```

![Captura real: la política pública es rechazada por Block Public Access hasta que se desactiva, y la URL prefirmada descarga el archivo](./figures/m01-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| URL prefirmada | Comparte un solo objeto, por tiempo limitado, sin dar credenciales | Tendrías que hacer público el bucket entero |
| Política de bucket | Dice quién puede hacer qué | Solo tu cuenta accede |
| Block Public Access | Frena un bucket público por accidente | Un error en una política expone datos privados |
| Ciclo de vida | Borra o archiva objetos viejos solo | Los datos temporales se acumulan y cuestan dinero |

**Ejemplo 1 · Una URL prefirmada**

```bash
aws s3 cp zapatillas.json s3://tienda-aurora/privado/zapatillas.json --no-progress
url=$(aws s3 presign s3://tienda-aurora/privado/zapatillas.json --expires-in 300)
echo "$url" | sed -E 's#\?.*#?...firma...#'
curl -s "$url"
```

```salida
upload: ./zapatillas.json to s3://tienda-aurora/privado/zapatillas.json
http://localhost:4566/tienda-aurora/privado/zapatillas.json?...firma...
{"sku": "ZA-40", "precio": 189900}
```

La URL lleva en su parte final la **firma** y el vencimiento (300 segundos). Quien la reciba ve el archivo con un simple `curl` o desde el navegador, sin credenciales.

**Ejemplo 2 · La política pública y Block Public Access**

`s3/politica-publica.json`

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Sid": "LecturaPublica",
    "Effect": "Allow",
    "Principal": "*",
    "Action": "s3:GetObject",
    "Resource": "arn:aws:s3:::tienda-aurora/*"
  }]
}
```

```bash
aws s3api put-bucket-policy --bucket tienda-aurora --policy file://politica-publica.json 2>&1 | sed -E 's/.*because/rechazada porque/' | cut -c1-110
aws s3api put-public-access-block --bucket tienda-aurora --public-access-block-configuration BlockPublicPolicy=false,BlockPublicAcls=false,IgnorePublicAcls=false,RestrictPublicBuckets=false
aws s3api put-bucket-policy --bucket tienda-aurora --policy file://politica-publica.json
aws s3api get-bucket-policy --bucket tienda-aurora --query Policy --output text | python3 -c "import json, sys; p = json.load(sys.stdin)['Statement'][0]; print(p['Sid'], p['Effect'], p['Action'])"
```

```salida

rechazada porque public policies are prevented by the BlockPublicPolicy setting in S3 Block Public Access.
LecturaPublica Allow s3:GetObject
```

La primera política se **rechaza**: Block Public Access está activo por defecto y evita que lo hagas por descuido. Solo después de apagarlo (a propósito, con `put-public-access-block`) la política se acepta. En producción, hazlo solo para buckets cuyo contenido de verdad sea público.

**Ejemplo 3 · Publicar un sitio web estático**

`s3/web/index.html`

```html
<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><title>Tienda Aurora</title></head>
<body><h1>Tienda Aurora</h1><p>Zapatillas, botas y camisetas.</p></body></html>
```

```bash
aws s3 mb s3://sitio-aurora
aws s3 cp web/index.html s3://sitio-aurora/index.html --content-type text/html --no-progress
aws s3api put-bucket-website --bucket sitio-aurora --website-configuration '{"IndexDocument": {"Suffix": "index.html"}}'
aws s3api get-bucket-website --bucket sitio-aurora --query IndexDocument.Suffix --output text
curl -s localhost:4566/sitio-aurora/index.html | grep -o "<h1>[^<]*</h1>"
```

```salida
make_bucket: sitio-aurora
upload: web/index.html to s3://sitio-aurora/index.html
index.html
<h1>Tienda Aurora</h1>
```

`put-bucket-website` declara cuál es la página de inicio. En AWS real el sitio queda en una dirección como `http://sitio-aurora.s3-website-us-east-1.amazonaws.com`; aquí lo ves pidiendo el objeto a Floci. El `--content-type text/html` es lo que hace que el navegador muestre la página en vez de descargarla.

**Ejemplo 4 · Una regla de ciclo de vida**

`s3/ciclo.json`

```json
{
  "Rules": [{
    "ID": "limpiar-temporales",
    "Status": "Enabled",
    "Filter": { "Prefix": "tmp/" },
    "Expiration": { "Days": 30 }
  }]
}
```

```bash
aws s3api put-bucket-lifecycle-configuration --bucket tienda-aurora --lifecycle-configuration file://ciclo.json
aws s3api get-bucket-lifecycle-configuration --bucket tienda-aurora --query 'Rules[0].[ID,Filter.Prefix,Expiration.Days]' --output text
```

```salida
{
    "TransitionDefaultMinimumObjectSize": "all_storage_classes_128K"
}
limpiar-temporales	tmp/	30
```

La regla dice: «los objetos cuya clave empiece por `tmp/` se borran a los 30 días». AWS la ejecuta sola cada día; Floci la guarda y la devuelve, pero no borra nada por su cuenta.

**Ejemplo 5 · Limpiar todo**

```bash
aws s3 rb s3://tienda-aurora --force > /dev/null
aws s3 rb s3://sitio-aurora --force > /dev/null
aws s3 rb s3://precios-aurora --force 2>&1 | grep -c BucketNotEmpty
aws s3 ls | awk '{print $3}'
docker compose down > /dev/null 2>&1; true
```

```salida
1
precios-aurora
```

`rb --force` vacía y borra un bucket normal. El de `precios-aurora` tiene versiones, así que S3 lo rechaza (`BucketNotEmpty`): quedaría por borrar sus versiones una por una, como viste en el tema 3.

#### Comprueba que funciona

1. Genera una URL prefirmada de un archivo tuyo y ábrela en el navegador: debe descargarse sin pedir nada.
2. Intenta poner la política pública sin apagar Block Public Access y confirma que se rechaza.
3. **Rompe y comprueba · 2 min:** predice qué pasa si subes `index.html` **sin** `--content-type text/html` y lo abres en un navegador. S3 lo marca como `binary/octet-stream` y el navegador lo descarga en lugar de mostrarlo. Súbelo de nuevo con el tipo correcto.

**Si no ves eso:** si `put-bucket-policy` responde `AccessDenied` con `public policies are prevented`, Block Public Access sigue activo; si la URL prefirmada da error de firma en AWS real, comprueba que no usas credenciales temporales vencidas.

**Para ir más allá:** [Guía de S3](https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html) · [Versionado](https://docs.aws.amazon.com/AmazonS3/latest/userguide/Versioning.html) · [URL prefirmadas](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html) · [Referencia de `aws s3`](https://docs.aws.amazon.com/cli/latest/reference/s3/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: cl1-s3
pregunta: ¿Qué es S3?
opciones:
- Una base de datos relacional
- [x] Almacenamiento de objetos (archivos) en buckets, escalable y durable
- Un servidor de aplicaciones
- Una cola
pista: Objetos (archivos) en "cubetas".
paso: S3 no es una BD ni un disco de servidor.
paso: Guarda objetos (archivos) en buckets con alta durabilidad.
```

```practica
id: cl1-bucket
pregunta: Por seguridad, un bucket de S3 debe ser por defecto...
opciones:
- Público para todos
- [x] Privado; se expone solo lo estrictamente necesario
- Sin cifrado
- Accesible por FTP
pista: Muchas filtraciones vienen de buckets públicos por error.
paso: Un bucket público expone los archivos a cualquiera.
paso: Lo seguro es privado por defecto y abrir solo lo justo.
```
