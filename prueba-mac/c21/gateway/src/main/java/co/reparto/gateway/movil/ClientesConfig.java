package co.reparto.gateway.movil;

import io.micrometer.observation.ObservationRegistry;
import org.springframework.cloud.client.loadbalancer.LoadBalanced;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.reactive.function.client.WebClient;

@Configuration
public class ClientesConfig {

    @Bean
    // Permite resolver lb://servicio usando Eureka antes de disparar la llamada reactiva
    @LoadBalanced
    WebClient.Builder webClientBuilder(ObservationRegistry observaciones) {
        // Sin el registro, las llamadas de este cliente no llevan la cabecera traceparent
        return WebClient.builder().observationRegistry(observaciones);
    }
}
