# Módulo 13: Seguridad II: Pod Security y NetworkPolicies

**Objetivo:** endurecer los Pods y la red del clúster: ejecutar contenedores **sin root** y sin privilegios con `securityContext`, hacer que el clúster **rechace** Pods inseguros con **Pod Security Admission**, y decidir **quién puede hablar con quién** con **NetworkPolicies** de entrada y de salida.

Necesitas un clúster local y `kubectl` (capítulo 0). Trabajas en `~/labs/kubernetes/aurora/seguridad`; todos los archivos están completos aquí. Cada salida es la que dio un clúster con Kubernetes 1.37.3 al ejecutar el ejemplo.

**Vienes de:** [Módulo 12: Seguridad I: ServiceAccounts y RBAC](/curso/kubernetes/12).

**Sigues con:** [Módulo 14: Escalado y ubicación: HPA, PDB, afinidad y taints](/curso/kubernetes/14).

## Aprende construyendo

### Tema 1: securityContext: contenedores sin root ni privilegios · Aplicación · 40 min

#### Explicación

Por defecto, muchos contenedores se ejecutan como **root** (usuario 0), pueden escribir en todo su sistema de archivos y conservan varias **capabilities** de Linux (permisos especiales del kernel, como cambiar dueños de archivos o abrir puertos bajos). Si alguien explota un fallo de la aplicación, hereda todo eso.

El bloque **`securityContext`** de un Pod o de un contenedor lo restringe:

| Campo | Qué hace |
|---|---|
| `runAsUser` / `runAsGroup` | Usuario y grupo con que corre el proceso |
| `runAsNonRoot: true` | Kubernetes se niega a arrancar el contenedor si fuera a correr como root |
| `readOnlyRootFilesystem: true` | El sistema de archivos de la imagen queda de solo lectura |
| `allowPrivilegeEscalation: false` | El proceso no puede ganar más privilegios (por ejemplo con `sudo` o binarios setuid) |
| `capabilities.drop: ["ALL"]` | Quita todas las capabilities |
| `seccompProfile.type: RuntimeDefault` | Bloquea llamadas al kernel peligrosas que una aplicación normal no usa |

Si la aplicación necesita escribir (archivos temporales, caché), se le da un volumen `emptyDir` solo para eso.

#### Ejemplos

```animacion
km13-contexto
```

![Captura real: el contenedor normal corre como root y escribe en /etc; el endurecido corre como el usuario 1000, no puede escribir en /etc, sí en /tmp, y no tiene capabilities](./figures/m13-tema1-terminal.png)

**Ejemplo 1 · Un contenedor sin restricciones**

```bash
mkdir -p ~/labs/kubernetes/aurora/seguridad && cd ~/labs/kubernetes/aurora/seguridad
kubectl run libre --image=alpine:3.25 --restart=Never --command -- sleep 3600 > /dev/null
kubectl wait --for=condition=Ready pod/libre --timeout=60s > /dev/null
kubectl exec libre -- id
kubectl exec libre -- sh -c 'touch /etc/intruso && echo "escribió en /etc"'
kubectl exec libre -- grep CapEff /proc/1/status
```

```salida
uid=0(root) gid=0(root) groups=0(root),1(bin),2(daemon),3(sys),4(adm),6(disk),10(wheel),11(floppy),20(dialout),26(tape),27(video)
escribió en /etc
CapEff:	00000000a80425fb
```

`CapEff` es la lista de capabilities activas en hexadecimal: `00000000a80425fb` son las que Docker y containerd dan por defecto.

**Ejemplo 2 · El mismo contenedor, endurecido**

`seguridad/endurecido.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: endurecido
spec:
  securityContext:                       # para todo el Pod
    runAsNonRoot: true
    runAsUser: 1000
    runAsGroup: 1000
    seccompProfile:
      type: RuntimeDefault
  containers:
    - name: app
      image: alpine:3.25
      command: ["sleep", "3600"]
      securityContext:                   # para este contenedor
        allowPrivilegeEscalation: false
        readOnlyRootFilesystem: true
        capabilities:
          drop: ["ALL"]
      volumeMounts:
        - name: tmp
          mountPath: /tmp                # el único lugar donde puede escribir
  volumes:
    - name: tmp
      emptyDir: {}
```

