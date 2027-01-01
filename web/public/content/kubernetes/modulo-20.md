# Módulo 20: Proyecto final: la Tienda Aurora en producción

**Objetivo:** juntar todo el curso en un despliegue de calidad de producción: una **base de datos PostgreSQL** con disco propio, una **API REST** sobre ella, entrada por **Ingress**, seguridad **restricted** y **NetworkPolicies**, **autoescalado** y **presupuesto de interrupciones**, todo declarado con **Kustomize**; y operarlo: actualizar sin cortes, sacar copias de seguridad y sobrevivir a la caída de la base de datos.

Necesitas un clúster local con controlador de Ingress y metrics-server, `kubectl` (capítulos 0, 10 y 14) y `curl`. Trabajas en `~/labs/kubernetes/aurora/final`; todos los archivos están completos aquí. Cada salida es la que dio un clúster con Kubernetes 1.37.3 (k3s con Traefik) al ejecutar el ejemplo.

**Vienes de:** [Módulo 19: Operators y CRDs: extender Kubernetes](/curso/kubernetes/19).

## Aprende construyendo

### Tema 1: La arquitectura y la base de datos · Experto · 50 min

#### Explicación

Lo que vas a construir:

```text
            Internet / tu navegador
                     │  http://api.aurora.localhost
                     ▼
        ┌─── Controlador de Ingress (Traefik) ───┐
        │                                        │
        ▼            namespace tienda (restricted)
   Service api ──► Deployment api (PostgREST, 2-4 réplicas, HPA, PDB)
                     │  solo la API puede llegar a la base de datos
                     ▼
   Service bd ──► StatefulSet bd (PostgreSQL 18, PVC de 1 GiB)
```

Cada pieza usa un capítulo del curso:

| Pieza | Capítulos |
|---|---|
| Namespace con Pod Security `restricted` | 6 y 13 |
| PostgreSQL en StatefulSet con `volumeClaimTemplates` | 7 y 8 |
| Secret y script de esquema con generadores de Kustomize | 4 y 16 |
| API con sondas, recursos y sin token de ServiceAccount | 5 y 12 |
| Ingress | 10 |
| NetworkPolicies, HPA y PDB | 13 y 14 |

La API es PostgREST: un servidor que convierte un esquema de PostgreSQL en una API REST, sin escribir código. Cada tabla del esquema `api` es una ruta (`/productos`), y los permisos de PostgreSQL deciden qué se puede leer o escribir.

#### Ejemplos

```animacion
km19-bd
```

![Captura real: kubectl apply -k crea el namespace restricted, el Secret y el ConfigMap con hash, el Service y el StatefulSet; bd-0 queda listo con su PVC y la tabla api.productos tiene tres productos](./figures/m19-tema1-terminal.png)

**Ejemplo 1 · Los archivos de la base de datos**

`final/base/namespace.yaml`

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: tienda
  labels:
    pod-security.kubernetes.io/enforce: restricted   # nada inseguro entra aquí
```

`final/base/bd.env`

```text
POSTGRES_PASSWORD=clave-del-administrador
API_PASSWORD=clave-de-la-api
PGRST_DB_URI=postgres://autenticador:clave-de-la-api@bd:5432/tienda
```

(En un proyecto real este archivo no va a Git; capítulo 16.)

`final/base/esquema.sh`

```sh
#!/bin/sh
# Lo ejecuta la imagen de PostgreSQL la primera vez que crea la base de datos.
set -e
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<SQL
create schema api;
create table api.productos (
  id serial primary key,
  nombre text not null,
  precio integer not null,
  stock integer not null default 0
);
insert into api.productos (nombre, precio, stock) values
  ('Café de origen 500 g', 38000, 25),
  ('Taza de cerámica', 29000, 40),
  ('Prensa francesa', 95000, 8);
-- rol anónimo de la API: solo puede leer productos
create role web_anon nologin;
grant usage on schema api to web_anon;
grant select on api.productos to web_anon;
-- usuario con el que se conecta la API; actúa como web_anon
create role autenticador noinherit login password '$API_PASSWORD';
grant web_anon to autenticador;
SQL
```

`final/base/bd.yaml`

<details>
<summary>Red de seguridad: ver código completo (61 líneas)</summary>

```yaml
apiVersion: v1
kind: Service
metadata:
  name: bd
