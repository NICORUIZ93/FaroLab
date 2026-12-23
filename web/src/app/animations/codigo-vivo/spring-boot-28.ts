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

export const SB28_VARIOS: LiveCodeConfig = {
  title: 'Spring M28: subir varios archivos a la vez',
  steps: [
    { caption: 'Error típico: aceptar un solo MultipartFile cuando el formulario envía varios; se pierde el resto.',
      files: [{ name: 'uno.java', code: "// \u2718 Solo recibe el primero\n@PostMapping\npublic void subir(@RequestParam MultipartFile archivo) { ... }" }],
      active: 'uno.java',
      output: { cmd: "curl -F 'archivos=@a.jpg' -F 'archivos=@b.jpg' ...", lines: ['\u2718 Solo se guarda a.jpg'] } },
    { caption: 'Solución: recibir una lista (MultipartFile[]) y recorrerla guardando cada uno.',
      files: [{ name: 'varios.java', code: "@PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)\npublic List<String> subir(@RequestParam(\"archivos\") MultipartFile[] archivos) throws IOException {\n    List<String> urls = new ArrayList<>();\n    for (MultipartFile a : archivos) urls.add(almacen.guardar(a));\n    return urls;\n}" }],
      active: 'varios.java',
      output: { cmd: "curl -s -F 'archivos=@a.jpg' -F 'archivos=@b.jpg' localhost:8080/imagenes/lote", lines: ['\u2714 ["...a1b2.jpg","...c3d4.jpg"]'] } },
  ],
};

export const SB28_LIMITES: LiveCodeConfig = {
  title: 'Spring M28: límites de tamaño y errores claros',
  steps: [
    { caption: 'Error típico: un archivo enorme tumba la petición con un 500 feo y sin explicación.',
      files: [{ name: 'sin-limite.yml', code: "# \u2718 Sin control: el cliente ve un 500 generico\nspring:\n  servlet:\n    multipart:\n      max-file-size: 5MB" }],
      active: 'sin-limite.yml',
      output: { cmd: "curl -F 'archivo=@video-100mb.mp4' ...", lines: ['\u2718 HTTP 500 Internal Server Error'] } },
    { caption: 'Solución: capturar MaxUploadSizeExceededException y responder 413 con un mensaje útil.',
      files: [{ name: 'Handler.java', code: "@ExceptionHandler(MaxUploadSizeExceededException.class)\npublic ResponseEntity<Map<String,String>> grande() {\n    return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE)\n        .body(Map.of(\"error\", \"El archivo supera el limite de 5 MB\"));\n}" }],
      active: 'Handler.java',
      output: { cmd: "curl -s -o /dev/null -w '%{http_code}' -F 'archivo=@video.mp4' ...", lines: ['\u2714 413  {"error":"El archivo supera el limite de 5 MB"}'] } },
  ],
};

export const SB28_DESCARGAR: LiveCodeConfig = {
  title: 'Spring M28: descargar con el nombre y tipo correctos',
  steps: [
    { caption: 'Error típico: devolver los bytes sin cabeceras; el navegador no sabe el nombre ni el tipo.',
      files: [{ name: 'crudo.java', code: "// \u2718 Sin Content-Disposition ni Content-Type\nreturn Files.readAllBytes(ruta);" }],
      active: 'crudo.java',
      output: { cmd: 'GET /imagenes/descargar/x.jpg', lines: ['\u2718 El navegador descarga "descargar" sin extension'] } },
    { caption: 'Solución: devolver un Resource con Content-Type y Content-Disposition para el nombre.',
      files: [{ name: 'descarga.java', code: "Resource r = new UrlResource(ruta.toUri());\nreturn ResponseEntity.ok()\n    .contentType(MediaType.IMAGE_JPEG)\n    .header(HttpHeaders.CONTENT_DISPOSITION, \"inline; filename=\\\"\" + nombre + \"\\\"\")\n    .body(r);" }],
      active: 'descarga.java',
      output: { cmd: "curl -s -D - localhost:8080/imagenes/descargar/x.jpg | head -3", lines: ['\u2714 HTTP/1.1 200', '   Content-Type: image/jpeg', '   Content-Disposition: inline; filename="x.jpg"'] } },
  ],
};
