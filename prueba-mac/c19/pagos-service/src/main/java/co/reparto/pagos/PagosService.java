package co.reparto.pagos;

import co.reparto.pagos.pasarela.PagoRechazadoException;
import co.reparto.pagos.pasarela.PasarelaClient;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

@Service
public class PagosService {

    private static final Logger log = LoggerFactory.getLogger(PagosService.class);

    private final JdbcClient jdbc;
    private final PasarelaClient pasarela;

    public PagosService(JdbcClient jdbc, PasarelaClient pasarela) {
        this.jdbc = jdbc;
        this.pasarela = pasarela;
    }

    // Sin @Transactional: el PENDIENTE debe quedar guardado antes de llamar a la pasarela
    public String cobrar(long pedidoId, int valor) {
        jdbc.sql("INSERT INTO pagos (pedido_id, valor) VALUES (?, ?) ON CONFLICT DO NOTHING")
                .params(pedidoId, valor)
                .update();
        var anterior = jdbc.sql("SELECT recibo FROM pagos WHERE pedido_id = ? AND estado = 'APROBADO'")
                .param(pedidoId).query(String.class).optional();
        if (anterior.isPresent()) {
            return anterior.get();
        }
        try {
            String recibo = pasarela.cobrar(pedidoId, valor);
            aprobar(pedidoId, valor, recibo);
            return recibo;
        } catch (PagoRechazadoException error) {
            jdbc.sql("UPDATE pagos SET estado = 'RECHAZADO' WHERE pedido_id = ? AND estado = 'PENDIENTE'")
                    .param(pedidoId).update();
            throw error;
        }
    }

    /** Lo usan el cobro, el aviso de la pasarela y la conciliación. Repetirlo no cambia nada. */
    public boolean aprobar(long pedidoId, int valor, String recibo) {
        int filas = jdbc.sql("""
                        UPDATE pagos SET estado = 'APROBADO', recibo = ?, cobrado_en = now()
                        WHERE pedido_id = ? AND valor = ? AND estado <> 'APROBADO'""")
                .params(recibo, pedidoId, valor)
                .update();
        if (filas == 1) {
            log.info("Cobrado el pedido {} por {}, recibo {}", pedidoId, valor, recibo);
        }
        return filas == 1;
    }
}
