# Módulo 19: Operators y CRDs: extender Kubernetes

**Objetivo:** crear un tipo de recurso propio (`Backup`) y programar el **operador** que lo hace realidad, con permisos mínimos.

**Vienes de:** [Módulo 18: GitOps con Argo CD](/curso/kubernetes/18).

**Sigues con:** [Módulo 20: Proyecto final: la Tienda Aurora en producción](/curso/kubernetes/20).

Necesitas un clúster local, `kubectl` (capítulo 0) y Python 3. Trabajas en `~/labs/kubernetes/aurora/operadores`. Las salidas son las de un clúster con Kubernetes 1.37.3 (k3s).

## Punto de partida

```bash
mkdir -p ~/labs/kubernetes/aurora/operadores && cd ~/labs/kubernetes/aurora/operadores
kubectl create namespace aurora-op
```

```salida
namespace/aurora-op created
```

## Aprende construyendo

### Tema 1: CRD: enseñar un tipo nuevo a la API · Experto · 40 min

#### Explicación

Kubernetes conoce `Pod`, `Deployment` o `Service`. No conoce «una copia de seguridad programada de la base de pedidos».

Un **CRD** (*CustomResourceDefinition*) registra ese tipo en la API. Desde entonces `kubectl` lo trata como a cualquier otro.

El CRD incluye un **esquema**: qué campos existen, cuáles son obligatorios y qué valores valen. La API **rechaza** lo que no cumple.

Un CRD **no hace nada**: solo guarda lo que deseas. De actuar se encarga el operador del tema 2.

#### Ejemplos

```animacion
km19-crd
```

**Ejemplo 1 · Registrar el tipo y probar el esquema**

`operadores/crd.yaml`

```yaml
apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: backups.aurora.io          # siempre <plural>.<grupo>
spec:
  group: aurora.io
  scope: Namespaced
  names: {kind: Backup, plural: backups, singular: backup, shortNames: [bk]}
  versions:
    - name: v1
      served: true                  # la API atiende esta versión
      storage: true                 # y así se guarda
      subresources:
        status: {}                  # el estado se escribe aparte del spec
      additionalPrinterColumns:
        - {name: Base, type: string, jsonPath: .spec.base}
        - {name: Horario, type: string, jsonPath: .spec.horario}
        - {name: Estado, type: string, jsonPath: .status.estado}
      schema:
        openAPIV3Schema:
          type: object
          required: [spec]
          properties:
            spec:
              type: object
              required: [base, horario]
              properties:
                base: {type: string, pattern: "^[a-z][a-z0-9-]*$"}
                horario: {type: string}
                conservar: {type: integer, minimum: 1, maximum: 30, default: 7}
            status:
              type: object
              properties:
                estado: {type: string}
                generacion: {type: integer}
```

`operadores/pedidos.yaml`

```yaml
apiVersion: aurora.io/v1
kind: Backup
metadata:
  name: pedidos
spec:
  base: pedidos
  horario: "0 2 * * *"       # todos los días a las 2:00
```

`operadores/malo.yaml`

```yaml
apiVersion: aurora.io/v1
kind: Backup
metadata:
  name: malo
spec:
  base: pedidos
  horario: "0 2 * * *"
  conservar: 90              # el esquema permite 30 como máximo
```

```bash
kubectl apply -f crd.yaml
kubectl wait --for=condition=Established crd/backups.aurora.io --timeout=60s
kubectl apply -n aurora-op -f pedidos.yaml
kubectl apply -n aurora-op -f malo.yaml 2>&1 | grep -o 'spec.conservar.*'
kubectl get bk -n aurora-op
echo "conservar: $(kubectl get bk pedidos -n aurora-op -o jsonpath='{.spec.conservar}')"
```

```salida
customresourcedefinition.apiextensions.k8s.io/backups.aurora.io created
customresourcedefinition.apiextensions.k8s.io/backups.aurora.io condition met
backup.aurora.io/pedidos created
spec.conservar: Invalid value: 90: spec.conservar in body should be less than or equal to 30
NAME      BASE      HORARIO     ESTADO
pedidos   pedidos   0 2 * * *
conservar: 7
```

