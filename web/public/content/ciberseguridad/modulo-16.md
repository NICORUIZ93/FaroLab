# Módulo 16: Seguridad en la nube y en contenedores

**Vienes de:** [Módulo 15: OWASP Top 10 en profundidad](/curso/ciberseguridad/15).

**Sigues con:** [Módulo 17: Respuesta a incidentes, informática forense y Capstone Purple Team](/curso/ciberseguridad/17).

**Objetivo:** auditar una imagen de contenedor, sacar de ella un secreto que alguien creía borrado, construir una versión segura y limitar lo que puede hacer al ejecutarse. Después comprobarás permisos de nube con denegaciones reales.

**Punto de partida:** Docker, `jq` y Python 3, y la carpeta `~/labs/ciberseguridad/aurora-cyber`. No necesitas cuenta de nube ni archivos de otros módulos: todo se crea en la subcarpeta `nube` y la nube es un emulador local.

**Para practicar:** la imagen `aurora-facturas` en dos versiones y una nube local con usuarios y permisos. Las cifras de vulnerabilidades son del 23 de diciembre de 2026; las tuyas serán distintas, porque cada día se publican nuevas.

## Aprende construyendo

### Tema 1: Qué trae tu imagen: escaneo y prioridades · Avanzado · 50 min

#### Explicación

Una imagen de contenedor es tu aplicación más todo lo que venía en la **imagen base**: un sistema operativo pequeño, librerías y herramientas. Si algo de eso tiene un fallo conocido (un **CVE**), tu aplicación lo lleva consigo.

**Para qué sirve:** saber qué estás publicando antes de que lo descubra otro, y decidir qué corregir primero.

**Cómo se hace:** Trivy lista los paquetes de la imagen y los cruza con una base de fallos conocidos. Aquí le entregas la imagen como archivo, con `docker save`. Muchos tutoriales le dan acceso a `/var/run/docker.sock`, pero ese archivo equivale a ser administrador del equipo.

**Por qué funciona:** la mayoría de los hallazgos no se arreglan uno por uno, sino cambiando la base. Una base más pequeña y mantenida elimina decenas de golpe. Lo que no tiene corrección todavía se anota, se vigila y se compensa con otras defensas.

#### Ejemplos

![La imagen original frente a la segura: menos vulnerabilidades, sin secreto y sin administrador](./figures/m16-imagenes.png)

Este es el resultado al que llegarás al final del módulo.

```animacion
ciber16-escaneo
```

**Ejemplo 1 · Una imagen como tantas**

`nube/mala/app.py`

```python
import http.server, os

class Facturas(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.end_headers()
        self.wfile.write(f"facturas en marcha, usuario {os.getuid()}\n".encode())

    def log_message(self, *args): pass

http.server.HTTPServer(("0.0.0.0", 8000), Facturas).serve_forever()
```

`nube/mala/.env`

```text
CLAVE_PAGOS=valor-de-laboratorio-1234
```

`nube/mala/Dockerfile`

```dockerfile
# Funciona, y tiene cuatro problemas: base vieja, librería vieja, secreto copiado y usuario root
FROM python:3.9-slim-bullseye
WORKDIR /app
COPY . .
RUN pip install --quiet flask==2.0.1 && rm .env
CMD ["python", "app.py"]
```

`nube/escanear.sh`

```bash
#!/bin/bash
# escanear.sh <imagen>: guarda la imagen en un archivo, la analiza y resume lo grave
set -e
mkdir -p informes
nombre=$(echo "$1" | tr ':/' '--')
docker save "$1" -o "informes/$nombre.tar"
docker run --rm -v trivy-cache:/root/.cache -v "$PWD/informes:/informes:ro" aquasec/trivy:0.77.0 \
  image --input "/informes/$nombre.tar" --scanners vuln --severity HIGH,CRITICAL --quiet --format json > "informes/$nombre.json"
jq -r --arg i "$1" '[.Results[]?.Vulnerabilities[]?] as $v
  | "\($i): \($v|length) graves, \([$v[]|select(.Severity=="CRITICAL")]|length) críticas, \([$v[]|select(.FixedVersion)]|length) con corrección"' "informes/$nombre.json"
```

```bash
cd nube && mkdir -p informes
docker build --quiet -t aurora-facturas:mala mala > /dev/null
bash escanear.sh aurora-facturas:mala
```

```salida
aurora-facturas:mala: 191 graves, 7 críticas, 37 con corrección
```

