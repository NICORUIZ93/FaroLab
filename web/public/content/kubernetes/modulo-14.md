# Módulo 14: Escalado y ubicación: HPA, PDB, afinidad y taints

**Objetivo:** que la aplicación aguante la carga y los mantenimientos: **escalar sola** con el HorizontalPodAutoscaler según el uso de CPU, **proteger la disponibilidad** durante mantenimientos con PodDisruptionBudgets, y decidir **en qué nodos** corre cada Pod con selectores, afinidad, taints, tolerations y reglas de reparto.

Necesitas un clúster local y `kubectl` (capítulo 0). Trabajas en `~/labs/kubernetes/aurora/escalar`; todos los archivos están completos aquí. Cada salida es la que dio un clúster de un nodo con Kubernetes 1.37.3 al ejecutar el ejemplo; en el tuyo cambian el nombre del nodo y los nombres de los Pods.

**Vienes de:** [Módulo 13: Seguridad II: Pod Security y NetworkPolicies](/curso/kubernetes/13).

**Sigues con:** [Módulo 15: Helm: paquetes de Kubernetes](/curso/kubernetes/15).

## Aprende construyendo

### Tema 1: HorizontalPodAutoscaler: más réplicas cuando sube la carga · Experto · 45 min

#### Explicación

El **HorizontalPodAutoscaler** (HPA) cambia `replicas` de un Deployment según una métrica. Cada 15 segundos compara el uso real con el objetivo y calcula:

```text
réplicas deseadas = réplicas actuales × (uso actual / uso objetivo), redondeado hacia arriba
```

Tres requisitos:

1. **metrics-server** en el clúster: mide CPU y memoria de cada Pod (`kubectl top`). k3s y k3d lo traen; en Docker Desktop se instala aparte (abajo).
2. **`resources.requests`** en los contenedores: el porcentaje de CPU se calcula sobre lo pedido. Sin `requests`, el HPA no puede calcular nada.
3. Límites razonables: `minReplicas` y `maxReplicas`.

Para que no oscile, el HPA baja réplicas despacio: por defecto espera 5 minutos sin carga (`stabilizationWindowSeconds` de `scaleDown`). Aquí lo reducimos a 30 segundos para verlo.

- **`resources.requests.cpu`:** base del porcentaje.
- **`behavior.scaleDown`:** bajar sin oscilar.

#### Ejemplos

```animacion
km14-hpa
```

![Captura real: con el generador de carga el HPA sube el uso de CPU por encima del 50 % y escala la web de 1 a 4 réplicas, y al quitar la carga vuelve a 1](./figures/m14-tema1-terminal.png)

**Ejemplo 1 · Medir el uso**

```bash
mkdir -p ~/labs/kubernetes/aurora/escalar && cd ~/labs/kubernetes/aurora/escalar
kubectl top nodes > /dev/null && echo "metrics-server responde"
```

```salida
metrics-server responde
```

Si en tu clúster dice `Metrics API not available` (Docker Desktop), instálalo:

```text
kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml
kubectl patch deployment metrics-server -n kube-system --type=json -p '[{"op":"add","path":"/spec/template/spec/containers/0/args/-","value":"--kubelet-insecure-tls"}]'
```

(El segundo comando acepta el certificado autofirmado del kubelet de Docker Desktop; en un clúster de producción no se usa.)

**Ejemplo 2 · Una web que gasta CPU y su HPA**

`registry.k8s.io/hpa-example` es la imagen que usa la documentación oficial de Kubernetes para esto: una página PHP que hace un cálculo pesado en cada petición.

`escalar/web.yaml`

<details>
<summary>Red de seguridad: ver código completo (51 líneas)</summary>

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 1
  selector:
    matchLabels: { app: web }
  template:
    metadata:
      labels: { app: web }
    spec:
      containers:
        - name: web
          image: registry.k8s.io/hpa-example
          ports:
            - containerPort: 80
          resources:
            requests: { cpu: 200m }     # el 100 % del HPA son estos 200 milinúcleos
            limits: { cpu: 500m }
---
apiVersion: v1
kind: Service
metadata:
  name: web
spec:
  selector: { app: web }
  ports:
    - port: 80
---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: web
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: web
  minReplicas: 1
  maxReplicas: 4
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 50        # objetivo: 50 % de lo pedido
  behavior:
    scaleDown:
      stabilizationWindowSeconds: 30    # por defecto 300: bajamos rápido para verlo
