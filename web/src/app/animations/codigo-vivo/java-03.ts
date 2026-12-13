import { LiveCodeConfig } from './codigo-vivo-model';

export const J03_LAMBDAS: LiveCodeConfig = {
  title: 'Java 25: lambdas e interfaces funcionales estándar (java.util.function)',
  steps: [
    {
      caption: 'Error típico: crear interfaces funcionales propias (ValidadorPrecio, Formateador) duplica contratos que ya vienen en el JDK.',
      files: [{
        name: 'InterfacesRedundantes.java',
        code: '// MAL: reinventar Predicate<T> y Function<T, R>\ninterface MiValidador { boolean validar(long x); }\ninterface MiFormateador { String formato(long x); }',
      }],
      active: 'InterfacesRedundantes.java',
      output: {
        cmd: 'Diseño de API',
        lines: ['✘ Incompatible con Stream.filter(), Optional.map() y APIs del JDK'],
      },
    },
    {
      caption: 'Solución: usar las cuatro piezas estándar: Predicate (filtra), Function (transforma), Consumer (consume) y Supplier (provee).',
      files: [{
        name: 'DemoLambdas.java',
        code: 'Predicate<Long> esVentaAlta = centavos -> centavos >= 10_000L;\nFunction<Long, String> formatear = c -> String.format("$%.2f", c / 100.0);\nConsumer<String> imprimir = msg -> System.out.println("Ticket -> " + msg);\nSupplier<String> moneda = () -> "COP";',
      }],
      active: 'DemoLambdas.java',
      output: {
        cmd: 'javac DemoLambdas.java && java DemoLambdas',
        lines: [
          '¿Venta alta?: true',
          'Ticket -> $149,00 COP',
        ],
      },
    },
  ],
};

export const J03_COMPOSICION: LiveCodeConfig = {
  title: 'Java 25: composición funcional con and, negate, andThen y compose',
  steps: [
    {
      caption: 'Error típico: confundir andThen con compose invierte el orden entre aplicar IVA y restar un cupón, cambiando el cobro final.',
      files: [{
        name: 'OrdenConfuso.java',
        code: '// andThen(despues): primero IVA, luego cupón -> 10000*1.19 - 500 = 11400\n// compose(antes):   primero cupón, luego IVA -> (10000-500)*1.19 = 11305',
      }],
      active: 'OrdenConfuso.java',
      output: {
        cmd: 'Diferencia contable',
        lines: ['✘ 95 centavos de descuadre por elegir compose() en lugar de andThen()'],
      },
    },
    {
      caption: 'Solución: encadenar predicados legibles (and/negate) y usar andThen() siguiendo el orden natural de lectura de izquierda a derecha.',
      files: [{
        name: 'DemoComposicionFuncional.java',
        code: 'Predicate<Long> rangoValido = esPositivo.and(menorQueTope);\nFunction<Long, Long> pipeline = aplicarIva19.andThen(restarCupon500);\nSystem.out.println("andThen: " + pipeline.apply(10_000L));',
      }],
      active: 'DemoComposicionFuncional.java',
      output: {
        cmd: 'javac DemoComposicionFuncional.java && java DemoComposicionFuncional',
        lines: [
          '¿10000 en rango?: true',
          'Fuera de rango (negate): true',
          'andThen (primero IVA, luego cupón): 11400',
          'compose (primero cupón, luego IVA): 11305',
        ],
      },
    },
  ],
};

