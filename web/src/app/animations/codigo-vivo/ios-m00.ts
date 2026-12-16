import { LiveCodeConfig } from './codigo-vivo-model';

export const IOS00_OPCIONALES: LiveCodeConfig = {
  title: 'Swift: opcionales, de lo que puede faltar a lo que no',
  steps: [
    {
      caption: 'El teléfono puede faltar: se declara en el tipo (String?). Forzarlo con ! compila, pero se cae si es nil.',
      files: [{
        name: 'main.swift',
        code: 'let envio = try leer("EN-4472;Luis Pardo;;800;")\n// ✘ ! confía en que hay valor\nprint("teléfono: \\(envio.telefono!)")',
      }],
      active: 'main.swift',
      output: { cmd: 'swift run', lines: ['Fatal error: Unexpectedly found nil while unwrapping an Optional value'] },
    },
    {
      caption: 'Con ?? se da un valor por defecto, y con ?. se encadena sin romper: el programa sigue.',
      files: [{
        name: 'main.swift',
        code: 'let envio = try leer("EN-4472;Luis Pardo;;800;")\nlet telefono = envio.telefono ?? "sin teléfono"\nlet digitos = envio.telefono?.count ?? 0\nprint("\\(telefono) (\\(digitos) dígitos)")',
      }],
      active: 'main.swift',
      output: { cmd: 'swift run', lines: ['sin teléfono (0 dígitos)'] },
    },
  ],
};

export const IOS00_STRUCT_CLASS: LiveCodeConfig = {
  title: 'Swift: struct copia, class comparte',
  steps: [
    {
      caption: 'Una struct se copia al asignar: cambiar la copia no toca el original.',
      files: [{
        name: 'main.swift',
        code: 'var original = Direccion(calle: "Cra 7 #12-30", ciudad: "Bogotá")\nvar copia = original\ncopia.ciudad = "Cali"\nprint(original.ciudad, copia.ciudad)',
      }],
      active: 'main.swift',
      output: { cmd: 'swift run', lines: ['Bogotá Cali'] },
    },
    {
      caption: 'Una class se comparte: los dos nombres señalan el mismo camión, y === lo confirma.',
      files: [{
        name: 'main.swift',
        code: 'let camion = Camion(placa: "ABC123", cargaKg: 0)\nlet otroNombre = camion\notroNombre.cargaKg = 40\nprint(camion.cargaKg, camion === otroNombre)',
      }],
      active: 'main.swift',
      output: { cmd: 'swift run', lines: ['40 true'] },
    },
  ],
};

export const IOS00_ENUM_PROTOCOLO: LiveCodeConfig = {
  title: 'Swift: enums con valores asociados y switch exhaustivo',
  steps: [
    {
      caption: 'Cada caso lleva solo los datos que le tocan: no existe «entregado sin firma».',
      files: [{
        name: 'Estado.swift',
        code: 'enum EstadoEnvio {\n    case recibido\n    case enRuta(conductor: String)\n    case entregado(firma: String)\n    case fallido(motivo: String, intentos: Int)\n}',
      }],
      active: 'Estado.swift',
      output: { cmd: 'swift run', lines: ['en ruta con Camila', 'entregado, firmó L. Pardo'] },
    },
    {
      caption: 'Si agregas un caso y olvidas tratarlo, el compilador lo avisa antes de ejecutar.',
      files: [{
        name: 'Estado.swift',
        code: 'enum EstadoEnvio {\n    case recibido\n    case devuelto   // ← caso nuevo\n    case enRuta(conductor: String)\n    // ...\n}',
      }],
      active: 'Estado.swift',
      output: { cmd: 'swift build', lines: ['error: switch must be exhaustive'] },
    },
  ],
};

export const IOS00_CLOSURES_GENERICOS: LiveCodeConfig = {
  title: 'Swift: closures, colecciones y genéricos con restricción',
  steps: [
    {
      caption: 'filter, map y reduce dicen qué quieres de la lista, sin escribir el bucle.',
      files: [{
        name: 'main.swift',
        code: 'let pesados = envios.filter { $0.pesoGramos > 1000 }.map(\\.guia)\nlet totalKg = Double(envios.map(\\.pesoGramos).reduce(0, +)) / 1000\nprint(pesados, totalKg)',
      }],
      active: 'main.swift',
      output: { cmd: 'swift run', lines: ['["EN-4473", "EN-4476"] 4.6'] },
    },
    {
      caption: 'Un genérico con restricción (K: Comparable) rechaza en compilación una clave que no se puede comparar.',
      files: [{
        name: 'main.swift',
        code: '// ✘ [Int] no es Comparable\nlet r = mayorPor([envio]) { [$0.pesoGramos] }',
      }],
      active: 'main.swift',
      output: { cmd: 'swift build', lines: ["error: ... requires that '[Int]' conform to 'Comparable'"] },
    },
  ],
};

export const IOS00_OWNERSHIP: LiveCodeConfig = {
  title: 'Swift: ~Copyable, borrowing y consuming',
  steps: [
    {
      caption: 'borrowing mira sin quedarse con el valor: se puede repetir. consuming lo gasta.',
      files: [{
        name: 'main.swift',
        code: 'func demo() {\n    let sello = Sello(codigo: "S-0042")\n    print(inspeccionar(sello))   // borrowing\n    print(inspeccionar(sello))   // otra vez\n    print(sello.usar())          // consuming\n}',
      }],
      active: 'main.swift',
      output: { cmd: 'swift run', lines: ['6', '6', 'entrega sellada con S-0042'] },
    },
    {
      caption: 'Usar un sello dos veces ya no es un error de lógica: es un error de compilación.',
      files: [{
        name: 'main.swift',
        code: 'func demo() {\n    let sello = Sello(codigo: "S-0042")\n    print(sello.usar())\n    print(sello.usar())   // ✘\n}',
      }],
      active: 'main.swift',
      output: { cmd: 'swift build', lines: ["error: 'sello' consumed more than once"] },
    },
  ],
};
