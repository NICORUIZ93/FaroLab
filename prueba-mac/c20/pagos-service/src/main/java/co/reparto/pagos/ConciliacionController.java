package co.reparto.pagos;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;
import co.reparto.pagos.pasarela.CargoConfirmado;
import co.reparto.pagos.pasarela.PasarelaClient;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

/** Compara los cargos de la pasarela con nuestra tabla. Uso interno: no se publica en el gateway. */
@RestController
public class ConciliacionController {

    private final JdbcClient jdbc;
    private final PasarelaClient pasarela;
    private final PagosService pagos;

    public ConciliacionController(JdbcClient jdbc, PasarelaClient pasarela, PagosService pagos) {
        this.jdbc = jdbc;
        this.pasarela = pasarela;
        this.pagos = pagos;
    }

    @PostMapping("/conciliaciones")
    public Informe conciliar() {
        var corregidos = new ArrayList<String>();
        var revisar = new ArrayList<String>();
        var cargos = pasarela.cargos();
        for (var cargo : cargos) {
            var mio = jdbc.sql("SELECT valor, estado FROM pagos WHERE pedido_id = ?")
                    .param(cargo.pedidoId()).query(Fila.class).optional();
            if (mio.isEmpty()) {
                revisar.add("pedido " + cargo.pedidoId() + ": cobrado en la pasarela y sin fila");
            } else if (mio.get().valor() != cargo.valor()) {
                revisar.add("pedido " + cargo.pedidoId() + ": valor distinto, nosotros "
                        + mio.get().valor() + ", pasarela " + cargo.valor());
            } else if (pagos.aprobar(cargo.pedidoId(), cargo.valor(), cargo.recibo())) {
                corregidos.add("pedido " + cargo.pedidoId() + ": " + mio.get().estado() + " -> APROBADO");
            }
        }
        var cobrados = cargos.stream().map(CargoConfirmado::pedidoId).collect(Collectors.toSet());
        jdbc.sql("SELECT pedido_id FROM pagos WHERE estado = 'APROBADO' ORDER BY pedido_id")
                .query(Long.class).list().stream()
                .filter(pedido -> !cobrados.contains(pedido))
                .forEach(pedido -> revisar.add("pedido " + pedido + ": aprobado aquí y sin cargo en la pasarela"));
        return new Informe(corregidos, revisar);
    }

    record Fila(int valor, String estado) {
    }

    public record Informe(List<String> corregidos, List<String> revisar) {
    }
}