spec:
  clusterIP: None                  # headless: nombre DNS estable para bd-0
  selector: { app: bd }
  ports:
    - port: 5432
---
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: bd
spec:
  serviceName: bd
  replicas: 1
  selector:
    matchLabels: { app: bd }
  template:
    metadata:
      labels: { app: bd }
    spec:
      automountServiceAccountToken: false
      securityContext:
        runAsNonRoot: true
        runAsUser: 70                # usuario postgres de la imagen Alpine
        runAsGroup: 70
        fsGroup: 70
        seccompProfile: { type: RuntimeDefault }
      containers:
        - name: postgres
          image: postgres:18-alpine
          envFrom:
            - secretRef: { name: bd }          # POSTGRES_PASSWORD y API_PASSWORD
          env:
            - { name: POSTGRES_DB, value: tienda }
          ports:
            - containerPort: 5432
          readinessProbe:
            exec: { command: ["pg_isready", "-U", "postgres", "-d", "tienda"] }
            periodSeconds: 5
          resources:
            requests: { cpu: 100m, memory: 128Mi }
            limits: { memory: 256Mi }
          securityContext:
            allowPrivilegeEscalation: false
            capabilities: { drop: ["ALL"] }
          volumeMounts:
            - { name: datos, mountPath: /var/lib/postgresql }
            - { name: esquema, mountPath: /docker-entrypoint-initdb.d }
      volumes:
        - name: esquema
          configMap: { name: esquema }
  volumeClaimTemplates:
    - metadata:
        name: datos
      spec:
        accessModes: ["ReadWriteOnce"]
        resources:
          requests: { storage: 1Gi }
```

</details>

`final/base/kustomization.yaml`

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
namespace: tienda
resources:
  - namespace.yaml
  - bd.yaml
configMapGenerator:
  - name: esquema
    files:
      - esquema.sh
secretGenerator:
  - name: bd
    envs:
      - bd.env
```

**Ejemplo 2 · Desplegar la base de datos**

```bash
cd ~/labs/kubernetes/aurora/final
kubectl apply -k base
kubectl rollout status statefulset/bd -n tienda --timeout=180s | tail -n 1
kubectl get pvc -n tienda -o jsonpath='{range .items[*]}{.metadata.name}: {.status.phase} · {.spec.resources.requests.storage}{"\n"}{end}'
```

```salida
namespace/tienda created
configmap/esquema-522mfc42b8 created
secret/bd-544856cm72 created
service/bd created
statefulset.apps/bd created
partitioned roll out complete: 1 new pods have been updated...
datos-bd-0: Bound · 1Gi
```

**Ejemplo 3 · Comprobar los datos y los permisos**

```bash
kubectl exec -n tienda bd-0 -- psql -U postgres -d tienda -c 'select nombre, precio, stock from api.productos order by id'
kubectl exec -n tienda bd-0 -- psql -U postgres -d tienda -tAc "select string_agg(privilege_type, ', ') from information_schema.role_table_grants where grantee = 'web_anon'"
kubectl exec -n tienda bd-0 -- id
```

```salida
        nombre        | precio | stock 
----------------------+--------+-------
 Café de origen 500 g |  38000 |    25
 Taza de cerámica     |  29000 |    40
 Prensa francesa      |  95000 |     8
(3 rows)

SELECT
uid=70(postgres) gid=70(postgres) groups=70(postgres)
```

`web_anon` solo tiene `SELECT`, y PostgreSQL corre como el usuario 70, no como root.

#### Comprueba que funciona

1. Ejecuta `kubectl get pod bd-0 -n tienda -o jsonpath='{.spec.securityContext}'` y compáralo con los requisitos de `restricted` (capítulo 13).
2. Entra a `psql` con `kubectl exec -it -n tienda bd-0 -- psql -U postgres -d tienda` y lista las tablas del esquema con `\dt api.*`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si quitas `runAsUser: 70` del StatefulSet. Aplica: el Pod no arranca (`CreateContainerConfigError`), porque la imagen corre como root y `runAsNonRoot` lo impide. Vuelve a ponerlo.

**Si no ves eso:** si `bd-0` queda `Pending`, mira `kubectl get pvc -n tienda`: tu clúster necesita una StorageClass por defecto (capítulo 7).

---

