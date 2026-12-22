# Módulo 0: Qué es Kubernetes, tu clúster local y tu primer despliegue

**Objetivo:** entender qué problema resuelve Kubernetes y cómo piensa (estado deseado y reconciliación), tener un clúster funcionando en tu máquina con `kubectl`, desplegar tu primera aplicación, verla en el navegador y comprobar con tus ojos que Kubernetes la repara sola cuando algo falla.

Este curso empieza de cero y no depende de ningún otro: solo necesitas una terminal. Trabajas siempre en la carpeta `~/labs/kubernetes/aurora`. Cada salida de esta página es la que dio un clúster real con **Kubernetes 1.37.3** (distribución k3s) al ejecutar el ejemplo. En tu clúster local cambian los nombres del nodo, las IP y las edades; los comandos y el comportamiento son los mismos.

**Sigues con:** [Módulo 1: Pods: la unidad mínima, su ciclo de vida y cómo depurarlos](/curso/kubernetes/1).

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#term)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este curso se trabaja en la **terminal** con sus comandos; los archivos de configuración (`.yaml`, `.json`) se editan en VS Code. Lo que debes instalar está más abajo en este módulo.

## Aprende construyendo

### Tema 1: Qué es Kubernetes y por qué existe · Básico · 35 min

#### Explicación

Con Docker sabes arrancar contenedores en **una** máquina. En producción eso se queda corto: hay varias máquinas, los contenedores se caen, las máquinas se reinician, el tráfico sube y baja, y hay que actualizar sin cortar el servicio. Hacer todo eso a mano, por SSH, servidor por servidor, no escala.

**Kubernetes** (abreviado **K8s**: K, 8 letras, s) es un **orquestador de contenedores**: le das un grupo de máquinas y le dices **qué quieres** («3 copias de mi API, con esta imagen, con este límite de memoria»), y él se encarga de **cómo**: elige en qué máquina va cada contenedor, los arranca, los vigila y, si algo se desvía de lo que pediste, lo corrige.

Esa es la idea central del curso:

- **Estado deseado:** lo que declaras (normalmente en archivos YAML).
- **Estado actual:** lo que de verdad está corriendo.
- **Reconciliación:** unos programas llamados **controladores** comparan los dos sin parar y actúan para que el actual se parezca al deseado. Si declaras 3 copias y una muere, un controlador crea otra.

Un **clúster** de Kubernetes tiene dos partes:

| Parte | Qué hace | Componentes |
|---|---|---|
| **Plano de control** (*control plane*) | El cerebro: guarda el estado deseado y decide | `kube-apiserver` (la puerta de entrada: todo pasa por su API), `etcd` (la base de datos del clúster), `kube-scheduler` (elige el nodo de cada Pod), `kube-controller-manager` (los controladores) |
| **Nodos** (*nodes*) | Los músculos: ejecutan los contenedores | `kubelet` (el agente que arranca y vigila los contenedores de su nodo), un *runtime* de contenedores (containerd), `kube-proxy` (la red de los Services) |

**`kubectl`** es la herramienta de línea de comandos con la que le hablas a la API del clúster. Lee a qué clúster conectarse del archivo **`~/.kube/config`** (el *kubeconfig*).

La unidad mínima que Kubernetes ejecuta no es el contenedor sino el **Pod**: uno o varios contenedores que comparten red y almacenamiento (capítulo 1).

#### Ejemplos

```animacion
km00-que-es
```

