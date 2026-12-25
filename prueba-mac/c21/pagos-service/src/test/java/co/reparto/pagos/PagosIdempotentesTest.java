package co.reparto.pagos;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

import java.util.ArrayList;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import co.reparto.pagos.pasarela.PasarelaClient;
import co.reparto.pagos.pasarela.PasarelaSinRespuestaException;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

// El servicio contra un PostgreSQL real
@SpringBootTest
@Testcontainers
class PagosIdempotentesTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17-alpine");

    // La pasarela se sustituye por un doble: aquí no hay red
    @MockitoBean PasarelaClient pasarela;
    @Autowired PagosService pagos;
    @Autowired JdbcClient jdbc;

    @Test
    void ochoPeticionesSimultaneasDelMismoPedidoDejanUnPago() throws Exception {
        when(pasarela.cobrar(77, 18000)).thenReturn("R-test");
        var entregas = new ArrayList<Callable<Void>>();
        for (int i = 0; i < 8; i++) {
            entregas.add(() -> {
                pagos.cobrar(77, 18000);
                return null;
            });
        }

        try (var hilos = Executors.newFixedThreadPool(8)) {
            for (var resultado : hilos.invokeAll(entregas)) {
                resultado.get(); // ningún hilo debe terminar en error
            }
        }

        assertThat(jdbc.sql("SELECT count(*) FROM pagos WHERE pedido_id = 77")
                .query(Integer.class).single()).isEqualTo(1);
    }

    @Test
    void sinRespuestaQuedaPendienteYElAvisoLoAprueba() {
        when(pasarela.cobrar(88, 18000)).thenThrow(new PasarelaSinRespuestaException("sin respuesta", null));
        assertThatThrownBy(() -> pagos.cobrar(88, 18000)).isInstanceOf(PasarelaSinRespuestaException.class);
        assertThat(estado(88)).isEqualTo("PENDIENTE");

        assertThat(pagos.aprobar(88, 1, "R-88")).isFalse(); // otro valor no aprueba
        assertThat(pagos.aprobar(88, 18000, "R-88")).isTrue();
        assertThat(pagos.aprobar(88, 18000, "R-88")).isFalse(); // aviso repetido
        assertThat(estado(88)).isEqualTo("APROBADO");
    }

    private String estado(long pedidoId) {
        return jdbc.sql("SELECT estado FROM pagos WHERE pedido_id = ?")
                .param(pedidoId).query(String.class).single();
    }
}
