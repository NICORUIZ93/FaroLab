package co.reparto.pedidos.pedido;

import static org.assertj.core.api.Assertions.assertThat;

import co.reparto.pedidos.evento.PedidoCreado;
import io.micrometer.core.instrument.simple.SimpleMeterRegistry;
import org.junit.jupiter.api.Test;

class PedidosMetricasTest {

    private final SimpleMeterRegistry registro = new SimpleMeterRegistry();
    private final PedidosMetricas metricas = new PedidosMetricas(registro);

    @Test
    void milClientesDistintosNoCreanMilSeries() {
        for (int i = 0; i < 1000; i++) {
            metricas.alCrear(new PedidoCreado(i, "Cliente " + i, "Calle " + i, 18000));
        }

        assertThat(registro.getMeters()).hasSize(1);
    }
}