### Tema 2: La API y la entrada HTTP · Experto · 45 min

#### Explicación

PostgREST lee su configuración de variables de entorno:

| Variable | Valor | Para qué |
|---|---|---|
| `PGRST_DB_URI` | desde el Secret | Cómo conectarse (usuario `autenticador`) |
| `PGRST_DB_SCHEMAS` | `api` | Qué esquema publicar |
| `PGRST_DB_ANON_ROLE` | `web_anon` | Con qué rol atender peticiones sin autenticar |
| `PGRST_ADMIN_SERVER_PORT` | `3001` | Puerto de salud: `/live` (vive) y `/ready` (conectado a la base) |

La imagen de PostgREST no tiene shell y corre bien sin root con el sistema de archivos de solo lectura: cumple `restricted` sin esfuerzo.

La API acepta filtros en la URL: `?precio=lt.50000` (precio menor que 50 000), `?select=nombre,precio` (solo esas columnas), `?order=precio.desc`.

#### Ejemplos

```animacion
km19-api
```

![Captura real: la API con dos réplicas listas responde por el Ingress con los productos ordenados por precio, filtra los de menos de 50 000 y rechaza la escritura con permission denied](./figures/m19-tema2-terminal.png)

**Ejemplo 1 · La API**

`final/base/api.yaml`

<details>
<summary>Red de seguridad: ver código completo (67 líneas)</summary>

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
spec:
  replicas: 2
  minReadySeconds: 5                           # un Pod nuevo cuenta como disponible tras 5 s listo
  selector:
    matchLabels: { app: api }
  template:
    metadata:
      labels: { app: api }
    spec:
      automountServiceAccountToken: false      # no habla con la API de Kubernetes
      securityContext:
        runAsNonRoot: true
        runAsUser: 1000
        seccompProfile: { type: RuntimeDefault }
      containers:
        - name: postgrest
          image: postgrest/postgrest:v16.7
          env:
            - name: PGRST_DB_URI
              valueFrom: { secretKeyRef: { name: bd, key: PGRST_DB_URI } }
            - { name: PGRST_DB_SCHEMAS, value: api }
            - { name: PGRST_DB_ANON_ROLE, value: web_anon }
            - { name: PGRST_ADMIN_SERVER_PORT, value: "3001" }
          ports:
            - containerPort: 3000
          readinessProbe:
            httpGet: { path: /ready, port: 3001 }
          livenessProbe:
            httpGet: { path: /live, port: 3001 }
          lifecycle:
            preStop:
              sleep: { seconds: 5 }            # da tiempo a que el Ingress deje de enviarle peticiones
          resources:
            requests: { cpu: 50m, memory: 32Mi }
            limits: { memory: 128Mi }
          securityContext:
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
            capabilities: { drop: ["ALL"] }
---
apiVersion: v1
kind: Service
metadata:
  name: api
spec:
  selector: { app: api }
  ports:
    - port: 80
      targetPort: 3000
---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: api
spec:
  rules:
    - host: api.aurora.localhost
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service: { name: api, port: { number: 80 } }
```

</details>

Agrega `api.yaml` a los recursos de la base:

`final/base/kustomization.yaml`

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
namespace: tienda
resources:
  - namespace.yaml
  - bd.yaml
  - api.yaml
configMapGenerator:
  - name: esquema
    files:
      - esquema.sh
secretGenerator:
  - name: bd
    envs:
      - bd.env
```

```bash
cd ~/labs/kubernetes/aurora/final
kubectl apply -k base | grep created
kubectl rollout status deployment/api -n tienda --timeout=120s | tail -n 1
```

```salida
service/api created
deployment.apps/api created
ingress.networking.k8s.io/api created
deployment "api" successfully rolled out
```

**Ejemplo 2 · Consultar por el Ingress**

`entrada` es la dirección del controlador de Ingress, como en el capítulo 10 (en Docker Desktop o k3d, `localhost`).

