import { LiveCodeConfig } from './codigo-vivo-model';

export const IOS04_ASYNC_AWAIT: LiveCodeConfig = {
  title: 'Swift: async/await, una tras otra y a la vez',
  steps: [
    {
      caption: 'Con await, cada consulta espera a la anterior: el total suma las tres esperas.',
      files: [{ name: 'main.swift', code: 'let a = await consultarEstado(de: "EN-4472")\nlet b = await consultarEstado(de: "EN-4473")\nlet c = await consultarEstado(de: "EN-4474")' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['secuencial tardó al menos 0.6 s: true'] },
    },
    {
      caption: 'Con async let, las tres esperan al mismo tiempo: el total parece una sola espera.',
      files: [{ name: 'main.swift', code: 'async let x = consultarEstado(de: "EN-4472")\nasync let y = consultarEstado(de: "EN-4473")\nasync let z = consultarEstado(de: "EN-4474")\nlet resultados = await [x, y, z]' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['3 estados', 'paralelo tardó menos de 0.5 s: true'] },
    },
  ],
};

export const IOS04_GRUPOS: LiveCodeConfig = {
  title: 'Swift: grupos de tareas, cancelación y tiempo límite',
  steps: [
    {
      caption: 'Un grupo lanza un número variable de consultas y recoge los resultados al llegar.',
      files: [{ name: 'main.swift', code: 'let estados = await withTaskGroup(of: String.self) { grupo in\n    for guia in guias {\n        grupo.addTask { await consultarEstado(de: guia) }\n    }\n    var recogidos: [String] = []\n    for await e in grupo { recogidos.append(e) }\n    return recogidos\n}' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['llegaron 10 estados'] },
    },
    {
      caption: 'Cancelar corta una espera de 5 s de inmediato; el tiempo límite es una carrera.',
      files: [{ name: 'main.swift', code: 'tarea.cancel()\nawait tarea.value\n\nlet lenta = await conLimite(.milliseconds(300)) { ... }' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['la consulta fue cancelada', 'consulta lenta: tiempo agotado'] },
    },
  ],
};

export const IOS04_ACTORES: LiveCodeConfig = {
  title: 'Swift: actores y reentrancia',
  steps: [
    {
      caption: 'Mil tareas suman a un actor: el total es exacto.',
      files: [{ name: 'Contadores.swift', code: 'actor ContadorSeguro {\n    private(set) var total = 0\n    func sumar() { total += 1 }\n}' }],
      active: 'Contadores.swift',
      output: { cmd: 'swift run -q', lines: ['total con actor: 1000'] },
    },
    {
      caption: 'Un await entre la verificación y el cambio deja entrar a otro mensaje: el saldo queda negativo.',
      files: [{ name: 'Contadores.swift', code: 'guard saldo >= monto else { return false }\ntry? await Task.sleep(for: .milliseconds(100))\nsaldo -= monto' }],
      active: 'Contadores.swift',
      output: { cmd: 'swift run -q', lines: ['uno retiró 80 → saldo 20', 'dos retiró 80 → saldo -60'] },
    },
  ],
};

export const IOS04_SENDABLE: LiveCodeConfig = {
  title: 'Swift 6: Sendable y @MainActor',
  steps: [
    {
      caption: 'Una struct de valores es Sendable: cruza a otra tarea sin problema.',
      files: [{ name: 'Modelo.swift', code: 'struct Envio: Sendable {\n    let guia: String\n    let peso: Int\n}' }],
      active: 'Modelo.swift',
      output: { cmd: 'swift run -q', lines: ['la tarea recibió EN-4472 de 800 g'] },
    },
    {
      caption: 'Una clase mutable no cruza: Swift 6 lo rechaza al compilar.',
      files: [{ name: 'Modelo.swift', code: 'final class EnvioMutable {\n    var estado = "en ruta"\n}' }],
      active: 'Modelo.swift',
      output: { cmd: 'swift build', lines: ["error: non-Sendable type 'EnvioMutable' of let 'envio' cannot exit main actor-isolated context"] },
    },
  ],
};

export const IOS04_STREAMS: LiveCodeConfig = {
  title: 'Swift: AsyncStream, valores que llegan con el tiempo',
  steps: [
    {
      caption: 'Un productor envía con yield y cierra con finish; el lector usa for await.',
      files: [{ name: 'main.swift', code: 'let (estados, continuacion) = AsyncStream.makeStream(of: String.self)\n\nTask {\n    for e in ["recogido", "en ruta", "entregado"] { continuacion.yield(e) }\n    continuacion.finish()\n}\nfor await e in estados { print("llegó:", e) }' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['llegó: recogido', 'llegó: en ruta', 'llegó: entregado', 'el flujo terminó'] },
    },
    {
      caption: 'Sin finish() el lector sigue esperando hasta que alguien lo cancela.',
      files: [{ name: 'main.swift', code: 'continuacion.yield("recogido")\n// nadie llama finish()\ntry await Task.sleep(for: .milliseconds(300))\nlector.cancel()' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['llegó: recogido', 'el lector sigue esperando, cancelado = false', 'terminó'] },
    },
  ],
};
