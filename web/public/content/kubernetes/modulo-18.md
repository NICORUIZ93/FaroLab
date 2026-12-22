# Módulo 18: GitOps con Argo CD

**Objetivo:** que **Git sea la única forma de cambiar el clúster**: instalar Argo CD, servir un repositorio Git propio dentro del clúster, declarar aplicaciones que se sincronizan solas, ver cómo Argo CD **corrige** los cambios manuales y **borra** lo que sale de Git, y volver atrás con un `git revert`.

Necesitas un clúster local, `kubectl`, Helm (capítulo 15), Kustomize (capítulo 16) y `git`. Trabajas en `~/labs/kubernetes/aurora/gitops`; todos los archivos están completos aquí. Cada salida es la que dio un clúster con Kubernetes 1.37.3, Argo CD 3.6.6 y Gitea 28.4 al ejecutar el ejemplo.

**Vienes de:** [Módulo 17: Observabilidad y depuración](/curso/kubernetes/17).

**Sigues con:** [Módulo 19: Proyecto final: la Tienda Aurora en producción](/curso/kubernetes/19).

## Aprende construyendo

### Tema 1: Qué es GitOps e instalar Argo CD · Intermedio · 40 min

#### Explicación

Hasta ahora cambiabas el clúster con `kubectl apply` o `helm upgrade` desde tu máquina. Eso tiene problemas: nadie sabe con certeza qué está desplegado, los cambios manuales se pierden o se acumulan, y cualquiera con credenciales puede tocar producción.

**GitOps** son cuatro principios:

1. **Declarativo**: el estado deseado está escrito (YAML, Kustomize, Helm).
2. **Versionado en Git**: cada cambio es un commit, con autor, revisión y historial.
3. **Aplicado automáticamente**: un agente **dentro** del clúster lee Git y aplica; nadie ejecuta `kubectl apply` a mano.
4. **Reconciliado continuamente**: si el clúster se desvía de Git, el agente lo detecta y lo corrige.

**Argo CD** es ese agente. Sus piezas principales:

| Componente | Qué hace |
|---|---|
| `argocd-repo-server` | Clona el repositorio y renderiza los manifiestos (YAML, Kustomize o Helm) |
| `argocd-application-controller` | Compara lo renderizado con el clúster y sincroniza |
| `argocd-server` | La API y la interfaz web |
| `Application` (recurso nuevo) | «Este camino de este repositorio va a este namespace» |

#### Ejemplos

```animacion
km18-instalar
```

