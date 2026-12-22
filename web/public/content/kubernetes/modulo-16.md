# Módulo 16: Kustomize: una base y un ajuste por entorno

**Objetivo:** mantener la configuración de varios entornos sin plantillas ni copias: una **base** con el YAML normal de la aplicación y **overlays** que solo describen las diferencias (namespace, réplicas, imagen, recursos), **generadores** de ConfigMaps y Secrets que reinician los Pods cuando cambian, y **componentes** reutilizables, todo con `kubectl` y sin instalar nada más.

Necesitas un clúster local y `kubectl` (capítulo 0); Kustomize viene incluido en `kubectl`. Trabajas en `~/labs/kubernetes/aurora/kustomize`; todos los archivos están completos aquí. Cada salida es la que dio un clúster con Kubernetes 1.37.3 (Kustomize 5.8) al ejecutar el ejemplo.

**Vienes de:** [Módulo 15: Helm: paquetes de Kubernetes](/curso/kubernetes/15).

**Sigues con:** [Módulo 17: Observabilidad y depuración](/curso/kubernetes/17).

## Aprende construyendo

### Tema 1: La base: YAML normal y un kustomization.yaml · Intermedio · 35 min

#### Explicación

Helm (capítulo 15) **genera** YAML a partir de plantillas. Kustomize hace lo contrario: parte de **YAML válido y normal** y le aplica **transformaciones** declaradas en un archivo `kustomization.yaml`. No hay `{{ }}`: lo que ves es Kubernetes puro.

Un `kustomization.yaml` dice:

- `resources`: qué archivos (o carpetas) incluir;
- transformaciones para todos ellos: `labels`, `namespace`, `namePrefix`, `images`, `replicas`, `patches`…;
- generadores: `configMapGenerator`, `secretGenerator`.

Dos comandos:

| Comando | Qué hace |
|---|---|
| `kubectl kustomize <carpeta>` | Muestra el YAML final, sin tocar el clúster |
| `kubectl apply -k <carpeta>` | Lo aplica (`-k` en vez de `-f`) |

#### Ejemplos

```animacion
km16-base
```