```

</details>

```bash
kubectl apply -f web.yaml
kubectl rollout status deployment/web --timeout=120s > /dev/null
until kubectl get hpa web -o jsonpath='{.status.currentMetrics[0].resource.current.averageUtilization}' | grep -q .; do sleep 3; done
kubectl get hpa web -o jsonpath='réplicas: {.status.currentReplicas} · uso de CPU: {.status.currentMetrics[0].resource.current.averageUtilization} % (objetivo 50 %){"\n"}' | sed -E 's/uso de CPU: [0-9] %/uso de CPU: casi 0 %/'
```

```salida
deployment.apps/web created
service/web created
horizontalpodautoscaler.autoscaling/web created
réplicas: 1 · uso de CPU: casi 0 % (objetivo 50 %)
```

**Nombres que aparecen aquí por primera vez:**

- `until`: repite un bloque hasta que un comando salga bien.

**Ejemplo 3 · Carga, escalado y vuelta a la calma**

```bash
kubectl run carga --image=alpine:3.25 --restart=Never -- sh -c 'while true; do wget -qO- http://web > /dev/null; done' > /dev/null
until [ "$(kubectl get hpa web -o jsonpath='{.status.desiredReplicas}')" -ge 3 ]; do sleep 5; done
echo "con carga: el HPA pidió $(kubectl get hpa web -o jsonpath='{.status.desiredReplicas}' | sed -E 's/[34]/3 o más/') réplicas"
kubectl describe hpa web | grep -o 'reason: cpu resource utilization (percentage of request) above target' | sort -u
kubectl delete pod carga --grace-period=1 > /dev/null
until [ "$(kubectl get hpa web -o jsonpath='{.status.desiredReplicas}')" -eq 1 ]; do sleep 5; done
echo "sin carga: $(kubectl get hpa web -o jsonpath='{.status.desiredReplicas}') réplica"
kubectl delete -f web.yaml > /dev/null
```

```salida
con carga: el HPA pidió 3 o más réplicas
reason: cpu resource utilization (percentage of request) above target
sin carga: 1 réplica
```

Un solo cliente en bucle basta para triplicar el uso de CPU; el HPA sube réplicas en segundos y, sin carga, vuelve a 1 cuando pasa la ventana de estabilización.

#### Comprueba que funciona

1. Mientras corre la carga, en otra terminal ejecuta `kubectl get hpa web --watch` y mira cómo cambian `TARGETS` y `REPLICAS`.
2. Ejecuta `kubectl top pods` con carga: cada réplica nueva reparte el trabajo.
3. **Rompe y comprueba · 2 min:** predice qué pasa si quitas `resources.requests` del Deployment. Hazlo y aplica: `kubectl describe hpa web` muestra `missing request for cpu` y `TARGETS` queda en `<unknown>`. Sin `requests` no hay autoescalado por CPU.

**Si no ves eso:** si `TARGETS` queda en `<unknown>` aunque haya `requests`, metrics-server aún no tiene datos (tarda hasta un minuto) o no está instalado: revisa `kubectl get deployment metrics-server -n kube-system`.

---

### Tema 2: PodDisruptionBudget: mantenimientos sin cortes · Experto · 35 min

#### Explicación

Hay dos tipos de interrupciones:

- **Involuntarias**: un nodo se apaga, falla el disco. Kubernetes no puede evitarlas; las réplicas en varios nodos sí.
- **Voluntarias**: un administrador **drena** un nodo para actualizarlo (`kubectl drain`), un escalado del clúster quita nodos. Estas pasan por la **API de desalojo** (*eviction*), que respeta los **PodDisruptionBudgets**.

Un **PodDisruptionBudget** (PDB) dice cuántos Pods de una aplicación deben quedar siempre disponibles (`minAvailable`) o cuántos pueden faltar a la vez (`maxUnavailable`). Si un desalojo lo violaría, la API lo **rechaza** y quien drena tiene que esperar.

`kubectl drain <nodo>` primero **acordona** el nodo (`cordon`: no recibe Pods nuevos) y luego desaloja sus Pods. `kubectl uncordon` lo devuelve al servicio.

#### Ejemplos

```animacion
km14-pdb
```

![Captura real: con tres réplicas y minAvailable 2 el PDB permite una interrupción; el drain desaloja un Pod y los demás quedan bloqueados por el presupuesto hasta el tiempo límite, y uncordon devuelve el nodo](./figures/m14-tema2-terminal.png)

**Ejemplo 1 · Una web con presupuesto**

`escalar/web-pdb.yaml`

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: catalogo
spec:
  replicas: 3
  selector:
    matchLabels: { app: catalogo }
  template:
    metadata:
      labels: { app: catalogo }
    spec:
      terminationGracePeriodSeconds: 1
      containers:
        - name: web
          image: traefik/whoami:v1.12.0
---
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: catalogo
spec:
  minAvailable: 2                   # siempre al menos 2 de los 3
  selector:
    matchLabels: { app: catalogo }
```

