import { LiveCodeConfig } from './codigo-vivo-model';

export const SB28_RECIBIR: LiveCodeConfig = {
  title: 'Spring M28: recibir un archivo con MultipartFile',
  steps: [
    {
      caption: 'Error típico: esperar el archivo como JSON en el cuerpo. Un binario no viaja en JSON y Spring responde 415.',
      files: [{
        name: 'ImagenController.java',
        code: "// \u2718 Un archivo no es JSON\n@PostMapping\npublic String subir(@RequestBody byte[] datos) { ... }",
      }],
      active: 'ImagenController.java',
      output: {
        cmd: "curl -X POST localhost:8080/imagenes -F 'archivo=@foto.jpg'",
        lines: ['\u2718 HTTP 415 Unsupported Media Type'],
      },
    },
    {
      caption: 'Solución: @RequestParam MultipartFile en un endpoint multipart/form-data; de ahí sacas nombre, tipo y bytes.',
      files: [{
        name: 'ImagenController.java',
        code: "@PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)\npublic Map<String, Object> subir(@RequestParam(\"archivo\") MultipartFile archivo) {\n    return Map.of(\n        \"nombreOriginal\", archivo.getOriginalFilename(),\n        \"tipo\", archivo.getContentType(),\n        \"bytes\", archivo.getSize());\n}",
      }],
      active: 'ImagenController.java',
      output: {
        cmd: "curl -s -X POST localhost:8080/imagenes -F 'archivo=@comprobante.jpg'",
        lines: ['\u2714 {"nombreOriginal":"comprobante.jpg","tipo":"image/jpeg","bytes":31245}'],
      },
    },
  ],
};

export const SB28_GUARDAR: LiveCodeConfig = {
  title: 'Spring M28: guardar con nombre seguro y validación de tipo',
  steps: [
    {
      caption: 'Error típico: guardar con el nombre del usuario. Permite rutas ../../ (path traversal) y colisiones.',
      files: [{
        name: 'inseguro.java',
        code: "// \u2718 El usuario controla el nombre y la ruta\nPath destino = Paths.get(\"uploads\", archivo.getOriginalFilename());\narchivo.transferTo(destino); // puede ser ../../etc/algo",
      }],
      active: 'inseguro.java',
      output: {
        cmd: "archivo con nombre ../../config.txt",
        lines: ['\u2718 Escritura fuera de la carpeta uploads (path traversal)'],
      },
    },
    {
      caption: 'Solución: validar el tipo, generar un UUID + extensión y comprobar que el destino queda dentro de la carpeta.',
      files: [{
        name: 'AlmacenImagenes.java',
        code: "if (!TIPOS.contains(archivo.getContentType()))\n    throw new IllegalArgumentException(\"Tipo no permitido: \" + archivo.getContentType());\nString nombre = UUID.randomUUID() + ext;\nPath destino = raiz.resolve(nombre).normalize();\nif (!destino.startsWith(raiz))\n    throw new IllegalArgumentException(\"Ruta inválida\");\narchivo.transferTo(destino);",
      }],
      active: 'AlmacenImagenes.java',
      output: {
        cmd: "curl -s -X POST localhost:8080/imagenes -F 'archivo=@notas.txt'",
        lines: ['\u2714 {"error":"Tipo no permitido: text/plain"} y nada escrito'],
      },
    },
  ],
};

export const SB28_SERVIR: LiveCodeConfig = {
  title: 'Spring M28: servir la imagen por URL',
  steps: [
    {
      caption: 'Error típico: guardar la imagen pero no poder verla; la app no tiene cómo pedirla.',
      files: [{
        name: 'sin_servir.java',
        code: "// \u2718 Solo guarda; devuelve el nombre en disco, inútil para la app\nreturn Map.of(\"nombre\", nombre);",
      }],
      active: 'sin_servir.java',
      output: {
        cmd: 'La app intenta mostrar la imagen',
        lines: ['\u2718 No hay URL pública para el Image.network'],
      },
    },
    {
      caption: 'Solución: exponer la carpeta como recursos estáticos y devolver la URL pública construida con ServletUriComponentsBuilder.',
      files: [{
        name: 'ConfiguracionWeb.java',
        code: "registry.addResourceHandler(\"/imagenes/**\")\n        .addResourceLocations(\"file:uploads/\");\n\n// en el controlador, tras guardar:\nString url = ServletUriComponentsBuilder.fromCurrentContextPath()\n    .path(\"/imagenes/\").path(nombre).toUriString();\nreturn Map.of(\"url\", url);",
      }],
      active: 'ConfiguracionWeb.java',
      output: {
        cmd: 'curl -s -o /dev/null -w \'%{http_code} %{content_type}\\n\' "$URL"',
        lines: ['\u2714 200 image/jpeg'],
      },
    },
  ],
};
