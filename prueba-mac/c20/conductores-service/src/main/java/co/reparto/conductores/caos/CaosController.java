package co.reparto.conductores.caos;

import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Profile("caos")
public class CaosController {

    private final CaosFilter caos;

    public CaosController(CaosFilter caos) {
        this.caos = caos;
    }

    public record Modo(String modo, int valor) {
    }

    /** modo=normal | lento (valor = milisegundos) | falla (valor = cuántas peticiones fallan; 0 = todas). */
    @PostMapping("/caos")
    public Modo cambiar(@RequestParam String modo, @RequestParam(defaultValue = "0") int valor) {
        caos.cambiar(modo, valor);
        return new Modo(caos.modo(), caos.valor());
    }
}
