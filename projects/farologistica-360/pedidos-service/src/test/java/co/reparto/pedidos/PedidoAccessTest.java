package co.reparto.pedidos;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import co.reparto.pedidos.conductor.Conductor;
import co.reparto.pedidos.conductor.ConductoresClient;
import co.reparto.pedidos.evidencia.EvidenciaPedidoRepository;
import co.reparto.pedidos.evidencia.EventoOutboxRepository;
import co.reparto.pedidos.pedido.EventoPedidoRepository;
import co.reparto.pedidos.pedido.PedidoRepository;
import org.springframework.mock.web.MockMultipartFile;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectResponse;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestJwtConfiguration.class)
class PedidoAccessTest {

    private static final byte[] PNG_HEADER = {
        (byte) 0x89, 'P', 'N', 'G', 0x0d, 0x0a, 0x1a, 0x0a
    };
    private static final byte[] JPEG_HEADER = {(byte) 0xff, (byte) 0xd8, (byte) 0xff};

    @Autowired
    MockMvc mvc;

    @Autowired
    PedidoRepository pedidos;

    @Autowired
    EventoPedidoRepository eventos;

    @Autowired
    EvidenciaPedidoRepository evidencias;

    @Autowired
    EventoOutboxRepository outbox;

    @MockitoBean
    ConductoresClient conductores;

    @MockitoBean
    S3Client s3;

    @BeforeEach
    void limpiarPedidos() {
        outbox.deleteAll();
        evidencias.deleteAll();
        eventos.deleteAll();
        pedidos.deleteAll();
    }

    @Test
    void requiereUnJwtParaLeerPedidos() throws Exception {
        mvc.perform(get("/pedidos")).andExpect(status().isUnauthorized());
    }

    @Test
    void aplicaScopesYRestringeCadaPedidoASuPropietario() throws Exception {
        mvc.perform(post("/pedidos")
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:read")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"cliente":"Ana","direccion":"Calle 1","valor":10000}
                                """))
                .andExpect(status().isForbidden());

        mvc.perform(post("/pedidos")
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:write")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"cliente":"Ana","direccion":"Calle 1","valor":10000}
                                """))
                .andExpect(status().isCreated());

