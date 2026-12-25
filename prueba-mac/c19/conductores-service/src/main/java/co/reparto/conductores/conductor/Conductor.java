package co.reparto.conductores.conductor;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "conductores")
public class Conductor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nombre;

    private String placa;

    // Requerido por JPA para materializar filas de la tabla conductores
    protected Conductor() {
    }

    public Conductor(String nombre, String placa) {
        this.nombre = nombre;
        this.placa = placa;
    }

    public Long getId() {
        return id;
    }

    public String getNombre() {
        return nombre;
    }

    public String getPlaca() {
        return placa;
    }
}