```bash
cd ~/labs/kubernetes/aurora/escalar
kubectl apply -f web-pdb.yaml
kubectl rollout status deployment/catalogo --timeout=90s > /dev/null
kubectl get pdb catalogo
```

```salida
deployment.apps/catalogo created
poddisruptionbudget.policy/catalogo created
NAME       MIN AVAILABLE   MAX UNAVAILABLE   ALLOWED DISRUPTIONS   AGE
catalogo   2               N/A               1                     3s
```

`ALLOWED DISRUPTIONS 1`: con 3 vivos y un mínimo de 2, se puede interrumpir uno.

**Ejemplo 2 · Drenar el nodo**

En un clúster de un nodo, drenar significa que los Pods desalojados no tienen otro nodo donde ir: el PDB queda en el límite y bloquea el resto. Así ves el mecanismo.

```bash
nodo=$(kubectl get nodes -o jsonpath='{.items[0].metadata.name}')
kubectl drain $nodo --pod-selector=app=catalogo --timeout=20s 2>&1 | grep -oE "node/[^ ]+ cordoned|evicting pod [^ ]+|pod/[^ ]+ evicted|Cannot evict pod as it would violate the pod's disruption budget|global timeout reached: 20s" | sed -E 's/catalogo-[a-z0-9]+-[a-z0-9]+/catalogo-<POD>/' | sort -u
kubectl get pods -l app=catalogo --no-headers | awk '{print $3}' | sort | uniq -c | sed -E 's/^ +//'
```

```salida
Cannot evict pod as it would violate the pod's disruption budget
evicting pod default/catalogo-<POD>
global timeout reached: 20s
node/vm cordoned
pod/catalogo-<POD> evicted
1 Pending
2 Running
```

El drain desalojó Pods mientras el presupuesto lo permitía; luego cada desalojo fue rechazado (`Cannot evict pod as it would violate the pod's disruption budget`) hasta que se acabó el tiempo. Nunca quedaron menos de 2 Pods funcionando.

**Ejemplo 3 · Devolver el nodo**

```bash
kubectl uncordon $nodo
kubectl rollout status deployment/catalogo --timeout=90s | tail -n 1
kubectl get pdb catalogo -o jsonpath='disponibles: {.status.currentHealthy} · interrupciones permitidas: {.status.disruptionsAllowed}{"\n"}'
kubectl delete -f web-pdb.yaml > /dev/null
```

```salida
node/vm uncordoned
deployment "catalogo" successfully rolled out
disponibles: 3 · interrupciones permitidas: 1
```

En un clúster de varios nodos, el drain termina solo: cada Pod desalojado arranca en otro nodo, vuelve a haber 3, y el PDB deja desalojar el siguiente.

#### Comprueba que funciona

1. Cambia `minAvailable: 2` por `maxUnavailable: 1` y comprueba con `kubectl get pdb` que permite lo mismo.

2. **Rompe y comprueba · 2 min:** predice qué pasa con `minAvailable: 3` y 3 réplicas. Aplícalo: `ALLOWED DISRUPTIONS 0`, y un drain no puede desalojar ningún Pod. Un PDB demasiado estricto bloquea todo mantenimiento.

**Si no ves eso:** si después del ejemplo 2 tu nodo sigue `SchedulingDisabled`, ejecuta `kubectl uncordon` con su nombre: un nodo acordonado no recibe Pods nuevos.

---

### Tema 3: Elegir nodos: nodeSelector, afinidad, taints y tolerations · Experto · 40 min

#### Explicación

El **scheduler** elige un nodo para cada Pod. Puedes guiarlo desde dos lados:

**Desde el Pod (atraer):**

- **`nodeSelector`**: el Pod solo va a nodos con esas etiquetas. Simple y estricto.
- **`nodeAffinity`**: lo mismo con más poder: operadores (`In`, `NotIn`, `Exists`), y dos sabores: `requiredDuringSchedulingIgnoredDuringExecution` (obligatorio) y `preferredDuringScheduling…` (preferencia con peso).

**Desde el nodo (repeler):**

- Un **taint** (mancha) en un nodo rechaza a los Pods que no lo **toleran**. Su efecto puede ser `NoSchedule` (no llegan nuevos), `PreferNoSchedule` (evitarlo si se puede) o `NoExecute` (además expulsa a los que ya estaban).
- Una **toleration** en el Pod le permite ir a nodos con ese taint. Tolerar **no atrae**: para dedicar nodos se combinan taint (que nadie más vaya) y afinidad (que estos vayan ahí).

Los nodos del plano de control de muchos clústeres tienen un taint así, para que las aplicaciones no corran junto a `etcd`.

#### Ejemplos

```animacion
km14-nodos
```

![Captura real: con el nodo etiquetado disco=ssd el Pod que pide ssd corre y el que pide hdd queda Pending; con el taint dedicado=bd el Pod normal queda Pending y el que lo tolera corre](./figures/m14-tema3-terminal.png)

**Ejemplo 1 · Etiquetar el nodo y elegirlo**

`escalar/selector.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: rapido
spec:
  terminationGracePeriodSeconds: 1
  nodeSelector:
    disco: ssd                        # solo nodos con disco=ssd
  containers:
    - name: app
      image: alpine:3.25
      command: ["sleep", "3600"]
---
apiVersion: v1
kind: Pod
metadata:
  name: lento
spec:
  terminationGracePeriodSeconds: 1
  affinity:
    nodeAffinity:
      requiredDuringSchedulingIgnoredDuringExecution:
        nodeSelectorTerms:
          - matchExpressions:
              - key: disco
                operator: In
                values: ["hdd"]       # ningún nodo tiene disco=hdd
  containers:
    - name: app
      image: alpine:3.25
      command: ["sleep", "3600"]
```

```bash
cd ~/labs/kubernetes/aurora/escalar
nodo=$(kubectl get nodes -o jsonpath='{.items[0].metadata.name}')
kubectl label node $nodo disco=ssd > /dev/null
kubectl apply -f selector.yaml > /dev/null
kubectl wait --for=condition=Ready pod/rapido --timeout=60s > /dev/null
kubectl wait --for=jsonpath='{.status.conditions[0].reason}'=Unschedulable pod/lento --timeout=60s > /dev/null
kubectl get pods rapido lento --no-headers | awk '{print $1, $3}'
kubectl get pod lento -o jsonpath='{.status.conditions[0].message}{"\n"}'
```

```salida
rapido Running
lento Pending
0/1 nodes are available: 1 node(s) didn't match Pod's node affinity/selector. preemption: 0/1 nodes are available: 1 Preemption is not helpful for scheduling.
```

`lento` queda `Pending` para siempre, con el motivo exacto. Agregar después la etiqueta al nodo lo desbloquearía; quitarla no expulsa a `rapido` (eso significa `IgnoredDuringExecution`).

**Ejemplo 2 · Un taint aparta a todos**

```bash
kubectl delete -f selector.yaml > /dev/null
kubectl taint node $nodo dedicado=bd:NoSchedule
kubectl run normal --image=alpine:3.25 --restart=Never --command -- sleep 3600 > /dev/null
kubectl wait --for=jsonpath='{.status.conditions[0].reason}'=Unschedulable pod/normal --timeout=60s > /dev/null
kubectl get pod normal -o jsonpath='{.status.phase}: {.status.conditions[0].message}{"\n"}'
```

```salida
node/vm tainted
Pending: 0/1 nodes are available: 1 node(s) had untolerated taint(s). preemption: 0/1 nodes are available: 1 Preemption is not helpful for scheduling.
```

Los Pods que ya estaban en el nodo siguen corriendo: `NoSchedule` solo afecta a los nuevos.

**Ejemplo 3 · El Pod que tolera el taint**

