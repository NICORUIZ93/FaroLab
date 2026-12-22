# Módulo 1: Pods: la unidad mínima, su ciclo de vida y cómo depurarlos

**Objetivo:** dominar el **Pod**, la pieza con la que Kubernetes ejecuta todo: escribir su manifiesto completo, entender sus fases y estados (`Pending`, `Running`, `CrashLoopBackOff`, `Completed`…), depurarlo con `describe`, `logs` y `exec`, pasarle configuración y comandos, y diseñar Pods con más de un contenedor.

Necesitas un clúster local funcionando y `kubectl` (capítulo 0, tema 2). Trabajas en `~/labs/kubernetes/aurora/pods`; todos los archivos están completos aquí. Cada salida es la que dio un clúster con Kubernetes 1.37.3 al ejecutar el ejemplo.

**Vienes de:** [Módulo 0: Qué es Kubernetes, tu clúster local y tu primer despliegue](/curso/kubernetes/0).

**Sigues con:** [Módulo 2: ReplicaSets y Deployments: escalar, actualizar sin cortes y volver atrás](/curso/kubernetes/2).

## Aprende construyendo

### Tema 1: El Pod y su manifiesto · Básico · 40 min

#### Explicación

Un **Pod** es un grupo de uno o más contenedores que Kubernetes trata como una unidad: se programan juntos en el **mismo nodo**, comparten la **misma IP** y el mismo `localhost` (el mismo *namespace* de red), y pueden compartir volúmenes. Casi siempre un Pod tiene **un solo contenedor**; el tema 4 muestra cuándo tiene sentido poner varios.

Todo manifiesto de Kubernetes tiene cuatro partes:

| Campo | Qué es | En un Pod |
|---|---|---|
| `apiVersion` | El grupo y la versión de la API del tipo | `v1` (el grupo básico, sin nombre) |
| `kind` | El tipo de objeto | `Pod` |
| `metadata` | Nombre, namespace, **labels** (etiquetas para seleccionar) y *annotations* (notas) | `name: aurora-web`, `labels: {app: aurora-web}` |
| `spec` | El estado deseado | La lista de `containers`, cada uno con `name`, `image`, `ports`… |

Kubernetes agrega un quinto campo, **`status`**: el estado actual, que escribe el sistema y tú solo lees.

En el trabajo real casi nunca se crean Pods sueltos: se crean **Deployments** (capítulo 2) que los crean y los reemplazan. Un Pod suelto que muere **no vuelve**. Pero entender el Pod es imprescindible, porque es lo que vas a inspeccionar y depurar siempre.

#### Ejemplos

```animacion
km01-pod
```

