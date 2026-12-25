package co.reparto.pedidos.pedido;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

// Reglas de entrada validadas en la frontera HTTP antes de tocar negocio
public record CrearPedidoRequest(
        @NotBlank(message = "el cliente es obligatorio") String cliente,
        @NotBlank(message = "la dirección es obligatoria") String direccion,
        @Positive(message = "el valor debe ser mayor que cero") int valor) {
}
