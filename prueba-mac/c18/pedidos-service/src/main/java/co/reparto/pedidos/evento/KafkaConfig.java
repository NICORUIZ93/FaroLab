package co.reparto.pedidos.evento;

import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;

@Configuration
public class KafkaConfig {

    public static final String TOPICO_PEDIDOS = "pedidos";

    @Bean
    NewTopic pedidos() {
        // 3 particiones permiten paralelizar hasta 3 consumidores en el mismo grupo
        return TopicBuilder.name(TOPICO_PEDIDOS)
                .partitions(3)
                .replicas(1)
                .build();
    }
}
