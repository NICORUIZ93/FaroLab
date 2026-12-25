package co.reparto.pagos.pasarela;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/** La pasarela contestó que no: se sabe con certeza que no hubo cargo. */
@ResponseStatus(HttpStatus.UNPROCESSABLE_CONTENT)
public class PagoRechazadoException extends RuntimeException {
}