```bash
kubectl apply -f endurecido.yaml > /dev/null
kubectl wait --for=condition=Ready pod/endurecido --timeout=60s > /dev/null
kubectl exec endurecido -- id
kubectl exec endurecido -- sh -c 'touch /etc/intruso 2>&1; touch /tmp/cache && echo "escribió en /tmp"'
kubectl exec endurecido -- grep CapEff /proc/1/status
```

```salida
uid=1000 gid=1000 groups=1000
touch: /etc/intruso: Read-only file system
escribió en /tmp
CapEff:	0000000000000000
```

Sin root, sin escribir en la imagen y sin capabilities (`0000000000000000`).

**Ejemplo 3 · `runAsNonRoot` frena una imagen que corre como root**

`seguridad/sin-usuario.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: sin-usuario
spec:
  securityContext:
    runAsNonRoot: true          # exige no-root, pero no dice qué usuario usar
  containers:
    - name: app
      image: alpine:3.25        # la imagen corre como root por defecto
      command: ["sleep", "3600"]
```

```bash
kubectl apply -f sin-usuario.yaml > /dev/null
kubectl wait --for=jsonpath='{.status.containerStatuses[0].state.waiting.reason}'=CreateContainerConfigError pod/sin-usuario --timeout=60s > /dev/null
kubectl get pod sin-usuario -o jsonpath='{.status.containerStatuses[0].state.waiting.message}{"\n"}'
kubectl delete pod libre endurecido sin-usuario --grace-period=1 > /dev/null
```

```salida
container has runAsNonRoot and image will run as root (pod: "sin-usuario_default(2cc198fb-4b8c-4f6f-b722-03f35285d2ac)", container: app)
```

Kubernetes no adivina un usuario: o la imagen declara uno no-root (`USER 1000` en su Dockerfile), o se lo das con `runAsUser`.

#### Comprueba que funciona

1. En el Pod endurecido, ejecuta `kubectl exec endurecido -- ps` y confirma que el proceso es del usuario 1000.
2. Agrega `fsGroup: 1000` al `securityContext` del Pod y comprueba con `ls -ld /tmp` que el volumen queda del grupo 1000.
3. **Rompe y comprueba · 2 min:** predice qué pasa si quitas el volumen `/tmp` del Pod endurecido. Bórralo y vuelve a crearlo: `touch /tmp/cache` falla con `Read-only file system`. Muchas aplicaciones fallan así al endurecerlas; la solución es un `emptyDir` donde escriben.

**Si no ves eso:** si `id` sigue mostrando `uid=0`, revisa que `runAsUser` esté dentro de `securityContext`, con la sangría correcta.

---

### Tema 2: Pod Security Admission: que el clúster rechace lo inseguro · Experto · 40 min

#### Explicación

Escribir `securityContext` depende de la disciplina de cada equipo. **Pod Security Admission** (incluido en Kubernetes) lo vuelve obligatorio por namespace, con tres **niveles**:

| Nivel | Qué exige |
|---|---|
| `privileged` | Nada: todo permitido (para componentes del sistema) |
| `baseline` | Prohíbe lo claramente peligroso: contenedores privilegiados, red o PID del nodo, `hostPath`… |
| `restricted` | Lo anterior y además: no-root, sin escalada, `drop: ["ALL"]`, seccomp. Es lo recomendado para aplicaciones |

Y tres **modos**, que se ponen como etiquetas del namespace y se pueden combinar:

| Etiqueta | Efecto |
|---|---|
| `pod-security.kubernetes.io/enforce=<nivel>` | **Rechaza** los Pods que no cumplen |
| `pod-security.kubernetes.io/warn=<nivel>` | Los acepta, pero **avisa** a quien los crea |
| `pod-security.kubernetes.io/audit=<nivel>` | Los acepta y lo anota en el registro de auditoría |

