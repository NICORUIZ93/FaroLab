import { LiveCodeConfig } from './codigo-vivo-model';

export const MS07_DONDE_ESTAMOS: LiveCodeConfig = {
  title: 'Seguridad Zero-Trust en reparto-ms: el punto de partida',
  steps: [
    {
      caption: 'Error típico: validar el token solo en gateway-service y dejar pedidos-service abierto en la red interna permite saltar la seguridad ante un SSRF.',
      files: [{
        name: 'arquitectura-blanda.txt',
        code: 'Cliente -> gateway-service (valida JWT) -> pedidos-service (SIN seguridad)\n# Cualquier contenedor comprometido llama directo a http://pedidos-service:8082',
      }],
      active: 'arquitectura-blanda.txt',
      output: {
        cmd: 'Acceso lateral dentro de Docker/Kubernetes',
        lines: ['✘ pedidos-service acepta peticiones sin firma porque asumió que solo llama el Gateway'],
      },
    },
    {
      caption: 'Solución: agregar spring-boot-starter-security-oauth2-resource-server en cada servicio de reparto-ms y probar 401/403/BOLA con JUnit.',
      files: [{
        name: 'pedidos-service/build.gradle.kts',
        code: 'dependencies {\n    implementation("org.springframework.boot:spring-boot-starter-webmvc")\n    implementation("org.springframework.boot:spring-boot-starter-restclient")\n    implementation("org.springframework.boot:spring-boot-starter-security-oauth2-resource-server")\n    testImplementation("org.springframework.boot:spring-boot-starter-security-oauth2-resource-server-test")\n}',
      }],
      active: 'pedidos-service/build.gradle.kts',
      output: {
        cmd: './gradlew test',
        lines: [
          'PedidosSecurityTest > sinTokenResponde401() PASSED',
          'PedidosSecurityTest > conScopeSoloLecturaResponde403AlCrear() PASSED',
          'PedidosSecurityTest > usuarioBNoPuedeLeerPedidoDeUsuarioA() PASSED',
          'TokenRelayInterceptorTest > propagaElBearerJwtEnLaLlamadaSaliente() PASSED',
          'BUILD SUCCESSFUL in 8s',
        ],
      },
    },
  ],
};

export const MS07_ZERO_TRUST: LiveCodeConfig = {
  title: 'OAuth2 Resource Server y JWKS: cada servicio verifica su propio JWT',
  steps: [
    {
      caption: 'Error típico: dejar rutas con permitAll() o no exigir scopes granulares permite que un token de lectura cree o modifique pedidos.',
      files: [{
        name: 'SeguridadIncompleta.java',
        code: '// MAL: solo valida que haya token, sin revisar si tiene permiso de escritura\n.authorizeHttpRequests(auth -> auth.anyRequest().authenticated())',
      }],
      active: 'SeguridadIncompleta.java',
      output: {
        cmd: 'POST /pedidos con scope=pedidos:read',
        lines: ['✘ HTTP/1.1 201 Created (un token de solo lectura pudo escribir en la base)'],
      },
    },
    {
      caption: 'Solución pieza 1: STATELESS + deny-by-default + scopes explícitos (SCOPE_pedidos:write y SCOPE_pedidos:read) en PedidosSecurityConfig.',
      files: [{
        name: 'PedidosSecurityConfig.java',
        code: '@Bean\nSecurityFilterChain filterChain(HttpSecurity http) throws Exception {\n    return http\n            .csrf(csrf -> csrf.disable())\n            .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))\n            .authorizeHttpRequests(auth -> auth\n                    .requestMatchers("/actuator/health/**").permitAll()\n                    .requestMatchers(HttpMethod.POST, "/pedidos").hasAuthority("SCOPE_pedidos:write")\n                    .requestMatchers(HttpMethod.GET, "/pedidos/**").hasAuthority("SCOPE_pedidos:read")\n                    .anyRequest().authenticated())\n            .oauth2ResourceServer(oauth2 -> oauth2.jwt(Customizer.withDefaults()))\n            .build();\n}',
      }],
      active: 'PedidosSecurityConfig.java',
      output: {
        cmd: './gradlew test --tests co.reparto.pedidos.PedidosSecurityTest',
        lines: [
          'PedidosSecurityTest > sinTokenResponde401() PASSED',
          'PedidosSecurityTest > conScopeSoloLecturaResponde403AlCrear() PASSED',
        ],
      },
    },
    {
      caption: 'Solución pieza 2: jwk-set-uri descarga y cachea la clave pública RS256 para verificar firmas localmente en microsegundos.',
      files: [{
        name: 'application.yml',
        code: 'spring:\n  security:\n    oauth2:\n      resourceserver:\n        jwt:\n          jwk-set-uri: http://localhost:8180/realms/reparto/protocol/openid-connect/certs',
      }],
      active: 'application.yml',
      output: {
        cmd: 'Verificación local de firma RS256',
        lines: ['OK: cero llamadas de red por petición hacia Keycloak mientras la clave está en caché'],
      },
    },
  ],
};