![Captura real: kubectl version muestra el cliente y el servidor 1.37, cluster-info la dirección del plano de control y get nodes un nodo Ready con rol control-plane](./figures/m00-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `kube-apiserver` | Único punto de entrada al clúster; valida y guarda lo que pides | Nada se puede consultar ni cambiar |
| `etcd` | Guarda el estado deseado de forma fiable | El clúster olvida qué debía correr |
| Controladores | Comparan lo deseado con lo actual y lo corrigen | Un contenedor que muere se queda muerto |
| `kubelet` | Ejecuta los Pods en cada nodo | El nodo no arranca nada aunque el plano de control lo pida |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Hablar con el clúster**

`kubectl version` muestra la versión de `kubectl` (cliente) y la del clúster (servidor). Si el servidor no aparece, `kubectl` no logra conectarse.

```bash
mkdir -p ~/labs/kubernetes/aurora && cd ~/labs/kubernetes/aurora
kubectl version | grep -E 'Client|Server'
kubectl cluster-info | head -n 1
```

```salida
Client Version: v1.37.3+k3s1
Server Version: v1.37.3+k3s1
Kubernetes control plane is running at https://127.0.0.1:6443
```

**Ejemplo 2 · Los nodos del clúster**

```bash
kubectl get nodes
```

```salida
NAME   STATUS   ROLES           AGE     VERSION
vm     Ready    control-plane   9m17s   v1.37.3+k3s1
```

Un clúster local suele tener **un solo nodo** que hace de plano de control y de nodo de trabajo a la vez. `Ready` significa que su `kubelet` está sano y puede recibir Pods.

**Ejemplo 3 · El kubeconfig**

```bash
kubectl config get-contexts | sed -E 's/ +/ /g'
kubectl config view --minify -o jsonpath='{.clusters[0].cluster.server}'; echo
```

```salida
CURRENT NAME CLUSTER AUTHINFO NAMESPACE
* default default default default
https://127.0.0.1:6443
```

Un **contexto** une un clúster, un usuario y un namespace. Si trabajas con varios clústeres (el local y el de la empresa), `kubectl config use-context <nombre>` elige a cuál le hablas. El `*` marca el actual. Revísalo **siempre** antes de borrar algo.

#### Comprueba que funciona

1. Ejecuta los tres ejemplos y anota el nombre de tu nodo y de tu contexto.
2. Abre `~/.kube/config` con un editor de texto y encuentra los campos `server`, `cluster` y `user`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si `kubectl` apunta a un clúster que no existe. Ejecuta `kubectl get nodes --server https://127.0.0.1:1`: falla con `connection refused`. Ese es el error que verás cuando tu clúster local esté apagado.

**Si no ves eso:** si `kubectl version` dice `The connection to the server localhost:8080 was refused`, `kubectl` no encontró ningún kubeconfig: tu clúster no está creado o no se escribió `~/.kube/config` (tema 2).

---

### Tema 2: Tu clúster local, paso a paso · Básico · 40 min

#### Explicación

Para aprender necesitas un clúster en tu máquina. Hay varias formas; todas crean un Kubernetes real y todo lo del curso funciona igual en cualquiera:

| Opción | Para quién | Cómo se crea |
|---|---|---|
| **Docker Desktop** | Mac y Windows | Docker Desktop → **Settings → Kubernetes → Enable Kubernetes → Apply & restart**. Crea el contexto `docker-desktop` y trae `kubectl` |
| **k3d** | Linux, Mac o Windows con Docker | `k3d cluster create aurora -p "80:80@loadbalancer" -p "443:443@loadbalancer" -p "8081:8081@loadbalancer" -p "3000:3000@loadbalancer" -p "30080:30080@server:0"`: un clúster **k3s** (una distribución ligera y certificada de Kubernetes) dentro de contenedores Docker |
| **kind** | Linux, Mac o Windows con Docker | `kind create cluster --name aurora`: Kubernetes dentro de contenedores Docker, usado en CI del propio Kubernetes |

**Instalar `kubectl`** si tu opción no lo trae:

| Sistema | Comando |
|---|---|
| macOS (Homebrew) | `brew install kubectl` |
| Windows (winget) | `winget install -e --id Kubernetes.kubectl` |
| Linux | `curl -LO "https://dl.k8s.io/release/$(curl -L -s https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl"` y luego `sudo install kubectl /usr/local/bin/` |

**Instalar k3d** (si eliges esa opción): `brew install k3d` en macOS (con Docker Desktop abierto), o `curl -s https://raw.githubusercontent.com/k3d-io/k3d/main/install.sh | bash` en Linux. Los `-p` del comando publican en tu máquina (`localhost`) los puertos que usa el curso: 80 y 443 para el Ingress, 8081 y 3000 para Services `LoadBalancer` y 30080 para un `NodePort`; en k3d los nodos son contenedores, así que sin eso no se llega a ellos desde tu máquina.

Recomendación: en Mac o Windows, **Docker Desktop**; en Linux, **k3d**, porque trae listos un balanceador de carga para los Services `LoadBalancer` (capítulo 3) y un controlador de Ingress (capítulo 10), igual que el clúster con el que se verificó este curso.

Después de crear el clúster, ya tienes un plano de control corriendo. Sus propios componentes se ven como Pods en el namespace **`kube-system`** (un *namespace* es un espacio para agrupar recursos; capítulo 6).

#### Ejemplos

```animacion
km00-cluster
```

![Captura real: kubectl get pods -n kube-system lista coredns, metrics-server y local-path-provisioner en Running, y kubectl api-resources muestra los tipos de objetos del clúster](./figures/m00-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `coredns` | El DNS interno: los servicios se encuentran por nombre | Las aplicaciones no se encuentran entre sí (capítulo 3) |
| `metrics-server` | Mide CPU y memoria de Pods y nodos | `kubectl top` y el autoescalado no funcionan (capítulo 14) |
| `local-path-provisioner` | Crea discos para los Pods que los piden | Los volúmenes persistentes se quedan esperando (capítulo 7) |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Los Pods del sistema**

```bash
cd ~/labs/kubernetes/aurora
kubectl get pods -n kube-system --no-headers -o custom-columns=NOMBRE:.metadata.name,ESTADO:.status.phase | grep -E 'coredns|metrics-server|local-path' | sed -E 's/-[a-z0-9]+-[a-z0-9]+ +/: /'
```

```salida
coredns: Running
local-path-provisioner: Running
metrics-server: Running
```

En Docker Desktop verás además `etcd-docker-desktop`, `kube-apiserver-docker-desktop` y compañía como Pods; k3s los ejecuta dentro de un solo proceso, por eso aquí no aparecen.

**Ejemplo 2 · Qué tipos de objetos existen**

Todo en Kubernetes es un **objeto** de la API con un tipo (*kind*): `Pod`, `Deployment`, `Service`… `kubectl api-resources` los lista con su nombre corto.

```bash
kubectl api-resources --no-headers | grep -v metrics.k8s.io | grep -wE '^(pods|deployments|services|configmaps|namespaces|nodes)' | awk '{print $1, $2}'
```

```salida
configmaps cm
namespaces ns
nodes no
pods po
services svc
deployments deploy
```

La segunda columna es el **nombre corto**: `kubectl get po` es lo mismo que `kubectl get pods`, y `deploy` que `deployments`.

**Ejemplo 3 · La documentación dentro de `kubectl`**

`kubectl explain` describe cualquier campo de cualquier objeto, sin salir de la terminal.

```bash
kubectl explain pod.spec.containers.image | sed -n '1,8p'
```

```salida
KIND:       Pod
VERSION:    v1

FIELD: image <string>


DESCRIPTION:
    Container image name. More info:
```

#### Comprueba que funciona

1. Crea tu clúster con la opción de tu sistema y ejecuta `kubectl get nodes`: un nodo `Ready`.
2. Ejecuta `kubectl get pods -n kube-system` y confirma que `coredns` está `Running`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si pides un tipo de objeto que no existe. Ejecuta `kubectl get pizzas`: responde `the server doesn't have a resource type "pizzas"`. La API solo conoce los tipos que lista `api-resources` (en el capítulo 18 verás cómo las herramientas agregan tipos nuevos).

**Si no ves eso:** en Docker Desktop, si Kubernetes se queda en «Starting» varios minutos, usa **Settings → Kubernetes → Reset Kubernetes Cluster**. Con k3d, si `k3d cluster create` falla, revisa que Docker esté corriendo (`docker ps`).

---

### Tema 3: Tu primer despliegue: de una imagen al navegador · Básico · 40 min

#### Explicación

Vamos a desplegar Nginx con **un solo comando**:

```text
kubectl create deployment hola --image=nginx:1.30-alpine
```

Eso crea un **Deployment**: un objeto que dice «quiero Pods con esta imagen». El controlador de Deployments crea un **ReplicaSet** (que mantiene la cantidad de copias), y el ReplicaSet crea el **Pod**. El **scheduler** elige el nodo, y el **kubelet** de ese nodo descarga la imagen y arranca el contenedor. Lo verás en detalle en los capítulos 1 y 2.

Para verlo desde tu máquina, **`kubectl port-forward`** abre un túnel temporal: lo que llega a `localhost:8080` en tu máquina viaja por la API hasta el puerto 80 del Pod. Es la herramienta de depuración por excelencia; para exponer una aplicación de verdad se usan Services (capítulo 3) e Ingress (capítulo 10).

#### Ejemplos

```animacion
km00-primer-despliegue
```

![Captura real: kubectl create deployment hola crea el Deployment, el Pod queda Running y curl a través de kubectl port-forward recibe la página de Nginx](./figures/m00-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `kubectl create deployment` | Declara «quiero esta imagen corriendo» | Nada corre en el clúster |
| `kubectl rollout status` | Espera a que el despliegue esté listo | Pruebas contra un Pod que aún no arrancó |
| `kubectl port-forward` | Túnel temporal desde tu máquina hasta el Pod | No puedes probar el Pod desde tu navegador |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Crear el despliegue y esperar**

```bash
cd ~/labs/kubernetes/aurora
kubectl create deployment hola --image=nginx:1.30-alpine
kubectl rollout status deployment/hola --timeout=120s
kubectl get deployment,pods -l app=hola
```

```salida
deployment.apps/hola created
Waiting for deployment "hola" rollout to finish: 0 of 1 updated replicas are available...
deployment "hola" successfully rolled out
NAME                   READY   UP-TO-DATE   AVAILABLE   AGE
deployment.apps/hola   1/1     1            1           1s

NAME                        READY   STATUS    RESTARTS   AGE
pod/hola-7b9867c658-k7dnf   1/1     Running   0          2s
```

`kubectl create deployment` le puso la etiqueta **`app=hola`** a los Pods; `-l app=hola` filtra por ella. `1/1` en `READY`: un contenedor listo de uno.

**Ejemplo 2 · Verlo desde tu máquina**

`port-forward` se queda corriendo; lo lanzamos en segundo plano, probamos y lo cerramos.

```bash
kubectl port-forward deployment/hola 8080:80 > /dev/null 2>&1 & pf=$!
sleep 2
curl -s localhost:8080 | grep -o '<title>.*</title>'
kill $pf
```

```salida
<title>Welcome to nginx!</title>
```

En tu máquina puedes dejar `kubectl port-forward deployment/hola 8080:80` corriendo en una terminal y abrir `http://localhost:8080` en el navegador. `Ctrl+C` lo cierra.

**Ejemplo 3 · Registros y detalle del Pod**

```bash
kubectl logs deployment/hola | grep -c 'GET /'
kubectl describe pod -l app=hola | grep -E '^(Name|Status|Node|IP):' | sed -E 's/ +/ /'
kubectl get events --field-selector involvedObject.name=$(kubectl get pods -l app=hola -o jsonpath='{.items[0].metadata.name}') -o custom-columns=MOTIVO:.reason --no-headers
```

```salida
1
Name: hola-7b9867c658-ms4sw
Node: vm/192.0.2.2
Status: Running
IP: 10.42.0.126
Scheduled
Pulled
Created
Started
```

Los eventos cuentan la historia del Pod: `Scheduled` (el scheduler eligió nodo), `Pulled` (el kubelet tiene la imagen; si tuvo que descargarla verás antes `Pulling`), `Created` y `Started`.

#### Comprueba que funciona

1. Despliega `hola`, abre el `port-forward` y mira la página de Nginx en el navegador.
2. Ejecuta `kubectl describe pod -l app=hola` completo y lee la sección `Events` del final.
3. **Rompe y comprueba · 2 min:** predice qué pasa con una imagen que no existe. Ejecuta `kubectl create deployment roto --image=nginx:9.99-no-existe` y, tras 20 segundos, `kubectl get pods -l app=roto`: el estado es `ErrImagePull` o `ImagePullBackOff` (Kubernetes reintenta con esperas cada vez más largas). Bórralo con `kubectl delete deployment roto`.

**Si no ves eso:** si el Pod se queda en `Pending`, mira `kubectl describe pod -l app=hola`: en la sección `Events` el scheduler explica por qué no encontró nodo (por ejemplo, falta de memoria en el clúster).

---

### Tema 4: Estado deseado: Kubernetes se repara solo · Básico · 40 min

#### Explicación

Ahora la prueba de fuego de la idea del tema 1. El Deployment `hola` declara **1 réplica**. Si borras el Pod a mano, el estado actual (0 Pods) deja de coincidir con el deseado (1 Pod), y el controlador crea uno **nuevo**, con otro nombre, en segundos. No «revive» el anterior: lo **reemplaza**. Por eso en Kubernetes los Pods se tratan como desechables, y nada importante debe vivir solo dentro de uno (capítulo 7).

Cambiar el estado deseado es igual de directo: `kubectl scale deployment hola --replicas=3` y el controlador crea los dos que faltan.

Hasta aquí usaste comandos **imperativos** (`create`, `scale`). En el trabajo real se usa la forma **declarativa**: escribes el estado deseado en un archivo **YAML** (*manifiesto*), lo guardas en Git, y lo aplicas con **`kubectl apply -f archivo.yaml`**. Si vuelves a aplicar el mismo archivo, no pasa nada; si lo cambias y lo aplicas, Kubernetes ajusta solo la diferencia. Todo el resto del curso es declarativo.

#### Ejemplos

```animacion
km00-reconciliacion
```

![Captura real: tras borrar el Pod hola aparece otro con nombre distinto en Running, y kubectl apply del manifiesto deja el Deployment en 3 réplicas listas](./figures/m00-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Réplicas declaradas | Kubernetes sabe cuántos Pods deben existir | Un Pod que muere no se reemplaza |
| Manifiesto YAML | El estado deseado queda escrito y versionado | Nadie sabe qué comandos se ejecutaron para llegar aquí |
| `kubectl apply` | Aplica solo las diferencias, todas las veces que haga falta | Hay que borrar y recrear para cambiar algo |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Borrar el Pod y ver el reemplazo**

```bash
cd ~/labs/kubernetes/aurora
antes=$(kubectl get pods -l app=hola -o jsonpath='{.items[0].metadata.name}')
kubectl delete pod "$antes" --wait=true > /dev/null
kubectl wait --for=condition=Ready pod -l app=hola --timeout=60s > /dev/null
despues=$(kubectl get pods -l app=hola -o jsonpath='{.items[0].metadata.name}')
[ "$antes" != "$despues" ] && echo "Pod reemplazado: nombre nuevo, mismo Deployment"
kubectl get pods -l app=hola --no-headers | awk '{print $2, $3}'
```

```salida
Pod reemplazado: nombre nuevo, mismo Deployment
1/1 Running
```

**Ejemplo 2 · El mismo despliegue, declarado en YAML**

`kubectl create … --dry-run=client -o yaml` **no crea nada**: imprime el YAML que habría enviado. Es la forma más rápida de obtener un manifiesto inicial. Lo guardamos y lo editamos.

`hola.yaml`

```yaml
apiVersion: apps/v1          # grupo y versión de la API del tipo Deployment
kind: Deployment
metadata:
  name: hola
  labels:
    app: hola
spec:
  replicas: 3                # estado deseado: 3 copias
  selector:
    matchLabels:
      app: hola              # el Deployment gestiona los Pods con esta etiqueta
  template:                  # la plantilla de cada Pod
    metadata:
      labels:
        app: hola
    spec:
      containers:
        - name: nginx
          image: nginx:1.30-alpine
          ports:
            - containerPort: 80
```

```bash
kubectl apply -f hola.yaml
kubectl rollout status deployment/hola --timeout=120s > /dev/null
kubectl get deployment hola
kubectl apply -f hola.yaml
```

```salida
Warning: resource deployments/hola is missing the kubectl.kubernetes.io/last-applied-configuration annotation which is required by kubectl apply. kubectl apply should only be used on resources created declaratively by either kubectl create --save-config or kubectl apply. The missing annotation will be patched automatically.
deployment.apps/hola configured
NAME   READY   UP-TO-DATE   AVAILABLE   AGE
hola   3/3     3            3           10s
deployment.apps/hola unchanged
```

La primera vez, `configured`: el Deployment existía (lo creaste en el tema 3) y `apply` ajustó lo distinto, de 1 a 3 réplicas. La advertencia explica que ese Deployment nació con un comando imperativo y no tenía la anotación que `apply` usa para recordar lo último aplicado; `kubectl` la agrega sola. Es la señal de que conviene no mezclar las dos formas sobre el mismo objeto. La segunda vez, `unchanged`: el estado ya coincide.

**Ejemplo 3 · Limpiar**

`kubectl delete -f` borra lo que el archivo declara.

```bash
kubectl delete -f hola.yaml
kubectl wait --for=delete pod -l app=hola --timeout=60s > /dev/null 2>&1
kubectl get pods -l app=hola 2>&1
```

```salida
deployment.apps "hola" deleted from default namespace
No resources found in default namespace.
```

#### Comprueba que funciona

1. Con 3 réplicas, borra dos Pods a la vez (`kubectl delete pod <uno> <otro>`) y confirma con `kubectl get pods -l app=hola` que vuelve a haber 3.
2. Cambia `replicas: 3` a `2` en `hola.yaml`, aplica y mira cómo Kubernetes elimina uno.
3. **Rompe y comprueba · 2 min:** predice qué pasa si la etiqueta del selector no coincide con la de la plantilla. Cambia en `hola.yaml` la línea `app: hola` de `template.metadata.labels` por `app: otra` y aplica: la API lo rechaza con `selector does not match template labels`. Kubernetes valida el manifiesto antes de guardarlo. Vuelve a poner `app: hola`.

**Si no ves eso:** si `kubectl apply` dice `error parsing hola.yaml`, revisa la sangría: YAML usa **espacios, nunca tabuladores**, y cada nivel se sangra igual (aquí, 2 espacios).

**Para ir más allá:** [Conceptos de Kubernetes](https://kubernetes.io/es/docs/concepts/) · [Componentes del clúster](https://kubernetes.io/docs/concepts/overview/components/) · [Instalar kubectl](https://kubernetes.io/docs/tasks/tools/) · [k3d](https://k3d.io/) · [kind](https://kind.sigs.k8s.io/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: k8s0-que
pregunta: ¿Qué hace Kubernetes?
opciones:
- Compila código
- [x] Orquesta contenedores: los despliega, escala, reinicia si caen y los reparte entre nodos
- Es una base de datos
- Es un lenguaje
pista: "Orquestador" de contenedores.
paso: Correr muchos contenedores a mano no escala ni se recupera solo.
paso: Kubernetes los despliega, vigila y mantiene el estado deseado.
```

```practica
id: k8s0-kubectl
pregunta: ¿Cuál es la herramienta de línea de comandos para hablar con un clúster?
texto: kubectl
pista: "kube control".
paso: El clúster expone una API.
paso: kubectl envía los comandos (apply, get, logs) a esa API.
```
