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
