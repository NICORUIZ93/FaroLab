# Módulo 7: Almacenamiento: volúmenes, PersistentVolumes, PVC y StorageClass

**Objetivo:** guardar datos que **sobreviven** a los Pods: distinguir volúmenes efímeros de persistentes, pedir disco con un **PersistentVolumeClaim** (PVC) y dejar que una **StorageClass** lo cree solo, entender el ciclo de vida de un **PersistentVolume** (PV), sus modos de acceso y su política de recuperación, y usar disco persistente en un Deployment sin caer en las trampas típicas.

Necesitas un clúster local y `kubectl` (capítulo 0). Trabajas en `~/labs/kubernetes/aurora/datos`; todos los archivos están completos aquí. Cada salida es la que dio un clúster con Kubernetes 1.37.3 (k3s) al ejecutar el ejemplo; el nombre de la StorageClass por defecto cambia según tu clúster.

**Vienes de:** [Módulo 6: Namespaces, etiquetas, cuotas y límites: ordenar un clúster compartido](/curso/kubernetes/6).

**Sigues con:** [Módulo 8: StatefulSets: identidad estable, disco por Pod y PostgreSQL](/curso/kubernetes/8).

## Aprende construyendo

### Tema 1: Volúmenes efímeros: lo que muere con el Pod · Básico · 35 min

#### Explicación

El sistema de archivos de un contenedor es **efímero**: si el contenedor se reinicia, lo que escribió se pierde. Un **volumen** es una carpeta que el Pod monta en sus contenedores; según su tipo, vive más o menos:

| Tipo | Vive | Uso |
|---|---|---|
| Sistema de archivos del contenedor | Lo que vive el **contenedor** | Nada que importe |
| `emptyDir` | Lo que vive el **Pod** (sobrevive a reinicios del contenedor) | Caché, archivos temporales, compartir entre contenedores (capítulo 1) |
| `configMap`, `secret` | Lo que vive el objeto | Configuración (capítulo 4) |
| `hostPath` | Lo que vive el **nodo** | Herramientas del sistema; **evítalo** en aplicaciones: ata el Pod a un nodo y es un riesgo de seguridad |
| `persistentVolumeClaim` | **Independiente** del Pod | Datos de verdad: bases de datos, archivos subidos (temas 2 a 4) |

`emptyDir` con `medium: Memory` vive en RAM (`tmpfs`): rápido, pero cuenta contra el límite de memoria del contenedor.

#### Ejemplos

```animacion
km07-efimeros
```

