# Módulo 17: Seguridad en Android: analizar y proteger tu propia app
**Vienes de:** [Módulo 16: Seguridad en la nube y en contenedores](/curso/ciberseguridad/16).

**Sigues con:** [Módulo 18: Seguridad en IA: proteger un asistente que lee documentos y usa herramientas](/curso/ciberseguridad/18).

**Objetivo:** construir una app de notas, mirarla como la vería un desconocido, encontrar siete fallos y corregirlos. Terminarás con un auditor propio y pruebas que ejecutan el código de la app.

**Punto de partida:** Docker y Python 3 (Módulo 0) y la carpeta `~/labs/ciberseguridad/aurora-cyber`. No necesitas Android Studio, un teléfono ni saber programar para Android: cada archivo se explica. Todo se crea en la subcarpeta `android`, y la primera construcción descarga cerca de 1 GB.

**Para practicar:** **Aurora Notas**, una app tuya en dos versiones, `insegura` y `segura`. Analizar apps ajenas puede violar sus condiciones de uso o la ley: aquí solo trabajas con la que construyes.

## Aprende construyendo

### Tema 1: Qué hay dentro de una app y quién puede leerlo · Experto · 60 min

#### Explicación

Una app de Android es un archivo **APK**, que por dentro es un ZIP. Lleva el código compilado (`classes.dex`), los recursos y un **manifiesto**, donde la app declara qué partes tiene y quién puede llamarlas.

**Para qué sirve:** entender la regla más importante del módulo: lo que va dentro de la app **ya es público**. Cualquiera que la instale puede abrirla con calma en su computador.

**Cómo se hace:** construirás la app paso a paso con herramientas abiertas y después la abrirás. `apktool` devuelve el manifiesto a texto legible y las cadenas del código salen con una búsqueda simple.

**Por qué funciona:** el teléfono necesita leer el código para ejecutarlo, así que no puede ir oculto. Ofuscar, o sea, cambiar los nombres para que cueste entenderlo, retrasa a quien lee. No protege una clave.

#### Ejemplos

![El auditor encuentra siete fallos en la versión insegura, que se rechaza; la segura queda lista para publicar](./figures/m17-android.png)

Este es el resultado al que llegarás al final del módulo.

```animacion
ciber17-apk
```

**Ejemplo 1 · El taller**

`android/entorno/pom.xml`

```xml
<project xmlns="http://maven.apache.org/POM/4.0.0">
  <modelVersion>4.0.0</modelVersion>
  <groupId>co.aurora</groupId><artifactId>taller-android</artifactId><version>1</version>
  <dependencies>
    <!-- Robolectric ejecuta código de Android en Java, sin teléfono ni emulador -->
    <dependency><groupId>org.robolectric</groupId><artifactId>robolectric</artifactId><version>4.16</version></dependency>
    <dependency><groupId>junit</groupId><artifactId>junit</artifactId><version>4.13.2</version></dependency>
  </dependencies>
  <repositories>
    <repository><id>google</id><url>https://dl.google.com/dl/android/maven2</url></repository>
  </repositories>
</project>
```

`android/entorno/Dockerfile`

```dockerfile
FROM ubuntu:24.04
ENV LANG=C.UTF-8
RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates unzip python3 maven openjdk-21-jdk-headless aapt apksigner zipalign apktool
WORKDIR /opt/taller
COPY pom.xml .
# libs: para las pruebas · compilar y android: Android 14 en Java, para construir y para ejecutar
# r8: convierte Java al formato del teléfono (dex)
RUN mvn -q dependency:copy-dependencies -DoutputDirectory=libs \
 && mvn -q dependency:copy -Dartifact=org.robolectric:android-all:14-robolectric-10818077 -DoutputDirectory=compilar \
 && mvn -q dependency:copy -Dartifact=org.robolectric:android-all-instrumented:14-robolectric-10818077-i7 -DoutputDirectory=android \
 && mvn -q dependency:copy -Dartifact=com.android.tools:r8:8.13.19 -DoutputDirectory=r8 \
 && for a in libs/*.aar; do unzip -p "$a" classes.jar > "${a%.aar}.jar"; done \
 && rm -rf /root/.m2/repository   # .aar: librería empaquetada para Android
WORKDIR /app
```

**Nombres que aparecen aquí por primera vez:**

- `zipalign`: acomoda por dentro un APK de Android antes de firmarlo.
- `aapt`: la herramienta de Android que empaqueta los recursos de la aplicación.

`android/taller.sh`

```bash
#!/bin/bash
# taller.sh <orden...>: ejecuta una orden dentro del taller, con esta carpeta montada en /app
exec docker run --rm --platform linux/amd64 --network none -u "$(id -u):$(id -g)" -e HOME=/tmp -v "$PWD:/app" aurora-android:17 "$@"
```

```bash
cd ~/labs/ciberseguridad/aurora-cyber/android && mkdir -p informes salida
docker build --quiet --platform linux/amd64 -t aurora-android:17 entorno > /dev/null
bash taller.sh bash -c 'aapt version | cut -d, -f1; java -version 2>&1 | head -1 | cut -d. -f1'
```

```salida
Android Asset Packaging Tool
openjdk version "21
```

**Si no ves eso:** sale `pull access denied for aurora-android` → la imagen no se construyó; puede ser una descarga cortada. Repite el `docker build`: la segunda vez sigue desde donde iba.

El taller trabaja con `--network none`: una vez construido no necesita internet, y lo que analices tampoco puede usarlo.

**Ejemplo 2 · La app, versión insegura**

`android/insegura/AndroidManifest.xml`

