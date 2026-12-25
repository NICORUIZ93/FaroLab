package co.reparto.conductores.conductor;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// Contrato de alta validado en la entrada HTTP antes de registrar el conductor
public record CrearConductorRequest(
        @NotBlank(message = "el nombre es obligatorio") String nombre,
        @NotBlank(message = "la placa es obligatoria") @Size(max = 10) String placa) {
}
