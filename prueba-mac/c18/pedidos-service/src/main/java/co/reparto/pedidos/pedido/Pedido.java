package co.reparto.pedidos.pedido;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "pedidos")
public class Pedido {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String cliente;

    private String direccion;

    private int valor;

    @Enumerated(EnumType.STRING)
    private EstadoPedido estado;

    private Long conductorId;

    private String duenio;

    protected Pedido() {
    }

    public Pedido(String cliente, String direccion, int valor, String duenio) {
        this.duenio = duenio;
        this.cliente = cliente;
        this.direccion = direccion;
        this.valor = valor;
        this.estado = EstadoPedido.CREADO;
    }

    public Long getId() {
        return id;
    }

    public String getCliente() {
        return cliente;
    }

    public String getDireccion() {
        return direccion;
    }

    public int getValor() {
        return valor;
    }

    public EstadoPedido getEstado() {
        return estado;
    }

    public Long getConductorId() {
        return conductorId;
    }

    public void asignar(Long conductorId) {
        this.conductorId = conductorId;
        this.estado = EstadoPedido.ASIGNADO;
    }

    // Transiciones de la saga: cada una se guarda antes de dar el paso siguiente
    public void reservando(Long conductorId) {
        this.conductorId = conductorId;
        this.estado = EstadoPedido.PENDIENTE_CONDUCTOR;
    }

    public void pendienteDePago() {
        this.estado = EstadoPedido.PENDIENTE_PAGO;
    }

    public void confirmar() {
        this.estado = EstadoPedido.ASIGNADO;
    }

    public void sinConductor() {
        this.conductorId = null;
        this.estado = EstadoPedido.CREADO;
    }

    public void cancelar() {
        this.conductorId = null;
        this.estado = EstadoPedido.CANCELADO;
    }

    public void entregar() {
        // Protege invariante de negocio: solo un pedido ASIGNADO puede marcarse entregado
        if (estado != EstadoPedido.ASIGNADO) {
            throw new PedidoNoAsignadoException(id);
        }
        this.estado = EstadoPedido.ENTREGADO;
    }
}
