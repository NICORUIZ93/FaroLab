import { LiveCodeConfig } from './codigo-vivo-model';

export const IOS09_DOS_MARCOS: LiveCodeConfig = {
  title: 'Swift Testing y XCTest: la misma regla',
  steps: [
    {
      caption: 'Swift Testing marca con @Test y comprueba con #expect; require detiene la prueba si falla.',
      files: [{ name: 'TarifaTests.swift', code: '@Test func fragilSuma() {\n    #expect(costoEnvio(gramos: 300, fragil: true) == 6000)\n}' }],
      active: 'TarifaTests.swift',
      output: { cmd: 'swift test', lines: ['Test run with 4 tests in 1 suite passed'] },
    },
    {
      caption: 'Con un error en la regla, Swift Testing muestra el valor de cada subexpresión; XCTest solo los dos finales.',
      files: [{ name: 'Tarifa.swift', code: 'return 4000 + bloquesExtra * 1500 + (fragil ? 1000 : 0)   // error' }],
      active: 'Tarifa.swift',
      output: { cmd: 'swift test', lines: ['↳   costoEnvio(gramos: 300, fragil: true) → 5000', 'Expectation failed: costoEnvio(gramos: 300, fragil: true) == 6000', 'XCTAssertEqual failed: ("5000") is not equal to ("6000")'] },
    },
  ],
};

export const IOS09_PARAMETRIZADAS: LiveCodeConfig = {
  title: 'Pruebas parametrizadas, rasgos y async',
  steps: [
    {
      caption: 'Una función, un caso por argumento; el informe señala cuál falló.',
      files: [{ name: 'ParametrizadasTests.swift', code: '@Test(arguments: casos)\nfunc tarifa(_ caso: Caso) {\n    #expect(costoEnvio(gramos: caso.gramos, fragil: caso.fragil) == caso.esperado)\n}' }],
      active: 'ParametrizadasTests.swift',
      output: { cmd: 'swift test', lines: ['Test tarifa(_:) with 5 test cases passed', '(con un esperado equivocado) recorded an issue with 1 argument caso → 501 g'] },
    },
    {
      caption: 'Las pruebas async esperan con await y #expect(throws:) comprueba el error concreto.',
      files: [{ name: 'AsincronasTests.swift', code: '@Test func unaGuiaDesconocidaLanzaElError() async {\n    await #expect(throws: ErrorRuta.guiaDesconocida("XX-1")) {\n        try await estadoDe("XX-1")\n    }\n}' }],
      active: 'AsincronasTests.swift',
      output: { cmd: 'swift test', lines: ['Test run with 3 tests in 0 suites passed'] },
    },
  ],
};

export const IOS09_DOBLES: LiveCodeConfig = {
  title: 'Dobles de prueba: stub, fake, spy y mock',
  steps: [
    {
      caption: 'El servicio recibe un protocolo; cada doble responde o anota distinto.',
      files: [{ name: 'DoblesTests.swift', code: 'struct RedStub: Red { let respuesta: String }          // siempre lo mismo\nactor RedFalsa: Red { /* diccionario en memoria */ }  // fake\nactor RedEspia: Red { var llamadas: [URL] }          // spy' }],
      active: 'DoblesTests.swift',
      output: { cmd: 'swift test', lines: ['Test run with 2 tests in 0 suites passed'] },
    },
    {
      caption: 'Un mock falla si el servicio olvidó una llamada que debía hacer.',
      files: [{ name: 'MockTests.swift', code: 'let mock = RedMock(esperadas: ["EN-4472", "EN-4473"])\n_ = try await servicio.estado(de: "EN-4472")\n#expect(faltantes.isEmpty, "faltaron llamadas: \\(faltantes)")' }],
      active: 'MockTests.swift',
      output: { cmd: 'swift test', lines: ['Expectation failed: faltantes.isEmpty', 'faltaron llamadas: ["EN-4473"]'] },
    },
  ],
};

export const IOS09_CAPTURAS: LiveCodeConfig = {
  title: 'Capturas comparadas de una vista',
  steps: [
    {
      caption: 'La primera ejecución graba la referencia; la segunda la compara byte a byte.',
      files: [{ name: 'CapturasTests.swift', code: 'let resultado = compararCaptura("tarjeta-fragil", TarjetaEnvio(guia: "EN-4471", destinatario: "Marta Rey", fragil: true))' }],
      active: 'CapturasTests.swift',
      output: { cmd: 'swift test (dos veces)', lines: ['captura: grabada', 'captura: igual'] },
    },
    {
      caption: 'Cambiar rojo por naranja no cambia ningún valor, pero sí el dibujo: la prueba falla y deja la captura nueva.',
      files: [{ name: 'TarjetaEnvio.swift', code: 'Text("FRÁGIL").font(.caption).foregroundStyle(.orange)   // antes: .red' }],
      active: 'TarjetaEnvio.swift',
      output: { cmd: 'swift test', lines: ['captura: distinta', 'la captura cambió: revisa tarjeta-fragil.nuevo.png'] },
    },
  ],
};