La forma segura de adoptarlo: primero `warn=restricted` para ver qué falla, corregir, y luego `enforce=restricted`.

#### Ejemplos

```animacion
km13-psa
```

![Captura real: en el namespace tienda con enforce=restricted, un Pod sin securityContext es rechazado con la lista de fallos, y el Deployment endurecido de la web arranca](./figures/m13-tema2-terminal.png)

**Ejemplo 1 · Un namespace que exige `restricted`**

`seguridad/tienda.yaml`

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: tienda
  labels:
    pod-security.kubernetes.io/enforce: restricted
    pod-security.kubernetes.io/enforce-version: latest
```

```bash
cd ~/labs/kubernetes/aurora/seguridad
kubectl apply -f tienda.yaml
kubectl run prueba -n tienda --image=alpine:3.25 --restart=Never --command -- sleep 3600 2>&1 | fold -s -w 110
```

```salida
namespace/tienda created
Error from server (Forbidden): pods "prueba" is forbidden: violates PodSecurity "restricted:latest": 
allowPrivilegeEscalation != false (container "prueba" must set 
securityContext.allowPrivilegeEscalation=false), unrestricted capabilities (container "prueba" must set 
securityContext.capabilities.drop=["ALL"]), runAsNonRoot != true (pod or container "prueba" must set 
securityContext.runAsNonRoot=true), seccompProfile (pod or container "prueba" must set 
securityContext.seccompProfile.type to "RuntimeDefault" or "Localhost")
```

El mensaje dice exactamente qué le falta al Pod.

**Ejemplo 2 · Una web que cumple `restricted`**

`traefik/whoami` es un servidor web mínimo que responde con datos de la petición; con `--port 8080` escucha en un puerto alto, que no necesita privilegios.

`seguridad/web.yaml`

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  namespace: tienda
spec:
  replicas: 1
  selector:
    matchLabels: { app: web }
  template:
    metadata:
      labels: { app: web }
    spec:
      securityContext:
        runAsNonRoot: true
        runAsUser: 1000
        seccompProfile: { type: RuntimeDefault }
      containers:
        - name: web
          image: traefik/whoami:v1.12.0
          args: ["--port", "8080"]           # puerto alto: no necesita privilegios
          ports:
            - containerPort: 8080
          securityContext:
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
            capabilities: { drop: ["ALL"] }
---
apiVersion: v1
kind: Service
metadata:
  name: web
  namespace: tienda
spec:
  selector: { app: web }
  ports:
    - port: 80
      targetPort: 8080
```

```bash
kubectl apply -f web.yaml
kubectl rollout status deployment/web -n tienda --timeout=90s
```

```salida
deployment.apps/web created
service/web created
Waiting for deployment "web" rollout to finish: 0 of 1 updated replicas are available...
deployment "web" successfully rolled out
```

**Ejemplo 3 · Avisar antes de exigir**

```bash
kubectl create namespace pruebas > /dev/null
kubectl label namespace pruebas pod-security.kubernetes.io/enforce=baseline pod-security.kubernetes.io/warn=restricted > /dev/null
kubectl run normal -n pruebas --image=alpine:3.25 --restart=Never --command -- sleep 3600 2>&1 | fold -s -w 110
kubectl run privilegiado -n pruebas --image=alpine:3.25 --restart=Never --privileged --command -- sleep 3600 2>&1 | fold -s -w 110
kubectl label namespace pruebas pod-security.kubernetes.io/enforce=restricted --overwrite --dry-run=server 2>&1 | fold -s -w 110
```

```salida
Warning: would violate PodSecurity "restricted:latest": allowPrivilegeEscalation != false (container "normal" 
must set securityContext.allowPrivilegeEscalation=false), unrestricted capabilities (container "normal" must 
set securityContext.capabilities.drop=["ALL"]), runAsNonRoot != true (pod or container "normal" must set 
securityContext.runAsNonRoot=true), seccompProfile (pod or container "normal" must set 
securityContext.seccompProfile.type to "RuntimeDefault" or "Localhost")
pod/normal created
Error from server (Forbidden): pods "privilegiado" is forbidden: violates PodSecurity "baseline:latest": 
privileged (container "privilegiado" must not set securityContext.privileged=true)
Warning: existing pods in namespace "pruebas" violate the new PodSecurity enforce level "restricted:latest"
Warning: normal: allowPrivilegeEscalation != false, unrestricted capabilities, runAsNonRoot != true, 
seccompProfile
namespace/pruebas labeled (server dry run)
```

