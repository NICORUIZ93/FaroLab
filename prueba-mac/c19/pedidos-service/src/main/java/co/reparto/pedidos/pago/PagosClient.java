package co.reparto.pedidos.pago;

import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.service.annotation.PutExchange;

public interface PagosClient {

    @PutExchange("/cobros/{pedidoId}")
    void cobrar(@PathVariable long pedidoId, @RequestBody Peticion peticion);

    record Peticion(int valor) {
    }
}
