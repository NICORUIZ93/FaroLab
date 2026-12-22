# Módulo 0: La nube en tu computador: Floci, AWS CLI y tu primer servicio

**Objetivo:** entender qué es la nube y qué problema resuelve **Floci** (un emulador gratuito de AWS que corre en tu computador), levantarlo con Docker, hablarle con la AWS CLI usando credenciales de mentira, y dejarlo configurado para que tus datos sobrevivan a un reinicio. Es el punto de partida del curso: todo lo demás usa este laboratorio.

No necesitas cuenta de AWS, tarjeta de crédito ni conocimientos previos de nube. Necesitas **Docker** (Docker Desktop en Windows y macOS, Docker Engine en Linux) y una terminal. Trabajas en `~/labs/cloud/aurora`; todos los archivos están completos aquí. Cada salida es la que dio Floci 2.7.0 con la AWS CLI al ejecutar el ejemplo.

**Sigues con:** [Módulo 1: S3: guardar archivos en la nube](/curso/cloud/1).

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#term)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este curso se trabaja en la **terminal** con sus comandos; los archivos de configuración (`.yaml`, `.json`) se editan en VS Code. Lo que debes instalar está más abajo en este módulo.

## Aprende construyendo

### Tema 1: Qué es la nube y qué es Floci · Básico · 35 min

#### Explicación

**La nube** es alquilar computación por internet en lugar de comprar servidores: pides una base de datos, un disco o una cola de mensajes con una llamada a una **API** (una dirección web a la que le mandas órdenes) y la tienes en segundos. **AWS** (Amazon Web Services) es el proveedor más grande. Sus piezas se llaman **servicios**: S3 guarda archivos, DynamoDB guarda registros, SQS guarda mensajes en fila, Lambda ejecuta funciones, y así hasta más de doscientos.

Practicar en la nube real tiene dos problemas: **cuesta dinero** (un olvido cobra al final del mes) y **necesita conexión y una cuenta**. **Floci** resuelve ambos: es un programa que **imita la API de AWS** en tu computador. Tus comandos y tu código le hablan igual que a AWS, pero todo ocurre en tu máquina, gratis y sin cuenta.

Tres ideas que sostienen todo el curso:

1. **Endpoint**: la dirección a la que se envían las órdenes. AWS real usa `https://s3.us-east-1.amazonaws.com`; Floci usa `http://localhost:4566`, **una sola puerta para todos los servicios**.
2. **Credenciales**: AWS exige una *access key* y una *secret key* para saber quién eres. Floci no valida contraseñas: acepta cualquier valor, y por convención usamos `test`.
3. **Emulador, no copia exacta**: Floci imita lo que importa para aprender y probar (las llamadas, las respuestas, los errores). No reproduce el rendimiento ni la seguridad de AWS real; en los módulos avanzados te digo dónde termina el parecido.

Floci es de código abierto (licencia MIT), arranca en milisegundos y funciona con las mismas herramientas de AWS: la CLI, los SDK de cualquier lenguaje, Terraform y CloudFormation. Lo que aprendas aquí lo reutilizas tal cual contra AWS real cambiando solo el endpoint y las credenciales.

#### Ejemplos

```animacion
fl00-primer-servicio
```

