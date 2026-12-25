package co.reparto.pagos.pasarela;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

// Ejemplos copiados de lo que de verdad manda la pasarela. Sin Spring, sin red
class TraductorTest {

    private static String aviso(String estado, long centavos, String referencia) {
        return """
                {"data":{"id":"R-7","reference":"%s","amount_in_cents":%d,"status":"%s"}}"""
                .formatted(referencia, centavos, estado);
    }

    @Test
    void traduceCentavosYReferencia() {
        assertThat(Traductor.cargo(aviso("APPROVED", 1800000, "pedido-7")))
                .contains(new CargoConfirmado(7, 18000, "R-7"));
    }

    @Test
    void unRechazoNoEsUnCargo() {
        assertThat(Traductor.cargo(aviso("DECLINED", 1800000, "pedido-7"))).isEmpty();
    }

    @Test
    void unEstadoNuevoNoSeAdivina() {
        assertThatThrownBy(() -> Traductor.cargo(aviso("REVERSED", 1800000, "pedido-7")))
                .isInstanceOf(FormatoDePasarelaException.class);
    }

    @Test
    void elFormatoViejoFallaEnVezDeDevolverNulos() {
        assertThatThrownBy(() -> Traductor.cargo("{\"recibo\":\"R-7\"}"))
                .isInstanceOf(FormatoDePasarelaException.class);
    }

    @Test
    void noRedondeaCentavosSueltos() {
        assertThatThrownBy(() -> Traductor.cargo(aviso("APPROVED", 1800050, "pedido-7")))
                .isInstanceOf(FormatoDePasarelaException.class);
    }
}
