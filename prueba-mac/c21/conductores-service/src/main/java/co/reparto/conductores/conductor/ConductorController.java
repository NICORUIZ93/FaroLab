package co.reparto.conductores.conductor;

import jakarta.validation.Valid;
import java.time.Duration;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/conductores")
public class ConductorController {

    private static final Logger log = LoggerFactory.getLogger(ConductorController.class);

    private final ConductorService servicio;
    private final Duration demora;
    private final int puerto;

    public ConductorController(ConductorService servicio, @Value("${conductores.demora:0s}") Duration demora,
            @Value("${server.port}") int puerto) {
        this.servicio = servicio;
        this.demora = demora;
        // Captura el puerto real de esta réplica para comprobar el balanceo en los logs
        this.puerto = puerto;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ConductorRespuesta crear(@Valid @RequestBody CrearConductorRequest datos) {
        return servicio.crear(datos);
    }

    @GetMapping
    public List<ConductorRespuesta> listar() {
        return servicio.listar();
    }

    @GetMapping("/{id}")
    public ConductorRespuesta buscar(@PathVariable long id) throws InterruptedException {
        Thread.sleep(demora);
        // Evidencia visual en consola de qué instancia atendió cada petición
        log.info("Conductor {} consultado en la instancia del puerto {}", id, puerto);
        return servicio.buscar(id);
    }
}
