package co.reparto.gateway;

import org.springframework.cloud.gateway.filter.ratelimit.KeyResolver;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import reactor.core.publisher.Mono;

@Configuration
public class LimiteConfig {

    @Bean
    KeyResolver porDireccionIp() {
        // Agrupa la cuota de peticiones por IP de origen; cambiar a header/usuario tras login
        return exchange -> Mono.just(exchange.getRequest().getRemoteAddress().getAddress().getHostAddress());
    }
}
