package co.reparto.pedidos.pedido;

// Enum acotado a los estados válidos del ciclo de vida del pedido
public enum EstadoPedido {
    CREADO,
    PENDIENTE_CONDUCTOR,   // saga en curso
    PENDIENTE_PAGO,        // saga en curso
    CANCELADO,
    ASIGNADO,
    ENTREGADO
}
