import { LiveCodeConfig } from './codigo-vivo-model';

export const IOS12_LLAVERO: LiveCodeConfig = {
  title: 'Llavero: guardar, leer y borrar un secreto',
  steps: [
    {
      caption: 'SecItemUpdate primero y SecItemAdd si no existe: guardar dos veces no duplica el elemento.',
      files: [{ name: 'Llavero.swift', code: 'let estado = SecItemUpdate(consulta(cuenta) as CFDictionary, cambio as CFDictionary)\nif estado == errSecItemNotFound {\n    SecItemAdd(alta as CFDictionary, nil)\n}' }],
      active: 'Llavero.swift',
      output: { cmd: 'swift run -q', lines: ['guardado', 'leído: secreto-abc', 'borrado'] },
    },
    {
      caption: 'El mismo secreto es invisible desde otro servicio: el sistema responde «no existe».',
      files: [{ name: 'main.swift', code: 'let otro = Llavero(servicio: "com.otra.app")\ntry otro.leer(cuenta: "token")   // errSecItemNotFound' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['mismo servicio: secreto-abc', 'otro servicio: noEncontrado'] },
    },
  ],
};

export const IOS12_PINNING: LiveCodeConfig = {
  title: 'Fijar el certificado del servidor',
  steps: [
    {
      caption: 'Sin fijación, el sistema rechaza un certificado que no reconoce.',
      files: [{ name: 'main.swift', code: 'try await URLSession.shared.data(from: url)' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['sin fijación, el sistema dice: -1202'] },
    },
    {
      caption: 'El delegado calcula la huella SHA-256 del certificado y solo acepta la esperada.',
      files: [{ name: 'Fijador.swift', code: 'let huella = SHA256.hash(data: datos)...\nif huella == huellaEsperada {\n    return (.useCredential, URLCredential(trust: confianza))\n}\nreturn (.cancelAuthenticationChallenge, nil)' }],
      active: 'Fijador.swift',
      output: { cmd: 'swift run -q Ruta <huella correcta>', lines: ['huella coincide, respuesta: ok'] },
    },
    {
      caption: 'Con otra huella la conexión se cancela antes de enviar nada.',
      files: [{ name: 'terminal', code: 'swift run -q Ruta 0000000000000000…' }],
      active: 'terminal',
      output: { cmd: 'swift run -q Ruta 000…', lines: ['conexión cancelada: -999'] },
    },
  ],
};

export const IOS12_REGISTRO: LiveCodeConfig = {
  title: 'os.Logger: dejar rastro que se pueda leer',
  steps: [
    {
      caption: 'Un Logger con subsistema y categoría; log show filtra por subsistema.',
      files: [{ name: 'main.swift', code: 'let registro = Logger(subsystem: "com.farolab.ruta", category: "red")\nregistro.notice("marca-uno: reintento \\(2, privacy: .public) de \\(5, privacy: .public)")\nregistro.error("marca-dos: la sincronización falló")' }],
      active: 'main.swift',
      output: { cmd: 'log show --predicate \'subsystem == "com.farolab.ruta"\'', lines: ['marca-dos: la sincronización falló', 'marca-uno: reintento 2 de 5'] },
    },
    {
      caption: 'Un valor marcado .private se lee como <private>; sin marca, aquí se vio completo.',
      files: [{ name: 'main.swift', code: 'registro.notice("… \\(correo, privacy: .private) …")\nregistro.notice("… \\(correo) sin marcar")' }],
      active: 'main.swift',
      output: { cmd: 'log show …', lines: ['marca-tres: entró <private> con 3 permisos', 'marca-tresb: entró marta@ejemplo.com sin marcar'] },
    },
  ],
};

export const IOS12_SYNC: LiveCodeConfig = {
  title: 'Cola de salida con retroceso e idempotencia',
  steps: [
    {
      caption: 'La espera se duplica en cada intento hasta un tope; el reloj es falso en las pruebas.',
      files: [{ name: 'Retroceso.swift', code: 'let factor = 1 << min(intento, 20)\nreturn min(base * factor, tope)   // 1 s, 2 s, 4 s … 30 s' }],
      active: 'Retroceso.swift',
      output: { cmd: 'swift test', lines: ['Test run with 2 tests in 0 suites passed'] },
    },
    {
      caption: 'El reintento lleva el mismo identificador: si la respuesta se perdió, no se aplica dos veces.',
      files: [{ name: 'Cola.swift', code: 'try await servidor.enviar(operacion)   // mismo operacion.id en cada reintento' }],
      active: 'Cola.swift',
      output: { cmd: 'swift test', lines: ['Test run with 1 test in 0 suites passed'] },
    },
    {
      caption: 'Un servidor sin idempotencia duplica el cobro y la prueba lo detecta.',
      files: [{ name: 'Pruebas.swift', code: '#expect(await servidor.cobros.count == 1)' }],
      active: 'Pruebas.swift',
      output: { cmd: 'swift test', lines: ['Test run with 1 test in 0 suites failed'] },
    },
  ],
};
