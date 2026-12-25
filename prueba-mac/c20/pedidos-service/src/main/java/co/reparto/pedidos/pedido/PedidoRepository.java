package co.reparto.pedidos.pedido;

import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

// Puerto de persistencia respaldado por PostgreSQL propio del servicio
public interface PedidoRepository extends JpaRepository<Pedido, Long> {

    // El dueño va dentro de la consulta: un pedido ajeno sencillamente no aparece
    Optional<Pedido> findByIdAndDuenio(Long id, String duenio);

    List<Pedido> findByDuenio(String duenio, Pageable pagina);
}
