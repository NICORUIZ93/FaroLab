# Módulo 7: Operación y entrega responsable

> **Avance del proyecto: 93 % → 100 %** — Cierras el sistema completo con el `Dockerfile` no-root, el archivo `docker-compose.yml` completo, la secuencia completa de arranque, un runbook seguro de datos y los controles obligatorios antes de evaluar AWS.

**Vienes de:** [Módulo 6: Integración, pruebas y CI](/curso/farologistica-360/6).

### Tema 1: Arquitectura local con Floci · Experto · 40 min

#### Explicación

¿Alguna vez escuchaste *"en mi computador sí funcionaba"*? **Docker** elimina ese problema empaquetando tu programa junto con la versión exacta de Java en una caja sellada (un **contenedor**) que corre idéntico en Windows, macOS, Linux o un servidor.

Usamos un único `Dockerfile` **multi-etapa** (`ARG MODULE`): la primera etapa usa el kit de desarrollo (`eclipse-temurin:25-jdk`) para compilar el `.jar`, y la etapa final copia únicamente ese `.jar` a una imagen más liviana (`eclipse-temurin:25-jre`) ejecutada como usuario sin privilegios (`USER app`).

**Docker Compose** (`docker-compose.yml`) actúa como director de orquesta para encender los 6 servicios en orden usando perfiles (`--profile cloud` y `--profile app`), montando solo los certificados necesarios en lectura (`:ro`).

**Conceptos nuevos en este tema:**

- **Dockerfile multi-etapa (`AS build`):** la primera imagen incluye el JDK completo para compilar; la imagen final solo lleva el JRE y el `.jar`, reduciendo tamaño y superficie de ataque.
- **Usuario no-root (`USER app`):** si un atacante comprometiera la aplicación, no tendría privilegios `root` dentro del contenedor.
- **Perfiles de Docker Compose (`profiles: ["app"]`):** permiten levantar solo infraestructura base (`floci`) para aprovisionar antes de arrancar los microservicios.
- **Volúmenes nombrados (`postgres-data`, `floci-data`):** guardan los datos fuera del ciclo de vida del contenedor para no perder pedidos al reiniciar.

#### Ejemplos

**Recorrido interactivo — Docker Compose endurecido, usuario no-root y runbook diario:**

```animacion
fl07-compose-runbook
```

```pasos
titulo: Operación diaria segura del stack completo
paso: Empaqueta ambos servicios en imágenes Docker multi-etapa corriendo siempre como usuario sin privilegios (USER app).
paso: Monta cada certificado mTLS de forma individual en modo solo lectura (:ro) siguiendo el principio de mínimo privilegio.
paso: Usa docker compose stop y up -d en tu día a día para conservar intactos PostgreSQL y el bucket S3 de Floci.
paso: Audita la cola DLQ (ApproximateNumberOfMessages = 0) y deja AWS solo como fase opcional con presupuesto aprobado.
```

**Entiende cada pieza antes de programar (por qué existe y qué se rompe si falta):**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `USER app` (`uid=999`) en Dockerfile | Impide que un fallo en la JVM dé permisos de `root` sobre el contenedor | Una vulnerabilidad remota comprometería todo el contenedor como administrador |
| Montaje por archivo `:ro` (sin `ca.key`) | Aplica mínimo privilegio: cada servicio solo ve su propio certificado | Montar `./certs` completo expondría la llave privada de la CA |
| `docker compose stop` vs `down -v` | Diferencia parada diaria (conserva datos) de reinicio limpio desde cero | Usar `down -v` por hábito borra pedidos en PostgreSQL y fotos en Floci S3 |

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'actorBkg': '#dbeafe', 'actorBorder': '#2563eb', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'labelBoxBkgColor': '#f8fafc', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
    Base[Base: postgres + keycloak] --> App[Perfil app: conductores + pedidos]
    Base --> Cloud[Perfil cloud: floci + evidence-worker]
    App -->|mTLS + JWT| App
    App -->|S3 + DB| Cloud
    Cloud -->|SQS + HeadObject| Floci[(Floci :4566)]
```

**Archivos completos — `projects/farologistica-360/Dockerfile`, `.dockerignore` y `docker-compose.yml`**

```dockerfile
# projects/farologistica-360/Dockerfile
FROM eclipse-temurin:25-jdk AS build

WORKDIR /workspace
ARG MODULE
COPY gradlew gradlew.bat settings.gradle.kts build.gradle.kts ./
COPY gradle ./gradle
COPY conductores-service/build.gradle.kts ./conductores-service/
COPY pedidos-service/build.gradle.kts ./pedidos-service/
COPY . .
RUN chmod +x ./gradlew && ./gradlew ":${MODULE}:bootJar" --no-daemon

