package co.reparto.pedidos.pedido;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;

// Sin Spring ni base de datos: la historia basta
class PedidoHistoriaTest {

    @Test
    void elEstadoSaleDeLaHistoria() {
        Pedido pedido = Pedido.reconstruir(List.of(
                new HechoPedido.Creado("Ana", "Calle 80", 18000, "ana"),
                new HechoPedido.ConductorElegido(1),
                new HechoPedido.SinConductor(),
                new HechoPedido.ConductorElegido(2),
                new HechoPedido.ConductorReservado(),
                new HechoPedido.Confirmado()));

        assertThat(pedido.getEstado()).isEqualTo(EstadoPedido.ASIGNADO);
        assertThat(pedido.getConductorId()).isEqualTo(2);
        assertThat(pedido.getVersion()).isEqualTo(6);
    }

    @Test
    void cadaCambioDejaUnHecho() {
        Pedido pedido = new Pedido("Ana", "Calle 80", 18000, "ana");
        pedido.asignar(1L);
        pedido.entregar();

        assertThat(pedido.pendientes()).extracting(h -> h.getClass().getSimpleName())
                .containsExactly("Creado", "Asignado", "Entregado");
    }
}
