import { LiveCodeConfig } from './codigo-vivo-model';

export const IOS05_GET_CODABLE: LiveCodeConfig = {
  title: 'URLSession: de los bytes a las struct con Codable',
  steps: [
    {
      caption: 'Una petición GET y un decodificador convierten el JSON en valores de Swift.',
      files: [{ name: 'main.swift', code: 'let (datos, respuesta) = try await URLSession.shared.data(from: servidor.appending(path: "envios"))\nlet envios = try JSONDecoder().decode([Envio].self, from: datos)' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['código: 200 · bytes: true', 'EN-4472 · Luis Pardo · 800 g · enRuta'] },
    },
    {
      caption: 'Si falta un campo, el error nombra cuál; y un 404 no es un error para data(from:).',
      files: [{ name: 'main.swift', code: 'catch DecodingError.keyNotFound(let clave, _) {\n    print("falta el campo:", clave.stringValue)\n}' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['falta el campo: pesoGramos'] },
    },
  ],
};

export const IOS05_ERRORES: LiveCodeConfig = {
  title: 'URLSession: errores de red y HTTP con nombre propio',
  steps: [
    {
      caption: 'Un enum con un caso por falla, y una función que revisa el código HTTP.',
      files: [{ name: 'Errores.swift', code: 'enum ErrorDeRed: Error, Equatable {\n    case sinConexion\n    case tiempoAgotado\n    case cancelado\n    case http(Int)\n    case formatoInvalido(String)\n}' }],
      active: 'Errores.swift',
      output: { cmd: 'swift run -q', lines: ['envios → 3 envíos', 'no-existe → http(404)', 'falla → http(500)', 'envios → sinConexion'] },
    },
    {
      caption: 'Cada caso tiene su mensaje; si agregas un caso, el switch deja de compilar hasta que lo trates.',
      files: [{ name: 'Mensajes.swift', code: 'case .http(404): "No encontramos esa información."\ncase .http(let c) where c >= 500: "El servidor tiene un problema (\\(c))."' }],
      active: 'Mensajes.swift',
      output: { cmd: 'swift run -q', lines: ['no-existe → No encontramos esa información.', 'falla → El servidor tiene un problema (500).'] },
    },
  ],
};

export const IOS05_REINTENTOS: LiveCodeConfig = {
  title: 'URLSession: tiempo máximo, reintentos y cancelación',
  steps: [
    {
      caption: 'Un servicio inestable falla dos veces y a la tercera responde; la pausa se duplica.',
      files: [{ name: 'Reintentos.swift', code: 'guard error.esPasajero, intento < maximo else { throw error }\ntry? await Task.sleep(for: espera)\nespera *= 2' }],
      active: 'Reintentos.swift',
      output: { cmd: 'swift run -q', lines: ['intento 1 falló con http(503); espero 100 ms', 'intento 2 falló con http(503); espero 200 ms', 'al final llegaron 3 envíos', 'un 404 no se reintenta: http(404)'] },
    },
    {
      caption: 'Cancelar corta una consulta de 3 s a los 300 ms.',
      files: [{ name: 'main.swift', code: 'try await Task.sleep(for: .milliseconds(300))\ntarea.cancel()' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['falló con cancelado', 'no esperó los 3 s: true'] },
    },
  ],
};

export const IOS05_PANTALLA: LiveCodeConfig = {
  title: 'SwiftUI: la pantalla con estados cargando, datos y error',
  steps: [
    {
      caption: 'Un enum con un caso por situación: nunca «cargando y con error» a la vez.',
      files: [{ name: 'Pantalla.swift', code: 'enum EstadoPantalla {\n    case cargando\n    case datos([Envio])\n    case error(ErrorDeRed)\n}' }],
      active: 'Pantalla.swift',
      output: { cmd: 'swift run -q', lines: ['pantalla: cargando', 'pantalla: 3 envíos', 'pantalla: cargando', 'pantalla: error http(500)'] },
    },
    {
      caption: 'Reintentar es volver a llamar a cargar: el estado vuelve a cargando y luego a datos.',
      files: [{ name: 'main.swift', code: 'await modelo.cargar("falla")\n// el usuario toca «Reintentar»\nawait modelo.cargar("envios")' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['pantalla: error http(500)', 'pantalla: cargando', 'pantalla: 3 envíos'] },
    },
  ],
};
