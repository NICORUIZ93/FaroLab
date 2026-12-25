package co.reparto.pagos.pasarela;

/** No se sabe si cobró. */
public class PasarelaSinRespuestaException extends RuntimeException {

    public PasarelaSinRespuestaException(String motivo, Throwable causa) {
        super(motivo, causa);
    }
}
