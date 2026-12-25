package co.reparto.pedidos.pedido;

public record PedidoRespuesta(Long id, String cliente, String direccion, int valor, EstadoPedido estado,
        Long conductorId, String conductor) {

    public static PedidoRespuesta desde(Pedido pedido) {
        return desde(pedido, null);
    }

    static PedidoRespuesta desde(Pedido pedido, String conductor) {
        return new PedidoRespuesta(pedido.getId(), pedido.getCliente(), pedido.getDireccion(), pedido.getValor(),
                pedido.getEstado(), pedido.getConductorId(), conductor);
    }
}
