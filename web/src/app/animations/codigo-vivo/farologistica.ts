import { LiveCodeConfig } from './codigo-vivo-model';

export const FL00_ARRANQUE: LiveCodeConfig = {
  title: 'FaroLogística 360: entorno, error típico de JDK y estructura',
  steps: [
    {
      caption: 'Error típico: si ejecutas Gradle con Java 17 o 21, el build falla de inmediato porque el proyecto exige Java 25.',
      files: [{
        name: 'Terminal',
        code: '$ java --version\nopenjdk 21.0.4\n$ ./gradlew test',
      }],
      active: 'Terminal',
      output: {
        cmd: './gradlew test (con Java 21)',
        lines: [
          'FAILURE: Build failed with an exception.',
          'Cannot find a Java installation matching: {languageVersion=25}',
        ],
      },
    },
    {
      caption: 'Solución: verificamos Java 25, Node 22, Docker Compose, Flutter y AWS CLI antes de escribir una sola línea.',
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
      caption: 'Por qué multi-módulo: settings.gradle une ambos microservicios para compilar y probar todo con un solo comando.',
      files: [{
        name: 'settings.gradle',
        code: 'rootProject.name = "farologistica-360"\n\ninclude("conductores-service")\ninclude("pedidos-service")',
      }],
      active: 'settings.gradle',
      output: {
        cmd: 'puertos locales asignados',
        lines: [
          'Angular :4300 | Pedidos :8081 | Conductores mTLS :8082',
          'Keycloak :8180 | Floci S3+SQS :4566 (costo $0)',
        ],
      },
    },
  ],
};

export const FL01_DOMINIO_API: LiveCodeConfig = {
  title: 'Dominio y API: por qué no devolver @Entity y cómo proteger reglas',
  steps: [
    {
      caption: 'Error típico: devolver la entidad JPA directo en el controller filtra campos internos como clienteId y objectKey.',
      files: [{
        name: 'PedidoController.java',
        code: '// MAL: expone la tabla interna directo al navegador\n@GetMapping("/{id}")\npublic Pedido obtener(@PathVariable Long id) {\n    return repo.findById(id).orElseThrow();\n}',
      }],
      active: 'PedidoController.java',
      output: {
        cmd: 'Riesgo real en respuesta JSON',
        lines: [
          '✘ Expone clienteId interno y rutas privadas de S3',
          '✘ Si no existe el ID devuelve 500 en lugar de 404',
        ],
      },
    },
    {
      caption: 'Solución pieza 1: PedidoRespuesta es un record inmutable que proyecta únicamente los 7 campos públicos del contrato.',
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
      caption: 'Solución pieza 2: la entidad Pedido rechaza reasignaciones y PedidoExceptionHandler traduce el fallo a 409 RFC 9457.',
      files: [{
        name: 'Pedido.java',
        code: 'public void asignarConductor(Long conductorId, String nombre) {\n    if (this.conductorId != null) {\n        throw new IllegalStateException("El pedido ya tiene conductor");\n    }\n    this.conductorId = conductorId;\n    this.estado = EstadoPedido.ASIGNADO;\n}',
      }],
      active: 'Pedido.java',
      output: {
        cmd: './gradlew :pedidos-service:test',
        lines: [
          'PedidoAccessTest > devuelve409AlReasignarY404SiConductorNoExiste() PASSED',
          '6 tests, 0 failures — 100% successful',
        ],
      },
    },
  ],
};

