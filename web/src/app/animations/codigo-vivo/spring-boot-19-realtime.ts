import { LiveCodeConfig } from './codigo-vivo-model';

export const SB18_RT_DONDE_ESTAMOS: LiveCodeConfig = {
  title: 'Tiempo real: por qué el polling satura reparto-api',
  steps: [
    {
      caption: 'Error típico: consultar GET /pedidos/7 cada segundo desde 2.000 clientes genera 2.000 consultas SQL por segundo aunque el pedido no haya cambiado.',
      files: [{
        name: 'polling-malo.ts',
        code: '// MAL: 2.000 navegadores pidiendo lo mismo cada 1.000 ms\nsetInterval(async () => {\n  const res = await fetch("/pedidos/7");\n  renderizar(await res.json());\n}, 1000);',
      }],
      active: 'polling-malo.ts',
      output: {
        cmd: 'Carga medida en reparto-api (2.000 clientes)',
        lines: [
          '✘ 2.000 peticiones HTTP/s -> 98 % devuelven exactamente el mismo estado',
          '✘ Pool de conexiones PostgreSQL saturado sin aportar valor real',
        ],
      },
    },
    {
      caption: 'Solución: agregar spring-boot-starter-websocket en build.gradle.kts para habilitar STOMP y combinarlo con SseEmitter nativo de Spring MVC.',
      files: [{
        name: 'build.gradle.kts',
        code: 'dependencies {\n    implementation("org.springframework.boot:spring-boot-starter-webmvc")\n    implementation("org.springframework.boot:spring-boot-starter-websocket")\n    implementation("org.springframework.boot:spring-boot-starter-jackson")\n    testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")\n}',
      }],
      active: 'build.gradle.kts',
      output: {
        cmd: './gradlew test',
        lines: [
          'SeguimientoSseTest > empujaEventoSseAlClienteConectado() PASSED',
          'TelemetriaWebSocketTest > publicaYRecibeUbicacionPorStompEnTiempoReal() PASSED',
          'BUILD SUCCESSFUL',
        ],
      },
    },
  ],
};

export const SB18_WEBSOCKETS: LiveCodeConfig = {
  title: 'WebSockets + STOMP: configurar el broker /ws-reparto',
  steps: [
    {
      caption: 'Error típico: abrir WebSocket crudo sin subprotocolo obliga a inventar tu propio formato de salas, suscripciones y heartbeats.',
      files: [{
        name: 'RawHandlerMalo.java',
        code: '// MAL: gestionar sesiones y salas a mano en un mapa global\nMap<String, WebSocketSession> sesiones = new ConcurrentHashMap<>();\n// Sin tópicos, sin heartbeats y sin enrutamiento declarativo',
      }],
      active: 'RawHandlerMalo.java',
      output: {
        cmd: 'Mantenimiento en producción',
        lines: ['✘ Cada nuevo tipo de evento exige reescribir el parser y el broadcast manual'],
      },
    },
    {
      caption: 'Solución: @EnableWebSocketMessageBroker enruta /app/** hacia controladores y /topic/** hacia suscriptores con orígenes explícitos.',
      files: [{
        name: 'WebSocketConfig.java',
        code: '@Configuration\n@EnableWebSocketMessageBroker\npublic class WebSocketConfig implements WebSocketMessageBrokerConfigurer {\n\n    @Override\n    public void configureMessageBroker(MessageBrokerRegistry registry) {\n        registry.enableSimpleBroker("/topic");\n        registry.setApplicationDestinationPrefixes("/app");\n    }\n\n    @Override\n    public void registerStompEndpoints(StompEndpointRegistry registry) {\n        registry.addEndpoint("/ws-reparto")\n                .setAllowedOriginPatterns("http://localhost:*");\n    }\n}',
      }],
      active: 'WebSocketConfig.java',
      output: {
        cmd: 'STOMP CONNECT ws://localhost:8080/ws-reparto',
        lines: [
          'CONNECTED',
          'version:1.2',
          'heart-beat:0,0',
        ],
      },
    },
  ],
};

