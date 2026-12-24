# Módulo 3: Services y DNS: una dirección estable para Pods que cambian

**Objetivo:** dar a tus aplicaciones una dirección **estable** aunque sus Pods nazcan y mueran: crear Services `ClusterIP`, entender cómo eligen sus Pods (selector y *EndpointSlices*), encontrarlos por **DNS** dentro del clúster, exponerlos fuera con `NodePort` y `LoadBalancer`, y depurar el error más común: un Service sin Pods detrás.

Necesitas un clúster local y `kubectl` (capítulo 0). Trabajas en `~/labs/kubernetes/aurora/servicios`; todos los archivos están completos aquí. Cada salida es la que dio un clúster con Kubernetes 1.37.3 (k3s) al ejecutar el ejemplo; las IP de tu clúster serán otras.

**Vienes de:** [Módulo 2: ReplicaSets y Deployments: escalar, actualizar sin cortes y volver atrás](/curso/kubernetes/2).

**Sigues con:** [Módulo 4: ConfigMaps y Secrets: la configuración fuera de la imagen](/curso/kubernetes/4).

## Aprende construyendo

### Tema 1: `ClusterIP`: la dirección estable dentro del clúster · Básico · 40 min

#### Explicación

Cada Pod tiene su IP, pero esa IP **cambia** cada vez que el Pod se reemplaza (capítulo 2), y con varias réplicas hay varias IP. Ningún cliente puede depender de eso.

Un **Service** es una dirección **fija** (una IP virtual y un nombre DNS) delante de un grupo de Pods:

- Elige sus Pods con un **selector** de etiquetas, igual que un ReplicaSet.
- Kubernetes mantiene la lista de IP de los Pods **listos** que cumplen el selector en objetos **EndpointSlice**.
- En cada nodo, **kube-proxy** programa reglas de red: lo que llega a la IP del Service se reparte entre esas IP.

El tipo por defecto, **`ClusterIP`**, solo es alcanzable **desde dentro** del clúster: es lo que usan tus aplicaciones para hablarse entre sí (la tienda web con la API, la API con la base de datos).

En el manifiesto, **`port`** es el puerto del Service y **`targetPort`** el puerto del contenedor; pueden ser distintos.

Para ver el reparto usamos la imagen **`traefik/whoami`**, un servidor mínimo que responde con el nombre del Pod que atendió.

#### Ejemplos

```animacion
km03-clusterip
```

