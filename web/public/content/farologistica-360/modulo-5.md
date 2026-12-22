# Módulo 5: Evidencias y procesamiento con S3, SQS y Floci

> **Avance del proyecto: 75 % → 85 %** — Implementas el aprovisionamiento completo de Floci (`bootstrap-cloud-local.sh`), `AwsLocalConfiguration`, el modelo Outbox (`EvidenciaPedido` + `EventoOutbox`), `EvidenciaService` con validación binaria real y el worker idempotente SQS.

**Vienes de:** [Módulo 4: Aplicación Flutter para conductores](/curso/farologistica-360/4).

**Sigues con:** [Módulo 6: Integración, pruebas y CI](/curso/farologistica-360/6).

### Tema 1: Carga autorizada de evidencia en S3 · Integración · 45 min

#### Explicación

¿Por qué no guardamos las fotos de entrega directamente dentro de PostgreSQL? Porque las bases de datos relacionales están pensadas para texto, números y relaciones, no para gigabytes de imágenes pesadas. En sistemas reales las fotos van a una bodega de archivos (**S3**) y las tareas lentas en segundo plano pasan por una fila de tickets (**SQS**).

Para aprender y probar exactamente el mismo código profesional sin abrir cuenta ni pagar en Amazon AWS, levantamos **Floci (`floci/floci:2.6.0`)** en `127.0.0.1:4566`. Antes de arrancar la API, `bootstrap-cloud-local.sh` crea automáticamente la bodega (`farologistica-evidencias`), la fila principal y la caja de fallos (**DLQ**).

En Spring Boot, `AwsLocalConfiguration` configura `S3Client` con `.pathStyleAccessEnabled(true)`, indispensable para dirigir llamadas SDK v2 hacia `http://localhost:4566` o `http://floci:4566`.

**Conceptos nuevos en este tema:**

- **Floci:** emulador ligero de servicios AWS (S3 y SQS) que corre como contenedor Docker local sin pedir cuenta ni tarjeta.
- **Bucket S3:** almacén de objetos (archivos binarios) donde guardamos las fotos de entrega fuera de PostgreSQL para no inflar la base de datos.
- **Cola SQS y DLQ (Dead-Letter Queue):** cola de mensajes asíncronos; si un mensaje falla `maxReceiveCount: 5` veces, SQS lo mueve a la DLQ para investigarlo sin frenar el sistema.
- **Path-style access:** usa `http://floci:4566/<bucket>/<clave>` en lugar de `<bucket>.floci:4566`, obligatorio en emuladores locales.

#### Ejemplos

**Recorrido interactivo — validación binaria, S3 en Floci, Outbox y Worker SQS:**

```animacion
fl05-floci-outbox
```

```pasos
titulo: Pipeline asíncrono de evidencias con cero pérdida de mensajes
paso: EvidenciaService inspecciona los bytes mágicos del archivo y rechaza con 415 cualquier archivo disfrazado.
paso: Sube la imagen al bucket S3 local de Floci y guarda evidencia + fila Outbox en la misma transacción de PostgreSQL.
paso: EventoOutboxPublisher publica en SQS los eventos pendientes sin perder ninguno aunque la cola caiga temporalmente.
paso: WorkerEvidencia valida el objeto con s3.headObject() y actualiza el estado final a PROCESADA (o envía a DLQ tras 5 fallos).
```

**Entiende cada pieza antes de programar (por qué existe y qué se rompe si falta):**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `validarTipoReal()` (bytes mágicos) | Verifica que el archivo sea realmente PNG/JPEG y no un archivo renombrado | Un atacante podría subir un `.svg` malicioso mintiendo en `Content-Type` |
| Patrón Transactional Outbox | Guarda evidencia + evento en la misma transacción de PostgreSQL | Si SQS cae 2 segundos, la foto queda huérfana y nunca se procesa |
| `s3.headObject()` + verificación idempotente | Confirma que el archivo existe en S3 sin descargar megabytes y tolera duplicados SQS | Mensajes repetidos de SQS fallarían o reprocesarían evidencias ya listas |

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'actorBkg': '#dbeafe', 'actorBorder': '#2563eb', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'labelBoxBkgColor': '#f8fafc', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
    Bootstrap[bootstrap-cloud-local.sh] -->|Crea bucket y colas| Floci[Floci :4566]
    Floci --> Bucket[S3: farologistica-evidencias]
    Floci --> SQS[SQS: farologistica-procesamiento-evidencias]
    SQS -->|maxReceiveCount = 5| DLQ[SQS DLQ]
