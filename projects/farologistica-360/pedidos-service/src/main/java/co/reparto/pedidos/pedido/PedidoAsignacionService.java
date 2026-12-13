package co.reparto.pedidos.pedido;

import co.reparto.pedidos.conductor.Conductor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Persiste la asignación de conductor en una transacción corta sin retener conexiones JDBC durante llamadas HTTP.
 */
@Service
public class PedidoAsignacionService {

    private final PedidoRepository pedidos;
    private final EventoPedidoRepository eventos;

    public PedidoAsignacionService(PedidoRepository pedidos, EventoPedidoRepository eventos) {
        this.pedidos = pedidos;
        this.eventos = eventos;
    }

    @Transactional
    public PedidoRespuesta registrarAsignacion(Long id, String clienteId, Conductor conductor) {
        Pedido pedido = pedidos.findByIdAndClienteId(id, clienteId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el pedido " + id));
        pedido.asignar(conductor.id(), conductor.nombre());
        eventos.save(new EventoPedido(pedido, clienteId, pedido.getEstado(), null));
        return PedidoRespuesta.desde(pedido);
    }
}
