# Módulo 22: El borde: CloudFront, certificados y firewall web

**Objetivo:** publicar la tienda por una sola puerta que sirva el sitio y la API, añada cabeceras de seguridad y use certificados, sabiendo qué hay que vigilar.

**Vienes de:** [Módulo 21: Automatizar: Scheduler, Pipes y SES](/curso/cloud/21).

El **borde** es lo primero que toca una petición, antes de llegar a tus servidores. Necesitas Docker, la AWS CLI, Python 3 y `openssl`.

## Punto de partida

```bash
mkdir -p ~/labs/cloud/aurora/borde && cd ~/labs/cloud/aurora/borde
```

`borde/docker-compose.yml`

```yaml
# Fija la versión de Floci y usa bridge para aislar la red exponiendo solo el puerto 4566.
# Omite docker.sock porque este laboratorio no lanza contenedores auxiliares, reduciendo privilegios.
name: aurora-borde
services:
  floci:
    image: floci/floci:2.7.0
    container_name: floci
    ports: ["4566:4566"]
    network_mode: bridge
```

Si vienes de otro capítulo, detén antes sus contenedores, porque usan el mismo nombre y puerto.

```bash
docker compose up -d > /dev/null 2>&1
for i in $(seq 40); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
export AWS_ENDPOINT_URL=http://localhost:4566 AWS_DEFAULT_REGION=us-east-1 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test AWS_PAGER=
mkdir -p sitio datos/api
echo '<h1>Aurora</h1>' > sitio/index.html
echo '{"precio": 12500}' > datos/api/precio.json
aws s3 mb s3://aurora-sitio > /dev/null; aws s3 mb s3://aurora-datos > /dev/null
aws s3 cp sitio s3://aurora-sitio --recursive > /dev/null; aws s3 cp datos s3://aurora-datos --recursive > /dev/null
echo "archivos subidos"
```

```salida
archivos subidos
```

Las variables `export` viven solo en esa terminal. Si abres otra, repítelas.

## Aprende construyendo

### Tema 1: CloudFront: una sola puerta para el sitio y la API · Integración · 40 min

#### Explicación

Sin una puerta común, el navegador habla con dos direcciones distintas, y aparecen problemas de permisos entre ellas. Además, quien está lejos espera más.

**CloudFront** es la red de entrega de contenido de AWS. Creas una **distribución**, que tiene un dominio propio, y le dices de qué **orígenes** sacar cada cosa.

Un **comportamiento** une un patrón de ruta con un origen: lo que empiece por `/api/` va a un sitio y el resto a otro. El **objeto raíz** es el archivo que se entrega al pedir `/`.

#### Ejemplos

```animacion
cl22-origenes
```

**Ejemplo 1 · Dos orígenes detrás de un dominio**

El guion escribe la configuración completa. Las siguientes mejoras cambiarán solo una parte.

`borde/config.py`

```python
# config.py: escribe la configuración de la distribución en distribucion.json
import json
import sys

mejoras = sys.argv[1:]


def origen(nombre, bucket):
    return {"Id": nombre, "DomainName": f"{bucket}.s3.us-east-1.amazonaws.com", "S3OriginConfig": {"OriginAccessIdentity": ""}}


def comportamiento(destino):
    c = {"TargetOriginId": destino, "ViewerProtocolPolicy": "redirect-to-https",
         "CachePolicyId": "658327ea-f89d-4fab-a63d-7e88639e58f6"}  # política administrada CachingOptimized
    if "cabeceras" in mejoras:
        c["ResponseHeadersPolicyId"] = "67f7725c-6f97-4210-82d7-5512b31e9d03"  # SecurityHeadersPolicy
    return c


config = {
    "CallerReference": "aurora-1",
    "Comment": "tienda",
    "Enabled": True,
    "DefaultRootObject": "index.html",
    "Origins": {"Quantity": 2, "Items": [origen("sitio", "aurora-sitio"), origen("datos", "aurora-datos")]},
    "DefaultCacheBehavior": comportamiento("sitio"),
    "CacheBehaviors": {"Quantity": 1, "Items": [{"PathPattern": "/api/*", **comportamiento("datos")}]},
}
if "rutas" in mejoras:
    config["CustomErrorResponses"] = {"Quantity": 1, "Items": [
        {"ErrorCode": 404, "ResponsePagePath": "/index.html", "ResponseCode": "200", "ErrorCachingMinTTL": 0}]}
json.dump(config, open("distribucion.json", "w"), indent=2)
```