La API rechazó `90` antes de guardarlo y puso `7` donde no dijiste nada. La columna `Estado` está vacía: **nadie ha hecho todavía la copia**.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 2 min:** cambia `base: pedidos` por `base: Pedidos` en `malo.yaml` y aplícalo. La API señala el `pattern`: no admite mayúsculas.

**Si no ves eso:** si dice `no matches for kind "Backup"`, el CRD aún no está listo; repite la línea `kubectl wait`.

### Tema 2: El operador: hacer real lo que se declaró · Experto · 60 min

#### Explicación

Un **operador** es un programa que repite un ciclo, el **bucle de reconciliación**:

1. Lee lo **deseado** (cada `Backup`).
2. Mira lo **real** (¿existe su tarea programada?).
3. Si difieren, **corrige**.

No reacciona a «órdenes», sino a diferencias. Por eso repara también lo que alguien borra a mano.

Aquí cada `Backup` se convierte en un **CronJob**. El operador escribe en `status` lo que consiguió.

`ownerReferences` marca al CronJob como **hijo** del `Backup`: si borras el padre, Kubernetes borra al hijo.

#### Ejemplos

```animacion
km19-operator
```

**Ejemplo 1 · Un operador sin librerías**

La API de Kubernetes es HTTP. Este programa la llama directamente para que veas todo lo que ocurre.

`operadores/operador.py`

<details>
<summary>Red de seguridad: ver código completo (70 líneas)</summary>

```python
# Convierte cada Backup en un CronJob y corrige cualquier diferencia
import json
import os
import ssl
import time
import urllib.error
import urllib.request

SA = "/var/run/secrets/kubernetes.io/serviceaccount"
DENTRO = os.path.exists(SA + "/token")  # ¿corre dentro del clúster?
API = "https://kubernetes.default.svc" if DENTRO else "http://127.0.0.1:8001"
NS = "aurora-op"
BACKUPS = f"/apis/aurora.io/v1/namespaces/{NS}/backups"
CRONJOBS = f"/apis/batch/v1/namespaces/{NS}/cronjobs"


def pedir(metodo, ruta, cuerpo=None, tipo="application/json"):
    cabeceras, contexto = {"Content-Type": tipo}, None
    if DENTRO:
        cabeceras["Authorization"] = "Bearer " + open(SA + "/token").read()
        contexto = ssl.create_default_context(cafile=SA + "/ca.crt")
    datos = json.dumps(cuerpo).encode() if cuerpo else None
    peticion = urllib.request.Request(API + ruta, datos, cabeceras, method=metodo)
    try:
        with urllib.request.urlopen(peticion, context=contexto) as respuesta:
            return json.load(respuesta)
    except urllib.error.HTTPError as error:
        if error.code == 404:
            return None
        raise


def deseado(backup):
    nombre, spec = backup["metadata"]["name"], backup["spec"]
    orden = f"echo 'copia de {spec['base']}, se conservan {spec['conservar']}'"
    return {
        "apiVersion": "batch/v1", "kind": "CronJob",
        "metadata": {"name": "copia-" + nombre, "ownerReferences": [{
            "apiVersion": "aurora.io/v1", "kind": "Backup", "name": nombre,
            "uid": backup["metadata"]["uid"], "controller": True}]},
        "spec": {"schedule": spec["horario"], "jobTemplate": {"spec": {"template": {"spec": {
            "restartPolicy": "Never", "containers": [{
                "name": "copia", "image": "busybox:1.37", "command": ["sh", "-c", orden]}]}}}}}}


def reconciliar(backup):
    nombre = backup["metadata"]["name"]
    quiero = deseado(backup)
    hay = pedir("GET", f"{CRONJOBS}/copia-{nombre}")
    orden = lambda c: c["spec"]["jobTemplate"]["spec"]["template"]["spec"]["containers"][0]["command"]
    if hay is None:
        pedir("POST", CRONJOBS, quiero)
        print("creado copia-" + nombre, flush=True)
    elif (hay["spec"]["schedule"], orden(hay)) != (quiero["spec"]["schedule"], orden(quiero)):
        pedir("PATCH", f"{CRONJOBS}/copia-{nombre}", {"spec": quiero["spec"]},
              "application/merge-patch+json")
        print("corregido copia-" + nombre, flush=True)
    estado = {"estado": "Programado", "generacion": backup["metadata"]["generation"]}
    if backup.get("status") != estado:
        pedir("PATCH", f"{BACKUPS}/{nombre}/status", {"status": estado},
              "application/merge-patch+json")


while True:
    try:
        for backup in pedir("GET", BACKUPS)["items"]:
            reconciliar(backup)
    except Exception as error:  # un fallo no detiene el bucle: se reintenta
        print("error:", error, flush=True)
    time.sleep(2)
```

