package co.reparto.pedidos.seguridad;

import static org.mockito.Mockito.verify;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import co.reparto.pedidos.web.PedidoController;
import co.reparto.pedidos.pedido.PedidoService;
import co.reparto.pedidos.saga.PedidoSagaOrquestador;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

// Solo la capa web: no necesita base de datos, Kafka ni auth-service
@WebMvcTest(PedidoController.class)
@Import(PedidosSecurityConfig.class)
class PedidosSecurityTest {

    @Autowired
    MockMvc mockMvc;

    @MockitoBean
    co.reparto.pedidos.pedido.PedidoConsultas consultas;

    @MockitoBean
    PedidoService servicio;

    @MockitoBean
    PedidoSagaOrquestador saga;

    @MockitoBean
    JwtDecoder decodificador;

    @Test
    void sinTokenResponde401() throws Exception {
        mockMvc.perform(get("/pedidos")).andExpect(status().isUnauthorized());
    }

    @Test
    void conSoloLecturaNoPuedeCrear() throws Exception {
        mockMvc.perform(post("/pedidos")
                        .with(jwt().authorities(new SimpleGrantedAuthority("SCOPE_pedidos:read"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void elDuenioSaleDelTokenNoDeUnaCabecera() throws Exception {
        mockMvc.perform(get("/pedidos")
                        .with(jwt().jwt(j -> j.subject("luis"))
                                .authorities(new SimpleGrantedAuthority("SCOPE_pedidos:read")))
                        .header("X-User-Id", "ana"))
                .andExpect(status().isOk());

        verify(servicio).listar("luis",
                org.springframework.data.domain.PageRequest.of(0, 20, org.springframework.data.domain.Sort.by("id")));
    }
}
