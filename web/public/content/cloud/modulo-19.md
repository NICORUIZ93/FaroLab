# Módulo 19: Contenedores en serio: ECR, EKS y autoescalado

**Objetivo:** guardar tus imágenes en un registro privado, desplegarlas en un Kubernetes administrado y lograr que la aplicación crezca sola cuando llega más trabajo y se repare cuando algo muere.

**Vienes de:** [Módulo 18: El mapa completo: todos los servicios de AWS en Floci](/curso/cloud/18).

En el módulo 15 corriste contenedores con ECS usando imágenes públicas. Falta lo que usa una empresa: imágenes propias y privadas, la alternativa con Kubernetes y el crecimiento automático.

Necesitas Docker, la AWS CLI, `kubectl` y unos 4 GB de memoria libre, porque el tema 2 arranca un Kubernetes real.

## Punto de partida

`contenedores/docker-compose.yml`

```yaml
name: aurora-contenedores
services:
  floci:
    image: floci/floci:2.7.0
    container_name: floci
    ports: ["4566:4566"]
    environment:
      FLOCI_SERVICES_ECR_URI_STYLE: path   # direcciones de imagen que empiezan por localhost:4566
    volumes: ["/var/run/docker.sock:/var/run/docker.sock"]
    network_mode: bridge
```

```bash
cd ~/labs/cloud/aurora/contenedores
docker rm -f floci > /dev/null 2>&1   # quita el Floci que haya quedado de otro módulo
docker compose up -d > /dev/null 2>&1
for i in $(seq 40); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
export AWS_ENDPOINT_URL=http://localhost:4566 AWS_DEFAULT_REGION=us-east-1 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test AWS_PAGER=
echo listo
```

```salida
listo
```

## Aprende construyendo

### Tema 1: ECR: tu registro privado de imágenes · Integración · 45 min

#### Explicación

Una imagen que construyes en tu computador no le sirve a un servidor: alguien tiene que guardarla donde el servidor la pueda descargar. Eso es un **registro**. Docker Hub es uno público; **ECR** (*Elastic Container Registry*) es el privado de AWS.

Cada aplicación tiene un **repositorio**, y dentro cada versión lleva una **etiqueta**, como `1.0`. La dirección completa dice todo: registro, repositorio y etiqueta.

No se entra con usuario y contraseña fijos. Pides a AWS una contraseña que vence a las 12 horas y se la pasas a Docker. Así, una clave filtrada deja de servir pronto.

La decisión más importante es la **inmutabilidad**. Con ella, nadie puede reemplazar la etiqueta `1.0`. Sin ella, dos servidores con «la misma versión» pueden correr programas distintos, y volver atrás no garantiza nada. La etiqueta `latest` tiene justo ese problema.

#### Ejemplos

```animacion
cl19-ecr
```

**Ejemplo 1 · Crear el repositorio y entrar**

```bash
aws ecr create-repository --repository-name tienda --image-tag-mutability IMMUTABLE --query repository.repositoryUri --output text | tee repo.txt
aws ecr get-login-password | docker login --username AWS --password-stdin localhost:4566 2>&1 | grep Succeeded
```

```salida
localhost:4566/000000000000/us-east-1/tienda
Login Succeeded
```

En AWS la dirección sería `000000000000.dkr.ecr.us-east-1.amazonaws.com/tienda`. El resto es igual.

**Ejemplo 2 · Construir y publicar dos versiones**

La aplicación es una web mínima que responde quién la atendió:

`contenedores/Dockerfile`

```dockerfile
# Fija el tag exacto de la imagen base para builds reproducibles; ARG inyecta la versión sin editar el archivo.
FROM traefik/whoami:v1.12.0
ARG VERSION=desarrollo
ENV WHOAMI_NAME=tienda-$VERSION
```

`contenedores/publicar.sh`

```bash
#!/bin/bash
# publicar.sh <versión>: construye la imagen y la sube a ECR
repo=$(cat repo.txt)
docker build -q --build-arg VERSION="$1" -t "$repo:$1" . > /dev/null
salida=$(docker push "$repo:$1" 2>&1) && echo "publicada $1" || echo "rechazada $1: $(echo "$salida" | grep -oE 'the tag is immutable|not found|denied' | head -1)"
```

