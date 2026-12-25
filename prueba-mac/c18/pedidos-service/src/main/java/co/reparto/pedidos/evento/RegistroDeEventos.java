package co.reparto.pedidos.evento;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

@Component
public class RegistroDeEventos {

    private static final Logger log = LoggerFactory.getLogger(RegistroDeEventos.class);

    // Escucha eventos internos de Spring antes de introducir un broker externo
    @EventListener
    public void alCrear(PedidoCreado evento) {
        log.info("Ocurrió: {}", evento);
    }

    // Desacopla la reacción de entrega sin que PedidoService conozca notificaciones
    @EventListener
    public void alEntregar(PedidoEntregado evento) {
        log.info("Ocurrió: {}", evento);
    }
}