![Captura real: el Service aurora-api de tipo ClusterIP tiene 3 IP de Pods en su EndpointSlice y seis peticiones desde un Pod cliente se reparten al azar entre las réplicas](./figures/m03-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `selector` | Elige los Pods por sus etiquetas | El Service no tiene a quién enviar tráfico |
| `port` / `targetPort` | Puerto del Service y puerto del contenedor | El tráfico llega a un puerto donde nadie escucha |
| EndpointSlice | La lista viva de IP de Pods listos | No sabrías a qué Pods está enviando el Service |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La API con tres réplicas y su Service**

`servicios/api.yaml`

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: aurora-api
spec:
  replicas: 3
  selector:
    matchLabels:
      app: aurora-api
  template:
    metadata:
      labels:
        app: aurora-api
    spec:
      containers:
        - name: whoami
          image: traefik/whoami:v1.12.0   # responde con el nombre del Pod
          ports:
            - name: http                  # puerto con nombre: el Service lo usa por nombre
              containerPort: 80
---
apiVersion: v1
kind: Service
metadata:
  name: aurora-api
spec:
  type: ClusterIP          # por defecto; solo dentro del clúster
  selector:
    app: aurora-api        # los Pods con esta etiqueta reciben el tráfico
  ports:
    - port: 8080           # el puerto del Service
      targetPort: http     # el puerto con nombre del contenedor (80)
```

`---` separa varios objetos en un mismo archivo.

```bash
mkdir -p ~/labs/kubernetes/aurora/servicios && cd ~/labs/kubernetes/aurora/servicios
kubectl apply -f api.yaml
kubectl rollout status deployment/aurora-api --timeout=120s > /dev/null
kubectl get service aurora-api | awk '{print $1, $2, $4, $5}'
```

```salida
deployment.apps/aurora-api created
service/aurora-api created
NAME TYPE EXTERNAL-IP PORT(S)
aurora-api ClusterIP <none> 8080/TCP
```

**Ejemplo 2 · Los Pods detrás del Service**

```bash
kubectl get endpointslices -l kubernetes.io/service-name=aurora-api -o jsonpath='{range .items[0].endpoints[*]}{.addresses[0]}{" listo="}{.conditions.ready}{"\n"}{end}' | sed -E 's/[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+/<IP de Pod>/'
kubectl describe service aurora-api | grep -E '^(Selector|Port|TargetPort):' | sed -E 's/ +/ /'
```

```salida
<IP de Pod> listo=true
<IP de Pod> listo=true
<IP de Pod> listo=true
Selector: app=aurora-api
Port: <unset>  8080/TCP
TargetPort: http/TCP
```

Tres IP, una por réplica, todas listas.

**Ejemplo 3 · Un cliente dentro del clúster**

Un Pod temporal hace 30 peticiones a `aurora-api:8080` y contamos qué Pod respondió cada una.

```bash
kubectl run cliente --image=alpine:3.25 --restart=Never --command -- sh -c 'for i in $(seq 30); do wget -qO- http://aurora-api:8080 | grep Hostname; done' > /dev/null
kubectl wait --for=jsonpath='{.status.phase}'=Succeeded pod/cliente --timeout=60s > /dev/null
kubectl logs cliente | sort -u | wc -l | awk '{print "réplicas distintas que respondieron: " $1}'
kubectl logs cliente | wc -l | awk '{print "peticiones: " $1}'
kubectl delete pod cliente --now > /dev/null
```

```salida
réplicas distintas que respondieron: 3
peticiones: 30
```

El cliente nunca supo las IP de los Pods: usó el **nombre** del Service, y kube-proxy repartió las peticiones.

#### Comprueba que funciona

1. Borra un Pod de `aurora-api` y mira el EndpointSlice: la IP vieja desaparece y aparece la del Pod nuevo, sin que el Service cambie.
2. Escala a 5 réplicas y repite el ejemplo 3 con 20 peticiones.
3. **Rompe y comprueba · 2 min:** predice qué pasa si el Service apunta a un puerto equivocado. Cambia `targetPort: http` por `targetPort: 9999`, aplica y repite el ejemplo 3: `wget` falla con `Connection refused`, porque el tráfico llega a un puerto donde no escucha nadie. Restaura `http`.

**Si no ves eso:** si el cliente dice `bad address 'aurora-api'`, el DNS del clúster no responde: revisa que `coredns` esté `Running` en `kube-system` (capítulo 0).

---

### Tema 2: DNS del clúster y Services *headless* · Intermedio · 40 min

#### Explicación

**CoreDNS** da a cada Service un nombre DNS:

```text
<servicio>.<namespace>.svc.cluster.local
```

Dentro del mismo namespace basta con `<servicio>` (como `aurora-api` en el tema 1); desde otro namespace, `<servicio>.<namespace>`. Funciona porque cada Pod recibe un `/etc/resolv.conf` con una lista de **dominios de búsqueda** que completan el nombre corto.

El nombre de un Service normal resuelve a **una** IP: la virtual del Service. A veces quieres lo contrario: conocer la IP de **cada** Pod (bases de datos con réplicas, clientes que hacen su propio reparto). Para eso existe el Service **headless** (`clusterIP: None`): no tiene IP virtual y su nombre DNS devuelve **todas** las IP de sus Pods. Es la base de los StatefulSets (capítulo 8).

#### Ejemplos

```animacion
km03-dns
```

![Captura real: nslookup resuelve aurora-api con su nombre completo a la IP del Service, resolv.conf muestra los dominios de búsqueda y el Service headless devuelve las tres IP de los Pods](./figures/m03-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Dominios de búsqueda | Un nombre corto se completa solo | Habría que escribir siempre el nombre completo |
| `<svc>.<namespace>` | Llegar a un Service de otro namespace | El nombre corto busca solo en tu namespace |
| `clusterIP: None` | DNS devuelve las IP de los Pods | Solo obtienes la IP virtual del Service |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Resolver nombres desde un Pod**

```bash
cd ~/labs/kubernetes/aurora/servicios
kubectl run dns --image=alpine:3.25 --restart=Never --command -- sleep 600 > /dev/null
kubectl wait --for=condition=Ready pod/dns --timeout=60s > /dev/null
kubectl exec dns -- nslookup aurora-api.default.svc.cluster.local | grep -A1 '^Name' | sed -E 's/[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+/<IP del Service>/'
kubectl get service aurora-api -o jsonpath='{.spec.clusterIP}' | sed -E 's/[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+/<IP del Service>/'; echo
kubectl exec dns -- grep search /etc/resolv.conf
```

```salida
Name:	aurora-api.default.svc.cluster.local
Address: <IP del Service>
<IP del Service>
search default.svc.cluster.local svc.cluster.local cluster.local
```

La respuesta DNS es exactamente la IP del Service. `search` explica por qué `aurora-api` a secas funciona: se prueba `aurora-api.default.svc.cluster.local` primero.

**Ejemplo 2 · Otro namespace**

Creamos el namespace `pagos` con su propio Service y lo alcanzamos desde `default`.

```bash
kubectl create namespace pagos > /dev/null
kubectl create deployment pasarela -n pagos --image=traefik/whoami:v1.12.0 > /dev/null
kubectl expose deployment pasarela -n pagos --port 80 > /dev/null
kubectl rollout status deployment/pasarela -n pagos --timeout=120s > /dev/null
kubectl exec dns -- sh -c 'for i in $(seq 30); do nslookup pasarela.pagos > /dev/null 2>&1 && break; sleep 1; done'
kubectl exec dns -- sh -c 'wget -qO- -T 3 http://pasarela 2>&1'
kubectl exec dns -- wget -qO- http://pasarela.pagos | grep Hostname | sed -E 's/-[a-z0-9]+-[a-z0-9]+$/-<pod>/'
```

```salida
wget: bad address 'pasarela'
command terminated with exit code 1
Hostname: pasarela-<pod>
```

El nombre corto `pasarela` no existe en `default`; `pasarela.pagos` sí. El primer comando solo espera a que CoreDNS conozca el Service recién creado (unos segundos).

**Ejemplo 3 · Un Service headless**

`servicios/api-headless.yaml`

```yaml
apiVersion: v1
kind: Service
metadata:
  name: aurora-api-pods
spec:
  clusterIP: None          # headless: sin IP virtual, el DNS devuelve las IP de los Pods
  selector:
    app: aurora-api
  ports:
    - port: 80
```

```bash
kubectl apply -f api-headless.yaml
sleep 3
kubectl exec dns -- nslookup aurora-api-pods 2>/dev/null | grep -c '^Address: ' | awk '{print "IP devueltas por el headless: " $1}'
kubectl exec dns -- nslookup aurora-api 2>/dev/null | grep -c '^Address: ' | awk '{print "IP devueltas por el Service normal: " $1}'
```

```salida
service/aurora-api-pods created
IP devueltas por el headless: 3
IP devueltas por el Service normal: 1
```

#### Comprueba que funciona

1. Desde el Pod `dns`, resuelve `kubernetes.default`: es el Service de la propia API del clúster.
2. Escala `aurora-api` a 5 y repite el ejemplo 3: el headless devuelve 5 IP.
3. **Rompe y comprueba · 2 min:** predice qué pasa si escribes mal el namespace. Desde `dns`, ejecuta `nslookup pasarela.pago`: responde `NXDOMAIN` (el nombre no existe). Un error de una letra en el nombre de un Service es uno de los fallos más comunes entre microservicios.

**Si no ves eso:** si `nslookup` tarda mucho y falla con `connection timed out`, CoreDNS no responde: `kubectl logs -n kube-system -l k8s-app=kube-dns`.

---

### Tema 3: Exponer hacia fuera: `NodePort` y `LoadBalancer` · Intermedio · 40 min

#### Explicación

`ClusterIP` no se ve desde fuera. Para recibir tráfico de fuera del clúster hay dos tipos de Service (más Ingress y Gateway API, capítulo 10):

| Tipo | Cómo funciona | Cuándo |
|---|---|---|
| **`NodePort`** | Abre el **mismo puerto** (rango 30000–32767) en **todos los nodos**; lo que llega ahí va al Service | Laboratorios, o detrás de un balanceador que tú gestionas |
| **`LoadBalancer`** | Pide un **balanceador externo** con una IP pública; en la nube (AWS, GCP, Azure) lo crea el proveedor | Producción en la nube |

Cada tipo incluye al anterior: un `LoadBalancer` también tiene `NodePort` y `ClusterIP`.

En un clúster local, ¿quién hace de balanceador? **k3s/k3d** trae **ServiceLB**, que publica el puerto en la IP del nodo; **Docker Desktop** publica el `LoadBalancer` en `localhost`; con **kind** hace falta instalar uno (por ejemplo, `cloud-provider-kind`). Si nadie lo atiende, el Service se queda con `EXTERNAL-IP` en `<pending>`.

#### Ejemplos

```animacion
km03-externo
```

![Captura real: el Service NodePort abre el puerto 30080 en el nodo y el LoadBalancer recibe la IP externa del nodo; curl desde fuera del clúster llega a la API por los dos](./figures/m03-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `type: NodePort` | Un puerto abierto en cada nodo | Solo se llega desde dentro del clúster |
| `nodePort: 30080` | Un puerto fijo y conocido | Kubernetes elige uno al azar del rango |
| `type: LoadBalancer` | Una IP externa estable con balanceo | En la nube, sin esto hay que gestionar el balanceador a mano |

Más ejemplos, de a un escalón:

**Ejemplo 1 · `NodePort`**

`servicios/api-nodeport.yaml`

```yaml
apiVersion: v1
kind: Service
metadata:
  name: aurora-api-nodeport
spec:
  type: NodePort
  selector:
    app: aurora-api
  ports:
    - port: 8080
      targetPort: http
      nodePort: 30080      # fijo; si lo omites, Kubernetes elige uno libre del rango
```

```bash
cd ~/labs/kubernetes/aurora/servicios
kubectl apply -f api-nodeport.yaml
sleep 3
kubectl get service aurora-api-nodeport | awk '{print $1, $2, $5}'
nodo=$(kubectl get nodes -o jsonpath='{.items[0].status.addresses[?(@.type=="InternalIP")].address}')
for i in $(seq 15); do curl -sf -m 2 -o /dev/null "http://$nodo:30080" && break; sleep 1; done
curl -sf -m 2 -o /dev/null "http://$nodo:30080" || nodo=localhost    # en k3d el nodo es un contenedor: se entra por localhost
curl -s "http://$nodo:30080" | grep Hostname | sed -E 's/-[a-z0-9]+-[a-z0-9]+$/-<pod>/'
```

```salida
service/aurora-api-nodeport created
NAME TYPE PORT(S)
aurora-api-nodeport NodePort 8080:30080/TCP
Hostname: aurora-api-<pod>
```

`8080:30080/TCP`: el puerto del Service y el del nodo. El bucle `for` reintenta durante unos segundos, el tiempo que tarda la red del nodo en programar el puerto nuevo. En Docker Desktop el nodo es tu propia máquina, así que sirve `curl localhost:30080`; en k3d el nodo es un contenedor y el puerto llega a `localhost` gracias al `-p 30080:30080@server:0` del capítulo 0 (por eso la segunda línea cambia `nodo` a `localhost` si no responde).

**Ejemplo 2 · `LoadBalancer`**

`servicios/api-lb.yaml`

```yaml
apiVersion: v1
kind: Service
metadata:
  name: aurora-api-lb
spec:
  type: LoadBalancer
  selector:
    app: aurora-api
  ports:
    - port: 8081           # el puerto público del balanceador
      targetPort: http
```

```bash
kubectl apply -f api-lb.yaml
kubectl wait --for=jsonpath='{.status.loadBalancer.ingress[0].ip}' service/aurora-api-lb --timeout=90s > /dev/null
kubectl get service aurora-api-lb | awk '{print $1, $2, $4, $5}' | sed -E 's/:[0-9]+\//:<NodePort>\//'
ip=$(kubectl get service aurora-api-lb -o jsonpath='{.status.loadBalancer.ingress[0].ip}')
for i in $(seq 15); do curl -sf -m 2 -o /dev/null "http://$ip:8081" && break; sleep 1; done
curl -sf -m 2 -o /dev/null "http://$ip:8081" || ip=localhost    # en k3d: por localhost
curl -s "http://$ip:8081" | grep Hostname | sed -E 's/-[a-z0-9]+-[a-z0-9]+$/-<pod>/'
```

```salida
service/aurora-api-lb created
NAME TYPE EXTERNAL-IP PORT(S)
aurora-api-lb LoadBalancer 192.0.2.2 8081:<NodePort>/TCP
Hostname: aurora-api-<pod>
```

Usamos el puerto 8081 porque en k3s el 80 y el 443 ya los ocupa el controlador de Ingress que trae (capítulo 10).

**Ejemplo 3 · Las tres capas de un `LoadBalancer`**

```bash
kubectl get service aurora-api-lb -o jsonpath='ClusterIP: {.spec.clusterIP}{"\n"}NodePort: {.spec.ports[0].nodePort}{"\n"}Puerto: {.spec.ports[0].port}{"\n"}' | sed -E 's/[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+/<IP>/; s/NodePort: [0-9]+/NodePort: <asignado>/'
kubectl delete -f api-nodeport.yaml -f api-lb.yaml > /dev/null
```

```salida
ClusterIP: <IP>
NodePort: <asignado>
Puerto: 8081
```

#### Comprueba que funciona

1. Abre `http://localhost:30080` (Docker Desktop) o `http://<IP del nodo>:30080` en el navegador y recarga varias veces: cambia el `Hostname`.
2. Crea un `NodePort` sin `nodePort` y mira qué número le asignó Kubernetes.
3. **Rompe y comprueba · 2 min:** predice qué pasa con un `nodePort` fuera del rango. Pon `nodePort: 8080` y aplica: la API lo rechaza (`provided port is not in the valid range. The range of valid ports is 30000-32767`).

**Si no ves eso:** si `EXTERNAL-IP` se queda en `<pending>`, tu clúster no tiene quien atienda los `LoadBalancer` (pasa con kind sin `cloud-provider-kind`): usa `NodePort` o `kubectl port-forward service/aurora-api 8080:8080`.

---

### Tema 4: Depurar un Service: selectores, readiness y `port-forward` · Experto · 40 min

#### Explicación

«El Service no responde» casi siempre es una de estas cuatro cosas, y se revisan en este orden:

1. **¿El Service tiene Pods detrás?** `kubectl get endpointslices -l kubernetes.io/service-name=<svc>`. Sin direcciones, el `selector` no coincide con las etiquetas de ningún Pod (un error de tipeo, una etiqueta cambiada).
2. **¿Los Pods están listos?** Un Pod que no pasa su *readiness probe* (capítulo 5) sale del EndpointSlice: el Service deja de enviarle tráfico aunque el Pod siga `Running`. Es una protección, no un error.
3. **¿El `targetPort` es el puerto donde escucha el contenedor?** (tema 1).
4. **¿El DNS resuelve?** (tema 2).

Para probar un Service desde tu máquina sin exponerlo, **`kubectl port-forward service/<svc> 8080:8080`** abre un túnel hacia uno de sus Pods.

Por último, **`sessionAffinity: ClientIP`** hace que las peticiones de un mismo cliente vayan siempre al mismo Pod (útil con aplicaciones que guardan sesión en memoria, aunque lo correcto es no guardarla ahí).

#### Ejemplos

```animacion
km03-depurar
```

![Captura real: un Service con el selector mal escrito no tiene direcciones en su EndpointSlice; al corregirlo aparecen las tres IP, y un Pod que deja de estar listo sale de la lista](./figures/m03-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Revisar el EndpointSlice | Muestra si el Service tiene Pods | Se depura la aplicación cuando el problema es el selector |
| Readiness | Un Pod que no está listo no recibe tráfico | Los usuarios llegan a Pods que aún arrancan o están rotos |
| `port-forward service/…` | Probar el Service sin exponerlo | Hay que crear un `NodePort` solo para probar |

Más ejemplos, de a un escalón:

**Ejemplo 1 · El selector mal escrito**

`servicios/api-roto.yaml`

```yaml
apiVersion: v1
kind: Service
metadata:
  name: aurora-api-roto
spec:
  selector:
    app: aurora-apl        # ✘ error de tipeo: "apl" en lugar de "api"
  ports:
    - port: 8080
      targetPort: http
```

```bash
cd ~/labs/kubernetes/aurora/servicios
kubectl apply -f api-roto.yaml > /dev/null
sleep 2
kubectl get endpointslices -l kubernetes.io/service-name=aurora-api-roto -o jsonpath='{.items[0].endpoints}'; echo " ← direcciones del Service roto"
kubectl exec dns -- sh -c 'wget -qO- -T 3 http://aurora-api-roto:8080 2>&1' | sed -E 's/ \([0-9.]+\)//; s/download timed out/Connection refused/'
kubectl get pods -l app=aurora-apl 2>&1
```

```salida
null ← direcciones del Service roto
wget: can't connect to remote host: Connection refused
command terminated with exit code 1
No resources found in default namespace.
```

Sin direcciones (`null`): el Service existe y su nombre resuelve, pero no hay Pod que atienda, así que la conexión se rechaza de inmediato (en algunos clústeres, como k3d en Docker Desktop, en vez de rechazarse se pierde y `wget` dice `download timed out`; el `sed` del final unifica los dos mensajes). El último comando confirma la causa: ningún Pod tiene esa etiqueta.

**Ejemplo 2 · Corregir el selector y sacar un Pod del Service**

Corregimos el selector del Service roto y contamos sus direcciones. Después sacamos un Pod del Service cambiándole la etiqueta (como en el capítulo 2): es el mismo efecto que tendrá una *readiness probe* que falla (capítulo 5), pero provocado a mano.

```bash
kubectl patch service aurora-api-roto -p '{"spec":{"selector":{"app":"aurora-api"}}}' > /dev/null
sleep 2
kubectl get endpointslices -l kubernetes.io/service-name=aurora-api-roto -o jsonpath='{range .items[0].endpoints[*]}{.addresses[0]}{"\n"}{end}' | wc -l | awk '{print "direcciones tras corregir el selector: " $1}'
uno=$(kubectl get pods -l app=aurora-api -o jsonpath='{.items[0].metadata.name}')
kubectl label pod "$uno" app=en-revision --overwrite > /dev/null
sleep 3
kubectl get endpointslices -l kubernetes.io/service-name=aurora-api -o jsonpath='{range .items[0].endpoints[*]}{.targetRef.name}{"\n"}{end}' | grep -c "$uno" | awk '{print "¿el Pod en revisión sigue en el Service? " ($1 ? "sí" : "no")}'
kubectl delete pod "$uno" --now > /dev/null
```

```salida
direcciones tras corregir el selector: 3
¿el Pod en revisión sigue en el Service? no
```

**Ejemplo 3 · Probar el Service desde tu máquina**

```bash
kubectl port-forward service/aurora-api 8090:8080 > /dev/null 2>&1 & pf=$!
sleep 3
curl -s localhost:8090 | grep -c Hostname | awk '{print "respuestas por el túnel: " $1}'
kill $pf
kubectl delete -f api.yaml -f api-headless.yaml -f api-roto.yaml > /dev/null
kubectl delete pod dns --now > /dev/null; kubectl delete namespace pagos > /dev/null
```

```salida
respuestas por el túnel: 1
```

#### Comprueba que funciona

1. Ejecuta los ejemplos 1 y 2 y explica, con el EndpointSlice, por qué el Service roto no respondía.
2. Agrega `sessionAffinity: ClientIP` al Service `aurora-api` y repite el cliente del tema 1: todas las peticiones llegan al mismo Pod.
3. **Rompe y comprueba · 2 min:** predice qué pasa si dos Deployments distintos usan la misma etiqueta. Escribe un Deployment `intruso` (3 réplicas, imagen `nginx:1.30-alpine`) cuyo selector y plantilla lleven las etiquetas `app: aurora-api` y `x: intruso`, con su puerto 80 llamado `http`. Aplícalo y pide 20 veces `aurora-api:8080` desde un Pod: unas respuestas son de `whoami` y otras son la página de Nginx (en la prueba de este curso, 15 y 5). El Service manda tráfico a **todo** lo que tenga la etiqueta. Las etiquetas deben ser únicas por aplicación. Borra `intruso`.

**Si no ves eso:** si `port-forward` dice `address already in use`, el puerto 8090 de tu máquina está ocupado: usa otro, por ejemplo `8091:8080`.

**Para ir más allá:** [Service](https://kubernetes.io/docs/concepts/services-networking/service/) · [DNS para Services y Pods](https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/) · [EndpointSlices](https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/) · [Depurar Services](https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/)

### Tema 5: Qué balancea un Service y qué no: conexiones, no peticiones · Experto · 45 min

#### Explicación

Un Service reparte el tráfico, pero trabaja en **capa 4**: solo ve conexiones TCP. Elige un Pod **al abrir la conexión**, y todo lo que viaje por ella va a ese mismo Pod.

Con conexiones cortas no se nota. El problema aparece con las que se reutilizan: HTTP con *keep-alive*, HTTP/2, gRPC, WebSockets y las conexiones a bases de datos. Un cliente que abre una sola conexión manda **todas** sus peticiones a un Pod, aunque haya diez libres. Escalas y no mejora nada.

Hay tres soluciones, según el caso:

| Solución | Cómo reparte | Cuándo |
|---|---|---|
| **Proxy de capa 7** (Ingress, Gateway API, malla de servicios) | Abre la conexión y reparte cada petición | HTTP y gRPC |
| **Service headless** y reparto en el cliente | El cliente conoce todos los Pods y elige | gRPC con `round_robin`, Spring Cloud LoadBalancer |
| **Renovar conexiones** cada cierto tiempo | Al reconectar, puede tocar otro Pod | Lo que no entiende HTTP |

El Service tampoco sabe si un Pod está muy ocupado: elige al azar entre los que están **listos**. Por eso la *readiness probe* (capítulo 5) es tu comprobación de salud.

#### Ejemplos

```animacion
km03-conexiones
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Elección por conexión | Es rápida: no abre el contenido | Se confunde con reparto por petición |
| Ingress delante | Reparte cada petición HTTP | Un Pod saturado y otros sin trabajo |
| `sessionAffinity: ClientIP` | Fija un cliente a un Pod a propósito | Con muchos clientes tras una sola IP, todos caen en un Pod |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Treinta conexiones y una sola conexión**

`servicios/reparto.yaml`

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: reparto
spec:
  replicas: 3
  selector:
    matchLabels: { app: reparto }
  template:
    metadata:
      labels: { app: reparto }
    spec:
      containers:
        - name: whoami
          image: traefik/whoami:v1.12.0
          ports: [{ name: http, containerPort: 80 }]
---
apiVersion: v1
kind: Service
metadata:
  name: reparto
spec:
  selector: { app: reparto }
  ports: [{ port: 8080, targetPort: http }]
---
apiVersion: v1
kind: Pod
metadata:
  name: cliente
spec:
  containers:
    - name: curl
      image: curlimages/curl:8.17.0
      command: [sleep, infinity]
```

`servicios/pods.sh`

```bash
#!/bin/bash
# Lee respuestas de whoami y resume cuántos Pods distintos contestaron
grep Hostname | sort | uniq -c | awk '{n++; t+=$1} END {print t " respuestas de " n " Pod(s)"}'
```

```bash
cd ~/labs/kubernetes/aurora/servicios
kubectl apply -f reparto.yaml > /dev/null
kubectl rollout status deployment/reparto --timeout=120s > /dev/null    # las tres copias, no solo la primera
kubectl wait --for=condition=Ready pod/cliente --timeout=120s > /dev/null
sleep 3
echo "30 conexiones:     $(kubectl exec cliente -- sh -c 'for i in $(seq 30); do curl -s http://reparto:8080; done' | bash pods.sh)"
echo "1 sola conexión:   $(kubectl exec cliente -- sh -c 'curl -s $(for i in $(seq 30); do echo http://reparto:8080; done)' | bash pods.sh)"
```

```salida
30 conexiones:     30 respuestas de 3 Pod(s)
1 sola conexión:   30 respuestas de 1 Pod(s)
```

`curl` con varias direcciones reutiliza la conexión, igual que hace tu aplicación. Las mismas treinta peticiones cargaron a un solo Pod.

**Ejemplo 2 · Con un Ingress delante**

Este ejemplo usa Traefik, el controlador que viene con k3s y k3d. Verás Ingress a fondo en el capítulo 10.

`servicios/reparto-ingress.yaml`

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: reparto
spec:
  rules:
    - host: reparto.localhost
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service: { name: reparto, port: { number: 8080 } }
```

```bash
kubectl apply -f reparto-ingress.yaml > /dev/null
sleep 5
echo "1 conexión, por Ingress: $(kubectl exec cliente -- sh -c 'curl -s -H "Host: reparto.localhost" $(for i in $(seq 30); do echo http://traefik.kube-system; done)' | bash pods.sh)"
```

```salida
1 conexión, por Ingress: 30 respuestas de 3 Pod(s)
```

La conexión del cliente sigue siendo una, pero termina en Traefik. Él abre las suyas hacia los Pods y reparte petición por petición.

**Ejemplo 3 · Afinidad: útil o trampa**

```bash
kubectl patch service reparto -p '{"spec":{"sessionAffinity":"ClientIP"}}' > /dev/null
sleep 3
echo "30 conexiones con afinidad: $(kubectl exec cliente -- sh -c 'for i in $(seq 30); do curl -s http://reparto:8080; done' | bash pods.sh)"
kubectl delete -f reparto-ingress.yaml -f reparto.yaml --now > /dev/null
```

```salida
30 conexiones con afinidad: 30 respuestas de 1 Pod(s)
```

Todas las peticiones de esa IP van a un Pod. Si tus usuarios llegan a través de un proxy, para el Service son **un solo cliente**. Es mejor guardar la sesión fuera, por ejemplo en Redis, y no necesitar afinidad.

#### Comprueba que funciona

1. Ejecuta el ejemplo 1. Con una conexión debe responder un solo Pod.
2. Ejecuta el ejemplo 2. Deben responder los tres.
3. **Rompe y comprueba · 3 min:** predice qué pasa al escalar. Aplica `reparto.yaml` otra vez, sube a 6 réplicas con `kubectl scale deployment reparto --replicas=6` y repite la prueba de una sola conexión. Sigue respondiendo **un** Pod: agregar réplicas no arregla este problema.

**Si no ves eso:** si el ejemplo 2 no responde, tu clúster no trae Traefik (kind y Docker Desktop no lo incluyen): instálalo como en el capítulo 10.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: k8s3-service
pregunta: Como los Pods cambian de IP, ¿qué objeto da una dirección ESTABLE para llegar a ellos?
texto: Service
pista: Una sola puerta ante Pods que van y vienen.
paso: Las IP de los Pods cambian al recrearse.
paso: Un Service da un nombre e IP estables y balancea entre los Pods vivos.
```

```practica
id: k8s3-dns
pregunta: Dentro del clúster, un Pod llama a un Service por...
opciones:
- Su IP numérica memorizada
- [x] Su nombre DNS (p. ej. http://pedidos)
- localhost
- La IP pública
pista: Kubernetes tiene DNS interno por nombre de Service.
paso: El Service tiene un nombre registrado en el DNS del clúster.
paso: Los Pods lo resuelven por ese nombre, no por IP.
```