</details>

`kubectl proxy` abre en tu equipo un acceso a la API con tu usuario. Así pruebas el operador antes de instalarlo.

```bash
kubectl proxy --port=8001 > proxy.log 2>&1 &
sleep 2
python3 operador.py > operador.log 2>&1 &
sleep 6
cat operador.log
kubectl get bk -n aurora-op
kubectl get cronjob -n aurora-op -o custom-columns=NOMBRE:.metadata.name,HORARIO:.spec.schedule,DUENO:.metadata.ownerReferences[0].kind
```

```salida
creado copia-pedidos
NAME      BASE      HORARIO     ESTADO
pedidos   pedidos   0 2 * * *   Programado
NOMBRE          HORARIO     DUENO
copia-pedidos   0 2 * * *   Backup
```

**Ejemplo 2 · Romperlo a mano y cambiar de idea**

```bash
kubectl delete cronjob copia-pedidos -n aurora-op
sleep 5
kubectl patch bk pedidos -n aurora-op --type merge -p '{"spec":{"horario":"30 3 * * *"}}'
sleep 5
cat operador.log
kubectl get cronjob copia-pedidos -n aurora-op -o jsonpath='{.spec.schedule}{"\n"}'
kubectl create job prueba --from=cronjob/copia-pedidos -n aurora-op
kubectl wait --for=condition=complete job/prueba -n aurora-op --timeout=90s
kubectl logs job/prueba -n aurora-op
```

```salida
cronjob.batch "copia-pedidos" deleted from aurora-op namespace
backup.aurora.io/pedidos patched
creado copia-pedidos
creado copia-pedidos
corregido copia-pedidos
30 3 * * *
job.batch/prueba created
job.batch/prueba condition met
copia de pedidos, se conservan 7
```

Nadie pidió reparar nada: el bucle vio que faltaba el CronJob y lo creó otra vez.

La copia es un `echo` para centrarnos en el operador. En producción ese contenedor ejecutaría `pg_dump`, como en el capítulo 20.

#### Comprueba que funciona

1. Ejecuta los dos ejemplos.
2. Explica por qué el operador compara antes de escribir: si escribiera siempre, generaría cambios sin parar y cargaría la API.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El operador: hacer real lo que se declaró», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `operador.log` muestra `error:`, comprueba que `kubectl proxy` sigue corriendo en el puerto 8001.

### Tema 3: Instalarlo en el clúster con permisos mínimos · Experto · 50 min

#### Explicación

Un operador de verdad corre **dentro** del clúster, como un Deployment. Si se cae, Kubernetes lo levanta.

Allí no usa tu usuario. Usa una **ServiceAccount** a la que le das con **RBAC** exactamente los verbos que necesita, solo en su namespace.

Fíjate en `backups/status`: escribir el estado es un permiso aparte. El operador no puede cambiar lo que tú pediste.

`ownerReferences` hace la limpieza: no hace falta permiso para borrar CronJobs.

#### Ejemplos

```animacion
km19-rbac
```

**Ejemplo 1 · Cuenta, permisos y Deployment**

`operadores/despliegue.yaml`

<details>
<summary>Red de seguridad: ver código completo (46 líneas)</summary>

