# Módulo 2: ReplicaSets y Deployments: escalar, actualizar sin cortes y volver atrás

**Objetivo:** gestionar aplicaciones como se hace en producción: con **Deployments** que mantienen varias réplicas vivas, actualizarlas versión a versión **sin tiempo de inactividad** (*rolling update*), detectar una versión rota y **volver atrás** en un comando, y elegir la estrategia de despliegue adecuada.

Necesitas un clúster local y `kubectl` (capítulo 0). Trabajas en `~/labs/kubernetes/aurora/despliegues`; todos los archivos están completos aquí. Cada salida es la que dio un clúster con Kubernetes 1.37.3 al ejecutar el ejemplo.

**Vienes de:** [Módulo 1: Pods: la unidad mínima, su ciclo de vida y cómo depurarlos](/curso/kubernetes/1).

**Sigues con:** [Módulo 3: Services y DNS: una dirección estable para Pods que cambian](/curso/kubernetes/3).

## Aprende construyendo

### Tema 1: ReplicaSet y Deployment: quién mantiene vivas las réplicas · Básico · 40 min

#### Explicación

En el capítulo 1 viste que un Pod suelto que muere no vuelve. La solución son dos controladores en cadena:

- Un **ReplicaSet** mantiene **un número exacto de Pods** iguales. Encuentra «sus» Pods con un **selector** de etiquetas: si hay menos, crea; si hay más, borra.
- Un **Deployment** gestiona ReplicaSets. Cada vez que cambias la plantilla del Pod (por ejemplo, la imagen), crea un ReplicaSet **nuevo** y va pasando las réplicas del viejo al nuevo. El viejo no se borra: queda con 0 réplicas, listo para volver atrás.

Tú solo creas el Deployment; nunca creas ReplicaSets a mano. Cada objeto guarda quién es su «dueño» en `metadata.ownerReferences`: el Pod pertenece al ReplicaSet y el ReplicaSet al Deployment. Si borras el Deployment, Kubernetes borra en cascada todo lo que le pertenece.

Los nombres lo delatan: el Deployment `aurora-web` crea el ReplicaSet `aurora-web-<hash de la plantilla>`, que crea los Pods `aurora-web-<hash>-<sufijo>`.

#### Ejemplos

```animacion
km02-replicaset
```

