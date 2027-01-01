# Módulo 14: Redes en la nube: VPC, grupos de seguridad y balanceadores de carga

**Objetivo:** diseñar la red como en producción. Crearás una **VPC** con subredes públicas y privadas, **grupos de seguridad** que solo dejan pasar lo necesario y **balanceadores** que reparten tráfico real entre varias copias de tu aplicación.

Necesitas Docker, la AWS CLI v2, `jq`, `curl` y Python 3 (módulo 0). El «Punto de partida» levanta Floci desde cero, así que puedes empezar aquí. Trabajas en `~/labs/cloud/aurora/red`. Cada salida es la que dio Floci 2.7.0 al ejecutar el ejemplo; tus identificadores serán otros.

> **Qué hace Floci aquí y qué no:** los balanceadores son de verdad: reciben tráfico, comprueban la salud de los destinos y reparten. En cambio, la VPC, las rutas y los grupos de seguridad **se guardan pero no filtran paquetes**. Por eso en los temas 1 y 2 se comprueba el diseño con programas que leen la configuración, y no intentando conectarse. En AWS real, sí filtran.

**Vienes de:** [Módulo 13: Cognito: usuarios, inicio de sesión y tokens](/curso/cloud/13).

**Sigues con:** [Módulo 15: ECS y Fargate: contenedores en la nube](/curso/cloud/15).

## Punto de partida

Crea la carpeta, Floci y las variables. Los puertos 8080 y 8081 serán los de tus balanceadores.

`red/docker-compose.yml`

```yaml
name: aurora-red
services:
  floci:
    image: floci/floci:2.7.0
    container_name: floci
    ports: ["4566:4566", "8080:8080", "8081:8081"]
    volumes: ["/var/run/docker.sock:/var/run/docker.sock"]
  # Tres copias de una web que dice quién respondió. Harán de servidores detrás del balanceador
  web1: { image: "traefik/whoami:v1.12.0", container_name: web1, command: --name web1 }
  web2: { image: "traefik/whoami:v1.12.0", container_name: web2, command: --name web2 }
  nueva: { image: "traefik/whoami:v1.12.0", container_name: nueva, command: --name nueva }
```

```bash
cd ~/labs/cloud/aurora/red
docker rm -f floci > /dev/null 2>&1   # quita el Floci que haya quedado de otro módulo
docker compose up -d > /dev/null 2>&1
for i in $(seq 30); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
export AWS_ENDPOINT_URL=http://localhost:4566 AWS_DEFAULT_REGION=us-east-1 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test AWS_PAGER=
docker compose ps --format '{{.Service}}' | sort | tr '\n' ' '
```

```salida
floci nueva web1 web2 
```

## Aprende construyendo

### Tema 1: VPC con subredes públicas y privadas · Integración · 50 min

#### Explicación

Una **VPC** (*Virtual Private Cloud*) es tu red privada dentro de AWS, con su propio rango de direcciones, por ejemplo `10.0.0.0/16`. Dentro la divides en **subredes**, y cada una vive en una **zona de disponibilidad**, que es un centro de datos distinto.

Lo que hace **pública** a una subred no es su nombre ni una casilla: es su **tabla de rutas**. Si tiene una ruta `0.0.0.0/0` (cualquier destino) hacia un **Internet Gateway**, es pública. Si no la tiene, es **privada** y desde internet no se llega a ella.

El diseño habitual pone el balanceador en las públicas, y la aplicación y la base de datos en las privadas. Se usan al menos **dos zonas**: si un centro de datos falla, la otra sigue. Los balanceadores de aplicación de AWS lo exigen.

Un error frecuente es mirar `MapPublicIpOnLaunch` para saber si una subred es pública. Esa opción solo dice si las máquinas nuevas reciben una IP pública; sin la ruta, esa IP no sirve de nada.

#### Ejemplos

```animacion
cl14-vpc-subredes
```

**Ejemplo 1 · Crea la red completa**

`red/crear_red.sh`