`escalar/base-datos.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: base-datos
spec:
  terminationGracePeriodSeconds: 1
  tolerations:
    - key: dedicado
      operator: Equal
      value: bd
      effect: NoSchedule          # puede ir a nodos con dedicado=bd:NoSchedule
  containers:
    - name: app
      image: alpine:3.25
      command: ["sleep", "3600"]
```

```bash
kubectl apply -f base-datos.yaml > /dev/null
kubectl wait --for=condition=Ready pod/base-datos --timeout=60s > /dev/null
kubectl get pods normal base-datos --no-headers | awk '{print $1, $3}'
kubectl taint node $nodo dedicado-
kubectl label node $nodo disco- > /dev/null
kubectl wait --for=condition=Ready pod/normal --timeout=60s > /dev/null && echo "sin el taint, normal arrancó"
kubectl delete pod normal base-datos --grace-period=1 > /dev/null
```

```salida
normal Pending
base-datos Running
node/vm untainted
sin el taint, normal arrancó
```

`kubectl taint node <nodo> <clave>-` (con guion al final) quita el taint; en cuanto desaparece, el scheduler coloca el Pod pendiente.

#### Comprueba que funciona

1. Ejecuta `kubectl describe node $nodo | grep -A2 Taints` antes y después del taint.
2. Cambia la afinidad de `lento` a `preferredDuringSchedulingIgnoredDuringExecution` (con `weight: 50` y `preference`): ahora corre, porque una preferencia no obliga.
3. **Rompe y comprueba · 2 min:** predice qué pasa con un taint `NoExecute` en lugar de `NoSchedule`. Aplícalo con un Pod corriendo sin toleration: el Pod es **expulsado**. Con `NoExecute` en el único nodo, todo lo que no lo tolere se va; quítalo enseguida con `kubectl taint node $nodo dedicado-`.

**Si no ves eso:** si `lento` corre, tu nodo ya tiene la etiqueta `disco=hdd`; revisa con `kubectl get nodes --show-labels`.

---

### Tema 4: Repartir réplicas: anti-afinidad y topologySpreadConstraints · Experto · 40 min

#### Explicación

Tres réplicas en el mismo nodo caen juntas si ese nodo falla. Dos herramientas reparten Pods **entre sí**:

- **`podAntiAffinity`**: «no me pongas donde ya hay un Pod con estas etiquetas», dentro de un **dominio** (`topologyKey`): el nodo (`kubernetes.io/hostname`) o la zona (`topology.kubernetes.io/zone`). En modo `required` es una regla dura: si no hay dominio libre, el Pod queda `Pending`. En modo `preferred` es un deseo.
- **`topologySpreadConstraints`**: reparte de forma **equilibrada**. `maxSkew: 1` significa que entre el dominio con más Pods y el que menos no puede haber más de 1 de diferencia. `whenUnsatisfiable: DoNotSchedule` lo hace obligatorio; `ScheduleAnyway`, preferente. Es la opción recomendada hoy para repartir réplicas por zonas.

`podAffinity` (sin «anti») hace lo contrario: junta Pods, por ejemplo una caché al lado de la aplicación que la usa.

#### Ejemplos

```animacion
km14-reparto
```

![Captura real: con anti-afinidad obligatoria por nodo, en un clúster de un nodo solo corre una réplica y dos quedan Pending; con anti-afinidad preferente y con topologySpreadConstraints corren las tres](./figures/m14-tema4-terminal.png)

**Ejemplo 1 · Anti-afinidad obligatoria en un solo nodo**

`escalar/separadas.yaml`

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: separadas
spec:
  replicas: 3
  selector:
    matchLabels: { app: separadas }
  template:
    metadata:
      labels: { app: separadas }
    spec:
      terminationGracePeriodSeconds: 1
      affinity:
        podAntiAffinity:
          requiredDuringSchedulingIgnoredDuringExecution:
            - labelSelector:
                matchLabels: { app: separadas }   # no junto a otra réplica…
              topologyKey: kubernetes.io/hostname  # …en el mismo nodo
      containers:
        - name: web
          image: traefik/whoami:v1.12.0
