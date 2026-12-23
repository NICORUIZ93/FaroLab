# Módulo 28: Subida de archivos con `MultipartFile`

**Objetivo:** que `reparto-api` reciba imágenes (la foto del comprobante de entrega, el avatar del conductor): recibir un archivo con `MultipartFile`, validarlo (tamaño y tipo), guardarlo en disco con un nombre seguro y servirlo de vuelta por una URL. Es la contraparte del backend para la subida que hace la app Flutter.

**Para practicar:** el proyecto `reparto-api` del curso, con Docker corriendo (PostgreSQL de desarrollo). Cada ejemplo muestra los archivos completos que cambian. Ejecuta los `curl` desde otra terminal.

**Vienes de:** [Módulo 27: Migraciones de base de datos con Flyway](/curso/spring-boot/27).

**Sigues con:** [Módulo 29: Consultas geoespaciales: encontrar lo más cercano con PostGIS](/curso/spring-boot/29).

**Al terminar podrás:**
- Recibir un archivo subido con `@RequestParam MultipartFile` en un endpoint `multipart/form-data`.
- Rechazar archivos demasiado grandes o de un tipo no permitido, con un error claro.
- Guardarlos en disco con un nombre único y seguro (sin que el usuario elija la ruta).
- Servir la imagen de vuelta por una URL pública y enlazarla a un pedido.

## Aprende construyendo

### Tema 1: Recibir el archivo con `MultipartFile` · Experto · 30 min

#### Explicación

Un archivo no llega como JSON: llega como `multipart/form-data`, el formato de un formulario con `<input type="file">` (el mismo que arma la app Flutter con `MultipartFile`). Spring lo expone como un `org.springframework.web.multipart.MultipartFile`, del que sacas el nombre original, el tipo y los bytes. Primero subimos el límite de tamaño por defecto (1 MB) a algo razonable para fotos.

#### Ejemplos

```animacion
sb28-recibir
```

Sube el límite en `src/main/resources/application.yml`:

```yaml
spring:
  servlet:
    multipart:
      max-file-size: 5MB
      max-request-size: 5MB
```

Controlador que recibe el archivo, en `ImagenController.java`:

```java
@RestController
@RequestMapping("/imagenes")
public class ImagenController {

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, Object> subir(@RequestParam("archivo") MultipartFile archivo) {
        return Map.of(
            "nombreOriginal", archivo.getOriginalFilename(),
            "tipo", archivo.getContentType(),
            "bytes", archivo.getSize()
        );
    }
}
```

```bash
curl -s -X POST localhost:8080/imagenes -F 'archivo=@comprobante.jpg'
```

```salida
{"nombreOriginal":"comprobante.jpg","tipo":"image/jpeg","bytes":31245}
```

#### Comprueba que funciona

1. Crea una imagen de prueba (`curl -s -o comprobante.jpg https://picsum.photos/400`) o usa cualquier `.jpg`, y ejecuta el `curl -F` de arriba. Debes ver: el JSON con `nombreOriginal`, `tipo` y `bytes` reales.
2. Prueba sin archivo: `curl -s -i -X POST localhost:8080/imagenes`. Debes ver: `HTTP/1.1 400` (falta el parámetro `archivo`).
3. **Si no ves eso:** `415 Unsupported Media Type` → te faltó `-F` y mandaste JSON; `-F` pone el `Content-Type: multipart/form-data`. `413` → el archivo supera los 5 MB del `application.yml`.

### Tema 2: Validar y guardar con un nombre seguro · Experto · 40 min

#### Explicación

Nunca guardes el archivo con el nombre que mandó el usuario: podría ser `../../etc/passwd` (un ataque de *path traversal*) o chocar con otro archivo. Generas un nombre único (un UUID + la extensión), validas que el tipo sea una imagen y que el tamaño no sea cero, y lo escribes en una carpeta controlada.

#### Ejemplos

```animacion
sb28-guardar
```

Servicio de almacenamiento, en `AlmacenImagenes.java`:

```java
@Service
public class AlmacenImagenes {

    private static final Set<String> TIPOS = Set.of("image/jpeg", "image/png", "image/webp");
    private final Path raiz = Paths.get("uploads");

    public AlmacenImagenes() throws IOException {
        Files.createDirectories(raiz);
    }

    public String guardar(MultipartFile archivo) throws IOException {
        if (archivo.isEmpty()) {
            throw new IllegalArgumentException("El archivo está vacío");
        }
        if (!TIPOS.contains(archivo.getContentType())) {
            throw new IllegalArgumentException("Tipo no permitido: " + archivo.getContentType());
        }
        String ext = switch (archivo.getContentType()) {
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> ".jpg";
        };
        String nombre = UUID.randomUUID() + ext;           // nombre único, nunca el del usuario
        Path destino = raiz.resolve(nombre).normalize();
        if (!destino.startsWith(raiz)) {                    // defensa contra path traversal
            throw new IllegalArgumentException("Ruta inválida");
        }
        archivo.transferTo(destino);
        return nombre;
    }
}
```

