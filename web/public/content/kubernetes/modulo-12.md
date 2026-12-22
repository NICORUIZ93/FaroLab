# Módulo 12: Seguridad I: ServiceAccounts y RBAC

**Objetivo:** controlar **quién puede hacer qué** en el clúster: entender cómo se identifica una aplicación ante la API (**ServiceAccounts** y sus tokens), dar permisos mínimos con **Roles** y **RoleBindings**, reutilizar permisos con **ClusterRoles**, y auditar y endurecer los permisos con `kubectl auth can-i`, tokens de corta duración y sin montajes innecesarios.

Necesitas un clúster local y `kubectl` (capítulo 0). Trabajas en `~/labs/kubernetes/aurora/rbac`; todos los archivos están completos aquí. Cada salida es la que dio un clúster con Kubernetes 1.37.3 al ejecutar el ejemplo.

**Vienes de:** [Módulo 11: TLS automático con cert-manager](/curso/kubernetes/11).

**Sigues con:** [Módulo 13: Seguridad II: Pod Security y NetworkPolicies](/curso/kubernetes/13).

## Aprende construyendo

### Tema 1: Identidad: usuarios, ServiceAccounts y tokens · Intermedio · 40 min

#### Explicación

Cada petición a la API pasa por tres controles, en orden:

1. **Autenticación**: ¿quién eres? Por certificado de cliente, token o un proveedor de identidad (OIDC: el SSO de la empresa).
2. **Autorización**: ¿puedes hacer esto? En casi todos los clústeres la decide **RBAC** (*Role-Based Access Control*, temas 2 a 4).
3. **Control de admisión**: ¿el objeto cumple las reglas? (cuotas, LimitRange, Pod Security; capítulos 6 y 13).

Hay dos tipos de identidades:

- **Usuarios** (personas): Kubernetes **no** guarda usuarios. Los da por buenos si presentan un certificado firmado por la CA del clúster o un token de un proveedor confiable. Tu kubeconfig local usa un certificado de administrador.
- **ServiceAccounts** (aplicaciones): son objetos de Kubernetes, con namespace. Cada namespace tiene una llamada `default`, y todo Pod usa una (la `default` si no dice otra).

A cada Pod se le monta automáticamente un **token** de su ServiceAccount en `/var/run/secrets/kubernetes.io/serviceaccount/`, junto con la CA del clúster y su namespace. Es un token **proyectado**: tiene vencimiento (una hora, renovado solo por el kubelet) y está atado al Pod. Con él, la aplicación habla con la API en `https://kubernetes.default.svc`.

#### Ejemplos

```animacion
km12-identidad
```