```

**Archivo completo — `scripts/bootstrap-cloud-local.sh`**

<details>
<summary>Red de seguridad: comparar con el archivo completo — !/usr/bin/env bash (65 líneas)</summary>

```bash
#!/usr/bin/env bash
set -euo pipefail

if ! command -v aws >/dev/null 2>&1; then
  echo "Se requiere AWS CLI para aprovisionar los recursos locales." >&2
  exit 1
fi

endpoint='http://localhost:4566'
bucket='farologistica-evidencias'
queue='farologistica-procesamiento-evidencias'
dead_letter_queue='farologistica-procesamiento-evidencias-dlq'

unset AWS_PROFILE AWS_DEFAULT_PROFILE
export AWS_ACCESS_KEY_ID=test
export AWS_SECRET_ACCESS_KEY=test
export AWS_DEFAULT_REGION=us-east-1
export AWS_EC2_METADATA_DISABLED=true
export AWS_ENDPOINT_URL="$endpoint"

aws_cli=(aws --endpoint-url "$endpoint")

ready=false
for attempt in {1..30}; do
  if "${aws_cli[@]}" s3api list-buckets --output json >/dev/null 2>&1; then
    ready=true
    break
  fi
  sleep 1
done

if [[ "$ready" != true ]]; then
  echo "Floci no respondió en $endpoint. Revisa docker compose --profile cloud logs floci." >&2
  exit 1
fi

buckets=$("${aws_cli[@]}" s3api list-buckets --query 'Buckets[].Name' --output text)
if [[ " $buckets " != *" $bucket "* ]]; then
  "${aws_cli[@]}" s3api create-bucket --bucket "$bucket" >/dev/null
fi

queues=$("${aws_cli[@]}" sqs list-queues --query 'QueueUrls[]' --output text)
if [[ " $queues " != *"/$dead_letter_queue"* ]]; then
  "${aws_cli[@]}" sqs create-queue --queue-name "$dead_letter_queue" >/dev/null
fi
if [[ " $queues " != *"/$queue"* ]]; then
  "${aws_cli[@]}" sqs create-queue --queue-name "$queue" >/dev/null
fi

"${aws_cli[@]}" s3api head-bucket --bucket "$bucket"
queue_url=$("${aws_cli[@]}" sqs get-queue-url --queue-name "$queue" --query QueueUrl --output text)
dead_letter_url=$("${aws_cli[@]}" sqs get-queue-url --queue-name "$dead_letter_queue" --query QueueUrl --output text)
dead_letter_arn=$("${aws_cli[@]}" sqs get-queue-attributes \
  --queue-url "$dead_letter_url" \
  --attribute-names QueueArn \
  --query 'Attributes.QueueArn' \
  --output text)
queue_attributes=$(jq -cn --arg arn "$dead_letter_arn" \
  '{VisibilityTimeout:"60",RedrivePolicy:({deadLetterTargetArn:$arn,maxReceiveCount:"5"}|tojson)}')
"${aws_cli[@]}" sqs set-queue-attributes \
  --queue-url "$queue_url" \
  --attributes "$queue_attributes" >/dev/null

printf 'Floci local verificado: %s\nS3 bucket: %s\nSQS queue: %s\nSQS DLQ: %s\n' \
  "$endpoint" "$bucket" "$queue_url" "$dead_letter_url"
```

</details>

**Archivo completo — `pedidos-service/src/main/java/co/reparto/pedidos/config/AwsLocalConfiguration.java`**

<details>
<summary>Red de seguridad: comparar con el archivo completo — java (46 líneas) (46 líneas)</summary>

```java
package co.reparto.pedidos.config;

import java.net.URI;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3Configuration;
import software.amazon.awssdk.services.sqs.SqsClient;

@Configuration
public class AwsLocalConfiguration {

    // Configura S3Client hacia Floci local (o AWS real cambiando solo la URI del endpoint)
    @Bean
    S3Client evidenciaS3Client(
            @Value("${farologistica.aws.endpoint}") URI endpoint,
            @Value("${farologistica.aws.region}") String region,
            @Value("${farologistica.aws.access-key}") String accessKey,
            @Value("${farologistica.aws.secret-key}") String secretKey) {
        return S3Client.builder()
                .endpointOverride(endpoint)
                .region(Region.of(region))
                .credentialsProvider(StaticCredentialsProvider.create(
                        AwsBasicCredentials.create(accessKey, secretKey)))
                .serviceConfiguration(S3Configuration.builder().pathStyleAccessEnabled(true).build())
                .build();
    }