```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="co.aurora.notas"
          android:versionCode="1" android:versionName="1.0">
  <uses-sdk android:minSdkVersion="26" android:targetSdkVersion="34"/>
  <uses-permission android:name="android.permission.INTERNET"/>
  <application android:label="Aurora Notas" android:debuggable="true"
               android:allowBackup="true" android:usesCleartextTraffic="true">
    <activity android:name=".Principal" android:exported="true">
      <intent-filter>
        <action android:name="android.intent.action.MAIN"/>
        <category android:name="android.intent.category.LAUNCHER"/>
      </intent-filter>
    </activity>
    <!-- Abre enlaces del tipo aurora://abrir?url=... -->
    <activity android:name=".Enlace" android:exported="true">
      <intent-filter>
        <action android:name="android.intent.action.VIEW"/>
        <category android:name="android.intent.category.BROWSABLE"/>
        <category android:name="android.intent.category.DEFAULT"/>
        <data android:scheme="aurora" android:host="abrir"/>
      </intent-filter>
    </activity>
    <provider android:name=".NotasProvider" android:authorities="co.aurora.notas" android:exported="true"/>
  </application>
</manifest>
```

`android/insegura/java/co/aurora/notas/Principal.java`

```java
package co.aurora.notas;

import android.app.Activity;
import android.os.Bundle;
import android.widget.TextView;

/** Pantalla inicial. */
public class Principal extends Activity {
    @Override protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        TextView texto = new TextView(this);
        texto.setText("Aurora Notas");
        setContentView(texto);
    }
}
```

**Nombres que aparecen aquí por primera vez:**

- `@Override`: avisa al compilador que este método reemplaza uno heredado; si no coincide, da error.

`android/insegura/java/co/aurora/notas/Servidor.java`

```java
package co.aurora.notas;

/** Datos para hablar con el servidor. */
public class Servidor {
    static final String DIRECCION = "http://api.aurora.example/notas";        // FALLO: sin cifrar
    static final String CLAVE_API = "clave_lab_7f3a9c2e51d84b60";             // FALLO: secreto dentro de la app

    public static String cabecera() { return "Bearer " + CLAVE_API; }
    public static String direccion() { return DIRECCION; }
}
```

`android/insegura/java/co/aurora/notas/Pin.java`

```java
package co.aurora.notas;

import android.content.Context;

/** Guarda y comprueba el PIN de la app. */
public class Pin {
    public static void guardar(Context c, String pin) {
        c.getSharedPreferences("ajustes", Context.MODE_PRIVATE).edit().putString("pin", pin).commit();   // FALLO: en claro
    }
    public static boolean comprobar(Context c, String pin) {
        return pin.equals(c.getSharedPreferences("ajustes", Context.MODE_PRIVATE).getString("pin", null));
    }
}
```

`android/insegura/java/co/aurora/notas/NotasProvider.java`

```java
package co.aurora.notas;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;

/** Entrega las notas a quien pregunte por content://co.aurora.notas */
public class NotasProvider extends ContentProvider {
    @Override public boolean onCreate() { return true; }
    @Override public Cursor query(Uri u, String[] columnas, String filtro, String[] valores, String orden) {
        MatrixCursor notas = new MatrixCursor(new String[] {"titulo", "texto"});
        notas.addRow(new Object[] {"Médico", "cita el lunes"});
        notas.addRow(new Object[] {"Banco", "llamar por el crédito"});
        return notas;
    }
    @Override public String getType(Uri u) { return null; }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String f, String[] v) { return 0; }
    @Override public int update(Uri u, ContentValues v, String f, String[] a) { return 0; }
}
```

`android/insegura/java/co/aurora/notas/Enlace.java`

```java
package co.aurora.notas;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebView;

/** Abre dentro de la app la página que venga en el enlace. */
public class Enlace extends Activity {
    @Override protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        WebView web = new WebView(this);
        web.setId(1);
        setContentView(web);
        web.loadUrl(getIntent().getData().getQueryParameter("url"));   // FALLO: carga cualquier página
    }
}
```

`android/construir.sh`

```bash
#!/bin/bash
# construir.sh <insegura|segura>: del código al APK firmado, sin Android Studio. Corre dentro del taller.
set -e
v=$1; t=salida/$v; android=$(ls /opt/taller/compilar/*.jar)
rm -rf "$t" && mkdir -p "$t/clases" "$t/dex"
# 1. Manifiesto y recursos -> formato binario
jdk=$(dirname "$(dirname "$(readlink -f "$(command -v javac)")")")
recursos=(); [ -d "$v/res" ] && recursos=(-S "$v/res")
aapt package -f -M "$v/AndroidManifest.xml" "${recursos[@]}" -I "$android" -F "$t/app.apk" > /dev/null
# 2. Java -> clases -> dex
javac -nowarn --release 11 -cp "$android" -d "$t/clases" $(find "$v/java" -name '*.java')   # si falla, «set -e» detiene todo
java -cp /opt/taller/r8/*.jar com.android.tools.r8.D8 --min-api 26 --lib "$android" --lib "$jdk" --output "$t/dex" $(find "$t/clases" -name '*.class')
(cd "$t/dex" && aapt add ../app.apk classes.dex > /dev/null)
# 3. Alinear y firmar con una llave de laboratorio, que se crea la primera vez
[ -f salida/lab.jks ] || keytool -genkeypair -keystore salida/lab.jks -storepass laboratorio -alias lab -keyalg EC -groupname secp256r1 -validity 365 -dname 'CN=Aurora Laboratorio' 2> /dev/null
zipalign -f 4 "$t/app.apk" "$t/alineada.apk"
apksigner sign --ks salida/lab.jks --ks-pass pass:laboratorio --out "salida/notas-$v.apk" "$t/alineada.apk"
echo "construida: notas-$v.apk"
```

