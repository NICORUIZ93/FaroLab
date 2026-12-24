import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const MS04_SALUD_PESOS: LiveCodeConfig = {
  title: 'Elegir a qué copia llamar: salud y pesos',
  steps: [
    {
      caption: 'Por turnos: se cae una copia y la mitad de las llamadas falla.',
      files: [f('application.yml', 'spring.cloud.loadbalancer:', '  configurations: default')],
      active: 'application.yml',
      output: { cmd: 'curl localhost:8181/llamar/20', lines: ['{"FALLO":10,"copia-8182":10}'] },
    },
    {
      caption: 'Con comprobación de salud, el cliente deja de llamar a la caída.',
      files: [f('application.yml', 'spring.cloud.loadbalancer:', '  configurations: health-check', '  health-check:', '    interval: 2s')],
      active: 'application.yml',
      output: { cmd: 'curl localhost:8181/llamar/20', lines: ['{"copia-8182":20}'] },
    },
    {
      caption: 'Sin un bean RestClient, esa regla deja la lista vacía y falla todo.',
      files: [f('BalanceoApplication.java', '@Bean', 'RestClient clienteDeSalud() {', '    return RestClient.create();', '}')],
      active: 'BalanceoApplication.java',
      output: { cmd: 'si lo borras', lines: ['No servers available for service:', 'conductores-service'] },
    },
    {
      caption: 'Con pesos, la versión nueva recibe una parte pequeña.',
      files: [f('application.yml', '- { uri: "http://localhost:8182", metadata: { weight: 9 } }', '- { uri: "http://localhost:8192", metadata: { weight: 1 } }')],
      active: 'application.yml',
      output: { cmd: 'curl localhost:8181/llamar/100', lines: ['{"copia-8182":90,"copia-8192":10}'] },
    },
  ],
};
