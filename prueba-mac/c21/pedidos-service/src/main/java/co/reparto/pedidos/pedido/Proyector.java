package co.reparto.pedidos.pedido;

import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Lado de lectura: mantiene la tabla vista_pedidos a partir de la historia. */
@Component
public class Proyector {

    private final JdbcClient sql;
    private final Historia historia;

    public Proyector(JdbcClient sql, Historia historia) {
        this.sql = sql;
        this.historia = historia;
    }

    @Scheduled(fixedDelayString = "${proyector.cada:500ms}")
    @Transactional
    public void proyectar() {
        List<Long> ids = sql.sql("""
                delete from por_proyectar where (pedido_id, version) in (
                    select pedido_id, version from por_proyectar limit 200 for update skip locked)
                returning pedido_id""").query(Long.class).list();
        ids.stream().distinct().forEach(this::recalcular);
    }

    // Recalcula la fila entera: repetirlo da lo mismo y el orden de llegada no importa
    private void recalcular(long pedidoId) {
        var entradas = historia.de(pedidoId);
        var hechos = entradas.stream().map(Historia.Entrada::hecho).toList();
        Pedido pedido = Pedido.reconstruir(hechos);
        long sinConductor = hechos.stream().filter(HechoPedido.SinConductor.class::isInstance).count();
        sql.sql("""
                insert into vista_pedidos (pedido_id, duenio, estado, valor, veces_sin_conductor, version)
                values (?, ?, ?, ?, ?, ?)
                on conflict (pedido_id) do update set estado = excluded.estado,
                    veces_sin_conductor = excluded.veces_sin_conductor, version = excluded.version
                where vista_pedidos.version <= excluded.version""")
                .params(pedidoId, pedido.getDuenio(), pedido.getEstado().name(), pedido.getValor(),
                        sinConductor, pedido.getVersion())
                .update();
    }
}
