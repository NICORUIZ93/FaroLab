import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SAV02_MODELO: LiveCodeConfig = {
  title: 'El esquema revisa antes de guardar',
  steps: [
    {
      caption: 'Un pedido válido se guarda; trim quita los espacios y estado toma su valor por defecto.',
      files: [f('src/crear.ts', "const ana = await Pedido.create({ cliente: '  Ana ', ... });")],
      active: 'src/crear.ts',
      output: { cmd: 'npx tsx src/crear.ts', lines: ['guardado: Ana nuevo 90000'] },
    },
    {
      caption: 'Uno inválido se rechaza y Mongoose dice qué campos fallan.',
      files: [f('src/modelo.ts', "estado: { type: String, enum: ['nuevo', 'pagado', 'cancelado'] },", 'items: { type: [item], validate: (v) => v.length > 0 },')],
      active: 'src/modelo.ts',
      output: { cmd: 'npx tsx src/crear.ts', lines: ['rechazado por: estado, items', 'documentos: 3'] },
    },
  ],
};

export const SAV02_AGREGACION: LiveCodeConfig = {
  title: 'Un pipeline en tres etapas',
  steps: [
    {
      caption: '$match descarta lo cancelado antes de sumar.',
      files: [f('src/agregar.ts', "{ $match: { estado: { $ne: 'cancelado' } } },")],
      active: 'src/agregar.ts',
      output: { cmd: 'npx tsx src/agregar.ts', lines: ['pagados: [{"cliente":"Luis","total":700000},{"cliente":"Ana","total":30000}]'] },
    },
    {
      caption: '$group suma por cliente y $sort pone primero al que más gastó.',
      files: [f('src/agregar.ts', "{ $group: { _id: '$cliente', gasto: { $sum: '$total' } } },", '{ $sort: { gasto: -1 } },')],
      active: 'src/agregar.ts',
      output: { cmd: 'npx tsx src/agregar.ts', lines: ['Luis 700000 (1 pedidos)', 'Ana 120000 (2 pedidos)'] },
    },
    {
      caption: 'Con el índice se leen solo los documentos que se devuelven.',
      files: [f('src/agregar.ts', 'createIndex({ estado: 1, total: -1 });')],
      active: 'src/agregar.ts',
      output: { cmd: 'explain("executionStats")', lines: ['sin índice -> devueltos: 2 · documentos leídos: 3', 'con índice -> devueltos: 2 · documentos leídos: 2'] },
    },
  ],
};

export const SAV02_BORRADO: LiveCodeConfig = {
  title: 'Borrado que no destruye',
  steps: [
    {
      caption: 'Borrar es solo escribir una fecha y un autor.',
      files: [f('src/probar.ts', "updateOne({ _id: f._id }, { borradoEn: new Date(), borradoPor: 'soporte@aurora' });")],
      active: 'src/probar.ts',
      output: { cmd: 'npx tsx src/probar.ts', lines: ['visibles: 1', 'buscar la borrada: null'] },
    },
    {
      caption: 'Quien lo necesite puede pedir también las borradas.',
      files: [f('src/borrado.ts', 'if (!this.getOptions().conBorrados) this.where({ borradoEn: null });')],
      active: 'src/borrado.ts',
      output: { cmd: 'setOptions({ conBorrados: true })', lines: ['con borradas: 2 · la borró soporte@aurora'] },
    },
  ],
};
