package co.reparto.pedidos.web;

import co.reparto.pedidos.pedido.PedidoConsultas;
import co.reparto.pedidos.pedido.CrearPedidoRequest;
import co.reparto.pedidos.pedido.PedidoRespuesta;
import co.reparto.pedidos.pedido.PedidoService;

import co.reparto.pedidos.saga.PedidoSagaOrquestador;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/pedidos")
public class PedidoController {

    private final PedidoService servicio;
    private final PedidoSagaOrquestador saga;
    private final PedidoConsultas consultas;

    public PedidoController(PedidoService servicio, PedidoSagaOrquestador saga,
            PedidoConsultas consultas) {
        this.servicio = servicio;
        this.saga = saga;
        this.consultas = consultas;
    }

    @PutMapping("/{id}/confirmacion/{conductorId}")
    public ResponseEntity<PedidoRespuesta> confirmar(@PathVariable long id, @PathVariable long conductorId,
            @AuthenticationPrincipal Jwt jwt) {
        PedidoRespuesta pedido = saga.confirmar(id, conductorId, jwt.getSubject());
        boolean pendiente = pedido.estado().name().startsWith("PENDIENTE");
        // 202: aceptado, pero la saga aún no ha terminado
        return ResponseEntity.status(pendiente ? HttpStatus.ACCEPTED : HttpStatus.OK).body(pedido);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PedidoRespuesta crear(@Valid @RequestBody CrearPedidoRequest datos,
            @AuthenticationPrincipal Jwt jwt) {
        return servicio.crear(datos, jwt.getSubject());
    }

    @GetMapping
    public List<PedidoRespuesta> listar(@AuthenticationPrincipal Jwt jwt,
            @RequestParam(defaultValue = "0") @Min(0) int pagina,
            // Con tope: nadie puede pedir un millón de filas de una vez
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int tamano) {
        return servicio.listar(jwt.getSubject(), PageRequest.of(pagina, tamano, Sort.by("id")));
    }

    @GetMapping("/{id}/historia")
    public List<PedidoConsultas.Paso> historia(@PathVariable long id, @AuthenticationPrincipal Jwt jwt) {
        return consultas.historia(id, jwt.getSubject());
    }

    @GetMapping("/resumen")
    public List<PedidoConsultas.Resumen> resumen(@AuthenticationPrincipal Jwt jwt) {
        return consultas.resumen(jwt.getSubject());
    }

    @GetMapping("/{id}")
    public PedidoRespuesta buscar(@PathVariable long id, @AuthenticationPrincipal Jwt jwt) {
        return servicio.buscar(id, jwt.getSubject());
    }

    @PutMapping("/{id}/conductor/{conductorId}")
    public PedidoRespuesta asignar(@PathVariable long id, @PathVariable long conductorId,
            @AuthenticationPrincipal Jwt jwt) {
        return servicio.asignar(id, conductorId, jwt.getSubject());
    }

    @PutMapping("/{id}/entrega")
    // Transición explícita de estado vía PUT para mantener idempotencia del recurso
    public PedidoRespuesta entregar(@PathVariable long id, @AuthenticationPrincipal Jwt jwt) {
        return servicio.entregar(id, jwt.getSubject());
    }
}