`baseline` acepta el Pod normal (con aviso de `restricted`) y rechaza el privilegiado. El `--dry-run=server` del final muestra qué Pods existentes no cumplirían `restricted`, sin cambiar nada.

#### Comprueba que funciona

1. Ejecuta `kubectl get namespace tienda --show-labels` y lee las etiquetas de seguridad.
2. Quita `readOnlyRootFilesystem` de la web y vuelve a aplicar: `restricted` no lo exige, así que se acepta. Restricted es el mínimo, no todo lo posible.
3. **Rompe y comprueba · 2 min:** predice qué pasa si un Deployment no cumple `enforce`. Quita `capabilities` de `web.yaml` y aplica: el Deployment **se crea** (con un aviso), pero sus Pods no. `kubectl describe replicaset -n tienda` muestra `FailedCreate` con el error `forbidden`. Revisa los eventos cuando un Deployment no tiene Pods.

**Si no ves eso:** si el Pod de prueba se crea en `tienda`, revisa que la etiqueta diga `enforce` (no `warn`) y que el namespace sea el correcto.

---

### Tema 3: NetworkPolicies de entrada: quién puede llamar a quién · Experto · 45 min

#### Explicación

Por defecto, **todo Pod puede hablar con todo Pod** del clúster, en cualquier namespace. Si un atacante entra en un Pod, puede llegar a la base de datos directamente.

Una **NetworkPolicy** selecciona Pods (por etiquetas) y dice qué tráfico aceptan:

- En cuanto **una** política de tipo `Ingress` selecciona un Pod, ese Pod **solo** acepta la entrada que alguna política permita. El resto se rechaza.
- Las reglas `from` permiten tráfico desde Pods (`podSelector`), desde namespaces (`namespaceSelector`) o desde rangos de IP (`ipBlock`), y `ports` limita los puertos.
- Las políticas **suman**: varias políticas sobre el mismo Pod se combinan.

El patrón recomendado es **denegar todo por defecto** en el namespace y abrir cada camino que se necesita.

Las NetworkPolicies las aplica el **plugin de red** (CNI) del clúster: k3s trae un controlador que las cumple; algunos plugins de red sencillos las ignoran sin avisar.

- **`from.podSelector`:** abre el camino solo a ciertos Pods.

#### Ejemplos

```animacion
km13-entrada
```

![Captura real: con la política de denegar todo, ni el frontend ni el intruso llegan a la web; al permitir la entrada desde rol=frontend en el puerto 8080, el frontend responde y el intruso sigue rechazado](./figures/m13-tema3-terminal.png)

**Ejemplo 1 · Dos clientes y una web abierta**

Los clientes también cumplen `restricted`, porque viven en `tienda`.

`seguridad/clientes.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: frontend
  namespace: tienda
  labels: { rol: frontend }
spec:
  terminationGracePeriodSeconds: 1
  securityContext: { runAsNonRoot: true, runAsUser: 1000, seccompProfile: { type: RuntimeDefault } }
  containers:
    - name: cliente
      image: alpine:3.25
      command: ["sleep", "3600"]
      securityContext: { allowPrivilegeEscalation: false, capabilities: { drop: ["ALL"] } }
---
apiVersion: v1
kind: Pod
metadata:
  name: intruso
  namespace: tienda
  labels: { rol: desconocido }
spec:
  terminationGracePeriodSeconds: 1
  securityContext: { runAsNonRoot: true, runAsUser: 1000, seccompProfile: { type: RuntimeDefault } }
  containers:
    - name: cliente
      image: alpine:3.25
      command: ["sleep", "3600"]
      securityContext: { allowPrivilegeEscalation: false, capabilities: { drop: ["ALL"] } }
```

