import { LiveCodeConfig } from './codigo-vivo-model';

export const J01_ENCAPSULACION: LiveCodeConfig = {
  title: 'Java 25: encapsulación real y protección de invariantes',
  steps: [
    {
      caption: 'Error típico: dejar stock público permite que cualquier parte del programa deje inventario negativo sin control.',
      files: [{
        name: 'ProductoMalo.java',
        code: 'class ProductoMalo {\n    public int stock = 10;\n}\n// En otro archivo:\ncafe.stock = -50; // ¡Estado imposible aceptado sin error!',
      }],
      active: 'ProductoMalo.java',
      output: {
        cmd: 'Estado en memoria',
        lines: ['✘ stock = -50 -> vendiste 50 bolsas que no existen'],
      },
    },
    {
      caption: 'Solución: campos private, validación en el constructor y método descontarStock() que garantiza stock >= 0.',
      files: [{
        name: 'DemoProducto.java',
        code: 'class Producto {\n    private final String sku;\n    private final long precioCentavos;\n    private int stock;\n\n    Producto(String sku, long precioCentavos, int stockInicial) {\n        if (stockInicial < 0) throw new IllegalArgumentException("Stock negativo");\n        this.sku = sku;\n        this.precioCentavos = precioCentavos;\n        this.stock = stockInicial;\n    }\n\n    public void descontarStock(int unidades) {\n        if (unidades <= 0 || unidades > stock) throw new IllegalArgumentException("Sin stock");\n        this.stock -= unidades;\n    }\n}',
      }],
      active: 'DemoProducto.java',
      output: {
        cmd: 'javac DemoProducto.java && java DemoProducto',
        lines: ['CAF-001 -> stock restante: 7'],
      },
    },
  ],
};

export const J01_RECORD: LiveCodeConfig = {
  title: 'Java 25: modelos inmutables sin boilerplate con record',
  steps: [
    {
      caption: 'Error típico: en una clase tradicional sin equals/hashCode, dos líneas con los mismos datos devuelven false al compararlas.',
      files: [{
        name: 'LineaMala.java',
        code: 'class LineaMala {\n    final String sku;\n    final int cantidad;\n    LineaMala(String sku, int cantidad) { this.sku = sku; this.cantidad = cantidad; }\n}\n// new LineaMala("CAF-001", 2).equals(new LineaMala("CAF-001", 2)) -> false',
      }],
      active: 'LineaMala.java',
      output: {
        cmd: 'Comparación por referencia',
        lines: ['✘ a.equals(b) -> false (compara direcciones de memoria, no valores)'],
      },
    },
    {
      caption: 'Solución: record genera campos private final, equals, hashCode, toString y admite validación en su constructor compacto.',
      files: [{
        name: 'DemoRecord.java',
        code: 'record LineaPedido(String sku, int cantidad, long precioUnitarioCentavos) {\n    LineaPedido {\n        if (cantidad <= 0) throw new IllegalArgumentException("Cantidad > 0");\n    }\n    long subtotalCentavos() { return cantidad * precioUnitarioCentavos; }\n}',
      }],
      active: 'DemoRecord.java',
      output: {
        cmd: 'javac DemoRecord.java && java DemoRecord',
        lines: [
          'LineaPedido[sku=CAF-001, cantidad=2, precioUnitarioCentavos=1490]',
          '¿Son iguales?: true',
          'Subtotal (centavos): 2980',
        ],
      },
    },
  ],
};

export const J01_COMPOSICION: LiveCodeConfig = {
  title: 'Java 25: interfaces y composición sobre herencia',
  steps: [
    {
      caption: 'Error típico: crear subclases CajaVip, CajaBlackFriday, CajaEmpleado multiplica clases rígidas imposibles de combinar.',
      files: [{
        name: 'HerenciaRigida.java',
        code: '// MAL: si mañana aparece CajaVipBlackFriday toca crear otra subclase\nclass CajaVip extends Caja { ... }\nclass CajaBlackFriday extends Caja { ... }',
      }],
      active: 'HerenciaRigida.java',
      output: {
        cmd: 'Mantenimiento',
        lines: ['✘ Explosión de subclases para cada combinación de reglas'],
      },
    },
    {
      caption: 'Solución: inyectar una interfaz ReglaDescuento en Caja permite cambiar el comportamiento sin tocar Caja.',
      files: [{
        name: 'DemoComposicion.java',
        code: 'interface ReglaDescuento { long aplicar(long totalCentavos); }\n\nclass Caja {\n    private final ReglaDescuento regla;\n    Caja(ReglaDescuento regla) { this.regla = regla; }\n    long cobrar(long subtotalCentavos) { return regla.aplicar(subtotalCentavos); }\n}',
      }],
      active: 'DemoComposicion.java',
      output: {
        cmd: 'javac DemoComposicion.java && java DemoComposicion',
        lines: ['Normal: 10000', 'VIP 15%: 8500'],
      },
    },
  ],
};