**Nombres que aparecen aquí por primera vez:**

- `cp`: copia archivos.
- `keytool`: crea y guarda las claves con las que se firma en Java.
- `javac`: el compilador de Java: convierte `.java` en `.class`.

```bash
bash taller.sh bash construir.sh insegura
python3 -c "import zipfile; print(sorted(n for n in zipfile.ZipFile('salida/notas-insegura.apk').namelist() if not n.startswith('META')))"
```

```salida
construida: notas-insegura.apk
['AndroidManifest.xml', 'classes.dex']
```

**Ejemplo 3 · Ábrela como lo haría un desconocido**

Olvida por un momento que tienes el código. Solo tienes el archivo `.apk`:

`android/mirar.sh`

```bash
#!/bin/bash
# mirar.sh <archivo.apk>: recupera el manifiesto y las cadenas interesantes de una app TUYA
rm -rf /tmp/abierta && apktool d -s -q -o /tmp/abierta "$1"
echo 'Partes que otras apps pueden llamar:'
grep -oE '<(activity|provider|service|receiver) [^>]*' /tmp/abierta/AndroidManifest.xml | grep 'exported="true"' | grep -oE 'name="[^"]*Notas?[^"]*"|name="[^"]*"' | sort -u | sed 's/^/  /'
echo 'Cadenas del código:'
python3 - <<'EOF'
import re
datos = open('/tmp/abierta/classes.dex', 'rb').read()
for c in sorted(set(re.findall(rb'[\x20-\x7e]{8,}', datos))):
    if re.search(rb'https?://|clave_|secret|token', c): print('  ' + c.decode())
EOF
```

```bash
bash taller.sh bash mirar.sh salida/notas-insegura.apk
```

```salida
Partes que otras apps pueden llamar:
  name=".Enlace"
  name=".NotasProvider"
  name=".Principal"
Cadenas del código:
  !Bearer clave_lab_7f3a9c2e51d84b60
  clave_lab_7f3a9c2e51d84b60
  http://api.aurora.example/notas
```

La clave está ahí, completa. Con ella se puede llamar al servidor como si fuera la app, desde cualquier computador y para todos los usuarios a la vez.

| Pieza | Para qué existe | Qué pasa si se descuida |
|---|---|---|
| Manifiesto | Declara partes y permisos | Abre puertas que nadie recuerda |
| `classes.dex` | Código que ejecuta el teléfono | Sus textos se leen sin esfuerzo |
| Firma | Identifica a quien publica | Sin ella el teléfono no la instala |
| `exported` | Dice si otras apps pueden llamar | Datos internos quedan a la vista |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 2. Debe aparecer `construida` y una lista con `classes.dex`.
2. Ejecuta el Ejemplo 3. Debes ver la clave y la dirección `http://`.
3. Rompe y comprueba: parte la clave en dos, `"clave_lab_7f3a" + "9c2e51d84b60"`, construye y mira otra vez. Sigue apareciendo entera, porque el compilador une los textos. Restaura el archivo.

**Si no ves eso:** si la construcción falla al descargar, repite `docker build`. En Mac con procesador Apple, Docker traduce el taller (`--platform linux/amd64`), porque Robolectric no tiene versión para Linux en ese procesador: irá más lento. No lo probamos en un Mac.

### Tema 2: Un auditor propio, basado en MASVS · Experto · 50 min

#### Explicación

Revisar a mano sirve una vez. Un **auditor automático** repite las mismas preguntas en cada versión y detiene la publicación si algo falla.

**Para qué sirve:** convertir lo que aprendiste en una regla que no se olvida. La guía es **MASVS**, el estándar de OWASP para apps móviles, que agrupa los controles en almacenamiento, criptografía, red, plataforma y otros.

**Cómo se hace:** el auditor lee el manifiesto **ya compilado**, no el que escribiste. Es una diferencia importante: las librerías agregan partes propias al construir, y lo que cuenta es lo que se entrega.

**Por qué funciona:** la mayoría de los fallos comunes son decisiones de configuración, y se pueden comprobar sin ejecutar nada. Lo que un auditor así **no** ve es la lógica: que una pantalla acepte cualquier dirección solo se descubre probándola.

#### Ejemplos

```animacion
ciber17-auditor
```

**Ejemplo 1 · El auditor**

`android/auditar_apk.py`

<details>
<summary>Red de seguridad: ver código completo (56 líneas)</summary>

