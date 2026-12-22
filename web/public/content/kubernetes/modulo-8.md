# Módulo 8: StatefulSets: identidad estable, disco por Pod y PostgreSQL

**Objetivo:** ejecutar aplicaciones **con estado** (bases de datos, colas, sistemas distribuidos) con **StatefulSets**: Pods con **nombre estable** y en orden (`-0`, `-1`, `-2`), un **DNS propio por Pod**, **un disco por Pod** que lo sigue aunque se reemplace, y actualizaciones controladas. Al final despliegas PostgreSQL con su contraseña en un Secret y compruebas que los datos sobreviven.

Necesitas un clúster local y `kubectl` (capítulo 0). Trabajas en `~/labs/kubernetes/aurora/estado`; todos los archivos están completos aquí. Cada salida es la que dio un clúster con Kubernetes 1.37.3 al ejecutar el ejemplo.

**Vienes de:** [Módulo 7: Almacenamiento: volúmenes, PersistentVolumes, PVC y StorageClass](/curso/kubernetes/7).

**Sigues con:** [Módulo 9: Jobs, CronJobs, DaemonSets, contenedores init y sidecars](/curso/kubernetes/9).

## Aprende construyendo

### Tema 1: El StatefulSet: nombres estables, orden y DNS por Pod · Intermedio · 40 min

#### Explicación

Un Deployment trata a sus Pods como **intercambiables**: nombres al azar, todos montan el mismo disco, cualquiera atiende. Eso no sirve para una base de datos con réplicas, donde cada miembro es **alguien**: el primario, la réplica 1, la réplica 2, cada uno con **sus** datos.

Un **StatefulSet** da a cada Pod:

- **Un nombre estable y ordenado**: `<statefulset>-0`, `-1`, `-2`. Si `aurora-db-1` muere, vuelve **con el mismo nombre**.
- **Orden**: por defecto crea `-0`, espera a que esté listo, luego `-1`, y así; al reducir, borra del último al primero.
- **Un DNS propio por Pod** a través de un **Service headless** (capítulo 3) que el StatefulSet declara en `serviceName`: `aurora-db-0.aurora-db.<namespace>.svc.cluster.local`. Así los miembros se encuentran entre sí por nombre.
- **Un disco propio por Pod** (tema 2).

#### Ejemplos

```animacion
km08-statefulset
```

