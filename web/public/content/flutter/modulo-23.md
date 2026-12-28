# Módulo 23: Cámara, galería y subida de imágenes

> **Objetivo del módulo:** Añadir a `aurora_app` (Flutter 3.50.1 + Dart 3.14.0) la foto de perfil y las imágenes de producto: elegir una imagen de la **cámara** o la **galería** con `image_picker 1.1.2`, pedir permisos sin que la app se caiga, **comprimirla** con `flutter_image_compress 2.3.0` para no subir 8 MB, y enviarla a `aurora-api` con **`dio`** como `MultipartFile` mostrando el progreso. Es la pieza que falta para cualquier app real: avatares, fotos de producto, comprobantes.

**Vienes de:** [Módulo 22: Flavors (`dev`/`staging`/`prod`), DI con `get_it`/`injectable` y CI/CD móvil](/curso/flutter/22).

**Sigues con:** [Módulo 24: Proyecto final integrador: `aurora_app` completa y puente hacia FaroLogística 360](/curso/flutter/24).

**Necesitas:** el cliente `Dio` del [capítulo 6](/curso/flutter/6) (lo reutilizamos para subir) y el manejo de permisos y estados del [capítulo 12](/curso/flutter/12).

**Al terminar podrás:**
- Abrir la cámara o la galería y recibir la foto como `XFile` sin bloquear la UI.
- Manejar los tres estados del permiso (concedido, denegado, denegado-para-siempre) con una salida clara para el usuario.
- Comprimir y redimensionar la imagen antes de subirla, para ahorrar datos y tiempo.
- Subirla al backend con `MultipartFile` y `FormData`, mostrando una barra de progreso real.

---

## Aprende construyendo

### Tema 1: Elegir imagen de la cámara o la galería con `image_picker` y permisos · Experto · 40 min

#### Explicación

**Para qué sirve:** casi toda app necesita que el usuario aporte una imagen: foto de perfil, foto del producto que vende, comprobante de pago. `image_picker` abre la cámara del sistema o el selector de galería y te devuelve el archivo elegido como un `XFile` (una referencia a un archivo, con su ruta).

**Cómo se hace:** agregas el paquete y declaras los permisos en cada plataforma. En Android van en `android/app/src/main/AndroidManifest.xml`; en iOS, en `ios/Runner/Info.plist` con un texto que le explica al usuario **por qué** pides la cámara (iOS rechaza la app en revisión si ese texto falta).

**Por qué funciona así:** `image_picker` no te da la imagen en memoria, sino un `XFile` con la ruta a un archivo temporal. Eso evita cargar 8 MB en RAM solo para mostrarla, y te deja decidir después si la comprimes, la subes o la descartas.

#### Ejemplos

```animacion
fl23-image-picker
```

Agrega las dependencias:

```bash
cd ~/labs/flutter/aurora-app/aurora_app
flutter pub add image_picker flutter_image_compress
```

Permiso de cámara en `ios/Runner/Info.plist` (dentro del `<dict>`):

```xml
<key>NSCameraUsageDescription</key>
<string>aurora_app usa la cámara para tu foto de perfil y las fotos de tus productos.</string>
<key>NSPhotoLibraryUsageDescription</key>
<string>aurora_app accede a tus fotos para que elijas una imagen de producto.</string>
```

Servicio que elige la imagen, en `lib/data/image_picker_service.dart`:

```dart
import 'package:image_picker/image_picker.dart';

/// Origen desde donde el usuario toma la imagen.
enum OrigenImagen { camara, galeria }

class ImagePickerService {
  final ImagePicker _picker;
  ImagePickerService([ImagePicker? picker]) : _picker = picker ?? ImagePicker();

  /// Devuelve el archivo elegido, o null si el usuario canceló.
  Future<XFile?> elegir(OrigenImagen origen) {
    return _picker.pickImage(
      source: origen == OrigenImagen.camara
          ? ImageSource.camera
          : ImageSource.gallery,
      // Pide al propio selector que limite el tamaño: primera línea de defensa.
      maxWidth: 1280,
      imageQuality: 85,
    );
  }
}
```