```bash
bash publicar.sh 1.0
bash publicar.sh 2.0
aws ecr describe-images --repository-name tienda --query 'imageDetails[?imageTags].imageTags[]' --output text | tr '\t' '\n' | sort
```

```salida
publicada 1.0
publicada 2.0
1.0
2.0
```

**Ejemplo 3 · Intentar reescribir una versión**

```bash
echo '# un cambio cualquiera' >> Dockerfile; echo 'LABEL cambio=si' >> Dockerfile
bash publicar.sh 1.0
```

```salida
rechazada 1.0: the tag is immutable
```

ECR lo rechaza. La corrección es publicar `1.1`, no tocar lo que ya está en producción.

#### Comprueba que funciona

1. Ejecuta los tres ejemplos.
2. Borra tu copia local y descárgala del registro: `docker rmi $(cat repo.txt):2.0` y luego `docker pull $(cat repo.txt):2.0`.
3. **Rompe y comprueba · 3 min:** predice qué pasa si publicas en un repositorio que no existe: `docker tag $(cat repo.txt):2.0 $(cat repo.txt)-nueva:1.0` y `docker push $(cat repo.txt)-nueva:1.0`. Falla: a diferencia de Docker Hub, ECR no crea repositorios al publicar.

**Si no ves eso:** si `docker login` falla, revisa que el puerto 4566 responda. En AWS, «no basic auth credentials» significa que la contraseña venció: vuelve a entrar.

### Tema 2: EKS: Kubernetes administrado · Integración · 60 min

#### Explicación

Kubernetes tiene dos partes: el **plano de control**, que decide, y los **nodos**, que ejecutan. Mantener el plano de control es lo difícil: copias, certificados, actualizaciones. **EKS** se encarga de eso y tú pones las aplicaciones.

¿ECS o EKS? ECS es más simple, y su plano de control no se cobra. EKS cobra una tarifa por hora por cada clúster, aunque esté vacío. Elige EKS si el equipo ya sabe Kubernetes, si usas herramientas de ese mundo como Helm, o si necesitas lo mismo en otra nube. Si empiezas de cero con dos servicios, ECS.

Lo que más confunde es el acceso. Hay **dos** controles: IAM dice **quién eres** y Kubernetes dice **qué puedes hacer** dentro del clúster. Tener permisos en AWS no te deja entrar, y por eso `kubectl` responde `Unauthorized` a administradores de la cuenta.

Si Kubernetes es nuevo para ti, haz antes los tres primeros capítulos del curso de Kubernetes: aquí solo usamos `Deployment` y `kubectl`.

#### Ejemplos

```animacion
cl19-eks
```

**Ejemplo 1 · Crear el clúster**

`contenedores/confianza-eks.json`

```json
{
  "Version": "2012-10-17",
  "Statement": [{ "Effect": "Allow", "Principal": { "Service": "eks.amazonaws.com" }, "Action": "sts:AssumeRole" }]
}
```

```bash
aws iam create-role --role-name plano-de-control --assume-role-policy-document file://confianza-eks.json > /dev/null
subredes=$(aws ec2 describe-subnets --query 'Subnets[:2].SubnetId' --output text | tr '\t' ',')
aws eks create-cluster --name aurora --role-arn arn:aws:iam::000000000000:role/plano-de-control --resources-vpc-config subnetIds=$subredes --query cluster.status
aws eks wait cluster-active --name aurora
aws eks describe-cluster --name aurora --query cluster.status
```

```salida
"CREATING"
"ACTIVE"
```

Pide al menos dos subredes: el plano de control vive en dos zonas. En AWS tarda unos 10 minutos.

**Ejemplo 2 · Entrar**

`update-kubeconfig` escribe la conexión. No guarda ninguna contraseña: cada vez que usas `kubectl`, pide una ficha temporal a AWS con **tu** identidad.