```bash
curl -s -X POST localhost:8080/imagenes -F 'archivo=@comprobante.jpg'
curl -s -X POST localhost:8080/imagenes -F 'archivo=@notas.txt'
```

```salida
{"url":"http://localhost:8080/imagenes/4f3c9b12-9c7e-4a1e-9b2a-3d8f1e7c0a55.jpg"}
{"error":"Tipo no permitido: text/plain"}
```

#### Comprueba que funciona

1. Sube un `.jpg` y mira la carpeta: `ls uploads/`. Debes ver: un archivo con nombre UUID (`4f3c9b12-....jpg`), no el nombre original.
2. Intenta subir un `.txt`. Debes ver: `{"error":"Tipo no permitido: text/plain"}` y nada nuevo en `uploads/`.
3. **Si no ves eso:** se guarda con el nombre original → no estás usando el UUID; revisa `nombre`. Guarda el `.txt` → el `Set TIPOS` no se está consultando antes de `transferTo`.

### Tema 3: Servir la imagen y enlazarla al pedido · Experto · 35 min

#### Explicación

Guardar no basta: hay que poder **ver** la imagen por una URL y asociarla a algo (un pedido, un producto). Sirves la carpeta `uploads/` como recursos estáticos y guardas la URL en la columna del pedido, para que la app la muestre.

#### Ejemplos

```animacion
sb28-servir
```

Exponer la carpeta y devolver la URL, en `ImagenController.java`:

```java
@PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
public Map<String, String> subir(@RequestParam("archivo") MultipartFile archivo) throws IOException {
    String nombre = almacen.guardar(archivo);
    String url = ServletUriComponentsBuilder.fromCurrentContextPath()
        .path("/imagenes/").path(nombre).toUriString();
    return Map.of("url", url);
}
```

Servir los archivos (en la clase de configuración web):

```java
@Override
public void addResourceHandlers(ResourceHandlerRegistry registry) {
    registry.addResourceHandler("/imagenes/**")
            .addResourceLocations("file:uploads/");
}
```

```bash
URL=$(curl -s -X POST localhost:8080/imagenes -F 'archivo=@comprobante.jpg' | sed 's/.*"url":"//;s/".*//')
curl -s -o /dev/null -w '%{http_code} %{content_type}\n' "$URL"
```

```salida
200 image/jpeg
```

#### Comprueba que funciona

1. Sube una imagen, copia la `url` de la respuesta y ábrela en el navegador. Debes ver: la imagen que subiste.
2. Pide la URL con `curl -s -o /dev/null -w '%{http_code} %{content_type}\n' "$URL"`. Debes ver: `200 image/jpeg`.
3. **Si no ves eso:** `404` en la URL → el `addResourceHandler` no apunta a `file:uploads/`, o el nombre no coincide; `ls uploads/` para confirmar.

### Tema 4: Subir varios archivos a la vez · Experto · 25 min

#### Explicación

Un pedido puede llevar varias fotos (el comprobante, la avería, el paquete). Si el endpoint recibe un solo `MultipartFile`, se pierde el resto. Spring puede recibir una **lista** con `MultipartFile[]` (o `List<MultipartFile>`) cuando el formulario repite el mismo nombre de campo.

#### Ejemplos

```animacion
sb28-varios
```

```java
@PostMapping(value = "/lote", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
public List<String> subirLote(@RequestParam("archivos") MultipartFile[] archivos) throws IOException {
    List<String> urls = new ArrayList<>();
    for (MultipartFile a : archivos) urls.add(almacen.guardar(a));
    return urls;
}
```

```bash
curl -s -F 'archivos=@a.jpg' -F 'archivos=@b.jpg' localhost:8080/imagenes/lote
```

```salida
["http://localhost:8080/imagenes/4f3c...jpg","http://localhost:8080/imagenes/9a7b...jpg"]
```

#### Comprueba que funciona

1. Sube dos imágenes con dos `-F 'archivos=@...'`. Debes ver: un arreglo JSON con **dos** URLs.
2. Mira `uploads/`: deben aparecer dos archivos con nombre UUID.
3. **Si no ves eso:** solo se guarda uno → el `@RequestParam` no es un arreglo/lista, o el formulario no repite el mismo nombre de campo.

### Tema 5: Límites de tamaño y errores claros · Experto · 25 min

#### Explicación

Sin control, un archivo gigante tumba la petición con un `500` genérico. Spring lanza `MaxUploadSizeExceededException` cuando se pasa del límite del `application.yml`; conviene **capturarla** y responder un `413 Payload Too Large` con un mensaje que el cliente entienda.

#### Ejemplos