```

```bash
cd ~/labs/kubernetes/aurora/escalar
kubectl apply -f separadas.yaml > /dev/null
until [ "$(kubectl get pods -l app=separadas --field-selector=status.phase=Running -o name | wc -l)" -eq 1 ] && [ "$(kubectl get pods -l app=separadas --field-selector=status.phase=Pending -o name | wc -l)" -eq 2 ]; do sleep 2; done
sleep 3
kubectl get pods -l app=separadas --no-headers | awk '{print $3}' | sort | uniq -c | sed -E 's/^ +//'
kubectl get pods -l app=separadas --field-selector=status.phase=Pending -o jsonpath='{.items[0].status.conditions[0].message}{"\n"}'
```

```salida
2 Pending
1 Running
0/1 nodes are available: 1 node(s) didn't match pod anti-affinity rules. preemption: 0/1 nodes are available: 1 No preemption victims found for incoming pod.
```

Con un nodo solo cabe una réplica: la regla es dura. En un clúster de tres nodos, quedaría una por nodo.

**Ejemplo 2 · Anti-afinidad preferente**

`escalar/preferente.yaml`

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: preferente
spec:
  replicas: 3
  selector:
    matchLabels: { app: preferente }
  template:
    metadata:
      labels: { app: preferente }
    spec:
      terminationGracePeriodSeconds: 1
      affinity:
        podAntiAffinity:
          preferredDuringSchedulingIgnoredDuringExecution:
            - weight: 100                          # cuánto pesa este deseo (1 a 100)
              podAffinityTerm:
                labelSelector:
                  matchLabels: { app: preferente }
                topologyKey: kubernetes.io/hostname
      containers:
        - name: web
          image: traefik/whoami:v1.12.0
```

```bash
kubectl delete -f separadas.yaml > /dev/null
kubectl apply -f preferente.yaml > /dev/null
kubectl rollout status deployment/preferente --timeout=90s | tail -n 1
```

```salida
deployment "preferente" successfully rolled out
```

Separa si puede; si no, junta antes que dejar réplicas sin correr.

**Ejemplo 3 · Reparto equilibrado**

`escalar/repartidas.yaml`

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: repartidas
spec:
  replicas: 3
  selector:
    matchLabels: { app: repartidas }
  template:
    metadata:
      labels: { app: repartidas }
    spec:
      terminationGracePeriodSeconds: 1
      topologySpreadConstraints:
        - maxSkew: 1                               # como mucho 1 de diferencia entre dominios
          topologyKey: kubernetes.io/hostname      # dominio: el nodo (en la nube: la zona)
          whenUnsatisfiable: DoNotSchedule
          labelSelector:
            matchLabels: { app: repartidas }
      containers:
        - name: web
          image: traefik/whoami:v1.12.0
```

```bash
kubectl delete -f preferente.yaml > /dev/null
kubectl apply -f repartidas.yaml > /dev/null
kubectl rollout status deployment/repartidas --timeout=90s | tail -n 1
kubectl get pods -l app=repartidas -o jsonpath='{range .items[*]}{.spec.nodeName}{"\n"}{end}' | sort | uniq -c | sed -E "s/^ +//; s/ $nodo$/ en el único nodo/"
kubectl delete -f repartidas.yaml > /dev/null
```

```salida
deployment "repartidas" successfully rolled out
3 en el único nodo
```

Con un solo dominio no hay diferencia posible: las tres caben. Con tres nodos, `maxSkew: 1` obliga a 1-1-1; si se agrega una cuarta réplica, queda 2-1-1.

#### Comprueba que funciona

1. Lee las etiquetas de topología de tu nodo: `kubectl get node $nodo --show-labels | tr ',' '\n' | grep -E 'hostname|zone'`.

2. **Rompe y comprueba · 2 min:** predice qué pasa si en `topologySpreadConstraints` usas una `topologyKey` que tu nodo no tiene, como `topology.kubernetes.io/zone` en un clúster local. Aplícalo: los Pods quedan `Pending`, porque con `DoNotSchedule` un nodo sin esa etiqueta no cuenta como dominio. Revisa las etiquetas antes de exigir zonas.

**Si no ves eso:** si en el ejemplo 1 corren las 3 réplicas, tu clúster tiene varios nodos: la regla las separó una por nodo, que es justo su propósito.

**Para ir más allá:** [HorizontalPodAutoscaler](https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/) · [Interrupciones y PDB](https://kubernetes.io/docs/concepts/workloads/pods/disruptions/) · [Asignar Pods a nodos](https://kubernetes.io/docs/concepts/scheduling-eviction/assign-pod-node/) · [Taints y tolerations](https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/) · [Topology spread](https://kubernetes.io/docs/concepts/scheduling-eviction/topology-spread-constraints/)

### Tema 5: VerticalPodAutoscaler: pedir lo justo · Experto · 35 min

#### Explicación

El HPA cambia **cuántas** copias hay. El **VPA** cambia **cuánto** pide cada una: observa el consumo real y recomienda `requests` de CPU y memoria, para no reservar de más (pagas máquinas vacías) ni de menos (te expulsan o te frenan).

No viene con Kubernetes: se instala. Empieza siempre con `updateMode: "Off"`, que solo recomienda; en modo automático puede recrear tus Pods. No pongas VPA y HPA sobre la misma métrica de CPU.

#### Ejemplos

```animacion
k8x-vpa
```

**Preparación** (usa tu clúster local del módulo 0 y Helm)

```bash
mkdir -p ~/labs/k8s/extra/vpa && cd ~/labs/k8s/extra/vpa
```

```bash
helm repo add fairwinds https://charts.fairwinds.com/stable
helm install vpa fairwinds/vpa -n vpa --create-namespace --set updater.enabled=true --wait
```

Un programa que consume CPU pero solo pide `10m`:

`vpa.yaml`

```yaml
apiVersion: apps/v1
kind: Deployment
metadata: { name: calculo }
spec:
  replicas: 2
  selector: { matchLabels: { app: calculo } }
  template:
    metadata: { labels: { app: calculo } }
    spec:
      containers:
        - name: app
          image: alpine:3.25
          command: ["sh", "-c", "while true; do :; done"]
          resources:
            requests: { cpu: 10m, memory: 16Mi }
            limits: { cpu: 200m, memory: 64Mi }
