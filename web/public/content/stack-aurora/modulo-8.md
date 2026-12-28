# Módulo 8: Contenedores y despliegue

**Sigues con:** [Módulo 9: Observabilidad](/curso/stack-aurora/9).

"En mi máquina funciona" deja de ser excusa: metes el programa y todo lo que necesita en una **imagen**, y la corres igual en cualquier parte. Después Kubernetes mantiene varias copias vivas.

**Necesitas:** Docker. Este módulo es el puente a los cursos de [Docker](/curso/docker/0) y [Kubernetes](/curso/kubernetes/0).

**Al terminar este módulo podrás:**
- Construir y ejecutar una imagen de tu servicio.
- Configurarlo por entorno sin reconstruirla.
- Desplegar tres réplicas en un Kubernetes local y ver cómo se reponen.

## Punto de partida

```bash
mkdir -p ~/labs/stack-aurora/aurora/m08 && cd ~/labs/stack-aurora/aurora/m08
```

Cada capítulo es un proyecto pequeño y completo. Crea los archivos con su contenido. Las versiones van fijadas para que veas lo mismo que aquí.

`aurora/package.json`

```json
{
  "name": "aurora-m08",
  "private": true,
  "type": "module",
  "dependencies": {
    "express": "5.3.0"
  },
  "devDependencies": {
    "typescript": "5.9.3",
    "tsx": "4.23.16",
    "@types/node": "22.20.5",
    "@types/express": "5.0.6"
  }
}
```

`aurora/tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2023",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "skipLibCheck": true,
    "noEmit": true,
    "allowImportingTsExtensions": true,
    "types": [
      "node"
    ]
  },
  "include": [
    "src"
  ]
}
```

Instala y comprueba las versiones:

```bash
npm install --no-fund --no-audit > /dev/null 2>&1
node -v | cut -d. -f1
npm ls --depth=0 2>/dev/null | grep -oE "[@a-z./-]+@[0-9.]+$"
```

```salida
v22
@types/express@5.0.6
@types/node@22.20.5
express@5.3.0
tsx@4.23.16
typescript@5.9.3
```

## Aprende construyendo

### Tema 1: Contenedores con Docker · Integración · 50 min

#### Explicación

Una **imagen** es un paquete cerrado con el sistema base, Node, tus dependencias y tu código. Un **contenedor** es esa imagen en ejecución, aislada del resto.

El `Dockerfile` es la receta, paso a paso. El orden importa: cada paso queda en caché y solo se repite si cambia lo que usa.

`USER node` evita correr como administrador. `npm ci` instala exactamente lo anotado en `package-lock.json`.

#### Ejemplos

```animacion
sav08-docker
```

`aurora/src/server.ts`

```ts
import express from 'express';
import { hostname } from 'node:os';

const PUERTO = Number(process.env.PUERTO ?? 3000);
const ENTORNO = process.env.ENTORNO ?? 'desarrollo';

const app = express();
app.get('/salud', (_req, res) => void res.json({ ok: true, entorno: ENTORNO, instancia: hostname() }));

const servidor = app.listen(PUERTO, () => console.log(`listo en ${PUERTO} (${ENTORNO})`));
// Al apagar el contenedor llega SIGTERM: terminar lo pendiente y salir.
process.on('SIGTERM', () => {
  console.log('SIGTERM recibido, cerrando');
  servidor.close(() => process.exit(0));
});
```

`aurora/Dockerfile`

```dockerfile
FROM node:22-alpine
WORKDIR /app
# Primero las dependencias: si no cambian, Docker reutiliza esta capa.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src ./src
USER node
EXPOSE 3000
# Node 22 ejecuta TypeScript quitando los tipos, sin compilar antes.
CMD ["node", "--experimental-strip-types", "src/server.ts"]
```

`aurora/.dockerignore`

```text
node_modules
*.log
.env
```

```bash
docker build -q -t aurora-pedidos:1 . > /dev/null && echo "imagen creada"
docker rm -f aurora-api > /dev/null 2>&1
docker run -d --name aurora-api -p 3000:3000 aurora-pedidos:1 > /dev/null
sleep 3
curl -s localhost:3000/salud; echo
docker exec aurora-api whoami
docker stop aurora-api > /dev/null
docker logs aurora-api 2>/dev/null
docker rm aurora-api > /dev/null
```