La primera vez tarda, porque descarga la base de fallos. El número asusta y no ayuda a decidir: hay que ordenarlo.

**Ejemplo 2 · De una lista larga a un orden de trabajo**

```bash
echo 'De dónde vienen:'
jq -r '.Results[] | select(.Vulnerabilities) | "  \(.Type): \(.Vulnerabilities|length)"' informes/aurora-facturas-mala.json
echo 'De tu aplicación, con corrección publicada:'
jq -r '.Results[] | select(.Type=="python-pkg") | .Vulnerabilities[] | select(.FixedVersion) | "  \(.PkgName) \(.InstalledVersion) -> \(.FixedVersion) (\(.VulnerabilityID))"' informes/aurora-facturas-mala.json | sort | head -6
```

```salida
De dónde vienen:
  debian: 186
  python-pkg: 5
De tu aplicación, con corrección publicada:
  Flask 2.0.1 -> 2.3.2, 2.2.5 (CVE-2023-30861)
  setuptools 58.1.0 -> 65.5.1 (CVE-2022-40897)
  setuptools 58.1.0 -> 70.0.0 (CVE-2024-6345)
  setuptools 58.1.0 -> 78.1.1 (CVE-2025-47273)
  wheel 0.45.1 -> 0.46.2 (CVE-2026-24049)
```

Casi todo viene del sistema base, así que cambiar la base es la acción con más efecto. Las de tu aplicación son pocas y se corrigen subiendo una versión. Para el resto, pregunta: ¿ese paquete se usa?, ¿se alcanza desde fuera?, ¿hay ataques conocidos?

**Ejemplo 3 · Compara bases antes de elegir**

```bash
docker pull --quiet python:3.14-slim > /dev/null && docker pull --quiet python:3.14-alpine > /dev/null
bash escanear.sh python:3.14-slim
bash escanear.sh python:3.14-alpine
```

```salida
python:3.14-slim: 54 graves, 0 críticas, 1 con corrección
python:3.14-alpine: 5 graves, 0 críticas, 5 con corrección
```

La misma versión de Python, con un sistema debajo muy distinto. Alpine trae menos piezas, a cambio de usar otra librería de C (`musl`) que a veces da problemas con paquetes compilados. Se elige probando la aplicación, no solo mirando el número.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `docker save` | Entrega solo esa imagen | El escáner controla todo tu Docker |
| `--severity` | Enfoca en lo grave | Te ahogas en avisos menores |
| `FixedVersion` | Separa lo que ya se puede corregir | Trabajas en lo que no tiene arreglo |
| Volumen `trivy-cache` | Reutiliza la base de fallos | La descarga completa cada vez |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver un número de tres cifras, o cercano.
2. Ejecuta el Ejemplo 3. Alpine debe quedar muy por debajo.
3. Rompe y comprueba: cambia `flask==2.0.1` por una versión corregida de la lista, reconstruye y escanea. El total baja apenas: el problema grande sigue siendo la base.

**Si no ves eso:** si Trivy dice que no puede descargar la base, revisa tu conexión o el proxy de tu empresa. Si el total sale 0 con la imagen `mala`, mira el archivo `.json`: probablemente el escaneo se cortó.

### Tema 2: El secreto que creías borrado · Avanzado · 40 min

#### Explicación

El `Dockerfile` copió `.env` y luego lo borró. Dentro del contenedor no está. En la imagen sí, y cualquiera que la descargue puede leerlo.

**Para qué sirve:** entender por qué un secreto nunca debe tocar una imagen, ni siquiera un momento.

**Cómo se hace:** una imagen es una pila de **capas**, y cada instrucción agrega una encima. Borrar en una capa posterior solo tapa el archivo. Para los secretos necesarios al construir existe `--mount=type=secret`, que los presta durante una instrucción sin guardarlos.

**Por qué funciona:** las capas no cambian nunca; así se pueden compartir y guardar en caché. Esa misma propiedad conserva el secreto para siempre. Si llegó a publicarse, borrarlo no basta: hay que **cambiar la clave**, porque no sabes quién la copió.

#### Ejemplos

```animacion
ciber16-secreto
```

**Ejemplo 1 · Dentro no está; en las capas sí**

`nube/capas.py`

