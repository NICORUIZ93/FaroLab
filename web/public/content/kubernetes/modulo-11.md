# Módulo 11: TLS automático con cert-manager

**Objetivo:** servir tus aplicaciones por **HTTPS** sin manejar certificados a mano: instalar **cert-manager** con Helm, montar una **autoridad de certificación interna** con `Issuers`, pedir certificados con objetos `Certificate`, dejar que un Ingress obtenga el suyo **con una anotación**, usar TLS en un Gateway, y entender la renovación automática y cómo se pasa a **Let's Encrypt** en producción.

Necesitas un clúster local con un controlador de Ingress (capítulo 10, tema 1) y `kubectl`. Instalas **Helm** en el tema 1. Trabajas en `~/labs/kubernetes/aurora/tls`; todos los archivos están completos aquí. Cada salida es la que dio un clúster con Kubernetes 1.37.3, Traefik 3.7, Helm 4.3 y cert-manager 1.21 al ejecutar el ejemplo.

**Vienes de:** [Módulo 10: Ingress y Gateway API: una entrada HTTP para todo el clúster](/curso/kubernetes/10).

**Sigues con:** [Módulo 12: Seguridad I: ServiceAccounts y RBAC](/curso/kubernetes/12).

## Aprende construyendo

### Tema 1: Instalar cert-manager con Helm · Intermedio · 35 min

#### Explicación

