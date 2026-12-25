package co.reparto.conductores.conductor;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/conductores/{conductorId}/reservas/{pedidoId}")
public class ReservaController {

    private final JdbcClient jdbc;

    public ReservaController(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /** Idempotente: repetir la misma reserva responde igual que la primera vez. */
    @PutMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reservar(@PathVariable long conductorId, @PathVariable long pedidoId) {
        int existe = jdbc.sql("SELECT count(*) FROM conductores WHERE id = ?")
                .param(conductorId).query(Integer.class).single();
        if (existe == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el conductor " + conductorId);
        }
        jdbc.sql("INSERT INTO reservas (pedido_id, conductor_id) VALUES (?, ?) ON CONFLICT DO NOTHING")
                .params(pedidoId, conductorId).update();
        int mia = jdbc.sql("SELECT count(*) FROM reservas WHERE pedido_id = ? AND conductor_id = ?")
                .params(pedidoId, conductorId).query(Integer.class).single();
        if (mia == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El conductor " + conductorId + " está ocupado");
        }
    }

    /** La compensación: si ya no hay nada que liberar, no es un error. */
    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void liberar(@PathVariable long conductorId, @PathVariable long pedidoId) {
        jdbc.sql("DELETE FROM reservas WHERE pedido_id = ? AND conductor_id = ?")
                .params(pedidoId, conductorId).update();
    }
}
