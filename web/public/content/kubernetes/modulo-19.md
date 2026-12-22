# Módulo 19: Operators y CRDs: extender Kubernetes

**Objetivo:** dejar de ser solo usuario de Kubernetes y empezar a **extenderlo**. Primero con **CRDs** (CustomResourceDefinitions), que registran tipos de recurso propios de tu dominio (`kind: Backup`), y luego con **Operators**, controladores que observan esos recursos y **reconcilian** el estado real hacia el deseado, aplicando al mundo real el mismo patrón que Kubernetes usa internamente.

**Vienes de:** [Módulo 18: GitOps con Argo CD](/curso/kubernetes/18).

**Sigues con:** [Módulo 20: Proyecto final: la Tienda Aurora en producción](/curso/kubernetes/20).

> **Nota:** este módulo necesita un clúster Kubernetes. En este entorno no hay clúster activo; los manifiestos y las salidas de `kubectl` mostradas corresponden a un clúster real y sirven de referencia para reproducirlas (por ejemplo en kind o minikube).

## Aprende construyendo

### Tema 1: CRDs: un tipo de recurso propio en la API · Experto · 50 min

#### Explicación

Kubernetes trae tipos nativos: `Pod`, `Deployment`, `Service`. Pero tu dominio tiene conceptos que no existen ahí: "un backup programado", "una base de datos gestionada", "un entorno de pruebas efímero". Un **CRD** (CustomResourceDefinition) **registra un tipo nuevo** en la API del clúster. Tras aplicarlo, `kubectl get backups` funciona igual que `kubectl get pods`: el recurso personalizado es ciudadano de primera clase.

El CRD define el **grupo**, el **nombre** (`kind: Backup`, plural `backups`) y un **esquema** OpenAPI que valida los campos del `spec` (por ejemplo `cada: "24h"`). A partir de ahí puedes **declarar** objetos de ese tipo y guardarlos en el clúster. Lo que el CRD **no** hace es actuar: guardar un `Backup` no crea ninguna copia; solo almacena la intención. De eso se encarga el Operator del siguiente tema.

#### Ejemplos

```animacion
km19-crd
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `kind: CustomResourceDefinition` | Registra el tipo nuevo en la API | `kubectl` no reconoce tu recurso (`no resource type`) |
| `group` + `names.plural` | Dan nombre y espacio al recurso | No puedes referirte a él en kubectl ni en RBAC |
| `openAPIV3Schema` | Valida los campos del spec | Se aceptarían objetos con campos inválidos o mal escritos |

**Registro del CRD en el clúster:**

```bash
kubectl apply -f backup-crd.yaml
kubectl get crd backups.aurora.io
```

```salida
customresourcedefinition.apiextensions.k8s.io/backups.aurora.io created
NAME                  CREATED AT
backups.aurora.io     2026-01-10T10:30:00Z
```

#### Comprueba que funciona

Tras aplicar el CRD, ejecuta `kubectl get backups`: ya no da error "no resource type", devuelve una lista vacía (aún no hay objetos). Intenta crear un `Backup` con un campo que no está en el esquema: la API lo rechaza. Eso confirma que el CRD registró el tipo y que su esquema valida de verdad.

### Tema 2: Operators: reconciliar el estado deseado · Experto · 50 min

#### Explicación

Un CRD define un tipo, pero no actúa. El **Operator** es quien le da vida: un **controlador** que corre en el clúster, **observa** los objetos de tu CRD y ejecuta un **bucle de reconciliación**.

Ese bucle lee el estado **deseado** (el `spec` del Backup), consulta el estado **real** (¿cuándo fue la última copia?) y, si no coinciden, **actúa** para acercarlos (crea la copia) y actualiza el `status`. Luego vuelve a mirar pasado un rato. Es el mismo patrón con el que Kubernetes mantiene el número de réplicas de un Deployment, ahora aplicado a tu dominio.

Así automatizas conocimiento operativo (cómo respaldar, cómo recuperar, cómo escalar una base) dentro del propio clúster, en vez de dejarlo en runbooks que alguien ejecuta a mano.

#### Ejemplos

```animacion
km19-operator
```

**Declaras el objeto; el Operator lo hace realidad:**

```bash
kubectl apply -f mi-backup.yaml
kubectl get backup datos-diario -o jsonpath="{.status}"
```

```salida
backup.aurora.io/datos-diario created
{"ultimaCopia":"2026-01-10T10:30:00Z","estado":"OK"}
```

El `status` lo escribió el Operator tras reconciliar: tú solo declaraste *qué* quieres (`cada: 24h`), y el controlador se encargó del *cómo* y dejó constancia del resultado.

#### Comprueba que funciona

Con el Operator corriendo, borra a mano la copia que creó y espera un ciclo de reconciliación: el Operator detecta la diferencia entre deseado y real y vuelve a crearla, dejando el `status` en `OK`. Esa autocorrección —sin que nadie intervenga— es la esencia del patrón Operator y lo que lo distingue de un simple script programado.

## Autoevaluación del capítulo

```practica
id: km19-crd-rol
pregunta: ¿Un CRD por sí solo ejecuta acciones (por ejemplo, crear la copia de un Backup)? Responde sí o no.
texto: no
paso: El CRD solo registra un tipo de recurso y valida su esquema; almacena la intención.
paso: Quien actúa es el Operator (el controlador). El CRD por sí solo no hace nada. Respuesta: no.
```

```practica
id: km19-reconciliar
pregunta: En una palabra, ¿cómo se llama el bucle del Operator que compara el estado deseado con el real y actúa para igualarlos?
texto: reconciliación
texto: reconciliacion
texto: reconcile
paso: El Operator observa el recurso, compara spec (deseado) contra el mundo real.
paso: Si difieren, actúa para igualarlos y repite. Ese bucle se llama reconciliación.
```

## Qué sigue

En el **Módulo 20** llevas la Tienda Aurora a producción, ya con la capacidad de extender el clúster con recursos y controladores propios cuando los tipos nativos no alcanzan.
