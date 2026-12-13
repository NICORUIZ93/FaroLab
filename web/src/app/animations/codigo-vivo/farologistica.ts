import { LiveCodeConfig } from './codigo-vivo-model';

export const FL00_ARRANQUE: LiveCodeConfig = {
  title: 'FaroLogística 360: de cero al workspace multi-módulo',
  steps: [
    {
      caption: 'Comprobamos las 5 herramientas base antes de escribir una sola línea.',
      files: [{
        name: 'Terminal',
        code: '$ java --version\n$ node -v && docker compose version\n$ flutter --version | head -n 1\n$ aws --version',
      }],
      active: 'Terminal',
      output: {
        cmd: 'verificación del entorno',
        lines: [
          'openjdk 25.0.5.1 2026-10-20',
          'v22.24.0 | Docker Compose version v5.8.1',
          'Flutter 3.50.1 • channel stable • Dart 3.14.0',
          'aws-cli/2.43.7 Python/3.13',
        ],
      },
    },
    {
      caption: 'Creamos el esqueleto multi-módulo en settings.gradle para compilar ambos microservicios juntos.',
      files: [{
        name: 'settings.gradle',
        code: 'rootProject.name = "farologistica-360"\n\ninclude("conductores-service")\ninclude("pedidos-service")',
      }],
      active: 'settings.gradle',
      output: {
        cmd: 'ls -1 projects/farologistica-360',
        lines: [
          'conductores-service/',
          'pedidos-service/',
          'mobile/',
          'keycloak/',
          'scripts/',
          'docker-compose.yml',
        ],
      },
    },
    {
      caption: 'Separamos cada capa en su puerto local para evitar colisiones y aislar responsabilidades.',
      files: [{
        name: 'puertos-locales.txt',
        code: 'Portal Angular      -> http://localhost:4300\npedidos-service     -> http://localhost:8081\nconductores-service -> https://localhost:8082 (mTLS)\nKeycloak OIDC       -> http://localhost:8180\nFloci (S3 + SQS)    -> http://localhost:4566',
      }],
      active: 'puertos-locales.txt',
      output: {
        cmd: 'Arquitectura lista',
        lines: ['[OK] 5 servicios locales definidos con costo $0 en Docker.'],
      },
    },
  ],
};

export const FL01_DOMINIO_API: LiveCodeConfig = {
  title: 'Dominio y API: de la entidad JPA al contrato seguro',
  steps: [
    {
      caption: 'La entidad Pedido protege sus transiciones de estado: no permite reasignar si ya tiene conductor.',
      files: [{
        name: 'Pedido.java',
        code: 'public void asignarConductor(Long conductorId, String nombre) {\n    if (this.conductorId != null) {\n        throw new IllegalStateException("El pedido ya tiene conductor");\n    }\n    this.conductorId = conductorId;\n    this.conductor = nombre;\n    this.estado = EstadoPedido.ASIGNADO;\n}',
      }],
      active: 'Pedido.java',
      output: {
        cmd: 'Regla de dominio protegida',
        lines: ['CREADO -> ASIGNADO -> EN_RUTA -> ENTREGADO (sin saltos inválidos)'],
      },
    },
    {
      caption: 'PedidoRespuesta expone solo 7 campos públicos y oculta clienteId y objectKey internos.',
      files: [{
        name: 'PedidoRespuesta.java',
        code: 'public record PedidoRespuesta(\n    Long id, String cliente, String direccion,\n    BigDecimal valor, EstadoPedido estado,\n    Long conductorId, String conductor\n) {}',
      }],
      active: 'PedidoRespuesta.java',
      output: {
        cmd: 'HTTP/1.1 200 OK',
        lines: ['{"id":1,"cliente":"Ana","estado":"ASIGNADO","conductorId":1,"conductor":"Carlos Ruiz"}'],
      },
    },
    {
      caption: 'PedidoExceptionHandler traduce excepciones a ProblemDetail RFC 9457 (404, 409, 415).',
      files: [{
        name: 'PedidoExceptionHandler.java',
        code: '@ExceptionHandler(IllegalStateException.class)\nProblemDetail conflicto(IllegalStateException ex) {\n    return ProblemDetail.forStatusAndDetail(\n        HttpStatus.CONFLICT, ex.getMessage());\n}',
      }],
      active: 'PedidoExceptionHandler.java',
      output: {
        cmd: './gradlew :pedidos-service:test',
        lines: [
          'PedidoAccessTest > devuelve409AlReasignarY404SiConductorNoExiste() PASSED',
          'PedidoAccessTest > rechazaReutilizarClaveConOtroArchivoYTiposNoPermitidos() PASSED',
          '6 tests, 0 failures — 100% successful',
        ],
      },
    },
  ],
};

