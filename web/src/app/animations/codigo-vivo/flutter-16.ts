import { LiveCodeConfig } from './codigo-vivo-model';

export const FL16_PURCHASE_STREAM: LiveCodeConfig = {
  title: 'Flutter M16: suscripción global temprana a purchaseStream al arrancar',
  steps: [
    {
      caption: 'Error típico: escuchar purchaseStream solo al abrir la pantalla de pago pierde compras pendientes si la app se cerró.',
      files: [{
        name: 'paywall_tardio.dart',
        code: '// ✘ Si el usuario cierra la app mientras el pago está pendiente, el stream nunca se entera al reabrir\nclass _PaywallState extends State<PaywallPage> {\n  @override\n  void initState() {\n    super.initState();\n    InAppPurchase.instance.purchaseStream.listen(_procesar);\n  }\n}',
      }],
      active: 'paywall_tardio.dart',
      output: {
        cmd: 'Reapertura tras pago pendiente',
        lines: ['✘ Compra aprobada en tienda, pero Membresía Aurora Club sigue inactiva'],
      },
    },
    {
      caption: 'Solución: suscribir el canal de compras al iniciar la app y modelar cada intento con EstadoCompra y ReciboCompra.',
      files: [{
        name: 'servicio_compras.dart',
        code: "// Estados explícitos para pagos en tránsito, aprobados o rechazados en servidor\nenum EstadoCompra { verificando, completada, rechazada }\n\nclass ReciboCompra {\n  final String compraId;\n  final String productoId;\n  final String tokenRecibo;\n  final EstadoCompra estado;\n  const ReciboCompra({required this.compraId, required this.productoId, required this.tokenRecibo, required this.estado});\n}",
      }],
      active: 'servicio_compras.dart',
      output: {
        cmd: 'Arranque de aurora_app con listener global',
        lines: ['✔ Suscripción activa desde el inicio; estados pending y restored capturados'],
      },
    },
  ],
};

export const FL16_COMPLETE_PURCHASE: LiveCodeConfig = {
  title: 'Flutter M16: confirmar compras con completePurchase y soportar restauración',
  steps: [
    {
      caption: 'Error típico: activar el plan premium sin confirmar la transacción provoca que Google Play la reembolse tras 72 horas.',
      files: [{
        name: 'sin_acknowledge.dart',
        code: '// ✘ Desbloquea el beneficio pero nunca confirma a la tienda ni ofrece restaurar compras\nif (compra.status == PurchaseStatus.purchased) {\n  auroraClubActivo = true;\n}',
      }],
      active: 'sin_acknowledge.dart',
      output: {
        cmd: 'Auditoría Google Play Billing (día 3)',
        lines: ['✘ Reembolso automático por transacción sin acknowledge (completePurchase)'],
      },
    },
    {
      caption: 'Solución: registrar la confirmación de tienda tras validar el recibo y exponer restaurarCompras para App Store y cambios de teléfono.',
      files: [{
        name: 'servicio_compras.dart',
        code: "// Obligatorio en Google Play / App Store; si falta, Google reembolsa en 72 horas\n_comprasConfirmadasTienda.add(compraId);\nif (productoId == 'aurora_club_mensual') {\n  auroraClubActivo = true;\n}\n\nFuture<void> restaurarCompras(List<ReciboCompra> historial) async {\n  for (final r in historial) {\n    await procesarCompra(compraId: r.compraId, productoId: r.productoId, tokenRecibo: r.tokenRecibo);\n  }\n}",
      }],
      active: 'servicio_compras.dart',
      output: {
        cmd: 'flutter test test/aurora_m16_compras_test.dart',
        lines: ['✔ Compra c-ok confirmada en tienda y restauración soportada'],
      },
    },
  ],
};

export const FL16_VERIFICACION_SERVIDOR: LiveCodeConfig = {
  title: 'Flutter M16: verificar recibos en backend antes de otorgar derechos',
  steps: [
    {
      caption: 'Error típico: confiar en el booleano local del cliente permite falsificar suscripciones editando preferencias o interceptando respuestas.',
      files: [{
        name: 'verificacion_local.dart',
        code: "// ✘ Cualquier usuario con acceso local puede poner 'es_club = true' sin haber pagado\nawait prefs.setBool('es_club', true);\nreturn ReciboCompra(compraId: compraId, productoId: productoId, tokenRecibo: tokenRecibo, estado: EstadoCompra.completada);",
      }],
      active: 'verificacion_local.dart',
      output: {
        cmd: 'Token falso tok-falso enviado',
        lines: ['✘ Membresía otorgada sin comprobación contra Google/Apple en backend'],
      },
    },
    {
      caption: 'Solución: enviar compraId, productoId y token a /api/recibos/verificar y rechazar el acceso si resp.data["valido"] != true.',
      files: [{
        name: 'servicio_compras.dart',
        code: "// Nunca desbloquear contenido sin verificar el recibo en backend ni olvidar completePurchase\nfinal resp = await dio.post<Map<String, dynamic>>(\n  '/api/recibos/verificar',\n  data: {'compraId': compraId, 'productoId': productoId, 'token': tokenRecibo},\n);\nfinal valido = resp.data?['valido'] == true;\nif (!valido) {\n  return ReciboCompra(compraId: compraId, productoId: productoId, tokenRecibo: tokenRecibo, estado: EstadoCompra.rechazada);\n}",
      }],
      active: 'servicio_compras.dart',
      output: {
        cmd: 'flutter test test/aurora_m16_compras_test.dart',
        lines: ['✔ tok-falso -> EstadoCompra.rechazada | tok-valido -> EstadoCompra.completada'],
      },
    },
  ],
};

export const FL16_PANTALLA_SUSCRIPCION: LiveCodeConfig = {
  title: 'Flutter M16: paywall transparente con precio localizado y control de envío doble',
  steps: [
    {
      caption: 'Error típico: fijar el precio en texto plano ("$4.99") y ocultar cómo restaurar compras provoca rechazo inmediato en App Review.',
      files: [{
        name: 'paywall_rechazado.dart',
        code: "// ✘ Precio inventado en dólares y botón sin bloquear durante verificación\nFilledButton(\n  onPressed: () => comprar(),\n  child: const Text('Pagar \\$4.99 ya'),\n)",
      }],
      active: 'paywall_rechazado.dart',
      output: {
        cmd: 'App Store Review · Guideline 3.1.2',
        lines: ['✘ Rechazado: falta precio localizado real, periodo de renovación y botón Restaurar'],
      },
    },
    {
      caption: 'Solución: mostrar productDetails.price, deshabilitar el botón mientras verifica y ofrecer botón visible de Restaurar compras.',
      files: [{
        name: 'paywall_card.dart',
        code: "// Muestra el precio localizado entregado por la tienda y evita pulsaciones dobles\nText('$precioLocalizado / mes · Renovación automática. Cancela cuando quieras.'),\nFilledButton(\n  onPressed: cargando ? null : onSuscribirse,\n  child: Text(cargando ? 'Verificando...' : 'Suscribirme ahora'),\n),\nTextButton(onPressed: cargando ? null : onRestaurar, child: const Text('Restaurar compras')),",
      }],
      active: 'paywall_card.dart',
      captura: '/capturas/flutter/m16/suscripcion.png',
      output: {
        cmd: 'Checklist App Review / Play Console',
        lines: ['✔ Precio localizado, términos claros y restauración verificada'],
      },
    },
  ],
};
