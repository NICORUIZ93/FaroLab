# Módulo 15: Helm: paquetes de Kubernetes

**Objetivo:** dejar de copiar y adaptar YAML a mano con **Helm**, el gestor de paquetes de Kubernetes: instalar aplicaciones de terceros con un comando, configurarlas con **values**, actualizar y **volver atrás** con historial, y empaquetar la Tienda Aurora en un **chart propio** con plantillas, condicionales, validaciones y pruebas.

Necesitas un clúster local y `kubectl` (capítulo 0). Trabajas en `~/labs/kubernetes/aurora/helm`; todos los archivos están completos aquí. Cada salida es la que dio un clúster con Kubernetes 1.37.3 y Helm 4.3.3 al ejecutar el ejemplo.

**Vienes de:** [Módulo 14: Escalado y ubicación: HPA, PDB, afinidad y taints](/curso/kubernetes/14).

**Sigues con:** [Módulo 16: Kustomize: una base y un ajuste por entorno](/curso/kubernetes/16).

## Aprende construyendo

### Tema 1: Qué es Helm: charts, repositorios y releases · Intermedio · 40 min

#### Explicación

Una aplicación real son muchos objetos: Deployment, Service, ConfigMap, Ingress, ServiceAccount… y cada entorno (pruebas, producción) quiere los mismos con distinta configuración. Helm resuelve eso con tres ideas:

| Concepto | Qué es | Analogía |
|---|---|---|
| **Chart** | Un paquete: plantillas de YAML más valores por defecto | Un instalador de una aplicación |
| **Repositorio** | Un sitio que publica charts con versiones (web u OCI, como un registro de imágenes) | Una tienda de aplicaciones |
| **Release** | Una instalación concreta de un chart en el clúster, con nombre y número de revisión | La aplicación instalada |

Helm es solo un cliente: lee tu kubeconfig, rellena las plantillas y envía el YAML resultante a la API. Guarda el historial de cada release en un **Secret** del mismo namespace.

**Instalar Helm 4:**

| Sistema | Comando |
|---|---|
| Mac | `brew install helm` |
| Windows | `winget install Helm.Helm` |
| Linux | `curl -fsSL https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-4 \| bash` |

#### Ejemplos

```animacion
km15-basico
```

