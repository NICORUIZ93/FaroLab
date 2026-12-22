# Módulo 13: Sistema de módulos (JPMS) y extensibilidad con ServiceLoader

**Objetivo:** aplicar encapsulación fuerte con **JPMS** (`module-info.java`: `exports`, `requires`, `uses`, `provides ... with ...`), compilar y empaquetar JARs modulares ejecutados con `--module-path` y cargar plugins en caliente mediante **`ServiceLoader`** sin recompilar el núcleo de **Tienda Aurora**.

**Vienes de:** [Módulo 12: Patrones de diseño y evolución de APIs en Java moderno](/curso/java/12).

**Sigues con:** [Módulo 14: La JVM en producción: memoria, GC, diagnóstico y empaquetado](/curso/java/14).

## Aprende construyendo

### Tema 1: Anatomía de module-info.java: requires, exports y encapsulación fuerte · Experto · 65 min

#### Explicación

En el *classpath* tradicional de Java, cualquier clase `public` dentro de un JAR queda visible para todo el mundo: si una librería tiene un paquete `com.ejemplo.interno`, nada impide que otro equipo lo importe y se acople a él. El **Sistema de Módulos de la Plataforma Java (JPMS)** añade una barrera explícita en tiempo de compilación y de ejecución mediante el archivo **`module-info.java`** en la raíz de cada módulo.

Ahí declaras tres contratos verificados por el compilador y la JVM: qué paquetes compartes (**`exports`**), qué otros módulos necesitas (**`requires`**) y qué servicios consumes o provees. Todo paquete no listado en `exports` permanece encapsulado aunque sus clases lleven `public`.

#### Ejemplos

```animacion
j13-jpms-module-info
```

[Laboratorio visual interactivo: Sistema de módulos JPMS por dentro](/visuals/temas/java/modulo-10-jpms.html)

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Vip["aurora.plugin.vip (requires aurora.api, provides ReglaPrecio)"] -->|"Solo conoce el contrato"| Api["aurora.api (exports com.aurora.api)"]
  Nav["aurora.plugin.navidad (requires aurora.api, provides ReglaPrecio)"] -->|"Solo conoce el contrato"| Api
  App["aurora.app (requires aurora.api, uses ReglaPrecio)"] -->|"ServiceLoader.load"| Api
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `exports com.aurora.api;` | Expone únicamente la interfaz pública `ReglaPrecio` al resto de módulos | `javac` rechaza cualquier módulo que intente importar `ReglaPrecio` |
| `requires aurora.api;` | Declara dependencia explícita en compilación y arranque | Error de compilación `package com.aurora.api is not visible` |
| Encapsulación sin `exports` | Oculta clases de implementación internas (`ReglaVip`) | Otros módulos podrían depender directamente de clases internas de un plugin |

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

1. Compila primero `aurora.api` y empaquétalo con `jar --create --file mods/aurora-api.jar -C out/aurora.api .`.
2. Verifica que `aurora.plugin.vip` y `aurora.app` declaran `requires aurora.api;`.
3. **Rompe y comprueba · 2 min:** comenta temporalmente `exports com.aurora.api;` dentro de `aurora.api/module-info.java`, intenta compilar `aurora.app` y observa el error exacto: `package com.aurora.api is declared in module aurora.api, which does not export it`. Restaura `exports`.

---

### Tema 2: Compilar y ejecutar módulos reales con --module-path frente al classpath · Experto · 65 min

#### Explicación

Para que Java aplique las reglas de `module-info.java` y resuelva proveedores modulares en tiempo de arranque, debes usar **`--module-path`** (abreviado `-p`) en `javac` y `java`, indicando la carpeta donde viven los JARs modulares (`mods/`) y lanzando el punto de entrada con **`--module aurora.app/com.aurora.app.MotorPreciosApp`**.

Si por costumbre lanzas un proyecto modular usando el antiguo `-cp mods/*`, la JVM coloca esos JARs en el *unnamed module* del classpath, ignora el grafo JPMS y `ServiceLoader` **no encuentra** las declaraciones `provides ... with ...` de los módulos.

#### Ejemplos

