import { LiveCodeConfig } from './codigo-vivo-model';

export const IOS06_MODEL_CONTEXT: LiveCodeConfig = {
  title: 'SwiftData: insertar, guardar y reabrir',
  steps: [
    {
      caption: 'Un @Model es una clase normal; el contexto lleva la cuenta de lo pendiente hasta save().',
      files: [{ name: 'main.swift', code: 'contexto.insert(Envio(guia: "EN-4472", destinatario: "Luis Pardo", pesoGramos: 800))\nprint(contexto.hasChanges)   // true\ntry contexto.save()\nprint(contexto.hasChanges)   // false' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['¿hay cambios sin guardar? true', '¿hay cambios sin guardar? false'] },
    },
    {
      caption: 'Un contenedor nuevo encuentra lo guardado; sin save() no llegó nada al disco.',
      files: [{ name: 'main.swift', code: 'let otro = try ModelContainer(for: Envio.self, configurations: ModelConfiguration(url: archivo))\nprint(try otro.mainContext.fetchCount(FetchDescriptor<Envio>()))' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['con save():  al reabrir hay 2 envíos', 'sin save():  al reabrir hay 0 envíos'] },
    },
  ],
};

export const IOS06_CONSULTAS: LiveCodeConfig = {
  title: 'SwiftData: consultas con #Predicate y @Query',
  steps: [
    {
      caption: 'El almacén filtra, ordena y limita; fetchCount solo cuenta.',
      files: [{ name: 'main.swift', code: 'var pesados = FetchDescriptor<Envio>(\n    predicate: #Predicate { $0.pesoGramos > 1000 },\n    sortBy: [SortDescriptor(\\.pesoGramos, order: .reverse)]\n)\npesados.fetchLimit = 2' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['pesados: ["EN-4475", "EN-4476", "EN-4473"]', 'los 2 más pesados: ["EN-4475", "EN-4476"]'] },
    },
    {
      caption: 'Una función propia no se puede traducir al almacén: el compilador lo rechaza.',
      files: [{ name: 'main.swift', code: 'func esPesado(_ peso: Int) -> Bool { peso > 1000 }\nFetchDescriptor<Envio>(predicate: #Predicate { esPesado($0.pesoGramos) })' }],
      active: 'main.swift',
      output: { cmd: 'swift build', lines: ["error: Global functions are not supported in this predicate"] },
    },
  ],
};

export const IOS06_RELACIONES: LiveCodeConfig = {
  title: 'SwiftData: relaciones y reglas de borrado',
  steps: [
    {
      caption: 'Con .cascade, borrar la ruta borra sus tres envíos.',
      files: [{ name: 'Modelo.swift', code: '@Relationship(deleteRule: .cascade, inverse: \\Envio.ruta)\nvar envios: [Envio] = []' }],
      active: 'Modelo.swift',
      output: { cmd: 'swift run -q', lines: ['antes: rutas = 1 · envíos = 3', 'después: rutas = 0 · envíos = 0'] },
    },
    {
      caption: 'Con .nullify, los envíos quedan sueltos, con ruta = nil.',
      files: [{ name: 'Modelo.swift', code: '@Relationship(deleteRule: .nullify, inverse: \\Envio.ruta)\nvar envios: [Envio] = []' }],
      active: 'Modelo.swift',
      output: { cmd: 'swift run -q', lines: ['antes: rutas = 1 · envíos = 3', 'después: rutas = 0 · envíos = 3'] },
    },
  ],
};

export const IOS06_MIGRACIONES: LiveCodeConfig = {
  title: 'SwiftData: migrar de la versión 1 a la 2',
  steps: [
    {
      caption: 'Con un valor por defecto, las filas viejas reciben prioridad 0 y se pueden editar.',
      files: [{ name: 'Esquemas.swift', code: 'enum EsquemaV2: VersionedSchema {\n    @Model final class Envio {\n        var guia: String\n        var destinatario: String\n        var prioridad: Int = 0\n    }\n}' }],
      active: 'Esquemas.swift',
      output: { cmd: 'swift run -q', lines: ['EN-4472 · Luis Pardo · prioridad 0', 'EN-4473 · Marta Rey · prioridad 0', 'tras editar: [5, 0]'] },
    },
    {
      caption: 'Sin valor por defecto, la migración ligera se rinde.',
      files: [{ name: 'Esquemas.swift', code: 'var prioridad: Int   // sin = 0' }],
      active: 'Esquemas.swift',
      output: { cmd: 'swift run -q', lines: ['la migración falló', 'Validation error missing attribute values on mandatory destination attribute'] },
    },
  ],
};
