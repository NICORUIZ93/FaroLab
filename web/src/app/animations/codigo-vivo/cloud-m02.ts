import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 2 de Cloud (Floci): DynamoDB. Probado el 15 dic 2026 con Floci 2.7.0: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const FL02_ITEMS: LiveCodeConfig = {
  title: 'DynamoDB: tablas e ítems',
  steps: [
    {
      caption: 'La tabla se define por su clave primaria.',
      files: [f('terminal.sh', 'aws dynamodb create-table --table-name Productos \\', '  --attribute-definitions AttributeName=sku,AttributeType=S \\', '  --key-schema AttributeName=sku,KeyType=HASH \\', '  --billing-mode PAY_PER_REQUEST')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Productos\tACTIVE'] },
    },
    {
      caption: 'Cada valor lleva su tipo: S texto, N número, BOOL, L, M.',
      files: [f('item.json', '{', '  "sku": {"S": "ZA-40"},', '  "nombre": {"S": "Zapatilla Aurora"},', '  "precio": {"N": "189900"},', '  "disponible": {"BOOL": true}', '}')],
      active: 'item.json',
      output: { cmd: 'aws dynamodb put-item --table-name Productos --item file://item.json', lines: [] },
    },
    {
      caption: 'get-item busca por clave, en milisegundos.',
      files: [f('terminal.sh', "aws dynamodb get-item --table-name Productos \\", "  --key '{\"sku\": {\"S\": \"ZA-40\"}}' \\", "  --query 'Item.[nombre.S, precio.N]' --output text")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Zapatilla Aurora\t189900'] },
    },
  ],
};

export const FL02_QUERY: LiveCodeConfig = {
  title: 'DynamoDB: query frente a scan',
  steps: [
    {
      caption: 'query lee solo la partición del cliente.',
      files: [f('terminal.sh', 'aws dynamodb query --table-name Pedidos \\', '  --key-condition-expression "cliente = :c" \\', "  --expression-attribute-values '{\":c\": {\"S\": \"luis\"}}' \\", "  --query '[Count, ScannedCount]'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['1\t1'] },
    },
    {
      caption: 'scan examina toda la tabla y filtra después.',
      files: [f('terminal.sh', 'aws dynamodb scan --table-name Pedidos \\', '  --filter-expression "cliente = :c" \\', "  --expression-attribute-values '{\":c\": {\"S\": \"luis\"}}' \\", "  --query '[Count, ScannedCount]'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['1\t5'] },
    },
    {
      caption: 'La clave de ordenación permite rangos y orden inverso.',
      files: [f('terminal.sh', 'aws dynamodb query --table-name Pedidos \\', '  --key-condition-expression "cliente = :c" \\', "  --expression-attribute-values '{\":c\": {\"S\": \"ana\"}}' \\", '  --no-scan-index-forward --limit 1')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['2026-03-10  (el pedido más reciente de ana)'] },
    },
  ],
};

export const FL02_ESCRITURAS: LiveCodeConfig = {
  title: 'DynamoDB: escrituras seguras',
  steps: [
    {
      caption: 'update-item cambia un atributo y deja el resto.',
      files: [f('terminal.sh', 'aws dynamodb update-item --table-name Pedidos \\', '  --key \'{"cliente": {"S": "ana"}, "fecha": {"S": "2026-03-10"}}\' \\', '  --update-expression "SET estado = :e"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['ENVIADO\t45000'] },
    },
    {
      caption: 'status es palabra reservada: se usa un alias #s.',
      files: [f('terminal.sh', 'aws dynamodb update-item --table-name Pedidos ... \\', '  --update-expression "SET #s = :s" \\', '  --expression-attribute-names \'{"#s": "status"}\'')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['(sin #s: «Attribute name is a reserved keyword»)'] },
    },
    {
      caption: 'Una condición evita pisar un ítem existente.',
      files: [f('terminal.sh', 'aws dynamodb put-item --table-name Pedidos ... \\', '  --condition-expression "attribute_not_exists(cliente)"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['The conditional request failed'] },
    },
  ],
};

export const FL02_INDICES: LiveCodeConfig = {
  title: 'DynamoDB: índices secundarios',
  steps: [
    {
      caption: 'Sin índice, «los ENVIADOS» exige un scan.',
      files: [f('terminal.sh', 'aws dynamodb scan --table-name Pedidos \\', '  --filter-expression "estado = :e"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['(lee toda la tabla)'] },
    },
    {
      caption: 'Un índice da otra clave de búsqueda.',
      files: [f('indice.json', '{"Create": {', '  "IndexName": "por-estado",', '  "KeySchema": [', '    {"AttributeName": "estado", "KeyType": "HASH"},', '    {"AttributeName": "fecha", "KeyType": "RANGE"}],', '  "Projection": {"ProjectionType": "ALL"}}}')],
      active: 'indice.json',
      output: { cmd: 'aws dynamodb update-table ...', lines: ['por-estado'] },
    },
    {
      caption: 'Ahora es un query, de todos los clientes.',
      files: [f('terminal.sh', 'aws dynamodb query --table-name Pedidos \\', '  --index-name por-estado \\', '  --key-condition-expression "estado = :e"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['ana\t2026-02-03', 'marta\t2026-02-14', 'ana\t2026-03-10'] },
    },
  ],
};
