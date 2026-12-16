import { LiveCodeConfig } from './codigo-vivo-model';

export const IOS01_VIEW_COMPOSICION: LiveCodeConfig = {
  title: 'SwiftUI: una vista es una struct con body',
  steps: [
    {
      caption: 'Una vista pequeña con un if: SwiftUI arma un tipo que contiene las dos ramas.',
      files: [{
        name: 'Vistas.swift',
        code: 'struct InsigniaEstado: View {\n    let estado: EstadoEnvio\n\n    var body: some View {\n        if estado == .entregado {\n            Label(estado.rawValue, systemImage: "checkmark.circle.fill")\n        } else {\n            Text(estado.rawValue)\n        }\n    }\n}',
      }],
      active: 'Vistas.swift',
      output: { cmd: 'swift run -q', lines: ['_ConditionalContent<Label<Text, Image>, Text>'] },
    },
    {
      caption: 'La tarjeta reutiliza la insignia sin copiarla; se dibuja en memoria y se mide.',
      files: [{
        name: 'Vistas.swift',
        code: 'struct TarjetaEnvio: View {\n    let envio: Envio\n\n    var body: some View {\n        VStack(alignment: .leading) {\n            Text(envio.id).font(.headline)\n            Text("\\(envio.destinatario) · \\(envio.barrio)")\n            InsigniaEstado(estado: envio.estado)\n        }\n    }\n}',
      }],
      active: 'Vistas.swift',
      output: { cmd: 'swift run -q', lines: ['tarjeta: 137x50'] },
    },
  ],
};

export const IOS01_ORDEN_MODIFICADORES: LiveCodeConfig = {
  title: 'SwiftUI: el orden de los modificadores cambia el resultado',
  steps: [
    {
      caption: 'Margen y luego fondo: el rojo llega a la esquina.',
      files: [{ name: 'main.swift', code: 'let a = Text("Hola").padding(20).background(Color.red)\nprint(tamano(a), hayColorEn(a, x: 2, y: 2))' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['68x56 true'] },
    },
    {
      caption: 'Fondo y luego margen: mismo tamaño, pero la esquina queda vacía.',
      files: [{ name: 'main.swift', code: 'let b = Text("Hola").background(Color.red).padding(20)\nprint(tamano(b), hayColorEn(b, x: 2, y: 2))' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['68x56 false'] },
    },
  ],
};

export const IOS01_PILAS_SPACER_FRAME: LiveCodeConfig = {
  title: 'SwiftUI: pilas, Spacer y marcos: filas que no se rompen',
  steps: [
    {
      caption: 'Sin proteger el nombre, la fila larga crece en altura.',
      files: [{ name: 'Vistas.swift', code: 'HStack {\n    Text(envio.id).font(.headline)\n    Text(envio.destinatario)\n    Spacer()\n    Text("\\(envio.pesoGramos) g")\n}\n.frame(width: 280)' }],
      active: 'Vistas.swift',
      output: { cmd: 'swift run -q', lines: ['fila corta: 280x32', 'fila larga: 280x48'] },
    },
    {
      caption: 'Con lineLimit(1) y fixedSize() las dos filas miden lo mismo.',
      files: [{ name: 'Vistas.swift', code: 'HStack {\n    Text(envio.id).font(.headline)\n    Text(envio.destinatario).lineLimit(1)\n    Spacer()\n    Text("\\(envio.pesoGramos) g").fixedSize()\n}\n.frame(width: 280)' }],
      active: 'Vistas.swift',
      output: { cmd: 'swift run -q', lines: ['fila corta: 280x32', 'fila larga: 280x32'] },
    },
  ],
};

export const IOS01_LAZY_GRID: LiveCodeConfig = {
  title: 'SwiftUI: pilas perezosas y cuadrículas',
  steps: [
    {
      caption: 'VStack crea las 200 filas; LazyVStack solo las que caben en la ventana.',
      files: [{ name: 'main.swift', code: 'medirFilas("VStack", ScrollView { VStack { ForEach(0..<200, id: \\.self) { FilaContada(numero: $0) } } })\nmedirFilas("LazyVStack", ScrollView { LazyVStack { ForEach(0..<200, id: \\.self) { FilaContada(numero: $0) } } })' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['VStack: 200 filas creadas', 'LazyVStack: 9 filas creadas'] },
    },
    {
      caption: 'La cuadrícula adaptable se reacomoda: más ancho, más columnas, menos altura.',
      files: [{ name: 'main.swift', code: 'LazyVGrid(columns: [GridItem(.adaptive(minimum: 80))], spacing: 8) {\n    ForEach(0..<6, id: \\.self) { _ in Color.blue.frame(height: 50) }\n}' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['ancho 200: 200x166', 'ancho 400: 400x108'] },
    },
  ],
};
