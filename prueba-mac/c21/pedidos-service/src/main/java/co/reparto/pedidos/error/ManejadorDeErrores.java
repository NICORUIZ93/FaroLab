package co.reparto.pedidos.error;

import co.reparto.pedidos.pedido.PedidoNoAsignadoException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.ResourceAccessException;

@RestControllerAdvice
public class ManejadorDeErrores {

    @ExceptionHandler(HttpClientErrorException.NotFound.class)
    public ProblemDetail conductorNoEncontrado(HttpClientErrorException.NotFound error) {
        ProblemDetail deConductores = error.getResponseBodyAs(ProblemDetail.class);
        ProblemDetail problema = ProblemDetail.forStatusAndDetail(HttpStatus.UNPROCESSABLE_CONTENT,
                deConductores.getDetail());
        problema.setTitle("Conductor no válido");
        return problema;
    }

    @ExceptionHandler(PedidoNoAsignadoException.class)
    public ProblemDetail pedidoNoAsignado(PedidoNoAsignadoException error) {
        // 409 Conflict expresa que la petición chocó contra el estado actual del recurso
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, error.getMessage());
    }

    @ExceptionHandler(ResourceAccessException.class)
    public ProblemDetail conductoresNoResponde(ResourceAccessException error) {
        ProblemDetail problema = ProblemDetail.forStatusAndDetail(HttpStatus.SERVICE_UNAVAILABLE,
                "conductores-service no responde; intenta de nuevo en unos segundos");
        problema.setTitle("Servicio no disponible");
        return problema;
    }
}