![Captura real: helm instala Argo CD 3.6.6, sus Pods quedan Running y kubectl api-resources muestra los tipos Application, ApplicationSet y AppProject](./figures/m18-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Agente dentro del clúster | Aplica sin dar credenciales del clúster a cada persona o CI | Cada laptop es una puerta a producción |
| Git como fuente | Historial y revisión de cada cambio | Nadie sabe qué cambió ni quién |
| Reconciliación continua | Corregir derivas | Cambios manuales olvidados |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Instalar Argo CD con Helm**

Desactivamos dos componentes opcionales (inicio de sesión externo y notificaciones) para ahorrar recursos en un clúster local.

```bash
mkdir -p ~/labs/kubernetes/aurora/gitops && cd ~/labs/kubernetes/aurora/gitops
helm repo add argo https://argoproj.github.io/argo-helm > /dev/null
helm install argocd argo/argo-cd --version 10.20.12 -n argocd --create-namespace --set dex.enabled=false --set notifications.enabled=false --wait --timeout 10m | grep -E '^(NAME|STATUS|REVISION)'
kubectl get pods -n argocd --field-selector=status.phase=Running --no-headers | awk '{print $1, $3}' | sed -E 's/-[a-z0-9]{8,10}-[a-z0-9]{5} / /'
```

```salida
NAME: argocd
NAMESPACE: argocd
STATUS: deployed
REVISION: 1
argocd-application-controller-0 Running
argocd-applicationset-controller Running
argocd-redis Running
argocd-repo-server Running
argocd-server Running
```

**Ejemplo 2 · Los tipos nuevos de la API**

```bash
kubectl api-resources --api-group=argoproj.io --no-headers | awk '{print $1, "·", $NF}'
helm list -n argocd -o json | python3 -c "import json, sys; [print('Argo CD', r['app_version'], '· chart', r['chart']) for r in json.load(sys.stdin)]"
```

```salida
applications · Application
applicationsets · ApplicationSet
appprojects · AppProject
Argo CD v3.6.6 · chart argo-cd-10.20.12
```

**Ejemplo 3 · La contraseña inicial y la interfaz web**

```bash
kubectl get secret argocd-initial-admin-secret -n argocd -o jsonpath='{.data.password}' | base64 -d | wc -c | awk '{print "contraseña inicial de admin:", $1, "caracteres"}'
kubectl get service argocd-server -n argocd -o jsonpath='{.spec.ports[*].name}{"\n"}'
```

```salida
contraseña inicial de admin: 16 caracteres
http https
```

Para abrir la interfaz, en otra terminal:

```text
kubectl port-forward service/argocd-server -n argocd 8080:443
```

y entra a `https://localhost:8080` con el usuario `admin` y esa contraseña (el navegador avisa del certificado autofirmado). En un clúster real, cambia la contraseña y borra el Secret inicial.

#### Comprueba que funciona

1. Abre la interfaz web con el `port-forward` y recorre la pantalla de aplicaciones (aún vacía).
2. Ejecuta `kubectl get configmap argocd-cm -n argocd -o yaml | grep reconciliation`: Argo CD revisa Git cada 120 s más un margen aleatorio de hasta 60 s.
3. **Rompe y comprueba · 2 min:** predice qué pasa si creas una `Application` antes de instalar Argo CD en un clúster nuevo. `kubectl apply` falla con `no matches for kind "Application"`: los tipos llegan con la instalación (sus CRD).

**Si no ves eso:** si `helm install` agota el tiempo, mira `kubectl get pods -n argocd`: en máquinas lentas la descarga de imágenes tarda; vuelve a intentarlo con `helm upgrade --install` y el mismo comando.

---

### Tema 2: Un repositorio Git y la primera Application · Experto · 50 min

#### Explicación

Argo CD necesita un repositorio Git que pueda leer. En la vida real es GitHub, GitLab o el de tu empresa; para que el laboratorio no dependa de cuentas externas, montamos **Gitea** (un servidor Git ligero) dentro del propio clúster.

Una **`Application`** dice:

- `source`: repositorio, rama (`targetRevision`) y carpeta (`path`). Si la carpeta tiene un `kustomization.yaml`, Argo CD usa Kustomize; si tiene un `Chart.yaml`, Helm.
- `destination`: clúster y namespace.
- `syncPolicy.automated`: sincronizar sola; `prune: true` borra lo que desaparece de Git; `selfHeal: true` deshace los cambios manuales.

Dos estados a vigilar: **sync** (`Synced` / `OutOfSync`: ¿el clúster coincide con Git?) y **health** (`Healthy` / `Progressing` / `Degraded`: ¿lo desplegado funciona?).

#### Ejemplos

```animacion
km18-application
```

![Captura real: Gitea recibe el repositorio tienda-gitops, la Application tienda-prod pasa a Synced y Healthy, y el Deployment web aparece en tienda-prod con dos réplicas sin ejecutar kubectl apply sobre él](./figures/m18-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `repoURL` + `path` | Qué carpeta de qué repositorio | Argo CD no sabe qué desplegar |
| `CreateNamespace=true` | Crear el namespace de destino | La sincronización falla si no existe |
| `automated` | Sincronizar sin intervención | Hay que pulsar «Sync» en cada cambio |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Gitea dentro del clúster**

`gitops/gitea.yaml`

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: git
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: gitea
  namespace: git
spec:
  selector:
    matchLabels: { app: gitea }
  template:
    metadata:
      labels: { app: gitea }
    spec:
      containers:
        - name: gitea
          image: gitea/gitea:28.4.0-rootless
          env:
            - { name: GITEA__security__INSTALL_LOCK, value: "true" }    # sin asistente de instalación
            - { name: GITEA__database__DB_TYPE, value: sqlite3 }        # base de datos en un archivo
          ports:
            - containerPort: 3000
          readinessProbe:
            httpGet: { path: /api/healthz, port: 3000 }
---
apiVersion: v1
kind: Service
metadata:
  name: gitea
  namespace: git
spec:
  type: LoadBalancer              # accesible desde tu máquina en el puerto 3000
  selector: { app: gitea }
  ports:
    - port: 3000
```

```bash
cd ~/labs/kubernetes/aurora/gitops
kubectl apply -f gitea.yaml > /dev/null
kubectl rollout status deployment/gitea -n git --timeout=180s | tail -n 1
kubectl exec -n git deployment/gitea -- gitea admin user create --username aurora --password 'Aurora-GitOps-2026' --email aurora@example.com --admin --must-change-password=false 2>&1 | tail -n 1
git_ip=$(kubectl get service gitea -n git -o jsonpath='{.status.loadBalancer.ingress[0].ip}{.status.loadBalancer.ingress[0].hostname}')
until curl -sf -o /dev/null "http://$git_ip:3000/api/healthz" || { curl -sf -o /dev/null "http://localhost:3000/api/healthz" && git_ip=localhost; }; do sleep 2; done    # en k3d: por localhost
curl -s -u 'aurora:Aurora-GitOps-2026' -H 'Content-Type: application/json' -d '{"name":"tienda-gitops","default_branch":"main"}' "http://$git_ip:3000/api/v1/user/repos" | python3 -c "import json, sys; r = json.load(sys.stdin); print('repositorio:', r['full_name'], '· clonar desde', r['clone_url'])" | sed "s#http://[^/]*/#http://<gitea>/#"
```

```salida
deployment "gitea" successfully rolled out
New user 'aurora' has been successfully created!
repositorio: aurora/tienda-gitops · clonar desde http://<gitea>/aurora/tienda-gitops.git
```

`git_ip` es la dirección del Service `LoadBalancer` (en Docker Desktop, `localhost`). La contraseña está en el comando solo porque es un laboratorio.

**Ejemplo 2 · El repositorio de la tienda**

El repositorio usa la estructura del capítulo 16: una base y un overlay por entorno.

`gitops/tienda-gitops/base/deployment.yaml`

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 1
  selector:
    matchLabels: { app: web }
  template:
    metadata:
      labels: { app: web }
    spec:
      containers:
        - name: web
          image: traefik/whoami:v1.11.0
          env:
            - { name: WHOAMI_NAME, value: "Tienda Aurora" }
          ports:
            - containerPort: 80
```

`gitops/tienda-gitops/base/service.yaml`

```yaml
apiVersion: v1
kind: Service
metadata:
  name: web
spec:
  selector: { app: web }
  ports:
    - port: 80
```

`gitops/tienda-gitops/base/kustomization.yaml`

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
resources:
  - deployment.yaml
  - service.yaml
```

`gitops/tienda-gitops/overlays/prod/kustomization.yaml`

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
resources:
  - ../../base
replicas:
  - name: web
    count: 2
```

`gitops/tienda-gitops/overlays/dev/kustomization.yaml`

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
resources:
  - ../../base
images:
  - name: traefik/whoami
    newTag: v1.12.0
```

```bash
cd ~/labs/kubernetes/aurora/gitops/tienda-gitops
git init -q -b main
git config user.name "Equipo Aurora"; git config user.email "equipo@aurora.example"
git remote add origin "http://aurora:Aurora-GitOps-2026@$git_ip:3000/aurora/tienda-gitops.git"
git add . && git commit -q -m "Tienda Aurora: base y overlays"
git push -q origin main && echo "subido a Gitea"
git ls-remote origin main | wc -l | awk '{print "ramas main en el servidor:", $1}'
```

```salida
subido a Gitea
ramas main en el servidor: 1
```

**Ejemplo 3 · La primera Application**

`gitops/apps/tienda-prod.yaml`

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: tienda-prod
  namespace: argocd                 # las Applications viven donde está Argo CD
spec:
  project: default
  source:
    repoURL: http://gitea.git.svc:3000/aurora/tienda-gitops.git   # dirección interna del clúster
    targetRevision: main
    path: overlays/prod
  destination:
    server: https://kubernetes.default.svc                        # este mismo clúster
    namespace: tienda-prod
  syncPolicy:
    automated:
      prune: true
      selfHeal: true
    syncOptions:
      - CreateNamespace=true
```

```bash
cd ~/labs/kubernetes/aurora/gitops
kubectl apply -f apps/tienda-prod.yaml
until [ "$(kubectl get application tienda-prod -n argocd -o jsonpath='{.status.sync.status} {.status.health.status}')" = "Synced Healthy" ]; do sleep 3; done
kubectl get application tienda-prod -n argocd -o jsonpath='tienda-prod: {.status.sync.status} · {.status.health.status}{"\n"}'
kubectl get deployment web -n tienda-prod -o jsonpath='web: {.status.readyReplicas} réplicas listas · {.spec.template.spec.containers[0].image}{"\n"}'
```

```salida
application.argoproj.io/tienda-prod created
tienda-prod: Synced · Healthy
web: 2 réplicas listas · traefik/whoami:v1.11.0
```

Nadie aplicó el Deployment: Argo CD clonó el repositorio, renderizó el overlay con Kustomize y lo aplicó.

#### Comprueba que funciona

1. Abre la interfaz web: la aplicación aparece con su árbol Deployment → ReplicaSet → Pods.
2. Ejecuta `kubectl get application tienda-prod -n argocd -o jsonpath='{.status.resources}'` para ver los objetos que gestiona.
3. **Rompe y comprueba · 2 min:** predice qué pasa con un `path` que no existe. Crea una Application igual con `path: overlays/qa`: queda `Unknown` con una condición `ComparisonError` que dice que la ruta no existe. Revisa siempre las condiciones con `kubectl describe application`.

**Si no ves eso:** si se queda en `Unknown`, el `repo-server` no llega a Gitea: comprueba que la `repoURL` use la dirección interna `gitea.git.svc` y no `localhost`.

---

### Tema 3: El ciclo GitOps: cambiar en Git, corregir derivas y borrar · Experto · 45 min

#### Explicación

Con la Application en marcha, el flujo de trabajo cambia:

- **Para cambiar algo**, haces un commit y un push. Argo CD lo detecta en su próxima revisión (hasta unos 3 minutos) o al instante si el servidor Git le avisa con un **webhook**. En el laboratorio forzamos la revisión con la anotación `argocd.argoproj.io/refresh=normal`.
- **Si alguien cambia el clúster a mano** (`kubectl scale`, `kubectl edit`), con `selfHeal` Argo CD lo detecta como **deriva** y lo devuelve a lo que dice Git en segundos.
- **Si un objeto desaparece de Git**, con `prune` Argo CD lo borra del clúster.

Cada sincronización queda en el **historial** de la Application con la revisión de Git que se aplicó.

#### Ejemplos

```animacion
km18-ciclo
```

![Captura real: un commit que sube las réplicas a tres llega al clúster, un kubectl scale manual a cinco es devuelto a tres por selfHeal y quitar el Service de Git lo borra del clúster por prune](./figures/m18-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Commit + push | El único camino de cambio | Cambios sin rastro |
| `selfHeal` | Deshacer derivas | Lo que hay en el clúster deja de coincidir con Git |
| `prune` | Borrar lo que ya no está declarado | Objetos huérfanos que nadie recuerda |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Un cambio por Git**

```bash
cd ~/labs/kubernetes/aurora/gitops/tienda-gitops
sed -i.bak 's/count: 2/count: 3/' overlays/prod/kustomization.yaml && rm overlays/prod/kustomization.yaml.bak
git commit -q -am "prod: tres réplicas" && git push -q origin main
kubectl annotate application tienda-prod -n argocd argocd.argoproj.io/refresh=normal --overwrite > /dev/null
until [ "$(kubectl get application tienda-prod -n argocd -o jsonpath='{.status.operationState.syncResult.revision} {.status.operationState.phase}')" = "$(git rev-parse HEAD) Succeeded" ]; do sleep 2; done
kubectl rollout status deployment/web -n tienda-prod --timeout=90s | tail -n 1
kubectl get deployment web -n tienda-prod -o jsonpath='réplicas en el clúster: {.spec.replicas}{"\n"}'
```

```salida
deployment "web" successfully rolled out
réplicas en el clúster: 3
```

`sed -i.bak` funciona igual en Mac y en Linux (luego se borra la copia `.bak`).

**Ejemplo 2 · Un cambio manual que no dura**

```bash
kubectl scale deployment web -n tienda-prod --replicas=5
sleep 10
kubectl get deployment web -n tienda-prod -o jsonpath='réplicas 10 s después: {.spec.replicas}{"\n"}'
```

```salida
deployment.apps/web scaled
réplicas 10 s después: 3
```

`selfHeal` vio que el clúster ya no coincidía con Git y lo devolvió a 3. En GitOps, el cambio manual no es la forma de escalar: lo es el commit (o un HPA declarado en Git).

**Ejemplo 3 · Quitar algo de Git lo quita del clúster**

```bash
sed -i.bak '/service.yaml/d' base/kustomization.yaml && rm base/kustomization.yaml.bak
git commit -q -am "quitar el Service" && git push -q origin main
kubectl annotate application tienda-prod -n argocd argocd.argoproj.io/refresh=normal --overwrite > /dev/null
until [ "$(kubectl get application tienda-prod -n argocd -o jsonpath='{.status.operationState.syncResult.revision} {.status.operationState.phase}')" = "$(git rev-parse HEAD) Succeeded" ]; do sleep 2; done
until ! kubectl get service web -n tienda-prod > /dev/null 2>&1; do sleep 2; done
kubectl get service web -n tienda-prod 2>&1
kubectl get application tienda-prod -n argocd -o jsonpath='{range .status.history[*]}sincronización {.id}{"\n"}{end}'
```

```salida
Error from server (NotFound): services "web" not found
sincronización 0
sincronización 1
sincronización 2
```

Tres sincronizaciones en el historial: la inicial y una por cada commit.

#### Comprueba que funciona

1. En la interfaz web, abre «History and rollback» de la aplicación y compara las revisiones.
2. Cambia `selfHeal: true` por `false` en la Application, aplícala y repite el `kubectl scale`: ahora la aplicación queda `OutOfSync` y las 5 réplicas se mantienen hasta la próxima sincronización.
3. **Rompe y comprueba · 2 min:** predice qué pasa si haces un push con YAML inválido (por ejemplo, `replicas: tres`). La sincronización falla, la aplicación muestra el error y **el clúster sigue con la última versión buena**. Corrige con otro commit.

**Si no ves eso:** si el bucle `until` no termina, revisa que el push llegó (`git log origin/main --oneline -1`) y vuelve a poner la anotación de refresh.

---

### Tema 4: Volver atrás, varios entornos y buenas prácticas · Experto · 40 min

#### Explicación

- **Volver atrás** en GitOps es **`git revert`**: un commit nuevo que deshace otro. El historial queda completo y Argo CD aplica el resultado como cualquier cambio. (Argo CD también tiene un botón de rollback, pero con `automated` activado la próxima sincronización volvería a lo que dice Git: la verdad está en Git.)
- **Varios entornos**: una Application por overlay, desde el mismo repositorio. Para muchos entornos o clústeres se usa un **ApplicationSet** (genera Applications desde una plantilla) o el patrón **app de apps** (una Application que despliega una carpeta llena de Applications).
- **Buenas prácticas**:
  - repositorio de configuración separado del código de la aplicación;
  - el CI construye la imagen y hace un commit que cambia su etiqueta;
  - ramas protegidas y revisión de cambios (*pull requests*) antes de `main`;
  - Secrets nunca en texto plano en Git: se usan Sealed Secrets, External Secrets u otro gestor.

#### Ejemplos

```animacion
km18-revertir
```

![Captura real: git revert del commit que quitó el Service lo devuelve al clúster, y la Application tienda-dev despliega el overlay de desarrollo con la imagen v1.12.0 junto a producción con v1.11.0](./figures/m18-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `git revert` | Deshacer con historial | Arreglos a mano que no quedan registrados |
| Una Application por entorno | Desplegar cada overlay en su namespace | Entornos que se pisan entre sí |
| Secrets fuera de Git | Seguridad | Contraseñas en el historial para siempre |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Revertir un commit**

```bash
cd ~/labs/kubernetes/aurora/gitops/tienda-gitops
git revert --no-edit HEAD > /dev/null && git push -q origin main
git log --format='%s' -n 4
kubectl annotate application tienda-prod -n argocd argocd.argoproj.io/refresh=normal --overwrite > /dev/null
until kubectl get service web -n tienda-prod > /dev/null 2>&1; do sleep 2; done
kubectl get service web -n tienda-prod -o jsonpath='Service {.metadata.name} de vuelta · puerto {.spec.ports[0].port}{"\n"}'
```

```salida
Revert "quitar el Service"
quitar el Service
prod: tres réplicas
Tienda Aurora: base y overlays
Service web de vuelta · puerto 80
```

**Ejemplo 2 · El entorno de desarrollo**

`gitops/apps/tienda-dev.yaml`

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: tienda-dev
  namespace: argocd
spec:
  project: default
  source:
    repoURL: http://gitea.git.svc:3000/aurora/tienda-gitops.git
    targetRevision: main
    path: overlays/dev                # el mismo repositorio, otro overlay
  destination:
    server: https://kubernetes.default.svc
    namespace: tienda-dev
  syncPolicy:
    automated:
      prune: true
      selfHeal: true
    syncOptions:
      - CreateNamespace=true
```

```bash
cd ~/labs/kubernetes/aurora/gitops
kubectl apply -f apps/tienda-dev.yaml > /dev/null
until [ "$(kubectl get application tienda-dev -n argocd -o jsonpath='{.status.sync.status} {.status.health.status}')" = "Synced Healthy" ]; do sleep 3; done
for app in tienda-dev tienda-prod; do kubectl get deployment web -n $app -o jsonpath="$app: {.spec.replicas} réplicas · {.spec.template.spec.containers[0].image}{'\n'}"; done
kubectl get applications -n argocd -o jsonpath='{range .items[*]}{.metadata.name}: {.status.sync.status} · {.status.health.status}{"\n"}{end}'
```

```salida
tienda-dev: 1 réplicas · traefik/whoami:v1.12.0
tienda-prod: 3 réplicas · traefik/whoami:v1.11.0
tienda-dev: Synced · Healthy
tienda-prod: Synced · Healthy
```

**Ejemplo 3 · Limpiar**

Al borrar una Application, Argo CD **no** borra lo que desplegó, salvo que la Application tenga el *finalizer* `resources-finalizer.argocd.argoproj.io`. Aquí borramos los namespaces nosotros.

```bash
kubectl delete -f apps/ > /dev/null
kubectl get deployment web -n tienda-prod -o name
kubectl delete namespace tienda-dev tienda-prod git > /dev/null
helm uninstall argocd -n argocd > /dev/null && kubectl delete namespace argocd > /dev/null && echo "Argo CD desinstalado"
```

```salida
deployment.apps/web
Argo CD desinstalado
```

El Deployment siguió vivo después de borrar la Application: Argo CD dejó de gestionarlo, pero no lo borró.

#### Comprueba que funciona

1. Agrega el finalizer a `tienda-dev` (`metadata.finalizers: [resources-finalizer.argocd.argoproj.io]`) y bórrala: esta vez el Deployment de desarrollo se borra con ella.
2. Escribe una Application «raíz» cuyo `path` sea la carpeta `apps` (en Git): es el patrón app de apps.
3. **Rompe y comprueba · 2 min:** predice qué pasa si dos Applications despliegan el mismo objeto en el mismo namespace. Apunta `tienda-dev` a `tienda-prod`: las dos se pelean por el Deployment y aparece la advertencia `SharedResourceWarning`. Cada objeto debe tener un solo dueño.

**Si no ves eso:** si `tienda-dev` queda `Progressing` mucho tiempo, mira `kubectl get pods -n tienda-dev`: la imagen nueva puede estar descargándose.

**Para ir más allá:** [Argo CD](https://argo-cd.readthedocs.io/en/stable/) · [Principios de OpenGitOps](https://opengitops.dev/) · [Sincronización automática](https://argo-cd.readthedocs.io/en/stable/user-guide/auto_sync/) · [ApplicationSet](https://argo-cd.readthedocs.io/en/stable/operator-manual/applicationset/) · [Gitea](https://docs.gitea.com/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: k8s18-gitops
pregunta: En GitOps (Argo CD), ¿cuál es la fuente de verdad del estado del clúster?
opciones:
- Lo que alguien aplique a mano con kubectl
- [x] Un repositorio Git: Argo CD sincroniza el clúster con lo declarado en Git
- La base de datos
- El Ingress
pista: Git declara el estado deseado; la herramienta lo aplica.
paso: Aplicar a mano provoca desviaciones no registradas.
paso: Con GitOps, Git es la verdad y Argo CD sincroniza el clúster con él.
```

```practica
id: k8s18-drift
pregunta: Si alguien cambia algo a mano en el clúster y difiere de Git, Argo CD...
opciones:
- Lo ignora
- [x] Detecta la desviación (drift) y puede re-sincronizar al estado de Git
- Borra el repositorio
- Apaga el clúster
pista: Vigila que el clúster coincida con Git.
paso: Argo CD compara el clúster con el estado declarado en Git.
paso: Si hay drift, lo marca y puede devolverlo al estado de Git.
```
