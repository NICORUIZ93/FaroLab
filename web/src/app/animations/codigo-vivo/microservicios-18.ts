import { LiveCodeConfig } from './codigo-vivo-model';

export const MS18_COBRO_IDEMPOTENTE: LiveCodeConfig = {
  title: 'pagos-service: cobro idempotente contra la pasarela',
  steps: [
    {
      caption: 'Error típico: cobrar cada vez que llega PedidoCreado. Un reintento de Kafka cobra dos veces la tarjeta.',
      files: [{
        name: 'PagoService.java',
        code: 'public Cobro cobrar(String idempotencyKey, long monto) {\n  // MAL: siempre llama a la pasarela, sin recordar intentos previos\n  return pasarela.cobrar(monto);\n}',
      }],
      active: 'PagoService.java',
      output: {
        cmd: 'reintento con la misma clave',
        lines: ['✘ 2 cargos CHG-1 y CHG-2 por el mismo pedido'],
      },
    },
    {
      caption: 'Solución: guardar el resultado por clave de idempotencia. El reintento devuelve el cobro ya hecho, sin llamar a la pasarela.',
      files: [{
        name: 'PagoService.java',
        code: 'record Cobro(String id, long monto, String estado, boolean repetido) {}\nCobro cobrar(String idempotencyKey, long monto) {\n  if (almacen.containsKey(idempotencyKey)) {\n    Cobro prev = almacen.get(idempotencyKey);\n    return new Cobro(prev.id(), prev.monto(), prev.estado(), true);\n  }\n  Cobro c = new Cobro("CHG-" + (almacen.size() + 1), monto, "APROBADO", false);\n  almacen.put(idempotencyKey, c);\n  return c;\n}',
      }],
      active: 'PagoService.java',
      output: {
        cmd: 'cobrar("key-abc", 45000) dos veces',
        lines: [
          '1er intento:  Cobro[id=CHG-1, estado=APROBADO, repetido=false]',
          '2do intento:  Cobro[id=CHG-1, estado=APROBADO, repetido=true]',
          'cobros reales en el sistema: 1',
        ],
      },
    },
  ],
};

export const MS18_WEBHOOK_FIRMADO: LiveCodeConfig = {
  title: 'pagos-service: verificar el webhook firmado de la pasarela',
  steps: [
    {
      caption: 'Error típico: confiar en el webhook por su contenido. Cualquiera puede mandarte un "cobro.aprobado" falso.',
      files: [{
        name: 'WebhookController.java',
        code: '@PostMapping("/webhooks/pasarela")\nvoid recibir(@RequestBody String cuerpo) {\n  // MAL: procesa sin verificar quién lo envía\n  procesar(cuerpo);\n}',
      }],
      active: 'WebhookController.java',
      output: {
        cmd: 'POST /webhooks/pasarela (falso)',
        lines: ['✘ marca el pedido como pagado sin que nadie haya pagado'],
      },
    },
    {
      caption: 'Solución: la pasarela firma el cuerpo con HMAC-SHA256. Recalculas la firma y comparas en tiempo constante.',
      files: [{
        name: 'FirmaWebhook.java',
        code: 'String firmar(String cuerpo, String secreto) throws Exception {\n  Mac mac = Mac.getInstance("HmacSHA256");\n  mac.init(new SecretKeySpec(secreto.getBytes(UTF_8), "HmacSHA256"));\n  return HexFormat.of().formatHex(mac.doFinal(cuerpo.getBytes(UTF_8)));\n}\nboolean verificar(String cuerpo, String firma, String secreto) throws Exception {\n  return MessageDigest.isEqual(firmar(cuerpo, secreto).getBytes(), firma.getBytes());\n}',
      }],
      active: 'FirmaWebhook.java',
      output: {
        cmd: 'verificar(evento, firma, secreto)',
        lines: [
          'webhook legitimo   -> aceptado: true',
          'webhook falsificado -> aceptado: false',
        ],
      },
    },
  ],
};

export const MS18_CONCILIACION: LiveCodeConfig = {
  title: 'pagos-service: conciliar cobros con el reporte de la pasarela',
  steps: [
    {
      caption: 'Problema: aun cobrando bien, un reembolso de la pasarela o un webhook perdido deja tus registros descuadrados.',
      files: [{
        name: 'Conciliador.java',
        code: '// nuestros registros vs el reporte diario de la pasarela\nvar nuestros = List.of(new Mov("CHG-1","APROBADO"),\n                       new Mov("CHG-2","APROBADO"),\n                       new Mov("CHG-3","PENDIENTE"));\nvar pasarela = Map.of("CHG-1","APROBADO",\n                      "CHG-2","REEMBOLSADO",\n                      "CHG-3","APROBADO");',
      }],
      active: 'Conciliador.java',
      output: {
        cmd: 'estado inicial',
        lines: ['dos registros no cuadran con la pasarela'],
      },
    },
    {
      caption: 'Solución: cruzar por referencia y reportar las diferencias para revisarlas.',
      files: [{
        name: 'Conciliador.java',
        code: 'for (var m : nuestros)\n  if (!pasarela.get(m.ref()).equals(m.estado()))\n    System.out.println("  " + m.ref() +\n      ": nosotros=" + m.estado() +\n      " pasarela=" + pasarela.get(m.ref()));',
      }],
      active: 'Conciliador.java',
      output: {
        cmd: 'conciliar()',
        lines: [
          'diferencias a revisar:',
          '  CHG-2: nosotros=APROBADO pasarela=REEMBOLSADO',
          '  CHG-3: nosotros=PENDIENTE pasarela=APROBADO',
        ],
      },
    },
  ],
};
