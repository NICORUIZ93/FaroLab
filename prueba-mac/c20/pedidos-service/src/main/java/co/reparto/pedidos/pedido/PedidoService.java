package co.reparto.pedidos.pedido;

import co.reparto.pedidos.conductor.Conductor;
import co.reparto.pedidos.conductor.ConductoresRemotos;
import co.reparto.pedidos.evento.PedidoCreado;
import co.reparto.pedidos.evento.PedidoEntregado;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class PedidoService {

    private static final Logger log = LoggerFactory.getLogger(PedidoService.class);

    private final PedidoRepository repositorio;
    private final ConductoresRemotos conductores;
    private final ApplicationEventPublisher eventos;
    private final AlmacenDePedidos almacen;

    public PedidoService(PedidoRepository repositorio, ConductoresRemotos conductores,
            ApplicationEventPublisher eventos, AlmacenDePedidos almacen) {
        this.repositorio = repositorio;
        this.conductores = conductores;
        this.eventos = eventos;
        this.almacen = almacen;
    }

    @Transactional
    public PedidoRespuesta crear(CrearPedidoRequest datos, String duenio) {
        Pedido pedido = almacen.guardar(new Pedido(datos.cliente(), datos.direccion(), datos.valor(), duenio));
        // Publica evento de dominio tras guardar sin acoplar lógica secundaria en crear()
        eventos.publishEvent(new PedidoCreado(pedido.getId(), pedido.getCliente(), pedido.getDireccion(), pedido.getValor()));
        return PedidoRespuesta.desde(pedido);
    }

    @Transactional
    public PedidoRespuesta asignar(long id, long conductorId, String duenio) {
        Pedido pedido = buscarEntidad(id, duenio);
        Conductor conductor = conductores.buscar(conductorId);
        pedido.asignar(conductor.id());
        almacen.guardar(pedido);
        log.info("Pedido {} asignado a {}", id, conductor.nombre());
        return PedidoRespuesta.desde(pedido, conductor.nombre());
    }

    @Transactional
    public PedidoRespuesta entregar(long id, String duenio) {
        Pedido pedido = buscarEntidad(id, duenio);
        pedido.entregar();
        almacen.guardar(pedido);
        // Emite evento de entrega para auditoría y notificaciones desacopladas
        eventos.publishEvent(new PedidoEntregado(pedido.getId(), pedido.getConductorId()));
        return PedidoRespuesta.desde(pedido);
    }

    public List<PedidoRespuesta> listar(String duenio, Pageable pagina) {
        return repositorio.findByDuenio(duenio, pagina).stream()
                .map(PedidoRespuesta::desde)
                .toList();
    }

    public PedidoRespuesta buscar(long id, String duenio) {
        Pedido pedido = buscarEntidad(id, duenio);
        // Solo llama a conductores si el pedido ya tiene uno; si falla, responde el fallback
        String conductor = pedido.getConductorId() == null ? null : conductores.nombre(pedido.getConductorId()).join();
        return PedidoRespuesta.desde(pedido, conductor);
    }

    private Pedido buscarEntidad(long id, String duenio) {
        return repositorio.findByIdAndDuenio(id, duenio)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el pedido " + id));
    }
}