```bash
cd ~/labs/kubernetes/aurora/seguridad
kubectl apply -f clientes.yaml > /dev/null
kubectl wait --for=condition=Ready pod/frontend pod/intruso -n tienda --timeout=60s > /dev/null
for p in frontend intruso; do echo "$p → $(kubectl exec -n tienda $p -- sh -c 'wget -qO- -T 3 http://web 2>&1 | head -n 1' | sed 's/ ([0-9.]*)//')"; done
```

```salida
frontend → Hostname: web-7d7cbc95b5-w5kzh
intruso → Hostname: web-7d7cbc95b5-w5kzh
```

Sin políticas, cualquiera llega.

**Ejemplo 2 · Denegar toda la entrada**

`seguridad/denegar-entrada.yaml`

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: denegar-entrada
  namespace: tienda
spec:
  podSelector: {}            # todos los Pods del namespace
  policyTypes: ["Ingress"]   # controla la entrada; sin reglas "ingress": nada entra
```

```bash
kubectl apply -f denegar-entrada.yaml
sleep 5
for p in frontend intruso; do echo "$p → $(kubectl exec -n tienda $p -- sh -c 'wget -qO- -T 3 http://web 2>&1 | head -n 1' | sed 's/ ([0-9.]*)//')"; done
```

```salida
networkpolicy.networking.k8s.io/denegar-entrada created
frontend → wget: can't connect to remote host: Connection refused
intruso → wget: can't connect to remote host: Connection refused
```

En este clúster el tráfico rechazado da `Connection refused` al instante; con otros plugins de red se pierde en silencio y da `download timed out`. En los dos casos, no pasa.

**Ejemplo 3 · Abrir un solo camino**

`seguridad/web-desde-frontend.yaml`

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: web-desde-frontend
  namespace: tienda
spec:
  podSelector:
    matchLabels: { app: web }          # protege a la web
  policyTypes: ["Ingress"]
  ingress:
    - from:
        - podSelector:
            matchLabels: { rol: frontend }   # solo el frontend…
      ports:
        - protocol: TCP
          port: 8080                         # …y solo a este puerto (el del contenedor, no el del Service)
```

```bash
kubectl apply -f web-desde-frontend.yaml
sleep 5
for p in frontend intruso; do echo "$p → $(kubectl exec -n tienda $p -- sh -c 'wget -qO- -T 3 http://web 2>&1 | head -n 1' | sed 's/ ([0-9.]*)//')"; done
```

```salida
networkpolicy.networking.k8s.io/web-desde-frontend created
frontend → Hostname: web-7d7cbc95b5-w5kzh
intruso → wget: can't connect to remote host: Connection refused
```

#### Comprueba que funciona

1. Cambia la etiqueta del intruso con `kubectl label pod intruso -n tienda rol=frontend --overwrite` y comprueba que ahora llega: la política mira etiquetas, no nombres.
2. Ejecuta `kubectl describe networkpolicy web-desde-frontend -n tienda` y lee la regla en lenguaje humano.
3. **Rompe y comprueba · 2 min:** predice qué pasa si en `ports` pones el puerto del Service (`80`) en vez del del contenedor (`8080`). Cámbialo y aplica: el frontend también queda rechazado. Las políticas actúan sobre el puerto real del Pod.

**Si no ves eso:** si después de la política de denegar todo sigue llegando, tu plugin de red no aplica NetworkPolicies (pasa con algunos clústeres de prueba); en k3s funciona sin configurar nada.

---

### Tema 4: Salida y namespaces: cerrar el resto del camino · Experto · 45 min

#### Explicación

La entrada protege a quien recibe; la **salida** (`Egress`) limita lo que un Pod comprometido puede contactar: la base de datos de otro equipo, la API de Kubernetes o un servidor de un atacante en internet.

Dos detalles que siempre se olvidan:

