# Módulo 28: Subida de archivos con `MultipartFile`

**Objetivo:** que `reparto-api` reciba imágenes (la foto del comprobante de entrega, el avatar del conductor): recibir un archivo con `MultipartFile`, validarlo (tamaño y tipo), guardarlo en disco con un nombre seguro y servirlo de vuelta por una URL. Es la contraparte del backend para la subida que hace la app Flutter.

**Punto de partida:** tu proyecto `reparto-api` del capítulo 12 o del 31. Si no lo tienes, descarga [`reparto-api-cap12.zip`](/starters/reparto-api-cap12.zip) y descomprímelo. Necesitas JDK 25 y Docker corriendo.

**Cómo se trabaja:** todas las rutas parten de la carpeta `reparto-api`. Después de cada cambio detén la aplicación con `Ctrl+C` y arráncala con `./gradlew bootRun`. Ejecuta los `curl` en otra terminal, parado en la misma carpeta.

**Dos cosas que ya trae tu API:** pide usuario y contraseña (por eso cada `curl` lleva `-u operador:operador123`) y guarda los datos en PostgreSQL, que Docker Compose arranca solo.

**Vienes de:** [Módulo 27: Migraciones de base de datos con Flyway](/curso/spring-boot/27).

**Sigues con:** [Módulo 29: Consultas geoespaciales: encontrar lo más cercano con PostGIS](/curso/spring-boot/29).

**Al terminar podrás:**
- Recibir un archivo subido con `@RequestParam MultipartFile` en un endpoint `multipart/form-data`.
- Rechazar archivos demasiado grandes o de un tipo no permitido, con un error claro.
- Guardarlos en disco con un nombre único y seguro (sin que el usuario elija la ruta).
- Servir la imagen de vuelta por una URL y enlazarla a un pedido.

## Aprende construyendo

### Tema 1: Recibir el archivo con `MultipartFile` · Experto · 30 min

#### Explicación

Un archivo no llega como JSON: llega como `multipart/form-data`, el formato de un formulario con `<input type="file">`. Spring te lo entrega como un `MultipartFile`, del que puedes sacar el nombre original, el tipo y el tamaño.

Spring rechaza por defecto archivos de más de 1 MB. Una foto de celular pesa más, así que subes el límite a 5 MB.

#### Ejemplos

```animacion
sb28-recibir
```

Agrega estas dos líneas al final de `src/main/resources/application.properties`:

```properties
spring.servlet.multipart.max-file-size=5MB
spring.servlet.multipart.max-request-size=5MB
```

Crea la carpeta `src/main/java/co/reparto/api/imagen` y dentro este archivo:

`src/main/java/co/reparto/api/imagen/ImagenController.java`

```java
package co.reparto.api.imagen;

import java.util.Map;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/imagenes")
public class ImagenController {

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, Object> subir(@RequestParam("archivo") MultipartFile archivo) {
        return Map.of(
                "nombreOriginal", String.valueOf(archivo.getOriginalFilename()),
                "tipo", String.valueOf(archivo.getContentType()),
                "bytes", archivo.getSize());
    }
}
```

Crea una imagen de prueba de un solo píxel. También sirve cualquier `.png` tuyo con ese nombre:

```bash
echo 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' | base64 -d > comprobante.png
```

Ahora súbela. Los otros dos comandos muestran qué pasa sin archivo y sin credenciales:

```salida
$ curl -s -u operador:operador123 -F 'archivo=@comprobante.png' localhost:8080/imagenes
{"nombreOriginal":"comprobante.png","bytes":70,"tipo":"image/png"}
$ curl -s -o /dev/null -w '%{http_code}' -u operador:operador123 -X POST localhost:8080/imagenes
415
$ curl -s -o /dev/null -w '%{http_code}' -F 'archivo=@comprobante.png' localhost:8080/imagenes
401
```

El número de `bytes` depende de tu imagen.

#### Comprueba que funciona

