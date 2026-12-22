# Módulo 5: Probes, recursos y QoS: Pods sanos y bien dimensionados

**Objetivo:** que Kubernetes sepa cuándo tu aplicación está **lista** para recibir tráfico, cuándo está **colgada** y hay que reiniciarla, y cuándo todavía está **arrancando**; y darle a cada contenedor la CPU y la memoria que necesita con `requests` y `limits`, entendiendo las clases de calidad de servicio (QoS) y qué pasa cuando un contenedor se pasa de su límite.

Necesitas un clúster local y `kubectl` (capítulo 0). Trabajas en `~/labs/kubernetes/aurora/salud`; todos los archivos están completos aquí. Cada salida es la que dio un clúster con Kubernetes 1.37.3 al ejecutar el ejemplo.

**Vienes de:** [Módulo 4: ConfigMaps y Secrets: la configuración fuera de la imagen](/curso/kubernetes/4).

**Sigues con:** [Módulo 6: Namespaces, etiquetas, cuotas y límites: ordenar un clúster compartido](/curso/kubernetes/6).

## Aprende construyendo

### Tema 1: Readiness: recibir tráfico solo cuando está listo · Intermedio · 40 min

#### Explicación

Un contenedor `Running` no es lo mismo que una aplicación **lista**: puede estar cargando datos, calentando cachés o esperando a su base de datos. Si el Service le manda tráfico en ese momento, los usuarios ven errores.

Una **sonda** (*probe*) es una comprobación que el kubelet ejecuta periódicamente en el contenedor. Hay tres mecanismos: `httpGet` (una petición HTTP que debe responder entre 200 y 399), `tcpSocket` (que el puerto acepte conexiones) y `exec` (un comando que debe terminar con 0); también `grpc` para servicios gRPC.

La **readiness probe** responde a la pregunta «¿puede recibir tráfico?». Mientras falla, el Pod está `Running` pero **no listo** (`READY 0/1`) y **sale del EndpointSlice** del Service (capítulo 3): no recibe peticiones. Cuando vuelve a pasar, vuelve a entrar. **Nunca reinicia** el contenedor.

Parámetros comunes a todas las sondas: `initialDelaySeconds` (espera antes de la primera), `periodSeconds` (cada cuánto), `timeoutSeconds`, `failureThreshold` (fallos seguidos para darla por fallida) y `successThreshold`.

#### Ejemplos

```animacion
km05-readiness
```

