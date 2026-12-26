import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SAV11_WIDGETS: LiveCodeConfig = {
  title: 'El pedido decide la tarjeta',
  steps: [
    {
      caption: 'Un pedido nuevo ofrece pagar y el toque llega a tu función.',
      files: [f('lib/pantalla/tarjeta_pedido.dart', ': FilledButton(', '    onPressed: alPagar,', "    child: const Text('Pagar')),")],
      active: 'lib/pantalla/tarjeta_pedido.dart',
      output: { cmd: 'flutter test test/tarjeta_test.dart', lines: ['+0: un pedido nuevo se puede pagar'] },
    },
    {
      caption: 'Las dos situaciones quedan comprobadas.',
      files: [f('lib/pantalla/tarjeta_pedido.dart', "trailing: pedido.pagado ? const Text('Pagado') : ...")],
      active: 'lib/pantalla/tarjeta_pedido.dart',
      output: { cmd: 'flutter test test/tarjeta_test.dart', lines: ['+2: All tests passed!'] },
    },
  ],
};

export const SAV11_CAPAS: LiveCodeConfig = {
  title: 'Del texto del servidor al objeto',
  steps: [
    {
      caption: 'La capa de datos convierte el JSON en pedidos.',
      files: [f('lib/datos/repositorio_api.dart', 'for (final j in jsonDecode(texto) as List) Pedido.desdeJson(j)')],
      active: 'lib/datos/repositorio_api.dart',
      output: { cmd: 'flutter test test/api_test.dart', lines: ['+0: convierte el JSON en pedidos'] },
    },
    {
      caption: 'Un 404 se trata como error.',
      files: [f('lib/datos/repositorio_api.dart', 'if (respuesta.statusCode != 200) throw HttpException(...);')],
      active: 'lib/datos/repositorio_api.dart',
      output: { cmd: 'flutter test test/api_test.dart', lines: ['+1: un 404 es un error, no una lista', '+2: All tests passed!'] },
    },
  ],
};

export const SAV11_OFFLINE: LiveCodeConfig = {
  title: 'Con red, sin red',
  steps: [
    {
      caption: 'Al descargar bien se guarda la copia.',
      files: [f('lib/estado/pedidos_store.dart', 'cache.writeAsStringSync(texto);')],
      active: 'lib/estado/pedidos_store.dart',
      output: { cmd: 'flutter test test/offline_test.dart', lines: ['+0: sin red muestra la última copia y lo avisa'] },
    },
    {
      caption: 'Sin red se muestra la copia y el aviso: la prueba lo confirma.',
      files: [f('lib/estado/pedidos_store.dart', '} on IOException {', '  sinConexion = true;', '  if (cache.existsSync()) pedidos = ...')],
      active: 'lib/estado/pedidos_store.dart',
      output: { cmd: 'flutter test test/offline_test.dart', lines: ['+1: All tests passed!'] },
    },
  ],
};
