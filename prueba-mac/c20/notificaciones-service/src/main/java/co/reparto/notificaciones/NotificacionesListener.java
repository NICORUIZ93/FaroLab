package co.reparto.notificaciones;

import co.reparto.notificaciones.evento.PedidoCreado;
import co.reparto.notificaciones.evento.PedidoEntregado;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaHandler;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
// Escucha el tópico compartiendo carga con cualquier otra réplica del grupo "notificaciones"
@KafkaListener(topics = "pedidos", groupId = "notificaciones")
public class NotificacionesListener {

    private static final Logger log = LoggerFactory.getLogger(NotificacionesListener.class);

    // Enruta mensajes deserializados según su tipo concreto sin if/instanceof manuales
    @KafkaHandler
    public void alCrear(PedidoCreado evento) {
        // Resumen para el SMS. Error: falla si la dirección tiene menos de 16 caracteres
        String resumen = evento.destino().substring(0, Math.min(16, evento.destino().length()));
        log.info("Aviso a {}: recibimos tu pedido {} para {}", evento.cliente(), evento.pedidoId(), resumen);
    }

    @KafkaHandler
    public void alEntregar(PedidoEntregado evento) {
        log.info("Aviso: el pedido {} fue entregado por el conductor {}", evento.pedidoId(),
                evento.conductorId());
    }
}