```bash
entrada=$(kubectl get svc -A -l app.kubernetes.io/name=traefik -o jsonpath='{.items[0].status.loadBalancer.ingress[0].ip}{.items[0].status.loadBalancer.ingress[0].hostname}')
curl -s -m 3 -o /dev/null "http://$entrada/" || entrada=localhost    # en k3d la IP del balanceador no se ve desde tu máquina: se entra por localhost
for i in $(seq 30); do curl -sf -o /dev/null -H 'Host: api.aurora.localhost' "http://$entrada/productos" && break; sleep 1; done
curl -s -H 'Host: api.aurora.localhost' "http://$entrada/productos?select=nombre,precio&order=precio"; echo
curl -s -H 'Host: api.aurora.localhost' "http://$entrada/productos?precio=lt.50000&select=nombre"; echo
```

```salida
[{"nombre":"Taza de cerámica","precio":29000}, 
 {"nombre":"Café de origen 500 g","precio":38000}, 
 {"nombre":"Prensa francesa","precio":95000}]
[{"nombre":"Café de origen 500 g"}, 
 {"nombre":"Taza de cerámica"}]
```

**Ejemplo 3 · Solo lectura, como se diseñó**

```bash
curl -s -o /dev/null -w 'POST /productos → HTTP %{http_code}\n' -X POST -H 'Host: api.aurora.localhost' -H 'Content-Type: application/json' -d '{"nombre":"Molinillo","precio":120000}' "http://$entrada/productos"
curl -s -X POST -H 'Host: api.aurora.localhost' -H 'Content-Type: application/json' -d '{"nombre":"Molinillo","precio":120000}' "http://$entrada/productos" | python3 -c "import json, sys; print(json.load(sys.stdin)['message'])"
```

```salida
POST /productos → HTTP 401
permission denied for table productos
```

Los permisos viven en la base de datos: el rol `web_anon` no tiene `INSERT`, así que la API lo rechaza.

#### Comprueba que funciona

1. Abre `http://api.aurora.localhost/productos` en el navegador si tu controlador está en `localhost`.
2. Pide `"/productos?order=precio.desc&limit=1"`: el producto más caro.
3. **Rompe y comprueba · 2 min:** predice qué pasa con la API si la base de datos no está. Escala `bd` a 0 réplicas: las réplicas de la API pasan a `0/1 READY` (la readiness en `/ready` falla) y el Ingress responde con error. Vuelve a escalar a 1: se recuperan solas.

**Si no ves eso:** si `curl` no responde, revisa `kubectl get ingress -n tienda` y que `$entrada` no esté vacía.

---

### Tema 3: Endurecer para producción: red, escalado y presupuesto · Experto · 45 min

#### Explicación

Faltan tres capas:

1. **NetworkPolicies**: denegar toda la entrada en `tienda` y abrir solo dos caminos: el controlador de Ingress → la API (puerto 3000), y la API → la base de datos (puerto 5432). Nadie más llega a PostgreSQL.
2. **HPA**: de 2 a 4 réplicas de la API según CPU.
3. **PDB**: al menos 1 réplica de la API siempre disponible durante un mantenimiento.

El controlador de Ingress de k3s (Traefik) vive en `kube-system`. Si el tuyo está en otro namespace (por ejemplo `ingress-nginx`), cambia ese nombre en la política.

#### Ejemplos

```animacion
km19-produccion
```

![Captura real: con las políticas de red la API sigue respondiendo por el Ingress, un Pod de otro namespace ya no llega a PostgreSQL, y el HPA y el PDB de la API quedan activos](./figures/m19-tema3-terminal.png)

**Ejemplo 1 · Las políticas de red**

`final/base/red.yaml`

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: denegar-entrada
spec:
  podSelector: {}
  policyTypes: ["Ingress"]
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: api-desde-ingress
spec:
  podSelector:
    matchLabels: { app: api }
  policyTypes: ["Ingress"]
  ingress:
    - from:
        - namespaceSelector:
            matchLabels: { kubernetes.io/metadata.name: kube-system }   # donde vive Traefik
      ports:
        - { protocol: TCP, port: 3000 }
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: bd-desde-api
spec:
  podSelector:
    matchLabels: { app: bd }
  policyTypes: ["Ingress"]
  ingress:
    - from:
        - podSelector:
            matchLabels: { app: api }
      ports:
        - { protocol: TCP, port: 5432 }
```

`final/base/escalado.yaml`

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: api
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: api
  minReplicas: 2
  maxReplicas: 4
  metrics:
    - type: Resource
      resource:
        name: cpu
        target: { type: Utilization, averageUtilization: 70 }
---
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: api
spec:
  minAvailable: 1
  selector:
    matchLabels: { app: api }
```

