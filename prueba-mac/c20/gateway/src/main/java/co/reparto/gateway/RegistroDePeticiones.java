package co.reparto.gateway;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

@Component
public class RegistroDePeticiones implements GlobalFilter {

    private static final Logger log = LoggerFactory.getLogger(RegistroDePeticiones.class);

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        long inicio = System.currentTimeMillis();
        String metodo = exchange.getRequest().getMethod().name();
        String ruta = exchange.getRequest().getPath().value();
        // doFinally garantiza medir latencia y status real tanto si triunfa como si falla abajo
        return chain.filter(exchange).doFinally(senal -> log.info("{} {} -> {} en {} ms", metodo, ruta,
                exchange.getResponse().getStatusCode().value(), System.currentTimeMillis() - inicio));
    }
}
