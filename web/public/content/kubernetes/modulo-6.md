# Módulo 6: Namespaces, etiquetas, cuotas y límites: ordenar un clúster compartido

**Objetivo:** organizar un clúster que comparten varios equipos o entornos: separar recursos con **namespaces**, etiquetar y seleccionar con precisión con **labels**, **selectores** y **annotations**, y repartir la capacidad con **ResourceQuota** (techo total por namespace) y **LimitRange** (valores por defecto y máximos por contenedor).

Necesitas un clúster local y `kubectl` (capítulo 0). Trabajas en `~/labs/kubernetes/aurora/organizar`; todos los archivos están completos aquí. Cada salida es la que dio un clúster con Kubernetes 1.37.3 al ejecutar el ejemplo.

**Vienes de:** [Módulo 5: Probes, recursos y QoS: Pods sanos y bien dimensionados](/curso/kubernetes/5).

**Sigues con:** [Módulo 7: Almacenamiento: volúmenes, PersistentVolumes, PVC y StorageClass](/curso/kubernetes/7).

## Aprende construyendo

### Tema 1: Namespaces: espacios separados dentro del clúster · Básico · 35 min

#### Explicación

Un **namespace** es un espacio con nombre dentro del clúster. Sirve para separar equipos (`pagos`, `catalogo`), entornos (`dev`, `staging`) o aplicaciones. Dentro de un namespace los nombres son únicos; en namespaces distintos puede haber dos Deployments `api`.

Lo que **sí** separa un namespace:

- Los **nombres** de los objetos.
- Los permisos (RBAC, capítulo 12), las cuotas y los límites (temas 3 y 4).
- El DNS corto: `api` dentro de su namespace, `api.pagos` desde fuera (capítulo 3).

Lo que **no** separa por sí solo: la **red** (un Pod de un namespace puede hablar con cualquier otro, salvo que uses NetworkPolicies, capítulo 13) ni los **nodos** (todos comparten las mismas máquinas).

No todo vive en un namespace: los **nodos**, los propios namespaces, las *StorageClasses* o los *ClusterRoles* son objetos **del clúster** (*cluster-scoped*).

Para no escribir `-n <namespace>` en cada comando, puedes cambiar el namespace por defecto de tu contexto: `kubectl config set-context --current --namespace=<ns>`.

#### Ejemplos

```animacion
km06-namespaces
```

