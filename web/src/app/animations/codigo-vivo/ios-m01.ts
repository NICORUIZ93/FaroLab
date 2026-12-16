import { LiveCodeConfig } from './codigo-vivo-model';

const CAP = '/capturas/ios/m01';

export const IOS01_VIEW_COMPOSICION: LiveCodeConfig = {
  title: 'SwiftUI: una vista es una struct con body',
  steps: [
    {
      caption: 'La insignia decide entre un ícono con texto (entregado) o solo texto. Así se ve en el iPhone.',
      files: [{
        name: 'Vistas.swift',
        code: 'struct InsigniaEstado: View {\n    let estado: EstadoEnvio\n\n    var body: some View {\n        if estado == .entregado {\n            Label(estado.rawValue, systemImage: "checkmark.circle.fill")\n        } else {\n            Text(estado.rawValue)\n        }\n    }\n}',
      }],
      active: 'Vistas.swift',
      captura: `${CAP}/insignia.png`,
    },
    {
      caption: 'La tarjeta reutiliza la insignia dentro de un VStack: ID, destinatario y estado, sin copiar nada.',
      files: [{
        name: 'Vistas.swift',
        code: 'struct TarjetaEnvio: View {\n    let envio: Envio\n\n    var body: some View {\n        VStack(alignment: .leading) {\n            Text(envio.id).font(.headline)\n            Text("\\(envio.destinatario) · \\(envio.barrio)")\n            InsigniaEstado(estado: envio.estado)\n        }\n    }\n}',
      }],
      active: 'Vistas.swift',
      captura: `${CAP}/tarjeta.png`,
    },
  ],
};

export const IOS01_ORDEN_MODIFICADORES: LiveCodeConfig = {
  title: 'SwiftUI: el orden de los modificadores cambia el resultado',
  steps: [
    {
      caption: 'Margen y luego fondo: el color rojo pinta también el margen, hasta la esquina.',
      files: [{ name: 'Vistas.swift', code: 'Text("Hola")\n    .padding(20)\n    .background(Color.red)' }],
      active: 'Vistas.swift',
      captura: `${CAP}/mod-margen-fondo.png`,
    },
    {
      caption: 'Fondo y luego margen: el rojo queda solo detrás del texto; el margen alrededor queda transparente.',
      files: [{ name: 'Vistas.swift', code: 'Text("Hola")\n    .background(Color.red)\n    .padding(20)' }],
      active: 'Vistas.swift',
      captura: `${CAP}/mod-fondo-margen.png`,
    },
  ],
};

export const IOS01_PILAS_SPACER_FRAME: LiveCodeConfig = {
  title: 'SwiftUI: pilas, Spacer y marcos: filas que no se rompen',
  steps: [
    {
      caption: 'Sin proteger el texto, el nombre largo se parte en dos líneas y la fila crece en altura.',
      files: [{ name: 'Vistas.swift', code: 'HStack {\n    Text(envio.id).font(.headline)\n    Text(envio.destinatario)\n    Spacer()\n    Text("\\(envio.pesoGramos) g")\n}\n.frame(width: 280)' }],
      active: 'Vistas.swift',
      captura: `${CAP}/fila-larga.png`,
    },
    {
      caption: 'Con lineLimit(1) y fixedSize() el nombre se recorta y el peso no se parte: las dos filas miden igual.',
      files: [{ name: 'Vistas.swift', code: 'HStack {\n    Text(envio.id).font(.headline)\n    Text(envio.destinatario).lineLimit(1)\n    Spacer()\n    Text("\\(envio.pesoGramos) g").fixedSize()\n}\n.frame(width: 280)' }],
      active: 'Vistas.swift',
      captura: `${CAP}/fila-protegida.png`,
    },
  ],
};

export const IOS01_LAZY_GRID: LiveCodeConfig = {
  title: 'SwiftUI: pilas perezosas y cuadrículas',
  steps: [
    {
      caption: 'VStack crea las 200 filas de golpe; LazyVStack solo las que caben en la ventana.',
      files: [{ name: 'main.swift', code: 'medirFilas("VStack", ScrollView { VStack { ForEach(0..<200, id: \\.self) { FilaContada(numero: $0) } } })\nmedirFilas("LazyVStack", ScrollView { LazyVStack { ForEach(0..<200, id: \\.self) { FilaContada(numero: $0) } } })' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['VStack: 200 filas creadas', 'LazyVStack: 9 filas creadas'] },
    },
    {
      caption: 'La cuadrícula adaptable se reacomoda sola: en el iPhone caben dos columnas por fila.',
      files: [{ name: 'Vistas.swift', code: 'LazyVGrid(columns: [GridItem(.adaptive(minimum: 80))], spacing: 8) {\n    ForEach(0..<6, id: \\.self) { _ in\n        Color.blue.frame(height: 50)\n    }\n}' }],
      active: 'Vistas.swift',
      captura: `${CAP}/lazy-grid.png`,
    },
  ],
};
