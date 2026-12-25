package co.reparto.pedidos.pedido;

import co.reparto.pedidos.evento.PedidoCreado;
import io.micrometer.core.instrument.MeterRegistry;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

/** Métricas de negocio: cuántos pedidos se crean y por qué tipo de vía. */
@Component
public class PedidosMetricas {

    private final MeterRegistry registro;

    public PedidosMetricas(MeterRegistry registro) {
        this.registro = registro;
    }

    // Solo cuenta si la transacción se confirmó: un pedido que se revierte no existe
    @TransactionalEventListener
    public void alCrear(PedidoCreado evento) {
        registro.counter("reparto.pedidos.creados", "via", via(evento.direccionEntrega())).increment();
    }

    // La etiqueta solo puede tomar cuatro valores, escriba lo que escriba el cliente
    static String via(String direccion) {
        String d = direccion.strip().toLowerCase();
        if (d.startsWith("calle") || d.startsWith("cll")) return "calle";
        if (d.startsWith("carrera") || d.startsWith("cra")) return "carrera";
        if (d.startsWith("avenida") || d.startsWith("av")) return "avenida";
        return "otra";
    }
}