```yaml
apiVersion: v1
kind: ServiceAccount
metadata: {name: operador}
---
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata: {name: operador}
rules:
  - apiGroups: [aurora.io]
    resources: [backups]
    verbs: [get, list]
  - apiGroups: [aurora.io]
    resources: [backups/status]
    verbs: [patch]
  - apiGroups: [batch]
    resources: [cronjobs]
    verbs: [get, create, patch]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata: {name: operador}
roleRef: {apiGroup: rbac.authorization.k8s.io, kind: Role, name: operador}
subjects:
  - {kind: ServiceAccount, name: operador}
---
apiVersion: apps/v1
kind: Deployment
metadata: {name: operador}
spec:
  replicas: 1                      # dos copias sin coordinar competirían
  selector: {matchLabels: {app: operador}}
  template:
    metadata: {labels: {app: operador}}
    spec:
      serviceAccountName: operador
      containers:
        - name: operador
          image: python:3.13-alpine
          command: [python, /app/operador.py]
          volumeMounts: [{name: codigo, mountPath: /app}]
          resources:
            requests: {cpu: 10m, memory: 32Mi}
            limits: {memory: 64Mi}
      volumes:
        - name: codigo
          configMap: {name: operador-codigo}
```

</details>

```bash
kill %1 %2 2>/dev/null; wait 2>/dev/null     # detiene el operador local y el proxy
kubectl create configmap operador-codigo --from-file=operador.py -n aurora-op
kubectl apply -n aurora-op -f despliegue.yaml
kubectl rollout status deployment/operador -n aurora-op --timeout=180s | tail -1
for permiso in "create cronjobs" "delete cronjobs" "create backups" "get secrets"; do
  echo "$permiso: $(kubectl auth can-i $permiso -n aurora-op --as=system:serviceaccount:aurora-op:operador)"
done
kubectl delete cronjob copia-pedidos -n aurora-op
sleep 6
kubectl logs deployment/operador -n aurora-op
```

```salida
configmap/operador-codigo created
serviceaccount/operador created
role.rbac.authorization.k8s.io/operador created
rolebinding.rbac.authorization.k8s.io/operador created
deployment.apps/operador created
deployment "operador" successfully rolled out
create cronjobs: yes
delete cronjobs: no
create backups: no
get secrets: no
cronjob.batch "copia-pedidos" deleted from aurora-op namespace
creado copia-pedidos
```

Ahora la reparación la hizo el operador del clúster, sin tu equipo.

**Ejemplo 2 · Borrar el padre y limpiar**

```bash
kubectl delete bk pedidos -n aurora-op
sleep 5
kubectl get cronjob -n aurora-op
kubectl delete namespace aurora-op
kubectl delete -f crd.yaml
```

```salida
backup.aurora.io "pedidos" deleted from aurora-op namespace
No resources found in aurora-op namespace.
namespace "aurora-op" deleted
customresourcedefinition.apiextensions.k8s.io "backups.aurora.io" deleted
```

Al borrar el `Backup`, su CronJob desapareció solo. Borrar un CRD borra **todos** sus objetos: en producción es una operación delicada.

Los operadores reales suelen escribirse con **Kubebuilder** u **Operator SDK**. Reciben avisos (*watch*) en lugar de preguntar cada dos segundos y eligen un líder si hay varias copias.

#### Comprueba que funciona

1. Ejecuta los dos ejemplos.
2. **Rompe y comprueba · 5 min:** antes de limpiar, quita `create` de los verbos de `cronjobs`, aplica el archivo y borra el CronJob. En `kubectl logs` aparece `error: HTTP Error 403: Forbidden` y no se repara.
3. Devuelve el permiso: el siguiente ciclo lo crea.

**Si no ves eso:** si el Pod no arranca, mira `kubectl describe pod -n aurora-op -l app=operador`.

## Autoevaluación del capítulo

```practica
id: km19-crd-rol
pregunta: ¿Un CRD por sí solo crea la copia de seguridad de un Backup? Responde sí o no.
texto: no
paso: El CRD registra el tipo y valida su esquema.
paso: Quien actúa es el operador.
solucion: Sin operador, el objeto queda guardado y nada ocurre.
```

```practica
id: km19-reconciliar
pregunta: Alguien borra a mano el CronJob. ¿Qué hace un operador bien escrito?
opciones:
- [x] Detecta la diferencia en el siguiente ciclo y lo crea otra vez
- Espera a que vuelvas a aplicar el Backup
- Borra el Backup para dejar todo igual
solucion: El bucle compara lo deseado con lo real, sin importar quién cambió qué.
paso: Lo deseado sigue declarado.
paso: Lo real ya no coincide, así que corrige.
```

## Qué sigue

En el [módulo 20](/curso/kubernetes/20) llevas la Tienda Aurora a producción.
