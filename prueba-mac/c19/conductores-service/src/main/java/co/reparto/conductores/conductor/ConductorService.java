package co.reparto.conductores.conductor;

import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class ConductorService {

    private final ConductorRepository repositorio;

    public ConductorService(ConductorRepository repositorio) {
        this.repositorio = repositorio;
    }

    @Transactional
    public ConductorRespuesta crear(CrearConductorRequest datos) {
        Conductor conductor = repositorio.save(new Conductor(datos.nombre(), datos.placa()));
        return ConductorRespuesta.desde(conductor);
    }

    public ConductorRespuesta buscar(long id) {
        // Traduce ausencia a 404 para que otros microservicios reciban ProblemDetail estándar
        return repositorio.findById(id)
                .map(ConductorRespuesta::desde)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el conductor " + id));
    }

    public List<ConductorRespuesta> listar() {
        return repositorio.findAll(Sort.by("id")).stream()
                .map(ConductorRespuesta::desde)
                .toList();
    }
}
