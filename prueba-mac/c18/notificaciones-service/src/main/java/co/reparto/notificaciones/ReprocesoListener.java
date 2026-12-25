package co.reparto.notificaciones;

import co.reparto.notificaciones.evento.PedidoCreado;
import co.reparto.notificaciones.evento.PedidoEntregado;
import org.springframework.kafka.annotation.KafkaHandler;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

/** Vuelve a procesar "pedidos-dlt". Apagado salvo que arranques con reparto.reproceso=true. */
@Component
@KafkaListener(id = "reproceso", topics = "pedidos-dlt", groupId = "notificaciones-reproceso",
        containerFactory = "fabricaReproceso", autoStartup = "${reparto.reproceso:false}")
public class ReprocesoListener {

    private final NotificacionesListener original;

    public ReprocesoListener(NotificacionesListener original) {
        this.original = original;
    }

    // El mismo código de siempre, sin volver a publicar nada en "pedidos"
    @KafkaHandler
    public void alCrear(PedidoCreado evento) {
        original.alCrear(evento);
    }

    @KafkaHandler
    public void alEntregar(PedidoEntregado evento) {
        original.alEntregar(evento);
    }
}
