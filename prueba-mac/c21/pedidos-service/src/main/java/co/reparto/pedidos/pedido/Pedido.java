package co.reparto.pedidos.pedido;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import java.util.ArrayList;
import java.util.List;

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

    private int version;   // cuántos hechos le han pasado

    @Transient
    private final List<HechoPedido> pendientes = new ArrayList<>();   // aún sin guardar

    protected Pedido() {
    }

    public Pedido(String cliente, String direccion, int valor, String duenio) {
        ocurre(new HechoPedido.Creado(cliente, direccion, valor, duenio));
    }

    /** El estado actual es el resultado de aplicar toda la historia, en orden. */
    public static Pedido reconstruir(List<HechoPedido> historia) {
        Pedido pedido = new Pedido();
        historia.forEach(pedido::aplicar);
        return pedido;
    }

    private void ocurre(HechoPedido hecho) {
        aplicar(hecho);
        pendientes.add(hecho);
    }

    // El ÚNICO sitio donde cambia un pedido
    private void aplicar(HechoPedido hecho) {
        switch (hecho) {
            case HechoPedido.Creado h -> {
                datos(h.cliente(), h.direccion(), h.valor(), h.duenio());
                estado = EstadoPedido.CREADO;
            }
            case HechoPedido.Importado h -> {
                datos(h.cliente(), h.direccion(), h.valor(), h.duenio());
                estado = h.estado();
                conductorId = h.conductorId();
            }
            case HechoPedido.ConductorElegido h -> {
                conductorId = h.conductorId();
                estado = EstadoPedido.PENDIENTE_CONDUCTOR;
            }
            case HechoPedido.ConductorReservado h -> estado = EstadoPedido.PENDIENTE_PAGO;
            case HechoPedido.Asignado h -> {
                conductorId = h.conductorId();
                estado = EstadoPedido.ASIGNADO;
            }
            case HechoPedido.Confirmado h -> estado = EstadoPedido.ASIGNADO;
            case HechoPedido.SinConductor h -> {
                conductorId = null;
                estado = EstadoPedido.CREADO;
            }
            case HechoPedido.Cancelado h -> {
                conductorId = null;
                estado = EstadoPedido.CANCELADO;
            }
            case HechoPedido.Entregado h -> estado = EstadoPedido.ENTREGADO;
        }
        version++;
    }

    private void datos(String cliente, String direccion, int valor, String duenio) {
        this.cliente = cliente;
        this.direccion = direccion;
        this.valor = valor;
        this.duenio = duenio;
    }

    List<HechoPedido> pendientes() {
        return List.copyOf(pendientes);
    }

    void guardados() {
        pendientes.clear();
    }

    public int getVersion() {
        return version;
    }

    public String getDuenio() {
        return duenio;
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
        ocurre(new HechoPedido.Asignado(conductorId));
    }

    // Transiciones de la saga: cada una se guarda antes de dar el paso siguiente
    public void reservando(Long conductorId) {
        ocurre(new HechoPedido.ConductorElegido(conductorId));
    }

    public void pendienteDePago() {
        ocurre(new HechoPedido.ConductorReservado());
    }

    public void confirmar() {
        ocurre(new HechoPedido.Confirmado());
    }

    public void sinConductor() {
        ocurre(new HechoPedido.SinConductor());
    }

    public void cancelar() {
        ocurre(new HechoPedido.Cancelado());
    }

    public void entregar() {
        // Protege invariante de negocio: solo un pedido ASIGNADO puede marcarse entregado
        if (estado != EstadoPedido.ASIGNADO) {
            throw new PedidoNoAsignadoException(id);
        }
        ocurre(new HechoPedido.Entregado());
    }
}