```python
"""auditar_apk.py <app.apk>: revisa el manifiesto compilado y las cadenas del código. Corre dentro del taller."""
import re, subprocess, sys, zipfile

apk = sys.argv[1]
texto = subprocess.run(["aapt", "dump", "xmltree", apk, "AndroidManifest.xml"], capture_output=True, text=True, check=True).stdout

def leer(texto):
    """Convierte la salida de aapt en una lista de (etiqueta, atributos, hijas)."""
    raiz = ("raiz", {}, []); pila = [(-1, raiz)]
    for linea in texto.splitlines():
        sangria = len(linea) - len(linea.lstrip())
        if m := re.match(r"\s*E: (\S+)", linea):
            while pila[-1][0] >= sangria:
                pila.pop()
            nodo = (m[1], {}, [])
            pila[-1][1][2].append(nodo); pila.append((sangria, nodo))
        elif m := re.match(r"\s*A: (?:[\w:/.]*[:/])?(\w+)(?:\(0x\w+\))?=(.*)", linea):
            valor = m[2]
            if v := re.search(r"\(type 0x12\)0x(\w+)", valor): valor = v[1] != "0"      # verdadero o falso
            elif v := re.match(r'"([^"]*)"', valor): valor = v[1]
            pila[-1][1][1][m[1]] = valor
    return raiz

def todas(nodo, nombre):
    for hija in nodo[2]:
        if hija[0] == nombre: yield hija
        yield from todas(hija, nombre)

raiz = leer(texto)
app = next(todas(raiz, "application"))
hallazgos = []
def revisar(malo, control, mensaje):
    if malo: hallazgos.append((control, mensaje))

revisar(app[1].get("debuggable") is True, "RESILIENCE", "se puede depurar: cualquiera con el teléfono conectado entra en la app")
revisar(app[1].get("allowBackup", True) is not False, "STORAGE", "permite copias de seguridad de sus datos internos")
revisar(app[1].get("usesCleartextTraffic") is True, "NETWORK", "permite tráfico sin cifrar")
for tipo in ("activity", "service", "receiver", "provider"):
    for parte in todas(app, tipo):
        acciones = [a[1].get("name") for a in todas(parte, "action")]
        if parte[1].get("exported") is True and "permission" not in parte[1]:
            if tipo == "provider":
                revisar(True, "PLATFORM", f"{parte[1]['name']} entrega datos a cualquier app")
            elif "android.intent.action.MAIN" not in acciones:
                revisar(True, "PLATFORM", f"{parte[1]['name']} se puede abrir desde fuera: revisa qué hace con lo que recibe")
codigo = b"".join(zipfile.ZipFile(apk).read(n) for n in zipfile.ZipFile(apk).namelist() if n.endswith(".dex"))
for secreto in sorted(set(re.findall(rb"(?:clave|secret|token|key)_\w*[0-9a-f]{12,}", codigo))):
    revisar(True, "CRYPTO", f"secreto dentro del código: {secreto[:14].decode()}…")
for url in sorted(set(re.findall(rb"http://[\w./-]+", codigo))):
    if b"schemas.android.com" not in url:
        revisar(True, "NETWORK", f"dirección sin cifrar: {url.decode()}")

for control, mensaje in hallazgos:
    print(f"MASVS-{control}: {mensaje}")
print(f"hallazgos: {len(hallazgos)}")
sys.exit(bool(hallazgos))
```

</details>

```bash
bash taller.sh python3 auditar_apk.py salida/notas-insegura.apk
```

```salida
MASVS-RESILIENCE: se puede depurar: cualquiera con el teléfono conectado entra en la app
MASVS-STORAGE: permite copias de seguridad de sus datos internos
MASVS-NETWORK: permite tráfico sin cifrar
MASVS-PLATFORM: .Enlace se puede abrir desde fuera: revisa qué hace con lo que recibe
MASVS-PLATFORM: .NotasProvider entrega datos a cualquier app
MASVS-CRYPTO: secreto dentro del código: clave_lab_7f3a…
MASVS-NETWORK: dirección sin cifrar: http://api.aurora.example/notas
hallazgos: 7
```

Siete hallazgos sin ejecutar la app. El de `Enlace` es distinto a los demás: no afirma que haya un fallo, pide que una persona lo mire. Un buen auditor separa lo seguro de lo sospechoso.

**Ejemplo 2 · ¿Qué hace cada hallazgo en la práctica?**

| Hallazgo | Quién lo aprovecha | Corrección |
|---|---|---|
| Se puede depurar | Quien tenga el teléfono desbloqueado un momento | `debuggable` solo en desarrollo |
| Copias de seguridad | Quien acceda a la copia | `allowBackup="false"`, o reglas por archivo |
| Tráfico sin cifrar | Quien comparta la red wifi | HTTPS y configuración de red |
| Provider abierto | Cualquier app instalada, sin pedir permiso | `exported="false"` |
| Secreto en el código | Cualquiera que descargue la app | Credencial por usuario, desde el servidor |

```bash
bash taller.sh python3 auditar_apk.py salida/notas-insegura.apk > informes/antes.txt || echo 'publicación detenida'
```

```salida
publicación detenida
```

El código de salida distinto de cero es lo que usa la integración continua para no publicar.

#### Comprueba que funciona

1. Rompe y comprueba: en el manifiesto borra `android:allowBackup="true"`, construye y audita. El hallazgo **sigue**, porque el valor por defecto es permitirlas. No decidir también es una decisión. Restaura el archivo.

**Si no ves eso:** si el auditor no encuentra el archivo, construye primero la versión insegura con el Tema 1.

### Tema 3: Corregir y probar ejecutando la app · Experto · 70 min

#### Explicación

Ahora corriges los siete hallazgos y añades algo que el auditor no podía hacer: **ejecutar** el código para comprobar su comportamiento.

**Para qué sirve:** demostrar que un enlace malicioso no abre una página ajena, o que el PIN no queda escrito en el teléfono. Son hechos que solo se ven en marcha.

**Cómo se hace:** Robolectric ejecuta las clases de Android sobre Java. Una prueba abre la pantalla con un enlace preparado y mira qué página se cargó. Las mismas pruebas corren contra las dos versiones.

**Por qué funciona:** la prueba reproduce lo que haría otra app: enviar un mensaje, llamado **intent**, a una parte exportada. Todo lo que llega en un intent lo escribió otro. Es la misma frontera de confianza que en la web, con otro nombre.

#### Ejemplos

```animacion
ciber17-pruebas
```

**Ejemplo 1 · La versión segura**

`android/segura/AndroidManifest.xml`