---
apiVersion: autoscaling.k8s.io/v1
kind: VerticalPodAutoscaler
metadata: { name: calculo }
spec:
  targetRef: { apiVersion: apps/v1, kind: Deployment, name: calculo }
  updatePolicy: { updateMode: "Off" }
```

```bash
kubectl apply -f vpa.yaml
sleep 100
kubectl get vpa calculo
kubectl describe vpa calculo
```

```salida
NAME      MODE   CPU    MEM     PROVIDED
calculo   Off    247m   100Mi   True
```

#### Comprueba que funciona

1. `Target` ronda el límite de `200m` o más, muy lejos de los `10m` pedidos.
2. **Rompe y comprueba · 3 min:** `kubectl patch vpa calculo --type merge -p '{"spec":{"targetRef":{"name":"no-existe"}}}'`: tras un minuto, `describe` avisa `Cannot read targetRef`.

**Si no ves eso:** sin recomendación todavía: necesita `metrics-server` y un par de minutos de datos. Tus cifras serán distintas.

### Tema 6: KEDA: escalar por eventos, hasta cero · Experto · 45 min

#### Explicación

Un trabajador que procesa una cola no se mide por CPU: lo que importa es **cuántos mensajes esperan**. **KEDA** escala un Deployment según eventos externos (colas, Kafka, bases de datos, horarios) y puede bajarlo a **cero** cuando no hay trabajo.

Declaras un `ScaledObject` y KEDA crea por dentro un HPA. `listLength: "5"` significa: una réplica por cada 5 mensajes pendientes.

#### Ejemplos

```animacion
k8x-keda
```

**Preparación** (usa tu clúster local del módulo 0 y Helm)

```bash
mkdir -p ~/labs/k8s/extra/keda && cd ~/labs/k8s/extra/keda
```

```bash
helm repo add kedacore https://kedacore.github.io/charts
helm install keda kedacore/keda -n keda --create-namespace --wait
```

`cola.yaml`

```yaml
apiVersion: apps/v1
kind: Deployment
metadata: { name: cola }
spec:
  selector: { matchLabels: { app: cola } }
  template:
    metadata: { labels: { app: cola } }
    spec:
      containers: [{ name: redis, image: "redis:8-alpine" }]
---
apiVersion: v1
kind: Service
metadata: { name: cola }
spec:
  selector: { app: cola }
  ports: [{ port: 6379 }]
---
apiVersion: apps/v1
kind: Deployment
metadata: { name: trabajador }
spec:
  selector: { matchLabels: { app: trabajador } }
  template:
    metadata: { labels: { app: trabajador } }
    spec:
      containers: [{ name: t, image: "alpine:3.25", command: ["sleep", "infinity"] }]