export const FL02_MTLS_KEYCLOAK: LiveCodeConfig = {
  title: 'Seguridad real: JWT con Keycloak y mTLS entre microservicios',
  steps: [
    {
      caption: 'generate-certs.sh crea una CA local y firma un certificado único para cada microservicio.',
      files: [{
        name: 'generate-certs.sh',
        code: 'openssl req -x509 -newkey rsa:2048 -nodes \\\n  -keyout certs/ca.key -out certs/ca.crt -days 30\nchmod 600 certs/ca.key\nchmod 644 certs/conductores.key certs/pedidos.key',
      }],
      active: 'generate-certs.sh',
      output: {
        cmd: './scripts/generate-certs.sh',
        lines: [
          'certs/ca.crt + certs/ca.key (600)',
          'certs/conductores.crt + certs/conductores.key (644)',
          'certs/pedidos.crt + certs/pedidos.key (644)',
        ],
      },
    },
    {
      caption: 'SecurityConfig exige JWT válido de Keycloak y verifica scopes específicos por endpoint.',
      files: [{
        name: 'SecurityConfig.java',
        code: '.requestMatchers(HttpMethod.GET, "/pedidos/**")\n    .hasAuthority("SCOPE_pedidos:read")\n.requestMatchers(HttpMethod.POST, "/pedidos")\n    .hasAuthority("SCOPE_pedidos:write")',
      }],
      active: 'SecurityConfig.java',
      output: {
        cmd: 'curl -i http://localhost:8081/pedidos',
        lines: ['HTTP/1.1 401 Unauthorized', 'OK: GET /pedidos sin JWT -> 401'],
      },
    },
    {
      caption: 'Sin certificado cliente válido, conductores-service corta la conexión TLS antes de HTTP.',
      files: [{
        name: 'application.yml',
        code: 'server:\n  ssl:\n    bundle: conductores-mtls\n    client-auth: need',
      }],
      active: 'application.yml',
      output: {
        cmd: 'bash scripts/verify-live.sh',
        lines: [
          'OK: conductores-service rechaza conexiones sin certificado cliente',
          'OK: PUT /pedidos/1/conductor/1 via mTLS -> 200 OK',
        ],
      },
    },
  ],
};

export const FL03_PORTAL_ANGULAR: LiveCodeConfig = {
  title: 'Portal Angular: PKCE en memoria, interceptor e idempotencia',
  steps: [
    {
      caption: 'AuthService guarda el access_token únicamente en un signal en memoria (nunca en localStorage).',
      files: [{
        name: 'auth.service.ts',
        code: 'private readonly accessToken = signal<string | null>(null);\n\nasync iniciarSesion(): Promise<void> {\n  const { verifier, challenge } = await crearPkce();\n  sessionStorage.setItem("pkce_verifier", verifier);\n  window.location.assign(urlAutorizacionKeycloak(challenge));\n}',
      }],
      active: 'auth.service.ts',
      preview: '<div style="font-family:sans-serif;padding:12px"><div style="font-weight:700;font-size:15px;margin-bottom:6px">FaroLogística 360 · Portal operativo</div><p style="font-size:13px;color:#475569;margin-bottom:10px">Sesión protegida con OAuth 2.0 + PKCE</p><button>Iniciar sesión con Keycloak</button></div>',
    },
    {
      caption: 'authInterceptor adjunta Authorization: Bearer solo a las peticiones hacia nuestra API.',
      files: [{
        name: 'auth.interceptor.ts',
        code: 'export const authInterceptor: HttpInterceptorFn = (req, next) => {\n  const token = inject(AuthService).token();\n  if (!token || !req.url.startsWith("/api")) return next(req);\n  return next(req.clone({\n    setHeaders: { Authorization: `Bearer ${token}` }\n  }));\n};',
      }],
      active: 'auth.interceptor.ts',
      output: {
        cmd: 'POST /api/pedidos (con Bearer + Idempotency-Key)',
        lines: ['HTTP/1.1 201 Created', '{"id":1,"cliente":"Ana Gómez","estado":"CREADO","valor":18500}'],
      },
    },
    {
      caption: 'El operador asigna un conductor y el panel actualiza el estado en vivo sin recargar la página.',
      files: [{
        name: 'pedidos.component.ts',
        code: 'asignar(pedidoId: number, conductorId: number): void {\n  this.api.asignarConductor(pedidoId, conductorId).subscribe(act => {\n    this.pedidos.update(lista =>\n      lista.map(p => (p.id === act.id ? act : p))\n    );\n  });\n}',
      }],
      active: 'pedidos.component.ts',
      preview: '<div style="font-family:sans-serif;padding:12px"><div style="display:flex;justify-content:space-between;align-items:center;border:1px solid #cbd5e1;border-radius:8px;padding:10px"><div><strong>Pedido #1 · Ana Gómez</strong><div style="font-size:12px;color:#475569">Conductor: Carlos Ruiz</div></div><span style="background:#dcfce7;color:#166534;padding:3px 8px;border-radius:999px;font-size:12px;font-weight:600">EN_RUTA</span></div></div>',
    },
  ],
};

