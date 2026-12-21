import { LiveCodeConfig } from './codigo-vivo-model';

export const MS19_MODELO_FILTRADO: LiveCodeConfig = {
  title: 'ACL: el modelo externo se filtra por todo el sistema',
  steps: [
    {
      caption: 'Error típico: usar el objeto del proveedor (txn_id, amt en centavos, st numérico) tal cual por todo el servicio.',
      files: [{
        name: 'PagoExterno.java',
        code: 'record PagoExterno(String txn_id, String amt, int st) {}\n// dominio, controlador y reporte dependen del formato ajeno',
      }],
      active: 'PagoExterno.java',
      output: {
        cmd: 'pago externo recibido',
        lines: ['EXTERNO: PagoExterno[txn_id=TX-77, amt=7800000, st=1]', 'cada capa queda atada al formato del proveedor'],
      },
    },
    {
      caption: 'Consecuencia: el día que el proveedor cambie "st" a texto, hay que tocar cada sitio que lo leía.',
      files: [{
        name: 'Problema.java',
        code: '// division por 100 y traduccion de estados repetidas en N lugares\nlong pesos = Long.parseLong(ext.amt()) / 100;  // aqui\nString estado = ext.st() == 1 ? "PAGADO" : "...";  // y aqui, y aqui...',
      }],
      active: 'Problema.java',
      output: {
        cmd: 'cambio del proveedor',
        lines: ['✘ N archivos rotos: el formato externo corrompió el dominio'],
      },
    },
  ],
};

export const MS19_ADAPTADOR: LiveCodeConfig = {
  title: 'ACL: un único adaptador traduce externo a interno',
  steps: [
    {
      caption: 'Solución: un modelo interno limpio y un adaptador que traduce nombres, unidades y códigos en un solo sitio.',
      files: [{
        name: 'AclPagos.java',
        code: 'record Pago(String referencia, long monto, String estado) {}\n\nstatic Pago adaptar(PagoExterno ext) {\n  Map<Integer,String> mapa = Map.of(1,"PAGADO", 0,"PENDIENTE", -1,"RECHAZADO");\n  return new Pago(ext.txn_id(),\n                  Long.parseLong(ext.amt()) / 100,\n                  mapa.getOrDefault(ext.st(), "DESCONOCIDO"));\n}',
      }],
      active: 'AclPagos.java',
      output: {
        cmd: 'adaptar(TX-77, 7800000, st=1)',
        lines: ['INTERNO (tras ACL): Pago[referencia=TX-77, monto=78000, estado=PAGADO]'],
      },
    },
    {
      caption: 'El dominio ya solo ve Pago: referencia, monto en pesos y estado en texto. Otro pago rechazado sale igual de limpio.',
      files: [{
        name: 'AclPagos.java',
        code: 'Pago p = adaptar(new PagoExterno("TX-88", "1500000", -1));',
      }],
      active: 'AclPagos.java',
      output: {
        cmd: 'adaptar(TX-88, 1500000, st=-1)',
        lines: ['INTERNO (rechazado): Pago[referencia=TX-88, monto=15000, estado=RECHAZADO]'],
      },
    },
  ],
};

export const MS19_FRONTERA: LiveCodeConfig = {
  title: 'ACL: frontera comprobable; el cambio externo se contiene',
  steps: [
    {
      caption: 'El ACL es una función pura: se prueba aislada, sin llamar al proveedor real.',
      files: [{
        name: 'AclPagosTest.java',
        code: '@Test void traduce_centavos_y_estado() {\n  Pago p = adaptar(new PagoExterno("TX-77", "7800000", 1));\n  assertEquals(78000, p.monto());\n  assertEquals("PAGADO", p.estado());\n}',
      }],
      active: 'AclPagosTest.java',
      output: {
        cmd: './gradlew test',
        lines: ['✔ traduce_centavos_y_estado'],
      },
    },
    {
      caption: 'El proveedor cambia "st" a texto: solo se toca el adaptador. Dominio y reportes, intactos.',
      files: [{
        name: 'AclPagos.java',
        code: 'static Pago adaptar(PagoExternoV2 ext) {\n  return new Pago(ext.txn_id(),\n                  Long.parseLong(ext.amt()) / 100,\n                  ext.estadoTexto().toUpperCase());\n}',
      }],
      active: 'AclPagos.java',
      output: {
        cmd: 'cambio de formato del proveedor',
        lines: ['1 archivo tocado (el ACL)', 'dominio, controladores y reportes -> sin cambios'],
      },
    },
  ],
};