    @Bean
    SqsClient evidenciaSqsClient(
            @Value("${farologistica.aws.endpoint}") URI endpoint,
            @Value("${farologistica.aws.region}") String region,
            @Value("${farologistica.aws.access-key}") String accessKey,
            @Value("${farologistica.aws.secret-key}") String secretKey) {
        return SqsClient.builder()
                .endpointOverride(endpoint)
                .region(Region.of(region))
                .credentialsProvider(StaticCredentialsProvider.create(
                        AwsBasicCredentials.create(accessKey, secretKey)))
                .build();
    }
}
```

</details>

```bash
docker compose --profile cloud up -d floci
bash scripts/bootstrap-cloud-local.sh
```

```salida
Floci local verificado: http://localhost:4566
S3 bucket: farologistica-evidencias
SQS queue: http://localhost:4566/000000000000/farologistica-procesamiento-evidencias
SQS DLQ: http://localhost:4566/000000000000/farologistica-procesamiento-evidencias-dlq
```

#### Comprueba que funciona

1. Comprueba que `bootstrap-cloud-local.sh` es idempotente: puedes ejecutarlo dos veces seguidas sobre Floci encendido sin error de bucket/cola duplicada.
2. Verifica que `AWS_EC2_METADATA_DISABLED=true` acelera las llamadas locales evitando que el SDK espere timeouts de metadatos EC2.
3. Si olvidaste configurar `.pathStyleAccessEnabled(true)`, el SDK intentará conectar a `farologistica-evidencias.floci` y fallará la resolución DNS.

### Tema 2: Mensajes mínimos en SQS · Integración · 35 min

#### Explicación

Imagina que guardas una foto en la bodega (S3), la anotas en tu cuaderno (PostgreSQL) y justo al intentar avisar por teléfono a la cola (SQS) se corta la luz: la foto quedaría olvidada para siempre. El **patrón Outbox** resuelve eso anotando el aviso pendiente (`EventoOutbox`) **en la misma hoja y al mismo tiempo** que guardas `EvidenciaPedido` en PostgreSQL.

Antes de aceptar el archivo, `EvidenciaService` revisa los primeros bytes binarios reales (**magic bytes**: `89 50 4E 47` para PNG, `FF D8 FF` para JPEG), como abrir una caja para confirmar que realmente contiene una foto y no un script disfrazado.

Luego `EventoOutboxPublisher` (solo bajo `@Profile("worker")`) lee lotes de 20 pendientes, publica en SQS un mensaje mínimo `{"evidenciaId": N}` —sin la foto ni el `objectKey`— y marca `publicadoEn`.

**Conceptos nuevos en este tema:**

- **Patrón Outbox transaccional:** en vez de llamar a SQS dentro de la petición HTTP, guardas un registro en `outbox_eventos` dentro de la misma transacción de PostgreSQL; así nunca se pierde un evento por caída de red.
- **Magic bytes (firma binaria):** los primeros bytes reales de un archivo (`89 50 4E 47` en PNG, `FF D8 FF` en JPEG); validarlos impide subir scripts disfrazados cambiando solo la extensión.
- **SHA-256:** huella digital criptográfica del contenido; nos permite saber si un reintento con igual `Idempotency-Key` trae exactamente la misma foto o una distinta (`409`).

#### Ejemplos

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'actorBkg': '#dbeafe', 'actorBorder': '#2563eb', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'labelBoxBkgColor': '#f8fafc', 'edgeLabelBackground': '#ffffff'}}}%%
sequenceDiagram
    participant App as Cliente
    participant Svc as EvidenciaService
    participant S3 as Floci S3
    participant DB as PostgreSQL (Outbox)
    participant Pub as EventoOutboxPublisher
    participant SQS as Floci SQS
    App->>Svc: POST /evidencias (PNG/JPEG + Idempotency-Key)
    Svc->>S3: PutObject (metadato sha256)
    Svc->>DB: Guarda EvidenciaPedido + EventoOutbox
    Svc-->>App: 202 Accepted
    Pub->>DB: findTop20ByPublicadoEnIsNullOrderByIdAsc()
    Pub->>SQS: Envía {"evidenciaId": 1}
    Pub->>DB: evento.marcarPublicado()
```

**Archivos completos del paquete `co.reparto.pedidos.evidencia` (modelo, repositorios, DTOs y servicio)**

