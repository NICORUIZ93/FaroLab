package co.reparto.notificaciones.evento;

public record PedidoCreado(long pedidoId, String cliente, String direccion, String direccionEntrega) {

    // Los eventos anteriores a Expand solo traen "direccion" y siguen en el tópico
    public String destino() {
        return direccionEntrega != null ? direccionEntrega : direccion;
    }
}