![Captura real: kubectl auth whoami muestra el usuario administrador, el Pod tiene su token montado y la API le responde Forbidden al listar Pods](./figures/m12-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| ServiceAccount | Una identidad propia para cada aplicación | Todas las aplicaciones comparten identidad y permisos |
| Token proyectado | Credencial que vence y se renueva sola | Tokens eternos que, si se filtran, sirven para siempre |
| `kubernetes.default.svc` | La dirección de la API desde cualquier Pod | La aplicación no sabe dónde está la API |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Quién eres tú**

```bash
mkdir -p ~/labs/kubernetes/aurora/rbac && cd ~/labs/kubernetes/aurora/rbac
kubectl create namespace tienda > /dev/null
kubectl auth whoami -o jsonpath='{.status.userInfo.username} · grupos: {.status.userInfo.groups}{"\n"}'
kubectl get serviceaccounts -n tienda
```

```salida
system:admin · grupos: ["system:masters","system:authenticated"]
NAME      AGE
default   0s
```

Tu usuario pertenece a `system:masters`, el grupo de superadministradores: puede hacer todo. Por eso nunca se usa ese kubeconfig dentro de una aplicación.

**Ejemplo 2 · El token que recibe un Pod**

`curlimages/curl` es una imagen mínima con `curl`, para hablar con la API directamente por HTTPS.

```bash
kubectl run sonda -n tienda --image=curlimages/curl:8.24.0 --restart=Never --command -- sleep 3600 > /dev/null
kubectl wait --for=condition=Ready pod/sonda -n tienda --timeout=60s > /dev/null
kubectl exec -n tienda sonda -- ls /var/run/secrets/kubernetes.io/serviceaccount/
kubectl exec -n tienda sonda -- cat /var/run/secrets/kubernetes.io/serviceaccount/token | python3 -c "import sys, json, base64; p = sys.stdin.read().split('.')[1]; p += '=' * (-len(p) % 4); t = json.loads(base64.urlsafe_b64decode(p)); print('sub:', t['sub']); print('dura', (t['exp'] - t['iat']) // 60, 'minutos')"
```

```salida
ca.crt
namespace
token
sub: system:serviceaccount:tienda:default
dura 525600 minutos
```

El token es un **JWT**: tres partes separadas por puntos; la segunda, en base64, dice a quién pertenece (`sub`) y cuándo vence (`exp`). Lo decodificamos con Python en tu máquina. (En k3s y otros clústeres el token montado dura más de una hora, porque el kubelet lo renueva antes de que venza; el vencimiento real lo pone el clúster.)

**Ejemplo 3 · La aplicación habla con la API**

```bash
kubectl exec -n tienda sonda -- sh -c 'D=/var/run/secrets/kubernetes.io/serviceaccount; curl -s --cacert $D/ca.crt -H "Authorization: Bearer $(cat $D/token)" https://kubernetes.default.svc/api/v1/namespaces/tienda/pods' | grep -E '"(reason|message)"' | sed -E 's/^ +//'
```

```salida
"message": "pods is forbidden: User \"system:serviceaccount:tienda:default\" cannot list resource \"pods\" in API group \"\" in the namespace \"tienda\"",
"reason": "Forbidden",
```

La API **autenticó** al Pod (sabe que es `system:serviceaccount:tienda:default`), pero no lo **autorizó**: la ServiceAccount `default` no tiene permisos. Así debe ser: permisos solo cuando se necesitan y solo los necesarios.

#### Comprueba que funciona

1. Ejecuta `kubectl get pod sonda -n tienda -o jsonpath='{.spec.serviceAccountName}'`: aunque no lo escribiste, el Pod usa `default`.
2. Compara `exp` con la hora actual (`date +%s`): el token vence solo, y el kubelet lo cambia por uno nuevo antes.
3. **Rompe y comprueba · 2 min:** predice qué pasa si un Pod usa una ServiceAccount que no existe. Crea un Pod con `serviceAccountName: no-existe`: la API lo rechaza (`serviceaccount "no-existe" not found`). La identidad se crea antes que el Pod.

**Si no ves eso:** si `curl` dice `Could not resolve host`, el DNS del Pod no funciona; prueba `https://$KUBERNETES_SERVICE_HOST` (variable que Kubernetes pone en todos los Pods).

---

### Tema 2: Role y RoleBinding: permisos mínimos en un namespace · Intermedio · 45 min

#### Explicación

RBAC tiene cuatro objetos:

| Objeto | Alcance | Qué es |
|---|---|---|
| **Role** | Un namespace | Una lista de **reglas**: qué verbos sobre qué recursos |
| **ClusterRole** | Todo el clúster | Lo mismo, para recursos del clúster o para reutilizar en varios namespaces |
| **RoleBinding** | Un namespace | Da un Role (o ClusterRole) a **sujetos**: usuarios, grupos o ServiceAccounts |
| **ClusterRoleBinding** | Todo el clúster | Da un ClusterRole en **todos** los namespaces |

Una regla dice `apiGroups` (el grupo de la API: `""` para el grupo básico de Pods y Services, `apps` para Deployments…), `resources` (`pods`, `pods/log`, `deployments`…) y `verbs` (`get`, `list`, `watch`, `create`, `update`, `patch`, `delete`).

RBAC solo **suma** permisos: no hay reglas de «denegar». Todo lo que no está permitido está prohibido.

`kubectl auth can-i <verbo> <recurso> --as=<identidad>` pregunta a la API si una identidad puede hacer algo, sin hacerlo: es la herramienta para comprobar permisos.

#### Ejemplos

```animacion
km12-role
```

![Captura real: la ServiceAccount monitor puede listar Pods pero no borrarlos, y el Pod que la usa lista los Pods de la tienda por la API](./figures/m12-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `apiGroups` | Distingue recursos con el mismo nombre en grupos distintos | La regla no coincide y el permiso no se da |
| `pods/log` | Leer registros es un subrecurso aparte | `kubectl logs` falla aunque puedas listar Pods |
| `RoleBinding.subjects` | A quién se da el Role | El Role existe pero nadie lo tiene |
| `auth can-i --as` | Comprobar permisos sin arriesgar nada | Se descubre el permiso que falta en producción |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Una identidad con permisos de solo lectura**

`rbac/monitor.yaml`

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: monitor
  namespace: tienda
---
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: lector-de-pods
  namespace: tienda
rules:
  - apiGroups: [""]                      # grupo básico: pods, services, configmaps…
    resources: ["pods", "pods/log"]      # pods/log: el subrecurso de los registros
    verbs: ["get", "list", "watch"]      # solo lectura
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: monitor-lee-pods
  namespace: tienda
subjects:
  - kind: ServiceAccount
    name: monitor
    namespace: tienda
roleRef:
  kind: Role
  name: lector-de-pods
  apiGroup: rbac.authorization.k8s.io
```

```bash
cd ~/labs/kubernetes/aurora/rbac
kubectl apply -f monitor.yaml
quien=system:serviceaccount:tienda:monitor
for accion in "list pods" "get pods/log" "delete pods" "list secrets" "list deployments.apps"; do echo "$accion → $(kubectl auth can-i $accion -n tienda --as=$quien)"; done
```

```salida
serviceaccount/monitor created
role.rbac.authorization.k8s.io/lector-de-pods created
rolebinding.rbac.authorization.k8s.io/monitor-lee-pods created
list pods → yes
get pods/log → yes
delete pods → no
list secrets → no
list deployments.apps → no
```

**Ejemplo 2 · Solo en su namespace**

```bash
echo "list pods en tienda → $(kubectl auth can-i list pods -n tienda --as=$quien)"
echo "list pods en default → $(kubectl auth can-i list pods -n default --as=$quien)"
```

```salida
list pods en tienda → yes
list pods en default → no
```

Un Role y su RoleBinding valen **solo** en su namespace.

**Ejemplo 3 · Un Pod con esa identidad**

`rbac/sonda-monitor.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: sonda-monitor
  namespace: tienda
spec:
  serviceAccountName: monitor      # la identidad del Pod
  containers:
    - name: curl
      image: curlimages/curl:8.24.0
      command: ["sleep", "3600"]
```

```bash
kubectl apply -f sonda-monitor.yaml > /dev/null
kubectl wait --for=condition=Ready pod/sonda-monitor -n tienda --timeout=60s > /dev/null
kubectl exec -n tienda sonda-monitor -- sh -c 'D=/var/run/secrets/kubernetes.io/serviceaccount; curl -s --cacert $D/ca.crt -H "Authorization: Bearer $(cat $D/token)" https://kubernetes.default.svc/api/v1/namespaces/tienda/pods' | grep -o '"name": "sonda[^"]*"' | sort -u
kubectl exec -n tienda sonda-monitor -- sh -c 'D=/var/run/secrets/kubernetes.io/serviceaccount; curl -s -X DELETE --cacert $D/ca.crt -H "Authorization: Bearer $(cat $D/token)" https://kubernetes.default.svc/api/v1/namespaces/tienda/pods/sonda' | grep '"reason"' | sed -E 's/^ +//'
```

```salida
"name": "sonda"
"name": "sonda-monitor"
"reason": "Forbidden",
```

Puede listar los Pods de la tienda; borrar uno, no.

#### Comprueba que funciona

1. Agrega `services` a los recursos del Role y comprueba con `auth can-i list services` que ahora puede.
2. Usa `kubectl auth can-i --list -n tienda --as=$quien` para ver todo lo que puede hacer `monitor`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si escribes el grupo equivocado. Cambia la regla a `apiGroups: ["apps"]` con `resources: ["pods"]`: `auth can-i list pods` responde `no`, porque los Pods están en el grupo básico `""`, no en `apps`. `kubectl api-resources` muestra el grupo de cada recurso.

**Si no ves eso:** si todo responde `yes`, revisa que estés usando `--as=$quien`; sin él, preguntas por tu propio usuario administrador.

---

### Tema 3: ClusterRoles: reutilizar y dar permisos de clúster · Experto · 40 min

#### Explicación

Un **ClusterRole** sirve para dos cosas:

1. **Recursos del clúster** (sin namespace): nodos, namespaces, PersistentVolumes, StorageClasses. Solo se pueden dar con un ClusterRole y un **ClusterRoleBinding**.
2. **Reutilizar** un conjunto de permisos en varios namespaces: un ClusterRole enlazado con un **RoleBinding** da esos permisos **solo en el namespace del RoleBinding**. Defines «lector» una vez y lo asignas equipo por equipo.

Kubernetes trae ClusterRoles listos para usuarios, pensados para usarse así:

| ClusterRole | Permite |
|---|---|
| `view` | Leer casi todo en un namespace (no Secrets) |
| `edit` | Crear y cambiar casi todo (no Roles ni RoleBindings) |
| `admin` | Todo en el namespace, incluidos sus Roles |
| `cluster-admin` | Todo en todo el clúster |

Asignar `cluster-admin` a una aplicación es el error de seguridad más común (y más grave) en Kubernetes.

#### Ejemplos

```animacion
km12-clusterrole
```

![Captura real: el equipo de pagos puede crear Deployments en su namespace y no en la tienda, la ServiceAccount de inventario lee nodos, y Laura con view no puede leer Secrets](./figures/m12-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| ClusterRole + RoleBinding | Permisos reutilizables, limitados a un namespace | Un Role copiado en cada namespace |
| ClusterRole + ClusterRoleBinding | Permisos sobre recursos del clúster | No hay forma de leer nodos o namespaces |
| `view` sin Secrets | Leer sin exponer contraseñas | Un «solo lectura» que lee todas las contraseñas |

Más ejemplos, de a un escalón:

**Ejemplo 1 · `edit` para un equipo, solo en su namespace**

`rbac/equipo-pagos.yaml`

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: pagos
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: equipo-pagos-edita
  namespace: pagos                   # el permiso vale solo aquí
subjects:
  - kind: Group
    name: equipo-pagos               # el grupo que envía el proveedor de identidad (OIDC)
    apiGroup: rbac.authorization.k8s.io
roleRef:
  kind: ClusterRole                  # un ClusterRole reutilizado…
  name: edit                         # …el "edit" que trae Kubernetes
  apiGroup: rbac.authorization.k8s.io
```

```bash
cd ~/labs/kubernetes/aurora/rbac
kubectl apply -f equipo-pagos.yaml > /dev/null
pagos="--as=ana --as-group=equipo-pagos"
echo "crear deployments en pagos → $(kubectl auth can-i create deployments -n pagos $pagos)"
echo "crear deployments en tienda → $(kubectl auth can-i create deployments -n tienda $pagos)"
echo "crear rolebindings en pagos → $(kubectl auth can-i create rolebindings -n pagos $pagos)"
```

```salida
crear deployments en pagos → yes
crear deployments en tienda → no
crear rolebindings en pagos → no
```

`--as-group` simula que Ana llega con el grupo `equipo-pagos`, como lo haría con el SSO de la empresa. `edit` no deja crear RoleBindings: un equipo no puede darse más permisos a sí mismo.

**Ejemplo 2 · Recursos del clúster**

`rbac/inventario.yaml`

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: inventario
  namespace: tienda
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: lector-de-nodos
rules:
  - apiGroups: [""]
    resources: ["nodes"]               # recurso del clúster: no tiene namespace
    verbs: ["get", "list"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: inventario-lee-nodos
subjects:
  - kind: ServiceAccount
    name: inventario
    namespace: tienda
roleRef:
  kind: ClusterRole
  name: lector-de-nodos
  apiGroup: rbac.authorization.k8s.io
```

```bash
kubectl apply -f inventario.yaml > /dev/null
inv=system:serviceaccount:tienda:inventario
echo "list nodes → $(kubectl auth can-i list nodes --as=$inv 2>/dev/null)"
echo "delete nodes → $(kubectl auth can-i delete nodes --as=$inv 2>/dev/null)"
echo "list pods en tienda → $(kubectl auth can-i list pods -n tienda --as=$inv)"
```

```salida
list nodes → yes
delete nodes → no
list pods en tienda → no
```

**Ejemplo 3 · `view` no lee Secrets**

```bash
kubectl create rolebinding auditora-ve-tienda -n tienda --clusterrole=view --user=laura > /dev/null
echo "list pods → $(kubectl auth can-i list pods -n tienda --as=laura)"
echo "list configmaps → $(kubectl auth can-i list configmaps -n tienda --as=laura)"
echo "get secrets → $(kubectl auth can-i get secrets -n tienda --as=laura)"
```

```salida
list pods → yes
list configmaps → yes
get secrets → no
```

`kubectl create rolebinding` es la forma corta de crear un RoleBinding sin escribir YAML.

#### Comprueba que funciona

1. Ejecuta `kubectl describe clusterrole view | head -n 30` y lee sus reglas.
2. Da a Laura `edit` en lugar de `view` y comprueba que ahora sí puede leer Secrets.
3. **Rompe y comprueba · 2 min:** predice qué pasa si das un ClusterRole con un **ClusterRoleBinding** a alguien que solo debía tener acceso a un namespace. Crea `kubectl create clusterrolebinding error --clusterrole=edit --user=pedro` y pregunta `auth can-i delete pods -n kube-system --as=pedro`: `yes`. Pedro puede borrar el sistema del clúster. Borra ese ClusterRoleBinding de inmediato.

**Si no ves eso:** si `auth can-i` responde `no` donde esperabas `yes`, revisa `roleRef.kind`: un RoleBinding a un `Role` busca el Role en su namespace; a un `ClusterRole`, en el clúster.

---

### Tema 4: Mínimo privilegio en la práctica · Experto · 40 min

#### Explicación

Las reglas que separan un clúster seguro de uno vulnerable:

1. **Una ServiceAccount por aplicación**, nunca `default` con permisos.
2. **Sin token si no hace falta**: la mayoría de las aplicaciones nunca hablan con la API de Kubernetes. Con **`automountServiceAccountToken: false`** (en la ServiceAccount o en el Pod) no se monta el token, y si alguien compromete el contenedor no tiene credencial que robar.
3. **Permisos lo más estrechos posible**: con `resourceNames`, una regla se limita a objetos concretos (por ejemplo, leer **un** ConfigMap y no todos).
4. **Verbos peligrosos**: `get`/`list` sobre `secrets` (lee todas las contraseñas), `create` sobre `pods` (puede montar cualquier Secret o ServiceAccount en un Pod nuevo), `escalate`, `bind` e `impersonate` (permiten darse más permisos). Revísalos con lupa.
5. **Tokens de corta duración** para personas y procesos externos: `kubectl create token <sa> --duration=10m` emite uno que vence solo; nunca uses los viejos Secrets de token sin vencimiento.

#### Ejemplos

```animacion
km12-minimo
```

![Captura real: el Pod web no tiene token montado, catalogo puede leer el ConfigMap tienda-config y no otro, y el token creado dura 10 minutos](./figures/m12-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `automountServiceAccountToken: false` | Sin credencial que robar en el contenedor | Un contenedor comprometido tiene acceso a la API |
| `resourceNames` | Permiso sobre objetos concretos | Leer un ConfigMap da acceso a todos |
| `kubectl create token --duration` | Credenciales que vencen solas | Tokens filtrados que sirven para siempre |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Sin token montado**

`rbac/web.yaml`

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: web
  namespace: tienda
automountServiceAccountToken: false     # la web no habla con la API de Kubernetes
---
apiVersion: v1
kind: Pod
metadata:
  name: web
  namespace: tienda
spec:
  serviceAccountName: web
  containers:
    - name: web
      image: curlimages/curl:8.24.0
      command: ["sleep", "3600"]
```

```bash
cd ~/labs/kubernetes/aurora/rbac
kubectl apply -f web.yaml > /dev/null
kubectl wait --for=condition=Ready pod/web -n tienda --timeout=60s > /dev/null
kubectl exec -n tienda web -- sh -c 'ls /var/run/secrets/kubernetes.io/serviceaccount/ 2>&1; true'
```

```salida
ls: /var/run/secrets/kubernetes.io/serviceaccount/: No such file or directory
```

**Ejemplo 2 · Un permiso sobre un objeto concreto**

`rbac/config-precisa.yaml`

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: catalogo
  namespace: tienda
---
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: lee-su-config
  namespace: tienda
rules:
  - apiGroups: [""]
    resources: ["configmaps"]
    resourceNames: ["tienda-config"]    # solo este ConfigMap
    verbs: ["get"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: catalogo-lee-su-config
  namespace: tienda
subjects:
  - kind: ServiceAccount
    name: catalogo
    namespace: tienda
roleRef:
  kind: Role
  name: lee-su-config
  apiGroup: rbac.authorization.k8s.io
```

```bash
kubectl apply -f config-precisa.yaml > /dev/null
cat=system:serviceaccount:tienda:catalogo
echo "get configmap/tienda-config → $(kubectl auth can-i get configmap/tienda-config -n tienda --as=$cat)"
echo "get configmap/pagos-config → $(kubectl auth can-i get configmap/pagos-config -n tienda --as=$cat)"
echo "list configmaps → $(kubectl auth can-i list configmaps -n tienda --as=$cat)"
```

```salida
get configmap/tienda-config → yes
get configmap/pagos-config → no
list configmaps → no
```

`list` no admite `resourceNames` (listar es ver todos), por eso no se concede.

**Ejemplo 3 · Un token que vence**

```bash
token=$(kubectl create token monitor -n tienda --duration=10m)
echo "$token" | python3 -c "import sys, json, base64; p = sys.stdin.read().split('.')[1]; p += '=' * (-len(p) % 4); t = json.loads(base64.urlsafe_b64decode(p)); print('dura', (t['exp'] - t['iat']) // 60, 'minutos')"
servidor=$(kubectl config view --minify -o jsonpath='{.clusters[0].cluster.server}')
KUBECONFIG=/dev/null kubectl --server="$servidor" --token="$token" --insecure-skip-tls-verify auth whoami -o jsonpath='{.status.userInfo.username}{"\n"}'
KUBECONFIG=/dev/null kubectl --server="$servidor" --token="$token" --insecure-skip-tls-verify get pods -n tienda -o name | sort
KUBECONFIG=/dev/null kubectl --server="$servidor" --token="$token" --insecure-skip-tls-verify get secrets -n tienda 2>&1 | sed 's/ in API group.*//'
kubectl delete namespace tienda pagos > /dev/null; kubectl delete -f inventario.yaml > /dev/null 2>&1; true
```

```salida
dura 10 minutos
system:serviceaccount:tienda:monitor
pod/sonda
pod/sonda-monitor
pod/web
Error from server (Forbidden): secrets is forbidden: User "system:serviceaccount:tienda:monitor" cannot list resource "secrets"
```

`KUBECONFIG=/dev/null` hace que `kubectl` no use tu kubeconfig de administrador: solo el token. Con ese token, cualquiera puede hacer lo que permite `monitor` (listar Pods de la tienda, no leer Secrets), pero solo durante 10 minutos. (`--insecure-skip-tls-verify` es solo para este laboratorio; con un kubeconfig real se usa la CA del clúster.) Es la forma correcta de dar acceso temporal a un proceso de CI o a una persona.

#### Comprueba que funciona

1. Ejecuta `kubectl auth can-i --list -n tienda --as=system:serviceaccount:tienda:default` y confirma que la ServiceAccount `default` no puede casi nada.
2. Busca en tu clúster quién tiene `cluster-admin`: `kubectl get clusterrolebindings -o wide | grep cluster-admin`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si alguien con permiso de crear Pods quiere leer un Secret que no puede leer. Dale a una ServiceAccount `create pods` en `tienda` (sin `get secrets`) y comprueba con `auth can-i get secrets` que responde `no`. Luego piensa: ese Pod nuevo podría **montar** el Secret como volumen y leerlo. Por eso `create pods` es un permiso sensible.

**Si no ves eso:** si el ejemplo 3 no muestra Pods, revisa que `monitor` siga teniendo su Role del tema 2 y que el namespace `tienda` exista.

**Para ir más allá:** [RBAC](https://kubernetes.io/docs/reference/access-authn-authz/rbac/) · [ServiceAccounts](https://kubernetes.io/docs/concepts/security/service-accounts/) · [Buenas prácticas de RBAC](https://kubernetes.io/docs/concepts/security/rbac-good-practices/) · [Autenticación](https://kubernetes.io/docs/reference/access-authn-authz/authentication/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: k8s12-rbac
pregunta: RBAC en Kubernetes controla...
opciones:
- La memoria de los Pods
- [x] Quién (usuarios/ServiceAccounts) puede hacer qué sobre qué recursos de la API
- El tráfico de red
- El almacenamiento
pista: Role-Based Access Control: permisos por rol.
paso: No todos deben poder borrar o leer todo en el clúster.
paso: RBAC asigna a cada identidad roles con permisos concretos.
```

```practica
id: k8s12-sa
pregunta: ¿Qué identidad usa un Pod para hablar con la API de Kubernetes?
texto: ServiceAccount
pista: Una "cuenta de servicio", no un usuario humano.
paso: Un Pod que llama a la API necesita identificarse.
paso: Lo hace con una ServiceAccount, a la que RBAC asigna permisos.
```
