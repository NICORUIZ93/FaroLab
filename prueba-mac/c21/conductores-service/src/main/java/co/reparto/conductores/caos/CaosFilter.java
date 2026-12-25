package co.reparto.conductores.caos;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.concurrent.atomic.AtomicInteger;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Solo para practicar (perfil «caos»): hace que /conductores responda lento o con 503.
 * El modo se cambia con POST /caos?modo=normal|lento|falla&valor=N.
 */
@Component
@Profile("caos")
public class CaosFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(CaosFilter.class);

    private final AtomicInteger peticiones = new AtomicInteger();
    private volatile String modo = "normal";
    private volatile int valor;
    private final AtomicInteger fallasPendientes = new AtomicInteger();

    public void cambiar(String modo, int valor) {
        this.modo = modo;
        this.valor = valor;
        this.fallasPendientes.set(valor);
        this.peticiones.set(0);
    }

    public String modo() {
        return modo;
    }

    public int valor() {
        return valor;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !request.getRequestURI().startsWith("/conductores");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        int n = peticiones.incrementAndGet();
        String ruta = request.getMethod() + " " + request.getRequestURI();
        if (modo.equals("lento")) {
            try {
                Thread.sleep(valor);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }
        boolean falla = modo.equals("falla") && (valor == 0 || fallasPendientes.getAndDecrement() > 0);
        if (falla) {
            log.info("Petición {}: {} -> 503 (caos)", n, ruta);
            response.sendError(503, "conductores-service en modo caos");
            return;
        }
        chain.doFilter(request, response);
        log.info("Petición {}: {} -> {}", n, ruta, response.getStatus());
    }
}