```bash
#!/bin/bash
# Crea la VPC con dos subredes públicas y dos privadas, y guarda los identificadores en red.env
set -e
crear() { aws ec2 "$@" --output text; }
vpc=$(crear create-vpc --cidr-block 10.0.0.0/16 --query Vpc.VpcId)
puerta=$(crear create-internet-gateway --query InternetGateway.InternetGatewayId)
aws ec2 attach-internet-gateway --vpc-id "$vpc" --internet-gateway-id "$puerta"
subred() { # subred <nombre> <rango> <zona>
  crear create-subnet --vpc-id "$vpc" --cidr-block "$2" --availability-zone "us-east-1$3" \
    --tag-specifications "ResourceType=subnet,Tags=[{Key=Name,Value=$1}]" --query Subnet.SubnetId; }
pub1=$(subred publica-a 10.0.1.0/24 a);  pub2=$(subred publica-b 10.0.2.0/24 b)
priv1=$(subred privada-a 10.0.11.0/24 a); priv2=$(subred privada-b 10.0.12.0/24 b)
# Tabla aparte para las públicas. Las privadas se quedan con la principal, que no sale a internet
rutas=$(crear create-route-table --vpc-id "$vpc" --query RouteTable.RouteTableId)
aws ec2 create-route --route-table-id "$rutas" --destination-cidr-block 0.0.0.0/0 --gateway-id "$puerta" > /dev/null
for s in "$pub1" "$pub2"; do aws ec2 associate-route-table --route-table-id "$rutas" --subnet-id "$s" > /dev/null; done
printf 'vpc=%s\npub1=%s\npub2=%s\npriv1=%s\npriv2=%s\n' "$vpc" "$pub1" "$pub2" "$priv1" "$priv2" > red.env
echo "red creada: 1 VPC, 4 subredes, 2 zonas"
```

```bash
bash crear_red.sh
. ./red.env
aws ec2 describe-subnets --filters Name=vpc-id,Values=$vpc --query 'Subnets[].[Tags[0].Value,CidrBlock,AvailabilityZone]' --output text | sort
```

```salida
red creada: 1 VPC, 4 subredes, 2 zonas
privada-a	10.0.11.0/24	us-east-1a
privada-b	10.0.12.0/24	us-east-1b
publica-a	10.0.1.0/24	us-east-1a
publica-b	10.0.2.0/24	us-east-1b
```

**Ejemplo 2 · Comprueba cuáles son públicas, por su ruta**

`red/publicas.py`

```python
"""publicas.py <vpc>: dice qué subredes salen a internet siguiendo su tabla de rutas, que es lo único que cuenta."""
import json, subprocess, sys

def aws(*orden):
    return json.loads(subprocess.run(["aws", "ec2", *orden, "--filters", f"Name=vpc-id,Values={sys.argv[1]}", "--output", "json"],
                                     capture_output=True, text=True, check=True).stdout)

tablas = aws("describe-route-tables")["RouteTables"]
principal = next(t for t in tablas if any(a.get("Main") for a in t["Associations"]))

for s in sorted(aws("describe-subnets")["Subnets"], key=lambda s: s["CidrBlock"]):
    # Una subred sin tabla propia usa la principal
    tabla = next((t for t in tablas if any(a.get("SubnetId") == s["SubnetId"] for a in t["Associations"])), principal)
    sale = any(r.get("DestinationCidrBlock") == "0.0.0.0/0" and r.get("GatewayId", "").startswith("igw-") for r in tabla["Routes"])
    nombre = next((e["Value"] for e in s.get("Tags", []) if e["Key"] == "Name"), "?")
    print(f"{nombre:10s} {'PÚBLICA' if sale else 'privada'}  (MapPublicIpOnLaunch={s['MapPublicIpOnLaunch']})")
```

```bash
python3 publicas.py $vpc
```

```salida
publica-a  PÚBLICA  (MapPublicIpOnLaunch=False)
privada-a  privada  (MapPublicIpOnLaunch=False)
privada-b  privada  (MapPublicIpOnLaunch=False)
publica-b  PÚBLICA  (MapPublicIpOnLaunch=False)
```

