# Módulo 6: Secrets Manager y SSM: secretos y configuración

**Objetivo:** aprender a **sacar las contraseñas y la configuración de tu código**: guardar secretos en **Secrets Manager** (con versiones y borrado recuperable), guardar configuración en **SSM Parameter Store** (jerarquías y valores cifrados), y leerlos desde un programa sin dejar nada escrito en el repositorio.

Necesitas Docker, la AWS CLI v2 y `jq` (capítulo 0 y módulo 4). El «Punto de partida» levanta Floci desde cero, así que puedes empezar este módulo sin haber hecho otro. Trabajas en `~/labs/cloud/aurora/secretos`. Cada salida es la que dio Floci 2.7.0 con la AWS CLI al ejecutar el ejemplo.

**Vienes de:** [Módulo 5: IAM, STS y KMS: identidad, permisos y cifrado](/curso/cloud/5).

**Sigues con:** [Módulo 7: Lambda: funciones sin servidores](/curso/cloud/7).

## Punto de partida

Crea la carpeta de trabajo, el archivo de Compose de Floci y las cuatro variables de la AWS CLI. Si ya tienes Floci corriendo, el bloque no hace daño: Compose lo deja como está.

`secretos/docker-compose.yml`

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
cd ~/labs/cloud/aurora/secretos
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

### Tema 1: Secrets Manager: guardar y leer un secreto · Básico · 45 min

#### Explicación

Una aplicación necesita **secretos**: la contraseña de la base de datos, la clave de una API de pagos. El error más común (y más caro) es **escribirlos en el código** o en un archivo `.env` que acaba en el repositorio: cualquiera con acceso al código tiene la contraseña, y cambiarla obliga a volver a publicar la aplicación.

**Secrets Manager** es el servicio hecho para esto: guarda el secreto **cifrado** (con KMS, módulo 5), controla con IAM quién puede leerlo, y lo entrega a quien tenga permiso cuando lo pide. Tu código guarda solo **el nombre** del secreto, nunca su valor.

- Un **secreto** tiene un **nombre** (`tienda/db`; las barras sirven para agrupar) y un **valor** de texto. Lo más cómodo es guardar un **JSON** con varios campos (usuario y clave juntos).
- Cada secreto tiene un **ARN** único y puede tener descripción y etiquetas.

#### Ejemplos

```animacion
fl06-secretos
```