`contenedores/crear_dev.sh`

```bash
#!/bin/bash
# Crea la usuaria de IAM «dev» y deja sus claves en dev.env
aws iam create-user --user-name dev > /dev/null
aws iam create-access-key --user-name dev --query 'AccessKey.[AccessKeyId, SecretAccessKey]' --output text |
  while read -r id clave; do printf 'export AWS_ACCESS_KEY_ID=%s AWS_SECRET_ACCESS_KEY=%s\n' "$id" "$clave"; done > dev.env
```

```bash
export KUBECONFIG=$PWD/kubeconfig
aws eks update-kubeconfig --name aurora | grep -o 'cluster/aurora'
kubectl get nodes 2>&1 | tail -1
bash crear_dev.sh
. ./dev.env
aws sts get-caller-identity --query Arn --output text
for i in $(seq 40); do kubectl get nodes 2> /dev/null | grep -q ' Ready' && break; sleep 3; done; kubectl get nodes --no-headers | awk '{print $2}'
```

```salida
cluster/aurora
error: You must be logged in to the server (Unauthorized)
arn:aws:iam::000000000000:user/dev
Ready
```

Con las claves `test` no entras: no corresponden a nadie. Con una usuaria real de la cuenta, sí. En AWS sería más estricto: a `dev` habría que darle una **entrada de acceso** (`aws eks create-access-entry`). Floci deja entrar como administradora a cualquier usuaria de la cuenta.

**Ejemplo 3 · Desplegar la imagen de tu registro**

```bash
kubectl create deployment tienda --image=$(cat repo.txt):1.0 --replicas=2
kubectl rollout status deployment/tienda --timeout=180s | tail -1
kubectl set image deployment/tienda whoami=$(cat repo.txt):2.0 2>&1 | head -1
kubectl get deployment tienda -o jsonpath='{.spec.template.spec.containers[0].name}'; echo
```

```salida
deployment.apps/tienda created
deployment "tienda" successfully rolled out
error: unable to find container named "whoami"
tienda
```

El cambio de versión falló a propósito. `kubectl create deployment` le pone al contenedor el nombre de la imagen, `tienda`, no `whoami`. Con el nombre correcto:

```bash
kubectl set image deployment/tienda tienda=$(cat repo.txt):2.0
kubectl rollout status deployment/tienda --timeout=120s | tail -1
kubectl get --raw /api/v1/namespaces/default/pods/$(kubectl get pod -l app=tienda -o jsonpath='{.items[0].metadata.name}'):80/proxy/ | head -1
```

```salida
deployment.apps/tienda image updated
deployment "tienda" successfully rolled out
Name: tienda-2.0
```

La última orden le pide la página a un Pod a través del clúster: responde la versión 2.0, que salió de tu registro privado.

#### Comprueba que funciona

1. Ejecuta los tres ejemplos.
2. Mira el clúster por dentro con `kubectl get pods -A` y su contenedor con `docker ps`: es un k3s, un Kubernetes real y liviano.
3. **Rompe y comprueba · 4 min:** predice qué pasa con la tienda si despliegas una versión que no existe: `kubectl set image deployment/tienda tienda=$(cat repo.txt):9.9`. Espera 20 segundos y mira `kubectl get pods`: el Pod nuevo queda en `ErrImagePull` o `ImagePullBackOff`, y los viejos siguen `Running`. Vuelve atrás con `kubectl rollout undo deployment/tienda`.

**Si no ves eso:** si el clúster no pasa de `CREATING`, mira `docker logs floci-aws-eks-aurora`. Dos causas comunes: poco espacio en disco (Kubernetes exige un 10 % libre) o un Linux antiguo con cgroup v1.

### Tema 3: Crecer solo: autoescalado de servicios · Integración · 50 min

#### Explicación

Tener siempre las copias del peor día sale caro; tener pocas te tumba en una promoción. El **autoescalado** ajusta la cantidad según una medida.

La forma recomendada es **seguir un objetivo**: dices «mantén la CPU cerca del 50 %» y AWS calcula cuántas copias hacen falta. Si dos copias están al 100 %, necesitas cuatro. Funciona como el termostato de una casa.