![Captura real: docker run levanta Floci y el endpoint de salud responde UP con la lista de servicios](./figures/m00-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Docker | Empaqueta Floci con todo lo que necesita, igual en cualquier sistema | Tendrías que instalar y configurar Floci a mano en cada máquina |
| Puerto `4566` | La puerta única por la que entran todas las llamadas | Tus comandos no encuentran a Floci |
| `/_floci/health` | Una página propia de Floci que dice si está vivo | No sabes si el fallo es tuyo o de Floci |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Levantar Floci**

`docker run` crea un contenedor a partir de la imagen `floci/floci`. La versión se fija (`2.7.0`) para que este curso te funcione igual hoy y dentro de un año.

```bash
mkdir -p ~/labs/cloud/aurora && cd ~/labs/cloud/aurora
docker run -d --name floci -p 4566:4566 floci/floci:2.7.0 > /dev/null
for i in $(seq 30); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
docker ps --filter name=floci --format '{{.Names}} · {{.Image}}'
```

```salida
floci · floci/floci:2.7.0
```

`-d` lo deja corriendo en segundo plano, `--name floci` le pone nombre y `-p 4566:4566` conecta el puerto 4566 de tu computador con el del contenedor. El `for` espera hasta que Floci responda (tarda menos de un segundo, pero la primera vez Docker puede descargar la imagen antes).

**Ejemplo 2 · Preguntarle si está vivo**

```bash
curl -s localhost:4566/_floci/health | python3 -c "import json, sys; d = json.load(sys.stdin); print('estado:', d['status'], '· versión:', d['version'], '· servicios:', len(d['services']))"
curl -s localhost:4566/_floci/health | python3 -c "import json, sys; s = json.load(sys.stdin)['services']; print({k: s[k] for k in ('s3', 'sqs', 'dynamodb', 'lambda')})"
```

```salida
estado: UP · versión: 2.7.0 · servicios: 139
{'s3': 'running', 'sqs': 'running', 'dynamodb': 'running', 'lambda': 'running'}
```

La respuesta es un **JSON** (datos con formato `clave: valor`): el estado general, la versión y el estado de cada servicio emulado. Floci 2.7.0 trae más de cien; en este curso usas los más importantes.

**Ejemplo 3 · Qué hay dentro del contenedor**

```bash
docker logs floci 2>&1 | grep -E "Emulator Ready" | sed -E 's/^[0-9-]+ [0-9:,]+ //'
```

```salida
INFO  [io.flo.aws.lif.EmulatorLifecycle] === AWS Local Emulator Ready ===
```

Los **logs** son el diario de Floci: cada llamada que recibe queda anotada. Cuando algo falle en los próximos módulos, `docker logs floci` es lo primero que se mira.

```bash
docker rm -f floci > /dev/null
```

#### Comprueba que funciona

1. Ejecuta `curl -s localhost:4566/_floci/health` y confirma que aparece `"status":"UP"`.
2. Ejecuta `docker logs floci` y encuentra la línea que dice que el emulador está listo.
3. **Rompe y comprueba · 2 min:** predice qué hace `docker run` si lo repites con el contenedor ya creado. Ejecútalo y lee el error: Docker no permite dos contenedores con el nombre `floci`. Bórralo con `docker rm -f floci` y vuelve a crearlo.

**Si no ves eso:** si `curl` no conecta, mira `docker ps`: si `floci` no aparece, el contenedor se cayó (`docker logs floci` dice por qué); si dice *port is already allocated*, otro programa usa el 4566 (cámbialo con `-p 4567:4566` y usa ese puerto en todo el curso).

### Tema 2: La AWS CLI y las credenciales de mentira · Básico · 40 min

#### Explicación

La **AWS CLI** (*Command Line Interface*) es el programa `aws`: convierte un comando de texto en una llamada a la API. Un comando tiene siempre la forma:

```text
aws <servicio> <operación> --opción valor
```

Por ejemplo `aws s3 mb s3://tienda` es «servicio S3, operación *make bucket*, nombre `tienda`». Para que sepa **a dónde** y **como quién** llamar, la CLI lee cuatro variables de entorno (valores que el programa consulta al arrancar):

| Variable | Qué dice | Valor en este curso |
|---|---|---|
| `AWS_ENDPOINT_URL` | A qué servidor hablar | `http://localhost:4566` |
| `AWS_DEFAULT_REGION` | En qué región trabajar | `us-east-1` |
| `AWS_ACCESS_KEY_ID` | Quién soy (el «usuario») | `test` |
| `AWS_SECRET_ACCESS_KEY` | La «contraseña» | `test` |

Una **región** es un grupo de centros de datos en una zona del mundo (`us-east-1` es Virginia). Los recursos viven en una región: un bucket creado en `us-east-1` no aparece al mirar `eu-west-1`.

Sin `AWS_ENDPOINT_URL`, la CLI apunta a **AWS real**. Esa variable es la que te protege: con ella puesta, es imposible gastar dinero por error.

Instalación de la AWS CLI (versión 2) y de las herramientas del curso:

```text
Windows (PowerShell):  winget install -e --id Amazon.AWSCLI
macOS (Terminal):      brew install awscli
Linux (Ubuntu):        sudo snap install aws-cli --classic
Comprobar:             aws --version
```

Si la terminal dice «comando no encontrado», cierra y abre una terminal nueva: el `PATH` (la lista de carpetas donde se buscan programas) se lee al abrirla.

#### Ejemplos

```animacion
fl00-credenciales
```

![Captura real: sts get-caller-identity responde con la cuenta 000000000000 y el usuario root de Floci](./figures/m00-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `AWS_ENDPOINT_URL` | Desvía todos los comandos a Floci | La CLI llama a AWS real y falla por credenciales falsas |
| `AWS_DEFAULT_REGION` | Los recursos viven en una región | La CLI pide que indiques una región |
| `test` / `test` | La CLI exige credenciales para firmar la llamada | La CLI se queja de que no encuentra credenciales |

**Ejemplo 1 · Preparar tu terminal**

```bash
docker run -d --name floci -p 4566:4566 floci/floci:2.7.0 > /dev/null
for i in $(seq 30); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
export AWS_ENDPOINT_URL=http://localhost:4566
export AWS_DEFAULT_REGION=us-east-1
export AWS_ACCESS_KEY_ID=test
export AWS_SECRET_ACCESS_KEY=test
env | grep -E "^AWS_(ENDPOINT_URL|DEFAULT_REGION|ACCESS_KEY_ID)=" | sort
```

```salida
AWS_ACCESS_KEY_ID=test
AWS_DEFAULT_REGION=us-east-1
AWS_ENDPOINT_URL=http://localhost:4566
```

`export` deja la variable disponible para los programas que lances después, **solo en esa terminal**: si abres otra, repite los `export` (o ponlos en `~/.zshrc` / `~/.bashrc`). Ocultamos `SECRET` por costumbre: en AWS real esa clave jamás se muestra ni se sube a un repositorio.

**Ejemplo 2 · Tu primera llamada: ¿quién soy?**

`sts get-caller-identity` es la pregunta más básica de AWS: «¿con qué identidad me estás viendo?».

```bash
aws sts get-caller-identity
```

```salida
{
    "UserId": "000000000000",
    "Account": "000000000000",
    "Arn": "arn:aws:iam::000000000000:root"
}
```

Tres datos: `Account` (el número de cuenta, 12 dígitos), `UserId` y `Arn` (*Amazon Resource Name*: el nombre único de cualquier recurso, con la forma `arn:aws:servicio:región:cuenta:recurso`). Floci te hace pasar por el usuario `root` de la cuenta `000000000000`.

**Ejemplo 3 · Elegir tu número de cuenta**

Si la *access key* tiene exactamente 12 dígitos, Floci la usa como número de cuenta. Sirve para simular **varias cuentas** en la misma máquina:

```bash
aws sts get-caller-identity --query Account --output text
AWS_ACCESS_KEY_ID=123456789012 aws sts get-caller-identity --query Account --output text
AWS_ACCESS_KEY_ID=210987654321 aws sts get-caller-identity --query Account --output text
```

```salida
000000000000
123456789012
210987654321
```

`--query` filtra la respuesta con una expresión (JMESPath) y `--output text` quita el formato JSON. Poner una variable **antes** del comando (`VARIABLE=valor comando`) la cambia solo para esa línea.

**Ejemplo 4 · Una llamada de verdad: crear y listar**

```bash
aws s3 mb s3://hola-floci
aws s3 ls
aws s3api create-bucket --bucket otra-region --region eu-west-1 --create-bucket-configuration LocationConstraint=eu-west-1 > /dev/null
aws s3api get-bucket-location --bucket otra-region --query LocationConstraint --output text
```

```salida
make_bucket: hola-floci
2026-12-15 16:09:52 hola-floci
eu-west-1
```

Un **bucket** es una carpeta de primer nivel de S3 (módulo 1). Aquí solo importa ver que la CLI y Floci se entienden: creaste dos buckets, el segundo en otra región.

```bash
docker rm -f floci > /dev/null
```

#### Comprueba que funciona

1. Con Floci levantado y las cuatro variables puestas, `aws sts get-caller-identity` muestra la cuenta `000000000000`.
2. Abre una terminal nueva (sin los `export`) y ejecuta el mismo comando: verás que falla. Entiende por qué: las variables viven en la terminal donde las pusiste.
3. **Rompe y comprueba · 2 min:** predice qué pasa si cambias `AWS_ENDPOINT_URL` a `http://localhost:4999` (un puerto donde no hay nada). Ejecuta `aws s3 ls` y lee el error: la CLI dice `Could not connect to the endpoint URL`. Arréglalo devolviendo el puerto 4566.

**Si no ves eso:** si la CLI dice `Unable to locate credentials`, falta `AWS_ACCESS_KEY_ID` o `AWS_SECRET_ACCESS_KEY`; si dice `You must specify a region`, falta `AWS_DEFAULT_REGION`.

### Tema 3: Docker Compose y datos que sobreviven · Intermedio · 40 min

#### Explicación

Un `docker run` largo es difícil de recordar y de compartir. **Docker Compose** guarda la configuración en un archivo `docker-compose.yml` y la levanta con `docker compose up -d`. Es la forma estándar de dejar Floci listo.

Hay un detalle que decide si pierdes tu trabajo: **dónde guarda Floci los datos**. Se controla con `FLOCI_STORAGE_MODE`:

| Modo | Qué hace | Cuándo usarlo |
|---|---|---|
| `memory` (por defecto) | Todo en la memoria RAM: al reiniciar Floci, desaparece | Pruebas automáticas y ejercicios rápidos |
| `persistent` | Escribe en disco, en `/app/data` dentro del contenedor | Tu laboratorio de estudio |

En modo `persistent` el disco del contenedor se borra con el contenedor, así que además se monta una carpeta de tu computador (un **volumen**, `./data:/app/data`): lo que Floci escribe queda en tu carpeta `data`.

Floci también necesita hablar con Docker para los servicios que **ejecutan programas de verdad** (Lambda, bases de datos RDS, cachés): arranca un contenedor por cada uno. Para eso se le monta el *socket* de Docker, `/var/run/docker.sock`, el archivo por el que Docker recibe órdenes. Sin él, S3, SQS o DynamoDB funcionan igual, pero Lambda o RDS no.

#### Ejemplos

```animacion
fl00-compose
```

![Captura real: tras docker compose restart el bucket creado antes sigue en la lista](./figures/m00-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `FLOCI_STORAGE_MODE: persistent` | Guarda los datos en disco | Cada reinicio deja el laboratorio vacío |
| `./data:/app/data` | Conserva esos datos fuera del contenedor | Borrar el contenedor borra los datos |
| `/var/run/docker.sock` | Deja que Floci lance contenedores | Lambda, RDS y ElastiCache fallan |

**Ejemplo 1 · El archivo de Compose**

`docker-compose.yml`

```yaml
services:
  floci:
    image: floci/floci:2.7.0
    container_name: floci
    ports:
      - "4566:4566"                              # la puerta única de todos los servicios
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock   # para Lambda, RDS, ElastiCache…
      - ./data:/app/data                         # tus datos quedan en ./data
    environment:
      FLOCI_STORAGE_MODE: persistent
```

```bash
docker compose up -d 2>&1 | grep -E "Started|Running"
for i in $(seq 30); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
export AWS_ENDPOINT_URL=http://localhost:4566 AWS_DEFAULT_REGION=us-east-1 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test
docker compose ps --format '{{.Name}} · {{.Service}} · {{.State}}'
```

```salida
 Container floci Started 
floci · floci · running
```

**Ejemplo 2 · Crear datos y reiniciar**

```bash
aws s3 mb s3://tienda-aurora
echo "hola desde la nube local" > saludo.txt
aws s3 cp saludo.txt s3://tienda-aurora/saludo.txt --no-progress
docker compose restart 2>&1 | grep -c Started
for i in $(seq 30); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
aws s3 ls
aws s3 ls s3://tienda-aurora/
```

```salida
make_bucket: tienda-aurora
upload: ./saludo.txt to s3://tienda-aurora/saludo.txt
1
2026-12-15 16:09:56 tienda-aurora
2026-12-15 16:09:56         25 saludo.txt
```

Tras el reinicio, el bucket y el archivo siguen ahí: están en la carpeta `data` de tu computador.

**Ejemplo 3 · La prueba contraria: modo memoria**

```bash
docker run -d --name floci-memoria -p 4577:4566 floci/floci:2.7.0 > /dev/null
for i in $(seq 30); do curl -sf localhost:4577/_floci/health > /dev/null && break; sleep 1; done
aws --endpoint-url http://localhost:4577 s3 mb s3://efimero
docker restart floci-memoria > /dev/null
for i in $(seq 30); do curl -sf localhost:4577/_floci/health > /dev/null && break; sleep 1; done
echo "buckets tras reiniciar: $(aws --endpoint-url http://localhost:4577 s3 ls | wc -l)"
docker rm -f floci-memoria > /dev/null
```

```salida
make_bucket: efimero
buckets tras reiniciar: 0
```

Sin volumen ni modo persistente, el reinicio lo borra todo. Es útil en pruebas automáticas (cada prueba empieza limpia) y peligroso si lo olvidas en tu laboratorio.

**Ejemplo 4 · Empezar de cero a propósito**

```bash
docker compose down 2>&1 | grep -c Removed
ls data | head -3
rm -rf data
docker compose up -d 2>&1 | grep -c Started
for i in $(seq 30); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
echo "buckets tras borrar data: $(aws s3 ls | wc -l)"
docker compose down > /dev/null 2>&1; true
```

```salida
2
amazonmq-brokers.json
apigateway-account.json
apigateway-apikeys.json
1
buckets tras borrar data: 0
```

Para «resetear» el laboratorio basta con apagar Floci y borrar la carpeta `data`.

#### Comprueba que funciona

1. Después de `docker compose up -d`, crea un bucket, ejecuta `docker compose restart` y confirma con `aws s3 ls` que sigue ahí.
2. Mira la carpeta `data`: contiene los archivos con los que Floci guarda su estado.
3. **Rompe y comprueba · 2 min:** quita la línea del volumen (`./data:/app/data`) de tu `docker-compose.yml`, haz `docker compose down` y `docker compose up -d` y crea un bucket. Luego `docker compose down` y `up -d` otra vez: el bucket ya no está, porque el disco del contenedor se borró con él. Devuelve la línea.

**Si no ves eso:** si Compose dice `docker.sock: permission denied` en Linux, agrega tu usuario al grupo `docker` (`sudo usermod -aG docker $USER`) y abre una sesión nueva; si en Windows el montaje del socket falla, usa Docker Desktop con WSL 2.

### Tema 4: La consola web, los logs y cómo diagnosticar · Intermedio · 35 min

#### Explicación

Floci trae tres ventanas para ver qué pasa por dentro. Conocerlas te ahorra horas cuando algo falla:

- **Salud** (`/_floci/health`): ¿qué servicios están vivos? Es lo primero que se consulta.
- **Logs** (`docker logs floci`): una línea por cada llamada recibida, con el servicio y la operación. Si tu comando «no hace nada», aquí ves si Floci siquiera lo recibió.
- **Consola web** (`http://localhost:4566/_floci/ui`): una página para ver y manejar recursos con el mouse, parecida a la consola de AWS.

Cuando un comando falla, el método es siempre el mismo y lo repetirás en todo el curso:

1. Lee el **mensaje de error completo** de la CLI: casi siempre nombra el problema (`NoSuchBucket`, `Could not connect`).
2. Mira `docker logs floci --tail 20` para ver qué recibió Floci.
3. Comprueba la **salud** del servicio.

#### Ejemplos

```animacion
fl00-diagnostico
```

![Captura real: los logs de Floci muestran la operación S3 que acaba de hacer la CLI](./figures/m00-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Logs | Muestran lo que Floci recibió de verdad | Adivinas si el fallo está en tu comando o en Floci |
| Consola web | Ver recursos sin escribir comandos | Todo se mira solo por terminal |
| `--debug` de la CLI | Muestra la llamada HTTP exacta | No ves qué envía la CLI |

**Ejemplo 1 · Seguir una llamada hasta los logs**

```bash
docker compose up -d > /dev/null 2>&1
for i in $(seq 30); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
aws s3 mb s3://rastro > /dev/null
docker logs floci --tail 40 2>&1 | grep -iE "rastro" | sed -E 's/^[0-9-]+ [0-9:,]+ //' | cut -c1-120 | head -3
```

```salida
INFO  [io.flo.aws.ser.s3.S3Service] Created bucket: rastro in region: us-east-1
```

Cada vez que la CLI hace algo, Floci lo anota. Así comprobaste que tu comando llegó y qué hizo.

**Ejemplo 2 · Un error y cómo leerlo**

```bash
aws s3 ls s3://no-existe 2>&1 | cut -c1-120
aws s3api head-bucket --bucket no-existe 2>&1 | cut -c1-120
```

```salida

An error occurred (NoSuchBucket) when calling the ListObjectsV2 operation: The specified bucket does not exist

An error occurred (404) when calling the HeadBucket operation: Not Found
```

`NoSuchBucket` es el nombre del error: sirve para buscarlo en la documentación y para que un programa distinga «no existe» de otros fallos. Es el mismo error que daría AWS real.

**Ejemplo 3 · Ver la llamada HTTP**

Debajo de la CLI hay una petición web normal. `--debug` la muestra:

```bash
aws s3 ls --debug 2>&1 | grep -E "Sending http request" | sed -E 's/.*method=([A-Z]+), url=([^,]+),.*/\1 \2/' | head -1
```

```salida
GET http://localhost:4566/
```

La CLI envía un `GET` a `localhost:4566`: es lo que Floci entiende. Por eso mismo funcionan los SDK de cualquier lenguaje.

**Ejemplo 4 · La consola web**

```bash
curl -s -o /dev/null -w "consola web: HTTP %{http_code}\n" localhost:4566/_floci/ui
curl -s localhost:4566/_floci/ui | grep -o "<title>[^<]*</title>"
```

```salida
consola web: HTTP 200
<title>floci-aws: local AWS emulator</title>
```

Abre `http://localhost:4566/_floci/ui` en el navegador para verla: lista tus recursos (el bucket `rastro` aparece en S3). Úsala para mirar; los comandos te enseñan más.

```bash
docker compose down > /dev/null 2>&1; rm -rf data; true
```

#### Comprueba que funciona

1. Crea un bucket con la CLI y encuéntralo en la consola web, en `http://localhost:4566/_floci/ui`.
2. Ejecuta `aws s3 ls s3://no-existe` y localiza en los logs la línea de esa llamada.
3. **Rompe y comprueba · 2 min:** detén Floci con `docker compose stop`, ejecuta `aws s3 ls` y lee el error de conexión. Vuelve con `docker compose start`. Así se ve un Floci caído: el comando falla antes de llegar a ningún servicio.

**Si no ves eso:** si la consola web no carga, comprueba que usas el puerto 4566 y que Floci está arriba; si un servicio aparece como no disponible en `/_floci/health`, mira los logs de arranque.

**Para ir más allá:** [Floci en GitHub](https://github.com/floci-io/floci) · [AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/) · [Qué es AWS](https://aws.amazon.com/what-is-aws/) · [Docker Compose](https://docs.docker.com/compose/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: cl0-cli
pregunta: ¿Qué herramienta ejecuta comandos contra los servicios de AWS desde la terminal?
opciones:
- kubectl
- [x] La AWS CLI (comando aws)
- docker
- git
pista: El comando empieza por aws.
paso: Para automatizar y scriptear se usa la línea de comandos.
paso: La AWS CLI (aws s3 ..., aws dynamodb ...) habla con los servicios.
```

```practica
id: cl0-region
pregunta: ¿Por qué importa elegir una región en AWS?
opciones:
- Por el idioma
- [x] Porque los recursos viven en una región concreta y afecta latencia, costo y normativa
- No importa
- Por el color de la consola
pista: Los datos y servidores están físicamente en algún lugar.
paso: Cada recurso se crea en una región (us-east-1, etc.).
paso: La cercanía al usuario y las leyes de datos dependen de esa región.
```
