import { LiveCodeConfig } from './codigo-vivo-model';

export const IOS11_VERSIONES: LiveCodeConfig = {
  title: 'Versión de marketing y número de compilación',
  steps: [
    {
      caption: 'La versión y la compilación se fijan en un archivo .xcconfig, y se comprueban leyendo la app ya compilada.',
      files: [{ name: 'Base.xcconfig', code: 'PRODUCT_BUNDLE_IDENTIFIER = com.farolab.rutatienda\nMARKETING_VERSION = 1.0\nCURRENT_PROJECT_VERSION = 1' }],
      active: 'Base.xcconfig',
      output: { cmd: 'plutil -p RutaTienda.app/Info.plist', lines: ['"CFBundleIdentifier" => "com.farolab.rutatienda"', '"CFBundleShortVersionString" => "1.0"', '"CFBundleVersion" => "1"'] },
    },
    {
      caption: 'Una configuración Staging cambia solo el identificador: las dos apps conviven en el mismo teléfono.',
      files: [{ name: 'Staging.xcconfig', code: '#include "Base.xcconfig"\nPRODUCT_BUNDLE_IDENTIFIER = com.farolab.rutatienda.staging' }],
      active: 'Staging.xcconfig',
      output: { cmd: 'plutil -p Staging-iphonesimulator/RutaTienda.app/Info.plist', lines: ['"CFBundleIdentifier" => "com.farolab.rutatienda.staging"'] },
    },
  ],
};

export const IOS11_ICONO: LiveCodeConfig = {
  title: 'Ícono de 1024 píxeles sin transparencia',
  steps: [
    {
      caption: 'Un contexto sin canal alfa produce el PNG que la tienda acepta.',
      files: [{ name: 'icono.swift', code: 'bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue' }],
      active: 'icono.swift',
      output: { cmd: 'sips -g pixelWidth -g pixelHeight -g hasAlpha icono.png', lines: ['pixelWidth: 1024', 'pixelHeight: 1024', 'hasAlpha: no'] },
    },
    {
      caption: 'Con canal alfa la imagen se ve igual de azul, pero la regla de la tienda se rompe.',
      files: [{ name: 'icono.swift', code: 'bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue' }],
      active: 'icono.swift',
      output: { cmd: 'sips -g hasAlpha icono-con-alfa.png', lines: ['hasAlpha: yes'] },
    },
  ],
};

export const IOS11_FIRMA: LiveCodeConfig = {
  title: 'Archivar sin cuenta: hasta dónde se llega',
  steps: [
    {
      caption: 'El archivo se crea sin firmar; codesign confirma que no tiene firma.',
      files: [{ name: 'terminal', code: 'xcodebuild archive -project RutaTienda.xcodeproj -scheme RutaTienda \\\n  -destination \'generic/platform=iOS\' -archivePath build/RutaTienda.xcarchive \\\n  CODE_SIGNING_ALLOWED=NO' }],
      active: 'terminal',
      output: { cmd: 'codesign -dv RutaTienda.app', lines: ['ARCHIVE SUCCEEDED', 'code object is not signed at all'] },
    },
    {
      caption: 'Exportar para la tienda exige un equipo de desarrollo: sin cuenta, aquí se detiene.',
      files: [{ name: 'ExportOptions.plist', code: '<key>method</key>\n<string>app-store-connect</string>' }],
      active: 'ExportOptions.plist',
      output: { cmd: 'xcodebuild -exportArchive …', lines: ['error: exportArchive No Team Found in Archive', 'EXPORT FAILED'] },
    },
  ],
};

export const IOS11_PRIVACIDAD: LiveCodeConfig = {
  title: 'Manifiesto de privacidad validado',
  steps: [
    {
      caption: 'El manifiesto es una lista de propiedades: plutil la valida y la carpeta de la app la incluye sola.',
      files: [{ name: 'PrivacyInfo.xcprivacy', code: '<key>NSPrivacyTracking</key>\n<false/>' }],
      active: 'PrivacyInfo.xcprivacy',
      output: { cmd: 'plutil -lint PrivacyInfo.xcprivacy', lines: ['App/PrivacyInfo.xcprivacy: OK'] },
    },
    {
      caption: 'Una etiqueta sin cerrar y el archivo deja de ser válido; mejor saberlo antes de subir.',
      files: [{ name: 'PrivacyInfo.xcprivacy', code: '<key>NSPrivacyTracking</key>\n<false>' }],
      active: 'PrivacyInfo.xcprivacy',
      output: { cmd: 'plutil -lint PrivacyInfo.xcprivacy', lines: ['App/PrivacyInfo.xcprivacy: (Encountered non-empty <false> on line 5)'] },
    },
  ],
};
