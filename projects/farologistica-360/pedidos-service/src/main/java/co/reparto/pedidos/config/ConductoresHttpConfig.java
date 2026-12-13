package co.reparto.pedidos.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.restclient.autoconfigure.RestClientSsl;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.web.client.RestClient;
import co.reparto.pedidos.seguridad.TokenRelayInterceptor;

@Configuration(proxyBeanMethods = false)
@Profile("!test")
public class ConductoresHttpConfig {

    @Bean
    RestClient conductoresRestClient(
            RestClient.Builder builder,
            RestClientSsl ssl,
            @Value("${reparto.conductores-url}") String conductoresUrl) {
        return builder
                .baseUrl(conductoresUrl)
                .apply(ssl.fromBundle("pedidos-mtls"))
                .requestInterceptor(new TokenRelayInterceptor())
                .build();
    }
}