FROM eclipse-temurin:25-jre

WORKDIR /app
ARG MODULE
RUN groupadd --system app && useradd --system --gid app app
COPY --from=build --chown=app:app "/workspace/${MODULE}/build/libs/${MODULE}-0.0.1-SNAPSHOT.jar" /app/app.jar
USER app
EXPOSE 8081 8082
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
```

<details>
<summary>Red de seguridad: comparar con el archivo completo — projects/farologistica-360/docker-compose.yml (131 líneas)</summary>

```yaml
# projects/farologistica-360/docker-compose.yml
name: farologistica-360

services:
  postgres:
    image: postgres:17.6
    environment:
      POSTGRES_DB: pedidos
      POSTGRES_USER: pedidos
      POSTGRES_PASSWORD: local-only
    ports:
      - "5433:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U pedidos -d pedidos"]
      interval: 3s
      timeout: 3s
      retries: 20
    volumes:
      - postgres-data:/var/lib/postgresql/data

  keycloak:
    image: quay.io/keycloak/keycloak:26.8
    command: ["start-dev", "--import-realm", "--hostname=http://localhost:8180"]
    environment:
      KC_BOOTSTRAP_ADMIN_USERNAME: admin
      KC_BOOTSTRAP_ADMIN_PASSWORD: local-only
      KC_HEALTH_ENABLED: "true"
    ports:
      - "8180:8080"
    volumes:
      - ./keycloak/reparto-realm.json:/opt/keycloak/data/import/reparto-realm.json:ro

  floci:
    image: floci/floci:2.6.0
    profiles: ["cloud"]
    restart: unless-stopped
    environment:
      FLOCI_STORAGE_MODE: hybrid
      FLOCI_STORAGE_PERSISTENT_PATH: /app/data
      FLOCI_SERVICES_UI_ENABLED: "false"
    ports:
      - "127.0.0.1:4566:4566"
    volumes:
      - floci-data:/app/data

  conductores-service:
    build:
      context: .
      args:
        MODULE: conductores-service
    profiles: ["app"]
    restart: unless-stopped
    depends_on:
      keycloak:
        condition: service_started
    environment:
      REPARTO_JWT_ISSUER_URI: http://localhost:8180/realms/reparto
      REPARTO_JWK_SET_URI: http://keycloak:8080/realms/reparto/protocol/openid-connect/certs
      REPARTO_MTLS_CA_CERTIFICATE: file:/app/certs/ca.crt
      CONDUCTORES_MTLS_CERTIFICATE: file:/app/certs/conductores.crt
      CONDUCTORES_MTLS_PRIVATE_KEY: file:/app/certs/conductores.key
    volumes:
      - ./certs/ca.crt:/app/certs/ca.crt:ro
      - ./certs/conductores.crt:/app/certs/conductores.crt:ro
      - ./certs/conductores.key:/app/certs/conductores.key:ro
    ports:
      - "8082:8082"

  pedidos-service:
    build:
      context: .
      args:
        MODULE: pedidos-service
    profiles: ["app"]
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
      keycloak:
        condition: service_started
      conductores-service:
        condition: service_started
      floci:
        condition: service_started
    environment:
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres:5432/pedidos
      REPARTO_JWT_ISSUER_URI: http://localhost:8180/realms/reparto
      REPARTO_JWK_SET_URI: http://keycloak:8080/realms/reparto/protocol/openid-connect/certs
      REPARTO_MTLS_CA_CERTIFICATE: file:/app/certs/ca.crt
      PEDIDOS_MTLS_CERTIFICATE: file:/app/certs/pedidos.crt
      PEDIDOS_MTLS_PRIVATE_KEY: file:/app/certs/pedidos.key
      REPARTO_CONDUCTORES_URL: https://conductores-service:8082
      FAROLOGISTICA_AWS_ENDPOINT: http://floci:4566
    volumes:
      - ./certs/ca.crt:/app/certs/ca.crt:ro
      - ./certs/pedidos.crt:/app/certs/pedidos.crt:ro
      - ./certs/pedidos.key:/app/certs/pedidos.key:ro
    ports:
      - "8081:8081"

  evidence-worker:
    build:
      context: .
      args:
        MODULE: pedidos-service
    profiles: ["cloud"]
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
      floci:
        condition: service_started
    environment:
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres:5432/pedidos
      SPRING_PROFILES_ACTIVE: worker
      SPRING_MAIN_WEB_APPLICATION_TYPE: none
      REPARTO_JWT_ISSUER_URI: http://localhost:8180/realms/reparto
      REPARTO_JWK_SET_URI: http://keycloak:8080/realms/reparto/protocol/openid-connect/certs
      REPARTO_MTLS_CA_CERTIFICATE: file:/app/certs/ca.crt
      PEDIDOS_MTLS_CERTIFICATE: file:/app/certs/pedidos.crt
      PEDIDOS_MTLS_PRIVATE_KEY: file:/app/certs/pedidos.key
      REPARTO_CONDUCTORES_URL: https://conductores-service:8082
      FAROLOGISTICA_AWS_ENDPOINT: http://floci:4566
    volumes:
      - ./certs/ca.crt:/app/certs/ca.crt:ro
      - ./certs/pedidos.crt:/app/certs/pedidos.crt:ro
      - ./certs/pedidos.key:/app/certs/pedidos.key:ro

