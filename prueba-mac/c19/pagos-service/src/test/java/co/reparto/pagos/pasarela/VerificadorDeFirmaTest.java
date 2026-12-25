package co.reparto.pagos.pasarela;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.HexFormat;
import org.junit.jupiter.api.Test;

class VerificadorDeFirmaTest {

    // Reloj quieto: la prueba no depende de cuándo se ejecute
    private final VerificadorDeFirma firma =
            new VerificadorDeFirma("secreto", Clock.fixed(Instant.ofEpochSecond(1000), ZoneOffset.UTC));
    private final String cuerpo = "{\"pedidoId\":7,\"valor\":18000,\"recibo\":\"R-1\"}";

    private String cabecera(long t, String texto) {
        return "t=" + t + ",v1=" + HexFormat.of().formatHex(firma.firmar(t + "." + texto));
    }

    @Test
    void aceptaLaFirmaBuena() {
        assertThat(firma.esValida(cabecera(1000, cuerpo), cuerpo)).isTrue();
    }

    @Test
    void rechazaUnCuerpoCambiado() {
        assertThat(firma.esValida(cabecera(1000, cuerpo), cuerpo.replace("18000", "1"))).isFalse();
    }

    @Test
    void rechazaUnAvisoViejo() {
        assertThat(firma.esValida(cabecera(100, cuerpo), cuerpo)).isFalse();
    }

    @Test
    void rechazaSiNoHayCabecera() {
        assertThat(firma.esValida(null, cuerpo)).isFalse();
    }
}
