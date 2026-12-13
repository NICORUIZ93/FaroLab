import { LiveCodeConfig } from './codigo-vivo-model';

export const J11_HTTPCLIENT_TIMEOUTS: LiveCodeConfig = {
  title: 'Java 25 + HttpClient: instancia reutilizable y timeouts obligatorios',
  steps: [
    {
      caption: 'Error típico: crear un HttpClient sin connectTimeout ni timeout en HttpRequest permite que un endpoint colgado bloquee el hilo indefinidamente.',
      files: [{
        name: 'ClienteSinTimeout.java',
        code: '// ✘ Sin connectTimeout ni request.timeout(): si /api/lento no responde, se queda bloqueado\nHttpClient client = HttpClient.newHttpClient();\nHttpRequest req = HttpRequest.newBuilder(URI.create("http://127.0.0.1:18085/api/lento")).GET().build();',
      }],
      active: 'ClienteSinTimeout.java',
      output: {
        cmd: 'Contra endpoint lento (600 ms o colgado)',
        lines: ['✘ Espera bloqueante sin corte automático ni liberación temprana del hilo'],
      },
    },
    {
      caption: 'Solución: reutilizar un único HttpClient con connectTimeout y acotar cada HttpRequest con timeout(Duration.ofMillis(150)).',
      files: [{
        name: 'ClienteAuroraHttp.java',
        code: 'HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(2)).build();\nHttpRequest lentoReq = HttpRequest.newBuilder()\n        .uri(URI.create("http://127.0.0.1:18085/api/lento"))\n        .timeout(Duration.ofMillis(150)).GET().build();',
      }],
      active: 'ClienteAuroraHttp.java',
      output: {
        cmd: 'java ClienteAuroraHttp',
        lines: ['✔ Timeout controlado (150 ms): HttpTimeoutException'],
      },
    },
  ],
};

export const J11_HTTPCLIENT_JSON: LiveCodeConfig = {
  title: 'Java 25 + HttpClient: GET/POST JSON con cabeceras y validación de statusCode',
  steps: [
    {
      caption: 'Error típico: enviar POST JSON sin cabecera Content-Type o asumir que client.send() lanza excepción si el servidor responde 404/500.',
      files: [{
        name: 'PostSinValidar.java',
        code: '// ✘ HttpClient NO lanza excepción en HTTP 404/500: debes revisar statusCode()\nHttpResponse<String> res = client.send(postReq, BodyHandlers.ofString());\nparsearJson(res.body()); // intenta parsear HTML/error si dio 500',
      }],
      active: 'PostSinValidar.java',
      output: {
        cmd: 'Sin comprobar res.statusCode()',
        lines: ['✘ Error silencioso al asumir que toda respuesta HTTP es 200/201'],
      },
    },
    {
      caption: 'Solución: declarar Accept/Content-Type explícitos, usar BodyPublishers.ofString(...) y verificar statusCode() antes de procesar body().',
      files: [{
        name: 'ClienteAuroraHttp.java',
        code: 'HttpRequest postReq = HttpRequest.newBuilder()\n        .uri(URI.create("http://127.0.0.1:18085/api/pedidos"))\n        .timeout(Duration.ofSeconds(2))\n        .header("Content-Type", "application/json")\n        .POST(HttpRequest.BodyPublishers.ofString("{\\"sku\\":\\"CAF-001\\",\\"cantidad\\":2}"))\n        .build();\nHttpResponse<String> postRes = client.send(postReq, HttpResponse.BodyHandlers.ofString());',
      }],
      active: 'ClienteAuroraHttp.java',
      output: {
        cmd: 'java ClienteAuroraHttp',
        lines: [
          'GET /api/productos -> status=200, body={"sku":"CAF-001","precioCentavos":1490}',
          'POST /api/pedidos -> status=201, body={"estado":"CREADO","recibido":{"sku":"CAF-001","cantidad":2}}',
        ],
      },
    },
  ],
};

export const J11_HTTPCLIENT_PARALELO: LiveCodeConfig = {
  title: 'Java 25 + HttpClient: consultas paralelas con Virtual Threads',
  steps: [
    {
      caption: 'Error típico: lanzar 3 peticiones HTTP independientes en un bucle secuencial suma las tres latencias una tras otra.',
      files: [{
        name: 'ConsultasEnSerie.java',
        code: '// ✘ 3 peticiones de 200 ms en serie = 600 ms totales\nfor (int i = 0; i < 3; i++) { client.send(getReq, BodyHandlers.ofString()); }',
      }],
      active: 'ConsultasEnSerie.java',
      output: {
        cmd: 'Ejecución secuencial',
        lines: ['✘ Latencia acumulada T1 + T2 + T3'],
      },
    },
    {
      caption: 'Solución: reutilizar el mismo HttpClient seguro para hilos dentro de Executors.newVirtualThreadPerTaskExecutor().',
      files: [{
        name: 'ClienteAuroraHttp.java',
        code: 'try (var exec = Executors.newVirtualThreadPerTaskExecutor()) {\n    for (int i = 0; i < 3; i++) {\n        resultados.add(exec.submit(() -> client.send(getReq, HttpResponse.BodyHandlers.ofString()).statusCode()));\n    }\n}',
      }],
      active: 'ClienteAuroraHttp.java',
      output: {
        cmd: 'java ClienteAuroraHttp',
        lines: ['✔ 3 consultas paralelas Virtual Threads -> statuses=[200, 200, 200]'],
      },
    },
  ],
};

export const J11_HTTPSERVER_VIVO: LiveCodeConfig = {
  title: 'Java 25: servidor HttpServer en vivo verificado con HttpClient y curl',
  steps: [
    {
      caption: 'Error típico: cerrar el OutputStream sin llamar a sendResponseHeaders() o devolver la longitud en chars en vez de bytes UTF-8.',
      files: [{
        name: 'ServidorRoto.java',
        code: 'String json = "{\\"sku\\":\\"CAF-001\\"}";\n// ✘ Olvidó sendResponseHeaders(200, body.length) antes de escribir',
      }],
      active: 'ServidorRoto.java',
      output: {
        cmd: 'curl -sS -i http://127.0.0.1:18085/api/productos',
        lines: ['✘ curl: (52) Empty reply from server'],
      },
    },
    {
      caption: 'Solución: calcular bytes en StandardCharsets.UTF_8, enviar sendResponseHeaders(codigo, bytes.length) y verificar en vivo con curl.',
      files: [{
        name: 'ServidorAuroraHttp.java',
        code: 'byte[] body = "{\\"sku\\":\\"CAF-001\\",\\"precioCentavos\\":1490}".getBytes(StandardCharsets.UTF_8);\nex.getResponseHeaders().add("Content-Type", "application/json; charset=utf-8");\nex.sendResponseHeaders(200, body.length);\ntry (OutputStream os = ex.getResponseBody()) { os.write(body); }',
      }],
      active: 'ServidorAuroraHttp.java',
      output: {
        cmd: 'curl -sS -i http://127.0.0.1:18085/api/productos',
        lines: [
          'HTTP/1.1 200 OK',
          'Content-type: application/json; charset=utf-8',
          '{"sku":"CAF-001","precioCentavos":1490}',
        ],
      },
    },
  ],
};