1. Ejecuta el primer `curl`. Debes ver: un JSON con `nombreOriginal`, `tipo` y `bytes`.
2. Ejecuta los otros dos. Debes ver: `415` (no mandaste un formulario) y `401` (no mandaste usuario).


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Recibir el archivo con `MultipartFile`», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `401` en el primero → falta `-u operador:operador123`. `404` → la clase no está dentro del paquete `co.reparto.api.imagen`. `curl: (26)` → el archivo `comprobante.png` no está en la carpeta donde ejecutas el comando.

### Tema 2: Validar y guardar con un nombre seguro · Experto · 40 min

#### Explicación

Nunca guardes el archivo con el nombre que mandó el usuario. Podría ser `../../algo`, para escribir fuera de la carpeta (*path traversal*), o repetirse y borrar otra foto.

Por eso generas un nombre único con `UUID`, aceptas solo tres tipos de imagen y rechazas los archivos vacíos. El tipo lo declara el cliente, así que este filtro evita errores, pero no demuestra que el contenido sea de verdad una imagen.

#### Ejemplos

```animacion
sb28-guardar
```

Ahora son cuatro archivos en la carpeta `imagen`. Primero, una excepción propia para los archivos que no se aceptan:

`src/main/java/co/reparto/api/imagen/ImagenInvalidaException.java`

```java
package co.reparto.api.imagen;

public class ImagenInvalidaException extends RuntimeException {

    public ImagenInvalidaException(String mensaje) {
        super(mensaje);
    }
}
```

El servicio que valida y guarda:

`src/main/java/co/reparto/api/imagen/AlmacenImagenes.java`

```java
package co.reparto.api.imagen;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class AlmacenImagenes {

    // Tipos permitidos y la extensión que le corresponde a cada uno
    private static final Map<String, String> TIPOS = Map.of(
            "image/jpeg", ".jpg",
            "image/png", ".png",
            "image/webp", ".webp");

    private final Path raiz = Path.of("uploads");

    public AlmacenImagenes() throws IOException {
        Files.createDirectories(raiz);
    }

    public String guardar(MultipartFile archivo) throws IOException {
        if (archivo.isEmpty()) {
            throw new ImagenInvalidaException("El archivo está vacío");
        }
        String tipo = String.valueOf(archivo.getContentType());
        String extension = TIPOS.get(tipo);
        if (extension == null) {
            throw new ImagenInvalidaException("Tipo no permitido: " + tipo);
        }
        String nombre = UUID.randomUUID() + extension; // nunca el nombre que mandó el usuario
        archivo.transferTo(raiz.resolve(nombre));
        return nombre;
    }
}
```

La clase que convierte la excepción en una respuesta `400`:

`src/main/java/co/reparto/api/imagen/SubidaErrores.java`

```java
package co.reparto.api.imagen;

import java.util.Map;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
@Order(Ordered.HIGHEST_PRECEDENCE)
public class SubidaErrores {

    @ExceptionHandler(ImagenInvalidaException.class)
    public ResponseEntity<Map<String, String>> imagenInvalida(ImagenInvalidaException error) {
        return ResponseEntity.badRequest().body(Map.of("error", error.getMessage()));
    }
}
```

El controlador completo, que reemplaza al del tema 1:

`src/main/java/co/reparto/api/imagen/ImagenController.java`

```java
package co.reparto.api.imagen;

import java.io.IOException;
import java.util.Map;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/imagenes")
public class ImagenController {

    private final AlmacenImagenes almacen;

    public ImagenController(AlmacenImagenes almacen) {
        this.almacen = almacen;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, String> subir(@RequestParam("archivo") MultipartFile archivo) throws IOException {
        return Map.of("url", url(almacen.guardar(archivo)));
    }

    private String url(String nombre) {
        return ServletUriComponentsBuilder.fromCurrentContextPath()
                .path("/imagenes/").path(nombre).toUriString();
    }
}
```

Para probar el rechazo crea un archivo de texto con `echo "solo texto" > notas.txt`.

