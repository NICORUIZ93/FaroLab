package co.reparto.pedidos.pedido;

import co.reparto.pedidos.conductor.Conductor;
import co.reparto.pedidos.conductor.ConductoresClient;
import co.reparto.pedidos.evidencia.EvidenciaRespuesta;
import co.reparto.pedidos.evidencia.EvidenciaService;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/pedidos")
public class PedidoController {

    private final PedidoRepository pedidos;
    private final EventoPedidoRepository eventos;
    private final ConductoresClient conductores;
    private final EvidenciaService evidencia;
    private final PedidoAsignacionService asignaciones;

    public PedidoController(
            PedidoRepository pedidos,
            EventoPedidoRepository eventos,
            ConductoresClient conductores,
            EvidenciaService evidencia,
            PedidoAsignacionService asignaciones) {
        this.pedidos = pedidos;
        this.eventos = eventos;
        this.conductores = conductores;
        this.evidencia = evidencia;
        this.asignaciones = asignaciones;
    }

    @PostMapping
    @Transactional
    public ResponseEntity<PedidoRespuesta> crear(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CrearPedidoRequest request) {
        Pedido pedido = pedidos.save(new Pedido(
                jwt.getSubject(),
                request.cliente(),
                request.direccion(),
                request.valor()));
        eventos.save(new EventoPedido(pedido, jwt.getSubject(), EstadoPedido.CREADO, null));
        return ResponseEntity.created(URI.create("/pedidos/" + pedido.getId()))
                .body(PedidoRespuesta.desde(pedido));
    }

    @GetMapping
    public List<PedidoRespuesta> listar(@AuthenticationPrincipal Jwt jwt) {
        return pedidos.findAllByClienteIdOrderById(jwt.getSubject())
                .stream()
                .map(PedidoRespuesta::desde)
                .toList();
    }

    @GetMapping("/asignados")
    public List<PedidoRespuesta> listarAsignados(@AuthenticationPrincipal Jwt jwt) {
        long conductorId = conductorId(jwt);
        return pedidos.findAllByConductorIdOrderById(conductorId)
                .stream()
                .map(PedidoRespuesta::desde)
                .toList();
    }

    @GetMapping("/{id}")
    public PedidoRespuesta buscar(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return PedidoRespuesta.desde(buscarAccesible(id, jwt));
    }

    @PutMapping("/{id}/conductor/{conductorId}")
    public PedidoRespuesta asignar(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @PathVariable long conductorId) {
        buscarPropio(id, jwt.getSubject());
        Conductor conductor = conductores.buscar(conductorId);
        return asignaciones.registrarAsignacion(id, jwt.getSubject(), conductor);
    }

    @PatchMapping("/{id}/estado")
    @Transactional
    public PedidoRespuesta cambiarEstado(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @Valid @RequestBody CambiarEstadoRequest request) {
        if (idempotencyKey.isBlank() || idempotencyKey.length() > 120) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Idempotency-Key debe tener entre 1 y 120 caracteres.");
        }

        Pedido pedido = buscarAccesible(id, jwt);
        var eventoPrevio = eventos.findByPedidoIdAndIdempotencyKey(id, idempotencyKey);
        if (eventoPrevio.isPresent()) {
            EventoPedido evento = eventoPrevio.get();
            if (!evento.getActorId().equals(jwt.getSubject()) || evento.getEstado() != request.estado()) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Idempotency-Key ya fue usada para otra operación.");
            }
            return PedidoRespuesta.desde(pedido);
        }

        pedido.cambiarEstado(request.estado());
        eventos.save(new EventoPedido(pedido, jwt.getSubject(), request.estado(), idempotencyKey));
        return PedidoRespuesta.desde(pedido);
    }

    @GetMapping("/{id}/eventos")
    public List<EventoPedidoRespuesta> eventos(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id) {
        buscarAccesible(id, jwt);
        return eventos.findAllByPedidoIdOrderByCreadoEnAsc(id)
                .stream()
                .map(EventoPedidoRespuesta::desde)
                .toList();
    }

    @PostMapping(path = "/{id}/evidencias", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    public ResponseEntity<EvidenciaRespuesta> cargarEvidencia(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @RequestParam("file") MultipartFile archivo) {
        Pedido pedido = buscarAccesible(id, jwt);
        EvidenciaRespuesta respuesta = evidencia.registrar(pedido, jwt.getSubject(), idempotencyKey, archivo);
        return ResponseEntity.accepted().body(respuesta);
    }

    private Pedido buscarPropio(Long id, String clienteId) {
        return pedidos.findByIdAndClienteId(id, clienteId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el pedido " + id));
    }

    private Pedido buscarAccesible(Long id, Jwt jwt) {
        Pedido pedido = pedidos.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el pedido " + id));
        String conductorClaim = jwt.getClaimAsString("conductor_id");
        boolean esPropietario = pedido.getClienteId().equals(jwt.getSubject());
        boolean esConductorAsignado = conductorClaim != null
                && pedido.getConductorId() != null
                && conductorClaim.equals(pedido.getConductorId().toString());
        if (!esPropietario && !esConductorAsignado) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el pedido " + id);
        }
        return pedido;
    }

    private long conductorId(Jwt jwt) {
        String claim = jwt.getClaimAsString("conductor_id");
        if (claim == null || claim.isBlank()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "El usuario no tiene un conductor asignado.");
        }
        try {
            return Long.parseLong(claim);
        } catch (NumberFormatException exception) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "La identidad de conductor no es válida.", exception);
        }
    }
}
