import { LiveCodeConfig } from './codigo-vivo-model';

export const MS07_ZERO_TRUST: LiveCodeConfig = {
  title: 'Zero-Trust: por qué no confiar en X-User-Id y validar JWT con JWKS',
  steps: [
    {
      caption: 'Error típico: confiar en una cabecera plana X-User-Id sin firma permite falsificar cualquier usuario en red interna.',
      files: [{
        name: 'PedidoController.java',
        code: '// MAL: cualquiera en red interna puede enviar X-User-Id: admin\n@PostMapping("/api/v1/pedidos")\npublic Pedido crear(@RequestHeader("X-User-Id") String userId) {\n    return service.crear(userId);\n}',
      }],
      active: 'PedidoController.java',
      output: {
        cmd: 'curl -X POST -H "X-User-Id: admin" http://pedidos:8082/api/v1/pedidos',
        lines: [
          '✘ HTTP/1.1 201 Created (sin token, identidad falsificada)',
          'Brecha crítica si existe SSRF o acceso lateral en el clúster',
        ],
      },
    },
    {
      caption: 'Solución pieza 1: cada microservicio activa oauth2ResourceServer(jwt) y exige scopes explícitos por ruta.',
      files: [{
        name: 'PedidosSecurityConfig.java',
        code: '@Bean\nSecurityFilterChain filterChain(HttpSecurity http) throws Exception {\n    return http\n        .csrf(csrf -> csrf.disable())\n        .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))\n        .authorizeHttpRequests(auth -> auth\n            .requestMatchers("/actuator/health/**").permitAll()\n            .requestMatchers(HttpMethod.POST, "/api/v1/pedidos").hasAuthority("SCOPE_pedidos:write")\n            .anyRequest().authenticated())\n        .oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()))\n        .build();\n}',
      }],
      active: 'PedidosSecurityConfig.java',
      output: {
        cmd: 'curl -i -X POST http://localhost:8082/api/v1/pedidos',
        lines: ['HTTP/1.1 401 Unauthorized', 'WWW-Authenticate: Bearer'],
      },
    },
    {
      caption: 'Solución pieza 2: la firma RS256 se verifica localmente en microsegundos usando la clave pública cacheada (JWKS).',
      files: [{
        name: 'application.yml',
        code: 'spring:\n  security:\n    oauth2:\n      resourceserver:\n        jwt:\n          jwk-set-uri: http://localhost:8180/realms/aurora/protocol/openid-connect/certs',
      }],
      active: 'application.yml',
      output: {
        cmd: 'curl -s -H "Authorization: Bearer $JWT_WRITE" -X POST http://localhost:8082/api/v1/pedidos',
        lines: ['HTTP/1.1 201 Created', '{"id":"ped-101","estado":"CREADO"}'],
      },
    },
  ],
};

export const MS07_BOLA: LiveCodeConfig = {
  title: 'Control BOLA y propagación de identidad en llamadas entre servicios',
  steps: [
    {
      caption: 'Error típico: validar el JWT pero olvidar comprobar que el pedido pertenece al sujeto (sub) expone datos de otros clientes.',
      files: [{
        name: 'PedidoController.java',
        code: '// MAL: cualquier usuario autenticado lee pedidos ajenos por ID\n@GetMapping("/api/v1/pedidos/{id}")\npublic PedidoRespuesta buscar(@PathVariable Long id) {\n    return repo.findById(id).map(PedidoRespuesta::desde).orElseThrow();\n}',
      }],
      active: 'PedidoController.java',
      output: {
        cmd: 'GET /api/v1/pedidos/99 (con token de usuario B)',
        lines: [
          '✘ HTTP/1.1 200 OK {"id":99,"cliente":"Ana (otro usuario)"}',
          'Vulnerabilidad OWASP API1:2023 (BOLA)',
        ],
      },
    },
    {
      caption: 'Solución pieza 1: filtrar siempre por (id, jwt.getSubject()) y devolver 404 para no revelar si el ID existe.',
      files: [{
        name: 'PedidoController.java',
        code: '@GetMapping("/api/v1/pedidos/{id}")\npublic PedidoRespuesta buscar(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {\n    return repo.findByIdAndClienteId(id, jwt.getSubject())\n        .map(PedidoRespuesta::desde)\n        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));\n}',
      }],
      active: 'PedidoController.java',
      output: {
        cmd: 'GET /api/v1/pedidos/99 (con token de usuario B)',
        lines: ['HTTP/1.1 404 Not Found', 'OK: propiedad verificada contra jwt.getSubject()'],
      },
    },
    {
      caption: 'Solución pieza 2: un interceptor en RestClient propaga el Bearer token hacia catalogo-service (Token Relay).',
      files: [{
        name: 'TokenRelayConfig.java',
        code: '@Bean\nRestClient catalogoClient(RestClient.Builder builder) {\n    return builder.baseUrl("http://localhost:8081")\n        .requestInterceptor((req, body, exec) -> {\n            var auth = SecurityContextHolder.getContext().getAuthentication();\n            if (auth instanceof JwtAuthenticationToken jwt) {\n                req.getHeaders().setBearerAuth(jwt.getToken().getTokenValue());\n            }\n            return exec.execute(req, body);\n        }).build();\n}',
      }],
      active: 'TokenRelayConfig.java',
      output: {
        cmd: 'Llamada propagada pedidos -> catalogo',
        lines: ['Authorization: Bearer eyJhbGciOiJSUzI1NiJ9... propagado sin exponer credenciales'],
      },
    },
  ],
};

export const MS07_MTLS: LiveCodeConfig = {
  title: 'mTLS con SslBundles y recarga en caliente sin reiniciar pods',
  steps: [
    {
      caption: 'Error típico: tráfico HTTP plano entre microservicios o certificados sin recarga obligan a reiniciar el servicio al rotar.',
      files: [{
        name: 'application-malo.yml',
        code: '# MAL: sin TLS mutuo, cualquier proceso en red llama a catalogo\nserver:\n  port: 8081',
      }],
      active: 'application-malo.yml',
      output: {
        cmd: 'curl http://localhost:8081/api/v1/productos',
        lines: ['✘ Acepta tráfico sin cifrar ni validar identidad del cliente'],
      },
    },
    {
      caption: 'Solución pieza 1: activar SslBundle con client-auth: need y reload-on-update: true en Spring Boot.',
      files: [{
        name: 'application.yml',
        code: 'server:\n  ssl:\n    bundle: interno-mtls\n    client-auth: need\nspring:\n  ssl:\n    bundle:\n      pem:\n        interno-mtls:\n          reload-on-update: true\n          keystore:\n            certificate: file:/app/certs/servicio.crt\n            private-key: file:/app/certs/servicio.key\n          truststore:\n            certificate: file:/app/certs/ca.crt',
      }],
      active: 'application.yml',
      output: {
        cmd: 'curl --cacert certs/ca.crt --cert certs/pedidos.crt --key certs/pedidos.key https://localhost:8081/actuator/health',
        lines: [
          'HTTP/2 200 OK {"status":"UP"}',
          'Sin --cert/--key -> SSL alert: certificate_required',
        ],
      },
    },
  ],
};