export const MS07_BOLA: LiveCodeConfig = {
  title: 'Control de propiedad BOLA: filtrar siempre por jwt.getSubject()',
  steps: [
    {
      caption: 'Error típico: validar el JWT pero buscar solo por ID permite que user-b lea pedidos privados de user-a (OWASP API1:2023 BOLA).',
      files: [{
        name: 'PedidoSeguroController.java',
        code: '// MAL: cualquier usuario con SCOPE_pedidos:read puede leer cualquier ID\n@GetMapping("/{id}")\npublic PedidoSeguro buscar(@PathVariable long id) {\n    return almacen.get(id);\n}',
      }],
      active: 'PedidoSeguroController.java',
      output: {
        cmd: 'GET /pedidos/101 (con JWT de sub=user-b)',
        lines: ['✘ HTTP/1.1 200 OK {"id":101,"clienteId":"user-a"} (fuga BOLA)'],
      },
    },
    {
      caption: 'Solución: estampar clienteId = jwt.getSubject() al crear y devolver 404 Not Found si el dueño no coincide.',
      files: [{
        name: 'PedidoSeguroController.java',
        code: '@GetMapping("/{id}")\npublic PedidoSeguro buscar(@PathVariable long id, @AuthenticationPrincipal Jwt jwt) {\n    PedidoSeguro pedido = almacen.get(id);\n    if (pedido == null || !pedido.clienteId().equals(jwt.getSubject())) {\n        throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Pedido no encontrado");\n    }\n    return pedido;\n}',
      }],
      active: 'PedidoSeguroController.java',
      output: {
        cmd: './gradlew test --tests "*usuarioBNoPuedeLeerPedidoDeUsuarioA"',
        lines: [
          'PedidosSecurityTest > usuarioBNoPuedeLeerPedidoDeUsuarioA() PASSED',
          'user-a -> 200 OK | user-b -> 404 Not Found',
        ],
      },
    },
  ],
};

export const MS07_TOKEN_RELAY: LiveCodeConfig = {
  title: 'Token Relay: propagar el Bearer JWT de pedidos-service a conductores-service',
  steps: [
    {
      caption: 'Error típico: llamar a conductores-service con un RestClient pelado pierde la cabecera Authorization y falla con 401 Unauthorized.',
      files: [{
        name: 'LlamadaSinRelay.java',
        code: '// MAL: conductores-service también exige JWT y rechazará esta llamada\nRestClient client = builder.baseUrl("http://localhost:8081").build();\nclient.get().uri("/conductores/1").retrieve().body(String.class);',
      }],
      active: 'LlamadaSinRelay.java',
      output: {
        cmd: 'GET http://conductores-service:8081/conductores/1',
        lines: ['✘ 401 Unauthorized: falta cabecera Authorization: Bearer ...'],
      },
    },
    {
      caption: 'Solución: registrar un ClientHttpRequestInterceptor que extrae el JwtAuthenticationToken del SecurityContextHolder y lo reenvía.',
      files: [{
        name: 'TokenRelayConfig.java',
        code: '@Bean\nClientHttpRequestInterceptor tokenRelayInterceptor() {\n    return (request, body, execution) -> {\n        Authentication auth = SecurityContextHolder.getContext().getAuthentication();\n        if (auth instanceof JwtAuthenticationToken jwtAuth) {\n            request.getHeaders().setBearerAuth(jwtAuth.getToken().getTokenValue());\n        }\n        return execution.execute(request, body);\n    };\n}',
      }],
      active: 'TokenRelayConfig.java',
      output: {
        cmd: './gradlew test --tests co.reparto.pedidos.TokenRelayInterceptorTest',
        lines: [
          'TokenRelayInterceptorTest > propagaElBearerJwtEnLaLlamadaSaliente() PASSED',
          'Authorization: Bearer eyJhbGciOiJSUzI1NiJ9... propagado',
        ],
      },
    },
  ],
};

