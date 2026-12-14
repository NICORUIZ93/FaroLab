# FaroLogística 360

Capstone independiente de FaroLab para una operación de entregas de última milla. El producto terminado se ejecuta localmente; el curso no crea recursos AWS.

## Flujo implementado

1. Operaciones inicia sesión en Keycloak, crea un pedido y asigna un conductor.
2. `pedidos-service` persiste dueño, asignación, transiciones e historial en PostgreSQL.
3. El conductor inicia sesión con PKCE. El claim firmado `conductor_id` limita su ruta a pedidos asignados.
4. Flutter cambia estados y captura evidencia. Si no hay red, conserva operaciones cifradas e idempotentes.
5. La API valida dueño o conductor asignado, guarda JPEG/PNG en S3 local y registra el evento en una outbox transaccional.
6. El worker publica un mensaje mínimo en SQS, verifica el objeto S3 y marca la evidencia procesada.

```mermaid
flowchart LR
    Web[Portal Angular] -->|OIDC| Orders[pedidos-service]
    Mobile[App Flutter] -->|PKCE y ruta asignada| Orders
    Orders --> DB[(PostgreSQL)]
    Orders -->|JWT relay + mTLS| Drivers[conductores-service]
    Orders -->|imagen| S3[S3 en Floci]
    Orders --> Outbox[(Outbox transaccional)]
    Outbox --> SQS[SQS en Floci]
    SQS --> Worker[Worker de evidencias]
    Worker --> S3
    KC[Keycloak] -. identidad .-> Web
    KC -. identidad .-> Mobile
```

## Componentes locales

| Componente | Ruta | Responsabilidad |
|---|---|---|
| Portal de operaciones | `web/projects/farologistica-portal` | Login, pedidos, asignación, estados y evidencias |
| API de pedidos | `projects/farologistica-360/pedidos-service` | Propiedad, asignación, transiciones, historial y evidencia |
| API de conductores | `projects/farologistica-360/conductores-service` | Consulta de conductores por mTLS |
| App móvil | `projects/farologistica-360/mobile` | Ruta asignada, cambios de estado, cámara y cola offline |
| Realm de identidad | `projects/farologistica-360/keycloak/reparto-realm.json` | Clientes PKCE y claim local del conductor |
| Cloud local | Floci en Compose | Bucket S3, cola SQS y DLQ |
| Pruebas de aceptación | `projects/farologistica-360/scripts` | Identidad, mTLS y flujo completo de evidencia |

El usuario local `bruno` representa al conductor `1`; `ana` es la cuenta de operaciones y dueña de sus pedidos. Contraseñas y usuarios son solo de prueba. No se registra GPS; su uso queda fuera del alcance implementado.

## Levantar y verificar

Desde `projects/farologistica-360`:

```bash
./scripts/generate-certs.sh
docker compose --profile cloud up -d floci
bash scripts/bootstrap-cloud-local.sh
docker compose --profile app --profile cloud up -d --build
bash scripts/verify-live.sh
bash scripts/verify-cloud-local.sh
```

Las pruebas en vivo comprueban scopes, aislamiento entre dueño y otros usuarios, acceso del conductor asignado, transiciones y mTLS. La prueba cloud-local carga un PNG generado, reintenta con la misma clave, comprueba el objeto S3 y espera a que el worker marque `PROCESADA`.

El puerto de Floci está enlazado a `127.0.0.1:4566`. El script de inicialización elimina perfiles AWS del proceso, usa credenciales ficticias y envía la CLI al emulador; no despliega a AWS.

## Validaciones

Desde la raíz del repositorio:

```bash
(cd projects/farologistica-360 && ./gradlew test)
(cd web && npm run test:farologistica && npm run build:farologistica)
(cd projects/farologistica-360/mobile && flutter analyze && flutter test)
```

GitHub CI ejecuta además las validaciones existentes del sitio junto con las pruebas del backend, portal y app móvil. Las pruebas de aceptación requieren Docker, AWS CLI y los servicios Compose.

## Seguridad y límites

- Toda lectura o cambio de pedido se limita a su dueño o al conductor asignado. `conductor_id` es un claim firmado; no se acepta desde un parámetro de la petición.
- Cambios y cargas requieren scope e idempotency key. El servidor valida firma de archivo, MIME y tamaño.
- Los tokens usan el almacén seguro del sistema. La caché y metadatos offline usan almacenamiento seguro; las imágenes pendientes se cifran con AES-GCM antes de guardarse en el dispositivo.
- Asignar un conductor exige `pedidos:write` y `pedidos:read`, porque el JWT se reenvía a `conductores-service`; esa llamada se corta a los 2 s sin conexión y a los 5 s sin respuesta.
- La comunicación interna usa mTLS. Certificados, claves privadas y datos de prueba se mantienen locales y están excluidos de Git.
- Floci no demuestra permisos IAM, costos, cuotas, networking ni paridad total con AWS. AWS queda como etapa opcional posterior, con permisos mínimos, revisión de costos y aprobación humana.

## Ruta del curso

Las ocho lecciones en `web/public/content/farologistica-360/` recorren alcance, contrato, backend seguro, portal, app móvil, S3/SQS, pruebas/CI y operación responsable. El código de este repositorio es la referencia ejecutable de cada lección.