1. **El DNS también es salida.** Si cierras la salida, el Pod ni siquiera puede resolver nombres: hay que permitir el puerto 53 (UDP y TCP) hacia CoreDNS en `kube-system`.
2. **Entre namespaces** se usa `namespaceSelector`. Cada namespace tiene la etiqueta automática `kubernetes.io/metadata.name=<nombre>`, que sirve para elegirlo sin etiquetarlo a mano.

En un `from` o `to`, poner `namespaceSelector` y `podSelector` **en el mismo elemento** significa «estos Pods **de** esos namespaces» (Y); ponerlos en elementos separados (con dos guiones) significa «esos Pods **o** esos namespaces» (O). Un guion de más abre la puerta a todo un namespace.

#### Ejemplos

```animacion
km13-salida
```

![Captura real: el frontend con la salida cerrada no resuelve nombres; con DNS y la web permitidos llega a la web pero no a la API de Kubernetes, y el Pod de monitoreo de otro namespace entra por su política](./figures/m13-tema4-terminal.png)

**Ejemplo 1 · Cerrar la salida del frontend**

`seguridad/frontend-salida.yaml`

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: frontend-salida
  namespace: tienda
spec:
  podSelector:
    matchLabels: { rol: frontend }
  policyTypes: ["Egress"]      # sin reglas "egress": no sale nada
```

```bash
cd ~/labs/kubernetes/aurora/seguridad
kubectl apply -f frontend-salida.yaml
sleep 5
kubectl exec -n tienda frontend -- sh -c 'wget -qO- -T 3 http://web 2>&1 | head -n 1'
```

```salida
networkpolicy.networking.k8s.io/frontend-salida created
wget: bad address 'web'
```

`bad address 'web'`: el frontend ya no puede preguntar al DNS.

**Ejemplo 2 · Abrir el DNS y la web, nada más**

Reemplaza el archivo con esta versión:

`seguridad/frontend-salida.yaml`

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: frontend-salida
  namespace: tienda
spec:
  podSelector:
    matchLabels: { rol: frontend }
  policyTypes: ["Egress"]
  egress:
    - to:                                   # 1) DNS: CoreDNS en kube-system
        - namespaceSelector:
            matchLabels: { kubernetes.io/metadata.name: kube-system }
          podSelector:                      # mismo elemento: estos Pods DE ese namespace
            matchLabels: { k8s-app: kube-dns }
      ports:
        - { protocol: UDP, port: 53 }
        - { protocol: TCP, port: 53 }
    - to:                                   # 2) la web, en su puerto real
        - podSelector:
            matchLabels: { app: web }
      ports:
        - { protocol: TCP, port: 8080 }
```

```bash
kubectl apply -f frontend-salida.yaml
sleep 5
echo "web → $(kubectl exec -n tienda frontend -- sh -c 'wget -qO- -T 3 http://web 2>&1 | head -n 1' | sed 's/ ([0-9.]*)//')"
echo "API de Kubernetes → $(kubectl exec -n tienda frontend -- sh -c 'wget -qO- -T 3 https://kubernetes.default.svc 2>&1 | head -n 1' | sed 's/ ([0-9.]*)//')"
```

```salida
networkpolicy.networking.k8s.io/frontend-salida configured
web → Hostname: web-7d7cbc95b5-w5kzh
API de Kubernetes → wget: can't connect to remote host: Connection refused
```

El frontend llega a lo que necesita y a nada más.

**Ejemplo 3 · Dejar entrar a otro namespace**

`seguridad/monitoreo.yaml`

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: monitoreo
---
apiVersion: v1
kind: Pod
metadata:
  name: sonda
  namespace: monitoreo
spec:
  terminationGracePeriodSeconds: 1
  containers:
    - name: cliente
      image: alpine:3.25
      command: ["sleep", "3600"]
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: web-desde-monitoreo
  namespace: tienda                 # la política vive con el Pod que protege
spec:
  podSelector:
    matchLabels: { app: web }
  policyTypes: ["Ingress"]
  ingress:
    - from:
        - namespaceSelector:
            matchLabels: { kubernetes.io/metadata.name: monitoreo }
      ports:
        - { protocol: TCP, port: 8080 }