Siempre se ponen dos límites. El **mínimo** te protege de una falla: con uno, cualquier caída es un corte. El **máximo** protege tu bolsillo: un error que consuma CPU sin parar podría crear copias sin fin.

Crecer es rápido y reducir es lento, a propósito. Quitar copias al primer respiro haría que el sistema subiera y bajara todo el día.

La CPU no siempre es la medida correcta. Un programa que procesa una cola pasa el tiempo esperando: su CPU es baja aunque haya diez mil mensajes. Ahí se escala por el largo de la cola.

#### Ejemplos

```animacion
cl19-autoescalado
```

**Ejemplo 1 · Un servicio con límites y objetivo**

`contenedores/tarea.json`

```json
{
  "family": "tienda",
  "networkMode": "bridge",
  "containerDefinitions": [{ "name": "tienda", "image": "traefik/whoami:v1.12.0", "memory": 64 }]
}
```

`contenedores/objetivo.json`

```json
{
  "TargetValue": 50,
  "PredefinedMetricSpecification": { "PredefinedMetricType": "ECSServiceAverageCPUUtilization" },
  "ScaleOutCooldown": 30,
  "ScaleInCooldown": 300
}
```

`contenedores/copias.sh`

```bash
#!/bin/bash
# Muestra cuántas copias se piden y cuántas corren
aws ecs describe-services --cluster aurora --services tienda --query 'services[0].[desiredCount, runningCount]' --output text | awk '{print "pedidas: " $1 " · corriendo: " $2}'
```

```bash
aws ecs create-cluster --cluster-name aurora > /dev/null
aws ecs register-task-definition --cli-input-json file://tarea.json > /dev/null
aws ecs create-service --cluster aurora --service-name tienda --task-definition tienda --desired-count 1 > /dev/null
aws application-autoscaling register-scalable-target --service-namespace ecs --resource-id service/aurora/tienda --scalable-dimension ecs:service:DesiredCount --min-capacity 1 --max-capacity 4 > /dev/null
aws application-autoscaling put-scaling-policy --policy-name cpu-al-50 --service-namespace ecs --resource-id service/aurora/tienda --scalable-dimension ecs:service:DesiredCount --policy-type TargetTrackingScaling --target-tracking-scaling-policy-configuration file://objetivo.json --query 'Alarms[].AlarmName' --output text | grep -oE 'Alarm(High|Low)' 
sleep 10; bash copias.sh
```

```salida
AlarmHigh
AlarmLow
pedidas: 1 · corriendo: 1
```

La política creó dos alarmas de CloudWatch, una para crecer y otra para reducir. No hay nada más por dentro.

**Ejemplo 2 · Llega la promoción**

En AWS, ECS mide la CPU solo. Floci no la mide, así que publicamos nosotros la medida que produciría una promoción:

`contenedores/cpu.sh`

```bash
#!/bin/bash
# cpu.sh <porcentaje>: publica esa CPU para los últimos 5 minutos
for m in 5 4 3 2 1 0; do
  hora=$(python3 -c "import datetime as d; print((d.datetime.now(d.timezone.utc) - d.timedelta(minutes=$m)).strftime('%Y-%m-%dT%H:%M:%SZ'))")
  aws cloudwatch put-metric-data --namespace AWS/ECS --metric-name CPUUtilization --dimensions ClusterName=aurora,ServiceName=tienda --unit Percent --value "$1" --timestamp "$hora"
done
```

```bash
bash cpu.sh 95
for i in $(seq 40); do bash copias.sh | grep -q 'corriendo: 4' && break; sleep 3; done; bash copias.sh
aws cloudwatch describe-alarms --state-value ALARM --query 'MetricAlarms[].AlarmName' --output text | grep -oE 'AlarmHigh'
echo "contenedores: $(docker ps --format '{{.Names}}' | grep -c ecs)"
```

```salida
pedidas: 4 · corriendo: 4
AlarmHigh
contenedores: 4
```

