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
