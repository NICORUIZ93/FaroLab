package co.reparto.pagos;

import co.reparto.pagos.pasarela.PasarelaClient;
import co.reparto.pagos.pasarela.VerificadorDeFirma;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AvisosController {

    private static final Logger log = LoggerFactory.getLogger(AvisosController.class);

    private final VerificadorDeFirma firma;
    private final PagosService pagos;
    private final PasarelaClient pasarela;

    public AvisosController(VerificadorDeFirma firma, PagosService pagos, PasarelaClient pasarela) {
        this.firma = firma;
        this.pagos = pagos;
        this.pasarela = pasarela;
    }

    // El cuerpo llega como texto: la firma se calcula sobre esos bytes, no sobre el objeto
    @PostMapping("/avisos/pasarela")
    public ResponseEntity<Void> recibir(@RequestHeader(value = "X-Firma", required = false) String cabecera,
            @RequestBody String cuerpo) {
        if (!firma.esValida(cabecera, cuerpo)) {
            log.warn("Aviso rechazado: firma no válida");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        pasarela.leerAviso(cuerpo).ifPresent(cargo -> {
            boolean cambio = pagos.aprobar(cargo.pedidoId(), cargo.valor(), cargo.recibo());
            log.info("Aviso del pedido {}: {}", cargo.pedidoId(), cambio ? "aprobado" : "sin cambios");
        });
        return ResponseEntity.ok().build(); // 200 también si es repetido
    }
}