export const FL04_FLUTTER_OFFLINE: LiveCodeConfig = {
  title: 'App Flutter: cola offline cifrada con AES-GCM y sincronización segura',
  steps: [
    {
      caption: 'Sin señal en la calle, OfflineStore cifra el cambio de estado con AES-GCM-256 antes de guardarlo.',
      files: [{
        name: 'offline_store.dart',
        code: 'Future<void> enqueue(PendingAction action) async {\n  final list = await loadQueue();\n  list.add(action);\n  final encrypted = await _encryptAesGcm(jsonEncode(list));\n  await _file.writeAsBytes(encrypted, flush: true);\n}',
      }],
      active: 'offline_store.dart',
      output: {
        cmd: 'Estado en disco (sin red)',
        lines: [
          'Acción encolada: PATCH /pedidos/1/estado -> ENTREGADO',
          'Idempotency-Key: a94f2c10-8b2d-4c11-9f31',
          'Archivo local cifrado: offline_queue.enc (AES-256-GCM)',
        ],
      },
    },
    {
      caption: 'Al recuperar red, _synchronize() envía cada acción con su misma Idempotency-Key y la borra solo si responde 2xx.',
      files: [{
        name: 'driver_home_page.dart',
        code: 'for (final action in pending) {\n  final ok = await widget.api.sendAction(action);\n  if (ok) {\n    await widget.store.removeByKey(action.idempotencyKey);\n  } else {\n    break; // reintenta luego sin perder el orden\n  }\n}',
      }],
      active: 'driver_home_page.dart',
      output: {
        cmd: 'flutter test',
        lines: [
          '00:02 +5: All tests passed!',
          'OK: reintento offline sincronizado sin duplicar cambios',
        ],
      },
    },
  ],
};

export const FL05_FLOCI_OUTBOX: LiveCodeConfig = {
  title: 'Evidencias en Floci: firma mágica, Outbox y Worker SQS',
  steps: [
    {
      caption: 'EvidenciaService valida los bytes reales del archivo (PNG/JPEG) y rechaza archivos disfrazados con 415.',
      files: [{
        name: 'EvidenciaService.java',
        code: 'private String validarTipoReal(byte[] bytes) {\n    if (esPng(bytes)) return "image/png";\n    if (esJpeg(bytes)) return "image/jpeg";\n    throw new ResponseStatusException(\n        HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Solo PNG o JPEG");\n}',
      }],
      active: 'EvidenciaService.java',
      output: {
        cmd: 'Validación binaria',
        lines: ['SVG disfrazado de PNG -> HTTP 415 Unsupported Media Type', 'PNG válido (89 50 4E 47) -> aceptado'],
      },
    },
    {
      caption: 'Sube el binario a Floci S3 y registra evidencia + evento Outbox en la misma transacción PostgreSQL.',
      files: [{
        name: 'EvidenciaService.java',
        code: 's3.putObject(PutObjectRequest.builder()\n    .bucket(bucket).key(objectKey).build(),\n    RequestBody.fromBytes(bytes));\n\nEvidenciaPedido guardada = evidencias.save(nueva);\noutbox.save(EventoOutbox.pendiente(guardada.getId()));',
      }],
      active: 'EvidenciaService.java',
      output: {
        cmd: 'POST /pedidos/1/evidencias (Idempotency-Key)',
        lines: ['HTTP/1.1 202 Accepted', '{"id":1,"estado":"RECIBIDA"}'],
      },
    },
    {
      caption: 'WorkerEvidencia lee SQS, confirma el objeto con s3.headObject() y marca PROCESADA en PostgreSQL.',
      files: [{
        name: 'ProcesadorEvidencia.java',
        code: 'if (evidencia.getEstado() == EstadoEvidencia.PROCESADA) return;\ns3.headObject(HeadObjectRequest.builder()\n    .bucket(bucket).key(evidencia.getObjectKey()).build());\nevidencia.marcarProcesada();',
      }],
      active: 'ProcesadorEvidencia.java',
      output: {
        cmd: 'bash scripts/verify-cloud-local.sh',
        lines: [
          'OK: evidencia aceptada por la API -> 1',
          'OK: reintento con la misma clave no duplicó la evidencia',
          'OK: objeto S3 existe y worker marcó evidencia PROCESADA',
        ],
      },
    },
  ],
};