```python
"""capas.py <imagen.tar> <texto> [--dentro]: busca en cada capa de una imagen guardada.
Sin --dentro compara el nombre del archivo; con --dentro, su contenido."""
import json, sys, tarfile

buscado, dentro = sys.argv[2], "--dentro" in sys.argv
with tarfile.open(sys.argv[1]) as imagen:
    capas = json.load(imagen.extractfile("manifest.json"))[0]["Layers"]
    halladas = 0
    for numero, capa in enumerate(capas, 1):
        # Las capas suelen ir comprimidas: un grep sobre el .tar no encontraría nada
        with tarfile.open(fileobj=imagen.extractfile(capa)) as contenido:
            for archivo in contenido:
                nombre = archivo.name.rsplit("/", 1)[-1]
                if not archivo.isfile():
                    continue
                if nombre.startswith(".wh.") and not dentro:
                    if nombre.endswith(buscado):   # marca que tapa un archivo de una capa anterior
                        print(f"capa {numero} de {len(capas)}: marca de borrado de {nombre[4:]}")
                    continue
                datos = contenido.extractfile(archivo).read() if dentro or nombre.endswith(buscado) else b""
                if (buscado.encode() in datos) if dentro else nombre.endswith(buscado):
                    halladas += 1
                    detalle = "" if dentro else " -> " + datos.decode().strip()
                    print(f"capa {numero} de {len(capas)}: {archivo.name}{detalle}")
    print(f"{halladas} archivo(s) encontrados")
```

```bash
docker run --rm aurora-facturas:mala ls -A /app
python3 capas.py informes/aurora-facturas-mala.tar .env
```

```salida
Dockerfile
app.py
capa 8 de 9: app/.env -> CLAVE_PAGOS=valor-de-laboratorio-1234
capa 9 de 9: marca de borrado de .env
1 archivo(s) encontrados
```

`ls` no lo muestra y el programa lo lee sin contraseña ni permisos especiales. El `rm` solo agregó una marca de borrado en la capa siguiente. El valor es de laboratorio; en una imagen real sería la clave de un proveedor de pagos.

**Ejemplo 2 · Una imagen que nunca lo tuvo**

`nube/buena/app.py`

```python
import http.server, os

class Facturas(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        # La clave llega al ejecutar, desde un archivo que monta la plataforma
        ruta = os.environ.get("CLAVE_PAGOS_FILE", "")
        clave = "con clave" if ruta and os.path.exists(ruta) else "sin clave"
        self.send_response(200)
        self.end_headers()
        self.wfile.write(f"facturas en marcha, usuario {os.getuid()}, {clave}\n".encode())

    def log_message(self, *args): pass

http.server.HTTPServer(("0.0.0.0", 8000), Facturas).serve_forever()
```

`nube/buena/.dockerignore`

```text
# Nada entra a la imagen salvo lo que se permite aquí
*
!app.py
```

`nube/buena/Dockerfile`

```dockerfile
# syntax=docker/dockerfile:1
FROM python:3.14-alpine
WORKDIR /app
# El secreto se presta SOLO durante esta instrucción y no queda en ninguna capa
RUN --mount=type=secret,id=clave_repo test -s /run/secrets/clave_repo && echo 'dependencias privadas descargadas' > construccion.txt
# Se copia un archivo concreto, no toda la carpeta
COPY app.py .
# Usuario sin privilegios, con número fijo para que la plataforma pueda exigirlo
USER 10001:10001
CMD ["python", "app.py"]
```

```bash
printf 'token-de-laboratorio-5678' > informes/clave_repo.txt
printf 'CLAVE_PAGOS=otro-valor' > buena/.env
docker build --quiet --secret id=clave_repo,src=informes/clave_repo.txt -t aurora-facturas:buena buena > /dev/null
bash escanear.sh aurora-facturas:buena
python3 capas.py informes/aurora-facturas-buena.tar .env
python3 capas.py informes/aurora-facturas-buena.tar token-de-laboratorio --dentro
```

```salida
aurora-facturas:buena: 5 graves, 0 críticas, 5 con corrección
0 archivo(s) encontrados
0 archivo(s) encontrados
```

