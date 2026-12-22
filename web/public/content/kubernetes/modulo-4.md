# Módulo 4: ConfigMaps y Secrets: la configuración fuera de la imagen

**Objetivo:** separar la configuración del código como en producción: guardar ajustes en **ConfigMaps** y datos sensibles en **Secrets**, entregarlos a los contenedores como variables de entorno o como archivos, saber qué cambios llegan solos a un Pod en marcha y cuáles exigen reiniciarlo, y conocer los límites reales de seguridad de un Secret.

Necesitas un clúster local y `kubectl` (capítulo 0). Trabajas en `~/labs/kubernetes/aurora/config`; todos los archivos están completos aquí. Cada salida es la que dio un clúster con Kubernetes 1.37.3 al ejecutar el ejemplo.

**Vienes de:** [Módulo 3: Services y DNS: una dirección estable para Pods que cambian](/curso/kubernetes/3).

**Sigues con:** [Módulo 5: Probes, recursos y QoS: Pods sanos y bien dimensionados](/curso/kubernetes/5).

## Aprende construyendo

### Tema 1: ConfigMaps como variables de entorno · Básico · 40 min

#### Explicación

La misma imagen debe servir en desarrollo, pruebas y producción; lo que cambia es la **configuración**: la URL de la base de datos, el nivel de registros, el nombre de la tienda. Escribirla dentro de la imagen obliga a construir una imagen por entorno.

Un **ConfigMap** es un objeto que guarda pares **clave → valor** (texto). Se crea de tres formas:

| Forma | Comando |
|---|---|
| Desde un manifiesto YAML | `kubectl apply -f config.yaml` (la forma de Git) |
| Desde valores sueltos | `kubectl create configmap <nombre> --from-literal=CLAVE=valor` |
| Desde archivos | `kubectl create configmap <nombre> --from-file=archivo.conf` |

Un Pod lo consume como **variables de entorno** de dos maneras:

- **`envFrom.configMapRef`**: todas las claves del ConfigMap se vuelven variables.
- **`env[].valueFrom.configMapKeyRef`**: una variable concreta, tomada de una clave concreta (y con el nombre que tú elijas).

Importante: las variables de entorno se leen **una sola vez, al arrancar el contenedor**. Si cambias el ConfigMap, los Pods en marcha no se enteran hasta que se reinician.

#### Ejemplos

```animacion
km04-configmap-env
```