export const FL06_PRUEBAS_CI: LiveCodeConfig = {
  title: 'Pruebas y CI: de PedidoAccessTest a los 4 jobs verdes en GitHub Actions',
  steps: [
    {
      caption: 'PedidoAccessTest verifica 401, 403, 404, 409, 415, idempotencia y Outbox en menos de 3 segundos.',
      files: [{
        name: 'PedidoAccessTest.java',
        code: '@Test\nvoid requiereUnJwtParaLeerPedidos() throws Exception {\n    mockMvc.perform(get("/pedidos"))\n        .andExpect(status().isUnauthorized());\n}',
      }],
      active: 'PedidoAccessTest.java',
      output: {
        cmd: './gradlew test',
        lines: [
          '> Task :conductores-service:test',
          '> Task :pedidos-service:test',
          'BUILD SUCCESSFUL in 8s (6/6 tests PASSED)',
        ],
      },
    },
    {
      caption: 'En GitHub Actions, farologistica-live levanta el stack real en Docker y corre verify-live.sh + verify-cloud-local.sh.',
      files: [{
        name: '.github/workflows/ci.yml',
        code: 'farologistica-live:\n  needs: [farologistica-backend]\n  steps:\n    - run: ./scripts/generate-certs.sh\n    - run: docker compose --profile app --profile cloud up -d --build\n    - run: bash scripts/verify-live.sh && bash scripts/verify-cloud-local.sh',
      }],
      active: '.github/workflows/ci.yml',
      output: {
        cmd: 'GitHub Actions CI (#49063917095)',
        lines: [
          '✓ web (2m 43s)',
          '✓ farologistica-backend (1m 18s)',
          '✓ farologistica-mobile (59s)',
          '✓ farologistica-live (2m 23s) — 4/4 GREEN',
        ],
      },
    },
  ],
};

export const FL07_COMPOSE_RUNBOOK: LiveCodeConfig = {
  title: 'Operación completa: 6 contenedores, usuario no-root y DLQ en cero',
  steps: [
    {
      caption: 'Ambos microservicios corren con USER app (uid 999) y montan solo sus propios certificados en modo lectura.',
      files: [{
        name: 'docker-compose.yml',
        code: 'pedidos-service:\n  volumes:\n    - ./certs/ca.crt:/app/certs/ca.crt:ro\n    - ./certs/pedidos.crt:/app/certs/pedidos.crt:ro\n    - ./certs/pedidos.key:/app/certs/pedidos.key:ro',
      }],
      active: 'docker-compose.yml',
      output: {
        cmd: 'docker compose exec -T pedidos-service id',
        lines: ['uid=999(app) gid=999(app) groups=999(app)'],
      },
    },
    {
      caption: 'Usamos stop/up -d para conservar los volúmenes postgres-data y floci-data, y auditamos la DLQ.',
      files: [{
        name: 'runbook-diario.sh',
        code: '# Parada segura conservando pedidos y objetos S3:\ndocker compose --profile app --profile cloud stop\ndocker compose --profile app --profile cloud up -d\n\n# Auditar mensajes fallidos en DLQ:\naws --endpoint-url http://localhost:4566 sqs get-queue-attributes \\\n  --queue-url http://localhost:4566/000000000000/evidencias-dlq \\\n  --attribute-names ApproximateNumberOfMessages',
      }],
      active: 'runbook-diario.sh',
      output: {
        cmd: 'Salud del sistema',
        lines: [
          '6/6 contenedores Up (postgres healthy, floci healthy)',
          '{ "Attributes": { "ApproximateNumberOfMessages": "0" } }',
        ],
      },
    },
  ],
};