Había un `.env` en la carpeta y no entró, gracias a `.dockerignore`. El token de construcción tampoco está: la segunda búsqueda revisa el **contenido** de todos los archivos de todas las capas.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `.dockerignore` con lista permitida | Solo entra lo previsto | `COPY` arrastra claves y repositorios |
| `--mount=type=secret` | Presta el secreto sin guardarlo | Queda en una capa para siempre |
| `COPY app.py` | Copia lo necesario | Copias archivos que olvidaste |
| Rotar la clave | Invalida la copia filtrada | Quien la copió la sigue usando |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. `ls` no debe mostrar `.env`, y `capas.py` sí debe encontrarlo.
2. Ejecuta el Ejemplo 2. Debes ver `0 archivo(s) encontrados` dos veces.
3. Rompe y comprueba: borra `buena/.dockerignore`, cambia `COPY app.py .` por `COPY . .`, reconstruye con el nombre `aurora-facturas:rota` y busca de nuevo. El `.env` reaparece. Restaura los dos archivos.

**Si no ves eso:** si la construcción falla en `--mount`, tu Docker es muy antiguo o tiene BuildKit desactivado. Si `capas.py` no abre el archivo, vuelve a crearlo con `escanear.sh`.

### Tema 3: Limitar lo que el contenedor puede hacer · Experto · 45 min

#### Explicación

Ninguna imagen queda en cero para siempre. La pregunta útil es otra: si alguien aprovecha un fallo de la aplicación, ¿qué puede hacer desde ahí?

**Para qué sirve:** reducir el **radio de impacto**. Un fallo en la aplicación no debe convertirse en el control de la máquina.

**Cómo se hace:** al ejecutar se quitan permisos que la aplicación no usa: administrador, escritura en disco, capacidades del kernel y recursos sin tope. Se empieza por negar todo y se agrega solo lo que falle.

**Por qué funciona:** un contenedor comparte el kernel con el equipo. `root` dentro es `root` fuera con algunas restricciones, y esas restricciones se dividen en **capacidades**, como cambiar dueños de archivos o abrir conexiones crudas. Una aplicación web no necesita ninguna.

#### Ejemplos

```animacion
ciber16-ejecucion
```

**Ejemplo 1 · Dos formas de ejecutar lo mismo**

`nube/compose.yaml`

```yaml
name: aurora-nube
services:
  comoda:                            # como se ejecuta casi todo
    image: aurora-facturas:mala
  segura:
    image: aurora-facturas:buena
    read_only: true                  # el disco del contenedor no se puede modificar
    tmpfs: ["/tmp:size=16m,noexec"]  # único sitio para temporales; noexec ya es el valor por defecto, aquí queda a la vista
    cap_drop: [ALL]                  # sin capacidades del kernel
    security_opt: ["no-new-privileges:true"]  # nadie gana permisos después de arrancar
    pids_limit: 50                   # frena la creación descontrolada de procesos
    mem_limit: 128m
    environment: { CLAVE_PAGOS_FILE: /run/secrets/clave_pagos }
    secrets: [clave_pagos]           # llega como archivo, no como variable visible
  nube:                              # emulador local de AWS para el Tema 4
    image: floci/floci:2.7.0
    environment: { FLOCI_SERVICES_IAM_ENFORCEMENT_ENABLED: "true" }
  aws:
    image: amazon/aws-cli:2.44.8
    entrypoint: sleep infinity
    environment: { AWS_ENDPOINT_URL: "http://nube:4566", AWS_DEFAULT_REGION: us-east-1, AWS_PAGER: "" }
    volumes: ["./politicas:/politicas:ro"]
secrets:
  clave_pagos: { file: ./informes/clave_repo.txt }
```

`nube/revisar.sh`

```bash
#!/bin/bash
# revisar.sh <servicio>: intenta desde dentro lo que intentaría alguien que tomó la aplicación
dentro() { docker compose exec -T "$1" sh -c "$2" 2>/dev/null; }
echo "[$1]"
echo "  usuario:            $(dentro "$1" 'id -u')"
echo "  capacidades:        $(dentro "$1" 'grep CapEff /proc/self/status | cut -f2')"
echo "  cambiar la app:     $(dentro "$1" 'echo x >> /app/app.py && echo SÍ || echo no')"
echo "  instalar programas: $(dentro "$1" 'cp /bin/ls /usr/bin/nuevo && echo SÍ || echo no')"
echo "  ejecutar en /tmp:   $(dentro "$1" 'printf "#!/bin/sh\necho ok" > /tmp/p && chmod +x /tmp/p && /tmp/p > /dev/null && echo SÍ || echo no')"
```

```bash
mkdir -p politicas
docker compose up -d --quiet-pull > informes/arranque.log 2>&1
sleep 4
bash revisar.sh comoda
bash revisar.sh segura
```