```salida
imagen creada
{"ok":true,"entorno":"desarrollo","instancia":"df515adb9e34"}
node
listo en 3000 (desarrollo)
SIGTERM recibido, cerrando
```

#### Comprueba que funciona

`whoami` dice `node`, no `root`. El registro muestra que el programa recibió `SIGTERM` y cerró por las buenas.

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Contenedores con Docker», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 2: Configuración por entorno · Integración · 40 min

#### Explicación

La imagen que pruebas debe ser **la misma** que llega a producción. Lo que cambia entre entornos (puerto, direcciones, claves) se pasa al arrancar, con **variables de entorno**.

Si hubiera una imagen por entorno, probarías una cosa y publicarías otra.

Las claves nunca se escriben en el `Dockerfile`: quedan guardadas en las capas de la imagen y cualquiera que la tenga puede leerlas.

#### Ejemplos

```animacion
sav08-config
```

```bash
for e in pruebas produccion; do
  docker run -d --name aurora-$e -e ENTORNO=$e -p 3000:3000 aurora-pedidos:1 > /dev/null
  sleep 2
  curl -s localhost:3000/salud; echo
  docker rm -f aurora-$e > /dev/null
done
docker image ls aurora-pedidos --format "imágenes: {{.Repository}}:{{.Tag}}"
```

```salida
{"ok":true,"entorno":"pruebas","instancia":"ace2c45f1cd6"}
{"ok":true,"entorno":"produccion","instancia":"332ce2cbd867"}
imágenes: aurora-pedidos:1
```

#### Comprueba que funciona

Dos respuestas distintas y una sola imagen.

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Configuración por entorno», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 3: Despliegue a escala con Kubernetes · Integración · 45 min

#### Explicación

**Kubernetes** recibe la descripción de lo que quieres ("tres copias de esta imagen") y trabaja para que siga siendo cierto. Si una copia muere, crea otra.

Un **Deployment** mantiene las réplicas, llamadas **pods**. Un **Service** les da una dirección estable. La **readinessProbe** evita enviar tráfico a un pod que aún no está listo.

Aquí usamos **k3s**, un Kubernetes completo dentro de un contenedor. En AWS el mismo manifiesto se aplica a EKS con una imagen publicada en un registro.

#### Ejemplos

```animacion
sav08-k8s
```

`aurora/k8s.yaml`

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: pedidos
spec:
  replicas: 3
  selector:
    matchLabels: { app: pedidos }
  template:
    metadata:
      labels: { app: pedidos }
    spec:
      containers:
        - name: pedidos
          image: aurora-pedidos:1
          imagePullPolicy: Never   # usa la imagen que importamos, sin registro
          env:
            - { name: ENTORNO, value: produccion }
          readinessProbe:
            httpGet: { path: /salud, port: 3000 }
          resources:
            requests: { cpu: 50m, memory: 64Mi }
            limits: { memory: 128Mi }
---
apiVersion: v1
kind: Service
metadata:
  name: pedidos
spec:
  selector: { app: pedidos }
  ports: [{ port: 80, targetPort: 3000 }]
