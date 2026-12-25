package co.reparto.pedidos.evento;

// Contract: el nombre viejo ya no se publica
public record PedidoCreado(int version, long pedidoId, String cliente, String direccionEntrega, int valor) {

    public PedidoCreado(long pedidoId, String cliente, String direccion, int valor) {
        this(4, pedidoId, cliente, direccion, valor);
    }
}