`final/base/kustomization.yaml`

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
namespace: tienda
resources:
  - namespace.yaml
  - bd.yaml
  - api.yaml
  - red.yaml
  - escalado.yaml
configMapGenerator:
  - name: esquema
    files:
      - esquema.sh
secretGenerator:
  - name: bd
    envs:
      - bd.env
```

```bash
cd ~/labs/kubernetes/aurora/final
kubectl apply -k base | grep created
kubectl get networkpolicy -n tienda -o jsonpath='{range .items[*]}{.metadata.name}{"\n"}{end}'
```

```salida
poddisruptionbudget.policy/api created
horizontalpodautoscaler.autoscaling/api created
networkpolicy.networking.k8s.io/api-desde-ingress created
networkpolicy.networking.k8s.io/bd-desde-api created
networkpolicy.networking.k8s.io/denegar-entrada created
api-desde-ingress
bd-desde-api
denegar-entrada
```

**Ejemplo 2 · Comprobar los caminos**

```bash
sleep 5
curl -s -o /dev/null -w 'Ingress → API: HTTP %{http_code}\n' -H 'Host: api.aurora.localhost' "http://$entrada/productos"
kubectl run intruso --image=alpine:3.25 --restart=Never --command -- sleep 3600 > /dev/null
kubectl wait --for=condition=Ready pod/intruso --timeout=60s > /dev/null
kubectl exec intruso -- sh -c 'nc -z -w 3 bd-0.bd.tienda.svc.cluster.local 5432 && echo "otro namespace → bd: abierto" || echo "otro namespace → bd: bloqueado"'
kubectl exec intruso -- sh -c 'nc -z -w 3 api.tienda.svc.cluster.local 80 && echo "otro namespace → API directa: abierto" || echo "otro namespace → API directa: bloqueado"'
kubectl delete pod intruso --grace-period=1 > /dev/null
```

```salida
Ingress → API: HTTP 200
otro namespace → bd: bloqueado
otro namespace → API directa: bloqueado
```

La única puerta a la tienda es el Ingress; la base de datos solo habla con la API.

**Ejemplo 3 · Escalado y presupuesto**

```bash
until kubectl get hpa api -n tienda -o jsonpath='{.status.currentMetrics[0].resource.current.averageUtilization}' | grep -q .; do sleep 5; done
kubectl get hpa api -n tienda -o jsonpath='HPA: {.spec.minReplicas}-{.spec.maxReplicas} réplicas · ahora {.status.currentReplicas}{"\n"}'
kubectl get pdb api -n tienda -o jsonpath='PDB: mínimo {.spec.minAvailable} · interrupciones permitidas {.status.disruptionsAllowed}{"\n"}'
```

```salida
HPA: 2-4 réplicas · ahora 2
PDB: mínimo 1 · interrupciones permitidas 1
```

#### Comprueba que funciona

1. Ejecuta `kubectl describe networkpolicy bd-desde-api -n tienda` y lee la regla.
2. Genera carga contra la API (como en el capítulo 14) y mira cómo el HPA sube réplicas.
3. **Rompe y comprueba · 2 min:** predice qué pasa si borras la política `api-desde-ingress`. Hazlo: el Ingress responde con error (`504` o `502`), porque `denegar-entrada` bloquea también al controlador. Vuelve a aplicar con `kubectl apply -k base`.

**Si no ves eso:** si el Ingress deja de responder con las políticas, tu controlador no está en `kube-system`: busca su namespace con `kubectl get pods -A | grep -i -E 'traefik|ingress'` y cámbialo en `api-desde-ingress`.

---

### Tema 4: Operar: actualizar sin cortes, copias de seguridad y caídas · Experto · 50 min

#### Explicación

Desplegar es el principio. Operar es:

- **Actualizar sin cortes**: el Deployment cambia los Pods de a uno, y la readiness evita mandar tráfico a uno que no está listo (capítulo 2). Pero hay otra mitad: cuando un Pod viejo se apaga, el Ingress tarda unos segundos en enterarse y aún le envía peticiones, que fallan con `502` o `504`. Por eso la API tiene `preStop: sleep` (el Pod sigue atendiendo 5 s antes de apagarse) y `minReadySeconds` (no se apaga el siguiente Pod viejo hasta que el nuevo lleva 5 s listo). Lo medimos haciendo peticiones durante toda la actualización.
- **Copias de seguridad**: `pg_dump` dentro del Pod, guardado fuera del clúster. En producción se automatiza con un CronJob (capítulo 9) que sube el archivo a un almacenamiento externo.
- **Recuperarse de caídas**: si el Pod de la base de datos muere, el StatefulSet lo recrea con el mismo nombre y el mismo disco: los datos siguen ahí.

#### Ejemplos

```animacion
km19-operar
```

![Captura real: la actualización de PostgREST a v16.8 atiende las 60 peticiones de la prueba sin un solo error, pg_dump guarda la copia en tu máquina, y tras borrar bd-0 el StatefulSet lo recrea y la API devuelve los mismos tres productos](./figures/m19-tema4-terminal.png)

**Ejemplo 1 · Actualizar la API sin cortes**

`images` de Kustomize (capítulo 16) cambia la versión sin tocar `api.yaml`:

`final/base/kustomization.yaml`

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
namespace: tienda
resources:
  - namespace.yaml
  - bd.yaml
  - api.yaml
  - red.yaml
  - escalado.yaml
images:
  - name: postgrest/postgrest
    newTag: v16.8                   # la versión nueva
configMapGenerator:
  - name: esquema
    files:
      - esquema.sh
secretGenerator:
  - name: bd
    envs:
      - bd.env
```