export const FL02_MTLS_KEYCLOAK: LiveCodeConfig = {
  title: 'Seguridad real: fallo sin mTLS/JWT y cómo bloquear accesos',
  steps: [
    {
      caption: 'Error típico: consultar conductores-service sin certificado cliente o dejar permisos 600 en la llave dentro de Docker.',
      files: [{
        name: 'Terminal',
        code: '$ curl https://localhost:8082/conductores/1\n# Sin --cert ni --key firmados por nuestra CA',
      }],
      active: 'Terminal',
      output: {
        cmd: 'Handshake TLS rechazado',
        lines: [
          '✘ SSL alert number 116: certificate_required',
          'Ningún proceso externo puede leer conductores sin identidad mTLS',
        ],
      },
    },
    {
      caption: 'Solución pieza 1: generate-certs.sh firma certificados individuales y protege ca.key con 600 (nunca se monta en apps).',
      files: [{
        name: 'generate-certs.sh',
        code: 'openssl req -x509 -newkey rsa:2048 -nodes \\\n  -keyout certs/ca.key -out certs/ca.crt -days 30\nchmod 600 certs/ca.key\nchmod 644 certs/conductores.key certs/pedidos.key',
      }],
      active: 'generate-certs.sh',
      output: {
        cmd: './scripts/generate-certs.sh',
        lines: [
          'certs/ca.crt + certs/ca.key (solo host, 600)',
          'certs/conductores.{crt,key} + certs/pedidos.{crt,key}',
        ],
      },
    },
    {
      caption: 'Solución pieza 2: SecurityConfig exige JWT válido de Keycloak + scopes exactos por verbo HTTP.',
      files: [{
        name: 'SecurityConfig.java',
        code: '.requestMatchers(HttpMethod.GET, "/pedidos/**")\n    .hasAuthority("SCOPE_pedidos:read")\n.requestMatchers(HttpMethod.POST, "/pedidos")\n    .hasAuthority("SCOPE_pedidos:write")',
      }],
      active: 'SecurityConfig.java',
      output: {
        cmd: 'bash scripts/verify-live.sh',
        lines: [
          'OK: GET /pedidos sin JWT -> 401',
          'OK: conductores-service rechaza sin certificado cliente',
          'OK: PUT /pedidos/1/conductor/1 via mTLS -> 200 OK',
        ],
      },
    },
  ],
};

export const FL03_PORTAL_ANGULAR: LiveCodeConfig = {
  title: 'Portal Angular: por qué evitar localStorage y usar PKCE + Idempotency-Key',
  steps: [
    {
      caption: 'Error típico: guardar el token en localStorage expone la sesión ante XSS y enviar POST sin Idempotency-Key duplica pedidos.',
      files: [{
        name: 'auth-malo.ts',
        code: '// MAL: cualquier script inyectado lee localStorage\nlocalStorage.setItem("token", jwt);\n// MAL: doble clic crea dos pedidos idénticos\nthis.http.post("/api/pedidos", body).subscribe();',
      }],
      active: 'auth-malo.ts',
      previewError: 'Riesgo de seguridad (XSS) y pedidos duplicados al hacer doble clic',
    },
    {
      caption: 'Solución pieza 1: AuthService guarda el access_token solo en un signal en memoria y autentica con PKCE.',
      files: [{
        name: 'auth.service.ts',
        code: 'private readonly accessToken = signal<string | null>(null);\n\nasync iniciarSesion(): Promise<void> {\n  const { verifier, challenge } = await crearPkce();\n  sessionStorage.setItem("pkce_verifier", verifier);\n  window.location.assign(urlAutorizacionKeycloak(challenge));\n}',
      }],
      active: 'auth.service.ts',
      preview: '<div style="font-family:sans-serif;padding:12px"><div style="font-weight:700;font-size:15px;margin-bottom:6px">FaroLogística 360 · Portal operativo</div><p style="font-size:13px;color:#475569;margin-bottom:10px">Token solo en memoria · OAuth 2.0 + PKCE</p><button>Iniciar sesión con Keycloak</button></div>',
    },
    {
      caption: 'Solución pieza 2: authInterceptor adjunta el Bearer token y cada mutación envía Idempotency-Key única.',
      files: [{
        name: 'auth.interceptor.ts',
        code: 'export const authInterceptor: HttpInterceptorFn = (req, next) => {\n  const token = inject(AuthService).token();\n  if (!token || !req.url.startsWith("/api")) return next(req);\n  return next(req.clone({\n    setHeaders: { Authorization: `Bearer ${token}` }\n  }));\n};',
      }],
      active: 'auth.interceptor.ts',
      preview: '<div style="font-family:sans-serif;padding:12px"><div style="display:flex;justify-content:space-between;align-items:center;border:1px solid #cbd5e1;border-radius:8px;padding:10px"><div><strong>Pedido #1 · Ana Gómez</strong><div style="font-size:12px;color:#475569">Conductor: Carlos Ruiz · Idempotente</div></div><span style="background:#dcfce7;color:#166534;padding:3px 8px;border-radius:999px;font-size:12px;font-weight:600">EN_RUTA</span></div></div>',
    },
  ],
};