Las cuatro dicen `MapPublicIpOnLaunch=False`, y sin embargo dos son públicas. Si hubieras mirado esa casilla, habrías concluido mal.

#### Comprueba que funciona

1. Dibuja en papel qué pondrías en cada una para una tienda: balanceador, API, base de datos y caché.
2. **Rompe y comprueba · 3 min:** predice qué pasa si agregas la ruta a la tabla **principal**. Ejecuta `t=$(aws ec2 describe-route-tables --filters Name=vpc-id,Values=$vpc Name=association.main,Values=true --query 'RouteTables[0].RouteTableId' --output text)` y luego `aws ec2 create-route --route-table-id $t --destination-cidr-block 0.0.0.0/0 --gateway-id $(aws ec2 describe-internet-gateways --query 'InternetGateways[?Attachments[0].VpcId==`'$vpc'`].InternetGatewayId' --output text)`. Repite `publicas.py`: las cuatro son públicas, también la de la base de datos. Quita la ruta con `aws ec2 delete-route --route-table-id $t --destination-cidr-block 0.0.0.0/0`.

**Si no ves eso:** si `aws` dice que no encuentra el endpoint, faltan las variables del «Punto de partida» en esta terminal.

### Tema 2: Grupos de seguridad: permitir solo lo necesario · Integración · 45 min

#### Explicación

Una subred privada evita que se llegue **desde internet**. Falta controlar lo que pasa **dentro** de la VPC. El **grupo de seguridad** es un cortafuegos que se pega a cada recurso y dice quién puede entrar y por qué puerto. Tiene memoria: si dejó entrar una petición, la respuesta sale sola.

La buena práctica es **encadenar grupos** en lugar de escribir direcciones IP. El balanceador acepta a internet; la API acepta solo al grupo del balanceador; la base acepta solo al grupo de la API. Si mañana hay diez copias de la API, la regla no cambia.

Todo lo que no está permitido se rechaza. No existe una regla para «denegar»: para eso están las **ACL de red**, que actúan sobre la subred entera y se usan poco.

#### Ejemplos

```animacion
cl14-vpc-sg
```

**Ejemplo 1 · La cadena: internet → balanceador → API → base**

`red/crear_grupos.sh`

```bash
#!/bin/bash
# Tres grupos encadenados. Agrega sus identificadores a red.env
set -e
. ./red.env
grupo() { aws ec2 create-security-group --vpc-id "$vpc" --group-name "$1" --description "$2" --query GroupId --output text; }
sg_balanceador=$(grupo balanceador 'Recibe a internet'); sg_api=$(grupo api 'Solo desde el balanceador'); sg_base=$(grupo base 'Solo desde la API')
aws ec2 authorize-security-group-ingress --group-id "$sg_balanceador" --protocol tcp --port 443 --cidr 0.0.0.0/0 > /dev/null
aws ec2 authorize-security-group-ingress --group-id "$sg_api" --protocol tcp --port 80 --source-group "$sg_balanceador" > /dev/null
aws ec2 authorize-security-group-ingress --group-id "$sg_base" --protocol tcp --port 5432 --source-group "$sg_api" > /dev/null
printf 'sg_balanceador=%s\nsg_api=%s\nsg_base=%s\n' "$sg_balanceador" "$sg_api" "$sg_base" >> red.env
echo "tres grupos encadenados"
```

`red/quien_entra.py`