```bash
cd ~/labs/kubernetes/aurora/final
( for i in $(seq 60); do curl -s -o /dev/null -w '%{http_code}\n' -H 'Host: api.aurora.localhost' "http://$entrada/productos"; sleep 0.5; done > /tmp/codigos.txt ) & sleep 2; kubectl apply -k base | grep deployment; kubectl rollout status deployment/api -n tienda --timeout=120s | tail -n 1; wait
sort /tmp/codigos.txt | uniq -c | sed -E 's/^ +//' | awk '{print $1, "respuestas HTTP", $2}'
kubectl get deployment api -n tienda -o jsonpath='{.spec.template.spec.containers[0].image}{"\n"}'
```

```salida
deployment.apps/api configured
deployment "api" successfully rolled out
60 respuestas HTTP 200
postgrest/postgrest:v16.8
```

Sesenta peticiones durante la actualización, todas `200`.

**Ejemplo 2 · Una copia de seguridad**

```bash
kubectl exec -n tienda bd-0 -- pg_dump -U postgres -d tienda --schema=api > copia-tienda.sql
grep -c 'CREATE TABLE' copia-tienda.sql | awk '{print "tablas en la copia:", $1}'
sed -n '/^COPY api.productos/,/^\\\./p' copia-tienda.sql | sed '1d;$d' | wc -l | awk '{print "productos en la copia:", $1}'
```

```salida
tablas en la copia: 1
productos en la copia: 3
```

La copia queda en tu máquina, fuera del clúster: si el clúster desaparece, se restaura con `psql < copia-tienda.sql` en una base nueva.

**Ejemplo 3 · La base de datos se cae**

```bash
kubectl delete pod bd-0 -n tienda
kubectl wait --for=condition=Ready pod/bd-0 -n tienda --timeout=180s > /dev/null
until curl -sf -o /dev/null -H 'Host: api.aurora.localhost' "http://$entrada/productos"; do sleep 2; done
curl -s -H 'Host: api.aurora.localhost' "http://$entrada/productos?select=nombre&order=id" | python3 -c "import json, sys; print('productos después de la caída:', len(json.load(sys.stdin)))"
kubectl get pvc -n tienda -o jsonpath='disco: {.items[0].metadata.name} · {.items[0].status.phase}{"\n"}' 
kubectl delete namespace tienda > /dev/null && echo "tienda desinstalada"
```

```salida
pod "bd-0" deleted from tienda namespace
productos después de la caída: 3
disco: datos-bd-0 · Bound
tienda desinstalada
```

Mismo nombre, mismo disco, mismos datos; y la API se reconectó sola. Borrar el namespace borra también los PVC: por eso existe la copia de seguridad.

**Lista de verificación de producción** (todo lo que tiene este proyecto):

