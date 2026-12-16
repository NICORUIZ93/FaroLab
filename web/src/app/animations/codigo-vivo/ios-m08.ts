import { LiveCodeConfig } from './codigo-vivo-model';

export const IOS08_VIEW_MODEL: LiveCodeConfig = {
  title: 'MVVM: el view model se prueba sin vista',
  steps: [
    {
      caption: 'El estado y las acciones viven en una clase @MainActor @Observable que no importa SwiftUI.',
      files: [{ name: 'main.swift', code: 'let modelo = ListaEnviosViewModel(repositorio: RepositorioFalso(muestra))\nawait modelo.cargar()\nprint("tras cargar:", modelo.estado, "·", modelo.titulo)' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['tras cargar: lista · Ruta de hoy · 3 pendientes'] },
    },
    {
      caption: 'withObservationTracking hace lo que SwiftUI: solo avisa si cambió algo que la vista leyó.',
      files: [{ name: 'main.swift', code: 'withObservationTracking { _ = modelo.titulo } onChange: { avisos += 1 }\nmodelo.filtro = "luis"      // el título no lo lee\nawait modelo.marcar(muestra[1])   // cambia envios' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['tras cambiar el filtro, avisos: 0', 'tras marcar un envío, avisos: 1'] },
    },
  ],
};

export const IOS08_DOMINIO: LiveCodeConfig = {
  title: 'Dominio: el caso de uso aplica la regla',
  steps: [
    {
      caption: 'MarcarEntregado rechaza un frágil sin firma, aunque la firma sean solo espacios.',
      files: [{ name: 'MarcarEntregado.swift', code: 'let nombre = (firma ?? "").trimmingCharacters(in: .whitespaces)\nif envio.fragil && nombre.isEmpty {\n    throw .requiereFirma(guia: envio.guia)\n}' }],
      active: 'MarcarEntregado.swift',
      output: { cmd: 'swift run -q', lines: ['EN-4471 firma ninguna → rechazado: requiereFirma(guia: "EN-4471")', 'EN-4471 firma «   » → rechazado: requiereFirma(guia: "EN-4471")', 'EN-4472 firma ninguna → entregado firmado por nadie'] },
    },
    {
      caption: 'El repositorio real guarda en un archivo; un view model nuevo ya no ve lo entregado.',
      files: [{ name: 'main.swift', code: 'await modelo.marcar(muestra[1])\nlet otraVez = ListaEnviosViewModel(repositorio: RepositorioEnviosJSON(archivo: url))\nawait otraVez.cargar()' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['cargado desde el archivo: Ruta de hoy · 3 pendientes', 'tras marcar EN-4472: Ruta de hoy · 2 pendientes', 'un view model nuevo lee del archivo: ["EN-4471", "EN-4473"]'] },
    },
  ],
};

export const IOS08_CAPAS: LiveCodeConfig = {
  title: 'Capas como módulos y prueba de arquitectura',
  steps: [
    {
      caption: 'Cada capa es un target con sus dependencias declaradas; solo App conoce a las tres.',
      files: [{ name: 'Package.swift', code: '.target(name: "Dominio"),\n.target(name: "Datos", dependencies: ["Dominio"]),\n.target(name: "Presentacion", dependencies: ["Dominio"]),\n.executableTarget(name: "ruta-mvvm", dependencies: ["Dominio", "Datos", "Presentacion"])' }],
      active: 'Package.swift',
      output: { cmd: 'rm -rf .build && swift build', lines: ["unable to resolve module dependency: 'Datos'"] },
    },
    {
      caption: 'El compilador no ve un import de SwiftUI en el dominio; la prueba de import sí.',
      files: [{ name: 'terminal', code: 'grep -rn "^import" Sources/Dominio | grep -v "Foundation"' }],
      active: 'terminal',
      output: { cmd: 'grep', lines: ['Sources/Dominio/Color.swift:1:import SwiftUI'] },
    },
  ],
};

export const IOS08_COMPOSICION: LiveCodeConfig = {
  title: 'Raíz de composición y estados de la vista',
  steps: [
    {
      caption: 'La raíz elige el almacén; el view model y la vista no cambian.',
      files: [{ name: 'Raiz.swift', code: 'func crearModelo(_ entorno: Entorno) -> ListaEnviosViewModel {\n    switch entorno {\n    case .real(let archivo): /* JSON */\n    case .prueba(let falla): /* falso */\n    }\n}' }],
      active: 'Raiz.swift',
      output: { cmd: 'swift run -q', lines: ['real(archivo: "envios.json") → lista · Ruta de hoy · 3 pendientes', 'prueba(falla: true) → error("No se pudieron leer las entregas guardadas.") · Ruta de hoy · 0 pendientes'] },
    },
    {
      caption: 'Sin cargar(), la pantalla se queda en «Cargando…» con cero filas.',
      files: [{ name: 'main.swift', code: 'let modelo = crearModelo(.prueba(falla: false))\n// Falta: await modelo.cargar()\nprint("estado:", modelo.estado, "· filas:", modelo.visibles.count)' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['estado: cargando · filas: 0 · título: Ruta de hoy · 0 pendientes'] },
    },
  ],
};