```python
"""quien_entra.py <vpc>: por cada grupo, quién puede entrar y por dónde. Falla si algo sensible está abierto a todos."""
import json, subprocess, sys

datos = json.loads(subprocess.run(["aws", "ec2", "describe-security-groups", "--filters", f"Name=vpc-id,Values={sys.argv[1]}",
                                   "--output", "json"], capture_output=True, text=True, check=True).stdout)["SecurityGroups"]
nombres = {g["GroupId"]: g["GroupName"] for g in datos}
PUBLICOS = {80, 443}                     # lo único que tiene sentido abrir a cualquiera
peligros = 0
for g in sorted(datos, key=lambda g: g["GroupName"]):
    if g["GroupName"] == "default":
        continue
    for r in g["IpPermissions"]:
        puerto = r.get("FromPort", "todos")
        for origen in r.get("UserIdGroupPairs", []):
            print(f"{g['GroupName']:12s} <- grupo {nombres[origen['GroupId']]}, puerto {puerto}")
        for origen in r.get("IpRanges", []):
            abierto = origen["CidrIp"] == "0.0.0.0/0" and puerto not in PUBLICOS
            peligros += abierto
            print(f"{g['GroupName']:12s} <- {origen['CidrIp']}, puerto {puerto}{'   PELIGRO: abierto a todo internet' if abierto else ''}")
sys.exit(bool(peligros))
```

```bash
bash crear_grupos.sh
. ./red.env
python3 quien_entra.py $vpc && echo "revisión aprobada"
```

```salida
tres grupos encadenados
api          <- grupo balanceador, puerto 80
balanceador  <- 0.0.0.0/0, puerto 443
base         <- grupo api, puerto 5432
revisión aprobada
```

**Ejemplo 2 · Alguien abre la base «un momento»**

```bash
aws ec2 authorize-security-group-ingress --group-id $sg_base --protocol tcp --port 5432 --cidr 0.0.0.0/0 > /dev/null
python3 quien_entra.py $vpc | grep base || true
python3 quien_entra.py $vpc > /dev/null || echo "revisión rechazada"
aws ec2 revoke-security-group-ingress --group-id $sg_base --protocol tcp --port 5432 --cidr 0.0.0.0/0 > /dev/null
python3 quien_entra.py $vpc > /dev/null && echo "corregido"
```

```salida
base         <- grupo api, puerto 5432
base         <- 0.0.0.0/0, puerto 5432   PELIGRO: abierto a todo internet
revisión rechazada
corregido
```

La regla correcta seguía ahí, pero la nueva la volvía inútil: las reglas se **suman**, y basta una abierta. El código de salida permite poner esta revisión en la integración continua.

#### Comprueba que funciona

1. Agrega un grupo `cache` para Redis que solo acepte a la API en el puerto 6379, y confírmalo con `quien_entra.py`.
2. **Rompe y comprueba · 2 min:** predice qué dice la revisión si abres el puerto 22 a `0.0.0.0/0` en el grupo `api`. Hazlo, léelo y quítalo. Para administrar servidores sin abrir el 22 existe *Session Manager*.

**Si no ves eso:** si dice `InvalidGroup.Duplicate`, ya habías creado los grupos: borra la carpeta de Floci con `docker compose down` y empieza en el «Punto de partida».

### Tema 3: ALB: balanceo de carga en capa 7 · Integración · 60 min

#### Explicación

Un **balanceador de carga** recibe las peticiones y las reparte entre varias copias de tu aplicación. Así atiendes a más gente y, si una copia cae, nadie lo nota.

El **ALB** (*Application Load Balancer*) trabaja en **capa 7**: entiende HTTP. Tiene tres piezas:

- **Oyente** (*listener*): el puerto donde escucha, y qué hacer por defecto.
- **Grupo de destinos** (*target group*): las copias y su **comprobación de salud**, una petición periódica. Solo las sanas reciben tráfico.
- **Reglas**: deciden el destino según la ruta, el dominio o una cabecera.

Además puede repartir por **pesos** entre dos grupos. Eso permite un lanzamiento **canario**: el 10 % va a la versión nueva y, si falla, se vuelve atrás cambiando un número.

Por defecto el ALB reparte por turnos. En cada grupo puedes cambiarlo a **menos peticiones pendientes** (`least_outstanding_requests`), mejor cuando unas tardan mucho más que otras. Los algoritmos se comparan con mediciones en el curso de Docker, módulo 15.

#### Ejemplos

```animacion
cl14-alb
```

**Ejemplo 1 · Dos copias detrás de un ALB**

`red/crear_alb.sh`

