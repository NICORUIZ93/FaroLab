import { LiveCodeConfig } from './codigo-vivo-model';

export const IOS03_STACK: LiveCodeConfig = {
  title: 'SwiftUI: el camino de navegación es un arreglo',
  steps: [
    {
      caption: 'Agregar destinos al arreglo empuja pantallas; quitar el último vuelve; vaciarlo regresa al inicio.',
      files: [{ name: 'main.swift', code: 'nav.camino = [.detalle("EN-4472")]\nnav.camino.append(.mapa("EN-4472"))\nnav.camino.removeLast()\nnav.camino.removeAll()' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['pantalla detalle("EN-4472")', 'pantalla mapa("EN-4472")', 'profundidad 2', 'profundidad 1', 'profundidad 0'] },
    },
    {
      caption: 'Un solo cambio puede poner al usuario dos pantallas adentro.',
      files: [{ name: 'main.swift', code: 'nav.camino = [.detalle("EN-4480"), .mapa("EN-4480")]' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['pantalla detalle("EN-4480")', 'pantalla mapa("EN-4480")', 'profundidad 2'] },
    },
  ],
};

export const IOS03_HOJAS: LiveCodeConfig = {
  title: 'SwiftUI: hojas y avisos que dependen de un dato',
  steps: [
    {
      caption: 'La hoja aparece al llenar el opcional y desaparece al dejarlo en nil.',
      files: [{ name: 'Vistas.swift', code: 'Text("Ruta del día")\n    .sheet(item: $nav.hoja) { Hoja(destino: $0) }' }],
      active: 'Vistas.swift',
      output: { cmd: 'swift run -q', lines: ['hoja detalle("EN-4472") aparece', 'hoja detalle("EN-4472") desaparece'] },
    },
    {
      caption: 'Alertas y diálogos se activan con un Bool; el Bool es la fuente de verdad.',
      files: [{ name: 'Vistas.swift', code: '.alert("¿Marcar como fallido?", isPresented: $nav.alerta) {\n    Button("Cancelar", role: .cancel) {}\n    Button("Fallido", role: .destructive) {}\n}' }],
      active: 'Vistas.swift',
      output: { cmd: 'swift run -q', lines: ['alerta visible=true', 'alerta visible=false'] },
    },
  ],
};

export const IOS03_TABVIEW: LiveCodeConfig = {
  title: 'SwiftUI: TabView con una pila por pestaña',
  steps: [
    {
      caption: 'La pestaña visible es un dato (selection); cada pestaña tiene su propio camino.',
      files: [{ name: 'Vistas.swift', code: 'TabView(selection: $nav.pestana) {\n    Tab("Ruta", systemImage: "list.bullet", value: "ruta") {\n        NavigationStack(path: $nav.caminoRuta) { ... }\n    }\n    Tab("Mapa", systemImage: "map", value: "mapa") {\n        NavigationStack(path: $nav.caminoMapa) { ... }\n    }\n}' }],
      active: 'Vistas.swift',
      output: { cmd: 'swift run -q', lines: ['camino de Ruta: [detalle("EN-4472")]', 'camino de Mapa: [mapa("EN-4473")]'] },
    },
    {
      caption: 'Con un enum en vez de un String, una pestaña que no existe ni compila.',
      files: [{ name: 'main.swift', code: 'nav.pestana = .ajustes' }],
      active: 'main.swift',
      output: { cmd: 'swift build', lines: ["error: type 'Pestana' has no member 'ajustes'"] },
    },
  ],
};

export const IOS03_ENLACES: LiveCodeConfig = {
  title: 'SwiftUI: de una URL a un camino de navegación',
  steps: [
    {
      caption: 'Una función pura traduce la URL a destinos, o la ignora si no sirve.',
      files: [{ name: 'Modelo.swift', code: 'func destinos(desde url: URL) -> [Destino]? {\n    guard url.scheme == "ruta", url.host == "envio" else { return nil }\n    ...\n}' }],
      active: 'Modelo.swift',
      output: { cmd: 'swift run -q', lines: ['ruta://envio/EN-4472 → [detalle("EN-4472")]', 'ruta://envio/XX-1 → ignorado'] },
    },
    {
      caption: 'Como Destino es Codable, el camino se guarda como JSON y se restaura igual.',
      files: [{ name: 'main.swift', code: 'let datos = try JSONEncoder().encode(camino)\nlet leido = try JSONDecoder().decode([Destino].self, from: datos)' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['[{"detalle":{"_0":"EN-4472"}},{"mapa":{"_0":"EN-4472"}}]', 'restaurado igual: true'] },
    },
  ],
};
