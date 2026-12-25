package co.reparto.pedidos.pedido;

import java.time.Instant;
import java.util.List;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

/** La tabla eventos_pedido: solo se le agregan filas. */
@Component
public class Historia {

    public record Entrada(int version, Instant ocurrido, HechoPedido hecho) {}

    private final JdbcClient sql;
    private final JsonMapper json;

    public Historia(JdbcClient sql, JsonMapper json) {
        this.sql = sql;
        this.json = json;
    }

    void agregar(long pedidoId, int version, HechoPedido hecho) {
        try {
            sql.sql("insert into eventos_pedido (pedido_id, version, tipo, datos) values (?, ?, ?, ?::jsonb)")
                    .params(pedidoId, version, hecho.getClass().getSimpleName(), json.writeValueAsString(hecho))
                    .update();
        } catch (DuplicateKeyException otroLlegoAntes) {
            // Otro escribió esa versión: lo que leímos ya no es verdad
            throw new HistoriaCambiadaException(pedidoId);
        }
        sql.sql("insert into por_proyectar (pedido_id, version) values (?, ?)").params(pedidoId, version).update();
    }

    public List<Entrada> de(long pedidoId) {
        return sql.sql("select version, tipo, datos, ocurrido from eventos_pedido where pedido_id = ? order by version")
                .param(pedidoId)
                .query((fila, n) -> new Entrada(fila.getInt("version"), fila.getTimestamp("ocurrido").toInstant(),
                        leer(fila.getString("tipo"), fila.getString("datos"))))
                .list();
    }

    // Los nombres guardados son un contrato: si renombras una clase, aquí sigue el nombre viejo
    private HechoPedido leer(String tipo, String datos) {
        Class<? extends HechoPedido> clase = switch (tipo) {
            case "Creado" -> HechoPedido.Creado.class;
            case "ConductorElegido" -> HechoPedido.ConductorElegido.class;
            case "ConductorReservado" -> HechoPedido.ConductorReservado.class;
            case "Asignado" -> HechoPedido.Asignado.class;
            case "Confirmado" -> HechoPedido.Confirmado.class;
            case "SinConductor" -> HechoPedido.SinConductor.class;
            case "Cancelado" -> HechoPedido.Cancelado.class;
            case "Entregado" -> HechoPedido.Entregado.class;
            case "Importado" -> HechoPedido.Importado.class;
            default -> throw new IllegalStateException("Hecho desconocido: " + tipo);
        };
        return json.readValue(datos, clase);
    }
}
