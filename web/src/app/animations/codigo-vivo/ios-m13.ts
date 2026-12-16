import { LiveCodeConfig } from './codigo-vivo-model';

export const IOS13_ANIMACION: LiveCodeConfig = {
  title: 'Medir una animación en lugar de verla',
  steps: [
    {
      caption: 'Un resorte es una función del tiempo: se le pregunta el valor en cada instante.',
      files: [{ name: 'ResorteTests.swift', code: 'let resorte = Spring(duration: 0.5, bounce: 0.4)\nresorte.value(target: 1.0, time: 0.3)   // 1.094' }],
      active: 'ResorteTests.swift',
      output: { cmd: 'xcodebuild test', lines: ['t=0.1 s: 0.450', 't=0.3 s: 1.094', 't=1.0 s: 1.001'] },
    },
    {
      caption: 'Cuanto más rebote, más se pasa del destino; con rebote 0 nunca se pasa.',
      files: [{ name: 'ResorteTests.swift', code: 'for rebote in [0.0, 0.2, 0.4, 0.8] { … máximo … }' }],
      active: 'ResorteTests.swift',
      output: { cmd: 'cat salida-rebotes.txt', lines: ['rebote 0.0: máximo 1.000', 'rebote 0.4: máximo 1.095', 'rebote 0.8: máximo 1.526'] },
    },
    {
      caption: 'La decisión de animar o no vive en una función y se prueba: Reducir movimiento manda.',
      files: [{ name: 'Movimiento.swift', code: 'reducirMovimiento ? nil : .spring(duration: 0.4, bounce: 0.2)' }],
      active: 'Movimiento.swift',
      output: { cmd: 'cat salida-reducir.txt', lines: ['reducir movimiento activo → sin animación', 'reducir movimiento apagado → anima'] },
    },
  ],
};

export const IOS13_LAYOUT: LiveCodeConfig = {
  title: 'Un Layout propio medido con ImageRenderer',
  steps: [
    {
      caption: 'Las etiquetas pasan a la fila siguiente cuando se acaba el ancho: la altura crece en saltos.',
      files: [{ name: 'FilasDeEtiquetas.swift', code: 'if x > 0 && x + tamano.width > ancho {\n    x = 0\n    y += altoFila + espacio\n}' }],
      active: 'FilasDeEtiquetas.swift',
      output: { cmd: 'cat salida-etiquetas.txt', lines: ['ancho 900: alto 29', 'ancho 260: alto 103', 'ancho 160: alto 140'] },
    },
    {
      caption: 'Un HStack no cambia de fila: con poco ancho mantiene su alto y las etiquetas se salen.',
      files: [{ name: 'UnaFila.swift', code: 'HStack(spacing: 8) { … .fixedSize() }' }],
      active: 'UnaFila.swift',
      output: { cmd: 'cat salida-contra-hstack.txt', lines: ['ancho 900: Layout propio 29, HStack 29', 'ancho 160: Layout propio 140, HStack 29'] },
    },
    {
      caption: 'Si el diseño ignora el ancho ofrecido, la altura ya no cambia y la prueba falla.',
      files: [{ name: 'FilasDeEtiquetas.swift', code: 'colocar(ancho: .infinity, subviews: subviews)   // error' }],
      active: 'FilasDeEtiquetas.swift',
      output: { cmd: 'xcodebuild test', lines: ['XCTAssertGreaterThan failed: ("29") is not greater than ("29")', '** TEST FAILED **'] },
    },
  ],
};

export const IOS13_REPRESENTABLE: LiveCodeConfig = {
  title: 'UITextView dentro de SwiftUI: dos direcciones',
  steps: [
    {
      caption: 'De SwiftUI a UIKit: updateUIView lleva el cambio del modelo a la vista existente.',
      files: [{ name: 'CampoNotas.swift', code: 'func updateUIView(_ vista: UITextView, context: Context) {\n    if vista.text != texto { vista.text = texto }\n}' }],
      active: 'CampoNotas.swift',
      output: { cmd: 'cat salida-campo-1.txt', lines: ['UITextView encontrado: true', 'texto inicial en la vista: hola', 'tras cambiar el modelo: adiós'] },
    },
    {
      caption: 'De UIKit a SwiftUI: el coordinador copia lo escrito al Binding (aquí, la escritura se simuló).',
      files: [{ name: 'CampoNotas.swift', code: 'func textViewDidChange(_ vista: UITextView) {\n    texto.wrappedValue = vista.text\n}' }],
      active: 'CampoNotas.swift',
      output: { cmd: 'cat salida-campo-2.txt', lines: ['el modelo recibió: Entregar en portería'] },
    },
    {
      caption: 'Sin updateUIView el modelo cambia pero la vista se queda con el texto viejo.',
      files: [{ name: 'CampoNotas.swift', code: 'func updateUIView(_ vista: UITextView, context: Context) {\n}' }],
      active: 'CampoNotas.swift',
      output: { cmd: 'cat salida-campo-3.txt', lines: ['modelo: adiós, vista: hola'] },
    },
  ],
};

export const IOS13_UIKIT: LiveCodeConfig = {
  title: 'UIKit y SwiftUI mezclados sin romper el ciclo de vida',
  steps: [
    {
      caption: 'Un UIHostingController bien declarado como hijo recibe los avisos de ciclo de vida.',
      files: [{ name: 'PuenteUIKit.swift', code: 'addChild(hijo)\nview.addSubview(hijo.view)\nhijo.didMove(toParent: self)' }],
      active: 'PuenteUIKit.swift',
      output: { cmd: 'cat salida-puente-1.txt', lines: ['hijos de la pantalla: 1', 'el padre del anfitrión es la pantalla: true'] },
    },
    {
      caption: 'Un botón de UIKit dentro de SwiftUI avisa con una función; dos toques simulados llegan.',
      files: [{ name: 'ControlUIKit.swift', code: 'boton.addAction(UIAction { [weak self] _ in self?.alTocar() }, for: .touchUpInside)' }],
      active: 'ControlUIKit.swift',
      output: { cmd: 'cat salida-puente-2.txt', lines: ['botón de UIKit dentro de SwiftUI: true', 'toques recibidos en SwiftUI: 2'] },
    },
    {
      caption: 'Sin addChild la vista aparece pero el controlador no es hijo: error difícil de notar.',
      files: [{ name: 'PuenteUIKit.swift', code: 'view.addSubview(hijo.view)   // sin addChild ni didMove' }],
      active: 'PuenteUIKit.swift',
      output: { cmd: 'cat salida-puente-3.txt', lines: ['hijos de la pantalla: 0', 'la vista está dentro: true'] },
    },
  ],
};