volumes:
  postgres-data:
  floci-data:
```

</details>

```bash
cd projects/farologistica-360
./scripts/generate-certs.sh
docker compose --profile cloud up -d floci
bash scripts/bootstrap-cloud-local.sh
docker compose --profile app --profile cloud up -d --build
bash scripts/verify-live.sh && bash scripts/verify-cloud-local.sh
```

```salida
Servicios Up: postgres (healthy), keycloak, floci, conductores-service, pedidos-service, evidence-worker
verify-live.sh y verify-cloud-local.sh: OK
```

**Evidencia real de los 6 contenedores y usuario no-root (`docker compose ps` + `exec pedidos-service id`):**

```salida
NAME                                      STATUS
farologistica-360-conductores-service-1   Up 14 seconds
farologistica-360-evidence-worker-1       Up 10 seconds
farologistica-360-floci-1                 Up 2 minutes (healthy)
farologistica-360-keycloak-1              Up 14 seconds
farologistica-360-pedidos-service-1       Up 10 seconds
farologistica-360-postgres-1              Up 14 seconds (healthy)

uid=999(app) gid=999(app) groups=999(app)
```

**Para ir más allá:** revisa el despliegue real de contenedores en [GitHub Actions CI (#49063917095)](https://github.com/NICORUIZ93/FaroLab/actions/runs/49063917095).

#### Comprueba que funciona

1. Ejecuta la secuencia completa de arranque en `projects/farologistica-360` y verifica con `docker compose exec pedidos-service id` que el proceso corre como usuario `app`.
2. Confirma que `evidence-worker` reutiliza el mismo artefacto de `pedidos-service` desactivando el servidor web con `SPRING_MAIN_WEB_APPLICATION_TYPE=none`.
3. Verifica que `conductores-service` no recibe credenciales de PostgreSQL ni la llave privada de `pedidos-service`.

### Tema 2: Logs, métricas y recuperación · Experto · 40 min

#### Explicación

En operación diaria los registros ayudan a diagnosticar fallos sin filtrar secretos. Ni `EventoOutboxPublisher` ni `WorkerEvidencia` registran tokens `Bearer`, contraseñas ni contenido binario de evidencias; únicamente escriben identificadores numéricos y motivos técnicos.

Para apagar tu equipo sin perder pedidos creados ni objetos en Floci S3, detén los contenedores con `stop` (que conserva los volúmenes `postgres-data` y `floci-data`). Reserva `down -v` únicamente cuando quieras reiniciar el laboratorio desde cero.

**Diferencia práctica entre comandos de apagado:**
- `docker compose ... stop`: apaga los procesos y conserva intactos contenedores, base de datos PostgreSQL y objetos en Floci S3.
- `docker compose ... down`: elimina contenedores y red, pero conserva los volúmenes nombrados (`postgres-data` y `floci-data`).
- `docker compose ... down -v`: borra también los volúmenes; exige volver a correr `bootstrap-cloud-local.sh` al reiniciar.

#### Ejemplos

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'actorBkg': '#dbeafe', 'actorBorder': '#2563eb', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'labelBoxBkgColor': '#f8fafc', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
    Stop[docker compose stop] -->|Conserva volúmenes| Vol[(postgres-data + floci-data)]
    Vol -->|up -d| Resume[Datos restaurados]
    Worker[evidence-worker] -->|5 fallos| DLQ[Inspección en DLQ]
```

**Runbook diario — detener, reanudar y auditar la cola DLQ**

```bash
cd projects/farologistica-360

# Parada segura sin borrar base de datos ni objetos S3:
docker compose --profile app --profile cloud stop

# Reanudar conservando estado:
docker compose --profile app --profile cloud up -d

# Verificar mensajes en la DLQ de Floci:
AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test AWS_DEFAULT_REGION=us-east-1 \
  aws --endpoint-url http://localhost:4566 sqs get-queue-attributes \
  --queue-url http://localhost:4566/000000000000/farologistica-procesamiento-evidencias-dlq \
  --attribute-names ApproximateNumberOfMessages
```

```salida
{
  "Attributes": {
    "ApproximateNumberOfMessages": "0"
  }
}
```

