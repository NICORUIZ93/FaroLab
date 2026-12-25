package co.reparto.pedidos.pedido;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

// El proyector se llama a mano para que la prueba no dependa del reloj
@SpringBootTest(properties = "proyector.cada=1h")
@Testcontainers
class AlmacenDePedidosTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17-alpine");

    @Autowired AlmacenDePedidos almacen;
    @Autowired PedidoRepository repositorio;
    @Autowired Proyector proyector;
    @Autowired PedidoConsultas consultas;
    @Autowired JdbcClient sql;

    @Test
    void dosEscritoresNoPisanLaHistoria() {
        Long id = almacen.guardar(new Pedido("Ana", "Calle 80", 18000, "ana")).getId();
        Pedido unaCopia = repositorio.findById(id).orElseThrow();
        Pedido otraCopia = repositorio.findById(id).orElseThrow();

        unaCopia.asignar(1L);
        almacen.guardar(unaCopia);
        otraCopia.cancelar();

        assertThatThrownBy(() -> almacen.guardar(otraCopia)).isInstanceOf(HistoriaCambiadaException.class);
        // La transacción entera se deshizo: la fila tampoco cambió
        assertThat(repositorio.findById(id).orElseThrow().getEstado()).isEqualTo(EstadoPedido.ASIGNADO);
    }

    @Test
    void laHistoriaNoSeReescribe() {
        almacen.guardar(new Pedido("Ana", "Calle 80", 18000, "ana"));

        assertThatThrownBy(() -> sql.sql("delete from eventos_pedido").update())
                .hasMessageContaining("solo admite inserciones");
    }

    @Test
    void laVistaSeBorraYSeReconstruye() {
        Pedido pedido = new Pedido("Luis", "Carrera 7", 25000, "luis");
        pedido.reservando(1L);
        pedido.sinConductor();
        almacen.guardar(pedido);
        proyector.proyectar();
        var antes = consultas.resumen("luis");

        sql.sql("truncate vista_pedidos").update();
        sql.sql("insert into por_proyectar select pedido_id, version from eventos_pedido on conflict do nothing").update();
        proyector.proyectar();
        proyector.proyectar();

        assertThat(consultas.resumen("luis")).isEqualTo(antes)
                .containsExactly(new PedidoConsultas.Resumen("CREADO", 1, 25000, 1));
    }
}
