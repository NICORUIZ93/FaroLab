package co.reparto.pedidos.conductor;

import co.reparto.pedidos.pago.PagosClient;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.service.registry.ImportHttpServices;

@Configuration
// Vuelve al proxy declarativo estándar: lb:// en application.yml resuelve el balanceo
@ImportHttpServices(group = "conductores", types = ConductoresClient.class)
@ImportHttpServices(group = "pagos", types = PagosClient.class)
public class ClientesHttpConfig {
}