#### Comprueba que funciona

1. Crea un pedido en el portal Angular, detén la pila con `docker compose --profile app --profile cloud stop`, vuelve a levantarla con `up -d` y comprueba que el pedido reaparece intacto.
2. Verifica que `ApproximateNumberOfMessages` en la DLQ local permanece en `"0"` tras completar pruebas normales.
3. Si alguna vez limpias todo con `down -v`, vuelve a ejecutar `bash scripts/bootstrap-cloud-local.sh` porque el volumen nuevo de Floci arranca vacío.

### Tema 3: AWS opcional con presupuesto y reversión · Experto · 45 min

#### Explicación

Aunque Floci permite programar contra el AWS SDK oficial en local, **no replica** evaluación real de políticas IAM, aislamiento de red VPC, cuotas de servicio ni facturación por peticiones o almacenamiento.

Por ello el proyecto termina en local. Cualquier paso futuro a AWS debe ejecutarse en una fase separada con aprobación humana explícita, roles IAM mínimos por servicio (`s3:PutObject` para API; `s3:HeadObject` + `sqs:ReceiveMessage`/`DeleteMessage` para worker), alertas de presupuesto y un plan probado de eliminación.

#### Ejemplos

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'actorBkg': '#dbeafe', 'actorBorder': '#2563eb', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'labelBoxBkgColor': '#f8fafc', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
    Local[Capstone 100% funcional en local] --> Plan[Revisión de IAM, red y costos]
    Plan --> Gate{¿Aprobación humana y presupuesto?}
    Gate -->|No| Keep[Continuar en local con Floci sin costo]
    Gate -->|Sí| AWS[Despliegue separado con rollback probado]
```

**Lista de control previa antes de aprobar una fase AWS**

| Dimensión | Estado actual en FaroLogística 360 | Requisito antes de pasar a AWS |
|---|---|---|
| Identidad y secretos | Keycloak local + `test`/`test` en `127.0.0.1:4566` | Roles IAM dedicados + Secrets Manager (cero llaves estáticas) |
| Transporte | mTLS local (`certs/`) + loopback | TLS obligatorio con ACM en balanceadores e internos |
| Presupuesto y limpieza | Costo `$0` en Docker | AWS Budgets con alerta + ciclo de vida S3 para expiración |
| Reversión | `docker compose --profile app --profile cloud down -v` | Procedimiento documentado de vaciado S3 y borrado de recursos |

```bash
grep "FAROLOGISTICA_AWS_ENDPOINT" projects/farologistica-360/docker-compose.yml
```

```salida
FAROLOGISTICA_AWS_ENDPOINT: http://floci:4566
```

#### Comprueba que funciona

1. **Hito 100 % completado:** tienes construido de principio a fin **FaroLogística 360** (dos microservicios mTLS + PostgreSQL + Keycloak PKCE + portal Angular + app Flutter cifrada + Floci S3/SQS/DLQ + pruebas + CI + Docker Compose).
2. Verifica en `docker-compose.yml` y `application.yml` que ninguna configuración apunta a `amazonaws.com` ni crea infraestructura en la nube.
3. Si decides preparar una fase AWS opcional en tu portafolio, redacta primero tu estimación mensual y guía de rollback antes de ejecutar cualquier herramienta de infraestructura.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si detienes el stack con `docker compose --profile app --profile cloud stop` y luego lo levantas con `up -d`, ¿tienes que volver a correr `bootstrap-cloud-local.sh`?
2. **Comprueba:** verifica que los volúmenes `postgres-data` y `floci-data` sobreviven intactos a `stop`, y que solo necesitas `bootstrap-cloud-local.sh` después de un `down -v`.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fa7-observabilidad
pregunta: Para operar FaroLogística con responsabilidad, ¿qué permite reaccionar a tiempo ante un problema?
opciones:
- Solo mirar la app a ojo
- [x] Logs, métricas y alarmas que avisan cuando algo se sale de lo normal
- Nada, se espera a que el usuario reclame
- Reiniciar cada noche
pista: Observabilidad = ver y ser avisado.
paso: Sin señales, un fallo se descubre tarde (por el usuario).
paso: Logs, métricas y alarmas avisan a tiempo para reaccionar.
```

```practica
id: fa7-reversion
pregunta: Al desplegar en AWS con responsabilidad, además de un presupuesto, hay que tener...
opciones:
- Más servidores siempre
- [x] Un plan de reversión (rollback) para volver atrás si el despliegue falla
- Un solo entorno
- Acceso root para todos
pista: Poder deshacer un despliegue malo.
paso: Un despliegue puede introducir fallos en producción.
paso: El plan de reversión permite volver a la versión anterior rápido.
```