```salida
$ curl -s -u operador:operador123 -F 'archivo=@comprobante.png' localhost:8080/imagenes
{"url":"http://localhost:8080/imagenes/130276f7-94f2-4f77-b72d-6c51138e6cce.png"}
$ curl -s -w ' %{http_code}' -u operador:operador123 -F 'archivo=@notas.txt' localhost:8080/imagenes
{"error":"Tipo no permitido: text/plain"} 400
$ ls uploads
130276f7-94f2-4f77-b72d-6c51138e6cce.png
```

#### Comprueba que funciona

1. Sube la imagen y ejecuta `ls uploads`. Debes ver: un nombre largo de letras y números, no `comprobante.png`.
2. Sube `notas.txt`. Debes ver: `Tipo no permitido: text/plain` y el código `400`.

Si usas Git, agrega la línea `uploads/` a `.gitignore` para no subir las fotos al repositorio.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Validar y guardar con un nombre seguro», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `500` al subir el texto → falta `SubidaErrores.java`. La aplicación no arranca con `No qualifying bean` → a `AlmacenImagenes` le falta `@Service`.

### Tema 3: Servir la imagen y enlazarla al pedido · Experto · 35 min

#### Explicación

Guardar no basta: hay que poder ver la imagen y saber de qué pedido es. Haces dos cosas: publicas la carpeta `uploads` bajo `/imagenes/` y anotas la URL en una tabla nueva, `comprobantes`.

La URL pide usuario y contraseña, como el resto de la API. Una foto de entrega puede mostrar datos del cliente, así que no conviene dejarla abierta.

#### Ejemplos

```animacion
sb28-servir
```

La tabla se crea con una migración de Flyway, como en el capítulo 3:

`src/main/resources/db/migration/V7__crear_comprobantes.sql`

```sql
create table comprobantes (
    pedido_id bigint primary key references pedidos (id) on delete cascade,
    url       varchar(300) not null
);
```

La configuración que publica la carpeta:

`src/main/java/co/reparto/api/config/ImagenesWebConfig.java`

```java
package co.reparto.api.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class ImagenesWebConfig implements WebMvcConfigurer {

    // Todo lo que esté en la carpeta uploads se puede pedir en /imagenes/{nombre}
    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/imagenes/**")
                .addResourceLocations("file:uploads/");
    }
}
```

El controlador completo, con dos endpoints nuevos para el comprobante de un pedido:

`src/main/java/co/reparto/api/imagen/ImagenController.java`

<details>
<summary>Red de seguridad: ver código completo (61 líneas)</summary>

```java
package co.reparto.api.imagen;

import java.io.IOException;
import java.util.Map;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/imagenes")
public class ImagenController {

    private final AlmacenImagenes almacen;

    private final JdbcClient jdbc;

    public ImagenController(AlmacenImagenes almacen, JdbcClient jdbc) {
        this.almacen = almacen;
        this.jdbc = jdbc;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, String> subir(@RequestParam("archivo") MultipartFile archivo) throws IOException {
        return Map.of("url", url(almacen.guardar(archivo)));
    }

    @PostMapping(value = "/pedido/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, String> comprobante(@PathVariable long id,
            @RequestParam("archivo") MultipartFile archivo) throws IOException {
        String url = url(almacen.guardar(archivo));
        jdbc.sql("""
                insert into comprobantes (pedido_id, url) values (:id, :url)
                on conflict (pedido_id) do update set url = excluded.url
                """)
                .param("id", id)
                .param("url", url)
                .update();
        return Map.of("url", url);
    }

    @GetMapping("/pedido/{id}")
    public Map<String, String> comprobanteDe(@PathVariable long id) {
        String url = jdbc.sql("select url from comprobantes where pedido_id = :id")
                .param("id", id)
                .query(String.class)
                .single();
        return Map.of("url", url);
    }

    private String url(String nombre) {
        return ServletUriComponentsBuilder.fromCurrentContextPath()
                .path("/imagenes/").path(nombre).toUriString();
    }
}
```