<details>
<summary>Archivos completos: EstadoEvidencia, EvidenciaPedido, EventoOutbox, repositorios, EvidenciaRespuesta y MensajeEvidencia</summary>

```java
// EstadoEvidencia.java
package co.reparto.pedidos.evidencia;

public enum EstadoEvidencia {
    RECIBIDA,
    PROCESADA
}
```

```java
// MensajeEvidencia.java
package co.reparto.pedidos.evidencia;

public record MensajeEvidencia(Long evidenciaId) {
}
```

```java
// EvidenciaRespuesta.java
package co.reparto.pedidos.evidencia;

public record EvidenciaRespuesta(Long id, String estado, String tipoContenido, long bytes) {

    public static EvidenciaRespuesta desde(EvidenciaPedido evidencia, String tipoContenido, long bytes) {
        return new EvidenciaRespuesta(evidencia.getId(), evidencia.getEstado().name(), tipoContenido, bytes);
    }
}
```

```java
// EvidenciaPedido.java
package co.reparto.pedidos.evidencia;

import co.reparto.pedidos.pedido.Pedido;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.Instant;

@Entity
@Table(
        name = "pedido_evidencias",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_evidencia_pedido_actor_idempotencia",
                columnNames = {"pedido_id", "actor_id", "idempotency_key"}))
public class EvidenciaPedido {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pedido_id", nullable = false)
    private Pedido pedido;

    @Column(name = "actor_id", nullable = false)
    private String actorId;

    @Column(name = "idempotency_key", nullable = false, length = 120)
    private String idempotencyKey;

    @Column(name = "object_key", nullable = false, unique = true)
    private String objectKey;

    @Column(name = "content_type", nullable = false)
    private String contentType;

    @Column(name = "content_sha256", nullable = false, length = 64)
    private String contentSha256;

    @Column(name = "size_bytes", nullable = false)
    private long sizeBytes;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EstadoEvidencia estado = EstadoEvidencia.RECIBIDA;

    @Column(name = "creado_en", nullable = false)
    private Instant creadoEn = Instant.now();

    protected EvidenciaPedido() {
    }

    public EvidenciaPedido(
            Pedido pedido,
            String actorId,
            String idempotencyKey,
            String objectKey,
            String contentType,
            String contentSha256,
            long sizeBytes) {
        this.pedido = pedido;
        this.actorId = actorId;
        this.idempotencyKey = idempotencyKey;
        this.objectKey = objectKey;
        this.contentType = contentType;
        this.contentSha256 = contentSha256;
        this.sizeBytes = sizeBytes;
    }

    public Long getId() { return id; }
    public String getActorId() { return actorId; }
    public String getIdempotencyKey() { return idempotencyKey; }
    public String getObjectKey() { return objectKey; }
    public String getContentSha256() { return contentSha256; }
    public EstadoEvidencia getEstado() { return estado; }
    public void marcarProcesada() { estado = EstadoEvidencia.PROCESADA; }
}
```

```java
// EventoOutbox.java
package co.reparto.pedidos.evidencia;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "outbox_eventos")
public class EventoOutbox {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "evidencia_id", nullable = false, unique = true)
    private Long evidenciaId;

    @Column(name = "creado_en", nullable = false)
    private Instant creadoEn = Instant.now();

    @Column(name = "publicado_en")
    private Instant publicadoEn;

    protected EventoOutbox() {
    }

    public EventoOutbox(Long evidenciaId) {
        this.evidenciaId = evidenciaId;
    }

    public Long getId() { return id; }
    public Long getEvidenciaId() { return evidenciaId; }
    public void marcarPublicado() { publicadoEn = Instant.now(); }
    public boolean estaPublicado() { return publicadoEn != null; }
}
```

```java
// EvidenciaPedidoRepository.java
package co.reparto.pedidos.evidencia;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EvidenciaPedidoRepository extends JpaRepository<EvidenciaPedido, Long> {

    Optional<EvidenciaPedido> findByPedidoIdAndActorIdAndIdempotencyKey(
            Long pedidoId,
            String actorId,
            String idempotencyKey);
}
```

```java
// EventoOutboxRepository.java
package co.reparto.pedidos.evidencia;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EventoOutboxRepository extends JpaRepository<EventoOutbox, Long> {

    List<EventoOutbox> findTop20ByPublicadoEnIsNullOrderByIdAsc();
}
```

</details>

**Archivos completos — `EvidenciaService.java` y `EventoOutboxPublisher.java`**