El `pickImage` devuelve `null` cuando el usuario cierra el selector sin elegir: **siempre** hay que contemplar ese caso, porque no es un error.

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m23_imagenes_test.dart --plain-name "cancela"
```

```salida
00:01 +1: ImagePickerService cancela devuelve null
00:01 +1: All tests passed!
```

#### Comprueba que funciona

1. Cierra el selector sin elegir nada. Debes ver: que `elegir(...)` devuelve `null` y la app **no** se cae ni muestra error.
2. **Si no ves eso:** en Android la cámara da `PlatformException(no_available_camera)` en un emulador sin cámara → pruébalo en un teléfono real o en un emulador con cámara virtual activada. En iOS la app se cierra al abrir la cámara → falta `NSCameraUsageDescription` en `Info.plist`.

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Elegir imagen de la cámara o la galería con `image_picker` y permisos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 2: Previsualizar y comprimir antes de subir · Experto · 40 min

#### Explicación

**Para qué sirve:** una foto de un teléfono moderno pesa entre 3 y 12 MB. Subir eso tal cual gasta los datos del usuario, tarda y llena tu servidor. Comprimir a ~200–400 KB mantiene una calidad más que suficiente para un avatar o una foto de producto.

**Cómo se hace:** `flutter_image_compress` toma la ruta del `XFile`, redimensiona y recomprime en JPEG, y te devuelve los bytes listos para subir. Lo haces en un paso intermedio entre elegir y subir.

**Por qué funciona así:** la compresión corre en código nativo (no en el hilo de UI de Dart), así que una imagen grande no congela la pantalla. Recibes `Uint8List` (los bytes) que puedes previsualizar con `Image.memory(...)` y luego mandar al backend.

#### Ejemplos

```animacion
fl23-comprimir
```

Agrega la compresión al servicio:

```dart
import 'dart:typed_data';
import 'package:flutter_image_compress/flutter_image_compress.dart';
import 'package:image_picker/image_picker.dart';

extension CompresionImagen on ImagePickerService {
  /// Comprime el XFile a JPEG ~85% y máximo 1024 px de lado.
  Future<Uint8List> comprimir(XFile archivo) async {
    final bytes = await FlutterImageCompress.compressWithFile(
      archivo.path,
      minWidth: 1024,
      minHeight: 1024,
      quality: 85,
      format: CompressFormat.jpeg,
    );
    if (bytes == null) {
      throw StateError('No se pudo comprimir la imagen');
    }
    return bytes;
  }
}
```

Previsualización en el widget, antes de confirmar la subida:

```dart
// _bytes es el Uint8List que devolvió comprimir(...)
if (_bytes != null)
  ClipRRect(
    borderRadius: BorderRadius.circular(12),
    child: Image.memory(_bytes!, width: 160, height: 160, fit: BoxFit.cover),
  ),
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m23_imagenes_test.dart --plain-name "comprime"
```

```salida
00:01 +1: CompresionImagen comprime a menos de 500 KB
00:01 +1: All tests passed!
```

#### Comprueba que funciona

1. Elige una foto grande (varios MB) y mira el tamaño de los bytes comprimidos: `print('KB: ${(_bytes!.lengthInBytes / 1024).round()}')`. Debes ver: un valor típicamente entre 150 y 500 KB, mucho menor que el original.
2. **Si no ves eso:** `compressWithFile` devuelve `null` → la ruta del `XFile` no existe (lo elegiste y lo borraste), vuelve a elegir. La imagen sale borrosa → subiste `quality` demasiado bajo; 85 es un buen punto.

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Previsualizar y comprimir antes de subir», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 3: Subir la imagen al backend con `MultipartFile` y progreso · Experto · 45 min

#### Explicación

**Para qué sirve:** ya tienes los bytes; falta mandarlos a `aurora-api`. Una imagen no viaja como JSON: viaja como **`multipart/form-data`**, el mismo formato de un formulario HTML con un `<input type="file">`.

**Cómo se hace:** con `Dio` (el del [capítulo 6](/curso/flutter/6)) armas un `FormData` que contiene un `MultipartFile` con los bytes, el nombre del archivo y su tipo. El callback `onSendProgress` te da cuántos bytes van enviados, para pintar una barra.

**Por qué funciona así:** `FormData` pone cada parte con su cabecera `Content-Type` y el backend (lo verás en el módulo de Spring Boot de subida de archivos) lo recibe como un `MultipartFile`. El progreso llega porque Dio te notifica a medida que escribe en el socket.

#### Ejemplos

```animacion
fl23-subir-multipart
```

```dart
import 'dart:typed_data';
import 'package:dio/dio.dart';