`borde/pedir.sh`

```bash
#!/bin/bash
# pedir.sh <ruta>: pide la ruta a la distribución y muestra código y contenido
curl -s -w ' [%{http_code}]\n' -H "Host: $SITIO" "localhost:4566$1" | tr -d '\n'; echo
```

```bash
python3 config.py
aws cloudfront create-distribution --distribution-config file://distribucion.json --query Distribution.Id --output text > id.txt
export SITIO=$(aws cloudfront get-distribution --id $(cat id.txt) --query Distribution.DomainName --output text)
bash pedir.sh /
bash pedir.sh /api/precio.json
```

```salida
<h1>Aurora</h1> [200]
{"precio": 12500} [200]
```

En AWS abres `https://` seguido del dominio. Floci atiende todo en `localhost:4566`, y la cabecera `Host` le dice qué distribución quieres.

#### Comprueba que funciona

1. Ejecuta el ejemplo: el mismo dominio entrega el sitio y el precio.
2. Predice qué entrega `bash pedir.sh /precio.json`: un `404`, porque sin `/api/` busca en el sitio.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «CloudFront: una sola puerta para el sitio y la API», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si aparece `[000]`, el contenedor no está arriba; revisa con `docker ps`.

### Tema 2: Rutas de una aplicación de una sola página · Integración · 30 min

#### Explicación

En una aplicación Angular o React, `/pedidos/7` no es un archivo: la pantalla la dibuja el propio programa. Si alguien recarga ahí, el almacenamiento responde que no existe.

La solución habitual es una **respuesta de error personalizada**: cuando el origen dice `404`, CloudFront entrega `index.html` con código `200`, y la aplicación decide qué mostrar.

Cambiar una distribución pide dos cosas: la configuración **completa** y el **ETag** actual, una marca que evita que dos personas se pisen los cambios.

#### Ejemplos

```animacion
cl22-rutas
```

**Ejemplo 1 · De 404 a la aplicación**

`borde/actualizar.sh`

```bash
#!/bin/bash
# actualizar.sh <mejoras...>: aplica la configuración a la distribución existente
python3 config.py "$@"
etag=$(aws cloudfront get-distribution-config --id $(cat id.txt) --query ETag --output text)
aws cloudfront update-distribution --id $(cat id.txt) --if-match "$etag" --distribution-config file://distribucion.json --query Distribution.Status --output text
```

```bash
bash pedir.sh /pedidos/7 | grep -o '\[404\]'
bash actualizar.sh rutas
bash pedir.sh /pedidos/7
```

```salida
[404]
Deployed
<h1>Aurora</h1> [200]
```

Cuidado: la regla vale para toda la distribución. Un archivo que falta en `/api/` también respondería `200` con la página, y tu programa recibiría HTML donde esperaba datos.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 2 min:** predice qué responde ahora `bash pedir.sh /api/no-existe.json`: la página con `200`. Para evitarlo, muchas empresas resuelven las rutas de la aplicación con una función en el borde, solo en el comportamiento del sitio.

**Si no ves eso:** `PreconditionFailed` significa que el ETag era viejo; vuelve a ejecutar el guion.

### Tema 3: Cabeceras de seguridad y caché · Experto · 35 min

#### Explicación

El navegador se protege mejor si el servidor le da instrucciones. Van en **cabeceras**: líneas que acompañan cada respuesta.

`Strict-Transport-Security` obliga a usar HTTPS en las próximas visitas. `X-Frame-Options` impide que otra página meta la tuya en un marco para engañar. `X-Content-Type-Options` evita que el navegador adivine el tipo de un archivo.

