package co.reparto.pedidos.conductor;

import io.github.resilience4j.bulkhead.BulkheadFullException;
import io.github.resilience4j.bulkhead.annotation.Bulkhead;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.retry.annotation.Retry;
import io.github.resilience4j.timelimiter.annotation.TimeLimiter;
import io.micrometer.context.ContextSnapshotFactory;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executor;
import java.util.concurrent.ForkJoinPool;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.concurrent.DelegatingSecurityContextExecutor;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.server.ResponseStatusException;

/** Las llamadas a conductores-service, protegidas con Resilience4j. */
@Component
public class ConductoresRemotos {

    private static final Logger log = LoggerFactory.getLogger(ConductoresRemotos.class);

    private final ConductoresClient conductores;

    public ConductoresRemotos(ConductoresClient conductores) {
        this.conductores = conductores;
    }

    @Retry(name = "conductores", fallbackMethod = "sinConductores")
    @CircuitBreaker(name = "conductores")
    @Bulkhead(name = "conductores")
    public Conductor buscar(long id) {
        log.info("Consultando el conductor {}", id);
        return conductores.buscar(id);
    }

    @TimeLimiter(name = "conductores")
    @CircuitBreaker(name = "conductores", fallbackMethod = "nombreNoDisponible")
    public CompletableFuture<String> nombre(long id) {
        // El token y la traza viven en el hilo de la petición; hay que pasarlos al hilo nuevo
        Executor conTraza = ContextSnapshotFactory.builder().build().captureAll()
                .wrapExecutor(ForkJoinPool.commonPool());
        return CompletableFuture.supplyAsync(() -> conductores.buscar(id).nombre(),
                new DelegatingSecurityContextExecutor(conTraza));
    }

    public Conductor sinConductores(long id, HttpClientErrorException.NotFound error) {
        throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el conductor " + id);
    }

    public Conductor sinConductores(long id, BulkheadFullException error) {
        log.warn("Fallback: conductores-service ya tiene 2 consultas en curso; se rechaza el conductor {}", id);
        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "conductores-service está ocupado; intenta de nuevo en unos segundos");
    }

    public Conductor sinConductores(long id, Throwable error) {
        log.warn("Fallback: no se pudo consultar el conductor {}: {}", id, error.toString());
        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "conductores-service no responde; intenta de nuevo en unos segundos");
    }

    public CompletableFuture<String> nombreNoDisponible(long id, Throwable error) {
        log.warn("Fallback: nombre del conductor {} no disponible: {}", id, error.toString());
        return CompletableFuture.completedFuture("(no disponible)");
    }
}