</details>

Crea un pedido, súbele el comprobante y ábrelo. Si tu pedido sale con otro `id`, usa ese número en vez de `1`.

```salida
$ curl -s -u operador:operador123 -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}' localhost:8080/pedidos
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-24T18:44:44","conductor":null}
$ curl -s -u operador:operador123 -F 'archivo=@comprobante.png' localhost:8080/imagenes/pedido/1
{"url":"http://localhost:8080/imagenes/a7196bdf-7f3c-4ed7-85e7-9e7218a20055.png"}
$ curl -s -u operador:operador123 localhost:8080/imagenes/pedido/1
{"url":"http://localhost:8080/imagenes/a7196bdf-7f3c-4ed7-85e7-9e7218a20055.png"}
$ curl -s -u operador:operador123 -o /dev/null -w '%{http_code} %{content_type}' "$(curl -s -u operador:operador123 localhost:8080/imagenes/pedido/1 | cut -d'"' -f4)"
200 image/png
```

#### Comprueba que funciona

1. Ejecuta los cuatro comandos en orden. Debes ver: el pedido, dos veces la misma URL y al final `200 image/png`.
2. **Rompe y comprueba · 2 min:** en `ImagenesWebConfig.java`, cambia `"file:uploads/"` por `"file:upload/"` (sin la `s`), reinicia y abre la URL devuelta por `/imagenes/pedido/1`: responde `404` aunque el comprobante exista en disco, y la aplicación arranca sin ningún error. Restaura `"file:uploads/"`, reinicia y confirma `200 image/png`.

**Si no ves eso:** `404` al abrir la URL → `addResourceLocations` debe ser `file:uploads/`, escrito igual que la carpeta donde guardas. `relation "comprobantes" does not exist` → el archivo `V7__` no está en `db/migration`. `500` al subir el comprobante → ese pedido no existe.

### Tema 4: Subir varios archivos a la vez · Experto · 25 min

#### Explicación

Una entrega puede llevar varias fotos. Si el formulario repite el mismo nombre de campo, Spring las entrega juntas en un arreglo `MultipartFile[]` y las recorres con un `for`.

#### Ejemplos

```animacion
sb28-varios
```

El controlador completo, con el endpoint `/imagenes/lote`:

`src/main/java/co/reparto/api/imagen/ImagenController.java`

<details>
<summary>Red de seguridad: ver código completo (72 líneas)</summary>

```java
package co.reparto.api.imagen;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/imagenes")
public class ImagenController {

    private final AlmacenImagenes almacen;

    private final JdbcClient jdbc;

    public ImagenController(AlmacenImagenes almacen, JdbcClient jdbc) {
        this.almacen = almacen;
        this.jdbc = jdbc;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, String> subir(@RequestParam("archivo") MultipartFile archivo) throws IOException {
        return Map.of("url", url(almacen.guardar(archivo)));
    }

    @PostMapping(value = "/lote", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public List<String> subirLote(@RequestParam("archivos") MultipartFile[] archivos) throws IOException {
        List<String> urls = new ArrayList<>();
        for (MultipartFile archivo : archivos) {
            urls.add(url(almacen.guardar(archivo)));
        }
        return urls;
    }

    @PostMapping(value = "/pedido/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, String> comprobante(@PathVariable long id,
            @RequestParam("archivo") MultipartFile archivo) throws IOException {
        String url = url(almacen.guardar(archivo));
        jdbc.sql("""
                insert into comprobantes (pedido_id, url) values (:id, :url)
                on conflict (pedido_id) do update set url = excluded.url
                """)
                .param("id", id)
                .param("url", url)
                .update();
        return Map.of("url", url);
    }

    @GetMapping("/pedido/{id}")
    public Map<String, String> comprobanteDe(@PathVariable long id) {
        String url = jdbc.sql("select url from comprobantes where pedido_id = :id")
                .param("id", id)
                .query(String.class)
                .single();
        return Map.of("url", url);
    }

    private String url(String nombre) {
        return ServletUriComponentsBuilder.fromCurrentContextPath()
                .path("/imagenes/").path(nombre).toUriString();
    }
}
```

