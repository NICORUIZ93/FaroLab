import { LiveCodeConfig } from './codigo-vivo-model';

export const SB19_PROT_DONDE: LiveCodeConfig = {
  title: 'Protocolos empresariales e IA: el punto de partida en reparto-api',
  steps: [
    {
      caption: 'Error típico: forzar REST/JSON para todo — incluso tráfico binario de alto volumen, bancos con SOAP/WSDL o inferencia LLM sin timeouts.',
      files: [{
        name: 'matriz-protocolos.txt',
        code: 'Interno alta frecuencia (tarifas) -> gRPC / Protobuf sobre HTTP/2\nBancos / ERP / aseguradoras       -> SOAP / WSDL con Spring-WS (XSD/JAXB)\nModelos LLM locales ($0)          -> Ollama (:11434) vía RestClient + timeout',
      }],
      active: 'matriz-protocolos.txt',
      output: {
        cmd: 'Criterio de integración',
        lines: ['Cada protocolo resuelve un problema concreto sin contaminar el dominio'],
      },
    },
    {
      caption: 'Solución: aislar cada protocolo en su propio paquete (grpc, soap, ia) y verificar el cliente Ollama con JUnit 5 sin levantar el modelo.',
      files: [{
        name: 'build.gradle.kts',
        code: 'dependencies {\n    implementation("org.springframework.boot:spring-boot-starter-webmvc")\n    implementation("org.springframework.boot:spring-boot-starter-restclient")\n    implementation("org.springframework.boot:spring-boot-starter-jackson")\n    testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")\n}',
      }],
      active: 'build.gradle.kts',
      output: {
        cmd: './gradlew test',
        lines: [
          'AsistenteDireccionServiceTest > normalizaDireccionDesdeJsonEstructuradoDeOllama() PASSED',
          'AsistenteDireccionServiceTest > devuelveFallbackDeterministaCuandoOllamaNoEstaDisponible() PASSED',
          'BUILD SUCCESSFUL in 3s',
        ],
      },
    },
  ],
};

export const SB19_GRPC: LiveCodeConfig = {
  title: 'gRPC y Protocol Buffers: contratos binarios estrictos sobre HTTP/2',
  steps: [
    {
      caption: 'Error típico: reutilizar un número de campo (tag = 2) en un .proto corrompe los mensajes de clientes antiguos en producción.',
      files: [{
        name: 'tarifa-malo.proto',
        code: 'message TarifaRequest {\n  string origen = 1;\n  // MAL: antes tag 2 era int32 peso_gramos; cambiarlo a string rompe el cable\n  string zona = 2;\n}',
      }],
      active: 'tarifa-malo.proto',
      output: {
        cmd: 'Deserialización Protobuf',
        lines: ['✘ InvalidProtocolBufferException: Wire type mismatch en campo #2'],
      },
    },
    {
      caption: 'Solución: definir tarifa.proto con tags inmutables, reservar tags retirados (reserved) y generar stubs Java con Gradle.',
      files: [{
        name: 'src/main/proto/tarifa.proto',
        code: 'syntax = "proto3";\npackage co.reparto.grpc;\noption java_multiple_files = true;\n\nservice TarifaService {\n  rpc Calcular (TarifaRequest) returns (TarifaResponse);\n}\n\nmessage TarifaRequest {\n  string origen = 1;\n  string destino = 2;\n  int32 peso_gramos = 3;\n}\n\nmessage TarifaResponse {\n  int32 valor_centavos = 1;\n}',
      }],
      active: 'src/main/proto/tarifa.proto',
      output: {
        cmd: 'grpcurl -plaintext -d \'{"origen":"Norte","destino":"Centro","peso_gramos":1200}\' localhost:9090 co.reparto.grpc.TarifaService/Calcular',
        lines: ['{"valorCentavos": 14500}'],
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
        code: '// MAL: concatenar XML a mano falla con "A&B" y abre inyección XML\nString xml = "<cliente>" + nombre + "</cliente>";',
      }],
      active: 'SoapMalo.java',
      output: {
        cmd: 'Parser XML en banco/ERP',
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
          '<?xml version="1.0" encoding="UTF-8" standalone="no"?>',
          '<wsdl:definitions targetNamespace="http://reparto.co/soap/guias">',
        ],
      },
    },
  ],
};

