# Módulo 9: Jobs, CronJobs, DaemonSets, contenedores init y sidecars

**Objetivo:** ejecutar las cargas que no son «un servidor que corre siempre»: tareas que deben **terminar** (Jobs), tareas **programadas** (CronJobs), un Pod **en cada nodo** (DaemonSets), y preparar o acompañar a la aplicación principal con **contenedores init** y **sidecars nativos**.

Necesitas un clúster local y `kubectl` (capítulo 0). Trabajas en `~/labs/kubernetes/aurora/tareas`; todos los archivos están completos aquí. Cada salida es la que dio un clúster con Kubernetes 1.37.3 al ejecutar el ejemplo.

**Vienes de:** [Módulo 8: StatefulSets: identidad estable, disco por Pod y PostgreSQL](/curso/kubernetes/8).

**Sigues con:** [Módulo 10: Ingress y Gateway API: una entrada HTTP para todo el clúster](/curso/kubernetes/10).

## Aprende construyendo

### Tema 1: Jobs: tareas que terminan · Intermedio · 40 min

#### Explicación

Un Deployment reinicia sus Pods para siempre; una migración de base de datos, un informe o un lote de facturas, en cambio, deben **ejecutarse hasta terminar bien y parar**. Para eso existe el **Job**: crea Pods hasta que **`completions`** de ellos terminen con código 0.

Campos clave:

| Campo | Qué hace |
|---|---|
| `completions` | Cuántas ejecuciones exitosas hacen falta (por defecto 1) |
| `parallelism` | Cuántos Pods corren a la vez |
| `backoffLimit` | Cuántos fallos se toleran antes de dar el Job por fallido (por defecto 6) |
| `activeDeadlineSeconds` | Tiempo máximo total; si se pasa, el Job falla |
| `ttlSecondsAfterFinished` | Borra el Job y sus Pods N segundos después de terminar |

La plantilla del Pod de un Job debe tener `restartPolicy: Never` (un Pod nuevo por cada intento) u `OnFailure` (reiniciar el contenedor en el mismo Pod).

#### Ejemplos

```animacion
km09-jobs
```

