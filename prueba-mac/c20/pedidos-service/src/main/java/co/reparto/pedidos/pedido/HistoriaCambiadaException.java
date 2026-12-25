package co.reparto.pedidos.pedido;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(HttpStatus.CONFLICT)
public class HistoriaCambiadaException extends RuntimeException {

    public HistoriaCambiadaException(long pedidoId) {
        super("El pedido " + pedidoId + " cambió mientras lo modificabas");
    }
}