CloudFront las añade con una **política de cabeceras de respuesta**, sin tocar la aplicación.

La otra gran función es la **caché**: guardar copias cerca del usuario. **Floci no guarda copias**, así que aquí un cambio se ve al instante. En AWS vería la versión vieja hasta que venza o la **invalides**.

#### Ejemplos

```animacion
cl22-cabeceras
```

**Ejemplo 1 · Antes y después**

`borde/cabeceras.sh`

```bash
#!/bin/bash
# Muestra solo las cabeceras de seguridad de la portada
curl -s -D - -o /dev/null -H "Host: $SITIO" localhost:4566/ | grep -iE '^(strict|x-frame|x-content)' | tr -d '\r' | sort > vistas.txt
if [ -s vistas.txt ]; then cat vistas.txt; else echo "sin cabeceras de seguridad"; fi
```

```bash
bash cabeceras.sh
bash actualizar.sh rutas cabeceras
bash cabeceras.sh
```

```salida
sin cabeceras de seguridad
Deployed
Strict-Transport-Security: max-age=31536000
X-Content-Type-Options: nosniff
X-Frame-Options: SAMEORIGIN
```

**Ejemplo 2 · Invalidar después de publicar**

```bash
echo '<h1>Aurora en oferta</h1>' > sitio/index.html
aws s3 cp sitio/index.html s3://aurora-sitio/index.html > /dev/null
aws cloudfront create-invalidation --distribution-id $(cat id.txt) --paths '/index.html' --query Invalidation.Status --output text
bash pedir.sh /
```

```salida
Completed
<h1>Aurora en oferta</h1> [200]
```

En AWS el orden importa: sube primero los archivos nuevos e invalida después. Ponles además un nombre distinto en cada versión, como `app.3f9a.js`, y no tendrás que invalidarlos.

#### Comprueba que funciona

1. Ejecuta los dos ejemplos.
2. Explica por qué `index.html` no puede llevar una caché de un año: es el que apunta a los archivos nuevos, y nadie vería la versión nueva.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Cabeceras de seguridad y caché», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si las cabeceras no aparecen, revisa que `actualizar.sh` haya respondido `Deployed`.

### Tema 4: Certificados y firewall web, y cierre · Experto · 50 min

#### Explicación

El candado del navegador necesita un **certificado**: un documento que demuestra que el dominio es tuyo y permite cifrar la conversación.

**ACM** (*AWS Certificate Manager*) los emite gratis para usar en CloudFront o en un balanceador, y los **renueva solo** si puede comprobar el dominio con un registro DNS. Floci los emite al instante, sin comprobar nada.

Un certificado que traes de fuera se puede **importar**, pero ACM **no lo renueva**. El día que vence, el sitio se cae. Hay que vigilar la fecha.

**WAF** (*Web Application Firewall*) revisa cada petición y bloquea las que coinciden con tus reglas. **Floci guarda las reglas pero no bloquea nada**: lo vas a comprobar tú mismo.

#### Ejemplos

```animacion
cl22-certificados
```

**Ejemplo 1 · Uno pedido y otro importado**

`borde/vencimiento.py`

```python
# Lee la lista de certificados y avisa cuáles vencen pronto y nadie renovará
import datetime as dt
import json
import subprocess


def aws(*args):
    return json.loads(subprocess.check_output(["aws", "acm", *args, "--output", "json"]))


for resumen in sorted(aws("list-certificates")["CertificateSummaryList"], key=lambda r: r["DomainName"]):
    c = aws("describe-certificate", "--certificate-arn", resumen["CertificateArn"])["Certificate"]
    dias = (dt.datetime.fromisoformat(c["NotAfter"]) - dt.datetime.now(dt.timezone.utc)).days
    aviso = "  <-- renuévalo a mano" if c["Type"] == "IMPORTED" and dias < 30 else ""
    print(f'{c["DomainName"]}: {c["Type"]}, quedan {"más de 30" if dias > 30 else dias} días{aviso}')
```