<details>
<summary>Red de seguridad: comparar con el archivo completo — pedidos-service/src/main/java/co/reparto/pedidos/evidencia/E (134 líneas)</summary>

```java
// pedidos-service/src/main/java/co/reparto/pedidos/evidencia/EvidenciaService.java
package co.reparto.pedidos.evidencia;

import co.reparto.pedidos.pedido.Pedido;
import java.io.IOException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import software.amazon.awssdk.core.exception.SdkException;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

@Service
public class EvidenciaService {

    private static final String JPEG = "image/jpeg";
    private static final String PNG = "image/png";
    private final EvidenciaPedidoRepository evidencias;
    private final EventoOutboxRepository outbox;
    private final S3Client s3;
    private final String bucket;
    private final long maxBytes;

    public EvidenciaService(
            EvidenciaPedidoRepository evidencias,
            EventoOutboxRepository outbox,
            S3Client s3,
            @Value("${farologistica.aws.evidence-bucket}") String bucket,
            @Value("${farologistica.aws.max-evidence-bytes:10485760}") long maxBytes) {
        this.evidencias = evidencias;
        this.outbox = outbox;
        this.s3 = s3;
        this.bucket = bucket;
        this.maxBytes = maxBytes;
    }

    @Transactional
    public EvidenciaRespuesta registrar(
            Pedido pedido,
            String actorId,
            String idempotencyKey,
            MultipartFile archivo) {
        validar(idempotencyKey, archivo);
        byte[] bytes = leer(archivo);
        String contentType = validarTipoReal(archivo, bytes);
        String sha256 = sha256(bytes);
        Optional<EvidenciaPedido> existente = evidencias.findByPedidoIdAndActorIdAndIdempotencyKey(
                pedido.getId(), actorId, idempotencyKey);
        if (existente.isPresent()) {
            EvidenciaPedido evidencia = existente.get();
            if (!evidencia.getContentSha256().equals(sha256)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Idempotency-Key ya fue usada con otro archivo.");
            }
            return new EvidenciaRespuesta(evidencia.getId(), evidencia.getEstado().name(), contentType, bytes.length);
        }

        String extension = PNG.equals(contentType) ? "png" : "jpg";
        String objectKey = "pedidos/%d/evidencias/%s.%s".formatted(
                pedido.getId(), sha256(actorId + "|" + idempotencyKey), extension);
        try {
            s3.putObject(
                    PutObjectRequest.builder()
                            .bucket(bucket)
                            .key(objectKey)
                            .contentType(contentType)
                            .metadata(java.util.Map.of("sha256", sha256))
                            .build(),
                    RequestBody.fromBytes(bytes));
        } catch (SdkException exception) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "No fue posible guardar la evidencia local.", exception);
        }

        EvidenciaPedido evidencia = evidencias.save(new EvidenciaPedido(
                pedido, actorId, idempotencyKey, objectKey, contentType, sha256, bytes.length));
        outbox.save(new EventoOutbox(evidencia.getId()));
        return EvidenciaRespuesta.desde(evidencia, contentType, bytes.length);
    }

    private void validar(String idempotencyKey, MultipartFile archivo) {
        if (idempotencyKey == null || idempotencyKey.isBlank() || idempotencyKey.length() > 120) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Idempotency-Key debe tener entre 1 y 120 caracteres.");
        }
        if (archivo.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La evidencia no puede estar vacía.");
        }
        if (archivo.getSize() > maxBytes) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "La evidencia supera el límite permitido.");
        }
        if (!JPEG.equals(archivo.getContentType()) && !PNG.equals(archivo.getContentType())) {
            throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Solo se aceptan imágenes JPEG o PNG.");
        }
    }

    private String validarTipoReal(MultipartFile archivo, byte[] bytes) {
        boolean png = bytes.length >= 8
                && (bytes[0] & 0xff) == 0x89 && bytes[1] == 'P' && bytes[2] == 'N' && bytes[3] == 'G'
                && bytes[4] == 0x0d && bytes[5] == 0x0a && bytes[6] == 0x1a && bytes[7] == 0x0a;
        boolean jpeg = bytes.length >= 3
                && (bytes[0] & 0xff) == 0xff && (bytes[1] & 0xff) == 0xd8 && (bytes[2] & 0xff) == 0xff;
        String contentType = png ? PNG : jpeg ? JPEG : null;
        if (contentType == null || !contentType.equals(archivo.getContentType())) {
            throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "El contenido no coincide con JPEG o PNG.");
        }
        return contentType;
    }

    private byte[] leer(MultipartFile archivo) {
        try {
            return archivo.getBytes();
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No fue posible leer la evidencia enviada.", exception);
        }
    }

    private String sha256(String value) {
        return sha256(value.getBytes(java.nio.charset.StandardCharsets.UTF_8));
    }

    private String sha256(byte[] value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 debe estar disponible en el runtime.", exception);
        }
    }
}
```