```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="co.aurora.notas"
          android:versionCode="2" android:versionName="1.1">
  <uses-sdk android:minSdkVersion="26" android:targetSdkVersion="34"/>
  <uses-permission android:name="android.permission.INTERNET"/>
  <application android:label="Aurora Notas" android:allowBackup="false"
               android:networkSecurityConfig="@xml/red">
    <activity android:name=".Principal" android:exported="true">
      <intent-filter>
        <action android:name="android.intent.action.MAIN"/>
        <category android:name="android.intent.category.LAUNCHER"/>
      </intent-filter>
    </activity>
    <!-- Sigue abierta porque es su función; ahora valida lo que recibe -->
    <activity android:name=".Enlace" android:exported="true">
      <intent-filter>
        <action android:name="android.intent.action.VIEW"/>
        <category android:name="android.intent.category.BROWSABLE"/>
        <category android:name="android.intent.category.DEFAULT"/>
        <data android:scheme="aurora" android:host="abrir"/>
      </intent-filter>
    </activity>
    <provider android:name=".NotasProvider" android:authorities="co.aurora.notas" android:exported="false"/>
  </application>
</manifest>
```

`android/segura/res/xml/red.xml`

```xml
<?xml version="1.0" encoding="utf-8"?>
<!-- Nada viaja sin cifrar, y solo se confía en las autoridades del sistema (no en las que instale el usuario) -->
<network-security-config>
  <base-config cleartextTrafficPermitted="false">
    <trust-anchors><certificates src="system"/></trust-anchors>
  </base-config>
</network-security-config>
```

`android/segura/java/co/aurora/notas/Servidor.java`

```java
package co.aurora.notas;

/** Datos para hablar con el servidor. La app no trae ninguna clave propia. */
public class Servidor {
    static final String DIRECCION = "https://api.aurora.example/notas";

    /** La sesión la entrega el servidor cuando la persona inicia sesión: es suya, vence y se puede anular. */
    public static String cabecera(String sesion) { return "Bearer " + sesion; }
    public static String direccion() { return DIRECCION; }
}
```

`android/segura/java/co/aurora/notas/Pin.java`

```java
package co.aurora.notas;

import android.content.Context;
import android.content.SharedPreferences;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

/** Guarda una huella lenta y con sal del PIN, y se bloquea tras cinco fallos. */
public class Pin {
    private static final int VUELTAS = 210_000, MAX_FALLOS = 5;

    private static SharedPreferences ajustes(Context c) { return c.getSharedPreferences("ajustes", Context.MODE_PRIVATE); }

    private static byte[] huella(String pin, byte[] sal) {
        try {
            return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA512")
                    .generateSecret(new PBEKeySpec(pin.toCharArray(), sal, VUELTAS, 256)).getEncoded();
        } catch (Exception e) { throw new IllegalStateException(e); }
    }

    public static void guardar(Context c, String pin) {
        byte[] sal = new byte[16];
        new SecureRandom().nextBytes(sal);
        Base64.Encoder b = Base64.getEncoder();
        ajustes(c).edit().putString("sal", b.encodeToString(sal)).putString("huella", b.encodeToString(huella(pin, sal)))
                .putInt("fallos", 0).commit();
    }

    public static boolean comprobar(Context c, String pin) {
        SharedPreferences a = ajustes(c);
        int fallos = a.getInt("fallos", 0);
        if (fallos >= MAX_FALLOS || !a.contains("sal")) return false;       // bloqueado o sin configurar: cerrado
        Base64.Decoder b = Base64.getDecoder();
        boolean bien = MessageDigest.isEqual(huella(pin, b.decode(a.getString("sal", ""))), b.decode(a.getString("huella", "")));
        a.edit().putInt("fallos", bien ? 0 : fallos + 1).commit();
        return bien;
    }
}
```

`android/segura/java/co/aurora/notas/Enlace.java`

```java
package co.aurora.notas;

import android.app.Activity;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebView;

/** Abre dentro de la app solo páginas propias. */
public class Enlace extends Activity {
    static boolean permitida(String texto) {
        if (texto == null) return false;
        Uri u = Uri.parse(texto);
        // Se compara el sitio COMPLETO: «empieza por» o «contiene» se engañan con nombres parecidos
        return "https".equals(u.getScheme()) && "www.aurora.example".equals(u.getHost()) && u.getUserInfo() == null;
    }

    @Override protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        Uri enlace = getIntent().getData();
        String pagina = enlace == null ? null : enlace.getQueryParameter("url");
        if (!permitida(pagina)) { finish(); return; }
        WebView web = new WebView(this);
        web.setId(1);
        web.getSettings().setAllowFileAccess(false);
        setContentView(web);
        web.loadUrl(pagina);
    }
}
```

`Principal` y `NotasProvider` no cambian: el fallo del segundo estaba en el manifiesto.

```bash
cp insegura/java/co/aurora/notas/{Principal,NotasProvider}.java segura/java/co/aurora/notas/
bash taller.sh bash construir.sh segura
bash taller.sh python3 auditar_apk.py salida/notas-segura.apk
```

```salida
construida: notas-segura.apk
MASVS-PLATFORM: .Enlace se puede abrir desde fuera: revisa qué hace con lo que recibe
hallazgos: 1
```

Queda un aviso, y es correcto que quede: `Enlace` se abre desde fuera porque esa es su función. Lo que falta es demostrar que valida.

**Ejemplo 2 · Las pruebas ejecutan la app**

`android/pruebas/Pruebas.java`

<details>
<summary>Red de seguridad: ver código completo (69 líneas)</summary>