export const MS07_MTLS: LiveCodeConfig = {
  title: 'mTLS entre servicios con SslBundles y recarga en caliente',
  steps: [
    {
      caption: 'Error típico: dejar HTTP plano entre pedidos-service y conductores-service expone tokens y datos a cualquier sniffing en red interna.',
      files: [{
        name: 'application-malo.yml',
        code: '# MAL: sin mTLS, cualquier contenedor en la red alcanza conductores-service\nserver:\n  port: 8081',
      }],
      active: 'application-malo.yml',
      output: {
        cmd: 'curl http://localhost:8081/conductores',
        lines: ['✘ Tráfico en texto claro y sin autenticar la identidad del microservicio cliente'],
      },
    },
    {
      caption: 'Solución: activar server.ssl.bundle con client-auth: need y reload-on-update: true para rotar certificados sin reiniciar.',
      files: [{
        name: 'conductores-service/src/main/resources/application-mtls.yml',
        code: 'server:\n  port: 8081\n  ssl:\n    bundle: interno-mtls\n    client-auth: need\nspring:\n  ssl:\n    bundle:\n      pem:\n        interno-mtls:\n          reload-on-update: true\n          keystore:\n            certificate: file:/app/certs/conductores.crt\n            private-key: file:/app/certs/conductores.key\n          truststore:\n            certificate: file:/app/certs/ca.crt',
      }],
      active: 'conductores-service/src/main/resources/application-mtls.yml',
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

export const MS07_ERROR_CABECERA_LLAVE: LiveCodeConfig = {
  title: 'El error más común: confiar en X-User-Id o permisos de llave en Docker',
  steps: [
    {
      caption: 'Error 1: confiar en una cabecera plana X-User-Id sin firma permite que cualquiera en la red suplante a admin.',
      files: [{
        name: 'PedidoInseguro.java',
        code: '// MAL: cualquiera con acceso a la red envía X-User-Id: admin\n@PostMapping("/pedidos")\npublic Pedido crear(@RequestHeader("X-User-Id") String userId) {\n    return service.crear(userId);\n}',
      }],
      active: 'PedidoInseguro.java',
      output: {
        cmd: 'curl -X POST -H "X-User-Id: admin" http://pedidos-service:8082/pedidos',
        lines: ['✘ 201 Created sin firma criptográfica — identidad falsificada'],
      },
    },
    {
      caption: 'Error 2 y solución: en contenedores Docker no-root, chmod 600 en la llave del servicio rompe el arranque; usa 644/640 para el servicio y deja ca.key en 600 fuera del contenedor.',
      files: [{
        name: 'permisos-certs.sh',
        code: '# ca.key NUNCA entra al contenedor (permiso estricto 600 en host/vault)\nchmod 600 certs/ca.key\n\n# Llave del servicio montada como secreto de solo lectura para usuario app\nchmod 644 certs/conductores.key certs/pedidos.key',
      }],
      active: 'permisos-certs.sh',
      output: {
        cmd: 'docker logs conductores-service',
        lines: [
          'Antes (600 root:root): FileNotFoundException: /app/certs/conductores.key (Permission denied)',
          'Después: Started ConductoresServiceApplication with SSL bundle interno-mtls',
        ],
      },
    },
  ],
};