```salida
[comoda]
  usuario:            0
  capacidades:        00000000a80425fb
  cambiar la app:     SÍ
  instalar programas: SÍ
  ejecutar en /tmp:   SÍ
[segura]
  usuario:            10001
  capacidades:        0000000000000000
  cambiar la app:     no
  instalar programas: no
  ejecutar en /tmp:   no
```

Las capacidades se ven como un número en hexadecimal: todo ceros significa ninguna. En la versión segura, quien tome la aplicación no puede modificarla, instalar nada ni ejecutar lo que descargue.

**Ejemplo 2 · Y la aplicación sigue funcionando**

```bash
docker compose exec -T segura python -c "import urllib.request as u; print(u.urlopen('http://127.0.0.1:8000').read().decode(), end='')"
docker compose exec -T segura sh -c 'env | grep -c token-de-laboratorio'
docker inspect aurora-nube-segura-1 --format '{{.HostConfig.Memory}} bytes, {{.HostConfig.PidsLimit}} procesos'
```

```salida
facturas en marcha, usuario 10001, con clave
0
134217728 bytes, 50 procesos
```

Tiene su clave, pero no aparece en las variables de entorno, que suelen terminar en informes de error y en paneles de administración.

**Ejemplo 3 · Que la revisión sea automática**

`nube/puerta.sh`

```bash
#!/bin/bash
# puerta.sh <imagen>: aprueba o rechaza antes de publicar. Devuelve error para detener la integración continua.
fallos=0
usuario=$(docker image inspect "$1" --format '{{.Config.User}}')
case "${usuario%%:*}" in ""|0|root) echo "RECHAZO: corre como administrador"; fallos=1;; esac
nombre=$(echo "$1" | tr ':/' '--')
criticas=$(jq '[.Results[]?.Vulnerabilities[]? | select(.Severity=="CRITICAL" and .FixedVersion)] | length' "informes/$nombre.json")
[ "$criticas" -gt 0 ] && { echo "RECHAZO: tiene vulnerabilidades críticas con corrección disponible"; fallos=1; }
python3 capas.py "informes/$nombre.tar" .env | grep -q '^0 archivo' || { echo "RECHAZO: hay un .env en las capas"; fallos=1; }
[ $fallos -eq 0 ] && echo "APROBADA: $1"
exit $fallos
```

```bash
bash puerta.sh aurora-facturas:mala
bash puerta.sh aurora-facturas:buena
```

```salida
RECHAZO: corre como administrador
RECHAZO: tiene vulnerabilidades críticas con corrección disponible
RECHAZO: hay un .env en las capas
APROBADA: aurora-facturas:buena
```

La puerta solo bloquea por críticas **con corrección**. Si rechazara también lo que no tiene arreglo, el equipo terminaría desactivándola.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `USER` numérico | Evita ser administrador | Un fallo parte con todos los permisos |
| `cap_drop: ALL` | Quita poderes sobre el kernel | Más caminos para salir del contenedor |
| `read_only` | Impide cambiar la aplicación | El intruso deja su programa instalado |
| `pids_limit` y `mem_limit` | Ponen techo al consumo | Un contenedor tumba a los demás |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. En `segura` todas las respuestas deben ser `no` y las capacidades, ceros.
2. Ejecuta el Ejemplo 3. `mala` se rechaza con varios motivos y `buena` se aprueba.
3. Rompe y comprueba: en `tmpfs` cambia `noexec` por `exec`, corre `docker compose up -d segura` y repite `revisar.sh segura`. La última línea cambia a `SÍ`. Restaura el valor.

**Si no ves eso:** si `segura` se reinicia, mira `docker compose logs segura`; casi siempre la aplicación intenta escribir donde no puede. Dale un `tmpfs` para esa carpeta en vez de quitar `read_only`.

### Tema 4: Permisos de nube: probar que no puede · Experto · 50 min

#### Explicación

En la nube no hay un muro alrededor de los servidores. Lo que decide es **IAM**: qué identidad puede hacer qué acción sobre qué recurso. Por eso se dice que la identidad es el nuevo perímetro.

**Para qué sirve:** que una clave filtrada sirva para muy poco. Es de las causas más comunes de incidentes graves en la nube, y también de las más evitables.

**Cómo se hace:** cada aplicación tiene su propia identidad y una política con las acciones exactas que usa. Después se prueba en los dos sentidos: lo que debe poder hacer y lo que no.

