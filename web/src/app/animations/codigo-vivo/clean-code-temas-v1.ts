import { LiveCodeConfig } from './codigo-vivo-model';

// Las salidas provienen de la ejecución real con OpenJDK.

export const CC3_CODE_REVIEW: LiveCodeConfig = {
  title: 'Revisión de código: PR pequeño, con pruebas y sin depuración olvidada',
  steps: [
    {
      caption: 'Un PR pequeño y probado pasa la lista automática y deja la revisión humana para el diseño.',
      files: [{ name: 'RevisionPR.java', code: 'revisar(new PullRequest(120, true, false));\nrevisar(new PullRequest(520, false, true));' }],
      active: 'RevisionPR.java',
      output: { cmd: 'java RevisionPR.java', lines: ['PR limpio: APROBADO', 'PR con problemas (3): [PR demasiado grande (>400 lineas): dividir antes de revisar, Faltan pruebas automatizadas para el cambio, Eliminar System.out.println de depuracion]'] },
    },
  ],
};

export const CC3_SONARQUBE: LiveCodeConfig = {
  title: 'SonarQube: Quality Gate automático antes de fusionar',
  steps: [
    {
      caption: 'La puerta de calidad aprueba si hay 0 bugs críticos, cobertura >= 80 % y complejidad <= 10.',
      files: [{ name: 'PuertaCalidad.java', code: 'evaluar(new MetricasSonar(0, 86.5, 6));\nevaluar(new MetricasSonar(1, 72.0, 14));' }],
      active: 'PuertaCalidad.java',
      output: { cmd: 'java PuertaCalidad.java', lines: ['Rama limpia -> QUALITY GATE: PASSED', 'Rama rota   -> QUALITY GATE: FAILED (bugs criticos=1, cobertura 72.0% < 80.0%, complejidad 14 > 10)'] },
    },
  ],
};

export const CC7_CODIGO_HEREDADO: LiveCodeConfig = {
  title: 'Código heredado: introducir una costura (Reloj) para probar sin reescribir',
  steps: [
    {
      caption: 'Inyectar un Reloj vuelve determinista un cálculo que antes dependía de LocalTime.now().',
      files: [{ name: 'CosturaHeredada.java', code: 'calcularRecargoNocturno(() -> LocalTime.of(10, 0));\ncalcularRecargoNocturno(() -> LocalTime.of(22, 0));' }],
      active: 'CosturaHeredada.java',
      output: { cmd: 'java CosturaHeredada.java', lines: ['10:00 -> recargo=0', '22:00 -> recargo=1500'] },
    },
  ],
};

export const CC10_DDD: LiveCodeConfig = {
  title: 'DDD: la raíz del agregado protege sus invariantes',
  steps: [
    {
      caption: 'Tras confirmar(), el agregado rechaza nuevos ítems y devuelve una copia inmutable.',
      files: [{ name: 'AgregadoPedido.java', code: 'pedido.agregarItem("CAJA-01");\npedido.confirmar();\npedido.agregarItem("CAJA-02");' }],
      active: 'AgregadoPedido.java',
      output: { cmd: 'java AgregadoPedido.java', lines: ['Confirmado con items: [CAJA-01]', 'Invariante protegida: No se puede modificar un pedido confirmado'] },
    },
  ],
};

export const CC11_CQRS: LiveCodeConfig = {
  title: 'CQRS: comandos validan y escriben; consultas leen la proyección en O(1)',
  steps: [
    {
      caption: 'Los comandos validan reglas y actualizan la proyección; un monto inválido no contamina la lectura.',
      files: [{ name: 'CqrsReparto.java', code: 'ejecutarComando(new CrearPedidoCmd("Bogota", 12000));\nejecutarComando(new CrearPedidoCmd("Bogota", 8000));\nconsultarTotalCiudad("Bogota");' }],
      active: 'CqrsReparto.java',
      output: { cmd: 'java CqrsReparto.java', lines: ['Lectura O(1) Bogota: 20000', 'Comando rechazado: El monto debe ser positivo'] },
    },
  ],
};