```animacion
j13-jpms-module-path
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `--module-path out/aurora.api` al compilar | Resuelve módulos declarados en `requires` | `javac` no encuentra el módulo `aurora.api` |
| `jar --create --file mods/aurora-app.jar -C out/aurora.app .` | Empaqueta `.class` y `module-info.class` en un JAR modular | No puedes distribuir ni añadir plugins independientes por archivo |
| `java --module-path mods --module aurora.app/...` | Activa resolución completa del grafo de módulos y `ServiceLoader` | Usando `-cp` pierdes encapsulación y descubrimiento modular |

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

1. Compila `aurora.api`, `aurora.plugin.vip` y `aurora.app`, empaquétalos en `mods/` y ejecuta `java --module-path mods --module aurora.app/com.aurora.app.MotorPreciosApp`.
2. Confirma que detecta `1` plugin (`VIP-15%`) dejando `2000` centavos en `1700`.
3. **Rompe y comprueba · 2 min:** ejecuta el mismo JAR usando el antiguo classpath (`java -cp "mods/*" com.aurora.app.MotorPreciosApp`) y comprueba que imprime `Plugins detectados vía ServiceLoader: 0` porque ignoró los descriptores modulares `provides/uses`.

---

### Tema 3: Desacoplamiento total con ServiceLoader (uses y provides ... with ...) · Experto · 70 min

#### Explicación

Sin `ServiceLoader`, `MotorPreciosApp` tendría que hacer `new ReglaVip()`, acoplando el núcleo a cada plugin y obligando a recompilar `aurora.app` cada vez que nazca una promoción nueva. Con JPMS **`ServiceLoader`**, el núcleo solo declara **`uses com.aurora.api.ReglaPrecio;`** y consulta en tiempo de ejecución `ServiceLoader.load(ReglaPrecio.class)`.

Por su parte, cada plugin declara **`provides com.aurora.api.ReglaPrecio with com.aurora.plugin.vip.ReglaVip;`** sin siquiera necesitar exportar el paquete donde vive `ReglaVip`: nadie fuera del plugin puede instanciar `ReglaVip` con `new`, pero `ServiceLoader` sí la descubre limpiamente a través del contrato `ReglaPrecio`.

#### Ejemplos

```animacion
j13-serviceloader
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `uses com.aurora.api.ReglaPrecio;` en `aurora.app` | Autoriza al módulo consumidor a consultar implementaciones vía `ServiceLoader` | `ServiceLoader.load` lanza `ServiceConfigurationError` en ejecución |
| `provides ... with ...` en el plugin | Registra el proveedor concreto de manera declarativa en `module-info.java` | El plugin existe en `mods/`, pero el núcleo nunca lo detecta |
| `.sorted(Comparator.comparing(ReglaPrecio::nombre))` | Hace determinista el orden de aplicación entre plugins descubiertos | El orden dependería del sistema de archivos al recorrer el directorio |

**Implementación completa de `MotorPreciosApp.java` y `ReglaVip.java`:**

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

```bash
java --module-path mods --module aurora.app/com.aurora.app.MotorPreciosApp
```

```salida
Plugins detectados vía ServiceLoader: 1
 - Aplicada [VIP-15%] -> 1700 centavos
Precio final Tienda Aurora: 1700 centavos
```

#### Comprueba que funciona

1. Observa que en `MotorPreciosApp.java` no existe ni un solo `import` de `com.aurora.plugin.vip`.
2. Comprueba que `aurora.plugin.vip/module-info.java` tampoco tiene ningún `exports`.
3. **Rompe y comprueba · 2 min:** borra temporalmente `uses com.aurora.api.ReglaPrecio;` de `aurora.app/module-info.java`, recompila y ejecuta `MotorPreciosApp`; verifica el error `ServiceConfigurationError: module aurora.app does not declare uses com.aurora.api.ReglaPrecio`. Restaura `uses`.

---

### Tema 4: Prueba en caliente: añadir un plugin JAR de reglas de precio sin recompilar el núcleo · Experto · 70 min

#### Explicación

La verdadera demostración de modularidad ocurre cuando compilas y empaquetas un **segundo plugin independiente** (`aurora-plugin-navidad.jar`) y lo sueltas en la carpeta del `--module-path` **sin volver a tocar ni recompilar `aurora.api` ni `aurora.app`**.

Al relanzar exactamente el mismo comando `java --module-path mods_all --module aurora.app/...`, la JVM detecta ambos proveedores, ordena por nombre (`NAVIDAD-100` y `VIP-15%`) y encadena automáticamente sus reglas sobre el precio base.

#### Ejemplos

```animacion
j13-plugin-caliente
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Carp1["mods/ (1 plugin JAR)"] -->|"2000 -> VIP-15%"| P1["1700 centavos"]
  Add["Copiar aurora-plugin-navidad.jar SIN recompilar"] --> Carp2["mods_all/ (2 plugins JAR)"]
  Carp2 -->|"2000 -> -100 -> VIP-15%"| P2["1615 centavos"]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `aurora.plugin.navidad/module-info.java` | Registra un segundo proveedor independiente de `ReglaPrecio` | Sin descriptor `provides`, el JAR quedaría ignorado en `mods_all/` |
| Copiar `aurora-plugin-navidad.jar` sin recompilar `aurora-app.jar` | Prueba real de despliegue por plugins desacoplados | Recompilar `aurora.app` ocultaría dependencias ocultas |
| Encadenar `actual = regla.aplicar(actual)` | Acumula descuentos sucesivos en cadena limpia | Cada regla devolvería un valor aislado descartando el anterior |

```bash
# Compilamos SOLO el nuevo plugin y lo agregamos junto a los JARs ya compilados
javac --module-path out/aurora.api -d out/aurora.plugin.navidad \
  aurora.plugin.navidad/module-info.java aurora.plugin.navidad/com/aurora/plugin/navidad/ReglaNavidad.java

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

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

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