```java
import static org.junit.Assert.*;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ProviderInfo;
import android.net.Uri;
import android.webkit.WebView;
import java.io.File;
import java.nio.file.Files;
import org.junit.*;
import org.junit.runner.*;
import org.junit.runner.notification.*;
import org.robolectric.*;
import org.robolectric.annotation.Config;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34)
public class Pruebas {
    Context app = RuntimeEnvironment.getApplication();

    /** Hace lo que haría otra app: enviar un enlace. Devuelve la página que se cargó, o null. */
    String abrir(String pagina) throws Exception {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("aurora://abrir?url=" + Uri.encode(pagina)));
        Class<? extends Activity> pantalla = Class.forName("co.aurora.notas.Enlace").asSubclass(Activity.class);
        WebView web = Robolectric.buildActivity(pantalla, i).create().get().findViewById(1);
        return web == null ? null : Shadows.shadowOf(web).getLastLoadedUrl();
    }

    @Test public void a_abre_la_pagina_propia() throws Exception {
        assertEquals("https://www.aurora.example/ayuda", abrir("https://www.aurora.example/ayuda"));
    }
    @Test public void b_rechaza_paginas_ajenas() throws Exception {
        for (String mala : new String[] {"https://otra.example/", "http://www.aurora.example/", "https://www.aurora.example.otra.example/",
                                         "https://www.aurora.example@otra.example/", "file:///data/data/co.aurora.notas/"})
            if (abrir(mala) != null) fail("se abrió " + mala);
    }
    @Test public void c_el_pin_no_queda_escrito() throws Exception {
        co.aurora.notas.Pin.guardar(app, "4826");
        File xml = new File(app.getDataDir(), "shared_prefs/ajustes.xml");
        assertFalse("el PIN se lee en ajustes.xml", new String(Files.readAllBytes(xml.toPath())).contains(">4826<"));
        assertTrue(co.aurora.notas.Pin.comprobar(app, "4826"));
    }
    @Test public void d_bloquea_tras_cinco_fallos() {
        co.aurora.notas.Pin.guardar(app, "4826");
        for (int i = 0; i < 5; i++) co.aurora.notas.Pin.comprobar(app, "0000");
        assertFalse("sigue aceptando intentos", co.aurora.notas.Pin.comprobar(app, "4826"));
    }
    @Test public void e_otras_apps_no_leen_las_notas() {
        ProviderInfo p = app.getPackageManager().resolveContentProvider("co.aurora.notas", 0);
        assertFalse("cualquier app puede leerlas", p.exported && p.readPermission == null);
    }

    public static void main(String[] a) {
        JUnitCore nucleo = new JUnitCore();
        nucleo.addListener(new RunListener() {
            boolean fallo;
            @Override public void testStarted(Description d) { fallo = false; }
            @Override public void testFailure(Failure f) {
                fallo = true;
                System.out.println("FALLA " + f.getDescription().getMethodName().substring(2).replace('_', ' ') + ": " + String.valueOf(f.getMessage()).split("\n")[0]);
            }
            @Override public void testFinished(Description d) {
                if (!fallo) System.out.println("PASA  " + d.getMethodName().substring(2).replace('_', ' '));
            }
        });
        System.exit(nucleo.run(Request.aClass(Pruebas.class).sortWith((x, y) -> x.getMethodName().compareTo(y.getMethodName()))).wasSuccessful() ? 0 : 1);
    }
}
```

</details>

**Nombres que aparecen aquí por primera vez:**

- `@Test`: marca un método como prueba automática.
- `@Config`: ajusta en qué versión simulada de Android corre la prueba.
- `@RunWith`: indica con qué motor se ejecutan las pruebas (JUnit 4).

`android/probar.sh`

```bash
#!/bin/bash
# probar.sh <insegura|segura>: ejecuta las pruebas contra las clases y el manifiesto de esa versión
set -e
v=$1; t=salida/$v; android=$(ls /opt/taller/compilar/*.jar)
rm -rf "$t/pruebas" && mkdir -p "$t/pruebas/com/android/tools"
printf 'android_merged_manifest=%s\nandroid_resource_apk=%s\nandroid_custom_package=co.aurora.notas\n' \
  "$PWD/$v/AndroidManifest.xml" "$PWD/$t/app.apk" > "$t/pruebas/com/android/tools/test_config.properties"
ruta="$t/pruebas:$t/clases:/opt/taller/libs/*:$android"
javac -nowarn -cp "$ruta" -d "$t/pruebas" pruebas/Pruebas.java 2> "informes/pruebas-$v.log"
java -Drobolectric.offline=true -Drobolectric.dependency.dir=/opt/taller/android -Duser.home=/tmp -cp "$ruta" Pruebas 2>> "informes/pruebas-$v.log"
```

```bash
echo '[insegura]'; bash taller.sh bash probar.sh insegura
echo '[segura]'; bash taller.sh bash probar.sh segura
```

```salida
[insegura]
PASA  abre la pagina propia
FALLA rechaza paginas ajenas: se abrió https://otra.example/
FALLA el pin no queda escrito: el PIN se lee en ajustes.xml
FALLA bloquea tras cinco fallos: sigue aceptando intentos
FALLA otras apps no leen las notas: cualquier app puede leerlas
[segura]
PASA  abre la pagina propia
PASA  rechaza paginas ajenas
PASA  el pin no queda escrito
PASA  bloquea tras cinco fallos
PASA  otras apps no leen las notas
```