```bash
#!/bin/bash
# Crea el ALB, dos grupos de destinos y un oyente en el 8080. Guarda los identificadores en red.env
set -e
. ./red.env
ip() { docker inspect "$1" --format '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}'; }
grupo() { aws elbv2 create-target-group --name "$1" --protocol HTTP --port 80 --vpc-id "$vpc" --target-type ip --health-check-path /health \
  --health-check-interval-seconds 5 --healthy-threshold-count 2 --unhealthy-threshold-count 2 --query 'TargetGroups[0].TargetGroupArn' --output text; }
alb=$(aws elbv2 create-load-balancer --name tienda --type application --subnets "$pub1" "$pub2" --security-groups "$sg_balanceador" \
  --query 'LoadBalancers[0].LoadBalancerArn' --output text)
estable=$(grupo estable); canario=$(grupo canario)
aws elbv2 register-targets --target-group-arn "$estable" --targets Id="$(ip web1)",Port=80 Id="$(ip web2)",Port=80
aws elbv2 register-targets --target-group-arn "$canario" --targets Id="$(ip nueva)",Port=80
oyente=$(aws elbv2 create-listener --load-balancer-arn "$alb" --protocol HTTP --port 8080 \
  --default-actions Type=forward,TargetGroupArn="$estable" --query 'Listeners[0].ListenerArn' --output text)
printf 'alb=%s\nestable=%s\ncanario=%s\noyente=%s\n' "$alb" "$estable" "$canario" "$oyente" >> red.env
```

`red/contar.sh`

```bash
#!/bin/bash
# contar.sh <puerto> <veces> [ruta]: cuántas peticiones atendió cada copia
for i in $(seq "$2"); do curl -s -m 3 "localhost:$1${3:-/}" | grep '^Name:' || echo 'Name: ERROR'; done | sort | uniq -c | awk '{printf "%s=%s ", $3, $1}'; echo
```

`red/esperar_salud.sh`

```bash
#!/bin/bash
# esperar_salud.sh <grupo> <estado> <cantidad>: espera hasta 60 s a que haya esa cantidad de destinos en ese estado
for i in $(seq 60); do
  n=$(aws elbv2 describe-target-health --target-group-arn "$1" --query "length(TargetHealthDescriptions[?TargetHealth.State=='$2'])" --output text)
  [ "$n" = "$3" ] && exit 0
  sleep 1
done
echo "tras 60 s hay $n destinos en estado $2, no $3"; exit 1
```

```bash
bash crear_alb.sh
. ./red.env
bash esperar_salud.sh $estable healthy 2
aws elbv2 describe-target-health --target-group-arn $estable --query 'TargetHealthDescriptions[].TargetHealth.State' --output text
bash contar.sh 8080 20
curl -s localhost:8080/ | grep -E '^X-Forwarded-(Proto|Port)' | tr -d '\r'
```

```salida
healthy	healthy
web1=10 web2=10 
X-Forwarded-Port: 8080
X-Forwarded-Proto: http
```

El tráfico se reparte y la aplicación recibe en cabeceras los datos de la conexión original. Eso solo es posible porque el ALB abre la petición.

**Ejemplo 2 · Una copia se cae**

```bash
docker stop web2 > /dev/null
bash esperar_salud.sh $estable unhealthy 1
aws elbv2 describe-target-health --target-group-arn $estable --query 'TargetHealthDescriptions[].TargetHealth.State' --output text | tr '\t' '\n' | sort
bash contar.sh 8080 20
docker start web2 > /dev/null
```

```salida
healthy
unhealthy
web1=20 
```

Ningún error: el balanceador la sacó solo. El intervalo y los umbrales deciden cuánto tarda: con 5 segundos y dos fallos, entre 10 y 20. Durante ese rato algunas peticiones sí pueden fallar; por eso el ejemplo espera a que el estado cambie en vez de contar segundos.

**Ejemplo 3 · Reglas por ruta y lanzamiento canario**