export const J01_SEALED: LiveCodeConfig = {
  title: 'Java 25: jerarquías cerradas con sealed interface y record',
  steps: [
    {
      caption: 'Error típico: en una interfaz abierta cualquiera agrega un nuevo método de pago y tu switch lo ignora en silencio con default.',
      files: [{
        name: 'SwitchInseguro.java',
        code: '// MAL: si alguien crea Cripto implements MetodoPago, default oculta el olvido\nswitch (pago) {\n    case Efectivo e -> ...\n    default -> "desconocido"; // bug silencioso en producción\n}',
      }],
      active: 'SwitchInseguro.java',
      output: {
        cmd: 'Compilación sin sealed',
        lines: ['✘ Compila sin aviso aunque falte manejar el nuevo tipo de pago'],
      },
    },
    {
      caption: 'Solución: sealed interface enumera los subtipos permitidos y el compilador exige cubrir el 100 % en el switch sin default.',
      files: [{
        name: 'DemoSealed.java',
        code: 'sealed interface MetodoPago permits Efectivo, Tarjeta, Transferencia {}\nrecord Efectivo(long montoRecibido) implements MetodoPago {}\nrecord Tarjeta(String ultimosCuatro, int cuotas) implements MetodoPago {}\nrecord Transferencia(String banco, String referencia) implements MetodoPago {}',
      }],
      active: 'DemoSealed.java',
      output: {
        cmd: 'javac DemoSealed.java && java DemoSealed',
        lines: [
          'Tarjeta ****4242 en 3 cuotas',
          'Transferencia Nequi ref TX-901',
        ],
      },
    },
  ],
};

export const J01_PATTERN_MATCHING: LiveCodeConfig = {
  title: 'Java 25: pattern matching con guardas when y desestructuración',
  steps: [
    {
      caption: 'Error típico: cadenas de instanceof, casts manuales e if anidados dificultan leer las reglas de comisión.',
      files: [{
        name: 'CastsManuales.java',
        code: '// MAL: verboso y propenso a ClassCastException\nif (pago instanceof PagoTarjeta) {\n    PagoTarjeta pt = (PagoTarjeta) pago;\n    if (pt.cuotas() > 6) return (pt.centavos() * 5) / 100;\n}',
      }],
      active: 'CastsManuales.java',
      output: {
        cmd: 'Legibilidad',
        lines: ['✘ Código repetitivo y sin verificación de exhaustividad'],
      },
    },
    {
      caption: 'Solución: desestructurar el record directo en el case y añadir guardas when claras (el caso más específico siempre va primero).',
      files: [{
        name: 'DemoPatternMatching.java',
        code: 'static long calcularComision(Pago pago) {\n    return switch (pago) {\n        case PagoEfectivo(long c) when c >= 50_000 -> 0L;\n        case PagoEfectivo(long c) -> 100L;\n        case PagoTarjeta(String f, int cuotas, long c) when cuotas > 6 -> (c * 5) / 100;\n        case PagoTarjeta(String f, int cuotas, long c) -> (c * 2) / 100;\n    };\n}',
      }],
      active: 'DemoPatternMatching.java',
      output: {
        cmd: 'javac DemoPatternMatching.java && java DemoPatternMatching',
        lines: ['Efectivo alto: 0', 'Tarjeta 12 cuotas: 5000', 'Tarjeta 3 cuotas: 2000'],
      },
    },
  ],
};