</details>

Crea una segunda foto con `cp comprobante.png paquete.png` y sube las dos:

```salida
$ curl -s -u operador:operador123 -F 'archivos=@comprobante.png' -F 'archivos=@paquete.png' localhost:8080/imagenes/lote
["http://localhost:8080/imagenes/3ea88e4d-0cf9-4f0e-a230-227b42c2d0f5.png","http://localhost:8080/imagenes/4232a7fd-4899-48c8-a8f4-b0d5f097cadb.png"]
```

#### Comprueba que funciona

1. Sube las dos imágenes. Debes ver: un arreglo con dos URL distintas.

El límite `max-request-size` se aplica a la suma de todas las fotos de una petición, no a cada una.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Subir varios archivos a la vez», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** llega una sola URL → las dos opciones `-F` deben llamarse `archivos`, en plural.

### Tema 5: Límites de tamaño y errores claros · Experto · 25 min

#### Explicación

Si el archivo pasa de 5 MB, Spring lanza `MaxUploadSizeExceededException` antes de llegar a tu método. Tu API ya responde `413`, gracias al manejador de errores del capítulo 2, pero con un mensaje en inglés que no dice cuál es el límite.

Lo cambias en `SubidaErrores`. La anotación `@Order(Ordered.HIGHEST_PRECEDENCE)` hace que esta clase se consulte antes que el manejador general.

#### Ejemplos

```animacion
sb28-limites
```

Crea un archivo de 10 MB con `head -c 10000000 /dev/urandom > grande.png` y súbelo antes de cambiar nada:

```salida
$ curl -s -w ' %{http_code}' -u operador:operador123 -F 'archivo=@grande.png' localhost:8080/imagenes
{"detail":"Maximum upload size exceeded","status":413,"title":"Content Too Large"} 413
```

`SubidaErrores` completo, con el segundo método:

`src/main/java/co/reparto/api/imagen/SubidaErrores.java`

```java
package co.reparto.api.imagen;

import java.util.Map;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

@RestControllerAdvice
@Order(Ordered.HIGHEST_PRECEDENCE)
public class SubidaErrores {

    @ExceptionHandler(ImagenInvalidaException.class)
    public ResponseEntity<Map<String, String>> imagenInvalida(ImagenInvalidaException error) {
        return ResponseEntity.badRequest().body(Map.of("error", error.getMessage()));
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<Map<String, String>> demasiadoGrande() {
        return ResponseEntity.status(HttpStatus.CONTENT_TOO_LARGE)
                .body(Map.of("error", "El archivo supera el límite de 5 MB"));
    }
}
```

Reinicia y repite:

```salida
$ curl -s -w ' %{http_code}' -u operador:operador123 -F 'archivo=@grande.png' localhost:8080/imagenes
{"error":"El archivo supera el límite de 5 MB"} 413
```

#### Comprueba que funciona

1. Sube `grande.png`. Debes ver: el mensaje en español y `413`.
2. Sube `comprobante.png`. Debes ver: que sigue funcionando.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Límites de tamaño y errores claros», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** sigue el mensaje en inglés → no reiniciaste o falta `@Order`. `curl` muestra `Connection reset` → el servidor cortó la subida antes de responder; prueba con un archivo de 6 MB.

### Tema 6: Descargar con el nombre y tipo correctos · Experto · 25 min

#### Explicación

Entregar un archivo no es solo devolver sus bytes. El navegador necesita `Content-Type` para saber qué es y `Content-Disposition` para el nombre: `inline` lo muestra y `attachment` lo descarga.

Como el nombre llega en la URL, compruebas que la ruta final exista y siga dentro de `uploads`.

#### Ejemplos

```animacion
sb28-descargar
```

