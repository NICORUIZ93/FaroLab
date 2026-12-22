# Módulo 10: Ingress y Gateway API: una entrada HTTP para todo el clúster

**Objetivo:** publicar varias aplicaciones HTTP detrás de **una sola entrada** con rutas por dominio y por ruta, primero con **Ingress** (la API clásica, todavía muy usada) y después con **Gateway API** (su sucesora), incluyendo reparto de tráfico por pesos para despliegues *canary*, coincidencias por cabecera y reescritura de rutas.

Necesitas un clúster local y `kubectl` (capítulo 0). Trabajas en `~/labs/kubernetes/aurora/entrada`; todos los archivos están completos aquí. Cada salida es la que dio un clúster con Kubernetes 1.37.3 (k3s, con su controlador **Traefik 3.7**) al ejecutar el ejemplo.

**Vienes de:** [Módulo 9: Jobs, CronJobs, DaemonSets, contenedores init y sidecars](/curso/kubernetes/9).

**Sigues con:** [Módulo 11: TLS automático con cert-manager](/curso/kubernetes/11).

## Aprende construyendo

### Tema 1: Ingress: rutas por dominio y por ruta · Intermedio · 45 min

#### Explicación

Con un Service `LoadBalancer` por aplicación (capítulo 3), cada aplicación necesita su propia IP pública: caro y difícil de gestionar. Un **Ingress** describe reglas HTTP para **una sola entrada**:

- Por **dominio** (*host*): `tienda.aurora.localhost` va a la web, `api.aurora.localhost` a la API.
- Por **ruta** (*path*): `/` a la web, `/api` a la API.

Un Ingress es solo una descripción: quien la ejecuta es un **controlador de Ingress** (un proxy como Traefik, NGINX, HAProxy o el balanceador de tu nube) que corre en el clúster y recibe el tráfico por su propio Service `LoadBalancer`. Kubernetes **no trae** un controlador: hay que instalarlo. **k3s y k3d traen Traefik**; en Docker Desktop o kind se instala con Helm (la herramienta de paquetes del capítulo 15):

```text
helm repo add traefik https://traefik.github.io/charts
helm install traefik traefik/traefik -n traefik --create-namespace --set providers.kubernetesGateway.enabled=true
```

Un aviso importante del mundo real: el controlador más popular durante años, **ingress-nginx** de la comunidad de Kubernetes, quedó retirado en marzo de 2026, sin más actualizaciones ni parches de seguridad. La API `Ingress` sigue existiendo, pero está congelada; la comunidad recomienda migrar a **Gateway API** (temas 3 y 4).

Campos clave de una regla: `pathType: Prefix` (la ruta y todo lo que cuelga de ella) o `Exact` (solo esa ruta), y `ingressClassName`, que elige el controlador.

#### Ejemplos

```animacion
km10-ingress
```

