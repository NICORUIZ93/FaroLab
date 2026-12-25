package co.reparto.pedidos.seguridad;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.mock.http.client.MockClientHttpRequest;
import org.springframework.mock.http.client.MockClientHttpResponse;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

class TokenRelayConfigTest {

    @AfterEach
    void limpiar() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void copiaElTokenEnLaLlamadaSaliente() throws Exception {
        Jwt jwt = Jwt.withTokenValue("token-de-prueba").header("alg", "RS256").subject("ana").build();
        SecurityContextHolder.getContext().setAuthentication(new JwtAuthenticationToken(jwt, List.of()));
        var saliente = new MockClientHttpRequest(HttpMethod.GET, URI.create("http://localhost:8082/conductores/1"));

        TokenRelayConfig.tokenRelay().intercept(saliente, new byte[0],
                (peticion, cuerpo) -> new MockClientHttpResponse(new byte[0], HttpStatus.OK));

        assertThat(saliente.getHeaders().getFirst("Authorization")).isEqualTo("Bearer token-de-prueba");
    }
}
