import { LiveCodeConfig } from './codigo-vivo-model';

export const FL17_UMP_CONSENTIMIENTO: LiveCodeConfig = {
  title: 'Flutter M17: consentimiento UMP/ATT e IDs de prueba seguros en Debug',
  steps: [
    {
      caption: 'Error típico: usar el ID de producción de AdMob mientras pruebas en el emulador genera tráfico inválido y suspende la cuenta.',
      files: [{
        name: 'ad_id_inseguro.dart',
        code: "// ✘ Peligro: ID real hardcodeado también cuando kDebugMode es true\nconst bannerId = 'ca-app-pub-9999999999999999/1111111111';",
      }],
      active: 'ad_id_inseguro.dart',
      output: {
        cmd: 'Ejecución en emulador Debug',
        lines: ['✘ Política AdMob infringida: impresiones de prueba con ID de producción'],
      },
    },
    {
      caption: 'Solución: devolver siempre el ID oficial de prueba en debug y exigir consentimiento UMP antes de solicitar anuncios.',
      files: [{
        name: 'config_anuncios.dart',
        code: "class ConfigAnuncios {\n  // En debug usa siempre los IDs oficiales de prueba para evitar baneo de AdMob\n  static String bannerUnitId({bool debug = kDebugMode}) {\n    if (debug) {\n      return 'ca-app-pub-3940256099942544/6300978111';\n    }\n    return const String.fromEnvironment(\n      'ADMOB_BANNER_ID',\n      defaultValue: 'ca-app-pub-3940256099942544/6300978111',\n    );\n  }\n}",
      }],
      active: 'config_anuncios.dart',
      output: {
        cmd: 'flutter test test/aurora_m17_anuncios_test.dart',
        lines: ['✔ ID oficial de prueba activo en Debug: ca-app-pub-3940256099942544/6300978111'],
      },
    },
  ],
};

export const FL17_BANNER_ALTURA_FIJA: LiveCodeConfig = {
  title: 'Flutter M17: reservar 50 dp fijos para evitar saltos de layout (CLS)',
  steps: [
    {
      caption: 'Error típico: insertar el banner solo cuando termina de descargar desplaza botones 50 dp y provoca clics accidentales.',
      files: [{
        name: 'banner_con_salto.dart',
        code: '// ✘ Mientras carga devuelve altura 0; al llegar el anuncio empuja toda la pantalla\nreturn anuncioListo ? SizedBox(height: 50, child: adWidget) : const SizedBox.shrink();',
      }],
      active: 'banner_con_salto.dart',
      output: {
        cmd: 'Renderizado al segundo 2',
        lines: ['✘ Layout shift de 50 dp justo cuando el usuario tocaba "Pagar"'],
      },
    },
    {
      caption: 'Solución: reservar SizedBox(height: 50) desde el primer frame cuando hay consentimiento y el usuario no es Aurora Club.',
      files: [{
        name: 'config_anuncios.dart',
        code: "// Altura fija 50 dp reserva espacio desde el frame 1 evitando saltos de layout (CLS)\nreturn SizedBox(\n  height: 50,\n  width: double.infinity,\n  child: DecoratedBox(\n    decoration: BoxDecoration(\n      color: Theme.of(context).colorScheme.surfaceContainerLow,\n    ),\n    child: Center(child: Text('Banner Ads (${ConfigAnuncios.bannerUnitId()})')),\n  ),\n);",
      }],
      active: 'config_anuncios.dart',
      output: {
        cmd: 'flutter test test/aurora_m17_anuncios_test.dart',
        lines: ['✔ ContenedorBannerSeguro mantiene exactamente 50.0 dp sin saltos'],
      },
    },
  ],
};

export const FL17_INTERSTICIAL_FRECUENCIA: LiveCodeConfig = {
  title: 'Flutter M17: control de frecuencia en intersticiales sin bloquear la navegación',
  steps: [
    {
      caption: 'Error típico: lanzar un anuncio a pantalla completa en cada cambio de vista frustra al usuario y dispara desinstalaciones.',
      files: [{
        name: 'intersticial_abusivo.dart',
        code: '// ✘ Sin enfriamiento ni verificación de precarga: interrumpe cada clic\nvoid alAbrirDetalle() {\n  mostrarIntersticial(); // puede haberse mostrado hace 15 segundos\n}',
      }],
      active: 'intersticial_abusivo.dart',
      output: {
        cmd: 'Navegación rápida entre productos',
        lines: ['✘ 3 anuncios de pantalla completa en menos de 60 segundos'],
      },
    },
    {
      caption: 'Solución: validar consentimiento, anuncio precargado y ventana mínima de enfriamiento en ConfigAnuncios.puedeMostrarIntersticial.',
      files: [{
        name: 'config_anuncios.dart',
        code: "static bool puedeMostrarIntersticial({\n  required bool consentimientoUmpAceptado,\n  required bool anuncioPrecargado,\n  required DateTime? ultimoMostrado,\n  required DateTime ahora,\n  Duration enfriamiento = const Duration(minutes: 3),\n}) {\n  if (!consentimientoUmpAceptado || !anuncioPrecargado) return false;\n  if (ultimoMostrado == null) return true;\n  // Respeta al menos 3 minutos entre interrupciones a pantalla completa\n  return ahora.difference(ultimoMostrado) >= enfriamiento;\n}",
      }],
      active: 'config_anuncios.dart',
      output: {
        cmd: 'flutter test test/aurora_m17_anuncios_test.dart',
        lines: ['✔ Enfriamiento de 3 min bloquea intersticial tras 1 minuto (false)'],
      },
    },
  ],
};

export const FL17_SIN_ANUNCIOS_CLUB: LiveCodeConfig = {
  title: 'Flutter M17: ocultar y omitir anuncios inmediatamente para miembros Aurora Club',
  steps: [
    {
      caption: 'Error típico: seguir reservando hueco o pidiendo anuncios cuando el usuario ya pagó Aurora Club destruye la propuesta de valor.',
      files: [{
        name: 'anuncio_para_premium.dart',
        code: '// ✘ Ignora el estado de membresía y sigue mostrando publicidad al suscriptor\nbody: Column(children: [CatalogoLista(), ContenedorBannerSiempreVisible()])',
      }],
      active: 'anuncio_para_premium.dart',
      output: {
        cmd: 'Usuario con auroraClubActivo = true',
        lines: ['✘ Banner visible de 50 dp para cliente que pagó "Sin anuncios"'],
      },
    },
    {
      caption: 'Solución: comprobar esAuroraClub || !consentimientoUmpAceptado al inicio de build y devolver const SizedBox.shrink().',
      files: [{
        name: 'config_anuncios.dart',
        code: "@override\nWidget build(BuildContext context) {\n  // Ocultar publicidad de inmediato si el usuario tiene membresía Aurora Club\n  if (esAuroraClub || !consentimientoUmpAceptado) {\n    return const SizedBox.shrink();\n  }\n  return const SizedBox(height: 50, width: double.infinity);\n}",
      }],
      active: 'config_anuncios.dart',
      output: {
        cmd: 'flutter test test/aurora_m17_anuncios_test.dart',
        lines: ['✔ Altura verificada en WidgetTester para Aurora Club: 0.0 dp'],
      },
    },
  ],
};
