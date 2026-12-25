package co.reparto.pedidos.saga;

import co.reparto.pedidos.pago.PagosClient;

import co.reparto.pedidos.conductor.ConductoresClient;
import co.reparto.pedidos.pedido.EstadoPedido;
import co.reparto.pedidos.pedido.AlmacenDePedidos;
import co.reparto.pedidos.pedido.Pedido;
import co.reparto.pedidos.pedido.PedidoRepository;
import co.reparto.pedidos.pedido.PedidoRespuesta;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.server.ResponseStatusException;

/**
 * Reservar conductor, cobrar y confirmar. Sin @Transactional a propósito:
 * cada guardar() confirma por su cuenta y deja anotado hasta dónde se llegó.
 */
@Component
public class PedidoSagaOrquestador {

    private static final Logger log = LoggerFactory.getLogger(PedidoSagaOrquestador.class);

    private final PedidoRepository repositorio;
    private final ConductoresClient conductores;
    private final PagosClient pagos;
    private final AlmacenDePedidos almacen;

    public PedidoSagaOrquestador(PedidoRepository repositorio, ConductoresClient conductores, PagosClient pagos,
            AlmacenDePedidos almacen) {
        this.repositorio = repositorio;
        this.conductores = conductores;
        this.pagos = pagos;
        this.almacen = almacen;
    }

    /** Llamarlo otra vez con el mismo pedido reanuda la saga donde quedó. */
    public PedidoRespuesta confirmar(long pedidoId, long conductorId, String duenio) {
        Pedido pedido = repositorio.findByIdAndDuenio(pedidoId, duenio)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el pedido " + pedidoId));
        if (pedido.getEstado() == EstadoPedido.CREADO) {
            pedido.reservando(conductorId);
            pedido = guardar(pedido);
        }
        if (pedido.getEstado() == EstadoPedido.PENDIENTE_CONDUCTOR) {
            pedido = reservarConductor(pedido);
        }
        if (pedido.getEstado() == EstadoPedido.PENDIENTE_PAGO) {
            pedido = cobrar(pedido);
        }
        return PedidoRespuesta.desde(pedido);
    }

    // Paso 1, compensable
    private Pedido reservarConductor(Pedido pedido) {
        try {
            conductores.reservar(pedido.getConductorId(), pedido.getId());
        } catch (HttpClientErrorException.Conflict | HttpClientErrorException.NotFound rechazo) {
            pedido.sinConductor();
            guardar(pedido);
            throw new ResponseStatusException(rechazo.getStatusCode(), "No se pudo reservar ese conductor; elige otro");
        }
        pedido.pendienteDePago();
        return guardar(pedido);
    }

    // Paso 2, el pivote: si sale bien ya no se deshace nada
    private Pedido cobrar(Pedido pedido) {
        try {
            pagos.cobrar(pedido.getId(), new PagosClient.Peticion(pedido.getValor()));
        } catch (HttpClientErrorException.UnprocessableContent rechazo) {
            // Certeza de que no se cobró: se compensa
            conductores.liberar(pedido.getConductorId(), pedido.getId());
            pedido.cancelar();
            log.info("Pedido {} cancelado: pago rechazado, conductor liberado", pedido.getId());
            return guardar(pedido);
        } catch (ResourceAccessException | HttpServerErrorException duda) {
            // No se sabe si se cobró: no se compensa; se deja pendiente para reintentar
            log.warn("Pedido {}: no se sabe si se cobró ({})", pedido.getId(), duda.getClass().getSimpleName());
            return pedido;
        }
        pedido.confirmar();
        log.info("Pedido {} confirmado", pedido.getId());
        return guardar(pedido);
    }

    private Pedido guardar(Pedido pedido) {
        return almacen.guardar(pedido);
    }
}
