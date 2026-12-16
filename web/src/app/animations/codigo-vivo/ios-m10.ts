import { LiveCodeConfig } from './codigo-vivo-model';

export const IOS10_MEDICION: LiveCodeConfig = {
  title: 'Medir antes de optimizar',
  steps: [
    {
      caption: 'Primero se prueba que las dos versiones dan el mismo resultado; después se compara el tiempo con margen amplio.',
      files: [{ name: 'RepetidasTests.swift', code: '@Test func lasDosVersionesDanLoMismo() {\n    #expect(guiasRepetidasLento(datos) == guiasRepetidasRapido(datos))\n}\n@Test func elConjuntoEsMuchoMasRapido() {\n    let lento = reloj.measure { _ = guiasRepetidasLento(datos) }\n    let rapido = reloj.measure { _ = guiasRepetidasRapido(datos) }\n    #expect(lento > rapido * 10)\n}' }],
      active: 'RepetidasTests.swift',
      output: { cmd: 'swift test', lines: ['Test run with 2 tests in 0 suites passed'] },
    },
    {
      caption: 'Una «optimización» que cuenta otra cosa gana en tiempo pero la prueba de igualdad la detiene.',
      files: [{ name: 'Repetidas.swift', code: 'if vistas.insert(guia).inserted { repetidas += 1 }   // cuenta las nuevas' }],
      active: 'Repetidas.swift',
      output: { cmd: 'swift test', lines: ['↳   guiasRepetidasLento(datos) → 2000', '↳   guiasRepetidasRapido(datos) → 4000'] },
    },
  ],
};

export const IOS10_VOICEOVER: LiveCodeConfig = {
  title: 'VoiceOver: una fila, un elemento',
  steps: [
    {
      caption: 'El texto que se lee se calcula en una función, y esa función se prueba.',
      files: [{ name: 'Accesibilidad.swift', code: 'var partes = ["Envío \\(guia)", "para \\(destinatario)"]\nif fragil { partes.append("frágil") }\npartes.append(entregado ? "entregado" : "pendiente")' }],
      active: 'Accesibilidad.swift',
      output: { cmd: 'xcodebuild test', lines: ['Envío EN-4471, para Marta Rey, frágil, pendiente', 'Envío EN-4473, para Sara Paz, entregado'] },
    },
    {
      caption: 'Límite real: una prueba unitaria no ve el árbol de accesibilidad; eso se revisa con el Inspector.',
      files: [{ name: 'FilaEnvio.swift', code: '.accessibilityElement(children: .ignore)\n.accessibilityLabel(descripcionAccesible(...))\n.accessibilityAddTraits(.isButton)' }],
      active: 'FilaEnvio.swift',
      output: { cmd: 'xcodebuild test', lines: ['la fila se dibuja: true', 'elementos de accesibilidad que ve la prueba: 0'] },
    },
  ],
};

export const IOS10_DYNAMIC_TYPE: LiveCodeConfig = {
  title: 'Dynamic Type medido en el simulador',
  steps: [
    {
      caption: 'La misma vista crece con el tamaño de texto; una altura fija la recorta.',
      files: [{ name: 'Direccion.swift', code: 'Text("EN-4472 · Luis Pardo · Calle 45 # 12-30")\n    .frame(width: 200)            // crece\n    // .frame(width: 200, height: 40) → recorta' }],
      active: 'Direccion.swift',
      output: { cmd: 'xcodebuild test', lines: ['xSmall: alto 36', 'large: alto 43', 'xxxLarge: alto 86', 'accessibility3: alto 192', 'con frame(height: 40) → 40: el texto cabe: false'] },
    },
    {
      caption: 'Un tope detiene el crecimiento; @ScaledMetric hace crecer un cuadro con el texto.',
      files: [{ name: 'Insignia.swift', code: '@ScaledMetric(relativeTo: .body) private var lado = 20.0\n.dynamicTypeSize(...DynamicTypeSize.xxxLarge)' }],
      active: 'Insignia.swift',
      output: { cmd: 'xcodebuild test', lines: ['con tope, en xxxLarge y en accessibility3 el alto es el mismo: true', 'insignia en large: 20 puntos', 'insignia en accessibility3: 44 puntos'] },
    },
  ],
};

export const IOS10_CONTRASTE: LiveCodeConfig = {
  title: 'Contraste medido en los dos modos',
  steps: [
    {
      caption: 'La fórmula WCAG convierte «se ve bien» en un número; un escalón de gris cambia el resultado.',
      files: [{ name: 'Contraste.swift', code: 'return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)' }],
      active: 'Contraste.swift',
      output: { cmd: 'xcodebuild test', lines: ['gris #767676 sobre blanco: 4.54 a 1 · cumple 4,5: true', 'gris #777777 sobre blanco: 4.48 a 1 · cumple 4,5: false'] },
    },
    {
      caption: 'Un color fijo que pasa en modo claro puede fallar en el oscuro.',
      files: [{ name: 'ContrasteTests.swift', code: 'let gris = Color(red: 0.35, green: 0.35, blue: 0.35)\nfor modo in [ColorScheme.light, .dark] { /* dibujar y medir */ }' }],
      active: 'ContrasteTests.swift',
      output: { cmd: 'xcodebuild test', lines: ['light · contraste 7.0 · cumple 4,5: true', 'dark · contraste 3.0 · cumple 4,5: false'] },
    },
  ],
};