![Captura real: el ConfigMap aurora-config tiene tres claves y el Pod de la API las recibe como variables con envFrom, más NIVEL_LOG tomada de una clave concreta](./figures/m04-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `data` del ConfigMap | Guarda la configuración fuera de la imagen | Una imagen distinta por cada entorno |
| `envFrom` | Todas las claves como variables, de una vez | Hay que listar variable por variable |
| `configMapKeyRef` | Una clave concreta con el nombre de variable que quieras | El nombre de la clave tendría que ser el de la variable |

Más ejemplos, de a un escalón:

**Ejemplo 1 · El ConfigMap**

`config/configmap.yaml`

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: aurora-config
data:
  TIENDA_NOMBRE: "Tienda Aurora"
  TIENDA_MONEDA: "COP"
  log.nivel: "info"           # una clave con punto no sirve como nombre de variable
```

```bash
mkdir -p ~/labs/kubernetes/aurora/config && cd ~/labs/kubernetes/aurora/config
kubectl apply -f configmap.yaml
kubectl get configmap aurora-config -o jsonpath='{.data}'; echo
```

```salida
configmap/aurora-config created
{"TIENDA_MONEDA":"COP","TIENDA_NOMBRE":"Tienda Aurora","log.nivel":"info"}
```

**Ejemplo 2 · Consumirlo como variables**

`config/api.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: aurora-api
spec:
  containers:
    - name: api
      image: alpine:3.25
      command: ["sh", "-c", "env | grep -E '^(TIENDA_|NIVEL_LOG)' | sort; sleep 3600"]
      envFrom:
        - configMapRef:
            name: aurora-config        # TIENDA_NOMBRE y TIENDA_MONEDA, tal cual
      env:
        - name: NIVEL_LOG              # nombre de variable elegido por nosotros…
          valueFrom:
            configMapKeyRef:
              name: aurora-config
              key: log.nivel           # …tomado de esta clave
```

```bash
kubectl apply -f api.yaml
kubectl wait --for=condition=Ready pod/aurora-api --timeout=60s > /dev/null
kubectl logs aurora-api
```

```salida
pod/aurora-api created
NIVEL_LOG=info
TIENDA_MONEDA=COP
TIENDA_NOMBRE=Tienda Aurora
```

`envFrom` no creó una variable para `log.nivel` porque un nombre de variable no puede llevar punto; por eso la tomamos con `configMapKeyRef` y la llamamos `NIVEL_LOG`.

**Ejemplo 3 · Cambiar el ConfigMap no cambia las variables**

```bash
kubectl patch configmap aurora-config -p '{"data":{"TIENDA_NOMBRE":"Tienda Aurora Medellín"}}' > /dev/null
kubectl exec aurora-api -- sh -c 'echo "en el Pod en marcha: $TIENDA_NOMBRE"'
kubectl delete pod aurora-api --now > /dev/null && kubectl apply -f api.yaml > /dev/null
kubectl wait --for=condition=Ready pod/aurora-api --timeout=60s > /dev/null
kubectl exec aurora-api -- sh -c 'echo "en un Pod nuevo: $TIENDA_NOMBRE"'
```

```salida
en el Pod en marcha: Tienda Aurora
en un Pod nuevo: Tienda Aurora Medellín
```

El Pod en marcha conserva el valor con el que arrancó; uno nuevo lee el actual. Con un Deployment, `kubectl rollout restart` (capítulo 2) recrea los Pods de forma gradual para aplicar la configuración nueva.

#### Comprueba que funciona

1. Crea un ConfigMap con `kubectl create configmap prueba --from-literal=COLOR=azul --from-literal=TAMANO=grande` y míralo con `kubectl get configmap prueba -o yaml`.
2. Agrega `optional: true` a `configMapKeyRef` y apunta a una clave que no existe: el Pod arranca sin esa variable.
3. **Rompe y comprueba · 2 min:** predice qué pasa si el ConfigMap no existe. Cambia `name: aurora-config` por `name: aurora-configg` en `envFrom` y recrea el Pod: queda en `CreateContainerConfigError`, y `kubectl describe pod aurora-api` dice `configmap "aurora-configg" not found`. Corrígelo.

**Si no ves eso:** si el Pod arranca pero falta una variable, revisa con `kubectl describe pod aurora-api` la sección `Environment`: muestra de dónde viene cada variable.

---

### Tema 2: ConfigMaps como archivos y cambios en caliente · Intermedio · 45 min

#### Explicación

Muchas aplicaciones leen su configuración de **archivos** (`nginx.conf`, `application.yaml`, `config.json`). Un ConfigMap montado como **volumen** convierte cada clave en un archivo dentro de una carpeta del contenedor.

A diferencia de las variables, los archivos de un ConfigMap montado **se actualizan solos** cuando cambias el ConfigMap: el kubelet los sincroniza periódicamente (en este clúster tardó alrededor de un minuto). La aplicación tiene que volver a leer el archivo para notarlo: algunas lo hacen solas, otras necesitan una señal o un reinicio.

Dos excepciones que no se actualizan: las claves montadas con **`subPath`** (un solo archivo en una carpeta existente) y, como ya viste, las variables de entorno.

Un uso clásico: la configuración de Nginx en un ConfigMap, montada en `/etc/nginx/conf.d`, para cambiar el servidor sin construir otra imagen.

#### Ejemplos

```animacion
km04-configmap-archivos
```

![Captura real: el ConfigMap con default.conf montado en Nginx sirve la ruta /salud, y al cambiar el ConfigMap el archivo dentro del Pod cambia solo sin reiniciarlo](./figures/m04-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `volumes[].configMap` | Cada clave del ConfigMap se vuelve un archivo | La configuración tendría que ir dentro de la imagen |
| `mountPath` | Dónde ve el contenedor esos archivos | El contenedor no encuentra su configuración |
| Actualización automática | Los archivos cambian sin recrear el Pod | Cada ajuste obliga a reiniciar |
| `subPath` | Montar un solo archivo sin tapar la carpeta | Ese archivo ya no se actualiza solo |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La configuración de Nginx en un ConfigMap**

`config/nginx-config.yaml`

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: aurora-nginx
data:
  default.conf: |           # la clave es el nombre del archivo; el valor, su contenido
    server {
        listen 80;
        location /salud {
            default_type text/plain;
            return 200 "ok\n";
        }
        location / {
            default_type text/plain;
            return 200 "Tienda Aurora v1\n";
        }
    }
```

`config/web.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: aurora-web
spec:
  volumes:
    - name: conf
      configMap:
        name: aurora-nginx       # cada clave del ConfigMap será un archivo
  containers:
    - name: nginx
      image: nginx:1.30-alpine
      volumeMounts:
        - name: conf
          mountPath: /etc/nginx/conf.d   # reemplaza la carpeta por la del ConfigMap
```

```bash
cd ~/labs/kubernetes/aurora/config
kubectl apply -f nginx-config.yaml -f web.yaml
kubectl wait --for=condition=Ready pod/aurora-web --timeout=180s > /dev/null
for i in $(seq 20); do kubectl exec aurora-web -- wget -qO- 127.0.0.1/salud > /dev/null 2>&1 && break; sleep 2; done
kubectl exec aurora-web -- ls /etc/nginx/conf.d
kubectl exec aurora-web -- wget -qO- 127.0.0.1/salud
kubectl exec aurora-web -- wget -qO- 127.0.0.1/
```

```salida
configmap/aurora-nginx created
pod/aurora-web created
default.conf
ok
Tienda Aurora v1
```

**Ejemplo 2 · El archivo cambia solo**

Cambiamos el texto a «v2» y esperamos a que el kubelet sincronice el archivo, sin tocar el Pod.

```bash
sed -i.bak 's/Tienda Aurora v1/Tienda Aurora v2/' nginx-config.yaml && rm nginx-config.yaml.bak
kubectl apply -f nginx-config.yaml
for i in $(seq 50); do kubectl exec aurora-web -- grep -q v2 /etc/nginx/conf.d/default.conf 2>/dev/null && break; sleep 3; done; kubectl exec aurora-web -- grep -q v2 /etc/nginx/conf.d/default.conf && echo "el archivo cambió dentro del Pod, sin reiniciarlo"
kubectl get pod aurora-web -o jsonpath='reinicios: {.status.containerStatuses[0].restartCount}{"\n"}'
kubectl exec aurora-web -- wget -qO- 127.0.0.1/
```

```salida
configmap/aurora-nginx configured
el archivo cambió dentro del Pod, sin reiniciarlo
reinicios: 0
Tienda Aurora v1
```

`sed -i.bak` cambia el archivo en el sitio dejando una copia `.bak` que borramos enseguida: es la forma que funciona igual en Mac y en Linux (el `sed -i` a secas de Linux falla en Mac).

El archivo cambió, pero Nginx sigue respondiendo «v1»: leyó la configuración al arrancar.

**Ejemplo 3 · Que la aplicación relea el archivo**

Nginx relee su configuración con `nginx -s reload`, sin cortar conexiones.

```bash
kubectl exec aurora-web -- nginx -s reload 2>&1 | grep -v notice
sleep 1
kubectl exec aurora-web -- wget -qO- 127.0.0.1/
kubectl delete pod aurora-web --now > /dev/null
```

```salida
Tienda Aurora v2
```

En producción, lo habitual es que un Deployment se reinicie de forma gradual cuando cambia su configuración (con `rollout restart`, o automáticamente con herramientas como Kustomize o Helm, capítulos 15 y 16).

#### Comprueba que funciona

1. Agrega al ConfigMap una segunda clave `extra.conf` y comprueba con `ls` que aparece como archivo dentro del Pod (puede tardar un minuto).
2. Monta solo `default.conf` con `subPath: default.conf` y `mountPath: /etc/nginx/conf.d/default.conf`, cambia el ConfigMap y comprueba que ese archivo **no** se actualiza.
3. **Rompe y comprueba · 2 min:** predice qué pasa si la configuración de Nginx tiene un error. Borra una `}` en `default.conf` del ConfigMap, espera a que llegue al Pod y ejecuta `kubectl exec aurora-web -- nginx -t`: dice `unexpected end of file`. Si hubieras hecho `reload`, Nginx lo habría rechazado y seguiría con la configuración anterior. Corrígelo.

**Si no ves eso:** si el archivo tarda más de dos minutos en cambiar, revisa que no uses `subPath`, y que el ConfigMap se haya actualizado de verdad: `kubectl get configmap aurora-nginx -o yaml`.

---

### Tema 3: Secrets: datos sensibles y sus límites reales · Intermedio · 45 min

#### Explicación

Un **Secret** se parece a un ConfigMap, pero está pensado para datos sensibles: contraseñas, tokens, claves, certificados. Diferencias:

- Los valores se guardan en **base64** en el campo `data` (o en texto en `stringData`, que Kubernetes convierte). **Base64 no es cifrado**: cualquiera que pueda leer el Secret lo decodifica en un comando.
- Kubernetes los trata con más cuidado: se pueden **cifrar en reposo** en `etcd` (si el administrador lo configura), el kubelet los monta en memoria (`tmpfs`) y no en disco, y el acceso se controla por separado con RBAC (capítulo 12).
- Tienen **tipos**: `Opaque` (genérico), `kubernetes.io/tls` (certificado y clave), `kubernetes.io/dockerconfigjson` (credenciales de un registro privado de imágenes).

Se consumen igual que un ConfigMap: como variables (`secretKeyRef`, `envFrom.secretRef`) o como archivos (`volumes[].secret`). Como archivos, con **`defaultMode: 0400`** solo el dueño puede leerlos. Montarlos como archivos es preferible: una variable de entorno la ve cualquier proceso del contenedor y suele terminar en registros de errores.

Las contraseñas reales **no se guardan en Git** dentro de un Secret en YAML (es solo base64). Las opciones profesionales son crearlas desde el gestor de secretos de la empresa: **Sealed Secrets** (cifradas para Git), **External Secrets Operator** (sincroniza desde AWS Secrets Manager, Vault…) o la integración del proveedor de nube.

#### Ejemplos

```animacion
km04-secrets
```

![Captura real: el Secret aurora-db guarda la contraseña en base64 que se decodifica con un comando, y el Pod la lee como archivo de solo lectura en /etc/secretos, montado en memoria (tmpfs)](./figures/m04-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `stringData` | Escribir el valor en texto; Kubernetes lo pasa a base64 | Hay que codificar a mano cada valor |
| Montar como archivo | Solo el proceso que lo lee lo ve | La contraseña aparece en `env` y en volcados de errores |
| `defaultMode: 0400` | Solo el dueño del archivo puede leerlo | Cualquier usuario del contenedor lo lee |
| RBAC sobre `secrets` | Quién puede leerlos se controla aparte | Cualquiera con acceso al namespace ve las contraseñas |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Crear un Secret y ver que base64 no es cifrado**

```bash
cd ~/labs/kubernetes/aurora/config
kubectl create secret generic aurora-db --from-literal=usuario=aurora --from-literal=clave='S3cret0-Aurora!'
kubectl get secret aurora-db -o jsonpath='{.type}{"\n"}'
kubectl get secret aurora-db -o jsonpath='{.data.clave}{"\n"}'
kubectl get secret aurora-db -o jsonpath='{.data.clave}' | base64 -d; echo
```

```salida
secret/aurora-db created
Opaque
UzNjcmV0MC1BdXJvcmEh
S3cret0-Aurora!
```

Un comando basta para leer la contraseña. La protección de un Secret está en **quién puede pedirlo** (RBAC) y en cifrar `etcd`, no en el base64.

**Ejemplo 2 · Montarlo como archivos de solo lectura**

`config/api-secreto.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: aurora-api-db
spec:
  securityContext:
    runAsUser: 1000          # el proceso corre como el usuario 1000…
    fsGroup: 1000            # …y los archivos del volumen pertenecen a su grupo
  volumes:
    - name: secretos
      secret:
        secretName: aurora-db
        defaultMode: 0400    # solo lectura y solo para el dueño
  containers:
    - name: api
      image: alpine:3.25
      command: ["sh", "-c", "sleep 3600"]
      volumeMounts:
        - name: secretos
          mountPath: /etc/secretos
          readOnly: true
```

```bash
kubectl apply -f api-secreto.yaml
kubectl wait --for=condition=Ready pod/aurora-api-db --timeout=60s > /dev/null
kubectl exec aurora-api-db -- ls /etc/secretos
kubectl exec aurora-api-db -- sh -c 'stat -L -c "%a %n" /etc/secretos/clave; echo "la API lee: $(cat /etc/secretos/usuario)"'
kubectl exec aurora-api-db -- sh -c 'env | grep -ci clave || true' | awk '{print "variables con la clave: " $1}'
kubectl exec aurora-api-db -- sh -c 'mount | grep /etc/secretos | cut -d" " -f1,5'
```

```salida
pod/aurora-api-db created
clave
usuario
440 /etc/secretos/clave
la API lee: aurora
variables con la clave: 0
tmpfs tmpfs
```

Los archivos tienen permiso `440`: el `0400` que pedimos más lectura para el grupo, que agrega Kubernetes porque el Pod declara `fsGroup` (así el usuario 1000, que pertenece a ese grupo, puede leerlos). La contraseña no está en las variables de entorno y el volumen es `tmpfs`: vive en memoria, nunca en el disco del nodo.

**Ejemplo 3 · Un Secret para un registro privado de imágenes**

Para descargar imágenes de un registro privado, el Pod referencia un Secret de tipo `dockerconfigjson` en `imagePullSecrets`. Lo generamos sin enviarlo al clúster, para ver su forma.

```bash
kubectl create secret docker-registry registro-aurora --docker-server=ghcr.io --docker-username=aurora-ci --docker-password=token-de-ejemplo --dry-run=client -o jsonpath='{.type}{"\n"}'
kubectl create secret docker-registry registro-aurora --docker-server=ghcr.io --docker-username=aurora-ci --docker-password=token-de-ejemplo --dry-run=client -o jsonpath='{.data.\.dockerconfigjson}' | base64 -d | grep -o '"ghcr.io":{"username":"aurora-ci"'
kubectl delete pod aurora-api-db --now > /dev/null
```

```salida
kubernetes.io/dockerconfigjson
"ghcr.io":{"username":"aurora-ci"
```

En el Pod se usaría con `spec.imagePullSecrets: [{name: registro-aurora}]`.

#### Comprueba que funciona

1. Crea un Secret desde un manifiesto con `stringData` y compruébalo con `kubectl get secret <nombre> -o yaml`: el valor aparece en `data`, en base64.
2. Pasa la contraseña como variable con `secretKeyRef` en otro Pod y compárala con la versión en archivo: ¿quién puede verla en cada caso?
3. **Rompe y comprueba · 2 min:** predice qué pasa si `runAsUser` no es el dueño de los archivos. Quita `fsGroup: 1000` del Pod y recréalo: `cat /etc/secretos/clave` falla con `Permission denied`, porque los archivos `0400` pertenecen a `root` y el proceso es el usuario 1000. Restaura `fsGroup`.

**Si no ves eso:** si `base64 -d` muestra basura, copiaste el valor con un salto de línea de más; usa exactamente el comando del ejemplo 1.

---

### Tema 4: Configuración inmutable y actualizaciones seguras · Experto · 40 min

#### Explicación

En producción, cambiar un ConfigMap «en caliente» tiene un problema: los Pods de un Deployment lo leen en momentos distintos, y un error en la configuración se propaga a todos sin control ni forma de volver atrás.

La práctica profesional:

1. **ConfigMaps y Secrets inmutables** (`immutable: true`): una vez creados no se pueden cambiar. El kubelet deja de vigilarlos (menos carga en el clúster con miles de Pods) y nadie puede modificarlos por accidente.
2. **Un nombre nuevo por versión** (`aurora-config-v2`, o con un *hash* del contenido como hacen Kustomize y Helm): para cambiar la configuración se crea un ConfigMap nuevo y se cambia la referencia en el Deployment.
3. Como la plantilla del Deployment cambia, eso dispara un **rolling update** normal (capítulo 2): gradual, con `rollout status` y con **`rollout undo`** si algo sale mal, porque la revisión anterior apunta al ConfigMap anterior, que sigue ahí intacto.

#### Ejemplos

```animacion
km04-inmutable
```

![Captura real: el ConfigMap inmutable rechaza el cambio, el Deployment pasa a aurora-config-v2 con un rolling update y rollout undo vuelve a la configuración v1](./figures/m04-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `immutable: true` | Nadie cambia la configuración en uso | Un cambio accidental llega a todos los Pods sin control |
| Nombre por versión | Cambiar la configuración cambia la plantilla | El Deployment no se entera del cambio |
| Rolling update + undo | La configuración nueva se despliega y se revierte como el código | Un error de configuración no tiene vuelta atrás rápida |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Un ConfigMap inmutable**

`config/config-v1.yaml`

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: aurora-config-v1
immutable: true              # no se puede modificar después de crearlo
data:
  DESCUENTO: "10"
```

```bash
cd ~/labs/kubernetes/aurora/config
kubectl apply -f config-v1.yaml
kubectl patch configmap aurora-config-v1 -p '{"data":{"DESCUENTO":"50"}}' 2>&1 | cut -c 1-130
```

```salida
configmap/aurora-config-v1 created
The ConfigMap "aurora-config-v1" is invalid: data: Forbidden: field is immutable when `immutable` is set
```

**Ejemplo 2 · El Deployment y la versión 2 de la configuración**

`config/promos.yaml`

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: aurora-promos
spec:
  replicas: 2
  selector:
    matchLabels:
      app: aurora-promos
  template:
    metadata:
      labels:
        app: aurora-promos
    spec:
      terminationGracePeriodSeconds: 2   # sleep no atiende SIGTERM: no esperar 30 s al reemplazar Pods
      containers:
        - name: promos
          image: alpine:3.25
          command: ["sh", "-c", "echo \"descuento activo: $DESCUENTO %\"; sleep 3600"]
          envFrom:
            - configMapRef:
                name: aurora-config-v1   # la versión de la configuración es parte de la plantilla
```

`config/config-v2.yaml`

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: aurora-config-v2
immutable: true
data:
  DESCUENTO: "15"
```

```bash
kubectl apply -f promos.yaml > /dev/null
kubectl rollout status deployment/aurora-promos --timeout=120s > /dev/null
kubectl logs -l app=aurora-promos | sort -u
kubectl apply -f config-v2.yaml > /dev/null
viejos=$(kubectl get pods -l app=aurora-promos -o name)
sed -i.bak 's/aurora-config-v1 /aurora-config-v2 /' promos.yaml && rm promos.yaml.bak
kubectl apply -f promos.yaml
kubectl rollout status deployment/aurora-promos --timeout=120s | tail -n 1
kubectl wait --for=delete $viejos --timeout=60s > /dev/null 2>&1
kubectl logs -l app=aurora-promos | sort -u
```

```salida
descuento activo: 10 %
deployment.apps/aurora-promos configured
deployment "aurora-promos" successfully rolled out
descuento activo: 15 %
```

Cambiar el nombre del ConfigMap cambió la plantilla, y el Deployment hizo un rolling update normal.

**Ejemplo 3 · Volver a la configuración anterior**

```bash
viejos=$(kubectl get pods -l app=aurora-promos -o name)
kubectl rollout undo deployment/aurora-promos 2>/dev/null
kubectl rollout status deployment/aurora-promos --timeout=120s | tail -n 1
kubectl wait --for=delete $viejos --timeout=60s > /dev/null 2>&1
kubectl logs -l app=aurora-promos | sort -u
kubectl delete -f promos.yaml -f config-v1.yaml -f config-v2.yaml -f configmap.yaml > /dev/null
kubectl delete configmap aurora-nginx > /dev/null; kubectl delete secret aurora-db > /dev/null; kubectl delete pod aurora-api --now > /dev/null
```

```salida
deployment.apps/aurora-promos rolled back
deployment "aurora-promos" successfully rolled out
descuento activo: 10 %
```

La configuración v1 seguía ahí, intacta e inmutable, y volver a ella fue un `undo` como cualquier otro.

#### Comprueba que funciona

1. Crea `config-v3.yaml` con `DESCUENTO: "20"`, despliégalo y revisa `kubectl rollout history deployment/aurora-promos`.
2. Intenta borrar una clave de un ConfigMap inmutable con `kubectl edit`: también se rechaza. Lo único permitido es borrarlo entero.
3. **Rompe y comprueba · 2 min:** predice qué pasa si borras un ConfigMap que un Deployment todavía usa. Con `aurora-promos` apuntando a `aurora-config-v2`, borra `aurora-config-v2` y luego `kubectl rollout restart deployment/aurora-promos`: los Pods nuevos quedan en `CreateContainerConfigError` y los viejos siguen atendiendo (gracias a `maxUnavailable`). No borres versiones de configuración que alguna revisión todavía usa.

**Si no ves eso:** si el `sed` no cambió el archivo, revisa que la línea diga exactamente `name: aurora-config-v1   # la versión…` (con espacio después de `v1`).

**Para ir más allá:** [ConfigMaps](https://kubernetes.io/docs/concepts/configuration/configmap/) · [Secrets](https://kubernetes.io/docs/concepts/configuration/secret/) · [Buenas prácticas con Secrets](https://kubernetes.io/docs/concepts/security/secrets-good-practices/) · [Cifrado en reposo](https://kubernetes.io/docs/tasks/administer-cluster/encrypt-data/) · [External Secrets Operator](https://external-secrets.io/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: k8s4-configmap
pregunta: ¿Qué objeto guarda configuración NO sensible fuera de la imagen (URLs, flags)?
texto: ConfigMap
pista: Config que no es secreta.
paso: Meter config en la imagen obliga a reconstruir para cambiarla.
paso: Un ConfigMap la mantiene fuera y se inyecta al Pod.
```

```practica
id: k8s4-secret
pregunta: Para datos sensibles (contraseñas, tokens), ¿qué objeto se usa?
texto: Secret
pista: Como ConfigMap pero para secretos.
paso: Una contraseña no debe ir en un ConfigMap plano ni en la imagen.
paso: Un Secret la guarda aparte (y puede cifrarse en reposo).
```