El controlador completo, con `/imagenes/descargar/{nombre}`:

`src/main/java/co/reparto/api/imagen/ImagenController.java`

<details>
<summary>Red de seguridad: ver código completo (96 líneas)</summary>

```java
package co.reparto.api.imagen;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/imagenes")
public class ImagenController {

    private final AlmacenImagenes almacen;

    private final JdbcClient jdbc;

    public ImagenController(AlmacenImagenes almacen, JdbcClient jdbc) {
        this.almacen = almacen;
        this.jdbc = jdbc;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, String> subir(@RequestParam("archivo") MultipartFile archivo) throws IOException {
        return Map.of("url", url(almacen.guardar(archivo)));
    }

    @PostMapping(value = "/lote", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public List<String> subirLote(@RequestParam("archivos") MultipartFile[] archivos) throws IOException {
        List<String> urls = new ArrayList<>();
        for (MultipartFile archivo : archivos) {
            urls.add(url(almacen.guardar(archivo)));
        }
        return urls;
    }

    @PostMapping(value = "/pedido/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, String> comprobante(@PathVariable long id,
            @RequestParam("archivo") MultipartFile archivo) throws IOException {
        String url = url(almacen.guardar(archivo));
        jdbc.sql("""
                insert into comprobantes (pedido_id, url) values (:id, :url)
                on conflict (pedido_id) do update set url = excluded.url
                """)
                .param("id", id)
                .param("url", url)
                .update();
        return Map.of("url", url);
    }

    @GetMapping("/pedido/{id}")
    public Map<String, String> comprobanteDe(@PathVariable long id) {
        String url = jdbc.sql("select url from comprobantes where pedido_id = :id")
                .param("id", id)
                .query(String.class)
                .single();
        return Map.of("url", url);
    }

    @GetMapping("/descargar/{nombre}")
    public ResponseEntity<Resource> descargar(@PathVariable String nombre) {
        Path raiz = Path.of("uploads").toAbsolutePath().normalize();
        Path ruta = raiz.resolve(nombre).normalize();
        // Solo se entrega un archivo que exista y que siga dentro de uploads
        if (!ruta.startsWith(raiz) || !Files.isRegularFile(ruta)) {
            return ResponseEntity.notFound().build();
        }
        Resource archivo = new FileSystemResource(ruta);
        return ResponseEntity.ok()
                .contentType(MediaTypeFactory.getMediaType(archivo).orElse(MediaType.APPLICATION_OCTET_STREAM))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename(nombre).build().toString())
                .body(archivo);
    }

    private String url(String nombre) {
        return ServletUriComponentsBuilder.fromCurrentContextPath()
                .path("/imagenes/").path(nombre).toUriString();
    }
}
```

</details>

El primer comando toma el nombre de un archivo ya guardado y muestra las cabeceras. El segundo pide uno que no existe:

```salida
$ N=$(ls uploads | head -1); curl -s -u operador:operador123 -D - -o /dev/null localhost:8080/imagenes/descargar/$N | grep -iE '^(HTTP|content-type|content-disposition)'
HTTP/1.1 200 
Content-Disposition: inline; filename="130276f7-94f2-4f77-b72d-6c51138e6cce.png"
Content-Type: image/png

$ curl -s -u operador:operador123 -o /dev/null -w '%{http_code}' localhost:8080/imagenes/descargar/no-existe.png
404
```

#### Comprueba que funciona

1. Ejecuta los dos comandos. Debes ver: `200` con las dos cabeceras y luego `404`.
2. Cambia `inline()` por `attachment()`, reinicia y repite. Debes ver: `Content-Disposition: attachment`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Descargar con el nombre y tipo correctos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `N` queda vacía → ejecuta el comando desde la carpeta `reparto-api`, donde está `uploads`.

## Autoevaluación del capítulo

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
paso: La API devuelve la URL (por ejemplo /imagenes/uuid.jpg) y la app la pide enviando sus credenciales.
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
