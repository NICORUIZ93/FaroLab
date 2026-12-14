import { LiveCodeConfig } from './codigo-vivo-model';

export const FL22_FCM_CICLO: LiveCodeConfig = {
  title: 'Flutter M22: ciclo de vida Push (FCM) en foreground, background y terminated',
  steps: [
    {
      caption: 'Error típico: escuchar solo FirebaseMessaging.onMessage e ignorar el mensaje inicial cuando la app estaba cerrada.',
      files: [{
        name: 'fcm_incompleto.dart',
        code: '// ✘ Si la app estaba cerrada (terminated), onMessage nunca recibe el toque inicial\nFirebaseMessaging.onMessage.listen(_navegar);',
      }],
      active: 'fcm_incompleto.dart',
      output: {
        cmd: 'Usuario toca notificación con la app cerrada',
        lines: ['✘ La app abre siempre en Catálogo e ignora el SKU promocionado'],
      },
    },
    {
      caption: 'Solución: unificar getInitialMessage() (terminated), onMessageOpenedApp (background) y onMessage (banner local en foreground).',
      files: [{
        name: 'fcm_ciclo.dart',
        code: "// Tres ganchos complementarios cubren los tres estados reales del sistema operativo\nfinal inicial = await fcm.getInitialMessage(); // 1. App cerrada\nFirebaseMessaging.onMessageOpenedApp.listen(_abrirDestino); // 2. Segundo plano\nFirebaseMessaging.onMessage.listen(_mostrarBannerLocal); // 3. Primer plano",
      }],
      active: 'fcm_ciclo.dart',
      output: {
        cmd: 'Ciclo completo FCM verificado',
        lines: ['✔ Primer plano, segundo plano y arranque en frío enrutan sin pérdidas'],
      },
    },
  ],
};

export const FL22_LOCAL_CHANNELS: LiveCodeConfig = {
  title: 'Flutter M22: canales Android y notificaciones locales con importancia',
  steps: [
    {
      caption: 'Error típico: enviar avisos urgentes y promociones al mismo canal sin importancia configurada en Android 8+.',
      files: [{
        name: 'canal_unico.dart',
        code: "// ✘ El usuario silencia promociones y deja de recibir alertas de entrega\nconst idCanal = 'default';",
      }],
      active: 'canal_unico.dart',
      output: {
        cmd: 'Ajustes de notificación en Android 14',
        lines: ['✘ Canal único bloqueado por completo; pedidos críticos silenciados'],
      },
    },
    {
      caption: 'Solución: declarar canales explícitos (`aurora_pedidos_alta` vs `aurora_promos_normal`) respetando prioridades por dominio.',
      files: [{
        name: 'notificacion_router.dart',
        code: "// Separa alertas operativas urgentes de mensajes promocionales opcionales\nstatic const canalesAndroid = [\n  CanalNotificacionAurora(\n    id: 'aurora_pedidos_alta',\n    nombre: 'Estado de pedidos en tiempo real',\n    importanciaAlta: true,\n  ),\n  CanalNotificacionAurora(id: 'aurora_promos_normal', nombre: 'Novedades del catálogo'),\n];",
      }],
      active: 'notificacion_router.dart',
      output: {
        cmd: 'flutter test test/aurora_m22_push_deeplink_test.dart',
        lines: ["✔ Canal 'aurora_pedidos_alta' verificado con importanciaAlta: true"],
      },
    },
  ],
};

export const FL22_APP_UNIVERSAL_LINKS: LiveCodeConfig = {
  title: 'Flutter M22: App Links (Android) y Universal Links (iOS) verificados por dominio',
  steps: [
    {
      caption: 'Error típico: usar únicamente un esquema custom `aurora://` que cualquier app maliciosa puede registrar o rompe en navegadores.',
      files: [{
        name: 'custom_scheme.txt',
        code: '# ✘ Otro APK puede declarar intent-filter aurora:// y secuestrar el enlace\naurora://catalogo/producto/CAF-001',
      }],
      active: 'custom_scheme.txt',
      output: {
        cmd: 'Abrir enlace desde WhatsApp o correo',
        lines: ['✘ Selector ambiguo o enlace muerto si la app aún no está instalada'],
      },
    },
    {
      caption: 'Solución: usar enlaces HTTPS reales con assetlinks.json (Android) y apple-app-site-association (iOS) verificados contra tienda-aurora.app.',
      files: [{
        name: 'assetlinks.json',
        code: '// /.well-known/assetlinks.json alojado en https://tienda-aurora.app\n[{\n  "relation": ["delegate_permission/common.handle_all_urls"],\n  "target": { "namespace": "android_app", "package_name": "co.aurora.aurora_app" }\n}]',
      }],
      active: 'assetlinks.json',
      output: {
        cmd: 'Verificación de dominio Android/iOS',
        lines: ['✔ https://tienda-aurora.app abre AuroraApp directo y cae a Web si falta'],
      },
    },
  ],
};

export const FL22_DEEPLINK_ROUTER: LiveCodeConfig = {
  title: 'Flutter M22: validación de payloads Push y Deep Links antes de go_router',
  steps: [
    {
      caption: 'Error típico: pasar directamente `data["ruta"]` a `router.go(...)` permitiendo Open Redirect o rutas inyectadas (`../admin`).',
      files: [{
        name: 'ruta_sin_validar.dart',
        code: "// ✘ Peligroso: cualquier enlace externo o payload alterado manipula la navegación\nrouter.go(mensaje.data['ruta']!);",
      }],
      active: 'ruta_sin_validar.dart',
      output: {
        cmd: 'Link con SKU manipulado ../admin',
        lines: ['✘ GoException o apertura de pantallas internas no autorizadas'],
      },
    },
    {
      caption: 'Solución: aplicar lista blanca en EnrutadorNotificaciones verificando esquema https, host oficial y regex de SKU.',
      files: [{
        name: 'notificacion_router.dart',
        code: "// Valida esquema, host y patrón permitido para evitar Open Redirect desde links externos\nfinal esquemaValido = uri.scheme == 'https' && uri.host == hostOficial;\nif (!esquemaValido) return '/catalogo';\nif (segmentos.length == 3 && segmentos[0] == 'catalogo' && segmentos[1] == 'producto' &&\n    RegExp(r'^[A-Z0-9\\-]{3,16}\$').hasMatch(segmentos[2])) {\n  return '/catalogo/producto/${segmentos[2]}';\n}\nreturn '/catalogo';",
      }],
      active: 'notificacion_router.dart',
      output: {
        cmd: 'flutter test test/aurora_m22_push_deeplink_test.dart',
        lines: ['✔ phishing.evil y ..%2Fadmin redirigidos con seguridad a /catalogo'],
      },
    },
  ],
};
