package co.reparto.notificaciones;

import java.util.Map;
import org.apache.kafka.clients.admin.NewTopic;
import org.apache.kafka.common.serialization.ByteArraySerializer;
import org.apache.kafka.common.serialization.StringSerializer;
import org.springframework.boot.kafka.autoconfigure.ConcurrentKafkaListenerContainerFactoryConfigurer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.ConcurrentKafkaListenerContainerFactory;
import org.springframework.kafka.config.TopicBuilder;
import org.springframework.kafka.core.ConsumerFactory;
import org.springframework.kafka.core.DefaultKafkaProducerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.core.ProducerFactory;
import org.springframework.kafka.listener.CommonContainerStoppingErrorHandler;
import org.springframework.kafka.listener.DeadLetterPublishingRecoverer;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.kafka.support.serializer.DelegatingByTypeSerializer;
import org.springframework.kafka.support.serializer.JacksonJsonSerializer;
import org.springframework.util.backoff.FixedBackOff;

@Configuration
public class KafkaErroresConfig {

    @Bean
    NewTopic pedidosDlt() {
        // Mismas particiones que "pedidos": cada mensaje cae en la partición de su origen
        return TopicBuilder.name("pedidos-dlt").partitions(3).replicas(1).build();
    }

    @Bean
    DefaultErrorHandler manejadorDeErrores(ProducerFactory<?, ?> base) {
        var json = new JacksonJsonSerializer<Object>();
        json.setAddTypeInfo(false); // se conserva el __TypeId__ original

        // byte[] si no se pudo leer; objeto si se leyó pero el código falló
        var valores = new DelegatingByTypeSerializer(
                Map.of(byte[].class, new ByteArraySerializer(), Object.class, json), true);
        var fabrica = new DefaultKafkaProducerFactory<String, Object>(
                base.getConfigurationProperties(), new StringSerializer(), valores);
        var recuperador = new DeadLetterPublishingRecoverer(new KafkaTemplate<>(fabrica));

        // 2 reintentos separados 1 s; después, al tópico de errores
        return new DefaultErrorHandler(recuperador, new FixedBackOff(1000L, 2));
    }

    @Bean
    ConcurrentKafkaListenerContainerFactory<Object, Object> fabricaReproceso(
            ConcurrentKafkaListenerContainerFactoryConfigurer ajustes, ConsumerFactory<Object, Object> consumidores) {
        var fabrica = new ConcurrentKafkaListenerContainerFactory<>();
        ajustes.configure(fabrica, consumidores);
        // Si vuelve a fallar, se detiene y el mensaje sigue en "pedidos-dlt"
        fabrica.setCommonErrorHandler(new CommonContainerStoppingErrorHandler());
        return fabrica;
    }
}