![Captura real: el Job de facturas completa 6 de 6 con 3 Pods en paralelo, y el Job que siempre falla se detiene tras 2 reintentos con BackoffLimitExceeded](./figures/m09-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `completions` / `parallelism` | Repartir un lote en varias ejecuciones simultáneas | Todo se procesa en serie, lento |
| `backoffLimit` | Un fallo persistente no reintenta para siempre | Pods fallidos acumulados sin fin |
| `ttlSecondsAfterFinished` | Limpieza automática | Miles de Jobs terminados ensucian el namespace |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Un lote de facturas en paralelo**

`tareas/facturas.yaml`

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: aurora-facturas
spec:
  completions: 6              # 6 lotes en total
  parallelism: 3              # 3 a la vez
  completionMode: Indexed     # cada Pod recibe su número de lote (0 a 5)
  backoffLimit: 2
  ttlSecondsAfterFinished: 300
  template:
    spec:
      restartPolicy: Never
      containers:
        - name: facturador
          image: alpine:3.25
          command: ["sh", "-c", "echo \"lote $JOB_COMPLETION_INDEX facturado\"; sleep 2"]
```

```bash
mkdir -p ~/labs/kubernetes/aurora/tareas && cd ~/labs/kubernetes/aurora/tareas
kubectl apply -f facturas.yaml
kubectl wait --for=condition=Complete job/aurora-facturas --timeout=120s
kubectl get job aurora-facturas --no-headers | awk '{print $1, $2, $3}'
kubectl logs -l job-name=aurora-facturas --tail=1 | sort
```

```salida
job.batch/aurora-facturas created
job.batch/aurora-facturas condition met
aurora-facturas Complete 6/6
lote 0 facturado
lote 1 facturado
lote 2 facturado
lote 3 facturado
lote 4 facturado
lote 5 facturado
```

Con `completionMode: Indexed`, cada Pod recibe en `JOB_COMPLETION_INDEX` qué parte del trabajo le toca.

**Ejemplo 2 · Un Job que falla**

`tareas/migracion.yaml`

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: aurora-migracion
spec:
  backoffLimit: 2             # el intento original y 2 reintentos
  template:
    spec:
      restartPolicy: Never
      containers:
        - name: migrar
          image: alpine:3.25
          command: ["sh", "-c", "echo 'ERROR: la columna precio ya existe'; exit 1"]
```

```bash
kubectl apply -f migracion.yaml > /dev/null
kubectl wait --for=condition=Failed job/aurora-migracion --timeout=180s > /dev/null
kubectl get job aurora-migracion -o jsonpath='{.status.conditions[?(@.type=="Failed")].reason}{"\n"}'
kubectl get pods -l job-name=aurora-migracion --no-headers | wc -l | awk '{print "Pods creados: " $1}'
kubectl logs -l job-name=aurora-migracion --tail=1 | sort -u
```

```salida
BackoffLimitExceeded
Pods creados: 3
ERROR: la columna precio ya existe
```

Tres Pods (el original y dos reintentos, con esperas crecientes entre ellos) y el Job queda `Failed` con el motivo `BackoffLimitExceeded`.

**Ejemplo 3 · Un tiempo máximo**

```bash
kubectl create job aurora-lento --image=alpine:3.25 -- sh -c 'sleep 600' > /dev/null
kubectl patch job aurora-lento -p '{"spec":{"activeDeadlineSeconds":5}}' > /dev/null
kubectl wait --for=condition=Failed job/aurora-lento --timeout=60s > /dev/null
kubectl get job aurora-lento -o jsonpath='{.status.conditions[?(@.type=="Failed")].reason}{"\n"}'
kubectl delete job aurora-migracion aurora-lento > /dev/null
```

```salida
DeadlineExceeded
```

#### Comprueba que funciona

1. Cambia `parallelism` a 6 y mide con `time kubectl wait …` cuánto tarda ahora el lote.
2. Vuelve a aplicar `facturas.yaml` después de que termine: no pasa nada (un Job terminado no se repite). Bórralo y aplícalo de nuevo.
3. **Rompe y comprueba · 2 min:** predice qué pasa si cambias la imagen de un Job ya creado. Edita `facturas.yaml` con otra imagen y aplica: la API lo rechaza (`field is immutable`) porque la plantilla de un Job no se puede cambiar. Los Jobs se borran y se crean de nuevo.

**Si no ves eso:** si un Job no termina nunca, mira sus Pods con `kubectl get pods -l job-name=<job>`: un Pod en `Pending` o en `ImagePullBackOff` no cuenta como intento fallido.

---

### Tema 2: CronJobs: tareas programadas · Intermedio · 40 min

#### Explicación

Un **CronJob** crea un Job según un horario en formato **cron** (`minuto hora día-del-mes mes día-de-la-semana`). Ejemplos: `*/5 * * * *` cada 5 minutos, `0 3 * * *` todos los días a las 3:00, `0 8 * * 1-5` de lunes a viernes a las 8:00. Con `timeZone: America/Bogota` el horario se interpreta en esa zona; sin él, en UTC.

Campos que evitan problemas en producción:

| Campo | Qué hace |
|---|---|
| `concurrencyPolicy` | `Allow` (por defecto), `Forbid` (no iniciar si el anterior sigue corriendo) o `Replace` (cancelar el anterior) |
| `successfulJobsHistoryLimit` / `failedJobsHistoryLimit` | Cuántos Jobs terminados conservar (3 y 1 por defecto) |
| `startingDeadlineSeconds` | Si se perdió la hora (clúster caído), hasta cuándo vale la pena ejecutarlo tarde |
| `suspend: true` | Pausar el CronJob sin borrarlo |

Para probar un CronJob sin esperar su horario: `kubectl create job <nombre> --from=cronjob/<cronjob>`.

#### Ejemplos

```animacion
km09-cronjobs
```

![Captura real: el CronJob de respaldo cada minuto en hora de Bogotá crea su primer Job a la hora en punto, se ejecuta a mano con create job --from y queda suspendido](./figures/m09-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `timeZone` | El horario en tu zona horaria | Un «todos los días a las 3» que corre a las 22 hora local |
| `concurrencyPolicy: Forbid` | Nunca dos respaldos a la vez | Ejecuciones solapadas que compiten por los mismos datos |
| `create job --from=cronjob` | Probar ya, sin esperar la hora | Descubres el error a las 3 de la mañana |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Un respaldo cada minuto**

`tareas/respaldo.yaml`

```yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: aurora-respaldo
spec:
  schedule: "* * * * *"            # cada minuto (para el laboratorio; en producción, p. ej. "0 3 * * *")
  timeZone: America/Bogota
  concurrencyPolicy: Forbid        # nunca dos respaldos a la vez
  successfulJobsHistoryLimit: 2
  failedJobsHistoryLimit: 1
  jobTemplate:
    spec:
      backoffLimit: 1
      template:
        spec:
          restartPolicy: Never
          containers:
            - name: respaldo
              image: alpine:3.25
              command: ["sh", "-c", "echo \"respaldo listo $(date +%H:%M)\""]
```

```bash
cd ~/labs/kubernetes/aurora/tareas
kubectl apply -f respaldo.yaml
kubectl get cronjob aurora-respaldo -o custom-columns=NOMBRE:.metadata.name,HORARIO:.spec.schedule,ZONA:.spec.timeZone,SUSPENDIDO:.spec.suspend
for i in $(seq 30); do kubectl get jobs -l batch.kubernetes.io/cronjob-name=aurora-respaldo --no-headers 2>/dev/null | grep -q . && break; sleep 3; done
kubectl get jobs --no-headers -o custom-columns=JOB:.metadata.name | grep '^aurora-respaldo-' | sed -E 's/[0-9]+$/<minuto>/' | sort -u
```

```salida
cronjob.batch/aurora-respaldo created
NOMBRE            HORARIO     ZONA             SUSPENDIDO
aurora-respaldo   * * * * *   America/Bogota   false
aurora-respaldo-<minuto>
```

Cada Job se llama `aurora-respaldo-<marca de tiempo>`: el número indica el minuto programado.

**Ejemplo 2 · Ejecutarlo ya, a mano**

```bash
kubectl create job respaldo-manual --from=cronjob/aurora-respaldo
kubectl wait --for=condition=Complete job/respaldo-manual --timeout=60s > /dev/null
kubectl logs job/respaldo-manual | sed -E 's/[0-9]{2}:[0-9]{2}/HH:MM/'
```

```salida
job.batch/respaldo-manual created
respaldo listo HH:MM
```

**Ejemplo 3 · Suspender sin borrar**

```bash
kubectl patch cronjob aurora-respaldo -p '{"spec":{"suspend":true}}' > /dev/null
kubectl get cronjob aurora-respaldo -o jsonpath='suspendido: {.spec.suspend}{"\n"}'
kubectl delete cronjob aurora-respaldo > /dev/null
```

```salida
suspendido: true
```

Suspendido, el CronJob no crea Jobs nuevos; al ponerlo de nuevo en `false`, retoma el horario. Al borrarlo se borran también sus Jobs, incluido `respaldo-manual`: `--from=cronjob` lo creó como hijo del CronJob.

#### Comprueba que funciona

1. Deja el CronJob corriendo 4 minutos y comprueba que solo se conservan 2 Jobs completados (`successfulJobsHistoryLimit: 2`).
2. Cambia el comando a `sleep 90` con `concurrencyPolicy: Forbid` y comprueba que nunca hay dos Jobs activos a la vez.
3. **Rompe y comprueba · 2 min:** predice qué pasa con un horario mal escrito. Cambia `schedule` a `"60 * * * *"` y aplica: la API lo rechaza: `spec.schedule: Invalid value: "60 * * * *": end of range (60) above maximum (59)`. El minuto va de 0 a 59.

**Si no ves eso:** si no aparece ningún Job en el ejemplo 1 tras 90 segundos, mira `kubectl describe cronjob aurora-respaldo`: un `timeZone` inválido o `suspend: true` explican el silencio.

---

### Tema 3: DaemonSets: un Pod en cada nodo · Intermedio · 35 min

#### Explicación

Algunas tareas deben correr **en cada nodo** del clúster: recolectar los registros del nodo, exportar sus métricas, configurar su red o su almacenamiento. Un **DaemonSet** garantiza exactamente eso: **un Pod por nodo**. Cuando se agrega un nodo, le crea su Pod; cuando se quita, lo borra.

Detalles importantes:

- Con **`nodeSelector`** (o afinidad, capítulo 14) se limita a un subconjunto de nodos: por ejemplo, solo los que tienen GPU.
- Los nodos del plano de control suelen tener un ***taint*** (una marca que repele Pods). Para correr también ahí, el DaemonSet declara una ***toleration*** que la acepta.
- Para leer archivos del nodo (registros en `/var/log`), el DaemonSet monta un volumen `hostPath` **de solo lectura**: es uno de los pocos usos legítimos de `hostPath`.

Ejemplos reales de DaemonSets: Fluent Bit (registros), el *node-exporter* de Prometheus (métricas), los agentes de red de Calico o Cilium. Tu clúster ya trae algunos: `kubectl get daemonsets -A`.

#### Ejemplos

```animacion
km09-daemonsets
```

![Captura real: el DaemonSet aurora-agente tiene tantos Pods como nodos, cada uno lee el nombre de su nodo y la carpeta /var/log del nodo montada de solo lectura](./figures/m09-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| DaemonSet | Un Pod por nodo, también en los nodos nuevos | Hay que acordarse de desplegar el agente en cada nodo |
| `tolerations` | Correr también en nodos con *taints* | El agente falta justo en los nodos del plano de control |
| `hostPath` de solo lectura | Leer los archivos del nodo sin poder cambiarlos | Un agente con escritura en el nodo es un riesgo |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Un agente en cada nodo**

`tareas/agente.yaml`

```yaml
apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: aurora-agente
spec:
  selector:
    matchLabels:
      app: aurora-agente
  template:
    metadata:
      labels:
        app: aurora-agente
    spec:
      terminationGracePeriodSeconds: 1
      tolerations:                        # correr también en nodos del plano de control
        - key: node-role.kubernetes.io/control-plane
          operator: Exists
          effect: NoSchedule
      volumes:
        - name: logs-del-nodo
          hostPath:
            path: /var/log
      containers:
        - name: agente
          image: alpine:3.25
          command: ["sh", "-c", "echo \"agente en $NODO\"; sleep 3600"]
          env:
            - name: NODO
              valueFrom:
                fieldRef:
                  fieldPath: spec.nodeName
          volumeMounts:
            - name: logs-del-nodo
              mountPath: /host/var/log
              readOnly: true              # solo leer los registros del nodo
          resources:
            requests: {cpu: 10m, memory: 16Mi}
            limits:   {memory: 64Mi}
```

```bash
cd ~/labs/kubernetes/aurora/tareas
kubectl apply -f agente.yaml
kubectl rollout status daemonset/aurora-agente --timeout=120s | tail -n 1
echo "nodos: $(kubectl get nodes --no-headers | wc -l) · Pods del agente: $(kubectl get pods -l app=aurora-agente --no-headers | wc -l)"
kubectl get daemonset aurora-agente --no-headers | awk '{print "DESIRED", $2, "· READY", $4}'
```

```salida
daemonset.apps/aurora-agente created
daemon set "aurora-agente" successfully rolled out
nodos: 1 · Pods del agente: 1
DESIRED 1 · READY 1
```

**Ejemplo 2 · Cada Pod ve su nodo**

```bash
kubectl logs -l app=aurora-agente | sed -E 's/agente en .+/agente en <nombre del nodo>/'
kubectl exec daemonset/aurora-agente -- sh -c 'ls /host/var/log | head -n 3 | wc -l | awk "{print \"archivos de registro visibles: \" \$1}"'
kubectl exec daemonset/aurora-agente -- sh -c 'touch /host/var/log/prueba 2>&1; true'
```

```salida
agente en <nombre del nodo>
archivos de registro visibles: 3
touch: /host/var/log/prueba: Read-only file system
```

El agente lee los registros del nodo, pero no puede escribir en ellos: el montaje es de solo lectura.

**Ejemplo 3 · Los DaemonSets que ya trae tu clúster**

```bash
kubectl get daemonsets -A --no-headers | awk '{print $1, $2}'
kubectl delete -f agente.yaml > /dev/null
```

```salida
default aurora-agente
kube-system svclb-traefik-f9a898b4
```

En k3s, `svclb-traefik` es el DaemonSet de ServiceLB que atiende los Services `LoadBalancer` en cada nodo (capítulo 3). En otros clústeres verás `kube-proxy`, el agente de red (`calico-node`, `cilium`) o el de registros.

#### Comprueba que funciona

1. Agrega `nodeSelector: {disco: ssd}` a la plantilla y aplica: el DaemonSet baja a 0 Pods. Etiqueta tu nodo con `kubectl label node <nombre> disco=ssd` y vuelve a 1.
2. Actualiza la imagen del agente y mira `kubectl rollout status daemonset/aurora-agente`: los DaemonSets también hacen rolling update, nodo por nodo.
3. **Rompe y comprueba · 2 min:** predice qué pasa si intentas escalar un DaemonSet. Ejecuta `kubectl scale daemonset aurora-agente --replicas=3`: falla con `the server could not find the requested resource`, porque un DaemonSet no tiene la operación de escalar: su número de Pods es el número de nodos.

**Si no ves eso:** si `DESIRED` es menor que el número de nodos, algún nodo tiene un *taint* que el DaemonSet no tolera: `kubectl describe node <nombre> | grep Taints`.

---

### Tema 4: Contenedores init y sidecars nativos · Experto · 45 min

#### Explicación

Un Pod puede tener, además de sus contenedores principales:

- **Contenedores init** (`initContainers`): corren **antes** que los principales, **uno tras otro**, y cada uno debe **terminar con éxito**. Si uno falla, el kubelet lo reintenta y los principales no arrancan. Sirven para preparar: esperar a que exista una dependencia, migrar un esquema, descargar configuración, ajustar permisos de un volumen.
- **Sidecars nativos**: un contenedor en `initContainers` con **`restartPolicy: Always`**. Arranca antes que los principales, **sigue corriendo** junto a ellos durante toda la vida del Pod y se detiene **después** de ellos. Es la forma correcta (estable desde Kubernetes 1.33) de los acompañantes del capítulo 1: proxies, agentes de registros, renovadores de certificados.

La ventaja del sidecar nativo frente a poner un contenedor más en `containers` se ve en un **Job**: con un sidecar «a la antigua», el Pod nunca termina porque el acompañante sigue corriendo; con un sidecar nativo, el Job termina cuando termina el contenedor principal, y Kubernetes detiene el sidecar solo.

#### Ejemplos

```animacion
km09-init-sidecar
```

![Captura real: el Pod queda en Init:0/1 hasta que el Service aurora-db existe, luego arranca; y el Job con sidecar nativo termina Complete mientras el sidecar envía sus registros](./figures/m09-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Contenedor init | Preparar o esperar antes de arrancar | La aplicación arranca sin su dependencia y falla en bucle |
| `restartPolicy: Always` en un init | Sidecar que vive todo el Pod y arranca primero | Un Job con acompañante que nunca termina |
| Orden de los init | Pasos de preparación en secuencia | Una migración corre antes de que la base exista |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Esperar a una dependencia**

El contenedor init espera hasta que el nombre `aurora-db` resuelva en el DNS (es decir, hasta que exista el Service).

`tareas/api-espera.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: aurora-api
spec:
  terminationGracePeriodSeconds: 1
  initContainers:
    - name: esperar-db                     # corre primero y debe terminar con éxito
      image: alpine:3.25
      command: ["sh", "-c", "until nslookup aurora-db.default.svc.cluster.local > /dev/null 2>&1; do echo 'esperando a aurora-db...'; sleep 2; done; echo 'aurora-db existe'"]
  containers:
    - name: api
      image: alpine:3.25
      command: ["sh", "-c", "echo 'API arrancada'; sleep 3600"]
```

```bash
cd ~/labs/kubernetes/aurora/tareas
kubectl apply -f api-espera.yaml > /dev/null
sleep 6
kubectl get pod aurora-api --no-headers | awk '{print $1, $3}'
kubectl create service clusterip aurora-db --tcp=5432:5432 > /dev/null
kubectl wait --for=condition=Ready pod/aurora-api --timeout=90s > /dev/null
kubectl logs aurora-api -c esperar-db | tail -n 1
kubectl logs aurora-api -c api
```

```salida
aurora-api Init:0/1
aurora-db existe
API arrancada
```

`Init:0/1`: cero de un contenedor init terminado; la API ni siquiera había empezado. Al crear el Service, el init terminó y la API arrancó.

**Ejemplo 2 · Un Job con sidecar nativo**

`tareas/informe.yaml`

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: aurora-informe
spec:
  template:
    spec:
      restartPolicy: Never
      volumes:
        - name: registros
          emptyDir: {}
      initContainers:
        - name: enviador                   # sidecar nativo: arranca primero y vive con el Pod
          image: alpine:3.25
          restartPolicy: Always
          command: ["sh", "-c", "touch /registros/app.log; tail -f /registros/app.log | while read l; do echo \"enviado: $l\"; done"]
          volumeMounts:
            - name: registros
              mountPath: /registros
      containers:
        - name: informe
          image: alpine:3.25
          command: ["sh", "-c", "for i in 1 2 3; do echo \"fila $i del informe\" >> /registros/app.log; sleep 1; done"]
          volumeMounts:
            - name: registros
              mountPath: /registros
```

```bash
kubectl apply -f informe.yaml > /dev/null
kubectl wait --for=condition=Complete job/aurora-informe --timeout=90s
kubectl logs job/aurora-informe -c enviador
```

```salida
job.batch/aurora-informe condition met
enviado: fila 1 del informe
enviado: fila 2 del informe
enviado: fila 3 del informe
```

El contenedor principal terminó y el Job quedó `Complete`; Kubernetes detuvo el sidecar después.

**Ejemplo 3 · El mismo Job con el acompañante «a la antigua»**

El enviador va en `containers` (sin `restartPolicy`): ahora es un contenedor principal más, y el Pod no termina mientras él siga corriendo.

`tareas/informe-viejo.yaml`

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: aurora-informe-viejo
spec:
  template:
    spec:
      restartPolicy: Never
      volumes:
        - name: registros
          emptyDir: {}
      containers:
        - name: informe
          image: alpine:3.25
          command: ["sh", "-c", "for i in 1 2 3; do echo \"fila $i del informe\" >> /registros/app.log; sleep 1; done"]
          volumeMounts:
            - name: registros
              mountPath: /registros
        - name: enviador                   # ✘ acompañante como contenedor principal
          image: alpine:3.25
          command: ["sh", "-c", "touch /registros/app.log; tail -f /registros/app.log | while read l; do echo \"enviado: $l\"; done"]
          volumeMounts:
            - name: registros
              mountPath: /registros
```

```bash
kubectl apply -f informe-viejo.yaml > /dev/null
sleep 20
kubectl get pods -l job-name=aurora-informe-viejo --no-headers | awk '{print $1, $2, $3}'
kubectl get job aurora-informe-viejo -o jsonpath='completados: {.status.succeeded}{"\n"}' | sed 's/: $/: 0/'
kubectl delete job aurora-informe aurora-informe-viejo > /dev/null; kubectl delete pod aurora-api --now > /dev/null; kubectl delete service aurora-db > /dev/null; kubectl delete job aurora-facturas > /dev/null
```

```salida
aurora-informe-viejo-xc8f9 1/2 NotReady
completados: 0
```

`1/2 NotReady`: el informe terminó, pero el acompañante sigue corriendo y el Job nunca se completa. Ese era el problema clásico que resuelven los sidecars nativos.

#### Comprueba que funciona

1. Agrega al Pod `aurora-api` un segundo contenedor init que imprima «migración aplicada» y comprueba con `kubectl logs aurora-api -c <nombre>` que corre después del primero.
2. Haz que un contenedor init falle (`exit 1`) y mira el estado del Pod: `Init:Error` y luego `Init:CrashLoopBackOff`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si un sidecar nativo no tiene `restartPolicy: Always`. Quítaselo en `informe.yaml`: se convierte en un init normal que nunca termina (`tail -f`), y el contenedor principal **nunca arranca** (`Init:0/1` para siempre).

**Si no ves eso:** si el ejemplo 2 no muestra las líneas `enviado:`, el sidecar arrancó y el principal terminó muy rápido; aumenta el `sleep 1` del informe.

**Para ir más allá:** [Jobs](https://kubernetes.io/docs/concepts/workloads/controllers/job/) · [CronJobs](https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/) · [DaemonSets](https://kubernetes.io/docs/concepts/workloads/controllers/daemonset/) · [Contenedores init](https://kubernetes.io/docs/concepts/workloads/pods/init-containers/) · [Sidecars nativos](https://kubernetes.io/docs/concepts/workloads/pods/sidecar-containers/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: k8s9-cronjob
pregunta: Para ejecutar una tarea de forma periódica (p. ej. un respaldo cada noche), ¿qué objeto usas?
texto: CronJob
pista: Como cron, dentro de Kubernetes.
paso: Un Job corre una tarea hasta completarla una vez.
paso: Un CronJob lanza Jobs según un horario (cron).
```

```practica
id: k8s9-sidecar
pregunta: ¿Qué es un contenedor "sidecar"?
opciones:
- El contenedor principal
- [x] Un contenedor extra en el mismo Pod que ayuda al principal (logs, proxy), compartiendo su ciclo de vida
- Una base de datos
- Un nodo
pista: Va "al lado" del principal, en el mismo Pod.
paso: Un Pod puede tener varios contenedores.
paso: El sidecar acompaña al principal con tareas de apoyo (recoger logs, proxy).
```
