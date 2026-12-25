package co.reparto.conductores.conductor;

public record ConductorRespuesta(Long id, String nombre, String placa) {

    static ConductorRespuesta desde(Conductor conductor) {
        return new ConductorRespuesta(conductor.getId(), conductor.getNombre(), conductor.getPlaca());
    }
}
