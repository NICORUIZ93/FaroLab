# Módulo 8: Contenedores y despliegue en la nube

**Vienes de:** [Módulo 7: Pruebas automáticas](/curso/stack-aurora/7).

**Sigues con:** [Módulo 9: Observabilidad](/curso/stack-aurora/9).

Tu aplicación corre en tu máquina. ¿Cómo la llevas a la nube de forma que corra **igual** en todos lados? Con un **contenedor**: un paquete que lleva tu código y todo lo que necesita para ejecutarse. Aquí empaquetas el servicio en una imagen Docker, la configuras por entorno (desarrollo vs producción) sin tocar el código, y ves cómo se despliega a escala con Kubernetes.

**Necesitas:** cualquiera de los servicios de los módulos anteriores. Las pruebas usan Docker; para Kubernetes mostramos el manifiesto (correrlo necesita un clúster).

**Al terminar podrás:**
- Empaquetar un servicio en una imagen Docker y ejecutarlo.
- Configurar la misma imagen por entorno con variables de entorno.
- Leer un manifiesto de Kubernetes y entender cómo escala el servicio.

## Aprende construyendo

### Tema 1: Contenedores con Docker · Integración · 50 min

#### Explicación

Un **contenedor** empaqueta tu código junto con su runtime (Node), sus dependencias y su sistema de archivos, en una **imagen** que corre idéntica en tu portátil y en la nube. El `Dockerfile` es la receta: de qué imagen base partes, qué copias, qué variables fija y qué comando ejecuta. Construyes la imagen una vez y la corres donde sea: se acabó el "en mi máquina funciona".

#### Ejemplos

Una receta mínima para el servicio de usuarios:

```mermaid
flowchart LR
  D["Dockerfile"] -->|docker build| I["Imagen aurora-usuarios:1.0"]
  I -->|docker run| C["Contenedor corriendo :3000"]
```

```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY server.mjs .
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "server.mjs"]
```

Construida y ejecutada de verdad, respondiendo a una petición real:

```salida
respuesta del contenedor: {"servicio":"aurora-usuarios","estado":"ok","entorno":"production"}
aurora-usuarios:1.0 -> 239MB
```

#### Comprueba que funciona

La imagen se construyó (239 MB sobre `node:22-alpine`) y el contenedor respondió a `curl` con `entorno: "production"`. Ese mismo artefacto de 239 MB es el que subes a la nube: corre igual en tu máquina y en el servidor, porque lleva todo dentro.

### Tema 2: Configuración por entorno · Integración · 40 min

#### Explicación

La **misma** imagen debe servir para desarrollo y para producción: no se reconstruye ni se tocan secretos dentro del código. El principio (parte de los "12 factores") es que toda la configuración —puerto, entorno, URL de la base de datos— viene de **variables de entorno**. Cambias las variables, no la imagen. Así el artefacto que probaste es, bit por bit, el que corre en producción.

#### Ejemplos

El mismo código, dos configuraciones, solo cambian las variables:

```mermaid
flowchart LR
  IMG["Imagen (una sola)"] --> DEV["+ vars dev"]
  IMG --> PROD["+ vars prod"]
  DEV --> A["puerto 3000, mongodb://dev"]
  PROD --> B["puerto 8080, mongodb://prod"]
```

```ts
const cfg = {
  puerto: Number(process.env.PORT ?? 3000),
  entorno: process.env.NODE_ENV ?? 'development',
  bd: process.env.DB_URL ?? '(sin configurar)',
};
```

```salida
--- mismo contenedor, dev ---
CONFIG cargada: {"puerto":3000,"entorno":"development","bd":"mongodb://dev"}
--- mismo contenedor, prod (solo cambian las variables) ---
CONFIG cargada: {"puerto":8080,"entorno":"production","bd":"mongodb://prod"}
```

#### Comprueba que funciona

El mismo código cargó dos configuraciones distintas sin recompilar: solo cambiaron `PORT`, `NODE_ENV` y `DB_URL`. En la nube, esas variables (y los secretos del Módulo 3) las inyecta la plataforma, nunca van dentro de la imagen.

### Tema 3: Despliegue a escala con Kubernetes · Integración · 45 min

#### Explicación

En producción no corres un contenedor, corres **muchos** y necesitas que se reinicien solos si caen y se repartan la carga. **Kubernetes** hace eso: le das un **manifiesto** que declara el estado deseado ("quiero 3 copias de esta imagen") y él se encarga de mantenerlo. En AWS lo ofrece EKS; el manifiesto es el mismo. Aplicarlo necesita un clúster, que aquí no levantamos; mostramos el manifiesto, que es lo que se versiona junto al código.

#### Ejemplos

Un `Deployment` que pide 3 réplicas del servicio:

```mermaid
flowchart LR
  M["Manifiesto: replicas=3"] --> K["Kubernetes"]
  K --> P1["Pod 1"]
  K --> P2["Pod 2"]
  K --> P3["Pod 3"]
  K -->|si un pod cae, lo recrea| P1
```

El manifiesto declara la imagen del Tema 1, el número de copias y las variables de entorno del Tema 2. Kubernetes compara el estado real con el deseado y actúa: si un pod se cae o un nodo muere, levanta otro hasta volver a tener 3. El `Service` (no mostrado) reparte las peticiones entre los pods vivos. Todo eso sin que tú vigiles nada: declaras el objetivo y la plataforma lo sostiene.

#### Comprueba que funciona

Con `replicas: 3`, si matas un pod a mano, Kubernetes crea otro en segundos para volver al estado declarado. Esa es la diferencia con `docker run`: no describes *pasos*, describes el *resultado* que quieres y la plataforma lo mantiene. El pipeline del siguiente módulo construye la imagen, corre las pruebas del Módulo 7 y aplica este manifiesto automáticamente.

## Qué sigue

En el **Módulo 9** aprendes a **observar** el sistema en producción: logs estructurados, métricas y trazas para saber qué pasa dentro de esos contenedores cuando algo va mal.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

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
