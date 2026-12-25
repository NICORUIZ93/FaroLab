package co.reparto.pagos;

import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class PasarelaClient {

    private final RestClient http;

    public PasarelaClient(RestClient.Builder builder, @Value("${pasarela.url}") String url) {
        this.http = builder.baseUrl(url).build();
    }

    public String cobrar(long pedidoId, int valor) {
        return http.post()
                .uri("/cargos")
                // La misma clave en cada reintento del mismo pedido
                .header("Idempotency-Key", "pedido-" + pedidoId)
                .body(Map.of("pedidoId", pedidoId, "valor", valor))
                .retrieve()
                .onStatus(estado -> estado.value() == 402, (peticion, respuesta) -> {
                    throw new PagoRechazadoException();
                })
                .body(Recibo.class)
                .recibo();
    }

    public List<Cargo> cargos() {
        return http.get().uri("/cargos").retrieve()
                .body(new ParameterizedTypeReference<List<Cargo>>() {
                });
    }

    public record Cargo(long pedidoId, int valor, String recibo) {
    }

    record Recibo(String recibo) {
    }
}
