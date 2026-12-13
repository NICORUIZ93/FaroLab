import { LiveCodeConfig } from './codigo-vivo-model';

export const SB18_WEBSOCKETS: LiveCodeConfig = {
  title: 'WebSockets + STOMP en Spring Boot: tracking en vivo sin polling',
  steps: [
    {
      caption: 'Error típico: hacer polling cada segundo con setInterval() satura el servidor con miles de peticiones vacías.',
      files: [{
        name: 'polling-malo.ts',
        code: '// MAL: 2.000 clientes preguntando cada 1s = 2.000 req/s innecesarias\nsetInterval(() => fetch("/api/pedidos/1/ubicacion"), 1000);',
      }],
      active: 'polling-malo.ts',
      output: {
        cmd: 'Impacto en servidor',
        lines: ['✘ 98 % de las respuestas devuelven exactamente la misma coordenada'],
      },
    },
    {
      caption: 'Solución: habilitar STOMP sobre WebSocket en Spring Boot y difundir coordenadas solo cuando el conductor se mueve.',
      files: [{
        name: 'WebSocketConfig.java',
        code: '@Configuration\n@EnableWebSocketMessageBroker\npublic class WebSocketConfig implements WebSocketMessageBrokerConfigurer {\n    @Override\n    public void configureMessageBroker(MessageBrokerRegistry reg) {\n        reg.enableSimpleBroker("/topic");\n        reg.setApplicationDestinationPrefixes("/app");\n    }\n    @Override\n    public void registerStompEndpoints(StompEndpointRegistry reg) {\n        reg.addEndpoint("/ws-reparto").setAllowedOriginPatterns("http://localhost:*");\n    }\n}',
      }],
      active: 'WebSocketConfig.java',
      output: {
        cmd: 'STOMP SUBSCRIBE /topic/pedidos/1',
        lines: [
          'CONNECTED heart-beat:10000,10000',
          'MESSAGE /topic/pedidos/1 -> {"lat":4.6512,"lng":-74.0598,"estado":"EN_RUTA"}',
        ],
      },
    },
  ],
};

export const SB18_SSE: LiveCodeConfig = {
  title: 'Server-Sent Events (SSE): streaming HTTP unidireccional con SseEmitter',
  steps: [
    {
      caption: 'Error típico: devolver un SseEmitter sin timeout ni limpieza de callbacks deja conexiones colgadas y fuga memoria.',
      files: [{
        name: 'SseMaloController.java',
        code: '// MAL: si el cliente cierra la pestaña, el emitter sigue en la lista\n@GetMapping("/eventos")\npublic SseEmitter stream() {\n    SseEmitter em = new SseEmitter(0L);\n    activos.add(em); // nunca se elimina\n    return em;\n}',
      }],
      active: 'SseMaloController.java',
      output: {
        cmd: 'Al enviar evento a cliente desconectado',
        lines: ['✘ AsyncRequestNotUsableException + lista activos crece sin límite'],
      },
    },
    {
      caption: 'Solución: usar MediaType.TEXT_EVENT_STREAM_VALUE y registrar onCompletion/onTimeout/onError para limpiar siempre.',
      files: [{
        name: 'EventosSseController.java',
        code: '@GetMapping(value = "/pedidos/{id}/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)\npublic SseEmitter seguirPedido(@PathVariable Long id) {\n    SseEmitter emitter = new SseEmitter(300_000L);\n    emitter.onCompletion(() -> suscriptores.remove(id, emitter));\n    emitter.onTimeout(() -> suscriptores.remove(id, emitter));\n    emitter.onError(ex -> suscriptores.remove(id, emitter));\n    suscriptores.registrar(id, emitter);\n    return emitter;\n}',
      }],
      active: 'EventosSseController.java',
      output: {
        cmd: 'curl -N http://localhost:8080/pedidos/1/stream',
        lines: [
          'Content-Type: text/event-stream',
          'event: estado',
          'data: {"pedidoId":1,"estado":"EN_RUTA"}',
        ],
      },
    },
  ],
};

export const SB18_ELEGIR_RT: LiveCodeConfig = {
  title: 'Decisión consciente: cuándo usar REST, SSE o WebSocket',
  steps: [
    {
      caption: 'Error típico: abrir WebSockets solo para mostrar una barra de progreso o streaming de respuestas de IA añade complejidad innecesaria.',
      files: [{
        name: 'matriz-decision.txt',
        code: 'REST HTTP   -> Petición/respuesta estándar (CRUD, pagos, pedidos)\nSSE         -> Servidor -> Cliente (notificaciones, progreso, tokens LLM)\nWebSocket   -> Bidireccional de baja latencia (chat, tracking colaborativo)',
      }],
      active: 'matriz-decision.txt',
      output: {
        cmd: 'Regla práctica',
        lines: [
          'Si solo el servidor empuja datos -> elige SSE (HTTP estándar + reconexión automática)',
          'Si ambos lados envían mensajes frecuentes -> elige WebSocket',
        ],
      },
    },
    {
      caption: 'Solución: SSE aprovecha HTTP/2, proxies corporativos y reconexión nativa (Last-Event-ID) sin protocolo extra.',
      files: [{
        name: 'cliente-sse.ts',
        code: 'const source = new EventSource("/pedidos/1/stream");\nsource.addEventListener("estado", (ev) => {\n  console.log("Actualización en vivo:", JSON.parse(ev.data));\n});',
      }],
      active: 'cliente-sse.ts',
      output: {
        cmd: 'Consola del navegador',
        lines: ['Actualización en vivo: { pedidoId: 1, estado: "ENTREGADO" }'],
      },
    },
  ],
};
