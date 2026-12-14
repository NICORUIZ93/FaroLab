package co.reparto.pedidos.seguridad;

import static org.springframework.security.config.Customizer.withDefaults;

import jakarta.servlet.DispatcherType;
import java.util.List;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authorization.AuthorityAuthorizationManager;
import org.springframework.security.authorization.AuthorizationManagers;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
public class PedidosSecurityConfig {

    @Bean
    SecurityFilterChain pedidosFilterChain(HttpSecurity http) throws Exception {
        return http
                .csrf(csrf -> csrf.disable())
                .cors(withDefaults())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(authorize -> authorize
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        .requestMatchers("/actuator/health/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/pedidos").hasAuthority("SCOPE_pedidos:write")
                        .requestMatchers(HttpMethod.POST, "/pedidos/*/evidencias")
                        .hasAuthority("SCOPE_pedidos:write")
                        .requestMatchers(HttpMethod.GET, "/pedidos", "/pedidos/*")
                        .hasAuthority("SCOPE_pedidos:read")
                        // Asignar modifica el pedido (write) y reenvía el mismo JWT a conductores-service,
                        // que exige pedidos:read: se piden ambos para no fallar dentro de la llamada remota.
                        .requestMatchers(HttpMethod.PUT, "/pedidos/*/conductor/*")
                        .access(AuthorizationManagers.allOf(
                                AuthorityAuthorizationManager.hasAuthority("SCOPE_pedidos:write"),
                                AuthorityAuthorizationManager.hasAuthority("SCOPE_pedidos:read")))
                        .requestMatchers(HttpMethod.PATCH, "/pedidos/*/estado")
                        .hasAuthority("SCOPE_pedidos:write")
                        .requestMatchers(HttpMethod.GET, "/pedidos/*/eventos")
                        .hasAuthority("SCOPE_pedidos:read")
                        .anyRequest().denyAll())
                .oauth2ResourceServer(resourceServer -> resourceServer.jwt(withDefaults()))
                .build();
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration cors = new CorsConfiguration();
        cors.setAllowedOrigins(List.of("http://localhost:4200", "http://127.0.0.1:4200"));
        cors.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "OPTIONS"));
        cors.setAllowedHeaders(List.of("Authorization", "Content-Type", "Idempotency-Key"));
        cors.setExposedHeaders(List.of("Location"));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", cors);
        return source;
    }
}
