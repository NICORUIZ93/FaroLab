package co.reparto.pedidos.evento;

import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

/** Escribe cada evento en outbox_events, dentro de la transacción que lo produjo. */
@Component
public class RegistroOutbox {

    private final OutboxRepository outbox;
    private final JsonMapper json;

    public RegistroOutbox(OutboxRepository outbox, JsonMapper json) {
        this.outbox = outbox;
        this.json = json;
    }

    // @EventListener corre en el acto, en el mismo hilo y la misma transacción
    @EventListener
    public void alCrear(PedidoCreado evento) {
        guardar(evento.pedidoId(), "pedidoCreado", evento);
    }

    @EventListener
    public void alEntregar(PedidoEntregado evento) {
        guardar(evento.pedidoId(), "pedidoEntregado", evento);
    }

    private void guardar(long pedidoId, String tipo, Object evento) {
        outbox.save(new OutboxEvent("Pedido", String.valueOf(pedidoId), tipo, json.writeValueAsString(evento)));
    }
}
