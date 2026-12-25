package co.reparto.pagos.pasarela;

import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** El único sitio que sabe cómo escribe la pasarela. No llama a nadie: entra texto, sale nuestro modelo. */
final class Traductor {

    private static final Pattern REFERENCIA = Pattern.compile("pedido-(\\d{1,18})");
    private static final JsonMapper JSON = JsonMapper.shared();

    private Traductor() {
    }

    /** Vacío si el cargo existe pero no está aprobado. */
    static Optional<CargoConfirmado> cargo(String texto) {
        return traducir(datos(texto));
    }

    static List<CargoConfirmado> lista(String texto) {
        var datos = datos(texto);
        if (!datos.isArray()) {
            throw new FormatoDePasarelaException("«data» no es una lista");
        }
        return datos.valueStream().map(Traductor::traducir).flatMap(Optional::stream).toList();
    }

    private static JsonNode datos(String texto) {
        try {
            return JSON.readTree(texto).path("data");
        } catch (JacksonException error) {
            throw new FormatoDePasarelaException("no es JSON");
        }
    }

    private static Optional<CargoConfirmado> traducir(JsonNode cargo) {
        switch (cargo.path("status").asString("")) {
            case "APPROVED" -> {
            }
            case "PENDING", "DECLINED" -> {
                return Optional.empty();
            }
            default -> throw new FormatoDePasarelaException("estado desconocido: " + cargo.path("status"));
        }
        var referencia = REFERENCIA.matcher(cargo.path("reference").asString(""));
        if (!referencia.matches()) {
            throw new FormatoDePasarelaException("referencia que no es nuestra: " + cargo.path("reference"));
        }
        long centavos = cargo.path("amount_in_cents").asLong(0);
        if (centavos <= 0 || centavos % 100 != 0 || centavos / 100 > Integer.MAX_VALUE) {
            throw new FormatoDePasarelaException("valor no válido: " + cargo.path("amount_in_cents"));
        }
        String recibo = cargo.path("id").asString("");
        if (recibo.isBlank()) {
            throw new FormatoDePasarelaException("cargo sin id");
        }
        return Optional.of(new CargoConfirmado(Long.parseLong(referencia.group(1)), (int) (centavos / 100), recibo));
    }
}