![Captura real: se crea el secreto tienda/db con un JSON, se lee completo y se extrae el campo usuario con jq](./figures/m06-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Secreto | Guarda el valor cifrado, fuera del código | La contraseña vive en el repositorio |
| Nombre jerárquico | Agrupa secretos (`tienda/db`, `tienda/api`) | Cientos de secretos sin orden |
| JSON dentro del secreto | Reúne varios campos relacionados | Un secreto por cada dato suelto |
| `get-secret-value` | Entrega el valor a quien tiene permiso | Tu programa no puede usar el secreto |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Crear un secreto**

```bash
aws secretsmanager create-secret --name tienda/db --description "Acceso a la base de datos de la tienda" --secret-string '{"usuario":"app","clave":"s3cr3to"}' --query Name --output text
aws secretsmanager list-secrets --query 'SecretList[].Name' --output text
```

```salida
tienda/db
tienda/db
```

**Ejemplo 2 · Leer el secreto**

```bash
aws secretsmanager get-secret-value --secret-id tienda/db --query '[SecretString,VersionStages[0]]' --output text
```

```salida
{"usuario":"app","clave":"s3cr3to"}	AWSCURRENT
```

Devuelve el texto guardado y su **etapa**: `AWSCURRENT` marca la versión vigente (tema 2).

**Ejemplo 3 · Extraer un campo**

Un programa casi nunca quiere el JSON entero, sino un campo. `jq -r` lo saca sin comillas:

```bash
aws secretsmanager get-secret-value --secret-id tienda/db --query SecretString --output text | jq -r .usuario
aws secretsmanager get-secret-value --secret-id tienda/db --query SecretString --output text | jq -r .clave
```

```salida
app
s3cr3to
```

**Ejemplo 4 · Descripción y etiquetas**

```bash
aws secretsmanager tag-resource --secret-id tienda/db --tags Key=entorno,Value=dev
aws secretsmanager describe-secret --secret-id tienda/db --query '[Name,Description,Tags[0].Key,Tags[0].Value]' --output text
```

```salida
tienda/db	Acceso a la base de datos de la tienda	entorno	dev
```

`describe-secret` muestra los **datos sobre** el secreto (nombre, descripción, etiquetas) **sin** revelar su valor. Es el comando para listar y documentar sin exponer nada.

#### Comprueba que funciona

1. Crea un secreto `tienda/api` con un JSON de dos campos (`proveedor` y `token`).
2. Lee solo el campo `token` con `jq`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si creas un secreto con un nombre que ya existe. Secrets Manager responde `ResourceExistsException`. Para cambiar el valor de uno existente no se «crea» de nuevo: se agrega una versión (tema 2).

**Si no ves eso:** si `get-secret-value` dice `ResourceNotFoundException`, el nombre no coincide (revisa con `list-secrets`); si `jq` dice `parse error`, el valor guardado no era un JSON válido (revisa las comillas simples exteriores y las dobles interiores).

### Tema 2: Versiones y borrado recuperable · Intermedio · 50 min

#### Explicación

Un secreto cambia: se rota una contraseña, se renueva un token. Secrets Manager no pisa el valor viejo: guarda **versiones** y las marca con **etapas** (*staging labels*):

- **`AWSCURRENT`**: la versión vigente. Es la que devuelve `get-secret-value` por defecto.
- **`AWSPREVIOUS`**: la inmediatamente anterior. Sirve para **volver atrás** si la nueva contraseña falla.

`put-secret-value` agrega una versión nueva y mueve las etiquetas: la nueva pasa a `AWSCURRENT` y la anterior a `AWSPREVIOUS`.

Otra protección: **borrar un secreto no lo elimina de inmediato**. `delete-secret` lo marca para borrado y lo deja **recuperable** durante una **ventana de recuperación** (de 7 a 30 días). Mientras tanto no se puede leer, pero `restore-secret` lo devuelve. Solo con `--force-delete-without-recovery` se borra al instante, sin vuelta atrás.

#### Ejemplos

```animacion
fl06-versiones
```

![Captura real: put-secret-value crea una versión nueva, la anterior queda como AWSPREVIOUS y se recupera con version-stage](./figures/m06-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Versiones | Conservan los valores anteriores | Un error al cambiar la clave no tiene vuelta atrás |
| `AWSCURRENT` / `AWSPREVIOUS` | Señalan la vigente y la anterior | Habría que llevar tú la cuenta de cuál es cuál |
| Ventana de recuperación | Da tiempo a arrepentirse de un borrado | Un borrado accidental es definitivo |
| `force-delete` | Borrado inmediato y sin vuelta atrás | Los secretos viejos ocuparían el nombre 7 días |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Cambiar el valor (nueva versión)**

```bash
aws secretsmanager put-secret-value --secret-id tienda/db --secret-string '{"usuario":"app","clave":"nueva-clave"}' --query VersionStages --output text
aws secretsmanager get-secret-value --secret-id tienda/db --query SecretString --output text
```

```salida
AWSCURRENT
{"usuario":"app","clave":"nueva-clave"}
```

**Ejemplo 2 · Ver las versiones y recuperar la anterior**

```bash
aws secretsmanager list-secret-version-ids --secret-id tienda/db --include-deprecated --query 'Versions[].VersionStages[]' --output text | tr '\t' '\n' | sort
aws secretsmanager get-secret-value --secret-id tienda/db --version-stage AWSPREVIOUS --query SecretString --output text
```

```salida
AWSCURRENT
AWSPREVIOUS
{"usuario":"app","clave":"s3cr3to"}
```

Hay dos versiones: la vigente y la anterior. Pidiendo la etapa `AWSPREVIOUS` recuperas la clave vieja: si la nueva falla en producción, puedes volver a ella.

**Ejemplo 3 · Borrar con ventana de recuperación**

```bash
aws secretsmanager delete-secret --secret-id tienda/db --recovery-window-in-days 7 --query Name --output text
aws secretsmanager get-secret-value --secret-id tienda/db 2>&1 | grep -o "marked for deletion"
aws secretsmanager restore-secret --secret-id tienda/db --query Name --output text
aws secretsmanager get-secret-value --secret-id tienda/db --query 'length(SecretString)>`0`' --output text
```

```salida
tienda/db
marked for deletion
tienda/db
True
```

Tras `delete-secret`, el secreto «está marcado para borrado» y no se puede leer; `restore-secret` lo deja como estaba. Esa red de seguridad existe porque un secreto borrado por error puede tumbar una aplicación entera.

**Ejemplo 4 · Borrar de verdad**

```bash
aws secretsmanager delete-secret --secret-id tienda/db --force-delete-without-recovery --query Name --output text
aws secretsmanager get-secret-value --secret-id tienda/db 2>&1 | grep -o ResourceNotFoundException
```

```salida
tienda/db
ResourceNotFoundException
```

Con `--force-delete-without-recovery` desaparece al instante y no hay `restore`. Úsalo solo en laboratorios o cuando estés seguro.

#### Comprueba que funciona

1. Crea un secreto, cámbialo dos veces con `put-secret-value` y comprueba con `list-secret-version-ids` cuántas versiones quedan.
2. Lee el valor con `--version-stage AWSPREVIOUS` y comprueba que es el del cambio anterior.
3. **Rompe y comprueba · 2 min:** predice qué pasa si intentas leer un secreto que está en ventana de recuperación. Responde con un error que dice que el secreto está marcado para borrado. Compruébalo y luego recupéralo con `restore-secret`.

**Si no ves eso:** si `restore-secret` no encuentra el secreto, quizá lo borraste con `--force-delete-without-recovery` (irrecuperable); si `put-secret-value` dice `ResourceNotFoundException`, el secreto no existe: créalo primero con `create-secret`.

### Tema 3: SSM Parameter Store: configuración jerárquica · Intermedio · 50 min

#### Explicación

No todo lo que sale del código es secreto. La **configuración** (la URL de una API, un límite de tiempo, el nombre de un bucket) también cambia según el entorno: en desarrollo apunta a un sitio y en producción a otro. **SSM Parameter Store** (parte de *Systems Manager*) guarda esos valores como **parámetros** con nombre.

Su gran idea es la **jerarquía**: los nombres son rutas como `/tienda/dev/url` y `/tienda/prod/url`. Puedes leer **todo lo de un entorno de una vez** pidiendo el prefijo `/tienda/dev`. Cambiar de entorno es cambiar de prefijo, sin tocar el código.

Tres tipos de parámetro:

- **`String`**: texto normal.
- **`StringList`**: varios valores separados por coma.
- **`SecureString`**: texto **cifrado con KMS**. Se guarda ilegible y solo se devuelve en claro si lo pides con `--with-decryption` y tienes permiso.

¿Cuál usar, Secrets Manager o Parameter Store? Para **secretos que se rotan** y necesitan versiones y borrado recuperable, Secrets Manager. Para **configuración** o secretos simples, Parameter Store: es más sencillo y su capa estándar es gratuita.

#### Ejemplos

```animacion
fl06-parametros
```

![Captura real: tres parámetros jerárquicos, lectura por ruta y un SecureString que solo se lee en claro con with-decryption](./figures/m06-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Nombre jerárquico | Agrupa por aplicación y entorno | Una lista plana imposible de mantener |
| `get-parameters-by-path` | Lee un grupo entero en una llamada | Una llamada por cada parámetro |
| `SecureString` | Cifra los valores sensibles | La contraseña se guarda en texto plano |
| `--with-decryption` | Pide el valor en claro (con permiso) | Recibes el texto cifrado |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Guardar y leer un parámetro**

```bash
aws ssm put-parameter --name /tienda/dev/url --value http://api.dev --type String --query Version --output text
aws ssm get-parameter --name /tienda/dev/url --query 'Parameter.[Value,Type,Version]' --output text
```

```salida
1
http://api.dev	String	1
```

`put-parameter` devuelve el número de versión (empieza en 1).

**Ejemplo 2 · Varios parámetros y lectura por ruta**

```bash
aws ssm put-parameter --name /tienda/dev/timeout --value 30 --type String --query Version --output text
aws ssm put-parameter --name /tienda/prod/url --value https://api.prod --type String --query Version --output text
aws ssm get-parameters-by-path --path /tienda/dev --query 'Parameters[].Name' --output text | tr '\t' '\n' | sort
aws ssm get-parameters-by-path --path /tienda --recursive --query 'length(Parameters)' --output text
```

```salida
1
1
/tienda/dev/timeout
/tienda/dev/url
3
```

`--path /tienda/dev` devuelve solo los del entorno de desarrollo. `--path /tienda --recursive` baja por todos los niveles y encuentra los 3.

**Ejemplo 3 · Un valor cifrado**

```bash
aws ssm put-parameter --name /tienda/dev/clave --value hunter2 --type SecureString --query Version --output text
aws ssm get-parameter --name /tienda/dev/clave --query 'Parameter.[Value!=`hunter2`,Type]' --output text
aws ssm get-parameter --name /tienda/dev/clave --with-decryption --query Parameter.Value --output text
```

```salida
1
True	SecureString
hunter2
```

Sin `--with-decryption`, el valor que recibes **no** es `hunter2` (es el texto cifrado: `True` dice «es distinto»). Con la opción, y con permiso, lo ves en claro.

**Ejemplo 4 · Parámetros que no existen**

```bash
aws ssm get-parameter --name /nada 2>&1 | grep -o ParameterNotFound
aws ssm get-parameters --names /tienda/dev/url /nada --query '[Parameters[].Name,InvalidParameters]' --output text
```

```salida
ParameterNotFound
/tienda/dev/url
/nada
```

`get-parameter` falla con `ParameterNotFound`; `get-parameters` (en plural) no falla: devuelve los que existen y lista aparte los `InvalidParameters`.

#### Comprueba que funciona

1. Guarda `/miapp/dev/db_host` y `/miapp/prod/db_host` con valores distintos.
2. Lee solo los del entorno `dev` con `get-parameters-by-path`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si guardas otra vez un parámetro que ya existe sin `--overwrite`. SSM responde `ParameterAlreadyExists`. Con `--overwrite` sí lo actualiza (tema 4).

**Si no ves eso:** si `get-parameters-by-path` no devuelve nada, el prefijo debe empezar con `/` y coincidir con el nivel exacto (sin `--recursive` solo ve un nivel); si `get-parameter` de un `SecureString` devuelve algo ilegible, falta `--with-decryption`.

### Tema 4: Usarlos desde un programa y versionar la configuración · Experto · 50 min

#### Explicación

Todo lo anterior culmina en esto: una aplicación que **arranca sin ningún secreto en su código ni en su entorno**. El patrón:

1. El repositorio solo contiene **nombres** (`/web/dev`, `web/db`), nunca valores.
2. Al arrancar, la aplicación pide a SSM su configuración y a Secrets Manager sus secretos, usando el permiso de su rol (módulo 5).
3. Cambiar una contraseña o una URL es cambiar el valor en la nube: la aplicación lo toma al reiniciar, sin volver a publicar.

Los parámetros de SSM también guardan **historial de versiones**: cada `--overwrite` crea una versión nueva y puedes leer una anterior con el sufijo `:N` (`/web/dev/url:1`).

Este tema construye un **script de arranque** que ensambla la configuración desde la nube e imprime lo que usaría la aplicación.

#### Ejemplos

```animacion
fl06-aplicacion
```

![Captura real: el script arranque.sh lee la URL y el timeout de SSM y el usuario del secreto, sin ningún valor escrito en el script](./figures/m06-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Nombres en el código, valores en la nube | El repositorio no filtra nada | Un `git push` publica la contraseña |
| Lectura al arrancar | La configuración puede cambiar sin recompilar | Cada cambio exige publicar de nuevo |
| `--overwrite` y versiones | Historial y vuelta atrás de la configuración | Un valor mal puesto no se puede recuperar |
| Permiso del rol | Solo quien debe, lee | Cualquiera con el código lee los secretos |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Dejar listo el entorno**

Dejamos un secreto y dos parámetros para una aplicación nueva, `web` (nombres distintos a los de los temas anteriores, para que este tema funcione solo):

```bash
aws secretsmanager create-secret --name web/db --secret-string '{"usuario":"app","clave":"s3cr3to"}' --query Name --output text
aws ssm put-parameter --name /web/dev/url --value http://api.dev --type String --query Version --output text
aws ssm put-parameter --name /web/dev/timeout --value 30 --type String --query Version --output text
```

```salida
web/db
1
1
```

**Ejemplo 2 · Un script de arranque sin secretos**

El script recibe solo el nombre del entorno y arma la configuración:

`secretos/arranque.sh`

```bash
#!/bin/bash
# Uso: bash arranque.sh dev
set -e   # si algo falla, el script se detiene en vez de seguir con valores vacios
entorno=$1
url=$(aws ssm get-parameter --name /web/$entorno/url --query Parameter.Value --output text)
timeout=$(aws ssm get-parameter --name /web/$entorno/timeout --query Parameter.Value --output text)
usuario=$(aws secretsmanager get-secret-value --secret-id web/db --query SecretString --output text | jq -r .usuario)
echo "La aplicacion usara: url=$url timeout=${timeout}s usuario=$usuario"
```

```bash
bash arranque.sh dev
```

```salida
La aplicacion usara: url=http://api.dev timeout=30s usuario=app
```

Fíjate que el script **no contiene** ninguna URL ni usuario: solo rutas y nombres. Se puede publicar en el repositorio sin riesgo.

**Ejemplo 3 · Cambiar la configuración sin tocar el código**

```bash
aws ssm put-parameter --name /web/dev/timeout --value 60 --type String --overwrite --query Version --output text
bash arranque.sh dev
```

```salida
2
La aplicacion usara: url=http://api.dev timeout=60s usuario=app
```

El mismo script, sin cambiar una letra, usa el nuevo valor. Así se cambia la configuración en producción sin volver a publicar.

**Ejemplo 4 · Historial y vuelta atrás**

```bash
aws ssm get-parameter-history --name /web/dev/timeout --query 'Parameters[].[Version,Value]' --output text
aws ssm get-parameter --name /web/dev/timeout:1 --query Parameter.Value --output text
```

```salida
1	30
2	60
30
```

El historial guarda cada versión. Con `nombre:1` lees el valor original: si el cambio a 60 causó problemas, sabes a qué volver.

#### Comprueba que funciona

1. Escribe tu propio `arranque.sh` que lea un parámetro y un campo de un secreto.
2. Cambia el parámetro con `--overwrite` y comprueba que el script usa el nuevo valor sin editarlo.
3. **Rompe y comprueba · 2 min:** predice qué hace el script si el entorno no existe (`bash arranque.sh qa`). Se detiene al leer `/web/qa/url` con `ParameterNotFound`, gracias a la línea `set -e` del script. Un buen arranque debe fallar **pronto y claro** si falta configuración, en lugar de continuar con valores vacíos.

**Si no ves eso:** si el script imprime `url=` vacío, la ruta del parámetro no coincide (revisa con `get-parameters-by-path`); si `jq` falla, el secreto no es un JSON o el campo no existe; si el script dice `command not found`, ejecútalo con `bash arranque.sh` (no con `./arranque.sh`) o dale permiso con `chmod +x`.

**Para ir más allá:** [Guía de Secrets Manager](https://docs.aws.amazon.com/secretsmanager/latest/userguide/intro.html) · [Versiones de un secreto](https://docs.aws.amazon.com/secretsmanager/latest/userguide/getting-started.html) · [Guía de Parameter Store](https://docs.aws.amazon.com/systems-manager/latest/userguide/systems-manager-parameter-store.html) · [Secrets Manager frente a Parameter Store](https://docs.aws.amazon.com/systems-manager/latest/userguide/integration-ps-secretsmanager.html)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: cl6-secrets
pregunta: ¿Dónde se guardan contraseñas y llaves de API en AWS, en vez de en el código?
opciones:
- En un archivo .txt en S3
- [x] En Secrets Manager (o SSM Parameter Store), con acceso controlado por IAM
- En variables del código
- En un comentario
pista: Un servicio dedicado a secretos.
paso: Un secreto en el código se filtra en el repositorio.
paso: Secrets Manager lo guarda cifrado y controla el acceso con IAM.
```

```practica
id: cl6-rotacion
pregunta: Una ventaja de Secrets Manager es la...
opciones:
- Compilación
- [x] Rotación automática de secretos sin cambiar el código
- Reducción de latencia
- Copia de seguridad del código
pista: Cambiar el secreto cada cierto tiempo, solo.
paso: Rotar secretos a mano es tedioso y se olvida.
paso: Secrets Manager puede rotarlos automáticamente.
```
