package co.reparto.pedidos.saga;

import co.reparto.pedidos.conductor.ConductoresClient;
import co.reparto.pedidos.evento.PedidoEntregado;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.client.RestClientException;

/** Un pedido entregado deja libre a su conductor. */
@Component
public class LiberarAlEntregar {

    private static final Logger log = LoggerFactory.getLogger(LiberarAlEntregar.class);

    private final ConductoresClient conductores;

    public LiberarAlEntregar(ConductoresClient conductores) {
        this.conductores = conductores;
    }

    // Corre después del commit: solo se libera si la entrega quedó guardada
    @TransactionalEventListener
    public void alEntregar(PedidoEntregado evento) {
        try {
            conductores.liberar(evento.conductorId(), evento.pedidoId());
        } catch (RestClientException fallo) {
            // La entrega ya está guardada: se avisa y la reserva queda por limpiar
            log.warn("Pedido {} entregado, pero no se pudo liberar al conductor {}",
                    evento.pedidoId(), evento.conductorId());
        }
    }
}
