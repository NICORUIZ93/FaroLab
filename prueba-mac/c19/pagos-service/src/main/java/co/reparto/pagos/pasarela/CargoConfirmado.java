package co.reparto.pagos.pasarela;

/** Un cargo aprobado, dicho con nuestras palabras: pedido, pesos y recibo. */
public record CargoConfirmado(long pedidoId, int valor, String recibo) {
}