![Captura real: los namespaces dev y staging tienen cada uno su Deployment api con el mismo nombre, el contexto cambia de namespace por defecto y al borrar dev desaparece todo lo que contenía](./figures/m06-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Namespace | Separa nombres, permisos y cuotas | Todos los equipos se pisan en un solo espacio |
| `-n` / `--namespace` | Elige el namespace del comando | El comando actúa en el namespace por defecto, quizá el equivocado |
| `set-context --namespace` | Cambia el namespace por defecto | Hay que repetir `-n` en cada comando |

Más ejemplos, de a un escalón:

**Ejemplo 1 · El mismo nombre en dos namespaces**

`organizar/entornos.yaml`

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: dev
---
apiVersion: v1
kind: Namespace
metadata:
  name: staging
```

```bash
mkdir -p ~/labs/kubernetes/aurora/organizar && cd ~/labs/kubernetes/aurora/organizar
kubectl apply -f entornos.yaml
kubectl create deployment api --image=nginx:1.30-alpine -n dev > /dev/null
kubectl create deployment api --image=nginx:1.30-alpine -n staging > /dev/null
kubectl get deployments -A -l app=api --no-headers | awk '{print $1, $2}'
```

```salida
namespace/dev created
namespace/staging created
dev api
staging api
```

`-A` (`--all-namespaces`) mira todos los namespaces a la vez.

**Ejemplo 2 · Cambiar el namespace por defecto**

```bash
kubectl config set-context --current --namespace=dev > /dev/null
kubectl config view --minify -o jsonpath='namespace por defecto: {.contexts[0].context.namespace}{"\n"}'
kubectl get deployments --no-headers | awk '{print $1}'
kubectl config set-context --current --namespace=default > /dev/null
kubectl get deployments 2>&1
```

```salida
namespace por defecto: dev
api
No resources found in default namespace.
```

Con `dev` por defecto, `kubectl get deployments` muestra el de `dev`. Volvimos a `default`, donde no hay ninguno. Herramientas como `kubens` hacen este cambio más corto.

**Ejemplo 3 · Qué vive en un namespace y qué no**

```bash
kubectl api-resources --namespaced=false --no-headers | awk '{print $1}' | grep -xE 'nodes|namespaces|storageclasses|clusterroles|persistentvolumes' | sort -u
kubectl delete namespace dev
kubectl get deployments -n dev 2>&1
```

```salida
clusterroles
namespaces
nodes
persistentvolumes
storageclasses
namespace "dev" deleted
No resources found in dev namespace.
```

Borrar un namespace borra **todo** lo que contiene, en cascada. Es la forma más rápida de limpiar un entorno de pruebas… y la más peligrosa en uno real.

#### Comprueba que funciona

1. Crea el namespace `qa` y despliega allí `api`; compruébalo con `kubectl get all -n qa`.
2. Ejecuta `kubectl get pods -A` y cuenta en cuántos namespaces hay Pods.
3. **Rompe y comprueba · 2 min:** predice qué pasa si aplicas un manifiesto que dice `namespace: produccion` en su `metadata` y ese namespace no existe. Inténtalo: falla con `namespaces "produccion" not found`. El namespace se crea antes que sus objetos (por eso en el ejemplo 1 va en el mismo archivo, primero).

**Si no ves eso:** si `kubectl delete namespace` se queda esperando mucho tiempo (`Terminating`), algún objeto tiene un *finalizer* que no termina; `kubectl get all -n <ns>` muestra qué queda.

---

### Tema 2: Etiquetas, selectores y anotaciones · Intermedio · 40 min

#### Explicación

Las **etiquetas** (*labels*) son pares clave/valor en `metadata.labels` que sirven para **seleccionar** objetos: los usan Services, Deployments, políticas y `kubectl -l`. Las **anotaciones** (*annotations*) son también clave/valor, pero **no** se usan para seleccionar: guardan información para personas y herramientas (el motivo de un cambio, la URL del repositorio, la configuración de un Ingress).

Kubernetes recomienda un conjunto estándar de etiquetas, que entienden herramientas como Helm o los paneles de observabilidad:

| Etiqueta | Ejemplo |
|---|---|
| `app.kubernetes.io/name` | `aurora-api` |
| `app.kubernetes.io/component` | `backend` |
| `app.kubernetes.io/part-of` | `tienda-aurora` |
| `app.kubernetes.io/version` | `1.4.0` |
| `app.kubernetes.io/managed-by` | `kubectl`, `Helm` |

Los **selectores** tienen dos formas:

- **Por igualdad**: `tier=backend`, `tier!=backend`, varias separadas por comas (Y lógico).
- **Por conjunto**: `entorno in (dev,staging)`, `entorno notin (prod)`, `canary` (que exista la clave), `!canary` (que no exista).

Para filtrar por **campos** del objeto (no etiquetas) existe `--field-selector`: `status.phase=Running`, `spec.nodeName=…`, `metadata.name=…`.

#### Ejemplos

```animacion
km06-etiquetas
```

![Captura real: cuatro Pods con etiquetas recomendadas filtrados con selectores por igualdad, por conjunto y por existencia de clave, y la anotación del repositorio leída con jsonpath](./figures/m06-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Etiquetas recomendadas | Un vocabulario común para personas y herramientas | Cada equipo inventa nombres y nada se puede filtrar en conjunto |
| Selector por conjunto | Elegir entre varios valores en una sola consulta | Hay que repetir la consulta por cada valor |
| Anotación | Información que no sirve para seleccionar | Se meten datos largos en etiquetas, que tienen límite de 63 caracteres |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Pods bien etiquetados**

`organizar/pods.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: catalogo-v1
  labels:
    app.kubernetes.io/name: catalogo
    app.kubernetes.io/part-of: tienda-aurora
    app.kubernetes.io/component: backend
    entorno: dev
  annotations:
    aurora.co/repositorio: "https://github.com/aurora/catalogo"   # para personas y herramientas
spec:
  containers: [{name: app, image: alpine:3.25, command: ["sleep", "3600"]}]
---
apiVersion: v1
kind: Pod
metadata:
  name: catalogo-v2-canary
  labels:
    app.kubernetes.io/name: catalogo
    app.kubernetes.io/part-of: tienda-aurora
    app.kubernetes.io/component: backend
    entorno: staging
    canary: "true"
spec:
  containers: [{name: app, image: alpine:3.25, command: ["sleep", "3600"]}]
---
apiVersion: v1
kind: Pod
metadata:
  name: web
  labels:
    app.kubernetes.io/name: web
    app.kubernetes.io/part-of: tienda-aurora
    app.kubernetes.io/component: frontend
    entorno: prod
spec:
  containers: [{name: app, image: alpine:3.25, command: ["sleep", "3600"]}]
---
apiVersion: v1
kind: Pod
metadata:
  name: reportes
  labels:
    app.kubernetes.io/name: reportes
    app.kubernetes.io/part-of: analitica
    entorno: dev
spec:
  containers: [{name: app, image: alpine:3.25, command: ["sleep", "3600"]}]
```

```bash
cd ~/labs/kubernetes/aurora/organizar
kubectl apply -f pods.yaml > /dev/null
kubectl wait --for=condition=Ready pod/catalogo-v1 pod/catalogo-v2-canary pod/web pod/reportes --timeout=60s > /dev/null
kubectl get pods -l app.kubernetes.io/part-of=tienda-aurora -L entorno --no-headers | awk '{print $1, $6}'
```

```salida
catalogo-v1 dev
catalogo-v2-canary staging
web prod
```

**Ejemplo 2 · Selectores por igualdad, por conjunto y por existencia**

```bash
echo "backend de la tienda:"; kubectl get pods -l 'app.kubernetes.io/part-of=tienda-aurora,app.kubernetes.io/component=backend' -o name
echo "dev o staging:"; kubectl get pods -l 'entorno in (dev,staging)' -o name
echo "todo menos prod:"; kubectl get pods -l 'entorno notin (prod)' -o name
echo "solo canary:"; kubectl get pods -l canary -o name
echo "sin canary y de la tienda:"; kubectl get pods -l '!canary,app.kubernetes.io/part-of=tienda-aurora' -o name
```

```salida
backend de la tienda:
pod/catalogo-v1
pod/catalogo-v2-canary
dev o staging:
pod/catalogo-v1
pod/catalogo-v2-canary
pod/reportes
todo menos prod:
pod/catalogo-v1
pod/catalogo-v2-canary
pod/reportes
solo canary:
pod/catalogo-v2-canary
sin canary y de la tienda:
pod/catalogo-v1
pod/web
```

**Ejemplo 3 · Anotaciones y selectores de campo**

```bash
kubectl get pod catalogo-v1 -o jsonpath='{.metadata.annotations.aurora\.co/repositorio}{"\n"}'
kubectl annotate pod web aurora.co/responsable="equipo-frontend" > /dev/null
kubectl get pod web -o jsonpath='{.metadata.annotations.aurora\.co/responsable}{"\n"}'
kubectl get pods --field-selector status.phase=Running -o name | wc -l | awk '{print "Pods en Running: " $1}'
kubectl delete -f pods.yaml --now > /dev/null
```

```salida
https://github.com/aurora/catalogo
equipo-frontend
Pods en Running: 4
```

En `jsonpath`, los puntos dentro de la clave de la anotación se escapan con `\.`.

#### Comprueba que funciona

1. Agrega la etiqueta `app.kubernetes.io/version=1.4.0` a `catalogo-v1` con `kubectl label` y muéstrala con `-L app.kubernetes.io/version`.
2. Borra la etiqueta `canary` de `catalogo-v2-canary` (`kubectl label pod catalogo-v2-canary canary-`) y repite el selector «solo canary».
3. **Rompe y comprueba · 2 min:** predice qué pasa si usas espacios en un selector por conjunto sin comillas. Ejecuta `kubectl get pods -l entorno in (dev,staging)`: el shell lo interpreta antes que `kubectl` y falla con un error de sintaxis. Los selectores con espacios o paréntesis van siempre entre comillas.

**Si no ves eso:** si una etiqueta no se puede crear, revisa el formato: el valor admite hasta 63 caracteres, letras, números, `-`, `_` y `.`, y debe empezar y terminar con letra o número.

---

### Tema 3: ResourceQuota: un techo por namespace · Experto · 40 min

#### Explicación

En un clúster compartido, un equipo podría crear cientos de Pods o reservar toda la memoria. Una **ResourceQuota** pone un **techo total** al namespace:

- **Cantidad de objetos**: `pods`, `services`, `secrets`, `persistentvolumeclaims`…
- **Suma de recursos**: `requests.cpu`, `requests.memory`, `limits.cpu`, `limits.memory`.

Cuando una creación haría superar la cuota, la API la **rechaza** con `exceeded quota`. Ojo con los Deployments: la API acepta el Deployment, pero el ReplicaSet no consigue crear los Pods que superan la cuota, y el error aparece en los **eventos del ReplicaSet**, no en tu terminal.

Detalle importante: si la cuota limita `requests.cpu` (o memoria), **todo** Pod del namespace tiene que declarar ese `request`; un Pod sin él se rechaza. El tema 4 resuelve eso con valores por defecto.

#### Ejemplos

```animacion
km06-cuota
```

![Captura real: la cuota del namespace equipo-pagos muestra 2 de 3 Pods usados, el cuarto Pod se rechaza por exceeded quota y uno sin requests se rechaza por no declararlos](./figures/m06-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `hard.pods` | Techo de cantidad de Pods | Un error de escalado crea cientos de Pods |
| `hard.requests.memory` | Techo de memoria reservada por el equipo | Un equipo reserva el clúster entero |
| `kubectl describe quota` | Muestra lo usado frente al techo | No sabes cuánto margen te queda |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La cuota del equipo de pagos**

`organizar/cuota.yaml`

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: equipo-pagos
---
apiVersion: v1
kind: ResourceQuota
metadata:
  name: cuota-pagos
  namespace: equipo-pagos
spec:
  hard:
    pods: "3"                 # como máximo 3 Pods
    requests.cpu: 500m        # entre todos, como máximo medio núcleo reservado
    requests.memory: 256Mi
    limits.memory: 512Mi
```

`organizar/pago.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: pago-1
  namespace: equipo-pagos
spec:
  containers:
    - name: app
      image: alpine:3.25
      command: ["sleep", "3600"]
      resources:
        requests: {cpu: 100m, memory: 64Mi}
        limits:   {memory: 128Mi}
```

```bash
cd ~/labs/kubernetes/aurora/organizar
kubectl apply -f cuota.yaml > /dev/null
kubectl apply -f pago.yaml > /dev/null
sed 's/pago-1/pago-2/' pago.yaml | kubectl apply -f - > /dev/null
kubectl describe quota cuota-pagos -n equipo-pagos | grep -E '^ *(pods|requests|limits)' | sed -E 's/ +/ /g'
```

```salida
limits.memory 256Mi 512Mi
pods 2 3
requests.cpu 200m 500m
requests.memory 128Mi 256Mi
```

`Used` frente a `Hard`: 2 de 3 Pods, 200m de 500m de CPU reservada.

**Ejemplo 2 · Superar la cuota**

```bash
sed 's/pago-1/pago-3/' pago.yaml | kubectl apply -f - > /dev/null
sed 's/pago-1/pago-4/' pago.yaml | kubectl apply -f - 2>&1 | sed -E 's/, (requested|used|limited)/\n  \1/g'
```

```salida
Error from server (Forbidden): error when creating "STDIN": pods "pago-4" is forbidden: exceeded quota: cuota-pagos
  requested: pods=1
  used: pods=3
  limited: pods=3
```

**Ejemplo 3 · Un Pod sin `requests` en un namespace con cuota**

```bash
kubectl delete pod pago-3 -n equipo-pagos --now > /dev/null
kubectl run sin-requests -n equipo-pagos --image=alpine:3.25 --restart=Never --command -- sleep 60 2>&1
```

```salida
Error from server (Forbidden): pods "sin-requests" is forbidden: failed quota: cuota-pagos: must specify limits.memory for: sin-requests; requests.cpu for: sin-requests; requests.memory for: sin-requests
```

La cuota limita `requests.cpu`, `requests.memory` y `limits.memory`, y este Pod no declara ninguno: la API lo rechaza porque no sabría cuánto descontar, y el mensaje lista exactamente qué falta.

#### Comprueba que funciona

1. Crea un Deployment de 5 réplicas en `equipo-pagos` (con `requests`) y mira `kubectl get rs -n equipo-pagos`: `READY` se queda por debajo de 5. Encuentra el motivo con `kubectl describe rs -n equipo-pagos`.
2. Agrega a la cuota `services: "1"` y crea dos Services: el segundo se rechaza.
3. **Rompe y comprueba · 2 min:** predice qué pasa si bajas la cuota por debajo de lo ya usado. Cambia `pods: "3"` a `pods: "1"` con 2 Pods corriendo y aplica: se acepta, y los Pods existentes **siguen vivos**. La cuota solo frena creaciones nuevas; `describe quota` muestra `2` usado sobre `1` de techo.

**Si no ves eso:** si el cuarto Pod se crea sin error, revisa que todos los Pods estén en `equipo-pagos`: la cuota solo cuenta su namespace.

---

### Tema 4: LimitRange: valores por defecto y máximos por contenedor · Experto · 35 min

#### Explicación

Una **LimitRange** actúa **por contenedor** (o por Pod o por disco) dentro de un namespace:

- **`defaultRequest`**: el `request` que se pone si el contenedor no declara uno.
- **`default`**: el `limit` que se pone si no declara uno.
- **`min`** y **`max`**: los valores permitidos; fuera de ese rango, la API rechaza el Pod.

Combinada con una ResourceQuota resuelve el problema del tema 3: los Pods que no declaran recursos reciben valores por defecto razonables y la cuota puede contarlos. Así un equipo no puede crear contenedores sin límite de memoria por descuido.

Los valores por defecto se aplican **al crear el Pod** (los escribe un *admission controller* en el Pod mismo), no después: un Pod ya creado no cambia si cambias la LimitRange.

#### Ejemplos

```animacion
km06-limitrange
```

![Captura real: el Pod sin resources recibe 100m y 64Mi de request y 128Mi de límite de la LimitRange, y un Pod que pide 2Gi de límite se rechaza por superar el máximo de 512Mi](./figures/m06-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `defaultRequest` | Todo contenedor reserva algo razonable | Pods sin `requests` que la cuota rechaza o que el scheduler no puede ubicar bien |
| `default` | Todo contenedor tiene límite de memoria | Una fuga se come el nodo |
| `max` | Ningún contenedor pide más de lo razonable | Un error de tipeo (`20Gi` por `2Gi`) bloquea la cuota entera |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La LimitRange del equipo de pagos**

`organizar/limites.yaml`

```yaml
apiVersion: v1
kind: LimitRange
metadata:
  name: limites-pagos
  namespace: equipo-pagos
spec:
  limits:
    - type: Container
      defaultRequest:          # si el contenedor no declara requests
        cpu: 100m
        memory: 64Mi
      default:                 # si no declara limits
        memory: 128Mi
      max:                     # nadie puede pedir más que esto
        memory: 512Mi
```

```bash
cd ~/labs/kubernetes/aurora/organizar
kubectl apply -f limites.yaml
kubectl run sin-requests -n equipo-pagos --image=alpine:3.25 --restart=Never --command -- sleep 60
kubectl get pod sin-requests -n equipo-pagos -o jsonpath='{.spec.containers[0].resources}{"\n"}'
```

```salida
limitrange/limites-pagos created
pod/sin-requests created
{"limits":{"memory":"128Mi"},"requests":{"cpu":"100m","memory":"64Mi"}}
```

El mismo Pod que la cuota rechazó en el tema 3 ahora se crea: la LimitRange le escribió `requests` y `limits` al crearlo.

**Ejemplo 2 · Superar el máximo**

```bash
kubectl run gigante -n equipo-pagos --image=alpine:3.25 --restart=Never --overrides='{"spec":{"containers":[{"name":"gigante","image":"alpine:3.25","command":["sleep","60"],"resources":{"limits":{"memory":"2Gi"}}}]}}' 2>&1 | cut -c 1-150
```

```salida
Error from server (Forbidden): pods "gigante" is forbidden: maximum memory usage per Container is 512Mi, but limit is 2Gi
```

**Ejemplo 3 · La cuota cuenta los valores por defecto**

```bash
kubectl describe quota cuota-pagos -n equipo-pagos | grep -E '^ *(pods|requests.memory)' | sed -E 's/ +/ /g'
kubectl delete namespace equipo-pagos staging > /dev/null
```

```salida
pods 3 3
requests.memory 192Mi 256Mi
```

Tres Pods (los dos `pago` y `sin-requests`) y su memoria reservada sumada, incluido el `defaultRequest` que puso la LimitRange.

#### Comprueba que funciona

1. Cambia `defaultRequest.memory` a `32Mi`, crea otro Pod sin recursos y compara sus valores con los de `sin-requests`.
2. Agrega `min: {memory: 16Mi}` y crea un Pod que pida `8Mi`: se rechaza.
3. **Rompe y comprueba · 2 min:** predice qué pasa si el `default` de límite es menor que el `request` que declara un Pod. Crea un Pod con `requests: {memory: 256Mi}` y sin `limits`: la LimitRange le pondría límite `128Mi`, menor que su request, y la API lo rechaza (`must be less than or equal to memory limit`). Los valores por defecto deben ser coherentes con lo que piden tus aplicaciones.

**Si no ves eso:** si `sin-requests` se crea sin los valores, revisa que la LimitRange esté en el mismo namespace (`kubectl get limitrange -n equipo-pagos`).

**Para ir más allá:** [Namespaces](https://kubernetes.io/docs/concepts/overview/working-with-objects/namespaces/) · [Etiquetas y selectores](https://kubernetes.io/docs/concepts/overview/working-with-objects/labels/) · [Etiquetas recomendadas](https://kubernetes.io/docs/concepts/overview/working-with-objects/common-labels/) · [ResourceQuota](https://kubernetes.io/docs/concepts/policy/resource-quotas/) · [LimitRange](https://kubernetes.io/docs/concepts/policy/limit-range/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: k8s6-namespace
pregunta: ¿Para qué sirven los Namespaces?
opciones:
- Para cifrar
- [x] Para dividir un clúster en espacios lógicos (p. ej. dev, prod) con sus propios recursos y cuotas
- Para acelerar la red
- Para guardar datos
pista: Separan y ordenan un clúster compartido.
paso: Mezclar todo en un solo espacio es un caos en un clúster compartido.
paso: Los Namespaces aíslan recursos por equipo o entorno, con cuotas propias.
```

```practica
id: k8s6-labels
pregunta: Las etiquetas (labels) sirven para...
opciones:
- Cifrar Pods
- [x] Identificar y seleccionar grupos de objetos (p. ej. que un Service encuentre sus Pods)
- Darles más CPU
- Reiniciarlos
pista: Pares clave=valor para seleccionar.
paso: Un Service necesita saber qué Pods le pertenecen.
paso: Lo hace por selector de labels (app=pedidos).
```