</details>

<details>
<summary>Red de seguridad: comparar con el archivo completo — pedidos-service/src/main/java/co/reparto/pedidos/evidencia/E (70 líneas)</summary>

```java
// pedidos-service/src/main/java/co/reparto/pedidos/evidencia/EventoOutboxPublisher.java
package co.reparto.pedidos.evidencia;

import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import software.amazon.awssdk.core.exception.SdkException;
import software.amazon.awssdk.services.sqs.SqsClient;
import software.amazon.awssdk.services.sqs.model.GetQueueUrlRequest;
import software.amazon.awssdk.services.sqs.model.SendMessageRequest;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

@Component
@Profile("worker")
public class EventoOutboxPublisher {

    private static final Logger log = LoggerFactory.getLogger(EventoOutboxPublisher.class);
    private final EventoOutboxRepository eventos;
    private final SqsClient sqs;
    private final ObjectMapper objectMapper;
    private final String queueName;

    public EventoOutboxPublisher(
            EventoOutboxRepository eventos,
            SqsClient sqs,
            ObjectMapper objectMapper,
            @Value("${farologistica.aws.evidence-queue}") String queueName) {
        this.eventos = eventos;
        this.sqs = sqs;
        this.objectMapper = objectMapper;
        this.queueName = queueName;
    }

    @Scheduled(fixedDelayString = "${farologistica.worker.poll-delay:5000}")
    @Transactional
    public void publicarPendientes() {
        List<EventoOutbox> pendientes = eventos.findTop20ByPublicadoEnIsNullOrderByIdAsc();
        if (pendientes.isEmpty()) {
            return;
        }
        String queueUrl;
        try {
            queueUrl = sqs.getQueueUrl(GetQueueUrlRequest.builder().queueName(queueName).build()).queueUrl();
        } catch (SdkException exception) {
            log.warn("No se pudo resolver la cola local de evidencias. Se reintentará.", exception);
            return;
        }
        for (EventoOutbox evento : pendientes) {
            try {
                String cuerpo = objectMapper.writeValueAsString(new MensajeEvidencia(evento.getEvidenciaId()));
                sqs.sendMessage(SendMessageRequest.builder()
                        .queueUrl(queueUrl)
                        .messageBody(cuerpo)
                        .build());
                evento.marcarPublicado();
            } catch (SdkException exception) {
                log.warn("No se pudo publicar el evento de evidencia {}. Se reintentará.", evento.getId(), exception);
                return;
            } catch (JacksonException exception) {
                throw new IllegalStateException("No se pudo serializar el mensaje de evidencia.", exception);
            }
        }
    }
}
```

</details>

```salida
HTTP/1.1 202 Accepted -> {"id":1,"estado":"RECIBIDA","tipoContenido":"image/png","bytes":70}
Mensaje SQS publicado: {"evidenciaId":1}
```

**Así se ve en el portal la confirmación real tras subir una imagen PNG hacia S3 local y la tabla Outbox:**

![Confirmación real en el portal al adjuntar una evidencia PNG procesada hacia S3 y Outbox](./figures/05-portal-evidencia-cargada.png)

#### Comprueba que funciona

1. Observa cómo `objectKey` se calcula determinísticamente con `sha256(actorId + "|" + idempotencyKey)`: incluso si la primera transacción fallara en PostgreSQL tras subir a S3, un reintento idempotente sobrescribe la misma clave S3 sin dejar archivos huérfanos.
2. Verifica que `EventoOutboxPublisher` retorna inmediatamente si `pendientes.isEmpty()` antes de consultar SQS.
3. Si subes un archivo `.svg` disfrazado con `Content-Type: image/png`, `validarTipoReal()` lo rechaza con `415 Unsupported Media Type`.

### Tema 3: Worker idempotente, reintentos y cola de fallos · Integración · 45 min

#### Explicación

`WorkerConfiguration` activa `@EnableScheduling` únicamente cuando está activo el perfil `worker`. Cada 5 segundos `WorkerEvidencia` lee hasta 10 mensajes de SQS (`visibilityTimeout(60)`), invoca `ProcesadorEvidencia.procesar(evidenciaId)` y elimina el mensaje solo si tuvo éxito.