![Captura real: kubectl apply crea el Pod aurora-web, get -o wide muestra su IP y su nodo, y jsonpath lee la imagen y la fase del status](./figures/m01-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `metadata.labels` | Los demás objetos encuentran al Pod por sus etiquetas | Un Service o un Deployment no lo «ve» (capítulos 2 y 3) |
| `containers[].name` | Identifica el contenedor dentro del Pod | La API rechaza el manifiesto |
| `containers[].ports` | Documenta en qué puerto escucha | Nada se rompe (es informativo), pero otros no saben a dónde conectarse |
| `status` | El estado actual que reporta Kubernetes | No sabrías si el Pod está sano sin preguntarle al nodo |

Más ejemplos, de a un escalón:

**Ejemplo 1 · El manifiesto**

`pods/web.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: aurora-web
  labels:
    app: aurora-web        # etiqueta para encontrar este Pod
    capa: frontend
spec:
  containers:
    - name: nginx
      image: nginx:1.30-alpine
      ports:
        - containerPort: 80
```

```bash
cd ~/labs/kubernetes/aurora/pods
kubectl apply -f web.yaml
kubectl wait --for=condition=Ready pod/aurora-web --timeout=60s
kubectl get pod aurora-web -o wide | awk '{print $1, $2, $3, $6, $7}'
```

```salida
pod/aurora-web created
pod/aurora-web condition met
NAME READY STATUS IP NODE
aurora-web 1/1 Running 10.42.0.191 vm
```

`-o wide` agrega la **IP del Pod** (privada, dentro de la red del clúster) y el **nodo** donde corre.

**Ejemplo 2 · Leer campos con `-o jsonpath`**

`-o yaml` muestra el objeto completo; `-o jsonpath` extrae un campo concreto, ideal para scripts.

```bash
kubectl get pod aurora-web -o jsonpath='{.spec.containers[0].image}{"\n"}'
kubectl get pod aurora-web -o jsonpath='{.status.phase}{"\n"}'
kubectl get pod aurora-web -o yaml | grep -cE '^(apiVersion|kind|metadata|spec|status):'
```

```salida
nginx:1.30-alpine
Running
5
```

Las cinco secciones del objeto: las cuatro que escribiste y `status`, que agregó Kubernetes.

**Ejemplo 3 · Seleccionar por etiquetas**

```bash
kubectl get pods -l capa=frontend --no-headers | awk '{print $1}'
kubectl get pods -L app,capa --no-headers | awk '{print $1, $6, $7}'
kubectl get pods -l capa=backend 2>&1
```

```salida
aurora-web
aurora-web aurora-web frontend
No resources found in default namespace.
```

`-l` filtra por etiqueta y `-L` las muestra como columnas. Las etiquetas son el «pegamento» de Kubernetes: Deployments, Services y políticas eligen sus Pods así.

#### Comprueba que funciona

1. Ejecuta `kubectl get pod aurora-web -o yaml` y busca `podIP`, `hostIP` y `startTime` dentro de `status`.
2. Agrega la etiqueta `version: v1` al Pod con `kubectl label pod aurora-web version=v1` y fíltralo con `-l version=v1`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si cambias la imagen de un Pod en marcha con `apply`. Cambia `image` a `nginx:1.30` en `web.yaml` y aplica: funciona, porque la imagen es uno de los pocos campos que un Pod permite cambiar. Ahora cambia `containerPort` a `8080` y aplica: la API lo rechaza (`Forbidden: pod updates may not change fields other than …`). Un Pod es casi inmutable; para cambiarlo se recrea. Vuelve al archivo original.

**Si no ves eso:** si `kubectl wait` termina por tiempo, mira `kubectl describe pod aurora-web`: en `Events` aparece el motivo (descargando la imagen, sin nodo disponible…).

---

### Tema 2: Ciclo de vida: fases, reinicios y `CrashLoopBackOff` · Intermedio · 45 min

#### Explicación

Un Pod pasa por **fases** (`status.phase`):

| Fase | Significa |
|---|---|
| `Pending` | Aceptado, pero aún no corre: esperando nodo o descargando la imagen |
| `Running` | Asignado a un nodo y al menos un contenedor arrancó |
| `Succeeded` | Todos los contenedores terminaron con código 0 y no se reiniciarán |
| `Failed` | Todos terminaron y al menos uno con error |
| `Unknown` | El nodo no responde |

Dentro de cada fase, cada **contenedor** tiene su propio estado (`waiting`, `running`, `terminated`) con un **motivo**: es lo que `kubectl get pods` muestra en la columna `STATUS` (`ContainerCreating`, `Completed`, `Error`, `CrashLoopBackOff`, `ImagePullBackOff`…).

La **`restartPolicy`** del Pod decide qué hace el kubelet cuando un contenedor termina: `Always` (por defecto: reiniciarlo siempre), `OnFailure` (solo si falla) o `Never`. Si un contenedor se cae una y otra vez, el kubelet espera cada vez más antes de reintentar (10 s, 20 s, 40 s… hasta 5 minutos): eso es **`CrashLoopBackOff`**. No es un error en sí, es el kubelet diciendo «sigo reintentando, pero con calma».

Para depurar un contenedor que se reinicia, los registros del intento **anterior** (el que murió) se ven con **`kubectl logs --previous`**, y el código de salida queda en `lastState.terminated`.

#### Ejemplos

```animacion
km01-ciclo
```

![Captura real: kubectl wait confirma que el Pod que falla entró en CrashLoopBackOff, logs --previous muestra el error del intento que murió y su código de salida 3, y el Pod de un solo trabajo termina en Completed](./figures/m01-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `restartPolicy` | Decide si un contenedor que termina se reinicia | Un trabajo que terminó bien se reiniciaría sin fin |
| `logs --previous` | Muestra la salida del intento que murió | Solo ves el intento actual, que quizá aún no falló |
| `lastState.terminated` | Guarda el código y el motivo de la última muerte | No sabes si fue error de la app (código) o memoria (`OOMKilled`) |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Un Pod que falla al arrancar**

`pods/falla.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: aurora-falla
spec:
  containers:
    - name: api
      image: alpine:3.25
      # Simula una API que arranca, no encuentra su base de datos y a los 15 s sale con código 3
      command: ["sh", "-c", "echo 'ERROR: DB_HOST no está definido'; sleep 15; exit 3"]
```

```bash
cd ~/labs/kubernetes/aurora/pods
kubectl apply -f falla.yaml
kubectl wait --for=jsonpath='{.status.containerStatuses[0].state.waiting.reason}'=CrashLoopBackOff pod/aurora-falla --timeout=120s
kubectl get events --field-selector involvedObject.name=aurora-falla,reason=BackOff -o custom-columns=MENSAJE:.message --no-headers | head -n 1
```

```salida
pod/aurora-falla created
pod/aurora-falla condition met
Back-off restarting failed container api in pod aurora-falla_default(102530fc-c4cc-4a5a-8f89-114b20682d37)
```

`kubectl wait` confirmó el estado `CrashLoopBackOff`, y el evento `BackOff` lo explica: el contenedor murió con error y el kubelet espera antes de reintentar. En tu terminal, `kubectl get pods -w` muestra cómo el `STATUS` alterna entre `Running`, `Error` y `CrashLoopBackOff` mientras `RESTARTS` sube.

**Ejemplo 2 · Por qué murió**

Esperamos a que el kubelet lo arranque otra vez y leemos los registros del intento **anterior**, el que murió.

```bash
kubectl wait --for=jsonpath='{.status.containerStatuses[0].ready}'=true pod/aurora-falla --timeout=60s > /dev/null
kubectl logs aurora-falla --previous
kubectl get pod aurora-falla -o jsonpath='{.status.containerStatuses[0].lastState.terminated.exitCode} {.status.containerStatuses[0].lastState.terminated.reason}{"\n"}'
kubectl delete pod aurora-falla --now > /dev/null
```

```salida
ERROR: DB_HOST no está definido
3 Error
```

El registro dice el motivo y el código 3 es el de la aplicación (`Error`). Ojo: `--previous` muestra el intento anterior al **actual**; si el contenedor está muerto en este momento (esperando en `CrashLoopBackOff`), su salida se lee con `kubectl logs` sin `--previous`. Si fuera `OOMKilled` con 137, sería falta de memoria (capítulo 5).

**Ejemplo 3 · Un trabajo que debe terminar: `restartPolicy: Never`**

`pods/tarea.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: aurora-tarea
spec:
  restartPolicy: Never     # terminar con 0 es el final feliz: no reiniciar
  containers:
    - name: tarea
      image: alpine:3.25
      command: ["sh", "-c", "echo 'Calculando inventario...'; sleep 2; echo 'Inventario: 3 productos'"]
```

```bash
kubectl apply -f tarea.yaml
kubectl wait --for=jsonpath='{.status.phase}'=Succeeded pod/aurora-tarea --timeout=60s > /dev/null
kubectl get pod aurora-tarea --no-headers | awk '{print $1, $3, "reinicios:", $4}'
kubectl logs aurora-tarea
```

```salida
pod/aurora-tarea created
aurora-tarea Completed reinicios: 0
Calculando inventario...
Inventario: 3 productos
```

`Completed` y fase `Succeeded`: terminó con 0 y no se reinicia. Para trabajos de verdad se usan **Jobs** (capítulo 9), que además reintentan si fallan.

#### Comprueba que funciona

1. Ejecuta los tres ejemplos y anota la fase y el `STATUS` de cada Pod.
2. Crea una copia de `falla.yaml` con `restartPolicy: Never` y aplícala: el Pod queda en `Error` sin reiniciarse.
3. **Rompe y comprueba · 2 min:** predice qué pasa si pides más memoria de la que hay. Crea un Pod con `resources: {requests: {memory: "500Gi"}}` en su contenedor: se queda en `Pending` y `kubectl describe` dice `Insufficient memory` (el scheduler no encuentra nodo). Bórralo.

**Si no ves eso:** si el ejemplo 1 muestra `Error` en lugar de `CrashLoopBackOff`, el kubelet está entre dos intentos; espera unos segundos y repite el `get`.

---

### Tema 3: Interactuar con un Pod: `exec`, `cp`, variables, comando y argumentos · Intermedio · 40 min

#### Explicación

Las herramientas de depuración del día a día:

| Comando | Para qué |
|---|---|
| `kubectl logs <pod> [-c contenedor] [-f] [--since 5m]` | La salida estándar del contenedor |
| `kubectl exec <pod> -- <comando>` | Ejecutar un comando dentro (con `-it … -- sh` para una terminal interactiva) |
| `kubectl cp <pod>:/ruta ./local` | Copiar archivos desde o hacia el contenedor |
| `kubectl port-forward pod/<pod> 8080:80` | Túnel desde tu máquina (capítulo 0) |

Para **configurar** un contenedor sin rehacer la imagen, el Pod puede:

- Definir **variables de entorno** con `env` (en el capítulo 4 vendrán de ConfigMaps y Secrets).
- Usar la **Downward API** (`valueFrom.fieldRef`) para darle al contenedor datos sobre sí mismo: su nombre de Pod, su IP, su nodo.
- Cambiar qué ejecuta con **`command`** (reemplaza el `ENTRYPOINT` de la imagen) y **`args`** (reemplaza el `CMD`).

#### Ejemplos

```animacion
km01-interactuar
```

![Captura real: kubectl exec lee las variables TIENDA y POD_NOMBRE dentro del contenedor, kubectl cp trae el archivo de pedidos y los args reemplazan el CMD de la imagen](./figures/m01-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `env` | Configuración por variable, misma imagen en todos los entornos | Una imagen distinta por entorno |
| `fieldRef` (Downward API) | El contenedor conoce su propio nombre, IP o nodo | Registros que no dicen qué réplica respondió |
| `command` / `args` | Ejecutar otra cosa con la misma imagen | Hay que construir una imagen nueva para cambiar el comando |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Variables y Downward API**

`pods/config.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: aurora-config
spec:
  containers:
    - name: app
      image: alpine:3.25
      command: ["sh", "-c", "echo pedido-1001 > /tmp/pedidos.txt; sleep 3600"]
      env:
        - name: TIENDA
          value: "Aurora Bogotá"
        - name: POD_NOMBRE           # el nombre del propio Pod
          valueFrom:
            fieldRef:
              fieldPath: metadata.name
        - name: NODO                 # el nodo donde quedó programado
          valueFrom:
            fieldRef:
              fieldPath: spec.nodeName
```

```bash
cd ~/labs/kubernetes/aurora/pods
kubectl apply -f config.yaml
kubectl wait --for=condition=Ready pod/aurora-config --timeout=60s > /dev/null
kubectl exec aurora-config -- sh -c 'echo "TIENDA=$TIENDA"; echo "POD_NOMBRE=$POD_NOMBRE"; [ -n "$NODO" ] && echo "NODO definido"'
```

```salida
pod/aurora-config created
TIENDA=Aurora Bogotá
POD_NOMBRE=aurora-config
NODO definido
```

**Ejemplo 2 · Copiar archivos y abrir una terminal**

```bash
kubectl cp aurora-config:/tmp/pedidos.txt ./pedidos-copiados.txt > /dev/null 2>&1
cat pedidos-copiados.txt
kubectl exec aurora-config -- sh -c 'hostname; whoami'
```

```salida
pedido-1001
aurora-config
root
```

`hostname` dentro del Pod es el nombre del Pod. Para entrar de forma interactiva: `kubectl exec -it aurora-config -- sh` (y `exit` para salir).

**Ejemplo 3 · `command` y `args` frente a la imagen**

La imagen `nginx` tiene como `CMD` arrancar Nginx. Con `args` la reemplazamos para que solo muestre su versión.

`pods/version.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: aurora-version
spec:
  restartPolicy: Never
  containers:
    - name: nginx
      image: nginx:1.30-alpine
      # args reemplaza el CMD de la imagen; el ENTRYPOINT (docker-entrypoint.sh) se conserva
      args: ["nginx", "-v"]
```

```bash
kubectl apply -f version.yaml
kubectl wait --for=jsonpath='{.status.phase}'=Succeeded pod/aurora-version --timeout=60s > /dev/null
kubectl logs aurora-version | tail -n 1
kubectl delete pod aurora-config aurora-version --now > /dev/null
```

```salida
pod/aurora-version created
nginx version: nginx/1.30.9
```

#### Comprueba que funciona

1. Agrega al Pod `aurora-config` una variable `POD_IP` con `fieldPath: status.podIP` y muéstrala con `exec`.
2. Copia un archivo de tu máquina **hacia** el Pod (`kubectl cp ./pedidos-copiados.txt aurora-config:/tmp/de-vuelta.txt`) y compruébalo con `exec`.
3. **Rompe y comprueba · 2 min:** predice qué pasa con `exec` en un contenedor sin el comando. Ejecuta `kubectl exec aurora-web -- bash`: falla con `executable file not found in $PATH`, porque la imagen Alpine no trae `bash`. Usa `sh`.

**Si no ves eso:** si `kubectl cp` dice que falta `tar`, la imagen no lo trae: `kubectl cp` usa `tar` dentro del contenedor; en ese caso usa `kubectl exec <pod> -- cat /ruta > archivo`.

---

### Tema 4: Pods con varios contenedores · Experto · 40 min

#### Explicación

Varios contenedores en un mismo Pod tienen sentido cuando son **inseparables**: se despliegan, escalan y mueren juntos, y se hablan por `localhost` o por archivos compartidos. Los patrones clásicos:

- **Sidecar (acompañante):** un contenedor auxiliar que complementa al principal: envía sus registros, renueva certificados, hace de proxy.
- **Adaptador:** transforma la salida del principal a un formato estándar (por ejemplo, métricas).
- **Embajador:** un proxy local que simplifica el acceso a un servicio externo.

Los contenedores de un Pod comparten:

- **La red:** la misma IP; uno escucha en `localhost:80` y el otro lo alcanza en `localhost:80`.
- **Los volúmenes** que declare el Pod. Un **`emptyDir`** es una carpeta vacía que nace con el Pod y muere con él: perfecta para pasar archivos entre contenedores.

Si dos procesos pueden escalar por separado (la API y la base de datos), **no** van en el mismo Pod: van en Pods distintos y se hablan por un Service (capítulo 3).

#### Ejemplos

```animacion
km01-multicontenedor
```

![Captura real: el Pod aurora-tienda muestra 2/2 contenedores listos, el sidecar lee por localhost la página que Nginx sirve desde el volumen compartido y kubectl logs -c separa la salida de cada contenedor](./figures/m01-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `emptyDir` | Carpeta compartida entre los contenedores del Pod | Cada contenedor ve su propio sistema de archivos aislado |
| `volumeMounts` en cada contenedor | Cada uno decide dónde ve el volumen | El volumen existe pero ningún contenedor lo usa |
| `-c <contenedor>` | Elegir contenedor en `logs` y `exec` | `kubectl` usa el primero o pide que elijas |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Nginx con un sidecar que genera el contenido**

`pods/tienda.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: aurora-tienda
spec:
  volumes:
    - name: html              # carpeta compartida, vive lo que vive el Pod
      emptyDir: {}
  containers:
    - name: web
      image: nginx:1.30-alpine
      volumeMounts:
        - name: html
          mountPath: /usr/share/nginx/html
    - name: generador         # sidecar: actualiza la página cada 5 segundos
      image: alpine:3.25
      command: ["sh", "-c"]
      args:
        - |
          while true; do
            echo "Tienda Aurora · actualizado $(date +%H:%M:%S)" > /html/index.html
            echo "página regenerada"
            sleep 5
          done
      volumeMounts:
        - name: html
          mountPath: /html
```

```bash
cd ~/labs/kubernetes/aurora/pods
kubectl apply -f tienda.yaml
kubectl wait --for=condition=Ready pod/aurora-tienda --timeout=60s > /dev/null
kubectl get pod aurora-tienda --no-headers | awk '{print $1, $2, $3}'
kubectl get pod aurora-tienda -o jsonpath='{range .spec.containers[*]}{.name}{"\n"}{end}'
```

```salida
pod/aurora-tienda created
aurora-tienda 2/2 Running
web
generador
```

`2/2`: dos contenedores, los dos listos.

**Ejemplo 2 · Misma red y mismo volumen**

El sidecar pide la página a Nginx por `localhost`, sin Service ni IP: comparten la red del Pod.

```bash
sleep 2
kubectl exec aurora-tienda -c generador -- wget -qO- localhost | sed -E 's/[0-9]{2}:[0-9]{2}:[0-9]{2}/HH:MM:SS/'
kubectl exec aurora-tienda -c web -- ls /usr/share/nginx/html
```

```salida
Tienda Aurora · actualizado HH:MM:SS
index.html
```

**Ejemplo 3 · Registros de cada contenedor**

```bash
kubectl logs aurora-tienda -c generador --tail=1
kubectl logs aurora-tienda 2>&1 | head -n 1 | cut -c 1-90
kubectl delete pod aurora-tienda aurora-web aurora-tarea --now > /dev/null
```

```salida
página regenerada
Defaulted container "web" out of: web, generador
```

Sin `-c`, `kubectl logs` usa el contenedor marcado como predeterminado (el primero) y avisa cuál eligió. En un Pod con varios contenedores, pide siempre el que quieres.

#### Comprueba que funciona

1. Haz `port-forward` a `aurora-tienda` (`kubectl port-forward pod/aurora-tienda 8080:80`) y recarga `http://localhost:8080` cada pocos segundos: la hora cambia.
2. Borra el Pod y créalo de nuevo: el `emptyDir` empieza vacío, no conserva nada.
3. **Rompe y comprueba · 2 min:** predice qué pasa si los dos contenedores usan el mismo puerto. Agrega un tercer contenedor `nginx:1.30-alpine` llamado `web2` al Pod (sin montar nada) y aplícalo recreando el Pod: `web2` entra en `CrashLoopBackOff`, y `kubectl logs aurora-tienda -c web2` dice `Address in use`, porque comparten la red y el puerto 80 ya lo tiene `web`.

**Si no ves eso:** si `wget` dice `Connection refused`, Nginx todavía no arrancó: repite el comando unos segundos después.

**Para ir más allá:** [Pods](https://kubernetes.io/docs/concepts/workloads/pods/) · [Ciclo de vida de un Pod](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/) · [Downward API](https://kubernetes.io/docs/concepts/workloads/pods/downward-api/) · [Pods con varios contenedores](https://kubernetes.io/docs/concepts/workloads/pods/sidecar-containers/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: k8s1-pod
pregunta: ¿Cuál es la unidad mínima que despliega Kubernetes?
texto: Pod
pista: No es el contenedor suelto.
paso: Kubernetes no corre contenedores sueltos.
paso: Los envuelve en un Pod (uno o varios contenedores que comparten red y vida).
```

```practica
id: k8s1-efimero
pregunta: Un Pod es efímero. Eso significa que...
opciones:
- Dura para siempre
- [x] Puede morir y ser reemplazado por otro con distinta IP; no debes depender de su identidad
- No se puede depurar
- Guarda datos para siempre
pista: Van y vienen; por eso existen Services y volúmenes.
paso: Un Pod puede ser reprogramado o reemplazado en cualquier momento.
paso: El nuevo tiene otra IP; por eso no se confía en su identidad.
```