![Captura real: el archivo escrito en emptyDir sobrevive al reinicio del contenedor pero desaparece al borrar el Pod, mientras el escrito en el sistema de archivos del contenedor se pierde con el reinicio](./figures/m07-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `emptyDir` | Datos que sobreviven a un reinicio del contenedor | Cada reinicio empieza de cero |
| `medium: Memory` | Carpeta en RAM, muy rápida | Archivos temporales en disco más lentos |
| PVC | Datos que sobreviven al Pod | Borrar o mover el Pod borra los datos |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Dos lugares para escribir**

`datos/efimero.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: aurora-efimero
spec:
  volumes:
    - name: cache
      emptyDir: {}            # vive lo que vive el Pod
  containers:
    - name: app
      image: alpine:3.25
      # corre hasta que aparezca /tmp/salir (así podemos provocar un reinicio del contenedor)
      command: ["sh", "-c", "while [ ! -f /tmp/salir ]; do sleep 1; done"]
      volumeMounts:
        - name: cache
          mountPath: /cache
```

```bash
mkdir -p ~/labs/kubernetes/aurora/datos && cd ~/labs/kubernetes/aurora/datos
kubectl apply -f efimero.yaml > /dev/null
kubectl wait --for=condition=Ready pod/aurora-efimero --timeout=60s > /dev/null
kubectl exec aurora-efimero -- sh -c 'echo pedido-1 > /cache/pedido.txt; echo pedido-1 > /tmp/pedido.txt'
kubectl exec aurora-efimero -- sh -c 'ls /cache /tmp'
```

```salida
/cache:
pedido.txt

/tmp:
pedido.txt
```

**Ejemplo 2 · El contenedor se reinicia**

Creamos `/tmp/salir`: el proceso principal termina y el kubelet reinicia el contenedor dentro del **mismo** Pod.

```bash
kubectl exec aurora-efimero -- touch /tmp/salir
kubectl wait --for=jsonpath='{.status.containerStatuses[0].restartCount}'=1 pod/aurora-efimero --timeout=60s > /dev/null
kubectl wait --for=condition=Ready pod/aurora-efimero --timeout=60s > /dev/null
kubectl exec aurora-efimero -- sh -c 'cat /cache/pedido.txt; cat /tmp/pedido.txt 2>&1; true'
```

```salida
pedido-1
cat: can't open '/tmp/pedido.txt': No such file or directory
```

Lo del `emptyDir` sobrevivió al reinicio; lo de `/tmp` (sistema de archivos del contenedor) se perdió.

**Ejemplo 3 · El Pod se borra**

```bash
kubectl delete pod aurora-efimero --now > /dev/null
kubectl apply -f efimero.yaml > /dev/null
kubectl wait --for=condition=Ready pod/aurora-efimero --timeout=60s > /dev/null
kubectl exec aurora-efimero -- sh -c 'ls -A /cache | wc -l' | awk '{print "archivos en /cache: " $1}'
kubectl delete pod aurora-efimero --now > /dev/null
```

```salida
archivos en /cache: 0
```

Pod nuevo, `emptyDir` nuevo y vacío. Para que los datos sobrevivan al Pod hace falta un PVC.

#### Comprueba que funciona

1. Agrega `medium: Memory` al `emptyDir` y comprueba con `kubectl exec aurora-efimero -- df -h /cache` que es `tmpfs`.
2. Agrega `sizeLimit: 10Mi` y escribe un archivo de 20 MB en `/cache`: el kubelet desaloja el Pod (`Evicted`) al detectar que se pasó.
3. **Rompe y comprueba · 2 min:** predice qué pasa con los datos de un Deployment que escribe en `emptyDir` cuando escalas a 0 y vuelves a 1. Pruébalo: los datos desaparecen, porque escalar a 0 borra los Pods. `emptyDir` nunca es almacenamiento de datos.

**Si no ves eso:** si el contenedor no se reinicia, revisa que el comando del contenedor sea el bucle que espera `/tmp/salir`. Un `kill 1` desde dentro no sirve: el proceso PID 1 de un contenedor ignora las señales que no atiende expresamente.

---

### Tema 2: PVC y StorageClass: pedir disco y que se cree solo · Intermedio · 45 min

#### Explicación

Kubernetes separa **pedir** disco de **proveerlo**:

- Un **PersistentVolume (PV)** es un disco concreto del clúster: un volumen de AWS EBS, un disco de GCP, una carpeta en un NFS, o una carpeta en el nodo en un clúster local. Es un objeto **del clúster** (sin namespace).
- Un **PersistentVolumeClaim (PVC)** es la **petición** de una aplicación: «quiero 1 GiB, de lectura y escritura para un nodo». Vive en tu namespace.
- Una **StorageClass** es un «tipo de disco» con un **aprovisionador**: cuando un PVC la pide, el aprovisionador **crea el PV automáticamente** (aprovisionamiento dinámico) y lo **enlaza** (*bind*) al PVC.

Todo clúster local trae una StorageClass por defecto: `local-path` en k3s y k3d, `hostpath` en Docker Desktop, `standard` en kind. Si el PVC no dice `storageClassName`, usa la por defecto.

Con `volumeBindingMode: WaitForFirstConsumer` (lo normal), el PVC se queda **`Pending`** hasta que un Pod lo usa: así el disco se crea en el nodo (o la zona) donde el scheduler puso el Pod.

#### Ejemplos

```animacion
km07-pvc
```

![Captura real: el PVC aurora-datos queda Pending hasta que el Pod lo usa, pasa a Bound con un PV creado automáticamente por local-path, y el archivo sobrevive al borrar y recrear el Pod](./figures/m07-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| PVC | La aplicación pide disco sin saber de qué proveedor | Los manifiestos dependen del tipo de disco de cada nube |
| StorageClass | El clúster crea el disco cuando se pide | Un administrador tiene que crear cada PV a mano |
| `WaitForFirstConsumer` | El disco se crea donde corre el Pod | El disco queda en una zona y el Pod en otra |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La StorageClass y la petición**

`datos/pvc.yaml`

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: aurora-datos
spec:
  accessModes:
    - ReadWriteOnce          # lectura y escritura desde un solo nodo
  resources:
    requests:
      storage: 1Gi
  # sin storageClassName: usa la StorageClass por defecto del clúster
```

```bash
cd ~/labs/kubernetes/aurora/datos
kubectl get storageclass -o custom-columns=NOMBRE:.metadata.name,APROVISIONADOR:.provisioner,ENLACE:.volumeBindingMode
kubectl apply -f pvc.yaml
sleep 3
kubectl get pvc aurora-datos --no-headers | awk '{print $1, $2}'
```

```salida
NOMBRE       APROVISIONADOR          ENLACE
local-path   rancher.io/local-path   WaitForFirstConsumer
persistentvolumeclaim/aurora-datos created
aurora-datos Pending
```

`Pending`: con `WaitForFirstConsumer`, no se crea nada hasta que un Pod lo use. `kubectl describe pvc aurora-datos` lo dice: `waiting for first consumer to be created before binding`.

**Ejemplo 2 · Un Pod lo usa**

`datos/escritor.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: aurora-escritor
spec:
  volumes:
    - name: datos
      persistentVolumeClaim:
        claimName: aurora-datos     # el PVC, por su nombre
  containers:
    - name: app
      image: alpine:3.25
      command: ["sleep", "3600"]
      volumeMounts:
        - name: datos
          mountPath: /datos
```

```bash
kubectl apply -f escritor.yaml > /dev/null
kubectl wait --for=condition=Ready pod/aurora-escritor --timeout=90s > /dev/null
kubectl get pvc aurora-datos --no-headers | awk '{print $1, $2, $4, $5, $6}'
kubectl get pv --no-headers | awk '{print "PV creado:", $2, $3, $4, $5, $6}'
kubectl exec aurora-escritor -- sh -c 'echo "inventario: 3 productos" > /datos/inventario.txt'
```

```salida
aurora-datos Bound 1Gi RWO local-path
PV creado: 1Gi RWO Delete Bound default/aurora-datos
```

`Bound`: el aprovisionador creó un PV de 1Gi y lo enlazó al PVC.

**Ejemplo 3 · Los datos sobreviven al Pod**

```bash
kubectl delete pod aurora-escritor --now > /dev/null
kubectl apply -f escritor.yaml > /dev/null
kubectl wait --for=condition=Ready pod/aurora-escritor --timeout=90s > /dev/null
kubectl exec aurora-escritor -- cat /datos/inventario.txt
```

```salida
inventario: 3 productos
```

Pod nuevo, mismo PVC, mismos datos.

#### Comprueba que funciona

1. Ejecuta `kubectl describe pv` y encuentra dónde guarda los datos tu clúster (`Source`).
2. Crea un segundo PVC `aurora-fotos` de 2Gi y un Pod que monte los dos PVC en carpetas distintas.
3. **Rompe y comprueba · 2 min:** predice qué pasa si pides una StorageClass que no existe. Agrega `storageClassName: ssd-rapido` a un PVC nuevo: se queda `Pending` para siempre, y `kubectl describe pvc` dice `storageclass.storage.k8s.io "ssd-rapido" not found`. Nadie lo atenderá.

**Si no ves eso:** si el PVC queda `Pending` aun con el Pod creado, mira `kubectl describe pvc aurora-datos` y los Pods del aprovisionador (`kubectl get pods -n kube-system`): el error suele estar en sus registros.

---

### Tema 3: Ciclo de vida: modos de acceso, recuperación y PV estáticos · Experto · 40 min

#### Explicación

**Modos de acceso** (`accessModes`), que el tipo de disco debe soportar:

| Modo | Significa | Ejemplos |
|---|---|---|
| `ReadWriteOnce` (RWO) | Lectura y escritura desde **un nodo** (varios Pods de ese nodo pueden usarlo) | Discos de bloque: AWS EBS, GCP PD, `local-path` |
| `ReadWriteOncePod` (RWOP) | Lectura y escritura desde **un solo Pod** | Bases de datos que no toleran dos escritores |
| `ReadOnlyMany` (ROX) | Solo lectura desde muchos nodos | Contenido estático compartido |
| `ReadWriteMany` (RWX) | Lectura y escritura desde muchos nodos | Sistemas de archivos de red: NFS, AWS EFS, Azure Files |

**Política de recuperación** (`persistentVolumeReclaimPolicy`), qué le pasa al PV cuando borras su PVC:

- **`Delete`** (por defecto en las StorageClasses dinámicas): se borra el PV **y el disco con los datos**.
- **`Retain`**: el PV queda en estado `Released` con los datos intactos; un administrador decide qué hacer. Es lo que quieres para datos importantes.

Un **PV estático** lo crea un administrador a mano (por ejemplo, para un disco o un NFS que ya existe); un PVC se enlaza a él si coinciden tamaño, modo y clase. Con `storageClassName: ""` el PVC pide expresamente **no** usar aprovisionamiento dinámico.

#### Ejemplos

```animacion
km07-ciclo
```

![Captura real: el PV estático con Retain se enlaza al PVC pedido, al borrar el PVC queda Released con el archivo intacto en el disco, mientras el PV dinámico con Delete desaparece](./figures/m07-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `accessModes` correcto | Lo que el disco puede hacer de verdad | Un PVC RWX que ningún disco atiende queda `Pending` |
| `Retain` | Borrar un PVC por error no borra los datos | Un `kubectl delete` borra la base de datos para siempre |
| PV estático | Reusar discos o NFS que ya existen | No puedes conectar almacenamiento existente |

Más ejemplos, de a un escalón:

**Ejemplo 1 · `Delete`: borrar el PVC borra el disco**

```bash
cd ~/labs/kubernetes/aurora/datos
pv=$(kubectl get pvc aurora-datos -o jsonpath='{.spec.volumeName}')
kubectl get pv "$pv" -o jsonpath='política: {.spec.persistentVolumeReclaimPolicy}{"\n"}'
kubectl delete pod aurora-escritor --now > /dev/null
kubectl delete pvc aurora-datos > /dev/null
kubectl wait --for=delete pv/"$pv" --timeout=60s > /dev/null 2>&1
kubectl get pv "$pv" 2>&1 | sed -E 's/pvc-[a-z0-9-]+/pvc-<id>/'
```

```salida
política: Delete
Error from server (NotFound): persistentvolumes "pvc-<id>" not found
```

El PV y sus datos (`inventario.txt`) ya no existen.

**Ejemplo 2 · Un PV estático con `Retain`**

Creamos un PV a mano sobre una carpeta del nodo (`hostPath`, aceptable solo en un clúster local de un nodo) y un PVC que lo pide expresamente.

`datos/pv-estatico.yaml`

```yaml
apiVersion: v1
kind: PersistentVolume
metadata:
  name: aurora-archivo
spec:
  capacity:
    storage: 1Gi
  accessModes: ["ReadWriteOnce"]
  persistentVolumeReclaimPolicy: Retain   # al borrar el PVC, conservar los datos
  storageClassName: ""                    # sin clase: solo para PVC que pidan "" explícitamente
  hostPath:
    path: /tmp/aurora-archivo             # carpeta en el nodo (solo para laboratorio)
    type: DirectoryOrCreate
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: aurora-archivo
spec:
  storageClassName: ""                    # no usar aprovisionamiento dinámico
  volumeName: aurora-archivo              # enlazar con este PV concreto
  accessModes: ["ReadWriteOnce"]
  resources:
    requests:
      storage: 1Gi
```

```bash
kubectl apply -f pv-estatico.yaml > /dev/null
sleep 3
kubectl get pv aurora-archivo --no-headers | awk '{print $1, $4, $5, $6}'
sed 's/claimName: aurora-datos/claimName: aurora-archivo/' escritor.yaml | kubectl apply -f - > /dev/null
kubectl wait --for=condition=Ready pod/aurora-escritor --timeout=60s > /dev/null
kubectl exec aurora-escritor -- sh -c 'echo "factura 2026-001" > /datos/factura.txt'
```

```salida
aurora-archivo Retain Bound default/aurora-archivo
```

**Ejemplo 3 · Borrar el PVC conserva los datos**

```bash
kubectl delete pod aurora-escritor --now > /dev/null
kubectl delete pvc aurora-archivo > /dev/null
sleep 3
kubectl get pv aurora-archivo --no-headers | awk '{print $1, "estado:", $5}'
kubectl run lector --image=alpine:3.25 --restart=Never --overrides='{"spec":{"volumes":[{"name":"h","hostPath":{"path":"/tmp/aurora-archivo"}}],"containers":[{"name":"lector","image":"alpine:3.25","command":["cat","/h/factura.txt"],"volumeMounts":[{"name":"h","mountPath":"/h"}]}]}}' > /dev/null
kubectl wait --for=jsonpath='{.status.phase}'=Succeeded pod/lector --timeout=60s > /dev/null
kubectl logs lector
kubectl delete pod lector --now > /dev/null; kubectl delete pv aurora-archivo > /dev/null
```

```salida
aurora-archivo estado: Released
factura 2026-001
```

`Released`: el PV ya no está enlazado, pero la factura sigue en el disco. Para reusarlo, un administrador limpia `spec.claimRef` del PV o crea uno nuevo apuntando a los mismos datos.

#### Comprueba que funciona

1. Crea una StorageClass propia copiando la por defecto (`kubectl get sc <nombre> -o yaml`), cámbiale el nombre a `local-retain` y `reclaimPolicy: Retain`, y úsala en un PVC: al borrarlo, el PV queda `Released`.
2. Pide un PVC con `accessModes: ["ReadWriteMany"]` a la StorageClass por defecto y mira qué pasa con `kubectl describe pvc`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si borras un PVC que un Pod está usando. Crea un PVC y un Pod que lo use, y ejecuta `kubectl delete pvc <nombre> --wait=false`: el PVC queda en `Terminating` y no se borra hasta que borres el Pod. La protección `kubernetes.io/pvc-protection` evita arrancarle el disco a un Pod en marcha.

**Si no ves eso:** si el PVC estático queda `Pending`, revisa que tamaño, `accessModes` y `storageClassName: ""` coincidan exactamente con los del PV.

---

### Tema 4: Disco persistente en un Deployment: las trampas · Experto · 40 min

#### Explicación

Montar un PVC en un Deployment funciona, pero tiene trampas que conviene conocer antes de llevarlo a producción:

1. **Varias réplicas, un disco RWO.** Todas las réplicas montan **el mismo** PVC. En un clúster de varios nodos, las réplicas que caen en otro nodo no pueden montarlo y se quedan en `ContainerCreating`. Y aun en el mismo nodo, varias instancias escribiendo los mismos archivos los corrompen. Para datos por réplica se usan **StatefulSets** (capítulo 8), que dan **un PVC a cada Pod**.
2. **Rolling update con RWO.** Con la estrategia por defecto, el Pod nuevo arranca antes de que muera el viejo; si el disco solo se puede montar en un nodo y el nuevo cae en otro, queda atascado. Para un Deployment de una réplica con disco, usa **`strategy: Recreate`** (capítulo 2).
3. **Agrandar un disco.** Si la StorageClass tiene `allowVolumeExpansion: true`, basta con subir `resources.requests.storage` en el PVC. Si no (como `local-path`), la API lo rechaza.
4. **`subPath`** monta solo una subcarpeta del volumen: útil para que varias aplicaciones compartan un disco sin pisarse, o para una base de datos que no acepta una carpeta con `lost+found`.

#### Ejemplos

```animacion
km07-deployment
```

![Captura real: el Deployment de una réplica con Recreate conserva las subidas tras actualizarse, subPath separa las carpetas, y agrandar el PVC se rechaza porque local-path no permite expansión](./figures/m07-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `strategy: Recreate` | El Pod viejo suelta el disco antes de que llegue el nuevo | El Pod nuevo queda atascado esperando el disco |
| `replicas: 1` con RWO | Un solo escritor | Réplicas atascadas o archivos corruptos |
| `subPath` | Una subcarpeta del volumen, aislada | Aplicaciones que comparten disco se pisan los archivos |
| `allowVolumeExpansion` | Se puede agrandar el disco | Hay que migrar los datos a un disco nuevo |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Un Deployment de una réplica con su disco**

`datos/subidas.yaml`

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: aurora-subidas
spec:
  accessModes: ["ReadWriteOnce"]
  resources:
    requests:
      storage: 1Gi
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: aurora-subidas
spec:
  replicas: 1
  strategy:
    type: Recreate             # el Pod viejo suelta el disco antes de que arranque el nuevo
  selector:
    matchLabels:
      app: aurora-subidas
  template:
    metadata:
      labels:
        app: aurora-subidas
    spec:
      terminationGracePeriodSeconds: 2
      volumes:
        - name: disco
          persistentVolumeClaim:
            claimName: aurora-subidas
      containers:
        - name: app
          image: alpine:3.25
          command: ["sleep", "3600"]
          volumeMounts:
            - name: disco
              mountPath: /subidas/fotos
              subPath: fotos           # solo la subcarpeta fotos del disco
            - name: disco
              mountPath: /subidas/facturas
              subPath: facturas        # y la subcarpeta facturas, por separado
```

```bash
cd ~/labs/kubernetes/aurora/datos
kubectl apply -f subidas.yaml > /dev/null
kubectl rollout status deployment/aurora-subidas --timeout=120s > /dev/null
kubectl exec deployment/aurora-subidas -- sh -c 'echo foto > /subidas/fotos/producto-1.jpg; echo factura > /subidas/facturas/2026-001.txt'
kubectl exec deployment/aurora-subidas -- sh -c 'ls /subidas/fotos /subidas/facturas'
```

```salida
/subidas/facturas:
2026-001.txt

/subidas/fotos:
producto-1.jpg
```

**Ejemplo 2 · Actualizar sin perder los archivos**

```bash
kubectl set env deployment/aurora-subidas VERSION=2 > /dev/null
kubectl rollout status deployment/aurora-subidas --timeout=120s | tail -n 1
kubectl exec deployment/aurora-subidas -- sh -c 'echo "VERSION=$VERSION"; ls /subidas/fotos'
```

```salida
deployment "aurora-subidas" successfully rolled out
VERSION=2
producto-1.jpg
```

Con `Recreate`, el Pod viejo soltó el disco y el nuevo lo montó con los archivos.

**Ejemplo 3 · Agrandar el disco**

```bash
kubectl get storageclass -o jsonpath='{.items[0].metadata.name}: allowVolumeExpansion={.items[0].allowVolumeExpansion}{"\n"}'
kubectl patch pvc aurora-subidas -p '{"spec":{"resources":{"requests":{"storage":"2Gi"}}}}' 2>&1 | sed 's/.*is forbidden: //'
kubectl delete -f subidas.yaml > /dev/null
```

```salida
local-path: allowVolumeExpansion=
only dynamically provisioned pvc can be resized and the storageclass that provisions the pvc must support resize
```

`local-path` no permite expansión (el campo está vacío, es decir, `false`) y la API rechaza el cambio: solo se agrandan PVC aprovisionados dinámicamente por una StorageClass que lo soporte. En la nube, con una StorageClass que sí la permite (por ejemplo `gp3` de AWS con `allowVolumeExpansion: true`), el mismo `patch` agranda el disco en marcha.

#### Comprueba que funciona

1. Escala `aurora-subidas` a 2 réplicas: en un clúster de un nodo las dos montan el disco (RWO es por nodo). Explica por qué igual es una mala idea.
2. Cambia `Recreate` por `RollingUpdate` y vuelve a actualizar: en un nodo funciona; anota qué pasaría con varios nodos.
3. **Rompe y comprueba · 2 min:** predice qué pasa si dos rutas del contenedor usan el mismo `subPath`. Cambia `subPath: facturas` por `subPath: fotos` y recrea el Pod: `/subidas/facturas` ahora muestra las fotos. Con `subPath` cada aplicación o carpeta necesita su nombre propio.

**Si no ves eso:** si el Pod nuevo se queda en `ContainerCreating` tras actualizar, mira sus eventos: `Multi-Attach error` significa que el disco sigue montado en otro nodo; con `Recreate` no debería pasar.

**Para ir más allá:** [Volúmenes](https://kubernetes.io/docs/concepts/storage/volumes/) · [PersistentVolumes](https://kubernetes.io/docs/concepts/storage/persistent-volumes/) · [StorageClasses](https://kubernetes.io/docs/concepts/storage/storage-classes/) · [Aprovisionamiento dinámico](https://kubernetes.io/docs/concepts/storage/dynamic-provisioning/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: k8s7-pvc
pregunta: ¿Qué objeto PIDE almacenamiento persistente para un Pod?
opciones:
- ConfigMap
- [x] PersistentVolumeClaim (PVC)
- Service
- Ingress
pista: Un "claim" (reclamo/solicitud) de volumen.
paso: El PersistentVolume es el almacenamiento real.
paso: El PVC es la solicitud que el Pod hace para usar ese almacenamiento.
```

```practica
id: k8s7-storageclass
pregunta: Una StorageClass permite...
opciones:
- Cifrar la red
- [x] Aprovisionar volúmenes dinámicamente según un "tipo" (rápido, barato) sin crearlos a mano
- Escalar Pods
- Balancear tráfico
pista: Define cómo se crean los volúmenes automáticamente.
paso: Crear cada PV a mano no escala.
paso: La StorageClass los aprovisiona dinámicamente cuando llega un PVC.
```
