import { LiveCodeConfig } from './codigo-vivo-model';

export const IOS14_DOMINIO: LiveCodeConfig = {
  title: 'El dominio: reglas puras que se prueban en segundos',
  steps: [
    {
      caption: 'Lo frágil va primero, luego por barrio, y lo entregado al final: una función pura de cuatro reglas.',
      files: [{ name: 'Ruta.swift', code: 'if (a.estado == .entregado) != (b.estado == .entregado) { return b.estado == .entregado }\nif a.fragil != b.fragil { return a.fragil }\nif a.barrio != b.barrio { return a.barrio < b.barrio }\nreturn a.id < b.id' }],
      active: 'Ruta.swift',
      output: { cmd: 'cat salida-orden.txt', lines: ['EN-4471 Chapinero frágil pendiente', 'EN-4474 Chapinero normal pendiente', 'EN-4472 Usaquén normal enRuta', 'EN-4473 Chapinero normal entregado'] },
    },
    {
      caption: 'Sin la primera regla, lo ya entregado se cuela entre los pendientes y la prueba lo detecta.',
      files: [{ name: 'RompeOrdenTests.swift', code: 'XCTAssertEqual(ordenados.last?.id, "EN-4473")' }],
      active: 'RompeOrdenTests.swift',
      output: { cmd: 'swift test', lines: ['XCTAssertEqual failed: ("Optional("EN-4472")") is not equal to ("Optional("EN-4473")")', 'Executed 1 test, with 1 failure'] },
    },
  ],
};

export const IOS14_DATOS: LiveCodeConfig = {
  title: 'Datos: tres fallos, tres errores, y la copia local',
  steps: [
    {
      caption: 'Un cliente con red falsa traduce cada fallo a un error propio.',
      files: [{ name: 'ClienteTests.swift', code: 'Falso.respuesta = { (500, Data()) }\nFalso.respuesta = { throw URLError(.notConnectedToInternet) }\nFalso.respuesta = { (200, Data("no es json".utf8)) }' }],
      active: 'ClienteTests.swift',
      output: { cmd: 'cat salida-cliente-fallos.txt', lines: ['servidor responde 500 → servidor(500)', 'sin internet → sinConexion', 'respuesta dañada → datosInvalidos'] },
    },
    {
      caption: 'El repositorio prueba la red y, si falla, usa la copia guardada; sin copia, propaga el error.',
      files: [{ name: 'Repositorio.swift', code: 'do {\n    let envios = try await cliente.cargar()\n    try? copia.guardar(envios)\n    return Resultado(envios: envios, desdeCopia: false)\n} catch {\n    if let guardados = copia.leer() { return Resultado(envios: guardados, desdeCopia: true) }\n    throw error\n}' }],
      active: 'Repositorio.swift',
      output: { cmd: 'cat salida-repositorio.txt', lines: ['con red: 3 envíos, desde copia: false', 'sin red: 3 envíos, desde copia: true', 'sin red y sin copia: sinConexion'] },
    },
  ],
};

export const IOS14_PRESENTACION: LiveCodeConfig = {
  title: 'Presentación: un estado por situación',
  steps: [
    {
      caption: 'El modelo traduce cada resultado o error al estado que toca, con un mensaje claro.',
      files: [{ name: 'PantallaRutaModelo.swift', code: 'enum Estado: Equatable {\n    case cargando\n    case vacio\n    case lista([Envio], desdeCopia: Bool)\n    case error(String)\n}' }],
      active: 'PantallaRutaModelo.swift',
      output: { cmd: 'cat salida-modelo-2.txt', lines: ['sin envíos → vacío', 'sin conexión → error: Sin conexión y sin datos guardados.', 'servidor 503 → error: El servidor respondió con el código 503.'] },
    },
    {
      caption: 'Tras un error, un reintento exitoso reemplaza el estado: no se queda atascado.',
      files: [{ name: 'ModeloTests.swift', code: 'await modelo.cargar()   // falla\nawait modelo.cargar()   // funciona' }],
      active: 'ModeloTests.swift',
      output: { cmd: 'cat salida-modelo-3.txt', lines: ['primer intento: error: Sin conexión y sin datos guardados.', 'segundo intento: lista de 4 (EN-4471, EN-4474, EN-4472, EN-4473), desde copia: false'] },
    },
  ],
};

export const IOS14_INTERFAZ: LiveCodeConfig = {
  title: 'De la red a la pantalla, con las cuatro capas',
  steps: [
    {
      caption: 'Cada estado se dibuja y se mide en el simulador; la copia añade una línea de aviso.',
      files: [{ name: 'PantallaRuta.swift', code: 'switch estado {\ncase .cargando: …\ncase .vacio: …\ncase .error(let mensaje): …\ncase .lista(let envios, _): …\n}' }],
      active: 'PantallaRuta.swift',
      output: { cmd: 'cat salida-interfaz-1.txt', lines: ['cargando: alto 53', 'error: alto 82', 'lista: alto 169', 'lista desde copia: alto 193'] },
    },
    {
      caption: 'Sin red y sin copia hay error; al volver la red, un reintento lo reemplaza por la lista.',
      files: [{ name: 'InterfazTests.swift', code: 'Falso.respuesta = { (200, jsonDeEnvios) }\nawait modelo.cargar()' }],
      active: 'InterfazTests.swift',
      output: { cmd: 'cat salida-interfaz-3.txt', lines: ['sin red: error: Sin conexión y sin datos guardados.', 'al reintentar: lista de 3 (EN-4471, EN-4472, EN-4473), desde copia: false', 'otra vez sin red: lista de 3 (…), desde copia: true'] },
    },
  ],
};