Subió hasta 4 contenedores reales y ahí se detuvo, aunque la CPU siga en 95: es el máximo que pusiste.

#### Comprueba que funciona

1. Ejecuta los dos ejemplos.
2. Mira la historia con `aws application-autoscaling describe-scaling-activities --service-namespace ecs --query 'ScalingActivities[].Description'`: cada cambio queda registrado.
3. **Rompe y comprueba · 3 min:** predice qué pasa si alguien pide 0 copias a mano: `aws ecs update-service --cluster aurora --service tienda --desired-count 0`. Publica otra vez `bash cpu.sh 95`, espera un minuto y mira `copias.sh`. Vuelve a 4: con autoescalado, un número puesto a mano no dura. Para cambiarlo de verdad, mueve el mínimo y el máximo.

**Si no ves eso:** si sigue en 1, la alarma aún no evaluó: espera un minuto. Revisa que el nombre del clúster y del servicio coincidan en la medida; si no, la alarma mira datos que nadie publica.

### Tema 4: Grupos de máquinas que se reparan, y cierre · Integración · 40 min

#### Explicación

Los contenedores corren sobre máquinas, y las máquinas también mueren. Un **Auto Scaling Group** mantiene un número de máquinas EC2: si una desaparece, crea otra igual.

Para poder crear otra igual necesita una receta, la **plantilla de lanzamiento**: imagen, tamaño y configuración. De ahí sale una costumbre importante: **no arregles una máquina a mano**. El arreglo se pierde cuando el grupo la reemplaza. Cambia la plantilla y deja que cree máquinas nuevas.

Tres números controlan el grupo: el mínimo, el máximo y el **deseado**, que es cuántas quieres ahora. Incluso con mínimo 1 y máximo 1 tiene sentido: es una sola máquina que se repone sola.

| Quiero escalar | Uso |
| --- | --- |
| Máquinas EC2 | EC2 Auto Scaling |
| Copias de un servicio ECS, tablas DynamoDB | Application Auto Scaling |
| Pods en EKS | HorizontalPodAutoscaler, de Kubernetes |
| Funciones Lambda | Nada: lo hace AWS |

#### Ejemplos

```animacion
cl19-grupo
```

**Ejemplo 1 · Un grupo de dos máquinas**

`contenedores/maquinas.sh`

```bash
#!/bin/bash
# Lista las máquinas del grupo que están en servicio
aws autoscaling describe-auto-scaling-groups --auto-scaling-group-names tienda --query 'AutoScalingGroups[0].Instances[?LifecycleState==`InService`].InstanceId' --output text | tr '\t' '\n'
```

```bash
subred=$(aws ec2 describe-subnets --query 'Subnets[0].SubnetId' --output text)
aws ec2 create-launch-template --launch-template-name tienda --launch-template-data '{"ImageId":"ami-12345678","InstanceType":"t3.micro"}' > /dev/null
aws autoscaling create-auto-scaling-group --auto-scaling-group-name tienda --launch-template LaunchTemplateName=tienda --min-size 1 --max-size 3 --desired-capacity 2 --vpc-zone-identifier $subred
for i in $(seq 40); do [ $(bash maquinas.sh | wc -l) = 2 ] && break; sleep 2; done; echo "en servicio: $(bash maquinas.sh | wc -l)"
```

```salida
en servicio: 2
```

**Ejemplo 2 · Muere una máquina**

```bash
victima=$(bash maquinas.sh | head -1)
aws ec2 terminate-instances --instance-ids $victima --query 'TerminatingInstances[0].CurrentState.Name' --output text
for i in $(seq 40); do bash maquinas.sh > ahora.txt; grep -q $victima ahora.txt || { [ $(wc -l < ahora.txt) = 2 ] && break; }; sleep 3; done
echo "en servicio: $(wc -l < ahora.txt) · la que murió sigue: $(grep -q $victima ahora.txt && echo sí || echo no)"
```

```salida
shutting-down
en servicio: 2 · la que murió sigue: no
```