export const J01_ENUM: LiveCodeConfig = {
  title: 'Java 25: enums enriquecidos con reglas de negocio',
  steps: [
    {
      caption: 'Error típico: guardar estados como String ("ENTREGDO" mal escrito) o repetir if(estado.equals("PAGADO")) por todo el proyecto.',
      files: [{
        name: 'EstadoString.java',
        code: '// MAL: un error tipográfico pasa la compilación y rompe en producción\nString estado = "ENTREGDO";\nboolean cancelable = estado.equals("CREADO") || estado.equals("PAGADO");',
      }],
      active: 'EstadoString.java',
      output: {
        cmd: 'Riesgo en runtime',
        lines: ['✘ "ENTREGDO" nunca coincide con "ENTREGADO"'],
      },
    },
    {
      caption: 'Solución: el enum EstadoPedido concentra sus atributos (cancelable, reembolsable) en un solo lugar verificado por el compilador.',
      files: [{
        name: 'DemoEnum.java',
        code: 'enum EstadoPedido {\n    CREADO(true, false), PAGADO(true, true), ENVIADO(false, true), ENTREGADO(false, false);\n    private final boolean cancelable;\n    private final boolean reembolsable;\n    EstadoPedido(boolean c, boolean r) { this.cancelable = c; this.reembolsable = r; }\n    boolean esCancelable() { return cancelable; }\n}',
      }],
      active: 'DemoEnum.java',
      output: {
        cmd: 'javac DemoEnum.java && java DemoEnum',
        lines: [
          'CREADO -> cancelable=true, reembolso=false',
          'PAGADO -> cancelable=true, reembolso=true',
          'ENVIADO -> cancelable=false, reembolso=true',
          'ENTREGADO -> cancelable=false, reembolso=false',
        ],
      },
    },
  ],
};

export const J01_INMUTABILIDAD: LiveCodeConfig = {
  title: 'Java 25: inmutabilidad real en records con colecciones',
  steps: [
    {
      caption: 'Error típico: un record con List<String> solo hace final la referencia; si alguien muta el ArrayList externo, altera el pedido por dentro.',
      files: [{
        name: 'RecordVulnerable.java',
        code: 'record PedidoMalo(String id, List<String> items) {}\nList<String> carrito = new ArrayList<>(List.of("CAF-001"));\nPedidoMalo p = new PedidoMalo("PED-10", carrito);\ncarrito.add("HACK-999"); // ¡Alteró p.items() desde afuera!',
      }],
      active: 'RecordVulnerable.java',
      output: {
        cmd: 'Inmutabilidad rota',
        lines: ['✘ p.items() ahora contiene [CAF-001, HACK-999]'],
      },
    },
    {
      caption: 'Solución: en el constructor compacto copiar con List.copyOf(items) para blindar el record contra mutaciones externas.',
      files: [{
        name: 'DemoInmutabilidad.java',
        code: 'record PedidoInmutable(String id, List<String> items) {\n    PedidoInmutable {\n        items = List.copyOf(items);\n    }\n}',
      }],
      active: 'DemoInmutabilidad.java',
      output: {
        cmd: 'javac DemoInmutabilidad.java && java DemoInmutabilidad',
        lines: [
          'Carrito externo: [CAF-001, PAN-002, HACK-999]',
          'Pedido protegido: [CAF-001, PAN-002]',
        ],
      },
    },
  ],
};

export const J01_ANIDADAS: LiveCodeConfig = {
  title: 'Java 25: static class anidada vs inner class (fuga de this$0)',
  steps: [
    {
      caption: 'Error típico: una clase anidada sin static guarda un puntero oculto this$0 hacia el objeto padre, reteniendo memoria que ya no necesitas.',
      files: [{
        name: 'InnerFuga.java',
        code: 'class PedidoGrande {\n    private final byte[] adjunto = new byte[10_000_000];\n    class Resumen { /* ¡Sin static retiene this$0 con los 10 MB! */ }\n}',
      }],
      active: 'InnerFuga.java',
      output: {
        cmd: 'Campos ocultos en inner class',
        lines: ['✘ El compilador inyecta un campo sintético this$0 que impide liberar el padre'],
      },
    },
    {
      caption: 'Solución: declarar static class Resumen elimina el puntero oculto y deja solo los campos explícitos.',
      files: [{
        name: 'DemoAnidadas.java',
        code: 'class PedidoConAnidada {\n    static class Resumen {\n        private final String texto;\n        Resumen(String id, long totalCentavos) {\n            this.texto = id + " -> " + totalCentavos + " centavos";\n        }\n    }\n}',
      }],
      active: 'DemoAnidadas.java',
      output: {
        cmd: 'javac DemoAnidadas.java && java DemoAnidadas',
        lines: ['PED-55 -> 29800 centavos', 'Campos declarados en Resumen: 1'],
      },
    },
  ],
};