export const FL04_FLUTTER_OFFLINE: LiveCodeConfig = {
  title: 'App Flutter: por qué cifrar la cola offline y borrar solo tras HTTP 2xx',
  steps: [
    {
      caption: 'Error típico: guardar acciones en JSON plano y borrar la cola antes de confirmar HTTP 2xx pierde entregas si cae la red.',
      files: [{
        name: 'sync-malo.dart',
        code: '// MAL: si falla la red a mitad de camino, el pedido se pierde\nfinal pending = await loadPlainJson();\nawait clearQueue(); // borrado prematuro\nfor (final a in pending) { await api.send(a); }',
      }],
      active: 'sync-malo.dart',
      output: {
        cmd: 'Consecuencia en campo',
        lines: [
          '✘ SocketException: Connection reset by peer',
          '✘ La cola ya fue borrada: entrega perdida sin rastro',
        ],
      },
    },
    {
      caption: 'Solución pieza 1: OfflineStore cifra la cola en disco con AES-256-GCM y guarda una Idempotency-Key por acción.',
      files: [{
        name: 'offline_store.dart',
        code: 'Future<void> enqueue(PendingAction action) async {\n  final list = await loadQueue();\n  list.add(action);\n  final encrypted = await _encryptAesGcm(jsonEncode(list));\n  await _file.writeAsBytes(encrypted, flush: true);\n}',
      }],
      active: 'offline_store.dart',
      output: {
        cmd: 'Estado en disco (sin red)',
        lines: [
          'Acción encolada: PATCH /pedidos/1/estado -> ENTREGADO',
          'Archivo cifrado: offline_queue.enc (AES-256-GCM)',
        ],
      },
    },
    {
      caption: 'Solución pieza 2: _synchronize() borra cada elemento únicamente después de recibir HTTP 2xx y se detiene si falla.',
      files: [{
        name: 'driver_home_page.dart',
        code: 'for (final action in pending) {\n  final ok = await widget.api.sendAction(action);\n  if (ok) {\n    await widget.store.removeByKey(action.idempotencyKey);\n  } else {\n    break; // conserva el orden para el próximo reintento\n  }\n}',
      }],
      active: 'driver_home_page.dart',
      output: {
        cmd: 'flutter test',
        lines: [
          '00:02 +5: All tests passed!',
          'OK: reconexión sincronizada sin duplicar ni perder entregas',
        ],
      },
    },
  ],
};

export const FL05_FLOCI_OUTBOX: LiveCodeConfig = {
  title: 'Evidencias en Floci: firma mágica, Outbox y Worker SQS',
  steps: [
    {
      caption: 'Error típico: confiar en el header Content-Type permite subir un .svg con JavaScript renombrado como foto .png.',
      files: [{
        name: 'EvidenciaMala.java',
        code: '// MAL: el cliente puede mentir en Content-Type\nif (!"image/png".equals(file.getContentType())) {\n    throw new IllegalArgumentException();\n}',
      }],
      active: 'EvidenciaMala.java',
      output: {
        cmd: 'Prueba de ataque con SVG renombrado',
        lines: [
          '✘ Un atacante envía <svg onload=alert(1)> con type=image/png',
          '✘ El servidor lo guarda como si fuera una foto válida',
        ],
      },
    },
    {
      caption: 'Solución pieza 1: validarTipoReal() inspecciona los bytes reales (firma mágica PNG/JPEG) y guarda S3 + Outbox juntos.',
      files: [{
        name: 'EvidenciaService.java',
        code: 'private String validarTipoReal(byte[] bytes) {\n    if (esPng(bytes)) return "image/png";\n    if (esJpeg(bytes)) return "image/jpeg";\n    throw new ResponseStatusException(\n        HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Solo PNG o JPEG");\n}',
      }],
      active: 'EvidenciaService.java',
      output: {
        cmd: 'Validación binaria real',
        lines: [
          'SVG disfrazado -> HTTP 415 Unsupported Media Type',
          'PNG válido (89 50 4E 47) -> HTTP 202 + fila Outbox',
        ],
      },
    },
    {
      caption: 'Solución pieza 2: WorkerEvidencia valida en S3 con headObject() y marca PROCESADA (idempotente ante duplicados SQS).',
      files: [{
        name: 'ProcesadorEvidencia.java',
        code: 'if (evidencia.getEstado() == EstadoEvidencia.PROCESADA) return;\ns3.headObject(HeadObjectRequest.builder()\n    .bucket(bucket).key(evidencia.getObjectKey()).build());\nevidencia.marcarProcesada();',
      }],
      active: 'ProcesadorEvidencia.java',
      output: {
        cmd: 'bash scripts/verify-cloud-local.sh',
        lines: [
          'OK: reintento con la misma clave no duplicó la evidencia',
          'OK: objeto S3 existe y worker marcó evidencia PROCESADA',
        ],
      },
    },
  ],
};

