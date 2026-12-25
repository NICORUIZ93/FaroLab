package co.reparto.pedidos.pedido;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Guarda la fila del pedido y sus hechos nuevos en la misma transacción: o todo o nada. */
@Component
public class AlmacenDePedidos {

    private final PedidoRepository repositorio;
    private final Historia historia;

    public AlmacenDePedidos(PedidoRepository repositorio, Historia historia) {
        this.repositorio = repositorio;
        this.historia = historia;
    }

    @Transactional
    public Pedido guardar(Pedido pedido) {
        var nuevos = pedido.pendientes();
        int version = pedido.getVersion() - nuevos.size();
        Pedido guardado = repositorio.save(pedido);   // la fila: una foto para consultar rápido
        for (HechoPedido hecho : nuevos) {
            historia.agregar(guardado.getId(), ++version, hecho);
        }
        pedido.guardados();
        return guardado;
    }
}