```

`escala.yaml`

```yaml
apiVersion: keda.sh/v1alpha1
kind: ScaledObject
metadata: { name: trabajador }
spec:
  scaleTargetRef: { name: trabajador }
  minReplicaCount: 0
  maxReplicaCount: 5
  pollingInterval: 5
  cooldownPeriod: 30
  triggers:
    - type: redis
      metadata:
        address: cola.default.svc.cluster.local:6379
        listName: pedidos
        listLength: "5"
```

Sin mensajes hay cero trabajadores. Mete 30 y luego vacía la cola:

```bash
kubectl apply -f cola.yaml -f escala.yaml
kubectl rollout status deploy/cola
sleep 40; kubectl get deploy trabajador
kubectl exec deploy/cola -- redis-cli rpush pedidos $(seq 1 30)
sleep 40; kubectl get deploy trabajador
kubectl exec deploy/cola -- redis-cli del pedidos
sleep 75; kubectl get deploy trabajador
```

```salida
trabajador   0/0
trabajador   5/5
trabajador   0/0
```

#### Comprueba que funciona

1. Las réplicas suben con la cola y desaparecen al vaciarla.
2. **Rompe y comprueba · 3 min:** cambia `listName: pedidos` por `listName: otra`: con 30 mensajes sigue en `0/0` y `kubectl get scaledobject` muestra `ACTIVE False`, **sin ningún error**.

**Si no ves eso:** `no matches for kind "ScaledObject"`: KEDA aún no está instalado.

### Tema 7: Autoescalado de nodos · Experto · 30 min

#### Explicación

HPA y KEDA crean más Pods, pero los Pods necesitan sitio. Si ningún nodo tiene recursos libres, quedan en **`Pending`**. El **autoescalado de nodos** agrega máquinas cuando hay Pods pendientes y las retira cuando sobran.

Hay dos herramientas habituales: **Cluster Autoscaler** (hace crecer grupos de máquinas ya definidos) y **Karpenter** (elige el tipo de máquina según lo que piden los Pods). Deciden con los `requests`, no con el consumo real. Ambas necesitan un proveedor de nube: en un clúster local solo se puede ver la señal que las activa.

#### Ejemplos

```animacion
k8x-nodos
```

**Preparación** (usa tu clúster local del módulo 0 y Helm)

```bash
mkdir -p ~/labs/k8s/extra/nodos && cd ~/labs/k8s/extra/nodos
```

`grande.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata: { name: enorme }
spec:
  containers:
    - name: app
      image: alpine:3.25
      command: ["sleep", "600"]
      resources: { requests: { cpu: "100" } }
```

```bash
kubectl apply -f grande.yaml
sleep 8
kubectl get pod enorme
kubectl describe pod enorme
```

```salida
enorme   0/1     Pending
... 0/1 nodes are available: 1 Insufficient cpu.
```

Al terminar: `kubectl delete pod enorme`. La creación de nodos por Karpenter o Cluster Autoscaler no se ejecutó al preparar esta lección.

#### Comprueba que funciona

1. El Pod queda `Pending` con `Insufficient cpu`: justo lo que hace crecer un clúster en la nube.
2. **Rompe y comprueba · 3 min:** baja la petición a `cpu: 50m`, borra y vuelve a crear el Pod: pasa a `Running`.

**Si no ves eso:** si tu máquina tuviera 100 CPU libres, sube la cifra.

## Autoevaluación del capítulo

```practica
id: k8s14-hpa
pregunta: ¿Qué objeto AÑADE o QUITA réplicas automáticamente según la carga (p. ej. CPU)?
texto: HPA
texto: HorizontalPodAutoscaler
pista: Horizontal Pod Autoscaler.
paso: Escalar a mano ante picos es lento.
paso: El HPA ajusta el número de réplicas según métricas como la CPU.
```

```practica
id: k8s14-pdb
pregunta: Un PodDisruptionBudget (PDB) garantiza que...
opciones:
- Los Pods nunca se reinicien
- [x] Durante mantenimientos siga habiendo un mínimo de réplicas disponibles
- Haya una sola réplica
- No se use HPA
pista: Protege la disponibilidad ante interrupciones voluntarias.
paso: Drenar un nodo podría tumbar demasiadas réplicas a la vez.
paso: El PDB fija un mínimo disponible para no cortar el servicio.
```
