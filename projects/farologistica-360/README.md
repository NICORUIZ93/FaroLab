# FaroLogística 360

Capstone local de última milla que integra portal de operaciones, API, identidad, app móvil y procesamiento de evidencia. El flujo completo se ejecuta en Docker y Floci; no crea recursos AWS.

## Qué funciona

- Portal Angular para iniciar sesión, crear y asignar pedidos y revisar estados.
- API Spring Boot con PostgreSQL, scopes OIDC, propiedad del pedido y acceso del conductor solo a pedidos asignados.
- Comunicación mTLS entre `pedidos-service` y `conductores-service`.
- App Flutter para conductores con PKCE, transiciones permitidas, evidencia desde cámara y cola offline cifrada e idempotente.
- Evidencia JPEG/PNG en S3 local, outbox transaccional, publicación SQS y worker idempotente.
- Pruebas automatizadas y scripts de aceptación de extremo a extremo.

## Requisitos

- Docker Desktop o Docker Engine con Compose
- JDK 25
- Node.js 22+
- Flutter 3.50+
- OpenSSL, AWS CLI, `curl`, `jq` y Python 3

## Levantar el entorno local

Desde esta carpeta:

```bash
./scripts/generate-certs.sh
docker compose --profile cloud up -d floci
bash scripts/bootstrap-cloud-local.sh
docker compose --profile app --profile cloud up -d --build
```

`generate-certs.sh` se ejecuta una sola vez; los certificados generados quedan ignorados por Git. El bootstrap fuerza credenciales ficticias y `http://localhost:4566`. No usa una cuenta AWS.

Verifica identidad, propiedad, conductor asignado y mTLS:

```bash
bash scripts/verify-live.sh
```

Verifica además carga S3, reintento idempotente, outbox, SQS y estado `PROCESADA`:

```bash
bash scripts/verify-cloud-local.sh
```

## Ejecutar los clientes

Portal, en otra terminal desde `web/`:

```bash
npm ci
npm run start:farologistica
```

Abre `http://localhost:4200`. Usuario de operaciones: `ana` / `ana-local-only`.

App Flutter para Android Emulator:

```bash
cd projects/farologistica-360/mobile
flutter pub get
adb reverse tcp:8180 tcp:8180
adb reverse tcp:8081 tcp:8081
flutter run
```

En el simulador iOS, inicia `flutter run -d ios` desde esa carpeta. Usuario de conductor: `bruno` / `bruno-local-only`. Las credenciales y los flujos de contraseña son exclusivamente locales.

## Pruebas

Desde la raíz del repositorio:

```bash
(cd projects/farologistica-360 && ./gradlew test)
(cd web && npm run test:farologistica && npm run build:farologistica)
(cd projects/farologistica-360/mobile && flutter analyze && flutter test)
```

## Servicios locales

| Servicio | URL |
|---|---|
| Portal | `http://localhost:4200` |
| Keycloak | `http://localhost:8180/realms/reparto` |
| Pedidos API | `http://localhost:8081` |
| Conductores API (mTLS) | `https://localhost:8082` |
| Floci | `http://localhost:4566` |
| PostgreSQL | `localhost:5433` |

Detén los contenedores sin borrar los volúmenes locales:

```bash
docker compose --profile app --profile cloud stop
```

## Seguridad y límites

La app guarda tokens en el almacén seguro del sistema y cifra imágenes pendientes con AES-GCM antes de conservarlas. El servidor valida firma y emisor del JWT, scopes, propiedad o asignación del pedido y firma/tipo del archivo. Asignar un conductor exige los scopes `pedidos:write` y `pedidos:read`, porque el token se reenvía a `conductores-service`. Esa llamada interna se corta a los 2 s si no conecta y a los 5 s si no responde (`REPARTO_HTTP_CONNECT_TIMEOUT` y `REPARTO_HTTP_READ_TIMEOUT`).

Floci permite probar APIs compatibles; no valida IAM, costos ni paridad completa con AWS. No ejecutes `terraform apply` ni despliegues reales como parte de este curso. AWS es una fase opcional que requiere revisión y aprobación humanas.