![Captura real: kubectl kustomize muestra la base con la etiqueta común en metadata y en el selector, y kubectl apply -k crea el ConfigMap con sufijo hash, el Service y el Deployment](./figures/m16-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `resources` | La lista de lo que forma la aplicación | Objetos que no se aplican |
| `labels` con `includeSelectors` | Una etiqueta común también en los selectores | Selectores desalineados entre Service y Deployment |
| `kubectl kustomize` | Revisar el resultado antes de aplicarlo | Sorpresas en el clúster |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Los archivos de la base**

`kustomize/base/deployment.yaml`

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 2
  selector:
    matchLabels: { app: web }
  template:
    metadata:
      labels: { app: web }
    spec:
      containers:
        - name: web
          image: traefik/whoami:v1.11.0
          envFrom:
            - configMapRef:
                name: web-config        # Kustomize le agregará el sufijo hash
          ports:
            - containerPort: 80
```

`kustomize/base/service.yaml`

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

`kustomize/base/kustomization.yaml`

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
resources:
  - deployment.yaml
  - service.yaml
labels:
  - pairs:
      app.kubernetes.io/part-of: tienda-aurora
    includeSelectors: true        # también en selector y plantilla de Pods
configMapGenerator:
  - name: web-config
    literals:
      - WHOAMI_NAME=Tienda Aurora
```

```bash
cd ~/labs/kubernetes/aurora/kustomize
kubectl kustomize base | grep -E '^kind:|^  name:|part-of|WHOAMI_NAME|image:|configMapRef'
```

```salida
  WHOAMI_NAME: Tienda Aurora
kind: ConfigMap
    app.kubernetes.io/part-of: tienda-aurora
  name: web-config-25fg29gdg8
kind: Service
    app.kubernetes.io/part-of: tienda-aurora
  name: web
    app.kubernetes.io/part-of: tienda-aurora
kind: Deployment
    app.kubernetes.io/part-of: tienda-aurora
  name: web
      app.kubernetes.io/part-of: tienda-aurora
        app.kubernetes.io/part-of: tienda-aurora
        - configMapRef:
        image: traefik/whoami:v1.11.0
```

**Ejemplo 2 · Aplicar la base**

```bash
kubectl create namespace tienda-base > /dev/null
kubectl apply -k base -n tienda-base
kubectl rollout status deployment/web -n tienda-base --timeout=90s | tail -n 1
```

```salida
configmap/web-config-25fg29gdg8 created
service/web created
deployment.apps/web created
deployment "web" successfully rolled out
```

El ConfigMap se llama `web-config-<hash>`: el hash sale de su contenido, y Kustomize reescribió la referencia del Deployment para apuntar a él.

**Ejemplo 3 · Comprobar el resultado**

```bash
kubectl get deployment web -n tienda-base -o jsonpath='{.spec.selector.matchLabels}{"\n"}'
kubectl run cliente -n tienda-base --image=curlimages/curl:8.24.0 --command -- sleep 3600 > /dev/null
kubectl wait --for=condition=Ready pod/cliente -n tienda-base --timeout=60s > /dev/null
kubectl exec -n tienda-base cliente -- curl -s http://web | grep '^Name:'
kubectl delete namespace tienda-base > /dev/null
```

```salida
{"app":"web","app.kubernetes.io/part-of":"tienda-aurora"}
Name: Tienda Aurora
```

`traefik/whoami` muestra en `Name:` la variable `WHOAMI_NAME`, que llegó desde el ConfigMap generado. Para borrar exactamente lo que una carpeta define existe `kubectl delete -k`; aquí borramos el namespace de prueba entero.

#### Comprueba que funciona

1. Ejecuta `kubectl kustomize base > base.yaml` y abre el archivo: es YAML normal que podrías aplicar con `-f`.
2. Agrega `namePrefix: aurora-` a la base y mira con `kubectl kustomize base` que también cambia la referencia al ConfigMap.
3. **Rompe y comprueba · 2 min:** predice qué pasa si un archivo de `resources` no existe. Agrega `- ingress.yaml` a la lista: `kubectl kustomize base` falla con `accumulating resources` y el nombre del archivo. Kustomize no aplica nada a medias.

**Si no ves eso:** si `kubectl kustomize` dice `unable to find one of 'kustomization.yaml'`, revisa que el archivo se llame exactamente así y que estés en la carpeta `kustomize`.

---

### Tema 2: Overlays: solo las diferencias de cada entorno · Experto · 45 min

#### Explicación

Un **overlay** es otra carpeta con su `kustomization.yaml`, que incluye la base en `resources` y agrega sus cambios:

| Campo | Qué cambia |
|---|---|
| `namespace` | Pone todos los objetos en ese namespace |
| `namePrefix` / `nameSuffix` | Prefijo o sufijo en todos los nombres (y en las referencias) |
| `replicas` | Réplicas de un Deployment por nombre |
| `images` | Cambia repositorio o etiqueta de una imagen sin tocar el YAML |
| `patches` | Cambios puntuales: un **parche estratégico** (un trozo de YAML que se fusiona) o un **parche JSON 6902** (operaciones `add`, `replace`, `remove` sobre una ruta) |

La estructura típica:

```text
kustomize/
├── base/
└── overlays/
    ├── desarrollo/
    └── produccion/
```

#### Ejemplos

```animacion
km16-overlays
```

![Captura real: el overlay de desarrollo crea dev-web con una réplica en tienda-dev, y el de producción crea web con tres réplicas, la imagen v1.12.0, límites de recursos y una readinessProbe en tienda-prod](./figures/m16-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `resources: ../../base` | Reutilizar la base sin copiarla | Dos copias que se separan con el tiempo |
| `images` | Subir de versión en un solo lugar | Buscar y reemplazar etiquetas a mano |
| Parche estratégico | Agregar o cambiar campos con YAML familiar | Copiar el Deployment entero para cambiar dos líneas |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Desarrollo**

`kustomize/overlays/desarrollo/kustomization.yaml`

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
namespace: tienda-dev
namePrefix: dev-
resources:
  - ../../base
replicas:
  - name: web
    count: 1
```

```bash
cd ~/labs/kubernetes/aurora/kustomize
kubectl create namespace tienda-dev > /dev/null
kubectl apply -k overlays/desarrollo
kubectl rollout status deployment/dev-web -n tienda-dev --timeout=90s | tail -n 1
```

```salida
configmap/dev-web-config-25fg29gdg8 created
service/dev-web created
deployment.apps/dev-web created
deployment "dev-web" successfully rolled out
```

**Ejemplo 2 · Producción, con imagen nueva y parches**

`kustomize/overlays/produccion/recursos.yaml`

```yaml
# parche estratégico: solo lo que cambia; se fusiona por nombre de objeto y de contenedor
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  template:
    spec:
      containers:
        - name: web
          resources:
            requests: { cpu: 100m, memory: 32Mi }
            limits: { memory: 64Mi }
```

`kustomize/overlays/produccion/kustomization.yaml`

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
namespace: tienda-prod
resources:
  - ../../base
replicas:
  - name: web
    count: 3
images:
  - name: traefik/whoami
    newTag: v1.12.0               # producción ya usa la versión nueva
patches:
  - path: recursos.yaml           # parche estratégico (archivo)
  - target:                       # parche JSON 6902 (operaciones sobre rutas)
      kind: Deployment
      name: web
    patch: |-
      - op: add
        path: /spec/template/spec/containers/0/readinessProbe
        value:
          httpGet: { path: /health, port: 80 }
```

```bash
kubectl kustomize overlays/produccion | grep -E 'namespace:|replicas:|image:|cpu:|memory:|path: /health'
```

```salida
  namespace: tienda-prod
  namespace: tienda-prod
  namespace: tienda-prod
  replicas: 3
        image: traefik/whoami:v1.12.0
            path: /health
            memory: 64Mi
            cpu: 100m
            memory: 32Mi
```

**Ejemplo 3 · Aplicar y comparar**

```bash
kubectl create namespace tienda-prod > /dev/null
kubectl apply -k overlays/produccion > /dev/null
kubectl rollout status deployment/web -n tienda-prod --timeout=90s | tail -n 1
for ns in tienda-dev tienda-prod; do kubectl get deployment -n $ns -o jsonpath="$ns: {.items[0].metadata.name} · {.items[0].spec.replicas} réplicas · {.items[0].spec.template.spec.containers[0].image}{'\n'}"; done
```

```salida
deployment "web" successfully rolled out
tienda-dev: dev-web · 1 réplicas · traefik/whoami:v1.11.0
tienda-prod: web · 3 réplicas · traefik/whoami:v1.12.0
```

La base no cambió: cada entorno declara solo lo suyo.

#### Comprueba que funciona

1. Ejecuta `diff <(kubectl kustomize overlays/desarrollo) <(kubectl kustomize overlays/produccion)` y lee las diferencias reales entre entornos.
2. Cambia `newTag` en producción a `v1.11.0` y vuelve a aplicar: es un rollout normal del Deployment.
3. **Rompe y comprueba · 2 min:** predice qué pasa si en `recursos.yaml` el contenedor se llama `aplicacion` en lugar de `web`. Cámbialo y renderiza: aparece un **segundo** contenedor `aplicacion` sin imagen, porque el parche estratégico fusiona por nombre. `kubectl apply -k` lo rechaza (`image: Required value`).

**Si no ves eso:** si el overlay no encuentra la base, revisa la ruta relativa `../../base` desde la carpeta del overlay.

---

### Tema 3: Generadores: ConfigMaps y Secrets que reinician los Pods · Experto · 40 min

#### Explicación

Recuerda un problema del capítulo 4: si cambias un ConfigMap que se usa como variables de entorno, los Pods **no** se enteran hasta reiniciarse.

Los **generadores** de Kustomize lo resuelven: cada ConfigMap o Secret generado lleva un **sufijo hash** de su contenido. Si el contenido cambia, cambia el nombre, cambia la referencia en el Deployment y eso dispara un **rollout** automático. El ConfigMap viejo queda (para poder volver atrás) hasta que lo borres.

Los generadores toman datos de:

- `literals`: pares `CLAVE=valor`;
- `files`: archivos completos (la clave es el nombre del archivo);
- `envs`: un archivo `.env` con una variable por línea.

En un overlay, `behavior: merge` combina con el generador de la base y `behavior: replace` lo reemplaza.

#### Ejemplos

```animacion
km16-generadores
```

![Captura real: el overlay de desarrollo combina el ConfigMap de la base con su mensaje, al cambiar el mensaje cambia el sufijo hash y el Deployment hace un rollout, y el Secret generado aparece con su propio hash](./figures/m16-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Sufijo hash | Un nombre nuevo por cada contenido | Pods con configuración vieja |
| `behavior: merge` | Cambiar una clave sin repetir el resto | Repetir toda la configuración por entorno |
| `secretGenerator` con `envs` | Secrets desde un archivo que no va a Git | Contraseñas escritas en el YAML |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Un mensaje propio para desarrollo**

Reemplaza el `kustomization.yaml` de desarrollo del tema 2 por esta versión:

`kustomize/overlays/desarrollo/kustomization.yaml`

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
namespace: tienda-dev
namePrefix: dev-
resources:
  - ../../base
replicas:
  - name: web
    count: 1
configMapGenerator:
  - name: web-config
    behavior: merge                    # combina con el de la base
    literals:
      - WHOAMI_NAME=Tienda Aurora (desarrollo)
      - NIVEL_LOG=debug
```

```bash
cd ~/labs/kubernetes/aurora/kustomize
kubectl kustomize overlays/desarrollo | grep -A4 '^kind: ConfigMap' | grep -E 'NIVEL_LOG|WHOAMI_NAME|name:'
antes=$(kubectl get configmaps -n tienda-dev -o name | grep web-config)
kubectl apply -k overlays/desarrollo > /dev/null
kubectl rollout status deployment/dev-web -n tienda-dev --timeout=90s | tail -n 1
```

```salida
  name: dev-web-config-mf85cc4tkm
deployment "dev-web" successfully rolled out
```

**Ejemplo 2 · El nombre cambió y los Pods también**

```bash
despues=$(kubectl get deployment dev-web -n tienda-dev -o jsonpath='{.spec.template.spec.containers[0].envFrom[0].configMapRef.name}')
echo "antes: ${antes#configmap/}"
echo "ahora: $despues"
kubectl get configmap $despues -n tienda-dev -o jsonpath='{.data}{"\n"}'
kubectl run cliente -n tienda-dev --image=curlimages/curl:8.24.0 --command -- sleep 3600 > /dev/null
kubectl wait --for=condition=Ready pod/cliente -n tienda-dev --timeout=60s > /dev/null
kubectl exec -n tienda-dev cliente -- curl -s http://dev-web | grep '^Name:'
```

```salida
antes: dev-web-config-25fg29gdg8
ahora: dev-web-config-mf85cc4tkm
{"NIVEL_LOG":"debug","WHOAMI_NAME":"Tienda Aurora (desarrollo)"}
Name: Tienda Aurora (desarrollo)
```

Un `kubectl apply -k` bastó: el nombre nuevo del ConfigMap obligó al Deployment a crear Pods nuevos con la configuración nueva.

**Ejemplo 3 · Un Secret desde un archivo `.env`**

`kustomize/overlays/produccion/bd.env`

```text
BD_USUARIO=tienda
BD_CLAVE=cambia-esto-en-produccion
```

Reemplaza el `kustomization.yaml` de producción por esta versión, que agrega el generador al final:

`kustomize/overlays/produccion/kustomization.yaml`

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
namespace: tienda-prod
resources:
  - ../../base
replicas:
  - name: web
    count: 3
images:
  - name: traefik/whoami
    newTag: v1.12.0
patches:
  - path: recursos.yaml
  - target:
      kind: Deployment
      name: web
    patch: |-
      - op: add
        path: /spec/template/spec/containers/0/readinessProbe
        value:
          httpGet: { path: /health, port: 80 }
secretGenerator:
  - name: bd
    envs:
      - bd.env                     # en un proyecto real, este archivo está en .gitignore
```

```bash
kubectl apply -k overlays/produccion
secreto=$(kubectl get secrets -n tienda-prod -o name | grep bd-)
kubectl get $secreto -n tienda-prod -o jsonpath='{.data.BD_USUARIO}' | base64 -d; echo
```

```salida
configmap/web-config-25fg29gdg8 unchanged
secret/bd-4gh9b5k299 created
service/web unchanged
deployment.apps/web unchanged
tienda
```

El Secret generado lleva su propio hash: si cambia `bd.env`, cambia su nombre. El archivo `bd.env` es la única fuente; nunca lo subas a Git.

#### Comprueba que funciona

1. Cuenta los ConfigMaps de `tienda-dev`: hay uno por versión. Bórralos viejos con `kubectl delete configmap <nombre> -n tienda-dev` o usa `kubectl apply -k … --prune` con un selector de etiquetas.
2. Agrega `options: { disableNameSuffixHash: true }` al generador y renderiza: el sufijo desaparece (y con él el reinicio automático).
3. **Rompe y comprueba · 2 min:** predice qué pasa si en el overlay omites `behavior: merge`. Quítalo y renderiza: falla con un error que avisa que `web-config` ya existe en la base. Un overlay no puede crear dos generadores con el mismo nombre; debe decir si combina o reemplaza.

**Si no ves eso:** si el Deployment no se reinició, revisa que el Pod usa `envFrom` con el nombre `web-config` sin sufijo en la base: Kustomize solo reescribe referencias que reconoce.

---

### Tema 4: Componentes, diff y cuándo usar Helm o Kustomize · Experto · 35 min

#### Explicación

Un **componente** (`kind: Component`) es un trozo reutilizable de configuración que varios overlays pueden activar, por ejemplo «exponer con Ingress» o «activar métricas». Se incluye con `components:` en el overlay.

Antes de aplicar en un clúster real, `kubectl diff -k <carpeta>` muestra exactamente qué cambiaría, en formato de diff, sin tocar nada.

**¿Helm o Kustomize?**

| Situación | Mejor opción |
|---|---|
| Instalar software de terceros (cert-manager, bases de datos) | Helm: los proyectos publican charts |
| Tus propias aplicaciones con pocas diferencias por entorno | Kustomize: YAML puro, fácil de revisar |
| Distribuir tu aplicación para que otros la configuren | Helm: values documentados y versiones |
| Ajustar un chart de terceros sin modificarlo | Ambos: `helm template` y Kustomize encima (o `helmCharts` en Kustomize) |

Muchos equipos usan los dos, y las herramientas de GitOps del capítulo 18 entienden ambos.

#### Ejemplos

```animacion
km16-componentes
```

![Captura real: el componente ingress agrega un Ingress con el host de producción, kubectl diff -k muestra solo el objeto nuevo, y al aplicar la tienda responde por el Ingress con su nombre](./figures/m16-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `kind: Component` | Funcionalidad opcional reutilizable | Copiar el mismo Ingress en cada overlay |
| `kubectl diff -k` | Ver el cambio antes de hacerlo | Aplicar a ciegas en producción |
| `patches` dentro del componente | Ajustar la funcionalidad por overlay | Un componente que no se adapta |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Un componente de Ingress**

`kustomize/componentes/ingress/ingress.yaml`

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: web
spec:
  rules:
    - host: tienda.aurora.localhost      # cada overlay lo cambia con un parche
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: web
                port: { number: 80 }
```

`kustomize/componentes/ingress/kustomization.yaml`

```yaml
apiVersion: kustomize.config.k8s.io/v1alpha1
kind: Component
resources:
  - ingress.yaml
```

`kustomize/overlays/produccion/ingress-host.yaml`

```yaml
- op: replace
  path: /spec/rules/0/host
  value: prod.aurora.localhost
```

Reemplaza el `kustomization.yaml` de producción por esta versión, que agrega `components` y el parche del host:

`kustomize/overlays/produccion/kustomization.yaml`

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
namespace: tienda-prod
resources:
  - ../../base
components:
  - ../../componentes/ingress        # activa el Ingress en producción
replicas:
  - name: web
    count: 3
images:
  - name: traefik/whoami
    newTag: v1.12.0
patches:
  - path: recursos.yaml
  - target:
      kind: Deployment
      name: web
    patch: |-
      - op: add
        path: /spec/template/spec/containers/0/readinessProbe
        value:
          httpGet: { path: /health, port: 80 }
  - target:
      kind: Ingress
      name: web
    path: ingress-host.yaml
secretGenerator:
  - name: bd
    envs:
      - bd.env
```

```bash
cd ~/labs/kubernetes/aurora/kustomize
kubectl kustomize overlays/produccion | grep -E '^kind:|host:'
```

```salida
kind: ConfigMap
kind: Secret
kind: Service
kind: Deployment
kind: Ingress
  - host: prod.aurora.localhost
```

**Ejemplo 2 · Qué cambiaría: `kubectl diff -k`**

```bash
kubectl diff -k overlays/produccion | grep -E '^\+(kind|  name|    - host)' 
```

```salida
+kind: Ingress
+  name: web
+  namespace: tienda-prod
```

Solo aparece el Ingress nuevo: lo demás ya está igual en el clúster.

**Ejemplo 3 · Aplicar y probar**

```bash
kubectl apply -k overlays/produccion | grep ingress
entrada=$(kubectl get svc -A -l app.kubernetes.io/name=traefik -o jsonpath='{.items[0].status.loadBalancer.ingress[0].ip}{.items[0].status.loadBalancer.ingress[0].hostname}')
curl -s -m 3 -o /dev/null "http://$entrada/" || entrada=localhost    # en k3d la IP del balanceador no se ve desde tu máquina: se entra por localhost
for i in $(seq 30); do curl -sf -o /dev/null -H 'Host: prod.aurora.localhost' "http://$entrada/" && break; sleep 1; done
curl -s -H 'Host: prod.aurora.localhost' "http://$entrada/" | grep '^Name:'
kubectl delete namespace tienda-dev tienda-prod > /dev/null
```

```salida
ingress.networking.k8s.io/web created
Name: Tienda Aurora
```

`entrada` es la dirección del controlador de Ingress, como en el capítulo 10 (allí también está cómo obtenerla si tu clúster usa otro controlador); enruta por el host.

#### Comprueba que funciona

1. Activa el mismo componente en desarrollo, con un parche que ponga `dev.aurora.localhost`.
2. Ejecuta `kubectl diff -k overlays/produccion` después de aplicar: no muestra nada, porque no hay cambios pendientes.
3. **Rompe y comprueba · 2 min:** predice qué pasa si pones el componente en `resources` en lugar de `components`. Hazlo y renderiza: falla, porque un `Component` no puede incluirse como recurso normal. Cada cosa en su campo.

**Si no ves eso:** si `curl` no responde 200, revisa que tu clúster tenga controlador de Ingress con `kubectl get ingressclass` (capítulo 10) y que `$entrada` no esté vacía.

**Para ir más allá:** [Kustomize en la documentación de Kubernetes](https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/) · [Referencia de kustomization.yaml](https://kubectl.docs.kubernetes.io/references/kustomize/kustomization/) · [Componentes](https://kubectl.docs.kubernetes.io/guides/config_management/components/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: k8s16-kustomize
pregunta: ¿Qué hace Kustomize?
opciones:
- Compila imágenes
- [x] Parte de una base de manifiestos y le aplica ajustes (overlays) por entorno, sin plantillas
- Balancea tráfico
- Cifra secretos
pista: Base + parches por entorno.
paso: Mantener un YAML por entorno duplica todo.
paso: Kustomize tiene una base y overlays que la ajustan por entorno.
```

```practica
id: k8s16-vs-helm
pregunta: Diferencia clave entre Kustomize y Helm:
opciones:
- Son idénticos
- [x] Kustomize parchea YAML base (sin plantillas); Helm usa plantillas con variables
- Kustomize no usa YAML
- Helm no permite entornos
pista: Uno parchea, el otro plantilla.
paso: Helm rellena plantillas con values.
paso: Kustomize aplica parches declarativos sobre manifiestos base.
```
