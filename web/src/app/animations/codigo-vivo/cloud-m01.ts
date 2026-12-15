import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 1 de Cloud (Floci): S3. Probado el 15 dic 2026 con Floci 2.7.0: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const FL01_OBJETOS: LiveCodeConfig = {
  title: 'S3: buckets y objetos',
  steps: [
    {
      caption: 'Un bucket es un contenedor con nombre.',
      files: [f('terminal.sh', 'aws s3 mb s3://tienda-aurora')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['make_bucket: tienda-aurora'] },
    },
    {
      caption: 'Un objeto es un archivo con su clave.',
      files: [f('terminal.sh', 'aws s3 cp zapatillas.txt s3://tienda-aurora/zapatillas.txt', 'aws s3 ls s3://tienda-aurora/')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['upload: ./zapatillas.txt to s3://tienda-aurora/zapatillas.txt', '2026-12-15 16:06:00         28 zapatillas.txt'] },
    },
    {
      caption: 'head-object lee sus metadatos sin descargarlo.',
      files: [f('terminal.sh', 'aws s3api head-object --bucket tienda-aurora \\', '  --key catalogo/zapatillas.json --query "{tipo: ContentType, metadatos: Metadata}"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['{', '    "tipo": "application/json",', '    "metadatos": {', '        "origen": "taller",', '        "proyecto": "aurora"', '    }', '}'] },
    },
  ],
};

export const FL01_PREFIJOS: LiveCodeConfig = {
  title: 'S3: prefijos y sync',
  steps: [
    {
      caption: 'sync sube una carpeta entera con su estructura.',
      files: [f('terminal.sh', 'aws s3 sync catalogo s3://tienda-aurora/catalogo/')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['upload: catalogo/indice.txt to s3://tienda-aurora/catalogo/indice.txt', 'upload: catalogo/zapatos/aurora.txt to s3://tienda-aurora/catalogo/zapatos/aurora.txt', '...'] },
    },
    {
      caption: 'La segunda vez no sube nada: todo igual.',
      files: [f('terminal.sh', 'aws s3 sync catalogo s3://tienda-aurora/catalogo/ | wc -l')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['0'] },
    },
    {
      caption: 'Las «carpetas» son solo prefijos de la clave.',
      files: [f('terminal.sh', 'aws s3 ls s3://tienda-aurora/catalogo/')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['                           PRE camisetas/', '                           PRE zapatos/', '2026-12-15 16:06:05         14 indice.txt'] },
    },
  ],
};

export const FL01_VERSIONADO: LiveCodeConfig = {
  title: 'S3: versionado y recuperación',
  steps: [
    {
      caption: 'Con versionado, subir otra vez crea otra versión.',
      files: [f('terminal.sh', 'aws s3api list-object-versions --bucket precios-aurora \\', '  --query "Versions[].[Key,IsLatest]" --output text')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['precios.txt\tTrue', 'precios.txt\tFalse'] },
    },
    {
      caption: 'rm no destruye: añade un marcador de borrado.',
      files: [f('terminal.sh', 'aws s3 rm s3://precios-aurora/precios.txt', 'aws s3 ls s3://precios-aurora/ | wc -l')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['delete: s3://precios-aurora/precios.txt', '0'] },
    },
    {
      caption: 'Quitar el marcador devuelve el archivo.',
      files: [f('terminal.sh', 'aws s3api delete-object --bucket precios-aurora \\', '  --key precios.txt --version-id "$marca"', 'aws s3 cp s3://precios-aurora/precios.txt -')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['precio: 120'] },
    },
  ],
};

export const FL01_COMPARTIR: LiveCodeConfig = {
  title: 'S3: compartir y publicar',
  steps: [
    {
      caption: 'Una URL prefirmada comparte un archivo privado.',
      files: [f('terminal.sh', 'url=$(aws s3 presign s3://tienda-aurora/privado/zapatillas.json --expires-in 300)', 'curl -s "$url"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['{"sku": "ZA-40", "precio": 189900}'] },
    },
    {
      caption: 'Block Public Access frena la política pública.',
      files: [f('politica-publica.json', '{', '  "Effect": "Allow",', '  "Principal": "*",', '  "Action": "s3:GetObject"', '}')],
      active: 'politica-publica.json',
      output: { cmd: 'aws s3api put-bucket-policy ...', lines: ['AccessDenied: public policies are prevented by the BlockPublicPolicy setting'] },
    },
    {
      caption: 'Un bucket puede servir un sitio web estático.',
      files: [f('terminal.sh', 'aws s3api put-bucket-website --bucket sitio-aurora \\', "  --website-configuration '{\"IndexDocument\": {\"Suffix\": \"index.html\"}}'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['index.html'] },
    },
  ],
};