**Por qué funciona:** IAM **niega por defecto**. Solo pasa lo que una política permite de forma explícita, y un `Deny` gana sobre cualquier `Allow`. El peligro es el comodín: `"Action": "*"` sobre `"Resource": "*"` anula todo ese diseño en una línea.

#### Ejemplos

```animacion
ciber16-iam
```

**Ejemplo 1 · Dos políticas y un mismo ataque**

`nube/politicas/amplia.json`

```json
{
  "Version": "2012-10-17",
  "Statement": [{ "Effect": "Allow", "Action": "*", "Resource": "*" }]
}
```

`nube/politicas/minima.json`

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Sid": "SoloLeerFacturas",
    "Effect": "Allow",
    "Action": ["s3:GetObject"],
    "Resource": "arn:aws:s3:::facturas-aurora/*"
  }]
}
```

`nube/politicas/preparar.sh`

```bash
#!/bin/bash
# Crea los datos y una identidad por política (credenciales de prueba del emulador)
set -e
export AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test
for deposito in facturas-aurora nomina-aurora; do aws s3 mb "s3://$deposito" > /dev/null; done
echo 'factura 001' | aws s3 cp - s3://facturas-aurora/001.txt
echo 'salarios' | aws s3 cp - s3://nomina-aurora/diciembre.txt
for tipo in amplia minima; do
  aws iam create-user --user-name "app-$tipo" > /dev/null
  aws iam put-user-policy --user-name "app-$tipo" --policy-name permisos --policy-document "file:///politicas/$tipo.json"
  aws iam create-access-key --user-name "app-$tipo" --query 'AccessKey.[AccessKeyId,SecretAccessKey]' --output text > "/tmp/$tipo"
done
echo 'identidades: app-amplia y app-minima'
```

`nube/politicas/filtrada.sh`

```bash
#!/bin/bash
# filtrada.sh <tipo>: qué se podría hacer si se filtra la clave de esa aplicación
read -r AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY < "/tmp/$1"
export AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY
probar() { local que=$1; shift; if "$@" > /dev/null 2>&1; then echo "  $que: PERMITIDO"; else echo "  $que: denegado"; fi; }
echo "[app-$1]"
probar 'leer una factura  ' aws s3 cp s3://facturas-aurora/001.txt -
probar 'leer la nómina    ' aws s3 cp s3://nomina-aurora/diciembre.txt -
probar 'crear otro usuario' aws iam create-user --user-name "puerta-trasera-$1"
probar 'borrar una factura' aws s3 rm s3://facturas-aurora/001.txt
```

```bash
docker compose exec -T aws bash /politicas/preparar.sh
docker compose exec -T aws bash /politicas/filtrada.sh minima
docker compose exec -T aws bash /politicas/filtrada.sh amplia
```

```salida
identidades: app-amplia y app-minima
[app-minima]
  leer una factura  : PERMITIDO
  leer la nómina    : denegado
  crear otro usuario: denegado
  borrar una factura: denegado
[app-amplia]
  leer una factura  : PERMITIDO
  leer la nómina    : PERMITIDO
  crear otro usuario: PERMITIDO
  borrar una factura: PERMITIDO
```

La aplicación solo necesitaba leer facturas, y con las dos políticas funciona igual. Por eso el exceso pasa inadvertido hasta el día de la filtración. La peor línea es crear otro usuario: aunque anules la clave robada, esa puerta queda abierta.

**Ejemplo 2 · Lee el rechazo completo**

```bash
docker compose exec -T aws bash -c 'read -r AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY < /tmp/minima; export AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY; aws s3 cp s3://nomina-aurora/diciembre.txt - 2>&1 | grep -oE "HeadObject|GetObject|403|Forbidden|AccessDenied" | sort -u; aws iam list-users 2>&1 | grep -oE "is not authorized to perform: iam:ListUsers|no identity-based policy allows the iam:ListUsers action"'
```

```salida
403
Forbidden
HeadObject
is not authorized to perform: iam:ListUsers
no identity-based policy allows the iam:ListUsers action
```

El mensaje dice la acción exacta que faltó. Así se construye una política mínima: se empieza sin permisos, se ejecuta la aplicación y se agrega solo lo que pide y tiene sentido. Nunca se responde a un `AccessDenied` con un comodín.

**Ejemplo 3 · Revisar la infraestructura antes de crearla**

`nube/terraform/main.tf`

```hcl
resource "aws_s3_bucket" "facturas" {
  bucket = "facturas-aurora"
}