![Captura real: el Deployment aurora-web con 4 réplicas, su ReplicaSet con el hash de la plantilla y los cuatro Pods con ownerReferences apuntando al ReplicaSet](./figures/m02-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `spec.replicas` | Cuántas copias deben existir siempre | Kubernetes no sabe cuántas mantener |
| `spec.selector` | Qué Pods pertenecen a este Deployment | La API rechaza el manifiesto |
| `ownerReferences` | La cadena Deployment → ReplicaSet → Pod | Borrar el Deployment dejaría Pods huérfanos |

Más ejemplos, de a un escalón:

**Ejemplo 1 · El Deployment**

`despliegues/web.yaml`

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: aurora-web
  labels:
    app: aurora-web
spec:
  replicas: 4
  selector:
    matchLabels:
      app: aurora-web
  template:
    metadata:
      labels:
        app: aurora-web
    spec:
      containers:
        - name: nginx
          image: nginx:1.29-alpine
          ports:
            - containerPort: 80
```

```bash
mkdir -p ~/labs/kubernetes/aurora/despliegues && cd ~/labs/kubernetes/aurora/despliegues
kubectl apply -f web.yaml
kubectl rollout status deployment/aurora-web --timeout=120s | tail -n 1
kubectl get deployment,replicaset -l app=aurora-web
```

```salida
deployment.apps/aurora-web created
deployment "aurora-web" successfully rolled out
NAME                         READY   UP-TO-DATE   AVAILABLE   AGE
deployment.apps/aurora-web   4/4     4            4           2s

NAME                                    DESIRED   CURRENT   READY   AGE
replicaset.apps/aurora-web-65db457864   4         4         4       2s
```

`DESIRED`, `CURRENT` y `READY` del ReplicaSet: cuántos quiere, cuántos existen y cuántos están listos.

**Ejemplo 2 · La cadena de dueños**

```bash
pod=$(kubectl get pods -l app=aurora-web -o jsonpath='{.items[0].metadata.name}')
kubectl get pod "$pod" -o jsonpath='{.metadata.ownerReferences[0].kind}{"/"}{.metadata.ownerReferences[0].name}{"\n"}' | sed -E 's/-[a-z0-9]+$/-<hash>/'
rs=$(kubectl get rs -l app=aurora-web -o jsonpath='{.items[0].metadata.name}')
kubectl get rs "$rs" -o jsonpath='{.metadata.ownerReferences[0].kind}{"/"}{.metadata.ownerReferences[0].name}{"\n"}'
```

```salida
ReplicaSet/aurora-web-<hash>
Deployment/aurora-web
```

**Ejemplo 3 · El ReplicaSet adopta y descarta Pods por etiqueta**

Si le quitamos la etiqueta `app` a un Pod, el ReplicaSet deja de contarlo, ve 3 de 4 y crea otro. El Pod sin etiqueta sigue vivo, pero **huérfano**: nadie lo gestiona.

```bash
kubectl label pod "$pod" app- > /dev/null
kubectl rollout status deployment/aurora-web --timeout=60s > /dev/null
echo "Pods del Deployment: $(kubectl get pods -l app=aurora-web --no-headers | wc -l)"
kubectl get pod "$pod" -o jsonpath='{.metadata.ownerReferences}' | grep -q ReplicaSet && echo "con dueño" || echo "el Pod sin etiqueta quedó huérfano"
kubectl delete pod "$pod" --now > /dev/null
```

```salida
Pods del Deployment: 4
el Pod sin etiqueta quedó huérfano
```

Esta técnica sirve para **depurar** un Pod problemático: lo sacas del Deployment (quitándole la etiqueta) para investigarlo con calma, mientras el ReplicaSet ya lo reemplazó y el servicio sigue completo.

#### Comprueba que funciona

1. Escala con `kubectl scale deployment aurora-web --replicas=6` y mira cómo cambian `DESIRED` y `READY` del ReplicaSet. Vuelve a 4.
2. Ejecuta `kubectl describe deployment aurora-web` y encuentra `NewReplicaSet` y `Events`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si escalas con `kubectl scale` y después aplicas `web.yaml`. Escala a 6 y luego `kubectl apply -f web.yaml`: vuelve a 4, porque el archivo dice `replicas: 4`. El archivo es la fuente de verdad; los cambios imperativos se pierden en el siguiente `apply`.

**Si no ves eso:** si el ReplicaSet muestra `READY` menor que `DESIRED` mucho tiempo, mira un Pod con `kubectl describe pod`: el problema está en él (imagen, recursos, probes).

---

### Tema 2: Actualizaciones graduales (*rolling update*) · Intermedio · 45 min

#### Explicación

Cuando cambias la imagen, el Deployment no apaga todo y vuelve a encender: hace un **rolling update**. Crea un ReplicaSet nuevo y va sumando Pods nuevos y restando viejos, de a poco, de modo que siempre haya Pods atendiendo.

Dos parámetros controlan el ritmo (`spec.strategy.rollingUpdate`):

| Parámetro | Significa | Por defecto |
|---|---|---|
| `maxSurge` | Cuántos Pods **de más** puede haber durante la actualización | `25%` |
| `maxUnavailable` | Cuántos Pods pueden faltar (no listos) durante la actualización | `25%` |

`maxSurge: 1` y `maxUnavailable: 0` es la combinación más segura: nunca baja de las réplicas pedidas, a cambio de necesitar espacio para un Pod extra.

Cada cambio de plantilla es una **revisión**. `kubectl rollout history` las lista; con la anotación **`kubernetes.io/change-cause`** cada revisión lleva un motivo legible (por ejemplo, «actualizar a nginx 1.30»).

Para cambiar la imagen, lo correcto es **editar el YAML y aplicarlo** (así Git sigue siendo la verdad). `kubectl set image` existe para emergencias.

#### Ejemplos

```animacion
km02-rolling
```

![Captura real: la actualización a nginx 1.30 crea un ReplicaSet nuevo con 4 réplicas, el viejo queda en 0 y rollout history muestra dos revisiones con su motivo](./figures/m02-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `maxUnavailable: 0` | Nunca hay menos réplicas listas de las pedidas | Durante la actualización baja la capacidad |
| `maxSurge: 1` | Un Pod nuevo a la vez, por encima del total | Con `0` y `0` el Deployment no puede avanzar (la API lo rechaza) |
| `change-cause` | Cada revisión dice por qué existe | `rollout history` solo muestra números |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Estrategia explícita y la versión 1.30**

`despliegues/web.yaml`

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: aurora-web
  labels:
    app: aurora-web
  annotations:
    kubernetes.io/change-cause: "actualizar a nginx 1.30"   # motivo de esta revisión
spec:
  replicas: 4
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1          # como mucho 5 Pods durante la actualización
      maxUnavailable: 0    # nunca menos de 4 listos
  selector:
    matchLabels:
      app: aurora-web
  template:
    metadata:
      labels:
        app: aurora-web
    spec:
      containers:
        - name: nginx
          image: nginx:1.30-alpine
          ports:
            - containerPort: 80
```

```bash
cd ~/labs/kubernetes/aurora/despliegues
kubectl apply -f web.yaml
kubectl rollout status deployment/aurora-web --timeout=180s | tail -n 1
kubectl get rs -l app=aurora-web -o custom-columns=REPLICASET:.metadata.name,DESEADAS:.spec.replicas,IMAGEN:.spec.template.spec.containers[0].image --sort-by=.spec.replicas | sed -E 's/aurora-web-[a-z0-9]+/aurora-web-<hash>/'
```

```salida
deployment.apps/aurora-web configured
deployment "aurora-web" successfully rolled out
REPLICASET              DESEADAS   IMAGEN
aurora-web-<hash>   0          nginx:1.29-alpine
aurora-web-<hash>   4          nginx:1.30-alpine
```

Dos ReplicaSets: el nuevo con las 4 réplicas en 1.30 y el viejo en 0, guardado para volver atrás.

**Ejemplo 2 · La historia de revisiones**

```bash
kubectl rollout history deployment/aurora-web
kubectl exec deployment/aurora-web -- nginx -v
```

```salida
deployment.apps/aurora-web 
REVISION  CHANGE-CAUSE
1         <none>
2         actualizar a nginx 1.30

nginx version: nginx/1.30.9
```

La revisión 1 no tiene motivo porque el primer `web.yaml` no traía la anotación.

**Ejemplo 3 · Qué pasó durante la actualización**

Los eventos del Deployment muestran el baile entre los dos ReplicaSets, paso a paso.

```bash
kubectl get events --field-selector involvedObject.kind=Deployment,involvedObject.name=aurora-web --sort-by=.metadata.creationTimestamp -o custom-columns=MENSAJE:.message --no-headers | sed -E 's/aurora-web-[a-z0-9]+/RS-<hash>/' | tail -n 8
```

```salida
Scaled up replica set RS-<hash> from 0 to 1
Scaled down replica set RS-<hash> from 4 to 3
Scaled up replica set RS-<hash> from 1 to 2
Scaled down replica set RS-<hash> from 3 to 2
Scaled up replica set RS-<hash> from 2 to 3
Scaled down replica set RS-<hash> from 2 to 1
Scaled up replica set RS-<hash> from 3 to 4
Scaled down replica set RS-<hash> from 1 to 0
```

Sube uno en el nuevo, baja uno en el viejo, y así hasta completar: nunca hubo menos de 4 Pods listos.

#### Comprueba que funciona

1. En otra terminal, deja corriendo `kubectl get pods -l app=aurora-web -w` y repite la actualización cambiando la imagen a `nginx:1.29-alpine`: verás aparecer y desaparecer los Pods de uno en uno. Vuelve a `1.30`.
2. Cambia `maxSurge` a `2` y repite: la actualización avanza de dos en dos.
3. **Rompe y comprueba · 2 min:** predice qué pasa con `maxSurge: 0` y `maxUnavailable: 0`. Ponlos así y aplica: la API lo rechaza (``maxUnavailable: Invalid value: 0: may not be 0 when `maxSurge` is 0``), porque el Deployment no tendría forma de avanzar. Restaura los valores.

**Si no ves eso:** si `rollout status` tarda mucho, los Pods nuevos no llegan a `Ready`: mira el ReplicaSet nuevo con `kubectl describe rs <nombre>` y sus Pods con `kubectl describe pod`.

---

### Tema 3: Una versión rota y la vuelta atrás (*rollback*) · Intermedio · 40 min

#### Explicación

Una actualización puede salir mal: una imagen que no existe, una aplicación que no arranca, una configuración equivocada. Con `maxUnavailable: 0`, el Deployment **no quita los Pods viejos** hasta que los nuevos estén listos, así que una versión rota se queda **atascada** en el primer Pod nuevo mientras los viejos siguen atendiendo. Esa es la red de seguridad.

Para que la herramienta (y tú) lo sepa, el Deployment tiene **`progressDeadlineSeconds`** (600 por defecto): si en ese tiempo no avanza, marca la condición `Progressing=False` con el motivo `ProgressDeadlineExceeded`, y `kubectl rollout status` termina con error. En CI eso detiene el despliegue.

**`kubectl rollout undo`** vuelve a la revisión anterior (o a una concreta con `--to-revision=N`): el Deployment vuelve a escalar el ReplicaSet viejo, que seguía ahí con su plantilla. Es rápido porque no hay nada que construir.

Después de un *undo* de emergencia, **actualiza el YAML en Git** para que diga lo mismo que el clúster; si no, el próximo `apply` vuelve a desplegar la versión rota.

#### Ejemplos

```animacion
km02-rollback
```

![Captura real: la versión 9.99 queda en ImagePullBackOff mientras los 4 Pods de 1.30 siguen listos, rollout status falla por plazo vencido y rollout undo vuelve a la revisión con nginx 1.30](./figures/m02-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `maxUnavailable: 0` | Una versión rota no tumba los Pods sanos | Una mala imagen deja el servicio a medias |
| `progressDeadlineSeconds` | Una actualización atascada se reporta como fallida | El despliegue «espera» para siempre sin avisar |
| `rollout undo` | Vuelta inmediata a la plantilla anterior | Hay que reconstruir o reescribir con prisa |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Desplegar una versión rota**

Usamos `kubectl set image` (modo emergencia) y bajamos el plazo a 30 segundos para no esperar 10 minutos.

```bash
cd ~/labs/kubernetes/aurora/despliegues
kubectl patch deployment aurora-web -p '{"spec":{"progressDeadlineSeconds":30}}' > /dev/null
kubectl annotate deployment aurora-web kubernetes.io/change-cause="probar nginx 9.99" --overwrite > /dev/null
kubectl set image deployment/aurora-web nginx=nginx:9.99-no-existe
kubectl rollout status deployment/aurora-web --timeout=90s; echo "código: $?"
```

```salida
deployment.apps/aurora-web image updated
Waiting for deployment "aurora-web" rollout to finish: 1 out of 4 new replicas have been updated...
error: deployment "aurora-web" exceeded its progress deadline
código: 1
```

**Ejemplo 2 · El servicio sigue en pie**

```bash
kubectl get pods -l app=aurora-web -o jsonpath='{range .items[*]}{.status.containerStatuses[0].ready}{"\n"}{end}' | sort | uniq -c | sed 's/true/listos/; s/false/no listos/'
kubectl get pods -l app=aurora-web -o jsonpath='{range .items[*]}{.spec.containers[0].image}{"\n"}{end}' | sort | uniq -c
kubectl get deployment aurora-web -o jsonpath='{.status.conditions[?(@.type=="Progressing")].reason}{"\n"}'
```

```salida
      1 no listos
      4 listos
      4 nginx:1.30-alpine
      1 nginx:9.99-no-existe
ProgressDeadlineExceeded
```

Cuatro Pods de la versión 1.30 siguen listos y uno nuevo, de la 9.99, está atascado sin poder descargar una imagen que no existe (su estado alterna entre `ErrImagePull` e `ImagePullBackOff`). El servicio nunca se interrumpió.

**Ejemplo 3 · Volver atrás**

```bash
kubectl rollout undo deployment/aurora-web
kubectl rollout status deployment/aurora-web --timeout=120s | tail -n 1
kubectl annotate deployment aurora-web kubernetes.io/change-cause="volver a nginx 1.30 tras el fallo de 9.99" --overwrite > /dev/null
kubectl get deployment aurora-web -o jsonpath='{.spec.template.spec.containers[0].image}{"\n"}'
kubectl rollout history deployment/aurora-web | tail -n +2
```

```salida
Warning: resource deployments/aurora-web was previously managed with 'kubectl apply'. Rolling back will not update the kubectl.kubernetes.io/last-applied-configuration annotation, which may cause unexpected behavior on future 'kubectl apply' operations. Consider using 'kubectl apply' with your previous configuration file instead.
deployment.apps/aurora-web rolled back
deployment "aurora-web" successfully rolled out
nginx:1.30-alpine
REVISION  CHANGE-CAUSE
1         <none>
3         probar nginx 9.99
4         volver a nginx 1.30 tras el fallo de 9.99
```

La plantilla de la revisión 2 (nginx 1.30) volvió como revisión **4**: `undo` no crea una plantilla nueva, reactiva la vieja con el siguiente número, por eso la 2 ya no aparece. La revisión rota queda como 3 para investigarla. Como la anotación `change-cause` está en el Deployment y `undo` no la toca, la actualizamos a mano para que la historia diga la verdad.

La advertencia del `undo` es importante: el clúster ya no coincide con lo último que aplicaste desde el archivo. Arregla `web.yaml` (o vuelve a aplicarlo si ya dice 1.30) antes del próximo `apply`.

#### Comprueba que funciona

1. Ejecuta los tres ejemplos y confirma que en ningún momento hubo menos de 4 Pods `Running`.
2. Vuelve a la primera versión con `kubectl rollout undo deployment/aurora-web --to-revision=1` y confirma la imagen `1.29`. Luego aplica `web.yaml` para volver a 1.30.
3. **Rompe y comprueba · 2 min:** predice qué pasa con `maxUnavailable: 4` (todas). Ponlo en `web.yaml`, aplica y repite el ejemplo 1: los 4 Pods viejos se borran de golpe y quedan solo Pods en `ImagePullBackOff`. **El servicio cae.** Restaura `maxUnavailable: 0` y haz `rollout undo`.

**Si no ves eso:** si `rollout undo` dice `skipped rollback (current template already matches revision N)`, ya estás en esa revisión: mira `rollout history`.

---

### Tema 4: Estrategias y control fino: `Recreate`, pausa y `minReadySeconds` · Experto · 40 min

#### Explicación

`RollingUpdate` no siempre sirve. Herramientas para los otros casos:

- **`strategy.type: Recreate`**: borra **todos** los Pods viejos y después crea los nuevos. Hay corte, pero nunca conviven dos versiones. Se usa cuando la aplicación no tolera versiones mezcladas (por ejemplo, una migración de esquema incompatible) o cuando solo puede haber un Pod (un volumen que solo uno puede montar).
- **`minReadySeconds`**: un Pod nuevo cuenta como disponible solo después de llevar N segundos listo. Frena la actualización para que un Pod que arranca bien pero falla a los pocos segundos no avance el despliegue.
- **`kubectl rollout pause` / `resume`**: pausa el Deployment para hacer **varios cambios** (imagen, recursos, variables) y desplegarlos como **una sola revisión** al reanudar.
- **`kubectl rollout restart`**: recrea todos los Pods con la misma plantilla, de forma gradual. Útil para que vuelvan a leer un ConfigMap o un Secret (capítulo 4).

Las estrategias avanzadas (**canary**: una parte pequeña del tráfico a la versión nueva; **blue-green**: dos versiones completas y cambio instantáneo) se construyen con etiquetas y Services (capítulo 3) o con herramientas como Argo Rollouts.

#### Ejemplos

```animacion
km02-estrategias
```

![Captura real: con Recreate los eventos muestran el ReplicaSet viejo bajando a 0 antes de subir el nuevo, y la pausa junta dos cambios en una sola revisión](./figures/m02-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `Recreate` | Nunca conviven dos versiones | Una migración incompatible con Pods viejos y nuevos a la vez |
| `minReadySeconds` | Un Pod debe sostenerse sano un tiempo para contar | Un Pod que falla a los 5 s avanza la actualización |
| `rollout pause` | Varios cambios en una sola revisión | Cada cambio dispara su propia actualización |

Más ejemplos, de a un escalón:

**Ejemplo 1 · `Recreate`**

`despliegues/worker.yaml`

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: aurora-worker
spec:
  replicas: 2
  strategy:
    type: Recreate          # primero todos los viejos fuera, luego los nuevos
  selector:
    matchLabels:
      app: aurora-worker
  template:
    metadata:
      labels:
        app: aurora-worker
    spec:
      containers:
        - name: worker
          image: alpine:3.25
          command: ["sh", "-c", "echo procesando pedidos; sleep 3600"]
```

```bash
cd ~/labs/kubernetes/aurora/despliegues
kubectl apply -f worker.yaml > /dev/null
kubectl rollout status deployment/aurora-worker --timeout=120s > /dev/null
kubectl set env deployment/aurora-worker VERSION=2 > /dev/null
kubectl rollout status deployment/aurora-worker --timeout=120s > /dev/null
kubectl get events --field-selector involvedObject.kind=Deployment,involvedObject.name=aurora-worker --sort-by=.metadata.creationTimestamp -o custom-columns=MENSAJE:.message --no-headers | sed -E 's/aurora-worker-[a-z0-9]+/RS-<hash>/' | tail -n 2
```

```salida
Scaled down replica set RS-<hash> from 2 to 0
Scaled up replica set RS-<hash> from 0 to 2
```

Primero el ReplicaSet viejo bajó de 2 a 0, y después el nuevo subió de 0 a 2: hubo un momento sin Pods.

**Ejemplo 2 · Pausar para juntar cambios**

```bash
rs_antes=$(kubectl get rs -l app=aurora-web --no-headers | wc -l)
kubectl rollout pause deployment/aurora-web
kubectl set env deployment/aurora-web TIENDA=Bogota > /dev/null
kubectl set resources deployment/aurora-web -c nginx --requests=cpu=50m,memory=32Mi > /dev/null
kubectl annotate deployment aurora-web kubernetes.io/change-cause="variable TIENDA y recursos" --overwrite > /dev/null
echo "ReplicaSets nuevos durante la pausa: $(( $(kubectl get rs -l app=aurora-web --no-headers | wc -l) - rs_antes ))"
kubectl rollout resume deployment/aurora-web
kubectl rollout status deployment/aurora-web --timeout=180s | tail -n 1
kubectl rollout history deployment/aurora-web | tail -n 2
```

```salida
deployment.apps/aurora-web paused
ReplicaSets nuevos durante la pausa: 0
deployment.apps/aurora-web resumed
deployment "aurora-web" successfully rolled out
5         variable TIENDA y recursos
```

Durante la pausa no se creó ningún ReplicaSet: los dos cambios salieron juntos como **una** revisión.

**Ejemplo 3 · Reiniciar todos los Pods sin cambiar nada**

```bash
antes=$(kubectl get pods -l app=aurora-web -o jsonpath='{.items[*].metadata.name}')
kubectl rollout restart deployment/aurora-web
kubectl rollout status deployment/aurora-web --timeout=180s > /dev/null
for p in $antes; do kubectl wait --for=delete pod/"$p" --timeout=60s > /dev/null 2>&1; done
despues=$(kubectl get pods -l app=aurora-web -o jsonpath='{.items[*].metadata.name}')
comunes=0; for p in $antes; do echo "$despues" | grep -qw "$p" && comunes=$((comunes + 1)); done; echo "Pods que sobrevivieron al reinicio: $comunes"
kubectl delete -f web.yaml -f worker.yaml > /dev/null
```

```salida
deployment.apps/aurora-web restarted
Pods que sobrevivieron al reinicio: 0
```

Todos los Pods son nuevos. `rollout restart` agrega a la plantilla una anotación con la hora, y ese cambio dispara una actualización gradual normal, respetando `maxUnavailable`.

#### Comprueba que funciona

1. Agrega `minReadySeconds: 10` a `web.yaml`, cambia la imagen y mide con `time kubectl rollout status …` cuánto más tarda.
2. Con `kubectl rollout pause`, haz tres cambios y confirma que `rollout history` suma una sola revisión al reanudar.
3. **Rompe y comprueba · 2 min:** predice qué pasa si olvidas reanudar. Pausa el Deployment, cambia la imagen con `kubectl set image` y ejecuta `kubectl rollout status deployment/aurora-web --timeout=10s`: se queda en `0 out of 4 new replicas have been updated` y termina con `timed out waiting for the condition`. La pista está en la condición: `kubectl get deployment aurora-web -o jsonpath='{.status.conditions[?(@.type=="Progressing")].reason}'` responde `DeploymentPaused`. Un Deployment pausado acumula los cambios hasta el `resume`.

**Si no ves eso:** si en el ejemplo 1 no ves los eventos de escalado, puede que hayan pasado más de una hora (los eventos expiran): repite el ejemplo.

**Para ir más allá:** [Deployments](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) · [ReplicaSet](https://kubernetes.io/docs/concepts/workloads/controllers/replicaset/) · [Rolling updates](https://kubernetes.io/docs/tutorials/kubernetes-basics/update/update-intro/) · [Argo Rollouts](https://argoproj.github.io/rollouts/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: k8s2-deployment
pregunta: ¿Qué objeto mantiene N réplicas de un Pod y permite actualizar sin cortes y volver atrás?
texto: Deployment
pista: Gestiona ReplicaSets por ti.
paso: Un Pod suelto no se recupera ni se actualiza solo.
paso: Un Deployment mantiene las réplicas, hace rolling update y rollback.
```

```practica
id: k8s2-rollback
pregunta: Si una nueva versión falla, un Deployment permite...
opciones:
- Nada, hay que recrear todo
- [x] Volver a la versión anterior (rollback) porque guarda el historial de revisiones
- Borrar el clúster
- Cambiar de nodo
pista: Recuerda las versiones anteriores.
paso: El Deployment guarda revisiones de cada despliegue.
paso: rollout undo vuelve a la anterior si la nueva falla.
```