export const FL06_PRUEBAS_CI: LiveCodeConfig = {
  title: 'Pruebas y CI: evitar falsos fallos y verificar todo en GitHub Actions',
  steps: [
    {
      caption: 'Error típico: lanzar verify-live.sh justo después de docker compose up falla porque Keycloak aún está importando el realm.',
      files: [{
        name: 'ci-fragil.yml',
        code: '# MAL: condición de carrera en CI\n- run: docker compose --profile app up -d\n- run: bash scripts/verify-live.sh',
      }],
      active: 'ci-fragil.yml',
      output: {
        cmd: 'Fallo intermitente en CI',
        lines: [
          '✘ curl: (7) Failed to connect to localhost port 8180',
          'Error: Process completed with exit code 7',
        ],
      },
    },
    {
      caption: 'Solución pieza 1: PedidoAccessTest valida 401/403/404/409/415 y Outbox en <3s antes de construir imágenes Docker.',
      files: [{
        name: 'PedidoAccessTest.java',
        code: '@Test\nvoid requiereUnJwtParaLeerPedidos() throws Exception {\n    mockMvc.perform(get("/pedidos"))\n        .andExpect(status().isUnauthorized());\n}',
      }],
      active: 'PedidoAccessTest.java',
      output: {
        cmd: './gradlew test',
        lines: ['BUILD SUCCESSFUL in 8s (6/6 tests PASSED)'],
      },
    },
    {
      caption: 'Solución pieza 2: farologistica-live espera a /actuator/health y OIDC antes de ejecutar verify-live.sh + verify-cloud-local.sh.',
      files: [{
        name: '.github/workflows/ci.yml',
        code: 'farologistica-live:\n  needs: [farologistica-backend]\n  steps:\n    - run: ./scripts/generate-certs.sh\n    - run: docker compose --profile app --profile cloud up -d --build\n    - run: bash scripts/verify-live.sh && bash scripts/verify-cloud-local.sh',
      }],
      active: '.github/workflows/ci.yml',
      output: {
        cmd: 'GitHub Actions CI (#49063917095)',
        lines: [
          '✓ web | ✓ farologistica-backend | ✓ farologistica-mobile | ✓ farologistica-live',
        ],
      },
    },
  ],
};

export const FL07_COMPOSE_RUNBOOK: LiveCodeConfig = {
  title: 'Operación completa: evitar fugas de secretos y pérdida de volúmenes',
  steps: [
    {
      caption: 'Error típico: montar toda la carpeta ./certs:/app/certs expone ca.key a los contenedores, y down -v borra tus datos.',
      files: [{
        name: 'compose-malo.yml',
        code: '# MAL: expone ca.key y la llave del otro servicio\nvolumes:\n  - ./certs:/app/certs\n# MAL en uso diario: borra PostgreSQL y S3 local\n# docker compose down -v',
      }],
      active: 'compose-malo.yml',
      output: {
        cmd: 'Riesgo operativo',
        lines: [
          '✘ Un servicio comprometido podría firmar certificados con ca.key',
          '✘ down -v destruye los volúmenes postgres-data y floci-data',
        ],
      },
    },
    {
      caption: 'Solución pieza 1: cada contenedor corre como USER app (uid 999) y monta solo sus 3 archivos en modo solo lectura (:ro).',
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
      caption: 'Solución pieza 2: usamos stop / up -d para conservar estado y auditamos que la DLQ permanezca en 0.',
      files: [{
        name: 'runbook-diario.sh',
        code: 'docker compose --profile app --profile cloud stop\ndocker compose --profile app --profile cloud up -d\naws --endpoint-url http://localhost:4566 sqs get-queue-attributes \\\n  --queue-url http://localhost:4566/000000000000/evidencias-dlq \\\n  --attribute-names ApproximateNumberOfMessages',
      }],
      active: 'runbook-diario.sh',
      output: {
        cmd: 'Salud del sistema',
        lines: [
          '6/6 contenedores Up (healthy)',
          '{ "Attributes": { "ApproximateNumberOfMessages": "0" } }',
        ],
      },
    },
  ],
};