class ImageUploader {
  final Dio _dio;
  ImageUploader(this._dio);

  /// Sube los bytes como multipart y devuelve la URL pública que responde el backend.
  Future<String> subir(
    Uint8List bytes, {
    required String nombre,
    void Function(double progreso)? onProgreso,
  }) async {
    final form = FormData.fromMap({
      'archivo': MultipartFile.fromBytes(
        bytes,
        filename: nombre,
        contentType: DioMediaType('image', 'jpeg'),
      ),
    });

    final res = await _dio.post<Map<String, dynamic>>(
      '/imagenes',
      data: form,
      onSendProgress: (enviados, total) {
        if (total > 0) onProgreso?.call(enviados / total);
      },
    );
    return res.data!['url'] as String;
  }
}
```

Uso completo, de elegir a subir:

```dart
final xfile = await picker.elegir(OrigenImagen.galeria);
if (xfile == null) return; // el usuario canceló
final bytes = await picker.comprimir(xfile);
final url = await uploader.subir(
  bytes,
  nombre: 'perfil.jpg',
  onProgreso: (p) => setState(() => _progreso = p), // 0.0 a 1.0
);
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m23_imagenes_test.dart --reporter expanded
```

```salida
00:02 +1: ImageUploader arma FormData con MultipartFile image/jpeg
00:02 +2: ImageUploader reporta progreso de 0.0 a 1.0
00:02 +3: ImageUploader devuelve la URL pública del backend
00:02 +3: All tests passed!
```

#### Comprueba que funciona

1. Con `aurora-api` corriendo, sube una imagen y mira la barra: `_progreso` debe ir de `0.0` a `1.0`. Debes ver: la respuesta `{"url": "https://.../imagenes/xxxx.jpg"}` en el log.
2. Abre esa URL en el navegador. Debes ver: la imagen que subiste.
3. **Si no ves eso:** el backend responde `413 Payload Too Large` → tu imagen no se comprimió (revisa el tema 2) o el servidor tiene el límite muy bajo. Responde `415 Unsupported Media Type` → faltó el `contentType` en el `MultipartFile`.
4. **Rompe y comprueba · 2 min:** cambia `DioMediaType('image', 'jpeg')` por `DioMediaType('text', 'plain')` en `ImageUploader.subir` y corre `flutter test test/aurora_m23_imagenes_test.dart --reporter expanded`: falla `ImageUploader arma FormData con MultipartFile image/jpeg` porque la cabecera de la parte declara texto plano (motivo de un `415` en `aurora-api`); restaura `image/jpeg` y confirma `+3: All tests passed!`.

## Autoevaluación del capítulo

```practica
id: fl23-xfile
pregunta: ¿Qué devuelve `pickImage(...)` cuando el usuario cierra el selector sin elegir nada?
texto: null
pista: No es un error: es una cancelación.
paso: El usuario puede abrir el selector y arrepentirse.
paso: En ese caso `pickImage` devuelve null; debes contemplarlo y no tratarlo como error.
```

```practica
id: fl23-comprimir
pregunta: ¿Por qué conviene comprimir la imagen antes de subirla, en vez de mandar el archivo original?
opciones:
- Porque el original no se puede subir nunca
- [x] Porque una foto de teléfono pesa varios MB y comprimir ahorra datos, tiempo y espacio en el servidor
- Porque la compresión mejora la resolución
- Porque image_picker lo exige
pista: Piensa en los datos del usuario y en tu servidor.
paso: Una foto moderna pesa entre 3 y 12 MB.
paso: Comprimir a ~200–400 KB mantiene calidad suficiente y ahorra datos, tiempo y almacenamiento.
```

```practica
id: fl23-multipart
pregunta: ¿En qué formato se envía una imagen a una API HTTP (no como JSON)?
texto: multipart/form-data
pista: Es el mismo formato de un formulario HTML con input type=file.
paso: El JSON sirve para texto y números, no para archivos binarios.
paso: Los archivos viajan como multipart/form-data, con cada parte y su Content-Type; en Dio se arma con FormData y MultipartFile.
```