```bash
aws elbv2 create-rule --listener-arn $oyente --priority 10 --conditions Field=path-pattern,Values='/vista-previa/*' --actions Type=forward,TargetGroupArn=$canario > /dev/null
echo "vista previa: $(bash contar.sh 8080 5 /vista-previa/inicio)"
aws elbv2 modify-listener --listener-arn $oyente --default-actions "[{\"Type\":\"forward\",\"ForwardConfig\":{\"TargetGroups\":[{\"TargetGroupArn\":\"$estable\",\"Weight\":90},{\"TargetGroupArn\":\"$canario\",\"Weight\":10}]}}]" > /dev/null
sleep 8
bash contar.sh 8080 200 | grep -oE 'nueva=[0-9]+' | cut -d= -f2 | awk '{print ($1 >= 8 && $1 <= 36) ? "la versión nueva recibió cerca del 10 %" : "reparto inesperado: " $1}'
```

```salida
vista previa: nueva=5 
la versión nueva recibió cerca del 10 %
```

El reparto por pesos es al azar, así que la cifra exacta cambia en cada prueba. Lo que importa es la proporción.

#### Comprueba que funciona

1. **Rompe y comprueba · 3 min:** predice qué recibe el cliente si caen **todas** las copias. Vuelve a enviar todo al grupo estable con `aws elbv2 modify-listener --listener-arn $oyente --default-actions Type=forward,TargetGroupArn=$estable`, detén las dos con `docker stop web1 web2`, corre `bash esperar_salud.sh $estable unhealthy 2` y luego `bash contar.sh 8080 5`: sale `ERROR=5`, y `curl -i localhost:8080/` responde `504`. El balanceador sigue en pie, pero no tiene a quién enviar. Enciéndelas con `docker start web1 web2`.

**Si no ves eso:** si las copias salen `unhealthy`, sus IP cambiaron al reiniciar los contenedores: regístralas otra vez con `register-targets`.

### Tema 4: NLB, Route 53 y cómo elegir · Experto · 50 min

#### Explicación

El **NLB** (*Network Load Balancer*) trabaja en **capa 4**: reenvía conexiones TCP o UDP sin mirar qué llevan. Es el indicado para bases de datos, juegos, MQTT o latencias muy bajas, y puede tener una **IP fija**. No conoce rutas ni cabeceras, porque nunca abre el contenido.

Antes de llegar a cualquier balanceador, el cliente pregunta por un **nombre**. **Route 53** es el DNS de AWS y también puede repartir, entre regiones enteras:

| Política | Cómo responde |
|---|---|
| **Ponderada** | Según pesos, por ejemplo 90 y 10 |
| **Por latencia** | La región que responde más rápido a ese usuario |
| **Conmutación por error** | La principal; la de respaldo solo si la principal no está sana |
| **Geolocalización** | Según el país del usuario |

El DNS tiene un límite: la respuesta se guarda en caché durante su **TTL**. Si pones 300 segundos, un cambio puede tardar cinco minutos en llegar a todos. Por eso el DNS reparte entre regiones y el balanceador, entre copias.

#### Ejemplos

```animacion
cl14-nlb
```

**Ejemplo 1 · La misma web detrás de un NLB**

```bash
ip1=$(docker inspect web1 --format '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}')
nlb=$(aws elbv2 create-load-balancer --name tcp --type network --subnets $pub1 $pub2 --query 'LoadBalancers[0].LoadBalancerArn' --output text)
tcp=$(aws elbv2 create-target-group --name tcp --protocol TCP --port 80 --vpc-id $vpc --target-type ip --health-check-interval-seconds 5 --query 'TargetGroups[0].TargetGroupArn' --output text)
aws elbv2 register-targets --target-group-arn $tcp --targets Id=$ip1,Port=80
aws elbv2 create-listener --load-balancer-arn $nlb --protocol TCP --port 8081 --default-actions Type=forward,TargetGroupArn=$tcp > /dev/null
sleep 8
echo "ALB: $(curl -s localhost:8080/ | grep -c '^X-Forwarded') cabeceras del cliente original"
echo "NLB: $(curl -s localhost:8081/ | grep -c '^X-Forwarded') cabeceras del cliente original"
aws elbv2 create-rule --listener-arn $(aws elbv2 describe-listeners --load-balancer-arn $nlb --query 'Listeners[0].ListenerArn' --output text) --priority 1 --conditions Field=path-pattern,Values='/admin/*' --actions Type=forward,TargetGroupArn=$tcp > /dev/null 2>&1 && echo "Floci acepta una regla por ruta en el NLB; AWS real la rechaza" || echo "un NLB no admite reglas por ruta"
```

