# Módulo 17: Observabilidad y depuración

**Objetivo:** saber **qué está pasando** dentro del clúster y **por qué algo falla**: leer registros y eventos con precisión, medir CPU y memoria y entender las métricas que consume Prometheus, diagnosticar con un método los fallos típicos (Pending, ImagePullBackOff, CrashLoopBackOff, Service sin endpoints) y entrar a depurar contenedores sin shell y nodos con `kubectl debug`.

Necesitas un clúster local con metrics-server y `kubectl` (capítulos 0 y 14). Trabajas en `~/labs/kubernetes/aurora/observar`; todos los archivos están completos aquí. Cada salida es la que dio un clúster con Kubernetes 1.37.3 al ejecutar el ejemplo.

**Vienes de:** [Módulo 16: Kustomize: una base y un ajuste por entorno](/curso/kubernetes/16).

**Sigues con:** [Módulo 18: GitOps con Argo CD](/curso/kubernetes/18).

## Aprende construyendo

### Tema 1: Registros y eventos · Aplicación · 40 min

#### Explicación

Kubernetes guarda dos fuentes de información distintas:

- **Registros** (*logs*): lo que cada contenedor escribe en su salida estándar y de error. El kubelet los guarda en el nodo; `kubectl logs` los lee. Se pierden al borrarse el Pod (por eso en producción se envían a un sistema central).
- **Eventos**: lo que **Kubernetes** hace y le pasa a cada objeto: programado en un nodo, imagen descargada, sonda fallida, sin recursos. Viven una hora por defecto. `kubectl events` y `kubectl describe` los muestran.

Las opciones de `kubectl logs` que más se usan:

| Opción | Para qué |
|---|---|
| `-l app=x` | Registros de todos los Pods con esa etiqueta |
| `--prefix` | Antepone de qué Pod y contenedor viene cada línea |
| `--tail=N` / `--since=10m` | Solo lo reciente |
| `-f` | Seguir en vivo (Ctrl+C para salir) |
| `-c <contenedor>` / `--all-containers` | Pods con varios contenedores |
| `--previous` | El contenedor anterior, el que se reinició |

Las aplicaciones modernas escriben **registros estructurados** (JSON): una línea por evento con campos (`level`, `msg`…) que los sistemas centrales indexan y filtran.

#### Ejemplos

```animacion
km17-registros
```

![Captura real: kubectl logs con prefijo muestra las líneas JSON de podinfo, Python extrae nivel y mensaje y kubectl events lista la advertencia FailedScheduling por falta de CPU](./figures/m17-tema1-terminal.png)

**Ejemplo 1 · Una aplicación con registros estructurados**

podinfo (la aplicación de prueba del capítulo 15) escribe registros JSON; aquí la desplegamos directamente con su imagen.

`observar/podinfo.yaml`

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: obs
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: podinfo
  namespace: obs
spec:
  replicas: 1
  selector:
    matchLabels: { app: podinfo }
  template:
    metadata:
      labels: { app: podinfo }
    spec:
      containers:
        - name: podinfo
          image: ghcr.io/stefanprodan/podinfo:7.0.0
          ports:
            - containerPort: 9898
          resources:
            requests: { cpu: 10m, memory: 32Mi }
---
apiVersion: v1
kind: Service
metadata:
  name: podinfo
  namespace: obs
spec:
  selector: { app: podinfo }
  ports:
    - port: 9898
