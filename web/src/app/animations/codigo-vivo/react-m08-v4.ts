import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const RX08_QUERY: LiveCodeConfig = {
  title: 'Una clave, una petición',
  steps: [
    {
      caption: 'Dos componentes, un GET.',
      files: [f('Pedidos.jsx', 'useQuery({ queryKey: ["pedidos"], queryFn: pedir })')],
      active: 'Pedidos.jsx',
      output: { cmd: 'npx tsx probar/consulta.jsx', lines: ['antes: Cargando…', 'lista: Ana, Luis | resumen: 2 pedidos', 'peticiones GET: 1'] },
    },
  ],
};

export const RX08_MUTACION: LiveCodeConfig = {
  title: 'Cambiar y volver a pedir',
  steps: [
    {
      caption: 'Tras crear, se recarga.',
      files: [f('Nuevo.jsx', 'onSuccess: () => cliente.invalidateQueries({ queryKey: ["pedidos"] })')],
      active: 'Nuevo.jsx',
      output: { cmd: 'npx tsx probar/mutacion.jsx', lines: ['tras crear: Ana, Luis, Eva'] },
    },
    {
      caption: 'Si falla, se explica.',
      files: [f('Nuevo.jsx', 'mutation.error.message')],
      active: 'Nuevo.jsx',
      output: { cmd: 'npx tsx probar/mutacion.jsx', lines: ['sin cliente: HTTP 400'] },
    },
  ],
};