```

```bash
kubectl apply -f monitoreo.yaml > /dev/null
kubectl wait --for=condition=Ready pod/sonda -n monitoreo --timeout=60s > /dev/null
sleep 5
echo "monitoreo → $(kubectl exec -n monitoreo sonda -- sh -c 'wget -qO- -T 3 http://web.tienda 2>&1 | head -n 1' | sed 's/ ([0-9.]*)//')"
echo "intruso → $(kubectl exec -n tienda intruso -- sh -c 'wget -qO- -T 3 http://web 2>&1 | head -n 1' | sed 's/ ([0-9.]*)//')"
kubectl get networkpolicy -n tienda
kubectl delete namespace tienda pruebas monitoreo > /dev/null
```

```salida
monitoreo → Hostname: web-7d7cbc95b5-w5kzh
intruso → wget: can't connect to remote host: Connection refused
NAME                  POD-SELECTOR   AGE
denegar-entrada       <none>         41s
frontend-salida       rol=frontend   26s
web-desde-frontend    app=web        33s
web-desde-monitoreo   app=web        8s
```

Cuatro políticas pequeñas, cada una con un propósito claro: denegar todo, abrir la web al frontend, abrir la web a monitoreo y limitar la salida del frontend.

#### Comprueba que funciona

1. Agrega una política `denegar-salida` (`podSelector: {}`, `policyTypes: ["Egress"]`) y comprueba que la web sigue respondiendo al frontend: las respuestas a una conexión permitida siempre vuelven.
2. Desde el frontend, prueba `wget -T 3 http://web.monitoreo`: no existe, pero el DNS responde porque está permitido.
3. **Rompe y comprueba · 2 min:** predice qué pasa si en la regla de DNS separas `namespaceSelector` y `podSelector` con dos guiones. Hazlo: el frontend puede salir por el puerto 53 hacia **cualquier** Pod de `kube-system` **o** hacia cualquier Pod con la etiqueta `k8s-app: kube-dns` de **su propio** namespace. Sigue funcionando, pero abriste más de lo debido; revisa siempre con `kubectl describe networkpolicy`.

**Si no ves eso:** si el ejemplo 2 sigue con `bad address`, revisa que CoreDNS tenga la etiqueta `k8s-app=kube-dns` con `kubectl get pods -n kube-system --show-labels`.

