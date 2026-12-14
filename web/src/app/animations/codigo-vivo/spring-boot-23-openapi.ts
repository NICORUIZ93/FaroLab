import { LiveCodeConfig } from './codigo-vivo-model';

export const SB23_OPENAPI_ALTA: LiveCodeConfig = {
  title: 'Spring Boot 4 + OpenAPI: reemplazar springdoc 2.x obsoleto por 3.1.1',
  steps: [
    {
      caption: 'Error típico: añadir springdoc-openapi 2.x sobre Spring Boot 4 / Spring Framework 7 provoca errores de arranque o incompatibilidad binaria.',
      files: [{
        name: 'build.gradle.kts',
        code: '// ✘ La línea 2.x es exclusiva de Spring Boot 3.x\nimplementation("org.springdoc:springdoc-openapi-starter-webmvc-ui:2.8.0")',
      }],
      active: 'build.gradle.kts',
      output: {
        cmd: './gradlew bootRun',
        lines: ['✘ NoClassDefFoundError / BeanCreationException al iniciar Swagger UI en Spring Boot 4.2'],
      },
    },
    {
      caption: 'Solución: usar springdoc-openapi-starter-webmvc-ui:3.1.1 compatible con Spring Boot 4.2 y Java 25.',
      files: [{
        name: 'build.gradle.kts',
        code: '// ✔ Línea 3.x diseñada para Spring Boot 4 + Spring Framework 7\nimplementation("org.springdoc:springdoc-openapi-starter-webmvc-ui:3.1.1")',
      }],
      active: 'build.gradle.kts',
      output: {
        cmd: './gradlew bootJar && java -jar build/libs/reparto-corporativo-0.0.1-SNAPSHOT.jar',
        lines: [
          'Init duration for springdoc-openapi is: 88 ms',
          '✔ /v3/api-docs y /swagger-ui/index.html activos en :18090',
        ],
      },
    },
  ],
};

export const SB23_OPENAPI_SCHEMA: LiveCodeConfig = {
  title: 'Spring Boot 4 + OpenAPI: contrato vivo con @Tag, @Operation y @Schema',
  steps: [
    {
      caption: 'Error típico: exponer endpoints sin @Operation ni @Schema deja Swagger UI con nombres genéricos sin reglas ni ejemplos de negocio.',
      files: [{
        name: 'PedidoController.java',
        code: '// ✘ Sin descripción ni respuestas HTTP documentadas\n@PostMapping\npublic ResponseEntity<PedidoResponse> crear(@Valid @RequestBody CrearPedidoRequest req) { ... }',
      }],
      active: 'PedidoController.java',
      output: {
        cmd: 'GET /v3/api-docs',
        lines: ['✘ Solo muestra "200 OK" sin describir 201 Created, 400 ni ejemplos en centavos'],
      },
    },
    {
      caption: 'Solución: documentar @OpenAPIDefinition, @Tag, @Operation, @ApiResponses y @Schema en los records DTO.',
      files: [{
        name: 'PedidoController.java',
        code: '@Operation(summary = "Crear un pedido nuevo", security = @SecurityRequirement(name = "bearerAuth"))\n@ApiResponses({\n    @ApiResponse(responseCode = "201", description = "Pedido creado exitosamente"),\n    @ApiResponse(responseCode = "400", description = "Datos inválidos en la petición")\n})',
      }],
      active: 'PedidoController.java',
      output: {
        cmd: 'curl -sS http://127.0.0.1:18090/v3/api-docs',
        lines: [
          '{"openapi":"3.1.0","info":{"title":"API Corporativa Reparto","version":"1.0.0"},...}',
          '"tags":[{"name":"Pedidos","description":"Operaciones del ciclo de vida de pedidos"}]',
        ],
      },
    },
  ],
};

