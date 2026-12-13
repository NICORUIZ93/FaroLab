import { LiveCodeConfig } from './codigo-vivo-model';

export const J02_COLECCIONES: LiveCodeConfig = {
  title: 'Java 25: elegir entre List, Set y Map según el acceso real',
  steps: [
    {
      caption: 'Error típico: buscar precios por SKU recorriendo un List con un for cada vez vuelve la consulta O(n) y no impide duplicados en catálogos.',
      files: [{
        name: 'CatalogoLento.java',
        code: '// MAL: buscar por SKU en una lista recorre todos los elementos\nfor (Producto p : listaProductos) {\n    if (p.sku().equals("CAF-001")) return p.precio();\n}',
      }],
      active: 'CatalogoLento.java',
      output: {
        cmd: 'Costo con 100.000 productos',
        lines: ['✘ Hasta 100.000 comparaciones por consulta + permite SKUs repetidos'],
      },
    },
    {
      caption: 'Solución: List para orden/duplicados (carrito), LinkedHashSet para unicidad (SKUs) y HashMap para acceso O(1) por clave.',
      files: [{
        name: 'DemoColecciones.java',
        code: 'List<String> carrito = new ArrayList<>(List.of("CAF-001", "PAN-002", "CAF-001"));\nSet<String> skusUnicos = new LinkedHashSet<>(carrito);\nMap<String, Long> catalogoPrecios = new HashMap<>(Map.of("CAF-001", 1490L, "PAN-002", 850L));',
      }],
      active: 'DemoColecciones.java',
      output: {
        cmd: 'javac DemoColecciones.java && java DemoColecciones',
        lines: [
          'List (con orden y duplicados): [CAF-001, PAN-002, CAF-001]',
          'Set (SKUs únicos): [CAF-001, PAN-002]',
          'Map O(1) CAF-001: 1490 centavos',
        ],
      },
    },
  ],
};

export const J02_EQUALS_HASHCODE: LiveCodeConfig = {
  title: 'Java 25: equals/hashCode y el peligro de claves mutables en HashMap',
  steps: [
    {
      caption: 'Error típico: mutar un campo de la clave después de hacer map.put() cambia su hashCode y vuelve el valor ilocalizable en el HashMap.',
      files: [{
        name: 'ClaveRota.java',
        code: 'ClaveMutable clave = new ClaveMutable("CAF-001");\nmapaRoto.put(clave, 1490L);\nclave.codigo = "CAF-999"; // ¡Cambió el hashCode estando dentro del Map!\nmapaRoto.get(clave); // devuelve null aunque el objeto está adentro',
      }],
      active: 'ClaveRota.java',
      output: {
        cmd: 'Búsqueda en HashMap tras mutar clave',
        lines: ['✘ Tras mutar la clave (hashCode cambió): null'],
      },
    },
    {
      caption: 'Solución: usar String o record inmutables como clave de Map/Set para garantizar equals() y hashCode() estables de por vida.',
      files: [{
        name: 'DemoClaveMutable.java',
        code: 'record ClaveSku(String codigo) {}\n\nMap<ClaveSku, Long> mapaSeguro = new HashMap<>();\nmapaSeguro.put(new ClaveSku("CAF-001"), 1490L);\nSystem.out.println("Con record inmutable: " + mapaSeguro.get(new ClaveSku("CAF-001")));',
      }],
      active: 'DemoClaveMutable.java',
      output: {
        cmd: 'javac DemoClaveMutable.java && java DemoClaveMutable',
        lines: [
          'Tras mutar la clave (hashCode cambió): null',
          'Con record inmutable: 1490',
        ],
      },
    },
  ],
};

export const J02_EXCEPCIONES: LiveCodeConfig = {
  title: 'Java 25: excepciones de dominio y cierre seguro con try-with-resources',
  steps: [
    {
      caption: 'Error típico: atrapar Exception y hacer printStackTrace() oculta errores y olvidar cerrar recursos en finally deja descriptores abiertos.',
      files: [{
        name: 'RecursoAbierto.java',
        code: '// MAL: si despachar() lanza excepción, lector.close() nunca corre\nLectorInventario lector = new LectorInventario("bodega-norte");\nlector.despachar("CAF-001", 10, 4);\nlector.close(); // inalcanzable ante fallo',
      }],
      active: 'RecursoAbierto.java',
      output: {
        cmd: 'Fuga de recursos en ejecución',
        lines: ['✘ Recurso nunca cerrado + pérdida del error de negocio'],
      },
    },
    {
      caption: 'Solución: declarar AutoCloseable en try (...) para garantizar close() automático incluso cuando StockInsuficienteException se lanza.',
      files: [{
        name: 'DemoExcepciones.java',
        code: 'try (LectorInventario lector = new LectorInventario("bodega-norte")) {\n    lector.despachar("CAF-001", 10, 4);\n} catch (StockInsuficienteException ex) {\n    System.out.println("Error de dominio capturado: " + ex.getMessage());\n}',
      }],
      active: 'DemoExcepciones.java',
      output: {
        cmd: 'javac DemoExcepciones.java && java DemoExcepciones',
        lines: [
          'Abriendo recurso: bodega-norte',
          'Cerrando recurso automáticamente: bodega-norte',
          'Error de dominio capturado: Sin stock para CAF-001: pediste 10, disponible 4',
        ],
      },
    },
  ],
};

export const J02_GENERICOS: LiveCodeConfig = {
  title: 'Java 25: genéricos seguros y regla PECS (? extends / ? super)',
  steps: [
    {
      caption: 'Error típico: declarar List<Number> impide pasar List<Integer> o List<Double> porque los genéricos en Java son invariantes.',
      files: [{
        name: 'InvarianzaMala.java',
        code: '// MAL: List<Integer> NO es subtipo de List<Number>\nstatic double sumar(List<Number> numeros) { ... }\nsumar(List.of(2, 5)); // Error de compilación',
      }],
      active: 'InvarianzaMala.java',
      output: {
        cmd: 'javac InvarianzaMala.java',
        lines: ['✘ error: incompatible types: List<Integer> cannot be converted to List<Number>'],
      },
    },
    {
      caption: 'Solución: aplicar PECS (Producer Extends, Consumer Super) con List<? extends Number> para leer y List<? super Integer> para escribir.',
      files: [{
        name: 'DemoGenericosPecs.java',
        code: 'static double sumar(List<? extends Number> numeros) {\n    double total = 0;\n    for (Number n : numeros) total += n.doubleValue();\n    return total;\n}\nstatic void agregarEnteros(List<? super Integer> destino) {\n    destino.add(10); destino.add(20);\n}',
      }],
      active: 'DemoGenericosPecs.java',
      output: {
        cmd: 'javac DemoGenericosPecs.java && java DemoGenericosPecs',
        lines: [
          'Primero: 2',
          'Cantidades actualizadas: [2, 5, 10, 20]',
          'Suma (Integer): 37.0',
          'Suma (Double): 23.4',
        ],
      },
    },
  ],
};