export const SB19_OLLAMA: LiveCodeConfig = {
  title: 'Ollama local con RestClient: timeouts explícitos y salida JSON tipada',
  steps: [
    {
      caption: 'Error típico: llamar a un LLM sin readTimeout ni format: "json" bloquea hilos HTTP y devuelve prosa impredecible.',
      files: [{
        name: 'IaMalaService.java',
        code: '// MAL: sin timeout; si el modelo tarda 90s agota el pool de hilos de Tomcat\nString resp = restClient.post().uri("/api/generate").body(req).retrieve().body(String.class);',
      }],
      active: 'IaMalaService.java',
      output: {
        cmd: 'Bajo carga concurrente',
        lines: ['✘ Hilos HTTP bloqueados + texto libre imposible de parsear'],
      },
    },
    {
      caption: 'Solución: SimpleClientHttpRequestFactory con connectTimeout(2s) y readTimeout(8s), format: "json" y mapeo a DireccionNormalizada.',
      files: [{
        name: 'AsistenteDireccionService.java',
        code: 'SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();\nfactory.setConnectTimeout(Duration.ofSeconds(2));\nfactory.setReadTimeout(Duration.ofSeconds(8));\nthis.ollamaClient = builder.baseUrl(baseUrl).requestFactory(factory).build();\n// POST /api/generate con format="json" -> objectMapper.readValue(res.response(), DireccionNormalizada.class)',
      }],
      active: 'AsistenteDireccionService.java',
      output: {
        cmd: './gradlew test --tests "*normalizaDireccionDesdeJsonEstructuradoDeOllama"',
        lines: [
          'AsistenteDireccionServiceTest > normalizaDireccionDesdeJsonEstructuradoDeOllama() PASSED',
          '{"via":"Calle 80","numero":"15-20","ciudad":"Bogotá","valido":true}',
        ],
      },
    },
  ],
};

export const SB19_OLLAMA_FALLBACK: LiveCodeConfig = {
  title: 'Fallback determinista y pruebas unitarias sin depender de GPU/Ollama',
  steps: [
    {
      caption: 'Error típico: dejar que una caída de Ollama propague 500 Internal Server Error e impida crear pedidos en reparto-api.',
      files: [{
        name: 'SinFallback.java',
        code: '// MAL: si Ollama está apagado en CI o producción, el pedido completo falla\nreturn objectMapper.readValue(res.response(), DireccionNormalizada.class);',
      }],
      active: 'SinFallback.java',
      output: {
        cmd: 'Ollama apagado en CI',
        lines: ['✘ ResourceAccessException: Connection refused -> HTTP 500 al cliente'],
      },
    },
    {
      caption: 'Solución: capturar RestClientException | JacksonException (Jackson 3 en Boot 4.2) y devolver un fallback limpio probado con HttpServer.',
      files: [{
        name: 'AsistenteDireccionServiceTest.java',
        code: '@Test\nvoid devuelveFallbackDeterministaCuandoOllamaNoEstaDisponible() {\n    AsistenteDireccionService servicio = new AsistenteDireccionService(\n            RestClient.builder(), new ObjectMapper(), "http://127.0.0.1:1");\n    var resultado = servicio.normalizarDireccion("Carrera 7 # 72-10");\n    assertThat(resultado.valido()).isFalse();\n    assertThat(resultado.numero()).isEqualTo("SIN_NORMALIZAR");\n}',
      }],
      active: 'AsistenteDireccionServiceTest.java',
      output: {
        cmd: './gradlew test',
        lines: [
          'AsistenteDireccionServiceTest > devuelveFallbackDeterministaCuandoOllamaNoEstaDisponible() PASSED',
          'BUILD SUCCESSFUL in 3s',
        ],
      },
    },
  ],
};

export const SB19_PROT_ERRORES: LiveCodeConfig = {
  title: 'El error más común: romper tags .proto o acoplar el dominio a EJB/LLM',
  steps: [
    {
      caption: 'Error típico: cambiar el tipo de un tag existente en Protobuf o mezclar anotaciones JAXB/EJB dentro de las entidades JPA del dominio.',
      files: [{
        name: 'ContratoRoto.proto',
        code: '// MAL: antes tag 3 era int32 peso_gramos; cambiarlo a string rompe clientes\nmessage TarifaRequest {\n  string origen = 1;\n  string destino = 2;\n  string peso_gramos = 3;\n}',
      }],
      active: 'ContratoRoto.proto',
      output: {
        cmd: 'Compatibilidad hacia atrás',
        lines: ['✘ Wire type mismatch al deserializar tramas de clientes desplegados'],
      },
    },
    {
      caption: 'Solución: marcar el tag antiguo como reserved 3; agregar el campo nuevo en tag 4 y mantener adaptadores desacoplados.',
      files: [{
        name: 'ContratoSeguro.proto',
        code: 'message TarifaRequest {\n  reserved 3;\n  reserved "peso_gramos";\n  string origen = 1;\n  string destino = 2;\n  int64 peso_miligramos = 4;\n}',
      }],
      active: 'ContratoSeguro.proto',
      output: {
        cmd: 'Regla de evolución Protobuf',
        lines: ['OK: ningún cliente antiguo ni futuro reutilizará el tag #3'],
      },
    },
  ],
};
