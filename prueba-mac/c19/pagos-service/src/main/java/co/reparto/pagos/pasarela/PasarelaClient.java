package co.reparto.pagos.pasarela;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Supplier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;

/** La puerta del ACL: hacia dentro solo salen tipos y errores nuestros. */
@Component
public class PasarelaClient {

    private final RestClient http;

    public PasarelaClient(RestClient.Builder builder, @Value("${pasarela.url}") String url) {
        this.http = builder.baseUrl(url).build();
    }

    public String cobrar(long pedidoId, int valor) {
        String texto = sinRed(() -> http.post()
                .uri("/cargos")
                // La misma clave en cada reintento del mismo pedido
                .header("Idempotency-Key", "pedido-" + pedidoId)
                .body(Map.of("pedidoId", pedidoId, "valor", valor))
                .retrieve()
                .onStatus(estado -> estado.value() == 402, (peticion, respuesta) -> {
                    throw new PagoRechazadoException();
                })
                .body(String.class));
        return Traductor.cargo(texto)
                .orElseThrow(() -> new PasarelaSinRespuestaException("cargo sin aprobar todavía", null))
                .recibo();
    }

    public List<CargoConfirmado> cargos() {
        return Traductor.lista(sinRed(() -> http.get().uri("/cargos").retrieve().body(String.class)));
    }

    /** El cuerpo de un aviso ya verificado. Vacío si no es una aprobación. */
    public Optional<CargoConfirmado> leerAviso(String cuerpo) {
        return Traductor.cargo(cuerpo);
    }

    private static <T> T sinRed(Supplier<T> llamada) {
        try {
            return llamada.get();
        } catch (ResourceAccessException error) {
            throw new PasarelaSinRespuestaException("la pasarela no respondió", error);
        }
    }
}
