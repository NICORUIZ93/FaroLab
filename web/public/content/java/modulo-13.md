# Módulo 13: Sistema de módulos (JPMS) y extensibilidad con ServiceLoader

**Al terminar podrás** dividir un programa en módulos que solo muestran lo que quieren y agregar funciones sin recompilar el núcleo.

**Vienes de:** [Módulo 12: Patrones de diseño y evolución de APIs en Java moderno](/curso/java/12).

**Sigues con:** [Módulo 14: La JVM en producción: memoria, GC, diagnóstico y empaquetado](/curso/java/14).

## Aprende construyendo

### Tema 1: Anatomía de module-info.java: requires, exports y encapsulación fuerte · Experto · 65 min

#### Explicación

Un **JAR** es un archivo con clases compiladas. Sin módulos, cualquier clase `public` de un JAR la puede usar cualquiera, aunque fuera interna.

El archivo **`module-info.java`** convierte el conjunto en un **módulo** y declara:

- `requires`: qué módulos necesita.
- `exports`: qué paquetes comparte. Lo demás queda oculto, aunque sea `public`.

#### Ejemplos

```animacion
j13-jpms-module-info
```

[Laboratorio visual interactivo: Sistema de módulos JPMS por dentro](/visuals/temas/java/modulo-10-jpms.html)

**Archivos base — `aurora.api`:**

```java
// aurora.api/module-info.java
module aurora.api {
    exports com.aurora.api;
}
```

```java
// aurora.api/com/aurora/api/ReglaPrecio.java
package com.aurora.api;

public interface ReglaPrecio {
    String nombre();

    long aplicar(long montoCentavos);
}
```

```bash
javac -d out/aurora.api aurora.api/module-info.java aurora.api/com/aurora/api/ReglaPrecio.java
jar --create --file mods/aurora-api.jar -C out/aurora.api .
```

```salida
mods/aurora-api.jar empaquetado con descriptor module-info.class (exports com.aurora.api)
```

#### Comprueba que funciona

**Los otros dos módulos.** Crea estos cuatro archivos ahora: los compilas en el tema 2.
```java
// aurora.app/module-info.java
module aurora.app {
    requires aurora.api;
    uses com.aurora.api.ReglaPrecio;
}
```
```java
// aurora.app/com/aurora/app/MotorPreciosApp.java
package com.aurora.app;

import com.aurora.api.ReglaPrecio;

import java.util.Comparator;
import java.util.List;
import java.util.ServiceLoader;

public class MotorPreciosApp {
    public static void main(String[] args) {
        long base = 2000L;
        List<ReglaPrecio> reglas = ServiceLoader.load(ReglaPrecio.class).stream()
                .map(ServiceLoader.Provider::get)
                .sorted(Comparator.comparing(ReglaPrecio::nombre))
                .toList();

        System.out.println("Plugins detectados vía ServiceLoader: " + reglas.size());
        long actual = base;
        for (ReglaPrecio regla : reglas) {
            actual = regla.aplicar(actual);
            System.out.println(" - Aplicada [" + regla.nombre() + "] -> " + actual + " centavos");
        }
        System.out.println("Precio final Tienda Aurora: " + actual + " centavos");
    }
}
```
```java
// aurora.plugin.vip/module-info.java
module aurora.plugin.vip {
    requires aurora.api;
    provides com.aurora.api.ReglaPrecio with com.aurora.plugin.vip.ReglaVip;
}
```
```java
// aurora.plugin.vip/com/aurora/plugin/vip/ReglaVip.java
package com.aurora.plugin.vip;
import com.aurora.api.ReglaPrecio;
public class ReglaVip implements ReglaPrecio {
    public String nombre() { return "VIP-15%"; }
    public long aplicar(long montoCentavos) { return montoCentavos * 85 / 100; }
}
```

1. Verifica que `aurora.plugin.vip` y `aurora.app` declaran `requires aurora.api;`.
2. **Rompe y comprueba · 2 min:** comenta temporalmente `exports com.aurora.api;` dentro de `aurora.api/module-info.java`, intenta compilar `aurora.app` y observa el error exacto: `package com.aurora.api is declared in module aurora.api, which does not export it`. Restaura `exports`.

---