La insegura abre cualquier página dentro de la app, con su nombre arriba: es ideal para pedir una contraseña falsa. La primera prueba comprueba lo contrario, que lo legítimo sigue funcionando.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Comparar el sitio completo | Resiste nombres parecidos | `aurora.example.otra.example` entra |
| Huella lenta con sal | El PIN no se puede leer | Una copia del archivo lo entrega |
| Tope de fallos | Un PIN tiene solo 10 000 valores | Se prueban todos en minutos |
| Probar también lo permitido | Evita «arreglar» rompiendo | La función deja de servir |

#### Comprueba que funciona

1. Rompe y comprueba: en `Enlace.java` seguro cambia la comparación del sitio por `u.getHost().startsWith("www.aurora.example")`, construye y prueba. Falla con `www.aurora.example.otra.example`: parecía razonable y no lo era. Restaura el archivo.

**Si no ves eso:** abre `informes/pruebas-segura.log`. Si dice que no encuentra Android, el taller no terminó de construirse.

**Lo que esta prueba no demuestra:** con cuatro o seis dígitos, quien copie el archivo completo puede probar todos los PIN en su equipo, aunque sea lento. En un teléfono real se une a una clave del **Android Keystore**, que vive en un chip y no se puede copiar, o se usa la huella dactilar con `BiometricPrompt`. Robolectric no tiene ese chip, así que no se ejecutó aquí.

### Tema 4: La firma: quién publicó y qué no cambió · Experto · 40 min

#### Explicación

Todo APK va **firmado**. Android no pregunta si el autor es confiable: comprueba que la app no cambió desde que se firmó y que cada actualización viene de la **misma llave**.

**Para qué sirve:** impedir que alguien modifique tu app y la haga pasar por una actualización. También explica por qué perder la llave es grave: sin ella no puedes actualizar.

**Cómo se hace:** `apksigner` firma y verifica. Calcula una huella del archivo completo y la firma con tu llave privada. Es la misma idea de firma digital del Módulo 4.

**Por qué funciona:** cambiar un solo byte invalida la firma. Volver a firmar es fácil, pero con otra llave, y entonces el teléfono rechaza la actualización. Lo que la firma **no** evita es que alguien instale la copia como app nueva desde un sitio cualquiera.

#### Ejemplos

```animacion
ciber17-firma
```

**Ejemplo 1 · Original, alterada y falsificada**

`android/firmas.sh`

```bash
#!/bin/bash
# Compara el original con una copia alterada y con otra firmada por un desconocido. Corre dentro del taller.
original=salida/notas-segura.apk
huella() { apksigner verify --print-certs "$1" 2> /dev/null | grep -oE 'SHA-256 digest: \w+' | head -1 | cut -c17-28; }
python3 - "$original" /tmp/alterada.apk <<'EOF'
import sys
datos = bytearray(open(sys.argv[1], 'rb').read())
datos[datos.find(b'classes.dex') + 200] ^= 1       # cambia un solo bit del código
open(sys.argv[2], 'wb').write(datos)
EOF
keytool -genkeypair -keystore /tmp/otro.jks -storepass desconocido -alias x -keyalg EC -groupname secp256r1 -dname 'CN=Aurora Laboratorio' 2> /dev/null
apksigner sign --ks /tmp/otro.jks --ks-pass pass:desconocido --out /tmp/falsa.apk "$original"
for f in "$original" /tmp/alterada.apk /tmp/falsa.apk; do
  if apksigner verify "$f" > /dev/null 2>&1; then estado='firma válida'; else estado='FIRMA NO VÁLIDA'; fi
  echo "$(basename "$f"): $estado"
done
[ "$(huella "$original")" = "$(huella /tmp/falsa.apk)" ] && echo 'misma llave' || echo 'la falsa dice el mismo nombre, pero usa otra llave: Android rechaza la actualización'
```

```bash
bash taller.sh bash firmas.sh
```

```salida
notas-segura.apk: firma válida
alterada.apk: FIRMA NO VÁLIDA
falsa.apk: firma válida
la falsa dice el mismo nombre, pero usa otra llave: Android rechaza la actualización
```

La falsa tiene una firma **válida** y el mismo nombre escrito dentro. Por eso no basta con ver que esté firmada: importa con cuál llave. La huella de tu certificado se publica para que otros puedan compararla.

**Ejemplo 2 · Todo junto antes de publicar**

`android/publicar.sh`

```bash
#!/bin/bash
# publicar.sh <versión>: solo deja pasar una app firmada, probada y sin hallazgos nuevos. Corre dentro del taller.
v=$1; apk=salida/notas-$v.apk; motivos=0
apksigner verify "$apk" > /dev/null 2>&1 || { echo 'RECHAZO: firma no válida'; motivos=1; }
bash probar.sh "$v" > /dev/null 2>&1 || { echo 'RECHAZO: fallan las pruebas de seguridad'; motivos=1; }
# Aceptados por escrito, cada uno con su motivo. Cualquier otro hallazgo detiene la publicación
aceptados='Enlace se puede abrir desde fuera'       # es su función y lo cubre la prueba «rechaza paginas ajenas»
nuevos=$(python3 auditar_apk.py "$apk" | grep '^MASVS' | grep -vc "$aceptados")
[ "$nuevos" -gt 0 ] && { echo "RECHAZO: $nuevos hallazgos sin aceptar"; motivos=1; }
[ $motivos -eq 0 ] && echo "LISTA PARA PUBLICAR: notas-$v.apk"
exit $motivos
```

```bash
echo '[insegura]'; bash taller.sh bash publicar.sh insegura
echo '[segura]'; bash taller.sh bash publicar.sh segura
```

