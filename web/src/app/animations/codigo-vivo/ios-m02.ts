import { LiveCodeConfig } from './codigo-vivo-model';

export const IOS02_STATE: LiveCodeConfig = {
  title: 'SwiftUI: @State guarda el dato fuera de la struct',
  steps: [
    {
      caption: 'El estado cambia en onAppear y SwiftUI evalúa body otra vez.',
      files: [{ name: 'Vistas.swift', code: 'struct ContadorEntregas: View {\n    @State private var entregados = 0\n\n    var body: some View {\n        let _ = registrar("body entregados=\\(entregados)")\n        Text("Entregados: \\(entregados)")\n            .onAppear { entregados += 1 }\n    }\n}' }],
      active: 'Vistas.swift',
      output: { cmd: 'swift run -q', lines: ['body entregados=0', 'body entregados=1'] },
    },
    {
      caption: 'Aunque el padre se redibuje y cree otra struct del hijo, el hijo conserva sus 5.',
      files: [{ name: 'Vistas.swift', code: 'struct PantallaRuta: View {\n    @State private var recargas = 0\n    var body: some View {\n        VStack {\n            Text("Recargas: \\(recargas)")\n            ContadorEntregas()\n        }\n    }\n}' }],
      active: 'Vistas.swift',
      output: { cmd: 'swift run -q', lines: ['padre recargas=0', 'hijo entregados=0', 'hijo entregados=5', 'padre recargas=1', 'hijo entregados=5'] },
    },
  ],
};

export const IOS02_BINDING: LiveCodeConfig = {
  title: 'SwiftUI: @Binding comparte un dato, una copia no',
  steps: [
    {
      caption: 'Con $activa el hijo escribe en el dato del padre: los dos terminan en true.',
      files: [{ name: 'Vistas.swift', code: 'InterruptorRuta(activa: $activa)\n\n// en el hijo:\n@Binding var activa: Bool' }],
      active: 'Vistas.swift',
      output: { cmd: 'swift run -q', lines: ['padre activa=false', 'hijo activa=false', 'padre activa=true', 'hijo activa=true'] },
    },
    {
      caption: 'Pasando solo el valor, el hijo cambia su copia y el padre se queda en false.',
      files: [{ name: 'Vistas.swift', code: 'InterruptorCopia(activa: activa)\n\n// en el hijo:\n_activa = State(initialValue: activa)' }],
      active: 'Vistas.swift',
      output: { cmd: 'swift run -q', lines: ['padre activa=false', 'hijo activa=false', 'hijo activa=true'] },
    },
  ],
};

export const IOS02_OBSERVABLE: LiveCodeConfig = {
  title: 'SwiftUI: @Observable avisa solo a quien leyó lo que cambió',
  steps: [
    {
      caption: 'Dos vistas leen propiedades distintas del mismo modelo. Cambia el conductor: solo se evalúa la que lo lee.',
      files: [{ name: 'Modelo.swift', code: '@Observable\n@MainActor\nfinal class Ruta {\n    var entregados = 0\n    var conductor = "Camila"\n}' }],
      active: 'Modelo.swift',
      output: { cmd: 'swift run -q', lines: ['--- cambia conductor', 'conductor evaluó body', '--- cambia entregados', 'entregados evaluó body'] },
    },
    {
      caption: 'Sin @Observable el dato cambia pero la pantalla no se entera.',
      files: [{ name: 'Modelo.swift', code: '@MainActor\nfinal class Ruta {\n    var entregados = 0\n    var conductor = "Camila"\n}' }],
      active: 'Modelo.swift',
      output: { cmd: 'swift run -q', lines: ['el modelo vale: 3', 'entregados evaluó body'] },
    },
  ],
};

export const IOS02_ENVIRONMENT: LiveCodeConfig = {
  title: 'SwiftUI: @Environment baja un dato a todo el subárbol',
  steps: [
    {
      caption: 'Un valor de entorno propio y una rama que lo cambia.',
      files: [{ name: 'main.swift', code: 'let arbol = VStack {\n    EtiquetaZona()\n    EtiquetaZona().environment(\\.zona, "Cali")\n}' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['zona=Cali', 'zona=Bogotá'] },
    },
    {
      caption: 'Un modelo @Observable en el entorno: si falta, falla al ejecutar, no al compilar.',
      files: [{ name: 'main.swift', code: 'montar(ResumenRuta())   // sin .environment(ruta)' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['Fatal error: No Observable object of type Ruta found'] },
    },
  ],
};