![Captura real: el Pod aurora-web queda Running pero 0/1 y fuera del Service mientras no existe /listo.html; al crear el archivo pasa a 1/1 y entra en el EndpointSlice](./figures/m05-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `readinessProbe` | El Service solo envía tráfico a Pods listos | Los usuarios llegan a Pods que aún arrancan |
| `httpGet.path` | Una ruta que la aplicación responde cuando está lista | La sonda prueba algo que no refleja el estado real |
| `failureThreshold` | Varios fallos seguidos antes de sacar el Pod | Un fallo aislado saca al Pod del Service |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Un Pod que todavía no está listo**

La sonda pide `/listo.html`, un archivo que la «aplicación» crea cuando termina de prepararse. Al principio no existe.

`salud/web.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: aurora-web
  labels:
    app: aurora-web
spec:
  containers:
    - name: nginx
      image: nginx:1.30-alpine
      readinessProbe:
        httpGet:
          path: /listo.html    # 404 mientras no exista: no listo
          port: 80
        periodSeconds: 2
        failureThreshold: 1
---
apiVersion: v1
kind: Service
metadata:
  name: aurora-web
spec:
  selector:
    app: aurora-web
  ports:
    - port: 80
```

```bash
mkdir -p ~/labs/kubernetes/aurora/salud && cd ~/labs/kubernetes/aurora/salud
kubectl apply -f web.yaml
sleep 8
kubectl get pod aurora-web --no-headers | awk '{print $1, $2, $3}'
kubectl get endpointslices -l kubernetes.io/service-name=aurora-web -o jsonpath='{.items[0].endpoints[0].conditions.ready}'; echo " ← ¿listo en el Service?"
```

```salida
pod/aurora-web created
service/aurora-web created
aurora-web 0/1 Running
false ← ¿listo en el Service?
```

`Running` pero `0/1`: el Service lo conoce, pero lo marca como no listo y no le envía tráfico.

**Ejemplo 2 · La aplicación termina de prepararse**

```bash
kubectl exec aurora-web -- sh -c 'echo ok > /usr/share/nginx/html/listo.html'
kubectl wait --for=condition=Ready pod/aurora-web --timeout=30s
kubectl get endpointslices -l kubernetes.io/service-name=aurora-web -o jsonpath='{.items[0].endpoints[0].conditions.ready}'; echo " ← ¿listo en el Service?"
```

```salida
pod/aurora-web condition met
true ← ¿listo en el Service?
```

**Ejemplo 3 · Sale del Service sin reiniciarse**

Si deja de estar listo (borramos el archivo), el Pod vuelve a `0/1` y sale del Service, pero **no** se reinicia.

```bash
kubectl exec aurora-web -- rm /usr/share/nginx/html/listo.html
kubectl wait --for=condition=Ready=false pod/aurora-web --timeout=30s
kubectl get pod aurora-web -o jsonpath='listo: {.status.containerStatuses[0].ready} · reinicios: {.status.containerStatuses[0].restartCount}{"\n"}'
kubectl get events --field-selector involvedObject.name=aurora-web,reason=Unhealthy -o custom-columns=MENSAJE:.message --no-headers | tail -n 1
kubectl delete -f web.yaml > /dev/null
```

```salida
pod/aurora-web condition met
listo: false · reinicios: 0
Readiness probe failed: HTTP probe failed with statuscode: 404
```

Este es el comportamiento que quieres cuando tu API pierde la conexión con su base de datos: que salga del balanceo mientras tanto, sin reinicios inútiles.

#### Comprueba que funciona

1. En una terminal deja `kubectl get pod aurora-web -w` y en otra crea y borra `listo.html` varias veces: la columna `READY` cambia sola.
2. Cambia la sonda a `tcpSocket: {port: 80}`: el Pod queda listo apenas Nginx abre el puerto, aunque `listo.html` no exista.
3. **Rompe y comprueba · 2 min:** predice qué pasa si la sonda apunta a un puerto equivocado. Cambia `port: 80` por `port: 8080`: el Pod nunca queda listo, y el evento dice `connect: connection refused`. Una sonda mal configurada deja fuera del Service a un Pod sano.

**Si no ves eso:** si el Pod queda listo de inmediato en el ejemplo 1, revisa que la ruta sea `/listo.html` y no `/` (la página de inicio de Nginx sí existe).

---

### Tema 2: Liveness: reiniciar lo que está colgado · Intermedio · 40 min

#### Explicación

Algunas fallas no matan el proceso: un *deadlock*, un bucle infinito, una conexión que se quedó esperando para siempre. El contenedor sigue `Running`, pero no sirve. Nadie lo reinicia, porque para Kubernetes está vivo.

La **liveness probe** responde «¿está vivo de verdad?». Cuando falla `failureThreshold` veces seguidas, el kubelet **mata y reinicia el contenedor** (respetando la `restartPolicy`). El evento dice `Liveness probe failed` y `RESTARTS` sube.

Reglas para no hacerte daño:

- La liveness debe comprobar **solo el propio proceso** (por ejemplo, un `/vivo` que responde si el servidor atiende), **nunca** dependencias externas. Si la base de datos cae y la liveness la comprueba, Kubernetes reinicia **todas** tus réplicas en bucle, y el problema empeora.
- Sé generoso con `failureThreshold` y `periodSeconds`: un reinicio es caro.
- Readiness y liveness suelen usar rutas distintas: `/listo` (incluye dependencias) y `/vivo` (solo el proceso).

#### Ejemplos

```animacion
km05-liveness
```

![Captura real: tras borrar /tmp/vivo la liveness probe falla, el evento muestra Liveness probe failed y el contenedor se reinicia una vez y vuelve a estar sano](./figures/m05-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `livenessProbe` | Detecta un proceso colgado y lo reinicia | Un Pod inútil sigue «vivo» para siempre |
| Comprobar solo el proceso | Una dependencia caída no reinicia todo | Reinicios en cascada de todas las réplicas |
| `failureThreshold` generoso | Una pausa breve no provoca un reinicio | Reinicios por picos de carga |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Un trabajador con liveness**

El contenedor crea `/tmp/vivo` al arrancar; la sonda comprueba que exista. Borrarlo simula que el proceso «se colgó».

`salud/trabajador.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: aurora-trabajador
spec:
  terminationGracePeriodSeconds: 2
  containers:
    - name: trabajador
      image: alpine:3.25
      command: ["sh", "-c", "touch /tmp/vivo; echo 'trabajador arrancó'; sleep 3600"]
      livenessProbe:
        exec:
          command: ["cat", "/tmp/vivo"]   # falla si el archivo no existe
        periodSeconds: 3
        failureThreshold: 2               # 2 fallos seguidos (unos 6 s) para reiniciar
```

```bash
cd ~/labs/kubernetes/aurora/salud
kubectl apply -f trabajador.yaml
kubectl wait --for=condition=Ready pod/aurora-trabajador --timeout=60s > /dev/null
kubectl get pod aurora-trabajador -o jsonpath='reinicios: {.status.containerStatuses[0].restartCount}{"\n"}'
```

```salida
pod/aurora-trabajador created
reinicios: 0
```

**Ejemplo 2 · El proceso «se cuelga»**

```bash
kubectl exec aurora-trabajador -- rm /tmp/vivo
kubectl wait --for=jsonpath='{.status.containerStatuses[0].restartCount}'=1 pod/aurora-trabajador --timeout=60s > /dev/null
kubectl get pod aurora-trabajador -o jsonpath='reinicios: {.status.containerStatuses[0].restartCount}{"\n"}'
kubectl get events --field-selector involvedObject.name=aurora-trabajador -o custom-columns=MOTIVO:.reason,MENSAJE:.message --no-headers | grep -E 'Unhealthy|Killing' | sed -E 's/ +/ /' | head -n 2
```

```salida
reinicios: 1
Unhealthy Liveness probe failed: cat: can't open '/tmp/vivo': No such file or directory
Killing Container trabajador failed liveness probe, will be restarted
```

**Ejemplo 3 · Vuelve sano después del reinicio**

El contenedor nuevo vuelve a crear `/tmp/vivo` al arrancar, así que la sonda pasa otra vez.

```bash
kubectl wait --for=condition=Ready pod/aurora-trabajador --timeout=60s > /dev/null
kubectl exec aurora-trabajador -- ls /tmp/vivo
kubectl logs aurora-trabajador
kubectl delete pod aurora-trabajador --now > /dev/null
```

```salida
/tmp/vivo
trabajador arrancó
```

#### Comprueba que funciona

1. Repite el ejemplo 2 tres veces y mira cómo sube `RESTARTS` en `kubectl get pods`.
2. Sube `failureThreshold` a 10 y mide cuánto tarda el reinicio ahora.
3. **Rompe y comprueba · 2 min:** predice qué pasa si la liveness comprueba una dependencia que no existe. Cambia el comando de la sonda a `["sh", "-c", "nc -z base-de-datos 5432"]`: el contenedor se reinicia una y otra vez hasta `CrashLoopBackOff`, aunque el proceso está perfecto. Así se producen los reinicios en cascada en producción.

**Si no ves eso:** si `RESTARTS` no sube, revisa que borraste el archivo correcto (`/tmp/vivo`) y que la sonda use la misma ruta.

---

### Tema 3: Startup: proteger los arranques lentos · Experto · 35 min

#### Explicación

Una aplicación Java o una que migra su esquema al arrancar puede tardar 30, 60 o más segundos en estar lista. Con una liveness agresiva, el kubelet la **mata antes de que termine de arrancar**, y entra en un ciclo de reinicios sin fin. Subir `initialDelaySeconds` de la liveness funciona, pero retrasa la detección de cuelgues para siempre.

La **startup probe** resuelve esto: mientras no pasa, las otras sondas **no se ejecutan**. Le das un margen amplio (`failureThreshold × periodSeconds`, por ejemplo 30 × 2 s = 60 s) solo para el arranque; cuando pasa una vez, se apaga y empiezan la liveness y la readiness con sus valores estrictos. Si no pasa dentro del margen, el contenedor se reinicia.

#### Ejemplos

```animacion
km05-startup
```

![Captura real: la aplicación que tarda 15 segundos en arrancar se reinicia en bucle solo con liveness, y con startupProbe arranca sin un solo reinicio](./figures/m05-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `startupProbe` | Un margen solo para el arranque | La liveness mata a la aplicación mientras arranca |
| `failureThreshold × periodSeconds` | El tiempo máximo de arranque permitido | Un margen corto reinicia arranques normales |
| Liveness estricta después | Cuelgues detectados rápido en marcha | Con `initialDelaySeconds` grande, un cuelgue tarda en detectarse |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Arranque lento sin startup probe**

La «aplicación» tarda 15 segundos en crear `/tmp/vivo`; la liveness empieza a los 3 segundos y tolera solo 2 fallos.

`salud/lenta.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: aurora-lenta
spec:
  terminationGracePeriodSeconds: 1
  containers:
    - name: app
      image: alpine:3.25
      command: ["sh", "-c", "echo 'migrando esquema...'; sleep 15; touch /tmp/vivo; echo 'lista'; sleep 3600"]
      livenessProbe:
        exec:
          command: ["cat", "/tmp/vivo"]
        initialDelaySeconds: 3
        periodSeconds: 2
        failureThreshold: 2
```

```bash
cd ~/labs/kubernetes/aurora/salud
kubectl apply -f lenta.yaml
sleep 25
kubectl get pod aurora-lenta -o jsonpath='reinicios: {.status.containerStatuses[0].restartCount}{"\n"}' | awk '{print ($2 >= 1) ? "reinicios: 1 o más (nunca termina de arrancar)" : $0}'
kubectl logs aurora-lenta 2>/dev/null | head -n 1
kubectl delete pod aurora-lenta --now > /dev/null
```

```salida
pod/aurora-lenta created
reinicios: 1 o más (nunca termina de arrancar)
migrando esquema...
```

La liveness la mata a los ~7 segundos, a mitad de la «migración», y nunca llega a imprimir `lista`.

**Ejemplo 2 · Con startup probe**

`salud/lenta-startup.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: aurora-lenta
spec:
  terminationGracePeriodSeconds: 1
  containers:
    - name: app
      image: alpine:3.25
      command: ["sh", "-c", "echo 'migrando esquema...'; sleep 15; touch /tmp/vivo; echo 'lista'; sleep 3600"]
      startupProbe:                     # hasta 30 × 2 s = 60 s para arrancar
        exec:
          command: ["cat", "/tmp/vivo"]
        periodSeconds: 2
        failureThreshold: 30
      livenessProbe:                    # estricta, pero solo después del arranque
        exec:
          command: ["cat", "/tmp/vivo"]
        periodSeconds: 2
        failureThreshold: 2
```

```bash
kubectl apply -f lenta-startup.yaml
kubectl wait --for=condition=Ready pod/aurora-lenta --timeout=90s > /dev/null
kubectl get pod aurora-lenta -o jsonpath='reinicios: {.status.containerStatuses[0].restartCount}{"\n"}'
kubectl logs aurora-lenta
```

```salida
pod/aurora-lenta created
reinicios: 0
migrando esquema...
lista
```

**Ejemplo 3 · Después del arranque, la liveness vuelve a mandar**

```bash
kubectl exec aurora-lenta -- rm /tmp/vivo
kubectl wait --for=jsonpath='{.status.containerStatuses[0].restartCount}'=1 pod/aurora-lenta --timeout=60s > /dev/null
kubectl get pod aurora-lenta -o jsonpath='reinicios: {.status.containerStatuses[0].restartCount}{"\n"}'
kubectl delete pod aurora-lenta --now > /dev/null
```

```salida
reinicios: 1
```

Pasado el arranque, un cuelgue se detecta en ~4 segundos: la startup probe no relajó la vigilancia en marcha.

#### Comprueba que funciona

1. Cambia `sleep 15` por `sleep 50` en el ejemplo 2: todavía arranca (el margen es de 60 s).
2. Cámbialo a `sleep 70`: la startup probe se agota y el contenedor se reinicia.
3. **Rompe y comprueba · 2 min:** predice qué pasa si arreglas el ejemplo 1 con `initialDelaySeconds: 20` en la liveness en vez de una startup probe. Funciona, pero borra `/tmp/vivo` justo después de que el Pod arranque y mide cuánto tarda el reinicio: igual que antes, unos 4 s. Ahora reinícialo y bórralo en los primeros 20 s: no pasa nada hasta el segundo 20. Ese hueco ciego es lo que evita `startupProbe`.

**Si no ves eso:** si en el ejemplo 1 el Pod no se reinicia, revisa `initialDelaySeconds: 3`: la liveness debe empezar antes de que termine la «migración».

---

### Tema 4: Recursos: `requests`, `limits` y clases de QoS · Experto · 45 min

#### Explicación

Cada contenedor puede declarar cuánto necesita:

| Campo | Qué significa | Quién lo usa |
|---|---|---|
| `requests.cpu` / `requests.memory` | Lo **reservado**: el mínimo garantizado | El **scheduler**: solo pone el Pod en un nodo con esa capacidad libre |
| `limits.cpu` | El **techo** de CPU: si lo supera, se le frena (*throttling*), no se le mata | El kernel (cgroups) |
| `limits.memory` | El **techo** de memoria: si lo supera, el kernel **mata** el proceso (`OOMKilled`, código 137) | El kernel (cgroups) |

Unidades: CPU en **milicores** (`250m` = un cuarto de núcleo, `1` = un núcleo); memoria en `Mi`/`Gi` (potencias de 2) o `M`/`G` (de 10).

Según cómo los declares, el Pod recibe una **clase de calidad de servicio (QoS)**, que decide quién muere primero cuando el **nodo** se queda sin memoria:

| Clase | Cuándo | Se desaloja |
|---|---|---|
| `Guaranteed` | `requests` = `limits` en CPU y memoria, en todos los contenedores | Último |
| `Burstable` | Hay al menos un `request` o `limit`, pero no iguales | En medio |
| `BestEffort` | Sin `requests` ni `limits` | Primero |

Regla práctica de producción: declara siempre `requests` (si no, el scheduler programa a ciegas) y `limits.memory` (si no, una fuga se come el nodo). Muchos equipos **no** ponen `limits.cpu`, para que la aplicación use CPU libre sin ser frenada.

`kubectl top` (con metrics-server) muestra el consumo real, para ajustar los valores con datos.

#### Ejemplos

```animacion
km05-recursos
```

![Captura real: los tres Pods reciben las clases Guaranteed, Burstable y BestEffort, el que se pasa de 32Mi termina OOMKilled con código 137 y kubectl top muestra el consumo real](./figures/m05-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `requests` | El scheduler reserva capacidad real | Nodos sobrecargados y Pods que se ahogan entre sí |
| `limits.memory` | Una fuga no se come el nodo | Un contenedor tumba a sus vecinos |
| Clase QoS | Orden de desalojo cuando falta memoria | Tus servicios críticos mueren primero |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Tres clases de QoS**

`salud/qos.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: qos-garantizado
spec:
  containers:
    - name: app
      image: alpine:3.25
      command: ["sleep", "3600"]
      resources:
        requests: {cpu: 100m, memory: 64Mi}
        limits:   {cpu: 100m, memory: 64Mi}   # iguales: Guaranteed
---
apiVersion: v1
kind: Pod
metadata:
  name: qos-flexible
spec:
  containers:
    - name: app
      image: alpine:3.25
      command: ["sleep", "3600"]
      resources:
        requests: {cpu: 50m, memory: 32Mi}
        limits:   {memory: 128Mi}             # distintos: Burstable
---
apiVersion: v1
kind: Pod
metadata:
  name: qos-sin-garantia
spec:
  containers:
    - name: app
      image: alpine:3.25
      command: ["sleep", "3600"]            # sin resources: BestEffort
```

```bash
cd ~/labs/kubernetes/aurora/salud
kubectl apply -f qos.yaml > /dev/null
kubectl wait --for=condition=Ready pod/qos-garantizado pod/qos-flexible pod/qos-sin-garantia --timeout=60s > /dev/null
kubectl get pods qos-garantizado qos-flexible qos-sin-garantia -o custom-columns=POD:.metadata.name,QOS:.status.qosClass
```

```salida
POD                QOS
qos-garantizado    Guaranteed
qos-flexible       Burstable
qos-sin-garantia   BestEffort
```

**Ejemplo 2 · Pasarse del límite de memoria**

`salud/glotona.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: aurora-glotona
spec:
  restartPolicy: Never
  containers:
    - name: app
      image: alpine:3.25
      # intenta ocupar 100 MB en memoria con un límite de 32Mi
      command: ["sh", "-c", "cat /dev/zero | head -c 100m | tail"]
      resources:
        requests: {memory: 16Mi}
        limits:   {memory: 32Mi}
```

```bash
kubectl apply -f glotona.yaml > /dev/null
kubectl wait --for=jsonpath='{.status.phase}'=Failed pod/aurora-glotona --timeout=60s > /dev/null
kubectl get pod aurora-glotona -o jsonpath='{.status.containerStatuses[0].state.terminated.reason} · código {.status.containerStatuses[0].state.terminated.exitCode}{"\n"}'
kubectl delete pod aurora-glotona --now > /dev/null
```

```salida
OOMKilled · código 137
```

**Ejemplo 3 · Lo que pide el clúster y lo que se usa**

```bash
kubectl describe node | grep -A 8 'Allocated resources' | grep -E '^ +(cpu|memory) ' | awk '{print $1, "reservado (requests):", $2, $3}'
sleep 30
kubectl top pod --no-headers | grep '^qos-' | awk '{print $1, "usa", $2, "de CPU y", $3, "de memoria"}' | sed -E 's/[0-9]+m de CPU/<n>m de CPU/; s/[0-9]+Mi de memoria/<n>Mi de memoria/'
kubectl delete -f qos.yaml --now > /dev/null
```

```salida
cpu reservado (requests): 450m (22%)
memory reservado (requests): 257463936 (3%)
qos-flexible usa <n>m de CPU y <n>Mi de memoria
qos-garantizado usa <n>m de CPU y <n>Mi de memoria
qos-sin-garantia usa <n>m de CPU y <n>Mi de memoria
```

`kubectl describe node` suma los `requests` de todos los Pods del nodo: es lo que el scheduler considera ocupado, aunque el consumo real (`kubectl top`) sea mucho menor. Los `requests` se ajustan mirando `top` durante días, no adivinando.

#### Comprueba que funciona

1. Crea un Pod con `requests: {cpu: 100m}` y `limits: {cpu: 200m}` y confirma que su QoS es `Burstable`.
2. Ejecuta `kubectl top nodes` y compara el uso con lo reservado en `kubectl describe node`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si pides más CPU de la que tiene el nodo. Crea un Pod con `requests: {cpu: "64"}`: queda `Pending` y el evento dice `Insufficient cpu`. Los `requests` no son una sugerencia: el scheduler los respeta.

**Si no ves eso:** si `kubectl top` dice `metrics not available yet`, metrics-server todavía no tomó la primera muestra: espera un minuto. En Docker Desktop, metrics-server no viene instalado; instálalo con `kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml`.

**Para ir más allá:** [Sondas liveness, readiness y startup](https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/) · [Recursos de contenedores](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/) · [Clases QoS](https://kubernetes.io/docs/concepts/workloads/pods/pod-qos/) · [metrics-server](https://github.com/kubernetes-sigs/metrics-server)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: k8s5-liveness
pregunta: ¿Qué sonda (probe) reinicia el contenedor si deja de estar sano?
texto: liveness
pista: "Vida": si muere, se reinicia.
paso: Un proceso puede quedar colgado aunque siga vivo.
paso: La liveness probe lo detecta y Kubernetes reinicia el contenedor.
```

```practica
id: k8s5-readiness
pregunta: ¿Qué sonda decide si el Pod ya puede RECIBIR tráfico?
texto: readiness
pista: "Listo" para atender.
paso: Un Pod recién arrancado puede no estar listo aún.
paso: La readiness probe evita enviarle tráfico hasta que responda.
```