| Área | Hecho |
|---|---|
| Configuración declarada y versionable | Kustomize con generadores; lista para Argo CD (capítulo 18) |
| Seguridad de Pods | `restricted`, sin root, sin token de ServiceAccount |
| Red | Denegar por defecto, dos caminos abiertos |
| Disponibilidad | 2+ réplicas, sondas, HPA, PDB |
| Datos | Disco persistente y copia de seguridad fuera del clúster |
| Secretos | Generados desde un archivo fuera de Git |

#### Comprueba que funciona

1. Pon este proyecto en el repositorio GitOps del capítulo 18 y crea una Application que lo despliegue.

2. **Rompe y comprueba · 2 min:** predice qué pasa si en la actualización pones una versión que no existe (`newTag: v99`). Aplica mientras haces peticiones: siguen respondiendo `200`, porque el Deployment no quita Pods viejos hasta que los nuevos estén listos, y estos nunca lo están (`ImagePullBackOff`). Vuelve atrás con `kubectl rollout undo deployment/api -n tienda` o corrigiendo la etiqueta.

**Si no ves eso:** si aparece algún `502` o `504` en el ejemplo 1, revisa que la API tenga `readinessProbe`, `preStop` y al menos 2 réplicas antes de actualizar. (Sin `preStop` ni `minReadySeconds`, en nuestra primera prueba 2 de las 60 peticiones fallaron.)

