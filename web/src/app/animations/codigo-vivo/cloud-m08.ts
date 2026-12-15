import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 8 de Cloud (Floci): API Gateway. Probado el 15 dic 2026 con Floci 2.7.0 y AWS CLI v2: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const FL08_API: LiveCodeConfig = {
  title: 'API Gateway: de la función a una dirección web',
  steps: [
    {
      caption: 'La API es la puerta; la integración la conecta con la función.',
      files: [f('terminal.sh', 'api=$(aws apigatewayv2 create-api --name tienda --protocol-type HTTP ...)', 'integ=$(aws apigatewayv2 create-integration --api-id $api \\', '  --integration-type AWS_PROXY \\', '  --integration-uri arn:aws:lambda:us-east-1:000000000000:function:eco ...)')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['(ids guardados en $api y $integ)'] },
    },
    {
      caption: 'La ruta une método y camino; la etapa publica la API.',
      files: [f('terminal.sh', "aws apigatewayv2 create-route --api-id $api --route-key 'GET /productos' --target integrations/$integ", 'aws apigatewayv2 create-stage --api-id $api --stage-name v1 --auto-deploy')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['GET /productos', 'v1'] },
    },
    {
      caption: 'Una petición web llega a la función y vuelve su respuesta.',
      files: [f('terminal.sh', 'curl -s http://localhost:4566/restapis/$api/v1/_user_request_/productos')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['{"metodo": "GET", "ruta": "/productos", "consulta": null, ...}'] },
    },
  ],
};

export const FL08_RUTAS: LiveCodeConfig = {
  title: 'API Gateway: rutas, parámetros y cuerpos',
  steps: [
    {
      caption: 'Las llaves capturan una parte variable del camino.',
      files: [f('terminal.sh', "aws apigatewayv2 create-route --api-id $api --route-key 'GET /productos/{id}' --target integrations/$integ", 'curl -s "$base/productos/7?color=azul"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['"consulta": {"color": "azul"}, "parametros": {"id": "7"}'] },
    },
    {
      caption: 'Un POST lleva su cuerpo como texto.',
      files: [f('terminal.sh', "curl -s -X POST -H 'content-type: application/json' \\", "  -d '{\"sku\":\"ZA-40\",\"precio\":189900}' $base/productos")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['"cuerpo": "{\\"sku\\":\\"ZA-40\\",\\"precio\\":189900}"'] },
    },
    {
      caption: 'Lo que no definiste responde 404.',
      files: [f('terminal.sh', "curl -s -o /dev/null -w '%{http_code}\\n' $base/nada", "curl -s -o /dev/null -w '%{http_code}\\n' -X DELETE $base/productos")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['404', '404'] },
    },
  ],
};

export const FL08_PRODUCTOS: LiveCodeConfig = {
  title: 'API de productos con DynamoDB',
  steps: [
    {
      caption: 'Una función decide según el método y el sku de la ruta.',
      files: [f('productos.py', 'tabla = boto3.resource("dynamodb").Table("Productos")', '', 'def lambda_handler(event, context):', '    metodo = event["requestContext"]["http"]["method"]', '    sku = (event.get("pathParameters") or {}).get("sku")', '    if metodo == "GET" and sku: ...  # leer uno', '    if metodo == "POST": ...         # crear', '    if metodo == "DELETE" and sku: ...')],
      active: 'productos.py',
      output: { cmd: 'zip -q productos.zip productos.py', lines: [] },
    },
    {
      caption: 'POST crea el producto y GET lo lee desde DynamoDB.',
      files: [f('terminal.sh', "curl -s -X POST -H 'content-type: application/json' -d '{\"sku\":\"ZA-40\",...}' $base2/productos", 'curl -s $base2/productos/ZA-40')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['{"sku": "ZA-40", "nombre": "Zapatilla Aurora", "precio": 189900}'] },
    },
    {
      caption: 'Un sku inexistente da 404; DELETE lo borra de la tabla.',
      files: [f('terminal.sh', "curl -s -o /dev/null -w '%{http_code}' $base2/productos/NO-EXISTE", 'curl -s -X DELETE $base2/productos/CA-M', 'aws dynamodb scan --table-name Productos --select COUNT')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['404', '{"borrado": "CA-M"}', '1'] },
    },
  ],
};

export const FL08_REST_CORS: LiveCodeConfig = {
  title: 'API REST y CORS',
  steps: [
    {
      caption: 'En la API REST se arma el árbol: recurso, método e integración.',
      files: [f('terminal.sh', 'aws apigateway create-resource --rest-api-id $rid --parent-id $raiz --path-part productos', 'aws apigateway put-method --rest-api-id $rid --resource-id $pid --http-method GET --authorization-type NONE', 'aws apigateway put-integration ... --type AWS_PROXY --integration-http-method POST --uri <ARN de la función>')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['GET', 'AWS_PROXY'] },
    },
    {
      caption: 'create-deployment publica el árbol en una etapa.',
      files: [f('terminal.sh', 'aws apigateway create-deployment --rest-api-id $rid --stage-name prod', 'curl -s http://localhost:4566/restapis/$rid/prod/_user_request_/productos')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['{"ruta":"/productos","metodo":"GET"}'] },
    },
    {
      caption: 'CORS deja que páginas de otro origen lean la respuesta.',
      files: [f('terminal.sh', "aws apigatewayv2 update-api --api-id $api --cors-configuration AllowOrigins='*',AllowMethods='GET,POST'", "curl -si -H 'Origin: http://mi-pagina.com' $base/productos")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Access-Control-Allow-Origin: *'] },
    },
  ],
};