En `ProcesadorEvidencia`, si la evidencia ya figura `PROCESADA` (entrega duplicada de SQS), retorna sin error; en caso contrario valida su existencia en Floci S3 mediante `s3.headObject(...)` y actualiza el estado en PostgreSQL. Si una evidencia no existe (`IllegalStateException`), el worker registra el error y hace `continue;` para seguir procesando mensajes válidos mientras SQS envía el defectuoso a la DLQ.

**Conceptos nuevos en este tema:**
- **`@Profile("worker")` + `@EnableScheduling`:** activa las tareas periódicas (`@Scheduled`) únicamente en el contenedor `evidence-worker`, evitando que la API HTTP haga polling innecesario.
- **`VisibilityTimeout` (60 s):** mientras el worker procesa un mensaje SQS, este queda invisible 60 segundos; si el worker muere antes de borrarlo, SQS lo vuelve a entregar automáticamente.
- **`s3.headObject(...)`:** consulta solo metadatos del archivo en S3 para comprobar que existe sin descargar los megabytes de la imagen.

#### Ejemplos

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'actorBkg': '#dbeafe', 'actorBorder': '#2563eb', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'labelBoxBkgColor': '#f8fafc', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
    SQS[Floci SQS] -->|receiveMessage| W[WorkerEvidencia]
    W --> P[ProcesadorEvidencia]
    P -->|headObject| S3[(Floci S3)]
    S3 -->|Existe| OK[Estado = PROCESADA + deleteMessage]
    P -->|IllegalStateException| Cont[continue al siguiente mensaje -> DLQ]
    P -->|SdkException| Stop[break -> reintento en siguiente ciclo]
```

**Archivos completos — `WorkerConfiguration.java`, `ProcesadorEvidencia.java` y `WorkerEvidencia.java`**

```java
// WorkerConfiguration.java
package co.reparto.pedidos.evidencia;

import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.scheduling.annotation.EnableScheduling;

@Configuration
@Profile("worker")
@EnableScheduling
public class WorkerConfiguration {
}
```

```java
// ProcesadorEvidencia.java
package co.reparto.pedidos.evidencia;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.HeadObjectRequest;

@Service
public class ProcesadorEvidencia {

    private final EvidenciaPedidoRepository evidencias;
    private final S3Client s3;
    private final String bucket;

    public ProcesadorEvidencia(
            EvidenciaPedidoRepository evidencias,
            S3Client s3,
            @Value("${farologistica.aws.evidence-bucket}") String bucket) {
        this.evidencias = evidencias;
        this.s3 = s3;
        this.bucket = bucket;
    }

    @Transactional
    public void procesar(Long evidenciaId) {
        EvidenciaPedido evidencia = evidencias.findById(evidenciaId)
                .orElseThrow(() -> new IllegalStateException("No existe la evidencia " + evidenciaId));
        if (evidencia.getEstado() == EstadoEvidencia.PROCESADA) {
            return;
        }
        s3.headObject(HeadObjectRequest.builder()
                .bucket(bucket)
                .key(evidencia.getObjectKey())
                .build());
        evidencia.marcarProcesada();
    }
}
```

<details>
<summary>Red de seguridad: comparar con el archivo completo — WorkerEvidencia.java (77 líneas)</summary>

```java
// WorkerEvidencia.java
package co.reparto.pedidos.evidencia;

import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.core.exception.SdkException;
import software.amazon.awssdk.services.sqs.SqsClient;
import software.amazon.awssdk.services.sqs.model.DeleteMessageRequest;
import software.amazon.awssdk.services.sqs.model.GetQueueUrlRequest;
import software.amazon.awssdk.services.sqs.model.Message;
import software.amazon.awssdk.services.sqs.model.ReceiveMessageRequest;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

@Component
@Profile("worker")
public class WorkerEvidencia {

    private static final Logger log = LoggerFactory.getLogger(WorkerEvidencia.class);
    private final SqsClient sqs;
    private final ObjectMapper objectMapper;
    private final ProcesadorEvidencia procesador;
    private final String queueName;

    public WorkerEvidencia(
            SqsClient sqs,
            ObjectMapper objectMapper,
            ProcesadorEvidencia procesador,
            @Value("${farologistica.aws.evidence-queue}") String queueName) {
        this.sqs = sqs;
        this.objectMapper = objectMapper;
        this.procesador = procesador;
        this.queueName = queueName;
    }