```bash
aws acm request-certificate --domain-name tienda.aurora.co --validation-method DNS --query CertificateArn --output text > cert.txt
aws acm describe-certificate --certificate-arn $(cat cert.txt) --query 'Certificate.DomainValidationOptions[0].ResourceRecord.Type' --output text
openssl req -x509 -newkey rsa:2048 -nodes -keyout clave.pem -out cert.pem -days 10 -subj /CN=interno.aurora.co 2> /dev/null
aws acm import-certificate --certificate fileb://cert.pem --private-key fileb://clave.pem > /dev/null
python3 vencimiento.py
rm clave.pem
```

```salida
CNAME
interno.aurora.co: IMPORTED, quedan 9 días  <-- renuévalo a mano
tienda.aurora.co: AMAZON_ISSUED, quedan más de 30 días
```

El `CNAME` es el registro que pondrías en tu DNS para demostrar que el dominio es tuyo. La clave privada se borra al final: nunca se guarda junto al código.

**Ejemplo 2 · Una regla de firewall que aquí no actúa**

`borde/reglas.json`

```json
[
  {
    "Name": "limite-por-direccion",
    "Priority": 0,
    "Statement": { "RateBasedStatement": { "Limit": 100, "AggregateKeyType": "IP" } },
    "Action": { "Block": {} },
    "VisibilityConfig": { "SampledRequestsEnabled": true, "CloudWatchMetricsEnabled": true, "MetricName": "limite" }
  }
]
```

```bash
aws wafv2 create-web-acl --name tienda --scope CLOUDFRONT --default-action Allow={} --rules file://reglas.json --visibility-config SampledRequestsEnabled=true,CloudWatchMetricsEnabled=true,MetricName=tienda --query Summary.Name --output text
for i in $(seq 150); do bash pedir.sh /; done | grep -c '\[200\]'
```

```salida
tienda
150
```

La regla dice que una dirección no puede pasar de 100 peticiones en 5 minutos, y aun así pasaron las 150. **Guardar una regla no es estar protegido.**

En AWS la asocias a la distribución, la pruebas primero en modo `Count` (cuenta sin bloquear) y solo después la pasas a `Block`.

**Ejemplo 3 · Limpiar**

```bash
docker compose down -v > /dev/null 2>&1 && echo "apagado"
```

```salida
apagado
```

#### Comprueba que funciona

1. Ejecuta los tres ejemplos en orden.
2. **Rompe y comprueba · 3 min:** predice qué dice `vencimiento.py` si importas un certificado con `-days 200`. No pide renovarlo todavía; prográmalo cada día con lo que viste en el capítulo 21.

**Si no ves eso:** si `openssl` no existe, instálalo con el gestor de paquetes de tu sistema.

## Autoevaluación del capítulo

```practica
id: cl22-certificado
pregunta: ¿Qué certificado puede dejar tu sitio caído sin que AWS lo renueve?
opciones:
- [x] Uno importado desde fuera
- Uno emitido por ACM y validado por DNS
- Cualquiera usado en CloudFront
solucion: ACM solo renueva los que emitió; los importados hay que reemplazarlos antes de que venzan.
paso: ACM renueva sus certificados comprobando el registro DNS.
paso: De un certificado importado no tiene forma de generar uno nuevo.
```

```practica
id: cl22-waf
pregunta: Creaste una regla de WAF y la respuesta fue correcta. ¿Qué demuestra que protege?
opciones:
- [x] Enviar peticiones que deberían bloquearse y ver que se bloquean
- Volver a leer la regla con el comando de consulta
- Que la regla tenga métricas activadas
solucion: Leer lo que guardaste no prueba que alguien lo aplique; hay que buscar el efecto.
paso: La creación solo confirma que la configuración se guardó.
paso: La protección se comprueba atacando en un entorno de prueba y mirando el resultado.
```

## Qué sigue

Para practicar ataques y defensas de verdad, está el curso de Ciberseguridad. En el [módulo 16](/curso/cloud/16) puedes poner esta puerta delante del proyecto integrador.
