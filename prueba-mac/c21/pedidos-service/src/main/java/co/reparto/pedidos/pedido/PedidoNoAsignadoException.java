package co.reparto.pedidos.pedido;

// Excepción de dominio para señalar transición de estado inválida (HTTP 409 Conflict)
public class PedidoNoAsignadoException extends RuntimeException {

    public PedidoNoAsignadoException(long id) {
        super("El pedido " + id + " no está asignado a un conductor");
    }
}
