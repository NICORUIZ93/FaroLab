package co.reparto.gateway.movil;

import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/movil")
public class MovilController {

    record Pedido(long id, String estado, Long conductorId) {
    }

    record Conductor(String nombre) {
    }

    record PedidoMovil(long pedido, String estado, String conductor) {
    }

    private final WebClient pedidos;
    private final WebClient conductores;

    public MovilController(WebClient.Builder builder) {
        this.pedidos = builder.baseUrl("http://pedidos-service").build();
        this.conductores = builder.baseUrl("http://conductores-service").build();
    }

    @GetMapping("/pedidos/{id}")
    public Mono<PedidoMovil> pedido(@PathVariable long id,
            @RequestHeader(HttpHeaders.AUTHORIZATION) String token) {
        return pedidos.get().uri("/pedidos/{id}", id).header(HttpHeaders.AUTHORIZATION, token).retrieve().bodyToMono(Pedido.class)
                .flatMap(pedido -> pedido.conductorId() == null
                        ? Mono.just(new PedidoMovil(pedido.id(), pedido.estado(), null))
                        : conductores.get().uri("/conductores/{id}", pedido.conductorId())
                                .header(HttpHeaders.AUTHORIZATION, token).retrieve()
                                .bodyToMono(Conductor.class)
                                .map(conductor -> new PedidoMovil(pedido.id(), pedido.estado(), conductor.nombre())));
    }
}
