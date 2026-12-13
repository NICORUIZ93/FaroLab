package co.reparto.pedidos.pedido;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClientResponseException;

/**
 * Traduce fallos de dominio, concurrencia y dependencias HTTP a respuestas HTTP explícitas.
 */
@RestControllerAdvice
public class PedidoExceptionHandler {

    @ExceptionHandler(TransicionPedidoInvalidaException.class)
    ProblemDetail handleTransicionInvalida(TransicionPedidoInvalidaException exception) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, exception.getMessage());
    }

    @ExceptionHandler({DataIntegrityViolationException.class, OptimisticLockingFailureException.class})
    ProblemDetail handleConcurrencia(RuntimeException exception) {
        return ProblemDetail.forStatusAndDetail(
                HttpStatus.CONFLICT,
                "Conflicto de concurrencia o idempotencia al actualizar el pedido.");
    }

    @ExceptionHandler(RestClientResponseException.class)
    ProblemDetail handleConductoresHttp(RestClientResponseException exception) {
        if (exception.getStatusCode().value() == HttpStatus.NOT_FOUND.value()) {
            return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, "No existe el conductor solicitado.");
        }
        return ProblemDetail.forStatusAndDetail(
                HttpStatus.BAD_GATEWAY,
                "Error al consultar el servicio de conductores.");
    }

    @ExceptionHandler(ResourceAccessException.class)
    ProblemDetail handleConductoresNoDisponible(ResourceAccessException exception) {
        return ProblemDetail.forStatusAndDetail(
                HttpStatus.SERVICE_UNAVAILABLE,
                "El servicio de conductores no está disponible.");
    }
}