Nadie la repuso a mano. El grupo comparó lo que hay con lo que pediste, igual que hace ECS con las copias y Kubernetes con los Pods.

**Ejemplo 3 · Cerrar**

En AWS, un clúster EKS olvidado y máquinas en un grupo cobran todo el mes. Para borrar las máquinas hay que borrar el **grupo**: si las terminas una por una, las repone.

```bash
aws autoscaling delete-auto-scaling-group --auto-scaling-group-name tienda --force-delete
aws ecs delete-service --cluster aurora --service tienda --force > /dev/null
aws eks delete-cluster --name aurora > /dev/null
sleep 8
docker compose down > /dev/null 2>&1
docker rm -f $(docker ps -aq --filter name=floci-aws) > /dev/null 2>&1
docker ps -a --format '{{.Names}}' | grep -c floci || true
```

```salida
0
```

#### Comprueba que funciona

1. Ejecuta los ejemplos 1 y 2.
2. Sube el grupo a 3 con `aws autoscaling set-desired-capacity --auto-scaling-group-name tienda --desired-capacity 3` y cuenta con `maquinas.sh`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si pides 5. Lo rechaza: el máximo es 3. Hazlo antes del ejemplo 3.

**Si no ves eso:** si la máquina que murió sigue apareciendo, espera: el grupo revisa cada cierto tiempo, no al instante.

