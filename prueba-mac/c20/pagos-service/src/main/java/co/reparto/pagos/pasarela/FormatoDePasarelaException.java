package co.reparto.pagos.pasarela;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/** La pasarela dijo algo que no entendemos: mejor fallar que inventar. */
@ResponseStatus(HttpStatus.BAD_GATEWAY)
public class FormatoDePasarelaException extends RuntimeException {

    public FormatoDePasarelaException(String motivo) {
        super(motivo);
    }
}