```animacion
sb28-limites
```

```java
@RestControllerAdvice
public class SubidaErrores {
    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<Map<String, String>> demasiadoGrande() {
        return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE)
            .body(Map.of("error", "El archivo supera el límite de 5 MB"));
    }
}
```

```bash
curl -s -o /dev/null -w '%{http_code}\n' -F 'archivo=@grande.bin' localhost:8080/imagenes
```

```salida
413
```

#### Comprueba que funciona

1. Crea un archivo de 10 MB (`head -c 10M /dev/urandom > grande.bin`) y súbelo. Debes ver: `413` y el JSON con el mensaje claro, no un `500`.
2. Sube uno pequeño: sigue respondiendo normal.
3. **Si no ves eso:** devuelve `500` → falta el `@RestControllerAdvice`/`@ExceptionHandler`, o el límite del `application.yml` está muy alto.

### Tema 6: Descargar con el nombre y tipo correctos · Experto · 25 min

#### Explicación

Servir un archivo no es solo devolver sus bytes: el navegador necesita el `Content-Type` (para mostrarlo) y el `Content-Disposition` (para el nombre, y decidir si se ve `inline` o se descarga como `attachment`). Se devuelve un `Resource` con esas cabeceras.

#### Ejemplos

```animacion
sb28-descargar
```

```java
@GetMapping("/descargar/{nombre}")
public ResponseEntity<Resource> descargar(@PathVariable String nombre) throws IOException {
    Path ruta = Paths.get("uploads").resolve(nombre).normalize();
    Resource r = new UrlResource(ruta.toUri());
    return ResponseEntity.ok()
        .contentType(MediaType.IMAGE_JPEG)
        .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + nombre + "\"")
        .body(r);
}
```

```bash
curl -s -D - -o /dev/null localhost:8080/imagenes/descargar/comprobante.jpg | head -3
```

```salida
HTTP/1.1 200
Content-Type: image/jpeg
Content-Disposition: inline; filename="comprobante.jpg"
```

#### Comprueba que funciona

1. Pide un archivo existente y mira las cabeceras: debes ver `Content-Type: image/jpeg` y el `Content-Disposition` con el nombre.
2. Cambia `inline` por `attachment`: el navegador ahora lo descarga en vez de mostrarlo.
3. **Si no ves eso:** `404` → el nombre no existe en `uploads/`; `200` sin cabeceras → no estás usando `ResponseEntity` con los headers.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: sb28-multipart
pregunta: ¿Con qué tipo de parámetro recibe Spring un archivo subido en un endpoint multipart?
texto: MultipartFile
pista: Es una interfaz de org.springframework.web.multipart.
paso: Un archivo no llega como JSON sino como multipart/form-data.
paso: Spring lo expone como MultipartFile, con getBytes(), getContentType() y getSize().
```

```practica
id: sb28-nombre
pregunta: ¿Por qué NO debes guardar el archivo con el nombre que envió el usuario?
opciones:
- Porque es más lento
- [x] Porque podría contener rutas como ../../ (path traversal) o chocar con otro archivo; por eso se genera un nombre único (UUID)
- Porque Spring no lo permite
- Porque el nombre original no tiene extensión
pista: Piensa en seguridad y colisiones.
paso: Un nombre controlado por el usuario puede intentar escribir fuera de la carpeta (../../).
paso: Generas un UUID + extensión y validas que el destino esté dentro de la carpeta raíz.
```

```practica
id: sb28-servir
pregunta: Tras guardar la imagen, ¿qué devuelve normalmente la API para que la app pueda mostrarla?
texto: la URL
pista: No los bytes de vuelta, sino cómo encontrarla.
paso: Guardar en disco no basta: la app necesita poder pedir la imagen.
paso: La API devuelve la URL pública (p. ej. /imagenes/uuid.jpg) y la app la usa en un Image.network.
```

```practica
id: sb28-varios-q
pregunta: ¿Qué tipo de parámetro usa Spring para recibir VARIOS archivos en un mismo campo?
opciones:
- [x] Un arreglo o lista: MultipartFile[] o List<MultipartFile>
- Un solo MultipartFile, Spring los une
- Un String con los nombres
- No se puede recibir más de uno
pista: Mismo nombre de campo repetido en el formulario.
paso: El formulario repite el mismo nombre de campo para cada archivo.
paso: Spring los entrega juntos en un MultipartFile[] o List<MultipartFile>, y los recorres guardando cada uno.
```

```practica
id: sb28-limite-q
pregunta: Si subes un archivo más grande que el límite configurado, ¿qué código HTTP conviene devolver?
respuesta: 413
pista: "Payload Too Large".
paso: Al pasarse del límite, Spring lanza MaxUploadSizeExceededException.
paso: La capturas con @ExceptionHandler y respondes 413 (Payload Too Large) con un mensaje claro.
```