**Para ir más allá:** [Pod Security Standards](https://kubernetes.io/docs/concepts/security/pod-security-standards/) · [Pod Security Admission](https://kubernetes.io/docs/concepts/security/pod-security-admission/) · [securityContext](https://kubernetes.io/docs/tasks/configure-pod-container/security-context/) · [NetworkPolicies](https://kubernetes.io/docs/concepts/services-networking/network-policies/)

### Tema 5: Service mesh con Linkerd · Experto · 60 min

#### Explicación

Un **service mesh** pone junto a cada contenedor un **proxy** que intercepta su tráfico. Sin tocar el código obtienes **cifrado mutuo (mTLS)** entre servicios, identidad de quién llama, reintentos y métricas.

**Linkerd** es ligero; Istio es más amplio y complejo. Cuesta memoria y una pieza más que operar: úsalo cuando necesites cifrado o métricas uniformes entre muchos servicios. La anotación `all-authenticated` rechaza a quien no esté dentro de la malla.

#### Ejemplos

```animacion
k8x-mesh
```

**Preparación** (usa tu clúster local del módulo 0 y Helm)

```bash
mkdir -p ~/labs/k8s/extra/mesh && cd ~/labs/k8s/extra/mesh
```

Linkerd necesita una autoridad certificadora propia (estas claves son de práctica: no las publiques):

```bash
openssl ecparam -name prime256v1 -genkey -noout -out ca.key
openssl req -x509 -new -key ca.key -out ca.crt -days 3650 -subj /CN=root.linkerd.cluster.local -addext basicConstraints=critical,CA:TRUE -addext keyUsage=critical,keyCertSign,cRLSign
openssl ecparam -name prime256v1 -genkey -noout -out issuer.key
openssl req -new -key issuer.key -subj /CN=identity.linkerd.cluster.local -out issuer.csr
printf 'basicConstraints=critical,CA:TRUE,pathlen:0\nkeyUsage=critical,keyCertSign,cRLSign\n' > ext
openssl x509 -req -in issuer.csr -CA ca.crt -CAkey ca.key -CAcreateserial -days 365 -extfile ext -out issuer.crt
helm repo add linkerd-edge https://helm.linkerd.io/edge
kubectl apply --server-side -f https://github.com/kubernetes-sigs/gateway-api/releases/download/v1.4.0/standard-install.yaml
helm install linkerd-crds linkerd-edge/linkerd-crds -n linkerd --create-namespace
helm install linkerd linkerd-edge/linkerd-control-plane -n linkerd --set-file identityTrustAnchorsPEM=ca.crt --set-file identity.issuer.tls.crtPEM=issuer.crt --set-file identity.issuer.tls.keyPEM=issuer.key --set proxyInit.runAsRoot=true --wait
```

`malla.yaml`

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: tienda
  annotations:
    linkerd.io/inject: enabled
    config.linkerd.io/default-inbound-policy: all-authenticated
---
apiVersion: apps/v1
kind: Deployment
metadata: { name: web, namespace: tienda }
spec:
  selector: { matchLabels: { app: web } }
  template:
    metadata: { labels: { app: web } }
    spec:
      containers: [{ name: nginx, image: "nginx:1.30-alpine", ports: [{ containerPort: 80 }] }]
---
apiVersion: v1
kind: Service
metadata: { name: web, namespace: tienda }
spec:
  selector: { app: web }
  ports: [{ port: 80 }]
---
apiVersion: apps/v1
kind: Deployment
metadata: { name: cliente, namespace: tienda }
spec:
  selector: { matchLabels: { app: cliente } }
  template:
    metadata: { labels: { app: cliente } }
    spec:
      containers: [{ name: sh, image: "alpine:3.25", command: ["sleep", "infinity"] }]
```

```bash
kubectl apply -f malla.yaml
kubectl -n tienda wait --for=condition=available deploy --all --timeout=180s
kubectl -n tienda get pods
kubectl -n tienda exec deploy/cliente -c sh -- wget -qO- http://web | grep title
kubectl -n tienda exec deploy/cliente -c sh -- wget -qO- localhost:4191/metrics | grep -m1 'tls="true"'
```

```salida
cliente-...   2/2     Running
web-...       2/2     Running
<title>Welcome to nginx!</title>
... tls="true" ...
```

Los Pods muestran `2/2`: tu contenedor y el proxy.

#### Comprueba que funciona

1. El cliente de la malla recibe la página y el intruso recibe `403`.
2. **Rompe y comprueba · 3 min:** desde un Pod sin proxy: `kubectl run intruso --image=alpine:3.25 --restart=Never -- sleep 600` y luego `kubectl exec intruso -- wget -qO- http://web.tienda`: `403 Forbidden`.

**Si no ves eso:** si los Pods salen `1/1`, se crearon antes de anotar el namespace: `kubectl -n tienda rollout restart deploy`.

## Autoevaluación del capítulo

```practica
id: k8s13-netpol
pregunta: Por defecto, los Pods de un clúster...
opciones:
- No pueden comunicarse
- [x] Pueden comunicarse todos con todos, hasta que una NetworkPolicy lo restrinja
- Solo hablan con internet
- Están cifrados
pista: Red abierta por defecto; se cierra con políticas.
paso: Sin políticas, cualquier Pod alcanza a cualquier otro.
paso: Una NetworkPolicy limita qué Pods pueden hablar con cuáles.
```

```practica
id: k8s13-podsecurity
pregunta: Pod Security sirve para...
opciones:
- Escalar Pods
- [x] Exigir que los Pods cumplan buenas prácticas (no root, sin privilegios) o rechazarlos
- Darles más CPU
- Balancear tráfico
pista: Impone estándares de seguridad a los Pods.
paso: Un Pod privilegiado o root es un riesgo.
paso: Pod Security aplica un estándar y bloquea los que no lo cumplen.
```