export const J03_STREAMS: LiveCodeConfig = {
  title: 'Java 25: tuberías Stream declarativas y regla de un solo uso',
  steps: [
    {
      caption: 'Error típico: intentar reutilizar el mismo objeto Stream después de una operación terminal (count() o toList()) lanza IllegalStateException.',
      files: [{
        name: 'StreamReutilizado.java',
        code: 'Stream<VentaAurora> flujo = ventas.stream();\nflujo.count();   // operación terminal: cierra el flujo\nflujo.toList();  // ¡BOOM! IllegalStateException',
      }],
      active: 'StreamReutilizado.java',
      output: {
        cmd: 'Segunda operación terminal',
        lines: ['✘ IllegalStateException: stream has already been operated upon or closed'],
      },
    },
    {
      caption: 'Solución: crear un nuevo stream() por cada consulta y encadenar filter -> sorted -> map -> toList sin mutar listas externas.',
      files: [{
        name: 'DemoStreams.java',
        code: 'List<String> bebidasOrdenadas = ventas.stream()\n        .filter(v -> v.categoria().equals("Bebidas"))\n        .sorted(Comparator.comparingLong(VentaAurora::centavos).reversed())\n        .map(v -> v.sku() + " ($" + (v.centavos() / 100) + ")")\n        .toList();',
      }],
      active: 'DemoStreams.java',
      output: {
        cmd: 'javac DemoStreams.java && java DemoStreams',
        lines: [
          'Bebidas de mayor a menor: [CAF-001 ($149), TE-003 ($112)]',
          'Conteo inicial: 3',
          'Error al reutilizar Stream: stream has already been operated upon or closed',
        ],
      },
    },
  ],
};

export const J03_COLLECTORS: LiveCodeConfig = {
  title: 'Java 25: agrupaciones y reportes con groupingBy y summarizingLong',
  steps: [
    {
      caption: 'Error típico: mutar contadores y sumas en un HashMap fuera de stream().forEach() rompe el código si mañana paralelizas y dificulta la lectura.',
      files: [{
        name: 'ForEachMutable.java',
        code: '// MAL: estado mutable repartido en tres mapas distintos\nMap<String, Long> sumas = new HashMap<>();\nventas.forEach(v -> sumas.merge(v.categoria(), v.centavos(), Long::sum));',
      }],
      active: 'ForEachMutable.java',
      output: {
        cmd: 'Mantenimiento',
        lines: ['✘ Requiere otro bucle distinto para sacar conteo, máximo y promedio'],
      },
    },
    {
      caption: 'Solución: un solo collect(groupingBy(..., TreeMap::new, summarizingLong(...))) calcula conteo, suma, mínimo y máximo ordenado.',
      files: [{
        name: 'DemoCollectors.java',
        code: 'Map<String, LongSummaryStatistics> reporte = ventas.stream()\n        .collect(Collectors.groupingBy(\n                VentaCategoria::categoria,\n                TreeMap::new,\n                Collectors.summarizingLong(VentaCategoria::centavos)));',
      }],
      active: 'DemoCollectors.java',
      output: {
        cmd: 'javac DemoCollectors.java && java DemoCollectors',
        lines: [
          'Bebidas -> ventas=2, total=26100 centavos, max=14900',
          'Panadería -> ventas=2, total=11000 centavos, max=6500',
        ],
      },
    },
  ],
};

export const J03_OPTIONAL: LiveCodeConfig = {
  title: 'Java 25: Optional sin abusos y diferencia entre orElse y orElseGet',
  steps: [
    {
      caption: 'Error típico: llamar .get() directo o usar orElse(metodoCostoso()) ejecuta el fallback siempre, incluso cuando el SKU sí existe.',
      files: [{
        name: 'OptionalAnsioso.java',
        code: '// MAL: calcularPorDefecto() corre AUNQUE "CAF-001" sí exista en el mapa\nlong p = buscarPrecio("CAF-001").orElse(calcularPorDefecto("ansioso"));',
      }],
      active: 'OptionalAnsioso.java',
      output: {
        cmd: 'Ejecución inesperada',
        lines: ['✘ [evaluado fallback -> orElse ansioso] se ejecutó innecesariamente'],
      },
    },
    {
      caption: 'Solución: usar orElseGet(() -> ...) para evaluación perezosa y reservar Optional únicamente para valores de retorno.',
      files: [{
        name: 'DemoOptional.java',
        code: 'long presente = buscarPrecio("CAF-001").orElseGet(() -> calcularPorDefecto("perezoso"));\nlong ausente = buscarPrecio("INEXISTENTE").orElseGet(() -> calcularPorDefecto("SKU faltante"));',
      }],
      active: 'DemoOptional.java',
      output: {
        cmd: 'javac DemoOptional.java && java DemoOptional',
        lines: [
          '  [evaluado fallback -> orElse ansioso]',
          '  [evaluado fallback -> SKU faltante]',
          'Con orElseGet (presente): 1490',
          'Con orElseGet (ausente): 990',
        ],
      },
    },
  ],
};