![Captura real: helm repo add agrega el repositorio de podinfo, helm install crea la release demo y helm list la muestra deployed en la revisión 1, con su Deployment y su Service](./figures/m15-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `--version` del chart | Instalaciones repetibles | Mañana se instala otra versión sin que lo sepas |
| Nombre de la release | Varias instalaciones del mismo chart | Choque de nombres entre entornos |
| `--wait` | Esperar a que los Pods estén listos | El comando termina aunque la aplicación no arranque |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Agregar un repositorio y buscar**

podinfo es una pequeña aplicación web hecha para probar Kubernetes; su chart se publica como repositorio web y como OCI.

```bash
mkdir -p ~/labs/kubernetes/aurora/helm && cd ~/labs/kubernetes/aurora/helm
helm version --short | cut -d+ -f1
helm repo add podinfo https://stefanprodan.github.io/podinfo
helm repo update podinfo > /dev/null
helm search repo podinfo/podinfo
```

```salida
v4.3.3
"podinfo" has been added to your repositories
NAME           	CHART VERSION	APP VERSION	DESCRIPTION                      
podinfo/podinfo	7.0.0        	7.0.0      	Podinfo Helm chart for Kubernetes
```

**Ejemplo 2 · Instalar una release**

```bash
helm install demo podinfo/podinfo --version 7.0.0 --namespace demo --create-namespace --wait > /dev/null
helm list -n demo -o json | python3 -c "import json, sys; [print(r['name'], r['chart'], r['status'], 'revisión', r['revision']) for r in json.load(sys.stdin)]"
kubectl get deployments,services -n demo
```

```salida
demo podinfo-7.0.0 deployed revisión 1
NAME                           READY   UP-TO-DATE   AVAILABLE   AGE
deployment.apps/demo-podinfo   1/1     1            1           16s

NAME                   TYPE        CLUSTER-IP      EXTERNAL-IP   PORT(S)             AGE
service/demo-podinfo   ClusterIP   10.43.132.152   <none>        9898/TCP,9999/TCP   16s
```

Un comando creó todos los objetos. `helm list -o json` da los datos sin la fecha, que cambia en cada instalación.

**Ejemplo 3 · Qué creó Helm y dónde guarda el historial**

```bash
helm get manifest demo -n demo | grep '^kind:' | sort | uniq -c | sed -E 's/^ +//'
kubectl get secrets -n demo -l owner=helm -o name
kubectl run cliente -n demo --image=curlimages/curl:8.24.0 --command -- sleep 3600 > /dev/null
kubectl wait --for=condition=Ready pod/cliente -n demo --timeout=60s > /dev/null
kubectl exec -n demo cliente -- curl -s http://demo-podinfo:9898/version
```

```salida
1 kind: Deployment
1 kind: Service
secret/sh.helm.release.v1.demo.v1
{
  "commit": "8f30e3ad3bf6e7b49dff35cf5e00bc0fa83233a0",
  "version": "7.0.0"
}
```

`helm get manifest` muestra el YAML exacto que envió; el Secret `sh.helm.release.v1.demo.v1` es la revisión 1 de la release. Los tres últimos comandos crean un Pod `cliente` con `curl` dentro del clúster y consultan la aplicación por su Service.

#### Comprueba que funciona

1. Ejecuta `helm status demo -n demo` y lee las notas que el chart muestra al instalarse.
2. Instala el mismo chart desde el registro OCI, sin agregar repositorio: `helm install demo2 oci://ghcr.io/stefanprodan/charts/podinfo --version 7.0.0 -n demo`. Luego bórralo con `helm uninstall demo2 -n demo`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si instalas otra release con el mismo nombre. Ejecuta de nuevo el `helm install demo …`: falla con `cannot reuse a name that is still in use`. Para cambiar una release se usa `helm upgrade`.

**Si no ves eso:** si `helm repo add` falla, revisa tu conexión; si `helm install` se queda esperando, mira `kubectl get pods -n demo` para ver por qué no arranca el Pod.

---

### Tema 2: Values, upgrade e historial · Intermedio · 40 min

#### Explicación

Cada chart trae un `values.yaml` con sus opciones por defecto. Tú las cambias de dos formas:

- **`-f mis-valores.yaml`**: un archivo con solo lo que cambias. Es la forma recomendada: queda en Git y se revisa.
- **`--set clave=valor`**: para un ajuste rápido en la línea de comandos.

`helm upgrade` aplica una nueva configuración o versión y crea una **revisión** nueva; `helm history` las lista y `helm rollback <release> <revisión>` vuelve a una anterior (creando otra revisión más, no borrando historia).

Con `--rollback-on-failure`, si un upgrade no queda listo dentro de `--timeout`, Helm vuelve solo a la revisión anterior.

#### Ejemplos

```animacion
km15-values
```

![Captura real: el upgrade con un archivo de values pone dos réplicas y el mensaje de la Tienda Aurora, un upgrade con una imagen inexistente falla, y helm rollback vuelve a la revisión 2](./figures/m15-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Archivo de values | Configuración versionada por entorno | Nadie sabe con qué opciones se instaló |
| `helm history` | Saber qué cambió y cuándo | No hay a dónde volver |
| `helm rollback` | Volver a lo que funcionaba en segundos | Hay que reconstruir la configuración anterior a mano |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Qué se puede configurar**

```bash
cd ~/labs/kubernetes/aurora/helm
helm show values podinfo/podinfo --version 7.0.0 | grep -E '^replicaCount|^ui:|^  color|^  message'
helm get values demo -n demo
```

```salida
replicaCount: 1 # @schema type:[integer, string];minimum:0
ui:
  color: "#1f4e8c" # @schema type:[string, number, boolean]
  message: "" # @schema type:[string, number, boolean]
USER-SUPPLIED VALUES:
null
```

`USER-SUPPLIED VALUES: null`: la release usa todos los valores por defecto.

**Ejemplo 2 · Un archivo de values y un upgrade**

`helm/demo-values.yaml`

```yaml
replicaCount: 2
ui:
  message: "Hola desde la Tienda Aurora"
  color: "#34577c"
```

```bash
helm upgrade demo podinfo/podinfo --version 7.0.0 -n demo -f demo-values.yaml --wait > /dev/null
kubectl get deployment demo-podinfo -n demo -o jsonpath='réplicas: {.status.readyReplicas}{"\n"}'
kubectl exec -n demo cliente -- curl -s http://demo-podinfo:9898/ | grep -m 1 '"message"'
helm get values demo -n demo
```

```salida
réplicas: 2
  "message": "Hola desde la Tienda Aurora",
USER-SUPPLIED VALUES:
replicaCount: 2
ui:
  color: '#34577c'
  message: Hola desde la Tienda Aurora
```

**Ejemplo 3 · Un upgrade que falla y el rollback**

```bash
helm upgrade demo podinfo/podinfo --version 7.0.0 -n demo -f demo-values.yaml --set image.tag=no-existe --wait --timeout 30s 2>&1 | grep -o 'context deadline exceeded' | head -n 1
historia='import json, sys; [print(r["revision"], r["status"], "·", r["description"].split(":")[0]) for r in json.load(sys.stdin)]'
helm history demo -n demo -o json | python3 -c "$historia"
helm rollback demo 2 -n demo --wait
helm history demo -n demo -o json | python3 -c "$historia"
helm uninstall demo -n demo
kubectl delete namespace demo > /dev/null
```

```salida
context deadline exceeded
1 superseded · Install complete
2 deployed · Upgrade complete
3 failed · Upgrade "demo" failed
Rollback was a success! Happy Helming!
1 superseded · Install complete
2 superseded · Upgrade complete
3 failed · Upgrade "demo" failed
4 deployed · Rollback to 2
release "demo" uninstalled
```

La revisión 3 quedó `failed` (la imagen no existe); el rollback creó la revisión 4 con la configuración de la 2. Las réplicas viejas nunca dejaron de atender, porque el Deployment no quita Pods sanos hasta que los nuevos están listos (capítulo 2).

#### Comprueba que funciona

1. Ejecuta `helm get values demo -n demo --revision 1` y compáralo con la revisión 2.
2. Repite el upgrade fallido con `--rollback-on-failure` en lugar de `--wait`: Helm vuelve solo a la revisión buena.
3. **Rompe y comprueba · 2 min:** predice qué pasa si en un upgrade omites `-f demo-values.yaml`. Hazlo: la release vuelve a 1 réplica y al mensaje por defecto, porque cada upgrade usa **solo** los values que le das (más los por defecto). Usa siempre el mismo archivo, o `--reset-then-reuse-values` si sabes lo que haces.

**Si no ves eso:** si el ejemplo 3 no muestra `context deadline exceeded`, el upgrade terminó antes del tiempo límite; revisa que `image.tag` apunte a una etiqueta que no exista.

---

### Tema 3: Tu propio chart: plantillas y values · Experto · 50 min

#### Explicación

Un chart es una carpeta:

```text
tienda/
├── Chart.yaml          nombre, versión del chart y versión de la aplicación
├── values.yaml         opciones por defecto
└── templates/          YAML con huecos {{ }} que Helm rellena
    ├── _helpers.tpl    fragmentos reutilizables (no generan objetos)
    └── ...
```

Las plantillas usan el lenguaje de plantillas de Go, con funciones extra:

| Sintaxis | Qué hace |
|---|---|
| `{{ .Values.replicas }}` | Un valor de `values.yaml` |
| `{{ .Release.Name }}` / `{{ .Chart.AppVersion }}` | Datos de la release y del chart |
| `{{ include "tienda.etiquetas" . \| nindent 4 }}` | Inserta un fragmento de `_helpers.tpl`, con sangría |
| `{{ .Values.mensaje \| quote }}` | Pasa el valor por una función (aquí, comillas) |
| `{{ required "falta X" .Values.x }}` | Falla con un mensaje claro si falta el valor |
| `{{- ... -}}` | El guion quita los espacios y saltos de línea de ese lado |

`helm template` muestra el YAML resultante sin tocar el clúster, y `helm lint` revisa errores comunes. `helm create <nombre>` genera un chart de ejemplo completo; aquí escribimos uno pequeño para entender cada línea.

#### Ejemplos

```animacion
km15-chart
```

![Captura real: helm lint aprueba el chart tienda, helm template muestra el Deployment con tres réplicas al cambiar el valor, y required corta el render cuando falta la etiqueta de la imagen](./figures/m15-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `_helpers.tpl` | Etiquetas y nombres escritos una sola vez | Selectores que no coinciden entre objetos |
| `nindent` | Sangría correcta del YAML insertado | YAML inválido |
| `required` | Fallar al renderizar, no en el clúster | Un Pod con imagen `:` vacía |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Lo que genera `helm create`**

```bash
cd ~/labs/kubernetes/aurora/helm
helm create borrador > /dev/null
find borrador -type f | sort
rm -rf borrador
```

```salida
borrador/.helmignore
borrador/Chart.yaml
borrador/templates/NOTES.txt
borrador/templates/_helpers.tpl
borrador/templates/deployment.yaml
borrador/templates/hpa.yaml
borrador/templates/httproute.yaml
borrador/templates/ingress.yaml
borrador/templates/service.yaml
borrador/templates/serviceaccount.yaml
borrador/templates/tests/test-connection.yaml
borrador/values.yaml
```

Un buen punto de partida para proyectos reales; para aprender, escribimos el nuestro.

**Ejemplo 2 · El chart de la Tienda Aurora**

`helm/tienda/Chart.yaml`

```yaml
apiVersion: v2                 # formato de chart de Helm 3 y 4
name: tienda
description: La web de la Tienda Aurora
version: 0.1.0                 # versión del chart (súbela en cada cambio del chart)
appVersion: "1.12.0"           # versión de la aplicación que instala
```

`helm/tienda/values.yaml`

```yaml
replicas: 2
imagen:
  repositorio: traefik/whoami
  etiqueta: "v1.12.0"
mensaje: "Tienda Aurora"
servicio:
  puerto: 80
ingress:
  enabled: false
  host: tienda.aurora.localhost
```

`helm/tienda/templates/_helpers.tpl`

```yaml
{{/* Etiquetas comunes: se escriben una vez y se usan en todos los objetos */}}
{{- define "tienda.etiquetas" -}}
app.kubernetes.io/name: {{ .Chart.Name }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}

{{- define "tienda.version" -}}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
helm.sh/chart: {{ .Chart.Name }}-{{ .Chart.Version }}
{{- end }}
```

`helm/tienda/templates/configmap.yaml`

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: {{ .Release.Name }}-config
  labels:
    {{- include "tienda.etiquetas" . | nindent 4 }}
data:
  WHOAMI_NAME: {{ .Values.mensaje | quote }}
```

`helm/tienda/templates/deployment.yaml`

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ .Release.Name }}-web
  labels:
    {{- include "tienda.etiquetas" . | nindent 4 }}
    {{- include "tienda.version" . | nindent 4 }}
spec:
  replicas: {{ .Values.replicas }}
  selector:
    matchLabels:
      {{- include "tienda.etiquetas" . | nindent 6 }}
  template:
    metadata:
      labels:
        {{- include "tienda.etiquetas" . | nindent 8 }}
      annotations:
        # si cambia el ConfigMap, cambia esta suma y el Deployment reinicia los Pods
        checksum/config: {{ include (print $.Template.BasePath "/configmap.yaml") . | sha256sum }}
    spec:
      containers:
        - name: web
          image: "{{ .Values.imagen.repositorio }}:{{ required "imagen.etiqueta es obligatoria" .Values.imagen.etiqueta }}"
          envFrom:
            - configMapRef:
                name: {{ .Release.Name }}-config
          ports:
            - containerPort: 80
          readinessProbe:
            httpGet: { path: /health, port: 80 }
```

`helm/tienda/templates/service.yaml`

```yaml
apiVersion: v1
kind: Service
metadata:
  name: {{ .Release.Name }}-web
  labels:
    {{- include "tienda.etiquetas" . | nindent 4 }}
spec:
  selector:
    {{- include "tienda.etiquetas" . | nindent 4 }}
  ports:
    - port: {{ .Values.servicio.puerto }}
      targetPort: 80
```

```bash
cd ~/labs/kubernetes/aurora/helm
helm lint tienda
helm template prueba tienda | grep -E '^kind:|^  name:|replicas:|image:|WHOAMI_NAME'
```

```salida
==> Linting tienda
[INFO] Chart.yaml: icon is recommended

1 chart(s) linted, 0 chart(s) failed
kind: ConfigMap
  name: prueba-config
  WHOAMI_NAME: "Tienda Aurora"
kind: Service
  name: prueba-web
kind: Deployment
  name: prueba-web
  replicas: 2
          image: "traefik/whoami:v1.12.0"
```

**Ejemplo 3 · Cambiar valores y validar**

```bash
helm template prueba tienda --set replicas=3 --set mensaje="Rebajas de diciembre" | grep -E 'replicas:|WHOAMI_NAME'
helm template prueba tienda --set imagen.etiqueta="" 2>&1 | sed -E 's/.*(execution error.*)/\1/'
```

```salida
  WHOAMI_NAME: "Rebajas de diciembre"
  replicas: 3
execution error at (tienda/templates/deployment.yaml:23:54): imagen.etiqueta es obligatoria

Use --debug flag to render out invalid YAML
```

`required` detiene el render con tu mensaje antes de que nada llegue al clúster.

#### Comprueba que funciona

1. Ejecuta `helm template prueba tienda --show-only templates/service.yaml` para ver un solo archivo.
2. Cambia `mensaje` y compara con `helm template` la anotación `checksum/config`: cambia, y por eso los Pods se reinician cuando cambia el ConfigMap.
3. **Rompe y comprueba · 2 min:** predice qué pasa si en el Deployment cambias `nindent 8` por `nindent 2` en las etiquetas de la plantilla. Ejecuta `helm lint tienda`: falla con un error de YAML. La sangría importa también dentro de las plantillas.

**Si no ves eso:** si `helm lint` dice que no encuentra `Chart.yaml`, revisa que estás en `~/labs/kubernetes/aurora/helm` y que la carpeta se llama `tienda`.

---

### Tema 4: Condicionales, pruebas y empaquetado · Experto · 45 min

#### Explicación

Para que un chart sirva en varios entornos:

- **`{{- if .Values.ingress.enabled }} … {{- end }}`** crea objetos solo cuando se piden.
- **Pruebas** (`helm test`): Pods con la anotación `"helm.sh/hook": test` que comprueban la instalación; Helm los ejecuta a pedido y dice si pasaron.
- **`helm package`** crea un `.tgz` versionado que se publica en un repositorio o en un registro OCI (`helm push`).
- **`helm upgrade --install`** instala si no existe o actualiza si existe: es el comando típico en CI/CD.

#### Ejemplos

```animacion
km15-publicar
```

![Captura real: con ingress.enabled el render incluye el Ingress, helm upgrade --install despliega la tienda, helm test pasa la prueba de conexión y helm package crea tienda-0.1.0.tgz](./figures/m15-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `if` en plantillas | Objetos opcionales por entorno | Un Ingress en pruebas que no debía existir |
| Hook `test` | Comprobar la release instalada | «Instaló bien» no significa «funciona» |
| `helm package` | Un artefacto versionado e inmutable | Se despliega lo que haya en la carpeta en ese momento |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Un Ingress opcional**

`helm/tienda/templates/ingress.yaml`

```yaml
{{- if .Values.ingress.enabled }}
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: {{ .Release.Name }}-web
  labels:
    {{- include "tienda.etiquetas" . | nindent 4 }}
spec:
  rules:
    - host: {{ .Values.ingress.host }}
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: {{ .Release.Name }}-web
                port:
                  number: {{ .Values.servicio.puerto }}
{{- end }}
```

```bash
cd ~/labs/kubernetes/aurora/helm
echo "sin ingress: $(helm template prueba tienda | grep -c '^kind:') objetos"
helm template prueba tienda --set ingress.enabled=true | grep -E '^kind:|host:'
```

```salida
sin ingress: 3 objetos
kind: ConfigMap
kind: Service
kind: Deployment
kind: Ingress
    - host: tienda.aurora.localhost
```

**Ejemplo 2 · Instalar y probar**

`helm/tienda/templates/tests/conexion.yaml`

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: {{ .Release.Name }}-prueba-conexion
  annotations:
    "helm.sh/hook": test                         # solo corre con helm test
    "helm.sh/hook-delete-policy": before-hook-creation
spec:
  restartPolicy: Never
  containers:
    - name: curl
      image: curlimages/curl:8.24.0
      # falla si la web no responde o si no muestra el mensaje configurado
      command: ["sh", "-c", "curl -s http://{{ .Release.Name }}-web:{{ .Values.servicio.puerto }} | grep 'Name: {{ .Values.mensaje }}'"]
```

```bash
helm upgrade --install tienda tienda -n tienda --create-namespace --wait > /dev/null
helm list -n tienda -o json | python3 -c "import json, sys; [print(r['name'], r['chart'], r['status'], 'revisión', r['revision']) for r in json.load(sys.stdin)]"
helm test tienda -n tienda | grep -E '^(TEST SUITE|Phase)'
kubectl logs tienda-prueba-conexion -n tienda
```

```salida
tienda tienda-0.1.0 deployed revisión 1
TEST SUITE:     tienda-prueba-conexion
Phase:          Succeeded
Name: Tienda Aurora
```

**Ejemplo 3 · Cambiar la configuración y empaquetar**

```bash
helm upgrade --install tienda tienda -n tienda --set mensaje="Rebajas de diciembre" --wait > /dev/null
kubectl run cliente -n tienda --image=curlimages/curl:8.24.0 --command -- sleep 3600 > /dev/null
kubectl wait --for=condition=Ready pod/cliente -n tienda --timeout=60s > /dev/null
kubectl exec -n tienda cliente -- curl -s http://tienda-web | head -n 1
helm package tienda | sed "s#$HOME#~#"
tar -tzf tienda-0.1.0.tgz | sort
helm uninstall tienda -n tienda
kubectl delete namespace tienda > /dev/null
```

```salida
Name: Rebajas de diciembre
Successfully packaged chart and saved it to: ~/labs/kubernetes/aurora/helm/tienda-0.1.0.tgz
tienda/Chart.yaml
tienda/templates/_helpers.tpl
tienda/templates/configmap.yaml
tienda/templates/deployment.yaml
tienda/templates/ingress.yaml
tienda/templates/service.yaml
tienda/templates/tests/conexion.yaml
tienda/values.yaml
release "tienda" uninstalled
```

Gracias a `checksum/config`, cambiar el mensaje reinició los Pods y ya muestran el nuevo. El `.tgz` es lo que se publica: `helm push tienda-0.1.0.tgz oci://<registro>/charts` lo sube a un registro OCI.

#### Comprueba que funciona

1. Instala el paquete en lugar de la carpeta: `helm install otra tienda-0.1.0.tgz -n pruebas --create-namespace`.
2. Ejecuta `helm test tienda -n tienda` después de cambiar el mensaje: la prueba usa el valor nuevo y pasa.
3. **Rompe y comprueba · 2 min:** predice qué pasa con `helm test` si el mensaje que busca la prueba no aparece. Cambia el `grep` de la prueba por un texto que no existe, haz upgrade y ejecuta `helm test`: termina con `Phase: Failed` y error. Las pruebas detectan instalaciones que «arrancan» pero no hacen lo que deben.

**Si no ves eso:** si `helm test` se queda esperando, mira `kubectl get pods -n tienda`: el Pod de prueba puede estar descargando la imagen.

**Para ir más allá:** [Documentación de Helm](https://helm.sh/docs/) · [Guía de plantillas](https://helm.sh/docs/chart_template_guide/) · [Buenas prácticas de charts](https://helm.sh/docs/chart_best_practices/) · [Pruebas de charts](https://helm.sh/docs/topics/chart_tests/) · [podinfo](https://github.com/stefanprodan/podinfo)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: k8s15-helm
pregunta: ¿Qué es Helm?
opciones:
- Un editor de YAML
- [x] El gestor de paquetes de Kubernetes: instala aplicaciones como "charts" parametrizables
- Un Ingress Controller
- Una base de datos
pista: Como apt/npm, pero para Kubernetes.
paso: Desplegar muchas apps con YAML suelto es repetitivo.
paso: Helm empaqueta todo en un chart con valores configurables.
```

```practica
id: k8s15-values
pregunta: En Helm, los valores que cambian entre entornos (réplicas, imagen) van en...
texto: values.yaml
pista: El archivo de "valores" del chart.
paso: El chart tiene plantillas con huecos.
paso: values.yaml rellena esos huecos por entorno sin tocar las plantillas.
```