**Para ir más allá:** [Inmutabilidad en ECR](https://docs.aws.amazon.com/AmazonECR/latest/userguide/image-tag-mutability.html) · [Entradas de acceso en EKS](https://docs.aws.amazon.com/eks/latest/userguide/access-entries.html) · [Seguimiento de objetivo](https://docs.aws.amazon.com/autoscaling/application/userguide/application-auto-scaling-target-tracking.html)

### Tema 5: Discos y archivos compartidos: EBS y EFS · Experto · 45 min

#### Explicación

S3 guarda objetos, pero un servidor también necesita un **disco**. **EBS** es el disco de **una** máquina: vive en una zona de disponibilidad y se copia con **instantáneas**, con las que puedes recrearlo en otra zona. **EFS** es una carpeta de red (NFS) que **varias** máquinas montan a la vez, incluso en zonas distintas.

Regla: base de datos o sistema operativo, EBS; archivos compartidos entre varios servidores, EFS; archivos que se piden por HTTP, S3. Un disco sin usar se sigue cobrando.

#### Ejemplos

```animacion
clx-discos
```

**Preparación**

```bash
mkdir -p ~/labs/cloud/extra/discos && cd ~/labs/cloud/extra/discos
docker start floci 2>/dev/null || docker run -d --name floci -p 4566:4566 floci/floci:2.7.0
for i in $(seq 30); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
export AWS_ENDPOINT_URL=http://localhost:4566 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test AWS_DEFAULT_REGION=us-east-1
```

```bash
I=$(aws ec2 run-instances --image-id ami-0abcdef1234567890 --instance-type t3.micro --placement AvailabilityZone=us-east-1a --query 'Instances[0].InstanceId' --output text)
sleep 5
V=$(aws ec2 create-volume --availability-zone us-east-1a --size 10 --volume-type gp3 --query VolumeId --output text)
aws ec2 attach-volume --volume-id $V --instance-id $I --device /dev/sdf --query State --output text
S=$(aws ec2 create-snapshot --volume-id $V --query SnapshotId --output text)
sleep 3
aws ec2 create-volume --availability-zone us-east-1b --snapshot-id $S --query AvailabilityZone --output text
F=$(aws efs create-file-system --creation-token aurora-$RANDOM --query FileSystemId --output text)
aws efs describe-file-systems --file-system-id $F --query 'FileSystems[0].LifeCycleState' --output text
```

```salida
attaching
us-east-1b
available
```

El emulador administra los recursos pero no monta discos dentro de la máquina.

#### Comprueba que funciona

1. La copia del disco nace en otra zona.
2. **Rompe y comprueba · 3 min:** crea un volumen en `us-east-1b` e intenta conectarlo a `$I`: `InvalidParameterValue ... must be in the same Availability Zone`.

**Si no ves eso:** si `$I` está vacío, repite desde la primera línea en la misma terminal.

### Tema 6: Instancias Spot: capacidad sobrante y barata · Experto · 30 min

#### Explicación

AWS vende su capacidad libre con un gran descuento como instancias **Spot**, con una condición: puede **quitártela avisando con 2 minutos**. Sirven para trabajo que se puede repetir: colas, procesamiento por lotes, pruebas, contenedores con varias réplicas.

No las uses para la única copia de una base de datos. Lo habitual es combinar una base **bajo demanda** y el resto Spot, con varios tipos de instancia para no depender de uno.

#### Ejemplos

```animacion
clx-spot
```

**Preparación**

```bash
mkdir -p ~/labs/cloud/extra/spot && cd ~/labs/cloud/extra/spot
docker start floci 2>/dev/null || docker run -d --name floci -p 4566:4566 floci/floci:2.7.0
for i in $(seq 30); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
export AWS_ENDPOINT_URL=http://localhost:4566 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test AWS_DEFAULT_REGION=us-east-1
```

```bash
aws ec2 describe-spot-price-history --instance-types t3.micro --query 'SpotPriceHistory[0].[InstanceType,AvailabilityZone,SpotPrice]' --output text
ID=$(aws ec2 run-instances --image-id ami-0abcdef1234567890 --instance-type t3.micro --instance-market-options MarketType=spot --query 'Instances[0].InstanceId' --output text)
aws ec2 wait instance-running --instance-ids $ID
aws ec2 describe-instances --instance-ids $ID --query 'Reservations[0].Instances[0].[InstanceLifecycle,State.Name]' --output text
```

```salida
t3.micro	us-east-1a	0.004400
spot	running
```

Los precios del emulador no son reales y aquí nadie interrumpe la instancia. En AWS el aviso se lee desde la máquina en los metadatos (`spot/instance-action`) para guardar el trabajo.

#### Comprueba que funciona

1. La instancia queda marcada como `spot`.
2. **Rompe y comprueba · 3 min:** quita `--instance-market-options`: la columna de tipo de compra muestra `None`, es una instancia bajo demanda, al precio completo.

**Si no ves eso:** `UnrecognizedClientException`: faltan las variables `export` de la preparación.

## Autoevaluación del capítulo

```practica
id: cl19-inmutable
pregunta: Producción falla con la versión 2.0. Vuelves a la 1.0 y también falla, aunque ayer funcionaba. ¿Qué lo habría evitado?
opciones:
- Más copias
- [x] Etiquetas inmutables en el registro
- Un balanceador
- Una máquina más grande
pista: ¿Es seguro que la 1.0 de hoy es la 1.0 de ayer?
paso: Si alguien publicó encima de 1.0, la vuelta atrás trae otro programa.
paso: Con etiquetas inmutables, ECR rechaza esa segunda publicación.
```

```practica
id: cl19-unauthorized
pregunta: Eres administradora de la cuenta de AWS y kubectl responde Unauthorized en un clúster que creó otra persona. ¿Qué falta?
opciones:
- Reiniciar el clúster
- Otra versión de kubectl
- [x] Una entrada de acceso para tu usuaria en el clúster
- Más nodos
pista: Hay dos controles: quién eres y qué puedes hacer adentro.
paso: IAM ya sabe quién eres.
paso: El clúster decide aparte a quién deja entrar; se agrega con create-access-entry.
```

```practica
id: cl19-metrica
pregunta: Un servicio lee mensajes de una cola. Hay 10 000 esperando, su CPU está en 8 % y no escala. ¿Qué cambias?
opciones:
- Bajar el objetivo de CPU a 5 %
- [x] Escalar según el largo de la cola
- Subir el máximo de copias
- Quitar el mínimo
pista: ¿Qué medida sí muestra el trabajo pendiente?
paso: El programa espera respuestas de otros, por eso casi no usa CPU.
paso: El trabajo atrasado se ve en la cantidad de mensajes, no en la CPU.
```