**Para ir más allá:** [PostgREST](https://docs.postgrest.org/) · [Imagen oficial de PostgreSQL](https://hub.docker.com/_/postgres) · [Buenas prácticas de configuración](https://kubernetes.io/docs/concepts/configuration/overview/) · [Lista de verificación de producción](https://kubernetes.io/docs/setup/production-environment/)

### Tema 5: Copias de seguridad del clúster con Velero · Experto · 50 min

#### Explicación

Git guarda tus manifiestos, pero no lo que se creó a mano ni el estado del clúster. **Velero** copia los objetos de Kubernetes a un almacenamiento de objetos (S3 o compatible) y los **restaura**.

Una copia que nunca se ha restaurado no cuenta: aquí borrarás un namespace y lo recuperarás. El contenido de los volúmenes de disco requiere además instantáneas o copia de archivos, que esta práctica no cubre. El S3 local es Floci.

#### Ejemplos

```animacion
k8x-velero
```

**Preparación** (usa tu clúster local del módulo 0 y Helm)

```bash
mkdir -p ~/labs/k8s/extra/velero && cd ~/labs/k8s/extra/velero
```

Instala la CLI de Velero desde sus *releases* (o `brew install velero`).

`s3.yaml`

```yaml
apiVersion: apps/v1
kind: Deployment
metadata: { name: s3, namespace: velero }
spec:
  selector: { matchLabels: { app: s3 } }
  template:
    metadata: { labels: { app: s3 } }
    spec:
      enableServiceLinks: false
      containers: [{ name: floci, image: "floci/floci:latest", ports: [{ containerPort: 4566 }] }]
---
apiVersion: v1
kind: Service
metadata: { name: s3, namespace: velero }
spec:
  selector: { app: s3 }
  ports: [{ port: 4566 }]
---
apiVersion: batch/v1
kind: Job
metadata: { name: crear-bucket, namespace: velero }
spec:
  template:
    spec:
      restartPolicy: OnFailure
      containers:
        - name: aws
          image: amazon/aws-cli:2.32.0
          env:
            - { name: AWS_ACCESS_KEY_ID, value: test }
            - { name: AWS_SECRET_ACCESS_KEY, value: test }
            - { name: AWS_DEFAULT_REGION, value: us-east-1 }
          args: ["--endpoint-url", "http://s3:4566", "s3", "mb", "s3://respaldos"]
```

```bash
kubectl create ns velero
kubectl apply -f s3.yaml
kubectl -n velero wait --for=condition=complete job/crear-bucket --timeout=300s
printf '[default]\naws_access_key_id=test\naws_secret_access_key=test\n' > cred.txt
velero install --provider aws --plugins velero/velero-plugin-for-aws:v1.14.0 --bucket respaldos --secret-file cred.txt --use-volume-snapshots=false --backup-location-config region=us-east-1,s3ForcePathStyle=true,s3Url=http://s3.velero.svc:4566
kubectl -n velero rollout status deploy/velero
```

Respalda, borra y restaura:

```bash
kubectl create ns tienda
kubectl -n tienda create configmap precios --from-literal=cafe=12000
velero backup create antes --include-namespaces tienda --wait
kubectl delete ns tienda
velero restore create --from-backup antes --wait
kubectl -n tienda get configmap precios -o jsonpath='{.data.cafe}'
```

```salida
Backup completed with status: Completed.
12000
```

#### Comprueba que funciona

1. El ConfigMap vuelve con `12000` después de borrar el namespace.
2. **Rompe y comprueba · 3 min:** `velero backup create mal --include-namespaces no-existe` y luego `velero backup get`: queda `PartiallyFailed` y no copia nada.

**Si no ves eso:** `velero backup-location get` debe decir `Available`. Un `delete ns` atascado en `Terminating` suele deberse a un `apiservice` caído: `kubectl get apiservices`.

### Tema 6: kubeadm: crear y actualizar un clúster · Experto · 45 min

#### Explicación

En servicios administrados el proveedor actualiza el plano de control. En servidores propios se usa **kubeadm**: `kubeadm init` crea el primer nodo de control y `kubeadm join` une los demás.

Kubernetes publica versiones menores varias veces al año y cada una tiene soporte limitado. Reglas: subir **una versión menor cada vez**, copiar **etcd** antes, actualizar el plano de control antes que los nodos y vaciar cada nodo (`drain`) antes de tocarlo. Necesitas máquinas Linux reales o virtuales; **estos comandos no se ejecutaron al preparar la lección**, sigue la documentación oficial de tu versión.

#### Ejemplos

```animacion
k8x-kubeadm
```

**1. Plano de control** (instala primero el paquete `kubeadm` de la versión nueva):

`plano.sh`

```bash
sudo kubeadm upgrade plan
sudo kubeadm upgrade apply v1.35.0
```

**2. Cada nodo**, uno por uno:

`nodo.sh`

```bash
kubectl drain nodo-1 --ignore-daemonsets --delete-emptydir-data
sudo kubeadm upgrade node
# actualiza kubelet y kubectl con tu gestor de paquetes
sudo systemctl daemon-reload && sudo systemctl restart kubelet
kubectl uncordon nodo-1
```

**3. Lo que sí puedes practicar en tu clúster local:** vaciar de trabajo nuevo un nodo y volver a abrirlo (la primera línea guarda en `NODO` el nombre de tu primer nodo, el que muestra `kubectl get nodes`).

```bash
NODO=$(kubectl get nodes -o jsonpath='{.items[0].metadata.name}')
kubectl cordon $NODO > /dev/null
kubectl run prueba --image=alpine:3.25 --restart=Never -- sleep 60 > /dev/null
sleep 3
kubectl get pod prueba --no-headers
kubectl uncordon $NODO > /dev/null
kubectl wait --for=condition=Ready pod/prueba --timeout=120s > /dev/null
kubectl get pod prueba
```

```salida
prueba   0/1     Pending
prueba   1/1     Running
```

#### Comprueba que funciona

1. anota el orden sin mirar: plan, apply, drain, upgrade node, reiniciar kubelet, uncordon.
2. **Rompe y comprueba · 3 min:** con el nodo en `cordon`, el Pod nuevo queda `Pending`; arranca en cuanto haces `uncordon`.

**Si no ves eso:** si `drain` se queda esperando, un `PodDisruptionBudget` lo está protegiendo.

## Autoevaluación del capítulo

```practica
id: k8s19-final
pregunta: Para que la Tienda Aurora no sufra cortes al actualizar y aguante picos, combinas...
opciones:
- Un solo Pod sin probes
- [x] Deployment con rolling update, readiness probes y un HPA
- Un Pod suelto
- Solo un Service
pista: Actualización sin cortes + salud + autoescalado.
paso: El rolling update con readiness evita enviar tráfico a Pods no listos.
paso: El HPA añade réplicas en los picos; juntos dan continuidad.
```

```practica
id: k8s19-bd
pregunta: En producción, PostgreSQL de la tienda debe desplegarse como...
opciones:
- Un Deployment sin volúmenes
- [x] Un StatefulSet con almacenamiento persistente (PVC)
- Un CronJob
- Un ConfigMap
pista: Estado + disco estable.
paso: Una BD necesita identidad y disco por réplica.
paso: StatefulSet + PVC le dan persistencia y estabilidad.
```
