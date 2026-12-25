package co.reparto.pedidos.seguridad;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.ClientHttpRequestInterceptor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.client.support.RestClientHttpServiceGroupConfigurer;

@Configuration
public class TokenRelayConfig {

    /** Copia el token de la petición que está entrando en la petición que sale. */
    static ClientHttpRequestInterceptor tokenRelay() {
        return (request, body, execution) -> {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth instanceof JwtAuthenticationToken jwt) {
                request.getHeaders().setBearerAuth(jwt.getToken().getTokenValue());
            }
            return execution.execute(request, body);
        };
    }

    // Se aplica solo al grupo «conductores»: el token no se envía a otros destinos
    @Bean
    RestClientHttpServiceGroupConfigurer relayHaciaConductores() {
        return groups -> groups.filterByName("conductores")
                .forEachClient((group, builder) -> builder.requestInterceptor(tokenRelay()));
    }
}