        Long pedidoId = pedidos.findAll().getFirst().getId();
        mvc.perform(get("/pedidos/{id}", pedidoId)
                        .with(jwt().jwt(token -> token.subject("bruno").claim("scope", "pedidos:read"))))
                .andExpect(status().isNotFound());
        mvc.perform(get("/pedidos/{id}", pedidoId)
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:read"))))
                .andExpect(status().isOk());
        mvc.perform(get("/pedidos/asignados")
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:read"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void asignarConductorExigeTambienPedidosReadPorqueElTokenSeReenviaAConductores() throws Exception {
        Long pedidoId = crearPedido("ana");

        mvc.perform(put("/pedidos/{id}/conductor/1", pedidoId)
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:write"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void permiteAlConductorVerYActualizarSoloPedidosAsignados() throws Exception {
        Long pedidoId = crearPedido("ana");
        org.mockito.BDDMockito.given(conductores.buscar(1))
                .willReturn(new Conductor(1, "Carlos Ruiz", "ABC123"));

        mvc.perform(put("/pedidos/{id}/conductor/1", pedidoId)
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:read pedidos:write"))))
                .andExpect(status().isOk());
        mvc.perform(get("/pedidos/asignados")
                        .with(jwt().jwt(token -> token.subject("bruno")
                                .claim("scope", "pedidos:read")
                                .claim("conductor_id", "1"))))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers
                        .jsonPath("$[0].id").value(pedidoId.intValue()));
        mvc.perform(get("/pedidos/{id}", pedidoId)
                        .with(jwt().jwt(token -> token.subject("bruno")
                                .claim("scope", "pedidos:read")
                                .claim("conductor_id", "2"))))
                .andExpect(status().isNotFound());

        mvc.perform(patch("/pedidos/{id}/estado", pedidoId)
                        .with(jwt().jwt(token -> token.subject("bruno")
                                .claim("scope", "pedidos:write")
                                .claim("conductor_id", "1")))
                        .header("Idempotency-Key", "ruta-1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"estado":"EN_RUTA"}
                                """))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.estado").value("EN_RUTA"));
        mvc.perform(patch("/pedidos/{id}/estado", pedidoId)
                        .with(jwt().jwt(token -> token.subject("bruno")
                                .claim("scope", "pedidos:write")
                                .claim("conductor_id", "1")))
                        .header("Idempotency-Key", "ruta-1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"estado":"EN_RUTA"}
                                """))
                .andExpect(status().isOk());
        mvc.perform(patch("/pedidos/{id}/estado", pedidoId)
                        .with(jwt().jwt(token -> token.subject("bruno")
                                .claim("scope", "pedidos:write")
                                .claim("conductor_id", "1")))
                        .header("Idempotency-Key", "ruta-1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"estado":"INCIDENCIA"}
                                """))
                .andExpect(status().isConflict());
        mvc.perform(get("/pedidos/{id}/eventos", pedidoId)
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:read"))))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.length()").value(3));
        mvc.perform(get("/pedidos/{id}/eventos", pedidoId)
                        .with(jwt().jwt(token -> token.subject("bruno").claim("scope", "pedidos:read"))))
                .andExpect(status().isNotFound());
    }

    @Test
    void conductorAsignadoCargaEvidenciaUnaVezYRegistraOutbox() throws Exception {
        Long pedidoId = crearPedido("ana");
        org.mockito.BDDMockito.given(conductores.buscar(1))
                .willReturn(new Conductor(1, "Carlos Ruiz", "ABC123"));
        mvc.perform(put("/pedidos/{id}/conductor/1", pedidoId)
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:read pedidos:write"))))
                .andExpect(status().isOk());
        org.mockito.BDDMockito.given(s3.putObject(
                        org.mockito.ArgumentMatchers.any(PutObjectRequest.class),
                        org.mockito.ArgumentMatchers.any(RequestBody.class)))
                .willReturn(PutObjectResponse.builder().build());
        MockMultipartFile archivo = new MockMultipartFile(
                "file", "entrega.png", "image/png", PNG_HEADER);

        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart("/pedidos/{id}/evidencias", pedidoId)
                        .file(archivo)
                        .with(jwt().jwt(token -> token.subject("bruno")
                                .claim("scope", "pedidos:write")
                                .claim("conductor_id", "2")))
                        .header("Idempotency-Key", "evidencia-1"))
                .andExpect(status().isNotFound());
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart("/pedidos/{id}/evidencias", pedidoId)
                        .file(archivo)
                        .with(jwt().jwt(token -> token.subject("bruno")
                                .claim("scope", "pedidos:write")
                                .claim("conductor_id", "1")))
                        .header("Idempotency-Key", "evidencia-1"))
                .andExpect(status().isAccepted())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.estado").value("RECIBIDA"))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.objectKey").doesNotExist());
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart("/pedidos/{id}/evidencias", pedidoId)
                        .file(archivo)
                        .with(jwt().jwt(token -> token.subject("bruno")
                                .claim("scope", "pedidos:write")
                                .claim("conductor_id", "1")))
                        .header("Idempotency-Key", "evidencia-1"))
                .andExpect(status().isAccepted());

        org.mockito.Mockito.verify(s3, org.mockito.Mockito.times(1)).putObject(
                org.mockito.ArgumentMatchers.any(PutObjectRequest.class),
                org.mockito.ArgumentMatchers.any(RequestBody.class));
        org.assertj.core.api.Assertions.assertThat(evidencias.count()).isEqualTo(1);
        org.assertj.core.api.Assertions.assertThat(outbox.count()).isEqualTo(1);
    }

    @Test
    void rechazaReutilizarClaveConOtroArchivoYTiposNoPermitidos() throws Exception {
        Long pedidoId = crearPedido("ana");
        org.mockito.BDDMockito.given(s3.putObject(
                        org.mockito.ArgumentMatchers.any(PutObjectRequest.class),
                        org.mockito.ArgumentMatchers.any(RequestBody.class)))
                .willReturn(PutObjectResponse.builder().build());

        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart("/pedidos/{id}/evidencias", pedidoId)
                        .file(new MockMultipartFile("file", "ok.jpg", "image/jpeg", JPEG_HEADER))
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:write")))
                        .header("Idempotency-Key", "evidencia-2"))
                .andExpect(status().isAccepted());
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart("/pedidos/{id}/evidencias", pedidoId)
                        .file(new MockMultipartFile("file", "distinto.jpg", "image/jpeg",
                                new byte[] {(byte) 0xff, (byte) 0xd8, (byte) 0xff, 2}))
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:write")))
                        .header("Idempotency-Key", "evidencia-2"))
                .andExpect(status().isConflict());
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart("/pedidos/{id}/evidencias", pedidoId)
                        .file(new MockMultipartFile("file", "script.svg", "image/svg+xml", new byte[] {1}))
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:write")))
                        .header("Idempotency-Key", "evidencia-3"))
                .andExpect(status().isUnsupportedMediaType());
    }

    @Test
    void devuelve409AlReasignarY404SiConductorNoExiste() throws Exception {
        Long pedidoId = crearPedido("ana");
        org.mockito.BDDMockito.given(conductores.buscar(1))
                .willReturn(new Conductor(1, "Carlos Ruiz", "ABC123"));

        mvc.perform(put("/pedidos/{id}/conductor/1", pedidoId)
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:read pedidos:write"))))
                .andExpect(status().isOk());
        mvc.perform(put("/pedidos/{id}/conductor/1", pedidoId)
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:read pedidos:write"))))
                .andExpect(status().isConflict());

        Long segundoPedidoId = crearPedido("ana");
        org.mockito.BDDMockito.given(conductores.buscar(999))
                .willThrow(new RestClientResponseException(
                        "Not Found", HttpStatus.NOT_FOUND, "Not Found", null, null, null));
        mvc.perform(put("/pedidos/{id}/conductor/999", segundoPedidoId)
                        .with(jwt().jwt(token -> token.subject("ana").claim("scope", "pedidos:read pedidos:write"))))
                .andExpect(status().isNotFound());
    }

    private Long crearPedido(String propietario) throws Exception {
        mvc.perform(post("/pedidos")
                        .with(jwt().jwt(token -> token.subject(propietario).claim("scope", "pedidos:write")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"cliente":"Ana","direccion":"Calle 1","valor":10000}
                                """))
                .andExpect(status().isCreated());
        return pedidos.findAll().getFirst().getId();
    }
}