Un certificado TLS dice «este servidor es `tienda.aurora.localhost`», está firmado por una **autoridad de certificación** (CA) en la que confía el cliente, y **caduca** (los de Let's Encrypt duran 90 días). Gestionarlos a mano (generar, firmar, guardar como Secret, renovar antes de que venzan, en cada aplicación) es tedioso y es la causa clásica de caídas por «certificado vencido».

**cert-manager** es el estándar en Kubernetes para automatizarlo. Agrega tipos de objeto nuevos (CRD, capítulo 18):

| Objeto | Qué es |
|---|---|
| `Issuer` / `ClusterIssuer` | **Quién firma**: una CA propia, Let's Encrypt, Vault… (`Issuer` en un namespace, `ClusterIssuer` para todo el clúster) |
| `Certificate` | **Qué certificado** quieres: dominios, duración, en qué Secret guardarlo |

cert-manager vigila los `Certificate`, pide la firma al emisor, guarda el resultado en un Secret de tipo `kubernetes.io/tls` y **lo renueva solo** antes de que venza.

Se instala con **Helm**, el gestor de paquetes de Kubernetes (lo estudias a fondo en el capítulo 15): un *chart* es un paquete de manifiestos con valores configurables. Instalar Helm:

| Sistema | Comando |
|---|---|
| macOS | `brew install helm` |
| Windows | `winget install Helm.Helm` |
| Linux | `curl -fsSL https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-4 \| bash` |

#### Ejemplos

```animacion
km11-instalar
```

![Captura real: helm install despliega cert-manager 1.21 con sus CRD y quedan en Running el controlador, el cainjector y el webhook](./figures/m11-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `helm repo add` | Registra el repositorio de charts de cert-manager | Helm no encuentra el chart |
| `--set crds.enabled=true` | Instala los tipos `Certificate`, `Issuer`… | Los manifiestos de certificados fallan con `no matches for kind` |
| `--version` fija | La misma versión en todos los entornos | Cada instalación trae una versión distinta |
| `--wait` | Espera a que todo esté listo | Creas certificados antes de que el webhook responda |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Instalar**

```bash
mkdir -p ~/labs/kubernetes/aurora/tls && cd ~/labs/kubernetes/aurora/tls
helm version --short | cut -d+ -f1
helm repo add jetstack https://charts.jetstack.io > /dev/null && helm repo update jetstack > /dev/null
helm install cert-manager jetstack/cert-manager --version v1.21.3 --namespace cert-manager --create-namespace --set crds.enabled=true --wait --timeout 5m > /dev/null
helm list -n cert-manager -o json | python3 -c "import json,sys; r=json.load(sys.stdin)[0]; print(r['name'], r['chart'], r['status'])"
```

```salida
v4.3.3
cert-manager cert-manager-v1.21.3 deployed
```

**Ejemplo 2 · Lo que quedó instalado**

```bash
kubectl get pods -n cert-manager --no-headers | awk '{print $1, $3}' | sed -E 's/-[a-z0-9]+-[a-z0-9]+ / /'
kubectl api-resources --api-group=cert-manager.io --no-headers | awk '{print $1}'
```

```salida
cert-manager Running
cert-manager-cainjector Running
cert-manager-webhook Running
certificaterequests
certificates
clusterissuers
issuers
```

Tres componentes: el **controlador** (hace el trabajo), el **webhook** (valida los manifiestos antes de guardarlos) y el **cainjector** (inyecta CA en configuraciones de webhooks). Y los tipos nuevos de la API.

**Ejemplo 3 · El webhook valida**

```bash
cat <<'FIN' | kubectl apply --dry-run=server -f - 2>&1 | tail -n 1 | sed 's/.*denied the request: //'
apiVersion: cert-manager.io/v1
kind: Certificate
metadata:
  name: prueba
spec:
  secretName: prueba-tls
  dnsNames: ["prueba.aurora.localhost"]
FIN
```

```salida
The Certificate "prueba" is invalid: spec.issuerRef: Required value
```

`--dry-run=server` envía el manifiesto a la API sin guardarlo: la API lo rechaza porque el esquema del tipo `Certificate`, instalado con sus CRD, exige `issuerRef` (quién lo firma). Las reglas más finas las revisa además el webhook de cert-manager.

#### Comprueba que funciona

1. Ejecuta `helm get values cert-manager -n cert-manager` y encuentra `crds.enabled`.
2. Lista las versiones disponibles del chart con `helm search repo jetstack/cert-manager --versions | head`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si creas un `Certificate` antes de instalar cert-manager. En un clúster sin él, `kubectl apply` falla con `no matches for kind "Certificate" in version "cert-manager.io/v1"` y la pista `ensure CRDs are installed first`: el tipo no existe hasta que se instalan sus CRD.

**Si no ves eso:** si `helm install` falla por tiempo, mira `kubectl get pods -n cert-manager`: una imagen que no se pudo descargar aparece como `ImagePullBackOff`.

---

### Tema 2: Una CA interna con `ClusterIssuers` y `Certificates` · Experto · 45 min

#### Explicación

Para laboratorio y para tráfico **interno** de una empresa, lo habitual es una **CA propia**. Con cert-manager se arma en tres objetos:

1. Un `ClusterIssuer` **autofirmado** (`selfSigned`), solo para poder emitir el certificado de la CA.
2. Un `Certificate` con **`isCA: true`**: el certificado y la clave de la CA, guardados en el Secret `aurora-ca`.
3. Un `ClusterIssuer` de tipo **`ca`** que usa ese Secret para **firmar** los certificados de las aplicaciones.

Luego cada aplicación pide su `Certificate` con `dnsNames` (los nombres que cubre), `duration` y `renewBefore`. El Secret resultante tiene tres claves: `tls.crt` (certificado), `tls.key` (clave privada) y `ca.crt` (la CA, para que los clientes confíen).

#### Ejemplos

```animacion
km11-ca
```

![Captura real: los ClusterIssuers autofirmado y aurora-ca quedan Ready, el Certificate de la tienda se emite en segundos y openssl muestra su emisor Aurora CA interna y sus nombres](./figures/m11-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `isCA: true` | El certificado puede firmar otros | El emisor `ca` no puede firmar con él |
| `ClusterIssuer` de tipo `ca` | Una sola CA para todo el clúster | Cada namespace monta su propia CA |
| `dnsNames` | Los nombres que cubre el certificado | El cliente rechaza el certificado: el nombre no está en su SAN |
| `renewBefore` | Renovar con margen antes de vencer | El certificado vence y el sitio cae |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La CA interna**

`tls/ca.yaml`

```yaml
apiVersion: cert-manager.io/v1
kind: ClusterIssuer
metadata:
  name: autofirmado
spec:
  selfSigned: {}               # solo para emitir el certificado de la CA
---
apiVersion: cert-manager.io/v1
kind: Certificate
metadata:
  name: aurora-ca
  namespace: cert-manager      # el Secret de la CA vive junto a cert-manager
spec:
  isCA: true                   # este certificado puede firmar otros
  commonName: Aurora CA interna
  secretName: aurora-ca
  duration: 87600h             # 10 años
  privateKey:
    algorithm: ECDSA
    size: 256
  issuerRef:
    name: autofirmado
    kind: ClusterIssuer
---
apiVersion: cert-manager.io/v1
kind: ClusterIssuer
metadata:
  name: aurora-ca
spec:
  ca:
    secretName: aurora-ca      # firma con el certificado y la clave de la CA
```

```bash
cd ~/labs/kubernetes/aurora/tls
kubectl apply -f ca.yaml > /dev/null
kubectl wait --for=condition=Ready certificate/aurora-ca -n cert-manager --timeout=60s > /dev/null
kubectl wait --for=condition=Ready clusterissuer/aurora-ca --timeout=60s > /dev/null
kubectl get clusterissuers -o custom-columns=EMISOR:.metadata.name,LISTO:.status.conditions[0].status
```

```salida
EMISOR        LISTO
aurora-ca     True
autofirmado   True
```

**Ejemplo 2 · El certificado de la tienda**

`tls/certificado.yaml`

```yaml
apiVersion: cert-manager.io/v1
kind: Certificate
metadata:
  name: tienda
spec:
  secretName: tienda-tls
  dnsNames:
    - tienda.aurora.localhost
    - api.aurora.localhost
  duration: 2160h              # 90 días, como Let's Encrypt
  renewBefore: 720h            # renovar 30 días antes de vencer
  issuerRef:
    name: aurora-ca
    kind: ClusterIssuer
```

```bash
kubectl apply -f certificado.yaml > /dev/null
kubectl wait --for=condition=Ready certificate/tienda --timeout=60s > /dev/null
kubectl get certificate tienda -o custom-columns=CERTIFICADO:.metadata.name,LISTO:.status.conditions[0].status,SECRET:.spec.secretName
kubectl get secret tienda-tls -o jsonpath='{.type}{"\n"}'
kubectl get secret tienda-tls -o jsonpath='{.data}' | python3 -c "import json,sys; print(' '.join(sorted(json.load(sys.stdin))))"
```

```salida
CERTIFICADO   LISTO   SECRET
tienda        True    tienda-tls
kubernetes.io/tls
ca.crt tls.crt tls.key
```

**Ejemplo 3 · Qué dice el certificado**

Lo inspeccionamos con OpenSSL en un Pod temporal.

```bash
kubectl get secret tienda-tls -o jsonpath='{.data.tls\.crt}' | base64 -d > tienda.crt
kubectl run openssl --image=alpine/openssl:3.5.10 --restart=Never --command -- sleep 300 > /dev/null
kubectl wait --for=condition=Ready pod/openssl --timeout=60s > /dev/null
kubectl cp tienda.crt openssl:/tmp/tienda.crt > /dev/null 2>&1 || kubectl exec -i openssl -- sh -c 'cat > /tmp/tienda.crt' < tienda.crt
kubectl exec openssl -- openssl x509 -in /tmp/tienda.crt -noout -issuer -subject -ext subjectAltName
kubectl get certificate tienda -o jsonpath='renovación programada: {.status.renewalTime}{"\n"}' | sed -E 's/[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9:]+Z/<dentro de unos 60 días>/'
kubectl delete pod openssl --now > /dev/null
```

```salida
issuer=CN=Aurora CA interna
subject=
X509v3 Subject Alternative Name: critical
    DNS:tienda.aurora.localhost, DNS:api.aurora.localhost
renovación programada: <dentro de unos 60 días>
```

Emitido por «Aurora CA interna», cubre los dos dominios (el `subject` va vacío: los clientes modernos solo miran el SAN), y cert-manager ya sabe cuándo renovarlo: 30 días antes de vencer.

#### Comprueba que funciona

1. Crea un segundo `Certificate` para `pagos.aurora.localhost` en otro namespace: el mismo `ClusterIssuer` lo firma.
2. Ejecuta `kubectl describe certificate tienda` y lee los eventos (`Issuing`, `Generated`, `Requested`, `Issued`).
3. **Rompe y comprueba · 2 min:** predice qué pasa si el `issuerRef` nombra un emisor que no existe. Cambia `aurora-ca` por `aurora-caa` y aplica con otro nombre de Secret: el `Certificate` queda `Ready=False`, y `kubectl describe certificaterequest` muestra que el emisor `aurora-caa` no se encuentra. El certificado nunca se emite.

**Si no ves eso:** si el `Certificate` queda `False`, `kubectl describe certificate tienda` y `kubectl get certificaterequests` muestran en qué paso falló.

---

### Tema 3: HTTPS en un Ingress con una sola anotación · Experto · 40 min

#### Explicación

Lo más cómodo de cert-manager: no hace falta escribir el `Certificate`. Si un Ingress tiene la anotación **`cert-manager.io/cluster-issuer: <emisor>`** y una sección **`tls`** con los dominios y el nombre del Secret, cert-manager **crea el `Certificate` solo**, el Secret aparece, y el controlador de Ingress lo usa para servir HTTPS.

El cliente debe confiar en la CA: para tu CA interna, con `curl --cacert ca.crt` (o instalando la CA en el sistema); con Let's Encrypt (tema 4), los navegadores ya confían.

`curl --resolve dominio:443:IP` hace que el nombre resuelva a la IP de tu controlador sin tocar el DNS, manteniendo el nombre correcto para la validación TLS.

#### Ejemplos

```animacion
km11-ingress-tls
```

![Captura real: el Ingress con la anotación cluster-issuer obtiene su certificado automáticamente, curl con la CA interna recibe la respuesta por HTTPS y sin la CA rechaza el certificado](./figures/m11-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `cert-manager.io/cluster-issuer` | cert-manager crea el certificado del Ingress | Hay que escribir y mantener cada `Certificate` |
| `spec.tls[].secretName` | El Secret donde queda el certificado | El controlador sirve un certificado genérico por defecto |
| `--cacert` | El cliente confía en tu CA | `curl: (60) SSL certificate problem` |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La aplicación y su Ingress con TLS**

`tls/web.yaml`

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
          args: ["--name", "web-segura"]
---
apiVersion: v1
kind: Service
metadata:
  name: aurora-web
spec:
  selector: {app: aurora-web}
  ports: [{port: 80}]
---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: aurora-web
  annotations:
    cert-manager.io/cluster-issuer: aurora-ca     # cert-manager crea el certificado solo
spec:
  ingressClassName: traefik
  tls:
    - hosts: ["segura.aurora.localhost"]
      secretName: segura-tls                      # aquí quedará el certificado
  rules:
    - host: segura.aurora.localhost
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: aurora-web
                port: {number: 80}
```

```bash
cd ~/labs/kubernetes/aurora/tls
kubectl apply -f web.yaml > /dev/null
kubectl rollout status deployment/aurora-web --timeout=120s > /dev/null
kubectl wait --for=condition=Ready certificate/segura-tls --timeout=90s
kubectl get certificate segura-tls -o jsonpath='creado por el Ingress: {.metadata.ownerReferences[0].kind}/{.metadata.ownerReferences[0].name}{"\n"}'
```

```salida
certificate.cert-manager.io/segura-tls condition met
creado por el Ingress: Ingress/aurora-web
```

Nadie escribió el `Certificate segura-tls`: lo creó cert-manager a partir del Ingress, que es su dueño.

**Ejemplo 2 · HTTPS con la CA interna**

```bash
kubectl get secret segura-tls -o jsonpath='{.data.ca\.crt}' | base64 -d > ca.crt
entrada=$(kubectl get svc -A -l app.kubernetes.io/name=traefik -o jsonpath='{.items[0].status.loadBalancer.ingress[0].ip}{.items[0].status.loadBalancer.ingress[0].hostname}')
curl -s -m 3 -o /dev/null "http://$entrada/" || entrada=localhost    # en k3d la IP del balanceador no se ve desde tu máquina: se entra por localhost
[ "$entrada" = localhost ] && entrada=127.0.0.1
for i in $(seq 20); do curl -sf -o /dev/null --cacert ca.crt --resolve "segura.aurora.localhost:443:$entrada" https://segura.aurora.localhost/ && break; sleep 2; done
curl -s --cacert ca.crt --resolve "segura.aurora.localhost:443:$entrada" https://segura.aurora.localhost/ | grep -E '^(Name|X-Forwarded-Proto)'
```

```salida
Name: web-segura
X-Forwarded-Proto: https
```

La aplicación recibió la petición con `X-Forwarded-Proto: https`: el controlador terminó el TLS y le pasó el dato.

**Ejemplo 3 · Sin confiar en la CA**

```bash
curl -sS --resolve "segura.aurora.localhost:443:$entrada" https://segura.aurora.localhost/ 2>&1 | head -n 1
curl -s -o /dev/null -w 'TLS verificado: %{ssl_verify_result} (0 = válido)\n' --cacert ca.crt --resolve "segura.aurora.localhost:443:$entrada" https://segura.aurora.localhost/
```

```salida
curl: (60) SSL certificate problem: unable to get local issuer certificate
TLS verificado: 0 (0 = válido)
```

#### Comprueba que funciona

1. Agrega `api.aurora.localhost` a `tls.hosts` y a las reglas, y aplica: cert-manager vuelve a emitir el certificado con los dos nombres.
2. Instala `ca.crt` en el almacén de confianza de tu sistema (en macOS, Acceso a Llaveros) y abre `https://segura.aurora.localhost` en el navegador: sin advertencias. Quítala después.
3. **Rompe y comprueba · 2 min:** predice qué pasa si el dominio de `tls.hosts` no coincide con el de `rules`. Cambia el de `tls` a `otra.aurora.localhost` y aplica: Traefik sirve `segura.aurora.localhost` con su certificado genérico por defecto, y `curl --cacert ca.crt` falla con un error de certificado. Los dos dominios deben coincidir.

**Si no ves eso:** si el certificado no aparece, revisa la anotación (`cluster-issuer`, no `issuer`, para un `ClusterIssuer`) y `kubectl describe ingress aurora-web`.

---

### Tema 4: TLS en Gateway API, renovación y Let's Encrypt · Experto · 40 min

#### Explicación

**En Gateway API**, el TLS se configura en el **Gateway**, que es donde vive el punto de entrada: un *listener* `HTTPS` con `tls.certificateRefs` apuntando al Secret. Las `HTTPRoute` no cambian. (cert-manager también puede crear el certificado a partir del Gateway, activando su soporte de Gateway API; aquí usamos el `Certificate` del tema 2.) En Traefik, el punto de entrada HTTPS es el puerto **8443** (publicado en el 443).

**Renovación:** cert-manager renueva cuando llega `renewalTime`. Para comprobar que la renovación funciona sin esperar meses, se puede forzar: si el Secret desaparece o se marca para reemisión, cert-manager emite uno nuevo con otro número de serie, y los controladores recargan el Secret sin reiniciar nada.

**Let's Encrypt en producción:** con un dominio público que apunte a tu clúster, se cambia solo el emisor. Un `ClusterIssuer` de tipo **ACME** demuestra que controlas el dominio respondiendo un desafío HTTP-01 (a través del Ingress o del Gateway) o DNS-01 (creando un registro en tu DNS):

```text
apiVersion: cert-manager.io/v1
kind: ClusterIssuer
metadata:
  name: letsencrypt
spec:
  acme:
    server: https://acme-v02.api.letsencrypt.org/directory
    email: equipo@tu-dominio.com
    privateKeySecretRef:
      name: letsencrypt-cuenta
    solvers:
      - http01:
          ingress:
            ingressClassName: traefik
```

Este emisor necesita un dominio público y no se puede verificar en un clúster local; por eso aquí va como texto.

#### Ejemplos

```animacion
km11-gateway-tls
```

![Captura real: el Gateway con un listener HTTPS en el puerto 8443 sirve la tienda con el certificado de la CA interna, y al borrar el Secret cert-manager emite uno nuevo con otro número de serie](./figures/m11-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Listener `HTTPS` con `certificateRefs` | El Gateway termina el TLS | El Gateway solo sirve HTTP |
| Renovación automática | Los certificados no vencen | Caídas por «certificado vencido» |
| `ClusterIssuer` ACME | Certificados públicos y gratuitos | Hay que comprar y renovar certificados a mano |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Un Gateway con HTTPS**

`tls/gateway.yaml`

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  name: aurora-segura
spec:
  gatewayClassName: traefik
  listeners:
    - name: https
      protocol: HTTPS
      port: 8443                       # el punto de entrada "websecure" de Traefik
      hostname: tienda.aurora.localhost
      tls:
        mode: Terminate                # el Gateway descifra y reenvía en HTTP
        certificateRefs:
          - name: tienda-tls           # el Secret del Certificate del tema 2
      allowedRoutes:
        namespaces: {from: Same}
---
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: tienda-segura
spec:
  parentRefs: [{name: aurora-segura}]
  hostnames: ["tienda.aurora.localhost"]
  rules:
    - backendRefs: [{name: aurora-web, port: 80}]
```

Para que Traefik atienda Gateways, su soporte de Gateway API debe estar activo (capítulo 10, tema 3). En k3s y k3d:

`tls/traefik-gateway.yaml`

```yaml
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

```bash
cd ~/labs/kubernetes/aurora/tls
kubectl apply -f traefik-gateway.yaml > /dev/null
kubectl wait --for=condition=Accepted gatewayclass/traefik --timeout=180s > /dev/null
kubectl apply -f gateway.yaml > /dev/null
kubectl wait --for=condition=Programmed gateway/aurora-segura --timeout=120s > /dev/null
kubectl get secret tienda-tls -o jsonpath='{.data.ca\.crt}' | base64 -d > ca.crt
for i in $(seq 20); do curl -sf -o /dev/null --cacert ca.crt --resolve "tienda.aurora.localhost:443:$entrada" https://tienda.aurora.localhost/ && break; sleep 2; done
curl -s --cacert ca.crt --resolve "tienda.aurora.localhost:443:$entrada" https://tienda.aurora.localhost/ | grep -E '^(Name|X-Forwarded-Proto)'
```

```salida
Name: web-segura
X-Forwarded-Proto: https
```

**Ejemplo 2 · Forzar una renovación**

Borramos el Secret: cert-manager detecta que falta y emite un certificado nuevo, con otro número de serie.

```bash
serie_antes=$(kubectl get secret tienda-tls -o jsonpath='{.data.tls\.crt}' | base64 -d | sha256sum | cut -c 1-12)
kubectl delete secret tienda-tls > /dev/null
for i in $(seq 45); do kubectl get secret tienda-tls > /dev/null 2>&1 && break; sleep 2; done
kubectl wait --for=condition=Ready certificate/tienda --timeout=60s > /dev/null
serie_despues=$(kubectl get secret tienda-tls -o jsonpath='{.data.tls\.crt}' | base64 -d | sha256sum | cut -c 1-12)
[ "$serie_antes" != "$serie_despues" ] && echo "certificado reemitido: distinto del anterior"
kubectl get certificate tienda -o jsonpath='revisión del certificado: {.status.revision}{"\n"}'
```

```salida
certificado reemitido: distinto del anterior
revisión del certificado: 2
```

**Ejemplo 3 · El sitio sigue funcionando con el certificado nuevo**

```bash
sleep 5
curl -s -o /dev/null -w 'HTTPS: %{http_code} · TLS verificado: %{ssl_verify_result}\n' --cacert ca.crt --resolve "tienda.aurora.localhost:443:$entrada" https://tienda.aurora.localhost/
kubectl delete -f gateway.yaml -f web.yaml -f certificado.yaml > /dev/null
```

```salida
HTTPS: 200 · TLS verificado: 0
```

Traefik recargó el Secret nuevo solo: ningún Pod se reinició. Ese es el día a día de la renovación en producción.

#### Comprueba que funciona

1. Mira `kubectl get certificaterequests`: cada emisión (inicial y renovaciones) deja su `CertificateRequest`.
2. Agrega al Gateway un listener `HTTP` en el puerto `8000` con una `HTTPRoute` que use el filtro `RequestRedirect` (`scheme: https`, `statusCode: 301`): el HTTP redirige al HTTPS.
3. **Rompe y comprueba · 2 min:** predice qué pasa si el listener apunta a un Secret que no existe. Cambia `certificateRefs` a `no-existe-tls`: el estado del Gateway muestra el listener con `ResolvedRefs=False` y el motivo `InvalidCertificateRef`, y el HTTPS de ese dominio deja de responder.

**Si no ves eso:** si `curl` da `connection refused` en el ejemplo 1, el Gateway no quedó programado: `kubectl describe gateway aurora-segura` muestra el estado de cada listener.

**Para ir más allá:** [cert-manager](https://cert-manager.io/docs/) · [Emisor CA](https://cert-manager.io/docs/configuration/ca/) · [Certificados para Ingress](https://cert-manager.io/docs/usage/ingress/) · [Let's Encrypt](https://letsencrypt.org/es/how-it-works/) · [Helm](https://helm.sh/docs/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: k8s11-certmanager
pregunta: ¿Qué hace cert-manager en el clúster?
opciones:
- Balancea carga
- [x] Emite y RENUEVA certificados TLS automáticamente (p. ej. de Let's Encrypt)
- Escala Pods
- Guarda secretos de BD
pista: Automatiza los certificados HTTPS.
paso: Renovar certificados a mano se olvida y expiran.
paso: cert-manager los emite y renueva solo, guardándolos en un Secret.
```

```practica
id: k8s11-tls-secret
pregunta: El certificado TLS que usa el Ingress se guarda en el clúster como...
opciones:
- Un ConfigMap
- [x] Un Secret de tipo TLS
- Un volumen vacío
- Una variable de entorno
pista: Es material sensible (clave privada).
paso: La clave privada del certificado es sensible.
paso: Se guarda en un Secret TLS que el Ingress referencia.
```
