import { LiveCodeConfig } from './codigo-vivo-model';

// Las salidas provienen de la ejecución real con flutter test.

export const FLT6_GRAPHQL: LiveCodeConfig = {
  title: 'GraphQL en Flutter: pedir solo los campos necesarios y detectar errors con HTTP 200',
  steps: [
    {
      caption: 'Una consulta GraphQL viaja por POST /graphql con query y variables en JSON.',
      files: [{ name: 'graphql_client.dart', code: "req.write(jsonEncode({'query': query, 'variables': variables}));" }],
      active: 'graphql_client.dart',
      output: { cmd: 'flutter test test/aurora_m6_graphql_test.dart', lines: ['00:00 +0: M6 GraphQL: consulta tipada y captura de errors con HTTP 200'] },
    },
    {
      caption: 'En GraphQL un error de campo vuelve con HTTP 200 dentro de errors; siempre hay que revisarlo.',
      files: [{ name: 'graphql_client.dart', code: "if (errores != null && errores.isNotEmpty) {\n  throw GraphQLException(errores.first['message']);\n}" }],
      active: 'graphql_client.dart',
      output: { cmd: 'flutter test test/aurora_m6_graphql_test.dart', lines: ['00:00 +1: All tests passed!'] },
    },
  ],
};

export const FLT9_CUSTOMPAINTER: LiveCodeConfig = {
  title: 'CustomPainter: dibujar arcos en Canvas y evitar repintados con shouldRepaint',
  steps: [
    {
      caption: 'paint() dibuja el círculo base y el arco proporcional al progreso en el Canvas.',
      files: [{ name: 'anillo_progreso.dart', code: 'canvas.drawArc(Rect.fromCircle(center: centro, radius: radio), -math.pi / 2, 2 * math.pi * progreso, false, arco);' }],
      active: 'anillo_progreso.dart',
      output: { cmd: 'flutter test test/aurora_m9_custom_painter_test.dart', lines: ['00:00 +0: M9 CustomPainter: dibuja AnilloProgreso y controla shouldRepaint'] },
    },
    {
      caption: 'shouldRepaint devuelve false si progreso y color no cambiaron, ahorrando trabajo a la GPU.',
      files: [{ name: 'anillo_progreso.dart', code: 'bool shouldRepaint(covariant AnilloPainter oldDelegate) =>\n    oldDelegate.progreso != progreso || oldDelegate.color != color;' }],
      active: 'anillo_progreso.dart',
      output: { cmd: 'flutter test test/aurora_m9_custom_painter_test.dart', lines: ['00:00 +1: All tests passed!'] },
    },
  ],
};

export const FLT18_TIENDAS: LiveCodeConfig = {
  title: 'Publicación en tiendas: validar versión, buildNumber y bundleId antes de subir',
  steps: [
    {
      caption: 'El validador bloquea un bundleId .dev, un buildNumber repetido o una política sin HTTPS.',
      files: [{ name: 'validador_tienda.dart', code: "if (m.buildNumber <= m.ultimoBuildPublicado) {\n  errores.add('buildNumber debe superar al publicado');\n}" }],
      active: 'validador_tienda.dart',
      output: { cmd: 'flutter test test/aurora_m18_tiendas_test.dart', lines: ['00:00 +0: M18 Tiendas: aprueba release valido y bloquea build repetido o bundleId .dev', '00:00 +1: All tests passed!'] },
    },
  ],
};