export const SB18_RT_TELEMETRIA: LiveCodeConfig = {
  title: '@MessageMapping y @SendTo: telemetría GPS verificada con STOMP',
  steps: [
    {
      caption: 'Error típico: en Spring Boot 4.2 intentar importar MappingJackson2MessageConverter (de Boot 3) rompe la compilación de las pruebas STOMP.',
      files: [{
        name: 'TelemetriaWebSocketTest.java',
        code: '// MAL en Spring Boot 4.2 (Jackson 3): clase heredada de Boot 3\n// import org.springframework.messaging.converter.MappingJackson2MessageConverter;\n// cliente.setMessageConverter(new MappingJackson2MessageConverter());',
      }],
      active: 'TelemetriaWebSocketTest.java',
      output: {
        cmd: './gradlew compileTestJava',
        lines: ['✘ error: cannot find symbol / deprecated Jackson 2 converter'],
      },
    },
    {
      caption: 'Solución: @MessageMapping recibe en /app/pedidos/{id}/ubicacion, publica en /topic/pedidos/{id} y el test usa JacksonJsonMessageConverter.',
      files: [{
        name: 'TelemetriaController.java',
        code: '@Controller\npublic class TelemetriaController {\n\n    @MessageMapping("/pedidos/{id}/ubicacion")\n    @SendTo("/topic/pedidos/{id}")\n    public UbicacionEvento actualizarUbicacion(\n            @DestinationVariable Long id,\n            UbicacionDriver entrada) {\n        return new UbicacionEvento(\n                id, entrada.latitud(), entrada.longitud(),\n                entrada.conductor(), Instant.now());\n    }\n}',
      }],
      active: 'TelemetriaController.java',
      output: {
        cmd: './gradlew test --tests co.reparto.api.realtime.TelemetriaWebSocketTest',
        lines: [
          'TelemetriaWebSocketTest > publicaYRecibeUbicacionPorStompEnTiempoReal() PASSED',
          'BUILD SUCCESSFUL',
        ],
      },
    },
  ],
};

export const SB18_SSE: LiveCodeConfig = {
  title: 'Server-Sent Events (SSE): SseEmitter con publicación y limpieza',
  steps: [
    {
      caption: 'Error típico: guardar SseEmitter en un Set sin callbacks de limpieza ni manejo de IOException acumula conexiones muertas en memoria.',
      files: [{
        name: 'SseMaloController.java',
        code: '// MAL: si el cliente cierra la pestaña, el emitter queda colgado para siempre\n@GetMapping("/pedidos/{id}/stream")\npublic SseEmitter stream(@PathVariable Long id) {\n    SseEmitter em = new SseEmitter(0L);\n    activos.add(em);\n    return em;\n}',
      }],
      active: 'SseMaloController.java',
      output: {
        cmd: 'Al publicar evento tras cerrar 50 pestañas',
        lines: ['✘ IOException: Broken pipe en cada envío + fuga de memoria creciente'],
      },
    },
    {
      caption: 'Solución: SeguimientoSseService registra onCompletion, onTimeout y onError, y retira cualquier emitter que falle al escribir.',
      files: [{
        name: 'SeguimientoSseService.java',
        code: 'public SseEmitter suscribir(Long pedidoId) {\n    SseEmitter emitter = new SseEmitter(300_000L);\n    registrar(pedidoId, emitter);\n    return emitter;\n}\n// En registrar(): onCompletion(limpiar), onTimeout(limpiar), onError(ex -> limpiar.run())\n// En publicar(): emitter.send(SseEmitter.event().id(...).name("estado").data(evento));',
      }],
      active: 'SeguimientoSseService.java',
      output: {
        cmd: './gradlew test --tests co.reparto.api.realtime.SeguimientoSseTest',
        lines: [
          'SeguimientoSseTest > empujaEventoSseAlClienteConectado() PASSED',
          'SeguimientoSseTest > emitterMuertoSeLimpiaAlFallarElEnvio() PASSED',
          'BUILD SUCCESSFUL',
        ],
      },
    },
  ],
};

