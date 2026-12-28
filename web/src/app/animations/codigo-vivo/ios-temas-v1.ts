import { LiveCodeConfig } from './codigo-vivo-model';

// Las salidas provienen de la ejecución real con swift test en Apple Swift 6.

export const IOS10_LOCALIZACION: LiveCodeConfig = {
  title: 'Localización: formatear moneda y textos según el Locale del usuario',
  steps: [
    {
      caption: 'Decimal.FormatStyle.Currency adapta símbolo y separadores al Locale sin concatenar cadenas.',
      files: [{ name: 'TemasExtra.swift', code: 'monto.formatted(.currency(code: moneda).locale(Locale(identifier: localeId)))' }],
      active: 'TemasExtra.swift',
      output: { cmd: 'swift test --filter localizacionFormateaMonedaPorLocale', lines: ['✔ Test localizacionFormateaMonedaPorLocale() passed after 0.001 seconds.'] },
    },
  ],
};

export const IOS10_INSTRUMENTS: LiveCodeConfig = {
  title: 'Instruments: marcar intervalos con OSSignposter y bajar de O(n²) a O(n)',
  steps: [
    {
      caption: 'OSSignposter publica intervalos visibles en Instruments (Points of Interest y Time Profiler).',
      files: [{ name: 'TemasExtra.swift', code: 'let estado = signposter.beginInterval("contarDuplicados")\ndefer { signposter.endInterval("contarDuplicados", estado) }' }],
      active: 'TemasExtra.swift',
      output: { cmd: 'swift test --filter instrumentsCuentaDuplicadosConSignposter', lines: ['✔ Test instrumentsCuentaDuplicadosConSignposter() passed after 0.001 seconds.'] },
    },
  ],
};

export const IOS11_STOREKIT: LiveCodeConfig = {
  title: 'StoreKit 2: comprobar revocación y fecha de expiración antes de dar acceso',
  steps: [
    {
      caption: 'Una suscripción solo está activa si no fue revocada y su fecha de expiración es futura.',
      files: [{ name: 'TemasExtra.swift', code: 'public func suscripcionActiva(_ tx: TransaccionLocal, ahora: Date) -> Bool {\n    tx.revocadaEn == nil && tx.expiraEn > ahora\n}' }],
      active: 'TemasExtra.swift',
      output: { cmd: 'swift test --filter storeKitValidaExpiracionYRevocacion', lines: ['✔ Test storeKitValidaExpiracionYRevocacion() passed after 0.001 seconds.'] },
    },
  ],
};

export const IOS11_CI: LiveCodeConfig = {
  title: 'CI para iOS: validar que el flujo corre en macOS con swift test y xcodebuild',
  steps: [
    {
      caption: 'Un workflow de iOS exige runner macOS y pasos automáticos de pruebas y compilación.',
      files: [{ name: 'ios-ci.yml', code: 'runs-on: macos-15\nsteps:\n  - run: swift test\n  - run: xcodebuild -scheme Ruta build' }],
      active: 'ios-ci.yml',
      output: { cmd: 'swift test --filter ciValidaPasosObligatorios', lines: ['✔ Test ciValidaPasosObligatorios() passed after 0.001 seconds.'] },
    },
  ],
};

export const IOS12_SIGN_IN_APPLE: LiveCodeConfig = {
  title: 'Sign in with Apple: conservar nombre y correo del primer inicio de sesión',
  steps: [
    {
      caption: 'Apple solo entrega nombre y email la primera vez; en inicios posteriores llegan en nil.',
      files: [{ name: 'TemasExtra.swift', code: 'PerfilApple(userId: nuevoUserId, nombre: nuevoNombre ?? existente?.nombre, email: nuevoEmail ?? existente?.email)' }],
      active: 'TemasExtra.swift',
      output: { cmd: 'swift test --filter signInWithAppleConservaNombreEnSegundoLogin', lines: ['✔ Test signInWithAppleConservaNombreEnSegundoLogin() passed after 0.001 seconds.'] },
    },
  ],
};

export const IOS12_PUSH: LiveCodeConfig = {
  title: 'Notificaciones push (APNs): convertir el token a hex y decodificar aps',
  steps: [
    {
      caption: 'El token binario de APNs se formatea a hexadecimal y el JSON incluye aps y datos propios.',
      files: [{ name: 'TemasExtra.swift', code: 'data.map { String(format: "%02x", $0) }.joined()' }],
      active: 'TemasExtra.swift',
      output: { cmd: 'swift test --filter pushFormateaTokenHexYDecodificaPayload', lines: ['✔ Test pushFormateaTokenHexYDecodificaPayload() passed after 0.001 seconds.'] },
    },
  ],
};

export const IOS13_WIDGETS: LiveCodeConfig = {
  title: 'WidgetKit: precalcular entradas horarias en el TimelineProvider',
  steps: [
    {
      caption: 'El widget no ejecuta red en vivo; recibe una línea de tiempo con entradas fechadas.',
      files: [{ name: 'TemasExtra.swift', code: '(0..<max(1, horas)).map { h in EntradaWidget(fecha: inicio.addingTimeInterval(Double(h) * 3600), pendientes: pendientes) }' }],
      active: 'TemasExtra.swift',
      output: { cmd: 'swift test --filter widgetGeneraLineaDeTiempoHoraria', lines: ['✔ Test widgetGeneraLineaDeTiempoHoraria() passed after 0.001 seconds.'] },
    },
  ],
};

export const IOS13_MAPAS: LiveCodeConfig = {
  title: 'MapKit y CoreLocation: calcular distancias geodésicas reales en metros',
  steps: [
    {
      caption: 'CLLocation.distance(from:) mide la distancia real entre dos coordenadas geográficas.',
      files: [{ name: 'TemasExtra.swift', code: 'let a = CLLocation(latitude: desde.latitude, longitude: desde.longitude)\nreturn Int(a.distance(from: b).rounded())' }],
      active: 'TemasExtra.swift',
      output: { cmd: 'swift test --filter coreLocationCalculaDistanciaReal', lines: ['✔ Test coreLocationCalculaDistanciaReal() passed after 0.001 seconds.'] },
    },
  ],
};

export const IOS13_CAMARA: LiveCodeConfig = {
  title: 'Cámara y PhotosUI: decidir entre abrir cámara, pedir permiso o ir a Ajustes',
  steps: [
    {
      caption: 'Si el usuario denegó el permiso de cámara, la app debe guiarlo a Ajustes en vez de crashear.',
      files: [{ name: 'TemasExtra.swift', code: 'if autorizado { return .abrirCamara }\nif denegado { return .abrirAjustes }\nreturn .pedirPermiso' }],
      active: 'TemasExtra.swift',
      output: { cmd: 'swift test --filter camaraDecideAccionSegunPermiso', lines: ['✔ Test camaraDecideAccionSegunPermiso() passed after 0.001 seconds.'] },
    },
  ],
};

export const IOS14_COREML: LiveCodeConfig = {
  title: 'Core ML: preparar entradas en MLMultiArray y puntuar localmente',
  steps: [
    {
      caption: 'MLMultiArray empaqueta los atributos numéricos para inferencia en el dispositivo sin internet.',
      files: [{ name: 'TemasExtra.swift', code: 'let entrada = try MLMultiArray(shape: [2], dataType: .double)\nentrada[0] = NSNumber(value: distanciaKm)' }],
      active: 'TemasExtra.swift',
      output: { cmd: 'swift test --filter coreMLCalculaPuntajeConMLMultiArray', lines: ['✔ Test coreMLCalculaPuntajeConMLMultiArray() passed after 0.001 seconds.'] },
    },
  ],
};
