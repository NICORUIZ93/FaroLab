package co.reparto.pagos;

import co.reparto.pagos.pasarela.PasarelaSinRespuestaException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class PagosController {

    private final PagosService pagos;

    public PagosController(PagosService pagos) {
        this.pagos = pagos;
    }

    // PUT con el id del pedido en la ruta: pedirlo dos veces es pedir lo mismo
    @PutMapping("/cobros/{pedidoId}")
    public Cobro cobrar(@PathVariable long pedidoId, @RequestBody Peticion peticion) {
        try {
            return new Cobro(pedidoId, pagos.cobrar(pedidoId, peticion.valor()));
        } catch (PasarelaSinRespuestaException error) {
            // No se sabe si cobró: se dice «no disponible», nunca «rechazado»
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "La pasarela no respondió");
        }
    }

    public record Peticion(int valor) {
    }

    public record Cobro(long pedidoId, String recibo) {
    }
}