```salida
ALB: 3 cabeceras del cliente original
NLB: 0 cabeceras del cliente original
Floci acepta una regla por ruta en el NLB; AWS real la rechaza
```

La respuesta llega igual, pero la aplicación no recibe ninguna cabecera: el NLB no puede agregarlas sin abrir la petición.

**Ejemplo 2 · Un nombre con dos respuestas**

`red/ponderado.json`

```json
{
  "Changes": [
    { "Action": "UPSERT", "ResourceRecordSet": { "Name": "www.aurora.test", "Type": "A", "SetIdentifier": "virginia", "Weight": 90,
      "TTL": 60, "ResourceRecords": [{ "Value": "192.0.2.10" }] } },
    { "Action": "UPSERT", "ResourceRecordSet": { "Name": "www.aurora.test", "Type": "A", "SetIdentifier": "sao-paulo", "Weight": 10,
      "TTL": 60, "ResourceRecords": [{ "Value": "198.51.100.20" }] } }
  ]
}
```

```bash
zona=$(aws route53 create-hosted-zone --name aurora.test --caller-reference aurora-1 --query HostedZone.Id --output text)
aws route53 change-resource-record-sets --hosted-zone-id $zona --change-batch file://ponderado.json --query ChangeInfo.Status --output text
aws route53 list-resource-record-sets --hosted-zone-id $zona --query "ResourceRecordSets[?Type=='A'].[SetIdentifier,Weight,TTL,ResourceRecords[0].Value]" --output text | sort
docker compose down > /dev/null 2>&1
```

```salida
INSYNC
sao-paulo	10	60	198.51.100.20
virginia	90	60	192.0.2.10
```

Aquí solo compruebas la configuración: Floci guarda los registros pero no responde consultas DNS con ellos. En AWS, nueve de cada diez consultas recibirían la dirección de Virginia.

#### Comprueba que funciona

1. Elige balanceador para tres casos: una tienda web, un servidor PostgreSQL y una API usada en América y Europa. Compáralo con la tabla.

2. **Rompe y comprueba · 2 min:** predice cuánto tarda en notarse un cambio con `TTL` de 86400. Son hasta 24 horas: por eso se baja el TTL **antes** de una migración, no el mismo día.

**Si no ves eso:** si el puerto 8081 no responde, espera a que el destino esté sano: `aws elbv2 describe-target-health --target-group-arn $tcp`.

