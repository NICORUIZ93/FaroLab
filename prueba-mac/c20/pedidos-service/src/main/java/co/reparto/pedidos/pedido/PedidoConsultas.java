package co.reparto.pedidos.pedido;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class PedidoConsultas {

    public record Paso(int version, Instant ocurrido, String hecho, EstadoPedido estado) {}

    public record Resumen(String estado, int pedidos, long valor, int vecesSinConductor) {}

    private final PedidoRepository repositorio;
    private final Historia historia;
    private final JdbcClient sql;

    public PedidoConsultas(PedidoRepository repositorio, Historia historia, JdbcClient sql) {
        this.repositorio = repositorio;
        this.historia = historia;
        this.sql = sql;
    }

    /** La historia y cómo quedaba el pedido después de cada hecho. */
    public List<Paso> historia(long id, String duenio) {
        if (repositorio.findByIdAndDuenio(id, duenio).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el pedido " + id);
        }
        List<HechoPedido> hasta = new ArrayList<>();
        return historia.de(id).stream().map(entrada -> {
            hasta.add(entrada.hecho());
            return new Paso(entrada.version(), entrada.ocurrido(), entrada.hecho().getClass().getSimpleName(),
                    Pedido.reconstruir(hasta).getEstado());
        }).toList();
    }

    public List<Resumen> resumen(String duenio) {
        return sql.sql("""
                select estado, count(*) as pedidos, sum(valor) as valor,
                       sum(veces_sin_conductor) as veces_sin_conductor
                from vista_pedidos where duenio = ? group by estado order by estado""")
                .param(duenio)
                .query(Resumen.class)
                .list();
    }
}
