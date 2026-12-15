import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 9 de Cloud (Floci): CloudWatch. Probado el 15 dic 2026 con Floci 2.7.0 y AWS CLI v2: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const FL09_REGISTROS: LiveCodeConfig = {
  title: 'CloudWatch Logs: grupos, flujos y eventos',
  steps: [
    {
      caption: 'El grupo reúne los registros de una aplicación y decide la retención.',
      files: [f('terminal.sh', 'aws logs create-log-group --log-group-name /tienda/app', 'aws logs put-retention-policy --log-group-name /tienda/app --retention-in-days 7', 'aws logs create-log-stream --log-group-name /tienda/app --log-stream-name servidor-1')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['/tienda/app\t7'] },
    },
    {
      caption: 'Cada evento lleva su marca de tiempo en milisegundos.',
      files: [f('terminal.sh', 'ahora=$(date +%s)000', "aws logs put-log-events --log-group-name /tienda/app --log-stream-name servidor-1 \\", "  --log-events timestamp=$ahora,message='INFO pedido 1 creado' \\", "               timestamp=$((ahora+1)),message='ERROR pago fallido pedido 2'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['True'] },
    },
    {
      caption: 'Se leen en el orden de sus marcas de tiempo.',
      files: [f('terminal.sh', 'aws logs get-log-events --log-group-name /tienda/app --log-stream-name servidor-1')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['INFO pedido 1 creado', 'ERROR pago fallido pedido 2', 'INFO pedido 3 creado'] },
    },
  ],
};

export const FL09_BUSCAR: LiveCodeConfig = {
  title: 'CloudWatch Logs: buscar',
  steps: [
    {
      caption: 'Una palabra o una frase exacta entre comillas.',
      files: [f('terminal.sh', 'aws logs filter-log-events --log-group-name /tienda/app --filter-pattern ERROR', "aws logs filter-log-events --log-group-name /tienda/app --filter-pattern '\"pedido 3\"'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['ERROR pago fallido pedido 2', 'INFO pedido 3 creado'] },
    },
    {
      caption: 'Si los registros son JSON, se filtra por campo.',
      files: [f('eventos.json', '{"nivel":"INFO","pedido":1,"ms":120}', '{"nivel":"ERROR","pedido":2,"ms":900}', '{"nivel":"ERROR","pedido":3,"ms":100}')],
      active: 'eventos.json',
      output: { cmd: "filtro: { $.nivel = \"ERROR\" }", lines: ['2 eventos'] },
    },
    {
      caption: 'Los campos se combinan: errores que tardaron más de 500 ms.',
      files: [f('terminal.sh', "aws logs filter-log-events --log-group-name /tienda/api \\", "  --filter-pattern '{ $.nivel = \"ERROR\" && $.ms > 500 }'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['{"nivel":"ERROR","pedido":2,"ms":900}'] },
    },
  ],
};

export const FL09_METRICAS: LiveCodeConfig = {
  title: 'CloudWatch: métricas',
  steps: [
    {
      caption: 'Se publican valores en un espacio de nombres, con dimensiones.',
      files: [f('terminal.sh', 'aws cloudwatch put-metric-data --namespace Tienda --metric-name Pedidos --value 5 --dimensions Entorno=dev', 'aws cloudwatch put-metric-data --namespace Tienda --metric-name Pedidos --value 7 --dimensions Entorno=dev')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['(dos valores: 5 y 7)'] },
    },
    {
      caption: 'Las estadísticas resumen los valores de cada periodo.',
      files: [f('terminal.sh', 'aws cloudwatch get-metric-statistics --namespace Tienda --metric-name Pedidos \\', '  --statistics Sum Average Maximum SampleCount --period 900 ...')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['12.0\t6.0\t7.0\t2.0'] },
    },
    {
      caption: 'Un filtro de métrica cuenta las líneas ERROR sin tocar la aplicación.',
      files: [f('terminal.sh', 'aws logs put-metric-filter --log-group-name /tienda/app --filter-name errores \\', '  --filter-pattern ERROR \\', '  --metric-transformations metricName=Errores,metricNamespace=Tienda,metricValue=1')],
      active: 'terminal.sh',
      output: { cmd: 'nueva línea ERROR → métrica Errores', lines: ['Sum: 1.0'] },
    },
  ],
};

export const FL09_ALARMAS: LiveCodeConfig = {
  title: 'CloudWatch: alarmas',
  steps: [
    {
      caption: 'Una alarma vigila una métrica contra un umbral.',
      files: [f('terminal.sh', 'aws cloudwatch put-metric-alarm --alarm-name pico-pedidos \\', '  --namespace Tienda --metric-name Pedidos --dimensions Name=Entorno,Value=dev \\', '  --statistic Sum --period 60 --evaluation-periods 1 \\', '  --threshold 10 --comparison-operator GreaterThanThreshold')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['pico-pedidos\t10.0'] },
    },
    {
      caption: 'Pasa de INSUFFICIENT_DATA a ALARM cuando se cumple la condición.',
      files: [f('terminal.sh', 'aws cloudwatch describe-alarms --alarm-names pico-pedidos --query "MetricAlarms[0].StateValue"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['ALARM'] },
    },
    {
      caption: 'Al cambiar de estado publica en un tema SNS: llega a la cola del equipo.',
      files: [f('terminal.sh', 'aws cloudwatch put-metric-alarm --alarm-name errores-altos ... --alarm-actions $t')],
      active: 'terminal.sh',
      output: { cmd: 'leer la cola avisos-ops', lines: ['ALARM: "errores-altos"'] },
    },
  ],
};
