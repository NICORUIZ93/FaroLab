package co.reparto.pedidos.conductor;

import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.service.annotation.DeleteExchange;
import org.springframework.web.service.annotation.GetExchange;
import org.springframework.web.service.annotation.HttpExchange;
import org.springframework.web.service.annotation.PutExchange;

// Cliente HTTP declarativo: Spring genera el proxy sobre RestClient usando application.yml
@HttpExchange("/conductores")
public interface ConductoresClient {

    @GetExchange("/{id}")
    Conductor buscar(@PathVariable long id);

    @PutExchange("/{conductorId}/reservas/{pedidoId}")
    void reservar(@PathVariable long conductorId, @PathVariable long pedidoId);

    @DeleteExchange("/{conductorId}/reservas/{pedidoId}")
    void liberar(@PathVariable long conductorId, @PathVariable long pedidoId);
}
