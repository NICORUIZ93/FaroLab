import { LiveCodeConfig } from './codigo-vivo-model';

export const J04_NIO2: LiveCodeConfig = {
  title: 'Java 25: NIO.2 moderno con Path, Files y UTF-8 explícito',
  steps: [
    {
      caption: 'Error típico: usar FileWriter o String.getBytes() sin Charset depende del sistema operativo y corrompe tildes y eñes entre Windows y Linux.',
      files: [{
        name: 'ArchivoSinCharset.java',
        code: '// MAL: usa el encoding por defecto de la plataforma si no indicas UTF-8\ntry (var fw = new FileWriter("notas.txt")) {\n    fw.write("Café Bogotá — Pedido #1 (ñ)");\n}',
      }],
      active: 'ArchivoSinCharset.java',
      output: {
        cmd: 'Portabilidad entre equipos',
        lines: ['✘ Caracteres corruptos (CafÃ© BogotÃ¡) al abrir en otro SO'],
      },
    },
    {
      caption: 'Solución: trabajar con Path, Files.writeString / readString y StandardCharsets.UTF_8 explícito.',
      files: [{
        name: 'DemoNio2.java',
        code: 'Files.writeString(archivo, "Café Bogotá — Pedido #1 (ñ)", StandardCharsets.UTF_8);\nString contenido = Files.readString(archivo, StandardCharsets.UTF_8);\nSystem.out.println("Archivo leído en UTF-8: " + contenido);',
      }],
      active: 'DemoNio2.java',
      output: {
        cmd: 'javac DemoNio2.java && java DemoNio2',
        lines: ['Archivo leído en UTF-8: Café Bogotá — Pedido #1 (ñ)'],
      },
    },
  ],
};

export const J04_FILES_LINES: LiveCodeConfig = {
  title: 'Java 25: procesar archivos grandes en streaming con Files.lines',
  steps: [
    {
      caption: 'Error típico: Files.readAllLines() carga el archivo entero en RAM; con un CSV de 2 GB provoca OutOfMemoryError.',
      files: [{
        name: 'CargaCompleta.java',
        code: '// MAL en archivos grandes: carga todas las líneas en una List<String>\nList<String> todas = Files.readAllLines(csvGigante, StandardCharsets.UTF_8);',
      }],
      active: 'CargaCompleta.java',
      output: {
        cmd: 'Archivo CSV de 2 GB con -Xmx512m',
        lines: ['✘ OutOfMemoryError: Java heap space'],
      },
    },
    {
      caption: 'Solución: abrir Files.lines(...) dentro de try-with-resources para procesar línea por línea en memoria constante y cerrar el descriptor.',
      files: [{
        name: 'DemoFilesLines.java',
        code: 'try (Stream<String> lineas = Files.lines(csv, StandardCharsets.UTF_8)) {\n    long total = lineas.skip(1).filter(l -> !l.isBlank())\n            .mapToLong(l -> Long.parseLong(l.split(",")[1])).sum();\n    System.out.println("Total CSV procesado en streaming: " + total + " centavos");\n}',
      }],
      active: 'DemoFilesLines.java',
      output: {
        cmd: 'javac DemoFilesLines.java && java DemoFilesLines',
        lines: ['Total CSV procesado en streaming: 3460 centavos'],
      },
    },
  ],
};

export const J04_JSON_SEGURO: LiveCodeConfig = {
  title: 'Java 25: contratos JSON seguros con escape de caracteres',
  steps: [
    {
      caption: 'Error típico: concatenar texto del usuario dentro de JSON sin escapar rompe la estructura ante comillas (") o saltos de línea.',
      files: [{
        name: 'JsonRoto.java',
        code: 'String cliente = "Ana \\"La Jefe\\"\\nBogotá";\nString json = "{\\"cliente\\":\\"" + cliente + "\\"}"; // ¡JSON inválido!',
      }],
      active: 'JsonRoto.java',
      output: {
        cmd: 'Parser JSON receptor',
        lines: ['✘ SyntaxError: Unterminated string / Unexpected token en "La Jefe"'],
      },
    },
    {
      caption: 'Solución: escapar comillas, barras y saltos de línea mediante una función dedicada (o usar Jackson en Spring Boot).',
      files: [{
        name: 'DemoJsonSeguro.java',
        code: 'static String escaparJson(String texto) {\n    // Convierte " -> \\", \\ -> \\\\, \\n -> \\\\n\n}\nString jsonValido = "{\\"cliente\\":\\"" + escaparJson(clientePeligroso) + "\\"}";',
      }],
      active: 'DemoJsonSeguro.java',
      output: {
        cmd: 'javac DemoJsonSeguro.java && java DemoJsonSeguro',
        lines: ['Contrato JSON seguro: {"cliente":"Ana \\"La Jefe\\"\\nBogotá"}'],
      },
    },
  ],
};