![Captura real: el StatefulSet aurora-nodo crea sus Pods -0, -1 y -2 en orden, cada uno resuelve su propio nombre DNS a través del Service headless y responde con su identidad](./figures/m08-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `serviceName` + Service headless | Cada Pod tiene un nombre DNS fijo | Los miembros no se encuentran entre sí |
| Nombres `-0`, `-1`, `-2` | Identidad que sobrevive al reemplazo | No sabes cuál era el primario tras un reinicio |
| Creación en orden | El `-0` (normalmente el primario) arranca primero | Las réplicas arrancan sin primario al que unirse |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Un StatefulSet de tres nodos**

`estado/nodos.yaml`

```yaml
apiVersion: v1
kind: Service
metadata:
  name: aurora-nodo
spec:
  clusterIP: None            # headless: un registro DNS por Pod
  selector:
    app: aurora-nodo
  ports:
    - port: 80
---
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: aurora-nodo
spec:
  serviceName: aurora-nodo   # el Service headless que da los nombres DNS
  replicas: 3
  selector:
    matchLabels:
      app: aurora-nodo
  template:
    metadata:
      labels:
        app: aurora-nodo
    spec:
      terminationGracePeriodSeconds: 2
      containers:
        - name: nodo
          image: nginx:1.30-alpine
          # cada Pod sirve una página con su propio nombre
          command: ["sh", "-c", "echo \"soy $(hostname)\" > /usr/share/nginx/html/index.html; exec nginx -g 'daemon off;'"]
          ports:
            - containerPort: 80
```

```bash
mkdir -p ~/labs/kubernetes/aurora/estado && cd ~/labs/kubernetes/aurora/estado
kubectl apply -f nodos.yaml > /dev/null
kubectl rollout status statefulset/aurora-nodo --timeout=180s | tail -n 1
kubectl get pods -l app=aurora-nodo --no-headers | awk '{print $1, $3}'
kubectl get events --field-selector involvedObject.kind=StatefulSet,involvedObject.name=aurora-nodo --sort-by=.metadata.creationTimestamp -o custom-columns=MENSAJE:.message --no-headers | grep -o 'Pod aurora-nodo-[0-9]' 
```

```salida
partitioned roll out complete: 3 new pods have been updated...
aurora-nodo-0 Running
aurora-nodo-1 Running
aurora-nodo-2 Running
Pod aurora-nodo-0
Pod aurora-nodo-1
Pod aurora-nodo-2
```

Los eventos muestran el orden de creación: primero el 0, luego el 1, luego el 2.

**Ejemplo 2 · Un nombre DNS para cada Pod**

```bash
kubectl run cliente --image=alpine:3.25 --restart=Never --command -- sleep 600 > /dev/null
kubectl wait --for=condition=Ready pod/cliente --timeout=60s > /dev/null
for i in 0 1 2; do kubectl exec cliente -- wget -qO- "http://aurora-nodo-$i.aurora-nodo"; done
kubectl exec cliente -- nslookup aurora-nodo-1.aurora-nodo.default.svc.cluster.local 2>/dev/null | grep -c '^Address: ' | awk '{print "aurora-nodo-1 resuelve a " $1 " IP: la de ese Pod"}'
```

```salida
soy aurora-nodo-0
soy aurora-nodo-1
soy aurora-nodo-2
aurora-nodo-1 resuelve a 1 IP: la de ese Pod
```

Cada Pod es alcanzable por su nombre: así un primario sabe dónde están sus réplicas, y una réplica sabe dónde está el primario (`aurora-nodo-0.aurora-nodo`).

**Ejemplo 3 · Reemplazar un Pod conserva el nombre**

El Pod nuevo se llama igual pero tiene otra IP. El registro DNS se actualiza solo, aunque los clientes pueden ver la IP vieja unos segundos: CoreDNS guarda las respuestas en caché (30 segundos por defecto). Por eso esperamos a que el nombre apunte a la IP nueva antes de pedir la página.

```bash
ip_antes=$(kubectl get pod aurora-nodo-1 -o jsonpath='{.status.podIP}')
kubectl delete pod aurora-nodo-1 --now > /dev/null
kubectl wait --for=condition=Ready pod/aurora-nodo-1 --timeout=60s > /dev/null
ip_despues=$(kubectl get pod aurora-nodo-1 -o jsonpath='{.status.podIP}')
[ "$ip_antes" != "$ip_despues" ] && echo "misma identidad, IP distinta"
for i in $(seq 30); do kubectl exec cliente -- nslookup aurora-nodo-1.aurora-nodo.default.svc.cluster.local 2>/dev/null | grep -q $ip_despues && break; sleep 3; done; kubectl exec cliente -- nslookup aurora-nodo-1.aurora-nodo.default.svc.cluster.local 2>/dev/null | grep -q $ip_despues && echo "el DNS ya apunta a la IP nueva"
kubectl exec cliente -- wget -qO- http://aurora-nodo-1.aurora-nodo
```

```salida
misma identidad, IP distinta
el DNS ya apunta a la IP nueva
soy aurora-nodo-1
```

#### Comprueba que funciona

1. Escala a 5 réplicas con `kubectl scale statefulset aurora-nodo --replicas=5` y comprueba que aparecen `-3` y `-4`, en ese orden.
2. Baja a 2 y comprueba que se borran `-4`, `-3` y `-2`, en ese orden.
3. **Rompe y comprueba · 2 min:** predice qué pasa si el Service headless no existe. Borra el Service `aurora-nodo` y repite el ejemplo 2: `wget` falla con `bad address`. El StatefulSet sigue funcionando, pero sus Pods se quedan sin nombres DNS. Vuelve a aplicar `nodos.yaml`.

**Si no ves eso:** si el `-1` tarda en crearse, revisa el `-0`: con el orden por defecto, si un Pod no llega a `Ready`, el siguiente no se crea.

---

### Tema 2: Un disco por Pod: `volumeClaimTemplates` · Intermedio · 40 min

#### Explicación

En un Deployment todos los Pods comparten el PVC que nombres (capítulo 7). Un StatefulSet, en cambio, tiene **`volumeClaimTemplates`**: una plantilla de PVC con la que crea **un PVC por Pod**, con nombre `<plantilla>-<statefulset>-<n>` (por ejemplo `datos-aurora-db-0`).

Lo importante es la **pareja estable**: el Pod `-1` siempre monta `datos-…-1`. Si el Pod muere, el reemplazo vuelve a montar **su** disco con sus datos. Si escalas hacia abajo, los PVC de los Pods eliminados **se conservan** por defecto; si vuelves a escalar, cada Pod recupera su disco.

Para que no se acumulen discos huérfanos, `persistentVolumeClaimRetentionPolicy` decide qué hacer con los PVC al reducir (`whenScaled`) o al borrar el StatefulSet (`whenDeleted`): `Retain` (por defecto) o `Delete`.

#### Ejemplos

```animacion
km08-discos
```

![Captura real: el StatefulSet crea un PVC por Pod, el archivo escrito por aurora-cuaderno-1 sigue ahí después de borrarlo, y al reducir a 1 y volver a 2 el Pod -1 recupera su disco](./figures/m08-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `volumeClaimTemplates` | Un PVC propio por cada Pod | Todos los Pods escriben en el mismo disco |
| Pareja Pod–PVC estable | El reemplazo recupera sus datos | Una réplica arranca con datos de otra |
| `persistentVolumeClaimRetentionPolicy` | Decide si los discos sobreviven al reducir | Discos huérfanos acumulados o datos borrados sin querer |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Un StatefulSet con disco por Pod**

`estado/cuadernos.yaml`

```yaml
apiVersion: v1
kind: Service
metadata:
  name: aurora-cuaderno
spec:
  clusterIP: None
  selector:
    app: aurora-cuaderno
---
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: aurora-cuaderno
spec:
  serviceName: aurora-cuaderno
  replicas: 2
  selector:
    matchLabels:
      app: aurora-cuaderno
  template:
    metadata:
      labels:
        app: aurora-cuaderno
    spec:
      terminationGracePeriodSeconds: 2
      containers:
        - name: app
          image: alpine:3.25
          command: ["sleep", "3600"]
          volumeMounts:
            - name: datos
              mountPath: /datos
  volumeClaimTemplates:          # un PVC "datos-aurora-cuaderno-N" por cada Pod
    - metadata:
        name: datos
      spec:
        accessModes: ["ReadWriteOnce"]
        resources:
          requests:
            storage: 1Gi
```

```bash
cd ~/labs/kubernetes/aurora/estado
kubectl apply -f cuadernos.yaml > /dev/null
kubectl rollout status statefulset/aurora-cuaderno --timeout=180s > /dev/null
kubectl get pvc -l app=aurora-cuaderno --no-headers | awk '{print $1, $2}'
kubectl exec aurora-cuaderno-0 -- sh -c 'echo "notas del 0" > /datos/notas.txt'
kubectl exec aurora-cuaderno-1 -- sh -c 'echo "notas del 1" > /datos/notas.txt'
```

```salida
datos-aurora-cuaderno-0 Bound
datos-aurora-cuaderno-1 Bound
```

**Ejemplo 2 · El reemplazo recupera su disco**

```bash
kubectl delete pod aurora-cuaderno-1 --now > /dev/null
kubectl wait --for=condition=Ready pod/aurora-cuaderno-1 --timeout=90s > /dev/null
kubectl exec aurora-cuaderno-1 -- cat /datos/notas.txt
kubectl exec aurora-cuaderno-0 -- cat /datos/notas.txt
```

```salida
notas del 1
notas del 0
```

Cada Pod ve **sus** notas: no comparten disco.

**Ejemplo 3 · Reducir y volver a crecer**

```bash
kubectl scale statefulset aurora-cuaderno --replicas=1 > /dev/null
kubectl wait --for=delete pod/aurora-cuaderno-1 --timeout=60s > /dev/null
kubectl get pvc -l app=aurora-cuaderno --no-headers | awk '{print $1, $2}'
kubectl scale statefulset aurora-cuaderno --replicas=2 > /dev/null
kubectl wait --for=condition=Ready pod/aurora-cuaderno-1 --timeout=90s > /dev/null
kubectl exec aurora-cuaderno-1 -- cat /datos/notas.txt
```

```salida
datos-aurora-cuaderno-0 Bound
datos-aurora-cuaderno-1 Bound
notas del 1
```

Con una réplica, el PVC del Pod 1 seguía ahí (`Bound`, sin Pod). Al volver a 2, el Pod 1 recuperó **su** disco y sus notas.

#### Comprueba que funciona

1. Borra el StatefulSet con `kubectl delete statefulset aurora-cuaderno` y comprueba con `kubectl get pvc` que los PVC siguen ahí. Vuelve a aplicar `cuadernos.yaml`: los Pods recuperan sus notas.
2. Agrega `persistentVolumeClaimRetentionPolicy: {whenScaled: Delete}` al `spec`, reduce a 1 y comprueba que el PVC del `-1` desaparece.
3. **Rompe y comprueba · 2 min:** predice qué pasa si cambias el tamaño en `volumeClaimTemplates` de un StatefulSet existente. Cambia `1Gi` por `2Gi` y aplica: la API lo rechaza: el mensaje termina en `spec.volumeClaimTemplates: … field is immutable`. La plantilla de discos no se puede editar; para agrandar se modifica cada PVC (si la StorageClass lo permite) o se recrea el StatefulSet.

**Si no ves eso:** si los PVC quedan `Pending`, tu StorageClass por defecto no está funcionando (capítulo 7, tema 2).

---

### Tema 3: PostgreSQL en un StatefulSet · Experto · 50 min

#### Explicación

Juntamos todo para la base de datos de la Tienda Aurora:

- Un **Secret** con la contraseña (capítulo 4), que la imagen oficial de PostgreSQL lee de `POSTGRES_PASSWORD`.
- Un **StatefulSet** de **una réplica** con `volumeClaimTemplates` para los datos en `/var/lib/postgresql` (la carpeta de datos de PostgreSQL 18).
- Una **readiness probe** con `pg_isready` (capítulo 5): el Pod solo recibe conexiones cuando la base de datos acepta clientes.
- **Recursos** declarados (capítulo 5).
- Un **Service headless** para el StatefulSet; los clientes se conectan a `aurora-db-0.aurora-db` o al nombre del Service.

Una réplica de PostgreSQL en un StatefulSet es una base de datos **funcional y persistente**, adecuada para desarrollo y cargas pequeñas. Para alta disponibilidad (primario más réplicas, conmutación automática, copias de seguridad continuas) se usa un **operador** como **CloudNativePG**, que gestiona StatefulSets como este por ti.

#### Ejemplos

```animacion
km08-postgres
```

![Captura real: aurora-db-0 pasa la readiness con pg_isready, un cliente crea la tabla productos e inserta tres filas, y tras borrar el Pod la consulta devuelve las mismas tres filas](./figures/m08-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `secretKeyRef` para la contraseña | La contraseña no está en el manifiesto | La contraseña queda en Git |
| `volumeClaimTemplates` en `/var/lib/postgresql` | Los datos sobreviven al Pod | Cada reinicio crea una base de datos vacía |
| `readinessProbe` con `pg_isready` | Conexiones solo cuando la base acepta clientes | La API se conecta durante el arranque y falla |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La base de datos**

`estado/postgres.yaml`

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: aurora-db
type: Opaque
stringData:
  password: "aurora-clave-de-laboratorio"   # en producción, desde un gestor de secretos
---
apiVersion: v1
kind: Service
metadata:
  name: aurora-db
spec:
  clusterIP: None
  selector:
    app: aurora-db
  ports:
    - port: 5432
---
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: aurora-db
spec:
  serviceName: aurora-db
  replicas: 1
  selector:
    matchLabels:
      app: aurora-db
  template:
    metadata:
      labels:
        app: aurora-db
    spec:
      containers:
        - name: postgres
          image: postgres:18-alpine
          env:
            - name: POSTGRES_DB
              value: tienda
            - name: POSTGRES_USER
              value: aurora
            - name: POSTGRES_PASSWORD
              valueFrom:
                secretKeyRef:
                  name: aurora-db
                  key: password
          ports:
            - containerPort: 5432
          readinessProbe:
            exec:
              command: ["pg_isready", "-U", "aurora", "-d", "tienda"]
            periodSeconds: 3
          resources:
            requests: {cpu: 100m, memory: 128Mi}
            limits:   {memory: 512Mi}
          volumeMounts:
            - name: datos
              mountPath: /var/lib/postgresql
  volumeClaimTemplates:
    - metadata:
        name: datos
      spec:
        accessModes: ["ReadWriteOnce"]
        resources:
          requests:
            storage: 1Gi
```

```bash
cd ~/labs/kubernetes/aurora/estado
kubectl apply -f postgres.yaml
kubectl wait --for=condition=Ready pod/aurora-db-0 --timeout=180s
kubectl exec aurora-db-0 -- pg_isready -U aurora -d tienda | sed -E 's/^[^ ]+ - //'
```

```salida
secret/aurora-db created
service/aurora-db created
statefulset.apps/aurora-db created
pod/aurora-db-0 condition met
accepting connections
```

**Ejemplo 2 · Un cliente crea datos**

Un Pod temporal con el cliente `psql` se conecta por el nombre DNS del Pod de la base de datos.

```bash
clave=$(kubectl get secret aurora-db -o jsonpath='{.data.password}' | base64 -d)
kubectl run psql --image=postgres:18-alpine --restart=Never --env="PGPASSWORD=$clave" --command -- sleep 600 > /dev/null
kubectl wait --for=condition=Ready pod/psql --timeout=60s > /dev/null
kubectl exec psql -- psql -h aurora-db-0.aurora-db -U aurora -d tienda -q -c "CREATE TABLE productos (id SERIAL PRIMARY KEY, nombre TEXT, precio INTEGER);"
kubectl exec psql -- psql -h aurora-db-0.aurora-db -U aurora -d tienda -q -c "INSERT INTO productos (nombre, precio) VALUES ('Café de origen', 32000), ('Chocolate 70 %', 18500), ('Panela orgánica', 9500);"
kubectl exec psql -- psql -h aurora-db-0.aurora-db -U aurora -d tienda -tA -c "SELECT count(*) FROM productos;"
```

```salida
3
```

**Ejemplo 3 · El Pod muere; los datos no**

```bash
kubectl delete pod aurora-db-0 --now > /dev/null
kubectl wait --for=condition=Ready pod/aurora-db-0 --timeout=180s > /dev/null
ip_db=$(kubectl get pod aurora-db-0 -o jsonpath='{.status.podIP}')
for i in $(seq 30); do kubectl exec psql -- nslookup aurora-db-0.aurora-db.default.svc.cluster.local 2>/dev/null | grep -q $ip_db && break; sleep 3; done
kubectl exec psql -- psql -h aurora-db-0.aurora-db -U aurora -d tienda -tA -c "SELECT nombre || ' · ' || precio FROM productos ORDER BY id;"
```

```salida
Café de origen · 32000
Chocolate 70 % · 18500
Panela orgánica · 9500
```

PostgreSQL arrancó sobre el mismo disco (`datos-aurora-db-0`) y encontró la tabla con sus tres filas. La espera del `nslookup` es la misma del tema 1: el nombre del Pod es estable, pero su IP cambió y la caché del DNS tarda unos segundos en enterarse. Las aplicaciones de verdad deben reintentar la conexión.

#### Comprueba que funciona

1. Ejecuta `kubectl get pvc datos-aurora-db-0` y `kubectl describe pv` de su volumen: ahí viven los datos de la tienda.
2. Conéctate de forma interactiva con `kubectl exec -it psql -- psql -h aurora-db-0.aurora-db -U aurora -d tienda` y consulta `\dt`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si cambias la contraseña en el Secret y reinicias la base. Cambia `password` en `postgres.yaml`, aplica y borra el Pod `aurora-db-0`: el cliente con la clave **nueva** falla con `password authentication failed`, porque PostgreSQL fija la contraseña **solo la primera vez**, al crear la base en el disco vacío. Para cambiarla se usa `ALTER USER` dentro de la base. Vuelve a la clave original y borra el Pod otra vez.

**Si no ves eso:** si el Pod entra en `CrashLoopBackOff` con un error de `initdb` sobre la carpeta de datos, revisa que el volumen se monte en `/var/lib/postgresql` (PostgreSQL 18) y no en `/var/lib/postgresql/data` (versiones anteriores).

---

### Tema 4: Actualizar un StatefulSet: orden inverso, particiones y paralelismo · Experto · 40 min

#### Explicación

Un StatefulSet también se actualiza al cambiar su plantilla, pero con reglas propias (`updateStrategy`):

- **`RollingUpdate`** (por defecto) actualiza los Pods **de uno en uno, del último al primero** (`-2`, `-1`, `-0`), esperando que cada uno esté listo antes de seguir. El `-0`, normalmente el primario, se actualiza el último.
- **`partition: N`**: solo se actualizan los Pods con número **mayor o igual que N**. Sirve para un despliegue *canary*: con `partition: 2` en un StatefulSet de 3, solo el `-2` recibe la versión nueva; si va bien, bajas la partición a 0.
- **`OnDelete`**: no se actualiza nada solo; cada Pod toma la versión nueva cuando lo borras a mano. Control total para bases de datos delicadas.

Y para crear o borrar Pods sin orden (sistemas donde los miembros no dependen entre sí), **`podManagementPolicy: Parallel`** los crea todos a la vez.

#### Ejemplos

```animacion
km08-actualizar
```

![Captura real: con partition 2 solo aurora-nodo-2 pasa a nginx 1.29, y al bajar la partición a 0 el rollout actualiza los demás de uno en uno, esperando que cada uno esté listo](./figures/m08-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Orden inverso | El `-0` (primario) se actualiza el último | El primario se reinicia primero y las réplicas pierden su referencia |
| `partition` | Probar la versión nueva en un solo miembro | Una versión mala llega a todos los miembros |
| `OnDelete` | Tú decides cuándo se actualiza cada Pod | Actualizaciones automáticas en el peor momento |
| `Parallel` | Arranque rápido cuando el orden no importa | Esperas innecesarias en clústeres grandes |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Actualizar solo el último Pod (canary)**

```bash
cd ~/labs/kubernetes/aurora/estado
kubectl patch statefulset aurora-nodo -p '{"spec":{"updateStrategy":{"type":"RollingUpdate","rollingUpdate":{"partition":2}}}}' > /dev/null
kubectl set image statefulset/aurora-nodo nodo=nginx:1.29-alpine > /dev/null
kubectl wait --for=jsonpath='{.spec.containers[0].image}'=nginx:1.29-alpine pod/aurora-nodo-2 --timeout=60s > /dev/null
kubectl wait --for=condition=Ready pod/aurora-nodo-2 --timeout=60s > /dev/null
kubectl get pods -l app=aurora-nodo -o custom-columns=POD:.metadata.name,IMAGEN:.spec.containers[0].image --sort-by=.metadata.name
```

```salida
POD             IMAGEN
aurora-nodo-0   nginx:1.30-alpine
aurora-nodo-1   nginx:1.30-alpine
aurora-nodo-2   nginx:1.29-alpine
```

Solo el `-2` tiene la versión nueva; el `-0` y el `-1` siguen en 1.30.

**Ejemplo 2 · Completar la actualización en orden inverso**

```bash
kubectl patch statefulset aurora-nodo -p '{"spec":{"updateStrategy":{"rollingUpdate":{"partition":0}}}}' > /dev/null
kubectl rollout status statefulset/aurora-nodo --timeout=180s | tail -n 1
kubectl get pods -l app=aurora-nodo -o custom-columns=POD:.metadata.name,IMAGEN:.spec.containers[0].image --sort-by=.metadata.name
kubectl get pods -l app=aurora-nodo -o jsonpath='{range .items[*]}{.metadata.creationTimestamp}{" "}{.metadata.name}{"\n"}{end}' | sort | awk '{print $2}' | grep -v aurora-nodo-2
```

```salida
partitioned roll out complete: 3 new pods have been updated...
POD             IMAGEN
aurora-nodo-0   nginx:1.29-alpine
aurora-nodo-1   nginx:1.29-alpine
aurora-nodo-2   nginx:1.29-alpine
aurora-nodo-1
aurora-nodo-0
```

El último bloque ordena los Pods por hora de creación: primero se recreó el `-1` y al final el `-0`.

**Ejemplo 3 · Creación en paralelo**

`estado/paralelo.yaml`

```yaml
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: aurora-paralelo
spec:
  serviceName: aurora-paralelo
  podManagementPolicy: Parallel   # crear y borrar todos a la vez, sin esperar el orden
  replicas: 3
  selector:
    matchLabels:
      app: aurora-paralelo
  template:
    metadata:
      labels:
        app: aurora-paralelo
    spec:
      terminationGracePeriodSeconds: 1
      containers:
        - name: app
          image: alpine:3.25
          command: ["sleep", "3600"]
```

```bash
kubectl apply -f paralelo.yaml > /dev/null
kubectl rollout status statefulset/aurora-paralelo --timeout=120s > /dev/null
kubectl get pods -l app=aurora-paralelo -o jsonpath='{range .items[*]}{.metadata.creationTimestamp}{"\n"}{end}' | sort -u | wc -l | awk '{print "segundos distintos de creación: " $1}'
kubectl delete -f paralelo.yaml -f nodos.yaml -f cuadernos.yaml -f postgres.yaml > /dev/null
kubectl delete pod cliente psql --now > /dev/null
kubectl delete pvc -l app=aurora-cuaderno > /dev/null; kubectl delete pvc -l app=aurora-db > /dev/null
```

```salida
segundos distintos de creación: 1
```

Los tres Pods nacieron en el mismo segundo (o casi): no hubo espera entre uno y otro.

#### Comprueba que funciona

1. Cambia `updateStrategy` a `OnDelete`, cambia la imagen y comprueba que ningún Pod se actualiza hasta que lo borras.
2. Con `partition: 1`, actualiza la imagen y comprueba que el `-0` es el único que queda en la versión vieja.
3. **Rompe y comprueba · 2 min:** predice qué pasa si la versión nueva no arranca. Con `partition: 0`, cambia la imagen a `nginx:9.99-no-existe`: el `-2` queda en `ImagePullBackOff` y la actualización **se detiene** ahí; el `-1` y el `-0` siguen sanos en la versión anterior. Vuelve con `kubectl rollout undo statefulset/aurora-nodo` (y, si el `-2` no se recupera solo, bórralo).

**Si no ves eso:** si en el ejemplo 1 se actualizan todos, revisa que el `patch` de la partición se aplicó antes de cambiar la imagen (`kubectl get statefulset aurora-nodo -o jsonpath='{.spec.updateStrategy}'`).

**Para ir más allá:** [StatefulSets](https://kubernetes.io/docs/concepts/workloads/controllers/statefulset/) · [Aplicación con estado: tutorial](https://kubernetes.io/docs/tutorials/stateful-application/basic-stateful-set/) · [Imagen oficial de PostgreSQL](https://hub.docker.com/_/postgres) · [CloudNativePG](https://cloudnative-pg.io/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: k8s8-statefulset
pregunta: Para una base de datos que necesita identidad estable y su propio disco por réplica, ¿qué objeto usas?
texto: StatefulSet
pista: Para cargas con estado (stateful).
paso: Un Deployment trata a los Pods como intercambiables, sin identidad.
paso: Un StatefulSet da nombre estable y disco propio a cada réplica.
```

```practica
id: k8s8-deploy-vs
pregunta: ¿Por qué un Deployment normal NO sirve bien para PostgreSQL?
opciones:
- Porque es muy rápido
- [x] Porque sus Pods no tienen identidad ni disco estable, y una BD los necesita
- Porque no permite réplicas
- Porque no usa imágenes
pista: Una BD no es intercambiable como una app sin estado.
paso: El Deployment asume Pods sin estado e intercambiables.
paso: PostgreSQL necesita identidad y disco persistente por instancia: StatefulSet.
```