```

Arranca el clúster (tarda cerca de un minuto) y carga en él tu imagen:

```bash
kc() { docker exec aurora-k3s kubectl "$@"; }
docker rm -f aurora-k3s > /dev/null 2>&1
docker run -d --name aurora-k3s --privileged -p 6443:6443 rancher/k3s:v1.34.1-k3s1 server --disable traefik --disable metrics-server > /dev/null
until kc get nodes 2>/dev/null | grep -q " Ready"; do sleep 3; done
docker save aurora-pedidos:1 | docker exec -i aurora-k3s ctr images import - > /dev/null && echo "clúster listo e imagen cargada"
```

```salida
clúster listo e imagen cargada
```

Aplica el manifiesto, espera a que los pods estén listos y borra uno para ver la reposición:

```bash
kc() { docker exec aurora-k3s kubectl "$@"; }
docker exec -i aurora-k3s kubectl apply -f - < k8s.yaml
kc rollout status deploy/pedidos --timeout=150s > /dev/null
kc get deploy pedidos -o jsonpath="réplicas listas: {.status.readyReplicas}{\"\\n\"}"
kc get pods -o name | sort > antes.txt
kc delete $(head -1 antes.txt) > /dev/null
sleep 3; kc rollout status deploy/pedidos --timeout=150s > /dev/null
kc wait --for=condition=Ready pod -l app=pedidos --timeout=100s > /dev/null 2>&1
kc get pods -o name | sort > despues.txt
kc get deploy pedidos -o jsonpath="tras borrar uno, réplicas listas: {.status.readyReplicas}{\"\\n\"}"
echo "pods con nombre nuevo: $(comm -13 antes.txt despues.txt | wc -l | tr -d ' ')"
```

```salida
deployment.apps/pedidos created
service/pedidos created
réplicas listas: 3
tras borrar uno, réplicas listas: 3
pods con nombre nuevo: 1
```

```bash
docker rm -f aurora-k3s > /dev/null && echo "clúster eliminado"
```

```salida
clúster eliminado
```

```bash
npx tsc --noEmit && echo "tipos: sin errores"
```

```salida
tipos: sin errores
```

#### Comprueba que funciona

Antes y después hay 3 réplicas, y un pod cambió de nombre. Si `rollout status` no termina, mira la causa con `kubectl describe pod`.

**Rompe y comprueba · 2 min:** pon un nombre de imagen inexistente en `aurora/k8s.yaml`, aplica el cambio y revisa `kubectl describe pod`. Verás el fallo al descargar la imagen sin perder las réplicas anteriores si el rollout está protegido; luego restaura la imagen válida.

### Tema 4: Integración y entrega continua (CI/CD) con GitHub Actions · Integración · 40 min

#### Explicación

Publicar compilando a mano desde un portátil termina subiendo código sin pruebas o dependencias distintas a las de producción. Un flujo de **CI/CD** en `.github/workflows/ci.yml` ejecuta automáticamente `npm ci` (versiones exactas del lockfile), `npm test` y `npm run build` en cada Pull Request antes de construir la imagen Docker y desplegar.

La ejecución del runner ocurre en GitHub al hacer `push`, pero puedes verificar en local la estructura obligatoria del archivo YAML antes de subirlo.

#### Ejemplos

```animacion
sa8-cicd
```

`validar-ci.mjs`

```javascript
const workflow = `name: CI Aurora
on: [push, pull_request]
jobs:
  calidad:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - run: npm test
      - run: npm run build`;

function auditarPipeline(yaml) {
  const obligatorios = ['npm ci', 'npm test', 'npm run build'];
  return obligatorios.filter((paso) => !yaml.includes(paso));
}

console.log('Pipeline completo, faltan:', auditarPipeline(workflow));
console.log('Pipeline sin test, faltan:', auditarPipeline(workflow.replace('npm test', 'echo ok')));
```

```bash
node validar-ci.mjs
```

```salida
Pipeline completo, faltan: []
Pipeline sin test, faltan: [ 'npm test' ]
```

#### Comprueba que funciona

1. Ejecuta `node validar-ci.mjs` y comprueba que detecta la ausencia de `npm test`.
2. **Rompe y comprueba · 2 min:** cambia `npm ci` por `npm install` en `workflow` y repite la ejecución. Debe señalar `[ 'npm ci' ]`, porque en CI se usa `npm ci` para respetar el `package-lock.json` sin alterarlo.

**Si no ves eso:** guarda el archivo como `.mjs` o ejecuta con Node.js 22+.

## Autoevaluación del capítulo

```practica
id: sa8-contenedor
pregunta: La MISMA imagen Docker se configura para dev y prod cambiando...
opciones:
- El código fuente
- [x] Las variables de entorno (12-factor), sin reconstruir la imagen
- La base de datos
- El puerto del Dockerfile
pista: Config por entorno, no en la imagen.
paso: El artefacto probado debe ser el que corre en prod.
paso: Solo cambian las variables de entorno; la imagen es la misma.
```

```practica
id: sa8-replicas
pregunta: En un Deployment de Kubernetes con replicas: 3, si matas un pod, ¿qué hace Kubernetes?
opciones:
- Nada
- [x] Crea otro para volver a tener 3 (mantiene el estado deseado)
- Apaga el servicio
- Borra el Deployment
pista: Declaras el resultado; la plataforma lo sostiene.
paso: El manifiesto declara 3 réplicas como estado deseado.
paso: Kubernetes recrea el pod caído para volver a 3.
```

## Qué sigue

En el [Módulo 9](/curso/stack-aurora/9) miras qué hace el sistema cuando no estás delante: logs, métricas y trazas.