export const J04_JAVA_TIME: LiveCodeConfig = {
  title: 'Java 25: fechas y zonas horarias exactas con java.time (UTC -> ZonedDateTime)',
  steps: [
    {
      caption: 'Error típico: usar LocalDateTime.now() para pagos o eventos pierde la zona horaria y desordena registros entre servidores.',
      files: [{
        name: 'FechaSinZona.java',
        code: '// MAL: no dice si son las 13:30 de Bogotá, Madrid o UTC\nLocalDateTime ahora = LocalDateTime.now();',
      }],
      active: 'FechaSinZona.java',
      output: {
        cmd: 'Servidor en AWS us-east-1 vs cliente en Colombia',
        lines: ['✘ Desfase silencioso de 5 horas al comparar pagos'],
      },
    },
    {
      caption: 'Solución: persistir siempre en Instant (UTC) y convertir con ZoneId explícito únicamente al mostrar al usuario.',
      files: [{
        name: 'DemoFechas.java',
        code: 'Instant pagoUtc = Instant.parse("2026-12-13T18:30:00Z");\nZonedDateTime bogota = pagoUtc.atZone(ZoneId.of("America/Bogota"));\nZonedDateTime madrid = pagoUtc.atZone(ZoneId.of("Europe/Madrid"));',
      }],
      active: 'DemoFechas.java',
      output: {
        cmd: 'javac DemoFechas.java && java DemoFechas',
        lines: [
          'Instante guardado en BD (UTC): 2026-12-13T18:30:00Z',
          'Hora cliente Bogotá: 2026-12-13T13:30:00-05:00',
          'Hora operador Madrid: 2026-12-13T19:30:00+01:00',
        ],
      },
    },
  ],
};

export const J04_BIGDECIMAL: LiveCodeConfig = {
  title: 'Java 25: dinero y tasas exactas con BigDecimal("texto") y RoundingMode',
  steps: [
    {
      caption: 'Error típico: pasar un double a new BigDecimal(0.1) hereda la inexactitud binaria de IEEE 754 con 55 decimales basura.',
      files: [{
        name: 'DecimalBinario.java',
        code: 'BigDecimal malo = new BigDecimal(0.1); // ¡Peligro!\nSystem.out.println(malo);',
      }],
      active: 'DecimalBinario.java',
      output: {
        cmd: 'Salida real en JVM',
        lines: ['✘ 0.1000000000000000055511151231257827021181583404541015625'],
      },
    },
    {
      caption: 'Solución: construir siempre desde String (new BigDecimal("0.1")) y fijar escala con setScale(2, RoundingMode.HALF_EVEN).',
      files: [{
        name: 'DemoBigDecimal.java',
        code: 'BigDecimal desdeString = new BigDecimal("0.1");\nBigDecimal base = new BigDecimal("149.90");\nBigDecimal iva = base.multiply(new BigDecimal("0.19")).setScale(2, RoundingMode.HALF_EVEN);',
      }],
      active: 'DemoBigDecimal.java',
      output: {
        cmd: 'javac DemoBigDecimal.java && java DemoBigDecimal',
        lines: [
          'new BigDecimal(0.1):   0.1000000000000000055511151231257827021181583404541015625',
          'new BigDecimal("0.1"): 0.1',
          'IVA 19% (HALF_EVEN):   28.48',
          'Total exacto:          178.38',
        ],
      },
    },
  ],
};

export const J04_REGEX: LiveCodeConfig = {
  title: 'Java 25: expresiones regulares eficientes con Pattern precompilado',
  steps: [
    {
      caption: 'Error típico: llamar String.matches() dentro de un bucle compila la expresión regular en cada iteración desperdiciando CPU.',
      files: [{
        name: 'RegexEnBucle.java',
        code: '// MAL: String.matches() recompila el autómata cada vez\nfor (String sku : millonesDeSkus) {\n    sku.matches("^[A-Z]{3}-\\\\d{3}$");\n}',
      }],
      active: 'RegexEnBucle.java',
      output: {
        cmd: 'Bajo millones de registros',
        lines: ['✘ Miles de objetos Pattern desechados en GC cada segundo'],
      },
    },
    {
      caption: 'Solución: precompilar una sola vez como constante static final Pattern (thread-safe) y reutilizar .matcher(candidato).matches().',
      files: [{
        name: 'DemoRegex.java',
        code: 'private static final Pattern SKU_PATTERN = Pattern.compile("^[A-Z]{3}-\\\\d{3}$");\n\nboolean valido = SKU_PATTERN.matcher(candidato).matches();',
      }],
      active: 'DemoRegex.java',
      output: {
        cmd: 'javac DemoRegex.java && java DemoRegex',
        lines: [
          'CAF-001 -> VÁLIDO',
          'PAN-120 -> VÁLIDO',
          'caf-001 -> RECHAZADO',
          'CAF001 -> RECHAZADO',
        ],
      },
    },
  ],
};