    @Scheduled(fixedDelayString = "${farologistica.worker.poll-delay:5000}")
    public void procesarMensajes() {
        String queueUrl;
        List<Message> mensajes;
        try {
            queueUrl = sqs.getQueueUrl(GetQueueUrlRequest.builder().queueName(queueName).build()).queueUrl();
            mensajes = sqs.receiveMessage(ReceiveMessageRequest.builder()
                    .queueUrl(queueUrl)
                    .maxNumberOfMessages(10)
                    .waitTimeSeconds(2)
                    .visibilityTimeout(60)
                    .build()).messages();
        } catch (SdkException exception) {
            log.warn("No se pudo consultar la cola local de evidencias. Se reintentará.", exception);
            return;
        }

        for (Message mensaje : mensajes) {
            try {
                MensajeEvidencia contenido = objectMapper.readValue(mensaje.body(), MensajeEvidencia.class);
                procesador.procesar(contenido.evidenciaId());
                sqs.deleteMessage(DeleteMessageRequest.builder()
                        .queueUrl(queueUrl)
                        .receiptHandle(mensaje.receiptHandle())
                        .build());
            } catch (JacksonException exception) {
                log.error("Mensaje de evidencia inválido; SQS lo enviará a la DLQ tras los reintentos.", exception);
            } catch (SdkException exception) {
                log.warn("Falló el procesamiento de evidencia; SQS la reintentará.", exception);
                return;
            } catch (IllegalStateException exception) {
                log.error("El mensaje apunta a una evidencia inexistente; se conserva para diagnóstico.", exception);
                continue;
            }
        }
    }
}
```

</details>

```bash
cd projects/farologistica-360
./gradlew test
```

```salida
> Task :conductores-service:test
> Task :pedidos-service:test
BUILD SUCCESSFUL
```

**Evidencia real ejecutada en vivo (`bash scripts/verify-cloud-local.sh`):**

```salida
OK: pedido local creado -> 2
OK: conductor asignado y pedido en ruta
OK: evidencia aceptada por la API -> 1
OK: reintento con la misma clave no duplicó la evidencia
OK: objeto S3 existe y worker marcó evidencia PROCESADA -> pedidos/2/evidencias/18d205f5ad9e60d19728fa31f581347b1020ae68213907c9a60e433a34cba8fc.png
```

#### Comprueba que funciona

1. **Hito 85 % completado:** todo el backend Java (ambos microservicios, seguridad, outbox y worker) está completo y compila con `./gradlew test`.
2. Comprueba en `WorkerEvidencia` que `sqs.deleteMessage(...)` está justo después de `procesador.procesar(...)`: si `headObject` falla, el mensaje permanece en SQS para reintentarse tras expirar `visibilityTimeout(60)`.
3. **Siguiente paso (Módulo 6 · 85 % → 93 %):** escribirás todas las pruebas automatizadas (`PedidoAccessTest`, `widget_test.dart`, scripts de aceptación `verify-*.sh`) y el pipeline `.github/workflows/ci.yml`.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si envías un archivo de texto plano (`echo "hola" > falso.png`) a `POST /pedidos/{id}/evidencias` declarando `type=image/png`, ¿qué código HTTP responde `EvidenciaService`?
2. **Comprueba:** revisa el test `rechazaReutilizarClaveConOtroArchivoYTiposNoPermitidos()` en `PedidoAccessTest` y confirma que el servidor devuelve exactamente `415 Unsupported Media Type`.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fa5-s3
pregunta: La evidencia (fotos de entrega) se sube a S3 de forma autorizada usando...
opciones:
- La clave maestra de AWS en la app
- [x] Una URL prefirmada (presigned) temporal, sin exponer credenciales en el cliente
- FTP
- Correo
pista: El cliente no debe llevar credenciales de AWS.
paso: Poner credenciales de AWS en la app las expone.
paso: Una URL prefirmada permite subir a S3 por un tiempo limitado, sin credenciales.
```

```practica
id: fa5-dlq
pregunta: Si un mensaje de SQS falla al procesarse una y otra vez, debe ir a...
opciones:
- La base de datos principal
- [x] Una cola de fallos (Dead Letter Queue) para revisarlo sin bloquear la cola
- Un correo al conductor
- Un archivo de texto
pista: No debe bloquear el procesamiento del resto.
paso: Un mensaje envenenado reintentado sin fin bloquea la cola.
paso: Tras N intentos se envía a la DLQ para analizarlo aparte.
```
