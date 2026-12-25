package co.reparto.pagos.pasarela;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Clock;
import java.time.Duration;
import java.util.HexFormat;
import java.util.regex.Pattern;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** Comprueba la cabecera X-Firma: t=segundos,v1=HMAC-SHA256(t.cuerpo) */
@Component
public class VerificadorDeFirma {

    private static final Pattern FORMATO = Pattern.compile("t=(\\d{1,12}),v1=([0-9a-f]{64})");
    private static final Duration TOLERANCIA = Duration.ofMinutes(5);

    private final SecretKeySpec clave;
    private final Clock reloj;

    @Autowired
    public VerificadorDeFirma(@Value("${pasarela.secreto-avisos}") String secreto) {
        this(secreto, Clock.systemUTC());
    }

    VerificadorDeFirma(String secreto, Clock reloj) {
        this.clave = new SecretKeySpec(secreto.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        this.reloj = reloj;
    }

    public boolean esValida(String cabecera, String cuerpo) {
        var partes = FORMATO.matcher(cabecera == null ? "" : cabecera);
        if (!partes.matches()) {
            return false;
        }
        long edad = reloj.instant().getEpochSecond() - Long.parseLong(partes.group(1));
        if (Math.abs(edad) > TOLERANCIA.toSeconds()) {
            return false; // un aviso viejo, aunque su firma sea buena
        }
        byte[] esperada = firmar(partes.group(1) + "." + cuerpo);
        // isEqual tarda lo mismo acierte o no en el primer byte
        return MessageDigest.isEqual(esperada, HexFormat.of().parseHex(partes.group(2)));
    }

    byte[] firmar(String texto) {
        try {
            var mac = Mac.getInstance("HmacSHA256");
            mac.init(clave);
            return mac.doFinal(texto.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException error) {
            throw new IllegalStateException(error);
        }
    }
}
