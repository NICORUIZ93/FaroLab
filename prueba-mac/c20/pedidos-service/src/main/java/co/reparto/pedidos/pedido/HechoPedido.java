package co.reparto.pedidos.pedido;

/** Lo que le pasó a un pedido, en pasado. Una vez guardado, no se cambia. */
public sealed interface HechoPedido {

    record Creado(String cliente, String direccion, int valor, String duenio) implements HechoPedido {}
    record ConductorElegido(long conductorId) implements HechoPedido {}
    record ConductorReservado() implements HechoPedido {}
    record Asignado(long conductorId) implements HechoPedido {}
    record Confirmado() implements HechoPedido {}
    record SinConductor() implements HechoPedido {}
    record Cancelado() implements HechoPedido {}
    record Entregado() implements HechoPedido {}

    /** Foto de un pedido que ya existía antes de llevar historia. */
    record Importado(String cliente, String direccion, int valor, String duenio,
            EstadoPedido estado, Long conductorId) implements HechoPedido {}
}
