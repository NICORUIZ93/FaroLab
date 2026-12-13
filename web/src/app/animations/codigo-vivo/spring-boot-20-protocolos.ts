import { LiveCodeConfig } from './codigo-vivo-model';

export const SB19_GRPC: LiveCodeConfig = {
  title: 'gRPC y Protocol Buffers: contratos binarios estrictos sobre HTTP/2',
  steps: [
    {
      caption: 'Error típico: reutilizar un número de campo (tag = 2) en un .proto corrompe los mensajes de clientes antiguos en producción.',
      files: [{
        name: 'tarifa-malo.proto',
        code: 'message TarifaRequest {\n  string origen = 1;\n  // MAL: antes tag 2 era int32 pesoGramos; cambiarlo a string rompe la deserialización\n  string zona = 2;\n}',
      }],
      active: 'tarifa-malo.proto',
      output: {
        cmd: 'Deserialización Protobuf',
        lines: ['✘ InvalidProtocolBufferException: Wire type mismatch en campo #2'],
      },
    },
    {
      caption: 'Solución: definir el contrato en tarifa.proto con tags inmutables (reserved para campos retirados) y generar stubs con Gradle.',
      files: [{
        name: 'src/main/proto/tarifa.proto',
        code: 'syntax = "proto3";\npackage co.reparto.grpc;\n\nservice TarifaService {\n  rpc Calcular (TarifaRequest) returns (TarifaResponse);\n}\n\nmessage TarifaRequest {\n  string origen = 1;\n  string destino = 2;\n  int32 peso_gramos = 3;\n}\n\nmessage TarifaResponse {\n  int32 valor_centavos = 1;\n}',
      }],
      active: 'src/main/proto/tarifa.proto',
      output: {
        cmd: 'grpcurl -plaintext -d \'{"origen":"Norte","destino":"Centro","peso_gramos":1200}\' localhost:9090 co.reparto.grpc.TarifaService/Calcular',
        lines: ['{"valorCentavos": 14500}  (binario HTTP/2 en 1.8 ms)'],
      },
    },
  ],
};

export const SB19_SOAP: LiveCodeConfig = {
  title: 'SOAP y WSDL con Spring-WS: integraciones XML empresariales',
  steps: [
    {
      caption: 'Error típico: concatenar XML a mano con String.format() rompe el sobre SOAP ante caracteres especiales (&, <) y abre inyección XML.',
      files: [{
        name: 'SoapMalo.java',
        code: '// MAL: concatenar XML a mano es frágil e inseguro\nString xml = "<cliente>" + nombre + "</cliente>"; // si nombre = "A&B" falla',
      }],
      active: 'SoapMalo.java',
      output: {
        cmd: 'Parser XML en banco/entidad',
        lines: ['✘ SOAP-ENV:Client — SAXParseException: The entity name must immediately follow the &'],
      },
    },
    {
      caption: 'Solución: usar Spring-WS (@Endpoint + @PayloadRoot) con contrato XSD/WSDL y marshalling JAXB tipado.',
      files: [{
        name: 'GuiaSoapEndpoint.java',
        code: '@Endpoint\npublic class GuiaSoapEndpoint {\n    private static final String NS = "http://reparto.co/soap/guias";\n\n    @PayloadRoot(namespace = NS, localPart = "ConsultarGuiaRequest")\n    @ResponsePayload\n    public ConsultarGuiaResponse consultar(@RequestPayload ConsultarGuiaRequest req) {\n        return new ConsultarGuiaResponse(req.getNumeroGuia(), "EN_RUTA");\n    }\n}',
      }],
      active: 'GuiaSoapEndpoint.java',
      output: {
        cmd: 'curl -s http://localhost:8080/ws/guias.wsdl | head -n 2',
        lines: [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<wsdl:definitions targetNamespace="http://reparto.co/soap/guias">',
        ],
      },
    },
  ],
};

export const SB19_OLLAMA: LiveCodeConfig = {
  title: 'Integración con LLM / IA local (Ollama) usando RestClient + streaming',
  steps: [
    {
      caption: 'Error típico: llamar a un modelo LLM sin timeout ni validación del JSON devuelto bloquea hilos HTTP y rompe el parseo.',
      files: [{
        name: 'IaMalaService.java',
        code: '// MAL: sin timeout; si el modelo tarda 90s bloquea el servidor entero\nString resp = restClient.post().uri("/api/generate").body(req).retrieve().body(String.class);',
      }],
      active: 'IaMalaService.java',
      output: {
        cmd: 'Bajo carga concurrente',
        lines: ['✘ Pool de hilos agotado esperando inferencia sin límite de tiempo'],
      },
    },
    {
      caption: 'Solución: consumir Ollama local (http://localhost:11434) con RestClient configurado con timeout, format: "json" y fallback.',
      files: [{
        name: 'AsistenteDireccionService.java',
        code: 'public record OllamaReq(String model, String prompt, boolean stream, String format) {}\npublic record OllamaResp(String response) {}\n\npublic String normalizarDireccion(String texto) {\n    OllamaResp out = ollamaClient.post().uri("/api/generate")\n        .body(new OllamaReq("llama3.2", "Normaliza en JSON: " + texto, false, "json"))\n        .retrieve().body(OllamaResp.class);\n    return out.response();\n}',
      }],
      active: 'AsistenteDireccionService.java',
      output: {
        cmd: 'POST http://localhost:11434/api/generate (Ollama local · costo $0)',
        lines: ['{"via":"Calle 80","numero":"15-20","ciudad":"Bogotá","valido":true}'],
      },
    },
  ],
};