### Tema 2: Compilar y ejecutar módulos reales con --module-path frente al classpath · Experto · 65 min

#### Explicación

Java solo aplica esas reglas si el módulo está en el **`--module-path`** (`-p`). Se arranca indicando módulo y clase: `--module aurora.app/com.aurora.app.MotorPreciosApp`.

El **classpath** (`-cp`) es la forma antigua. Si pones allí tus JAR, se ignoran los módulos y no se encuentran los servicios del tema siguiente.

#### Ejemplos

```animacion
j13-jpms-module-path
```

**Compilación, empaquetado y arranque modular verificado:**

```bash
javac --module-path out/aurora.api -d out/aurora.plugin.vip \
  aurora.plugin.vip/module-info.java aurora.plugin.vip/com/aurora/plugin/vip/ReglaVip.java
javac --module-path out/aurora.api -d out/aurora.app \
  aurora.app/module-info.java aurora.app/com/aurora/app/MotorPreciosApp.java

jar --create --file mods/aurora-app.jar -C out/aurora.app .
jar --create --file mods/aurora-plugin-vip.jar -C out/aurora.plugin.vip .

java --module-path mods --module aurora.app/com.aurora.app.MotorPreciosApp
```

```salida
Plugins detectados vía ServiceLoader: 1
 - Aplicada [VIP-15%] -> 1700 centavos
Precio final Tienda Aurora: 1700 centavos
```

#### Comprueba que funciona

1. Confirma que detecta `1` plugin (`VIP-15%`) dejando `2000` centavos en `1700`.
2. **Rompe y comprueba · 2 min:** ejecuta el mismo JAR usando el antiguo classpath (`java -cp "mods/*" com.aurora.app.MotorPreciosApp`) y comprueba que imprime `Plugins detectados vía ServiceLoader: 0` porque ignoró los descriptores modulares `provides/uses`.

---

### Tema 3: Desacoplamiento total con ServiceLoader (uses y provides ... with ...) · Experto · 70 min

#### Explicación

El programa principal no debería tener que escribir `new ReglaVip()` para cada descuento. **`ServiceLoader`** busca las implementaciones disponibles:

- El núcleo declara **`uses com.aurora.api.ReglaPrecio;`** y llama a `ServiceLoader.load(ReglaPrecio.class)`.
- Cada **plugin** (módulo que agrega una función) declara **`provides com.aurora.api.ReglaPrecio with com.aurora.plugin.vip.ReglaVip;`**.

El plugin no necesita exportar su paquete: nadie puede usar `ReglaVip` directamente, solo a través de la interfaz.

#### Ejemplos

```animacion
j13-serviceloader
```

Vuelve a mirar `MotorPreciosApp.java` y `ReglaVip.java` (los creaste en el tema 1): la aplicación no nombra ninguna clase del plugin.



```bash
java --module-path mods --module aurora.app/com.aurora.app.MotorPreciosApp
```

```salida
Plugins detectados vía ServiceLoader: 1
 - Aplicada [VIP-15%] -> 1700 centavos
Precio final Tienda Aurora: 1700 centavos
```

#### Comprueba que funciona

1. Comprueba que `aurora.plugin.vip/module-info.java` tampoco tiene ningún `exports`.
2. **Rompe y comprueba · 2 min:** borra temporalmente `uses com.aurora.api.ReglaPrecio;` de `aurora.app/module-info.java`, recompila y ejecuta `MotorPreciosApp`; verifica el error `ServiceConfigurationError: com.aurora.api.ReglaPrecio: module aurora.app does not declare uses` (en la salida real, `uses` aparece entre acentos graves). Restaura `uses`.

---

### Tema 4: Prueba en caliente: añadir un plugin JAR de reglas de precio sin recompilar el núcleo · Experto · 70 min

#### Explicación

Ahora compruebas la ventaja. Compilas un segundo plugin, `aurora-plugin-navidad.jar`, lo copias a la carpeta de módulos y ejecutas **el mismo comando**. Sin recompilar el núcleo, aparecen las dos reglas y se aplican una tras otra sobre el precio.

#### Ejemplos

```animacion
j13-plugin-caliente
```

