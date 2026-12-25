package co.reparto.pagos;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.json.JsonMapper;

@RestController
public class AvisosController {

    private static final Logger log = LoggerFactory.getLogger(AvisosController.class);

    private final VerificadorDeFirma firma;
    private final PagosService pagos;
    private final JsonMapper json;

    public AvisosController(VerificadorDeFirma firma, PagosService pagos, JsonMapper json) {
        this.firma = firma;
        this.pagos = pagos;
        this.json = json;
    }

    // El cuerpo llega como texto: la firma se calcula sobre esos bytes, no sobre el objeto
    @PostMapping("/avisos/pasarela")
    public ResponseEntity<Void> recibir(@RequestHeader(value = "X-Firma", required = false) String cabecera,
            @RequestBody String cuerpo) {
        if (!firma.esValida(cabecera, cuerpo)) {
            log.warn("Aviso rechazado: firma no válida");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        var aviso = json.readValue(cuerpo, Aviso.class);
        boolean cambio = pagos.aprobar(aviso.pedidoId(), aviso.valor(), aviso.recibo());
        log.info("Aviso del pedido {}: {}", aviso.pedidoId(), cambio ? "aprobado" : "sin cambios");
        return ResponseEntity.ok().build(); // 200 también si es repetido
    }

    record Aviso(long pedidoId, int valor, String recibo) {
    }
}