```

```bash
mkdir -p ~/labs/kubernetes/aurora/observar && cd ~/labs/kubernetes/aurora/observar
kubectl apply -f podinfo.yaml > /dev/null
kubectl rollout status deployment/podinfo -n obs --timeout=120s | tail -n 1
kubectl logs -n obs -l app=podinfo --prefix --tail=-1 | head -n 1 | cut -c1-120
```

```salida
deployment "podinfo" successfully rolled out
[pod/podinfo-8cd8c85db-q59xq/podinfo] {"level":"info","ts":"2026-12-15T14:39:36.515Z","caller":"podinfo/main.go:155","ms
```

**Ejemplo 2 · Leer los campos, no el texto**

```bash
kubectl logs -n obs deployment/podinfo | python3 -c "import json, sys; [print(e['level'], '·', e['msg']) for e in map(json.loads, sys.stdin)]" | head -n 4
kubectl logs -n obs deployment/podinfo --since=1h | python3 -c "import json, sys; print(sum(1 for l in sys.stdin if json.loads(l)['level'] == 'error'), 'errores en la última hora')"
```

```salida
info · Starting podinfo
info · loaded the JWT signing key
info · Artifact loaded
info · Starting HTTP Server.
0 errores en la última hora
```

Con registros JSON, contar errores es contar un campo. (`jq` es la herramienta habitual para esto en la terminal; aquí usamos Python, que ya tienes.)

**Ejemplo 3 · Los eventos explican lo que los registros no**

Un Pod que pide más CPU de la que tiene el clúster nunca arranca, así que no tiene registros. Los eventos dicen por qué.

```bash
kubectl run gloton -n obs --image=alpine:3.25 --restart=Never --overrides='{"spec":{"containers":[{"name":"gloton","image":"alpine:3.25","command":["sleep","3600"],"resources":{"requests":{"cpu":"100"}}}]}}' > /dev/null
until kubectl events -n obs --for pod/gloton --types=Warning 2>/dev/null | grep -q FailedScheduling; do sleep 2; done
kubectl logs -n obs gloton 2>&1 | head -n 1
kubectl events -n obs --for pod/gloton --types=Warning -o jsonpath='{range .items[*]}{.reason}: {.message}{"\n"}{end}' | head -n 1
kubectl delete pod gloton -n obs > /dev/null
```

```salida
FailedScheduling: 0/1 nodes are available: 1 Insufficient cpu. preemption: 0/1 nodes are available: 1 Preemption is not helpful for scheduling.
```

`--overrides` completa el Pod con JSON: `cpu: "100"` son cien núcleos: el Pod queda sin nodo, sin registros (no hay contenedor), y el evento `FailedScheduling` dice exactamente la causa.

#### Comprueba que funciona

1. Ejecuta `kubectl logs -n obs deployment/podinfo -f` y, en otra terminal, haz peticiones a la aplicación; sal con Ctrl+C.
2. **Rompe y comprueba · 2 min:** predice qué devuelve `kubectl logs` de un Pod que se borró. Bórralo y pídeselos: `NotFound`. Los registros se van con el Pod; en producción se envían antes a un sistema central (Loki, Elasticsearch o el de tu nube).

**Si no ves eso:** si `kubectl events` no existe en tu `kubectl`, usa `kubectl get events -n obs --field-selector involvedObject.name=gloton`.

---

### Tema 2: Métricas: de kubectl top a Prometheus · Experto · 40 min

#### Explicación

Hay dos tipos de métricas en un clúster:

1. **Métricas de recursos** (CPU y memoria por Pod y nodo): las mide **metrics-server** y se ven con `kubectl top`. Las usan el HPA (capítulo 14) y `kubectl top`; solo guardan el último valor.
2. **Métricas de la aplicación** (peticiones, errores, latencia, tamaño de colas): las publica la propia aplicación en una ruta HTTP, normalmente `/metrics`, en el **formato de texto de Prometheus**. **Prometheus** las recoge cada pocos segundos, guarda su historia y permite consultas y alertas; **Grafana** las dibuja.

El formato de Prometheus es simple: líneas `# HELP` (qué es), `# TYPE` (tipo: `counter` solo sube, `gauge` sube y baja, `histogram` reparte en cubetas) y luego `nombre{etiquetas} valor`.

Instalar Prometheus y Grafana completos es un proyecto en sí (el chart `kube-prometheus-stack` de Helm es la forma habitual); aquí aprendes a leer lo que ellos leen.

#### Ejemplos

```animacion
km17-metricas
```

![Captura real: kubectl top muestra el uso del Pod de podinfo, la API de métricas lo da en nanonúcleos y KiB, y el contador http_requests_total llega a 11: diez peticiones más la consulta inicial a /metrics](./figures/m17-tema2-terminal.png)

**Ejemplo 1 · `kubectl top` y la API de métricas**

```bash
cd ~/labs/kubernetes/aurora/observar
until kubectl top pod -n obs -l app=podinfo > /dev/null 2>&1; do sleep 5; done
kubectl top pod -n obs -l app=podinfo --no-headers | awk '{print "podinfo · CPU", $2, "· memoria", $3}' | sed -E 's/[0-9]+m/<N>m/; s/[0-9]+Mi/<N>Mi/'
kubectl get --raw /apis/metrics.k8s.io/v1beta1/namespaces/obs/pods | python3 -c "import json, sys; [print(c['name'], c['usage']) for p in json.load(sys.stdin)['items'] for c in p['containers']]" | sed -E "s/'cpu': '[0-9]+n?'/'cpu': '<N>n'/; s/[0-9]+Ki/<N>Ki/"
```

```salida
podinfo · CPU <N>m · memoria <N>Mi
podinfo {'cpu': '<N>n', 'memory': '<N>Ki'}
```

`n` son nanonúcleos (mil millones = un núcleo; un Pod ocioso puede marcar `0`) y `Ki` kibibytes; `kubectl top` los redondea a milinúcleos (`m`) y MiB.

**Ejemplo 2 · Las métricas de la aplicación**

```bash
kubectl run cliente -n obs --image=curlimages/curl:8.24.0 --command -- sleep 3600 > /dev/null
kubectl wait --for=condition=Ready pod/cliente -n obs --timeout=60s > /dev/null
kubectl exec -n obs cliente -- curl -s http://podinfo:9898/metrics | grep -E '^# (HELP|TYPE) (go_goroutines|process_resident_memory_bytes)'
kubectl exec -n obs cliente -- curl -s http://podinfo:9898/metrics | grep -c '^# TYPE'
```

```salida
# HELP go_goroutines Number of goroutines that currently exist.
# TYPE go_goroutines gauge
# HELP process_resident_memory_bytes Resident memory size in bytes.
# TYPE process_resident_memory_bytes gauge
42
```

Decenas de métricas listas para Prometheus, sin configurar nada en la aplicación. Algunas, como el contador de peticiones, aparecen con la primera petición.

**Ejemplo 3 · Un contador que cuenta de verdad**

```bash
antes=$(kubectl exec -n obs cliente -- curl -s http://podinfo:9898/metrics | grep '^http_requests_total{status="200"}' | awk '{print $2}')
for i in $(seq 10); do kubectl exec -n obs cliente -- curl -s -o /dev/null http://podinfo:9898/version; done
despues=$(kubectl exec -n obs cliente -- curl -s http://podinfo:9898/metrics | grep '^http_requests_total{status="200"}' | awk '{print $2}')
echo "peticiones contadas: $((despues - ${antes:-0}))"
```

```salida
peticiones contadas: 11
```

Son 11 y no 10: la propia consulta de `antes` a `/metrics` también fue una petición con respuesta 200, y se contó después de responder. Prometheus calcula con estos contadores la tasa de peticiones (`rate(http_requests_total[5m])`) y el porcentaje de errores, que son la base de las alertas.

#### Comprueba que funciona

1. Ejecuta `kubectl top pods -A --sort-by=memory | head` para ver qué gasta más memoria en el clúster.
2. Busca en `/metrics` una métrica de tipo `histogram` y lee sus líneas `_bucket`.
3. **Rompe y comprueba · 2 min:** predice qué pasa con `kubectl top` en un clúster sin metrics-server. En Docker Desktop recién instalado: `error: Metrics API not available`. Sin metrics-server, tampoco hay HPA por CPU (capítulo 14).

**Si no ves eso:** si `kubectl top` tarda, metrics-server necesita hasta un minuto para la primera medición de un Pod nuevo.

---

### Tema 3: Diagnosticar fallos con método · Experto · 45 min

#### Explicación

Casi todos los problemas se reconocen por el **estado** del Pod. Un método fijo ahorra horas:

| Lo que ves | Dónde mirar | Causas típicas |
|---|---|---|
| `Pending` | `kubectl events --for pod/x` | Sin recursos, afinidad o taints (capítulo 14), PVC sin volumen |
| `ImagePullBackOff` / `ErrImagePull` | Eventos | Nombre o etiqueta mal escritos, registro privado sin credenciales |
| `CrashLoopBackOff` | `kubectl logs --previous` y `lastState` | La aplicación termina: configuración o dependencia que falta |
| `OOMKilled` | `lastState.terminated.reason` | Límite de memoria bajo (capítulo 5) |
| `Running` pero `0/1 READY` | `kubectl describe pod` (sondas) | La readinessProbe falla |
| El Service no responde | `kubectl get endpointslices` | Selector que no coincide con las etiquetas de los Pods |

`CrashLoopBackOff` no es la causa sino el síntoma: Kubernetes reinicia el contenedor con esperas cada vez más largas (10 s, 20 s, 40 s… hasta 5 minutos).

#### Ejemplos

```animacion
km17-diagnostico
```

![Captura real: tres despliegues rotos muestran ErrImagePull, CrashLoopBackOff y un Service sin endpoints; los registros anteriores dan el error de conexión y corregir el selector llena los endpoints](./figures/m17-tema3-terminal.png)

**Ejemplo 1 · Tres aplicaciones rotas**

`observar/rotas.yaml`

<details>
<summary>Red de seguridad: ver código completo (52 líneas)</summary>

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: imagen-mal
  namespace: obs
spec:
  selector: { matchLabels: { app: imagen-mal } }
  template:
    metadata: { labels: { app: imagen-mal } }
    spec:
      containers:
        - name: web
          image: traefik/whoami:v9.9.9            # esa versión no existe
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: se-cae
  namespace: obs
spec:
  selector: { matchLabels: { app: se-cae } }
  template:
    metadata: { labels: { app: se-cae } }
    spec:
      containers:
        - name: app
          image: alpine:3.25
          command: ["sh", "-c", "echo 'conectando a bd:5432...'; echo 'ERROR: no se pudo conectar a la base de datos' >&2; sleep 5; exit 3"]
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: catalogo
  namespace: obs
spec:
  selector: { matchLabels: { app: catalogo } }
  template:
    metadata: { labels: { app: catalogo } }
    spec:
      containers:
        - name: web
          image: traefik/whoami:v1.12.0
---
apiVersion: v1
kind: Service
metadata:
  name: catalogo
  namespace: obs
spec:
  selector: { app: catalgo }                    # error de escritura
  ports:
    - port: 80
```

</details>

```bash
cd ~/labs/kubernetes/aurora/observar
kubectl apply -f rotas.yaml > /dev/null
until kubectl get pods -n obs -l app=se-cae -o jsonpath='{.items[0].status.containerStatuses[0].restartCount}' | grep -qv '^0$'; do sleep 2; done
until kubectl get pods -n obs -l app=imagen-mal -o jsonpath='{.items[0].status.containerStatuses[0].state.waiting.reason}' | grep -q 'ImagePull'; do sleep 2; done
kubectl rollout status deployment/catalogo -n obs --timeout=90s > /dev/null
kubectl get pods -n obs -l 'app in (imagen-mal,se-cae,catalogo)' -o jsonpath='{range .items[*]}{.metadata.labels.app}: {.status.phase} · {.status.containerStatuses[0].state.waiting.reason}{"\n"}{end}' | sort | sed -E 's/ · $/ · sin problemas/; s/ErrImagePull|ImagePullBackOff/ErrImagePull o ImagePullBackOff/; s/se-cae: Running · .*/se-cae: Running · se reinicia (CrashLoopBackOff)/'
```

```salida
catalogo: Running · sin problemas
imagen-mal: Pending · ErrImagePull o ImagePullBackOff
se-cae: Running · se reinicia (CrashLoopBackOff)
```

Los dos primeros nombres de estado alternan con el tiempo; el diagnóstico es el mismo.

**Ejemplo 2 · Imagen y caída: eventos, `--previous` y `lastState`**

```bash
kubectl get events -n obs --field-selector type=Warning -o jsonpath='{range .items[*]}{.reason} {.involvedObject.name}{"\n"}{end}' | grep imagen-mal | awk '{print $1}' | sort -u
pod=$(kubectl get pods -n obs -l app=se-cae -o jsonpath='{.items[0].metadata.name}')
until kubectl get pod -n obs $pod -o jsonpath='{.status.containerStatuses[0].state.running}' | grep -q started; do sleep 1; done
kubectl logs -n obs $pod --previous
kubectl get pod -n obs $pod -o jsonpath='código de salida: {.status.containerStatuses[0].lastState.terminated.exitCode} · motivo: {.status.containerStatuses[0].lastState.terminated.reason}{"\n"}'
```

```salida
Failed
conectando a bd:5432...
ERROR: no se pudo conectar a la base de datos
código de salida: 3 · motivo: Error
```

La imagen no existe (`Failed` al descargarla, y Kubernetes reintenta con espera: `BackOff`). La caída la explica el propio programa: no encontró su base de datos y salió con código 3.

**Ejemplo 3 · El Service que no tiene a nadie detrás**

```bash
kubectl get endpointslices -n obs -l kubernetes.io/service-name=catalogo -o jsonpath='endpoints: {.items[0].endpoints}{"\n"}'
kubectl get service catalogo -n obs -o jsonpath='selector del Service: {.spec.selector}{"\n"}'
kubectl get pods -n obs -l app=catalogo --show-labels --no-headers | awk '{print "etiquetas del Pod:", $NF}' | sed -E 's/,pod-template-hash=[a-z0-9]+//'
kubectl patch service catalogo -n obs -p '{"spec":{"selector":{"app":"catalogo"}}}' > /dev/null
sleep 2
kubectl get endpointslices -n obs -l kubernetes.io/service-name=catalogo -o jsonpath='endpoints listos: {.items[0].endpoints[*].conditions.ready}{"\n"}'
kubectl delete -f rotas.yaml > /dev/null
```

```salida
endpoints: null
selector del Service: {"app":"catalgo"}
etiquetas del Pod: app=catalogo
endpoints listos: true
```

La aplicación estaba bien: el fallo era una letra en el selector.

#### Comprueba que funciona

1. Ejecuta `kubectl describe pod -n obs $pod` y busca en la sección `Last State` lo mismo que dio el `jsonpath`.
2. **Rompe y comprueba · 2 min:** predice qué estado muestra un contenedor que excede su límite de memoria. Crea uno con `limits.memory: 16Mi` que reserve más (por ejemplo `tail /dev/zero`): `lastState.terminated.reason` dice `OOMKilled` y el código de salida es 137.

**Si no ves eso:** si `se-cae` aún no tiene reinicios, espera unos segundos: el primer reinicio llega casi enseguida, pero los siguientes se espacian.

---

### Tema 4: `kubectl debug`: entrar donde no hay shell · Experto · 40 min

#### Explicación

Las imágenes bien hechas son mínimas: sin shell, sin `ps`, sin `curl` (como `traefik/whoami`, compilada sobre `scratch`). Es más seguro, pero `kubectl exec … sh` falla. `kubectl debug` resuelve eso de tres formas:

| Forma | Comando | Qué hace |
|---|---|---|
| **Contenedor efímero** | `kubectl debug <pod> --image=<herramientas> --target=<contenedor>` | Agrega un contenedor temporal al Pod **en marcha**, compartiendo red y procesos con el contenedor objetivo |
| **Copia del Pod** | `kubectl debug <pod> --copy-to=<nuevo> …` | Crea una copia modificable (otra imagen, otro comando) sin tocar el original |
| **Nodo** | `kubectl debug node/<nodo> --image=…` | Un Pod privilegiado en ese nodo, con el sistema de archivos del nodo en `/host` |

`--profile` elige los permisos del contenedor de depuración (`general`, `baseline`, `restricted`, `netadmin`, `sysadmin`). Los contenedores efímeros no se pueden quitar: desaparecen cuando se borra el Pod.

#### Ejemplos

```animacion
km17-debug
```

![Captura real: exec sh falla en el contenedor de whoami porque no hay shell, el contenedor efímero ve el proceso /whoami y consulta la web por localhost, y la depuración del nodo lee su sistema operativo en /host](./figures/m17-tema4-terminal.png)

**Ejemplo 1 · Una imagen sin shell**

```bash
cd ~/labs/kubernetes/aurora/observar
kubectl run minima -n obs --image=traefik/whoami:v1.12.0 > /dev/null
kubectl wait --for=condition=Ready pod/minima -n obs --timeout=60s > /dev/null
kubectl exec -n obs minima -- sh 2>&1 | grep -o 'exec: "sh": executable file not found in $PATH'
```

```salida
exec: "sh": executable file not found in $PATH
```

**Ejemplo 2 · Un contenedor efímero**

Normalmente se usa con `-it` para una sesión interactiva; aquí le damos un comando para ver su salida.

```bash
kubectl debug -n obs minima --image=alpine:3.25 --target=minima --profile=general -c depurador -- sh -c 'ps -o pid,args | grep -E "PI[D]|/whoam[i]$"; wget -qO- http://localhost/ | head -n 2' 2>&1 | grep -v '^Targeting'
kubectl wait --for=jsonpath='{.status.ephemeralContainerStatuses[0].state.terminated.reason}'=Completed pod/minima -n obs --timeout=60s > /dev/null
kubectl logs -n obs minima -c depurador
kubectl get pod minima -n obs -o jsonpath='contenedores: {.spec.containers[*].name} · efímeros: {.spec.ephemeralContainers[*].name}{"\n"}'
```

```salida
PID   COMMAND
    1 /whoami
Hostname: minima
IP: 127.0.0.1
contenedores: minima · efímeros: depurador
```

El contenedor `depurador` vio el proceso `/whoami` (PID 1) y llegó a la web por `localhost`, porque comparte la red del Pod.

**Ejemplo 3 · Una copia del Pod y el nodo**

```bash
kubectl debug -n obs minima --copy-to=minima-copia --image=alpine:3.25 --container=minima -- sh -c 'echo "copia con shell: $(cat /etc/alpine-release)"' > /dev/null
kubectl wait --for=jsonpath='{.status.phase}'=Succeeded pod/minima-copia -n obs --timeout=60s > /dev/null 2>&1; kubectl logs -n obs minima-copia -c minima
nodo=$(kubectl get nodes -o jsonpath='{.items[0].metadata.name}')
kubectl debug node/$nodo -n obs --image=alpine:3.25 --profile=general -- sh -c 'grep PRETTY_NAME /host/etc/os-release; test -d /host/var/log && echo "registros del nodo en /host/var/log"' 2>&1 | sed -E 's/node-debugger-[a-z0-9-]+/node-debugger-<POD>/'
depurador=$(kubectl get pods -n obs -o name | grep node-debugger)
kubectl wait --for=jsonpath='{.status.phase}'=Succeeded $depurador -n obs --timeout=60s > /dev/null
kubectl logs -n obs $depurador | sed -E 's/PRETTY_NAME=.*/PRETTY_NAME=<sistema del nodo>/'
kubectl delete namespace obs > /dev/null
```

```salida
copia con shell: 3.25.0
Creating debugging pod node-debugger-<POD> with container debugger on node vm.
PRETTY_NAME=<sistema del nodo>
registros del nodo en /host/var/log
```

La copia reemplazó la imagen del contenedor `minima` por una con shell, sin tocar el Pod original. El depurador de nodo es un Pod privilegiado: bórralo al terminar (aquí se va con el namespace) y úsalo solo con permiso de los administradores del clúster.

#### Comprueba que funciona

1. Abre una sesión interactiva: `kubectl debug -it -n obs minima --image=alpine:3.25 --target=minima` y prueba `ps` y `netstat -tln`; sal con `exit`.
2. Ejecuta `kubectl get pod minima -n obs -o yaml | grep -A5 ephemeralContainers` para ver cómo quedó registrado.
3. **Rompe y comprueba · 2 min:** predice qué ve el contenedor efímero sin `--target`. Repite el ejemplo 2 con otro nombre (`-c depurador2`) y sin `--target`: `ps` solo muestra sus propios procesos, no `/whoami`. Sin compartir el espacio de procesos no hay nada que inspeccionar.

**Si no ves eso:** si `kubectl debug` dice que los contenedores efímeros no están habilitados, tu clúster es muy antiguo (están estables desde la versión 1.25).

**Para ir más allá:** [Depurar aplicaciones](https://kubernetes.io/docs/tasks/debug/debug-application/) · [Contenedores efímeros](https://kubernetes.io/docs/concepts/workloads/pods/ephemeral-containers/) · [Arquitectura de registros](https://kubernetes.io/docs/concepts/cluster-administration/logging/) · [Prometheus](https://prometheus.io/docs/introduction/overview/) · [podinfo](https://github.com/stefanprodan/podinfo)

### Tema 5: Registros centralizados con Loki · Experto · 45 min

#### Explicación

`kubectl logs` solo muestra los registros de Pods que siguen existiendo: al borrarse uno, se pierden. Un sistema **centralizado** los recoge y guarda. **Loki** los almacena indexando solo etiquetas (barato), **Alloy** los recoge de cada Pod y se consultan con **LogQL**, normalmente desde Grafana.

`{app="tienda"} |= "ERROR"` significa: registros de la app tienda que contienen ERROR. Esta instalación es de práctica: guarda en el propio Pod.

#### Ejemplos

```animacion
k8x-loki
```

**Preparación** (usa tu clúster local del módulo 0 y Helm)

```bash
mkdir -p ~/labs/k8s/extra/loki && cd ~/labs/k8s/extra/loki
```

`loki.yaml`

```yaml
apiVersion: apps/v1
kind: Deployment
metadata: { name: loki, namespace: logs }
spec:
  selector: { matchLabels: { app: loki } }
  template:
    metadata: { labels: { app: loki } }
    spec:
      containers: [{ name: loki, image: "grafana/loki:3.6.3", ports: [{ containerPort: 3100 }] }]
---
apiVersion: v1
kind: Service
metadata: { name: loki, namespace: logs }
spec:
  selector: { app: loki }
  ports: [{ port: 3100 }]
```

`alloy.yaml`

```yaml
alloy:
  configMap:
    content: |
      discovery.kubernetes "pods" {
        role = "pod"
      }
      discovery.relabel "pods" {
        targets = discovery.kubernetes.pods.targets
        rule {
          source_labels = ["__meta_kubernetes_namespace"]
          target_label  = "namespace"
        }
        rule {
          source_labels = ["__meta_kubernetes_pod_label_app"]
          target_label  = "app"
        }
      }
      loki.source.kubernetes "pods" {
        targets    = discovery.relabel.pods.output
        forward_to = [loki.write.local.receiver]
      }
      loki.write "local" {
        endpoint {
          url = "http://loki.logs.svc:3100/loki/api/v1/push"
        }
      }
```

```bash
helm repo add grafana https://grafana.github.io/helm-charts
kubectl create ns logs
kubectl apply -f loki.yaml
helm install alloy grafana/alloy -n logs -f alloy.yaml
kubectl create deploy tienda --image=alpine:3.25 -- sh -c 'while true; do echo "pedido recibido"; echo "ERROR sin stock"; sleep 3; done'
kubectl -n logs wait --for=condition=ready pod --all --timeout=240s
sleep 45
```

En **otra terminal** deja abierto `kubectl -n logs port-forward svc/loki 3100` y consulta:

```bash
curl -sG localhost:3100/loki/api/v1/query_range --data-urlencode 'query={app="tienda"} |= "ERROR"' --data-urlencode limit=3
```

```salida
{"status":"success", ... "namespace":"default" ... "ERROR sin stock\n" ... }
```

#### Comprueba que funciona

1. Cada línea llega con las etiquetas `namespace` y `app`.
2. **Rompe y comprueba · 3 min:** consulta `{app="tiemda"}` (mal escrito): la respuesta es `success` con `"result":[]`. Una etiqueta errónea no da error.

**Si no ves eso:** si `result` está vacío, revisa `kubectl -n logs logs ds/alloy -c alloy`.

## Autoevaluación del capítulo

```practica
id: k8s17-logs
pregunta: ¿Qué comando muestra los logs de un Pod?
texto: kubectl logs
pista: Como docker logs, pero con kubectl.
paso: Para depurar hay que ver la salida del contenedor.
paso: kubectl logs <pod> la muestra.
```

```practica
id: k8s17-describe
pregunta: Si un Pod no arranca, ¿qué comando muestra sus eventos y la razón (p. ej. ImagePullBackOff)?
texto: kubectl describe
pista: "Describe" el objeto con sus eventos.
paso: get muestra el estado resumido.
paso: kubectl describe pod <pod> muestra eventos y la causa del fallo.
```