```salida
[insegura]
RECHAZO: fallan las pruebas de seguridad
RECHAZO: 6 hallazgos sin aceptar
[segura]
LISTA PARA PUBLICAR: notas-segura.apk
```

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Firma del archivo completo | Detecta cualquier cambio | Se agrega código sin que se note |
| Misma llave en cada versión | Asegura quién actualiza | Otro publica por ti |
| Llave guardada aparte | Nadie más puede firmar | Hay que publicar otra app desde cero |
| Aceptados por escrito | Separa lo revisado de lo nuevo | Se ignoran todos los avisos |

#### Comprueba que funciona

1. Rompe y comprueba: agrega `android:debuggable="true"` al manifiesto seguro, construye y corre `publicar.sh segura`. Se rechaza con un hallazgo sin aceptar. Es el descuido más común al publicar. Restaura el archivo.

**Si no ves eso:** si `firmas.sh` no encuentra el original, construye la versión segura del Tema 3.

**Opcional · Las mismas fallas en un Android de verdad (emulador)**

Robolectric imita Android. Aquí atacas las dos aplicaciones desde afuera, como lo haría otra app. Necesitas un emulador encendido (Android Studio → Device Manager) y `adb` (el programa que le da órdenes a un Android desde tu computador). Trabaja solo con estas aplicaciones, que son tuyas.

`android/atacar.sh`

```bash
#!/bin/bash
# atacar.sh <insegura|segura>: instala la app en el emulador y la ataca desde afuera
v=$1
adb uninstall co.aurora.notas > /dev/null 2>&1
adb install "salida/notas-$v.apk" > /dev/null
echo '1. Leer las notas desde otro programa:'
adb shell content query --uri content://co.aurora.notas 2>&1 | grep -oE 'Row.*|Permission Denial' | sed 's/^/   /'
echo '2. Entrar a los archivos privados de la app:'
adb shell run-as co.aurora.notas pwd 2>&1 | sed 's/^/   /'
echo '3. Abrir una página ajena con un enlace:'
: > visitas.txt
adb shell am start -W -a android.intent.action.VIEW -d "'aurora://abrir?url=http://10.0.2.2:8099/premio.html'" > /dev/null
sleep 10
echo "   visitas que recibió la página ajena: $(grep -c 'GET /premio' visitas.txt)"
```

La página falsa la sirve tu propio computador; `10.0.2.2` es ese computador visto desde el emulador.

```bash
mkdir -p ajena && echo '<h1>Ganaste un premio</h1><p>Escribe tu clave</p>' > ajena/premio.html
(python3 -u -m http.server 8099 -d ajena >> visitas.txt 2>&1 &)
for v in insegura segura; do echo "[$v]"; bash atacar.sh $v; done
```

```salida
[insegura]
1. Leer las notas desde otro programa:
   Row: 0 titulo=Médico, texto=cita el lunes
   Row: 1 titulo=Banco, texto=llamar por el crédito
2. Entrar a los archivos privados de la app:
   /data/user/0/co.aurora.notas
3. Abrir una página ajena con un enlace:
   visitas que recibió la página ajena: 1
[segura]
1. Leer las notas desde otro programa:
   Permission Denial
2. Entrar a los archivos privados de la app:
   run-as: package not debuggable: co.aurora.notas
3. Abrir una página ajena con un enlace:
   visitas que recibió la página ajena: 0
```

![La app insegura muestra, bajo su propio nombre, una página ajena que pide la clave](./figures/m17-enlace-emulador.png)

La página ajena aparece bajo el nombre «Aurora Notas»: quien la vea cree que la clave la pide la app. En la segura, Android niega la lectura de las notas y el enlace se cierra sin cargar nada.

**Lo que este laboratorio no cubre:** los controles que dependen del chip de un teléfono físico. Las apps de iOS siguen principios parecidos (MASVS sirve para las dos), pero analizarlas exige un Mac con Xcode.

**Para ir más allá:** [MASVS, estándar de OWASP](https://mas.owasp.org/MASVS/) · [Buenas prácticas de seguridad (Android)](https://developer.android.com/privacy-and-security/security-tips) · [Configuración de red](https://developer.android.com/privacy-and-security/security-config) · [Robolectric](https://robolectric.org/) · [Firma de apps](https://source.android.com/docs/security/features/apksigning)

## Autoevaluación del capítulo

```practica
id: cy17a-secreto
pregunta: La app necesita una clave para usar un servicio de pago. ¿Dónde debe estar?
opciones:
- En el código, ofuscada
- En un archivo de recursos
- [x] En tu servidor, que hace la llamada por la app
- En el manifiesto
pista: Todo lo que va en el APK lo puede leer quien lo descargue.
paso: Ofuscar retrasa la lectura, no la impide.
paso: Si la clave nunca sale del servidor, la app no la puede filtrar.
```

```practica
id: cy17a-exportado
pregunta: Un ContentProvider interno tiene exported="true" y ningún permiso. ¿Quién puede leerlo?
opciones:
- Solo tu app
- Solo el usuario administrador
- [x] Cualquier app instalada en el teléfono
- Nadie, si los datos son privados
pista: ¿A quién le abre la puerta esa palabra?
paso: Exportado significa que otras apps pueden llamarlo.
paso: Sin un permiso declarado, no hay ninguna condición para entrar.
```

```practica
id: cy17a-firma
pregunta: Una copia de tu app tiene una firma válida, hecha con otra llave. ¿Qué hace Android al actualizar?
opciones:
- La instala, porque la firma es válida
- [x] La rechaza, porque la llave no es la de la versión instalada
- Pregunta al servidor
- Borra la app original
pista: La firma responde a quién, no a si es buena.
paso: La firma válida solo prueba que el archivo no cambió desde que lo firmaron.
paso: Para actualizar, la llave debe ser la misma que firmó la versión instalada.
```