export const SB18_ELEGIR_RT: LiveCodeConfig = {
  title: 'Decisión consciente: cuándo usar REST, SSE o WebSocket',
  steps: [
    {
      caption: 'Error típico: abrir WebSockets solo para mostrar cambios de estado o streaming de texto obliga a mantener stateful sticky sessions sin necesidad.',
      files: [{
        name: 'matriz-decision.txt',
        code: 'REST HTTP   -> Comandos y consultas (crear pedido, cobrar, consultar catálogo)\nSSE         -> Solo servidor -> cliente (estado del pedido, alertas, tokens IA)\nWebSocket   -> Bidireccional frecuente (telemetría GPS en vivo, chat, pizarras)',
      }],
      active: 'matriz-decision.txt',
      output: {
        cmd: 'Regla de arquitectura',
        lines: [
          'Un solo sentido (servidor -> navegador) -> SSE sobre HTTP/2 con EventSource',
          'Dos sentidos frecuentes -> WebSocket + STOMP',
        ],
      },
    },
    {
      caption: 'Solución: EventSource reconecta automáticamente enviando Last-Event-ID tras cortes breves de red sin librerías externas.',
      files: [{
        name: 'cliente-sse.ts',
        code: 'const source = new EventSource("/pedidos/7/stream");\nsource.addEventListener("estado", (ev) => {\n  const evento = JSON.parse((ev as MessageEvent).data);\n  console.log("Estado en vivo:", evento.estado, evento.detalle);\n});',
      }],
      active: 'cliente-sse.ts',
      output: {
        cmd: 'curl -N http://localhost:8080/pedidos/7/stream',
        lines: [
          'id:7-1797172867120',
          'event:estado',
          'data:{"pedidoId":7,"estado":"EN_CAMINO","detalle":"Salió de bodega norte"}',
        ],
      },
    },
  ],
};

export const SB18_RT_ERROR_FUGAS: LiveCodeConfig = {
  title: 'El error más común: fugas de SseEmitter y CORS abierto en WebSockets',
  steps: [
    {
      caption: 'Error típico: dejar setAllowedOrigins("*") abre Cross-Site WebSocket Hijacking y omitir la limpieza en catch(IOException) filtra emitters muertos.',
      files: [{
        name: 'ErroresComunes.java',
        code: '// MAL 1: cualquier sitio externo puede abrir un WebSocket con cookies del usuario\nregistry.addEndpoint("/ws-reparto").setAllowedOrigins("*");\n\n// MAL 2: ignorar IOException deja emitters muertos en el Set para siempre\nemitter.send(evento); // si falla, nadie lo saca de suscriptores',
      }],
      active: 'ErroresComunes.java',
      output: {
        cmd: 'Síntomas en producción',
        lines: [
          '✘ Memoria heap creciendo cada hora por SseEmitter desconectados',
          '✘ Shutdown de Tomcat bloqueado 30 s esperando conexiones SSE colgadas',
        ],
      },
    },
    {
      caption: 'Solución: lista explícita en setAllowedOriginPatterns, limpieza en catch(IOException | IllegalStateException) y prueba unitaria de regresión.',
      files: [{
        name: 'SeguimientoSseTest.java',
        code: '@Test\nvoid emitterMuertoSeLimpiaAlFallarElEnvio() {\n    SseEmitter emitterRoto = new SseEmitter(1000L) {\n        @Override\n        public void send(SseEventBuilder b) throws IOException {\n            throw new IOException("Broken pipe");\n        }\n    };\n    sseService.registrar(99L, emitterRoto);\n    assertThat(sseService.publicar(99L, "ENTREGADO", "Firma")).isZero();\n    assertThat(sseService.suscriptoresActivos(99L)).isZero();\n}',
      }],
      active: 'SeguimientoSseTest.java',
      output: {
        cmd: './gradlew test --tests "*emitterMuertoSeLimpiaAlFallarElEnvio"',
        lines: [
          'SeguimientoSseTest > emitterMuertoSeLimpiaAlFallarElEnvio() PASSED',
          'BUILD SUCCESSFUL',
        ],
      },
    },
  ],
};