![Captura real: el Ingress aurora-tienda envía tienda.aurora.localhost a la web y la ruta /api a la API, mientras un dominio desconocido recibe 404 del controlador](./figures/m10-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Controlador de Ingress | El proxy que ejecuta las reglas | El Ingress existe pero nada responde |
| `ingressClassName` | Elige qué controlador atiende la regla | Con varios controladores, ninguno o el equivocado la atiende |
| `host` | Varias aplicaciones en la misma IP | Todo el tráfico va al mismo sitio |
| `pathType: Prefix` | `/api` y `/api/pedidos` van al mismo backend | Las subrutas no coinciden |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Dos aplicaciones y sus Services**

`entrada/apps.yaml`

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: aurora-web
spec:
  replicas: 1
  selector:
    matchLabels: {app: aurora-web}
  template:
    metadata:
      labels: {app: aurora-web}
    spec:
      containers:
        - name: web
          image: traefik/whoami:v1.12.0
          args: ["--name", "web"]        # whoami responde con este nombre
---
apiVersion: v1
kind: Service
metadata:
  name: aurora-web
spec:
  selector: {app: aurora-web}
  ports: [{port: 80}]
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: aurora-api
spec:
  replicas: 1
  selector:
    matchLabels: {app: aurora-api}
  template:
    metadata:
      labels: {app: aurora-api}
    spec:
      containers:
        - name: api
          image: traefik/whoami:v1.12.0
          args: ["--name", "api-v1"]
---
apiVersion: v1
kind: Service
metadata:
  name: aurora-api
spec:
  selector: {app: aurora-api}
  ports: [{port: 80}]
```

```bash
mkdir -p ~/labs/kubernetes/aurora/entrada && cd ~/labs/kubernetes/aurora/entrada
kubectl apply -f apps.yaml > /dev/null
kubectl rollout status deployment/aurora-web deployment/aurora-api --timeout=120s > /dev/null
kubectl get ingressclass -o custom-columns=CLASE:.metadata.name,CONTROLADOR:.spec.controller
```

```salida
CLASE     CONTROLADOR
traefik   traefik.io/ingress-controller
```

**Ejemplo 2 · El Ingress**

`entrada/ingress.yaml`

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: aurora-tienda
spec:
  ingressClassName: traefik          # el controlador que atiende estas reglas
  rules:
    - host: tienda.aurora.localhost
      http:
        paths:
          - path: /api               # /api y todo lo que cuelga de ella
            pathType: Prefix
            backend:
              service:
                name: aurora-api
                port: {number: 80}
          - path: /
            pathType: Prefix
            backend:
              service:
                name: aurora-web
                port: {number: 80}
```

La dirección de entrada es la IP (o el nombre, en Docker Desktop: `localhost`) del Service `LoadBalancer` del controlador; si esa dirección no responde desde tu máquina (en k3d es la IP interna de un contenedor), se usa `localhost`, donde k3d publica el puerto 80. Con `curl -H 'Host: …'` simulamos el dominio sin tocar el DNS.

```bash
kubectl apply -f ingress.yaml
entrada=$(kubectl get svc -A -l app.kubernetes.io/name=traefik -o jsonpath='{.items[0].status.loadBalancer.ingress[0].ip}{.items[0].status.loadBalancer.ingress[0].hostname}')
curl -s -m 3 -o /dev/null "http://$entrada/" || entrada=localhost    # en k3d la IP del balanceador no se ve desde tu máquina: se entra por localhost
for i in $(seq 20); do curl -sf -o /dev/null -H 'Host: tienda.aurora.localhost' "http://$entrada/" && break; sleep 1; done
curl -s -H 'Host: tienda.aurora.localhost' "http://$entrada/" | grep '^Name'
curl -s -H 'Host: tienda.aurora.localhost' "http://$entrada/api/pedidos" | grep -E '^(Name|GET)'
```

```salida
ingress.networking.k8s.io/aurora-tienda created
Name: web
Name: api-v1
GET /api/pedidos HTTP/1.1
```

`/api/pedidos` llegó a la API con la ruta completa: el Ingress elige el destino, pero no cambia la ruta (el tema 4 muestra cómo reescribirla).

**Ejemplo 3 · Lo que no coincide**

```bash
curl -s -o /dev/null -w 'dominio desconocido → %{http_code}\n' -H 'Host: otra.aurora.localhost' "http://$entrada/"
kubectl get ingress aurora-tienda | awk '{print $1, $2, $3, $4}' | sed -E 's/[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+/<entrada>/'
```

```salida
dominio desconocido → 404
NAME CLASS HOSTS ADDRESS
aurora-tienda traefik tienda.aurora.localhost <entrada>
```

Un dominio sin regla recibe `404` del propio controlador: no llega a ninguna aplicación.

#### Comprueba que funciona

1. En la mayoría de sistemas, `*.localhost` ya apunta a tu máquina: si tu controlador está en `localhost` (Docker Desktop, k3d), abre `http://tienda.aurora.localhost/api` en el navegador.
2. Agrega una segunda regla con `host: api.aurora.localhost` que vaya entera a `aurora-api` y pruébala con `curl -H`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si el Ingress apunta a un Service que no existe. Cambia `aurora-api` por `aurora-apl` en la regla de `/api`: pide `/api/pedidos` y mira el `Name`: responde **la web**. Traefik descarta la regla cuyo Service no existe y la petición cae en la siguiente que coincide, `/`. Sin ningún error visible, la API desapareció de la tienda. Corrígelo.

**Si no ves eso:** si `entrada` queda vacía, tu controlador no tiene esa etiqueta o no está instalado: `kubectl get svc -A | grep -i -E 'traefik|ingress'` muestra su Service y su dirección.

---

### Tema 2: Middlewares y dominios: lo que el Ingress no estandariza · Experto · 35 min

#### Explicación

La API `Ingress` solo estandariza **dominio, ruta y destino** (y TLS, capítulo 11). Todo lo demás (quitar un prefijo, redirigir, limitar peticiones, agregar cabeceras, autenticación) quedó fuera, y cada controlador lo resolvió a su manera con **anotaciones** propias: `nginx.ingress.kubernetes.io/rewrite-target` en NGINX, `traefik.ingress.kubernetes.io/router.middlewares` en Traefik… Un Ingress lleno de anotaciones **no es portable**: cambiar de controlador obliga a reescribirlas todas.

En Traefik, esas funciones son **Middlewares**, objetos propios (un *Custom Resource*, capítulo 18) que se enganchan a un Ingress con una anotación. Ejemplos útiles:

- **`stripPrefix`**: quita `/api` antes de enviar a la API, que espera recibir `/pedidos`.
- **`headers`**: agrega cabeceras de seguridad a las respuestas.

Esta falta de estándar es justamente lo que resuelve Gateway API, con filtros que forman parte de la especificación.

#### Ejemplos

```animacion
km10-middlewares
```

![Captura real: con el middleware stripPrefix la API recibe /pedidos en lugar de /api/pedidos, y el middleware de cabeceras agrega X-Frame-Options a la respuesta](./figures/m10-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Middleware `stripPrefix` | La aplicación no tiene que conocer el prefijo público | La API recibe `/api/pedidos` y responde 404 |
| Middleware `headers` | Cabeceras de seguridad en un solo lugar | Cada aplicación las repite (o las olvida) |
| Anotación del controlador | Engancha el middleware al Ingress | El middleware existe pero no se aplica |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Dos middlewares de Traefik**

`entrada/middlewares.yaml`

```yaml
apiVersion: traefik.io/v1alpha1
kind: Middleware
metadata:
  name: quitar-api
spec:
  stripPrefix:
    prefixes: ["/api"]            # /api/pedidos llega a la API como /pedidos
---
apiVersion: traefik.io/v1alpha1
kind: Middleware
metadata:
  name: seguridad
spec:
  headers:
    customFrameOptionsValue: DENY # X-Frame-Options en todas las respuestas
    contentTypeNosniff: true
```

`entrada/ingress-api.yaml`

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: aurora-api
  annotations:
    # <namespace>-<nombre>@kubernetescrd: así Traefik nombra los Middlewares
    traefik.ingress.kubernetes.io/router.middlewares: default-quitar-api@kubernetescrd,default-seguridad@kubernetescrd
spec:
  ingressClassName: traefik
  rules:
    - host: tienda.aurora.localhost
      http:
        paths:
          - path: /api
            pathType: Prefix
            backend:
              service:
                name: aurora-api
                port: {number: 80}
```

Quitamos la ruta `/api` del Ingress del tema 1 para que la atienda este nuevo Ingress.

```bash
cd ~/labs/kubernetes/aurora/entrada
kubectl apply -f middlewares.yaml
kubectl patch ingress aurora-tienda --type=json -p '[{"op":"remove","path":"/spec/rules/0/http/paths/0"}]' > /dev/null
kubectl apply -f ingress-api.yaml > /dev/null
sleep 3
```

```salida
middleware.traefik.io/quitar-api created
middleware.traefik.io/seguridad created
```

**Ejemplo 2 · La API recibe la ruta sin prefijo**

```bash
entrada=$(kubectl get svc -A -l app.kubernetes.io/name=traefik -o jsonpath='{.items[0].status.loadBalancer.ingress[0].ip}{.items[0].status.loadBalancer.ingress[0].hostname}')
curl -s -m 3 -o /dev/null "http://$entrada/" || entrada=localhost    # en k3d la IP del balanceador no se ve desde tu máquina: se entra por localhost
curl -s -H 'Host: tienda.aurora.localhost' "http://$entrada/api/pedidos" | grep -E '^(Name|GET)'
curl -sI -H 'Host: tienda.aurora.localhost' "http://$entrada/api/pedidos" | grep -iE '^x-(frame|content-type)'
curl -sI -H 'Host: tienda.aurora.localhost' "http://$entrada/" | grep -ciE '^x-frame' | awk '{print "cabecera en la web (sin middleware): " $1}'
```

```salida
Name: api-v1
GET /pedidos HTTP/1.1
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
cabecera en la web (sin middleware): 0
```

La API recibió `GET /pedidos`, y las cabeceras de seguridad aparecen solo en las respuestas del Ingress que usa el middleware.

**Ejemplo 3 · La portabilidad**

```bash
kubectl get ingress aurora-api -o jsonpath='{.metadata.annotations.traefik\.ingress\.kubernetes\.io/router\.middlewares}{"\n"}'
kubectl delete -f ingress-api.yaml -f middlewares.yaml -f ingress.yaml > /dev/null
```

```salida
default-quitar-api@kubernetescrd,default-seguridad@kubernetescrd
```

Esa anotación solo la entiende Traefik. Con otro controlador el Ingress seguiría siendo válido, pero el prefijo dejaría de quitarse sin ningún aviso.

#### Comprueba que funciona

1. Crea un middleware `redirectScheme` que mande todo a `https` y engánchalo a la web: `curl -I` responde con una redirección.
2. Quita la anotación del Ingress de la API y repite el ejemplo 2: la API vuelve a recibir `/api/pedidos`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si la anotación nombra mal el middleware. Escribe `default-quitar-ap@kubernetescrd`: la ruta `/api` deja de funcionar (Traefik no publica una ruta con un middleware inexistente) y el registro de Traefik lo explica: `kubectl logs -n kube-system deploy/traefik | grep quitar-ap`.

**Si no ves eso:** si `kubectl apply -f middlewares.yaml` dice `no matches for kind "Middleware"`, tu controlador no es Traefik: los middlewares son propios de Traefik; usa las anotaciones de tu controlador o pasa a Gateway API.

---

### Tema 3: Gateway API: GatewayClass, Gateway y HTTPRoute · Experto · 45 min

#### Explicación

**Gateway API** es la evolución de Ingress, diseñada por la comunidad de Kubernetes con tres ideas:

1. **Roles separados**, cada uno con su objeto:

| Objeto | Quién lo gestiona | Qué define |
|---|---|---|
| `GatewayClass` | El proveedor de la plataforma | Qué controlador implementa los Gateways (Traefik, Envoy, Istio, la nube…) |
| `Gateway` | El equipo de plataforma | Un punto de entrada: puertos, protocolos, dominios, y qué namespaces pueden colgarle rutas |
| `HTTPRoute` | Cada equipo de aplicación | Sus reglas: dominio, rutas, cabeceras, destinos con pesos, filtros |

2. **Expresividad estándar**: coincidencias por cabecera o parámetro, reparto por pesos, reescritura y redirecciones forman parte de la especificación, sin anotaciones.
3. **Portabilidad**: la misma `HTTPRoute` funciona con cualquier controlador que implemente Gateway API.

Una `HTTPRoute` se engancha a un `Gateway` con `parentRefs`. El Gateway decide qué rutas acepta (`allowedRoutes`), y el estado de la ruta (`Accepted`, `ResolvedRefs`) dice si quedó bien enganchada.

En Traefik, cada *listener* del Gateway usa uno de sus puntos de entrada: el puerto **8000** es el de HTTP (publicado hacia fuera en el 80). En k3s y k3d, el soporte de Gateway API de Traefik se activa con este objeto (en una instalación con Helm, con `--set providers.kubernetesGateway.enabled=true`, como en el tema 1):

`entrada/traefik-gateway.yaml`

```yaml
# Solo k3s/k3d: le pasa valores al chart de Traefik que trae el clúster
apiVersion: helm.cattle.io/v1
kind: HelmChartConfig
metadata:
  name: traefik
  namespace: kube-system
spec:
  valuesContent: |-
    providers:
      kubernetesGateway:
        enabled: true
```

#### Ejemplos

```animacion
km10-gateway
```

![Captura real: la GatewayClass traefik aceptada, el Gateway aurora-entrada programado con su dirección y la HTTPRoute aceptada que envía la tienda a la web y /api a la API](./figures/m10-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `GatewayClass` | Une los Gateways con un controlador | Los Gateways quedan sin programar |
| `Gateway.listeners` | Puerto, protocolo y rutas permitidas | No hay punto de entrada |
| `allowedRoutes.namespaces` | Qué equipos pueden publicar rutas | Cualquiera, o nadie, cuelga rutas del Gateway |
| `HTTPRoute.parentRefs` | A qué Gateway se engancha la ruta | La ruta existe pero no recibe tráfico |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La clase y el Gateway**

`entrada/gateway.yaml`

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  name: aurora-entrada
spec:
  gatewayClassName: traefik       # implementado por Traefik
  listeners:
    - name: http
      protocol: HTTP
      port: 8000                  # el punto de entrada "web" de Traefik
      hostname: "*.aurora.localhost"
      allowedRoutes:
        namespaces:
          from: All               # rutas de cualquier namespace
```

```bash
cd ~/labs/kubernetes/aurora/entrada
kubectl apply -f traefik-gateway.yaml > /dev/null
kubectl wait --for=condition=Accepted gatewayclass/traefik --timeout=180s > /dev/null
kubectl get gatewayclass traefik -o custom-columns=CLASE:.metadata.name,CONTROLADOR:.spec.controllerName
kubectl apply -f gateway.yaml
kubectl wait --for=condition=Programmed gateway/aurora-entrada --timeout=120s
```

```salida
CLASE     CONTROLADOR
traefik   traefik.io/gateway-controller
gateway.gateway.networking.k8s.io/aurora-entrada created
gateway.gateway.networking.k8s.io/aurora-entrada condition met
```

**Ejemplo 2 · La ruta del equipo de la tienda**

`entrada/ruta.yaml`

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: aurora-tienda
spec:
  parentRefs:
    - name: aurora-entrada        # se engancha a este Gateway
  hostnames: ["tienda.aurora.localhost"]
  rules:
    - matches:
        - path: {type: PathPrefix, value: /api}
      backendRefs:
        - name: aurora-api
          port: 80
    - matches:
        - path: {type: PathPrefix, value: /}
      backendRefs:
        - name: aurora-web
          port: 80
```

```bash
kubectl apply -f ruta.yaml
kubectl wait --for=jsonpath='{.status.parents[0].conditions[?(@.type=="Accepted")].status}'=True httproute/aurora-tienda --timeout=60s > /dev/null
kubectl get httproute aurora-tienda -o jsonpath='{range .status.parents[0].conditions[*]}{.type}={.status} {end}{"\n"}'
```

```salida
httproute.gateway.networking.k8s.io/aurora-tienda created
Accepted=True ResolvedRefs=True 
```

`Accepted=True` (el Gateway la aceptó) y `ResolvedRefs=True` (sus Services existen).

**Ejemplo 3 · Probarla**

```bash
entrada=$(kubectl get svc -A -l app.kubernetes.io/name=traefik -o jsonpath='{.items[0].status.loadBalancer.ingress[0].ip}{.items[0].status.loadBalancer.ingress[0].hostname}')
curl -s -m 3 -o /dev/null "http://$entrada/" || entrada=localhost    # en k3d la IP del balanceador no se ve desde tu máquina: se entra por localhost
for i in $(seq 20); do curl -sf -o /dev/null -H 'Host: tienda.aurora.localhost' "http://$entrada/" && break; sleep 1; done
curl -s -H 'Host: tienda.aurora.localhost' "http://$entrada/" | grep '^Name'
curl -s -H 'Host: tienda.aurora.localhost' "http://$entrada/api/pedidos" | grep -E '^(Name|GET)'
```

```salida
Name: web
Name: api-v1
GET /api/pedidos HTTP/1.1
```

El mismo resultado que con Ingress, pero con objetos estándar y roles separados.

#### Comprueba que funciona

1. Crea el namespace `pagos` con su propia `HTTPRoute` para `pagos.aurora.localhost` enganchada a `aurora-entrada`: funciona porque el Gateway acepta rutas de todos los namespaces.
2. Cambia `allowedRoutes` a `from: Same` y mira el estado de la ruta de `pagos`: `Accepted=False` con el motivo `NotAllowedByListeners`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si la ruta usa un dominio que el listener no cubre. Cambia `hostnames` a `["tienda.otra.localhost"]`: el estado de la ruta muestra `Accepted=False` con el motivo `NoMatchingListenerHostname`. Gateway API te dice **por qué** una ruta no funciona, en su propio estado.

**Si no ves eso:** si la GatewayClass `traefik` no aparece, el soporte de Gateway API de Traefik no está activo: revisa el paso del `HelmChartConfig` (k3s/k3d) o la opción `providers.kubernetesGateway.enabled` de tu instalación.

---

### Tema 4: Gateway API avanzado: canary por pesos, cabeceras y reescritura · Experto · 40 min

#### Explicación

Lo que con Ingress requería anotaciones propias, en una `HTTPRoute` es estándar:

- **Reparto por pesos**: varios `backendRefs` con `weight`. Con `weight: 90` para la v1 y `10` para la v2, el 10 % del tráfico prueba la versión nueva (**canary**). Subir la v2 poco a poco es cambiar dos números.
- **Coincidencia por cabecera**: `matches.headers`. Por ejemplo, que el equipo de pruebas (cabecera `X-Version: v2`) vaya siempre a la v2.
- **Filtros**: `URLRewrite` (reescribir la ruta o el dominio), `RequestHeaderModifier`, `ResponseHeaderModifier`, `RequestRedirect`.

Las reglas se evalúan por especificidad: una regla con coincidencia de cabecera gana a una que solo coincide por ruta.

#### Ejemplos

```animacion
km10-canary
```

![Captura real: de 100 peticiones unas 80 van a api-v1 y unas 20 a api-v2 con pesos 80 y 20, la cabecera X-Version v2 fuerza la v2 y el filtro URLRewrite quita /api](./figures/m10-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `backendRefs[].weight` | Probar una versión con una parte del tráfico | Todo o nada: la versión nueva recibe el 100 % de golpe |
| `matches.headers` | Llevar a un grupo concreto a la versión nueva | No hay forma de probar en producción sin afectar a todos |
| Filtro `URLRewrite` | Quitar el prefijo público de forma estándar | Anotaciones propias de cada controlador |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La versión 2 de la API**

`entrada/api-v2.yaml`

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: aurora-api-v2
spec:
  replicas: 1
  selector:
    matchLabels: {app: aurora-api-v2}
  template:
    metadata:
      labels: {app: aurora-api-v2}
    spec:
      containers:
        - name: api
          image: traefik/whoami:v1.12.0
          args: ["--name", "api-v2"]
---
apiVersion: v1
kind: Service
metadata:
  name: aurora-api-v2
spec:
  selector: {app: aurora-api-v2}
  ports: [{port: 80}]
```

`entrada/ruta-canary.yaml`

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: aurora-tienda
spec:
  parentRefs:
    - name: aurora-entrada
  hostnames: ["tienda.aurora.localhost"]
  rules:
    # 1. El equipo de pruebas (X-Version: v2) siempre va a la v2
    - matches:
        - path: {type: PathPrefix, value: /api}
          headers:
            - name: X-Version
              value: v2
      filters:
        - type: URLRewrite
          urlRewrite:
            path: {type: ReplacePrefixMatch, replacePrefixMatch: /}   # /api/pedidos → /pedidos
      backendRefs:
        - name: aurora-api-v2
          port: 80
    # 2. El resto: 80 % a la v1 y 20 % a la v2 (canary)
    - matches:
        - path: {type: PathPrefix, value: /api}
      filters:
        - type: URLRewrite
          urlRewrite:
            path: {type: ReplacePrefixMatch, replacePrefixMatch: /}
      backendRefs:
        - name: aurora-api
          port: 80
          weight: 80
        - name: aurora-api-v2
          port: 80
          weight: 20
    - matches:
        - path: {type: PathPrefix, value: /}
      backendRefs:
        - name: aurora-web
          port: 80
```

```bash
cd ~/labs/kubernetes/aurora/entrada
kubectl apply -f api-v2.yaml > /dev/null
kubectl rollout status deployment/aurora-api-v2 --timeout=120s > /dev/null
kubectl apply -f ruta-canary.yaml
sleep 3
```

```salida
httproute.gateway.networking.k8s.io/aurora-tienda configured
```

**Ejemplo 2 · El reparto por pesos**

```bash
entrada=$(kubectl get svc -A -l app.kubernetes.io/name=traefik -o jsonpath='{.items[0].status.loadBalancer.ingress[0].ip}{.items[0].status.loadBalancer.ingress[0].hostname}')
curl -s -m 3 -o /dev/null "http://$entrada/" || entrada=localhost    # en k3d la IP del balanceador no se ve desde tu máquina: se entra por localhost
for i in $(seq 100); do curl -s -H 'Host: tienda.aurora.localhost' "http://$entrada/api/pedidos" | grep '^Name'; done | sort | uniq -c | awk '{ok = ($3 == "api-v1") ? ($1 >= 65 && $1 <= 95) : ($1 >= 5 && $1 <= 35); print $3, ok ? "dentro del rango esperado" : "fuera de rango: " $1}'
```

```salida
api-v1 dentro del rango esperado
api-v2 dentro del rango esperado
```

Traefik reparte por turnos ponderados, así que con 100 peticiones da exactamente 80 y 20 (la captura lo muestra); otros controladores reparten al azar y el número varía un poco en cada prueba. Por eso el ejemplo comprueba rangos razonables: entre 65 y 95 para la v1 y entre 5 y 35 para la v2. En tu terminal, quita el `awk` para ver los números exactos.

**Ejemplo 3 · Cabecera y reescritura**

```bash
for i in 1 2 3 4 5; do curl -s -H 'Host: tienda.aurora.localhost' -H 'X-Version: v2' "http://$entrada/api/pedidos" | grep '^Name'; done | sort | uniq -c
curl -s -H 'Host: tienda.aurora.localhost' -H 'X-Version: v2' "http://$entrada/api/pedidos" | grep '^GET'
kubectl delete -f ruta-canary.yaml -f gateway.yaml -f api-v2.yaml -f apps.yaml > /dev/null
```

```salida
      5 Name: api-v2
GET /pedidos HTTP/1.1
```

Las 5 peticiones con la cabecera fueron a la v2, y la API recibió `/pedidos`: el filtro `URLRewrite` quitó `/api` sin ninguna anotación propia de Traefik.

#### Comprueba que funciona

1. Cambia los pesos a `50` y `50` y repite el ejemplo 2.
2. Termina el *canary*: pon la v1 en `weight: 0` y la v2 en `100`. Luego borra la regla de la cabecera, que ya no hace falta.
3. **Rompe y comprueba · 2 min:** predice qué pasa si un `backendRef` apunta a un Service que no existe. Cambia `aurora-api-v2` por `aurora-api-v3` en la regla de pesos: el estado de la ruta muestra `ResolvedRefs=False` con el motivo `BackendNotFound`, y la parte del tráfico que iba a ese destino recibe un error `500`.

**Si no ves eso:** si el ejemplo 2 da 100 % a una sola versión, revisa que la regla 2 tenga los dos `backendRefs` con sus `weight` y que la cabecera `X-Version` no se esté enviando.

**Para ir más allá:** [Ingress](https://kubernetes.io/docs/concepts/services-networking/ingress/) · [Retiro de Ingress NGINX](https://kubernetes.io/blog/2025/11/11/ingress-nginx-retirement/) · [Gateway API](https://gateway-api.sigs.k8s.io/) · [Traefik y Gateway API](https://doc.traefik.io/traefik/routing/providers/kubernetes-gateway/) · [Middlewares de Traefik](https://doc.traefik.io/traefik/middlewares/overview/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: k8s10-ingress
pregunta: ¿Qué objeto expone servicios HTTP del clúster hacia afuera y enruta por host/ruta?
texto: Ingress
pista: "Entrada" HTTP al clúster.
paso: Un Service tipo ClusterIP solo es accesible dentro del clúster.
paso: El Ingress da una entrada HTTP externa y enruta por host y ruta.
```

```practica
id: k8s10-controller
pregunta: Para que un Ingress funcione, el clúster necesita...
opciones:
- Nada más
- [x] Un Ingress Controller (p. ej. NGINX) que realmente atienda el tráfico
- Una base de datos
- Un StatefulSet
pista: El objeto Ingress es la regla; alguien debe aplicarla.
paso: El Ingress solo declara las reglas de enrutado.
paso: Un Ingress Controller las implementa recibiendo el tráfico real.
```