**Archivos del nuevo plugin:**
```java
// aurora.plugin.navidad/module-info.java
module aurora.plugin.navidad {
    requires aurora.api;
    provides com.aurora.api.ReglaPrecio with com.aurora.plugin.navidad.ReglaNavidad;
}
```
```java
// aurora.plugin.navidad/com/aurora/plugin/navidad/ReglaNavidad.java
package com.aurora.plugin.navidad;
import com.aurora.api.ReglaPrecio;
public class ReglaNavidad implements ReglaPrecio {
    public String nombre() { return "NAVIDAD-100"; }
    public long aplicar(long montoCentavos) { return Math.max(0, montoCentavos - 100); }
}
```

```bash
# Compilamos SOLO el nuevo plugin y lo agregamos junto a los JARs ya compilados
javac --module-path out/aurora.api -d out/aurora.plugin.navidad \
  aurora.plugin.navidad/module-info.java aurora.plugin.navidad/com/aurora/plugin/navidad/ReglaNavidad.java

mkdir -p mods_all
cp mods/*.jar mods_all/
jar --create --file mods_all/aurora-plugin-navidad.jar -C out/aurora.plugin.navidad .

java --module-path mods_all --module aurora.app/com.aurora.app.MotorPreciosApp
```

```salida
Plugins detectados vía ServiceLoader: 2
 - Aplicada [NAVIDAD-100] -> 1900 centavos
 - Aplicada [VIP-15%] -> 1615 centavos
Precio final Tienda Aurora: 1615 centavos
```

#### Comprueba que funciona

1. Verifica que `aurora-app.jar` fue copiado tal cual con `cp mods/*.jar mods_all/` sin recompilarse.
2. Ejecuta sobre `mods_all` y confirma el resultado real: `NAVIDAD-100` resta `100` (`2000 -> 1900`) y `VIP-15%` aplica `0.85` (`1900 -> 1615`).
3. **Rompe y comprueba · 2 min:** renombra o elimina `mods_all/aurora-plugin-vip.jar` dejando únicamente `aurora-plugin-navidad.jar` y ejecuta de nuevo el comando; verifica que la aplicación sigue arrancando sin errores detectando `1` plugin (`1900` centavos).

---

## Taller 13: Plugins de reglas de precio cargados vía ServiceLoader

**Objetivo:** construir y ejecutar la arquitectura modular completa de 4 módulos JPMS (`aurora.api`, `aurora.app`, `aurora.plugin.vip`, `aurora.plugin.navidad`) demostrando descubrimiento dinámico de JARs en vivo.

1. Compila cada módulo y empaqueta los cuatro `.jar` en `mods/` y `mods_all/`.
2. Ejecuta primero con `mods/` (`1` plugin) y luego con `mods_all/` (`2` plugins) sin recompilar `aurora.app`:

```bash
java --module-path mods --module aurora.app/com.aurora.app.MotorPreciosApp
java --module-path mods_all --module aurora.app/com.aurora.app.MotorPreciosApp
```

```salida
---1 PLUGIN---
Plugins detectados vía ServiceLoader: 1
 - Aplicada [VIP-15%] -> 1700 centavos
Precio final Tienda Aurora: 1700 centavos
---2 PLUGINS SIN RECOMPILAR---
Plugins detectados vía ServiceLoader: 2
 - Aplicada [NAVIDAD-100] -> 1900 centavos
 - Aplicada [VIP-15%] -> 1615 centavos
Precio final Tienda Aurora: 1615 centavos
```

**Para ir más allá:** consulta la especificación oficial de `java.util.ServiceLoader` en [OpenJDK 25 API](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/ServiceLoader.html).

## Autoevaluación del capítulo

```practica
id: jv13-moduleinfo
pregunta: ¿Qué archivo declara un módulo de Java (JPMS) con requires y exports?
texto: module-info.java
pista: Va en la raíz del módulo.
paso: El sistema de módulos necesita un descriptor.
paso: Ese descriptor es module-info.java.
```

```practica
id: jv13-serviceloader
pregunta: ¿Qué mecanismo permite agregar un plugin (otra implementación) sin recompilar el núcleo?
texto: ServiceLoader
pista: Usa uses y provides ... with ...
paso: El núcleo declara que usa un servicio (uses).
paso: ServiceLoader descubre las implementaciones provistas en tiempo de ejecución.
```
