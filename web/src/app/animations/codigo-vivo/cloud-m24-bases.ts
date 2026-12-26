import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CL24_BUSCAR: LiveCodeConfig = {
  title: 'Buscar aunque escribas mal',
  steps: [
    {
      caption: 'La consulta permite una o dos letras de diferencia.',
      files: [f('buscar.py', '{"query": texto, "fuzziness": "AUTO"}')],
      active: 'buscar.py',
      output: { cmd: 'python3 buscar.py $BUSCADOR cafetra', lines: ['Cafetera de goteo', 'Cafetera italiana', '2 resultado(s)'] },
    },
  ],
};

export const CL24_DOCUMENTOS: LiveCodeConfig = {
  title: 'Cada ficha con sus campos',
  steps: [
    {
      caption: 'Solo las cafeteras tienen tazas; la silla tiene altura.',
      files: [f('fichas.js', '{nombre: "Cafetera de goteo", tazas: 12}', 'db.fichas.find({tazas: {$gte: 8}})')],
      active: 'fichas.js',
      output: { cmd: 'mongosh fichas.js', lines: ['grande: Cafetera de goteo'] },
    },
    {
      caption: 'También se busca dentro de un objeto anidado.',
      files: [f('fichas.js', 'db.fichas.find({"altura.maxima": {$gte: 100}})')],
      active: 'fichas.js',
      output: { cmd: 'mongosh fichas.js', lines: ['alta: Silla de oficina'] },
    },
  ],
};

export const CL24_GRAFO: LiveCodeConfig = {
  title: 'Dos saltos para recomendar',
  steps: [
    {
      caption: 'Ana sigue a Luis y Sofía; ellos siguen a otros.',
      files: [f('grafo.py', ".out('sigue').aggregate('ya')", ".out('sigue').where(without('ya'))")],
      active: 'grafo.py',
      output: { cmd: 'entorno/bin/python grafo.py', lines: ['marta: 2 en común', 'pedro: 1 en común'] },
    },
  ],
};

export const CL24_REPORTE: LiveCodeConfig = {
  title: 'Los reportes van aparte',
  steps: [
    {
      caption: 'COPY carga el archivo de S3 con el permiso de un rol.',
      files: [f('reporte.sql', "COPY ventas FROM 's3://aurora-ventas/ventas.csv'", "  IAM_ROLE '...:role/lector-ventas' FORMAT AS CSV;")],
      active: 'reporte.sql',
      output: { cmd: 'psql < reporte.sql', lines: ['2026-01|598000', '2026-02|527000'] },
    },
  ],
};