**Para ir más allá:** [Subredes de una VPC](https://docs.aws.amazon.com/vpc/latest/userguide/configure-subnets.html) · [Application Load Balancer](https://docs.aws.amazon.com/elasticloadbalancing/latest/application/introduction.html) · [Network Load Balancer](https://docs.aws.amazon.com/elasticloadbalancing/latest/network/introduction.html) · [Políticas de Route 53](https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/routing-policy.html)

### Tema 5: Conectar redes: peering, Transit Gateway y VPN · Experto · 40 min

#### Explicación

Cada VPC está aislada. Para unir **dos** basta *peering*; con muchas, el número de conexiones se dispara y se usa un **Transit Gateway**, un concentrador al que se conecta cada red. Las tablas de rutas deciden qué tráfico va por él.

Para unir tu oficina hay dos caminos: **VPN Site-to-Site** (túneles cifrados por Internet, rápida de montar) y **Direct Connect** (línea dedicada, estable y cara). Las redes que se conectan no pueden tener direcciones solapadas.

#### Ejemplos

```animacion
clx-tgw
```

**Preparación**

```bash
mkdir -p ~/labs/cloud/extra/tgw && cd ~/labs/cloud/extra/tgw
docker start floci 2>/dev/null || docker run -d --name floci -p 4566:4566 floci/floci:2.7.0
for i in $(seq 30); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
export AWS_ENDPOINT_URL=http://localhost:4566 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test AWS_DEFAULT_REGION=us-east-1
```

```bash
VPC=$(aws ec2 create-vpc --cidr-block 10.1.0.0/16 --query Vpc.VpcId --output text)
SUB=$(aws ec2 create-subnet --vpc-id $VPC --cidr-block 10.1.1.0/24 --query Subnet.SubnetId --output text)
T=$(aws ec2 create-transit-gateway --query TransitGateway.TransitGatewayId --output text)
aws ec2 create-transit-gateway-vpc-attachment --transit-gateway-id $T --vpc-id $VPC --subnet-ids $SUB --query TransitGatewayVpcAttachment.State --output text
RT=$(aws ec2 create-route-table --vpc-id $VPC --query RouteTable.RouteTableId --output text)
aws ec2 create-route --route-table-id $RT --destination-cidr-block 10.2.0.0/16 --transit-gateway-id $T --query Return --output text
aws ec2 describe-route-tables --route-table-ids $RT --query 'RouteTables[0].Routes[].[DestinationCidrBlock,State]' --output text
aws ec2 create-customer-gateway --type ipsec.1 --public-ip 203.0.113.10 --bgp-asn 65000 --query CustomerGateway.State --output text
```

```salida
available
True
10.1.0.0/16	active
10.2.0.0/16	active
available
```

El *customer gateway* describe el router de tu oficina. El emulador no crea túneles VPN, así que la conexión en sí no se probó.

#### Comprueba que funciona

1. La tabla tiene la ruta local y la que sale por el Transit Gateway.
2. **Rompe y comprueba · 3 min:** ejecuta `aws ec2 create-vpn-connection` en este emulador y lee el error `UnsupportedOperation`: verificar qué admite un emulador evita creer que algo quedó probado.

**Si no ves eso:** sin las variables `export`, los comandos irían a tu cuenta real de AWS.

## Autoevaluación del capítulo

```practica
id: cl14-subred-privada
pregunta: ¿Qué hace que una subred sea privada, es decir, que no se llegue a ella desde internet?
opciones:
- Su nombre termina en «privada»
- [x] No tiene ruta hacia un Internet Gateway
- Está en otra región
- Tiene menos direcciones IP
paso: Una subred pública enruta hacia un Internet Gateway; una privada no.
paso: Sin esa ruta de entrada, lo que vive en la subred no es alcanzable desde internet. Esa es la diferencia.
```

```practica
id: cl14-sg-origen
pregunta: Solo la API debe conectarse al puerto 5432 de la base. ¿Desde dónde permite ese puerto el grupo de seguridad de la base?
opciones:
- Desde cualquier dirección, 0.0.0.0/0
- Desde la IP actual de la API
- [x] Desde el grupo de seguridad de la API
- Desde el Internet Gateway
paso: Permitir por rango de IPs es frágil y deja entrar a cualquier recurso de ese rango.
paso: Permitir desde el grupo de la API acota el acceso exactamente a los recursos de ese grupo. Esa es la práctica correcta.
```

```practica
id: cl14-alb-nlb
pregunta: Necesitas repartir conexiones a PostgreSQL entre réplicas. ¿Qué balanceador corresponde?
opciones:
- ALB, porque entiende rutas
- [x] NLB, porque reenvía TCP sin abrirlo
- CloudFront
- Ninguno, una base no se puede balancear
pista: ¿PostgreSQL habla HTTP?
paso: El ALB solo entiende HTTP y HTTPS.
paso: El NLB trabaja en capa 4 y acepta cualquier protocolo sobre TCP.
```

## Qué sigue

En el **Módulo 15** reemplazas las copias que encendiste a mano por contenedores que ECS mantiene vivos y registra solo en el balanceador.