# Error frecuente: «lo pongo público un momento para probar»
resource "aws_s3_bucket_acl" "facturas" {
  bucket = aws_s3_bucket.facturas.id
  acl    = "public-read"
}

# Administración abierta a todo internet
resource "aws_security_group" "servidor" {
  description = "acceso al servidor"
  ingress {
    description = "ssh"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
}
```

```bash
docker run --rm -v trivy-cache:/root/.cache -v "$PWD/terraform:/tf:ro" aquasec/trivy:0.77.0 config --quiet --severity HIGH,CRITICAL --format json /tf > informes/terraform.json
jq -r '.Results[]?.Misconfigurations[]? | "\(.ID) \(.Title)"' informes/terraform.json | sort -u | grep -E '0092|0107'
```

```salida
AWS-0092 S3 Buckets not publicly accessible through ACL.
AWS-0107 Security groups should not allow unrestricted ingress to SSH or RDP from any IP address.
```

Los dos errores aparecen antes de que exista nada en la nube. Corregir un archivo cuesta un minuto; corregir un depósito que ya estuvo público obliga a suponer que alguien lo copió.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Una identidad por aplicación | Aísla el daño y dice quién fue | Una filtración las compromete a todas |
| Recurso concreto (`arn`) | Limita dónde actúa | Lee también la nómina |
| Prueba de lo que **no** puede | Demuestra el límite | Descubres el exceso en el incidente |
| Claves temporales (roles) | Caducan solas en horas | Una clave olvidada vale durante años |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. `app-minima` debe tener un solo `PERMITIDO` y `app-amplia`, cuatro.
2. Ejecuta el Ejemplo 3. Deben salir el depósito público y el SSH abierto.
3. Rompe y comprueba: en `minima.json` cambia el recurso por `"*"`, aplica la política de nuevo y repite. La nómina pasa a `PERMITIDO`: limitar la acción sin limitar el recurso no alcanza.
4. Al terminar, apaga todo con `docker compose down`.

**Si no ves eso:** si todo sale `PERMITIDO`, falta la variable `FLOCI_SERVICES_IAM_ENFORCEMENT_ENABLED`. Si todo sale denegado, el emulador se reinició y perdió las identidades: vuelve a correr `preparar.sh` tras un `docker compose up -d --force-recreate nube aws`.

**Lo que este laboratorio no cubre:** es un emulador, no AWS. Sirve para aprender la lógica de IAM; en una cuenta real confirma los permisos con IAM Access Analyzer y activa CloudTrail, que registra quién hizo cada acción.

**Para ir más allá:** [Trivy](https://trivy.dev/) · [Secretos al construir (Docker)](https://docs.docker.com/build/building/secrets/) · [Hoja de referencia de Docker (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Docker_Security_Cheat_Sheet.html) · [Buenas prácticas de IAM](https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html)

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: cy16-shared
pregunta: En la nube, el modelo de responsabilidad compartida significa que:
opciones:
- El proveedor se encarga de toda la seguridad
- [x] Tú aseguras tu configuración y datos; el proveedor, la infraestructura
- La seguridad es opcional
- El cliente asegura también el hardware físico
pista: Cada parte protege una capa distinta.
paso: El proveedor protege el hardware y la plataforma base.
paso: El cliente es responsable de su configuración, identidades y datos.
```

```practica
id: cy16-capas
pregunta: Publicaste una imagen con una clave y la borraste en la capa siguiente. ¿Qué es lo primero?
opciones:
- Nada, ya no se ve en el contenedor
- Cambiar el nombre de la imagen
- [x] Cambiar la clave, porque sigue en la capa anterior
- Agregar USER al Dockerfile
pista: Las capas anteriores no se modifican.
paso: Quien descargó la imagen puede leer la capa antigua.
paso: Solo una clave nueva deja sin valor la copia filtrada.
```

```practica
id: cy16-minimo
pregunta: Una aplicación recibe AccessDenied al leer un archivo de facturas. ¿Qué haces?
opciones:
- Darle Action "*" para que funcione
- [x] Agregar la acción que falta solo sobre ese depósito
- Hacer público el depósito
- Usar la clave del administrador
pista: El mensaje dice exactamente qué acción faltó.
paso: El comodín resuelve el error y abre todo lo demás.
paso: El permiso mínimo nombra la acción y el recurso concretos.
```