export const SB23_OPENAPI_JWT: LiveCodeConfig = {
  title: 'Spring Boot 4 + OpenAPI: Bearer JWT y cierre obligatorio en perfil prod',
  steps: [
    {
      caption: 'Error típico: dejar Swagger UI y /v3/api-docs abiertos en producción expone todo el mapa de endpoints internos a internet.',
      files: [{
        name: 'application.yml',
        code: '# ✘ Aviso real de SpringDoc al arrancar sin desactivarlo en prod:\n# SpringDoc /v3/api-docs endpoint is enabled by default.',
      }],
      active: 'application.yml',
      output: {
        cmd: 'Arranque con perfil prod sin proteger',
        lines: ['WARN: SpringDoc /swagger-ui.html endpoint is enabled by default.'],
      },
    },
    {
      caption: 'Solución: configurar @SecurityScheme("bearerAuth") para desarrollo y apagar api-docs y swagger-ui bajo on-profile: prod.',
      files: [{
        name: 'application.yml',
        code: '---\nspring:\n  config:\n    activate:\n      on-profile: prod\nspringdoc:\n  api-docs:\n    enabled: false\n  swagger-ui:\n    enabled: false',
      }],
      active: 'application.yml',
      output: {
        cmd: 'Perfil dev vs Perfil prod',
        lines: ['✔ En dev pruebas con botón Authorize JWT; en prod responde 404 ocultando el contrato'],
      },
    },
  ],
};

export const SB23_OPENAPI_VIVO: LiveCodeConfig = {
  title: 'Spring Boot 4 + OpenAPI: verificación en caliente de Swagger UI y POST JSON',
  steps: [
    {
      caption: 'Paso 1: consultar la interfaz HTML de Swagger UI y el JSON OpenAPI 3.1 generado al vuelo.',
      files: [{
        name: 'verificacion-swagger.sh',
        code: 'curl -sS -i http://127.0.0.1:18090/swagger-ui/index.html | head -n 4\ncurl -sS http://127.0.0.1:18090/v3/api-docs | head -c 140',
      }],
      active: 'verificacion-swagger.sh',
      output: {
        cmd: 'curl contra :18090',
        lines: [
          'HTTP/1.1 200 | Content-Type: text/html | Content-Length: 734',
          '{"openapi":"3.1.0","info":{"title":"API Corporativa Reparto",...}}',
        ],
      },
    },
    {
      caption: 'Paso 2: probar la creación real y la validación documentada (201 Created vs 400 Bad Request).',
      files: [{
        name: 'verificacion-api.sh',
        code: 'curl -sS -i -X POST http://127.0.0.1:18090/api/pedidos \\\n  -H "Content-Type: application/json" \\\n  -d \'{"cliente":"Ana Gómez","totalCentavos":18500}\'',
      }],
      active: 'verificacion-api.sh',
      output: {
        cmd: 'POST /api/pedidos',
        lines: [
          'HTTP/1.1 201',
          '{"id":1,"cliente":"Ana Gómez","totalCentavos":18500,"moneda":"COP","estado":"CREADO"}',
        ],
      },
    },
  ],
};

export const SB23_OPENAPI_ERRORES: LiveCodeConfig = {
  title: 'Spring Boot 4 + OpenAPI: olvidar SecurityFilterChain o exponer entidades JPA',
  steps: [
    {
      caption: 'Error típico: recibir 401/403 al abrir /swagger-ui/index.html con Spring Security activo o devolver directamente una @Entity JPA provocando ciclos JSON.',
      files: [{
        name: 'SecurityIncompleta.java',
        code: '// ✘ Sin permitAll() en estas rutas, Spring Security bloquea Swagger UI\n.anyRequest().authenticated()',
      }],
      active: 'SecurityIncompleta.java',
      output: {
        cmd: 'GET /v3/api-docs con seguridad activa',
        lines: ['✘ HTTP/1.1 401 Unauthorized (Swagger UI no logra cargar la especificación)'],
      },
    },
    {
      caption: 'Solución: permitir explícitamente /v3/api-docs/** y /swagger-ui/** solo en entornos no productivos y exponer siempre records DTO.',
      files: [{
        name: 'SecurityConfig.java',
        code: '// Permite Swagger solo fuera de prod; además expone PedidoResponse (record) nunca la @Entity\n.requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()',
      }],
      active: 'SecurityConfig.java',
      output: {
        cmd: 'Swagger UI con Security activo en dev',
        lines: ['✔ Carga /v3/api-docs (200) y adjunta Authorization: Bearer <JWT> desde Authorize'],
      },
    },
  ],
};
